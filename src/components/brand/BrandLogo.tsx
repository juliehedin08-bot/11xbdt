import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';

interface BrandLogoProps {
  className?: string;
  showSubtitle?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ 
  className = "h-11 sm:h-13 md:h-15 w-auto",
}) => {
  const { paymentSettings } = useAppContext();
  const [imgError, setImgError] = useState(false);

  const customLogo = paymentSettings?.logoVersion === 'v2_11xbdt' ? paymentSettings?.logoUrl : '';

  if (customLogo && !imgError) {
    return (
      <div className="inline-flex items-center select-none">
        <img 
          src={customLogo} 
          alt="11XBDT" 
          className={`${className} object-contain`} 
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div className="inline-flex items-center select-none">
      {/* 11XBDT 3D Metallic Gold & Red Swoosh Logo */}
      <svg 
        viewBox="0 0 420 125" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} overflow-visible`}
        role="img"
        aria-label="11XBDT"
      >
        <defs>
          {/* Brushed 3D Gold Face Gradient */}
          <linearGradient id="bdtGoldFace" x1="0%" y1="0%" x2="15%" y2="100%">
            <stop offset="0%" stopColor="#FFF99E" />
            <stop offset="20%" stopColor="#FFE142" />
            <stop offset="45%" stopColor="#F0AE00" />
            <stop offset="60%" stopColor="#FFD83B" />
            <stop offset="82%" stopColor="#D99000" />
            <stop offset="100%" stopColor="#9E5B00" />
          </linearGradient>

          {/* Bright Gold Rim / Bevel Gradient */}
          <linearGradient id="bdtGoldBevel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="25%" stopColor="#FFF078" />
            <stop offset="55%" stopColor="#E69E00" />
            <stop offset="80%" stopColor="#FFF282" />
            <stop offset="100%" stopColor="#8C4A00" />
          </linearGradient>

          {/* 3D Dark Bronze Extrusion Gradient */}
          <linearGradient id="bdtBronze3D" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6E3900" />
            <stop offset="50%" stopColor="#452100" />
            <stop offset="100%" stopColor="#240E00" />
          </linearGradient>

          {/* Deep Ruby Red Fill for X */}
          <linearGradient id="bdtCrimsonRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF2E2E" />
            <stop offset="35%" stopColor="#E00000" />
            <stop offset="70%" stopColor="#A80000" />
            <stop offset="100%" stopColor="#5E0000" />
          </linearGradient>

          {/* Swoosh Red Inner Ribbon */}
          <linearGradient id="bdtSwooshRed" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9E0000" />
            <stop offset="35%" stopColor="#FF1A1A" />
            <stop offset="70%" stopColor="#D60000" />
            <stop offset="100%" stopColor="#FF3B3B" />
          </linearGradient>

          {/* Drop Shadow Filter for 3D Pop */}
          <filter id="bdtLogoShadow" x="-10%" y="-15%" width="125%" height="135%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#000000" floodOpacity="0.65" />
          </filter>
        </defs>

        <g filter="url(#bdtLogoShadow)">
          {/* ==================== "11" (LEFT) ==================== */}
          {/* First "1" - 3D Extrusion */}
          <polygon 
            points="44,27 76,22 57,103 25,103 40,44 23,46 21,40" 
            fill="url(#bdtBronze3D)" 
            transform="translate(6, 5)"
          />
          {/* First "1" - Outer Gold Bevel */}
          <polygon 
            points="44,27 76,22 57,103 25,103 40,44 20,46 31,34" 
            fill="url(#bdtGoldBevel)" 
            stroke="#592D00"
            strokeWidth="1"
          />
          {/* First "1" - Brushed Gold Inner Face */}
          <polygon 
            points="46,30 71,26 53,99 29,99 44,40 25,42 33,33" 
            fill="url(#bdtGoldFace)" 
          />

          {/* Second "1" - 3D Extrusion */}
          <polygon 
            points="92,24 124,19 105,103 73,103 88,41 71,43 69,37" 
            fill="url(#bdtBronze3D)" 
            transform="translate(6, 5)"
          />
          {/* Second "1" - Outer Gold Bevel */}
          <polygon 
            points="92,24 124,19 105,103 73,103 88,41 68,43 79,31" 
            fill="url(#bdtGoldBevel)" 
            stroke="#592D00"
            strokeWidth="1"
          />
          {/* Second "1" - Brushed Gold Inner Face */}
          <polygon 
            points="94,27 119,23 101,99 77,99 92,37 73,39 81,30" 
            fill="url(#bdtGoldFace)" 
          />

          {/* ==================== "BDT" (RIGHT) ==================== */}
          <g transform="skewX(-13) translate(236, 36)">
            {/* 3D Extrusion Layer for BDT */}
            <text
              x="5"
              y="67"
              fontFamily="'Montserrat', 'Arial Black', 'Impact', sans-serif"
              fontSize="74"
              fontWeight="900"
              letterSpacing="1"
              fill="url(#bdtBronze3D)"
              stroke="#2B1200"
              strokeWidth="6"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              BDT
            </text>

            {/* Mid 3D Extrusion Layer */}
            <text
              x="2.5"
              y="64.5"
              fontFamily="'Montserrat', 'Arial Black', 'Impact', sans-serif"
              fontSize="74"
              fontWeight="900"
              letterSpacing="1"
              fill="#5C2D00"
              stroke="#472100"
              strokeWidth="4"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              BDT
            </text>

            {/* Gold Bevel Outline */}
            <text
              x="0"
              y="62"
              fontFamily="'Montserrat', 'Arial Black', 'Impact', sans-serif"
              fontSize="74"
              fontWeight="900"
              letterSpacing="1"
              fill="url(#bdtGoldFace)"
              stroke="url(#bdtGoldBevel)"
              strokeWidth="2.2"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              BDT
            </text>

            {/* Inner Brushed Gold Face */}
            <text
              x="0"
              y="62"
              fontFamily="'Montserrat', 'Arial Black', 'Impact', sans-serif"
              fontSize="74"
              fontWeight="900"
              letterSpacing="1"
              fill="url(#bdtGoldFace)"
            >
              BDT
            </text>
          </g>

          {/* ==================== "X" WITH SWOOSH (CENTER) ==================== */}
          {/* 1. Top-Left to Bottom-Right Bar of X - 3D Extrusion */}
          <polygon 
            points="132,20 175,19 228,103 185,103" 
            fill="url(#bdtBronze3D)" 
            transform="translate(6, 5)"
          />
          {/* Top-Left to Bottom-Right Bar of X - Gold Frame */}
          <polygon 
            points="132,20 175,19 228,103 185,103" 
            fill="url(#bdtGoldBevel)" 
            stroke="#4A2200"
            strokeWidth="1"
          />
          {/* Top-Left to Bottom-Right Bar of X - Crimson Red Core */}
          <polygon 
            points="140,24 169,24 219,99 191,99" 
            fill="url(#bdtCrimsonRed)" 
          />
          {/* Red Core Gloss Highlight */}
          <polygon 
            points="142,25 167,25 188,58 164,58" 
            fill="#FF6B6B" 
            opacity="0.25" 
          />

          {/* 2. Dynamic Sweeping Swoosh Bar of X (Bottom-Left to Top-Right) */}
          {/* 3D Dark Extrusion under Swoosh */}
          <path 
            d="M 102,118 C 142,74 198,30 288,8 C 235,34 185,72 146,105 L 102,118 Z" 
            fill="url(#bdtBronze3D)" 
            transform="translate(5, 5)"
          />
          {/* Outer Gold Swoosh Blade */}
          <path 
            d="M 98,119 C 138,72 198,26 292,6 C 242,32 194,68 150,104 L 98,119 Z" 
            fill="url(#bdtGoldBevel)" 
            stroke="#522600"
            strokeWidth="1"
          />
          {/* Inner Gold Face on Swoosh */}
          <path 
            d="M 104,115 C 143,71 201,28 286,8 C 238,33 190,68 147,102 L 104,115 Z" 
            fill="url(#bdtGoldFace)" 
          />
          {/* Crimson Red Swoosh Channel inside the Blade */}
          <path 
            d="M 114,108 C 150,69 204,30 278,11 C 236,32 188,63 138,99 L 114,108 Z" 
            fill="url(#bdtSwooshRed)" 
          />
          {/* Lower Golden Edge Ribbon of the Swoosh */}
          <path 
            d="M 103,116 C 145,76 198,38 275,13 C 232,38 188,71 148,102 L 103,116 Z" 
            fill="url(#bdtGoldFace)" 
          />

          {/* Specular Star / Glint Highlights */}
          <ellipse cx="140" cy="96" rx="14" ry="3" transform="rotate(-35 140 96)" fill="#FFFFFF" opacity="0.75" />
          <ellipse cx="238" cy="24" rx="18" ry="2.5" transform="rotate(-22 238 24)" fill="#FFFDE0" opacity="0.8" />
        </g>
      </svg>
    </div>
  );
};

export default BrandLogo;
