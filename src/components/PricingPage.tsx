import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Code2,
  Cpu,
  GraduationCap,
  Info,
  Layers,
  Minus,
  Monitor,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { AnimatedTabs } from './ui/AnimatedTabs';
import { CONTACT_EMAIL, EDUCATIONAL_DISCLAIMER } from '../config/site';
import type { UserProfile } from '../services/authService';

interface PricingPageProps {
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
  onSelectPlan?: (planName: string) => void;
}

type BillingCycle = 'monthly' | 'yearly';
type Currency = 'INR' | 'USD';

interface TierDef {
  id: 'explorer' | 'scholar' | 'creator';
  name: string;
  badge?: string;
  audience: string;
  tagline: string;
  prices: {
    INR: { monthly: number; yearlyPerMonth: number; yearlyTotal: number };
    USD: { monthly: number; yearlyPerMonth: number; yearlyTotal: number };
  };
  ctaLabel: string;
  highlighted?: boolean;
  highlights: string[];
}

const TIERS: TierDef[] = [
  {
    id: 'explorer',
    name: 'Explorer',
    audience: 'Individual exploration, Build Lab & open classroom preview',
    tagline:
      'Explore all 34+ library models and Student Build Lab projects immediately—no card required—plus 2 free AI 3D builds and 3 saved models.',
    prices: {
      INR: { monthly: 0, yearlyPerMonth: 0, yearlyTotal: 0 },
      USD: { monthly: 0, yearlyPerMonth: 0, yearlyTotal: 0 },
    },
    ctaLabel: 'Start Exploring Free',
    highlights: [
      'All 34+ curated 3D library models & Build Lab projects',
      'Live parameter sliders, telemetry & Active Recall Quiz',
      '2 free AI 3D model builds (with Google sign-in)',
      'Up to 3 saved personal models',
      '1 seat · Browser-based WebGL2 — zero installation',
    ],
  },
  {
    id: 'scholar',
    name: 'Scholar',
    audience: 'Serious Class 8–12, JEE / NEET & University learners',
    tagline:
      'Unlock Dissect, Exploded View & Cross-Section cutaways, GLB downloads, 30 monthly AI builds, and 50 saved models.',
    prices: {
      INR: { monthly: 299, yearlyPerMonth: 239, yearlyTotal: 2868 },
      USD: { monthly: 5, yearlyPerMonth: 4, yearlyTotal: 48 },
    },
    ctaLabel: 'Get Scholar',
    highlights: [
      'Everything in Explorer',
      'Dissect, Exploded View & Cross-Section cutaway',
      '30 AI 3D model builds per month',
      'GLB 3D model export for study & science exhibitions',
      'Up to 50 saved personal models (1 seat)',
    ],
  },
  {
    id: 'creator',
    name: 'Creator',
    badge: 'BUILT FOR INSTITUTES, TEACHERS & STEM CREATORS',
    audience: 'Coaching institutes, schools, teachers & STEM creators',
    tagline:
      '40 classroom seats, 150 monthly AI builds, unlimited saved models, Three.js code export, commercial teaching license & GST invoicing.',
    prices: {
      INR: { monthly: 1499, yearlyPerMonth: 1199, yearlyTotal: 14388 },
      USD: { monthly: 19, yearlyPerMonth: 15, yearlyTotal: 180 },
    },
    ctaLabel: 'Get Creator for Your Institute',
    highlighted: true,
    highlights: [
      'Everything in Scholar',
      '40 seats included (expandable for campuses)',
      '150 AI 3D model builds per month',
      'Unlimited saved models & classroom sharing links',
      'Three.js code export & commercial teaching license',
      'GST / institutional invoice & PO support',
    ],
  },
];

interface ComparisonRow {
  label: string;
  group: string;
  explorer: string | boolean;
  scholar: string | boolean;
  creator: string | boolean;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { group: '3D Lab & Curriculum', label: '34+ Curated Physics, Anatomy & Engineering Models + Build Lab', explorer: true, scholar: true, creator: true },
  { group: '3D Lab & Curriculum', label: 'Live Parameter Sliders & Real-Time Telemetry', explorer: true, scholar: true, creator: true },
  { group: '3D Lab & Curriculum', label: 'Guided Tour Hotspots & Active Recall Quiz Mode', explorer: true, scholar: true, creator: true },
  { group: '3D Lab & Curriculum', label: 'Dissect, Exploded View & Cross-Section Cutaway', explorer: false, scholar: true, creator: true },
  { group: 'AI Studio & Exports', label: 'AI 3D Model Synthesis Quota', explorer: '2 free', scholar: '30 / month', creator: '150 / month' },
  { group: 'AI Studio & Exports', label: 'Personal Saved Simulations Library', explorer: '3 models', scholar: '50 models', creator: 'Unlimited' },
  { group: 'AI Studio & Exports', label: '3D GLB Model Export', explorer: false, scholar: true, creator: true },
  { group: 'AI Studio & Exports', label: 'Clean Three.js Code Export', explorer: false, scholar: false, creator: true },
  { group: 'Classroom & Institutional', label: 'Student / Classroom Seats', explorer: '1 seat', scholar: '1 seat', creator: '40 seats (expandable)' },
  { group: 'Classroom & Institutional', label: 'Shareable Custom Simulation Links for Batches', explorer: false, scholar: false, creator: true },
  { group: 'Classroom & Institutional', label: 'Smartboard Fullscreen & Lecture Recording License', explorer: false, scholar: false, creator: true },
  { group: 'Classroom & Institutional', label: 'Department Admin Controls & GST / Institutional Billing', explorer: false, scholar: false, creator: true },
];

const PRICING_FAQS = [
  {
    q: 'Does Physica360 work on classroom smartboards, projectors, and student phones?',
    a: 'Yes. Every simulation runs natively in Chrome, Edge, Safari, and mobile browsers using WebGL2 — no app download, plugin, or GPU workstation required.',
  },
  {
    q: 'How do student seats work for coaching institutes and schools?',
    a: 'The Creator plan covers up to 40 active student seats and faculty presenters under one institutional workspace. Larger coaching batches or multi-branch campuses can request custom seat packs.',
  },
  {
    q: 'Which exam syllabi do the 3D models cover?',
    a: 'Our curated catalog covers core JEE, NEET, CBSE/ICSE (Class 8–12), AP, and undergraduate mechanics, electromagnetism, optics, thermodynamics, orbital physics, and human anatomy.',
  },
  {
    q: 'Can teachers build custom 3D demonstrations for topics not in the library?',
    a: 'Yes. Using the AI 3D Studio, faculty can describe any mechanism, organ, or physics setup and generate an interactive 3D scene with parameter sliders and labeled hotspots.',
  },
  {
    q: 'Can we use Physica360 visuals in recorded YouTube lectures or paid courses?',
    a: 'Yes — the Creator plan includes a commercial teaching and content-creation license for classroom recordings, YouTube explainers, and courseware.',
  },
  {
    q: 'Do you support annual institutional invoices and purchase orders?',
    a: `Yes. Schools, colleges, and coaching institutes can pay annually via GST invoice or purchase order (PO). Reach out to our team at ${CONTACT_EMAIL} for institutional onboarding.`,
  },
  {
    q: 'What is your cancellation and refund policy?',
    a: `You can cancel any Scholar or Creator subscription anytime before your next billing date with zero cancellation fees. First-time purchases include a 7-day full refund guarantee—email ${CONTACT_EMAIL} with your account email and payment reference.`,
  },
];

function renderCell(val: string | boolean) {
  if (val === true) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
        <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
      </span>
    );
  }
  if (val === false) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center text-zinc-600">
        <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
      </span>
    );
  }
  return <span className="text-xs font-medium text-zinc-200">{val}</span>;
}

export function PricingPage({
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
  onSelectPlan,
}: PricingPageProps) {
  const [billing, setBilling] = useState<BillingCycle>('yearly');
  const [currency, setCurrency] = useState<Currency>('INR');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const formatPrice = (tier: TierDef) => {
    const p = tier.prices[currency];
    const amount = billing === 'yearly' ? p.yearlyPerMonth : p.monthly;
    const symbol = currency === 'INR' ? '₹' : '$';
    return `${symbol}${amount.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US')}`;
  };

  const formatYearlyTotal = (tier: TierDef) => {
    const total = tier.prices[currency].yearlyTotal;
    const symbol = currency === 'INR' ? '₹' : '$';
    return `${symbol}${total.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US')}`;
  };

  const handlePlanAction = (tier: TierDef) => {
    if (tier.id === 'explorer') {
      if (onSelectPlan) onSelectPlan('Explorer');
      onNavigate('/library');
      return;
    }
    if (tier.id === 'creator') {
      if (onSelectPlan) onSelectPlan('Creator (Institutional)');
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
        'Physica360 Creator — Institutional / Coaching Plan Inquiry'
      )}`;
      return;
    }
    if (onSelectPlan) onSelectPlan('Scholar');
    if (!currentUser && onOpenAuth) {
      onOpenAuth();
    } else {
      onNavigate('/create');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <SiteNavbar
        currentPath="/pricing"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenProfile={onOpenProfile}
      />

      <main>
        {/* 1. Hero with Friction-Free Interactive CTAs & Controls */}
        <section className="relative overflow-hidden border-b border-white/10 px-6 pb-16 pt-16 sm:px-10 sm:pt-20">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 900px 420px at 50% 0%, rgba(139,92,246,0.18) 0%, rgba(56,189,248,0.06) 45%, transparent 75%)',
            }}
          />
          <div className="relative mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-violet-200">
              <Building2 className="h-3.5 w-3.5 text-violet-300" strokeWidth={1.75} />
              Explorer · Scholar · Creator
            </span>
            <h1 className="mt-5 font-['Outfit'] text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              The 3D Physics Lab built for{' '}
              <span className="font-['Instrument_Serif'] font-normal italic text-violet-300">
                serious classrooms
              </span>{' '}
              and curious minds
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Turn static textbook diagrams into interactive 60 FPS WebGL2 demonstrations. Start free
              forever with Explorer, unlock deep cutaways and GLB exports with Scholar, or equip 40
              classroom seats with Creator.
            </p>

            {/* Immediate friction-free access into 3D Showcase & Free AI Builds */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/library')}
                className="group physica-interactive physica-border-sweep inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] shadow-lg transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-violet-100 active:scale-[0.97] cursor-pointer"
              >
                <span>Explore 3D Showcase Free</span>
                <ArrowRight
                  className="h-3.5 w-3.5 physica-icon-nudge physica-icon-nudge-right"
                  strokeWidth={1.75}
                />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/create')}
                className="group physica-interactive physica-border-sweep inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-500/15 px-5 py-2.5 text-xs font-semibold text-violet-100 transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-violet-300/55 hover:bg-violet-500/25 active:scale-[0.97] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-violet-300" strokeWidth={1.75} />
                <span>Try 2 Free AI Builds</span>
              </button>
            </div>
            <p className="mt-2.5 text-xs text-zinc-500">
              Explorer is free forever with zero credit card required.
            </p>

            {/* Billing + Currency Controls */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <AnimatedTabs<BillingCycle>
                value={billing}
                onChange={setBilling}
                size="sm"
                variant="pill"
                ariaLabel="Billing cycle"
                items={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'yearly', label: 'Yearly', badge: 'Save 20%' },
                ]}
              />

              <AnimatedTabs<Currency>
                value={currency}
                onChange={setCurrency}
                size="sm"
                variant="pill"
                ariaLabel="Currency"
                items={[
                  { value: 'INR', label: 'INR (₹)' },
                  { value: 'USD', label: 'USD ($)' },
                ]}
              />
            </div>
          </div>
        </section>

        {/* 2. Three Pricing Tiers */}
        <section className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
          <div className="grid gap-6 lg:grid-cols-3">
            {TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`physica-card relative flex flex-col justify-between rounded-3xl border p-7 ${
                  tier.highlighted
                    ? 'border-violet-500/60 bg-gradient-to-b from-violet-950/35 via-[#111118] to-[#0D0D12] shadow-2xl shadow-violet-900/25'
                    : 'border-white/10 bg-[#101015]'
                }`}
              >
                <div>
                  {tier.badge && (
                    <span className="inline-block rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-violet-200">
                      {tier.badge}
                    </span>
                  )}
                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <h2 className="font-['Outfit'] text-2xl font-bold text-white">{tier.name}</h2>
                    <span className="font-mono text-[11px] text-cyan-300">
                      {tier.id === 'creator' ? '40 Seats' : '1 Seat'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-violet-300">{tier.audience}</p>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">{tier.tagline}</p>

                  <div className="mt-6 flex flex-wrap items-baseline gap-2 border-y border-white/10 py-5">
                    <span className="font-['Outfit'] text-4xl font-bold tracking-tight text-white tabular-nums">
                      {formatPrice(tier)}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {tier.id === 'explorer'
                        ? 'forever'
                        : `/ month${billing === 'yearly' ? ` (billed ${formatYearlyTotal(tier)}/yr)` : ''}`}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3">
                    {tier.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-200">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" strokeWidth={1.75} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => handlePlanAction(tier)}
                    className={`group physica-interactive physica-border-sweep inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer ${
                      tier.highlighted
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30 hover:from-violet-500 hover:to-indigo-500'
                        : 'border border-white/15 bg-white/[0.06] text-white hover:border-violet-400/45 hover:bg-white/15'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowRight
                      className="h-4 w-4 physica-icon-nudge physica-icon-nudge-right"
                      strokeWidth={1.75}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Detailed Feature Comparison Table */}
        <section className="mx-auto max-w-6xl px-6 py-12 sm:px-10">
          <div className="mb-8 text-center">
            <h2 className="font-['Outfit'] text-3xl font-bold text-white">
              Compare every capability
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Clear free-vs.-paid distinctions across individual study, AI creation, and multi-student classroom deployment.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0E0E13]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03]">
                  <th className="px-6 py-4 font-medium text-zinc-300">Feature</th>
                  <th className="px-5 py-4 text-center font-semibold text-white">Explorer</th>
                  <th className="px-5 py-4 text-center font-semibold text-white">Scholar</th>
                  <th className="px-5 py-4 text-center font-semibold text-violet-300">Creator (Institutes)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-3.5">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                        {row.group}
                      </span>
                      <span className="text-zinc-200">{row.label}</span>
                    </td>
                    <td className="px-5 py-3.5 text-center">{renderCell(row.explorer)}</td>
                    <td className="px-5 py-3.5 text-center">{renderCell(row.scholar)}</td>
                    <td className="px-5 py-3.5 text-center bg-violet-950/15">{renderCell(row.creator)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Audience-Specific Value Blocks */}
        <section className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
          <div className="mb-10 text-center">
            <h2 className="font-['Outfit'] text-3xl font-bold text-white">
              Built for every layer of science education
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Whether you run a 500-student JEE/NEET coaching center, teach online, or study independently.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* A. Coaching Institutes & Schools */}
            <div className="physica-card rounded-2xl border border-violet-500/30 bg-[#101018] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <Building2 className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 font-['Outfit'] text-xl font-semibold text-white">
                For Coaching Institutes &amp; Schools
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Standardize visual explanations across every classroom and faculty member.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" strokeWidth={1.75} />
                  <span>Multi-student classroom access &amp; bulk seat licensing</span>
                </li>
                <li className="flex items-start gap-2">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" strokeWidth={1.75} />
                  <span>Curriculum-aligned 3D physics, anatomy &amp; engineering models</span>
                </li>
                <li className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" strokeWidth={1.75} />
                  <span>Create and share custom batch simulations in seconds</span>
                </li>
                <li className="flex items-start gap-2">
                  <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" strokeWidth={1.75} />
                  <span>Runs on classroom smartboards with zero IT setup</span>
                </li>
              </ul>
              <a
                href="/for-institutes"
                onClick={(e) => handleNav(e, '/for-institutes')}
                className="group mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-white transition-colors"
              >
                <span>Explore Institutional Solutions</span>
                <ArrowRight
                  className="h-3.5 w-3.5 physica-icon-nudge physica-icon-nudge-right"
                  strokeWidth={1.75}
                />
              </a>
            </div>

            {/* B. Teachers & Content Creators */}
            <div className="physica-card rounded-2xl border border-white/10 bg-[#101015] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <Monitor className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 font-['Outfit'] text-xl font-semibold text-white">
                For Teachers &amp; Content Creators
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Cut lecture-prep time while delivering crystal-clear 3D visuals on camera or in class.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" strokeWidth={1.75} />
                  <span>Orbit, dissect, and slice cutaway hulls live during lectures</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" strokeWidth={1.75} />
                  <span>Export 3D GLB assets or clean Three.js code for courseware</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" strokeWidth={1.75} />
                  <span>Commercial teaching &amp; YouTube recording license on Creator</span>
                </li>
              </ul>
              <a
                href="/docs"
                onClick={(e) => handleNav(e, '/docs')}
                className="group mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white transition-colors"
              >
                <span>Read Teaching Guides</span>
                <ArrowRight
                  className="h-3.5 w-3.5 physica-icon-nudge physica-icon-nudge-right"
                  strokeWidth={1.75}
                />
              </a>
            </div>

            {/* C. Serious Students */}
            <div className="physica-card rounded-2xl border border-white/10 bg-[#101015] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <GraduationCap className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 font-['Outfit'] text-xl font-semibold text-white">
                For Students (Class 8–12 / JEE / NEET / Uni)
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Build deep spatial intuition instead of memorizing flat 2D textbook figures.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.75} />
                  <span>Manipulate mass, voltage, angle &amp; speed with live equations</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.75} />
                  <span>Test recall using built-in 3D pin identification quizzes</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.75} />
                  <span>Save custom models to your personal study library</span>
                </li>
              </ul>
              <a
                href="/learn"
                onClick={(e) => handleNav(e, '/learn')}
                className="group mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-white transition-colors"
              >
                <span>Browse Study Guides</span>
                <ArrowRight
                  className="h-3.5 w-3.5 physica-icon-nudge physica-icon-nudge-right"
                  strokeWidth={1.75}
                />
              </a>
            </div>
          </div>
        </section>

        {/* 5. Trust & Technical Readiness */}
        <section className="border-y border-white/10 bg-[#0D0D12] px-6 py-14 sm:px-10">
          <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <Cpu className="mt-1 h-5 w-5 shrink-0 text-violet-400" strokeWidth={1.75} />
              <div>
                <h3 className="text-sm font-semibold text-white">Hardware-Accelerated WebGL2</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Runs smoothly at 60 FPS on school Chromebooks, classroom smartboards, iPads, and desktops.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-cyan-400" strokeWidth={1.75} />
              <div>
                <h3 className="text-sm font-semibold text-white">Verified Auth &amp; Cloud Persistence</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Protected by Firebase Authentication and server-side token verification for faculty &amp; student accounts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Code2 className="mt-1 h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} />
              <div>
                <h3 className="text-sm font-semibold text-white">Zero App Installation</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Share any 3D model or topic via a single URL—no executable downloads or IT tickets required.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Billing, Cancellation & Refund Terms + Educational Disclaimer */}
        <section className="mx-auto max-w-6xl px-6 pt-16 sm:px-10">
          <div className="mb-8 text-center">
            <h2 className="font-['Outfit'] text-2xl font-bold text-white sm:text-3xl">
              Clear billing, cancellation &amp; refund policy
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              No hidden lock-ins or surprise auto-charges. Read our full{' '}
              <a
                href="/terms"
                onClick={(e) => handleNav(e, '/terms')}
                className="text-violet-300 underline underline-offset-4 hover:text-white"
              >
                Terms of Service
              </a>{' '}
              or reach{' '}
              <a
                href="/support"
                onClick={(e) => handleNav(e, '/support')}
                className="text-violet-300 underline underline-offset-4 hover:text-white"
              >
                Support
              </a>
              .
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="physica-card rounded-2xl border border-white/10 bg-[#101015] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <Receipt className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">Transparent Billing &amp; GST</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Explorer is free forever. Scholar and Creator plans bill monthly or annually in INR (₹) or USD ($) with GST invoice and institutional purchase order (PO) support.
              </p>
            </div>

            <div className="physica-card rounded-2xl border border-white/10 bg-[#101015] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <XCircle className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">Cancel Anytime</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Cancel your paid subscription anytime before the next renewal date by emailing{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-cyan-300 underline">
                  {CONTACT_EMAIL}
                </a>
                . Zero cancellation fees—your access remains active until period end.
              </p>
            </div>

            <div className="physica-card rounded-2xl border border-white/10 bg-[#101015] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <RefreshCw className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">7-Day Refund Window</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                First-time Scholar or Creator purchases are eligible for a full refund within 7 calendar days of payment. Duplicate or erroneous charges are refunded in 5–7 business days.
              </p>
            </div>
          </div>

          <div
            role="note"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] px-5 py-4 text-xs leading-relaxed text-amber-100/90"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" strokeWidth={1.75} />
            <p>{EDUCATIONAL_DISCLAIMER}</p>
          </div>
        </section>

        {/* 7. Education-Focused FAQ */}
        <section className="mx-auto max-w-4xl px-6 py-16 sm:px-10">
          <h2 className="text-center font-['Outfit'] text-3xl font-bold text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-center text-sm text-zinc-400">
            Answers for coaching institute directors, school principals, educators, and students.
          </p>
          <div className="mt-8 space-y-3">
            {PRICING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-white/10 bg-[#101015] overflow-hidden transition-colors duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-violet-400/30"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-medium text-white">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? 'rotate-180 text-violet-300' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.06] px-6 py-4 text-sm leading-relaxed text-zinc-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. Final Institutional CTA */}
        <section className="mx-auto max-w-5xl px-6 pb-20 sm:px-10">
          <div className="rounded-3xl border border-violet-500/35 bg-gradient-to-r from-violet-950/60 via-[#12121B] to-indigo-950/50 p-8 text-center sm:p-12">
            <h2 className="font-['Outfit'] text-3xl font-bold text-white sm:text-4xl">
              Equip your institute with an interactive 3D Science Lab
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Need 40+ student seats, multi-branch access, or a custom curriculum walkthrough for your faculty?
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                  'Institutional Pricing Inquiry — Physica360 Creator'
                )}`}
                className="group physica-interactive physica-border-sweep inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0A0A0B] transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-violet-100 active:scale-[0.97]"
              >
                <span>Talk to us about institutional pricing</span>
                <ArrowRight
                  className="h-4 w-4 physica-icon-nudge physica-icon-nudge-right"
                  strokeWidth={1.75}
                />
              </a>
              <a
                href="/library"
                onClick={(e) => handleNav(e, '/library')}
                className="physica-interactive physica-border-sweep inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-violet-400/45 hover:bg-white/10 active:scale-[0.97]"
              >
                <span>Explore 34+ 3D Models</span>
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
