import { CreatorAuthGuard } from './components/auth/CreatorAuthGuard';
import { useInitializationGuard } from './hooks/useInitializationGuard';
import { normalizeBusinessData } from './utils/dataNormalization';
import { ViewRouter } from './components/common/ViewRouter';
import { PublicStatusView } from './components/common/PublicStatusView';
import { evaluatePublicAvailability } from './utils/publicAvailability';
import {
  resolvePublicRouteFromUrl,
  resolveTargetViewForBusiness,
  PublicRouteInfo,
} from './utils/publicRouteResolver';
import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getAppLogo, getAppName, getBusinessLogo } from './utils/branding';
import { useDynamicBranding } from './utils/dynamicBranding';
import { lazyWithRetry } from './utils/lazyWithRetry';
import {
  PublicPageSkeleton,
  DashboardShellSkeleton,
  AdminPageSkeleton,
  SmoothTopProgressBar,
} from './components/common/DashboardSkeleton';
import { SmartImage } from './components/common/SmartImage';
import { scheduleIdleDashboardPrefetch } from './utils/prefetchTabs';
import { ActivePageSwitcherBar } from './components/dashboard/ActivePageSwitcherBar';
import {
  Store,
  Briefcase,
  Sparkles,
  Plus,
  ArrowRight,
  ShieldCheck,
  QrCode,
  Layers,
  ShoppingBag,
  Bell,
  Loader2,
  Lock,
  User,
  LogOut,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  CalendarCheck,
  Star,
  Tag,
  Building2,
  UtensilsCrossed,
  Scissors,
  BedDouble,
  Car,
  Search,
  HelpCircle,
  Home,
  RefreshCw,
  AlertCircle,
  Sliders,
  Pencil,
} from 'lucide-react';
import {
  applyIntentToBusinessUpdates,
  captureIntentFromUrl,
  clearPendingIntent,
  getPendingIntent,
  mapIntentToDashboardTab,
  persistPendingIntent,
  resolveEnabledModuleIds,
  stripIntentFromUrl,
} from './utils/intentRouting';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StorefrontCartProvider } from './context/StorefrontCartContext';
import { LanguageProvider } from './context/LanguageContext';
import { BusinessProfile } from './types';
import {
  getUserBusinesses,
  getBusinessBySlug,
  getCachedBusinessBySlug,
  getCachedBusinessByCustomDomain,
  resolveBusinessBySlugWithStatus,
  resolveBusinessByCustomDomainWithStatus,
  getBusinessById,
  createBusiness,
  updateBusiness,
  getStorefrontUrl,
  subscribeToNotifications,
  markNotificationAsRead,
} from './services/firebaseService';
import { showMerchantNotification } from './services/fcmPushService';
import { testFirestoreConnection, db } from './config/firebase';
import {
  clearQuotaCooldown,
  FIRESTORE_UPGRADE_URL,
  invalidateReadCache,
  isQuotaCooldownActive,
} from './utils/firestoreQuotaGuard';
import { doc, getDoc } from 'firebase/firestore';
import { BUSINESS_TYPES } from './services/businessConfig';
import { isCreatorProfile, getPrimaryPublicDisplayPath } from './utils/profileHelper';
import type { DashboardTab } from './components/dashboard/Sidebar';
import { OfflineBanner } from './components/common/OfflineBanner';
import {
  isUserAuthorizedAdmin,
  adminGetGlobalSettings,
  adminGetBranding,
  adminGetSeoConfig,
  adminGetCustomDomains,
  getCachedSeoConfig,
  applyPlatformSeo,
} from './services/adminService';
import { PlatformGlobalSettings, PlatformSeoConfig } from './types/admin';

import { Sidebar } from './components/dashboard/Sidebar';
import { Header } from './components/dashboard/Header';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { LandingPage } from './components/landing/LandingPage';
import { AuthModal } from './components/auth/AuthModal';
const FloatingActionButton = lazyWithRetry(() => import('./components/dashboard/FloatingActionButton').then(m => ({ default: m.FloatingActionButton })));
const CatalogManager = lazyWithRetry(() => import('./components/dashboard/CatalogManager').then(m => ({ default: m.CatalogManager })));
const OrderManager = lazyWithRetry(() => import('./components/dashboard/OrderManager').then(m => ({ default: m.OrderManager })));
const QuotePaymentView = lazyWithRetry(() => import('./components/storefront/QuotePaymentView').then(m => ({ default: m.QuotePaymentView })));

const PortfolioManager = lazyWithRetry(() => import('./components/dashboard/PortfolioManager').then(m => ({ default: m.PortfolioManager })));
const EventManager = lazyWithRetry(() => import('./components/dashboard/EventManager').then(m => ({ default: m.EventManager })));
const CustomQuoteManager = lazyWithRetry(() => import('./components/dashboard/CustomQuoteManager').then(m => ({ default: m.CustomQuoteManager })));
const CategoryManager = lazyWithRetry(() => import('./components/dashboard/CategoryManager').then(m => ({ default: m.CategoryManager })));
const BookingManager = lazyWithRetry(() => import('./components/dashboard/BookingManager').then(m => ({ default: m.BookingManager })));
const CustomerManager = lazyWithRetry(() => import('./components/dashboard/CustomerManager').then(m => ({ default: m.CustomerManager })));
const ReviewsManager = lazyWithRetry(() => import('./components/dashboard/ReviewsManager').then(m => ({ default: m.ReviewsManager })));
const OffersManager = lazyWithRetry(() => import('./components/dashboard/OffersManager').then(m => ({ default: m.OffersManager })));
const StampCardManager = lazyWithRetry(() => import('./components/dashboard/StampCardManager').then(m => ({ default: m.StampCardManager })));
const CounterHubManager = lazyWithRetry(() => import('./components/dashboard/CounterHubManager').then(m => ({ default: m.CounterHubManager })));
const ReelFinderManager = lazyWithRetry(() => import('./components/dashboard/ReelFinderManager').then(m => ({ default: m.ReelFinderManager })));
const VipClubManager = lazyWithRetry(() => import('./components/dashboard/VipClubManager').then(m => ({ default: m.VipClubManager })));
const MembershipPassManager = lazyWithRetry(() => import('./components/dashboard/MembershipPassManager').then(m => ({ default: m.MembershipPassManager })));
const CustomFormManager = lazyWithRetry(() => import('./components/dashboard/CustomFormManager').then(m => ({ default: m.CustomFormManager })));
const RateCardManager = lazyWithRetry(() => import('./components/dashboard/RateCardManager').then(m => ({ default: m.RateCardManager })));
const AgencyManager = lazyWithRetry(() => import('./components/dashboard/AgencyManager').then(m => ({ default: m.AgencyManager })));
const AnalyticsView = lazyWithRetry(() => import('./components/dashboard/AnalyticsView').then(m => ({ default: m.AnalyticsView })));
const ModuleManager = lazyWithRetry(() => import('./components/dashboard/ModuleManager').then(m => ({ default: m.ModuleManager })));
const AddMoreToolsDrawer = lazyWithRetry(() => import('./components/dashboard/ModuleManager').then(m => ({ default: m.AddMoreToolsDrawer })));
const CreatorModulesManager = lazyWithRetry(() => import('./components/dashboard/CreatorModulesManager').then(m => ({ default: m.CreatorModulesManager })));
const StorePaymentsManager = lazyWithRetry(() => import('./components/dashboard/StorePaymentsManager').then(m => ({ default: m.StorePaymentsManager })));
const StoreSettings = lazyWithRetry(() => import('./components/dashboard/StoreSettings').then(m => ({ default: m.StoreSettings })));
const NotificationHistoryView = lazyWithRetry(() => import('./components/dashboard/NotificationHistoryView').then(m => ({ default: m.NotificationHistoryView })));
const BioProfileManager = lazyWithRetry(() => import('./components/biolink/BioProfileManager').then(m => ({ default: m.BioProfileManager })));
const AiDesignStudio = lazyWithRetry(() => import('./components/dashboard/AiDesignStudio').then(m => ({ default: m.AiDesignStudio })));
const DigitalCardPreview = lazyWithRetry(() => import('./components/common/DigitalCardPreview').then(m => ({ default: m.DigitalCardPreview })));
const MasterAdminDashboard = lazyWithRetry(() => import('./components/admin/MasterAdminDashboard').then(m => ({ default: m.MasterAdminDashboard })));
const MasterAdminLogin = lazyWithRetry(() => import('./components/admin/MasterAdminLogin').then(m => ({ default: m.MasterAdminLogin })));
const OnboardingWizard = lazyWithRetry(() => import('./components/auth/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const AffiliateManager = lazyWithRetry(() => import('./components/dashboard/AffiliateManager').then(m => ({ default: m.AffiliateManager })));
const LegalPagesView = lazyWithRetry(() => import('./components/legal/LegalPagesView').then(m => ({ default: m.LegalPagesView })));
import type { LegalPageSlug } from './components/legal/LegalPagesView';
import { extractToolSlugFromPath } from './data/seoToolsCatalog';

function resolveLegalPageFromPath(pathname?: string | null): LegalPageSlug | null {
  const clean = String(pathname || '').toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/privacy') return 'privacy';
  if (clean === '/terms') return 'terms';
  if (clean === '/refund-policy') return 'refund-policy';
  if (clean === '/contact') return 'contact';
  return null;
}

function isMasterAdminUrl(pathname?: string | null, search?: string | null): boolean {
  const p = String(pathname || '').toLowerCase();
  const s = String(search || '').toLowerCase();
  return (
    p === '/admin' ||
    p.startsWith('/admin/') ||
    p === '/master-admin' ||
    p.startsWith('/master-admin/') ||
    s.includes('admin=true')
  );
}

/**
 * Clean inline spinner for tab loading (zero gray skeleton flicker)
 */
const DashboardTabSkeleton: React.FC = () => (
  <div className="py-16 flex items-center justify-center select-none">
    <div className="w-7 h-7 rounded-full border-2 border-[#DCE8DF] border-t-[#14532D] animate-spin" />
  </div>
);

export { mapIntentToDashboardTab };

/**
 * Extract quote payment parameters from URL
 */
function parseQuotePayFromUrl(): { businessId: string; requestId: string } | null {
  return resolvePublicRouteFromUrl().quotePayInfo;
}

/**
 * Extract store slug from current URL query parameters or pathname
 */
function parseStoreSlugFromUrl(): string | null {
  return resolvePublicRouteFromUrl().slug;
}

function generateFallbackOgImage(name: string): string {
  const safeName = (name || 'Official Business').replace(/[<>&'"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#065f46" />
        <stop offset="100%" stop-color="#022c22" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)" />
    <circle cx="1050" cy="150" r="250" fill="#10b981" opacity="0.15" />
    <circle cx="150" cy="500" r="200" fill="#059669" opacity="0.1" />
    <text x="100" y="240" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700" fill="#34d399" letter-spacing="4">OFFICIAL DIGITAL STOREFRONT</text>
    <text x="100" y="340" font-family="system-ui, -apple-system, sans-serif" font-size="64" font-weight="800" fill="#ffffff">${safeName}</text>
    <text x="100" y="420" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="500" fill="#a7f3d0">Catalog, Instant Orders &amp; Direct WhatsApp Checkout</text>
    <rect x="100" y="490" width="220" height="50" rx="25" fill="#10b981" />
    <text x="210" y="523" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#ffffff" text-anchor="middle">Shop Now</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

function stripHtmlAndTruncate(text: string, maxLen = 155): string {
  const clean = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trim()}...`;
}

/**
 * Helper function to update document head with charset, viewport, and vendor-specific og:title, og:description, og:image, and AEO/GEO JSON-LD
 */
function injectStoreMetadata(business: BusinessProfile, platformSeo?: PlatformSeoConfig | null) {
  if (!business) return;

  const seo = platformSeo || getCachedSeoConfig();
  const brandName = getAppName() || 'PageBee.in';
  const baseUrl = (seo?.canonicalBaseUrl || 'https://pagebee.in').replace(/\/+$/, '');

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const urlParams = new URLSearchParams(search);
  const normalizedPath = pathname.toLowerCase();
  const isPortfolio =
    normalizedPath.startsWith('/portfolio') ||
    normalizedPath.startsWith('/p/') ||
    normalizedPath.endsWith('/portfolio') ||
    urlParams.has('portfolio') ||
    urlParams.has('p');
  const isAffiliate =
    normalizedPath.includes('/affiliate') ||
    normalizedPath.includes('/recommendations') ||
    normalizedPath.includes('/picks') ||
    urlParams.get('view') === 'recommendations' ||
    urlParams.get('view') === 'affiliate';
  const isReviews =
    normalizedPath.includes('/reviews') ||
    normalizedPath.includes('/testimonials') ||
    urlParams.get('view') === 'reviews';
  const isMenu =
    normalizedPath.includes('/menu') ||
    normalizedPath.includes('/rate-card') ||
    urlParams.get('view') === 'menu';
  const isCreator = isCreatorProfile(business);

  // Ensure charset and viewport tags exist for social crawlers and mobile previews
  let charsetMeta = document.querySelector('meta[charset]');
  if (!charsetMeta) {
    charsetMeta = document.createElement('meta');
    charsetMeta.setAttribute('charset', 'UTF-8');
    document.head.insertBefore(charsetMeta, document.head.firstChild);
  }

  let viewportMeta = document.querySelector('meta[name="viewport"]');
  if (!viewportMeta) {
    viewportMeta = document.createElement('meta');
    viewportMeta.setAttribute('name', 'viewport');
    document.head.appendChild(viewportMeta);
  }
  viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');

  const subtitle = isAffiliate
    ? 'Recommended Gear & Affiliate Picks'
    : isReviews
    ? 'Verified Customer Reviews'
    : isMenu
    ? 'Rate Card & Menu'
    : isPortfolio
    ? (business.portfolioSettings?.headline || business.tagline || business.category || 'Creator Portfolio')
    : (business.tagline || business.category || (isCreator ? 'Creator Hub' : 'Official Storefront'));

  const title = `${business.name} — ${subtitle} | ${brandName}`;
  document.title = title;

  const updateMeta = (property: string, content: string, isProperty = true) => {
    const selector = isProperty ? `meta[property='${property}']` : `meta[name='${property}']`;
    let meta = document.querySelector(selector);
    if (!meta) {
      meta = document.createElement('meta');
      if (isProperty) {
        meta.setAttribute('property', property);
      } else {
        meta.setAttribute('name', property);
      }
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  };

  const rawBio = isPortfolio
    ? (business.portfolioSettings?.subheadline || (business as any).bio || business.description || business.tagline)
    : ((business as any).seoMetaDescription || (business as any).bio || business.description || business.tagline);
  const desc = stripHtmlAndTruncate(
    rawBio || seo?.defaultDescription || seo?.metaDescription || `Explore ${business.name} on ${brandName}.`,
    155
  );

  const dynamicKeywords = [
    business.name,
    business.category || '',
    business.city || '',
    business.state || '',
    seo?.keywords || '',
  ].filter(Boolean).join(', ');

  updateMeta('description', desc, false);
  if (dynamicKeywords) {
    updateMeta('keywords', dynamicKeywords, false);
  }
  updateMeta('robots', seo?.allowIndexing === false ? 'noindex, nofollow' : 'index, follow', false);

  if (seo?.googleVerification) {
    updateMeta('google-site-verification', seo.googleVerification, false);
  }

  const bAny = business as any;
  const rawImg =
    bAny.seoMetaImage ||
    bAny.coverImage ||
    bAny.banner ||
    bAny.logoUrl ||
    bAny.logo ||
    bAny.avatarUrl ||
    bAny.profileImage ||
    seo?.defaultOgImage ||
    `${baseUrl}/og-banner.png`;
  const img = String(rawImg).startsWith('/')
    ? `${baseUrl}${String(rawImg).replace(/ /g, '%20')}`
    : String(rawImg);

  const cleanSlug = (business.slug || '').replace(/^@/, '').trim();
  const subSuffix = isAffiliate ? '/affiliate' : isReviews ? '/reviews' : isMenu ? '/menu' : '';
  const canonicalUrl =
    typeof window !== 'undefined' && window.location.hostname.endsWith('.pagebee.in') && !window.location.hostname.startsWith('www.')
      ? window.location.href.split('#')[0]
      : cleanSlug
      ? `${baseUrl}/${cleanSlug}${subSuffix}`
      : (typeof window !== 'undefined' ? window.location.href.split('#')[0] : baseUrl);

  let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.rel = 'canonical';
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.href = canonicalUrl;

  const imageType = img.startsWith('data:image/svg')
    ? 'image/svg+xml'
    : img.toLowerCase().includes('.png')
    ? 'image/png'
    : img.toLowerCase().includes('.webp')
    ? 'image/webp'
    : 'image/jpeg';

  // Primary OpenGraph Metadata (WhatsApp, Instagram, Facebook, LinkedIn)
  updateMeta('og:site_name', brandName);
  updateMeta('og:title', title);
  updateMeta('og:description', desc);
  updateMeta('og:image', img);
  if (img.startsWith('https://')) {
    updateMeta('og:image:secure_url', img);
  }
  updateMeta('og:image:width', '1200');
  updateMeta('og:image:height', '630');
  updateMeta('og:image:type', imageType);
  updateMeta('og:image:alt', `${business.name} — ${subtitle}`);
  updateMeta('og:url', canonicalUrl);
  updateMeta('og:type', isPortfolio || isCreator ? 'profile' : 'website');
  updateMeta('og:locale', 'en_IN');

  // Twitter / X Card metadata
  updateMeta('twitter:card', 'summary_large_image', false);
  updateMeta('twitter:site', `@${brandName.toLowerCase().replace(/\s+/g, '')}`, false);
  updateMeta('twitter:title', title, false);
  updateMeta('twitter:description', desc, false);
  updateMeta('twitter:image', img, false);
  updateMeta('twitter:image:alt', `${business.name} preview`, false);

  // Author & Theme color
  const themeColor = business.portfolioSettings?.themeColor || bAny?.primaryColor || '#14532D';
  updateMeta('author', business.name, false);
  updateMeta('theme-color', themeColor, false);

  // Structured AEO/GEO JSON-LD Schema
  try {
    let schemaTag = document.querySelector('script[type="application/ld+json"]#pagebee-seo-schema');
    if (!schemaTag) {
      schemaTag = document.createElement('script');
      schemaTag.setAttribute('type', 'application/ld+json');
      schemaTag.setAttribute('id', 'pagebee-seo-schema');
      document.head.appendChild(schemaTag);
    }

    const bizType = String(bAny.businessType || bAny.type || '').toLowerCase();
    const schemaType = isPortfolio || isCreator
      ? 'Person'
      : bizType === 'service' || bizType === 'salon' || bizType === 'booking'
      ? 'ProfessionalService'
      : business.city
      ? 'LocalBusiness'
      : 'Store';

    const ratingValue = Number(bAny.averageRating || bAny.rating || 0);
    const reviewCount = Number(bAny.reviewCount || bAny.ratingCount || 0);

    const structuredData: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': schemaType,
      name: business.name,
      description: desc,
      url: canonicalUrl,
      image: img,
      telephone: business.whatsapp || business.phone || undefined,
    };

    if (isPortfolio || isCreator) {
      structuredData.jobTitle = business.portfolioSettings?.profession || business.category || 'Creator';
    }

    if (business.city || business.state || business.address) {
      structuredData.address = {
        '@type': 'PostalAddress',
        streetAddress: business.address || undefined,
        addressLocality: business.city || undefined,
        addressRegion: business.state || undefined,
        addressCountry: 'IN',
      };
      structuredData.areaServed = [business.city, business.state, 'India'].filter(Boolean);
    }

    if (ratingValue > 0 && reviewCount > 0) {
      structuredData.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: ratingValue.toFixed(1),
        reviewCount,
      };
    }

    schemaTag.textContent = JSON.stringify(structuredData);
  } catch {
    // Non-blocking schema injection failure
  }
}

// Platform Maintenance View for when platform-wide maintenance mode is toggled ON
interface PlatformMaintenanceViewProps {
  settings?: PlatformGlobalSettings | null;
  onOpenAdminLogin: () => void;
}

const PlatformMaintenanceView: React.FC<PlatformMaintenanceViewProps> = ({ settings, onOpenAdminLogin }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden select-none">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-lg w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-xl text-center space-y-6">
        <div className="flex items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-slate-700 bg-slate-800 flex items-center justify-center shadow-lg">
            <img src={getAppLogo()} alt={getAppName()} className="w-full h-full object-cover" />
          </div>
          <span className="text-2xl font-black tracking-tight font-heading text-white">{getAppName()}</span>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          Under Scheduled Maintenance
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            System Maintenance Underway
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            We are currently performing scheduled platform maintenance and infrastructure upgrades to improve system performance. Public storefronts and vendor services will resume shortly.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 space-y-1.5 text-left">
          <div className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Platform Support</div>
          {settings?.supportEmail && (
            <div className="flex items-center justify-between">
              <span>Email:</span>
              <span className="font-mono text-emerald-400 select-all">{settings.supportEmail}</span>
            </div>
          )}
          {settings?.supportPhone && (
            <div className="flex items-center justify-between">
              <span>Helpline:</span>
              <span className="font-mono text-emerald-400 select-all">{settings.supportPhone}</span>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 text-[11px]">Platform Administrator?</span>
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition shadow-md flex items-center gap-1.5 cursor-pointer text-xs"
          >
            <Lock className="w-3.5 h-3.5" /> Admin Sign In
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-8 text-xs text-slate-600 text-center">
        © {new Date().getFullYear()} {getAppName()}. All rights reserved.
      </div>
    </div>
  );
};

// Main App Container
function MainContent() {
  const {
    currentUser,
    logout,
    loading: authLoading,
    businessLoading,
    businessesLoaded,
    businessError,
    userBusinesses: businesses,
    currentBusiness: selectedBusiness,
    setCurrentBusiness: setSelectedBusiness,
    setUserBusinesses: setBusinesses,
    selectBusiness,
    refreshBusinesses,
    retryLoadBusinesses,
  } = useAuth();

  // Platform Global Settings & Startup Firestore Sync (hydrated immediately, deferred on public routes)
  const [platformGlobalSettings, setPlatformGlobalSettings] = useState<PlatformGlobalSettings | null>(() => {
    try {
      const raw = localStorage.getItem('pagebee_platform_settings_cache');
      if (raw) return (JSON.parse(raw) as { global?: PlatformGlobalSettings })?.global || null;
    } catch {}
    return null;
  });
  const [platformSeoConfig, setPlatformSeoConfig] = useState<PlatformSeoConfig | null>(() => {
    try {
      const raw = localStorage.getItem('pagebee_platform_settings_cache');
      if (raw) return (JSON.parse(raw) as { seo?: PlatformSeoConfig })?.seo || null;
    } catch {}
    return null;
  });

  useEffect(() => {
    let isMounted = true;
    const isInitialPublicRoute = Boolean(
      typeof window !== 'undefined' &&
        (resolvePublicRouteFromUrl().slug || resolvePublicRouteFromUrl().customDomainHost)
    );

    async function initPlatformSettings() {
      try {
        const [global, _branding, seo, _domains] = await Promise.all([
          adminGetGlobalSettings(),
          adminGetBranding(),
          adminGetSeoConfig(),
          adminGetCustomDomains(),
        ]);
        if (isMounted) {
          setPlatformGlobalSettings(global);
          setPlatformSeoConfig(seo);
          try {
            localStorage.setItem('pagebee_platform_settings_cache', JSON.stringify({ global, seo }));
          } catch {}
        }
      } catch (err) {
        console.warn('Error loading platform settings at startup:', err);
      }
    }

    const delayMs = isInitialPublicRoute ? 1800 : 0;
    const bootTimer = delayMs > 0 ? window.setTimeout(initPlatformSettings, delayMs) : null;
    if (delayMs === 0) {
      initPlatformSettings();
    }

    const handleGlobalSettingsChanged = (e: any) => {
      if (e?.detail) {
        setPlatformGlobalSettings(e.detail);
      }
    };
    window.addEventListener('storelly_global_settings_changed', handleGlobalSettingsChanged);

    const handleSeoChanged = (e: any) => {
      if (e?.detail) {
        setPlatformSeoConfig(e.detail);
      }
    };
    window.addEventListener('storelly_seo_changed', handleSeoChanged);

    return () => {
      isMounted = false;
      if (bootTimer) window.clearTimeout(bootTimer);
      window.removeEventListener('storelly_global_settings_changed', handleGlobalSettingsChanged);
      window.removeEventListener('storelly_seo_changed', handleSeoChanged);
    };
  }, []);

  // Navigation & View States
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'dashboard' | 'storefront'>('dashboard');

  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [authModalIntent, setAuthModalIntent] = useState<string | null>(null);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isAddToolsOpen, setIsAddToolsOpen] = useState(false);
  const [isQuotaBannerVisible, setIsQuotaBannerVisible] = useState<boolean>(() => isQuotaCooldownActive());
  const [activeAlertNotification, setActiveAlertNotification] = useState<{
    id: string;
    title: string;
    body: string;
    type: string;
    targetTab: DashboardTab;
    headerLabel: string;
    buttonLabel: string;
  } | null>(null);

  // Cache to track processed notification IDs to prevent duplicate chimes & false triggers
  const seenNotificationIdsRef = useRef<Set<string>>(new Set());
  const notifInitializedRef = useRef<boolean>(false);


  const playNotificationChime = (volumeMultiplier = 1.0) => {
    const playSingle = (vol: number) => {
      try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880, now + 0.15); // A5

        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.6);
      } catch (err) {
        console.warn('Audio chime note:', err);
      }
    };

    // Play 3 times sequentially with volume scaling
    playSingle(0.3 * volumeMultiplier);
    setTimeout(() => playSingle(0.5 * volumeMultiplier), 400);
    setTimeout(() => playSingle(0.8 * volumeMultiplier), 800);
  };

  // Attention Seek Mode: if notification popup is not acknowledged within 15 seconds, repeat chime with increasing volume sequence
  useEffect(() => {
    if (!activeAlertNotification) return;

    const timer1 = setTimeout(() => {
      playNotificationChime(1.5);
    }, 15000);

    const timer2 = setTimeout(() => {
      playNotificationChime(2.0);
    }, 30000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [activeAlertNotification]);

  // Public Storefront Resolution States (synchronously hydrated from memory/local cache to avoid loading flashes)
  const [publicRouteInfo, setPublicRouteInfo] = useState<PublicRouteInfo>(() => resolvePublicRouteFromUrl());
  const publicStoreSlug = publicRouteInfo.slug;
  const publicCustomDomainHost = publicRouteInfo.customDomainHost || null;
  const [publicBusiness, setPublicBusiness] = useState<BusinessProfile | null>(() => {
    if (publicRouteInfo.slug) return getCachedBusinessBySlug(publicRouteInfo.slug);
    if (publicRouteInfo.customDomainHost) return getCachedBusinessByCustomDomain(publicRouteInfo.customDomainHost);
    return null;
  });
  const [isLoadingPublicStore, setIsLoadingPublicStore] = useState<boolean>(() => {
    if (publicRouteInfo.slug) return !getCachedBusinessBySlug(publicRouteInfo.slug);
    if (publicRouteInfo.customDomainHost) return !getCachedBusinessByCustomDomain(publicRouteInfo.customDomainHost);
    return false;
  });
  const [publicStoreNotFound, setPublicStoreNotFound] = useState(false);
  const [publicStoreQuotaExceeded, setPublicStoreQuotaExceeded] = useState(false);

  const initGuard = useInitializationGuard({
    currentUser,
    loadingUser: authLoading,
    selectedBusiness,
    isInitializingBusiness: businessLoading,
    publicBusiness,
    isLoadingPublicStore,
    isPublicRoute: Boolean(publicRouteInfo.isPublicRoute || publicStoreSlug || publicCustomDomainHost),
  });

  // Dynamic White-Labeling & Favicon Sync
  const isPortfolioPath = publicRouteInfo.explicitView === 'portfolio';
  const currentBrandingContext = isPortfolioPath ? 'portfolio' : (publicStoreSlug || publicCustomDomainHost || viewMode === 'storefront') ? 'store' : 'dashboard';
  
  useDynamicBranding(publicBusiness || selectedBusiness, currentBrandingContext, publicStoreSlug || publicCustomDomainHost);

  // Quote Pay Direct Route States
  const [quotePayInfo, setQuotePayInfo] = useState<{ businessId: string; requestId: string } | null>(
    () => publicRouteInfo.quotePayInfo
  );
  const [quotePayBusiness, setQuotePayBusiness] = useState<BusinessProfile | null>(null);
  const [loadingQuotePay, setLoadingQuotePay] = useState(false);

  useEffect(() => {
    if (quotePayInfo) {
      setLoadingQuotePay(true);
      getBusinessById(quotePayInfo.businessId)
        .then((biz) => {
          setQuotePayBusiness(biz);
        })
        .catch((err) => {
          console.error('Error fetching quote pay business:', err);
        })
        .finally(() => setLoadingQuotePay(false));
    } else {
      setQuotePayBusiness(null);
    }
  }, [quotePayInfo]);

  // Invoke injectStoreMetadata whenever publicBusiness or platformSeoConfig changes
  useEffect(() => {
    if (publicBusiness) {
      injectStoreMetadata(publicBusiness, platformSeoConfig);
      // Smoothly canonicalize legacy /recommendations or /picks paths to /{slug}/affiliate
      if (typeof window !== 'undefined' && publicRouteInfo.explicitView === 'recommendations') {
        const curPath = window.location.pathname.toLowerCase();
        if (
          curPath.includes('/recommendations') ||
          curPath.includes('/picks') ||
          curPath.startsWith('/affiliate/')
        ) {
          const { canonicalPath } = resolveTargetViewForBusiness(publicRouteInfo, publicBusiness);
          if (canonicalPath && canonicalPath !== window.location.pathname) {
            window.history.replaceState({}, '', `${canonicalPath}${window.location.search}${window.location.hash}`);
          }
        }
      }
    } else if (!publicStoreSlug && !publicCustomDomainHost && platformSeoConfig) {
      applyPlatformSeo(platformSeoConfig);
    }
  }, [publicBusiness, platformSeoConfig, publicStoreSlug, publicCustomDomainHost, publicRouteInfo]);
  const [legalPage, setLegalPage] = useState<LegalPageSlug | null>(() => {
    if (typeof window !== 'undefined') {
      return resolveLegalPageFromPath(window.location.pathname);
    }
    return null;
  });
  const [activeToolSlug, setActiveToolSlug] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return extractToolSlugFromPath(window.location.pathname);
    }
    return null;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setLegalPage(resolveLegalPageFromPath(window.location.pathname));
      setActiveToolSlug(extractToolSlugFromPath(window.location.pathname));
      if (isMasterAdminUrl(window.location.pathname, window.location.search)) {
        setIsMasterAdminMode(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [isMasterAdminMode, setIsMasterAdminMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return isMasterAdminUrl(window.location.pathname, window.location.search);
    }
    return false;
  });
  const [adminAuthStatus, setAdminAuthStatus] = useState<'checking' | 'authorized' | 'unauthorized'>('checking');

  // Strict admin verification: NEVER grant access until Firebase Auth finishes loading
  // and the signed-in user's UID/email/claims/Firestore admin record is explicitly verified.
  useEffect(() => {
    let isMounted = true;
    async function verifyAdminAuth() {
      if (authLoading) {
        if (isMounted) setAdminAuthStatus('checking');
        return;
      }

      if (!currentUser || !currentUser.email) {
        if (isMounted) setAdminAuthStatus('unauthorized');
        return;
      }

      if (isMounted) setAdminAuthStatus('checking');

      // 1. Whitelisted super admin email
      if (isUserAuthorizedAdmin(currentUser.email)) {
        if (isMounted) setAdminAuthStatus('authorized');
        return;
      }

      try {
        // 2. Firebase Auth custom claims
        const tokenResult = await currentUser.getIdTokenResult();
        if (tokenResult.claims.admin === true || tokenResult.claims.masterAdmin === true) {
          if (isMounted) setAdminAuthStatus('authorized');
          return;
        }

        // 3. Dedicated 'admins' document in Firestore by UID
        const adminDocRef = doc(db, 'admins', currentUser.uid);
        const adminSnap = await getDoc(adminDocRef);
        if (adminSnap.exists() && adminSnap.data()?.isActive !== false) {
          if (isMounted) setAdminAuthStatus('authorized');
          return;
        }

        // 4. Dedicated 'admins' document in Firestore by email
        const emailDocRef = doc(db, 'admins', currentUser.email.toLowerCase());
        const emailSnap = await getDoc(emailDocRef);
        if (emailSnap.exists() && emailSnap.data()?.isActive !== false) {
          if (isMounted) setAdminAuthStatus('authorized');
          return;
        }
      } catch (err) {
        console.warn('Error verifying admin authorization:', err);
      }

      if (isMounted) setAdminAuthStatus('unauthorized');
    }

    verifyAdminAuth();
    return () => {
      isMounted = false;
    };
  }, [authLoading, currentUser]);

  // Initialize Firestore connection test on mount (deferred slightly so critical boot queries run first) & listen for quota events
  useEffect(() => {
    const timer = setTimeout(() => {
      testFirestoreConnection();
    }, 800);
    const handleQuotaEvent = () => setIsQuotaBannerVisible(true);
    window.addEventListener('storelly_firestore_quota_exceeded', handleQuotaEvent);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storelly_firestore_quota_exceeded', handleQuotaEvent);
    };
  }, []);

  // Preload frequently used dashboard tabs in background after workspace renders
  useEffect(() => {
    if (currentUser && selectedBusiness && !publicStoreSlug && viewMode === 'dashboard') {
      scheduleIdleDashboardPrefetch(isCreatorProfile(selectedBusiness));
    }
  }, [currentUser, selectedBusiness?.id, publicStoreSlug, viewMode]);

  // Sync state with browser URL popstate navigation (Back / Forward)
  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = resolvePublicRouteFromUrl();
      setPublicRouteInfo(nextRoute);
      setQuotePayInfo(nextRoute.quotePayInfo);

      if (!nextRoute.isPublicRoute && !nextRoute.slug && !nextRoute.quotePayInfo) {
        setPublicBusiness(null);
        setPublicStoreNotFound(false);
        setViewMode('dashboard');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Fetch and resolve public business whenever publicRouteInfo.slug or customDomainHost changes
  const resolvePublicStore = useCallback(async (slug: string, forceFresh = false) => {
    const cleanSlug = slug.trim().replace(/^@/, '').toLowerCase();
    // Fast-path 1: signed-in owner's businesses
    const ownedMatch = (businesses || []).find(
      (b) =>
        b &&
        b.status !== 'deleted' &&
        (b.slug?.toLowerCase() === cleanSlug ||
          b.username?.toLowerCase().replace(/^@/, '') === cleanSlug ||
          b.id === slug)
    );
    if (ownedMatch && !forceFresh) {
      setPublicBusiness(ownedMatch);
      setPublicStoreNotFound(false);
      setPublicStoreQuotaExceeded(false);
      setIsLoadingPublicStore(false);
      setViewMode('storefront');
      return;
    }

    // Fast-path 2: instant memory/localStorage cache while refreshing quietly in background
    const cachedMatch = !forceFresh ? getCachedBusinessBySlug(slug) : null;
    if (cachedMatch) {
      setPublicBusiness(cachedMatch);
      setPublicStoreNotFound(false);
      setPublicStoreQuotaExceeded(false);
      setIsLoadingPublicStore(false);
      setViewMode('storefront');
    } else {
      setIsLoadingPublicStore(true);
      setPublicStoreNotFound(false);
      setPublicStoreQuotaExceeded(false);
    }

    try {
      if (forceFresh) {
        clearQuotaCooldown();
      }
      const { business: biz, quotaExceeded, blocked } = await resolveBusinessBySlugWithStatus(slug);
      if (blocked) {
        setPublicBusiness(null);
        setPublicStoreNotFound(true);
        setPublicStoreQuotaExceeded(false);
        setViewMode('storefront');
      } else if (biz) {
        setPublicBusiness(biz);
        setPublicStoreNotFound(false);
        setPublicStoreQuotaExceeded(false);
        setViewMode('storefront');
      } else if (!cachedMatch || !quotaExceeded) {
        setPublicBusiness(null);
        setPublicStoreNotFound(true);
        setPublicStoreQuotaExceeded(quotaExceeded);
        setViewMode('storefront');
      }
    } catch (err) {
      console.error('Error resolving store by slug:', err);
      if (!cachedMatch) {
        setPublicBusiness(null);
        setPublicStoreNotFound(true);
        setPublicStoreQuotaExceeded(false);
        setViewMode('storefront');
      }
    } finally {
      setIsLoadingPublicStore(false);
    }
  }, [businesses]);

  const resolvePublicStoreByCustomDomain = useCallback(async (host: string, forceFresh = false) => {
    const cachedMatch = !forceFresh ? getCachedBusinessByCustomDomain(host) : null;
    if (cachedMatch) {
      setPublicBusiness(cachedMatch);
      setPublicStoreNotFound(false);
      setPublicStoreQuotaExceeded(false);
      setIsLoadingPublicStore(false);
      setViewMode('storefront');
    } else {
      setIsLoadingPublicStore(true);
      setPublicStoreNotFound(false);
      setPublicStoreQuotaExceeded(false);
    }

    try {
      if (forceFresh) {
        clearQuotaCooldown();
      }
      const { business: biz, quotaExceeded } = await resolveBusinessByCustomDomainWithStatus(host);
      if (biz) {
        setPublicBusiness(biz);
        setPublicStoreNotFound(false);
        setPublicStoreQuotaExceeded(false);
        setViewMode('storefront');
      } else if (!cachedMatch || !quotaExceeded) {
        setPublicBusiness(null);
        setPublicStoreNotFound(true);
        setPublicStoreQuotaExceeded(quotaExceeded);
        setViewMode('storefront');
      }
    } catch (err) {
      console.error('Error resolving store by custom domain:', err);
      if (!cachedMatch) {
        setPublicBusiness(null);
        setPublicStoreNotFound(true);
        setPublicStoreQuotaExceeded(false);
        setViewMode('storefront');
      }
    } finally {
      setIsLoadingPublicStore(false);
    }
  }, []);

  useEffect(() => {
    if (publicRouteInfo.slug) {
      resolvePublicStore(publicRouteInfo.slug);
    } else if (publicRouteInfo.customDomainHost) {
      resolvePublicStoreByCustomDomain(publicRouteInfo.customDomainHost);
    } else {
      setPublicBusiness(null);
      setPublicStoreNotFound(false);
      setPublicStoreQuotaExceeded(false);
      setIsLoadingPublicStore(false);
    }
  }, [publicRouteInfo.slug, publicRouteInfo.customDomainHost, resolvePublicStore, resolvePublicStoreByCustomDomain]);

  const handleBusinessDeleted = async (deletedId: string) => {
    if (publicBusiness?.id === deletedId) {
      setPublicBusiness(null);
      setPublicStoreNotFound(true);
    }
    const updated = await refreshBusinesses();
    if (selectedBusiness?.id === deletedId) {
      if (updated.length > 0) {
        selectBusiness(updated[0]);
      } else {
        setSelectedBusiness(null);
      }
    }
    setActiveTab('overview');
  };

  useEffect(() => {
    const handleBizDeleted = (e: any) => {
      const deletedId = e.detail?.businessId;
      if (deletedId) {
        handleBusinessDeleted(deletedId);
      }
    };
    window.addEventListener('storelly_business_deleted', handleBizDeleted);
    return () => window.removeEventListener('storelly_business_deleted', handleBizDeleted);
  }, [selectedBusiness?.id]);

  // Real-time Push Notification Listener strictly scoped to active selectedBusiness and active profile
  useEffect(() => {
    // Clear notification caches immediately on business switch or unmount to prevent cross-business notification leakage
    seenNotificationIdsRef.current.clear();
    notifInitializedRef.current = false;
    setActiveAlertNotification(null);

    // Strictly isolate notifications: do NOT listen or chime when viewing public customer storefronts or unauthenticated
    if (!currentUser || !selectedBusiness || !selectedBusiness.id || publicStoreSlug || viewMode === 'storefront') {
      return;
    }

    const biz = selectedBusiness;
    const isCreator = isCreatorProfile(biz);
    const currentProfileType = isCreator ? 'creator' : 'vendor';

    const unsubscribe = subscribeToNotifications(
      biz.id,
      (notifications) => {
        if (!notifInitializedRef.current) {
          // Initialize existing notification cache so historical notifications never trigger chimes/popups
          notifications.forEach((n) => seenNotificationIdsRef.current.add(n.id));
          notifInitializedRef.current = true;
          return;
        }

        // Filter brand new unread notifications strictly matching this business & profile
        const freshNotifications = notifications.filter(
          (n) => !seenNotificationIdsRef.current.has(n.id) && !n.read && n.businessId === biz.id
        );

        freshNotifications.forEach((latest) => {
          seenNotificationIdsRef.current.add(latest.id);
          playNotificationChime();

          let targetTab: DashboardTab = 'notifications';
          let headerLabel = isCreator ? '🔔 New Creator Alert' : '🔔 New Store Alert';
          let buttonLabel = 'View in Activity';

          if (latest.type === 'order') {
            targetTab = 'orders';
            headerLabel = isCreator ? '🔔 New Digital Sale' : '🔔 New Order Alert';
            buttonLabel = isCreator ? 'View in Digital Sales' : 'View in Orders';
          } else if (latest.type === 'digital_product') {
            targetTab = 'orders';
            headerLabel = '🔔 Digital Product Sold';
            buttonLabel = 'View in Digital Sales';
          } else if (latest.type === 'booking') {
            targetTab = 'bookings';
            headerLabel = isCreator ? '🔔 1:1 Consultation Request' : '🔔 New Booking Alert';
            buttonLabel = isCreator ? 'View in Consultations' : 'View in Bookings';
          } else if (latest.type === 'consultation') {
            targetTab = 'bookings';
            headerLabel = '🔔 1:1 Consultation Request';
            buttonLabel = 'View in Consultations';
          } else if (latest.type === 'quote') {
            targetTab = 'quotes';
            headerLabel = '🔔 Custom Quote Request';
            buttonLabel = 'View in Quotes';
          } else if (latest.type === 'event') {
            targetTab = 'events';
            headerLabel = '🔔 Event Ticket Sold';
            buttonLabel = 'View in Events';
          } else if (latest.type === 'review') {
            targetTab = 'reviews';
            headerLabel = '🔔 New Customer Review';
            buttonLabel = 'View in Reviews';
          } else if (latest.type === 'payment') {
            targetTab = 'payments';
            headerLabel = '🔔 Payment Verified';
            buttonLabel = 'View in Payments';
          }

          setActiveAlertNotification({
            id: latest.id,
            title: latest.title,
            body: latest.message,
            type: latest.type,
            targetTab,
            headerLabel,
            buttonLabel,
          });

          showMerchantNotification(latest.title, latest.message, biz);
        });
      },
      currentProfileType
    );

      return () => {
        unsubscribe();
        seenNotificationIdsRef.current.clear();
        notifInitializedRef.current = false;
        setActiveAlertNotification(null);
      };
    }, [currentUser?.uid, selectedBusiness?.id, selectedBusiness?.profileType, publicStoreSlug, viewMode]);

  // Dynamic Browser Tab Title Management
  useEffect(() => {
    if (typeof document === 'undefined' || publicRouteInfo.isPublicRoute || publicStoreSlug || publicCustomDomainHost) return;

    if (isMasterAdminMode) {
      document.title = 'PageBee.in — Master Admin Portal';
    } else if (isOnboardingOpen) {
      document.title = 'PageBee.in — Merchant & Creator Setup';
    } else if (!currentUser) {
      document.title = 'PageBee.in — Instant Public Storefront, Bio Link & Creator Commerce OS';
    } else if (selectedBusiness) {
      const isCreator = isCreatorProfile(selectedBusiness);
      const profileLabel = isCreator ? 'Creator Studio' : 'Merchant Hub';
      document.title = `${selectedBusiness.name} — ${profileLabel} | PageBee.in`;
    }
  }, [isMasterAdminMode, isOnboardingOpen, currentUser, selectedBusiness?.id, selectedBusiness?.name, selectedBusiness?.profileType, publicRouteInfo.isPublicRoute, publicStoreSlug, publicCustomDomainHost]);

  // Capture ?intent= from landing URL into sessionStorage (never on public store routes)
  useEffect(() => {
    if (!publicRouteInfo.isPublicRoute && !publicStoreSlug && !publicCustomDomainHost) {
      captureIntentFromUrl(false);
    }
  }, [publicRouteInfo.isPublicRoute, publicStoreSlug, publicCustomDomainHost]);

  // Handle pending intent after user is logged in and business is selected (strictly dashboard-only)
  useEffect(() => {
    if (
      publicRouteInfo.isPublicRoute ||
      publicStoreSlug ||
      publicCustomDomainHost ||
      viewMode === 'storefront' ||
      !currentUser ||
      !selectedBusiness
    ) {
      return;
    }

    const pendingIntent = getPendingIntent() || captureIntentFromUrl(false);
    if (!pendingIntent) return;

    const { targetTab, updates, updatedBusiness } = applyIntentToBusinessUpdates(
      selectedBusiness,
      pendingIntent
    );

    setActiveTab(targetTab);

    if (Object.keys(updates).length > 0) {
      setSelectedBusiness(updatedBusiness);
      setBusinesses((prev) =>
        prev.map((b) => (b.id === updatedBusiness.id ? updatedBusiness : b))
      );
      updateBusiness(selectedBusiness.id, updates, selectedBusiness).catch(() => {});
    }

    clearPendingIntent();
    stripIntentFromUrl();
  }, [
    currentUser?.uid,
    selectedBusiness?.id,
    publicRouteInfo.isPublicRoute,
    publicStoreSlug,
    publicCustomDomainHost,
    viewMode,
  ]);

  // Keep activeTab strictly scoped to the selected business's enabled modules
  useEffect(() => {
    if (!selectedBusiness) return;
    const coreTabs = new Set<DashboardTab>([
      'overview',
      'customers',
      'design',
      'share',
      'analytics',
      'modules',
      'payments',
      'notifications',
      'agency',
      'settings',
      'profile',
    ]);
    if (coreTabs.has(activeTab)) return;

    const enabledIds = resolveEnabledModuleIds(selectedBusiness);
    const allowedModuleTabs = new Set<DashboardTab>();
    const isHotel =
      selectedBusiness.type === 'hotel' || selectedBusiness.modules?.stay_booking === true;
    const isRental =
      selectedBusiness.type === 'rental' || selectedBusiness.modules?.rental_booking === true;

    enabledIds.forEach((modId) => {
      if (modId === 'storefront') {
        allowedModuleTabs.add('catalog');
        allowedModuleTabs.add('categories');
        allowedModuleTabs.add(isHotel || isRental ? 'bookings' : 'orders');
      } else if (modId === 'digital_products') {
        allowedModuleTabs.add('catalog');
        allowedModuleTabs.add('orders');
      } else {
        allowedModuleTabs.add(mapIntentToDashboardTab(modId));
      }
    });

    if (!allowedModuleTabs.has(activeTab)) {
      setActiveTab(
        enabledIds.length === 1 && !selectedBusiness.specializedTemplate
          ? mapIntentToDashboardTab(enabledIds[0])
          : 'overview'
      );
    }
  }, [selectedBusiness, activeTab]);

  // Business Selector Handler (strictly resets transient UI state and read caches so zero data mixes across pages)
  const handleSelectBusiness = (biz: BusinessProfile) => {
    invalidateReadCache();
    selectBusiness(biz);
    setActiveTab('overview');
    setIsAddToolsOpen(false);
    setIsShareModalOpen(false);
    setActiveAlertNotification(null);
    setIsSidebarOpen(false);
  };

  // Onboarding Complete Handler (switches immediately to newly created independent top-level page)
  const handleOnboardingComplete = async (newBiz: BusinessProfile) => {
    const hadPriorPages = businesses.length > 0;
    try {
      localStorage.setItem('storelly_active_biz', newBiz.id);
    } catch {}
    invalidateReadCache();
    setBusinesses((prev) => [newBiz, ...prev.filter((b) => b.id !== newBiz.id)]);
    selectBusiness(newBiz);
    setIsOnboardingOpen(false);
    setIsAddToolsOpen(false);
    setIsShareModalOpen(false);
    setActiveAlertNotification(null);

    const pendingIntent = hadPriorPages ? null : getPendingIntent() || captureIntentFromUrl(false);

    if (newBiz.specializedTemplate) {
      setActiveTab('overview');
    } else if (Array.isArray(newBiz.enabledModules) && newBiz.enabledModules.length > 0) {
      setActiveTab(mapIntentToDashboardTab(newBiz.enabledModules[0]));
    } else if (pendingIntent) {
      const { targetTab, updates, updatedBusiness } = applyIntentToBusinessUpdates(
        newBiz,
        pendingIntent
      );
      selectBusiness(updatedBusiness);
      setBusinesses((prev) =>
        prev.map((b) => (b.id === updatedBusiness.id ? updatedBusiness : b))
      );
      setActiveTab(targetTab);
      if (Object.keys(updates).length > 0) {
        updateBusiness(newBiz.id, updates, newBiz).catch(() => {});
      }
    } else {
      setActiveTab('overview');
    }

    clearPendingIntent();
    stripIntentFromUrl();

    try {
      await refreshBusinesses();
      selectBusiness(newBiz);
    } catch {
      // Keep newBiz active from state/localStorage
    }
  };

  // Create Business through Onboarding
  const handleCreateBusiness = async (
    data: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ): Promise<BusinessProfile> => {
    if (!currentUser) {
      throw new Error('You must be signed in to create a business or creator profile.');
    }
    try {
      await currentUser.getIdToken();
    } catch (e) {
      console.warn('getIdToken refresh notice:', e);
    }
    const ownerId = currentUser.uid;
    return await createBusiness(ownerId, data);
  };

  // Navigate cleanly into Public Storefront or Creator Portfolio
  const navigateToStorefront = (slug: string, explicitPath?: string, explicitPreview = false) => {
    let targetPath = explicitPath;
    if (!targetPath) {
      targetPath = `/${encodeURIComponent(slug.replace(/^@+/, ''))}`;
    }

    if (explicitPreview && !/[?&](preview|mode)=(true|owner)\b/i.test(targetPath)) {
      targetPath += targetPath.includes('?') ? '&preview=owner' : '?preview=owner';
    }

    const qIdx = targetPath.indexOf('?');
    const parsedPathname = qIdx >= 0 ? targetPath.slice(0, qIdx) : targetPath;
    const parsedSearch = qIdx >= 0 ? targetPath.slice(qIdx) : '';

    window.history.pushState({}, '', targetPath);
    const nextRoute = resolvePublicRouteFromUrl(parsedPathname, parsedSearch);
    setPublicRouteInfo(nextRoute);
    const cleanRequestedSlug = slug.trim().replace(/^@+/, '').toLowerCase();
    if (
      selectedBusiness &&
      (selectedBusiness.slug?.trim().toLowerCase() === cleanRequestedSlug ||
        selectedBusiness.username?.trim().replace(/^@+/, '').toLowerCase() === cleanRequestedSlug)
    ) {
      setPublicBusiness(selectedBusiness);
      setIsLoadingPublicStore(false);
      setPublicStoreNotFound(false);
    } else {
      resolvePublicStore(slug);
    }
    setIsShareModalOpen(false);
    setViewMode('storefront');
  };

  // Navigate back to Merchant Dashboard / Home
  const navigateToDashboard = () => {
    window.history.pushState({}, '', '/');
    const nextRoute = resolvePublicRouteFromUrl('/', '');
    setPublicRouteInfo(nextRoute);
    setPublicBusiness(null);
    setPublicStoreNotFound(false);
    setIsLoadingPublicStore(false);
    setViewMode('dashboard');
  };

  // ==========================================
  // ROUTE -2: HIGH-INTENT SEO SERVICE PAGES (/tools/:toolSlug)
  // ==========================================
  if (activeToolSlug) {
    return (
      <>
        <ViewRouter
          viewMode="tool_seo"
          toolSlug={activeToolSlug}
          onCreateFromTool={(intent) => {
            persistPendingIntent(intent);
            if (currentUser) {
              setActiveToolSlug(null);
              if (typeof window !== 'undefined') window.history.pushState({}, '', '/');
              return;
            }
            setAuthModalIntent(intent);
            setAuthModalMode('signup');
            setIsAuthModalOpen(true);
          }}
          onNavigateTool={(slug) => {
            if (typeof window !== 'undefined') window.history.pushState({}, '', `/tools/${slug}`);
            setActiveToolSlug(slug);
          }}
          onNavigateHome={() => {
            if (typeof window !== 'undefined') window.history.pushState({}, '', '/');
            setActiveToolSlug(null);
          }}
        />
        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            initialMode={authModalMode}
            activeIntent={authModalIntent}
            allowNewRegistrations={platformGlobalSettings?.allowNewRegistrations ?? true}
          />
        )}
      </>
    );
  }

  // ==========================================
  // ROUTE -1: RAZORPAY-COMPLIANT LEGAL & CONTACT PAGES
  // ==========================================
  if (legalPage) {
    return (
      <Suspense fallback={<SmoothTopProgressBar />}>
        <LegalPagesView
          page={legalPage}
          onNavigate={(slug) => {
            if (slug === 'home') {
              if (typeof window !== 'undefined') window.history.pushState({}, '', '/');
              setLegalPage(null);
            } else {
              if (typeof window !== 'undefined') window.history.pushState({}, '', `/${slug}`);
              setLegalPage(slug);
            }
          }}
        />
      </Suspense>
    );
  }

  // ==========================================
  // ROUTE 0: MASTER ADMIN CONTROL CENTER MODE (STRICT AUTH GUARD)
  // ==========================================
  if (isMasterAdminMode) {
    const clearAdminUrl = () => {
      if (typeof window !== 'undefined') {
        const p = window.location.pathname.toLowerCase();
        if (p.startsWith('/admin') || p.startsWith('/master-admin') || window.location.search.toLowerCase().includes('admin=true')) {
          window.history.replaceState({}, '', '/');
        }
      }
    };

    // Never flash or mount MasterAdminDashboard while Firebase Auth or admin role check is pending
    if (authLoading || adminAuthStatus === 'checking') {
      return <AdminPageSkeleton />;
    }

    if (currentUser && currentUser.email && adminAuthStatus === 'authorized') {
      return (
        <Suspense fallback={<AdminPageSkeleton />}>
          <MasterAdminDashboard
            adminEmail={currentUser.email}
            onLogout={async () => {
              await logout();
              setAdminAuthStatus('unauthorized');
              setIsMasterAdminMode(false);
              clearAdminUrl();
            }}
            onBackToApp={() => {
              setIsMasterAdminMode(false);
              clearAdminUrl();
            }}
            onOpenStoreDashboard={async (targetBiz) => {
              setBusinesses((prev) =>
                prev.some((b) => b.id === targetBiz.id) ? prev : [targetBiz, ...prev]
              );
              selectBusiness(targetBiz);
              setActiveTab('overview');
              setIsMasterAdminMode(false);
              clearAdminUrl();
            }}
          />
        </Suspense>
      );
    }

    return (
      <Suspense fallback={<AdminPageSkeleton />}>
        <MasterAdminLogin
          onLoginSuccess={() => {
            setAdminAuthStatus('authorized');
            setIsMasterAdminMode(true);
          }}
          onBackToApp={() => {
            setIsMasterAdminMode(false);
            clearAdminUrl();
          }}
        />
      </Suspense>
    );
  }

  // ==========================================
  // PLATFORM-WIDE MAINTENANCE MODE ENFORCEMENT
  // ==========================================
  const isAuthorizedAdminUser = Boolean(
    currentUser?.email &&
      currentUser.emailVerified === true &&
      isUserAuthorizedAdmin(currentUser.email)
  );
  if (platformGlobalSettings?.maintenanceMode && !isAuthorizedAdminUser) {
    return (
      <PlatformMaintenanceView
        settings={platformGlobalSettings}
        onOpenAdminLogin={() => setIsMasterAdminMode(true)}
      />
    );
  }

  // ==========================================
  // ROUTE: DIRECT CUSTOM QUOTE PAYMENT
  // ==========================================
  if (quotePayInfo) {
    if (loadingQuotePay) {
      return <PublicPageSkeleton />;
    }
    if (quotePayBusiness) {
      return (
        <Suspense fallback={<PublicPageSkeleton />}>
          <QuotePaymentView
            business={quotePayBusiness}
            requestId={quotePayInfo.requestId}
            onBackToStorefront={() => {
              setQuotePayInfo(null);
              navigateToStorefront(quotePayBusiness.slug);
            }}
          />
        </Suspense>
      );
    }
  }

  // ==========================================
  // ROUTE 1: PUBLIC STOREFRONT RESOLUTION
  // ==========================================
  if (publicRouteInfo.isPublicRoute || publicStoreSlug || publicCustomDomainHost || (viewMode === 'storefront' && (publicBusiness || selectedBusiness))) {
    // 1A. Loading Screen (shown while resolving - never flashes platform logo or 404)
    if (isLoadingPublicStore || ((publicStoreSlug || publicCustomDomainHost) && !publicBusiness && !publicStoreNotFound)) {
      return <PublicPageSkeleton />;
    }

    // 1B. Storefront Found & Authoritative Availability Check
    // Public routes must strictly resolve using publicBusiness, never fall back to selectedBusiness!
    const rawTargetBusiness = (publicRouteInfo.isPublicRoute || publicStoreSlug || publicCustomDomainHost)
      ? publicBusiness
      : (viewMode === 'storefront' ? (publicBusiness || selectedBusiness) : null);
    const targetBusiness = normalizeBusinessData(rawTargetBusiness);

    if (targetBusiness && !publicStoreNotFound) {
      const { targetView } = resolveTargetViewForBusiness(publicRouteInfo, targetBusiness);

      // Public URLs must NEVER redirect into dashboard/onboarding or expose owner chrome to visitors.
      // Floating "Edit Page" pill and owner-only controls are strictly permitted ONLY when currentUser?.uid === targetBusiness.ownerId.
      const isVerifiedOwner =
        Boolean(
          currentUser?.uid &&
            targetBusiness.ownerId &&
            currentUser.uid === targetBusiness.ownerId
        ) && targetBusiness.status !== 'deleted';

      const isExplicitOwnerPreview =
        publicRouteInfo.isExplicitPreview &&
        isVerifiedOwner &&
        targetBusiness.status !== 'deleted';

      const availability = evaluatePublicAvailability(targetBusiness, targetView, isExplicitOwnerPreview);

      if (!availability.isAvailable) {
        return (
          <PublicStatusView
            status={availability.status}
            title={availability.title}
            message={availability.message}
            helperNote={availability.helperNote}
            requestedSlug={publicStoreSlug || targetBusiness.slug}
            targetView={publicRouteInfo.explicitView}
            isExplicitPreview={isExplicitOwnerPreview}
            onBackToDashboard={isExplicitOwnerPreview ? navigateToDashboard : undefined}
            onGoToHome={() => { window.location.href = '/'; }}
            onRetry={() =>
              publicCustomDomainHost
                ? resolvePublicStoreByCustomDomain(publicCustomDomainHost, true)
                : resolvePublicStore(publicStoreSlug || targetBusiness.slug, true)
            }
          />
        );
      }

      return (
        <div className="relative">
          <ViewRouter
            key={targetBusiness.id}
            viewMode={targetView === 'store' ? 'storefront' : targetView === 'bio' ? 'biolink' : targetView}
            targetBusiness={targetBusiness}
            isOwner={isVerifiedOwner}
            isExplicitPreview={isExplicitOwnerPreview}
            initialCategory={publicRouteInfo.categoryDeepLink || undefined}
            formSlug={publicRouteInfo.formSlug || undefined}
            onBackToDashboard={isExplicitOwnerPreview ? navigateToDashboard : undefined}
            onOpenStorefront={navigateToStorefront}
            onOpenDigitalCard={
              isExplicitOwnerPreview
                ? () => {
                    setSelectedBusiness(targetBusiness);
                    setIsShareModalOpen(true);
                  }
                : undefined
            }
          />
          {isExplicitOwnerPreview && (
            <div className="fixed bottom-4 left-4 z-50">
              <button
                type="button"
                onClick={() => {
                  setSelectedBusiness(targetBusiness);
                  navigateToDashboard();
                }}
                className="px-3.5 py-2 bg-slate-900/85 hover:bg-slate-900 backdrop-blur-md text-white rounded-full shadow-lg font-semibold text-xs flex items-center gap-1.5 border border-white/15 cursor-pointer transition hover:scale-[1.03]"
              >
                <Pencil className="w-3.5 h-3.5 text-emerald-300" />
                <span>Edit Page</span>
              </button>
            </div>
          )}
        </div>
      );
    }

    // 1C. Database Quota Exhausted vs Genuine Not Found (404)
    if (publicStoreQuotaExceeded) {
      return (
        <PublicStatusView
          status="UNPUBLISHED"
          title="Database Daily Read Limit Reached"
          message="This public PageBee.in page couldn't be loaded right now because the database reached its daily free-tier read limit."
          helperNote="Daily service limits reset automatically at midnight Pacific time. Please try refreshing shortly."
          requestedSlug={publicStoreSlug || publicCustomDomainHost}
          targetView={publicRouteInfo.explicitView}
          isExplicitPreview={false}
          onGoToHome={() => { window.location.href = '/'; }}
          onRetry={
            publicCustomDomainHost
              ? () => resolvePublicStoreByCustomDomain(publicCustomDomainHost, true)
              : publicStoreSlug
              ? () => resolvePublicStore(publicStoreSlug, true)
              : undefined
          }
        />
      );
    }

    return (
      <PublicStatusView
        status="NOT_FOUND"
        title="Page not found"
        message="We couldn't find a public PageBee.in page at this address."
        helperNote="Please verify the handle in the URL or visit the PageBee.in homepage."
        requestedSlug={publicStoreSlug || publicCustomDomainHost}
        targetView={publicRouteInfo.explicitView}
        isExplicitPreview={false}
        onGoToHome={() => { window.location.href = '/'; }}
        onRetry={
          publicCustomDomainHost
            ? () => resolvePublicStoreByCustomDomain(publicCustomDomainHost, true)
            : publicStoreSlug
            ? () => resolvePublicStore(publicStoreSlug, true)
            : undefined
        }
      />
    );
  }

  // ==========================================
  // ROUTE 2: AUTHENTICATION & LOADING GATES
  // ==========================================
  if (authLoading || (currentUser && businessLoading)) {
    return <DashboardShellSkeleton />;
  }

  // Business Resolution Error Gate (Network/Firestore error - NEVER send to onboarding on error!)
  if (currentUser && businessError && businesses.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-heading">Unable to Load Workspace</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {businessError || 'We encountered a problem connecting to your store data. Please check your connection and retry.'}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => retryLoadBusinesses()}
              className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" /> Retry
            </button>
            <button
              type="button"
              onClick={logout}
              className="py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If User is Not Logged In -> Show Full SaaS Landing Page Experience immediately
  if (!currentUser) {
    return (
      <>
        <LandingPage
          onOpenAuth={(mode, intent) => {
            if (intent) {
              persistPendingIntent(intent);
            }
            setAuthModalIntent(intent || getPendingIntent());
            setAuthModalMode(mode);
            setIsAuthModalOpen(true);
          }}
          onExploreDemoStore={(demoSlug) => {
            navigateToStorefront(demoSlug);
          }}
          onOpenMasterAdmin={() => setIsMasterAdminMode(true)}
        />

        {/* Auth Modal */}
        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            initialMode={authModalMode}
            activeIntent={authModalIntent}
            allowNewRegistrations={platformGlobalSettings?.allowNewRegistrations ?? true}
          />
        )}
      </>
    );
  }

  // Full-page SaaS Setup Experience for creating a new business or when user genuinely has 0 businesses
  if (isOnboardingOpen || (businessesLoaded && !businessError && businesses.length === 0)) {
    if (platformGlobalSettings?.allowNewRegistrations === false && !isAuthorizedAdminUser && businesses.length === 0) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 font-heading">Registrations Temporarily Closed</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              New merchant onboarding is currently paused by platform administration. Please check back soon or contact support if you need assistance.
            </p>
            <button
              type="button"
              onClick={logout}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      );
    }

    return (
      <Suspense fallback={<DashboardShellSkeleton />}>
        <OnboardingWizard
          onComplete={(newBiz) => {
            handleOnboardingComplete(newBiz);
          }}
          onCancel={businesses.length > 0 ? () => setIsOnboardingOpen(false) : undefined}
          createBusinessFn={handleCreateBusiness}
          currentUserEmail={currentUser?.email || undefined}
          currentUserName={currentUser?.displayName || undefined}
          onSignOut={logout}
          isAdditionalPage={businesses.length > 0}
          existingSlugs={businesses.map((b) => b.slug).filter(Boolean)}
        />
      </Suspense>
    );
  }

  // ==========================================
  // ROUTE 3: LOGGED-IN VENDOR DASHBOARD
  // ==========================================
  if (!selectedBusiness && businesses.length > 0) {
    selectBusiness(businesses[0]);
    return <DashboardShellSkeleton />;
  }

  if (!selectedBusiness) {
    return <DashboardShellSkeleton />;
  }

  const biz = selectedBusiness;

  return (
    <div key={biz.id} className="min-h-screen bg-slate-100/70 flex font-sans text-slate-900 w-full overflow-x-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setIsSidebarOpen(false);
        }}
        business={biz}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpenStorefront={() => navigateToStorefront(biz.slug, undefined, true)}
        onLogout={logout}
        onOpenMasterAdmin={() => setIsMasterAdminMode(true)}
        onOpenAddTools={() => setIsAddToolsOpen(true)}
      />

      {/* Main Workspace Area: lg:pl-64 guarantees zero overlap with fixed sidebar on desktop */}
      <div className="flex-1 flex flex-col min-w-0 w-full lg:pl-64 overflow-x-hidden">
        {/* Top Header */}
        <Header
          business={biz}
          userBusinesses={businesses}
          onSelectBusiness={handleSelectBusiness}
          onCreateNewBusiness={() => setIsOnboardingOpen(true)}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onOpenStorefront={() => navigateToStorefront(biz.slug, undefined, true)}
          onOpenShareModal={() => setIsShareModalOpen(true)}
          onNavigateToNotifications={() => {
            setActiveTab('notifications');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateToCrm={() => {
            setActiveTab('customers');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateToPages={() => {
            setActiveTab('agency');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          userName={currentUser.displayName || currentUser.email}
          onLogout={logout}
          onOpenSettings={() => setActiveTab('settings')}
        />

        {/* Tab Content Router */}
        <main className="flex-1 p-3 sm:p-6 md:p-8 max-w-7xl mx-auto w-full min-w-0 overflow-x-hidden">
          {isQuotaBannerVisible && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-extrabold text-amber-950">
                  Daily Service Limit Reached
                </div>
                <p className="text-amber-900 leading-relaxed">
                  Showing locally cached data while daily service limits reset automatically (midnight Pacific).
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    clearQuotaCooldown();
                    invalidateReadCache();
                    setIsQuotaBannerVisible(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-white border border-amber-300 text-amber-950 font-bold hover:bg-amber-100 transition cursor-pointer"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Prominent Active Page Switcher Pill + New Independent Page Action */}
          <ActivePageSwitcherBar
            business={biz}
            userBusinesses={businesses}
            onSelectBusiness={handleSelectBusiness}
            onCreateNewBusiness={() => {
              clearPendingIntent();
              setIsOnboardingOpen(true);
            }}
            onNavigateToPages={() => {
              setActiveTab('agency');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          <Suspense fallback={<DashboardTabSkeleton />}>
            {activeTab === 'overview' && (
              <DashboardOverview
                business={biz}
                setActiveTab={setActiveTab}
                onOpenStorefront={() => navigateToStorefront(biz.slug, undefined, true)}
                onOpenShareModal={() => setIsShareModalOpen(true)}
                onOpenAddTools={() => setIsAddToolsOpen(true)}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'catalog' && <CatalogManager business={biz} />}

            {activeTab === 'portfolio' && (
              <PortfolioManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'events' && <EventManager business={biz} />}

            {activeTab === 'quotes' && <CustomQuoteManager business={biz} />}

            {activeTab === 'recommendations' && (
              <AffiliateManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
                onOpenStorefront={(slug, path) => navigateToStorefront(slug, path)}
              />
            )}

            {activeTab === 'categories' && <CategoryManager business={biz} />}

            {activeTab === 'orders' && <OrderManager business={biz} />}

            {activeTab === 'bookings' && (
              <BookingManager
                business={biz}
                onOpenCrm={() => setActiveTab('customers')}
              />
            )}

            {activeTab === 'customers' && <CustomerManager business={biz} />}

            {activeTab === 'reviews' && (
              <ReviewsManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'offers' && (
              <OffersManager
                business={biz}
                onOpenCrm={() => setActiveTab('customers')}
              />
            )}

            {activeTab === 'stamp_card' && (
              <StampCardManager
                business={biz}
                onOpenCrm={() => setActiveTab('customers')}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'counter_hub' && (
              <CounterHubManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'reel_finder' && (
              <ReelFinderManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'vip_club' && (
              <VipClubManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
                onOpenCrm={() => setActiveTab('customers')}
              />
            )}

            {activeTab === 'membership_passes' && (
              <MembershipPassManager
                business={biz}
                onOpenCrm={() => setActiveTab('customers')}
              />
            )}

            {activeTab === 'custom_forms' && (
              <CustomFormManager
                business={biz}
                onOpenCrm={() => setActiveTab('customers')}
              />
            )}

            {activeTab === 'rate_card' && (
              <RateCardManager business={biz} />
            )}

            {activeTab === 'analytics' && <AnalyticsView business={biz} />}

            {activeTab === 'modules' && (
              isCreatorProfile(biz) ? (
                <CreatorModulesManager
                  business={biz}
                  onNavigateTab={setActiveTab}
                  onBusinessUpdated={(updated) => {
                    setSelectedBusiness(updated);
                    setBusinesses((prev) =>
                      prev.map((b) => (b.id === updated.id ? updated : b))
                    );
                  }}
                />
              ) : (
                <ModuleManager
                  business={biz}
                  onNavigateTab={setActiveTab}
                  onBusinessUpdated={(updated) => {
                    setSelectedBusiness(updated);
                    setBusinesses((prev) =>
                      prev.map((b) => (b.id === updated.id ? updated : b))
                    );
                  }}
                />
              )
            )}

            {activeTab === 'payments' && (
              <StorePaymentsManager
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'notifications' && (
              <NotificationHistoryView
                business={biz}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === 'biolink' && (
              <BioProfileManager
                business={biz}
                onOpenAddTools={() => setIsAddToolsOpen(true)}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            )}

            {activeTab === 'share' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-heading">
                    Digital Visiting Card & QR
                  </h2>
                  <p className="text-xs text-slate-500">
                    Share your scannable QR card with customers or display it at your store checkout.
                  </p>
                </div>
                <DigitalCardPreview
                  business={biz}
                  onOpenStore={() => navigateToStorefront(biz.slug)}
                  onBusinessUpdated={(updated) => {
                    setSelectedBusiness(updated);
                    setBusinesses((prev) =>
                      prev.map((b) => (b.id === updated.id ? updated : b))
                    );
                  }}
                />
              </div>
            )}

            {activeTab === 'design' && (
              <AiDesignStudio
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
                onOpenStorefront={() => navigateToStorefront(biz.slug, undefined, true)}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'agency' && (
              <AgencyManager
                businesses={businesses}
                selectedBusiness={biz}
                onSelectBusiness={(clientBiz) => {
                  handleSelectBusiness(clientBiz);
                }}
                onOpenSettings={(clientBiz) => {
                  handleSelectBusiness(clientBiz);
                  setActiveTab('settings');
                }}
                onBusinessCreated={(newClient) => {
                  invalidateReadCache();
                  setBusinesses((prev) => [newClient, ...prev.filter((b) => b.id !== newClient.id)]);
                }}
                onBusinessUpdated={(updated) => {
                  if (updated.id === biz.id) setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
                onOpenStorefront={(slug) => navigateToStorefront(slug, undefined, true)}
              />
            )}

            {(activeTab === 'settings' || activeTab === 'profile') && (
              <StoreSettings
                business={biz}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
                onBusinessDeleted={handleBusinessDeleted}
              />
            )}
          </Suspense>
        </main>
      </div>

      {/* + Add More Tools Drawer */}
      <Suspense fallback={null}>
        <AddMoreToolsDrawer
          isOpen={isAddToolsOpen}
          onClose={() => setIsAddToolsOpen(false)}
          business={biz}
          onNavigateTab={(tab) => {
            setActiveTab(tab);
            setIsAddToolsOpen(false);
          }}
          onBusinessUpdated={(updated) => {
            setSelectedBusiness(updated);
            setBusinesses((prev) =>
              prev.map((b) => (b.id === updated.id ? updated : b))
            );
          }}
        />
      </Suspense>

      {/* Share / QR Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-white rounded-3xl p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto my-auto">
            <button
              type="button"
              onClick={() => setIsShareModalOpen(false)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm transition cursor-pointer"
            >
              ✕
            </button>
            <Suspense fallback={<div className="h-64 flex items-center justify-center"><Loader2 className="w-8 h-8 text-emerald-600 animate-spin" /></div>}>
              <DigitalCardPreview
                business={biz}
                onOpenStore={() => {
                  setIsShareModalOpen(false);
                  navigateToStorefront(biz.slug);
                }}
                onBusinessUpdated={(updated) => {
                  setSelectedBusiness(updated);
                  setBusinesses((prev) =>
                    prev.map((b) => (b.id === updated.id ? updated : b))
                  );
                }}
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* Floating Quick Actions Button with Dynamic Branding & Profile Differentiation */}
      <Suspense fallback={null}>
        <FloatingActionButton
          business={biz}
          onSelectTab={(tab) => setActiveTab(tab as any)}
          onOpenStorefront={() => navigateToStorefront(biz.slug)}
          onOpenShareModal={() => setIsShareModalOpen(true)}
        />
      </Suspense>

      {/* Real-time Push Notification Alert Banner with Swipe-to-Dismiss */}
      <AnimatePresence>
        {activeAlertNotification && (
          <div className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
            <motion.div
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.7}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 100 || Math.abs(info.velocity.x) > 500) {
                  setActiveAlertNotification(null);
                }
              }}
              initial={{ y: -50, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -30, opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              whileTap={{ cursor: 'grabbing' }}
              className={`max-w-md w-full bg-slate-900/95 backdrop-blur-md border text-white rounded-3xl p-5 shadow-2xl flex items-start gap-4 cursor-grab touch-pan-y pointer-events-auto select-none ${
                isCreatorProfile(biz) ? 'border-purple-500/50' : 'border-emerald-500/50'
              }`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden border ${
                isCreatorProfile(biz)
                  ? 'bg-purple-600/20 border-purple-500/30 text-purple-400'
                  : 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400'
              }`}>
                {biz.logo ? (
                  <SmartImage src={biz.logo} alt={biz.name} thumbnail fallbackType="avatar" fallbackText={biz.name} className="w-full h-full object-cover" />
                ) : (
                  <Bell className="w-6 h-6 animate-bounce" />
                )}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold uppercase tracking-wider ${
                      isCreatorProfile(biz) ? 'text-purple-400' : 'text-emerald-400'
                    }`}>
                      {activeAlertNotification.headerLabel}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium hidden sm:inline">(Swipe to dismiss)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveAlertNotification(null)}
                    className="text-slate-400 hover:text-white text-xs font-bold p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <h4 className="font-extrabold text-sm text-white">{activeAlertNotification?.title}</h4>
                <p className="text-xs text-slate-300">{activeAlertNotification?.body}</p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeAlertNotification && selectedBusiness?.id) {
                        markNotificationAsRead(selectedBusiness.id, activeAlertNotification.id).catch(() => {});
                        setActiveTab(activeAlertNotification.targetTab);
                        setActiveAlertNotification(null);
                      }
                    }}
                    className={`w-full py-2 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-sm flex items-center justify-center gap-2 ${
                      isCreatorProfile(biz)
                        ? 'bg-purple-600 hover:bg-purple-500'
                        : 'bg-emerald-600 hover:bg-emerald-500'
                    }`}
                  >
                    {activeAlertNotification.buttonLabel} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StorefrontCartProvider>
        <LanguageProvider>
          <MainContent />
          <OfflineBanner />
        </LanguageProvider>
      </StorefrontCartProvider>
    </AuthProvider>
  );
}
