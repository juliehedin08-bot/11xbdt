import React from 'react';

// Exact official logo images uploaded by user
export const BKASH_LOGO_SRC = '/assets/aistudio/bKash-Logo_ab31d84a.png';
export const NAGAD_LOGO_SRC = '/assets/aistudio/1725618898nagad-vertical-logo-png_82006dfa.png';
export const ROCKET_LOGO_SRC = '/assets/aistudio/images__6__0f244732.jfif';
export const UPAY_LOGO_SRC = '/assets/aistudio/upay-logo-mobile-banking-app-icon-transparent-background-free-png_16300fe2.webp';

interface GatewayLogoProps {
  gateway: 'bkash' | 'nagad' | 'rocket' | 'bank' | 'upay' | string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showShadow?: boolean;
}

export const BKashLogo: React.FC<{ sizeClass?: string; className?: string }> = ({ 
  sizeClass = 'w-12 h-12', 
  className = '' 
}) => (
  <div className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-xl bg-[#E2136E] p-0.5 shadow-md ${sizeClass} ${className}`}>
    <img 
      src={BKASH_LOGO_SRC} 
      alt="bKash" 
      className="w-full h-full object-cover rounded-lg"
      loading="eager"
    />
  </div>
);

export const NagadLogo: React.FC<{ sizeClass?: string; className?: string }> = ({ 
  sizeClass = 'w-12 h-12', 
  className = '' 
}) => (
  <div className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-xl bg-white p-1 shadow-md border border-gray-100 ${sizeClass} ${className}`}>
    <img 
      src={NAGAD_LOGO_SRC} 
      alt="Nagad" 
      className="w-full h-full object-contain"
      loading="eager"
    />
  </div>
);

export const RocketLogo: React.FC<{ sizeClass?: string; className?: string }> = ({ 
  sizeClass = 'w-12 h-12', 
  className = '' 
}) => (
  <div className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-xl bg-[#8C3494] shadow-md ${sizeClass} ${className}`}>
    <img 
      src={ROCKET_LOGO_SRC} 
      alt="Rocket" 
      className="w-full h-full object-cover"
      loading="eager"
    />
  </div>
);

export const UpayLogo: React.FC<{ sizeClass?: string; className?: string }> = ({ 
  sizeClass = 'w-12 h-12', 
  className = '' 
}) => (
  <div className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-xl bg-[#EAEDF2] shadow-md ${sizeClass} ${className}`}>
    <img 
      src={UPAY_LOGO_SRC} 
      alt="Upay" 
      className="w-full h-full object-cover"
      loading="eager"
    />
  </div>
);

export const BankLogo: React.FC<{ sizeClass?: string; className?: string }> = ({ 
  sizeClass = 'w-12 h-12', 
  className = '' 
}) => (
  <div className={`relative flex items-center justify-center shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 shadow-md ${sizeClass} ${className}`}>
    <svg viewBox="0 0 100 100" className="w-full h-full p-1.5" fill="none">
      <defs>
        <linearGradient id="gold-pillar" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#FDE047" />
          <stop offset="0.5" stopColor="#FEF08A" />
          <stop offset="1" stopColor="#EAB308" />
        </linearGradient>
      </defs>
      {/* Pediment Triangular Roof */}
      <polygon points="50,16 18,34 82,34" fill="url(#gold-pillar)" />
      {/* Roof Base Architrave */}
      <rect x="20" y="35" width="60" height="4" rx="1.5" fill="#FFFFFF" />
      {/* Neoclassical Pillars */}
      <rect x="24" y="41" width="7" height="25" rx="1.5" fill="#FFFFFF" />
      <rect x="38" y="41" width="7" height="25" rx="1.5" fill="#FFFFFF" />
      <rect x="55" y="41" width="7" height="25" rx="1.5" fill="#FFFFFF" />
      <rect x="69" y="41" width="7" height="25" rx="1.5" fill="#FFFFFF" />
      {/* Foundation Base */}
      <rect x="18" y="68" width="64" height="6" rx="1.5" fill="url(#gold-pillar)" />
      <rect x="15" y="75" width="70" height="3" rx="1" fill="#FFFFFF" />
      {/* Brand Text */}
      <text x="50" y="93" textAnchor="middle" fill="#E6FFFA" fontSize="13" fontWeight="900" letterSpacing="1" fontFamily="system-ui, sans-serif">
        BANK
      </text>
    </svg>
  </div>
);

export const GatewayLogo: React.FC<GatewayLogoProps> = ({ 
  gateway, 
  size = 'md', 
  className = '',
  showShadow = true 
}) => {
  const sizeMap = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20',
  };

  const sizeClass = sizeMap[size] || sizeMap.md;
  const shadowClass = showShadow ? 'shadow-md' : '';

  switch (gateway.toLowerCase()) {
    case 'bkash':
      return <BKashLogo sizeClass={sizeClass} className={`${shadowClass} ${className}`} />;
    case 'nagad':
      return <NagadLogo sizeClass={sizeClass} className={`${shadowClass} ${className}`} />;
    case 'rocket':
      return <RocketLogo sizeClass={sizeClass} className={`${shadowClass} ${className}`} />;
    case 'bank':
    case 'bank deposit':
    case 'bank transfer':
      return <BankLogo sizeClass={sizeClass} className={`${shadowClass} ${className}`} />;
    case 'upay':
      return <UpayLogo sizeClass={sizeClass} className={`${shadowClass} ${className}`} />;
    default:
      return (
        <div className={`rounded-xl bg-gray-800 text-white font-bold flex items-center justify-center ${sizeClass} ${className}`}>
          {gateway.slice(0, 2).toUpperCase()}
        </div>
      );
  }
};
