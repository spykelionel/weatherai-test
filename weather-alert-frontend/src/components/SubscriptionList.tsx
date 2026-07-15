import { useState } from 'react';
import { api } from '@/lib/api';
import { RULE_META, Subscription } from '@/lib/types';
import { BoltIcon, RuleIcon } from './icons';

function ruleLabel(type: keyof typeof RULE_META, threshold?: number): string {
  const meta = RULE_META[type];
  return meta.needsThreshold ? `${meta.label} ${threshold}${meta.unit ?? ''}` : meta.label;
}

export function SubscriptionList({
  subscriptions,
  onDeleted,
  onTested,
}: {
  subscriptions: Subscription[];
  onDeleted: (id: string) => void;
  onTested: (fired: number) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const test = async (id: string) => {
    setBusyId(id);
    try {
      const res = await api.testSubscription(id);
      onTested(res.fired);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    try {
      await api.deleteSubscription(id);
      onDeleted(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card">
      <h2 className="text-base font-semibold">
        Active subscriptions ({subscriptions.length})
      </h2>
      <p className="mb-4 mt-1 text-xs text-dim">
        &ldquo;Check now&rdquo; evaluates the current forecast immediately instead of waiting for
        the next scheduled poll.
      </p>

      {subscriptions.length === 0 ? (
        <div className="px-2 py-7 text-center text-sm text-dim">
          No subscriptions yet. Create one to start receiving alerts.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {subscriptions.map((sub) => (
            <div key={sub.id} className="rounded-xl border border-line bg-panel2 p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">
                    {sub.label ?? sub.location.name ?? 'Subscription'}
                  </div>
                  <div className="mt-0.5 text-xs text-dim">
                    {sub.location.name ? `${sub.location.name} · ` : ''}
                    {sub.location.lat.toFixed(3)}, {sub.location.lon.toFixed(3)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent2 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent disabled:opacity-50"
                    disabled={busyId === sub.id}
                    onClick={() => test(sub.id)}
                  >
                    <BoltIcon size={13} />
                    {busyId === sub.id ? 'Checking…' : 'Check now'}
                  </button>
                  <button
                    className="rounded-lg bg-transparent px-2.5 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                    disabled={busyId === sub.id}
                    onClick={() => remove(sub.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {sub.rules.map((r, i) => (
                  <span className="chip-rule" key={i}>
                    <RuleIcon type={r.type} size={13} />
                    {ruleLabel(r.type, r.threshold)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
