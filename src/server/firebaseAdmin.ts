import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadAppletConfig(): { projectId?: string; firestoreDatabaseId?: string } {
  try {
    const cfgPath = path.resolve(__dirname, '../../firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    }
  } catch {
    // ignore
  }
  return {};
}

let cachedApp: App | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let initAttempted = false;

export function initFirebaseAdmin(): {
  app: App | null;
  auth: Auth | null;
  db: Firestore | null;
} {
  if (initAttempted) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }
  initAttempted = true;

  const isProd = process.env.NODE_ENV === 'production';
  const rawEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() || '';

  if (!rawEnv) {
    const msg =
      '[KINETIX 3D Security] FIREBASE_SERVICE_ACCOUNT_JSON is missing. Firebase Admin Auth & Firestore cannot initialize.';
    if (isProd) {
      throw new Error(msg);
    }
    console.warn(`${msg} (Running in unconfigured dev mode; protected /api routes will reject requests.)`);
    return { app: null, auth: null, db: null };
  }

  try {
    const decodedJson = rawEnv.startsWith('{')
      ? rawEnv
      : Buffer.from(rawEnv, 'base64').toString('utf-8');
    const serviceAccount = JSON.parse(decodedJson);

    const appletCfg = loadAppletConfig();
    const databaseId =
      process.env.VITE_FIREBASE_DATABASE_ID ||
      appletCfg.firestoreDatabaseId ||
      '(default)';

    cachedApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            credential: cert(serviceAccount),
            projectId: serviceAccount.project_id || appletCfg.projectId,
          });

    cachedAuth = getAuth(cachedApp);
    cachedDb = databaseId === '(default)' ? getFirestore(cachedApp) : getFirestore(cachedApp, databaseId);

    console.log('[KINETIX 3D] Firebase Admin SDK & Firestore initialized.');
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  } catch (err) {
    const msg = `[KINETIX 3D Security] Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${err instanceof Error ? err.message : 'parse error'}`;
    if (isProd) {
      throw new Error(msg);
    }
    console.error(msg);
    return { app: null, auth: null, db: null };
  }
}
