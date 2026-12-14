import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  AlertCircle,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  UserPlus,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { normalizePhoneForComparison, useAppContext } from '../context/AppContext';
import bannerImg from '../assets/images/withdraw_banner_1789668490734.jpg.jpeg';

export default function Withdraw() {
  const navigate = useNavigate();
  const {
    addWithdrawal,
    getWhatsAppUrlForWithdrawal,
    paymentSettings,
    verifyPasswordOnServer,
    getLatestWithdrawalForUser,
    checkConsecutiveWithdrawalOnServer,
    supportWhatsAppUrl,
  } = useAppContext();

  // Step 0: Server Password Verification Gate
  const [verifyPasswordInput, setVerifyPasswordInput] = useState('');
  const [showVerifyPassword, setShowVerifyPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);
  const [verifiedAccountName, setVerifiedAccountName] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<{
    type: 'not_found' | 'pending' | 'rejected' | 'empty' | 'quota_exceeded' | 'error';
  } | null>(null);

  const [formData, setFormData] = useState({
    username: '',
    amount: '',
    paymentMethod: 'bKash',
    receivingNumber: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [latestWithdrawal, setLatestWithdrawal] = useState<{
    amount: number;
    receivingNumber: string;
    date: string;
  } | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    amount: number;
    receivingNumber: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [newRequestId, setNewRequestId] = useState('');
  const [lastWdData, setLastWdData] = useState<any>(null);

  useEffect(() => {
    if (!isPasswordVerified) {
      setLatestWithdrawal(null);
      return;
    }
    const cleanUser = formData.username.trim();
    if (!cleanUser) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      getLatestWithdrawalForUser(cleanUser)
        .then((latest) => {
          if (!cancelled) {
            setLatestWithdrawal(latest);
          }
        })
        .catch(() => {});
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isPasswordVerified, formData.username]);

  const liveDuplicateMatch = useMemo(() => {
    if (!latestWithdrawal) return null;
    const currentPhone = normalizePhoneForComparison(formData.receivingNumber);
    const lastPhone = normalizePhoneForComparison(latestWithdrawal.receivingNumber);
    const currentAmount = Number(formData.amount);
    const lastAmount = Number(latestWithdrawal.amount);

    if (
      !currentPhone ||
      !lastPhone ||
      !Number.isFinite(currentAmount) ||
      currentAmount <= 0
    ) {
      return null;
    }

    if (currentPhone === lastPhone && currentAmount === lastAmount) {
      return {
        amount: lastAmount,
        receivingNumber: latestWithdrawal.receivingNumber,
      };
    }

    return null;
  }, [latestWithdrawal, formData.amount, formData.receivingNumber]);

  const activeDuplicateWarning = duplicateWarning || liveDuplicateMatch;

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = verifyPasswordInput.trim();
    if (!trimmed || trimmed.length < 2) {
      setVerifyError({ type: 'empty' });
      toast.error('অনুগ্রহ করে আপনার সঠিক পাসওয়ার্ড লিখুন');
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const res = await verifyPasswordOnServer(verifyPasswordInput);
      if (res.verified) {
        setIsPasswordVerified(true);
        setVerifiedAccountName(res.matchedUsername || null);
        if (res.matchedUsername) {
          setFormData((prev) => ({ ...prev, username: res.matchedUsername! }));
        }
        toast.success(
          res.matchedUsername
            ? `পাসওয়ার্ড ভেরিফাই সফল! স্বাগতম ${res.matchedUsername}`
            : 'পাসওয়ার্ড ভেরিফাই সফল হয়েছে!'
        );
      } else {
        setIsPasswordVerified(false);
        setVerifiedAccountName(null);
        const reason = res.reason || 'not_found';
        setVerifyError({ type: reason });
        toast.error(
          reason === 'pending'
            ? 'এই পাসওয়ার্ডের একাউন্টটি এখনো এডমিন প্যানেল থেকে অনুমোদন দেওয়া হয়নি!'
            : reason === 'rejected'
            ? 'দুঃখিত! এই একাউন্টটি বাতিল করা হয়েছে'
            : reason === 'quota_exceeded'
            ? 'ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে — অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন'
            : reason === 'error'
            ? 'সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে'
            : 'দুঃখিত! এই পাসওয়ার্ডটি সার্ভারে পাওয়া যায়নি'
        );
      }
    } catch {
      setVerifyError({ type: 'error' });
      toast.error('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResetVerification = () => {
    setIsPasswordVerified(false);
    setVerifiedAccountName(null);
    setVerifyPasswordInput('');
    setVerifyError(null);
    setLatestWithdrawal(null);
    setDuplicateWarning(null);
    setFormData((prev) => ({ ...prev, username: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!isPasswordVerified) newErrors.username = 'Password verification is required';
    if (!formData.username.trim()) newErrors.username = 'Username is required';
    if (!formData.amount || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      newErrors.amount = 'Valid amount is required';
    }
    if (!formData.paymentMethod) newErrors.paymentMethod = 'Payment method is required';
    if (!formData.receivingNumber) newErrors.receivingNumber = 'Receiving number is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDuplicateWarning(null);
    if (!isPasswordVerified) {
      toast.error('প্রথমে পাসওয়ার্ড ভেরিফাই করুন');
      return;
    }
    if (!validate()) {
      toast.error('Please check the form for errors');
      return;
    }

    if (liveDuplicateMatch) {
      setDuplicateWarning(liveDuplicateMatch);
      toast.error('একই মোবাইল নাম্বার এবং একই টাকার পরিমাণ দিয়ে পরপর দুইবার উইথড্রো রিকোয়েস্ট পাঠানো যাবে না!');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const dupCheck = await checkConsecutiveWithdrawalOnServer(
        formData.username,
        Number(formData.amount),
        formData.receivingNumber
      );

      if (!dupCheck.allowed) {
        const blockedInfo = {
          amount: dupCheck.lastAmount ?? Number(formData.amount),
          receivingNumber: dupCheck.lastReceivingNumber || formData.receivingNumber.trim(),
        };
        setLatestWithdrawal({
          amount: blockedInfo.amount,
          receivingNumber: blockedInfo.receivingNumber,
          date: new Date().toISOString(),
        });
        setDuplicateWarning(blockedInfo);
        toast.error('একই মোবাইল নাম্বার এবং একই টাকার পরিমাণ দিয়ে পরপর দুইবার উইথড্রো রিকোয়েস্ট পাঠানো যাবে না!');
        setIsSubmitting(false);
        return;
      }

      const wdPayload = {
        username: formData.username.trim(),
        gamingId: 'N/A',
        paymentMethod: formData.paymentMethod,
        amount: Number(formData.amount),
        receivingNumber: formData.receivingNumber,
        note: ''
      };

      const id = await addWithdrawal(wdPayload);
      const nowIso = new Date().toISOString();
      setLatestWithdrawal({
        amount: wdPayload.amount,
        receivingNumber: wdPayload.receivingNumber,
        date: nowIso,
      });
      setNewRequestId(id);
      setLastWdData({ ...wdPayload, id, status: 'Pending', date: nowIso });
      setIsSubmitting(false);
      setSuccessModalOpen(true);
      toast.success('উইথড্র রিকোয়েস্ট সফলভাবে জমা হয়েছে');
    } catch (e) {
      console.error(e);
      setIsSubmitting(false);
      toast.error('উইথড্র রিকোয়েস্ট জমা দিতে সমস্যা হয়েছে');
    }
  };

  const activeBanner = paymentSettings?.withdrawBannerUrl || bannerImg;
  const pageTitle = paymentSettings?.withdrawPageTitle || "Submit Withdrawal Request";
  const instructionsText = paymentSettings?.withdrawInstructions || "আপনার গেইমিং অ্যাকাউন্ট থেকে টাকা উত্তোলনের জন্য নিচের ফর্মটি সঠিক তথ্য দিয়ে পূরণ করে সাবমিট করুন।";

  return (
    <div className="flex-1 bg-white flex flex-col pb-8 md:pb-12">
      
      {/* Header Banner - Clean Image Only */}
      <div className="w-full relative">
        <img 
          src={activeBanner} 
          alt="Withdrawal Banner" 
          className="w-full h-auto max-h-[140px] sm:max-h-[220px] md:max-h-[350px] object-cover object-top border-b-2 border-[#1A1A1A]" 
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="container mx-auto max-w-3xl px-3 md:px-4 py-4 md:py-8 relative z-10 -mt-2 md:-mt-4">

        {/* STAGE 1: Password Server Verification Gate */}
        {!isPasswordVerified ? (
          <Card className="border border-slate-200 shadow-xl bg-white rounded-xl md:rounded-2xl overflow-hidden">
            <CardContent className="p-5 md:p-8">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 rounded-xl bg-[#1f2c37]/10 text-[#1f2c37] flex items-center justify-center shrink-0 border border-[#1f2c37]/25">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h2 className="text-base md:text-xl font-black text-[#2E2727]">
                    পাসওয়ার্ড যাচাই করুন
                  </h2>
                  <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                    আপনার একাউন্টের পাসওয়ার্ড এডমিন প্যানেল থেকে অনুমোদিত হলেই কেবল উইথড্র ফরম চালু হবে।
                  </p>
                </div>
              </div>

              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    আপনার একাউন্টের পাসওয়ার্ড (Account Password) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showVerifyPassword ? 'text' : 'password'}
                      value={verifyPasswordInput}
                      onChange={(e) => {
                        setVerifyPasswordInput(e.target.value);
                        if (verifyError) setVerifyError(null);
                      }}
                      placeholder="আপনার পাসওয়ার্ড লিখুন"
                      autoFocus
                      className="w-full pl-4 pr-11 py-3 md:py-3.5 rounded-xl border-2 border-gray-200 bg-gray-50 text-sm md:text-base font-bold text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:border-[#1f2c37] focus:bg-white transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowVerifyPassword((prev) => !prev)}
                      aria-label={showVerifyPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
                    >
                      {showVerifyPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                  </div>
                </div>

                {verifyError && (
                  <div
                    className={`rounded-xl p-3.5 md:p-4 text-xs md:text-sm space-y-2.5 border ${
                      verifyError.type === 'pending'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        size={18}
                        className={`shrink-0 mt-0.5 ${
                          verifyError.type === 'pending' ? 'text-amber-600' : 'text-red-600'
                        }`}
                      />
                      <div>
                        {verifyError.type === 'empty' ? (
                          <p className="font-bold">অনুগ্রহ করে কমপক্ষে ২ অক্ষরের সঠিক পাসওয়ার্ড লিখুন।</p>
                        ) : verifyError.type === 'pending' ? (
                          <>
                            <p className="font-bold">
                              এই পাসওয়ার্ডের একাউন্টটি এখনো এডমিন প্যানেল থেকে অনুমোদন (Approve) দেওয়া হয়নি!
                            </p>
                            <p className="text-amber-700 text-xs mt-1">
                              এডমিন আপনার একাউন্ট অনুমোদন করলেই কেবল আপনি ভেরিফাই সম্পন্ন করে উইথড্র ফরম চালু করতে পারবেন। অনুগ্রহ করে অপেক্ষা করুন অথবা এডমিন সাপোর্টে যোগাযোগ করুন।
                            </p>
                          </>
                        ) : verifyError.type === 'rejected' ? (
                          <p className="font-bold">
                            দুঃখিত! এই একাউন্টটি এডমিন কর্তৃক বাতিল করা হয়েছে। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।
                          </p>
                        ) : verifyError.type === 'quota_exceeded' ? (
                          <p className="font-bold">
                            অনেক বেশি ট্রাফিকের কারণে ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর বা লিমিট রিসেট হলে আবার চেষ্টা করুন অথবা এডমিন সাপোর্টে যোগাযোগ করুন।
                          </p>
                        ) : verifyError.type === 'error' ? (
                          <p className="font-bold">সার্ভারের সাথে সংযোগ করা যাচ্ছে না। অনুগ্রহ করে ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।</p>
                        ) : (
                          <>
                            <p className="font-bold">
                              দুঃখিত! এই পাসওয়ার্ডটি আমাদের অনুমোদিত তালিকায় পাওয়া যায়নি।
                            </p>
                            <p className="text-red-600/90 text-xs mt-1">
                              এডমিন কর্তৃক অনুমোদিত না হলে উইথড্র ফরম খোলা সম্ভব নয়। অনুগ্রহ করে সঠিক পাসওয়ার্ড দিয়ে চেষ্টা করুন অথবা আগে রেজিস্ট্রেশন করে অনুমোদনের জন্য অপেক্ষা করুন।
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {(verifyError.type === 'not_found' || verifyError.type === 'pending' || verifyError.type === 'quota_exceeded' || verifyError.type === 'error') && (
                      <div className="flex flex-wrap gap-2 pt-1 pl-6">
                        {verifyError.type === 'not_found' && (
                          <Link
                            to="/register"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFCC00] hover:bg-[#eab308] text-black text-xs font-bold shadow-sm transition"
                          >
                            <UserPlus size={14} />
                            নতুন একাউন্ট খুলুন
                          </Link>
                        )}
                        <a
                          href={supportWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                        >
                          <MessageCircle size={14} />
                          এডমিন সাপোর্ট
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2.5">
                  <Button
                    type="submit"
                    size="lg"
                    fullWidth
                    disabled={isVerifying}
                    className="!bg-[#FFCC00] hover:!bg-[#eab308] !text-black font-black tracking-wide text-sm md:text-base py-3 md:py-3.5 rounded-xl border-none shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        সার্ভারে যাচাই করা হচ্ছে...
                      </>
                    ) : (
                      <>
                        <KeyRound size={18} />
                        ভেরিফাই করুন (Verify)
                      </>
                    )}
                  </Button>

                  <Link
                    to="/status"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 md:py-3.5 px-4 rounded-xl bg-[#1f2c37] hover:bg-[#2a3b49] text-white font-bold tracking-wide text-sm md:text-base shadow-sm hover:shadow-md transition-all active:scale-[0.99] no-underline"
                  >
                    <Search size={18} />
                    স্ট্যাটাস / অনুসন্ধান (Status)
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          /* STAGE 2: Verified -> Show Verified Header + Withdrawal Form */
          <>
            {/* Verified Account Badge Bar */}
            <div className="mb-3 md:mb-5 bg-emerald-950/90 border border-emerald-500/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-lg">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <p className="text-[11px] text-emerald-300 font-medium leading-tight">
                    সার্ভার ভেরিফিকেশন সম্পন্ন হয়েছে
                  </p>
                  <p className="text-sm md:text-base font-black text-white">
                    {verifiedAccountName ? (
                      <>
                        ইউজারনেম: <span className="text-[#FFCC00]">{verifiedAccountName}</span>
                      </>
                    ) : (
                      <span className="text-[#FFCC00]">পাসওয়ার্ড ভেরিফাইড</span>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetVerification}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-200 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw size={12} />
                পরিবর্তন করুন
              </button>
            </div>

            <Card className="border border-slate-200 shadow-md md:shadow-xl bg-white rounded-xl md:rounded-2xl">
              <CardContent className="p-3.5 md:p-8">
                <h2 className="text-sm md:text-lg font-bold mb-3 md:mb-6 flex items-center gap-2 text-[#2E2727]">
                  <span className="bg-[#2E2727] text-white h-5 w-5 md:h-6 md:w-6 rounded-full flex items-center justify-center text-[11px] md:text-xs">1</span>
                  {pageTitle}
                </h2>

                {instructionsText && (
                  <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 md:p-3 text-[11px] md:text-sm text-emerald-900 leading-relaxed whitespace-pre-line">
                    <strong>নির্দেশনা:</strong> {instructionsText}
                  </div>
                )}
                
                <form onSubmit={handleSubmit} className="space-y-3 md:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                    <Input
                      label="Gaming Username *"
                      placeholder="Enter your username"
                      value={formData.username}
                      onChange={(e) => {
                        setFormData({ ...formData, username: e.target.value });
                        if (duplicateWarning) setDuplicateWarning(null);
                      }}
                      error={errors.username}
                    />
                    <Input
                      label="Withdrawal Amount *"
                      type="number"
                      placeholder="e.g. 1000"
                      value={formData.amount}
                      onChange={(e) => {
                        setFormData({ ...formData, amount: e.target.value });
                        if (duplicateWarning) setDuplicateWarning(null);
                      }}
                      error={errors.amount}
                    />
                    <Select
                      label="Receive Method *"
                      value={formData.paymentMethod}
                      onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                      error={errors.paymentMethod}
                    >
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Rocket">Rocket</option>
                    </Select>
                    <Input
                      label="Receiving Number *"
                      placeholder="Where should we send money?"
                      value={formData.receivingNumber}
                      onChange={(e) => {
                        setFormData({ ...formData, receivingNumber: e.target.value });
                        if (duplicateWarning) setDuplicateWarning(null);
                      }}
                      error={errors.receivingNumber}
                    />
                  </div>
                  
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2.5 md:p-3 text-[11px] md:text-sm text-yellow-800 leading-relaxed">
                    <strong>গুরুত্বপূর্ণ:</strong> উত্তোলন (Withdrawal) ম্যানুয়ালি প্রসেস করা হয়। দয়া করে নিশ্চিত করুন যে আপনার রিসিভিং নাম্বারটি সঠিক আছে।
                  </div>

                  {activeDuplicateWarning && (
                    <div
                      role="alert"
                      data-testid="duplicate-withdrawal-warning"
                      className="rounded-xl p-3.5 md:p-4 bg-red-50 border-2 border-red-300 text-red-800 shadow-sm"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
                        <div className="space-y-1 text-xs md:text-sm">
                          <p className="font-black text-red-700">
                            সতর্কবার্তা: পরপর একই তথ্য দিয়ে উইথড্রো রিকোয়েস্ট পাঠানো যাবে না!
                          </p>
                          <p className="font-medium leading-relaxed">
                            আপনি ইতোমধ্যে <span className="font-bold">{activeDuplicateWarning.receivingNumber}</span> নাম্বারে{' '}
                            <span className="font-bold">৳{activeDuplicateWarning.amount}</span> টাকার একটি উইথড্রো রিকোয়েস্ট পাঠিয়েছেন।
                            অনুগ্রহ করে মোবাইল নাম্বার অথবা টাকার পরিমাণ পরিবর্তন করে আবার চেষ্টা করুন।
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <Button type="submit" size="lg" fullWidth disabled={isSubmitting} className="!bg-[#FFCC00] hover:!bg-[#eab308] !text-black font-black tracking-wider text-sm md:text-lg py-2.5 md:py-4 rounded-lg md:rounded-xl mt-2 md:mt-4 border-none shadow-lg hover:shadow-xl h-auto transition-all active:scale-[0.99]">
                    {isSubmitting ? 'SUBMITTING...' : 'SUBMIT WITHDRAWAL REQUEST'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Modal 
        isOpen={successModalOpen} 
        onClose={() => {
          setSuccessModalOpen(false);
          navigate('/status', { state: { requestId: newRequestId } });
        }}
        title="উইথড্র রিকোয়েস্ট গৃহীত হয়েছে"
      >
        <div className="text-center py-4">
          <div className="h-14 w-14 bg-emerald-500/15 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-lg md:text-xl font-bold mb-1.5 text-gray-900">রিকোয়েস্ট জমা সম্পন্ন!</h3>
          <p className="text-text-secondary text-xs md:text-sm mb-4">
            আপনার উইথড্র রিকোয়েস্ট Firebase ডাটাবেজে সংরক্ষিত হয়েছে এবং পর্যালোচনার জন্য পাঠানো হয়েছে।
          </p>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 mb-6">
            <p className="text-xs text-text-secondary mb-0.5">ট্র্যাকিং রিকোয়েস্ট আইডি</p>
            <p className="text-xl md:text-2xl font-bold tracking-widest text-brand-primary">{newRequestId}</p>
          </div>

          <div className="space-y-3">
            {lastWdData && (
              <button
                onClick={() => {
                  const waUrl = getWhatsAppUrlForWithdrawal(lastWdData);
                  window.open(waUrl, '_blank', 'noopener,noreferrer');
                }}
                className="w-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 text-sm md:text-base transition-colors shadow-sm"
              >
                <MessageCircle size={20} />
                WhatsApp-এ তথ্য পাঠান
              </button>
            )}

            <Button 
              fullWidth 
              onClick={() => {
                setSuccessModalOpen(false);
                navigate('/status', { state: { requestId: newRequestId } });
              }}
            >
              স্ট্যাটাস চেক করুন
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
