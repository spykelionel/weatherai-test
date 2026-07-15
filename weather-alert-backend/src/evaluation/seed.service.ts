import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module';
import { AppConfig } from '../config/configuration';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { EvaluationService } from './evaluation.service';

/**
 * Seeds a demo subscription on startup so a first-time visitor sees the app
 * work within seconds — critical since the app has no persistence and starts
 * empty on every (re)deploy. Then it runs one best-effort evaluation so the
 * live alert feed is already populated on first page load.
 *
 * Thresholds are intentionally broad (e.g. min-temp below 30°C) so at least one
 * rule reliably fires regardless of the day's weather. Disable with SEED_DEMO=false.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly subscriptions: SubscriptionsService,
    private readonly evaluation: EvaluationService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.config.seedDemo) return;
    if (this.subscriptions.findAll().length > 0) return;

    this.subscriptions.create({
      label: 'Kampala (demo)',
      location: { lat: 0.3476, lon: 32.5825, name: 'Kampala' },
      rules: [
        { type: 'RAIN' },
        { type: 'TEMP_BELOW', threshold: 30 },
        { type: 'WIND_ABOVE', threshold: 5 },
      ],
    });
    this.logger.log('Seeded demo subscription (SEED_DEMO=true).');

    // Warm the feed so the first visitor sees alerts without clicking. Best
    // effort: an upstream hiccup here must never block startup.
    try {
      const { fired } = await this.evaluation.evaluateAll();
      this.logger.log(`Demo warm-up evaluation fired ${fired} alert(s).`);
    } catch (err) {
      this.logger.warn(`Demo warm-up evaluation skipped: ${(err as Error).message}`);
    }
  }
}
