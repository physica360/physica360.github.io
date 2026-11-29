import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';
import {
  createBrushedMetalTexture,
  createLavaTexture,
  createPolishedWoodTexture,
} from './proceduralTextures';

const _v = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _sc = new THREE.Vector3();

function tagGroup(obj: THREE.Object3D, tag: 'outer' | 'internal' | 'field') {
  obj.traverse((c) => {
    c.userData.layerTag = tag;
  });
}

/* ============================================================================
 * 10. SIMPLE PENDULUM HARMONIC LAB
 * ==========================================================================*/
export class SimplePendulumSolver implements PhysicsSolver {
  private cordMesh: THREE.Mesh;
  private bobMesh: THREE.Mesh;
  private velArrow: THREE.ArrowHelper;
  private angle = 0.55;
  private omega = 0;
  private elapsed = 0;
  private readonly pivotY = 5.4;

  constructor(ctx: SolverContext) {
    const woodMat = new THREE.MeshStandardMaterial({ map: createPolishedWoodTexture(ctx.maxAnisotropy), roughness: 0.35 });
    const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.18, metalness: 0.92, clearcoat: 0.5 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 3.0), woodMat);
    base.position.y = 0.18;
    ctx.root.add(base);

    // Dual A-frame gantry uprights + crossbar
    for (const sx of [-1.45, 1.45]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 16), steelMat);
      leg.position.set(sx, 2.8, 0);
      leg.rotation.z = sx < 0 ? -0.14 : 0.14;
      ctx.root.add(leg);
    }
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 18), steelMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.y = this.pivotY;
    ctx.root.add(crossbar);

    // Protractor Scale Arc
    const protractor = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.25, 48, 1, Math.PI * 1.15, Math.PI * 0.7),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    protractor.position.set(0, this.pivotY, -0.05);
    tagGroup(protractor, 'field');
    ctx.root.add(protractor);

    this.cordMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    this.bobMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 36, 28), brassMat);
    this.bobMesh.castShadow = true;
    ctx.root.add(this.cordMesh, this.bobMesh);

    this.velArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1.2, 0x38bdf8, 0.3, 0.16);
    ctx.root.add(this.velArrow);

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.angle = THREE.MathUtils.degToRad(params.startAngle ?? 32);
    this.omega = 0;
  }

  update(dt: number, params: Record<string, number>, showVectors: boolean): TelemetrySnapshot {
    const L = params.cordLength ?? 3.4;
    const g = params.gravity ?? 9.81;
    const mass = params.bobMass ?? 2.0;

    const steps = 6;
    const h = Math.min(0.04, dt) / steps;
    for (let i = 0; i < steps; i++) {
      const alpha = -(g / L) * Math.sin(this.angle);
      this.omega += alpha * h;
      this.omega *= 0.9997;
      this.angle += this.omega * h;
    }
    this.elapsed += dt;

    const bx = Math.sin(this.angle) * L;
    const by = this.pivotY - Math.cos(this.angle) * L;
    this.bobMesh.position.set(bx, by, 0);
    this.bobMesh.scale.setScalar(0.75 + mass * 0.12);

    this.cordMesh.position.set(bx * 0.5, this.pivotY - Math.cos(this.angle) * L * 0.5, 0);
    this.cordMesh.scale.set(1, L, 1);
    this.cordMesh.rotation.z = this.angle;

    const vTan = Math.abs(this.omega * L);
    this.velArrow.visible = showVectors && vTan > 0.08;
    if (this.velArrow.visible) {
      this.velArrow.position.set(bx, by, 0);
      const dirX = Math.cos(this.angle) * Math.sign(this.omega || 1);
      const dirY = Math.sin(this.angle) * Math.sign(this.omega || 1);
      this.velArrow.setDirection(new THREE.Vector3(dirX, dirY, 0).normalize());
      this.velArrow.setLength(Math.min(2.2, 0.4 + vTan * 0.35), 0.3, 0.16);
    }

    const period = 2 * Math.PI * Math.sqrt(L / g);
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * mass * vTan * vTan,
      kineticUnit: 'J',
      velocity: vTan,
      velocityUnit: 'm/s',
      forceMagnitude: mass * g * Math.sin(Math.abs(this.angle)),
      forceUnit: 'N',
      customMetricLabel: 'Period T',
      customMetricValue: period,
      customMetricUnit: 's',
    };
  }
}

/* ============================================================================
 * 11. HYDRAULIC PRESS (Pascal's Law Communicating Cylinders)
 * ==========================================================================*/
export class HydraulicPressSolver implements PhysicsSolver {
  private smallPiston: THREE.Group;
  private largePiston: THREE.Group;
  private leftFluid: THREE.Mesh;
  private rightFluid: THREE.Mesh;
  private springCoil: THREE.Mesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const frameMat = new THREE.MeshStandardMaterial({ map: createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy), roughness: 0.35, metalness: 0.85 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.08, transmission: 0.85, opacity: 0.32, transparent: true, side: THREE.DoubleSide });
    const fluidMat = new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.12, transmission: 0.5, opacity: 0.82, transparent: true });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.1, metalness: 0.96 });

    // Steel Press Gantry Frame
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.5, 2.8), frameMat);
    base.position.y = 0.25;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 2.2), frameMat);
    archTop.position.set(1.2, 4.9, 0);
    for (const px of [-0.45, 2.85]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.5, 16), chromeMat);
      col.position.set(px, 2.65, 0);
      ctx.root.add(col);
    }
    ctx.root.add(base, archTop);

    // Small Input Cylinder (Left, radius 0.45) + Large Output Cylinder (Right, radius 1.15)
    const cylL = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 2.4, 28, 1, true), glassMat);
    cylL.position.set(-1.95, 1.7, 0);
    const cylR = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 2.4, 36, 1, true), glassMat);
    cylR.position.set(1.2, 1.7, 0);
    const bridgePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.2, 20), glassMat);
    bridgePipe.rotation.z = Math.PI / 2;
    bridgePipe.position.set(-0.35, 0.72, 0);
    tagGroup(cylL, 'outer');
    tagGroup(cylR, 'outer');
    ctx.root.add(cylL, cylR, bridgePipe);

    // Incompressible Hydraulic Oil Columns
    this.leftFluid = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 1.6, 24), fluidMat);
    this.leftFluid.position.set(-1.95, 1.3, 0);
    this.rightFluid = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 1.2, 32), fluidMat);
    this.rightFluid.position.set(1.2, 1.1, 0);
    const pipeFluid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.1, 16), fluidMat);
    pipeFluid.rotation.z = Math.PI / 2;
    pipeFluid.position.set(-0.35, 0.72, 0);
    tagGroup(this.leftFluid, 'internal');
    tagGroup(this.rightFluid, 'internal');
    ctx.root.add(this.leftFluid, this.rightFluid, pipeFluid);

    // Small Input Piston & Large Output Ram
    this.smallPiston = new THREE.Group();
    this.smallPiston.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 24), chromeMat),
      (() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 16), chromeMat); m.position.y = 0.8; return m; })()
    );
    ctx.root.add(this.smallPiston);

    this.largePiston = new THREE.Group();
    this.largePiston.add(
      new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.28, 32), chromeMat),
      (() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.3, 20), chromeMat); m.position.y = 0.75; return m; })(),
      (() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 28), frameMat); m.position.y = 1.45; return m; })()
    );
    ctx.root.add(this.largePiston);

    // Calibrated Load Spring under Upper Press Crossbar + Glowing Pressure Dial Gauge + Brass Billet Specimen
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const a = t * Math.PI * 10;
      pts.push(new THREE.Vector3(1.2 + Math.cos(a) * 0.42, 3.4 + t * 1.2, Math.sin(a) * 0.42));
    }
    this.springCoil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.06, 10, false), chromeMat);
    const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.9 }));
    gaugeBody.rotation.x = Math.PI / 2;
    gaugeBody.position.set(-0.35, 1.32, 0.16);
    const gaugeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 12), chromeMat);
    gaugeStem.position.set(-0.35, 0.95, 0.16);
    const gaugeDial = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshBasicMaterial({ color: 0xfefce8 }));
    gaugeDial.position.set(-0.35, 1.32, 0.23);
    ctx.root.add(this.springCoil, gaugeBody, gaugeStem, gaugeDial);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const inputForce = params.inputForce ?? 120;
    const areaRatio = params.areaRatio ?? 6.25;
    const stroke = params.strokePos ?? 0.5;
    this.elapsed += dt;

    // Input displacement d1 vs Output displacement d2 = d1 / areaRatio
    const d1 = stroke * (0.65 + 0.3 * Math.sin(this.elapsed * 1.8));
    const d2 = d1 / Math.max(2, areaRatio * 0.6);

    const hLeft = Math.max(0.4, 1.8 - d1);
    const hRight = Math.min(2.1, 1.1 + d2 * 1.6);

    this.leftFluid.scale.set(1, hLeft / 1.6, 1);
    this.leftFluid.position.y = 0.5 + hLeft * 0.5;
    this.smallPiston.position.set(-1.95, 0.5 + hLeft, 0);

    this.rightFluid.scale.set(1, hRight / 1.2, 1);
    this.rightFluid.position.y = 0.5 + hRight * 0.5;
    this.largePiston.position.set(1.2, 0.5 + hRight, 0);

    const platenTopY = 0.5 + hRight + 1.54;
    const springH = Math.max(0.35, 4.65 - platenTopY);
    this.springCoil.scale.set(1, springH / 1.2, 1);
    this.springCoil.position.y = platenTopY - 3.4 * (springH / 1.2);

    const outForce = inputForce * areaRatio;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: inputForce * d1,
      kineticUnit: 'J',
      velocity: areaRatio,
      velocityUnit: '× Gain',
      forceMagnitude: outForce,
      forceUnit: 'N',
      customMetricLabel: 'Pascal Pressure',
      customMetricValue: inputForce / 0.01,
      customMetricUnit: 'Pa',
    };
  }
}

/* ============================================================================
 * 12. DC ELECTRIC MOTOR (Stator Magnets, Armature Coil & Split Commutator)
 * ==========================================================================*/
export class DcMotorSolver implements PhysicsSolver {
  private rotorGroup: THREE.Group;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const woodMat = new THREE.MeshStandardMaterial({ map: createPolishedWoodTexture(ctx.maxAnisotropy), roughness: 0.35 });
    const northMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.25 });
    const southMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4, metalness: 0.25 });
    const copperMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92, clearcoat: 0.5 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.9 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.38, 4.0), woodMat);
    base.position.y = 0.19;
    ctx.root.add(base);

    // North & South Curved Laminated Pole Shoes + Iron Base Yoke
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.3, 2.3), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.85 }));
    yoke.position.set(0, 0.52, 0);
    const magL = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 24, 1, false, Math.PI * 0.65, Math.PI * 0.7), northMat);
    magL.rotation.x = Math.PI / 2;
    magL.position.set(-0.85, 2.4, 0);
    const magR = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 24, 1, false, -Math.PI * 0.35, Math.PI * 0.7), southMat);
    magR.rotation.x = Math.PI / 2;
    magR.position.set(0.85, 2.4, 0);
    tagGroup(magL, 'outer');
    tagGroup(magR, 'outer');
    ctx.root.add(yoke, magL, magR);

    // Spinning Slotted Iron Armature Drum + Copper Armature Coils + Split-Ring Brass Commutator
    this.rotorGroup = new THREE.Group();
    this.rotorGroup.position.set(0, 2.4, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95 }));
    shaft.rotation.x = Math.PI / 2;
    const ironDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.65, 24), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.88 }));
    ironDrum.rotation.x = Math.PI / 2;
    this.rotorGroup.add(shaft, ironDrum);

    // Copper coil loop frame
    const loopPts = [
      new THREE.Vector3(-0.95, 0, -1.0),
      new THREE.Vector3(-0.95, 0, 1.0),
      new THREE.Vector3(0.95, 0, 1.0),
      new THREE.Vector3(0.95, 0, -1.0),
      new THREE.Vector3(-0.95, 0, -1.0),
    ];
    for (let layer = 0; layer < 3; layer++) {
      const coil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts), 40, 0.06, 10, false),
        copperMat
      );
      coil.scale.setScalar(1 - layer * 0.09);
      this.rotorGroup.add(coil);
    }

    // Split-ring Commutator Halves
    const commA = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 20, 1, false, 0.15, Math.PI - 0.3), brassMat);
    commA.rotation.x = Math.PI / 2;
    commA.position.z = 1.65;
    const commB = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 20, 1, false, Math.PI + 0.15, Math.PI - 0.3), brassMat);
    commB.rotation.x = Math.PI / 2;
    commB.position.z = 1.65;
    this.rotorGroup.add(commA, commB);

    tagGroup(this.rotorGroup, 'internal');
    ctx.root.add(this.rotorGroup);

    // Carbon Brushes & Pillar Supports
    const brushMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    for (const sx of [-0.36, 0.36]) {
      const brush = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.36), brushMat);
      brush.position.set(sx, 2.4, 1.65);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.0, 12), brassMat);
      pillar.position.set(sx * 1.35, 1.35, 1.65);
      ctx.root.add(brush, pillar);
    }

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const volts = params.voltage ?? 12;
    const magB = params.statorFlux ?? 0.8;
    this.elapsed += dt;
    const omega = (volts / 12) * (0.6 + magB * 0.8) * 6.5;
    this.rotorGroup.rotation.z += dt * omega;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: volts * (1.2 + magB),
      kineticUnit: 'W',
      velocity: (omega * 60) / (Math.PI * 2),
      velocityUnit: 'RPM',
      forceMagnitude: magB * volts * 0.18,
      forceUnit: 'N·m Torque',
      customMetricLabel: 'Back EMF',
      customMetricValue: volts * 0.82,
      customMetricUnit: 'V',
    };
  }
}

/* ============================================================================
 * 13. PERISCOPE (Law of Reflection via Dual 45° Mirrors)
 * ==========================================================================*/
export class PeriscopeSolver implements PhysicsSolver {
  private rayParticles: THREE.InstancedMesh;
  private readonly pCount = 36;
  private tProgress = new Float32Array(36);
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const tubeMat = new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.25, metalness: 0.88, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92, clearcoat: 0.5 });
    const mirrorMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.02, metalness: 1.0, clearcoat: 1.0 });

    // Cutaway Z-shaped Cylindrical Submarine Periscope Housing with Brass Collars & Objective Lens
    const vertShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 3.6, 28, 1, true), tubeMat);
    vertShaft.position.set(0, 2.7, 0);
    const topHood = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.55, 24, 1, true), tubeMat);
    topHood.rotation.z = Math.PI / 2;
    topHood.position.set(-0.72, 4.1, 0);
    const botHood = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.55, 24, 1, true), tubeMat);
    botHood.rotation.z = Math.PI / 2;
    botHood.position.set(0.72, 1.3, 0);
    for (const cy of [1.9, 2.7, 3.5]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.045, 10, 28), brassMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, cy, 0);
      ctx.root.add(collar);
    }
    const objLens = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), mirrorMat);
    objLens.rotation.z = Math.PI / 2;
    objLens.position.set(-1.48, 4.1, 0);
    const eyePiece = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.28, 24), brassMat);
    eyePiece.rotation.z = Math.PI / 2;
    eyePiece.position.set(1.52, 1.3, 0);
    tagGroup(vertShaft, 'outer');
    tagGroup(topHood, 'outer');
    tagGroup(botHood, 'outer');
    ctx.root.add(vertShaft, topHood, botHood, objLens, eyePiece);

    // Top & Bottom 45° Silvered Optical Mirrors
    const mirrorTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.8), mirrorMat);
    mirrorTop.position.set(0, 4.1, 0);
    mirrorTop.rotation.z = Math.PI / 4;
    const mirrorBot = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.8), mirrorMat);
    mirrorBot.position.set(0, 1.3, 0);
    mirrorBot.rotation.z = Math.PI / 4;
    tagGroup(mirrorTop, 'internal');
    tagGroup(mirrorBot, 'internal');
    ctx.root.add(mirrorTop, mirrorBot);

    // Crisp Green Light Beam Line Path
    const beamPts = [
      new THREE.Vector3(-2.4, 4.1, 0),
      new THREE.Vector3(0, 4.1, 0),
      new THREE.Vector3(0, 1.3, 0),
      new THREE.Vector3(2.4, 1.3, 0),
    ];
    const beamLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(beamPts),
      new THREE.LineBasicMaterial({ color: 0x34d399 })
    );
    ctx.root.add(beamLine);

    // Animated Photon Wavefronts travelling along Z-path
    this.rayParticles = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.08, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }),
      this.pCount
    );
    this.rayParticles.frustumCulled = false;
    ctx.root.add(this.rayParticles);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.pCount; i++) this.tProgress[i] = i / this.pCount;
  }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const speed = params.photonSpeed ?? 1.0;
    this.elapsed += dt;

    for (let i = 0; i < this.pCount; i++) {
      this.tProgress[i] = (this.tProgress[i] + dt * 0.45 * speed) % 1;
      const u = this.tProgress[i];
      if (u < 0.33) {
        const s = u / 0.33;
        _v.set(THREE.MathUtils.lerp(-2.4, 0, s), 4.1, 0);
      } else if (u < 0.68) {
        const s = (u - 0.33) / 0.35;
        _v.set(0, THREE.MathUtils.lerp(4.1, 1.3, s), 0);
      } else {
        const s = (u - 0.68) / 0.32;
        _v.set(THREE.MathUtils.lerp(0, 2.4, s), 1.3, 0);
      }
      _m4.compose(_v, _q.identity(), _sc.setScalar(1));
      this.rayParticles.setMatrixAt(i, _m4);
    }
    this.rayParticles.instanceMatrix.needsUpdate = true;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 2.33,
      kineticUnit: 'eV Photon',
      velocity: 3.0e8,
      velocityUnit: 'm/s',
      forceMagnitude: 45,
      forceUnit: '° θ_i = θ_r',
      customMetricLabel: 'Mirror Reflections',
      customMetricValue: 2,
      customMetricUnit: 'surfaces',
    };
  }
}

/* ============================================================================
 * 14. LASER SECURITY ALARM SYSTEM (Z-Bounce + Intruder Beam Break Siren)
 * ==========================================================================*/
export class LaserAlarmSolver implements PhysicsSolver {
  private intruder: THREE.Mesh;
  private alarmLight: THREE.Mesh;
  private beamFinal: THREE.Line;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.5 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.95 });

    const table = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 4.8), boardMat);
    table.position.y = 0.18;
    ctx.root.add(table);

    // Ruby Laser Emitter Tower
    const laserBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.5), chromeMat);
    laserBox.position.set(-2.8, 1.3, 1.6);
    ctx.root.add(laserBox);

    // Mirror 1 & Mirror 2
    for (const [mx, mz, ry] of [[-2.6, -1.6, Math.PI / 4], [2.4, -1.6, -Math.PI / 4]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 12), chromeMat);
      post.position.set(mx, 0.85, mz);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.08), chromeMat);
      mir.position.set(mx, 1.3, mz);
      mir.rotation.y = ry;
      ctx.root.add(post, mir);
    }

    // Photodiode Receiver & Siren Beacon
    const rx = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    rx.position.set(2.4, 1.3, 1.6);
    this.alarmLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 })
    );
    this.alarmLight.position.set(2.4, 1.9, 1.6);
    ctx.root.add(rx, this.alarmLight);

    // Continuous Beam segments 1 -> 2
    const beamMat = new THREE.LineBasicMaterial({ color: 0xf43f5e });
    const leg12 = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.4, 1.3, 1.6),
        new THREE.Vector3(-2.6, 1.3, -1.6),
        new THREE.Vector3(2.4, 1.3, -1.6),
      ]),
      beamMat
    );
    this.beamFinal = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(2.4, 1.3, -1.6), new THREE.Vector3(2.4, 1.3, 1.6)]),
      beamMat
    );
    ctx.root.add(leg12, this.beamFinal);

    // Moving Intruder Test Block
    this.intruder = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.1, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
    );
    this.intruder.position.set(2.4, 0.9, 0);
    ctx.root.add(this.intruder);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const intruderX = params.intruderOffset ?? 0;
    this.elapsed += dt;
    const xPos = 2.4 + intruderX;
    this.intruder.position.x = xPos;
    const beamBroken = Math.abs(xPos - 2.4) < 0.45;

    const pos = this.beamFinal.geometry.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(1, 2.4, 1.3, beamBroken ? -0.35 : 1.6);
    pos.needsUpdate = true;

    const alarmMat = this.alarmLight.material as THREE.MeshStandardMaterial;
    alarmMat.emissiveIntensity = beamBroken ? 1.5 + Math.sin(this.elapsed * 22) * 1.4 : 0.1;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: beamBroken ? 0 : 5.0,
      kineticUnit: 'mW Rx',
      velocity: 650,
      velocityUnit: 'nm λ',
      forceMagnitude: beamBroken ? 105 : 0,
      forceUnit: 'dB Alarm',
      customMetricLabel: 'Beam Status',
      customMetricValue: beamBroken ? 0 : 1,
      customMetricUnit: beamBroken ? 'BROKEN!' : 'ARMED',
    };
  }
}

/* ============================================================================
 * 15. HUMAN EYE (Cutaway Sclera, Cornea, Dilating Iris, Lens & Retina)
 * ==========================================================================*/
export class HumanEyeSolver implements PhysicsSolver {
  private pupilMesh: THREE.Mesh;
  private lightRays: THREE.Line[] = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const group = new THREE.Group();
    group.position.set(0, 2.6, 0);
    ctx.root.add(group);

    // Cutaway Sclera Outer Shell with front window (phi = 0.15π..0.85π) facing +Z camera!
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(2.05, 48, 36, Math.PI * 0.88, Math.PI * 1.24),
      new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, clearcoat: 0.7, side: THREE.DoubleSide })
    );
    const muscleMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.45, clearcoat: 0.3 });
    for (const [my, mz, rotX] of [[1.75, 0, -0.25], [-1.75, 0, 0.25], [0, -1.75, 0]]) {
      const muscle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.95, 14), muscleMat);
      muscle.rotation.z = Math.PI / 2 + rotX;
      muscle.position.set(-0.6, my, mz);
      group.add(muscle);
    }
    tagGroup(sclera, 'outer');
    group.add(sclera);

    // Golden-Amber Retina Inner Lining + Optic Disc & Fovea Spot
    const retina = new THREE.Mesh(
      new THREE.SphereGeometry(1.94, 40, 28, Math.PI * 0.9, Math.PI * 1.2),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.38, side: THREE.DoubleSide })
    );
    const opticNerve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 1.8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 })
    );
    opticNerve.rotation.z = Math.PI / 2;
    opticNerve.position.set(-2.5, -0.15, 0);
    const macula = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    macula.position.set(-1.9, 0, 0);
    const ciliaryRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.09, 12, 32, Math.PI * 1.2),
      muscleMat
    );
    ciliaryRing.rotation.y = Math.PI / 2;
    ciliaryRing.rotation.z = Math.PI * 0.4;
    ciliaryRing.position.set(1.0, 0, 0);
    tagGroup(retina, 'internal');
    group.add(retina, opticNerve, macula, ciliaryRing);

    // Translucent Cornea Dome anteriorly (+X direction)
    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.05, transmission: 0.85, opacity: 0.45, transparent: true, clearcoat: 1.0 })
    );
    cornea.rotation.z = -Math.PI / 2;
    cornea.position.set(1.38, 0, 0);
    group.add(cornea);

    // Pigmented Iris & Dilating Pupil
    const iris = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.88, 36),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, side: THREE.DoubleSide })
    );
    iris.rotation.y = Math.PI / 2;
    iris.position.set(1.42, 0, 0);
    this.pupilMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.37, 28),
      new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })
    );
    this.pupilMesh.rotation.y = Math.PI / 2;
    this.pupilMesh.position.set(1.43, 0, 0);
    group.add(iris, this.pupilMesh);

    // Biconvex Crystalline Lens
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 32, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xf0f9ff, roughness: 0.04, transmission: 0.88, opacity: 0.65, transparent: true, ior: 1.42 })
    );
    lens.scale.set(0.45, 1.0, 1.0);
    lens.position.set(0.95, 0, 0);
    tagGroup(lens, 'internal');
    group.add(lens);

    // Incoming Light Rays Focusing on Retina
    const rayMat = new THREE.LineBasicMaterial({ color: 0xfde047 });
    for (const yOff of [-0.45, 0, 0.45]) {
      const pts = [new THREE.Vector3(3.4, yOff, 0), new THREE.Vector3(1.0, yOff * 0.72, 0), new THREE.Vector3(-1.9, 0, 0)];
      const ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), rayMat);
      tagGroup(ray, 'field');
      this.lightRays.push(ray);
      group.add(ray);
    }

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const dilation = params.pupilDilation ?? 1.0;
    const focusShift = params.lensFocus ?? 0.0;
    this.elapsed += dt;
    this.pupilMesh.scale.setScalar(0.65 + dilation * 0.45);

    this.lightRays.forEach((ray, idx) => {
      const yOff = (idx - 1) * 0.45 * (0.7 + dilation * 0.3);
      const pos = ray.geometry.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(0, 3.4, yOff, 0);
      pos.setXYZ(1, 1.0, yOff * 0.72, 0);
      pos.setXYZ(2, -1.9 + focusShift * 0.45, 0, 0);
      pos.needsUpdate = true;
    });

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 59 + focusShift * 4,
      kineticUnit: 'Diopters',
      velocity: dilation * 4.5,
      velocityUnit: 'mm Pupil',
      forceMagnitude: 1.42,
      forceUnit: 'n (Lens)',
      customMetricLabel: 'Retinal Focus',
      customMetricValue: Math.abs(focusShift) < 0.15 ? 20 : 40,
      customMetricUnit: '20/20',
    };
  }
}

/* ============================================================================
 * 16. WATER CYCLE MODEL (Ocean, Mountain, Sun, Evaporation, Clouds & Rain)
 * ==========================================================================*/
export class WaterCycleSolver implements PhysicsSolver {
  private vapor: THREE.InstancedMesh;
  private rain: THREE.InstancedMesh;
  private readonly pCount = 70;
  private vx = new Float32Array(70);
  private vy = new Float32Array(70);
  private vz = new Float32Array(70);
  private rx = new Float32Array(70);
  private ry = new Float32Array(70);
  private rz = new Float32Array(70);
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    // Ocean Basin (Left) + Land & Mountain Peak (Right)
    const ocean = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.7, 5.2),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.12, metalness: 0.1, clearcoat: 0.85, opacity: 0.9, transparent: true })
    );
    ocean.position.set(-2.1, 0.35, 0);
    const land = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 5.2), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
    land.position.set(2.3, 0.42, 0);
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.9, 18), new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 }));
    mountain.position.set(2.8, 2.25, 0);
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.05, 18), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    snowCap.position.set(2.8, 3.22, 0);
    ctx.root.add(ocean, land, mountain, snowCap);

    // Radiant Sun
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 18), new THREE.MeshStandardMaterial({ map: createLavaTexture(ctx.maxAnisotropy), emissive: 0xfbbf24, emissiveIntensity: 2.0 }));
    sun.position.set(-3.4, 5.2, -1.2);
    ctx.root.add(sun);

    // Volumetric Cumulus Cloud Group
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
    for (const [cx, cy, cz, r] of [[0.8, 4.9, 0, 0.72], [1.6, 5.1, 0.2, 0.85], [2.4, 4.85, -0.1, 0.75], [2.9, 4.75, 0.15, 0.6]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), cloudMat);
      puff.position.set(cx, cy, cz);
      ctx.root.add(puff);
    }

    this.vapor = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 }), this.pCount);
    this.rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), this.pCount);
    this.vapor.frustumCulled = false;
    this.rain.frustumCulled = false;
    ctx.root.add(this.vapor, this.rain);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.pCount; i++) {
      this.vx[i] = -3.8 + Math.random() * 3.4;
      this.vy[i] = 0.8 + Math.random() * 4.0;
      this.vz[i] = (Math.random() - 0.5) * 3.6;
      this.rx[i] = 0.8 + Math.random() * 2.6;
      this.ry[i] = 1.0 + Math.random() * 3.8;
      this.rz[i] = (Math.random() - 0.5) * 2.2;
    }
  }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const solar = params.solarHeat ?? 1.2;
    const rainRate = params.precipitation ?? 1.0;
    this.elapsed += dt;

    for (let i = 0; i < this.pCount; i++) {
      this.vy[i] += dt * 1.4 * solar;
      this.vx[i] += dt * 0.45 * solar;
      if (this.vy[i] > 4.9) {
        this.vx[i] = -3.8 + Math.random() * 3.2;
        this.vy[i] = 0.75;
      }
      _m4.compose(_v.set(this.vx[i], this.vy[i], this.vz[i]), _q.identity(), _sc.setScalar(1));
      this.vapor.setMatrixAt(i, _m4);

      this.ry[i] -= dt * 3.6 * rainRate;
      if (this.ry[i] < 0.9) {
        this.ry[i] = 4.75;
        this.rx[i] = 0.8 + Math.random() * 2.6;
      }
      _m4.compose(_v.set(this.rx[i], this.ry[i], this.rz[i]), _q.identity(), _sc.setScalar(1));
      this.rain.setMatrixAt(i, _m4);
    }
    this.vapor.instanceMatrix.needsUpdate = true;
    this.rain.instanceMatrix.needsUpdate = true;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: solar * 1000,
      kineticUnit: 'W/m²',
      velocity: rainRate * 8.5,
      velocityUnit: 'mm/hr',
      forceMagnitude: solar * 28,
      forceUnit: '°C Sea',
      customMetricLabel: 'Condensation',
      customMetricValue: 100,
      customMetricUnit: '% RH',
    };
  }
}

/* ============================================================================
 * 17. HIGH-BYPASS TURBOFAN JET ENGINE (Cutaway Cowling, Compressor, Combustor & Mach Plume)
 * ==========================================================================*/
export class JetEngineSolver implements PhysicsSolver {
  private rotorGroup: THREE.Group;
  private flameCore: THREE.Mesh;
  private flameInner: THREE.Mesh;
  private shockRings: THREE.Mesh[] = [];
  private injectorFlames: THREE.Mesh[] = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const group = new THREE.Group();
    group.position.set(0, 2.7, 0);
    ctx.root.add(group);

    const aluMat = new THREE.MeshStandardMaterial({
      map: createBrushedMetalTexture('#475569', '#94A3B8', ctx.maxAnisotropy),
      roughness: 0.25,
      metalness: 0.9,
      side: THREE.DoubleSide,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.85,
      side: THREE.DoubleSide,
    });
    const titMat = new THREE.MeshPhysicalMaterial({
      color: 0xdce4ee,
      roughness: 0.16,
      metalness: 0.96,
      clearcoat: 0.5,
    });
    const copperMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.24,
      metalness: 0.92,
    });

    // Overhead Wing Pylon Mount Strut
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 0.34), darkMetal);
    pylon.position.set(0.2, 2.25, 0);
    pylon.rotation.z = -0.18;
    tagGroup(pylon, 'outer');
    group.add(pylon);

    // Sculpted Chrome Intake Lip Ring + Cutaway Outer Bypass Nacelle Cowling (230 deg wrap)
    const intakeLip = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.14, 18, 56, Math.PI * 1.48),
      titMat
    );
    intakeLip.rotation.y = Math.PI / 2;
    intakeLip.rotation.z = -0.35;
    intakeLip.position.x = 2.6;
    tagGroup(intakeLip, 'outer');

    const nacelle = new THREE.Mesh(
      new THREE.CylinderGeometry(1.74, 1.56, 5.2, 48, 1, true, 0.35, Math.PI * 1.45),
      aluMat
    );
    nacelle.rotation.z = Math.PI / 2;
    tagGroup(nacelle, 'outer');
    group.add(intakeLip, nacelle);

    // Cutaway Core Compressor/Combustor Casing & Exhaust Mixer Cone
    const coreCase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.86, 3.3, 36, 1, true, 0.4, Math.PI * 1.42),
      darkMetal
    );
    coreCase.rotation.z = Math.PI / 2;
    coreCase.position.x = -0.25;
    tagGroup(coreCase, 'outer');
    group.add(coreCase);

    // Chevron Exhaust Nozzle Petal Ring + Tail Exhaust Plug Cone
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.15, 0.95, 36, 1, true),
      darkMetal
    );
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.x = -2.85;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4), darkMetal);
      chevron.rotation.z = Math.PI / 2;
      chevron.position.set(-3.35, Math.cos(a) * 1.12, Math.sin(a) * 1.12);
      chevron.lookAt(-4.2, Math.cos(a) * 0.9, Math.sin(a) * 0.9);
      group.add(chevron);
    }
    const tailPlug = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.45, 28), darkMetal);
    tailPlug.rotation.z = Math.PI / 2;
    tailPlug.position.x = -3.1;
    group.add(nozzle, tailPlug);

    // Stationary Outlet Guide Vanes (OGVs) & Internal Bypass Fuel Pipes
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.sin(a) > 0.25 && Math.cos(a) > -0.3) continue; // leave cutaway side clear
      const ogv = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.05), aluMat);
      ogv.position.set(1.55, Math.cos(a) * 1.32, Math.sin(a) * 1.32);
      ogv.rotation.x = a;
      tagGroup(ogv, 'internal');
      group.add(ogv);
    }
    const fuelPipe = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.045, 10, 48, Math.PI * 1.4), copperMat);
    fuelPipe.rotation.y = Math.PI / 2;
    fuelPipe.position.x = -0.35;
    group.add(fuelPipe);

    // Annular Glowing Combustion Chamber + 12 Fuel Injector Torch Cones
    const combustor = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.2, 18, 48),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 2.2 })
    );
    combustor.rotation.y = Math.PI / 2;
    combustor.position.x = -0.35;
    tagGroup(combustor, 'internal');
    group.add(combustor);

    const flamePinMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inj = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 10), flamePinMat);
      inj.rotation.z = Math.PI / 2;
      inj.position.set(-0.32, Math.cos(a) * 0.76, Math.sin(a) * 0.76);
      this.injectorFlames.push(inj);
      group.add(inj);
    }

    // Spinning Front Fan + Spiral Spinner Cone + 5 Compressor/Turbine Spool Stages
    this.rotorGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 5.5, 24), titMat);
    shaft.rotation.z = Math.PI / 2;
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.1, 32), darkMetal);
    spinner.rotation.z = -Math.PI / 2;
    spinner.position.x = 2.88;
    const spinnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 28), titMat);
    spinnerRing.rotation.y = Math.PI / 2;
    spinnerRing.position.x = 2.95;
    this.rotorGroup.add(shaft, spinner, spinnerRing);

    // 20 Twisted Wide-Chord Titanium Fan Blades
    const fanBladeGeo = new THREE.BoxGeometry(0.08, 1.18, 0.3);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const bladePivot = new THREE.Group();
      bladePivot.rotation.x = a;
      const b = new THREE.Mesh(fanBladeGeo, titMat);
      b.position.set(2.2, 1.06, 0);
      b.rotation.y = 0.42;
      b.rotation.x = 0.14;
      bladePivot.add(b);
      this.rotorGroup.add(bladePivot);
    }

    // Multi-stage Compressor (Front) & Turbine (Rear) Bladed Disks
    const stageDefs = [
      { x: 1.25, r: 0.88, blades: 24, len: 0.28 },
      { x: 0.85, r: 0.78, blades: 26, len: 0.24 },
      { x: 0.45, r: 0.70, blades: 28, len: 0.20 },
      { x: -1.15, r: 0.74, blades: 24, len: 0.22 },
      { x: -1.65, r: 0.86, blades: 22, len: 0.28 },
      { x: -2.1, r: 0.96, blades: 20, len: 0.34 },
    ];
    for (const st of stageDefs) {
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(st.r - st.len * 0.75, st.r - st.len * 0.75, 0.14, 24), aluMat);
      disk.rotation.z = Math.PI / 2;
      disk.position.x = st.x;
      this.rotorGroup.add(disk);
      const smallBladeGeo = new THREE.BoxGeometry(0.04, st.len, 0.12);
      for (let j = 0; j < st.blades; j++) {
        const ba = (j / st.blades) * Math.PI * 2;
        const bp = new THREE.Group();
        bp.rotation.x = ba;
        const sb = new THREE.Mesh(smallBladeGeo, st.x < 0 ? copperMat : titMat);
        sb.position.set(st.x, st.r - st.len * 0.3, 0);
        sb.rotation.y = 0.45;
        bp.add(sb);
        this.rotorGroup.add(bp);
      }
    }
    tagGroup(this.rotorGroup, 'internal');
    group.add(this.rotorGroup);

    // Coaxial Supersonic Exhaust Plume + Glowing Mach Shock Diamonds
    this.flameCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 3.8, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
    );
    this.flameCore.rotation.z = Math.PI / 2;
    this.flameCore.position.x = -4.9;

    this.flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 2.4, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.8 })
    );
    this.flameInner.rotation.z = Math.PI / 2;
    this.flameInner.position.x = -4.2;

    for (let s = 0; s < 3; s++) {
      const ring = new THREE.Mesh(
        new THREE.SphereGeometry(0.32 - s * 0.06, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.75 })
      );
      ring.scale.set(1.5, 0.75, 0.75);
      ring.position.x = -3.8 - s * 0.85;
      this.shockRings.push(ring);
      group.add(ring);
    }
    tagGroup(this.flameCore, 'field');
    tagGroup(this.flameInner, 'field');
    group.add(this.flameCore, this.flameInner);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const throttle = params.throttle ?? 75;
    this.elapsed += dt;
    this.rotorGroup.rotation.x += dt * (throttle / 100) * 18;
    const fScale = 0.45 + (throttle / 100) * 0.95 + Math.sin(this.elapsed * 38) * 0.05;
    this.flameCore.scale.set(1, fScale, 1);
    this.flameInner.scale.set(1, fScale * 0.88, 1);
    this.shockRings.forEach((r, idx) => {
      const p = 0.75 + (throttle / 100) * 0.55 + Math.sin(this.elapsed * 32 - idx * 1.4) * 0.1;
      r.scale.set(1.5 * p, 0.75 * p, 0.75 * p);
    });
    this.injectorFlames.forEach((inj, idx) => {
      const s = 0.65 + (throttle / 100) * 0.65 + Math.sin(this.elapsed * 28 + idx) * 0.15;
      inj.scale.setScalar(s);
    });

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: throttle * 3.8,
      kineticUnit: 'kN Thrust',
      velocity: throttle * 140,
      velocityUnit: 'RPM N1',
      forceMagnitude: 1400 + throttle * 5,
      forceUnit: 'K TIT',
      customMetricLabel: 'Bypass Ratio',
      customMetricValue: 9.6,
      customMetricUnit: ': 1',
    };
  }
}

/* ============================================================================
 * 18. WATT STEAM ENGINE (Horizontal Boiler, Smokestack, Piston, Crosshead, Con-Rod & Governor)
 * ==========================================================================*/
export class SteamEngineSolver implements PhysicsSolver {
  private flywheel: THREE.Group;
  private governorGroup: THREE.Group;
  private pistonAssembly: THREE.Group;
  private connectingRod: THREE.Mesh;
  private eccentricRod: THREE.Mesh;
  private gaugeNeedle: THREE.Mesh;
  private steamPuffs: THREE.InstancedMesh;
  private puffY = new Float32Array(28);
  private puffDrift = new Float32Array(28);
  private crankAngle = 0;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.2, metalness: 0.92, clearcoat: 0.55 });
    const copperMat = new THREE.MeshPhysicalMaterial({ color: 0xb45309, roughness: 0.24, metalness: 0.9, clearcoat: 0.45 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.42, metalness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.15, metalness: 0.96 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.06, transmission: 0.82, opacity: 0.32, transparent: true, side: THREE.DoubleSide });

    // Heavy Cast-Iron Bedplate + Anchoring Pedestal Plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.48, 3.6), ironMat);
    base.position.y = 0.24;
    base.receiveShadow = true;
    ctx.root.add(base);

    // Horizontal Riveted Brass Boiler Barrel (x = -3.4 to -0.6) on twin cast-iron cradles
    const boilerGroup = new THREE.Group();
    const boilerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 2.75, 36), brassMat);
    boilerBody.rotation.z = Math.PI / 2;
    boilerBody.position.set(-2.05, 1.85, 0);
    boilerBody.castShadow = true;
    const capLeft = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
    capLeft.rotation.z = Math.PI / 2;
    capLeft.position.set(-3.42, 1.85, 0);
    const capRight = new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
    capRight.rotation.z = -Math.PI / 2;
    capRight.position.set(-0.68, 1.85, 0);

    // 4 Iron Clamping Bands + Twin Boiler Saddles
    for (const bx of [-3.1, -2.4, -1.7, -1.0]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.935, 0.035, 10, 36), ironMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(bx, 1.85, 0);
      boilerGroup.add(band);
    }
    for (const sx of [-2.85, -1.25]) {
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 1.75), ironMat);
      cradle.position.set(sx, 0.9, 0);
      boilerGroup.add(cradle);
    }

    // Glowing Coal Firebox beneath boiler
    const firebox = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.62, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.8, roughness: 0.6 })
    );
    firebox.position.set(-2.05, 0.78, 0);

    // Tall Blackened Chimney Smokestack + Flared Crown Cap
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.55, 24), ironMat);
    chimney.position.set(-3.0, 3.65, 0);
    const chimneyRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 28), brassMat);
    chimneyRim.rotation.x = Math.PI / 2;
    chimneyRim.position.set(-3.0, 4.92, 0);

    // Brass Steam Dome & Safety Whistle Valve
    const steamDome = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.75, 24), brassMat);
    steamDome.position.set(-1.55, 2.95, 0);
    const domeTop = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), brassMat);
    domeTop.position.set(-1.55, 3.32, 0);

    // Analog Steam Pressure Dial Gauge on Boiler Front
    const gaugeCase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 24), brassMat);
    gaugeCase.rotation.x = Math.PI / 2;
    gaugeCase.position.set(-1.1, 2.85, 0.65);
    const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: 0xfefce8 }));
    gaugeFace.position.set(-1.1, 2.85, 0.705);
    this.gaugeNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.015), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    this.gaugeNeedle.position.set(-1.1, 2.85, 0.715);

    // Copper Main Steam Supply Pipe (Dome -> Slide Valve Chest)
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 3.15, 0),
      new THREE.Vector3(-0.75, 3.2, 0),
      new THREE.Vector3(0.05, 2.65, 0),
    ]);
    const steamPipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 24, 0.075, 12, false), copperMat);

    boilerGroup.add(boilerBody, capLeft, capRight, firebox, chimney, chimneyRim, steamDome, domeTop, gaugeCase, gaugeFace, this.gaugeNeedle, steamPipe);
    tagGroup(boilerGroup, 'outer');
    ctx.root.add(boilerGroup);

    // Cutaway Horizontal Piston Cylinder + Brass Valve Chest + Cast End Flanges (Center x = 0.25)
    const cylStand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.3), ironMat);
    cylStand.position.set(0.15, 0.92, 0);
    const valveChest = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.72), brassMat);
    valveChest.position.set(0.15, 2.48, 0);
    const cylGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.75, 32, 1, true), glassMat);
    cylGlass.rotation.z = Math.PI / 2;
    cylGlass.position.set(0.15, 1.82, 0);
    const flangeL = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 28), brassMat);
    flangeL.rotation.z = Math.PI / 2;
    flangeL.position.set(-0.72, 1.82, 0);
    const flangeR = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 28), brassMat);
    flangeR.rotation.z = Math.PI / 2;
    flangeR.position.set(1.02, 1.82, 0);
    ctx.root.add(cylStand, valveChest, cylGlass, flangeL, flangeR);

    // Twin Parallel Crosshead Guide Bars (x = 1.05 to 2.15)
    for (const gy of [2.04, 1.6]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 12), steelMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(1.58, gy, 0.24);
      const railBack = rail.clone();
      railBack.position.z = -0.24;
      ctx.root.add(rail, railBack);
    }

    // Reciprocating Piston Head + Steel Piston Rod + Sliding Crosshead Block
    this.pistonAssembly = new THREE.Group();
    const pistonDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 28), brassMat);
    pistonDisk.rotation.z = Math.PI / 2;
    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.55, 14), steelMat);
    pistonRod.rotation.z = Math.PI / 2;
    pistonRod.position.x = 0.85;
    const crosshead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.56), brassMat);
    crosshead.position.x = 1.55;
    this.pistonAssembly.add(pistonDisk, pistonRod, crosshead);
    this.pistonAssembly.position.set(0.15, 1.82, 0);
    tagGroup(this.pistonAssembly, 'internal');
    ctx.root.add(this.pistonAssembly);

    // Articulated Connecting Rod & Eccentric Valve Rod (crosshead -> flywheel crankpin)
    this.connectingRod = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.13, 0.16), steelMat);
    this.eccentricRod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.1, 10), copperMat);
    this.eccentricRod.rotation.z = Math.PI / 2;
    ctx.root.add(this.connectingRod, this.eccentricRod);

    // Bearing Pedestal & Heavy 6-Spoked Cast-Iron Flywheel + Offset Crankpin (Right at x = 3.15)
    const bearingPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 0.9), ironMat);
    bearingPost.position.set(3.15, 1.15, 0);
    ctx.root.add(bearingPost);

    this.flywheel = new THREE.Group();
    this.flywheel.position.set(3.15, 1.82, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.17, 18, 56), ironMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.42, 24), brassMat);
    hub.rotation.x = Math.PI / 2;
    const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 16), steelMat);
    crankPin.rotation.x = Math.PI / 2;
    crankPin.position.set(0.58, 0, 0.25);
    this.flywheel.add(rim, hub, crankPin);
    for (let s = 0; s < 6; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.52, 12), ironMat);
      spoke.rotation.z = (s * Math.PI) / 6;
      this.flywheel.add(spoke);
    }
    ctx.root.add(this.flywheel);

    // Spinning Watt Centrifugal Flyball Governor above Cylinder
    this.governorGroup = new THREE.Group();
    this.governorGroup.position.set(0.65, 3.05, 0);
    const govStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.95, 12), brassMat);
    this.governorGroup.add(govStem);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 8), steelMat);
      arm.position.set(side * 0.22, 0.12, 0);
      arm.rotation.z = side * 0.55;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), brassMat);
      ball.position.set(side * 0.42, -0.08, 0);
      this.governorGroup.add(arm, ball);
    }
    ctx.root.add(this.governorGroup);

    // Animated Rising Steam Puffs from Smokestack
    this.steamPuffs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42 }),
      28
    );
    this.steamPuffs.frustumCulled = false;
    ctx.root.add(this.steamPuffs);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < 28; i++) {
      this.puffY[i] = i / 28;
      this.puffDrift[i] = (Math.random() - 0.5) * 0.3;
    }
  }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const pressureBar = params.steamPressure ?? 4.5;
    this.elapsed += dt;
    const omega = pressureBar * 1.35;
    this.crankAngle += dt * omega;

    // Exact slider-crank kinematics: flywheel at x=3.15, radius=0.58
    const pinX = 3.15 + Math.cos(this.crankAngle) * 0.58;
    const pinY = 1.82 + Math.sin(this.crankAngle) * 0.58;
    const conLen = 1.72;
    const dy = pinY - 1.82;
    const crossX = pinX - Math.sqrt(Math.max(0.25, conLen * conLen - dy * dy));
    const pistonX = crossX - 1.55;

    this.pistonAssembly.position.set(pistonX, 1.82, 0);
    this.flywheel.rotation.z = this.crankAngle;

    // Position connecting rod strictly between crossX and crankpin
    this.connectingRod.position.set((crossX + pinX) * 0.5, (1.82 + pinY) * 0.5, 0.16);
    this.connectingRod.rotation.z = Math.atan2(pinY - 1.82, pinX - crossX);

    this.eccentricRod.position.set(1.4 + Math.cos(this.crankAngle + 1.57) * 0.18, 2.38, 0.26);
    this.governorGroup.rotation.y += dt * omega * 1.4;
    this.gaugeNeedle.rotation.z = 0.8 - (pressureBar / 10) * 2.2;

    // Animate chimney steam exhaust puffs
    for (let i = 0; i < 28; i++) {
      this.puffY[i] = (this.puffY[i] + dt * (0.28 + pressureBar * 0.04)) % 1;
      const u = this.puffY[i];
      _m4.compose(
        _v.set(-3.0 - u * 0.9 + Math.sin(u * 6 + i) * 0.08, 5.05 + u * 2.4, this.puffDrift[i] * u),
        _q.identity(),
        _sc.setScalar(0.5 + u * 1.35)
      );
      this.steamPuffs.setMatrixAt(i, _m4);
    }
    this.steamPuffs.instanceMatrix.needsUpdate = true;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: pressureBar * 12.5,
      kineticUnit: 'kW',
      velocity: (omega * 60) / (Math.PI * 2),
      velocityUnit: 'RPM',
      forceMagnitude: pressureBar * 100,
      forceUnit: 'kPa',
      customMetricLabel: 'Thermal Eff.',
      customMetricValue: 18.5,
      customMetricUnit: '%',
    };
  }
}
