import { DailyForecast } from '../weather/weather.types';

/**
 * Supported trigger types. Deliberately a small, concrete set (mirroring
 * WeatherAI's own trigger vocabulary) rather than an open-ended rule DSL.
 */
export type RuleType =
  | 'RAIN'
  | 'TEMP_ABOVE'
  | 'TEMP_BELOW'
  | 'WIND_ABOVE'
  | 'FROST';

export interface Rule {
  type: RuleType;
  /** Threshold in °C (TEMP_*) or km/h (WIND_ABOVE). Ignored by RAIN/FROST. */
  threshold?: number;
}

/** A rule that was satisfied by a specific day's forecast. */
export interface AlertMatch {
  rule: Rule;
  day: DailyForecast;
  reason: string;
}

/** Rule types that require a numeric threshold to be meaningful. */
export const THRESHOLD_RULES: ReadonlySet<RuleType> = new Set<RuleType>([
  'TEMP_ABOVE',
  'TEMP_BELOW',
  'WIND_ABOVE',
]);
