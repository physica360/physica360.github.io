import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const env = typeof import.meta !== 'undefined' ? import.meta.env : ({} as Record<string, string>);

const firebaseConfig = {
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'physica360',
  appId: env.VITE_FIREBASE_APP_ID || '1:141365622807:web:b0e14f6d7460065ac84452',
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyAb4Ltydg_DOPLFGweWlxcTrB71DBjT59A',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'physica360.firebaseapp.com',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'physica360.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '141365622807',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account',
});

if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Firebase persistence warning:', err);
  });
}
