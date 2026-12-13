/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useAppContext } from './context/AppContext';
import { GoogleSheetsProvider } from './context/GoogleSheetsContext';
import { isRegisterStyleRoute } from './utils/affiliateLinks';

// Eager Home entry for instant render on /
import Home from './pages/Home';

// Lazy-loaded Layouts & Pages
const Navbar = lazy(() => import('./components/layout/Navbar'));
const Footer = lazy(() => import('./components/layout/Footer'));
const BottomNav = lazy(() => import('./components/layout/BottomNav'));
const AdminLayout = lazy(() => import('./components/layout/AdminLayout'));

const Deposit = lazy(() => import('./pages/Deposit'));
const Withdraw = lazy(() => import('./pages/Withdraw'));
const Status = lazy(() => import('./pages/Status'));
const Register = lazy(() => import('./pages/Register'));
const JoinAffiliate = lazy(() => import('./pages/JoinAffiliate'));
const Profile = lazy(() => import('./pages/Profile'));

const HowItWorks = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.HowItWorks })));
const Contact = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.Contact })));
const Terms = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.Terms })));
const Privacy = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.Privacy })));
const RulesAndRegulations = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.RulesAndRegulations })));
const CasinoRules = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.CasinoRules })));
const KYC = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.KYC })));
const ResponsibleGaming = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ResponsibleGaming })));
const AboutUs = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutUs })));
const SelfExclusionPolicy = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.SelfExclusionPolicy })));
const UnderagePolicy = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.UnderagePolicy })));

const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDeposits = lazy(() => import('./pages/admin/AdminDeposits'));
const AdminWithdrawals = lazy(() => import('./pages/admin/AdminWithdrawals'));
const AdminRegistrations = lazy(() => import('./pages/admin/AdminRegistrations'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminTutorials = lazy(() => import('./pages/admin/AdminTutorials'));
const AdminHistorySheet = lazy(() => import('./pages/admin/AdminHistorySheet'));
const AdminReferralCodes = lazy(() => import('./pages/admin/AdminReferralCodes'));
const AdminAffiliates = lazy(() => import('./pages/admin/AdminAffiliates'));
const AdminGames = lazy(() => import('./pages/admin/AdminGames'));

function RouteSyncWatcher() {
  const { pathname } = useLocation();
  const { activateFullSync } = useAppContext();

  useEffect(() => {
    if (pathname !== '/' && pathname !== '/index.html') {
      activateFullSync();
    }
  }, [pathname, activateFullSync]);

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
                <Route path="/admin/affiliates" element={<AdminAffiliates />} />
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
