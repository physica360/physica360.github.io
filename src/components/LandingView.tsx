import React, { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowDown,
  ArrowUpRight,
  Atom,
  BookOpen,
  Boxes,
  ChevronDown,
  Cpu,
  Crown,
  Eye,
  Flame,
  FolderHeart,
  Layers,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Sliders,
  Sparkles,
  User as UserIcon,
  Wand2,
  Zap,
} from 'lucide-react';
import { PRESET_SHOWCASE } from '../data/presets';
import type { SimulationSpec, TelemetrySnapshot } from '../types/simulation';
import type { UserProfile } from '../services/authService';
import { InkOrbitCanvas } from './InkOrbitCanvas';
import GooeyNav from './ui/GooeyNav';
import SplitText from './ui/SplitText';
import { Logo } from './Logo';
import type { OfferBanner } from './AdminPanel';
import { LEARN_GUIDES, SEO_CATALOG, TOPICS } from '../seo/seoConfig';
import { EDUCATIONAL_DISCLAIMER } from '../config/site';
import { WORKING_MODELS } from '../data/workingModels';
import { MagneticButton, PlanetGravityLab, SpotlightTiltCard } from './InteractiveEffects';
import { ViewportCanvas } from './ViewportCanvas';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface LandingViewProps {
  activeSpec: SimulationSpec | null;
  isGenerating: boolean;
  onLaunchSandbox: (spec: SimulationSpec, initialParams?: Record<string, number>) => void;
  onGeneratePrompt: (prompt: string) => void;
  onOpenPricing: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  onOpenGenerator: (seedPrompt?: string) => void;
  onOpenLibrary: () => void;
  onOpenProfile: () => void;
  onSwitchAccount?: () => void;
  onLogout?: () => void;
  savedCount?: number;
  buildsUsed: number;
  maxFreeBuilds: number;
  offers?: OfferBanner[];
  adminModels?: SimulationSpec[];
  onOpenAdmin?: () => void;
  onNavigate?: (path: string) => void;
}

const DEMO_IDS = [
  'preset-black-hole',
  'preset-jet-engine',
  'preset-human-heart',
  'preset-steam-engine',
];

const FEATURED_IDS = [
  'preset-solar-system',
  'preset-tokamak-fusion',
  'preset-human-eye',
];

const PROMPT_IDEAS = [
  'Cutaway Apollo F-1 Rocket Engine with swirling turbopump flames',
  'Working Archimedes Screw raising glowing blue water uphill',
  'Quantum Bloch Sphere with precessing spin qubit vector',
  'Bioluminescent Deep-Sea Jellyfish pulsing in dark ocean',
];

export function LandingView({
  onLaunchSandbox,
  onOpenPricing,
  currentUser,
  onOpenAuth,
  onOpenGenerator,
  onOpenLibrary,
  onOpenProfile,
  onSwitchAccount,
  onLogout,
  savedCount = 0,
  buildsUsed,
  maxFreeBuilds,
  offers = [],
  adminModels = [],
  onOpenAdmin,
  onNavigate,
}: LandingViewProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (onNavigate) onNavigate(path);
    else if (path === '/library') onOpenLibrary();
    else if (path === '/create') onOpenGenerator();
    else window.location.assign(path);
  };
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const pageScopeRef = useRef<HTMLDivElement | null>(null);
  const totalModelCount = PRESET_SHOWCASE.length + adminModels.length;
  const activeOffers = useMemo(
    () => (offers && offers.length > 0 ? offers.filter((o) => o.active !== false) : []),
    [offers]
  );

  // Full-Viewport Interactive Demo state
  const demoOptions = useMemo(() => {
    const found = DEMO_IDS.map((id) => PRESET_SHOWCASE.find((p) => p.spec.id === id)).filter(
      Boolean
    );
    return found.length > 0 ? found : PRESET_SHOWCASE.slice(0, 4);
  }, []);

  const [selectedDemoId, setSelectedDemoId] = useState<string>(
    demoOptions[0]?.spec.id || PRESET_SHOWCASE[0].spec.id
  );

  const activeDemoItem = useMemo(
    () => demoOptions.find((d) => d!.spec.id === selectedDemoId) || demoOptions[0]!,
    [demoOptions, selectedDemoId]
  );

  const [demoParams, setDemoParams] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    PRESET_SHOWCASE.forEach((p) => {
      p.spec.controls.forEach((c) => {
        if (init[c.key] === undefined) init[c.key] = c.defaultValue;
      });
    });
    return init;
  });
  const [demoPlaying, setDemoPlaying] = useState(true);
  const [demoAutoRotate, setDemoAutoRotate] = useState(true);
  const [demoExplode, setDemoExplode] = useState(0);
  const [demoBloom, setDemoBloom] = useState(true);
  const [demoTelemetry, setDemoTelemetry] = useState<TelemetrySnapshot | null>(null);

  const activeDemoParams = useMemo(() => {
    const next: Record<string, number> = {};
    activeDemoItem.spec.controls.forEach((c) => {
      next[c.key] = demoParams[c.key] ?? c.defaultValue;
    });
    return next;
  }, [activeDemoItem, demoParams]);

  const featuredSpotlight = useMemo(() => {
    const list = FEATURED_IDS.map((id) => PRESET_SHOWCASE.find((p) => p.spec.id === id)).filter(
      Boolean
    );
    return list.length >= 3 ? list : PRESET_SHOWCASE.slice(0, 3);
  }, []);

  const userIsOwner = Boolean(currentUser?.isOwner);
  const remainingFree = Math.max(0, maxFreeBuilds - buildsUsed);

  // Official GSAP useGSAP + ScrollTrigger subtle entrance choreography (always visible fallback)
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.hero-stagger', {
        y: 16,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      ScrollTrigger.batch('.reveal-band', {
        start: 'top 88%',
        once: true,
        onEnter: (batch) => {
          gsap.from(batch, {
            y: 22,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform',
          });
        },
      });
    },
    { scope: pageScopeRef }
  );

  const handleSelectDemo = (id: string) => {
    setSelectedDemoId(id);
    setDemoExplode(0);
    const target = demoOptions.find((d) => d!.spec.id === id);
    if (target) {
      const defaults: Record<string, number> = {};
      target.spec.controls.forEach((c) => {
        defaults[c.key] = c.defaultValue;
      });
      setDemoParams((prev) => ({ ...prev, ...defaults }));
    }
  };

  return (
    <div
      ref={pageScopeRef}
      className="min-h-screen bg-[#06060C] text-[#F5F5F7] relative overflow-x-hidden"
    >
      {/* Clean Subtle Obsidian Radial Atmosphere */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 960px 520px at 60% 10%, rgba(139,92,246,0.18) 0%, rgba(56,189,248,0.06) 45%, transparent 72%)',
        }}
      />

      {/* TOP BAR: Brand Left | Centered GooeyNav Middle | Create CTA & Account Right */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06060C]/90 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Mark */}
          <div className="flex items-center justify-self-start">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center group"
            >
              <Logo variant="full" size={30} />
            </a>
          </div>

          {/* Dead Center: Beloved GooeyNav Pill Bar */}
          <div className="hidden md:flex justify-self-center">
            <GooeyNav
              activeIndex={0}
              size="sm"
              theme="dark"
              color="#7c3aed"
              activeTextColor="#ffffff"
              items={[
                { label: 'Home' },
                { label: 'Build Lab' },
                { label: `Library (${totalModelCount})` },
                { label: 'For Institutes' },
                { label: 'Docs' },
                { label: 'Pricing' },
                { label: 'AI Lab' },
              ]}
              onChange={(idx) => {
                if (idx === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
                else if (idx === 1) onNavigate?.('/build-lab');
                else if (idx === 2) onOpenLibrary();
                else if (idx === 3) onNavigate?.('/for-institutes');
                else if (idx === 4) onNavigate?.('/docs');
                else if (idx === 5) onOpenPricing();
                else if (idx === 6) onOpenGenerator();
              }}
            />
          </div>

          {/* Right: Admin Panel (Owner) + Create CTA + Google Account Switcher */}
          <div className="flex items-center justify-self-end gap-2 sm:gap-2.5">
            {userIsOwner && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 transition-all cursor-pointer"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>Admin Panel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenGenerator()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Create 3D Model</span>
            </button>

            {currentUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] pl-1.5 pr-3 py-1 hover:border-violet-500/40 transition-colors cursor-pointer"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="h-6 w-6 rounded-full object-cover border border-white/20"
                  />
                  <span className="max-w-[115px] truncate text-xs font-medium text-white">
                    {currentUser.name}
                  </span>
                  {userIsOwner ? (
                    <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-300 border border-amber-500/30">
                      ∞ OWNER
                    </span>
                  ) : (
                    <span className="rounded-full bg-violet-500/20 px-1.5 py-0.5 font-mono text-[9px] text-violet-200">
                      {remainingFree} free
                    </span>
                  )}
                  <ChevronDown className="h-3.5 w-3.5 text-[#A5A6C2]" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-white/15 bg-[#0E0E16]/95 p-2 shadow-2xl backdrop-blur-xl z-50">
                    <div className="border-b border-white/10 px-3 py-2.5">
                      <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-[#A5A6C2] truncate">{currentUser.email}</p>
                      <p className="mt-1 font-mono text-[10px] text-violet-300">
                        {userIsOwner
                          ? 'Platform Owner · Infinite Credits'
                          : `${remainingFree} / ${maxFreeBuilds} free AI builds left`}
                      </p>
                    </div>
                    <div className="py-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenProfile();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
                      >
                        <UserIcon className="h-3.5 w-3.5 text-violet-400" />
                        <span>My Account &amp; Saved ({savedCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenLibrary();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
                      >
                        <FolderHeart className="h-3.5 w-3.5 text-sky-400" />
                        <span>Browse {PRESET_SHOWCASE.length} 3D Models</span>
                      </button>
                      {onSwitchAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onSwitchAccount();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-violet-300 hover:bg-violet-500/15 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Switch Google Account</span>
                        </button>
                      )}
                      {!userIsOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenPricing();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                        >
                          <Crown className="h-3.5 w-3.5" />
                          <span>Upgrade Plan &amp; Credits</span>
                        </button>
                      )}
                      {onLogout && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onLogout();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* FIRST LOOK: ORIGINAL HERO SECTION FIT-TO-SCREEN (100vh - 64px) */}
      <section className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden border-b border-white/10">
        {/* Original 3D Orbital Background Canvas + subtle radial legibility scrim */}
        <div className="pointer-events-none absolute inset-0 opacity-65">
          <InkOrbitCanvas />
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 45%, rgba(6,6,12,0.55) 0%, rgba(6,6,12,0.18) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-6 text-center sm:px-6 lg:px-8">
          {/* Restored Science Studio Micro-Animation Badge */}
          <div className="hero-stagger mb-5 inline-flex items-center gap-2.5 rounded-full border border-violet-400/30 bg-[#0A0A14]/75 px-4 py-1.5 backdrop-blur-md shadow-lg shadow-violet-950/30">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <Atom className="h-3.5 w-3.5 text-violet-300 animate-spin" style={{ animationDuration: '9s' }} />
            <span className="font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-violet-200">
              Web-Researched 3D Physics, Anatomy &amp; Engineering Engine
            </span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl lg:text-[4.1rem] lg:leading-[1.06]">
            <SplitText
              text="Physica360: 3D Model Explainer"
              tag="span"
              trigger="load"
              splitType="chars"
              effect="wave"
              delay={20}
              duration={0.85}
              className="block text-white"
            />
            <span className="font-editorial italic font-normal text-violet-300">
              for Physics, Anatomy &amp; Engineering
            </span>
          </h1>

          <p className="hero-stagger mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#A5A6C2] sm:text-base">
            Physica360 (also written Physica 360) lets you orbit cutaway engines and anatomy, bend light around Kerr black holes, fire Tesla coils, or describe any 3D apparatus in plain English to generate it live at 60 FPS.
          </p>

          {/* Primary Dual Hero CTAs */}
          <div className="hero-stagger mt-7 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <MagneticButton
              onClick={onOpenLibrary}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#06060C] shadow-xl shadow-white/10 hover:bg-violet-100 transition-all cursor-pointer"
            >
              <Boxes className="h-4 w-4 text-violet-700" />
              <span>Browse All 3D Models ({totalModelCount})</span>
              <ArrowUpRight className="h-4 w-4" />
            </MagneticButton>

            <MagneticButton
              onClick={() => onOpenGenerator()}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-violet-700 hover:bg-violet-600 px-7 py-3 text-sm font-semibold text-white shadow-xl shadow-violet-900/40 border border-violet-400/35 transition-all cursor-pointer"
            >
              <Wand2 className="h-4 w-4" />
              <span>Create Your Own 3D Model</span>
              <Sparkles className="h-4 w-4" />
            </MagneticButton>
          </div>

          {/* Mobile quick navigation links */}
          <div className="mt-4 flex md:hidden flex-wrap items-center justify-center gap-2 text-xs">
            <a
              href="/library"
              onClick={(e) => handleLinkClick(e, '/library')}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-zinc-200"
            >
              3D Library ({totalModelCount})
            </a>
            <a
              href="/create"
              onClick={(e) => handleLinkClick(e, '/create')}
              className="rounded-full border border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-violet-200"
            >
              AI Lab
            </a>
            <a
              href="/about"
              onClick={(e) => handleLinkClick(e, '/about')}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-zinc-200"
            >
              About
            </a>
          </div>

          {/* Clean Minimal Metrics Strip */}
          <div className="hero-stagger mt-11 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Verified 3D Models', value: `${totalModelCount}+` },
              { label: 'Rendering Pipeline', value: 'WebGL2 + Bloom' },
              { label: 'Camera Choreography', value: 'GSAP Flights' },
              { label: 'Free AI Generations', value: userIsOwner ? '∞ Owner' : '2 Included' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-[#0A0A12]/65 px-4 py-3 backdrop-blur-sm"
              >
                <div className="text-lg font-semibold text-white">{stat.value}</div>
                <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#A5A6C2]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll Affordance Bar */}
        <div className="relative z-10 pb-6 text-center">
          <a
            href="#main-showcase"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A6C2] hover:text-white transition-colors"
          >
            <span>Scroll to explore 3D showcase</span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </a>
        </div>
      </section>

      {/* SECTION 2 (BELOW FOLD): MAIN INTERACTIVE 3D SHOWCASE */}
      <section
        id="main-showcase"
        className="reveal-band relative z-10 mx-auto max-w-7xl px-4 pt-16 pb-8 sm:px-6 lg:px-8"
      >
        <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0A0A12]/90 shadow-2xl shadow-violet-950/30 backdrop-blur-xl">
          {/* Showcase Top Bar */}
          <div className="flex flex-col gap-3 border-b border-white/10 bg-[#0D0D17] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300">
                  Main Interactive 3D Viewport · Drag to Orbit · Scroll to Zoom
                </span>
                <h2 className="text-base font-semibold text-white sm:text-lg">
                  {activeDemoItem.spec.title}
                </h2>
              </div>
            </div>

            {/* Demo Model Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              {demoOptions.map((item) => {
                if (!item) return null;
                const active = item.spec.id === activeDemoItem.spec.id;
                return (
                  <button
                    key={item.spec.id}
                    type="button"
                    onClick={() => handleSelectDemo(item.spec.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white shadow-md shadow-violet-600/30'
                        : 'border border-white/10 bg-white/[0.04] text-[#A5A6C2] hover:text-white'
                    }`}
                  >
                    {item.spec.title
                      .replace('Supermassive ', '')
                      .replace(' Anatomy', '')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Canvas + Live Controls Split */}
          <div className="grid lg:grid-cols-12">
            {/* Left 8 cols: Real Three.js ViewportCanvas */}
            <div className="relative h-[400px] sm:h-[480px] lg:col-span-8 bg-[#05050A]">
              <ViewportCanvas
                spec={activeDemoItem.spec}
                params={activeDemoParams}
                isPlaying={demoPlaying}
                timeScale={1}
                showVectors={false}
                showTrails={true}
                showGrid={true}
                autoRotate={demoAutoRotate}
                explodeAmount={demoExplode}
                performanceMode={!demoBloom}
                onTelemetry={setDemoTelemetry}
                className="h-full w-full"
              />

              {/* Bottom Controls inside Canvas */}
              <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDemoPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:border-violet-400/50 cursor-pointer"
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{demoPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAutoRotate((r) => !r)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md cursor-pointer ${
                    demoAutoRotate
                      ? 'border-violet-500/45 bg-violet-600/30 text-violet-100'
                      : 'border-white/15 bg-black/75 text-[#A5A6C2]'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Auto-Orbit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoBloom((b) => !b)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md cursor-pointer ${
                    demoBloom
                      ? 'border-amber-500/45 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-black/75 text-[#A5A6C2]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{demoBloom ? 'Bloom FX' : 'Lite Mode'}</span>
                </button>
                {demoTelemetry?.fps ? (
                  <span className="rounded-full border border-white/10 bg-black/75 px-3 py-1.5 font-mono text-[10px] text-emerald-300 backdrop-blur-md tabular-nums">
                    {Math.round(demoTelemetry.fps)} FPS · WebGL2
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => onLaunchSandbox(activeDemoItem.spec, activeDemoParams)}
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-4 py-1.5 text-xs font-semibold text-[#06060C] shadow-lg hover:bg-violet-200 transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Inspect Full Studio</span>
              </button>
            </div>

            {/* Right 4 cols: Interactive Controls + Prompt CTA */}
            <div className="flex flex-col justify-between border-t border-white/10 bg-[#090910] p-6 lg:col-span-4 lg:border-l lg:border-t-0">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-violet-300">
                    <Sliders className="h-3.5 w-3.5" />
                    Live Physics Controls
                  </span>
                  <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                    {activeDemoItem.spec.category}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#A5A6C2]">
                  {activeDemoItem.spec.subtitle}
                </p>

                <div className="mt-3 rounded-xl border border-white/10 bg-[#06060C] px-3 py-2 font-mono text-[11px] text-sky-300">
                  {activeDemoItem.keyEquation}
                </div>

                {/* Sliders */}
                <div className="mt-5 space-y-4">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-violet-200">Exploded Assembly View</span>
                      <span className="font-mono text-[11px] text-violet-300 tabular-nums">
                        {Math.round(demoExplode * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={demoExplode}
                      onChange={(e) => setDemoExplode(parseFloat(e.target.value))}
                      className="kinetix-slider"
                    />
                  </div>

                  {activeDemoItem.spec.controls.slice(0, 3).map((ctrl) => {
                    const val = activeDemoParams[ctrl.key] ?? ctrl.defaultValue;
                    return (
                      <div key={ctrl.key}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="text-zinc-200">{ctrl.label}</span>
                          <span className="font-mono text-[11px] text-sky-300 tabular-nums">
                            {val} {ctrl.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.step}
                          value={val}
                          onChange={(e) =>
                            setDemoParams((prev) => ({
                              ...prev,
                              [ctrl.key]: parseFloat(e.target.value),
                            }))
                          }
                          className="kinetix-slider"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-violet-500/30 bg-violet-950/25 p-4">
                <p className="text-xs font-semibold text-white">
                  Want to create a custom 3D model like this?
                </p>
                <p className="mt-1 text-[11px] text-[#A5A6C2]">
                  Describe any concept in one sentence — AI writes its geometry, shaders, and
                  controls.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGenerator(
                      `Create an interactive 3D ${activeDemoItem.spec.title} with cutaway interior and glowing particles`
                    )
                  }
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 hover:bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition-all cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Create Your Own 3D Model</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STUDENT WORKING MODELS (BUILD LAB) SHOWCASE */}
      <section className="reveal-band relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-[#0B0B13]/90 p-6 sm:p-9">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-violet-200">
                STUDENT WORKING MODELS · BUILD LAB (CLASS 8–12)
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Science Exhibition Projects with Live 3D Blueprints
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#A5A6C2]">
                Interactive 3D rigs paired with plain physics, Indian ₹ parts lists, assembly steps, and teacher viva Q&amp;A.
              </p>
            </div>
            <a
              href="/build-lab"
              onClick={(e) => handleLinkClick(e, '/build-lab')}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-violet-100 transition-colors"
            >
              <span>Explore Build Lab ({WORKING_MODELS.length})</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKING_MODELS.slice(0, 5).map((wm) => (
              <a
                key={wm.id}
                href={`/build-lab/${wm.slug}`}
                onClick={(e) => handleLinkClick(e, `/build-lab/${wm.slug}`)}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#101018] hover:border-violet-500/45 transition-all"
              >
                <div>
                  {wm.thumbnail && (
                    <div className="relative h-28 w-full overflow-hidden bg-[#06060C]">
                      <img
                        src={wm.thumbnail}
                        alt={wm.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101018] via-transparent to-transparent opacity-80" />
                    </div>
                  )}
                  <div className="p-4 pb-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                      {wm.topic}
                    </span>
                    <h3 className="mt-1.5 text-sm font-semibold text-white group-hover:text-violet-200">
                      {wm.title}
                    </h3>
                  </div>
                </div>
                <div className="mx-4 mb-4 mt-2 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-3 font-mono text-[10px] text-zinc-400">
                  <span>{wm.classBand}</span>
                  <span className="text-right text-emerald-300">{wm.costRangeLabel}</span>
                  <span>{wm.buildTimeLabel}</span>
                  <span className="text-right">{wm.difficulty}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* INFINITE ROLLING OFFERS MARQUEE STRIP (Editable from Owner Admin Panel) */}
      {activeOffers.length > 0 && (
        <section className="relative z-10 overflow-hidden border-y border-white/10 bg-[#080811]/90 py-5 backdrop-blur-md">
          <style>{`
            @keyframes kinetix-marquee-scroll {
              0% { transform: translateX(0); }
              100% { transform: translateX(-50%); }
            }
            .kinetix-marquee-track {
              display: flex;
              width: max-content;
              animation: kinetix-marquee-scroll 34s linear infinite;
            }
            .kinetix-marquee-wrap:hover .kinetix-marquee-track {
              animation-play-state: paused;
            }
          `}</style>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#06060C] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#06060C] to-transparent" />

          <div className="kinetix-marquee-wrap overflow-hidden">
            <div className="kinetix-marquee-track gap-4 px-2">
              {[...activeOffers, ...activeOffers].map((offer, idx) => (
                <div
                  key={`${offer.id}-${idx}`}
                  onClick={() => {
                    if (offer.ctaAction === 'pricing') onOpenPricing();
                    else if (offer.ctaAction === 'generator') onOpenGenerator();
                    else onOpenLibrary();
                  }}
                  className="group relative flex w-[340px] sm:w-[390px] shrink-0 items-center justify-between gap-4 overflow-hidden rounded-2xl border border-white/12 bg-[#0D0E1A]/90 px-4 py-3.5 transition-all hover:border-white/30 cursor-pointer"
                >
                  <div
                    className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-20 blur-xl transition-opacity group-hover:opacity-40"
                    style={{ backgroundColor: offer.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold text-black"
                        style={{ backgroundColor: offer.accentColor }}
                      >
                        {offer.highlightTag}
                      </span>
                      <span className="truncate font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                        {offer.badge}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-white">{offer.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[#A5A6C2]">{offer.subtitle}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[10px] font-semibold text-white group-hover:bg-white group-hover:text-black transition-colors">
                    {offer.ctaText}
                    <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: 3 SECONDARY SHOWCASE CARDS + LINK TO FULL 34-MODEL LIBRARY */}
      <section
        id="featured"
        className="reveal-band relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {PRESET_SHOWCASE.length} Interactive 3D Models in the Library
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#A5A6C2]">
              From Kerr Black Holes and ITER Tokamak Fusion to Human Eye Refraction, Maglev
              Trains, Tesla Coils, and Hydraulic Presses — open the dedicated 3D Library page to
              explore every apparatus.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-violet-500/40 bg-violet-500/15 px-5 py-2.5 text-xs font-semibold text-violet-100 hover:bg-violet-500/30 transition-all cursor-pointer"
          >
            <Layers className="h-4 w-4 text-violet-300" />
            <span>Browse All {PRESET_SHOWCASE.length} Models</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {featuredSpotlight.map((item) => {
            if (!item) return null;
            return (
              <SpotlightTiltCard
                key={item.spec.id}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B13] hover:border-violet-500/45 transition-all"
              >
                <div
                  onClick={() => onLaunchSandbox(item.spec)}
                  className="relative h-48 w-full overflow-hidden bg-[#06060C] cursor-pointer"
                >
                  <img
                    src={item.thumbnail}
                    alt={item.spec.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B13] via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] text-violet-200 backdrop-blur-md">
                    {item.spec.category}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-white">{item.spec.title}</h3>
                  <p className="mt-1.5 text-xs text-[#A5A6C2] line-clamp-2">
                    {item.spec.subtitle}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-mono text-[11px] text-sky-300 truncate max-w-[65%]">
                      {item.keyEquation}
                    </span>
                    <button
                      type="button"
                      onClick={() => onLaunchSandbox(item.spec)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-white cursor-pointer"
                    >
                      <span>Launch</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </SpotlightTiltCard>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE PHYSICS MINI-LAB + AI ARCHITECTURE */}
      <section
        id="labs"
        className="reveal-band relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Every Model Pairs Real Math with Procedural 3D Craft
          </h2>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* AI Architect Flow Card */}
          <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#0B0B13] p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-violet-300">
                <Cpu className="h-3 w-3" />
                <span>Gemini 4 Hydrogen Architect</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold text-white">
                One-Line Prompt to Multi-Part 3D Mesh
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A5A6C2]">
                Our prompt enhancer expands lazy one-liners into multi-stage procedural geometry,
                metallic clearcoat materials, bloom shaders, exploded views, and annotated hotspots.
              </p>
            </div>
            <div className="my-5 rounded-2xl border border-white/10 bg-[#06060C] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#A5A6C2]">
                <span>1. User Prompt</span>
                <span className="text-emerald-400">Expanded → Spec</span>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-200 font-mono">
                &ldquo;Build a cutaway turbofan jet engine&rdquo;
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-violet-300">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                <span>Synthesizes swept titanium blades, combustor ring &amp; hotspots</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono text-[10px]">
                <div className="rounded-lg border border-white/10 bg-white/[0.02] py-1.5 text-sky-300">
                  PBR Clearcoat
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.02] py-1.5 text-violet-300">
                  Live Sliders
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.02] py-1.5 text-amber-300">
                  Exploded View
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenGenerator()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600/20 border border-violet-500/35 px-4 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-600 hover:text-white transition-all cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Open AI 3D Studio</span>
            </button>
          </div>

          {/* Interactive Planet Gravity Mini-Lab */}
          <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#0B0B13] p-6 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  Planetary Gravity &amp; Orbital Drop Simulator
                </h3>
                <p className="text-xs text-[#A5A6C2] mt-0.5">
                  Test gravitational acceleration in real time, then jump straight into 3D.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-white cursor-pointer"
              >
                <span>Explore Space 3D Models</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-4">
              <PlanetGravityLab
                onLaunchWithGravity={(_planetName, g) => {
                  const target =
                    PRESET_SHOWCASE.find((p) => p.spec.id === 'preset-simple-pendulum') ||
                    PRESET_SHOWCASE.find((p) => p.spec.id === 'preset-newtons-cradle') ||
                    PRESET_SHOWCASE[0];
                  onLaunchSandbox(target.spec, { gravity: g });
                }}
              />
            </div>
          </div>
        </div>

        {/* 4 Clean Capabilities */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Zap,
              title: 'HalfFloat MSAA + Bloom',
              desc: 'UnrealBloomPass + ACES Filmic tone mapping makes plasma arcs, lasers, and accretion halos glow cleanly.',
            },
            {
              icon: Layers,
              title: 'Exploded & Cutaway Views',
              desc: 'Inspect inside jet turbines, tokamaks, human eyes, and electric motors with smooth radial explosion.',
            },
            {
              icon: BookOpen,
              title: 'Pinned Educational Hotspots',
              desc: 'Click any numbered marker to smoothly glide the camera via GSAP flights with live physics breakdowns.',
            },
            {
              icon: Flame,
              title: '2 Free AI Builds Included',
              desc: 'Test custom 3D generation with any Google account on your laptop or phone — upgrade anytime.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl border border-white/10 bg-[#0B0B13]/80 p-5 hover:border-violet-500/35 transition-colors"
            >
              <feat.icon className="h-5 w-5 text-violet-400" />
              <h4 className="mt-3 text-sm font-semibold text-white">{feat.title}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A5A6C2]">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: CLEAR PRICING TIER OVERVIEW (EXPLORER / SCHOLAR / CREATOR) */}
      <section className="reveal-band relative z-10 mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-violet-500/25 bg-gradient-to-r from-[#140E24] via-[#0B0C16] to-[#08131E] p-7 sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-violet-200">
                <Crown className="h-3 w-3" />
                EXPLORER · SCHOLAR · CREATOR PLANS
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Start Free on Explorer — Upgrade Only When You Need More
              </h2>
              <p className="mt-2 text-sm text-[#A5A6C2]">
                All 34+ curated 3D simulations and 2 free AI builds are open on Explorer. Scholar unlocks Dissect &amp; GLB exports for serious students, and Creator equips coaching institutes and teachers with 40 seats, batch sharing, and Three.js code export.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenPricing}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-black shadow-lg shadow-violet-500/20 hover:bg-violet-100 transition-all cursor-pointer"
              >
                <Crown className="h-4 w-4 text-violet-600" />
                <span>Compare Plans &amp; Limits</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenGenerator()}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-white hover:bg-white/10 transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-violet-300" />
                <span>Try 2 Free AI Builds</span>
              </button>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Google Search Grounding', desc: 'AI researches real anatomy & mechanical blueprints before writing Three.js geometry.' },
              { title: '34+ Museum Exhibits', desc: 'Hand-crafted procedural Cardiology, Astrophysics, Optics, & Engineering rigs.' },
              { title: '4K Snapshot & GLB Export', desc: 'Download studio-lit 3D scenes for Blender, Unity, or presentations in one click.' },
              { title: 'Live Parameter Sliders', desc: 'Control RPM, frequency, voltage, & cutaway slice planes in real time at 60 FPS.' },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <h4 className="text-xs font-semibold text-white">{item.title}</h4>
                <p className="mt-1 text-[11px] leading-relaxed text-[#A5A6C2]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: PROMPT-TO-3D CONVERSION SECTION */}
      <section className="reveal-band relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-violet-500/35 bg-gradient-to-br from-[#130D28] via-[#0A0A14] to-[#0B1224] p-8 sm:p-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Ready to Create Your Own 3D Model?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A5A6C2] sm:text-base">
                Pick a starter idea or type anything in our dedicated AI 3D Studio. Your first 2
                custom builds are completely free, and every model saves straight to your Google
                account.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <MagneticButton
                  onClick={() => onOpenGenerator()}
                  className="inline-flex items-center gap-2 rounded-full bg-violet-700 hover:bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-violet-900/40 cursor-pointer"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Create Your Own 3D Model</span>
                  <ArrowUpRight className="h-4 w-4" />
                </MagneticButton>
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Boxes className="h-4 w-4 text-sky-300" />
                  <span>Browse All {PRESET_SHOWCASE.length} Models</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300">
                Try Generating One Click Away:
              </p>
              {PROMPT_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => onOpenGenerator(idea)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#06060C]/80 px-4 py-3 text-left text-xs text-zinc-200 hover:border-violet-500/45 hover:bg-violet-950/30 transition-all cursor-pointer group"
                >
                  <span className="line-clamp-1">{idea}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-violet-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: WHAT IS A 3D MODEL EXPLAINER, TOPICS, GUIDES & FAQ */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 space-y-12">
        {/* Definition + 3-Step How It Works */}
        <div className="grid grid-cols-1 gap-8 rounded-3xl border border-white/10 bg-[#0A0A12]/80 p-7 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              What Is a 3D Model Explainer?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A5A6C2]">
              A 3D model physics explainer is an interactive WebGL2 simulation that replaces flat textbook drawings with living, inspectable 3D models. In Physica360 (Physica 360), you can rotate 360°, dissect internal layers, and adjust real-time parameters while watching governing equations respond.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { step: '01', title: 'Pick a Topic or Model', desc: 'Open any of our 34+ curated physics, anatomy, space, or engineering exhibits.' },
              { step: '02', title: 'Rotate, Slice & Tune', desc: 'Use live sliders, exploded assembly view, cross-section planes, and quiz pins.' },
              { step: '03', title: 'Generate with AI', desc: 'Describe any new apparatus in plain English to synthesize a custom 3D model.' },
            ].map((s) => (
              <div key={s.step} className="rounded-2xl border border-white/10 bg-black/40 p-4">
                <span className="font-mono text-xs font-bold text-violet-400">{s.step}</span>
                <h3 className="mt-1.5 text-sm font-semibold text-white">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#A5A6C2]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Topic Grid */}
        <div>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Browse 3D Simulations by Science Topic
            </h2>
            <a
              href="/library"
              onClick={(e) => handleLinkClick(e, '/library')}
              className="text-xs font-medium text-violet-300 hover:text-white"
            >
              View full library →
            </a>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((topic) => (
              <a
                key={topic.slug}
                href={`/topics/${topic.slug}`}
                onClick={(e) => handleLinkClick(e, `/topics/${topic.slug}`)}
                className="group rounded-2xl border border-white/10 bg-[#0B0B13]/85 p-5 hover:border-violet-400/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white group-hover:text-violet-300">
                    {topic.name}
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 group-hover:text-violet-300" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#A5A6C2] line-clamp-2">
                  {topic.description}
                </p>
              </a>
            ))}
          </div>
        </div>

        {/* Featured Models + Learn Guides */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#0B0B13]/80 p-6">
            <h2 className="text-lg font-semibold text-white">Popular 3D Model Explainers</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SEO_CATALOG.slice(0, 6).map((m) => (
                <a
                  key={m.slug}
                  href={`/model/${m.slug}`}
                  onClick={(e) => handleLinkClick(e, `/model/${m.slug}`)}
                  className="rounded-xl border border-white/10 bg-black/40 p-3.5 hover:border-violet-400/45"
                >
                  <p className="text-xs font-semibold text-white">{m.title}</p>
                  <p className="mt-1 text-[11px] text-zinc-400 line-clamp-1">{m.subtitle}</p>
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#0B0B13]/80 p-6">
            <h2 className="text-lg font-semibold text-white">Study Guides &amp; Explainers</h2>
            <div className="mt-4 space-y-3">
              {LEARN_GUIDES.map((g) => (
                <a
                  key={g.slug}
                  href={`/learn/${g.slug}`}
                  onClick={(e) => handleLinkClick(e, `/learn/${g.slug}`)}
                  className="block rounded-xl border border-white/10 bg-black/40 p-3.5 hover:border-violet-400/45"
                >
                  <p className="text-xs font-semibold text-white">{g.title}</p>
                  <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">{g.description}</p>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* FAQ (Matches FAQPage JSON-LD) */}
        <div className="rounded-3xl border border-white/10 bg-[#0B0B13]/80 p-7 sm:p-9">
          <h2 className="text-2xl font-bold tracking-tight text-white">Frequently Asked Questions</h2>
          <div className="mt-5 divide-y divide-white/10">
            {[
              {
                q: 'What is a 3D model physics explainer?',
                a: 'A 3D model physics explainer is an interactive WebGL simulation where students can rotate, slice, and adjust real-time parameters of physical, anatomical, and engineering systems while viewing governing equations.',
              },
              {
                q: 'How many 3D models are included in Physica360?',
                a: `Physica360 includes ${SEO_CATALOG.length} curated interactive 3D models across physics, biology, chemistry, space, optics, and engineering, plus an AI studio to generate custom models.`,
              },
              {
                q: 'Do I need to install software to run Physica360?',
                a: 'No installation is required. Physica360 runs directly in modern desktop and mobile web browsers using WebGL2.',
              },
              {
                q: 'Can I generate my own 3D science model?',
                a: 'Yes. Open the AI 3D Studio to describe any scientific or engineering concept and synthesize a custom interactive Three.js 3D scene.',
              },
              {
                q: 'What is the difference between Physica360 and Physica 360?',
                a: 'Physica360 and Physica 360 refer to the same interactive 3D science and physics explainer platform.',
              },
            ].map((faq) => (
              <details key={faq.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-white">
                  <span>{faq.q}</span>
                  <ChevronDown className="h-4 w-4 text-zinc-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-[#A5A6C2]">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#050509] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Logo variant="full" size={28} showTagline />
            <span className="hidden sm:inline font-mono text-[11px] tracking-[0.14em] text-zinc-400">
              · {PRESET_SHOWCASE.length} INTERACTIVE SIMULATIONS
            </span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5 text-xs text-[#A5A6C2]">
            <a href="/build-lab" onClick={(e) => handleLinkClick(e, '/build-lab')} className="hover:text-white">
              Build Lab
            </a>
            <a href="/library" onClick={(e) => handleLinkClick(e, '/library')} className="hover:text-white">
              3D Library
            </a>
            <a href="/for-institutes" onClick={(e) => handleLinkClick(e, '/for-institutes')} className="hover:text-white">
              For Institutes
            </a>
            <a href="/pricing" onClick={(e) => handleLinkClick(e, '/pricing')} className="hover:text-white">
              Pricing
            </a>
            <a href="/learn" onClick={(e) => handleLinkClick(e, '/learn')} className="hover:text-white">
              Learn
            </a>
            <a href="/docs" onClick={(e) => handleLinkClick(e, '/docs')} className="hover:text-white">
              Docs
            </a>
            <a href="/topics/mechanics" onClick={(e) => handleLinkClick(e, '/topics/mechanics')} className="hover:text-white">
              Topics
            </a>
            <a href="/create" onClick={(e) => handleLinkClick(e, '/create')} className="hover:text-white">
              AI Studio
            </a>
            <a href="/about" onClick={(e) => handleLinkClick(e, '/about')} className="hover:text-white">
              About
            </a>
            <a href="/support" onClick={(e) => handleLinkClick(e, '/support')} className="hover:text-white">
              Support
            </a>
            <a href="/privacy" onClick={(e) => handleLinkClick(e, '/privacy')} className="hover:text-white">
              Privacy
            </a>
            <a href="/terms" onClick={(e) => handleLinkClick(e, '/terms')} className="hover:text-white">
              Terms
            </a>
          </nav>
        </div>
        <div className="mx-auto mt-6 max-w-7xl border-t border-white/5 px-4 pt-5 sm:px-6 lg:px-8">
          <p className="text-[11px] leading-relaxed text-zinc-500">
            {EDUCATIONAL_DISCLAIMER}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingView;
