import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  FlaskConical,
  Gauge,
  GraduationCap,
  IndianRupee,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { SpotlightTiltCard } from './InteractiveEffects';
import { AnimatedTabs } from './ui/AnimatedTabs';
import { WORKING_MODELS } from '../data/workingModels';
import { EDUCATIONAL_DISCLAIMER } from '../config/site';
import type {
  WorkingModelBuildTimeTier,
  WorkingModelClassLevel,
  WorkingModelCostTier,
  WorkingModelDifficulty,
  WorkingModelProject,
  WorkingModelTopic,
} from '../types/workingModels';
import type { UserProfile } from '../services/authService';

interface BuildLabPageProps {
  onNavigate: (path: string) => void;
  extraModels?: WorkingModelProject[];
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

const TOPIC_ACCENTS: Record<WorkingModelTopic, string> = {
  Energy: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
  Chemistry: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  Robotics: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
  Mechanics: 'border-violet-400/35 bg-violet-500/15 text-violet-200',
};

export function BuildLabPage({
  onNavigate,
  extraModels,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: BuildLabPageProps) {
  const [topic, setTopic] = useState<'All' | WorkingModelTopic>('All');
  const [classLevel, setClassLevel] = useState<'All' | WorkingModelClassLevel>('All');
  const [costTier, setCostTier] = useState<'All' | WorkingModelCostTier>('All');
  const [buildTime, setBuildTime] = useState<'All' | WorkingModelBuildTimeTier>('All');
  const [difficulty, setDifficulty] = useState<'All' | WorkingModelDifficulty>('All');

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const allModels = useMemo(
    () => [...WORKING_MODELS, ...(extraModels || [])],
    [extraModels]
  );

  const filteredModels = useMemo(() => {
    return allModels.filter((m) => {
      if (topic !== 'All' && m.topic !== topic) return false;
      if (classLevel !== 'All' && m.classLevel !== classLevel && !m.classBand.includes(classLevel.replace('Class ', ''))) {
        return false;
      }
      if (costTier !== 'All' && m.costTier !== costTier) return false;
      if (buildTime !== 'All' && m.buildTimeTier !== buildTime) return false;
      if (difficulty !== 'All' && m.difficulty !== difficulty) return false;
      return true;
    });
  }, [allModels, topic, classLevel, costTier, buildTime, difficulty]);

  const hasActiveFilter =
    topic !== 'All' ||
    classLevel !== 'All' ||
    costTier !== 'All' ||
    buildTime !== 'All' ||
    difficulty !== 'All';

  const resetFilters = () => {
    setTopic('All');
    setClassLevel('All');
    setCostTier('All');
    setBuildTime('All');
    setDifficulty('All');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      <SiteNavbar
        currentPath="/build-lab"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenProfile={onOpenProfile}
      />

      <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#12101E] via-[#0B0B12] to-[#081018] p-7 sm:p-11">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 680px 320px at 85% 15%, rgba(139,92,246,0.18), transparent 70%)',
            }}
          />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-violet-200">
                <FlaskConical className="h-3.5 w-3.5 text-violet-300" />
                Student Build Lab · Class 8–12 Science Exhibitions
              </span>
              <h1 className="mt-4 font-['Outfit'] text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Student Working Models with{' '}
                <span className="font-['Instrument_Serif'] font-normal italic text-violet-300">
                  Interactive 3D Blueprints
                </span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                Every science exhibition project pairs an interactive WebGL2 3D simulation (with
                live sliders, cutaway view, and H-key Exhibition Mode) with plain-physics notes,
                Indian ₹ parts lists, assembly steps, and teacher viva questions.
              </p>
            </div>
            <a
              href="/library"
              onClick={(e) => handleNav(e, '/library')}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10 transition-all"
            >
              <Layers className="h-4 w-4 text-cyan-300" />
              <span>Explore 34+ Concept Library</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* 5-Dimension Filters */}
        <section className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-[#0E0E14] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AnimatedTabs
              items={[
                { value: 'All', label: 'All Topics' },
                { value: 'Energy', label: 'Energy' },
                { value: 'Chemistry', label: 'Chemistry' },
                { value: 'Robotics', label: 'Robotics' },
                { value: 'Mechanics', label: 'Mechanics' },
              ]}
              value={topic}
              onChange={(val) => setTopic(val as 'All' | WorkingModelTopic)}
              layoutId="build-lab-topic-tabs"
            />
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Filters
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Class Level
              </span>
              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value as 'All' | WorkingModelClassLevel)}
                className="w-full rounded-xl border border-white/10 bg-[#14141C] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="All">All Classes (8–12)</option>
                <option value="Class 8">Class 8</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Budget (₹ INR)
              </span>
              <select
                value={costTier}
                onChange={(e) => setCostTier(e.target.value as 'All' | WorkingModelCostTier)}
                className="w-full rounded-xl border border-white/10 bg-[#14141C] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="All">Any Budget</option>
                <option value="under-500">Under ₹500</option>
                <option value="500-1000">₹500 – ₹1,000</option>
                <option value="1000-2000">₹1,000 – ₹2,000</option>
                <option value="above-2000">Above ₹2,000</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Build Time
              </span>
              <select
                value={buildTime}
                onChange={(e) => setBuildTime(e.target.value as 'All' | WorkingModelBuildTimeTier)}
                className="w-full rounded-xl border border-white/10 bg-[#14141C] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="All">Any Duration</option>
                <option value="quick">Quick (1–2 hrs)</option>
                <option value="half-day">Half-Day (3–5 hrs)</option>
                <option value="weekend">Weekend Project</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Difficulty
              </span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'All' | WorkingModelDifficulty)}
                className="w-full rounded-xl border border-white/10 bg-[#14141C] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="All">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
          </div>
        </section>

        {/* Project Cards Grid */}
        <section className="mt-8">
          {filteredModels.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0E0E14] p-12 text-center">
              <p className="text-sm text-zinc-400">
                No working models match the current filter combination.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
              >
                Show All Working Models
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredModels.map((project) => (
                <SpotlightTiltCard
                  key={project.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0E0E15] hover:border-violet-500/45 transition-all"
                >
                  <div>
                    {project.thumbnail && (
                      <a
                        href={`/build-lab/${project.slug}`}
                        onClick={(e) => handleNav(e, `/build-lab/${project.slug}`)}
                        className="relative block h-44 w-full overflow-hidden bg-[#06060C]"
                      >
                        <img
                          src={project.thumbnail}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0E15] via-transparent to-transparent opacity-85" />
                        <span
                          className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider backdrop-blur-md ${
                            TOPIC_ACCENTS[project.topic]
                          }`}
                        >
                          {project.topic}
                        </span>
                        <span className="absolute right-3 top-3 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] text-emerald-300 backdrop-blur-md">
                          WebGL2 · 60fps
                        </span>
                      </a>
                    )}
                    <div className="p-6">
                      {!project.thumbnail && (
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                              TOPIC_ACCENTS[project.topic]
                            }`}
                          >
                            {project.topic}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400">
                            {project.spec.controls.length} Sliders · {project.spec.hotspots?.length || 0} Pins
                          </span>
                        </div>
                      )}

                    <h2 className={`${project.thumbnail ? 'mt-0' : 'mt-4'} font-['Outfit'] text-xl font-semibold text-white group-hover:text-violet-200 transition-colors`}>
                      <a
                        href={`/build-lab/${project.slug}`}
                        onClick={(e) => handleNav(e, `/build-lab/${project.slug}`)}
                        className="hover:underline"
                      >
                        {project.title}
                      </a>
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400 line-clamp-3">
                      {project.summary}
                    </p>

                    {/* 4 Key Facts */}
                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                        <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                          <GraduationCap className="h-3 w-3 text-violet-300" />
                          Class
                        </span>
                        <span className="mt-0.5 block text-xs font-semibold text-white">
                          {project.classBand}
                        </span>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                        <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                          <IndianRupee className="h-3 w-3 text-emerald-300" />
                          Est. Cost
                        </span>
                        <span className="mt-0.5 block text-xs font-semibold text-white">
                          {project.costRangeLabel}
                        </span>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                        <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                          <Clock className="h-3 w-3 text-cyan-300" />
                          Build Time
                        </span>
                        <span className="mt-0.5 block text-xs font-semibold text-white">
                          {project.buildTimeLabel}
                        </span>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                        <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                          <Gauge className="h-3 w-3 text-amber-300" />
                          Difficulty
                        </span>
                        <span className="mt-0.5 block text-xs font-semibold text-white">
                          {project.difficulty}
                        </span>
                      </div>
                    </div>
                  </div>
                  </div>

                  <div className="border-t border-white/10 px-6 py-4">
                    <a
                      href={`/build-lab/${project.slug}`}
                      onClick={(e) => handleNav(e, `/build-lab/${project.slug}`)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/[0.08] px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-600 transition-colors"
                    >
                      <span>Open 3D Model & Build Guide</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </SpotlightTiltCard>
              ))}
            </div>
          )}
        </section>

        <p className="mt-12 border-t border-white/10 pt-6 text-[11px] leading-relaxed text-zinc-500">
          {EDUCATIONAL_DISCLAIMER}
        </p>
      </main>
    </div>
  );
}
