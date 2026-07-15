import { Module } from '@nestjs/common';
import { AlertsModule } from '../alerts/alerts.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SchedulerModule } from '../scheduler/scheduler.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { WeatherModule } from '../weather/weather.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    WeatherModule,
    AlertsModule,
    NotificationsModule,
    SchedulerModule,
    SubscriptionsModule,
  ],
  controllers: [HealthController],
})
export class HealthModule {}
