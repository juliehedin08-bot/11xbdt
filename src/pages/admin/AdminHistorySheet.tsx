import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { GoogleSheetsSyncWidget } from '../../components/google/GoogleSheetsSyncWidget';

type SheetFilterTab = 'all' | 'deposit' | 'withdrawal';

interface LedgerRow {
  type: 'Deposit' | 'Withdrawal';
  id: string;
  date: string;
  username: string;
  gamingId: string;
  paymentMethod: string;
  accountNumber: string;
  reference: string;
  amount: number;
  status: string;
}

export default function AdminHistorySheet() {
  const { deposits, withdrawals } = useAppContext();
  const [activeTab, setActiveTab] = useState<SheetFilterTab>('all');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  const allRows: LedgerRow[] = useMemo(() => {
    const depRows: LedgerRow[] = deposits.map((d) => ({
      type: 'Deposit',
      id: d.id,
      date: d.date,
      username: d.username,
      gamingId: d.gamingId || '-',
      paymentMethod: d.paymentMethod,
      accountNumber: d.senderNumber,
      reference: d.transactionId || '-',
      amount: Number(d.amount) || 0,
      status: d.status,
    }));

    const wdRows: LedgerRow[] = withdrawals.map((w) => ({
      type: 'Withdrawal',
      id: w.id,
      date: w.date,
      username: w.username,
      gamingId: w.gamingId || '-',
      paymentMethod: w.paymentMethod,
      accountNumber: w.receivingNumber,
      reference: w.note || '-',
      amount: Number(w.amount) || 0,
      status: w.status,
    }));

    return [...depRows, ...wdRows].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [deposits, withdrawals]);

  const filteredRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return allRows.filter((row) => {
      if (activeTab === 'deposit' && row.type !== 'Deposit') return false;
      if (activeTab === 'withdrawal' && row.type !== 'Withdrawal') return false;
      if (statusFilter !== 'All') {
        if (statusFilter === 'Approved') {
          if (row.status !== 'Verified' && row.status !== 'Completed') return false;
        } else if (row.status !== statusFilter) {
          return false;
        }
      }
      if (!term) return true;
      return (
        row.id.toLowerCase().includes(term) ||
        row.username.toLowerCase().includes(term) ||
        row.accountNumber.toLowerCase().includes(term) ||
        row.reference.toLowerCase().includes(term) ||
        row.paymentMethod.toLowerCase().includes(term)
      );
    });
  }, [allRows, activeTab, statusFilter, searchTerm]);

  const approvedDepositsTotal = useMemo(
    () =>
      deposits
        .filter((d) => d.status === 'Verified' || d.status === 'Completed')
        .reduce((sum, d) => sum + (Number(d.amount) || 0), 0),
    [deposits]
  );

  const completedWithdrawalsTotal = useMemo(
    () =>
      withdrawals
        .filter((w) => w.status === 'Completed')
        .reduce((sum, w) => sum + (Number(w.amount) || 0), 0),
    [withdrawals]
  );

  const netBalance = approvedDepositsTotal - completedWithdrawalsTotal;

  const filteredTotals = useMemo(() => {
    let depositSum = 0;
    let withdrawalSum = 0;
    for (const row of filteredRows) {
      if (row.type === 'Deposit') {
        depositSum += row.amount;
      } else {
        withdrawalSum += row.amount;
      }
    }
    const displayAmount =
      activeTab === 'deposit'
        ? depositSum
        : activeTab === 'withdrawal'
        ? withdrawalSum
        : depositSum - withdrawalSum;
    return {
      depositSum,
      withdrawalSum,
      displayAmount,
    };
  }, [filteredRows, activeTab]);

  const handleDownloadCsv = () => {
    if (filteredRows.length === 0) {
      toast.error('ডাউনলোড করার মতো কোনো রেকর্ড নেই');
      return;
    }

    const headers = [
      'Type',
      'Request ID',
      'Date & Time',
      'Username',
      'Gaming ID',
      'Payment Method',
      'Number',
      'TrxID / Note',
      'Amount (BDT)',
      'Status',
    ];

    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const lastDataRow = filteredRows.length + 1;
    const totalFormula =
      activeTab === 'all'
        ? `=SUMIF(A2:A${lastDataRow},"Deposit",I2:I${lastDataRow})-SUMIF(A2:A${lastDataRow},"Withdrawal",I2:I${lastDataRow})`
        : `=SUM(I2:I${lastDataRow})`;

    const totalRow = [
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      activeTab === 'all' ? 'NET TOTAL AMOUNT:' : 'TOTAL AMOUNT:',
      totalFormula,
      `${filteredRows.length} Records`,
    ];

    const csvRows = [
      headers.map(escapeCsv).join(','),
      ...filteredRows.map((r) =>
        [
          r.type,
          r.id,
          new Date(r.date).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' }),
          r.username,
          r.gamingId,
          r.paymentMethod,
          `'${r.accountNumber}`,
          r.reference,
          r.amount,
          r.status,
        ]
          .map(escapeCsv)
          .join(',')
      ),
      totalRow.map(escapeCsv).join(','),
    ];

    // Prepend UTF-8 BOM so Bengali text opens properly in Excel & Google Sheets
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `11XBDT-History-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`${filteredRows.length}টি রেকর্ড Excel/Sheet ফাইল ডাউনলোড হয়েছে!`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Summary KPIs */}
      <div className="bg-[#14161f] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet size={18} />
            </div>
            লাইভ হিসাব শিট ও হিস্টোরি ({allRows.length})
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            সকল ডিপোজিট ও উইথড্র রিয়েল-টাইমে অটো আপডেট হয়। চাইলে ১ ক্লিকে Excel/Google Sheet-এ ডাউনলোড অথবা লাইভ সিঙ্ক করতে পারবেন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs">
            <span className="text-gray-400">মোট অনুমোদিত জমা: </span>
            <strong className="text-emerald-400">৳{approvedDepositsTotal.toLocaleString()}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs">
            <span className="text-gray-400">মোট পরিশোধ: </span>
            <strong className="text-red-400">৳{completedWithdrawalsTotal.toLocaleString()}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#FFCC00]/10 border border-[#FFCC00]/30 text-xs">
            <span className="text-gray-300">নেট: </span>
            <strong className="text-[#FFCC00]">৳{netBalance.toLocaleString()}</strong>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3.5 py-2 rounded-xl bg-[#FFCC00] hover:bg-yellow-400 text-black text-xs font-black flex items-center gap-1.5 shadow transition cursor-pointer"
          >
            <Download size={14} />
            Excel / Sheet ডাউনলোড
          </button>
        </div>
      </div>

      {/* Google Sheets Live Sync Bar */}
      <GoogleSheetsSyncWidget variant="compact" />

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="ইউজারনেম, আইডি, TrxID বা মোবাইল নম্বর দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#14161f] text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 bg-[#14161f] p-1 rounded-xl border border-white/10">
            {[
              { id: 'all', label: `সকল (${allRows.length})` },
              { id: 'deposit', label: `ডিপোজিট (${deposits.length})` },
              { id: 'withdrawal', label: `উইথড্র (${withdrawals.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as SheetFilterTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FFCC00] text-black'
                    : 'text-gray-300 hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-white/10 bg-[#14161f] text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
          >
            <option value="All">সব স্ট্যাটাস</option>
            <option value="Pending">Pending (অপেক্ষমান)</option>
            <option value="Approved">Approved / Completed</option>
            <option value="Rejected">Rejected (বাতিল)</option>
          </select>
        </div>
      </div>

      {/* Spreadsheet-style Live Table */}
      <div className="bg-[#14161f] border border-white/10 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0f1118] border-b border-white/10 text-gray-400 uppercase font-bold">
                <th className="py-3 px-3 border-r border-white/5">#</th>
                <th className="py-3 px-3 border-r border-white/5">ধরন</th>
                <th className="py-3 px-3 border-r border-white/5">আইডি</th>
                <th className="py-3 px-3 border-r border-white/5">তারিখ ও সময়</th>
                <th className="py-3 px-3 border-r border-white/5">ইউজারনেম</th>
                <th className="py-3 px-3 border-r border-white/5">মেথড</th>
                <th className="py-3 px-3 border-r border-white/5">নম্বর</th>
                <th className="py-3 px-3 border-r border-white/5">TrxID / নোট</th>
                <th className="py-3 px-3 border-r border-white/5 text-right">পরিমাণ (৳)</th>
                <th className="py-3 px-3">স্ট্যাটাস</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-gray-400">
                    কোনো লেনদেন রেকর্ড পাওয়া যায়নি
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => (
                  <tr key={`${row.type}-${row.id}`} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 px-3 border-r border-white/5 text-gray-500 font-mono">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5">
                      {row.type === 'Deposit' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                          <ArrowDownLeft size={11} />
                          Deposit
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/15 text-red-400 font-bold">
                          <ArrowUpRight size={11} />
                          Withdraw
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5 font-mono font-bold text-[#FFCC00] whitespace-nowrap">
                      {row.id}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5 text-gray-300 whitespace-nowrap">
                      {new Date(row.date).toLocaleString('bn-BD', {
                        timeZone: 'Asia/Dhaka',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5 font-bold text-white">
                      {row.username}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5 text-gray-300">
                      {row.paymentMethod}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5 font-mono text-gray-200">
                      {row.accountNumber}
                    </td>
                    <td className="py-2.5 px-3 border-r border-white/5 font-mono text-gray-300 max-w-[160px] truncate">
                      {row.reference}
                    </td>
                    <td
                      className={`py-2.5 px-3 border-r border-white/5 text-right font-black whitespace-nowrap ${
                        row.type === 'Deposit' ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {row.type === 'Deposit' ? '+' : '-'}৳{row.amount.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          row.status === 'Verified' || row.status === 'Completed'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : row.status === 'Rejected'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {row.status === 'Verified' || row.status === 'Completed' ? (
                          <CheckCircle2 size={11} />
                        ) : row.status === 'Rejected' ? (
                          <XCircle size={11} />
                        ) : (
                          <Clock size={11} />
                        )}
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredRows.length > 0 && (
              <tfoot>
                <tr className="bg-[#FFCC00]/10 border-t-2 border-[#FFCC00]/40 font-black text-xs">
                  <td colSpan={8} className="py-3 px-3 border-r border-white/10 text-right text-[#FFCC00] uppercase tracking-wider">
                    {activeTab === 'all'
                      ? 'TOTAL NET AMOUNT (মোট নেট হিসাব):'
                      : activeTab === 'deposit'
                      ? 'TOTAL DEPOSIT AMOUNT (মোট ডিপোজিট):'
                      : 'TOTAL WITHDRAWAL AMOUNT (মোট উইথড্র):'}
                  </td>
                  <td
                    className={`py-3 px-3 border-r border-white/10 text-right font-black whitespace-nowrap text-sm ${
                      activeTab === 'withdrawal'
                        ? 'text-red-400'
                        : filteredTotals.displayAmount >= 0
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {activeTab === 'all' && filteredTotals.displayAmount >= 0 ? '+' : ''}
                    {activeTab === 'deposit' ? '+' : ''}
                    {activeTab === 'withdrawal' ? '-' : ''}
                    {activeTab === 'all' && filteredTotals.displayAmount < 0 ? '-' : ''}
                    ৳{Math.abs(filteredTotals.displayAmount).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-[11px] text-gray-300 font-semibold whitespace-nowrap">
                    {activeTab === 'all' ? (
                      <div className="flex flex-col leading-tight">
                        <span className="text-emerald-400">+৳{filteredTotals.depositSum.toLocaleString()}</span>
                        <span className="text-red-400">-৳{filteredTotals.withdrawalSum.toLocaleString()}</span>
                      </div>
                    ) : (
                      <span>মোট {filteredRows.length}টি রেকর্ড</span>
                    )}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
