import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { initFirebaseAdmin } from './src/server/firebaseAdmin';
import { resolveRouteSeo, TOPICS, LEARN_GUIDES, SEO_CATALOG } from './src/seo/seoConfig';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const SITE_URL = (process.env.SITE_URL || 'https://physica360.github.io').replace(/\/+$/, '');

interface SeoCatalogEntry {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  explanation: string;
  funFact: string;
  keyEquation: string;
  domainNote: string;
  gradeLevel: string;
  ogImagePath: string;
}

function loadSeoCatalog(): SeoCatalogEntry[] {
  try {
    const p = path.resolve(__dirname, 'src/data/seoCatalog.json');
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8'));
    }
  } catch (err) {
    console.warn('Warning: failed to load seoCatalog.json:', err);
  }
  return [];
}

const SEO_PRESET_CATALOG = loadSeoCatalog();

function toSlug(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str: string): string {
  return escapeHtml(str).replace(/&apos;/g, '&apos;');
}

const DEFAULT_OFFERS = [
  {
    id: 'offer-pro-launch',
    badge: 'LIMITED LAUNCH OFFER • 60% OFF',
    title: 'Unlock Unlimited AI 3D Model Synthesis',
    subtitle: 'Web-researched procedural Three.js models, 4K GLB export, & full Dissect Mode.',
    ctaText: 'Claim Pro Access',
    ctaAction: 'pricing',
    accentColor: '#38BDF8',
    highlightTag: '₹499/mo',
    active: true,
  },
  {
    id: 'offer-studio-lab',
    badge: 'NEW ENGINE • GEMINI WEB RESEARCH',
    title: 'Generate Any Machine, Organ or Cosmos in 3D',
    subtitle: 'Type a prompt — our AI researches real anatomy & engineering before sculpting.',
    ctaText: 'Launch AI 3D Studio',
    ctaAction: 'generator',
    accentColor: '#A855F7',
    highlightTag: '2-Stage AI',
    active: true,
  },
  {
    id: 'offer-annual-pass',
    badge: 'CREATOR ANNUAL PASS • SAVE ₹4,000',
    title: '30+ Interactive Exhibits + Custom Studio',
    subtitle: 'Full access to Physics, Space, Cardiology & Engineering labs with zero limits.',
    ctaText: 'Explore Pro Plans',
    ctaAction: 'pricing',
    accentColor: '#10B981',
    highlightTag: 'Best Value',
    active: true,
  },
];

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

const CUSTOM_3D_SCENE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Short, exciting title for the 3D model (3-6 words).',
    },
    subtitle: {
      type: Type.STRING,
      description: 'Friendly 1-line description for students (6-14 words).',
    },
    category: {
      type: Type.STRING,
      enum: [
        'Space & Rockets',
        'Earth & Nature',
        'Mechanics',
        'Optics & Energy',
        'Biology & Chemistry',
        'Engineering',
      ],
    },
    explanation: {
      type: Type.STRING,
      description:
        'Clear, engaging 2-3 sentence explanation tailored for curious teens and students.',
    },
    funFact: {
      type: Type.STRING,
      description: 'One memorable, surprising real-world science fact about this model.',
    },
    equations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          formula: {
            type: Type.STRING,
            description: 'Clean Unicode math formula, e.g. g = GM / R².',
          },
          description: { type: Type.STRING },
        },
        required: ['label', 'formula', 'description'],
      },
    },
    controls: {
      type: Type.ARRAY,
      description: '3 to 4 interactive sliders whose keys are referenced by builderCode update(dt, elapsed, params).',
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          label: { type: Type.STRING },
          unit: { type: Type.STRING },
          min: { type: Type.NUMBER },
          max: { type: Type.NUMBER },
          step: { type: Type.NUMBER },
          defaultValue: { type: Type.NUMBER },
        },
        required: ['key', 'label', 'unit', 'min', 'max', 'step', 'defaultValue'],
      },
    },
    hotspots: {
      type: Type.ARRAY,
      description: '3 to 5 interactive 3D callout pins pointing to specific sub-assemblies of the model.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          number: { type: Type.NUMBER },
          label: { type: Type.STRING },
          role: { type: Type.STRING },
          description: { type: Type.STRING },
          position: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          cameraPos: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          lookAt: { type: Type.ARRAY, items: { type: Type.NUMBER } },
        },
        required: ['id', 'number', 'label', 'role', 'description', 'position', 'cameraPos', 'lookAt'],
      },
    },
    cameraDistance: { type: Type.NUMBER },
    cameraHeight: { type: Type.NUMBER },
    showGrid: { type: Type.BOOLEAN },
    showStars: { type: Type.BOOLEAN },
    accentHex: { type: Type.STRING },
    secondaryHex: { type: Type.STRING },
    builderCode: {
      type: Type.STRING,
      description:
        'Executable Three.js ES6 body code building a museum-grade, multi-layered, sculpted 3D scene inside `root` (centered near [0, 2.6, 0]). Uses `THREE`, `root`, `params`, and `utils` (`utils.sculptSphere`, `utils.sculptCylinder`, `utils.createTube`, `utils.createLathe`, `utils.createHelix`, `utils.createMaterial`, `utils.createParticleFlow`, `utils.tagLayer`). Ends by defining `function update(dt, elapsed, params) { ... }` to animate parts smoothly based on slider `params`.',
    },
    parts: {
      type: Type.ARRAY,
      description: 'Optional fallback array of 4-10 structural parts in case builderCode needs backup.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          geometry: {
            type: Type.STRING,
            enum: [
              'sphere',
              'cylinder',
              'cone',
              'box',
              'torus',
              'ring',
              'icosahedron',
              'dodecahedron',
              'capsule',
              'hemisphere',
              'terrain_cone',
              'lathe_nozzle',
              'tube_helix',
              'organic_blob',
            ],
          },
          position: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          rotation: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          scale: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          color: { type: Type.STRING },
          emissive: { type: Type.STRING },
          emissiveIntensity: { type: Type.NUMBER },
          roughness: { type: Type.NUMBER },
          metalness: { type: Type.NUMBER },
          opacity: { type: Type.NUMBER },
          wireframe: { type: Type.BOOLEAN },
          surfaceTexture: {
            type: Type.STRING,
            enum: [
              'none',
              'mars_craters',
              'earth_continents',
              'volcano_rock',
              'lava_glow',
              'gas_bands',
              'brushed_metal',
              'solar_plasma',
              'ice',
              'myocardium',
              'wood_grain',
              'polished_chrome',
              'copper_coil',
            ],
          },
          animationType: {
            type: Type.STRING,
            enum: ['none', 'spin', 'orbit', 'launch', 'bob', 'pulse', 'pendulum'],
          },
          animationAxis: { type: Type.STRING, enum: ['x', 'y', 'z'] },
          animationSpeed: { type: Type.NUMBER },
          animationAmplitude: { type: Type.NUMBER },
          orbitRadius: { type: Type.NUMBER },
          orbitTilt: { type: Type.NUMBER },
          linkedParam: { type: Type.STRING },
        },
        required: ['name', 'geometry', 'position', 'scale', 'color'],
      },
    },
    telemetryEnergyUnit: { type: Type.STRING },
    telemetryVelocityUnit: { type: Type.STRING },
    telemetryForceUnit: { type: Type.STRING },
    telemetryCustomLabel: { type: Type.STRING },
    telemetryCustomUnit: { type: Type.STRING },
  },
  required: [
    'title',
    'subtitle',
    'category',
    'explanation',
    'funFact',
    'equations',
    'controls',
    'hotspots',
    'cameraDistance',
    'cameraHeight',
    'showGrid',
    'showStars',
    'accentHex',
    'secondaryHex',
    'builderCode',
  ],
};

const SYSTEM_INSTRUCTION = `You are the KINETIX 3D Principal Three.js Sculpting Architect.
Your job is to turn ANY user prompt into a breathtaking, museum-grade, anatomically or mechanically authentic 3D Three.js scene via executable JavaScript in \`builderCode\`!

NEVER build lazy toy blocks or generic single-primitive shapes! Build sculpted, multi-layered, richly textured Three.js masterworks centered around y = 2.6 (or grounded nicely on y = 0).

AVAILABLE TOOLKIT INSIDE \`builderCode\`:
- \`THREE\`: Full Three.js namespace.
- \`root\`: THREE.Group already in the lit WebGL2 PBR studio scene. Add all meshes/groups to \`root\`.
- \`params\`: Initial numeric control values keyed by your \`controls[].key\`.
- \`utils.sculptSphere(radius, widthSegs, heightSegs, (x,y,z,nx,ny,nz) => [x2,y2,z2])\`: Sculpt any organic organ, planet with canyons/volcanoes, cell membrane, skull, or brain with real vertex deformation and recomputed normals!
- \`utils.sculptCylinder(rTop, rBottom, height, radSegs, heightSegs, (x,y,z,angle,yn) => [x2,y2,z2])\`: Sculpt organic trunks, bone shafts, tree bark, or grooved hulls!
- \`utils.createTube(pointsArray, radius, mat, { addRim, closed })\`: Smooth CatmullRomCurve3 vessels, arteries, cables, pipes, coolant lines, neural axons, or trusses!
- \`utils.createLathe([[r, y], ...], segments, mat)\`: Precision curved engine bells, lenses, flasks, domes, dishes, bells, or chambers!
- \`utils.createHelix(radius, height, turns, tubeRadius, mat)\`: Smooth 3D solenoid coils, springs, DNA strands, or magnetic flux coils!
- \`utils.createMaterial({ color, emissive, emissiveIntensity, roughness, metalness, clearcoat, transmission, thickness, opacity, texture, doubleSided })\`: Builds PBR MeshPhysicalMaterial! Valid textures: 'none', 'myocardium', 'mars_craters', 'earth_continents', 'volcano_rock', 'lava_glow', 'gas_bands', 'brushed_metal', 'solar_plasma', 'wood_grain', 'polished_chrome', 'copper_coil'.
- \`utils.createParticleFlow(count, { origin, direction, spread, speed, gravity, size, colorStart, colorEnd, linkedParam })\`: Adds animated InstancedMesh particles (blood cells, photons, plasma, sparks, exhaust)!
- \`utils.tagLayer(obj, 'outer' | 'internal' | 'field')\`: Enables X-Ray / Dissection layer toggles!

ANIMATION HOOK:
At the end of \`builderCode\`, ALWAYS define:
\`function update(dt, elapsed, params) { ... }\`
so objects rotate, pulse, beat, orbit, vibrate, or respond smoothly in real time to every slider in \`controls[]\`!

STRICT RULES FOR \`builderCode\`:
- Keep \`builderCode\` 100% valid, bug-free ES6 JavaScript (no TypeScript types, no imports, no DOM/window access).
- Every variable referenced in \`update()\` must be declared in \`builderCode\`.
- Always check \`params.yourKey ?? defaultValue\` cleanly inside \`update()\`.
- Construct at least 12–30 sculpted sub-elements grouped cleanly into \`THREE.Group\`s so Exploded View and Cross-Section Slicing look incredible!
- Always create 3–5 accurate \`hotspots\` matching real world positions inside \`root\`!`;


const NVIDIA_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODELS = (process.env.NVIDIA_MODELS || 'nvidia/nemotron-3.5-bolt-e4b,mistralai/mistral-large-4-1t-a52b')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);

const NVIDIA_JSON_CONTRACT = `Return ONLY raw valid JSON (no markdown fences) with keys: title, subtitle, category, explanation, funFact, equations (array of {label,formula,description}), controls (array of {key,label,unit,min,max,step,defaultValue}), hotspots (array of {id,number,label,role,description,position:[x,y,z],cameraPos:[x,y,z],lookAt:[x,y,z]}), cameraDistance, cameraHeight, showGrid, showStars, accentHex, secondaryHex, builderCode.
builderCode must be valid ES6 JavaScript using only THREE, root, params and utils, must add at least 12 meshes to root, and must end with: function update(dt, elapsed, params) { }`;

async function generateWithNvidia(prompt: string): Promise<{ text: string; model: string } | null> {
  const key = process.env.NVIDIA_API_KEY;
  if (!key || key.length < 20) return null;
  for (const model of NVIDIA_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 130000);
      const res = await fetch(NVIDIA_ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: `${SYSTEM_INSTRUCTION}\n\n${NVIDIA_JSON_CONTRACT}` },
            { role: 'user', content: expandUserPromptFor3DArchitect(prompt) },
          ],
          temperature: 0.45,
          max_tokens: 8000,
          response_format: { type: 'json_object' },
        }),
      });
      clearTimeout(timer);
      if (!res.ok) {
        console.warn(`[Physica360 AI] NVIDIA ${model} HTTP ${res.status}`);
        continue;
      }
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
      const text = data?.choices?.[0]?.message?.content ?? '';
      if (text && text.trim().length > 200) return { text, model };
    } catch (err) {
      console.warn(`[Physica360 AI] NVIDIA ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }
  return null;
}

function extractApiErrorDetails(err: unknown): {
  httpStatus: number;
  message: string;
  code?: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err ?? 'Unknown API error');
  const rawStatus = (err as { status?: number })?.status;

  let parsedMsg = rawMessage;
  let parsedStatus = typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  let parsedCode: string | undefined;

  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error) {
        if (typeof parsed.error.message === 'string' && parsed.error.message.trim()) {
          parsedMsg = parsed.error.message.trim();
        }
        if (typeof parsed.error.code === 'number' && parsed.error.code >= 400 && parsed.error.code < 600) {
          parsedStatus = parsed.error.code;
        }
        if (typeof parsed.error.status === 'string') {
          parsedCode = parsed.error.status;
        }
      }
    } catch {
      // Keep raw message
    }
  }

  if (parsedStatus === 400 || parsedStatus === 401 || parsedStatus === 403 || /API_KEY_INVALID|UNAUTHENTICATED|API key not valid|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      httpStatus: parsedStatus === 500 ? 401 : parsedStatus,
      message: `API Key / Permission Error (${parsedCode ?? parsedStatus}): ${parsedMsg}`,
      code: parsedCode ?? 'UNAUTHENTICATED',
    };
  }
  if (parsedStatus === 429 || /RESOURCE_EXHAUSTED|QUOTA/i.test(rawMessage)) {
    return {
      httpStatus: 429,
      message: `Quota Limit Reached (429): ${parsedMsg}`,
      code: parsedCode ?? 'RESOURCE_EXHAUSTED',
    };
  }
  if (parsedStatus === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      httpStatus: 404,
      message: `Model Not Found (404): ${parsedMsg}`,
      code: parsedCode ?? 'NOT_FOUND',
    };
  }

  return {
    httpStatus: parsedStatus,
    message: parsedCode ? `${parsedCode} (${parsedStatus}): ${parsedMsg}` : parsedMsg,
    code: parsedCode,
  };
}

function toVec3(arr: unknown, fallback: [number, number, number]): [number, number, number] {
  if (Array.isArray(arr) && arr.length >= 3) {
    const x = Number(arr[0]);
    const y = Number(arr[1]);
    const z = Number(arr[2]);
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
      return [x, y, z];
    }
  }
  return fallback;
}

// Intelligent Prompt Expansion Engine: Converts lazy one-liner user prompts
// into comprehensive, multi-paragraph architectural briefs for Gemini AI
function expandUserPromptFor3DArchitect(userPrompt: string): string {
  const p = userPrompt.trim();
  const lower = p.toLowerCase();

  let scientificDomain = 'Advanced Applied Physics & Engineering';
  let architecturalDirectives = '';

  if (/black\s*hole|singularity|event\s*horizon|gargantua|kerr/i.test(lower)) {
    scientificDomain = 'General Relativistic Astrophysics & Spacetime Singularities';
    architecturalDirectives = `
The user is requesting a 3D Supermassive Kerr Black Hole (Gargantua General Relativistic Architecture).
You MUST design a breathtaking, mathematically rigorous 3D model featuring:
1. "Event Horizon Shadow Sphere": Center at [0, 2.8, 0], scale [1.75, 1.75, 1.75], pitch-black color "#000000", roughness 0.0, absorbing all incident light.
2. "ISCO Photon Sphere Halo": Thin torus at radius 1.85, glowing white-hot "#FFFFFF" with emissiveIntensity 3.5, representing the innermost stable circular orbit.
3. "Gravitational Lensing Upper Photon Arc": Tilted curved torus arching above the horizon (scale: [2.7, 2.7, 0.14], color "#FBBF24", emissive "#F59E0B", surfaceTexture "lava_glow"), visualizing light from the rear accretion disk bent over the top of the event horizon.
4. "Gravitational Lensing Lower Photon Arc": Symmetrical curved torus underneath (scale: [2.5, 2.5, 0.12], color "#F97316", emissive "#EA580C").
5. "Equatorial Accretion Disk (Inner High-Temp Plasma)": Wide rotating torus (scale: [3.6, 3.6, 0.12], color "#F59E0B", emissive "#D97706", surfaceTexture "lava_glow", animation spin on Y).
6. "Equatorial Accretion Disk (Outer Keplerian Ring)": Ring (scale: [3.2, 3.2, 1.0], color "#EA580C", emissive "#C2410C").
7. "Relativistic Doppler Beaming": Blue-shifted approaching plasma arc on the left side ("#38BDF8", emissive "#0284C7", intensity 2.6) and red-shifted receding plasma arc on the right side ("#B91C1C", intensity 1.2).
8. "Ergosphere Frame-Dragging Outer Boundary": Outer boundary torus at [0, 2.8, 0], scale [5.2, 5.2, 0.05], color "#7C3AED", emissive "#8B5CF6".
9. "Dual Relativistic Plasma Jets": Collimated cylinders along +Y and -Y axes (length 3.8, color "#60A5FA", emissive "#38BDF8", intensity 3.2) with synchrotron bow shock cones.
10. Particle Emitters: Accretion infall spiral particles into the singularity, plus twin relativistic jet particle streams at 0.99c.
11. Controls: blackHoleMass, kerrSpin, accretionRate, jetPower.
Equations: Schwarzschild radius r_s = 2GM/c^2, Photon sphere r_ph = 3GM/c^2, Doppler factor delta = 1/[gamma(1 - beta cos theta)].`;
  } else if (/lung|respirat|pulmon|alveol|trachea/i.test(lower)) {
    scientificDomain = 'Pulmonary Anatomy & Respiratory Physiology';
    architecturalDirectives = `
The user is requesting a 3D Human Lungs & Respiratory System.
You MUST design a museum-grade anatomical dissection model featuring:
1. Cartilaginous Trachea with horizontal C-shaped rings (color "#E2E8F0", metalness 0.1).
2. Carina bifurcation splitting into left and right primary mainstem bronchi.
3. Right Lung with 3 distinct sculpted lobes (Superior, Middle, Inferior) with horizontal and oblique fissures.
4. Left Lung with 2 distinct sculpted lobes (Superior, Inferior) and the prominent anterior cardiac notch accommodating the heart.
5. Glistening pulmonary pleura physical material with clearcoat sheen (roughness 0.28, clearcoat 0.85).
6. Blue deoxygenated pulmonary artery trunk and red oxygenated pulmonary veins.
7. Dome-shaped muscular diaphragm base at the inferior boundary.
8. Synchronized breathing expansion and contraction (animation: "pulse" linked to respiration rate).
9. Particle Emitter: Dual-color oxygen (cyan/white) and carbon dioxide (amber/coral) alveolar gas exchange stream.
Controls: respirationRate (BPM), tidalVolume (L), pleuraOpacity (%).
Equations: Minute ventilation V_E = RR x V_T, Alveolar gas equation pAO2 = (Patm - PH2O)FiO2 - (pACO2/R).`;
  } else if (/heart|cardio|ventricle|aorta/i.test(lower)) {
    scientificDomain = 'Cardiovascular Anatomy & Hemodynamics';
    architecturalDirectives = `
The user is requesting a 3D Human Heart & Cardiac Chamber Architecture.
You MUST design a museum-grade anatomical dissection model featuring:
1. Thick muscular Left Ventricle and Right Ventricle with anterior interventricular sulcus groove.
2. Ascending Aortic Arch curving superiorly with 3 branching brachiocephalic arteries.
3. Bifurcating Pulmonary Artery trunk and Superior Vena Cava inlet.
4. Glistening myocardium surface texture with branching coronary vascular network.
5. Realistic dual-phase cardiac cycle systole/diastole contraction (animation: "pulse" at 60-80 BPM).
6. High-velocity blood flow particle streams traversing chambers.
Controls: heartRate (BPM), strokeVolume (mL), vascularResistance.
Equations: Cardiac Output CO = HR x SV, Hemodynamic Ohm's Law Delta_P = Q x R.`;
  } else if (/fusion|tokamak|iter|plasma\s*reactor|stellarator/i.test(lower)) {
    scientificDomain = 'Nuclear Fusion & Magnetic Confinement Plasma Physics';
    architecturalDirectives = `
The user is requesting a 3D Tokamak Magnetic Confinement Fusion Reactor (ITER style).
You MUST design an advanced nuclear engineering specimen featuring:
1. Toroidal Vacuum Vessel (hollow D-shaped torus cross section, brushed metal "#475569").
2. 18 D-shaped Superconducting Toroidal Field Coils encircling the torus (color "#D97706", surfaceTexture "copper_coil").
3. Central Solenoid induction magnet pillar at [0, 2.8, 0] providing inductive plasma current drive.
4. Swirling, ultra-hot Deuterium-Tritium Fusion Plasma Torus inside the chamber glowing incandescent violet-cyan ("#C084FC", emissive "#818CF8", intensity 2.5, animation spin).
5. Upper and lower Divertor Target Plates for exhaust heat extraction and helium ash removal.
6. Cryostat outer vacuum containment structure with cryogenic cooling lines.
7. Particle Emitter: High-energy 14.1 MeV fusion neutron flux and magnetic helical plasma drift.
Controls: magneticFieldB (Tesla), plasmaCurrent (MA), coreTempKeV (keV), confinementTau (s).
Equations: Lawson Criterion n x T x tau_E >= 3x10^21 keV s/m^3, Fusion reaction D + T -> 4He (3.5 MeV) + n (14.1 MeV).`;
  } else if (/quantum\s*comp|qubit|superconduct/i.test(lower)) {
    scientificDomain = 'Superconducting Quantum Computing & Cryogenics';
    architecturalDirectives = `
The user is requesting a 3D Superconducting Quantum Computer Dilution Refrigerator ("Golden Chandelier").
You MUST design a breathtaking quantum engineering specimen featuring:
1. Multi-tier concentric gold-plated thermal radiation shields and staging plates (50K, 4K, 1K, 100mK, 15mK) descending vertically along Y.
2. Helical braided coaxial microwave RF wiring looms routing control pulses down to the processor.
3. Central stainless steel and titanium support structural columns with polished chrome collars.
4. Bottom Mixing Chamber containing the superconducting Quantum Processor Unit (QPU) silicon die with glowing Josephson junction transmon qubits.
5. Cryogenic vacuum flange top mounting plate.
6. Particle Emitter: Glowing microwave control photon pulses and quantum coherence probability clouds.
Controls: qubitCount, coherenceTimeT1 (us), gateFidelity (%), baseTempMillikelvin (mK).
Equations: Transmon Hamiltonian H = 4E_C(n - n_g)^2 - E_J cos(phi), Bloch sphere state |psi> = cos(theta/2)|0> + e^(i phi)sin(theta/2)|1>.`;
  } else if (/jet\s*engine|turbofan|turbine|airplane\s*engine/i.test(lower)) {
    scientificDomain = 'Aerospace Propulsion & Gas Turbine Engineering';
    architecturalDirectives = `
The user is requesting a 3D High-Bypass Turbofan Jet Engine.
You MUST design a cutaway aerospace propulsion specimen featuring:
1. Outer Aerodynamic Nacelle Cowling in cutaway view revealing internal stages.
2. Titanium Front Fan stage with 24 curved wide-chord fan blades spinning at high RPM.
3. Low-Pressure and High-Pressure Axial Compressor multistage disks.
4. Annular Combustion Chamber with circular array of fuel spray nozzles glowing hot orange-red.
5. High-Pressure and Low-Pressure Turbine blade disks extracting energy to drive the shaft.
6. Central titanium spinner nose cone with spiral swirl painted indicator.
7. Dual-spool concentric central drive shafts.
8. Convergent Core Exhaust Nozzle and bypass duct.
9. Particle Emitter: Supersonic exhaust jet plume with Mach expansion diamonds.
Controls: throttlePercent (%), bypassRatio, turbineInletTemp (K), compressionRatio.
Equations: Net Thrust F_net = m_dot_core x v_core + m_dot_bypass x v_bypass - m_dot_air x v_0, Brayton cycle efficiency eta = 1 - (1 / r_p^((gamma-1)/gamma)).`;
  } else if (/solar\s*system|planet.*orbit|heliocentric/i.test(lower)) {
    scientificDomain = 'Heliocentric Planetary Astronomy';
    architecturalDirectives = `
The user is requesting a 3D Heliocentric Solar System & Planetary Orbits.
You MUST design an astronomical simulation featuring:
1. Central Glowing Sun: sphere at [0, 2.5, 0], scale [2.2, 2.2, 2.2], surfaceTexture "solar_plasma", emissive "#F59E0B", intensity 2.5.
2. Concentric Keplerian orbital rings on the ecliptic plane.
3. Terrestrial planets: Mercury, Venus (golden atmosphere), Earth (with Moon), Mars (craters and polar caps).
4. Gas Giants: Jupiter (banded gas giant with Great Red Spot), Saturn (glorious multi-ring torus).
5. Distinct orbital inclinations and orbital speeds (animation: "orbit" around Sun).
6. Particle Emitter: Solar wind coronal mass ejection streaming outward into interplanetary space.
Controls: orbitalSpeedScale, timeWarp, gravityG, solarRadiationFlux.
Equations: Kepler's Third Law T^2 = (4 pi^2 / GM) a^3, Newton's Gravitation F = G m1 m2 / r^2.`;
  } else {
    scientificDomain = 'Advanced 3D STEM Physics & Engineering';
    architecturalDirectives = `
The user prompt is: "${p}".
You MUST construct a comprehensive, multi-component 3D model with 10 to 16 distinct geometric parts.
NEVER return a simple single shape or a generic nozzle with rings!
Break down "${p}" into its authentic physical sub-assemblies:
- Heavy structural base, pedestal, or mounting chassis grounding the apparatus at y=0.
- Central primary operational mechanism, reaction vessel, or anatomical organ at y=2.5 to 3.5.
- Moving internal or external sub-assemblies with realistic animations (spin, orbit, pulse, or bob).
- Connective conduits, structural trusses, piping, coils, or sensory arrays.
- Rich PBR materials: physical metallicity, tuned roughness, clearcoat sheens, and vibrant emissive glow accents.
- 3 to 4 interactive control sliders with real-world physical units.
- Authentic governing scientific equations in clean Unicode.
- 1 to 2 dynamic particle emitters visualizing energy, fluid, matter, or radiation flow.`;
  }

  return `### KINETIX 3D ARCHITECTURAL SYNTHESIS BRIEF
**User Prompt:** "${p}"
**Scientific Domain:** ${scientificDomain}

**Architectural Directives:**
${architecturalDirectives.trim()}

**Strict Output Constraint:**
Return a complete, valid JSON object matching the schema. Write rich, clean ES6 Three.js sculpting code in \`builderCode\` creating 12 to 30 detailed sculpted sub-elements inside \`root\` (using \`utils.sculptSphere\`, \`utils.createTube\`, \`utils.createLathe\`, \`utils.createMaterial\`, \`utils.createParticleFlow\`) and ending with \`function update(dt, elapsed, params) { ... }\`. Also provide 3 to 5 accurate \`hotspots\`.
Every named part must be a separate mesh with a fitting shape (pulley = cylinder/torus with rope as a tube, frame = boxes, weight = box/cylinder). Never replace a part with a plain sphere.`;
}

const DEFAULT_GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
];

function getConfiguredModelCascade(): Array<{
  model: string;
  useThinking: boolean;
  useSchema: boolean;
  timeoutMs: number;
}> {
  const raw = (process.env.GEMINI_MODELS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const list = raw.length > 0 ? raw : DEFAULT_GEMINI_MODELS;
  return list.map((model) => ({
    model,
    useThinking: false,
    useSchema: !model.startsWith('gemma-'),
    // A full 3D scene is a large JSON payload; 14s was cutting working models off.
    timeoutMs: model.includes('lite') ? 70000 : 30000,
  }));
}

async function researchSubjectWithWebSearch(ai: GoogleGenAI, prompt: string): Promise<string> {
  const searchPrompt = `You are a Principal Scientific & Mechanical Illustrator. Use Google Search to research the real-world physical appearance, anatomy, engineering components, proportions, silhouettes, colors, and surface textures of: "${prompt}".

List a precise 12-to-20 part 3D sculptural breakdown so a Three.js artist can build an unmistakable, museum-grade 3D model (like an anatomical heart or cutaway engine):
1. Overall silhouette, bounding dimensions (approx 4 to 7 units wide/tall), and vertical/horizontal orientation.
2. Exact named structural components, how they connect physically, and their Three.js geometry primitives (sculptSphere, createLathe, createTube, createHelix, CylinderGeometry, TorusGeometry, ExtrudeGeometry).
3. Realistic material palette (hex colors, roughness, metalness, translucency; NO giant white glowing spheres!).
4. Dynamic motion/kinematics (how parts should animate in update(dt, elapsed, params)).`;

  const searchModels = ['gemini-3.8-flash', 'gemini-3.6-flash'];
  for (const m of searchModels) {
    try {
      const searchCall = ai.models.generateContent({
        model: m,
        contents: searchPrompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Web search timeout')), 5500)
      );
      const res = await Promise.race([searchCall, timeoutPromise]);
      const notes = (res.text ?? '').trim();
      if (notes.length > 80) {
        console.log(`[Physica360 Web Research] Grounded "${prompt}" via ${m} (${notes.length} chars).`);
        return notes.slice(0, 3200);
      }
    } catch (e: unknown) {
      const details = extractApiErrorDetails(e);
      console.warn(`[Physica360 Web Research] ${m} skipped (${details.httpStatus}): ${details.message}`);
    }
  }
  return '';
}

function evaluateBuilderQuality(code: string): {
  ok: boolean;
  score: number;
  meshCount: number;
  geometryTypes: number;
  reason?: string;
} {
  const trimmed = code.trim();
  if (trimmed.length < 800) {
    return {
      ok: false,
      score: Math.round((trimmed.length / 800) * 30),
      meshCount: 0,
      geometryTypes: 0,
      reason: `builderCode too short (${trimmed.length} < 800 chars)`,
    };
  }

  try {
    new Function(
      'THREE',
      'root',
      'params',
      'utils',
      `${trimmed}\nreturn typeof update === "function" ? update : null;`
    );
  } catch (err: unknown) {
    return {
      ok: false,
      score: 0,
      meshCount: 0,
      geometryTypes: 0,
      reason: err instanceof Error ? err.message : 'Invalid JS syntax',
    };
  }

  const meshMatches =
    trimmed.match(
      /new\s+THREE\.Mesh\b|utils\.(?:sculptSphere|createTube|createLathe|createHelix|createParticleFlow)\b/g
    ) || [];
  const meshCount = meshMatches.length;

  const geomPatterns = [
    /\bBoxGeometry\b/,
    /\bCylinderGeometry\b/,
    /\bSphereGeometry\b/,
    /\bTorusGeometry\b/,
    /\bConeGeometry\b/,
    /\bTubeGeometry\b/,
    /\bLatheGeometry\b/,
    /\bExtrudeGeometry\b/,
    /\bPlaneGeometry\b/,
    /\bRingGeometry\b/,
    /\bIcosahedronGeometry\b/,
    /\bOctahedronGeometry\b/,
    /\bTorusKnotGeometry\b/,
    /utils\.sculptSphere\b/,
    /utils\.createTube\b/,
    /utils\.createLathe\b/,
    /utils\.createHelix\b/,
  ];
  const geometryTypes = geomPatterns.filter((rx) => rx.test(trimmed)).length;

  const sphereMatches =
    trimmed.match(/\bSphereGeometry\b|utils\.sculptSphere\b/g) || [];
  const sphereCount = sphereMatches.length;
  const mainlySingleSphere =
    (meshCount <= 2 && sphereCount >= 1) ||
    (sphereCount >= Math.max(1, meshCount - 1) && geometryTypes < 3);

  const hasUpdate = /function\s+update\s*\(/.test(trimmed);
  const score = Math.min(
    100,
    Math.round(
      Math.min(35, (trimmed.length / 2500) * 35) +
        Math.min(35, meshCount * 3.5) +
        Math.min(20, geometryTypes * 5) +
        (hasUpdate ? 10 : 0)
    )
  );

  if (meshCount < 5 || geometryTypes < 3 || mainlySingleSphere) {
    return {
      ok: false,
      score,
      meshCount,
      geometryTypes,
      reason: `Quality gate failed (chars=${trimmed.length}, meshes=${meshCount}, geomTypes=${geometryTypes}, spheres=${sphereCount})`,
    };
  }

  return { ok: true, score, meshCount, geometryTypes };
}

function validateGeneratedScenePayload(rawText: string): {
  valid: boolean;
  qualityScore: number;
  reason?: string;
} {
  try {
    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace <= firstBrace) {
      return { valid: false, qualityScore: 0, reason: 'No JSON object found' };
    }
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    const code = typeof parsed.builderCode === 'string' ? parsed.builderCode.trim() : '';
    const quality = evaluateBuilderQuality(code);
    if (quality.ok) {
      return { valid: true, qualityScore: quality.score };
    }
    return {
      valid: false,
      qualityScore: quality.score,
      reason: quality.reason,
    };
  } catch (err: unknown) {
    return {
      valid: false,
      qualityScore: 0,
      reason: err instanceof Error ? err.message : 'Invalid JSON or JS syntax',
    };
  }
}

async function generateWithRetry(ai: GoogleGenAI, prompt: string) {
  let lastError: unknown;
  const webResearchNotes = await researchSubjectWithWebSearch(ai, prompt);
  const basePrompt = expandUserPromptFor3DArchitect(prompt);
  const fittingPrimitiveRule =
    'Every named part must be a separate mesh with a fitting shape (pulley = cylinder/torus with rope as a tube, frame = boxes, weight = box/cylinder). Never replace a part with a plain sphere.';
  const detailedArchitecturalPrompt = webResearchNotes
    ? `${basePrompt}\n\n**WEB VISUAL RESEARCH & REAL-WORLD ANATOMY REFERENCE:**\n${webResearchNotes}\n\n**CRITICAL QUALITY RULES:**\n- Build EVERY part listed in the web visual research inside \`builderCode\` (at least 12 distinct sculpted meshes/tubes/lathes in \`root\`).\n- ${fittingPrimitiveRule}\n- NEVER create a single glowing white sphere! Keep \`emissiveIntensity\` <= 0.75 for organs, plants, and machines so bloom never washes out the silhouette.\n- Center the model cleanly around \`y = 2.5\` with total bounding size ~4-6 units.`
    : `${basePrompt}\n\n**CRITICAL QUALITY RULES:**\n- Build at least 12 distinct sculpted meshes/tubes/lathes in \`builderCode\`.\n- ${fittingPrimitiveRule}`;

  const cascade = getConfiguredModelCascade();
  for (const candidate of cascade) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const retryBoost =
          attempt === 1
            ? '\n\nIMPORTANT RETRY INSTRUCTION: Build every named part from fitting primitives; never use a single sphere as a placeholder.'
            : '';
        const promptText = candidate.useSchema
          ? `${detailedArchitecturalPrompt}${retryBoost}`
          : `${SYSTEM_INSTRUCTION}\n\n${detailedArchitecturalPrompt}${retryBoost}\n\nIMPORTANT: Return ONLY raw valid JSON (no markdown fences) containing keys: title, subtitle, category, explanation, funFact, equations (array of {label,formula,description}), controls (array of {key,label,unit,min,max,step,defaultValue}), hotspots (array of {id,number,label,role,description,position:[x,y,z],cameraPos:[x,y,z],lookAt:[x,y,z]}), cameraDistance (12), cameraHeight (5), showGrid (true), showStars (true), accentHex, secondaryHex, builderCode (ES6 Three.js string).`;

        const callPromise = ai.models.generateContent({
          model: candidate.model,
          contents: promptText,
          config: {
            ...(candidate.useSchema
              ? {
                  systemInstruction: SYSTEM_INSTRUCTION,
                  responseMimeType: 'application/json',
                  responseSchema: CUSTOM_3D_SCENE_SCHEMA,
                }
              : {}),
            ...(candidate.useThinking
              ? {
                  thinkingConfig: {
                    thinkingLevel: ThinkingLevel.LOW,
                  },
                }
              : {}),
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(Object.assign(new Error(`${candidate.model} request timed out after ${Math.round(candidate.timeoutMs / 1000)}s`), { status: 503 })),
            candidate.timeoutMs
          )
        );

        const response = await Promise.race([callPromise, timeoutPromise]);
        const check = validateGeneratedScenePayload(response.text ?? '');
        if (!check.valid) {
          console.warn(
            `[Physica360 AI] ${candidate.model} attempt ${attempt + 1} failed quality gate (${check.reason}); ${attempt === 0 ? 'retrying with primitive instruction' : 'cascading to next model'}.`
          );
          lastError = new Error(check.reason || 'Quality gate failed');
          continue;
        }
        return { response, modelUsed: candidate.model, qualityScore: check.qualityScore };
      } catch (err: unknown) {
        lastError = err;
        const details = extractApiErrorDetails(err);
        console.warn(
          `[Physica360 AI] ${candidate.model} failed (HTTP ${details.httpStatus}): ${details.message}`
        );
        if (details.httpStatus === 401 || details.httpStatus === 403) {
          throw err;
        }
        if (details.httpStatus === 400 || details.httpStatus === 429 || details.httpStatus === 404 || details.httpStatus === 503) {
          break;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }
  }

  throw lastError;
}

interface AuthRequest extends Request {
  authUser?: {
    uid: string;
    email: string;
    name: string;
    avatar: string;
  };
}

async function startServer() {
  if (IS_PROD) {
    const missing: string[] = [];
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
      missing.push('FIREBASE_SERVICE_ACCOUNT_JSON');
    }
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey || geminiKey === 'MY_GEMINI_API_KEY') {
      missing.push('GEMINI_API_KEY');
    }
    if (!process.env.OWNER_EMAILS?.trim()) {
      missing.push('OWNER_EMAILS');
    }
    if (missing.length > 0) {
      console.error(
        `[Physica360 Startup Error] Missing required production environment variable(s): ${missing.join(', ')}`
      );
    }
  }

  const { auth: adminAuth, db: firestoreDb } = initFirebaseAdmin();
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // CORS (strictly allow ALLOWED_ORIGINS; defaults to https://physica360.github.io + localhost in non-prod)
  const defaultAllowedOrigins = IS_PROD
    ? ['https://physica360.github.io']
    : ['https://physica360.github.io', 'http://localhost:3000', 'http://localhost:5173'];
  const envAllowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowedOriginSet = new Set(
    envAllowedOrigins.length > 0 ? envAllowedOrigins : defaultAllowedOrigins
  );

  app.use((req, res, next) => {
    const origin = req.headers.origin?.replace(/\/+$/, '');
    if (origin && allowedOriginSet.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Security headers + Google Sign-In COOP
  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://*.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com wss://*.firebaseio.com",
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://*.google.com",
        "worker-src 'self' blob:",
      ].join('; ')
    );
    next();
  });





  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY;
    res.json({
      ok: true,
      version: '2026-12-01-ai-cascade-fix',
      ai: {
        geminiKeyConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
        models: getConfiguredModelCascade().map((m) => m.model),
        nvidiaConfigured: Boolean(process.env.NVIDIA_API_KEY && (process.env.NVIDIA_API_KEY as string).length > 20),
      },
      firebase: Boolean(firestoreDb),
    });
  });

  const normalizePrompt = (p: string) => p.toLowerCase().trim().replace(/[^a-z0-9]/g, ' ');

  // Server-only Owner Emails from env (comma-separated, default empty)
  const OWNER_EMAIL_SET = new Set(
    (process.env.OWNER_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const isOwnerEmail = (em?: string | null) =>
    Boolean(em && OWNER_EMAIL_SET.has(em.trim().toLowerCase()));

  // In-memory sitemap cache (10 min TTL)
  let sitemapCache: { xml: string; expiresAt: number } | null = null;
  const invalidateSitemapCache = () => {
    sitemapCache = null;
  };

  async function verifyAuth(req: AuthRequest, res: Response, next: NextFunction) {
    const header = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match || !match[1]) {
      res.status(401).json({ error: 'Authentication required (missing Bearer token).' });
      return;
    }
    if (!adminAuth) {
      res.status(401).json({ error: 'Firebase Admin SDK is not configured on the server.' });
      return;
    }
    try {
      const decoded = await adminAuth.verifyIdToken(match[1]);
      if (!decoded.email || decoded.email_verified !== true) {
        res.status(401).json({ error: 'Verified email required.' });
        return;
      }
      req.authUser = {
        uid: decoded.uid,
        email: decoded.email,
        name: typeof decoded.name === 'string' ? decoded.name : decoded.email.split('@')[0],
        avatar: typeof decoded.picture === 'string' ? decoded.picture : '',
      };
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
  }

  function requireOwner(req: AuthRequest, res: Response, next: NextFunction) {
    if (!req.authUser || !isOwnerEmail(req.authUser.email)) {
      res.status(403).json({ error: 'Forbidden: Owner privileges required.' });
      return;
    }
    next();
  }

  async function writeAuditLog(action: string, targetId: string, actor: { uid: string; email: string }) {
    if (!firestoreDb) return;
    try {
      await firestoreDb.collection('auditLog').add({
        uid: actor.uid,
        email: actor.email,
        action,
        id: targetId,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('[KINETIX 3D AuditLog] Failed to write:', err);
    }
  }

  async function pingIndexNow(urlList: string[]) {
    const key = process.env.INDEXNOW_KEY?.trim();
    if (!key || urlList.length === 0) return;
    try {
      const host = new URL(SITE_URL).host;
      await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host,
          key,
          keyLocation: `${SITE_URL}/${key}.txt`,
          urlList,
        }),
      });
    } catch {
      // non-blocking
    }
  }

  // Authoritative user profile & credits endpoint (ONLY source of isOwner/plan/credits)
  app.get('/api/me', verifyAuth, async (req: AuthRequest, res) => {
    const authUser = req.authUser!;
    const isOwner = isOwnerEmail(authUser.email);

    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }

    try {
      const userRef = firestoreDb.collection('users').doc(authUser.uid);
      const snap = await userRef.get();
      const nowIso = new Date().toISOString();

      if (!snap.exists) {
        const newDoc = {
          uid: authUser.uid,
          email: authUser.email,
          name: authUser.name,
          avatar: authUser.avatar,
          plan: isOwner ? 'owner' : 'free',
          credits: isOwner ? 999999999 : 500,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await userRef.set(newDoc);
        res.json({
          uid: newDoc.uid,
          email: newDoc.email,
          name: newDoc.name,
          avatar: newDoc.avatar,
          plan: newDoc.plan,
          credits: newDoc.credits,
          isOwner,
        });
        return;
      }

      const data = snap.data() || {};
      const plan = isOwner ? 'owner' : (data.plan || 'free');
      const credits = isOwner ? 999999999 : (typeof data.credits === 'number' ? data.credits : 500);

      if (isOwner && (data.plan !== 'owner' || data.credits !== 999999999)) {
        await userRef.set({ plan: 'owner', credits: 999999999, updatedAt: nowIso }, { merge: true });
      }

      res.json({
        uid: authUser.uid,
        email: authUser.email,
        name: data.name || authUser.name,
        avatar: data.avatar || authUser.avatar,
        plan,
        credits,
        isOwner,
      });
    } catch (err) {
      console.error('[/api/me] Firestore error:', err);
      res.status(500).json({ error: 'Failed to load user profile.' });
    }
  });

  app.get('/api/user/simulations', verifyAuth, async (req: AuthRequest, res) => {
    if (!firestoreDb) {
      res.json({ simulations: [] });
      return;
    }
    try {
      const snap = await firestoreDb
        .collection('userSimulations')
        .where('uid', '==', req.authUser!.uid)
        .limit(30)
        .get();
      const simulations = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ simulations });
    } catch (err) {
      console.error('[GET /api/user/simulations]', err);
      res.status(500).json({ error: 'Failed to fetch saved simulations.' });
    }
  });

  app.post('/api/user/simulations', verifyAuth, async (req: AuthRequest, res) => {
    const { simulation } = req.body || {};
    if (!simulation || typeof simulation !== 'object' || !simulation.title) {
      res.status(400).json({ error: 'Missing simulation data' });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }
    try {
      const docId = String(simulation.id || `sim_${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
      const entry = {
        ...simulation,
        id: docId,
        uid: req.authUser!.uid,
        savedAt: new Date().toISOString(),
      };
      await firestoreDb.collection('userSimulations').doc(docId).set(entry, { merge: true });
      res.json({ ok: true, simulation: entry });
    } catch (err) {
      console.error('[POST /api/user/simulations]', err);
      res.status(500).json({ error: 'Failed to save simulation.' });
    }
  });

  // Public Catalog Routes (active docs only, CDN/browser cached)
  app.get('/api/admin/models', async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    if (!firestoreDb) {
      res.json({ models: [] });
      return;
    }
    try {
      const snap = await firestoreDb.collection('siteModels').where('active', '==', true).get();
      const models = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      res.json({ models });
    } catch (err) {
      console.error('[GET /api/admin/models]', err);
      res.json({ models: [] });
    }
  });

  // Owner-Only Admin Mutations (Firebase ID token + OWNER_EMAILS required)
  app.post('/api/admin/models', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    const { model } = req.body || {};
    if (!model || typeof model !== 'object') {
      res.status(400).json({ error: 'Invalid model payload.' });
      return;
    }
    const cleanTitle = typeof model.title === 'string' ? model.title.trim() : '';
    const cleanCode = typeof model.generatedCode === 'string' ? model.generatedCode : '';
    if (cleanTitle.length < 1 || cleanTitle.length > 120) {
      res.status(400).json({ error: 'Model title must be 1 to 120 characters.' });
      return;
    }
    if (cleanCode.length < 30 || cleanCode.length > 204800) {
      res.status(400).json({ error: 'Three.js builder code must be between 30 bytes and 200 KB.' });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }

    const rawId = typeof model.id === 'string' && model.id.trim() ? model.id.trim() : `admin-${toSlug(cleanTitle)}-${Date.now().toString(36)}`;
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    const slug = toSlug(typeof model.slug === 'string' && model.slug ? model.slug : cleanTitle) || id;
    const nowIso = new Date().toISOString();

    const rawThumb = typeof model.thumbnail === 'string' ? model.thumbnail.trim() : '';
    const allowedEntry: Record<string, unknown> = {
      id,
      slug,
      title: cleanTitle,
      subtitle: typeof model.subtitle === 'string' ? model.subtitle.slice(0, 260) : '',
      category: typeof model.category === 'string' ? model.category.slice(0, 60) : 'Engineering',
      archetype: 'custom_procedural',
      explanation: typeof model.explanation === 'string' ? model.explanation.slice(0, 4000) : '',
      funFact: typeof model.funFact === 'string' ? model.funFact.slice(0, 1000) : '',
      equations: Array.isArray(model.equations) ? model.equations.slice(0, 8) : [],
      controls: Array.isArray(model.controls) ? model.controls.slice(0, 6) : [],
      hotspots: Array.isArray(model.hotspots) ? model.hotspots.slice(0, 8) : [],
      cameraDistance: typeof model.cameraDistance === 'number' ? Math.min(50, Math.max(2, model.cameraDistance)) : 11,
      cameraHeight: typeof model.cameraHeight === 'number' ? Math.min(30, Math.max(0.5, model.cameraHeight)) : 4.2,
      theme: model.theme && typeof model.theme === 'object' ? model.theme : { accentHex: '#38BDF8', secondaryHex: '#A855F7', backgroundHex: '#06060C', showGrid: true, showStars: true },
      initialParams: model.initialParams && typeof model.initialParams === 'object' ? model.initialParams : { driveSpeed: 1.0, oscAmp: 1.0 },
      generatedCode: cleanCode,
      ...(rawThumb ? { thumbnail: rawThumb } : {}),
      isAdminAdded: true,
      active: true,
      createdAt: typeof model.createdAt === 'string' ? model.createdAt : nowIso,
      updatedAt: nowIso,
    };

    const docBytes = Buffer.byteLength(JSON.stringify(allowedEntry), 'utf8');
    if (docBytes > 800_000) {
      res.status(400).json({
        error: `Model document is too large (${Math.round(docBytes / 1024)} KB > 800 KB limit). Compress or use a smaller thumbnail.`,
      });
      return;
    }

    try {
      await firestoreDb.collection('siteModels').doc(id).set(allowedEntry, { merge: true });
      await writeAuditLog('upsert_model', id, req.authUser!);
      invalidateSitemapCache();
      void pingIndexNow([`${SITE_URL}/model/${slug}`, `${SITE_URL}/library`]);

      const snap = await firestoreDb.collection('siteModels').where('active', '==', true).get();
      const models = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, model: allowedEntry, models });
    } catch (err) {
      console.error('[POST /api/admin/models]', err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to save model to Firestore: ${detail}` });
    }
  });

  app.delete('/api/admin/models/:id', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) {
      res.status(400).json({ error: 'Invalid model id.' });
      return;
    }
    try {
      await firestoreDb.collection('siteModels').doc(id).delete();
      await writeAuditLog('delete_model', id, req.authUser!);
      invalidateSitemapCache();

      const snap = await firestoreDb.collection('siteModels').where('active', '==', true).get();
      const models = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, models });
    } catch (err) {
      console.error('[DELETE /api/admin/models]', err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to delete model: ${detail}` });
    }
  });

  // =========================================================================
  // Build Lab (Working Models) Admin & AI Analyzer Routes
  // =========================================================================
  app.get('/api/admin/working-models', async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    if (!firestoreDb) {
      res.json({ workingModels: [] });
      return;
    }
    try {
      const snap = await firestoreDb.collection('workingModels').where('active', '==', true).get();
      const workingModels = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      res.json({ workingModels });
    } catch (err) {
      console.error('[GET /api/admin/working-models]', err);
      res.json({ workingModels: [] });
    }
  });

  app.post('/api/admin/working-models/analyze', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    const { title = '', topic = 'Mechanics', classLevel = 'Class 10', notes = '', generatedCode = '' } = req.body || {};
    const cleanCode = typeof generatedCode === 'string' ? generatedCode.slice(0, 48000) : '';
    const cleanTitle = typeof title === 'string' ? title.trim() : '';

    const fallbackAnalysis = () => {
      const safeTitle = cleanTitle || 'Custom Science Working Model';
      return {
        title: safeTitle,
        subtitle: `Interactive 3D ${topic} Exhibition Rig`,
        topic,
        classLevel,
        classBand: classLevel === 'Class 11' || classLevel === 'Class 12' ? 'Class 11–12' : 'Class 8–10',
        estimatedCostInr: 650,
        costRangeLabel: '₹650',
        costTier: '500-1000',
        buildTimeMinutes: 120,
        buildTimeLabel: '2 hrs',
        buildTimeTier: 'quick',
        difficulty: 'Intermediate',
        summary: notes || `Hands-on ${topic.toLowerCase()} working model demonstrating core physical principles with real-time 3D inspection.`,
        explanation: notes || `This ${safeTitle} demonstrates ${topic.toLowerCase()} concepts through interactive parameter control and exploded 3D component inspection.`,
        funFact: `Students who build physical ${topic.toLowerCase()} models retain core exam concepts up to 2x longer than passive textbook reading.`,
        equations: [
          { label: 'Energy Conservation', formula: 'E_in = E_out + E_loss', description: 'Total energy input equals useful work plus thermal/frictional losses.' },
        ],
        controls: [
          { key: 'driveSpeed', label: 'Drive Speed', unit: '×', min: 0.2, max: 3.0, step: 0.1, defaultValue: 1.0 },
          { key: 'oscAmp', label: 'Amplitude / Load', unit: '×', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1.0 },
        ],
        hotspots: [
          { id: 'main-assembly', number: 1, label: 'Primary Assembly', role: 'Core Working Mechanism', description: 'Main functional hardware unit.', position: [0, 1.2, 0], cameraPos: [3.2, 2.4, 3.2], lookAt: [0, 1.0, 0], layerTag: 'outer' },
        ],
        howItWorks: {
          overview: `Analyzed from the 3D assembly: ${safeTitle} converts input energy into observable mechanical, electrical, or chemical output.`,
          physicsSteps: [
            { title: 'Input Stage', detail: 'Energy enters the primary actuator or sensor module.', linkedControlKey: 'driveSpeed', linkedLayer: 'outer' },
            { title: 'Core Transformation', detail: 'Internal components process the physical signal or force.', linkedControlKey: 'oscAmp', linkedLayer: 'internal' },
            { title: 'Observable Output', detail: 'Measurable motion, light, or chemical change is produced.', linkedLayer: 'field' },
          ],
          safetyNote: 'Inspect all wiring and mechanical joints before powering on for exhibition.',
        },
        partsList: [
          { name: 'Base Plinth & Mounting Hardware', spec: 'MDF / Acrylic', quantity: '1 set', estimatedInr: 180 },
          { name: 'Primary Actuator / Sensor Kit', spec: 'Lab-grade module', quantity: '1 set', estimatedInr: 320 },
          { name: 'Power Supply & Wiring', spec: '5V–12V DC + jumpers', quantity: '1 set', estimatedInr: 150 },
        ],
        troubleshooting: [
          { symptom: 'No response on power-up', cause: 'Loose ground or reversed polarity', fix: 'Verify common GND and supply polarity with a multimeter.' },
        ],
        buildSteps: [
          { stepNumber: 1, title: 'Mount Base & Frame', instruction: 'Secure the main structural supports onto the plinth.' },
          { stepNumber: 2, title: 'Install Core Components', instruction: 'Mount sensors, actuators, or glassware securely.' },
          { stepNumber: 3, title: 'Wire & Calibrate', instruction: 'Connect power leads and verify smooth motion.' },
        ],
        vivaQuestions: [
          { question: `What is the core scientific principle behind ${safeTitle}?`, answer: `It demonstrates ${topic.toLowerCase()} principles through controlled energy conversion and feedback.`, conceptTag: topic },
          { question: 'How can you improve the efficiency of this working model?', answer: 'Minimize friction, tighten electrical contacts, and calibrate sensor thresholds.', conceptTag: 'Optimization' },
        ],
      };
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.json({ ok: true, analysis: fallbackAnalysis(), source: 'heuristic' });
      return;
    }

    try {
      const prompt = `You are Build Lab AI for Physica360, an educational 3D science exhibition platform for Class 8-12 students in India.
Analyze the following Three.js 3D model code and metadata, and generate a complete, accurate WorkingModelProject JSON specification.

Title hint: ${cleanTitle || '(derive from code)'}
Topic: ${topic}
Class Level: ${classLevel}
Admin Notes: ${notes || '(none)'}

Three.js Code:
\`\`\`js
${cleanCode}
\`\`\`

Return STRICT JSON matching these exact keys:
{
  "title": "string (3-6 words)",
  "subtitle": "string (4-8 words)",
  "topic": "Energy" | "Chemistry" | "Robotics" | "Mechanics",
  "classLevel": "Class 8" | "Class 9" | "Class 10" | "Class 11" | "Class 12",
  "classBand": "string (e.g. Class 9–11)",
  "estimatedCostInr": number (realistic Indian student kit cost in INR, e.g. 550),
  "costRangeLabel": "string (e.g. ₹550)",
  "costTier": "under-500" | "500-1000" | "1000-2000" | "above-2000",
  "buildTimeMinutes": number,
  "buildTimeLabel": "string (e.g. 2 hrs)",
  "buildTimeTier": "quick" | "half-day" | "weekend",
  "difficulty": "Beginner" | "Intermediate" | "Advanced",
  "summary": "1-2 sentence student-friendly summary",
  "explanation": "2-3 sentence scientific explanation",
  "funFact": "1 interesting real-world engineering fact",
  "equations": [{ "label": "string", "formula": "string", "description": "string" }],
  "controls": [{ "key": "driveSpeed", "label": "string", "unit": "string", "min": 0.2, "max": 3.0, "step": 0.1, "defaultValue": 1.0 }],
  "hotspots": [{ "id": "string", "number": 1, "label": "string", "role": "string", "description": "string", "position": [0, 1.2, 0], "cameraPos": [3, 2, 3], "lookAt": [0, 1, 0], "layerTag": "outer" }],
  "howItWorks": {
    "overview": "string",
    "physicsSteps": [{ "title": "string", "detail": "string", "linkedLayer": "outer" | "internal" | "field" }],
    "safetyNote": "string"
  },
  "partsList": [{ "name": "string", "spec": "string", "quantity": "string", "estimatedInr": number }],
  "troubleshooting": [{ "symptom": "string", "cause": "string", "fix": "string" }],
  "buildSteps": [{ "stepNumber": 1, "title": "string", "instruction": "string" }],
  "vivaQuestions": [{ "question": "string", "answer": "string", "conceptTag": "string" }]
}
Inspect any \`params.<name>\` used in the code's \`update()\` function and include matching keys in \`controls\`. Include 3-4 parts, 3 buildSteps, 2-3 troubleshooting items, and 3-4 teacher vivaQuestions.`;

      const aiRes = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.35,
        },
      });
      const text = aiRes.text || '';
      const parsed = JSON.parse(text);
      res.json({ ok: true, analysis: parsed, source: 'gemini' });
    } catch (err) {
      console.error('[POST /api/admin/working-models/analyze]', err);
      res.json({ ok: true, analysis: fallbackAnalysis(), source: 'fallback' });
    }
  });

  app.post('/api/admin/working-models', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    const { workingModel } = req.body || {};
    if (!workingModel || typeof workingModel !== 'object') {
      res.status(400).json({ error: 'Invalid workingModel payload.' });
      return;
    }
    const cleanTitle = typeof workingModel.title === 'string' ? workingModel.title.trim() : '';
    const cleanCode = typeof workingModel.spec?.generatedCode === 'string' ? workingModel.spec.generatedCode : '';
    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      res.status(400).json({ error: 'Title must be 2 to 120 characters.' });
      return;
    }
    if (cleanCode.length < 30 || cleanCode.length > 204800) {
      res.status(400).json({ error: 'Three.js builder code must be between 30 bytes and 200 KB.' });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }

    const rawId = typeof workingModel.id === 'string' && workingModel.id.trim()
      ? workingModel.id.trim()
      : `wm-admin-${toSlug(cleanTitle)}-${Date.now().toString(36)}`;
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    const slug = toSlug(typeof workingModel.slug === 'string' && workingModel.slug ? workingModel.slug : cleanTitle) || id;
    const nowIso = new Date().toISOString();

    const docData: Record<string, unknown> = {
      ...workingModel,
      id,
      slug,
      title: cleanTitle,
      spec: {
        ...(workingModel.spec || {}),
        id,
        slug,
        title: cleanTitle,
        archetype: 'custom_procedural',
        generatedCode: cleanCode,
      },
      isAdminAdded: true,
      active: true,
      createdAt: typeof workingModel.createdAt === 'string' ? workingModel.createdAt : nowIso,
      updatedAt: nowIso,
    };

    const docBytes = Buffer.byteLength(JSON.stringify(docData), 'utf8');
    if (docBytes > 800_000) {
      res.status(400).json({
        error: `Document too large (${Math.round(docBytes / 1024)} KB > 800 KB). Use a smaller thumbnail.`,
      });
      return;
    }

    try {
      await firestoreDb.collection('workingModels').doc(id).set(docData, { merge: true });
      await writeAuditLog('upsert_working_model', id, req.authUser!);
      invalidateSitemapCache();
      const snap = await firestoreDb.collection('workingModels').where('active', '==', true).get();
      const workingModels = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, model: docData, workingModels });
    } catch (err) {
      console.error('[POST /api/admin/working-models]', err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to save working model: ${detail}` });
    }
  });

  app.delete('/api/admin/working-models/:id', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) {
      res.status(400).json({ error: 'Invalid working model id.' });
      return;
    }
    try {
      await firestoreDb.collection('workingModels').doc(id).delete();
      await writeAuditLog('delete_working_model', id, req.authUser!);
      invalidateSitemapCache();
      const snap = await firestoreDb.collection('workingModels').where('active', '==', true).get();
      const workingModels = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, workingModels });
    } catch (err) {
      console.error('[DELETE /api/admin/working-models]', err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to delete working model: ${detail}` });
    }
  });

  app.get('/api/admin/offers', async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    if (!firestoreDb) {
      res.json({ offers: DEFAULT_OFFERS });
      return;
    }
    try {
      const snap = await firestoreDb.collection('siteOffers').where('active', '==', true).get();
      const offers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ offers: offers.length > 0 ? offers : DEFAULT_OFFERS });
    } catch (err) {
      console.error('[GET /api/admin/offers]', err);
      res.json({ offers: DEFAULT_OFFERS });
    }
  });

  app.post('/api/admin/offers', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    const { offer } = req.body || {};
    const cleanTitle = typeof offer?.title === 'string' ? offer.title.trim() : '';
    if (cleanTitle.length < 1 || cleanTitle.length > 140) {
      res.status(400).json({ error: 'Offer title must be 1 to 140 characters.' });
      return;
    }
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }
    const rawId = typeof offer.id === 'string' && offer.id.trim() ? offer.id.trim() : `offer-${Date.now().toString(36)}`;
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
    const entry = {
      id,
      badge: typeof offer.badge === 'string' ? offer.badge.slice(0, 80) : 'SPECIAL OFFER',
      title: cleanTitle,
      subtitle: typeof offer.subtitle === 'string' ? offer.subtitle.slice(0, 240) : '',
      ctaText: typeof offer.ctaText === 'string' ? offer.ctaText.slice(0, 40) : 'Claim Offer',
      ctaAction: ['pricing', 'generator', 'library'].includes(offer.ctaAction) ? offer.ctaAction : 'pricing',
      accentColor: typeof offer.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(offer.accentColor) ? offer.accentColor : '#38BDF8',
      highlightTag: typeof offer.highlightTag === 'string' ? offer.highlightTag.slice(0, 24) : 'PRO',
      active: offer.active !== false,
      updatedAt: new Date().toISOString(),
    };

    try {
      await firestoreDb.collection('siteOffers').doc(id).set(entry, { merge: true });
      await writeAuditLog('upsert_offer', id, req.authUser!);

      const snap = await firestoreDb.collection('siteOffers').get();
      const offers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, offer: entry, offers });
    } catch (err) {
      console.error('[POST /api/admin/offers]', err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to save offer: ${detail}` });
    }
  });

  app.delete('/api/admin/offers/:id', verifyAuth, requireOwner, async (req: AuthRequest, res) => {
    if (!firestoreDb) {
      res.status(503).json({ error: 'Firestore database unavailable.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    try {
      await firestoreDb.collection('siteOffers').doc(id).delete();
      await writeAuditLog('delete_offer', id, req.authUser!);

      const snap = await firestoreDb.collection('siteOffers').get();
      const offers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ ok: true, offers });
    } catch (err) {
      console.error('[DELETE /api/admin/offers]', err);
      const detail = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Failed to delete offer: ${detail}` });
    }
  });

function synthesizeProceduralFallback(prompt: string) {
  const norm = normalizePrompt(prompt);
  const titleWords = prompt
    .split(' ')
    .filter(Boolean)
    .slice(0, 5)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
  const title = titleWords.length > 3 ? titleWords : 'Quantum Procedural Specimen';

  // Specific Archetype Fallback (Human Brain)
  if (norm.includes('brain') || norm.includes('cortex') || norm.includes('cerebr') || norm.includes('neuron')) {
    return {
      id: 'spec-human-brain',
      title: 'Human Brain & Synaptic Cortex',
      subtitle: '3D cerebral hemispheres with gyri, sulci, cerebellum, brainstem, and pulsing action potentials',
      category: 'Biology & Chemistry',
      archetype: 'human_brain',
      explanation:
        'The human brain contains approximately 86 billion neurons communicating across 100 trillion synaptic junctions. The convoluted cerebral cortex maximizes surface area for cognition, motor planning, and sensory integration, while the cerebellum coordinates fine motor dexterity.',
      funFact:
        'Despite accounting for only about 2% of total human body mass, the brain consumes more than 20% of the body’s total glucose and oxygen reserves at all times!',
      equations: [
        { label: 'Hodgkin-Huxley Membrane Potential', formula: 'C_m · (dV/dt) = -∑ I_ion + I_inj', description: 'Calculates the propagation of action potentials across neural axon membranes via voltage-gated ion channels.' },
        { label: 'Nernst Reversal Potential', formula: 'E_ion = (RT / zF) · ln([ion]_out / [ion]_in)', description: 'Governs the equilibrium electrochemical gradient driving sodium and potassium flux during depolarization.' },
      ],
      controls: [
        { key: 'synapticRate', label: 'Synaptic Firing Rate', unit: 'Hz', min: 8, max: 60, step: 2, defaultValue: 40 },
        { key: 'neurotransmitters', label: 'Neurotransmitter Density', unit: '%', min: 20, max: 100, step: 5, defaultValue: 85 },
      ],
      cameraDistance: 6.5,
      cameraHeight: 2.2,
      theme: { accentHex: '#818CF8', secondaryHex: '#EC4899', backgroundHex: '#080812', showGrid: false, showStars: true },
      initialParams: { synapticRate: 40, neurotransmitters: 85 },
      hotspots: [
        { id: 'frontal_lobe', number: 1, label: 'Frontal Cortex & Prefrontal Area', role: 'Executive Function & Motor Control', description: 'Responsible for decision making, reasoning, working memory, and primary motor output from the precentral gyrus.', position: [0, 3.2, 1.4], cameraPos: [0, 3.4, 4.5], lookAt: [0, 3.0, 1.0] },
        { id: 'longitudinal_fissure', number: 2, label: 'Longitudinal Cerebral Fissure', role: 'Hemispheric Separation & Falx Cerebri', description: 'Deep sagittal groove separating the left and right cerebral hemispheres, connected deep inside by the corpus callosum.', position: [0, 3.6, -0.2], cameraPos: [0, 5.2, 1.8], lookAt: [0, 2.5, 0] },
        { id: 'cerebellum', number: 3, label: 'Cerebellar Hemispheres & Folia', role: 'Motor Coordination & Timing', description: 'Foliated structure containing more than half of all neurons in the central nervous system, refining precision movements.', position: [0, 1.4, -1.3], cameraPos: [0, 1.6, -4.5], lookAt: [0, 1.5, -0.8] },
        { id: 'brainstem', number: 4, label: 'Brainstem (Pons & Medulla)', role: 'Autonomic Cardiorespiratory Center', description: 'Conducts vital ascending and descending motor pathways and regulates subconscious autonomic breathing and heart rate.', position: [0, 0.8, -0.2], cameraPos: [2.5, 0.8, 3.2], lookAt: [0, 1.0, 0] },
      ],
    };
  }

  const isJellyfish = /jellyfish|medusa|cnidar|octopus|squid|deep.?sea/i.test(prompt);
  const isEngine = /engine|v8|v6|piston|crankshaft|combustion|motor|turbopump|apollo/i.test(prompt);
  const isBotanical = /plant|flower|botan|leaf|leaves|tree|fern|chloroplast|xylem|shrub/i.test(prompt);
  const isBio = /bio|cell|mitochond|brain|dna|organ|virus|bacter|neuro|muscle|pancreas|kidney|liver|stomach|eye/i.test(prompt);
  const isAstro = /satellit|planet|orbit|galaxy|space|star|moon|solar|rocket|telescope|nebula|comet/i.test(prompt);
  const isEnergy = /quantum|cyclotron|laser|plasma|fusion|atom|magnet|nuclear|reactor|turbine|jet/i.test(prompt);

  const accentHex = isJellyfish ? '#22D3EE' : isEngine ? '#F97316' : isBotanical ? '#22C55E' : isBio ? '#EC4899' : isAstro ? '#8B5CF6' : isEnergy ? '#06B6D4' : '#3B82F6';
  const secondaryHex = isJellyfish ? '#A855F7' : isEngine ? '#38BDF8' : isBotanical ? '#FACC15' : isBio ? '#38BDF8' : isAstro ? '#F59E0B' : isEnergy ? '#F59E0B' : '#10B981';

  const generatedCode = isJellyfish
    ? `
      const jelly = new THREE.Group();
      jelly.position.set(0, 3.0, 0);
      root.add(jelly);
      const bellMat = utils.createMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.42, roughness: 0.15, transmission: 0.65, thickness: 1.4, opacity: 0.78, doubleSided: true });
      const bellPts = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const r = Math.sin(t * Math.PI * 0.56) * 1.65;
        const y = Math.cos(t * Math.PI * 0.52) * 1.15;
        bellPts.push([Math.max(0.02, r), y]);
      }
      const bell = utils.createLathe(bellPts, 48, bellMat);
      jelly.add(bell);
      const organMat = utils.createMaterial({ color: '#a855f7', emissive: '#9333ea', emissiveIntensity: 0.55, roughness: 0.25, opacity: 0.88 });
      for (let g = 0; g < 4; g++) {
        const angle = (g / 4) * Math.PI * 2;
        const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 14, 28), organMat);
        lobe.position.set(Math.cos(angle) * 0.42, 0.38, Math.sin(angle) * 0.42);
        lobe.rotation.x = Math.PI / 2;
        utils.tagLayer(lobe, 'internal');
        jelly.add(lobe);
      }
      const oralMat = utils.createMaterial({ color: '#f472b6', emissive: '#db2777', emissiveIntensity: 0.45, roughness: 0.3, opacity: 0.85 });
      const tentacles = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const pts = [];
        for (let k = 0; k <= 14; k++) {
          const t = k / 14;
          pts.push([Math.cos(a) * (0.35 + Math.sin(t * 6) * 0.14), 0.15 - t * 2.5, Math.sin(a) * (0.35 + Math.cos(t * 5) * 0.14)]);
        }
        const arm = utils.createTube(pts, 0.085, oralMat, { tubularSegments: 36, radialSegments: 10 });
        jelly.add(arm);
        tentacles.push({ mesh: arm, baseRot: a, phase: i * 0.9 });
      }
      const tentMat = utils.createMaterial({ color: '#38bdf8', emissive: '#06b6d4', emissiveIntensity: 0.5, roughness: 0.2, opacity: 0.78 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = 1.38;
        const pts = [];
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          pts.push([Math.cos(a) * (r - t * 0.25 + Math.sin(t * 7 + i) * 0.18), -0.05 - t * 3.1, Math.sin(a) * (r - t * 0.25 + Math.cos(t * 6 + i) * 0.18)]);
        }
        const tent = utils.createTube(pts, 0.028, tentMat, { tubularSegments: 32, radialSegments: 8 });
        jelly.add(tent);
        tentacles.push({ mesh: tent, baseRot: a, phase: i * 0.45 });
      }
      utils.createParticleFlow(70, { origin: [0, 2.2, 0], direction: [0, 0.35, 0], spread: 2.2, speed: 0.6, gravity: 0, size: 0.055, colorStart: '#38bdf8', colorEnd: '#c084fc', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        const pulse = Math.sin(elapsed * 2.6 * s);
        bell.scale.set(1 + pulse * 0.11 * amp, 1 - pulse * 0.12 * amp, 1 + pulse * 0.11 * amp);
        jelly.position.y = 3.0 + Math.sin(elapsed * 2.6 * s - 0.5) * 0.28 * amp;
        jelly.rotation.y += dt * 0.22 * s;
        tentacles.forEach((t, idx) => {
          t.mesh.rotation.z = Math.sin(elapsed * 2.2 * s + t.phase) * 0.09 * amp;
          t.mesh.rotation.x = Math.cos(elapsed * 1.9 * s + idx * 0.3) * 0.07 * amp;
        });
      }
    `
    : isEngine
    ? `
      const engine = new THREE.Group();
      engine.position.set(0, 2.4, 0);
      root.add(engine);
      const blockMat = utils.createMaterial({ color: '#475569', metalness: 0.78, roughness: 0.32, clearcoat: 0.3 });
      const chromeMat = utils.createMaterial({ color: '#e2e8f0', metalness: 0.94, roughness: 0.14 });
      const exhaustMat = utils.createMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.45, metalness: 0.75, roughness: 0.28 });
      const intakeMat = utils.createMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.42 });
      const crankcase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 3.2), blockMat);
      crankcase.position.y = -0.35;
      utils.tagLayer(crankcase, 'outer');
      engine.add(crankcase);
      const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.6, 20), chromeMat);
      crank.rotation.x = Math.PI / 2;
      crank.position.y = -0.35;
      utils.tagLayer(crank, 'internal');
      engine.add(crank);
      const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.2, 36), chromeMat);
      flywheel.rotation.x = Math.PI / 2;
      flywheel.position.set(0, -0.35, -1.85);
      engine.add(flywheel);
      const pistons = [];
      for (let bank = -1; bank <= 1; bank += 2) {
        const tilt = bank * (Math.PI / 4);
        const bankGroup = new THREE.Group();
        bankGroup.rotation.z = -tilt;
        engine.add(bankGroup);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 3.05), blockMat);
        head.position.set(0, 1.38, 0);
        utils.tagLayer(head, 'outer');
        bankGroup.add(head);
        for (let c = 0; c < 4; c++) {
          const z = -1.08 + c * 0.72;
          const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.15, 22, 1, true), utils.createMaterial({ color: '#64748b', metalness: 0.8, roughness: 0.25, opacity: 0.45, doubleSided: true }));
          sleeve.position.set(0, 0.62, z);
          bankGroup.add(sleeve);
          const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 22), chromeMat);
          piston.position.set(0, 0.6, z);
          utils.tagLayer(piston, 'internal');
          bankGroup.add(piston);
          pistons.push({ mesh: piston, phase: c * (Math.PI / 2) + (bank > 0 ? 0 : Math.PI * 0.25) });
          const pipe = utils.createTube([[bank * 0.45, 1.3, z], [bank * 1.15, 1.15, z], [bank * 1.25, 0.55, z - 0.15]], 0.09, exhaustMat, { tubularSegments: 16, radialSegments: 10 });
          bankGroup.add(pipe);
        }
      }
      const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 2.7), intakeMat);
      plenum.position.set(0, 1.48, 0);
      engine.add(plenum);
      const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.1, 24), chromeMat);
      blower.rotation.x = Math.PI / 2;
      blower.position.set(0, 1.82, 0.1);
      engine.add(blower);
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        flywheel.rotation.y += dt * 4.5 * s;
        crank.rotation.y += dt * 4.5 * s;
        pistons.forEach((p) => {
          p.mesh.position.y = 0.62 + Math.sin(elapsed * 7.5 * s + p.phase) * 0.32 * amp;
        });
        engine.rotation.y = Math.sin(elapsed * 0.35) * 0.25;
      }
    `
    : isBotanical
    ? `
      const plant = new THREE.Group();
      plant.position.set(0, 0.6, 0);
      root.add(plant);
      const potMat = utils.createMaterial({ color: '#c26d4b', roughness: 0.72, metalness: 0.05 });
      const pot = utils.createLathe([[0.01, 0], [0.85, 0], [1.12, 1.25], [1.22, 1.32], [1.16, 1.42], [0.98, 1.42], [0.95, 1.2]], 36, potMat);
      plant.add(pot);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.96, 0.16, 32), utils.createMaterial({ color: '#3b2416', roughness: 0.95 }));
      soil.position.y = 1.22;
      plant.add(soil);
      const stemMat = utils.createMaterial({ color: '#15803d', roughness: 0.45, clearcoat: 0.2 });
      const stem = utils.createTube([[0, 1.25, 0], [0.12, 2.2, 0.08], [-0.08, 3.25, -0.06], [0.05, 4.2, 0.02]], 0.1, stemMat, { tubularSegments: 32, radialSegments: 12 });
      plant.add(stem);
      const leafMat = utils.createMaterial({ color: '#22c55e', emissive: '#14532d', emissiveIntensity: 0.25, roughness: 0.32, clearcoat: 0.45, doubleSided: true });
      const leaves = [];
      for (let i = 0; i < 10; i++) {
        const t = 0.2 + (i / 10) * 0.75;
        const angle = i * 2.399;
        const leafGeo = utils.sculptSphere(0.65, 24, 18, (x, y, z) => [x * 1.55, y * 0.09, z * 0.62]);
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        const h = 1.45 + t * 2.6;
        leaf.position.set(Math.cos(angle) * 0.65, h, Math.sin(angle) * 0.65);
        leaf.rotation.y = -angle;
        leaf.rotation.z = -0.35 + t * 0.15;
        plant.add(leaf);
        leaves.push(leaf);
      }
      const petalMat = utils.createMaterial({ color: '#f43f5e', emissive: '#be123c', emissiveIntensity: 0.3, roughness: 0.28, doubleSided: true });
      const bloom = new THREE.Group();
      bloom.position.set(0.05, 4.35, 0.02);
      plant.add(bloom);
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        const petal = new THREE.Mesh(utils.sculptSphere(0.38, 20, 16, (x, y, z) => [x * 1.2, y * 0.12, z * 0.65]), petalMat);
        petal.position.set(Math.cos(a) * 0.42, 0.12, Math.sin(a) * 0.42);
        petal.rotation.y = -a;
        petal.rotation.z = 0.35;
        bloom.add(petal);
      }
      const pistil = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), utils.createMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.35, roughness: 0.4 }));
      bloom.add(pistil);
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        plant.rotation.y += dt * 0.2 * s;
        leaves.forEach((l, i) => {
          l.rotation.z = (-0.35 + i * 0.012) + Math.sin(elapsed * 1.8 * s + i) * 0.06 * amp;
        });
        bloom.scale.setScalar(1 + Math.sin(elapsed * 2.0 * s) * 0.05 * amp);
      }
    `
    : isBio
    ? `
      const group = new THREE.Group();
      group.position.set(0, 2.7, 0);
      root.add(group);
      const outerMat = utils.createMaterial({
        color: '${accentHex}',
        roughness: 0.22,
        clearcoat: 0.85,
        transmission: 0.38,
        thickness: 1.5,
        opacity: 0.72,
        doubleSided: true
      });
      const outerGeo = utils.sculptSphere(1.85, 64, 48, (x, y, z, nx, ny, nz) => {
        const stretchX = x * 1.45;
        const stretchY = y * 0.72;
        const stretchZ = z * 0.82;
        const fold = 1 + 0.08 * Math.sin(nx * 6 + ny * 4) * Math.cos(nz * 5);
        return [stretchX * fold, stretchY * fold, stretchZ * fold];
      });
      const membrane = new THREE.Mesh(outerGeo, outerMat);
      utils.tagLayer(membrane, 'outer');
      group.add(membrane);

      const innerMat = utils.createMaterial({ color: '#fb7185', emissive: '#9f1239', emissiveIntensity: 0.45, roughness: 0.35, clearcoat: 0.5 });
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const x = -1.9 + t * 3.8;
        const amp = Math.sin(t * Math.PI) * 0.65;
        pts.push([x, Math.sin(t * 24) * amp * 0.35, Math.cos(t * 18) * amp]);
      }
      const cristae = utils.createTube(pts, 0.12, innerMat, { tubularSegments: 80, radialSegments: 14 });
      utils.tagLayer(cristae, 'internal');
      group.add(cristae);

      const coreMat = utils.createMaterial({ color: '${secondaryHex}', emissive: '${secondaryHex}', emissiveIntensity: 0.9, roughness: 0.2, clearcoat: 0.9 });
      for (let k = 0; k < 5; k++) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), coreMat);
        node.position.set(-1.1 + k * 0.55, Math.sin(k * 1.4) * 0.25, Math.cos(k * 1.2) * 0.25);
        utils.tagLayer(node, 'internal');
        group.add(node);
      }
      utils.createParticleFlow(75, { origin: [0, 2.7, 0], direction: [0, 0.4, 0], spread: 1.5, speed: 0.9, gravity: 0, size: 0.06, colorStart: '#38bdf8', colorEnd: '#f43f5e', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        group.rotation.y += dt * 0.35 * s;
        const pulse = 1 + Math.sin(elapsed * 2.4 * s) * 0.045 * amp;
        group.scale.setScalar(pulse);
      }
    `
    : isAstro
    ? `
      const sys = new THREE.Group();
      sys.position.set(0, 2.7, 0);
      root.add(sys);
      const starMat = utils.createMaterial({ color: '${secondaryHex}', emissive: '${secondaryHex}', emissiveIntensity: 1.6, roughness: 0.3, texture: 'solar_plasma' });
      const core = new THREE.Mesh(utils.sculptSphere(1.25, 56, 44, (x,y,z,nx,ny,nz) => {
        const f = 1 + 0.03 * Math.sin(nx*12+ny*9)*Math.cos(nz*10);
        return [x*f, y*f, z*f];
      }), starMat);
      sys.add(core);
      const coronaMat = utils.createMaterial({ color: '${accentHex}', emissive: '${accentHex}', emissiveIntensity: 0.8, opacity: 0.25, transparent: true, doubleSided: true });
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.52, 40, 32), coronaMat);
      utils.tagLayer(halo, 'field');
      sys.add(halo);
      const ringMat = utils.createMaterial({ color: '#c084fc', emissive: '#7c3aed', emissiveIntensity: 0.95, opacity: 0.68, doubleSided: true });
      const disk = new THREE.Mesh(new THREE.RingGeometry(1.85, 3.4, 72), ringMat);
      disk.rotation.x = Math.PI / 2 - 0.25;
      sys.add(disk);
      const moons = [];
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.06, 24, 18), utils.createMaterial({ color: '#38bdf8', texture: i === 0 ? 'mars_craters' : 'earth_continents', roughness: 0.5 }));
        sys.add(m);
        moons.push({ mesh: m, r: 2.3 + i * 0.9, speed: 1.2 - i * 0.3 });
      }
      utils.createParticleFlow(90, { origin: [0, 2.7, 0], direction: [1, 0.2, 0], spread: 1.8, speed: 2.5, gravity: 0, size: 0.05, colorStart: '#fde047', colorEnd: '#8b5cf6', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        core.rotation.y += dt * 0.5 * s;
        disk.rotation.z += dt * 0.3 * s;
        moons.forEach((m, idx) => {
          const a = elapsed * m.speed * s + idx * 2.1;
          m.mesh.position.set(Math.cos(a) * m.r, Math.sin(a * 0.7) * 0.35, Math.sin(a) * m.r);
        });
      }
    `
    : `
      const rig = new THREE.Group();
      root.add(rig);
      const baseMat = utils.createMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.88, texture: 'brushed_metal' });
      const copperMat = utils.createMaterial({ color: '#d97706', roughness: 0.22, metalness: 0.92, texture: 'copper_coil' });
      const chromeMat = utils.createMaterial({ color: '#f8fafc', roughness: 0.08, metalness: 0.98, texture: 'polished_chrome' });
      const plasmaMat = utils.createMaterial({ color: '${accentHex}', emissive: '${accentHex}', emissiveIntensity: 1.8, roughness: 0.2, clearcoat: 0.8 });
      const pedestal = utils.createLathe([[2.6, 0], [2.4, 0.3], [1.8, 0.48], [1.4, 0.65]], 36, baseMat);
      rig.add(pedestal);
      const rotor = new THREE.Group();
      rotor.position.set(0, 2.65, 0);
      rig.add(rotor);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 2), plasmaMat);
      utils.tagLayer(core, 'internal');
      rotor.add(core);
      const coil = utils.createHelix(1.55, 2.8, 7, 0.075, copperMat);
      coil.position.set(0, 2.65, 0);
      utils.tagLayer(coil, 'outer');
      rig.add(coil);
      const gimbal = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.09, 16, 64), chromeMat);
      gimbal.rotation.x = Math.PI / 3;
      rotor.add(gimbal);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const strut = utils.createTube([[Math.cos(a)*2.2, 0.5, Math.sin(a)*2.2], [Math.cos(a)*2.25, 2.65, Math.sin(a)*2.25], [Math.cos(a)*1.4, 4.3, Math.sin(a)*1.4]], 0.08, chromeMat);
        rig.add(strut);
      }
      utils.createParticleFlow(85, { origin: [0, 2.65, 0], direction: [0, 1, 0], spread: 0.8, speed: 2.8, gravity: 0, size: 0.06, colorStart: '#38bdf8', colorEnd: '#8b5cf6', linkedParam: 'particleRate' });
      function update(dt, elapsed, params) {
        const s = params.driveSpeed ?? 1.0;
        const amp = params.oscAmp ?? 0.8;
        rotor.rotation.y += dt * 1.1 * s;
        gimbal.rotation.z += dt * 0.7 * s;
        core.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.08 * amp);
      }
    `;

  return {
    id: `ai-proc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    subtitle: `Synthesized 3D scientific model of ${prompt}`,
    category: isBio ? 'Biology & Chemistry' : isAstro ? 'Space & Rockets' : isEnergy ? 'Optics & Energy' : 'Mechanics',
    archetype: 'custom_procedural',
    explanation: `Interactive 3D simulation model synthesized for "${prompt}". Features sculpted WebGL2 geometry, physically based materials, interactive control parameters, and particle flow visualization.`,
    funFact: `Interactive 3D scientific models increase spatial retention by allowing learners to dissect layers and test variables directly.`,
    equations: [
      { label: 'Kinetic Equilibrium', formula: 'd²r/dt² + γ(dr/dt) + ω₀²r = F(t)/m', description: 'Governing equation of motion with damping and driving potential' },
      { label: 'Flux Density', formula: 'Φ = ∮ B · dA = const', description: 'Conservative field flux continuity across the specimen boundary' },
    ],
    controls: [
      { key: 'driveSpeed', label: 'Drive Velocity', unit: '×', min: 0.1, max: 3.0, step: 0.1, defaultValue: 1.0 },
      { key: 'oscAmp', label: 'Field Amplitude', unit: 'AU', min: 0.1, max: 2.0, step: 0.05, defaultValue: 0.8 },
      { key: 'particleRate', label: 'Flux Intensity', unit: '%', min: 10, max: 100, step: 5, defaultValue: 65 },
    ],
    hotspots: [
      {
        id: 'primary-core',
        number: 1,
        label: title,
        role: 'Primary Specimen Core',
        description: `Sculpted central assembly for ${prompt}. Use Dissect & Slice to examine internal layers.`,
        position: [0, 2.7, 0.8],
        cameraPos: [4.2, 4.0, 5.2],
        lookAt: [0, 2.7, 0],
      },
      {
        id: 'flux-envelope',
        number: 2,
        label: 'Dynamic Field / Membrane',
        role: 'Outer Boundary Layer',
        description: 'Physical surface shell interacting dynamically with real-time particle flux.',
        position: [1.5, 3.2, 0.2],
        cameraPos: [5.5, 4.5, 3.8],
        lookAt: [0, 2.7, 0],
      },
    ],
    cameraDistance: 10.5,
    cameraHeight: 4.2,
    theme: {
      accentHex,
      secondaryHex,
      backgroundHex: '#06060C',
      showGrid: true,
      showStars: true,
    },
    initialParams: { driveSpeed: 1.0, oscAmp: 0.8, particleRate: 65 },
    generatedCode,
    proceduralBlueprint: {
      parts: [],
      telemetryLabels: {
        energyLabel: 'Flux Energy',
        energyUnit: 'kJ',
        velocityLabel: 'Angular Vel',
        velocityUnit: 'rad/s',
        forceLabel: 'Field Tension',
        forceUnit: 'kN',
        customLabel: '3D Nodes',
        customUnit: 'active',
      },
    },
    isAiGenerated: true,
    sourcePrompt: prompt,
  };
}

  // Sliding-window rate limiter per IP and per uid for /api/simulate
  const simRateBuckets = new Map<string, number[]>();
  function checkRateLimit(key: string, maxReq: number, windowMs: number): boolean {
    const now = Date.now();
    const arr = (simRateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= maxReq) {
      simRateBuckets.set(key, arr);
      return false;
    }
    arr.push(now);
    simRateBuckets.set(key, arr);
    return true;
  }

  app.post('/api/simulate', verifyAuth, async (req: AuthRequest, res) => {
    try {
    const authUser = req.authUser!;
    const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    if (!checkRateLimit(`ip:${clientIp}`, 20, 60_000) || !checkRateLimit(`uid:${authUser.uid}`, 12, 60_000)) {
      res.status(429).json({ error: 'Too many generation requests. Please wait a minute and try again.' });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt || prompt.length < 3) {
      res.status(400).json({
        error: 'Please enter a science or physics concept (at least 3 characters).',
      });
      return;
    }
    if (prompt.length > 400) {
      res.status(400).json({
        error: 'Prompt is too long. Please keep descriptions under 400 characters.',
      });
      return;
    }

    // SMART CACHE (v4) in Firestore: Cache hits consume ZERO credits & must pass quality gate
    const cacheKey = `v4:${normalizePrompt(prompt)}`;
    const cacheDocId = Buffer.from(cacheKey).toString('base64url').slice(0, 120);
    if (firestoreDb) {
      try {
        const cacheSnap = await firestoreDb.collection('simCache').doc(cacheDocId).get();
        const cacheData = cacheSnap.exists ? cacheSnap.data() : null;
        const cachedSpec = cacheData?.spec ?? null;
        const cachedModel = typeof cacheData?.modelUsed === 'string' ? cacheData.modelUsed : '';
        const qualityCheck =
          cachedSpec && typeof cachedSpec.generatedCode === 'string'
            ? evaluateBuilderQuality(cachedSpec.generatedCode)
            : { ok: false };
        if (cachedSpec && cachedModel !== 'gemini-3.5-flash-lite' && qualityCheck.ok) {
          console.log(`[Physica360 Cache] Zero credits used! Serving "${prompt}" from Firestore v4 cache (${cachedModel}).`);
          res.json({ spec: cachedSpec, cached: true });
          return;
        }
      } catch (cacheReadErr) {
        console.warn('[Physica360 Cache] Firestore read error:', cacheReadErr);
      }
    }

    // Server-side credit check (owners exempt)
    const userIsOwner = isOwnerEmail(authUser.email);
    if (!userIsOwner && firestoreDb) {
      const userSnap = await firestoreDb.collection('users').doc(authUser.uid).get();
      const userData = userSnap.data() || {};
      const currentCredits = typeof userData.credits === 'number' ? userData.credits : 500;
      if (currentCredits < 1) {
        res.status(402).json({ error: 'Insufficient credits. Please upgrade your plan to continue generating 3D models.' });
        return;
      }
    }

    const ai = getGeminiClient();
    let spec: any = null;
    let modelUsed = '';
    let qualityScore = 0;
    let aiText = '';

    if (ai) {
      try {
        const result = await generateWithRetry(ai, prompt);
        aiText = result.response.text ?? '';
        modelUsed = result.modelUsed;
        qualityScore = result.qualityScore;
      } catch (geminiErr: unknown) {
        const details = extractApiErrorDetails(geminiErr);
        console.warn(`[Physica360 AI] Gemini synthesis failed (${details.httpStatus}): ${details.message}`);
      }
    }

    if (!aiText.trim()) {
      const nvidiaResult = await generateWithNvidia(prompt);
      if (nvidiaResult) {
        aiText = nvidiaResult.text;
        modelUsed = nvidiaResult.model;
        console.log(`[Physica360 AI] Falling back to NVIDIA ${nvidiaResult.model}`);
      }
    }

    if (aiText.trim()) {
      try {
        let rawText = aiText
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const firstBrace = rawText.indexOf('{');
        const lastBrace = rawText.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
          rawText = rawText.slice(firstBrace, lastBrace + 1);
        }
        if (rawText) {
          console.log(`[KINETIX 3D] Synthesized "${prompt}" using model: ${modelUsed}`);
          const parsed = JSON.parse(rawText);
          const initialParams: Record<string, number> = {};
          const controls = Array.isArray(parsed.controls) ? parsed.controls.slice(0, 4) : [];
          for (const ctrl of controls) {
            if (ctrl && typeof ctrl.key === 'string' && typeof ctrl.defaultValue === 'number') {
              initialParams[ctrl.key] = ctrl.defaultValue;
            }
          }

          const parts = Array.isArray(parsed.parts)
            ? parsed.parts.slice(0, 20).map((p: Record<string, unknown>, idx: number) => ({
                name: typeof p.name === 'string' ? p.name : `Part ${idx + 1}`,
                geometry: typeof p.geometry === 'string' ? p.geometry : 'sphere',
                position: toVec3(p.position, [0, 2.5, 0]),
                rotation: toVec3(p.rotation, [0, 0, 0]),
                scale: toVec3(p.scale, [1, 1, 1]),
                color:
                  typeof p.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.color)
                    ? p.color
                    : '#F4B678',
                emissive:
                  typeof p.emissive === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.emissive)
                    ? p.emissive
                    : undefined,
                emissiveIntensity:
                  typeof p.emissiveIntensity === 'number' ? p.emissiveIntensity : undefined,
                roughness: typeof p.roughness === 'number' ? p.roughness : 0.48,
                metalness: typeof p.metalness === 'number' ? p.metalness : 0.22,
                opacity: typeof p.opacity === 'number' ? p.opacity : 1.0,
                wireframe: Boolean(p.wireframe),
                surfaceTexture:
                  typeof p.surfaceTexture === 'string' ? p.surfaceTexture : 'none',
                animation:
                  typeof p.animationType === 'string' && p.animationType !== 'none'
                    ? {
                        type: p.animationType,
                        axis:
                          p.animationAxis === 'x' || p.animationAxis === 'z'
                            ? p.animationAxis
                            : 'y',
                        speed: typeof p.animationSpeed === 'number' ? p.animationSpeed : 0.8,
                        amplitude:
                          typeof p.animationAmplitude === 'number' ? p.animationAmplitude : 0.35,
                        orbitRadius:
                          typeof p.orbitRadius === 'number' ? p.orbitRadius : undefined,
                        orbitTilt: typeof p.orbitTilt === 'number' ? p.orbitTilt : 0,
                        linkedParam:
                          typeof p.linkedParam === 'string' ? p.linkedParam : undefined,
                      }
                    : undefined,
              }))
            : [];

          const emitters = Array.isArray(parsed.emitters)
            ? parsed.emitters.slice(0, 3).map((em: Record<string, unknown>, idx: number) => ({
                name: typeof em.name === 'string' ? em.name : `Emitter ${idx + 1}`,
                style: typeof em.style === 'string' ? em.style : 'sparks',
                origin: toVec3(em.origin, [0, 2.0, 0]),
                direction: toVec3(em.direction, [0, 1, 0]),
                spread: typeof em.spread === 'number' ? em.spread : 0.6,
                speed: typeof em.speed === 'number' ? em.speed : 3.5,
                gravity: typeof em.gravity === 'number' ? em.gravity : 4.5,
                colorStart:
                  typeof em.colorStart === 'string' && /^#[0-9A-Fa-f]{6}$/.test(em.colorStart)
                    ? em.colorStart
                    : '#FEF08A',
                colorEnd:
                  typeof em.colorEnd === 'string' && /^#[0-9A-Fa-f]{6}$/.test(em.colorEnd)
                    ? em.colorEnd
                    : '#EA580C',
                count: typeof em.count === 'number' ? em.count : 75,
                size: typeof em.size === 'number' ? em.size : 0.14,
                linkedParam:
                  typeof em.linkedParam === 'string' ? em.linkedParam : undefined,
              }))
            : [];

          const hotspots = Array.isArray(parsed.hotspots)
            ? parsed.hotspots.slice(0, 6).map((h: Record<string, unknown>, idx: number) => ({
                id: typeof h.id === 'string' ? h.id : `pin-${idx + 1}`,
                number: typeof h.number === 'number' ? h.number : idx + 1,
                label: typeof h.label === 'string' ? h.label : `Part ${idx + 1}`,
                role: typeof h.role === 'string' ? h.role : 'Component',
                description: typeof h.description === 'string' ? h.description : '',
                position: toVec3(h.position, [0, 2.5, 0]),
                cameraPos: toVec3(h.cameraPos, [4, 4.5, 5]),
                lookAt: toVec3(h.lookAt, [0, 2.5, 0]),
              }))
            : [];

          const builderCode =
            typeof parsed.builderCode === 'string' && parsed.builderCode.trim().length > 20
              ? parsed.builderCode.trim()
              : undefined;

          spec = {
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: parsed.title || 'Custom 3D Model',
            subtitle: parsed.subtitle || prompt,
            category: parsed.category || 'Space & Rockets',
            archetype: 'custom_procedural',
            explanation:
              parsed.explanation ||
              'Custom interactive 3D model synthesized live from your prompt.',
            funFact:
              typeof parsed.funFact === 'string' && parsed.funFact.trim()
                ? parsed.funFact.trim()
                : undefined,
            equations: Array.isArray(parsed.equations) ? parsed.equations.slice(0, 3) : [],
            controls,
            hotspots,
            cameraDistance:
              typeof parsed.cameraDistance === 'number'
                ? Math.min(22, Math.max(8, parsed.cameraDistance))
                : 12.0,
            cameraHeight:
              typeof parsed.cameraHeight === 'number'
                ? Math.min(13, Math.max(2.5, parsed.cameraHeight))
                : 5.2,
            theme: {
              accentHex: /^#[0-9A-Fa-f]{6}$/.test(parsed.accentHex || '')
                ? parsed.accentHex
                : '#8B5CF6',
              secondaryHex: /^#[0-9A-Fa-f]{6}$/.test(parsed.secondaryHex || '')
                ? parsed.secondaryHex
                : '#38BDF8',
              backgroundHex: '#06060C',
              showGrid: Boolean(parsed.showGrid),
              showStars: Boolean(parsed.showStars),
            },
            initialParams,
            generatedCode: builderCode,
            proceduralBlueprint: {
              parts,
              emitters,
              telemetryLabels: {
                energyLabel: 'Energy',
                energyUnit: parsed.telemetryEnergyUnit || 'J',
                velocityLabel: 'Speed',
                velocityUnit: parsed.telemetryVelocityUnit || 'm/s',
                forceLabel: 'Force',
                forceUnit: parsed.telemetryForceUnit || 'N',
                customLabel: parsed.telemetryCustomLabel || '3D Parts',
                customUnit: parsed.telemetryCustomUnit || 'meshes',
              },
            },
            isAiGenerated: true,
            sourcePrompt: prompt,
          };
        }
      } catch (parseErr) {
        console.warn('[Physica360 AI] Could not parse model JSON:', parseErr);
      }
    }

    const finalQuality =
      spec && typeof spec.generatedCode === 'string'
        ? evaluateBuilderQuality(spec.generatedCode)
        : { ok: false, score: 0, reason: 'No generated model' };

    if (!spec || !finalQuality.ok) {
      const reason = !spec
        ? ai
          ? 'Every Gemini model call failed'
          : 'GEMINI_API_KEY is missing on the server'
        : `Generated model failed the quality gate (score ${finalQuality.score})`;
      console.warn(
        `[Physica360 AI] Rejecting response for "${prompt}" (model=${modelUsed || 'none'}, quality=${finalQuality.score}, ok=${finalQuality.ok}, reason=${reason})`
      );
      res.status(503).json({
        error: 'quality',
        message: `The 3D builder could not finish that model. ${reason}. Please try again, or rephrase the prompt.`,
        detail: { reason, model: modelUsed || null, quality: finalQuality.score, aiConfigured: Boolean(ai) },
      });
      return;
    }

    // Store ONLY verified high-quality AI blueprints in Firestore simCache & transactionally decrement user credits
    if (firestoreDb) {
      try {
        await firestoreDb.collection('simCache').doc(cacheDocId).set({
          cacheKey,
          spec,
          modelUsed,
          qualityScore: qualityScore || finalQuality.score,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      } catch (cacheErr) {
        console.warn('Failed to cache simulation in Firestore:', cacheErr);
      }
    }

    if (!userIsOwner && firestoreDb) {
      try {
        const userRef = firestoreDb.collection('users').doc(authUser.uid);
        await firestoreDb.runTransaction(async (tx) => {
          const doc = await tx.get(userRef);
          const data = doc.data() || { uid: authUser.uid, email: authUser.email, plan: 'free', credits: 500 };
          const nextCredits = Math.max(0, (typeof data.credits === 'number' ? data.credits : 500) - 1);
          tx.set(userRef, { ...data, credits: nextCredits, updatedAt: new Date().toISOString() }, { merge: true });
        });
      } catch (txErr) {
        console.warn('Credit decrement transaction warning:', txErr);
      }
    }

    res.json({ spec, cached: false, fallback: false, modelUsed, qualityScore: finalQuality.score });
    } catch (err: unknown) {
      const details = extractApiErrorDetails(err);
      console.error('[KINETIX 3D /api/simulate] Error:', details.message);
      res.status(details.httpStatus).json({
        error: details.message,
        code: details.code,
      });
    }
  });

  // Return real JSON 404 for unknown /api/* routes (never swallow into SPA fallback)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Helper to fetch active Firestore siteModels for SEO routes & per-route meta injection
  async function getActiveSiteModelsForSeo(): Promise<Array<any>> {
    if (!firestoreDb) return [];
    try {
      const snap = await firestoreDb.collection('siteModels').where('active', '==', true).get();
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch {
      return [];
    }
  }

  // Search Engine & AI Discovery Files (served BEFORE static & SPA fallback)
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (_req, res) => {
    const now = Date.now();
    if (sitemapCache && sitemapCache.expiresAt > now) {
      res.type('application/xml').send(sitemapCache.xml);
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const adminModels = await getActiveSiteModelsForSeo();
    const urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string; image?: string; imageTitle?: string }> = [
      { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0', image: `${SITE_URL}/og-default.jpg`, imageTitle: 'Physica360 3D Model Explainer Studio' },
      { loc: `${SITE_URL}/library`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${SITE_URL}/pricing`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${SITE_URL}/for-institutes`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
      { loc: `${SITE_URL}/learn`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
      { loc: `${SITE_URL}/docs`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/create`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/studio`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
      { loc: `${SITE_URL}/about`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
      { loc: `${SITE_URL}/support`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
      { loc: `${SITE_URL}/privacy`, lastmod: today, changefreq: 'yearly', priority: '0.3' },
      { loc: `${SITE_URL}/terms`, lastmod: today, changefreq: 'yearly', priority: '0.3' },
    ];
    for (const t of TOPICS) {
      urls.push({
        loc: `${SITE_URL}/topics/${t.slug}`,
        lastmod: today,
        changefreq: 'weekly',
        priority: '0.85',
      });
    }
    for (const g of LEARN_GUIDES) {
      urls.push({
        loc: `${SITE_URL}/learn/${g.slug}`,
        lastmod: today,
        changefreq: 'monthly',
        priority: '0.8',
      });
    }
    for (const p of SEO_CATALOG) {
      urls.push({
        loc: `${SITE_URL}/model/${p.slug}`,
        lastmod: today,
        changefreq: 'monthly',
        priority: '0.85',
        image: `${SITE_URL}${p.ogImagePath}`,
        imageTitle: p.title,
      });
    }
    for (const m of adminModels) {
      const slug = m.slug || toSlug(m.title || m.id);
      const lastmod = typeof m.updatedAt === 'string' ? m.updatedAt.slice(0, 10) : today;
      const img =
        typeof m.thumbnail === 'string' && !m.thumbnail.startsWith('data:')
          ? m.thumbnail.startsWith('http')
            ? m.thumbnail
            : `${SITE_URL}${m.thumbnail.startsWith('/') ? m.thumbnail : `/${m.thumbnail}`}`
          : undefined;
      urls.push({
        loc: `${SITE_URL}/model/${slug}`,
        lastmod,
        changefreq: 'weekly',
        priority: '0.8',
        image: img,
        imageTitle: m.title,
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${
            u.image
              ? `\n    <image:image>\n      <image:loc>${escapeXml(u.image)}</image:loc>${
                  u.imageTitle ? `\n      <image:title>${escapeXml(u.imageTitle)}</image:title>` : ''
                }\n    </image:image>`
              : ''
          }\n  </url>`
      )
      .join('\n')}\n</urlset>\n`;
    sitemapCache = { xml, expiresAt: now + 10 * 60 * 1000 };
    res.type('application/xml').send(xml);
  });

  app.get('/llms.txt', async (_req, res) => {
    const adminModels = await getActiveSiteModelsForSeo();
    const allModels = [
      ...SEO_CATALOG.map((p) => ({
        title: p.title,
        slug: p.slug,
        category: p.category,
        subtitle: p.subtitle,
      })),
      ...adminModels.map((m) => ({
        title: m.title,
        slug: m.slug || toSlug(m.title || m.id),
        category: m.category || 'Engineering',
        subtitle: m.subtitle || 'Interactive procedural 3D exhibit',
      })),
    ];

    const byCat = new Map<string, typeof allModels>();
    for (const item of allModels) {
      const list = byCat.get(item.category) || [];
      list.push(item);
      byCat.set(item.category, list);
    }

    let md = `# Physica360\n\n> Interactive WebGL2 3D model explainer for physics, human anatomy, space, and engineering, plus Gemini-powered custom 3D model synthesis.\n\n## Main pages\n\n- [Home](${SITE_URL}/): Interactive 3D science & engineering studio landing page\n- [3D Model Library](${SITE_URL}/library): Browse all ${allModels.length} interactive 3D exhibits\n- [AI 3D Studio](${SITE_URL}/create): Generate custom interactive 3D models from text prompts\n- [Interactive 3D Sandbox](${SITE_URL}/studio): Fullscreen WebGL2 simulation viewport with dissect & parameter controls\n- [About Physica360](${SITE_URL}/about): Mission, educational standards, and contact information\n\n## Topics\n\n`;
    for (const t of TOPICS) {
      md += `- [${t.name}](${SITE_URL}/topics/${t.slug}): ${t.description}\n`;
    }
    md += `\n## Study Guides\n\n`;
    for (const g of LEARN_GUIDES) {
      md += `- [${g.title}](${SITE_URL}/learn/${g.slug}): ${g.description}\n`;
    }
    md += `\n## Models\n\n`;
    for (const [cat, items] of byCat.entries()) {
      md += `### ${cat}\n\n`;
      for (const m of items) {
        md += `- [${m.title}](${SITE_URL}/model/${m.slug}): ${m.subtitle}\n`;
      }
      md += '\n';
    }
    md += `## Optional\n\n- [Full LLM Catalog](${SITE_URL}/llms-full.txt): Detailed educational explanations and equations for all 3D models\n- [Sitemap](${SITE_URL}/sitemap.xml): XML sitemap of all public routes\n`;

    res.type('text/plain; charset=utf-8').send(md);
  });

  app.get('/llms-full.txt', async (_req, res) => {
    const adminModels = await getActiveSiteModelsForSeo();
    let md = `# Physica360 — Full Educational Catalog\n\n> Interactive WebGL2 3D physics, anatomy and engineering simulations, plus Gemini-powered custom 3D model generation.\n\n## Topics\n\n`;
    for (const t of TOPICS) {
      md += `### ${t.name}\n- URL: ${SITE_URL}/topics/${t.slug}\n- Overview: ${t.intro}\n\n`;
    }
    md += `## Study Guides\n\n`;
    for (const g of LEARN_GUIDES) {
      md += `### ${g.title}\n- URL: ${SITE_URL}/learn/${g.slug}\n- Summary: ${g.description}\n\n`;
    }
    md += `## 3D Models\n\n`;
    for (const p of SEO_CATALOG) {
      md += `### ${p.title}\n- URL: ${SITE_URL}/model/${p.slug}\n- Category: ${p.category}\n- Summary: ${p.subtitle}\n- Key Equation: ${p.keyEquation}\n- Explanation: ${p.explanation}\n\n`;
    }
    for (const m of adminModels) {
      const slug = m.slug || toSlug(m.title || m.id);
      md += `### ${m.title}\n- URL: ${SITE_URL}/model/${slug}\n- Category: ${m.category || 'Engineering'}\n- Summary: ${m.subtitle || ''}\n- Explanation: ${m.explanation || ''}\n\n`;
    }
    res.type('text/plain; charset=utf-8').send(md);
  });

  // Bing XML & IndexNow key verification routes
  app.get('/BingSiteAuth.xml', (_req, res, next) => {
    const bingUser = process.env.BING_SITE_AUTH_USER?.trim();
    if (!bingUser) {
      next();
      return;
    }
    res.type('application/xml').send(
      `<?xml version="1.0"?>\n<users>\n  <user>${escapeXml(bingUser)}</user>\n</users>\n`
    );
  });

  app.get('/:keyFile', (req, res, next) => {
    const key = process.env.INDEXNOW_KEY?.trim();
    if (key && req.params.keyFile === `${key}.txt`) {
      res.type('text/plain').send(key);
      return;
    }
    next();
  });

  // Per-route SEO HTML injector (for crawlers, link scrapers, and search console verification)
  async function injectRouteSeoHtml(
    rawHtml: string,
    reqPath: string
  ): Promise<{ html: string; isNotFound: boolean }> {
    const cleanPath = reqPath.split('?')[0].replace(/\/+$/, '') || '/';
    let extraModel:
      | {
          title: string;
          subtitle: string;
          category: string;
          explanation?: string;
          ogImagePath?: string;
          slug?: string;
        }
      | undefined;

    if (cleanPath.startsWith('/model/')) {
      const slug = decodeURIComponent(cleanPath.slice('/model/'.length));
      const preset = SEO_CATALOG.find((p) => p.slug === slug || p.id === slug);
      if (!preset) {
        const adminModels = await getActiveSiteModelsForSeo();
        const adminModel = adminModels.find(
          (m) => m.slug === slug || toSlug(m.title) === slug || m.id === slug
        );
        if (adminModel) {
          extraModel = {
            title: adminModel.title,
            subtitle: adminModel.subtitle || `Interactive 3D simulation of ${adminModel.title}`,
            category: adminModel.category || 'Engineering',
            explanation: adminModel.explanation,
            ogImagePath: typeof adminModel.thumbnail === 'string' ? adminModel.thumbnail : undefined,
            slug,
          };
        }
      }
    }

    const seo = resolveRouteSeo(cleanPath, SITE_URL, extraModel);
    const isNotFound = seo.robots.includes('noindex') && cleanPath !== '/admin';
    const routeJsonLd = seo.jsonLd.length
      ? `<script id="kinetix-route-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>`
      : '';

    const googleVer = process.env.GOOGLE_SITE_VERIFICATION?.trim();
    const bingVer = process.env.BING_SITE_VERIFICATION?.trim();
    const verificationTags = [
      googleVer ? `<meta name="google-site-verification" content="${escapeHtml(googleVer)}" />` : '',
      bingVer ? `<meta name="msvalidate.01" content="${escapeHtml(bingVer)}" />` : '',
    ]
      .filter(Boolean)
      .join('\n    ');

    const rootFallback = `<div id="root"><main style="min-height:100vh;padding:48px 24px;max-width:860px;margin:0 auto;background:#0A0A0B;color:#F5F5F7;font-family:'Outfit',sans-serif;"><h1 style="font-size:32px;font-weight:700;margin-bottom:12px;">${escapeHtml(seo.h1)}</h1><p style="font-size:16px;line-height:1.6;color:#A1A1AA;">${escapeHtml(seo.description)}</p><nav style="margin-top:24px;display:flex;gap:16px;flex-wrap:wrap;"><a href="/" style="color:#A855F7;">Home</a><a href="/library" style="color:#A855F7;">3D Model Library</a><a href="/create" style="color:#A855F7;">AI 3D Studio</a><a href="/about" style="color:#A855F7;">About Physica360</a></nav></main></div>`;

    const html = rawHtml
      .replace('<!--KINETIX_SITE_VERIFICATION-->', verificationTags)
      .replace('<!--KINETIX_ROUTE_JSONLD-->', routeJsonLd)
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/>/i, `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`)
      .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i, `<meta name="robots" content="${escapeHtml(seo.robots)}" />`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/i, `<meta name="description" content="${escapeHtml(seo.description)}" />`)
      .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/i, `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`)
      .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i, `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`)
      .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`)
      .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i, `<meta property="og:description" content="${escapeHtml(seo.description)}" />`)
      .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i, `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`)
      .replace(/<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/i, `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`)
      .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`)
      .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`)
      .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`)
      .replace(/<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`)
      .replace(/<div id="root">[\s\S]*?<\/body>/i, `${rootFallback}\n  </body>`);

    return { html, isNotFound };
  }

  // Canonical hygiene middleware (prod only for host/protocol; always strip tracking params & trailing slash)
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || /\.[a-z0-9]+$/i.test(req.path)) {
      next();
      return;
    }
    const targetUrl = new URL(SITE_URL);
    if (IS_PROD && req.headers.host) {
      const reqHost = req.headers.host.toLowerCase();
      const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').toLowerCase();
      if (
        (reqHost === `www.${targetUrl.host}` || `www.${reqHost}` === targetUrl.host || proto !== targetUrl.protocol.replace(':', '')) &&
        !reqHost.includes('localhost') &&
        !reqHost.includes('127.0.0.1')
      ) {
        const cleanPathname = req.path.length > 1 ? req.path.replace(/\/+$/, '') : '/';
        res.redirect(301, `${SITE_URL}${cleanPathname}`);
        return;
      }
    }
    const trackingKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
    const query = new URLSearchParams(req.url.includes('?') ? req.url.split('?')[1] : '');
    let changed = false;
    for (const k of trackingKeys) {
      if (query.has(k)) {
        query.delete(k);
        changed = true;
      }
    }
    let cleanPathname = req.path;
    if (cleanPathname.length > 1 && cleanPathname.endsWith('/')) {
      cleanPathname = cleanPathname.replace(/\/+$/, '');
      changed = true;
    }
    if (changed) {
      const qs = query.toString();
      res.redirect(301, `${cleanPathname}${qs ? `?${qs}` : ''}`);
      return;
    }
    next();
  });

  if (!IS_PROD) {
    app.use(express.static(path.resolve(__dirname, 'public')));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      app.use(express.static(distPath, { index: false }));
      app.get('*', async (req, res) => {
        try {
          const rawHtml = fs.readFileSync(indexPath, 'utf-8');
          const { html, isNotFound } = await injectRouteSeoHtml(rawHtml, req.originalUrl);
          res.status(isNotFound ? 404 : 200).setHeader('Content-Type', 'text/html; charset=utf-8').send(html);
        } catch {
          res.sendFile(indexPath);
        }
      });
    } else {
      // Standalone API mode (e.g. Render free tier without dist/)
      app.get('/', (_req, res) => {
        res.json({ ok: true, service: 'physica360-api' });
      });
      app.use((_req, res) => {
        res.status(404).json({ error: 'Not found (standalone API service).' });
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Physica360 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KINETIX 3D server:', err);
  process.exit(1);
});
