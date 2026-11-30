import React, { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Boxes,
  ChevronDown,
  Cog,
  Crown,
  Dna,
  Flame,
  FolderHeart,
  Globe2,
  Layers,
  LogOut,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
  User as UserIcon,
  Wand2,
  Zap,
} from 'lucide-react';
import { PRESET_SHOWCASE } from '../data/presets';
import { toSlug } from '../config/site';
import type { UserProfile } from '../services/authService';
import type { SavedModelRecord, SimulationSpec } from '../types/simulation';
import GooeyNav from './ui/GooeyNav';
import { Logo } from './Logo';
import { MagneticButton, SpotlightTiltCard } from './InteractiveEffects';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  All: Boxes,
  'Biology & Chemistry': Dna,
  'Optics & Energy': Zap,
  Mechanics: Cog,
  Engineering: Layers,
  'Space & Rockets': Rocket,
  'Earth & Nature': Globe2,
};

interface LibraryViewProps {
  onBackHome: () => void;
  onNavigate: (path: string) => void;
  onOpenGenerator: (seedPrompt?: string) => void;
  onLaunchSandbox: (spec: SimulationSpec, initialParams?: Record<string, number>) => void;
  onOpenPricing: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
  currentUser: UserProfile | null;
  savedModels: SavedModelRecord[];
  adminModels?: SimulationSpec[];
  onOpenAdmin?: () => void;
  buildsUsed: number;
  maxFreeBuilds: number;
}

const CATEGORIES = [
  'All',
  'Biology & Chemistry',
  'Optics & Energy',
  'Mechanics',
  'Engineering',
  'Space & Rockets',
  'Earth & Nature',
] as const;

export function LibraryView({
  onBackHome,
  onNavigate,
  onOpenGenerator,
  onLaunchSandbox,
  onOpenPricing,
  onOpenAuth,
  onOpenProfile,
  onSwitchAccount,
  onLogout,
  currentUser,
  savedModels,
  adminModels = [],
  onOpenAdmin,
  buildsUsed,
  maxFreeBuilds,
}: LibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const libScopeRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.lib-hero-stagger', {
        y: 16,
        duration: 0.5,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    },
    { scope: libScopeRef }
  );

  const userIsOwner = Boolean(currentUser?.isOwner);
  const remainingFree = Math.max(0, maxFreeBuilds - buildsUsed);

  const combinedShowcase = useMemo(() => {
    const customItems = adminModels.map((spec) => ({
      spec,
      badge: 'OWNER CUSTOM 3D',
      accent: spec.theme?.accentHex || '#38BDF8',
      thumbnail: spec.thumbnail || '/thumbs/preset-quantum-bloch.jpg',
      keyEquation: spec.equations?.[0]?.formula || 'M_world = T · R · S',
      domainNote: 'Owner Studio Intake',
      gradeLevel: 'Custom 3D',
    }));
    return [...customItems, ...PRESET_SHOWCASE];
  }, [adminModels]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: combinedShowcase.length };
    for (const item of combinedShowcase) {
      counts[item.spec.category] = (counts[item.spec.category] || 0) + 1;
    }
    return counts;
  }, [combinedShowcase]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedShowcase.filter((item) => {
      const catMatch = activeCategory === 'All' || item.spec.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.spec.title.toLowerCase().includes(q) ||
        item.spec.subtitle.toLowerCase().includes(q) ||
        item.spec.category.toLowerCase().includes(q) ||
        (item.keyEquation || '').toLowerCase().includes(q) ||
        (item.domainNote || '').toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory, combinedShowcase]);

  return (
    <div ref={libScopeRef} className="min-h-screen bg-[#06060C] text-[#F5F5F7] relative overflow-x-hidden">
      {/* Lightweight Ambient Radial Glow */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 880px 420px at 50% 0%, rgba(139,92,246,0.2) 0%, rgba(56,189,248,0.08) 45%, transparent 72%)',
        }}
      />

      {/* Top Sticky Multi-Page Header with Centered GooeyNav */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06060C]/90 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand */}
          <div className="flex items-center justify-self-start">
            <button
              type="button"
              onClick={onBackHome}
              className="flex items-center text-left group cursor-pointer"
            >
              <Logo variant="full" size={30} />
            </button>
          </div>

          {/* Dead Center: GooeyNav */}
          <div className="hidden md:flex justify-self-center">
            <GooeyNav
              activeIndex={1}
              size="sm"
              theme="dark"
              color="#7c3aed"
              activeTextColor="#ffffff"
              items={[
                { label: 'Home' },
                { label: `Library (${combinedShowcase.length})` },
                { label: 'For Institutes' },
                { label: 'Docs' },
                { label: 'Pricing' },
                { label: 'AI Lab' },
              ]}
              onChange={(idx) => {
                if (idx === 0) onBackHome();
                else if (idx === 1) window.scrollTo({ top: 0, behavior: 'smooth' });
                else if (idx === 2) onNavigate('/for-institutes');
                else if (idx === 3) onNavigate('/docs');
                else if (idx === 4) onOpenPricing();
                else if (idx === 5) onOpenGenerator();
              }}
            />
          </div>

          {/* Right: Create 3D Model CTA + Admin Panel (Owner) + Google Account Switcher */}
          <div className="flex items-center justify-self-end gap-2.5">
            {userIsOwner && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 transition-all cursor-pointer"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>Admin Panel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenGenerator()}
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-violet-700 hover:bg-violet-600 px-4 py-2 text-xs font-medium text-white shadow-lg shadow-violet-900/35 transition-all cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Create Your Own 3D Model</span>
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
                  <span className="max-w-[110px] truncate text-xs font-medium text-white">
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
                  <ChevronDown className="h-3.5 w-3.5 text-[#8A8A93]" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-white/15 bg-[#0E0E16]/95 p-2 shadow-2xl backdrop-blur-xl z-50">
                    <div className="border-b border-white/10 px-3 py-2.5">
                      <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-[#8A8A93] truncate">{currentUser.email}</p>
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
                        <span>Account & Saved Models ({savedModels.length})</span>
                      </button>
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
                          <span>Upgrade Plan & Credits</span>
                        </button>
                      )}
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

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Breadcrumb & Hero Heading */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col items-start">
            <button
              type="button"
              onClick={onBackHome}
              className="mb-3 inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </button>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-violet-300">
              <Layers className="h-3.5 w-3.5" />
              <span>Interactive 3D Archive · {PRESET_SHOWCASE.length} Verified Models</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Explore Every{' '}
              <span className="font-editorial italic font-normal text-violet-300">
                3D Apparatus & Anatomy
              </span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[#A1A1AA] sm:text-base">
              Real-time Three.js WebGL2 geometry with bloom shaders, cutaway views, live physics
              controls, pinned anatomical/component hotspots, and governing equations.
            </p>
          </div>

          {/* Right Corner Conversion Card */}
          <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-950/50 via-[#0E0E18] to-[#090910] p-4 sm:min-w-[320px]">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
              <Sparkles className="h-4 w-4 text-violet-400" />
              <span>Need a custom 3D model not listed below?</span>
            </div>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Describe any machine, organ, or astrophysics phenomenon in one sentence — Gemini AI
              builds it in seconds.
            </p>
            <MagneticButton
              onClick={() => onOpenGenerator()}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 hover:bg-violet-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Create Your Own 3D Model</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>
        </div>

        {/* Search + Category Filter Bar */}
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0B0B13]/85 p-4 backdrop-blur-md">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A93]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all 34 3D models (e.g., Black Hole, Electromagnet, Eye, Tesla Coil, Maglev, DNA...)"
              className="w-full rounded-xl border border-white/10 bg-[#06060C] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#6B7280] focus:border-violet-500/50 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              const CatIcon = CATEGORY_ICONS[category] || Boxes;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-violet-700 text-white shadow-md shadow-violet-900/40'
                      : 'border border-white/10 bg-white/[0.03] text-[#A1A1AA] hover:border-white/25 hover:text-white'
                  }`}
                >
                  <CatIcon className="h-3.5 w-3.5" />
                  <span>{category}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white/5 text-[#8A8A93]'
                    }`}
                  >
                    {categoryCounts[category] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User's Saved AI Models Strip (if any) */}
        {savedModels.length > 0 && activeCategory === 'All' && !searchQuery.trim() && (
          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderHeart className="h-4 w-4 text-violet-400" />
                <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-violet-200">
                  Your Custom AI Creations ({savedModels.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenGenerator()}
                className="text-xs font-medium text-violet-400 hover:text-violet-300 cursor-pointer"
              >
                + Generate Another Model
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {savedModels.slice(0, 4).map((saved) => (
                <button
                  key={saved.id}
                  type="button"
                  onClick={() => onLaunchSandbox(saved.spec || saved.specData)}
                  className="group flex flex-col justify-between rounded-2xl border border-violet-500/25 bg-violet-950/20 p-4 text-left hover:border-violet-400/50 hover:bg-violet-950/35 transition-all cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-violet-300">
                      <span>AI Generated</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                    </div>
                    <h3 className="mt-2 font-semibold text-sm text-white line-clamp-1">
                      {saved.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#9CA3AF] line-clamp-2">{saved.prompt}</p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] text-violet-300">
                    <span>Open in 3D Studio</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Models Grid */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-[#8A8A93]">
              Showing {filteredPresets.length} of {PRESET_SHOWCASE.length} Interactive 3D Models
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-violet-400 hover:text-violet-300 cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>

          {filteredPresets.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#0B0B13] p-12 text-center">
              <Flame className="mx-auto h-8 w-8 text-violet-400" />
              <h3 className="mt-3 text-xl font-semibold text-white">
                No preset matched "{searchQuery}"
              </h3>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                That’s the superpower of Physica360 — generate a brand-new interactive 3D simulation
                for "{searchQuery}" with AI!
              </p>
              <button
                type="button"
                onClick={() => onOpenGenerator(searchQuery)}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-violet-700 hover:bg-violet-600 px-6 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-900/35 cursor-pointer"
              >
                <Wand2 className="h-4 w-4" />
                <span>Generate "{searchQuery}" in AI 3D Studio</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPresets.map((item, cardIdx) => {
                const defaultParams: Record<string, number> = {};
                item.spec.controls.forEach((c) => {
                  defaultParams[c.key] = c.defaultValue;
                });
                const modelHref = `/model/${toSlug(item.spec.title)}`;
                const handleOpenModel = (e: React.MouseEvent<HTMLAnchorElement>) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onLaunchSandbox(item.spec, defaultParams);
                };
                return (
                  <SpotlightTiltCard
                    key={item.spec.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B13]/90 hover:border-violet-500/45 transition-all"
                  >
                    <div>
                      {/* Thumbnail */}
                      <a
                        href={modelHref}
                        onClick={handleOpenModel}
                        className="relative block h-48 w-full overflow-hidden bg-[#06060C] cursor-pointer"
                      >
                        <img
                          src={item.thumbnail}
                          alt={item.spec.title}
                          loading={cardIdx < 6 ? 'eager' : 'lazy'}
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B13] via-transparent to-transparent opacity-80" />
                        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-violet-200 backdrop-blur-md">
                          {item.spec.category}
                        </span>
                        <span className="absolute right-3 top-3 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] text-emerald-300 backdrop-blur-md">
                          WebGL2 · 60fps
                        </span>
                      </a>

                      {/* Body */}
                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8A8A93]">
                          <span className="truncate">{item.domainNote}</span>
                          <span className="shrink-0 text-violet-300">{item.gradeLevel}</span>
                        </div>
                        <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white group-hover:text-violet-200 transition-colors">
                          <a href={modelHref} onClick={handleOpenModel} className="hover:underline">
                            {item.spec.title}
                          </a>
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA] line-clamp-2">
                          {item.spec.subtitle}
                        </p>

                        {/* Equation pill */}
                        <div className="mt-3 rounded-lg border border-white/10 bg-[#06060C] px-3 py-1.5 font-mono text-[11px] text-sky-300 truncate">
                          {item.keyEquation}
                        </div>

                        {/* Metadata */}
                        <div className="mt-3 flex items-center gap-3 text-[11px] text-[#8A8A93]">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="h-3 w-3 text-violet-400" />
                            {item.spec.hotspots?.length || 0} Hotspots
                          </span>
                          <span>·</span>
                          <span>{item.spec.controls.length} Live Sliders</span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center gap-2 border-t border-white/10 bg-[#08080F] px-5 py-3.5">
                      <a
                        href={modelHref}
                        onClick={handleOpenModel}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] px-3.5 py-2 text-xs font-medium text-white hover:bg-violet-600 transition-colors cursor-pointer"
                      >
                        <span>Open 3D Simulation</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenGenerator(
                            `Create an enhanced interactive 3D version of ${item.spec.title} with custom exploded view`
                          )
                        }
                        title="Remix or build your own version in AI 3D Studio"
                        className="inline-flex items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 p-2 text-violet-300 hover:bg-violet-500/25 hover:text-white transition-colors cursor-pointer"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </SpotlightTiltCard>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Conversion Banner: Always encourage creating a custom 3D model */}
        <section className="mt-14 rounded-3xl border border-violet-500/30 bg-gradient-to-r from-[#120E24] via-[#0B0B14] to-[#0D1322] p-8 sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-violet-200">
                <Sparkles className="h-3 w-3" />
                <span>AI 3D Model Builder · Gemini 4 Hydrogen</span>
              </div>
              <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
                Imagine any 3D model — build it in seconds.
              </h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                Just type a one-liner like &ldquo;Working Stirling Engine&rdquo;, &ldquo;Supernova
                Core Collapse&rdquo;, or &ldquo;COVID-19 Spike Protein&rdquo;. Our AI expands your
                prompt into full procedural Three.js geometry, shaders, sliders, and hotspots.
              </p>
            </div>
            <MagneticButton
              onClick={() => onOpenGenerator()}
              className="shrink-0 inline-flex items-center gap-2.5 rounded-full bg-violet-700 hover:bg-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-900/40 cursor-pointer"
            >
              <Wand2 className="h-4 w-4" />
              <span>Create Your Own 3D Model</span>
              <ArrowUpRight className="h-4 w-4" />
            </MagneticButton>
          </div>
        </section>
      </main>
    </div>
  );
}
