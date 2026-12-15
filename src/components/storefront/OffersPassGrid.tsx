import React, { useState, useEffect, useMemo } from 'react';
import {
  Gift,
  Tag,
  Ticket,
  Sparkles,
  Clock,
  CheckCircle2,
  X,
  Loader2,
  User,
  Phone,
  Copy,
  Check,
  Percent,
} from 'lucide-react';
import { BusinessProfile, IssuedOfferPass, Offer, OfferType } from '../../types';
import {
  claimOfferPass,
  getSavedLocalPasses,
  isValid10DigitPhone,
} from '../../services/growthModulesService';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';

interface OffersPassGridProps {
  business: BusinessProfile;
  offers: Offer[];
}

type FilterCategory = 'all' | 'free_gifts' | 'discounts' | 'bogo';

function getOfferFilterGroup(offer: Offer): FilterCategory {
  const t: OfferType = offer.offerType || (offer.discountType === 'percentage' ? 'percentage' : 'flat');
  if (t === 'free_gift') return 'free_gifts';
  if (t === 'bogo') return 'bogo';
  return 'discounts';
}

function formatCountdown(expiryDate?: string, nowMs?: number): string | null {
  if (!expiryDate) return null;
  const target = new Date(expiryDate.includes('T') ? expiryDate : `${expiryDate}T23:59:59`).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - (nowMs || Date.now());
  if (diff <= 0) return 'Ending soon';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  if (days > 0) return `${days}d ${hrs}h ${mins}m left`;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} left`;
}

export const OffersPassGrid: React.FC<OffersPassGridProps> = ({ business, offers }) => {
  const activeOffers = useMemo(() => offers.filter((o) => o.isActive !== false), [offers]);
  const [filter, setFilter] = useState<FilterCategory>('all');
  const [nowMs, setNowMs] = useState(Date.now());

  // Claim Pass Modal State
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  // Digital Pass Viewer State (newly claimed or revisited from localStorage)
  const [activePassCard, setActivePassCard] = useState<IssuedOfferPass | null>(null);
  const [savedPasses, setSavedPasses] = useState<IssuedOfferPass[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setSavedPasses(getSavedLocalPasses(business.id));
  }, [business.id]);

  // Live countdown ticker only if any offer has flash_timer + expiryDate
  const hasFlashTimer = useMemo(
    () => activeOffers.some((o) => o.offerType === 'flash_timer' && o.expiryDate),
    [activeOffers]
  );

  useEffect(() => {
    if (!hasFlashTimer) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasFlashTimer]);

  const filteredOffers = useMemo(() => {
    if (filter === 'all') return activeOffers;
    return activeOffers.filter((o) => getOfferFilterGroup(o) === filter);
  }, [activeOffers, filter]);

  if (activeOffers.length === 0) return null;

  const handleOpenClaim = (offer: Offer) => {
    setSelectedOffer(offer);
    setClaimError(null);
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    setClaimError(null);

    if (!customerName.trim()) {
      setClaimError('Please enter your name.');
      return;
    }
    if (!isValid10DigitPhone(customerPhone)) {
      setClaimError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    try {
      setIsClaiming(true);
      const issued = await claimOfferPass({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        offer: selectedOffer,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
      });
      setSavedPasses(getSavedLocalPasses(business.id));
      setSelectedOffer(null);
      setActivePassCard(issued);
    } catch (err: any) {
      setClaimError(err?.message || 'Could not claim pass. Please try again.');
    } finally {
      setIsClaiming(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const filterTabs: { id: FilterCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'free_gifts', label: 'Free Gifts' },
    { id: 'discounts', label: 'Discounts' },
    { id: 'bogo', label: 'BOGO' },
  ];

  return (
    <section id="offers-section" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g700)] flex items-center justify-center">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-[var(--t1)] font-heading tracking-tight">
              Exclusive Counter &amp; Store Offers
            </h2>
            <p className="text-[11px] text-[var(--t2)]">
              Claim your digital gift pass &amp; show it at the billing counter
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1 bg-[var(--card)] p-1 rounded-xl border border-[var(--border)] shadow-2xs">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[var(--g600)] text-white shadow-2xs'
                    : 'text-[var(--t2)] hover:text-[var(--t1)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {savedPasses.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSavedDrawer(true)}
              className="px-3 py-2 rounded-xl bg-amber-300/90 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>My Passes ({savedPasses.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* 2-Column Responsive Offers Grid */}
      {filteredOffers.length === 0 ? (
        <div className="p-6 text-center bg-[var(--card)] rounded-[var(--r16)] border border-dashed border-[var(--border)] text-xs text-[var(--t2)]">
          No active offers in this category right now. Try switching to "All".
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          {filteredOffers.map((offer) => {
            const isFlash = offer.offerType === 'flash_timer';
            const countdown = isFlash ? formatCountdown(offer.expiryDate, nowMs) : null;
            const badgeLabel =
              offer.badgeText ||
              (offer.discountType === 'percentage'
                ? `${offer.discountValue}% OFF`
                : `FLAT ${business.currencySymbol}${offer.discountValue} OFF`);
            const alreadyClaimed = savedPasses.find((p) => p.offerId === offer.id);

            return (
              <div
                key={offer.id}
                className="p-4 sm:p-5 rounded-[var(--r20)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] hover:border-[var(--g500)] transition flex flex-col justify-between gap-4 relative overflow-hidden"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-300 text-slate-950 text-[11px] font-black uppercase tracking-wide">
                      <Sparkles className="w-3 h-3" />
                      {badgeLabel}
                    </span>

                    {countdown ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-mono font-bold">
                        <Clock className="w-3 h-3" />
                        {countdown}
                      </span>
                    ) : offer.expiryDate ? (
                      <span className="text-[10px] font-semibold text-[var(--t3)]">
                        Till {new Date(offer.expiryDate).toLocaleDateString()}
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h3 className="text-sm sm:text-base font-black text-[var(--t1)] leading-snug font-heading">
                      {offer.title}
                    </h3>
                    {(offer.conditionText || offer.description) && (
                      <p className="text-xs text-[var(--t2)] mt-1 line-clamp-2">
                        {offer.conditionText || offer.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                  <div className="text-[10px] font-semibold text-[var(--t3)]">
                    {offer.minOrderValue
                      ? `Min bill ${business.currencySymbol}${offer.minOrderValue}`
                      : 'Instant digital counter pass'}
                  </div>

                  {alreadyClaimed ? (
                    <button
                      type="button"
                      onClick={() => setActivePassCard(alreadyClaimed)}
                      className="px-3.5 py-2 rounded-xl bg-[var(--g100)] text-[var(--g700)] border border-[var(--g200)] font-black text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[var(--g200)] transition shrink-0"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>View Pass</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenClaim(offer)}
                      className="px-4 py-2 rounded-xl bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-black text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition active:scale-95 shrink-0"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Claim Pass</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CLAIM PASS MODAL */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-[var(--card)] rounded-3xl shadow-2xl border border-[var(--border)] p-6 space-y-4">
            <button
              type="button"
              onClick={() => setSelectedOffer(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--t3)] hover:text-[var(--t1)] hover:bg-[var(--bg)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1.5 pr-8">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-300 text-slate-950 text-[10px] font-black uppercase">
                <Gift className="w-3 h-3" /> {selectedOffer.badgeText || 'Special Offer'}
              </span>
              <h3 className="text-lg font-black text-[var(--t1)] font-heading">
                Claim Your Digital Gift Pass
              </h3>
              <p className="text-xs text-[var(--t2)]">
                Enter your name &amp; WhatsApp number to generate your unique pass code for{' '}
                <span className="font-bold text-[var(--t1)]">{selectedOffer.title}</span>.
              </p>
            </div>

            {claimError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {claimError}
              </div>
            )}

            <form onSubmit={handleClaimSubmit} className="space-y-3.5">
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Full Name *"
                  className="w-full pl-10 pr-3 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                  required
                />
              </div>

              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(sanitizePhoneNumberInput(e.target.value).slice(0, 10))}
                  placeholder="10-Digit WhatsApp Number *"
                  className="w-full pl-10 pr-3 py-2.5 text-xs font-mono bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isClaiming}
                className="w-full py-3 rounded-xl bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-black text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isClaiming ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Pass...</span>
                  </>
                ) : (
                  <>
                    <Ticket className="w-4 h-4" />
                    <span>Unlock My Pass Now</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DIGITAL PASS DISPLAY MODAL */}
      {activePassCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-950 text-white p-6 text-center space-y-3 relative">
              <button
                type="button"
                onClick={() => setActivePassCard(null)}
                className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" /> Official Digital Pass
              </div>

              <h3 className="text-lg font-black font-heading">{business.name}</h3>
              <p className="text-xs font-bold text-emerald-200">{activePassCard.offerTitle}</p>

              <div className="py-4 px-5 rounded-2xl bg-white/10 border border-dashed border-amber-300/70 space-y-1.5">
                <span className="text-[10px] uppercase tracking-widest text-emerald-200 font-bold block">
                  Show This Code at Billing Counter
                </span>
                <div className="text-3xl font-mono font-black text-amber-300 tracking-wider">
                  {activePassCard.passCode}
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4 bg-white">
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Issued To</span>
                  <span className="font-bold text-slate-900">{activePassCard.customerName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">WhatsApp</span>
                  <span className="font-mono font-bold text-slate-900">+91 {activePassCard.customerPhone}</span>
                </div>
                {activePassCard.conditionText && (
                  <div className="col-span-2 pt-2 border-t border-slate-200/70">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Conditions</span>
                    <span className="text-slate-700 font-medium">{activePassCard.conditionText}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCode(activePassCard.passCode)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedCode ? 'Copied Code!' : 'Copy Pass Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePassCard(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
              <p className="text-[10px] text-center text-slate-400">
                Saved automatically in your browser under "My Passes".
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SAVED PASSES DRAWER MODAL */}
      {showSavedDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[var(--card)] rounded-3xl border border-[var(--border)] shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="text-sm font-black text-[var(--t1)] font-heading flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[var(--g600)]" />
                My Saved Offer Passes
              </h3>
              <button
                type="button"
                onClick={() => setShowSavedDrawer(false)}
                className="p-1.5 rounded-lg text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {savedPasses.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setShowSavedDrawer(false);
                    setActivePassCard(p);
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--g500)] transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="font-mono font-black text-xs text-[var(--g700)]">{p.passCode}</div>
                    <div className="text-xs font-bold text-[var(--t1)]">{p.offerTitle}</div>
                    <div className="text-[10px] text-[var(--t3)]">
                      {p.customerName} • Claimed {new Date(p.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-300 text-slate-950 text-[10px] font-black shrink-0">
                    Open Pass
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
