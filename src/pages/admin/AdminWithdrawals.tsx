import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowUpRight,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  MessageCircle,
  Copy,
  Check,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { WithdrawalRequest } from '../../types';
import { createWhatsAppUrl } from '../../utils/whatsapp';
import { GoogleSheetsSyncWidget } from '../../components/google/GoogleSheetsSyncWidget';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';

export default function AdminWithdrawals() {
  const {
    withdrawals,
    deposits,
    registrations,
    verifiedUsers,
    updateWithdrawalStatus,
    deleteWithdrawal,
    deleteAllUserHistoryByUsername,
  } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Pending' | 'Processing' | 'Completed' | 'Rejected'
  >('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; username: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success('কপি হয়েছে!');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAction = async (id: string, status: WithdrawalRequest['status']) => {
    await updateWithdrawalStatus(id, status);
    toast.success(
      `উত্তোলন স্ট্যাটাস: ${
        status === 'Completed'
          ? 'সফল (পরিশোধিত)'
          : status === 'Processing'
          ? 'প্রক্রিয়াধীন'
          : status === 'Rejected'
          ? 'বাতিল'
          : 'অপেক্ষমান'
      }`
    );
  };

  const filteredWithdrawals = withdrawals.filter((req) => {
    const matchesSearch =
      req.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.receivingNumber.includes(searchTerm) ||
      (req.gamingId && req.gamingId.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'All' || req.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
      await deleteWithdrawal(deleteTarget.id);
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

  const pendingCount = withdrawals.filter((w) => w.status === 'Pending').length;
  const processingCount = withdrawals.filter((w) => w.status === 'Processing').length;
  const completedCount = withdrawals.filter((w) => w.status === 'Completed').length;
  const rejectedCount = withdrawals.filter((w) => w.status === 'Rejected').length;
  const totalWithdrawn = withdrawals.reduce(
    (sum, w) => sum + (w.status === 'Completed' ? w.amount : 0),
    0
  );

  return (
    <div className="space-y-4">
      {/* Header & Summary Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#14161f] border border-white/10 rounded-xl px-4 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
            <ArrowUpRight size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-white">
              উইথড্র তালিকা ({withdrawals.length})
            </h2>
            <p className="text-xs text-gray-400">
              গ্রাহকদের টাকা উত্তোলনের আবেদন, গ্রহণের নম্বর ও পরিশোধ অবস্থা
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-3 py-1 rounded-lg bg-red-500/10 border border-red-500/25 text-red-300">
            মোট পরিশোধিত: ৳{totalWithdrawn.toLocaleString()}
          </span>
          <span className="px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300">
            অপেক্ষমান: {pendingCount + processingCount}
          </span>
        </div>
      </div>

      {/* Google Sheets Live History Sync Bar */}
      <GoogleSheetsSyncWidget variant="compact" />

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
          <input
            type="text"
            placeholder="ইউজারনেম, আইডি বা গ্রহণের নম্বর দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-white/10 bg-[#14161f] text-xs sm:text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#FFCC00]"
          />
        </div>

        <div className="flex gap-1 bg-[#14161f] p-1 rounded-xl border border-white/10 overflow-x-auto">
          {[
            { id: 'All', label: 'সকল', count: withdrawals.length },
            { id: 'Pending', label: 'অপেক্ষমান', count: pendingCount },
            { id: 'Processing', label: 'চলমান', count: processingCount },
            { id: 'Completed', label: 'পরিশোধিত', count: completedCount },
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
                <th className="py-3.5 px-3.5">উইথড্র আইডি</th>
                <th className="py-3.5 px-3.5">ইউজারনেম</th>
                <th className="py-3.5 px-3.5">উত্তোলনের পরিমাণ</th>
                <th className="py-3.5 px-3.5">মেথড ও গ্রহণের নম্বর</th>
                <th className="py-3.5 px-3.5">গ্রাহকের নোট</th>
                <th className="py-3.5 px-3.5">তারিখ ও সময়</th>
                <th className="py-3.5 px-3.5">স্ট্যাটাস</th>
                <th className="py-3.5 px-3.5 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredWithdrawals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-gray-400 text-sm">
                    কোনো উত্তোলন অনুরোধ পাওয়া যায়নি
                  </td>
                </tr>
              ) : (
                filteredWithdrawals.map((req) => (
                  <tr key={req.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-3.5 font-mono font-bold text-[#FFCC00] whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{req.id}</span>
                        <button
                          type="button"
                          onClick={() => copyText(req.id, `id-${req.id}`)}
                          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                          title="আইডি কপি"
                        >
                          {copiedKey === `id-${req.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="text-sm font-bold text-white">{req.username}</div>
                          {req.gamingId && (
                            <div className="text-[11px] text-gray-400">গেম আইডি: {req.gamingId}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: req.id, username: req.username })}
                          className="p-1 rounded-md bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 transition-colors cursor-pointer"
                          title={`${req.username}-এর তথ্য ডিলিট করুন`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 font-black text-red-400 text-sm sm:text-base whitespace-nowrap">
                      ৳{req.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3.5 text-gray-200 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <span className="px-2 py-0.5 rounded bg-white/10 text-xs font-sans font-bold text-white border border-white/10">
                          {req.paymentMethod}
                        </span>
                        <span className="font-bold text-white">{req.receivingNumber}</span>
                        <button
                          type="button"
                          onClick={() => copyText(req.receivingNumber, `rn-${req.id}`)}
                          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                          title="নম্বর কপি"
                        >
                          {copiedKey === `rn-${req.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const cleanNum = req.receivingNumber.replace(/[^0-9]/g, '');
                            const msg = `হ্যালো ${req.username}, আপনার ৳${req.amount} টাকার উত্তোলন (আইডি: ${req.id}) সংক্রান্ত মেসেজ।`;
                            const url = createWhatsAppUrl(cleanNum, msg);
                            window.open(url, '_blank', 'noopener,noreferrer');
                          }}
                          className="p-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 cursor-pointer"
                          title="WhatsApp মেসেজ"
                        >
                          <MessageCircle size={13} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-gray-300 max-w-[160px] truncate" title={req.note || ''}>
                      {req.note || <span className="text-gray-500">নেই</span>}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-gray-300 whitespace-nowrap">
                      {new Date(req.date).toLocaleString('bn-BD', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          req.status === 'Completed'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                            : req.status === 'Processing'
                            ? 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                            : req.status === 'Pending'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                            : 'bg-red-500/15 text-red-400 border border-red-500/25'
                        }`}
                      >
                        {req.status === 'Completed' ? (
                          <CheckCircle2 size={12} />
                        ) : req.status === 'Processing' ? (
                          <RotateCw size={12} />
                        ) : req.status === 'Pending' ? (
                          <Clock size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {req.status === 'Completed'
                          ? 'পরিশোধিত'
                          : req.status === 'Processing'
                          ? 'চলমান'
                          : req.status === 'Pending'
                          ? 'অপেক্ষমান'
                          : 'বাতিল'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {req.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleAction(req.id, 'Processing')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-500/15 text-blue-300 hover:bg-blue-500/25 border border-blue-500/30 cursor-pointer"
                          >
                            চলমান
                          </button>
                        )}
                        {req.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleAction(req.id, 'Completed')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/35 cursor-pointer"
                          >
                            সম্পন্ন
                          </button>
                        )}
                        {req.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => handleAction(req.id, 'Rejected')}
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
        {filteredWithdrawals.length === 0 ? (
          <div className="bg-[#14161f] border border-white/10 rounded-xl text-center py-10 text-gray-400 text-sm">
            কোনো উত্তোলন অনুরোধ পাওয়া যায়নি
          </div>
        ) : (
          filteredWithdrawals.map((req) => (
            <div
              key={req.id}
              className="bg-[#14161f] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3 shadow-sm"
            >
              {/* Top Bar: ID, Type & Status */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono font-bold text-[#FFCC00] bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded-md shrink-0">
                    {req.id}
                  </span>
                  <span className="text-[11px] font-semibold text-red-300 bg-red-500/15 px-2 py-0.5 rounded-md shrink-0">
                    উইথড্র
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                    req.status === 'Completed'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                      : req.status === 'Processing'
                      ? 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                      : req.status === 'Pending'
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                      : 'bg-red-500/15 text-red-400 border border-red-500/25'
                  }`}
                >
                  {req.status === 'Completed' ? (
                    <CheckCircle2 size={12} />
                  ) : req.status === 'Processing' ? (
                    <RotateCw size={12} />
                  ) : req.status === 'Pending' ? (
                    <Clock size={12} />
                  ) : (
                    <XCircle size={12} />
                  )}
                  {req.status === 'Completed'
                    ? 'পরিশোধিত'
                    : req.status === 'Processing'
                    ? 'চলমান'
                    : req.status === 'Pending'
                    ? 'অপেক্ষমান'
                    : 'বাতিল'}
                </span>
              </div>

              {/* Username + Inline Delete & Prominent Amount */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] text-gray-400">ইউজারনেম</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-black text-base text-white">{req.username}</span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: req.id, username: req.username })}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-[11px] font-bold cursor-pointer"
                      title="ডিলিট করুন"
                    >
                      <Trash2 size={12} />
                      ডিলিট
                    </button>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-gray-400">উত্তোলনের পরিমাণ</div>
                  <div className="text-lg font-black text-red-400">
                    ৳{req.amount.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Clearly Labeled Details Box */}
              <div className="bg-[#0f1118] border border-white/10 rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-400">পেমেন্ট মেথড:</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-white font-bold border border-white/10">
                    {req.paymentMethod}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-400">গ্রহণের নম্বর:</span>
                  <div className="flex items-center gap-1.5 font-mono font-bold text-white">
                    <span>{req.receivingNumber}</span>
                    <button
                      type="button"
                      onClick={() => copyText(req.receivingNumber, `m-rn-${req.id}`)}
                      className="p-1 rounded bg-white/5 text-gray-300 hover:text-white"
                      title="নম্বর কপি করুন"
                    >
                      {copiedKey === `m-rn-${req.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>

                {req.gamingId && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-400">গেম আইডি:</span>
                    <span className="text-white font-semibold">{req.gamingId}</span>
                  </div>
                )}

                {req.note && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-gray-400 shrink-0">গ্রাহকের নোট:</span>
                    <span className="text-gray-200 text-right">{req.note}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                  <span className="text-gray-400">আবেদনের সময়:</span>
                  <span className="text-gray-300">
                    {new Date(req.date).toLocaleString('bn-BD', {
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
                  onClick={() => {
                    const cleanNum = req.receivingNumber.replace(/[^0-9]/g, '');
                    const msg = `হ্যালো ${req.username}, আপনার উত্তোলন অনুরোধ ৳${req.amount} (আইডি: ${req.id}) সংক্রান্ত তথ্য...`;
                    const url = createWhatsAppUrl(cleanNum, msg);
                    window.open(url, '_blank', 'noopener,noreferrer');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold cursor-pointer"
                >
                  <MessageCircle size={14} />
                  WhatsApp
                </button>
                {req.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => handleAction(req.id, 'Processing')}
                    className="py-2 px-3 rounded-lg text-xs font-bold bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 cursor-pointer"
                  >
                    চলমান করুন
                  </button>
                )}
                {req.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => handleAction(req.id, 'Completed')}
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-black bg-[#FFCC00] hover:bg-[#eab308] text-black cursor-pointer"
                  >
                    সম্পন্ন করুন
                  </button>
                )}
                {req.status !== 'Rejected' && (
                  <button
                    type="button"
                    onClick={() => handleAction(req.id, 'Rejected')}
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
        recordTypeLabel="উইথড্র"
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
