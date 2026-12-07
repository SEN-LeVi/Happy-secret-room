/**
 * Firebase / Cloud Firestore initialisation.
 *
 * The keys come from environment variables that start with EXPO_PUBLIC_
 * (put them in a `.env` file — see `.env.example`). Expo inlines these at
 * build time, so no secrets are hard-coded in the source on GitHub.
 *
 * Note: Firebase web config values are identifiers, not passwords; the
 * real protection is the Firestore Security Rules (see firestore.rules).
 */
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** True when the minimum keys needed to talk to Firestore are present. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let db = null;

if (isFirebaseConfigured) {
  // getApps() check avoids "app already exists" errors during Fast Refresh
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  try {
    // Long polling is more reliable than WebChannel streaming inside
    // React Native, so cloud writes and the live list work on real phones.
    db = initializeFirestore(app, { experimentalForceLongPolling: true });
  } catch {
    // initializeFirestore can only run once per app (Fast Refresh) —
    // fall back to the instance that already exists.
    db = getFirestore(app);
  }
}

export { db };
