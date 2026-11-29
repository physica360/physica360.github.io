import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createGasGiantTexture,
  createPlanetaryRingTexture,
} from './proceduralTextures';

/**
 * Composite multi-part (3-12 parts) procedural 3D PBR assemblies.
 * Every assembly varies roughness/metalness across adjacent components so no
 * hero subject is a bare primitive.
 */

export function buildStarAssembly(radius = 1.55): THREE.Group {
  const group = new THREE.Group();

  // 1. Primary photosphere core
  const coreGeo = new THREE.SphereGeometry(radius, 40, 32);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd580,
    emissive: 0xff922b,
    emissiveIntensity: 1.85,
    roughness: 0.35,
    metalness: 0.05,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  // 2. Inner chromosphere shell
  const innerCoronaGeo = new THREE.SphereGeometry(radius * 1.14, 32, 24);
  const innerCoronaMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Mesh(innerCoronaGeo, innerCoronaMat));

  // 3. Outer corona halo
  const outerCoronaGeo = new THREE.SphereGeometry(radius * 1.42, 28, 20);
  const outerCoronaMat = new THREE.MeshBasicMaterial({
    color: 0xff7b29,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Mesh(outerCoronaGeo, outerCoronaMat));

  // 4. Equatorial solar prominence ring
  const ringGeo = new THREE.TorusGeometry(radius * 1.24, 0.035, 10, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffcc66,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI * 0.45;
  group.add(ring);

  // 5. Local warm stellar light
  const starLight = new THREE.PointLight(0xffcf88, 24, 48, 1.4);
  group.add(starLight);

  return group;
}

export function buildRingedPlanetAssembly(
  radius: number,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();

  // 1. Banded gas giant body
  const planetTex = createGasGiantTexture(maxAnisotropy);
  const bodyGeo = new THREE.SphereGeometry(radius, 40, 32);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: planetTex,
    roughness: 0.72,
    metalness: 0.06,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 2. Subtle atmospheric limb shell
  const atmoGeo = new THREE.SphereGeometry(radius * 1.045, 32, 24);
  const atmoMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.14,
    roughness: 0.2,
    metalness: 0.0,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(atmoGeo, atmoMat));

  // 3. Textured planetary ring system with radial UV mapping
  const ringGeo = new THREE.RingGeometry(radius * 1.38, radius * 2.38, 72, 1);
  const pos = ringGeo.attributes.position;
  const uv = ringGeo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const dist = v3.length();
    const u = (dist - radius * 1.38) / (radius * 1.0);
    uv.setXY(i, u, 0.5);
  }
  const ringTex = createPlanetaryRingTexture(maxAnisotropy);
  const ringMat = new THREE.MeshStandardMaterial({
    map: ringTex,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.12,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  group.add(ringMesh);

  // 4. Polar inclination indicator rod
  const axisGeo = new THREE.CylinderGeometry(0.015, 0.015, radius * 2.7, 8);
  const axisMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.3,
  });
  group.add(new THREE.Mesh(axisGeo, axisMat));

  group.rotation.z = 0.38;
  return group;
}

export function buildSpacecraftProbeAssembly(accentHex: string): THREE.Group {
  const group = new THREE.Group();

  // 1. Hexagonal gold-foil thermal bus
  const busGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.34, 6);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b841,
    roughness: 0.28,
    metalness: 0.92,
  });
  const bus = new THREE.Mesh(busGeo, goldMat);
  group.add(bus);

  // 2. Parabolic high-gain dish via LatheGeometry
  const dishPoints = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.14, 0.03),
    new THREE.Vector2(0.26, 0.09),
    new THREE.Vector2(0.36, 0.18),
  ];
  const dishGeo = new THREE.LatheGeometry(dishPoints, 24);
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.55,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const dish = new THREE.Mesh(dishGeo, dishMat);
  dish.position.y = 0.18;
  group.add(dish);

  // 3. Feed horn needle
  const hornGeo = new THREE.CylinderGeometry(0.014, 0.025, 0.26, 8);
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.8,
  });
  const horn = new THREE.Mesh(hornGeo, darkMetal);
  horn.position.y = 0.34;
  group.add(horn);

  // 4 & 5. Dual articulated solar array panels
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.65,
  });
  const panelGeo = new THREE.BoxGeometry(0.72, 0.022, 0.24);
  const leftPanel = new THREE.Mesh(panelGeo, panelMat);
  leftPanel.position.set(-0.62, 0, 0);
  const rightPanel = new THREE.Mesh(panelGeo, panelMat);
  rightPanel.position.set(0.62, 0, 0);
  group.add(leftPanel, rightPanel);

  // 6. Ion thruster glow nozzle
  const thrusterGeo = new THREE.ConeGeometry(0.11, 0.22, 16);
  const thrusterMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.4,
    roughness: 0.35,
    metalness: 0.85,
  });
  const thruster = new THREE.Mesh(thrusterGeo, thrusterMat);
  thruster.position.y = -0.26;
  group.add(thruster);

  return group;
}

export function buildPendulumGantryAssembly(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const aluTex = createBrushedMetalTexture('#283140', '#475569', maxAnisotropy);
  const frameMat = new THREE.MeshStandardMaterial({
    map: aluTex,
    roughness: 0.42,
    metalness: 0.78,
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: 0x151b26,
    roughness: 0.68,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.14,
    metalness: 0.96,
  });

  // 1. Machined base plinth (grounded flush at y = 0)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 2.4), darkBaseMat);
  plinth.position.set(0, 0.14, -0.55);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Twin vertical gantry columns
  const colGeo = new THREE.BoxGeometry(0.28, 5.4, 0.36);
  const leftCol = new THREE.Mesh(colGeo, frameMat);
  leftCol.position.set(-0.95, 2.98, -0.55);
  leftCol.castShadow = true;
  const rightCol = new THREE.Mesh(colGeo, frameMat);
  rightCol.position.set(0.95, 2.98, -0.55);
  rightCol.castShadow = true;
  group.add(leftCol, rightCol);

  // 3. Crosshead bridge beam
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.38, 0.48), frameMat);
  bridge.position.set(0, 5.55, -0.55);
  bridge.castShadow = true;
  group.add(bridge);

  // 4. Cantilever bearing housing protruding to z = 0
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.95, 24),
    frameMat
  );
  housing.rotation.x = Math.PI / 2;
  housing.position.set(0, 5.55, -0.2);
  group.add(housing);

  // 5. Precision bearing inner race
  const bearing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.06, 20),
    chromeMat
  );
  bearing.rotation.x = Math.PI / 2;
  bearing.position.set(0, 5.55, -0.18);
  group.add(bearing);

  // 6. Corner anchor bolts
  const boltGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.08, 6);
  const offsets: [number, number][] = [
    [-1.6, -1.45],
    [1.6, -1.45],
    [-1.6, 0.35],
    [1.6, 0.35],
  ];
  for (const [bx, bz] of offsets) {
    const bolt = new THREE.Mesh(boltGeo, chromeMat);
    bolt.position.set(bx, 0.31, bz);
    group.add(bolt);
  }

  return group;
}

export function buildBrassBobAssembly(
  radius: number,
  accentHex: string,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const brassTex = createBrushedMetalTexture('#C89D42', '#F3D27A', maxAnisotropy);
  const brassMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    roughness: 0.22,
    metalness: 0.92,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.6,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.2,
  });

  // 1. Machined cylindrical brass weight
  const mainCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, radius * 1.15, 28),
    brassMat
  );
  mainCylinder.rotation.x = Math.PI / 2;
  mainCylinder.castShadow = true;
  group.add(mainCylinder);

  // 2. Stepped bevel face caps
  const capGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.88, radius * 1.32, 24);
  const cap = new THREE.Mesh(capGeo, collarMat);
  cap.rotation.x = Math.PI / 2;
  group.add(cap);

  // 3. Center-of-mass optical tracking ring
  const trackRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.52, 0.025, 10, 28),
    glowMat
  );
  trackRing.position.z = radius * 0.67;
  group.add(trackRing);

  return group;
}

export function buildCrateAssembly(
  isTarget: boolean,
  accentHex: string,
  secondaryHex: string
): THREE.Group {
  const group = new THREE.Group();

  // 1. Primary crate chassis
  const bodyMat = isTarget
    ? new THREE.MeshStandardMaterial({
        color: secondaryHex,
        roughness: 0.28,
        metalness: 0.25,
      })
    : new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.32,
        metalness: 0.85,
      });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.78), bodyMat);
  body.position.y = 0.31;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 2. Upper perimeter rim frame
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.62,
    metalness: 0.45,
  });
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.84), rimMat);
  rim.position.y = 0.59;
  group.add(rim);

  // 3. Optical reflectance tag strip on top
  const tagMat = new THREE.MeshStandardMaterial({
    color: isTarget ? accentHex : 0x94a3b8,
    emissive: isTarget ? accentHex : 0x000000,
    emissiveIntensity: isTarget ? 1.1 : 0,
    roughness: 0.2,
    metalness: 0.4,
  });
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), tagMat);
  tag.position.y = 0.65;
  group.add(tag);

  return group;
}

export function buildSpringCurveGeometry(
  topY: number,
  bottomY: number,
  coils = 10,
  radius = 0.34
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const totalSteps = coils * 14;
  const span = bottomY - topY;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const angle = t * coils * Math.PI * 2;
    const taper = Math.min(1, Math.min(t * 10, (1 - t) * 10));
    const r = radius * taper;
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * r,
        topY + span * t,
        Math.sin(angle) * r
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, totalSteps, 0.042, 8, false);
}
