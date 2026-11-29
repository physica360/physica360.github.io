import React from 'react';
import { Logo } from './Logo';

interface PhysicaLoaderProps {
  title?: string;
  subtitle?: string;
  progress?: number;
  fullScreen?: boolean;
  onSkip?: () => void;
}

export function PhysicaLoader({
  title,
  subtitle = 'Initializing 3D physics & geometry...',
  progress,
  fullScreen = true,
  onSkip,
}: PhysicaLoaderProps) {
  const pct = typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : undefined;

  return (
    <div
      className={`${
        fullScreen ? 'fixed inset-0 z-50' : 'relative h-full w-full min-h-[260px]'
      } flex flex-col items-center justify-center bg-[#0A0A0B] text-white px-6`}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 680px 420px at 50% 45%, rgba(139,92,246,0.18) 0%, transparent 72%)',
        }}
      />
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        {/* 03/04 Concept: Mobius P inside glowing orbital ring */}
        <div className="relative flex h-32 w-32 items-center justify-center">
          <svg
            className="absolute inset-0 h-full w-full physica-orbit-spin"
            viewBox="0 0 140 140"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="70"
              cy="70"
              r="62"
              stroke="rgba(139, 92, 246, 0.25)"
              strokeWidth="2"
            />
            <path
              d="M70 8 A62 62 0 0 1 132 70"
              stroke="url(#loader-arc)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="132" cy="70" r="4" fill="#E9D5FF" />
            <defs>
              <linearGradient id="loader-arc" x1="70" y1="8" x2="132" y2="70" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#60A5FA" />
              </linearGradient>
            </defs>
          </svg>
          <Logo variant="icon" size={84} animated />
        </div>

        <div className="mt-4 physica-fade-up">
          <Logo variant="wordmark" size={42} showTagline />
        </div>

        {title && (
          <p className="mt-3 font-mono text-xs tracking-wider text-violet-200 uppercase">
            {title}
          </p>
        )}

        <p className="mt-2 text-xs text-[#A5A6C2]">{subtitle}</p>

        {pct !== undefined && (
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C084FC] via-[#8B5CF6] to-[#60A5FA] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="mt-5 font-mono text-[11px] text-zinc-400 hover:text-zinc-200 underline underline-offset-4 cursor-pointer"
          >
            Skip loader →
          </button>
        )}
      </div>
    </div>
  );
}

export default PhysicaLoader;
