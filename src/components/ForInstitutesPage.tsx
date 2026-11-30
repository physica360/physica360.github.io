import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Layers,
  Monitor,
  Presentation,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { CONTACT_EMAIL } from '../config/site';
import type { UserProfile } from '../services/authService';

interface ForInstitutesPageProps {
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

const USE_CASES = [
  {
    icon: Presentation,
    title: 'Smartboard & Projector Ready',
    desc: 'Launch any 3D simulation in fullscreen during live physics, chemistry, or biology lectures. Orbit, slow down time, and reveal cutaway internals in real time.',
  },
  {
    icon: BookOpen,
    title: 'JEE, NEET & University Alignment',
    desc: 'Covers core high-yield concepts: rotational mechanics, electromagnetism, optics, thermodynamics, orbital mechanics, and human anatomy.',
  },
  {
    icon: Users,
    title: 'Multi-Student Batch Access',
    desc: 'Equip batches with shared simulation links and interactive parameter exploration so students can revise concepts visually after class.',
  },
  {
    icon: Sparkles,
    title: 'Custom AI Model Authoring',
    desc: 'Need a specific apparatus or mechanism not in the 34+ library? Faculty can generate custom interactive 3D models from text prompts.',
  },
  {
    icon: Layers,
    title: 'Dissect, Cross-Section & Quiz Modes',
    desc: 'Peel away outer housings with exploded views, slice with real-time clipping planes, and test student recall with 3D pin quizzes.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero Installation & Secure Auth',
    desc: 'Runs in any modern browser on smartboards, Chromebooks, tablets, and phones—backed by Firebase Authentication and cloud persistence.',
  },
];

const DEPLOYMENT_STEPS = [
  {
    step: '01',
    title: 'Pick Your Curriculum Topics',
    detail: 'Map Mechanics, Optics, Electromagnetism, Space, or Human Anatomy models to your weekly lecture schedule.',
  },
  {
    step: '02',
    title: 'Present Live on Classroom Screens',
    detail: 'Open any /model/[slug] or /studio link on your smartboard or projector—no software installation required.',
  },
  {
    step: '03',
    title: 'Share Revision Links with Batches',
    detail: 'Assign interactive 3D models and built-in pin quizzes for self-paced student revision.',
  },
];

export function ForInstitutesPage({
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: ForInstitutesPageProps) {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <SiteNavbar
        currentPath="/for-institutes"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenProfile={onOpenProfile}
      />

      <main>
        <section className="relative overflow-hidden border-b border-white/10 px-6 pb-16 pt-16 sm:px-10 sm:pt-20">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 880px 400px at 50% 0%, rgba(139,92,246,0.18) 0%, rgba(56,189,248,0.06) 48%, transparent 75%)',
            }}
          />
          <div className="relative mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-violet-200">
              <Building2 className="h-3.5 w-3.5 text-violet-300" />
              Physica360 for Institutes & Schools
            </span>
            <h1 className="mt-5 font-['Outfit'] text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Visual 3D Science Infrastructure for{' '}
              <span className="font-['Instrument_Serif'] font-normal italic text-violet-300">
                Coaching Institutes
              </span>{' '}
              & Schools
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Help faculty explain 3D geometry, electromagnetic fields, thermodynamics, and anatomy
              in seconds—on any classroom smartboard or student device.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <a
                href="/pricing"
                onClick={(e) => handleNav(e, '/pricing')}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:from-violet-500 hover:to-indigo-500 transition-all"
              >
                <span>See Institutional Pricing</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                  'Institutional Demo & Licensing — Physica360'
                )}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <Monitor className="h-4 w-4 text-cyan-300" />
                <span>Request Faculty Demo</span>
              </a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {USE_CASES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-[#101015] p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-['Outfit'] text-lg font-semibold text-white">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-y border-white/10 bg-[#0D0D12] px-6 py-16 sm:px-10">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center font-['Outfit'] text-3xl font-bold text-white">
              How Institutes Deploy Physica360 in One Afternoon
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {DEPLOYMENT_STEPS.map((s) => (
                <div key={s.step} className="rounded-2xl border border-white/10 bg-[#111118] p-6">
                  <span className="font-mono text-xs font-semibold text-violet-300">
                    STEP {s.step}
                  </span>
                  <h3 className="mt-2 font-['Outfit'] text-lg font-semibold text-white">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-16 sm:px-10">
          <div className="rounded-3xl border border-violet-500/35 bg-gradient-to-r from-violet-950/55 via-[#12121B] to-indigo-950/45 p-8 sm:p-12">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <h2 className="font-['Outfit'] text-2xl font-bold text-white sm:text-3xl">
                  Ready to upgrade your classrooms?
                </h2>
                <ul className="mt-3 space-y-1.5 text-sm text-zinc-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>40+ student seats included on Pro</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Annual institutional invoicing available</span>
                  </li>
                </ul>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/pricing"
                  onClick={(e) => handleNav(e, '/pricing')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0A0A0B] hover:bg-violet-100 transition-colors"
                >
                  View Full Pricing <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
