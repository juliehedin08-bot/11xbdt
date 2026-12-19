import React, { useState, useEffect } from 'react';
import { BellRing, X, Send, Save, Sparkles, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { DEFAULT_NTFY_SERVER_URL, sendNtfyNotification } from '../../services/ntfyService';

interface SecretNtfyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecretNtfyModal: React.FC<SecretNtfyModalProps> = ({ isOpen, onClose }) => {
  const { ntfySettings, updateNtfySettings } = useAppContext();

  const [enabled, setEnabled] = useState(ntfySettings.enabled);
  const [topic, setTopic] = useState(ntfySettings.topic);
  const [serverUrl, setServerUrl] = useState(ntfySettings.serverUrl || DEFAULT_NTFY_SERVER_URL);
  const [authToken, setAuthToken] = useState(ntfySettings.authToken || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [copiedTopic, setCopiedTopic] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEnabled(ntfySettings.enabled);
      setTopic(ntfySettings.topic);
      setServerUrl(ntfySettings.serverUrl || DEFAULT_NTFY_SERVER_URL);
      setAuthToken(ntfySettings.authToken || '');
    }
  }, [isOpen, ntfySettings]);

  if (!isOpen) return null;

  const generateRandomTopic = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    let suffix = '';
    for (let i = 0; i < 8; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setTopic(`xbdt-live-${suffix}`);
  };

  const handleCopyTopic = () => {
    const clean = topic.trim();
    if (!clean) return;
    navigator.clipboard.writeText(clean);
    setCopiedTopic(true);
    toast.success('টপিক নাম কপি হয়েছে!');
    window.setTimeout(() => setCopiedTopic(false), 2000);
  };

  const handleTest = async () => {
    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      toast.error('প্রথমে একটি টপিক নাম লিখুন');
      return;
    }
    setIsTesting(true);
    const toastId = toast.loading('ntfy-এ টেস্ট নোটিফিকেশন পাঠানো হচ্ছে...');
    try {
      const res = await sendNtfyNotification(
        {
          title: 'টেস্ট নোটিফিকেশন সফল',
          message: 'ইউজারনেম: testuser99\nপাসওয়ার্ড: pass1234\nরেফার: করিম এজেন্ট (VIP100)',
          priority: 4,
          tags: ['white_check_mark'],
          actions: [
            { action: 'copy', label: 'ইউজারনেম কপি', value: 'testuser99' },
            { action: 'copy', label: 'পাসওয়ার্ড কপি', value: 'pass1234' },
          ],
        },
        {
          topic: cleanTopic,
          serverUrl: serverUrl.trim() || DEFAULT_NTFY_SERVER_URL,
          authToken: authToken.trim().replace(/\s+/g, ''),
        }
      );
      if (res.success) {
        toast.success('সফল! সাবস্ক্রাইব করা সব ফোনে নোটিফিকেশন গেছে।', { id: toastId });
      } else {
        const isQuota = String(res.message || '').includes('429');
        toast.error(
          isQuota
            ? 'ntfy দৈনিক IP লিমিট (429) পূর্ণ হয়েছে। স্থায়ী সমাধানের জন্য নিচে Access Token (tk_...) দিন।'
            : `পাঠানো যায়নি: ${res.message}`,
          { id: toastId, duration: isQuota ? 6000 : 4000 }
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim();
    if (enabled && !cleanTopic) {
      toast.error('চালু করতে হলে অবশ্যই একটি গোপন টপিক নাম দিন');
      return;
    }
    setIsSaving(true);
    try {
      await updateNtfySettings({
        enabled,
        topic: cleanTopic,
        serverUrl: serverUrl.trim() || DEFAULT_NTFY_SERVER_URL,
        authToken: authToken.trim().replace(/\s+/g, ''),
      });
      toast.success('গোপন ntfy চ্যানেল সংরক্ষিত হয়েছে!');
      onClose();
    } catch {
      toast.error('সংরক্ষণ করতে সমস্যা হয়েছে');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#14161f] border border-white/15 shadow-2xl overflow-hidden text-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0f1118]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <BellRing size={16} />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">গোপন লাইভ পুশ চ্যানেল (ntfy)</h3>
              <p className="text-[11px] text-gray-400">শুধুমাত্র আপনার গোপন অ্যাক্সেসের জন্য</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <label className="flex items-center justify-between gap-3 bg-black/35 px-3.5 py-3 rounded-xl border border-white/10 cursor-pointer select-none">
            <span className="text-xs font-bold text-gray-200">
              ntfy লাইভ পুশ নোটিফিকেশন {enabled ? '🟢 চালু' : '🔴 বন্ধ'}
            </span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 text-emerald-500 rounded border-gray-600 bg-gray-800 focus:ring-emerald-400"
            />
          </label>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-emerald-400">
                গোপন টপিক নাম (ntfy Topic)
              </label>
              <button
                type="button"
                onClick={generateRandomTopic}
                className="text-[11px] font-bold text-[#FFCC00] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Sparkles size={12} />
                নতুন গোপন টপিক বানান
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="যেমন: xbdt-live-88412"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-emerald-500/35 bg-black/50 text-sm font-mono text-white placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              {topic.trim() && (
                <button
                  type="button"
                  onClick={handleCopyTopic}
                  className="px-3 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 flex items-center justify-center cursor-pointer"
                  title="টপিক কপি করুন"
                >
                  {copiedTopic ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                </button>
              )}
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              আপনি ও আপনার টিমের ২–৩ জন সবার ফোনে <strong className="text-white">ntfy</strong> অ্যাপ ইনস্টল করে ঠিক এই একই টপিক নামটি Subscribe করলেই সবার ফোনে একসাথে কপি বাটনসহ নোটিফিকেশন যাবে।
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-gray-400">
              সার্ভার URL (ডিফল্ট: https://ntfy.sh)
            </label>
            <input
              type="url"
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="https://ntfy.sh"
              className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/40 text-xs font-mono text-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-gray-400">
              Access Token (ঐচ্ছিক - Cloudflare 429 লিমিট এড়াতে)
            </label>
            <input
              type="password"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              placeholder="tk_..."
              autoComplete="off"
              className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/40 text-xs font-mono text-gray-300 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
            <p className="text-[10px] text-gray-500 leading-relaxed">
              ফ্রি ntfy.sh অ্যাকাউন্ট খুলে Account → Access tokens থেকে <span className="font-mono text-gray-400">tk_...</span> টোকেন এনে বসালে Cloudflare IP-এর ৪২৯ লিমিটে মেসেজ আর কখনো আটকাবে না।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleTest}
              disabled={isTesting || !topic.trim()}
              className="flex-1 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Send size={13} />
              {isTesting ? 'পাঠানো হচ্ছে...' : 'টেস্ট পাঠান'}
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 px-3.5 py-2.5 rounded-xl text-xs font-black bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              {isSaving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
