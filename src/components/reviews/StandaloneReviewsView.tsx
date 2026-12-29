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
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useGrowthModuleAnalytics(business.id, 'reviews', { disableAutoView: isOwner });

  const moduleTheme = resolveModuleThemeTokens(business);
  const layoutMode = business.reviewSettings?.layout || 'grid';
  const reviewsUrl = getModuleDeepUrl(business, 'reviews');
  const storeUrl = getModuleDeepUrl(business, 'catalog');

  const fetchReviews = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const data = await getReviews(business.id);
      const visible = (data || [])
        .filter((r) => r.status === 'published' || r.isApproved === true || !r.status)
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
        backgroundColor: moduleTheme.surfaceColor,
        borderColor: rev.isFeatured ? moduleTheme.primaryColor : moduleTheme.borderColor,
      }}
      className={`rounded-2xl border p-5 shadow-xs space-y-3 flex flex-col justify-between ${extraClass}`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full border flex items-center justify-center font-extrabold text-sm shrink-0"
              style={{
                backgroundColor: moduleTheme.isDark ? 'rgba(255,255,255,0.08)' : '#F6FAF7',
                borderColor: moduleTheme.borderColor,
                color: moduleTheme.isDark ? '#F8FAFC' : moduleTheme.primaryColor,
              }}
            >
              {rev.customerName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4
                  className="font-bold text-sm truncate"
                  style={{ color: moduleTheme.textColor }}
                >
                  {rev.customerName}
                </h4>
                {rev.isFeatured && (
                  <span
                    className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border"
                    style={{
                      backgroundColor: moduleTheme.isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
                      color: moduleTheme.isDark ? '#6EE7B7' : '#14532D',
                      borderColor: moduleTheme.isDark ? 'rgba(16,185,129,0.35)' : '#A7F3D0',
                    }}
                  >
                    Featured
                  </span>
                )}
                {rev.mediaType === 'audio' && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-[#166534] text-[10px] font-bold border border-emerald-200 inline-flex items-center gap-0.5">
                    <Mic className="w-2.5 h-2.5" /> Voice
                  </span>
                )}
                {rev.mediaType === 'video' && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-[#166534] text-[10px] font-bold border border-emerald-200 inline-flex items-center gap-0.5">
                    <Video className="w-2.5 h-2.5" /> Video
                  </span>
                )}
              </div>
              <p className="text-[11px]" style={{ color: moduleTheme.mutedTextColor }}>
                {rev.cityOrTag ? `${rev.cityOrTag} • ` : ''}
                {new Date(rev.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 text-amber-400 shrink-0">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-3.5 h-3.5 ${
                  s <= rev.rating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 fill-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Audio / Video Player */}
        {rev.mediaType === 'audio' && rev.mediaUrl && (
          <div className="p-2.5 rounded-xl bg-slate-100/80 border border-slate-200/70">
            <audio controls src={rev.mediaUrl} className="w-full h-9" preload="metadata" />
          </div>
        )}

        {rev.mediaType === 'video' && rev.mediaUrl && (
          <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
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
            className="text-xs sm:text-sm leading-relaxed"
            style={{ color: moduleTheme.textColor }}
          >
            &ldquo;{rev.comment}&rdquo;
          </p>
        )}
      </div>

      {rev.reply && (
        <div
          className="mt-2 pl-3.5 border-l-2 p-3 rounded-r-xl space-y-1"
          style={{
            borderColor: moduleTheme.primaryColor,
            backgroundColor: moduleTheme.isDark ? 'rgba(255,255,255,0.06)' : '#F6FAF7',
          }}
        >
          <span
            className="text-[11px] font-extrabold"
            style={{ color: moduleTheme.isDark ? '#6EE7B7' : moduleTheme.primaryColor }}
          >
            Reply from {business.name}
          </span>
          <p className="text-xs leading-relaxed" style={{ color: moduleTheme.mutedTextColor }}>
            {rev.reply}
          </p>
        </div>
      )}
    </article>
  );

  return (
    <div
      className="min-h-screen font-sans antialiased flex flex-col"
      style={{
        backgroundColor: moduleTheme.backgroundColor,
        backgroundImage: moduleTheme.backgroundGradient,
        color: moduleTheme.textColor,
        fontFamily: moduleTheme.fontCss,
      }}
    >
      {/* Explicit Owner Preview Header */}
      {isOwner && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: moduleTheme.primaryColor }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview Mode</span>
            <span className="text-emerald-100 hidden sm:inline">
              • Standalone Reviews &amp; Testimonials (/{business.slug}/reviews)
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3 py-1 bg-white/15 hover:bg-white/25 rounded-lg font-bold transition cursor-pointer inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
        </div>
      )}

      {/* Hero Header */}
      <header
        className="border-b"
        style={{
          backgroundColor: moduleTheme.surfaceColor,
          borderColor: moduleTheme.borderColor,
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 flex-1">
              <div
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl border p-1 shrink-0 shadow-xs overflow-hidden flex items-center justify-center"
                style={{
                  backgroundColor: moduleTheme.backgroundColor,
                  borderColor: moduleTheme.borderColor,
                }}
              >
                <SafeImage
                  fallbackType="avatar"
                  src={business.logo || business.profileImage || ''}
                  alt={business.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>

              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1"
                    style={{
                      backgroundColor: moduleTheme.isDark ? 'rgba(255,255,255,0.08)' : '#F6FAF7',
                      borderColor: moduleTheme.borderColor,
                      color: moduleTheme.isDark ? '#F8FAFC' : moduleTheme.primaryColor,
                    }}
                  >
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    Verified Customer Reviews
                  </span>
                  {isProfileVerified && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#166534] border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-[#166534]" />
                      Verified
                    </span>
                  )}
                </div>

                <h1
                  className="text-2xl sm:text-3xl font-black font-heading tracking-tight"
                  style={{ color: moduleTheme.textColor }}
                >
                  {business.name}
                </h1>

                <p
                  className="text-xs sm:text-sm max-w-xl leading-relaxed"
                  style={{ color: moduleTheme.mutedTextColor }}
                >
                  {business.tagline ||
                    business.description ||
                    'Verified text, voice, and video reviews from real customers.'}
                </p>

                <PublicSocialContactBar
                  business={business}
                  isDark={moduleTheme.isDark}
                  primaryColor={moduleTheme.primaryColor}
                  align="start"
                  compact
                  className="pt-2 justify-center sm:justify-start"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleShareReviews}
                className="px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                style={{
                  backgroundColor: moduleTheme.backgroundColor,
                  borderColor: moduleTheme.borderColor,
                  color: moduleTheme.textColor,
                }}
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Share'}</span>
              </button>
              <a
                href={storeUrl}
                className="px-3.5 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                style={{ backgroundColor: moduleTheme.primaryColor }}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Visit Store</span>
              </a>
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
            backgroundColor: moduleTheme.surfaceColor,
            borderColor: moduleTheme.borderColor,
          }}
        >
          <div className="flex items-center gap-4 text-center sm:text-left">
            {hasReviews ? (
              <>
                <div
                  className="text-3xl sm:text-4xl font-black font-heading"
                  style={{ color: moduleTheme.textColor }}
                >
                  {averageRating}
                </div>
                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(Number(averageRating))
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 fill-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: moduleTheme.mutedTextColor }}>
                    Based on {reviews.length} published review{reviews.length === 1 ? '' : 's'}
                  </p>
                </div>
              </>
            ) : (
              <div>
                <div className="text-base font-extrabold" style={{ color: moduleTheme.textColor }}>
                  No reviews yet
                </div>
                <p className="text-xs mt-0.5" style={{ color: moduleTheme.mutedTextColor }}>
                  Be the first customer to leave a text, voice, or video review for {business.name}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsReviewModalOpen(true)}
            className="py-2.5 px-5 rounded-xl text-white font-bold text-xs flex items-center gap-2 shadow-sm transition cursor-pointer hover:opacity-95"
            style={{ backgroundColor: moduleTheme.primaryColor }}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Leave a Voice / Video / Text Review</span>
          </button>
        </div>

        {submittedNotice && (
          <div className="p-4 rounded-2xl bg-white border border-emerald-200 text-[#14532D] text-xs font-bold flex items-center gap-2.5 shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
            <span>
              Thank you! Your review was submitted to {business.name}
              {business.autoApproveReviews ? ' and is now live.' : ' for quick approval.'}
            </span>
          </div>
        )}

        {/* Reviews List (supports Grid, Carousel, Masonry, Badge layouts) */}
        {isLoading ? (
          <div className="p-16 text-center space-y-3" style={{ color: moduleTheme.mutedTextColor }}>
            <Loader2
              className="w-8 h-8 animate-spin mx-auto"
              style={{ color: moduleTheme.primaryColor }}
            />
            <p className="text-xs font-semibold">Loading reviews &amp; ratings...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div
            className="rounded-3xl border p-10 sm:p-14 text-center space-y-4 shadow-xs max-w-lg mx-auto"
            style={{
              backgroundColor: moduleTheme.surfaceColor,
              borderColor: moduleTheme.borderColor,
            }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
              style={{
                backgroundColor: moduleTheme.backgroundColor,
                color: moduleTheme.primaryColor,
              }}
            >
              <Star className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold" style={{ color: moduleTheme.textColor }}>
                No Reviews Published Yet
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: moduleTheme.mutedTextColor }}>
                Be the first to share a quick text, 15-second voice note, or short video review for {business.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(true)}
              className="py-2.5 px-5 rounded-xl text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
              style={{ backgroundColor: moduleTheme.primaryColor }}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Leave First Review</span>
            </button>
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
                backgroundColor: moduleTheme.primaryColor,
                borderColor: moduleTheme.primaryColor,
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
              <span className="text-[11px] font-bold opacity-85">Spotlight Feed</span>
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
          backgroundColor: moduleTheme.surfaceColor,
          borderColor: moduleTheme.borderColor,
          color: moduleTheme.mutedTextColor,
        }}
      >
        Powered by{' '}
        <span className="font-bold" style={{ color: moduleTheme.primaryColor }}>
          PageBee.in
        </span>
      </footer>

      <ReviewSubmitModal
        business={business}
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onReviewSubmitted={() => {
          setSubmittedNotice(true);
          fetchReviews();
        }}
      />
    </div>
  );
};
