import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initFirebaseAdmin } from '../src/server/firebaseAdmin';

import { SITE_URL as DEFAULT_SITE_URL } from '../src/config/site';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
const INDEXNOW_KEY = process.env.INDEXNOW_KEY?.trim() || '';

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function run() {
  if (!INDEXNOW_KEY) {
    console.error('ERROR: INDEXNOW_KEY environment variable is not set.');
    process.exit(1);
  }

  const catalogPath = path.resolve(__dirname, '../src/data/seoCatalog.json');
  const presets: Array<{ slug: string }> = fs.existsSync(catalogPath)
    ? JSON.parse(fs.readFileSync(catalogPath, 'utf-8'))
    : [];

  const urls = new Set<string>([
    `${SITE_URL}/`,
    `${SITE_URL}/library`,
    `${SITE_URL}/create`,
    `${SITE_URL}/studio`,
    ...presets.map((p) => `${SITE_URL}/model/${p.slug}`),
  ]);

  const { db } = initFirebaseAdmin();
  if (db) {
    const snap = await db.collection('siteModels').where('active', '==', true).get();
    snap.forEach((doc) => {
      const data = doc.data();
      const slug = data.slug || toSlug(data.title || doc.id);
      urls.add(`${SITE_URL}/model/${slug}`);
    });
  }

  const urlList = Array.from(urls);
  const host = new URL(SITE_URL).host;

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList,
    }),
  });

  console.log(`IndexNow submitted ${urlList.length} URLs -> HTTP ${res.status}`);
  if (!res.ok) {
    const text = await res.text();
    console.error('IndexNow response:', text);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('IndexNow failed:', err);
  process.exit(1);
});
