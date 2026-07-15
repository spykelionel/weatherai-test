import { Module } from "@nestjs/common";
import { AlertStream } from "./alert-stream";
import { ConsoleNotifier } from "./console.notifier";
import { NOTIFICATION_CHANNELS } from "./notification.channel";
import { NotificationService } from "./notification.service";
import { SseNotifier } from "./sse.notifier";

@Module({
  providers: [
    AlertStream,
    SseNotifier,
    ConsoleNotifier,
    // Aggregate all channels behind one token. Register a new notifier by
    // adding it here- nothing else changes.
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (sse: SseNotifier, console: ConsoleNotifier) => [
        sse,
        console,
      ],
      inject: [SseNotifier, ConsoleNotifier],
    },
    NotificationService,
  ],
  exports: [NotificationService, AlertStream],
})
export class NotificationsModule {}
