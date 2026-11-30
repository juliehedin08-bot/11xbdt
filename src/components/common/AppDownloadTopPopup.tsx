import React, { useState, useEffect } from 'react';
import { Download, Smartphone, X, ShieldCheck, ExternalLink } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const AppDownloadTopPopup: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isInAppBrowser, install } = usePWAInstall();
  const [visible, setVisible] = useState(true);
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Auto-hide after 5 seconds (paused if guide modal is open)
  useEffect(() => {
    if (!visible || isInstalled || showGuideModal) return;

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [visible, isInstalled, showGuideModal]);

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

  if (isInstalled || (!visible && !showGuideModal)) {
    return null;
  }

  return (
    <>
      {visible && (
        <button
          type="button"
          onClick={handleInstallClick}
          aria-label="এপ ডাউনলোড করুন"
          title="এপ ডাউনলোড করুন"
          className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-[4px] bg-[linear-gradient(180deg,#2a2618_0%,#141416_100%)] hover:brightness-110 border border-[#FFCC00]/75 flex items-center justify-center shadow-[0_0_8px_rgba(255,204,0,0.28)] overflow-hidden transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFCC00]" strokeWidth={2.5} />

          {/* 5-second auto-dismiss indicator line */}
          {!showGuideModal && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10 overflow-hidden">
              <span className="block h-full bg-[#FFCC00] animate-app-popup-timer" />
            </span>
          )}
        </button>
      )}

      {/* Install Guide Modal fallback (matches previous PWA install flow) */}
      {showGuideModal && (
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
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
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
                  <li>Chrome-এ পেজটি খোলার পর ডাউনলোড আইকনে চাপ দিলেই ১ ক্লিকে ইনস্টল হয়ে যাবে!</li>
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
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    setShowGuideModal(false);
                  }}
                  className="flex-1 rounded-xl bg-white/10 hover:bg-white/20 py-2.5 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink size={13} />
                  লিঙ্ক কপি করুন
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="flex-1 rounded-xl bg-[#1f2c37] hover:bg-[#2d4050] py-2.5 text-xs font-bold text-white shadow cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
