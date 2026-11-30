import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, 
  ShieldCheck, 
  Phone, 
  Wallet, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Clock, 
  MessageCircle, 
  LogOut,
  ExternalLink,
  CreditCard,
  CheckCircle2
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CONFIG } from '../config';
import { Button } from '../components/ui/Button';

export default function Profile() {
  const navigate = useNavigate();
  const { registrations, supportWhatsAppUrl } = useAppContext();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // 1. Check saved user in localStorage
    const saved = localStorage.getItem('world999_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
        return;
      } catch (e) {
        console.error(e);
      }
    }

    // 2. If no saved user, get the latest registration from context if available
    if (registrations.length > 0) {
      const latest = registrations[0];
      setUser({
        username: latest.username,
        mobile: latest.mobile,
        id: latest.id,
        status: latest.status || 'Approved',
        date: latest.date
      });
    }
  }, [registrations]);

  const handleLogout = () => {
    localStorage.removeItem('world999_user');
    setUser(null);
    navigate('/');
  };

  if (!user) {
    return (
      <div className="flex-1 bg-white py-12 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#1e1e1e] border border-slate-200 rounded-2xl p-6 text-center shadow-xl">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4 text-[#E5B54F]">
            <User className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">কোনো একাউন্ট লগইন করা নেই</h2>
          <p className="text-gray-300 text-sm mb-6">
            আপনার প্রোফাইল দেখতে অনুগ্রহ করে নতুন একটি একাউন্ট রেজিস্টার করুন অথবা লগইন করুন।
          </p>
          <div className="space-y-3">
            <Link 
              to="/register"
              className="block w-full bg-[#FFCC00] hover:bg-[#eab308] text-black font-bold py-3 rounded-xl transition-all text-sm tracking-wide"
            >
              নতুন একাউন্ট রেজিস্টার করুন
            </Link>
            <a 
              href={CONFIG.OFFICIAL_LOGIN_URL}
              className="block w-full bg-white/10 hover:bg-white/15 text-white font-medium py-3 rounded-xl transition-all text-sm"
            >
              অফিসিয়াল সাইটে লগইন
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-white py-6 md:py-10 px-3 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Profile Header Card */}
        <div className="bg-gradient-to-br from-[#1E1E1E] via-[#241F14] to-[#1A1A1A] border-2 border-[#E5B54F]/40 rounded-2xl p-5 md:p-8 shadow-2xl relative overflow-hidden">
          {/* Decorative ambient light */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#E5B54F]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 md:gap-6 relative z-10 text-center sm:text-left">
            {/* Avatar Crest */}
            <div className="relative">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-[#FFF4D0] via-[#E5B54F] to-[#B37822] p-0.5 shadow-[0_0_25px_rgba(229,181,79,0.5)]">
                <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-[#E5B54F]">
                  <User className="w-10 h-10 md:w-12 md:h-12" />
                </div>
              </div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-1 border-2 border-black shadow">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            {/* User Meta */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                <h1 className="text-xl md:text-2xl font-black text-white">{user.username}</h1>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] md:text-xs font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> একাউন্ট সক্রিয় ও ভেরিফাইড
                </span>
              </div>

              <p className="text-xs md:text-sm text-text-secondary flex items-center justify-center sm:justify-start gap-1.5 mb-3">
                <Phone className="w-3.5 h-3.5 text-[#E5B54F]" />
                <span>{user.mobile}</span>
                {user.id && (
                  <>
                    <span className="text-white/30">•</span>
                    <span className="text-[#E5B54F] font-mono text-[11px] bg-black/50 px-2 py-0.5 rounded border border-[#E5B54F]/30">
                      ID: {user.id}
                    </span>
                  </>
                )}
              </p>

              {/* Balance Bar */}
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-4 max-w-md">
                <div>
                  <p className="text-[10px] text-text-secondary uppercase tracking-wider font-semibold">মেইন ব্যালেন্স</p>
                  <p className="text-lg md:text-xl font-black text-[#E5B54F]">৳ ০.০০</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link 
                    to="/deposit"
                    className="bg-[#FFCC00] hover:bg-[#eab308] text-black font-bold text-xs px-3.5 py-1.5 rounded-lg transition-all shadow"
                  >
                    + ডিপোজিট
                  </Link>
                  <Link 
                    to="/withdraw"
                    className="bg-white/10 hover:bg-white/20 text-white font-medium text-xs px-3 py-1.5 rounded-lg transition-all"
                  >
                    উত্তোলন
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Quick Action Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link 
            to="/deposit"
            className="bg-[#1A1A1A] hover:bg-[#242424] border border-white/10 hover:border-[#E5B54F]/50 rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all shadow-sm group"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <ArrowDownCircle className="w-5 h-5" />
            </div>
            <span className="text-xs md:text-sm font-bold text-white">ডিপোজিট</span>
            <span className="text-[10px] text-text-secondary mt-0.5">টাকা জমা করুন</span>
          </Link>

          <Link 
            to="/withdraw"
            className="bg-[#1A1A1A] hover:bg-[#242424] border border-white/10 hover:border-[#E5B54F]/50 rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all shadow-sm group"
          >
            <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <ArrowUpCircle className="w-5 h-5" />
            </div>
            <span className="text-xs md:text-sm font-bold text-white">উত্তোলন</span>
            <span className="text-[10px] text-text-secondary mt-0.5">টাকা তুলুন</span>
          </Link>

          <Link 
            to="/status"
            className="bg-[#1A1A1A] hover:bg-[#242424] border border-white/10 hover:border-[#E5B54F]/50 rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all shadow-sm group"
          >
            <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <span className="text-xs md:text-sm font-bold text-white">লেনদেন হিস্ট্রি</span>
            <span className="text-[10px] text-text-secondary mt-0.5">স্ট্যাটাস চেক</span>
          </Link>

          <a 
            href={supportWhatsAppUrl || CONFIG.CONTACT_WHATSAPP}
            target="_blank"
            rel="noreferrer"
            className="bg-[#1A1A1A] hover:bg-[#242424] border border-white/10 hover:border-[#25D366]/50 rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all shadow-sm group"
          >
            <div className="w-10 h-10 rounded-full bg-[#25D366]/10 text-[#25D366] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span className="text-xs md:text-sm font-bold text-white">২৪/৭ সাপোর্ট</span>
            <span className="text-[10px] text-text-secondary mt-0.5">WhatsApp হেল্পলাইন</span>
          </a>
        </div>

        {/* Account Details & Security */}
        <div className="bg-[#1A1A1A] border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#E5B54F]" /> একাউন্ট তথ্য ও নিরাপত্তা
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs md:text-sm">
            <div className="bg-black/40 p-3 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-text-secondary">ইউজারনেম</span>
              <span className="text-white font-semibold">{user.username}</span>
            </div>
            <div className="bg-black/40 p-3 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-text-secondary">মোবাইল নম্বর</span>
              <span className="text-white font-semibold">{user.mobile}</span>
            </div>
            <div className="bg-black/40 p-3 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-text-secondary">ভেরিফিকেশন স্ট্যাটাস</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> ভেরিফাইড
              </span>
            </div>
            <div className="bg-black/40 p-3 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-text-secondary">নিবন্ধনের তারিখ</span>
              <span className="text-white font-semibold">
                {user.date ? new Date(user.date).toLocaleDateString('bn-BD') : 'আজ'}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/5">
            <a 
              href={CONFIG.OFFICIAL_LOGIN_URL} 
              className="text-xs text-[#E5B54F] hover:underline flex items-center gap-1"
            >
              <span>অফিসিয়াল পোর্টালে গেম খেলুন</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <button 
              onClick={handleLogout}
              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 bg-red-500/10 px-3 py-1.5 rounded border border-red-500/30 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
