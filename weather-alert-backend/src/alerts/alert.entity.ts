import { AlertMatch } from '../rules/rule.types';

/** A fired alert: a rule match tied to the subscription that produced it. */
export interface Alert extends AlertMatch {
  id: string;
  subscriptionId: string;
  subscriptionLabel?: string;
  location: { lat: number; lon: number; name?: string };
  firedAt: string;
}
