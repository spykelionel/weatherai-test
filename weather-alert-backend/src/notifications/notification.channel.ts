import { Alert } from "../alerts/alert.entity";

/**
 * A delivery destination for alerts. New channels (email, WeatherAI's SMS
 * gateway at the Scale tier, Slack, push) are added by implementing this one
 * interface- the rest of the system is unaware of how alerts are delivered.
 */
export interface NotificationChannel {
  readonly name: string;
  send(alert: Alert): Promise<void>;
}

/** DI token collecting every registered channel. */
export const NOTIFICATION_CHANNELS = "NOTIFICATION_CHANNELS";
