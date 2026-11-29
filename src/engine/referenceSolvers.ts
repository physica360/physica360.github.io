import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';
import { createPolishedWoodTexture } from './proceduralTextures';

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

/* ============================================================================
 * 1. REALISTIC NEWTON'S CRADLE SOLVER (Matching Reference Image 1)
 * Rich beveled mahogany wood base, curved chrome steel tubular gantry arches,
 * dual V-shaped nylon strings, and 5 mirror-polished chrome collision spheres.
 * ==========================================================================*/
export class NewtonsCradleSolver implements PhysicsSolver {
  private balls: THREE.Mesh[] = [];
  private strings: THREE.Line[] = [];
  private ballAngles = [0, 0, 0, 0, 0];
  private ballVelocities = [0, 0, 0, 0, 0];
  private stringLength = 3.6;
  private ballRadius = 0.42;
  private ballSpacing = 0.85;
  private g = 9.81;

  constructor(ctx: SolverContext) {
    const woodTex = createPolishedWoodTexture(ctx.maxAnisotropy);

    // 1. Polished Cherry/Mahogany Wood Base Block with Beveled Chamfers
    const baseGeo = new THREE.BoxGeometry(7.2, 0.75, 4.6);
    const baseMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.28,
      metalness: 0.05,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.38;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    ctx.root.add(baseMesh);

    // Beveled wood trim rim
    const rimGeo = new THREE.BoxGeometry(7.35, 0.12, 4.75);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x3d170e,
      roughness: 0.35,
      metalness: 0.1,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = 0.74;
    ctx.root.add(rimMesh);

    // 2. Chrome-Plated Stainless Steel Suspension Frame (U-shaped tubular arches)
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xFAFAFA,
      roughness: 0.08,
      metalness: 0.98,
    });

    // Front & Back arched rectangular steel uprights
    const zOffsets = [1.85, -1.85];
    for (const z of zOffsets) {
      // Upright left post
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 20), chromeMat);
      postL.position.set(-2.8, 2.95, z);
      postL.castShadow = true;
      ctx.root.add(postL);

      // Upright right post
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 20), chromeMat);
      postR.position.set(2.8, 2.95, z);
      postR.castShadow = true;
      ctx.root.add(postR);

      // Top horizontal crossbar with rounded corner elbows
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.6, 20), chromeMat);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 5.25, z);
      topBar.castShadow = true;
      ctx.root.add(topBar);

      // Brass mounting collars on wood base
      for (const x of [-2.8, 2.8]) {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 16), chromeMat);
        collar.position.set(x, 0.82, z);
        ctx.root.add(collar);
      }
    }

    // 3. Mirror-Polished Chrome Steel Collision Spheres (5 balls)
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0xF8F8FA,
      roughness: 0.04,
      metalness: 0.98,
    });

    const stringMat = new THREE.LineBasicMaterial({
      color: 0xE2E8F0,
      transparent: true,
      opacity: 0.85,
    });

    for (let i = 0; i < 5; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(this.ballRadius, 36, 28), ballMat);
      ball.castShadow = true;
      ball.receiveShadow = true;
      ctx.root.add(ball);
      this.balls.push(ball);

      // Dual suspension strings forming an inverted 'V'
      const strGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 5.25, 1.85),
        new THREE.Vector3(0, 1.65, 0),
        new THREE.Vector3(0, 5.25, -1.85),
      ]);
      const strLine = new THREE.Line(strGeo, stringMat);
      ctx.root.add(strLine);
      this.strings.push(strLine);
    }

    this.reset(ctx.spec.initialParams);
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const substeps = 8;
    const sdt = Math.min(0.03, dt) / substeps;
    const damping = Math.pow(params.damping ?? 0.998, sdt);

    for (let step = 0; step < substeps; step++) {
      // 1. Natural pendulum gravity acceleration: alpha = -(g/L)*sin(theta)
      for (let i = 0; i < 5; i++) {
        const acc = -(this.g / this.stringLength) * Math.sin(this.ballAngles[i]);
        this.ballVelocities[i] += acc * sdt;
        this.ballVelocities[i] *= damping;
        this.ballAngles[i] += this.ballVelocities[i] * sdt;
      }

      // 2. Elastic Momentum Transfer Collisions between adjacent balls
      for (let i = 0; i < 4; i++) {
        if (this.ballAngles[i] > this.ballAngles[i + 1]) {
          // Instant momentum transfer
          const vTemp = this.ballVelocities[i];
          this.ballVelocities[i] = this.ballVelocities[i + 1];
          this.ballVelocities[i + 1] = vTemp;

          // Prevent overlap penetration
          const avgAngle = (this.ballAngles[i] + this.ballAngles[i + 1]) / 2;
          this.ballAngles[i] = avgAngle - 0.0001;
          this.ballAngles[i + 1] = avgAngle + 0.0001;
        }
      }
    }

    // 3. Update Visual Scene Coordinates
    for (let i = 0; i < 5; i++) {
      const pivotX = (i - 2) * this.ballSpacing;
      const pivotY = 5.25;
      const angle = this.ballAngles[i];

      const bx = pivotX + Math.sin(angle) * this.stringLength;
      const by = pivotY - Math.cos(angle) * this.stringLength;
      const bz = 0;

      this.balls[i].position.set(bx, by, bz);

      // Update Inverted V-Strings
      const strPos = this.strings[i].geometry.attributes.position as THREE.BufferAttribute;
      strPos.setXYZ(0, pivotX, pivotY, 1.85);
      strPos.setXYZ(1, bx, by + this.ballRadius * 0.95, bz);
      strPos.setXYZ(2, pivotX, pivotY, -1.85);
      strPos.needsUpdate = true;
    }

    const leadAngleDeg = (this.ballAngles[0] * (180 / Math.PI)).toFixed(1);
    const leadVelNum = Math.abs(this.ballVelocities[0]);

    return {
      time: performance.now() / 1000,
      kineticEnergy: 0.5 * 0.42 * leadVelNum * leadVelNum,
      kineticUnit: 'J',
      velocity: leadVelNum,
      velocityUnit: 'm/s',
      forceMagnitude: 9.81 * Math.sin(Math.abs(this.ballAngles[0])),
      forceUnit: 'N',
      readoutA: { label: 'Deflection Angle', value: `${leadAngleDeg}°` },
      readoutB: { label: 'Transfer Velocity', value: `${leadVelNum.toFixed(2)} m/s` },
      statusText: 'Elastic Collision: Conservation of Linear Momentum & Kinetic Energy',
    };
  }

  reset(params: Record<string, number>): void {
    const initDeg = params.releaseAngle ?? -38;
    const rad = (initDeg * Math.PI) / 180;
    this.ballAngles = [rad, 0, 0, 0, 0];
    this.ballVelocities = [0, 0, 0, 0, 0];
  }
}

/* ============================================================================
 * 2. REALISTIC CYCLOTRON PARTICLE ACCELERATOR (Matching Reference Image 2)
 * Dual hollow D-electrodes ("Dees"), massive upper & lower electromagnetic
 * pole pieces with red/copper solenoid windings, vertical yellow magnetic
 * field lines, spiral violet proton beam, and blue coolant conduit pipes!
 * ==========================================================================*/
export class CyclotronAcceleratorSolver implements PhysicsSolver {
  private ionParticles: THREE.InstancedMesh;
  private readonly ionCount = 42;
  private particlePhase = new Float32Array(42);
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    // 1. Upper & Lower Cylindrical Electromagnets with Copper Solenoids
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x27272A,
      roughness: 0.42,
      metalness: 0.85,
    });

    const coilCopperMat = new THREE.MeshStandardMaterial({
      color: 0xB45309, // Rich electromagnetic copper wire
      roughness: 0.25,
      metalness: 0.92,
    });

    const yPoles = [3.8, -1.6];
    for (const yp of yPoles) {
      // Solid steel magnet pole cylinder
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.4, 36), poleMat);
      pole.position.y = yp;
      pole.castShadow = true;
      ctx.root.add(pole);

      // Wound copper wire solenoid rings (10 turns per pole)
      for (let t = 0; t < 6; t++) {
        const ringY = yp - 0.5 + t * 0.2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.08, 12, 48), coilCopperMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ringY;
        ctx.root.add(ring);
      }
    }

    // 2. Dual Semicircular Hollow D-Electrodes ("Dees")
    const deeMat = new THREE.MeshStandardMaterial({
      color: 0x3F3F46,
      roughness: 0.28,
      metalness: 0.92,
    });

    // Semicircular cylinder geometry for Dee 1 (Positive RF phase)
    const dee1Geo = new THREE.CylinderGeometry(2.4, 2.4, 0.45, 32, 1, false, 0, Math.PI);
    const dee1 = new THREE.Mesh(dee1Geo, deeMat);
    dee1.position.set(0, 1.1, 0.12); // Narrow 0.24 gap
    dee1.castShadow = true;
    ctx.root.add(dee1);

    // Dee 2 (Opposite semicircle across acceleration gap)
    const dee2Geo = new THREE.CylinderGeometry(2.4, 2.4, 0.45, 32, 1, false, Math.PI, Math.PI);
    const dee2 = new THREE.Mesh(dee2Geo, deeMat);
    dee2.position.set(0, 1.1, -0.12);
    dee2.castShadow = true;
    ctx.root.add(dee2);

    // 3. Vertical Yellow Magnetic Field Lines (Matching Image 2)
    const fieldLineMat = new THREE.LineBasicMaterial({
      color: 0xFACC15, // Bright yellow magnetic flux
      transparent: true,
      opacity: 0.65,
    });

    const coneGeo = new THREE.ConeGeometry(0.06, 0.16, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xFACC15 });

    // Grid of vertical flux streamlines penetrating through the dees
    for (let r = 0.5; r <= 2.2; r += 0.55) {
      const count = Math.round(r * 7);
      for (let c = 0; c < count; c++) {
        const theta = (c / count) * Math.PI * 2;
        const fx = Math.cos(theta) * r;
        const fz = Math.sin(theta) * r;

        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(fx, -1.0, fz),
          new THREE.Vector3(fx, 3.2, fz),
        ]);
        ctx.root.add(new THREE.Line(lineGeo, fieldLineMat));

        // Upward field direction cone
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(fx, 1.8, fz);
        ctx.root.add(cone);
      }
    }

    // 4. Coolant Pipes & RF Oscillator Box (Matching Image 2)
    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x1D4ED8, // Deep blue coolant conduits
      roughness: 0.35,
      metalness: 0.75,
    });

    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xEAB308, // Yellow high-voltage RF oscillator box
      roughness: 0.35,
      metalness: 0.25,
    });

    // Yellow power supply box
    const rfBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), boxMat);
    rfBox.position.set(4.2, 0.4, 0);
    rfBox.castShadow = true;
    ctx.root.add(rfBox);

    // Dual 90-degree blue cooling pipes
    for (const pz of [-0.4, 0.4]) {
      const pipePts = [
        new THREE.Vector3(2.4, 1.1, pz),
        new THREE.Vector3(3.4, 1.1, pz),
        new THREE.Vector3(3.8, 0.6, pz),
      ];
      const pipeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipePts), 12, 0.08, 12, false);
      ctx.root.add(new THREE.Mesh(pipeGeo, pipeMat));

      // Golden junction brass nuts
      const nut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: 0xD97706, metalness: 0.9 }));
      nut.position.set(2.4, 1.1, pz);
      ctx.root.add(nut);
    }

    // 5. Instanced Violet Proton Ion Beam (Spiraling Outward)
    const ionGeo = new THREE.SphereGeometry(0.08, 12, 10);
    const ionMat = new THREE.MeshStandardMaterial({
      color: 0xC084FC, // Glowing violet/magenta ions
      emissive: 0xA855F7,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1,
    });
    this.ionParticles = new THREE.InstancedMesh(ionGeo, ionMat, this.ionCount);
    for (let i = 0; i < this.ionCount; i++) {
      this.particlePhase[i] = i / this.ionCount;
    }
    ctx.root.add(this.ionParticles);
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const bField = params.bField ?? 1.5; // Tesla
    const rfFrequency = params.rfFreq ?? 15; // MHz

    this.elapsed += dt * (rfFrequency * 0.4);

    // Spiraling Archimedean path: r = k * theta
    for (let i = 0; i < this.ionCount; i++) {
      let t = (this.particlePhase[i] + this.elapsed * 0.18) % 1.0;
      const turns = 4.2;
      const angle = t * turns * Math.PI * 2;
      const r = 0.15 + t * 2.15; // Expands to Dee perimeter

      const px = Math.cos(angle) * r;
      const pz = Math.sin(angle) * r;
      const py = 1.1;

      _pos.set(px, py, pz);
      _scale.setScalar(0.75 + t * 0.55); // relativistic mass apparent enlargement
      _mat4.compose(_pos, _quat, _scale);
      this.ionParticles.setMatrixAt(i, _mat4);
    }
    this.ionParticles.instanceMatrix.needsUpdate = true;

    const kineticEnergyMeV = (0.5 * Math.pow(bField * 2.2, 2) * 9.6).toFixed(1);
    const gyroRadius = (1.67 * (rfFrequency / 15) / bField).toFixed(2);

    return {
      time: this.elapsed,
      kineticEnergy: Number(kineticEnergyMeV),
      kineticUnit: 'MeV',
      velocity: Number(gyroRadius),
      velocityUnit: 'm',
      forceMagnitude: bField,
      forceUnit: 'T',
      readoutA: { label: 'Beam Energy', value: `${kineticEnergyMeV} MeV` },
      readoutB: { label: 'Larmor Radius', value: `${gyroRadius} m` },
      statusText: `Cyclotron Resonance: f = qB / (2πm) · B = ${bField.toFixed(2)} T`,
    };
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
  }
}

/* ============================================================================
 * 3. REALISTIC LENZ'S LAW & ELECTROMAGNETIC INDUCTION (Matching Reference Image 3)
 * Rectangular AlNiCo bar magnet (bold red North, blue/dark South),
 * 3D magnetic flux loops with green direction arrowheads, conducting copper plate
 * with circular matrix of yellow positive charge carriers, and red opposition vectors!
 * ==========================================================================*/
export class LenzInductionSolver implements PhysicsSolver {
  private magnetGroup: THREE.Group;
  private arrowOpposition: THREE.ArrowHelper[] = [];
  private elapsed = 0;

  constructor(ctx: SolverContext) {
    // 1. Perpendicular Conducting Plate with Yellow Charge Lattice
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x4A2E1B, // Bronze/brown conductive backing plate
      roughness: 0.42,
      metalness: 0.72,
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.2, 7.2), plateMat);
    plate.position.set(-3.2, 2.5, 0);
    plate.castShadow = true;
    ctx.root.add(plate);

    // Circular lattice of yellow positive charge carriers (+) on plate surface
    const chargeMat = new THREE.MeshStandardMaterial({
      color: 0xFBBF24,
      emissive: 0xF59E0B,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.2,
    });
    const chargeGeo = new THREE.SphereGeometry(0.09, 12, 10);
    for (let r = 0.4; r <= 2.8; r += 0.42) {
      const count = Math.round(r * 8.5);
      for (let c = 0; c < count; c++) {
        const th = (c / count) * Math.PI * 2;
        const cy = 2.5 + Math.sin(th) * r;
        const cz = Math.cos(th) * r;
        const ch = new THREE.Mesh(chargeGeo, chargeMat);
        ch.position.set(-3.05, cy, cz);
        ctx.root.add(ch);
      }
    }

    // 2. Bar Magnet Group (Red North pole 'N', Slate Blue South pole 'S')
    this.magnetGroup = new THREE.Group();
    this.magnetGroup.position.set(0.6, 2.5, 0);
    ctx.root.add(this.magnetGroup);

    const northMat = new THREE.MeshStandardMaterial({
      color: 0xEF4444, // Bright red North
      roughness: 0.32,
      metalness: 0.3,
    });

    const southMat = new THREE.MeshStandardMaterial({
      color: 0x1E293B, // Dark slate South (or blue)
      roughness: 0.32,
      metalness: 0.3,
    });

    // North half (facing plate)
    const nMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), northMat);
    nMesh.position.x = -0.8;
    nMesh.castShadow = true;
    this.magnetGroup.add(nMesh);

    // South half
    const sMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), southMat);
    sMesh.position.x = 0.8;
    sMesh.castShadow = true;
    this.magnetGroup.add(sMesh);

    // 3. 3D Magnetic Streamline Flux Loops with Green Arrowheads
    const fluxMat = new THREE.LineBasicMaterial({
      color: 0xE2E8F0,
      transparent: true,
      opacity: 0.55,
    });
    const greenArrowMat = new THREE.MeshBasicMaterial({ color: 0x22C55E });
    const arrowConeGeo = new THREE.ConeGeometry(0.08, 0.22, 8);

    for (let k = 0; k < 8; k++) {
      const phi = (k / 8) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = (i / 48) * Math.PI * 2;
        const x = Math.cos(u) * 2.8;
        const r = Math.sin(u) * 1.6;
        pts.push(new THREE.Vector3(x, Math.sin(phi) * r, Math.cos(phi) * r));
      }
      this.magnetGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fluxMat));

      // Green direction cones pointing North -> South
      const cone = new THREE.Mesh(arrowConeGeo, greenArrowMat);
      cone.position.set(0, Math.sin(phi) * 1.6, Math.cos(phi) * 1.6);
      cone.rotation.z = Math.PI / 2;
      this.magnetGroup.add(cone);
    }

    // 4. Red Opposition Force Vectors ("Opposition Force" arrows from Image 3)
    const arrowDir = new THREE.Vector3(1, 0, 0); // Repelling the approaching magnet
    for (const oy of [-1.4, 1.4]) {
      for (const oz of [-1.4, 1.4]) {
        const origin = new THREE.Vector3(-2.9, 2.5 + oy, oz);
        const arrow = new THREE.ArrowHelper(arrowDir, origin, 1.5, 0xEF4444, 0.45, 0.28);
        ctx.root.add(arrow);
        this.arrowOpposition.push(arrow);
      }
    }
  }

  update(
    dt: number,
    params: Record<string, number>,
    _showVectors: boolean,
    _showTrails: boolean
  ): TelemetrySnapshot {
    const vSpeed = params.velocity ?? 1.2;
    this.elapsed += dt * vSpeed;

    // Harmonically move magnet toward and away from the conductor plate
    const osc = Math.sin(this.elapsed);
    this.magnetGroup.position.x = 0.6 + osc * 1.35;

    // Magnet approaching: opposition force grows in magnitude
    // Faraday's law: EMF = -dPhi/dt -> Opposition force proportional to approach velocity
    const approachSpeed = -Math.cos(this.elapsed) * vSpeed;
    const oppForce = Math.max(0.1, 1.0 + approachSpeed * 1.2);

    for (const arrow of this.arrowOpposition) {
      arrow.setLength(oppForce * 1.2, 0.4, 0.24);
      arrow.visible = _showVectors;
    }

    const eddyCurrentA = (oppForce * 14.2).toFixed(1);
    const inducedEmf = (approachSpeed * 4.8).toFixed(2);

    return {
      time: this.elapsed,
      kineticEnergy: Number(eddyCurrentA),
      kineticUnit: 'A',
      velocity: Number(approachSpeed),
      velocityUnit: 'm/s',
      forceMagnitude: oppForce,
      forceUnit: 'N',
      readoutA: { label: 'Eddy Current', value: `${eddyCurrentA} A` },
      readoutB: { label: 'Induced EMF', value: `${inducedEmf} V` },
      statusText: "Lenz's Law: Induced Current Opposes the Change in Magnetic Flux (EMF = -dΦ/dt)",
    };
  }

  reset(_params: Record<string, number>): void {
    this.elapsed = 0;
    this.magnetGroup.position.x = 0.6;
  }
}
