import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAppContext } from '../context/AppContext';
import bannerImg from '../assets/images/withdraw_banner_1789668490734.jpg.jpeg';

export default function Withdraw() {
  const navigate = useNavigate();
  const { addWithdrawal, getWhatsAppUrlForWithdrawal, paymentSettings } = useAppContext();
  
  const [formData, setFormData] = useState({
    username: '',
    amount: '',
    paymentMethod: 'bKash',
    receivingNumber: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [newRequestId, setNewRequestId] = useState('');
  const [lastWdData, setLastWdData] = useState<any>(null);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.username) newErrors.username = 'Username is required';
    if (!formData.amount || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      newErrors.amount = 'Valid amount is required';
    }
    if (!formData.paymentMethod) newErrors.paymentMethod = 'Payment method is required';
    if (!formData.receivingNumber) newErrors.receivingNumber = 'Receiving number is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please check the form for errors');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const wdPayload = {
        username: formData.username,
        gamingId: 'N/A',
        paymentMethod: formData.paymentMethod,
        amount: Number(formData.amount),
        receivingNumber: formData.receivingNumber,
        note: ''
      };

      const id = await addWithdrawal(wdPayload);
      setNewRequestId(id);
      setLastWdData({ ...wdPayload, id, status: 'Pending', date: new Date().toISOString() });
      setIsSubmitting(false);
      setSuccessModalOpen(true);
      toast.success('উইথড্র রিকোয়েস্ট সফলভাবে জমা হয়েছে');
    } catch (e) {
      console.error(e);
      setIsSubmitting(false);
      toast.error('উইথড্র রিকোয়েস্ট জমা দিতে সমস্যা হয়েছে');
    }
  };

  const activeBanner = paymentSettings?.withdrawBannerUrl || bannerImg;
  const pageTitle = paymentSettings?.withdrawPageTitle || "Submit Withdrawal Request";
  const instructionsText = paymentSettings?.withdrawInstructions || "আপনার গেইমিং অ্যাকাউন্ট থেকে টাকা উত্তোলনের জন্য নিচের ফর্মটি সঠিক তথ্য দিয়ে পূরণ করে সাবমিট করুন।";

  return (
    <div className="flex-1 bg-white flex flex-col pb-8 md:pb-12">
      
      {/* Header Banner - Clean Image Only */}
      <div className="w-full relative">
        <img 
          src={activeBanner} 
          alt="Withdrawal Banner" 
          className="w-full h-auto max-h-[140px] sm:max-h-[220px] md:max-h-[350px] object-cover object-top border-b-2 border-[#1A1A1A]" 
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="container mx-auto max-w-3xl px-3 md:px-4 py-3 md:py-8 relative z-10 -mt-2 md:-mt-4">

        <Card className="border border-slate-200 shadow-md md:shadow-xl bg-white rounded-xl md:rounded-2xl">
          <CardContent className="p-3.5 md:p-8">
            <h2 className="text-sm md:text-lg font-bold mb-3 md:mb-6 flex items-center gap-2 text-[#2E2727]">
              <span className="bg-[#2E2727] text-white h-5 w-5 md:h-6 md:w-6 rounded-full flex items-center justify-center text-[11px] md:text-xs">1</span>
              {pageTitle}
            </h2>

            {instructionsText && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 md:p-3 text-[11px] md:text-sm text-emerald-900 leading-relaxed whitespace-pre-line">
                <strong>নির্দেশনা:</strong> {instructionsText}
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-3 md:space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                <Input
                  label="Gaming Username *"
                  placeholder="Enter your username"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  error={errors.username}
                />
                <Input
                  label="Withdrawal Amount *"
                  type="number"
                  placeholder="e.g. 1000"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  error={errors.amount}
                />
                <Select
                  label="Receive Method *"
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  error={errors.paymentMethod}
                >
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                </Select>
                <Input
                  label="Receiving Number *"
                  placeholder="Where should we send money?"
                  value={formData.receivingNumber}
                  onChange={(e) => setFormData({ ...formData, receivingNumber: e.target.value })}
                  error={errors.receivingNumber}
                />
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2.5 md:p-3 text-[11px] md:text-sm text-yellow-800 leading-relaxed">
                <strong>গুরুত্বপূর্ণ:</strong> উত্তোলন (Withdrawal) ম্যানুয়ালি প্রসেস করা হয়। দয়া করে নিশ্চিত করুন যে আপনার রিসিভিং নাম্বারটি সঠিক আছে।
              </div>
              
              <Button type="submit" size="lg" fullWidth disabled={isSubmitting} className="!bg-[#FFCC00] hover:!bg-[#eab308] !text-black font-black tracking-wider text-sm md:text-lg py-2.5 md:py-4 rounded-lg md:rounded-xl mt-2 md:mt-4 border-none shadow-lg hover:shadow-xl h-auto transition-all active:scale-[0.99]">
                {isSubmitting ? 'SUBMITTING...' : 'SUBMIT WITHDRAWAL REQUEST'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Modal 
        isOpen={successModalOpen} 
        onClose={() => {
          setSuccessModalOpen(false);
          navigate('/status', { state: { requestId: newRequestId } });
        }}
        title="উইথড্র রিকোয়েস্ট গৃহীত হয়েছে"
      >
        <div className="text-center py-4">
          <div className="h-14 w-14 bg-emerald-500/15 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-lg md:text-xl font-bold mb-1.5 text-gray-900">রিকোয়েস্ট জমা সম্পন্ন!</h3>
          <p className="text-text-secondary text-xs md:text-sm mb-4">
            আপনার উইথড্র রিকোয়েস্ট Firebase ডাটাবেজে সংরক্ষিত হয়েছে এবং পর্যালোচনার জন্য পাঠানো হয়েছে।
          </p>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 mb-6">
            <p className="text-xs text-text-secondary mb-0.5">ট্র্যাকিং রিকোয়েস্ট আইডি</p>
            <p className="text-xl md:text-2xl font-bold tracking-widest text-brand-primary">{newRequestId}</p>
          </div>

          <div className="space-y-3">
            {lastWdData && (
              <button
                onClick={() => {
                  const waUrl = getWhatsAppUrlForWithdrawal(lastWdData);
                  window.open(waUrl, '_blank', 'noopener,noreferrer');
                }}
                className="w-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 text-sm md:text-base transition-colors shadow-sm"
              >
                <MessageCircle size={20} />
                WhatsApp-এ তথ্য পাঠান
              </button>
            )}

            <Button 
              fullWidth 
              onClick={() => {
                setSuccessModalOpen(false);
                navigate('/status', { state: { requestId: newRequestId } });
              }}
            >
              স্ট্যাটাস চেক করুন
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
