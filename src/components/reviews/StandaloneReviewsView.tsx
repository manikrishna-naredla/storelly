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
} from 'lucide-react';
import { BusinessProfile, Review } from '../../types';
import { getReviews, recordAnalyticsEvent } from '../../services/firebaseService';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { SafeImage } from '../common/SafeImage';
import { ReviewSubmitModal } from '../storefront/ReviewSubmitModal';

interface StandaloneReviewsViewProps {
  business: BusinessProfile;
  onBackToDashboard?: () => void;
  isOwner?: boolean;
}

export const StandaloneReviewsView: React.FC<StandaloneReviewsViewProps> = ({
  business,
  onBackToDashboard,
  isOwner = false,
}) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useGrowthModuleAnalytics(business.id, 'reviews', { disableAutoView: isOwner });

  const fetchReviews = async () => {
    try {
      setIsLoading(true);
      const data = await getReviews(business.id);
      const visible = (data || [])
        .filter((r) => r.status === 'published' || r.isApproved === true || !r.status)
        .sort((a, b) => {
          const featDiff = (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
          if (featDiff !== 0) return featDiff;
          return (b.createdAt || 0) - (a.createdAt || 0);
        });
      setReviews(visible);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = `Customer Reviews — ${business.name}`;
    recordAnalyticsEvent(business.id, 'review_view', { slug: business.slug }).catch(() => {});
    fetchReviews();
  }, [business.id, business.slug, business.name]);

  const hasReviews = reviews.length > 0;
  const averageRating = hasReviews
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const isProfileVerified = Boolean((business as any).isVerified || (business as any).verified);

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#0F172A] font-sans antialiased flex flex-col">
      {/* Explicit Owner Preview Header */}
      {isOwner && onBackToDashboard && (
        <div className="sticky top-0 z-50 bg-[#14532D] text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm">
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
      <header className="bg-white border-b border-emerald-900/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 flex-1">
              <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-[#F6FAF7] border border-emerald-200 p-1 shrink-0 shadow-xs overflow-hidden flex items-center justify-center">
                <SafeImage
                  fallbackType="avatar"
                  src={business.logo || business.profileImage || ''}
                  alt={business.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>

              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F6FAF7] text-[#14532D] border border-emerald-200 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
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

                <h1 className="text-2xl sm:text-3xl font-black font-heading tracking-tight text-[#0F172A]">
                  {business.name}
                </h1>

                <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
                  {business.tagline ||
                    business.description ||
                    'Verified text, voice, and video reviews from real customers.'}
                </p>
              </div>
            </div>

            <a
              href={`/store/${business.slug}`}
              className="px-3.5 py-2 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Visit Store</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        {/* Top Summary & Action Bar */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center sm:text-left">
            {hasReviews ? (
              <>
                <div className="text-3xl sm:text-4xl font-black text-[#0F172A] font-heading">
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
                            : 'text-slate-200 fill-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Based on {reviews.length} published review{reviews.length === 1 ? '' : 's'}
                  </p>
                </div>
              </>
            ) : (
              <div>
                <div className="text-base font-extrabold text-[#0F172A]">No reviews yet</div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Be the first customer to leave a text, voice, or video review for {business.name}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsReviewModalOpen(true)}
            className="py-2.5 px-5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-bold text-xs flex items-center gap-2 shadow-sm transition cursor-pointer"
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

        {/* Reviews List */}
        {isLoading ? (
          <div className="p-16 text-center text-slate-400 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#14532D]" />
            <p className="text-xs font-semibold">Loading reviews &amp; ratings...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 sm:p-14 text-center space-y-4 shadow-xs max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#F6FAF7] text-[#14532D] flex items-center justify-center mx-auto">
              <Star className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#0F172A]">No Reviews Published Yet</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Be the first to share a quick text, 15-second voice note, or short video review for {business.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(true)}
              className="py-2.5 px-5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Leave First Review</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#F6FAF7] border border-emerald-200 flex items-center justify-center text-[#14532D] font-extrabold text-sm shrink-0">
                        {rev.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-sm text-[#0F172A] truncate">
                            {rev.customerName}
                          </h4>
                          {rev.isFeatured && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-[#14532D] text-[10px] font-bold border border-emerald-200">
                              Featured
                            </span>
                          )}
                          {rev.mediaType === 'audio' && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#F6FAF7] text-[#166534] text-[10px] font-bold border border-emerald-200 inline-flex items-center gap-0.5">
                              <Mic className="w-2.5 h-2.5" /> Voice
                            </span>
                          )}
                          {rev.mediaType === 'video' && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#F6FAF7] text-[#166534] text-[10px] font-bold border border-emerald-200 inline-flex items-center gap-0.5">
                              <Video className="w-2.5 h-2.5" /> Video
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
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
                              : 'text-slate-200 fill-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Audio / Video Player */}
                  {rev.mediaType === 'audio' && rev.mediaUrl && (
                    <div className="p-2.5 rounded-xl bg-[#F6FAF7] border border-emerald-900/10">
                      <audio controls src={rev.mediaUrl} className="w-full h-9" preload="metadata" />
                    </div>
                  )}

                  {rev.mediaType === 'video' && rev.mediaUrl && (
                    <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
                      <video
                        controls
                        src={rev.mediaUrl}
                        className="w-full max-h-60 object-contain"
                        preload="metadata"
                      />
                    </div>
                  )}

                  {rev.comment && (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  )}
                </div>

                {rev.reply && (
                  <div className="mt-2 pl-3.5 border-l-2 border-[#14532D] bg-[#F6FAF7] p-3 rounded-r-xl space-y-1">
                    <span className="text-[11px] font-extrabold text-[#14532D]">
                      Reply from {business.name}
                    </span>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.reply}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-emerald-900/10 bg-white mt-12 py-5 text-center text-xs text-slate-500">
        Powered by <span className="font-bold text-[#14532D]">PageBee.in</span>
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
