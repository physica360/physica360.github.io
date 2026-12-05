import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

const _phColor = new THREE.Color();
const _acidColor = new THREE.Color('#EF4444');
const _neutralColor = new THREE.Color('#8B5CF6');
const _baseColor = new THREE.Color('#14B8A6');

export class AcidBasePhSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private stirBar: THREE.Mesh;
  private indicatorFluid: THREE.Mesh;
  private fluidMat: THREE.MeshPhysicalMaterial;
  private titrantColumn: THREE.Mesh;
  private stopcockHandle: THREE.Mesh;
  private phGlowMat: THREE.MeshPhysicalMaterial;
  private droplets: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'AcidBasePhWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // 1. Retort stand & clamp assembly (grounded at y = 0)
    const standGroup = new THREE.Group();
    standGroup.name = 'standAndBaseGroup';
    const retortBase = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.24, 2.6),
      utils.createMaterial({ color: '#1E293B', roughness: 0.52, metalness: 0.45 })
    );
    retortBase.position.set(0, 0.12, 0);
    retortBase.receiveShadow = true;

    const retortRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 4.0, 20),
      utils.createMaterial({
        texture: 'polished_chrome',
        roughness: 0.12,
        metalness: 0.94,
      })
    );
    retortRod.position.set(-0.85, 2.24, -0.35);
    retortRod.castShadow = true;

    const clampArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.09, 0.12),
      utils.createMaterial({
        texture: 'brushed_metal',
        roughness: 0.28,
        metalness: 0.85,
      })
    );
    clampArm.position.set(-0.42, 3.25, -0.18);
    clampArm.rotation.y = -0.38;

    const clampJaws = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.035, 12, 24),
      utils.createMaterial({ color: '#94A3B8', roughness: 0.26, metalness: 0.85 })
    );
    clampJaws.rotation.x = Math.PI / 2;
    clampJaws.position.set(0, 3.25, 0);

    standGroup.add(retortBase, retortRod, clampArm, clampJaws);
    utils.tagLayer(standGroup, 'outer');
    wrapper.add(standGroup);

    // 2. Magnetic stirrer housing & spinning PTFE bar
    const stirrerGroup = new THREE.Group();
    stirrerGroup.name = 'stirrerUnitGroup';
    const stirrerHousing = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.34, 1.45),
      utils.createMaterial({ color: '#CBD5E1', roughness: 0.36, metalness: 0.12 })
    );
    stirrerHousing.position.set(0, 0.41, 0);
    stirrerHousing.castShadow = true;
    utils.tagLayer(stirrerHousing, 'outer');

    const stirrerPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.05, 28),
      utils.createMaterial({
        texture: 'brushed_metal',
        roughness: 0.24,
        metalness: 0.85,
      })
    );
    stirrerPlate.position.set(0, 0.605, 0);
    utils.tagLayer(stirrerPlate, 'outer');

    this.stirBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.42, 14),
      utils.createMaterial({ color: '#F8FAFC', roughness: 0.2, metalness: 0.05 })
    );
    this.stirBar.rotation.z = Math.PI / 2;
    this.stirBar.position.set(0, 0.72, 0);
    utils.tagLayer(this.stirBar, 'internal');

    stirrerGroup.add(stirrerHousing, stirrerPlate, this.stirBar);
    wrapper.add(stirrerGroup);

    // 3. Erlenmeyer flask & pH-reactive indicator fluid
    const flaskGroup = new THREE.Group();
    flaskGroup.name = 'flaskAndFluidGroup';
    const glassMat = utils.createMaterial({
      color: '#E0F2FE',
      roughness: 0.06,
      metalness: 0.04,
      transmission: 0.5,
      thickness: 0.4,
      opacity: 0.38,
      doubleSided: true,
    });
    const reactionFlask = utils.createLathe(
      [
        [0.02, 0],
        [0.62, 0],
        [0.62, 0.18],
        [0.22, 1.05],
        [0.22, 1.35],
        [0.28, 1.42],
      ],
      32,
      glassMat
    );
    reactionFlask.position.set(0, 0.63, 0);
    utils.tagLayer(reactionFlask, 'outer');

    this.fluidMat = utils.createMaterial({
      color: '#EF4444',
      emissive: '#EF4444',
      emissiveIntensity: 0.2,
      roughness: 0.14,
      metalness: 0.05,
      opacity: 0.82,
      doubleSided: true,
    });
    this.indicatorFluid = utils.createLathe(
      [
        [0.01, 0],
        [0.56, 0],
        [0.56, 0.15],
        [0.34, 0.68],
        [0.01, 0.68],
      ],
      28,
      this.fluidMat
    );
    this.indicatorFluid.position.set(0, 0.65, 0);
    utils.tagLayer(this.indicatorFluid, 'internal');

    flaskGroup.add(reactionFlask, this.indicatorFluid);
    wrapper.add(flaskGroup);

    // 4. Syringe burette, titrant column & pH color reference rack
    const buretteGroup = new THREE.Group();
    buretteGroup.name = 'buretteAssemblyGroup';
    const buretteGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 1.75, 24),
      glassMat
    );
    buretteGlass.position.set(0, 3.25, 0);
    utils.tagLayer(buretteGlass, 'outer');

    const buretteTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.32, 20),
      glassMat
    );
    buretteTip.rotation.x = Math.PI;
    buretteTip.position.set(0, 2.24, 0);
    utils.tagLayer(buretteTip, 'outer');

    this.stopcockHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.055, 0.07),
      utils.createMaterial({ color: '#06B6D4', roughness: 0.3, metalness: 0.2 })
    );
    this.stopcockHandle.position.set(0, 2.48, 0.09);
    utils.tagLayer(this.stopcockHandle, 'outer');

    this.titrantColumn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 1.5, 18),
      utils.createMaterial({
        color: '#BAE6FD',
        roughness: 0.15,
        opacity: 0.72,
        doubleSided: true,
      })
    );
    this.titrantColumn.position.set(0, 3.2, 0);
    utils.tagLayer(this.titrantColumn, 'internal');

    const rackBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.14, 0.65),
      utils.createMaterial({ color: '#334155', roughness: 0.48, metalness: 0.3 })
    );
    rackBase.position.set(1.45, 0.31, 0.25);
    utils.tagLayer(rackBase, 'outer');

    const refColors = ['#EF4444', '#8B5CF6', '#14B8A6'];
    refColors.forEach((hex, idx) => {
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.55, 18),
        utils.createMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.18,
          roughness: 0.16,
          opacity: 0.85,
          doubleSided: true,
        })
      );
      vial.position.set(1.05 + idx * 0.4, 0.65, 0.25);
      utils.tagLayer(vial, 'outer');
      buretteGroup.add(vial);
    });

    buretteGroup.add(
      buretteGlass,
      buretteTip,
      this.stopcockHandle,
      this.titrantColumn,
      rackBase
    );
    wrapper.add(buretteGroup);

    // 5. Falling titrant droplets & pH indicator glow ring (field)
    const dropletFlowGroup = new THREE.Group();
    dropletFlowGroup.name = 'dropletFlowGroup';
    this.droplets = utils.createParticleFlow(48, {
      origin: [0, 2.08, 0],
      direction: [0, -1, 0],
      spread: 0.04,
      speed: 1.8,
      gravity: 4.5,
      size: 0.042,
      colorStart: '#BAE6FD',
      colorEnd: '#38BDF8',
      linkedParam: 'dripRate',
    });
    wrapper.remove(this.droplets);

    this.phGlowMat = utils.createMaterial({
      color: '#EF4444',
      emissive: '#EF4444',
      emissiveIntensity: 0.16,
      roughness: 0.2,
      opacity: 0.55,
      doubleSided: true,
    });
    const phGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.032, 12, 36),
      this.phGlowMat
    );
    phGlowRing.rotation.x = Math.PI / 2;
    phGlowRing.position.set(0, 0.68, 0);

    dropletFlowGroup.add(this.droplets, phGlowRing);
    utils.tagLayer(dropletFlowGroup, 'field');
    wrapper.add(dropletFlowGroup);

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
    const baseMl = THREE.MathUtils.clamp(params.baseVolumeMl ?? 18, 0, 50);
    const acidM = THREE.MathUtils.clamp(params.acidStrength ?? 0.5, 0.1, 1.0);
    const dripRate = THREE.MathUtils.clamp(params.dripRate ?? 2.0, 0.5, 5.0);
    const stirRpm = THREE.MathUtils.clamp(params.stirSpeed ?? 180, 0, 400);

    // Sigmoidal titration pH curve centered at equivalence volume V_eq = 25 * (acidM / 0.5)
    const vEq = 25 * (acidM / 0.5);
    const delta = baseMl - vEq;
    const pH = THREE.MathUtils.clamp(
      7.0 + 4.8 * Math.tanh(delta * 0.24),
      1.6,
      12.4
    );

    if (pH < 7) {
      _phColor.copy(_acidColor).lerp(_neutralColor, THREE.MathUtils.clamp((pH - 2) / 5, 0, 1));
    } else {
      _phColor.copy(_neutralColor).lerp(_baseColor, THREE.MathUtils.clamp((pH - 7) / 4.5, 0, 1));
    }
    this.fluidMat.color.copy(_phColor);
    this.fluidMat.emissive.copy(_phColor);
    this.phGlowMat.color.copy(_phColor);
    this.phGlowMat.emissive.copy(_phColor);

    const fluidScaleY = 0.72 + (baseMl / 50) * 0.55;
    this.indicatorFluid.scale.y = fluidScaleY;

    const titrantRemaining = Math.max(0.12, 1 - baseMl / 55);
    this.titrantColumn.scale.y = titrantRemaining;
    this.titrantColumn.position.y = 2.45 + titrantRemaining * 0.75;

    this.stopcockHandle.rotation.z = THREE.MathUtils.mapLinear(dripRate, 0.5, 5.0, 0.2, 1.35);
    this.stirBar.rotation.y += dt * (stirRpm / 60) * Math.PI * 2;

    this.droplets.visible = showTrails;
    const ringChild = this.droplets.parent?.children[1];
    if (ringChild) ringChild.visible = showVectors;

    for (const u of this.particleUpdaters) {
      u(dt, this.elapsed, params);
    }

    const tempC = 22.5 + 3.8 * Math.exp(-Math.pow(delta / 8, 2));
    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number((0.008 * stirRpm).toFixed(2)),
      kineticUnit: 'J',
      velocity: Number((dripRate * 0.045).toFixed(3)),
      velocityUnit: 'm/s',
      forceMagnitude: Number(tempC.toFixed(1)),
      forceUnit: '°C',
      customMetricLabel: 'Solution pH',
      customMetricValue: Number(pH.toFixed(2)),
      customMetricUnit: 'pH',
    };
  }
}
