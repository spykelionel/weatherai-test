import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { APP_CONFIG } from '../config/config.module';
import { AppConfig } from '../config/configuration';
import { EvaluationService } from '../evaluation/evaluation.service';

const INTERVAL_NAME = 'alert-poll';

/**
 * Drives the event loop of the platform: every POLL_MS it evaluates all
 * subscriptions. Two safeguards make it production-shaped:
 *  - a reentrancy guard so a slow tick never overlaps the next one
 *  - full isolation: a thrown tick is logged, never crashes the process
 *
 * The interval is config-driven (not a fixed @Cron) so demos can poll fast and
 * production can poll conservatively to respect the API quota.
 */
@Injectable()
export class AlertSchedulerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AlertSchedulerService.name);
  private isTicking = false;
  private tickCount = 0;
  private lastTickAt: string | null = null;
  private lastTickDurationMs = 0;
  private lastFired = 0;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly evaluation: EvaluationService,
    private readonly registry: SchedulerRegistry,
  ) {}

  onModuleInit(): void {
    const handle = setInterval(() => void this.tick(), this.config.pollMs);
    this.registry.addInterval(INTERVAL_NAME, handle);
    this.logger.log(`Scheduler started, polling every ${this.config.pollMs}ms`);
  }

  onModuleDestroy(): void {
    if (this.registry.doesExist('interval', INTERVAL_NAME)) {
      this.registry.deleteInterval(INTERVAL_NAME);
    }
  }

  async tick(): Promise<void> {
    if (this.isTicking) {
      this.logger.warn('Previous tick still running; skipping this cycle');
      return;
    }
    this.isTicking = true;
    const started = Date.now();
    try {
      const { evaluated, fired } = await this.evaluation.evaluateAll();
      this.lastFired = fired;
      if (fired > 0) {
        this.logger.log(`Tick evaluated ${evaluated} subscription(s), fired ${fired} alert(s)`);
      }
    } catch (err) {
      this.logger.error(`Tick failed: ${(err as Error).message}`, (err as Error).stack);
    } finally {
      this.tickCount++;
      this.lastTickDurationMs = Date.now() - started;
      this.lastTickAt = new Date().toISOString();
      this.isTicking = false;
    }
  }

  metrics(): {
    pollMs: number;
    tickCount: number;
    lastTickAt: string | null;
    lastTickDurationMs: number;
    lastFired: number;
    isTicking: boolean;
  } {
    return {
      pollMs: this.config.pollMs,
      tickCount: this.tickCount,
      lastTickAt: this.lastTickAt,
      lastTickDurationMs: this.lastTickDurationMs,
      lastFired: this.lastFired,
      isTicking: this.isTicking,
    };
  }
}
