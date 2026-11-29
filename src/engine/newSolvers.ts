import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';
import { buildSpacecraftProbeAssembly } from './assemblies';
import {
  createBrushedMetalTexture,
  createEarthSurfaceTexture,
  createLavaTexture,
  createMarsSurfaceTexture,
  createVolcanoRockTexture,
} from './proceduralTextures';

const _vA = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

/* ============================================================================
 * 1. EARTH'S MAGNETOSPHERE & SOLAR WIND SHIELD SOLVER
 * ==========================================================================*/
export class EarthMagnetosphereSolver implements PhysicsSolver {
  private earthMesh: THREE.Mesh;
  private cloudMesh: THREE.Mesh;
  private auroraNorth: THREE.Mesh;
  private auroraSouth: THREE.Mesh;
  private vanAllenInner: THREE.Mesh;
  private fieldLines: THREE.Line[] = [];
  private solarParticles: THREE.InstancedMesh;
  private readonly particleCount = 140;

  private px: Float32Array;
  private py: Float32Array;
  private pz: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private vz: Float32Array;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    // 1. Sculpted Textured Earth sphere with continental relief & bumpMap
    const earthTex = createEarthSurfaceTexture(ctx.maxAnisotropy);
    const earthGeo = new THREE.SphereGeometry(1.75, 56, 44);
    const ePos = earthGeo.attributes.position;
    for (let i = 0; i < ePos.count; i++) {
      const x = ePos.getX(i);
      const y = ePos.getY(i);
      const z = ePos.getZ(i);
      const bump = 1 + 0.014 * Math.sin(x * 4.5 + y * 3.1) * Math.cos(z * 4.2);
      ePos.setXYZ(i, x * bump, y * bump, z * bump);
    }
    earthGeo.computeVertexNormals();
    this.earthMesh = new THREE.Mesh(
      earthGeo,
      new THREE.MeshPhysicalMaterial({
        map: earthTex,
        bumpMap: earthTex,
        bumpScale: 0.04,
        roughness: 0.52,
        metalness: 0.08,
        clearcoat: 0.28,
        clearcoatRoughness: 0.45,
      })
    );
    this.earthMesh.castShadow = true;
    this.earthMesh.receiveShadow = true;
    ctx.root.add(this.earthMesh);

    // 1b. Dynamic swirling atmospheric cloud layer
    this.cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.81, 44, 34),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        roughness: 0.9,
        wireframe: false,
        depthWrite: false,
      })
    );
    ctx.root.add(this.cloudMesh);

    // 2. Soft atmospheric Rayleigh scattering halo
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 40, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0x60a5fa,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.18,
        roughness: 0.15,
        depthWrite: false,
        side: THREE.BackSide,
      })
    );
    ctx.root.add(atmo);

    // 2b. Glowing Van Allen Inner Radiation Belt Torus
    this.vanAllenInner = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.24, 18, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0x818cf8,
        emissive: 0x6366f1,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.14,
        roughness: 0.2,
        depthWrite: false,
      })
    );
    this.vanAllenInner.rotation.x = Math.PI / 2;
    this.vanAllenInner.userData.layerTag = 'field';
    ctx.root.add(this.vanAllenInner);

    // 3. Sculpted Polar Aurora Curtains
    const auroraGeo = new THREE.CylinderGeometry(0.76, 0.56, 0.34, 48, 1, true);
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.auroraNorth = new THREE.Mesh(auroraGeo, auroraMat);
    this.auroraNorth.position.y = 1.66;

    this.auroraSouth = new THREE.Mesh(auroraGeo, auroraMat);
    this.auroraSouth.rotation.x = Math.PI;
    this.auroraSouth.position.y = -1.66;
    ctx.root.add(this.auroraNorth, this.auroraSouth);

    // 4. 3D Dipole Magnetic Field Loops (warm amber inner shells + violet outer shells)
    const shells = [
      { L: 3.1, color: 0xf4b678, opacity: 0.72 },
      { L: 4.3, color: 0x818cf8, opacity: 0.55 },
      { L: 5.6, color: 0x60a5fa, opacity: 0.36 },
    ];
    for (const shell of shells) {
      const mat = new THREE.LineBasicMaterial({
        color: shell.color,
        transparent: true,
        opacity: shell.opacity,
      });
      for (let k = 0; k < 6; k++) {
        const phi = (k / 6) * Math.PI * 2;
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 48; s++) {
          const lat = -Math.PI * 0.44 + (s / 48) * Math.PI * 0.88;
          const r = shell.L * Math.cos(lat) * Math.cos(lat);
          const x = r * Math.cos(lat) * Math.cos(phi);
          const y = r * Math.sin(lat);
          const z = r * Math.cos(lat) * Math.sin(phi);
          // Slight magnetotail stretch on +X side away from Sun
          const tailStretch = x > 0 ? 1 + x * 0.14 : 0.88;
          pts.push(new THREE.Vector3(x * tailStretch, y, z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const line = new THREE.Line(geo, mat);
        line.userData.layerTag = 'field';
        this.fieldLines.push(line);
        ctx.root.add(line);
      }
    }

    // 5. Streaming Solar Wind Particles (InstancedMesh)
    const pGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.solarParticles = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.solarParticles.frustumCulled = false;
    ctx.root.add(this.solarParticles);

    this.px = new Float32Array(this.particleCount);
    this.py = new Float32Array(this.particleCount);
    this.pz = new Float32Array(this.particleCount);
    this.vx = new Float32Array(this.particleCount);
    this.vy = new Float32Array(this.particleCount);
    this.vz = new Float32Array(this.particleCount);

    ctx.root.position.y = 2.6;
    this.reset(ctx.spec.initialParams);
  }

  private spawnWindParticle(i: number, spreadX = false): void {
    this.px[i] = spreadX ? -9.5 + Math.random() * 19 : -9.5 - Math.random() * 2.5;
    this.py[i] = (Math.random() - 0.5) * 6.8;
    this.pz[i] = (Math.random() - 0.5) * 6.8;
    this.vx[i] = 4.2 + Math.random() * 1.4;
    this.vy[i] = 0;
    this.vz[i] = 0;
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.particleCount; i++) {
      this.spawnWindParticle(i, true);
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const fieldStrength = params.fieldStrength ?? 1.0;
    const windSpeed = params.solarWindSpeed ?? 4.5;
    const spinRate = params.rotationSpeed ?? 0.45;
    const tiltDeg = params.axialTilt ?? 23.4;

    this.elapsed += dt;
    this.earthMesh.rotation.z = THREE.MathUtils.degToRad(tiltDeg);
    this.earthMesh.rotation.y += dt * spinRate;
    this.cloudMesh.rotation.y += dt * spinRate * 1.25;
    this.vanAllenInner.scale.setScalar(0.82 + fieldStrength * 0.18);

    const pulse = 0.92 + 0.14 * Math.sin(this.elapsed * 3.2);
    this.auroraNorth.scale.setScalar(pulse * (0.85 + fieldStrength * 0.12));
    this.auroraSouth.scale.setScalar(pulse * (0.85 + fieldStrength * 0.12));

    for (const line of this.fieldLines) {
      line.visible = showTrails;
      line.scale.setScalar(0.72 + fieldStrength * 0.28);
    }

    const shieldRadius = 2.35 + fieldStrength * 1.45;
    let deflected = 0;

    for (let i = 0; i < this.particleCount; i++) {
      const x = this.px[i];
      const y = this.py[i];
      const z = this.pz[i];
      const dist = Math.hypot(x, y, z) || 0.01;

      if (dist < shieldRadius && x < 2.2) {
        // Magnetic bow-shock deflection around Earth
        const radialYz = Math.hypot(y, z) || 0.01;
        const push = ((shieldRadius - dist) / shieldRadius) * fieldStrength * 18.0;
        this.vy[i] += (y / radialYz) * push * dt;
        this.vz[i] += (z / radialYz) * push * dt;
        deflected++;
      } else {
        this.vy[i] *= Math.exp(-1.5 * dt);
        this.vz[i] *= Math.exp(-1.5 * dt);
      }

      this.px[i] += windSpeed * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      if (this.px[i] > 10.2 || Math.abs(this.py[i]) > 7.5 || Math.abs(this.pz[i]) > 7.5) {
        this.spawnWindParticle(i, false);
      }

      const heat = THREE.MathUtils.clamp((shieldRadius - dist + 1.2) / 3.2, 0, 1);
      _color.setRGB(
        0.96 - heat * 0.45,
        0.72 - heat * 0.2,
        0.47 + heat * 0.5
      );
      this.solarParticles.setColorAt(i, _color);
      _scale.set(1.8, 0.7, 0.7);
      _mat4.compose(_vA.set(this.px[i], this.py[i], this.pz[i]), _quat.identity(), _scale);
      this.solarParticles.setMatrixAt(i, _mat4);
    }

    this.solarParticles.instanceMatrix.needsUpdate = true;
    if (this.solarParticles.instanceColor) {
      this.solarParticles.instanceColor.needsUpdate = true;
    }

    const standoffRe = 6.2 + fieldStrength * 4.1 - windSpeed * 0.35;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * windSpeed * windSpeed * 14.2,
      kineticUnit: 'keV',
      velocity: windSpeed * 98,
      velocityUnit: 'km/s',
      forceMagnitude: fieldStrength * 31.5 + deflected * 0.25,
      forceUnit: 'μT',
      customMetricLabel: 'Bow Shock',
      customMetricValue: Math.max(3.2, standoffRe),
      customMetricUnit: 'R_E',
    };
  }
}

/* ============================================================================
 * 2. MULTI-STAGE SPACE ROCKET LAUNCH SOLVER
 * ==========================================================================*/
export class RocketLaunchSolver implements PhysicsSolver {
  private rocketGroup: THREE.Group;
  private flameCore: THREE.Mesh;
  private flameOuter: THREE.Mesh;
  private swingArm: THREE.Mesh;
  private exhaustParticles: THREE.InstancedMesh;
  private thrustArrow: THREE.ArrowHelper;

  private readonly particleCount = 130;
  private px: Float32Array;
  private py: Float32Array;
  private pz: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private vz: Float32Array;
  private life: Float32Array;

  private altitude = 0;
  private verticalVel = 0;
  private fuelRemaining = 100;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const aluTex = createBrushedMetalTexture('#334155', '#64748B', ctx.maxAnisotropy);
    const steelMat = new THREE.MeshStandardMaterial({
      map: aluTex,
      roughness: 0.42,
      metalness: 0.82,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      metalness: 0.2,
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.48,
      metalness: 0.55,
    });
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x1e2028,
      roughness: 0.82,
      metalness: 0.18,
    });

    // 1. Concrete launchpad plinth + flame trench
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, 7.2), padMat);
    pad.position.y = 0.24;
    pad.receiveShadow = true;
    ctx.root.add(pad);

    const flameRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.16, 12, 32),
      steelMat
    );
    flameRing.rotation.x = Math.PI / 2;
    flameRing.position.y = 0.54;
    ctx.root.add(flameRing);

    // 2. Steel umbilical gantry tower
    const towerGroup = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(0.16, 6.4, 0.16);
    for (const tx of [-2.4, -1.65]) {
      for (const tz of [-0.42, 0.42]) {
        const pillar = new THREE.Mesh(pillarGeo, steelMat);
        pillar.position.set(tx, 3.65, tz);
        pillar.castShadow = true;
        towerGroup.add(pillar);
      }
    }
    for (let level = 1; level <= 5; level++) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.95), steelMat);
      brace.position.set(-2.02, 0.7 + level * 1.15, 0);
      towerGroup.add(brace);
    }
    this.swingArm = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 0.22), steelMat);
    this.swingArm.position.set(-1.1, 4.9, 0);
    towerGroup.add(this.swingArm);
    ctx.root.add(towerGroup);

    // 3. Composite Multi-Stage Rocket Assembly (10 distinct parts)
    this.rocketGroup = new THREE.Group();

    // Stage 1 main fuselage
    const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 3.4, 28), whiteMat);
    stage1.position.y = 2.15;
    stage1.castShadow = true;
    this.rocketGroup.add(stage1);

    // Interstage black carbon band
    const interstage = new THREE.Mesh(new THREE.CylinderGeometry(0.465, 0.465, 0.62, 28), carbonMat);
    interstage.position.y = 4.12;
    this.rocketGroup.add(interstage);

    // Stage 2 upper fuselage
    const stage2 = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 1.35, 28), whiteMat);
    stage2.position.y = 5.08;
    stage2.castShadow = true;
    this.rocketGroup.add(stage2);

    // Ogive nose fairing via smooth curved LatheGeometry (replacing flat sharp cone)
    const ogivePts = [
      new THREE.Vector2(0.0, 1.45),
      new THREE.Vector2(0.14, 1.25),
      new THREE.Vector2(0.28, 0.92),
      new THREE.Vector2(0.39, 0.52),
      new THREE.Vector2(0.45, 0.14),
      new THREE.Vector2(0.44, 0.0),
    ];
    const fairing = new THREE.Mesh(new THREE.LatheGeometry(ogivePts, 36), whiteMat);
    fairing.position.y = 5.75;
    fairing.castShadow = true;
    this.rocketGroup.add(fairing);

    // 4 Titanium Hypersonic Grid Fins at Stage 1 Interstage
    for (let g = 0; g < 4; g++) {
      const a = (g * Math.PI) / 2;
      const finPaddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.05, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.3, wireframe: false })
      );
      finPaddle.position.set(Math.cos(a) * 0.58, 3.72, Math.sin(a) * 0.58);
      finPaddle.rotation.y = -a;
      this.rocketGroup.add(finPaddle);
    }

    // Dual Side Liquid Rocket Boosters with sculpted noses & LOX feedlines
    for (const bx of [-0.76, 0.76]) {
      const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.8, 24), whiteMat);
      booster.position.set(bx, 1.85, 0);
      booster.castShadow = true;
      const bNosePts = [
        new THREE.Vector2(0.0, 0.62),
        new THREE.Vector2(0.11, 0.42),
        new THREE.Vector2(0.2, 0.16),
        new THREE.Vector2(0.22, 0.0),
      ];
      const bCap = new THREE.Mesh(new THREE.LatheGeometry(bNosePts, 24), carbonMat);
      bCap.position.set(bx, 3.25, 0);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.14), steelMat);
      strut.position.set(bx * 0.55, 2.6, 0);
      const bNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.21, 0.36, 18), steelMat);
      bNozzle.position.set(bx, 0.28, 0);
      this.rocketGroup.add(booster, bCap, strut, bNozzle);
    }

    // 4 Aerodynamic carbon landing legs / tail fins
    const finGeo = new THREE.BoxGeometry(0.08, 0.95, 0.56);
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(finGeo, carbonMat);
      const a = (f * Math.PI) / 2 + Math.PI / 4;
      fin.position.set(Math.cos(a) * 0.52, 0.95, Math.sin(a) * 0.52);
      fin.rotation.y = -a + Math.PI / 2;
      this.rocketGroup.add(fin);
    }

    // 9-Engine Octaweb Bell Nozzle Cluster via LatheGeometry
    const nozzlePts = [
      new THREE.Vector2(0.08, 0.42),
      new THREE.Vector2(0.11, 0.25),
      new THREE.Vector2(0.17, 0.08),
      new THREE.Vector2(0.2, 0.0),
    ];
    const smallBellGeo = new THREE.LatheGeometry(nozzlePts, 20);
    const centerBell = new THREE.Mesh(smallBellGeo, steelMat);
    centerBell.position.y = 0.05;
    this.rocketGroup.add(centerBell);
    for (let e = 0; e < 8; e++) {
      const a = (e * Math.PI * 2) / 8;
      const bell = new THREE.Mesh(smallBellGeo, steelMat);
      bell.scale.setScalar(0.68);
      bell.position.set(Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28);
      this.rocketGroup.add(bell);
    }

    // Exhaust Flame Core & Supersonic Mach Shock Diamonds
    this.flameCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 2.05, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
      })
    );
    this.flameCore.rotation.x = Math.PI;
    this.flameCore.position.y = -0.95;

    for (let d = 0; d < 3; d++) {
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.15 - d * 0.03, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
      );
      diamond.scale.set(0.8, 1.8, 0.8);
      diamond.position.y = 0.4 - d * 0.45;
      this.flameCore.add(diamond);
    }

    this.flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.56, 2.8, 18),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.flameOuter.rotation.x = Math.PI;
    this.flameOuter.position.y = -1.3;
    this.rocketGroup.add(this.flameCore, this.flameOuter);

    ctx.root.add(this.rocketGroup);

    // 4. Exhaust Fire & Billowing Smoke Particle Plume
    const pGeo = new THREE.DodecahedronGeometry(0.22, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.0,
    });
    this.exhaustParticles = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.exhaustParticles.frustumCulled = false;
    ctx.root.add(this.exhaustParticles);

    this.px = new Float32Array(this.particleCount);
    this.py = new Float32Array(this.particleCount);
    this.pz = new Float32Array(this.particleCount);
    this.vx = new Float32Array(this.particleCount);
    this.vy = new Float32Array(this.particleCount);
    this.vz = new Float32Array(this.particleCount);
    this.life = new Float32Array(this.particleCount);

    this.thrustArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(1.4, 2.5, 0),
      2.2,
      0xf4b678,
      0.42,
      0.22
    );
    ctx.root.add(this.thrustArrow);

    this.reset(ctx.spec.initialParams);
  }

  private spawnExhaust(i: number, baseAltitude: number, thrust: number): void {
    this.px[i] = (Math.random() - 0.5) * 0.45;
    this.py[i] = Math.max(0.52, baseAltitude + 0.35);
    this.pz[i] = (Math.random() - 0.5) * 0.45;
    const angle = Math.random() * Math.PI * 2;
    const spread = 0.6 + Math.random() * 1.4;
    this.vx[i] = Math.cos(angle) * spread;
    this.vy[i] = -(2.4 + thrust * 0.25 + Math.random() * 2.2);
    this.vz[i] = Math.sin(angle) * spread;
    this.life[i] = 0.35 + Math.random() * 0.85;
  }

  reset(params: Record<string, number>): void {
    this.altitude = 0;
    this.verticalVel = 0;
    this.fuelRemaining = 100;
    this.elapsed = 0;
    const thrust = params.thrust ?? 16.5;
    for (let i = 0; i < this.particleCount; i++) {
      this.spawnExhaust(i, 0, thrust);
      this.life[i] = Math.random();
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const thrust = params.thrust ?? 16.5; // MN scaled
    const rocketMass = params.rocketMass ?? 1.25;
    const gravity = params.gravity ?? 9.8;
    const drag = params.drag ?? 0.08;

    this.elapsed += dt;

    // Effective wet mass burns down with fuel
    const currentMass = Math.max(0.45, rocketMass * (0.45 + 0.55 * (this.fuelRemaining / 100)));
    const netAccel = thrust / currentMass - gravity - drag * this.verticalVel * Math.abs(this.verticalVel);

    if (dt > 0) {
      this.fuelRemaining = Math.max(8, this.fuelRemaining - dt * 5.2);
      if (netAccel > 0 || this.altitude > 0) {
        this.verticalVel += netAccel * dt * 0.22;
        this.altitude = Math.max(0, this.altitude + this.verticalVel * dt);
      }
      // Smoothly loop launch once rocket reaches upper viewing ceiling
      if (this.altitude > 11.5) {
        this.altitude = 0;
        this.verticalVel = 0;
        this.fuelRemaining = 100;
      }
    }

    // Subtle acoustic ignition vibration on pad
    const shake = this.altitude < 1.5 ? Math.sin(this.elapsed * 65) * 0.025 : 0;
    this.rocketGroup.position.set(shake, 0.55 + this.altitude, 0);

    // Retract umbilical swing arm at liftoff
    const retract = THREE.MathUtils.clamp(this.altitude * 0.45, 0, 1);
    this.swingArm.rotation.y = retract * 1.1;

    // Flickering thrust flame scale
    const flicker = 0.88 + 0.24 * Math.sin(this.elapsed * 44);
    const flameScale = THREE.MathUtils.clamp((thrust / 16) * flicker, 0.25, 1.85);
    this.flameCore.scale.set(1, flameScale, 1);
    this.flameOuter.scale.set(1.05, flameScale * 1.12, 1.05);

    // Update billowing exhaust / launchpad deflector smoke
    for (let i = 0; i < this.particleCount; i++) {
      this.life[i] -= dt * 0.95;
      if (this.life[i] <= 0) {
        this.spawnExhaust(i, this.altitude, thrust);
      }

      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.pz[i] += this.vz[i] * dt;

      // Ground blast deflection spreads smoke radially outward
      if (this.py[i] < 0.62) {
        this.py[i] = 0.62;
        this.vy[i] = Math.abs(this.vy[i]) * 0.16;
        const r = Math.hypot(this.px[i], this.pz[i]) || 0.1;
        this.vx[i] += (this.px[i] / r) * 6.5 * dt;
        this.vz[i] += (this.pz[i] / r) * 6.5 * dt;
      }

      const age = 1 - THREE.MathUtils.clamp(this.life[i], 0, 1);
      const s = 0.45 + age * 2.1;
      // Transition from incandescent yellow-orange -> dense warm gray smoke
      if (age < 0.35) {
        _color.setRGB(1.0, 0.85 - age * 1.1, 0.35 - age * 0.7);
      } else {
        const g = 0.58 - (age - 0.35) * 0.38;
        _color.setRGB(g + 0.04, g + 0.02, g);
      }
      this.exhaustParticles.setColorAt(i, _color);
      _scale.setScalar(s);
      _mat4.compose(_vA.set(this.px[i], this.py[i], this.pz[i]), _quat.identity(), _scale);
      this.exhaustParticles.setMatrixAt(i, _mat4);
    }

    this.exhaustParticles.instanceMatrix.needsUpdate = true;
    if (this.exhaustParticles.instanceColor) {
      this.exhaustParticles.instanceColor.needsUpdate = true;
    }

    this.thrustArrow.visible = showVectors;
    if (showVectors) {
      this.thrustArrow.position.set(1.45, 2.2 + this.altitude, 0);
      this.thrustArrow.setDirection(_vDir.set(0, netAccel >= 0 ? 1 : -1, 0));
      this.thrustArrow.setLength(
        THREE.MathUtils.clamp(0.8 + Math.abs(netAccel) * 0.15, 0.8, 3.2),
        0.38,
        0.2
      );
    }

    const twr = thrust / Math.max(0.1, currentMass * gravity);
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 0.5 * currentMass * this.verticalVel * this.verticalVel * 48,
      kineticUnit: 'MJ',
      velocity: Math.abs(this.verticalVel) * 34,
      velocityUnit: 'm/s',
      forceMagnitude: thrust,
      forceUnit: 'MN',
      customMetricLabel: 'Thrust/Weight',
      customMetricValue: twr,
      customMetricUnit: 'TWR',
    };
  }
}

/* ============================================================================
 * 3. VOLCANIC ERUPTION & MAGMA CHAMBER SOLVER
 * ==========================================================================*/
export class VolcanicEruptionSolver implements PhysicsSolver {
  private magmaPool: THREE.Mesh;
  private magmaLight: THREE.PointLight;
  private lavaBombs: THREE.InstancedMesh;
  private ashCloud: THREE.InstancedMesh;
  private pressureArrow: THREE.ArrowHelper;

  private readonly bombCount = 110;
  private readonly ashCount = 65;

  private bx: Float32Array;
  private by: Float32Array;
  private bz: Float32Array;
  private bvx: Float32Array;
  private bvy: Float32Array;
  private bvz: Float32Array;

  private ax: Float32Array;
  private ay: Float32Array;
  private az: Float32Array;
  private alife: Float32Array;

  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const rockTex = createVolcanoRockTexture(ctx.maxAnisotropy);
    const lavaTex = createLavaTexture(ctx.maxAnisotropy);

    const rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      bumpMap: rockTex,
      bumpScale: 0.14,
      roughness: 0.9,
      metalness: 0.05,
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x16141a,
      roughness: 0.82,
      metalness: 0.15,
    });
    const lavaMat = new THREE.MeshStandardMaterial({
      map: lavaTex,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.85,
      roughness: 0.35,
      metalness: 0.05,
    });

    // 1. Geological crust plinth + subsurface glowing magma chamber (visible on dissection!)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.72, 9.6), plinthMat);
    plinth.position.y = 0.36;
    plinth.receiveShadow = true;
    plinth.userData.layerTag = 'outer';
    ctx.root.add(plinth);

    const magmaChamber = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 32, 24),
      lavaMat
    );
    magmaChamber.scale.set(1.5, 0.72, 1.5);
    magmaChamber.position.y = 1.25;
    magmaChamber.userData.layerTag = 'internal';
    ctx.root.add(magmaChamber);

    const centralConduit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 3.3, 20),
      lavaMat
    );
    centralConduit.position.y = 2.85;
    centralConduit.userData.layerTag = 'internal';
    ctx.root.add(centralConduit);

    // 2. Sculpted stratovolcano cone (with organic vertex displacement!)
    const coneGeo = new THREE.CylinderGeometry(0.92, 4.35, 3.85, 36, 12, false);
    const pos = coneGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const r = Math.hypot(x, z);
      if (r > 0.3) {
        const ridge = 1 + 0.11 * Math.sin(angle * 7 + y * 0.9) + 0.06 * Math.cos(angle * 13);
        pos.setX(i, x * ridge);
        pos.setZ(i, z * ridge);
      }
    }
    coneGeo.computeVertexNormals();
    const volcano = new THREE.Mesh(coneGeo, rockMat);
    volcano.position.y = 2.6;
    volcano.castShadow = true;
    volcano.receiveShadow = true;
    ctx.root.add(volcano);

    // 3. Recessed molten lava caldera lake
    this.magmaPool = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.65, 0.25, 24), lavaMat);
    this.magmaPool.position.y = 4.46;
    ctx.root.add(this.magmaPool);

    // 4. Glowing lava streams running down flanks
    for (let s = 0; s < 3; s++) {
      const angle = (s * Math.PI * 2) / 3 + 0.4;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const r = 0.78 + t * 3.15;
        const y = 4.48 - t * 3.65;
        const wiggle = Math.sin(t * 9 + s) * 0.16;
        pts.push(
          new THREE.Vector3(
            Math.cos(angle + wiggle) * r,
            y,
            Math.sin(angle + wiggle) * r
          )
        );
      }
      const streamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.11, 8, false);
      ctx.root.add(new THREE.Mesh(streamGeo, lavaMat));
    }

    // 5. Glowing subsurface magma light
    this.magmaLight = new THREE.PointLight(0xff6b2b, 22, 24, 1.5);
    this.magmaLight.position.set(0, 5.2, 0);
    ctx.root.add(this.magmaLight);

    // 6. Ballistic pyroclastic lava bombs (InstancedMesh)
    const bombGeo = new THREE.IcosahedronGeometry(0.14, 0);
    const bombMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    });
    this.lavaBombs = new THREE.InstancedMesh(bombGeo, bombMat, this.bombCount);
    this.lavaBombs.frustumCulled = false;
    ctx.root.add(this.lavaBombs);

    // 7. Rising volcanic ash plume (InstancedMesh)
    const ashGeo = new THREE.DodecahedronGeometry(0.42, 1);
    const ashMat = new THREE.MeshStandardMaterial({
      color: 0x52525b,
      roughness: 0.96,
      metalness: 0.0,
    });
    this.ashCloud = new THREE.InstancedMesh(ashGeo, ashMat, this.ashCount);
    this.ashCloud.frustumCulled = false;
    ctx.root.add(this.ashCloud);

    this.bx = new Float32Array(this.bombCount);
    this.by = new Float32Array(this.bombCount);
    this.bz = new Float32Array(this.bombCount);
    this.bvx = new Float32Array(this.bombCount);
    this.bvy = new Float32Array(this.bombCount);
    this.bvz = new Float32Array(this.bombCount);

    this.ax = new Float32Array(this.ashCount);
    this.ay = new Float32Array(this.ashCount);
    this.az = new Float32Array(this.ashCount);
    this.alife = new Float32Array(this.ashCount);

    this.pressureArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 4.7, 0),
      2.0,
      0xf97316,
      0.38,
      0.2
    );
    ctx.root.add(this.pressureArrow);

    this.reset(ctx.spec.initialParams);
  }

  private spawnBomb(i: number, pressure: number): void {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.55;
    this.bx[i] = Math.cos(a) * r;
    this.by[i] = 4.55;
    this.bz[i] = Math.sin(a) * r;
    const lateral = (0.7 + Math.random() * 2.2) * (0.65 + pressure * 0.08);
    this.bvx[i] = Math.cos(a) * lateral;
    this.bvy[i] = (3.8 + Math.random() * 3.8) * (0.5 + pressure * 0.09);
    this.bvz[i] = Math.sin(a) * lateral;
  }

  private spawnAsh(i: number, randomHeight = false): void {
    const a = Math.random() * Math.PI * 2;
    this.ax[i] = Math.cos(a) * (0.2 + Math.random() * 0.45);
    this.ay[i] = randomHeight ? 4.8 + Math.random() * 5.2 : 4.7;
    this.az[i] = Math.sin(a) * (0.2 + Math.random() * 0.45);
    this.alife[i] = randomHeight ? Math.random() : 1.0;
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    const pressure = params.magmaPressure ?? 7.5;
    for (let i = 0; i < this.bombCount; i++) {
      this.spawnBomb(i, pressure);
      // Stagger vertical height initially so fountain is active immediately
      const preT = Math.random() * 0.9;
      this.bx[i] += this.bvx[i] * preT;
      this.by[i] += this.bvy[i] * preT - 0.5 * 9.8 * preT * preT;
      this.bz[i] += this.bvz[i] * preT;
      this.bvy[i] -= 9.8 * preT;
    }
    for (let i = 0; i < this.ashCount; i++) {
      this.spawnAsh(i, true);
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const pressure = params.magmaPressure ?? 7.5;
    const gravity = params.gravity ?? 9.8;
    const ashDensity = params.ashDensity ?? 1.0;
    const windDrift = params.windDrift ?? 0.8;

    this.elapsed += dt;

    // Pulsating magma vent
    const pulse = 1 + 0.08 * Math.sin(this.elapsed * 5.5);
    this.magmaPool.scale.set(pulse, 1, pulse);
    this.magmaLight.intensity = 16 + pressure * 1.8 + Math.sin(this.elapsed * 11) * 3;

    let maxBombSpeed = 0;
    for (let i = 0; i < this.bombCount; i++) {
      this.bvy[i] -= gravity * dt;
      this.bx[i] += (this.bvx[i] + windDrift * 0.4) * dt;
      this.by[i] += this.bvy[i] * dt;
      this.bz[i] += this.bvz[i] * dt;

      if (this.by[i] < 0.78) {
        this.spawnBomb(i, pressure);
      }

      const speed = Math.hypot(this.bvx[i], this.bvy[i], this.bvz[i]);
      maxBombSpeed = Math.max(maxBombSpeed, speed);

      const heightNorm = THREE.MathUtils.clamp((this.by[i] - 1.0) / 7.5, 0, 1);
      _color.setRGB(1.0, 0.35 + heightNorm * 0.55, 0.08 + heightNorm * 0.25);
      this.lavaBombs.setColorAt(i, _color);
      _scale.setScalar(0.65 + heightNorm * 0.7);
      _mat4.compose(_vA.set(this.bx[i], this.by[i], this.bz[i]), _quat.identity(), _scale);
      this.lavaBombs.setMatrixAt(i, _mat4);
    }
    this.lavaBombs.instanceMatrix.needsUpdate = true;
    if (this.lavaBombs.instanceColor) this.lavaBombs.instanceColor.needsUpdate = true;

    // Rising ash plume
    for (let i = 0; i < this.ashCount; i++) {
      this.alife[i] -= dt * 0.28;
      if (this.alife[i] <= 0) {
        this.spawnAsh(i, false);
      }
      const age = 1 - this.alife[i];
      this.ay[i] += (1.1 + pressure * 0.16) * dt;
      this.ax[i] += (windDrift * 1.15 + Math.sin(this.elapsed + i) * 0.35) * dt;
      this.az[i] += Math.cos(this.elapsed * 0.8 + i) * 0.3 * dt;

      const s = (0.45 + age * 2.1) * ashDensity;
      _scale.setScalar(Math.max(0.01, s));
      _mat4.compose(_vA.set(this.ax[i], this.ay[i], this.az[i]), _quat.identity(), _scale);
      this.ashCloud.setMatrixAt(i, _mat4);
    }
    this.ashCloud.instanceMatrix.needsUpdate = true;

    this.pressureArrow.visible = showVectors;
    if (showVectors) {
      this.pressureArrow.setLength(1.0 + pressure * 0.2, 0.36, 0.18);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: pressure * 42.5,
      kineticUnit: 'TJ',
      velocity: maxBombSpeed * 12.5,
      velocityUnit: 'm/s',
      forceMagnitude: pressure * 24.8,
      forceUnit: 'MPa',
      customMetricLabel: 'Plume Height',
      customMetricValue: 2.4 + pressure * 1.15,
      customMetricUnit: 'km',
    };
  }
}

/* ============================================================================
 * 4. PLANET MARS EXPLORER (Surface, Polar Caps, Phobos, Deimos & Orbiter)
 * ==========================================================================*/
export class PlanetMarsSolver implements PhysicsSolver {
  private marsTiltGroup: THREE.Group;
  private marsMesh: THREE.Mesh;
  private atmoMesh: THREE.Mesh;
  private phobos: THREE.Mesh;
  private deimos: THREE.Mesh;
  private orbiter: THREE.Group;
  private phobosAngle = 0.6;
  private deimosAngle = 3.1;
  private orbiterAngle = 1.4;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    this.marsTiltGroup = new THREE.Group();

    const marsTex = createMarsSurfaceTexture(ctx.maxAnisotropy);
    const marsGeo = new THREE.SphereGeometry(2.15, 72, 56);
    const mPos = marsGeo.attributes.position;
    for (let i = 0; i < mPos.count; i++) {
      let x = mPos.getX(i);
      let y = mPos.getY(i);
      let z = mPos.getZ(i);
      const len = Math.hypot(x, y, z) || 1;
      const nx = x / len;
      const ny = y / len;
      const nz = z / len;
      // Olympus Mons shield volcano dome bulge
      const olympusDist = Math.hypot(nx - 0.65, ny - 0.35, nz - 0.65);
      const olympus = Math.exp(-Math.pow(olympusDist / 0.28, 2)) * 0.14;
      // Valles Marineris equatorial canyon gash
      const canyonDist = Math.abs(ny + 0.08) + Math.abs(nx + 0.3) * 0.12;
      const canyon = nz > 0.25 ? Math.exp(-Math.pow(canyonDist / 0.11, 2)) * 0.085 : 0;
      // Natural crater basins & crustal highland roughness
      const terrain =
        0.022 * Math.sin(nx * 14 + ny * 9) * Math.cos(nz * 11) +
        0.012 * Math.cos(nx * 24 - nz * 18);
      const rScale = 1 + olympus - canyon + terrain;
      mPos.setXYZ(i, x * rScale, y * rScale, z * rScale);
    }
    marsGeo.computeVertexNormals();

    this.marsMesh = new THREE.Mesh(
      marsGeo,
      new THREE.MeshPhysicalMaterial({
        map: marsTex,
        bumpMap: marsTex,
        bumpScale: 0.065,
        roughness: 0.84,
        metalness: 0.05,
        clearcoat: 0.08,
      })
    );
    this.marsMesh.castShadow = true;
    this.marsMesh.receiveShadow = true;
    this.marsTiltGroup.add(this.marsMesh);

    // Sculpted Polar CO2 Ice Cap Domes
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f1ea,
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.55,
    });
    const northCap = new THREE.Mesh(
      new THREE.SphereGeometry(2.175, 36, 18, 0, Math.PI * 2, 0, 0.34),
      iceMat
    );
    const southCap = new THREE.Mesh(
      new THREE.SphereGeometry(2.172, 36, 18, 0, Math.PI * 2, Math.PI - 0.28, 0.28),
      iceMat
    );
    this.marsMesh.add(northCap, southCap);

    // Thin dusty Martian CO2 atmospheric rim
    this.atmoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.29, 44, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0xe68a5c,
        emissive: 0x9a3412,
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.16,
        roughness: 0.22,
        depthWrite: false,
        side: THREE.BackSide,
      })
    );
    this.marsTiltGroup.add(this.atmoMesh);

    // Polar axis marker
    const axis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 5.4, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4b678, transparent: true, opacity: 0.35 })
    );
    this.marsTiltGroup.add(axis);
    ctx.root.add(this.marsTiltGroup);

    // Reference hairline orbital tracks for Phobos & Deimos
    for (const r of [3.55, 5.45]) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.02, r + 0.02, 80),
        new THREE.MeshBasicMaterial({
          color: 0xf4b678,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ctx.root.add(ring);
    }

    // Irregular potato-shaped moons Phobos & Deimos
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0x8b7e74,
      roughness: 0.92,
      metalness: 0.05,
    });
    this.phobos = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), moonMat);
    this.phobos.scale.set(1.25, 0.85, 0.95);
    this.deimos = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), moonMat);
    this.deimos.scale.set(1.18, 0.82, 0.9);
    ctx.root.add(this.phobos, this.deimos);

    // Mars Reconnaissance Orbiter spacecraft
    this.orbiter = buildSpacecraftProbeAssembly('#F4B678');
    this.orbiter.scale.setScalar(0.65);
    ctx.root.add(this.orbiter);

    ctx.root.position.y = 2.6;
    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    this.phobosAngle = 0.6;
    this.deimosAngle = 3.1;
    this.orbiterAngle = 1.4;
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const rotSpeed = params.rotationSpeed ?? 0.55;
    const tiltDeg = params.axialTilt ?? 25.2;
    const moonSpeed = params.orbitSpeed ?? 1.0;
    const dustHaze = params.dustHaze ?? 0.16;

    this.elapsed += dt;
    this.marsTiltGroup.rotation.z = THREE.MathUtils.degToRad(tiltDeg);
    this.marsMesh.rotation.y += dt * rotSpeed;
    (this.atmoMesh.material as THREE.MeshPhysicalMaterial).opacity = dustHaze;

    this.phobosAngle += dt * 0.92 * moonSpeed;
    this.deimosAngle += dt * 0.36 * moonSpeed;
    this.orbiterAngle += dt * 1.45 * moonSpeed;

    this.phobos.position.set(
      Math.cos(this.phobosAngle) * 3.55,
      Math.sin(this.phobosAngle) * 0.15,
      Math.sin(this.phobosAngle) * 3.55
    );
    this.phobos.rotation.y = -this.phobosAngle;

    this.deimos.position.set(
      Math.cos(this.deimosAngle) * 5.45,
      Math.sin(this.deimosAngle * 0.5) * 0.25,
      Math.sin(this.deimosAngle) * 5.45
    );
    this.deimos.rotation.y = -this.deimosAngle;

    this.orbiter.position.set(
      Math.cos(this.orbiterAngle) * 2.78,
      Math.sin(this.orbiterAngle) * 2.78,
      Math.sin(this.orbiterAngle * 0.5) * 0.85
    );
    this.orbiter.lookAt(0, 2.6, 0);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 3.72,
      kineticUnit: 'm/s² g',
      velocity: 2.14 * moonSpeed,
      velocityUnit: 'km/s',
      forceMagnitude: 6.42,
      forceUnit: '×10²³ kg',
      customMetricLabel: 'Axial Tilt',
      customMetricValue: tiltDeg,
      customMetricUnit: 'deg',
    };
  }
}

/* ============================================================================
 * 5. DNA DOUBLE HELIX MOLECULAR SOLVER
 * ==========================================================================*/
interface BasePairRow {
  group: THREE.Group;
  leftAtom: THREE.Mesh;
  rightAtom: THREE.Mesh;
  leftSugar: THREE.Mesh;
  rightSugar: THREE.Mesh;
  baseY: number;
  index: number;
}

export class DnaHelixSolver implements PhysicsSolver {
  private helixGroup: THREE.Group;
  private rows: BasePairRow[] = [];
  private leftLinks: THREE.Mesh[] = [];
  private rightLinks: THREE.Mesh[] = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    this.helixGroup = new THREE.Group();
    ctx.root.add(this.helixGroup);

    const backboneMatA = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.2,
      metalness: 0.72,
      clearcoat: 0.6,
    });
    const backboneMatB = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.72,
      clearcoat: 0.6,
    });
    const sugarMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.35,
      clearcoat: 0.5,
    });
    const hBondMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      transparent: true,
      opacity: 0.75,
    });
    const amberMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4b678,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.6,
    });
    const blueMat = new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.6,
    });
    const emeraldMat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.4,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.6,
    });
    const coralMat = new THREE.MeshPhysicalMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 0.4,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.6,
    });

    const phosphateGeo = new THREE.SphereGeometry(0.21, 20, 16);
    const sugarGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const rungGeo = new THREE.CylinderGeometry(0.068, 0.068, 1.15, 16);
    const bondDashGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.14, 10);
    const linkGeo = new THREE.CylinderGeometry(0.078, 0.078, 1.0, 14);
    const totalPairs = 22;

    for (let i = 0; i < totalPairs; i++) {
      const rowGroup = new THREE.Group();
      const y = -3.7 + i * 0.35;
      const isAT = i % 2 === 0;

      const leftBackbone = new THREE.Mesh(phosphateGeo, backboneMatA);
      leftBackbone.position.x = -1.52;
      leftBackbone.castShadow = true;
      const rightBackbone = new THREE.Mesh(phosphateGeo, backboneMatB);
      rightBackbone.position.x = 1.52;
      rightBackbone.castShadow = true;

      const leftSugar = new THREE.Mesh(sugarGeo, sugarMat);
      leftSugar.position.set(-1.22, 0.06, 0.08);
      const rightSugar = new THREE.Mesh(sugarGeo, sugarMat);
      rightSugar.position.set(1.22, -0.06, -0.08);

      const leftBase = new THREE.Mesh(rungGeo, isAT ? amberMat : blueMat);
      leftBase.rotation.z = Math.PI / 2;
      leftBase.position.x = -0.66;

      const rightBase = new THREE.Mesh(rungGeo, isAT ? coralMat : emeraldMat);
      rightBase.rotation.z = Math.PI / 2;
      rightBase.position.x = 0.66;

      // Dual/Triple Hydrogen Bonds in central helix core
      for (const zOff of isAT ? [-0.05, 0.05] : [-0.07, 0, 0.07]) {
        const hb = new THREE.Mesh(bondDashGeo, hBondMat);
        hb.rotation.z = Math.PI / 2;
        hb.position.set(0, 0, zOff);
        rowGroup.add(hb);
      }

      rowGroup.add(leftBackbone, rightBackbone, leftSugar, rightSugar, leftBase, rightBase);
      rowGroup.position.y = y;
      this.helixGroup.add(rowGroup);

      this.rows.push({
        group: rowGroup,
        leftAtom: leftBackbone,
        rightAtom: rightBackbone,
        leftSugar,
        rightSugar,
        baseY: y,
        index: i,
      });

      if (i > 0) {
        const lLink = new THREE.Mesh(linkGeo, backboneMatA);
        const rLink = new THREE.Mesh(linkGeo, backboneMatB);
        lLink.castShadow = true;
        rLink.castShadow = true;
        this.helixGroup.add(lLink, rLink);
        this.leftLinks.push(lLink);
        this.rightLinks.push(rLink);
      }
    }

    ctx.root.position.y = 3.8;
    this.reset(ctx.spec.initialParams);
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const spinSpeed = params.spinSpeed ?? 0.85;
    const twistRate = params.twistRate ?? 0.34;
    const vibration = params.thermalVibration ?? 0.12;
    const unwind = params.unwindTension ?? 0.0;

    this.elapsed += dt;
    this.helixGroup.rotation.y += dt * spinSpeed;

    for (const row of this.rows) {
      const angle = row.index * twistRate * (1 - unwind * 0.55);
      const jitter = Math.sin(this.elapsed * 5.2 + row.index * 0.9) * vibration;
      row.group.rotation.y = angle;
      row.group.position.y = row.baseY + jitter;
      const spread = 1 + unwind * 0.38;
      row.group.scale.set(spread, 1, 1);
    }

    // Dynamically connect continuous helical phosphate backbone strands between base rows
    const upVec = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.leftLinks.length; i++) {
      const rA = this.rows[i];
      const rB = this.rows[i + 1];
      const spread = 1 + unwind * 0.38;
      const xOff = 1.52 * spread;

      const aA = rA.group.rotation.y;
      const aB = rB.group.rotation.y;

      // Left strand segment
      const pL1 = new THREE.Vector3(-Math.cos(aA) * xOff, rA.group.position.y, Math.sin(aA) * xOff);
      const pL2 = new THREE.Vector3(-Math.cos(aB) * xOff, rB.group.position.y, Math.sin(aB) * xOff);
      const dirL = pL2.clone().sub(pL1);
      const lenL = dirL.length() || 0.1;
      this.leftLinks[i].position.copy(pL1).addScaledVector(dirL, 0.5);
      this.leftLinks[i].scale.set(1, lenL, 1);
      this.leftLinks[i].quaternion.setFromUnitVectors(upVec, dirL.normalize());

      // Right strand segment
      const pR1 = new THREE.Vector3(Math.cos(aA) * xOff, rA.group.position.y, -Math.sin(aA) * xOff);
      const pR2 = new THREE.Vector3(Math.cos(aB) * xOff, rB.group.position.y, -Math.sin(aB) * xOff);
      const dirR = pR2.clone().sub(pR1);
      const lenR = dirR.length() || 0.1;
      this.rightLinks[i].position.copy(pR1).addScaledVector(dirR, 0.5);
      this.rightLinks[i].scale.set(1, lenR, 1);
      this.rightLinks[i].quaternion.setFromUnitVectors(upVec, dirR.normalize());
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: 12.4 + vibration * 45,
      kineticUnit: 'kJ/mol',
      velocity: spinSpeed * 10.5,
      velocityUnit: 'bp/s',
      forceMagnitude: 15 + unwind * 55,
      forceUnit: 'pN',
      customMetricLabel: 'Helix Pitch',
      customMetricValue: 3.4 * (1 + unwind * 0.45),
      customMetricUnit: 'nm',
    };
  }
}

/* ============================================================================
 * 6. AERODYNAMIC WIND TURBINE & BETZ LIMIT SOLVER
 * ==========================================================================*/
export class WindTurbineSolver implements PhysicsSolver {
  private rotorGroup: THREE.Group;
  private blades: THREE.Mesh[] = [];
  private windParticles: THREE.InstancedMesh;
  private readonly windCount = 100;
  private wx: Float32Array;
  private wy: Float32Array;
  private wz: Float32Array;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf4f4f5,
      roughness: 0.3,
      metalness: 0.25,
    });
    const steelTex = createBrushedMetalTexture('#64748B', '#CBD5E1', ctx.maxAnisotropy);
    const metalMat = new THREE.MeshStandardMaterial({
      map: steelTex,
      roughness: 0.28,
      metalness: 0.88,
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x18181f,
      roughness: 0.78,
      metalness: 0.22,
    });

    // 1. Concrete stepped circular foundation plinth + steel flange
    const foundation = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.36, 40), baseMat);
    foundation.position.y = 0.18;
    foundation.receiveShadow = true;
    ctx.root.add(foundation);
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.24, 32), metalMat);
    baseCollar.position.y = 0.48;
    ctx.root.add(baseCollar);

    // 2. Tapered tubular steel tower with bolted section flanges
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 5.2, 32), whiteMat);
    tower.position.y = 2.95;
    tower.castShadow = true;
    ctx.root.add(tower);
    for (const fy of [1.8, 3.4, 4.9]) {
      const rAtY = 0.44 - ((fy - 0.35) / 5.2) * 0.2;
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(rAtY + 0.04, rAtY + 0.04, 0.06, 28), metalMat);
      flange.position.y = fy;
      ctx.root.add(flange);
    }

    // 3. Sculpted aerodynamic Nacelle generator housing + cooling unit + aviation beacon
    const nacelle = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.35, 12, 24), whiteMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.scale.set(0.95, 1.0, 0.88);
    nacelle.position.set(0, 5.58, -0.35);
    nacelle.castShadow = true;
    ctx.root.add(nacelle);

    const coolerBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.65), metalMat);
    coolerBox.position.set(0, 5.98, -0.72);
    ctx.root.add(coolerBox);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    beacon.position.set(0, 6.14, -0.92);
    ctx.root.add(beacon);

    // 4. Rotor hub + curved ogive spinner + 3 twisted 3D airfoil blades
    this.rotorGroup = new THREE.Group();
    this.rotorGroup.position.set(0, 5.58, 0.68);

    const spinnerPts = [
      new THREE.Vector2(0.0, 0.85),
      new THREE.Vector2(0.16, 0.62),
      new THREE.Vector2(0.31, 0.32),
      new THREE.Vector2(0.38, 0.0),
    ];
    const spinner = new THREE.Mesh(new THREE.LatheGeometry(spinnerPts, 32), metalMat);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = 0.05;
    this.rotorGroup.add(spinner);

    // Tapered & twisted airfoil blade geometry
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(0.24, 0.42);
    bladeShape.lineTo(0.15, 2.88);
    bladeShape.lineTo(0.02, 3.12);
    bladeShape.lineTo(-0.08, 2.88);
    bladeShape.lineTo(-0.1, 0.42);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.07,
      steps: 12,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    });
    // Apply smooth aerodynamic spanwise pitch twist to blade vertices
    const bPos = bladeGeo.attributes.position;
    for (let k = 0; k < bPos.count; k++) {
      const bx = bPos.getX(k);
      const by = bPos.getY(k);
      const bz = bPos.getZ(k);
      const spanFrac = THREE.MathUtils.clamp(by / 3.12, 0, 1);
      const twist = spanFrac * 0.38;
      const cosT = Math.cos(twist);
      const sinT = Math.sin(twist);
      bPos.setX(k, bx * cosT - bz * sinT);
      bPos.setZ(k, bx * sinT + bz * cosT);
    }
    bladeGeo.computeVertexNormals();

    for (let i = 0; i < 3; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI * 2) / 3;
      const bladeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 16), metalMat);
      bladeCollar.position.y = 0.2;
      holder.add(bladeCollar);

      const blade = new THREE.Mesh(bladeGeo, whiteMat);
      blade.castShadow = true;
      blade.position.y = 0.26;
      this.blades.push(blade);
      holder.add(blade);
      this.rotorGroup.add(holder);
    }
    ctx.root.add(this.rotorGroup);

    // 5. Aerodynamic wind streamline particles
    const streakGeo = new THREE.BoxGeometry(0.04, 0.04, 0.68);
    const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.windParticles = new THREE.InstancedMesh(streakGeo, streakMat, this.windCount);
    this.windParticles.frustumCulled = false;
    ctx.root.add(this.windParticles);

    this.wx = new Float32Array(this.windCount);
    this.wy = new Float32Array(this.windCount);
    this.wz = new Float32Array(this.windCount);

    this.reset(ctx.spec.initialParams);
  }

  private spawnWind(i: number, spreadZ = false): void {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 3.4;
    this.wx[i] = Math.cos(a) * r;
    this.wy[i] = 5.58 + Math.sin(a) * r;
    this.wz[i] = spreadZ ? -6.5 + Math.random() * 13 : 6.8 + Math.random() * 2.0;
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    for (let i = 0; i < this.windCount; i++) {
      this.spawnWind(i, true);
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const windSpeed = params.windSpeed ?? 11.0; // m/s
    const bladePitch = params.bladePitch ?? 12.0; // deg
    const airDensity = params.airDensity ?? 1.225; // kg/m^3

    this.elapsed += dt;
    const efficiency = Math.max(0.08, Math.cos(THREE.MathUtils.degToRad((bladePitch - 10) * 1.45)) * 0.48);
    const angularVel = windSpeed * efficiency * 0.72;
    this.rotorGroup.rotation.z -= angularVel * dt;

    for (const blade of this.blades) {
      blade.rotation.y = THREE.MathUtils.degToRad(bladePitch);
    }

    this.windParticles.visible = showTrails;
    for (let i = 0; i < this.windCount; i++) {
      const slowDown = this.wz[i] < 0.7 ? 0.65 : 1.0;
      this.wz[i] -= windSpeed * 0.55 * slowDown * dt;
      // Wake swirl behind rotor
      if (this.wz[i] < 0.6) {
        const dx = this.wx[i];
        const dy = this.wy[i] - 5.58;
        this.wx[i] += -dy * 0.25 * dt;
        this.wy[i] += dx * 0.25 * dt;
      }
      if (this.wz[i] < -6.8) {
        this.spawnWind(i, false);
      }

      if (this.wz[i] > 0.7) {
        _color.setHex(0xf4b678); // Incoming high-energy amber airflow
      } else {
        _color.setHex(0x60a5fa); // Wake blue extracted-energy airflow
      }
      this.windParticles.setColorAt(i, _color);
      _scale.set(1, 1, 0.7 + windSpeed * 0.08);
      _mat4.compose(_vA.set(this.wx[i], this.wy[i], this.wz[i]), _quat.identity(), _scale);
      this.windParticles.setMatrixAt(i, _mat4);
    }
    this.windParticles.instanceMatrix.needsUpdate = true;
    if (this.windParticles.instanceColor) this.windParticles.instanceColor.needsUpdate = true;

    // Real Betz Law aerodynamic power: P = 0.5 * rho * A * v^3 * Cp (kW for R=28m scaled)
    const sweptArea = Math.PI * 28 * 28;
    const powerKw = (0.5 * airDensity * sweptArea * Math.pow(windSpeed, 3) * efficiency) / 1000;
    const rpm = (angularVel * 60) / (Math.PI * 2);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: powerKw / 1000,
      kineticUnit: 'MW',
      velocity: windSpeed,
      velocityUnit: 'm/s',
      forceMagnitude: rpm * 3.4,
      forceUnit: 'RPM',
      customMetricLabel: 'Betz Efficiency',
      customMetricValue: efficiency * 100,
      customMetricUnit: '%',
    };
  }
}
