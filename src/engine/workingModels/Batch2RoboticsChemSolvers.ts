import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';
import {
  buildArduinoUno,
  buildBeveledPlinth,
  buildL298NDriver,
  buildLatheBeaker,
  buildWheelAssembly,
} from './hardwareParts';

// ============================================================================
// 11. IR Line-Follower Robot (wm_line_follower)
// ============================================================================
export class LineFollowerSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private robot: THREE.Group;
  private wheels: THREE.Object3D[] = [];
  private irRays: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'LineFollowerWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = buildBeveledPlinth(5.8, 4.0, 0.14, utils.createMaterial, '#0f172a');
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    const matBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.3, 0.04, 3.5),
      utils.createMaterial({ color: '#e2e8f0', roughness: 0.72, metalness: 0.04 })
    );
    matBase.position.set(0, 0.16, 0);
    matBase.receiveShadow = true;
    utils.tagLayer(matBase, 'outer');
    wrapper.add(matBase);

    // Black elliptical tape track on white mat
    const trackTape = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.09, 6, 64),
      utils.createMaterial({ color: '#09090b', roughness: 0.88, metalness: 0.02 })
    );
    trackTape.rotation.x = Math.PI / 2;
    trackTape.scale.set(1.35, 0.9, 0.08);
    trackTape.position.y = 0.184;
    utils.tagLayer(trackTape, 'outer');
    wrapper.add(trackTape);

    // 2WD Robot Chassis
    this.robot = new THREE.Group();
    this.robot.position.set(1.95, 0.34, 0);
    wrapper.add(this.robot);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.045, 0.68),
      utils.createMaterial({ color: '#0284c7', roughness: 0.18, metalness: 0.2, opacity: 0.82 })
    );
    deck.castShadow = true;
    utils.tagLayer(deck, 'outer');
    this.robot.add(deck);

    const uno = buildArduinoUno(utils.createMaterial);
    uno.scale.setScalar(0.66);
    uno.position.set(-0.14, 0.04, 0);
    const l298 = buildL298NDriver(utils.createMaterial);
    l298.scale.setScalar(0.65);
    l298.position.set(0.24, 0.04, 0);
    utils.tagLayer(uno, 'internal');
    utils.tagLayer(l298, 'internal');
    this.robot.add(uno, l298);

    // Yellow BO Gear Motors + Treaded Wheels
    const boMat = utils.createMaterial({ color: '#eab308', roughness: 0.38, metalness: 0.12 });
    for (const zSign of [-1, 1]) {
      const bo = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.15), boMat);
      bo.position.set(-0.14, -0.05, zSign * 0.24);
      const wheel = buildWheelAssembly(0.2, 0.11, utils.createMaterial);
      wheel.position.set(-0.16, -0.03, zSign * 0.38);
      utils.tagLayer(bo, 'internal');
      utils.tagLayer(wheel, 'outer');
      this.robot.add(bo, wheel);
      this.wheels.push(wheel);
    }

    // 3 Front IR Sensors (subdued LEDs)
    for (let i = -1; i <= 1; i++) {
      const ir = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 10, 10),
        utils.createMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.28 })
      );
      ir.position.set(0.46, -0.08, i * 0.12);
      utils.tagLayer(ir, 'field');
      this.robot.add(ir);
    }

    this.irRays = utils.createParticleFlow(32, {
      origin: [1.95, 0.24, 0],
      direction: [0, -0.5, 0],
      spread: 0.2,
      speed: 1.4,
      size: 0.03,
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
    this.robot.position.set(x, 0.36, z + jitter);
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
  private dropletParticles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'WaterPurifierWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    const plinth = buildBeveledPlinth(4.6, 3.0, 0.22, utils.createMaterial);
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    const glassMat = utils.createMaterial({
      color: '#e0f2fe',
      roughness: 0.06,
      transmission: 0.72,
      opacity: 0.34,
      doubleSided: true,
    });

    // Lathe 4-Stage Filtration Tower with flared funnel top
    const colPts: THREE.Vector2[] = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.54, 0),
      new THREE.Vector2(0.54, 2.25),
      new THREE.Vector2(0.64, 2.42),
    ];
    const column = new THREE.Mesh(new THREE.LatheGeometry(colPts, 36), glassMat);
    column.position.set(-0.95, 0.22, 0);
    utils.tagLayer(column, 'outer');
    wrapper.add(column);

    const layers: { color: string; y: number; h: number }[] = [
      { color: '#78716c', y: 2.15, h: 0.42 },
      { color: '#fde68a', y: 1.65, h: 0.46 },
      { color: '#18181b', y: 1.12, h: 0.48 },
      { color: '#f8fafc', y: 0.65, h: 0.32 },
    ];
    for (const l of layers) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, l.h, 28),
        utils.createMaterial({ color: l.color, roughness: 0.88, metalness: 0.04 })
      );
      disc.position.set(-0.95, l.y, 0);
      utils.tagLayer(disc, 'internal');
      wrapper.add(disc);
    }

    // UV-C Quartz Sterilization Chamber with brushed aluminum end-caps
    const capMat = utils.createMaterial({ texture: 'brushed_metal', color: '#94a3b8', roughness: 0.25, metalness: 0.88 });
    const uvShell = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.45, 24), glassMat);
    uvShell.position.set(0.55, 1.15, 0);
    const uvTopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 24), capMat);
    uvTopCap.position.set(0.55, 1.88, 0);
    const uvBotCap = uvTopCap.clone();
    uvBotCap.position.y = 0.42;
    utils.tagLayer(uvShell, 'outer');
    utils.tagLayer(uvTopCap, 'outer');
    utils.tagLayer(uvBotCap, 'outer');
    wrapper.add(uvShell, uvTopCap, uvBotCap);

    this.uvTubeMat = utils.createMaterial({
      color: '#c4b5fd',
      emissive: '#7c3aed',
      emissiveIntensity: 0.32,
      roughness: 0.15,
    });
    const uvLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.25, 16), this.uvTubeMat);
    uvLamp.position.set(0.55, 1.15, 0);
    utils.tagLayer(uvLamp, 'field');
    wrapper.add(uvLamp);

    // Clean Output Lathe Beaker with graduation ticks
    const cleanBeaker = buildLatheBeaker(0.46, 0.92, utils.createMaterial, 0.65, '#38bdf8');
    cleanBeaker.group.position.set(1.65, 0.22, 0);
    utils.tagLayer(cleanBeaker.group, 'outer');
    wrapper.add(cleanBeaker.group);

    // Silicone plumbing tubes
    const pipe1 = utils.createTube(
      [[-0.95, 0.35, 0], [-0.2, 0.35, 0], [0.55, 0.45, 0]],
      0.038,
      utils.createMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.5 })
    );
    const pipe2 = utils.createTube(
      [[0.55, 1.85, 0], [1.15, 1.85, 0], [1.65, 1.18, 0]],
      0.038,
      utils.createMaterial({ color: '#38bdf8', roughness: 0.2, opacity: 0.78 })
    );
    utils.tagLayer(pipe1, 'internal');
    utils.tagLayer(pipe2, 'internal');
    wrapper.add(pipe1, pipe2);

    this.dropletParticles = utils.createParticleFlow(42, {
      origin: [-0.95, 2.55, 0],
      direction: [0, -1.5, 0],
      spread: 0.3,
      speed: 1.4,
      size: 0.036,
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

    this.uvTubeMat.emissiveIntensity = (uvPower / 100) * (0.28 + 0.08 * Math.sin(this.elapsed * 5));
    const purityPct = THREE.MathUtils.clamp(78 + uvPower * 0.16 - flowMl * 0.08 + (120 - turbidityIn) * 0.08, 60, 99.8);

    this.dropletParticles.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((flowMl * 0.015).toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: 1.45,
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

    const plinth = buildBeveledPlinth(4.6, 3.0, 0.22, utils.createMaterial);
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    const planter = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.65, 1.6),
      utils.createMaterial({ texture: 'wood_grain', color: '#b45309', roughness: 0.55, metalness: 0.05 })
    );
    planter.position.set(-0.95, 0.54, 0);
    planter.castShadow = true;
    utils.tagLayer(planter, 'outer');
    wrapper.add(planter);

    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.14, 1.45),
      utils.createMaterial({ color: '#451a03', roughness: 0.94, metalness: 0.02 })
    );
    soil.position.set(-0.95, 0.85, 0);
    utils.tagLayer(soil, 'internal');
    wrapper.add(soil);

    // Sculpted Stem + Leaves
    const greenMat = utils.createMaterial({ color: '#22c55e', roughness: 0.45, metalness: 0.04 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.95, 12), greenMat);
    stem.position.set(-0.95, 1.35, 0);
    utils.tagLayer(stem, 'outer');
    wrapper.add(stem);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), greenMat);
      leaf.scale.set(1.35, 0.22, 0.68);
      const a = (i / 6) * Math.PI * 2;
      leaf.position.set(-0.95 + Math.cos(a) * 0.26, 1.48 + (i % 3) * 0.16, Math.sin(a) * 0.26);
      leaf.rotation.y = -a;
      utils.tagLayer(leaf, 'outer');
      wrapper.add(leaf);
    }

    // Capacitive Soil Moisture Probe + Arduino Uno
    const probe = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.48, 0.03),
      utils.createMaterial({ color: '#eab308', roughness: 0.28, metalness: 0.72 })
    );
    probe.position.set(-0.4, 1.05, 0.25);
    utils.tagLayer(probe, 'internal');
    wrapper.add(probe);

    const arduino = buildArduinoUno(utils.createMaterial);
    arduino.scale.setScalar(0.75);
    arduino.position.set(0.32, 0.24, 0.55);
    utils.tagLayer(arduino, 'internal');
    wrapper.add(arduino);

    this.moistureLedMat = utils.createMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.28 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), this.moistureLedMat);
    led.position.set(0.32, 0.36, 0.55);
    utils.tagLayer(led, 'field');
    wrapper.add(led);

    // Clear acrylic water reservoir + submersible pump
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 1.15),
      utils.createMaterial({ color: '#38bdf8', roughness: 0.08, transmission: 0.65, opacity: 0.38 })
    );
    tank.position.set(1.35, 0.7, 0);
    utils.tagLayer(tank, 'outer');
    wrapper.add(tank);

    this.pumpImpeller = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16),
      utils.createMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.4 })
    );
    this.pumpImpeller.position.set(1.35, 0.42, 0);
    utils.tagLayer(this.pumpImpeller, 'internal');
    wrapper.add(this.pumpImpeller);

    const dripTube = utils.createTube(
      [[1.35, 0.52, 0], [1.35, 1.45, 0], [-0.55, 1.45, 0], [-0.75, 1.12, 0]],
      0.032,
      utils.createMaterial({ color: '#0ea5e9', roughness: 0.2, opacity: 0.78 })
    );
    utils.tagLayer(dripTube, 'internal');
    wrapper.add(dripTube);

    this.waterSpray = utils.createParticleFlow(40, {
      origin: [-0.75, 1.12, 0],
      direction: [-0.2, -0.8, 0],
      spread: 0.3,
      speed: 1.7,
      size: 0.034,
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
    this.moistureLedMat.emissiveIntensity = pumpActive ? 0.18 + 0.2 * Math.abs(Math.sin(this.elapsed * 6)) : 0.25;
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
// 14. Copper-Coil Homopolar / Magnetic Train — FULL 360° CIRCULAR LOOP (wm_coil_train)
// ============================================================================
export class CopperCoilTrainSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private train: THREE.Group;
  private fieldRing: THREE.Mesh;
  private sparks: THREE.InstancedMesh;
  private elapsed = 0;
  private readonly majorRadius = 1.65;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'CopperCoilTrainWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // Circular beveled studio plinth
    const plinth = buildBeveledPlinth(4.8, 4.8, 0.22, utils.createMaterial);
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // Full 360° Toroidal Copper Helix Tunnel (80 continuous turns around a circle!)
    const R = this.majorRadius;
    const r = 0.34;
    const turns = 76;
    const totalPts = turns * 14;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= totalPts; i++) {
      const t = i / totalPts;
      const theta = t * Math.PI * 2;
      const phi = t * turns * Math.PI * 2;
      const radial = R + Math.cos(phi) * r;
      const x = Math.cos(theta) * radial;
      const z = Math.sin(theta) * radial;
      const y = 0.72 + Math.sin(phi) * r;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const toroidalCurve = new THREE.CatmullRomCurve3(pts, true);
    const coilGeo = new THREE.TubeGeometry(toroidalCurve, 720, 0.024, 8, true);
    const copperCoil = new THREE.Mesh(
      coilGeo,
      utils.createMaterial({ texture: 'copper_coil', color: '#d97706', roughness: 0.22, metalness: 0.92 })
    );
    copperCoil.castShadow = true;
    utils.tagLayer(copperCoil, 'outer');
    wrapper.add(copperCoil);

    // 4 Clear acrylic cradles supporting the circular copper ring
    const acrylicMat = utils.createMaterial({ color: '#bae6fd', roughness: 0.08, transmission: 0.65, opacity: 0.34 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.68), acrylicMat);
      stand.position.set(Math.cos(a) * R, 0.4, Math.sin(a) * R);
      stand.rotation.y = -a + Math.PI / 2;
      utils.tagLayer(stand, 'outer');
      wrapper.add(stand);
    }

    // AAA Battery + 2 Neodymium Magnet End-Caps gliding along the 360° circle
    this.train = new THREE.Group();
    this.train.position.set(R, 0.72, 0);
    wrapper.add(this.train);

    const battery = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.68, 20),
      utils.createMaterial({ color: '#dc2626', roughness: 0.28, metalness: 0.45 })
    );
    // Oriented along local Z tangent
    battery.rotation.x = Math.PI / 2;
    utils.tagLayer(battery, 'internal');
    this.train.add(battery);

    const magMat = utils.createMaterial({ texture: 'polished_chrome', color: '#e2e8f0', roughness: 0.16, metalness: 0.95 });
    const magF = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 20), magMat);
    magF.rotation.x = Math.PI / 2;
    magF.position.z = 0.41;
    const magB = magF.clone();
    magB.position.z = -0.41;
    utils.tagLayer(magF, 'internal');
    utils.tagLayer(magB, 'internal');
    this.train.add(magF, magB);

    this.fieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.022, 10, 28),
      utils.createMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.25, opacity: 0.4 })
    );
    utils.tagLayer(this.fieldRing, 'field');
    this.train.add(this.fieldRing);

    this.sparks = utils.createParticleFlow(28, {
      origin: [R, 0.72, 0],
      direction: [0, 0.3, 1.2],
      spread: 0.3,
      speed: 1.8,
      size: 0.03,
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

    // Continuous 360° circular motion around the toroidal copper ring!
    const omega = voltage * magnetB * 0.95;
    const theta = this.elapsed * omega;
    const R = this.majorRadius;
    this.train.position.set(Math.cos(theta) * R, 0.72, Math.sin(theta) * R);
    // Tangent along circle: (-sin(theta), 0, cos(theta)) -> rotation.y = -theta
    this.train.rotation.y = -theta;

    this.fieldRing.visible = showVectors;
    this.sparks.visible = showTrails;
    for (const u of this.particleUpdaters) u(dt, this.elapsed, params);

    const v = omega * R;
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.5 * 0.045 * v * v).toFixed(3)),
      kineticUnit: 'J',
      potentialEnergy: Number((voltage * 0.25).toFixed(2)),
      totalEnergy: Number((voltage * 0.25 + 0.5 * 0.045 * v * v).toFixed(2)),
      velocity: Number(v.toFixed(2)),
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

    const plinth = buildBeveledPlinth(4.6, 3.0, 0.22, utils.createMaterial);
    utils.tagLayer(plinth, 'outer');
    wrapper.add(plinth);

    // DC Bench Power Supply (left) with bezel, ammeter face, dial & terminals
    const psu = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 1.35),
      utils.createMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.52 })
    );
    psu.position.set(-1.45, 0.7, 0);
    psu.castShadow = true;
    utils.tagLayer(psu, 'outer');
    wrapper.add(psu);

    const meterScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.24, 0.03),
      utils.createMaterial({ color: '#0f172a', emissive: '#0284c7', emissiveIntensity: 0.22, roughness: 0.2 })
    );
    meterScreen.position.set(-1.45, 0.94, 0.68);
    utils.tagLayer(meterScreen, 'outer');
    wrapper.add(meterScreen);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20),
      utils.createMaterial({ texture: 'polished_chrome', color: '#94a3b8', roughness: 0.25, metalness: 0.85 })
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(-1.45, 0.62, 0.7);
    utils.tagLayer(dial, 'outer');
    wrapper.add(dial);

    // Borosilicate Lathe Beaker with translucent royal-blue CuSO4 electrolyte
    const beakerRig = buildLatheBeaker(0.95, 1.55, utils.createMaterial, 0.74, '#0284c7');
    beakerRig.group.position.set(0.85, 0.22, 0);
    utils.tagLayer(beakerRig.group, 'outer');
    wrapper.add(beakerRig.group);

    // Pure Copper Anode (+)
    this.anodeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.15, 0.46),
      utils.createMaterial({ texture: 'copper_coil', color: '#d97706', roughness: 0.25, metalness: 0.9 })
    );
    this.anodeMesh.position.set(0.42, 1.05, 0);
    utils.tagLayer(this.anodeMesh, 'internal');
    wrapper.add(this.anodeMesh);

    // Sculpted Steel Key Cathode (-)
    this.cathodeMat = utils.createMaterial({ texture: 'polished_chrome', color: '#94a3b8', roughness: 0.2, metalness: 0.92 });
    const keyGroup = new THREE.Group();
    keyGroup.position.set(1.28, 1.12, 0);
    const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 12, 24), this.cathodeMat);
    keyBow.rotation.y = Math.PI / 2;
    keyBow.position.y = 0.36;
    const keyShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 12), this.cathodeMat);
    keyShaft.position.y = -0.08;
    const keyBit = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.14), this.cathodeMat);
    keyBit.position.set(0, -0.34, 0.07);
    keyGroup.add(keyBow, keyShaft, keyBit);
    utils.tagLayer(keyGroup, 'internal');
    wrapper.add(keyGroup);

    // Alligator clip leads
    const redLead = utils.createTube(
      [[-1.25, 1.05, 0.4], [-0.4, 1.8, 0.2], [0.42, 1.66, 0]],
      0.026,
      utils.createMaterial({ color: '#dc2626', roughness: 0.4 })
    );
    const blackLead = utils.createTube(
      [[-1.25, 1.05, -0.4], [0.1, 1.92, -0.2], [1.28, 1.66, 0]],
      0.026,
      utils.createMaterial({ color: '#18181b', roughness: 0.45 })
    );
    utils.tagLayer(redLead, 'outer');
    utils.tagLayer(blackLead, 'outer');
    wrapper.add(redLead, blackLead);

    this.ionFlow = utils.createParticleFlow(38, {
      origin: [0.42, 0.9, 0],
      direction: [0.85, 0.05, 0],
      spread: 0.42,
      speed: 1.3,
      size: 0.034,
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

    const zCu = 0.0003294;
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
