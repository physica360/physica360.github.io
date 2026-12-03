import React, { useId, useState } from 'react';
import { cn } from '@/lib/utils';

export interface RangeSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  /** Optional formatter override; defaults to step-aware fixed decimals */
  formatValue?: (value: number) => string;
  /** Show floating pill tracking the thumb on hover/drag; always shows inline pill */
  showFloatingPill?: boolean;
  accent?: 'violet' | 'sky' | 'emerald';
  disabled?: boolean;
  id?: string;
  className?: string;
  ariaLabel?: string;
}

function getDecimalPlaces(step: number): number {
  if (!Number.isFinite(step) || step <= 0 || step >= 1) return 0;
  if (step < 0.01) return 3;
  if (step < 0.1) return 2;
  return 1;
}

const ACCENT_STYLES: Record<
  NonNullable<RangeSliderProps['accent']>,
  {
    pill: string;
    pillActive: string;
    floating: string;
    fillStart: string;
    fillEnd: string;
  }
> = {
  violet: {
    pill: 'border-violet-400/25 bg-violet-500/10 text-violet-200',
    pillActive: 'border-violet-400/60 bg-violet-500/20 text-white scale-105',
    floating: 'border-violet-400/50 bg-[#121024] text-violet-100 shadow-[0_8px_20px_-6px_rgba(139,92,246,0.65)]',
    fillStart: 'rgba(139, 92, 246, 0.9)',
    fillEnd: 'rgba(96, 165, 250, 0.88)',
  },
  sky: {
    pill: 'border-sky-400/25 bg-sky-500/10 text-sky-200',
    pillActive: 'border-sky-400/60 bg-sky-500/20 text-white scale-105',
    floating: 'border-sky-400/50 bg-[#0D1724] text-sky-100 shadow-[0_8px_20px_-6px_rgba(56,189,248,0.6)]',
    fillStart: 'rgba(56, 189, 248, 0.9)',
    fillEnd: 'rgba(139, 92, 246, 0.85)',
  },
  emerald: {
    pill: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200',
    pillActive: 'border-emerald-400/60 bg-emerald-500/20 text-white scale-105',
    floating: 'border-emerald-400/50 bg-[#0C1D18] text-emerald-100 shadow-[0_8px_20px_-6px_rgba(52,211,153,0.55)]',
    fillStart: 'rgba(52, 211, 153, 0.9)',
    fillEnd: 'rgba(56, 189, 248, 0.85)',
  },
};

export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  formatValue,
  showFloatingPill = true,
  accent = 'violet',
  disabled = false,
  id,
  className,
  ariaLabel,
}: RangeSliderProps) {
  const autoId = useId();
  const inputId = id ?? `range-slider-${autoId}`;
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 1;
  const clamped = Math.min(safeMax, Math.max(safeMin, Number.isFinite(value) ? value : safeMin));
  const pct = ((clamped - safeMin) / (safeMax - safeMin)) * 100;

  const decimals = getDecimalPlaces(step);
  const formatted = formatValue
    ? formatValue(clamped)
    : Number(clamped.toFixed(decimals)) === 0
      ? (0).toFixed(decimals)
      : clamped.toFixed(decimals);
  const valueText = unit ? `${formatted} ${unit}` : formatted;

  const palette = ACCENT_STYLES[accent];
  const showThumbPill = showFloatingPill && !disabled && (isDragging || isHovered || isFocused);

  const sliderStyle: React.CSSProperties = {
    ['--slider-pct' as string]: `${pct.toFixed(2)}%`,
    ['--slider-fill-start' as string]: palette.fillStart,
    ['--slider-fill-end' as string]: palette.fillEnd,
  };

  return (
    <div className={cn('group/slider flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-zinc-200 select-none truncate"
        >
          {label}
        </label>
        <span
          className={cn(
            'inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums transition-[transform,border-color,background-color,color] duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
            isDragging || isFocused ? palette.pillActive : palette.pill,
          )}
        >
          {valueText}
        </span>
      </div>

      <div
        className="relative flex items-center py-1.5"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setIsDragging(false);
        }}
      >
        {showFloatingPill && (
          <div
            aria-hidden="true"
            style={{ left: `clamp(22px, ${pct.toFixed(2)}%, calc(100% - 22px))` }}
            className={cn(
              'pointer-events-none absolute -top-7 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums transition-[opacity,transform] duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:hidden',
              palette.floating,
              showThumbPill ? 'opacity-100 -translate-y-0.5' : 'opacity-0 translate-y-1',
            )}
          >
            {valueText}
          </div>
        )}

        <input
          id={inputId}
          type="range"
          min={safeMin}
          max={safeMax}
          step={step}
          value={clamped}
          disabled={disabled}
          aria-label={ariaLabel ?? label}
          aria-valuemin={safeMin}
          aria-valuemax={safeMax}
          aria-valuenow={clamped}
          aria-valuetext={valueText}
          style={sliderStyle}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onPointerDown={() => setIsDragging(true)}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            setIsDragging(false);
          }}
          className="kinetix-slider"
        />
      </div>
    </div>
  );
}
