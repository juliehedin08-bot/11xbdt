import React from 'react';

export function DepositPiggyIcon() {
  return (
    <svg viewBox="0 0 32 30" className="w-[26px] h-[24px] overflow-visible" aria-hidden="true">
      {/* Curly tail on left */}
      <path
        d="M6.5 18.2 C4.2 18.2 3.8 16.0 5.3 15.2 C6.4 14.6 7.0 15.7 6.1 16.4"
        fill="none"
        stroke="#9fd87d"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Back leg */}
      <rect x="9.5" y="23.5" width="3.1" height="4.2" rx="1.4" fill="#9fd87d" />
      {/* Front leg */}
      <rect x="19.0" y="23.5" width="3.1" height="4.2" rx="1.4" fill="#9fd87d" />
      {/* Main piggy body */}
      <ellipse cx="15.8" cy="19.2" rx="9.2" ry="6.7" fill="#bce69f" />
      {/* Subtle lower belly shade */}
      <path
        d="M7.4 20.6 C8.8 24.1 12.1 25.8 16.2 25.8 C20.3 25.8 23.3 24.0 24.4 20.8 C22.0 23.2 19.0 24.2 15.8 24.2 C12.4 24.2 9.4 23.0 7.4 20.6 Z"
        fill="#a3dc82"
      />
      {/* Snout on right */}
      <rect x="23.4" y="17.2" width="3.4" height="4.3" rx="1.5" fill="#a8df88" />
      <line x1="25.1" y1="18.5" x2="25.1" y2="20.2" stroke="#2c6b3d" strokeWidth="0.9" strokeLinecap="round" />
      {/* Ear on top-right */}
      <path d="M19.8 13.6 L22.7 11.4 L22.4 15.0 Z" fill="#a8df88" />
      {/* Eye */}
      <circle cx="21.4" cy="17.1" r="1.05" fill="#1e532e" />
      {/* Dark coin slot on top */}
      <path d="M11.6 13.2 Q15.3 12.5 18.8 13.3" stroke="#1b4d2b" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {/* Peach/coral % coin dropping into slot */}
      <circle cx="15.1" cy="7.9" r="5.6" fill="#f09468" stroke="#c86b42" strokeWidth="0.9" />
      <circle cx="13.5" cy="6.4" r="1.05" fill="#3a1e14" />
      <circle cx="16.7" cy="9.4" r="1.05" fill="#3a1e14" />
      <line x1="16.9" y1="5.8" x2="13.3" y2="10.0" stroke="#3a1e14" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

export function WithdrawCashIcon() {
  return (
    <svg viewBox="0 0 32 30" className="w-[26px] h-[24px] overflow-visible" aria-hidden="true">
      {/* Cream angled ATM dispenser slot */}
      <g transform="translate(13.5, 11.5) rotate(-42)">
        <rect x="-7.5" y="-3.2" width="15" height="6.4" rx="2.6" fill="#f5e6d3" />
        <rect x="-5.4" y="-1.4" width="10.8" height="2.8" rx="1.2" fill="#4f1220" />
      </g>
      {/* Red banknote coming out downward-right */}
      <g transform="translate(17.5, 16.0) rotate(48)">
        <rect x="-5.0" y="-6.2" width="10.2" height="12.2" rx="1.4" fill="#df2b45" />
        <rect x="-3.4" y="-4.3" width="7.0" height="8.6" rx="0.8" fill="none" stroke="#f48b99" strokeWidth="0.9" />
        <circle cx="0.1" cy="0.1" r="1.8" fill="#f48b99" />
      </g>
      {/* Cyan downward-left arrow */}
      <path
        d="M11.6 15.8 L9.1 18.4 L7.7 17.0 L7.6 21.8 L12.4 21.7 L11.0 20.3 L13.5 17.7 Z"
        fill="#53d4df"
        stroke="#279aa6"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
