import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

// ============================================================================
// 11. IR Line-Follower Robot (wm_line_follower)
// ============================================================================
export class LineFollowerSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private robot: THREE.Group;
  private wheels: THREE.Mesh[] = [];
  private irLeds: THREE.Mesh[] = [];
  private irRays: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'LineFollowerWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // Track mat plinth
    const matBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.14, 3.8),
      utils.createMaterial({ color: '#e2e8f0', roughness: 0.65, metalness: 0.05 })
    );
    matBase.position.set(0, 0.07, 0);
    matBase.receiveShadow = true;
    utils.tagLayer(matBase, 'outer');
    wrapper.add(matBase);

    // Black elliptical tape track on white mat
    const trackShape = new THREE.TorusGeometry(1.45, 0.09, 6, 48);
    const trackTape = new THREE.Mesh(
      trackShape,
      utils.createMaterial({ color: '#09090b', roughness: 0.85, metalness: 0.02 })
    );
    trackTape.rotation.x = Math.PI / 2;
    trackTape.scale.set(1.35, 0.9, 0.12);
    trackTape.position.y = 0.145;
    utils.tagLayer(trackTape, 'outer');
    wrapper.add(trackTape);

    // 2WD Robot Chassis
    this.robot = new THREE.Group();
    this.robot.position.set(1.95, 0.28, 0);
    wrapper.add(this.robot);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.06, 0.62),
      utils.createMaterial({ color: '#0ea5e9', roughness: 0.25, metalness: 0.25, opacity: 0.85 })
    );
    deck.castShadow = true;
    utils.tagLayer(deck, 'outer');
    this.robot.add(deck);

    // Arduino + L298N
    const uno = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.06, 0.34),
      utils.createMaterial({ color: '#0369a1', roughness: 0.32, metalness: 0.35 })
    );
    uno.position.set(-0.1, 0.08, 0);
    const l298 = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.28),
      utils.createMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.3 })
    );
    l298.position.set(0.22, 0.1, 0);
    utils.tagLayer(uno, 'internal');
    utils.tagLayer(l298, 'internal');
    this.robot.add(uno, l298);

    // Wheels
    const wheelMat = utils.createMaterial({ color: '#18181b', roughness: 0.72, metalness: 0.15 });
    for (const zSign of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(-0.15, -0.02, zSign * 0.36);
      wheel.castShadow = true;
      utils.tagLayer(wheel, 'outer');
      this.robot.add(wheel);
      this.wheels.push(wheel);
    }

    // 3 Front IR Sensors
    for (let i = -1; i <= 1; i++) {
      const ir = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 10, 10),
        utils.createMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.8 })
      );
      ir.position.set(0.45, -0.08, i * 0.12);
      utils.tagLayer(ir, 'field');
      this.robot.add(ir);
      this.irLeds.push(ir);
    }

    this.irRays = utils.createParticleFlow(40, {
      origin: [1.95, 0.24, 0],
      direction: [0, -0.5, 0],
      spread: 0.2,
      speed: 1.5,
      size: 0.035,
      colorStart: '#ef4444',
      colorEnd: '#22c55e',
      linkedParam: 'motorSpeed',
    });
    utils.tagLayer(this.irRays, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const speedPwm = THREE.MathUtils.clamp(params.motorSpeed ?? 160, 60, 255);
    const kp = THREE.MathUtils.clamp(params.pidGain ?? 1.2, 0.3, 2.5);

    const omega = (speedPwm / 255) * 1.15;
    const theta = this.elapsed * omega;
    const rx = 1.96;
    const rz = 1.3;
    const x = Math.cos(theta) * rx;
    const z = Math.sin(theta) * rz;
    const dx = -Math.sin(theta) * rx;
    const dz = Math.cos(theta) * rz;

    const jitter = Math.sin(this.elapsed * 7.5) * (0.04 / kp);
    this.robot.position.set(x, 0.31, z + jitter);
    this.robot.rotation.y = Math.atan2(-dz, dx);

    for (const w of this.wheels) w.rotation.z -= dt * omega * 6.5;

    this.irRays.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    const linearVel = Math.hypot(dx, dz) * omega * 0.28;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.5 * 0.65 * linearVel * linearVel).toFixed(3)),
      kineticUnit: 'J',
      potentialEnergy: 0,
      totalEnergy: Number((0.5 * 0.65 * linearVel * linearVel).toFixed(3)),
      velocity: Number(linearVel.toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number(((speedPwm / 255) * 4.2).toFixed(2)),
      forceUnit: 'N',
      customMetricLabel: 'IR Track Error',
      customMetricValue: Number(Math.abs(jitter * 100).toFixed(1)),
      customMetricUnit: 'mm',
    };
  }
}

// ============================================================================
// 12. 4-Stage Activated Carbon & UV Water Purifier (wm_water_purifier)
// ============================================================================
export class WaterPurifierSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private uvTubeMat: THREE.MeshPhysicalMaterial;
  private cleanWaterMat: THREE.MeshPhysicalMaterial;
  private dropletParticles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'WaterPurifierWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.22, 3.0),
      utils.createMaterial({ color: '#0f172a', roughness: 0.38, metalness: 0.45 })
    );
    plinth.position.set(0, 0.11, 0);
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    const glassMat = utils.createMaterial({
      color: '#e0f2fe',
      roughness: 0.08,
      transmission: 0.68,
      opacity: 0.38,
    });

    // 4-Stage Filter Column (left-center)
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.35, 24), glassMat);
    column.position.set(-0.95, 1.4, 0);
    utils.tagLayer(column, 'outer');
    wrapper.add(column);

    const layers: { color: string; y: number; h: number }[] = [
      { color: '#78716c', y: 2.15, h: 0.42 }, // Coarse gravel
      { color: '#fde68a', y: 1.65, h: 0.46 }, // Fine silica sand
      { color: '#18181b', y: 1.12, h: 0.48 }, // Activated carbon
      { color: '#f8fafc', y: 0.65, h: 0.32 }, // Micro-fiber cotton
    ];
    for (const l of layers) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.51, 0.51, l.h, 22),
        utils.createMaterial({ color: l.color, roughness: 0.85, metalness: 0.05 })
      );
      disc.position.set(-0.95, l.y, 0);
      utils.tagLayer(disc, 'internal');
      wrapper.add(disc);
    }

    // UV-C Quartz Sterilization Chamber (right)
    const uvShell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.45, 20), glassMat);
    uvShell.position.set(0.55, 1.15, 0);
    utils.tagLayer(uvShell, 'outer');
    wrapper.add(uvShell);

    this.uvTubeMat = utils.createMaterial({
      color: '#c4b5fd',
      emissive: '#8b5cf6',
      emissiveIntensity: 0.95,
      roughness: 0.12,
    });
    const uvLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.25, 14), this.uvTubeMat);
    uvLamp.position.set(0.55, 1.15, 0);
    utils.tagLayer(uvLamp, 'field');
    wrapper.add(uvLamp);

    // Clean Output Beaker
    const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.88, 22), glassMat);
    beaker.position.set(1.65, 0.66, 0);
    utils.tagLayer(beaker, 'outer');
    wrapper.add(beaker);

    this.cleanWaterMat = utils.createMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      opacity: 0.72,
      roughness: 0.1,
    });
    const cleanWater = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.56, 20), this.cleanWaterMat);
    cleanWater.position.set(1.65, 0.52, 0);
    utils.tagLayer(cleanWater, 'internal');
    wrapper.add(cleanWater);

    // Connecting pipes
    const pipe1 = utils.createTube([[-0.95, 0.35, 0], [-0.2, 0.35, 0], [0.55, 0.45, 0]], 0.04, utils.createMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.6 }));
    const pipe2 = utils.createTube([[0.55, 1.85, 0], [1.15, 1.85, 0], [1.65, 1.2, 0]], 0.04, utils.createMaterial({ color: '#38bdf8', roughness: 0.2, opacity: 0.8 }));
    utils.tagLayer(pipe1, 'internal');
    utils.tagLayer(pipe2, 'internal');
    wrapper.add(pipe1, pipe2);

    this.dropletParticles = utils.createParticleFlow(56, {
      origin: [-0.95, 2.55, 0],
      direction: [0, -1.5, 0],
      spread: 0.35,
      speed: 1.5,
      size: 0.042,
      colorStart: '#a16207',
      colorEnd: '#38bdf8',
      linkedParam: 'flowRate',
    });
    utils.tagLayer(this.dropletParticles, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const flowMl = THREE.MathUtils.clamp(params.flowRate ?? 45, 10, 100);
    const uvPower = THREE.MathUtils.clamp(params.uvIntensity ?? 85, 0, 100);
    const turbidityIn = THREE.MathUtils.clamp(params.inputTurbidity ?? 65, 15, 120);

    this.uvTubeMat.emissiveIntensity = (uvPower / 100) * (1.1 + 0.25 * Math.sin(this.elapsed * 5));
    const purityPct = THREE.MathUtils.clamp(78 + (uvPower * 0.16) - (flowMl * 0.08) + (120 - turbidityIn) * 0.08, 60, 99.8);

    this.dropletParticles.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((flowMl * 0.015).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((1.45).toFixed(2)),
      totalEnergy: Number((1.45 + flowMl * 0.015).toFixed(2)),
      velocity: Number((flowMl * 0.012).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((uvPower * 0.12).toFixed(1)),
      forceUnit: 'W',
      customMetricLabel: 'Water Purity',
      customMetricValue: Number(purityPct.toFixed(1)),
      customMetricUnit: '%',
    };
  }
}

// ============================================================================
// 13. Automated Soil Moisture Smart Irrigation (wm_smart_irrigation)
// ============================================================================
export class SmartIrrigationSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private moistureLedMat: THREE.MeshPhysicalMaterial;
  private pumpImpeller: THREE.Mesh;
  private waterSpray: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'SmartIrrigationWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.22, 3.0),
      utils.createMaterial({ color: '#111827', roughness: 0.38, metalness: 0.42 })
    );
    plinth.position.set(0, 0.11, 0);
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Planter box with soil & plant
    const planter = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.65, 1.6),
      utils.createMaterial({ color: '#92400e', roughness: 0.6, metalness: 0.08 })
    );
    planter.position.set(-0.95, 0.54, 0);
    planter.castShadow = true;
    utils.tagLayer(planter, 'outer');
    wrapper.add(planter);

    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.14, 1.45),
      utils.createMaterial({ color: '#451a03', roughness: 0.92, metalness: 0.02 })
    );
    soil.position.set(-0.95, 0.85, 0);
    utils.tagLayer(soil, 'internal');
    wrapper.add(soil);

    // Stem + Leaves
    const greenMat = utils.createMaterial({ color: '#22c55e', roughness: 0.45, metalness: 0.05 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 10), greenMat);
    stem.position.set(-0.95, 1.35, 0);
    utils.tagLayer(stem, 'outer');
    wrapper.add(stem);
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), greenMat);
      leaf.scale.set(1.3, 0.25, 0.7);
      const a = (i / 4) * Math.PI * 2;
      leaf.position.set(-0.95 + Math.cos(a) * 0.25, 1.55 + (i % 2) * 0.18, Math.sin(a) * 0.25);
      leaf.rotation.y = -a;
      utils.tagLayer(leaf, 'outer');
      wrapper.add(leaf);
    }

    // Soil Moisture Probe + Status LED
    const probe = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.48, 0.04),
      utils.createMaterial({ color: '#eab308', roughness: 0.3, metalness: 0.7 })
    );
    probe.position.set(-0.4, 1.05, 0.25);
    utils.tagLayer(probe, 'internal');
    wrapper.add(probe);

    this.moistureLedMat = utils.createMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.8 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), this.moistureLedMat);
    led.position.set(0.25, 0.5, 0.55);
    utils.tagLayer(led, 'field');
    wrapper.add(led);

    // Clear water reservoir + submersible pump (right)
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 1.15),
      utils.createMaterial({ color: '#38bdf8', roughness: 0.1, transmission: 0.62, opacity: 0.4 })
    );
    tank.position.set(1.35, 0.7, 0);
    utils.tagLayer(tank, 'outer');
    wrapper.add(tank);

    this.pumpImpeller = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.24, 14),
      utils.createMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.4 })
    );
    this.pumpImpeller.position.set(1.35, 0.42, 0);
    utils.tagLayer(this.pumpImpeller, 'internal');
    wrapper.add(this.pumpImpeller);

    // Dripper tube from tank to soil
    const dripTube = utils.createTube(
      [[1.35, 0.52, 0], [1.35, 1.45, 0], [-0.55, 1.45, 0], [-0.75, 1.12, 0]],
      0.035,
      utils.createMaterial({ color: '#0ea5e9', roughness: 0.2, opacity: 0.8 })
    );
    utils.tagLayer(dripTube, 'internal');
    wrapper.add(dripTube);

    this.waterSpray = utils.createParticleFlow(48, {
      origin: [-0.75, 1.12, 0],
      direction: [-0.2, -0.8, 0],
      spread: 0.35,
      speed: 1.8,
      size: 0.04,
      colorStart: '#38bdf8',
      colorEnd: '#0284c7',
      linkedParam: 'soilMoisture',
    });
    utils.tagLayer(this.waterSpray, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const moisture = THREE.MathUtils.clamp(params.soilMoisture ?? 28, 5, 95);
    const threshold = THREE.MathUtils.clamp(params.dryThreshold ?? 40, 15, 75);
    const pumpActive = moisture < threshold;

    this.moistureLedMat.emissive.setHex(pumpActive ? 0xef4444 : 0x22c55e);
    this.moistureLedMat.emissiveIntensity = pumpActive ? 0.5 + 0.6 * Math.abs(Math.sin(this.elapsed * 6)) : 0.7;
    if (pumpActive) this.pumpImpeller.rotation.y += dt * 12;

    this.waterSpray.visible = showTrails && pumpActive;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((pumpActive ? 0.85 : 0).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((moisture * 0.02).toFixed(2)),
      totalEnergy: Number(((pumpActive ? 0.85 : 0) + moisture * 0.02).toFixed(2)),
      velocity: Number((pumpActive ? 1.4 : 0).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((pumpActive ? 3.2 : 0).toFixed(1)),
      forceUnit: 'W',
      customMetricLabel: 'Soil Moisture',
      customMetricValue: Number(moisture.toFixed(0)),
      customMetricUnit: '%',
    };
  }
}

// ============================================================================
// 14. Copper-Coil Homopolar / Magnetic Train (wm_coil_train)
// ============================================================================
export class CopperCoilTrainSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private train: THREE.Group;
  private fieldRing: THREE.Mesh;
  private sparks: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'CopperCoilTrainWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.22, 2.0),
      utils.createMaterial({ color: '#0f172a', roughness: 0.38, metalness: 0.45 })
    );
    plinth.position.set(0, 0.11, 0);
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Helical bare copper tunnel
    const helix = utils.createHelix(
      0.42,
      4.8,
      28,
      0.028,
      utils.createMaterial({ color: '#d97706', roughness: 0.22, metalness: 0.92 })
    );
    helix.rotation.z = Math.PI / 2;
    helix.position.set(0, 0.72, 0);
    utils.tagLayer(helix, 'outer');
    wrapper.add(helix);

    // Acrylic cradles supporting the copper helix
    const acrylicMat = utils.createMaterial({ color: '#bae6fd', roughness: 0.1, opacity: 0.35 });
    for (const x of [-1.8, 0, 1.8]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.9), acrylicMat);
      stand.position.set(x, 0.34, 0);
      utils.tagLayer(stand, 'outer');
      wrapper.add(stand);
    }

    // AAA Battery + 2 Neodymium Magnet End-Caps
    this.train = new THREE.Group();
    this.train.position.set(0, 0.72, 0);
    wrapper.add(this.train);

    const battery = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.85, 20),
      utils.createMaterial({ color: '#ef4444', roughness: 0.3, metalness: 0.45 })
    );
    battery.rotation.z = Math.PI / 2;
    utils.tagLayer(battery, 'internal');
    this.train.add(battery);

    const magMat = utils.createMaterial({ texture: 'brushed_metal', color: '#e2e8f0', roughness: 0.18, metalness: 0.95 });
    const magF = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20), magMat);
    magF.rotation.z = Math.PI / 2;
    magF.position.x = 0.5;
    const magB = magF.clone();
    magB.position.x = -0.5;
    utils.tagLayer(magF, 'internal');
    utils.tagLayer(magB, 'internal');
    this.train.add(magF, magB);

    this.fieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.03, 12, 28),
      utils.createMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.95, opacity: 0.65 })
    );
    this.fieldRing.rotation.y = Math.PI / 2;
    utils.tagLayer(this.fieldRing, 'field');
    this.train.add(this.fieldRing);

    this.sparks = utils.createParticleFlow(40, {
      origin: [0, 0.72, 0],
      direction: [1.5, 0.2, 0],
      spread: 0.3,
      speed: 2.2,
      size: 0.035,
      colorStart: '#fbbf24',
      colorEnd: '#22d3ee',
      linkedParam: 'batteryVoltage',
    });
    utils.tagLayer(this.sparks, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, showVectors: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const voltage = THREE.MathUtils.clamp(params.batteryVoltage ?? 1.5, 0.5, 3.0);
    const magnetB = THREE.MathUtils.clamp(params.magnetStrength ?? 1.2, 0.5, 2.0);

    const speed = voltage * magnetB * 1.15;
    const xPos = Math.sin(this.elapsed * speed) * 1.65;
    const vx = Math.cos(this.elapsed * speed) * 1.65 * speed;

    this.train.position.x = xPos;
    this.fieldRing.visible = showVectors;
    this.sparks.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.5 * 0.045 * vx * vx).toFixed(3)),
      kineticUnit: 'J',
      potentialEnergy: Number((voltage * 0.25).toFixed(2)),
      totalEnergy: Number((voltage * 0.25 + 0.5 * 0.045 * vx * vx).toFixed(2)),
      velocity: Number(Math.abs(vx).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((voltage * magnetB * 1.8).toFixed(2)),
      forceUnit: 'N',
      customMetricLabel: 'Lorentz Current',
      customMetricValue: Number((voltage * 3.8).toFixed(1)),
      customMetricUnit: 'A',
    };
  }
}

// ============================================================================
// 15. DC Electroplating & Metal Purification Cell (wm_electroplating)
// ============================================================================
export class ElectroplatingCellSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private cathodeMat: THREE.MeshPhysicalMaterial;
  private anodeMesh: THREE.Mesh;
  private ionFlow: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'ElectroplatingCellWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.22, 3.0),
      utils.createMaterial({ color: '#0f172a', roughness: 0.38, metalness: 0.45 })
    );
    plinth.position.set(0, 0.11, 0);
    plinth.receiveShadow = true;
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // DC Bench Power Supply (left)
    const psu = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 1.35),
      utils.createMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.5 })
    );
    psu.position.set(-1.45, 0.7, 0);
    psu.castShadow = true;
    utils.tagLayer(psu, 'outer');
    wrapper.add(psu);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.1, 18),
      utils.createMaterial({ color: '#38bdf8', roughness: 0.3, metalness: 0.6 })
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(-1.45, 0.72, 0.7);
    utils.tagLayer(dial, 'outer');
    wrapper.add(dial);

    // Glass Beaker with CuSO4 electrolyte (right)
    const beaker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 1.55, 28),
      utils.createMaterial({ color: '#bae6fd', roughness: 0.08, transmission: 0.68, opacity: 0.35 })
    );
    beaker.position.set(0.85, 1.0, 0);
    utils.tagLayer(beaker, 'outer');
    wrapper.add(beaker);

    const electrolyte = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 1.18, 24),
      utils.createMaterial({ color: '#0284c7', emissive: '#0369a1', emissiveIntensity: 0.22, opacity: 0.55, roughness: 0.1 })
    );
    electrolyte.position.set(0.85, 0.82, 0);
    utils.tagLayer(electrolyte, 'internal');
    wrapper.add(electrolyte);

    // Copper Anode (+) & Steel Key Cathode (-)
    this.anodeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.15, 0.48),
      utils.createMaterial({ color: '#d97706', roughness: 0.25, metalness: 0.9 })
    );
    this.anodeMesh.position.set(0.42, 1.05, 0);
    utils.tagLayer(this.anodeMesh, 'internal');
    wrapper.add(this.anodeMesh);

    this.cathodeMat = utils.createMaterial({ color: '#94a3b8', roughness: 0.22, metalness: 0.9 });
    const cathode = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.42), this.cathodeMat);
    cathode.position.set(1.28, 1.05, 0);
    utils.tagLayer(cathode, 'internal');
    wrapper.add(cathode);

    // Alligator clip leads
    const redLead = utils.createTube([[-1.25, 1.05, 0.4], [-0.4, 1.75, 0.2], [0.42, 1.65, 0]], 0.028, utils.createMaterial({ color: '#ef4444', roughness: 0.4 }));
    const blackLead = utils.createTube([[-1.25, 1.05, -0.4], [0.1, 1.9, -0.2], [1.28, 1.65, 0]], 0.028, utils.createMaterial({ color: '#1e293b', roughness: 0.4 }));
    utils.tagLayer(redLead, 'outer');
    utils.tagLayer(blackLead, 'outer');
    wrapper.add(redLead, blackLead);

    this.ionFlow = utils.createParticleFlow(52, {
      origin: [0.42, 0.9, 0],
      direction: [0.85, 0.05, 0],
      spread: 0.45,
      speed: 1.4,
      size: 0.04,
      colorStart: '#38bdf8',
      colorEnd: '#f59e0b',
      linkedParam: 'dcCurrent',
    });
    utils.tagLayer(this.ionFlow, 'field');

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(dt: number, params: Record<string, number>, _v: boolean, showTrails: boolean): TelemetrySnapshot {
    this.elapsed += dt;
    const currentA = THREE.MathUtils.clamp(params.dcCurrent ?? 2.2, 0.5, 5.0);
    const durationMin = THREE.MathUtils.clamp(params.platingTime ?? 12, 2, 30);

    // Faraday's Law: m = Z * I * t
    const zCu = 0.0003294; // g/C for Cu2+
    const massDepositedMg = zCu * currentA * (durationMin * 60 + this.elapsed * 4) * 1000;
    const coatFrac = THREE.MathUtils.clamp(massDepositedMg / 650, 0, 1);

    const steel = new THREE.Color('#94a3b8');
    const copper = new THREE.Color('#d97706');
    this.cathodeMat.color.copy(steel).lerp(copper, coatFrac);

    this.ionFlow.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((currentA * 0.45).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((currentA * 3.2).toFixed(2)),
      totalEnergy: Number((currentA * 3.65).toFixed(2)),
      velocity: Number((currentA * 0.14).toFixed(2)),
      velocityUnit: 'mm/s',
      forceMagnitude: Number((currentA * 6.0).toFixed(1)),
      forceUnit: 'W',
      customMetricLabel: 'Cu Deposited',
      customMetricValue: Number(massDepositedMg.toFixed(1)),
      customMetricUnit: 'mg',
    };
  }
}
