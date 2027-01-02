import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Crown,
  Gift,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { VipOfferClubCard } from './VipOfferClubCard';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface StandaloneVipClubViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandaloneVipClubView: React.FC<StandaloneVipClubViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  const themeTokens = resolveModuleThemeTokens(business);
  useGrowthModuleAnalytics(business.id, 'vip_club', { disableAutoView: isOwner });

  useEffect(() => {
    document.title = `VIP Offer Club — ${business.name}`;
  }, [business.name]);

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
              • Standalone VIP Offer Club (/{business.slug}/vip)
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
              <Crown className="w-3 h-3 shrink-0" />
              <span className="truncate">VIP Member Access</span>
            </span>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — VIP Offer Club`}
              shareText={`Join the VIP Offer Club at ${business.name}`}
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
              {(business.city || business.address) && (
                <p className="text-xs flex items-center gap-1 truncate" style={{ color: themeTokens.mutedTextColor }}>
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: themeTokens.primaryColor }} />
                  <span className="truncate">{business.city || business.address}</span>
                </p>
              )}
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

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <VipOfferClubCard business={business} variant="storefront" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[#0F172A]">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6FAF7] flex items-center justify-center" style={{ color: themeTokens.primaryColor }}>
              <Gift className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-extrabold text-[#0F172A]">Secret Drops</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              First access to festival vouchers and counter gift passes.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6FAF7] flex items-center justify-center" style={{ color: themeTokens.primaryColor }}>
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-extrabold text-[#0F172A]">Member-Only Perks</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Priority invitations and special discounts shared on WhatsApp.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6FAF7] flex items-center justify-center" style={{ color: themeTokens.primaryColor }}>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-extrabold text-[#0F172A]">Zero Spam</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              100% free to join. Direct updates only from {business.name}.
            </p>
          </div>
        </div>
      </main>

      <footer className="py-5 text-center text-xs" style={{ color: themeTokens.mutedTextColor }}>
        Powered by <span className="font-bold" style={{ color: themeTokens.primaryColor }}>PageBee.in</span>
      </footer>
    </div>
  );
};
