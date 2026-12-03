import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { buildSpringCurveGeometry } from '../assemblies';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

export class FootstepPiezoSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private pedalRig: THREE.Group;
  private springs: THREE.Mesh[] = [];
  private piezoDiscs: THREE.Mesh[] = [];
  private dynamoFlywheel: THREE.Mesh;
  private ledBulb: THREE.Mesh;
  private ledMat: THREE.MeshPhysicalMaterial;
  private capMat: THREE.MeshPhysicalMaterial;
  private chargeParticles: THREE.InstancedMesh;
  private elapsed = 0;
  private storedEnergyJ = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'FootstepPiezoWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // 1. Base plinth group (grounded at y = 0)
    const plinthGroup = new THREE.Group();
    plinthGroup.name = 'plinthGroup';
    const baseBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.24, 3.2),
      utils.createMaterial({
        color: '#131722',
        roughness: 0.38,
        metalness: 0.42,
      })
    );
    baseBoard.position.set(0, 0.12, 0);
    baseBoard.castShadow = true;
    baseBoard.receiveShadow = true;

    const tileFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.16, 2.2),
      utils.createMaterial({
        texture: 'brushed_metal',
        roughness: 0.28,
        metalness: 0.88,
      })
    );
    tileFrame.position.set(-0.65, 0.32, 0);
    tileFrame.castShadow = true;
    tileFrame.receiveShadow = true;
    plinthGroup.add(baseBoard, tileFrame);
    utils.tagLayer(plinthGroup, 'outer');
    wrapper.add(plinthGroup);

    // 2. Top clear acrylic pedal & corner springs + hex bolts (outer) — animate grandchildren only
    const pedalPlatformGroup = new THREE.Group();
    pedalPlatformGroup.name = 'pedalPlatformGroup';
    this.pedalRig = new THREE.Group();

    const topTile = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.14, 2.05),
      utils.createMaterial({
        color: '#E2E8F0',
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 1.0,
        opacity: 0.34,
        doubleSided: true,
      })
    );
    topTile.position.set(-0.65, 1.48, 0);
    topTile.castShadow = true;
    topTile.receiveShadow = true;

    const accentPlate = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.03, 2.08),
      utils.createMaterial({
        color: '#93C5FD',
        emissive: '#38BDF8',
        emissiveIntensity: 0.12,
        roughness: 0.1,
        metalness: 0.2,
        opacity: 0.24,
        doubleSided: true,
      })
    );
    accentPlate.position.set(-0.65, 1.48, 0);

    const boltMat = utils.createMaterial({ color: '#E2E8F0', roughness: 0.22, metalness: 0.92 });
    const boltOffsets: Array<[number, number]> = [
      [-1.6, -0.82],
      [0.3, -0.82],
      [-1.6, 0.82],
      [0.3, 0.82],
    ];
    for (const [bx, bz] of boltOffsets) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 6), boltMat);
      bolt.position.set(bx, 1.58, bz);
      this.pedalRig.add(bolt);
    }

    const strikerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.18, 24),
      utils.createMaterial({
        color: '#94A3B8',
        roughness: 0.24,
        metalness: 0.88,
      })
    );
    strikerPad.position.set(-0.65, 1.32, 0);
    strikerPad.castShadow = true;
    this.pedalRig.add(topTile, accentPlate, strikerPad);
    pedalPlatformGroup.add(this.pedalRig);

    const springMat = utils.createMaterial({
      color: '#CBD5E1',
      roughness: 0.22,
      metalness: 0.9,
    });
    const springCoords: Array<[number, number]> = [
      [-1.6, -0.82],
      [0.3, -0.82],
      [-1.6, 0.82],
      [0.3, 0.82],
    ];
    for (const [sx, sz] of springCoords) {
      const springGeo = buildSpringCurveGeometry(0.4, 1.4, 7, 0.14);
      const springMesh = new THREE.Mesh(springGeo, springMat);
      springMesh.position.set(sx, 0, sz);
      springMesh.castShadow = true;
      pedalPlatformGroup.add(springMesh);
      this.springs.push(springMesh);
    }
    utils.tagLayer(pedalPlatformGroup, 'outer');
    wrapper.add(pedalPlatformGroup);

    // 3. Piezo disc array & copper busbar (internal)
    const piezoCoreGroup = new THREE.Group();
    piezoCoreGroup.name = 'piezoCoreGroup';
    for (let idx = 0; idx < 8; idx++) {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const discMat = utils.createMaterial({
        color: '#D97706',
        emissive: '#F59E0B',
        emissiveIntensity: 0.1,
        roughness: 0.24,
        metalness: 0.88,
      });
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.06, 24),
        discMat
      );
      disc.position.set(-1.32 + col * 0.45, 0.43, row === 0 ? -0.35 : 0.35);
      disc.castShadow = true;
      piezoCoreGroup.add(disc);
      this.piezoDiscs.push(disc);
    }

    const busbarTube = utils.createTube(
      [
        [0.05, 0.44, 0.35],
        [0.65, 0.48, 0.48],
        [1.15, 0.44, 0.52],
      ],
      0.032,
      utils.createMaterial({
        texture: 'copper_coil',
        roughness: 0.24,
        metalness: 0.9,
      })
    );
    piezoCoreGroup.add(busbarTube);
    utils.tagLayer(piezoCoreGroup, 'internal');
    wrapper.add(piezoCoreGroup);

    // 4. Bridge rectifier, storage capacitor & micro-dynamo flywheel (internal)
    const circuitGroup = new THREE.Group();
    circuitGroup.name = 'circuitGroup';
    const pcbBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.08, 1.8),
      utils.createMaterial({
        color: '#065F46',
        roughness: 0.45,
        metalness: 0.18,
      })
    );
    pcbBoard.position.set(1.55, 0.28, 0.2);
    pcbBoard.receiveShadow = true;

    const bridgeRectifier = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.18, 0.36),
      utils.createMaterial({
        color: '#111827',
        roughness: 0.5,
        metalness: 0.12,
      })
    );
    bridgeRectifier.position.set(1.28, 0.41, 0.55);
    bridgeRectifier.castShadow = true;

    this.capMat = utils.createMaterial({
      color: '#1D4ED8',
      emissive: '#38BDF8',
      emissiveIntensity: 0.15,
      roughness: 0.26,
      metalness: 0.78,
    });
    const capacitor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.58, 24),
      this.capMat
    );
    capacitor.position.set(1.78, 0.61, 0.55);
    capacitor.castShadow = true;

    this.dynamoFlywheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24),
      utils.createMaterial({
        color: '#D97706',
        roughness: 0.22,
        metalness: 0.92,
      })
    );
    this.dynamoFlywheel.rotation.x = Math.PI / 2;
    this.dynamoFlywheel.position.set(1.32, 0.62, -0.42);
    this.dynamoFlywheel.castShadow = true;

    circuitGroup.add(pcbBoard, bridgeRectifier, capacitor, this.dynamoFlywheel);
    utils.tagLayer(circuitGroup, 'internal');
    wrapper.add(circuitGroup);

    // 5. Output LED tower & charge particle stream (outer + field)
    const outputFieldGroup = new THREE.Group();
    outputFieldGroup.name = 'outputFieldGroup';
    const towerStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.17, 1.52, 20),
      utils.createMaterial({
        texture: 'brushed_metal',
        roughness: 0.28,
        metalness: 0.86,
      })
    );
    towerStand.position.set(1.85, 1.0, -0.55);
    towerStand.castShadow = true;
    utils.tagLayer(towerStand, 'outer');

    const ledHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.34, 0.38),
      utils.createMaterial({
        color: '#0F172A',
        roughness: 0.42,
        metalness: 0.4,
      })
    );
    ledHead.position.set(1.85, 1.9, -0.55);
    ledHead.castShadow = true;
    utils.tagLayer(ledHead, 'outer');

    this.ledMat = utils.createMaterial({
      color: '#FDE047',
      emissive: '#F59E0B',
      emissiveIntensity: 0.4,
      roughness: 0.14,
      metalness: 0.05,
    });
    this.ledBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), this.ledMat);
    this.ledBulb.position.set(1.85, 1.9, -0.34);
    utils.tagLayer(this.ledBulb, 'field');

    this.chargeParticles = utils.createParticleFlow(64, {
      origin: [-0.65, 0.55, 0],
      direction: [1.1, 0.55, -0.22],
      spread: 0.35,
      speed: 2.0,
      size: 0.05,
      colorStart: '#F59E0B',
      colorEnd: '#22D3EE',
      linkedParam: 'stepCadence',
    });
    wrapper.remove(this.chargeParticles);
    utils.tagLayer(this.chargeParticles, 'field');

    outputFieldGroup.add(towerStand, ledHead, this.ledBulb, this.chargeParticles);
    wrapper.add(outputFieldGroup);

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.storedEnergyJ = 0;
    this.update(0, params, true, true);
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    this.elapsed += dt;
    const cadence = THREE.MathUtils.clamp(params.stepCadence ?? 60, 20, 140);
    const forceN = THREE.MathUtils.clamp(params.stepForce ?? 450, 150, 800);
    const piezoCount = Math.round(THREE.MathUtils.clamp(params.piezoCount ?? 6, 2, 8));
    const loadMult = THREE.MathUtils.clamp(params.loadBrightness ?? 1.0, 0.2, 1.5);

    const freqHz = cadence / 60;
    const stepWave = Math.pow(Math.max(0, Math.sin(this.elapsed * Math.PI * freqHz)), 4);
    const maxCompression = THREE.MathUtils.mapLinear(forceN, 150, 800, 0.14, 0.42);
    const compression = stepWave * maxCompression;

    // Animate grandchild rig & springs without touching direct child group positions
    this.pedalRig.position.y = -compression;
    const springScaleY = Math.max(0.55, 1 - compression / 1.0);
    for (const sp of this.springs) {
      sp.scale.y = springScaleY;
      sp.position.y = 0.4 * (1 - springScaleY);
    }

    // Active piezo discs light up with mechanical strain
    for (let i = 0; i < this.piezoDiscs.length; i++) {
      const mat = this.piezoDiscs[i].material as THREE.MeshPhysicalMaterial;
      const active = i < piezoCount;
      mat.emissive.setHex(active ? 0xf59e0b : 0x1e293b);
      mat.emissiveIntensity = active ? 0.12 + stepWave * 0.68 : 0.02;
    }

    // Flywheel & electrical power calculation
    const peakVoltage = (forceN / 450) * (piezoCount / 6) * 14.5 * (0.35 + 0.65 * stepWave);
    const instPowerMw = (peakVoltage * peakVoltage) / (42 / loadMult);
    this.storedEnergyJ = THREE.MathUtils.clamp(
      this.storedEnergyJ + instPowerMw * 0.001 * dt * 6 - 0.18 * loadMult * dt,
      0.05,
      8.5
    );

    this.dynamoFlywheel.rotation.z -= dt * (1.2 + freqHz * 3.5 + stepWave * 4.5);
    this.capMat.emissiveIntensity = THREE.MathUtils.clamp(this.storedEnergyJ * 0.08, 0.05, 0.78);
    this.ledMat.emissiveIntensity = THREE.MathUtils.clamp(
      (0.15 + stepWave * 0.6 + this.storedEnergyJ * 0.05) * loadMult,
      0.05,
      0.82
    );

    this.chargeParticles.visible = showTrails;
    for (const u of this.particleUpdaters) {
      u(dt, this.elapsed, params);
    }

    const plateVelocity = maxCompression * Math.PI * freqHz * Math.cos(this.elapsed * Math.PI * freqHz);
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number(this.storedEnergyJ.toFixed(2)),
      kineticUnit: 'J',
      potentialEnergy: Number((0.5 * forceN * maxCompression).toFixed(2)),
      totalEnergy: Number((this.storedEnergyJ + 0.5 * forceN * maxCompression).toFixed(2)),
      velocity: Number(Math.abs(plateVelocity).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((forceN * (0.2 + 0.8 * stepWave)).toFixed(1)),
      forceUnit: 'N',
      customMetricLabel: 'Output Power',
      customMetricValue: Number(instPowerMw.toFixed(1)),
      customMetricUnit: 'mW',
    };
  }
}
