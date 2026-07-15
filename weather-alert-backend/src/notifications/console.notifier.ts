import { Injectable, Logger } from "@nestjs/common";
import { Alert } from "../alerts/alert.entity";
import { NotificationChannel } from "./notification.channel";

/**
 * Logs alerts to the server console. Stands in for a real provider (SMS/email)
 *- those are deliberately mocked; swapping in a live provider is one new
 * NotificationChannel implementation.
 */
@Injectable()
export class ConsoleNotifier implements NotificationChannel {
  readonly name = "console";
  private readonly logger = new Logger("AlertNotification");

  async send(alert: Alert): Promise<void> {
    this.logger.log(
      `[ALERT] ${alert.rule.type} for "${alert.subscriptionLabel ?? alert.subscriptionId}" ` +
        `@ ${alert.location.name ?? `${alert.location.lat},${alert.location.lon}`}- ${alert.reason}`,
    );
  }
}
