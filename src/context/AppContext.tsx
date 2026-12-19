import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  onSnapshot, 
  query, 
  orderBy,
  where,
  limit,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
} from 'firebase/firestore';
import { db, DEFAULT_FIREBASE_CONFIG } from '../lib/firebase';
import { DepositRequest, WithdrawalRequest, UserRegistration, VerifiedUser, ReferralCode, PaymentSettings, NtfySettings, AdminAuthRecord, AffiliateAgent, TutorialVideo, ManagedGame } from '../types';
import { CONFIG } from '../config';
import { DEFAULT_MANAGED_GAMES } from '../data/featuredGames';
import { createWhatsAppUrl, formatWhatsAppNumber, openWhatsAppMessage } from '../utils/whatsapp';
import {
  createAdminPasswordRecord,
  verifyAdminPasswordAgainstRecord,
  createPasswordHashFields,
  verifyPasswordHashFields,
} from '../utils/adminAuthCrypto';
import { isValidReferralSlug } from '../utils/affiliateLinks';
import { 
  sendTelegramMessage, 
  buildDepositTelegramNotification, 
  buildWithdrawalTelegramNotification, 
  buildRegistrationTelegramNotification,
  NotificationUserMeta
} from '../services/telegramService';
import {
  sendNtfyNotification,
  buildDepositNtfyNotification,
  buildWithdrawalNtfyNotification,
  buildRegistrationNtfyNotification,
  DEFAULT_NTFY_SERVER_URL
} from '../services/ntfyService';
import { formatDhakaTime, postToAppsScriptWebhook } from '../services/googleSheetsService';

interface AppContextType {
  isAdmin: boolean;
  logoutAdmin: () => void;
  checkAdminSetupStatusOnServer: () => Promise<{ isConfigured: boolean; error?: boolean; quotaExceeded?: boolean }>;
  setupInitialAdminCredentials: (
    username: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginAdminWithCredentials: (
    username: string,
    password: string
  ) => Promise<{ success: boolean; reason?: 'not_configured' | 'invalid_credentials' | 'quota_exceeded' | 'error' }>;
  verifyAdminCredentialsOnServer: (
    username: string,
    password: string
  ) => Promise<{ valid: boolean; reason?: 'not_configured' | 'invalid_credentials' | 'quota_exceeded' | 'error' }>;
  resetAdminCredentialsOnServer: (params: {
    oldUsername: string;
    oldPassword: string;
    newUsername: string;
    newPassword: string;
  }) => Promise<{ success: boolean; error?: string }>;
  
  deposits: DepositRequest[];
  addDeposit: (req: Omit<DepositRequest, 'id' | 'status' | 'date'>) => Promise<string>;
  updateDepositStatus: (id: string, status: DepositRequest['status']) => Promise<void>;
  deleteDeposit: (id: string) => Promise<void>;
  
  withdrawals: WithdrawalRequest[];
  addWithdrawal: (req: Omit<WithdrawalRequest, 'id' | 'status' | 'date'>) => Promise<string>;
  getLatestWithdrawalForUser: (
    username: string
  ) => Promise<{ amount: number; receivingNumber: string; date: string } | null>;
  checkConsecutiveWithdrawalOnServer: (
    username: string,
    amount: number,
    receivingNumber: string
  ) => Promise<{
    allowed: boolean;
    lastAmount?: number;
    lastReceivingNumber?: string;
  }>;
  updateWithdrawalStatus: (id: string, status: WithdrawalRequest['status']) => Promise<void>;
  deleteWithdrawal: (id: string) => Promise<void>;

  registrations: UserRegistration[];
  addRegistration: (req: Omit<UserRegistration, 'id' | 'status' | 'date'>) => Promise<string>;
  updateRegistrationStatus: (id: string, status: UserRegistration['status']) => Promise<void>;
  deleteRegistration: (id: string) => Promise<void>;
  deleteAllUserHistoryByUsername: (username: string) => Promise<{
    deposits: number;
    withdrawals: number;
    registrations: number;
    verified: number;
  }>;

  verifiedUsers: VerifiedUser[];
  addVerifiedUser: (username: string, note?: string) => Promise<string>;
  addMultipleVerifiedUsers: (usernames: string[]) => Promise<number>;
  deleteVerifiedUser: (id: string) => Promise<void>;
  verifyUsernameOnServer: (username: string) => Promise<{
    verified: boolean;
    canonicalUsername?: string;
    source?: 'registration' | 'verified_list';
    reason?: 'not_found' | 'pending' | 'rejected' | 'quota_exceeded' | 'error';
  }>;
  verifyPasswordOnServer: (password: string) => Promise<{
    verified: boolean;
    matchedUsername?: string;
    multipleMatches?: boolean;
    source?: 'registration' | 'verified_list';
    reason?: 'not_found' | 'pending' | 'rejected' | 'quota_exceeded' | 'error';
  }>;
  checkRegistrationCooldownOnServer: (username: string, password: string) => Promise<{
    allowed: boolean;
    permanentUsernameTaken?: boolean;
    matchedBy?: 'username' | 'password' | 'both';
    remainingMs?: number;
  }>;

  referralCodes: ReferralCode[];
  addReferralCode: (code: string, label?: string) => Promise<string>;
  addMultipleReferralCodes: (codes: string[], label?: string) => Promise<number>;
  toggleReferralCodeStatus: (id: string, isActive: boolean) => Promise<void>;
  deleteReferralCode: (id: string) => Promise<void>;
  verifyReferralCodeOnServer: (code: string) => Promise<{
    valid: boolean;
    canonicalCode?: string;
    reason?: 'empty' | 'not_found' | 'inactive' | 'no_codes_configured' | 'quota_exceeded' | 'error';
  }>;

  affiliateAgents: AffiliateAgent[];
  submitAffiliateApplication: (params: {
    agentName: string;
    mobile: string;
    preferredCode?: string;
    password: string;
    note?: string;
  }) => Promise<{ id: string; agentName: string }>;
  loginAffiliateAgentOnServer: (
    agentName: string,
    password: string
  ) => Promise<{
    success: boolean;
    agent?: AffiliateAgent;
    isCodeActive?: boolean;
    reason?: 'empty' | 'not_found' | 'invalid_credentials' | 'pending' | 'rejected' | 'quota_exceeded' | 'error';
  }>;
  getAffiliateRegistrationCount: (referralCode: string) => Promise<number>;
  approveAffiliateAgent: (agentId: string, assignedCode: string) => Promise<{ code: string }>;
  rejectAffiliateAgent: (agentId: string) => Promise<void>;
  resetAffiliateAgentPassword: (agentId: string, newPassword: string) => Promise<void>;
  createOrAttachAgentForReferralCode: (params: {
    code: string;
    agentName: string;
    mobile?: string;
    password: string;
    note?: string;
  }) => Promise<void>;
  deleteAffiliateAgent: (agentId: string) => Promise<void>;
  
  paymentSettings: PaymentSettings;
  updatePaymentSettings: (settings: PaymentSettings) => Promise<void>;

  ntfySettings: NtfySettings;
  updateNtfySettings: (settings: NtfySettings) => Promise<void>;

  tutorials: TutorialVideo[];
  saveTutorials: (videos: TutorialVideo[]) => Promise<void>;
  addTutorial: (tutorial: Omit<TutorialVideo, 'id'>) => Promise<string>;
  updateTutorial: (id: string, updates: Partial<TutorialVideo>) => Promise<void>;
  deleteTutorial: (id: string) => Promise<void>;

  games: ManagedGame[];
  saveGames: (items: ManagedGame[]) => Promise<void>;
  addGame: (game: Omit<ManagedGame, 'id'>) => Promise<string>;
  updateGame: (id: string, updates: Partial<ManagedGame>) => Promise<void>;
  deleteGame: (id: string) => Promise<void>;
  resetGamesToDefault: () => Promise<void>;

  supportWhatsAppUrl: string;
  supportWhatsAppNumber: string;

  getWhatsAppUrlForDeposit: (dep: DepositRequest) => string;
  getWhatsAppUrlForWithdrawal: (wd: WithdrawalRequest) => string;
  getWhatsAppUrlForRegistration: (reg: UserRegistration) => string;
  activateFullSync: () => void;
  syncRouteScope: (pathname: string) => void;
  refreshAdminCollectionsFromServer: () => Promise<void>;
  findRequestByIdOnServer: (id: string) => Promise<
    | (DepositRequest & { type: 'Deposit' })
    | (WithdrawalRequest & { type: 'Withdrawal' })
    | (UserRegistration & { type: 'Registration' })
    | null
  >;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const CACHE_PAYMENT_KEY = 'mbdt_cache_payment_v1';
const CACHE_REFCODES_KEY = 'mbdt_cache_refcodes_v1';
const CACHE_TUTORIALS_KEY = 'mbdt_cache_tutorials_v1';
const CACHE_GAMES_KEY = 'mbdt_cache_games_v1';
const CACHE_LAST_WITHDRAWAL_KEY = 'mbdt_last_withdrawal_v1';

const BENGALI_TO_ASCII_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function normalizePhoneForComparison(raw: string): string {
  const ascii = String(raw || '').replace(/[০-৯]/g, (ch) => BENGALI_TO_ASCII_DIGITS[ch] ?? ch);
  const digits = ascii.replace(/\D/g, '');
  if (digits.length === 15 && digits.startsWith('008801')) {
    return digits.slice(4);
  }
  if (digits.length === 13 && digits.startsWith('8801')) {
    return digits.slice(2);
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `0${digits}`;
  }
  if (digits.length > 0) {
    return digits;
  }
  return ascii.trim().toLowerCase();
}

function readLocalCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeLocalCache(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const code = typeof (err as any)?.code === 'string' ? (err as any).code.toLowerCase() : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    code.includes('resource-exhausted') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('429')
  );
}

const DEFAULT_TUTORIALS: TutorialVideo[] = [
  {
    id: 'tut-register',
    title: 'কিভাবে একাউন্ট তৈরি ও রেজিস্টার করবেন',
    category: 'register',
    videoUrl: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/view?usp=sharing',
    description: '11XBDT প্ল্যাটফর্মে মোবাইল নাম্বার ও রেফারেল কোড দিয়ে নতুন একাউন্ট খোলার সহজ নিয়মাবলী।',
    order: 1,
    date: '2026-10-01'
  },
  {
    id: 'tut-deposit',
    title: 'কিভাবে সহজে টাকা ডিপোজিট করবেন',
    category: 'deposit',
    videoUrl: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/view?usp=sharing',
    description: 'বিকাশ, নগদ বা রকেটের মাধ্যমে টাকা ডিপোজিট করার এবং ট্রানজেকশন আইডি (TrxID) সাবমিট করার সম্পূর্ণ গাইড।',
    order: 2,
    date: '2026-10-01'
  },
  {
    id: 'tut-withdraw',
    title: 'কিভাবে উইথড্র বা টাকা উত্তোলন করবেন',
    category: 'withdraw',
    videoUrl: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/view?usp=sharing',
    description: 'গেমিং একাউন্ট থেকে নিরাপদে আপনার বিকাশ, নগদ বা রকেট নাম্বারে টাকা উত্তোলন করার নিয়ম।',
    order: 3,
    date: '2026-10-01'
  }
];

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentRoutePath, setCurrentRoutePath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const syncRouteScope = React.useCallback((pathname: string) => {
    setCurrentRoutePath(pathname || '/');
  }, []);
  const activateFullSync = React.useCallback(() => {
    // Route-scoped sync is managed automatically via syncRouteScope & isAdmin
  }, []);

  const isTutorialsRoute = currentRoutePath === '/how-it-works';
  const isAffiliateOrRegisterRoute =
    currentRoutePath === '/register' ||
    currentRoutePath.startsWith('/register/') ||
    (currentRoutePath !== '/' &&
      !currentRoutePath.startsWith('/admin') &&
      !currentRoutePath.startsWith('/deposit') &&
      !currentRoutePath.startsWith('/withdraw') &&
      !currentRoutePath.startsWith('/status') &&
      !currentRoutePath.startsWith('/profile') &&
      !currentRoutePath.startsWith('/how-it-works') &&
      !currentRoutePath.startsWith('/contact') &&
      !currentRoutePath.startsWith('/terms') &&
      !currentRoutePath.startsWith('/privacy') &&
      !currentRoutePath.startsWith('/rules') &&
      !currentRoutePath.startsWith('/casino-rules') &&
      !currentRoutePath.startsWith('/kyc') &&
      !currentRoutePath.startsWith('/responsible-gaming') &&
      !currentRoutePath.startsWith('/about') &&
      !currentRoutePath.startsWith('/self-exclusion') &&
      !currentRoutePath.startsWith('/underage-policy'));
  
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [registrations, setRegistrations] = useState<UserRegistration[]>([]);
  const [verifiedUsers, setVerifiedUsers] = useState<VerifiedUser[]>([]);
  const [referralCodes, setReferralCodes] = useState<ReferralCode[]>(() => {
    const cached = readLocalCache<ReferralCode[]>(CACHE_REFCODES_KEY);
    return Array.isArray(cached) ? cached : [];
  });
  const [affiliateAgents, setAffiliateAgents] = useState<AffiliateAgent[]>([]);
  const [tutorials, setTutorials] = useState<TutorialVideo[]>(() => {
    const cached = readLocalCache<TutorialVideo[]>(CACHE_TUTORIALS_KEY);
    return Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_TUTORIALS;
  });
  const [games, setGames] = useState<ManagedGame[]>(() => {
    const cached = readLocalCache<ManagedGame[]>(CACHE_GAMES_KEY);
    return Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_MANAGED_GAMES;
  });

  const [ntfySettings, setNtfySettings] = useState<NtfySettings>({
    enabled: false,
    topic: '',
    serverUrl: DEFAULT_NTFY_SERVER_URL,
    authToken: ''
  });

  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(() => {
    const defaults: PaymentSettings = {
      paymentMethod: CONFIG.DEFAULT_PAYMENT_METHOD,
      paymentNumber: CONFIG.DEFAULT_PAYMENT_NUMBER,
      accountType: CONFIG.DEFAULT_ACCOUNT_TYPE,
      minimumDeposit: CONFIG.DEFAULT_MINIMUM_DEPOSIT,
      maximumDeposit: CONFIG.DEFAULT_MAXIMUM_DEPOSIT,
      bkashNumber: CONFIG.DEFAULT_PAYMENT_NUMBER || '01700000000',
      bkashType: 'Personal',
      bkashActive: true,
      nagadNumber: '01600000000',
      nagadType: 'Personal',
      nagadActive: true,
      rocketNumber: '01900000000',
      rocketType: 'Agent',
      rocketActive: true,
      upayNumber: '01800000000',
      upayType: 'Personal',
      upayActive: true,
      bankNumber: '1234-5678-9012-3456',
      bankType: 'Current Account',
      bankName: 'Dutch Bangla Bank',
      bankBranch: 'Gulshan Branch',
      bankAccountName: '11XBDT Services',
      bankActive: true,
      whatsappNumber: CONFIG.CONTACT_NUMBER,
      supportWhatsappNumber: CONFIG.CONTACT_NUMBER,
      mainSiteUrl: CONFIG.MAIN_SITE_URL,
      newsTickerText: 'দীর্ঘ সময়ের জন্য বিশ্বাস যোগ্য সাইট 11xbdt.live ✅ দ্রুত ও নিরাপদ ডিপোজিট এবং উইথড্র সেবা ২৪/৭ চালু রয়েছে • যেকোনো সহায়তার জন্য অফিসিয়াল হোয়াটসঅ্যাপ সাপোর্টে যোগাযোগ করুন।',
      homeBanners: ['', '', '', '', ''],
      instructions: "টাকা পাঠানোর আগে অনুগ্রহ করে পেমেন্ট নম্বরটি সতর্কতার সাথে যাচাই করে নিন। সেন্ড মানি করে পেমেন্ট সম্পন্ন করার পর নিচে আপনার ট্রানজেকশন তথ্য সাবমিট করুন।",
      depositBannerUrl: '',
      depositPageTitle: 'Payment Instructions',
      depositNoticeText: 'টাকা পাঠানোর আগে পেমেন্ট নাম্বারটি সতর্কতার সাথে যাচাই করুন। সেন্ড মানি করে পেমেন্ট সম্পন্ন করার পর, যাচাইকরণের জন্য নিচে আপনার লেনদেনের তথ্য জমা দিন।',
      withdrawBannerUrl: '',
      withdrawPageTitle: 'Submit Withdrawal Request',
      withdrawInstructions: 'আপনার একাউন্ট থেকে টাকা উত্তোলনের জন্য নিচের ফর্মটি সঠিক তথ্য দিয়ে পূরণ করে সাবমিট করুন।'
    };
    const cached = readLocalCache<Partial<PaymentSettings>>(CACHE_PAYMENT_KEY);
    return cached ? { ...defaults, ...cached } : defaults;
  });

  const rawSupportPhone = paymentSettings.supportWhatsappNumber || paymentSettings.whatsappNumber || CONFIG.CONTACT_NUMBER;
  const formattedSupportPhone = formatWhatsAppNumber(rawSupportPhone);
  const supportWhatsAppUrl = `https://wa.me/${formattedSupportPhone}`;
  const supportWhatsAppNumber = rawSupportPhone;

  const targetWhatsApp = paymentSettings.whatsappNumber || CONFIG.CONTACT_NUMBER;

  // 0. Hydrate public Payment Settings & Referral Codes once via server-cached endpoint (0 client Firestore reads on cache hit)
  useEffect(() => {
    let active = true;
    const loadPublicSettings = async () => {
      try {
        const res = await fetch('/api/public-settings', { cache: 'default' });
        if (res.ok) {
          const json = (await res.json()) as {
            paymentSettings?: Partial<PaymentSettings> | null;
            referralCodes?: ReferralCode[] | null;
          };
          if (!active) return;
          if (json.paymentSettings && Object.keys(json.paymentSettings).length > 0) {
            const p = json.paymentSettings;
            setPaymentSettings((prev) => {
              const next: PaymentSettings = {
                ...prev,
                ...p,
                logoUrl: p.logoVersion === 'v2_11xbdt' ? (p.logoUrl || '') : '',
                logoVersion: p.logoVersion || '',
              };
              writeLocalCache(CACHE_PAYMENT_KEY, next);
              return next;
            });
          }
          if (Array.isArray(json.referralCodes) && json.referralCodes.length > 0) {
            setReferralCodes(json.referralCodes);
            writeLocalCache(CACHE_REFCODES_KEY, json.referralCodes);
          }
          return;
        }
      } catch {
        // Fallback to single Firestore doc read on non-Express environments
      }
      try {
        const snap = await getDoc(doc(db, 'settings', 'payment'));
        if (active && snap.exists()) {
          const data = snap.data() as PaymentSettings;
          setPaymentSettings((prev) => {
            const next: PaymentSettings = {
              ...prev,
              ...data,
              logoUrl: data.logoVersion === 'v2_11xbdt' ? (data.logoUrl || '') : '',
              logoVersion: data.logoVersion || '',
            };
            writeLocalCache(CACHE_PAYMENT_KEY, next);
            return next;
          });
        }
      } catch (e) {
        console.warn('Firestore payment settings notice:', e);
      }
    };
    void loadPublicSettings();
    return () => {
      active = false;
    };
  }, []);

  // 1. Admin-only real-time Deposits subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const q = query(collection(db, 'deposits'), orderBy('date', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list: DepositRequest[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as DepositRequest);
        });
        setDeposits(list);
      }, (error) => {
        console.warn('Firestore deposits subscription notice:', error);
        void fetchCollectionViaRest<DepositRequest>('deposits', 'date')
          .then((list) => setDeposits(list))
          .catch(() => {});
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore deposits init error:', e);
    }
  }, [isAdmin]);

  // 2. Admin-only real-time Withdrawals subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const q = query(collection(db, 'withdrawals'), orderBy('date', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list: WithdrawalRequest[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as WithdrawalRequest);
        });
        setWithdrawals(list);
      }, (error) => {
        console.warn('Firestore withdrawals subscription notice:', error);
        void fetchCollectionViaRest<WithdrawalRequest>('withdrawals', 'date')
          .then((list) => setWithdrawals(list))
          .catch(() => {});
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore withdrawals init error:', e);
    }
  }, [isAdmin]);

  // 3. Admin-only real-time Registrations subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const q = query(collection(db, 'registrations'), orderBy('date', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list: UserRegistration[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as UserRegistration);
        });
        setRegistrations(list);
      }, (error) => {
        console.warn('Firestore registrations subscription notice:', error);
        void fetchCollectionViaRest<UserRegistration>('registrations', 'date')
          .then((list) => setRegistrations(list))
          .catch(() => {});
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore registrations init error:', e);
    }
  }, [isAdmin]);

  // 4. Admin-only live Payment Settings subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const settingsDocRef = doc(db, 'settings', 'payment');
      const unsubscribe = onSnapshot(settingsDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as PaymentSettings;
          setPaymentSettings(prev => {
            const next: PaymentSettings = {
              ...prev,
              ...data,
              logoUrl: data.logoVersion === 'v2_11xbdt' ? (data.logoUrl || '') : '',
              logoVersion: data.logoVersion || ''
            };
            writeLocalCache(CACHE_PAYMENT_KEY, next);
            return next;
          });
        }
      }, (error) => {
        console.warn('Firestore payment settings notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore settings init error:', e);
    }
  }, [isAdmin]);

  // 4b. Admin-only live Secret ntfy Push Settings subscription (public submits fetch once on demand)
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const ntfyDocRef = doc(db, 'settings', 'ntfy_push');
      const unsubscribe = onSnapshot(ntfyDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as Partial<NtfySettings>;
          setNtfySettings({
            enabled: Boolean(data.enabled),
            topic: typeof data.topic === 'string' ? data.topic : '',
            serverUrl: typeof data.serverUrl === 'string' && data.serverUrl.trim() ? data.serverUrl.trim() : DEFAULT_NTFY_SERVER_URL,
            authToken: typeof data.authToken === 'string' ? data.authToken.trim() : ''
          });
        }
      }, (error) => {
        console.warn('Firestore ntfy settings notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore ntfy settings init error:', e);
    }
  }, [isAdmin]);

  // 5. Tutorials loader (only on /how-it-works or Admin)
  useEffect(() => {
    if (!isAdmin && !isTutorialsRoute) return;
    if (!isAdmin) {
      void getDoc(doc(db, 'settings', 'tutorials'))
        .then((docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (Array.isArray(data.videos) && data.videos.length > 0) {
              setTutorials(data.videos);
              writeLocalCache(CACHE_TUTORIALS_KEY, data.videos);
            }
          }
        })
        .catch(() => {});
      return;
    }
    try {
      const tutorialsDocRef = doc(db, 'settings', 'tutorials');
      const unsubscribe = onSnapshot(tutorialsDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data.videos) && data.videos.length > 0) {
            setTutorials(data.videos);
            writeLocalCache(CACHE_TUTORIALS_KEY, data.videos);
          }
        }
      }, (error) => {
        console.warn('Firestore tutorials notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore tutorials init error:', e);
    }
  }, [isAdmin, isTutorialsRoute]);

  // 6. Admin-only Verified Users subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const q = query(collection(db, 'verified_users'), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list: VerifiedUser[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as VerifiedUser);
        });
        setVerifiedUsers(list);
      }, (error) => {
        console.warn('Firestore verified_users subscription notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore verified_users init error:', e);
    }
  }, [isAdmin]);

  // 7. Referral Codes subscription (only on Admin, or single cached fetch on /register & /register/join-affiliate)
  useEffect(() => {
    if (!isAdmin && !isAffiliateOrRegisterRoute) return;
    if (!isAdmin) return;
    try {
      const refDoc = doc(db, 'settings', 'referral_codes');
      const unsubscribe = onSnapshot(refDoc, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data?.codes)) {
            const codes = data.codes as ReferralCode[];
            setReferralCodes(codes);
            writeLocalCache(CACHE_REFCODES_KEY, codes);
          } else {
            setReferralCodes([]);
          }
        } else {
          setReferralCodes([]);
        }
      }, (error) => {
        console.warn('Firestore settings/referral_codes subscription notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore settings/referral_codes init error:', e);
    }
  }, [isAdmin, isAffiliateOrRegisterRoute]);

  // 8. Admin-only Games subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const gamesDocRef = doc(db, 'settings', 'games');
      const unsubscribe = onSnapshot(gamesDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data?.items)) {
            const items = data.items as ManagedGame[];
            setGames(items);
            writeLocalCache(CACHE_GAMES_KEY, items);
          }
        }
      }, (error) => {
        console.warn('Firestore settings/games subscription notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore settings/games init error:', e);
    }
  }, [isAdmin]);

  // 9. Admin-only Affiliate Agents subscription
  useEffect(() => {
    if (!isAdmin) return;
    try {
      const q = query(
        collection(db, 'settings', 'affiliate_agents', 'items'),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const list: AffiliateAgent[] = [];
          snapshot.forEach((docSnap) => {
            list.push(docSnap.data() as AffiliateAgent);
          });
          setAffiliateAgents(list);
        },
        (error) => {
          console.warn('Firestore affiliate_agents subscription notice:', error);
        }
      );
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore affiliate_agents init error:', e);
    }
  }, [isAdmin]);

  const logoutAdmin = () => setIsAdmin(false);

  const decodeFirestoreRestVal = (val: any): unknown => {
    if (!val || typeof val !== 'object') return undefined;
    if ('stringValue' in val) return val.stringValue;
    if ('booleanValue' in val) return val.booleanValue;
    if ('integerValue' in val) return Number(val.integerValue);
    if ('doubleValue' in val) return Number(val.doubleValue);
    if ('nullValue' in val) return null;
    if ('timestampValue' in val) return val.timestampValue;
    if ('arrayValue' in val) {
      const vals = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
      return vals.map((item: any) => decodeFirestoreRestVal(item));
    }
    if ('mapValue' in val) {
      const out: Record<string, unknown> = {};
      const fields = val.mapValue?.fields || {};
      for (const [k, v] of Object.entries(fields)) {
        out[k] = decodeFirestoreRestVal(v);
      }
      return out;
    }
    return undefined;
  };

  const encodeFirestoreRestVal = (val: unknown): Record<string, any> => {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
      if (Number.isInteger(val) && Number.isSafeInteger(val)) {
        return { integerValue: String(val) };
      }
      return { doubleValue: val };
    }
    if (typeof val === 'string') return { stringValue: val };
    if (Array.isArray(val)) {
      return { arrayValue: { values: val.map((item) => encodeFirestoreRestVal(item)) } };
    }
    if (typeof val === 'object') {
      const fields: Record<string, any> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        if (v !== undefined) fields[k] = encodeFirestoreRestVal(v);
      }
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  };

  const getFirestoreRestBaseUrl = () => {
    const projectId = encodeURIComponent(DEFAULT_FIREBASE_CONFIG.projectId);
    const dbId = encodeURIComponent(DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId || '(default)');
    return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents`;
  };

  const fetchDocViaRest = async (col: string, docId: string): Promise<Record<string, unknown> | null> => {
    const url = `${getFirestoreRestBaseUrl()}/${encodeURIComponent(col)}/${encodeURIComponent(docId)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`REST GET ${col}/${docId} failed (${res.status})`);
      const json = (await res.json()) as { fields?: Record<string, any> };
      const decoded: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(json?.fields || {})) {
        decoded[k] = decodeFirestoreRestVal(v);
      }
      return decoded;
    } finally {
      clearTimeout(timer);
    }
  };

  const fetchCollectionViaRest = async <T,>(
    collectionId: string,
    orderByField?: string
  ): Promise<T[]> => {
    const url = `${getFirestoreRestBaseUrl()}:runQuery`;
    const structuredQuery: Record<string, any> = {
      from: [{ collectionId }],
    };
    if (orderByField) {
      structuredQuery.orderBy = [{ field: { fieldPath: orderByField }, direction: 'DESCENDING' }];
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery }),
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`REST query ${collectionId} failed (${res.status})`);
      }
      const rows = (await res.json()) as Array<{ document?: { fields?: Record<string, any> } }>;
      const list: T[] = [];
      for (const row of rows) {
        const fields = row?.document?.fields;
        if (!fields) continue;
        const decoded: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(fields)) {
          decoded[k] = decodeFirestoreRestVal(v);
        }
        list.push(decoded as T);
      }
      return list;
    } finally {
      clearTimeout(timer);
    }
  };

  const saveFirestoreDocWithFallback = async (
    collectionId: string,
    docId: string,
    data: Record<string, unknown>
  ): Promise<void> => {
    const cleanData: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) cleanData[k] = v;
    }

    // Primary: Firestore SDK write with bounded timeout
    try {
      await Promise.race([
        setDoc(doc(db, collectionId, docId), cleanData),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('FIRESTORE_WRITE_TIMEOUT')), 7000)
        ),
      ]);
      return;
    } catch (sdkErr) {
      console.warn(`Firestore SDK write failed for ${collectionId}/${docId}, trying HTTPS REST fallback:`, sdkErr);
      if (isQuotaError(sdkErr)) {
        throw sdkErr;
      }
    }

    // Fallback: direct HTTPS Firestore REST PATCH (bypasses stuck/dropped WebChannel transport)
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(cleanData)) {
      fields[k] = encodeFirestoreRestVal(v);
    }
    const url = `${getFirestoreRestBaseUrl()}/${encodeURIComponent(collectionId)}/${encodeURIComponent(docId)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Firestore REST write failed (${res.status}): ${errText}`);
      }
    } finally {
      clearTimeout(timer);
    }
  };

  const refreshAdminCollectionsFromServer = React.useCallback(async () => {
    const [depRes, wdRes, regRes, verRes] = await Promise.allSettled([
      fetchCollectionViaRest<DepositRequest>('deposits', 'date'),
      fetchCollectionViaRest<WithdrawalRequest>('withdrawals', 'date'),
      fetchCollectionViaRest<UserRegistration>('registrations', 'date'),
      fetchCollectionViaRest<VerifiedUser>('verified_users', 'createdAt'),
    ]);
    if (depRes.status === 'fulfilled') setDeposits(depRes.value);
    if (wdRes.status === 'fulfilled') setWithdrawals(wdRes.value);
    if (regRes.status === 'fulfilled') setRegistrations(regRes.value);
    if (verRes.status === 'fulfilled') setVerifiedUsers(verRes.value);
  }, []);

  // Admin live recovery: pull fresh lists when returning to tab or reconnecting online
  useEffect(() => {
    if (!isAdmin) return;
    let lastHiddenAt = 0;

    // Kick off a single immediate REST hydrate shortly after admin login so panel never appears blank
    const initTimer = window.setTimeout(() => {
      void refreshAdminCollectionsFromServer().catch(() => {});
    }, 1500);

    const handleOnline = () => {
      void refreshAdminCollectionsFromServer().catch(() => {});
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        lastHiddenAt = Date.now();
      } else if (document.visibilityState === 'visible') {
        if (!lastHiddenAt || Date.now() - lastHiddenAt > 15000) {
          void refreshAdminCollectionsFromServer().catch(() => {});
        }
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAdmin, refreshAdminCollectionsFromServer]);

  const fetchAdminAuthRecord = async (): Promise<Partial<AdminAuthRecord> | null> => {
    const authRef = doc(db, 'settings', 'admin_auth');
    try {
      const snap = await getDocFromServer(authRef);
      return snap.exists() ? (snap.data() as Partial<AdminAuthRecord>) : null;
    } catch (sdkErr) {
      if (isQuotaError(sdkErr)) {
        throw sdkErr;
      }
      // Fallback to direct HTTPS Firestore REST API (bypasses blocked/flaky gRPC WebChannel on some networks)
      const projectId = encodeURIComponent(DEFAULT_FIREBASE_CONFIG.projectId);
      const dbId = encodeURIComponent(DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId || '(default)');
      const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/settings/admin_auth`;
      try {
        const res = await fetch(url);
        if (res.status === 429) {
          throw new Error('429 RESOURCE_EXHAUSTED quota exceeded');
        }
        if (res.status === 404) {
          return null;
        }
        if (res.ok) {
          const json = (await res.json()) as { fields?: Record<string, any> };
          const fields = json?.fields || {};
          const decoded: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(fields)) {
            decoded[k] = decodeFirestoreRestVal(v);
          }
          return decoded as Partial<AdminAuthRecord>;
        }
      } catch (restErr) {
        if (isQuotaError(restErr)) {
          throw restErr;
        }
      }
      const cacheSnap = await getDoc(authRef);
      return cacheSnap.exists() ? (cacheSnap.data() as Partial<AdminAuthRecord>) : null;
    }
  };

  const checkAdminSetupStatusOnServer = async () => {
    try {
      const data = await fetchAdminAuthRecord();
      if (!data) {
        return { isConfigured: false };
      }
      const hasValidRecord = Boolean(data?.usernameLower && data?.salt && data?.passwordHash);
      return { isConfigured: hasValidRecord };
    } catch (err) {
      console.error('Admin setup status check error:', err);
      return { isConfigured: true, error: true, quotaExceeded: isQuotaError(err) };
    }
  };

  const setupInitialAdminCredentials = async (rawUsername: string, rawPassword: string) => {
    const cleanUser = rawUsername.trim();
    if (cleanUser.length < 3 || cleanUser.length > 40) {
      return { success: false, error: 'ইউজারনেম ৩ থেকে ৪০ অক্ষরের মধ্যে হতে হবে' };
    }
    if (!rawPassword || rawPassword.length < 4 || rawPassword.length > 100) {
      return { success: false, error: 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে' };
    }

    try {
      const existingData = await fetchAdminAuthRecord();
      if (existingData?.passwordHash && existingData?.usernameLower) {
        return {
          success: false,
          error: 'অ্যাডমিন একাউন্ট ইতিমধ্যেই তৈরি আছে! লগইন করুন অথবা ফরগেট পাসওয়ার্ড ব্যবহার করুন।'
        };
      }

      const record = await createAdminPasswordRecord(cleanUser, rawPassword);
      await setDoc(doc(db, 'settings', 'admin_auth'), record);
      setIsAdmin(true);
      return { success: true };
    } catch (err) {
      console.error('Failed to setup initial admin credentials:', err);
      return { success: false, error: 'সার্ভারে সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' };
    }
  };

  const verifyAdminCredentialsOnServer = async (rawUsername: string, rawPassword: string) => {
    try {
      const data = await fetchAdminAuthRecord();
      if (!data || !data?.usernameLower || !data?.salt || !data?.passwordHash) {
        return { valid: false as const, reason: 'not_configured' as const };
      }
      const ok = await verifyAdminPasswordAgainstRecord(rawUsername, rawPassword, data);
      if (ok) {
        return { valid: true as const };
      }
      return { valid: false as const, reason: 'invalid_credentials' as const };
    } catch (err) {
      console.error('Admin credentials verification error:', err);
      return {
        valid: false as const,
        reason: isQuotaError(err) ? ('quota_exceeded' as const) : ('error' as const),
      };
    }
  };

  const loginAdminWithCredentials = async (rawUsername: string, rawPassword: string) => {
    const res = await verifyAdminCredentialsOnServer(rawUsername, rawPassword);
    if (res.valid) {
      setIsAdmin(true);
      return { success: true as const };
    }
    return {
      success: false as const,
      reason: res.reason
    };
  };

  const resetAdminCredentialsOnServer = async ({
    oldUsername,
    oldPassword,
    newUsername,
    newPassword
  }: {
    oldUsername: string;
    oldPassword: string;
    newUsername: string;
    newPassword: string;
  }) => {
    const cleanNewUser = newUsername.trim();
    if (cleanNewUser.length < 3 || cleanNewUser.length > 40) {
      return { success: false, error: 'নতুন ইউজারনেম ৩ থেকে ৪০ অক্ষরের মধ্যে হতে হবে' };
    }
    if (!newPassword || newPassword.length < 4 || newPassword.length > 100) {
      return { success: false, error: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে' };
    }

    try {
      const existingData = await fetchAdminAuthRecord();
      if (!existingData) {
        return { success: false, error: 'অ্যাডমিন একাউন্ট পাওয়া যায়নি। পেজ রিলোড করুন।' };
      }
      const oldMatches = await verifyAdminPasswordAgainstRecord(oldUsername, oldPassword, existingData);
      if (!oldMatches) {
        return {
          success: false,
          error: 'আগের ইউজারনেম বা পাসওয়ার্ড ভুল! সঠিক তথ্য ছাড়া নতুন ইউজারনেম ও পাসওয়ার্ড সেট করা যাবে না।'
        };
      }

      const nextRecord = await createAdminPasswordRecord(
        cleanNewUser,
        newPassword,
        existingData.createdAt
      );
      await setDoc(doc(db, 'settings', 'admin_auth'), nextRecord);
      setIsAdmin(false);
      return { success: true };
    } catch (err) {
      console.error('Failed to reset admin credentials:', err);
      return { success: false, error: 'নতুন তথ্য সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' };
    }
  };

  // Helper WhatsApp message builders
  const getWhatsAppUrlForDeposit = (dep: DepositRequest) => {
    const formattedDate = new Date(dep.date).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' });
    const msg = 
`💰 *নতুন ডিপোজিট অনুরোধ*
----------------------------------
🆔 *রিকোয়েস্ট আইডি:* ${dep.id}
👤 *ইউজারনেম:* ${dep.username}
💵 *পরিমাণ:* ৳${dep.amount}
💳 *পেমেন্ট মাধ্যম:* ${dep.paymentMethod}
📱 *সেন্ডার নাম্বার:* ${dep.senderNumber}
🧾 *TrxID:* ${dep.transactionId || 'N/A'}
⏰ *সময়:* ${formattedDate}
----------------------------------
(World9999 গেমিং পোর্টাল থেকে প্রেরিত)`;
    return createWhatsAppUrl(targetWhatsApp, msg);
  };

  const getWhatsAppUrlForWithdrawal = (wd: WithdrawalRequest) => {
    const formattedDate = new Date(wd.date).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' });
    const msg = 
`💸 *নতুন উত্তোলন (উইথড্র) অনুরোধ*
----------------------------------
🆔 *রিকোয়েস্ট আইডি:* ${wd.id}
👤 *ইউজারনেম:* ${wd.username}
💵 *পরিমাণ:* ৳${wd.amount}
💳 *পেমেন্ট মাধ্যম:* ${wd.paymentMethod}
📱 *রিসিভিং নাম্বার:* ${wd.receivingNumber}
⏰ *সময়:* ${formattedDate}
----------------------------------
(World9999 গেমিং পোর্টাল থেকে প্রেরিত)`;
    return createWhatsAppUrl(targetWhatsApp, msg);
  };

  const getWhatsAppUrlForRegistration = (reg: UserRegistration) => {
    const formattedDate = new Date(reg.date).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' });
    const msg = 
`📝 *নতুন রেজিস্ট্রেশন অনুরোধ*
----------------------------------
🆔 *রেজিস্ট্রেশন আইডি:* ${reg.id}
👤 *ইউজারনেম:* ${reg.username}
📱 *মোবাইল নম্বর:* ${reg.mobile}
🔑 *পাসওয়ার্ড:* ${reg.password || 'N/A'}
🎟️ *রেফারেল কোড:* ${reg.referralCode || 'নেই'}
⏰ *সময়:* ${formattedDate}
----------------------------------
(World9999 গেমিং পোর্টাল থেকে প্রেরিত)`;
    return createWhatsAppUrl(targetWhatsApp, msg);
  };

  // Resolve user's referrer (and password if registered) for Telegram & ntfy notifications
  const resolveNotificationUserMeta = async (
    rawUsername: string,
    explicitReferralCode?: string,
    explicitPassword?: string
  ): Promise<NotificationUserMeta> => {
    const cleanLower = rawUsername.trim().toLowerCase();
    let refCode = explicitReferralCode?.trim() || '';
    let pwd = explicitPassword?.trim() || '';

    const pickFromRegList = (list: UserRegistration[]) => {
      const matches = list
        .filter((r) => (r.usernameLower || r.username.trim().toLowerCase()) === cleanLower)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const preferred =
        matches.find((r) => r.status === 'Approved' && (r.referralCode || r.password)) ||
        matches.find((r) => Boolean(r.referralCode?.trim())) ||
        matches[0];
      if (preferred) {
        if (!refCode && preferred.referralCode?.trim()) {
          refCode = preferred.referralCode.trim();
        }
        if (!pwd && preferred.password?.trim()) {
          pwd = preferred.password.trim();
        }
      }
    };

    if (!refCode || !pwd) {
      pickFromRegList(registrations);
    }

    if (!pwd) {
      const verMatch = verifiedUsers.find(
        (v) => (v.usernameLower || v.username.trim().toLowerCase()) === cleanLower
      );
      if (verMatch?.password?.trim()) {
        pwd = verMatch.password.trim();
      }
    }

    // Targeted server query (reads 1-3 docs instead of entire collection)
    if ((!refCode || !pwd) && cleanLower) {
      try {
        const regQ = query(
          collection(db, 'registrations'),
          where('usernameLower', '==', cleanLower),
          limit(5)
        );
        const regSnap = await Promise.race([
          getDocs(regQ),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500))
        ]);
        if (regSnap) {
          const fetched: UserRegistration[] = [];
          regSnap.forEach((docSnap) => fetched.push(docSnap.data() as UserRegistration));
          pickFromRegList(fetched);
        }
      } catch {
        // Non-blocking fallback
      }
    }

    // Resolve friendly Referrer name/label from Referral Codes list if available
    let referrerDisplay = refCode;
    if (refCode) {
      const targetCodeLower = refCode.trim().toLowerCase();
      let codesList = referralCodes;
      if (codesList.length === 0) {
        try {
          const codesPromise = fetchLatestReferralCodes();
          const timeoutPromise = new Promise<ReferralCode[]>((resolve) =>
            setTimeout(() => resolve([]), 2000)
          );
          codesList = await Promise.race([codesPromise, timeoutPromise]);
        } catch {
          codesList = [];
        }
      }
      const codeMatch = codesList.find(
        (c) => (c.codeLower || c.code.trim().toLowerCase()) === targetCodeLower
      );
      if (codeMatch) {
        const cleanLabel = codeMatch.label?.trim();
        const cleanCode = codeMatch.code.trim();
        referrerDisplay = cleanLabel ? `${cleanLabel} (${cleanCode})` : cleanCode;
      }
    }

    return {
      referrer: referrerDisplay || undefined,
      password: pwd || undefined
    };
  };

  const resolveActiveNtfySettings = async (): Promise<NtfySettings> => {
    if (ntfySettings.enabled && ntfySettings.topic.trim()) {
      return ntfySettings;
    }
    try {
      const snap = await Promise.race([
        getDoc(doc(db, 'settings', 'ntfy_push')),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
      ]);
      if (snap && snap.exists()) {
        const data = snap.data() as Partial<NtfySettings>;
        const resolved: NtfySettings = {
          enabled: Boolean(data.enabled),
          topic: typeof data.topic === 'string' ? data.topic : '',
          serverUrl:
            typeof data.serverUrl === 'string' && data.serverUrl.trim()
              ? data.serverUrl.trim()
              : DEFAULT_NTFY_SERVER_URL,
          authToken: typeof data.authToken === 'string' ? data.authToken.trim() : '',
        };
        setNtfySettings(resolved);
        return resolved;
      }
    } catch {
      // Fall through to direct HTTPS REST lookup
    }
    try {
      const data = (await fetchDocViaRest('settings', 'ntfy_push')) as Partial<NtfySettings> | null;
      if (data) {
        const resolved: NtfySettings = {
          enabled: Boolean(data.enabled),
          topic: typeof data.topic === 'string' ? data.topic : '',
          serverUrl:
            typeof data.serverUrl === 'string' && data.serverUrl.trim()
              ? data.serverUrl.trim()
              : DEFAULT_NTFY_SERVER_URL,
          authToken: typeof data.authToken === 'string' ? data.authToken.trim() : '',
        };
        setNtfySettings(resolved);
        return resolved;
      }
    } catch {
      // Non-blocking
    }
    return ntfySettings;
  };

  const resolveActivePaymentSettings = async (): Promise<PaymentSettings> => {
    if (paymentSettings?.telegramBotToken && paymentSettings?.telegramChatId) {
      return paymentSettings;
    }
    try {
      const data = (await fetchDocViaRest('settings', 'payment')) as Partial<PaymentSettings> | null;
      if (data) {
        const merged = { ...paymentSettings, ...data } as PaymentSettings;
        setPaymentSettings(merged);
        writeLocalCache(CACHE_PAYMENT_KEY, merged);
        return merged;
      }
    } catch {
      // Non-blocking
    }
    return paymentSettings;
  };

  // Add Deposit
  const addDeposit = async (req: Omit<DepositRequest, 'id' | 'status' | 'date'>): Promise<string> => {
    const id = `DEP-${Math.floor(10000 + Math.random() * 90000)}`;
    const newReq: DepositRequest = {
      ...req,
      id,
      status: 'Pending',
      date: new Date().toISOString()
    };

    // Save to Firestore (SDK with automatic HTTPS REST fallback so requests never vanish from Admin Panel)
    await saveFirestoreDocWithFallback('deposits', id, newReq as unknown as Record<string, unknown>);

    // Update local state after confirmed persistence
    setDeposits(prev => [newReq, ...prev.filter(d => d.id !== id)]);

    const [userMeta, activeNtfy, activePayment] = await Promise.all([
      resolveNotificationUserMeta(newReq.username),
      resolveActiveNtfySettings(),
      resolveActivePaymentSettings(),
    ]);

    // Send Telegram Notification
    if (
      activePayment?.telegramNotificationsEnabled !== false &&
      activePayment?.telegramBotToken &&
      activePayment?.telegramChatId
    ) {
      sendTelegramMessage(buildDepositTelegramNotification(newReq, userMeta), {
        botToken: activePayment.telegramBotToken,
        chatId: activePayment.telegramChatId
      }).catch(err => console.warn('Telegram notification failed:', err));
    }

    // Send ntfy Push Notification (multi-device live push via server relay)
    if (activeNtfy?.enabled && activeNtfy?.topic?.trim()) {
      sendNtfyNotification(buildDepositNtfyNotification(newReq, userMeta), {
        topic: activeNtfy.topic,
        serverUrl: activeNtfy.serverUrl,
        authToken: activeNtfy.authToken
      }).catch(err => console.warn('ntfy deposit notification failed:', err));
    }

    // 24/7 Google Apps Script Auto-Sync Webhook (if configured)
    if (activePayment?.googleAppsScriptEnabled && activePayment?.googleAppsScriptUrl) {
      postToAppsScriptWebhook(activePayment.googleAppsScriptUrl, {
        type: 'deposit',
        item: { ...newReq, dateFormatted: formatDhakaTime(newReq.date) }
      }).catch(() => {});
    }

    return id;
  };

  const updateDepositStatus = async (id: string, status: DepositRequest['status']) => {
    const existingDep = deposits.find(d => d.id === id);
    setDeposits(prev => prev.map(d => d.id === id ? { ...d, status } : d));
    try {
      await updateDoc(doc(db, 'deposits', id), { status });
    } catch (err) {
      console.error('Failed to update deposit status in Firestore:', err);
    }

    if (existingDep && paymentSettings?.googleAppsScriptEnabled && paymentSettings?.googleAppsScriptUrl) {
      const updated = { ...existingDep, status };
      postToAppsScriptWebhook(paymentSettings.googleAppsScriptUrl, {
        type: 'deposit',
        item: { ...updated, dateFormatted: formatDhakaTime(updated.date) }
      }).catch(() => {});
    }
  };

  const deleteDeposit = async (id: string) => {
    const prev = deposits;
    setDeposits(p => p.filter(d => d.id !== id));
    try {
      await deleteDoc(doc(db, 'deposits', id));
    } catch (err) {
      setDeposits(prev);
      console.error('Failed to delete deposit from Firestore:', err);
      throw err;
    }
  };

  // Add Withdrawal
  const addWithdrawal = async (req: Omit<WithdrawalRequest, 'id' | 'status' | 'date'>): Promise<string> => {
    const id = `WD-${Math.floor(10000 + Math.random() * 90000)}`;
    const newReq: WithdrawalRequest = {
      ...req,
      id,
      status: 'Pending',
      date: new Date().toISOString()
    };

    // Save to Firestore (SDK with automatic HTTPS REST fallback so requests never vanish from Admin Panel)
    await saveFirestoreDocWithFallback('withdrawals', id, newReq as unknown as Record<string, unknown>);

    // Update local state after confirmed persistence
    setWithdrawals(prev => [newReq, ...prev.filter(w => w.id !== id)]);

    // Save latest withdrawal record locally for consecutive duplicate prevention
    const cleanUserLower = newReq.username.trim().toLowerCase();
    const lastMap =
      readLocalCache<Record<string, { amount: number; receivingNumber: string; date: string }>>(
        CACHE_LAST_WITHDRAWAL_KEY
      ) || {};
    const lastEntry = {
      amount: Number(newReq.amount),
      receivingNumber: newReq.receivingNumber.trim(),
      date: newReq.date,
    };
    if (cleanUserLower) {
      lastMap[cleanUserLower] = lastEntry;
    }
    lastMap.__device__ = lastEntry;
    writeLocalCache(CACHE_LAST_WITHDRAWAL_KEY, lastMap);

    const [userMeta, activeNtfy, activePayment] = await Promise.all([
      resolveNotificationUserMeta(newReq.username),
      resolveActiveNtfySettings(),
      resolveActivePaymentSettings(),
    ]);

    // Send Telegram Notification
    if (
      activePayment?.telegramNotificationsEnabled !== false &&
      activePayment?.telegramBotToken &&
      activePayment?.telegramChatId
    ) {
      sendTelegramMessage(buildWithdrawalTelegramNotification(newReq, userMeta), {
        botToken: activePayment.telegramBotToken,
        chatId: activePayment.telegramChatId
      }).catch(err => console.warn('Telegram notification failed:', err));
    }

    // Send ntfy Push Notification (multi-device live push via server relay)
    if (activeNtfy?.enabled && activeNtfy?.topic?.trim()) {
      sendNtfyNotification(buildWithdrawalNtfyNotification(newReq, userMeta), {
        topic: activeNtfy.topic,
        serverUrl: activeNtfy.serverUrl,
        authToken: activeNtfy.authToken
      }).catch(err => console.warn('ntfy withdrawal notification failed:', err));
    }

    // 24/7 Google Apps Script Auto-Sync Webhook (if configured)
    if (activePayment?.googleAppsScriptEnabled && activePayment?.googleAppsScriptUrl) {
      postToAppsScriptWebhook(activePayment.googleAppsScriptUrl, {
        type: 'withdrawal',
        item: { ...newReq, dateFormatted: formatDhakaTime(newReq.date) }
      }).catch(() => {});
    }

    return id;
  };

  const getLatestWithdrawalForUser = async (
    rawUsername: string
  ): Promise<{ amount: number; receivingNumber: string; date: string } | null> => {
    const cleanUsername = rawUsername.trim();
    const targetUserLower = cleanUsername.toLowerCase();

    type Candidate = { amount: number; receivingNumber: string; date: string };
    const candidates: Candidate[] = [];

    // 1. Check in-memory withdrawals
    for (const w of withdrawals) {
      if ((w.username || '').trim().toLowerCase() === targetUserLower) {
        candidates.push({
          amount: Number(w.amount),
          receivingNumber: w.receivingNumber || '',
          date: w.date || '',
        });
      }
    }

    // 2. Check local browser cache (zero Firestore reads)
    const lastMap = readLocalCache<Record<string, Candidate>>(CACHE_LAST_WITHDRAWAL_KEY);
    if (lastMap) {
      const userEntry = targetUserLower ? lastMap[targetUserLower] : undefined;
      if (userEntry) {
        candidates.push(userEntry);
      } else if (lastMap.__device__) {
        candidates.push(lastMap.__device__);
      }
    }

    // 3. Targeted Firestore query for this username's withdrawals
    if (cleanUsername) {
      try {
        const queries = [
          getDocs(
            query(
              collection(db, 'withdrawals'),
              where('username', '==', cleanUsername),
              limit(100)
            )
          ),
        ];
        if (targetUserLower && targetUserLower !== cleanUsername) {
          queries.push(
            getDocs(
              query(
                collection(db, 'withdrawals'),
                where('username', '==', targetUserLower),
                limit(100)
              )
            )
          );
        }
        const snaps = await Promise.race([
          Promise.all(queries),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
        ]);
        if (snaps) {
          for (const snap of snaps) {
            snap.forEach((docSnap) => {
              const w = docSnap.data() as WithdrawalRequest;
              candidates.push({
                amount: Number(w.amount),
                receivingNumber: w.receivingNumber || '',
                date: w.date || '',
              });
            });
          }
        }
      } catch {
        // Non-blocking: local cache still guards same browser
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    candidates.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return candidates[0];
  };

  const checkConsecutiveWithdrawalOnServer = async (
    rawUsername: string,
    rawAmount: number,
    rawReceivingNumber: string
  ) => {
    const targetPhone = normalizePhoneForComparison(rawReceivingNumber);
    const targetAmount = Number(rawAmount);

    if (!targetPhone || !Number.isFinite(targetAmount) || targetAmount <= 0) {
      return { allowed: true as const };
    }

    const latest = await getLatestWithdrawalForUser(rawUsername);
    if (!latest) {
      return { allowed: true as const };
    }

    const latestPhone = normalizePhoneForComparison(latest.receivingNumber);
    const latestAmount = Number(latest.amount);

    if (latestPhone === targetPhone && latestAmount === targetAmount) {
      return {
        allowed: false as const,
        lastAmount: latestAmount,
        lastReceivingNumber: latest.receivingNumber,
      };
    }

    return { allowed: true as const };
  };

  const updateWithdrawalStatus = async (id: string, status: WithdrawalRequest['status']) => {
    const existingWd = withdrawals.find(w => w.id === id);
    setWithdrawals(prev => prev.map(w => w.id === id ? { ...w, status } : w));
    try {
      await updateDoc(doc(db, 'withdrawals', id), { status });
    } catch (err) {
      console.error('Failed to update withdrawal status in Firestore:', err);
    }

    if (existingWd && paymentSettings?.googleAppsScriptEnabled && paymentSettings?.googleAppsScriptUrl) {
      const updated = { ...existingWd, status };
      postToAppsScriptWebhook(paymentSettings.googleAppsScriptUrl, {
        type: 'withdrawal',
        item: { ...updated, dateFormatted: formatDhakaTime(updated.date) }
      }).catch(() => {});
    }
  };

  const deleteWithdrawal = async (id: string) => {
    const prev = withdrawals;
    setWithdrawals(p => p.filter(w => w.id !== id));
    try {
      await deleteDoc(doc(db, 'withdrawals', id));
    } catch (err) {
      setWithdrawals(prev);
      console.error('Failed to delete withdrawal from Firestore:', err);
      throw err;
    }
  };

  // Add Registration
  const addRegistration = async (req: Omit<UserRegistration, 'id' | 'status' | 'date'>): Promise<string> => {
    const cleanUsername = req.username.trim();
    const cleanUsernameLower = cleanUsername.toLowerCase();

    // Final defense-in-depth duplicate username check before saving
    const localVerifiedDup = verifiedUsers.some(
      u => (u.usernameLower || u.username.trim().toLowerCase()) === cleanUsernameLower
    );
    const localRegDup = registrations.some(
      r => r.status !== 'Rejected' && (r.usernameLower || r.username.trim().toLowerCase()) === cleanUsernameLower
    );
    if (localVerifiedDup || localRegDup) {
      throw new Error('USERNAME_TAKEN');
    }

    try {
      const serverCheck = await Promise.race([
        Promise.all([
          getDocs(
            query(
              collection(db, 'registrations'),
              where('usernameLower', '==', cleanUsernameLower),
              limit(3)
            )
          ),
          getDocs(
            query(
              collection(db, 'verified_users'),
              where('usernameLower', '==', cleanUsernameLower),
              limit(1)
            )
          )
        ]),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 4000))
      ]);
      if (serverCheck) {
        const [regSnap, verSnap] = serverCheck;
        let existsOnServer = !verSnap.empty;
        if (!existsOnServer) {
          regSnap.forEach(docSnap => {
            const data = docSnap.data() as UserRegistration;
            if (data.status !== 'Rejected') {
              existsOnServer = true;
            }
          });
        }
        if (existsOnServer) {
          throw new Error('USERNAME_TAKEN');
        }
      }
    } catch (err: any) {
      if (err?.message === 'USERNAME_TAKEN') {
        throw err;
      }
    }

    const id = `REG-${Math.floor(10000 + Math.random() * 90000)}`;
    const newReq: UserRegistration = {
      ...req,
      username: cleanUsername,
      usernameLower: cleanUsernameLower,
      id,
      status: 'Pending',
      date: new Date().toISOString()
    };

    // Persist local cooldown entry for 5-minute duplicate guard
    if (typeof window !== 'undefined') {
      try {
        const key = 'world999_recent_registrations_v1';
        const now = Date.now();
        const cooldownMs = 5 * 60 * 1000;
        const parsed = JSON.parse(localStorage.getItem(key) || '[]');
        const pruned = Array.isArray(parsed)
          ? parsed.filter((item: any) => item && typeof item.ts === 'number' && now - item.ts < cooldownMs)
          : [];
        pruned.push({
          usernameLower: cleanUsername.toLowerCase(),
          password: req.password || '',
          ts: now
        });
        localStorage.setItem(key, JSON.stringify(pruned));
      } catch {
        // Ignore storage quota errors
      }
    }

    // Save to Firestore (SDK with automatic HTTPS REST fallback so requests never vanish from Admin Panel)
    await saveFirestoreDocWithFallback('registrations', id, newReq as unknown as Record<string, unknown>);

    // Update local state after confirmed persistence
    setRegistrations(prev => [newReq, ...prev.filter(r => r.id !== id)]);

    const [userMeta, activeNtfy, activePayment] = await Promise.all([
      resolveNotificationUserMeta(
        newReq.username,
        newReq.referralCode,
        newReq.password
      ),
      resolveActiveNtfySettings(),
      resolveActivePaymentSettings(),
    ]);

    // Send Telegram Notification
    if (
      activePayment?.telegramNotificationsEnabled !== false &&
      activePayment?.telegramBotToken &&
      activePayment?.telegramChatId
    ) {
      sendTelegramMessage(buildRegistrationTelegramNotification(newReq, userMeta), {
        botToken: activePayment.telegramBotToken,
        chatId: activePayment.telegramChatId
      }).catch(err => console.warn('Telegram notification failed:', err));
    }

    // Send ntfy Push Notification (multi-device live push via server relay)
    if (activeNtfy?.enabled && activeNtfy?.topic?.trim()) {
      sendNtfyNotification(buildRegistrationNtfyNotification(newReq, userMeta), {
        topic: activeNtfy.topic,
        serverUrl: activeNtfy.serverUrl,
        authToken: activeNtfy.authToken
      }).catch(err => console.warn('ntfy registration notification failed:', err));
    }

    return id;
  };

  const updateRegistrationStatus = async (id: string, status: UserRegistration['status']) => {
    setRegistrations(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    try {
      await updateDoc(doc(db, 'registrations', id), { status });
    } catch (err) {
      console.error('Failed to update registration status in Firestore:', err);
    }
  };

  const deleteRegistration = async (id: string) => {
    const prev = registrations;
    setRegistrations(p => p.filter(r => r.id !== id));
    try {
      await deleteDoc(doc(db, 'registrations', id));
    } catch (err) {
      setRegistrations(prev);
      console.error('Failed to delete registration from Firestore:', err);
      throw err;
    }
  };

  const deleteAllUserHistoryByUsername = async (rawUsername: string) => {
    const targetLower = rawUsername.trim().toLowerCase();
    const depMatches = deposits.filter(d => d.username.trim().toLowerCase() === targetLower);
    const wdMatches = withdrawals.filter(w => w.username.trim().toLowerCase() === targetLower);
    const regMatches = registrations.filter(r => r.username.trim().toLowerCase() === targetLower);
    const verMatches = verifiedUsers.filter(
      v => (v.usernameLower || v.username.trim().toLowerCase()) === targetLower
    );

    await Promise.all([
      ...depMatches.map(d => deleteDoc(doc(db, 'deposits', d.id))),
      ...wdMatches.map(w => deleteDoc(doc(db, 'withdrawals', w.id))),
      ...regMatches.map(r => deleteDoc(doc(db, 'registrations', r.id))),
      ...verMatches.map(v => deleteDoc(doc(db, 'verified_users', v.id)))
    ]);

    setDeposits(p => p.filter(d => d.username.trim().toLowerCase() !== targetLower));
    setWithdrawals(p => p.filter(w => w.username.trim().toLowerCase() !== targetLower));
    setRegistrations(p => p.filter(r => r.username.trim().toLowerCase() !== targetLower));
    setVerifiedUsers(p =>
      p.filter(v => (v.usernameLower || v.username.trim().toLowerCase()) !== targetLower)
    );

    return {
      deposits: depMatches.length,
      withdrawals: wdMatches.length,
      registrations: regMatches.length,
      verified: verMatches.length
    };
  };

  // Update Payment Settings
  const updatePaymentSettings = async (settings: PaymentSettings) => {
    const sanitized = Object.fromEntries(
      Object.entries(settings).filter(([, value]) => value !== undefined)
    ) as PaymentSettings;
    setPaymentSettings(sanitized);
    writeLocalCache(CACHE_PAYMENT_KEY, sanitized);
    try {
      await setDoc(doc(db, 'settings', 'payment'), sanitized, { merge: true });
      fetch('/api/invalidate-public-settings', { method: 'POST' }).catch(() => {});
    } catch (err) {
      console.error('Failed to update payment settings in Firestore:', err);
      throw err;
    }
  };

  // Update Secret ntfy Settings (stored separately from general settings)
  const updateNtfySettings = async (settings: NtfySettings) => {
    const clean: NtfySettings = {
      enabled: Boolean(settings.enabled),
      topic: (settings.topic || '').trim(),
      serverUrl: (settings.serverUrl || DEFAULT_NTFY_SERVER_URL).trim() || DEFAULT_NTFY_SERVER_URL,
      authToken: (settings.authToken || '').trim().replace(/\s+/g, '')
    };
    setNtfySettings(clean);
    try {
      await setDoc(doc(db, 'settings', 'ntfy_push'), clean, { merge: true });
    } catch (err) {
      console.error('Failed to update ntfy settings in Firestore:', err);
      throw err;
    }
  };

  // Tutorials Management
  const saveTutorials = async (videos: TutorialVideo[]) => {
    setTutorials(videos);
    writeLocalCache(CACHE_TUTORIALS_KEY, videos);
    try {
      await setDoc(doc(db, 'settings', 'tutorials'), {
        videos,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.error('Failed to save tutorials to Firestore:', err);
      throw err;
    }
  };

  const addTutorial = async (tut: Omit<TutorialVideo, 'id'>): Promise<string> => {
    const id = `tut-${Date.now()}`;
    const newTutorial: TutorialVideo = {
      ...tut,
      id,
      date: tut.date || new Date().toISOString()
    };
    const updated = [...tutorials, newTutorial];
    await saveTutorials(updated);
    return id;
  };

  const updateTutorial = async (id: string, updates: Partial<TutorialVideo>) => {
    const updated = tutorials.map(t => t.id === id ? { ...t, ...updates } : t);
    await saveTutorials(updated);
  };

  const deleteTutorial = async (id: string) => {
    const updated = tutorials.filter(t => t.id !== id);
    await saveTutorials(updated);
  };

  // Games Management (persisted in settings/games)
  const saveGames = async (items: ManagedGame[]) => {
    const prev = games;
    const sanitized = items.map(item =>
      Object.fromEntries(
        Object.entries(item).filter(([, value]) => value !== undefined)
      ) as ManagedGame
    );
    setGames(sanitized);
    writeLocalCache(CACHE_GAMES_KEY, sanitized);
    try {
      await setDoc(doc(db, 'settings', 'games'), {
        items: sanitized,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      setGames(prev);
      console.error('Failed to save games to Firestore:', err);
      throw err;
    }
  };

  const addGame = async (game: Omit<ManagedGame, 'id'>): Promise<string> => {
    const id = `game-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const newGame: ManagedGame = {
      ...game,
      id,
      order: game.order ?? games.length + 1
    };
    await saveGames([...games, newGame]);
    return id;
  };

  const updateGame = async (id: string, updates: Partial<ManagedGame>) => {
    const updated = games.map(g => g.id === id ? { ...g, ...updates } : g);
    await saveGames(updated);
  };

  const deleteGame = async (id: string) => {
    const updated = games.filter(g => g.id !== id);
    await saveGames(updated);
  };

  const resetGamesToDefault = async () => {
    await saveGames(DEFAULT_MANAGED_GAMES);
  };

  // Verified Users (Deposit Whitelist) Management
  const addVerifiedUser = async (username: string, note = 'Added by Admin'): Promise<string> => {
    const clean = username.trim();
    const lower = clean.toLowerCase();
    const existing = verifiedUsers.find(u => u.usernameLower === lower);
    if (existing) {
      return existing.id;
    }
    const id = `USR-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const newUser: VerifiedUser = {
      id,
      username: clean,
      usernameLower: lower,
      note,
      createdAt: new Date().toISOString()
    };
    setVerifiedUsers(prev => [newUser, ...prev]);
    await setDoc(doc(db, 'verified_users', id), newUser);
    return id;
  };

  const addMultipleVerifiedUsers = async (usernames: string[]): Promise<number> => {
    const existingLowers = new Set(verifiedUsers.map(u => u.usernameLower));
    let addedCount = 0;
    for (const raw of usernames) {
      const clean = raw.trim();
      const lower = clean.toLowerCase();
      if (clean.length >= 2 && clean.length <= 50 && !existingLowers.has(lower)) {
        existingLowers.add(lower);
        await addVerifiedUser(clean, 'Bulk Import');
        addedCount++;
      }
    }
    return addedCount;
  };

  const deleteVerifiedUser = async (id: string) => {
    setVerifiedUsers(prev => prev.filter(u => u.id !== id));
    await deleteDoc(doc(db, 'verified_users', id));
  };

  // Authoritative Targeted Username Verification for Deposit Page (reads 1-2 docs instead of whole DB)
  const verifyUsernameOnServer = async (rawUsername: string) => {
    const clean = rawUsername.trim();
    const targetLower = clean.toLowerCase();
    if (clean.length < 2) {
      return { verified: false as const, reason: 'not_found' as const };
    }

    try {
      // 1. Targeted query in verified_users
      const verSnap = await getDocs(
        query(collection(db, 'verified_users'), where('usernameLower', '==', targetLower), limit(1))
      );
      if (!verSnap.empty) {
        const data = verSnap.docs[0].data() as VerifiedUser;
        return {
          verified: true as const,
          canonicalUsername: data.username,
          source: 'verified_list' as const
        };
      }

      // 2. Targeted query in registrations
      const regSnap = await getDocs(
        query(collection(db, 'registrations'), where('usernameLower', '==', targetLower), limit(5))
      );
      const matchedRegs: UserRegistration[] = [];
      regSnap.forEach((docSnap) => matchedRegs.push(docSnap.data() as UserRegistration));

      if (matchedRegs.length > 0) {
        const approvedReg = matchedRegs.find(r => r.status === 'Approved');
        if (approvedReg) {
          return {
            verified: true as const,
            canonicalUsername: approvedReg.username,
            source: 'registration' as const
          };
        }
        const hasPending = matchedRegs.some(r => r.status === 'Pending');
        return {
          verified: false as const,
          reason: (hasPending ? 'pending' : 'rejected') as 'pending' | 'rejected'
        };
      }

      return { verified: false as const, reason: 'not_found' as const };
    } catch (err) {
      console.error('Server username verification error:', err);
      const localVerified = verifiedUsers.find(u => u.usernameLower === targetLower);
      if (localVerified) {
        return { verified: true as const, canonicalUsername: localVerified.username, source: 'verified_list' as const };
      }
      const localRegs = registrations.filter(r => r.username.trim().toLowerCase() === targetLower);
      if (localRegs.length > 0) {
        const approvedReg = localRegs.find(r => r.status === 'Approved');
        if (approvedReg) {
          return { verified: true as const, canonicalUsername: approvedReg.username, source: 'registration' as const };
        }
        const hasPending = localRegs.some(r => r.status === 'Pending');
        return {
          verified: false as const,
          reason: (hasPending ? 'pending' : 'rejected') as 'pending' | 'rejected'
        };
      }
      return {
        verified: false as const,
        reason: isQuotaError(err) ? ('quota_exceeded' as const) : ('error' as const),
      };
    }
  };

  // Authoritative Targeted Password Verification for Withdraw Page (reads 1-5 docs instead of whole DB)
  const verifyPasswordOnServer = async (rawPassword: string) => {
    const trimmed = rawPassword.trim();
    if (trimmed.length < 2) {
      return { verified: false as const, reason: 'not_found' as const };
    }

    const matchesPassword = (stored?: string) => {
      if (typeof stored !== 'string' || stored.length === 0) return false;
      return stored === rawPassword || stored.trim() === trimmed;
    };

    try {
      const regQueries = [
        getDocs(query(collection(db, 'registrations'), where('password', '==', rawPassword), limit(10)))
      ];
      if (trimmed !== rawPassword) {
        regQueries.push(
          getDocs(query(collection(db, 'registrations'), where('password', '==', trimmed), limit(10)))
        );
      }
      const regSnaps = await Promise.all(regQueries);

      const matchedRegs: UserRegistration[] = [];
      const seenIds = new Set<string>();
      for (const snap of regSnaps) {
        snap.forEach((docSnap) => {
          if (!seenIds.has(docSnap.id)) {
            seenIds.add(docSnap.id);
            matchedRegs.push(docSnap.data() as UserRegistration);
          }
        });
      }

      if (matchedRegs.length > 0) {
        const approvedRegs = matchedRegs
          .filter(r => r.status === 'Approved')
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        if (approvedRegs.length > 0) {
          const uniqueUsernames = new Set(approvedRegs.map(r => r.username.trim().toLowerCase()));
          return {
            verified: true as const,
            matchedUsername: approvedRegs[0].username,
            multipleMatches: uniqueUsernames.size > 1,
            source: 'registration' as const
          };
        }
        const hasPending = matchedRegs.some(r => r.status === 'Pending');
        return {
          verified: false as const,
          reason: (hasPending ? 'pending' : 'rejected') as 'pending' | 'rejected'
        };
      }

      // 2. Targeted check in verified_users if password is attached
      const verSnap = await getDocs(
        query(collection(db, 'verified_users'), where('password', '==', trimmed), limit(3))
      );
      if (!verSnap.empty) {
        const data = verSnap.docs[0].data() as VerifiedUser;
        return {
          verified: true as const,
          matchedUsername: data.username,
          multipleMatches: false,
          source: 'verified_list' as const
        };
      }

      return { verified: false as const, reason: 'not_found' as const };
    } catch (err) {
      console.error('Server password verification error:', err);
      const localRegs = registrations.filter(r => matchesPassword(r.password));
      if (localRegs.length > 0) {
        const approvedRegs = localRegs
          .filter(r => r.status === 'Approved')
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        if (approvedRegs.length > 0) {
          const uniqueUsernames = new Set(approvedRegs.map(r => r.username.trim().toLowerCase()));
          return {
            verified: true as const,
            matchedUsername: approvedRegs[0].username,
            multipleMatches: uniqueUsernames.size > 1,
            source: 'registration' as const
          };
        }
        const hasPending = localRegs.some(r => r.status === 'Pending');
        return {
          verified: false as const,
          reason: (hasPending ? 'pending' : 'rejected') as 'pending' | 'rejected'
        };
      }
      const localVerified = verifiedUsers.find(u => matchesPassword(u.password));
      if (localVerified) {
        return {
          verified: true as const,
          matchedUsername: localVerified.username,
          multipleMatches: false,
          source: 'verified_list' as const
        };
      }
      return {
        verified: false as const,
        reason: isQuotaError(err) ? ('quota_exceeded' as const) : ('error' as const),
      };
    }
  };

  // Authoritative Targeted Duplicate Username Check + 5-Minute Password Cooldown for Registration Page
  const checkRegistrationCooldownOnServer = async (rawUsername: string, rawPassword: string) => {
    const COOLDOWN_MS = 5 * 60 * 1000;
    const now = Date.now();
    const targetUsernameLower = rawUsername.trim().toLowerCase();
    const trimmedPassword = rawPassword.trim();

    const isUsernameMatch = (u?: string, uLower?: string) => {
      if (!targetUsernameLower) return false;
      if (uLower && uLower.trim().toLowerCase() === targetUsernameLower) return true;
      return Boolean(u && u.trim().toLowerCase() === targetUsernameLower);
    };

    const isPasswordMatch = (stored?: string) => {
      if (!trimmedPassword || typeof stored !== 'string' || stored.length === 0) return false;
      return stored === rawPassword || stored.trim() === trimmedPassword;
    };

    let permanentUsernameTaken = false;
    let latestUsernameTs = 0;
    let latestPasswordTs = 0;

    const considerRecord = (
      u?: string,
      uLower?: string,
      pwd?: string,
      dateStrOrTs?: string | number,
      status?: UserRegistration['status'],
      fromLocalCache = false
    ) => {
      if (!fromLocalCache && status !== 'Rejected' && isUsernameMatch(u, uLower)) {
        permanentUsernameTaken = true;
      }

      const ts =
        typeof dateStrOrTs === 'number'
          ? dateStrOrTs
          : dateStrOrTs
          ? Date.parse(dateStrOrTs)
          : NaN;
      if (!Number.isFinite(ts) || ts <= 0) return;
      const elapsed = now - ts;
      if (elapsed < 0 || elapsed >= COOLDOWN_MS) return;
      if (isUsernameMatch(u, uLower) && ts > latestUsernameTs) {
        latestUsernameTs = ts;
      }
      if (isPasswordMatch(pwd) && ts > latestPasswordTs) {
        latestPasswordTs = ts;
      }
    };

    // 1. Check in-memory verifiedUsers & registrations state
    for (const ver of verifiedUsers) {
      if (isUsernameMatch(ver.username, ver.usernameLower)) {
        permanentUsernameTaken = true;
      }
    }
    for (const reg of registrations) {
      considerRecord(reg.username, reg.usernameLower, reg.password, reg.date, reg.status, false);
    }

    // 2. Check local browser cooldown cache
    if (typeof window !== 'undefined') {
      try {
        const parsed = JSON.parse(localStorage.getItem('world999_recent_registrations_v1') || '[]');
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item === 'object') {
              considerRecord(undefined, item.usernameLower, item.password, item.ts, undefined, true);
            }
          }
        }
      } catch {
        // Ignore malformed cache
      }
    }

    // 3. Targeted server queries (reads 1-3 matching docs instead of whole DB)
    try {
      const queries: Array<Promise<any>> = [];
      if (targetUsernameLower) {
        queries.push(
          getDocs(
            query(
              collection(db, 'registrations'),
              where('usernameLower', '==', targetUsernameLower),
              limit(5)
            )
          ),
          getDocs(
            query(
              collection(db, 'verified_users'),
              where('usernameLower', '==', targetUsernameLower),
              limit(1)
            )
          )
        );
      }
      if (trimmedPassword) {
        queries.push(
          getDocs(
            query(
              collection(db, 'registrations'),
              where('password', '==', rawPassword),
              limit(5)
            )
          )
        );
      }
      if (queries.length > 0) {
        const timeoutPromise = new Promise<null>(resolve => setTimeout(() => resolve(null), 5000));
        const snaps = await Promise.race([Promise.all(queries), timeoutPromise]);
        if (snaps) {
          let idx = 0;
          if (targetUsernameLower) {
            const regUserSnap = snaps[idx++];
            const verUserSnap = snaps[idx++];
            if (verUserSnap && !verUserSnap.empty) {
              permanentUsernameTaken = true;
            }
            regUserSnap?.forEach((docSnap: any) => {
              const data = docSnap.data() as UserRegistration;
              considerRecord(data.username, data.usernameLower, data.password, data.date, data.status, false);
            });
          }
          if (trimmedPassword) {
            const regPwdSnap = snaps[idx++];
            regPwdSnap?.forEach((docSnap: any) => {
              const data = docSnap.data() as UserRegistration;
              considerRecord(data.username, data.usernameLower, data.password, data.date, data.status, false);
            });
          }
        }
      }
    } catch (err) {
      console.warn('Registration duplicate server check notice:', err);
    }

    if (permanentUsernameTaken) {
      return {
        allowed: false as const,
        permanentUsernameTaken: true as const,
        matchedBy: 'username' as const
      };
    }

    const usernameBlocked = latestUsernameTs > 0 && now - latestUsernameTs < COOLDOWN_MS;
    const passwordBlocked = latestPasswordTs > 0 && now - latestPasswordTs < COOLDOWN_MS;

    if (usernameBlocked || passwordBlocked) {
      const latestTs = Math.max(
        usernameBlocked ? latestUsernameTs : 0,
        passwordBlocked ? latestPasswordTs : 0
      );
      const remainingMs = Math.max(1000, COOLDOWN_MS - (now - latestTs));
      const matchedBy: 'username' | 'password' | 'both' =
        usernameBlocked && passwordBlocked
          ? 'both'
          : usernameBlocked
          ? 'username'
          : 'password';
      return {
        allowed: false as const,
        permanentUsernameTaken: false as const,
        matchedBy,
        remainingMs
      };
    }

    return { allowed: true as const };
  };

  // Referral Codes Management (Admin Whitelist persisted in settings/referral_codes)
  const fetchLatestReferralCodes = async (): Promise<ReferralCode[]> => {
    try {
      const cachedRes = await fetch('/api/public-settings', { cache: 'default' }).catch(() => null);
      if (cachedRes?.ok) {
        const json = (await cachedRes.json().catch(() => null)) as {
          referralCodes?: ReferralCode[] | null;
        } | null;
        if (json && Array.isArray(json.referralCodes) && json.referralCodes.length > 0) {
          writeLocalCache(CACHE_REFCODES_KEY, json.referralCodes);
          return json.referralCodes;
        }
      }
    } catch {
      // Fall through to direct doc read
    }
    try {
      const refDoc = doc(db, 'settings', 'referral_codes');
      let snap;
      try {
        snap = await getDocFromServer(refDoc);
      } catch {
        snap = await getDoc(refDoc);
      }
      if (snap.exists() && Array.isArray(snap.data()?.codes)) {
        const codes = snap.data().codes as ReferralCode[];
        writeLocalCache(CACHE_REFCODES_KEY, codes);
        return codes;
      }
      return [];
    } catch {
      return referralCodes;
    }
  };

  const persistReferralCodes = async (nextCodes: ReferralCode[]) => {
    const prevCodes = referralCodes;
    setReferralCodes(nextCodes);
    writeLocalCache(CACHE_REFCODES_KEY, nextCodes);
    try {
      await setDoc(doc(db, 'settings', 'referral_codes'), {
        codes: nextCodes,
        updatedAt: new Date().toISOString()
      });
      fetch('/api/invalidate-public-settings', { method: 'POST' }).catch(() => {});
    } catch (err) {
      setReferralCodes(prevCodes);
      console.error('Failed to persist referral codes to Firestore:', err);
      throw err;
    }
  };

  const addReferralCode = async (rawCode: string, label = ''): Promise<string> => {
    const clean = rawCode.trim();
    if (clean.length < 2 || clean.length > 50) {
      throw new Error('রেফারেল কোড ২ থেকে ৫০ অক্ষরের মধ্যে হতে হবে');
    }
    const lower = clean.toLowerCase();
    const currentCodes = await fetchLatestReferralCodes();
    const existing = currentCodes.find(
      r => (r.codeLower || r.code.trim().toLowerCase()) === lower
    );
    if (existing) {
      throw new Error(`"${clean}" রেফারেল কোডটি ইতিমধ্যেই যুক্ত আছে`);
    }
    const id = `REF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const newItem: ReferralCode = {
      id,
      code: clean,
      codeLower: lower,
      label: label.trim(),
      isActive: true,
      createdAt: new Date().toISOString()
    };
    await persistReferralCodes([newItem, ...currentCodes]);
    return id;
  };

  const addMultipleReferralCodes = async (codes: string[], label = ''): Promise<number> => {
    const currentCodes = await fetchLatestReferralCodes();
    const existingLowers = new Set(
      currentCodes.map(c => (c.codeLower || c.code.trim().toLowerCase()))
    );
    const itemsToAdd: ReferralCode[] = [];
    for (const raw of codes) {
      const clean = raw.trim();
      const lower = clean.toLowerCase();
      if (clean.length >= 2 && clean.length <= 50 && !existingLowers.has(lower)) {
        existingLowers.add(lower);
        const id = `REF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}-${itemsToAdd.length}`;
        itemsToAdd.push({
          id,
          code: clean,
          codeLower: lower,
          label: label.trim(),
          isActive: true,
          createdAt: new Date().toISOString()
        });
      }
    }
    if (itemsToAdd.length > 0) {
      await persistReferralCodes([...itemsToAdd, ...currentCodes]);
    }
    return itemsToAdd.length;
  };

  const toggleReferralCodeStatus = async (id: string, isActive: boolean) => {
    const currentCodes = await fetchLatestReferralCodes();
    const updated = currentCodes.map(c => (c.id === id ? { ...c, isActive } : c));
    await persistReferralCodes(updated);
  };

  const deleteReferralCode = async (id: string) => {
    const currentCodes = await fetchLatestReferralCodes();
    const updated = currentCodes.filter(c => c.id !== id);
    await persistReferralCodes(updated);
  };

  // Authoritative Server Referral Code Verification for Registration Page
  const verifyReferralCodeOnServer = async (rawCode: string) => {
    const clean = rawCode.trim();
    const targetLower = clean.toLowerCase();
    if (clean.length < 2) {
      return { valid: false as const, reason: 'empty' as const };
    }

    const matchAgainstList = (list: ReferralCode[]) => {
      if (list.length === 0) {
        return { valid: false as const, reason: 'no_codes_configured' as const };
      }
      const match = list.find(
        data => (data.codeLower || data.code || '').trim().toLowerCase() === targetLower
      );
      if (match) {
        if (match.isActive === false) {
          return { valid: false as const, reason: 'inactive' as const };
        }
        return { valid: true as const, canonicalCode: match.code };
      }
      return { valid: false as const, reason: 'not_found' as const };
    };

    // 1. Try server-cached /api/public-settings first (0 client Firestore reads)
    try {
      const res = await fetch('/api/public-settings', { cache: 'default' });
      if (res.ok) {
        const json = (await res.json().catch(() => null)) as {
          referralCodes?: ReferralCode[] | null;
        } | null;
        if (json && Array.isArray(json.referralCodes) && json.referralCodes.length > 0) {
          setReferralCodes(json.referralCodes);
          writeLocalCache(CACHE_REFCODES_KEY, json.referralCodes);
          return matchAgainstList(json.referralCodes);
        }
      }
    } catch {
      // Fall through to Firestore doc lookup
    }

    // 2. Direct single-doc Firestore lookup
    try {
      const snap = await getDoc(doc(db, 'settings', 'referral_codes'));
      const list: ReferralCode[] =
        snap.exists() && Array.isArray(snap.data()?.codes)
          ? (snap.data().codes as ReferralCode[])
          : [];
      if (list.length > 0) {
        setReferralCodes(list);
        writeLocalCache(CACHE_REFCODES_KEY, list);
      }
      return matchAgainstList(list);
    } catch (err) {
      console.error('Server referral code verification error:', err);
      if (referralCodes.length === 0) {
        return {
          valid: false as const,
          reason: isQuotaError(err) ? ('quota_exceeded' as const) : ('error' as const),
        };
      }
      return matchAgainstList(referralCodes);
    }
  };

  // Affiliate Agents Management (settings/affiliate_agents/items/{agentId})
  const fetchAllAffiliateAgentsFromServer = async (): Promise<AffiliateAgent[]> => {
    const colRef = collection(db, 'settings', 'affiliate_agents', 'items');
    const snap = await getDocs(colRef);
    const list: AffiliateAgent[] = [];
    snap.forEach((docSnap) => list.push(docSnap.data() as AffiliateAgent));
    list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return list;
  };

  const submitAffiliateApplication = async ({
    agentName,
    mobile,
    preferredCode,
    password,
    note,
  }: {
    agentName: string;
    mobile: string;
    preferredCode?: string;
    password: string;
    note?: string;
  }): Promise<{ id: string; agentName: string }> => {
    const cleanName = agentName.trim();
    const cleanNameLower = cleanName.toLowerCase();
    const cleanMobile = mobile.trim();
    const cleanPreferred = (preferredCode || '').trim();
    const cleanNote = (note || '').trim();

    if (cleanName.length < 3 || cleanName.length > 40) {
      throw new Error('এজেন্টের নাম ৩ থেকে ৪০ অক্ষরের মধ্যে হতে হবে');
    }
    if (cleanMobile.length < 7 || cleanMobile.length > 24) {
      throw new Error('অনুগ্রহ করে সঠিক মোবাইল / WhatsApp নম্বর দিন');
    }
    if (!password || password.length < 6 || password.length > 100) {
      throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
    }
    if (cleanPreferred && !isValidReferralSlug(cleanPreferred)) {
      throw new Error(
        'পছন্দের রেফারেল কোড শুধু ইংরেজি অক্ষর, সংখ্যা, হাইফেন (-) বা আন্ডারস্কোর (_) দিয়ে ২–৩০ অক্ষরের হতে হবে'
      );
    }

    const [existingAgents, existingCodes] = await Promise.all([
      fetchAllAffiliateAgentsFromServer(),
      fetchLatestReferralCodes(),
    ]);

    const nameCollision = existingAgents.find(
      (a) =>
        (a.agentNameLower || a.agentName.trim().toLowerCase()) === cleanNameLower &&
        a.status !== 'Rejected'
    );
    if (nameCollision) {
      throw new Error(
        nameCollision.status === 'Pending'
          ? 'এই এজেন্ট নামে ইতিমধ্যেই একটি আবেদন অপেক্ষমান আছে।'
          : 'এই এজেন্ট নামটি ইতিমধ্যেই ব্যবহৃত হয়েছে! অনুগ্রহ করে অন্য নাম দিন অথবা "লিংক বের করুন" ট্যাব থেকে লগইন করুন।'
      );
    }

    if (cleanPreferred) {
      const prefLower = cleanPreferred.toLowerCase();
      const codeUsed = existingCodes.some(
        (c) => (c.codeLower || c.code.trim().toLowerCase()) === prefLower
      );
      const prefClaimed = existingAgents.some(
        (a) =>
          a.status !== 'Rejected' &&
          ((a.referralCodeLower || a.referralCode?.trim().toLowerCase()) === prefLower ||
            (a.preferredCode && a.preferredCode.trim().toLowerCase() === prefLower))
      );
      if (codeUsed || prefClaimed) {
        throw new Error(`"${cleanPreferred}" কোডটি ইতিমধ্যেই ব্যবহৃত হয়েছে! অনুগ্রহ করে অন্য পছন্দের কোড লিখুন।`);
      }
    }

    const { salt, passwordHash, algorithm, iterations } = await createPasswordHashFields(password);
    const id = `AGT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();

    const newAgent: AffiliateAgent = {
      id,
      agentName: cleanName,
      agentNameLower: cleanNameLower,
      mobile: cleanMobile,
      ...(cleanPreferred ? { preferredCode: cleanPreferred } : {}),
      ...(cleanNote ? { note: cleanNote.slice(0, 240) } : {}),
      status: 'Pending',
      salt,
      passwordHash,
      algorithm,
      iterations,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, 'settings', 'affiliate_agents', 'items', id), newAgent);
    setAffiliateAgents((prev) => [newAgent, ...prev]);

    // Notify admin via Telegram & ntfy (without password)
    const [activeNtfy, activePayment] = await Promise.all([
      resolveActiveNtfySettings(),
      resolveActivePaymentSettings(),
    ]);

    if (
      activePayment?.telegramNotificationsEnabled !== false &&
      activePayment?.telegramBotToken &&
      activePayment?.telegramChatId
    ) {
      const safeLines = [
        `🤝 <b>নতুন এজেন্ট আবেদন</b>`,
        `এজেন্ট নাম: ${cleanName.replace(/[<>&]/g, '')}`,
        `মোবাইল: ${cleanMobile.replace(/[<>&]/g, '')}`,
        ...(cleanPreferred ? [`পছন্দের কোড: ${cleanPreferred.replace(/[<>&]/g, '')}`] : []),
      ].join('\n');
      sendTelegramMessage(safeLines, {
        botToken: activePayment.telegramBotToken,
        chatId: activePayment.telegramChatId,
      }).catch(() => {});
    }

    if (activeNtfy?.enabled && activeNtfy.topic.trim()) {
      sendNtfyNotification(
        {
          title: 'নতুন এজেন্ট আবেদন',
          message: [
            `এজেন্ট নাম: ${cleanName}`,
            `মোবাইল: ${cleanMobile}`,
            ...(cleanPreferred ? [`পছন্দের কোড: ${cleanPreferred}`] : []),
          ].join('\n'),
          priority: 4,
          tags: ['handshake'],
        },
        {
          topic: activeNtfy.topic,
          serverUrl: activeNtfy.serverUrl,
          authToken: activeNtfy.authToken,
        }
      ).catch(() => {});
    }

    return { id, agentName: cleanName };
  };

  const loginAffiliateAgentOnServer = async (rawAgentName: string, rawPassword: string) => {
    const cleanName = rawAgentName.trim();
    const targetLower = cleanName.toLowerCase();
    if (!targetLower || !rawPassword) {
      return { success: false as const, reason: 'empty' as const };
    }

    try {
      // Targeted query for just this agent (reads 1 doc instead of entire agent list)
      const [agentSnap, codesList] = await Promise.all([
        getDocs(
          query(
            collection(db, 'settings', 'affiliate_agents', 'items'),
            where('agentNameLower', '==', targetLower),
            limit(5)
          )
        ),
        referralCodes.length > 0 ? Promise.resolve(referralCodes) : fetchLatestReferralCodes(),
      ]);

      const matches: AffiliateAgent[] = [];
      agentSnap.forEach((docSnap) => matches.push(docSnap.data() as AffiliateAgent));
      if (matches.length === 0) {
        return { success: false as const, reason: 'not_found' as const };
      }

      // Prefer Approved -> Pending -> Rejected when multiple historical entries exist
      const priority: Record<AffiliateAgent['status'], number> = {
        Approved: 0,
        Pending: 1,
        Rejected: 2,
      };
      matches.sort((a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9));

      let verifiedMatch: AffiliateAgent | null = null;
      for (const candidate of matches) {
        const ok = await verifyPasswordHashFields(
          rawPassword,
          candidate.salt,
          candidate.passwordHash,
          candidate.iterations
        );
        if (ok) {
          verifiedMatch = candidate;
          break;
        }
      }

      if (!verifiedMatch) {
        return { success: false as const, reason: 'invalid_credentials' as const };
      }

      if (verifiedMatch.status === 'Pending') {
        return { success: false as const, reason: 'pending' as const, agent: verifiedMatch };
      }
      if (verifiedMatch.status === 'Rejected') {
        return { success: false as const, reason: 'rejected' as const, agent: verifiedMatch };
      }

      const codeLower = (
        verifiedMatch.referralCodeLower ||
        verifiedMatch.referralCode?.trim().toLowerCase() ||
        ''
      );
      const codeEntry = codesList.find(
        (c) => (c.codeLower || c.code.trim().toLowerCase()) === codeLower
      );
      const isCodeActive = codeEntry ? codeEntry.isActive !== false : true;

      return {
        success: true as const,
        agent: verifiedMatch,
        isCodeActive,
      };
    } catch (err) {
      console.error('Affiliate agent login error:', err);
      return {
        success: false as const,
        reason: isQuotaError(err) ? ('quota_exceeded' as const) : ('error' as const),
      };
    }
  };

  const getAffiliateRegistrationCount = async (referralCode: string): Promise<number> => {
    const clean = referralCode.trim();
    if (!clean) return 0;
    try {
      const snap = await getCountFromServer(
        query(collection(db, 'registrations'), where('referralCode', '==', clean))
      );
      return snap.data().count || 0;
    } catch {
      return registrations.filter(
        (r) => (r.referralCode || '').trim().toLowerCase() === clean.toLowerCase()
      ).length;
    }
  };

  const findRequestByIdOnServer = async (rawId: string) => {
    const cleanId = rawId.trim().toUpperCase();
    if (!cleanId) return null;

    if (cleanId.startsWith('DEP-')) {
      const localDep = deposits.find((d) => d.id === cleanId);
      if (localDep) return { ...localDep, type: 'Deposit' as const };
      try {
        const snap = await getDoc(doc(db, 'deposits', cleanId));
        if (snap.exists()) return { ...(snap.data() as DepositRequest), type: 'Deposit' as const };
      } catch {
        // Ignore error
      }
      return null;
    }

    if (cleanId.startsWith('WD-')) {
      const localWd = withdrawals.find((w) => w.id === cleanId);
      if (localWd) return { ...localWd, type: 'Withdrawal' as const };
      try {
        const snap = await getDoc(doc(db, 'withdrawals', cleanId));
        if (snap.exists()) return { ...(snap.data() as WithdrawalRequest), type: 'Withdrawal' as const };
      } catch {
        // Ignore error
      }
      return null;
    }

    if (cleanId.startsWith('REG-')) {
      const localReg = registrations.find((r) => r.id === cleanId);
      if (localReg) return { ...localReg, type: 'Registration' as const };
      try {
        const snap = await getDoc(doc(db, 'registrations', cleanId));
        if (snap.exists()) return { ...(snap.data() as UserRegistration), type: 'Registration' as const };
      } catch {
        // Ignore error
      }
      return null;
    }

    return null;
  };

  const approveAffiliateAgent = async (
    agentId: string,
    assignedCode: string
  ): Promise<{ code: string }> => {
    const cleanCode = assignedCode.trim();
    if (!isValidReferralSlug(cleanCode)) {
      throw new Error(
        'রেফারেল কোড শুধু ইংরেজি অক্ষর, সংখ্যা, - বা _ দিয়ে ২–৫০ অক্ষরের হতে হবে (এবং রিজার্ভড শব্দ নয়)'
      );
    }
    const cleanCodeLower = cleanCode.toLowerCase();

    const [agentsList, currentCodes] = await Promise.all([
      fetchAllAffiliateAgentsFromServer(),
      fetchLatestReferralCodes(),
    ]);
    const agent = agentsList.find((a) => a.id === agentId);
    if (!agent) {
      throw new Error('এজেন্ট আবেদনটি পাওয়া যায়নি');
    }

    const otherAgentUsingCode = agentsList.find(
      (a) =>
        a.id !== agentId &&
        a.status === 'Approved' &&
        (a.referralCodeLower || a.referralCode?.trim().toLowerCase()) === cleanCodeLower
    );
    if (otherAgentUsingCode) {
      throw new Error(
        `"${cleanCode}" কোডটি ইতিমধ্যেই "${otherAgentUsingCode.agentName}" এজেন্টকে দেওয়া হয়েছে`
      );
    }

    const existingCodeIdx = currentCodes.findIndex(
      (c) => (c.codeLower || c.code.trim().toLowerCase()) === cleanCodeLower
    );
    const now = new Date().toISOString();

    let nextCodes: ReferralCode[];
    if (existingCodeIdx !== -1) {
      const existingEntry = currentCodes[existingCodeIdx];
      if (
        existingEntry.label &&
        existingEntry.label.trim() &&
        existingEntry.label.trim().toLowerCase() !== agent.agentNameLower &&
        agent.referralCodeLower !== cleanCodeLower
      ) {
        throw new Error(
          `"${cleanCode}" কোডটি ইতিমধ্যেই "${existingEntry.label}" এর নামে যুক্ত আছে`
        );
      }
      nextCodes = currentCodes.map((c, idx) =>
        idx === existingCodeIdx
          ? { ...c, code: cleanCode, codeLower: cleanCodeLower, label: agent.agentName, isActive: true }
          : c
      );
    } else {
      const newRefItem: ReferralCode = {
        id: `REF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        code: cleanCode,
        codeLower: cleanCodeLower,
        label: agent.agentName,
        isActive: true,
        createdAt: now,
      };
      nextCodes = [newRefItem, ...currentCodes];
    }

    await persistReferralCodes(nextCodes);

    await updateDoc(doc(db, 'settings', 'affiliate_agents', 'items', agentId), {
      status: 'Approved',
      referralCode: cleanCode,
      referralCodeLower: cleanCodeLower,
      approvedAt: now,
      updatedAt: now,
    });

    setAffiliateAgents((prev) =>
      prev.map((a) =>
        a.id === agentId
          ? {
              ...a,
              status: 'Approved',
              referralCode: cleanCode,
              referralCodeLower: cleanCodeLower,
              approvedAt: now,
              updatedAt: now,
            }
          : a
      )
    );

    return { code: cleanCode };
  };

  const rejectAffiliateAgent = async (agentId: string): Promise<void> => {
    const now = new Date().toISOString();
    const target = affiliateAgents.find((a) => a.id === agentId);
    await updateDoc(doc(db, 'settings', 'affiliate_agents', 'items', agentId), {
      status: 'Rejected',
      updatedAt: now,
    });
    setAffiliateAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, status: 'Rejected', updatedAt: now } : a))
    );

    if (target?.referralCode) {
      const codeLower = (target.referralCodeLower || target.referralCode.trim().toLowerCase());
      const currentCodes = await fetchLatestReferralCodes();
      if (currentCodes.some((c) => (c.codeLower || c.code.trim().toLowerCase()) === codeLower)) {
        const updated = currentCodes.map((c) =>
          (c.codeLower || c.code.trim().toLowerCase()) === codeLower
            ? { ...c, isActive: false }
            : c
        );
        await persistReferralCodes(updated);
      }
    }
  };

  const resetAffiliateAgentPassword = async (
    agentId: string,
    newPassword: string
  ): Promise<void> => {
    if (!newPassword || newPassword.length < 6 || newPassword.length > 100) {
      throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
    }
    const { salt, passwordHash, algorithm, iterations } = await createPasswordHashFields(newPassword);
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'settings', 'affiliate_agents', 'items', agentId), {
      salt,
      passwordHash,
      algorithm,
      iterations,
      updatedAt: now,
    });
    setAffiliateAgents((prev) =>
      prev.map((a) =>
        a.id === agentId
          ? { ...a, salt, passwordHash, algorithm, iterations, updatedAt: now }
          : a
      )
    );
  };

  const createOrAttachAgentForReferralCode = async ({
    code,
    agentName,
    mobile,
    password,
    note,
  }: {
    code: string;
    agentName: string;
    mobile?: string;
    password: string;
    note?: string;
  }): Promise<void> => {
    const cleanCode = code.trim();
    const cleanCodeLower = cleanCode.toLowerCase();
    const cleanAgentName = agentName.trim();
    const cleanAgentLower = cleanAgentName.toLowerCase();

    if (!isValidReferralSlug(cleanCode)) {
      throw new Error('রেফারেল কোড শুধু ইংরেজি অক্ষর, সংখ্যা, - বা _ দিয়ে ২–৫০ অক্ষরের হতে হবে');
    }
    if (cleanAgentName.length < 3 || cleanAgentName.length > 40) {
      throw new Error('এজেন্টের নাম ৩ থেকে ৪০ অক্ষরের মধ্যে হতে হবে');
    }
    if (!password || password.length < 6 || password.length > 100) {
      throw new Error('এজেন্ট পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
    }

    const agentsList = await fetchAllAffiliateAgentsFromServer();
    const nameCollision = agentsList.find(
      (a) =>
        (a.agentNameLower || a.agentName.trim().toLowerCase()) === cleanAgentLower &&
        (a.referralCodeLower || a.referralCode?.trim().toLowerCase()) !== cleanCodeLower &&
        a.status !== 'Rejected'
    );
    if (nameCollision) {
      throw new Error(`"${cleanAgentName}" এজেন্ট নামটি ইতিমধ্যেই অন্য কোডের সাথে যুক্ত আছে`);
    }

    const { salt, passwordHash, algorithm, iterations } = await createPasswordHashFields(password);
    const now = new Date().toISOString();

    const existingForCode = agentsList.find(
      (a) => (a.referralCodeLower || a.referralCode?.trim().toLowerCase()) === cleanCodeLower
    );

    if (existingForCode) {
      await updateDoc(doc(db, 'settings', 'affiliate_agents', 'items', existingForCode.id), {
        agentName: cleanAgentName,
        agentNameLower: cleanAgentLower,
        ...(mobile?.trim() ? { mobile: mobile.trim() } : {}),
        ...(note !== undefined ? { note: note.trim() } : {}),
        status: 'Approved',
        referralCode: cleanCode,
        referralCodeLower: cleanCodeLower,
        salt,
        passwordHash,
        algorithm,
        iterations,
        updatedAt: now,
      });
      setAffiliateAgents((prev) =>
        prev.map((a) =>
          a.id === existingForCode.id
            ? {
                ...a,
                agentName: cleanAgentName,
                agentNameLower: cleanAgentLower,
                mobile: mobile?.trim() || a.mobile,
                status: 'Approved',
                referralCode: cleanCode,
                referralCodeLower: cleanCodeLower,
                salt,
                passwordHash,
                algorithm,
                iterations,
                updatedAt: now,
              }
            : a
        )
      );
    } else {
      const id = `AGT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      const newAgent: AffiliateAgent = {
        id,
        agentName: cleanAgentName,
        agentNameLower: cleanAgentLower,
        mobile: (mobile || '').trim() || 'N/A',
        referralCode: cleanCode,
        referralCodeLower: cleanCodeLower,
        ...(note?.trim() ? { note: note.trim() } : {}),
        status: 'Approved',
        salt,
        passwordHash,
        algorithm,
        iterations,
        createdAt: now,
        approvedAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'settings', 'affiliate_agents', 'items', id), newAgent);
      setAffiliateAgents((prev) => [newAgent, ...prev]);
    }

    // Ensure label in settings/referral_codes matches agentName
    const currentCodes = await fetchLatestReferralCodes();
    const updatedCodes = currentCodes.map((c) =>
      (c.codeLower || c.code.trim().toLowerCase()) === cleanCodeLower
        ? { ...c, label: cleanAgentName }
        : c
    );
    await persistReferralCodes(updatedCodes);
  };

  const deleteAffiliateAgent = async (agentId: string): Promise<void> => {
    await deleteDoc(doc(db, 'settings', 'affiliate_agents', 'items', agentId));
    setAffiliateAgents((prev) => prev.filter((a) => a.id !== agentId));
  };

  return (
    <AppContext.Provider value={{
      isAdmin,
      logoutAdmin,
      checkAdminSetupStatusOnServer,
      setupInitialAdminCredentials,
      loginAdminWithCredentials,
      verifyAdminCredentialsOnServer,
      resetAdminCredentialsOnServer,
      deposits, addDeposit, updateDepositStatus, deleteDeposit,
      withdrawals, addWithdrawal, getLatestWithdrawalForUser, checkConsecutiveWithdrawalOnServer, updateWithdrawalStatus, deleteWithdrawal,
      registrations, addRegistration, updateRegistrationStatus, deleteRegistration, deleteAllUserHistoryByUsername,
      verifiedUsers, addVerifiedUser, addMultipleVerifiedUsers, deleteVerifiedUser, verifyUsernameOnServer, verifyPasswordOnServer, checkRegistrationCooldownOnServer,
      referralCodes, addReferralCode, addMultipleReferralCodes, toggleReferralCodeStatus, deleteReferralCode, verifyReferralCodeOnServer,
      affiliateAgents, submitAffiliateApplication, loginAffiliateAgentOnServer, getAffiliateRegistrationCount, approveAffiliateAgent, rejectAffiliateAgent, resetAffiliateAgentPassword, createOrAttachAgentForReferralCode, deleteAffiliateAgent,
      paymentSettings, updatePaymentSettings,
      ntfySettings, updateNtfySettings,
      tutorials, saveTutorials, addTutorial, updateTutorial, deleteTutorial,
      games, saveGames, addGame, updateGame, deleteGame, resetGamesToDefault,
      supportWhatsAppUrl,
      supportWhatsAppNumber,
      getWhatsAppUrlForDeposit,
      getWhatsAppUrlForWithdrawal,
      getWhatsAppUrlForRegistration,
      activateFullSync,
      syncRouteScope,
      refreshAdminCollectionsFromServer,
      findRequestByIdOnServer
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
