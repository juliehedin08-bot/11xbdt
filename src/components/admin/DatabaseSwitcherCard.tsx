import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Database, Lock, Copy, Check, Globe } from 'lucide-react';
import { getActiveDatabaseInfo } from '../../lib/firebase';

export const DatabaseSwitcherCard: React.FC = () => {
  const activeInfo = getActiveDatabaseInfo();
  const [copiedConfig, setCopiedConfig] = useState(false);

  const handleCopyCurrentConfig = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeInfo.config, null, 2));
      setCopiedConfig(true);
      toast.success('ডাটাবেজ কনফিগ কপি হয়েছে!');
      setTimeout(() => setCopiedConfig(false), 2500);
    } catch {
      toast.error('কপি করা যায়নি।');
    }
  };

  return (
    <div className="bg-[#14161f] border border-emerald-500/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-lg shadow-emerald-950/20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <Database size={17} />
              </div>
              সেন্ট্রাল ডাটাবেজ স্ট্যাটাস (সকল হোস্টিংয়ে স্থায়ী)
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
              <Lock size={10} />
              স্থায়ীভাবে সংযুক্ত
            </span>
          </div>
          <p className="text-xs text-gray-400">
            GitHub, Cloudflare Pages, Cloudflare Workers বা যেকোনো ডোমেইন থেকেই সাইট লাইভ করুন না কেন—আপনার মূল ডাটাবেজ ও সকল তথ্য অপরিবর্তিত এবং সুরক্ষিত থাকবে।
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#0b0d13] border border-white/10 rounded-xl p-3.5 text-xs">
        <div className="space-y-0.5">
          <div className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1">
            <Globe size={11} className="text-emerald-400" />
            বর্তমান ডোমেইন
          </div>
          <div className="font-mono font-bold text-white truncate">{activeInfo.domain}</div>
        </div>
        <div className="space-y-0.5">
          <div className="text-[10px] uppercase tracking-wider text-gray-400">
            Firebase প্রজেক্ট
          </div>
          <div className="font-mono font-bold text-emerald-300 truncate">
            {activeInfo.projectId}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-gray-400">
              ডাটাবেজ আইডি
            </div>
            <div className="font-mono text-gray-200 truncate">{activeInfo.databaseId}</div>
          </div>
          <button
            type="button"
            onClick={handleCopyCurrentConfig}
            title="বর্তমান কনফিগ কপি করুন"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 transition shrink-0 cursor-pointer"
          >
            {copiedConfig ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
};
