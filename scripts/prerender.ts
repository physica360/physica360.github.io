import fs from 'node:fs';
import path from 'node:path';
import {
  SEO_CATALOG,
  TOPICS,
  LEARN_GUIDES,
  resolveRouteSeo,
  getTopicSlugForCategory,
} from '../src/seo/seoConfig';
import { WORKING_MODELS } from '../src/data/workingModels';
import { SITE_URL as DEFAULT_SITE_URL, CONTACT_EMAIL } from '../src/config/site';

const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readGuideBody(slug: string): string {
  const mdPath = path.resolve(process.cwd(), 'content', 'learn', `${slug}.md`);
  if (!fs.existsSync(mdPath)) return '';
  const raw = fs.readFileSync(mdPath, 'utf-8');
  return raw
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith('# ')) return '';
      if (block.startsWith('## ')) {
        return `<h2 style="font-size:20px;font-weight:600;margin:20px 0 8px;color:#fff;">${escapeHtml(block.slice(3))}</h2>`;
      }
      return `<p style="margin:0 0 14px;line-height:1.65;color:#A1A1AA;">${escapeHtml(block.replace(/^[-*]\s+/gm, ''))}</p>`;
    })
    .join('\n');
}

function buildRootBody(routePath: string, h1: string, description: string): string {
  const nav = `<nav aria-label="Primary" style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:28px;font-size:14px;">
    <a href="/" style="color:#E9D5FF;">Home</a>
    <a href="/library" style="color:#E9D5FF;">3D Model Library</a>
    <a href="/create" style="color:#E9D5FF;">AI 3D Studio</a>
    <a href="/studio" style="color:#E9D5FF;">3D Sandbox</a>
    <a href="/about" style="color:#E9D5FF;">About</a>
    <a href="/build-lab" style="color:#E9D5FF;">Science Exhibition Models</a>
    <a href="/gallery" style="color:#E9D5FF;">3D Image Gallery</a>
    <a href="/learn" style="color:#E9D5FF;">Study Guides</a>
    <a href="/for-institutes" style="color:#E9D5FF;">For Institutes</a>
    <a href="/docs" style="color:#E9D5FF;">Docs</a>
    <a href="/pricing" style="color:#E9D5FF;">Pricing</a>
  </nav>`;

  let extra = '';
  let modelFigureHtml = '';

  // Google Images cannot see WebGL canvases, so every model route ships a real
  // <img> of that model with descriptive alt text and a caption.
  if (routePath.startsWith('/model/')) {
    const slug = routePath.slice('/model/'.length);
    const modelImg = SEO_CATALOG.find((m) => m.slug === slug);
    if (modelImg) {
      modelFigureHtml = `<figure style="margin:24px 0;">
      <img src="${SITE_URL}${escapeHtml(modelImg.ogImagePath)}" alt="${escapeHtml(`${modelImg.title} 3D model — interactive ${modelImg.category} simulation showing ${modelImg.subtitle}`)}" width="1200" height="630" loading="eager" style="width:100%;max-width:820px;border-radius:14px;border:1px solid rgba(255,255,255,.12);" />
      <figcaption style="margin-top:10px;font-size:13px;color:#A1A1AA;">${escapeHtml(modelImg.title)} — ${escapeHtml(modelImg.subtitle)}</figcaption>
    </figure>`;
    }
  }

  if (routePath === '/') {
    const topicLinks = TOPICS.map(
      (t) => `<li><a href="/topics/${escapeHtml(t.slug)}" style="color:#C084FC;">${escapeHtml(t.name)}</a> — ${escapeHtml(t.description)}</li>`
    ).join('\n');
    const featuredLinks = SEO_CATALOG.slice(0, 12)
      .map((m) => `<li><a href="/model/${escapeHtml(m.slug)}" style="color:#93C5FD;">${escapeHtml(m.title)}</a>: ${escapeHtml(m.subtitle)}</li>`)
      .join('\n');
    const guideLinks = LEARN_GUIDES.map(
      (g) => `<li><a href="/learn/${escapeHtml(g.slug)}" style="color:#C084FC;">${escapeHtml(g.title)}</a></li>`
    ).join('\n');
    extra = `
      <section style="margin-top:24px;">
        <h2 style="font-size:20px;font-weight:600;margin-bottom:8px;">What Is a 3D Model Explainer?</h2>
        <p style="line-height:1.65;color:#A1A1AA;">Physica360 is an interactive WebGL2 3D model explainer for physics, human anatomy, space, and engineering. Orbit 34+ real-time simulations, adjust live sliders, toggle cutaway views, or generate custom 3D models with Gemini AI.</p>
      </section>
      <section style="margin-top:24px;">
        <h2 style="font-size:20px;font-weight:600;margin-bottom:8px;">Explore Science &amp; Engineering Topics</h2>
        <ul style="line-height:1.8;padding-left:20px;">${topicLinks}</ul>
      </section>
      <section style="margin-top:24px;">
        <h2 style="font-size:20px;font-weight:600;margin-bottom:8px;">Featured Interactive 3D Models</h2>
        <ul style="line-height:1.8;padding-left:20px;">${featuredLinks}</ul>
      </section>
      <section style="margin-top:24px;">
        <h2 style="font-size:20px;font-weight:600;margin-bottom:8px;">Study Guides</h2>
        <ul style="line-height:1.8;padding-left:20px;">${guideLinks}</ul>
      </section>`;
  } else if (routePath === '/library') {
    const modelLinks = SEO_CATALOG.map(
      (m) => `<li><a href="/model/${escapeHtml(m.slug)}" style="color:#93C5FD;">${escapeHtml(m.title)}</a> (${escapeHtml(m.category)}) — ${escapeHtml(m.subtitle)}</li>`
    ).join('\n');
    extra = `<ul style="margin-top:20px;line-height:1.8;padding-left:20px;">${modelLinks}</ul>`;
  } else if (routePath.startsWith('/topics/')) {
    const slug = routePath.slice('/topics/'.length);
    const topic = TOPICS.find((t) => t.slug === slug);
    if (topic) {
      const models = SEO_CATALOG.filter((m) => getTopicSlugForCategory(m.category) === topic.slug);
      extra = `
        <p style="margin-top:16px;line-height:1.65;color:#D4D4D8;">${escapeHtml(topic.intro)}</p>
        <h2 style="font-size:20px;font-weight:600;margin:24px 0 8px;">Interactive ${escapeHtml(topic.name)} 3D Models</h2>
        <ul style="line-height:1.8;padding-left:20px;">
          ${models.map((m) => `<li><a href="/model/${escapeHtml(m.slug)}" style="color:#93C5FD;">${escapeHtml(m.title)}</a> — ${escapeHtml(m.subtitle)}</li>`).join('\n')}
        </ul>`;
    }
  } else if (routePath.startsWith('/model/')) {
    const slug = routePath.slice('/model/'.length);
    const model = SEO_CATALOG.find((m) => m.slug === slug);
    if (model) {
      const topicSlug = getTopicSlugForCategory(model.category);
      const related = SEO_CATALOG.filter((m) => m.slug !== model.slug && m.category === model.category).slice(0, 4);
      extra = `
        <p style="margin-top:8px;font-size:13px;color:#A1A1AA;"><a href="/topics/${escapeHtml(topicSlug)}" style="color:#C084FC;">${escapeHtml(model.category)}</a> · ${escapeHtml(model.gradeLevel)}</p>
        <p style="margin-top:16px;line-height:1.65;color:#D4D4D8;">${escapeHtml(model.explanation)}</p>
        <p style="margin-top:12px;font-family:monospace;color:#93C5FD;">Key Formula: ${escapeHtml(model.keyEquation)}</p>
        <p style="margin-top:12px;line-height:1.6;color:#A1A1AA;">${escapeHtml(model.funFact)}</p>
        ${related.length ? `<h2 style="font-size:18px;font-weight:600;margin:24px 0 8px;">Related 3D Models</h2><ul style="line-height:1.8;padding-left:20px;">${related.map((r) => `<li><a href="/model/${escapeHtml(r.slug)}" style="color:#93C5FD;">${escapeHtml(r.title)}</a></li>`).join('')}</ul>` : ''}`;
    }
  } else if (routePath.startsWith('/learn/')) {
    const slug = routePath.slice('/learn/'.length);
    extra = `<div style="margin-top:20px;">${readGuideBody(slug)}</div>`;
  } else if (routePath === '/pricing') {
    extra = `<table style="width:100%;max-width:760px;border-collapse:collapse;margin-top:20px;font-size:14px;">
      <thead><tr style="text-align:left;color:#fff;border-bottom:1px solid rgba(255,255,255,.15);">
        <th style="padding:10px 8px;">Plan</th><th style="padding:10px 8px;">Price</th><th style="padding:10px 8px;">Who it is for</th><th style="padding:10px 8px;">Included</th>
      </tr></thead>
      <tbody style="color:#A1A1AA;line-height:1.55;">
        <tr style="border-bottom:1px solid rgba(255,255,255,.07);">
          <td style="padding:12px 8px;color:#F4F4F5;">Free</td><td style="padding:12px 8px;">&#8377;0 forever</td>
          <td style="padding:12px 8px;">Individual exploration</td>
          <td style="padding:12px 8px;">All 34+ interactive 3D models, live parameter sliders, guided tour pins, quiz mode, 2 AI 3D model builds, no installation</td>
        </tr>
        <tr style="border-bottom:1px solid rgba(255,255,255,.07);">
          <td style="padding:12px 8px;color:#F4F4F5;">Starter</td><td style="padding:12px 8px;">&#8377;239 / month, billed yearly</td>
          <td style="padding:12px 8px;">JEE, NEET and university students, makers</td>
          <td style="padding:12px 8px;">Everything in Free plus dissect, exploded view and cross-section cutaways, 30 AI 3D builds per month, GLB export, 50 saved simulations</td>
        </tr>
        <tr>
          <td style="padding:12px 8px;color:#F4F4F5;">Pro (Institutes)</td><td style="padding:12px 8px;">&#8377;1,199 / month, billed yearly</td>
          <td style="padding:12px 8px;">Coaching classes, schools, STEM faculty</td>
          <td style="padding:12px 8px;">Everything in Starter plus up to 40 student seats, 150 AI 3D builds per month, classroom presentation and shared simulation links, Three.js code export, institutional invoicing</td>
        </tr>
      </tbody>
    </table>
    <p style="margin-top:18px;color:#A1A1AA;font-size:13px;">Pro works out at roughly &#8377;360 per student per year for a 40-seat batch. Monthly and yearly billing toggle, INR and USD pricing. Questions: <a href="mailto:${escapeHtml(CONTACT_EMAIL)}" style="color:#C084FC;">${escapeHtml(CONTACT_EMAIL)}</a></p>`;
  } else if (routePath === '/for-institutes') {
    extra = `<ul style="margin-top:20px;line-height:1.8;padding-left:20px;color:#A1A1AA;">
      <li><strong style="color:#F4F4F5;">Smartboard and projector ready.</strong> Launch any simulation fullscreen during a live physics, chemistry or biology lecture, orbit it, slow it down and reveal cutaway internals.</li>
      <li><strong style="color:#F4F4F5;">JEE, NEET and university aligned.</strong> Rotational mechanics, electromagnetism, optics, thermodynamics, orbital mechanics and human anatomy.</li>
      <li><strong style="color:#F4F4F5;">Multi-student batch access.</strong> Shared simulation links and interactive parameter exploration so students can revise visually after class.</li>
      <li><strong style="color:#F4F4F5;">Custom 3D models.</strong> Faculty can generate a bespoke model for a topic the syllabus needs.</li>
    </ul>
    <p style="margin-top:18px;color:#A1A1AA;">Institutional pricing starts at &#8377;1,199 per month for 40 seats. Request a faculty demo or a quote: <a href="mailto:${escapeHtml(CONTACT_EMAIL)}" style="color:#C084FC;">${escapeHtml(CONTACT_EMAIL)}</a></p>`;
  } else if (routePath === '/docs') {
    extra = `<ol style="margin-top:20px;line-height:1.8;padding-left:20px;color:#A1A1AA;">
      <li><strong style="color:#F4F4F5;">Navigating the 3D viewport.</strong> Left-drag or one-finger drag orbits 360 degrees, scroll or pinch zooms, right-drag or two-finger drag pans.</li>
      <li><strong style="color:#F4F4F5;">Dissect, exploded view and cross-section.</strong> The Inspector drawer separates nested assemblies and X, Y, Z clipping planes slice a model open.</li>
      <li><strong style="color:#F4F4F5;">Live physics sliders.</strong> Change voltage, heart rate, gravity, gas pressure or wind speed and watch the geometry respond in real time.</li>
      <li><strong style="color:#F4F4F5;">AI 3D studio.</strong> Describe a model in plain English and Physica360 builds a WebGL2 scene from it.</li>
      <li><strong style="color:#F4F4F5;">Exports.</strong> Starter and Pro plans export GLB models; Pro adds Three.js source for teaching material.</li>
    </ol>`;
  } else if (routePath === '/learn') {
    extra = `<ul style="margin-top:20px;line-height:1.8;padding-left:20px;color:#A1A1AA;">${LEARN_GUIDES.map(
      (g) => `<li><a href="/learn/${escapeHtml(g.slug)}" style="color:#C084FC;">${escapeHtml(g.title)}</a> — ${escapeHtml(g.description)}</li>`
    ).join('')}</ul>`;
  } else if (routePath === '/build-lab') {
    const cards = WORKING_MODELS.map(
      (w) => `<li style="margin-bottom:26px;">
        <a href="/build-lab/${escapeHtml(w.slug)}"><img src="${SITE_URL}${escapeHtml(w.thumbnail ?? "")}" alt="${escapeHtml(`${w.title} science exhibition working model — ${w.subtitle}`)}" width="600" height="315" loading="lazy" style="width:100%;max-width:420px;border-radius:12px;border:1px solid rgba(255,255,255,.12);display:block;margin-bottom:10px;" /></a>
        <a href="/build-lab/${escapeHtml(w.slug)}" style="color:#93C5FD;font-weight:600;">${escapeHtml(w.title)}</a>
        <div style="color:#A1A1AA;line-height:1.6;">${escapeHtml(w.subtitle)}</div>
        <div style="color:#8A8A92;font-size:13px;margin-top:4px;">${escapeHtml(w.classLevel)} · ${escapeHtml(w.costRangeLabel)} · ${escapeHtml(w.buildTimeLabel)} · ${escapeHtml(w.difficulty)} · ${escapeHtml(w.topic)}</div>
      </li>`
    ).join('\n');
    extra = `<ul style="margin-top:22px;padding-left:18px;list-style:none;">${cards}</ul>`;
  } else if (routePath.startsWith('/build-lab/')) {
    const slug = routePath.slice('/build-lab/'.length);
    const wm = WORKING_MODELS.find((w) => w.slug === slug);
    if (wm) {
      extra = `<figure style="margin:22px 0;">
        <img src="${SITE_URL}${escapeHtml(wm.thumbnail ?? "")}" alt="${escapeHtml(`${wm.title} 3D working model for science exhibition — ${wm.subtitle}`)}" width="1200" height="630" loading="eager" style="width:100%;max-width:820px;border-radius:14px;border:1px solid rgba(255,255,255,.12);" />
        <figcaption style="margin-top:10px;font-size:13px;color:#A1A1AA;">${escapeHtml(wm.title)} — ${escapeHtml(wm.classLevel)}, ${escapeHtml(wm.costRangeLabel)}, ${escapeHtml(wm.buildTimeLabel)}</figcaption>
      </figure>
      <p style="margin-top:14px;color:#A1A1AA;line-height:1.65;">${escapeHtml(wm.subtitle)}. Interactive 3D rig with adjustable parameters, an Indian-rupee parts list and build steps for a Class 8-12 science exhibition.</p>`;
    }
  } else if (routePath === '/about') {
    extra = `<p style="margin-top:16px;line-height:1.65;color:#D4D4D8;">Physica360 builds browser-native WebGL2 3D model explainers for physics, human anatomy, space, and engineering. Built by Swaraj Patil, Founder &amp; Developer. Creator portfolio: <a href="https://swarajpatil1.netlify.app" style="color:#C084FC;">https://swarajpatil1.netlify.app</a>. Contact: <a href="mailto:${escapeHtml(CONTACT_EMAIL)}" style="color:#C084FC;">${escapeHtml(CONTACT_EMAIL)}</a>.</p>`;
  } else if (routePath === '/404') {
    extra = `<p style="margin-top:16px;line-height:1.65;color:#A1A1AA;">The page you requested could not be found. Browse our <a href="/library" style="color:#C084FC;">3D Model Library</a> or return to the <a href="/" style="color:#C084FC;">Physica360 Home</a>.</p>`;
  }

  if (modelFigureHtml) extra = modelFigureHtml + extra;

  return `<div id="root"><main style="min-height:100vh;padding:48px 24px;max-width:920px;margin:0 auto;background:#0A0A0B;color:#F5F5F7;font-family:'Outfit',sans-serif;">
    ${nav}
    <h1 style="font-size:32px;font-weight:700;line-height:1.2;margin-bottom:12px;">${escapeHtml(h1)}</h1>
    <p style="font-size:16px;line-height:1.6;color:#A1A1AA;">${escapeHtml(description)}</p>
    ${extra}
  </main></div>`;
}

function renderHtmlForRoute(template: string, routePath: string): string {
  const seo = resolveRouteSeo(routePath, SITE_URL);
  const routeJsonLd = seo.jsonLd.length
    ? `<script id="kinetix-route-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>`
    : '';
  const rootBody = buildRootBody(routePath, seo.h1, seo.description);

  return template
    .replace('<!--KINETIX_SITE_VERIFICATION-->', '')
    .replace('<!--KINETIX_ROUTE_JSONLD-->', routeJsonLd)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/i, `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`)
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i, `<meta name="robots" content="${escapeHtml(seo.robots)}" />`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/i, `<meta name="description" content="${escapeHtml(seo.description)}" />`)
    .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/i, `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i, `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i, `<meta property="og:description" content="${escapeHtml(seo.description)}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i, `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`)
    .replace(/<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/i, `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`)
    .replace(/<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/i, `<meta name="twitter:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`)
    .replace(/<div id="root">[\s\S]*?<\/body>/i, `${rootBody}\n  </body>`);
}

function writeRouteFile(routePath: string, html: string) {
  const outPath =
    routePath === '/'
      ? path.join(DIST_DIR, 'index.html')
      : routePath === '/404'
        ? path.join(DIST_DIR, '404.html')
        : path.join(DIST_DIR, routePath.replace(/^\/+/, ''), 'index.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf-8');
}

function writeDiscoveryFiles() {
  const today = new Date().toISOString().slice(0, 10);

  fs.writeFileSync(
    path.join(DIST_DIR, 'robots.txt'),
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    'utf-8'
  );

  const urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string; image?: string; imageTitle?: string }> = [
    { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0', image: `${SITE_URL}/og-default.jpg`, imageTitle: 'Physica360 3D Model Explainer Studio' },
    { loc: `${SITE_URL}/library/`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/build-lab/`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/pricing/`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/for-institutes/`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/learn/`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/docs/`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/gallery/`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/create/`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/studio/`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/about/`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/support/`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/privacy/`, lastmod: today, changefreq: 'yearly', priority: '0.3' },
    { loc: `${SITE_URL}/terms/`, lastmod: today, changefreq: 'yearly', priority: '0.3' },
    ...TOPICS.map((t) => ({
      loc: `${SITE_URL}/topics/${t.slug}/`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.85',
    })),
    ...LEARN_GUIDES.map((g) => ({
      loc: `${SITE_URL}/learn/${g.slug}/`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...SEO_CATALOG.map((m) => ({
      loc: `${SITE_URL}/model/${m.slug}/`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.85',
      image: `${SITE_URL}${m.ogImagePath}`,
      imageTitle: m.title,
    })),
    ...WORKING_MODELS.map((w) => ({
      loc: `${SITE_URL}/build-lab/${w.slug}/`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.85',
      image: w.thumbnail ? `${SITE_URL}${w.thumbnail}` : undefined,
      imageTitle: `${w.title} — Science Exhibition Working Model`,
    })),
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${
          u.image
            ? `\n    <image:image>\n      <image:loc>${escapeXml(u.image)}</image:loc>${
                u.imageTitle ? `\n      <image:title>${escapeXml(u.imageTitle)}</image:title>` : ''
              }\n    </image:image>`
            : ''
        }\n  </url>`
    )
    .join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');

  let llms = `# Physica360\n\n> Interactive WebGL2 3D model explainer for physics, human anatomy, space, and engineering, plus Gemini-powered custom 3D model synthesis.\n\n## Main pages\n\n- [Home](${SITE_URL}/): Interactive 3D science & engineering studio landing page\n- [3D Model Library](${SITE_URL}/library): Browse all ${SEO_CATALOG.length} interactive 3D exhibits\n- [AI 3D Studio](${SITE_URL}/create): Generate custom interactive 3D models from text prompts\n- [Interactive 3D Sandbox](${SITE_URL}/studio): Fullscreen WebGL2 simulation viewport\n- [About Physica360](${SITE_URL}/about): Mission, standards, and contact\n\n## Topics\n\n`;
  for (const t of TOPICS) llms += `- [${t.name}](${SITE_URL}/topics/${t.slug}): ${t.description}\n`;
  llms += `\n## Study Guides\n\n`;
  for (const g of LEARN_GUIDES) llms += `- [${g.title}](${SITE_URL}/learn/${g.slug}): ${g.description}\n`;
  llms += `\n## Models\n\n`;
  for (const m of SEO_CATALOG) llms += `- [${m.title}](${SITE_URL}/model/${m.slug}): ${m.subtitle}\n`;
  llms += `\n## Optional\n\n- [Full LLM Catalog](${SITE_URL}/llms-full.txt)\n- [Sitemap](${SITE_URL}/sitemap.xml)\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llms, 'utf-8');

  let llmsFull = `# Physica360 — Full Educational Catalog\n\n> Interactive WebGL2 3D physics, anatomy and engineering simulations.\n\n## Topics\n\n`;
  for (const t of TOPICS) llmsFull += `### ${t.name}\n- URL: ${SITE_URL}/topics/${t.slug}\n- Overview: ${t.intro}\n\n`;
  llmsFull += `## Models\n\n`;
  for (const m of SEO_CATALOG) {
    llmsFull += `### ${m.title}\n- URL: ${SITE_URL}/model/${m.slug}\n- Category: ${m.category}\n- Summary: ${m.subtitle}\n- Key Equation: ${m.keyEquation}\n- Explanation: ${m.explanation}\n\n`;
  }
  fs.writeFileSync(path.join(DIST_DIR, 'llms-full.txt'), llmsFull, 'utf-8');
}

function writeGalleryPage() {
  const figures = SEO_CATALOG.map(
    (m) => `    <figure>
      <a href="${SITE_URL}/model/${escapeHtml(m.slug)}/">
        <img src="${SITE_URL}${escapeHtml(m.ogImagePath)}" alt="${escapeHtml(`${m.title} 3D model — interactive ${m.category} simulation, ${m.subtitle}`)}" width="600" height="315" loading="lazy" />
      </a>
      <figcaption>
        <a href="${SITE_URL}/model/${escapeHtml(m.slug)}/">${escapeHtml(m.title)}</a>
        <span>${escapeHtml(m.category)} · ${escapeHtml(m.gradeLevel)}</span>
      </figcaption>
    </figure>`
  ).join('\n');

  const imageObjects = SEO_CATALOG.map(
    (m) => `{"@type":"ImageObject","contentUrl":"${SITE_URL}${m.ogImagePath}","name":"${escapeHtml(m.title)} 3D model","description":"${escapeHtml(m.subtitle)}","caption":"${escapeHtml(m.title)} — interactive ${escapeHtml(m.category)} 3D model on Physica360","creditText":"Physica360"}`
  ).join(',');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>3D Model Image Gallery: ${SEO_CATALOG.length} Physics, Anatomy & Engineering Renders | Physica360</title>
<meta name="description" content="Browse ${SEO_CATALOG.length} rendered images of Physica360 interactive 3D models: human heart, lungs, brain, DNA, pendulums, rockets, engines and more. Every image links to its live WebGL simulation." />
<link rel="canonical" href="${SITE_URL}/gallery/" />
<meta name="robots" content="index,follow,max-image-preview:large" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Physica360" />
<meta property="og:title" content="Physica360 3D Model Image Gallery" />
<meta property="og:description" content="${SEO_CATALOG.length} rendered 3D science and engineering model images from Physica360." />
<meta property="og:url" content="${SITE_URL}/gallery/" />
<meta property="og:image" content="${SITE_URL}/og-default.jpg" />
<script type="application/ld+json">{"@context":"https://schema.org","@type":"ImageGallery","name":"Physica360 3D Model Image Gallery","url":"${SITE_URL}/gallery/","numberOfItems":${SEO_CATALOG.length},"image":[${imageObjects}]}</script>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin:0; background:#0B0B0D; color:#F4F4F5; font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
  header, main, footer { max-width:1160px; margin:0 auto; padding:0 20px; }
  header { padding-top:40px; }
  h1 { font-size:clamp(26px,4vw,40px); line-height:1.15; margin:0 0 12px; letter-spacing:-.02em; }
  .lede { color:#A1A1AA; line-height:1.6; max-width:70ch; margin:0 0 8px; }
  nav { display:flex; gap:16px; flex-wrap:wrap; margin:22px 0 30px; font-size:14px; }
  nav a { color:#E9D5FF; text-decoration:none; }
  .grid { display:grid; gap:18px; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); padding-bottom:40px; }
  figure { margin:0; background:#141417; border:1px solid rgba(255,255,255,.08); border-radius:14px; overflow:hidden; }
  figure img { display:block; width:100%; height:auto; aspect-ratio:1200/630; object-fit:cover; }
  figcaption { padding:12px 14px 16px; font-size:14px; line-height:1.45; }
  figcaption a { color:#93C5FD; text-decoration:none; font-weight:600; }
  figcaption span { display:block; color:#8A8A92; font-size:12px; margin-top:4px; }
  footer { padding-bottom:50px; color:#8A8A92; font-size:13px; }
  footer a { color:#E9D5FF; }
</style>
</head>
<body>
<header>
  <h1>Physica360 3D Model Image Gallery</h1>
  <p class="lede">${SEO_CATALOG.length} rendered views of the interactive 3D models on Physica360 — physics, human anatomy, chemistry, space and engineering. Each image opens the live WebGL simulation you can orbit, slice and control.</p>
  <nav aria-label="Primary">
    <a href="/">Home</a>
    <a href="/library">3D Model Library</a>
    <a href="/create">AI 3D Studio</a>
    <a href="/studio">3D Sandbox</a>
    <a href="/about">About</a>
    <a href="/gallery">Image Gallery</a>
  </nav>
</header>
<main>
  <div class="grid">
${figures}
  </div>
</main>
<footer>
  <p>Physica360 is an interactive 3D model explainer for physics, anatomy and engineering. <a href="/library">Browse all ${SEO_CATALOG.length} models</a>.</p>
</footer>
</body>
</html>`;

  writeRouteFile('/gallery', html);
}

function main() {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`dist/index.html not found at ${indexPath}. Run vite build first.`);
  }
  const template = fs.readFileSync(indexPath, 'utf-8');

  const routes = [
    '/',
    '/library',
    '/pricing',
    '/for-institutes',
    '/learn',
    '/docs',
    '/create',
    '/studio',
    '/about',
    '/support',
    '/privacy',
    '/terms',
    ...TOPICS.map((t) => `/topics/${t.slug}`),
    ...LEARN_GUIDES.map((g) => `/learn/${g.slug}`),
    ...SEO_CATALOG.map((m) => `/model/${m.slug}`),
    '/build-lab',
    ...WORKING_MODELS.map((w) => `/build-lab/${w.slug}`),
    '/404',
  ];

  for (const route of routes) {
    const html = renderHtmlForRoute(template, route === '/404' ? '/non-existent-route-404' : route);
    writeRouteFile(route, html);
  }
  writeGalleryPage();
  writeDiscoveryFiles();
  console.log(`Prerendered ${routes.length} routes + sitemap.xml, robots.txt, llms.txt, llms-full.txt in dist/.`);
}

main();
