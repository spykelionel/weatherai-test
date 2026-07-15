import { useCallback, useEffect, useState } from 'react';
import { AlertFeed } from '@/components/AlertFeed';
import { CloudIcon, RainIcon, SunIcon } from '@/components/icons';
import { SubscriptionForm } from '@/components/SubscriptionForm';
import { SubscriptionList } from '@/components/SubscriptionList';
import { api, API_BASE } from '@/lib/api';
import { Alert, Subscription } from '@/lib/types';
import { useAlertStream } from '@/lib/useAlertStream';

export function App() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [seedAlerts, setSeedAlerts] = useState<Alert[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { alerts, connection } = useAlertStream(seedAlerts);

  const load = useCallback(async () => {
    try {
      const [subs, recent] = await Promise.all([
        api.listSubscriptions(),
        api.recentAlerts(),
      ]);
      setSubscriptions(subs);
      setSeedAlerts(recent);
      setLoadError(null);
    } catch {
      setLoadError(
        `Cannot reach the backend at ${API_BASE}. Is weather-alert-backend running?`,
      );
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // The initial load can fail if the backend isn't up yet. The SSE stream keeps
  // retrying in the background, so when it connects, re-fetch to clear the error
  // and pull in any subscriptions/alerts.
  useEffect(() => {
    if (connection === 'open') void load();
  }, [connection, load]);

  const connDot =
    connection === 'open' ? 'bg-ok' : connection === 'connecting' ? 'bg-warn animate-pulse' : 'bg-dim';

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-7">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-line bg-gradient-to-br from-[#1c2a44] to-[#101827] shadow-card">
            <SunIcon size={22} className="absolute left-2.5 top-2 text-clear opacity-90" />
            <CloudIcon size={20} className="absolute bottom-2.5 right-2 text-cloud" />
            <RainIcon size={18} className="absolute bottom-2 left-3 text-rain" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Weather Alert Platform</h1>
            <p className="mt-0.5 text-sm text-dim">
              Rule-based weather alerts over WeatherAI forecasts, streamed in real time.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 text-xs text-dim">
          <span className={`h-2.5 w-2.5 rounded-full ${connDot}`} />
          Backend {connection === 'open' ? 'connected' : connection}
        </span>
      </header>

      {loadError && (
        <div className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {loadError}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <SubscriptionForm onCreated={(sub) => setSubscriptions((prev) => [...prev, sub])} />
          <SubscriptionList
            subscriptions={subscriptions}
            onDeleted={(id) => setSubscriptions((prev) => prev.filter((s) => s.id !== id))}
            onTested={() => {
              /* fired alerts arrive over the SSE stream automatically */
            }}
          />
        </div>
        <AlertFeed alerts={alerts} connection={connection} />
      </div>
    </div>
  );
}
