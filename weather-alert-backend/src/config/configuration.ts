/**
 * Central, typed configuration loaded once from the environment.
 * Keeping this in one place means every module reads the same validated values.
 */
export interface AppConfig {
  port: number;
  allowedOrigin: string;
  weatherApiKey: string;
  weatherBaseUrl: string;
  pollMs: number;
  cacheTtlMs: number;
  mockWeather: boolean;
  seedDemo: boolean;
}

function toInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadConfiguration(): AppConfig {
  return {
    port: toInt(process.env.PORT, 3001),
    allowedOrigin: process.env.ALLOWED_ORIGIN ?? 'http://localhost:3000',
    weatherApiKey: process.env.WEATHERAI_API_KEY ?? '',
    weatherBaseUrl: process.env.WEATHERAI_BASE_URL ?? 'https://api.weather-ai.co',
    // 60 min keeps a single-location demo (~720 calls/mo) within the 1,000/mo free tier.
    pollMs: toInt(process.env.POLL_MS, 60 * 60 * 1000),
    cacheTtlMs: toInt(process.env.CACHE_TTL_MS, 60 * 60 * 1000),
    // Live WeatherAI by default. Set MOCK_WEATHER=true only for offline dev/tests.
    mockWeather: (process.env.MOCK_WEATHER ?? 'false').toLowerCase() === 'true',
    // Seed a demo subscription on startup so a fresh visitor sees the app work immediately.
    seedDemo: (process.env.SEED_DEMO ?? 'true').toLowerCase() !== 'false',
  };
}
