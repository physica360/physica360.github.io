import NumberFlow from '@number-flow/react';
import React from 'react';
import { ArrowRight } from 'lucide-react';

export interface PricingInteractionProps {
  starterMonth?: number;
  starterAnnual?: number;
  proMonth?: number;
  proAnnual?: number;
  scholarMonth?: number;
  scholarAnnual?: number;
  creatorMonth?: number;
  creatorAnnual?: number;
  currency?: 'INR' | 'USD';
  onSelectPlan?: (plan: string, period: 'monthly' | 'yearly') => void;
}

export function PricingInteraction({
  starterMonth,
  starterAnnual,
  proMonth,
  proAnnual,
  scholarMonth,
  scholarAnnual,
  creatorMonth,
  creatorAnnual,
  currency = 'INR',
  onSelectPlan,
}: PricingInteractionProps) {
  const defaultScholarMonth = scholarMonth ?? starterMonth ?? (currency === 'INR' ? 299 : 5);
  const defaultScholarAnnual = scholarAnnual ?? starterAnnual ?? (currency === 'INR' ? 239 : 4);
  const defaultCreatorMonth = creatorMonth ?? proMonth ?? (currency === 'INR' ? 1499 : 19);
  const defaultCreatorAnnual = creatorAnnual ?? proAnnual ?? (currency === 'INR' ? 1199 : 15);

  const [active, setActive] = React.useState(0);
  const [period, setPeriod] = React.useState(0);
  const [scholar, setScholar] = React.useState(defaultScholarMonth);
  const [creator, setCreator] = React.useState(defaultCreatorMonth);

  const symbol = currency === 'INR' ? '₹' : '$';
  const decimals = currency === 'INR' ? 0 : 2;

  const handleChangePlan = (index: number) => {
    setActive(index);
  };

  const handleChangePeriod = (index: number) => {
    setPeriod(index);
    if (index === 0) {
      setScholar(defaultScholarMonth);
      setCreator(defaultCreatorMonth);
    } else {
      setScholar(defaultScholarAnnual);
      setCreator(defaultCreatorAnnual);
    }
  };

  const planNames = ['Explorer', 'Scholar', 'Creator'];

  return (
    <div className="physica-card border border-white/10 rounded-[28px] p-4 shadow-2xl max-w-sm w-full flex flex-col items-center gap-3.5 bg-[#111113] text-[#F5F5F7]">
      <div className="rounded-full relative w-full bg-white/[0.05] p-1 flex items-center border border-white/5">
        <button
          type="button"
          className="font-medium text-xs rounded-full w-full py-1.5 text-[#8A8A93] z-20 transition-colors duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[active=true]:text-white cursor-pointer"
          data-active={period === 0}
          onClick={() => handleChangePeriod(0)}
        >
          Monthly
        </button>
        <button
          type="button"
          className="font-medium text-xs rounded-full w-full py-1.5 text-[#8A8A93] z-20 transition-colors duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[active=true]:text-white cursor-pointer"
          data-active={period === 1}
          onClick={() => handleChangePeriod(1)}
        >
          Yearly <span className="text-[10px] text-emerald-400 font-mono">-20%</span>
        </button>
        <div
          className="p-1 flex items-center justify-center absolute inset-0 w-1/2 z-10 pointer-events-none"
          style={{
            transform: `translateX(${period * 100}%)`,
            transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div className="bg-violet-600/80 border border-violet-400/40 shadow-sm rounded-full w-full h-full"></div>
        </div>
      </div>

      <div className="w-full relative flex flex-col items-center justify-center gap-2.5">
        {/* Explorer Plan */}
        <button
          type="button"
          className="w-full flex justify-between cursor-pointer border p-3.5 rounded-2xl min-h-[82px] items-center text-left transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985]"
          style={{
            borderColor: active === 0 ? 'rgba(139, 92, 246, 0.55)' : 'rgba(255, 255, 255, 0.08)',
            backgroundColor: active === 0 ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
          }}
          onClick={() => handleChangePlan(0)}
        >
          <div className="flex flex-col items-start">
            <p className="font-semibold text-sm text-[#F5F5F7]">Explorer</p>
            <p className="text-[#8A8A93] text-xs">
              <span className="text-[#F5F5F7] font-medium font-mono">
                {symbol}0
              </span>{' '}
              forever · 34+ models &amp; 2 AI builds
            </p>
          </div>
          <div
            className="border size-5 rounded-full p-0.5 flex items-center justify-center transition-colors shrink-0"
            style={{
              borderColor: active === 0 ? '#A78BFA' : 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              className="size-2.5 bg-violet-400 rounded-full transition-opacity"
              style={{
                opacity: active === 0 ? 1 : 0,
              }}
            />
          </div>
        </button>

        {/* Scholar Plan */}
        <button
          type="button"
          className="w-full flex justify-between cursor-pointer border p-3.5 rounded-2xl min-h-[82px] items-center text-left transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985]"
          style={{
            borderColor: active === 1 ? 'rgba(139, 92, 246, 0.55)' : 'rgba(255, 255, 255, 0.08)',
            backgroundColor: active === 1 ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
          }}
          onClick={() => handleChangePlan(1)}
        >
          <div className="flex flex-col items-start">
            <p className="font-semibold text-sm text-[#F5F5F7]">Scholar</p>
            <p className="text-[#8A8A93] text-xs flex items-center gap-1">
              <span className="text-[#F5F5F7] font-medium font-mono">
                {symbol}
                <NumberFlow
                  value={scholar}
                  format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
                />
              </span>
              <span>/ mo · 30 AI builds &amp; GLB</span>
            </p>
          </div>
          <div
            className="border size-5 rounded-full p-0.5 flex items-center justify-center transition-colors shrink-0"
            style={{
              borderColor: active === 1 ? '#A78BFA' : 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              className="size-2.5 bg-violet-400 rounded-full transition-opacity"
              style={{
                opacity: active === 1 ? 1 : 0,
              }}
            />
          </div>
        </button>

        {/* Creator Plan */}
        <button
          type="button"
          className="w-full flex justify-between cursor-pointer border p-3.5 rounded-2xl min-h-[82px] items-center text-left transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985]"
          style={{
            borderColor: active === 2 ? 'rgba(139, 92, 246, 0.55)' : 'rgba(255, 255, 255, 0.08)',
            backgroundColor: active === 2 ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
          }}
          onClick={() => handleChangePlan(2)}
        >
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm text-[#F5F5F7]">Creator</p>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-400/30 text-violet-200 font-mono uppercase tracking-wider">
                40 Seats
              </span>
            </div>
            <p className="text-[#8A8A93] text-xs flex items-center gap-1">
              <span className="text-[#F5F5F7] font-medium font-mono">
                {symbol}
                <NumberFlow
                  value={creator}
                  format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
                />
              </span>
              <span>/ mo · 150 AI builds &amp; Code</span>
            </p>
          </div>
          <div
            className="border size-5 rounded-full p-0.5 flex items-center justify-center transition-colors shrink-0"
            style={{
              borderColor: active === 2 ? '#A78BFA' : 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              className="size-2.5 bg-violet-400 rounded-full transition-opacity"
              style={{
                opacity: active === 2 ? 1 : 0,
              }}
            />
          </div>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSelectPlan?.(planNames[active], period === 0 ? 'monthly' : 'yearly')}
        className="group physica-interactive physica-border-sweep w-full py-2.5 px-4 bg-white text-black font-semibold text-xs rounded-xl hover:bg-violet-100 active:scale-[0.97] transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center gap-2 mt-1 shadow-lg cursor-pointer"
      >
        <span>Continue with {planNames[active]}</span>
        <ArrowRight
          className="h-3.5 w-3.5 physica-icon-nudge physica-icon-nudge-right"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      <p className="text-[10px] text-[#8A8A93] text-center">
        Cancel anytime · 7-day refund window · Interactive educational aid.
      </p>
    </div>
  );
}
