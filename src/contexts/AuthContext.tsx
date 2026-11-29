import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { apiFetch } from '../services/apiClient';
import {
  getStoredUser,
  saveUser,
  mapFirebaseAuthError,
  type UserProfile,
} from '../services/authService';
import type {
  SavedModelRecord,
  SimulationSpec,
  UserProfileDoc,
} from '../types/simulation';

export const MAX_FREE_BUILDS = 2;
const GUEST_BUILDS_STORAGE_KEY = 'kinetix3d_guest_builds_v1';
const SAVED_MODELS_STORAGE_KEY = 'kinetix3d_saved_models_v1';

export function normalizePromptKey(prompt: string): string {
  const cleaned = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(build|create|make|generate|show|me|a|an|the|3d|model|simulation|of|for|please)\b/g, ' ')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);
  return cleaned.length >= 3 ? `p_${cleaned}` : `p_custom_${Math.abs(hashString(prompt))}`;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  userProfile: UserProfile | null;
  savedModels: SavedModelRecord[];
  authReady: boolean;
  buildsUsed: number;
  maxFreeBuilds: number;
  isOwner: boolean;
  isPro: boolean;
  canBuildAiModel: boolean;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  refreshProfileFromServer: () => Promise<UserProfile | null>;
  signInWithGoogle: () => Promise<UserProfile>;
  switchGoogleAccount: () => Promise<UserProfile>;
  signInWithEmail: (email: string, password: string) => Promise<UserProfile>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<UserProfile>;
  resendVerification: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
  recordCompletedBuild: (prompt: string, spec: SimulationSpec, fromCache?: boolean) => Promise<number>;
  lookupFirestoreCache: (prompt: string) => Promise<SimulationSpec | null>;
  deleteSavedModel: (modelId: string) => Promise<void>;
  submitUpgradeIntent: (plan: 'pro' | 'team', billingCycle: 'monthly' | 'annual') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => getStoredUser());
  const [user, setUser] = useState<User | null>(() => {
    const stored = getStoredUser();
    if (!stored) return null;
    return {
      uid: stored.id,
      email: stored.email,
      displayName: stored.name,
      photoURL: stored.avatar || null,
      emailVerified: false,
    };
  });
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [savedModels, setSavedModels] = useState<SavedModelRecord[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_MODELS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [guestBuilds, setGuestBuilds] = useState<number>(() => {
    try {
      const count = localStorage.getItem('kinetix_builds_count') || localStorage.getItem(GUEST_BUILDS_STORAGE_KEY);
      return count ? parseInt(count, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [authReady, setAuthReady] = useState(false);

  const applyServerUser = useCallback((fbUser: FirebaseUser, serverData: {
    uid: string;
    email: string;
    name: string;
    avatar: string;
    plan: 'owner' | 'pro' | 'free';
    credits: number;
    isOwner: boolean;
  }): UserProfile => {
    const owner = Boolean(serverData.isOwner);
    const prof: UserProfile = {
      id: serverData.uid || fbUser.uid,
      name: serverData.name || fbUser.displayName || 'Explorer',
      email: serverData.email || fbUser.email || '',
      avatar: serverData.avatar || fbUser.photoURL || '',
      credits: typeof serverData.credits === 'number' ? serverData.credits : 0,
      provider: fbUser.providerData[0]?.providerId === 'password' ? 'password' : 'google',
      savedSimulations: [],
      role: owner ? 'owner' : 'user',
      isOwner: owner,
      plan: owner ? 'owner' : serverData.plan || 'free',
    };
    saveUser(prof);
    setUserProfile(prof);
    setUser({
      uid: fbUser.uid,
      email: fbUser.email,
      displayName: prof.name,
      photoURL: prof.avatar || null,
      emailVerified: fbUser.emailVerified,
    });
    setProfile({
      uid: fbUser.uid,
      email: prof.email,
      displayName: prof.name,
      photoURL: prof.avatar || undefined,
      plan: prof.plan || 'free',
      buildsUsed: owner ? 0 : Number(localStorage.getItem('kinetix_builds_count') || '0'),
      maxFreeBuilds: owner ? Infinity : MAX_FREE_BUILDS,
    });
    return prof;
  }, []);

  const fetchMeFromServer = useCallback(
    async (fbUser: FirebaseUser): Promise<UserProfile> => {
      const token = await fbUser.getIdToken();
      const res = await apiFetch('/api/me', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const fallbackProf: UserProfile = {
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Explorer',
          email: fbUser.email || '',
          avatar: fbUser.photoURL || '',
          credits: 0,
          provider: fbUser.providerData[0]?.providerId === 'password' ? 'password' : 'google',
          savedSimulations: [],
          role: 'user',
          isOwner: false,
          plan: 'free',
        };
        saveUser(fallbackProf);
        setUserProfile(fallbackProf);
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fallbackProf.name,
          photoURL: fallbackProf.avatar || null,
          emailVerified: fbUser.emailVerified,
        });
        setProfile({
          uid: fbUser.uid,
          email: fallbackProf.email,
          displayName: fallbackProf.name,
          photoURL: fallbackProf.avatar || undefined,
          plan: 'free',
          buildsUsed: guestBuilds,
          maxFreeBuilds: MAX_FREE_BUILDS,
        });
        return fallbackProf;
      }
      const data = await res.json();
      return applyServerUser(fbUser, data);
    },
    [applyServerUser, guestBuilds]
  );

  const refreshProfileFromServer = useCallback(async (): Promise<UserProfile | null> => {
    if (!auth.currentUser) return null;
    return fetchMeFromServer(auth.currentUser);
  }, [fetchMeFromServer]);

  const getIdToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken(forceRefresh);
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          void fetchMeFromServer(res.user);
        }
      })
      .catch((err) => {
        console.warn('Firebase redirect result check:', err?.code || err?.message);
      });

    const unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
      if (fbUser) {
        void fetchMeFromServer(fbUser).finally(() => setAuthReady(true));
      } else {
        setUser(null);
        setProfile(null);
        setUserProfile(null);
        saveUser(null);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [fetchMeFromServer]);

  // Owner / Pro / Credits come ONLY from /api/me (never localStorage or client email lists)
  const isOwner = Boolean(userProfile?.isOwner);
  const isPro = isOwner || profile?.plan === 'pro' || profile?.plan === 'team' || profile?.plan === 'owner';
  const buildsUsed = isOwner ? 0 : guestBuilds;
  const maxFreeBuilds = isOwner ? Infinity : MAX_FREE_BUILDS;
  const canBuildAiModel = isOwner || isPro || (userProfile ? userProfile.credits > 0 : buildsUsed < maxFreeBuilds);

  const signInWithGoogle = useCallback(async (): Promise<UserProfile> => {
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, googleProvider);
      return await fetchMeFromServer(result.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        googleProvider.setCustomParameters({ prompt: 'select_account' });
        await signInWithRedirect(auth, googleProvider);
        throw new Error('Redirecting to Google Sign-In...');
      }
      throw new Error(mapFirebaseAuthError(err));
    }
  }, [fetchMeFromServer]);

  const switchGoogleAccount = useCallback(async (): Promise<UserProfile> => {
    try {
      await signOut(auth);
    } catch {}
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    return signInWithGoogle();
  }, [signInWithGoogle]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const cleanEmail = email.trim();
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        return await fetchMeFromServer(cred.user);
      } catch (err: unknown) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [fetchMeFromServer]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string): Promise<UserProfile> => {
      const cleanEmail = email.trim();
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {}
        return await fetchMeFromServer(cred.user);
      } catch (err: unknown) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [fetchMeFromServer]
  );

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {}
    setUser(null);
    setProfile(null);
    setUserProfile(null);
    saveUser(null);
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshUserVerification = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    return auth.currentUser.emailVerified;
  }, []);

  const recordCompletedBuild = useCallback(
    async (prompt: string, spec: SimulationSpec, fromCache = false): Promise<number> => {
      const current = Number(localStorage.getItem('kinetix_builds_count') || '0');
      const next = isOwner || fromCache ? current : current + 1;
      if (!isOwner && !fromCache) {
        localStorage.setItem('kinetix_builds_count', String(next));
        setGuestBuilds(next);
      }

      const newRecord: SavedModelRecord = {
        id: spec.id,
        ownerId: user?.uid || 'guest',
        title: spec.title,
        subtitle: spec.subtitle,
        category: spec.category,
        archetype: spec.archetype,
        prompt,
        specData: spec,
        spec,
        createdAt: new Date().toISOString(),
      };

      setSavedModels((prev) => {
        const updated = [newRecord, ...prev.filter((m) => m.id !== spec.id)].slice(0, 50);
        try {
          localStorage.setItem(SAVED_MODELS_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
        return updated;
      });

      return next;
    },
    [isOwner, user?.uid]
  );

  const lookupFirestoreCache = useCallback(async (_prompt: string) => null, []);
  const deleteSavedModel = useCallback(async (modelId: string) => {
    setSavedModels((prev) => prev.filter((m) => m.id !== modelId));
  }, []);

  const submitUpgradeIntent = useCallback(async () => {}, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        userProfile,
        savedModels,
        authReady,
        buildsUsed,
        maxFreeBuilds,
        isOwner,
        isPro,
        canBuildAiModel,
        getIdToken,
        refreshProfileFromServer,
        signInWithGoogle,
        switchGoogleAccount,
        signInWithEmail,
        signUpWithEmail,
        resendVerification,
        refreshUserVerification,
        logout,
        recordCompletedBuild,
        lookupFirestoreCache,
        deleteSavedModel,
        submitUpgradeIntent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
