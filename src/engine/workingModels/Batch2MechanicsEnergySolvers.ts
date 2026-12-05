import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

// ============================================================================
// 6. Syringe Hydraulic Robotic Arm (wm_hydraulic_arm)
// ============================================================================
export class HydraulicArmSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private turntable: THREE.Group;
  private lowerBoom: THREE.Group;
  private forearm: THREE.Group;
  private clawLeft: THREE.Mesh;
  private clawRight: THREE.Mesh;
  private masterPlungers: THREE.Mesh[] = [];
  private slavePlungers: THREE.Mesh[] = [];
  private fluidParticles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'HydraulicArmWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // Base plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.24, 3.4),
      utils.createMaterial({ color: '#141923', roughness: 0.36, metalness: 0.45 })
    );
    plinth.position.set(0, 0.12, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Master syringe control console (left side)
    const consoleBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.32, 2.2),
      utils.createMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.35 })
    );
    consoleBase.position.set(-1.65, 0.4, 0);
    consoleBase.castShadow = true;
    utils.tagLayer(consoleBase, 'outer');
    wrapper.add(consoleBase);

    const glassMat = utils.createMaterial({
      color: '#bae6fd',
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.65,
      opacity: 0.42,
    });
    const fluidColors = ['#06b6d4', '#f59e0b', '#10b981'];
    const plungerMat = utils.createMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.55 });

    for (let i = 0; i < 3; i++) {
      const zPos = -0.65 + i * 0.65;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 18), glassMat);
      barrel.position.set(-1.65, 1.0, zPos);
      utils.tagLayer(barrel, 'outer');
      wrapper.add(barrel);

      const fluid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.55, 16),
        utils.createMaterial({
          color: fluidColors[i],
          emissive: fluidColors[i],
          emissiveIntensity: 0.25,
          roughness: 0.15,
          opacity: 0.78,
        })
      );
      fluid.position.set(-1.65, 0.84, zPos);
      utils.tagLayer(fluid, 'internal');
      wrapper.add(fluid);

      const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), plungerMat);
      plunger.position.set(-1.65, 1.45, zPos);
      utils.tagLayer(plunger, 'internal');
      wrapper.add(plunger);
      this.masterPlungers.push(plunger);

      // Silicone hydraulic tube connecting console to arm base
      const tube = utils.createTube(
        [
          [-1.65, 0.56, zPos],
          [-0.95, 0.32, zPos * 0.6],
          [0.05, 0.34, zPos * 0.3],
          [0.55, 0.55, zPos * 0.2],
        ],
        0.032,
        utils.createMaterial({ color: fluidColors[i], roughness: 0.25, opacity: 0.82 })
      );
      utils.tagLayer(tube, 'internal');
      wrapper.add(tube);
    }

    // Articulated arm assembly (right side)
    const woodMat = utils.createMaterial({ color: '#b45309', roughness: 0.52, metalness: 0.1 });
    const brassMat = utils.createMaterial({ texture: 'brushed_metal', color: '#f59e0b', roughness: 0.28, metalness: 0.82 });

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.28, 24), brassMat);
    pedestal.position.set(0.75, 0.38, 0);
    pedestal.castShadow = true;
    utils.tagLayer(pedestal, 'outer');
    wrapper.add(pedestal);

    this.turntable = new THREE.Group();
    this.turntable.position.set(0.75, 0.52, 0);
    wrapper.add(this.turntable);

    const turretDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 24), woodMat);
    turretDeck.position.y = 0.07;
    turretDeck.castShadow = true;
    utils.tagLayer(turretDeck, 'outer');
    this.turntable.add(turretDeck);

    // Lower boom pivot
    this.lowerBoom = new THREE.Group();
    this.lowerBoom.position.set(0, 0.22, 0);
    this.turntable.add(this.lowerBoom);

    const boomStrutL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.08), woodMat);
    boomStrutL.position.set(0, 0.65, 0.14);
    boomStrutL.castShadow = true;
    const boomStrutR = boomStrutL.clone();
    boomStrutR.position.z = -0.14;
    utils.tagLayer(boomStrutL, 'outer');
    utils.tagLayer(boomStrutR, 'outer');
    this.lowerBoom.add(boomStrutL, boomStrutR);

    // Slave syringe 1 (boom actuator)
    const slave1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 14), glassMat);
    slave1.position.set(-0.22, 0.48, 0);
    slave1.rotation.z = -0.35;
    utils.tagLayer(slave1, 'internal');
    this.lowerBoom.add(slave1);
    const slaveP1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 10), plungerMat);
    slaveP1.position.set(-0.22, 0.72, 0);
    slaveP1.rotation.z = -0.35;
    this.slavePlungers.push(slaveP1);
    this.lowerBoom.add(slaveP1);

    // Forearm pivot
    this.forearm = new THREE.Group();
    this.forearm.position.set(0, 1.28, 0);
    this.lowerBoom.add(this.forearm);

    const forearmBeam = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 0.22), woodMat);
    forearmBeam.position.set(0.58, 0, 0);
    forearmBeam.castShadow = true;
    utils.tagLayer(forearmBeam, 'outer');
    this.forearm.add(forearmBeam);

    // Slave syringe 2 (forearm)
    const slave2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.58, 14), glassMat);
    slave2.position.set(0.22, 0.18, 0);
    slave2.rotation.z = Math.PI / 2;
    utils.tagLayer(slave2, 'internal');
    this.forearm.add(slave2);
    const slaveP2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), plungerMat);
    slaveP2.position.set(0.45, 0.18, 0);
    slaveP2.rotation.z = Math.PI / 2;
    this.slavePlungers.push(slaveP2);
    this.forearm.add(slaveP2);

    // Gripper jaws
    const clawMat = utils.createMaterial({ color: '#38bdf8', roughness: 0.3, metalness: 0.65 });
    this.clawLeft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.08), clawMat);
    this.clawLeft.position.set(1.28, 0, 0.12);
    this.clawRight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.08), clawMat);
    this.clawRight.position.set(1.28, 0, -0.12);
    utils.tagLayer(this.clawLeft, 'outer');
    utils.tagLayer(this.clawRight, 'outer');
    this.forearm.add(this.clawLeft, this.clawRight);

    // Target payload cube
    const payload = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      utils.createMaterial({ color: '#ec4899', roughness: 0.28, metalness: 0.25 })
    );
    payload.position.set(1.85, 0.38, 0.55);
    payload.castShadow = true;
    utils.tagLayer(payload, 'outer');
    wrapper.add(payload);

    // Fluid pressure particle flow
    this.fluidParticles = utils.createParticleFlow(48, {
      origin: [-1.5, 0.45, 0],
      direction: [1.2, 0.12, 0],
      spread: 0.25,
      speed: 1.6,
      size: 0.04,
      colorStart: '#06b6d4',
      colorEnd: '#10b981',
      linkedParam: 'hydraulicPressure',
    });
    utils.tagLayer(this.fluidParticles, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const baseSweep = THREE.MathUtils.clamp(params.baseRotation ?? 35, -80, 80);
    const boomLift = THREE.MathUtils.clamp(params.boomAngle ?? 28, 5, 65);
    const clawGrip = THREE.MathUtils.clamp(params.clawGrip ?? 55, 10, 100);
    const pressureKpa = THREE.MathUtils.clamp(params.hydraulicPressure ?? 140, 60, 260);

    const osc = Math.sin(this.elapsed * 0.9);
    const yawRad = THREE.MathUtils.degToRad(baseSweep + osc * 18);
    const boomRad = THREE.MathUtils.degToRad(boomLift - 25 + Math.sin(this.elapsed * 1.15) * 10);
    const forearmRad = THREE.MathUtils.degToRad(-25 - Math.cos(this.elapsed * 1.15) * 14);
    const gripOpen = THREE.MathUtils.mapLinear(clawGrip, 10, 100, 0.22, 0.05);

    this.turntable.rotation.y = yawRad;
    this.lowerBoom.rotation.z = -boomRad;
    this.forearm.rotation.z = forearmRad;
    this.clawLeft.position.z = gripOpen;
    this.clawRight.position.z = -gripOpen;

    // Master & slave syringe plungers
    const strokes = [
      (yawRad / 1.4) * 0.18,
      (boomRad / 1.1) * 0.18,
      ((100 - clawGrip) / 100) * 0.22,
    ];
    for (let i = 0; i < 3; i++) {
      this.masterPlungers[i].position.y = 1.42 + strokes[i];
    }
    this.slavePlungers[0].position.y = 0.72 - strokes[1] * 0.5;
    this.slavePlungers[1].position.x = 0.45 - strokes[2] * 0.4;

    this.fluidParticles.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    const outputForceN = (pressureKpa * 1000) * 0.000314 * 1.8; // Pascal's Law mechanical advantage
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.45 * Math.abs(osc) + 0.12).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((1.2 + Math.sin(boomRad) * 0.65).toFixed(2)),
      totalEnergy: Number((1.77 + Math.sin(boomRad) * 0.65).toFixed(2)),
      velocity: Number((Math.abs(Math.cos(this.elapsed * 0.9)) * 0.42).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number(outputForceN.toFixed(1)),
      forceUnit: 'N',
      customMetricLabel: 'Pascal Pressure',
      customMetricValue: Number(pressureKpa.toFixed(0)),
      customMetricUnit: 'kPa',
    };
  }
}

// ============================================================================
// 7. LDR Dual-Axis Solar Tracker (wm_solar_tracker)
// ============================================================================
export class SolarTrackerSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private yawTurret: THREE.Group;
  private tiltFrame: THREE.Group;
  private sunOrb: THREE.Mesh;
  private sunGlow: THREE.Mesh;
  private lightBeam: THREE.Mesh;
  private photonParticles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'SolarTrackerWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // Base plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.22, 3.2),
      utils.createMaterial({ color: '#111827', roughness: 0.38, metalness: 0.42 })
    );
    plinth.position.set(0, 0.11, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Arduino controller board on base
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.08, 0.58),
      utils.createMaterial({ color: '#0369a1', roughness: 0.35, metalness: 0.3 })
    );
    pcb.position.set(-1.35, 0.26, 0.85);
    utils.tagLayer(pcb, 'internal');
    wrapper.add(pcb);

    // Azimuth yaw servo tower
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.72, 20),
      utils.createMaterial({ texture: 'brushed_metal', color: '#475569', roughness: 0.3, metalness: 0.75 })
    );
    tower.position.set(0, 0.58, 0);
    tower.castShadow = true;
    utils.tagLayer(tower, 'outer');
    wrapper.add(tower);

    this.yawTurret = new THREE.Group();
    this.yawTurret.position.set(0, 0.96, 0);
    wrapper.add(this.yawTurret);

    const uBracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.12, 0.32),
      utils.createMaterial({ color: '#334155', roughness: 0.35, metalness: 0.7 })
    );
    uBracket.position.y = 0.06;
    utils.tagLayer(uBracket, 'outer');
    this.yawTurret.add(uBracket);

    // Pitch tilt frame holding solar panel & 4 LDR sensors
    this.tiltFrame = new THREE.Group();
    this.tiltFrame.position.set(0, 0.32, 0);
    this.yawTurret.add(this.tiltFrame);

    const panelBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.08, 1.35),
      utils.createMaterial({ color: '#cbd5e1', roughness: 0.32, metalness: 0.75 })
    );
    panelBack.castShadow = true;
    utils.tagLayer(panelBack, 'outer');
    this.tiltFrame.add(panelBack);

    const pvCells = new THREE.Mesh(
      new THREE.BoxGeometry(1.82, 0.03, 1.22),
      utils.createMaterial({
        color: '#1e3a8a',
        emissive: '#0284c7',
        emissiveIntensity: 0.18,
        roughness: 0.12,
        metalness: 0.65,
        clearcoat: 0.9,
      })
    );
    pvCells.position.y = 0.05;
    utils.tagLayer(pvCells, 'outer');
    this.tiltFrame.add(pvCells);

    // 4 Quadrant LDR sensors with shading hoods
    const ldrMat = utils.createMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.45, roughness: 0.25 });
    const hoodMat = utils.createMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.3 });
    const corners: [number, number][] = [[-0.82, -0.52], [0.82, -0.52], [-0.82, 0.52], [0.82, 0.52]];
    for (const [cx, cz] of corners) {
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12, 1, true), hoodMat);
      hood.position.set(cx, 0.12, cz);
      const ldr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), ldrMat);
      ldr.position.set(cx, 0.07, cz);
      utils.tagLayer(hood, 'internal');
      utils.tagLayer(ldr, 'internal');
      this.tiltFrame.add(hood, ldr);
    }

    // Artificial Sun Orb + light cone
    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 20),
      utils.createMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.4,
        roughness: 0.1,
      })
    );
    utils.tagLayer(this.sunOrb, 'field');
    wrapper.add(this.sunOrb);

    this.sunGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 20, 16),
      utils.createMaterial({
        color: '#fde047',
        emissive: '#f59e0b',
        emissiveIntensity: 0.55,
        opacity: 0.24,
      })
    );
    utils.tagLayer(this.sunGlow, 'field');
    wrapper.add(this.sunGlow);

    this.lightBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 2.2, 24, 1, true),
      utils.createMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.22,
        opacity: 0.14,
        doubleSided: true,
      })
    );
    utils.tagLayer(this.lightBeam, 'field');
    wrapper.add(this.lightBeam);

    this.photonParticles = utils.createParticleFlow(55, {
      origin: [0, 3.0, 0],
      direction: [0, -1.5, 0],
      spread: 0.7,
      speed: 2.2,
      size: 0.045,
      colorStart: '#fef08a',
      colorEnd: '#38bdf8',
      linkedParam: 'irradiance',
    });
    utils.tagLayer(this.photonParticles, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, showVectors: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const sunOrbitSpeed = THREE.MathUtils.clamp(params.sunSpeed ?? 1.0, 0.2, 2.5);
    const sunElevDeg = THREE.MathUtils.clamp(params.sunElevation ?? 55, 20, 82);
    const irradiance = THREE.MathUtils.clamp(params.irradiance ?? 850, 200, 1200);
    const trackingGain = THREE.MathUtils.clamp(params.trackingGain ?? 1.0, 0.2, 1.5);

    const az = this.elapsed * 0.55 * sunOrbitSpeed;
    const elevRad = THREE.MathUtils.degToRad(sunElevDeg);
    const r = 2.6;
    const sx = Math.cos(az) * Math.cos(elevRad) * r;
    const sy = 1.2 + Math.sin(elevRad) * r;
    const sz = Math.sin(az) * Math.cos(elevRad) * r;

    this.sunOrb.position.set(sx, sy, sz);
    this.sunGlow.position.set(sx, sy, sz);
    this.lightBeam.position.set(sx * 0.5, 1.15 + (sy - 1.15) * 0.5, sz * 0.5);
    this.lightBeam.lookAt(0, 1.28, 0);
    this.lightBeam.rotateX(-Math.PI / 2);
    this.lightBeam.visible = showVectors;

    // Panel tracks sun smoothly based on trackingGain
    const targetYaw = Math.atan2(sx, sz);
    const targetTilt = Math.PI / 2 - elevRad;
    this.yawTurret.rotation.y = THREE.MathUtils.lerp(this.yawTurret.rotation.y, targetYaw, Math.min(1, dt * 3.5 * trackingGain + 0.08));
    this.tiltFrame.rotation.x = THREE.MathUtils.lerp(this.tiltFrame.rotation.x, targetTilt, Math.min(1, dt * 3.5 * trackingGain + 0.08));

    this.photonParticles.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    const alignmentError = Math.abs(this.yawTurret.rotation.y - targetYaw) + Math.abs(this.tiltFrame.rotation.x - targetTilt);
    const cosTheta = Math.max(0.25, Math.cos(alignmentError));
    const powerW = (irradiance / 1000) * 18.5 * cosTheta;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((powerW * 0.15).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((irradiance * 0.005).toFixed(2)),
      totalEnergy: Number((powerW * 0.15 + irradiance * 0.005).toFixed(2)),
      velocity: Number((sunOrbitSpeed * 0.6).toFixed(2)),
      velocityUnit: 'rad/s',
      forceMagnitude: Number((cosTheta * 100).toFixed(1)),
      forceUnit: '%',
      customMetricLabel: 'Solar Output',
      customMetricValue: Number(powerW.toFixed(1)),
      customMetricUnit: 'W',
    };
  }
}

// ============================================================================
// 8. Maglev Electromagnetic Levitation Track (wm_maglev_track)
// ============================================================================
export class MaglevTrackSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private pod: THREE.Group;
  private fieldRings: THREE.Mesh[] = [];
  private coils: THREE.Mesh[] = [];
  private fluxParticles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'MaglevTrackWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // Track plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.24, 2.2),
      utils.createMaterial({ color: '#0f172a', roughness: 0.38, metalness: 0.45 })
    );
    plinth.position.set(0, 0.12, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Guideway rails (Halbach permanent magnets)
    const railMat = utils.createMaterial({ texture: 'brushed_metal', color: '#94a3b8', roughness: 0.24, metalness: 0.85 });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 0.24), railMat);
    railL.position.set(0, 0.33, 0.56);
    const railR = railL.clone();
    railR.position.z = -0.56;
    utils.tagLayer(railL, 'outer');
    utils.tagLayer(railR, 'outer');
    wrapper.add(railL, railR);

    // Copper stator coils along center channel
    const copperMat = utils.createMaterial({ color: '#d97706', emissive: '#b45309', emissiveIntensity: 0.15, roughness: 0.25, metalness: 0.88 });
    for (let i = 0; i < 9; i++) {
      const x = -2.2 + i * 0.55;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 10, 20), copperMat.clone());
      coil.position.set(x, 0.32, 0);
      coil.rotation.x = Math.PI / 2;
      utils.tagLayer(coil, 'internal');
      wrapper.add(coil);
      this.coils.push(coil);
    }

    // Levitating Maglev Pod
    this.pod = new THREE.Group();
    this.pod.position.set(0, 0.72, 0);
    wrapper.add(this.pod);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.32, 0.78),
      utils.createMaterial({ color: '#f8fafc', roughness: 0.18, metalness: 0.2, clearcoat: 0.9 })
    );
    chassis.castShadow = true;
    utils.tagLayer(chassis, 'outer');
    this.pod.add(chassis);

    const noseCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.39, 0.55, 16),
      utils.createMaterial({ color: '#0ea5e9', roughness: 0.2, metalness: 0.45 })
    );
    noseCone.rotation.z = -Math.PI / 2;
    noseCone.position.set(0.95, 0, 0);
    utils.tagLayer(noseCone, 'outer');
    this.pod.add(noseCone);

    const tailCone = noseCone.clone();
    tailCone.rotation.z = Math.PI / 2;
    tailCone.position.set(-0.95, 0, 0);
    utils.tagLayer(tailCone, 'outer');
    this.pod.add(tailCone);

    // Levitation magnetic field rings under pod
    const ringMat = utils.createMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 0.85,
      opacity: 0.55,
    });
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 10, 24), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.4 + i * 0.4, -0.22, 0);
      utils.tagLayer(ring, 'field');
      this.pod.add(ring);
      this.fieldRings.push(ring);
    }

    this.fluxParticles = utils.createParticleFlow(54, {
      origin: [-2.2, 0.45, 0],
      direction: [2.2, 0.2, 0],
      spread: 0.45,
      speed: 2.5,
      size: 0.04,
      colorStart: '#22d3ee',
      colorEnd: '#a855f7',
      linkedParam: 'coilCurrent',
    });
    utils.tagLayer(this.fluxParticles, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, showVectors: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const currentA = THREE.MathUtils.clamp(params.coilCurrent ?? 4.5, 1.0, 9.0);
    const podMassG = THREE.MathUtils.clamp(params.podMass ?? 180, 80, 350);
    const freqHz = THREE.MathUtils.clamp(params.propulsionFreq ?? 1.2, 0.4, 2.5);

    const airGapMm = THREE.MathUtils.clamp((currentA * 5.2) / (podMassG / 150), 3, 24);
    const hoverY = 0.56 + airGapMm * 0.012 + Math.sin(this.elapsed * 4.5) * 0.015;
    const xPos = Math.sin(this.elapsed * freqHz * 1.4) * 1.55;
    const vx = Math.cos(this.elapsed * freqHz * 1.4) * 1.55 * freqHz * 1.4;

    this.pod.position.set(xPos, hoverY, 0);
    this.pod.rotation.z = vx * 0.025;

    for (let i = 0; i < this.coils.length; i++) {
      const dist = Math.abs(this.coils[i].position.x - xPos);
      const mat = this.coils[i].material as THREE.MeshPhysicalMaterial;
      const active = Math.max(0, 1 - dist / 0.9);
      mat.emissive.setHex(active > 0.2 ? 0x22d3ee : 0xb45309);
      mat.emissiveIntensity = 0.15 + active * 0.9;
    }

    for (const r of this.fieldRings) {
      r.visible = showVectors;
      r.scale.setScalar(0.85 + 0.25 * (currentA / 9));
    }

    this.fluxParticles.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    const massKg = podMassG / 1000;
    const ke = 0.5 * massKg * vx * vx;
    const pe = massKg * 9.81 * (airGapMm / 1000);
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number(ke.toFixed(3)),
      kineticUnit: 'J',
      potentialEnergy: Number(pe.toFixed(3)),
      totalEnergy: Number((ke + pe).toFixed(3)),
      velocity: Number(Math.abs(vx).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((massKg * 9.81).toFixed(2)),
      forceUnit: 'N',
      customMetricLabel: 'Levitation Gap',
      customMetricValue: Number(airGapMm.toFixed(1)),
      customMetricUnit: 'mm',
    };
  }
}

// ============================================================================
// 9. Vertical-Axis Wind & Micro-Hydro Hybrid Generator (wm_wind_hydro)
// ============================================================================
export class WindHydroSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private windRotor: THREE.Group;
  private hydroWheel: THREE.Group;
  private dynamoRotor: THREE.Mesh;
  private lampMat: THREE.MeshPhysicalMaterial;
  private waterFlow: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'WindHydroWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.24, 3.2),
      utils.createMaterial({ color: '#111827', roughness: 0.38, metalness: 0.45 })
    );
    plinth.position.set(0, 0.12, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Clear water trough for micro-hydro wheel
    const trough = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.55, 1.3),
      utils.createMaterial({
        color: '#0ea5e9',
        roughness: 0.1,
        transmission: 0.55,
        opacity: 0.42,
      })
    );
    trough.position.set(-0.95, 0.52, 0);
    utils.tagLayer(trough, 'outer');
    wrapper.add(trough);

    // Hydro Pelton wheel
    this.hydroWheel = new THREE.Group();
    this.hydroWheel.position.set(-0.95, 0.95, 0);
    wrapper.add(this.hydroWheel);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.5, 18),
      utils.createMaterial({ texture: 'brushed_metal', color: '#cbd5e1', roughness: 0.25, metalness: 0.85 })
    );
    hub.rotation.x = Math.PI / 2;
    this.hydroWheel.add(hub);

    const paddleMat = utils.createMaterial({ color: '#38bdf8', roughness: 0.3, metalness: 0.4 });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.38), paddleMat);
      blade.position.set(Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0);
      blade.rotation.z = angle;
      utils.tagLayer(blade, 'outer');
      this.hydroWheel.add(blade);
    }

    // Vertical-axis wind turbine tower (center-right)
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 2.2, 16),
      utils.createMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.75 })
    );
    mast.position.set(0.35, 1.34, 0);
    utils.tagLayer(mast, 'outer');
    wrapper.add(mast);

    this.windRotor = new THREE.Group();
    this.windRotor.position.set(0.35, 2.25, 0);
    wrapper.add(this.windRotor);

    const vaneMat = utils.createMaterial({ color: '#f8fafc', roughness: 0.24, metalness: 0.35 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const scoop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.88, 16, 1, true, 0, Math.PI), vaneMat);
      scoop.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32);
      scoop.rotation.y = -a;
      utils.tagLayer(scoop, 'outer');
      this.windRotor.add(scoop);
    }

    // Copper Dynamo Generator
    this.dynamoRotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.42, 20),
      utils.createMaterial({ color: '#d97706', roughness: 0.25, metalness: 0.88 })
    );
    this.dynamoRotor.rotation.x = Math.PI / 2;
    this.dynamoRotor.position.set(0.35, 0.55, 0.45);
    utils.tagLayer(this.dynamoRotor, 'internal');
    wrapper.add(this.dynamoRotor);

    // Output Streetlamp LED
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 1.75, 12),
      utils.createMaterial({ color: '#334155', roughness: 0.4, metalness: 0.7 })
    );
    pole.position.set(1.75, 1.1, -0.35);
    utils.tagLayer(pole, 'outer');
    wrapper.add(pole);

    this.lampMat = utils.createMaterial({
      color: '#fef08a',
      emissive: '#fbbf24',
      emissiveIntensity: 0.5,
      roughness: 0.15,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), this.lampMat);
    bulb.position.set(1.75, 2.02, -0.35);
    utils.tagLayer(bulb, 'field');
    wrapper.add(bulb);

    this.waterFlow = utils.createParticleFlow(60, {
      origin: [-1.9, 1.45, 0],
      direction: [1.1, -0.85, 0],
      spread: 0.28,
      speed: 2.3,
      size: 0.045,
      colorStart: '#38bdf8',
      colorEnd: '#0ea5e9',
      linkedParam: 'waterFlowRate',
    });
    utils.tagLayer(this.waterFlow, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const windSpeed = THREE.MathUtils.clamp(params.windSpeed ?? 6.5, 0, 15);
    const waterFlow = THREE.MathUtils.clamp(params.waterFlowRate ?? 4.0, 0, 10);
    const efficiency = THREE.MathUtils.clamp(params.generatorEff ?? 0.78, 0.4, 0.95);

    this.windRotor.rotation.y += dt * windSpeed * 1.1;
    this.hydroWheel.rotation.z -= dt * waterFlow * 1.4;
    const combinedOmega = windSpeed * 0.8 + waterFlow * 1.1;
    this.dynamoRotor.rotation.y += dt * combinedOmega;

    const windPowerW = 0.5 * 1.225 * 0.45 * Math.pow(windSpeed, 3) * 0.25 * efficiency;
    const hydroPowerW = 9.81 * waterFlow * 0.35 * efficiency;
    const totalPowerW = windPowerW + hydroPowerW;

    this.lampMat.emissiveIntensity = THREE.MathUtils.clamp(totalPowerW / 18, 0.08, 1.4);
    this.waterFlow.visible = showTrails && waterFlow > 0.2;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((totalPowerW * 0.35).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((waterFlow * 1.8).toFixed(2)),
      totalEnergy: Number((totalPowerW * 0.35 + waterFlow * 1.8).toFixed(2)),
      velocity: Number(windSpeed.toFixed(1)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((windSpeed * 2.1 + waterFlow * 3.4).toFixed(1)),
      forceUnit: 'N',
      customMetricLabel: 'Hybrid Output',
      customMetricValue: Number(totalPowerW.toFixed(1)),
      customMetricUnit: 'W',
    };
  }
}

// ============================================================================
// 10. Pendulum Earthquake Seismograph & Alarm (wm_seismograph)
// ============================================================================
export class SeismographSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private shakePlatform: THREE.Group;
  private pendulumArm: THREE.Group;
  private drum: THREE.Mesh;
  private alarmLedMat: THREE.MeshPhysicalMaterial;
  private seismicWaves: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'SeismographWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // Fixed outer plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.2, 3.2),
      utils.createMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.42 })
    );
    plinth.position.set(0, 0.1, 0);
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Shaking ground table
    this.shakePlatform = new THREE.Group();
    this.shakePlatform.position.set(0, 0.24, 0);
    wrapper.add(this.shakePlatform);

    const table = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.14, 2.6),
      utils.createMaterial({ color: '#1e293b', roughness: 0.36, metalness: 0.5 })
    );
    table.position.y = 0.07;
    table.castShadow = true;
    utils.tagLayer(table, 'outer');
    this.shakePlatform.add(table);

    // Support A-frame
    const frameMat = utils.createMaterial({ texture: 'brushed_metal', color: '#94a3b8', roughness: 0.28, metalness: 0.8 });
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 0.16), frameMat);
    upright.position.set(-1.35, 1.0, 0);
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.14), frameMat);
    crossBeam.position.set(-0.85, 1.88, 0);
    utils.tagLayer(upright, 'outer');
    utils.tagLayer(crossBeam, 'outer');
    this.shakePlatform.add(upright, crossBeam);

    // Suspended inertial pendulum + stylus
    this.pendulumArm = new THREE.Group();
    this.pendulumArm.position.set(-0.35, 1.82, 0);
    this.shakePlatform.add(this.pendulumArm);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 10), frameMat);
    rod.position.set(0, -0.62, 0);
    const brassBob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.34, 24),
      utils.createMaterial({ color: '#f59e0b', roughness: 0.22, metalness: 0.88 })
    );
    brassBob.position.set(0, -1.18, 0);
    const stylus = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.04), frameMat);
    stylus.position.set(0.58, -1.18, 0);
    utils.tagLayer(rod, 'internal');
    utils.tagLayer(brassBob, 'internal');
    utils.tagLayer(stylus, 'internal');
    this.pendulumArm.add(rod, brassBob, stylus);

    // Rotating recording paper drum
    this.drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.25, 28),
      utils.createMaterial({ color: '#f8fafc', roughness: 0.65, metalness: 0.05 })
    );
    this.drum.position.set(0.95, 0.64, 0);
    this.drum.rotation.x = Math.PI / 2;
    this.drum.castShadow = true;
    utils.tagLayer(this.drum, 'outer');
    this.shakePlatform.add(this.drum);

    // Piezo Alarm Strobe Beacon
    this.alarmLedMat = utils.createMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 0.15,
      roughness: 0.15,
    });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), this.alarmLedMat);
    beacon.position.set(-1.35, 2.02, 0);
    utils.tagLayer(beacon, 'field');
    this.shakePlatform.add(beacon);

    this.seismicWaves = utils.createParticleFlow(50, {
      origin: [0, 0.28, 0],
      direction: [1.5, 0.1, 0],
      spread: 1.4,
      speed: 2.0,
      size: 0.045,
      colorStart: '#ef4444',
      colorEnd: '#f59e0b',
      linkedParam: 'quakeMagnitude',
    });
    utils.tagLayer(this.seismicWaves, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const magnitude = THREE.MathUtils.clamp(params.quakeMagnitude ?? 4.8, 1.5, 8.5);
    const freqHz = THREE.MathUtils.clamp(params.waveFreq ?? 3.5, 1.0, 8.0);
    const damping = THREE.MathUtils.clamp(params.damping ?? 0.25, 0.05, 0.8);

    const amp = THREE.MathUtils.mapLinear(magnitude, 1.5, 8.5, 0.02, 0.18);
    const groundZ = Math.sin(this.elapsed * Math.PI * 2 * freqHz) * amp;
    this.shakePlatform.position.z = groundZ;

    // Heavy pendulum lags behind ground motion by inertia
    this.pendulumArm.rotation.x = -groundZ * (2.2 - damping);
    this.drum.rotation.y += dt * 0.8;

    const alarmActive = magnitude >= 4.5;
    this.alarmLedMat.emissiveIntensity = alarmActive ? 0.35 + 0.85 * Math.abs(Math.sin(this.elapsed * 10)) : 0.08;

    this.seismicWaves.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    const peakG = (amp * Math.pow(Math.PI * 2 * freqHz, 2)) / 9.81;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.5 * 2.4 * Math.pow(amp * freqHz, 2)).toFixed(3)),
      kineticUnit: 'J',
      potentialEnergy: Number((magnitude * 0.45).toFixed(2)),
      totalEnergy: Number((magnitude * 0.45 + 0.5 * 2.4 * Math.pow(amp * freqHz, 2)).toFixed(2)),
      velocity: Number((amp * Math.PI * 2 * freqHz).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((peakG * 9.81).toFixed(2)),
      forceUnit: 'm/s²',
      customMetricLabel: 'Richter Scale',
      customMetricValue: Number(magnitude.toFixed(1)),
      customMetricUnit: 'Mw',
    };
  }
}
