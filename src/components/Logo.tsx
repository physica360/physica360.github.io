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
  const gradA = `p360-ga-${uid}`;
  const gradB = `p360-gb-${uid}`;
  const gradOrbit = `p360-go-${uid}`;
  const gradNum = `p360-gn-${uid}`;
  const glowId = `p360-glow-${uid}`;

  const iconPx = typeof size === 'number' ? size : SIZE_MAP[size];
  const isCompact = iconPx <= 28;

  const ribbonIcon = (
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
        <linearGradient id={gradA} x1="12" y1="14" x2="108" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id={gradB} x1="104" y1="18" x2="16" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id={gradOrbit} x1="10" y1="86" x2="110" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.25" />
          <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.3" />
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

      {/* Orbit ring & circling dots */}
      <g className={animated ? 'physica-orbit-spin' : ''} style={{ transformOrigin: '60px 60px' }}>
        <ellipse
          cx="60"
          cy="60"
          rx="50"
          ry="26"
          transform="rotate(-32 60 60)"
          stroke={`url(#${gradOrbit})`}
          strokeWidth={isCompact ? '2.2' : '1.2'}
        />
        <circle cx="96" cy="31" r={isCompact ? '4.5' : '3.4'} fill="#60A5FA" filter={!isCompact ? `url(#${glowId})` : undefined} />
        {!isCompact && <circle cx="96" cy="31" r="1.4" fill="#FFFFFF" />}
        {!isCompact && (
          <>
            <circle cx="17" cy="67" r="2.6" fill="#8B5CF6" filter={`url(#${glowId})`} />
            <circle cx="17" cy="67" r="1.0" fill="#E9D5FF" />
          </>
        )}
      </g>

      {/* Multi-strand ribbon loop */}
      <g
        className={animated ? 'physica-ribbon-spin' : ''}
        style={{ transformOrigin: '60px 60px' }}
        filter={!isCompact ? `url(#${glowId})` : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {isCompact ? (
          <>
            <path d="M56 18 C83 18 99 38 88 60 C77 82 38 88 30 64 C22 41 46 28 68 38 C91 49 96 79 75 95 C52 111 24 97 27 70 C30 44 36 18 56 18 Z" stroke={`url(#${gradA})`} strokeWidth="4.6" />
            <path d="M59 24.5 C77 24.5 90 41 80.5 60 C71 79 44 82 37.5 64 C31 46.5 49 35.5 66.5 44 C85 53 88.5 76 72 89 C55 102 33 91 34.5 70 C36 49.5 42 24.5 59 24.5 Z" stroke={`url(#${gradB})`} strokeWidth="4.0" opacity="0.92" />
            <path d="M61 31 C73.5 31 84 43 75.5 60 C67 77 48 78 42.5 64 C37 49.5 51 40.5 65.5 48 C81 56 83.5 74 70 85 C57 96 39 87 39.5 70 C40 52.5 46 31 61 31 Z" stroke="#A78BFA" strokeWidth="3.4" opacity="0.85" />
          </>
        ) : (
          <>
            <path d="M58 23 C79 23 93 40 83 60 C73 80 42 84 35 64 C28 45 48 33 67 42 C87 51 91 77 73 91 C54 105 30 93 32 70 C34 48 40 23 58 23 Z" stroke={`url(#${gradA})`} strokeWidth="1.35" opacity="0.95" />
            <path d="M59 25.5 C77 25.5 90 41 80.5 60 C71 79 44 82 37.5 64 C31 46.5 49 35.5 66.5 44 C85 53 88.5 76 72 89 C55 102 33 91 34.5 70 C36 49.5 42 25.5 59 25.5 Z" stroke={`url(#${gradB})`} strokeWidth="1.15" opacity="0.88" />
            <path d="M60 28 C75 28 87 42 78 60 C69 78 46 80 40 64 C34 48 50 38 66 46 C83 54.5 86 75 71 87 C56 99 36 89 37 70 C38 51 44 28 60 28 Z" stroke={`url(#${gradA})`} strokeWidth="1.05" opacity="0.82" />
            <path d="M61 30.5 C73.5 30.5 84 43 75.5 60 C67 77 48 78 42.5 64 C37 49.5 51 40.5 65.5 48 C81 56 83.5 74 70 85 C57 96 39 87 39.5 70 C40 52.5 46 30.5 61 30.5 Z" stroke={`url(#${gradB})`} strokeWidth="0.95" opacity="0.75" />
            <path d="M57 20.5 C81 20.5 96 39 85.5 60 C75 81 40 86 32.5 64 C25 43 47 30.5 67.5 40 C89 50 93.5 78 74 93 C53 108 27 95 29.5 70 C32 46 38 20.5 57 20.5 Z" stroke={`url(#${gradB})`} strokeWidth="1.15" opacity="0.85" />
            <path d="M56 18 C83 18 99 38 88 60 C77 82 38 88 30 64 C22 41 46 28 68 38 C91 49 96 79 75 95 C52 111 24 97 27 70 C30 44 36 18 56 18 Z" stroke={`url(#${gradA})`} strokeWidth="1.0" opacity="0.72" />
            <path d="M55 15.8 C85 15.8 101.5 37 90.5 60 C79 83 36 90 27.8 64 C19.5 39 45 25.5 68.5 36 C93 48 98.5 80 76 97 C51 114 21.5 99 24.5 70 C28 42 34 15.8 55 15.8 Z" stroke={`url(#${gradB})`} strokeWidth="0.85" opacity="0.58" />
            <path d="M62 33 C72 33 81 44 73 60 C65 76 50 76 45 64 C40 51 52 43 65 50 C79 57.5 81 73 69 83 C58 93 42 85 42 70 C42 54 48 33 62 33 Z" stroke={`url(#${gradA})`} strokeWidth="0.85" opacity="0.65" />
            <path d="M58.5 24.2 C78 24.2 91.5 40.5 81.8 60 C72 79.5 43 83 36.2 64 C29.5 45.8 48.5 34.2 66.8 43 C86 52 89.8 76.5 72.5 90 C54.5 103.5 31.5 92 33.2 70 C35 48.8 41 24.2 58.5 24.2 Z" stroke="#C4B5FD" strokeWidth="0.7" opacity="0.55" />
          </>
        )}
      </g>
    </svg>
  );

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        {ribbonIcon}
      </span>
    );
  }

  const fontSizePx = Math.max(17, Math.round(iconPx * 0.56));
  const wordmark = (
    <span className="inline-flex flex-col leading-none select-none">
      <span
        className="inline-flex items-baseline tracking-tight whitespace-nowrap"
        style={{ fontSize: `${fontSizePx}px`, lineHeight: 1 }}
      >
        <span className="font-display font-bold text-white">Physica</span>
        <span
          className="font-editorial italic font-normal bg-clip-text text-transparent"
          style={{
            backgroundImage: 'linear-gradient(125deg, #A855F7 0%, #8B5CF6 48%, #60A5FA 100%)',
            fontSize: '1.12em',
          }}
        >
          360
        </span>
      </span>
      {showTagline && (
        <span
          className="mt-1 font-display uppercase text-zinc-400 tracking-[0.28em]"
          style={{ fontSize: `${Math.max(8, Math.round(fontSizePx * 0.34))}px` }}
        >
          SCIENCE IN <span className="text-[#8B5CF6] font-semibold">360</span>
        </span>
      )}
    </span>
  );

  if (variant === 'wordmark') {
    return (
      <span
        role="img"
        aria-label="Physica360"
        className={`inline-flex items-center ${className}`}
      >
        {/* Hidden gradient ref fallback not needed since CSS gradient is crisp */}
        <svg width="0" height="0" className="hidden" aria-hidden="true">
          <defs>
            <linearGradient id={gradNum} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
          </defs>
        </svg>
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
      {ribbonIcon}
      {wordmark}
    </span>
  );
}

export default Logo;
