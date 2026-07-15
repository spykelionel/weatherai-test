import { Controller, Get } from '@nestjs/common';
import { AlertsService } from '../alerts/alerts.service';
import { NotificationService } from '../notifications/notification.service';
import { AlertSchedulerService } from '../scheduler/alert-scheduler.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { WeatherApiService } from '../weather/weather-api.service';

const startedAt = Date.now();

/**
 * Operational surface: liveness for load balancers and a consolidated metrics
 * view (cache hit rate, upstream latency/errors, scheduler ticks, alerts fired)
 * that makes the system's reliability characteristics observable at a glance.
 */
@Controller()
export class HealthController {
  constructor(
    private readonly weather: WeatherApiService,
    private readonly alerts: AlertsService,
    private readonly notifications: NotificationService,
    private readonly scheduler: AlertSchedulerService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  @Get('health')
  health(): { status: string; uptimeSec: number; lastTickAt: string | null } {
    return {
      status: 'ok',
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
      lastTickAt: this.scheduler.metrics().lastTickAt,
    };
  }

  @Get('metrics')
  metrics(): Record<string, unknown> {
    return {
      subscriptions: this.subscriptions.findAll().length,
      scheduler: this.scheduler.metrics(),
      weather: this.weather.metrics(),
      alerts: this.alerts.metrics(),
      notifications: this.notifications.metrics(),
    };
  }
}
