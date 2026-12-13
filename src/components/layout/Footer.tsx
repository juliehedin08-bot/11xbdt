import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isRegisterStyleRoute } from '../../utils/affiliateLinks';

const FOOTER_ROW_1 = [
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms and Conditions', to: '/terms' },
  { label: 'Rules and Regulations', to: '/rules' },
  { label: 'Casino Rules', to: '/casino-rules' },
];

const FOOTER_ROW_2 = [
  { label: 'KYC', to: '/kyc' },
  { label: 'Responsible Gaming', to: '/responsible-gaming' },
  { label: 'About Us', to: '/about' },
  { label: 'Self-Exclusion Policy', to: '/self-exclusion' },
  { label: 'Underage Policy', to: '/underage-policy' },
];

const FOOTER_ROW_3 = [
  { label: 'Contact', to: '/contact' },
  { label: 'Admin', to: '/admin' },
];

export default function Footer() {
  const { pathname } = useLocation();
  const isRegisterPage = isRegisterStyleRoute(pathname);

  const footerBgClass = isRegisterPage
    ? 'bg-[#FFBA15] border-t border-black/10'
    : 'bg-white border-t border-slate-200/80';

  const rowTextClass = isRegisterPage ? 'text-[#18181b]' : 'text-[#2c3e50]';
  const linkClass = isRegisterPage
    ? 'underline underline-offset-2 decoration-black/70 hover:text-black transition-colors whitespace-nowrap'
    : 'underline underline-offset-2 decoration-[#475569]/80 hover:text-black transition-colors whitespace-nowrap';
  const dividerClass = isRegisterPage
    ? 'text-black/45 mx-1.5 sm:mx-2 select-none'
    : 'text-slate-400 mx-1.5 sm:mx-2 select-none';

  const paddingBottomClass = isRegisterPage ? 'pb-6 md:pb-8' : 'pb-[72px] md:pb-8';

  return (
    <footer className={`${footerBgClass} mt-auto ${paddingBottomClass} pt-5 md:pt-7`}>
      <div className="container mx-auto px-3 md:px-6 max-w-3xl">
        {/* Row 1 */}
        <div className={`flex flex-wrap items-center justify-center gap-y-1.5 text-[11px] sm:text-xs font-medium ${rowTextClass}`}>
          {FOOTER_ROW_1.map((item) => (
            <React.Fragment key={item.to}>
              <Link to={item.to} className={linkClass}>
                {item.label}
              </Link>
              <span className={dividerClass}>|</span>
            </React.Fragment>
          ))}
        </div>

        {/* Row 2 */}
        <div className={`flex flex-wrap items-center justify-center gap-y-1.5 mt-1.5 sm:mt-2 text-[11px] sm:text-xs font-medium ${rowTextClass}`}>
          {FOOTER_ROW_2.map((item) => (
            <React.Fragment key={item.to}>
              <Link to={item.to} className={linkClass}>
                {item.label}
              </Link>
              <span className={dividerClass}>|</span>
            </React.Fragment>
          ))}
        </div>

        {/* Row 3: Contact & Admin */}
        <div className={`flex flex-wrap items-center justify-center gap-y-1.5 mt-1.5 sm:mt-2 text-[11px] sm:text-xs font-medium ${rowTextClass}`}>
          {FOOTER_ROW_3.map((item, idx) => (
            <React.Fragment key={item.to}>
              <Link to={item.to} className={linkClass}>
                {item.label}
              </Link>
              {idx < FOOTER_ROW_3.length - 1 && (
                <span className={dividerClass}>|</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </footer>
  );
}
