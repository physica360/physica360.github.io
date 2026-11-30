import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Code2,
  Cpu,
  GraduationCap,
  Layers,
  Minus,
  Monitor,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { CONTACT_EMAIL } from '../config/site';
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
  id: 'free' | 'starter' | 'pro';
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
    id: 'free',
    name: 'Free',
    audience: 'Individual exploration & preview',
    tagline: 'Start exploring 34+ interactive WebGL2 physics, anatomy, and engineering models.',
    prices: {
      INR: { monthly: 0, yearlyPerMonth: 0, yearlyTotal: 0 },
      USD: { monthly: 0, yearlyPerMonth: 0, yearlyTotal: 0 },
    },
    ctaLabel: 'Start Exploring Free',
    highlights: [
      'All 34+ curated 3D simulations',
      'Live parameter sliders & real-time telemetry',
      'Guided tour pins & Active Recall Quiz mode',
      '2 AI 3D model builds',
      'Browser-based — zero installation',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'Serious JEE / NEET / University students & makers',
    tagline: 'Unlock dissection layers, GLB downloads, and monthly AI 3D model synthesis.',
    prices: {
      INR: { monthly: 299, yearlyPerMonth: 239, yearlyTotal: 2868 },
      USD: { monthly: 5, yearlyPerMonth: 4, yearlyTotal: 48 },
    },
    ctaLabel: 'Get Starter',
    highlights: [
      'Everything in Free',
      'Dissect, Exploded View & Cross-Section cutaway',
      '30 AI 3D model builds per month',
      'GLB 3D model export for study & projects',
      'Up to 50 saved personal simulations',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    badge: 'BUILT FOR COACHING INSTITUTES & SCHOOLS',
    audience: 'Coaching classes, schools, teachers & STEM creators',
    tagline: 'Multi-student classroom access, smartboard presentation mode, custom simulation sharing, and Three.js code export.',
    prices: {
      INR: { monthly: 1499, yearlyPerMonth: 1199, yearlyTotal: 14388 },
      USD: { monthly: 19, yearlyPerMonth: 15, yearlyTotal: 180 },
    },
    ctaLabel: 'Get Pro for Your Institute',
    highlighted: true,
    highlights: [
      'Everything in Starter',
      'Up to 40 student seats included (scalable)',
      '150 AI 3D model builds per month',
      'Classroom presentation & shared simulation links',
      'Three.js source code export & commercial teaching license',
      'Priority queue & institutional invoice support',
    ],
  },
];

interface ComparisonRow {
  label: string;
  group: string;
  free: string | boolean;
  starter: string | boolean;
  pro: string | boolean;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { group: '3D Lab & Curriculum', label: '34+ Curated Physics, Anatomy & Engineering Models', free: true, starter: true, pro: true },
  { group: '3D Lab & Curriculum', label: 'Live Parameter Sliders & Real-Time Telemetry', free: true, starter: true, pro: true },
  { group: '3D Lab & Curriculum', label: 'Guided Tour Hotspots & Active Recall Quiz Mode', free: true, starter: true, pro: true },
  { group: '3D Lab & Curriculum', label: 'Dissect, Exploded View & Cross-Section Cutaway', free: false, starter: true, pro: true },
  { group: 'AI Studio & Exports', label: 'AI 3D Model Synthesis Quota', free: '2 total', starter: '30 / month', pro: '150 / month' },
  { group: 'AI Studio & Exports', label: 'Personal Saved Simulations Library', free: '3 models', starter: '50 models', pro: 'Unlimited' },
  { group: 'AI Studio & Exports', label: '3D GLB Model Export', free: false, starter: true, pro: true },
  { group: 'AI Studio & Exports', label: 'Clean Three.js Code Export', free: false, starter: false, pro: true },
  { group: 'Classroom & Institutional', label: 'Student / Classroom Seats', free: '1 user', starter: '1 user', pro: '40 seats (expandable)' },
  { group: 'Classroom & Institutional', label: 'Shareable Custom Simulation Links for Batches', free: false, starter: false, pro: true },
  { group: 'Classroom & Institutional', label: 'Smartboard Fullscreen & Lecture Recording License', free: false, starter: false, pro: true },
  { group: 'Classroom & Institutional', label: 'Department Admin Controls & GST / Institutional Billing', free: false, starter: false, pro: true },
];

const PRICING_FAQS = [
  {
    q: 'Does Physica360 work on classroom smartboards, projectors, and student phones?',
    a: 'Yes. Every simulation runs natively in Chrome, Edge, Safari, and mobile browsers using WebGL2 — no app download, plugin, or GPU workstation required.',
  },
  {
    q: 'How do student seats work for coaching institutes and schools?',
    a: 'The Pro plan covers up to 40 active student seats and faculty presenters under one institutional workspace. Larger coaching batches or multi-branch campuses can request custom seat packs.',
  },
  {
    q: 'Which exam syllabi do the 3D models cover?',
    a: 'Our curated catalog covers core JEE, NEET, CBSE/ICSE, AP, and undergraduate mechanics, electromagnetism, optics, thermodynamics, orbital physics, and human anatomy.',
  },
  {
    q: 'Can teachers build custom 3D demonstrations for topics not in the library?',
    a: 'Yes. Using the AI 3D Studio, faculty can describe any mechanism, organ, or physics setup and generate an interactive 3D scene with parameter sliders and labeled hotspots.',
  },
  {
    q: 'Can we use Physica360 visuals in recorded YouTube lectures or paid courses?',
    a: 'Yes — the Pro plan includes a commercial teaching and content-creation license for classroom recordings, YouTube explainers, and courseware.',
  },
  {
    q: 'Do you support annual institutional invoices and purchase orders?',
    a: 'Yes. Schools, colleges, and coaching institutes can pay annually via invoice/PO. Reach out to our team at contact@physica360.org for institutional onboarding.',
  },
];

function renderCell(val: string | boolean) {
  if (val === true) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (val === false) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center text-zinc-600">
        <Minus className="h-3.5 w-3.5" />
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

  const handlePlanAction = (tier: TierDef) => {
    if (tier.id === 'free') {
      onNavigate('/library');
      return;
    }
    if (tier.id === 'pro') {
      if (onSelectPlan) onSelectPlan('Pro (Institutional)');
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
        'Physica360 Pro — Institutional / Coaching Plan Inquiry'
      )}`;
      return;
    }
    if (onSelectPlan) onSelectPlan('Starter');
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
        {/* 1. Strong Institutional Hero */}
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
              <Building2 className="h-3.5 w-3.5 text-violet-300" />
              Built for Classrooms, Coaching Institutes & Serious Learners
            </span>
            <h1 className="mt-5 font-['Outfit'] text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              The 3D Physics Lab built for{' '}
              <span className="font-['Instrument_Serif'] font-normal italic text-violet-300">
                serious classrooms
              </span>{' '}
              and coaching institutes
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Turn static textbook diagrams into interactive 60 FPS WebGL2 demonstrations. Start free
              in seconds, or equip your entire coaching batch and faculty with Pro.
            </p>

            {/* Billing + Currency Controls */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <div className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() => setBilling('monthly')}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    billing === 'monthly'
                      ? 'bg-white text-[#0A0A0B]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBilling('yearly')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    billing === 'yearly'
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <span>Yearly</span>
                  <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    Save 20%
                  </span>
                </button>
              </div>

              <div className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] p-1">
                {(['INR', 'USD'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`rounded-full px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
                      currency === c
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {c === 'INR' ? 'INR (₹)' : 'USD ($)'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Three Pricing Tiers */}
        <section className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
          <div className="grid gap-6 lg:grid-cols-3">
            {TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`relative flex flex-col justify-between rounded-3xl border p-7 transition-all ${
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
                      {tier.id === 'pro' ? '40 Seats' : '1 Seat'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-violet-300">{tier.audience}</p>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">{tier.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-2 border-y border-white/10 py-5">
                    <span className="font-['Outfit'] text-4xl font-bold tracking-tight text-white">
                      {formatPrice(tier)}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {tier.id === 'free'
                        ? 'forever'
                        : `/ month${billing === 'yearly' ? ' (billed yearly)' : ''}`}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3">
                    {tier.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-200">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => handlePlanAction(tier)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-all cursor-pointer ${
                      tier.highlighted
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30 hover:from-violet-500 hover:to-indigo-500'
                        : 'border border-white/15 bg-white/[0.06] text-white hover:bg-white/15'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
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
              Clear limits across individual study, AI creation, and multi-student classroom deployment.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0E0E13]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03]">
                  <th className="px-6 py-4 font-medium text-zinc-300">Feature</th>
                  <th className="px-5 py-4 text-center font-semibold text-white">Free</th>
                  <th className="px-5 py-4 text-center font-semibold text-white">Starter</th>
                  <th className="px-5 py-4 text-center font-semibold text-violet-300">Pro (Institutes)</th>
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
                    <td className="px-5 py-3.5 text-center">{renderCell(row.free)}</td>
                    <td className="px-5 py-3.5 text-center">{renderCell(row.starter)}</td>
                    <td className="px-5 py-3.5 text-center bg-violet-950/15">{renderCell(row.pro)}</td>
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
            <div className="rounded-2xl border border-violet-500/30 bg-[#101018] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-['Outfit'] text-xl font-semibold text-white">
                For Coaching Institutes & Schools
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Standardize visual explanations across every classroom and faculty member.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <span>Multi-student classroom access & bulk seat licensing</span>
                </li>
                <li className="flex items-start gap-2">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <span>Curriculum-aligned 3D physics, anatomy & engineering models</span>
                </li>
                <li className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <span>Create and share custom batch simulations in seconds</span>
                </li>
                <li className="flex items-start gap-2">
                  <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <span>Runs on classroom smartboards with zero IT setup</span>
                </li>
              </ul>
              <a
                href="/for-institutes"
                onClick={(e) => handleNav(e, '/for-institutes')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-white"
              >
                Explore Institutional Solutions <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* B. Teachers & Content Creators */}
            <div className="rounded-2xl border border-white/10 bg-[#101015] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <Monitor className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-['Outfit'] text-xl font-semibold text-white">
                For Teachers & Content Creators
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Cut lecture-prep time while delivering crystal-clear 3D visuals on camera or in class.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <span>Orbit, dissect, and slice cutaway hulls live during lectures</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <span>Export 3D GLB assets or clean Three.js code for courseware</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <span>Commercial teaching & YouTube recording license on Pro</span>
                </li>
              </ul>
              <a
                href="/docs"
                onClick={(e) => handleNav(e, '/docs')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white"
              >
                Read Teaching Guides <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* C. Serious Students */}
            <div className="rounded-2xl border border-white/10 bg-[#101015] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-['Outfit'] text-xl font-semibold text-white">
                For Students (JEE / NEET / Uni)
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Build deep spatial intuition instead of memorizing flat 2D textbook figures.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Manipulate mass, voltage, angle & speed with live equations</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Test recall using built-in 3D pin identification quizzes</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Save custom models to your personal study library</span>
                </li>
              </ul>
              <a
                href="/learn"
                onClick={(e) => handleNav(e, '/learn')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-white"
              >
                Browse Study Guides <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* 5. Trust & Technical Readiness */}
        <section className="border-y border-white/10 bg-[#0D0D12] px-6 py-14 sm:px-10">
          <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <Cpu className="mt-1 h-5 w-5 shrink-0 text-violet-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">Hardware-Accelerated WebGL2</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Runs smoothly at 60 FPS on school Chromebooks, classroom smartboards, iPads, and desktops.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-cyan-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">Verified Auth & Cloud Persistence</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Protected by Firebase Authentication and server-side token verification for faculty & student accounts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Code2 className="mt-1 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">Zero App Installation</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Share any 3D model or topic via a single URL—no executable downloads or IT tickets required.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Education-Focused FAQ */}
        <section className="mx-auto max-w-4xl px-6 py-16 sm:px-10">
          <h2 className="text-center font-['Outfit'] text-3xl font-bold text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-center text-sm text-zinc-400">
            Answers for coaching institute directors, school principals, and educators.
          </p>
          <div className="mt-8 space-y-3">
            {PRICING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-white/10 bg-[#101015] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-medium text-white">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                        isOpen ? 'rotate-180 text-violet-300' : ''
                      }`}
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

        {/* 7. Final Institutional CTA */}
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
                  'Institutional Pricing Inquiry — Physica360'
                )}`}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0A0A0B] hover:bg-violet-100 transition-colors"
              >
                <span>Talk to us about institutional pricing</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="/library"
                onClick={(e) => handleNav(e, '/library')}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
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
