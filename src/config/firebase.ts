import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';
import {
  isFirestoreQuotaError,
  isQuotaCooldownActive,
  markQuotaExceeded,
} from '../utils/firestoreQuotaGuard';

export const firebaseConfig = {
  apiKey: appletConfig.apiKey,
  authDomain: appletConfig.authDomain,
  projectId: appletConfig.projectId,
  storageBucket: appletConfig.storageBucket,
  messagingSenderId: appletConfig.messagingSenderId,
  appId: appletConfig.appId,
  measurementId: appletConfig.measurementId || "",
};

// Initialize Firebase App
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Firebase Auth with Local Persistence
export const auth = getAuth(app);
try {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Auth persistence note:', err);
  });
} catch (e) {
  // Ignored in non-browser
}

// Connect strictly to the configured Firestore database with auto-detect long polling enabled for proxies / iframes
const firestoreDatabaseId = appletConfig.firestoreDatabaseId || '(default)';
let firestoreInstance: Firestore;

try {
  firestoreInstance = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
    },
    firestoreDatabaseId
  );
} catch {
  // If already initialized, retrieve existing configured instance
  firestoreInstance = getFirestore(app, firestoreDatabaseId);
}

export const db = firestoreInstance;

// Validate connection per Firebase guidelines
export async function testFirestoreConnection(): Promise<boolean> {
  if (isQuotaCooldownActive()) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error: any) {
    if (isFirestoreQuotaError(error)) {
      markQuotaExceeded('testFirestoreConnection');
      return false;
    }
    const errMsg = error?.message || '';
    if (errMsg.includes('the client is offline') || errMsg.includes('closing') || errMsg.includes('hidden')) {
      console.warn('Firestore connection lifecycle notice:', errMsg);
    } else {
      console.warn('Firestore connectivity note:', errMsg);
    }
    return false;
  }
}

// Google Auth Provider configured for popups
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const APP_BASE_URL = typeof window !== 'undefined'
  ? (window.location.origin || (window as any).APP_BASE_URL)
  : "http://localhost:3000";
