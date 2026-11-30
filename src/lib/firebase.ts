import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  disableNetwork,
  enableNetwork,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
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

interface StoredDomainRecord {
  domain: string;
  mode: 'default' | 'custom';
  label?: string;
  config?: CustomFirebaseConfig;
  updatedAt: string;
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

function getLocalCacheKey(): string {
  return `mbdt_domain_db_cfg_v1_${getCurrentDomainKey()}`;
}

export function sanitizeFirebaseConfig(raw: Partial<CustomFirebaseConfig>): CustomFirebaseConfig {
  const sanitized: CustomFirebaseConfig = {
    apiKey: String(raw.apiKey || '').trim(),
    authDomain: String(raw.authDomain || '').trim(),
    projectId: String(raw.projectId || '').trim(),
    appId: String(raw.appId || '').trim(),
  };

  const storageBucket = String(raw.storageBucket || '').trim();
  const messagingSenderId = String(raw.messagingSenderId || '').trim();
  const measurementId = String(raw.measurementId || '').trim();
  const firestoreDatabaseId = String(raw.firestoreDatabaseId || '').trim();

  if (storageBucket) sanitized.storageBucket = storageBucket;
  if (messagingSenderId) sanitized.messagingSenderId = messagingSenderId;
  if (measurementId) sanitized.measurementId = measurementId;
  if (firestoreDatabaseId && firestoreDatabaseId !== '(default)') {
    sanitized.firestoreDatabaseId = firestoreDatabaseId;
  }

  return sanitized;
}

export function isValidFirebaseConfig(cfg: unknown): cfg is CustomFirebaseConfig {
  if (!cfg || typeof cfg !== 'object') return false;
  const c = cfg as Record<string, unknown>;
  return (
    typeof c.apiKey === 'string' &&
    c.apiKey.trim().length >= 10 &&
    typeof c.authDomain === 'string' &&
    c.authDomain.trim().length >= 4 &&
    typeof c.projectId === 'string' &&
    c.projectId.trim().length >= 3 &&
    typeof c.appId === 'string' &&
    c.appId.trim().length >= 8
  );
}

export function parseFirebaseConfigInput(rawInput: string): CustomFirebaseConfig | null {
  const text = (rawInput || '').trim();
  if (!text) return null;

  // 1. Try direct JSON parse first
  try {
    const parsed = JSON.parse(text);
    const candidate = parsed?.firebaseConfig || parsed;
    if (isValidFirebaseConfig(candidate)) {
      return sanitizeFirebaseConfig(candidate);
    }
  } catch {
    // Fall through to JS/TS snippet regex parser
  }

  // 2. Safely extract Firebase keys from copied JS snippet (`const firebaseConfig = { ... }`)
  const keys: Array<keyof CustomFirebaseConfig> = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
    'measurementId',
    'firestoreDatabaseId',
  ];

  const extracted: Partial<CustomFirebaseConfig> = {};
  for (const key of keys) {
    const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["'\`]([^"'\`]+)["'\`]`, 'i');
    const match = text.match(regex);
    if (match && match[1]) {
      extracted[key] = match[1].trim();
    }
  }

  if (isValidFirebaseConfig(extracted)) {
    return sanitizeFirebaseConfig(extracted);
  }

  return null;
}

function getOrCreateFirebaseApp(appName: string | undefined, cfg: CustomFirebaseConfig): FirebaseApp {
  const existing = appName
    ? getApps().find((a) => a.name === appName)
    : getApps().find((a) => a.name === '[DEFAULT]');

  if (existing) return existing;

  const sdkConfig = {
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket || undefined,
    messagingSenderId: cfg.messagingSenderId || undefined,
    appId: cfg.appId,
    measurementId: cfg.measurementId || undefined,
  };

  return appName ? initializeApp(sdkConfig, appName) : initializeApp(sdkConfig);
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

function readLocalCache(): StoredDomainRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(getLocalCacheKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDomainRecord;
    if (!parsed || (parsed.mode !== 'default' && parsed.mode !== 'custom')) return null;
    if (parsed.mode === 'custom' && !isValidFirebaseConfig(parsed.config)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalCache(record: StoredDomainRecord): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getLocalCacheKey(), JSON.stringify(record));
  } catch {
    // Ignore storage quota issues
  }
}

// Initialize active app & db synchronously from local cache if available (or default)
const initialCached = readLocalCache();
const initialUseCustom =
  initialCached?.mode === 'custom' && isValidFirebaseConfig(initialCached.config);
const initialConfig = initialUseCustom
  ? sanitizeFirebaseConfig(initialCached!.config!)
  : DEFAULT_FIREBASE_CONFIG;

export let activeApp: FirebaseApp = getOrCreateFirebaseApp(
  initialUseCustom ? `__tenant_${initialConfig.projectId}` : undefined,
  initialConfig
);

export let db: Firestore = getOrCreateFirestoreInstance(
  activeApp,
  initialConfig.firestoreDatabaseId
);

let activeInfo: ActiveDatabaseInfo = {
  mode: initialUseCustom ? 'custom' : 'default',
  domain: getCurrentDomainName(),
  domainKey: getCurrentDomainKey(),
  projectId: initialConfig.projectId,
  databaseId: initialConfig.firestoreDatabaseId || '(default)',
  label: initialUseCustom ? initialCached?.label || initialConfig.projectId : 'মূল ডিফল্ট ডাটাবেজ',
  updatedAt: initialCached?.updatedAt,
  config: initialConfig,
  source: initialUseCustom ? 'local_cache' : 'default_bundle',
  localOnly: initialCached?.localOnly,
};

let lazyBootstrapApp: FirebaseApp | null = initialUseCustom ? null : activeApp;
let lazyBootstrapDb: Firestore | null = initialUseCustom ? null : db;

export function getBootstrapDb(): Firestore {
  if (activeInfo.mode === 'default') {
    return db;
  }
  if (!lazyBootstrapApp || lazyBootstrapApp === activeApp) {
    lazyBootstrapApp = getOrCreateFirebaseApp('__bootstrap_registry__', DEFAULT_FIREBASE_CONFIG);
  }
  if (!lazyBootstrapDb || lazyBootstrapDb === db) {
    lazyBootstrapDb = getOrCreateFirestoreInstance(
      lazyBootstrapApp,
      DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId
    );
  }
  return lazyBootstrapDb;
}

if (typeof window !== 'undefined') {
  const syncNetworkState = () => {
    const targets =
      lazyBootstrapDb && lazyBootstrapDb !== db ? [db, lazyBootstrapDb] : [db];
    if (navigator.onLine === false) {
      targets.forEach((inst) => {
        void disableNetwork(inst).catch(() => {});
      });
    } else {
      targets.forEach((inst) => {
        void enableNetwork(inst).catch(() => {});
      });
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

function activateDatabaseConfig(
  cfg: CustomFirebaseConfig,
  meta: {
    mode: 'default' | 'custom';
    label?: string;
    updatedAt?: string;
    source: ActiveDatabaseInfo['source'];
    localOnly?: boolean;
  }
): void {
  const cleanCfg = sanitizeFirebaseConfig(cfg);
  const appName =
    meta.mode === 'custom' ? `__tenant_${cleanCfg.projectId}_${Date.now()}` : undefined;
  activeApp = getOrCreateFirebaseApp(appName, cleanCfg);
  db = getOrCreateFirestoreInstance(activeApp, cleanCfg.firestoreDatabaseId);
  activeInfo = {
    mode: meta.mode,
    domain: getCurrentDomainName(),
    domainKey: getCurrentDomainKey(),
    projectId: cleanCfg.projectId,
    databaseId: cleanCfg.firestoreDatabaseId || '(default)',
    label: meta.label || (meta.mode === 'custom' ? cleanCfg.projectId : 'মূল ডিফল্ট ডাটাবেজ'),
    updatedAt: meta.updatedAt,
    config: cleanCfg,
    source: meta.source,
    localOnly: meta.localOnly,
  };
}

let bootPromise: Promise<ActiveDatabaseInfo> | null = null;

async function fetchRemoteDomainConfigWithTimeout(
  timeoutMs = 3000
): Promise<StoredDomainRecord | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  if (
    typeof window !== 'undefined' &&
    sessionStorage.getItem('mbdt_domain_registry_denied') === '1'
  ) {
    return null;
  }
  const domainKey = getCurrentDomainKey();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const fetchPromise = getDocFromServer(
      doc(getBootstrapDb(), 'domain_databases', domainKey)
    ).catch((err: unknown) => {
      const code = String((err as { code?: unknown })?.code || '');
      if (code === 'permission-denied' && typeof window !== 'undefined') {
        sessionStorage.setItem('mbdt_domain_registry_denied', '1');
      }
      return null;
    });
    const timeoutPromise = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs);
    });
    const snap = await Promise.race([fetchPromise, timeoutPromise]);
    if (!snap || typeof snap !== 'object' || !('exists' in snap) || !snap.exists()) {
      return null;
    }
    const data = snap.data() as StoredDomainRecord;
    if (!data || (data.mode !== 'default' && data.mode !== 'custom')) return null;
    if (data.mode === 'custom' && !isValidFirebaseConfig(data.config)) return null;
    return data;
  } catch {
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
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

export function initFirebaseDatabase(): Promise<ActiveDatabaseInfo> {
  if (bootPromise) return bootPromise;

  bootPromise = (async () => {
    const cached = readLocalCache();
    const domain = getCurrentDomainName();

    if (!cached) {
      // First visit on this browser/domain: resolve from bootstrap registry before React mounts
      const remote = await fetchRemoteDomainConfigWithTimeout(3200);
      if (remote && remote.mode === 'custom' && isValidFirebaseConfig(remote.config)) {
        const cleanCfg = sanitizeFirebaseConfig(remote.config);
        writeLocalCache({
          domain,
          mode: 'custom',
          label: remote.label || cleanCfg.projectId,
          config: cleanCfg,
          updatedAt: remote.updatedAt,
        });
        activateDatabaseConfig(cleanCfg, {
          mode: 'custom',
          label: remote.label || cleanCfg.projectId,
          updatedAt: remote.updatedAt,
          source: 'domain_registry',
        });
      } else {
        writeLocalCache({
          domain,
          mode: 'default',
          updatedAt: remote?.updatedAt || 'default_initial',
        });
      }
    } else {
      // Cached config already active immediately; verify remote updates in the background
      void fetchRemoteDomainConfigWithTimeout(4000).then((remote) => {
        if (!remote) return;
        if (cached.localOnly && cached.updatedAt && remote.updatedAt < cached.updatedAt) {
          return;
        }
        if (remote.updatedAt && remote.updatedAt !== cached.updatedAt) {
          const nextRecord: StoredDomainRecord =
            remote.mode === 'custom' && isValidFirebaseConfig(remote.config)
              ? {
                  domain,
                  mode: 'custom',
                  label: remote.label || remote.config.projectId,
                  config: sanitizeFirebaseConfig(remote.config),
                  updatedAt: remote.updatedAt,
                }
              : {
                  domain,
                  mode: 'default',
                  updatedAt: remote.updatedAt,
                };

          writeLocalCache(nextRecord);

          // Reload once per config update so existing cached visitors seamlessly switch DBs
          if (typeof window !== 'undefined') {
            const reloadMarker = sessionStorage.getItem('mbdt_db_sync_reload');
            if (reloadMarker !== remote.updatedAt) {
              sessionStorage.setItem('mbdt_db_sync_reload', remote.updatedAt);
              window.location.reload();
            }
          }
        }
      });
    }

    void testConnection();
    return activeInfo;
  })();

  return bootPromise;
}

export async function testCustomFirebaseConnection(
  rawConfig: CustomFirebaseConfig
): Promise<{
  ok: boolean;
  canRead: boolean;
  canWrite: boolean;
  error?: string;
}> {
  if (!isValidFirebaseConfig(rawConfig)) {
    return {
      ok: false,
      canRead: false,
      canWrite: false,
      error: 'সঠিক apiKey, authDomain, projectId এবং appId প্রদান করুন।',
    };
  }

  const cleanCfg = sanitizeFirebaseConfig(rawConfig);
  const testAppName = `__db_probe_${cleanCfg.projectId}_${Date.now()}`;
  const testApp = getOrCreateFirebaseApp(testAppName, cleanCfg);
  const testDb = getOrCreateFirestoreInstance(testApp, cleanCfg.firestoreDatabaseId);

  let canRead = false;
  let canWrite = false;

  try {
    await Promise.race([
      getDocFromServer(doc(testDb, 'settings', 'games')),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('REQUEST_TIMEOUT')), 9000)
      ),
    ]);
    canRead = true;
  } catch (err: any) {
    const code = String(err?.code || '');
    const msg = String(err?.message || '');
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      return {
        ok: false,
        canRead: false,
        canWrite: false,
        error:
          'নতুন প্রজেক্টের Firestore Rules-এ Read পারমিশন নেই! নিচের "Firestore Rules কপি করুন" বাটন থেকে রুলস কপি করে আপনার Firebase Console -> Firestore Database -> Rules এ Publish করুন।',
      };
    }
    if (msg === 'REQUEST_TIMEOUT' || msg.includes('the client is offline')) {
      return {
        ok: false,
        canRead: false,
        canWrite: false,
        error:
          'নতুন Firestore সার্ভারের সাথে সংযোগ করা যায়নি। Firebase Console-এ Firestore Database তৈরি করা আছে কিনা এবং Config / Database ID সঠিক কিনা যাচাই করুন।',
      };
    }
    return {
      ok: false,
      canRead: false,
      canWrite: false,
      error: `কানেকশন ব্যর্থ: ${msg || 'অজানা ত্রুটি'}`,
    };
  }

  try {
    await Promise.race([
      setDoc(
        doc(testDb, 'settings', 'db_connection'),
        {
          domain: getCurrentDomainName(),
          projectId: cleanCfg.projectId,
          checkedAt: new Date().toISOString(),
        },
        { merge: true }
      ),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('WRITE_TIMEOUT')), 9000)
      ),
    ]);
    canWrite = true;
  } catch (err: any) {
    const code = String(err?.code || '');
    const msg = String(err?.message || '');
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      return {
        ok: false,
        canRead,
        canWrite: false,
        error:
          'Read কাজ করছে কিন্তু Write পারমিশন নেই! নিচের "Firestore Rules কপি করুন" কোডটি আপনার Firebase Console -> Firestore -> Rules এ Publish করুন।',
      };
    }
    return {
      ok: false,
      canRead,
      canWrite: false,
      error: `Write টেস্ট ব্যর্থ: ${msg || 'অজানা ত্রুটি'}`,
    };
  }

  return { ok: true, canRead, canWrite };
}

export async function switchDomainDatabase(params: {
  config: CustomFirebaseConfig;
  label?: string;
  copyCoreSettings?: boolean;
}): Promise<{
  ok: boolean;
  copiedCount: number;
  syncedToDomainRegistry: boolean;
  message: string;
}> {
  const cleanCfg = sanitizeFirebaseConfig(params.config);

  // 1. Verify read/write access on target Firebase database first
  const probe = await testCustomFirebaseConnection(cleanCfg);
  if (!probe.ok) {
    return {
      ok: false,
      copiedCount: 0,
      syncedToDomainRegistry: false,
      message: probe.error || 'নতুন ডাটাবেজে সংযোগ যাচাই করা যায়নি।',
    };
  }

  const targetAppName = `__db_switch_${cleanCfg.projectId}_${Date.now()}`;
  const targetApp = getOrCreateFirebaseApp(targetAppName, cleanCfg);
  const targetDb = getOrCreateFirestoreInstance(targetApp, cleanCfg.firestoreDatabaseId);

  // 2. Optionally migrate core design/settings docs (games, banners, payment settings, tutorials, referral_codes)
  let copiedCount = 0;
  if (params.copyCoreSettings) {
    const docIds = ['payment', 'games', 'tutorials', 'referral_codes'] as const;
    for (const id of docIds) {
      try {
        const snap = await getDoc(doc(db, 'settings', id));
        if (snap.exists()) {
          await setDoc(doc(targetDb, 'settings', id), snap.data());
          copiedCount += 1;
        }
      } catch (copyErr) {
        console.warn(`Could not copy settings/${id}:`, copyErr);
      }
    }
  }

  const domain = getCurrentDomainName();
  const domainKey = getCurrentDomainKey();
  const updatedAt = new Date().toISOString();
  const cleanLabel = (params.label || '').trim().slice(0, 100) || cleanCfg.projectId;

  const registryPayload: Record<string, unknown> = {
    domain,
    mode: 'custom',
    label: cleanLabel,
    config: cleanCfg,
    updatedAt,
  };

  let syncedToDomainRegistry = false;
  try {
    await Promise.race([
      setDoc(doc(getBootstrapDb(), 'domain_databases', domainKey), registryPayload),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('REGISTRY_TIMEOUT')), 7000)
      ),
    ]);
    syncedToDomainRegistry = true;
  } catch (err) {
    console.warn('Domain registry sync warning (local cache still active):', err);
  }

  writeLocalCache({
    domain,
    mode: 'custom',
    label: cleanLabel,
    config: cleanCfg,
    updatedAt,
    localOnly: !syncedToDomainRegistry,
  });

  if (typeof window !== 'undefined') {
    sessionStorage.setItem('mbdt_db_sync_reload', updatedAt);
  }

  return {
    ok: true,
    copiedCount,
    syncedToDomainRegistry,
    message: syncedToDomainRegistry
      ? `ডাটাবেজ সফলভাবে "${cleanCfg.projectId}" এ পরিবর্তন হয়েছে!`
      : `এই ব্রাউজারে "${cleanCfg.projectId}" ডাটাবেজ চালু হয়েছে (সেন্ট্রাল রেজিস্ট্রি সিঙ্ক হতে পারেনি)।`,
  };
}

export async function resetDomainDatabase(): Promise<{
  ok: boolean;
  syncedToDomainRegistry: boolean;
}> {
  const domain = getCurrentDomainName();
  const domainKey = getCurrentDomainKey();
  const updatedAt = new Date().toISOString();

  let syncedToDomainRegistry = false;
  try {
    await Promise.race([
      setDoc(doc(getBootstrapDb(), 'domain_databases', domainKey), {
        domain,
        mode: 'default',
        label: 'মূল ডিফল্ট ডাটাবেজ',
        updatedAt,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('REGISTRY_TIMEOUT')), 7000)
      ),
    ]);
    syncedToDomainRegistry = true;
  } catch (err) {
    console.warn('Domain registry reset warning:', err);
  }

  writeLocalCache({
    domain,
    mode: 'default',
    updatedAt,
    localOnly: !syncedToDomainRegistry,
  });

  if (typeof window !== 'undefined') {
    sessionStorage.setItem('mbdt_db_sync_reload', updatedAt);
  }

  return { ok: true, syncedToDomainRegistry };
}

export function getRecommendedFirestoreRules(): string {
  return `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isValidId(id) {
      return id is string && id.size() >= 3 && id.size() <= 64 && id.matches('^[a-zA-Z0-9_\\\\-]+$');
    }

    match /deposits/{depositId} {
      allow get: if isValidId(depositId);
      allow list: if true;
      allow create: if isValidId(depositId)
                    && request.resource.data.keys().hasAll(['id', 'username', 'amount', 'paymentMethod', 'senderNumber', 'status', 'date'])
                    && request.resource.data.amount is number
                    && request.resource.data.amount > 0
                    && request.resource.data.username is string
                    && request.resource.data.username.size() >= 2
                    && request.resource.data.username.size() <= 50;
      allow update: if isValidId(depositId);
      allow delete: if isValidId(depositId);
    }

    match /withdrawals/{withdrawalId} {
      allow get: if isValidId(withdrawalId);
      allow list: if true;
      allow create: if isValidId(withdrawalId)
                    && request.resource.data.keys().hasAll(['id', 'username', 'amount', 'paymentMethod', 'receivingNumber', 'status', 'date'])
                    && request.resource.data.amount is number
                    && request.resource.data.amount > 0
                    && request.resource.data.username is string
                    && request.resource.data.username.size() >= 2
                    && request.resource.data.username.size() <= 50;
      allow update: if isValidId(withdrawalId);
      allow delete: if isValidId(withdrawalId);
    }

    match /registrations/{registrationId} {
      allow get: if isValidId(registrationId);
      allow list: if true;
      allow create: if isValidId(registrationId)
                    && request.resource.data.keys().hasAll(['id', 'username', 'mobile', 'status', 'date'])
                    && request.resource.data.username is string
                    && request.resource.data.username.size() >= 2
                    && request.resource.data.username.size() <= 50;
      allow update: if isValidId(registrationId);
      allow delete: if isValidId(registrationId);
    }

    match /verified_users/{userId} {
      allow get: if isValidId(userId);
      allow list: if true;
      allow create: if isValidId(userId)
                    && request.resource.data.keys().hasAll(['id', 'username', 'usernameLower', 'createdAt'])
                    && request.resource.data.username is string
                    && request.resource.data.username.size() >= 2
                    && request.resource.data.username.size() <= 50
                    && request.resource.data.usernameLower is string
                    && request.resource.data.usernameLower.size() >= 2
                    && request.resource.data.usernameLower.size() <= 50;
      allow update: if isValidId(userId);
      allow delete: if isValidId(userId);
    }

    match /referral_codes/{codeId} {
      allow get: if isValidId(codeId);
      allow list: if true;
      allow create: if isValidId(codeId)
                    && request.resource.data.keys().hasAll(['id', 'code', 'codeLower', 'isActive', 'createdAt'])
                    && request.resource.data.code is string
                    && request.resource.data.code.size() >= 2
                    && request.resource.data.code.size() <= 50
                    && request.resource.data.codeLower is string
                    && request.resource.data.codeLower.size() >= 2
                    && request.resource.data.codeLower.size() <= 50
                    && request.resource.data.isActive is bool;
      allow update: if isValidId(codeId);
      allow delete: if isValidId(codeId);
    }

    match /settings/{document=**} {
      allow read: if true;
      allow write: if true;
    }
  }
}`;
}

export default activeApp;
