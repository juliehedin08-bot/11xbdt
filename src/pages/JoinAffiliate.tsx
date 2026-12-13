import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Link2,
  Eye,
  EyeOff,
  Copy,
  Check,
  Clock,
  AlertCircle,
  Loader2,
  Users,
  Ticket,
  ExternalLink,
  LogOut,
  ArrowLeft,
  Home as HomeIcon,
  MessageCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../context/AppContext';
import { AffiliateAgent } from '../types';
import { buildAgentReferralLink } from '../utils/affiliateLinks';
import { BrandLogo } from '../components/brand/BrandLogo';
import { CONFIG } from '../config';

export default function JoinAffiliate() {
  const {
    loginAffiliateAgentOnServer,
    getAffiliateRegistrationCount,
    paymentSettings,
    supportWhatsAppUrl,
  } = useAppContext();

  const [lookupName, setLookupName] = useState('');
  const [lookupPassword, setLookupPassword] = useState('');
  const [showLookupPwd, setShowLookupPwd] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupPendingAgent, setLookupPendingAgent] = useState<AffiliateAgent | null>(null);
  const [approvedAgent, setApprovedAgent] = useState<{
    agent: AffiliateAgent;
    isCodeActive: boolean;
  } | null>(null);
  const [registeredCount, setRegisteredCount] = useState<number>(0);
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);

  const agentReferralLink = useMemo(() => {
    const code = approvedAgent?.agent.referralCode?.trim() || '';
    return code ? buildAgentReferralLink(code, paymentSettings?.affiliateDomain) : '';
  }, [approvedAgent, paymentSettings?.affiliateDomain]);

  useEffect(() => {
    const code = approvedAgent?.agent.referralCode?.trim() || '';
    if (!code) {
      setRegisteredCount(0);
      return;
    }
    let active = true;
    void getAffiliateRegistrationCount(code).then((count) => {
      if (active) setRegisteredCount(count);
    });
    return () => {
      active = false;
    };
  }, [approvedAgent, getAffiliateRegistrationCount]);

  const handleCopy = (text: string, type: 'code' | 'link') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(type);
    toast.success(type === 'link' ? 'এফিলিয়েট লিংক কপি হয়েছে!' : 'রেফারেল কোড কপি হয়েছে!');
    window.setTimeout(() => setCopiedField(null), 2000);
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupPendingAgent(null);
    setApprovedAgent(null);

    if (!lookupName.trim() || !lookupPassword) {
      setLookupError('অনুগ্রহ করে এফিলিয়েট নাম এবং পাসওয়ার্ড দিন');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await loginAffiliateAgentOnServer(lookupName, lookupPassword);
      if (res.success && res.agent) {
        setApprovedAgent({
          agent: res.agent,
          isCodeActive: res.isCodeActive !== false,
        });
        toast.success(`স্বাগতম ${res.agent.agentName}!`);
      } else if (res.reason === 'pending' && res.agent) {
        setLookupPendingAgent(res.agent);
      } else if (res.reason === 'rejected') {
        setLookupError('দুঃখিত! আপনার এফিলিয়েট আবেদনটি বাতিল করা হয়েছে।');
      } else if (res.reason === 'not_found') {
        setLookupError('এই নামে কোনো এফিলিয়েট পাওয়া যায়নি।');
      } else if (res.reason === 'invalid_credentials') {
        setLookupError('এফিলিয়েট নাম অথবা পাসওয়ার্ড সঠিক নয়।');
      } else if (res.reason === 'quota_exceeded') {
        setLookupError('অনেক বেশি ট্রাফিকের কারণে ডাটাবেজের দৈনিক ফ্রি লিমিট শেষ হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর বা লিমিট রিসেট হলে আবার চেষ্টা করুন।');
      } else {
        setLookupError('সার্ভার থেকে তথ্য যাচাই করতে সমস্যা হয়েছে।');
      }
    } catch {
      setLookupError('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const resetLookupState = () => {
    setApprovedAgent(null);
    setLookupPendingAgent(null);
    setLookupError('');
    setLookupPassword('');
  };

  return (
    <div className="bg-[#FFBA15] text-black flex-1 flex flex-col">
      {/* Main Content Card */}
      <div className="container mx-auto px-3 md:px-4 pt-5 pb-8 md:pt-8 md:pb-12 flex-1 flex flex-col items-center">
        <div className="w-full max-w-md bg-[#14161f] text-white border border-black/20 rounded-2xl shadow-2xl overflow-hidden">
          {/* Dark Header: Icon-only Back & Home + Centered Join Affiliate + Centered Contact Us & WhatsApp */}
          <div className="px-4 sm:px-5 py-4 bg-[#0b0d13] border-b border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/register"
                aria-label="রেজিস্টার পেজ"
                title="রেজিস্টার পেজ"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[#FFCC00] flex items-center justify-center transition shrink-0 no-underline"
              >
                <ArrowLeft size={18} />
              </Link>

              <div className="flex items-center justify-center">
                <BrandLogo className="h-10 sm:h-12 w-auto" />
              </div>

              <Link
                to="/"
                aria-label="হোম"
                title="হোম"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition shrink-0 no-underline"
              >
                <HomeIcon size={18} />
              </Link>
            </div>

            <div className="flex items-center justify-center gap-3 flex-nowrap">
              <span className="text-[18px] sm:text-[20px] font-extrabold text-white whitespace-nowrap leading-none">
                Contact Us
              </span>
              <a
                href={supportWhatsAppUrl || CONFIG.CONTACT_WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm sm:text-base shadow-md transition no-underline whitespace-nowrap shrink-0 leading-none"
              >
                <MessageCircle size={17} />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {approvedAgent ? (
              <div className="space-y-4">
                <div className="bg-[#0b0d13] border border-emerald-500/35 rounded-2xl p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div>
                      <p className="text-[11px] text-gray-400">এফিলিয়েট নাম</p>
                      <p className="text-base font-black text-white">
                        {approvedAgent.agent.agentName}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        approvedAgent.isCodeActive
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : 'bg-red-500/15 text-red-300 border-red-500/35'
                      }`}
                    >
                      {approvedAgent.isCodeActive ? 'সক্রিয় এফিলিয়েট' : 'কোড বন্ধ আছে'}
                    </span>
                  </div>

                  {/* Referral Code */}
                  <div className="bg-[#14161f] border border-white/10 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-gray-400 flex items-center gap-1.5">
                        <Ticket size={13} className="text-[#FFCC00]" />
                        আপনার রেফারেল কোড
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(approvedAgent.agent.referralCode || '', 'code')}
                        className="text-xs font-bold text-[#FFCC00] hover:text-yellow-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'code' ? <Check size={13} /> : <Copy size={13} />}
                        {copiedField === 'code' ? 'কপি হয়েছে' : 'কোড কপি'}
                      </button>
                    </div>
                    <p className="font-mono font-black text-lg text-[#FFCC00] tracking-wide">
                      {approvedAgent.agent.referralCode}
                    </p>
                  </div>

                  {/* Affiliate Referral Link */}
                  <div className="bg-[#14161f] border border-emerald-500/30 rounded-xl p-3 space-y-2">
                    <span className="text-[11px] text-emerald-300 font-bold flex items-center gap-1.5">
                      <Link2 size={13} />
                      আপনার নিজস্ব এফিলিয়েট লিংক
                    </span>
                    <div className="bg-[#0b0d13] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white break-all select-all">
                      {agentReferralLink}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(agentReferralLink, 'link')}
                        className="flex-1 py-2 px-3 rounded-lg bg-[#148035] hover:bg-[#199941] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedField === 'link' ? <Check size={14} /> : <Copy size={14} />}
                        {copiedField === 'link' ? 'লিংক কপি হয়েছে!' : 'লিংক কপি করুন'}
                      </button>
                      <a
                        href={agentReferralLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white font-bold text-xs inline-flex items-center gap-1 no-underline"
                      >
                        <ExternalLink size={13} />
                        ওপেন
                      </a>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      এই লিংকে ক্লিক করে কেউ রেজিস্টার করতে গেলে রেফারেল কোডের ঘরে আপনার কোড (
                      <strong className="text-white">{approvedAgent.agent.referralCode}</strong>) অটোমেটিক বসে যাবে।
                    </p>
                  </div>

                  {/* Total Registered Count */}
                  <div className="flex items-center justify-between bg-[#14161f] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs">
                    <span className="text-gray-300 flex items-center gap-1.5">
                      <Users size={14} className="text-purple-400" />
                      আপনার রেফারে মোট রেজিস্ট্রেশন:
                    </span>
                    <span className="font-black text-purple-300 text-sm">
                      {registeredCount} জন
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetLookupState}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-gray-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut size={14} />
                  অন্য এফিলিয়েট অ্যাকাউন্ট দিয়ে দেখুন
                </button>
              </div>
            ) : lookupPendingAgent ? (
              <div className="bg-[#0b0d13] border border-amber-500/35 rounded-2xl p-5 text-center space-y-3.5">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
                  <Clock size={24} />
                </div>
                <h2 className="text-base font-black text-white">আবেদন অনুমোদনের অপেক্ষায়</h2>
                <p className="text-xs text-gray-300 leading-relaxed">
                  <strong className="text-[#FFCC00]">{lookupPendingAgent.agentName}</strong>, আপনার এফিলিয়েট আবেদনটি এখনো অ্যাডমিন প্যানেল থেকে অনুমোদন দেওয়া হয়নি। অনুমোদিত হলেই এখান থেকে আপনার কোড ও লিংক পাবেন।
                </p>
                <button
                  type="button"
                  onClick={resetLookupState}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer"
                >
                  ফিরে যান
                </button>
              </div>
            ) : (
              <form onSubmit={handleLookupSubmit} className="space-y-3.5">
                <div className="flex items-center justify-center gap-2 pb-2.5 border-b border-white/10">
                  <div className="w-7 h-7 rounded-lg bg-[#FFCC00] text-black flex items-center justify-center">
                    <Link2 size={15} />
                  </div>
                  <h1 className="text-base sm:text-lg font-black text-[#FFCC00]">
                    Join Affiliate
                  </h1>
                </div>

                <p className="text-xs text-gray-300 bg-[#0b0d13] border border-white/10 rounded-xl p-3 leading-relaxed">
                  অনুমোদিত এফিলিয়েটরা আপনার <strong className="text-[#FFCC00]">এফিলিয়েট নাম ও পাসওয়ার্ড</strong> দিয়ে লগইন করে নিজের রেফারেল কোড ও লিংক বের করতে পারবেন।
                </p>

                <div>
                  <label className="block text-xs font-bold text-gray-200 mb-1">
                    এফিলিয়েটের নাম (Affiliate Name) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lookupName}
                    onChange={(e) => {
                      setLookupName(e.target.value);
                      if (lookupError) setLookupError('');
                    }}
                    placeholder="আপনার এফিলিয়েট নাম লিখুন"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d13] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-200 mb-1">
                    পাসওয়ার্ড <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showLookupPwd ? 'text' : 'password'}
                      required
                      value={lookupPassword}
                      onChange={(e) => {
                        setLookupPassword(e.target.value);
                        if (lookupError) setLookupError('');
                      }}
                      placeholder="আপনার এফিলিয়েট পাসওয়ার্ড লিখুন"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#0b0d13] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLookupPwd((p) => !p)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white cursor-pointer"
                    >
                      {showLookupPwd ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                  </div>
                </div>

                {lookupError && (
                  <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-3 py-2.5 text-xs text-red-300 font-semibold flex items-start gap-2">
                    <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
                    <span>{lookupError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-3 px-4 rounded-xl bg-[#FFCC00] hover:bg-[#eab308] text-black font-black text-sm flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {isLoggingIn ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      যাচাই করা হচ্ছে...
                    </>
                  ) : (
                    <>
                      <Link2 size={16} />
                      এফিলিয়েট লিংক ও কোড দেখুন
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
