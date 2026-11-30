import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { User } from 'firebase/auth';
import toast from 'react-hot-toast';
import { useAppContext } from './AppContext';
import {
  initGoogleAuth,
  googleSignIn,
  googleSignOut,
  clearCachedGoogleToken,
} from '../services/googleAuthService';
import {
  createHistorySpreadsheet,
  ensureHistoryTabsExist,
  extractSpreadsheetId,
  syncTransactionsToSheet,
  GoogleSheetsAuthError,
  GoogleSheetsApiDisabledError,
  formatDhakaTime,
  postToAppsScriptWebhook,
} from '../services/googleSheetsService';

interface GoogleSheetsContextType {
  googleUser: User | null;
  accessToken: string | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  isCreatingSheet: boolean;
  isSyncing: boolean;
  lastSyncError: string | null;
  apiActivationUrl: string | null;
  unauthorizedDomain: string | null;

  sheetId: string;
  sheetTitle: string;
  sheetUrl: string;
  autoSyncEnabled: boolean;
  lastSyncedAt: string;
  connectedEmail: string;

  appsScriptUrl: string;
  appsScriptEnabled: boolean;

  signInWithGoogle: (
    emailHint?: string,
    autoSetupSheet?: boolean,
    forceSelectAccount?: boolean
  ) => Promise<string | null>;
  signOutGoogle: () => Promise<void>;
  switchGmailAccount: () => Promise<void>;
  createNewHistorySheet: (customTitle?: string) => Promise<void>;
  connectExistingSheet: (urlOrId: string) => Promise<boolean>;
  disconnectSheet: () => Promise<void>;
  toggleAutoSync: (enabled: boolean) => Promise<void>;
  syncNow: (silent?: boolean) => Promise<boolean>;

  saveAppsScriptConfig: (url: string, enabled: boolean) => Promise<boolean>;
  syncAllViaAppsScript: () => Promise<boolean>;
}

const GoogleSheetsContext = createContext<GoogleSheetsContextType | undefined>(undefined);

export const GoogleSheetsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAdmin, deposits, withdrawals, paymentSettings, updatePaymentSettings } = useAppContext();

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isCreatingSheet, setIsCreatingSheet] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [apiActivationUrl, setApiActivationUrl] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  const sheetId = paymentSettings.googleSheetId || '';
  const sheetTitle = paymentSettings.googleSheetTitle || '';
  const sheetUrl =
    paymentSettings.googleSheetUrl ||
    (sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}/edit` : '');
  const autoSyncEnabled = Boolean(paymentSettings.googleSheetAutoSync);
  const lastSyncedAt = paymentSettings.googleSheetLastSyncedAt || '';
  const connectedEmail = googleUser?.email || paymentSettings.googleConnectedEmail || '';

  const appsScriptUrl = paymentSettings.googleAppsScriptUrl || '';
  const appsScriptEnabled = Boolean(paymentSettings.googleAppsScriptEnabled);

  const lastSyncedSignatureRef = useRef<string>('');
  const syncInFlightRef = useRef<boolean>(false);

  const dataSignature = React.useMemo(() => {
    const depSig = deposits
      .map((d) => `${d.id}:${d.status}:${d.amount}:${d.transactionId || ''}`)
      .join('|');
    const wdSig = withdrawals.map((w) => `${w.id}:${w.status}:${w.amount}`).join('|');
    return `${deposits.length}#${withdrawals.length}#${depSig}##${wdSig}`;
  }, [deposits, withdrawals]);

  useEffect(() => {
    const isAdminRoute =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    if (!isAdmin && !isAdminRoute) return;

    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      (user) => {
        setGoogleUser(user);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, [isAdmin]);

  const handleSheetApiError = useCallback((err: any, silent = false) => {
    console.error('Google Sheets operation error:', err);
    const msg = err?.message || 'Google Sheet অপারেশন করতে সমস্যা হয়েছে';
    setLastSyncError(msg);

    if (err instanceof GoogleSheetsApiDisabledError) {
      setApiActivationUrl(err.activationUrl);
      if (!silent) toast.error('আপনার প্রজেক্টে Google Sheets API চালু করা নেই');
    } else if (err instanceof GoogleSheetsAuthError) {
      setApiActivationUrl(null);
      clearCachedGoogleToken();
      setAccessToken(null);
      setNeedsAuth(true);
      if (!silent) toast.error(msg);
    } else {
      setApiActivationUrl(null);
      if (!silent) toast.error(msg);
    }
    return msg;
  }, []);

  const createSheetWithToken = useCallback(
    async (token: string, customTitle?: string) => {
      setIsCreatingSheet(true);
      setLastSyncError(null);
      setApiActivationUrl(null);
      const toastId = toast.loading('আপনার Google Sheet তৈরি ও অটো-সিঙ্ক চালু হচ্ছে...');
      try {
        const meta = await createHistorySpreadsheet(
          token,
          customTitle?.trim() || '11XBDT - ডিপোজিট ও উইথড্র হিস্টোরি'
        );

        const result = await syncTransactionsToSheet(
          token,
          meta.spreadsheetId,
          deposits,
          withdrawals
        );
        lastSyncedSignatureRef.current = dataSignature;

        await updatePaymentSettings({
          ...paymentSettings,
          googleSheetId: meta.spreadsheetId,
          googleSheetTitle: result.spreadsheetTitle,
          googleSheetUrl: result.spreadsheetUrl,
          googleSheetAutoSync: true,
          googleSheetLastSyncedAt: result.syncedAt,
        });

        toast.success('সফল! Google Sheet তৈরি হয়েছে এবং অটো-সিঙ্ক চালু আছে।', { id: toastId });
      } catch (err: any) {
        const msg = handleSheetApiError(err, true);
        toast.error(msg, { id: toastId });
      } finally {
        setIsCreatingSheet(false);
      }
    },
    [deposits, withdrawals, dataSignature, paymentSettings, updatePaymentSettings, handleSheetApiError]
  );

  const signInWithGoogle = async (
    emailHint?: string,
    autoSetupSheet = true,
    forceSelectAccount = false
  ): Promise<string | null> => {
    setIsLoggingIn(true);
    setLastSyncError(null);
    setApiActivationUrl(null);
    setUnauthorizedDomain(null);
    try {
      const hintToUse = forceSelectAccount ? undefined : (emailHint?.trim() || connectedEmail || undefined);
      const res = await googleSignIn(hintToUse, forceSelectAccount);
      setGoogleUser(res.user);
      setAccessToken(res.accessToken);
      setNeedsAuth(false);

      const signedEmail = res.user.email || hintToUse || '';
      if (signedEmail && signedEmail !== paymentSettings.googleConnectedEmail) {
        updatePaymentSettings({
          ...paymentSettings,
          googleConnectedEmail: signedEmail,
        }).catch(() => {});
      }

      toast.success(`সংযুক্ত হয়েছে: ${signedEmail || res.user.displayName}`);

      // One-step UX: if no Sheet is linked yet, automatically create & start syncing right away
      if (autoSetupSheet && !sheetId) {
        await createSheetWithToken(res.accessToken);
      }

      return res.accessToken;
    } catch (err: any) {
      const code = err?.code || '';
      let msg = err?.message || 'Google লগইন করতে সমস্যা হয়েছে';

      if (code === 'auth/popup-closed-by-user') {
        msg = 'Google লগইন পপআপ বন্ধ করা হয়েছে';
      } else if (code === 'auth/popup-blocked') {
        msg = 'ব্রাউজার পপআপ ব্লক করেছে। অনুগ্রহ করে Popups Allow করে আবার চেষ্টা করুন।';
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedDomain(host);
        msg = `নতুন ডোমেইন (${host}) এখনো Firebase Authorized Domains-এ যুক্ত করা হয়নি।`;
      }

      setLastSyncError(msg);
      toast.error(msg);
      return null;
    } finally {
      setIsLoggingIn(false);
    }
  };

  const signOutGoogle = async () => {
    await googleSignOut();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setLastSyncError(null);
    setApiActivationUrl(null);
    setUnauthorizedDomain(null);
    lastSyncedSignatureRef.current = '';
    if (paymentSettings.googleConnectedEmail) {
      await updatePaymentSettings({
        ...paymentSettings,
        googleConnectedEmail: '',
      }).catch(() => {});
    }
    toast.success('Google অ্যাকাউন্ট লগআউট হয়েছে');
  };

  const switchGmailAccount = async () => {
    lastSyncedSignatureRef.current = '';
    setLastSyncError(null);
    setApiActivationUrl(null);
    setUnauthorizedDomain(null);
    await googleSignOut();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    await updatePaymentSettings({
      ...paymentSettings,
      googleSheetId: '',
      googleSheetTitle: '',
      googleSheetUrl: '',
      googleSheetAutoSync: false,
      googleSheetLastSyncedAt: '',
      googleConnectedEmail: '',
    });
    toast.success('আগের Gmail ও শিট সরানো হয়েছে। এখন নতুন Gmail দিয়ে সাইন ইন করুন।');
  };

  const syncNow = useCallback(
    async (silent = false): Promise<boolean> => {
      if (!accessToken || !sheetId) {
        if (!silent) {
          toast.error('প্রথমে Google অ্যাকাউন্ট লগইন ও Google Sheet যুক্ত করুন');
        }
        return false;
      }

      if (syncInFlightRef.current) return false;
      syncInFlightRef.current = true;
      setIsSyncing(true);
      setLastSyncError(null);
      setApiActivationUrl(null);

      try {
        const result = await syncTransactionsToSheet(accessToken, sheetId, deposits, withdrawals);
        lastSyncedSignatureRef.current = dataSignature;

        await updatePaymentSettings({
          ...paymentSettings,
          googleSheetId: sheetId,
          googleSheetTitle: result.spreadsheetTitle,
          googleSheetUrl: result.spreadsheetUrl,
          googleSheetLastSyncedAt: result.syncedAt,
        });

        if (!silent) {
          toast.success(
            `সফলভাবে সিঙ্ক হয়েছে! (${result.depositCount}টি ডিপোজিট, ${result.withdrawalCount}টি উইথড্র)`
          );
        }
        return true;
      } catch (err: any) {
        handleSheetApiError(err, silent);
        return false;
      } finally {
        syncInFlightRef.current = false;
        setIsSyncing(false);
      }
    },
    [
      accessToken,
      sheetId,
      deposits,
      withdrawals,
      dataSignature,
      paymentSettings,
      updatePaymentSettings,
      handleSheetApiError,
    ]
  );

  const createNewHistorySheet = async (customTitle?: string) => {
    if (!accessToken) {
      toast.error('প্রথমে Sign in with Google করুন');
      return;
    }
    await createSheetWithToken(accessToken, customTitle);
  };

  const connectExistingSheet = async (urlOrId: string): Promise<boolean> => {
    if (!accessToken) {
      toast.error('প্রথমে Sign in with Google করুন');
      return false;
    }

    const parsedId = extractSpreadsheetId(urlOrId);
    if (!parsedId) {
      toast.error('সঠিক Google Sheet লিংক অথবা Spreadsheet ID দিন');
      return false;
    }

    setIsCreatingSheet(true);
    setLastSyncError(null);
    setApiActivationUrl(null);
    const toastId = toast.loading('Google Sheet যাচাই করা হচ্ছে...');
    try {
      const meta = await ensureHistoryTabsExist(accessToken, parsedId);

      const result = await syncTransactionsToSheet(
        accessToken,
        meta.spreadsheetId,
        deposits,
        withdrawals
      );
      lastSyncedSignatureRef.current = dataSignature;

      await updatePaymentSettings({
        ...paymentSettings,
        googleSheetId: meta.spreadsheetId,
        googleSheetTitle: result.spreadsheetTitle,
        googleSheetUrl: result.spreadsheetUrl,
        googleSheetAutoSync: true,
        googleSheetLastSyncedAt: result.syncedAt,
      });

      toast.success(`"${meta.title}" সফলভাবে সংযুক্ত ও সিঙ্ক হয়েছে!`, { id: toastId });
      return true;
    } catch (err: any) {
      const msg = handleSheetApiError(err, true);
      toast.error(msg, { id: toastId });
      return false;
    } finally {
      setIsCreatingSheet(false);
    }
  };

  const disconnectSheet = async () => {
    lastSyncedSignatureRef.current = '';
    setLastSyncError(null);
    setApiActivationUrl(null);
    await updatePaymentSettings({
      ...paymentSettings,
      googleSheetId: '',
      googleSheetTitle: '',
      googleSheetUrl: '',
      googleSheetAutoSync: false,
      googleSheetLastSyncedAt: '',
    });
    toast.success('Google Sheet সংযোগ বিচ্ছিন্ন করা হয়েছে');
  };

  const toggleAutoSync = async (enabled: boolean) => {
    await updatePaymentSettings({
      ...paymentSettings,
      googleSheetAutoSync: enabled,
    });
    toast.success(enabled ? 'রিয়েল-টাইম অটো-সিঙ্ক চালু হয়েছে' : 'অটো-সিঙ্ক বন্ধ করা হয়েছে');
  };

  const saveAppsScriptConfig = async (url: string, enabled: boolean): Promise<boolean> => {
    const cleanUrl = url.trim();
    if (enabled && (!cleanUrl || !cleanUrl.startsWith('https://script.google.com/'))) {
      toast.error('সঠিক Google Apps Script Web App URL দিন (https://script.google.com/...)');
      return false;
    }

    try {
      await updatePaymentSettings({
        ...paymentSettings,
        googleAppsScriptUrl: cleanUrl,
        googleAppsScriptEnabled: enabled,
      });
      toast.success(enabled ? '২৪/৭ Google Sheet অটো-সিঙ্ক সেভ ও চালু হয়েছে!' : 'Webhook সেটিংস সেভ হয়েছে');
      return true;
    } catch {
      toast.error('সেটিংস সেভ করতে সমস্যা হয়েছে');
      return false;
    }
  };

  const syncAllViaAppsScript = async (): Promise<boolean> => {
    if (!appsScriptUrl || !appsScriptUrl.startsWith('https://script.google.com/')) {
      toast.error('প্রথমে সঠিক Apps Script Web App URL সেভ করুন');
      return false;
    }

    setIsSyncing(true);
    const toastId = toast.loading('সকল ডিপোজিট ও উইথড্র Google Sheet-এ পাঠানো হচ্ছে...');
    try {
      const sortedDeposits = [...deposits]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map((d) => ({ ...d, dateFormatted: formatDhakaTime(d.date) }));
      const sortedWithdrawals = [...withdrawals]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map((w) => ({ ...w, dateFormatted: formatDhakaTime(w.date) }));

      const ok = await postToAppsScriptWebhook(appsScriptUrl, {
        mode: 'bulk_sync',
        deposits: sortedDeposits,
        withdrawals: sortedWithdrawals,
      });

      if (ok) {
        await updatePaymentSettings({
          ...paymentSettings,
          googleSheetLastSyncedAt: new Date().toISOString(),
        });
        toast.success(
          `সকল হিস্টোরি Google Sheet-এ পাঠানো হয়েছে! (${sortedDeposits.length}টি ডিপোজিট, ${sortedWithdrawals.length}টি উইথড্র)`,
          { id: toastId }
        );
        return true;
      }
      toast.error('Google Sheet-এ পাঠানো যায়নি। Web App URL যাচাই করুন।', { id: toastId });
      return false;
    } catch {
      toast.error('সিঙ্ক করতে সমস্যা হয়েছে', { id: toastId });
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  // Real-time Auto-Sync Listener when Admin is active, Google token is valid, and Auto-Sync is ON
  useEffect(() => {
    if (!isAdmin || !accessToken || !sheetId || !autoSyncEnabled) {
      return;
    }

    if (lastSyncedSignatureRef.current === dataSignature) {
      return;
    }

    const timer = setTimeout(() => {
      syncNow(true);
    }, 1200);

    return () => clearTimeout(timer);
  }, [isAdmin, accessToken, sheetId, autoSyncEnabled, dataSignature, syncNow]);

  return (
    <GoogleSheetsContext.Provider
      value={{
        googleUser,
        accessToken,
        needsAuth,
        isLoggingIn,
        isCreatingSheet,
        isSyncing,
        lastSyncError,
        apiActivationUrl,
        unauthorizedDomain,
        sheetId,
        sheetTitle,
        sheetUrl,
        autoSyncEnabled,
        lastSyncedAt,
        connectedEmail,
        appsScriptUrl,
        appsScriptEnabled,
        signInWithGoogle,
        signOutGoogle,
        switchGmailAccount,
        createNewHistorySheet,
        connectExistingSheet,
        disconnectSheet,
        toggleAutoSync,
        syncNow,
        saveAppsScriptConfig,
        syncAllViaAppsScript,
      }}
    >
      {children}
    </GoogleSheetsContext.Provider>
  );
};

export const useGoogleSheets = () => {
  const ctx = useContext(GoogleSheetsContext);
  if (!ctx) {
    throw new Error('useGoogleSheets must be used within a GoogleSheetsProvider');
  }
  return ctx;
};
