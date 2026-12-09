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
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DepositRequest, WithdrawalRequest, UserRegistration, VerifiedUser, ReferralCode, PaymentSettings, NtfySettings, TutorialVideo, ManagedGame } from '../types';
import { CONFIG } from '../config';
import { DEFAULT_MANAGED_GAMES } from '../data/featuredGames';
import { createWhatsAppUrl, formatWhatsAppNumber, openWhatsAppMessage } from '../utils/whatsapp';
import { 
  sendTelegramMessage, 
  buildDepositTelegramNotification, 
  buildWithdrawalTelegramNotification, 
  buildRegistrationTelegramNotification 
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
  loginAdmin: () => void;
  logoutAdmin: () => void;
  
  deposits: DepositRequest[];
  addDeposit: (req: Omit<DepositRequest, 'id' | 'status' | 'date'>) => Promise<string>;
  updateDepositStatus: (id: string, status: DepositRequest['status']) => Promise<void>;
  deleteDeposit: (id: string) => Promise<void>;
  
  withdrawals: WithdrawalRequest[];
  addWithdrawal: (req: Omit<WithdrawalRequest, 'id' | 'status' | 'date'>) => Promise<string>;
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
    reason?: 'not_found' | 'pending' | 'rejected' | 'error';
  }>;
  verifyPasswordOnServer: (password: string) => Promise<{
    verified: boolean;
    matchedUsername?: string;
    multipleMatches?: boolean;
    source?: 'registration' | 'verified_list';
    reason?: 'not_found' | 'pending' | 'rejected' | 'error';
  }>;
  checkRegistrationCooldownOnServer: (username: string, password: string) => Promise<{
    allowed: boolean;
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
    reason?: 'empty' | 'not_found' | 'inactive' | 'no_codes_configured' | 'error';
  }>;
  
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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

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
  const [fullSyncEnabled, setFullSyncEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname;
    return p !== '/' && p !== '/index.html';
  });
  const activateFullSync = React.useCallback(() => {
    setFullSyncEnabled(true);
  }, []);
  
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [registrations, setRegistrations] = useState<UserRegistration[]>([]);
  const [verifiedUsers, setVerifiedUsers] = useState<VerifiedUser[]>([]);
  const [referralCodes, setReferralCodes] = useState<ReferralCode[]>([]);
  const [tutorials, setTutorials] = useState<TutorialVideo[]>(DEFAULT_TUTORIALS);
  const [games, setGames] = useState<ManagedGame[]>(DEFAULT_MANAGED_GAMES);

  const [ntfySettings, setNtfySettings] = useState<NtfySettings>({
    enabled: false,
    topic: '',
    serverUrl: DEFAULT_NTFY_SERVER_URL
  });

  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>({
    paymentMethod: CONFIG.DEFAULT_PAYMENT_METHOD,
    paymentNumber: CONFIG.DEFAULT_PAYMENT_NUMBER,
    accountType: CONFIG.DEFAULT_ACCOUNT_TYPE,
    minimumDeposit: CONFIG.DEFAULT_MINIMUM_DEPOSIT,
    maximumDeposit: CONFIG.DEFAULT_MAXIMUM_DEPOSIT,
    // Dedicated Gateway Defaults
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
  });

  const rawSupportPhone = paymentSettings.supportWhatsappNumber || paymentSettings.whatsappNumber || CONFIG.CONTACT_NUMBER;
  const formattedSupportPhone = formatWhatsAppNumber(rawSupportPhone);
  const supportWhatsAppUrl = `https://wa.me/${formattedSupportPhone}`;
  const supportWhatsAppNumber = rawSupportPhone;

  const targetWhatsApp = paymentSettings.whatsappNumber || CONFIG.CONTACT_NUMBER;

  // 1. Subscribe to Deposits from Firestore (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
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
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore deposits init error:', e);
    }
  }, [fullSyncEnabled]);

  // 2. Subscribe to Withdrawals from Firestore (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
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
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore withdrawals init error:', e);
    }
  }, [fullSyncEnabled]);

  // 3. Subscribe to Registrations from Firestore (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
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
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore registrations init error:', e);
    }
  }, [fullSyncEnabled]);

  // 4. Subscribe to Payment Settings from Firestore
  useEffect(() => {
    try {
      const settingsDocRef = doc(db, 'settings', 'payment');
      const unsubscribe = onSnapshot(settingsDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as PaymentSettings;
          setPaymentSettings(prev => ({
            ...prev,
            ...data,
            logoUrl: data.logoVersion === 'v2_11xbdt' ? (data.logoUrl || '') : '',
            logoVersion: data.logoVersion || ''
          }));
        }
      }, (error) => {
        console.warn('Firestore payment settings notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore settings init error:', e);
    }
  }, []);

  // 4b. Subscribe to Secret ntfy Push Settings from Firestore
  useEffect(() => {
    try {
      const ntfyDocRef = doc(db, 'settings', 'ntfy_push');
      const unsubscribe = onSnapshot(ntfyDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as Partial<NtfySettings>;
          setNtfySettings({
            enabled: Boolean(data.enabled),
            topic: typeof data.topic === 'string' ? data.topic : '',
            serverUrl: typeof data.serverUrl === 'string' && data.serverUrl.trim() ? data.serverUrl.trim() : DEFAULT_NTFY_SERVER_URL
          });
        }
      }, (error) => {
        console.warn('Firestore ntfy settings notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore ntfy settings init error:', e);
    }
  }, []);

  // 5. Subscribe to Tutorials from Firestore (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
    try {
      const tutorialsDocRef = doc(db, 'settings', 'tutorials');
      const unsubscribe = onSnapshot(tutorialsDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data.videos) && data.videos.length > 0) {
            setTutorials(data.videos);
          }
        }
      }, (error) => {
        console.warn('Firestore tutorials notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore tutorials init error:', e);
    }
  }, [fullSyncEnabled]);

  // 6. Subscribe to Verified Users from Firestore (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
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
  }, [fullSyncEnabled]);

  // 7. Subscribe to Referral Codes from Firestore (settings/referral_codes) (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
    try {
      const refDoc = doc(db, 'settings', 'referral_codes');
      const unsubscribe = onSnapshot(refDoc, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data?.codes)) {
            setReferralCodes(data.codes as ReferralCode[]);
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
  }, [fullSyncEnabled]);

  // 8. Subscribe to Games from Firestore (settings/games) (deferred off homepage)
  useEffect(() => {
    if (!fullSyncEnabled) return;
    try {
      const gamesDocRef = doc(db, 'settings', 'games');
      const unsubscribe = onSnapshot(gamesDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (Array.isArray(data?.items)) {
            setGames(data.items as ManagedGame[]);
          }
        }
      }, (error) => {
        console.warn('Firestore settings/games subscription notice:', error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn('Firestore settings/games init error:', e);
    }
  }, [fullSyncEnabled]);

  const loginAdmin = () => setIsAdmin(true);
  const logoutAdmin = () => setIsAdmin(false);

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

  // Add Deposit
  const addDeposit = async (req: Omit<DepositRequest, 'id' | 'status' | 'date'>): Promise<string> => {
    const id = `DEP-${Math.floor(10000 + Math.random() * 90000)}`;
    const newReq: DepositRequest = {
      ...req,
      id,
      status: 'Pending',
      date: new Date().toISOString()
    };

    // Optimistic local update
    setDeposits(prev => [newReq, ...prev]);

    // Save to Firestore
    try {
      await setDoc(doc(db, 'deposits', id), newReq);
    } catch (err) {
      console.error('Failed to save deposit to Firestore:', err);
    }

    // Note: Do not auto-open WhatsApp for deposit; user stays in app to view status
    // Send Telegram Notification
    if (
      paymentSettings?.telegramNotificationsEnabled !== false &&
      paymentSettings?.telegramBotToken &&
      paymentSettings?.telegramChatId
    ) {
      sendTelegramMessage(buildDepositTelegramNotification(newReq), {
        botToken: paymentSettings.telegramBotToken,
        chatId: paymentSettings.telegramChatId
      }).catch(err => console.warn('Telegram notification failed:', err));
    }

    // Send ntfy Push Notification (multi-device live push)
    if (ntfySettings?.enabled && ntfySettings?.topic?.trim()) {
      sendNtfyNotification(buildDepositNtfyNotification(newReq), {
        topic: ntfySettings.topic,
        serverUrl: ntfySettings.serverUrl
      }).catch(err => console.warn('ntfy deposit notification failed:', err));
    }

    // 24/7 Google Apps Script Auto-Sync Webhook (if configured)
    if (paymentSettings?.googleAppsScriptEnabled && paymentSettings?.googleAppsScriptUrl) {
      postToAppsScriptWebhook(paymentSettings.googleAppsScriptUrl, {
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

    // Optimistic local update
    setWithdrawals(prev => [newReq, ...prev]);

    // Save to Firestore
    try {
      await setDoc(doc(db, 'withdrawals', id), newReq);
    } catch (err) {
      console.error('Failed to save withdrawal to Firestore:', err);
    }

    // Note: Do not auto-open WhatsApp for withdrawal; user stays in app to view status
    // Send Telegram Notification
    if (
      paymentSettings?.telegramNotificationsEnabled !== false &&
      paymentSettings?.telegramBotToken &&
      paymentSettings?.telegramChatId
    ) {
      sendTelegramMessage(buildWithdrawalTelegramNotification(newReq), {
        botToken: paymentSettings.telegramBotToken,
        chatId: paymentSettings.telegramChatId
      }).catch(err => console.warn('Telegram notification failed:', err));
    }

    // Send ntfy Push Notification (multi-device live push)
    if (ntfySettings?.enabled && ntfySettings?.topic?.trim()) {
      sendNtfyNotification(buildWithdrawalNtfyNotification(newReq), {
        topic: ntfySettings.topic,
        serverUrl: ntfySettings.serverUrl
      }).catch(err => console.warn('ntfy withdrawal notification failed:', err));
    }

    // 24/7 Google Apps Script Auto-Sync Webhook (if configured)
    if (paymentSettings?.googleAppsScriptEnabled && paymentSettings?.googleAppsScriptUrl) {
      postToAppsScriptWebhook(paymentSettings.googleAppsScriptUrl, {
        type: 'withdrawal',
        item: { ...newReq, dateFormatted: formatDhakaTime(newReq.date) }
      }).catch(() => {});
    }

    return id;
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
    const id = `REG-${Math.floor(10000 + Math.random() * 90000)}`;
    const cleanUsername = req.username.trim();
    const newReq: UserRegistration = {
      ...req,
      username: cleanUsername,
      usernameLower: cleanUsername.toLowerCase(),
      id,
      status: 'Pending',
      date: new Date().toISOString()
    };

    // Optimistic local update
    setRegistrations(prev => [newReq, ...prev]);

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

    // Save to Firestore
    try {
      await setDoc(doc(db, 'registrations', id), newReq);
    } catch (err) {
      console.error('Failed to save registration to Firestore:', err);
    }

    // Note: Do not auto-open WhatsApp for registration; user stays on site to view verification progress.
    // Send Telegram Notification
    if (
      paymentSettings?.telegramNotificationsEnabled !== false &&
      paymentSettings?.telegramBotToken &&
      paymentSettings?.telegramChatId
    ) {
      sendTelegramMessage(buildRegistrationTelegramNotification(newReq), {
        botToken: paymentSettings.telegramBotToken,
        chatId: paymentSettings.telegramChatId
      }).catch(err => console.warn('Telegram notification failed:', err));
    }

    // Send ntfy Push Notification (multi-device live push)
    if (ntfySettings?.enabled && ntfySettings?.topic?.trim()) {
      sendNtfyNotification(buildRegistrationNtfyNotification(newReq), {
        topic: ntfySettings.topic,
        serverUrl: ntfySettings.serverUrl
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
    try {
      await setDoc(doc(db, 'settings', 'payment'), sanitized, { merge: true });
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
      serverUrl: (settings.serverUrl || DEFAULT_NTFY_SERVER_URL).trim() || DEFAULT_NTFY_SERVER_URL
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

  // Authoritative Server Username Verification for Deposit Page
  const verifyUsernameOnServer = async (rawUsername: string) => {
    const clean = rawUsername.trim();
    const targetLower = clean.toLowerCase();
    if (clean.length < 2) {
      return { verified: false as const, reason: 'not_found' as const };
    }

    try {
      // 1. Check verified_users collection directly from Firestore server
      let serverVerifiedSnap;
      try {
        serverVerifiedSnap = await getDocsFromServer(collection(db, 'verified_users'));
      } catch {
        serverVerifiedSnap = await getDocs(collection(db, 'verified_users'));
      }

      for (const docSnap of serverVerifiedSnap.docs) {
        const data = docSnap.data() as VerifiedUser;
        if (
          (data.usernameLower && data.usernameLower === targetLower) ||
          (data.username && data.username.trim().toLowerCase() === targetLower)
        ) {
          return {
            verified: true as const,
            canonicalUsername: data.username,
            source: 'verified_list' as const
          };
        }
      }

      // 2. Check registrations collection directly from Firestore server
      let serverRegSnap;
      try {
        serverRegSnap = await getDocsFromServer(collection(db, 'registrations'));
      } catch {
        serverRegSnap = await getDocs(collection(db, 'registrations'));
      }

      const matchedRegs: UserRegistration[] = [];
      for (const docSnap of serverRegSnap.docs) {
        const data = docSnap.data() as UserRegistration;
        if (
          (data.usernameLower && data.usernameLower === targetLower) ||
          (data.username && data.username.trim().toLowerCase() === targetLower)
        ) {
          matchedRegs.push(data);
        }
      }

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
      // Fallback check against active real-time state if direct server read fails unexpectedly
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
      return { verified: false as const, reason: 'error' as const };
    }
  };

  // Authoritative Server Password Verification for Withdraw Page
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
      // 1. Check registrations collection directly from Firestore server
      let serverRegSnap;
      try {
        serverRegSnap = await getDocsFromServer(collection(db, 'registrations'));
      } catch {
        serverRegSnap = await getDocs(collection(db, 'registrations'));
      }

      const matchedRegs: UserRegistration[] = [];
      for (const docSnap of serverRegSnap.docs) {
        const data = docSnap.data() as UserRegistration;
        if (matchesPassword(data.password)) {
          matchedRegs.push(data);
        }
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

      // 2. Also check verified_users in case a password is attached there
      let serverVerifiedSnap;
      try {
        serverVerifiedSnap = await getDocsFromServer(collection(db, 'verified_users'));
      } catch {
        serverVerifiedSnap = await getDocs(collection(db, 'verified_users'));
      }

      for (const docSnap of serverVerifiedSnap.docs) {
        const data = docSnap.data() as VerifiedUser;
        if (matchesPassword(data.password)) {
          return {
            verified: true as const,
            matchedUsername: data.username,
            multipleMatches: false,
            source: 'verified_list' as const
          };
        }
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
      return { verified: false as const, reason: 'error' as const };
    }
  };

  // Authoritative 5-minute Duplicate Username/Password Cooldown Check for Registration Page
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

    let latestUsernameTs = 0;
    let latestPasswordTs = 0;

    const considerRecord = (u?: string, uLower?: string, pwd?: string, dateStrOrTs?: string | number) => {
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

    // 1. Check in-memory live registrations state
    for (const reg of registrations) {
      considerRecord(reg.username, reg.usernameLower, reg.password, reg.date);
    }

    // 2. Check local browser cooldown cache
    if (typeof window !== 'undefined') {
      try {
        const parsed = JSON.parse(localStorage.getItem('world999_recent_registrations_v1') || '[]');
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item === 'object') {
              considerRecord(undefined, item.usernameLower, item.password, item.ts);
            }
          }
        }
      } catch {
        // Ignore malformed cache
      }
    }

    // 3. Check latest Firestore registrations directly from server (with short timeout guard)
    try {
      const serverPromise = getDocsFromServer(collection(db, 'registrations')).catch(() =>
        getDocs(collection(db, 'registrations'))
      );
      const timeoutPromise = new Promise<null>(resolve => setTimeout(() => resolve(null), 4000));
      const snap = await Promise.race([serverPromise, timeoutPromise]);
      if (snap) {
        for (const docSnap of snap.docs) {
          const data = docSnap.data() as UserRegistration;
          considerRecord(data.username, data.usernameLower, data.password, data.date);
        }
      }
    } catch (err) {
      console.warn('Registration cooldown server check notice:', err);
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
        matchedBy,
        remainingMs
      };
    }

    return { allowed: true as const };
  };

  // Referral Codes Management (Admin Whitelist persisted in settings/referral_codes)
  const fetchLatestReferralCodes = async (): Promise<ReferralCode[]> => {
    try {
      const refDoc = doc(db, 'settings', 'referral_codes');
      let snap;
      try {
        snap = await getDocFromServer(refDoc);
      } catch {
        snap = await getDoc(refDoc);
      }
      if (snap.exists() && Array.isArray(snap.data()?.codes)) {
        return snap.data().codes as ReferralCode[];
      }
      return [];
    } catch {
      return referralCodes;
    }
  };

  const persistReferralCodes = async (nextCodes: ReferralCode[]) => {
    const prevCodes = referralCodes;
    setReferralCodes(nextCodes);
    try {
      await setDoc(doc(db, 'settings', 'referral_codes'), {
        codes: nextCodes,
        updatedAt: new Date().toISOString()
      });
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

    try {
      const refDoc = doc(db, 'settings', 'referral_codes');
      let snap;
      try {
        snap = await getDocFromServer(refDoc);
      } catch {
        snap = await getDoc(refDoc);
      }

      const list: ReferralCode[] =
        snap.exists() && Array.isArray(snap.data()?.codes)
          ? (snap.data().codes as ReferralCode[])
          : [];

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
    } catch (err) {
      console.error('Server referral code verification error:', err);
      if (referralCodes.length === 0) {
        return { valid: false as const, reason: 'error' as const };
      }
      const match = referralCodes.find(
        c => (c.codeLower || c.code.trim().toLowerCase()) === targetLower
      );
      if (match) {
        if (match.isActive === false) {
          return { valid: false as const, reason: 'inactive' as const };
        }
        return { valid: true as const, canonicalCode: match.code };
      }
      return { valid: false as const, reason: 'not_found' as const };
    }
  };

  return (
    <AppContext.Provider value={{
      isAdmin, loginAdmin, logoutAdmin,
      deposits, addDeposit, updateDepositStatus, deleteDeposit,
      withdrawals, addWithdrawal, updateWithdrawalStatus, deleteWithdrawal,
      registrations, addRegistration, updateRegistrationStatus, deleteRegistration, deleteAllUserHistoryByUsername,
      verifiedUsers, addVerifiedUser, addMultipleVerifiedUsers, deleteVerifiedUser, verifyUsernameOnServer, verifyPasswordOnServer, checkRegistrationCooldownOnServer,
      referralCodes, addReferralCode, addMultipleReferralCodes, toggleReferralCodeStatus, deleteReferralCode, verifyReferralCodeOnServer,
      paymentSettings, updatePaymentSettings,
      ntfySettings, updateNtfySettings,
      tutorials, saveTutorials, addTutorial, updateTutorial, deleteTutorial,
      games, saveGames, addGame, updateGame, deleteGame, resetGamesToDefault,
      supportWhatsAppUrl,
      supportWhatsAppNumber,
      getWhatsAppUrlForDeposit,
      getWhatsAppUrlForWithdrawal,
      getWhatsAppUrlForRegistration,
      activateFullSync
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
