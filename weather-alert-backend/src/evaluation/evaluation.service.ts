import { Injectable, Logger } from '@nestjs/common';
import { Alert } from '../alerts/alert.entity';
import { AlertsService } from '../alerts/alerts.service';
import { RuleEngineService } from '../rules/rule-engine.service';
import { Subscription } from '../subscriptions/subscription.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { WeatherApiService } from '../weather/weather-api.service';

/**
 * The core evaluation step, shared by the scheduler (all subscriptions) and the
 * "test now" endpoint (one subscription):
 *   fetch forecast -> evaluate rules -> hand matches to AlertsService.
 *
 * Per-subscription failures are isolated so one bad location never aborts a
 * whole tick.
 */
@Injectable()
export class EvaluationService {
  private readonly logger = new Logger(EvaluationService.name);

  constructor(
    private readonly weather: WeatherApiService,
    private readonly rules: RuleEngineService,
    private readonly alerts: AlertsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  async evaluateAll(): Promise<{ evaluated: number; fired: number }> {
    const subs = this.subscriptions.findAll();
    let fired = 0;
    for (const sub of subs) {
      try {
        const alerts = await this.evaluateOne(sub);
        fired += alerts.length;
      } catch (err) {
        this.logger.warn(
          `Evaluation failed for subscription ${sub.id}: ${(err as Error).message}`,
        );
      }
    }
    return { evaluated: subs.length, fired };
  }

  async evaluateOne(subscription: Subscription): Promise<Alert[]> {
    const snapshot = await this.weather.getForecast(subscription.location, 3);
    const matches = this.rules.evaluate(subscription.rules, snapshot);
    return this.alerts.process(subscription, matches);
  }

  /** Force-evaluate one subscription by id (used by the test endpoint). */
  async evaluateById(id: string): Promise<Alert[]> {
    return this.evaluateOne(this.subscriptions.findOne(id));
  }
}
