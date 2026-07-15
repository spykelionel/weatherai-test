/**
 * Normalized, provider-agnostic weather model used everywhere inside the app.
 *
 * The raw WeatherAI response shape is intentionally NOT exposed beyond
 * WeatherApiService- that service maps upstream JSON into these types so the
 * rest of the system never depends on a third party's field names.
 *
 * NOTE: the raw->snapshot mapper (mapRawToSnapshot) must be reconciled with a
 * real captured `/v1/weather` response before production use. See README.
 */

export interface GeoPoint {
  lat: number;
  lon: number;
  name?: string;
}

export interface DailyForecast {
  /** ISO date, yyyy-mm-dd. Index 0 is "today". */
  date: string;
  tempMinC: number;
  tempMaxC: number;
  /**
   * Max wind in km/h. WeatherAI's daily payload carries no wind, so this is
   * populated from `current.windspeed` for today (index 0) and left 0 for
   * future days.
   */
  windMaxKph: number;
  /** Total precipitation in mm (WeatherAI does not provide a probability). */
  precipMm: number;
  /** Normalized condition label, e.g. "rain", "clear", "storm". */
  condition: string;
}

export interface WeatherSnapshot {
  location: GeoPoint;
  fetchedAt: string;
  days: DailyForecast[];
}
