import React, { useState, useRef, useMemo } from 'react';
import {
  Gamepad2,
  Plus,
  Edit3,
  Trash2,
  Search,
  RotateCcw,
  Upload,
  MoveUp,
  MoveDown,
  ExternalLink,
  Image as ImageIcon,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppContext } from '../../context/AppContext';
import { GamePlacement, ManagedGame } from '../../types';
import { resolveGameImage } from '../../data/featuredGames';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

const compressGameImage = (
  file: File,
  maxWidth = 480,
  maxHeight = 300,
  quality = 0.72
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('ছবি লোড করা যায়নি'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    reader.readAsDataURL(file);
  });
};

const PLACEMENT_LABELS: Record<GamePlacement, string> = {
  grid: 'মেইন গেম গ্রিড (২-কলাম)',
  top_pair: 'টপ ২-কলাম (Aviator / Evolution)',
  top_lobby: 'উপরের বড় ব্যানার (Sports)',
  middle_lobby: 'মাঝের বড় ব্যানার (Royal Gaming)',
};

type FilterTab = 'all' | GamePlacement;

export default function AdminGames() {
  const { games, addGame, updateGame, deleteGame, saveGames, resetGamesToDefault } =
    useAppContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<ManagedGame | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ManagedGame | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formData, setFormData] = useState<{
    nameEn: string;
    provider: string;
    image: string;
    actionText: string;
    playUrl: string;
    placement: GamePlacement;
    showLiveScoreboard: boolean;
  }>({
    nameEn: '',
    provider: '',
    image: '',
    actionText: 'Play Now',
    playUrl: '',
    placement: 'grid',
    showLiveScoreboard: false,
  });

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      const matchesFilter =
        activeFilter === 'all' || (g.placement || 'grid') === activeFilter;
      const matchesQuery =
        !q ||
        g.nameEn.toLowerCase().includes(q) ||
        (g.provider || '').toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [games, searchQuery, activeFilter]);

  const handleOpenAddModal = () => {
    setEditingGame(null);
    setFormData({
      nameEn: '',
      provider: '',
      image: '',
      actionText: 'Play Now',
      playUrl: '',
      placement: activeFilter === 'all' ? 'grid' : activeFilter,
      showLiveScoreboard: false,
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (game: ManagedGame) => {
    setEditingGame(game);
    setFormData({
      nameEn: game.nameEn,
      provider: game.provider || '',
      image: resolveGameImage(game.id, game.image),
      actionText: game.actionText || 'Play Now',
      playUrl: game.playUrl || '',
      placement: game.placement || 'grid',
      showLiveScoreboard: Boolean(game.showLiveScoreboard),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading('ছবি প্রসেস করা হচ্ছে...');
    try {
      const dataUrl = await compressGameImage(file, 480, 300, 0.72);
      setFormData((prev) => ({ ...prev, image: dataUrl }));
      toast.success('ছবি যুক্ত হয়েছে', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('ছবি আপলোড করতে সমস্যা হয়েছে', { id: toastId });
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nameEn.trim()) {
      toast.error('অনুগ্রহ করে গেমের নাম লিখুন');
      return;
    }
    if (!formData.image.trim()) {
      toast.error('অনুগ্রহ করে গেমের ছবি আপলোড করুন অথবা ছবির URL দিন');
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(
      editingGame ? 'গেম আপডেট হচ্ছে...' : 'নতুন গেম যোগ হচ্ছে...'
    );

    try {
      const payload = {
        nameEn: formData.nameEn.trim(),
        provider: formData.provider.trim() || 'Featured',
        image: formData.image.trim(),
        actionText: formData.actionText.trim() || 'Play Now',
        playUrl: formData.playUrl.trim(),
        placement: formData.placement,
        showLiveScoreboard:
          formData.placement === 'top_lobby' ? formData.showLiveScoreboard : false,
      };

      if (editingGame) {
        await updateGame(editingGame.id, payload);
        toast.success('গেম সফলভাবে আপডেট করা হয়েছে', { id: toastId });
      } else {
        await addGame(payload);
        toast.success('নতুন গেম সফলভাবে যুক্ত হয়েছে', { id: toastId });
      }
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('সংরক্ষণ করতে সমস্যা হয়েছে (ছবির সাইজ বড় হতে পারে)', {
        id: toastId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const toastId = toast.loading('গেম ডিলিট করা হচ্ছে...');
    try {
      await deleteGame(deleteTarget.id);
      toast.success(`"${deleteTarget.nameEn}" ডিলিট করা হয়েছে`, { id: toastId });
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      toast.error('ডিলিট করতে সমস্যা হয়েছে', { id: toastId });
    }
  };

  const handleMoveWithinPlacement = async (
    gameId: string,
    direction: 'up' | 'down'
  ) => {
    const currentIndex = games.findIndex((g) => g.id === gameId);
    if (currentIndex === -1) return;
    const currentPlacement = games[currentIndex].placement || 'grid';

    const siblingIndices = games
      .map((g, idx) => ((g.placement || 'grid') === currentPlacement ? idx : -1))
      .filter((idx) => idx !== -1);

    const posInGroup = siblingIndices.indexOf(currentIndex);
    if (direction === 'up' && posInGroup <= 0) return;
    if (direction === 'down' && posInGroup >= siblingIndices.length - 1) return;

    const swapIndex =
      direction === 'up'
        ? siblingIndices[posInGroup - 1]
        : siblingIndices[posInGroup + 1];

    const reordered = [...games];
    const temp = reordered[currentIndex];
    reordered[currentIndex] = reordered[swapIndex];
    reordered[swapIndex] = temp;

    try {
      await saveGames(reordered);
      toast.success('গেমের সিরিয়াল আপডেট হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('সিরিয়াল পরিবর্তন ব্যর্থ হয়েছে');
    }
  };

  const handleConfirmReset = async () => {
    const toastId = toast.loading('ডিফল্ট গেম লোড হচ্ছে...');
    try {
      await resetGamesToDefault();
      toast.success('সব ডিফল্ট গেম পুনরায় সেট করা হয়েছে', { id: toastId });
      setResetConfirmOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('রিসেট করতে সমস্যা হয়েছে', { id: toastId });
    }
  };

  const counts = useMemo(() => {
    return {
      all: games.length,
      grid: games.filter((g) => (g.placement || 'grid') === 'grid').length,
      top_pair: games.filter((g) => g.placement === 'top_pair').length,
      top_lobby: games.filter((g) => g.placement === 'top_lobby').length,
      middle_lobby: games.filter((g) => g.placement === 'middle_lobby').length,
    };
  }, [games]);

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#14161f] border border-white/10 p-4 sm:p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="p-2 bg-[#FFCC00]/15 text-[#FFCC00] rounded-xl">
              <Gamepad2 size={24} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-wide">
              গেম ম্যানেজমেন্ট (Games)
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-400">
            হোমপেজের সব গেম এডিট করুন, নতুন গেম যোগ করুন অথবা অপ্রয়োজনীয় গেম ডিলিট করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-200 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 border border-white/10 transition"
          >
            <ExternalLink size={15} className="text-[#FFCC00]" />
            <span>হোমপেজ দেখুন</span>
          </a>
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="px-3.5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 border border-red-500/20 transition cursor-pointer"
          >
            <RotateCcw size={15} />
            <span>ডিফল্ট রিসেট</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-[#FFCC00] hover:bg-[#eab308] text-black text-xs sm:text-sm font-black rounded-xl flex items-center gap-1.5 shadow-md transition cursor-pointer"
          >
            <Plus size={16} />
            <span>নতুন গেম যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="bg-[#14161f] border border-white/10 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all' as FilterTab, label: `সব গেম (${counts.all})` },
            { key: 'grid' as FilterTab, label: `মেইন গ্রিড (${counts.grid})` },
            { key: 'top_pair' as FilterTab, label: `টপ ২-কলাম (${counts.top_pair})` },
            { key: 'top_lobby' as FilterTab, label: `টপ ব্যানার (${counts.top_lobby})` },
            { key: 'middle_lobby' as FilterTab, label: `মাঝের ব্যানার (${counts.middle_lobby})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeFilter === tab.key
                  ? 'bg-[#FFCC00] text-black shadow'
                  : 'bg-[#0b0d14] text-gray-300 hover:bg-white/10 border border-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="গেমের নাম দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0b0d14] border border-white/10 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
          />
        </div>
      </div>

      {/* Games Grid */}
      {filteredGames.length === 0 ? (
        <div className="bg-[#14161f] border border-white/10 rounded-2xl p-12 text-center text-gray-400">
          <Gamepad2 size={46} className="mx-auto mb-3 text-gray-600" />
          <h3 className="text-base font-bold text-white mb-1">কোনো গেম পাওয়া যায়নি</h3>
          <p className="text-xs mb-4">
            "নতুন গেম যোগ করুন" বাটনে ক্লিক করে নতুন গেম যুক্ত করুন অথবা সার্চ পরিবর্তন করুন।
          </p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="bg-[#FFCC00] text-black font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
          >
            নতুন গেম যোগ করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredGames.map((game) => {
            const imgUrl = resolveGameImage(game.id, game.image);
            const groupGames = games.filter(
              (g) => (g.placement || 'grid') === (game.placement || 'grid')
            );
            const indexInGroup = groupGames.findIndex((g) => g.id === game.id);

            return (
              <div
                key={game.id}
                className="bg-[#14161f] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between shadow-sm hover:border-[#FFCC00]/40 transition"
              >
                {/* Thumbnail Preview */}
                <div className="relative aspect-[16/10] bg-black overflow-hidden border-b border-white/10">
                  <img
                    src={imgUrl}
                    alt={game.nameEn}
                    className="w-full h-full object-cover object-center"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                  <span className="absolute top-2 left-2 bg-black/80 text-[#FFCC00] font-bold text-[10px] px-2 py-0.5 rounded border border-white/15">
                    #{indexInGroup + 1}
                  </span>
                  <span className="absolute top-2 right-2 bg-black/80 text-gray-200 text-[10px] px-2 py-0.5 rounded border border-white/15 flex items-center gap-1">
                    <Layers size={10} />
                    {game.placement === 'top_lobby'
                      ? 'Top Banner'
                      : game.placement === 'middle_lobby'
                      ? 'Mid Banner'
                      : game.placement === 'top_pair'
                      ? 'Top 2-Col'
                      : 'Main Grid'}
                  </span>
                </div>

                {/* Details */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-white text-sm truncate">
                      {game.nameEn}
                    </h3>
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
                      <span>{game.provider || 'Featured'}</span>
                      <span className="text-[#FFCC00] font-semibold">
                        {game.actionText || 'Play Now'}
                      </span>
                    </div>
                    {game.playUrl && (
                      <p className="text-[10px] text-blue-400 truncate mt-1">
                        লিঙ্ক: {game.playUrl}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveWithinPlacement(game.id, 'up')}
                        disabled={indexInGroup <= 0}
                        className="p-1.5 rounded-lg bg-[#0b0d14] hover:bg-white/10 text-gray-300 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                        title="আগে নিন"
                      >
                        <MoveUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveWithinPlacement(game.id, 'down')}
                        disabled={indexInGroup >= groupGames.length - 1}
                        className="p-1.5 rounded-lg bg-[#0b0d14] hover:bg-white/10 text-gray-300 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                        title="পরে নিন"
                      >
                        <MoveDown size={14} />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(game)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                        title="এডিট করুন"
                      >
                        <Edit3 size={13} />
                        <span>এডিট</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(game)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                        title="ডিলিট করুন"
                      >
                        <Trash2 size={13} />
                        <span>ডিলিট</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGame ? 'গেম এডিট করুন' : 'নতুন গেম যোগ করুন'}
        className="max-w-lg bg-[#14161f] border border-white/15 text-white"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="গেমের নাম *"
            placeholder="যেমন: Super Ace"
            value={formData.nameEn}
            onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
            className="!bg-[#0b0d14] !border-white/15 !text-white"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="প্রোভাইডার / ক্যাটাগরি"
              placeholder="যেমন: JILI, Evolution"
              value={formData.provider}
              onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
              className="!bg-[#0b0d14] !border-white/15 !text-white"
            />
            <Input
              label="বাটনের লেখা"
              placeholder="Play Now"
              value={formData.actionText}
              onChange={(e) =>
                setFormData({ ...formData, actionText: e.target.value })
              }
              className="!bg-[#0b0d14] !border-white/15 !text-white"
            />
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-300 mb-1">
              হোমপেজে কোন সেকশনে দেখাবে?
            </label>
            <select
              value={formData.placement}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  placement: e.target.value as GamePlacement,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-white/15 bg-[#0b0d14] text-xs md:text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
            >
              {Object.entries(PLACEMENT_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Image Upload & URL */}
          <div className="space-y-2">
            <label className="block text-xs md:text-sm font-medium text-gray-300">
              গেমের ছবি (আপলোড অথবা ছবির URL) *
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2.5 rounded-lg text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <Upload size={14} />
                <span>ছবি আপলোড</span>
              </button>
              <input
                type="text"
                placeholder="অথবা ছবির URL পেস্ট করুন..."
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-white/15 bg-[#0b0d14] text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
              />
            </div>

            {formData.image ? (
              <div className="relative rounded-lg overflow-hidden border border-white/15 bg-black aspect-[16/10] max-h-44 mx-auto">
                <img
                  src={formData.image}
                  alt="Preview"
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 h-7 bg-[#0a0a0a] flex items-center justify-between pl-3 border-b-2 border-[#FFB800]">
                  <span className="text-white text-xs font-semibold truncate">
                    {formData.nameEn || 'Game Title'}
                  </span>
                  <span className="bg-[#FFB800] text-[#111827] text-[10px] font-semibold px-3 h-full flex items-center">
                    {formData.actionText || 'Play Now'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-white/15 bg-[#0b0d14] py-6 flex flex-col items-center justify-center text-gray-500 text-xs">
                <ImageIcon size={24} className="mb-1" />
                <span>ছবি নির্বাচন করলে এখানে লাইভ প্রিভিউ দেখাবে</span>
              </div>
            )}
          </div>

          <Input
            label="প্লে লিংক (ঐচ্ছিক - খালি রাখলে ডিফল্ট লগইন পেজে যাবে)"
            placeholder="https://11xbdt.live/login"
            value={formData.playUrl}
            onChange={(e) => setFormData({ ...formData, playUrl: e.target.value })}
            className="!bg-[#0b0d14] !border-white/15 !text-white"
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              বাতিল
            </button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="!bg-[#FFCC00] hover:!bg-[#eab308] !text-black font-black text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow transition"
            >
              {isSubmitting
                ? 'সংরক্ষণ হচ্ছে...'
                : editingGame
                ? 'আপডেট করুন'
                : 'যোগ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="গেম ডিলিট নিশ্চিত করুন"
        className="max-w-sm bg-[#14161f] border border-white/15 text-white"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            আপনি কি নিশ্চিতভাবে{' '}
            <strong className="text-[#FFCC00]">{deleteTarget?.nameEn}</strong> গেমটি
            হোমপেজ থেকে ডিলিট করতে চান?
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:bg-white/10 transition cursor-pointer"
            >
              না, থাকুক
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition cursor-pointer"
            >
              হ্যাঁ, ডিলিট করুন
            </button>
          </div>
        </div>
      </Modal>

      {/* Reset to Default Confirmation Modal */}
      <Modal
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="ডিফল্ট গেম রিসেট"
        className="max-w-sm bg-[#14161f] border border-white/15 text-white"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            এতে আপনার করা সব গেম পরিবর্তন মুছে গিয়ে আগের সব ডিফল্ট গেম ও ছবি ফিরে আসবে। চালিয়ে যেতে চান?
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:bg-white/10 transition cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FFCC00] hover:bg-[#eab308] text-black transition cursor-pointer"
            >
              রিসেট করুন
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
