import React, { useState, useEffect } from 'react';
import {
  Star,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Mic,
  Video,
  MessageSquare,
  Store,
  ArrowLeft,
  Share2,
  Check,
  BadgeCheck,
  ExternalLink,
} from 'lucide-react';
import { BusinessProfile, Review } from '../../types';
import {
  getReviews,
  recordAnalyticsEvent,
  getModuleDeepUrl,
} from '../../services/firebaseService';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { SafeImage } from '../common/SafeImage';
import { ReviewSubmitModal } from '../storefront/ReviewSubmitModal';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';
import { BrandSocialIcon } from '../common/BrandSocialIcons';
import { resolveReviewTemplate } from '../../utils/reviewTemplates';

interface StandaloneReviewsViewProps {
  business: BusinessProfile;
  onBackToDashboard?: () => void;
  isOwner?: boolean;
}

const readReviewsCache = (bizId: string): Review[] | null => {
  if (!bizId) return null;
  try {
    const raw = localStorage.getItem(`storelly_reviews_cache_${bizId}`);
    return raw ? (JSON.parse(raw) as Review[]) : null;
  } catch {
    return null;
  }
};

export const StandaloneReviewsView: React.FC<StandaloneReviewsViewProps> = ({
  business,
  onBackToDashboard,
  isOwner = false,
}) => {
  const initialCachedReviews = readReviewsCache(business.id);
  const [reviews, setReviews] = useState<Review[]>(() => initialCachedReviews || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCachedReviews);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [submittedRating, setSubmittedRating] = useState<number | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useGrowthModuleAnalytics(business.id, 'reviews', { disableAutoView: isOwner });

  const moduleTheme = resolveModuleThemeTokens(business);
  const layoutMode = business.reviewSettings?.layout || 'grid';
  const reviewTpl = resolveReviewTemplate(business.reviewSettings?.template);
  const hasCustomReviewTemplate =
    Boolean(business.reviewSettings?.template) &&
    business.reviewSettings?.template !== 'classic_wall';
  const activeBgColor = hasCustomReviewTemplate ? reviewTpl.pageBg : moduleTheme.backgroundColor;
  const activeBgGradient = hasCustomReviewTemplate ? undefined : moduleTheme.backgroundGradient;
  const activeTextColor = hasCustomReviewTemplate ? reviewTpl.pageText : moduleTheme.textColor;
  const activeMutedColor = hasCustomReviewTemplate ? reviewTpl.pageMuted : moduleTheme.mutedTextColor;
  const activeSurfaceColor = hasCustomReviewTemplate ? reviewTpl.cardBg : moduleTheme.surfaceColor;
  const activeBorderColor = hasCustomReviewTemplate ? reviewTpl.cardBorder : moduleTheme.borderColor;
  const activePrimaryColor = hasCustomReviewTemplate ? reviewTpl.accentColor : moduleTheme.primaryColor;
  const activeIsDark = hasCustomReviewTemplate ? reviewTpl.isDark : moduleTheme.isDark;
  const reviewsUrl = getModuleDeepUrl(business, 'reviews');
  const storeUrl = getModuleDeepUrl(business, 'catalog');

  const safeGoogleReviewUrl = (() => {
    const raw = String(
      business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || ''
    ).trim();
    return /^https?:\/\//i.test(raw) ? raw : null;
  })();

  const googleFallbackUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [business.name, business.city || business.address, 'reviews'].filter(Boolean).join(' ')
  )}`;
  const resolvedGoogleTargetUrl = safeGoogleReviewUrl || googleFallbackUrl;

  const overrideBannerUrl = String(
    business.reviewsConfig?.bannerImage ||
      business.banner ||
      business.coverImage ||
      business.designStudio?.heroBannerImage ||
      ''
  ).trim();
  const hasHeroBanner = Boolean(
    overrideBannerUrl || business.designStudio?.heroBannerComposition
  );

  const showReviewFab =
    business.reviewSettings?.showReviewFab !== false &&
    business.reviewsConfig?.showReviewFab !== false;
  const showGoogleFab =
    business.reviewSettings?.showGoogleFab !== false &&
    business.reviewsConfig?.showGoogleFab !== false;
  const reviewFabLabel =
    String(
      business.reviewSettings?.reviewFabLabel ||
        business.reviewsConfig?.reviewFabLabel ||
        'Write Review'
    ).trim() || 'Write Review';
  const googleFabLabel =
    String(
      business.reviewSettings?.googleFabLabel ||
        business.reviewsConfig?.googleFabLabel ||
        'Google Review'
    ).trim() || 'Google Review';

  const fetchReviews = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const data = await getReviews(business.id);
      const visible = (data || [])
        .filter(
          (r) =>
            r.status !== 'hidden' &&
            r.status !== 'pending' &&
            (r.status === 'published' || r.isApproved === true || !r.status)
        )
        .sort((a, b) => {
          const featDiff = (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
          if (featDiff !== 0) return featDiff;
          return (b.createdAt || 0) - (a.createdAt || 0);
        });
      setReviews(visible);
      try {
        localStorage.setItem(`storelly_reviews_cache_${business.id}`, JSON.stringify(visible));
      } catch {}
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = `Customer Reviews — ${business.name}`;
    recordAnalyticsEvent(business.id, 'review_view', { slug: business.slug }).catch(() => {});
    const cached = readReviewsCache(business.id);
    if (cached) {
      setReviews(cached);
      setIsLoading(false);
      fetchReviews(true);
    } else {
      fetchReviews(false);
    }
  }, [business.id, business.slug, business.name]);

  const hasReviews = reviews.length > 0;
  const averageRating = hasReviews
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const isProfileVerified = Boolean((business as any).isVerified || (business as any).verified);

  const handleShareReviews = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `${business.name} — Customer Reviews`,
          text: `Read verified reviews & ratings for ${business.name}`,
          url: reviewsUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard?.writeText(reviewsUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const renderReviewCard = (rev: Review, extraClass = '') => (
    <article
      key={rev.id}
      style={{
        backgroundColor: reviewTpl.cardBg,
        borderColor: rev.isFeatured ? reviewTpl.featuredBorder : reviewTpl.cardBorder,
        color: reviewTpl.cardText,
      }}
      className={`${reviewTpl.cardRadiusClass} border p-5 shadow-xs space-y-3 flex flex-col justify-between transition ${extraClass}`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full border flex items-center justify-center font-extrabold text-sm shrink-0"
              style={{
                backgroundColor: reviewTpl.avatarBg,
                borderColor: reviewTpl.cardBorder,
                color: reviewTpl.avatarText,
              }}
            >
              {rev.customerName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4
                  className="font-bold text-sm truncate"
                  style={{ color: reviewTpl.cardText }}
                >
                  {rev.customerName}
                </h4>
                {rev.isFeatured && (
                  <span
                    className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border"
                    style={{
                      backgroundColor: reviewTpl.pillBg,
                      color: reviewTpl.pillText,
                      borderColor: reviewTpl.featuredBorder,
                    }}
                  >
                    Featured
                  </span>
                )}
                {rev.mediaType === 'audio' && (
                  <span
                    className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-0.5"
                    style={{
                      backgroundColor: reviewTpl.pillBg,
                      color: reviewTpl.pillText,
                      borderColor: reviewTpl.cardBorder,
                    }}
                  >
                    <Mic className="w-2.5 h-2.5" /> Voice
                  </span>
                )}
                {rev.mediaType === 'video' && (
                  <span
                    className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-0.5"
                    style={{
                      backgroundColor: reviewTpl.pillBg,
                      color: reviewTpl.pillText,
                      borderColor: reviewTpl.cardBorder,
                    }}
                  >
                    <Video className="w-2.5 h-2.5" /> Video
                  </span>
                )}
              </div>
              <p className="text-[11px]" style={{ color: reviewTpl.cardMuted }}>
                {rev.cityOrTag ? `${rev.cityOrTag} • ` : ''}
                {new Date(rev.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {reviewTpl.trustpilotBlocks ? (
            <div className="flex items-center gap-0.5 shrink-0" aria-label={`${rev.rating} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((s) => (
                <span
                  key={s}
                  className="w-4 h-4 rounded-[3px] text-[10px] text-white flex items-center justify-center font-bold"
                  style={{
                    backgroundColor: s <= rev.rating ? reviewTpl.starColor : '#CBD5E1',
                  }}
                >
                  ★
                </span>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-0.5 shrink-0">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className="w-3.5 h-3.5"
                  style={{
                    color: s <= rev.rating ? reviewTpl.starColor : '#CBD5E1',
                    fill: s <= rev.rating ? reviewTpl.starColor : '#CBD5E1',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Audio / Video Player */}
        {rev.mediaType === 'audio' && rev.mediaUrl && (
          <div
            className="p-2.5 rounded-xl border"
            style={{
              backgroundColor: reviewTpl.isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC',
              borderColor: reviewTpl.cardBorder,
            }}
          >
            <audio controls src={rev.mediaUrl} className="w-full h-9" preload="metadata" />
          </div>
        )}

        {rev.mediaType === 'video' && rev.mediaUrl && (
          <div className="rounded-xl overflow-hidden bg-slate-950 border" style={{ borderColor: reviewTpl.cardBorder }}>
            <video
              controls
              playsInline
              src={rev.mediaUrl}
              className="w-full max-h-60 object-contain"
              preload="metadata"
            />
          </div>
        )}

        {rev.comment && (
          <p
            className={`leading-relaxed ${
              reviewTpl.serifQuote ? 'font-serif italic text-sm sm:text-base' : 'text-xs sm:text-sm'
            }`}
            style={{ color: reviewTpl.cardText }}
          >
            &ldquo;{rev.comment}&rdquo;
          </p>
        )}
      </div>

      {rev.reply && (
        <div
          className="mt-2 p-3 rounded-xl border space-y-1"
          style={{
            borderColor: reviewTpl.replyBorder,
            backgroundColor: reviewTpl.replyBg,
          }}
        >
          <span
            className="text-[11px] font-extrabold"
            style={{ color: reviewTpl.isDark ? reviewTpl.pillText : reviewTpl.accentColor }}
          >
            Reply from {business.name}
          </span>
          <p className="text-xs leading-relaxed" style={{ color: reviewTpl.cardMuted }}>
            {rev.reply}
          </p>
        </div>
      )}
    </article>
  );

  return (
    <div
      className="min-h-screen font-sans antialiased flex flex-col pb-32"
      style={{
        backgroundColor: activeBgColor,
        backgroundImage: activeBgGradient,
        color: activeTextColor,
        fontFamily: moduleTheme.fontCss,
      }}
    >
      {/* Explicit Owner Preview Header */}
      {isOwner && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: activePrimaryColor }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-300 shrink-0" aria-hidden="true" />
            <span className="font-bold truncate">Owner Preview</span>
            <span className="text-emerald-100 hidden sm:inline truncate">
              • Standalone Reviews ({reviewTpl.name})
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3 py-1 bg-white/15 hover:bg-white/25 rounded-lg font-bold transition cursor-pointer inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
        </div>
      )}

      {/* Hero Header */}
      <header
        className="border-b overflow-hidden"
        style={{
          backgroundColor: activeSurfaceColor,
          borderColor: activeBorderColor,
        }}
      >
        {hasHeroBanner && (
          <PublicModuleHeroBanner
            business={business}
            overrideBannerUrl={overrideBannerUrl}
            primaryColor={activePrimaryColor}
            heightClass="h-36 sm:h-48 md:h-52"
          >
            <div className="absolute top-3 right-3 sm:top-4 sm:right-6 z-20">
              <PublicHeaderActionBar
                business={business}
                shareTitle={`${business.name} — Customer Reviews`}
                shareText={`Read verified reviews & ratings for ${business.name}`}
                shareUrl={reviewsUrl}
                primaryColor={activePrimaryColor}
                bgColor="rgba(15,23,42,0.76)"
                borderColor="rgba(255,255,255,0.25)"
                textColor="#FFFFFF"
                isDark
              />
            </div>
          </PublicModuleHeroBanner>
        )}

        <div
          className={`max-w-4xl mx-auto px-4 sm:px-6 pb-6 space-y-4 ${
            hasHeroBanner ? 'pt-0 sm:pb-7' : 'pt-3.5 sm:py-7'
          }`}
        >
          {/* Top Utility Action Bar when no hero banner */}
          {!hasHeroBanner ? (
            <div
              className="flex items-center justify-between gap-2 pb-3 border-b"
              style={{ borderColor: activeBorderColor }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap truncate"
                  style={{
                    backgroundColor: reviewTpl.pillBg,
                    borderColor: activeBorderColor,
                    color: reviewTpl.pillText,
                  }}
                >
                  <Star className="w-3 h-3 shrink-0" style={{ color: reviewTpl.starColor, fill: reviewTpl.starColor }} />
                  <span>Verified Reviews</span>
                </span>
                {isProfileVerified && (
                  <span className="hidden xs:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-[#166534] border border-emerald-200 text-[10px] font-bold items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3 h-3 text-[#166534]" />
                    Verified
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleShareReviews}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                  style={{
                    backgroundColor: activeBgColor,
                    borderColor: activeBorderColor,
                    color: activeTextColor,
                  }}
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copied' : 'Share'}</span>
                </button>
                <a
                  href={storeUrl}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-xs whitespace-nowrap"
                  style={{ backgroundColor: activePrimaryColor }}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Visit Store</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 pt-3 -mb-2 justify-center sm:justify-start">
              <span
                className="px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap"
                style={{
                  backgroundColor: reviewTpl.pillBg,
                  borderColor: activeBorderColor,
                  color: reviewTpl.pillText,
                }}
              >
                <Star className="w-3 h-3 shrink-0" style={{ color: reviewTpl.starColor, fill: reviewTpl.starColor }} />
                <span>Verified Reviews</span>
              </span>
              {isProfileVerified && (
                <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-[#166534] border border-emerald-200 text-[10px] font-bold items-center gap-1 shrink-0">
                  <ShieldCheck className="w-3 h-3 text-[#166534]" />
                  Verified
                </span>
              )}
            </div>
          )}

          <div
            className={`flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left ${
              hasHeroBanner ? '-mt-8 sm:-mt-10 relative z-10' : ''
            }`}
          >
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 p-1 shrink-0 shadow-md overflow-hidden flex items-center justify-center"
              style={{
                backgroundColor: activeSurfaceColor,
                borderColor: hasHeroBanner ? '#FFFFFF' : activeBorderColor,
              }}
            >
              <SafeImage
                fallbackType="avatar"
                src={business.logo || business.profileImage || ''}
                alt={business.name}
                className="w-full h-full object-cover rounded-xl"
              />
            </div>

            <div className={`space-y-1.5 flex-1 min-w-0 ${hasHeroBanner ? 'sm:pt-8' : ''}`}>
              <h1
                className="text-2xl sm:text-3xl font-black font-heading tracking-tight"
                style={{ color: activeTextColor }}
              >
                {business.name}
              </h1>

              <p
                className="text-xs sm:text-sm max-w-xl leading-relaxed mx-auto sm:mx-0"
                style={{ color: activeMutedColor }}
              >
                {business.tagline ||
                  business.description ||
                  'Verified text, voice, and video reviews from real customers.'}
              </p>

              <PublicSocialContactBar
                business={business}
                isDark={activeIsDark}
                primaryColor={activePrimaryColor}
                align="start"
                compact
                className="pt-2 justify-center sm:justify-start"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        {/* Top Summary & Action Bar */}
        <div
          className="rounded-3xl border p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{
            backgroundColor: activeSurfaceColor,
            borderColor: activeBorderColor,
          }}
        >
          <div className="flex items-center gap-4 text-center sm:text-left">
            {hasReviews ? (
              <>
                <div
                  className="text-3xl sm:text-4xl font-black font-heading"
                  style={{ color: activeTextColor }}
                >
                  {averageRating}
                </div>
                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className="w-4 h-4"
                        style={{
                          color: s <= Math.round(Number(averageRating)) ? reviewTpl.starColor : '#CBD5E1',
                          fill: s <= Math.round(Number(averageRating)) ? reviewTpl.starColor : '#CBD5E1',
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: activeMutedColor }}>
                    Based on {reviews.length} published review{reviews.length === 1 ? '' : 's'}
                  </p>
                </div>
              </>
            ) : (
              <div>
                <div className="text-base font-extrabold" style={{ color: activeTextColor }}>
                  No reviews yet
                </div>
                <p className="text-xs mt-0.5" style={{ color: activeMutedColor }}>
                  Be the first customer to leave a text, voice, or video review for {business.name}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5 w-full sm:w-auto">
            {safeGoogleReviewUrl && (
              <a
                href={safeGoogleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] py-2.5 px-4 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs transition hover:scale-[1.02] whitespace-nowrap"
                style={{
                  backgroundColor: activeBgColor,
                  borderColor: activeBorderColor,
                  color: activeTextColor,
                }}
              >
                <span>Review Us on Google</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(true)}
              className="min-h-[42px] py-2.5 px-5 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer hover:opacity-95 whitespace-nowrap"
              style={{ backgroundColor: activePrimaryColor }}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Leave a Voice / Video / Text Review</span>
            </button>
          </div>
        </div>

        {submittedRating !== null && (
          <div className="p-4 rounded-2xl bg-white border border-emerald-200 text-[#14532D] text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
              <span>
                Thank you for your {submittedRating}★ review! It was submitted to {business.name}
                {business.autoApproveReviews ? ' and is now live.' : ' for quick approval.'}
              </span>
            </div>
            {safeGoogleReviewUrl && submittedRating >= 4 && (
              <a
                href={safeGoogleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Also Post on Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Reviews List (supports Grid, Carousel, Masonry, Badge layouts + 8 visual templates) */}
        {isLoading ? (
          <div className="p-16 text-center space-y-3" style={{ color: activeMutedColor }}>
            <Loader2
              className="w-8 h-8 animate-spin mx-auto"
              style={{ color: activePrimaryColor }}
            />
            <p className="text-xs font-semibold">Loading reviews &amp; ratings...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div
            className="rounded-3xl border p-10 sm:p-14 text-center space-y-4 shadow-xs max-w-lg mx-auto"
            style={{
              backgroundColor: activeSurfaceColor,
              borderColor: activeBorderColor,
            }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
              style={{
                backgroundColor: activeBgColor,
                color: activePrimaryColor,
              }}
            >
              <Star className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold" style={{ color: activeTextColor }}>
                No Reviews Published Yet
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: activeMutedColor }}>
                Be the first to share a quick text, 15-second voice note, or short video review for {business.name}.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(true)}
                className="py-2.5 px-5 rounded-xl text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                style={{ backgroundColor: activePrimaryColor }}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Leave First Review</span>
              </button>
              {safeGoogleReviewUrl && (
                <a
                  href={safeGoogleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition"
                  style={{
                    backgroundColor: activeBgColor,
                    borderColor: activeBorderColor,
                    color: activeTextColor,
                  }}
                >
                  <span>Review Us on Google</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        ) : layoutMode === 'carousel' ? (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
            {reviews.map((rev) =>
              renderReviewCard(rev, 'min-w-[285px] max-w-[330px] shrink-0 snap-start')
            )}
          </div>
        ) : layoutMode === 'masonry' ? (
          <div className="columns-1 md:columns-2 gap-4 space-y-4">
            {reviews.map((rev) => renderReviewCard(rev, 'break-inside-avoid'))}
          </div>
        ) : layoutMode === 'badge' ? (
          <div className="space-y-4">
            <div
              className="p-4 rounded-2xl border flex items-center justify-between gap-3 flex-wrap shadow-xs"
              style={{
                backgroundColor: activePrimaryColor,
                borderColor: activePrimaryColor,
                color: '#FFFFFF',
              }}
            >
              <div className="flex items-center gap-2.5">
                <BadgeCheck className="w-5 h-5 text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm font-black">
                  ★ {averageRating} Verified Rating across {reviews.length} Customer Review
                  {reviews.length === 1 ? '' : 's'}
                </span>
              </div>
              <span className="text-[11px] font-bold opacity-85">{reviewTpl.name}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => renderReviewCard(rev))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => renderReviewCard(rev))}
          </div>
        )}
      </main>

      <footer
        className="border-t mt-12 py-5 text-center text-xs"
        style={{
          backgroundColor: activeSurfaceColor,
          borderColor: activeBorderColor,
          color: activeMutedColor,
        }}
      >
        Powered by{' '}
        <span className="font-bold" style={{ color: activePrimaryColor }}>
          PageBee.in
        </span>
      </footer>

      {/* Two Module-Specific Floating Action Buttons (Reviews Module ONLY):
          1) Write Review FAB (opens voice/video/text review modal directly)
          2) Google Reviews (GMB) FAB with official multi-color Google icon */}
      {!isReviewModalOpen && (showReviewFab || showGoogleFab) && (
        <div
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5"
          aria-label="Reviews Quick Actions"
        >
          {showGoogleFab && (
            <a
              href={resolvedGoogleTargetUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                recordAnalyticsEvent(business.id, 'google_review_click', {
                  slug: business.slug,
                  source: 'reviews_fab',
                }).catch(() => {});
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200/90 shadow-lg hover:shadow-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition active:scale-95 whitespace-nowrap"
              title={`Review ${business.name} on Google`}
            >
              <span className="w-6 h-6 rounded-full bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0">
                <BrandSocialIcon platform="google" size={15} />
              </span>
              <span>{googleFabLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </a>
          )}

          {showReviewFab && (
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(true)}
              className="min-h-[48px] px-5 py-3 rounded-full text-white shadow-xl hover:shadow-2xl border border-white/25 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer transition hover:scale-[1.03] active:scale-95 whitespace-nowrap"
              style={{ backgroundColor: activePrimaryColor }}
              title="Leave a text, voice note, or video review"
            >
              <Star className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
              <span>{reviewFabLabel}</span>
            </button>
          )}
        </div>
      )}

      <ReviewSubmitModal
        business={business}
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onReviewSubmitted={(ratingVal) => {
          setSubmittedRating(ratingVal ?? 5);
          fetchReviews();
        }}
      />
    </div>
  );
};
