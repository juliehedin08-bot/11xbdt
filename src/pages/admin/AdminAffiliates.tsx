import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Copy,
  Check,
  Trash2,
  Link2,
  ExternalLink,
  KeyRound,
  Users,
  Phone,
  Ticket,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { AffiliateAgent } from '../../types';
import {
  buildAgentReferralLink,
  sanitizeReferralSlugCandidate,
  isValidReferralSlug,
} from '../../utils/affiliateLinks';
import { Modal } from '../../components/ui/Modal';

export default function AdminAffiliates() {
  const {
    affiliateAgents,
    referralCodes,
    registrations,
    paymentSettings,
    approveAffiliateAgent,
    rejectAffiliateAgent,
    resetAffiliateAgentPassword,
    deleteAffiliateAgent,
  } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [draftCodes, setDraftCodes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Password reset modal state
  const [pwdModalAgent, setPwdModalAgent] = useState<AffiliateAgent | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [isSavingPwd, setIsSavingPwd] = useState(false);

  const usageMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const reg of registrations) {
      const key = (reg.referralCode || '').trim().toLowerCase();
      if (key) map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [registrations]);

  const activeCodeSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of referralCodes) {
      if (c.isActive) set.add((c.codeLower || c.code.trim().toLowerCase()));
    }
    return set;
  }, [referralCodes]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const a of affiliateAgents) {
      if (a.status === 'Pending') pending++;
      else if (a.status === 'Approved') approved++;
      else if (a.status === 'Rejected') rejected++;
    }
    return { total: affiliateAgents.length, pending, approved, rejected };
  }, [affiliateAgents]);

  const filteredAgents = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return affiliateAgents.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!term) return true;
      return (
        a.agentName.toLowerCase().includes(term) ||
        a.mobile.toLowerCase().includes(term) ||
        (a.referralCode && a.referralCode.toLowerCase().includes(term)) ||
        (a.preferredCode && a.preferredCode.toLowerCase().includes(term))
      );
    });
  }, [affiliateAgents, searchTerm, statusFilter]);

  const getSuggestedCode = (agent: AffiliateAgent) => {
    if (draftCodes[agent.id] !== undefined) return draftCodes[agent.id];
    if (agent.referralCode?.trim()) return agent.referralCode.trim();
    if (agent.preferredCode?.trim()) return agent.preferredCode.trim();
    return sanitizeReferralSlugCandidate(agent.agentName);
  };

  const handleApprove = async (agent: AffiliateAgent) => {
    const candidate = getSuggestedCode(agent).trim();
    if (!isValidReferralSlug(candidate)) {
      toast.error('অনুগ্রহ করে ২–৩০ অক্ষরের বৈধ ইংরেজি রেফারেল কোড দিন (যেমন: 11xzt)');
      return;
    }
    setBusyId(agent.id);
    try {
      const res = await approveAffiliateAgent(agent.id, candidate);
      toast.success(`"${agent.agentName}" অনুমোদিত হয়েছে! কোড: ${res.code}`);
    } catch (err: any) {
      toast.error(err?.message || 'অনুমোদন দিতে সমস্যা হয়েছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (agent: AffiliateAgent) => {
    setBusyId(agent.id);
    try {
      await rejectAffiliateAgent(agent.id);
      toast.success(`"${agent.agentName}" আবেদনটি বাতিল করা হয়েছে`);
    } catch {
      toast.error('বাতিল করতে সমস্যা হয়েছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (agent: AffiliateAgent) => {
    setBusyId(agent.id);
    try {
      await deleteAffiliateAgent(agent.id);
      setConfirmDeleteId(null);
      toast.success(`"${agent.agentName}" মুছে ফেলা হয়েছে`);
    } catch {
      toast.error('মুছে ফেলতে সমস্যা হয়েছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdModalAgent) return;
    if (newPasswordInput.trim().length < 6) {
      toast.error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
      return;
    }
    setIsSavingPwd(true);
    try {
      await resetAffiliateAgentPassword(pwdModalAgent.id, newPasswordInput.trim());
      toast.success(`"${pwdModalAgent.agentName}" এর পাসওয়ার্ড পরিবর্তন হয়েছে!`);
      setPwdModalAgent(null);
      setNewPasswordInput('');
    } catch (err: any) {
      toast.error(err?.message || 'পাসওয়ার্ড আপডেট করতে সমস্যা হয়েছে');
    } finally {
      setIsSavingPwd(false);
    }
  };

  const copyText = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(`${label} কপি হয়েছে!`);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header & KPI */}
      <div className="bg-[#14161f] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFCC00]/15 text-[#FFCC00] flex items-center justify-center">
              <UserPlus size={18} />
            </div>
            এজেন্ট আবেদন ও অ্যাফিলিয়েট লিংক ({counts.total})
          </h2>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
            রেজিস্টার পেজের <strong className="text-white">Join Affiliate</strong> থেকে আসা এজেন্ট আবেদনগুলো যাচাই করে অনুমোদন দিন। অনুমোদন দিলেই স্বয়ংক্রিয়ভাবে তাদের রেফারেল কোড ও নিজস্ব লিংক তৈরি হয়ে যাবে।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
            অপেক্ষমান: {counts.pending}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            অনুমোদিত: {counts.approved}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold">
            বাতিল: {counts.rejected}
          </span>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="এজেন্টের নাম, মোবাইল বা রেফারেল কোড দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#14161f] text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
          />
        </div>

        <div className="flex gap-1.5 bg-[#14161f] p-1 rounded-xl border border-white/10 overflow-x-auto">
          {[
            { id: 'all', label: `সকল (${counts.total})` },
            { id: 'Pending', label: `অপেক্ষমান (${counts.pending})` },
            { id: 'Approved', label: `অনুমোদিত (${counts.approved})` },
            { id: 'Rejected', label: `বাতিল (${counts.rejected})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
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

      {/* Agent Cards List */}
      {filteredAgents.length === 0 ? (
        <div className="bg-[#14161f] border border-white/10 rounded-2xl text-center py-12 px-4 text-gray-400">
          <UserPlus size={38} className="mx-auto mb-2 opacity-30 text-[#FFCC00]" />
          <p className="text-sm">কোনো এজেন্ট আবেদন পাওয়া যায়নি</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredAgents.map((agent) => {
            const code = agent.referralCode?.trim() || '';
            const codeLower = (agent.referralCodeLower || code.toLowerCase());
            const agentLink = code
              ? buildAgentReferralLink(code, paymentSettings?.affiliateDomain)
              : '';
            const usedCount = codeLower ? usageMap[codeLower] || 0 : 0;
            const isCodeActive = codeLower ? activeCodeSet.has(codeLower) : false;

            return (
              <div
                key={agent.id}
                className="bg-[#14161f] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm"
              >
                {/* Top Header Row */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-black text-white truncate">
                        {agent.agentName}
                      </h3>
                      <span className="text-[10px] font-mono text-gray-400 bg-white/5 px-2 py-0.5 rounded">
                        {agent.id}
                      </span>
                    </div>
                    <p className="text-xs text-gray-300 flex items-center gap-1.5 mt-1">
                      <Phone size={12} className="text-emerald-400" />
                      {agent.mobile}
                    </p>
                    {agent.note && (
                      <p className="text-[11px] text-gray-400 mt-1">নোট: {agent.note}</p>
                    )}
                  </div>

                  {agent.status === 'Pending' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35 shrink-0">
                      <Clock size={12} />
                      অপেক্ষমান
                    </span>
                  ) : agent.status === 'Approved' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shrink-0">
                      <CheckCircle2 size={12} />
                      অনুমোদিত
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/15 text-red-300 border border-red-500/35 shrink-0">
                      <XCircle size={12} />
                      বাতিল
                    </span>
                  )}
                </div>

                {/* Pending Approval Controls */}
                {agent.status === 'Pending' && (
                  <div className="bg-[#0f1118] border border-amber-500/25 rounded-xl p-3.5 space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-300 mb-1.5">
                        এজেন্টের জন্য রেফারেল কোড নির্ধারণ করুন{' '}
                        {agent.preferredCode && (
                          <span className="text-[#FFCC00] font-normal">
                            (আবেদনকারীর পছন্দ: {agent.preferredCode})
                          </span>
                        )}
                      </label>
                      <input
                        type="text"
                        value={getSuggestedCode(agent)}
                        onChange={(e) =>
                          setDraftCodes((prev) => ({
                            ...prev,
                            [agent.id]: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                          }))
                        }
                        placeholder="যেমন: 11xzt"
                        className="w-full px-3 py-2 rounded-lg bg-[#14161f] border border-white/15 text-sm font-mono font-bold text-[#FFCC00] focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                      />
                      <p className="text-[11px] text-gray-400 mt-1">
                        তৈরি হবে লিংক:{' '}
                        <span className="font-mono text-gray-200">
                          {buildAgentReferralLink(
                            getSuggestedCode(agent) || '11xzt',
                            paymentSettings?.affiliateDomain
                          )}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === agent.id}
                        onClick={() => handleApprove(agent)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} />
                        {busyId === agent.id ? 'প্রসেস হচ্ছে...' : 'অনুমোদন ও লিংক তৈরি'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === agent.id}
                        onClick={() => handleReject(agent)}
                        className="py-2.5 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                      >
                        <XCircle size={14} />
                        বাতিল
                      </button>
                    </div>
                  </div>
                )}

                {/* Approved Agent Details & Direct Link Box */}
                {agent.status === 'Approved' && code && (
                  <div className="bg-[#0f1118] border border-emerald-500/25 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Ticket size={14} className="text-[#FFCC00]" />
                        <span className="text-gray-400">রেফারেল কোড:</span>
                        <span className="font-mono font-black text-sm text-[#FFCC00] bg-[#FFCC00]/10 border border-[#FFCC00]/25 px-2 py-0.5 rounded">
                          {code}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(code, `${agent.id}-code`, 'কোড')}
                          className="text-gray-400 hover:text-white p-1 cursor-pointer"
                          title="কোড কপি"
                        >
                          {copiedId === `${agent.id}-code` ? (
                            <Check size={13} className="text-emerald-400" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-300 bg-purple-500/10 border border-purple-500/25 px-2 py-0.5 rounded">
                        <Users size={12} />
                        {usedCount} জন
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                          <Link2 size={12} />
                          এজেন্ট রেফারেল লিংক
                        </span>
                        {!isCodeActive && (
                          <span className="text-[10px] font-bold text-red-400">
                            (কোডটি বর্তমানে বন্ধ)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-[#14161f] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-gray-100 truncate select-all">
                          {agentLink}
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(agentLink, `${agent.id}-link`, 'এজেন্ট লিংক')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#148035] hover:bg-[#199941] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedId === `${agent.id}-link` ? (
                            <Check size={13} />
                          ) : (
                            <Copy size={13} />
                          )}
                          কপি
                        </button>
                        <a
                          href={agentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 shrink-0"
                          title="লিংক ওপেন করুন"
                        >
                          <ExternalLink size={13} />
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Footer Metadata & Utility Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-400 pt-1">
                  <span>
                    আবেদন:{' '}
                    {new Date(agent.createdAt).toLocaleString('bn-BD', {
                      timeZone: 'Asia/Dhaka',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>

                  <div className="flex items-center gap-2">
                    {agent.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPwdModalAgent(agent);
                          setNewPasswordInput('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <KeyRound size={12} className="text-[#FFCC00]" />
                        পাসওয়ার্ড পরিবর্তন
                      </button>
                    )}

                    {confirmDeleteId === agent.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(agent)}
                          className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
                        >
                          নিশ্চিত
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-white/10 text-gray-300 cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(agent.id)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 border border-red-500/20 cursor-pointer"
                        title="ডিলিট করুন"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Agent Password Reset Modal */}
      <Modal
        isOpen={Boolean(pwdModalAgent)}
        onClose={() => {
          setPwdModalAgent(null);
          setNewPasswordInput('');
        }}
        title="এজেন্ট পাসওয়ার্ড সেট / পরিবর্তন"
        className="max-w-sm !bg-[#14161f] text-white border border-white/15 rounded-2xl"
      >
        {pwdModalAgent && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <div className="bg-[#0b0d13] border border-white/10 rounded-xl p-3 text-xs space-y-1">
              <p className="text-gray-400">এজেন্ট নাম:</p>
              <p className="text-sm font-black text-[#FFCC00]">{pwdModalAgent.agentName}</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-200 mb-1.5">
                নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="নতুন পাসওয়ার্ড লিখুন"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d13] border border-white/15 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>
            <button
              type="submit"
              disabled={isSavingPwd}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FFCC00] hover:bg-[#eab308] text-black font-black text-xs cursor-pointer disabled:opacity-50"
            >
              {isSavingPwd ? 'সেভ হচ্ছে...' : 'পাসওয়ার্ড আপডেট করুন'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
