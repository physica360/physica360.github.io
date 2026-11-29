import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

function buildTileSvg(iconSvgInner: string, size: number, paddingRatio = 0.14): Buffer {
  const pad = Math.round(size * paddingRatio);
  const innerSize = size - pad * 2;
  const radius = Math.round(size * 0.22);

  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <radialGradient id="tile-glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#0A0A0B" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${size}" height="${size}" rx="${radius}" fill="#0A0A0B" />
      <rect width="${size}" height="${size}" rx="${radius}" fill="url(#tile-glow)" />
      <rect x="0.5" y="0.5" width="${size - 1}" height="${size - 1}" rx="${radius}" fill="none" stroke="#FFFFFF" stroke-opacity="0.08" />
      <svg x="${pad}" y="${pad}" width="${innerSize}" height="${innerSize}" viewBox="0 0 120 120">
        ${iconSvgInner}
      </svg>
    </svg>
  `);
}

function buildMultiSizeIco(pngBuffers: Array<{ size: number; data: Buffer }>): Buffer {
  const count = pngBuffers.length;
  const headerSize = 6 + count * 16;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(count, 4); // count

  const dirEntries: Buffer[] = [];
  let offset = headerSize;
  for (const item of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 0);
    entry.writeUInt8(item.size >= 256 ? 0 : item.size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(item.data.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += item.data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers.map((p) => p.data)]);
}

async function main() {
  const simpleSvgPath = path.join(PUBLIC_DIR, 'brand/physica360-icon-simple.svg');
  const fullIconPath = path.join(PUBLIC_DIR, 'brand/physica360-icon.svg');

  const simpleRaw = fs.readFileSync(simpleSvgPath, 'utf-8');
  const simpleInner = simpleRaw
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  const fullRaw = fs.readFileSync(fullIconPath, 'utf-8');
  const fullInner = fullRaw
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  // 1. public/favicon.svg (rounded #0A0A0B tile + simple vector icon)
  const faviconSvgBuf = buildTileSvg(simpleInner, 120, 0.12);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), faviconSvgBuf);

  // 2. public/favicon.ico (16, 32, 48)
  const icoSizes = [16, 32, 48];
  const icoPngs: Array<{ size: number; data: Buffer }> = [];
  for (const sz of icoSizes) {
    const buf = await sharp(buildTileSvg(simpleInner, 128, 0.12))
      .resize(sz, sz)
      .png()
      .toBuffer();
    icoPngs.push({ size: sz, data: buf });
  }
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.ico'), buildMultiSizeIco(icoPngs));

  // 3. PNG app icons
  await sharp(buildTileSvg(simpleInner, 128, 0.12))
    .resize(32, 32)
    .png()
    .toFile(path.join(PUBLIC_DIR, 'favicon-32x32.png'));

  await sharp(buildTileSvg(simpleInner, 256, 0.14))
    .resize(180, 180)
    .png()
    .toFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'));

  await sharp(buildTileSvg(simpleInner, 256, 0.14))
    .resize(192, 192)
    .png()
    .toFile(path.join(PUBLIC_DIR, 'icon-192.png'));

  await sharp(buildTileSvg(simpleInner, 512, 0.14))
    .resize(512, 512)
    .png()
    .toFile(path.join(PUBLIC_DIR, 'icon-512.png'));

  // Maskable icon with generous safe-zone padding (24%)
  await sharp(buildTileSvg(simpleInner, 512, 0.24))
    .resize(512, 512)
    .png()
    .toFile(path.join(PUBLIC_DIR, 'icon-maskable-512.png'));

  // 4. public/og-default.jpg (1200x630, < 300 KB): dark #0A0A0B + subtle violet glow + full lockup centered
  const ogSvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <defs>
        <radialGradient id="og-bg-glow" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.22" />
          <stop offset="55%" stop-color="#6366F1" stop-opacity="0.08" />
          <stop offset="100%" stop-color="#0A0A0B" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="og-num" x1="650" y1="220" x2="880" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#A855F7" />
          <stop offset="50%" stop-color="#8B5CF6" />
          <stop offset="100%" stop-color="#60A5FA" />
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="#0A0A0B" />
      <rect width="1200" height="630" fill="url(#og-bg-glow)" />
      <svg x="220" y="210" width="190" height="190" viewBox="0 0 120 120">
        ${fullInner}
      </svg>
      <text x="440" y="318" font-family="Arial, Helvetica, sans-serif" font-size="96" font-weight="700" letter-spacing="-2" fill="#FFFFFF">Physica</text>
      <text x="802" y="318" font-family="Georgia, 'Times New Roman', serif" font-size="104" font-style="italic" font-weight="400" fill="url(#og-num)">360</text>
      <text x="676" y="362" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="600" letter-spacing="8" fill="#A1A1AA">SCIENCE IN <tspan fill="#8B5CF6" font-weight="700">360</tspan></text>
      <text x="600" y="510" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#9494A8">Interactive 3D Physics, Anatomy &amp; Engineering Studio</text>
    </svg>
  `);

  await sharp(ogSvg)
    .jpeg({ quality: 86, progressive: true })
    .toFile(path.join(PUBLIC_DIR, 'og-default.jpg'));

  const ogSizeKb = Math.round(fs.statSync(path.join(PUBLIC_DIR, 'og-default.jpg')).size / 1024);
  console.log(`Generated favicons, app icons, and og-default.jpg (${ogSizeKb} KB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
