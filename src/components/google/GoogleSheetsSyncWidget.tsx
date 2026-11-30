import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
  ExternalLink,
  PlusCircle,
  Link2,
  CheckCircle2,
  AlertTriangle,
  Unlink,
  LogOut,
  ShieldAlert,
  Loader2,
  X,
  Copy,
  Check,
  Zap,
  Mail,
  ChevronDown,
  ChevronUp,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { useGoogleSheets } from '../../context/GoogleSheetsContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GOOGLE_APPS_SCRIPT_CODE } from '../../services/googleSheetsService';

interface GoogleSheetsSyncWidgetProps {
  variant?: 'full' | 'compact';
}

type ConfirmActionType =
  | 'sync_now'
  | 'sync_apps_script'
  | 'enable_autosync'
  | 'disconnect_sheet'
  | 'switch_gmail'
  | null;

export const GoogleSheetsSyncWidget: React.FC<GoogleSheetsSyncWidgetProps> = ({
  variant = 'full',
}) => {
  const { deposits, withdrawals } = useAppContext();
  const {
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
  } = useGoogleSheets();

  const [gmailInput, setGmailInput] = useState(connectedEmail || '');
  const [existingInput, setExistingInput] = useState('');
  const [confirmAction, setConfirmAction] = useState<ConfirmActionType>(null);
  const [showAdvancedScript, setShowAdvancedScript] = useState(
    Boolean(appsScriptEnabled && appsScriptUrl && !sheetId)
  );
  const [scriptUrlInput, setScriptUrlInput] = useState(appsScriptUrl);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setScriptUrlInput(appsScriptUrl);
  }, [appsScriptUrl]);

  useEffect(() => {
    if (connectedEmail && !gmailInput) {
      setGmailInput(connectedEmail);
    }
  }, [connectedEmail, gmailInput]);

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString('bn-BD', {
        timeZone: 'Asia/Dhaka',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'এখনো সিঙ্ক হয়নি';

  const handleCopyScript = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setCopiedCode(true);
    toast.success('Apps Script কোড কপি হয়েছে!');
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleConfirmedProceed = async () => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === 'sync_now') {
      await syncNow(false);
    } else if (action === 'sync_apps_script') {
      await syncAllViaAppsScript();
    } else if (action === 'enable_autosync') {
      await toggleAutoSync(true);
      await syncNow(false);
    } else if (action === 'disconnect_sheet') {
      await disconnectSheet();
    } else if (action === 'switch_gmail') {
      await switchGmailAccount();
    }
  };

  const ConfirmationModal = confirmAction ? (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-[#14161f] border border-white/15 p-5 sm:p-6 shadow-2xl text-white space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-[#FFCC00] flex items-center justify-center shrink-0 border border-amber-500/30">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h4 className="text-base font-black text-white">
                {confirmAction === 'sync_now' || confirmAction === 'sync_apps_script'
                  ? 'Google Sheet আপডেট নিশ্চিত করুন'
                  : confirmAction === 'enable_autosync'
                  ? 'অটো-সিঙ্ক চালু করতে চান?'
                  : confirmAction === 'switch_gmail'
                  ? 'নতুন Gmail অ্যাকাউন্ট পরিবর্তন করুন'
                  : 'Google Sheet সংযোগ বিচ্ছিন্ন করুন'}
              </h4>
              <p className="text-xs text-gray-400">অনুগ্রহ করে নিচের তথ্য যাচাই করুন</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmAction(null)}
            className="text-gray-400 hover:text-white p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-xs text-gray-300 space-y-2 leading-relaxed">
          {(confirmAction === 'sync_now' || confirmAction === 'sync_apps_script') && (
            <>
              <p>
                আপনার সংযুক্ত Google Sheet{' '}
                {confirmAction === 'sync_now' ? (
                  <strong className="text-[#FFCC00]">"{sheetTitle || sheetId}"</strong>
                ) : (
                  <strong className="text-[#FFCC00]">(Apps Script Web App)</strong>
                )}
                -এর <code className="bg-white/10 px-1.5 py-0.5 rounded text-emerald-300">Deposits</code> এবং{' '}
                <code className="bg-white/10 px-1.5 py-0.5 rounded text-red-300">Withdrawals</code> ট্যাবের তথ্য সর্বশেষ রেকর্ড দিয়ে আপডেট করা হবে:
              </p>
              <ul className="list-disc list-inside text-gray-200 space-y-0.5">
                <li>
                  মোট ডিপোজিট রেকর্ড: <strong>{deposits.length}টি</strong>
                </li>
                <li>
                  মোট উইথড্র রেকর্ড: <strong>{withdrawals.length}টি</strong>
                </li>
              </ul>
            </>
          )}

          {confirmAction === 'enable_autosync' && (
            <p>
              অটো-সিঙ্ক চালু করলে অ্যাডমিন প্যানেল খোলা এবং Google অ্যাকাউন্ট সংযুক্ত থাকা অবস্থায় প্রতিটি নতুন ডিপোজিট/উইথড্র এবং স্ট্যাটাস পরিবর্তন স্বয়ংক্রিয়ভাবে{' '}
              <strong className="text-[#FFCC00]">"{sheetTitle || sheetId}"</strong> শিটে আপডেট হবে।
            </p>
          )}

          {confirmAction === 'disconnect_sheet' && (
            <p>
              শিট সংযোগ বিচ্ছিন্ন করলে আপনার Google Drive থেকে ফাইলটি ডিলিট হবে না, শুধুমাত্র এই ওয়েবসাইটের অটো-সিঙ্ক বন্ধ হবে।
            </p>
          )}

          {confirmAction === 'switch_gmail' && (
            <p>
              বর্তমান Gmail অ্যাকাউন্ট ({googleUser?.email || 'Connected'}) লগআউট করে বর্তমান শিটের সংযোগ সরানো হবে যাতে আপনি নতুন একটি Gmail দিয়ে লগইন করে নতুন Google Sheet চালু করতে পারেন। (পুরোনো শিট Google Drive-এ অক্ষত থাকবে)
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setConfirmAction(null)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-gray-200 transition"
          >
            বাতিল করুন
          </button>
          <button
            type="button"
            onClick={handleConfirmedProceed}
            className={`px-4 py-2 rounded-xl text-xs font-black transition shadow ${
              confirmAction === 'disconnect_sheet' || confirmAction === 'switch_gmail'
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {confirmAction === 'sync_now' || confirmAction === 'sync_apps_script'
              ? 'হ্যাঁ, এখনই আপডেট করুন'
              : confirmAction === 'enable_autosync'
              ? 'হ্যাঁ, অটো-সিঙ্ক চালু করুন'
              : confirmAction === 'switch_gmail'
              ? 'হ্যাঁ, Gmail পরিবর্তন করুন'
              : 'হ্যাঁ, বিচ্ছিন্ন করুন'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  // COMPACT STATUS BAR VARIANT
  if (variant === 'compact') {
    const isScriptReady = appsScriptEnabled && !!appsScriptUrl;
    return (
      <>
        <div className="bg-[#14161f] border border-emerald-500/25 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
              <FileSpreadsheet size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-white">
                  Google Sheet হিস্টোরি সিঙ্ক
                </span>
                {isScriptReady ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    ২৪/৭ অটো-সিঙ্ক চালু
                  </span>
                ) : sheetId && accessToken && autoSyncEnabled ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    অটো-সিঙ্ক চালু
                  </span>
                ) : sheetId && needsAuth ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    টোকেন রিনিউ প্রয়োজন
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                    সংযুক্ত নেই
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-400 truncate mt-0.5">
                {sheetId || isScriptReady
                  ? `${sheetTitle || 'Google Sheet Connected'}${connectedEmail ? ` (${connectedEmail})` : ''} • সর্বশেষ সিঙ্ক: ${formattedLastSync}`
                  : '১ ক্লিকে Gmail দিয়ে সাইন ইন করে অটো-সিঙ্ক চালু করুন'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {isScriptReady ? (
              <button
                type="button"
                onClick={() => setConfirmAction('sync_apps_script')}
                disabled={isSyncing}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
                {isSyncing ? 'সিঙ্ক হচ্ছে...' : 'এখনই সব পাঠান'}
              </button>
            ) : needsAuth ? (
              <>
                {sheetUrl && (
                  <a
                    href={sheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <ExternalLink size={13} />
                    শিট খুলুন
                  </a>
                )}
                <GoogleSignInButton
                  onClick={() => signInWithGoogle(connectedEmail || undefined, true)}
                  loading={isLoggingIn || isCreatingSheet}
                  label={sheetId && connectedEmail ? '১-ক্লিকে সিঙ্ক চালু করুন' : 'Google লগইন করুন'}
                  className="!py-1.5 !px-3 !text-xs"
                />
              </>
            ) : !sheetId ? (
              <button
                type="button"
                onClick={() => createNewHistorySheet()}
                disabled={isCreatingSheet}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {isCreatingSheet ? <Loader2 size={14} className="animate-spin" /> : <PlusCircle size={14} />}
                নতুন শিট তৈরি করুন
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmAction('sync_now')}
                  disabled={isSyncing}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
                  {isSyncing ? 'সিঙ্ক হচ্ছে...' : 'এখনই সিঙ্ক'}
                </button>
                {sheetUrl && (
                  <a
                    href={sheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <ExternalLink size={13} />
                    শিট খুলুন
                  </a>
                )}
              </>
            )}
          </div>
        </div>
        {ConfirmationModal}
      </>
    );
  }

  // FULL SETTINGS CARD VARIANT (Ultra-clean 1-step Gmail Connect + Optional Advanced Apps Script)
  return (
    <>
      <div className="bg-[#14161f] border border-emerald-500/25 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <FileSpreadsheet size={16} />
              </div>
              <span>গুগল শিট অটো-সিঙ্ক (১-ক্লিকে Gmail দিয়ে চালু করুন)</span>
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              আপনার যেকোনো Gmail দিয়ে সাইন ইন করার সাথে সাথেই অটোমেটিক একটি Google Sheet তৈরি হয়ে ডিপোজিট ও উইথড্র হিস্টোরি জমা হতে থাকবে।
            </p>
          </div>

          {connectedEmail && (
            <div className="flex items-center gap-2 bg-black/40 border border-white/10 px-3 py-1.5 rounded-xl self-start sm:self-auto">
              <CheckCircle2
                size={14}
                className={!needsAuth ? 'text-emerald-400 shrink-0' : 'text-amber-400 shrink-0'}
              />
              <span className="text-xs text-gray-200 font-medium truncate max-w-[200px]">
                {connectedEmail}
              </span>
              {needsAuth && (
                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded">
                  টোকেন রিনিউ বাকি
                </span>
              )}
              <button
                type="button"
                onClick={signOutGoogle}
                className="text-gray-400 hover:text-red-400 ml-1"
                title="Google অ্যাকাউন্ট লগআউট করুন"
              >
                <LogOut size={13} />
              </button>
            </div>
          )}
        </div>

        {/* 1-Step Gmail Connect Screen */}
        {needsAuth ? (
          <div className="bg-gradient-to-br from-emerald-500/10 via-black/30 to-[#0f1118] border border-emerald-500/25 rounded-xl p-5 space-y-4">
            <div className="space-y-1.5">
              <h4 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <Mail size={16} className="text-[#FFCC00]" />
                {sheetId
                  ? 'আপনার Gmail ও শিট সংযুক্ত আছে — সেশন সক্রিয় করুন'
                  : 'আপনার Gmail বসিয়ে সাইন ইন করলেই অটো-সিঙ্ক চালু হয়ে যাবে'}
              </h4>
              <p className="text-xs text-gray-300 leading-relaxed">
                {sheetId
                  ? `সংযুক্ত শিট: "${sheetTitle || sheetId}"${connectedEmail ? ` (${connectedEmail})` : ''}। পেজ রিফ্রেশ করলে Google-এর নিরাপত্তার কারণে সাময়িক অ্যাক্সেস টোকেন মুছে যায় — নিচের বাটনে ১ ক্লিক করলেই আবার লাইভ সিঙ্ক শুরু হবে।`
                  : 'নিচে আপনার Gmail ঠিকানা লিখুন (অথবা খালি রেখে সরাসরি বাটনে চাপুন)। লগইন করার সাথে সাথেই নতুন Google Sheet তৈরি হয়ে সকল রেকর্ড অটোমেটিক আপডেট শুরু হবে।'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  placeholder="আপনার Gmail দিন (যেমন: example@gmail.com)"
                  value={gmailInput}
                  onChange={(e) => setGmailInput(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0f1118] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                />
              </div>

              <GoogleSignInButton
                onClick={() => signInWithGoogle(gmailInput || connectedEmail || undefined, true)}
                loading={isLoggingIn || isCreatingSheet}
                label={
                  isCreatingSheet
                    ? 'শিট তৈরি হচ্ছে...'
                    : sheetId && connectedEmail
                    ? '১-ক্লিকে সিঙ্ক চালু করুন'
                    : 'Sign in with Google'
                }
                className="shrink-0 !py-2.5 !px-5"
              />
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
              {!appsScriptEnabled && (
                <button
                  type="button"
                  onClick={() => setShowAdvancedScript(true)}
                  className="text-emerald-300 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Zap size={13} />
                  রিফ্রেশে আর লগইন করতে চান না? ২৪/৭ Apps Script চালু করুন
                </button>
              )}
              {sheetId && (
                <button
                  type="button"
                  onClick={() => setConfirmAction('switch_gmail')}
                  className="text-amber-300 hover:underline flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <UserCheck size={13} />
                  অন্য নতুন Gmail দিয়ে নতুন শিট বসাতে চান? এখানে ক্লিক করুন
                </button>
              )}
            </div>
          </div>
        ) : !sheetId ? (
          /* Signed in but no sheet linked yet (e.g. disconnected manually or retrying after error) */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-emerald-500/5 border border-emerald-500/25 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                  <PlusCircle size={15} />
                  ১-ক্লিকে নতুন Google Sheet তৈরি করুন
                </h4>
                <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                  আপনার বর্তমান Gmail ({googleUser?.email})-এ স্বয়ংক্রিয়ভাবে{' '}
                  <code className="bg-black/40 px-1 rounded">Deposits</code> ও{' '}
                  <code className="bg-black/40 px-1 rounded">Withdrawals</code> ট্যাবসহ নতুন শিট তৈরি হয়ে যাবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => createNewHistorySheet()}
                disabled={isCreatingSheet}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {isCreatingSheet ? <Loader2 size={15} className="animate-spin" /> : <PlusCircle size={15} />}
                {isCreatingSheet ? 'তৈরি ও সিঙ্ক হচ্ছে...' : 'নতুন Google Sheet তৈরি ও চালু করুন'}
              </button>
            </div>

            <div className="bg-white/[0.02] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Link2 size={15} className="text-[#FFCC00]" />
                  অথবা আপনার পুরোনো Google Sheet লিংক দিন
                </h4>
                <input
                  type="text"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={existingInput}
                  onChange={(e) => setExistingInput(e.target.value)}
                  className="mt-2 w-full px-3 py-2 rounded-xl border border-white/15 bg-[#0f1118] text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await connectExistingSheet(existingInput);
                  if (ok) setExistingInput('');
                }}
                disabled={isCreatingSheet || !existingInput.trim()}
                className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40"
              >
                <Link2 size={14} />
                এই শিটটি সংযুক্ত করুন
              </button>
            </div>
          </div>
        ) : (
          /* Fully Connected Sheet Dashboard */
          <div className="space-y-4">
            <div className="bg-emerald-500/5 border border-emerald-500/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    সংযুক্ত Google Sheet
                  </span>
                  {autoSyncEnabled && (
                    <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                      লাইভ অটো-সিঙ্ক সক্রিয়
                    </span>
                  )}
                </div>
                <h4 className="text-sm sm:text-base font-black text-white truncate">
                  {sheetTitle || '11XBDT - ডিপোজিট ও উইথড্র হিস্টোরি'}
                </h4>
                <p className="text-[11px] text-gray-400 font-mono truncate">
                  সর্বশেষ সিঙ্ক: {formattedLastSync} • {deposits.length}টি ডিপোজিট, {withdrawals.length}টি উইথড্র
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {sheetUrl && (
                  <a
                    href={sheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-[#FFCC00] hover:bg-[#eab308] text-black text-xs font-black flex items-center gap-1.5 shadow transition"
                  >
                    <ExternalLink size={14} />
                    Google Sheet খুলুন
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmAction('sync_now')}
                  disabled={isSyncing}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                  {isSyncing ? 'আপডেট হচ্ছে...' : 'এখনই সিঙ্ক করুন'}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/30 border border-white/10 rounded-xl p-3.5">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <div>
                  <span className="text-xs font-bold text-white block">
                    অটো-সিঙ্ক (Auto-Update)
                  </span>
                  <span className="text-[11px] text-gray-400">
                    নতুন ডিপোজিট/উইথড্র এলে বা স্ট্যাটাস পরিবর্তন হলে অটো আপডেট হবে
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (autoSyncEnabled) {
                      toggleAutoSync(false);
                    } else {
                      setConfirmAction('enable_autosync');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer shrink-0 ${
                    autoSyncEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/10 text-gray-300 border border-white/15 hover:bg-white/15'
                  }`}
                >
                  {autoSyncEnabled ? '🟢 চালু আছে' : '🔴 চালু করুন'}
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setConfirmAction('switch_gmail')}
                  className="text-xs text-[#FFCC00] hover:text-yellow-300 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFCC00]/10 hover:bg-[#FFCC00]/20 border border-[#FFCC00]/25 transition cursor-pointer"
                >
                  <Mail size={13} />
                  অন্য Gmail পরিবর্তন করুন
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction('disconnect_sheet')}
                  className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition cursor-pointer"
                >
                  <Unlink size={13} />
                  শিট ডিসকানেক্ট
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Helpful Diagnostic Banners if Google Cloud / Firebase domain needs 1-time activation */}
        {unauthorizedDomain && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5 text-amber-200">
              <AlertTriangle size={17} className="shrink-0 mt-0.5 text-[#FFCC00]" />
              <div className="space-y-1">
                <p className="font-bold text-sm text-[#FFCC00]">
                  আপনার নতুন ডোমেইনটি ({unauthorizedDomain}) Firebase-এ যুক্ত করুন
                </p>
                <p className="text-gray-200 leading-relaxed">
                  নিজস্ব ডোমেইনে Sign in with Google ব্যবহার করতে একবার Firebase Console → Authentication → Settings → Authorized domains-এ গিয়ে{' '}
                  <code className="bg-black/40 px-1.5 py-0.5 rounded text-white">{unauthorizedDomain}</code> Add করে দিন। অথবা নিচের ২৪/৭ Apps Script ব্যবহার করলে কোনো ডোমেইন সেটিংস লাগবে না!
                </p>
              </div>
            </div>
            <a
              href="https://console.firebase.google.com/project/gen-lang-client-0985191878/authentication/settings"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFCC00] hover:bg-yellow-400 text-black font-black"
            >
              <ExternalLink size={13} />
              Firebase Authorized Domains খুলুন
            </a>
          </div>
        )}

        {apiActivationUrl && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex items-start gap-2.5 text-amber-200">
              <AlertTriangle size={18} className="shrink-0 mt-0.5 text-[#FFCC00]" />
              <div className="space-y-1">
                <p className="font-bold text-sm text-[#FFCC00]">
                  Google Sheets API চালু (Enable) করা প্রয়োজন!
                </p>
                <p className="text-gray-200 leading-relaxed">
                  আপনার Google Cloud প্রজেক্টে <strong>Google Sheets API</strong> এখনো Enable করা হয়নি। নিচের বাটনে ক্লিক করে একবার{' '}
                  <strong className="text-white">"ENABLE"</strong> বাটনে চাপ দিন, তারপর "নতুন Google Sheet তৈরি" বাটনে ক্লিক করলেই কাজ হয়ে যাবে।
                </p>
              </div>
            </div>
            <a
              href={apiActivationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFCC00] hover:bg-yellow-400 text-black font-black shadow transition"
            >
              <ExternalLink size={14} />
              ১ ক্লিকে Google Sheets API চালু করুন
            </a>
          </div>
        )}

        {lastSyncError && !apiActivationUrl && !unauthorizedDomain && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3.5 text-xs text-red-300 flex items-start gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5 text-red-400" />
            <span>{lastSyncError}</span>
          </div>
        )}

        {/* Collapsible Optional 24/7 Apps Script Fallback */}
        <div className="border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setShowAdvancedScript((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-gray-300 hover:text-white py-1.5 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Zap size={14} className="text-[#FFCC00]" />
              বিকল্প: ২৪/৭ ব্যাকগ্রাউন্ড অটো-সিঙ্ক (Apps Script — কোনো ডোমেইন বা API সেটিংস ছাড়াই)
              {appsScriptEnabled && appsScriptUrl && (
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full">
                  চালু আছে
                </span>
              )}
            </span>
            {showAdvancedScript ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showAdvancedScript && (
            <div className="mt-3 space-y-4 bg-black/25 border border-white/10 rounded-xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">
                  Google Sheet → Extensions → Apps Script → Deploy (Web App - Anyone):
                </span>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition"
                >
                  {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                  {copiedCode ? 'কোড কপি হয়েছে!' : 'Apps Script কোড কপি করুন'}
                </button>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  value={scriptUrlInput}
                  onChange={(e) => setScriptUrlInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0f1118] text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => saveAppsScriptConfig(scriptUrlInput, true)}
                  disabled={!scriptUrlInput.trim()}
                  className="px-4 py-2 rounded-xl bg-[#FFCC00] hover:bg-yellow-400 text-black text-xs font-black transition cursor-pointer disabled:opacity-40"
                >
                  সংযুক্ত ও ২৪/৭ চালু করুন
                </button>

                {appsScriptEnabled && appsScriptUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('sync_apps_script')}
                      disabled={isSyncing}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
                      {isSyncing ? 'পাঠানো হচ্ছে...' : `সকল রেকর্ড পাঠান (${deposits.length + withdrawals.length}টি)`}
                    </button>

                    <button
                      type="button"
                      onClick={() => saveAppsScriptConfig(scriptUrlInput, false)}
                      className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-bold border border-red-500/25 cursor-pointer"
                    >
                      বন্ধ করুন
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {ConfirmationModal}
    </>
  );
};
