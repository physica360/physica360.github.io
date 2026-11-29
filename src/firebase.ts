import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const env = typeof import.meta !== 'undefined' ? import.meta.env : ({} as Record<string, string>);

const firebaseConfig = {
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'massive-option-vlk09',
  appId: env.VITE_FIREBASE_APP_ID || '1:394869344769:web:577a1e19bd20dd42cb0e00',
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyDbY6_lowIZZnG7nMda6N2WMPGnQu7BU1k',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'massive-option-vlk09.firebaseapp.com',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'massive-option-vlk09.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '394869344769',
};

const firestoreDatabaseId =
  env.VITE_FIREBASE_DATABASE_ID || 'ai-studio-kinetix3d-812ea136-1020-4cee-be10-40c38d7c59d9';

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account',
});

if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Firebase persistence warning:', err);
  });
}
