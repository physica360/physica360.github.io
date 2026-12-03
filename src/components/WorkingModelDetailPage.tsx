import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  IndianRupee,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sliders,
  Wrench,
} from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { ViewportCanvas, type ViewportHandle } from './ViewportCanvas';
import { RangeSlider } from './ui/RangeSlider';
import { EDUCATIONAL_DISCLAIMER } from '../config/site';
import type { WorkingModelProject } from '../types/workingModels';
import type { ClippingPlaneState, LayerVisibilityState, ProjectedHotspot, TelemetrySnapshot } from '../types/simulation';
import type { UserProfile } from '../services/authService';

interface WorkingModelDetailPageProps {
  project: WorkingModelProject;
  onNavigate: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
}

export function WorkingModelDetailPage({
  project,
  onNavigate,
  currentUser,
  onOpenAuth,
  onOpenProfile,
}: WorkingModelDetailPageProps) {
  const viewportRef = useRef<ViewportHandle | null>(null);
  const [params, setParams] = useState<Record<string, number>>(() => ({ ...project.spec.initialParams }));
  const [isPlaying, setIsPlaying] = useState(true);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [clipping, setClipping] = useState<ClippingPlaneState>({
    enabled: false,
    axis: 'y',
    position: 0.25,
  });
  const [layers] = useState<LayerVisibilityState>({
    outer: true,
    internal: true,
    field: true,
    labels: true,
  });
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [exhibitionMode, setExhibitionMode] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [openVivaIdx, setOpenVivaIdx] = useState<number | null>(0);

  // Sync params if project changes
  useEffect(() => {
    setParams({ ...project.spec.initialParams });
    setExplodeAmount(0);
    setClipping({ enabled: false, axis: 'y', position: 0.25 });
    setActiveHotspotIdx(null);
  }, [project]);

  // H-key Exhibition / Hide Showcase Menu shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setExhibitionMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const hotspots = project.spec.hotspots || [];
  const activeHotspot = activeHotspotIdx !== null ? hotspots[activeHotspotIdx] : null;

  const focusHotspot = (idx: number | null) => {
    setActiveHotspotIdx(idx);
    if (idx !== null && hotspots[idx] && viewportRef.current) {
      viewportRef.current.focusHotspot(hotspots[idx]);
    } else if (idx === null && viewportRef.current) {
      viewportRef.current.focusHotspot(null);
    }
  };

  const totalPartsCost = useMemo(
    () => project.partsList.reduce((sum, p) => sum + p.estimatedInr, 0),
    [project.partsList]
  );

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F5F5F7]">
      {/* Top Navbar (fades out cleanly in H-key Exhibition Mode) */}
      <div
        className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exhibitionMode ? 'pointer-events-none -translate-y-4 opacity-0 h-0 overflow-hidden' : 'opacity-100'
        }`}
      >
        <SiteNavbar
          currentPath={`/build-lab/${project.slug}`}
          onNavigate={onNavigate}
          currentUser={currentUser}
          onOpenAuth={onOpenAuth}
          onOpenProfile={onOpenProfile}
        />
      </div>

      {/* Interactive 3D Viewport Section */}
      <section
        className={`relative w-full overflow-hidden border-b border-white/10 bg-[#06060C] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exhibitionMode ? 'h-screen' : 'h-[72vh] min-h-[500px]'
        }`}
      >
        <ViewportCanvas
          ref={viewportRef}
          spec={project.spec}
          params={params}
          isPlaying={isPlaying}
          timeScale={1}
          showVectors={false}
          showTrails={false}
          showGrid={true}
          autoRotate={false}
          explodeAmount={explodeAmount}
          clipping={clipping}
          layers={layers}
          onTelemetry={setTelemetry}
          onHotspotsProjected={setProjectedHotspots}
          className="h-full w-full"
        />

        {/* Projected Hotspot Callouts with Leader Arrows (placed outside model silhouette) */}
        {showHotspots && projectedHotspots.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {projectedHotspots.map((pin, pIdx) => {
              const idx = hotspots.findIndex((h) => h.id === pin.id);
              const isSelected = activeHotspotIdx === idx;
              const isLeft = pin.x < (typeof window !== 'undefined' ? window.innerWidth * 0.45 : 520);
              const dx = isLeft ? -74 : 74;
              const dy = pIdx % 2 === 0 ? -42 : 42;
              return (
                <div
                  key={pin.id}
                  style={{
                    transform: `translate(${pin.x}px, ${pin.y}px)`,
                  }}
                  className="absolute left-0 top-0"
                >
                  {/* Tiny anchor dot on the 3D part */}
                  <span
                    className={`absolute -left-1 -top-1 h-2 w-2 rounded-full ring-2 ${
                      isSelected ? 'bg-violet-300 ring-violet-400/60' : 'bg-cyan-300 ring-cyan-400/40'
                    }`}
                  />
                  {/* Diagonal SVG leader line + arrowhead */}
                  <svg
                    className="pointer-events-none absolute overflow-visible"
                    width="2"
                    height="2"
                    style={{ left: 0, top: 0 }}
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2={dx}
                      y2={dy}
                      stroke={isSelected ? '#C4B5FD' : 'rgba(148, 163, 184, 0.7)'}
                      strokeWidth={isSelected ? 1.6 : 1.1}
                    />
                  </svg>
                  <button
                    type="button"
                    onClick={() => focusHotspot(isSelected ? null : idx)}
                    style={{
                      transform: `translate(${dx}px, ${dy}px) translate(${isLeft ? '-100%' : '0%'}, -50%)`,
                    }}
                    className={`pointer-events-auto absolute left-0 top-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-violet-400 bg-violet-600/90 text-white shadow-lg shadow-violet-600/30'
                        : 'border-white/20 bg-black/75 text-zinc-200 hover:border-violet-400'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-violet-200">
                      {String(pin.number).padStart(2, '0')}
                    </span>
                    <span>{pin.label}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Top-Left Back + Title Pill (hides in Exhibition Mode) */}
        <div
          className={`absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            exhibitionMode ? 'pointer-events-none -translate-y-4 opacity-0' : 'opacity-100'
          }`}
        >
          <a
            href="/build-lab"
            onClick={(e) => handleNav(e, '/build-lab')}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-zinc-200 backdrop-blur-md hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Build Lab</span>
          </a>
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer ${
              showHotspots
                ? 'border-white/15 bg-black/70 text-zinc-200 hover:bg-white/10'
                : 'border-white/10 bg-black/50 text-zinc-400 hover:text-white'
            }`}
            title="Toggle Callout Labels"
          >
            {showHotspots ? <Eye className="h-3.5 w-3.5 text-cyan-300" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>Labels</span>
          </button>
          <button
            type="button"
            onClick={() => setExhibitionMode(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-950/75 px-3 py-1.5 text-xs font-medium text-violet-200 backdrop-blur-md hover:bg-violet-900/80 cursor-pointer"
            title="Hide Showcase Menu (H)"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Exhibition Mode (H)</span>
          </button>
        </div>

        {/* Minimal Restore Pill when Exhibition Mode is active */}
        {exhibitionMode && (
          <button
            type="button"
            onClick={() => setExhibitionMode(false)}
            className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 py-2 text-xs font-medium text-zinc-200 backdrop-blur-md hover:bg-black/90 transition-all cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-violet-300" />
            <span>Show Controls (H)</span>
          </button>
        )}

        {/* Active Hotspot Inspection Card */}
        {activeHotspot && (
          <div className="absolute bottom-5 left-4 z-20 w-[min(340px,90vw)] rounded-2xl border border-white/15 bg-[#111116]/95 p-4 backdrop-blur-md shadow-xl">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-violet-300">
              <span>
                PIN {String(activeHotspot.number).padStart(2, '0')} / {String(hotspots.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => focusHotspot(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>
            <h3 className="mt-1 text-sm font-semibold text-white">{activeHotspot.label}</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{activeHotspot.description}</p>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2">
              <button
                type="button"
                onClick={() => focusHotspot(((activeHotspotIdx ?? 0) - 1 + hotspots.length) % hotspots.length)}
                className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                onClick={() => focusHotspot(((activeHotspotIdx ?? 0) + 1) % hotspots.length)}
                className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Mobile Controls Drawer Toggle (< 768px) */}
        <button
          type="button"
          onClick={() => setMobileControlsOpen((v) => !v)}
          className={`md:hidden fixed right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all duration-500 ${
            exhibitionMode ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <Sliders className="h-3.5 w-3.5 text-violet-300" />
          <span>{mobileControlsOpen ? 'Close Controls' : 'Controls'}</span>
        </button>

        {/* Right Sliders + Explode + Cutaway Panel (Desktop visible, Mobile collapsible drawer) */}
        <aside
          className={`absolute right-4 top-16 md:top-4 z-20 w-[min(320px,90vw)] max-h-[calc(100%-5rem)] overflow-y-auto rounded-2xl border border-white/15 bg-[#0D0D13]/92 p-4 backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            exhibitionMode
              ? 'pointer-events-none translate-x-6 opacity-0'
              : mobileControlsOpen
                ? 'translate-x-0 opacity-100'
                : 'hidden md:block opacity-100'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <span className="font-mono text-[11px] uppercase tracking-wider text-violet-300">
              Live Lab Controls
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-zinc-200 hover:bg-white/10 cursor-pointer"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setParams({ ...project.spec.initialParams });
                  setExplodeAmount(0);
                  setClipping({ enabled: false, axis: 'y', position: 0.25 });
                  viewportRef.current?.reset();
                }}
                className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-zinc-200 hover:bg-white/10 cursor-pointer"
                title="Reset"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 space-y-3.5">
            {project.spec.controls.map((c) => (
              <RangeSlider
                key={c.key}
                label={c.label}
                unit={c.unit}
                min={c.min}
                max={c.max}
                step={c.step}
                value={params[c.key] ?? c.defaultValue}
                onChange={(val) => setParams((prev) => ({ ...prev, [c.key]: val }))}
              />
            ))}

            <div className="border-t border-white/10 pt-3 space-y-3">
              <RangeSlider
                label="Exploded View"
                unit="%"
                min={0}
                max={100}
                step={5}
                value={Math.round(explodeAmount * 100)}
                onChange={(val) => setExplodeAmount(val / 100)}
              />

              <button
                type="button"
                onClick={() => setClipping((c) => ({ ...c, enabled: !c.enabled }))}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  clipping.enabled
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Scissors className="h-3.5 w-3.5" />
                <span>{clipping.enabled ? 'Cross-Section Active' : 'Toggle Cross-Section Cut'}</span>
              </button>

              {hotspots.length > 0 && (
                <button
                  type="button"
                  onClick={() => focusHotspot(activeHotspotIdx === null ? 0 : null)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5 text-violet-300" />
                  <span>{activeHotspotIdx === null ? 'Start Guided Tour' : 'Exit Guided Tour'}</span>
                </button>
              )}
            </div>

            {telemetry && (
              <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3 font-mono text-[10px]">
                <div className="rounded-lg bg-white/[0.04] p-2">
                  <span className="text-zinc-500">{telemetry.customLabel || 'Metric'}</span>
                  <span className="block text-xs text-white">
                    {Number(telemetry.customValue ?? 0).toFixed(1)} {telemetry.customUnit || ''}
                  </span>
                </div>
                <div className="rounded-lg bg-white/[0.04] p-2">
                  <span className="text-zinc-500">Power / Energy</span>
                  <span className="block text-xs text-cyan-300">
                    {Number(telemetry.totalEnergy ?? telemetry.kineticEnergy ?? 0).toFixed(1)} J
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>
      </section>

      {/* Four Study & Build Blocks Underneath */}
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <header className="border-b border-white/10 pb-8">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 font-mono text-[11px] text-violet-200">
              {project.topic}
            </span>
            <span className="inline-flex items-center gap-1 text-zinc-400">
              <GraduationCap className="h-3.5 w-3.5 text-violet-300" /> {project.classBand}
            </span>
            <span className="inline-flex items-center gap-1 text-zinc-400">
              <IndianRupee className="h-3.5 w-3.5 text-emerald-300" /> {project.costRangeLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-zinc-400">
              <Clock className="h-3.5 w-3.5 text-cyan-300" /> {project.buildTimeLabel}
            </span>
            <span className="text-zinc-400">· {project.difficulty}</span>
          </div>
          <h1 className="mt-4 font-['Outfit'] text-3xl font-bold text-white sm:text-4xl">
            {project.title}
          </h1>
          <p className="mt-2 text-base text-zinc-400">{project.subtitle}</p>
        </header>

        {/* Block 1: How It Works (Plain Physics) */}
        <section className="mt-10 rounded-2xl border border-white/10 bg-[#0E0E14] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-violet-300" />
            <h2 className="font-['Outfit'] text-2xl font-bold text-white">
              1. How It Works (Plain Physics)
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">{project.howItWorks.overview}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {project.howItWorks.physicsSteps.map((step, i) => (
              <div key={step.title} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <span className="font-mono text-[10px] text-violet-300">STEP {i + 1}</span>
                <h3 className="mt-1 text-sm font-semibold text-white">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{step.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
            <strong>Educational &amp; Safety Note:</strong> {project.howItWorks.safetyNote} {EDUCATIONAL_DISCLAIMER}
          </div>
        </section>

        {/* Block 2: Parts List (Indian ₹ Prices) + Troubleshooting */}
        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0E0E14] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <IndianRupee className="h-5 w-5 text-emerald-300" />
              <h2 className="font-['Outfit'] text-2xl font-bold text-white">
                2. Parts List (Indian ₹ Prices)
              </h2>
            </div>
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-200">
              Total Est. ₹{totalPartsCost.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.03] text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Component</th>
                  <th className="px-4 py-3">Spec</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3 text-right">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {project.partsList.map((part) => (
                  <tr key={part.name}>
                    <td className="px-4 py-3 font-medium text-white">{part.name}</td>
                    <td className="px-4 py-3 text-zinc-400">{part.spec}</td>
                    <td className="px-4 py-3 text-zinc-300">{part.quantity}</td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-300">
                      ₹{part.estimatedInr}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-7 flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle className="h-4 w-4 text-amber-300" />
            Why Nothing Is Working — Common Troubleshooting
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {project.troubleshooting.map((t) => (
              <div key={t.symptom} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs">
                <p className="font-semibold text-rose-300">Symptom: {t.symptom}</p>
                <p className="mt-1 text-zinc-400">Cause: {t.cause}</p>
                <p className="mt-1 text-emerald-300">Fix: {t.fix}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Block 3: Build Steps */}
        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0E0E14] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-5 w-5 text-cyan-300" />
            <h2 className="font-['Outfit'] text-2xl font-bold text-white">3. Build Steps</h2>
          </div>
          <ol className="mt-5 space-y-4">
            {project.buildSteps.map((s) => (
              <li
                key={s.stepNumber}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-bold text-cyan-300">
                    {String(s.stepNumber).padStart(2, '0')}
                  </span>
                  <h3 className="text-sm font-semibold text-white">{s.title}</h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{s.instruction}</p>
                {s.tip && (
                  <p className="mt-1.5 text-[11px] text-violet-300">Tip: {s.tip}</p>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* Block 4: Teacher Viva Questions */}
        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0E0E14] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-violet-300" />
            <h2 className="font-['Outfit'] text-2xl font-bold text-white">
              4. Teacher Viva Questions &amp; Answers
            </h2>
          </div>
          <div className="mt-5 space-y-3">
            {project.vivaQuestions.map((v, idx) => {
              const isOpen = openVivaIdx === idx;
              return (
                <div key={v.question} className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenVivaIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
                  >
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                        {v.conceptTag}
                      </span>
                      <p className="mt-0.5 text-sm font-medium text-white">{v.question}</p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                        isOpen ? 'rotate-180 text-violet-300' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/10 px-4 py-3 text-xs leading-relaxed text-zinc-300">
                      {v.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
