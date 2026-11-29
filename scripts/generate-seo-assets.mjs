import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import esbuild from 'esbuild';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function toSlug(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main() {
  // 1. Bundle src/data/presets.ts with esbuild, stubbing image imports to their resolved file path
  const result = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src/data/presets.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    plugins: [
      {
        name: 'image-path-stub',
        setup(build) {
          build.onResolve({ filter: /\.(jpg|jpeg|png|webp|svg)$/i }, (args) => {
            const resolved = path.resolve(args.resolveDir, args.path);
            return { path: resolved, namespace: 'img-stub' };
          });
          build.onLoad({ filter: /.*/, namespace: 'img-stub' }, (args) => {
            return { contents: `export default ${JSON.stringify(args.path)};`, loader: 'js' };
          });
        },
      },
    ],
  });

  const code = result.outputFiles[0].text;
  const tmpMod = path.join(ROOT, 'scripts/.tmp-presets-eval.mjs');
  fs.writeFileSync(tmpMod, code, 'utf-8');
  const mod = await import(`file://${tmpMod.replace(/\\/g, '/')}?t=${Date.now()}`);
  fs.unlinkSync(tmpMod);

  const presets = mod.PRESET_SHOWCASE || [];
  console.log(`Extracted ${presets.length} presets.`);

  const ogModelsDir = path.join(ROOT, 'public/og/models');
  fs.mkdirSync(ogModelsDir, { recursive: true });

  const catalog = [];

  for (const item of presets) {
    const spec = item.spec;
    const slug = toSlug(spec.title || spec.id);
    const outFile = path.join(ogModelsDir, `${slug}.jpg`);

    // Resolve source image path (either bundled file path from stub or public/thumbs/...)
    let srcImg = item.thumbnail;
    if (typeof srcImg === 'string' && srcImg.startsWith('/')) {
      srcImg = path.join(ROOT, 'public', srcImg.slice(1));
    }

    if (srcImg && fs.existsSync(srcImg)) {
      await sharp(srcImg)
        .resize(1000, 525, { fit: 'cover', position: 'center' })
        .jpeg({ quality: 80, progressive: true })
        .toFile(outFile);
    }

    catalog.push({
      id: spec.id,
      slug,
      title: spec.title,
      subtitle: spec.subtitle,
      category: spec.category,
      explanation: spec.explanation,
      funFact: spec.funFact || '',
      keyEquation: item.keyEquation || '',
      domainNote: item.domainNote || '',
      gradeLevel: item.gradeLevel || '',
      ogImagePath: fs.existsSync(outFile) ? `/og/models/${slug}.jpg` : '/og-default.jpg',
    });
  }

  fs.writeFileSync(
    path.join(ROOT, 'src/data/seoCatalog.json'),
    JSON.stringify(catalog, null, 2),
    'utf-8'
  );
  console.log(`Wrote src/data/seoCatalog.json (${catalog.length} entries).`);

  // 2. Generate public/og-default.jpg at exactly 1200x630 (< 300 KB) with dark gradient + KINETIX 3D wordmark
  const heroBg = path.join(ROOT, 'src/assets/images/preset_earth_magnetosphere_1795285712378.jpg');
  const overlaySvg = Buffer.from(`
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#06060C" stop-opacity="0.88" />
          <stop offset="55%" stop-color="#0B0B1A" stop-opacity="0.62" />
          <stop offset="100%" stop-color="#06060C" stop-opacity="0.85" />
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#bgGrad)" />
      <rect x="64" y="64" width="210" height="34" rx="17" fill="#7C3AED" fill-opacity="0.28" stroke="#A78BFA" stroke-opacity="0.5" />
      <text x="169" y="86" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="bold" letter-spacing="2" fill="#DDD6FE">WEBGL2 3D STUDIO</text>
      <text x="64" y="290" font-family="Arial, Helvetica, sans-serif" font-size="82" font-weight="800" letter-spacing="-1" fill="#FFFFFF">KINETIX 3D</text>
      <text x="64" y="352" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="500" fill="#C4B5FD">Interactive 3D Physics, Anatomy &amp; Engineering</text>
      <text x="64" y="405" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#A5A6C2">34+ Procedural Models · Real-Time Sliders · Gemini AI 3D Synthesis</text>
    </svg>
  `);

  await sharp(heroBg)
    .resize(1200, 630, { fit: 'cover', position: 'center' })
    .composite([{ input: overlaySvg, top: 0, left: 0 }])
    .jpeg({ quality: 84, progressive: true })
    .toFile(path.join(ROOT, 'public/og-default.jpg'));

  const ogStat = fs.statSync(path.join(ROOT, 'public/og-default.jpg'));
  console.log(`Generated public/og-default.jpg (${Math.round(ogStat.size / 1024)} KB)`);

  // 3. Generate favicon.ico (48x48 PNG/ICO-compatible + apple-touch-icon.png 180x180 + icon-192.png + icon-512.png)
  const iconSvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8B5CF6"/>
          <stop offset="100%" stop-color="#4F46E5"/>
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#g)"/>
      <circle cx="32" cy="32" r="6" fill="#fff"/>
      <ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#fff" stroke-width="2.5" transform="rotate(30 32 32)"/>
      <ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#fff" stroke-width="2.5" transform="rotate(-30 32 32)"/>
      <ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#fff" stroke-width="2.5" transform="rotate(90 32 32)"/>
    </svg>
  `);

  await sharp(iconSvg).resize(180, 180).png().toFile(path.join(ROOT, 'public/apple-touch-icon.png'));
  await sharp(iconSvg).resize(192, 192).png().toFile(path.join(ROOT, 'public/icon-192.png'));
  await sharp(iconSvg).resize(512, 512).png().toFile(path.join(ROOT, 'public/icon-512.png'));

  // Build valid single-image ICO container wrapping 32x32 PNG
  const png32 = await sharp(iconSvg).resize(32, 32).png().toBuffer();
  const icoHeader = Buffer.alloc(22);
  icoHeader.writeUInt16LE(0, 0); // reserved
  icoHeader.writeUInt16LE(1, 2); // type = 1 (ICO)
  icoHeader.writeUInt16LE(1, 4); // image count = 1
  icoHeader.writeUInt8(32, 6); // width
  icoHeader.writeUInt8(32, 7); // height
  icoHeader.writeUInt8(0, 8); // color palette
  icoHeader.writeUInt8(0, 9); // reserved
  icoHeader.writeUInt16LE(1, 10); // color planes
  icoHeader.writeUInt16LE(32, 12); // bpp
  icoHeader.writeUInt32LE(png32.length, 14); // size of image data
  icoHeader.writeUInt32LE(22, 18); // offset
  fs.writeFileSync(path.join(ROOT, 'public/favicon.ico'), Buffer.concat([icoHeader, png32]));
  console.log('Generated favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
