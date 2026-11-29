export type PlanId = 'explorer' | 'scholar' | 'creator';
export type BillingCycle = 'monthly' | 'yearly';
export type CurrencyCode = 'INR' | 'USD';

export type FeatureKey =
  | 'curatedModels'
  | 'liveSliders'
  | 'quizMode'
  | 'guidedTour'
  | 'aiBuilds'
  | 'savedModels'
  | 'dissect'
  | 'exploded'
  | 'crossSection'
  | 'glbExport'
  | 'codeExport'
  | 'priorityGeneration'
  | 'earlyAccess'
  | 'commercialLicense';

export interface PlanPriceTier {
  monthly: number;
  yearly: number;
  yearlyPerMonth: number;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  audience: string;
  popular: boolean;
  prices: Record<CurrencyCode, PlanPriceTier>;
  limits: {
    aiBuildsTotal: number | null;
    aiBuildsPerMonth: number | null;
    savedModels: number | null; // null = unlimited
  };
  entitlements: Record<FeatureKey, boolean>;
  highlights: Array<{ text: string; bold?: boolean }>;
}

export interface FeatureRow {
  key: FeatureKey;
  label: string;
  description: string;
  group: 'Library & Learning' | 'AI Studio' | 'Pro Tools' | 'Support & License';
  availability: Record<PlanId, boolean | string>;
  status: 'live' | 'soon';
}

const env =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string> }).env
    ? (import.meta as { env: Record<string, string> }).env
    : typeof process !== 'undefined'
      ? process.env
      : ({} as Record<string, string | undefined>);

export const PAYMENTS_ENABLED: boolean = String(env.VITE_PAYMENTS_ENABLED || 'false').toLowerCase() === 'true';
export const CONTACT_EMAIL: string = (env.VITE_CONTACT_EMAIL || 'jayshripatil5815@gmail.com').trim();
export const REFUND_POLICY_TEXT: string =
  'Cancel anytime. Refund policy details coming at launch.';

export function getDefaultCurrency(): CurrencyCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
  } catch {
    // ignore
  }
  return 'USD';
}

export function formatPrice(amount: number, currency: CurrencyCode): string {
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }
  return amount === 0 ? '$0' : `$${amount.toFixed(2)}`;
}

export function normalizePlanId(raw?: string | null): PlanId | 'owner' {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'owner') return 'owner';
  if (val === 'scholar' || val === 'pro') return 'scholar';
  if (val === 'creator' || val === 'team') return 'creator';
  return 'explorer';
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'explorer',
    name: 'Explorer',
    tagline: 'Start exploring',
    audience: 'Students & curious minds',
    popular: false,
    prices: {
      INR: { monthly: 0, yearly: 0, yearlyPerMonth: 0 },
      USD: { monthly: 0, yearly: 0, yearlyPerMonth: 0 },
    },
    limits: {
      aiBuildsTotal: 2,
      aiBuildsPerMonth: null,
      savedModels: 3,
    },
    entitlements: {
      curatedModels: true,
      liveSliders: true,
      quizMode: true,
      guidedTour: true,
      aiBuilds: true,
      savedModels: true,
      dissect: false,
      exploded: false,
      crossSection: false,
      glbExport: false,
      codeExport: false,
      priorityGeneration: false,
      earlyAccess: false,
      commercialLicense: false,
    },
    highlights: [
      { text: 'All curated 3D models & physics labs', bold: true },
      { text: 'Live simulation sliders & telemetry' },
      { text: 'Interactive Quiz mode & Guided camera tour' },
      { text: '2 AI 3D builds total (cached prompts are free)' },
      { text: 'Up to 3 saved custom models' },
      { text: 'PNG studio snapshot downloads' },
    ],
  },
  {
    id: 'scholar',
    name: 'Scholar',
    tagline: 'Built for exam prep',
    audience: 'High school, JEE/NEET & university learners',
    popular: true,
    prices: {
      INR: { monthly: 199, yearly: 1908, yearlyPerMonth: 159 },
      USD: { monthly: 4.99, yearly: 47.90, yearlyPerMonth: 3.99 },
    },
    limits: {
      aiBuildsTotal: null,
      aiBuildsPerMonth: 30,
      savedModels: 50,
    },
    entitlements: {
      curatedModels: true,
      liveSliders: true,
      quizMode: true,
      guidedTour: true,
      aiBuilds: true,
      savedModels: true,
      dissect: true,
      exploded: true,
      crossSection: true,
      glbExport: true,
      codeExport: false,
      priorityGeneration: false,
      earlyAccess: false,
      commercialLicense: false,
    },
    highlights: [
      { text: 'Dissect, Exploded view & Cross-section slicing', bold: true },
      { text: '3D .GLB export for Blender, Unity & slides', bold: true },
      { text: '30 AI 3D builds per month (resets monthly)' },
      { text: 'Up to 50 saved custom models in cloud' },
      { text: 'Everything in Explorer (34+ models, Quiz, Tour)' },
      { text: 'Cached AI prompts never consume your quota' },
    ],
  },
  {
    id: 'creator',
    name: 'Creator',
    tagline: 'For teachers and creators',
    audience: 'Educators, STEM studios & 3D content creators',
    popular: false,
    prices: {
      INR: { monthly: 499, yearly: 4788, yearlyPerMonth: 399 },
      USD: { monthly: 9.99, yearly: 95.90, yearlyPerMonth: 7.99 },
    },
    limits: {
      aiBuildsTotal: null,
      aiBuildsPerMonth: 150,
      savedModels: null,
    },
    entitlements: {
      curatedModels: true,
      liveSliders: true,
      quizMode: true,
      guidedTour: true,
      aiBuilds: true,
      savedModels: true,
      dissect: true,
      exploded: true,
      crossSection: true,
      glbExport: true,
      codeExport: true,
      priorityGeneration: true,
      earlyAccess: true,
      commercialLicense: true,
    },
    highlights: [
      { text: 'Full Three.js source code export & copy', bold: true },
      { text: '150 AI 3D builds per month + Unlimited saves', bold: true },
      { text: 'Priority AI synthesis queue & early model access' },
      { text: 'Commercial-use license for exported 3D models' },
      { text: 'Everything in Scholar (Dissect, Explode, .GLB)' },
      { text: 'Cached AI prompts never consume your quota' },
    ],
  },
];

export const FEATURES: FeatureRow[] = [
  {
    key: 'curatedModels',
    label: 'Curated 3D Models Library',
    description: 'Full interactive access to all curated physics, anatomy, space, and engineering exhibits.',
    group: 'Library & Learning',
    availability: { explorer: true, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'liveSliders',
    label: 'Live Parameter Sliders & Telemetry',
    description: 'Adjust physical variables in real time and observe live force, energy, and velocity readouts.',
    group: 'Library & Learning',
    availability: { explorer: true, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'quizMode',
    label: 'Interactive 3D Quiz Mode',
    description: 'Test anatomical and mechanical part identification directly on the 3D specimen.',
    group: 'Library & Learning',
    availability: { explorer: true, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'guidedTour',
    label: 'GSAP Guided Camera Tours',
    description: 'Automated cinematic flythroughs highlighting key components and equations.',
    group: 'Library & Learning',
    availability: { explorer: true, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'aiBuilds',
    label: 'AI 3D Model Generations',
    description: 'Synthesize new interactive 3D models from any text prompt. Cached prompts are always free.',
    group: 'AI Studio',
    availability: { explorer: '2 total', scholar: '30 / month', creator: '150 / month' },
    status: 'live',
  },
  {
    key: 'savedModels',
    label: 'Cloud-Saved Custom Models',
    description: 'Save AI-generated 3D simulations to your account and reopen them anytime.',
    group: 'AI Studio',
    availability: { explorer: '3 models', scholar: '50 models', creator: 'Unlimited' },
    status: 'live',
  },
  {
    key: 'priorityGeneration',
    label: 'Priority AI Generation Queue',
    description: 'Higher burst allowance and priority request handling on the synthesis pipeline.',
    group: 'AI Studio',
    availability: { explorer: false, scholar: false, creator: true },
    status: 'live',
  },
  {
    key: 'dissect',
    label: 'Dissect Layer Isolation',
    description: 'Toggle outer shells, internal organs/cores, and field layers independently.',
    group: 'Pro Tools',
    availability: { explorer: false, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'exploded',
    label: 'Exploded Assembly View',
    description: 'Smoothly separate mechanical and anatomical assemblies along radial axes.',
    group: 'Pro Tools',
    availability: { explorer: false, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'crossSection',
    label: 'Cross-Section Clipping Plane',
    description: 'Slice through any 3D model along X, Y, or Z axes to inspect internal structure.',
    group: 'Pro Tools',
    availability: { explorer: false, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'glbExport',
    label: '3D .GLB Binary Export',
    description: 'Download standard binary glTF (.glb) files for Blender, Unity, Unreal, or presentations.',
    group: 'Pro Tools',
    availability: { explorer: false, scholar: true, creator: true },
    status: 'live',
  },
  {
    key: 'codeExport',
    label: 'Three.js Source Code Export',
    description: 'Inspect and copy clean procedural Three.js code for every model.',
    group: 'Pro Tools',
    availability: { explorer: false, scholar: false, creator: true },
    status: 'live',
  },
  {
    key: 'earlyAccess',
    label: 'Early Access to New Exhibits',
    description: 'Get first access to newly curated 3D physics and anatomy models before public release.',
    group: 'Support & License',
    availability: { explorer: false, scholar: false, creator: true },
    status: 'soon',
  },
  {
    key: 'commercialLicense',
    label: 'Commercial-Use License',
    description: 'Use exported .glb models and renders in commercial videos, courses, and client work.',
    group: 'Support & License',
    availability: { explorer: false, scholar: false, creator: true },
    status: 'live',
  },
];

export function getPlanById(id: PlanId): PlanDefinition {
  return PLANS.find((p) => p.id === id) || PLANS[0];
}

export function getLowestPlanForFeature(feature: FeatureKey): PlanId {
  for (const p of PLANS) {
    if (p.entitlements[feature]) return p.id;
  }
  return 'creator';
}
