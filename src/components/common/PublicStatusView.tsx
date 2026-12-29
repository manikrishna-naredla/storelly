import React, { useState } from 'react';
import {
  Globe,
  Home,
  ArrowLeft,
  Store,
  Sparkles,
  Briefcase,
  Loader2,
  Rocket,
  Lock,
} from 'lucide-react';
import type { BusinessProfile } from '../../types';
import { PublicAvailabilityStatus } from '../../utils/publicAvailability';
import { CanonicalPublicView } from '../../utils/publicRouteResolver';
import { updateBusinessProfile } from '../../services/firebaseService';
import { useAuth } from '../../context/AuthContext';

interface PublicStatusViewProps {
  status: PublicAvailabilityStatus;
  title: string;
  message: string;
  helperNote?: string;
  requestedSlug?: string | null;
  targetView?: CanonicalPublicView;
  business?: BusinessProfile | null;
  isExplicitPreview?: boolean;
  onBackToDashboard?: () => void;
  onRetry?: () => void;
  onGoToHome?: () => void;
}

export const PublicStatusView: React.FC<PublicStatusViewProps> = ({
  status,
  title,
  message,
  targetView,
  business,
  isExplicitPreview = false,
  onBackToDashboard,
  onRetry,
  onGoToHome,
}) => {
  const { authLoading, resolved, currentUser } = useAuth();
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const authReady = !authLoading && resolved;
  const isVerifiedOwner = Boolean(
    authReady &&
      currentUser?.uid &&
      business?.ownerId &&
      currentUser.uid === business.ownerId &&
      business.status !== 'deleted'
  );

  const isNotFound = status === 'NOT_FOUND' || status === 'DELETED';
  const showOwnerDraftUi = isVerifiedOwner && !isNotFound;

  const handleGoHome = () => {
    if (onGoToHome) {
      onGoToHome();
    } else {
      window.location.href = '/';
    }
  };

  const handlePublishNow = async () => {
    if (!business?.id || !isVerifiedOwner) return;
    setIsPublishing(true);
    setPublishError(null);
    try {
      const updatedCreatorConfig = business.creatorModulesConfig
        ? Object.fromEntries(
            Object.entries(business.creatorModulesConfig).map(([k, v]: [string, any]) => [
              k,
              v?.enabled ? { ...v, published: true, updatedAt: Date.now() } : v,
            ])
          )
        : undefined;

      await updateBusinessProfile(business.id, {
        status: 'active',
        publicProfileStatus: 'published',
        isPublished: true,
        storefrontActive: true,
        ...(updatedCreatorConfig
          ? {
              creatorModulesConfig: updatedCreatorConfig,
              moduleStates: updatedCreatorConfig,
            }
          : {}),
      });

      if (onRetry) {
        onRetry();
      } else {
        window.location.reload();
      }
    } catch (err: any) {
      setPublishError(err?.message || 'Could not publish right now. Please try again.');
    } finally {
      setIsPublishing(false);
    }
  };

  const renderIcon = () => {
    if (showOwnerDraftUi) return <Rocket className="w-7 h-7 text-[#14532D]" />;
    if (isNotFound) {
      if (targetView === 'bio') return <Sparkles className="w-7 h-7 text-slate-400" />;
      if (targetView === 'portfolio') return <Briefcase className="w-7 h-7 text-slate-400" />;
      return <Store className="w-7 h-7 text-slate-400" />;
    }
    return <Lock className="w-7 h-7 text-slate-400" />;
  };

  const headingText = showOwnerDraftUi
    ? 'Your page is currently in Draft mode'
    : isNotFound
    ? 'Page not found'
    : 'This page is currently private or offline';

  const bodyText = showOwnerDraftUi
    ? 'Visitors cannot view this page yet. Publish it live with one click so your shareable link works immediately.'
    : isNotFound
    ? "We couldn't find a public PageBee.in page at this address. Please check the link and try again."
    : 'This page is temporarily offline. Please check back later.';

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#0F172A] flex flex-col justify-between font-sans">
      {showOwnerDraftUi && (isExplicitPreview || onBackToDashboard) && (
        <aside
          aria-label="Owner draft notice"
          className="bg-amber-50 border-b border-amber-200 text-amber-950 px-4 py-2.5 flex items-center justify-between text-xs sticky top-0 z-50"
        >
          <span className="font-semibold">
            Draft Mode — only you (the verified owner) can see these controls.
          </span>
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 font-semibold rounded-lg transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Open Editor
            </button>
          )}
        </aside>
      )}

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <main className="max-w-md w-full bg-white border border-slate-200/90 rounded-3xl p-7 sm:p-8 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
            {renderIcon()}
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              {headingText}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {bodyText || message}
            </p>
            {title && showOwnerDraftUi && (
              <p className="text-xs text-slate-500 pt-1">{title}</p>
            )}
          </div>

          {publishError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {publishError}
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-2">
            {showOwnerDraftUi && (
              <button
                type="button"
                disabled={isPublishing}
                onClick={handlePublishNow}
                className="w-full min-h-[46px] py-3 px-4 bg-[#14532D] hover:bg-[#166534] text-white font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isPublishing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Globe className="w-4 h-4" />
                )}
                {isPublishing ? 'Publishing your page live...' : 'Publish Page Live Now'}
              </button>
            )}

            {showOwnerDraftUi && onBackToDashboard && (
              <button
                type="button"
                onClick={onBackToDashboard}
                className="w-full min-h-[44px] py-2.5 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-[#0F172A] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Edit This Page
              </button>
            )}

            <button
              type="button"
              onClick={handleGoHome}
              className="w-full min-h-[44px] py-2.5 px-4 bg-[#0F172A] hover:bg-slate-800 text-white font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Back to PageBee.in
            </button>
          </div>
        </main>
      </div>

      <footer className="py-5 text-center text-xs text-slate-400">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleGoHome();
          }}
          className="font-semibold text-slate-600 hover:text-[#14532D] transition"
        >
          PageBee.in
        </a>
      </footer>
    </div>
  );
};
