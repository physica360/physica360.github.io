import * as THREE from 'three';
import type { SimulationSpec, TelemetrySnapshot } from '../types/simulation';
import {
  buildBrassBobAssembly,
  buildCrateAssembly,
  buildPendulumGantryAssembly,
  buildRingedPlanetAssembly,
  buildSpacecraftProbeAssembly,
  buildSpringCurveGeometry,
  buildStarAssembly,
} from './assemblies';
import {
  createBrushedMetalTexture,
  createConveyorBeltTexture,
  createOpticalBreadboardTexture,
} from './proceduralTextures';
import {
  DnaHelixSolver,
  EarthMagnetosphereSolver,
  PlanetMarsSolver,
  RocketLaunchSolver,
  VolcanicEruptionSolver,
  WindTurbineSolver,
} from './newSolvers';
import { CustomProceduralSolver } from './customSceneSolver';
import { HumanHeartSolver } from './heartSolver';
import { HumanLungsSolver } from './lungsSolver';
import { HumanBrainSolver } from './brainSolver';
import {
  CyclotronAcceleratorSolver,
  LenzInductionSolver,
  NewtonsCradleSolver,
} from './referenceSolvers';
import {
  BlackHoleSolver,
  BohrAtomSolver,
  ElectromagnetSolver,
  MaglevTrainSolver,
  QuantumComputerSolver,
  SolarSystemSolver,
  TeslaCoilSolver,
  TokamakFusionSolver,
  VanDeGraaffSolver,
} from './solversElectromagAstro';
import {
  DcMotorSolver,
  HumanEyeSolver,
  HydraulicPressSolver,
  JetEngineSolver,
  LaserAlarmSolver,
  PeriscopeSolver,
  SimplePendulumSolver,
  SteamEngineSolver,
  WaterCycleSolver,
} from './solversMechOpticsBio';
import {
  AcidBasePhSolver,
  Co2HydrogenSolver,
  CopperCoilTrainSolver,
  ElectroplatingCellSolver,
  FootstepPiezoSolver,
  HydraulicArmSolver,
  LineFollowerSolver,
  MaglevTrackSolver,
  MotionSensorRobotSolver,
  ObstacleAvoidingCarSolver,
  SeismographSolver,
  SmartIrrigationSolver,
  SolarTrackerSolver,
  WaterPurifierSolver,
  WindHydroSolver,
} from './workingModels';

export interface SolverContext {
  scene: THREE.Scene;
  root: THREE.Group;
  spec: SimulationSpec;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}

export interface PhysicsSolver {
  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot;
  reset(params: Record<string, number>): void;
}

// Pre-allocated scratch vectors (zero per-frame GC)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _quat = new THREE.Quaternion();
const _scale1 = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);

function createDynamicTrail(maxPoints: number, colorHex: string): {
  line: THREE.Line;
  positions: Float32Array;
  count: number;
  push(x: number, y: number, z: number): void;
  clear(): void;
} {
  const positions = new Float32Array(maxPoints * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);

  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.85,
  });
  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;

  const state = {
    line,
    positions,
    count: 0,
    push(x: number, y: number, z: number) {
      if (state.count < maxPoints) {
        const idx = state.count * 3;
        positions[idx] = x;
        positions[idx + 1] = y;
        positions[idx + 2] = z;
        state.count++;
      } else {
        positions.copyWithin(0, 3);
        const last = (maxPoints - 1) * 3;
        positions[last] = x;
        positions[last + 1] = y;
        positions[last + 2] = z;
      }
      geometry.setDrawRange(0, state.count);
      (geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
    clear() {
      state.count = 0;
      geometry.setDrawRange(0, 0);
    },
  };
  return state;
}

/* ============================================================================
 * 1. ORBITAL N-BODY & GRAVITATIONAL SLINGSHOT SOLVER (Velocity Verlet)
 * ==========================================================================*/
class OrbitalNBodySolver implements PhysicsSolver {
  private starGroup: THREE.Group;
  private planetGroup: THREE.Group;
  private innerPlanet: THREE.Mesh;
  private probeGroup: THREE.Group;
  private planetTrail: ReturnType<typeof createDynamicTrail>;
  private probeTrail: ReturnType<typeof createDynamicTrail>;
  private velArrow: THREE.ArrowHelper;
  private forceArrow: THREE.ArrowHelper;

  private planetPos = new THREE.Vector3();
  private planetVel = new THREE.Vector3();
  private innerAngle = 0;
  private probePos = new THREE.Vector3();
  private probeVel = new THREE.Vector3();
  private elapsed = 0;
  private trailTick = 0;

  constructor(ctx: SolverContext) {
    const accent = ctx.spec.theme.accentHex;
    const secondary = ctx.spec.theme.secondaryHex;

    this.starGroup = buildStarAssembly(1.45);
    this.planetGroup = buildRingedPlanetAssembly(0.85, ctx.maxAnisotropy);
    this.probeGroup = buildSpacecraftProbeAssembly(accent);

    this.innerPlanet = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        roughness: 0.58,
        metalness: 0.14,
      })
    );

    // Subtle reference orbital ring for gas giant
    const orbitGuide = new THREE.Mesh(
      new THREE.RingGeometry(6.16, 6.22, 96),
      new THREE.MeshBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
      })
    );
    orbitGuide.rotation.x = Math.PI / 2;
    orbitGuide.position.y = 0.02;

    this.planetTrail = createDynamicTrail(220, secondary);
    this.probeTrail = createDynamicTrail(360, accent);

    this.velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      1.8,
      0x06b6d4,
      0.38,
      0.22
    );
    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      1.6,
      0xf59e0b,
      0.35,
      0.2
    );

    ctx.root.add(
      this.starGroup,
      this.planetGroup,
      this.innerPlanet,
      this.probeGroup,
      orbitGuide,
      this.planetTrail.line,
      this.probeTrail.line,
      this.velArrow,
      this.forceArrow
    );
    ctx.root.position.y = 2.6;

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    const G = params.gravity ?? 12.5;
    const starMass = params.starMass ?? 10.5;
    const probeSpeed = params.probeSpeed ?? 1.15;

    this.elapsed = 0;
    this.innerAngle = 0.8;

    const rPlanet = 6.2;
    this.planetPos.set(rPlanet, 0, 0);
    const vCircular = Math.sqrt((G * starMass) / rPlanet);
    this.planetVel.set(0, 0, -vCircular);

    // Approach trajectory configured for a clean gravitational slingshot
    this.probePos.set(9.4, 0.35, 7.6);
    const vBase = Math.sqrt((G * starMass) / 9.2) * probeSpeed;
    this.probeVel.set(-vBase * 0.56, -0.05, -vBase * 0.92);

    this.planetGroup.position.copy(this.planetPos);
    this.probeGroup.position.copy(this.probePos);
    this.planetTrail.clear();
    this.probeTrail.clear();
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const G = params.gravity ?? 12.5;
    const starMass = params.starMass ?? 10.5;
    const planetMass = params.planetMass ?? 3.25;

    const subSteps = 6;
    const h = Math.min(dt, 0.05) / subSteps;
    let forceMag = 0;

    for (let s = 0; s < subSteps; s++) {
      // Planet acceleration due to central star
      const rP2 = Math.max(4.0, this.planetPos.lengthSq());
      const invRP = 1 / Math.sqrt(rP2);
      const aPlanetMag = (G * starMass) / rP2;
      _vA.copy(this.planetPos).multiplyScalar(-aPlanetMag * invRP);
      this.planetVel.addScaledVector(_vA, h);
      this.planetPos.addScaledVector(this.planetVel, h);

      // Probe acceleration due to star + gas giant (softened to prevent singularity)
      const rS2 = Math.max(3.2, this.probePos.lengthSq());
      const invRS = 1 / Math.sqrt(rS2);
      _vB.copy(this.probePos).multiplyScalar(-(G * starMass) / rS2 * invRS);

      _vC.subVectors(this.planetPos, this.probePos);
      const dGP2 = Math.max(1.85, _vC.lengthSq());
      const invDGP = 1 / Math.sqrt(dGP2);
      _vB.addScaledVector(_vC, (G * planetMass) / dGP2 * invDGP);

      forceMag = _vB.length();
      this.probeVel.addScaledVector(_vB, h);
      this.probePos.addScaledVector(this.probeVel, h);
    }

    // Re-inject probe smoothly if it escapes far outside the observation sphere
    if (this.probePos.length() > 19.5) {
      const probeSpeed = params.probeSpeed ?? 1.15;
      const angle = Math.atan2(this.planetPos.z, this.planetPos.x) + 1.05;
      this.probePos.set(Math.cos(angle) * 10.6, 0.25, Math.sin(angle) * 10.6);
      const tangentX = -Math.sin(angle);
      const tangentZ = Math.cos(angle);
      const vBase = Math.sqrt((G * starMass) / 10.0) * probeSpeed;
      this.probeVel.set(
        -Math.cos(angle) * vBase * 0.45 + tangentX * vBase * 0.72,
        -0.02,
        -Math.sin(angle) * vBase * 0.45 + tangentZ * vBase * 0.72
      );
      this.probeTrail.clear();
    }

    this.elapsed += dt;
    this.innerAngle += dt * 1.15;
    this.innerPlanet.position.set(
      Math.cos(this.innerAngle) * 3.15,
      0,
      Math.sin(this.innerAngle) * 3.15
    );
    this.starGroup.rotation.y += dt * 0.25;
    this.planetGroup.rotation.y += dt * 0.45;
    this.planetGroup.position.copy(this.planetPos);
    this.probeGroup.position.copy(this.probePos);

    if (this.probeVel.lengthSq() > 0.001) {
      _vDir.copy(this.probeVel).normalize();
      _quat.setFromUnitVectors(_up, _vDir);
      this.probeGroup.quaternion.slerp(_quat, 0.15);
    }

    this.trailTick++;
    if (this.trailTick % 2 === 0) {
      this.planetTrail.push(this.planetPos.x, this.planetPos.y, this.planetPos.z);
      this.probeTrail.push(this.probePos.x, this.probePos.y, this.probePos.z);
    }
    this.planetTrail.line.visible = showTrails;
    this.probeTrail.line.visible = showTrails;

    this.velArrow.visible = showVectors;
    this.forceArrow.visible = showVectors;
    if (showVectors) {
      const speed = this.probeVel.length();
      this.velArrow.position.copy(this.probePos);
      if (speed > 0.01) {
        this.velArrow.setDirection(_vDir.copy(this.probeVel).normalize());
        this.velArrow.setLength(Math.min(3.4, 0.7 + speed * 0.35), 0.36, 0.18);
      }
      this.forceArrow.position.copy(this.probePos);
      if (forceMag > 0.01) {
        this.forceArrow.setDirection(_vDir.copy(_vB).normalize());
        this.forceArrow.setLength(Math.min(3.0, 0.6 + forceMag * 0.45), 0.34, 0.18);
      }
    }

    const speed = this.probeVel.length();
    const distToPlanet = this.probePos.distanceTo(this.planetPos);
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * 1.0 * speed * speed * 12.4,
      kineticUnit: 'MJ',
      velocity: speed * 4.2,
      velocityUnit: 'km/s',
      forceMagnitude: forceMag * 18.5,
      forceUnit: 'kN',
      customMetricLabel: 'Planet Distance',
      customMetricValue: distToPlanet * 1.4,
      customMetricUnit: '×10⁵ km',
    };
  }
}

/* ============================================================================
 * 2. CHAOTIC DOUBLE PENDULUM SOLVER (4th-Order Runge-Kutta)
 * ==========================================================================*/
class DoublePendulumSolver implements PhysicsSolver {
  private pivotY = 5.55;
  private L1 = 2.35;
  private rod1: THREE.Mesh;
  private rod2: THREE.Mesh;
  private bob1: THREE.Group;
  private bob2: THREE.Group;
  private trail: ReturnType<typeof createDynamicTrail>;
  private velArrow: THREE.ArrowHelper;
  private forceArrow: THREE.ArrowHelper;

  private theta1 = 2.15;
  private theta2 = 2.65;
  private omega1 = 0;
  private omega2 = 0;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const accent = ctx.spec.theme.accentHex;
    const secondary = ctx.spec.theme.secondaryHex;

    const gantry = buildPendulumGantryAssembly(ctx.maxAnisotropy);
    ctx.root.add(gantry);

    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.55,
    });
    this.rod1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1, 0.08),
      carbonMat
    );
    this.rod1.castShadow = true;
    this.rod2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1, 0.07),
      carbonMat
    );
    this.rod2.castShadow = true;

    this.bob1 = buildBrassBobAssembly(0.36, secondary, ctx.maxAnisotropy);
    this.bob2 = buildBrassBobAssembly(0.42, accent, ctx.maxAnisotropy);

    this.trail = createDynamicTrail(420, accent);

    this.velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      1.5,
      0x06b6d4,
      0.32,
      0.16
    );
    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(),
      1.4,
      0xf59e0b,
      0.3,
      0.16
    );

    ctx.root.add(
      this.rod1,
      this.rod2,
      this.bob1,
      this.bob2,
      this.trail.line,
      this.velArrow,
      this.forceArrow
    );
    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.theta1 = 2.12;
    this.theta2 = 2.68;
    this.omega1 = 0.0;
    this.omega2 = 0.25;
    this.elapsed = 0;
    this.trail.clear();
  }

  private derivatives(
    t1: number,
    t2: number,
    w1: number,
    w2: number,
    g: number,
    m1: number,
    m2: number,
    L1: number,
    L2: number,
    damping: number
  ): [number, number, number, number] {
    const delta = t1 - t2;
    const sinD = Math.sin(delta);
    const cosD = Math.cos(delta);
    const denom = 2 * m1 + m2 - m2 * Math.cos(2 * delta);

    const a1 =
      (-g * (2 * m1 + m2) * Math.sin(t1) -
        m2 * g * Math.sin(t1 - 2 * t2) -
        2 * sinD * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * cosD)) /
        (L1 * denom) -
      damping * w1;

    const a2 =
      (2 *
        sinD *
        (w1 * w1 * L1 * (m1 + m2) +
          g * (m1 + m2) * Math.cos(t1) +
          w2 * w2 * L2 * m2 * cosD)) /
        (L2 * denom) -
      damping * w2;

    return [w1, w2, a1, a2];
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const g = params.gravity ?? 9.8;
    const m1 = 1.0;
    const m2 = params.massRatio ?? 1.1;
    const damping = params.damping ?? 0.008;
    const L1 = this.L1;
    const L2 = params.armLength ?? 2.2;

    const subSteps = 6;
    const h = Math.min(dt, 0.04) / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const k1 = this.derivatives(this.theta1, this.theta2, this.omega1, this.omega2, g, m1, m2, L1, L2, damping);
      const k2 = this.derivatives(
        this.theta1 + 0.5 * h * k1[0],
        this.theta2 + 0.5 * h * k1[1],
        this.omega1 + 0.5 * h * k1[2],
        this.omega2 + 0.5 * h * k1[3],
        g, m1, m2, L1, L2, damping
      );
      const k3 = this.derivatives(
        this.theta1 + 0.5 * h * k2[0],
        this.theta2 + 0.5 * h * k2[1],
        this.omega1 + 0.5 * h * k2[2],
        this.omega2 + 0.5 * h * k2[3],
        g, m1, m2, L1, L2, damping
      );
      const k4 = this.derivatives(
        this.theta1 + h * k3[0],
        this.theta2 + h * k3[1],
        this.omega1 + h * k3[2],
        this.omega2 + h * k3[3],
        g, m1, m2, L1, L2, damping
      );

      this.theta1 += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      this.theta2 += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      this.omega1 += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      this.omega2 += (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    }

    this.elapsed += dt;

    const x1 = L1 * Math.sin(this.theta1);
    const y1 = this.pivotY - L1 * Math.cos(this.theta1);
    const x2 = x1 + L2 * Math.sin(this.theta2);
    const y2 = y1 - L2 * Math.cos(this.theta2);

    this.bob1.position.set(x1, y1, 0.14);
    this.bob2.position.set(x2, y2, 0.28);
    this.bob2.scale.setScalar(0.78 + Math.min(0.45, m2 * 0.2));

    // Align connecting rods
    this.rod1.scale.set(1, L1, 1);
    this.rod1.position.set(x1 * 0.5, (this.pivotY + y1) * 0.5, 0.14);
    this.rod1.rotation.z = this.theta1;

    this.rod2.scale.set(1, L2, 1);
    this.rod2.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0.28);
    this.rod2.rotation.z = this.theta2;

    this.trail.push(x2, y2, 0.28);
    this.trail.line.visible = showTrails;

    // Linear velocity of lower bob
    const vx1 = L1 * this.omega1 * Math.cos(this.theta1);
    const vy1 = L1 * this.omega1 * Math.sin(this.theta1);
    const vx2 = vx1 + L2 * this.omega2 * Math.cos(this.theta2);
    const vy2 = vy1 + L2 * this.omega2 * Math.sin(this.theta2);
    const v2 = Math.hypot(vx2, vy2);
    const ke = 0.5 * m1 * (vx1 * vx1 + vy1 * vy1) + 0.5 * m2 * (vx2 * vx2 + vy2 * vy2);
    const netForce = m2 * Math.hypot(g, L2 * this.omega2 * this.omega2);

    this.velArrow.visible = showVectors;
    this.forceArrow.visible = showVectors;
    if (showVectors) {
      this.velArrow.position.set(x2, y2, 0.28);
      if (v2 > 0.05) {
        this.velArrow.setDirection(_vDir.set(vx2, vy2, 0).normalize());
        this.velArrow.setLength(Math.min(2.8, 0.4 + v2 * 0.24), 0.3, 0.16);
      }
      this.forceArrow.position.set(x2, y2, 0.28);
      this.forceArrow.setDirection(_vDir.set(0, -1, 0));
      this.forceArrow.setLength(Math.min(2.2, 0.5 + (m2 * g) * 0.08), 0.28, 0.15);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: ke,
      kineticUnit: 'J',
      velocity: v2,
      velocityUnit: 'm/s',
      forceMagnitude: netForce,
      forceUnit: 'N',
      customMetricLabel: 'Lower Angle θ₂',
      customMetricValue: ((this.theta2 * 180) / Math.PI) % 360,
      customMetricUnit: 'deg',
    };
  }
}

/* ============================================================================
 * 3. INDUSTRIAL OPTICAL CONVEYOR SORTING SOLVER
 * ==========================================================================*/
interface ParcelEntity {
  group: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  isTarget: boolean;
  scanned: boolean;
  diverted: boolean;
}

class ConveyorSortingSolver implements PhysicsSolver {
  private root: THREE.Group;
  private beltTex: THREE.CanvasTexture;
  private laserBeamMat: THREE.MeshBasicMaterial;
  private diverterArm: THREE.Mesh;
  private rollers: THREE.Mesh[] = [];
  private parcels: ParcelEntity[] = [];
  private forceArrow: THREE.ArrowHelper;

  private accentHex: string;
  private secondaryHex: string;
  private spawnTimer = 0;
  private sortedCount = 0;
  private totalScanned = 0;
  private diverterPulse = 0;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    this.root = ctx.root;
    this.accentHex = ctx.spec.theme.accentHex;
    this.secondaryHex = ctx.spec.theme.secondaryHex;

    const aluTex = createBrushedMetalTexture('#64748B', '#94A3B8', ctx.maxAnisotropy);
    const frameMat = new THREE.MeshStandardMaterial({
      map: aluTex,
      roughness: 0.36,
      metalness: 0.84,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.65,
      metalness: 0.35,
    });

    this.beltTex = createConveyorBeltTexture(ctx.maxAnisotropy);
    const beltMat = new THREE.MeshStandardMaterial({
      map: this.beltTex,
      roughness: 0.78,
      metalness: 0.12,
    });

    // 1. Main conveyor deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.26, 2.0), beltMat);
    deck.position.set(0, 1.35, 0);
    deck.receiveShadow = true;
    ctx.root.add(deck);

    // 2. Side extruded rails
    const railGeo = new THREE.BoxGeometry(13.4, 0.36, 0.16);
    const railFront = new THREE.Mesh(railGeo, frameMat);
    railFront.position.set(0, 1.42, 1.06);
    const railBack = new THREE.Mesh(railGeo, frameMat);
    railBack.position.set(0, 1.42, -1.06);
    ctx.root.add(railFront, railBack);

    // 3. Support legs (grounded at y = 0)
    const legGeo = new THREE.BoxGeometry(0.18, 1.35, 0.18);
    for (const lx of [-5.8, -1.8, 2.2, 5.8]) {
      for (const lz of [-0.95, 0.95]) {
        const leg = new THREE.Mesh(legGeo, darkMat);
        leg.position.set(lx, 0.675, lz);
        leg.castShadow = true;
        ctx.root.add(leg);
      }
    }

    // 4. Motorized end rollers
    const rollerGeo = new THREE.CylinderGeometry(0.17, 0.17, 2.02, 20);
    for (const rx of [-6.55, 6.55]) {
      const roller = new THREE.Mesh(rollerGeo, frameMat);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(rx, 1.35, 0);
      this.rollers.push(roller);
      ctx.root.add(roller);
    }

    // 5. Secondary divert chute along +Z at x = 2.0
    const chuteDeck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 4.4), beltMat);
    chuteDeck.position.set(2.0, 1.25, 3.2);
    chuteDeck.receiveShadow = true;
    ctx.root.add(chuteDeck);

    // 6. Optical sensor arch at x = -1.2
    const archPostGeo = new THREE.BoxGeometry(0.18, 1.9, 0.18);
    const p1 = new THREE.Mesh(archPostGeo, frameMat);
    p1.position.set(-1.2, 2.3, 1.06);
    const p2 = new THREE.Mesh(archPostGeo, frameMat);
    p2.position.set(-1.2, 2.3, -1.06);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 2.36), frameMat);
    archTop.position.set(-1.2, 3.28, 0);
    ctx.root.add(p1, p2, archTop);

    // Laser optical beam
    this.laserBeamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.accentHex),
      transparent: true,
      opacity: 0.85,
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 2.05, 8),
      this.laserBeamMat
    );
    beam.rotation.x = Math.PI / 2;
    beam.position.set(-1.2, 1.9, 0);
    ctx.root.add(beam);

    // 7. Pneumatic diverter actuator at x = 2.0, z = -1.45
    const actuatorBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 1.2, 16),
      frameMat
    );
    actuatorBody.rotation.x = Math.PI / 2;
    actuatorBody.position.set(2.0, 1.82, -1.8);
    ctx.root.add(actuatorBody);

    this.diverterArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.34, 0.14),
      new THREE.MeshStandardMaterial({
        color: this.secondaryHex,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    this.diverterArm.position.set(2.0, 1.82, -1.05);
    ctx.root.add(this.diverterArm);

    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(2.0, 2.1, -0.7),
      1.6,
      0xf59e0b,
      0.34,
      0.18
    );
    ctx.root.add(this.forceArrow);

    this.reset(ctx.spec.initialParams);
  }

  private spawnParcel(beltSpeed: number, sensorSensitivity: number): void {
    const isTarget = Math.random() < Math.min(0.85, Math.max(0.2, sensorSensitivity));
    const group = buildCrateAssembly(isTarget, this.accentHex, this.secondaryHex);
    group.position.set(-6.1, 1.48, (Math.random() - 0.5) * 0.25);
    this.root.add(group);
    this.parcels.push({
      group,
      x: -6.1,
      z: group.position.z,
      vx: beltSpeed,
      vz: 0,
      isTarget,
      scanned: false,
      diverted: false,
    });
  }

  reset(params: Record<string, number>): void {
    for (const p of this.parcels) {
      this.root.remove(p.group);
    }
    this.parcels = [];
    this.spawnTimer = 0.2;
    this.sortedCount = 0;
    this.totalScanned = 0;
    this.diverterPulse = 0;
    this.elapsed = 0;
    this.spawnParcel(params.beltSpeed ?? 3.2, params.sensorSensitivity ?? 0.5);
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const beltSpeed = params.beltSpeed ?? 3.2;
    const spawnRate = params.spawnRate ?? 1.1;
    const diverterForce = params.diverterForce ?? 6.0;
    const sensorSensitivity = params.sensorSensitivity ?? 0.5;

    this.elapsed += dt;
    this.beltTex.offset.x -= dt * beltSpeed * 0.42;
    for (const r of this.rollers) {
      r.rotation.z -= dt * beltSpeed * 2.4;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.parcels.length < 10) {
      this.spawnParcel(beltSpeed, sensorSensitivity);
      this.spawnTimer = 1 / Math.max(0.3, spawnRate);
    }

    let beamTriggered = false;
    for (let i = this.parcels.length - 1; i >= 0; i--) {
      const p = this.parcels[i];
      if (!p.diverted) {
        p.vx = beltSpeed;
      } else {
        p.vx *= Math.exp(-3.2 * dt);
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;

      // Optical scanner zone around x = -1.2
      if (Math.abs(p.x - -1.2) < 0.55) {
        beamTriggered = true;
        if (!p.scanned) {
          p.scanned = true;
          this.totalScanned++;
        }
      }

      // Pneumatic diverter gate around x = 2.0
      if (p.isTarget && !p.diverted && Math.abs(p.x - 2.0) < 0.35) {
        p.diverted = true;
        p.vz = diverterForce * 0.62;
        this.diverterPulse = 1.0;
        this.sortedCount++;
      }

      p.group.position.set(p.x, 1.48, p.z);

      if (p.x > 6.6 || p.z > 5.3) {
        this.root.remove(p.group);
        this.parcels.splice(i, 1);
      }
    }

    this.laserBeamMat.color.set(beamTriggered ? this.secondaryHex : this.accentHex);
    this.diverterPulse = Math.max(0, this.diverterPulse - dt * 4.0);
    this.diverterArm.position.z = -1.05 + this.diverterPulse * 0.92;

    this.forceArrow.visible = showVectors && this.diverterPulse > 0.05;
    if (this.forceArrow.visible) {
      this.forceArrow.setLength(0.8 + diverterForce * 0.16, 0.3, 0.16);
    }

    const activeMass = this.parcels.length * 1.6;
    const ke = 0.5 * activeMass * beltSpeed * beltSpeed;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: ke,
      kineticUnit: 'J',
      velocity: beltSpeed,
      velocityUnit: 'm/s',
      forceMagnitude: this.diverterPulse > 0.05 ? diverterForce : beltSpeed * 1.4,
      forceUnit: 'N',
      customMetricLabel: 'Sorted Crates',
      customMetricValue: this.sortedCount,
      customMetricUnit: `/ ${Math.max(1, this.totalScanned)}`,
    };
  }
}

/* ============================================================================
 * 4. OPTICAL PRISM REFRACTION & CAUCHY DISPERSION SOLVER
 * ==========================================================================*/
const SPECTRAL_BANDS = [
  { lambda: 650, color: 0xef4444 },
  { lambda: 600, color: 0xf97316 },
  { lambda: 560, color: 0xeab308 },
  { lambda: 515, color: 0x22c55e },
  { lambda: 470, color: 0x06b6d4 },
  { lambda: 430, color: 0x6366f1 },
  { lambda: 400, color: 0xa855f7 },
];

class OpticalRefractionSolver implements PhysicsSolver {
  private emitterGroup: THREE.Group;
  private incidentRay: THREE.Mesh;
  private internalRays: THREE.Mesh[] = [];
  private exitRays: THREE.Mesh[] = [];
  private spectrumSpots: THREE.Mesh[] = [];
  private normalArrow: THREE.ArrowHelper;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    // 1. Optical breadboard bench
    const boardTex = createOpticalBreadboardTexture(ctx.maxAnisotropy);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 0.4, 8.2),
      new THREE.MeshStandardMaterial({
        map: boardTex,
        roughness: 0.55,
        metalness: 0.45,
      })
    );
    board.position.y = 0.2;
    board.receiveShadow = true;
    ctx.root.add(board);

    const aluTex = createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy);
    const mountMat = new THREE.MeshStandardMaterial({
      map: aluTex,
      roughness: 0.38,
      metalness: 0.82,
    });

    // 2. Machined prism stage pedestal
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.95, 0.55, 32),
      mountMat
    );
    stage.position.set(0, 0.675, 0);
    ctx.root.add(stage);

    // 3. Equilateral triangular flint-glass prism (ExtrudeGeometry)
    const side = 2.9;
    const h = (Math.sqrt(3) / 2) * side;
    const shape = new THREE.Shape();
    shape.moveTo(-side / 2, -h / 3);
    shape.lineTo(side / 2, -h / 3);
    shape.lineTo(0, (2 * h) / 3);
    shape.closePath();

    const prismGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.1,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    prismGeo.rotateX(Math.PI / 2);
    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.05,
      metalness: 0.0,
      transmission: ctx.isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: ctx.isSoftwareGl ? 0.34 : 1.0,
      ior: 1.62,
      thickness: 2.2,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const prism = new THREE.Mesh(prismGeo, prismMat);
    prism.position.set(0, 3.05, 0);
    prism.renderOrder = 3;
    ctx.root.add(prism);

    // Prism wireframe edges for crisp geometric legibility
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(prismGeo),
      new THREE.LineBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.45,
      })
    );
    edges.position.copy(prism.position);
    ctx.root.add(edges);

    // 4. Collimated laser emitter mount on left
    this.emitterGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.9, 16), mountMat);
    post.position.y = 1.15;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 20), mountMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.y = 2.05;
    const aperture = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    aperture.rotation.z = Math.PI / 2;
    aperture.position.set(0.7, 2.05, 0);
    this.emitterGroup.add(post, barrel, aperture);
    ctx.root.add(this.emitterGroup);

    // 5. Detector screen on right
    const screenPost = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.0, 4.4), mountMat);
    screenPost.position.set(5.95, 1.9, 0.8);
    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 2.6),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    screenFace.rotation.y = -Math.PI / 2;
    screenFace.position.set(5.81, 1.9, 0.8);
    ctx.root.add(screenPost, screenFace);

    // 6. Ray meshes
    const unitRayGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 10);
    this.incidentRay = new THREE.Mesh(
      unitRayGeo,
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    ctx.root.add(this.incidentRay);

    for (const band of SPECTRAL_BANDS) {
      const mat = new THREE.MeshBasicMaterial({
        color: band.color,
        transparent: true,
        opacity: 0.9,
      });
      const internalRay = new THREE.Mesh(unitRayGeo, mat);
      const exitRay = new THREE.Mesh(unitRayGeo, mat);
      const spot = new THREE.Mesh(
        new THREE.CircleGeometry(0.18, 16),
        new THREE.MeshBasicMaterial({
          color: band.color,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      spot.rotation.y = -Math.PI / 2;
      this.internalRays.push(internalRay);
      this.exitRays.push(exitRay);
      this.spectrumSpots.push(spot);
      ctx.root.add(internalRay, exitRay, spot);
    }

    this.normalArrow = new THREE.ArrowHelper(
      new THREE.Vector3(-Math.cos(Math.PI / 6), 0, -Math.sin(Math.PI / 6)).normalize(),
      new THREE.Vector3(-0.72, 2.05, 0),
      1.6,
      0x06b6d4,
      0.28,
      0.14
    );
    ctx.root.add(this.normalArrow);
  }

  private orientSegment(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, radiusScale: number): void {
    _vDir.subVectors(b, a);
    const len = Math.max(0.001, _vDir.length());
    mesh.position.copy(a).addScaledVector(_vDir, 0.5);
    mesh.scale.set(radiusScale, len, radiusScale);
    _quat.setFromUnitVectors(_up, _vDir.normalize());
    mesh.quaternion.copy(_quat);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    this.elapsed += dt;
    const incDeg = params.incidentAngle ?? 14;
    const nBase = params.refractiveIndex ?? 1.62;
    const disp = params.dispersion ?? 0.16;
    const power = params.beamIntensity ?? 1.2;

    const beamY = 2.05;
    const entryPt = _vA.set(-0.72, beamY, 0.05);
    const incRad = THREE.MathUtils.degToRad(incDeg);

    // Position laser emitter along incoming ray direction
    const emitterDist = 4.6;
    const startX = entryPt.x - Math.cos(incRad) * emitterDist;
    const startZ = entryPt.z - Math.sin(incRad) * emitterDist;
    this.emitterGroup.position.set(startX, 0, startZ);
    this.emitterGroup.rotation.y = -incRad;

    const beamThickness = 0.7 + power * 0.45;
    _vB.set(startX + Math.cos(incRad) * 0.7, beamY, startZ + Math.sin(incRad) * 0.7);
    this.orientSegment(this.incidentRay, _vB, entryPt, beamThickness * 1.15);

    const apexRad = Math.PI / 3; // 60 deg equilateral prism
    const theta1 = THREE.MathUtils.clamp(incRad + Math.PI / 6, -1.25, 1.25);

    let minDev = 999;
    let maxDev = -999;

    for (let i = 0; i < SPECTRAL_BANDS.length; i++) {
      const band = SPECTRAL_BANDS[i];
      // Cauchy refractive index shift per wavelength
      const norm = (650 - band.lambda) / 250; // 0 (red) -> 1 (violet)
      const nLambda = nBase + disp * (norm - 0.35) * 1.6;

      const sinT2 = THREE.MathUtils.clamp(Math.sin(theta1) / nLambda, -0.98, 0.98);
      const theta2 = Math.asin(sinT2);
      const theta3 = apexRad - theta2;
      const sinT4 = THREE.MathUtils.clamp(nLambda * Math.sin(theta3), -0.99, 0.99);
      const theta4 = Math.asin(sinT4);
      const totalDeviation = theta1 + theta4 - apexRad;

      minDev = Math.min(minDev, totalDeviation);
      maxDev = Math.max(maxDev, totalDeviation);

      // Internal ray exit point on right prism face
      const internalAngle = incRad + (theta1 - theta2) * 0.65;
      const exitX = 0.72 + (norm - 0.5) * 0.08;
      const exitZ = entryPt.z + Math.tan(internalAngle) * 1.44;
      _vC.set(exitX, beamY, exitZ);

      this.orientSegment(this.internalRays[i], entryPt, _vC, beamThickness * 0.58);

      // Exit ray to detector screen at x = 5.8
      const exitDirAngle = incRad + totalDeviation;
      const dx = 5.79 - exitX;
      const targetZ = exitZ + Math.tan(THREE.MathUtils.clamp(exitDirAngle, -1.1, 1.1)) * dx;
      const screenPt = _vB.set(5.79, beamY, THREE.MathUtils.clamp(targetZ, -1.2, 2.75));
      this.orientSegment(this.exitRays[i], _vC, screenPt, beamThickness * 0.72);

      this.spectrumSpots[i].position.set(5.79, beamY, screenPt.z);
      this.spectrumSpots[i].scale.setScalar(0.75 + power * 0.3);
    }

    this.normalArrow.visible = showVectors;

    const spreadDeg = THREE.MathUtils.radToDeg(Math.max(0, maxDev - minDev));
    const phaseVelocity = 299.79 / nBase; // Mm/s inside prism

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: power * 1.0,
      kineticUnit: 'W',
      velocity: phaseVelocity,
      velocityUnit: 'Mm/s',
      forceMagnitude: (power / 299.79) * 1e3,
      forceUnit: 'nN',
      customMetricLabel: 'Spectral Spread',
      customMetricValue: spreadDeg,
      customMetricUnit: 'deg',
    };
  }
}

/* ============================================================================
 * 5. THERMODYNAMICS IDEAL GAS KINETIC CHAMBER SOLVER
 * ==========================================================================*/
class ThermodynamicsGasSolver implements PhysicsSolver {
  private readonly particleCount = 90;
  private readonly radius = 2.15;
  private readonly particleR = 0.12;
  private instanced: THREE.InstancedMesh;
  private pistonGroup: THREE.Group;
  private pressureArrow: THREE.ArrowHelper;

  private px: Float32Array;
  private py: Float32Array;
  private pz: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private vz: Float32Array;

  private elapsed = 0;
  private impulseAccumulator = 0;
  private smoothedPressure = 101.3;

  constructor(ctx: SolverContext) {
    const steelTex = createBrushedMetalTexture('#64748B', '#CBD5E1', ctx.maxAnisotropy);
    const steelMat = new THREE.MeshStandardMaterial({
      map: steelTex,
      roughness: 0.25,
      metalness: 0.9,
    });
    const darkFlangeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.65,
    });

    // 1. Bottom stainless bolted flange (grounded at y = 0)
    const baseFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.75, 0.42, 36),
      steelMat
    );
    baseFlange.position.y = 0.21;
    baseFlange.receiveShadow = true;
    ctx.root.add(baseFlange);

    // 2. Top stainless flange ring
    const topFlange = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.2, 16, 42),
      steelMat
    );
    topFlange.rotation.x = Math.PI / 2;
    topFlange.position.y = 5.45;
    ctx.root.add(topFlange);

    // 3. Four vertical tie-rods
    const tieGeo = new THREE.CylinderGeometry(0.065, 0.065, 5.25, 12);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const rod = new THREE.Mesh(tieGeo, steelMat);
      rod.position.set(Math.cos(a) * 2.52, 2.84, Math.sin(a) * 2.52);
      ctx.root.add(rod);
    }

    // 4. Borosilicate glass vessel (depthWrite: false, renderOrder: 4)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcffafe,
      roughness: 0.06,
      metalness: 0.0,
      transparent: true,
      opacity: ctx.isSoftwareGl ? 0.22 : 0.28,
      clearcoat: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const vessel = new THREE.Mesh(
      new THREE.CylinderGeometry(2.32, 2.32, 5.05, 40, 1, true),
      glassMat
    );
    vessel.position.y = 2.94;
    vessel.renderOrder = 4;
    ctx.root.add(vessel);

    // 5. Movable compression piston assembly
    this.pistonGroup = new THREE.Group();
    const pistonDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(2.22, 2.22, 0.34, 36),
      steelMat
    );
    const sealRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.23, 0.05, 10, 36),
      darkFlangeMat
    );
    sealRing.rotation.x = Math.PI / 2;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 2.2, 16),
      steelMat
    );
    stem.position.y = 1.25;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 1.5, 12),
      steelMat
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.y = 2.35;
    this.pistonGroup.add(pistonDisk, sealRing, stem, handle);
    ctx.root.add(this.pistonGroup);

    // 6. Instanced gas particles
    const sphereGeo = new THREE.SphereGeometry(this.particleR, 14, 12);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    });
    this.instanced = new THREE.InstancedMesh(sphereGeo, sphereMat, this.particleCount);
    this.instanced.frustumCulled = false;
    ctx.root.add(this.instanced);

    this.pressureArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 3.8, 0),
      1.6,
      0xf59e0b,
      0.34,
      0.18
    );
    ctx.root.add(this.pressureArrow);

    this.px = new Float32Array(this.particleCount);
    this.py = new Float32Array(this.particleCount);
    this.pz = new Float32Array(this.particleCount);
    this.vx = new Float32Array(this.particleCount);
    this.vy = new Float32Array(this.particleCount);
    this.vz = new Float32Array(this.particleCount);

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    const temp = params.temperature ?? 380;
    const mass = params.particleMass ?? 2.5;
    const height = params.pistonHeight ?? 3.4;
    const speedScale = Math.sqrt(temp / (mass * 14));

    this.elapsed = 0;
    this.impulseAccumulator = 0;

    for (let i = 0; i < this.particleCount; i++) {
      const r = Math.sqrt(Math.random()) * (this.radius - 0.25);
      const a = Math.random() * Math.PI * 2;
      this.px[i] = Math.cos(a) * r;
      this.pz[i] = Math.sin(a) * r;
      this.py[i] = 0.65 + Math.random() * Math.max(0.8, height - 0.8);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const v = speedScale * (0.65 + Math.random() * 0.75);
      this.vx[i] = Math.sin(phi) * Math.cos(theta) * v;
      this.vy[i] = Math.cos(phi) * v;
      this.vz[i] = Math.sin(phi) * Math.sin(theta) * v;
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const temp = params.temperature ?? 380;
    const pistonH = params.pistonHeight ?? 3.4;
    const mass = params.particleMass ?? 2.5;
    const gravity = params.gravity ?? 0.8;

    this.elapsed += dt;
    const ceilY = 0.52 + pistonH;
    this.pistonGroup.position.y = THREE.MathUtils.damp(
      this.pistonGroup.position.y || ceilY + 0.17,
      ceilY + 0.17,
      10,
      dt
    );

    const targetRms = Math.sqrt(temp / (mass * 14));
    let sumV2 = 0;
    for (let i = 0; i < this.particleCount; i++) {
      sumV2 +=
        this.vx[i] * this.vx[i] +
        this.vy[i] * this.vy[i] +
        this.vz[i] * this.vz[i];
    }
    const currentRms = Math.sqrt(sumV2 / this.particleCount) || 0.1;
    const thermostat = 1 + (targetRms / currentRms - 1) * Math.min(1, dt * 3.5);

    const floorY = 0.56;
    const effectiveCeil = this.pistonGroup.position.y - 0.26;
    const maxR = this.radius - this.particleR;
    let stepImpulse = 0;

    for (let i = 0; i < this.particleCount; i++) {
      this.vx[i] *= thermostat;
      this.vy[i] = this.vy[i] * thermostat - gravity * dt * 0.45;
      this.vz[i] *= thermostat;

      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      // Floor / Piston collisions
      if (this.py[i] < floorY) {
        this.py[i] = floorY;
        this.vy[i] = Math.abs(this.vy[i]);
        stepImpulse += 2 * mass * this.vy[i];
      } else if (this.py[i] > effectiveCeil) {
        this.py[i] = effectiveCeil;
        this.vy[i] = -Math.abs(this.vy[i]);
        stepImpulse += 2 * mass * Math.abs(this.vy[i]);
      }

      // Cylindrical radial wall reflection
      const rSq = this.px[i] * this.px[i] + this.pz[i] * this.pz[i];
      if (rSq > maxR * maxR) {
        const r = Math.sqrt(rSq);
        const nx = this.px[i] / r;
        const nz = this.pz[i] / r;
        this.px[i] = nx * maxR;
        this.pz[i] = nz * maxR;
        const dot = this.vx[i] * nx + this.vz[i] * nz;
        if (dot > 0) {
          this.vx[i] -= 2 * dot * nx;
          this.vz[i] -= 2 * dot * nz;
          stepImpulse += 2 * mass * dot;
        }
      }

      // Update instance transform & velocity-mapped color (cyan -> amber)
      const speed = Math.hypot(this.vx[i], this.vy[i], this.vz[i]);
      const heat = THREE.MathUtils.clamp((speed - 1.5) / 6.5, 0, 1);
      _color.setRGB(
        0.04 + heat * 0.92,
        0.72 - heat * 0.14,
        0.84 - heat * 0.74
      );
      this.instanced.setColorAt(i, _color);
      _mat4.compose(_vA.set(this.px[i], this.py[i], this.pz[i]), _quat.identity(), _scale1);
      this.instanced.setMatrixAt(i, _mat4);
    }

    this.instanced.instanceMatrix.needsUpdate = true;
    if (this.instanced.instanceColor) {
      this.instanced.instanceColor.needsUpdate = true;
    }

    this.impulseAccumulator = stepImpulse;
    const idealPressure = (temp / 300) * (3.4 / pistonH) * 101.3;
    this.smoothedPressure = THREE.MathUtils.lerp(
      this.smoothedPressure,
      idealPressure + this.impulseAccumulator * 0.04,
      0.12
    );

    this.pressureArrow.visible = showVectors;
    if (showVectors) {
      this.pressureArrow.position.set(0, this.pistonGroup.position.y + 0.25, 0);
      this.pressureArrow.setLength(
        THREE.MathUtils.clamp(0.7 + this.smoothedPressure * 0.008, 0.7, 2.8),
        0.34,
        0.18
      );
    }

    const totalKe = 0.5 * mass * sumV2 * 0.12;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: totalKe,
      kineticUnit: 'kJ',
      velocity: currentRms * 118,
      velocityUnit: 'm/s',
      forceMagnitude: this.smoothedPressure * 0.42,
      forceUnit: 'N',
      customMetricLabel: 'Pressure P',
      customMetricValue: this.smoothedPressure,
      customMetricUnit: 'kPa',
    };
  }
}

/* ============================================================================
 * 6. LORENTZ SOLENOID CYCLOTRON PARTICLE TRAP SOLVER (Boris Pusher)
 * ==========================================================================*/
class LorentzCyclotronSolver implements PhysicsSolver {
  private readonly beamCount = 24;
  private particles: THREE.InstancedMesh;
  private leadTrail: ReturnType<typeof createDynamicTrail>;
  private lorentzArrow: THREE.ArrowHelper;

  private pos: THREE.Vector3[] = [];
  private vel: THREE.Vector3[] = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const accent = ctx.spec.theme.accentHex;
    const secondary = ctx.spec.theme.secondaryHex;

    // 1. Machined dark optical baseplate
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.36, 5.2),
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.6,
        metalness: 0.45,
      })
    );
    base.position.y = 0.18;
    base.receiveShadow = true;
    ctx.root.add(base);

    // 2. Copper solenoid helical windings via TubeGeometry
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97742,
      roughness: 0.22,
      metalness: 0.94,
    });
    const pts: THREE.Vector3[] = [];
    const turns = 14;
    const steps = turns * 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * turns * Math.PI * 2;
      const x = -3.6 + t * 7.2;
      pts.push(new THREE.Vector3(x, 2.55 + Math.cos(angle) * 1.65, Math.sin(angle) * 1.65));
    }
    const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, 0.085, 8, false);
    const coil = new THREE.Mesh(coilGeo, copperMat);
    coil.castShadow = true;
    ctx.root.add(coil);

    // 3. End aluminum coil collars & pedestals
    const aluMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.82,
    });
    for (const cx of [-3.65, 3.65]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.16, 12, 36), aluMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(cx, 2.55, 0);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 2.4), aluMat);
      stand.position.set(cx, 0.72, 0);
      ctx.root.add(collar, stand);
    }

    // 4. Subtle magnetic field flux contour loops
    const fluxMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(secondary),
      transparent: true,
      opacity: 0.26,
    });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const loopPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = (i / 48) * Math.PI * 2;
        const x = Math.cos(u) * 5.2;
        const r = 1.9 + Math.sin(u) * 1.35;
        loopPts.push(new THREE.Vector3(x, 2.55 + Math.cos(a) * r, Math.sin(a) * r));
      }
      const loopGeo = new THREE.BufferGeometry().setFromPoints(loopPts);
      ctx.root.add(new THREE.Line(loopGeo, fluxMat));
    }

    // 5. Charged particle beam instances
    const pGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const pMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.1,
    });
    this.particles = new THREE.InstancedMesh(pGeo, pMat, this.beamCount);
    this.particles.frustumCulled = false;
    ctx.root.add(this.particles);

    this.leadTrail = createDynamicTrail(320, accent);
    ctx.root.add(this.leadTrail.line);

    this.lorentzArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 2.55, 0),
      1.4,
      0xf59e0b,
      0.3,
      0.16
    );
    ctx.root.add(this.lorentzArrow);

    this.reset(ctx.spec.initialParams);
  }

  private respawnParticle(i: number, injectionSpeed: number): void {
    const phase = (i / this.beamCount) * Math.PI * 2;
    this.pos[i].set(-4.4 + (i / this.beamCount) * 8.4, 2.55 + Math.cos(phase) * 0.62, Math.sin(phase) * 0.62);
    this.vel[i].set(
      injectionSpeed * 0.72,
      -Math.sin(phase) * injectionSpeed * 0.68,
      Math.cos(phase) * injectionSpeed * 0.68
    );
  }

  reset(params: Record<string, number>): void {
    const speed = params.injectionSpeed ?? 3.2;
    this.elapsed = 0;
    this.pos = [];
    this.vel = [];
    for (let i = 0; i < this.beamCount; i++) {
      this.pos.push(new THREE.Vector3());
      this.vel.push(new THREE.Vector3());
      this.respawnParticle(i, speed);
    }
    this.leadTrail.clear();
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const B = params.magneticField ?? 2.4;
    const E = params.electricField ?? 0.3;
    const qm = params.chargeMassRatio ?? 1.4;
    const speedInj = params.injectionSpeed ?? 3.2;

    this.elapsed += dt;
    const subSteps = 4;
    const h = Math.min(dt, 0.04) / subSteps;

    let leadForceMag = 0;

    for (let i = 0; i < this.beamCount; i++) {
      const p = this.pos[i];
      const v = this.vel[i];

      for (let s = 0; s < subSteps; s++) {
        // Lorentz force: F/m = (q/m)(E_x i + v x B_x i)
        // v x (B, 0, 0) = (0, v_z * B, -v_y * B)
        const ax = qm * E;
        const ay = qm * (v.z * B);
        const az = qm * (-v.y * B);

        // Mild radial centering to keep beam within solenoid bore
        const dy = p.y - 2.55;
        const dz = p.z;
        const r = Math.hypot(dy, dz);
        const pull = r > 1.25 ? -3.5 * (r - 1.25) / r : 0;

        v.x += ax * h;
        v.y += (ay + dy * pull) * h;
        v.z += (az + dz * pull) * h;

        p.addScaledVector(v, h);

        if (i === 0 && s === subSteps - 1) {
          _vB.set(ax, ay, az);
          leadForceMag = _vB.length();
        }
      }

      if (p.x > 4.8 || p.x < -4.8) {
        p.x = p.x > 4.8 ? -4.5 : 4.5;
        p.y = 2.55 + 0.58;
        p.z = 0;
        v.set(speedInj * 0.75, 0, speedInj * 0.66);
        if (i === 0) this.leadTrail.clear();
      }

      _mat4.compose(p, _quat.identity(), _scale1);
      this.particles.setMatrixAt(i, _mat4);
    }

    this.particles.instanceMatrix.needsUpdate = true;
    this.leadTrail.push(this.pos[0].x, this.pos[0].y, this.pos[0].z);
    this.leadTrail.line.visible = showTrails;

    this.lorentzArrow.visible = showVectors;
    if (showVectors && leadForceMag > 0.01) {
      this.lorentzArrow.position.copy(this.pos[0]);
      this.lorentzArrow.setDirection(_vDir.copy(_vB).normalize());
      this.lorentzArrow.setLength(Math.min(2.2, 0.5 + leadForceMag * 0.14), 0.28, 0.14);
    }

    const vLead = this.vel[0].length();
    const vPerp = Math.hypot(this.vel[0].y, this.vel[0].z);
    const larmorR = vPerp / Math.max(0.1, qm * B);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * vLead * vLead * 1.6,
      kineticUnit: 'MeV',
      velocity: vLead,
      velocityUnit: 'Mm/s',
      forceMagnitude: leadForceMag * 1.6,
      forceUnit: 'pN',
      customMetricLabel: 'Larmor Radius',
      customMetricValue: larmorR * 12,
      customMetricUnit: 'cm',
    };
  }
}

/* ============================================================================
 * 7. COUPLED HARMONIC OSCILLATORS & WAVE CHAIN SOLVER
 * ==========================================================================*/
class CoupledOscillatorsSolver implements PhysicsSolver {
  private readonly count = 5;
  private bobs: THREE.Group[] = [];
  private springs: THREE.Mesh[] = [];
  private yPos: number[] = [];
  private yVel: number[] = [];
  private waveLine: THREE.Line;
  private forceArrow: THREE.ArrowHelper;
  private springMat: THREE.MeshStandardMaterial;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const aluTex = createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy);
    const frameMat = new THREE.MeshStandardMaterial({
      map: aluTex,
      roughness: 0.38,
      metalness: 0.82,
    });
    this.springMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.92,
    });

    // Overhead beam & twin side stanchions
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.36, 0.65), frameMat);
    beam.position.set(0, 6.2, 0);
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.36, 6.2, 0.65), frameMat);
    leftPost.position.set(-5.2, 3.1, 0);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.36, 6.2, 0.65), frameMat);
    rightPost.position.set(5.2, 3.1, 0);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.28, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65, metalness: 0.35 })
    );
    base.position.set(0, 0.14, 0);
    ctx.root.add(beam, leftPost, rightPost, base);

    const wavePositions = new Float32Array(this.count * 3);
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePositions, 3));
    this.waveLine = new THREE.Line(
      waveGeo,
      new THREE.LineBasicMaterial({ color: new THREE.Color(ctx.spec.theme.accentHex) })
    );
    ctx.root.add(this.waveLine);

    for (let i = 0; i < this.count; i++) {
      const x = -3.8 + i * 1.9;
      const bob = buildBrassBobAssembly(
        0.46,
        i === 0 ? ctx.spec.theme.secondaryHex : ctx.spec.theme.accentHex,
        ctx.maxAnisotropy
      );
      bob.position.set(x, 3.0, 0);
      this.bobs.push(bob);
      ctx.root.add(bob);

      const springGeo = buildSpringCurveGeometry(0, -1, 9, 0.26);
      const spring = new THREE.Mesh(springGeo, this.springMat);
      spring.position.set(x, 6.02, 0);
      this.springs.push(spring);
      ctx.root.add(spring);
    }

    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 3.0, 0.6),
      1.5,
      0xf59e0b,
      0.3,
      0.16
    );
    ctx.root.add(this.forceArrow);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    this.yPos = [1.1, 0.4, -0.2, -0.5, 0.2];
    this.yVel = [0, 0, 0, 0, 0];
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const k = params.stiffness ?? 16.0;
    const c = params.damping ?? 0.14;
    const driveFreq = params.driveFreq ?? 2.2;
    const kc = params.coupling ?? 6.5;

    this.elapsed += dt;
    const h = Math.min(dt, 0.03) / 4;
    let centerForce = 0;

    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < this.count; i++) {
        let f = -k * this.yPos[i] - c * this.yVel[i];
        if (i > 0) f += kc * (this.yPos[i - 1] - this.yPos[i]);
        if (i < this.count - 1) f += kc * (this.yPos[i + 1] - this.yPos[i]);
        if (i === 0) f += 9.5 * Math.sin(driveFreq * this.elapsed);

        if (i === 2) centerForce = f;
        this.yVel[i] += f * h;
      }
      for (let i = 0; i < this.count; i++) {
        this.yPos[i] = THREE.MathUtils.clamp(this.yPos[i] + this.yVel[i] * h, -1.9, 1.9);
      }
    }

    const posAttr = this.waveLine.geometry.attributes.position as THREE.BufferAttribute;
    let ke = 0;
    let maxV = 0;
    for (let i = 0; i < this.count; i++) {
      const x = -3.8 + i * 1.9;
      const worldY = 3.0 + this.yPos[i];
      this.bobs[i].position.set(x, worldY, 0);
      const springLen = Math.max(0.6, 6.02 - (worldY + 0.45));
      this.springs[i].scale.set(1, springLen, 1);
      posAttr.setXYZ(i, x, worldY, 0.56);
      ke += 0.5 * this.yVel[i] * this.yVel[i];
      maxV = Math.max(maxV, Math.abs(this.yVel[i]));
    }
    posAttr.needsUpdate = true;
    this.waveLine.visible = showTrails;

    this.forceArrow.visible = showVectors;
    if (showVectors) {
      this.forceArrow.position.set(0, 3.0 + this.yPos[2], 0.65);
      this.forceArrow.setDirection(_vDir.set(0, centerForce >= 0 ? 1 : -1, 0));
      this.forceArrow.setLength(
        THREE.MathUtils.clamp(0.4 + Math.abs(centerForce) * 0.08, 0.4, 2.2),
        0.28,
        0.14
      );
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: ke,
      kineticUnit: 'J',
      velocity: maxV,
      velocityUnit: 'm/s',
      forceMagnitude: Math.abs(centerForce),
      forceUnit: 'N',
      customMetricLabel: 'Natural Freq ω₀',
      customMetricValue: Math.sqrt(k),
      customMetricUnit: 'rad/s',
    };
  }
}

/* ============================================================================
 * 8. 3D BALLISTIC PROJECTILE & AERODYNAMIC DRAG SOLVER
 * ==========================================================================*/
class BallisticFieldSolver implements PhysicsSolver {
  private barrelPivot: THREE.Group;
  private projectile: THREE.Group;
  private trail: ReturnType<typeof createDynamicTrail>;
  private velArrow: THREE.ArrowHelper;

  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private elapsed = 0;
  private maxHeight = 0;

  constructor(ctx: SolverContext) {
    const aluTex = createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy);
    const metalMat = new THREE.MeshStandardMaterial({
      map: aluTex,
      roughness: 0.35,
      metalness: 0.84,
    });

    // 1. Launcher base pedestal
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.45, 24), metalMat);
    base.position.set(-6.0, 0.225, 0);
    ctx.root.add(base);

    // 2. Articulated barrel gimbal
    this.barrelPivot = new THREE.Group();
    this.barrelPivot.position.set(-6.0, 0.65, 0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.0, 20), metalMat);
    barrel.rotation.z = -Math.PI / 2;
    barrel.position.x = 0.85;
    this.barrelPivot.add(barrel);
    ctx.root.add(this.barrelPivot);

    // 3. Range target rings along X axis
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    for (const rx of [-2, 1, 4, 7]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 24), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(rx, 0.03, 0);
      ctx.root.add(ring);
    }

    // 4. Aerodynamic finned projectile
    this.projectile = new THREE.Group();
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.55, 16),
      new THREE.MeshStandardMaterial({
        color: ctx.spec.theme.secondaryHex,
        roughness: 0.28,
        metalness: 0.72,
      })
    );
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 0.35;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.45, 16),
      new THREE.MeshStandardMaterial({
        color: ctx.spec.theme.accentHex,
        emissive: ctx.spec.theme.accentHex,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.6,
      })
    );
    body.rotation.z = -Math.PI / 2;
    this.projectile.add(nose, body);
    ctx.root.add(this.projectile);

    this.trail = createDynamicTrail(300, ctx.spec.theme.accentHex);
    ctx.root.add(this.trail.line);

    this.velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      1.6,
      0x06b6d4,
      0.32,
      0.16
    );
    ctx.root.add(this.velArrow);

    this.reset(ctx.spec.initialParams);
  }

  private launch(params: Record<string, number>): void {
    const speed = params.launchSpeed ?? 13.5;
    const angleRad = THREE.MathUtils.degToRad(params.launchAngle ?? 48);
    this.barrelPivot.rotation.z = angleRad;
    this.pos.set(
      -6.0 + Math.cos(angleRad) * 1.9,
      0.65 + Math.sin(angleRad) * 1.9,
      0
    );
    this.vel.set(Math.cos(angleRad) * speed, Math.sin(angleRad) * speed, 0);
    this.maxHeight = this.pos.y;
    this.trail.clear();
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.launch(params);
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const g = params.gravity ?? 9.8;
    const drag = params.airDrag ?? 0.04;
    const angleRad = THREE.MathUtils.degToRad(params.launchAngle ?? 48);
    this.barrelPivot.rotation.z = angleRad;

    this.elapsed += dt;
    const h = Math.min(dt, 0.04);
    const speed = this.vel.length();

    // Quadratic aerodynamic drag + gravity
    const ax = -drag * speed * this.vel.x;
    const ay = -g - drag * speed * this.vel.y;
    this.vel.x += ax * h;
    this.vel.y += ay * h;
    this.pos.addScaledVector(this.vel, h);
    this.maxHeight = Math.max(this.maxHeight, this.pos.y);

    if (this.pos.y <= 0.22) {
      if (this.vel.y < -1.8) {
        this.pos.y = 0.22;
        this.vel.y = -this.vel.y * 0.45;
        this.vel.x *= 0.65;
      } else {
        this.launch(params);
      }
    }
    if (this.pos.x > 13) {
      this.launch(params);
    }

    this.projectile.position.copy(this.pos);
    this.projectile.rotation.z = Math.atan2(this.vel.y, this.vel.x);
    this.trail.push(this.pos.x, this.pos.y, this.pos.z);
    this.trail.line.visible = showTrails;

    this.velArrow.visible = showVectors;
    if (showVectors && speed > 0.1) {
      this.velArrow.position.copy(this.pos);
      this.velArrow.setDirection(_vDir.copy(this.vel).normalize());
      this.velArrow.setLength(Math.min(2.6, 0.4 + speed * 0.12), 0.3, 0.15);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * 1.5 * speed * speed,
      kineticUnit: 'J',
      velocity: speed,
      velocityUnit: 'm/s',
      forceMagnitude: 1.5 * Math.hypot(ax, ay),
      forceUnit: 'N',
      customMetricLabel: 'Apex Altitude',
      customMetricValue: this.maxHeight,
      customMetricUnit: 'm',
    };
  }
}

export function createSolverForSpec(ctx: SolverContext): PhysicsSolver {
  try {
    switch (ctx.spec.archetype) {
      case 'human_heart':
        return new HumanHeartSolver(ctx);
      case 'human_lungs':
        return new HumanLungsSolver(ctx);
      case 'human_brain':
        return new HumanBrainSolver(ctx);
      case 'newtons_cradle':
        return new NewtonsCradleSolver(ctx);
      case 'lorentz_cyclotron':
        return new CyclotronAcceleratorSolver(ctx);
      case 'earth_magnetosphere':
        return new EarthMagnetosphereSolver(ctx);
      case 'rocket_launch':
        return new RocketLaunchSolver(ctx);
      case 'volcanic_eruption':
        return new VolcanicEruptionSolver(ctx);
      case 'planet_mars':
        return new PlanetMarsSolver(ctx);
      case 'dna_helix':
        return new DnaHelixSolver(ctx);
      case 'wind_turbine':
        return new WindTurbineSolver(ctx);
      case 'custom_procedural':
        return new CustomProceduralSolver(ctx);
      case 'orbital_nbody':
        return new OrbitalNBodySolver(ctx);
      case 'double_pendulum':
        return new DoublePendulumSolver(ctx);
      case 'conveyor_sorting':
        return new ConveyorSortingSolver(ctx);
      case 'optical_refraction':
        return new OpticalRefractionSolver(ctx);
      case 'thermodynamics_gas':
        return new ThermodynamicsGasSolver(ctx);
      case 'coupled_oscillators':
        return new NewtonsCradleSolver(ctx);
      case 'ballistic_field':
        return new BallisticFieldSolver(ctx);
      case 'electromagnet':
        return new ElectromagnetSolver(ctx);
      case 'black_hole':
        return new BlackHoleSolver(ctx);
      case 'solar_system':
        return new SolarSystemSolver(ctx);
      case 'tesla_coil':
        return new TeslaCoilSolver(ctx);
      case 'van_de_graaff':
        return new VanDeGraaffSolver(ctx);
      case 'simple_pendulum':
        return new SimplePendulumSolver(ctx);
      case 'hydraulic_press':
        return new HydraulicPressSolver(ctx);
      case 'dc_motor':
        return new DcMotorSolver(ctx);
      case 'periscope':
        return new PeriscopeSolver(ctx);
      case 'laser_alarm':
        return new LaserAlarmSolver(ctx);
      case 'maglev_train':
        return new MaglevTrainSolver(ctx);
      case 'bohr_atom':
        return new BohrAtomSolver(ctx);
      case 'human_eye':
        return new HumanEyeSolver(ctx);
      case 'water_cycle':
        return new WaterCycleSolver(ctx);
      case 'tokamak_fusion':
        return new TokamakFusionSolver(ctx);
      case 'quantum_computer':
        return new QuantumComputerSolver(ctx);
      case 'jet_engine':
        return new JetEngineSolver(ctx);
      case 'steam_engine':
        return new SteamEngineSolver(ctx);
      case 'wm_footstep_piezo':
        return new FootstepPiezoSolver(ctx);
      case 'wm_co2_hydrogen':
        return new Co2HydrogenSolver(ctx);
      case 'wm_acid_base_ph':
        return new AcidBasePhSolver(ctx);
      case 'wm_motion_robot':
        return new MotionSensorRobotSolver(ctx);
      case 'wm_obstacle_car':
        return new ObstacleAvoidingCarSolver(ctx);
      case 'wm_line_follower':
        return new LineFollowerSolver(ctx);
      case 'wm_hydraulic_arm':
        return new HydraulicArmSolver(ctx);
      case 'wm_solar_tracker':
        return new SolarTrackerSolver(ctx);
      case 'wm_water_purifier':
        return new WaterPurifierSolver(ctx);
      case 'wm_maglev_track':
        return new MaglevTrackSolver(ctx);
      case 'wm_smart_irrigation':
        return new SmartIrrigationSolver(ctx);
      case 'wm_wind_hydro':
        return new WindHydroSolver(ctx);
      case 'wm_seismograph':
        return new SeismographSolver(ctx);
      case 'wm_coil_train':
        return new CopperCoilTrainSolver(ctx);
      case 'wm_electroplating':
        return new ElectroplatingCellSolver(ctx);
      default:
        return new CustomProceduralSolver(ctx);
    }
  } catch (err) {
    console.error('[createSolverForSpec] Failed to instantiate solver for', ctx.spec.archetype, err);
    return new CustomProceduralSolver(ctx);
  }
}
