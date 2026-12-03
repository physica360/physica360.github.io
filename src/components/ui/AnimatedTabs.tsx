import React, { useId, useRef } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface AnimatedTabItem<T extends string = string> {
  value: T;
  label: string;
  badge?: string | number;
  icon?: React.ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
}

export interface AnimatedTabsProps<T extends string = string> {
  items: ReadonlyArray<AnimatedTabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  size?: 'sm' | 'md';
  variant?: 'pill' | 'underline' | 'glass';
  wrap?: boolean;
  className?: string;
  ariaLabel?: string;
}

const TRANSITION = {
  duration: 0.5,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function AnimatedTabs<T extends string = string>({
  items,
  value,
  onChange,
  layoutId,
  size = 'md',
  variant = 'pill',
  wrap = false,
  className,
  ariaLabel = 'Filter options',
}: AnimatedTabsProps<T>) {
  const autoId = useId();
  const resolvedLayoutId = layoutId ?? `physica-tabs-${autoId}`;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length <= 1) return;
    let nextIndex = -1;

    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % items.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = items.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    let attempts = 0;
    while (items[nextIndex]?.disabled && attempts < items.length) {
      nextIndex = e.key === 'ArrowLeft' || e.key === 'End'
        ? (nextIndex - 1 + items.length) % items.length
        : (nextIndex + 1) % items.length;
      attempts += 1;
    }
    const targetItem = items[nextIndex];
    if (targetItem && !targetItem.disabled) {
      onChange(targetItem.value);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const containerVariantClass =
    variant === 'underline'
      ? 'border-b border-white/10 gap-1 pb-0'
      : variant === 'glass'
        ? 'rounded-2xl border border-white/10 bg-[#0C0C16]/85 p-1 backdrop-blur-md gap-1'
        : 'rounded-full border border-white/12 bg-white/[0.03] p-1 gap-1';

  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs'
      : 'px-3.5 py-2 text-xs sm:text-[13px]';

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          'relative flex max-w-full items-center',
          wrap ? 'flex-wrap' : 'overflow-x-auto no-scrollbar',
          containerVariantClass,
          className,
        )}
      >
        {items.map((item, idx) => {
          const active = item.value === value;
          return (
            <button
              key={item.value}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={item.ariaLabel}
              disabled={item.disabled}
              tabIndex={active ? 0 : -1}
              onClick={() => !item.disabled && onChange(item.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                'relative inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-[color,transform,opacity] duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/75 disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0 [&_svg.lucide]:stroke-[1.75] cursor-pointer',
                variant === 'underline' ? 'rounded-t-lg pb-2.5 pt-2 px-3.5' : 'rounded-full',
                variant === 'glass' && 'rounded-xl',
                sizeClass,
                active ? 'text-white' : 'text-zinc-400 hover:text-zinc-100',
              )}
            >
              {active && (
                <motion.span
                  layoutId={resolvedLayoutId}
                  transition={TRANSITION}
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-0',
                    variant === 'underline'
                      ? 'inset-x-1 top-auto bottom-0 h-[2px] rounded-full bg-gradient-to-r from-violet-400 via-indigo-400 to-sky-400 shadow-[0_0_12px_rgba(139,92,246,0.65)]'
                      : variant === 'glass'
                        ? 'rounded-xl border border-violet-400/45 bg-violet-600/85 shadow-[0_8px_22px_-6px_rgba(139,92,246,0.55)]'
                        : 'rounded-full border border-violet-400/45 bg-violet-600/90 shadow-[0_6px_20px_-6px_rgba(139,92,246,0.6)]',
                  )}
                />
              )}

              <span className="relative z-10 inline-flex items-center gap-1.5">
                {item.icon && <span className="inline-flex items-center">{item.icon}</span>}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors duration-[500ms]',
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white/[0.06] text-zinc-400',
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </MotionConfig>
  );
}
