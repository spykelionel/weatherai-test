import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import { Subscription } from "./subscription.entity";

/**
 * Persistence contract for subscriptions. The rest of the app depends on this
 * interface, never on the concrete store- so swapping the in-memory Map for
 * Firestore/Postgres later is a one-class change with zero call-site edits.
 */
export interface SubscriptionRepository {
  create(data: Omit<Subscription, "id" | "createdAt">): Subscription;
  findAll(): Subscription[];
  findById(id: string): Subscription | undefined;
  delete(id: string): boolean;
}

/** DI token for the repository interface (interfaces vanish at runtime). */
export const SUBSCRIPTION_REPOSITORY = "SUBSCRIPTION_REPOSITORY";

/**
 * In-memory implementation- intentional for this 48h scope. State resets on
 * restart; that tradeoff is documented in the README. Backed by a Map for O(1)
 * lookup/delete by id.
 */
@Injectable()
export class InMemorySubscriptionRepository implements SubscriptionRepository {
  private readonly store = new Map<string, Subscription>();

  create(data: Omit<Subscription, "id" | "createdAt">): Subscription {
    const subscription: Subscription = {
      ...data,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.store.set(subscription.id, subscription);
    return subscription;
  }

  findAll(): Subscription[] {
    return [...this.store.values()];
  }

  findById(id: string): Subscription | undefined {
    return this.store.get(id);
  }

  delete(id: string): boolean {
    return this.store.delete(id);
  }
}
