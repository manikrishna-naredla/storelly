import React, { useState, useEffect, useMemo } from 'react';
import {
  Star,
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  X,
  Plus,
  CornerDownRight,
  QrCode,
  Eye,
  EyeOff,
  Trash2,
  Code2,
  Copy,
  Check,
  Mic,
  Video,
  Award,
  Sparkles,
  LayoutGrid,
  GalleryHorizontalEnd,
  Columns3,
  BadgeCheck,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { BusinessProfile, Review } from '../../types';
import {
  getReviews,
  replyToReview,
  createReview,
  updateBusinessProfile,
  getModuleDeepUrl,
} from '../../services/firebaseService';
import {
  updateReviewModeration,
  deleteReviewWithMedia,
} from '../../services/growthModulesService';
import { ModuleQrModal } from '../common/ModuleQrModal';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { isCreatorProfile } from '../../utils/profileHelper';

interface ReviewsManagerProps {
  business: BusinessProfile;
}

export const ReviewsManager: React.FC<ReviewsManagerProps> = ({ business }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mainTab, setMainTab] = useState<'moderation' | 'embed'>('moderation');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'published' | 'hidden' | 'featured'>('all');
  const [autoApprove, setAutoApprove] = useState<boolean>(business.autoApproveReviews === true);

  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null);
  const [isDeletingReview, setIsDeletingReview] = useState(false);

  // Google My Business Booster & Embed Widget Config
  const [googleReviewUrl, setGoogleReviewUrl] = useState<string>(business.googleReviewUrl || '');
  const [isSavingGmb, setIsSavingGmb] = useState(false);
  const [embedStyle, setEmbedStyle] = useState<'grid' | 'carousel' | 'masonry' | 'badge'>(
    business.reviewSettings?.layout || 'grid'
  );
  const [copiedEmbed, setCopiedEmbed] = useState<'iframe' | 'script' | null>(null);

  // Manual Review Form
  const [manualName, setManualName] = useState('');
  const [manualCity, setManualCity] = useState('');
  const [manualComment, setManualComment] = useState('');
  const [manualRating, setManualRating] = useState(5);
  const [isSavingManual, setIsSavingManual] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const data = await getReviews(business.id);
      setReviews(data);
    } catch (err) {
      console.error('Error loading reviews:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    setAutoApprove(business.autoApproveReviews === true);
    setGoogleReviewUrl(business.googleReviewUrl || '');
    setEmbedStyle(business.reviewSettings?.layout || 'grid');
  }, [business.id, business.autoApproveReviews, business.googleReviewUrl, business.reviewSettings?.layout]);

  const handleToggleAutoApprove = async () => {
    const next = !autoApprove;
    setAutoApprove(next);
    try {
      await updateBusinessProfile(business.id, { autoApproveReviews: next }, business);
      showToast(next ? 'Auto-approve enabled for new customer reviews.' : 'New reviews will require approval.');
    } catch (err: any) {
      setAutoApprove(!next);
      showToast(err?.message || 'Could not update review setting.');
    }
  };

  const handleSaveGmbUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = googleReviewUrl.trim();
    if (cleaned && !/^https:\/\//i.test(cleaned)) {
      showToast('Please enter a valid https:// Google Maps / Google Review link.');
      return;
    }
    try {
      setIsSavingGmb(true);
      await updateBusinessProfile(
        business.id,
        { googleReviewUrl: cleaned || '' },
        business
      );
      showToast(
        cleaned
          ? 'Google Review Booster saved! 4★ & 5★ reviewers will be invited to Google Maps.'
          : 'Google Review Booster link cleared.'
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not save Google Review URL.');
    } finally {
      setIsSavingGmb(false);
    }
  };

  const handleSelectEmbedLayout = async (
    nextLayout: 'grid' | 'carousel' | 'masonry' | 'badge'
  ) => {
    setEmbedStyle(nextLayout);
    try {
      await updateBusinessProfile(
        business.id,
        {
          reviewSettings: {
            ...(business.reviewSettings || {}),
            layout: nextLayout,
          },
        },
        business
      );
      showToast(`Default review layout updated to ${nextLayout.toUpperCase()}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not save layout preference.');
    }
  };

  const handleSendReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      setIsSubmittingReply(true);
      await replyToReview(business.id, reviewId, replyText.trim());
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId ? { ...r, reply: replyText.trim(), replyAt: Date.now() } : r
        )
      );
      setReplyingReviewId(null);
      setReplyText('');
      showToast('Reply posted publicly.');
    } catch (err) {
      console.error('Error replying to review:', err);
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleToggleApproval = async (review: Review) => {
    const isCurrentlyLive = review.status === 'published';
    const nextStatus: Review['status'] = isCurrentlyLive ? 'hidden' : 'published';
    try {
      await updateReviewModeration(business.id, review.id, {
        status: nextStatus,
        isApproved: nextStatus === 'published',
      });
      setReviews((prev) =>
        prev.map((r) =>
          r.id === review.id
            ? { ...r, status: nextStatus, isApproved: nextStatus === 'published' }
            : r
        )
      );
      showToast(nextStatus === 'published' ? 'Review approved & live!' : 'Review hidden from public.');
    } catch (err) {
      console.error('Error toggling review approval:', err);
    }
  };

  const handleToggleFeatured = async (review: Review) => {
    const nextFeatured = !review.isFeatured;
    try {
      await updateReviewModeration(business.id, review.id, {
        isFeatured: nextFeatured,
        ...(nextFeatured && review.status !== 'published'
          ? { status: 'published', isApproved: true }
          : {}),
      });
      setReviews((prev) =>
        prev.map((r) =>
          r.id === review.id
            ? {
                ...r,
                isFeatured: nextFeatured,
                ...(nextFeatured ? { status: 'published', isApproved: true } : {}),
              }
            : r
        )
      );
      showToast(nextFeatured ? 'Pinned to top as Featured!' : 'Removed from Featured.');
    } catch (err) {
      console.error('Error toggling featured:', err);
    }
  };

  const confirmDeleteReview = async () => {
    if (!reviewToDelete) return;
    try {
      setIsDeletingReview(true);
      await deleteReviewWithMedia(business.id, reviewToDelete);
      setReviews((prev) => prev.filter((r) => r.id !== reviewToDelete.id));
      setReviewToDelete(null);
      showToast('Review & media deleted.');
    } catch (err) {
      console.error('Error deleting review:', err);
    } finally {
      setIsDeletingReview(false);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim() || !manualComment.trim()) return;
    try {
      setIsSavingManual(true);
      await createReview(business.id, {
        pageSlug: business.slug,
        customerName: manualName.trim(),
        cityOrTag: manualCity.trim() || undefined,
        rating: manualRating,
        comment: manualComment.trim(),
        mediaType: 'text',
        status: 'published',
        isApproved: true,
        isVerifiedPurchase: false,
      });
      setIsAddModalOpen(false);
      setManualName('');
      setManualCity('');
      setManualComment('');
      setManualRating(5);
      await loadData();
      showToast('Manual testimonial added.');
    } catch (err) {
      console.error('Error adding manual review:', err);
    } finally {
      setIsSavingManual(false);
    }
  };

  const publishedReviews = useMemo(
    () =>
      reviews
        .filter((r) => r.status === 'published' || !r.status)
        .sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0)),
    [reviews]
  );

  const pendingCount = useMemo(
    () => reviews.filter((r) => r.status === 'pending').length,
    [reviews]
  );

  const avgRating =
    publishedReviews.length > 0
      ? (publishedReviews.reduce((sum, r) => sum + r.rating, 0) / publishedReviews.length).toFixed(1)
      : '0.0';

  const filteredReviews = useMemo(() => {
    const base = reviews.filter((r) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'pending') return r.status === 'pending';
      if (statusFilter === 'published') return r.status === 'published' || !r.status;
      if (statusFilter === 'hidden') return r.status === 'hidden';
      if (statusFilter === 'featured') return Boolean(r.isFeatured);
      return true;
    });
    return base.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0));
  }, [reviews, statusFilter]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pagebee.in';
  const embedBrandSlug = business.slug || business.id;
  const safeBrandLabel = String(business.name || 'Customer').replace(/["<>]/g, '').trim();
  const standaloneReviewsUrl = getModuleDeepUrl(business, 'reviews');
  const iframeEmbedSnippet = `<iframe src="${origin}/embed/reviews/${embedBrandSlug}?layout=${embedStyle}" style="width:100%;min-height:360px;border:0;border-radius:16px;overflow:hidden;" loading="lazy" title="${safeBrandLabel} Reviews"></iframe>\n<script>(function(){window.addEventListener("message",function(e){if(e.data&&e.data.type==="pagebee-embed-resize"&&e.data.slug==="${embedBrandSlug}"){var f=document.querySelector('iframe[src*="/embed/reviews/${embedBrandSlug}"]');if(f)f.style.height=Math.max(240,Number(e.data.height)||360)+"px";}});})();</script>`;
  const scriptEmbedSnippet = `<script src="${origin}/widget.js" data-brand="${embedBrandSlug}" data-theme="${embedStyle}" async></script>`;

  const handleCopySnippet = (type: 'iframe' | 'script', text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmbed(type);
    showToast(type === 'iframe' ? 'Responsive iframe embed copied!' : 'Widget script copied!');
    setTimeout(() => setCopiedEmbed(null), 2500);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-[var(--r12)] bg-[var(--g700)] text-white shadow-xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header & Top Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--t1)] font-heading">
            {isCreatorProfile(business) ? 'Voice, Video & Client Reviews' : 'Reviews, Voice Notes & Embed Widget'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--t2)] mt-0.5">
            Moderate text, voice note, and video reviews — and embed them on any external website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sub-Tabs */}
          <div className="bg-[var(--card)] p-1 rounded-[var(--r12)] border border-[var(--border)] shadow-[var(--shadow-xs)] flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMainTab('moderation')}
              className={`px-3 py-1.5 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                mainTab === 'moderation'
                  ? 'bg-[var(--g600)] text-white'
                  : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Reviews ({reviews.length})</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[10px] font-black">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMainTab('embed')}
              className={`px-3 py-1.5 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                mainTab === 'embed'
                  ? 'bg-[var(--g600)] text-white'
                  : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>&lt;/&gt; Embed Code</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="ds-btn-secondary min-h-[42px] px-3.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[var(--g600)]" />
            <span>Reviews QR</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="ds-btn-primary min-h-[42px] px-4 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Manual</span>
          </button>
        </div>
      </div>

      {/* Standalone Reviews Public URL Bar */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          <span className="font-extrabold text-[#0F172A] shrink-0">Standalone Reviews URL:</span>
          <span className="font-mono font-semibold text-[#14532D] truncate">{standaloneReviewsUrl}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(standaloneReviewsUrl);
              showToast('Standalone Reviews URL copied!');
            }}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#14532D]" />
            Copy URL
          </button>
          <a
            href={standaloneReviewsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#14532D]" />
            Open Live
          </a>
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            QR &amp; Standee
          </button>
        </div>
      </div>

      {/* Google My Business (GMB) 4★/5★ Review Booster */}
      <form
        onSubmit={handleSaveGmbUrl}
        className="p-4 sm:p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3 max-w-xl">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-black text-[var(--t1)]">
                Google My Business (GMB) Review Booster
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                4★–5★ Auto-Prompt
              </span>
            </div>
            <p className="text-[11px] text-[var(--t2)] mt-0.5 leading-relaxed">
              Customers who leave a 4★ or 5★ rating are invited to also post their review directly on your Google Maps listing.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-md">
          <input
            type="url"
            value={googleReviewUrl}
            onChange={(e) => setGoogleReviewUrl(e.target.value)}
            placeholder="https://g.page/r/your-business/review"
            className="flex-1 px-3 py-2 text-xs bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
          />
          <button
            type="submit"
            disabled={isSavingGmb}
            className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
          >
            {isSavingGmb && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save GMB Link</span>
          </button>
        </div>
      </form>

      {/* MODERATION VIEW */}
      {mainTab === 'moderation' && (
        <div className="space-y-4">
          {/* Stats + Filter Bar + Auto-Approve Toggle */}
          <div className="p-4 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${reviews.length})` },
                  { id: 'pending', label: `Pending (${pendingCount})` },
                  { id: 'published', label: `Approved (${publishedReviews.length})` },
                  { id: 'featured', label: `Featured (${reviews.filter((r) => r.isFeatured).length})` },
                  { id: 'hidden', label: `Hidden (${reviews.filter((r) => r.status === 'hidden').length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[var(--g100)] text-[var(--g700)] border border-[var(--g200)]'
                      : 'text-[var(--t2)] hover:bg-[var(--bg)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--t1)]">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{avgRating}</span>
                <span className="text-[var(--t3)] font-medium">avg</span>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[var(--t2)] cursor-pointer select-none">
                <span>Auto-Approve</span>
                <button
                  type="button"
                  onClick={handleToggleAutoApprove}
                  className={`w-10 h-5.5 rounded-full p-0.5 transition cursor-pointer ${
                    autoApprove ? 'bg-[var(--g600)]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                      autoApprove ? 'translate-x-4.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>
            </div>
          </div>

          {/* Reviews List */}
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] animate-pulse"
                />
              ))}
            </div>
          ) : filteredReviews.length > 0 ? (
            <div className="space-y-3">
              {filteredReviews.map((rev) => {
                const isLive = rev.status === 'published' || !rev.status;
                const isPending = rev.status === 'pending';

                return (
                  <div
                    key={rev.id}
                    className={`p-5 rounded-[var(--r16)] bg-[var(--card)] border shadow-[var(--shadow-xs)] space-y-3 transition ${
                      rev.isFeatured
                        ? 'border-amber-400 ring-1 ring-amber-200'
                        : isPending
                        ? 'border-amber-200 bg-amber-50/20'
                        : 'border-[var(--border)]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[var(--r12)] bg-[var(--g100)] text-[var(--g700)] font-black text-sm flex items-center justify-center shrink-0">
                          {rev.customerName.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-xs sm:text-sm font-black text-[var(--t1)]">
                              {rev.customerName}
                            </h4>
                            {rev.cityOrTag && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg)] text-[var(--t2)] border border-[var(--border)]">
                                {rev.cityOrTag}
                              </span>
                            )}
                            {rev.mediaType === 'audio' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <Mic className="w-3 h-3" /> Voice Note
                              </span>
                            )}
                            {rev.mediaType === 'video' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                                <Video className="w-3 h-3" /> Video
                              </span>
                            )}
                            {rev.isFeatured && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-300 text-slate-950">
                                <Award className="w-3 h-3" /> Featured
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <div className="flex items-center gap-0.5 text-amber-400">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] text-[var(--t3)]">
                              • {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Moderation Controls */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleToggleApproval(rev)}
                          className={`px-2.5 py-1.5 rounded-[var(--r8)] border transition flex items-center gap-1.5 text-[11px] font-bold cursor-pointer ${
                            isLive
                              ? 'bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)] hover:bg-[var(--g200)]'
                              : isPending
                              ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                              : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {isLive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{isLive ? 'Approved' : isPending ? 'Approve Now' : 'Hidden'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(rev)}
                          className={`px-2.5 py-1.5 rounded-[var(--r8)] border transition flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                            rev.isFeatured
                              ? 'bg-amber-300 text-slate-950 border-amber-400'
                              : 'bg-[var(--bg)] text-[var(--t2)] border-[var(--border)] hover:text-amber-700'
                          }`}
                          title="Pin review on top"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{rev.isFeatured ? 'Pinned' : 'Feature'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setReviewToDelete(rev)}
                          className="p-1.5 rounded-[var(--r8)] text-[var(--t3)] hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                          title="Delete review & media"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Playable Audio / Video Player */}
                    {rev.mediaType === 'audio' && rev.mediaUrl && (
                      <div className="sm:pl-13">
                        <div className="p-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-center gap-3 max-w-md">
                          <div className="w-8 h-8 rounded-full bg-[var(--g600)] text-white flex items-center justify-center shrink-0">
                            <Mic className="w-4 h-4" />
                          </div>
                          <audio controls preload="metadata" src={rev.mediaUrl} className="w-full h-9" />
                        </div>
                      </div>
                    )}

                    {rev.mediaType === 'video' && rev.mediaUrl && (
                      <div className="sm:pl-13">
                        <video
                          controls
                          playsInline
                          preload="metadata"
                          src={rev.mediaUrl}
                          className="w-full max-w-sm max-h-56 rounded-xl bg-slate-950 border border-[var(--border)]"
                        />
                      </div>
                    )}

                    {/* Comment */}
                    {rev.comment && (
                      <p className="text-xs text-[var(--t2)] leading-relaxed sm:pl-13">{rev.comment}</p>
                    )}

                    {/* Reply */}
                    {rev.reply && (
                      <div className="sm:ml-13 p-3 rounded-[var(--r12)] bg-[var(--g50)] border border-[var(--g200)] text-xs text-[var(--t1)] space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-[var(--g700)]">
                          <CornerDownRight className="w-3.5 h-3.5 text-[var(--g600)]" />
                          <span>Response from {business.name}:</span>
                        </div>
                        <p className="pl-5 text-[var(--t2)]">{rev.reply}</p>
                      </div>
                    )}

                    {!rev.reply && replyingReviewId !== rev.id && (
                      <div className="sm:pl-13 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingReviewId(rev.id);
                            setReplyText('');
                          }}
                          className="text-xs font-bold text-[var(--g600)] hover:text-[var(--g700)] flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Reply to Customer</span>
                        </button>
                      </div>
                    )}

                    {replyingReviewId === rev.id && (
                      <div className="sm:ml-13 p-3 bg-[var(--bg)] rounded-[var(--r12)] border border-[var(--border)] space-y-2">
                        <textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a polite public response..."
                          rows={2}
                          className="w-full p-2.5 text-xs bg-[var(--card)] border border-[var(--border)] rounded-[var(--r8)] text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingReviewId(null)}
                            className="px-3 py-1.5 text-xs font-bold text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isSubmittingReply || !replyText.trim()}
                            onClick={() => handleSendReply(rev.id)}
                            className="ds-btn-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            {isSubmittingReply ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>Post Reply</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center bg-[var(--card)] rounded-[var(--r16)] border border-dashed border-[var(--border)] space-y-3">
              <div className="w-12 h-12 rounded-[var(--r12)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center mx-auto">
                <Star className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[var(--t1)] font-heading">No Reviews in This View</h3>
              <p className="text-xs text-[var(--t2)] max-w-sm mx-auto">
                Share your Reviews QR code so customers can submit text, 15s voice notes, or short video reviews.
              </p>
            </div>
          )}
        </div>
      )}

      {/* EMBED ON YOUR WEBSITE TAB */}
      {mainTab === 'embed' && (
        <div className="space-y-5">
          <div className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5">
            <div>
              <h3 className="text-base font-black text-[var(--t1)] font-heading">
                Embed Approved Reviews on Your Website
              </h3>
              <p className="text-xs text-[var(--t2)] mt-1">
                Paste one line of code into Shopify, WordPress, Wix, Framer, or any HTML site to display your live approved text, voice, and video reviews.
              </p>
            </div>

            {/* 4 Style Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  {
                    id: 'grid',
                    title: 'Wall Grid',
                    desc: 'Clean multi-column testimonials wall',
                    icon: LayoutGrid,
                  },
                  {
                    id: 'carousel',
                    title: 'Horizontal Carousel',
                    desc: 'Swipeable review cards strip',
                    icon: GalleryHorizontalEnd,
                  },
                  {
                    id: 'masonry',
                    title: 'Wall-of-Love Masonry',
                    desc: 'Editorial staggered multi-height cards',
                    icon: Columns3,
                  },
                  {
                    id: 'badge',
                    title: 'Floating Trust Badge',
                    desc: 'Verified rating pill & compact drawer',
                    icon: BadgeCheck,
                  },
                ] as const
              ).map((styleOpt) => {
                const Icon = styleOpt.icon;
                const active = embedStyle === styleOpt.id;
                return (
                  <button
                    key={styleOpt.id}
                    type="button"
                    onClick={() => handleSelectEmbedLayout(styleOpt.id)}
                    className={`p-4 rounded-[var(--r12)] border text-left transition cursor-pointer space-y-1.5 ${
                      active
                        ? 'bg-[var(--g50)] border-[var(--g600)] ring-2 ring-[var(--g200)]'
                        : 'bg-[var(--bg)] border-[var(--border)] hover:border-[var(--g400)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${active ? 'text-[var(--g700)]' : 'text-[var(--t3)]'}`} />
                      <span className="text-xs font-black text-[var(--t1)]">{styleOpt.title}</span>
                    </div>
                    <p className="text-[11px] text-[var(--t2)]">{styleOpt.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Copyable Snippets: Responsive Iframe (Recommended) + Native Script */}
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--t2)]">
                      1. Responsive Auto-Resize Iframe Embed (WordPress, Shopify, Wix, HTML)
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopySnippet('iframe', iframeEmbedSnippet)}
                    className="px-3.5 py-1.5 rounded-lg bg-[var(--g600)] hover:bg-[var(--g700)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedEmbed === 'iframe' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEmbed === 'iframe' ? 'Copied!' : 'Copy Iframe'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs font-mono overflow-x-auto border border-slate-800 whitespace-pre-wrap break-all">
                  <code>{iframeEmbedSnippet}</code>
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--t2)]">
                    2. Native Script Widget (Ideal for Floating Badge &amp; Inline Injection)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopySnippet('script', scriptEmbedSnippet)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedEmbed === 'script' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEmbed === 'script' ? 'Copied!' : 'Copy Script'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-slate-950 text-sky-300 text-xs font-mono overflow-x-auto border border-slate-800">
                  <code>{scriptEmbedSnippet}</code>
                </pre>
              </div>
            </div>

            {/* Live Widget Preview */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--t2)]">
                  Live Preview ({embedStyle.toUpperCase()} • {publishedReviews.length} approved reviews)
                </span>
                <a
                  href={`${origin}/embed/reviews/${embedBrandSlug}?layout=${embedStyle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-[#14532D] hover:underline inline-flex items-center gap-1"
                >
                  <span>Preview Raw Embed</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 relative min-h-[180px]">
                {embedStyle === 'badge' ? (
                  <div className="flex flex-col items-end justify-end min-h-[140px] gap-3">
                    <div className="w-full max-w-xs p-3.5 rounded-2xl bg-white border border-slate-200 shadow-lg space-y-2">
                      <div className="text-xs font-black text-slate-900">{business.name} Reviews</div>
                      {publishedReviews.slice(0, 2).map((rev) => (
                        <div key={rev.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                          <div className="flex items-center justify-between font-bold text-slate-900">
                            <span>{rev.customerName}</span>
                            <span className="text-amber-500">{'★'.repeat(rev.rating)}</span>
                          </div>
                          <p className="text-slate-600 line-clamp-2 mt-0.5">{rev.comment}</p>
                        </div>
                      ))}
                      {publishedReviews.length === 0 && (
                        <p className="text-[11px] text-slate-500">Approve at least 1 review to populate the drawer.</p>
                      )}
                    </div>
                    <div className="px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-xl inline-flex items-center gap-2">
                      <span className="text-amber-300">★ {avgRating}</span>
                      <span>{publishedReviews.length} Verified Reviews</span>
                    </div>
                  </div>
                ) : (
                  <div
                    className={
                      embedStyle === 'carousel'
                        ? 'flex gap-3 overflow-x-auto pb-2'
                        : embedStyle === 'masonry'
                        ? 'columns-1 sm:columns-2 lg:columns-3 gap-3 space-y-3'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                    }
                  >
                    {publishedReviews.length === 0 ? (
                      <div className="col-span-full text-center py-8 text-xs text-slate-500">
                        Approve reviews in the moderation tab to preview your live embed wall.
                      </div>
                    ) : (
                      publishedReviews.slice(0, 6).map((rev) => (
                        <div
                          key={rev.id}
                          className={`p-4 rounded-2xl bg-white border shadow-2xs space-y-2 ${
                            rev.isFeatured ? 'border-emerald-500' : 'border-slate-200'
                          } ${embedStyle === 'carousel' ? 'min-w-[240px] max-w-[260px] shrink-0' : ''} ${
                            embedStyle === 'masonry' ? 'break-inside-avoid' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-slate-900">{rev.customerName}</div>
                              {rev.cityOrTag && (
                                <div className="text-[10px] text-slate-500">{rev.cityOrTag}</div>
                              )}
                            </div>
                            <span className="text-xs text-amber-500 font-bold">
                              {'★'.repeat(rev.rating)}
                            </span>
                          </div>
                          {rev.mediaType === 'audio' && rev.mediaUrl && (
                            <audio controls src={rev.mediaUrl} className="w-full h-8" />
                          )}
                          {rev.mediaType === 'video' && rev.mediaUrl && (
                            <video controls playsInline src={rev.mediaUrl} className="w-full max-h-32 rounded-lg bg-slate-900" />
                          )}
                          <p className={`text-xs text-slate-600 ${embedStyle === 'masonry' ? '' : 'line-clamp-3'}`}>{rev.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reviews QR Code Modal */}
      {isQrModalOpen && (
        <ModuleQrModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          title="Customer Reviews & Voice Feedback"
          subtitle={`Let customers scan and leave a 5-star text, voice note, or video review for ${business.name}.`}
          badge="Standalone Reviews Module"
          url={standaloneReviewsUrl}
          businessName={business.name}
          logoUrl={business.logo || business.profileImage}
          accentColor="emerald"
        />
      )}

      {/* Add Manual Review Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-[var(--card)] rounded-[var(--r16)] p-6 shadow-2xl border border-[var(--border)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h4 className="text-sm font-black text-[var(--t1)] font-heading">
                Add Client Testimonial / Review
              </h4>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-[var(--r8)] text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddManual} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[var(--t1)] block mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Customer name"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] text-[var(--t1)] rounded-[var(--r8)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[var(--t1)] block mb-1">City / Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={manualCity}
                    onChange={(e) => setManualCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] text-[var(--t1)] rounded-[var(--r8)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--t1)] block mb-1">Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setManualRating(star)}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= manualRating ? 'text-amber-400 fill-amber-400' : 'text-[var(--border)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--t1)] block mb-1">Feedback *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Paste the customer testimonial here..."
                  value={manualComment}
                  onChange={(e) => setManualComment(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] text-[var(--t1)] rounded-[var(--r8)]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-[var(--t2)] text-xs font-bold rounded-[var(--r8)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingManual}
                  className="ds-btn-primary px-6 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  {isSavingManual && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Review</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Review Confirmation Modal */}
      <ConfirmActionModal
        isOpen={!!reviewToDelete}
        title="Delete Review?"
        message={`Are you sure you want to permanently delete this review from "${reviewToDelete?.customerName || 'Customer'}"? Any attached audio or video file will also be removed.`}
        confirmText="Delete Review"
        cancelText="Keep Review"
        isDestructive={true}
        isLoading={isDeletingReview}
        onConfirm={confirmDeleteReview}
        onCancel={() => setReviewToDelete(null)}
      />
    </div>
  );
};
