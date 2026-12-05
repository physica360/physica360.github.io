import React, { useRef, useState } from 'react';
import {
  Boxes,
  Check,
  Code2,
  Crown,
  Image as ImageIcon,
  Megaphone,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { SimulationCategory, SimulationSpec } from '../types/simulation';
import type {
  WorkingModelClassLevel,
  WorkingModelProject,
  WorkingModelTopic,
} from '../types/workingModels';
import { Logo } from './Logo';

export interface OfferBanner {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaAction: 'pricing' | 'generator' | 'library';
  accentColor: string;
  highlightTag: string;
  active: boolean;
}

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  ownerEmail: string;
  adminModels: SimulationSpec[];
  offers: OfferBanner[];
  onPublishModel: (model: SimulationSpec) => Promise<void>;
  onDeleteModel: (id: string) => Promise<void>;
  onLaunchModel: (model: SimulationSpec) => void;
  onSaveOffer: (offer: OfferBanner) => Promise<void>;
  onDeleteOffer: (id: string) => Promise<void>;
  adminWorkingModels?: WorkingModelProject[];
  onPublishWorkingModel?: (wm: WorkingModelProject) => Promise<void>;
  onDeleteWorkingModel?: (id: string) => Promise<void>;
  onAnalyzeWorkingModel?: (payload: {
    title: string;
    topic: WorkingModelTopic;
    classLevel: WorkingModelClassLevel;
    notes: string;
    generatedCode: string;
  }) => Promise<Record<string, any>>;
  onOpenWorkingModel?: (slug: string) => void;
}

const SAMPLE_THREE_CODE = `const group = new THREE.Group();
group.position.set(0, 2.6, 0);
root.add(group);
const shellMat = utils.createMaterial({ color: '#38bdf8', metalness: 0.72, roughness: 0.22, clearcoat: 0.8 });
const coreMat = utils.createMaterial({ color: '#a855f7', emissive: '#7c3aed', emissiveIntensity: 0.55, roughness: 0.2 });
const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 20, 64), shellMat);
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 18, 56), shellMat);
ring2.rotation.x = Math.PI / 3;
const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 2), coreMat);
group.add(ring1, ring2, core);
function update(dt, elapsed, params) {
  const s = params.driveSpeed ?? 1.0;
  ring1.rotation.y += dt * 0.9 * s;
  ring2.rotation.x += dt * 1.2 * s;
  core.rotation.y -= dt * 0.6 * s;
}`;

export function AdminPanel({
  isOpen,
  onClose,
  ownerEmail,
  adminModels,
  offers,
  onPublishModel,
  onDeleteModel,
  onLaunchModel,
  onSaveOffer,
  onDeleteOffer,
  adminWorkingModels = [],
  onPublishWorkingModel,
  onDeleteWorkingModel,
  onAnalyzeWorkingModel,
  onOpenWorkingModel,
}: AdminPanelProps) {
  const [tab, setTab] = useState<'models' | 'build-lab' | 'offers'>('models');

  // Build Lab Intake + AI State
  const [wmTitle, setWmTitle] = useState('');
  const [wmSubtitle, setWmSubtitle] = useState('');
  const [wmTopic, setWmTopic] = useState<WorkingModelTopic>('Mechanics');
  const [wmClassLevel, setWmClassLevel] = useState<WorkingModelClassLevel>('Class 10');
  const [wmNotes, setWmNotes] = useState('');
  const [wmCode, setWmCode] = useState('');
  const [wmThumb, setWmThumb] = useState('');
  const [wmAnalysis, setWmAnalysis] = useState<Record<string, any> | null>(null);
  const [wmAnalyzing, setWmAnalyzing] = useState(false);
  const [wmSaving, setWmSaving] = useState(false);
  const [wmError, setWmError] = useState<string | null>(null);
  const wmThumbRef = useRef<HTMLInputElement | null>(null);

  const handleWmThumbFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setWmError('Please upload a valid image (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 640;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const c2d = canvas.getContext('2d');
        if (c2d) {
          c2d.drawImage(img, 0, 0, canvas.width, canvas.height);
          setWmThumb(canvas.toDataURL('image/jpeg', 0.82));
          setWmError(null);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeBuildLab = async () => {
    if (!wmCode.trim()) {
      setWmError('Paste Three.js 3D model code first so Build Lab AI can analyze it.');
      return;
    }
    if (!onAnalyzeWorkingModel) return;
    setWmAnalyzing(true);
    setWmError(null);
    try {
      const a = await onAnalyzeWorkingModel({
        title: wmTitle.trim(),
        topic: wmTopic,
        classLevel: wmClassLevel,
        notes: wmNotes.trim(),
        generatedCode: wmCode.trim(),
      });
      setWmAnalysis(a);
      if (a.title && !wmTitle.trim()) setWmTitle(String(a.title));
      if (a.subtitle) setWmSubtitle(String(a.subtitle));
      if (a.topic) setWmTopic(a.topic as WorkingModelTopic);
      if (a.classLevel) setWmClassLevel(a.classLevel as WorkingModelClassLevel);
    } catch (err) {
      setWmError(err instanceof Error ? err.message : 'Build Lab AI analysis failed.');
    } finally {
      setWmAnalyzing(false);
    }
  };

  const handlePublishBuildLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onPublishWorkingModel) return;
    if (!wmTitle.trim()) {
      setWmError('Model title is required.');
      return;
    }
    if (!wmCode.trim() || wmCode.trim().length < 30) {
      setWmError('Paste valid Three.js 3D model code.');
      return;
    }
    setWmSaving(true);
    setWmError(null);
    try {
      const a = wmAnalysis || (onAnalyzeWorkingModel
        ? await onAnalyzeWorkingModel({
            title: wmTitle.trim(),
            topic: wmTopic,
            classLevel: wmClassLevel,
            notes: wmNotes.trim(),
            generatedCode: wmCode.trim(),
          })
        : {});
      const slug = wmTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `wm-${Date.now()}`;
      const id = `wm-admin-${slug}-${Date.now().toString(36)}`;
      const costInr = Number(a.estimatedCostInr || 650);
      const wmProject: WorkingModelProject = {
        id,
        slug,
        title: wmTitle.trim(),
        subtitle: wmSubtitle.trim() || String(a.subtitle || `Interactive ${wmTopic} Model`),
        topic: wmTopic,
        classLevel: wmClassLevel,
        classBand: String(a.classBand || 'Class 8–12'),
        estimatedCostInr: costInr,
        costRangeLabel: String(a.costRangeLabel || `₹${costInr}`),
        costTier: (a.costTier || (costInr < 500 ? 'under-500' : costInr <= 1000 ? '500-1000' : '1000-2000')) as WorkingModelProject['costTier'],
        buildTimeMinutes: Number(a.buildTimeMinutes || 120),
        buildTimeLabel: String(a.buildTimeLabel || '2 hrs'),
        buildTimeTier: (a.buildTimeTier || 'quick') as WorkingModelProject['buildTimeTier'],
        difficulty: (a.difficulty || 'Intermediate') as WorkingModelProject['difficulty'],
        thumbnail: wmThumb || undefined,
        summary: String(a.summary || wmNotes.trim() || `Hands-on ${wmTopic} working model.`),
        spec: {
          id,
          title: wmTitle.trim(),
          subtitle: wmSubtitle.trim() || String(a.subtitle || ''),
          category: wmTopic === 'Chemistry' ? 'Biology & Chemistry' : wmTopic === 'Energy' ? 'Optics & Energy' : wmTopic === 'Robotics' ? 'Engineering' : 'Mechanics',
          archetype: 'custom_procedural',
          explanation: String(a.explanation || a.summary || ''),
          funFact: String(a.funFact || ''),
          equations: Array.isArray(a.equations) ? a.equations : [],
          controls: Array.isArray(a.controls) && a.controls.length > 0
            ? a.controls
            : [{ key: 'driveSpeed', label: 'Drive Speed', unit: '×', min: 0.2, max: 3, step: 0.1, defaultValue: 1 }],
          hotspots: Array.isArray(a.hotspots) ? a.hotspots : [],
          cameraDistance: 8.2,
          cameraHeight: 3.4,
          theme: { accentHex: '#38BDF8', secondaryHex: '#A855F7', backgroundHex: '#06060C', showGrid: true, showStars: false },
          initialParams: { driveSpeed: 1, oscAmp: 1 },
          generatedCode: wmCode.trim(),
        },
        howItWorks: a.howItWorks || {
          overview: String(a.summary || ''),
          physicsSteps: [],
          safetyNote: 'Verify wiring before powering on.',
        },
        partsList: Array.isArray(a.partsList) ? a.partsList : [],
        troubleshooting: Array.isArray(a.troubleshooting) ? a.troubleshooting : [],
        buildSteps: Array.isArray(a.buildSteps) ? a.buildSteps : [],
        vivaQuestions: Array.isArray(a.vivaQuestions) ? a.vivaQuestions : [],
      };
      await onPublishWorkingModel(wmProject);
      setWmTitle('');
      setWmSubtitle('');
      setWmNotes('');
      setWmCode('');
      setWmThumb('');
      setWmAnalysis(null);
    } catch (err) {
      setWmError(err instanceof Error ? err.message : 'Failed to publish to Build Lab.');
    } finally {
      setWmSaving(false);
    }
  };

  // Model Intake & Edit State
  const [editingModelId, setEditingModelId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<SimulationCategory>('Engineering');
  const [explanation, setExplanation] = useState('');
  const [accentHex, setAccentHex] = useState('#38BDF8');
  const [cameraDistance, setCameraDistance] = useState(11);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isDraggingThumb, setIsDraggingThumb] = useState(false);
  const [builderCode, setBuilderCode] = useState('');
  const [modelError, setModelError] = useState<string | null>(null);
  const [savingModel, setSavingModel] = useState(false);
  const thumbFileInputRef = useRef<HTMLInputElement | null>(null);

  const resetModelForm = () => {
    setEditingModelId(null);
    setTitle('');
    setSubtitle('');
    setCategory('Engineering');
    setExplanation('');
    setAccentHex('#38BDF8');
    setCameraDistance(11);
    setThumbnailUrl('');
    setBuilderCode('');
    setModelError(null);
  };

  const startEditModel = (m: SimulationSpec) => {
    setEditingModelId(m.id);
    setTitle(m.title);
    setSubtitle(m.subtitle || '');
    setCategory(m.category || 'Engineering');
    setExplanation(m.explanation || '');
    setAccentHex(m.theme?.accentHex || '#38BDF8');
    setCameraDistance(m.cameraDistance || 11);
    setThumbnailUrl(m.thumbnail || '');
    setBuilderCode(m.generatedCode || '');
    setModelError(null);
  };

  const processThumbnailFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setModelError('Please drop a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = canvas.toDataURL('image/jpeg', 0.76);
          if (dataUrl.length > 450_000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.56);
          }
          if (dataUrl.length > 720_000) {
            setModelError('Thumbnail is still too large after compression. Please choose a smaller image.');
            return;
          }
          setThumbnailUrl(dataUrl);
        } else if (typeof reader.result === 'string') {
          if (reader.result.length > 720_000) {
            setModelError('Image exceeds 720 KB limit. Please use a smaller thumbnail.');
            return;
          }
          setThumbnailUrl(reader.result);
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  // Offer Form State
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerBadge, setOfferBadge] = useState('PRO LAUNCH OFFER • 50% OFF');
  const [offerTitle, setOfferTitle] = useState('');
  const [offerSubtitle, setOfferSubtitle] = useState('');
  const [offerCtaText, setOfferCtaText] = useState('Claim Offer');
  const [offerCtaAction, setOfferCtaAction] = useState<'pricing' | 'generator' | 'library'>('pricing');
  const [offerAccent, setOfferAccent] = useState('#38BDF8');
  const [offerTag, setOfferTag] = useState('50% OFF');
  const [savingOffer, setSavingOffer] = useState(false);

  if (!isOpen) return null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setModelError(null);
    const cleanTitle = title.trim();
    const cleanCode = builderCode.trim();
    if (!cleanTitle) {
      setModelError('Please enter a 3D model title.');
      return;
    }
    if (cleanCode.length < 30) {
      setModelError('Please paste valid Three.js builder code.');
      return;
    }
    try {
      new Function('THREE', 'root', 'params', 'utils', `${cleanCode}\nreturn typeof update === "function" ? update : null;`);
    } catch (err: any) {
      setModelError(`Three.js Syntax Error: ${err?.message || 'Invalid JS syntax'}`);
      return;
    }

    setSavingModel(true);
    try {
      const slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const existing = editingModelId ? adminModels.find((m) => m.id === editingModelId) : null;
      const spec: SimulationSpec = {
        id: editingModelId || `admin-${slug}-${Date.now().toString(36)}`,
        title: cleanTitle,
        subtitle: subtitle.trim() || 'Owner-curated procedural Three.js interactive 3D exhibit',
        category,
        archetype: 'custom_procedural',
        explanation:
          explanation.trim() ||
          `Interactive procedural 3D model of ${cleanTitle}, added directly via Physica360 Owner Studio.`,
        funFact: existing?.funFact || 'Published directly to the live Physica360 Library via Owner Code Intake.',
        equations: existing?.equations || [
          {
            label: 'Procedural Geometry Transform',
            formula: 'M_world = T(p) · R(θ, φ) · S(k)',
            description: 'Real-time 3D transformation matrix driving mesh kinematics at 60 FPS.',
          },
        ],
        controls: existing?.controls || [
          { key: 'driveSpeed', label: 'Animation Speed', unit: 'x', min: 0, max: 3, step: 0.1, defaultValue: 1.0 },
          { key: 'oscAmp', label: 'Motion Amplitude', unit: 'x', min: 0, max: 2, step: 0.1, defaultValue: 1.0 },
        ],
        hotspots: existing?.hotspots || [
          {
            id: 'core-focus',
            number: 1,
            label: cleanTitle,
            role: 'Primary 3D Assembly',
            description: subtitle.trim() || 'Interactive procedural 3D model added by platform owner.',
            position: [0, 2.6, 0],
            cameraPos: [0, 4.2, cameraDistance * 0.85],
            lookAt: [0, 2.4, 0],
          },
        ],
        cameraDistance,
        cameraHeight: 4.2,
        theme: {
          accentHex,
          secondaryHex: '#A855F7',
          backgroundHex: '#06060C',
          showGrid: true,
          showStars: true,
        },
        initialParams: existing?.initialParams || { driveSpeed: 1.0, oscAmp: 1.0 },
        generatedCode: cleanCode,
        thumbnail: thumbnailUrl.trim() || undefined,
        isAiGenerated: false,
      };
      await onPublishModel(spec);
      resetModelForm();
    } catch (err: any) {
      setModelError(err?.message || 'Failed to publish model');
    } finally {
      setSavingModel(false);
    }
  };

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitle.trim()) return;
    setSavingOffer(true);
    try {
      await onSaveOffer({
        id: editingOfferId || `offer-${Date.now().toString(36)}`,
        badge: offerBadge.trim() || 'SPECIAL OFFER',
        title: offerTitle.trim(),
        subtitle: offerSubtitle.trim(),
        ctaText: offerCtaText.trim() || 'Claim Offer',
        ctaAction: offerCtaAction,
        accentColor: offerAccent,
        highlightTag: offerTag.trim() || 'PRO',
        active: true,
      });
      setEditingOfferId(null);
      setOfferTitle('');
      setOfferSubtitle('');
    } finally {
      setSavingOffer(false);
    }
  };

  const startEditOffer = (o: OfferBanner) => {
    setEditingOfferId(o.id);
    setOfferBadge(o.badge);
    setOfferTitle(o.title);
    setOfferSubtitle(o.subtitle);
    setOfferCtaText(o.ctaText);
    setOfferCtaAction(o.ctaAction);
    setOfferAccent(o.accentColor);
    setOfferTag(o.highlightTag);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0B0C14] text-white shadow-2xl">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/40 px-5 py-4">
          <div className="flex items-center gap-3">
            <Logo variant="icon" size={32} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-white">Physica360 Owner Studio</h2>
                <span className="rounded-full bg-amber-500/20 border border-amber-400/35 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  ∞ OWNER
                </span>
              </div>
              <p className="text-xs text-zinc-400">{ownerEmail} — Direct 3D Model Intake & Subscription Offers</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() => setTab('models')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  tab === 'models' ? 'bg-violet-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Boxes className="h-3.5 w-3.5" />
                3D Model Intake ({adminModels.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('build-lab')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  tab === 'build-lab' ? 'bg-cyan-500 text-black font-semibold shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Build Lab ({adminWorkingModels.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('offers')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  tab === 'offers' ? 'bg-amber-500 text-black font-semibold shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Megaphone className="h-3.5 w-3.5" />
                Offers & Banners ({offers.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Close Admin Panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'build-lab' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.9fr]">
              <form onSubmit={handlePublishBuildLab} className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-cyan-400" />
                    Add 3D Working Model to Build Lab
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleAnalyzeBuildLab()}
                    disabled={wmAnalyzing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {wmAnalyzing ? 'Analyzing with AI...' : 'Analyze with Build Lab AI'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Model Title *</label>
                    <input
                      value={wmTitle}
                      onChange={(e) => setWmTitle(e.target.value)}
                      placeholder="e.g. Smart Rainwater Harvester"
                      className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Topic</label>
                    <select
                      value={wmTopic}
                      onChange={(e) => setWmTopic(e.target.value as WorkingModelTopic)}
                      className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    >
                      <option value="Mechanics">Mechanics</option>
                      <option value="Energy">Energy</option>
                      <option value="Robotics">Robotics</option>
                      <option value="Chemistry">Chemistry</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Class Level</label>
                    <select
                      value={wmClassLevel}
                      onChange={(e) => setWmClassLevel(e.target.value as WorkingModelClassLevel)}
                      className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    >
                      <option value="Class 8">Class 8</option>
                      <option value="Class 9">Class 9</option>
                      <option value="Class 10">Class 10</option>
                      <option value="Class 11">Class 11</option>
                      <option value="Class 12">Class 12</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Subtitle</label>
                    <input
                      value={wmSubtitle}
                      onChange={(e) => setWmSubtitle(e.target.value)}
                      placeholder="Auto-filled by Build Lab AI"
                      className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Upload Thumbnail Image (16:9)</label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => wmThumbRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5 text-cyan-400" />
                      {wmThumb ? 'Replace Thumbnail' : 'Upload Thumbnail'}
                    </button>
                    {wmThumb && (
                      <img src={wmThumb} alt="Thumbnail preview" className="h-12 w-20 rounded-md object-cover border border-white/15" />
                    )}
                    <input
                      ref={wmThumbRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleWmThumbFile(f);
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Notes / Working Principle Hint (Optional)</label>
                  <input
                    value={wmNotes}
                    onChange={(e) => setWmNotes(e.target.value)}
                    placeholder="Briefly describe what the model demonstrates for AI analysis..."
                    className="w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Three.js 3D Model Code *</label>
                  <textarea
                    rows={7}
                    value={wmCode}
                    onChange={(e) => setWmCode(e.target.value)}
                    placeholder="Paste Three.js procedural model code (same format as Gallery Intake)..."
                    className="w-full rounded-lg border border-white/10 bg-black/60 p-3 font-mono text-[11px] text-cyan-200 outline-none focus:border-cyan-400"
                  />
                </div>

                {wmAnalysis && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-100 space-y-1.5">
                    <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5" />
                      Build Lab AI Analysis Ready
                    </div>
                    <p className="text-[11px] text-zinc-200">{String(wmAnalysis.summary || '')}</p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-mono text-emerald-200">
                      <span>Cost: {String(wmAnalysis.costRangeLabel || '₹650')}</span>
                      <span>· Time: {String(wmAnalysis.buildTimeLabel || '2 hrs')}</span>
                      <span>· Parts: {Array.isArray(wmAnalysis.partsList) ? wmAnalysis.partsList.length : 0}</span>
                      <span>· Steps: {Array.isArray(wmAnalysis.buildSteps) ? wmAnalysis.buildSteps.length : 0}</span>
                      <span>· Viva Qs: {Array.isArray(wmAnalysis.vivaQuestions) ? wmAnalysis.vivaQuestions.length : 0}</span>
                    </div>
                  </div>
                )}

                {wmError && <p className="text-xs text-red-400">{wmError}</p>}

                <button
                  type="submit"
                  disabled={wmSaving}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-black hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {wmSaving ? 'Publishing to Build Lab...' : 'Publish to Build Lab'}
                </button>
              </form>

              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <h3 className="text-sm font-semibold text-white">Published Custom Build Lab Models ({adminWorkingModels.length})</h3>
                {adminWorkingModels.length === 0 ? (
                  <p className="text-xs text-zinc-400">No custom Build Lab models published yet. Paste Three.js code, click Analyze with Build Lab AI, upload a thumbnail, and publish.</p>
                ) : (
                  <div className="space-y-2.5">
                    {adminWorkingModels.map((wm) => (
                      <div key={wm.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {wm.thumbnail && (
                            <img src={wm.thumbnail} alt={wm.title} className="h-10 w-16 rounded object-cover shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-white">{wm.title}</div>
                            <div className="text-[10px] text-zinc-400">{wm.topic} · {wm.classLevel} · {wm.costRangeLabel}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onOpenWorkingModel && (
                            <button
                              type="button"
                              onClick={() => onOpenWorkingModel(wm.slug)}
                              className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-white hover:bg-white/10 cursor-pointer"
                            >
                              Open
                            </button>
                          )}
                          {onDeleteWorkingModel && (
                            <button
                              type="button"
                              onClick={() => void onDeleteWorkingModel(wm.id)}
                              className="rounded-lg border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'models' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.9fr]">
              <form onSubmit={handlePublish} className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Code2 className="h-4 w-4 text-sky-400" />
                    Paste Three.js 3D Model Code
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setTitle('Gyroscopic Quantum Core');
                      setSubtitle('Multi-axis rotating containment rings with pulsing plasma icosahedron');
                      setBuilderCode(SAMPLE_THREE_CODE);
                    }}
                    className="text-[11px] font-mono text-sky-400 hover:text-sky-300 underline underline-offset-2 cursor-pointer"
                  >
                    Fill Sample Code
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Model Title *</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Turbofan Jet Turbine"
                      className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as SimulationCategory)}
                      className="w-full rounded-lg border border-white/12 bg-[#090a12] px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Mechanics">Mechanics</option>
                      <option value="Biology & Chemistry">Biology &amp; Chemistry</option>
                      <option value="Space & Rockets">Space &amp; Rockets</option>
                      <option value="Optics & Energy">Optics &amp; Energy</option>
                      <option value="Earth & Nature">Earth &amp; Nature</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px_100px]">
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Subtitle</label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="Short one-line description shown on card"
                      className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Cam Dist</label>
                    <input
                      type="number"
                      min={4}
                      max={30}
                      value={cameraDistance}
                      onChange={(e) => setCameraDistance(Number(e.target.value) || 11)}
                      className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Accent</label>
                    <input
                      type="color"
                      value={accentHex}
                      onChange={(e) => setAccentHex(e.target.value)}
                      className="h-8.5 w-full cursor-pointer rounded-lg border border-white/12 bg-black/50 p-1"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">
                    Model Thumbnail (Paste Image URL or Drag &amp; Drop File)
                  </label>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        placeholder="https://... or /thumbs/my-model.jpg (or drop image below)"
                        className="flex-1 rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-sky-400 focus:outline-none"
                      />
                      {thumbnailUrl && (
                        <button
                          type="button"
                          onClick={() => setThumbnailUrl('')}
                          className="rounded-lg border border-white/12 bg-white/5 px-2.5 text-[11px] text-zinc-300 hover:bg-white/10 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingThumb(true);
                      }}
                      onDragLeave={() => setIsDraggingThumb(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingThumb(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) processThumbnailFile(file);
                      }}
                      onClick={() => thumbFileInputRef.current?.click()}
                      className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 transition-all cursor-pointer ${
                        isDraggingThumb
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-white/15 bg-black/40 hover:border-white/30'
                      }`}
                    >
                      <input
                        ref={thumbFileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) processThumbnailFile(file);
                          e.target.value = '';
                        }}
                      />
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-sky-400">
                          {thumbnailUrl ? <ImageIcon className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-200 truncate">
                            {isDraggingThumb
                              ? 'Drop image here to set thumbnail'
                              : thumbnailUrl
                                ? 'Thumbnail ready (drop another file to replace)'
                                : 'Drag & drop thumbnail image here, or click to browse'}
                          </p>
                          <p className="text-[10px] text-zinc-500">PNG, JPG, WebP auto-optimized for library cards</p>
                        </div>
                      </div>
                      {thumbnailUrl && (
                        <img
                          src={thumbnailUrl}
                          alt="Thumbnail preview"
                          className="h-11 w-16 shrink-0 rounded-lg border border-white/15 object-cover"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">
                    Three.js Builder Code * <span className="text-zinc-500 normal-case">(globals: THREE, root, params, utils; optional update(dt, elapsed, params))</span>
                  </label>
                  <textarea
                    rows={7}
                    value={builderCode}
                    onChange={(e) => setBuilderCode(e.target.value)}
                    placeholder="const mesh = new THREE.Mesh(...); root.add(mesh); function update(dt, elapsed, params) { ... }"
                    className="w-full rounded-lg border border-white/12 bg-black/70 p-3 font-mono text-[11px] leading-relaxed text-sky-100 placeholder:text-zinc-600 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                {modelError && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {modelError}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingModel}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    {editingModelId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {savingModel
                      ? 'Saving to Live Library...'
                      : editingModelId
                        ? 'Update 3D Model in Library'
                        : 'Publish 3D Model to Website Library'}
                  </button>
                  {editingModelId && (
                    <button
                      type="button"
                      onClick={resetModelForm}
                      className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">Published Owner Models ({adminModels.length})</h3>
                {adminModels.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.015] p-6 text-center text-xs text-zinc-400">
                    No custom models added yet. Paste any Three.js code on the left to add it instantly to the website Library.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {adminModels.map((m) => (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                          editingModelId === m.id
                            ? 'border-sky-400/50 bg-sky-500/10'
                            : 'border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={m.thumbnail || '/thumbs/preset-quantum-bloch.jpg'}
                            alt={m.title}
                            className="h-11 w-14 shrink-0 rounded-lg border border-white/10 object-cover bg-black/50"
                          />
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] uppercase text-sky-400">{m.category}</span>
                            <p className="truncate text-sm font-semibold text-white">{m.title}</p>
                            <p className="truncate text-[11px] text-zinc-400">{m.subtitle}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditModel(m)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                            title="Edit model code, title & thumbnail"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onLaunchModel(m);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-black hover:bg-zinc-200 cursor-pointer"
                          >
                            <Play className="h-3 w-3" /> Open
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (editingModelId === m.id) resetModelForm();
                              void onDeleteModel(m.id);
                            }}
                            className="rounded-lg border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
                            title="Delete model"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_1.15fr]">
              <form onSubmit={handleOfferSubmit} className="space-y-3.5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Tag className="h-4 w-4 text-amber-400" />
                  {editingOfferId ? 'Edit Subscription Offer' : 'Create Homepage Offer Banner'}
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Badge Text</label>
                    <input
                      type="text"
                      value={offerBadge}
                      onChange={(e) => setOfferBadge(e.target.value)}
                      className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Highlight Tag</label>
                    <input
                      type="text"
                      value={offerTag}
                      onChange={(e) => setOfferTag(e.target.value)}
                      placeholder="e.g. 60% OFF"
                      className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Offer Headline *</label>
                  <input
                    type="text"
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                    placeholder="e.g. Unlock Unlimited AI 3D Synthesis"
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Subtitle</label>
                  <input
                    type="text"
                    value={offerSubtitle}
                    onChange={(e) => setOfferSubtitle(e.target.value)}
                    placeholder="Short value proposition for subscribers"
                    className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Button Label</label>
                    <input
                      type="text"
                      value={offerCtaText}
                      onChange={(e) => setOfferCtaText(e.target.value)}
                      className="w-full rounded-lg border border-white/12 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Action</label>
                    <select
                      value={offerCtaAction}
                      onChange={(e) => setOfferCtaAction(e.target.value as 'pricing' | 'generator' | 'library')}
                      className="w-full rounded-lg border border-white/12 bg-[#090a12] px-2.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="pricing">Open Pro Pricing</option>
                      <option value="generator">Open AI 3D Studio</option>
                      <option value="library">Browse Library</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-mono uppercase text-zinc-400">Accent</label>
                    <input
                      type="color"
                      value={offerAccent}
                      onChange={(e) => setOfferAccent(e.target.value)}
                      className="h-8.5 w-full cursor-pointer rounded-lg border border-white/12 bg-black/50 p-1"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingOffer}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-black hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    {editingOfferId ? 'Update Offer Banner' : 'Add Offer Banner'}
                  </button>
                  {editingOfferId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOfferId(null);
                        setOfferTitle('');
                        setOfferSubtitle('');
                      }}
                      className="rounded-xl border border-white/15 px-3 py-2 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  Live Homepage Offer Banners
                </h3>
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {offers.map((offer) => (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-black"
                              style={{ backgroundColor: offer.accentColor }}
                            >
                              {offer.highlightTag}
                            </span>
                            <span className="truncate font-mono text-[10px] text-zinc-400">{offer.badge}</span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-white">{offer.title}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">{offer.subtitle}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void onSaveOffer({ ...offer, active: !offer.active })
                            }
                            className={`rounded-lg px-2 py-1 text-[10px] font-mono font-semibold cursor-pointer ${
                              offer.active
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-zinc-800 text-zinc-400 border border-white/10'
                            }`}
                          >
                            {offer.active ? 'LIVE' : 'HIDDEN'}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditOffer(offer)}
                            className="rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-[10px] text-white hover:bg-white/10 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteOffer(offer.id)}
                            className="rounded-lg border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
                            title="Delete offer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
