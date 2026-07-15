import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AlertMatch } from '../rules/rule.types';
import { NotificationService } from '../notifications/notification.service';
import { Subscription } from '../subscriptions/subscription.entity';
import { Alert } from './alert.entity';

const HISTORY_CAP = 200;
const DEDUPE_RETENTION_MS = 48 * 60 * 60 * 1000;

/**
 * Turns rule matches into fired alerts. Two reliability responsibilities:
 *  - idempotency: the same (subscription, rule, day) fires at most once, so a
 *    condition alerts once per day rather than on every scheduler tick.
 *  - bounded history: a capped ring buffer of recent alerts for the /alerts
 *    endpoint, so memory never grows without limit.
 */
@Injectable()
export class AlertsService {
  private readonly history: Alert[] = [];
  private readonly firedKeys = new Map<string, number>(); // key -> firedAt ms
  private totalFired = 0;

  constructor(private readonly notifications: NotificationService) {}

  /**
   * Process matches for one subscription: dedupe, record, dispatch.
   * Returns the alerts that were newly fired this call.
   */
  async process(subscription: Subscription, matches: AlertMatch[]): Promise<Alert[]> {
    const fired: Alert[] = [];
    const nowMs = Date.now();
    this.evictExpiredKeys(nowMs);

    for (const match of matches) {
      const key = this.dedupeKey(subscription.id, match);
      if (this.firedKeys.has(key)) continue;

      this.firedKeys.set(key, nowMs);
      const alert: Alert = {
        ...match,
        id: randomUUID(),
        subscriptionId: subscription.id,
        subscriptionLabel: subscription.label,
        location: subscription.location,
        firedAt: new Date(nowMs).toISOString(),
      };

      this.record(alert);
      await this.notifications.dispatch(alert);
      fired.push(alert);
    }
    return fired;
  }

  /** Most recent alerts first. */
  recent(limit = 50): Alert[] {
    return this.history.slice(-limit).reverse();
  }

  metrics(): { totalFired: number; historySize: number; dedupeKeys: number } {
    return {
      totalFired: this.totalFired,
      historySize: this.history.length,
      dedupeKeys: this.firedKeys.size,
    };
  }

  private dedupeKey(subscriptionId: string, match: AlertMatch): string {
    return `${subscriptionId}:${match.rule.type}:${match.day.date}`;
  }

  private record(alert: Alert): void {
    this.history.push(alert);
    if (this.history.length > HISTORY_CAP) this.history.shift();
    this.totalFired++;
  }

  private evictExpiredKeys(nowMs: number): void {
    for (const [key, firedAt] of this.firedKeys) {
      if (nowMs - firedAt > DEDUPE_RETENTION_MS) this.firedKeys.delete(key);
    }
  }
}
