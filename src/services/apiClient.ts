import { auth } from '../firebase';

const RAW_API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '';
export const API_BASE_URL = RAW_API_BASE.trim().replace(/\/+$/, '');

export const SLOW_SERVER_MESSAGE = 'Waking up the server, this can take up to a minute...';

type SlowWakeupListener = (message: string) => void;
const slowWakeupListeners = new Set<SlowWakeupListener>();

export function onSlowApiWakeup(listener: SlowWakeupListener): () => void {
  slowWakeupListeners.add(listener);
  return () => {
    slowWakeupListeners.delete(listener);
  };
}

export function resolveApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
}

/**
 * Single frontend API helper:
 * - Prefixes every `/api` request with `VITE_API_BASE_URL`
 * - Attaches the current Firebase ID token when signed in
 * - Notifies listeners with SLOW_SERVER_MESSAGE if the server takes > 3.5s (Render cold start)
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> =
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : Array.isArray(init.headers)
        ? Object.fromEntries(init.headers)
        : { ...(init.headers as Record<string, string> | undefined) };

  const current = auth.currentUser;
  if (current && !headers.Authorization && !headers.authorization) {
    try {
      const token = await current.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Token retrieval failed; server will return 401 for protected routes
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  if (typeof window !== 'undefined' && slowWakeupListeners.size > 0) {
    timer = setTimeout(() => {
      slowWakeupListeners.forEach((fn) => fn(SLOW_SERVER_MESSAGE));
    }, 3500);
  }

  try {
    return await fetch(resolveApiUrl(input), { ...init, headers });
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
