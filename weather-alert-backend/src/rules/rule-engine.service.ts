import { Injectable } from "@nestjs/common";
import { DailyForecast, WeatherSnapshot } from "../weather/weather.types";
import { AlertMatch, Rule } from "./rule.types";

/** Rain is flagged at/above this much forecast precipitation. */
export const RAIN_MM_THRESHOLD = 1;
/** Frost when the daily minimum is at/below this temperature. */
export const FROST_TEMP_C = 0;

/**
 * Pure rule evaluation. No I/O, no clock reads, no side effects- every input
 * arrives via arguments, which makes this fully unit-testable and the natural
 * home for the platform's correctness guarantees.
 */
@Injectable()
export class RuleEngineService {
  /**
   * Evaluate every rule against the given days (default: only "today", the
   * first forecast day). Returns one match per (rule, day) that fires.
   */
  evaluate(
    rules: Rule[],
    snapshot: WeatherSnapshot,
    lookaheadDays = 1,
  ): AlertMatch[] {
    const days = snapshot.days.slice(0, Math.max(1, lookaheadDays));
    const matches: AlertMatch[] = [];

    for (const day of days) {
      for (const rule of rules) {
        const reason = this.check(rule, day);
        if (reason) matches.push({ rule, day, reason });
      }
    }
    return matches;
  }

  /** Returns a human-readable reason string if the rule fires, else null. */
  private check(rule: Rule, day: DailyForecast): string | null {
    switch (rule.type) {
      // Reasons describe the condition only; the day is carried structurally on
      // the alert (day.date) so each channel/UI can format it however it likes.
      case "RAIN":
        return day.precipMm >= RAIN_MM_THRESHOLD
          ? `Rain expected- ${day.precipMm}mm`
          : null;

      case "TEMP_ABOVE":
        return this.hasThreshold(rule) && day.tempMaxC > rule.threshold!
          ? `Max temp ${day.tempMaxC}°C exceeds ${rule.threshold}°C`
          : null;

      case "TEMP_BELOW":
        return this.hasThreshold(rule) && day.tempMinC < rule.threshold!
          ? `Min temp ${day.tempMinC}°C below ${rule.threshold}°C`
          : null;

      case "WIND_ABOVE":
        return this.hasThreshold(rule) && day.windMaxKph > rule.threshold!
          ? `Wind ${day.windMaxKph}km/h exceeds ${rule.threshold}km/h`
          : null;

      case "FROST":
        return day.tempMinC <= FROST_TEMP_C
          ? `Frost risk- min ${day.tempMinC}°C`
          : null;

      default:
        return null;
    }
  }

  private hasThreshold(rule: Rule): boolean {
    return (
      typeof rule.threshold === "number" && Number.isFinite(rule.threshold)
    );
  }
}
