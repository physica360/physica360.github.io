import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();

/**
 * Procedural PBR texture set for cerebral cortex gray matter & pia mater vasculature
 */
function createCerebralCortexPBR(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm gray-pink cerebral cortex base tone
  ctx.fillStyle = '#E2B8B5';
  ctx.fillRect(0, 0, size, size);

  // Micro-convoluted sulcal shading
  for (let i = 0; i < 300; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 35;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(180, 120, 125, 0.45)');
    grad.addColorStop(0.7, 'rgba(150, 95, 105, 0.2)');
    grad.addColorStop(1, 'rgba(226, 184, 181, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Micro-vascular pial capillary arborization
  ctx.strokeStyle = '#B3394B';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.moveTo(cx, cy);
    for (let step = 0; step < 8; step++) {
      cx += (Math.random() - 0.5) * 35;
      cy += (Math.random() - 0.5) * 35;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  // Roughness Map (glistening pia mater fluid layer)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#656565';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 180; i++) {
    rCtx.fillStyle = Math.random() > 0.5 ? 'rgba(40,40,40,0.35)' : 'rgba(140,140,140,0.3)';
    rCtx.beginPath();
    rCtx.arc(Math.random() * size, Math.random() * size, 8 + Math.random() * 20, 0, Math.PI * 2);
    rCtx.fill();
  }
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  // Normal Map (procedural gyri & sulcal furrow displacement)
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const nx = Math.random() * size;
    const ny = Math.random() * size;
    const nr = 12 + Math.random() * 28;
    const nGrad = nCtx.createRadialGradient(nx, ny, 1, nx, ny, nr);
    nGrad.addColorStop(0, 'rgba(180, 110, 240, 0.6)');
    nGrad.addColorStop(0.5, 'rgba(80, 160, 255, 0.4)');
    nGrad.addColorStop(1, 'rgba(128, 128, 255, 0)');
    nCtx.fillStyle = nGrad;
    nCtx.beginPath();
    nCtx.arc(nx, ny, nr, 0, Math.PI * 2);
    nCtx.fill();
  }
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, normalMap };
}

/**
 * Sculpts an anatomical Left or Right Cerebral Hemisphere:
 * Frontal lobe forward curvature, parietal dome superiorly, occipital pole posteriorly,
 * temporal lobe inferiorly, and medial flattening along the longitudinal fissure.
 */
function buildHemisphereGeometry(isLeft: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1.4, 72, 60);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const yn = Math.max(-1, Math.min(1, y / 1.4));
    const zn = Math.max(-1, Math.min(1, z / 1.4));

    // Elongate anteroposteriorly (front to back)
    z *= 1.35;
    // Compress vertically and widen laterally
    y *= 1.08;
    x *= 1.15;

    // Medial flattening against the longitudinal cerebral fissure
    const isMedial = isLeft ? x > 0 : x < 0;
    if (isMedial) {
      x *= 0.38; // Clean sagittal plane cleavage
    } else {
      x *= 1.12; // Convex lateral neocortex
    }

    // Frontal Lobe anterior expansion (z > 0.4)
    if (zn > 0.3) {
      y += (zn - 0.3) * 0.22;
      x *= 1.05;
    }

    // Occipital Lobe posterior tapering (z < -0.4)
    if (zn < -0.3) {
      const taper = 1.0 + (zn + 0.3) * 0.32;
      x *= taper;
      y *= taper;
    }

    // Temporal Lobe lateral-inferior bulge
    if (yn < 0.1 && yn > -0.7 && zn > -0.2 && zn < 0.5 && !isMedial) {
      const tempBulge = Math.exp(-Math.pow((yn + 0.3) * 3, 2)) * 0.32;
      x += isLeft ? -tempBulge : tempBulge;
      y -= tempBulge * 0.35;
    }

    // Natural Sulci and Gyri volumetric convolutions
    const angleX = Math.atan2(z, y);
    const angleY = Math.atan2(z, x);
    const gyri =
      0.042 * Math.sin(angleX * 8.5 + x * 7.2) +
      0.028 * Math.cos(angleY * 11.2 - y * 6.5) +
      0.018 * Math.sin(z * 12.0 + y * 9.0);

    const rad = Math.hypot(x, y, z) || 1;
    x += (x / rad) * gyri;
    y += (y / rad) * gyri;
    z += (z / rad) * gyri;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts the Cerebellum with horizontal folia ridges and dual cerebellar hemispheres.
 */
function buildCerebellumGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.82, 54, 42);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flatten vertically and stretch bilaterally
    x *= 1.45;
    y *= 0.72;
    z *= 0.95;

    // Folia horizontal micro-ridges
    const folia = 0.024 * Math.sin(y * 36.0);
    z += folia;
    x += folia * 0.5;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts the Brainstem (Pons & Medulla Oblongata)
 */
function buildBrainstemGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.22, -1.8),
    new THREE.Vector2(0.24, -1.4),
    new THREE.Vector2(0.28, -0.9), // Medulla
    new THREE.Vector2(0.44, -0.5), // Pons ventral prominence
    new THREE.Vector2(0.48, -0.2), // Upper pons
    new THREE.Vector2(0.36, 0.2),  // Midbrain / cerebral peduncles
  ];
  return new THREE.LatheGeometry(pts, 32);
}

export class HumanBrainSolver implements PhysicsSolver {
  private brainGroup: THREE.Group;
  private leftHemisphere: THREE.Mesh;
  private rightHemisphere: THREE.Mesh;
  private cerebellum: THREE.Mesh;
  private brainstem: THREE.Mesh;
  private actionPotentialParticles: THREE.InstancedMesh;
  private readonly particleCount = 110;

  private px: Float32Array;
  private py: Float32Array;
  private pz: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private vz: Float32Array;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    this.brainGroup = new THREE.Group();
    this.brainGroup.position.set(0, 2.4, 0);

    const pbr = createCerebralCortexPBR(ctx.maxAnisotropy);

    const cortexMaterial = new THREE.MeshPhysicalMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    });

    // 1. Left Cerebral Hemisphere
    const leftGeo = buildHemisphereGeometry(true);
    this.leftHemisphere = new THREE.Mesh(leftGeo, cortexMaterial);
    this.leftHemisphere.position.set(-0.25, 0, 0);
    this.leftHemisphere.castShadow = true;
    this.leftHemisphere.receiveShadow = true;

    // 2. Right Cerebral Hemisphere
    const rightGeo = buildHemisphereGeometry(false);
    this.rightHemisphere = new THREE.Mesh(rightGeo, cortexMaterial);
    this.rightHemisphere.position.set(0.25, 0, 0);
    this.rightHemisphere.castShadow = true;
    this.rightHemisphere.receiveShadow = true;

    // 3. Cerebellum
    const cerGeo = buildCerebellumGeometry();
    const cerMaterial = new THREE.MeshStandardMaterial({
      color: 0xD89C98,
      roughness: 0.58,
      metalness: 0.05,
    });
    this.cerebellum = new THREE.Mesh(cerGeo, cerMaterial);
    this.cerebellum.position.set(0, -0.85, -0.92);
    this.cerebellum.castShadow = true;

    // 4. Brainstem (Pons & Medulla)
    const stemGeo = buildBrainstemGeometry();
    const stemMaterial = new THREE.MeshStandardMaterial({
      color: 0xE8C8C4,
      roughness: 0.42,
      metalness: 0.08,
    });
    this.brainstem = new THREE.Mesh(stemGeo, stemMaterial);
    this.brainstem.position.set(0, -0.3, -0.15);
    this.brainstem.castShadow = true;

    this.brainGroup.add(
      this.leftHemisphere,
      this.rightHemisphere,
      this.cerebellum,
      this.brainstem
    );
    ctx.root.add(this.brainGroup);

    // 5. Synaptic Action Potentials (Glowing Neural Flux Particles)
    const pGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    this.actionPotentialParticles = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.actionPotentialParticles.frustumCulled = false;
    ctx.root.add(this.actionPotentialParticles);

    this.px = new Float32Array(this.particleCount);
    this.py = new Float32Array(this.particleCount);
    this.pz = new Float32Array(this.particleCount);
    this.vx = new Float32Array(this.particleCount);
    this.vy = new Float32Array(this.particleCount);
    this.vz = new Float32Array(this.particleCount);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.particleCount; i++) {
      this.spawnSynapseParticle(i);
    }
  }

  private spawnSynapseParticle(i: number): void {
    const isLeft = Math.random() > 0.5;
    const sign = isLeft ? -1 : 1;
    this.px[i] = sign * (0.3 + Math.random() * 1.0);
    this.py[i] = 2.4 + (Math.random() - 0.4) * 1.6;
    this.pz[i] = (Math.random() - 0.5) * 1.9;

    const angle = Math.random() * Math.PI * 2;
    const speed = 0.4 + Math.random() * 0.9;
    this.vx[i] = Math.cos(angle) * speed * 0.5;
    this.vy[i] = (Math.random() - 0.5) * speed * 0.5;
    this.vz[i] = Math.sin(angle) * speed * 0.5;
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const synapticRate = params.synapticRate ?? 40; // Gamma wave band (40 Hz)
    const neurotransmitters = params.neurotransmitters ?? 85;

    this.elapsed += dt;

    // Subtle organic metabolic pulsation (microvascular pulsatile expansion)
    const pulse = 1.0 + 0.016 * Math.sin(this.elapsed * (synapticRate * 0.1));
    this.leftHemisphere.scale.set(pulse, pulse, pulse);
    this.rightHemisphere.scale.set(pulse, pulse, pulse);

    // Update Action Potential Synaptic Pulse Particles
    for (let i = 0; i < this.particleCount; i++) {
      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      // Keep particles bound to the cerebral mantle
      const distFromCenter = Math.hypot(this.px[i], this.py[i] - 2.4, this.pz[i]);
      if (distFromCenter > 2.2 || distFromCenter < 0.2 || Math.random() < 0.02) {
        this.spawnSynapseParticle(i);
      }

      _pos.set(this.px[i], this.py[i], this.pz[i]);
      _scale.setScalar(0.7 + 0.4 * Math.sin(this.elapsed * 12 + i));
      _mat4.compose(_pos, _quat.identity(), _scale);
      this.actionPotentialParticles.setMatrixAt(i, _mat4);
    }
    this.actionPotentialParticles.instanceMatrix.needsUpdate = true;

    const eegVoltage = 45 + 18 * Math.sin(this.elapsed * synapticRate * 0.25) * (neurotransmitters / 100);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: (synapticRate * neurotransmitters) / 30,
      kineticUnit: 'Hz',
      velocity: synapticRate,
      velocityUnit: 'waves/s',
      forceMagnitude: Math.abs(eegVoltage),
      forceUnit: 'μV',
      customMetricLabel: 'Brainwave Band',
      customMetricValue: synapticRate > 30 ? 1 : synapticRate > 13 ? 2 : 3,
      customMetricUnit: synapticRate > 30 ? 'Gamma' : synapticRate > 13 ? 'Beta' : 'Alpha',
    };
  }
}
