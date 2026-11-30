import React, { useState, useMemo } from 'react';
import {
  Ticket,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Trash2,
  ShieldCheck,
  Power,
  AlertTriangle,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';

export default function AdminReferralCodes() {
  const {
    referralCodes,
    registrations,
    addReferralCode,
    addMultipleReferralCodes,
    toggleReferralCodeStatus,
    deleteReferralCode,
  } = useAppContext();

  const [codeInput, setCodeInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const usageMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const reg of registrations) {
      const key = (reg.referralCode || '').trim().toLowerCase();
      if (key) {
        map[key] = (map[key] || 0) + 1;
      }
    }
    return map;
  }, [registrations]);

  const activeCount = useMemo(
    () => referralCodes.filter((c) => c.isActive).length,
    [referralCodes]
  );
  const inactiveCount = referralCodes.length - activeCount;

  const filteredCodes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return referralCodes.filter((item) => {
      if (statusFilter === 'active' && !item.isActive) return false;
      if (statusFilter === 'inactive' && item.isActive) return false;
      if (!term) return true;
      return (
        item.code.toLowerCase().includes(term) ||
        (item.label && item.label.toLowerCase().includes(term))
      );
    });
  }, [referralCodes, searchTerm, statusFilter]);

  const handleAddCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = codeInput.trim();
    if (!raw) {
      toast.error('অনুগ্রহ করে রেফারেল কোড লিখুন');
      return;
    }

    setIsAdding(true);
    try {
      const parts = raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (parts.length > 1) {
        const added = await addMultipleReferralCodes(parts, labelInput);
        if (added > 0) {
          toast.success(`${added}টি নতুন রেফারেল কোড যুক্ত হয়েছে!`);
          setCodeInput('');
          setLabelInput('');
        } else {
          toast.error('সবগুলো কোড ইতিমধ্যেই যুক্ত আছে অথবা ২ অক্ষরের কম');
        }
      } else {
        await addReferralCode(parts[0], labelInput);
        toast.success(`"${parts[0]}" রেফারেল কোড সফলভাবে যুক্ত হয়েছে!`);
        setCodeInput('');
        setLabelInput('');
      }
    } catch (err: any) {
      toast.error(err?.message || 'রেফারেল কোড সেভ করতে সমস্যা হয়েছে');
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleStatus = async (id: string, currentActive: boolean, code: string) => {
    try {
      await toggleReferralCodeStatus(id, !currentActive);
      toast.success(
        !currentActive
          ? `"${code}" রেফারেল কোড সক্রিয় (Active) করা হয়েছে`
          : `"${code}" রেফারেল কোড বন্ধ (Inactive) করা হয়েছে`
      );
    } catch {
      toast.error('স্ট্যাটাস পরিবর্তন করতে সমস্যা হয়েছে');
    }
  };

  const handleDelete = async (id: string, code: string) => {
    try {
      await deleteReferralCode(id);
      setConfirmDeleteId(null);
      toast.success(`"${code}" রেফারেল কোড মুছে ফেলা হয়েছে`);
    } catch {
      toast.error('মুছে ফেলতে সমস্যা হয়েছে');
    }
  };

  const copyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('রেফারেল কোড কপি হয়েছে!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Info & KPI Header */}
      <div className="bg-[#14161f] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFCC00]/15 text-[#FFCC00] flex items-center justify-center">
              <Ticket size={18} />
            </div>
            অনুমোদিত রেফারেল কোড তালিকা ({referralCodes.length})
          </h2>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
            শুধুমাত্র এখানে যোগ করা <strong className="text-emerald-400">সক্রিয় (Active)</strong> রেফারেল কোডগুলো ব্যবহার করেই নতুন ইউজার রেজিস্ট্রেশন করতে পারবে। এর বাইরের কোনো কোড দিলে সাইনআপ হবে না।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-gray-200 text-xs font-semibold">
            মোট কোড: {referralCodes.length}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-semibold">
            সক্রিয়: {activeCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs font-semibold">
            বন্ধ: {inactiveCount}
          </span>
        </div>
      </div>

      {/* Warning if 0 active referral codes */}
      {activeCount === 0 && (
        <div className="bg-amber-500/10 border border-amber-500/35 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-[#FFCC00] shrink-0 mt-0.5" />
          <div className="text-xs text-amber-100 leading-relaxed">
            <strong className="text-[#FFCC00] block text-sm mb-0.5">
              এখন কোনো সক্রিয় রেফারেল কোড যোগ করা নেই!
            </strong>
            নতুন ইউজারদের সাইনআপ চালু করতে নিচের ফর্ম থেকে অন্তত একটি রেফারেল কোড যোগ করুন। সক্রিয় কোড না থাকলে রেজিস্ট্রেশন পেজে কেউ সাইনআপ করতে পারবে না।
          </div>
        </div>
      )}

      {/* Add Referral Code Form */}
      <div className="bg-[#14161f] border border-[#FFCC00]/25 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <ShieldCheck size={18} className="text-[#FFCC00]" />
          <h3 className="text-sm sm:text-base font-black text-white">
            নতুন রেফারেল কোড যোগ করুন (ম্যানুয়াল)
          </h3>
        </div>

        <form onSubmit={handleAddCode} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold text-gray-300 mb-1.5">
              রেফারেল কোড * <span className="text-gray-400 font-normal">(কমা দিয়ে একাধিক দেওয়া যাবে)</span>
            </label>
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="যেমন: 11XVIP অথবা VIP100, AGENT99"
              className="w-full px-4 py-2.5 rounded-xl border border-white/15 bg-[#0f1118] text-sm text-white font-mono placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold text-gray-300 mb-1.5">
              এজেন্টের নাম / নোট <span className="text-gray-400 font-normal">(ঐচ্ছিক)</span>
            </label>
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="যেমন: Rahim Agent / FB Promo"
              className="w-full px-4 py-2.5 rounded-xl border border-white/15 bg-[#0f1118] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
            />
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={isAdding}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FFCC00] hover:bg-[#eab308] text-black font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow cursor-pointer disabled:opacity-50"
            >
              <Plus size={16} />
              {isAdding ? 'সেভ হচ্ছে...' : 'কোড সেভ করুন'}
            </button>
          </div>
        </form>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="রেফারেল কোড বা এজেন্টের নাম দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#14161f] text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
          />
        </div>

        <div className="flex gap-1.5 bg-[#14161f] p-1 rounded-xl border border-white/10 overflow-x-auto">
          {[
            { id: 'all', label: `সকল (${referralCodes.length})` },
            { id: 'active', label: `সক্রিয় (${activeCount})` },
            { id: 'inactive', label: `বন্ধ (${inactiveCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as 'all' | 'active' | 'inactive')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#FFCC00] text-black shadow'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table (Always Shown on Computer Screens >= 640px) */}
      <div className="hidden sm:block bg-[#14161f] border border-white/10 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#0f1118] text-xs text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-3 md:px-4">রেফারেল কোড</th>
                <th className="py-3.5 px-3 md:px-4">এজেন্ট / নোট</th>
                <th className="py-3.5 px-3 md:px-4">ব্যবহার হয়েছে</th>
                <th className="py-3.5 px-3 md:px-4">তৈরির তারিখ</th>
                <th className="py-3.5 px-3 md:px-4">স্ট্যাটাস</th>
                <th className="py-3.5 px-3 md:px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {filteredCodes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-gray-400">
                    <Ticket size={36} className="mx-auto mb-2 opacity-30 text-[#FFCC00]" />
                    <p className="text-sm">কোনো রেফারেল কোড পাওয়া যায়নি</p>
                  </td>
                </tr>
              ) : (
                filteredCodes.map((item) => {
                  const usedCount = usageMap[item.codeLower] || 0;
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-3 md:px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sm text-[#FFCC00] bg-[#FFCC00]/10 border border-[#FFCC00]/25 px-2.5 py-1 rounded-lg">
                            {item.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyCode(item.code, item.id)}
                            className="text-gray-400 hover:text-white p-1 transition-colors cursor-pointer"
                            title="কোড কপি করুন"
                          >
                            {copiedId === item.id ? (
                              <Check size={14} className="text-emerald-400" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 md:px-4 text-gray-200 text-xs">
                        {item.label ? item.label : <span className="text-gray-500">—</span>}
                      </td>
                      <td className="py-3.5 px-3 md:px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-200 bg-white/5 px-2.5 py-1 rounded-lg">
                          <Users size={13} className="text-purple-400" />
                          {usedCount} জন
                        </span>
                      </td>
                      <td className="py-3.5 px-3 md:px-4 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleString('bn-BD', {
                          timeZone: 'Asia/Dhaka',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-3 md:px-4 whitespace-nowrap">
                        {item.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 size={12} />
                            সক্রিয়
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30">
                            <XCircle size={12} />
                            বন্ধ
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 md:px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item.id, item.isActive, item.code)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition cursor-pointer ${
                              item.isActive
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                            }`}
                          >
                            <Power size={12} />
                            {item.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                          </button>

                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id, item.code)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                              >
                                নিশ্চিত মুছুন
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-gray-300 hover:bg-white/15 cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="p-1.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/15 border border-red-500/20 transition cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Full-View Card List (Phones < 640px) */}
      <div className="sm:hidden space-y-3">
        {filteredCodes.length === 0 ? (
          <div className="bg-[#14161f] border border-white/10 rounded-2xl text-center py-12 px-4 text-gray-400">
            <Ticket size={36} className="mx-auto mb-2 opacity-30 text-[#FFCC00]" />
            <p className="text-sm">কোনো রেফারেল কোড পাওয়া যায়নি</p>
          </div>
        ) : (
          filteredCodes.map((item) => {
            const usedCount = usageMap[item.codeLower] || 0;
            return (
              <div
                key={item.id}
                className="bg-[#14161f] border border-white/10 rounded-2xl p-4 space-y-3 shadow-sm"
              >
                {/* Top Row: Referral Code + Copy + Status */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-black text-sm text-[#FFCC00] bg-[#FFCC00]/10 border border-[#FFCC00]/25 px-3 py-1 rounded-lg truncate">
                      {item.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(item.code, item.id)}
                      className="p-1.5 rounded-lg bg-white/5 text-gray-300 hover:text-white shrink-0 cursor-pointer"
                      title="কোড কপি করুন"
                    >
                      {copiedId === item.id ? (
                        <Check size={14} className="text-emerald-400" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>

                  {item.isActive ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                      <CheckCircle2 size={12} />
                      সক্রিয়
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30 shrink-0">
                      <XCircle size={12} />
                      বন্ধ
                    </span>
                  )}
                </div>

                {/* Clearly Labeled Details */}
                <div className="bg-[#0f1118] border border-white/10 rounded-xl p-3 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-gray-400 shrink-0">এজেন্ট / নোট:</span>
                    <span className="text-white font-bold text-right break-words">
                      {item.label ? item.label : 'নেই'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-400">ব্যবহার হয়েছে:</span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-md">
                      <Users size={12} />
                      {usedCount} জন
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                    <span className="text-gray-400">তৈরির তারিখ:</span>
                    <span className="text-gray-300 text-right">
                      {new Date(item.createdAt).toLocaleString('bn-BD', {
                        timeZone: 'Asia/Dhaka',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(item.id, item.isActive, item.code)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                      item.isActive
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                    }`}
                  >
                    <Power size={13} />
                    {item.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.code)}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                      >
                        নিশ্চিত মুছুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="py-2 px-3 rounded-xl text-xs font-semibold bg-white/10 text-gray-300 hover:bg-white/15 cursor-pointer"
                      >
                        বাতিল
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="py-2 px-3.5 rounded-xl text-xs font-bold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 flex items-center justify-center gap-1.5 transition cursor-pointer"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 size={13} />
                      ডিলিট
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
