import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Gift,
  Loader2,
  MapPin,
  Store,
  Tag,
} from 'lucide-react';
import { BusinessProfile, Offer } from '../../types';
import { getOffers } from '../../services/firebaseService';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import { OffersPassGrid } from './OffersPassGrid';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';
import { BrandSocialIcon } from '../common/BrandSocialIcons';

interface StandaloneOffersViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandaloneOffersView: React.FC<StandaloneOffersViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const themeTokens = resolveModuleThemeTokens(business);

  useGrowthModuleAnalytics(business.id, 'offers', { disableAutoView: isOwner });

  useEffect(() => {
    document.title = `Offers & Gift Passes — ${business.name}`;
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const list = await getOffers(business.id);
        if (active) {
          setOffers((list || []).filter((o) => o.isActive !== false));
        }
      } catch (err) {
        console.error('Error loading standalone offers:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [business.id, business.name]);

  const waLink = buildWhatsAppLink(
    business.whatsapp || business.phone || '',
    `Hi ${business.name}, I saw your exclusive offers page!`
  );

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
              • Standalone Offers &amp; Gift Passes (/{business.slug}/offers)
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

      {/* Standalone Brand Header */}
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
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-3.5 pb-5 space-y-3">
          <div
            className="flex items-center justify-between gap-2 pb-3 border-b"
            style={{ borderColor: themeTokens.borderColor }}
          >
            <span
              className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider truncate"
              style={{ color: themeTokens.primaryColor }}
            >
              <Tag className="w-3 h-3 shrink-0" />
              <span className="truncate">Exclusive Counter Offers</span>
            </span>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — Exclusive Counter Offers`}
              shareText={`Claim exclusive offers & gift passes from ${business.name}`}
              primaryColor={themeTokens.primaryColor}
              borderColor={themeTokens.borderColor}
              bgColor={themeTokens.isDark ? 'rgba(255,255,255,0.08)' : themeTokens.backgroundColor}
              textColor={themeTokens.textColor}
              isDark={themeTokens.isDark}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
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
                {(business.city || business.address) && (
                  <p className="text-xs flex items-center gap-1 truncate" style={{ color: themeTokens.mutedTextColor }}>
                    <MapPin className="w-3 h-3 shrink-0" style={{ color: themeTokens.primaryColor }} />
                    <span className="truncate">{business.city || business.address}</span>
                  </p>
                )}
              </div>
            </div>

            {waLink !== '#' && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition hover:opacity-90"
                style={{ backgroundColor: themeTokens.primaryColor }}
              >
                <BrandSocialIcon platform="whatsapp" size={14} onDark />
                <span>WhatsApp</span>
              </a>
            )}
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

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin mx-auto" style={{ color: themeTokens.primaryColor }} />
            <p className="text-xs font-semibold text-slate-500">Loading active offers...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4 shadow-xs">
            <div
              className="w-14 h-14 rounded-2xl bg-[#F6FAF7] flex items-center justify-center mx-auto"
              style={{ color: themeTokens.primaryColor }}
            >
              <Gift className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-[#0F172A]">No Active Offers Right Now</h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto">
                {business.name} doesn&rsquo;t have any active counter gift passes right now. Check back soon or explore our store.
              </p>
            </div>
            <a
              href={`/store/${business.slug}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold transition hover:opacity-90"
              style={{ backgroundColor: themeTokens.primaryColor }}
            >
              <Store className="w-4 h-4" />
              Browse {business.name}
            </a>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-xs text-[#0F172A]">
            <OffersPassGrid business={business} offers={offers} />
          </div>
        )}
      </main>

      <footer className="py-5 text-center text-xs" style={{ color: themeTokens.mutedTextColor }}>
        Powered by <span className="font-bold" style={{ color: themeTokens.primaryColor }}>PageBee.in</span>
      </footer>
    </div>
  );
};
