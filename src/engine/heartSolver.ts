import * as THREE from 'three';
import type { TelemetrySnapshot } from '../types/simulation';
import type { PhysicsSolver, SolverContext } from './physicsSolvers';
import { createMyocardiumPBRSet } from './proceduralTextures';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();

/**
 * Sculpts an anatomically proportioned ventricular myocardium mass:
 * conical apex tilted inferiorly-left-anteriorly, thicker rounded left ventricle,
 * crescent right ventricle anteriorly, and oblique anterior/posterior interventricular sulci.
 */
function buildVentricularMyocardiumGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1.42, 72, 56);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalized vertical parameter: -1 at apex, +1 at base
    const yn = Math.max(-1, Math.min(1, y / 1.42));

    // Elongate vertically and taper cleanly toward the inferior apex
    y *= 1.32;
    const apexTaper = yn < 0 ? 1.0 - Math.pow(Math.abs(yn), 1.42) * 0.62 : 1.0 - yn * 0.14;
    x *= apexTaper;
    z *= apexTaper * 0.84;

    // Tilt apex anatomically toward viewer's right (patient's left) & slightly anterior
    if (yn < 0.25) {
      const k = Math.pow((0.25 - yn) / 1.25, 1.35);
      x += k * 0.68;
      z += k * 0.26;
    }

    // Left ventricle muscular fullness (viewer's right, x > 0)
    const lvFactor = Math.max(0, x / 1.4) * Math.exp(-Math.pow((yn + 0.15) * 1.4, 2));
    x += lvFactor * 0.26;
    z -= lvFactor * 0.12;

    // Right ventricle anterior crescent fullness (viewer's left-front, x < 0, z > 0)
    const rvFactor =
      Math.max(0, -x / 1.4) *
      Math.max(0, z / 1.2) *
      Math.exp(-Math.pow((yn + 0.05) * 1.5, 2));
    z += rvFactor * 0.28;

    // Anterior interventricular sulcus groove (oblique indentation where LAD descends)
    const sulcusLineX = -0.18 + (0.45 - yn) * 0.34;
    const distToAnteriorSulcus = Math.abs(x - sulcusLineX);
    if (z > 0.1 && yn < 0.68 && yn > -0.82) {
      const groove = Math.exp(-Math.pow(distToAnteriorSulcus / 0.18, 2)) * 0.11;
      z -= groove * Math.min(1, z);
    }

    // Subtle organic muscular fascicle relief
    const angle = Math.atan2(z, x);
    const organic =
      0.022 * Math.sin(angle * 4 + yn * 5.2) + 0.012 * Math.cos(angle * 9 - yn * 7.5);
    const radial = Math.hypot(x, z);
    if (radial > 0.05) {
      x += (x / radial) * organic;
      z += (z / radial) * organic;
    }

    // Flatten diaphragmatic posterior-inferior surface subtly
    if (z < -0.55 && yn < 0.2) {
      z = -0.55 + (z + 0.55) * 0.68;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts an anatomical atrium/auricle chamber with organic lobe curvature.
 */
function buildAtriumGeometry(radius: number, stretchX: number, stretchY: number, stretchZ: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 42, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const lobe = 1 + 0.06 * Math.sin(a * 3 + y * 3.1) + 0.03 * Math.cos(a * 6);
    pos.setXYZ(i, x * stretchX * lobe, y * stretchY * lobe, z * stretchZ * lobe);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a tapered anatomical blood vessel with beveled ostium lip at the distal end.
 */
function buildVesselMesh(
  points: [number, number, number][],
  radius: number,
  material: THREE.Material,
  tubularSegments = 48,
  radialSegments = 20,
  addOstiumRim = true
): THREE.Group {
  const group = new THREE.Group();
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  const tube = new THREE.Mesh(tubeGeo, material);
  tube.castShadow = true;
  tube.receiveShadow = true;
  group.add(tube);

  if (addOstiumRim && vecs.length >= 2) {
    const endPoint = curve.getPoint(1);
    const tangent = curve.getTangent(1).normalize();
    const rimGeo = new THREE.TorusGeometry(radius * 0.94, radius * 0.16, 12, 24);
    const rim = new THREE.Mesh(rimGeo, material);
    rim.position.copy(endPoint);
    rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    group.add(rim);

    // Dark hollow lumen cap inside vessel opening so arteries look genuinely tubular
    const lumenGeo = new THREE.CircleGeometry(radius * 0.82, 20);
    const lumenMat = new THREE.MeshStandardMaterial({
      color: 0x16090c,
      roughness: 0.95,
      side: THREE.DoubleSide,
    });
    const lumen = new THREE.Mesh(lumenGeo, lumenMat);
    lumen.position.copy(endPoint).addScaledVector(tangent, -0.01);
    lumen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    group.add(lumen);
  }

  return group;
}

interface BloodParticlePath {
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
  oxygenated: boolean;
}

export class HumanHeartSolver implements PhysicsSolver {
  private heartRoot: THREE.Group;
  private ventriclesGroup: THREE.Group;
  private atriaGroup: THREE.Group;
  private vesselsGroup: THREE.Group;
  private internalChambersGroup: THREE.Group;
  private coronaryGroup: THREE.Group;

  private outerMyocardiumMat: THREE.MeshPhysicalMaterial;
  private atriumMat: THREE.MeshPhysicalMaterial;
  private redBloodMesh: THREE.InstancedMesh;
  private blueBloodMesh: THREE.InstancedMesh;
  private redPaths: BloodParticlePath[] = [];
  private bluePaths: BloodParticlePath[] = [];

  private elapsed = 0;
  private beatPhase = 0;

  constructor(ctx: SolverContext) {
    this.heartRoot = new THREE.Group();
    this.heartRoot.position.set(0, 2.85, 0);
    ctx.root.add(this.heartRoot);

    const pbr = createMyocardiumPBRSet(ctx.maxAnisotropy);

    this.outerMyocardiumMat = new THREE.MeshPhysicalMaterial({
      color: 0xc23c3e,
      map: pbr.map,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.045,
      roughnessMap: pbr.roughnessMap,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.68,
      clearcoatRoughness: 0.24,
      sheen: 0.32,
      sheenColor: new THREE.Color(0xfca5a5),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1.0,
    });

    this.atriumMat = new THREE.MeshPhysicalMaterial({
      color: 0xa7323c,
      map: pbr.map,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.035,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.55,
      clearcoatRoughness: 0.28,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1.0,
    });

    const aortaMat = new THREE.MeshPhysicalMaterial({
      color: 0xb92c34,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.02,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2,
      side: THREE.DoubleSide,
    });

    const pulmonaryArteryMat = new THREE.MeshPhysicalMaterial({
      color: 0x456b96,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.02,
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.58,
      clearcoatRoughness: 0.26,
      side: THREE.DoubleSide,
    });

    const venaCavaMat = new THREE.MeshPhysicalMaterial({
      color: 0x365b87,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.018,
      roughness: 0.46,
      metalness: 0.04,
      clearcoat: 0.52,
      clearcoatRoughness: 0.28,
      side: THREE.DoubleSide,
    });

    const adiposeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9b882,
      roughness: 0.52,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    });

    const coronaryArteryMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.32,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    });

    const coronaryVeinMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.38,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    });

    // 1. VENTRICULAR MYOCARDIUM GROUP (Outer anatomical silhouette)
    this.ventriclesGroup = new THREE.Group();
    this.ventriclesGroup.name = 'Ventricular Myocardium';
    this.ventriclesGroup.userData.layerTag = 'outer';
    const ventMesh = new THREE.Mesh(
      buildVentricularMyocardiumGeometry(),
      this.outerMyocardiumMat
    );
    ventMesh.name = 'Left & Right Ventricles';
    ventMesh.castShadow = true;
    ventMesh.receiveShadow = true;
    this.ventriclesGroup.add(ventMesh);

    // Epicardial adipose tissue cushioning along coronary & anterior interventricular sulci
    const sulcusFatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.95, 0.98),
      new THREE.Vector3(-0.08, 0.45, 1.18),
      new THREE.Vector3(0.14, -0.25, 1.12),
      new THREE.Vector3(0.32, -0.92, 0.84),
    ]);
    const sulcusFat = new THREE.Mesh(
      new THREE.TubeGeometry(sulcusFatCurve, 32, 0.14, 12, false),
      adiposeMat
    );
    sulcusFat.name = 'Epicardial Adipose Sulcus';
    this.ventriclesGroup.add(sulcusFat);

    const avFatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.22, 0.55, 0.42),
      new THREE.Vector3(-0.68, 0.76, 0.92),
      new THREE.Vector3(0.15, 0.88, 0.96),
      new THREE.Vector3(0.95, 0.65, 0.62),
    ]);
    const avFat = new THREE.Mesh(
      new THREE.TubeGeometry(avFatCurve, 28, 0.13, 10, false),
      adiposeMat
    );
    this.ventriclesGroup.add(avFat);

    this.heartRoot.add(this.ventriclesGroup);

    // 2. CORONARY ARTERIES & CARDIAC VEINS (Branching surface vasculature)
    this.coronaryGroup = new THREE.Group();
    this.coronaryGroup.name = 'Coronary Vasculature';
    this.coronaryGroup.userData.layerTag = 'outer';

    const ladPaths: [number, number, number][][] = [
      // Left Anterior Descending (LAD)
      [
        [0.02, 0.96, 1.02],
        [-0.08, 0.42, 1.24],
        [0.08, -0.26, 1.2],
        [0.28, -0.92, 0.94],
        [0.52, -1.48, 0.58],
      ],
      // First Diagonal Branch (D1)
      [
        [-0.04, 0.38, 1.24],
        [0.42, 0.12, 1.18],
        [0.86, -0.34, 0.96],
        [1.06, -0.82, 0.62],
      ],
      // Second Diagonal Branch (D2)
      [
        [0.12, -0.32, 1.18],
        [0.54, -0.58, 1.06],
        [0.86, -1.04, 0.74],
      ],
      // Left Circumflex (LCx)
      [
        [0.12, 0.94, 0.96],
        [0.82, 0.78, 0.78],
        [1.26, 0.42, 0.25],
        [1.18, 0.08, -0.48],
      ],
      // Right Coronary Artery (RCA)
      [
        [-0.36, 0.88, 0.96],
        [-0.96, 0.56, 0.74],
        [-1.18, -0.05, 0.48],
        [-0.92, -0.68, 0.64],
      ],
      // Right Marginal Branch
      [
        [-1.08, 0.18, 0.62],
        [-0.78, -0.28, 0.98],
        [-0.34, -0.78, 1.02],
      ],
    ];

    for (let i = 0; i < ladPaths.length; i++) {
      const mesh = buildVesselMesh(
        ladPaths[i],
        i === 0 || i === 4 ? 0.052 : 0.036,
        coronaryArteryMat,
        28,
        10,
        false
      );
      this.coronaryGroup.add(mesh);
    }

    const veinPaths: [number, number, number][][] = [
      // Great Cardiac Vein (parallel to LAD)
      [
        [0.16, 0.92, 0.98],
        [0.06, 0.36, 1.25],
        [0.2, -0.3, 1.19],
        [0.38, -0.94, 0.92],
      ],
      // Anterior Right Cardiac Vein
      [
        [-0.58, 0.72, 0.98],
        [-0.72, 0.14, 1.14],
        [-0.52, -0.48, 1.08],
      ],
    ];
    for (const vp of veinPaths) {
      this.coronaryGroup.add(buildVesselMesh(vp, 0.042, coronaryVeinMat, 24, 10, false));
    }

    this.ventriclesGroup.add(this.coronaryGroup);

    // 3. INTERNAL 4-CHAMBER CAVITIES & SEPTUM (Revealed on Cross-Section or X-Ray)
    this.internalChambersGroup = new THREE.Group();
    this.internalChambersGroup.name = 'Internal Chambers & Septum';
    this.internalChambersGroup.userData.layerTag = 'internal';

    const rvCavityMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      transparent: true,
      opacity: 0.78,
    });
    const lvCavityMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0xbe123c,
      emissiveIntensity: 0.38,
      roughness: 0.38,
      transparent: true,
      opacity: 0.82,
    });
    const septumMat = new THREE.MeshStandardMaterial({
      color: 0x8b2932,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });

    const rvChamber = new THREE.Mesh(
      buildAtriumGeometry(0.56, 0.85, 1.45, 0.82),
      rvCavityMat
    );
    rvChamber.position.set(-0.44, -0.22, 0.18);
    rvChamber.rotation.z = 0.24;
    rvChamber.name = 'Right Ventricle Cavity';
    this.internalChambersGroup.add(rvChamber);

    const lvChamber = new THREE.Mesh(
      buildAtriumGeometry(0.62, 0.88, 1.56, 0.86),
      lvCavityMat
    );
    lvChamber.position.set(0.38, -0.34, -0.02);
    lvChamber.rotation.z = 0.22;
    lvChamber.name = 'Left Ventricle Cavity';
    this.internalChambersGroup.add(lvChamber);

    const septum = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.05, 1.15), septumMat);
    septum.position.set(-0.03, -0.28, 0.08);
    septum.rotation.z = 0.22;
    septum.name = 'Interventricular Septum';
    this.internalChambersGroup.add(septum);

    // Mitral & Tricuspid fibrous valve annuli
    const valveMat = new THREE.MeshStandardMaterial({
      color: 0xe5d5c5,
      roughness: 0.42,
      metalness: 0.05,
    });
    const tricuspidRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.05, 10, 24),
      valveMat
    );
    tricuspidRing.position.set(-0.58, 0.72, 0.12);
    tricuspidRing.rotation.x = Math.PI / 2 + 0.25;
    this.internalChambersGroup.add(tricuspidRing);

    const mitralRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.05, 10, 24),
      valveMat
    );
    mitralRing.position.set(0.48, 0.76, -0.14);
    mitralRing.rotation.x = Math.PI / 2 + 0.2;
    this.internalChambersGroup.add(mitralRing);

    this.heartRoot.add(this.internalChambersGroup);

    // 4. LEFT & RIGHT ATRIA + AURICULAR APPENDAGES
    this.atriaGroup = new THREE.Group();
    this.atriaGroup.name = 'Atria & Auricles';
    this.atriaGroup.userData.layerTag = 'outer';

    const rightAtrium = new THREE.Mesh(
      buildAtriumGeometry(0.74, 0.92, 1.06, 0.88),
      this.atriumMat
    );
    rightAtrium.position.set(-0.96, 0.98, 0.06);
    rightAtrium.castShadow = true;
    rightAtrium.name = 'Right Atrium';
    this.atriaGroup.add(rightAtrium);

    const rightAuricle = new THREE.Mesh(
      buildAtriumGeometry(0.42, 1.25, 0.78, 0.76),
      this.atriumMat
    );
    rightAuricle.position.set(-0.76, 1.12, 0.62);
    rightAuricle.rotation.set(0.25, 0.45, -0.3);
    this.atriaGroup.add(rightAuricle);

    const leftAtrium = new THREE.Mesh(
      buildAtriumGeometry(0.72, 1.04, 0.88, 0.86),
      this.atriumMat
    );
    leftAtrium.position.set(0.72, 1.12, -0.34);
    leftAtrium.castShadow = true;
    leftAtrium.name = 'Left Atrium';
    this.atriaGroup.add(leftAtrium);

    const leftAuricle = new THREE.Mesh(
      buildAtriumGeometry(0.38, 1.2, 0.72, 0.85),
      this.atriumMat
    );
    leftAuricle.position.set(1.06, 1.16, 0.28);
    leftAuricle.rotation.set(0.2, -0.5, 0.25);
    this.atriaGroup.add(leftAuricle);

    this.heartRoot.add(this.atriaGroup);

    // 5. ANATOMICAL GREAT VESSELS (Aortic Arch + 3 Branches, Pulmonary Bifurcation, Venae Cavae)
    this.vesselsGroup = new THREE.Group();
    this.vesselsGroup.name = 'Great Vessels';
    this.vesselsGroup.userData.layerTag = 'outer';

    // Ascending Aorta + Arch + Descending Thoracic Aorta
    const aortaArch = buildVesselMesh(
      [
        [0.08, 0.75, 0.05],
        [-0.08, 1.56, 0.14],
        [-0.04, 2.34, 0.02],
        [0.44, 2.52, -0.34],
        [0.64, 2.02, -0.78],
        [0.52, 0.75, -0.96],
        [0.42, -1.15, -0.92],
      ],
      0.34,
      aortaMat,
      64,
      24,
      true
    );
    aortaArch.name = 'Aortic Arch';
    this.vesselsGroup.add(aortaArch);

    // 3 Superior Arch Branches: Brachiocephalic, Left Common Carotid, Left Subclavian
    const brachiocephalic = buildVesselMesh(
      [
        [-0.08, 2.28, 0.04],
        [-0.22, 2.86, 0.06],
        [-0.32, 3.36, 0.08],
      ],
      0.16,
      aortaMat,
      20,
      16,
      true
    );
    const leftCarotid = buildVesselMesh(
      [
        [0.18, 2.46, -0.14],
        [0.16, 3.02, -0.16],
        [0.14, 3.46, -0.18],
      ],
      0.13,
      aortaMat,
      20,
      16,
      true
    );
    const leftSubclavian = buildVesselMesh(
      [
        [0.44, 2.44, -0.38],
        [0.54, 2.96, -0.44],
        [0.64, 3.38, -0.48],
      ],
      0.13,
      aortaMat,
      20,
      16,
      true
    );
    this.vesselsGroup.add(brachiocephalic, leftCarotid, leftSubclavian);

    // Pulmonary Trunk rising anteriorly & bifurcating into Left & Right Pulmonary Arteries
    const pulmonaryTrunk = buildVesselMesh(
      [
        [-0.28, 0.72, 0.66],
        [0.04, 1.38, 0.78],
        [0.24, 1.76, 0.42],
      ],
      0.31,
      pulmonaryArteryMat,
      36,
      20,
      false
    );
    pulmonaryTrunk.name = 'Pulmonary Trunk';
    const leftPulmArtery = buildVesselMesh(
      [
        [0.2, 1.74, 0.42],
        [0.84, 1.82, 0.12],
        [1.48, 1.76, -0.06],
      ],
      0.24,
      pulmonaryArteryMat,
      26,
      18,
      true
    );
    const rightPulmArtery = buildVesselMesh(
      [
        [0.16, 1.72, 0.36],
        [-0.56, 1.72, -0.18],
        [-1.42, 1.68, -0.32],
      ],
      0.23,
      pulmonaryArteryMat,
      28,
      18,
      true
    );
    this.vesselsGroup.add(pulmonaryTrunk, leftPulmArtery, rightPulmArtery);

    // Superior Vena Cava & Inferior Vena Cava
    const superiorVenaCava = buildVesselMesh(
      [
        [-0.92, 1.18, -0.05],
        [-0.96, 2.15, -0.06],
        [-0.94, 3.16, -0.02],
      ],
      0.3,
      venaCavaMat,
      32,
      20,
      true
    );
    superiorVenaCava.name = 'Superior Vena Cava';
    const brachioVein = buildVesselMesh(
      [
        [-0.94, 2.52, -0.02],
        [-1.34, 2.98, 0.14],
      ],
      0.19,
      venaCavaMat,
      18,
      14,
      true
    );
    const inferiorVenaCava = buildVesselMesh(
      [
        [-0.86, 0.35, -0.32],
        [-0.84, -0.68, -0.44],
        [-0.82, -1.42, -0.48],
      ],
      0.29,
      venaCavaMat,
      24,
      18,
      true
    );
    this.vesselsGroup.add(superiorVenaCava, brachioVein, inferiorVenaCava);

    // Pulmonary Veins entering Left Atrium posteriorly
    const pvSpecs: [number, number, number][][] = [
      [
        [0.82, 1.24, -0.46],
        [1.52, 1.38, -0.58],
      ],
      [
        [0.84, 0.88, -0.52],
        [1.48, 0.82, -0.68],
      ],
      [
        [0.24, 1.16, -0.68],
        [-0.68, 1.18, -0.84],
      ],
    ];
    for (const pts of pvSpecs) {
      this.vesselsGroup.add(buildVesselMesh(pts, 0.14, aortaMat, 16, 14, true));
    }

    this.heartRoot.add(this.vesselsGroup);

    // 6. HEMODYNAMIC BLOOD FLOW STREAMLINES (140 Instanced Erythrocytes)
    const oxyPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.42, 1.32, -0.56),
      new THREE.Vector3(0.68, 1.05, -0.32),
      new THREE.Vector3(0.46, 0.45, -0.06),
      new THREE.Vector3(0.42, -0.85, 0.16),
      new THREE.Vector3(0.18, 0.62, 0.08),
      new THREE.Vector3(-0.04, 2.28, 0.02),
      new THREE.Vector3(0.48, 2.46, -0.38),
      new THREE.Vector3(0.56, 1.15, -0.92),
    ]);

    const deoxyPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.94, 3.05, -0.02),
      new THREE.Vector3(-0.92, 1.02, 0.05),
      new THREE.Vector3(-0.56, 0.32, 0.18),
      new THREE.Vector3(-0.42, -0.78, 0.34),
      new THREE.Vector3(-0.22, 0.72, 0.66),
      new THREE.Vector3(0.18, 1.72, 0.44),
      new THREE.Vector3(1.38, 1.76, -0.04),
    ]);

    const cellGeo = new THREE.SphereGeometry(0.055, 8, 8);
    cellGeo.scale(1.0, 0.52, 1.0); // Biconcave erythrocyte disc profile

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xff2a55,
      emissive: 0xe11d48,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.85,
      roughness: 0.32,
    });

    const perStream = 70;
    this.redBloodMesh = new THREE.InstancedMesh(cellGeo, redMat, perStream);
    this.redBloodMesh.frustumCulled = false;
    this.redBloodMesh.userData.layerTag = 'field';
    this.blueBloodMesh = new THREE.InstancedMesh(cellGeo, blueMat, perStream);
    this.blueBloodMesh.frustumCulled = false;
    this.blueBloodMesh.userData.layerTag = 'field';

    for (let i = 0; i < perStream; i++) {
      this.redPaths.push({
        curve: oxyPath,
        offset: i / perStream,
        speed: 0.24 + (i % 5) * 0.015,
        oxygenated: true,
      });
      this.bluePaths.push({
        curve: deoxyPath,
        offset: i / perStream,
        speed: 0.22 + (i % 5) * 0.015,
        oxygenated: false,
      });
    }

    this.heartRoot.add(this.redBloodMesh, this.blueBloodMesh);
  }

  public reset(): void {
    this.elapsed = 0;
    this.beatPhase = 0;
  }

  public update(
    dt: number,
    params: Record<string, number>,
    showVectors: boolean,
    showTrails: boolean
  ): TelemetrySnapshot {
    const bpm = params.heartRate ?? 72;
    const force = params.systoleForce ?? 1.0;
    const opacity = params.xrayOpacity ?? 0.96;
    const bloodFlow = params.bloodFlow ?? 1.0;

    this.elapsed += dt;
    const freqHz = bpm / 60;
    this.beatPhase = (this.beatPhase + dt * freqHz) % 1.0;

    // Dual-phase physiological lub-dub cardiac cycle
    // Atrial systole (0.00 - 0.16)
    const atrialPulse =
      this.beatPhase < 0.18
        ? Math.sin((this.beatPhase / 0.18) * Math.PI) * 0.075 * force
        : 0;

    // Ventricular systole (0.18 - 0.44) + subtle dicrotic elastic recoil
    let ventPulse = 0;
    if (this.beatPhase >= 0.18 && this.beatPhase < 0.46) {
      ventPulse = Math.sin(((this.beatPhase - 0.18) / 0.28) * Math.PI) * 0.095 * force;
    } else if (this.beatPhase >= 0.46 && this.beatPhase < 0.62) {
      ventPulse =
        Math.sin(((this.beatPhase - 0.46) / 0.16) * Math.PI) * 0.025 * force;
    }

    // Ventricles wring radially and lift apex slightly during systole
    this.ventriclesGroup.scale.set(
      1 - ventPulse * 0.92,
      1 - ventPulse * 0.35,
      1 - ventPulse * 0.85
    );
    this.ventriclesGroup.rotation.y = ventPulse * 0.38;

    // Atria contract first during P-wave
    this.atriaGroup.scale.set(
      1 - atrialPulse * 0.9,
      1 - atrialPulse * 0.65,
      1 - atrialPulse * 0.9
    );

    // Great vessels expand slightly from systolic pressure wave
    const vesselExpand = 1 + ventPulse * 0.26;
    this.vesselsGroup.scale.set(vesselExpand, 1 + ventPulse * 0.08, vesselExpand);

    // X-ray myocardium opacity control so students can peer into the 4 chambers
    const clampedOpacity = Math.max(0.14, Math.min(1.0, opacity));
    this.outerMyocardiumMat.opacity = clampedOpacity;
    this.outerMyocardiumMat.depthWrite = clampedOpacity > 0.88;
    this.atriumMat.opacity = Math.max(0.22, clampedOpacity);
    this.atriumMat.depthWrite = clampedOpacity > 0.88;

    // Update 140 blood flow erythrocytes (pulse surges during systole)
    const showFlow = (showVectors || showTrails) && bloodFlow > 0.05;
    this.redBloodMesh.visible = showFlow;
    this.blueBloodMesh.visible = showFlow;

    if (showFlow) {
      const surge = 1 + ventPulse * 9.5;
      for (let i = 0; i < this.redPaths.length; i++) {
        const rp = this.redPaths[i];
        const t = (rp.offset + this.elapsed * rp.speed * (bpm / 72) * (0.65 + 0.35 * surge * 0.25)) % 1.0;
        rp.curve.getPointAt(t, _pos);
        // Subtle radial scatter inside vessel lumen
        const jitter = 0.075;
        _pos.x += Math.sin(i * 4.7 + this.elapsed * 3) * jitter;
        _pos.z += Math.cos(i * 3.1 + this.elapsed * 3) * jitter;
        _scale.setScalar(0.8 + bloodFlow * 0.35);
        _mat4.compose(_pos, _quat, _scale);
        this.redBloodMesh.setMatrixAt(i, _mat4);

        const bp = this.bluePaths[i];
        const tb = (bp.offset + this.elapsed * bp.speed * (bpm / 72)) % 1.0;
        bp.curve.getPointAt(tb, _pos);
        _pos.x += Math.cos(i * 5.3 + this.elapsed * 2.7) * jitter;
        _pos.z += Math.sin(i * 2.9 + this.elapsed * 2.7) * jitter;
        _mat4.compose(_pos, _quat, _scale);
        this.blueBloodMesh.setMatrixAt(i, _mat4);
      }
      this.redBloodMesh.instanceMatrix.needsUpdate = true;
      this.blueBloodMesh.instanceMatrix.needsUpdate = true;
    }

    // Physiological hemodynamic readouts
    const strokeVolumeMl = 70 * (0.7 + 0.3 * force);
    const cardiacOutputLMin = (bpm * strokeVolumeMl) / 1000;
    const aorticVelocityCmS = 35 + ventPulse * 820 + (bpm - 60) * 0.35;
    const systolicMmHg = 80 + ventPulse * 480 * force;

    return {
      elapsedTime: this.elapsed,
      kineticEnergy: cardiacOutputLMin,
      kineticUnit: 'L/min',
      velocity: aorticVelocityCmS,
      velocityUnit: 'cm/s',
      forceMagnitude: systolicMmHg,
      forceUnit: 'mmHg',
      customMetricLabel: 'Heart Rate',
      customMetricValue: bpm,
      customMetricUnit: 'BPM',
    };
  }
}
