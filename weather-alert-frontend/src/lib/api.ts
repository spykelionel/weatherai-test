import {
  Alert,
  CreateSubscriptionInput,
  Subscription,
} from './types';

export const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3001';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Only send Content-Type when there's a body. On a GET it would add a custom
  // header, turning a "simple" request into a CORS-preflighted one for no reason.
  const headers =
    init?.body !== undefined
      ? { 'Content-Type': 'application/json', ...init?.headers }
      : init?.headers;
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      const m = body?.message;
      message = Array.isArray(m) ? m.join(', ') : (m ?? message);
    } catch {
      /* non-JSON error body */
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  listSubscriptions: () => request<Subscription[]>('/subscriptions'),

  createSubscription: (input: CreateSubscriptionInput) =>
    request<Subscription>('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  deleteSubscription: (id: string) =>
    request<void>(`/subscriptions/${id}`, { method: 'DELETE' }),

  testSubscription: (id: string) =>
    request<{ fired: number; alerts: Alert[] }>(`/subscriptions/${id}/test`, {
      method: 'POST',
    }),

  recentAlerts: () => request<Alert[]>('/alerts?limit=50'),

  health: () =>
    request<{ status: string; uptimeSec: number; lastTickAt: string | null }>(
      '/health',
    ),
};
