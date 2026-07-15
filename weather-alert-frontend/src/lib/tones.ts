import { RuleType } from './types';

/** A visual tone shared across icons, borders, and badges. */
export type Tone = 'rain' | 'storm' | 'frost' | 'wind' | 'clear' | 'cloud' | 'hot';

export function conditionTone(condition: string): Tone {
  const c = condition.toLowerCase();
  if (c.includes('storm') || c.includes('thunder')) return 'storm';
  if (c.includes('frost') || c.includes('snow')) return 'frost';
  if (c.includes('rain') || c.includes('drizzle') || c.includes('shower')) return 'rain';
  if (c.includes('wind')) return 'wind';
  if (c.includes('cloud') || c.includes('overcast')) return 'cloud';
  return 'clear';
}

export function ruleTone(type: RuleType): Tone {
  switch (type) {
    case 'RAIN':
      return 'rain';
    case 'TEMP_ABOVE':
      return 'hot';
    case 'TEMP_BELOW':
    case 'FROST':
      return 'frost';
    case 'WIND_ABOVE':
      return 'wind';
  }
}

// Full class strings (safelisted in tailwind.config.js) so tones can be applied
// dynamically without breaking Tailwind's content scanning.
export const TONE_TEXT: Record<Tone, string> = {
  rain: 'text-rain',
  storm: 'text-storm',
  frost: 'text-frost',
  wind: 'text-wind',
  clear: 'text-clear',
  cloud: 'text-cloud',
  hot: 'text-hot',
};

export const TONE_BORDER: Record<Tone, string> = {
  rain: 'border-rain',
  storm: 'border-storm',
  frost: 'border-frost',
  wind: 'border-wind',
  clear: 'border-clear',
  cloud: 'border-cloud',
  hot: 'border-hot',
};

export const TONE_BADGE: Record<Tone, string> = {
  rain: 'bg-rain/15 text-rain',
  storm: 'bg-storm/15 text-storm',
  frost: 'bg-frost/15 text-frost',
  wind: 'bg-wind/15 text-wind',
  clear: 'bg-clear/15 text-clear',
  cloud: 'bg-cloud/15 text-cloud',
  hot: 'bg-hot/15 text-hot',
};
