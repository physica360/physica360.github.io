import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';
import {
  createBrushedMetalTexture,
  createEarthSurfaceTexture,
  createGasGiantTexture,
  createLavaTexture,
  createMarsSurfaceTexture,
  createPolishedWoodTexture,
} from './proceduralTextures';

const _v = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _sc = new THREE.Vector3();
const _col = new THREE.Color();

function tagGroup(obj: THREE.Object3D, tag: 'outer' | 'internal' | 'field') {
  obj.traverse((c) => {
    c.userData.layerTag = tag;
  });
}

function makeHelixTube(r: number, h: number, turns: number, wireR: number, mat: THREE.Material): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const steps = Math.max(48, Math.round(turns * 24));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, -h * 0.5 + t * h, Math.sin(a) * r));
  }
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, wireR, 10, false),
    mat
  );
  mesh.castShadow = true;
  return mesh;
}

/* ============================================================================
 * 1. ELECTROMAGNET (Iron Core + Solenoid Coils + Attracted Ferrous Bolts + Compass)
 * ==========================================================================*/
export class ElectromagnetSolver implements PhysicsSolver {
  private coilGlowMat: THREE.MeshPhysicalMaterial;
  private fieldLines: THREE.Line[] = [];
  private bolts: Array<{ mesh: THREE.Group; basePos: THREE.Vector3; phase: number }> = [];
  private compassNeedle: THREE.Mesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const woodMat = new THREE.MeshStandardMaterial({
      map: createPolishedWoodTexture(ctx.maxAnisotropy),
      roughness: 0.35,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      map: createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy),
      roughness: 0.35,
      metalness: 0.88,
    });
    this.coilGlowMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.5,
    });

    // Workbench wood plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 4.4), woodMat);
    base.position.y = 0.18;
    base.receiveShadow = true;
    ctx.root.add(base);

    // DC Battery pack with copper terminals
    const battery = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.85), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.3 }));
    battery.position.set(-2.3, 1.03, 0.7);
    const capRed = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    capRed.position.set(-2.1, 1.75, 0.7);
    const capBlk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x3f3f46 }));
    capBlk.position.set(-2.5, 1.75, 0.7);
    ctx.root.add(battery, capRed, capBlk);

    // Horseshoe/vertical laminated iron core & helical copper solenoid
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0.3, 2.75, 0);
    const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.6, 32), ironMat);
    coreRod.castShadow = true;
    tagGroup(coreRod, 'internal');
    const flangeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.14, 32), ironMat);
    flangeTop.position.y = 1.45;
    const flangeBot = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.14, 32), ironMat);
    flangeBot.position.y = -1.45;
    const coil = makeHelixTube(0.68, 2.7, 14, 0.085, this.coilGlowMat);
    tagGroup(coil, 'outer');
    coreGroup.add(coreRod, flangeTop, flangeBot, coil);
    ctx.root.add(coreGroup);

    // Lead wires from battery to coil
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 });
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.1, 1.8, 0.7),
        new THREE.Vector3(-1.4, 2.3, 0.3),
        new THREE.Vector3(-0.35, 1.45, 0.2),
      ]), 24, 0.04, 8, false),
      wireMat
    );
    ctx.root.add(wire);

    // Magnetic Dipole Flux Lines
    const fieldMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    for (let k = 0; k < 8; k++) {
      const phi = (k / 8) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 36; s++) {
        const th = -Math.PI * 0.45 + (s / 36) * Math.PI * 0.9;
        const r = 2.6 * Math.cos(th) * Math.cos(th);
        pts.push(new THREE.Vector3(0.3 + r * Math.cos(th) * Math.cos(phi), 2.75 + r * Math.sin(th) * 1.15, r * Math.cos(th) * Math.sin(phi)));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fieldMat);
      tagGroup(line, 'field');
      this.fieldLines.push(line);
      ctx.root.add(line);
    }

    // Attracted steel bolts beneath core
    const boltMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.15 });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 12), boltMat);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 6), boltMat);
      head.position.y = 0.24;
      b.add(shaft, head);
      const bx = 0.3 + Math.cos(i * 1.1) * 0.75;
      const bz = Math.sin(i * 1.1) * 0.75;
      b.position.set(bx, 0.48, bz);
      b.rotation.z = (i - 2.5) * 0.25;
      ctx.root.add(b);
      this.bolts.push({ mesh: b, basePos: b.position.clone(), phase: i * 0.8 });
    }

    // Magnetic Compass on workbench
    const compBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.16, 24), ironMat);
    compBody.position.set(2.35, 0.44, 1.1);
    this.compassNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.62, 4), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 }));
    this.compassNeedle.rotation.x = Math.PI / 2;
    this.compassNeedle.position.set(2.35, 0.56, 1.1);
    ctx.root.add(compBody, this.compassNeedle);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>, _sv: boolean, showTrails: boolean): TelemetrySnapshot {
    const currentA = params.current ?? 4.5;
    const turns = params.coilTurns ?? 14;
    this.elapsed += dt;

    const strength = THREE.MathUtils.clamp((currentA * turns) / 80, 0, 1.5);
    this.coilGlowMat.emissiveIntensity = 0.1 + strength * 0.85;

    for (const fl of this.fieldLines) {
      fl.visible = showTrails && currentA > 0.15;
      fl.scale.setScalar(0.65 + strength * 0.45);
    }

    // Levitate bolts toward south core tip when magnetic force overcomes gravity
    const pull = THREE.MathUtils.clamp((strength - 0.2) * 1.1, 0, 1);
    for (const b of this.bolts) {
      const targetY = THREE.MathUtils.lerp(0.48, 0.85 + Math.sin(this.elapsed * 6 + b.phase) * 0.04, pull);
      b.mesh.position.y = targetY;
      b.mesh.position.x = THREE.MathUtils.lerp(b.basePos.x, 0.3 + Math.cos(b.phase) * 0.25, pull * 0.6);
      b.mesh.position.z = THREE.MathUtils.lerp(b.basePos.z, Math.sin(b.phase) * 0.25, pull * 0.6);
    }

    // Compass aligns toward coil pole
    this.compassNeedle.rotation.z = THREE.MathUtils.lerp(0.2, -1.05, strength);

    const B_mT = 1.256e-3 * (turns * 25) * currentA;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * 0.04 * currentA * currentA,
      kineticUnit: 'J',
      velocity: currentA,
      velocityUnit: 'A',
      forceMagnitude: B_mT * 18,
      forceUnit: 'N',
      customMetricLabel: 'Flux Density B',
      customMetricValue: B_mT,
      customMetricUnit: 'mT',
    };
  }
}

/* ============================================================================
 * 2. SUPERMASSIVE BLACK HOLE (Kerr Singularity + Lensed Photon Rings + Swirling Accretion Disk)
 * ==========================================================================*/
export class BlackHoleSolver implements PhysicsSolver {
  private diskInner: THREE.Mesh;
  private diskMid: THREE.Mesh;
  private diskOuter: THREE.Mesh;
  private haloRing: THREE.Mesh;
  private particles: THREE.InstancedMesh;
  private readonly pCount = 240;
  private pAngle = new Float32Array(240);
  private pRadius = new Float32Array(240);
  private pY = new Float32Array(240);
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const lavaTex = createLavaTexture(ctx.maxAnisotropy);
    const centerGroup = new THREE.Group();
    centerGroup.position.set(0, 2.75, 0);
    ctx.root.add(centerGroup);

    // 1. Pitch-black Event Horizon Shadow Sphere
    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 64, 48),
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    centerGroup.add(horizon);

    // 2. White-Gold ISCO Photon Sphere Corona (crisp glowing ring at Schwarzschild shadow rim)
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.66, 0.055, 18, 84),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb })
    );
    centerGroup.add(this.haloRing);

    const innerCorona = new THREE.Mesh(
      new THREE.RingGeometry(1.56, 1.88, 72),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    centerGroup.add(innerCorona);

    // 3. Gravitational Lensing Upper & Lower Bent Photon Arcs (Interstellar / Gargantua effect)
    const upperLens = new THREE.Mesh(
      new THREE.TorusGeometry(2.28, 0.11, 18, 84, Math.PI * 1.12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.88 })
    );
    upperLens.rotation.z = -0.14;
    const lowerLens = new THREE.Mesh(
      new THREE.TorusGeometry(2.14, 0.09, 18, 84, Math.PI * 1.06),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 })
    );
    lowerLens.rotation.z = Math.PI - 0.06;
    tagGroup(upperLens, 'field');
    tagGroup(lowerLens, 'field');
    centerGroup.add(upperLens, lowerLens);

    // 4. Inner Superheated Keplerian Accretion Disk
    this.diskInner = new THREE.Mesh(
      new THREE.RingGeometry(1.82, 3.35, 96),
      new THREE.MeshStandardMaterial({
        map: lavaTex,
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.35,
        roughness: 0.25,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      })
    );
    this.diskInner.rotation.x = Math.PI / 2 - 0.14;
    centerGroup.add(this.diskInner);

    // 5. Mid Accretion Filament Band
    this.diskMid = new THREE.Mesh(
      new THREE.RingGeometry(3.25, 4.45, 96),
      new THREE.MeshStandardMaterial({
        map: lavaTex,
        color: 0xfb923c,
        emissive: 0xea580c,
        emissiveIntensity: 1.65,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    this.diskMid.rotation.x = Math.PI / 2 - 0.14;
    centerGroup.add(this.diskMid);

    // 6. Outer Cooler Accretion Plasma Torus
    this.diskOuter = new THREE.Mesh(
      new THREE.RingGeometry(4.35, 5.75, 96),
      new THREE.MeshStandardMaterial({
        map: lavaTex,
        color: 0xc2410c,
        emissive: 0x9a3412,
        emissiveIntensity: 1.05,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.52,
      })
    );
    this.diskOuter.rotation.x = Math.PI / 2 - 0.14;
    centerGroup.add(this.diskOuter);

    // 7. Relativistic Orbiting Plasma Embers (pure warm golden-amber-white, zero unwanted cones)
    this.particles = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      this.pCount
    );
    this.particles.frustumCulled = false;
    centerGroup.add(this.particles);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.pCount; i++) {
      this.pAngle[i] = Math.random() * Math.PI * 2;
      this.pRadius[i] = 1.85 + Math.random() * 3.9;
      this.pY[i] = (Math.random() - 0.5) * 0.24;
    }
  }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const spin = params.kerrSpin ?? 0.92;
    const accretion = params.accretionRate ?? 1.4;
    const massSolar = params.blackHoleMass ?? 6.5;
    this.elapsed += dt;

    this.diskInner.rotation.z -= dt * (1.35 + spin * 1.45) * accretion;
    this.diskMid.rotation.z -= dt * (0.85 + spin * 0.9) * accretion;
    this.diskOuter.rotation.z -= dt * (0.45 + spin * 0.5) * accretion;
    this.haloRing.scale.setScalar(1 + Math.sin(this.elapsed * 3.5) * 0.015);

    for (let i = 0; i < this.pCount; i++) {
      const r = this.pRadius[i];
      const omega = (3.8 / Math.pow(r, 1.3)) * (0.6 + spin);
      this.pAngle[i] += omega * dt * accretion;
      this.pRadius[i] -= dt * 0.3 * accretion;
      if (this.pRadius[i] < 1.68) {
        this.pRadius[i] = 4.5 + Math.random() * 1.2;
      }
      const x = Math.cos(this.pAngle[i]) * this.pRadius[i];
      const z = Math.sin(this.pAngle[i]) * this.pRadius[i];
      const y = this.pY[i] - x * 0.14;
      const heat = THREE.MathUtils.clamp((5.7 - this.pRadius[i]) / 3.9, 0, 1);
      // Warm relativistic Doppler brightening on approaching left side (x < 0)
      const doppler = x < 0 ? 0.25 : 0;
      _col.setRGB(1.0, 0.45 + heat * 0.45 + doppler * 0.1, 0.1 + heat * 0.55);
      this.particles.setColorAt(i, _col);
      _sc.setScalar(0.6 + heat * 0.75);
      _m4.compose(_v.set(x, y, z), _q.identity(), _sc);
      this.particles.setMatrixAt(i, _m4);
    }
    this.particles.instanceMatrix.needsUpdate = true;
    if (this.particles.instanceColor) this.particles.instanceColor.needsUpdate = true;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: massSolar * 1.48e8,
      kineticUnit: 'J/kg',
      velocity: 0.94 * spin,
      velocityUnit: 'c',
      forceMagnitude: massSolar * 2.95,
      forceUnit: '×10⁹ km r_s',
      customMetricLabel: 'Kerr Spin a*',
      customMetricValue: spin,
      customMetricUnit: 'J/M²',
    };
  }
}

/* ============================================================================
 * 3. SOLAR SYSTEM MECHANICAL ORRERY (Clockwork Rings + 6 Orbiting Planets)
 * ==========================================================================*/
interface PlanetNode {
  mesh: THREE.Group;
  r: number;
  speed: number;
  angle: number;
}

export class SolarSystemSolver implements PhysicsSolver {
  private sunMesh: THREE.Mesh;
  private planets: PlanetNode[] = [];
  private gearBase: THREE.Mesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const group = new THREE.Group();
    group.position.set(0, 2.7, 0);
    ctx.root.add(group);

    const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.9, clearcoat: 0.4 });
    this.gearBase = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 0.25, 36), brassMat);
    this.gearBase.position.y = -2.35;
    group.add(this.gearBase);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.35, 20), brassMat);
    shaft.position.y = -1.18;
    group.add(shaft);

    // Glowing Sun
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 48, 36),
      new THREE.MeshStandardMaterial({
        map: createLavaTexture(ctx.maxAnisotropy),
        emissive: 0xf59e0b,
        emissiveIntensity: 2.2,
        roughness: 0.3,
      })
    );
    const sunLight = new THREE.PointLight(0xffedd5, 38, 26, 1.4);
    this.sunMesh.add(sunLight);
    group.add(this.sunMesh);

    const defs: Array<{ r: number; size: number; speed: number; color: number; tex?: THREE.Texture; ring?: boolean }> = [
      { r: 1.55, size: 0.14, speed: 3.2, color: 0x9ca3af },
      { r: 2.2, size: 0.22, speed: 2.2, color: 0xfbbf24 },
      { r: 2.95, size: 0.26, speed: 1.6, color: 0xffffff, tex: createEarthSurfaceTexture(ctx.maxAnisotropy) },
      { r: 3.7, size: 0.2, speed: 1.15, color: 0xffffff, tex: createMarsSurfaceTexture(ctx.maxAnisotropy) },
      { r: 4.85, size: 0.48, speed: 0.68, color: 0xffffff, tex: createGasGiantTexture(ctx.maxAnisotropy) },
      { r: 6.1, size: 0.4, speed: 0.42, color: 0xe2c792, ring: true },
    ];

    defs.forEach((d, idx) => {
      const orbitRing = new THREE.Mesh(
        new THREE.RingGeometry(d.r - 0.018, d.r + 0.018, 84),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      orbitRing.rotation.x = Math.PI / 2;
      tagGroup(orbitRing, 'field');
      group.add(orbitRing);

      const pGroup = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(d.size, 32, 24),
        new THREE.MeshStandardMaterial({ color: d.color, map: d.tex || null, roughness: 0.55 })
      );
      sphere.castShadow = true;
      pGroup.add(sphere);

      if (d.ring) {
        const satRing = new THREE.Mesh(
          new THREE.RingGeometry(d.size * 1.4, d.size * 2.3, 48),
          new THREE.MeshStandardMaterial({ color: 0xd6b888, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        satRing.rotation.x = Math.PI / 2 - 0.35;
        pGroup.add(satRing);
      }

      group.add(pGroup);
      this.planets.push({ mesh: pGroup, r: d.r, speed: d.speed, angle: idx * 1.1 });
    });

    // Main Asteroid Belt Ring between Mars & Jupiter + Brass Ecliptic Outer Frame
    const astGeo = new THREE.DodecahedronGeometry(0.045, 0);
    const astMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 });
    const asteroids = new THREE.InstancedMesh(astGeo, astMat, 140);
    for (let i = 0; i < 140; i++) {
      const a = (i / 140) * Math.PI * 2 + Math.random() * 0.1;
      const r = 4.12 + (Math.random() - 0.5) * 0.36;
      const y = (Math.random() - 0.5) * 0.16;
      _m4.compose(_v.set(Math.cos(a) * r, y, Math.sin(a) * r), _q.identity(), _sc.setScalar(0.7 + Math.random() * 0.9));
      asteroids.setMatrixAt(i, _m4);
    }
    const brassFrame = new THREE.Mesh(new THREE.TorusGeometry(6.65, 0.055, 12, 96), brassMat);
    brassFrame.rotation.x = Math.PI / 2;
    brassFrame.position.y = -2.25;
    group.add(asteroids, brassFrame);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const warp = params.timeWarp ?? 1.0;
    const tilt = params.orbitalTilt ?? 0.08;
    this.elapsed += dt;
    this.sunMesh.rotation.y += dt * 0.4;
    this.gearBase.rotation.y += dt * 0.2 * warp;

    for (let i = 0; i < this.planets.length; i++) {
      const p = this.planets[i];
      p.angle += p.speed * dt * warp;
      p.mesh.position.set(
        Math.cos(p.angle) * p.r,
        Math.sin(p.angle + i) * tilt * p.r * 0.5,
        Math.sin(p.angle) * p.r
      );
      p.mesh.rotation.y += dt * 1.2;
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 3.84e26,
      kineticUnit: 'W',
      velocity: 29.78 * warp,
      velocityUnit: 'km/s',
      forceMagnitude: 1.0,
      forceUnit: 'AU',
      customMetricLabel: 'Orbital Bodies',
      customMetricValue: 6,
      customMetricUnit: 'planets',
    };
  }
}

/* ============================================================================
 * 4. TESLA COIL HIGH-VOLTAGE RESONANT TRANSFORMER
 * ==========================================================================*/
export class TeslaCoilSolver implements PhysicsSolver {
  private bolts: THREE.Line[] = [];
  private toroidGlow: THREE.Mesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const woodMat = new THREE.MeshStandardMaterial({ map: createPolishedWoodTexture(ctx.maxAnisotropy), roughness: 0.3 });
    const copperMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92, clearcoat: 0.5 });
    const aluMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.08, metalness: 0.96, clearcoat: 0.7 });

    // Heavy wooden base + Porcelain High-Voltage Standoff Insulator Ribs
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.45, 36), woodMat);
    base.position.y = 0.22;
    const ceramicMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.2, clearcoat: 0.85 });
    for (let s = 0; s < 4; s++) {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.72, 0.09, 28), ceramicMat);
      skirt.position.y = 0.52 + s * 0.14;
      ctx.root.add(skirt);
    }
    const coronaTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 12), copperMat);
    coronaTip.rotation.z = -Math.PI / 2;
    coronaTip.position.set(1.52, 4.35, 0);
    ctx.root.add(base, coronaTip);

    // Flat spiral Primary Coil (5 thick turns)
    for (let t = 0; t < 5; t++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15 + t * 0.2, 0.055, 12, 48), copperMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.62 + t * 0.06;
      tagGroup(ring, 'outer');
      ctx.root.add(ring);
    }

    // Tall copper Secondary Resonator Cylinder
    const secCore = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 3.6, 32), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.25, metalness: 0.88 }));
    secCore.position.y = 2.3;
    tagGroup(secCore, 'internal');
    ctx.root.add(secCore);

    // Spun Aluminum Toroid Top-Load
    const toroid = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.36, 24, 56), aluMat);
    toroid.rotation.x = Math.PI / 2;
    toroid.position.y = 4.35;
    toroid.castShadow = true;
    ctx.root.add(toroid);

    this.toroidGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.4, 16, 48),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.25 })
    );
    this.toroidGlow.rotation.x = Math.PI / 2;
    this.toroidGlow.position.y = 4.35;
    ctx.root.add(this.toroidGlow);

    // 6 Dynamic Jagged Electric Plasma Arcs
    for (let b = 0; b < 6; b++) {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 12; s++) pts.push(new THREE.Vector3(0, 4.35, 0));
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: b % 2 === 0 ? 0xc084fc : 0x38bdf8 })
      );
      tagGroup(line, 'field');
      this.bolts.push(line);
      ctx.root.add(line);
    }

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const kv = params.voltageKv ?? 250;
    const freq = params.sparkRate ?? 1.0;
    this.elapsed += dt;
    const scale = kv / 250;
    this.toroidGlow.scale.setScalar(1 + Math.sin(this.elapsed * 22 * freq) * 0.04 * scale);

    for (let b = 0; b < this.bolts.length; b++) {
      const line = this.bolts[b];
      const pos = line.geometry.attributes.position as THREE.BufferAttribute;
      const baseAngle = (b / this.bolts.length) * Math.PI * 2 + this.elapsed * 0.9 * freq;
      const len = (1.6 + Math.random() * 1.4) * scale;
      for (let s = 0; s <= 12; s++) {
        const t = s / 12;
        const r = 1.35 + t * len;
        const jitter = s === 0 ? 0 : (Math.random() - 0.5) * 0.42 * t;
        const jitterY = s === 0 ? 0 : (Math.random() - 0.5) * 0.55 * t;
        pos.setXYZ(s, Math.cos(baseAngle) * r + jitter, 4.35 + t * 0.85 + jitterY, Math.sin(baseAngle) * r + jitter);
      }
      pos.needsUpdate = true;
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: kv * 0.42,
      kineticUnit: 'kV',
      velocity: freq * 145,
      velocityUnit: 'kHz',
      forceMagnitude: kv * 1.15,
      forceUnit: 'MV/m',
      customMetricLabel: 'Arc Reach',
      customMetricValue: 1.8 * scale,
      customMetricUnit: 'm',
    };
  }
}

/* ============================================================================
 * 5. VAN DE GRAAFF ELECTROSTATIC GENERATOR
 * ==========================================================================*/
export class VanDeGraaffSolver implements PhysicsSolver {
  private dome: THREE.Mesh;
  private charges: THREE.InstancedMesh;
  private arcLine: THREE.Line;
  private readonly chargeCount = 36;
  private chargeOffsets = new Float32Array(36);
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
    const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.04, metalness: 0.98, clearcoat: 0.8 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.1, transmission: 0.82, opacity: 0.35, transparent: true });

    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 3.2), baseMat);
    base.position.y = 0.25;
    ctx.root.add(base);

    // Transparent acrylic column
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.1, 24), glassMat);
    column.position.set(-0.6, 2.0, 0);
    tagGroup(column, 'outer');
    ctx.root.add(column);

    // Rubber Conveyor Belt + Brass Pulley Rollers & Ionizing Spray Combs inside column
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.9, 0.32), new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 }));
    belt.position.set(-0.6, 2.0, 0);
    const pulleyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.9 });
    for (const py of [0.72, 3.25]) {
      const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 18), pulleyMat);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(-0.6, py, 0);
      ctx.root.add(pulley);
    }
    tagGroup(belt, 'internal');
    ctx.root.add(belt);

    // Mirror-polished Charge Collector Dome
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 36), chromeMat);
    this.dome.position.set(-0.6, 3.9, 0);
    this.dome.castShadow = true;
    ctx.root.add(this.dome);

    // Grounded Discharge Wand Sphere
    const wandStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 16), chromeMat);
    wandStem.position.set(1.5, 1.85, 0);
    const wandSphere = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 20), chromeMat);
    wandSphere.position.set(1.5, 3.35, 0);
    ctx.root.add(wandStem, wandSphere);

    // Positive Charge Carrier Spheres rising on belt
    this.charges = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      this.chargeCount
    );
    this.charges.frustumCulled = false;
    ctx.root.add(this.charges);

    // Spark Discharge Arc between Dome and Wand
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0.35 + i * 0.1, 3.7, 0));
    this.arcLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xc084fc })
    );
    tagGroup(this.arcLine, 'field');
    ctx.root.add(this.arcLine);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.chargeCount; i++) this.chargeOffsets[i] = i / this.chargeCount;
  }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const motorSpeed = params.beltSpeed ?? 1.2;
    this.elapsed += dt;

    for (let i = 0; i < this.chargeCount; i++) {
      this.chargeOffsets[i] = (this.chargeOffsets[i] + dt * 0.35 * motorSpeed) % 1;
      const t = this.chargeOffsets[i];
      const y = 0.65 + t * 3.1;
      _m4.compose(_v.set(-0.68, y, (i % 3 - 1) * 0.08), _q.identity(), _sc.setScalar(1));
      this.charges.setMatrixAt(i, _m4);
    }
    this.charges.instanceMatrix.needsUpdate = true;

    // Periodic spark discharge flicker
    const firing = Math.sin(this.elapsed * 9 * motorSpeed) > 0.35;
    this.arcLine.visible = firing;
    if (firing) {
      const pos = this.arcLine.geometry.attributes.position as THREE.BufferAttribute;
      for (let s = 0; s <= 10; s++) {
        const u = s / 10;
        const j = s === 0 || s === 10 ? 0 : (Math.random() - 0.5) * 0.22;
        pos.setXYZ(s, THREE.MathUtils.lerp(0.32, 1.24, u), THREE.MathUtils.lerp(3.85, 3.38, u) + j, j);
      }
      pos.needsUpdate = true;
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 380 * motorSpeed,
      kineticUnit: 'kV',
      velocity: motorSpeed * 4.5,
      velocityUnit: 'm/s',
      forceMagnitude: 45 * motorSpeed,
      forceUnit: 'μA',
      customMetricLabel: 'Dome Charge',
      customMetricValue: 42 * motorSpeed,
      customMetricUnit: 'μC',
    };
  }
}

/* ============================================================================
 * 6. BOHR ATOMIC MODEL (Nucleus Protons/Neutrons + Quantized Orbit Shells)
 * ==========================================================================*/
export class BohrAtomSolver implements PhysicsSolver {
  private nucleusGroup: THREE.Group;
  private electrons: Array<{ mesh: THREE.Mesh; r: number; speed: number; tiltX: number; tiltZ: number; phase: number }> = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const center = new THREE.Group();
    center.position.set(0, 2.75, 0);
    ctx.root.add(center);

    this.nucleusGroup = new THREE.Group();
    const protonMat = new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 0.6 });
    const neutronMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.5, clearcoat: 0.4 });
    const nucGeo = new THREE.SphereGeometry(0.18, 18, 14);
    for (let i = 0; i < 12; i++) {
      const phi = i * 2.39996;
      const y = 1 - (i / 11) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y)) * 0.26;
      const n = new THREE.Mesh(nucGeo, i % 2 === 0 ? protonMat : neutronMat);
      n.position.set(Math.cos(phi) * rad, y * 0.26, Math.sin(phi) * rad);
      this.nucleusGroup.add(n);
    }
    tagGroup(this.nucleusGroup, 'internal');
    center.add(this.nucleusGroup);

    const shells = [
      { r: 1.3, count: 2, tiltX: 0.3, tiltZ: 0.1, speed: 2.6, color: 0x38bdf8 },
      { r: 2.25, count: 4, tiltX: -0.45, tiltZ: 0.3, speed: 1.55, color: 0x818cf8 },
      { r: 3.25, count: 3, tiltX: 0.55, tiltZ: -0.4, speed: 0.95, color: 0x34d399 },
    ];

    const elecGeo = new THREE.SphereGeometry(0.12, 16, 12);
    shells.forEach((sh) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(sh.r, 0.018, 10, 72),
        new THREE.MeshBasicMaterial({ color: sh.color, transparent: true, opacity: 0.45 })
      );
      ring.rotation.set(Math.PI / 2 + sh.tiltX, 0, sh.tiltZ);
      tagGroup(ring, 'field');
      center.add(ring);

      const eMat = new THREE.MeshStandardMaterial({ color: sh.color, emissive: sh.color, emissiveIntensity: 1.6 });
      for (let j = 0; j < sh.count; j++) {
        const em = new THREE.Mesh(elecGeo, eMat);
        center.add(em);
        this.electrons.push({
          mesh: em,
          r: sh.r,
          speed: sh.speed,
          tiltX: sh.tiltX,
          tiltZ: sh.tiltZ,
          phase: (j / sh.count) * Math.PI * 2,
        });
      }
    });

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const energyLevel = params.quantumSpeed ?? 1.0;
    this.elapsed += dt;
    this.nucleusGroup.rotation.y += dt * 0.8;
    this.nucleusGroup.rotation.x += dt * 0.4;

    const euler = new THREE.Euler();
    for (const e of this.electrons) {
      const a = e.phase + this.elapsed * e.speed * energyLevel;
      _v.set(Math.cos(a) * e.r, 0, Math.sin(a) * e.r);
      euler.set(e.tiltX, 0, e.tiltZ);
      _v.applyEuler(euler);
      e.mesh.position.copy(_v);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: -13.6 / (energyLevel * energyLevel),
      kineticUnit: 'eV',
      velocity: 2.19e6 * energyLevel,
      velocityUnit: 'm/s',
      forceMagnitude: 8.2e-8,
      forceUnit: 'N',
      customMetricLabel: 'Shells Active',
      customMetricValue: 3,
      customMetricUnit: 'K/L/M',
    };
  }
}

/* ============================================================================
 * 7. TOKAMAK NUCLEAR FUSION REACTOR (ITER Magnetic Confinement)
 * ==========================================================================*/
export class TokamakFusionSolver implements PhysicsSolver {
  private plasmaTorus: THREE.Mesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const group = new THREE.Group();
    group.position.set(0, 2.5, 0);
    ctx.root.add(group);

    const metalMat = new THREE.MeshStandardMaterial({ map: createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy), roughness: 0.35, metalness: 0.88 });
    const copperMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.9, clearcoat: 0.4 });

    // Cutaway Vacuum Vessel (260 degrees open facing +Z camera so glowing plasma shines right out!)
    const vessel = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.72, 24, 56, Math.PI * 1.45),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide })
    );
    vessel.rotation.x = Math.PI / 2;
    vessel.rotation.z = Math.PI * 0.85;
    tagGroup(vessel, 'outer');
    group.add(vessel);

    // Central Solenoid Inductor Column
    const solenoid = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.2, 32), metalMat);
    tagGroup(solenoid, 'internal');
    group.add(solenoid);

    // 14 Toroidal Field Copper Coils around the donut
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 12, 32), copperMat);
      coil.position.set(Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35);
      coil.rotation.y = -a;
      tagGroup(coil, 'outer');
      group.add(coil);
    }

    // Incandescent Deuterium-Tritium Plasma Torus
    this.plasmaTorus = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.42, 28, 72),
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa855f7,
        emissiveIntensity: 2.2,
        roughness: 0.15,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.plasmaTorus.rotation.x = Math.PI / 2;
    tagGroup(this.plasmaTorus, 'internal');
    group.add(this.plasmaTorus);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const bField = params.magneticField ?? 5.3;
    const tempKeV = params.plasmaTemp ?? 15.0;
    this.elapsed += dt;
    this.plasmaTorus.rotation.z += dt * (1.2 + bField * 0.25);
    const pulse = 1 + Math.sin(this.elapsed * 8) * 0.035;
    this.plasmaTorus.scale.set(pulse, pulse, 1);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: tempKeV * 33.3,
      kineticUnit: 'MW',
      velocity: bField,
      velocityUnit: 'T',
      forceMagnitude: tempKeV * 11.6,
      forceUnit: 'MK',
      customMetricLabel: 'Q-Factor',
      customMetricValue: THREE.MathUtils.clamp((bField * tempKeV) / 7.5, 0.5, 12),
      customMetricUnit: 'Q',
    };
  }
}

/* ============================================================================
 * 8. SUPERCONDUCTING QUANTUM COMPUTER (Golden Dilution Refrigerator)
 * ==========================================================================*/
export class QuantumComputerSolver implements PhysicsSolver {
  private chandelier: THREE.Group;
  private qpuGlow: THREE.Mesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    this.chandelier = new THREE.Group();
    this.chandelier.position.set(0, 0.4, 0);
    ctx.root.add(this.chandelier);

    const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, roughness: 0.16, metalness: 0.96, clearcoat: 0.7 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.95 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.9 });

    // Multi-tier Gold Cryogenic Plates (50K -> 4K -> 1K -> 100mK -> 15mK)
    const tiers = [
      { y: 4.7, r: 1.55 },
      { y: 3.85, r: 1.32 },
      { y: 3.05, r: 1.1 },
      { y: 2.25, r: 0.88 },
      { y: 1.45, r: 0.68 },
    ];
    tiers.forEach((t, idx) => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, 0.1, 40), goldMat);
      plate.position.y = t.y;
      plate.castShadow = true;
      this.chandelier.add(plate);

      if (idx < tiers.length - 1) {
        const nextT = tiers[idx + 1];
        for (let p = 0; p < 4; p++) {
          const a = (p * Math.PI) / 2 + idx * 0.25;
          const h = t.y - nextT.y;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 10), chromeMat);
          post.position.set(Math.cos(a) * (nextT.r * 0.78), nextT.y + h * 0.5, Math.sin(a) * (nextT.r * 0.78));
          this.chandelier.add(post);
        }
      }
    });

    // Braided Microwave RF Coax Looms spiraling downward
    for (let c = 0; c < 4; c++) {
      const a0 = (c * Math.PI) / 2;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 20; s++) {
        const u = s / 20;
        const r = THREE.MathUtils.lerp(1.3, 0.42, u);
        pts.push(new THREE.Vector3(Math.cos(a0 + u * 2.2) * r, THREE.MathUtils.lerp(4.7, 1.35, u), Math.sin(a0 + u * 2.2) * r));
      }
      const loom = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.028, 8, false), copperMat);
      tagGroup(loom, 'outer');
      this.chandelier.add(loom);
    }

    // Bottom Superconducting Quantum Processor Die (15mK Stage)
    const qpuCan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.35, 24), goldMat);
    qpuCan.position.y = 1.15;
    this.qpuGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x06b6d4, emissiveIntensity: 2.0 })
    );
    this.qpuGlow.position.y = 0.96;
    tagGroup(this.qpuGlow, 'internal');
    this.chandelier.add(qpuCan, this.qpuGlow);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const qubits = params.qubitCount ?? 127;
    const tempMk = params.baseTempMk ?? 15;
    this.elapsed += dt;
    this.chandelier.rotation.y += dt * 0.28;
    const mat = this.qpuGlow.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 1.3 + Math.sin(this.elapsed * 6) * 0.7;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: tempMk,
      kineticUnit: 'mK',
      velocity: qubits,
      velocityUnit: 'Qubits',
      forceMagnitude: 99.94,
      forceUnit: '% Fidelity',
      customMetricLabel: 'T1 Coherence',
      customMetricValue: 280 - tempMk * 2,
      customMetricUnit: 'μs',
    };
  }
}

/* ============================================================================
 * 9. MAGLEV TRAIN (Magnetic Levitation Bullet Train on Superconducting Track)
 * ==========================================================================*/
export class MaglevTrainSolver implements PhysicsSolver {
  private trainGroup: THREE.Group;
  private fluxLines: THREE.Mesh[] = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
    const coilMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2 });

    // Elevated Concrete & Superconducting U-Guideway Track
    const guideway = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.35, 2.2), trackMat);
    guideway.position.y = 0.75;
    const railL = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 0.2), trackMat);
    railL.position.set(0, 1.05, 1.0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 0.2), trackMat);
    railR.position.set(0, 1.05, -1.0);
    ctx.root.add(guideway, railL, railR);

    for (let x = -4.5; x <= 4.5; x += 0.9) {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 1.4), coilMat);
      mag.position.set(x, 0.96, 0);
      this.fluxLines.push(mag);
      ctx.root.add(mag);
    }

    // Concrete Viaduct Support Piers under track
    for (const px of [-3.6, 0, 3.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 1.3), trackMat);
      pier.position.set(px, 0.38, 0);
      ctx.root.add(pier);
    }

    // Streamlined Maglev Bullet Train Assembly with Illuminated Windows & Cryo Levitation Skids
    this.trainGroup = new THREE.Group();
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.16, metalness: 0.22, clearcoat: 0.9 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.75, clearcoat: 1.0 });
    const winGlowMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.95 });
    const skidMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.4 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.92, 1.3), whiteMat);
    body.position.set(-0.35, 1.68, 0);
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 3.85, 20, 1, false, 0, Math.PI), whiteMat);
    roof.rotation.z = Math.PI / 2;
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(-0.35, 2.1, 0);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.75, 28), whiteMat);
    nose.rotation.z = -Math.PI / 2;
    nose.scale.set(0.75, 1, 0.96);
    nose.position.set(2.45, 1.52, 0);
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 1.32), glassMat);
    cockpit.position.set(1.38, 1.82, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.12, 1.33), new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x4f46e5, emissiveIntensity: 0.6 }));
    stripe.position.set(-0.35, 1.45, 0);

    for (let w = 0; w < 6; w++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 1.33), winGlowMat);
      win.position.set(-1.8 + w * 0.55, 1.76, 0);
      this.trainGroup.add(win);
    }
    for (const bz of [-0.45, 0.45]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 0.22), skidMat);
      bogie.position.set(-0.1, 1.15, bz);
      this.trainGroup.add(bogie);
    }

    this.trainGroup.add(body, roof, nose, cockpit, stripe);
    ctx.root.add(this.trainGroup);

    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void { this.elapsed = 0; }

  update(dt: number, params: Record<string, number>): TelemetrySnapshot {
    const gapMm = params.levitationGap ?? 18;
    const speedKmh = params.cruiseSpeed ?? 430;
    this.elapsed += dt;

    // Hover oscillation + high-speed track motion
    const hoverY = (gapMm / 18) * 0.22 + Math.sin(this.elapsed * 4.5) * 0.03;
    this.trainGroup.position.y = hoverY;
    this.trainGroup.position.x = Math.sin(this.elapsed * (speedKmh / 430) * 1.4) * 2.1;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * 45000 * Math.pow(speedKmh / 3.6, 2) / 1e6,
      kineticUnit: 'MJ',
      velocity: speedKmh,
      velocityUnit: 'km/h',
      forceMagnitude: gapMm,
      forceUnit: 'mm Gap',
      customMetricLabel: 'Drag Force',
      customMetricValue: 0.0,
      customMetricUnit: 'N (Levitated)',
    };
  }
}
