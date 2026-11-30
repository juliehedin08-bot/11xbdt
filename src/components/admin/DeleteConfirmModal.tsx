import React from 'react';
import { Trash2, X, AlertTriangle } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  recordId: string;
  recordTypeLabel: string;
  username: string;
  userCounts: {
    registrations: number;
    deposits: number;
    withdrawals: number;
    verified: number;
  };
  isDeleting: boolean;
  onDeleteSingle: () => void;
  onDeleteAllForUser: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  recordId,
  recordTypeLabel,
  username,
  userCounts,
  isDeleting,
  onDeleteSingle,
  onDeleteAllForUser,
}) => {
  if (!isOpen) return null;

  const totalForUser =
    userCounts.registrations + userCounts.deposits + userCounts.withdrawals + userCounts.verified;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-[#14161f] border border-red-500/30 p-5 shadow-2xl text-white space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0 border border-red-500/30">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-black text-white">
                ডিলিট নিশ্চিত করুন
              </h4>
              <p className="text-[11px] text-gray-400">
                ইউজার: <strong className="text-[#FFCC00]">{username}</strong> • আইডি: {recordId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="text-gray-400 hover:text-white p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="bg-black/35 border border-white/10 rounded-xl p-3 text-xs text-gray-300 space-y-1.5 leading-relaxed">
          <p>
            আপনি কি <strong className="text-white">{username}</strong>-এর এই{' '}
            <strong className="text-[#FFCC00]">{recordTypeLabel}</strong> রেকর্ডটি স্থায়ীভাবে মুছে ফেলতে চান, নাকি এই ইউজারনেমের সাথে থাকা সব রেকর্ড ডিলিট করতে চান?
          </p>
          {totalForUser > 1 && (
            <p className="text-[11px] text-amber-300/90 pt-1">
              এই ইউজারের মোট রেকর্ড: {userCounts.registrations}টি রেজিস্ট্রেশন, {userCounts.deposits}টি ডিপোজিট, {userCounts.withdrawals}টি উইথড্র
              {userCounts.verified > 0 ? `, ${userCounts.verified}টি ভেরিফাইড` : ''}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={onDeleteSingle}
            disabled={isDeleting}
            className="w-full py-2 px-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={14} />
            {isDeleting ? 'ডিলিট হচ্ছে...' : `শুধু এই ${recordTypeLabel} ডিলিট করুন`}
          </button>

          <button
            type="button"
            onClick={onDeleteAllForUser}
            disabled={isDeleting}
            className="w-full py-2 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={14} />
            "{username}"-এর সবকিছু ডিলিট করুন ({totalForUser}টি রেকর্ড)
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="w-full py-2 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-gray-200 text-xs font-bold transition cursor-pointer"
          >
            বাতিল করুন
          </button>
        </div>
      </div>
    </div>
  );
};
