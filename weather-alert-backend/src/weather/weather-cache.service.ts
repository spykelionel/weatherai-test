import { Injectable } from '@nestjs/common';

interface CacheEntry<T> {
  value: T;
  expiresAtMs: number;
}

/**
 * Tiny in-memory TTL cache. Its job in this system is to collapse many
 * subscriptions in the same area into a single upstream WeatherAI call, which
 * is the primary defense against exhausting the free-tier request quota.
 *
 * `now` is injectable so cache expiry is deterministic in tests.
 */
@Injectable()
export class WeatherCacheService {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private hits = 0;
  private misses = 0;

  /** Overridable clock so cache expiry is deterministic in tests. */
  now: () => number = () => Date.now();

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (entry.expiresAtMs <= this.now()) {
      this.store.delete(key);
      this.misses++;
      return undefined;
    }
    this.hits++;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, { value, expiresAtMs: this.now() + ttlMs });
  }

  /** Snapshot of cache effectiveness for the /metrics endpoint. */
  stats(): { hits: number; misses: number; size: number; hitRate: number } {
    const total = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      size: this.store.size,
      hitRate: total === 0 ? 0 : Number((this.hits / total).toFixed(3)),
    };
  }
}
