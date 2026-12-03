import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

export class ObstacleAvoidingCarSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private coneA: THREE.Mesh;
  private coneB: THREE.Mesh;
  private carChassisRig: THREE.Group;
  private electronicsRig: THREE.Group;
  private wheelsRig: THREE.Group;
  private wheels: THREE.Mesh[] = [];
  private turretRig: THREE.Group;
  private servoHead: THREE.Group;
  private fieldRig: THREE.Group;
  private sonarCone: THREE.Mesh;
  private sonarMat: THREE.MeshPhysicalMaterial;
  private sonarPings: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'ObstacleAvoidingCarWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // 1. Grounded test track & scrolling obstacle cones (grounded at y = 0)
    const testTrackGroup = new THREE.Group();
    testTrackGroup.name = 'testTrackGroup';
    const trackPad = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.16, 4.4),
      utils.createMaterial({ color: '#111827', roughness: 0.78, metalness: 0.08 })
    );
    trackPad.position.set(0, 0.08, 0);
    trackPad.receiveShadow = true;

    const stripMat = utils.createMaterial({ color: '#FACC15', roughness: 0.45, metalness: 0.05 });
    const laneLeft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.02, 0.08), stripMat);
    laneLeft.position.set(0, 0.17, -1.75);
    const laneRight = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.02, 0.08), stripMat);
    laneRight.position.set(0, 0.17, 1.75);

    const coneMat = utils.createMaterial({
      color: '#F97316',
      emissive: '#EA580C',
      emissiveIntensity: 0.12,
      roughness: 0.42,
      metalness: 0.08,
    });
    const coneCollarMat = utils.createMaterial({ color: '#F8FAFC', roughness: 0.35, metalness: 0.05 });
    this.coneA = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 20), coneMat);
    this.coneA.position.set(1.6, 0.5, -0.52);
    this.coneA.castShadow = true;
    const coneABase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), coneMat);
    coneABase.position.set(1.6, 0.19, -0.52);
    const coneACollar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.14, 20), coneCollarMat);
    coneACollar.position.set(1.6, 0.52, -0.52);

    this.coneB = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 20), coneMat);
    this.coneB.position.set(3.2, 0.5, 0.65);
    this.coneB.castShadow = true;
    const coneBBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), coneMat);
    coneBBase.position.set(3.2, 0.19, 0.65);
    const coneBCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.14, 20), coneCollarMat);
    coneBCollar.position.set(3.2, 0.52, 0.65);

    testTrackGroup.add(trackPad, laneLeft, laneRight, this.coneA, coneABase, coneACollar, this.coneB, coneBBase, coneBCollar);
    utils.tagLayer(testTrackGroup, 'outer');
    wrapper.add(testTrackGroup);

    // 2. Car acrylic chassis decks & bumper (outer)
    const carChassisGroup = new THREE.Group();
    carChassisGroup.name = 'carChassisGroup';
    this.carChassisRig = new THREE.Group();

    const lowerDeck = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.08, 1.25),
      utils.createMaterial({
        color: '#1E293B',
        roughness: 0.2,
        metalness: 0.35,
        opacity: 0.88,
        doubleSided: true,
      })
    );
    lowerDeck.position.set(-0.85, 0.52, 0);
    lowerDeck.castShadow = true;

    const upperCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.07, 1.15),
      utils.createMaterial({
        color: '#0F172A',
        roughness: 0.12,
        metalness: 0.22,
        opacity: 0.42,
        doubleSided: true,
      })
    );
    upperCanopy.position.set(-0.85, 0.98, 0);

    const frontBumper = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 1.32),
      utils.createMaterial({ color: '#F59E0B', roughness: 0.38, metalness: 0.2 })
    );
    frontBumper.position.set(0.28, 0.56, 0);

    const standoffMat = utils.createMaterial({ color: '#D97706', roughness: 0.25, metalness: 0.88 });
    for (const [sx, sz] of [[-1.7, -0.48], [-1.7, 0.48], [-0.02, -0.48], [-0.02, 0.48]]) {
      const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 6), standoffMat);
      standoff.position.set(sx, 0.75, sz);
      this.carChassisRig.add(standoff);
    }

    this.carChassisRig.add(lowerDeck, upperCanopy, frontBumper);
    carChassisGroup.add(this.carChassisRig);
    utils.tagLayer(carChassisGroup, 'outer');
    wrapper.add(carChassisGroup);

    // 3. Arduino Uno, L298N H-bridge driver, battery pack & harness (internal)
    const electronicsGroup = new THREE.Group();
    electronicsGroup.name = 'electronicsDeckGroup';
    this.electronicsRig = new THREE.Group();

    const arduinoBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.08, 0.55),
      utils.createMaterial({ color: '#0284C7', roughness: 0.35, metalness: 0.28 })
    );
    arduinoBoard.position.set(-0.55, 1.04, 0);

    const usbPort = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.14),
      utils.createMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.92 })
    );
    usbPort.position.set(-0.88, 1.1, -0.14);

    const l298nDriver = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.1, 0.46),
      utils.createMaterial({ color: '#DC2626', roughness: 0.36, metalness: 0.35 })
    );
    l298nDriver.position.set(-1.35, 1.04, 0);

    const heatsink = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.26),
      utils.createMaterial({ color: '#0F172A', roughness: 0.3, metalness: 0.85 })
    );
    heatsink.position.set(-1.42, 1.18, 0);

    const terminalBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 0.32),
      utils.createMaterial({ color: '#2563EB', roughness: 0.42, metalness: 0.1 })
    );
    terminalBlock.position.set(-1.18, 1.12, 0);

    const batteryPack = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.2, 0.5),
      utils.createMaterial({ color: '#111827', roughness: 0.6, metalness: 0.15 })
    );
    batteryPack.position.set(-0.95, 0.68, 0);

    const wireColors = ['#EF4444', '#FACC15', '#22C55E', '#38BDF8'];
    wireColors.forEach((wc, idx) => {
      const zOff = -0.15 + idx * 0.1;
      const arch = utils.createTube(
        [
          [-0.55, 1.08, zOff],
          [-0.9, 1.38 + (idx % 2) * 0.08, zOff * 1.1],
          [-1.22, 1.12, zOff * 0.8],
        ],
        0.016,
        utils.createMaterial({ color: wc, roughness: 0.32, metalness: 0.12 })
      );
      this.electronicsRig.add(arch);
    });

    this.electronicsRig.add(arduinoBoard, usbPort, l298nDriver, heatsink, terminalBlock, batteryPack);
    electronicsGroup.add(this.electronicsRig);
    utils.tagLayer(electronicsGroup, 'internal');
    wrapper.add(electronicsGroup);

    // 4. 4 treaded wheels & yellow BO geared motors (outer)
    const wheelsSteerGroup = new THREE.Group();
    wheelsSteerGroup.name = 'wheelsSteerGroup';
    this.wheelsRig = new THREE.Group();

    const tireMat = utils.createMaterial({ color: '#0F172A', roughness: 0.78, metalness: 0.08 });
    const hubMat = utils.createMaterial({ color: '#475569', roughness: 0.28, metalness: 0.82 });
    const wheelPositions: Array<[number, number]> = [
      [-0.15, -0.76],
      [-0.15, 0.76],
      [-1.55, -0.76],
      [-1.55, 0.76],
    ];
    for (const [wx, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.2, 24),
        tireMat
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.48, wz);
      wheel.castShadow = true;

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 16), hubMat);
      wheel.add(hub);

      this.wheelsRig.add(wheel);
      this.wheels.push(wheel);
    }

    const motorMat = utils.createMaterial({ color: '#FACC15', roughness: 0.4, metalness: 0.12 });
    const motorL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), motorMat);
    motorL.position.set(-1.55, 0.48, -0.46);
    const motorR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), motorMat);
    motorR.position.set(-1.55, 0.48, 0.46);
    this.wheelsRig.add(motorL, motorR);

    wheelsSteerGroup.add(this.wheelsRig);
    utils.tagLayer(wheelsSteerGroup, 'outer');
    wrapper.add(wheelsSteerGroup);

    // 5. SG90 ultrasonic turret & sonar echo beam (outer + field)
    const sonarFieldGroup = new THREE.Group();
    sonarFieldGroup.name = 'sonarFieldGroup';
    this.turretRig = new THREE.Group();
    this.servoHead = new THREE.Group();
    this.servoHead.position.set(0.18, 1.24, 0);

    const servoMount = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.22),
      utils.createMaterial({ color: '#2563EB', roughness: 0.35, metalness: 0.15 })
    );
    servoMount.position.set(-0.06, -0.1, 0);

    const ultrasonicPcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.28, 0.56),
      utils.createMaterial({ color: '#1D4ED8', roughness: 0.4, metalness: 0.22 })
    );
    ultrasonicPcb.position.set(0.06, 0.08, 0);

    const eyeMat = utils.createMaterial({
      texture: 'polished_chrome',
      roughness: 0.18,
      metalness: 0.9,
    });
    const eyeL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 18), eyeMat);
    eyeL.rotation.z = Math.PI / 2;
    eyeL.position.set(0.16, 0.08, -0.14);

    const eyeR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 18), eyeMat);
    eyeR.rotation.z = Math.PI / 2;
    eyeR.position.set(0.16, 0.08, 0.14);

    this.servoHead.add(servoMount, ultrasonicPcb, eyeL, eyeR);
    this.turretRig.add(this.servoHead);
    utils.tagLayer(this.turretRig, 'outer');

    this.fieldRig = new THREE.Group();
    this.sonarMat = utils.createMaterial({
      color: '#10B981',
      emissive: '#10B981',
      emissiveIntensity: 0.35,
      roughness: 0.2,
      opacity: 0.22,
      doubleSided: true,
    });
    this.sonarCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 2.0, 24, 1, true),
      this.sonarMat
    );
    this.sonarCone.rotation.z = Math.PI / 2;
    this.sonarCone.position.set(1.26, 1.32, 0);

    this.sonarPings = utils.createParticleFlow(54, {
      origin: [0.4, 1.32, 0],
      direction: [1.0, -0.05, 0],
      spread: 0.4,
      speed: 1.35,
      size: 0.046,
      colorStart: '#10B981',
      colorEnd: '#38BDF8',
      linkedParam: 'cruiseSpeed',
    });
    wrapper.remove(this.sonarPings);
    this.fieldRig.add(this.sonarCone, this.sonarPings);
    utils.tagLayer(this.fieldRig, 'field');

    sonarFieldGroup.add(this.turretRig, this.fieldRig);
    wrapper.add(sonarFieldGroup);

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    this.elapsed += dt;
    const speedPct = THREE.MathUtils.clamp(params.cruiseSpeed ?? 70, 25, 100);
    const stopCm = THREE.MathUtils.clamp(params.stopThresholdCm ?? 28, 12, 55);
    const scanDeg = THREE.MathUtils.clamp(params.scanAngleDeg ?? 55, 20, 80);
    const density = THREE.MathUtils.clamp(params.obstacleDensity ?? 1.0, 0.5, 2.0);

    const speedMps = (speedPct / 100) * 1.85;
    const trackSpan = 5.4;
    const scrollA = ((this.elapsed * speedMps * density) % trackSpan);
    const scrollB = ((this.elapsed * speedMps * density + trackSpan * 0.5) % trackSpan);
    this.coneA.position.x = 2.7 - scrollA;
    this.coneB.position.x = 2.7 - scrollB;

    // Nearest obstacle ahead of car bumper (x = 0.28)
    const distA = this.coneA.position.x - 0.28;
    const distB = this.coneB.position.x - 0.28;
    const nearestAhead = Math.min(
      distA > -0.3 ? distA : 9,
      distB > -0.3 ? distB : 9
    );
    const nearestCm = Math.max(8, nearestAhead * 26);
    const avoidanceActive = nearestCm <= stopCm;

    // Smooth lateral avoidance weave around cones
    const carZ = Math.sin(this.elapsed * speedMps * 1.2) * 0.72;
    const carYaw = -Math.cos(this.elapsed * speedMps * 1.2) * 0.22;

    for (const rig of [
      this.carChassisRig,
      this.electronicsRig,
      this.wheelsRig,
      this.turretRig,
      this.fieldRig,
    ]) {
      rig.position.z = carZ;
      rig.rotation.y = carYaw;
    }

    const scanRad = THREE.MathUtils.degToRad(scanDeg);
    this.servoHead.rotation.y = avoidanceActive
      ? Math.sin(this.elapsed * 5.2) * scanRad
      : Math.sin(this.elapsed * 1.5) * scanRad * 0.35;

    for (const w of this.wheels) {
      w.rotation.y -= dt * speedMps * (avoidanceActive ? 1.6 : 4.2);
    }

    this.sonarCone.visible = showVectors;
    this.sonarPings.visible = showTrails;
    const beamHex = avoidanceActive ? 0xf59e0b : 0x10b981;
    this.sonarMat.color.setHex(beamHex);
    this.sonarMat.emissive.setHex(beamHex);
    this.sonarMat.emissiveIntensity = avoidanceActive ? 0.55 : 0.3;

    for (const u of this.particleUpdaters) {
      u(dt, this.elapsed, params);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.5 * 1.15 * speedMps * speedMps).toFixed(2)),
      kineticUnit: 'J',
      velocity: Number((avoidanceActive ? speedMps * 0.45 : speedMps).toFixed(2)),
      velocityUnit: 'm/s',
      forceMagnitude: Number((avoidanceActive ? 4.8 : 2.1).toFixed(2)),
      forceUnit: 'N',
      customMetricLabel: 'Ultrasonic Range',
      customMetricValue: Number(Math.min(180, nearestCm).toFixed(1)),
      customMetricUnit: 'cm',
    };
  }
}
