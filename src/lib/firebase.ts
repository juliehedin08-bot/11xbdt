import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  disableNetwork,
  enableNetwork,
  doc,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
import firebaseConfigData from '../../firebase-applet-config.json';

export interface CustomFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

export interface ActiveDatabaseInfo {
  mode: 'default' | 'custom';
  domain: string;
  domainKey: string;
  projectId: string;
  databaseId: string;
  label?: string;
  updatedAt?: string;
  config: CustomFirebaseConfig;
  source: 'default_bundle' | 'local_cache' | 'domain_registry';
  localOnly?: boolean;
}

export const DEFAULT_FIRESTORE_DATABASE_ID =
  (firebaseConfigData as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-playbajisupport-44fb5976-d002-41e8-a024-c94e048abe1e';

export const DEFAULT_FIREBASE_CONFIG: CustomFirebaseConfig = {
  apiKey: firebaseConfigData.apiKey,
  authDomain: firebaseConfigData.authDomain,
  projectId: firebaseConfigData.projectId,
  storageBucket: firebaseConfigData.storageBucket || '',
  messagingSenderId: firebaseConfigData.messagingSenderId || '',
  appId: firebaseConfigData.appId,
  measurementId: (firebaseConfigData as { measurementId?: string }).measurementId || '',
  firestoreDatabaseId: DEFAULT_FIRESTORE_DATABASE_ID,
};

export function getCurrentDomainName(): string {
  if (typeof window === 'undefined') return 'localhost';
  return (window.location.hostname || 'localhost').toLowerCase();
}

export function getCurrentDomainKey(): string {
  const cleaned = getCurrentDomainName().replace(/[^a-z0-9_.\-]/g, '_');
  if (cleaned.length >= 3) return cleaned.slice(0, 128);
  return `host_${cleaned}`.slice(0, 128);
}

function clearLegacyDomainDbOverrides(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mbdt_domain_db_cfg_v1_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem('mbdt_domain_registry_denied');
    sessionStorage.removeItem('mbdt_db_sync_reload');
  } catch {
    // Ignore storage access restrictions
  }
}

clearLegacyDomainDbOverrides();

function getOrCreateFirebaseApp(cfg: CustomFirebaseConfig): FirebaseApp {
  const existing = getApps().find((a) => a.name === '[DEFAULT]');
  if (existing) return existing;

  return initializeApp({
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket || undefined,
    messagingSenderId: cfg.messagingSenderId || undefined,
    appId: cfg.appId,
    measurementId: cfg.measurementId || undefined,
  });
}

function getOrCreateFirestoreInstance(firebaseApp: FirebaseApp, databaseId?: string): Firestore {
  const resolvedDbId =
    databaseId && databaseId.trim() && databaseId.trim() !== '(default)'
      ? databaseId.trim()
      : undefined;

  try {
    return initializeFirestore(
      firebaseApp,
      typeof window !== 'undefined' ? { experimentalAutoDetectLongPolling: true } : {},
      resolvedDbId
    );
  } catch {
    return resolvedDbId ? getFirestore(firebaseApp, resolvedDbId) : getFirestore(firebaseApp);
  }
}

export const activeApp: FirebaseApp = getOrCreateFirebaseApp(DEFAULT_FIREBASE_CONFIG);

export const db: Firestore = getOrCreateFirestoreInstance(
  activeApp,
  DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId
);

const activeInfo: ActiveDatabaseInfo = {
  mode: 'default',
  domain: getCurrentDomainName(),
  domainKey: getCurrentDomainKey(),
  projectId: DEFAULT_FIREBASE_CONFIG.projectId,
  databaseId: DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId || '(default)',
  label: 'মূল স্থায়ী ডাটাবেজ (সকল ডোমেইনে একই)',
  config: DEFAULT_FIREBASE_CONFIG,
  source: 'default_bundle',
};

if (typeof window !== 'undefined') {
  const syncNetworkState = () => {
    if (navigator.onLine === false) {
      void disableNetwork(db).catch(() => {});
    } else {
      void enableNetwork(db).catch(() => {});
    }
  };
  if (navigator.onLine === false) {
    syncNetworkState();
  }
  window.addEventListener('offline', syncNetworkState);
  window.addEventListener('online', syncNetworkState);
}

export function getActiveFirebaseApp(): FirebaseApp {
  return activeApp;
}

export function getActiveDatabaseInfo(): ActiveDatabaseInfo {
  return activeInfo;
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'settings', 'games'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline') || msg.includes('unavailable')) {
      console.warn('Firebase connection check deferred (offline/unavailable):', msg);
    }
  }
}

let bootPromise: Promise<ActiveDatabaseInfo> | null = null;

export function initFirebaseDatabase(): Promise<ActiveDatabaseInfo> {
  if (!bootPromise) {
    clearLegacyDomainDbOverrides();
    void testConnection();
    bootPromise = Promise.resolve(activeInfo);
  }
  return bootPromise;
}

export default activeApp;
