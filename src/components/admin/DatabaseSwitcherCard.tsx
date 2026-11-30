import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  RotateCcw,
  Copy,
  Check,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Zap,
  Globe,
} from 'lucide-react';
import {
  CustomFirebaseConfig,
  getActiveDatabaseInfo,
  parseFirebaseConfigInput,
  testCustomFirebaseConnection,
  switchDomainDatabase,
  resetDomainDatabase,
  getRecommendedFirestoreRules,
  isValidFirebaseConfig,
} from '../../lib/firebase';

export const DatabaseSwitcherCard: React.FC = () => {
  const activeInfo = getActiveDatabaseInfo();

  const [isExpanded, setIsExpanded] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showManualFields, setShowManualFields] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [rawSnippet, setRawSnippet] = useState('');
  const [label, setLabel] = useState(
    activeInfo.mode === 'custom' ? activeInfo.label || '' : ''
  );
  const [configFields, setConfigFields] = useState<CustomFirebaseConfig>(
    activeInfo.mode === 'custom'
      ? activeInfo.config
      : {
          apiKey: '',
          authDomain: '',
          projectId: '',
          storageBucket: '',
          messagingSenderId: '',
          appId: '',
          firestoreDatabaseId: '',
        }
  );
  const [copyCoreSettings, setCopyCoreSettings] = useState(true);

  const [isTesting, setIsTesting] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [probeStatus, setProbeStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const handleSnippetChange = (value: string) => {
    setRawSnippet(value);
    setProbeStatus(null);
    const parsed = parseFirebaseConfigInput(value);
    if (parsed) {
      setConfigFields({
        apiKey: parsed.apiKey,
        authDomain: parsed.authDomain,
        projectId: parsed.projectId,
        storageBucket: parsed.storageBucket || '',
        messagingSenderId: parsed.messagingSenderId || '',
        appId: parsed.appId,
        measurementId: parsed.measurementId || '',
        firestoreDatabaseId: parsed.firestoreDatabaseId || '',
      });
      if (!label.trim()) {
        setLabel(parsed.projectId);
      }
      toast.success(`"${parsed.projectId}" কনফিগ অটো-ডিটেক্ট হয়েছে!`);
    }
  };

  const handleParseClick = () => {
    const parsed = parseFirebaseConfigInput(rawSnippet);
    if (!parsed) {
      toast.error(
        'সঠিক Firebase Config পাওয়া যায়নি। Firebase Console থেকে পাওয়া const firebaseConfig = { ... } অংশটি হুবহু পেস্ট করুন।'
      );
      setShowManualFields(true);
      return;
    }
    setConfigFields({
      apiKey: parsed.apiKey,
      authDomain: parsed.authDomain,
      projectId: parsed.projectId,
      storageBucket: parsed.storageBucket || '',
      messagingSenderId: parsed.messagingSenderId || '',
      appId: parsed.appId,
      measurementId: parsed.measurementId || '',
      firestoreDatabaseId: parsed.firestoreDatabaseId || '',
    });
    toast.success(`"${parsed.projectId}" কনফিগ সফলভাবে লোড হয়েছে!`);
  };

  const handleTestConnection = async () => {
    if (!isValidFirebaseConfig(configFields)) {
      toast.error('প্রথমে উপরের বক্সে Firebase Config পেস্ট করুন অথবা নিচের ফিল্ডগুলো পূরণ করুন।');
      setShowManualFields(true);
      return;
    }

    setIsTesting(true);
    setProbeStatus(null);
    const toastId = toast.loading('নতুন Firebase ডাটাবেজ যাচাই করা হচ্ছে...');
    try {
      const res = await testCustomFirebaseConnection(configFields);
      if (res.ok) {
        const msg = 'কানেকশন সফল! এই ডাটাবেজে Read ও Write দুই-ই কাজ করছে।';
        setProbeStatus({ ok: true, message: msg });
        toast.success(msg, { id: toastId });
      } else {
        const msg = res.error || 'সংযোগ পরীক্ষা ব্যর্থ হয়েছে।';
        setProbeStatus({ ok: false, message: msg });
        toast.error(msg, { id: toastId, duration: 5000 });
      }
    } catch (err: any) {
      const msg = err?.message || 'কানেকশন পরীক্ষা করা যায়নি।';
      setProbeStatus({ ok: false, message: msg });
      toast.error(msg, { id: toastId });
    } finally {
      setIsTesting(false);
    }
  };

  const handleOneClickSwitch = async () => {
    if (!isValidFirebaseConfig(configFields)) {
      toast.error('সঠিক Firebase Config দিন (apiKey, authDomain, projectId, appId আবশ্যক)।');
      setShowManualFields(true);
      return;
    }

    setIsSwitching(true);
    setProbeStatus(null);
    const toastId = toast.loading(
      copyCoreSettings
        ? 'নতুন ডাটাবেজ সংযুক্ত করে সেটিংস ও গেমস কপি করা হচ্ছে...'
        : 'নতুন ডাটাবেজ সংযুক্ত করা হচ্ছে...'
    );

    try {
      const result = await switchDomainDatabase({
        config: configFields,
        label: label.trim() || configFields.projectId,
        copyCoreSettings,
      });

      if (!result.ok) {
        setProbeStatus({ ok: false, message: result.message });
        toast.error(result.message, { id: toastId, duration: 6000 });
        setIsSwitching(false);
        return;
      }

      const copyNote =
        copyCoreSettings && result.copiedCount > 0
          ? ` (${result.copiedCount}টি সেটিংস কপি হয়েছে)`
          : '';
      toast.success(`${result.message}${copyNote} সাইট রিলোড হচ্ছে...`, {
        id: toastId,
        duration: 3000,
      });

      setTimeout(() => {
        window.location.reload();
      }, 900);
    } catch (err: any) {
      toast.error(err?.message || 'ডাটাবেজ পরিবর্তন করতে সমস্যা হয়েছে।', {
        id: toastId,
      });
      setIsSwitching(false);
    }
  };

  const handleResetToDefault = async () => {
    setIsResetting(true);
    const toastId = toast.loading('মূল ডিফল্ট ডাটাবেজে ফেরত যাওয়া হচ্ছে...');
    try {
      await resetDomainDatabase();
      toast.success('ডিফল্ট ডাটাবেজ সক্রিয় হয়েছে! সাইট রিলোড হচ্ছে...', { id: toastId });
      setTimeout(() => {
        window.location.reload();
      }, 800);
    } catch (err: any) {
      toast.error(err?.message || 'রিসেট করতে সমস্যা হয়েছে।', { id: toastId });
      setIsResetting(false);
    }
  };

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(getRecommendedFirestoreRules());
      setCopiedRules(true);
      toast.success('Firestore Rules কপি হয়েছে! Firebase Console -> Rules এ পেস্ট করুন।');
      setTimeout(() => setCopiedRules(false), 2500);
    } catch {
      toast.error('কপি করা যায়নি, অনুগ্রহ করে ম্যানুয়ালি কপি করুন।');
    }
  };

  const handleCopyCurrentConfig = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeInfo.config, null, 2));
      setCopiedConfig(true);
      toast.success('বর্তমান ডাটাবেজ কনফিগ JSON কপি হয়েছে!');
      setTimeout(() => setCopiedConfig(false), 2500);
    } catch {
      toast.error('কপি করা যায়নি।');
    }
  };

  return (
    <div className="bg-[#14161f] border border-cyan-500/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-lg shadow-cyan-950/20">
      {/* Header & Active Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
                <Database size={17} />
              </div>
              ডাটাবেজ পরিবর্তন করুন (১-ক্লিক Firebase সুইচার)
            </h3>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                activeInfo.mode === 'custom'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
              }`}
            >
              {activeInfo.mode === 'custom' ? 'কাস্টম ডাটাবেজ সক্রিয়' : 'ডিফল্ট ডাটাবেজ সক্রিয়'}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            সি-প্যানেল বা কোড এডিট ছাড়াই এখান থেকে আপনার বা ক্লায়েন্টের নিজস্ব Gmail Firebase এক ক্লিকে সংযুক্ত করুন। এই ডোমেইনের সকল ইউজার সরাসরি নতুন ডাটাবেজে চলে যাবে।
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 transition cursor-pointer shrink-0 shadow-md shadow-cyan-500/20"
        >
          <Zap size={14} />
          <span>{isExpanded ? 'প্যানেল বন্ধ করুন' : 'ডাটাবেজ পরিবর্তন করুন'}</span>
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Active Database Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#0b0d13] border border-white/10 rounded-xl p-3.5 text-xs">
        <div className="space-y-0.5">
          <div className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1">
            <Globe size={11} className="text-cyan-400" />
            বর্তমান ডোমেইন
          </div>
          <div className="font-mono font-bold text-white truncate">{activeInfo.domain}</div>
        </div>
        <div className="space-y-0.5">
          <div className="text-[10px] uppercase tracking-wider text-gray-400">
            সংযুক্ত Firebase প্রজেক্ট
          </div>
          <div className="font-mono font-bold text-emerald-300 truncate">
            {activeInfo.projectId}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-gray-400">
              ডাটাবেজ আইডি / লেবেল
            </div>
            <div className="font-mono text-gray-200 truncate">{activeInfo.label}</div>
          </div>
          <button
            type="button"
            onClick={handleCopyCurrentConfig}
            title="বর্তমান কনফিগ কপি করুন"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 transition shrink-0 cursor-pointer"
          >
            {copiedConfig ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      {/* Quick 1-click reset bar when custom database is active */}
      {activeInfo.mode === 'custom' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-950/25 border border-emerald-500/25 rounded-xl p-3.5 text-xs">
          <div className="flex items-center gap-2 text-emerald-200">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span>
              এই ডোমেইনটি বর্তমানে কাস্টম ডাটাবেজ <strong className="font-mono text-white">{activeInfo.projectId}</strong> এর সাথে যুক্ত আছে।
            </span>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>মূল ডিফল্ট ডাটাবেজে ফিরুন</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isResetting}
                onClick={handleResetToDefault}
                className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold transition cursor-pointer disabled:opacity-50"
              >
                {isResetting ? 'ফিরে যাওয়া হচ্ছে...' : 'হ্যাঁ, রিসেট করুন'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 font-semibold transition cursor-pointer"
              >
                বাতিল
              </button>
            </div>
          )}
        </div>
      )}

      {/* Expandable 1-Click Switcher Form */}
      {isExpanded && (
        <div className="pt-2 space-y-4 border-t border-white/10">
          {/* Smart Paste Area */}
          <div className="bg-[#0b0d13] border border-cyan-500/25 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Sparkles size={14} />
                ধাপ ১: নতুন Firebase Config কোড এখানে পেস্ট করুন
              </label>
              <button
                type="button"
                onClick={() => setShowGuide((prev) => !prev)}
                className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2 text-left cursor-pointer"
              >
                {showGuide ? 'গাইড লুকান' : 'কিভাবে নতুন Firebase খুলবেন ও Rules সেট করবেন?'}
              </button>
            </div>

            <textarea
              rows={5}
              value={rawSnippet}
              onChange={(e) => handleSnippetChange(e.target.value)}
              placeholder={`Firebase Console থেকে পাওয়া কোডটি হুবহু এখানে পেস্ট করুন, যেমন:\nconst firebaseConfig = {\n  apiKey: "AIzaSy...",\n  authDomain: "your-site.firebaseapp.com",\n  projectId: "your-site",\n  storageBucket: "your-site.firebasestorage.app",\n  messagingSenderId: "123456789",\n  appId: "1:123456789:web:abcdef"\n};`}
              className="w-full rounded-xl border border-white/10 bg-[#121520] p-3 text-xs font-mono text-gray-100 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleParseClick}
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition cursor-pointer"
              >
                কনফিগ অটো-ফিল করুন
              </button>
              <button
                type="button"
                onClick={() => setShowManualFields((prev) => !prev)}
                className="text-xs text-gray-300 hover:text-white underline cursor-pointer"
              >
                {showManualFields ? 'ম্যানুয়াল ফিল্ড লুকান' : 'ম্যানুয়ালি ফিল্ড দেখুন / এডিট করুন'}
              </button>
            </div>
          </div>

          {/* Step-by-step Setup Guide + Copyable Firestore Rules */}
          {showGuide && (
            <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-4 space-y-3 text-xs">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <ShieldCheck size={15} />
                নতুন ডোমেইনে আলাদা Firebase ডাটাবেজ যুক্ত করার নিয়ম (২ মিনিট):
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-gray-200 leading-relaxed">
                <li>
                  নতুন জিমেইল দিয়ে{' '}
                  <a
                    href="https://console.firebase.google.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-300 underline font-semibold"
                  >
                    console.firebase.google.com
                  </a>{' '}
                  এ গিয়ে <strong>Create a project</strong> করুন।
                </li>
                <li>
                  প্রজেক্টের ভেতর <strong>Add app &rarr; Web (&lt;/&gt;)</strong> ক্লিক করে একটি নাম দিন এবং যে <code className="bg-black/40 px-1.5 py-0.5 rounded text-cyan-300">firebaseConfig = &#123; ... &#125;</code> কোডটি পাবেন সেটি কপি করুন।
                </li>
                <li>
                  বাম পাশের মেনু থেকে <strong>Build &rarr; Firestore Database &rarr; Create database</strong> ক্লিক করে যেকোনো লোকেশনে ডাটাবেজ চালু করুন।
                </li>
                <li>
                  এবার Firestore Database-এর <strong>Rules</strong> ট্যাবে গিয়ে নিচের বাটন থেকে Rules কপি করে পেস্ট করুন এবং <strong>Publish</strong> বাটনে ক্লিক করুন।
                </li>
                <li>
                  সবশেষে উপরের বক্সে আপনার <code className="bg-black/40 px-1.5 py-0.5 rounded text-cyan-300">firebaseConfig</code> পেস্ট করে নিচের <strong>"১ ক্লিকে ডাটাবেজ পরিবর্তন ও সেভ করুন"</strong> বাটনে চাপ দিন!
                </li>
              </ol>

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyRules}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedRules ? <Check size={14} /> : <Copy size={14} />}
                  <span>
                    {copiedRules ? 'Firestore Rules কপি হয়েছে!' : 'Firestore Rules কপি করুন'}
                  </span>
                </button>
                <span className="text-[11px] text-amber-200/80">
                  * Rules পাবলিশ না করলে নতুন ডাটাবেজে ডেটা সেভ হবে না।
                </span>
              </div>
            </div>
          )}

          {/* Optional / Editable Individual Fields */}
          {(showManualFields || isValidFirebaseConfig(configFields)) && (
            <div className="bg-[#0b0d13] border border-white/10 rounded-xl p-4 space-y-3">
              <div className="text-xs font-bold text-gray-200">
                ডাটাবেজ কনফিগারেশন বিস্তারিত
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    প্রজেক্ট লেবেল / নাম (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="যেমন: ক্লায়েন্ট সাইট ২"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Project ID <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={configFields.projectId}
                    onChange={(e) => {
                      setProbeStatus(null);
                      setConfigFields({ ...configFields, projectId: e.target.value });
                    }}
                    placeholder="my-firebase-project"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    API Key <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={configFields.apiKey}
                    onChange={(e) => {
                      setProbeStatus(null);
                      setConfigFields({ ...configFields, apiKey: e.target.value });
                    }}
                    placeholder="AIzaSy..."
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Auth Domain <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={configFields.authDomain}
                    onChange={(e) => {
                      setProbeStatus(null);
                      setConfigFields({ ...configFields, authDomain: e.target.value });
                    }}
                    placeholder="my-project.firebaseapp.com"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    App ID <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={configFields.appId}
                    onChange={(e) => {
                      setProbeStatus(null);
                      setConfigFields({ ...configFields, appId: e.target.value });
                    }}
                    placeholder="1:123456:web:abcdef"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Firestore Database ID (সাধারণত খালি রাখুন)
                  </label>
                  <input
                    type="text"
                    value={configFields.firestoreDatabaseId || ''}
                    onChange={(e) => {
                      setProbeStatus(null);
                      setConfigFields({ ...configFields, firestoreDatabaseId: e.target.value });
                    }}
                    placeholder="(default)"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Storage Bucket (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={configFields.storageBucket || ''}
                    onChange={(e) =>
                      setConfigFields({ ...configFields, storageBucket: e.target.value })
                    }
                    placeholder="my-project.firebasestorage.app"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Messaging Sender ID (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={configFields.messagingSenderId || ''}
                    onChange={(e) =>
                      setConfigFields({ ...configFields, messagingSenderId: e.target.value })
                    }
                    placeholder="1234567890"
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#141724] font-mono text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Copy Settings Option */}
          <label className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-3.5 cursor-pointer hover:bg-white/[0.07] transition">
            <input
              type="checkbox"
              checked={copyCoreSettings}
              onChange={(e) => setCopyCoreSettings(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 text-cyan-500 focus:ring-cyan-500"
            />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-white">
                বর্তমান সাইটের গেমস, ব্যানার, পেমেন্ট সেটিংস, টিউটোরিয়াল ও রেফারেল কোড নতুন ডাটাবেজে কপি করুন (রেকমেন্ডেড)
              </div>
              <div className="text-[11px] text-gray-400">
                প্লেয়ারদের ডিপোজিট, উইথড্র বা রেজিস্ট্রেশন ডেটা কপি হবে না — তাই দুই সাইটের লেনদেন ও ইউজার ডেটা সম্পূর্ণ আলাদা থাকবে।
              </div>
            </div>
          </label>

          {/* Probe Status Message */}
          {probeStatus && (
            <div
              className={`rounded-xl p-3.5 text-xs flex items-start gap-2.5 border ${
                probeStatus.ok
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-950/30 border-rose-500/30 text-rose-200'
              }`}
            >
              {probeStatus.ok ? (
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle size={16} className="text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="leading-relaxed">{probeStatus.message}</div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCopyRules}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedRules ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copiedRules ? 'Rules কপি হয়েছে' : 'Firestore Rules কপি করুন'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 ml-auto">
              <button
                type="button"
                disabled={isTesting || isSwitching}
                onClick={handleTestConnection}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#1e2333] hover:bg-[#2a3147] text-white border border-white/15 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={14} className={isTesting ? 'animate-spin' : ''} />
                <span>{isTesting ? 'টেস্ট হচ্ছে...' : 'কানেকশন টেস্ট করুন'}</span>
              </button>

              <button
                type="button"
                disabled={isSwitching || isTesting}
                onClick={handleOneClickSwitch}
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-black flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition cursor-pointer disabled:opacity-50"
              >
                <Zap size={15} />
                <span>
                  {isSwitching ? 'পরিবর্তন হচ্ছে...' : '১ ক্লিকে ডাটাবেজ পরিবর্তন ও সেভ করুন'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
