import React, { useState, useEffect } from 'react';
import { SafeImage } from '../common/SafeImage';
import { SmartImage } from '../common/SmartImage';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { getBusinessLogo } from '../../utils/branding';
import { getStorefrontFallbackBannerStyle } from '../../utils/storefrontPresets';
import {
  getBannerCompositionStyle,
  getBannerPatternOverlayStyle,
  getDesignButtonRadiusClass,
  getDesignCardRadiusClass,
  getDesignCardShadowClass,
  getDesignCarouselItemClass,
  getDesignCatalogGridClass,
  getDesignFontCss,
  getDesignSpacingClass,
  resolveEffectiveBackgroundState,
} from '../../utils/designStudio';
import { isCreatorProfile } from '../../utils/profileHelper';
import { useStorefrontCart } from '../../context/StorefrontCartContext';
import { CurrencySwitcherPill } from '../common/CurrencySwitcherPill';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { BrandSocialIcon } from '../common/BrandSocialIcons';
import { resolveReviewTemplate } from '../../utils/reviewTemplates';
import { formatPrice, usePreferredCurrency } from '../../utils/currencyHelper';
import { sortBioLinks } from '../../utils/bioLinkOrder';
import {
  getCatalogItems,
  getCategories,
  getOffers,
  getReviews,
  getEvents,
  getBioLinks,
  getPortfolioItems,
  getTestimonials,
  getAffiliateProducts,
  recordAnalyticsEvent,
  incrementShareCount,
  createOrder,
  generateSlug,
  getCanonicalPageBeeUrl,
  getGrowthModuleUrl,
} from '../../services/firebaseService';
import {
  BusinessProfile,
  Category,
  CatalogItem,
  CatalogItemVariant,
  Offer,
  Review,
  EventItem,
  AffiliateProductItem,
  UnifiedSectionKey,
} from '../../types/index';
import { BUSINESS_TYPES } from '../../services/businessConfig';
import {
  Store,
  Download,
  Loader2,
  X,
  ShoppingBag,
  Search,
  MessageCircle,
  Phone,
  MapPin,
  Clock,
  Star,
  Tag,
  Share2,
  ExternalLink,
  Sparkles,
  ChevronRight,
  Plus,
  Check,
  CheckCircle2,
  CalendarCheck,
  BedDouble,
  Car,
  UtensilsCrossed,
  Scissors,
  ArrowLeft,
  QrCode,
  SlidersHorizontal,
  Wrench,
  Ticket,
  FileText,
  Briefcase,
  LayoutGrid,
  Link as LinkIcon,
  ArrowRight,
  Map,
  Globe,
  Instagram,
  Twitter,
  Facebook,
  Mail,
  ArrowUpRight,
  ChevronDown,
  Filter,
  ShieldCheck,
  Award,
  Youtube,
  Pin,
  Zap,
  Copy,
} from 'lucide-react';

// Modals
import { ItemDetailModal } from './ItemDetailModal';
import { AppointmentBookingModal } from './AppointmentBookingModal';
import { StayBookingModal } from './StayBookingModal';
import { RentalBookingModal } from './RentalBookingModal';
import { ConsultationBookingModal } from './ConsultationBookingModal';
import { StorefrontCartDrawer } from './StorefrontCartDrawer';
import { DigitalCheckoutModal } from './DigitalCheckoutModal';
import { ReviewSubmitModal } from './ReviewSubmitModal';
import { CustomerOrdersModal } from './CustomerOrdersModal';
import { CustomQuoteRequestModal } from './CustomQuoteRequestModal';
import { EventsShowcase } from './EventsShowcase';
import { AffiliateProductsShowcase } from './AffiliateProductsShowcase';
import { OffersPassGrid } from './OffersPassGrid';
import { VipOfferClubCard } from './VipOfferClubCard';
import { resolveItemAction } from '../../utils/itemActionResolver';
import { resolveThemePrimaryColor } from '../../utils/portfolioTheme';
import { normalizeSocialLinksToObject } from '../../utils/profileHelper';
import { resolveProductPricing, resolveCatalogVariantOptions } from '../../utils/pricingHelper';
import { getWhatsAppCleanNumber } from '../../utils/phoneHelper';
import {
  isSectionVisible,
  resolveSectionOrder,
  detectSingleFocusModule,
} from '../../utils/sectionVisibility';

interface StorefrontViewProps {
  business: BusinessProfile;
  initialView?: 'store' | 'events' | 'consultations' | 'quotes' | 'reviews';
  initialCategory?: string;
  onBackToDashboard?: () => void;
  onOpenDigitalCard?: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  business,
  initialView = 'store',
  initialCategory,
  onBackToDashboard,
  onOpenDigitalCard,
}) => {
  const [selectedCurrency, setSelectedCurrency] = usePreferredCurrency();
  const displayPriceValue = (amountInInr: number) => formatPrice(amountInInr, selectedCurrency);

  useEffect(() => {
    const storeTitle = business.seoMetaTitle || `${business.name} - Official Digital Store`;
    const storeDesc = business.seoMetaDescription || business.tagline || business.description || 'Explore catalog, instant WhatsApp checkout & direct bookings.';
    const currentUrl = window.location.href;
    const ogImage =
      business.seoMetaImage ||
      business.coverImage ||
      business.banner ||
      business.logo ||
      business.profileImage ||
      `${window.location.origin}/og-banner.png`;

    document.title = storeTitle;

    // Helper to set or create meta tags
    const setMetaTag = (propertyOrName: string, attr: 'property' | 'name', content: string) => {
      let el = document.querySelector(`meta[${attr}="${propertyOrName}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, propertyOrName);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMetaTag('description', 'name', storeDesc);
    setMetaTag('og:title', 'property', storeTitle);
    setMetaTag('og:description', 'property', storeDesc);
    setMetaTag('og:image', 'property', ogImage);
    setMetaTag('og:url', 'property', currentUrl);
    setMetaTag('og:type', 'property', 'website');
    setMetaTag('twitter:card', 'name', 'summary_large_image');
    setMetaTag('twitter:title', 'name', storeTitle);
    setMetaTag('twitter:description', 'name', storeDesc);
    setMetaTag('twitter:image', 'name', ogImage);
  }, [business]);

  if (business.maintenanceMode || business.status === 'maintenance') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-slate-200 space-y-6 animate-in fade-in zoom-in duration-300">
          <div className="w-20 h-20 bg-amber-100 text-amber-700 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
            <Wrench className="w-10 h-10 animate-bounce" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-extrabold uppercase tracking-widest bg-amber-100 text-amber-800 px-3 py-1 rounded-full border border-amber-200">
              Store Under Maintenance
            </span>
            <h1 className="text-2xl font-black text-slate-900 font-heading">
              {business.name} is Temporarily Offline
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {business.maintenanceMessage || 'We are currently performing scheduled system upgrades or taking a short break. Please check back shortly!'}
            </p>
          </div>

          {business.maintenanceImage && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm max-h-48">
              <SmartImage
                src={business.maintenanceImage}
                alt="Maintenance"
                fallbackType="none"
                priority
                className="w-full h-48 object-cover"
              />
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-3">
            {getWhatsAppCleanNumber(business.whatsapp || business.phone || '') ? (
              <a
                href={`https://wa.me/${getWhatsAppCleanNumber(business.whatsapp || business.phone || '')}?text=${encodeURIComponent(`Hi ${business.name}, I wanted to inquire when your store will be back online.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Contact Store on WhatsApp</span>
              </a>
            ) : null}

            {onBackToDashboard && (
              <button
                type="button"
                onClick={onBackToDashboard}
                className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-2xl transition cursor-pointer"
              >
                Return to Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  const {
    setStorefrontBusinessId,
    items: cartItems,
    addItem,
    getItemQuantity,
    totalItemsCount,
    subtotal,
    isCartOpen,
    setIsCartOpen,
  } = useStorefrontCart();

  const readStoreCache = (bizId: string): Record<string, any> | null => {
    try {
      const raw = localStorage.getItem(`storelly_store_cache_${bizId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const initialStoreCache = readStoreCache(business.id);

  // Data states (synchronously hydrated per business.id to eliminate initial flicker)
  const [categories, setCategories] = useState<Category[]>(() =>
    initialStoreCache?.categories
      ? (initialStoreCache.categories as Category[])
          .filter((c) => c.isActive !== false && c.isArchived !== true)
          .sort((a, b) => ((b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : []
  );
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() =>
    initialStoreCache?.items ? (initialStoreCache.items as CatalogItem[]) : []
  );
  const [offers, setOffers] = useState<Offer[]>(() => initialStoreCache?.offers || []);
  const [reviews, setReviews] = useState<Review[]>(() => initialStoreCache?.reviews || []);
  const [events, setEvents] = useState<EventItem[]>(() => initialStoreCache?.events || []);
  const [bioLinks, setBioLinks] = useState<any[]>(() => initialStoreCache?.bioLinks || []);
  const [portfolioItems, setPortfolioItems] = useState<any[]>(() => initialStoreCache?.portfolioItems || []);
  const [testimonials, setTestimonials] = useState<any[]>(() => initialStoreCache?.testimonials || []);
  const [affiliateProducts, setAffiliateProducts] = useState<AffiliateProductItem[]>(
    () => initialStoreCache?.affiliateProducts || []
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialStoreCache);

  // Filter & Search states
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [foodFilter, setFoodFilter] = useState<'all' | 'veg' | 'non_veg'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');

  // Card Variant & Checkout Action States
  const [selectedVariantsByCard, setSelectedVariantsByCard] = useState<Record<string, CatalogItemVariant | undefined>>({});
  const [sizeErrorItemId, setSizeErrorItemId] = useState<string | null>(null);
  const [copiedAlbumSlug, setCopiedAlbumSlug] = useState(false);

  // Walk-in Store Hold Modal State (no shipping address required)
  const [walkinHoldModalState, setWalkinHoldModalState] = useState<{
    item: CatalogItem;
    variant?: CatalogItemVariant;
    quantity: number;
  } | null>(null);
  const [holdCustomerName, setHoldCustomerName] = useState('');
  const [holdCustomerPhone, setHoldCustomerPhone] = useState('');
  const [holdNote, setHoldNote] = useState('');
  const [isSubmittingHold, setIsSubmittingHold] = useState(false);
  const [holdSuccessOrderNum, setHoldSuccessOrderNum] = useState<string | null>(null);
  const [holdError, setHoldError] = useState<string | null>(null);

  // Modals
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<CatalogItem | null>(null);
  const [selectedItemForBooking, setSelectedItemForBooking] = useState<CatalogItem | null>(null);
  const [selectedItemForDigital, setSelectedItemForDigital] = useState<CatalogItem | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isCustomerOrdersOpen, setIsCustomerOrdersOpen] = useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Reset image errors on business or image URL change
  useEffect(() => {
    setLogoError(false);
    setBannerError(false);
  }, [business.id, business.logo, business.banner, business.coverImage]);

  

  const bizMeta = BUSINESS_TYPES[business.type] || BUSINESS_TYPES.retail;
  const moduleTheme = resolveModuleThemeTokens(business);
  const primaryThemeColor = business.moduleThemeId ? moduleTheme.primaryColor : resolveThemePrimaryColor(business);
  const designStudio = business.designStudio;
  const effectiveBg = resolveEffectiveBackgroundState(designStudio);
  const hasCustomBgImage = effectiveBg.hasImage && Boolean(designStudio?.backgroundImage);
  const bgOverlayOpacity = Math.max(0, Math.min(85, designStudio?.backgroundOverlayOpacity ?? 35)) / 100;
  const designRootStyle: React.CSSProperties = designStudio
    ? {
        fontFamily: getDesignFontCss(designStudio.fontFamily),
        backgroundColor: effectiveBg.hasImage ? '#0F172A' : designStudio.backgroundColor || undefined,
        backgroundImage: effectiveBg.hasGradient ? designStudio.backgroundGradient : undefined,
        color: designStudio.textColor || undefined,
      }
    : moduleTheme.presetId
    ? {
        fontFamily: moduleTheme.fontCss,
        backgroundColor: moduleTheme.backgroundColor,
        backgroundImage: moduleTheme.backgroundGradient,
        color: moduleTheme.textColor,
      }
    : {};
  const catalogLayoutClass = designStudio?.layoutStyle
    ? getDesignCatalogGridClass(designStudio.layoutStyle)
    : 'grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6';
  const isListLayout = designStudio?.layoutStyle === 'list';
  const mainSpacingClass = designStudio?.spacing
    ? getDesignSpacingClass(designStudio.spacing)
    : 'space-y-8';
  const catalogCardRadiusClass = designStudio?.cardRadius
    ? getDesignCardRadiusClass(designStudio.cardRadius)
    : 'rounded-[2rem]';
  const catalogCardShadowClass = designStudio?.cardShadow
    ? getDesignCardShadowClass(designStudio.cardShadow)
    : '';
  const catalogCarouselItemClass = designStudio?.layoutStyle
    ? getDesignCarouselItemClass(designStudio.layoutStyle)
    : '';
  const designBtnRadiusClass = designStudio?.buttonStyle
    ? getDesignButtonRadiusClass(designStudio.buttonStyle)
    : 'rounded-[var(--r12)]';
  const catalogCardSurfaceStyle: React.CSSProperties | undefined = designStudio?.surfaceColor
    ? { backgroundColor: designStudio.surfaceColor }
    : undefined;
  const catalogHeadingStyle: React.CSSProperties | undefined = designStudio?.textColor
    ? { color: designStudio.textColor }
    : undefined;
  const catalogMutedStyle: React.CSSProperties | undefined = designStudio?.mutedTextColor
    ? { color: designStudio.mutedTextColor }
    : undefined;

  // Module enablement flags
  const isCreator = isCreatorProfile(business);
  const isDigitalProductsEnabled = Boolean(
    business.modules?.digital_products || business.modules?.digitalProducts
  );
  const isConsultationsEnabled = Boolean(
    business.modules?.booking_appointments
  );
  const isPortfolioEnabled = Boolean(
    business.modules?.work_portfolio || business.modules?.portfolio
  );
  const isCommerceEnabled = Boolean(
    business.modules?.cart_ordering ||
    business.modules?.products ||
    business.modules?.menu ||
    business.modules?.table_delivery
  );

  // Public Page Section Visibility Toggles (opt-in widgets default strictly to false)
  const secCatalog = isSectionVisible(business, 'showCatalog');
  const secCollections = isSectionVisible(business, 'showCollections');
  const secOffers = isSectionVisible(business, 'showOffers');
  const secBioLinks = isSectionVisible(business, 'showBioLinks');
  const secReelFinder = isSectionVisible(business, 'showReelFinder');
  const secAffiliate = isSectionVisible(business, 'showAffiliate');
  const secDigital = isSectionVisible(business, 'showDigitalProducts');
  const secPortfolio = isSectionVisible(business, 'showPortfolio');
  const secConsultations = isSectionVisible(business, 'showConsultations');
  const secEvents = isSectionVisible(business, 'showEvents');
  const secReviews = isSectionVisible(business, 'showReviews');
  const secVipClub = isSectionVisible(business, 'showVipClub');

  // Filter catalog items strictly based on current active module & section visibility configuration
  const filterCatalogItemsByModules = (items: CatalogItem[]): CatalogItem[] => {
    return items.filter((item) => {
      // 1. Digital product gating (digital files, courses, digital downloads)
      const isDigitalItem =
        item.productType === 'digital_file' ||
        item.type === 'course' ||
        (item.productType !== 'physical' && Boolean(item.digitalFileUrl && item.digitalFileUrl.trim().length > 0));

      if (isDigitalItem) {
        return isDigitalProductsEnabled && secDigital;
      }

      // 2. Consultation slots gating
      if (item.productType === 'consultation_slot') {
        return isConsultationsEnabled && secConsultations;
      }

      // 3. Physical / regular catalog products must respect showCatalog toggle
      if (!secCatalog) {
        return false;
      }

      // 4. For creator profiles: physical commerce products must be gated if no commerce module is enabled
      if (isCreator && (item.productType === 'physical' || !item.productType)) {
        if (!isCommerceEnabled && !isDigitalProductsEnabled) {
          return false;
        }
      }

      return true;
    });
  };

  const handleDigitalPurchase = (item: CatalogItem) => {
    setSelectedItemForDigital(item);
  };


  // Dynamic Browser Title, Favicon & Open Graph Meta Tags Injection for Rich WhatsApp Cards
  useEffect(() => {
    if (business.name) {
      
    document.title = `${business.name} - Official Store`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', business.description || `Shop digital products, services, and exclusive content from ${business.name}.`);
    
    // Advanced SEO
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', window.location.href);

    const ogTags = [
      { property: 'og:title', content: `${business.name} - Official Store` },
      { property: 'og:description', content: business.description || `Shop digital products from ${business.name}` },
      { property: 'og:url', content: window.location.href },
      { property: 'og:type', content: 'website' }
    ];
    
    ogTags.forEach(tag => {
      let el = document.querySelector(`meta[property="${tag.property}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('property', tag.property);
        document.head.appendChild(el);
      }
      el.setAttribute('content', tag.content);
    });

      
      const updateMetaTag = (property: string, content: string, isProperty = true) => {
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

      const storeDesc = business.seoMetaDescription || business.tagline || business.description || `Explore catalog, special offers, and order instantly from ${business.name}.`;
      const storeImage =
        business.seoMetaImage ||
        business.coverImage ||
        business.banner ||
        business.logo ||
        business.profileImage ||
        `${window.location.origin}/og-banner.png`;
      const storeUrl = window.location.href;

      updateMetaTag('og:title', `${business.name} — ${business.tagline || business.category || 'Official Storefront'} | PageBee.in`);
      updateMetaTag('og:description', storeDesc);
      updateMetaTag('og:image', storeImage);
      if (storeImage.startsWith('https://')) {
        updateMetaTag('og:image:secure_url', storeImage);
      }
      updateMetaTag('og:url', storeUrl);
      updateMetaTag('og:type', 'website');
      
      updateMetaTag('twitter:card', 'summary_large_image', false);
      updateMetaTag('twitter:title', business.name, false);
      updateMetaTag('twitter:description', storeDesc, false);
      updateMetaTag('twitter:image', storeImage, false);
    }
    if (business.logo) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.type = 'image/x-icon';
        link.rel = 'shortcut icon';
        const headEl = document.head || document.getElementsByTagName('head')?.[0];
        if (headEl) headEl.appendChild(link);
      }
      link.href = business.logo;
    }
  }, [business]);

  // Initialize cart business ID & record telemetry
  useEffect(() => {
    setStorefrontBusinessId(business.id);
    recordAnalyticsEvent(business.id, 'store_view', { slug: business.slug });
  }, [business.id, business.slug]);

  const sortVisibleCategories = (cats: Category[]): Category[] => {
    return (cats || [])
      .filter((c) => c.isActive !== false && c.isArchived !== true)
      .sort((a, b) => {
        const pinDiff = (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      });
  };

  // Load all public store data from Firestore with Instant LocalStorage Caching
  const loadStoreData = async () => {
    const cacheKey = `storelly_store_cache_${business.id}`;
    const cachedObj = readStoreCache(business.id);
    if (cachedObj) {
      setCatalogItems(filterCatalogItemsByModules(cachedObj.items || []));
      setCategories(sortVisibleCategories(cachedObj.categories || []));
      setOffers(cachedObj.offers || []);
      setReviews(cachedObj.reviews || []);
      setEvents(cachedObj.events || []);
      setBioLinks(cachedObj.bioLinks || []);
      setPortfolioItems(isPortfolioEnabled ? (cachedObj.portfolioItems || []) : []);
      setTestimonials(cachedObj.testimonials || []);
      setAffiliateProducts(cachedObj.affiliateProducts || []);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    try {
      const needPortfolio = isPortfolioEnabled && secPortfolio;
      const [
        fetchedItems,
        fetchedCategories,
        fetchedOffers,
        fetchedReviews,
        fetchedEvents,
        fetchedBioLinks,
        fetchedPortfolioItems,
        fetchedTestimonials,
        fetchedAffiliates,
      ] = await Promise.all([
        secCatalog || secDigital || secConsultations
          ? getCatalogItems(business.id, true)
          : Promise.resolve([]),
        secCollections || secCatalog
          ? getCategories(business.id)
          : Promise.resolve([]),
        secOffers ? getOffers(business.id) : Promise.resolve([]),
        secReviews ? getReviews(business.id) : Promise.resolve([]),
        secEvents ? getEvents(business.id) : Promise.resolve([]),
        secBioLinks ? (getBioLinks(business.id) as Promise<any[]>) : Promise.resolve([]),
        needPortfolio ? getPortfolioItems(business.id, true) : Promise.resolve([]),
        needPortfolio ? getTestimonials(business.id, true) : Promise.resolve([]),
        secAffiliate ? getAffiliateProducts(business.id) : Promise.resolve([]),
      ]);

      const activeCategories = sortVisibleCategories(fetchedCategories);
      const activeOffers = fetchedOffers.filter((o) => o.isActive);
      const publishedReviews = fetchedReviews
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
      const activeEvents = fetchedEvents.filter((e) => e.status !== 'cancelled');
      const activeAffiliates = (fetchedAffiliates || []).filter((a) => a.status !== 'archived');

      // Filter catalog items according to currently active modules
      const visibleItems = filterCatalogItemsByModules(fetchedItems);

      setCatalogItems(visibleItems);
      setCategories(activeCategories);
      setOffers(activeOffers);
      setReviews(publishedReviews);
      setEvents(activeEvents);
      setBioLinks(sortBioLinks(fetchedBioLinks.filter((l) => l.enabled)));
      setPortfolioItems(isPortfolioEnabled ? fetchedPortfolioItems : []);
      setTestimonials(fetchedTestimonials);
      setAffiliateProducts(activeAffiliates);

      // Save raw items to cache so when modules are toggled back on, items reappear instantly
      localStorage.setItem(
        cacheKey,
        JSON.stringify({
          items: fetchedItems,
          categories: activeCategories,
          offers: activeOffers,
          reviews: publishedReviews,
          events: activeEvents,
          bioLinks: sortBioLinks(fetchedBioLinks.filter((l) => l.enabled)),
          portfolioItems: isPortfolioEnabled ? fetchedPortfolioItems : [],
          testimonials: fetchedTestimonials,
          affiliateProducts: activeAffiliates,
          timestamp: Date.now(),
        })
      );
    } catch (err) {
      console.error('Error loading storefront data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStoreData();
  }, [business.id, JSON.stringify(business.modules), JSON.stringify(business.enabledSections)]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const itemId = urlParams.get('item') || urlParams.get('product');
    const categoryParam = urlParams.get('category');
    const viewParam = urlParams.get('view');
    const tableParam = urlParams.get('table');
    const reviewParam = urlParams.get('review') || urlParams.get('openReview');

    if (
      reviewParam === '1' ||
      reviewParam === 'true' ||
      window.location.pathname.toLowerCase().endsWith('/review')
    ) {
      setIsReviewModalOpen(true);
    }

    if (tableParam && business.modules.table_delivery) {
      // Save table to local storage for persistence across the session
      localStorage.setItem(`storelly_table_${business.id}`, tableParam);
    }

    // Deep link to a specific item (gated by module + section visibility flag)
    if (itemId && catalogItems.length > 0) {
      const item = catalogItems.find(i => i.id === itemId || i.slug === itemId);
      if (item) {
        if (item.productType === 'digital_file') {
          if (isDigitalProductsEnabled && secDigital) {
            setSelectedItemForDigital(item);
          }
        } else if (secCatalog) {
          setSelectedItemForDetail(item);
        }
      }
    }

    // Deep link to a specific category or seasonal collection (/slug/collection/:collectionSlug or ?category=...)
    const targetCategoryKey = categoryParam || initialCategory;
    if (targetCategoryKey && categories.length > 0) {
      const normalizedTarget = targetCategoryKey.trim().toLowerCase();
      const cat = categories.find(
        (c) =>
          c.id === targetCategoryKey ||
          (c.slug && c.slug.toLowerCase() === normalizedTarget) ||
          generateSlug(c.name) === normalizedTarget ||
          c.name.toLowerCase() === normalizedTarget
      );
      if (cat) {
        setSelectedCategory(cat.id);
      }
    }

    // Deep link to a specific view/action
    const effectiveView = viewParam || initialView;
    if (effectiveView === 'quotes') {
      setIsQuoteModalOpen(true);
    } else if (effectiveView === 'reviews' && secReviews) {
      const el = document.getElementById('reviews-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (effectiveView === 'portfolio' && isPortfolioEnabled && secPortfolio) {
      const el = document.getElementById('portfolio-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (effectiveView === 'events' && secEvents) {
      const el = document.getElementById('events-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (effectiveView === 'consultations' && isConsultationsEnabled && secConsultations) {
      const consultSlot = catalogItems.find(i => i.productType === 'consultation_slot' || i.type === 'service' || i.productType === 'service');
      if (consultSlot) {
        setSelectedItemForBooking(consultSlot);
      }
    }
  }, [
    catalogItems,
    categories,
    initialView,
    initialCategory,
    isPortfolioEnabled,
    isDigitalProductsEnabled,
    isConsultationsEnabled,
    secCatalog,
    secDigital,
    secReviews,
    secPortfolio,
    secEvents,
    secConsultations,
    business.id,
  ]);

  // Calculate average rating strictly from actual reviews (never invent fake 5.0)
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  // Filter & sort catalog items with strict module + section visibility gating
  const filteredItems = catalogItems
    .filter((item) => {
      // 1. Explicit module & visibility gating defense
      const isDigitalItem =
        item.productType === 'digital_file' ||
        item.type === 'course' ||
        (item.productType !== 'physical' && Boolean(item.digitalFileUrl && item.digitalFileUrl.trim().length > 0));

      if (isDigitalItem) {
        if (!isDigitalProductsEnabled || !secDigital) return false;
      } else if (item.productType === 'consultation_slot') {
        if (!isConsultationsEnabled || !secConsultations) return false;
      } else {
        if (!secCatalog) return false;
        if (isCreator && (item.productType === 'physical' || !item.productType)) {
          if (!isCommerceEnabled && !isDigitalProductsEnabled) return false;
        }
      }

      // 2. Category filter
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
        return false;
      }
      // 3. Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesDesc = (item.shortDescription || '').toLowerCase().includes(query);
        if (!matchesName && !matchesDesc) return false;
      }
      // 4. Food veg/non-veg filter
      if (foodFilter === 'veg' && item.isVeg !== true) return false;
      if (foodFilter === 'non_veg' && item.isVeg === true) return false;

      return true;
    })
    .sort((a, b) => {
      const priceA = resolveProductPricing(a).sellingPrice;
      const priceB = resolveProductPricing(b).sellingPrice;
      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

  const handleShareStore = () => {
    incrementShareCount(business.id);
    const url = window.location.href;
    if (navigator.share) {
      navigator
        .share({
          title: business.name,
          text: `Check out ${business.name} online storefront:`,
          url,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const isOrderable =
    business.status !== 'maintenance' &&
    Boolean(
      business.modules?.cart_ordering ||
      business.modules?.products ||
      business.modules?.menu ||
      business.modules?.table_delivery
    );



  return (
    <div
      className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 pb-28 font-sans selection:bg-emerald-100 selection:text-emerald-900 relative"
      style={designRootStyle}
    >
      {hasCustomBgImage && (
        <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
          <img
            src={designStudio!.backgroundImage}
            alt=""
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(15,23,42,${bgOverlayOpacity})` }}
          />
        </div>
      )}
      {/* Main Store Banner & Profile Header */}
      <header className="relative bg-white border-b border-slate-200/80 shadow-xs overflow-hidden">
        {/* 1. Banner Cover */}
        <div className="relative h-36 sm:h-48 md:h-60 lg:h-64 w-full bg-slate-900 overflow-hidden">
          {(business.banner || business.coverImage) && !bannerError ? (
            <div className="w-full h-full relative">
              <SafeImage
                src={business.banner || business.coverImage}
                alt={business.name}
                fallbackType="banner"
                loading="eager"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
            </div>
          ) : (
            <div
              className="w-full h-full flex items-center justify-center relative overflow-hidden"
              style={
                designStudio?.heroBannerComposition
                  ? getBannerCompositionStyle(designStudio.heroBannerComposition)
                  : getStorefrontFallbackBannerStyle(business, primaryThemeColor)
              }
            >
              {designStudio?.heroBannerComposition && (
                <div
                  className="absolute inset-0"
                  style={getBannerPatternOverlayStyle(designStudio.heroBannerComposition.pattern)}
                />
              )}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_55%)]" />
              <div className="relative z-10 flex flex-col items-center gap-2 text-white/85 px-4 text-center">
                <Store className="w-9 h-9" />
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] truncate max-w-full">
                  {business.name}
                </span>
                {designStudio?.heroBannerComposition?.mood && (
                  <span className="text-xs font-medium text-white/85 max-w-md line-clamp-1">
                    {designStudio.heroBannerComposition.mood}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Floating Currency Switcher & Share Button on Banner */}
          <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2">
            <CurrencySwitcherPill
              value={selectedCurrency}
              onChange={setSelectedCurrency}
              variant="overlay"
              align="right"
            />
            <button
              type="button"
              onClick={handleShareStore}
              aria-label="Share Store"
              className="p-2.5 sm:p-3 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-2xl text-white transition border border-white/20 shadow-md active:scale-95 cursor-pointer"
              title="Share Store"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* 2. Profile Identity & Action Area: Responsive Grid / Flex-Column Architecture */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 sm:gap-6 -mt-12 sm:-mt-16 md:-mt-20 relative z-10">
            
            {/* Identity Group: Logo + Structured Info */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5 text-center sm:text-left min-w-0 flex-1">
              
              {/* Profile Avatar / Logo (Self-contained, non-colliding container) */}
              <div className="shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 bg-white rounded-2xl sm:rounded-3xl shadow-xl p-1.5 border-4 border-white overflow-hidden bg-slate-50 flex items-center justify-center">
                  {getBusinessLogo(business) && !logoError ? (
                    <SafeImage
                      src={getBusinessLogo(business)!}
                      alt={business.name}
                      fallbackType="avatar"
                      loading="eager"
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-cover object-center rounded-xl sm:rounded-2xl"
                    />
                  ) : (
                    <div
                      className="w-full h-full rounded-xl sm:rounded-2xl font-black text-2xl sm:text-4xl uppercase font-heading flex items-center justify-center select-none shadow-inner"
                      style={{ backgroundColor: primaryThemeColor, color: '#ffffff' }}
                    >
                      {business.name.substring(0, 2)}
                    </div>
                  )}
                </div>
              </div>

              {/* Flex-Column for Store Name, Badges, Category, Tagline */}
              {(() => {
                const isCreator = isCreatorProfile(business);
                const displayCategory = isCreator
                  ? (business.portfolioSettings?.profession || business.tagline || business.category || '')
                  : (business.category || bizMeta.label || '');
                const displayTagline = business.tagline || business.bio || business.description || '';

                return (
                  <div className="flex flex-col gap-1.5 min-w-0 flex-1 pt-1 sm:pt-0">
                    {/* Row A: Store Name + Verified Badge */}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-2.5">
                      <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 font-heading tracking-tight break-words max-w-full">
                        {business.name}
                      </h1>
                      {Boolean(business.isVerified) && (
                        <VerifiedBadge verified={true} size="md" />
                      )}
                    </div>

                    {/* Row B: Clean unboxed typographic metadata (Profile Type · Category · City) */}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-xs font-medium text-slate-600">
                      <span
                        className={`font-bold uppercase tracking-wider text-[11px] ${
                          isCreator ? 'text-purple-700' : 'text-emerald-700'
                        }`}
                      >
                        {isCreator ? 'Creator' : 'Verified Store'}
                      </span>

                      {displayCategory && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-slate-700 font-semibold">{displayCategory}</span>
                        </>
                      )}

                      {business.city && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{business.city}</span>
                          </span>
                        </>
                      )}
                    </div>

                    {/* Row C: Tagline / Bio Description */}
                    {displayTagline && (
                      <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed max-w-2xl break-words line-clamp-3">
                        {displayTagline}
                      </p>
                    )}

                    {/* Row D: Social Media & Direct Contact Bar */}
                    <PublicSocialContactBar
                      business={business}
                      isDark={false}
                      primaryColor={primaryThemeColor}
                      align="start"
                      compact
                      className="mt-2 justify-center sm:justify-start"
                    />
                  </div>
                );
              })()}
            </div>

            {/* Action Buttons Column */}
            <div className="flex items-center justify-center sm:justify-end gap-2.5 shrink-0 w-full md:w-auto pt-2 sm:pt-0">
              {getWhatsAppCleanNumber(business.whatsapp || business.phone || '') && (
                <a
                  href={`https://wa.me/${getWhatsAppCleanNumber(business.whatsapp || business.phone || '')}?text=${encodeURIComponent(`Hi ${business.name}, I'm interested in your offerings.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 md:flex-none min-h-[44px] px-5 py-2.5 text-white font-bold text-xs sm:text-sm ${designStudio?.buttonStyle ? designBtnRadiusClass : 'rounded-xl'} shadow-md transition flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 active:scale-95`}
                  style={{ backgroundColor: primaryThemeColor }}
                >
                  <BrandSocialIcon platform="whatsapp" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" colored={false} />
                  <span>WhatsApp Now</span>
                </a>
              )}
              {business.phone && (
                <a
                  href={`tel:${business.phone}`}
                  className={`min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-bold text-xs sm:text-sm ${designStudio?.buttonStyle ? designBtnRadiusClass : 'rounded-xl'} shadow-md shadow-slate-900/10 transition flex items-center justify-center gap-2 cursor-pointer shrink-0`}
                  title="Call Store"
                >
                  <Phone className="w-4 h-4" />
                  <span className="hidden sm:inline">Call</span>
                </a>
              )}
            </div>

          </div>
        </div>
      </header>

      <main className={`max-w-6xl mx-auto px-4 sm:px-6 pt-6 ${mainSpacingClass}`}>
        {(() => {
          const singleFocusInfo =
            business.pageMode === 'single_focus' ? detectSingleFocusModule(business) : null;
          const isSingleFocusClutterFree = Boolean(singleFocusInfo);
          const orderedSectionKeys: UnifiedSectionKey[] = resolveSectionOrder(business);

          const isDigitalCatalogItem = (item: CatalogItem) =>
            item.productType === 'digital_file' ||
            item.type === 'course' ||
            (item.productType !== 'physical' &&
              Boolean(item.digitalFileUrl && item.digitalFileUrl.trim().length > 0));

          const standardCatalogItems = filteredItems.filter((item) => !isDigitalCatalogItem(item));
          const digitalCatalogItems = filteredItems.filter((item) => isDigitalCatalogItem(item));
          const seasonalCategories = categories.filter(
            (c) => c.isPinned || Boolean(c.seasonTag) || Boolean(c.image)
          );

          const renderCatalogCard = (item: CatalogItem) => {
            const actionResult = resolveItemAction(item);
            const isBookable = actionResult.isBooking;
            const isDigital = actionResult.isDigital;
            const isCartable = actionResult.isCartable && business.modules?.cart_ordering !== false;
            const checkoutMode = business.checkoutMode || 'cart';

            const { mode: pricingMode, options: variantOptions } = resolveCatalogVariantOptions(item);
            const hasVariants = variantOptions.length > 0;
            const chosenVariant =
              selectedVariantsByCard[item.id] ||
              (pricingMode === 'weights' && variantOptions.length > 0 ? variantOptions[0] : undefined);

            const pricing = resolveProductPricing(item, chosenVariant);
            const displayPrice = pricing.sellingPrice;
            const hasDiscount = pricing.hasDiscount;
            const originalPrice = pricing.originalPrice;

            const activeQty = chosenVariant
              ? getItemQuantity(item.id, chosenVariant.id)
              : getItemQuantity(item.id);
            const waCleanPhone = getWhatsAppCleanNumber(business.whatsapp || business.phone || '');

            const ensureSizeChosenIfRequired = (): boolean => {
              if (pricingMode === 'sizes' && variantOptions.length > 0 && !chosenVariant) {
                setSizeErrorItemId(item.id);
                return false;
              }
              setSizeErrorItemId((prev) => (prev === item.id ? null : prev));
              return true;
            };

            const triggerDirectBuyWhatsApp = () => {
              if (!ensureSizeChosenIfRequired()) return;
              const optionSuffix = chosenVariant ? ` [${chosenVariant.name}]` : '';
              const msg = encodeURIComponent(
                `Hi ${business.name}, I would like to buy:\n• ${item.name}${optionSuffix} — ${business.currencySymbol}${displayPrice}\nPlease share payment & delivery details.\n\n— Powered by PageBee.in • ${getCanonicalPageBeeUrl(business)}`
              );
              if (waCleanPhone) {
                window.open(`https://wa.me/${waCleanPhone}?text=${msg}`, '_blank', 'noopener,noreferrer');
              } else {
                setSelectedItemForDetail(item);
              }
            };

            const triggerWalkinHoldModal = () => {
              if (!ensureSizeChosenIfRequired()) return;
              setHoldSuccessOrderNum(null);
              setHoldError(null);
              setWalkinHoldModalState({
                item,
                variant: chosenVariant,
                quantity: 1,
              });
            };

            return (
              <div
                key={item.id}
                style={catalogCardSurfaceStyle}
                className={`group ${catalogCardRadiusClass} ${catalogCardShadowClass} ${catalogCarouselItemClass} bg-white border border-slate-200/60 hover:border-emerald-500/30 hover:shadow-2xl hover:shadow-emerald-900/5 transition-all duration-500 flex ${
                  isListLayout ? 'flex-row items-stretch' : 'flex-col justify-between'
                } overflow-hidden relative`}
              >
                <div
                  onClick={() => setSelectedItemForDetail(item)}
                  className={`relative bg-slate-50 overflow-hidden cursor-pointer ${
                    isListLayout ? 'w-28 sm:w-44 shrink-0 aspect-square sm:aspect-auto' : 'aspect-square sm:aspect-square'
                  }`}
                >
                  {item.images?.[0] ? (
                    <SafeImage
                      src={item.images[0]}
                      alt={item.name}
                      fallbackType="product"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-200">
                      <ShoppingBag className="w-16 h-16 stroke-[1.5]" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start z-10">
                    {isDigital && (
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-600/90 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-widest shadow-lg">
                        Digital
                      </span>
                    )}
                    {hasDiscount && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                        {pricing.discountPercent}% OFF
                      </span>
                    )}
                    {item.isOffer && !hasDiscount && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-600/90 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-widest shadow-lg">
                        {item.offerText || 'Offer'}
                      </span>
                    )}
                    {typeof item.isVeg === 'boolean' && (
                      <span
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${
                          item.isVeg ? 'border-emerald-600 bg-white' : 'border-rose-600 bg-white'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                      </span>
                    )}
                  </div>

                  {item.isFeatured && (
                    <div className="absolute top-3 right-3 z-10">
                      <div className="w-8 h-8 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-lg">
                        <Star className="w-4 h-4 fill-current" />
                      </div>
                    </div>
                  )}

                  {item.inStock === false && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-20">
                      <span className="px-4 py-2 bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl">
                        Out of Stock
                      </span>
                    </div>
                  )}

                  {checkoutMode === 'cart' && isCartable && item.inStock !== false && !hasVariants && (
                    <div className="absolute bottom-3 right-3 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 hidden md:block">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addItem(item, 1);
                        }}
                        className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-xl transition active:scale-95 cursor-pointer"
                        title="Add to Cart"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div
                    onClick={() => setSelectedItemForDetail(item)}
                    className="cursor-pointer space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        style={catalogHeadingStyle}
                        className="text-sm sm:text-base font-black text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-2 leading-tight font-heading"
                      >
                        {item.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-600 font-semibold uppercase tracking-wider flex-wrap">
                      {item.type === 'service' && item.durationMinutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {item.durationMinutes}m
                        </span>
                      )}
                      {(item.type === 'room' || item.type === 'room_stay') && item.roomCapacity && (
                        <span className="flex items-center gap-1">
                          <BedDouble className="w-3.5 h-3.5" />
                          {item.roomCapacity}p
                        </span>
                      )}
                      {(item.type === 'vehicle' || item.type === 'rental_vehicle') && item.seatingCapacity && (
                        <span className="flex items-center gap-1">
                          <Car className="w-3.5 h-3.5" />
                          {item.seatingCapacity}s
                        </span>
                      )}
                    </div>

                    {item.shortDescription && (
                      <p
                        style={catalogMutedStyle}
                        className="text-xs text-slate-500 font-medium line-clamp-2 leading-relaxed"
                      >
                        {item.shortDescription}
                      </p>
                    )}
                  </div>

                  {isCartable && hasVariants && item.inStock !== false && (
                    <div
                      className="space-y-1.5 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {pricingMode === 'sizes' ? 'Pick Size' : pricingMode === 'weights' ? 'Select Pack' : 'Options'}
                        </span>
                        {sizeErrorItemId === item.id && (
                          <span className="text-[10px] font-bold text-rose-600 animate-pulse">
                            Select a size first
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {variantOptions.map((opt) => {
                          const isPicked = chosenVariant?.id === opt.id || chosenVariant?.name === opt.name;
                          return (
                            <button
                              key={opt.id || opt.name}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedVariantsByCard((prev) => ({
                                  ...prev,
                                  [item.id]: opt,
                                }));
                                if (sizeErrorItemId === item.id) {
                                  setSizeErrorItemId(null);
                                }
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                isPicked
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                                  : sizeErrorItemId === item.id
                                  ? 'bg-rose-50 text-rose-700 border-rose-300 hover:border-rose-400'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              <span>{opt.name}</span>
                              {pricingMode === 'weights' && typeof opt.price === 'number' && (
                                <span className={`ml-1 text-[10px] ${isPicked ? 'text-emerald-300' : 'text-slate-400'}`}>
                                  {displayPriceValue(opt.price)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-50 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div
                        style={catalogHeadingStyle}
                        className="text-base sm:text-xl font-black text-slate-900 font-heading leading-none"
                      >
                        {displayPriceValue(displayPrice)}
                        {item.unit && pricingMode !== 'weights' && (
                          <span className="text-[10px] font-bold text-slate-400 ml-1">
                            /{item.unit}
                          </span>
                        )}
                      </div>
                      {hasDiscount && originalPrice && (
                        <div className="text-[11px] text-slate-400 font-bold line-through">
                          {displayPriceValue(originalPrice)}
                        </div>
                      )}
                    </div>

                    {isDigital ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDigitalPurchase(item);
                        }}
                        className={`min-h-[44px] px-4 py-2.5 text-white text-xs font-bold ${designBtnRadiusClass} shadow-[var(--shadow-xs)] transition active:scale-95 cursor-pointer flex items-center gap-2 hover:opacity-90 shrink-0`}
                        style={{ backgroundColor: primaryThemeColor }}
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">{actionResult.buttonText}</span>
                      </button>
                    ) : isBookable ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedItemForBooking(item);
                        }}
                        className={`min-h-[44px] px-4 py-2.5 text-white text-xs font-bold ${designBtnRadiusClass} shadow-[var(--shadow-xs)] transition active:scale-95 cursor-pointer flex items-center gap-2 hover:opacity-90 shrink-0`}
                        style={{ backgroundColor: primaryThemeColor }}
                      >
                        <CalendarCheck className="w-4 h-4" />
                        <span className="hidden sm:inline">{actionResult.buttonText}</span>
                      </button>
                    ) : isCartable ? (
                      <div className="flex items-center shrink-0">
                        {checkoutMode === 'direct_buy' ? (
                          <button
                            type="button"
                            disabled={item.inStock === false}
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerDirectBuyWhatsApp();
                            }}
                            className={`min-h-[44px] px-3.5 py-2.5 ${designBtnRadiusClass} font-bold text-xs shadow-[var(--shadow-xs)] transition active:scale-95 cursor-pointer flex items-center gap-1.5 ${
                              item.inStock === false
                                ? 'bg-[var(--g100)] text-[var(--t3)] cursor-not-allowed shadow-none'
                                : 'text-white hover:opacity-90'
                            }`}
                            style={item.inStock !== false ? { backgroundColor: primaryThemeColor } : {}}
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>Buy Now</span>
                          </button>
                        ) : checkoutMode === 'walkin_hold' ? (
                          <button
                            type="button"
                            disabled={item.inStock === false}
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerWalkinHoldModal();
                            }}
                            className={`min-h-[44px] px-3.5 py-2.5 ${designBtnRadiusClass} font-bold text-xs shadow-[var(--shadow-xs)] transition active:scale-95 cursor-pointer flex items-center gap-1.5 ${
                              item.inStock === false
                                ? 'bg-[var(--g100)] text-[var(--t3)] cursor-not-allowed shadow-none'
                                : 'text-white hover:opacity-90'
                            }`}
                            style={item.inStock !== false ? { backgroundColor: primaryThemeColor } : {}}
                          >
                            <Store className="w-3.5 h-3.5" />
                            <span>Hold / Ask</span>
                          </button>
                        ) : activeQty > 0 ? (
                          <div className={`flex items-center bg-[var(--g100)] ${designBtnRadiusClass} p-1 gap-1.5 border border-[var(--border)]`}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                addItem(item, -1, chosenVariant);
                              }}
                              className="w-8 h-8 flex items-center justify-center text-[var(--t1)] hover:bg-[var(--card)] rounded-[var(--r8)] transition cursor-pointer font-bold text-sm"
                              title="Decrease quantity"
                            >
                              -
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-[var(--t1)]">
                              {activeQty}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!ensureSizeChosenIfRequired()) return;
                                addItem(item, 1, chosenVariant);
                              }}
                              className="w-8 h-8 flex items-center justify-center text-[var(--t1)] hover:bg-[var(--card)] rounded-[var(--r8)] transition cursor-pointer font-bold text-sm"
                              title="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={item.inStock === false}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!ensureSizeChosenIfRequired()) return;
                              addItem(item, 1, chosenVariant);
                            }}
                            className={`min-h-[44px] px-4 py-2.5 ${designBtnRadiusClass} font-bold text-xs shadow-[var(--shadow-xs)] transition active:scale-95 cursor-pointer flex items-center gap-2 ${
                              item.inStock === false
                                ? 'bg-[var(--g100)] text-[var(--t3)] cursor-not-allowed shadow-none'
                                : 'text-white hover:opacity-90'
                            }`}
                            style={item.inStock !== false ? { backgroundColor: primaryThemeColor } : {}}
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add to Cart</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const msg = encodeURIComponent(`Hi ${business.name}, I'm interested in "${item.name}" (${business.currencySymbol}${displayPrice}). Please share more details.`);
                          window.open(`https://wa.me/${waCleanPhone}?text=${msg}`, '_blank', 'noopener,noreferrer');
                        }}
                        className={`min-h-[44px] px-4 py-2.5 text-white ${designBtnRadiusClass} font-bold text-xs shadow-[var(--shadow-xs)] transition active:scale-95 cursor-pointer flex items-center gap-1.5 hover:opacity-90 shrink-0`}
                        style={{ backgroundColor: primaryThemeColor }}
                        title="Inquire on WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Enquire</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          };

          const renderUnifiedSection = (sectionKey: UnifiedSectionKey) => {
            switch (sectionKey) {
              case 'collections': {
                if (!secCollections || !(secCatalog || secDigital) || categories.length === 0) return null;
                return (
                  <div key="collections" className="space-y-4">
                    {/* Categories & Pinned Reel Collections Navigation Bar */}
                    <div className="bg-white/90 border border-slate-200/80 rounded-3xl px-4 sm:px-5 py-4 shadow-xs space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <LayoutGrid className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Collections &amp; Categories</span>
                        </span>
                        {selectedCategory !== 'all' && (
                          <button
                            type="button"
                            onClick={() => setSelectedCategory('all')}
                            className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            Reset Filter
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar touch-pan-x">
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('all')}
                          className={`min-h-[40px] px-5 py-2.5 rounded-2xl text-xs font-black shrink-0 transition-all cursor-pointer border-2 ${
                            selectedCategory === 'all'
                              ? 'text-white shadow-lg'
                              : 'bg-slate-50 border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-200'
                          }`}
                          style={selectedCategory === 'all' ? { backgroundColor: primaryThemeColor, borderColor: primaryThemeColor } : {}}
                        >
                          All Items
                        </button>

                        {categories.map((cat) => {
                          const count = catalogItems.filter((i) => i.categoryId === cat.id).length;
                          const isSelected = selectedCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setSelectedCategory(cat.id)}
                              className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs font-black shrink-0 transition-all flex items-center gap-2 cursor-pointer border-2 ${
                                isSelected
                                  ? 'text-white shadow-lg'
                                  : cat.isPinned
                                  ? 'bg-amber-50/70 border-amber-200/80 text-slate-800 hover:border-amber-300'
                                  : 'bg-slate-50 border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-200'
                              }`}
                              style={isSelected ? { backgroundColor: primaryThemeColor, borderColor: primaryThemeColor } : {}}
                            >
                              {cat.isPinned && (
                                <Pin className={`w-3 h-3 shrink-0 ${isSelected ? 'text-white' : 'text-amber-600'}`} />
                              )}
                              <span>{cat.name}</span>
                              {cat.seasonTag && (
                                <span
                                  className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                                    isSelected ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {cat.seasonTag}
                                </span>
                              )}
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-lg font-bold ${
                                  isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Seasonal / Featured Collection Cards (when viewing All Items) */}
                      {selectedCategory === 'all' && seasonalCategories.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                          {seasonalCategories.slice(0, 3).map((cat) => {
                            const count = catalogItems.filter((i) => i.categoryId === cat.id).length;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setSelectedCategory(cat.id)}
                                className="group flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-emerald-300 transition text-left cursor-pointer"
                              >
                                <div className="w-14 h-14 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                                  {cat.image ? (
                                    <SafeImage src={cat.image} alt={cat.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                                  ) : (
                                    <Sparkles className="w-5 h-5 text-emerald-700" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    {cat.seasonTag && (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase tracking-wider">
                                        {cat.seasonTag}
                                      </span>
                                    )}
                                    <span className="text-[10px] font-bold text-slate-400">
                                      {count} {count === 1 ? 'item' : 'items'}
                                    </span>
                                  </div>
                                  <div className="text-xs sm:text-sm font-black text-slate-900 truncate">
                                    {cat.name}
                                  </div>
                                  {cat.description && (
                                    <p className="text-[11px] text-slate-500 line-clamp-1">
                                      {cat.description}
                                    </p>
                                  )}
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Active Collection Album Header (shown when filtering a specific category/collection) */}
                    {selectedCategory !== 'all' && (() => {
                      const activeCollection = categories.find((c) => c.id === selectedCategory);
                      if (!activeCollection) return null;
                      const collectionSlug = activeCollection.slug || generateSlug(activeCollection.name);
                      const collectionShareUrl = getCanonicalPageBeeUrl(business, `/collection/${collectionSlug}`);

                      return (
                        <section className="rounded-3xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
                          {activeCollection.image && (
                            <div className="h-32 sm:h-44 w-full bg-slate-100 overflow-hidden">
                              <SafeImage
                                src={activeCollection.image}
                                alt={activeCollection.name}
                                fallbackType="banner"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {activeCollection.isPinned && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                    <Pin className="w-3 h-3" />
                                    <span>Pinned Drop</span>
                                  </span>
                                )}
                                {activeCollection.seasonTag && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                                    <Sparkles className="w-3 h-3" />
                                    <span>{activeCollection.seasonTag}</span>
                                  </span>
                                )}
                                <span className="text-[11px] font-bold text-slate-400">
                                  {filteredItems.length} {filteredItems.length === 1 ? 'Item' : 'Items'}
                                </span>
                              </div>
                              <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading truncate">
                                {activeCollection.name}
                              </h2>
                              {activeCollection.description && (
                                <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                                  {activeCollection.description}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(collectionShareUrl).catch(() => {});
                                  setCopiedAlbumSlug(true);
                                  setTimeout(() => setCopiedAlbumSlug(false), 2000);
                                }}
                                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                              >
                                {copiedAlbumSlug ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Album Link Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Share Album</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedCategory('all')}
                                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                              >
                                All Items
                              </button>
                            </div>
                          </div>
                        </section>
                      );
                    })()}
                  </div>
                );
              }

              case 'catalog': {
                const showSearchControls =
                  (secCatalog || secDigital || secConsultations) && catalogItems.length > 0;
                const shouldShowEmpty =
                  filteredItems.length === 0 &&
                  (secCatalog || searchQuery.trim().length > 0 || selectedCategory !== 'all');
                if (!secCatalog && standardCatalogItems.length === 0 && !shouldShowEmpty) return null;

                return (
                  <div key="catalog" className="space-y-5">
                    {showSearchControls && (
                      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
                        <div className="relative flex-1 group">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={`Search in ${business.name}...`}
                            className="w-full min-h-[48px] pl-11 pr-4 py-3 bg-white text-sm border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 focus:outline-hidden shadow-sm transition-all"
                          />
                        </div>

                        <div className="flex items-center gap-3 overflow-x-auto pb-1 lg:pb-0 no-scrollbar">
                          {(business.type === 'restaurant' || business.type === 'bakery' || business.type === 'grocery') && (
                            <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-slate-200 shrink-0 shadow-sm">
                              <button
                                type="button"
                                onClick={() => setFoodFilter('all')}
                                className={`min-h-[36px] px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                  foodFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                All
                              </button>
                              <button
                                type="button"
                                onClick={() => setFoodFilter('veg')}
                                className={`min-h-[36px] px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                  foodFilter === 'veg' ? 'bg-emerald-600 text-white' : 'text-emerald-600 hover:bg-emerald-50'
                                }`}
                              >
                                <span className="w-2 h-2 rounded-full bg-current" />
                                <span>Veg</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setFoodFilter('non_veg')}
                                className={`min-h-[36px] px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                  foodFilter === 'non_veg' ? 'bg-rose-600 text-white' : 'text-rose-600 hover:bg-rose-50'
                                }`}
                              >
                                <span className="w-2 h-2 rounded-full bg-current" />
                                <span>Non-Veg</span>
                              </button>
                            </div>
                          )}

                          <div className="relative shrink-0 group">
                            <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                            <select
                              value={sortBy}
                              onChange={(e: any) => setSortBy(e.target.value)}
                              className="min-h-[44px] pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 focus:outline-hidden font-bold text-slate-700 shadow-sm appearance-none cursor-pointer"
                            >
                              <option value="default">Featured</option>
                              <option value="price_asc">Price: Low to High</option>
                              <option value="price_desc">Price: High to Low</option>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                          </div>
                        </div>
                      </div>
                    )}

                    {isLoading && filteredItems.length === 0 ? (
                      <div className="py-16 flex items-center justify-center">
                        <div className="w-8 h-8 rounded-full border-2 border-[#DCE8DF] border-t-[#14532D] animate-spin" />
                      </div>
                    ) : filteredItems.length === 0 ? (
                      isCreator && !isDigitalProductsEnabled ? (
                        <div className="py-12 px-6 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-4 shadow-xs max-w-md mx-auto my-6">
                          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto border border-purple-100 shadow-xs">
                            <Sparkles className="w-6 h-6" />
                          </div>
                          <div className="space-y-1.5">
                            <h3 className="text-base font-black text-slate-900 font-heading">
                              Digital Store Offline
                            </h3>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed">
                              {business.name} is currently not offering digital products or downloads.
                            </p>
                          </div>
                          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                            {(business.modules?.universal_links || business.modules?.bio_links || business.modules?.biolink) && (
                              <a
                                href={getCanonicalPageBeeUrl(business)}
                                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer shadow-md inline-flex items-center justify-center gap-2"
                              >
                                <LinkIcon className="w-3.5 h-3.5" />
                                <span>Visit Page ({business.username || business.slug})</span>
                              </a>
                            )}
                            {isPortfolioEnabled && (
                              <a
                                href={`/portfolio/${business.slug || business.id}`}
                                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer shadow-md inline-flex items-center justify-center gap-2"
                              >
                                <Briefcase className="w-3.5 h-3.5" />
                                <span>View Portfolio</span>
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="py-12 px-6 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3 shadow-xs max-w-md mx-auto my-6">
                          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100/60 shadow-xs">
                            <ShoppingBag className="w-6 h-6" />
                          </div>
                          <div className="space-y-1">
                            <h3 className="text-base font-black text-slate-900 font-heading">
                              No products found
                            </h3>
                            <p className="text-xs text-slate-500 font-medium">
                              {searchQuery ? `No results matching "${searchQuery}".` : 'No items match your selected category or filter.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCategory('all');
                              setSearchQuery('');
                              setFoodFilter('all');
                            }}
                            className="min-h-[44px] px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition active:scale-95 cursor-pointer shadow-md inline-flex items-center gap-2"
                          >
                            <span>Reset all filters</span>
                          </button>
                        </div>
                      )
                    ) : standardCatalogItems.length > 0 ? (
                      <div className={catalogLayoutClass}>
                        {standardCatalogItems.map(renderCatalogCard)}
                      </div>
                    ) : null}
                  </div>
                );
              }

              case 'digital_products': {
                if (!secDigital || !isDigitalProductsEnabled || digitalCatalogItems.length === 0) return null;
                return (
                  <section key="digital_products" id="digital-products-section" className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <FileText className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 font-heading">
                            Digital PDFs &amp; Instant Downloads
                          </h3>
                          <p className="text-xs text-slate-500">
                            Guides, templates &amp; resources delivered right after checkout
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                        {digitalCatalogItems.length} {digitalCatalogItems.length === 1 ? 'File' : 'Files'}
                      </span>
                    </div>
                    <div className={catalogLayoutClass}>
                      {digitalCatalogItems.map(renderCatalogCard)}
                    </div>
                  </section>
                );
              }

              case 'offers': {
                if (!secOffers || business.modules?.offers === false || offers.length === 0) return null;
                return (
                  <div key="offers" id="offers-section">
                    <OffersPassGrid business={business} offers={offers} />
                  </div>
                );
              }

              case 'bio_links': {
                if (!secBioLinks || bioLinks.length === 0) return null;
                return (
                  <section key="bio_links" id="biolinks-section" className="rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] p-6 sm:p-8 shadow-[var(--shadow-xs)] space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-[var(--r12)] bg-[var(--g100)] text-[var(--g700)] flex items-center justify-center">
                          <LinkIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-base sm:text-lg font-black text-[var(--t1)] font-heading">
                            Quick Links &amp; Resources
                          </h3>
                          <p className="text-xs text-[var(--t2)]">
                            Direct destinations curated by {business.name}
                          </p>
                        </div>
                      </div>
                      <a
                        href={getCanonicalPageBeeUrl(business)}
                        className="text-xs font-bold text-[var(--g700)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>All Links</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {bioLinks.map((link) => {
                        const rawUrl = String(link.url || '').trim();
                        const href =
                          rawUrl.startsWith('/') ||
                          /^https?:\/\//i.test(rawUrl) ||
                          rawUrl.startsWith('mailto:') ||
                          rawUrl.startsWith('tel:')
                            ? rawUrl
                            : `https://${rawUrl}`;
                        return (
                          <a
                            key={link.id}
                            href={href}
                            target={rawUrl.startsWith('/') ? undefined : '_blank'}
                            rel={rawUrl.startsWith('/') ? undefined : 'noopener noreferrer'}
                            className="p-3.5 rounded-[var(--r16)] bg-[var(--bg)] hover:bg-[var(--g50)] border border-[var(--border)] hover:border-[var(--g500)]/50 transition flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-[var(--t1)] truncate">{link.title}</div>
                              {link.subtitle && (
                                <div className="text-[11px] text-[var(--t2)] truncate">{link.subtitle}</div>
                              )}
                            </div>
                            <ChevronRight className="w-4 h-4 text-[var(--t3)] shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  </section>
                );
              }

              case 'affiliate': {
                if (!secAffiliate || affiliateProducts.length === 0) return null;
                return (
                  <div key="affiliate" id="affiliate-section">
                    <AffiliateProductsShowcase items={affiliateProducts} business={business} />
                  </div>
                );
              }

              case 'vip_club': {
                if (!secVipClub || business.modules?.vip_club !== true) return null;
                return (
                  <div key="vip_club" id="vip-club-section">
                    <VipOfferClubCard business={business} variant="storefront" />
                  </div>
                );
              }

              case 'reviews': {
                if (!secReviews || business.modules?.reviews === false) return null;
                return (
                  <section key="reviews" id="reviews-section" className="rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] p-6 sm:p-8 shadow-[var(--shadow-xs)] space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-[var(--r12)] bg-amber-50 text-amber-500 flex items-center justify-center shadow-xs">
                            <Star className="w-5 h-5 fill-current" />
                          </div>
                          <h3 className="text-lg sm:text-xl font-bold text-[var(--t1)] font-heading">
                            Customer Stories &amp; Trust
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--t2)] font-medium">
                          Verified experiences from real customers of {business.name}.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {averageRating && reviews.length > 0 ? (
                          <div className="px-3.5 py-1.5 bg-amber-500/10 rounded-[var(--r12)] border border-amber-500/20 flex items-center gap-2">
                            <span className="text-base font-bold text-amber-700 leading-none">{averageRating}</span>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star key={i} className={`w-3 h-3 ${i < Math.round(Number(averageRating)) ? 'fill-amber-400 text-amber-400' : 'fill-[var(--g200)] text-[var(--g200)]'}`} />
                              ))}
                            </div>
                            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider ml-1">
                              ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                            </span>
                          </div>
                        ) : (
                          <div className="px-3 py-1.5 bg-slate-100 rounded-[var(--r12)] border border-slate-200 text-xs font-semibold text-slate-500">
                            No ratings yet
                          </div>
                        )}

                        {(() => {
                          const rawGoogleUrl = String(
                            business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || ''
                          ).trim();
                          if (!/^https?:\/\//i.test(rawGoogleUrl)) return null;
                          return (
                            <a
                              href={rawGoogleUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[44px] px-4 py-2.5 rounded-[var(--r12)] bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-[var(--shadow-xs)]"
                            >
                              <span>Review Us on Google</span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                            </a>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={() => setIsReviewModalOpen(true)}
                          className="min-h-[44px] px-5 py-2.5 rounded-[var(--r12)] ds-btn-primary text-xs font-bold transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer shadow-[var(--shadow-xs)]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Write / Record Review</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-[var(--r16)] bg-[var(--bg)] border border-[var(--border)] shadow-[var(--shadow-xs)] text-xs">
                      <div className="flex items-center gap-2 text-[var(--t1)]">
                        <ShieldCheck className="w-4 h-4 text-[var(--g600)] shrink-0" />
                        <span className="font-semibold">Official Verified Partner</span>
                      </div>
                      <div className="flex items-center gap-2 text-[var(--t1)]">
                        <CheckCircle2 className="w-4 h-4 text-[var(--g600)] shrink-0" />
                        <span className="font-semibold">Direct WhatsApp Orders</span>
                      </div>
                      <div className="flex items-center gap-2 text-[var(--t1)]">
                        <Clock className="w-4 h-4 text-[var(--g600)] shrink-0" />
                        <span className="font-semibold">Live Merchant Confirmation</span>
                      </div>
                    </div>

                    {reviews.length === 0 ? (
                      <div className="py-8 px-4 text-center bg-[var(--bg)] rounded-[var(--r16)] border border-[var(--border)] space-y-2">
                        <p className="text-xs font-bold text-[var(--t1)]">No customer reviews yet</p>
                        <p className="text-[11px] text-[var(--t2)] max-w-sm mx-auto">
                          Be the first to share your experience with {business.name}!
                        </p>
                      </div>
                    ) : (() => {
                      const revTpl = resolveReviewTemplate(business.reviewSettings?.template);
                      const revLayout = business.reviewSettings?.layout || 'grid';
                      const containerCls =
                        revLayout === 'carousel'
                          ? 'flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory'
                          : revLayout === 'masonry'
                          ? 'columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4'
                          : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5';

                      return (
                        <div className="space-y-4">
                          {revLayout === 'badge' && (
                            <div
                              className="p-3.5 rounded-2xl border flex items-center justify-between gap-2 flex-wrap text-white"
                              style={{
                                backgroundColor: revTpl.accentColor,
                                borderColor: revTpl.accentColor,
                              }}
                            >
                              <span className="text-xs font-black">
                                ★ {averageRating || '5.0'} Verified Trust Score • {reviews.length} Review{reviews.length === 1 ? '' : 's'}
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider opacity-90">
                                {revTpl.name}
                              </span>
                            </div>
                          )}
                          <div className={containerCls}>
                            {reviews.map((rev) => (
                              <div
                                key={rev.id}
                                style={{
                                  backgroundColor: revTpl.cardBg,
                                  borderColor: rev.isFeatured ? revTpl.featuredBorder : revTpl.cardBorder,
                                  color: revTpl.cardText,
                                }}
                                className={`p-5 border space-y-3 shadow-[var(--shadow-xs)] transition ${revTpl.cardRadiusClass} ${
                                  revLayout === 'carousel' ? 'min-w-[270px] max-w-[310px] shrink-0 snap-start' : ''
                                } ${revLayout === 'masonry' ? 'break-inside-avoid' : ''}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs uppercase shrink-0"
                                      style={{ backgroundColor: revTpl.avatarBg, color: revTpl.avatarText }}
                                    >
                                      {rev.customerName.charAt(0)}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h4 className="text-xs font-bold uppercase tracking-wide truncate" style={{ color: revTpl.cardText }}>
                                          {rev.customerName}
                                        </h4>
                                        {rev.isFeatured && (
                                          <span
                                            className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider"
                                            style={{ backgroundColor: revTpl.pillBg, color: revTpl.pillText }}
                                          >
                                            Featured
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[10px] font-medium block truncate" style={{ color: revTpl.cardMuted }}>
                                        {rev.cityOrTag ? `${rev.cityOrTag} • ` : ''}
                                        {new Date(rev.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                      </span>
                                    </div>
                                  </div>

                                  {revTpl.trustpilotBlocks ? (
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      {Array.from({ length: 5 }).map((_, i) => (
                                        <span
                                          key={i}
                                          className="w-3.5 h-3.5 rounded-[2px] text-[8px] text-white flex items-center justify-center font-bold"
                                          style={{ backgroundColor: i < rev.rating ? revTpl.starColor : '#CBD5E1' }}
                                        >
                                          ★
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      {Array.from({ length: 5 }).map((_, i) => (
                                        <Star
                                          key={i}
                                          className="w-3 h-3"
                                          style={{
                                            color: i < rev.rating ? revTpl.starColor : '#CBD5E1',
                                            fill: i < rev.rating ? revTpl.starColor : '#CBD5E1',
                                          }}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {rev.mediaType === 'audio' && rev.mediaUrl && (
                                  <div
                                    className="p-2.5 rounded-xl border space-y-1"
                                    style={{
                                      backgroundColor: revTpl.isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC',
                                      borderColor: revTpl.cardBorder,
                                    }}
                                  >
                                    <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: revTpl.pillText }}>
                                      Voice Review{rev.mediaDuration ? ` (${rev.mediaDuration}s)` : ''}
                                    </span>
                                    <audio controls preload="metadata" src={rev.mediaUrl} className="w-full h-9" />
                                  </div>
                                )}

                                {rev.mediaType === 'video' && rev.mediaUrl && (
                                  <div className="rounded-xl overflow-hidden bg-slate-950 border" style={{ borderColor: revTpl.cardBorder }}>
                                    <video
                                      controls
                                      playsInline
                                      preload="metadata"
                                      src={rev.mediaUrl}
                                      className="w-full max-h-56 object-cover"
                                    />
                                  </div>
                                )}

                                {rev.comment && (
                                  <p
                                    className={`leading-relaxed ${revTpl.serifQuote ? 'font-serif italic text-sm' : 'text-xs font-medium italic'}`}
                                    style={{ color: revTpl.cardText }}
                                  >
                                    &ldquo;{rev.comment}&rdquo;
                                  </p>
                                )}

                                {rev.reply && (
                                  <div
                                    className="p-3 rounded-xl border text-[11px] space-y-1"
                                    style={{
                                      backgroundColor: revTpl.replyBg,
                                      borderColor: revTpl.replyBorder,
                                    }}
                                  >
                                    <div className="font-bold text-[9px] uppercase tracking-wider" style={{ color: revTpl.isDark ? revTpl.pillText : revTpl.accentColor }}>
                                      Merchant Reply
                                    </div>
                                    <p className="font-medium" style={{ color: revTpl.cardMuted }}>{rev.reply}</p>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </section>
                );
              }

              default:
                return null;
            }
          };

          return (
            <>
              {/* Optional Lightweight Standalone Module Link Pills (strictly opt-in via owner toggle, hidden in Single-Focus mode) */}
              {!isSingleFocusClutterFree && business.modules?.storefront_growth_pills === true && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {secOffers && business.modules?.offers !== false && (
                    <a
                      href={getGrowthModuleUrl(business, '/offers')}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold transition"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Offers &amp; Passes</span>
                    </a>
                  )}
                  {business.modules?.stamp_card === true && (
                    <a
                      href={getGrowthModuleUrl(business, '/stamp')}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold transition"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Loyalty Stamps</span>
                    </a>
                  )}
                  {business.modules?.counter_hub === true && (
                    <a
                      href={getGrowthModuleUrl(business, '/hub')}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold transition"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Counter Hub</span>
                    </a>
                  )}
                  {secReelFinder && business.modules?.reel_finder === true && (
                    <a
                      href={getGrowthModuleUrl(business, '/reels')}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Reel Codes</span>
                    </a>
                  )}
                  {secVipClub && business.modules?.vip_club === true && (
                    <a
                      href={getGrowthModuleUrl(business, '/vip')}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>VIP Club</span>
                    </a>
                  )}
                </div>
              )}

              {/* Unified Smart Page ordered sections */}
              {orderedSectionKeys.map((sectionKey) => renderUnifiedSection(sectionKey))}

              {/* Work Portfolio Showcase Preview (gated by showPortfolio & portfolio module) */}
              {!isSingleFocusClutterFree && secPortfolio && isPortfolioEnabled && portfolioItems.length > 0 && (
                <section id="portfolio-section" className="rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] p-6 sm:p-8 shadow-[var(--shadow-xs)] space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-[var(--r12)] bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-[var(--t1)] font-heading">
                          Selected Work &amp; Portfolio
                        </h3>
                        <p className="text-xs text-[var(--t2)]">
                          Explore featured projects and case studies
                        </p>
                      </div>
                    </div>
                    <a
                      href={`/portfolio/${business.slug}`}
                      className="min-h-[40px] px-3.5 py-2 rounded-[var(--r12)] bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-xs font-bold text-[var(--t1)] inline-flex items-center gap-1.5"
                    >
                      <span>Open Full Portfolio</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {portfolioItems.slice(0, 3).map((proj: any) => (
                      <a
                        key={proj.id}
                        href={proj.externalUrl || `/portfolio/${business.slug}`}
                        target={proj.externalUrl ? '_blank' : undefined}
                        rel={proj.externalUrl ? 'noopener noreferrer' : undefined}
                        className="rounded-[var(--r16)] bg-[var(--bg)] border border-[var(--border)] overflow-hidden hover:border-[var(--g500)]/50 transition flex flex-col"
                      >
                        {proj.coverImage && (
                          <div className="h-36 bg-slate-100 overflow-hidden">
                            <SafeImage src={proj.coverImage} alt={proj.title} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="p-3.5 space-y-1">
                          {proj.category && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--g700)]">{proj.category}</span>
                          )}
                          <h4 className="text-xs sm:text-sm font-black text-[var(--t1)] line-clamp-1">{proj.title}</h4>
                          {proj.description && (
                            <p className="text-[11px] text-[var(--t2)] line-clamp-2">{proj.description}</p>
                          )}
                        </div>
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* 1:1 Consultations Booking Banner */}
              {!isSingleFocusClutterFree && secConsultations && isConsultationsEnabled && (
                <section className="rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] p-5 sm:p-6 shadow-[var(--shadow-xs)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[var(--r12)] bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <CalendarCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-[var(--t1)] font-heading">
                        Book a 1:1 Session or Appointment
                      </h3>
                      <p className="text-xs text-[var(--t2)]">
                        Pick a date and time directly with {business.name}.
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/consult/${business.slug}`}
                    className="min-h-[44px] px-5 py-2.5 rounded-[var(--r12)] text-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 transition hover:opacity-90"
                    style={{ backgroundColor: primaryThemeColor }}
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>Book Consultation</span>
                  </a>
                </section>
              )}

              {/* Live Events, Workshops & Masterclasses Showcase */}
              {!isSingleFocusClutterFree && secEvents && Boolean((business.modules?.events_tickets || business.modules?.events_ticketing) && events.length > 0) && (
                <div id="events-section">
                  <EventsShowcase events={events} business={business} />
                </div>
              )}

              {/* Store Information & Location Section (hidden in Single-Focus clutter-free mode) */}
              {!isSingleFocusClutterFree && (
                <>
                  <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-8">
                    <div className="p-6 sm:p-7 rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                            <Briefcase className="w-4 h-4" />
                          </div>
                          <h4 className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--t1)]">
                            Our Story
                          </h4>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--t2)] font-normal leading-relaxed">
                          {business.description || business.bio || `${business.name} is a verified partner committed to providing high-quality offerings and exceptional customer service.`}
                        </p>
                      </div>
                      <PublicSocialContactBar
                        business={business}
                        isDark={false}
                        primaryColor={primaryThemeColor}
                        align="start"
                        compact
                        className="pt-2 border-t border-[var(--border)]"
                      />
                    </div>

                    <div className="p-6 sm:p-7 rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <h4 className="text-xs font-bold text-[var(--t1)] uppercase tracking-[0.15em]">
                            Find Us
                          </h4>
                        </div>

                        <div className="space-y-3 text-xs">
                          <div className="flex gap-3">
                            <div className="w-7 h-7 rounded-[var(--r8)] bg-[var(--bg)] flex items-center justify-center text-[var(--t3)] shrink-0">
                              <Map className="w-3.5 h-3.5" />
                            </div>
                            <div className="space-y-0.5">
                              <p className="text-xs text-[var(--t1)] font-bold">Address</p>
                              <p className="text-[11px] text-[var(--t2)] font-medium leading-relaxed">
                                {business.address || 'Contact merchant for exact location details.'}
                                {business.city ? `, ${business.city}` : ''}
                                {business.state ? `, ${business.state}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <div className="w-7 h-7 rounded-[var(--r8)] bg-[var(--bg)] flex items-center justify-center text-[var(--t3)] shrink-0">
                              <Mail className="w-3.5 h-3.5" />
                            </div>
                            <div className="space-y-0.5">
                              <p className="text-xs text-[var(--t1)] font-bold">Contact Info</p>
                              <p className="text-[11px] text-[var(--t2)]">{business.email || 'Email not provided'}</p>
                              <p className="text-[11px] text-[var(--t1)] font-bold">{business.whatsapp || business.phone}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {business.address && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.address} ${business.city || ''} ${business.state || ''}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full min-h-[44px] py-2.5 ds-btn-secondary text-xs font-bold rounded-[var(--r12)] transition flex items-center justify-center gap-1.5"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>Get Directions</span>
                        </a>
                      )}
                    </div>

                    <div className="p-6 sm:p-7 rounded-[var(--r24)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                            <Clock className="w-4 h-4" />
                          </div>
                          <h4 className="text-xs font-bold text-[var(--t1)] uppercase tracking-[0.15em]">
                            Business Hours
                          </h4>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between py-1.5 border-b border-emerald-100/60">
                            <span className="text-xs font-semibold text-emerald-800">Schedule</span>
                            <span className="text-xs font-black text-emerald-950">
                              {business.businessHours?.isAlwaysOpen
                                ? '24/7 Available'
                                : business.businessHours?.openTime && business.businessHours?.closeTime
                                ? `${business.businessHours.openTime} — ${business.businessHours.closeTime}`
                                : '10:00 AM — 09:00 PM'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white border border-emerald-100 flex items-center gap-2.5 shadow-xs">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-black text-emerald-700 uppercase tracking-wider block">Operational Status</span>
                          <span className="text-xs font-black text-emerald-950">Accepting Orders Now</span>
                        </div>
                      </div>
                    </div>
                  </section>

                  <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-emerald-900 to-teal-900 p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 z-10">
                      <span className="bg-emerald-500/30 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Official Storefront</span>
                      <h3 className="text-xl font-bold font-heading">{business.name}</h3>
                      <p className="text-emerald-100 text-xs sm:text-sm max-w-xl">
                        Order securely, chat on WhatsApp instantly, and enjoy fast home delivery or direct pickup.
                      </p>
                    </div>
                    {getBusinessLogo(business) && (
                      <div className="w-20 h-20 rounded-xl border border-emerald-500/40 shadow-lg z-10 hidden sm:flex items-center justify-center bg-white/10 p-2 backdrop-blur-xs overflow-hidden shrink-0">
                        <SmartImage src={getBusinessLogo(business)!} alt={business.name} thumbnail fallbackType="avatar" fallbackText={business.name} className="w-full h-full object-contain object-center" />
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          );
        })()}
      </main>

      {/* Floating Bottom Cart Bar (only shown when Catalog is visible and Cart mode active) */}
      {secCatalog && totalItemsCount > 0 && isOrderable && (business.checkoutMode || 'cart') === 'cart' && (
        <aside aria-label="Cart summary" className="fixed bottom-6 left-4 right-4 max-w-lg mx-auto z-50 animate-in slide-in-from-bottom-10 duration-500">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full p-4 bg-slate-950 text-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/10 flex items-center justify-between gap-4 group active:scale-95 transition-all"
          >
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center font-black text-sm shrink-0 group-hover:rotate-12 transition-transform shadow-md"
                style={{ backgroundColor: primaryThemeColor }}
              >
                {totalItemsCount}
              </div>
              <div className="text-left">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Review Cart</span>
                <div className="text-lg font-black text-white font-heading leading-none">
                  {displayPriceValue(subtotal)}
                </div>
              </div>
            </div>

            <div
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-black uppercase tracking-widest transition-all shadow-sm"
              style={{ backgroundColor: primaryThemeColor }}
            >
              <span>Checkout</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        </aside>
      )}

      {/* Footer Section */}
      <footer className="mt-20 border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col items-center md:items-start gap-4">
               <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-emerald-600">
                    <Store className="w-4 h-4" />
                 </div>
                 <span className="text-sm font-black text-slate-900 uppercase tracking-widest">{business.name}</span>
               </div>
               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center md:text-left max-w-xs">
                 Shop digital products, services and more directly from {business.name}.
               </p>
            </div>

            <div className="flex flex-col items-center md:items-end gap-3">
              {/* Connected Social Channels */}
              <PublicSocialContactBar
                business={business}
                isDark={false}
                primaryColor={primaryThemeColor}
                align="end"
                compact
                className="justify-center md:justify-end"
              />

              <div className="text-center md:text-right space-y-1">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">© {new Date().getFullYear()} {business.name}</p>
                <p className="text-[10px] text-slate-400">
                  Powered by <a href="https://pagebee.in" target="_blank" rel="noopener noreferrer" className="font-bold text-[#14532D] hover:underline">PageBee.in</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Item Detail Modal */}
      <ItemDetailModal
        item={selectedItemForDetail}
        business={business}
        isOpen={!!selectedItemForDetail}
        initialVariant={selectedItemForDetail ? selectedVariantsByCard[selectedItemForDetail.id] : undefined}
        onClose={() => setSelectedItemForDetail(null)}
        onBookItem={(item) => {
          setSelectedItemForDetail(null);
          setSelectedItemForBooking(item);
        }}
        onBuyDigitalItem={(item) => {
          setSelectedItemForDetail(null);
          handleDigitalPurchase(item);
        }}
        onRequestWalkinHold={(itm, variant, qty) => {
          setHoldSuccessOrderNum(null);
          setHoldError(null);
          setWalkinHoldModalState({
            item: itm,
            variant,
            quantity: qty || 1,
          });
        }}
      />

      {/* Walk-in Store Hold / Ask on WhatsApp Modal (No shipping address required) */}
      {walkinHoldModalState && (() => {
        const holdPricing = resolveProductPricing(walkinHoldModalState.item, walkinHoldModalState.variant);
        const holdUnitPrice = holdPricing.sellingPrice;
        const holdQty = Math.max(1, walkinHoldModalState.quantity || 1);
        const holdTotal = holdUnitPrice * holdQty;
        const variantLabel = walkinHoldModalState.variant ? walkinHoldModalState.variant.name : '';
        const waClean = getWhatsAppCleanNumber(business.whatsapp || business.phone || '');

        const handleConfirmWalkinHold = async (e: React.FormEvent) => {
          e.preventDefault();
          if (!holdCustomerName.trim() || !holdCustomerPhone.trim()) {
            setHoldError('Please enter your name and mobile number to reserve this item.');
            return;
          }
          try {
            setIsSubmittingHold(true);
            setHoldError(null);
            const created = await createOrder(business.id, {
              customerName: holdCustomerName.trim(),
              customerPhone: holdCustomerPhone.trim(),
              orderType: 'pickup',
              items: [
                {
                  itemId: walkinHoldModalState.item.id,
                  name: walkinHoldModalState.item.name,
                  quantity: holdQty,
                  price: holdUnitPrice,
                  variantId: walkinHoldModalState.variant?.id || undefined,
                  variantName: variantLabel || undefined,
                  image: walkinHoldModalState.item.images?.[0] || undefined,
                  unit: walkinHoldModalState.item.unit || undefined,
                },
              ],
              subtotal: holdTotal,
              discount: 0,
              deliveryFee: 0,
              tax: 0,
              total: holdTotal,
              paymentStatus: 'pending',
              paymentMethod: 'cash_at_counter',
              status: 'pending',
              notes: holdNote.trim()
                ? `[Store Hold] ${holdNote.trim()}`
                : '[Store Hold / Walk-in Reservation]',
            });
            setHoldSuccessOrderNum(created.orderNumber);
            if (waClean) {
              const optionStr = variantLabel ? ` (${variantLabel})` : '';
              const waText = encodeURIComponent(
                `Hi ${business.name}, please hold this item at store for me!\n\nRef: ${created.orderNumber}\nItem: ${walkinHoldModalState.item.name}${optionStr} x ${holdQty}\nPrice: ${business.currencySymbol}${holdTotal}\nName: ${holdCustomerName.trim()}\nPhone: ${holdCustomerPhone.trim()}${holdNote.trim() ? `\nNote: ${holdNote.trim()}` : ''}\n\n— Powered by PageBee.in • ${getCanonicalPageBeeUrl(business)}`
              );
              window.open(`https://wa.me/${waClean}?text=${waText}`, '_blank', 'noopener,noreferrer');
            }
          } catch (err: any) {
            setHoldError(err?.message || 'Could not place store hold right now. Try WhatsApp instead.');
          } finally {
            setIsSubmittingHold(false);
          }
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-black text-slate-900">Hold at Store / Ask</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setWalkinHoldModalState(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {holdSuccessOrderNum ? (
                <div className="p-6 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base font-black text-slate-900">
                      Store Hold Confirmed ({holdSuccessOrderNum})
                    </h4>
                    <p className="text-xs text-slate-600">
                      We have reserved {walkinHoldModalState.item.name}
                      {variantLabel ? ` (${variantLabel})` : ''} for your walk-in visit at {business.name}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWalkinHoldModalState(null)}
                    className="w-full py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleConfirmWalkinHold} className="p-6 space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                    {walkinHoldModalState.item.images?.[0] && (
                      <SafeImage
                        src={walkinHoldModalState.item.images[0]}
                        alt={walkinHoldModalState.item.name}
                        fallbackType="product"
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-slate-900 truncate">
                        {walkinHoldModalState.item.name}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {variantLabel ? `${variantLabel} • ` : ''}Qty {holdQty}
                      </p>
                      <p className="text-sm font-black text-emerald-700 mt-0.5">
                        {displayPriceValue(holdTotal)}
                      </p>
                    </div>
                  </div>

                  {holdError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {holdError}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      value={holdCustomerName}
                      onChange={(e) => setHoldCustomerName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Mobile / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      value={holdCustomerPhone}
                      onChange={(e) => setHoldCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Visit Time / Question (Optional)
                    </label>
                    <input
                      type="text"
                      value={holdNote}
                      onChange={(e) => setHoldNote(e.target.value)}
                      placeholder="e.g. Coming at 6 PM today, check colour availability"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="submit"
                      disabled={isSubmittingHold}
                      className="w-full py-3 rounded-xl text-white text-xs font-black shadow-md transition flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: primaryThemeColor }}
                    >
                      {isSubmittingHold && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Confirm Store Hold{waClean ? ' & WhatsApp' : ''}</span>
                    </button>

                    {waClean && (
                      <a
                        href={`https://wa.me/${waClean}?text=${encodeURIComponent(
                          `Hi ${business.name}, can you hold "${walkinHoldModalState.item.name}${variantLabel ? ` (${variantLabel})` : ''}" (${business.currencySymbol}${holdTotal}) for me or share more photos?`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Just Ask on WhatsApp Instead</span>
                      </a>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        );
      })()}

      {/* Specialized Booking Modals */}
      {selectedItemForBooking && (
        resolveItemAction(selectedItemForBooking).isStay ? (
          <StayBookingModal
            business={business}
            item={selectedItemForBooking}
            isOpen={!!selectedItemForBooking}
            onClose={() => setSelectedItemForBooking(null)}
          />
        ) : resolveItemAction(selectedItemForBooking).isRental ? (
          <RentalBookingModal
            business={business}
            item={selectedItemForBooking}
            isOpen={!!selectedItemForBooking}
            onClose={() => setSelectedItemForBooking(null)}
          />
        ) : resolveItemAction(selectedItemForBooking).isConsultation ? (
          <ConsultationBookingModal
            business={business}
            item={selectedItemForBooking}
            isOpen={!!selectedItemForBooking}
            onClose={() => setSelectedItemForBooking(null)}
          />
        ) : (
          <AppointmentBookingModal
            business={business}
            item={selectedItemForBooking}
            isOpen={!!selectedItemForBooking}
            onClose={() => setSelectedItemForBooking(null)}
          />
        )
      )}

      {/* Slide-over Cart Drawer */}
      <StorefrontCartDrawer
        business={business}
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />

      
      {/* 1-Click Buy / Instant Claim Digital Checkout Modal */}
      <DigitalCheckoutModal
        item={selectedItemForDigital}
        business={business}
        isOpen={!!selectedItemForDigital}
        onClose={() => setSelectedItemForDigital(null)}
      />

      {/* Write Review Modal */}
      <ReviewSubmitModal
        business={business}
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onReviewSubmitted={loadStoreData}
      />

      {/* Customer Orders & Tracking Modal */}
      <CustomerOrdersModal
        business={business}
        isOpen={isCustomerOrdersOpen}
        onClose={() => setIsCustomerOrdersOpen(false)}
      />

      {/* Custom Quote Request Modal */}
      <CustomQuoteRequestModal
        business={business}
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
      />
    </div>
  );
};
declare global {
  interface Window {
    Razorpay: any;
  }
}
