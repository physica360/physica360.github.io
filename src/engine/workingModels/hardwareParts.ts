import * as THREE from 'three';

type CreateMatFn = (opts: {
  color?: string | number;
  emissive?: string | number;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  transmission?: number;
  opacity?: number;
  texture?:
    | 'brushed_metal'
    | 'polished_chrome'
    | 'copper_coil'
    | 'wood_grain';
  doubleSided?: boolean;
}) => THREE.MeshPhysicalMaterial;

/**
 * Shared photorealistic hardware & glassware builders for Build Lab 3D models.
 * Replaces bare boxes with beveled plinths, detailed PCBs, finned heatsinks,
 * lathe glassware with pouring rims, spoked treaded wheels, and machined gears.
 */

export function buildBeveledPlinth(
  w: number,
  d: number,
  h: number,
  createMat: CreateMatFn,
  color = '#121722'
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(0.18, w * 0.05, d * 0.05);
  const hw = w * 0.5 - r;
  const hd = d * 0.5 - r;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd - r);
  shape.lineTo(hw, -hd - r);
  shape.quadraticCurveTo(hw + r, -hd - r, hw + r, -hd);
  shape.lineTo(hw + r, hd);
  shape.quadraticCurveTo(hw + r, hd + r, hw, hd + r);
  shape.lineTo(-hw, hd + r);
  shape.quadraticCurveTo(-hw - r, hd + r, -hw - r, hd);
  shape.lineTo(-hw - r, -hd);
  shape.quadraticCurveTo(-hw - r, -hd - r, -hw, -hd - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.06, h - 0.04),
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);

  const body = new THREE.Mesh(
    geo,
    createMat({ color, roughness: 0.42, metalness: 0.38, clearcoat: 0.25 })
  );
  body.position.y = 0.03;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner hex bolts & rubber feet
  const screwMat = createMat({ texture: 'polished_chrome', color: '#94a3b8', roughness: 0.22, metalness: 0.9 });
  const footMat = createMat({ color: '#09090b', roughness: 0.85, metalness: 0.05 });
  const sx = w * 0.5 - 0.18;
  const sz = d * 0.5 - 0.18;
  for (const [cx, cz] of [[-sx, -sz], [sx, -sz], [-sx, sz], [sx, sz]]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 6), screwMat);
    screw.position.set(cx, h + 0.018, cz);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.035, 12), footMat);
    foot.position.set(cx, 0.017, cz);
    g.add(screw, foot);
  }
  return g;
}

export function buildArduinoUno(createMat: CreateMatFn): THREE.Group {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.03, 0.54),
    createMat({ color: '#0284c7', roughness: 0.35, metalness: 0.22, clearcoat: 0.35 })
  );
  pcb.castShadow = true;
  g.add(pcb);

  const metalMat = createMat({ texture: 'polished_chrome', color: '#cbd5e1', roughness: 0.2, metalness: 0.92 });
  const blackMat = createMat({ color: '#18181b', roughness: 0.55, metalness: 0.15 });

  // USB-B silver port & DC barrel jack
  const usb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.13), metalMat);
  usb.position.set(-0.32, 0.07, -0.13);
  const dcJack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.09), blackMat);
  dcJack.position.set(-0.33, 0.065, 0.16);

  // ATmega328P DIP IC
  const ic = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.09), blackMat);
  ic.position.set(0.05, 0.038, 0.05);

  // 16 MHz crystal oscillator
  const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.04), metalMat);
  xtal.position.set(-0.1, 0.03, -0.02);

  // Female pin headers (top & bottom edges)
  const hdrTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.035), blackMat);
  hdrTop.position.set(0.08, 0.05, -0.23);
  const hdrBot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.035), blackMat);
  hdrBot.position.set(0.1, 0.05, 0.23);

  // Tiny power & TX indicator LEDs (subtle, non-blooming)
  const pwrLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.02, 0.015),
    createMat({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.35 })
  );
  pwrLed.position.set(0.24, 0.022, -0.14);

  g.add(usb, dcJack, ic, xtal, hdrTop, hdrBot, pwrLed);
  return g;
}

export function buildL298NDriver(createMat: CreateMatFn): THREE.Group {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.028, 0.46),
    createMat({ color: '#b91c1c', roughness: 0.35, metalness: 0.2 })
  );
  pcb.castShadow = true;
  g.add(pcb);

  const heatsinkMat = createMat({ color: '#18181b', roughness: 0.35, metalness: 0.78 });
  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.06), heatsinkMat);
  hsBase.position.set(0, 0.125, -0.08);
  g.add(hsBase);
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.11), heatsinkMat);
    fin.position.set(i * 0.048, 0.125, -0.12);
    g.add(fin);
  }

  // Blue screw terminal blocks
  const termMat = createMat({ color: '#0284c7', roughness: 0.45, metalness: 0.1 });
  const termL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.15), termMat);
  termL.position.set(-0.18, 0.06, 0);
  const termR = termL.clone();
  termR.position.set(0.18, 0.06, 0);
  const termF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.08), termMat);
  termF.position.set(0, 0.06, 0.18);
  g.add(termL, termR, termF);
  return g;
}

export function buildWheelAssembly(radius: number, width: number, createMat: CreateMatFn): THREE.Group {
  const g = new THREE.Group();
  const tireMat = createMat({ color: '#18181b', roughness: 0.82, metalness: 0.06 });
  const rimMat = createMat({ color: '#eab308', roughness: 0.35, metalness: 0.25 });

  // Outer rubber tire
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 28), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);

  // Tread ribs
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.14, 0.025, width * 0.96), tireMat);
    rib.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    rib.rotation.z = a + Math.PI / 2;
    g.add(rib);
  }

  // Inner rim & spokes
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width * 0.72, 20), rimMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width * 1.06, 14),
    createMat({ color: '#e2e8f0', roughness: 0.25, metalness: 0.85 })
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

export function buildMicroServo(createMat: CreateMatFn, color = '#0284c7'): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = createMat({ color, roughness: 0.35, metalness: 0.2, opacity: 0.92 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.13), bodyMat);
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.13), bodyMat);
  flange.position.y = 0.04;
  const gearbox = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.06, 16), bodyMat);
  gearbox.position.set(0.05, 0.14, 0);
  const horn = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.02, 0.045),
    createMat({ color: '#f8fafc', roughness: 0.4, metalness: 0.1 })
  );
  horn.position.set(0.08, 0.18, 0);
  g.add(body, flange, gearbox, horn);
  return g;
}

export function buildLatheBeaker(
  radius: number,
  height: number,
  createMat: CreateMatFn,
  liquidHeightFrac = 0.68,
  liquidColor = '#38bdf8'
): { group: THREE.Group; liquidMat: THREE.MeshPhysicalMaterial } {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(radius * 0.96, 0),
    new THREE.Vector2(radius, 0.05),
    new THREE.Vector2(radius, height - 0.06),
    new THREE.Vector2(radius * 1.08, height),
  ];
  const glassGeo = new THREE.LatheGeometry(pts, 36);
  const glassMat = createMat({
    color: '#e0f2fe',
    roughness: 0.06,
    metalness: 0.02,
    transmission: 0.72,
    opacity: 0.34,
    doubleSided: true,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.castShadow = true;
  g.add(glass);

  // Subtle white graduation rings
  const tickMat = createMat({ color: '#e2e8f0', roughness: 0.5, opacity: 0.45 });
  for (let i = 1; i <= 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.003, 0.005, 6, 32, Math.PI * 0.45), tickMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = (height * i) / 5;
    g.add(ring);
  }

  const liquidMat = createMat({
    color: liquidColor,
    roughness: 0.08,
    metalness: 0.02,
    opacity: 0.68,
  });
  const liqH = Math.max(0.05, height * liquidHeightFrac);
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.93, radius * 0.93, liqH, 28),
    liquidMat
  );
  liquid.position.y = liqH * 0.5 + 0.025;
  g.add(liquid);

  return { group: g, liquidMat };
}

export function buildLatheFlask(
  baseR: number,
  neckR: number,
  height: number,
  createMat: CreateMatFn,
  liquidColor = '#8b5cf6'
): { group: THREE.Group; liquidMat: THREE.MeshPhysicalMaterial } {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(baseR * 0.9, 0),
    new THREE.Vector2(baseR, 0.06),
    new THREE.Vector2(neckR, height * 0.68),
    new THREE.Vector2(neckR, height * 0.94),
    new THREE.Vector2(neckR * 1.22, height),
  ];
  const glassGeo = new THREE.LatheGeometry(pts, 36);
  const glassMat = createMat({
    color: '#e0f2fe',
    roughness: 0.06,
    transmission: 0.72,
    opacity: 0.34,
    doubleSided: true,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  g.add(glass);

  const liquidMat = createMat({ color: liquidColor, roughness: 0.08, opacity: 0.72 });
  const liqPts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.03),
    new THREE.Vector2(baseR * 0.92, 0.04),
    new THREE.Vector2(baseR * 0.66, height * 0.38),
    new THREE.Vector2(0.01, height * 0.38),
  ];
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(liqPts, 28), liquidMat);
  g.add(liquid);
  return { group: g, liquidMat };
}

export function buildDetailedSyringe(
  radius: number,
  length: number,
  fluidColor: string,
  createMat: CreateMatFn
): { group: THREE.Group; plunger: THREE.Group } {
  const g = new THREE.Group();
  const glassMat = createMat({
    color: '#e0f2fe',
    roughness: 0.08,
    transmission: 0.68,
    opacity: 0.36,
  });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 20), glassMat);
  const flange = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.65, radius * 1.65, 0.03, 18),
    glassMat
  );
  flange.position.y = length * 0.5;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.25, 0.14, 12), glassMat);
  nozzle.position.y = -length * 0.5 - 0.06;

  const fluid = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, length * 0.56, 18),
    createMat({ color: fluidColor, roughness: 0.12, opacity: 0.78 })
  );
  fluid.position.y = -length * 0.18;

  // Plunger group (movable)
  const plunger = new THREE.Group();
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, 0.08, 16),
    createMat({ color: '#18181b', roughness: 0.75 })
  );
  seal.position.y = length * 0.1;
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, length * 0.82, 10),
    createMat({ color: '#e2e8f0', roughness: 0.3, metalness: 0.4 })
  );
  rod.position.y = length * 0.52;
  const thumbPad = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.15, radius * 1.15, 0.03, 16),
    createMat({ color: '#cbd5e1', roughness: 0.3, metalness: 0.5 })
  );
  thumbPad.position.y = length * 0.94;
  plunger.add(seal, rod, thumbPad);

  g.add(barrel, flange, nozzle, fluid, plunger);
  return { group: g, plunger };
}
