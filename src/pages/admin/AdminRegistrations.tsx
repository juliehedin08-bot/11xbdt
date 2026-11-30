import React, { useState } from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  MessageCircle,
  Eye,
  EyeOff,
  Copy,
  Check,
  UserPlus,
  Trash2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { createWhatsAppUrl } from '../../utils/whatsapp';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';

export default function AdminRegistrations() {
  const {
    registrations,
    deposits,
    withdrawals,
    updateRegistrationStatus,
    deleteRegistration,
    deleteAllUserHistoryByUsername,
    verifiedUsers,
    addVerifiedUser,
    addMultipleVerifiedUsers,
    deleteVerifiedUser,
  } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newUsernameInput, setNewUsernameInput] = useState('');
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [showVerifiedTags, setShowVerifiedTags] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; username: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const togglePassword = (id: string) => {
    setShowPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('কপি করা হয়েছে!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredRegistrations = registrations.filter((reg) => {
    const matchesSearch =
      reg.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reg.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reg.mobile.includes(searchTerm) ||
      (reg.referralCode && reg.referralCode.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'All' || reg.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (id: string, status: 'Pending' | 'Approved' | 'Rejected') => {
    await updateRegistrationStatus(id, status);
    toast.success(
      `রেজিস্ট্রেশন স্ট্যাটাস: ${
        status === 'Approved' ? 'অনুমোদিত' : status === 'Rejected' ? 'বাতিল' : 'অপেক্ষমান'
      }`
    );
  };

  const handleWhatsAppChat = (mobile: string, username: string) => {
    const cleanNum = mobile.replace(/[^0-9]/g, '');
    const msg = `হ্যালো ${username}, World999 গেমিং পোর্টালে আপনার রেজিস্ট্রেশন সংক্রান্ত তথ্য সফলভাবে পর্যালোচনা করা হয়েছে। আপনার কি কোনো সহায়তার প্রয়োজন?`;
    const url = createWhatsAppUrl(cleanNum, msg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleAddServerUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newUsernameInput.trim();
    if (!raw) {
      toast.error('অনুগ্রহ করে ইউজারনেম লিখুন');
      return;
    }
    setIsAddingUser(true);
    try {
      const parts = raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 1) {
        const count = await addMultipleVerifiedUsers(parts);
        toast.success(`${count} টি নতুন ইউজারনেম সার্ভারে যুক্ত হয়েছে!`);
      } else {
        if (parts[0].length < 2) {
          toast.error('ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে');
          setIsAddingUser(false);
          return;
        }
        await addVerifiedUser(parts[0], 'Admin Added');
        toast.success(`"${parts[0]}" সার্ভারে সেভ করা হয়েছে!`);
      }
      setNewUsernameInput('');
    } catch (err) {
      console.error(err);
      toast.error('সার্ভারে সেভ করতে সমস্যা হয়েছে');
    } finally {
      setIsAddingUser(false);
    }
  };

  const handleDeleteServerUser = async (id: string, username: string) => {
    try {
      await deleteVerifiedUser(id);
      toast.success(`"${username}" তালিকা থেকে সরানো হয়েছে`);
    } catch {
      toast.error('মুছতে সমস্যা হয়েছে');
    }
  };

  const getUserCounts = (username: string) => {
    const lower = username.trim().toLowerCase();
    return {
      registrations: registrations.filter((r) => r.username.trim().toLowerCase() === lower).length,
      deposits: deposits.filter((d) => d.username.trim().toLowerCase() === lower).length,
      withdrawals: withdrawals.filter((w) => w.username.trim().toLowerCase() === lower).length,
      verified: verifiedUsers.filter(
        (v) => (v.usernameLower || v.username.trim().toLowerCase()) === lower
      ).length,
    };
  };

  const handleDeleteSingle = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteRegistration(deleteTarget.id);
      toast.success(`"${deleteTarget.username}" (${deleteTarget.id}) ডিলিট করা হয়েছে`);
      setDeleteTarget(null);
    } catch {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAllForUser = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteAllUserHistoryByUsername(deleteTarget.username);
      const total = res.registrations + res.deposits + res.withdrawals + res.verified;
      toast.success(`"${deleteTarget.username}"-এর সব তথ্য (${total}টি রেকর্ড) ডিলিট হয়েছে!`);
      setDeleteTarget(null);
    } catch {
      toast.error('সব তথ্য ডিলিট করতে সমস্যা হয়েছে');
    } finally {
      setIsDeleting(false);
    }
  };

  const pendingCount = registrations.filter((r) => r.status === 'Pending').length;
  const approvedCount = registrations.filter((r) => r.status === 'Approved').length;
  const rejectedCount = registrations.filter((r) => r.status === 'Rejected').length;

  return (
    <div className="space-y-4">
      {/* Header & Summary Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#14161f] border border-white/10 rounded-xl px-4 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
            <Users size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-white">
              রেজিস্ট্রেশন তালিকা ({registrations.length})
            </h2>
            <p className="text-xs text-gray-400">
              নতুন ইউজার অ্যাকাউন্ট আবেদন, মোবাইল নম্বর ও পাসওয়ার্ড যাচাই
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300">
            অপেক্ষমান: {pendingCount}
          </span>
          <span className="px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
            অনুমোদিত: {approvedCount}
          </span>
        </div>
      </div>

      {/* Verified Usernames Bar */}
      <div className="bg-[#14161f] border border-emerald-500/25 rounded-xl px-4 py-3 space-y-2.5">
        <form onSubmit={handleAddServerUser} className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowVerifiedTags((v) => !v)}
            className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 shrink-0 cursor-pointer hover:text-emerald-300"
          >
            <ShieldCheck size={16} />
            সার্ভার অনুমোদিত ইউজার ({verifiedUsers.length})
            {showVerifiedTags ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          <input
            type="text"
            value={newUsernameInput}
            onChange={(e) => setNewUsernameInput(e.target.value)}
            placeholder="সরাসরি অনুমোদিত ইউজারনেম যোগ করুন (কমা দিয়ে একাধিক)..."
            className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-white/10 bg-[#0f1118] text-xs sm:text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={isAddingUser}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition shrink-0 cursor-pointer disabled:opacity-50"
          >
            <UserPlus size={14} />
            {isAddingUser ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
          </button>
        </form>

        {showVerifiedTags && verifiedUsers.length > 0 && (
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-2 border-t border-white/10">
            {verifiedUsers.map((u) => (
              <div
                key={u.id}
                className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 px-2.5 py-1 rounded-md text-xs font-bold"
              >
                <span>{u.username}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteServerUser(u.id, u.username)}
                  className="text-emerald-400/70 hover:text-red-400 cursor-pointer"
                  title="মুছে ফেলুন"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
          <input
            type="text"
            placeholder="ইউজারনেম, আইডি, মোবাইল নম্বর বা রেফার কোড খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-white/10 bg-[#14161f] text-xs sm:text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#FFCC00]"
          />
        </div>

        <div className="flex gap-1 bg-[#14161f] p-1 rounded-xl border border-white/10 overflow-x-auto">
          {[
            { id: 'All', label: 'সকল', count: registrations.length },
            { id: 'Pending', label: 'অপেক্ষমান', count: pendingCount },
            { id: 'Approved', label: 'অনুমোদিত', count: approvedCount },
            { id: 'Rejected', label: 'বাতিল', count: rejectedCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#FFCC00] text-black shadow-sm'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>{tab.label}</span>
              <span className="opacity-80">({tab.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Clear Desktop Table View */}
      <div className="hidden lg:block bg-[#14161f] border border-white/10 rounded-xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
            <thead className="bg-[#0f1118] border-b border-white/10 text-xs text-gray-300 font-bold">
              <tr>
                <th className="py-3.5 px-3.5">রেজিস্ট্রেশন আইডি</th>
                <th className="py-3.5 px-3.5">ইউজারনেম</th>
                <th className="py-3.5 px-3.5">মোবাইল নম্বর</th>
                <th className="py-3.5 px-3.5">পাসওয়ার্ড</th>
                <th className="py-3.5 px-3.5">রেফার কোড</th>
                <th className="py-3.5 px-3.5">তারিখ ও সময়</th>
                <th className="py-3.5 px-3.5">স্ট্যাটাস</th>
                <th className="py-3.5 px-3.5 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-gray-400 text-sm">
                    কোনো রেজিস্ট্রেশন রেকর্ড পাওয়া যায়নি
                  </td>
                </tr>
              ) : (
                filteredRegistrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-3.5 font-mono font-bold text-[#FFCC00] whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{reg.id}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(reg.id, `id-${reg.id}`)}
                          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                          title="আইডি কপি"
                        >
                          {copiedId === `id-${reg.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{reg.username}</span>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: reg.id, username: reg.username })}
                          className="p-1 rounded-md bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 transition-colors cursor-pointer"
                          title={`${reg.username}-এর তথ্য ডিলিট করুন`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 text-gray-100 font-mono whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold">{reg.mobile}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(reg.mobile, `mob-${reg.id}`)}
                          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                          title="নম্বর কপি"
                        >
                          {copiedId === `mob-${reg.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWhatsAppChat(reg.mobile, reg.username)}
                          className="p-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 cursor-pointer"
                          title="WhatsApp মেসেজ"
                        >
                          <MessageCircle size={13} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 text-gray-200 font-mono whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-black/40 border border-white/10 px-2 py-1 rounded text-xs">
                          {showPasswords[reg.id] ? reg.password : '••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePassword(reg.id)}
                          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-[#FFCC00] cursor-pointer"
                          title={showPasswords[reg.id] ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                        >
                          {showPasswords[reg.id] ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-xs whitespace-nowrap">
                      {reg.referralCode ? (
                        <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/25 text-purple-300 font-bold">
                          {reg.referralCode}
                        </span>
                      ) : (
                        <span className="text-gray-500">নেই</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3.5 text-gray-300 text-xs whitespace-nowrap">
                      {new Date(reg.date).toLocaleString('bn-BD', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          reg.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                            : reg.status === 'Pending'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                            : 'bg-red-500/15 text-red-400 border border-red-500/25'
                        }`}
                      >
                        {reg.status === 'Approved' ? (
                          <CheckCircle2 size={12} />
                        ) : reg.status === 'Pending' ? (
                          <Clock size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {reg.status === 'Approved'
                          ? 'অনুমোদিত'
                          : reg.status === 'Pending'
                          ? 'অপেক্ষমান'
                          : 'বাতিল'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {reg.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(reg.id, 'Approved')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/35 cursor-pointer"
                          >
                            অনুমোদন
                          </button>
                        )}
                        {reg.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(reg.id, 'Rejected')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/15 text-red-300 hover:bg-red-500/25 border border-red-500/30 cursor-pointer"
                          >
                            বাতিল
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clear, Labeled Mobile Cards */}
      <div className="lg:hidden space-y-3">
        {filteredRegistrations.length === 0 ? (
          <div className="bg-[#14161f] border border-white/10 rounded-xl text-center py-10 text-gray-400 text-sm">
            কোনো রেজিস্ট্রেশন রেকর্ড পাওয়া যায়নি
          </div>
        ) : (
          filteredRegistrations.map((reg) => (
            <div
              key={reg.id}
              className="bg-[#14161f] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3 shadow-sm"
            >
              {/* Top Bar: ID, Type & Status */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono font-bold text-[#FFCC00] bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded-md shrink-0">
                    {reg.id}
                  </span>
                  <span className="text-[11px] font-semibold text-purple-300 bg-purple-500/15 px-2 py-0.5 rounded-md shrink-0">
                    রেজিস্ট্রেশন
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                    reg.status === 'Approved'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                      : reg.status === 'Pending'
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                      : 'bg-red-500/15 text-red-400 border border-red-500/25'
                  }`}
                >
                  {reg.status === 'Approved' ? (
                    <CheckCircle2 size={12} />
                  ) : reg.status === 'Pending' ? (
                    <Clock size={12} />
                  ) : (
                    <XCircle size={12} />
                  )}
                  {reg.status === 'Approved'
                    ? 'অনুমোদিত'
                    : reg.status === 'Pending'
                    ? 'অপেক্ষমান'
                    : 'বাতিল'}
                </span>
              </div>

              {/* Username + Inline Delete Button */}
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-gray-400">ইউজারনেম</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-black text-base text-white">{reg.username}</span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: reg.id, username: reg.username })}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-[11px] font-bold cursor-pointer"
                      title="ডিলিট করুন"
                    >
                      <Trash2 size={12} />
                      ডিলিট
                    </button>
                  </div>
                </div>
              </div>

              {/* Clearly Labeled Info Box */}
              <div className="bg-[#0f1118] border border-white/10 rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-400">মোবাইল নম্বর:</span>
                  <div className="flex items-center gap-1.5 font-mono font-bold text-white">
                    <span>{reg.mobile}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(reg.mobile, `m-mob-${reg.id}`)}
                      className="p-1 rounded bg-white/5 text-gray-300 hover:text-white"
                      title="নম্বর কপি করুন"
                    >
                      {copiedId === `m-mob-${reg.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-400">পাসওয়ার্ড:</span>
                  <div className="flex items-center gap-1.5 font-mono">
                    <span className="text-[#FFCC00] font-bold bg-black/40 px-2 py-0.5 rounded border border-white/10">
                      {showPasswords[reg.id] ? reg.password : '••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePassword(reg.id)}
                      className="p-1 rounded bg-white/5 text-gray-300 hover:text-[#FFCC00]"
                      title="পাসওয়ার্ড দেখুন"
                    >
                      {showPasswords[reg.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-400">রেফারেল কোড:</span>
                  <span className="font-mono font-bold text-purple-300">
                    {reg.referralCode || 'নেই'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                  <span className="text-gray-400">আবেদনের সময়:</span>
                  <span className="text-gray-300">
                    {new Date(reg.date).toLocaleString('bn-BD', {
                      day: 'numeric',
                      month: 'short',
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
                  onClick={() => handleWhatsAppChat(reg.mobile, reg.username)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold cursor-pointer"
                >
                  <MessageCircle size={14} />
                  WhatsApp
                </button>
                {reg.status !== 'Approved' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(reg.id, 'Approved')}
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-black bg-[#FFCC00] hover:bg-[#eab308] text-black cursor-pointer"
                  >
                    অনুমোদন দিন
                  </button>
                )}
                {reg.status !== 'Rejected' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(reg.id, 'Rejected')}
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-bold bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 cursor-pointer"
                  >
                    বাতিল করুন
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        recordId={deleteTarget?.id || ''}
        recordTypeLabel="রেজিস্ট্রেশন"
        username={deleteTarget?.username || ''}
        userCounts={
          deleteTarget
            ? getUserCounts(deleteTarget.username)
            : { registrations: 0, deposits: 0, withdrawals: 0, verified: 0 }
        }
        isDeleting={isDeleting}
        onDeleteSingle={handleDeleteSingle}
        onDeleteAllForUser={handleDeleteAllForUser}
      />
    </div>
  );
}
