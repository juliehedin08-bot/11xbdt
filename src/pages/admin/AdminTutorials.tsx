import React, { useState } from 'react';
import { 
  Video, 
  Plus, 
  Edit3, 
  Trash2, 
  ExternalLink, 
  HelpCircle, 
  CheckCircle2, 
  AlertCircle, 
  MoveUp, 
  MoveDown, 
  Eye, 
  Copy,
  FolderOpen,
  Film
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { TutorialVideo } from '../../types';
import { getEmbedVideoUrl, extractGoogleDriveId } from '../../lib/videoUtils';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export default function AdminTutorials() {
  const { tutorials, addTutorial, updateTutorial, deleteTutorial, saveTutorials } = useAppContext();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<{
    title: string;
    category: TutorialVideo['category'];
    videoUrl: string;
    description: string;
  }>({
    title: '',
    category: 'register',
    videoUrl: '',
    description: '',
  });

  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData({
      title: '',
      category: 'register',
      videoUrl: '',
      description: '',
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (tut: TutorialVideo) => {
    setEditingId(tut.id);
    setFormData({
      title: tut.title,
      category: tut.category,
      videoUrl: tut.videoUrl,
      description: tut.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('অনুগ্রহ করে ভিডিওর শিরোনাম লিখুন');
      return;
    }
    if (!formData.videoUrl.trim()) {
      toast.error('অনুগ্রহ করে গুগল ড্রাইভ বা ভিডিও লিংক দিন');
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(editingId ? 'আপডেট করা হচ্ছে...' : 'সংরক্ষণ করা হচ্ছে...');

    try {
      if (editingId) {
        await updateTutorial(editingId, {
          title: formData.title.trim(),
          category: formData.category,
          videoUrl: formData.videoUrl.trim(),
          description: formData.description.trim(),
        });
        toast.success('ভিডিও সফলভাবে আপডেট করা হয়েছে', { id: toastId });
      } else {
        await addTutorial({
          title: formData.title.trim(),
          category: formData.category,
          videoUrl: formData.videoUrl.trim(),
          description: formData.description.trim(),
          order: tutorials.length + 1,
        });
        toast.success('নতুন ভিডিও সফলভাবে যুক্ত হয়েছে', { id: toastId });
      }
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('সংরক্ষণ করতে সমস্যা হয়েছে', { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`আপনি কি নিশ্চিত "${title}" ভিডিওটি মুছে ফেলতে চান?`)) {
      return;
    }
    const toastId = toast.loading('মুছে ফেলা হচ্ছে...');
    try {
      await deleteTutorial(id);
      toast.success('ভিডিও মুছে ফেলা হয়েছে', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('মুছে ফেলতে সমস্যা হয়েছে', { id: toastId });
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === tutorials.length - 1) return;

    const newTutorials = [...tutorials];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newTutorials[index];
    newTutorials[index] = newTutorials[targetIndex];
    newTutorials[targetIndex] = temp;

    // re-assign orders
    const reordered = newTutorials.map((t, idx) => ({ ...t, order: idx + 1 }));
    try {
      await saveTutorials(reordered);
      toast.success('সিরিয়াল পরিবর্তন সফল হয়েছে');
    } catch (err) {
      toast.error('সিরিয়াল পরিবর্তন ব্যর্থ হয়েছে');
    }
  };

  // Live preview for modal input
  const previewData = getEmbedVideoUrl(formData.videoUrl);
  const detectedDriveId = extractGoogleDriveId(formData.videoUrl);

  const getCategoryLabel = (cat: TutorialVideo['category']) => {
    switch (cat) {
      case 'register': return 'একাউন্ট তৈরি';
      case 'deposit': return 'ডিপোজিট গাইড';
      case 'withdraw': return 'উইথড্র গাইড';
      default: return 'সাধারণ গাইড';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="p-2 bg-yellow-500/10 text-yellow-500 rounded-xl">
              <Film size={24} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-wide">
              টিউটোরিয়াল ভিডিও ম্যানেজমেন্ট
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            How It Works পেজে দেখানোর জন্য গুগল ড্রাইভ বা ইউটিউব ভিডিও লিংক পরিচালনা করুন।
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/how-it-works"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 border border-slate-700 transition"
          >
            <Eye size={15} />
            <span>লাইভ পেজ দেখুন</span>
          </a>
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-[#FFCC00] hover:bg-[#eab308] text-black text-xs sm:text-sm font-black rounded-xl flex items-center gap-1.5 shadow-md transition"
          >
            <Plus size={16} />
            <span>নতুন ভিডিও যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* Google Drive Guide Card */}
      <div className="bg-blue-950/30 border border-blue-500/20 rounded-2xl p-4 sm:p-5 text-slate-300">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 text-blue-400 rounded-xl shrink-0 mt-0.5">
            <HelpCircle size={20} />
          </div>
          <div className="space-y-1.5 text-xs sm:text-sm">
            <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
              গুগল ড্রাইভ থেকে লিংক নেয়ার সহজ নিয়ম:
            </h3>
            <ol className="list-decimal list-inside space-y-1 text-slate-300 pl-1 leading-relaxed">
              <li>গুগল ড্রাইভে (<a href="https://drive.google.com" target="_blank" rel="noreferrer" className="text-blue-400 underline">drive.google.com</a>) আপনার ভিডিও ফাইলটি আপলোড করুন।</li>
              <li>ভিডিও ফাইলের উপর রাইট-ক্লিক করে <strong>Share</strong> (শেয়ার) অপশনে চাপুন।</li>
              <li>General access-এ <strong>"Anyone with the link" (Viewer)</strong> নির্বাচন করে দিন।</li>
              <li>এরপর <strong>"Copy link"</strong> বাটনে ক্লিক করে সেই লিংকটি নিচের বক্সে পেস্ট করে দিন।</li>
            </ol>
            <p className="text-[11px] sm:text-xs text-yellow-400/90 font-medium pt-0.5">
              💡 সিস্টেম স্বয়ংক্রিয়ভাবে ড্রাইভের শেয়ার লিংককে ওয়েবসাইটে ভিডিও প্লেয়ারে রূপান্তর করে দেবে!
            </p>
          </div>
        </div>
      </div>

      {/* Videos List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400 px-1">
          <span>মোট ভিডিও: <strong className="text-white">{tutorials.length}</strong> টি</span>
          <span>(উপরে/নিচে নিয়ে সিরিয়াল সাজাতে পারেন)</span>
        </div>

        {tutorials.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
            <Video size={48} className="mx-auto mb-3 text-slate-600" />
            <h3 className="text-base font-bold text-white mb-1">কোনো ভিডিও টিউটোরিয়াল নেই</h3>
            <p className="text-xs mb-4">উপরের "নতুন ভিডিও যোগ করুন" বাটনে ক্লিক করে লিংক যুক্ত করুন।</p>
            <button
              onClick={handleOpenAddModal}
              className="bg-[#FFCC00] text-black font-bold text-xs px-4 py-2 rounded-xl"
            >
              ভিডিও যোগ করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tutorials.map((tut, index) => {
              const videoData = getEmbedVideoUrl(tut.videoUrl);

              return (
                <div
                  key={tut.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:border-slate-700 transition"
                >
                  {/* Video Preview Frame */}
                  <div className="relative aspect-video bg-black overflow-hidden border-b border-slate-800">
                    {videoData.embedUrl ? (
                      <iframe
                        src={videoData.embedUrl}
                        title={tut.title}
                        className="w-full h-full border-0 pointer-events-none"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs">
                        <Video size={24} className="mb-1" />
                        <span>ভিডিও লিংক লোড করা যায়নি</span>
                      </div>
                    )}
                    
                    {/* Index Badge */}
                    <div className="absolute top-2 left-2 bg-black/80 text-[#FFCC00] font-black text-xs px-2 py-0.5 rounded-md border border-white/10 backdrop-blur-sm">
                      #{index + 1}
                    </div>

                    {/* Source Tag */}
                    <div className="absolute top-2 right-2 bg-black/80 text-white text-[10px] px-2 py-0.5 rounded-md border border-white/10 backdrop-blur-sm">
                      {videoData.sourceType === 'drive' ? 'Google Drive' : videoData.sourceType === 'youtube' ? 'YouTube' : 'Direct Link'}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {getCategoryLabel(tut.category)}
                        </span>
                        <a
                          href={tut.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink size={12} />
                          <span>লিংক খুলুন</span>
                        </a>
                      </div>

                      <h3 className="font-bold text-white text-sm sm:text-base mb-1.5 leading-snug">
                        {tut.title}
                      </h3>

                      {tut.description && (
                        <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                          {tut.description}
                        </p>
                      )}
                    </div>

                    {/* Action Toolbar */}
                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between mt-2">
                      {/* Move Ordering */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMove(index, 'up')}
                          disabled={index === 0}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition"
                          title="উপরে নিন"
                        >
                          <MoveUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(index, 'down')}
                          disabled={index === tutorials.length - 1}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition"
                          title="নিচে নিন"
                        >
                          <MoveDown size={14} />
                        </button>
                      </div>

                      {/* Edit / Delete */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(tut)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-400 transition"
                          title="সম্পাদনা করুন"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tut.id, tut.title)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 transition"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Video Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'ভিডিও টিউটোরিয়াল সম্পাদনা' : 'নতুন ভিডিও টিউটোরিয়াল যোগ করুন'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Title */}
          <Input
            label="ভিডিওর শিরোনাম *"
            placeholder="যেমন: কিভাবে একাউন্ট রেজিস্টার করবেন"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />

          {/* Category */}
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-300 mb-1">
              ক্যাটাগরি *
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as TutorialVideo['category'] })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-800 text-xs md:text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition"
            >
              <option value="register">একাউন্ট তৈরি (Registration)</option>
              <option value="deposit">ডিপোজিট গাইড (Deposit)</option>
              <option value="withdraw">উইথড্র গাইড (Withdrawal)</option>
              <option value="general">সাধারণ / অন্যান্য (General)</option>
            </select>
          </div>

          {/* Video URL */}
          <div>
            <Input
              label="গুগল ড্রাইভ বা ভিডিও লিংক *"
              placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
              value={formData.videoUrl}
              onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              গুগল ড্রাইভ লিংক দিলে তা স্বয়ংক্রিয়ভাবে ভিডিও প্লেয়ারে রূপান্তর হবে।
            </p>

            {/* Live Detection Badge */}
            {detectedDriveId && (
              <div className="mt-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2 rounded-lg text-xs flex items-center gap-1.5">
                <CheckCircle2 size={15} />
                <span>Google Drive File ID শনাক্ত হয়েছে: <strong>{detectedDriveId}</strong></span>
              </div>
            )}
          </div>

          {/* Live Preview Inside Modal */}
          {previewData.embedUrl && (
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-300">প্লেয়ার প্রিভিউ:</span>
              <div className="relative aspect-video w-full bg-black rounded-xl overflow-hidden border border-slate-700">
                <iframe
                  src={previewData.embedUrl}
                  title="Preview"
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-300 mb-1">
              সংক্ষিপ্ত বিবরণ বা নির্দেশনা (ঐচ্ছিক)
            </label>
            <textarea
              rows={3}
              placeholder="ভিডিও সম্পর্কে ছোট কোনো নোট বা নির্দেশনা থাকলে এখানে লিখুন..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-800 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition"
            />
          </div>

          {/* Submit buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              বাতিল
            </button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="!bg-[#FFCC00] hover:!bg-[#eab308] !text-black font-black text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow transition"
            >
              {isSubmitting ? 'সংরক্ষণ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'যোগ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
