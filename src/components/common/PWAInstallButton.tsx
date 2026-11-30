import React, { useState } from 'react';
import { Download, Smartphone, X, ShieldCheck, ExternalLink } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
  variant?: 'button' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ 
  className = '',
  variant = 'button' 
}) => {
  const { isInstallable, isInstalled, isIOS, isInAppBrowser, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // If already running as an installed PWA or manually dismissed
  if (isInstalled || dismissed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) {
        setShowGuideModal(true);
      }
    } else {
      setShowGuideModal(true);
    }
  };

  const GuideModal = showGuideModal ? (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-[#1a1f2e] border border-white/20 p-5 shadow-2xl text-white">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-base font-bold text-[#FFCC00] flex items-center gap-2">
            <Smartphone size={18} />
            {isIOS
              ? 'iPhone / iPad-এ অ্যাপ ইনস্টল'
              : isInAppBrowser
              ? 'Chrome ব্রাউজারে ওপেন করে ইনস্টল করুন'
              : 'সহজে অ্যাপ ইনস্টল (কোনো ব্লকিং ছাড়াই)'}
          </h3>
          <button onClick={() => setShowGuideModal(false)} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {isIOS ? (
          <ol className="text-xs text-gray-300 space-y-2 list-decimal list-inside bg-black/30 p-3.5 rounded-xl border border-white/5 leading-relaxed">
            <li>সাফারি (Safari) ব্রাউজারের নিচে থাকা <strong className="text-white">Share</strong> (তীর চিহ্ন) বাটনে চাপ দিন।</li>
            <li>নিচে স্ক্রোল করে <strong className="text-white">"Add to Home Screen"</strong> অপশনটিতে চাপ দিন।</li>
            <li>উপরে ডানে <strong className="text-[#FFCC00]">"Add"</strong> বাটনে ট্যাপ করলেই অ্যাপ আপনার স্ক্রিনে চলে আসবে।</li>
          </ol>
        ) : isInAppBrowser ? (
          <div className="space-y-3">
            <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl leading-relaxed">
              আপনি বর্তমানে WhatsApp বা সোশ্যাল অ্যাপের ইন-অ্যাপ ব্রাউজার থেকে ভিজিট করছেন। সরাসরি কোনো ব্লকিং ছাড়াই অ্যাপ ইনস্টল করতে নিচের ধাপ অনুসরণ করুন:
            </p>
            <ol className="text-xs text-gray-300 space-y-2 list-decimal list-inside bg-black/30 p-3.5 rounded-xl border border-white/5 leading-relaxed">
              <li>উপরে ডান কোনায় থাকা <strong className="text-white">⋮ (৩ ডট)</strong> মেনুতে চাপ দিন।</li>
              <li><strong className="text-[#FFCC00]">"Open in Chrome"</strong> অথবা <strong className="text-white">"Open in browser"</strong> সিলেক্ট করুন।</li>
              <li>Chrome-এ পেজটি খোলার পর <strong className="text-emerald-400">"অ্যাপ ইনস্টল"</strong> বাটনে চাপ দিলেই ১ ক্লিকে ইনস্টল হয়ে যাবে (Auto Blocker দেখাবে না)!</li>
            </ol>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl leading-relaxed">
              <ShieldCheck size={16} className="shrink-0 mt-0.5" />
              <span>ব্রাউজার থেকে সরাসরি ইনস্টল করলে ফোনে কোনো <strong>"Unknown app blocked"</strong> সতর্কতা দেখাবে না!</span>
            </div>
            <ol className="text-xs text-gray-300 space-y-2 list-decimal list-inside bg-black/30 p-3.5 rounded-xl border border-white/5 leading-relaxed">
              <li>আপনার ব্রাউজারের (Chrome / Samsung Internet) উপরে ডান দিকের <strong className="text-white">⋮ মেনু</strong> অথবা নিচের মেনুতে চাপ দিন।</li>
              <li><strong className="text-[#FFCC00]">"Install app"</strong> অথবা <strong className="text-white">"Add to Home screen"</strong> অপশনে চাপ দিন।</li>
              <li>তারপর <strong className="text-emerald-400">"Install"</strong> বাটনে ক্লিক করলেই ফোনে অরিজিনাল অ্যাপের মতো সেট হয়ে যাবে।</li>
            </ol>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          {isInAppBrowser && (
            <button
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setShowGuideModal(false);
              }}
              className="flex-1 rounded-xl bg-white/10 hover:bg-white/20 py-2.5 text-xs font-bold text-white flex items-center justify-center gap-1.5"
            >
              <ExternalLink size={13} />
              লিঙ্ক কপি করুন
            </button>
          )}
          <button
            onClick={() => setShowGuideModal(false)}
            className="flex-1 rounded-xl bg-[#1f2c37] hover:bg-[#2d4050] py-2.5 text-xs font-bold text-white shadow"
          >
            বুঝেছি
          </button>
        </div>
      </div>
    </div>
  ) : null;

  // Banner variant for Home page
  if (variant === 'banner') {
    return (
      <>
        <div className={`bg-gradient-to-r from-[#1c202e] via-[#221f18] to-[#2b2210] border border-amber-500/40 rounded-xl p-3 flex items-center justify-between shadow-lg ${className}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md border border-amber-500/40 shrink-0 bg-black/40">
              <img src="/pwa-192x192.png" alt="11XBDT App" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs sm:text-sm font-bold leading-tight truncate">
                11XBDT অ্যাপ ইনস্টল করুন
              </p>
              <p className="text-gray-300 text-[10px] sm:text-xs truncate mt-0.5">
                {isInstallable
                  ? '১ ক্লিকে নিরাপদে ইনস্টল করুন (কোনো ব্লকিং ছাড়াই)'
                  : 'সরাসরি ফোনের হোম স্ক্রিনে অফিসিয়াল অ্যাপ সেভ করুন'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <button
              onClick={handleInstallClick}
              className="bg-[#FFCC00] hover:bg-yellow-400 text-black text-xs font-black px-3 py-1.5 rounded-lg shadow flex items-center gap-1 transition-transform active:scale-95"
            >
              <Download size={13} strokeWidth={2.5} />
              {isInstallable ? 'ইনস্টল' : 'অ্যাপ নিন'}
            </button>

            <button
              onClick={() => setDismissed(true)}
              className="text-gray-400 hover:text-white p-1"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        </div>
        {GuideModal}
      </>
    );
  }

  // Button variant for Navbar / Header
  return (
    <>
      <button
        onClick={handleInstallClick}
        className={`flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#4f565e] to-[#32373d] hover:from-[#5c646d] hover:to-[#3c4249] border border-white/25 px-3 py-2 text-xs font-bold text-white transition active:scale-95 shadow-sm ${className}`}
        title="11XBDT অ্যাপ ইনস্টল করুন"
      >
        <Download size={14} />
        <span className="hidden sm:inline">অ্যাপ ইনস্টল</span>
        <span className="sm:hidden">App</span>
      </button>
      {GuideModal}
    </>
  );
};
