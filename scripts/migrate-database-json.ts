import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initFirebaseAdmin } from '../src/server/firebaseAdmin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../database.json');

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function migrate() {
  if (!fs.existsSync(DB_PATH)) {
    console.log('No local database.json found — nothing to migrate.');
    return;
  }

  const { db } = initFirebaseAdmin();
  if (!db) {
    console.error('ERROR: FIREBASE_SERVICE_ACCOUNT_JSON must be set in .env to run migration.');
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  const adminModels = Array.isArray(raw.adminModels) ? raw.adminModels : [];
  const offers = Array.isArray(raw.offers) ? raw.offers : [];
  const cachedSimulations = raw.cachedSimulations && typeof raw.cachedSimulations === 'object' ? raw.cachedSimulations : {};

  let modelCount = 0;
  for (const m of adminModels) {
    if (!m || !m.id || !m.title) continue;
    const slug = m.slug || toSlug(m.title) || m.id;
    await db.collection('siteModels').doc(String(m.id)).set(
      {
        ...m,
        slug,
        active: m.active !== false,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    modelCount++;
  }

  let offerCount = 0;
  for (const o of offers) {
    if (!o || !o.id || !o.title) continue;
    await db.collection('siteOffers').doc(String(o.id)).set(
      {
        ...o,
        active: o.active !== false,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    offerCount++;
  }

  let cacheCount = 0;
  for (const [key, spec] of Object.entries(cachedSimulations)) {
    if (!spec || typeof spec !== 'object') continue;
    const safeDocId = Buffer.from(key).toString('base64url').slice(0, 120);
    await db.collection('simCache').doc(safeDocId).set(
      {
        cacheKey: key,
        spec,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    cacheCount++;
  }

  // Note: raw.users (user emails/profiles) is intentionally NOT migrated.
  console.log(`Migration complete: ${modelCount} siteModels, ${offerCount} siteOffers, ${cacheCount} simCache entries imported to Firestore.`);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
