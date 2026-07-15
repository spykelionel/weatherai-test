import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/configuration";
import { MockWeatherProvider } from "./mock-weather.provider";
import { WeatherCacheService } from "./weather-cache.service";
import { WeatherUpstreamError } from "./weather-upstream.error";
import { DailyForecast, GeoPoint, WeatherSnapshot } from "./weather.types";

const MAX_RETRIES = 3;
const REQUEST_TIMEOUT_MS = 5000;
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

/**
 * The ONLY component that talks to WeatherAI. Responsibilities:
 *  - inject auth + build requests
 *  - resilience: per-request timeout + bounded exponential-backoff retry
 *  - quota protection: serve from an in-memory TTL cache keyed by rounded coords
 *  - isolation: transform raw upstream JSON into our WeatherSnapshot model
 *
 * When config.mockWeather is true it serves deterministic canned data instead,
 * so the platform runs with no key and burns no quota.
 */
@Injectable()
export class WeatherApiService implements OnModuleInit {
  private readonly logger = new Logger(WeatherApiService.name);
  private upstreamErrors = 0;
  private lastLatencyMs = 0;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly cache: WeatherCacheService,
    private readonly mock: MockWeatherProvider,
  ) {}

  onModuleInit(): void {
    if (this.config.mockWeather) {
      this.logger.warn(
        "MOCK_WEATHER=true- serving canned forecasts, not calling WeatherAI.",
      );
    } else if (!this.config.weatherApiKey) {
      this.logger.error(
        "Live mode but WEATHERAI_API_KEY is not set. Set it in .env or run with MOCK_WEATHER=true.",
      );
    } else {
      this.logger.log(
        `Live WeatherAI mode against ${this.config.weatherBaseUrl}`,
      );
    }
  }

  metrics(): { upstreamErrors: number; lastLatencyMs: number; mock: boolean } {
    return {
      upstreamErrors: this.upstreamErrors,
      lastLatencyMs: this.lastLatencyMs,
      mock: this.config.mockWeather,
    };
  }

  /** Fetch a normalized forecast, using the cache when possible. */
  async getForecast(location: GeoPoint, days = 3): Promise<WeatherSnapshot> {
    const key = this.cacheKey(location, days);
    const cached = this.cache.get<WeatherSnapshot>(key);
    if (cached) return cached;

    const snapshot = this.config.mockWeather
      ? this.mock.buildSnapshot(location, this.today(), days)
      : await this.fetchLive(location, days);

    this.cache.set(key, snapshot, this.config.cacheTtlMs);
    return snapshot;
  }

  private cacheKey(location: GeoPoint, days: number): string {
    // Round to ~1km so nearby subscriptions share one upstream call.
    return `${location.lat.toFixed(2)}:${location.lon.toFixed(2)}:${days}`;
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private async fetchLive(
    location: GeoPoint,
    days: number,
  ): Promise<WeatherSnapshot> {
    const url =
      `${this.config.weatherBaseUrl}/v1/weather` +
      `?lat=${location.lat}&lon=${location.lon}&days=${days}&ai=false&units=metric`;

    let lastError: unknown;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      const started = Date.now();
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${this.config.weatherApiKey}` },
          signal: controller.signal,
        });
        this.lastLatencyMs = Date.now() - started;

        if (RETRYABLE_STATUS.has(res.status)) {
          throw new WeatherUpstreamError(`Upstream ${res.status}`, res.status);
        }
        if (!res.ok) {
          // Non-retryable (401/403/400): fail fast, no point retrying.
          const body = await res.text().catch(() => "");
          throw new WeatherUpstreamError(
            `WeatherAI ${res.status}: ${body}`.trim(),
            res.status,
          );
        }

        const raw = (await res.json()) as unknown;
        return this.mapRawToSnapshot(raw, location);
      } catch (err) {
        lastError = err;
        const status =
          err instanceof WeatherUpstreamError ? err.status : undefined;
        const retryable = status === undefined || RETRYABLE_STATUS.has(status); // network/timeout or 5xx/429
        if (!retryable || attempt === MAX_RETRIES) break;
        const backoff = 250 * 2 ** attempt;
        this.logger.warn(
          `WeatherAI fetch failed (attempt ${attempt + 1}/${MAX_RETRIES + 1}), ` +
            `retrying in ${backoff}ms: ${(err as Error).message}`,
        );
        await this.delay(backoff);
      } finally {
        clearTimeout(timer);
      }
    }

    this.upstreamErrors++;
    throw lastError instanceof WeatherUpstreamError
      ? lastError
      : new WeatherUpstreamError(
          (lastError as Error)?.message ?? "Unknown upstream error",
        );
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Maps a raw WeatherAI payload into our internal model. Defensive by design:
   * the exact upstream field names must be reconciled against a real captured
   * response (see README)- this handles the documented shape and degrades
   * gracefully on missing fields rather than throwing.
   */
  private mapRawToSnapshot(raw: unknown, location: GeoPoint): WeatherSnapshot {
    const root = (raw ?? {}) as Record<string, any>;

    const rawDays: any[] =
      root.daily ?? root.forecast?.daily ?? root.days ?? root.forecast ?? [];
    if (rawDays.length === 0) {
      this.logger.warn(
        `Could not locate a daily forecast array in the WeatherAI response ` +
          `(top-level keys: ${Object.keys(root).join(", ")}). The mapper needs reconciling.`,
      );
    }

    // Daily payload has no wind; use the current reading for today (index 0).
    const currentWindKph = num(
      root.current?.windspeed ?? root.current?.wind_speed,
    );

    const days: DailyForecast[] = (Array.isArray(rawDays) ? rawDays : []).map(
      (d: Record<string, any>, i: number) => ({
        date: String(d.date ?? d.datetime ?? d.day ?? "").slice(0, 10),
        tempMinC: num(d.temp_min ?? d.tempMin ?? d.minTemp),
        tempMaxC: num(d.temp_max ?? d.tempMax ?? d.maxTemp),
        windMaxKph:
          i === 0 ? currentWindKph : num(d.windspeed_max ?? d.windMax),
        precipMm: num(d.precipitation ?? d.precip ?? d.precip_mm ?? d.precipMm),
        condition: conditionFromWeatherCode(
          num(d.weathercode ?? d.weather_code),
        ),
      }),
    );

    return {
      location,
      fetchedAt: new Date().toISOString(),
      days,
    };
  }
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Decode a WMO weather-interpretation code (as returned by WeatherAI/Open-Meteo)
 * into a normalized condition label the UI and tones understand.
 * Reference: https://open-meteo.com/en/docs (WMO Weather interpretation codes)
 */
function conditionFromWeatherCode(code: number): string {
  if (code >= 95) return "storm"; // 95, 96, 99- thunderstorm
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "frost"; // snow
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain"; // drizzle/rain/showers
  if (code === 45 || code === 48 || code === 2 || code === 3) return "cloud"; // fog / cloudy
  return "clear"; // 0, 1
}
