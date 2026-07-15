import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AlertsModule } from './alerts/alerts.module';
import { ConfigModule } from './config/config.module';
import { EvaluationModule } from './evaluation/evaluation.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { RulesModule } from './rules/rules.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { WeatherModule } from './weather/weather.module';

@Module({
  imports: [
    // Loads .env into process.env before our typed config factory reads it.
    NestConfigModule.forRoot({ isGlobal: true }),
    ConfigModule,
    ScheduleModule.forRoot(),
    WeatherModule,
    RulesModule,
    SubscriptionsModule,
    NotificationsModule,
    AlertsModule,
    EvaluationModule,
    SchedulerModule,
    HealthModule,
  ],
})
export class AppModule {}
