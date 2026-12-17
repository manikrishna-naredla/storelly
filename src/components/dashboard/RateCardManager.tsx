import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Edit2,
  ExternalLink,
  ListOrdered,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { BusinessProfile, RateCardItem } from '../../types';
import { getGrowthModuleUrl } from '../../services/firebaseService';
import {
  deleteRateCardItem,
  listRateCardItems,
  reorderRateCardItems,
  saveRateCardItem,
} from '../../services/standaloneModulesService';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { ModuleQrModal } from '../common/ModuleQrModal';

interface RateCardManagerProps {
  business: BusinessProfile;
}

export const RateCardManager: React.FC<RateCardManagerProps> = ({ business }) => {
  const [items, setItems] = useState<RateCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick Add Inline Form State
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSection, setQuickSection] = useState('');
  const [quickPrice, setQuickPrice] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [isSavingQuick, setIsSavingQuick] = useState(false);

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<RateCardItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSection, setEditSection] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editAvailable, setEditAvailable] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete / QR / Share
  const [itemToDelete, setItemToDelete] = useState<RateCardItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const liveUrl = getGrowthModuleUrl(business, '/menu');
  const currency = business.currencySymbol || '₹';

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadItems = async () => {
    try {
      setIsLoading(true);
      const list = await listRateCardItems(business.id, false);
      setItems(list);
    } catch (err: any) {
      showToast(err?.message || 'Could not load rate card items.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [business.id]);

  const sections = useMemo(() => {
    const map = new Map<string, RateCardItem[]>();
    items.forEach((item) => {
      const sec = item.section || 'General';
      if (!map.has(sec)) map.set(sec, []);
      map.get(sec)!.push(item);
    });
    return Array.from(map.entries());
  }, [items]);

  const existingSectionNames = useMemo(
    () => Array.from(new Set(items.map((i) => i.section).filter(Boolean))),
    [items]
  );

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) {
      showToast('Enter a service or menu item title.', 'error');
      return;
    }
    const parsedPrice = Number(quickPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      showToast('Enter a valid price.', 'error');
      return;
    }

    try {
      setIsSavingQuick(true);
      await saveRateCardItem(business.id, {
        title: quickTitle.trim(),
        section: quickSection.trim() || 'General',
        price: parsedPrice,
        durationOrNote: quickNote.trim(),
        isAvailable: true,
        sortOrder: items.length + 1,
      });
      setQuickTitle('');
      setQuickPrice('');
      setQuickNote('');
      await loadItems();
      showToast('Added item to Rate Card.');
    } catch (err: any) {
      showToast(err?.message || 'Could not add item.', 'error');
    } finally {
      setIsSavingQuick(false);
    }
  };

  const openEditModal = (item: RateCardItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditSection(item.section);
    setEditPrice(String(item.price));
    setEditNote(item.durationOrNote || '');
    setEditAvailable(item.isAvailable);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editTitle.trim()) return;
    try {
      setIsSavingEdit(true);
      await saveRateCardItem(business.id, {
        ...editingItem,
        title: editTitle.trim(),
        section: editSection.trim() || 'General',
        price: Math.max(0, Number(editPrice) || 0),
        durationOrNote: editNote.trim(),
        isAvailable: editAvailable,
      });
      setEditingItem(null);
      await loadItems();
      showToast('Rate card item updated.');
    } catch (err: any) {
      showToast(err?.message || 'Could not update item.', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleToggleAvailable = async (item: RateCardItem) => {
    try {
      await saveRateCardItem(business.id, {
        ...item,
        isAvailable: !item.isAvailable,
      });
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isAvailable: !item.isAvailable } : i))
      );
      showToast(item.isAvailable ? 'Marked unavailable.' : 'Marked available.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update status.', 'error');
    }
  };

  const handleMoveItem = async (item: RateCardItem, dir: -1 | 1) => {
    const idx = items.findIndex((i) => i.id === item.id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    setItems(reordered);
    try {
      await reorderRateCardItems(business.id, reordered);
    } catch (err: any) {
      showToast(err?.message || 'Could not reorder items.', 'error');
      loadItems();
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    try {
      setIsDeleting(true);
      await deleteRateCardItem(business.id, itemToDelete.id);
      setItems((prev) => prev.filter((i) => i.id !== itemToDelete.id));
      setItemToDelete(null);
      showToast('Item deleted.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete item.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(liveUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#14532D] text-white border-[#166534]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] text-[11px] font-extrabold uppercase tracking-wider">
              <ListOrdered className="w-3.5 h-3.5" />
              Digital Rate Card &amp; Price List
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] font-heading">
              Rate Card &amp; Service Menu (/{business.slug}/menu)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Clean, cart-free price list grouped by section. Customers tap any service to send a pre-filled WhatsApp booking enquiry immediately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="px-3 py-2 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsQrOpen(true)}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#14532D]" />
              <span>QR Code</span>
            </button>
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Menu</span>
            </a>
          </div>
        </div>
      </div>

      {/* Fast Inline Row Editor */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#14532D]">
            Quick Add Service / Rate Item
          </h3>
          <button
            type="button"
            onClick={loadItems}
            className="text-xs font-bold text-slate-500 hover:text-[#14532D] flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-3">
            <input
              type="text"
              list="rate-card-sections"
              value={quickSection}
              onChange={(e) => setQuickSection(e.target.value)}
              placeholder="Section (e.g. Hair & Skin)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF7] border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
            />
            <datalist id="rate-card-sections">
              {existingSectionNames.map((sec) => (
                <option key={sec} value={sec} />
              ))}
            </datalist>
          </div>

          <div className="sm:col-span-4">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Service / Item Name *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF7] border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <input
              type="number"
              min="0"
              value={quickPrice}
              onChange={(e) => setQuickPrice(e.target.value)}
              placeholder={`Price (${currency}) *`}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF7] border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
              required
            />
          </div>

          <div className="sm:col-span-3 flex gap-2">
            <input
              type="text"
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder="Duration / Note (e.g. 45 mins)"
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#F6FAF7] border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:border-[#14532D]"
            />
            <button
              type="submit"
              disabled={isSavingQuick}
              className="px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isSavingQuick ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>Add</span>
            </button>
          </div>
        </div>
      </form>

      {/* Grouped Rate Card List */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-[#14532D] animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading rate card...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <ListOrdered className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-base font-extrabold text-[#0F172A]">Your Rate Card is Empty</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Add services above grouped by section (like &ldquo;Hair &amp; Skin&rdquo; or &ldquo;Reels &amp; Video Editing&rdquo;) to publish a fast-loading price list at /{business.slug}/menu.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {sections.map(([sectionName, sectionItems]) => (
            <div
              key={sectionName}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs"
            >
              <div className="bg-[#F6FAF7] px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-black text-[#14532D]">{sectionName}</h3>
                <span className="text-[11px] font-bold text-slate-500">
                  {sectionItems.length} {sectionItems.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {sectionItems.map((item) => {
                  const globalIdx = items.findIndex((x) => x.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        item.isAvailable ? 'bg-white' : 'bg-slate-50/70 opacity-75'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-extrabold text-[#0F172A]">
                            {item.title}
                          </span>
                          {!item.isAvailable && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                              Paused
                            </span>
                          )}
                        </div>
                        {item.durationOrNote && (
                          <p className="text-xs text-slate-500">{item.durationOrNote}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="text-base font-black text-[#14532D]">
                          {currency}
                          {item.price.toLocaleString('en-IN')}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(item, -1)}
                            disabled={globalIdx <= 0}
                            className="p-1.5 rounded-lg hover:bg-[#F6FAF7] text-slate-500 disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(item, 1)}
                            disabled={globalIdx >= items.length - 1}
                            className="p-1.5 rounded-lg hover:bg-[#F6FAF7] text-slate-500 disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleAvailable(item)}
                            className="p-1.5 rounded-lg hover:bg-[#F6FAF7] text-slate-600 cursor-pointer"
                            title={item.isAvailable ? 'Pause item' : 'Make available'}
                          >
                            {item.isAvailable ? (
                              <PauseCircle className="w-4 h-4 text-slate-500" />
                            ) : (
                              <PlayCircle className="w-4 h-4 text-[#166534]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-lg hover:bg-[#F6FAF7] text-slate-600 hover:text-[#14532D] cursor-pointer"
                            title="Edit item"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemToDelete(item)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Rate Card Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F172A]">Edit Rate Card Item</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Section / Group
                </label>
                <input
                  type="text"
                  value={editSection}
                  onChange={(e) => setEditSection(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Service / Item Name
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Price ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-bold text-[#0F172A]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Duration or Note
                  </label>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="e.g. 45 mins"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm text-[#0F172A]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAvailable}
                  onChange={(e) => setEditAvailable(e.target.checked)}
                  className="w-4 h-4 accent-[#14532D]"
                />
                <span>Available on public rate card</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {isSavingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ModuleQrModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        title="Digital Rate Card & Price List"
        subtitle="Scan to browse our full service & price list and book via WhatsApp"
        badge="Rate Card QR"
        url={liveUrl}
        businessName={business.name}
        logoUrl={business.logo || business.profileImage}
      />

      <ConfirmActionModal
        isOpen={Boolean(itemToDelete)}
        title="Remove Rate Card Item?"
        message={`Delete "${itemToDelete?.title}" from your rate card?`}
        confirmText="Delete Item"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteItem}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
};
