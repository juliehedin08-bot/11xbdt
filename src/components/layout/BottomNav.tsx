import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CONFIG } from '../../config';
import { DepositPiggyIcon, WithdrawCashIcon } from '../common/NavActionIcons';

function GamesChipIcon() {
  return (
    <svg viewBox="0 0 64 64" className="w-[52px] h-[52px] drop-shadow-md" aria-hidden="true">
      {/* Outer dark border */}
      <circle cx="32" cy="32" r="30" fill="#1b140d" />
      {/* Cream outer chip rim */}
      <circle cx="32" cy="32" r="28" fill="#ebd6a7" />
      {/* Dark radial chip notches */}
      <g stroke="#2a190c" strokeWidth="5.5" strokeDasharray="5.2 6.8">
        <circle cx="32" cy="32" r="25" fill="none" />
      </g>
      {/* Inner gold border */}
      <circle cx="32" cy="32" r="21" fill="#b48436" />
      {/* Inner dark velvet circle */}
      <circle cx="32" cy="32" r="19" fill="#231a12" />

      {/* Left playing card */}
      <g transform="translate(15, 16) rotate(-14)">
        <rect x="0" y="0" width="13" height="17" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.6" />
        <text x="2.5" y="6.5" fontSize="5" fontWeight="bold" fill="#111827">A</text>
        <path d="M6.5 8.5 C5 10.5 4 11.5 4 12.6 A1.4 1.4 0 0 0 6.5 13.5 A1.4 1.4 0 0 0 9 12.6 C9 11.5 8 10.5 6.5 8.5 Z" fill="#111827" />
      </g>

      {/* Right playing card */}
      <g transform="translate(26, 14) rotate(8)">
        <rect x="0" y="0" width="13" height="17" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.6" />
        <text x="2.5" y="6.5" fontSize="5" fontWeight="bold" fill="#dc2626">K</text>
        <path d="M6.5 13.2 L4.2 10.7 A1.5 1.5 0 0 1 6.5 8.9 A1.5 1.5 0 0 1 8.8 10.7 Z" fill="#dc2626" />
      </g>

      {/* White Dice on right */}
      <g transform="translate(36, 25) rotate(12)">
        <rect x="0" y="0" width="10" height="10" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
        <circle cx="3" cy="3" r="1" fill="#111827" />
        <circle cx="7" cy="3" r="1" fill="#111827" />
        <circle cx="5" cy="5" r="1" fill="#111827" />
        <circle cx="3" cy="7" r="1" fill="#111827" />
        <circle cx="7" cy="7" r="1" fill="#111827" />
      </g>

      {/* Bottom dark banner arc for Games label */}
      <rect x="13" y="38.5" width="38" height="10" rx="4" fill="#111827" fillOpacity="0.88" />
      <text
        x="32"
        y="46"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        fill="#ffffff"
        fontFamily="system-ui, sans-serif"
      >
        Games
      </text>
    </svg>
  );
}

function InPlayClockIcon() {
  return (
    <svg width="18" height="19" viewBox="0 0 20 21" aria-hidden="true">
      <path
        d="M10 18.944c1.94 0 3.592-.718 4.953-2.154 1.362-1.436 2.042-3.165 2.042-5.189 0-2.023-.68-3.744-2.042-5.164-1.361-1.42-3.012-2.13-4.953-2.13-1.94 0-3.592.71-4.953 2.13-1.362 1.42-2.042 3.141-2.042 5.164 0 2.024.68 3.753 2.042 5.19 1.361 1.435 3.012 2.153 4.953 2.153zm0-16.741c2.504 0 4.632.922 6.385 2.766 1.753 1.843 2.63 4.054 2.63 6.632 0 2.579-.877 4.79-2.63 6.633C14.632 20.078 12.504 21 10 21s-4.632-.922-6.385-2.766C1.862 16.39.985 14.18.985 11.601c0-2.578.877-4.789 2.63-6.632C5.368 3.125 7.496 2.203 10 2.203zm.516 4.21v5.482l3.991 2.448-.751 1.272-4.742-2.937V6.413h1.502z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}

function HomeHouseIcon() {
  return (
    <svg width="22" height="18" viewBox="0 0 24 19" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M20.574 10.945v7.107c0 .52-.43.948-.952.948h-5.717v-5.686h-3.81V19H4.378c-.52 0-.952-.43-.952-.948v-7.107c0-.03.015-.06.015-.088L12 3.837l8.56 7.02c.014.03.014.06.014.088zm3.32-1.02l-.923 1.094c-.074.088-.193.148-.312.162h-.044c-.12 0-.224-.03-.313-.103L12 2.535 1.7 11.08c-.105.073-.224.117-.358.102-.12-.014-.238-.074-.313-.163L.105 9.923c-.163-.193-.134-.504.06-.666L10.87.388c.624-.518 1.636-.518 2.26 0l3.633 3.02V.523c0-.267.21-.474.477-.474h2.858c.268 0 .476.207.476.474v6.04l3.26 2.696c.194.162.223.473.06.666z"
      />
    </svg>
  );
}

function AccountCircleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M10 0c2.756 0 5.112.978 7.067 2.933C19.022 4.888 20 7.243 20 10c0 2.756-.978 5.112-2.933 7.067C15.112 19.022 12.757 20 10 20c-2.756 0-5.112-.978-7.067-2.933C.978 15.112 0 12.757 0 10c0-2.756.978-5.112 2.933-7.067C4.888.978 7.243 0 10 0zm0 19.183c2.82 0 5.16-1.106 7.02-3.318-1.38-.544-2.87-1.057-4.472-1.538-.096-.064-.144-.24-.144-.53 0-.223.112-.592.336-1.105.16-.32.305-.833.433-1.538.32-.385.545-.898.673-1.54.096-.576.096-1.024 0-1.345-.032-.033-.048-.065-.048-.097-.096-.32-.048-.93.144-1.827.16-.833-.08-1.667-.72-2.5-.61-.833-1.54-1.282-2.79-1.346h-.865c-1.25.096-2.18.545-2.788 1.346-.642.833-.883 1.667-.722 2.5.192.898.24 1.507.144 1.827v.096c-.128.384-.144.833-.048 1.345.16.673.384 1.202.673 1.587.128.64.272 1.138.433 1.49.128.257.192.64.192 1.154 0 .257-.048.417-.144.48-1.603.45-3.045.962-4.327 1.54 1.828 2.21 4.167 3.317 7.02 3.317z"
      />
    </svg>
  );
}

export default function BottomNav() {
  const { pathname } = useLocation();
  const isProxied =
    typeof window !== 'undefined' &&
    Boolean((window as Window & { __XYZ_PROXY_ACTIVE__?: boolean }).__XYZ_PROXY_ACTIVE__);

  const inPlayUrl = isProxied
    ? '/user/sports/live-matches'
    : CONFIG.LIVE_CRICKET_URL || 'https://11xbdt.live/login';
  const accountUrl = isProxied
    ? '/user/navpage'
    : CONFIG.MAIN_SITE_URL || 'https://11xbdt.live/';

  const isHome = pathname === '/';
  const isDeposit = pathname === '/deposit';
  const isWithdraw = pathname === '/withdraw';

  return (
    <nav
      aria-label="Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 h-[59px] bg-[#1f2c37] border-t border-[#324656] z-50 grid grid-cols-6 items-stretch pb-safe shadow-[0_-4px_14px_rgba(0,0,0,0.45)]"
    >
      {/* 1. Games (Protruding Casino Chip on Far Left) */}
      <Link
        to="/"
        aria-label="Games"
        className="relative flex items-center justify-center text-white hover:opacity-95 transition-opacity select-none"
      >
        <div className="relative -top-2.5 bg-[#1f2c37] rounded-full p-[2px] border border-[#324656] shadow-[0_-2px_8px_rgba(0,0,0,0.4)]">
          <GamesChipIcon />
        </div>
      </Link>

      {/* 2. Deposit (Matches Home #148035 Piggy Bank Button) */}
      <Link
        to="/deposit"
        className={`flex flex-col items-center justify-center gap-[2px] py-[6px] bg-[#148035] text-white no-underline hover:brightness-110 active:brightness-95 transition-all select-none ${
          isDeposit ? 'brightness-110 ring-1 ring-inset ring-white/40' : ''
        }`}
      >
        <span className="h-[24px] flex items-center justify-center">
          <DepositPiggyIcon />
        </span>
        <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
          Deposit
        </span>
      </Link>

      {/* 3. In-Play */}
      <a
        href={inPlayUrl}
        className="flex flex-col items-center justify-center gap-[2px] py-[6px] text-white/95 hover:bg-[#2a3b49] hover:text-white transition-colors no-underline select-none"
      >
        <span className="h-[24px] flex items-center justify-center">
          <InPlayClockIcon />
        </span>
        <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
          In-Play
        </span>
      </a>

      {/* 4. Home */}
      <Link
        to="/"
        className={`flex flex-col items-center justify-center gap-[2px] py-[6px] transition-colors no-underline select-none ${
          isHome
            ? 'bg-[#3c5466] text-white font-semibold'
            : 'bg-[#2a3947] text-white/95 hover:bg-[#344657] hover:text-white'
        }`}
      >
        <span className="h-[24px] flex items-center justify-center">
          <HomeHouseIcon />
        </span>
        <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
          Home
        </span>
      </Link>

      {/* 5. Withdraw (Matches Home #801436 ATM Cash Button) */}
      <Link
        to="/withdraw"
        className={`flex flex-col items-center justify-center gap-[2px] py-[6px] bg-[#801436] text-white no-underline hover:brightness-110 active:brightness-95 transition-all select-none ${
          isWithdraw ? 'brightness-110 ring-1 ring-inset ring-white/40' : ''
        }`}
      >
        <span className="h-[24px] flex items-center justify-center">
          <WithdrawCashIcon />
        </span>
        <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
          Withdraw
        </span>
      </Link>

      {/* 6. Account */}
      <a
        href={accountUrl}
        className="flex flex-col items-center justify-center gap-[2px] py-[6px] text-white/95 hover:bg-[#2a3b49] hover:text-white transition-colors no-underline select-none"
      >
        <span className="h-[24px] flex items-center justify-center">
          <AccountCircleIcon />
        </span>
        <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
          Account
        </span>
      </a>
    </nav>
  );
}
