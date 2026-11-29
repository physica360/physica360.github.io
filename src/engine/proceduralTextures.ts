import * as THREE from 'three';

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createBrushedMetalTexture(
  baseHex: string,
  streakHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = streakHex;
  for (let i = 0; i < 320; i++) {
    ctx.globalAlpha = 0.04 + (i % 7) * 0.015;
    ctx.lineWidth = 1;
    const y = (i * 19.3) % 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return configureColorTexture(canvas, maxAnisotropy, 2, 2);
}

export function createGasGiantTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#6B5847');
  grad.addColorStop(0.14, '#A88E72');
  grad.addColorStop(0.26, '#D6C0A1');
  grad.addColorStop(0.38, '#9A7C5F');
  grad.addColorStop(0.5, '#E2CFB4');
  grad.addColorStop(0.62, '#B69473');
  grad.addColorStop(0.76, '#876B52');
  grad.addColorStop(0.88, '#C8B093');
  grad.addColorStop(1.0, '#5A4A3C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,244,228,0.06)' : 'rgba(40,28,20,0.08)';
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.save();
  ctx.translate(310, 148);
  ctx.scale(1.8, 1);
  const stormGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
  stormGrad.addColorStop(0, 'rgba(235, 166, 110, 0.85)');
  stormGrad.addColorStop(0.6, 'rgba(182, 118, 76, 0.45)');
  stormGrad.addColorStop(1, 'rgba(182, 118, 76, 0)');
  ctx.fillStyle = stormGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createMarsSurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#F1ECE4'); // North polar CO2 cap
  grad.addColorStop(0.08, '#C96A3B');
  grad.addColorStop(0.32, '#B6512B');
  grad.addColorStop(0.52, '#D37645');
  grad.addColorStop(0.75, '#9A4021');
  grad.addColorStop(0.92, '#BA5C31');
  grad.addColorStop(1.0, '#ECE5DA'); // South polar cap
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Dark basaltic Syrtis Major & Acidalia basins
  const basins: [number, number, number, number, string][] = [
    [130, 115, 68, 36, 'rgba(72, 28, 16, 0.42)'],
    [350, 95, 84, 42, 'rgba(84, 34, 18, 0.36)'],
    [255, 165, 95, 32, 'rgba(66, 25, 14, 0.34)'],
    [440, 145, 58, 28, 'rgba(235, 148, 96, 0.25)'],
  ];
  for (const [bx, by, rx, ry, col] of basins) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Valles Marineris canyon scar
  ctx.strokeStyle = 'rgba(54, 18, 10, 0.65)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(190, 134);
  ctx.bezierCurveTo(235, 128, 285, 142, 338, 136);
  ctx.stroke();

  // Impact craters & Olympus Mons shield rim
  for (let i = 0; i < 65; i++) {
    const cx = (i * 83 + 29) % 512;
    const cy = 28 + ((i * 47 + 19) % 200);
    const r = 2 + (i % 7) * 1.4;
    ctx.fillStyle = 'rgba(64, 24, 12, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 175, 125, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - 0.6, cy - 0.6, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createEarthSurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, 256);
  ocean.addColorStop(0.0, '#E2EEF8');
  ocean.addColorStop(0.08, '#1B4F8A');
  ocean.addColorStop(0.5, '#0F3B73');
  ocean.addColorStop(0.92, '#1A4B84');
  ocean.addColorStop(1.0, '#E6F0FA');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 512, 256);

  // Stylized landmass clusters
  const landmasses: [number, number, number, number, string][] = [
    [110, 95, 52, 38, '#3B7A57'], // Americas North
    [142, 165, 32, 46, '#488A5C'], // Americas South
    [275, 92, 64, 34, '#4F8456'], // Eurasia West
    [358, 102, 76, 38, '#6B8E5B'], // Asia
    [282, 152, 42, 46, '#B59B62'], // Africa Sahara/Savanna
    [422, 182, 34, 24, '#B9804F'], // Australia
  ];
  for (const [lx, ly, rx, ry, color] of landmasses) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(lx, ly, rx, ry, 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Inner highland warmth
    ctx.fillStyle = 'rgba(218, 192, 134, 0.35)';
    ctx.beginPath();
    ctx.ellipse(lx + rx * 0.12, ly - ry * 0.1, rx * 0.55, ry * 0.45, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft wispy atmospheric cloud bands
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  for (let i = 0; i < 24; i++) {
    ctx.lineWidth = 2.5 + (i % 4) * 2;
    const y = 30 + ((i * 29) % 196);
    const x = (i * 71) % 440;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 48, y - 10 + (i % 20), x + 98, y + 4);
    ctx.stroke();
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createVolcanoRockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242126';
  ctx.fillRect(0, 0, 256, 256);

  // Basalt vertical ridges & ash layers
  for (let i = 0; i < 160; i++) {
    const x = (i * 17.3) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 58, 62, 0.35)' : 'rgba(14, 12, 16, 0.45)';
    ctx.fillRect(x, 0, 3 + (i % 4), 256);
  }

  // Subtle glowing magma veins near upper slopes
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) {
    const startX = 24 + i * 48;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.bezierCurveTo(startX - 10, 60, startX + 12, 110, startX - 4, 155);
    ctx.stroke();
  }

  return configureColorTexture(canvas, maxAnisotropy, 2, 1);
}

export function createLavaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 140);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.42, '#FB923C');
  grad.addColorStop(0.78, '#EA580C');
  grad.addColorStop(1, '#7C2D12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Dark cooling crust islands
  ctx.fillStyle = 'rgba(32, 16, 12, 0.42)';
  for (let i = 0; i < 18; i++) {
    const x = (i * 47 + 20) % 236;
    const y = (i * 73 + 15) % 236;
    ctx.beginPath();
    ctx.ellipse(x, y, 10 + (i % 9), 5 + (i % 6), i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createPlanetaryRingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 32);

  for (let x = 0; x < 512; x++) {
    const t = x / 512;
    if (t < 0.06 || t > 0.96) continue;
    if (t > 0.57 && t < 0.64) continue;
    const density =
      0.22 +
      0.55 * Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * 95) * Math.cos(t * 27));
    const r = Math.round(195 + 38 * Math.sin(t * 14));
    const g = Math.round(178 + 30 * Math.sin(t * 14));
    const b = Math.round(154 + 22 * Math.cos(t * 11));
    ctx.fillStyle = `rgba(${r},${g},${b},${Math.max(0.05, Math.min(0.88, density))})`;
    ctx.fillRect(x, 0, 1, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createOpticalBreadboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#15141A';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(244, 182, 120, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  for (let x = 16; x < 256; x += 32) {
    for (let y = 16; y < 256; y += 32) {
      ctx.fillStyle = '#070609';
      ctx.beginPath();
      ctx.arc(x, y, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 210, 198, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return configureColorTexture(canvas, maxAnisotropy, 5, 3);
}

export function createConveyorBeltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1A1820';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = '#26232E';
    ctx.fillRect(x, 0, 10, 256);
    ctx.fillStyle = '#100E14';
    ctx.fillRect(x + 10, 0, 6, 256);
  }

  ctx.fillStyle = 'rgba(244, 182, 120, 0.28)';
  ctx.fillRect(0, 124, 256, 8);

  return configureColorTexture(canvas, maxAnisotropy, 6, 1);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createStudioGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0, 0, 512, 512);

  return configureColorTexture(canvas, maxAnisotropy, 18, 18);
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates paired Albedo, Bump, and Roughness maps representing realistic
 * striated cardiac myocardium tissue with micro-vascular grain and wet sheen variation.
 */
export function createMyocardiumPBRSet(maxAnisotropy: number): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base deep organic cardiac muscle tone
  const baseGrad = aCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#8C2327');
  baseGrad.addColorStop(0.45, '#9F2B2E');
  baseGrad.addColorStop(0.75, '#7E1E22');
  baseGrad.addColorStop(1, '#92262A');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#6A6A6A';
  rCtx.fillRect(0, 0, size, size);

  // Subtle biological mottling & sub-epicardial adipose variation
  for (let i = 0; i < 42; i++) {
    const cx = (i * 137) % size;
    const cy = (i * 89) % size;
    const rad = 26 + (i % 5) * 18;
    const g = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    if (i % 6 === 0) {
      g.addColorStop(0, 'rgba(210, 155, 112, 0.20)');
      g.addColorStop(1, 'rgba(210, 155, 112, 0)');
    } else {
      g.addColorStop(0, 'rgba(72, 14, 18, 0.24)');
      g.addColorStop(1, 'rgba(72, 14, 18, 0)');
    }
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Oblique striated cardiac muscle fiber bundles (helical myocardium weave)
  for (let i = 0; i < 420; i++) {
    const y0 = (i * 17.3) % size;
    const wave = Math.sin(i * 0.43) * 28;
    const bright = i % 2 === 0;

    aCtx.strokeStyle = bright
      ? 'rgba(186, 68, 66, 0.17)'
      : 'rgba(62, 12, 16, 0.22)';
    aCtx.lineWidth = 1.2 + (i % 3) * 0.7;
    aCtx.beginPath();
    aCtx.moveTo(0, y0);
    aCtx.bezierCurveTo(
      size * 0.33,
      y0 + wave,
      size * 0.66,
      y0 - wave * 0.7,
      size,
      y0 + 18
    );
    aCtx.stroke();

    bCtx.strokeStyle = bright
      ? 'rgba(225, 225, 225, 0.24)'
      : 'rgba(35, 35, 35, 0.26)';
    bCtx.lineWidth = 1.6;
    bCtx.beginPath();
    bCtx.moveTo(0, y0);
    bCtx.bezierCurveTo(
      size * 0.33,
      y0 + wave,
      size * 0.66,
      y0 - wave * 0.7,
      size,
      y0 + 18
    );
    bCtx.stroke();

    rCtx.strokeStyle = bright
      ? 'rgba(75, 75, 75, 0.25)'
      : 'rgba(145, 145, 145, 0.22)';
    rCtx.lineWidth = 2.0;
    rCtx.beginPath();
    rCtx.moveTo(0, y0);
    rCtx.bezierCurveTo(
      size * 0.33,
      y0 + wave,
      size * 0.66,
      y0 - wave * 0.7,
      size,
      y0 + 18
    );
    rCtx.stroke();
  }

  // Fine surface micro-capillary web
  aCtx.strokeStyle = 'rgba(138, 18, 28, 0.28)';
  aCtx.lineWidth = 0.85;
  for (let i = 0; i < 48; i++) {
    let x = (i * 97) % size;
    let y = (i * 61) % size;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += Math.cos(i + s * 1.1) * 14;
      y += Math.sin(i * 0.7 + s) * 14;
      aCtx.lineTo(x, y);
    }
    aCtx.stroke();
  }

  return {
    map: configureColorTexture(albedoCanvas, maxAnisotropy, 2, 2),
    bumpMap: configureDataTexture(bumpCanvas, maxAnisotropy, 2, 2),
    roughnessMap: configureDataTexture(roughCanvas, maxAnisotropy, 2, 2),
  };
}

export function createBrushedMetalPBRSet(
  baseHex: string,
  streakHex: string,
  maxAnisotropy: number
): PBRTextureSet {
  const size = 256;
  const map = createBrushedMetalTexture(baseHex, streakHex, maxAnisotropy);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#4A4A4A';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 280; i++) {
    const y = (i * 19.7) % size;
    const shade = i % 2 === 0 ? 180 : 75;
    bCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.22)`;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();

    const rShade = 55 + (i % 6) * 14;
    rCtx.strokeStyle = `rgba(${rShade},${rShade},${rShade},0.3)`;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();
  }

  return {
    map,
    bumpMap: configureDataTexture(bumpCanvas, maxAnisotropy, 2, 2),
    roughnessMap: configureDataTexture(roughCanvas, maxAnisotropy, 2, 2),
  };
}

/**
 * Generates monochrome chalk/graphite stipple texture for the Ink Orbit Hero sculpture.
 */
export function createInkChalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const bright = 35 + ((i * 29) % 175);
    const alpha = 0.04 + ((i * 13) % 24) * 0.008;
    ctx.fillStyle = `rgba(${bright},${bright},${bright},${alpha})`;
    ctx.fillRect(px, py, 1.4, 1.4);
  }

  // Delicate ink dry-brush horizontal striations
  for (let i = 0; i < 95; i++) {
    const y = (i * 11.3) % size;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(245,245,247,0.09)' : 'rgba(10,10,11,0.28)';
    ctx.lineWidth = 0.8 + (i % 3) * 0.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.35, y + 6, size * 0.7, y - 6, size, y);
    ctx.stroke();
  }

  return configureColorTexture(canvas, maxAnisotropy, 2, 2);
}

/**
 * Procedural PBR textures for pulmonary pleura & lung tissue:
 * Fine polygonal lobule markings, alveolar capillary networks, and glistening pleural sheen.
 */
export function createPleuraPBRSet(maxAnisotropy: number): PBRTextureSet {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm healthy pulmonary tissue gradient
  const grad = ctx.createRadialGradient(size * 0.45, size * 0.4, 20, size * 0.5, size * 0.5, size * 0.65);
  grad.addColorStop(0, '#E07584');
  grad.addColorStop(0.5, '#C8576A');
  grad.addColorStop(0.85, '#B04256');
  grad.addColorStop(1, '#923344');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Microscopic secondary pulmonary lobules (polygonal septa)
  ctx.strokeStyle = 'rgba(255, 200, 210, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 70; i++) {
    const cx = (i * 73) % size;
    const cy = (i * 97) % size;
    const r = 18 + (i % 5) * 8;
    ctx.beginPath();
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3 + (i % 3);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (j === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Branching capillary micro-veins
  ctx.strokeStyle = 'rgba(120, 20, 40, 0.28)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 45; i++) {
    let x = (i * 37) % size;
    let y = (i * 59) % size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.sin(i * 3 + s) * 22);
      y += (Math.cos(i * 2 + s) * 22);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Normal / Bump Map
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2800; i++) {
    const bx = (Math.sin(i * 19.3) * 43758.5) % size;
    const by = (Math.cos(i * 31.7) * 43758.5) % size;
    const bright = 110 + (i % 35);
    bCtx.fillStyle = `rgba(${bright},${bright},${bright},0.24)`;
    bCtx.fillRect(Math.abs(bx), Math.abs(by), 2, 2);
  }

  // Roughness Map (Glistening moist pleura)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#3A3A3A'; // Low roughness = high specular sheen
  rCtx.fillRect(0, 0, size, size);

  return {
    map: configureColorTexture(canvas, maxAnisotropy, 1, 1),
    bumpMap: configureDataTexture(bCanvas, maxAnisotropy, 1, 1),
    roughnessMap: configureDataTexture(rCanvas, maxAnisotropy, 1, 1),
  };
}

/**
 * Rich beveled mahogany wood texture for Newton's Cradle base
 */
export function createPolishedWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm cherry/mahogany base
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#5C2416');
  grad.addColorStop(0.3, '#7E3422');
  grad.addColorStop(0.65, '#562114');
  grad.addColorStop(1, '#6E2C1C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Growth rings & wood grain striations
  for (let i = 0; i < 350; i++) {
    const y = (i * 1.5) % size;
    const wave = Math.sin(y * 0.04) * 8 + Math.cos(y * 0.08) * 4;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(38, 12, 6, 0.45)' : 'rgba(168, 84, 58, 0.22)';
    ctx.lineWidth = 0.8 + (i % 3) * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y + wave, size * 0.7, y - wave, size, y);
    ctx.stroke();
  }

  return configureColorTexture(canvas, maxAnisotropy, 2, 2);
}


