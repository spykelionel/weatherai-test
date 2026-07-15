import { Inject, Injectable, Logger } from "@nestjs/common";
import { Alert } from "../alerts/alert.entity";
import {
  NOTIFICATION_CHANNELS,
  NotificationChannel,
} from "./notification.channel";

/**
 * Fans an alert out to every enabled channel. Uses allSettled so that a single
 * channel failure is logged but never blocks the others or the caller- a
 * reliability property you want in any notification pipeline.
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);
  private dispatched = 0;

  constructor(
    @Inject(NOTIFICATION_CHANNELS)
    private readonly channels: NotificationChannel[],
  ) {}

  async dispatch(alert: Alert): Promise<void> {
    const results = await Promise.allSettled(
      this.channels.map((channel) => channel.send(alert)),
    );
    results.forEach((result, i) => {
      if (result.status === "rejected") {
        this.logger.warn(
          `Channel "${this.channels[i].name}" failed: ${String(result.reason)}`,
        );
      }
    });
    this.dispatched++;
  }

  metrics(): { channels: string[]; dispatched: number } {
    return {
      channels: this.channels.map((c) => c.name),
      dispatched: this.dispatched,
    };
  }
}
