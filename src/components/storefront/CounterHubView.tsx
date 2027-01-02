import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Mic,
  QrCode,
  Star,
  Users,
} from 'lucide-react';
import { BusinessProfile, Offer } from '../../types';
import { getOffers } from '../../services/firebaseService';
import {
  buildWhatsAppLink,
  CounterHubSettings,
  getCounterHubSettings,
  getStampCardSettings,
  StampCardSettings,
  validateHttpUrl,
} from '../../services/counterModulesService';
import { OffersPassGrid } from './OffersPassGrid';
import { ReviewSubmitModal } from './ReviewSubmitModal';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { PublicModuleUnavailableView } from '../common/PublicModuleUnavailableView';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { BrandSocialIcon } from '../common/BrandSocialIcons';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface CounterHubViewProps {
  business: BusinessProfile;
  isExplicitPreview?: boolean;
  onBackToDashboard?: () => void;
}

export const CounterHubView: React.FC<CounterHubViewProps> = ({
  business,
  isExplicitPreview = false,
  onBackToDashboard,
}) => {
  const [hub, setHub] = useState<CounterHubSettings | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [stampCard, setStampCard] = useState<StampCardSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewSubmittedNotice, setReviewSubmittedNotice] = useState(false);
  const themeTokens = resolveModuleThemeTokens(business);
  const { trackAction } = useGrowthModuleAnalytics(business.id, 'counter_hub', {
    disableAutoView: isExplicitPreview,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const [{ settings: hubSettings, exists: hubExists }, loadedOffers, { settings: stampSettings, exists: stampExists }] =
          await Promise.all([
            getCounterHubSettings(business.id, business),
            getOffers(business.id).catch(() => []),
            getStampCardSettings(business.id).catch(() => ({
              settings: null as any,
              exists: false,
            })),
          ]);
        if (!active) return;
        const effectiveHub =
          business.modules?.counter_hub === false
            ? { ...hubSettings, isEnabled: false }
            : business.modules?.counter_hub === true || !hubExists
              ? { ...hubSettings, isEnabled: true }
              : hubSettings;
        const effectiveStamp =
          stampSettings && business.modules?.stamp_card === false
            ? { ...stampSettings, isEnabled: false }
            : stampSettings && (business.modules?.stamp_card === true || !stampExists)
              ? { ...stampSettings, isEnabled: true }
              : stampSettings;
        setHub(effectiveHub);
        setOffers(loadedOffers.filter((o) => o.isActive !== false));
        setStampCard(effectiveStamp || null);
      } catch (err) {
        console.error('Error loading Counter Hub:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [business.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6FAF7] flex items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-[#14532D] animate-spin" />
      </div>
    );
  }

  if (!hub || (!hub.isEnabled && !isExplicitPreview)) {
    return (
      <PublicModuleUnavailableView
        business={business}
        moduleType="hub"
        title="Smart Counter Hub Paused"
        message={`The 1-Scan Smart Counter Hub for ${business.name} is currently paused.`}
        isExplicitPreview={isExplicitPreview}
        onBackToDashboard={onBackToDashboard}
      />
    );
  }

  const safeWhatsappGroupUrl =
    hub.whatsappGroup.enabled && validateHttpUrl(hub.whatsappGroup.url).valid
      ? validateHttpUrl(hub.whatsappGroup.url).normalized
      : null;

  const safeInstagramUrl =
    hub.instagram.enabled && validateHttpUrl(hub.instagram.url).valid
      ? validateHttpUrl(hub.instagram.url).normalized
      : null;

  const savedBusinessGoogleUrl = String(
    business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || ''
  ).trim();
  const safeGoogleReviewUrl =
    hub.googleReview.enabled && validateHttpUrl(hub.googleReview.url || savedBusinessGoogleUrl).valid
      ? validateHttpUrl(hub.googleReview.url || savedBusinessGoogleUrl).normalized
      : null;

  const safeExtraLinks = (hub.extraLinks || [])
    .filter((l) => l.enabled && l.label.trim() && validateHttpUrl(l.url).valid)
    .map((l) => ({
      ...l,
      url: validateHttpUrl(l.url).normalized,
    }));

  const hasQuickActions =
    (hub.whatsappChat.enabled && Boolean(hub.whatsappChat.phone)) ||
    Boolean(safeInstagramUrl) ||
    safeExtraLinks.length > 0;

  const hasReviewSection = Boolean(safeGoogleReviewUrl) || hub.voiceReview.enabled;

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
      {isExplicitPreview && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: themeTokens.primaryColor }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview</span>
            <span className="text-white/80 hidden sm:inline">
              • 1-Scan Smart Counter Hub (/{business.slug}/hub)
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

      <div className="flex-1 py-5 px-4 sm:py-8">
        <div className="max-w-lg mx-auto space-y-5">
          {/* 1. COMPACT BRAND HEADER */}
          <header
            className="rounded-3xl border overflow-hidden shadow-xs"
            style={{
              backgroundColor: themeTokens.surfaceColor,
              borderColor: themeTokens.borderColor,
            }}
          >
            <PublicModuleHeroBanner
              business={business}
              primaryColor={themeTokens.primaryColor}
              heightClass="h-28 sm:h-36"
            />
            <div className="p-4 sm:p-5 space-y-3">
            <div
              className="flex items-center justify-between gap-2 pb-2.5 border-b"
              style={{ borderColor: themeTokens.borderColor }}
            >
              <span
                className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider truncate"
                style={{ color: themeTokens.primaryColor }}
              >
                <QrCode className="w-3 h-3 shrink-0" />
                <span className="truncate">Counter QR Hub</span>
              </span>
              <PublicHeaderActionBar
                business={business}
                shareTitle={`${business.name} — Counter Hub`}
                shareText={`Offers, loyalty card & quick links for ${business.name}`}
                primaryColor={themeTokens.primaryColor}
                borderColor={themeTokens.borderColor}
                bgColor={themeTokens.isDark ? 'rgba(255,255,255,0.08)' : themeTokens.backgroundColor}
                textColor={themeTokens.textColor}
                isDark={themeTokens.isDark}
              />
            </div>

            <div className="flex items-center gap-3.5 min-w-0">
              {business.logo || business.profileImage ? (
                <img
                  src={business.logo || business.profileImage}
                  alt={business.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0 bg-white"
                />
              ) : (
                <div
                  className="w-14 h-14 rounded-2xl text-white flex items-center justify-center text-xl font-extrabold shrink-0"
                  style={{ backgroundColor: themeTokens.primaryColor }}
                >
                  {business.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-extrabold tracking-tight truncate" style={{ color: themeTokens.textColor }}>
                  {business.name}
                </h1>
                {(business.city || business.address) && (
                  <p className="text-xs flex items-center gap-1 mt-0.5 truncate" style={{ color: themeTokens.mutedTextColor }}>
                    <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: themeTokens.primaryColor }} />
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
            {hub.headline && (
              <p
                className="pt-3 border-t text-sm font-semibold leading-relaxed"
                style={{
                  borderColor: themeTokens.borderColor,
                  color: themeTokens.textColor,
                }}
              >
                {hub.headline}
              </p>
            )}
            </div>
          </header>

        {/* 2. ACTIVE OFFERS GRID (REUSING EXISTING OffersPassGrid) */}
        {hub.showOffersGrid && offers.length > 0 && (
          <section className="bg-white text-[#0F172A] rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <OffersPassGrid business={business} offers={offers} />
          </section>
        )}

        {/* 3. DIGITAL STAMP CARD BANNER */}
        {hub.showStampCard && (
          <section>
            <a
              href={`/${business.slug}/stamp`}
              onClick={() => trackAction('hub_open_stamp_card')}
              className="block text-white rounded-3xl p-5 shadow-sm transition-opacity hover:opacity-95"
              style={{ backgroundColor: themeTokens.primaryColor }}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6 text-emerald-100" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                      Loyalty Stamp Card
                    </p>
                    <h2 className="text-base font-extrabold leading-snug mt-0.5">
                      {stampCard?.cardTitle || 'Collect Stamps & Unlock Free Rewards'}
                    </h2>
                    <p className="text-xs text-emerald-100 mt-1">
                      {stampCard?.rewardTitle
                        ? `Collect ${stampCard.totalStampsRequired} stamps: ${stampCard.rewardTitle}`
                        : 'Tap here to collect your +1 visit stamp at the counter'}
                    </p>
                  </div>
                </div>
                <div className="w-9 h-9 rounded-full bg-white text-[#14532D] flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </a>
          </section>
        )}

        {/* 4. JOIN VIP WHATSAPP GROUP CTA */}
        {safeWhatsappGroupUrl && (
          <section>
            <a
              href={safeWhatsappGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackAction('hub_join_whatsapp_group')}
              className="flex items-center justify-between gap-3 bg-white border-2 border-[#14532D]/25 rounded-3xl p-4 sm:p-5 shadow-xs hover:border-[#14532D] transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#166534]">
                    VIP Community
                  </p>
                  <p className="text-base font-extrabold text-[#0F172A] truncate">
                    {hub.whatsappGroup.label || 'Join Our VIP WhatsApp Group'}
                  </p>
                </div>
              </div>
              <span className="px-3.5 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold shrink-0 inline-flex items-center gap-1">
                Join
                <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </a>
          </section>
        )}

        {/* 5. QUICK ACTION ROW (WhatsApp Chat, Instagram, Extra Links) */}
        {hasQuickActions && (
          <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {hub.whatsappChat.enabled && hub.whatsappChat.phone && (
                <a
                  href={buildWhatsAppLink(
                    hub.whatsappChat.phone,
                    hub.whatsappChat.defaultMessage
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#166534] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <BrandSocialIcon platform="whatsapp" size={16} onDark />
                    <span className="truncate">
                      {hub.whatsappChat.label || 'Chat on WhatsApp'}
                    </span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                </a>
              )}

              {safeInstagramUrl && (
                <a
                  href={safeInstagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#0F172A] text-sm font-bold hover:bg-emerald-50 transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <BrandSocialIcon platform="instagram" size={16} />
                    <span className="truncate">
                      {hub.instagram.label || 'Follow on Instagram'}
                    </span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#14532D]" />
                </a>
              )}

              {safeExtraLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl bg-[#F6FAF7] border border-slate-200 text-[#0F172A] text-sm font-bold hover:border-[#14532D]/40 transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Link2 className="w-4 h-4 text-[#14532D] shrink-0" />
                    <span className="truncate">{link.label}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 6. REVIEW BOX (Google Review Link + Voice/Text Review Modal) */}
        {hasReviewSection && (
          <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F6FAF7] text-[#14532D] flex items-center justify-center">
                <Star className="w-4 h-4 fill-[#14532D]" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Loved your visit?
                </h2>
                <p className="text-xs text-slate-600">
                  Share a quick review — it takes less than 20 seconds!
                </p>
              </div>
            </div>

            {reviewSubmittedNotice && (
              <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#14532D]/25 text-xs font-bold text-[#14532D]">
                Thank you! Your review has been submitted to {business.name}.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {safeGoogleReviewUrl && (
                <a
                  href={safeGoogleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAction('hub_google_review_click')}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/25 text-[#14532D] text-sm font-bold hover:bg-emerald-50 transition-colors"
                >
                  <Star className="w-4 h-4" />
                  <span className="truncate">{hub.googleReview.label || 'Rate Us on Google'}</span>
                </a>
              )}

              {hub.voiceReview.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    trackAction('hub_open_voice_review');
                    setIsReviewModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#166534] transition-colors cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span className="truncate">
                    {hub.voiceReview.label || 'Voice / Text Review'}
                  </span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="text-center pt-2 pb-6">
          <a
            href={`/${business.slug}`}
            className="text-xs font-bold hover:underline"
            style={{ color: themeTokens.mutedTextColor }}
          >
            View Full Storefront of {business.name} →
          </a>
        </footer>
        </div>
      </div>

      {/* Existing Voice/Text Review Modal */}
      <ReviewSubmitModal
        business={business}
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onReviewSubmitted={() => setReviewSubmittedNotice(true)}
      />
    </div>
  );
};
