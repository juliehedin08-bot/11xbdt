import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Play, 
  Video, 
  ExternalLink, 
  Film, 
  CheckCircle2, 
  HelpCircle, 
  Sparkles, 
  Maximize2, 
  Settings,
  ShieldCheck,
  Smartphone,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CONFIG } from '../config';
import { useAppContext } from '../context/AppContext';
import { getEmbedVideoUrl } from '../lib/videoUtils';
import { TutorialCategory, TutorialVideo } from '../types';

export function HowItWorks() {
  const { tutorials, isAdmin } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState<TutorialCategory>('all');
  const [activeVideoModal, setActiveVideoModal] = useState<TutorialVideo | null>(null);

  const categories: { key: TutorialCategory; label: string; count: number }[] = [
    { key: 'all', label: 'সকল ভিডিও', count: tutorials.length },
    { key: 'register', label: 'একাউন্ট তৈরি', count: tutorials.filter(t => t.category === 'register').length },
    { key: 'deposit', label: 'ডিপোজিট গাইড', count: tutorials.filter(t => t.category === 'deposit').length },
    { key: 'withdraw', label: 'উইথড্র গাইড', count: tutorials.filter(t => t.category === 'withdraw').length },
    { key: 'general', label: 'অন্যান্য', count: tutorials.filter(t => t.category === 'general').length },
  ];

  const filteredTutorials = selectedCategory === 'all' 
    ? tutorials 
    : tutorials.filter(t => t.category === selectedCategory);

  const getCategoryBadge = (cat: TutorialVideo['category']) => {
    switch (cat) {
      case 'register':
        return { text: 'একাউন্ট তৈরি', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' };
      case 'deposit':
        return { text: 'ডিপোজিট গাইড', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
      case 'withdraw':
        return { text: 'উইথড্র গাইড', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
      default:
        return { text: 'সাধারণ গাইড', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
    }
  };

  const steps = [
    {
      num: "01",
      title: "রেজিস্ট্রেশন করুন",
      desc: "উপরের 'REGISTER' বাটনে ক্লিক করে আপনার মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে একাউন্ট তৈরি করুন।"
    },
    {
      num: "02",
      title: "টাকা ডিপোজিট করুন",
      desc: "ডিপোজিট পেজে প্রদর্শিত বিকাশ, নগদ বা রকেট নম্বরে সেন্ড মানি করে TrxID দিয়ে সাবমিট করুন।"
    },
    {
      num: "03",
      title: "পছন্দের গেম খেলুন",
      desc: "ডিপোজিট অনুমোদিত হলে সরাসরি গেম লিংকে প্রবেশ করে আপনার অ্যাকাউন্টে খেলুন।"
    },
    {
      num: "04",
      title: "সহজে উইথড্র নিন",
      desc: "উত্তোলন (Withdraw) ফর্মে আপনার বিকাশ/নগদ নম্বর দিয়ে সাবমিট করলেই টাকা আপনার নম্বরে পৌঁছে যাবে।"
    }
  ];

  return (
    <div className="flex-1 bg-white text-slate-900 py-6 md:py-12 px-3 sm:px-4 md:px-6 min-h-screen">
      <div className="max-w-5xl mx-auto">
        
        {/* Admin Shortcut Banner */}
        {isAdmin && (
          <div className="mb-6 bg-amber-50 border border-amber-300 rounded-xl p-3 md:p-4 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5 text-amber-900 text-xs md:text-sm font-medium">
              <Settings size={18} className="animate-spin-slow shrink-0" />
              <span>আপনি অ্যাডমিন হিসেবে লগইন আছেন। ভিডিও যোগ বা পরিবর্তনের জন্য অ্যাডমিন প্যানেলে যান।</span>
            </div>
            <Link 
              to="/admin/tutorials" 
              className="bg-[#FFCC00] hover:bg-[#eab308] text-black font-bold text-xs md:text-sm px-3.5 py-1.5 rounded-lg whitespace-nowrap shadow transition"
            >
              ভিডিও ম্যানেজ করুন
            </Link>
          </div>
        )}

        {/* Hero Header */}
        <div className="text-center mb-8 md:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1f2c37]/80 border border-[#3c5466] text-[#FFCC00] text-xs font-semibold uppercase tracking-wider mb-3">
            <Film size={14} />
            <span>টিউটোরিয়াল ও হেল্প গাইড</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-5xl font-black tracking-tight mb-3 text-[#1f2c37]">
            কিভাবে একাউন্ট, ডিপোজিট ও উইথড্র করবেন?
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            ভিডিও টিউটোরিয়াল দেখে খুব সহজেই মাত্র ২ মিনিটে {CONFIG.BRAND_NAME} এ একাউন্ট তৈরি ও লেনদেন সম্পন্ন করুন।
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-3 mb-6 md:mb-10 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition-all whitespace-nowrap flex items-center gap-1.5 shadow-sm ${
                selectedCategory === cat.key
                  ? 'bg-[#FFCC00] text-black shadow-[#FFCC00]/20 shadow-md scale-105'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              <span>{cat.label}</span>
              <span className={`text-[10px] sm:text-xs px-1.5 py-0.2 rounded-full font-bold ${
                selectedCategory === cat.key ? 'bg-black/20 text-black' : 'bg-slate-200 text-slate-600'
              }`}>
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        {/* Video Tutorials Grid */}
        {filteredTutorials.length === 0 ? (
          <div className="bg-[#181c28] border border-white/10 rounded-2xl p-8 md:p-14 text-center my-6">
            <Film size={48} className="mx-auto text-gray-500 mb-3" />
            <h3 className="text-base sm:text-lg font-bold text-white mb-1">এই ক্যাটাগরিতে এখনো কোনো ভিডিও যোগ করা হয়নি</h3>
            <p className="text-xs sm:text-sm text-gray-400 max-w-md mx-auto mb-4">
              অ্যাডমিন প্যানেল থেকে খুব সহজেই গুগল ড্রাইভের ভিডিও লিংক যোগ করতে পারবেন।
            </p>
            {isAdmin && (
              <Link to="/admin/tutorials" className="inline-block bg-[#FFCC00] text-black font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm">
                + নতুন ভিডিও যোগ করুন
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8 mb-12">
            {filteredTutorials.map((tut) => {
              const videoData = getEmbedVideoUrl(tut.videoUrl);
              const badge = getCategoryBadge(tut.category);

              return (
                <div 
                  key={tut.id} 
                  className="bg-[#181d2a] border border-white/10 rounded-2xl overflow-hidden shadow-xl hover:border-yellow-500/30 transition-all flex flex-col group"
                >
                  {/* Video Player Container (16:9 Aspect Ratio) */}
                  <div className="relative aspect-video w-full bg-black overflow-hidden border-b border-white/10">
                    {videoData.embedUrl ? (
                      <iframe
                        src={videoData.embedUrl}
                        title={tut.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-gray-400">
                        <Video size={36} className="text-gray-500 mb-2" />
                        <span className="text-xs">ভিডিও লিংক লোড করা যায়নি</span>
                      </div>
                    )}

                    {/* Expand / Direct Open Button (Top Right of Player) */}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-90 hover:opacity-100">
                      <a
                        href={tut.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-black/75 hover:bg-black text-white text-[10px] sm:text-xs font-medium px-2.5 py-1 rounded-md flex items-center gap-1 backdrop-blur-sm shadow border border-white/20 transition"
                        title="গুগল ড্রাইভ বা মূল লিংকে ওপেন করুন"
                      >
                        <ExternalLink size={12} />
                        <span>মূল লিংক</span>
                      </a>
                    </div>
                  </div>

                  {/* Card Content & Meta */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Category Badge & Source Tag */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className={`text-[11px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold border ${badge.color}`}>
                          {badge.text}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium">
                          {videoData.sourceType === 'drive' ? 'Google Drive Video' : videoData.sourceType === 'youtube' ? 'YouTube Video' : 'Direct Video'}
                        </span>
                      </div>

                      {/* Video Title */}
                      <h3 className="text-base sm:text-lg font-bold text-white mb-2 leading-snug group-hover:text-[#FFCC00] transition-colors">
                        {tut.title}
                      </h3>

                      {/* Description */}
                      {tut.description && (
                        <p className="text-gray-300 text-xs sm:text-sm leading-relaxed mb-4">
                          {tut.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
                      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                        <CheckCircle2 size={13} />
                        সম্পূর্ণ নিরাপদ নির্দেশিকা
                      </span>
                      <a
                        href={tut.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#FFCC00] hover:underline font-semibold flex items-center gap-1 text-xs"
                      >
                        ড্রাইভে ফুলস্ক্রিন দেখুন &rarr;
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Helpful Notice Box for Users */}
        <div className="bg-[#1b2232] border border-blue-500/20 rounded-2xl p-4 sm:p-6 mb-12 shadow-lg">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <HelpCircle size={22} />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-white mb-1">
                ভিডিও প্লে হতে সমস্যা হলে কি করবেন?
              </h4>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed mb-2.5">
                যদি গুগল ড্রাইভের ভিডিও সরাসরি প্লে না হয়, তবে ভিডিও কার্ডের উপরের <strong>"মূল লিংক"</strong> বাটনে ক্লিক করলেই গুগল ড্রাইভ অ্যাপ বা ব্রাউজারে সরাসরি হাই-কোয়ালিটিতে ভিডিওটি দেখতে পাবেন।
              </p>
              <p className="text-[11px] sm:text-xs text-gray-400">
                (অ্যাডমিন ভাইদের প্রতি: ড্রাইভে ভিডিও আপলোড করার পর Share অপশনে গিয়ে <strong>"Anyone with the link can view"</strong> সিলেক্ট করে লিংক দিন, তাহলে সবাই সহজেই ভিডিও প্লে করতে পারবে)।
              </p>
            </div>
          </div>
        </div>

        {/* 4 Quick Steps Overview */}
        <div className="pt-4 border-t border-slate-200">
          <div className="text-center mb-8">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1f2c37] mb-2">
              সংক্ষিপ্ত ৪টি ধাপ (Quick Overview)
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm">
              ভিডিও না দেখে পড়তে চাইলে নিচের ধাপগুলো অনুসরণ করুন
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 mb-10">
            {steps.map((step) => (
              <div 
                key={step.num}
                className="bg-[#181d2a] border border-white/10 rounded-xl p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between"
              >
                <div className="absolute top-2 right-3 text-4xl font-black text-white/5 pointer-events-none select-none">
                  {step.num}
                </div>
                <div>
                  <span className="text-[#FFCC00] font-black text-sm block mb-1.5">
                    ধাপ {step.num}
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-white mb-2">
                    {step.title}
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Call to action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link 
              to="/register" 
              className="w-full sm:w-auto bg-[#FFCC00] hover:bg-[#eab308] text-black font-black text-xs sm:text-sm px-8 py-3.5 rounded-xl text-center shadow-lg transition"
            >
              এখনি রেজিস্টার করুন
            </Link>
            <Link 
              to="/deposit" 
              className="w-full sm:w-auto bg-[#1b2232] hover:bg-[#252f44] text-white border border-white/15 font-bold text-xs sm:text-sm px-8 py-3.5 rounded-xl text-center shadow transition"
            >
              ডিপোজিট পেজে যান
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}

export function Contact() {
  const { supportWhatsAppUrl, supportWhatsAppNumber } = useAppContext();

  return (
    <div className="py-6 md:py-12 px-3 md:px-4 max-w-3xl mx-auto min-h-[70vh]">
      <h1 className="text-2xl md:text-3xl font-bold mb-4 md:mb-8">Contact Moderator</h1>
      <Card>
        <CardContent className="p-4 md:p-8">
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">
            If you have issues with your deposit or withdrawal request, or if it has been stuck in 'Processing' for a long time, please contact us.
          </p>
          <div className="space-y-3 md:space-y-4">
            <div className="bg-gray-50 border border-gray-200 p-3 md:p-4 rounded-lg">
              <p className="text-xs md:text-sm text-text-secondary mb-0.5 md:mb-1">WhatsApp Support</p>
              <a href={supportWhatsAppUrl || CONFIG.CONTACT_WHATSAPP} target="_blank" rel="noreferrer" className="text-sm md:text-lg font-bold text-brand-primary hover:underline">
                Message on WhatsApp
              </a>
            </div>
            <div className="bg-gray-50 border border-gray-200 p-3 md:p-4 rounded-lg">
              <p className="text-xs md:text-sm text-text-secondary mb-0.5 md:mb-1">Helpline</p>
              <p className="text-sm md:text-lg font-bold text-gray-900">{supportWhatsAppNumber || CONFIG.CONTACT_NUMBER}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function Terms() {
  return (
    <div className="py-6 md:py-12 px-3 md:px-4 max-w-3xl mx-auto min-h-[70vh]">
      <h1 className="text-2xl md:text-3xl font-bold mb-4 md:mb-8">Terms of Service</h1>
      <Card>
        <CardContent className="p-4 md:p-8">
          <h3 className="text-base md:text-xl font-semibold mb-2 md:mb-4 text-gray-900">1. Service Description</h3>
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">{CONFIG.BRAND_NAME} is an independent, moderator-assisted front-end service portal. We help process deposits and withdrawals for external gaming platforms.</p>
          
          <h3 className="text-base md:text-xl font-semibold mb-2 md:mb-4 text-gray-900">2. External Links</h3>
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">Login and Registration buttons are external links. We do not store, intercept, or request your passwords for external platforms.</p>
          
          <h3 className="text-base md:text-xl font-semibold mb-2 md:mb-4 text-gray-900">3. Processing Times</h3>
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">Transactions are manually verified. While we aim for rapid processing, delays may occur. We are not liable for external platform issues.</p>
        </CardContent>
      </Card>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="py-6 md:py-12 px-3 md:px-4 max-w-3xl mx-auto min-h-[70vh]">
      <h1 className="text-2xl md:text-3xl font-bold mb-4 md:mb-8">Privacy Policy</h1>
      <Card>
        <CardContent className="p-4 md:p-8">
          <h3 className="text-base md:text-xl font-semibold mb-2 md:mb-4 text-gray-900">Data Collection</h3>
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">We only collect the information necessary to process your transaction requests: Gaming Usernames, IDs, Phone Numbers, and Transaction IDs.</p>
          
          <h3 className="text-base md:text-xl font-semibold mb-2 md:mb-4 text-gray-900">Passwords</h3>
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">We NEVER ask for, collect, or store your passwords for any external gaming platform.</p>
          
          <h3 className="text-base md:text-xl font-semibold mb-2 md:mb-4 text-gray-900">Data Usage</h3>
          <p className="text-text-secondary text-xs md:text-base mb-4 md:mb-6">Your data is strictly used for verification by our moderators and is not sold to third parties.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function PolicyTemplate({
  title,
  sections,
}: {
  title: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <div className="py-6 md:py-12 px-3 md:px-4 max-w-3xl mx-auto min-h-[70vh] bg-white">
      <h1 className="text-2xl md:text-3xl font-bold mb-4 md:mb-8 text-[#1f2c37]">{title}</h1>
      <Card>
        <CardContent className="p-4 md:p-8 space-y-5">
          {sections.map((sec) => (
            <div key={sec.heading}>
              <h3 className="text-base md:text-xl font-semibold mb-1.5 text-gray-900">{sec.heading}</h3>
              <p className="text-text-secondary text-xs md:text-base leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function RulesAndRegulations() {
  return (
    <PolicyTemplate
      title="Rules and Regulations"
      sections={[
        {
          heading: '1. General Account Rules',
          body: 'Each player may only operate one verified account. Duplicate accounts or misleading registration details are strictly prohibited.',
        },
        {
          heading: '2. Deposit & Withdrawal Verification',
          body: 'All deposit and withdrawal submissions must match verified payment numbers and valid transaction IDs. Processing times may vary during peak hours.',
        },
        {
          heading: '3. Fair Play',
          body: 'All wagers and game results are governed by official platform rules. Irregular betting patterns or system abuse may lead to account suspension.',
        },
      ]}
    />
  );
}

export function CasinoRules() {
  return (
    <PolicyTemplate
      title="Casino Rules"
      sections={[
        {
          heading: '1. Live Casino & Table Games',
          body: 'Game outcomes are determined by official live dealers and certified random number generators (RNG) on the main gaming platform.',
        },
        {
          heading: '2. Disconnections & Void Bets',
          body: 'If a connection drops after a bet is accepted, the round outcome stands as recorded on the game server.',
        },
      ]}
    />
  );
}

export function KYC() {
  return (
    <PolicyTemplate
      title="KYC (Know Your Customer) Policy"
      sections={[
        {
          heading: '1. Identity Verification',
          body: 'To maintain a secure payment environment and prevent fraud, moderators may verify your registered username, mobile number, and payment sender details.',
        },
        {
          heading: '2. Data Confidentiality',
          body: 'Verification details are used exclusively to confirm rightful account ownership before processing deposits or withdrawals.',
        },
      ]}
    />
  );
}

export function ResponsibleGaming() {
  return (
    <PolicyTemplate
      title="Responsible Gaming"
      sections={[
        {
          heading: '1. Play Within Your Limits',
          body: 'Gaming should always remain an enjoyable form of entertainment. Only deposit funds that you can afford to spend.',
        },
        {
          heading: '2. Support & Assistance',
          body: 'If you ever feel your gaming activity is becoming difficult to manage, please contact customer support for guidance or account pause options.',
        },
      ]}
    />
  );
}

export function AboutUs() {
  return (
    <PolicyTemplate
      title="About Us"
      sections={[
        {
          heading: '11XBDT Official Portal',
          body: `${CONFIG.BRAND_NAME} provides fast, reliable, and moderator-assisted deposit, withdrawal, and registration support 24/7 for players connecting to 11XBDT.`,
        },
        {
          heading: '24/7 Customer Support',
          body: 'Our support team is available around the clock to verify transactions promptly and assist with any account queries.',
        },
      ]}
    />
  );
}

export function SelfExclusionPolicy() {
  return (
    <PolicyTemplate
      title="Self-Exclusion Policy"
      sections={[
        {
          heading: 'Voluntary Cooling-Off & Exclusion',
          body: 'Users who wish to take a break from gaming may request temporary or permanent self-exclusion by contacting support.',
        },
        {
          heading: 'Account Restriction',
          body: 'Once a self-exclusion request is processed, new deposit and account requests under that username are paused for the chosen period.',
        },
      ]}
    />
  );
}

export function UnderagePolicy() {
  return (
    <PolicyTemplate
      title="Underage Policy (18+)"
      sections={[
        {
          heading: 'Strict 18+ Age Requirement',
          body: 'Access to gaming and transaction services is strictly limited to individuals aged 18 years or older (or the legal age in your jurisdiction).',
        },
        {
          heading: 'Enforcement',
          body: 'Any account found to be registered or operated by a minor will be closed immediately and transactions voided.',
        },
      ]}
    />
  );
}
