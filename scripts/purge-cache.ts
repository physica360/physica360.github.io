import 'dotenv/config';
import { initFirebaseAdmin } from '../src/server/firebaseAdmin';

async function main() {
  const { db } = initFirebaseAdmin();
  if (!db) {
    console.error('Firebase Admin is not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON before running cache:purge.');
    process.exit(1);
  }

  const colRef = db.collection('simCache');
  let totalDeleted = 0;

  while (true) {
    const snap = await colRef.limit(400).get();
    if (snap.empty) break;
    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
    }
    await batch.commit();
    totalDeleted += snap.size;
    console.log(`Deleted ${totalDeleted} cached simulation document(s)...`);
  }

  console.log(`Done. Purged ${totalDeleted} document(s) from Firestore simCache.`);
}

main().catch((err) => {
  console.error('cache:purge failed:', err);
  process.exit(1);
});
