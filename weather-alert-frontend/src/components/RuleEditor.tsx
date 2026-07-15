import { Rule, RULE_META, RuleType } from '@/lib/types';
import { RuleIcon } from './icons';

const ALL_TYPES = Object.keys(RULE_META) as RuleType[];

// Hover hints explaining what each condition watches for.
const RULE_HINT: Record<RuleType, string> = {
  RAIN: 'Alert when rain is expected',
  TEMP_ABOVE: 'Alert when the daytime high exceeds your threshold (°C)',
  TEMP_BELOW: 'Alert when the overnight low drops below your threshold (°C)',
  WIND_ABOVE: 'Alert when wind speed exceeds your threshold (km/h)',
  FROST: 'Alert when frost is likely (near or below 0°C)',
};

/**
 * Lets the user toggle rule types on/off and set thresholds for the ones that
 * need them. Each condition is a rounded toggle pill — selected pills are
 * highlighted; there are no checkboxes. Controlled: the parent owns the rules.
 */
export function RuleEditor({
  rules,
  onChange,
}: {
  rules: Rule[];
  onChange: (rules: Rule[]) => void;
}) {
  const isActive = (type: RuleType) => rules.some((r) => r.type === type);

  const toggle = (type: RuleType) => {
    if (isActive(type)) {
      onChange(rules.filter((r) => r.type !== type));
    } else {
      const meta = RULE_META[type];
      onChange([
        ...rules,
        { type, threshold: meta.needsThreshold ? meta.placeholder : undefined },
      ]);
    }
  };

  const setThreshold = (type: RuleType, value: string) => {
    const n = value === '' ? undefined : Number(value);
    onChange(rules.map((r) => (r.type === type ? { ...r, threshold: n } : r)));
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs text-dim">Alert me when…</span>
      <div className="flex flex-wrap gap-2">
        {ALL_TYPES.map((type) => {
          const meta = RULE_META[type];
          const active = isActive(type);
          const rule = rules.find((r) => r.type === type);
          return (
            <span
              key={type}
              className={[
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition',
                active
                  ? 'border-accent bg-accent/15 text-accent shadow-[0_0_0_1px_rgba(79,156,249,0.35)]'
                  : 'border-line bg-panel2 text-dim hover:border-accent/60 hover:text-ink',
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => toggle(type)}
                title={RULE_HINT[type]}
                aria-pressed={active}
                className="flex items-center gap-1.5 font-medium"
              >
                <RuleIcon type={type} size={15} />
                {meta.label}
              </button>
              {active && meta.needsThreshold && (
                <span className="flex items-center gap-1 border-l border-accent/30 pl-2">
                  <input
                    className="w-12 rounded bg-transparent text-xs text-ink outline-none [appearance:textfield]"
                    type="number"
                    value={rule?.threshold ?? ''}
                    onChange={(e) => setThreshold(type, e.target.value)}
                    aria-label={`${meta.label} threshold`}
                    title={`Threshold in ${meta.unit}`}
                  />
                  <span className="text-dim">{meta.unit}</span>
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
