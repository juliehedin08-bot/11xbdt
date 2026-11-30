import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { 
  Upload, 
  Image as ImageIcon, 
  RotateCcw, 
  Save, 
  Settings, 
  PhoneCall, 
  Globe, 
  Wallet, 
  FileText,
  Send,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Film,
  Building2,
  CreditCard
} from 'lucide-react';
import { sendTelegramMessage } from '../../services/telegramService';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { GatewayLogo } from '../../components/payment/GatewayLogos';
import { GoogleSheetsSyncWidget } from '../../components/google/GoogleSheetsSyncWidget';
import { DatabaseSwitcherCard } from '../../components/admin/DatabaseSwitcherCard';
import defaultDepositBanner from '../../assets/images/casino_deposit_bg_1789667599162.jpg.jpg';
import defaultWithdrawBanner from '../../assets/images/withdraw_banner_1789668490734.jpg.jpeg';
import { DEFAULT_HOME_BANNERS } from '../../data/defaultHomeBanners';

const compressImage = (
  file: File, 
  maxWidth = 1280, 
  maxHeight = 720, 
  quality = 0.78
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        
        // Preserve PNG for logos if small, otherwise compress to JPEG to ensure < 300KB
        const isPng = file.type === 'image/png';
        const compressedBase64 = isPng && file.size < 400 * 1024 
          ? canvas.toDataURL('image/png') 
          : canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };
      img.onerror = () => reject(new Error('ইমেজ লোড করতে সমস্যা হয়েছে'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে'));
    reader.readAsDataURL(file);
  });
};

export default function AdminSettings() {
  const { paymentSettings, updatePaymentSettings } = useAppContext();
  
  const [formData, setFormData] = useState(paymentSettings);
  const [activeGateway, setActiveGateway] = useState<'bkash' | 'nagad' | 'rocket' | 'bank' | 'upay'>('bkash');
  const [isSaving, setIsSaving] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const depositFileInputRef = useRef<HTMLInputElement>(null);
  const withdrawFileInputRef = useRef<HTMLInputElement>(null);
  const homeBannerInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const normalizedHomeBanners = Array.from({ length: 5 }, (_, idx) => paymentSettings.homeBanners?.[idx] || '');
    setFormData({
      ...paymentSettings,
      homeBanners: normalizedHomeBanners,
      bkashNumber: paymentSettings.bkashNumber || paymentSettings.paymentNumber || '',
      bkashType: paymentSettings.bkashType || paymentSettings.accountType || 'Personal',
      nagadNumber: paymentSettings.nagadNumber || '',
      nagadType: paymentSettings.nagadType || 'Personal',
      rocketNumber: paymentSettings.rocketNumber || '',
      rocketType: paymentSettings.rocketType || 'Agent',
      upayNumber: paymentSettings.upayNumber || '',
      upayType: paymentSettings.upayType || 'Personal',
      bankNumber: paymentSettings.bankNumber || '',
      bankType: paymentSettings.bankType || 'Current Account',
      bankName: paymentSettings.bankName || '',
      bankBranch: paymentSettings.bankBranch || '',
      bankAccountName: paymentSettings.bankAccountName || '',
    });
  }, [paymentSettings]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error('ছবির সাইজ ১৫MB এর কম হতে হবে');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading('ছবি অপ্টিমাইজ করা হচ্ছে...');
    try {
      const compressedBase64 = await compressImage(file, 1280, 720, 0.78);
      setFormData(prev => ({
        ...prev,
        registrationBannerUrl: compressedBase64
      }));
      toast.success('ছবি সফলভাবে প্রসেস হয়েছে! নিচে "সেটিংস সংরক্ষণ করুন" বাটনে চাপুন।', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('ছবি প্রসেস করতে সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetBanner = () => {
    setFormData(prev => ({
      ...prev,
      registrationBannerUrl: ''
    }));
    toast('ডিফল্ট রেজিস্ট্রেশন ব্যানারে রিসেট করা হয়েছে');
  };

  const handleDepositImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error('ছবির সাইজ ১৫MB এর কম হতে হবে');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading('ডিপোজিট ব্যানার প্রসেস করা হচ্ছে...');
    try {
      const compressedBase64 = await compressImage(file, 1280, 720, 0.78);
      setFormData(prev => ({
        ...prev,
        depositBannerUrl: compressedBase64
      }));
      toast.success('ডিপোজিট ব্যানার যুক্ত হয়েছে! নিচে "সেটিংস সংরক্ষণ করুন" বাটনে চাপুন।', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('ছবি প্রসেস করতে সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetDepositBanner = () => {
    setFormData(prev => ({
      ...prev,
      depositBannerUrl: ''
    }));
    toast('ডিফল্ট ডিপোজিট ব্যানারে রিসেট করা হয়েছে');
  };

  const handleWithdrawImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error('ছবির সাইজ ১৫MB এর কম হতে হবে');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading('উইথড্র ব্যানার প্রসেস করা হচ্ছে...');
    try {
      const compressedBase64 = await compressImage(file, 1280, 720, 0.78);
      setFormData(prev => ({
        ...prev,
        withdrawBannerUrl: compressedBase64
      }));
      toast.success('উইথড্র ব্যানার যুক্ত হয়েছে! নিচে "সেটিংস সংরক্ষণ করুন" বাটনে চাপুন।', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('ছবি প্রসেস করতে সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetWithdrawBanner = () => {
    setFormData(prev => ({
      ...prev,
      withdrawBannerUrl: ''
    }));
    toast('ডিফল্ট উইথড্র ব্যানারে রিসেট করা হয়েছে');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('লোগোর সাইজ ১০MB এর কম হতে হবে');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading('লোগো অপ্টিমাইজ করা হচ্ছে...');
    try {
      const compressedBase64 = await compressImage(file, 640, 240, 0.85);
      setFormData(prev => ({
        ...prev,
        logoUrl: compressedBase64,
        logoVersion: 'v2_11xbdt'
      }));
      toast.success('নতুন লোগো যুক্ত হয়েছে! নিচে "সকল সেটিংস সেভ করুন" বাটনে চাপুন।', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('লোগো ফাইল পড়তে সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetLogo = () => {
    setFormData(prev => ({
      ...prev,
      logoUrl: '',
      logoVersion: 'v2_11xbdt'
    }));
    toast('ডিফল্ট 11XBDT লোগোতে রিসেট করা হয়েছে');
  };

  const handleHomeBannerUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error('ছবির সাইজ ১৫MB এর কম হতে হবে');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading(`হোম ব্যানার ${index + 1} অপ্টিমাইজ করা হচ্ছে...`);
    try {
      const compressedBase64 = await compressImage(file, 960, 380, 0.72);
      setFormData(prev => {
        const nextBanners = Array.from({ length: 5 }, (_, i) => prev.homeBanners?.[i] || '');
        nextBanners[index] = compressedBase64;
        return {
          ...prev,
          homeBanners: nextBanners
        };
      });
      toast.success(`ব্যানার ${index + 1} যুক্ত হয়েছে! নিচে "সকল সেটিংস সেভ করুন" বাটনে চাপুন।`, { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('ছবি প্রসেস করতে সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsCompressing(false);
    }
  };

  const handleHomeBannerUrlChange = (index: number, url: string) => {
    setFormData(prev => {
      const nextBanners = Array.from({ length: 5 }, (_, i) => prev.homeBanners?.[i] || '');
      nextBanners[index] = url;
      return {
        ...prev,
        homeBanners: nextBanners
      };
    });
  };

  const handleResetHomeBanner = (index: number) => {
    handleHomeBannerUrlChange(index, '');
    toast(`ব্যানার ${index + 1} ডিফল্ট ছবিতে রিসেট করা হয়েছে`);
  };

  const [isTestingTelegram, setIsTestingTelegram] = useState(false);

  const handleTestTelegram = async () => {
    if (!formData.telegramBotToken || !formData.telegramChatId) {
      toast.error('দয়া করে প্রথমে টেলিগ্রাম বট টোকেন এবং চ্যাট আইডি প্রদান করুন');
      return;
    }
    setIsTestingTelegram(true);
    const toastId = toast.loading('টেলিগ্রামে টেস্ট বার্তা পাঠানো হচ্ছে...');
    try {
      const res = await sendTelegramMessage(
        `✅ <b>MASTERBDT টেলিগ্রাম নোটিফিকেশন সফলভাবে সক্রিয় হয়েছে!</b>

🎉 আপনার সাইটের সকল নতুন ডিপোজিট, উইথড্র এবং রেজিস্ট্রেশন সংক্রান্ত নোটিফিকেশন এখন রিয়েল-টাইমে এখানে চলে আসবে।

⏰ সময়: ${new Date().toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })}
🌐 সিস্টেম: MASTERBDT পেমেন্ট হাব`,
        {
          botToken: formData.telegramBotToken,
          chatId: formData.telegramChatId
        }
      );
      if (res.success) {
        toast.success('অভিনন্দন! আপনার টেলিগ্রামে টেস্ট নোটিফিকেশন পৌঁছেছে।', { id: toastId });
      } else {
        toast.error(`মেসেজ পাঠানো যায়নি: ${res.message}`, { id: toastId });
      }
    } catch (e: any) {
      toast.error(`এরর: ${e?.message || 'সমস্যা হয়েছে'}`, { id: toastId });
    } finally {
      setIsTestingTelegram(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      await updatePaymentSettings({
        ...formData,
        paymentNumber: formData.bkashNumber || formData.paymentNumber || '',
        accountType: formData.bkashType || formData.accountType || 'Personal',
        bkashNumber: formData.bkashNumber || '',
        bkashType: formData.bkashType || 'Personal',
        nagadNumber: formData.nagadNumber || '',
        nagadType: formData.nagadType || 'Personal',
        rocketNumber: formData.rocketNumber || '',
        rocketType: formData.rocketType || 'Agent',
        upayNumber: formData.upayNumber || '',
        upayType: formData.upayType || 'Personal',
        bankNumber: formData.bankNumber || '',
        bankType: formData.bankType || 'Current Account',
        bankName: formData.bankName || '',
        bankBranch: formData.bankBranch || '',
        bankAccountName: formData.bankAccountName || '',
        minimumDeposit: Number(formData.minimumDeposit) || 300,
        maximumDeposit: Number(formData.maximumDeposit) || 25000,
        whatsappNumber: formData.whatsappNumber || '',
        supportWhatsappNumber: formData.supportWhatsappNumber || '',
        registrationBannerUrl: formData.registrationBannerUrl || '',
        depositBannerUrl: formData.depositBannerUrl || '',
        depositPageTitle: formData.depositPageTitle || '',
        depositNoticeText: formData.depositNoticeText || '',
        withdrawBannerUrl: formData.withdrawBannerUrl || '',
        withdrawPageTitle: formData.withdrawPageTitle || '',
        withdrawInstructions: formData.withdrawInstructions || '',
        newsTickerText: formData.newsTickerText || '',
        homeBanners: Array.from({ length: 5 }, (_, idx) => formData.homeBanners?.[idx] || ''),
        logoUrl: formData.logoUrl || '',
        logoVersion: formData.logoVersion || 'v2_11xbdt',
        telegramBotToken: formData.telegramBotToken || '',
        telegramChatId: formData.telegramChatId || '',
        telegramNotificationsEnabled: formData.telegramNotificationsEnabled !== false,
        googleSheetId: paymentSettings.googleSheetId || formData.googleSheetId || '',
        googleSheetTitle: paymentSettings.googleSheetTitle || formData.googleSheetTitle || '',
        googleSheetUrl: paymentSettings.googleSheetUrl || formData.googleSheetUrl || '',
        googleSheetAutoSync: paymentSettings.googleSheetAutoSync ?? formData.googleSheetAutoSync ?? false,
        googleSheetLastSyncedAt: paymentSettings.googleSheetLastSyncedAt || formData.googleSheetLastSyncedAt || '',
        googleConnectedEmail: paymentSettings.googleConnectedEmail || formData.googleConnectedEmail || '',
        googleAppsScriptUrl: paymentSettings.googleAppsScriptUrl || formData.googleAppsScriptUrl || '',
        googleAppsScriptEnabled: paymentSettings.googleAppsScriptEnabled ?? formData.googleAppsScriptEnabled ?? false,
      });
      toast.success('সকল গেটওয়ের নম্বর ও ডিপোজিট সেটিংস সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (e) {
      console.error(e);
      toast.error('সেটিংস সংরক্ষণ করতে সমস্যা হয়েছে');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Top Header Card */}
      <div className="bg-[#14161f] border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFCC00]/10 text-[#FFCC00] flex items-center justify-center">
              <Settings size={18} />
            </div>
            সিস্টেম ও পেমেন্ট সেটিংস
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            অ্যাডমিন WhatsApp নম্বর, ডিপোজিট পেমেন্ট নম্বর, ব্যানার ইমেজ ও নির্দেশিকা রিয়েল-টাইমে পরিচালনা করুন।
          </p>
        </div>
        <Link
          to="/admin/tutorials"
          className="bg-[#1e2333] hover:bg-[#282f45] border border-white/10 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 self-start sm:self-auto transition shadow-sm"
        >
          <Film size={16} className="text-[#FFCC00]" />
          <span>ভিডিও গাইড ম্যানেজ করুন &rarr;</span>
        </Link>
      </div>

      {/* 1-Click Database Switcher Card (Change Firebase DB without cPanel) */}
      <DatabaseSwitcherCard />

      {/* Google Sheets Live Auto-Sync Card (Independent from main settings form) */}
      <GoogleSheetsSyncWidget variant="full" />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Notifications & Integration Card */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-5">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/5 pb-3">
            <PhoneCall size={16} className="text-emerald-400" />
            ১. নোটিফিকেশন ও এক্সটার্নাল লিংক
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Support WhatsApp */}
            <div className="bg-blue-500/5 border border-blue-500/25 rounded-xl p-4 md:col-span-2 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                <label className="block text-xs font-bold text-blue-400 flex items-center gap-1.5">
                  <PhoneCall size={14} />
                  গ্রাহক সহায়তা WhatsApp নম্বর (Customer Support Helpline)
                </label>
                {formData.supportWhatsappNumber && (
                  <a 
                    href={`https://wa.me/${formData.supportWhatsappNumber.replace(/\D/g, '').startsWith('01') ? '88' + formData.supportWhatsappNumber.replace(/\D/g, '') : formData.supportWhatsappNumber.replace(/\D/g, '')}`}
                    target="_blank" 
                    rel="noreferrer"
                    className="text-[11px] text-blue-300 hover:text-white flex items-center gap-1 font-semibold hover:underline w-fit bg-blue-500/20 px-2 py-0.5 rounded border border-blue-500/30"
                  >
                    <ExternalLink size={12} /> টেস্ট সাপোর্ট চ্যাট খুলুন
                  </a>
                )}
              </div>
              <p className="text-[11px] text-gray-300 mb-2">
                ওয়েবসাইটের ফুটার, নিচের নেভিগেশন বার, প্রোফাইল ও সাপোর্ট বাটনে ক্লিক করলে গ্রাহক সরাসরি এই WhatsApp নম্বরে হেল্পলাইনে চ্যাট করতে পারবে।
              </p>
              <input
                type="text"
                placeholder="যেমন: 017XXXXXXXX বা 88017XXXXXXXX"
                value={formData.supportWhatsappNumber || ''}
                onChange={(e) => setFormData({ ...formData, supportWhatsappNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-500/40 bg-black/50 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all placeholder:text-gray-600"
              />
            </div>

            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4">
              <label className="block text-xs font-bold text-emerald-400 mb-1">
                অ্যাডমিন WhatsApp নম্বর (নোটিফিকেশন প্রাপ্তির জন্য)
              </label>
              <p className="text-[11px] text-gray-400 mb-2">
                ইউজাররা সাইটে কোনো সাবমিট করলে স্বয়ংক্রিয়ভাবে এই নম্বরে তথ্য যাবে।
              </p>
              <input
                type="text"
                placeholder="যেমন: 017XXXXXXXX বা 88017XXXXXXXX"
                value={formData.whatsappNumber || ''}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-500/30 bg-black/40 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-emerald-400 transition-all"
              />
            </div>

            <div className="bg-[#FFCC00]/5 border border-[#FFCC00]/20 rounded-xl p-4">
              <label className="block text-xs font-bold text-[#FFCC00] mb-1">
                মেইন সাইট লিংক (Main Site URL)
              </label>
              <p className="text-[11px] text-gray-400 mb-2">
                রেজিস্ট্রেশন শেষে "প্রোফাইল" বাটনে ক্লিক করলে ইউজারকে এই সাইটে নিয়ে যাওয়া হবে।
              </p>
              <input
                type="text"
                placeholder="যেমন: https://masterbdt.com/"
                value={formData.mainSiteUrl || ''}
                onChange={(e) => setFormData({ ...formData, mainSiteUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#FFCC00]/30 bg-black/40 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00] transition-all"
              />
            </div>

            <div className="bg-slate-500/5 border border-slate-500/25 rounded-xl p-4 md:col-span-2">
              <label className="block text-xs font-bold text-cyan-300 mb-1">
                হেডার নিউজ টিকার লেখা (Header Scrolling News Ticker)
              </label>
              <p className="text-[11px] text-gray-400 mb-2">
                সাইটের হেডারের ঠিক নিচে "News" লেখা বারে যে স্ক্রলিং লেখাটি ডান থেকে বামে চলবে সেটি এখান থেকে পরিবর্তন করতে পারবেন।
              </p>
              <input
                type="text"
                placeholder="দীর্ঘ সময়ের জন্য বিশ্বাস যোগ্য সাইট 11xbdt.live ✅ দ্রুত ও নিরাপদ ডিপোজিট এবং উইথড্র সেবা ২৪/৭ চালু রয়েছে..."
                value={formData.newsTickerText || ''}
                onChange={(e) => setFormData({ ...formData, newsTickerText: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-cyan-500/30 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all placeholder:text-gray-600"
              />
            </div>
          </div>
        </div>

        {/* Telegram Instant Notifications Card */}
        <div className="bg-[#14161f] border border-cyan-500/20 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <Send size={14} />
              </div>
              <span>২. টেলিগ্রাম অটো নোটিফিকেশন (Telegram Bot Alert)</span>
            </h3>
            
            <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-black/30 px-3 py-1.5 rounded-xl border border-white/10">
              <input 
                type="checkbox" 
                checked={formData.telegramNotificationsEnabled !== false}
                onChange={(e) => setFormData({ ...formData, telegramNotificationsEnabled: e.target.checked })}
                className="w-4 h-4 text-cyan-500 rounded border-gray-600 bg-gray-800 focus:ring-cyan-400"
              />
              <span className="text-xs font-semibold text-gray-200">
                টেলিগ্রাম নোটিফিকেশন {formData.telegramNotificationsEnabled !== false ? '🟢 চালু' : '🔴 বন্ধ'}
              </span>
            </label>
          </div>

          <p className="text-xs text-gray-300 leading-relaxed">
            কোনো ব্যবহারকারী <span className="text-emerald-400 font-bold">ডিপোজিট</span>, <span className="text-red-400 font-bold">উইথড্র</span> বা <span className="text-amber-400 font-bold">রেজিস্ট্রেশন</span> করার সাথে সাথে আপনার টেলিগ্রাম চ্যাট বা গ্রুপে তৎক্ষণাৎ স্বয়ংক্রিয় মেসেজ চলে আসবে।
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-cyan-400">
                টেলিগ্রাম বট টোকেন (Telegram Bot Token)
              </label>
              <input
                type="text"
                placeholder="যেমন: 7123456789:AAHKqWXYZ..."
                value={formData.telegramBotToken || ''}
                onChange={(e) => setFormData({ ...formData, telegramBotToken: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-cyan-500/30 bg-black/40 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all placeholder:text-gray-600"
              />
              <span className="text-[11px] text-gray-400 block">
                Telegram এ <span className="text-cyan-300 font-mono">@BotFather</span> থেকে প্রাপ্ত Bot Token
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-cyan-400">
                টেলিগ্রাম চ্যাট আইডি (Chat ID বা Group ID)
              </label>
              <input
                type="text"
                placeholder="যেমন: 123456789 (ব্যক্তিগত) অথবা -1001234567890 (গ্রুপ)"
                value={formData.telegramChatId || ''}
                onChange={(e) => setFormData({ ...formData, telegramChatId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-cyan-500/30 bg-black/40 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all placeholder:text-gray-600"
              />
              <span className="text-[11px] text-gray-400 block">
                Telegram এ <span className="text-cyan-300 font-mono">@userinfobot</span> থেকে প্রাপ্ত আপনার User ID
              </span>
            </div>
          </div>

          {/* Action buttons and setup guide */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/5">
            <button
              type="button"
              onClick={handleTestTelegram}
              disabled={isTestingTelegram || !formData.telegramBotToken || !formData.telegramChatId}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 flex items-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <Send size={13} className={isTestingTelegram ? 'animate-bounce' : ''} />
              {isTestingTelegram ? 'মেসেজ পাঠানো হচ্ছে...' : '📨 টেস্ট মেসেজ পাঠিয়ে যাচাই করুন'}
            </button>

            <span className="text-xs text-gray-400">
              * টেস্ট সফল হলে নিচে <strong className="text-white">"সকল সেটিংস সেভ করুন"</strong> বাটনে চাপুন
            </span>
          </div>

          {/* Quick Setup instructions box */}
          <div className="bg-black/30 border border-white/10 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="font-bold text-gray-200 flex items-center gap-1.5">
              <HelpCircle size={14} className="text-cyan-400" />
              <span>সহজে টেলিগ্রাম বট সেটআপ করার নিয়ম (১ মিনিটে):</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-gray-300 text-[11.5px] leading-relaxed">
              <li>টেলিগ্রাম অ্যাপে সার্চ বারে <code className="text-cyan-300 bg-white/5 px-1 py-0.5 rounded">@BotFather</code> সার্চ করুন এবং <code className="text-white">/newbot</code> লিখে পাঠিয়ে আপনার ইচ্ছামতো বটের নাম ও ইউজারনেম দিন।</li>
              <li>বট তৈরি হলে BotFather আপনাকে একটি <strong>HTTP API Token</strong> দেবে—সেটি কপি করে উপরের <strong>"বট টোকেন"</strong> ঘরে বসান।</li>
              <li>আপনার নতুন তৈরি করা বটের চ্যাটে গিয়ে একবার <code className="text-emerald-400">/start</code> বাটনে চাপ দিন (যাতে বট আপনাকে মেসেজ পাঠাতে পারে)।</li>
              <li>টেলিগ্রামে <code className="text-cyan-300 bg-white/5 px-1 py-0.5 rounded">@userinfobot</code> এ যেকোনো মেসেজ পাঠান, এটি আপনার <strong className="text-white">Id</strong> দেখিয়ে দেবে—সেটি কপি করে উপরের <strong>"চ্যাট আইডি"</strong> ঘরে বসান।</li>
              <li>এবার <strong>"টেস্ট মেসেজ পাঠিয়ে যাচাই করুন"</strong> বাটনে চাপলে সাথে সাথে আপনার টেলিগ্রামে মেসেজ চলে আসবে!</li>
            </ol>
          </div>
        </div>

        {/* 3. Payment Gateway Configuration (Individual Numbers for Each Gateway) */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-6">
          <div className="border-b border-white/5 pb-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Wallet size={16} className="text-[#FFCC00]" />
              ৩. ডিপোজিট পেমেন্ট মেথড ও আলাদা আলাদা নম্বর সেটিংস
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              বিকাশ, নগদ, রকেট, ব্যাংক এবং উপায়ের জন্য আলাদা আলাদা নম্বর এবং অ্যাকাউন্ট টাইপ কনফিগার করুন। ইউজার ডিপোজিট করার সময় সিলেক্টেড মেথডের সঠিক নম্বরটি দেখতে পাবে।
            </p>
          </div>

          {/* Gateway Tabs (Logo on Top, Name Below) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 p-3 bg-[#0a0c12] rounded-2xl border border-white/5">
            {/* bKash Tab */}
            <button
              type="button"
              onClick={() => setActiveGateway('bkash')}
              className={`group flex flex-col items-center justify-center p-3.5 rounded-xl transition-all relative ${
                activeGateway === 'bkash'
                  ? 'bg-gradient-to-b from-pink-950/70 via-pink-900/30 to-[#14161f] border-2 border-pink-500 shadow-xl shadow-pink-500/20 ring-2 ring-pink-500/30 scale-[1.02]'
                  : 'bg-[#10131c] border border-white/5 hover:border-pink-500/40 hover:bg-pink-950/20'
              }`}
            >
              <div className="relative mb-2 transition-transform duration-200 group-hover:scale-105">
                <GatewayLogo gateway="bkash" size="md" />
                {formData.bkashNumber && (
                  <span className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow">
                    <CheckCircle2 size={12} />
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold transition-colors ${
                activeGateway === 'bkash' ? 'text-white font-extrabold' : 'text-gray-300 group-hover:text-white'
              }`}>
                বিকাশ (bKash)
              </span>
              <span className={`text-[10px] mt-1.5 font-mono px-2 py-0.5 rounded-full truncate max-w-full ${
                formData.bkashNumber 
                  ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30 font-semibold' 
                  : 'bg-white/5 text-gray-500'
              }`}>
                {formData.bkashNumber ? formData.bkashNumber : 'নম্বর খালি'}
              </span>
            </button>

            {/* Nagad Tab */}
            <button
              type="button"
              onClick={() => setActiveGateway('nagad')}
              className={`group flex flex-col items-center justify-center p-3.5 rounded-xl transition-all relative ${
                activeGateway === 'nagad'
                  ? 'bg-gradient-to-b from-orange-950/70 via-orange-900/30 to-[#14161f] border-2 border-orange-500 shadow-xl shadow-orange-500/20 ring-2 ring-orange-500/30 scale-[1.02]'
                  : 'bg-[#10131c] border border-white/5 hover:border-orange-500/40 hover:bg-orange-950/20'
              }`}
            >
              <div className="relative mb-2 transition-transform duration-200 group-hover:scale-105">
                <GatewayLogo gateway="nagad" size="md" />
                {formData.nagadNumber && (
                  <span className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow">
                    <CheckCircle2 size={12} />
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold transition-colors ${
                activeGateway === 'nagad' ? 'text-white font-extrabold' : 'text-gray-300 group-hover:text-white'
              }`}>
                নগদ (Nagad)
              </span>
              <span className={`text-[10px] mt-1.5 font-mono px-2 py-0.5 rounded-full truncate max-w-full ${
                formData.nagadNumber 
                  ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30 font-semibold' 
                  : 'bg-white/5 text-gray-500'
              }`}>
                {formData.nagadNumber ? formData.nagadNumber : 'নম্বর খালি'}
              </span>
            </button>

            {/* Rocket Tab */}
            <button
              type="button"
              onClick={() => setActiveGateway('rocket')}
              className={`group flex flex-col items-center justify-center p-3.5 rounded-xl transition-all relative ${
                activeGateway === 'rocket'
                  ? 'bg-gradient-to-b from-purple-950/70 via-purple-900/30 to-[#14161f] border-2 border-purple-500 shadow-xl shadow-purple-500/20 ring-2 ring-purple-500/30 scale-[1.02]'
                  : 'bg-[#10131c] border border-white/5 hover:border-purple-500/40 hover:bg-purple-950/20'
              }`}
            >
              <div className="relative mb-2 transition-transform duration-200 group-hover:scale-105">
                <GatewayLogo gateway="rocket" size="md" />
                {formData.rocketNumber && (
                  <span className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow">
                    <CheckCircle2 size={12} />
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold transition-colors ${
                activeGateway === 'rocket' ? 'text-white font-extrabold' : 'text-gray-300 group-hover:text-white'
              }`}>
                রকেট (Rocket)
              </span>
              <span className={`text-[10px] mt-1.5 font-mono px-2 py-0.5 rounded-full truncate max-w-full ${
                formData.rocketNumber 
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold' 
                  : 'bg-white/5 text-gray-500'
              }`}>
                {formData.rocketNumber ? formData.rocketNumber : 'নম্বর খালি'}
              </span>
            </button>

            {/* Bank Tab */}
            <button
              type="button"
              onClick={() => setActiveGateway('bank')}
              className={`group flex flex-col items-center justify-center p-3.5 rounded-xl transition-all relative ${
                activeGateway === 'bank'
                  ? 'bg-gradient-to-b from-emerald-950/70 via-emerald-900/30 to-[#14161f] border-2 border-emerald-500 shadow-xl shadow-emerald-500/20 ring-2 ring-emerald-500/30 scale-[1.02]'
                  : 'bg-[#10131c] border border-white/5 hover:border-emerald-500/40 hover:bg-emerald-950/20'
              }`}
            >
              <div className="relative mb-2 transition-transform duration-200 group-hover:scale-105">
                <GatewayLogo gateway="bank" size="md" />
                {formData.bankNumber && (
                  <span className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow">
                    <CheckCircle2 size={12} />
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold transition-colors ${
                activeGateway === 'bank' ? 'text-white font-extrabold' : 'text-gray-300 group-hover:text-white'
              }`}>
                ব্যাংক ডিপোজিট
              </span>
              <span className={`text-[10px] mt-1.5 font-mono px-2 py-0.5 rounded-full truncate max-w-full ${
                formData.bankNumber 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold' 
                  : 'bg-white/5 text-gray-500'
              }`}>
                {formData.bankNumber ? formData.bankNumber : 'নম্বর খালি'}
              </span>
            </button>

            {/* Upay Tab */}
            <button
              type="button"
              onClick={() => setActiveGateway('upay')}
              className={`group flex flex-col items-center justify-center p-3.5 rounded-xl transition-all relative ${
                activeGateway === 'upay'
                  ? 'bg-gradient-to-b from-blue-950/70 via-blue-900/30 to-[#14161f] border-2 border-blue-500 shadow-xl shadow-blue-500/20 ring-2 ring-blue-500/30 scale-[1.02]'
                  : 'bg-[#10131c] border border-white/5 hover:border-blue-500/40 hover:bg-blue-950/20'
              }`}
            >
              <div className="relative mb-2 transition-transform duration-200 group-hover:scale-105">
                <GatewayLogo gateway="upay" size="md" />
                {formData.upayNumber && (
                  <span className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow">
                    <CheckCircle2 size={12} />
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold transition-colors ${
                activeGateway === 'upay' ? 'text-white font-extrabold' : 'text-gray-300 group-hover:text-white'
              }`}>
                উপায় (Upay)
              </span>
              <span className={`text-[10px] mt-1.5 font-mono px-2 py-0.5 rounded-full truncate max-w-full ${
                formData.upayNumber 
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold' 
                  : 'bg-white/5 text-gray-500'
              }`}>
                {formData.upayNumber ? formData.upayNumber : 'নম্বর খালি'}
              </span>
            </button>
          </div>

          {/* Active Gateway Panel */}
          {activeGateway === 'bkash' && (
            <div className="bg-pink-950/20 border border-pink-500/20 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-pink-500/10 pb-3">
                <div className="flex items-center gap-3">
                  <GatewayLogo gateway="bkash" size="sm" />
                  <div>
                    <h4 className="text-sm font-bold text-white">বিকাশ (bKash) ডিপোজিট নম্বর</h4>
                    <p className="text-[11px] text-pink-300">ইউজার বিকাশ অপশন সিলেক্ট করলে এই নম্বরটি পাবে</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-pink-400 bg-pink-500/10 px-2.5 py-1 rounded-full border border-pink-500/20">
                  {formData.bkashNumber ? `সক্রিয়: ${formData.bkashNumber}` : 'নম্বর সেট করা নেই'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    বিকাশ নম্বর (bKash Number) <span className="text-pink-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: 017XXXXXXXX"
                    value={formData.bkashNumber || ''}
                    onChange={(e) => setFormData({ ...formData, bkashNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-500/30 bg-[#0f1118] text-sm font-mono font-bold text-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    অ্যাকাউন্ট টাইপ (Account Type)
                  </label>
                  <select
                    value={formData.bkashType || 'Personal'}
                    onChange={(e) => setFormData({ ...formData, bkashType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="Personal">Personal (পার্সোনাল)</option>
                    <option value="Agent">Agent (এজেন্ট - ক্যাশ আউট)</option>
                    <option value="Merchant">Merchant (মার্চেন্ট - পেমেন্ট)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeGateway === 'nagad' && (
            <div className="bg-orange-950/20 border border-orange-500/20 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-orange-500/10 pb-3">
                <div className="flex items-center gap-3">
                  <GatewayLogo gateway="nagad" size="sm" />
                  <div>
                    <h4 className="text-sm font-bold text-white">নগদ (Nagad) ডিপোজিট নম্বর</h4>
                    <p className="text-[11px] text-orange-300">ইউজার নগদ অপশন সিলেক্ট করলে এই নম্বরটি পাবে</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20">
                  {formData.nagadNumber ? `সক্রিয়: ${formData.nagadNumber}` : 'নম্বর সেট করা নেই'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    নগদ নম্বর (Nagad Number) <span className="text-orange-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: 016XXXXXXXX"
                    value={formData.nagadNumber || ''}
                    onChange={(e) => setFormData({ ...formData, nagadNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-orange-500/30 bg-[#0f1118] text-sm font-mono font-bold text-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    অ্যাকাউন্ট টাইপ (Account Type)
                  </label>
                  <select
                    value={formData.nagadType || 'Personal'}
                    onChange={(e) => setFormData({ ...formData, nagadType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="Personal">Personal (পার্সোনাল)</option>
                    <option value="Agent">Agent (এজেন্ট - ক্যাশ আউট)</option>
                    <option value="Merchant">Merchant (মার্চেন্ট - পেমেন্ট)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeGateway === 'rocket' && (
            <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-purple-500/10 pb-3">
                <div className="flex items-center gap-3">
                  <GatewayLogo gateway="rocket" size="sm" />
                  <div>
                    <h4 className="text-sm font-bold text-white">রকেট (Rocket) ডিপোজিট নম্বর</h4>
                    <p className="text-[11px] text-purple-300">ইউজার রকেট অপশন সিলেক্ট করলে এই নম্বরটি পাবে</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-purple-400 bg-purple-500/10 px-2.5 py-1 rounded-full border border-purple-500/20">
                  {formData.rocketNumber ? `সক্রিয়: ${formData.rocketNumber}` : 'নম্বর সেট করা নেই'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    রকেট নম্বর (Rocket Number - ১২ ডিজিট) <span className="text-purple-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: 019XXXXXXXXX"
                    value={formData.rocketNumber || ''}
                    onChange={(e) => setFormData({ ...formData, rocketNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-purple-500/30 bg-[#0f1118] text-sm font-mono font-bold text-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    অ্যাকাউন্ট টাইপ (Account Type)
                  </label>
                  <select
                    value={formData.rocketType || 'Agent'}
                    onChange={(e) => setFormData({ ...formData, rocketType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Agent">Agent (এজেন্ট - ক্যাশ আউট)</option>
                    <option value="Personal">Personal (পার্সোনাল)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeGateway === 'bank' && (
            <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-emerald-500/10 pb-3">
                <div className="flex items-center gap-3">
                  <GatewayLogo gateway="bank" size="sm" />
                  <div>
                    <h4 className="text-sm font-bold text-white">ব্যাংক ডিপোজিট তথ্য (Bank Details)</h4>
                    <p className="text-[11px] text-emerald-300">ব্যাংক ট্রান্সফারের জন্য অ্যাকাউন্ট নম্বর, ব্যাংকের নাম ও ব্রাঞ্চ</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                  {formData.bankNumber ? `অ্যাকাউন্ট: ${formData.bankNumber}` : 'ব্যাংক সেট করা নেই'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="sm:col-span-2 md:col-span-1">
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    ব্যাংক অ্যাকাউন্ট নম্বর (Account No) <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: 2050XXXXXXXXXXXXX"
                    value={formData.bankNumber || ''}
                    onChange={(e) => setFormData({ ...formData, bankNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-500/30 bg-[#0f1118] text-sm font-mono font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    ব্যাংকের নাম (Bank Name)
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: Islami Bank / DBBL / City Bank"
                    value={formData.bankName || ''}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    অ্যাকাউন্টধারীর নাম (Account Holder)
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: MASTERBDT ENTERPRISE"
                    value={formData.bankAccountName || ''}
                    onChange={(e) => setFormData({ ...formData, bankAccountName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    শাখা / ব্রাঞ্চ (Branch)
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: Motijheel Branch, Dhaka"
                    value={formData.bankBranch || ''}
                    onChange={(e) => setFormData({ ...formData, bankBranch: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    অ্যাকাউন্ট টাইপ (Account Type)
                  </label>
                  <select
                    value={formData.bankType || 'Current Account'}
                    onChange={(e) => setFormData({ ...formData, bankType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Current Account">Current Account (চলতি হিসাব)</option>
                    <option value="Savings Account">Savings Account (সঞ্চয়ী হিসাব)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeGateway === 'upay' && (
            <div className="bg-blue-950/20 border border-blue-500/20 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
                <div className="flex items-center gap-3">
                  <GatewayLogo gateway="upay" size="sm" />
                  <div>
                    <h4 className="text-sm font-bold text-white">উপায় (Upay) ডিপোজিট নম্বর</h4>
                    <p className="text-[11px] text-blue-300">ইউজার উপায় অপশন সিলেক্ট করলে এই নম্বরটি পাবে</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full border border-blue-500/20">
                  {formData.upayNumber ? `সক্রিয়: ${formData.upayNumber}` : 'নম্বর সেট করা নেই'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    উপায় নম্বর (Upay Number) <span className="text-blue-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: 013XXXXXXXX"
                    value={formData.upayNumber || ''}
                    onChange={(e) => setFormData({ ...formData, upayNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blue-500/30 bg-[#0f1118] text-sm font-mono font-bold text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    অ্যাকাউন্ট টাইপ (Account Type)
                  </label>
                  <select
                    value={formData.upayType || 'Personal'}
                    onChange={(e) => setFormData({ ...formData, upayType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Personal">Personal (পার্সোনাল)</option>
                    <option value="Agent">Agent (এজেন্ট - ক্যাশ আউট)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Quick Summary of All Gateway Numbers */}
          <div className="bg-[#0a0c12] border border-white/5 rounded-xl p-4">
            <div className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3 flex items-center justify-between">
              <span>সকল গেটওয়ের বর্তমান নম্বর একনজরে:</span>
              <span className="text-[10px] text-gray-500 font-normal">পরিবর্তন করতে উপরের ট্যাবে ক্লিক করুন</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 text-xs">
              <div 
                onClick={() => setActiveGateway('bkash')} 
                className="bg-pink-500/5 hover:bg-pink-500/10 border border-pink-500/20 rounded-lg p-2.5 cursor-pointer transition-all flex items-center gap-2.5"
              >
                <GatewayLogo gateway="bkash" size="sm" className="w-8 h-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-pink-400 font-semibold truncate">বিকাশ ({formData.bkashType || 'Personal'})</div>
                  <div className="font-mono font-bold text-white text-xs truncate mt-0.5">
                    {formData.bkashNumber || <span className="text-gray-500 font-normal italic">সেট নেই</span>}
                  </div>
                </div>
              </div>

              <div 
                onClick={() => setActiveGateway('nagad')} 
                className="bg-orange-500/5 hover:bg-orange-500/10 border border-orange-500/20 rounded-lg p-2.5 cursor-pointer transition-all flex items-center gap-2.5"
              >
                <GatewayLogo gateway="nagad" size="sm" className="w-8 h-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-orange-400 font-semibold truncate">নগদ ({formData.nagadType || 'Personal'})</div>
                  <div className="font-mono font-bold text-white text-xs truncate mt-0.5">
                    {formData.nagadNumber || <span className="text-gray-500 font-normal italic">সেট নেই</span>}
                  </div>
                </div>
              </div>

              <div 
                onClick={() => setActiveGateway('rocket')} 
                className="bg-purple-500/5 hover:bg-purple-500/10 border border-purple-500/20 rounded-lg p-2.5 cursor-pointer transition-all flex items-center gap-2.5"
              >
                <GatewayLogo gateway="rocket" size="sm" className="w-8 h-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-purple-400 font-semibold truncate">রকেট ({formData.rocketType || 'Agent'})</div>
                  <div className="font-mono font-bold text-white text-xs truncate mt-0.5">
                    {formData.rocketNumber || <span className="text-gray-500 font-normal italic">সেট নেই</span>}
                  </div>
                </div>
              </div>

              <div 
                onClick={() => setActiveGateway('bank')} 
                className="bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2.5 cursor-pointer transition-all flex items-center gap-2.5"
              >
                <GatewayLogo gateway="bank" size="sm" className="w-8 h-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-emerald-400 font-semibold truncate">ব্যাংক ({formData.bankName || 'Bank'})</div>
                  <div className="font-mono font-bold text-white text-xs truncate mt-0.5">
                    {formData.bankNumber || <span className="text-gray-500 font-normal italic">সেট নেই</span>}
                  </div>
                </div>
              </div>

              <div 
                onClick={() => setActiveGateway('upay')} 
                className="bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/20 rounded-lg p-2.5 cursor-pointer transition-all flex items-center gap-2.5"
              >
                <GatewayLogo gateway="upay" size="sm" className="w-8 h-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-blue-400 font-semibold truncate">উপায় ({formData.upayType || 'Personal'})</div>
                  <div className="font-mono font-bold text-white text-xs truncate mt-0.5">
                    {formData.upayNumber || <span className="text-gray-500 font-normal italic">সেট নেই</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Deposit Limits & Default Gateway */}
          <div className="border-t border-white/5 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                ডিফল্ট গেটওয়ে (Default Selected)
              </label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              >
                <option value="bKash">bKash (বিকাশ)</option>
                <option value="Nagad">Nagad (নগদ)</option>
                <option value="Rocket">Rocket (রকেট)</option>
                <option value="Upay">Upay (উপায়)</option>
                <option value="Bank Transfer">Bank Transfer (ব্যাংক)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                সর্বনিম্ন ডিপোজিট (৳)
              </label>
              <input
                type="number"
                value={formData.minimumDeposit}
                onChange={(e) => setFormData({ ...formData, minimumDeposit: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                সর্বোচ্চ ডিপোজিট (৳)
              </label>
              <input
                type="number"
                value={formData.maximumDeposit}
                onChange={(e) => setFormData({ ...formData, maximumDeposit: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>
          </div>
        </div>

        {/* 4. Header & Footer Logo Upload */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ImageIcon size={16} className="text-[#FFCC00]" />
                ৪. হেডার ও ফুটার লোগো পরিবর্তন (Logo Upload)
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                আপনার তৈরি করা নিজস্ব লোগো আপলোড করুন। এটি সরাসরি হেডারে এবং ফুটারে লাইভ প্রদর্শিত হবে।
              </p>
            </div>
            {formData.logoUrl && (
              <button
                type="button"
                onClick={handleResetLogo}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1.5 bg-red-500/10 px-3 py-1.5 rounded-xl border border-red-500/20"
              >
                <RotateCcw size={13} />
                ডিফল্ট লোগোতে ফিরুন
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl border border-white/10 bg-[#0b0c10] flex flex-col items-center justify-center min-h-[100px]">
            <span className="text-[10px] text-gray-400 mb-2 uppercase tracking-wider">বর্তমান লোগো প্রিভিউ</span>
            <div className="py-2 px-4 bg-[#060709] rounded-xl border border-white/15 flex items-center justify-center max-w-full overflow-hidden">
              {formData.logoUrl ? (
                <img 
                  src={formData.logoUrl} 
                  alt="Brand Logo Preview" 
                  className="h-14 sm:h-16 md:h-20 w-auto object-contain max-w-[340px]"
                />
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <BrandLogo className="h-12 sm:h-14 md:h-16 w-auto" />
                  <span className="text-[11px] text-white/80 font-normal">(ডিফল্ট 11XBDT লোগো সক্রিয়)</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Upload size={14} />
              ডিভাইস থেকে নিজস্ব লোগো আপলোড করুন
            </button>
            <span className="text-xs text-gray-400">
              ট্রান্সপারেন্ট PNG, SVG বা JPG (সর্বোচ্চ ২MB, ট্রান্সপারেন্ট ব্যাকগ্রাউন্ড হলে সবচেয়ে সুন্দর দেখাবে)
            </span>
          </div>
        </div>

        {/* 4B. Home Page 5-Slide Scrolling Banner Settings */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="border-b border-white/5 pb-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ImageIcon size={16} className="text-[#FFCC00]" />
              হোম পেজ স্ক্রলিং ব্যানার (৫টি স্লাইড ছবি)
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              হোম পেজে News বারের ঠিক নিচে একটার পর একটা স্ক্রল হওয়া ৫টি ব্যানার ছবি এখান থেকে আপলোড বা লিংক দিয়ে পরিবর্তন করতে পারবেন।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DEFAULT_HOME_BANNERS.map((defaultImg, index) => {
              const currentUrl = formData.homeBanners?.[index] || '';
              return (
                <div
                  key={index}
                  className="bg-[#0b0d14] border border-white/10 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#FFCC00]">
                      ব্যানার স্লাইড #{index + 1}
                    </span>
                    {currentUrl && (
                      <button
                        type="button"
                        onClick={() => handleResetHomeBanner(index)}
                        className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 bg-red-500/10 px-2.5 py-1 rounded-lg border border-red-500/20 cursor-pointer"
                      >
                        <RotateCcw size={11} />
                        ডিফল্ট
                      </button>
                    )}
                  </div>

                  <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black/50 h-24 sm:h-28">
                    <img
                      src={currentUrl || defaultImg}
                      alt={`Home Banner ${index + 1}`}
                      className="w-full h-full object-cover object-center"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-1.5 right-1.5 bg-black/75 text-[10px] text-gray-200 px-2 py-0.5 rounded border border-white/15">
                      {currentUrl ? 'কাস্টম ছবি' : 'ডিফল্ট ছবি'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={(el) => {
                        homeBannerInputRefs.current[index] = el;
                      }}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleHomeBannerUpload(index, e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => homeBannerInputRefs.current[index]?.click()}
                      className="px-3 py-2 rounded-lg text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center gap-1.5 transition cursor-pointer shrink-0"
                    >
                      <Upload size={13} />
                      আপলোড
                    </button>
                    <input
                      type="text"
                      placeholder="অথবা ছবির URL দিন..."
                      value={currentUrl}
                      onChange={(e) => handleHomeBannerUrlChange(index, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-white/10 bg-[#0f1118] text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Registration Banner Upload */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ImageIcon size={16} className="text-[#FFCC00]" />
                ৫. রেজিস্ট্রেশন পেজের ব্যানার ছবি
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                মোবাইল বা পিসি থেকে যেকোনো ব্যানার ছবি আপলোড করুন।
              </p>
            </div>
            {formData.registrationBannerUrl && (
              <button
                type="button"
                onClick={handleResetBanner}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1.5 bg-red-500/10 px-3 py-1.5 rounded-xl border border-red-500/20"
              >
                <RotateCcw size={13} />
                ডিফল্ট ব্যানারে ফিরুন
              </button>
            )}
          </div>

          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/40 max-h-[180px] flex items-center justify-center">
            <img 
              src={formData.registrationBannerUrl || '/assets/aistudio/IMG_20261120_012735.jpg_d4bac85b.jpeg'} 
              alt="Registration Banner Preview" 
              className="w-full h-auto max-h-[180px] object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="absolute bottom-2.5 right-2.5 bg-black/80 backdrop-blur-sm text-[10px] text-gray-200 px-2.5 py-1 rounded-lg border border-white/20">
              বর্তমান প্রিভিউ
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Upload size={14} />
              ডিভাইস থেকে ব্যানার ছবি আপলোড করুন
            </button>
            <span className="text-xs text-gray-400">
              JPG, PNG, WEBP ফরম্যাট (সর্বোচ্চ ২MB)
            </span>
          </div>

          {/* Or enter Direct Image URL */}
          <div className="pt-2 border-t border-white/5">
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              অথবা সরাসরি অনলাইন ছবির লিংক (Image URL) দিন:
            </label>
            <input
              type="text"
              placeholder="https://example.com/your-banner.jpg"
              value={formData.registrationBannerUrl || ''}
              onChange={(e) => setFormData({ ...formData, registrationBannerUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
            />
          </div>
        </div>

        {/* 6. Deposit Page Banner & Content Settings */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ImageIcon size={16} className="text-[#FFCC00]" />
                ৬. ডিপোজিট পেজের ব্যানার ও বার্তা সেটিংস (Deposit Content)
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                ডিপোজিট পেজের ব্যানার ছবি, হেডার শিরোনাম এবং সতর্কতা/নির্দেশনা বার্তা পরিবর্তন করুন।
              </p>
            </div>
            {formData.depositBannerUrl && (
              <button
                type="button"
                onClick={handleResetDepositBanner}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1.5 bg-red-500/10 px-3 py-1.5 rounded-xl border border-red-500/20"
              >
                <RotateCcw size={13} />
                ডিফল্ট ডিপোজিট ব্যানারে ফিরুন
              </button>
            )}
          </div>

          {/* Banner Preview */}
          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/40 max-h-[180px] flex items-center justify-center">
            <img 
              src={formData.depositBannerUrl || defaultDepositBanner} 
              alt="Deposit Banner Preview" 
              className="w-full h-auto max-h-[180px] object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="absolute bottom-2.5 right-2.5 bg-black/80 backdrop-blur-sm text-[10px] text-gray-200 px-2.5 py-1 rounded-lg border border-white/20">
              ডিপোজিট ব্যানার প্রিভিউ
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={depositFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleDepositImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => depositFileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Upload size={14} />
              ডিভাইস থেকে ডিপোজিট ব্যানার আপলোড করুন
            </button>
            <span className="text-xs text-gray-400">
              JPG, PNG, WEBP ফরম্যাট (সর্বোচ্চ ১৫MB)
            </span>
          </div>

          {/* Or Direct Image URL & Texts */}
          <div className="pt-2 border-t border-white/5 space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                অথবা সরাসরি অনলাইন ছবির লিংক (Image URL):
              </label>
              <input
                type="text"
                placeholder="https://example.com/deposit-banner.jpg"
                value={formData.depositBannerUrl || ''}
                onChange={(e) => setFormData({ ...formData, depositBannerUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                ডিপোজিট পেজের শিরোনাম (Title / Heading):
              </label>
              <input
                type="text"
                placeholder="যেমন: Payment Instructions অথবা ডিপোজিট করার নির্দেশাবলী"
                value={formData.depositPageTitle || ''}
                onChange={(e) => setFormData({ ...formData, depositPageTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                ডিপোজিট পেজের নির্দেশনা / সতর্কতা বার্তা (Deposit Instructions Notice):
              </label>
              <textarea
                className="w-full rounded-xl border border-white/10 bg-[#0f1118] p-3 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCC00] min-h-[85px] resize-y leading-relaxed"
                placeholder="টাকা পাঠানোর আগে পেমেন্ট নাম্বারটি সতর্কতার সাথে যাচাই করুন..."
                value={formData.depositNoticeText !== undefined ? formData.depositNoticeText : (formData.instructions || '')}
                onChange={(e) => setFormData({ ...formData, depositNoticeText: e.target.value, instructions: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* 7. Withdraw Page Banner & Content Settings */}
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ImageIcon size={16} className="text-[#FFCC00]" />
                ৭. উইথড্র পেজের ব্যানার ও বার্তা সেটিংস (Withdraw Content)
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                উইথড্র পেজের ব্যানার ছবি, হেডার শিরোনাম এবং নির্দেশনা বা নোটিশ বার্তা পরিবর্তন করুন।
              </p>
            </div>
            {formData.withdrawBannerUrl && (
              <button
                type="button"
                onClick={handleResetWithdrawBanner}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1.5 bg-red-500/10 px-3 py-1.5 rounded-xl border border-red-500/20"
              >
                <RotateCcw size={13} />
                ডিফল্ট উইথড্র ব্যানারে ফিরুন
              </button>
            )}
          </div>

          {/* Banner Preview */}
          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/40 max-h-[180px] flex items-center justify-center">
            <img 
              src={formData.withdrawBannerUrl || defaultWithdrawBanner} 
              alt="Withdrawal Banner Preview" 
              className="w-full h-auto max-h-[180px] object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="absolute bottom-2.5 right-2.5 bg-black/80 backdrop-blur-sm text-[10px] text-gray-200 px-2.5 py-1 rounded-lg border border-white/20">
              উইথড্র ব্যানার প্রিভিউ
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={withdrawFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleWithdrawImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => withdrawFileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Upload size={14} />
              ডিভাইস থেকে উইথড্র ব্যানার আপলোড করুন
            </button>
            <span className="text-xs text-gray-400">
              JPG, PNG, WEBP ফরম্যাট (সর্বোচ্চ ১৫MB)
            </span>
          </div>

          {/* Or Direct Image URL & Texts */}
          <div className="pt-2 border-t border-white/5 space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                অথবা সরাসরি অনলাইন ছবির লিংক (Image URL):
              </label>
              <input
                type="text"
                placeholder="https://example.com/withdraw-banner.jpg"
                value={formData.withdrawBannerUrl || ''}
                onChange={(e) => setFormData({ ...formData, withdrawBannerUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                উইথড্র পেজের শিরোনাম (Title / Heading):
              </label>
              <input
                type="text"
                placeholder="যেমন: Submit Withdrawal Request অথবা টাকা উত্তোলনের রিকোয়েস্ট"
                value={formData.withdrawPageTitle || ''}
                onChange={(e) => setFormData({ ...formData, withdrawPageTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0f1118] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                উইথড্র পেজের নির্দেশনা বার্তা (Withdraw Instructions / Notice):
              </label>
              <textarea
                className="w-full rounded-xl border border-white/10 bg-[#0f1118] p-3 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCC00] min-h-[85px] resize-y leading-relaxed"
                placeholder="আপনার একাউন্ট থেকে টাকা উত্তোলনের জন্য নিচের ফর্মটি পূরণ করুন..."
                value={formData.withdrawInstructions || ''}
                onChange={(e) => setFormData({ ...formData, withdrawInstructions: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving || isCompressing}
            className="px-6 py-3 rounded-xl font-black text-sm bg-[#FFCC00] text-black hover:bg-[#eab308] shadow-lg shadow-yellow-500/10 flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
          >
            <Save size={16} />
            {isSaving ? 'সংরক্ষণ করা হচ্ছে...' : isCompressing ? 'ছবি অপ্টিমাইজ হচ্ছে...' : 'সকল সেটিংস সেভ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
}

