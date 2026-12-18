export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function subscribeLiveUpdates(onEvent: (eventName: string, data: unknown) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const es = new EventSource(`${API_BASE}/events/stream`);
  const handler = (name: string) => (ev: MessageEvent) => {
    try {
      onEvent(name, JSON.parse(ev.data));
    } catch {
      onEvent(name, ev.data);
    }
  };
  const h1 = handler('state_updated');
  const h2 = handler('location_updated');
  const h3 = handler('urgent_help_alert');
  es.addEventListener('state_updated', h1);
  es.addEventListener('location_updated', h2);
  es.addEventListener('urgent_help_alert', h3);
  return () => {
    es.close();
  };
}
