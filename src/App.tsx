/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { ComponentType, Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useAppContext } from './context/AppContext';
import { GoogleSheetsProvider } from './context/GoogleSheetsContext';
import { isRegisterStyleRoute } from './utils/affiliateLinks';

// Eager Home entry for instant render on /
import Home from './pages/Home';

const CHUNK_RETRY_STORAGE_KEY = 'app_chunk_retry_once';

function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(CHUNK_RETRY_STORAGE_KEY);
      }
      return mod;
    } catch (err) {
      if (typeof window !== 'undefined') {
        const alreadyRetried = sessionStorage.getItem(CHUNK_RETRY_STORAGE_KEY) === '1';
        if (!alreadyRetried) {
          sessionStorage.setItem(CHUNK_RETRY_STORAGE_KEY, '1');
          window.location.reload();
          return new Promise<{ default: T }>(() => {});
        }
      }
      throw err;
    }
  });
}

// Lazy-loaded Layouts & Pages
const Navbar = lazyWithRetry(() => import('./components/layout/Navbar'));
const Footer = lazyWithRetry(() => import('./components/layout/Footer'));
const BottomNav = lazyWithRetry(() => import('./components/layout/BottomNav'));
const AdminLayout = lazyWithRetry(() => import('./components/layout/AdminLayout'));

const Deposit = lazyWithRetry(() => import('./pages/Deposit'));
const Withdraw = lazyWithRetry(() => import('./pages/Withdraw'));
const Status = lazyWithRetry(() => import('./pages/Status'));
const Register = lazyWithRetry(() => import('./pages/Register'));
const JoinAffiliate = lazyWithRetry(() => import('./pages/JoinAffiliate'));
const Profile = lazyWithRetry(() => import('./pages/Profile'));

const HowItWorks = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.HowItWorks })));
const Contact = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.Contact })));
const Terms = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.Terms })));
const Privacy = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.Privacy })));
const RulesAndRegulations = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.RulesAndRegulations })));
const CasinoRules = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.CasinoRules })));
const KYC = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.KYC })));
const ResponsibleGaming = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.ResponsibleGaming })));
const AboutUs = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutUs })));
const SelfExclusionPolicy = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.SelfExclusionPolicy })));
const UnderagePolicy = lazyWithRetry(() => import('./pages/InfoPages').then((m) => ({ default: m.UnderagePolicy })));

const AdminLogin = lazyWithRetry(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazyWithRetry(() => import('./pages/admin/AdminDashboard'));
const AdminDeposits = lazyWithRetry(() => import('./pages/admin/AdminDeposits'));
const AdminWithdrawals = lazyWithRetry(() => import('./pages/admin/AdminWithdrawals'));
const AdminRegistrations = lazyWithRetry(() => import('./pages/admin/AdminRegistrations'));
const AdminSettings = lazyWithRetry(() => import('./pages/admin/AdminSettings'));
const AdminTutorials = lazyWithRetry(() => import('./pages/admin/AdminTutorials'));
const AdminHistorySheet = lazyWithRetry(() => import('./pages/admin/AdminHistorySheet'));
const AdminReferralCodes = lazyWithRetry(() => import('./pages/admin/AdminReferralCodes'));
const AdminGames = lazyWithRetry(() => import('./pages/admin/AdminGames'));

function RouteSyncWatcher() {
  const { pathname } = useLocation();
  const { syncRouteScope } = useAppContext();

  useEffect(() => {
    syncRouteScope(pathname);
  }, [pathname, syncRouteScope]);

  return null;
}

function PageFallback() {
  return (
    <div className="min-h-screen bg-[#060709] flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-white/20 border-t-amber-400 animate-spin" />
    </div>
  );
}

function PublicLayout() {
  const { pathname } = useLocation();
  const isRegisterPage = isRegisterStyleRoute(pathname);
  const hideNavbar =
    isRegisterPage ||
    pathname === '/deposit' ||
    pathname === '/withdraw' ||
    pathname === '/status';

  if (pathname === '/') {
    return <Outlet />;
  }

  return (
    <div className="flex flex-col min-h-screen">
      {!hideNavbar && <Navbar />}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
      <Footer />
      {!isRegisterPage && <BottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <GoogleSheetsProvider>
        <BrowserRouter>
          <RouteSyncWatcher />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/deposit" element={<Deposit />} />
                <Route path="/withdraw" element={<Withdraw />} />
                <Route path="/status" element={<Status />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/rules" element={<RulesAndRegulations />} />
                <Route path="/casino-rules" element={<CasinoRules />} />
                <Route path="/kyc" element={<KYC />} />
                <Route path="/responsible-gaming" element={<ResponsibleGaming />} />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/self-exclusion" element={<SelfExclusionPolicy />} />
                <Route path="/underage-policy" element={<UnderagePolicy />} />
                <Route path="/register" element={<Register />} />
                <Route path="/register/join-affiliate" element={<JoinAffiliate />} />
                <Route path="/register/join affiliate" element={<JoinAffiliate />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/:refCode" element={<Register />} />
              </Route>

              {/* Admin Routes */}
              <Route path="/admin" element={<AdminLogin />} />
              <Route element={<AdminLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/deposits" element={<AdminDeposits />} />
                <Route path="/admin/withdrawals" element={<AdminWithdrawals />} />
                <Route path="/admin/registrations" element={<AdminRegistrations />} />
                <Route path="/admin/referral-codes" element={<AdminReferralCodes />} />
                <Route path="/admin/history" element={<AdminHistorySheet />} />
                <Route path="/admin/games" element={<AdminGames />} />
                <Route path="/admin/tutorials" element={<AdminTutorials />} />
                <Route path="/admin/settings" element={<AdminSettings />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>

        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.1)',
            },
          }}
        />
      </GoogleSheetsProvider>
    </AppProvider>
  );
}
