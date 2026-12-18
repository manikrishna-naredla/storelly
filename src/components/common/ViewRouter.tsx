import React from 'react';
import { BusinessProfile } from '../../types';
import { StorefrontView } from '../storefront/StorefrontView';
import { BioProfileView } from '../biolink/BioProfileView';
import { StandalonePortfolioView } from '../portfolio/StandalonePortfolioView';
import { StandaloneTrustCardView } from './StandaloneTrustCardView';
import { StandaloneConsultationView } from '../consultation/StandaloneConsultationView';
import { StandaloneEventsView } from '../events/StandaloneEventsView';
import { StandaloneQuoteView } from '../quotes/StandaloneQuoteView';
import { StandaloneReviewsView } from '../reviews/StandaloneReviewsView';
import { StandaloneDigitalStoreView } from '../digital/StandaloneDigitalStoreView';
import { StandaloneAffiliateView } from '../affiliate/StandaloneAffiliateView';
import { StampCardView } from '../storefront/StampCardView';
import { CounterHubView } from '../storefront/CounterHubView';
import { StandaloneOffersView } from '../storefront/StandaloneOffersView';
import { StandaloneReelFinderView } from '../storefront/StandaloneReelFinderView';
import { StandaloneVipClubView } from '../storefront/StandaloneVipClubView';
import { StandalonePassesView } from '../storefront/StandalonePassesView';
import { StandaloneFormView } from '../storefront/StandaloneFormView';
import { StandaloneRateCardView } from '../storefront/StandaloneRateCardView';
import { PublicStatusView } from './PublicStatusView';
import { PublicModuleUnavailableView } from './PublicModuleUnavailableView';
import { evaluatePublicAvailability } from '../../utils/publicAvailability';
import { CanonicalPublicView } from '../../utils/publicRouteResolver';
import { isCreatorProfile } from '../../utils/profileHelper';
import { detectSingleFocusModule } from '../../utils/sectionVisibility';
import { useAuth } from '../../context/AuthContext';
import { StorellyLogo } from './StorellyLogo';
import { Loader2 } from 'lucide-react';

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
    | 'menu';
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
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 overflow-hidden">
        <div className="flex flex-col items-center gap-4">
          <StorellyLogo size="xl" badge="OS" />
          <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export const ViewRouter: React.FC<ViewRouterProps> = ({
  viewMode,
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

  // If in dashboard view or targetBusiness not yet resolved, verify auth state first
  if (viewMode === 'dashboard') {
    if (authLoading || (currentUser && businessLoading) || (currentUser && !businessesLoaded) || !resolved) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center p-6 overflow-hidden">
          <StorellyLogo size="xl" badge="HUB" />
        </div>
      );
    }
    return <>{children}</>;
  }

  if (!targetBusiness) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 overflow-hidden">
        <StorellyLogo size="xl" />
      </div>
    );
  }

  // Enforce preview separation: owner preview controls ONLY show when isExplicitPreview is true, authenticated owner is verified, and business is not deleted
  const activePreview = Boolean(
    isExplicitPreview &&
    isOwner &&
    targetBusiness.status !== 'deleted'
  );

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

  // 1. Universal Bio Link View
  if (canonicalTargetView === 'bio') {
    const result = evaluatePublicAvailability(targetBusiness, 'bio', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <BioProfileView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        onOpenStorefront={
          onOpenStorefront
            ? () => onOpenStorefront(targetBusiness.slug, `/store/${targetBusiness.slug}`)
            : undefined
        }
      />
    );
  }

  // 2. Professional Portfolio View
  if (canonicalTargetView === 'portfolio') {
    const result = evaluatePublicAvailability(targetBusiness, 'portfolio', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <StandalonePortfolioView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
    );
  }

  // 3. Digital Trust Card View
  if (canonicalTargetView === 'card') {
    const result = evaluatePublicAvailability(targetBusiness, 'card', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
    );
  }

  // 4. 1:1 Consultations & Mentorship View
  if (canonicalTargetView === 'consultations') {
    const result = evaluatePublicAvailability(targetBusiness, 'consultations', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <StandaloneConsultationView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
    );
  }

  // 5. Events, Workshops & Webinars View
  if (canonicalTargetView === 'events') {
    const result = evaluatePublicAvailability(targetBusiness, 'events', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <StandaloneEventsView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
    );
  }

  // 6. Custom Project Quotes View
  if (canonicalTargetView === 'quotes') {
    const result = evaluatePublicAvailability(targetBusiness, 'quotes', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <StandaloneQuoteView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
    );
  }

  // 7. Client Reviews & Testimonials View
  if (canonicalTargetView === 'reviews') {
    const result = evaluatePublicAvailability(targetBusiness, 'reviews', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <StandaloneReviewsView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
    );
  }

  // 8. Affiliate & Recommended Products View
  if (canonicalTargetView === 'recommendations') {
    const result = evaluatePublicAvailability(targetBusiness, 'recommendations', activePreview);
    if (!result.isAvailable) {
      return (
        <PublicStatusView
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
      <StandaloneAffiliateView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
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
      <StandaloneOffersView
        business={targetBusiness}
        isOwner={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <StandaloneReelFinderView
        business={targetBusiness}
        isOwner={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <StandaloneVipClubView
        business={targetBusiness}
        isOwner={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <StampCardView
        business={targetBusiness}
        isExplicitPreview={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <CounterHubView
        business={targetBusiness}
        isExplicitPreview={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <StandalonePassesView
        business={targetBusiness}
        isOwner={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <StandaloneFormView
        business={targetBusiness}
        formSlug={formSlug}
        isOwner={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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
      <StandaloneRateCardView
        business={targetBusiness}
        isOwner={activePreview}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      />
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

  const singleFocusDigitalOnly =
    targetBusiness.pageMode === 'single_focus' &&
    Boolean(detectSingleFocusModule(targetBusiness)?.digitalOnly);

  if (isCreator || singleFocusDigitalOnly) {
    return (
      <StandaloneDigitalStoreView
        business={targetBusiness}
        onBackToDashboard={activePreview ? onBackToDashboard : undefined}
        isOwner={activePreview}
      />
    );
  }

  // Vendor Commerce Storefront (Retail, Restaurant, Bakery, Hotel, Rental, etc.)
  return (
    <StorefrontView
      business={targetBusiness}
      initialView="store"
      initialCategory={initialCategory}
      onBackToDashboard={activePreview ? onBackToDashboard : undefined}
      onOpenDigitalCard={onOpenDigitalCard}
    />
  );
};
