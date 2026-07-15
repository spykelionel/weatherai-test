import { DailyForecast, WeatherSnapshot } from '../weather/weather.types';
import { Rule } from './rule.types';
import { RuleEngineService } from './rule-engine.service';

function day(overrides: Partial<DailyForecast>): DailyForecast {
  return {
    date: '2026-07-14',
    tempMinC: 15,
    tempMaxC: 25,
    windMaxKph: 10,
    precipMm: 0,
    condition: 'clear',
    ...overrides,
  };
}

function snapshot(...days: DailyForecast[]): WeatherSnapshot {
  return {
    location: { lat: 0, lon: 0 },
    fetchedAt: '2026-07-14T00:00:00.000Z',
    days,
  };
}

describe('RuleEngineService', () => {
  let engine: RuleEngineService;

  beforeEach(() => {
    engine = new RuleEngineService();
  });

  describe('RAIN', () => {
    const rule: Rule = { type: 'RAIN' };

    it('fires when precipitation >= 1mm', () => {
      const result = engine.evaluate([rule], snapshot(day({ precipMm: 5.8 })));
      expect(result).toHaveLength(1);
    });

    it('fires at exactly the 1mm threshold', () => {
      const result = engine.evaluate([rule], snapshot(day({ precipMm: 1 })));
      expect(result).toHaveLength(1);
    });

    it('does not fire on a dry day (< 1mm)', () => {
      const result = engine.evaluate([rule], snapshot(day({ precipMm: 0.3 })));
      expect(result).toHaveLength(0);
    });
  });

  describe('TEMP_ABOVE', () => {
    const rule: Rule = { type: 'TEMP_ABOVE', threshold: 32 };

    it('fires when max temp strictly exceeds threshold', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMaxC: 33 })))).toHaveLength(1);
    });

    it('does not fire exactly at the threshold (strict >)', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMaxC: 32 })))).toHaveLength(0);
    });

    it('never fires without a threshold', () => {
      const noThreshold: Rule = { type: 'TEMP_ABOVE' };
      expect(engine.evaluate([noThreshold], snapshot(day({ tempMaxC: 99 })))).toHaveLength(0);
    });
  });

  describe('TEMP_BELOW', () => {
    const rule: Rule = { type: 'TEMP_BELOW', threshold: 5 };

    it('fires when min temp is strictly below threshold', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMinC: 4 })))).toHaveLength(1);
    });

    it('does not fire exactly at the threshold', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMinC: 5 })))).toHaveLength(0);
    });
  });

  describe('WIND_ABOVE', () => {
    const rule: Rule = { type: 'WIND_ABOVE', threshold: 40 };

    it('fires when wind exceeds threshold', () => {
      expect(engine.evaluate([rule], snapshot(day({ windMaxKph: 55 })))).toHaveLength(1);
    });

    it('does not fire below threshold', () => {
      expect(engine.evaluate([rule], snapshot(day({ windMaxKph: 30 })))).toHaveLength(0);
    });
  });

  describe('FROST', () => {
    const rule: Rule = { type: 'FROST' };

    it('fires at 0°C (boundary inclusive)', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMinC: 0 })))).toHaveLength(1);
    });

    it('fires below freezing', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMinC: -3 })))).toHaveLength(1);
    });

    it('does not fire above freezing', () => {
      expect(engine.evaluate([rule], snapshot(day({ tempMinC: 1 })))).toHaveLength(0);
    });
  });

  describe('multi-rule and lookahead', () => {
    it('returns a match per satisfied rule on the same day', () => {
      const rules: Rule[] = [
        { type: 'RAIN' },
        { type: 'WIND_ABOVE', threshold: 40 },
      ];
      const result = engine.evaluate(
        rules,
        snapshot(day({ precipMm: 8, windMaxKph: 50 })),
      );
      expect(result).toHaveLength(2);
      expect(result.map((m) => m.rule.type).sort()).toEqual(['RAIN', 'WIND_ABOVE']);
    });

    it('only evaluates today by default', () => {
      const rules: Rule[] = [{ type: 'FROST' }];
      const result = engine.evaluate(
        rules,
        snapshot(day({ date: 'd0', tempMinC: 10 }), day({ date: 'd1', tempMinC: -5 })),
      );
      expect(result).toHaveLength(0);
    });

    it('evaluates future days when lookahead is increased', () => {
      const rules: Rule[] = [{ type: 'FROST' }];
      const result = engine.evaluate(
        rules,
        snapshot(day({ date: 'd0', tempMinC: 10 }), day({ date: 'd1', tempMinC: -5 })),
        2,
      );
      expect(result).toHaveLength(1);
      expect(result[0].day.date).toBe('d1');
    });

    it('includes a human-readable reason describing the condition', () => {
      const result = engine.evaluate(
        [{ type: 'TEMP_ABOVE', threshold: 30 }],
        snapshot(day({ tempMaxC: 35 })),
      );
      expect(result[0].reason).toContain('35');
      expect(result[0].reason).toContain('30');
    });
  });
});
