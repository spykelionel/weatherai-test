import { Injectable } from "@nestjs/common";
import { DailyForecast, GeoPoint, WeatherSnapshot } from "./weather.types";

/** Add `n` days to a yyyy-mm-dd string without pulling in a date library. */
export function addDays(isoDate: string, n: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/**
 * Deterministic pseudo-random in [0,1) from an integer seed. Deterministic on
 * purpose: the same location + day always yields the same forecast, so demos
 * and tests are reproducible and alerts don't flicker between polls.
 */
function seeded(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function hashLocation(lat: number, lon: number): number {
  return (
    Math.round((lat + 90) * 1000) * 100000 + Math.round((lon + 180) * 1000)
  );
}

/**
 * Generates realistic, varied forecasts with NO external calls or API quota.
 * Used when MOCK_WEATHER=true so the whole platform runs end-to-end offline-
 * and tuned so that common rules (rain / heat / wind / frost) actually fire.
 */
@Injectable()
export class MockWeatherProvider {
  buildSnapshot(
    location: GeoPoint,
    baseDate: string,
    days: number,
  ): WeatherSnapshot {
    const locSeed = hashLocation(location.lat, location.lon);
    const forecast: DailyForecast[] = [];

    for (let i = 0; i < days; i++) {
      const r = seeded(locSeed + i * 7.13);
      const wet = seeded(locSeed + i * 3.7) > 0.5;
      const precipMm = wet ? Number((seeded(locSeed + i) * 20).toFixed(1)) : 0;
      const tempBase = 8 + Math.round(r * 28); // 8..36 C
      const tempMaxC = tempBase + Math.round(seeded(locSeed + i * 1.9) * 6);
      const tempMinC = tempBase - Math.round(seeded(locSeed + i * 2.3) * 10);
      const windMaxKph = Math.round(seeded(locSeed + i * 5.1) * 70);

      forecast.push({
        date: addDays(baseDate, i),
        tempMinC,
        tempMaxC,
        windMaxKph,
        precipMm,
        condition: this.classify(precipMm, windMaxKph, tempMinC),
      });
    }

    return {
      location,
      fetchedAt: `${baseDate}T00:00:00.000Z`,
      days: forecast,
    };
  }

  private classify(precipMm: number, windKph: number, tempMin: number): string {
    if (windKph >= 60 && precipMm >= 5) return "storm";
    if (tempMin <= 0) return "frost";
    if (precipMm >= 1) return "rain";
    if (windKph >= 50) return "windy";
    return "clear";
  }
}
