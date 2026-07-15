import { useEffect, useRef, useState } from 'react';
import { API_BASE } from './api';
import { Alert } from './types';

export type ConnectionState = 'connecting' | 'open' | 'closed';

/**
 * Subscribes to the backend's SSE alert stream. The backend emits named events
 * (`alert`, `heartbeat`), so we listen for `alert` specifically. EventSource
 * auto-reconnects; we surface the connection state for the UI.
 *
 * `seed` primes the feed with alerts already fired before the page loaded.
 */
export function useAlertStream(seed: Alert[] = []): {
  alerts: Alert[];
  connection: ConnectionState;
} {
  const [alerts, setAlerts] = useState<Alert[]>(seed);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const seenIds = useRef<Set<string>>(new Set(seed.map((a) => a.id)));

  // Re-seed if the initial fetch resolves after mount.
  useEffect(() => {
    setAlerts((prev) => {
      const fresh = seed.filter((a) => !seenIds.current.has(a.id));
      fresh.forEach((a) => seenIds.current.add(a.id));
      return fresh.length ? [...fresh, ...prev] : prev;
    });
  }, [seed]);

  useEffect(() => {
    const es = new EventSource(`${API_BASE}/alerts/stream`);

    es.addEventListener('open', () => setConnection('open'));
    es.addEventListener('error', () => setConnection('connecting'));
    es.addEventListener('alert', (event) => {
      setConnection('open');
      try {
        const alert = JSON.parse((event as MessageEvent).data) as Alert;
        if (seenIds.current.has(alert.id)) return;
        seenIds.current.add(alert.id);
        setAlerts((prev) => [alert, ...prev].slice(0, 100));
      } catch {
        /* ignore malformed frame */
      }
    });

    return () => es.close();
  }, []);

  return { alerts, connection };
}
