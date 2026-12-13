import React, { useState, useEffect } from 'react';
import { 
  ChevronDown, 
  Eye, 
  EyeOff, 
  ChevronRight, 
  Star, 
  Lock, 
  Headphones, 
  Key, 
  CreditCard, 
  Coins, 
  ShieldCheck, 
  CheckCircle2, 
  MessageCircle,
  Clock,
  User,
  Loader2,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CONFIG } from '../config';
import { useAppContext } from '../context/AppContext';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { COUNTRIES, Country } from '../data/countries';
import { CountryCodeSelect } from '../components/CountryCodeSelect';
import {
  savePendingReferralCode,
  getPendingReferralCode,
  clearPendingReferralCode,
} from '../utils/affiliateLinks';

const DEFAULT_REGISTER_BANNER = '/assets/aistudio/IMG_20261120_012735.jpg_d4bac85b.jpeg';

export default function Register() {
  const navigate = useNavigate();
  const { refCode: routeRefCode } = useParams<{ refCode?: string }>();
  const [searchParams] = useSearchParams();
  const queryRefCode = searchParams.get('ref') || '';

  const {
    addRegistration,
    verifyReferralCodeOnServer,
    checkRegistrationCooldownOnServer,
    paymentSettings
  } = useAppContext();
  const activeBanner = paymentSettings?.registrationBannerUrl || DEFAULT_REGISTER_BANNER;

  const initialReferralCode =
    (routeRefCode || queryRefCode || getPendingReferralCode()).trim();

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    mobile: '',
    referralCode: initialReferralCode
  });
  
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [referralError, setReferralError] = useState('');
  const [autoAppliedReferral, setAutoAppliedReferral] = useState('');
  const [duplicateError, setDuplicateError] = useState<{
    permanentUsernameTaken?: boolean;
    matchedBy: 'username' | 'password' | 'both';
    remainingMs: number;
  } | null>(null);
  const [registeredId, setRegisteredId] = useState('');
  const [lastRegData, setLastRegData] = useState<any>(null);

  // Sync & verify incoming referral code from URL short-link (e.g. /11xzt), ?ref=, or saved pending link
  useEffect(() => {
    const incoming = (routeRefCode || queryRefCode || getPendingReferralCode()).trim();
    if (!incoming) return;

    let cancelled = false;
    setFormData((prev) =>
      prev.referralCode.trim() === incoming ? prev : { ...prev, referralCode: incoming }
    );

    void verifyReferralCodeOnServer(incoming).then((res) => {
      if (cancelled) return;
      if (res.valid && res.canonicalCode) {
        const canonical = res.canonicalCode;
        setFormData((prev) => ({ ...prev, referralCode: canonical }));
        setReferralError('');
        setAutoAppliedReferral(canonical);
        savePendingReferralCode(canonical);
      } else if (routeRefCode || queryRefCode) {
        setAutoAppliedReferral('');
        if (res.reason === 'inactive') {
          setReferralError('এই এফিলিয়েটের রেফারেল কোডটি বর্তমানে বন্ধ রয়েছে।');
        } else if (res.reason === 'quota_exceeded') {
          setReferralError('ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
        } else if (res.reason === 'not_found' || res.reason === 'no_codes_configured') {
          setReferralError('এই এফিলিয়েট লিংক/রেফারেল কোডটি সঠিক নয় বা অনুমোদিত নয়।');
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [routeRefCode, queryRefCode]);

  // 1-minute Verification Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [countdown, setCountdown] = useState(60);

  // Countdown timer effect
  useEffect(() => {
    let timer: any = null;
    if (modalOpen && isVerifying && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsVerifying(false);
            setIsVerified(true);
            setTimeout(() => {
              window.location.href = CONFIG.OFFICIAL_LOGIN_URL;
            }, 1000);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [modalOpen, isVerifying, countdown]);

  // Live 1-second cooldown countdown for temporary password/rejected cooldown notice
  useEffect(() => {
    if (!duplicateError || duplicateError.permanentUsernameTaken) return;
    const timer = window.setInterval(() => {
      setDuplicateError((prev) => {
        if (!prev || prev.permanentUsernameTaken) return prev;
        const nextRemaining = prev.remainingMs - 1000;
        if (nextRemaining <= 0) {
          return null;
        }
        return { ...prev, remainingMs: nextRemaining };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [Boolean(duplicateError && !duplicateError.permanentUsernameTaken)]);

  const formatRemainingTime = (ms: number) => {
    const totalSec = Math.max(1, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    if (mins > 0 && secs > 0) return `${mins} মিনিট ${secs} সেকেন্ড`;
    if (mins > 0) return `${mins} মিনিট`;
    return `${secs} সেকেন্ড`;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'username' && usernameError) {
      setUsernameError('');
    }
    if (name === 'referralCode') {
      if (referralError) setReferralError('');
      if (autoAppliedReferral) setAutoAppliedReferral('');
    }
    if ((name === 'username' || name === 'password' || name === 'confirmPassword') && duplicateError) {
      setDuplicateError(null);
    }
    if (name === 'mobile') {
      const hasInvalidChar = /[^0-9]/.test(value);
      const digitsOnly = value.replace(/[^0-9]/g, '');
      if (hasInvalidChar) {
        setMobileError('ফোন নম্বরের ঘরে শুধু সংখ্যা (0-9) দিন — অক্ষর বা চিহ্ন দেওয়া যাবে না');
      } else if (mobileError) {
        setMobileError('');
      }
      setFormData({
        ...formData,
        mobile: digitsOnly
      });
      return;
    }
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleUsernameBlur = async () => {
    const clean = formData.username.trim();
    if (clean.length < 3) return;
    const check = await checkRegistrationCooldownOnServer(clean, '');
    if (!check.allowed && check.permanentUsernameTaken) {
      setUsernameError('এই ইউজারনেমটি ইতিমধ্যেই ব্যবহৃত হয়েছে! অনুগ্রহ করে অন্য একটি ইউজারনেম দিন।');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameError('');
    setMobileError('');
    setReferralError('');
    setDuplicateError(null);

    if (!formData.username.trim()) {
      const msg = 'অনুগ্রহ করে ইউজারনেম লিখুন';
      setUsernameError(msg);
      toast.error(msg);
      return;
    }
    if (formData.username.trim().length < 3) {
      const msg = 'ইউজারনেম অন্তত ৩ অক্ষরের হতে হবে';
      setUsernameError(msg);
      toast.error(msg);
      return;
    }
    if (!formData.password) {
      toast.error('অনুগ্রহ করে পাসওয়ার্ড দিন');
      return;
    }
    if (formData.password.length < 6) {
      toast.error('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error('পাসওয়ার্ড দুটি মিলছে না!');
      return;
    }

    const rawMobile = formData.mobile.trim();
    if (!rawMobile) {
      const msg = 'অনুগ্রহ করে মোবাইল নম্বর লিখুন';
      setMobileError(msg);
      toast.error(msg);
      return;
    }
    if (!/^[0-9]+$/.test(rawMobile)) {
      const msg = 'ফোন নম্বরের ঘরে শুধু সংখ্যা (0-9) ব্যবহার করুন — অক্ষর বা অন্য কিছু দিলে সাইন আপ হবে না';
      setMobileError(msg);
      toast.error(msg);
      return;
    }
    if (rawMobile.length < 7 || rawMobile.length > 15) {
      const msg = 'সঠিক ফোন নম্বর দিন (কমপক্ষে ৭ থেকে ১৫ সংখ্যার হতে হবে)';
      setMobileError(msg);
      toast.error(msg);
      return;
    }

    if (!formData.referralCode.trim()) {
      const msg = 'অনুগ্রহ করে রেফারেল কোড (Referral Code) লিখুন';
      setReferralError(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);

    try {
      // Permanently block duplicate username + keep 5-min guard on duplicate password
      const cooldownCheck = await checkRegistrationCooldownOnServer(
        formData.username,
        formData.password
      );
      if (!cooldownCheck.allowed) {
        if (cooldownCheck.permanentUsernameTaken) {
          const msg = 'এই ইউজারনেমটি ইতিমধ্যেই ব্যবহৃত হয়েছে! একই ইউজারনেম দিয়ে পুনরায় রেজিস্ট্রেশন করা যাবে না।';
          setUsernameError(msg);
          setDuplicateError({
            permanentUsernameTaken: true,
            matchedBy: 'username',
            remainingMs: 0
          });
          toast.error(msg);
          setIsSubmitting(false);
          return;
        }
        const matchedBy = cooldownCheck.matchedBy || 'both';
        const remainingMs = cooldownCheck.remainingMs || 5 * 60 * 1000;
        setDuplicateError({ permanentUsernameTaken: false, matchedBy, remainingMs });
        const subjectLabel =
          matchedBy === 'both'
            ? 'এই নাম ও পাসওয়ার্ড'
            : matchedBy === 'username'
            ? 'এই নাম (ইউজারনেম)'
            : 'এই পাসওয়ার্ড';
        toast.error(
          `${subjectLabel} দিয়ে ইতিমধ্যে রেজিস্ট্রেশন করা হয়েছে! অনুগ্রহ করে লগইন করুন অথবা ${formatRemainingTime(remainingMs)} পরে আবার চেষ্টা করুন।`
        );
        setIsSubmitting(false);
        return;
      }

      // Strictly validate referral code against admin-approved codes on server
      const refCheck = await verifyReferralCodeOnServer(formData.referralCode);
      if (!refCheck.valid) {
        const msg =
          refCheck.reason === 'inactive'
            ? 'এই রেফারেল কোডটি বর্তমানে বন্ধ রয়েছে। অনুগ্রহ করে সক্রিয় রেফারেল কোড দিন।'
            : refCheck.reason === 'quota_exceeded'
            ? 'অনেক বেশি ট্রাফিকের কারণে ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর বা লিমিট রিসেট হলে আবার চেষ্টা করুন।'
            : refCheck.reason === 'error'
            ? 'রেফারেল কোড যাচাই করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'অবৈধ রেফারেল কোড! অনুগ্রহ করে অ্যাডমিনের দেওয়া সঠিক রেফারেল কোড ব্যবহার করুন।';
        setReferralError(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }

      const formattedMobile = `${selectedCountry.dialCode} ${rawMobile}`;

      const regPayload = {
        username: formData.username.trim(),
        password: formData.password,
        mobile: formattedMobile,
        referralCode: refCheck.canonicalCode || formData.referralCode.trim()
      };

      const newId = await addRegistration(regPayload);
      const userRecord = {
        ...regPayload,
        id: newId,
        status: 'Approved',
        date: new Date().toISOString()
      };

      // Save user to localStorage for instant profile access
      localStorage.setItem('world999_user', JSON.stringify(userRecord));

      setRegisteredId(newId);
      setLastRegData(userRecord);

      // Start 1-minute verification countdown modal
      setCountdown(60);
      setIsVerifying(true);
      setIsVerified(false);
      setModalOpen(true);

      // Clear saved pending referral code & reset form
      clearPendingReferralCode();
      setAutoAppliedReferral('');
      setFormData({
        username: '',
        password: '',
        confirmPassword: '',
        mobile: '',
        referralCode: ''
      });
    } catch (err: any) {
      if (err?.message === 'USERNAME_TAKEN') {
        const msg = 'এই ইউজারনেমটি ইতিমধ্যেই ব্যবহৃত হয়েছে! একই ইউজারনেম দিয়ে পুনরায় রেজিস্ট্রেশন করা যাবে না।';
        setUsernameError(msg);
        setDuplicateError({
          permanentUsernameTaken: true,
          matchedBy: 'username',
          remainingMs: 0
        });
        toast.error(msg);
      } else {
        console.error(err);
        toast.error('রেজিস্ট্রেশন জমা দিতে সমস্যা হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToForm = () => {
    const el = document.getElementById('registration-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex-1 bg-[#FFBA15] flex flex-col pb-8 md:pb-12">
      
      {/* Header Banner */}
      <div className="w-full bg-[linear-gradient(to_bottom,#050505_0%,#050505_84%,#FFBA15_92%,#FFBA15_100%)] flex justify-center">
        <div className="w-full max-w-md sm:max-w-lg relative">
          <img 
            src={activeBanner} 
            alt="11XBDT Registration Banner" 
            className="w-full h-auto block cursor-pointer hover:opacity-95 transition-opacity"
            onClick={scrollToForm}
            referrerPolicy="no-referrer"
          />
          <a
            href="/"
            aria-label="Back to Home"
            title="Back to Home"
            className="absolute top-[5%] right-[3.5%] w-10 h-10 sm:w-12 sm:h-12 rounded-full z-10 cursor-pointer"
          />
        </div>
      </div>

      <div id="registration-form" className="container mx-auto px-3 md:px-4 pt-2 pb-4 md:pt-4 md:pb-12 flex flex-col items-center scroll-mt-6">
        
        <div className="w-full max-w-md">
          <form onSubmit={handleSubmit} noValidate className="space-y-3 md:space-y-5">
            
            {/* Username */}
            <div>
              <input 
                type="text" 
                name="username"
                required
                placeholder="Username"
                value={formData.username}
                onChange={handleChange}
                onBlur={() => void handleUsernameBlur()}
                className={`w-full px-3.5 md:px-5 py-2.5 md:py-4 rounded-lg md:rounded-xl border bg-white text-xs md:text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                  usernameError
                    ? 'border-red-500 ring-2 ring-red-500/40 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-black'
                }`}
              />
              {usernameError && (
                <p className="mt-1.5 text-xs md:text-sm text-red-600 font-semibold flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <AlertCircle size={15} className="shrink-0 text-red-600" />
                  <span>{usernameError}</span>
                </p>
              )}
            </div>

            {/* Password */}
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                name="password"
                required
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                className="w-full pl-3.5 md:pl-5 pr-10 md:pr-12 py-2.5 md:py-4 rounded-lg md:rounded-xl border border-gray-300 bg-white text-xs md:text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black transition-all"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 md:pr-4 flex items-center text-gray-500 hover:text-black transition-colors"
              >
                {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>

            {/* Confirm Password */}
            <div className="relative">
              <input 
                type={showConfirmPassword ? "text" : "password"} 
                name="confirmPassword"
                required
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full pl-3.5 md:pl-5 pr-10 md:pr-12 py-2.5 md:py-4 rounded-lg md:rounded-xl border border-gray-300 bg-white text-xs md:text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black transition-all"
              />
              <button 
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3 md:pr-4 flex items-center text-gray-500 hover:text-black transition-colors"
              >
                {showConfirmPassword ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>

            {/* Phone Number with International Country Code Picker */}
            <div>
              <div
                className={`relative flex bg-white rounded-lg md:rounded-xl border transition-all ${
                  mobileError
                    ? 'border-red-500 ring-2 ring-red-500/40 focus-within:ring-red-500'
                    : 'border-gray-300 focus-within:ring-2 focus-within:ring-black'
                }`}
              >
                <CountryCodeSelect
                  selectedCountry={selectedCountry}
                  onSelectCountry={setSelectedCountry}
                />
                <input 
                  type="tel" 
                  name="mobile"
                  inputMode="numeric"
                  pattern="[0-9]{7,15}"
                  maxLength={15}
                  required
                  placeholder={selectedCountry.dialCode === '+880' ? 'Enter Phone Number (e.g. 017...)' : 'Enter Phone Number'}
                  value={formData.mobile}
                  onChange={handleChange}
                  className="flex-1 px-3 md:px-4 py-2.5 md:py-4 bg-transparent text-xs md:text-base text-gray-800 placeholder-gray-400 focus:outline-none rounded-r-lg md:rounded-r-xl"
                />
              </div>
              {mobileError && (
                <p className="mt-1.5 text-xs md:text-sm text-red-600 font-semibold flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <AlertCircle size={15} className="shrink-0 text-red-600" />
                  <span>{mobileError}</span>
                </p>
              )}
            </div>

            {/* Referral Code */}
            <div>
              <input 
                type="text" 
                name="referralCode"
                required
                placeholder="Referral Code"
                value={formData.referralCode}
                onChange={handleChange}
                className={`w-full px-3.5 md:px-5 py-2.5 md:py-4 rounded-lg md:rounded-xl border bg-white text-xs md:text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                  referralError
                    ? 'border-red-500 ring-2 ring-red-500/40 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-black'
                }`}
              />
              {autoAppliedReferral && !referralError && (
                <p className="mt-1.5 text-xs md:text-sm text-emerald-800 font-semibold flex items-center gap-1.5 bg-emerald-50 border border-emerald-300 rounded-lg px-3 py-2">
                  <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                  <span>এফিলিয়েট লিংক থেকে রেফারেল কোড অটো যুক্ত হয়েছে: <strong>{autoAppliedReferral}</strong></span>
                </p>
              )}
              {referralError && (
                <p className="mt-1.5 text-xs md:text-sm text-red-600 font-semibold flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <AlertCircle size={15} className="shrink-0 text-red-600" />
                  <span>{referralError}</span>
                </p>
              )}
            </div>

            {duplicateError && (
              <div
                role="alert"
                className="rounded-lg md:rounded-xl bg-red-50 border-2 border-red-500/70 p-3 md:p-4 text-xs md:text-sm text-red-700 space-y-2.5 shadow-md"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle size={17} className="shrink-0 text-red-600 mt-0.5" />
                  <div className="space-y-1 leading-relaxed">
                    {duplicateError.permanentUsernameTaken ? (
                      <>
                        <p className="font-bold text-red-800">
                          এই ইউজারনেমটি দিয়ে ইতিমধ্যেই রেজিস্ট্রেশন করা হয়েছে!
                        </p>
                        <p className="font-semibold text-red-700">
                          একই ইউজারনেম দিয়ে পুনরায় রেজিস্ট্রেশন করা যাবে না। অনুগ্রহ করে নতুন ইউজারনেম ব্যবহার করুন অথবা আপনার একাউন্টে লগইন করুন।
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-red-800">
                          {duplicateError.matchedBy === 'both'
                            ? 'এই নাম ও পাসওয়ার্ড দিয়ে ইতিমধ্যে রেজিস্ট্রেশন করা হয়েছে!'
                            : duplicateError.matchedBy === 'username'
                            ? 'এই নাম (ইউজারনেম) দিয়ে ইতিমধ্যে রেজিস্ট্রেশন করা হয়েছে!'
                            : 'এই পাসওয়ার্ড দিয়ে ইতিমধ্যে রেজিস্ট্রেশন করা হয়েছে!'}
                        </p>
                        <p className="font-semibold text-red-700">
                          অনুগ্রহ করে লগইন করুন অথবা{' '}
                          <span className="font-black text-red-900 underline underline-offset-2">
                            {formatRemainingTime(duplicateError.remainingMs)}
                          </span>{' '}
                          (৫ মিনিট) পরে আবার চেষ্টা করুন।
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <div className="pl-6">
                  <a
                    href={CONFIG.OFFICIAL_LOGIN_URL}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111113] hover:bg-black text-[#FFBA15] text-xs font-bold shadow-sm transition-colors"
                  >
                    লগইন করুন
                    <ChevronRight size={14} />
                  </a>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full bg-gradient-to-b from-[#4B4746] via-[#2b2b2e] to-[#111113] hover:from-[#575251] hover:via-[#333337] hover:to-[#18181b] text-[#FFBA15] border-[1.5px] border-[#0a0a0a] font-bold text-sm md:text-lg py-2.5 md:py-4 rounded-lg md:rounded-xl mt-2 md:mt-4 shadow-md hover:shadow-lg transition-all disabled:opacity-50 tracking-wide cursor-pointer"
            >
              {isSubmitting ? 'Submitting...' : 'Sign Up'}
            </button>
          </form>

          {/* Affiliate Page Link */}
          <div className="mt-4 md:mt-8 flex justify-center">
            <Link
              to="/register/join-affiliate"
              className="bg-white/95 text-[#111111] border border-black/20 font-bold text-xs md:text-base py-2.5 md:py-3 px-5 md:px-7 rounded-full inline-flex items-center gap-1.5 md:gap-2 hover:bg-white transition-all shadow-sm hover:shadow no-underline"
            >
              Join Affiliate <ChevronRight size={16} />
            </Link>
          </div>
          
        </div>
      </div>

      {/* 1-Minute Account Verification Modal */}
      <Modal 
        isOpen={modalOpen} 
        onClose={() => {
          if (isVerifying) {
            if (window.confirm('ভেরিফিকেশন চলাকালীন উইন্ডো বন্ধ করতে চান?')) {
              setModalOpen(false);
            }
          } else {
            setModalOpen(false);
          }
        }}
        title={isVerified ? "" : "একাউন্ট ভেরিফিকেশন চলছে..."}
        className="max-w-md bg-[#181818] border border-[#FFCC00]/50 shadow-2xl"
      >
        <div className="text-center py-3 sm:py-5 px-2">
          {isVerifying ? (
            /* STEP 1: Verification in progress (1 minute countdown) */
            <div className="flex flex-col items-center">
              {/* Clock Graphic styled with Header's REGISTER box color (#FFCC00) */}
              <div className="relative w-20 h-20 mb-4 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-white/10" />
                <div 
                  className="absolute inset-0 rounded-full border-4 border-t-[#FFCC00] border-r-transparent border-b-transparent border-l-transparent animate-spin"
                  style={{ animationDuration: '1.5s' }}
                />
                <div className="w-14 h-14 rounded-full bg-[#FFCC00]/15 border-2 border-[#FFCC00] flex items-center justify-center text-[#FFCC00] shadow-[0_0_25px_rgba(255,204,0,0.5)]">
                  <Clock className="w-7 h-7 text-[#FFCC00] animate-pulse" />
                </div>
              </div>

              {/* Exact Bengali text requested */}
              <h3 className="text-base sm:text-lg font-bold text-white mb-2 leading-relaxed max-w-xs">
                একাউন্ট ভেরিফিকেশন চলছে, অনুগ্রহ করে ১ মিনিট অপেক্ষা করুন
              </h3>

              <div className="bg-red-500/15 border border-red-500/40 text-red-400 text-xs sm:text-sm px-3.5 py-2.5 rounded-xl mb-3 max-w-xs leading-relaxed font-bold shadow-md flex items-center justify-center gap-2">
                <AlertCircle size={18} className="text-red-400 shrink-0" />
                <span>একাউন্ট লগইন করতে সমস্যা হলে ইউজার নেম পরিবর্তন করে আবার রেজিস্টার করুন</span>
              </div>

              {/* Live Countdown Timer Box - Styled exactly like Header's REGISTER box */}
              <div className="my-4 py-2.5 px-6 sm:px-8 bg-[#FFCC00] rounded-lg md:rounded-xl shadow-lg inline-flex flex-col items-center border border-yellow-200/60 transform hover:scale-[1.02] transition-transform">
                <span className="text-[10px] uppercase font-black tracking-widest text-black/75 mb-0.5">
                  অবশিষ্ট সময়
                </span>
                <span className="text-4xl sm:text-5xl font-black font-mono tracking-wider text-black">
                  00:{countdown < 10 ? '0' + countdown : countdown}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden max-w-xs mb-3">
                <div 
                  className="bg-[#FFCC00] h-full transition-all duration-1000 ease-linear rounded-full shadow-[0_0_10px_rgba(255,204,0,0.6)]"
                  style={{ width: `${Math.min(100, Math.round(((60 - countdown) / 60) * 100))}%` }}
                />
              </div>

              <p className="text-[11px] sm:text-xs text-text-secondary flex items-center gap-1.5 mt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FFCC00] shrink-0" />
                <span>সার্ভারে তথ্য যাচাই ও এনক্রিপশন প্রক্রিয়া চলছে...</span>
              </p>
            </div>
          ) : (
            /* STEP 2: Only Checkmark (টিক চিহ্ন), then direct redirect to login */
            <div className="flex flex-col items-center justify-center py-8 sm:py-10 animate-in zoom-in-95 duration-300">
              <div className="relative flex items-center justify-center">
                <div className="absolute w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-emerald-500/20 animate-ping opacity-60" />
                <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-emerald-500/15 border-3 sm:border-4 border-emerald-400 flex items-center justify-center shadow-[0_0_50px_rgba(16,185,129,0.7)] animate-bounce">
                  <CheckCircle2 className="w-16 h-16 sm:w-20 sm:h-20 text-emerald-400 stroke-[2.5]" />
                </div>
              </div>

              <p className="text-emerald-400 text-sm sm:text-base font-bold mt-5 tracking-wide animate-pulse">
                লগইন পেজে নিয়ে যাওয়া হচ্ছে...
              </p>
            </div>
          )}
        </div>
      </Modal>

    </div>
  );
}
