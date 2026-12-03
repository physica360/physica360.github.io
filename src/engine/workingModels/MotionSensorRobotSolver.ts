import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

export class MotionSensorRobotSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private targetPylon: THREE.Mesh;
  private targetHead: THREE.Mesh;
  private headPivot: THREE.Group;
  private conePivot: THREE.Group;
  private alertArmPivot: THREE.Group;
  private pirCone: THREE.Mesh;
  private coneMat: THREE.MeshPhysicalMaterial;
  private ledMat: THREE.MeshPhysicalMaterial;
  private alertParticles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'MotionSensorRobotWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // 1. Stage base & movable intruder target (grounded at y = 0)
    const stageBaseGroup = new THREE.Group();
    stageBaseGroup.name = 'stageBaseGroup';
    const testMat = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.16, 4.6),
      utils.createMaterial({ color: '#0F172A', roughness: 0.68, metalness: 0.12 })
    );
    testMat.position.set(0, 0.08, 0.4);
    testMat.receiveShadow = true;

    this.targetPylon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, 1.42, 22),
      utils.createMaterial({ color: '#F97316', roughness: 0.42, metalness: 0.15 })
    );
    this.targetPylon.position.set(0, 0.87, 1.8);
    this.targetPylon.castShadow = true;

    this.targetHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 20, 16),
      utils.createMaterial({ color: '#FDBA74', roughness: 0.4, metalness: 0.08 })
    );
    this.targetHead.position.set(0, 1.78, 1.8);
    this.targetHead.castShadow = true;

    stageBaseGroup.add(testMat, this.targetPylon, this.targetHead);
    utils.tagLayer(stageBaseGroup, 'outer');
    wrapper.add(stageBaseGroup);

    // 2. Robot legs, feet & translucent acrylic torso shell (outer)
    const robotBodyGroup = new THREE.Group();
    robotBodyGroup.name = 'robotBodyGroup';
    const footMat = utils.createMaterial({
      texture: 'brushed_metal',
      roughness: 0.3,
      metalness: 0.84,
    });
    const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.9), footMat);
    leftFoot.position.set(-0.52, 0.23, -0.75);
    leftFoot.castShadow = true;

    const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.9), footMat);
    rightFoot.position.set(0.52, 0.23, -0.75);
    rightFoot.castShadow = true;

    const legMat = utils.createMaterial({ color: '#334155', roughness: 0.35, metalness: 0.72 });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.28), legMat);
    leftLeg.position.set(-0.52, 0.72, -0.75);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.28), legMat);
    rightLeg.position.set(0.52, 0.72, -0.75);

    const torsoShell = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.15, 0.95),
      utils.createMaterial({
        color: '#1E293B',
        roughness: 0.18,
        metalness: 0.2,
        opacity: 0.45,
        doubleSided: true,
      })
    );
    torsoShell.position.set(0, 1.72, -0.75);
    robotBodyGroup.add(leftFoot, rightFoot, leftLeg, rightLeg, torsoShell);
    utils.tagLayer(robotBodyGroup, 'outer');
    wrapper.add(robotBodyGroup);

    // 3. Arduino Uno, battery pack, buzzer, neck servo & waving alert arm (internal)
    const electronicsGroup = new THREE.Group();
    electronicsGroup.name = 'electronicsCoreGroup';
    const arduinoBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.56, 0.12),
      utils.createMaterial({ color: '#0284C7', roughness: 0.42, metalness: 0.22 })
    );
    arduinoBoard.position.set(0, 1.62, -0.58);

    const batteryPack = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.34, 0.44),
      utils.createMaterial({ color: '#111827', roughness: 0.62, metalness: 0.1 })
    );
    batteryPack.position.set(0, 1.38, -0.92);

    const buzzer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.14, 20),
      utils.createMaterial({ color: '#0F172A', roughness: 0.4, metalness: 0.2 })
    );
    buzzer.rotation.x = Math.PI / 2;
    buzzer.position.set(-0.48, 2.02, -0.55);

    const neckServo = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.42, 0.24),
      utils.createMaterial({ color: '#2563EB', roughness: 0.35, metalness: 0.15 })
    );
    neckServo.position.set(0, 2.42, -0.75);

    this.alertArmPivot = new THREE.Group();
    this.alertArmPivot.position.set(0.88, 2.08, -0.75);
    const armMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.72, 0.16),
      utils.createMaterial({ color: '#94A3B8', roughness: 0.28, metalness: 0.75 })
    );
    armMesh.position.set(0, -0.28, 0);
    this.alertArmPivot.add(armMesh);

    electronicsGroup.add(arduinoBoard, batteryPack, buzzer, neckServo, this.alertArmPivot);
    utils.tagLayer(electronicsGroup, 'internal');
    wrapper.add(electronicsGroup);

    // 4. Panning sensor head & PIR Fresnel dome (outer)
    const sensorHeadGroup = new THREE.Group();
    sensorHeadGroup.name = 'sensorHeadGroup';
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 2.86, -0.75);

    const headBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.62, 0.72),
      utils.createMaterial({
        texture: 'brushed_metal',
        roughness: 0.28,
        metalness: 0.78,
      })
    );
    const pirDome = new THREE.Mesh(
      utils.sculptSphere(0.28, 28, 20),
      utils.createMaterial({
        color: '#F8FAFC',
        roughness: 0.24,
        metalness: 0.04,
        opacity: 0.88,
        doubleSided: true,
      })
    );
    pirDome.position.set(0, 0.02, 0.36);

    this.ledMat = utils.createMaterial({
      color: '#38BDF8',
      emissive: '#38BDF8',
      emissiveIntensity: 0.45,
      roughness: 0.18,
    });
    const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), this.ledMat);
    statusLed.position.set(0.32, 0.22, 0.36);

    this.headPivot.add(headBox, pirDome, statusLed);
    sensorHeadGroup.add(this.headPivot);
    utils.tagLayer(sensorHeadGroup, 'outer');
    wrapper.add(sensorHeadGroup);

    // 5. PIR detection zone cone & alert particles (field)
    const detectionFieldGroup = new THREE.Group();
    detectionFieldGroup.name = 'detectionFieldGroup';
    this.conePivot = new THREE.Group();
    this.conePivot.position.set(0, 2.86, -0.35);

    this.coneMat = utils.createMaterial({
      color: '#38BDF8',
      emissive: '#38BDF8',
      emissiveIntensity: 0.3,
      roughness: 0.2,
      opacity: 0.22,
      doubleSided: true,
    });
    this.pirCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 2.6, 28, 1, true),
      this.coneMat
    );
    this.pirCone.rotation.x = -Math.PI / 2;
    this.pirCone.position.set(0, -0.32, 1.3);
    this.conePivot.add(this.pirCone);

    this.alertParticles = utils.createParticleFlow(54, {
      origin: [0, 2.86, -0.35],
      direction: [0, -0.24, 1.2],
      spread: 0.55,
      speed: 1.7,
      size: 0.048,
      colorStart: '#38BDF8',
      colorEnd: '#F43F5E',
      linkedParam: 'alertIntensity',
    });
    wrapper.remove(this.alertParticles);

    detectionFieldGroup.add(this.conePivot, this.alertParticles);
    utils.tagLayer(detectionFieldGroup, 'field');
    wrapper.add(detectionFieldGroup);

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
    const targetDist = THREE.MathUtils.clamp(params.intruderDistance ?? 2.0, 0.6, 3.6);
    const detRange = THREE.MathUtils.clamp(params.detectionRange ?? 2.6, 1.0, 4.0);
    const sweepSpeed = THREE.MathUtils.clamp(params.servoSweepSpeed ?? 1.0, 0.2, 2.5);
    const alertInt = THREE.MathUtils.clamp(params.alertIntensity ?? 1.0, 0.3, 1.5);

    const targetX = Math.sin(this.elapsed * 0.9) * 0.72;
    const targetZ = -0.35 + targetDist * 0.72;
    this.targetPylon.position.set(targetX, 0.87, targetZ);
    this.targetHead.position.set(targetX, 1.78, targetZ);

    const targetAngle = Math.atan2(targetX, Math.max(0.2, targetZ + 0.75));
    const sweepAngle = Math.sin(this.elapsed * sweepSpeed * 1.4) * 0.65;
    const inRange = targetDist <= detRange;
    const angleDiff = Math.abs(sweepAngle - targetAngle);
    const detected = inRange && angleDiff < 0.55;

    const headYaw = detected ? targetAngle : sweepAngle;
    this.headPivot.rotation.y = headYaw;
    this.conePivot.rotation.y = headYaw;

    const coneScale = detRange / 2.6;
    this.pirCone.scale.set(coneScale, coneScale, coneScale);
    this.pirCone.position.z = 1.3 * coneScale;
    this.pirCone.visible = showVectors;

    const alertBlink = detected ? 0.5 + 0.5 * Math.sin(this.elapsed * 12) : 0;
    this.coneMat.color.setHex(detected ? 0xf43f5e : 0x38bdf8);
    this.coneMat.emissive.setHex(detected ? 0xf43f5e : 0x38bdf8);
    this.coneMat.emissiveIntensity = detected ? 0.45 * alertInt : 0.25;
    this.ledMat.color.setHex(detected ? 0xf43f5e : 0x38bdf8);
    this.ledMat.emissive.setHex(detected ? 0xf43f5e : 0x38bdf8);
    this.ledMat.emissiveIntensity = detected ? 0.35 + 0.45 * alertBlink : 0.35;

    this.alertArmPivot.rotation.z = detected
      ? 1.9 + Math.sin(this.elapsed * 10) * 0.45 * alertInt
      : 0.12;

    this.alertParticles.visible = showTrails;
    for (const u of this.particleUpdaters) {
      u(dt, this.elapsed, params);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((detected ? 2.4 * alertInt : 0.45 * sweepSpeed).toFixed(2)),
      kineticUnit: 'W',
      velocity: Number((sweepSpeed * 1.4).toFixed(2)),
      velocityUnit: 'rad/s',
      forceMagnitude: Number(targetDist.toFixed(2)),
      forceUnit: 'm',
      customMetricLabel: detected ? 'PIR State (ALERT)' : 'PIR State (SCAN)',
      customMetricValue: detected ? 1 : 0,
      customMetricUnit: 'HIGH/LOW',
    };
  }
}
