import { useState } from 'react';
import { api } from '@/lib/api';
import { GeoPoint, Rule, Subscription } from '@/lib/types';
import { LocationPicker } from './LocationPicker';
import { RuleEditor } from './RuleEditor';

const DEFAULT_LOCATION: GeoPoint = { lat: 0.3476, lon: 32.5825, name: 'Kampala' };

export function SubscriptionForm({
  onCreated,
}: {
  onCreated: (sub: Subscription) => void;
}) {
  const [label, setLabel] = useState('');
  const [location, setLocation] = useState<GeoPoint>(DEFAULT_LOCATION);
  const [rules, setRules] = useState<Rule[]>([{ type: 'RAIN' }]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rules.length === 0) {
      setError('Pick at least one condition to watch.');
      return;
    }
    const missingThreshold = rules.find(
      (r) =>
        (r.type === 'TEMP_ABOVE' || r.type === 'TEMP_BELOW' || r.type === 'WIND_ABOVE') &&
        (r.threshold === undefined || Number.isNaN(r.threshold)),
    );
    if (missingThreshold) {
      setError(`Set a threshold for "${missingThreshold.type}".`);
      return;
    }

    setSubmitting(true);
    try {
      const sub = await api.createSubscription({
        label: label.trim() || undefined,
        location,
        rules,
      });
      onCreated(sub);
      setLabel('');
      setRules([{ type: 'RAIN' }]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2 className="text-base font-semibold">Create an alert subscription</h2>
      <p className="mb-4 mt-1 text-xs text-dim">
        Search for a location and choose the conditions you care about.
      </p>

      {error && (
        <div className="mb-3.5 rounded-lg border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </div>
      )}

      <label className="mb-3.5 block text-xs text-dim">
        <span className="mb-1.5 block">Label (optional)</span>
        <input
          className="field-input"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Weekend hike, Farm plot A"
        />
      </label>

      <LocationPicker value={location} onChange={setLocation} />

      <div className="h-4" />
      <RuleEditor rules={rules} onChange={setRules} />

      <button className="btn-primary mt-4" type="submit" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create subscription'}
      </button>
    </form>
  );
}
