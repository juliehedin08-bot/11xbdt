import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  CheckCircle2, 
  Users, 
  ExternalLink,
  Settings,
  TrendingUp,
  ArrowRight,
  Ticket,
  Trash2
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { GoogleSheetsSyncWidget } from '../../components/google/GoogleSheetsSyncWidget';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';

export default function AdminDashboard() {
  const {
    deposits,
    withdrawals,
    registrations,
    verifiedUsers,
    deleteRegistration,
    deleteDeposit,
    deleteWithdrawal,
    deleteAllUserHistoryByUsername,
  } = useAppContext();

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'registration' | 'deposit' | 'withdrawal';
    id: string;
    username: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const pendingDeposits = deposits.filter(d => d.status === 'Pending');
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'Pending');
  const pendingRegistrations = registrations.filter(r => r.status === 'Pending');
  
  const completedTodayDeposits = deposits.filter(d => 
    (d.status === 'Completed' || d.status === 'Verified') && 
    new Date(d.date).toDateString() === new Date().toDateString()
  );
  
  const completedTodayWithdrawals = withdrawals.filter(w => 
    w.status === 'Completed' && 
    new Date(w.date).toDateString() === new Date().toDateString()
  );

  const getUserCounts = (username: string) => {
    const lower = username.trim().toLowerCase();
    return {
      registrations: registrations.filter(r => r.username.trim().toLowerCase() === lower).length,
      deposits: deposits.filter(d => d.username.trim().toLowerCase() === lower).length,
      withdrawals: withdrawals.filter(w => w.username.trim().toLowerCase() === lower).length,
      verified: verifiedUsers.filter(v => (v.usernameLower || v.username.trim().toLowerCase()) === lower).length,
    };
  };

  const handleDeleteSingle = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === 'registration') {
        await deleteRegistration(deleteTarget.id);
      } else if (deleteTarget.type === 'deposit') {
        await deleteDeposit(deleteTarget.id);
      } else {
        await deleteWithdrawal(deleteTarget.id);
      }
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

  const stats = [
    {
      title: "অপেক্ষমান ডিপোজিট",
      titleEn: "Pending Deposits",
      value: pendingDeposits.length,
      unit: "টি",
      icon: ArrowDownToLine,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      link: "/admin/deposits"
    },
    {
      title: "অপেক্ষমান উইথড্র",
      titleEn: "Pending Withdrawals",
      value: pendingWithdrawals.length,
      unit: "টি",
      icon: ArrowUpFromLine,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      border: "border-blue-500/20",
      link: "/admin/withdrawals"
    },
    {
      title: "নতুন রেজিস্ট্রেশন",
      titleEn: "Pending Registrations",
      value: pendingRegistrations.length,
      unit: "জন",
      icon: Users,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      border: "border-purple-500/20",
      link: "/admin/registrations"
    },
    {
      title: "মোট নিবন্ধিত ইউজার",
      titleEn: "Total Registrations",
      value: registrations.length,
      unit: "জন",
      icon: CheckCircle2,
      color: "text-[#FFCC00]",
      bg: "bg-[#FFCC00]/10",
      border: "border-[#FFCC00]/20",
      link: "/admin/registrations"
    },
    {
      title: "আজকের সম্পন্ন লেনদেন",
      titleEn: "Completed Today",
      value: completedTodayDeposits.length + completedTodayWithdrawals.length,
      unit: "টি",
      icon: TrendingUp,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      link: "/admin/deposits"
    }
  ];

  return (
    <div className="space-y-4">
      {/* Top Welcome & Notification Banner */}
      <div className="bg-gradient-to-r from-[#1a1d29] via-[#161924] to-[#12141c] border border-white/10 rounded-xl p-4 sm:p-5 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-[#FFCC00]/10 to-transparent pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                লাইভ সিস্টেম অ্যাক্টিভ
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              স্বাগতম, <span className="text-[#FFCC00]">World999</span> অ্যাডমিন ড্যাশবোর্ডে!
            </h2>
            <p className="text-xs text-gray-400 mt-0.5 max-w-2xl">
              এখানে আপনি সকল নতুন রেজিস্ট্রেশন, ডিপোজিট ও উইথড্র তালিকা এক নজরে দেখতে ও নিয়ন্ত্রণ করতে পারবেন।
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/registrations"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFCC00] hover:bg-[#eab308] text-black font-bold text-xs shadow-md transition-all active:scale-95"
            >
              <Users size={14} />
              রেজিস্ট্রেশন তালিকা
            </Link>
            <Link
              to="/admin/referral-codes"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs border border-white/10 transition-all active:scale-95"
            >
              <Ticket size={14} className="text-[#FFCC00]" />
              রেফারেল কোড
            </Link>
            <Link
              to="/admin/settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs border border-white/10 transition-all active:scale-95"
            >
              <Settings size={14} />
              পেমেন্ট সেটিংস
            </Link>
          </div>
        </div>
      </div>

      {/* Google Sheets Live History Sync Bar */}
      <GoogleSheetsSyncWidget variant="compact" />

      {/* Compact KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Link
              to={stat.link}
              key={i}
              className={`bg-[#14161f] hover:bg-[#181b26] border ${stat.border} rounded-xl p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg group block`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-gray-400 line-clamp-1">
                  {stat.title}
                </span>
                <div className={`h-7 w-7 rounded-lg flex items-center justify-center ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform`}>
                  <Icon size={14} />
                </div>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl sm:text-2xl font-black text-white">
                  {stat.value}
                </span>
                <span className="text-[11px] text-gray-400 font-medium">
                  {stat.unit}
                </span>
              </div>
              <div className="mt-1.5 text-[10px] text-gray-400 flex items-center gap-1 group-hover:text-white transition-colors">
                <span>বিস্তারিত দেখুন</span>
                <ArrowRight size={10} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* 3 Clear & Distinct Overview Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Recent Registrations */}
        <div className="bg-[#14161f] border border-purple-500/20 rounded-xl p-4 flex flex-col shadow-md">
          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                <Users size={16} />
              </div>
              <div>
                <h3 className="font-black text-sm text-white">সাম্প্রতিক রেজিস্ট্রেশন</h3>
                <p className="text-[11px] text-gray-400">সর্বশেষ ৫ জন নতুন ইউজার</p>
              </div>
            </div>
            <Link 
              to="/admin/registrations" 
              className="text-xs text-[#FFCC00] hover:underline flex items-center gap-1 font-bold shrink-0"
            >
              সবগুলো <ExternalLink size={12} />
            </Link>
          </div>

          <div className="flex-1 space-y-2">
            {registrations.slice(0, 5).length > 0 ? (
              registrations.slice(0, 5).map(reg => (
                <div 
                  key={reg.id} 
                  className="p-3 bg-[#0f1118] hover:bg-white/[0.04] rounded-xl border border-white/10 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-sm text-white truncate">{reg.username}</span>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'registration', id: reg.id, username: reg.username })}
                        className="p-1 rounded bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 shrink-0 cursor-pointer"
                        title="ডিলিট করুন"
                      >
                        <Trash2 size={11} />
                      </button>
                      <span className="text-[11px] font-mono text-[#FFCC00] bg-yellow-500/10 px-1.5 py-0.5 rounded shrink-0">
                        {reg.id}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      reg.status === 'Pending' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' :
                      reg.status === 'Approved' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 
                      'bg-red-500/15 text-red-400 border border-red-500/25'
                    }`}>
                      {reg.status === 'Approved' ? 'অনুমোদিত' : reg.status === 'Pending' ? 'অপেক্ষমান' : 'বাতিল'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-gray-300 pt-0.5">
                    <span className="font-mono">
                      <span className="text-gray-400 font-sans">মোবাইল: </span>
                      <span className="font-semibold text-white">{reg.mobile}</span>
                    </span>
                    <span className="text-[11px] text-purple-300 font-mono truncate">
                      রেফার: {reg.referralCode || 'নেই'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-gray-400 text-xs">
                কোনো রেজিস্ট্রেশন পাওয়া যায়নি
              </div>
            )}
          </div>
        </div>

        {/* Recent Deposits */}
        <div className="bg-[#14161f] border border-emerald-500/20 rounded-xl p-4 flex flex-col shadow-md">
          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ArrowDownToLine size={16} />
              </div>
              <div>
                <h3 className="font-black text-sm text-white">সাম্প্রতিক ডিপোজিট</h3>
                <p className="text-[11px] text-gray-400">সর্বশেষ ৫টি ডিপোজিট আবেদন</p>
              </div>
            </div>
            <Link 
              to="/admin/deposits" 
              className="text-xs text-[#FFCC00] hover:underline flex items-center gap-1 font-bold shrink-0"
            >
              সবগুলো <ExternalLink size={12} />
            </Link>
          </div>

          <div className="flex-1 space-y-2">
            {deposits.slice(0, 5).length > 0 ? (
              deposits.slice(0, 5).map(dep => (
                <div 
                  key={dep.id} 
                  className="p-3 bg-[#0f1118] hover:bg-white/[0.04] rounded-xl border border-white/10 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-sm text-white truncate">{dep.username}</span>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'deposit', id: dep.id, username: dep.username })}
                        className="p-1 rounded bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 shrink-0 cursor-pointer"
                        title="ডিলিট করুন"
                      >
                        <Trash2 size={11} />
                      </button>
                      <span className="text-[11px] font-mono text-[#FFCC00] bg-yellow-500/10 px-1.5 py-0.5 rounded shrink-0">
                        {dep.id}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      dep.status === 'Pending' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' :
                      dep.status === 'Completed' || dep.status === 'Verified' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 
                      'bg-red-500/15 text-red-400 border border-red-500/25'
                    }`}>
                      {dep.status === 'Completed' || dep.status === 'Verified' ? 'অনুমোদিত' : dep.status === 'Pending' ? 'অপেক্ষমান' : 'বাতিল'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                    <span className="font-black text-emerald-400">
                      <span className="text-gray-400 font-normal">পরিমাণ: </span>
                      ৳{dep.amount.toLocaleString()}
                    </span>
                    <span className="text-gray-300 truncate">
                      <span className="text-gray-400">মেথড: </span>
                      <span className="font-bold text-white">{dep.paymentMethod}</span>
                      {dep.transactionId && (
                        <span className="text-yellow-300 font-mono ml-1.5">• {dep.transactionId}</span>
                      )}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-gray-400 text-xs">
                কোনো ডিপোজিট রেকর্ড নেই
              </div>
            )}
          </div>
        </div>

        {/* Recent Withdrawals */}
        <div className="bg-[#14161f] border border-red-500/20 rounded-xl p-4 flex flex-col shadow-md">
          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                <ArrowUpFromLine size={16} />
              </div>
              <div>
                <h3 className="font-black text-sm text-white">সাম্প্রতিক উইথড্র</h3>
                <p className="text-[11px] text-gray-400">সর্বশেষ ৫টি উত্তোলনের আবেদন</p>
              </div>
            </div>
            <Link 
              to="/admin/withdrawals" 
              className="text-xs text-[#FFCC00] hover:underline flex items-center gap-1 font-bold shrink-0"
            >
              সবগুলো <ExternalLink size={12} />
            </Link>
          </div>

          <div className="flex-1 space-y-2">
            {withdrawals.slice(0, 5).length > 0 ? (
              withdrawals.slice(0, 5).map(wd => (
                <div 
                  key={wd.id} 
                  className="p-3 bg-[#0f1118] hover:bg-white/[0.04] rounded-xl border border-white/10 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-sm text-white truncate">{wd.username}</span>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'withdrawal', id: wd.id, username: wd.username })}
                        className="p-1 rounded bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 shrink-0 cursor-pointer"
                        title="ডিলিট করুন"
                      >
                        <Trash2 size={11} />
                      </button>
                      <span className="text-[11px] font-mono text-[#FFCC00] bg-yellow-500/10 px-1.5 py-0.5 rounded shrink-0">
                        {wd.id}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      wd.status === 'Pending' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' :
                      wd.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 
                      wd.status === 'Processing' ? 'bg-blue-500/15 text-blue-400 border border-blue-500/25' :
                      'bg-red-500/15 text-red-400 border border-red-500/25'
                    }`}>
                      {wd.status === 'Completed' ? 'পরিশোধিত' : wd.status === 'Processing' ? 'চলমান' : wd.status === 'Pending' ? 'অপেক্ষমান' : 'বাতিল'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                    <span className="font-black text-red-400">
                      <span className="text-gray-400 font-normal">পরিমাণ: </span>
                      ৳{wd.amount.toLocaleString()}
                    </span>
                    <span className="text-gray-300 truncate">
                      <span className="text-gray-400">{wd.paymentMethod}: </span>
                      <span className="font-mono font-bold text-white">{wd.receivingNumber}</span>
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-gray-400 text-xs">
                কোনো উইথড্র রেকর্ড নেই
              </div>
            )}
          </div>
        </div>

      </div>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        recordId={deleteTarget?.id || ''}
        recordTypeLabel={
          deleteTarget?.type === 'registration'
            ? 'রেজিস্ট্রেশন'
            : deleteTarget?.type === 'deposit'
            ? 'ডিপোজিট'
            : 'উইথড্র'
        }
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

