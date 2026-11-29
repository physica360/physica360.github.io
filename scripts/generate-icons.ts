import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildTileSvg(iconSvgInner: string, size: number, paddingRatio = 0.14): Buffer {
  const pad = Math.round(size * paddingRatio);
  const innerSize = size - pad * 2;
  const radius = Math.round(size * 0.22);

  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <radialGradient id="tile-glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#0A0A0B" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="tile-stroke" x1="0" y1="0" x2="${size}" y2="${size}" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#C084FC" stop-opacity="0.7" />
          <stop offset="100%" stop-color="#6D28D9" stop-opacity="0.35" />
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" rx="${radius}" fill="#0A0A0B" />
      <rect width="${size}" height="${size}" rx="${radius}" fill="url(#tile-glow)" />
      <rect x="1.5" y="1.5" width="${size - 3}" height="${size - 3}" rx="${Math.max(2, radius - 1)}" fill="none" stroke="url(#tile-stroke)" stroke-width="2.5" />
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
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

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

  const simpleInner = fs
    .readFileSync(simpleSvgPath, 'utf-8')
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  const fullInner = fs
    .readFileSync(fullIconPath, 'utf-8')
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  // 1. public/favicon.svg
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), buildTileSvg(simpleInner, 120, 0.14));

  // 2. public/favicon.ico (16, 32, 48)
  const icoPngs: Array<{ size: number; data: Buffer }> = [];
  for (const sz of [16, 32, 48]) {
    const buf = await sharp(buildTileSvg(simpleInner, 128, 0.14)).resize(sz, sz).png().toBuffer();
    icoPngs.push({ size: sz, data: buf });
  }
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.ico'), buildMultiSizeIco(icoPngs));

  // 3. PNG app icons
  await sharp(buildTileSvg(simpleInner, 128, 0.14)).resize(32, 32).png().toFile(path.join(PUBLIC_DIR, 'favicon-32x32.png'));
  await sharp(buildTileSvg(simpleInner, 256, 0.15)).resize(180, 180).png().toFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'));
  await sharp(buildTileSvg(simpleInner, 256, 0.15)).resize(192, 192).png().toFile(path.join(PUBLIC_DIR, 'icon-192.png'));
  await sharp(buildTileSvg(simpleInner, 512, 0.15)).resize(512, 512).png().toFile(path.join(PUBLIC_DIR, 'icon-512.png'));
  await sharp(buildTileSvg(simpleInner, 512, 0.24)).resize(512, 512).png().toFile(path.join(PUBLIC_DIR, 'icon-maskable-512.png'));

  // 4. public/og-default.jpg (preserve custom brand board image if already present)
  const defaultOgPath = path.join(PUBLIC_DIR, 'og-default.jpg');
  if (!fs.existsSync(defaultOgPath)) {
    const ogSvg = Buffer.from(`
      <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
        <defs>
          <radialGradient id="og-bg-glow" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.24" />
            <stop offset="55%" stop-color="#4C1D95" stop-opacity="0.1" />
            <stop offset="100%" stop-color="#0A0A0B" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="og-num" x1="650" y1="220" x2="900" y2="340" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#F3E8FF" />
            <stop offset="50%" stop-color="#C084FC" />
            <stop offset="100%" stop-color="#7C3AED" />
          </linearGradient>
        </defs>
        <rect width="1200" height="630" fill="#0A0A0B" />
        <rect width="1200" height="630" fill="url(#og-bg-glow)" />
        <svg x="200" y="205" width="185" height="185" viewBox="0 0 120 120">${fullInner}</svg>
        <text x="420" y="316" font-family="Arial, Helvetica, sans-serif" font-size="94" font-weight="700" letter-spacing="-2" fill="#FFFFFF">Physica</text>
        <text x="774" y="316" font-family="Arial, Helvetica, sans-serif" font-size="94" font-weight="700" letter-spacing="-1" fill="url(#og-num)">360°</text>
        <text x="762" y="362" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="600" letter-spacing="7.5" fill="#A1A1AA">SCIENCE IN 360</text>
        <text x="600" y="510" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#A5A6C2">3D Model Explainer for Physics, Anatomy &amp; Engineering</text>
      </svg>
    `);
    await sharp(ogSvg).jpeg({ quality: 86, progressive: true }).toFile(defaultOgPath);
  }

  // 5. Per-model 1200x630 OG cards in public/og/{slug}.jpg from existing model thumbnails
  const catalogPath = path.join(ROOT, 'src/data/seoCatalog.json');
  const ogDir = path.join(PUBLIC_DIR, 'og');
  fs.mkdirSync(ogDir, { recursive: true });
  if (fs.existsSync(catalogPath)) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as Array<{
      slug: string;
      title: string;
      category: string;
      ogImagePath: string;
    }>;

    for (const item of catalog) {
      const thumbSrc = path.join(PUBLIC_DIR, 'og/models', `${item.slug}.jpg`);
      const outOg = path.join(ogDir, `${item.slug}.jpg`);
      const overlay = Buffer.from(`
        <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
          <defs>
            <linearGradient id="ov" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#0A0A0B" stop-opacity="0.94" />
              <stop offset="55%" stop-color="#0A0A0B" stop-opacity="0.72" />
              <stop offset="100%" stop-color="#0A0A0B" stop-opacity="0.35" />
            </linearGradient>
          </defs>
          <rect width="1200" height="630" fill="url(#ov)" />
          <svg x="64" y="64" width="68" height="68" viewBox="0 0 120 120">${fullInner}</svg>
          <text x="148" y="108" font-family="Arial, Helvetica, sans-serif" font-size="36" font-weight="700" fill="#FFFFFF">Physica<tspan fill="#C084FC">360°</tspan></text>
          <rect x="64" y="210" width="260" height="32" rx="16" fill="#8B5CF6" fill-opacity="0.24" stroke="#A78BFA" stroke-opacity="0.5" />
          <text x="194" y="231" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700" letter-spacing="1.5" fill="#E9D5FF">${escapeXml(item.category.toUpperCase())}</text>
          <text x="64" y="320" font-family="Arial, Helvetica, sans-serif" font-size="54" font-weight="700" fill="#FFFFFF">${escapeXml(item.title.slice(0, 32))}</text>
          <text x="64" y="380" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#C4B5FD">Interactive 3D Simulation &amp; Physics Explainer</text>
          <text x="64" y="546" font-family="Arial, Helvetica, sans-serif" font-size="20" letter-spacing="4" fill="#9494A8">SCIENCE IN 360</text>
        </svg>
      `);

      if (fs.existsSync(thumbSrc)) {
        await sharp(thumbSrc)
          .resize(1200, 630, { fit: 'cover', position: 'center' })
          .composite([{ input: overlay, top: 0, left: 0 }])
          .jpeg({ quality: 82, progressive: true })
          .toFile(outOg);
      }
      item.ogImagePath = fs.existsSync(outOg) ? `/og/${item.slug}.jpg` : '/og-default.jpg';
    }
    fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf-8');
  }

  const ogSizeKb = Math.round(fs.statSync(path.join(PUBLIC_DIR, 'og-default.jpg')).size / 1024);
  console.log(`Generated Mobius P favicons, app icons, og-default.jpg (${ogSizeKb} KB), and per-model 1200x630 OG images.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
