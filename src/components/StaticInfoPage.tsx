import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  CreditCard,
  ExternalLink,
  FlaskConical,
  HelpCircle,
  Info,
  LifeBuoy,
  Mail,
  Shield,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import {
  CONTACT_EMAIL,
  CREATOR_NAME,
  CREATOR_PORTFOLIO_URL,
  EDUCATIONAL_DISCLAIMER,
  GITHUB_ISSUES_URL,
  GITHUB_REPO_URL,
  SITE_NAME,
  STUDIO_NAME,
} from '../config/site';
import { LEARN_GUIDES, TOPICS } from '../seo/seoConfig';
import type { UserProfile } from '../services/authService';

export type StaticInfoMode = 'about' | 'privacy' | 'terms' | 'support';

export interface StaticInfoPageProps {
  mode?: StaticInfoMode;
  /** Backwards-compatible alias used by pre-M3 App.tsx */
  page?: StaticInfoMode;
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

const SUBNAV_ITEMS: ReadonlyArray<{ mode: StaticInfoMode; label: string; href: string }> = [
  { mode: 'about', label: 'About', href: '/about' },
  { mode: 'support', label: 'Support', href: '/support' },
  { mode: 'privacy', label: 'Privacy', href: '/privacy' },
  { mode: 'terms', label: 'Terms', href: '/terms' },
];

export function StaticInfoPage({
  mode,
  page,
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: StaticInfoPageProps) {
  const activeMode: StaticInfoMode = mode ?? page ?? 'about';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <SiteNavbar
        currentPath={`/${activeMode}`}
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenProfile={onOpenProfile}
      />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-8">
        {/* Sub-navigation between Trust, Legal & Support pages */}
        <nav
          aria-label="Trust, Legal and Support sections"
          className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1"
        >
          {SUBNAV_ITEMS.map((item) => {
            const isActive = item.mode === activeMode;
            return (
              <a
                key={item.mode}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                  isActive
                    ? 'bg-violet-600/90 text-white shadow-[0_6px_18px_-6px_rgba(139,92,246,0.6)]'
                    : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {activeMode === 'about' && (
          <div className="space-y-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-violet-300" strokeWidth={1.75} />
                Interactive WebGL2 Science &amp; Engineering Lab
              </span>
              <h1 className="mt-4 font-['Outfit'] text-3xl font-bold tracking-tight text-white sm:text-4xl">
                About {SITE_NAME} (Physica 360)
              </h1>
            </div>

            <p className="text-base leading-relaxed text-zinc-300">
              <strong>{SITE_NAME}</strong> (also written <strong>Physica 360</strong>) is an interactive
              3D model explainer for physics, human anatomy, chemistry, robotics, astrophysics, and
              engineering. Our mission is to replace static two-dimensional textbook diagrams with
              real-time WebGL2 simulations that students and teachers can rotate, dissect, slice, and
              test directly in a browser.
            </p>
            <p className="text-base leading-relaxed text-zinc-300">
              Whether you are preparing for Class 8–12 science exhibitions in the{' '}
              <a
                href="/build-lab"
                onClick={(e) => handleLinkClick(e, '/build-lab')}
                className="text-violet-300 underline underline-offset-4 hover:text-white"
              >
                Student Build Lab
              </a>
              , teaching a JEE/NEET classroom, or exploring our 34+ curated 3D models,{' '}
              {SITE_NAME} pairs procedural Three.js hardware models with live parameter sliders,
              governing equations, and Gemini-powered custom 3D generation.
            </p>

            {/* Creator & Studio Attribution */}
            <section className="physica-card rounded-2xl border border-violet-500/25 bg-[#101018] p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-5 w-5 text-violet-300" strokeWidth={1.75} />
                <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                  Creator Attribution &amp; Open Project Info
                </h2>
              </div>
              <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Creator &amp; Maintainer
                  </dt>
                  <dd className="mt-1 font-medium text-white">
                    {CREATOR_NAME} · {STUDIO_NAME}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Creator Portfolio
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={CREATOR_PORTFOLIO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-violet-300 underline underline-offset-4 hover:text-white"
                    >
                      swarajpatil1.netlify.app
                    </a>
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Official Contact
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="text-violet-300 underline underline-offset-4 hover:text-white"
                    >
                      {CONTACT_EMAIL}
                    </a>
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 sm:col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    GitHub Repository
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={GITHUB_REPO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-violet-300 underline underline-offset-4 hover:text-white"
                    >
                      <span>{GITHUB_REPO_URL}</span>
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </a>
                  </dd>
                </div>
              </dl>
            </section>

            {/* Topics & Study Guides */}
            <section className="physica-card rounded-2xl border border-white/10 bg-[#111116] p-6 space-y-3">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                Explore Topics &amp; Guides
              </h2>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <a
                    key={t.slug}
                    href={`/topics/${t.slug}`}
                    onClick={(e) => handleLinkClick(e, `/topics/${t.slug}`)}
                    className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:border-violet-400/50 hover:text-white"
                  >
                    {t.name}
                  </a>
                ))}
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                {LEARN_GUIDES.map((g) => (
                  <a
                    key={g.slug}
                    href={`/learn/${g.slug}`}
                    onClick={(e) => handleLinkClick(e, `/learn/${g.slug}`)}
                    className="text-xs text-violet-300 hover:text-white underline underline-offset-4"
                  >
                    {g.title}
                  </a>
                ))}
              </div>
            </section>

            {/* Educational-Aid Disclaimer */}
            <div
              role="note"
              className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] px-5 py-4 text-xs leading-relaxed text-amber-100/90"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" strokeWidth={1.75} />
              <p>{EDUCATIONAL_DISCLAIMER}</p>
            </div>
          </div>
        )}

        {activeMode === 'privacy' && (
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-200">
                <Shield className="h-3.5 w-3.5 text-cyan-300" strokeWidth={1.75} />
                Effective December 2026
              </span>
              <h1 className="mt-4 font-['Outfit'] text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Privacy Policy
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Operated by {CREATOR_NAME} ({STUDIO_NAME}). We collect only the minimum data needed to
                authenticate your account, save your 3D simulations, and enforce fair AI usage quotas.
              </p>
            </div>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                1. Information We Collect
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                When you browse our 34+ library models or Student Build Lab without signing in, no
                account record is created. If you choose to sign in via Firebase Authentication (Google
                Sign-In or Email), we store your authentication UID, display name, email address,
                optional profile photo URL, saved simulation specifications, and monthly AI generation
                count. Non-sensitive UI preferences (such as theme or recent studio settings) may be
                cached in browser <code className="text-violet-300">localStorage</code>.
              </p>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                2. How We Use Information
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                Your data is used strictly to persist your personal 3D library, enforce plan limits
                across Explorer, Scholar, and Creator workspaces, deliver requested institutional
                invoices, and respond to support or refund inquiries. We do not sell, rent, or broker
                student or educator personal data to third-party advertisers.
              </p>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                3. Third-Party Infrastructure
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                {SITE_NAME} relies on static web hosting via GitHub Pages, Firebase Authentication and
                cloud storage for signed-in profiles, and Google Gemini API synthesis when you submit
                prompts in the AI 3D Studio. Prompts sent to the AI 3D Studio are processed solely to
                synthesize your requested 3D simulation scene.
              </p>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                4. Data Retention, Access &amp; Deletion
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                You may request export or permanent deletion of your account and saved simulations at
                any time by emailing{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                    'Physica360 Privacy / Data Deletion Request'
                  )}`}
                  className="text-violet-300 underline underline-offset-4 hover:text-white"
                >
                  {CONTACT_EMAIL}
                </a>{' '}
                from your registered address. Deletion requests are fulfilled within 7 business days.
              </p>
            </section>
          </div>
        )}

        {activeMode === 'terms' && (
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-violet-200">
                <BookOpen className="h-3.5 w-3.5 text-violet-300" strokeWidth={1.75} />
                Effective December 2026
              </span>
              <h1 className="mt-4 font-['Outfit'] text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Terms of Service
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                These Terms govern your access to {SITE_NAME} ({STUDIO_NAME}), maintained by{' '}
                {CREATOR_NAME}.
              </p>
            </div>

            <div
              role="note"
              className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] px-5 py-4 text-xs leading-relaxed text-amber-100/90"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" strokeWidth={1.75} />
              <p>
                <strong>Educational-Aid Disclaimer:</strong> {EDUCATIONAL_DISCLAIMER}
              </p>
            </div>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                1. Plans &amp; Billing
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                <strong>Explorer</strong> is free forever (₹0 / $0) with 1 seat, full access to our 34+
                curated 3D library models and Student Build Lab guides, 2 free AI 3D builds, and up to
                3 saved models. <strong>Scholar</strong> (₹299/month or ₹2,868/year; $5/month or
                $48/year) expands personal usage to 30 monthly AI builds, Dissect/Exploded/Cross-Section
                views, GLB export, and 50 saved models. <strong>Creator</strong> (₹1,499/month or
                ₹14,388/year; $19/month or $180/year) equips schools, coaching institutes, and STEM
                creators with 40 seats, 150 monthly AI builds, unlimited saved models, Three.js code
                export, a commercial teaching license, and GST/PO invoicing.
              </p>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                2. Cancellation Policy
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                You may cancel a Scholar or Creator subscription at any time prior to your next
                renewal date by emailing{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                    'Physica360 Subscription Cancellation'
                  )}`}
                  className="text-violet-300 underline underline-offset-4 hover:text-white"
                >
                  {CONTACT_EMAIL}
                </a>
                . There are zero cancellation penalties; paid features remain available through the
                end of your active billing cycle.
              </p>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                3. Refund Policy
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                First-time Scholar and Creator purchases qualify for a <strong>7-day full refund
                guarantee</strong> from the date of initial payment—no questions asked. Duplicate or
                erroneous charges are refunded in full within 5–7 business days. To request a refund,
                email{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                    'Physica360 Refund Request'
                  )}`}
                  className="text-violet-300 underline underline-offset-4 hover:text-white"
                >
                  {CONTACT_EMAIL}
                </a>{' '}
                with your registered email address, plan name, and payment reference.
              </p>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-2.5">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                4. Acceptable Use, Intellectual Property &amp; Attribution
              </h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                You retain ownership of custom prompts and exported models you generate, subject to
                applicable AI provider terms. {SITE_NAME} platform code, curated simulation specs, and
                branding remain the property of {CREATOR_NAME} / {STUDIO_NAME}. Active Creator
                subscribers receive a commercial teaching license to embed simulation recordings in
                paid courses, classroom lectures, and educational YouTube videos.
              </p>
            </section>
          </div>
        )}

        {activeMode === 'support' && (
          <div className="space-y-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-200">
                <LifeBuoy className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.75} />
                Student, Educator &amp; Billing Help
              </span>
              <h1 className="mt-4 font-['Outfit'] text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Support &amp; Help Center
              </h1>
              <p className="mt-2 text-base leading-relaxed text-zinc-300">
                Need help running a 3D simulation, troubleshooting a Student Build Lab project,
                requesting a 7-day refund, or setting up institutional GST/PO billing? Reach our team
                directly below.
              </p>
            </div>

            {/* Direct Support Channels */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="physica-card rounded-2xl border border-violet-500/30 bg-[#101018] p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Mail className="h-5 w-5 text-violet-300" strokeWidth={1.75} />
                  <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                    Direct Email Support
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Maintained directly by {CREATOR_NAME} ({STUDIO_NAME}). Typical response time is
                  within 1–2 business days.
                </p>
                <div className="flex flex-col gap-2.5">
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                      'Physica360 Support — General Help'
                    )}`}
                    className="physica-interactive physica-border-sweep inline-flex items-center justify-between rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-violet-500 active:scale-[0.97]"
                  >
                    <span>Email Support ({CONTACT_EMAIL})</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                      'Physica360 Billing, Cancellation or Refund Request'
                    )}`}
                    className="physica-interactive inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 hover:border-violet-400/45 hover:text-white active:scale-[0.97]"
                  >
                    <span>Billing, Cancellation or 7-Day Refund</span>
                    <CreditCard className="h-3.5 w-3.5 text-cyan-300" strokeWidth={1.75} />
                  </a>
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                      'Physica360 Institutional GST / PO Inquiry'
                    )}`}
                    className="physica-interactive inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 hover:border-violet-400/45 hover:text-white active:scale-[0.97]"
                  >
                    <span>Institutional GST Invoice &amp; PO Inquiry</span>
                    <ArrowRight className="h-3.5 w-3.5 text-violet-300" strokeWidth={1.75} />
                  </a>
                </div>
              </div>

              <div className="physica-card rounded-2xl border border-white/10 bg-[#101016] p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="h-5 w-5 text-cyan-300" strokeWidth={1.75} />
                  <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                    Cancellation &amp; Refund Checklist
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Explorer is free forever. For Scholar or Creator plans, you can cancel anytime
                  before renewal with zero fees, or request a full refund within 7 calendar days of
                  your first purchase. Include these 3 details in your email:
                </p>
                <ul className="space-y-2 text-xs text-zinc-300">
                  <li className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                    1. Registered account email address
                  </li>
                  <li className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                    2. Plan name (Scholar or Creator) &amp; purchase date
                  </li>
                  <li className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2">
                    3. Payment transaction / invoice reference
                  </li>
                </ul>
                <a
                  href={GITHUB_ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 underline underline-offset-4 hover:text-white"
                >
                  <span>Report a technical bug on GitHub Issues</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              </div>
            </div>

            {/* Quick Links Grid */}
            <section className="space-y-3">
              <h2 className="font-['Outfit'] text-lg font-semibold text-white">
                Helpful Platform Resources
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    href: '/docs',
                    title: 'Documentation & Teaching Guides',
                    desc: 'Controls, Exhibition Mode (H key), and classroom tips.',
                    icon: BookOpen,
                  },
                  {
                    href: '/build-lab',
                    title: 'Student Build Lab',
                    desc: 'Class 8–12 working models with ₹ parts lists & viva Q&A.',
                    icon: FlaskConical,
                  },
                  {
                    href: '/library',
                    title: '34+ 3D Model Library',
                    desc: 'Explore physics, anatomy, optics & orbital simulations.',
                    icon: Boxes,
                  },
                  {
                    href: '/create',
                    title: 'AI 3D Studio',
                    desc: 'Generate custom interactive 3D models (2 free builds).',
                    icon: Sparkles,
                  },
                  {
                    href: '/pricing',
                    title: 'Pricing & Plan Limits',
                    desc: 'Compare Explorer, Scholar & Creator tiers.',
                    icon: CreditCard,
                  },
                  {
                    href: '/terms',
                    title: 'Terms & Privacy',
                    desc: 'Billing, refund policy & data protection details.',
                    icon: Shield,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <a
                      key={card.href}
                      href={card.href}
                      onClick={(e) => handleLinkClick(e, card.href)}
                      className="physica-card rounded-2xl border border-white/10 bg-[#101015] p-4 flex flex-col justify-between gap-2 hover:border-violet-400/40"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Icon className="h-4 w-4 text-violet-300" strokeWidth={1.75} />
                        <span>{card.title}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-400">{card.desc}</p>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Educational-Aid Disclaimer */}
            <div
              role="note"
              className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] px-5 py-4 text-xs leading-relaxed text-amber-100/90"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" strokeWidth={1.75} />
              <p>{EDUCATIONAL_DISCLAIMER}</p>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-white/10">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="group inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-0.5"
              strokeWidth={1.75}
            />
            <span>Return to {SITE_NAME} Home</span>
          </a>
        </div>
      </main>
    </div>
  );
}
