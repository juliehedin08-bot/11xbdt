import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, CheckCircle2, ShieldCheck, AlertCircle, Loader2, UserCheck, MessageCircle, RefreshCw, UserPlus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAppContext } from '../context/AppContext';
import { GatewayLogo } from '../components/payment/GatewayLogos';
import bannerImg from '../assets/images/casino_deposit_bg_1789667599162.jpg.jpg';

export default function Deposit() {
  const navigate = useNavigate();
  const { paymentSettings, addDeposit, getWhatsAppUrlForDeposit, verifyUsernameOnServer, supportWhatsAppUrl } = useAppContext();

  // Step 0: Server Username Verification Gate
  const [verifyInput, setVerifyInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedUsername, setVerifiedUsername] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<{ type: 'not_found' | 'pending' | 'rejected' | 'empty' | 'quota_exceeded' | 'error'; checkedName?: string } | null>(null);
  
  const [formData, setFormData] = useState({
    username: '',
    gamingId: '',
    paymentMethod: paymentSettings.paymentMethod,
    amount: '',
    senderNumber: '',
    transactionId: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [newRequestId, setNewRequestId] = useState('');
  const [lastDepData, setLastDepData] = useState<any>(null);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = verifyInput.trim();
    if (!trimmed || trimmed.length < 2) {
      setVerifyError({ type: 'empty' });
      toast.error('অনুগ্রহ করে আপনার সঠিক ইউজারনেম লিখুন');
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const res = await verifyUsernameOnServer(trimmed);
      if (res.verified && res.canonicalUsername) {
        setVerifiedUsername(res.canonicalUsername);
        setFormData(prev => ({ ...prev, username: res.canonicalUsername! }));
        toast.success(`ভেরিফাই সফল! স্বাগতম ${res.canonicalUsername}`);
      } else {
        setVerifiedUsername(null);
        const reason = res.reason || 'not_found';
        setVerifyError({ type: reason, checkedName: trimmed });
        toast.error(
          reason === 'pending'
            ? 'এই ইউজারনেমটি এখনো এডমিন প্যানেল থেকে অনুমোদন দেওয়া হয়নি!'
            : reason === 'rejected'
            ? 'দুঃখিত! এই ইউজারনেমটি বাতিল করা হয়েছে'
            : reason === 'quota_exceeded'
            ? 'ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে — অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন'
            : reason === 'error'
            ? 'সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে'
            : 'দুঃখিত! এই ইউজারনেমটি সার্ভারে পাওয়া যায়নি'
        );
      }
    } catch {
      setVerifyError({ type: 'error', checkedName: trimmed });
      toast.error('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResetVerification = () => {
    setVerifiedUsername(null);
    setVerifyError(null);
    setFormData(prev => ({ ...prev, username: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!verifiedUsername || !formData.username) newErrors.username = 'Username verification is required';
    if (!formData.paymentMethod) newErrors.paymentMethod = 'Payment method is required';
    if (!formData.amount || isNaN(Number(formData.amount)) || Number(formData.amount) < paymentSettings.minimumDeposit) {
      newErrors.amount = `Amount must be at least ৳${paymentSettings.minimumDeposit}`;
    }
    if (!formData.senderNumber) newErrors.senderNumber = 'Sender number is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedUsername) {
      toast.error('প্রথমে ইউজারনেম ভেরিফাই করুন');
      return;
    }
    if (!validate()) {
      toast.error('Please check the form for errors');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const depPayload = {
        username: verifiedUsername,
        gamingId: formData.gamingId || 'N/A',
        paymentMethod: formData.paymentMethod,
        amount: Number(formData.amount),
        senderNumber: formData.senderNumber,
        transactionId: formData.transactionId || '',
      };
      
      const id = await addDeposit(depPayload);
      setNewRequestId(id);
      setLastDepData({ ...depPayload, id, status: 'Pending', date: new Date().toISOString() });
      setIsSubmitting(false);
      setSuccessModalOpen(true);
      toast.success('ডিপোজিট রিকোয়েস্ট সফলভাবে জমা হয়েছে');
    } catch (e) {
      console.error(e);
      setIsSubmitting(false);
      toast.error('ডিপোজিট রিকোয়েস্ট জমা দিতে সমস্যা হয়েছে');
    }
  };

  // Dynamic payment details based on selected method and admin settings
  const getPaymentDetails = (method: string) => {
    switch (method) {
      case 'bKash':
        return {
          number: paymentSettings.bkashNumber || paymentSettings.paymentNumber || '01700000000',
          type: paymentSettings.bkashType || paymentSettings.accountType || 'Personal',
          bankDetails: null
        };
      case 'Nagad':
        return {
          number: paymentSettings.nagadNumber || '01600000000',
          type: paymentSettings.nagadType || 'Personal',
          bankDetails: null
        };
      case 'Rocket':
        return {
          number: paymentSettings.rocketNumber || '01900000000',
          type: paymentSettings.rocketType || 'Agent',
          bankDetails: null
        };
      case 'Upay':
        return {
          number: paymentSettings.upayNumber || '01800000000',
          type: paymentSettings.upayType || 'Personal',
          bankDetails: null
        };
      case 'Bank Deposit':
      case 'Bank Transfer':
        return {
          number: paymentSettings.bankNumber || '1234-5678-9012-3456',
          type: paymentSettings.bankType || 'Current Account',
          bankDetails: {
            bankName: paymentSettings.bankName || 'Dutch Bangla Bank',
            branch: paymentSettings.bankBranch || '',
            accountName: paymentSettings.bankAccountName || ''
          }
        };
      default:
        return {
          number: paymentSettings.bkashNumber || paymentSettings.paymentNumber || '01700000000',
          type: paymentSettings.bkashType || paymentSettings.accountType || 'Personal',
          bankDetails: null
        };
    }
  };

  const currentDetails = getPaymentDetails(formData.paymentMethod);
  const activeBanner = paymentSettings?.depositBannerUrl || bannerImg;
  const pageTitle = paymentSettings?.depositPageTitle || "Payment Instructions";
  const noticeText = paymentSettings?.depositNoticeText || paymentSettings?.instructions || "টাকা পাঠানোর আগে পেমেন্ট নাম্বারটি সতর্কতার সাথে যাচাই করুন। সেন্ড মানি করে পেমেন্ট সম্পন্ন করার পর, যাচাইকরণের জন্য নিচে আপনার লেনদেনের তথ্য জমা দিন।";

  return (
    <div className="flex-1 bg-white flex flex-col pb-8 md:pb-12">
      
      {/* Header Banner - Clean Image Only */}
      <div className="w-full relative">
        <img 
          src={activeBanner} 
          alt="Deposit Banner" 
          className="w-full h-auto max-h-[140px] sm:max-h-[220px] md:max-h-[350px] object-cover object-top border-b-2 border-[#1A1A1A]" 
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="container mx-auto max-w-3xl px-3 md:px-4 py-4 md:py-8 relative z-10 -mt-2 md:-mt-4">
        
        {/* STAGE 1: Username Server Verification Gate */}
        {!verifiedUsername ? (
          <Card className="border border-slate-200 shadow-xl bg-white rounded-xl md:rounded-2xl overflow-hidden">
            <CardContent className="p-5 md:p-8">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 rounded-xl bg-[#1f2c37]/10 text-[#1f2c37] flex items-center justify-center shrink-0 border border-[#1f2c37]/25">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h2 className="text-base md:text-xl font-black text-[#2E2727]">
                    ইউজারনেম যাচাই করুন
                  </h2>
                  <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                    আপনার ইউজারনেম এডমিন প্যানেল থেকে অনুমোদিত হলেই কেবল ডিপোজিট ফরম চালু হবে।
                  </p>
                </div>
              </div>

              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs md:text-sm font-bold text-gray-700 mb-1.5">
                    আপনার গেমিং ইউজারনেম (Gaming Username) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => {
                      setVerifyInput(e.target.value);
                      if (verifyError) setVerifyError(null);
                    }}
                    placeholder="উদাহরণ: rahim123"
                    autoFocus
                    className="w-full px-4 py-3 md:py-3.5 rounded-xl border-2 border-gray-200 bg-gray-50 text-sm md:text-base font-bold text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:border-[#1f2c37] focus:bg-white transition-all"
                  />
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
                          <p className="font-bold">অনুগ্রহ করে কমপক্ষে ২ অক্ষরের সঠিক ইউজারনেম লিখুন।</p>
                        ) : verifyError.type === 'pending' ? (
                          <>
                            <p className="font-bold">
                              "{verifyError.checkedName}" ইউজারনেমটি এখনো এডমিন প্যানেল থেকে অনুমোদন (Approve) দেওয়া হয়নি!
                            </p>
                            <p className="text-amber-700 text-xs mt-1">
                              এডমিন আপনার একাউন্ট অনুমোদন করলেই কেবল আপনি ভেরিফাই সম্পন্ন করে ডিপোজিট ফরম চালু করতে পারবেন। অনুগ্রহ করে অপেক্ষা করুন অথবা এডমিন সাপোর্টে যোগাযোগ করুন।
                            </p>
                          </>
                        ) : verifyError.type === 'rejected' ? (
                          <p className="font-bold">
                            দুঃখিত! "{verifyError.checkedName}" ইউজারনেমটি এডমিন কর্তৃক বাতিল করা হয়েছে। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।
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
                              দুঃখিত! "{verifyError.checkedName}" ইউজারনেমটি আমাদের অনুমোদিত তালিকায় পাওয়া যায়নি।
                            </p>
                            <p className="text-red-600/90 text-xs mt-1">
                              এডমিন কর্তৃক অনুমোদিত না হলে ডিপোজিট ফরম খোলা সম্ভব নয়। অনুগ্রহ করে সঠিক ইউজারনেম দিয়ে চেষ্টা করুন অথবা আগে রেজিস্ট্রেশন করে অনুমোদনের জন্য অপেক্ষা করুন।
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
                        <UserCheck size={18} />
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
          /* STAGE 2: Verified -> Show Verified Header + Both Deposit Forms */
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
                    ইউজারনেম: <span className="text-[#FFCC00]">{verifiedUsername}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetVerification}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-200 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
              >
                <RefreshCw size={12} />
                পরিবর্তন করুন
              </button>
            </div>

            {/* Form 1: Payment Instructions & Number */}
            <Card className="mb-3 md:mb-8 border-none shadow-md md:shadow-xl bg-white rounded-xl md:rounded-2xl">
              <CardContent className="p-3.5 md:p-8">
                <h2 className="text-sm md:text-lg font-bold mb-3 md:mb-6 flex items-center gap-2 text-[#2E2727]">
                  <span className="bg-[#2E2727] text-white h-5 w-5 md:h-6 md:w-6 rounded-full flex items-center justify-center text-[11px] md:text-xs">1</span>
                  {pageTitle}
                </h2>
                
                <div className="bg-gray-50 rounded-lg md:rounded-xl p-3 md:p-6 mb-3 md:mb-6 border border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 items-end">
                    <div>
                      <Select
                        label="Payment Method"
                        value={formData.paymentMethod}
                        onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                      >
                        <option value="bKash">bKash (বিকাশ)</option>
                        <option value="Nagad">Nagad (নগদ)</option>
                        <option value="Rocket">Rocket (রকেট)</option>
                        <option value="Upay">Upay (উপায়)</option>
                        <option value="Bank Deposit">Bank Deposit (ব্যাংক ডিপোজিট)</option>
                      </Select>
                    </div>
                    <div className="pb-1 md:pb-2">
                      <p className="text-xs md:text-sm text-gray-500 mb-0.5 md:mb-1 font-medium">Account Type</p>
                      <p className="text-sm md:text-lg font-bold text-gray-800">{currentDetails.type}</p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-xs md:text-sm text-gray-500 mb-0.5 md:mb-1 font-medium">
                        {formData.paymentMethod === 'Bank Deposit' || formData.paymentMethod === 'Bank Transfer' ? 'Bank Account Number' : 'Payment Number'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 md:gap-3">
                        <GatewayLogo gateway={formData.paymentMethod} size="md" className="w-10 h-10 md:w-11 md:h-11 shadow-sm" />
                        <p className={`text-lg md:text-2xl font-black tracking-wider ${
                          formData.paymentMethod === 'bKash' ? 'text-[#E2136E]' :
                          formData.paymentMethod === 'Nagad' ? 'text-[#F7941D]' :
                          formData.paymentMethod === 'Rocket' ? 'text-[#8C3494]' :
                          formData.paymentMethod === 'Upay' ? 'text-[#005697]' :
                          'text-emerald-700'
                        }`}>
                          {currentDetails.number}
                        </p>
                        <Button size="sm" onClick={() => {
                          navigator.clipboard.writeText(currentDetails.number);
                          toast.success(`${formData.paymentMethod} নম্বর কপি করা হয়েছে!`);
                        }} className="gap-1.5 bg-[#2E2727] text-white hover:bg-black rounded-md md:rounded-lg text-xs md:text-sm py-1 px-2.5 h-8 md:h-9">
                          <Copy size={14} /> COPY
                        </Button>
                      </div>

                      {/* Bank Extra Details if Bank Deposit */}
                      {currentDetails.bankDetails && (
                        <div className="mt-3 pt-3 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-gray-100/70 p-2.5 rounded-lg">
                          <div>
                            <span className="text-gray-500 block">ব্যাংকের নাম:</span>
                            <strong className="text-gray-900 font-bold">{currentDetails.bankDetails.bankName}</strong>
                          </div>
                          {currentDetails.bankDetails.branch && (
                            <div>
                              <span className="text-gray-500 block">শাখা (Branch):</span>
                              <strong className="text-gray-900 font-bold">{currentDetails.bankDetails.branch}</strong>
                            </div>
                          )}
                          {currentDetails.bankDetails.accountName && (
                            <div>
                              <span className="text-gray-500 block">হোল্ডারের নাম:</span>
                              <strong className="text-gray-900 font-bold">{currentDetails.bankDetails.accountName}</strong>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2.5 md:p-3 text-[11px] md:text-sm text-yellow-800 leading-relaxed whitespace-pre-line">
                  <strong>গুরুত্বপূর্ণ:</strong> {noticeText}
                  <br/>সর্বনিম্ন ডিপোজিট: ৳{paymentSettings.minimumDeposit}
                </div>
              </CardContent>
            </Card>

            {/* Form 2: Submit Transaction */}
            <Card className="border-none shadow-md md:shadow-xl bg-white rounded-xl md:rounded-2xl">
              <CardContent className="p-3.5 md:p-8">
                <h2 className="text-sm md:text-lg font-bold mb-3 md:mb-6 flex items-center gap-2 text-[#2E2727]">
                  <span className="bg-[#2E2727] text-white h-5 w-5 md:h-6 md:w-6 rounded-full flex items-center justify-center text-[11px] md:text-xs">2</span>
                  Submit Transaction
                </h2>
                
                <form onSubmit={handleSubmit} className="space-y-3 md:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                    <div>
                      <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-1.5 flex items-center justify-between">
                        <span>Gaming Username *</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 size={11} /> Verified
                        </span>
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={verifiedUsername}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-emerald-300 bg-emerald-50/60 text-sm md:text-base font-bold text-gray-900 cursor-not-allowed focus:outline-none"
                      />
                    </div>
                    <Select
                      label="Payment Method *"
                      value={formData.paymentMethod}
                      onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                      error={errors.paymentMethod}
                    >
                      <option value="bKash">bKash (বিকাশ)</option>
                      <option value="Nagad">Nagad (নগদ)</option>
                      <option value="Rocket">Rocket (রকেট)</option>
                      <option value="Upay">Upay (উপায়)</option>
                      <option value="Bank Deposit">Bank Deposit (ব্যাংক ডিপোজিট)</option>
                    </Select>
                    <Input
                      label="Deposit Amount *"
                      type="number"
                      placeholder="e.g. 1000"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      error={errors.amount}
                    />
                    <Input
                      label="Sender Number *"
                      placeholder="Number you sent money from"
                      value={formData.senderNumber}
                      onChange={(e) => setFormData({ ...formData, senderNumber: e.target.value })}
                      error={errors.senderNumber}
                    />
                  </div>
                  
                  <Button type="submit" size="lg" fullWidth disabled={isSubmitting} className="!bg-[#FFCC00] hover:!bg-[#eab308] !text-black font-black tracking-wider text-sm md:text-lg py-2.5 md:py-4 rounded-lg md:rounded-xl mt-2 md:mt-4 border-none shadow-lg hover:shadow-xl h-auto transition-all active:scale-[0.99]">
                    {isSubmitting ? 'SUBMITTING...' : 'SUBMIT DEPOSIT REQUEST'}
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
        title="ডিপোজিট রিকোয়েস্ট গৃহীত হয়েছে"
      >
        <div className="text-center py-4">
          <div className="h-14 w-14 bg-emerald-500/15 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-lg md:text-xl font-bold mb-1.5 text-gray-900">রিকোয়েস্ট জমা সম্পন্ন!</h3>
          <p className="text-text-secondary text-xs md:text-sm mb-4">
            আপনার ডিপোজিট রিকোয়েস্ট Firebase ডাটাবেজে সংরক্ষিত হয়েছে এবং অ্যাডমিনের কাছে পাঠানো হয়েছে।
          </p>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 mb-6">
            <p className="text-xs text-text-secondary mb-0.5">ট্র্যাকিং রিকোয়েস্ট আইডি</p>
            <p className="text-xl md:text-2xl font-bold tracking-widest text-brand-primary">{newRequestId}</p>
          </div>

          <div className="space-y-3">
            {lastDepData && (
              <button
                onClick={() => {
                  const waUrl = getWhatsAppUrlForDeposit(lastDepData);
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
