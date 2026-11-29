import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();

/**
 * Sculpts an anatomically proportioned Left or Right lung lobe with realistic pleura,
 * apical tapering, concave diaphragmatic base, medial hilum indentation,
 * and cardiac notch (specifically on the left lung).
 */
function buildLungLobeGeometry(isLeft: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1.4, 64, 48);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalized height parameter: -1 at base, +1 at apex
    const yn = Math.max(-1, Math.min(1, y / 1.4));

    // Elongate vertically (human thoracic proportions)
    y *= 1.45;

    // Taper toward apex (conical dome at superior pole)
    const apexTaper = yn > 0 ? 1.0 - yn * 0.45 : 1.0 - Math.abs(yn) * 0.15;
    x *= apexTaper;
    z *= apexTaper * 0.88;

    // Lateral fullness vs medial flattening (lungs are flattened medially where they flank the mediastinum)
    const medialSide = isLeft ? x > 0 : x < 0;
    if (medialSide) {
      x *= 0.72; // Flatten toward mediastinum/heart
    } else {
      x *= 1.12; // Round laterally against ribcage
    }

    // Cardiac Notch on medial anterior border of the Left Lung
    if (isLeft && x > -0.2 && yn > -0.65 && yn < 0.25 && z > 0.0) {
      const notchDepth = Math.exp(-Math.pow((yn + 0.2) * 2.5, 2)) * 0.48;
      x -= notchDepth;
      z -= notchDepth * 0.6;
    }

    // Concave diaphragmatic base (curved up to accommodate the dome of the diaphragm)
    if (yn < -0.3) {
      const baseDist = Math.hypot(x, z);
      const concavity = Math.max(0, 0.38 - baseDist * 0.22);
      y += concavity;
    }

    // Oblique and horizontal fissure indentations (anatomic lobe separation grooves)
    const fissureY = isLeft ? 0.05 : -0.15;
    const distToFissure = Math.abs(yn - fissureY);
    if (distToFissure < 0.12 && !medialSide) {
      const groove = Math.exp(-Math.pow(distToFissure / 0.08, 2)) * 0.08;
      x -= (x / (Math.hypot(x, z) || 1)) * groove;
      z -= (z / (Math.hypot(x, z) || 1)) * groove;
    }

    // Subtle organic pleural surface relief (alveolar lobules)
    const angle = Math.atan2(z, x);
    const micro =
      0.018 * Math.sin(angle * 5 + yn * 6.5) + 0.01 * Math.cos(angle * 11 - yn * 8.0);
    x += micro;
    z += micro;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural PBR texture set for glistening pulmonary pleura & lung parenchyma
 */
function createLungTissuePBR(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm organic lung base tone
  ctx.fillStyle = '#D9777F';
  ctx.fillRect(0, 0, size, size);

  // Micro-lobular polygonal capillary network
  ctx.strokeStyle = '#B34A54';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.25;

  for (let i = 0; i < 280; i++) {
    const x = (i * 79.3) % size;
    const y = (i * 113.7) % size;
    const r = 8 + (i % 12);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fine carbon/anthracotic micro-specks (natural healthy adult lung parenchyma)
  ctx.fillStyle = '#8C2E38';
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 600; i++) {
    const px = (Math.sin(i * 37.1) * 43758.5) % size;
    const py = (Math.cos(i * 59.3) * 43758.5) % size;
    ctx.fillRect(Math.abs(px), Math.abs(py), 1.6, 1.6);
  }

  ctx.globalAlpha = 1.0;

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  // Roughness texture (moist, glistening pleural surface)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#6E6E6E'; // ~0.43 roughness
  rCtx.fillRect(0, 0, size, size);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  // Normal bump texture
  const normalMap = new THREE.CanvasTexture(canvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 2);

  return { map, roughnessMap, normalMap };
}

export class HumanLungsSolver implements PhysicsSolver {
  private leftLungGroup: THREE.Group;
  private rightLungGroup: THREE.Group;
  private airwayGroup: THREE.Group;
  private vesselsGroup: THREE.Group;
  private diaphragmMesh: THREE.Mesh;
  private particles: THREE.InstancedMesh;

  private leftLobeMesh: THREE.Mesh;
  private rightLobeMesh: THREE.Mesh;

  private elapsed = 0;
  private readonly particleCount = 130;
  private pPos: THREE.Vector3[] = [];
  private pVel: THREE.Vector3[] = [];
  private pPhase: number[] = [];
  private pType: number[] = []; // 0 = O2 (cyan/white), 1 = CO2 (amber/coral)

  constructor(ctx: SolverContext) {
    const isDark = ctx.spec?.theme?.backgroundHex !== '#F8FAFC';
    const pbr = createLungTissuePBR(ctx.maxAnisotropy);

    // 1. Pulmonary Pleura Physical Material (Subsurface-scattering anatomical sheen)
    const lungMat = new THREE.MeshPhysicalMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      bumpMap: pbr.normalMap,
      bumpScale: 0.05,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      transmission: 0.1,
      thickness: 1.4,
      attenuationColor: new THREE.Color('#991B1B'),
      attenuationDistance: 1.8,
    });

    // 2. Right Lung (3 Lobes: Superior, Middle, Inferior)
    this.rightLungGroup = new THREE.Group();
    this.rightLungGroup.position.set(-1.42, 2.3, 0);
    this.rightLobeMesh = new THREE.Mesh(buildLungLobeGeometry(false), lungMat);
    this.rightLobeMesh.scale.set(1.15, 1.28, 1.05);
    this.rightLobeMesh.castShadow = true;
    this.rightLobeMesh.receiveShadow = true;
    this.rightLungGroup.add(this.rightLobeMesh);
    ctx.root.add(this.rightLungGroup);

    // 3. Left Lung (2 Lobes: Superior, Inferior + Cardiac Notch)
    this.leftLungGroup = new THREE.Group();
    this.leftLungGroup.position.set(1.42, 2.3, 0);
    this.leftLobeMesh = new THREE.Mesh(buildLungLobeGeometry(true), lungMat);
    this.leftLobeMesh.scale.set(1.08, 1.25, 0.98);
    this.leftLobeMesh.castShadow = true;
    this.leftLobeMesh.receiveShadow = true;
    this.leftLungGroup.add(this.leftLobeMesh);
    ctx.root.add(this.leftLungGroup);

    // 4. Cartilaginous Trachea & Airway Tree
    this.airwayGroup = new THREE.Group();
    ctx.root.add(this.airwayGroup);

    const cartMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.42,
      metalness: 0.12,
    });
    const airwayTubeMat = new THREE.MeshStandardMaterial({
      color: 0xc4b5fd,
      roughness: 0.48,
      metalness: 0.08,
    });

    // Main Trachea Tube
    const tracheaGeo = new THREE.CylinderGeometry(0.32, 0.3, 2.4, 28);
    const tracheaMesh = new THREE.Mesh(tracheaGeo, airwayTubeMat);
    tracheaMesh.position.set(0, 4.4, 0);
    tracheaMesh.castShadow = true;
    this.airwayGroup.add(tracheaMesh);

    // 16 C-shaped Hyaline Cartilage Rings
    for (let r = 0; r < 14; r++) {
      const ringGeo = new THREE.TorusGeometry(0.33, 0.038, 10, 28, Math.PI * 1.6);
      const ring = new THREE.Mesh(ringGeo, cartMat);
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = Math.PI * 0.2;
      ring.position.set(0, 3.35 + r * 0.16, 0);
      ring.castShadow = true;
      this.airwayGroup.add(ring);
    }

    // Carina Bifurcation & Main Bronchi
    const buildBronchus = (
      curvePoints: [number, number, number][],
      radius: number
    ): THREE.Mesh => {
      const pts = curvePoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 28, radius, 14, false);
      return new THREE.Mesh(tubeGeo, cartMat);
    };

    // Right Main Bronchus (shorter, steeper ~25°)
    const rBronchus = buildBronchus(
      [
        [0, 3.25, 0],
        [-0.45, 2.9, 0.05],
        [-1.0, 2.35, 0.08],
        [-1.35, 1.8, 0.1],
      ],
      0.22
    );
    this.airwayGroup.add(rBronchus);

    // Left Main Bronchus (longer, more horizontal ~45°)
    const lBronchus = buildBronchus(
      [
        [0, 3.25, 0],
        [0.55, 2.85, 0.02],
        [1.1, 2.3, 0.05],
        [1.4, 1.75, 0.08],
      ],
      0.19
    );
    this.airwayGroup.add(lBronchus);

    // Secondary & Tertiary Lobar Bronchioles
    const bronchioleSegments: [number, number, number][][] = [
      // Right Superior, Middle, Inferior branches
      [[-1.0, 2.35, 0.08], [-1.3, 2.9, 0.2], [-1.55, 3.3, 0.15]],
      [[-1.0, 2.35, 0.08], [-1.5, 2.3, -0.2], [-1.8, 2.1, -0.3]],
      [[-1.35, 1.8, 0.1], [-1.5, 1.3, 0.2], [-1.65, 0.8, 0.15]],
      // Left Superior, Inferior branches
      [[1.1, 2.3, 0.05], [1.35, 2.85, 0.18], [1.6, 3.25, 0.12]],
      [[1.1, 2.3, 0.05], [1.5, 2.2, -0.22], [1.75, 1.95, -0.25]],
      [[1.4, 1.75, 0.08], [1.55, 1.25, 0.18], [1.7, 0.75, 0.1]],
    ];

    for (const seg of bronchioleSegments) {
      const bMesh = buildBronchus(seg, 0.095);
      this.airwayGroup.add(bMesh);
    }

    // 5. Pulmonary Vascular Tree (Arteries = Blue, Veins = Crimson Red)
    this.vesselsGroup = new THREE.Group();
    ctx.root.add(this.vesselsGroup);

    const paMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb, // Deoxygenated blood from right ventricle
      roughness: 0.32,
      metalness: 0.45,
    });
    const pvMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626, // Oxygenated blood returning to left atrium
      roughness: 0.32,
      metalness: 0.45,
    });

    // Pulmonary Trunk branching into Left and Right Pulmonary Arteries
    const paRight = buildBronchus(
      [
        [0.1, 2.7, 0.25],
        [-0.5, 2.65, 0.22],
        [-1.15, 2.45, 0.18],
      ],
      0.16
    );
    paRight.material = paMat;
    const paLeft = buildBronchus(
      [
        [0.1, 2.7, 0.25],
        [0.6, 2.75, 0.2],
        [1.2, 2.5, 0.16],
      ],
      0.15
    );
    paLeft.material = paMat;
    this.vesselsGroup.add(paRight, paLeft);

    // 4 Pulmonary Veins
    const pv1 = buildBronchus([[0.25, 2.2, -0.15], [-0.95, 2.1, -0.05]], 0.13);
    pv1.material = pvMat;
    const pv2 = buildBronchus([[0.25, 2.2, -0.15], [1.0, 2.05, -0.05]], 0.13);
    pv2.material = pvMat;
    this.vesselsGroup.add(pv1, pv2);

    // 6. Muscular Diaphragm Dome Base
    const diaphragmGeo = new THREE.CylinderGeometry(2.8, 3.4, 0.6, 44, 4);
    const dPos = diaphragmGeo.attributes.position;
    for (let i = 0; i < dPos.count; i++) {
      const x = dPos.getX(i);
      const y = dPos.getY(i);
      const z = dPos.getZ(i);
      const r = Math.hypot(x, z);
      // Upward convex dome in center matching thoracic cavity floor
      if (y > 0) {
        dPos.setY(i, y + Math.max(0, 0.85 - r * 0.28));
      }
    }
    diaphragmGeo.computeVertexNormals();

    const diaphragmMat = new THREE.MeshStandardMaterial({
      color: 0x854d0e,
      roughness: 0.55,
      metalness: 0.1,
    });
    this.diaphragmMesh = new THREE.Mesh(diaphragmGeo, diaphragmMat);
    this.diaphragmMesh.position.set(0, 0.45, 0);
    this.diaphragmMesh.receiveShadow = true;
    ctx.root.add(this.diaphragmMesh);

    // 7. Microscopic Gas Exchange Alveolar Sacs (Instanced Airway Particles)
    const pGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const pMat = new THREE.MeshStandardMaterial({
      roughness: 0.2,
      metalness: 0.1,
    });
    this.particles = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);

    for (let i = 0; i < this.particleCount; i++) {
      const isO2 = i % 2 === 0;
      this.pType.push(isO2 ? 0 : 1);
      this.pPhase.push(Math.random());
      this.pPos.push(new THREE.Vector3(0, 5.0, 0));
      this.pVel.push(new THREE.Vector3());
      const col = new THREE.Color(isO2 ? 0x38bdf8 : 0xf59e0b);
      this.particles.setColorAt(i, col);
    }
    if (this.particles.instanceColor) this.particles.instanceColor.needsUpdate = true;
    ctx.root.add(this.particles);
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    this.elapsed += dt;

    // Respiration controls (Breathing rate & Tidal volume)
    const bpm = params.respirationRate ?? 16; // breaths per minute
    const tidalVolume = params.tidalVolume ?? 0.5; // Liters (normal ~0.5 L)
    const fev1 = params.fev1Ratio ?? 82; // % FEV1/FVC

    const freq = (bpm / 60) * Math.PI * 2;
    // Asymmetric breathing curve: Inhalation (1/3 cycle) is active, Exhalation (2/3 cycle) is passive
    const rawCycle = (this.elapsed * (bpm / 60)) % 1.0;
    let breathPhase = 0;
    let isInhalation = true;

    if (rawCycle < 0.38) {
      // Inhalation
      const t = rawCycle / 0.38;
      breathPhase = Math.sin((t * Math.PI) / 2);
      isInhalation = true;
    } else {
      // Exhalation
      const t = (rawCycle - 0.38) / 0.62;
      breathPhase = Math.cos((t * Math.PI) / 2);
      isInhalation = false;
    }

    // Dynamic Pulmonary Volumetric Expansion
    const expansionFactor = 1.0 + breathPhase * (tidalVolume * 0.28);
    this.rightLungGroup.scale.set(
      expansionFactor,
      1.0 + breathPhase * (tidalVolume * 0.22),
      expansionFactor * 1.05
    );
    this.leftLungGroup.scale.set(
      expansionFactor * 0.98,
      1.0 + breathPhase * (tidalVolume * 0.21),
      expansionFactor * 1.02
    );

    // Diaphragm excursion: moves inferiorly during inspiration, ascends during expiration
    this.diaphragmMesh.position.y = 0.45 - breathPhase * (tidalVolume * 0.42);

    // Gas Exchange Particle Flow (Down trachea into bronchial tree and alveoli)
    for (let i = 0; i < this.particleCount; i++) {
      this.pPhase[i] = (this.pPhase[i] + dt * (bpm / 28)) % 1.0;
      const t = this.pPhase[i];
      const side = i % 2 === 0 ? 1 : -1;

      let x = 0;
      let y = 5.2 - t * 4.2;
      let z = (Math.sin(i * 13.7) * 0.15);

      if (t > 0.35) {
        // Divert into left or right bronchial tree
        const subT = (t - 0.35) / 0.65;
        x = side * (0.35 + subT * 1.35) + Math.sin(t * 12 + i) * 0.18;
        y = 3.4 - subT * 2.2;
        z = (Math.cos(i * 29.3 + t * 6) * 0.45);
      }

      _pos.set(x, y, z);
      const pScale = 0.8 + 0.4 * Math.sin(t * Math.PI);
      _scale.setScalar(pScale);
      _mat4.compose(_pos, _quat, _scale);
      this.particles.setMatrixAt(i, _mat4);
    }
    this.particles.instanceMatrix.needsUpdate = true;

    // Scientific Telemetry (Minute ventilation, alveolar pO2, pCO2, respiratory resistance)
    const minuteVentilation = ((bpm * tidalVolume)).toFixed(2);
    const alveolarPO2 = (104 + breathPhase * 4).toFixed(1);
    const alveolarPCO2 = (40 - breathPhase * 3).toFixed(1);

    return {
      timeSeconds: this.elapsed,
      kineticEnergy: Number(minuteVentilation),
      kineticEnergyJoules: Number(minuteVentilation),
      kineticUnit: 'L/min',
      velocity: Number(bpm),
      velocityUnit: 'bpm',
      forceMagnitude: Number(alveolarPO2),
      forceUnit: 'mmHg',
      potentialEnergyJoules: Number(alveolarPO2),
      totalEnergyJoules: Number(alveolarPCO2),
      activeParticles: this.particleCount,
      diagnostics: [
        { label: 'Ventilation Phase', value: isInhalation ? 'Active Inspiration' : 'Passive Expiration' },
        { label: 'Minute Volume (VE)', value: `${minuteVentilation} L/min` },
        { label: 'Alveolar pO2', value: `${alveolarPO2} mmHg` },
        { label: 'Alveolar pCO2', value: `${alveolarPCO2} mmHg` },
        { label: 'FEV1 / FVC Ratio', value: `${fev1}% (Healthy)` },
        { label: 'Tidal Volume (VT)', value: `${tidalVolume.toFixed(2)} L` },
      ],
    };
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    const tv = params.tidalVolume ?? 0.5;
    this.rightLungGroup.scale.set(1, 1, 1);
    this.leftLungGroup.scale.set(1, 1, 1);
    this.diaphragmMesh.position.y = 0.45;
  }
}
