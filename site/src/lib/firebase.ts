import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAnalytics,
  isSupported,
  logEvent,
  type Analytics,
} from 'firebase/analytics';
import {
  addDoc,
  collection,
  getFirestore,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';

function readFirebaseConfig() {
  const apiKey = import.meta.env.PUBLIC_FIREBASE_API_KEY;
  const authDomain = import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = import.meta.env.PUBLIC_FIREBASE_APP_ID;
  const measurementId = import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID;

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    measurementId,
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAnalytics: Analytics | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === 'undefined') return null;
  if (cachedApp) return cachedApp;
  const existing = getApps();
  if (existing.length > 0) {
    cachedApp = existing[0];
    return cachedApp;
  }
  const config = readFirebaseConfig();
  if (!config) return null;
  cachedApp = initializeApp(config);
  return cachedApp;
}

export function getFirebaseDb(): Firestore | null {
  if (typeof window === 'undefined') return null;
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  if (!app) return null;
  cachedDb = getFirestore(app);
  return cachedDb;
}

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  if (cachedAnalytics) return cachedAnalytics;
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    cachedAnalytics = getAnalytics(app);
    return cachedAnalytics;
  } catch {
    return null;
  }
}

export async function trackFirebaseEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  const analytics = await initFirebaseAnalytics();
  if (!analytics) return;
  logEvent(analytics, eventName, params);
}

export async function submitNewsletterSignup(email: string, source = 'newsletter_page'): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Subscription service is not configured yet.');
  }
  await addDoc(collection(db, 'newsletter_subscribers'), {
    email: email.trim().toLowerCase(),
    source,
    consent: true,
    createdAt: serverTimestamp(),
  });
}

export interface ContactSubmission {
  name: string;
  email: string;
  inquiryType: 'correction' | 'pitch' | 'rights' | 'general';
  message: string;
  referenceUrl?: string;
}

export async function submitContactMessage(payload: ContactSubmission): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Contact form service is not configured yet.');
  }
  await addDoc(collection(db, 'contact_messages'), {
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    inquiryType: payload.inquiryType,
    message: payload.message.trim(),
    referenceUrl: (payload.referenceUrl ?? '').trim(),
    createdAt: serverTimestamp(),
  });
}
