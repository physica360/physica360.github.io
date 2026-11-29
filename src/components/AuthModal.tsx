import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, RefreshCw, X, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from './Logo';
import type { UserProfile } from '../services/authService';

interface AuthModalProps {
  open?: boolean;
  isOpen?: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  currentUser?: UserProfile | null;
  onUserChange?: (user: UserProfile | null) => void;
  isCompulsory?: boolean;
}

export function AuthModal({
  open,
  isOpen,
  onClose,
  onSuccess,
  currentUser,
  onUserChange,
  isCompulsory = false,
}: AuthModalProps) {
  const isVisible = open ?? isOpen ?? false;
  const {
    user,
    signInWithGoogle,
    switchGoogleAccount,
    signInWithEmail,
    signUpWithEmail,
    resendVerification,
    refreshUserVerification,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isVisible) return null;

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      return 'Google Sign-In popup was closed before finishing. Click Continue with Google to try again.';
    }
    if (code === 'auth/unauthorized-domain') {
      return `This domain (${window.location.hostname}) is not authorized in Firebase OAuth yet. You can sign in directly with your Google email and password below.`;
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In above.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Switch to Create Account if you are a new user.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to Sign In.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a password with at least 6 characters.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  async function handleGoogle(forceSwitch = false) {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const profile = forceSwitch ? await switchGoogleAccount() : await signInWithGoogle();
      onUserChange?.(profile);
      onSuccess?.(
        profile.isOwner
          ? `Welcome Platform Owner ${profile.name}! Infinite credits active.`
          : `Signed in with Google as ${profile.name}`
      );
      onClose();
    } catch (err: any) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (mode === 'signin') {
        const profile = await signInWithEmail(email, password);
        onUserChange?.(profile);
        onSuccess?.(
          profile.isOwner
            ? 'Platform Owner signed in! Unlimited credits active.'
            : `Signed in successfully as ${profile.name}`
        );
        onClose();
      } else {
        const newProfile = await signUpWithEmail(email, password, displayName);
        onUserChange?.(newProfile);
        setInfoMsg(
          newProfile.isOwner
            ? 'Owner account activated with unlimited credits!'
            : 'Account created! You are now signed in.'
        );
        setTimeout(() => onClose(), 900);
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRefreshVerify() {
    setBusy(true);
    try {
      const ok = await refreshUserVerification();
      if (ok) {
        onSuccess?.('Email verified. Your workspace is synced.');
        onClose();
      } else {
        setInfoMsg('Email not verified yet. Open the link sent to your inbox and try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040308]/85 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
    >
      <div className="relative w-full max-w-[420px] border border-violet-500/25 bg-[#0C0B16]/95 p-6 text-[#F5F5F7] shadow-[0_0_60px_rgba(139,92,246,0.2)] rounded-2xl">
        {!isCompulsory && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center border border-white/10 text-[#8A8A93] hover:text-white hover:border-white/25 transition-colors rounded-lg"
            aria-label="Close sign in dialog"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {isCompulsory && (
          <div className="mb-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-blue-500/30 bg-blue-500/10 text-blue-300 font-mono text-[10px] tracking-wider uppercase">
            <ShieldAlert className="size-3" />
            <span>MANDATORY SIGN-IN · INSTITUTIONAL OR GOOGLE</span>
          </div>
        )}

        <div className="mb-2 flex items-center justify-between gap-2">
          <Logo variant="full" size={26} />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A8A93]">
            ACCOUNT
          </span>
        </div>
        <h2 className="mt-2 text-2xl font-medium tracking-tight text-[#F5F5F7]">
          {mode === 'signin' ? 'Sign in to ' : 'Create your '}
          <span className="font-editorial italic font-normal text-white">Studio</span>
        </h2>
        <p className="mt-1.5 text-sm text-[#8A8A93]">
          Sync saved 3D models across devices and track your 2 complimentary AI builds.
        </p>

        {user && !user.emailVerified && (
          <div className="mt-4 border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <div>
                <p className="font-medium">Verification pending for {user.email}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRefreshVerify}
                    className="inline-flex items-center gap-1.5 border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-white/20"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Check Verification
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void resendVerification()}
                    className="text-[11px] text-amber-200 underline underline-offset-2"
                  >
                    Resend link
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Google One-Click Auth */}
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogle(false)}
          className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full bg-[#F5F5F7] px-4 py-2.5 text-sm font-medium text-[#0A0A0B] hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#0A0A0B"
              d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.97 2.99v2.48h3.19c1.86-1.71 2.94-4.24 2.94-7.24 0-.42-.04-.82-.25-1.21z"
            />
            <path
              fill="#0A0A0B"
              fillOpacity="0.72"
              d="M12.17 22c2.65 0 4.88-.88 6.5-2.38l-3.19-2.48c-.88.59-2 .94-3.31.94-2.54 0-4.7-1.72-5.47-4.03H3.41v2.56C5.03 19.83 8.34 22 12.17 22z"
            />
            <path
              fill="#0A0A0B"
              fillOpacity="0.55"
              d="M6.7 14.05A5.99 5.99 0 0 1 6.38 12c0-.71.12-1.4.32-2.05V7.39H3.41A9.97 9.97 0 0 0 2.17 12c0 1.61.39 3.14 1.24 4.61l3.29-2.56z"
            />
            <path
              fill="#0A0A0B"
              fillOpacity="0.85"
              d="M12.17 5.92c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.97 14.82 2 12.17 2 8.34 2 5.03 4.17 3.41 7.39l3.29 2.56c.77-2.31 2.93-4.03 5.47-4.03z"
            />
          </svg>
          Continue with Google
        </button>
        <p className="mt-2 text-center font-mono text-[10px] tracking-[0.06em] text-[#8A8A93]">
          Choose any Google account from your laptop or phone · Account picker always enabled
        </p>
        {currentUser && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle(true)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1.5 text-[11px] font-medium text-violet-200 hover:bg-violet-500/20 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Switch to another Google account ({currentUser.email})
          </button>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A8A93]">
            or email
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border border-white/10 bg-[#0A0A0B] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
            }}
            className={`py-1.5 font-medium transition-colors ${
              mode === 'signin'
                ? 'bg-[#1D1D21] text-white'
                : 'text-[#8A8A93] hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
            className={`py-1.5 font-medium transition-colors ${
              mode === 'signup'
                ? 'bg-[#1D1D21] text-white'
                : 'text-[#8A8A93] hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8A93] mb-1">
                Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ada Lovelace"
                required
                className="w-full border border-white/10 bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F5F7] placeholder:text-[#55555E] focus:border-white/35 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8A93] mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
              required
              className="w-full border border-white/10 bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F5F7] placeholder:text-[#55555E] focus:border-white/35 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8A93] mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
              className="w-full border border-white/10 bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F5F7] placeholder:text-[#55555E] focus:border-white/35 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p className="border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              {infoMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 border border-white/15 bg-[#1B1B1F] px-4 py-2.5 text-sm font-medium text-[#F5F5F7] hover:bg-[#25252B] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Mail className="h-4 w-4 text-[#8A8A93]" />
            <span>{mode === 'signin' ? 'Sign In with Email' : 'Create Email Account'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
