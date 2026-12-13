import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAppContext } from '../../context/AppContext';
import { BrandLogo } from '../../components/brand/BrandLogo';

type AuthMode = 'login' | 'forgot' | 'setup';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

export default function AdminLogin() {
  const navigate = useNavigate();
  const {
    isAdmin,
    checkAdminSetupStatusOnServer,
    setupInitialAdminCredentials,
    loginAdminWithCredentials,
    verifyAdminCredentialsOnServer,
    resetAdminCredentialsOnServer
  } = useAppContext();

  const [mode, setMode] = useState<AuthMode>('login');

  // Login Form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Brute-force cooldown state
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  // First-time setup (only shown if DB has no admin record yet)
  const [setupUsername, setSetupUsername] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupError, setSetupError] = useState('');

  // Forgot Password (Step 1: Verify old username & password -> Step 2: Set new username & password)
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [oldUsername, setOldUsername] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin/dashboard');
    }
  }, [isAdmin, navigate]);

  useEffect(() => {
    let active = true;
    void checkAdminSetupStatusOnServer().then((res) => {
      if (!active) return;
      if (res.quotaExceeded) {
        setLoginError('ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে লিমিট রিসেট হওয়া পর্যন্ত অপেক্ষা করুন।');
      } else if (!res.error && !res.isConfigured) {
        setMode('setup');
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          setFailedAttempts(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutRemaining]);

  const registerFailure = () => {
    const next = failedAttempts + 1;
    setFailedAttempts(next);
    if (next >= MAX_FAILED_ATTEMPTS) {
      setLockoutRemaining(LOCKOUT_SECONDS);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (lockoutRemaining > 0) {
      const msg = `অনেকবার ভুল তথ্য দিয়েছেন। ${lockoutRemaining} সেকেন্ড পর চেষ্টা করুন।`;
      setLoginError(msg);
      toast.error(msg);
      return;
    }

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await loginAdminWithCredentials(cleanUser, password);
      if (res.success) {
        setFailedAttempts(0);
        toast.success('Logged in successfully');
        navigate('/admin/dashboard');
      } else if (res.reason === 'not_configured') {
        setMode('setup');
      } else if (res.reason === 'quota_exceeded') {
        const msg = 'ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে লিমিট রিসেট হওয়া পর্যন্ত অপেক্ষা করুন।';
        setLoginError(msg);
        toast.error('Database quota exceeded');
      } else if (res.reason === 'error') {
        setLoginError('সার্ভারের সাথে সংযোগ সমস্যা। আবার চেষ্টা করুন।');
        toast.error('Connection error');
      } else {
        registerFailure();
        setLoginError('ইউজারনেম বা পাসওয়ার্ড ভুল হয়েছে');
        toast.error('ইউজারনেম বা পাসওয়ার্ড ভুল!');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');

    if (lockoutRemaining > 0) {
      const msg = `অনেকবার ভুল তথ্য দিয়েছেন। ${lockoutRemaining} সেকেন্ড পর চেষ্টা করুন।`;
      setForgotError(msg);
      toast.error(msg);
      return;
    }

    const cleanOldUser = oldUsername.trim();
    if (!cleanOldUser || !oldPassword) {
      setForgotError('আগের ইউজারনেম এবং পাসওয়ার্ড দিন');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await verifyAdminCredentialsOnServer(cleanOldUser, oldPassword);
      if (res.valid) {
        setFailedAttempts(0);
        setForgotError('');
        setForgotStep(2);
        toast.success('আগের তথ্য সঠিক! এবার নতুন ইউজারনেম ও পাসওয়ার্ড দিন');
      } else if (res.reason === 'not_configured') {
        setMode('setup');
      } else if (res.reason === 'quota_exceeded') {
        setForgotError('ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে লিমিট রিসেট হওয়া পর্যন্ত অপেক্ষা করুন।');
      } else if (res.reason === 'error') {
        setForgotError('সার্ভারের সাথে সংযোগ সমস্যা। আবার চেষ্টা করুন।');
      } else {
        registerFailure();
        setForgotError('আগের ইউজারনেম বা পাসওয়ার্ড ভুল! সঠিক তথ্য ছাড়া নতুন করে বসানো যাবে না।');
        toast.error('পুরাতন ইউজারনেম বা পাসওয়ার্ড ভুল!');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');

    const cleanNewUser = newUsername.trim();
    if (cleanNewUser.length < 3 || cleanNewUser.length > 40) {
      setForgotError('নতুন ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে');
      return;
    }
    if (newPassword.length < 4) {
      setForgotError('নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setForgotError('দুটি নতুন পাসওয়ার্ড একরকম হয়নি');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resetAdminCredentialsOnServer({
        oldUsername: oldUsername.trim(),
        oldPassword,
        newUsername: cleanNewUser,
        newPassword
      });

      if (res.success) {
        toast.success('নতুন ইউজারনেম ও পাসওয়ার্ড সেট হয়েছে! এবার লগইন করুন।');
        setUsername(cleanNewUser);
        setPassword('');
        setOldUsername('');
        setOldPassword('');
        setNewUsername('');
        setNewPassword('');
        setConfirmNewPassword('');
        setForgotStep(1);
        setForgotError('');
        setLoginError('');
        setMode('login');
      } else {
        setForgotError(res.error || 'আপডেট করা যায়নি');
        if (res.error?.includes('আগের ইউজারনেম বা পাসওয়ার্ড ভুল')) {
          setForgotStep(1);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');

    const cleanUser = setupUsername.trim();
    if (cleanUser.length < 3 || cleanUser.length > 40) {
      setSetupError('ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে');
      return;
    }
    if (setupPassword.length < 4) {
      setSetupError('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setSetupError('দুটি পাসওয়ার্ড একরকম হয়নি');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await setupInitialAdminCredentials(cleanUser, setupPassword);
      if (res.success) {
        toast.success('Admin account created');
        navigate('/admin/dashboard');
      } else {
        setSetupError(res.error || 'Setup failed');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const openForgotMode = () => {
    setLoginError('');
    setForgotError('');
    setForgotStep(1);
    setOldUsername('');
    setOldPassword('');
    setNewUsername('');
    setNewPassword('');
    setConfirmNewPassword('');
    setMode('forgot');
  };

  const backToLogin = () => {
    setForgotError('');
    setForgotStep(1);
    setOldUsername('');
    setOldPassword('');
    setNewUsername('');
    setNewPassword('');
    setConfirmNewPassword('');
    setMode('login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mx-auto inline-flex items-center justify-center bg-[#060709] border border-white/15 px-5 py-3 rounded-2xl shadow-md mb-4">
            <BrandLogo className="h-12 w-auto max-w-[220px]" />
          </div>
          <h1 className="text-2xl font-bold mb-2">
            {mode === 'forgot'
              ? 'Reset Password'
              : mode === 'setup'
              ? 'Admin Setup'
              : 'Moderator Login'}
          </h1>
          <p className="text-text-secondary">
            {mode === 'forgot'
              ? forgotStep === 1
                ? 'আগের ইউজারনেম এবং পাসওয়ার্ড দিয়ে যাচাই করুন'
                : 'এবার নতুন ইউজারনেম এবং পাসওয়ার্ড সেট করুন'
              : mode === 'setup'
              ? 'Create your initial admin username and password.'
              : 'Sign in to manage requests and settings.'}
          </p>
        </div>

        <Card>
          <CardContent className="p-6 md:p-8">
            {mode === 'login' && (
              <>
                <form onSubmit={handleLoginSubmit} className="space-y-6">
                  <Input
                    label="Username"
                    type="text"
                    placeholder="admin"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                  />
                  <Input
                    label="Password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    error={loginError || undefined}
                  />
                  <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    className="mt-4"
                    disabled={isSubmitting || lockoutRemaining > 0}
                  >
                    {isSubmitting ? 'SIGNING IN...' : 'LOGIN TO DASHBOARD'}
                  </Button>
                </form>
                <div className="mt-6 text-center text-xs text-text-secondary">
                  <button
                    type="button"
                    onClick={openForgotMode}
                    className="hover:underline font-medium cursor-pointer text-brand-primary"
                  >
                    Forgot Password? (পাসওয়ার্ড ফরগেট)
                  </button>
                </div>
              </>
            )}

            {mode === 'forgot' && (
              <>
                {forgotStep === 1 ? (
                  <form onSubmit={handleVerifyOldSubmit} className="space-y-6">
                    <Input
                      label="আগের ইউজারনেম (Previous Username)"
                      type="text"
                      placeholder="আগের ইউজারনেম"
                      autoComplete="username"
                      value={oldUsername}
                      onChange={(e) => {
                        setOldUsername(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                    />
                    <Input
                      label="আগের পাসওয়ার্ড (Previous Password)"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      value={oldPassword}
                      onChange={(e) => {
                        setOldPassword(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                      error={forgotError || undefined}
                    />
                    <Button
                      type="submit"
                      fullWidth
                      size="lg"
                      className="mt-4"
                      disabled={isSubmitting || lockoutRemaining > 0}
                    >
                      {isSubmitting ? 'VERIFYING...' : 'VERIFY OLD USERNAME & PASSWORD'}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleResetSubmit} className="space-y-6">
                    <Input
                      label="নতুন ইউজারনেম (New Username)"
                      type="text"
                      placeholder="নতুন ইউজারনেম"
                      autoComplete="username"
                      value={newUsername}
                      onChange={(e) => {
                        setNewUsername(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                    />
                    <Input
                      label="নতুন পাসওয়ার্ড (New Password)"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                    />
                    <Input
                      label="পাসওয়ার্ড নিশ্চিত করুন (Confirm Password)"
                      type="password"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={confirmNewPassword}
                      onChange={(e) => {
                        setConfirmNewPassword(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                      error={forgotError || undefined}
                    />
                    <Button
                      type="submit"
                      fullWidth
                      size="lg"
                      className="mt-4"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'SAVING...' : 'SAVE NEW USERNAME & PASSWORD'}
                    </Button>
                  </form>
                )}

                <div className="mt-6 text-center text-xs text-text-secondary">
                  <button
                    type="button"
                    onClick={backToLogin}
                    className="hover:underline font-medium cursor-pointer text-brand-primary"
                  >
                    Back to Login (লগইনে ফিরে যান)
                  </button>
                </div>
              </>
            )}

            {mode === 'setup' && (
              <form onSubmit={handleSetupSubmit} className="space-y-6">
                <Input
                  label="Username"
                  type="text"
                  placeholder="admin"
                  autoComplete="username"
                  value={setupUsername}
                  onChange={(e) => {
                    setSetupUsername(e.target.value);
                    if (setupError) setSetupError('');
                  }}
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  value={setupPassword}
                  onChange={(e) => {
                    setSetupPassword(e.target.value);
                    if (setupError) setSetupError('');
                  }}
                />
                <Input
                  label="Confirm Password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  value={setupConfirmPassword}
                  onChange={(e) => {
                    setSetupConfirmPassword(e.target.value);
                    if (setupError) setSetupError('');
                  }}
                  error={setupError || undefined}
                />
                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  className="mt-4"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'SAVING...' : 'SET USERNAME & LOGIN'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
