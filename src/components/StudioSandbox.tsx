import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  Gauge,
  HelpCircle,
  Layers,
  Loader2,
  PanelLeft,
  PanelLeftClose,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { PRESET_SHOWCASE } from '../data/presets';
import { buildReadableThreeJsCode } from '../engine/customSceneSolver';
import { useAuth } from '../contexts/AuthContext';
import { PhysicaLoader } from './PhysicaLoader';
import type {
  CameraPresetId,
  ClippingPlaneState,
  HotspotSpec,
  LayerVisibilityState,
  ProjectedHotspot,
  SimulationSpec,
  TelemetrySnapshot,
} from '../types/simulation';
import { ViewportCanvas, type ViewportHandle } from './ViewportCanvas';

interface StudioSandboxProps {
  spec: SimulationSpec;
  params: Record<string, number>;
  isPlaying: boolean;
  timeScale: number;
  showVectors: boolean;
  showTrails: boolean;
  showGrid: boolean;
  autoRotate: boolean;
  hudCollapsed: boolean;
  isGenerating: boolean;
  telemetry: TelemetrySnapshot | null;
  viewportRef: React.RefObject<ViewportHandle | null>;
  onExitSandbox: () => void;
  onParamChange: (key: string, value: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onTimeScaleChange: (scale: number) => void;
  onToggleVectors: () => void;
  onToggleTrails: () => void;
  onToggleGrid: () => void;
  onToggleAutoRotate: () => void;
  onToggleHudCollapsed: () => void;
  onSelectPreset: (spec: SimulationSpec) => void;
  onGeneratePrompt: (prompt: string) => Promise<void>;
  onTelemetry: (snap: TelemetrySnapshot) => void;
  onOpenAuth: () => void;
  onOpenPricing: (reason?: 'limit_reached' | 'upgrade') => void;
  onOpenGenerator?: () => void;
  adminModels?: SimulationSpec[];
}

type DockTab = 'controls' | 'dissect' | 'theory';

export function StudioSandbox({
  spec,
  params,
  isPlaying,
  timeScale,
  showVectors,
  showTrails,
  showGrid,
  autoRotate,
  hudCollapsed,
  isGenerating,
  telemetry,
  viewportRef,
  onExitSandbox,
  onParamChange,
  onTogglePlay,
  onReset,
  onTimeScaleChange,
  onToggleVectors,
  onToggleTrails,
  onToggleGrid,
  onToggleAutoRotate,
  onToggleHudCollapsed,
  onSelectPreset,
  onGeneratePrompt,
  onTelemetry,
  onOpenAuth,
  onOpenPricing,
  onOpenGenerator,
  adminModels = [],
}: StudioSandboxProps) {
  const { user, savedModels, buildsUsed, maxFreeBuilds, isPro, isOwner } = useAuth();
  const [promptInput, setPromptInput] = useState('');
  const [dockTab, setDockTab] = useState<DockTab>('controls');
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [librarySidebarOpen, setLibrarySidebarOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [sidebarCategory, setSidebarCategory] = useState('All');
  const [hoveredPreview, setHoveredPreview] = useState<{
    title: string;
    subtitle: string;
    category: string;
    thumbnail: string;
    keyEquation: string;
    top: number;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [stageProgress, setStageProgress] = useState(0);
  const [canvasReady, setCanvasReady] = useState(false);

  const sidebarCatalog = useMemo(() => {
    const custom = adminModels.map((m) => ({
      spec: m,
      thumbnail: m.thumbnail || '/thumbs/preset-quantum-bloch.jpg',
      keyEquation: m.equations?.[0]?.formula || 'M_world = T · R · S',
    }));
    return [...custom, ...PRESET_SHOWCASE];
  }, [adminModels]);

  const filteredSidebarItems = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return sidebarCatalog.filter((item) => {
      if (sidebarCategory !== 'All' && item.spec.category !== sidebarCategory) return false;
      if (!q) return true;
      return (
        item.spec.title.toLowerCase().includes(q) ||
        item.spec.subtitle.toLowerCase().includes(q) ||
        item.spec.category.toLowerCase().includes(q)
      );
    });
  }, [sidebarCatalog, sidebarSearch, sidebarCategory]);

  // Staged asynchronous 3D asset warmup: prevents browser main-thread spikes when entering a 3D model
  useEffect(() => {
    setStageProgress(12);
    setCanvasReady(false);
    const t1 = window.setTimeout(() => setStageProgress(42), 320);
    const t2 = window.setTimeout(() => {
      setStageProgress(74);
      setCanvasReady(true);
    }, 850);
    const t3 = window.setTimeout(() => setStageProgress(100), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [spec.id]);

  // Student-first dissection & inspection states
  const [exhibitionMode, setExhibitionMode] = useState(false);
  const [explodeAmount, setExplodeAmount] = useState(0);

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
  const [clipping, setClipping] = useState<ClippingPlaneState>({
    enabled: false,
    axis: 'x',
    position: 0,
  });
  const [layers, setLayers] = useState<LayerVisibilityState>({
    outer: true,
    internal: true,
    field: true,
    labels: true,
  });
  const [performanceMode, setPerformanceMode] = useState(false);

  // Guided Tour & Hotspot Pins
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(null);

  // Active Recall Quiz Mode
  const [quizActive, setQuizActive] = useState(false);
  const [quizTargetIdx, setQuizTargetIdx] = useState(0);
  const [quizSelectedId, setQuizSelectedId] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });

  const hotspots: HotspotSpec[] = spec.hotspots ?? [];
  const activeHotspot =
    activeHotspotIdx !== null && hotspots[activeHotspotIdx]
      ? hotspots[activeHotspotIdx]
      : null;

  // Reset dissection & tour when switching specimens
  useEffect(() => {
    setExplodeAmount(0);
    setClipping({ enabled: false, axis: 'x', position: 0 });
    setLayers({ outer: true, internal: true, field: true, labels: true });
    setActiveHotspotIdx(null);
    setQuizActive(false);
    setQuizSelectedId(null);
    setProjectedHotspots([]);
  }, [spec.id]);

  const readableCode = useMemo(() => buildReadableThreeJsCode(spec), [spec]);

  async function handlePromptSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (!cleaned || isGenerating) return;
    await onGeneratePrompt(cleaned);
    setPromptInput('');
  }

  function handleSelectHotspot(index: number | null) {
    setQuizActive(false);
    setActiveHotspotIdx(index);
    if (index === null || !hotspots[index]) {
      viewportRef.current?.focusHotspot(null);
    } else {
      viewportRef.current?.focusHotspot(hotspots[index]);
    }
  }

  function handleStepTour(delta: number) {
    if (hotspots.length === 0) return;
    const nextIdx =
      activeHotspotIdx === null
        ? 0
        : (activeHotspotIdx + delta + hotspots.length) % hotspots.length;
    handleSelectHotspot(nextIdx);
  }

  function startQuizMode() {
    if (hotspots.length < 2) return;
    const nextState = !quizActive;
    setQuizActive(nextState);
    setActiveHotspotIdx(null);
    setQuizSelectedId(null);
    if (nextState) {
      const idx = Math.floor(Math.random() * hotspots.length);
      setQuizTargetIdx(idx);
      viewportRef.current?.focusHotspot(hotspots[idx]);
    } else {
      viewportRef.current?.focusHotspot(null);
    }
  }

  function answerQuiz(chosenId: string) {
    if (quizSelectedId !== null) return;
    const target = hotspots[quizTargetIdx];
    if (!target) return;
    setQuizSelectedId(chosenId);
    setQuizScore((prev) => ({
      correct: prev.correct + (chosenId === target.id ? 1 : 0),
      total: prev.total + 1,
    }));
  }

  function nextQuizQuestion() {
    if (hotspots.length < 2) return;
    let nextIdx = Math.floor(Math.random() * hotspots.length);
    if (nextIdx === quizTargetIdx) {
      nextIdx = (quizTargetIdx + 1) % hotspots.length;
    }
    setQuizTargetIdx(nextIdx);
    setQuizSelectedId(null);
    viewportRef.current?.focusHotspot(hotspots[nextIdx]);
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(readableCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard blocked in sandboxed iframe
    }
  }

  function handleCaptureSnapshot() {
    const dataUrl = viewportRef.current?.captureSnapshot?.();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `physica360-${spec.id}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  const [isExportingGlb, setIsExportingGlb] = useState(false);

  async function handleExportGLB() {
    if (!isPro) {
      onOpenPricing('upgrade');
      return;
    }
    if (isExportingGlb) return;
    setIsExportingGlb(true);
    try {
      const blob = await viewportRef.current?.exportGLB?.();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `physica360-${spec.id}.glb`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn('GLB export error:', err);
    } finally {
      setIsExportingGlb(false);
    }
  }

  // Procedural Web Audio Synthesizer for Heartbeat & Neural Pulses
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const soundTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    if (!soundEnabled || !isPlaying) {
      if (soundTimerRef.current) window.clearTimeout(soundTimerRef.current);
      return;
    }

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      function scheduleAudioPulse() {
        if (!soundEnabled || !isPlaying) return;

        if (spec.archetype === 'human_heart') {
          const bpm = params.heartRate ?? 72;
          const intervalMs = (60 / bpm) * 1000;

          // S1 (Lub)
          const now = ctx.currentTime;
          const osc1 = ctx.createOscillator();
          const gain1 = ctx.createGain();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(68, now);
          osc1.frequency.exponentialRampToValueAtTime(32, now + 0.12);
          gain1.gain.setValueAtTime(0.24, now);
          gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc1.connect(gain1);
          gain1.connect(ctx.destination);
          osc1.start(now);
          osc1.stop(now + 0.12);

          // S2 (Dub)
          const s2Time = now + 0.14;
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(84, s2Time);
          osc2.frequency.exponentialRampToValueAtTime(38, s2Time + 0.09);
          gain2.gain.setValueAtTime(0.18, s2Time);
          gain2.gain.exponentialRampToValueAtTime(0.001, s2Time + 0.09);
          osc2.connect(gain2);
          gain2.connect(ctx.destination);
          osc2.start(s2Time);
          osc2.stop(s2Time + 0.09);

          soundTimerRef.current = window.setTimeout(scheduleAudioPulse, intervalMs);
        } else if (spec.archetype === 'human_brain') {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(240, now);
          gain.gain.setValueAtTime(0.03, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.22);
          soundTimerRef.current = window.setTimeout(scheduleAudioPulse, 550);
        }
      }

      scheduleAudioPulse();
    } catch {}

    return () => {
      if (soundTimerRef.current) window.clearTimeout(soundTimerRef.current);
    };
  }, [soundEnabled, isPlaying, spec.archetype, params.heartRate]);

  const remainingBuilds = Math.max(0, maxFreeBuilds - buildsUsed);
  const quizTarget = hotspots[quizTargetIdx];

  const quizOptions = useMemo(() => {
    if (!quizTarget) return [];
    const others = hotspots.filter((h) => h.id !== quizTarget.id);
    const chosen = [quizTarget, ...others.slice(0, 3)];
    // Deterministic ordering by pin number so options don't jump or reveal the answer by position
    return chosen.sort((a, b) => a.number - b.number);
  }, [hotspots, quizTarget]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0A0A0B] text-[#F5F5F7] select-none">
      {/* FULL-VIEWPORT 3D WEBGL CANVAS (Mounted after initial lightweight UI yield) */}
      {canvasReady && (
        <ViewportCanvas
          ref={viewportRef}
          spec={spec}
          params={params}
          isPlaying={isPlaying}
          timeScale={timeScale}
          showVectors={showVectors}
          showTrails={showTrails}
          showGrid={showGrid}
          autoRotate={autoRotate}
          explodeAmount={explodeAmount}
          clipping={clipping}
          layers={layers}
          performanceMode={performanceMode}
          onTelemetry={onTelemetry}
          onHotspotsProjected={setProjectedHotspots}
          className="h-full w-full"
        />
      )}

      {/* Staged 3D Optimization Loading Overlay */}
      {stageProgress < 100 && (
        <div className="absolute inset-0 z-40">
          <PhysicaLoader
            fullScreen={false}
            title={spec.title}
            progress={stageProgress}
            subtitle={
              stageProgress < 40
                ? 'Loading procedural 3D meshes & cutaway hulls...'
                : stageProgress < 75
                  ? 'Compiling PBR shaders & optical textures...'
                  : 'Calibrating physics solver & camera rig...'
            }
            onSkip={() => {
              setCanvasReady(true);
              setStageProgress(100);
            }}
          />
        </div>
      )}

      {/* PROJECTED 3D HOTSPOT CALLOUTS WITH LEADER ARROWS */}
      {layers.labels && projectedHotspots.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {projectedHotspots.map((pin, pIdx) => {
            if (!pin.visible) return null;
            const hsIndex = hotspots.findIndex((h) => h.id === pin.id);
            const isSelected = activeHotspotIdx === hsIndex;
            const isQuizPin = quizActive && quizTarget?.id === pin.id;
            if (quizActive && !isQuizPin) return null;
            const isLeft = pin.x < (typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640);
            const dx = isLeft ? -68 : 68;
            const dy = pIdx % 2 === 0 ? -38 : 38;

            return (
              <div
                key={pin.id}
                style={{
                  transform: `translate(${pin.x}px, ${pin.y}px)`,
                }}
                className="absolute left-0 top-0"
              >
                <span
                  className={`absolute -left-1 -top-1 h-2 w-2 rounded-full ring-2 ${
                    isSelected || isQuizPin
                      ? 'bg-white ring-violet-400/70'
                      : 'bg-cyan-300 ring-cyan-400/40'
                  }`}
                />
                <svg className="pointer-events-none absolute overflow-visible" width="2" height="2">
                  <line
                    x1="0"
                    y1="0"
                    x2={dx}
                    y2={dy}
                    stroke={isSelected || isQuizPin ? '#FFFFFF' : 'rgba(148, 163, 184, 0.7)'}
                    strokeWidth={isSelected || isQuizPin ? 1.6 : 1.1}
                  />
                </svg>
                <button
                  type="button"
                  onClick={() => !quizActive && handleSelectHotspot(isSelected ? null : hsIndex)}
                  style={{
                    transform: `translate(${dx}px, ${dy}px) translate(${isLeft ? '-100%' : '0%'}, -50%)`,
                  }}
                  className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap border px-2 py-1 font-mono text-[10px] tracking-wider transition-colors cursor-pointer ${
                    isSelected || isQuizPin
                      ? 'border-white bg-[#F5F5F7] text-[#0A0A0B] font-semibold'
                      : 'border-white/25 bg-[#111113]/90 text-[#F5F5F7] hover:border-white'
                  }`}
                >
                  <span className="tabular-nums">
                    {isQuizPin ? '?' : String(pin.number).padStart(2, '0')}
                  </span>
                  {!quizActive && <span className="hidden sm:inline">{pin.label}</span>}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Minimal Restore Pill when H-key Exhibition Mode is active */}
      {exhibitionMode && (
        <button
          type="button"
          onClick={() => setExhibitionMode(false)}
          className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/80 px-4 py-2 text-xs font-medium text-zinc-200 backdrop-blur-md hover:bg-black/95 transition-all cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-violet-300" />
          <span>Show Controls (H)</span>
        </button>
      )}

      {/* TOP ARCHITECTURAL STUDIO BAR */}
      <header
        className={`pointer-events-none fixed top-0 inset-x-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0A0A0B]/95 px-4 py-2.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          exhibitionMode ? '-translate-y-4 opacity-0' : 'opacity-100'
        }`}
      >
        {/* Left: Return + Active Model Title */}
        <div className="pointer-events-auto flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExitSandbox}
            className="flex h-8 items-center gap-1.5 border border-white/10 bg-[#111113] px-2.5 text-xs text-[#D4D4D8] hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Index</span>
          </button>

          <div className="hidden sm:flex h-8 items-center gap-2 border border-white/10 bg-[#111113]/70 px-3 text-xs font-medium text-[#F5F5F7]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8A8A93] hidden md:inline">
              {spec.category}
            </span>
            <span className="truncate max-w-[160px] lg:max-w-[220px]">{spec.title}</span>
          </div>
        </div>

        {/* Center: Compact AI Prompt Bar */}
        <form
          onSubmit={handlePromptSubmit}
          className="pointer-events-auto hidden md:flex flex-1 max-w-md items-center border border-white/12 bg-[#111113] focus-within:border-white/35 transition-colors"
        >
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Synthesize a 3D model (e.g. Human heart, Saturn, Carbon atom)…"
            className="w-full bg-transparent px-3 py-1.5 text-xs text-[#F5F5F7] placeholder:text-[#6E6E77] focus:outline-none"
          />
          <span className={`shrink-0 px-2 font-mono text-[10px] tabular-nums ${isOwner ? 'text-amber-300 font-semibold' : 'text-[#8A8A93]'}`}>
            {isOwner ? 'OWNER ∞' : isPro ? 'PRO' : `${remainingBuilds}/${maxFreeBuilds}`}
          </span>
          <button
            type="submit"
            disabled={isGenerating || !promptInput.trim()}
            className="flex h-8 shrink-0 items-center gap-1.5 bg-[#F5F5F7] px-3 text-xs font-medium text-[#0A0A0B] hover:bg-white disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Build</span>
          </button>
        </form>

        {/* Right: Guided Tour, Quiz, Lite Mode, Auth/Pricing */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {onOpenGenerator && (
            <button
              type="button"
              onClick={onOpenGenerator}
              className="flex h-8 items-center gap-1.5 border border-violet-500/30 bg-violet-950/40 px-2.5 text-xs text-violet-300 hover:text-white hover:bg-violet-900/50 transition-colors cursor-pointer"
              title="Open Dedicated 3D Model Generation Studio"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              <span className="hidden sm:inline">AI 3D Studio</span>
            </button>
          )}
          {hotspots.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => handleSelectHotspot(activeHotspotIdx === null ? 0 : null)}
                className={`flex h-8 items-center gap-1.5 border px-2.5 text-xs transition-colors cursor-pointer ${
                  activeHotspotIdx !== null
                    ? 'border-white bg-[#F5F5F7] text-[#0A0A0B] font-medium'
                    : 'border-white/10 bg-[#111113] text-[#D4D4D8] hover:border-white/25'
                }`}
                title="Step-by-step Guided Tour"
              >
                <Compass className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Tour</span>
              </button>

              {hotspots.length >= 2 && (
                <button
                  type="button"
                  onClick={startQuizMode}
                  className={`flex h-8 items-center gap-1.5 border px-2.5 text-xs transition-colors cursor-pointer ${
                    quizActive
                      ? 'border-white bg-[#F5F5F7] text-[#0A0A0B] font-medium'
                      : 'border-white/10 bg-[#111113] text-[#D4D4D8] hover:border-white/25'
                  }`}
                  title="Active Recall Quiz Mode"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Quiz Me</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setExhibitionMode(true)}
            className="flex h-8 items-center gap-1.5 border border-violet-500/30 bg-violet-950/40 px-2.5 text-xs text-violet-200 hover:text-white hover:border-violet-400 transition-colors cursor-pointer"
            title="Hide Showcase Menu (H)"
          >
            <EyeOff className="h-3.5 w-3.5 text-violet-300" />
            <span className="hidden lg:inline">Hide (H)</span>
          </button>

          <button
            type="button"
            onClick={handleCaptureSnapshot}
            className="flex h-8 items-center gap-1.5 border border-white/10 bg-[#111113] px-2.5 text-xs text-[#D4D4D8] hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            title="Export High-Resolution 3D Snapshot (PNG)"
          >
            <Camera className="h-3.5 w-3.5 text-blue-400" />
            <span className="hidden sm:inline">Snapshot</span>
          </button>

          <button
            type="button"
            onClick={handleExportGLB}
            disabled={isExportingGlb}
            className="flex h-8 items-center gap-1.5 border border-white/10 bg-[#111113] px-2.5 text-xs text-[#D4D4D8] hover:text-white hover:border-white/25 transition-colors cursor-pointer disabled:opacity-50"
            title="Export Binary 3D Model (.GLB) for Blender / Unity / 3D Print"
          >
            {isExportingGlb ? (
              <Loader2 className="h-3.5 w-3.5 text-purple-400 animate-spin" />
            ) : (
              <Box className="h-3.5 w-3.5 text-purple-400" />
            )}
            <span className="hidden sm:inline">3D GLB</span>
          </button>

          {(spec.archetype === 'human_heart' || spec.archetype === 'human_brain') && (
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className={`flex h-8 items-center gap-1.5 border px-2.5 text-xs transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-300'
                  : 'border-white/10 bg-[#111113] text-[#8A8A93] hover:text-white hover:border-white/25'
              }`}
              title={soundEnabled ? 'Mute Procedural Audio' : 'Listen to Synchronized Audio Soundscape'}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Audio On' : 'Audio'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setPerformanceMode((p) => !p)}
            className={`flex h-8 items-center gap-1.5 border px-2.5 font-mono text-[11px] transition-colors cursor-pointer ${
              performanceMode
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 bg-[#111113] text-[#8A8A93] hover:text-white hover:border-white/25'
            }`}
            title="Toggle Lite / Performance Mode (60 FPS on budget hardware)"
          >
            <Zap className="h-3 w-3" />
            <span className="hidden sm:inline">{performanceMode ? 'LITE' : 'HD'}</span>
          </button>

          {!isPro && (
            <button
              type="button"
              onClick={() => onOpenPricing('upgrade')}
              className="hidden sm:flex h-8 items-center border border-white/15 bg-[#111113] px-2.5 font-mono text-[10px] uppercase tracking-wider text-[#F5F5F7] hover:border-white/40 transition-colors cursor-pointer"
            >
              Upgrade
            </button>
          )}

          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex h-8 items-center border border-white/10 bg-[#111113] px-2.5 text-xs text-[#D4D4D8] hover:text-white cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* TOGGLEABLE ANTIGRAVITY-STYLE LIBRARY & AI HISTORY SIDEBAR (ISOLATED FROM 3D CANVAS) */}
      {!librarySidebarOpen && (
        <button
          type="button"
          onClick={() => setLibrarySidebarOpen(true)}
          onWheel={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto fixed left-0 top-1/2 -translate-y-1/2 z-40 flex items-center gap-1.5 rounded-r-xl border border-l-0 border-white/15 bg-[#0D0E14]/95 px-2.5 py-3 text-[11px] font-mono text-zinc-300 shadow-xl backdrop-blur-md hover:border-violet-400/50 hover:text-white transition-all cursor-pointer"
          title="Open 3D Models & AI History Sidebar"
        >
          <PanelLeft className="h-3.5 w-3.5 text-violet-400" />
          <span className="[writing-mode:vertical-rl] rotate-180 tracking-wider uppercase text-[10px]">
            All Models
          </span>
        </button>
      )}

      {librarySidebarOpen && (
        <aside
          className="pointer-events-auto fixed left-0 top-[53px] bottom-0 z-40 flex w-72 sm:w-80 flex-col border-r border-white/12 bg-[#09090F]/95 backdrop-blur-xl shadow-2xl select-none"
          onMouseLeave={() => setHoveredPreview(null)}
          onWheel={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3.5 py-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300">
                PHYSICA360 EXPLORER
              </p>
              <p className="text-xs font-semibold text-white">
                {sidebarCatalog.length} Models · {savedModels.length} AI History
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLibrarySidebarOpen(false);
                setHoveredPreview(null);
              }}
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Close Library Sidebar"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="shrink-0 border-b border-white/10 p-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search models or AI history..."
                className="w-full rounded-lg border border-white/12 bg-black/50 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-violet-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {[
                'All',
                'Biology & Chemistry',
                'Mechanics',
                'Engineering',
                'Space & Rockets',
                'Optics & Energy',
                'Earth & Nature',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSidebarCategory(cat)}
                  className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                    sidebarCategory === cat
                      ? 'bg-violet-600 text-white'
                      : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat === 'All' ? 'All' : cat.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 space-y-1">
            {savedModels.length > 0 && (
              <div className="mb-2 pb-2 border-b border-white/10 space-y-1">
                <p className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-300">
                  Recent AI Chats / Builds ({savedModels.length})
                </p>
                {savedModels
                  .filter((m) => {
                    const q = sidebarSearch.trim().toLowerCase();
                    if (!q) return true;
                    const t = (m.specData?.title || m.title || m.prompt || '').toLowerCase();
                    return t.includes(q);
                  })
                  .map((item) => {
                    const targetSpec = item.specData || (item as unknown as SimulationSpec);
                    const isActive = targetSpec && spec.id === targetSpec.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={(e) => {
                          if (!targetSpec) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredPreview({
                            title: targetSpec.title || item.prompt,
                            subtitle: targetSpec.subtitle || item.prompt,
                            category: targetSpec.category || 'AI Generated',
                            thumbnail: targetSpec.thumbnail || '/og-default.jpg',
                            keyEquation: targetSpec.equations?.[0]?.formula || 'AI Synthesized 3D',
                            top: rect.top,
                          });
                        }}
                        onClick={() => {
                          if (targetSpec) {
                            onSelectPreset(targetSpec);
                            setHoveredPreview(null);
                          }
                        }}
                        className={`group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-all cursor-pointer ${
                          isActive
                            ? 'bg-violet-600 text-white shadow-md'
                            : 'text-zinc-200 hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">
                            {targetSpec?.title || item.prompt}
                          </p>
                          <p className="truncate font-mono text-[10px] text-violet-300/80">
                            AI Build
                          </p>
                        </div>
                        <Sparkles className="h-3 w-3 shrink-0 text-violet-300" />
                      </button>
                    );
                  })}
              </div>
            )}

            <p className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
              All 3D Models ({filteredSidebarItems.length})
            </p>
            {filteredSidebarItems.map((item) => {
              const isActive = spec.id === item.spec.id;
              return (
                <button
                  key={item.spec.id}
                  type="button"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoveredPreview({
                      title: item.spec.title,
                      subtitle: item.spec.subtitle,
                      category: item.spec.category,
                      thumbnail: item.thumbnail,
                      keyEquation: item.keyEquation,
                      top: rect.top,
                    });
                  }}
                  onClick={() => {
                    onSelectPreset(item.spec);
                    setHoveredPreview(null);
                  }}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#06060C] shadow-md'
                      : 'text-zinc-200 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{item.spec.title}</p>
                    <p
                      className={`truncate font-mono text-[10px] ${
                        isActive ? 'text-zinc-600' : 'text-zinc-500 group-hover:text-zinc-400'
                      }`}
                    >
                      {item.spec.category}
                    </p>
                  </div>
                  <ChevronRight
                    className={`h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      isActive ? 'text-black' : 'text-zinc-600 group-hover:text-violet-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {librarySidebarOpen && hoveredPreview && (
        <div
          className="pointer-events-none fixed left-[296px] sm:left-[328px] z-50 hidden md:block w-64 rounded-2xl border border-white/20 bg-[#0B0B13]/95 p-2.5 shadow-2xl backdrop-blur-xl"
          style={{
            top: `${Math.min(
              typeof window !== 'undefined' ? window.innerHeight - 255 : 500,
              Math.max(62, hoveredPreview.top - 20)
            )}px`,
          }}
        >
          <div className="relative h-36 w-full overflow-hidden rounded-xl border border-white/10 bg-black">
            <img
              src={hoveredPreview.thumbnail}
              alt={hoveredPreview.title}
              className="h-full w-full object-cover"
            />
            <span className="absolute left-2 top-2 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-violet-200 backdrop-blur-sm">
              {hoveredPreview.category}
            </span>
          </div>
          <div className="mt-2.5 px-1">
            <p className="text-xs font-semibold text-white line-clamp-1">{hoveredPreview.title}</p>
            <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-2">{hoveredPreview.subtitle}</p>
            <p className="mt-1.5 truncate font-mono text-[10px] text-sky-300">
              {hoveredPreview.keyEquation}
            </p>
          </div>
        </div>
      )}

      {/* GUIDED TOUR EXPLANATION BAR (Top-Left below header, unobtrusive) */}
      {activeHotspot && !quizActive && (
        <div className="fixed top-16 left-4 z-20 w-[min(340px,90vw)] border border-white/15 bg-[#111113] p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A8A93]">
              PIN {String(activeHotspot.number).padStart(2, '0')} /{' '}
              {String(hotspots.length).padStart(2, '0')} · {activeHotspot.role}
            </span>
            <button
              type="button"
              onClick={() => handleSelectHotspot(null)}
              className="font-mono text-[10px] text-[#8A8A93] hover:text-white cursor-pointer"
            >
              ESC
            </button>
          </div>
          <h3 className="mt-1.5 text-base font-medium text-[#F5F5F7]">
            {activeHotspot.label}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
            {activeHotspot.description}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5">
            <button
              type="button"
              onClick={() => handleStepTour(-1)}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#D4D4D8] hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => handleStepTour(1)}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#F5F5F7] hover:text-white cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE RECALL QUIZ CARD */}
      {quizActive && quizTarget && (
        <div className="fixed top-16 left-4 z-20 w-[min(360px,92vw)] border border-white/15 bg-[#111113] p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A8A93]">
              ACTIVE RECALL QUIZ · SCORE {quizScore.correct}/{quizScore.total}
            </span>
            <button
              type="button"
              onClick={startQuizMode}
              className="font-mono text-[10px] text-[#8A8A93] hover:text-white cursor-pointer"
            >
              EXIT
            </button>
          </div>
          <p className="mt-2 text-sm font-medium text-[#F5F5F7]">
            Identify the highlighted structure marked <span className="font-mono">[?]</span>
          </p>
          <p className="mt-1 text-xs text-[#8A8A93]">
            Hint: {quizTarget.role}
          </p>
          <div className="mt-3 space-y-1.5">
            {quizOptions.map((opt) => {
              const isChosen = quizSelectedId === opt.id;
              const isCorrect = opt.id === quizTarget.id;
              let style = 'border-white/10 bg-[#0A0A0B] text-[#D4D4D8] hover:border-white/30';
              if (quizSelectedId !== null) {
                if (isCorrect) {
                  style = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200';
                } else if (isChosen) {
                  style = 'border-rose-400/60 bg-rose-500/15 text-rose-200';
                }
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={quizSelectedId !== null}
                  onClick={() => answerQuiz(opt.id)}
                  className={`flex w-full items-center justify-between border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${style}`}
                >
                  <span>{opt.label}</span>
                  {quizSelectedId !== null && isCorrect && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
          {quizSelectedId !== null && (
            <div className="mt-3 border-t border-white/[0.08] pt-3">
              <p className="text-xs leading-relaxed text-[#A1A1AA]">
                {quizTarget.description}
              </p>
              <button
                type="button"
                onClick={nextQuizQuestion}
                className="mt-2.5 w-full bg-[#F5F5F7] py-1.5 text-xs font-medium text-[#0A0A0B] hover:bg-white cursor-pointer"
              >
                Next Component →
              </button>
            </div>
          )}
        </div>
      )}

      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK (Zero side-panel occlusion) */}
      <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 w-[min(940px,95vw)] flex flex-col items-center">
        {/* Collapse / Expand Zen Mode Tab */}
        <button
          type="button"
          onClick={onToggleHudCollapsed}
          className="mb-1.5 inline-flex items-center gap-1.5 border border-white/12 bg-[#111113] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8A93] hover:text-white hover:border-white/25 transition-colors cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              Show Instrument Dock (H)
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              Hide Dock (H)
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full border border-white/12 bg-[#111113] shadow-2xl">
            {/* Top Strip: Mode Tabs + Transport + Telemetry Readout */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-2">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'controls', label: 'Controls', icon: Sliders },
                    { id: 'dissect', label: 'Dissect & Slice', icon: Scissors },
                    { id: 'theory', label: 'Theory & Code', icon: BookOpen },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = dockTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDockTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F5F5F7] text-[#0A0A0B] font-medium'
                          : 'text-[#8A8A93] hover:text-white hover:bg-white/[0.05]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Transport + Camera Presets */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="flex h-7 w-7 items-center justify-center border border-white/12 bg-[#0A0A0B] text-[#F5F5F7] hover:border-white/35 cursor-pointer"
                  aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="flex h-7 w-7 items-center justify-center border border-white/12 bg-[#0A0A0B] text-[#D4D4D8] hover:text-white hover:border-white/35 cursor-pointer"
                  aria-label="Reset simulation"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onTimeScaleChange(timeScale < 0.5 ? 1.0 : 0.25)}
                  className={`h-7 border px-2 font-mono text-[10px] tracking-wider cursor-pointer ${
                    timeScale < 0.5
                      ? 'border-white bg-[#F5F5F7] text-[#0A0A0B] font-semibold'
                      : 'border-white/12 bg-[#0A0A0B] text-[#8A8A93] hover:text-white'
                  }`}
                >
                  {timeScale < 0.5 ? '0.25×' : '1.0×'}
                </button>

                <div className="hidden sm:flex items-center border border-white/10 bg-[#0A0A0B]">
                  {(['perspective', 'side', 'top', 'micro'] as CameraPresetId[]).map((cam) => (
                    <button
                      key={cam}
                      type="button"
                      onClick={() => viewportRef.current?.setCameraPreset(cam)}
                      className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#8A8A93] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                    >
                      {cam === 'perspective' ? '3/4' : cam}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Monospace Telemetry */}
              {telemetry && (
                <div className="hidden lg:flex items-center gap-4 font-mono text-[11px] tabular-nums text-[#D4D4D8]">
                  <span>
                    <span className="text-[#8A8A93] mr-1">OUT</span>
                    {Number(telemetry.kineticEnergy ?? telemetry.kineticEnergyJoules ?? 0).toFixed(1)} {telemetry.kineticUnit || 'J'}
                  </span>
                  <span>
                    <span className="text-[#8A8A93] mr-1">VEL</span>
                    {Number(telemetry.velocity ?? 0).toFixed(1)} {telemetry.velocityUnit || 'm/s'}
                  </span>
                  <span>
                    <span className="text-[#8A8A93] mr-1">F/P</span>
                    {Number(telemetry.forceMagnitude ?? 0).toFixed(1)} {telemetry.forceUnit || 'N'}
                  </span>
                </div>
              )}
            </div>

            {/* Dock Body by Active Tab */}
            <div className="p-3.5">
              {dockTab === 'controls' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {spec.controls.map((ctrl) => {
                    const val = params[ctrl.key] ?? ctrl.defaultValue;
                    return (
                      <div key={ctrl.key} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#A1A1AA]">{ctrl.label}</span>
                          <span className="font-mono text-[#F5F5F7] tabular-nums">
                            {val.toFixed(ctrl.step < 0.1 ? 2 : ctrl.step < 1 ? 1 : 0)}{' '}
                            <span className="text-[#8A8A93]">{ctrl.unit}</span>
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.step}
                          value={val}
                          onChange={(e) => onParamChange(ctrl.key, Number(e.target.value))}
                          className="kinetix-slider"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {dockTab === 'dissect' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* 1. Exploded View */}
                  <div className="space-y-2 border-b md:border-b-0 md:border-r border-white/[0.08] pb-3 md:pb-0 md:pr-4">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-[#8A8A93]">
                        <Layers className="h-3.5 w-3.5" />
                        Exploded View
                      </span>
                      <span className="font-mono text-[#F5F5F7] tabular-nums">
                        {Math.round(explodeAmount * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={explodeAmount}
                      onChange={(e) => setExplodeAmount(Number(e.target.value))}
                      className="kinetix-slider"
                    />
                    <p className="text-[11px] text-[#8A8A93]">
                      Translates sub-assemblies radially outward to inspect internal structures.
                    </p>
                  </div>

                  {/* 2. Dynamic Cross-Section Clipping Plane */}
                  <div className="space-y-2 border-b md:border-b-0 md:border-r border-white/[0.08] pb-3 md:pb-0 md:pr-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#8A8A93]">
                        <Scissors className="h-3.5 w-3.5" />
                        Cross-Section Slice
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setClipping((c) => ({ ...c, enabled: !c.enabled }))
                          }
                          className={`px-2 py-0.5 font-mono text-[10px] border cursor-pointer ${
                            clipping.enabled
                              ? 'border-white bg-[#F5F5F7] text-[#0A0A0B] font-semibold'
                              : 'border-white/12 text-[#8A8A93]'
                          }`}
                        >
                          {clipping.enabled ? 'ON' : 'OFF'}
                        </button>
                        {(['x', 'y', 'z'] as const).map((ax) => (
                          <button
                            key={ax}
                            type="button"
                            onClick={() =>
                              setClipping((c) => ({ ...c, enabled: true, axis: ax }))
                            }
                            className={`px-1.5 py-0.5 font-mono text-[10px] uppercase border cursor-pointer ${
                              clipping.enabled && clipping.axis === ax
                                ? 'border-white/50 bg-white/15 text-white'
                                : 'border-white/10 text-[#8A8A93]'
                            }`}
                          >
                            {ax}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-0.95}
                      max={0.95}
                      step={0.02}
                      value={clipping.position}
                      onChange={(e) =>
                        setClipping((c) => ({
                          ...c,
                          enabled: true,
                          position: Number(e.target.value),
                        }))
                      }
                      className="kinetix-slider"
                    />
                    <p className="text-[11px] text-[#8A8A93]">
                      Live WebGL clipping plane along {clipping.axis.toUpperCase()}-axis.
                    </p>
                  </div>

                  {/* 3. System & Layer Visibility */}
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#8A8A93]">
                      <Gauge className="h-3.5 w-3.5" />
                      Layer & Field Toggles
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-1.5 text-[11px]">
                      {[
                        {
                          label: 'Outer Shell',
                          active: layers.outer,
                          onClick: () => setLayers((l) => ({ ...l, outer: !l.outer })),
                        },
                        {
                          label: 'Internal Core',
                          active: layers.internal,
                          onClick: () => setLayers((l) => ({ ...l, internal: !l.internal })),
                        },
                        {
                          label: 'Force / Flow',
                          active: showVectors,
                          onClick: onToggleVectors,
                        },
                        {
                          label: '3D Pins',
                          active: layers.labels,
                          onClick: () => setLayers((l) => ({ ...l, labels: !l.labels })),
                        },
                        {
                          label: 'Trails',
                          active: showTrails,
                          onClick: onToggleTrails,
                        },
                        {
                          label: 'Floor Grid',
                          active: showGrid,
                          onClick: onToggleGrid,
                        },
                        {
                          label: 'Auto-Orbit',
                          active: autoRotate,
                          onClick: onToggleAutoRotate,
                        },
                      ].map((t) => (
                        <button
                          key={t.label}
                          type="button"
                          onClick={t.onClick}
                          className={`flex items-center justify-between border px-2 py-1 transition-colors cursor-pointer ${
                            t.active
                              ? 'border-white/30 bg-white/[0.08] text-[#F5F5F7]'
                              : 'border-white/10 bg-[#0A0A0B] text-[#6E6E77]'
                          }`}
                        >
                          <span>{t.label}</span>
                          {t.active ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {dockTab === 'theory' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 max-h-48 overflow-y-auto">
                  <div className="md:col-span-6 space-y-2.5">
                    <p className="text-xs leading-relaxed text-[#D4D4D8]">
                      {spec.explanation}
                    </p>
                    {spec.funFact && (
                      <p className="border-l-2 border-white/25 pl-2.5 text-[11px] text-[#A1A1AA]">
                        {spec.funFact}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {spec.equations.map((eq) => (
                        <div
                          key={eq.label}
                          className="border border-white/10 bg-[#0A0A0B] px-2.5 py-1.5"
                        >
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8A8A93]">
                            {eq.label}
                          </div>
                          <div className="font-mono text-xs text-[#F5F5F7] mt-0.5">
                            {eq.formula}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-6 flex flex-col border border-white/10 bg-[#0A0A0B]">
                    <div className="flex items-center justify-between border-b border-white/[0.08] px-2.5 py-1.5">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#8A8A93]">
                        <Code2 className="h-3 w-3" />
                        Three.js Scene Code
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-[#D4D4D8] hover:text-white cursor-pointer"
                      >
                        {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="p-2.5 font-mono text-[10px] leading-relaxed text-[#A1A1AA] overflow-auto max-h-36">
                      {readableCode}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
