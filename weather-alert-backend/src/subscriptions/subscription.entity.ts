import { Rule } from '../rules/rule.types';
import { GeoPoint } from '../weather/weather.types';

export interface Subscription {
  id: string;
  label?: string;
  location: GeoPoint;
  rules: Rule[];
  createdAt: string;
}
