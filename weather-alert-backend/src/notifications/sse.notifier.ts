import { Injectable } from '@nestjs/common';
import { Alert } from '../alerts/alert.entity';
import { AlertStream } from './alert-stream';
import { NotificationChannel } from './notification.channel';

/** Pushes alerts onto the live SSE stream consumed by the frontend. */
@Injectable()
export class SseNotifier implements NotificationChannel {
  readonly name = 'sse';

  constructor(private readonly stream: AlertStream) {}

  async send(alert: Alert): Promise<void> {
    this.stream.publish(alert);
  }
}
