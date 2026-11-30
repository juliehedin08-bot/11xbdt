import React from 'react';
import { Link } from 'react-router-dom';
import { Mic, User } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { CONFIG } from '../../config';
import { useAppContext } from '../../context/AppContext';
import { AppDownloadTopPopup } from '../common/AppDownloadTopPopup';

const DEFAULT_NEWS_TEXT =
  'দীর্ঘ সময়ের জন্য বিশ্বাস যোগ্য সাইট 11xbdt.live ✅ দ্রুত ও নিরাপদ ডিপোজিট এবং উইথড্র সেবা ২৪/৭ চালু রয়েছে • যেকোনো সহায়তার জন্য অফিসিয়াল হোয়াটসঅ্যাপ সাপোর্টে যোগাযোগ করুন।';

export default function Navbar() {
  const { paymentSettings } = useAppContext();
  const tickerText = paymentSettings.newsTickerText?.trim() || DEFAULT_NEWS_TEXT;
  const loginTargetUrl = CONFIG.OFFICIAL_LOGIN_URL || 'https://11xbdt.live/login';

  return (
    <header className="sticky top-0 z-40 w-full bg-[linear-gradient(180deg,#44474a_0%,#2b2d30_26%,#141618_62%,#060607_100%)] shadow-md">
      <div className="border-b border-[#344352]">
        <div className="container mx-auto px-2 sm:px-4 md:px-6">
          <div className="flex h-[46px] sm:h-[52px] md:h-[56px] items-center justify-between gap-1 sm:gap-2">
            
            <div className="flex items-center shrink-0">
              {/* Brand Logo */}
              <a href="/" className="flex items-center hover:opacity-95 transition-opacity">
                <BrandLogo className="h-7 sm:h-9 md:h-10 w-auto max-w-[115px] sm:max-w-[200px] md:max-w-[260px]" />
              </a>
            </div>

            {/* Action Buttons (Compact 5s Download Icon + Sign up & Login) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <AppDownloadTopPopup />
              <Link
                to="/register"
                className="bg-gradient-to-b from-[#66696e] via-[#44474b] to-[#27292c] hover:from-[#72767b] hover:to-[#323539] text-white border border-black/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] px-3 py-1.5 sm:px-5 sm:py-1.5 md:px-6 md:py-1.5 rounded-[4px] text-xs sm:text-[13px] font-bold tracking-wide transition-all whitespace-nowrap active:scale-95"
              >
                Sign up
              </Link>
              <a
                href={loginTargetUrl}
                className="bg-gradient-to-b from-[#f02626] via-[#d91616] to-[#b00b0b] hover:from-[#f83434] hover:to-[#c21010] text-white border border-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] px-3 py-1.5 sm:px-5 sm:py-1.5 md:px-6 md:py-1.5 rounded-[4px] text-xs sm:text-[13px] font-bold tracking-wide transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap active:scale-95"
              >
                <User className="w-3.5 h-3.5 fill-white text-white shrink-0" />
                <span>Login</span>
              </a>
            </div>
            
          </div>
        </div>
      </div>

      {/* News Ticker Bar directly below Header */}
      <div className="w-full bg-[#243340] border-b border-[#162029] h-6 sm:h-7 flex items-center overflow-hidden">
        <div className="container mx-auto px-0 sm:px-4 md:px-6 h-full flex items-center overflow-hidden">
          {/* Left "News" Label with Mic Icon & Angled Chevron Divider */}
          <div className="relative h-full bg-[#243340] pl-2.5 pr-4 sm:pl-2 sm:pr-5 flex items-center gap-1.5 shrink-0 z-10 select-none">
            <Mic className="w-3.5 h-3.5 text-slate-200 shrink-0" strokeWidth={2} />
            <span className="text-white text-[11px] sm:text-xs font-semibold tracking-wide">
              News
            </span>
            {/* Subtle angled chevron divider matching reference */}
            <svg
              viewBox="0 0 12 32"
              className="absolute right-0 top-0 h-full w-3 text-[#415769] pointer-events-none"
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                d="M1 0 L10 16 L1 32"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
          </div>

          {/* Scrolling Marquee Text */}
          <div className="flex-1 h-full overflow-hidden flex items-center">
            <div className="animate-ticker flex items-center whitespace-nowrap text-white text-[11px] sm:text-xs font-medium">
              <span className="pr-14 sm:pr-20">{tickerText}</span>
              <span className="pr-14 sm:pr-20" aria-hidden="true">{tickerText}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
