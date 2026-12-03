import * as THREE from 'three';
import type { TelemetrySnapshot } from '../../types/simulation';
import type { PhysicsSolver, SolverContext } from '../physicsSolvers';
import { createSculptUtils, type ParticleUpdater } from '../sculptUtils';

export class Co2HydrogenSolver implements PhysicsSolver {
  private particleUpdaters: ParticleUpdater[] = [];
  private voltageKnob: THREE.Mesh;
  private h2Headspace: THREE.Mesh;
  private catalystMat: THREE.MeshPhysicalMaterial;
  private h2Bubbles: THREE.InstancedMesh;
  private co2Bubbles: THREE.InstancedMesh;
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    const wrapper = new THREE.Group();
    wrapper.name = 'Co2HydrogenWrapper';
    ctx.root.add(wrapper);

    const utils = createSculptUtils(wrapper, this.particleUpdaters, ctx.maxAnisotropy);

    // 1. Lab bench plinth & DC power unit (grounded at y = 0)
    const labBenchGroup = new THREE.Group();
    labBenchGroup.name = 'labBenchGroup';
    const benchPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.26, 2.8),
      utils.createMaterial({
        color: '#1E293B',
        roughness: 0.55,
        metalness: 0.22,
      })
    );
    benchPlinth.position.set(0, 0.13, 0);
    benchPlinth.receiveShadow = true;

    const dcSupplyBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.78, 1.1),
      utils.createMaterial({
        texture: 'brushed_metal',
        roughness: 0.3,
        metalness: 0.8,
      })
    );
    dcSupplyBox.position.set(2.15, 0.65, 0);
    dcSupplyBox.castShadow = true;

    this.voltageKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20),
      utils.createMaterial({
        color: '#F59E0B',
        roughness: 0.24,
        metalness: 0.9,
      })
    );
    this.voltageKnob.rotation.x = Math.PI / 2;
    this.voltageKnob.position.set(2.15, 0.72, 0.58);
    labBenchGroup.add(benchPlinth, dcSupplyBox, this.voltageKnob);
    utils.tagLayer(labBenchGroup, 'outer');
    wrapper.add(labBenchGroup);

    // 2. CO2 source Erlenmeyer flask & delivery tube (outer + internal acid mix)
    const co2FlaskGroup = new THREE.Group();
    co2FlaskGroup.name = 'co2FlaskGroup';
    const glassMat = utils.createMaterial({
      color: '#E0F2FE',
      roughness: 0.08,
      metalness: 0.04,
      transmission: 0.45,
      thickness: 0.5,
      opacity: 0.42,
      doubleSided: true,
    });
    const erlenmeyerFlask = utils.createLathe(
      [
        [0.02, 0],
        [0.68, 0],
        [0.68, 0.18],
        [0.26, 1.1],
        [0.24, 1.52],
        [0.3, 1.58],
      ],
      32,
      glassMat
    );
    erlenmeyerFlask.position.set(-2.1, 0.26, 0);
    utils.tagLayer(erlenmeyerFlask, 'outer');

    const acidMixture = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.61, 0.56, 24),
      utils.createMaterial({
        color: '#0EA5E9',
        roughness: 0.16,
        metalness: 0.05,
        opacity: 0.76,
        doubleSided: true,
      })
    );
    acidMixture.position.set(-2.1, 0.56, 0);
    utils.tagLayer(acidMixture, 'internal');

    const rubberStopper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.22, 20),
      utils.createMaterial({ color: '#0F172A', roughness: 0.78, metalness: 0.05 })
    );
    rubberStopper.position.set(-2.1, 1.78, 0);
    utils.tagLayer(rubberStopper, 'outer');

    const co2Tube = utils.createTube(
      [
        [-2.1, 1.88, 0],
        [-1.75, 2.42, 0],
        [-0.95, 2.38, 0],
        [-0.45, 1.95, 0],
        [-0.45, 0.74, 0],
      ],
      0.052,
      utils.createMaterial({
        color: '#94A3B8',
        roughness: 0.28,
        metalness: 0.1,
        opacity: 0.85,
        doubleSided: true,
      })
    );
    utils.tagLayer(co2Tube, 'outer');
    co2FlaskGroup.add(erlenmeyerFlask, acidMixture, rubberStopper, co2Tube);
    wrapper.add(co2FlaskGroup);

    // 3. Acrylic electrolysis tank & dual inverted gas burettes
    const electrolysisTankGroup = new THREE.Group();
    electrolysisTankGroup.name = 'electrolysisTankGroup';
    const acrylicTank = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.65, 1.35),
      glassMat
    );
    acrylicTank.position.set(0, 1.085, 0);
    utils.tagLayer(acrylicTank, 'outer');

    const electrolyteFluid = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 1.26, 1.24),
      utils.createMaterial({
        color: '#0284C7',
        roughness: 0.14,
        metalness: 0.05,
        opacity: 0.36,
        doubleSided: true,
      })
    );
    electrolyteFluid.position.set(0, 0.9, 0);
    utils.tagLayer(electrolyteFluid, 'internal');

    const tankLid = new THREE.Mesh(
      new THREE.BoxGeometry(2.02, 0.12, 1.48),
      utils.createMaterial({ color: '#0F172A', roughness: 0.38, metalness: 0.62 })
    );
    tankLid.position.set(0, 1.96, 0);
    tankLid.castShadow = true;
    utils.tagLayer(tankLid, 'outer');

    const buretteProfile: Array<[number, number]> = [
      [0.22, 0],
      [0.2, 1.45],
      [0.14, 1.62],
      [0.01, 1.68],
    ];
    const cathodeTube = utils.createLathe(buretteProfile, 24, glassMat);
    cathodeTube.position.set(-0.42, 2.02, 0);
    utils.tagLayer(cathodeTube, 'outer');

    const anodeTube = utils.createLathe(buretteProfile, 24, glassMat);
    anodeTube.position.set(0.42, 2.02, 0);
    utils.tagLayer(anodeTube, 'outer');

    this.h2Headspace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 1.0, 20),
      utils.createMaterial({
        color: '#67E8F9',
        emissive: '#22D3EE',
        emissiveIntensity: 0.35,
        roughness: 0.15,
        opacity: 0.55,
        doubleSided: true,
      })
    );
    this.h2Headspace.position.set(-0.42, 3.15, 0);
    utils.tagLayer(this.h2Headspace, 'internal');

    electrolysisTankGroup.add(
      acrylicTank,
      electrolyteFluid,
      tankLid,
      cathodeTube,
      anodeTube,
      this.h2Headspace
    );
    wrapper.add(electrolysisTankGroup);

    // 4. Electrodes, nickel catalyst mesh & alligator leads (internal)
    const electrodesGroup = new THREE.Group();
    electrodesGroup.name = 'electrodesCatalystGroup';
    const cathodeRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.32, 18),
      utils.createMaterial({
        texture: 'polished_chrome',
        roughness: 0.12,
        metalness: 0.95,
      })
    );
    cathodeRod.position.set(-0.42, 1.16, 0);

    const anodeRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.32, 18),
      utils.createMaterial({ color: '#1F2937', roughness: 0.65, metalness: 0.32 })
    );
    anodeRod.position.set(0.42, 1.16, 0);

    this.catalystMat = utils.createMaterial({
      color: '#34D399',
      emissive: '#10B981',
      emissiveIntensity: 0.25,
      roughness: 0.24,
      metalness: 0.88,
      wireframe: true,
    });
    const nickelMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.26, 20, 4),
      this.catalystMat
    );
    nickelMesh.position.set(0, 0.9, 0);

    const cathodeLead = utils.createTube(
      [
        [-0.42, 1.98, 0],
        [0.45, 2.25, 0.38],
        [1.6, 0.92, 0.26],
      ],
      0.036,
      utils.createMaterial({ color: '#0F172A', roughness: 0.5, metalness: 0.15 })
    );
    const anodeLead = utils.createTube(
      [
        [0.42, 1.98, 0],
        [1.0, 2.2, -0.38],
        [1.6, 0.92, -0.26],
      ],
      0.036,
      utils.createMaterial({ color: '#DC2626', roughness: 0.45, metalness: 0.15 })
    );

    electrodesGroup.add(cathodeRod, anodeRod, nickelMesh, cathodeLead, anodeLead);
    utils.tagLayer(electrodesGroup, 'internal');
    wrapper.add(electrodesGroup);

    // 5. H2 & CO2 bubble streams (field)
    const bubbleFlowGroup = new THREE.Group();
    bubbleFlowGroup.name = 'bubbleFlowGroup';
    this.h2Bubbles = utils.createParticleFlow(72, {
      origin: [-0.42, 0.72, 0],
      direction: [0, 1.4, 0],
      spread: 0.22,
      speed: 1.5,
      size: 0.046,
      colorStart: '#67E8F9',
      colorEnd: '#22D3EE',
      linkedParam: 'cellVoltage',
    });
    this.co2Bubbles = utils.createParticleFlow(48, {
      origin: [-0.45, 0.65, 0],
      direction: [0.35, 0.95, 0],
      spread: 0.2,
      speed: 1.1,
      size: 0.04,
      colorStart: '#A7F3D0',
      colorEnd: '#10B981',
      linkedParam: 'co2FeedRate',
    });
    wrapper.remove(this.h2Bubbles);
    wrapper.remove(this.co2Bubbles);
    bubbleFlowGroup.add(this.h2Bubbles, this.co2Bubbles);
    utils.tagLayer(bubbleFlowGroup, 'field');
    wrapper.add(bubbleFlowGroup);

    this.reset(ctx.spec.initialParams);
  }

  reset(params: Record<string, number>): void {
    this.elapsed = 0;
    this.update(0, params, true, true);
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    this.elapsed += dt;
    const voltage = THREE.MathUtils.clamp(params.cellVoltage ?? 6.0, 2.0, 12.0);
    const co2Feed = THREE.MathUtils.clamp(params.co2FeedRate ?? 45, 10, 100);
    const catalyst = THREE.MathUtils.clamp(params.catalystActivity ?? 1.2, 0.4, 2.0);
    const conc = THREE.MathUtils.clamp(params.electrolyteConc ?? 1.0, 0.2, 2.0);

    const overpotential = Math.max(0, voltage - 1.48);
    const currentA = overpotential * catalyst * (0.35 + 0.55 * conc) * 0.42;
    const h2RateMlMin = currentA * 7.45 * (1 + co2Feed * 0.002);
    const powerW = voltage * currentA;

    this.voltageKnob.rotation.z = -THREE.MathUtils.mapLinear(voltage, 2, 12, -1.2, 1.2);
    this.catalystMat.emissiveIntensity = THREE.MathUtils.clamp(
      0.12 + (overpotential / 10.5) * catalyst * 0.35,
      0.08,
      0.82
    );

    const fillRatio = THREE.MathUtils.clamp(
      0.22 + (h2RateMlMin / 90) * 0.55 + Math.sin(this.elapsed * 1.4) * 0.03,
      0.15,
      0.95
    );
    this.h2Headspace.scale.y = fillRatio;
    this.h2Headspace.position.y = 3.55 - fillRatio * 0.5;

    this.h2Bubbles.visible = showTrails;
    this.co2Bubbles.visible = showTrails;
    for (const u of this.particleUpdaters) {
      u(dt, this.elapsed, params);
    }

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: Number(powerW.toFixed(2)),
      kineticUnit: 'W',
      velocity: Number((h2RateMlMin * 0.018).toFixed(3)),
      velocityUnit: 'm/s',
      forceMagnitude: Number(currentA.toFixed(2)),
      forceUnit: 'A',
      customMetricLabel: 'H₂ Yield Rate',
      customMetricValue: Number(h2RateMlMin.toFixed(1)),
      customMetricUnit: 'mL/min',
    };
  }
}
