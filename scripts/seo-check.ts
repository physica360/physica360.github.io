import fs from 'node:fs';
import path from 'node:path';
import { SEO_CATALOG, TOPICS, LEARN_GUIDES, resolveRouteSeo } from '../src/seo/seoConfig';
import { WORKING_MODELS } from '../src/data/workingModels';
import { SITE_URL as DEFAULT_SITE_URL } from '../src/config/site';

const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function assert(cond: boolean, msg: string, errors: string[]) {
  if (!cond) errors.push(msg);
}

function main() {
  const errors: string[] = [];

  const indexableRoutes = [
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
  ];

  const seenTitles = new Set<string>();
  const seenDescs = new Set<string>();
  const seenCanonicals = new Set<string>();

  for (const route of indexableRoutes) {
    const seo = resolveRouteSeo(route, SITE_URL);
    assert(seo.title.length > 0 && seo.title.length <= 60, `Title length (${seo.title.length}) out of 1..60 for ${route}: "${seo.title}"`, errors);
    assert(seo.description.length >= 140 && seo.description.length <= 160, `Description length (${seo.description.length}) out of 140..160 for ${route}: "${seo.description}"`, errors);
    assert(!seenTitles.has(seo.title), `Duplicate title "${seo.title}" on ${route}`, errors);
    assert(!seenDescs.has(seo.description), `Duplicate description on ${route}`, errors);
    assert(!seenCanonicals.has(seo.canonical), `Duplicate canonical "${seo.canonical}" on ${route}`, errors);
    seenTitles.add(seo.title);
    seenDescs.add(seo.description);
    seenCanonicals.add(seo.canonical);

    const outPath =
      route === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, route.replace(/^\/+/, ''), 'index.html');
    assert(fs.existsSync(outPath), `Missing prerendered HTML: ${outPath}`, errors);
    if (fs.existsSync(outPath)) {
      const html = fs.readFileSync(outPath, 'utf-8');
      const h1Matches = html.match(/<h1[\s>]/gi) || [];
      assert(h1Matches.length === 1, `Expected 1 <h1> in ${outPath}, found ${h1Matches.length}`, errors);
      assert(html.includes(`<link rel="canonical" href="`), `Missing canonical in ${outPath}`, errors);
      assert(html.includes(`property="og:title"`), `Missing og:title in ${outPath}`, errors);
      assert(html.includes(`property="og:image"`), `Missing og:image in ${outPath}`, errors);

      const jsonLdMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
      assert(jsonLdMatches.length >= 1, `Missing JSON-LD in ${outPath}`, errors);
      for (const m of jsonLdMatches) {
        try {
          JSON.parse(m[1]);
        } catch (err) {
          errors.push(`Invalid JSON-LD in ${outPath}: ${(err as Error).message}`);
        }
      }
    }
  }

  const notFoundPath = path.join(DIST_DIR, '404.html');
  assert(fs.existsSync(notFoundPath), 'Missing dist/404.html', errors);
  if (fs.existsSync(notFoundPath)) {
    const html404 = fs.readFileSync(notFoundPath, 'utf-8');
    assert(html404.includes('noindex'), 'dist/404.html must include noindex robots meta', errors);
  }

  for (const file of ['sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt']) {
    const p = path.join(DIST_DIR, file);
    assert(fs.existsSync(p) && fs.statSync(p).size > 50, `Missing or empty dist/${file}`, errors);
  }

  if (errors.length > 0) {
    console.error(`SEO Check FAILED (${errors.length} issues):`);
    for (const e of errors.slice(0, 20)) console.error(` - ${e}`);
    process.exit(1);
  }

  console.log(`SEO Check PASSED: ${indexableRoutes.length} prerendered routes + 404.html + sitemap.xml + robots.txt + llms.txt verified.`);
}

main();
