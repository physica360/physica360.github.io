import { auth } from '../firebase';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  credits: number;
  provider: 'google' | 'password' | 'anonymous';
  savedSimulations: string[];
  role?: 'owner' | 'user' | 'guest';
  isOwner?: boolean;
  plan?: 'owner' | 'pro' | 'free';
}

const STORAGE_KEY = 'kinetix_auth_user';

/**
 * Display-only cache in localStorage. Never trusted for permissions, credits, or owner status;
 * those always come strictly from GET /api/me verified against Firebase Admin SDK.
 */
export function getStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.id !== 'string') return null;
    return {
      id: parsed.id,
      name: typeof parsed.name === 'string' ? parsed.name : 'Explorer',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      avatar: typeof parsed.avatar === 'string' ? parsed.avatar : '',
      credits: 0,
      provider: parsed.provider === 'password' ? 'password' : 'google',
      savedSimulations: [],
      role: 'user',
      isOwner: false,
      plan: 'free',
    };
  } catch {
    return null;
  }
}

export function saveUser(user: UserProfile | null) {
  if (!user) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    // Store only display metadata in localStorage; never persist privilege flags as authority
    const displayCache = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      provider: user.provider,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(displayCache));
  }
}

export async function getAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const current = auth.currentUser;
  if (current) {
    try {
      const token = await current.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Token retrieval failed; server will return 401 for protected routes
    }
  }
  return headers;
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const existingHeaders =
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : Array.isArray(init.headers)
        ? Object.fromEntries(init.headers)
        : (init.headers as Record<string, string> | undefined);

  const headers = await getAuthHeaders(existingHeaders);
  return fetch(input, { ...init, headers });
}

export function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/unauthorized-domain':
      return "This domain isn't authorized in Firebase. Add it in Firebase Console → Authentication → Settings → Authorized domains.";
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing. Please try again.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Redirecting to Google Sign-In...';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection and try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication. Please use Google Sign-In or enable Email/Password in Firebase Console.';
    default:
      return (err as { message?: string })?.message || 'Authentication failed. Please try again.';
  }
}
