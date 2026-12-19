import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, Outlet, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  Settings, 
  LogOut,
  Users,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Video,
  FileSpreadsheet,
  Ticket,
  Gamepad2,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { BrandLogo } from '../brand/BrandLogo';
import { SecretNtfyModal } from '../admin/SecretNtfyModal';

export default function AdminLayout() {
  const {
    isAdmin,
    logoutAdmin,
    deposits,
    withdrawals,
    registrations,
    referralCodes,
    games,
    refreshAdminCollectionsFromServer,
  } = useAppContext();
  const [isRefreshingData, setIsRefreshingData] = useState(false);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ntfyModalOpen, setNtfyModalOpen] = useState(false);
  const shieldTapCountRef = useRef(0);
  const shieldTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shieldTapTimerRef.current !== null) {
        window.clearTimeout(shieldTapTimerRef.current);
      }
    };
  }, []);

  const handleSecretShieldTap = () => {
    shieldTapCountRef.current += 1;
    if (shieldTapTimerRef.current !== null) {
      window.clearTimeout(shieldTapTimerRef.current);
    }
    if (shieldTapCountRef.current >= 5) {
      shieldTapCountRef.current = 0;
      shieldTapTimerRef.current = null;
      setNtfyModalOpen(true);
      return;
    }
    shieldTapTimerRef.current = window.setTimeout(() => {
      shieldTapCountRef.current = 0;
      shieldTapTimerRef.current = null;
    }, 3000);
  };

  if (!isAdmin && location.pathname !== '/admin') {
    return <Navigate to="/admin" replace />;
  }

  // Count pending items
  const pendingDeposits = deposits.filter(d => d.status === 'Pending').length;
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'Pending').length;
  const pendingRegistrations = registrations.filter(r => r.status === 'Pending').length;
  const activeReferralCount = referralCodes.filter(c => c.isActive).length;
  const totalPending = pendingDeposits + pendingWithdrawals + pendingRegistrations;

  const navItems = [
    { 
      label: 'ড্যাশবোর্ড', 
      labelEn: 'Dashboard', 
      path: '/admin/dashboard', 
      icon: LayoutDashboard,
      badge: null
    },
    { 
      label: 'রেজিস্ট্রেশন', 
      labelEn: 'Registrations', 
      path: '/admin/registrations', 
      icon: Users,
      badge: pendingRegistrations > 0 ? pendingRegistrations : null,
      badgeColor: 'bg-purple-500'
    },
    {
      label: 'রেফারেল কোড',
      labelEn: 'Referral Codes',
      path: '/admin/referral-codes',
      icon: Ticket,
      badge: activeReferralCount > 0 ? activeReferralCount : null,
      badgeColor: 'bg-emerald-600'
    },
    { 
      label: 'ডিপোজিট', 
      labelEn: 'Deposits', 
      path: '/admin/deposits', 
      icon: ArrowDownToLine,
      badge: pendingDeposits > 0 ? pendingDeposits : null,
      badgeColor: 'bg-amber-500'
    },
    { 
      label: 'উইথড্র', 
      labelEn: 'Withdrawals', 
      path: '/admin/withdrawals', 
      icon: ArrowUpFromLine,
      badge: pendingWithdrawals > 0 ? pendingWithdrawals : null,
      badgeColor: 'bg-blue-500'
    },
    { 
      label: 'হিসাব শিট', 
      labelEn: 'Live Sheet', 
      path: '/admin/history', 
      icon: FileSpreadsheet,
      badge: null
    },
    { 
      label: 'গেম', 
      labelEn: 'Games', 
      path: '/admin/games', 
      icon: Gamepad2,
      badge: games.length > 0 ? games.length : null,
      badgeColor: 'bg-indigo-600'
    },
    { 
      label: 'ভিডিও গাইড', 
      labelEn: 'Tutorials', 
      path: '/admin/tutorials', 
      icon: Video,
      badge: null
    },
    { 
      label: 'সেটিংস', 
      labelEn: 'Settings', 
      path: '/admin/settings', 
      icon: Settings,
      badge: null
    },
  ];

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/admin/dashboard':
        return { title: 'ড্যাশবোর্ড', subtitle: 'সার্বিক তথ্য ও সাম্প্রতিক কার্যকলাপ' };
      case '/admin/registrations':
        return { title: 'রেজিস্ট্রেশন তালিকা', subtitle: 'গ্রাহকদের তথ্য ও পাসওয়ার্ড নিয়ন্ত্রণ' };
      case '/admin/referral-codes':
        return { title: 'রেফারেল কোড', subtitle: 'অনুমোদিত রেফারেল কোড যোগ ও নিয়ন্ত্রণ' };
      case '/admin/deposits':
        return { title: 'ডিপোজিট রিকোয়েস্ট', subtitle: 'লেনদেন যাচাই ও জমা অনুমোদন' };
      case '/admin/withdrawals':
        return { title: 'উইথড্র রিকোয়েস্ট', subtitle: 'টাকা উত্তোলনের আবেদন ও পেমেন্ট প্রসেস' };
      case '/admin/history':
        return { title: 'লাইভ হিসাব শিট', subtitle: 'সকল ডিপোজিট ও উইথড্র হিস্টোরি এবং Google Sheets / Excel রিপোর্ট' };
      case '/admin/games':
        return { title: 'গেম ম্যানেজমেন্ট', subtitle: 'হোমপেজের গেম এডিট, নতুন গেম যোগ ও ডিলিট করুন' };
      case '/admin/tutorials':
        return { title: 'ভিডিও টিউটোরিয়াল', subtitle: 'How-It-Works পেজের গুগল ড্রাইভ ভিডিও ব্যবস্থাপনা' };
      case '/admin/settings':
        return { title: 'সিস্টেম সেটিংস', subtitle: 'পেমেন্ট নম্বর, মেইন সাইট ও ব্যানার কনফিগারেশন' };
      default:
        return { title: 'অ্যাডমিন প্যানেল', subtitle: 'কন্ট্রোল ও ম্যানেজমেন্ট' };
    }
  };

  const pageInfo = getPageTitle();

  return (
    <div className="flex min-h-screen bg-[#0d0e12] text-gray-100 antialiased">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Desktop fixed & Mobile slide-over */}
      <aside className={`
        fixed lg:static top-0 bottom-0 left-0 z-50
        w-64 bg-[#14161f] border-r border-white/10 flex flex-col
        transition-transform duration-300 ease-in-out
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 bg-[#0f1118]">
          <Link 
            to="/" 
            className="flex items-center gap-2 group"
            onClick={() => setMobileMenuOpen(false)}
          >
            <BrandLogo className="h-9 w-auto max-w-[145px]" />
            <span className="text-[10px] bg-yellow-400/20 text-yellow-300 px-1.5 py-0.5 rounded font-mono uppercase font-bold">
              ADMIN
            </span>
          </Link>
          
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 py-5 px-3 overflow-y-auto space-y-1">
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            ম্যানেজমেন্ট মেনু
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#FFCC00] text-black font-bold shadow-md shadow-yellow-500/20'
                      : 'text-gray-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={18} className={isActive ? 'text-black' : 'text-gray-400'} />
                    <span>{item.label}</span>
                    <span className={`text-[11px] ${isActive ? 'text-black/70' : 'text-gray-400'}`}>
                      ({item.labelEn})
                    </span>
                  </div>
                  {item.badge !== null && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full text-white ${
                      isActive ? 'bg-black text-[#FFCC00]' : (item.badgeColor || 'bg-amber-500')
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Quick Website Link & Logout */}
        <div className="p-3 border-t border-white/10 bg-[#0f1118]/60 space-y-1.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink size={14} className="text-[#FFCC00]" />
              মূল ওয়েবসাইট ভিজিট
            </span>
            <span className="text-[10px] text-gray-400">নতুন ট্যাব</span>
          </a>

          <button 
            onClick={logoutAdmin}
            className="flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut size={15} />
            অ্যাডমিন লগআউট (Logout)
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top App Bar */}
        <header className="h-16 bg-[#14161f]/95 backdrop-blur border-b border-white/10 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                {pageInfo.title}
                {totalPending > 0 && location.pathname === '/admin/dashboard' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse">
                    {totalPending} টি নতুন রিকোয়েস্ট
                  </span>
                )}
              </h1>
              <p className="text-[11px] text-gray-400 hidden sm:block">
                {pageInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Manual Live Sync Refresh Button */}
            <button
              type="button"
              onClick={async () => {
                if (isRefreshingData) return;
                setIsRefreshingData(true);
                try {
                  await refreshAdminCollectionsFromServer();
                  toast.success('লাইভ ডাটা আপডেট হয়েছে');
                } catch {
                  toast.error('ডাটা রিফ্রেশ করতে সমস্যা হয়েছে');
                } finally {
                  setIsRefreshingData(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
              title="সার্ভার থেকে লাইভ ডাটা রিফ্রেশ করুন"
            >
              <RefreshCw size={13} className={isRefreshingData ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>

            {/* Quick Link to Main Site */}
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 transition-colors"
            >
              <ExternalLink size={13} className="text-[#FFCC00]" />
              ওয়েবসাইট
            </Link>

            {/* Admin Profile Chip */}
            <div
              onClick={handleSecretShieldTap}
              className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-white/10 select-none"
            >
              <div className="h-8 w-8 rounded-lg bg-[#FFCC00]/10 border border-[#FFCC00]/30 flex items-center justify-center text-xs font-black text-[#FFCC00]">
                <ShieldCheck size={16} />
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  অ্যাডমিনিস্ট্রেটর
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" title="অনলাইন"></span>
                </div>
                <div className="text-[10px] text-gray-400">ফুল অ্যাক্সেস</div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <SecretNtfyModal isOpen={ntfyModalOpen} onClose={() => setNtfyModalOpen(false)} />
    </div>
  );
}

