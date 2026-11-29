import React, { useId } from 'react';

export interface LogoProps {
  variant?: 'full' | 'icon' | 'wordmark';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  animated?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number> = {
  xs: 24,
  sm: 30,
  md: 36,
  lg: 48,
  xl: 120,
};

export function Logo({
  variant = 'full',
  size = 'md',
  animated = false,
  showTagline = false,
  className = '',
}: LogoProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const stemId = `mp-s-${uid}`;
  const outerId = `mp-o-${uid}`;
  const innerId = `mp-i-${uid}`;
  const edgeId = `mp-e-${uid}`;
  const glowId = `mp-g-${uid}`;

  const iconPx = typeof size === 'number' ? size : SIZE_MAP[size];
  const isCompact = iconPx <= 28;

  const mobiusIcon = (
    <svg
      width={iconPx}
      height={iconPx}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden={variant !== 'icon'}
      role={variant === 'icon' ? 'img' : undefined}
      aria-label={variant === 'icon' ? 'Physica360' : undefined}
      className={`shrink-0 ${animated ? 'physica-logo-pulse' : ''}`}
    >
      <defs>
        <linearGradient id={stemId} x1="22" y1="22" x2="48" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="50%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id={outerId} x1="28" y1="14" x2="98" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E9D5FF" />
          <stop offset="38%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id={innerId} x1="88" y1="30" x2="36" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="60%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#3B0764" />
        </linearGradient>
        <linearGradient id={edgeId} x1="24" y1="92" x2="42" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        {!isCompact && (
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      <g filter={!isCompact ? `url(#${glowId})` : undefined}>
        <path
          d="M40 46 C42 29 56 22 72 28 C88 34 95 52 87 68 C79 84 58 88 44 77 L44 61 C53 71 67 69 72 59 C77 49 71 39 60 39 C51 39 45 45 44 54 Z"
          fill={`url(#${innerId})`}
        />
        <path
          d="M25 54 C25 25 48 12 73 18 C96 24 106 49 97 72 C88 94 61 98 44 86 L44 68 C56 79 75 76 81 62 C87 48 78 33 62 32 C47 31 38 41 38 56 Z"
          fill={`url(#${outerId})`}
        />
        <path
          d="M25 50 C25 32 35 20 48 16 L43 32 C39 36 38 44 38 56 L38 103 L25 94 Z"
          fill={`url(#${stemId})`}
        />
        {!isCompact && (
          <>
            <path
              d="M25 94 L38 103 L44 97 L44 52 C44 43 48 36 55 33 L42 32 C38 36 38 44 38 56 L38 103 Z"
              fill={`url(#${edgeId})`}
              opacity="0.9"
            />
            <path
              d="M31 33 C42 18 65 14 82 23 C70 19 52 21 41 34 Z"
              fill="#F3E8FF"
              opacity="0.72"
            />
          </>
        )}
      </g>
    </svg>
  );

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        {mobiusIcon}
      </span>
    );
  }

  const fontSizePx = Math.max(17, Math.round(iconPx * 0.56));
  const wordmark = (
    <span className="inline-flex flex-col leading-none select-none">
      <span
        className="inline-flex items-baseline tracking-tight whitespace-nowrap font-display font-bold"
        style={{ fontSize: `${fontSizePx}px`, lineHeight: 1 }}
      >
        <span className="text-white">Physica</span>
        <span
          className="bg-clip-text text-transparent"
          style={{
            backgroundImage: 'linear-gradient(125deg, #F3E8FF 0%, #C084FC 48%, #7C3AED 100%)',
          }}
        >
          360°
        </span>
      </span>
      {showTagline && (
        <span
          className="mt-1 font-display uppercase text-zinc-400 tracking-[0.26em] text-right"
          style={{ fontSize: `${Math.max(9, Math.round(fontSizePx * 0.34))}px` }}
        >
          SCIENCE IN 360
        </span>
      )}
    </span>
  );

  if (variant === 'wordmark') {
    return (
      <span role="img" aria-label="Physica360" className={`inline-flex items-center ${className}`}>
        {wordmark}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label="Physica360"
      className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}
    >
      {mobiusIcon}
      {wordmark}
    </span>
  );
}

export default Logo;
