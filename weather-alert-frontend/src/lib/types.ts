// Shapes mirroring the backend contract (weather-alert-backend).

export type RuleType =
  | 'RAIN'
  | 'TEMP_ABOVE'
  | 'TEMP_BELOW'
  | 'WIND_ABOVE'
  | 'FROST';

export interface Rule {
  type: RuleType;
  threshold?: number;
}

export interface GeoPoint {
  lat: number;
  lon: number;
  name?: string;
}

export interface Subscription {
  id: string;
  label?: string;
  location: GeoPoint;
  rules: Rule[];
  createdAt: string;
}

export interface CreateSubscriptionInput {
  label?: string;
  location: GeoPoint;
  rules: Rule[];
}

export interface DailyForecast {
  date: string;
  tempMinC: number;
  tempMaxC: number;
  windMaxKph: number;
  precipMm: number;
  condition: string;
}

export interface Alert {
  id: string;
  subscriptionId: string;
  subscriptionLabel?: string;
  location: GeoPoint;
  rule: Rule;
  day: DailyForecast;
  reason: string;
  firedAt: string;
}

/** Metadata describing each rule type for the UI. */
export const RULE_META: Record<
  RuleType,
  { label: string; needsThreshold: boolean; unit?: string; placeholder?: number }
> = {
  RAIN: { label: 'Rain expected', needsThreshold: false },
  TEMP_ABOVE: { label: 'Temp above', needsThreshold: true, unit: '°C', placeholder: 32 },
  TEMP_BELOW: { label: 'Temp below', needsThreshold: true, unit: '°C', placeholder: 5 },
  WIND_ABOVE: { label: 'Wind above', needsThreshold: true, unit: 'km/h', placeholder: 40 },
  FROST: { label: 'Frost risk', needsThreshold: false },
};
