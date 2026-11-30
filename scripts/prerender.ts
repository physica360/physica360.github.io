import fs from 'node:fs';
import path from 'node:path';
import {
  SEO_CATALOG,
  TOPICS,
  LEARN_GUIDES,
  resolveRouteSeo,
  getTopicSlugForCategory,
} from '../src/seo/seoConfig';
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
  </nav>`;

  let extra = '';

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
  } else if (routePath === '/about') {
    extra = `<p style="margin-top:16px;line-height:1.65;color:#D4D4D8;">Physica360 builds browser-native WebGL2 3D model explainers for physics, human anatomy, space, and engineering. Contact: <a href="mailto:${escapeHtml(CONTACT_EMAIL)}" style="color:#C084FC;">${escapeHtml(CONTACT_EMAIL)}</a>.</p>`;
  } else if (routePath === '/404') {
    extra = `<p style="margin-top:16px;line-height:1.65;color:#A1A1AA;">The page you requested could not be found. Browse our <a href="/library" style="color:#C084FC;">3D Model Library</a> or return to the <a href="/" style="color:#C084FC;">Physica360 Home</a>.</p>`;
  }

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
    { loc: `${SITE_URL}/create/`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/studio/`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/about/`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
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

function main() {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`dist/index.html not found at ${indexPath}. Run vite build first.`);
  }
  const template = fs.readFileSync(indexPath, 'utf-8');

  const routes = [
    '/',
    '/library',
    '/create',
    '/studio',
    '/about',
    '/privacy',
    '/terms',
    ...TOPICS.map((t) => `/topics/${t.slug}`),
    ...LEARN_GUIDES.map((g) => `/learn/${g.slug}`),
    ...SEO_CATALOG.map((m) => `/model/${m.slug}`),
    '/404',
  ];

  for (const route of routes) {
    const html = renderHtmlForRoute(template, route === '/404' ? '/non-existent-route-404' : route);
    writeRouteFile(route, html);
  }
  writeDiscoveryFiles();
  console.log(`Prerendered ${routes.length} routes + sitemap.xml, robots.txt, llms.txt, llms-full.txt in dist/.`);
}

main();
