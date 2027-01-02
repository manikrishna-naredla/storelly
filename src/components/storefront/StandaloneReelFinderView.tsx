import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Hash,
  Loader2,
  Phone,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import {
  AffiliateProductItem,
  BioLink,
  BusinessProfile,
  CatalogItem,
} from '../../types';
import {
  getAffiliateProducts,
  getBioLinks,
  getCatalogItems,
} from '../../services/firebaseService';
import {
  isValid10DigitPhone,
  joinVipClubLead,
  normalizeReelCode,
} from '../../services/growthModulesService';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import { ReelCodeSearchBar } from './ReelCodeSearchBar';
import { SafeImage } from '../common/SafeImage';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface StandaloneReelFinderViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandaloneReelFinderView: React.FC<StandaloneReelFinderViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [bioLinks, setBioLinks] = useState<BioLink[]>([]);
  const [affiliateProducts, setAffiliateProducts] = useState<AffiliateProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const themeTokens = resolveModuleThemeTokens(business);

  // Optional Reel Drop Alert signup -> feeds unified CRM with source: 'reel_finder'
  const [alertName, setAlertName] = useState('');
  const [alertPhone, setAlertPhone] = useState('');
  const [alertReelCode, setAlertReelCode] = useState('');
  const [isJoiningAlert, setIsJoiningAlert] = useState(false);
  const [alertStatus, setAlertStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [alertError, setAlertError] = useState<string | null>(null);

  const { trackAction } = useGrowthModuleAnalytics(business.id, 'reel_finder', {
    disableAutoView: isOwner,
  });

  useEffect(() => {
    document.title = `Reel Code Finder — ${business.name}`;
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const [items, links, affs] = await Promise.all([
          getCatalogItems(business.id).catch(() => []),
          getBioLinks(business.id).catch(() => []),
          getAffiliateProducts(business.id).catch(() => []),
        ]);
        if (!active) return;
        setCatalogItems((items || []).filter((i) => i.isActive !== false));
        setBioLinks((links || []).filter((l) => l.enabled !== false));
        setAffiliateProducts((affs || []).filter((a) => a.status !== 'archived'));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [business.id, business.name]);

  const featuredCodedItems = useMemo(() => {
    const out: Array<{
      id: string;
      code: string;
      title: string;
      subtitle?: string;
      image?: string;
      href: string;
      external?: boolean;
    }> = [];

    catalogItems.forEach((item) => {
      const code = normalizeReelCode(item.reelCode);
      if (code) {
        out.push({
          id: `cat_${item.id}`,
          code,
          title: item.name,
          subtitle: item.isFree
            ? 'FREE'
            : `${business.currencySymbol || '₹'}${item.salePrice ?? item.price}`,
          image: item.images?.[0],
          href: `/store/${business.slug}?item=${encodeURIComponent(item.id)}`,
        });
      }
    });

    bioLinks.forEach((link) => {
      const code = normalizeReelCode(link.reelCode);
      if (code) {
        out.push({
          id: `bio_${link.id}`,
          code,
          title: link.title,
          subtitle: link.subtitle || 'Link',
          href: /^https?:\/\//i.test(link.url) ? link.url : `https://${link.url}`,
          external: true,
        });
      }
    });

    affiliateProducts.forEach((aff) => {
      const code = normalizeReelCode(aff.reelCode);
      if (code) {
        out.push({
          id: `aff_${aff.id}`,
          code,
          title: aff.title,
          subtitle: aff.priceDisplay || aff.platform || 'Recommendation',
          image: aff.imageUrl,
          href: /^https?:\/\//i.test(aff.affiliateUrl)
            ? aff.affiliateUrl
            : `https://${aff.affiliateUrl}`,
          external: true,
        });
      }
    });

    return out;
  }, [catalogItems, bioLinks, affiliateProducts, business.currencySymbol, business.slug]);

  const handleJoinReelAlerts = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    if (!alertName.trim()) {
      setAlertError('Please enter your name.');
      return;
    }
    if (!isValid10DigitPhone(alertPhone)) {
      setAlertError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }
    try {
      setIsJoiningAlert(true);
      const code = normalizeReelCode(alertReelCode);
      await joinVipClubLead({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        name: alertName.trim(),
        phone: alertPhone.trim(),
        source: code ? `Reel #${code}` : 'Reel Finder',
        sourceKey: 'reel_finder',
        tags: code ? ['Reel Finder', `Reel #${code}`] : ['Reel Finder'],
        lastReelCode: code || undefined,
      });
      trackAction('reel_alert_signup', { reelCode: code || undefined });
      setAlertStatus('saved');
      setAlertName('');
      setAlertPhone('');
      setAlertReelCode('');
    } catch (err: any) {
      setAlertStatus('error');
      setAlertError(err?.message || 'Could not save your request.');
    } finally {
      setIsJoiningAlert(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: themeTokens.backgroundColor,
        backgroundImage: themeTokens.backgroundGradient,
        color: themeTokens.textColor,
        fontFamily: themeTokens.fontCss,
      }}
    >
      {isOwner && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: themeTokens.primaryColor }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview</span>
            <span className="text-white/80 hidden sm:inline">
              • Standalone Reel Code Finder (/{business.slug}/reels)
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
        </div>
      )}

      {/* Brand Header */}
      <header
        className="border-b overflow-hidden"
        style={{
          backgroundColor: themeTokens.surfaceColor,
          borderColor: themeTokens.borderColor,
        }}
      >
        <PublicModuleHeroBanner
          business={business}
          primaryColor={themeTokens.primaryColor}
          heightClass="h-32 sm:h-44"
        />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-3.5 pb-5 space-y-3">
          <div
            className="flex items-center justify-between gap-2 pb-3 border-b"
            style={{ borderColor: themeTokens.borderColor }}
          >
            <span
              className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider truncate"
              style={{ color: themeTokens.primaryColor }}
            >
              <Hash className="w-3 h-3 shrink-0" />
              <span className="truncate">Reel Code Instant Finder</span>
            </span>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — Reel Code Finder`}
              shareText={`Find featured products from ${business.name} reels instantly`}
              primaryColor={themeTokens.primaryColor}
              borderColor={themeTokens.borderColor}
              bgColor={themeTokens.isDark ? 'rgba(255,255,255,0.08)' : themeTokens.backgroundColor}
              textColor={themeTokens.textColor}
              isDark={themeTokens.isDark}
            />
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {business.logo || business.profileImage ? (
              <img
                src={business.logo || business.profileImage}
                alt={business.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0 bg-white"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-2xl text-white font-extrabold text-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: themeTokens.primaryColor }}
              >
                {business.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold truncate" style={{ color: themeTokens.textColor }}>
                {business.name}
              </h1>
            </div>
          </div>

          <PublicSocialContactBar
            business={business}
            isDark={themeTokens.isDark}
            primaryColor={themeTokens.primaryColor}
            align="start"
            compact
          />
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#14532D] animate-spin mx-auto" />
            <p className="text-xs font-semibold text-slate-500">Loading reel links...</p>
          </div>
        ) : (
          <>
            {/* Interactive Reel Code Search Bar */}
            <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-xs">
              <ReelCodeSearchBar
                business={business}
                catalogItems={catalogItems}
                bioLinks={bioLinks}
                affiliateProducts={affiliateProducts}
                onSelectCatalogItem={(item) => {
                  trackAction('reel_code_jump', {
                    kind: 'product',
                    reelCode: normalizeReelCode(item.reelCode) || undefined,
                    itemId: item.id,
                  });
                  window.location.href = `/store/${business.slug}?item=${encodeURIComponent(item.id)}`;
                }}
                onSelectBioLink={(link) => {
                  trackAction('reel_code_jump', {
                    kind: 'biolink',
                    reelCode: normalizeReelCode(link.reelCode) || undefined,
                    linkId: link.id,
                  });
                  const target = /^https?:\/\//i.test(link.url)
                    ? link.url
                    : `https://${link.url}`;
                  window.location.href = target;
                }}
              />
            </div>

            {/* Quick-Tap Reel Codes Directory */}
            {featuredCodedItems.length > 0 && (
              <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">
                    Popular Reel Codes ({featuredCodedItems.length})
                  </h2>
                  <span className="text-[11px] font-bold text-[#166534]">Tap to open</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {featuredCodedItems.map((entry) => (
                    <a
                      key={entry.id}
                      href={entry.href}
                      target={entry.external ? '_blank' : undefined}
                      rel={entry.external ? 'noopener noreferrer' : undefined}
                      onClick={() =>
                        trackAction('reel_code_directory_click', { reelCode: entry.code })
                      }
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#F6FAF7] border border-emerald-900/10 hover:border-[#14532D] transition"
                    >
                      {entry.image ? (
                        <SafeImage
                          src={entry.image}
                          alt={entry.title}
                          fallbackType="product"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 bg-white border border-slate-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-white border border-emerald-200 text-[#14532D] flex items-center justify-center shrink-0">
                          <ShoppingBag className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#14532D] text-white text-[10px] font-black font-mono">
                          #{entry.code}
                        </span>
                        <p className="text-xs font-bold text-[#0F172A] truncate mt-1">
                          {entry.title}
                        </p>
                        {entry.subtitle && (
                          <p className="text-[11px] text-slate-500 truncate">{entry.subtitle}</p>
                        )}
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#166534] shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* Request a Reel Link / Drop Alert (Feeds Unified CRM as `reel_finder`) */}
            <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-emerald-200 text-[#14532D] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F172A]">
                    Can&rsquo;t find a Reel Code? Get the link on WhatsApp
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Drop your WhatsApp number and reel code — {business.name} will send you the direct link.
                  </p>
                </div>
              </div>

              {alertStatus === 'saved' ? (
                <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-emerald-200 flex items-center gap-2.5 text-xs font-bold text-[#14532D]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Request saved! Watch your WhatsApp for the link from {business.name}.</span>
                </div>
              ) : (
                <form onSubmit={handleJoinReelAlerts} className="space-y-2.5">
                  {alertError && (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                      {alertError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={alertName}
                        onChange={(e) => setAlertName(e.target.value)}
                        placeholder="Your Name *"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                        required
                      />
                    </div>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={alertPhone}
                        onChange={(e) =>
                          setAlertPhone(sanitizePhoneNumberInput(e.target.value).slice(0, 10))
                        }
                        placeholder="10-Digit WhatsApp *"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                        required
                      />
                    </div>
                    <div className="relative">
                      <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={alertReelCode}
                        onChange={(e) => setAlertReelCode(e.target.value)}
                        placeholder="Reel # (Optional)"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isJoiningAlert}
                    className="w-full py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    {isJoiningAlert ? 'Sending...' : 'Send Me the Link on WhatsApp'}
                  </button>
                </form>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="py-5 text-center text-xs" style={{ color: themeTokens.mutedTextColor }}>
        Powered by <span className="font-bold" style={{ color: themeTokens.primaryColor }}>PageBee.in</span>
      </footer>
    </div>
  );
};
