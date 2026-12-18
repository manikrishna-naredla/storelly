import React, { useState, useEffect, useMemo } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  Edit2,
  X,
  Loader2,
  Printer,
  QrCode,
  Ticket,
  Search,
  CheckCircle2,
  Gift,
  Percent,
  Sparkles,
  Clock,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  MessageCircle,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import QRCode from 'qrcode';
import { BusinessProfile, IssuedOfferPass, Offer, OfferType } from '../../types';
import {
  getOffers,
  createOffer,
  updateOffer,
  deleteOffer,
  getCanonicalPageBeeUrl,
  getGrowthModuleUrl,
} from '../../services/firebaseService';
import {
  getIssuedPasses,
  redeemOfferPass,
  deleteIssuedPass,
} from '../../services/growthModulesService';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { ModuleQrModal } from '../common/ModuleQrModal';
import { ModuleActivityLeadsPanel } from './ModuleActivityLeadsPanel';
import { notifyCrmUpdated } from '../../services/crmSyncService';

interface OffersManagerProps {
  business: BusinessProfile;
  onOpenCrm?: () => void;
}

const OFFER_TYPE_META: Record<
  OfferType,
  { label: string; shortLabel: string; defaultBadge: string; defaultPrefix: string; colorClass: string }
> = {
  flat: {
    label: 'Flat Discount (₹ OFF)',
    shortLabel: 'Flat ₹ OFF',
    defaultBadge: 'FLAT ₹250 OFF',
    defaultPrefix: 'FLAT',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  percentage: {
    label: 'Percentage Off (% OFF)',
    shortLabel: '% Discount',
    defaultBadge: '20% OFF',
    defaultPrefix: 'SAVE',
    colorClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  bogo: {
    label: 'Buy X Get Y Free (BOGO)',
    shortLabel: 'BOGO Deal',
    defaultBadge: 'BUY 2 GET 1 FREE',
    defaultPrefix: 'BOGO',
    colorClass: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  free_gift: {
    label: 'Spend & Get Free Gift (Slabs)',
    shortLabel: 'Free Gift',
    defaultBadge: 'FREE 1KG SUGAR',
    defaultPrefix: 'GIFT',
    colorClass: 'bg-yellow-50 text-amber-900 border-amber-300',
  },
  welcome_voucher: {
    label: 'First-Time Welcome Voucher',
    shortLabel: 'Welcome Voucher',
    defaultBadge: 'WELCOME ₹150 OFF',
    defaultPrefix: 'WELCOME',
    colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  flash_timer: {
    label: 'Flash Countdown Timer Offer',
    shortLabel: 'Flash Deal',
    defaultBadge: 'FLASH 30% OFF',
    defaultPrefix: 'FLASH',
    colorClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const OffersManager: React.FC<OffersManagerProps> = ({ business, onOpenCrm }) => {
  const [activeSubTab, setActiveSubTab] = useState<'offers' | 'redeem' | 'leads'>('offers');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [issuedPasses, setIssuedPasses] = useState<IssuedOfferPass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPassesLoading, setIsPassesLoading] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Offer Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [title, setTitle] = useState('');
  const [offerType, setOfferType] = useState<OfferType>('flat');
  const [badgeText, setBadgeText] = useState('');
  const [conditionText, setConditionText] = useState('');
  const [prefixCode, setPrefixCode] = useState('MAHA');
  const [expiryDate, setExpiryDate] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Backward-compatible promo fields
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>('flat');
  const [discountValue, setDiscountValue] = useState<number>(100);
  const [minOrderValue, setMinOrderValue] = useState<number | undefined>(undefined);
  const [targetType, setTargetType] = useState<'all' | 'specific_phones'>('all');
  const [targetPhonesStr, setTargetPhonesStr] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [offerToDelete, setOfferToDelete] = useState<Offer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // A4 Counter QR Poster Modal & Standalone Module QR
  const [isPosterOpen, setIsPosterOpen] = useState(false);
  const [isModuleQrOpen, setIsModuleQrOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [posterQrDataUrl, setPosterQrDataUrl] = useState<string>('');

  // Counter Redeem Verifier State
  const [verifyQuery, setVerifyQuery] = useState('');
  const [passStatusFilter, setPassStatusFilter] = useState<'ALL' | 'ACTIVE' | 'REDEEMED'>('ALL');
  const [redeemingPassId, setRedeemingPassId] = useState<string | null>(null);
  const [passToDelete, setPassToDelete] = useState<IssuedOfferPass | null>(null);
  const [isDeletingPass, setIsDeletingPass] = useState(false);

  const standaloneOffersUrl = getGrowthModuleUrl(business, '/offers');
  const canonicalOffersUrl = getCanonicalPageBeeUrl(business, '/offers');
  const offersQrEncodedUrl = `${standaloneOffersUrl}?src=qr`;

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [offersData, passesData] = await Promise.all([
        getOffers(business.id),
        getIssuedPasses(business.id),
      ]);
      setOffers(offersData);
      setIssuedPasses(passesData);
    } catch (err) {
      console.error('Error loading offers & passes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshPasses = async () => {
    try {
      setIsPassesLoading(true);
      const passesData = await getIssuedPasses(business.id);
      setIssuedPasses(passesData);
    } finally {
      setIsPassesLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [business.id]);

  useEffect(() => {
    if (!isPosterOpen) return;
    QRCode.toDataURL(offersQrEncodedUrl, {
      width: 420,
      margin: 2,
      color: { dark: '#14532D', light: '#ffffff' },
    })
      .then(setPosterQrDataUrl)
      .catch(() => {});
  }, [isPosterOpen, offersQrEncodedUrl]);

  const handleOfferTypeChange = (nextType: OfferType) => {
    setOfferType(nextType);
    const meta = OFFER_TYPE_META[nextType];
    if (!editingOffer) {
      setBadgeText(meta.defaultBadge);
      setPrefixCode(meta.defaultPrefix);
    }
    setDiscountType(nextType === 'percentage' || nextType === 'flash_timer' ? 'percentage' : 'flat');
  };

  const openCreateModal = () => {
    setEditingOffer(null);
    setTitle('');
    setOfferType('free_gift');
    setBadgeText('FREE 1KG SUGAR');
    setConditionText('On bill above ₹1,500');
    setPrefixCode('MAHA');
    setExpiryDate('');
    setIsActive(true);
    setCode('');
    setDescription('');
    setDiscountType('flat');
    setDiscountValue(100);
    setMinOrderValue(1500);
    setTargetType('all');
    setTargetPhonesStr('');
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (off: Offer) => {
    setEditingOffer(off);
    setTitle(off.title);
    setOfferType(off.offerType || (off.discountType === 'percentage' ? 'percentage' : 'flat'));
    setBadgeText(
      off.badgeText ||
        (off.discountType === 'percentage'
          ? `${off.discountValue}% OFF`
          : `FLAT ${business.currencySymbol}${off.discountValue} OFF`)
    );
    setConditionText(
      off.conditionText ||
        (off.minOrderValue ? `Min order ${business.currencySymbol}${off.minOrderValue}` : off.description || '')
    );
    setPrefixCode(off.prefixCode || off.code || 'OFFER');
    setExpiryDate(off.expiryDate || off.endDate || '');
    setIsActive(off.isActive !== false);
    setCode(off.code || '');
    setDescription(off.description || '');
    setDiscountType(off.discountType || 'flat');
    setDiscountValue(off.discountValue ?? 10);
    setMinOrderValue(off.minOrderValue);
    setTargetType(off.targetType || 'all');
    setTargetPhonesStr(off.targetPhones ? off.targetPhones.join(', ') : '');
    setError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Offer title is required.');
      return;
    }
    if (!badgeText.trim()) {
      setError('Badge text is required (e.g., "FLAT ₹250 OFF" or "FREE 1KG SUGAR").');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const cleanPrefix = (prefixCode || 'OFFER')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8) || 'OFFER';

      const payload: Partial<Offer> = {
        pageSlug: business.slug,
        title: title.trim(),
        offerType,
        badgeText: badgeText.trim().toUpperCase(),
        conditionText: conditionText.trim() || undefined,
        prefixCode: cleanPrefix,
        expiryDate: expiryDate.trim() || undefined,
        endDate: expiryDate.trim() || undefined,
        code: code.trim() ? code.trim().toUpperCase() : cleanPrefix,
        description: (description.trim() || conditionText.trim() || badgeText.trim()),
        discountType,
        discountValue: Number(discountValue) || 0,
        minOrderValue: minOrderValue ? Number(minOrderValue) : undefined,
        targetType,
        targetPhones:
          targetType === 'specific_phones'
            ? targetPhonesStr
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : undefined,
        isActive,
        updatedAt: Date.now(),
      };

      if (editingOffer) {
        await updateOffer(business.id, editingOffer.id, payload);
        showToast('Offer updated successfully.');
      } else {
        await createOffer(business.id, payload as any);
        showToast('New offer published to your storefront!');
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to save offer.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (off: Offer) => {
    const nextState = off.isActive === false;
    try {
      await updateOffer(business.id, off.id, { isActive: nextState, updatedAt: Date.now() });
      setOffers((prev) => prev.map((o) => (o.id === off.id ? { ...o, isActive: nextState } : o)));
      showToast(nextState ? `"${off.title}" is now Active.` : `"${off.title}" paused.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update offer status.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!offerToDelete) return;
    try {
      setIsDeleting(true);
      await deleteOffer(business.id, offerToDelete.id);
      setOfferToDelete(null);
      await loadData();
      showToast('Offer deleted.');
    } catch (err) {
      showToast('Could not delete offer.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMarkRedeemed = async (pass: IssuedOfferPass) => {
    if (pass.status === 'REDEEMED') return;
    try {
      setRedeemingPassId(pass.id);
      const { redeemedAt } = await redeemOfferPass(business.id, pass.id, {
        ownerId: business.ownerId,
        pageSlug: business.slug,
        customerPhone: pass.customerPhone,
        customerName: pass.customerName,
        passCode: pass.passCode,
      });
      setIssuedPasses((prev) =>
        prev.map((p) => (p.id === pass.id ? { ...p, status: 'REDEEMED', redeemedAt } : p))
      );
      notifyCrmUpdated(business.id);
      showToast(`Pass ${pass.passCode} marked as REDEEMED!`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to redeem pass.', 'error');
    } finally {
      setRedeemingPassId(null);
    }
  };

  const handleDeletePassConfirm = async () => {
    if (!passToDelete) return;
    try {
      setIsDeletingPass(true);
      await deleteIssuedPass(business.id, passToDelete.id);
      setIssuedPasses((prev) => prev.filter((p) => p.id !== passToDelete.id));
      setPassToDelete(null);
      notifyCrmUpdated(business.id);
      showToast('Pass record removed.');
    } catch {
      showToast('Failed to remove pass.', 'error');
    } finally {
      setIsDeletingPass(false);
    }
  };

  const activePassCount = useMemo(
    () => issuedPasses.filter((p) => p.status === 'ACTIVE').length,
    [issuedPasses]
  );

  const filteredPasses = useMemo(() => {
    const q = verifyQuery.trim().toUpperCase();
    const digitsQ = q.replace(/\D/g, '');
    return issuedPasses.filter((p) => {
      if (passStatusFilter !== 'ALL' && p.status !== passStatusFilter) return false;
      if (!q) return true;
      const code = (p.passCode || '').toUpperCase();
      const suffix = code.split('-').pop() || '';
      return (
        code.includes(q) ||
        suffix === q ||
        p.customerName.toUpperCase().includes(q) ||
        (digitsQ.length >= 3 && p.customerPhone.includes(digitsQ)) ||
        p.offerTitle.toUpperCase().includes(q)
      );
    });
  }, [issuedPasses, verifyQuery, passStatusFilter]);

  const exactVerifierMatch = useMemo(() => {
    const q = verifyQuery.trim().toUpperCase();
    if (!q) return null;
    return (
      issuedPasses.find((p) => {
        const code = (p.passCode || '').toUpperCase();
        const suffix = code.split('-').pop() || '';
        return code === q || suffix === q;
      }) || (filteredPasses.length === 1 ? filteredPasses[0] : null)
    );
  }, [issuedPasses, filteredPasses, verifyQuery]);

  const handlePrintPoster = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Inline Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-[var(--r12)] shadow-xl border text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 ${
            toast.type === 'success'
              ? 'bg-[var(--g700)] text-white border-[var(--g600)]'
              : 'bg-rose-600 text-white border-rose-500'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--t1)] font-heading">
            Offers Grid &amp; Digital Gift Passes
          </h2>
          <p className="text-xs sm:text-sm text-[var(--t2)] mt-0.5">
            Standalone counter offers page — share directly, print an A4 QR standee, and verify single-use passes at billing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-[var(--card)] p-1 rounded-[var(--r12)] border border-[var(--border)] shadow-[var(--shadow-xs)] flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveSubTab('offers')}
              className={`px-3 py-1.5 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'offers'
                  ? 'bg-[var(--g600)] text-white shadow-xs'
                  : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              Offers ({offers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('redeem')}
              className={`px-3 py-1.5 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeSubTab === 'redeem'
                  ? 'bg-[var(--g600)] text-white shadow-xs'
                  : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Counter Redeem</span>
              {activePassCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                    activeSubTab === 'redeem'
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {activePassCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('leads')}
              className={`px-3 py-1.5 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'leads'
                  ? 'bg-[var(--g600)] text-white shadow-xs'
                  : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              Recent Activity &amp; Leads
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPosterOpen(true)}
            className="ds-btn-secondary min-h-[42px] px-3.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[var(--g600)]" />
            <span>Print A4 Counter QR</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="ds-btn-primary min-h-[42px] px-4 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Offer</span>
          </button>
        </div>
      </div>

      {/* Standalone Offers Page Share & QR Strip */}
      <div className="p-3.5 sm:p-4 rounded-[var(--r16)] bg-[#F6FAF7] border border-emerald-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-black uppercase tracking-widest text-[#166534]">
            Standalone Offers &amp; Passes URL
          </div>
          <div className="text-xs sm:text-sm font-mono font-bold text-[#0F172A] truncate mt-0.5">
            {standaloneOffersUrl}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(standaloneOffersUrl);
              setCopiedUrl(true);
              setTimeout(() => setCopiedUrl(false), 2000);
            }}
            className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-[#0F172A] hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5 text-[#166534]" />}
            <span>{copiedUrl ? 'Copied!' : 'Copy URL'}</span>
          </button>
          <a
            href={standaloneOffersUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-[#0F172A] hover:bg-emerald-50 inline-flex items-center gap-1.5 transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#166534]" />
            <span>Open Live</span>
          </a>
          <button
            type="button"
            onClick={() => setIsModuleQrOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR &amp; Standee</span>
          </button>
        </div>
      </div>

      {/* TAB 1: OFFERS CRUD GRID */}
      {activeSubTab === 'offers' && (
        <>
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] animate-pulse"
                />
              ))}
            </div>
          ) : offers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {offers.map((off) => {
                const resolvedType: OfferType =
                  off.offerType || (off.discountType === 'percentage' ? 'percentage' : 'flat');
                const meta = OFFER_TYPE_META[resolvedType] || OFFER_TYPE_META.flat;
                const active = off.isActive !== false;
                const passCountForOffer = issuedPasses.filter((p) => p.offerId === off.id).length;

                return (
                  <div
                    key={off.id}
                    className={`p-5 rounded-[var(--r16)] bg-[var(--card)] border shadow-[var(--shadow-xs)] flex flex-col justify-between gap-4 transition ${
                      active ? 'border-[var(--border)]' : 'border-dashed border-slate-300 opacity-75'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border ${meta.colorClass}`}
                        >
                          {meta.shortLabel}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleActive(off)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border cursor-pointer transition ${
                            active
                              ? 'bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)] hover:bg-[var(--g200)]'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                          title={active ? 'Click to pause offer' : 'Click to activate offer'}
                        >
                          {active ? (
                            <>
                              <PlayCircle className="w-3 h-3" /> Active
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3 h-3" /> Paused
                            </>
                          )}
                        </button>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-300/90 text-slate-950 font-black text-xs tracking-wide shadow-2xs">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {off.badgeText ||
                            (off.discountType === 'percentage'
                              ? `${off.discountValue}% OFF`
                              : `FLAT ${business.currencySymbol}${off.discountValue} OFF`)}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-[var(--t1)] leading-snug">{off.title}</h3>
                        <p className="text-xs text-[var(--t2)] mt-1 line-clamp-2">
                          {off.conditionText || off.description || 'Valid on store orders & counter visits'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--t3)]">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg)] border border-[var(--border)] font-mono font-bold text-[var(--t1)]">
                          Prefix: {off.prefixCode || off.code || 'OFFER'}-XXX
                        </span>
                        {off.expiryDate && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Ends {new Date(off.expiryDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                      <span className="text-[11px] font-semibold text-[var(--t2)]">
                        {passCountForOffer} {passCountForOffer === 1 ? 'pass' : 'passes'} claimed
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(off)}
                          className="p-2 text-[var(--t2)] hover:text-[var(--g700)] hover:bg-[var(--bg)] rounded-[var(--r8)] transition cursor-pointer"
                          title="Edit Offer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOfferToDelete(off)}
                          className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-[var(--r8)] transition cursor-pointer"
                          title="Delete Offer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center bg-[var(--card)] rounded-[var(--r16)] border border-dashed border-[var(--border)] space-y-3">
              <div className="w-12 h-12 rounded-[var(--r12)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center mx-auto">
                <Gift className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[var(--t1)] font-heading">No Offers Created Yet</h3>
              <p className="text-xs text-[var(--t2)] max-w-md mx-auto">
                Create Free Gift slabs, Flat ₹ OFF, BOGO deals, or Flash Countdown offers. Customers claim digital passes with their WhatsApp number and redeem them right at your counter.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="ds-btn-primary px-5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create Your First Offer
              </button>
            </div>
          )}
        </>
      )}

      {/* TAB 2: BILLING COUNTER REDEEM VERIFIER */}
      {activeSubTab === 'redeem' && (
        <div className="space-y-5">
          {/* Fast Billing Counter Lookup Card */}
          <div className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--r12)] bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-[var(--t1)] font-heading">
                    Billing Counter Pass Verifier
                  </h3>
                  <p className="text-xs text-[var(--t2)]">
                    Type a pass code (e.g. <span className="font-mono font-bold">409</span> or{' '}
                    <span className="font-mono font-bold">MAHA-409</span>) or customer phone to verify & redeem.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={refreshPasses}
                disabled={isPassesLoading}
                className="ds-btn-secondary px-3 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isPassesLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
                <input
                  type="text"
                  value={verifyQuery}
                  onChange={(e) => setVerifyQuery(e.target.value)}
                  placeholder="Enter pass code (e.g. MAHA-409 or 409) or phone number..."
                  className="w-full pl-10 pr-10 py-3 text-sm font-mono font-bold uppercase bg-[var(--bg)] border border-[var(--border)] rounded-[var(--r12)] text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                />
                {verifyQuery && (
                  <button
                    type="button"
                    onClick={() => setVerifyQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 bg-[var(--bg)] p-1 rounded-[var(--r12)] border border-[var(--border)] shrink-0">
                {(['ALL', 'ACTIVE', 'REDEEMED'] as const).map((statusOpt) => (
                  <button
                    key={statusOpt}
                    type="button"
                    onClick={() => setPassStatusFilter(statusOpt)}
                    className={`px-3 py-2 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer ${
                      passStatusFilter === statusOpt
                        ? 'bg-[var(--card)] text-[var(--t1)] shadow-2xs border border-[var(--border)]'
                        : 'text-[var(--t2)] hover:text-[var(--t1)]'
                    }`}
                  >
                    {statusOpt}
                  </button>
                ))}
              </div>
            </div>

            {/* Highlighted Instant Verification Card when a code matches */}
            {verifyQuery.trim() && exactVerifierMatch && (
              <div
                className={`p-5 rounded-[var(--r16)] border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  exactVerifierMatch.status === 'ACTIVE'
                    ? 'bg-[var(--g50)] border-[var(--g500)]'
                    : 'bg-slate-50 border-slate-300'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-lg bg-slate-900 text-amber-300 font-mono font-black text-sm tracking-wider">
                      {exactVerifierMatch.passCode}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider ${
                        exactVerifierMatch.status === 'ACTIVE'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-300 text-slate-800'
                      }`}
                    >
                      {exactVerifierMatch.status === 'ACTIVE' ? 'VALID • ACTIVE PASS' : 'ALREADY REDEEMED'}
                    </span>
                  </div>
                  <h4 className="text-base font-black text-[var(--t1)]">
                    {exactVerifierMatch.customerName}{' '}
                    <span className="font-mono text-xs font-bold text-[var(--t2)]">
                      (+91 {exactVerifierMatch.customerPhone})
                    </span>
                  </h4>
                  <p className="text-xs font-bold text-[var(--g700)]">
                    Offer: {exactVerifierMatch.offerTitle}{' '}
                    {exactVerifierMatch.badgeText ? `(${exactVerifierMatch.badgeText})` : ''}
                  </p>
                  {exactVerifierMatch.conditionText && (
                    <p className="text-[11px] text-[var(--t2)]">{exactVerifierMatch.conditionText}</p>
                  )}
                  {exactVerifierMatch.status === 'REDEEMED' && exactVerifierMatch.redeemedAt && (
                    <p className="text-[11px] font-semibold text-rose-600">
                      Redeemed on {new Date(exactVerifierMatch.redeemedAt).toLocaleString()} — cannot be reused.
                    </p>
                  )}
                </div>

                {exactVerifierMatch.status === 'ACTIVE' ? (
                  <button
                    type="button"
                    disabled={redeemingPassId === exactVerifierMatch.id}
                    onClick={() => handleMarkRedeemed(exactVerifierMatch)}
                    className="px-5 py-3 rounded-[var(--r12)] bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-black text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {redeemingPassId === exactVerifierMatch.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>Mark as Redeemed</span>
                  </button>
                ) : (
                  <div className="px-4 py-2.5 rounded-[var(--r12)] bg-slate-200 text-slate-700 font-bold text-xs text-center shrink-0">
                    Used / Redeemed
                  </div>
                )}
              </div>
            )}
          </div>

          {/* All Claimed Passes Table */}
          {filteredPasses.length > 0 ? (
            <div className="bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] shadow-[var(--shadow-xs)] divide-y divide-[var(--border)] overflow-hidden">
              {filteredPasses.map((pass) => (
                <div
                  key={pass.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg)] transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-amber-300 font-mono font-bold text-xs">
                        {pass.passCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                          pass.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {pass.status}
                      </span>
                      <span className="text-xs font-bold text-[var(--t1)]">{pass.offerTitle}</span>
                    </div>
                    <div className="text-xs text-[var(--t2)] flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-[var(--t1)]">{pass.customerName}</span>
                      <span>•</span>
                      <span className="font-mono">+91 {pass.customerPhone}</span>
                      <span>•</span>
                      <span className="text-[11px] text-[var(--t3)]">
                        Claimed {new Date(pass.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`https://wa.me/91${pass.customerPhone}?text=${encodeURIComponent(
                        `Hi ${pass.customerName}! Your offer pass *${pass.passCode}* (${pass.offerTitle}) from *${business.name}* is ready. Show it at our billing counter to enjoy your offer!`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-[var(--r8)] border border-emerald-200 text-emerald-700 hover:bg-emerald-50 transition"
                      title="Message on WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>

                    {pass.status === 'ACTIVE' ? (
                      <button
                        type="button"
                        disabled={redeemingPassId === pass.id}
                        onClick={() => handleMarkRedeemed(pass)}
                        className="px-3.5 py-2 rounded-[var(--r8)] bg-[var(--g600)] hover:bg-[var(--g700)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {redeemingPassId === pass.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Redeem</span>
                      </button>
                    ) : (
                      <span className="px-3 py-1.5 rounded-[var(--r8)] bg-slate-100 text-slate-500 text-[11px] font-bold">
                        Redeemed {pass.redeemedAt ? new Date(pass.redeemedAt).toLocaleDateString() : ''}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setPassToDelete(pass)}
                      className="p-2 rounded-[var(--r8)] text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                      title="Delete Pass Record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center bg-[var(--card)] rounded-[var(--r16)] border border-dashed border-[var(--border)] space-y-2">
              <Ticket className="w-8 h-8 text-[var(--t3)] mx-auto" />
              <p className="text-sm font-bold text-[var(--t1)]">
                {verifyQuery ? `No passes matching "${verifyQuery}"` : 'No customer passes claimed yet'}
              </p>
              <p className="text-xs text-[var(--t2)]">
                When customers click "Claim Pass" on your storefront offers, their pass code appears here instantly.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CONTEXTUAL MINI-CRM */}
      {activeSubTab === 'leads' && (
        <ModuleActivityLeadsPanel
          business={business}
          moduleType="offers"
          issuedPasses={issuedPasses}
          onRefresh={refreshPasses}
          onOpenMasterCrm={onOpenCrm}
        />
      )}

      {/* CREATE / EDIT OFFER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg bg-[var(--card)] rounded-[var(--r16)] shadow-2xl border border-[var(--border)] p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="text-base font-black text-[var(--t1)] font-heading">
                {editingOffer ? 'Edit Offer' : 'Create New Counter / Storefront Offer'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-[var(--t3)] hover:text-[var(--t1)] rounded-[var(--r8)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 pt-4 text-xs">
              {error && (
                <div className="p-3 rounded-[var(--r8)] bg-rose-50 border border-rose-200 font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                  Offer Type *
                </label>
                <select
                  value={offerType}
                  onChange={(e) => handleOfferTypeChange(e.target.value as OfferType)}
                  className="w-full px-3 py-2.5 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                >
                  {(Object.keys(OFFER_TYPE_META) as OfferType[]).map((key) => (
                    <option key={key} value={key}>
                      {OFFER_TYPE_META[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                  Offer Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Free 1Kg Sugar on Grocery Bill"
                  className="w-full px-3 py-2.5 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                    Highlight Badge Text *
                  </label>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="FREE 1KG SUGAR / FLAT ₹250 OFF"
                    className="w-full px-3 py-2.5 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                    Pass Prefix Code *
                  </label>
                  <input
                    type="text"
                    value={prefixCode}
                    onChange={(e) => setPrefixCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                    placeholder="MAHA"
                    className="w-full px-3 py-2.5 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                    required
                  />
                  <p className="text-[10px] text-[var(--t3)] mt-1">
                    Generates passes like <span className="font-mono font-bold">{prefixCode || 'MAHA'}-409</span>
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                  Condition / Eligibility Text
                </label>
                <input
                  type="text"
                  value={conditionText}
                  onChange={(e) => setConditionText(e.target.value)}
                  placeholder="e.g. Valid on bill above ₹1,500 • Show pass at counter"
                  className="w-full px-3 py-2.5 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                    Discount Value ({discountType === 'percentage' ? '%' : business.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                    Min Order ({business.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minOrderValue ?? ''}
                    onChange={(e) =>
                      setMinOrderValue(e.target.value ? Number(e.target.value) : undefined)
                    }
                    placeholder="1500"
                    className="w-full px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--t1)] uppercase tracking-wider mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={expiryDate ? expiryDate.slice(0, 10) : ''}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--r8)] bg-[var(--bg)] text-[var(--t1)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-[var(--r12)] bg-[var(--bg)] border border-[var(--border)]">
                <div>
                  <div className="font-bold text-[var(--t1)]">Active on Public Storefront</div>
                  <div className="text-[11px] text-[var(--t2)]">
                    Toggle off to pause this offer without deleting it.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive((v) => !v)}
                  className={`w-11 h-6 rounded-full transition p-0.5 cursor-pointer ${
                    isActive ? 'bg-[var(--g600)]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      isActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-bold text-[var(--t2)] hover:bg-[var(--bg)] rounded-[var(--r8)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="ds-btn-primary px-6 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingOffer ? 'Save Changes' : 'Publish Offer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE A4 COUNTER QR POSTER MODAL */}
      {isPosterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:static print:bg-white print:p-0">
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-0 print:max-w-none print:rounded-none">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 print:hidden">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[var(--g600)]" />
                <h3 className="text-sm font-black text-slate-900">A4 Counter QR Poster Preview</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPoster}
                  className="px-4 py-2 rounded-xl bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print A4 Poster</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPosterOpen(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Print-Ready A4 Standee Body */}
            <div className="p-8 sm:p-10 text-center bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-950 text-white space-y-6 print:min-h-[270mm] print:flex print:flex-col print:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-widest">
                  <Gift className="w-4 h-4" /> Exclusive Store Offers
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight font-heading">
                  {business.name}
                </h2>
                <p className="text-sm text-emerald-100/90 max-w-md mx-auto">
                  Scan this QR code to unlock instant discount passes, free gifts, and VIP WhatsApp deals!
                </p>
              </div>

              <div className="bg-white p-6 rounded-3xl inline-flex flex-col items-center gap-3 shadow-2xl mx-auto">
                {posterQrDataUrl ? (
                  <img
                    src={posterQrDataUrl}
                    alt={`${business.name} Counter QR`}
                    className="w-56 h-56 sm:w-64 sm:h-64 object-contain"
                  />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-slate-400 text-xs">
                    Generating QR...
                  </div>
                )}
                <div className="text-xs font-mono font-black text-[#14532D] bg-[#F6FAF7] px-3 py-1.5 rounded-lg break-all border border-[#14532D]/15">
                  {canonicalOffersUrl.replace(/^https?:\/\//, '')}
                </div>
              </div>

              {offers.filter((o) => o.isActive !== false).length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto text-left">
                  {offers
                    .filter((o) => o.isActive !== false)
                    .slice(0, 4)
                    .map((o) => (
                      <div
                        key={o.id}
                        className="p-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs"
                      >
                        <div className="text-[11px] font-black text-amber-300 uppercase">
                          {o.badgeText || `${o.discountValue}% OFF`}
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1 mt-0.5">{o.title}</div>
                      </div>
                    ))}
                </div>
              )}

              <div className="pt-3 border-t border-white/15 text-xs text-emerald-200 font-semibold space-y-1">
                <div>1. Scan QR • 2. Claim Your Pass • 3. Show Pass Code at Billing Counter</div>
                <div className="text-[11px] text-emerald-300/80">Powered by PageBee.in</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Offer Confirm */}
      <ConfirmActionModal
        isOpen={!!offerToDelete}
        title={`Delete Offer "${offerToDelete?.title}"?`}
        message="This promotion will immediately disappear from your public storefront."
        confirmText="Delete Offer"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setOfferToDelete(null)}
      />

      {/* Standalone Offers QR & A4 Standee Modal */}
      <ModuleQrModal
        isOpen={isModuleQrOpen}
        onClose={() => setIsModuleQrOpen(false)}
        title="Exclusive Offers & Gift Passes"
        subtitle={`Scan to claim instant single-use discount passes at ${business.name}.`}
        badge="Standalone Offers Module"
        url={standaloneOffersUrl}
        businessName={business.name}
        logoUrl={business.logo || business.profileImage}
        accentColor="emerald"
      />

      {/* Delete Pass Confirm */}
      <ConfirmActionModal
        isOpen={!!passToDelete}
        title={`Remove Pass "${passToDelete?.passCode}"?`}
        message="This permanently removes the issued pass record from your counter log."
        confirmText="Remove Pass"
        isDestructive={true}
        isLoading={isDeletingPass}
        onConfirm={handleDeletePassConfirm}
        onCancel={() => setPassToDelete(null)}
      />
    </div>
  );
};
