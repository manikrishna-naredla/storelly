import React, { Suspense } from 'react';
import { BusinessProfile } from '../../types';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { PublicPageSkeleton, DashboardShellSkeleton } from './DashboardSkeleton';
import { PublicStatusView } from './PublicStatusView';
import { PublicModuleUnavailableView } from './PublicModuleUnavailableView';
import { evaluatePublicAvailability } from '../../utils/publicAvailability';
import { CanonicalPublicView } from '../../utils/publicRouteResolver';
import { isCreatorProfile } from '../../utils/profileHelper';
import { detectSingleFocusModule } from '../../utils/sectionVisibility';
import { useAuth } from '../../context/AuthContext';

const StorefrontView = lazyWithRetry(() => import('../storefront/StorefrontView').then(m => ({ default: m.StorefrontView })));
const BioProfileView = lazyWithRetry(() => import('../biolink/BioProfileView').then(m => ({ default: m.BioProfileView })));
const StandalonePortfolioView = lazyWithRetry(() => import('../portfolio/StandalonePortfolioView').then(m => ({ default: m.StandalonePortfolioView })));
const StandaloneTrustCardView = lazyWithRetry(() => import('./StandaloneTrustCardView').then(m => ({ default: m.StandaloneTrustCardView })));
const StandaloneConsultationView = lazyWithRetry(() => import('../consultation/StandaloneConsultationView').then(m => ({ default: m.StandaloneConsultationView })));
const StandaloneEventsView = lazyWithRetry(() => import('../events/StandaloneEventsView').then(m => ({ default: m.StandaloneEventsView })));
const StandaloneQuoteView = lazyWithRetry(() => import('../quotes/StandaloneQuoteView').then(m => ({ default: m.StandaloneQuoteView })));
const StandaloneReviewsView = lazyWithRetry(() => import('../reviews/StandaloneReviewsView').then(m => ({ default: m.StandaloneReviewsView })));
const StandaloneDigitalStoreView = lazyWithRetry(() => import('../digital/StandaloneDigitalStoreView').then(m => ({ default: m.StandaloneDigitalStoreView })));
const StandaloneAffiliateView = lazyWithRetry(() => import('../affiliate/StandaloneAffiliateView').then(m => ({ default: m.StandaloneAffiliateView })));
const StampCardView = lazyWithRetry(() => import('../storefront/StampCardView').then(m => ({ default: m.StampCardView })));
const CounterHubView = lazyWithRetry(() => import('../storefront/CounterHubView').then(m => ({ default: m.CounterHubView })));
const StandaloneOffersView = lazyWithRetry(() => import('../storefront/StandaloneOffersView').then(m => ({ default: m.StandaloneOffersView })));
const StandaloneReelFinderView = lazyWithRetry(() => import('../storefront/StandaloneReelFinderView').then(m => ({ default: m.StandaloneReelFinderView })));
const StandaloneVipClubView = lazyWithRetry(() => import('../storefront/StandaloneVipClubView').then(m => ({ default: m.StandaloneVipClubView })));
const StandalonePassesView = lazyWithRetry(() => import('../storefront/StandalonePassesView').then(m => ({ default: m.StandalonePassesView })));
const StandaloneFormView = lazyWithRetry(() => import('../storefront/StandaloneFormView').then(m => ({ default: m.StandaloneFormView })));
const StandaloneRateCardView = lazyWithRetry(() => import('../storefront/StandaloneRateCardView').then(m => ({ default: m.StandaloneRateCardView })));
const ToolSeoLandingView = lazyWithRetry(() => import('../seo/ToolSeoLandingView').then(m => ({ default: m.ToolSeoLandingView })));
const SpecializedPublicPageView = lazyWithRetry(() => import('../specialized/SpecializedPublicPageView').then(m => ({ default: m.SpecializedPublicPageView })));
import { getSeoToolBySlug } from '../../data/seoToolsCatalog';

interface ViewRouterProps {
  viewMode:
    | 'dashboard'
    | 'storefront'
    | 'store'
    | 'portfolio'
    | 'biolink'
    | 'bio'
    | 'card'
    | 'consultations'
    | 'events'
    | 'quotes'
    | 'reviews'
    | 'recommendations'
    | 'affiliate'
    | 'offers'
    | 'reels'
    | 'vip'
    | 'stamp'
    | 'hub'
    | 'passes'
    | 'form'
    | 'menu'
    | 'tool_seo';
  toolSlug?: string | null;
  onCreateFromTool?: (intent: string) => void;
  onNavigateTool?: (slug: string) => void;
  onNavigateHome?: () => void;
  targetBusiness?: BusinessProfile | null;
  isOwner?: boolean;
  isExplicitPreview?: boolean;
  initialCategory?: string;
  formSlug?: string;
  onBackToDashboard?: () => void;
  onOpenStorefront?: (slug: string, path: string) => void;
  onOpenDigitalCard?: () => void;
  children?: React.ReactNode;
}

export const StrictBusinessVerificationGuard: React.FC<{
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ children, fallback }) => {
  const { authLoading, businessLoading, businessesLoaded, currentUser, resolved } = useAuth();

  // Block rendering until auth is initialized and business ownership lookup is completed
  if (authLoading || (currentUser && businessLoading) || (currentUser && !businessesLoaded) || !resolved) {
    if (fallback) return <>{fallback}</>;
    return <DashboardShellSkeleton />;
  }

  return <>{children}</>;
};

export const ViewRouter: React.FC<ViewRouterProps> = ({
  viewMode,
  toolSlug,
  onCreateFromTool,
  onNavigateTool,
  onNavigateHome,
  targetBusiness,
  isOwner = false,
  isExplicitPreview = false,
  initialCategory,
  formSlug,
  onBackToDashboard,
  onOpenStorefront,
  onOpenDigitalCard,
  children,
}) => {
  const { authLoading, businessLoading, currentUser, businessesLoaded, resolved } = useAuth();

  // Dedicated high-intent SEO service pages (/tools/:toolSlug)
  if (viewMode === 'tool_seo') {
    const matchedTool = getSeoToolBySlug(toolSlug);
    if (matchedTool) {
      return (
        <Suspense fallback={<PublicPageSkeleton />}>
          <ToolSeoLandingView
            tool={matchedTool}
            onCreateFree={(intent) => {
              if (onCreateFromTool) {
                onCreateFromTool(intent);
              } else {
                window.location.href = `/?intent=${encodeURIComponent(intent)}`;
              }
            }}
            onNavigateTool={(slug) => {
              if (onNavigateTool) {
                onNavigateTool(slug);
              } else {
                window.location.href = `/tools/${encodeURIComponent(slug)}`;
              }
            }}
            onNavigateHome={() => {
              if (onNavigateHome) {
                onNavigateHome();
              } else {
                window.location.href = '/';
              }
            }}
          />
        </Suspense>
      );
    }
  }

  // If in dashboard view or targetBusiness not yet resolved, verify auth state first
  if (viewMode === 'dashboard') {
    if (authLoading || (currentUser && businessLoading) || (currentUser && !businessesLoaded) || !resolved) {
      return <DashboardShellSkeleton />;
    }
    return <>{children}</>;
  }

  if (!targetBusiness) {
    return <PublicPageSkeleton />;
  }

  // Enforce preview separation: owner preview controls ONLY show when auth is fully resolved, authenticated owner matches business.ownerId, and business is not deleted
  const authReady = !authLoading && resolved;
  const strictVerifiedOwner = Boolean(
    authReady &&
      currentUser?.uid &&
      targetBusiness.ownerId &&
      currentUser.uid === targetBusiness.ownerId &&
      targetBusiness.status !== 'deleted'
  );
  const activePreview = Boolean(isExplicitPreview && isOwner && strictVerifiedOwner);

  // Normalize canonical target view
  const canonicalTargetView: CanonicalPublicView =
    viewMode === 'biolink' || viewMode === 'bio'
      ? 'bio'
      : viewMode === 'portfolio'
      ? 'portfolio'
      : viewMode === 'card'
      ? 'card'
      : viewMode === 'consultations'
      ? 'consultations'
      : viewMode === 'events'
      ? 'events'
      : viewMode === 'quotes'
      ? 'quotes'
      : viewMode === 'reviews'
      ? 'reviews'
      : viewMode === 'recommendations' || viewMode === 'affiliate'
      ? 'recommendations'
      : viewMode === 'offers'
      ? 'offers'
      : viewMode === 'reels'
      ? 'reels'
      : viewMode === 'vip'
      ? 'vip'
      : viewMode === 'stamp'
      ? 'stamp'
      : viewMode === 'hub'
      ? 'hub'
      : viewMode === 'passes'
      ? 'passes'
      : viewMode === 'form'
      ? 'form'
      : viewMode === 'menu'
      ? 'menu'
      : 'store';

  // Dedicated 6 Specialized Template Public Page (prevents generic Portfolio/Store dump)
  // Allow user's explicit publicPageConfig choice (e.g. switching to Bio Links) to override safely
  const isExplicitOtherPublicChoice =
    canonicalTargetView === 'bio' &&
    (targetBusiness.publicPageConfig?.mode === 'bio_selected' ||
      (targetBusiness.publicPageConfig?.mode === 'single_module' &&
        targetBusiness.publicPageConfig.selectedSingleModule === 'bio'));

  if (
    targetBusiness.specializedTemplate &&
    !isExplicitOtherPublicChoice &&
    (canonicalTargetView === 'store' ||
      canonicalTargetView === 'bio' ||
      canonicalTargetView === 'portfolio')
  ) {
    const specializedAvail = evaluatePublicAvailability(targetBusiness, 'store', activePreview);
    if (!specializedAvail.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={specializedAvail.status}
          title={specializedAvail.title}
          message={specializedAvail.message}
          helperNote={specializedAvail.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="store"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }
    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <SpecializedPublicPageView
          business={targetBusiness}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 1. Universal Bio Link View
  if (canonicalTargetView === 'bio') {
    const result = evaluatePublicAvailability(targetBusiness, 'bio', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="bio"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <BioProfileView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onOpenStorefront={
            onOpenStorefront
              ? () => onOpenStorefront(targetBusiness.slug, `/store/${targetBusiness.slug}`)
              : undefined
          }
        />
      </Suspense>
    );
  }

  // 2. Professional Portfolio View
  if (canonicalTargetView === 'portfolio') {
    const result = evaluatePublicAvailability(targetBusiness, 'portfolio', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="portfolio"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandalonePortfolioView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 3. Digital Trust Card View
  if (canonicalTargetView === 'card') {
    const result = evaluatePublicAvailability(targetBusiness, 'card', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="card"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneTrustCardView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onOpenStorefront={
            onOpenStorefront
              ? () => onOpenStorefront(targetBusiness.slug, `/store/${targetBusiness.slug}`)
              : undefined
          }
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 4. 1:1 Consultations & Mentorship View
  if (canonicalTargetView === 'consultations') {
    const result = evaluatePublicAvailability(targetBusiness, 'consultations', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="consultations"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneConsultationView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 5. Events, Workshops & Webinars View
  if (canonicalTargetView === 'events') {
    const result = evaluatePublicAvailability(targetBusiness, 'events', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="events"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneEventsView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 6. Custom Project Quotes View
  if (canonicalTargetView === 'quotes') {
    const result = evaluatePublicAvailability(targetBusiness, 'quotes', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="quotes"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneQuoteView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 7. Client Reviews & Testimonials View
  if (canonicalTargetView === 'reviews') {
    const result = evaluatePublicAvailability(targetBusiness, 'reviews', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="reviews"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneReviewsView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 8. Affiliate & Recommended Products View
  if (canonicalTargetView === 'recommendations') {
    const result = evaluatePublicAvailability(targetBusiness, 'recommendations', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
          business={targetBusiness}
          status={result.status}
          title={result.title}
          message={result.message}
          helperNote={result.helperNote}
          requestedSlug={targetBusiness.slug}
          targetView="recommendations"
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={() => { window.location.reload(); }}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneAffiliateView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // 8b. Standalone Offers & Gift Passes View (/{slug}/offers)
  if (canonicalTargetView === 'offers') {
    const result = evaluatePublicAvailability(targetBusiness, 'offers', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="offers"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneOffersView
          business={targetBusiness}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8c. Standalone Reel Code Finder View (/{slug}/reels)
  if (canonicalTargetView === 'reels') {
    const result = evaluatePublicAvailability(targetBusiness, 'reels', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="reels"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneReelFinderView
          business={targetBusiness}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8d. Standalone VIP Offer Club View (/{slug}/vip)
  if (canonicalTargetView === 'vip') {
    const result = evaluatePublicAvailability(targetBusiness, 'vip', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="vip"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneVipClubView
          business={targetBusiness}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8e. Digital Stamp Card View (/{slug}/stamp)
  if (canonicalTargetView === 'stamp') {
    const result = evaluatePublicAvailability(targetBusiness, 'stamp', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="stamp"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StampCardView
          business={targetBusiness}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8f. 1-Scan Smart Counter Hub View (/{slug}/hub)
  if (canonicalTargetView === 'hub') {
    const result = evaluatePublicAvailability(targetBusiness, 'hub', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="hub"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <CounterHubView
          business={targetBusiness}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8g. Standalone Membership Passes & QR Check-In View (/{slug}/passes)
  if (canonicalTargetView === 'passes') {
    const result = evaluatePublicAvailability(targetBusiness, 'passes', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="passes"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandalonePassesView
          business={targetBusiness}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8h. Standalone Custom Enquiry & Collab Form View (/{slug}/form/{formSlug})
  if (canonicalTargetView === 'form') {
    const result = evaluatePublicAvailability(targetBusiness, 'form', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="form"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneFormView
          business={targetBusiness}
          formSlug={formSlug}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 8i. Standalone Digital Rate Card & Price List View (/{slug}/menu)
  if (canonicalTargetView === 'menu') {
    const result = evaluatePublicAvailability(targetBusiness, 'menu', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicModuleUnavailableView
          business={targetBusiness}
          moduleType="menu"
          title={result.title}
          message={result.message}
          isExplicitPreview={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      );
    }

    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneRateCardView
          business={targetBusiness}
          isOwner={activePreview}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        />
      </Suspense>
    );
  }

  // 9. Digital Store View (For Creators) OR Commerce Storefront View (For Vendors)
  const isCreator = isCreatorProfile(targetBusiness);
  const result = evaluatePublicAvailability(targetBusiness, 'store', activePreview);
  if (!result.isAvailable) {
    return (
      <PublicStatusView
        status={result.status}
        title={result.title}
        message={result.message}
        helperNote={result.helperNote}
        requestedSlug={targetBusiness.slug}
        targetView="store"
        isExplicitPreview={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        onGoToHome={() => { window.location.href = '/'; }}
        onRetry={() => { window.location.reload(); }}
      />
    );
  }

  const explicitStorefrontMode =
    targetBusiness.publicPageConfig?.selectedSingleModule === 'storefront' ||
    (Array.isArray(targetBusiness.enabledModules) &&
      targetBusiness.enabledModules.includes('storefront') &&
      !targetBusiness.enabledModules.includes('digital_products'));

  const singleFocusDigitalOnly =
    (targetBusiness.publicPageConfig?.mode === 'single_module' &&
      targetBusiness.publicPageConfig.selectedSingleModule === 'digital_products') ||
    (targetBusiness.pageMode === 'single_focus' &&
      Boolean(detectSingleFocusModule(targetBusiness)?.digitalOnly));

  if ((isCreator && !explicitStorefrontMode) || singleFocusDigitalOnly) {
    return (
      <Suspense fallback={<PublicPageSkeleton />}>
        <StandaloneDigitalStoreView
          business={targetBusiness}
          onBackToDashboard={activePreview ? onBackToDashboard : undefined}
          isOwner={activePreview}
        />
      </Suspense>
    );
  }

  // Vendor Commerce Storefront (Retail, Restaurant, Bakery, Hotel, Rental, etc.)
  return (
    <Suspense fallback={<PublicPageSkeleton />}>
      <StorefrontView
        business={targetBusiness}
        initialView="store"
        initialCategory={initialCategory}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        onOpenDigitalCard={onOpenDigitalCard}
      />
    </Suspense>
  );
};
