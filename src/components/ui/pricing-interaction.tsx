import NumberFlow from '@number-flow/react';
import React from 'react';

export function PricingInteraction({
  starterMonth,
  starterAnnual,
  proMonth,
  proAnnual,
  onSelectPlan,
}: {
  starterMonth: number;
  starterAnnual: number;
  proMonth: number;
  proAnnual: number;
  onSelectPlan?: (plan: string, period: 'monthly' | 'yearly') => void;
}) {
  const [active, setActive] = React.useState(0);
  const [period, setPeriod] = React.useState(0);
  const [starter, setStarter] = React.useState(starterMonth);
  const [pro, setPro] = React.useState(proMonth);

  const handleChangePlan = (index: number) => {
    setActive(index);
  };

  const handleChangePeriod = (index: number) => {
    setPeriod(index);
    if (index === 0) {
      setStarter(starterMonth);
      setPro(proMonth);
    } else {
      setStarter(starterAnnual);
      setPro(proAnnual);
    }
  };

  const planNames = ['Free', 'Starter', 'Pro'];

  return (
    <div className="border border-white/10 rounded-[28px] p-4 shadow-2xl max-w-sm w-full flex flex-col items-center gap-3.5 bg-[#111113] text-[#F5F5F7]">
      <div className="rounded-full relative w-full bg-white/[0.05] p-1 flex items-center border border-white/5">
        <button
          className="font-medium text-xs rounded-full w-full py-1.5 text-[#8A8A93] z-20 transition-colors data-[active=true]:text-white"
          data-active={period === 0}
          onClick={() => handleChangePeriod(0)}
        >
          Monthly
        </button>
        <button
          className="font-medium text-xs rounded-full w-full py-1.5 text-[#8A8A93] z-20 transition-colors data-[active=true]:text-white"
          data-active={period === 1}
          onClick={() => handleChangePeriod(1)}
        >
          Yearly <span className="text-[10px] text-emerald-400 font-mono">-20%</span>
        </button>
        <div
          className="p-1 flex items-center justify-center absolute inset-0 w-1/2 z-10 pointer-events-none"
          style={{
            transform: `translateX(${period * 100}%)`,
            transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div className="bg-white/10 border border-white/15 shadow-sm rounded-full w-full h-full"></div>
        </div>
      </div>

      <div className="w-full relative flex flex-col items-center justify-center gap-2.5">
        {/* Free Plan */}
        <div
          className="w-full flex justify-between cursor-pointer border p-3.5 rounded-2xl h-[82px] items-center transition-all duration-200"
          style={{
            borderColor: active === 0 ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.08)',
            backgroundColor: active === 0 ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
          }}
          onClick={() => handleChangePlan(0)}
        >
          <div className="flex flex-col items-start">
            <p className="font-semibold text-sm text-[#F5F5F7]">Free Academic</p>
            <p className="text-[#8A8A93] text-xs">
              <span className="text-[#F5F5F7] font-medium font-mono">$0.00</span> / month
            </p>
          </div>
          <div
            className="border size-5 rounded-full p-0.5 flex items-center justify-center transition-colors"
            style={{
              borderColor: active === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              className="size-2.5 bg-white rounded-full transition-opacity"
              style={{
                opacity: active === 0 ? 1 : 0,
              }}
            />
          </div>
        </div>

        {/* Starter Plan */}
        <div
          className="w-full flex justify-between cursor-pointer border p-3.5 rounded-2xl h-[82px] items-center transition-all duration-200"
          style={{
            borderColor: active === 1 ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.08)',
            backgroundColor: active === 1 ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
          }}
          onClick={() => handleChangePlan(1)}
        >
          <div className="flex flex-col items-start">
            <p className="font-semibold text-sm text-[#F5F5F7]">Researcher / Student</p>
            <p className="text-[#8A8A93] text-xs flex items-center gap-0.5">
              <span className="text-[#F5F5F7] font-medium font-mono">
                $
                <NumberFlow
                  value={starter}
                  format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                />
              </span>
              <span> / month</span>
            </p>
          </div>
          <div
            className="border size-5 rounded-full p-0.5 flex items-center justify-center transition-colors"
            style={{
              borderColor: active === 1 ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              className="size-2.5 bg-white rounded-full transition-opacity"
              style={{
                opacity: active === 1 ? 1 : 0,
              }}
            />
          </div>
        </div>

        {/* Pro Plan */}
        <div
          className="w-full flex justify-between cursor-pointer border p-3.5 rounded-2xl h-[82px] items-center transition-all duration-200"
          style={{
            borderColor: active === 2 ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.08)',
            backgroundColor: active === 2 ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
          }}
          onClick={() => handleChangePlan(2)}
        >
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-sm text-[#F5F5F7]">Laboratory Pro</p>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white font-mono uppercase tracking-wider">
                Full Suite
              </span>
            </div>
            <p className="text-[#8A8A93] text-xs flex items-center gap-0.5">
              <span className="text-[#F5F5F7] font-medium font-mono">
                $
                <NumberFlow
                  value={pro}
                  format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                />
              </span>
              <span> / month</span>
            </p>
          </div>
          <div
            className="border size-5 rounded-full p-0.5 flex items-center justify-center transition-colors"
            style={{
              borderColor: active === 2 ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              className="size-2.5 bg-white rounded-full transition-opacity"
              style={{
                opacity: active === 2 ? 1 : 0,
              }}
            />
          </div>
        </div>
      </div>

      <button
        onClick={() => onSelectPlan?.(planNames[active], period === 0 ? 'monthly' : 'yearly')}
        className="w-full py-2.5 px-4 bg-white text-black font-semibold text-xs rounded-xl hover:bg-neutral-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2 mt-1 shadow-lg"
      >
        <span>Continue with {planNames[active]}</span>
        <span>→</span>
      </button>

      <p className="text-[10px] text-[#8A8A93] text-center">
        Cancel or switch tiers anytime. Scientific institution grants apply automatically.
      </p>
    </div>
  );
}
