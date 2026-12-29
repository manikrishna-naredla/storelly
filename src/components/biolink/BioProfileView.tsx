import React, { useState, useEffect } from 'react';
import { SafeImage } from '../common/SafeImage';
import { SmartImage } from '../common/SmartImage';
import {
  BusinessProfile,
  BioLink,
  CatalogItem,
  Category,
  AffiliateProductItem,
  Offer,
  MembershipPlan,
  RateCardItem,
} from '../../types';
import {
  getBioLinks,
  subscribeToBioLinks,
  getCatalogItems,
  getCategories,
  getAffiliateProducts,
  getOffers,
  getBioLinkUrl,
  getStorefrontUrl,
  getDigitalStoreUrl,
  getPortfolioUrl,
  getProductDeepUrl,
  getCategoryDeepUrl,
  getModuleDeepUrl,
  getGrowthModuleUrl,
  recordBioLinkClick,
  recordBioLinkView,
  recordAnalyticsEvent,
} from '../../services/firebaseService';
import { listMembershipPlans, listRateCardItems } from '../../services/standaloneModulesService';
import { resolveProductPricing } from '../../utils/pricingHelper';
import { ReelCodeSearchBar } from '../storefront/ReelCodeSearchBar';
import { OffersPassGrid } from '../storefront/OffersPassGrid';
import { VipOfferClubCard } from '../storefront/VipOfferClubCard';
import { AffiliateProductsShowcase } from '../storefront/AffiliateProductsShowcase';
import { getSocialLinkValue } from '../../utils/profileHelper';
import { getWhatsAppCleanNumber } from '../../utils/phoneHelper';
import { detectSingleFocusModule, isSectionVisible } from '../../utils/sectionVisibility';
import {
  ExternalLink,
  Share2,
  Check,
  Sparkles,
  ChevronRight,
  Copy,
  X,
  ArrowLeft,
  Store,
  ShoppingBag,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  FileText,
  CalendarCheck,
  ListOrdered,
  Ticket,
  Award,
  QrCode,
  Star,
  MessageSquareText,
  Calendar,
} from 'lucide-react';
import QRCode from 'qrcode';
import { isModuleVisibleOnBio, resolvePublicPageConfig } from '../../utils/publicPageControl';
import { getIntentMetadata } from '../../utils/intentRouting';
import {
  SocialBrandIcon,
  getBrandConfig,
  BIO_THEME_PRESETS,
} from './SocialBrandIcons';
import { DEFAULT_BIO_THEME } from './constants';
import { getBioBackgroundLayersStyles } from './bioBackgroundThemes';
import { getBusinessLogo } from '../../utils/branding';
import { resolveThemePrimaryColor } from '../../utils/portfolioTheme';
import { getDesignFontCss } from '../../utils/designStudio';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { sortBioLinks } from '../../utils/bioLinkOrder';

interface Props {
  business: BusinessProfile;
  onBackToDashboard?: () => void;
  onOpenStorefront?: () => void;
}

const readBioCache = (bizId: string): Record<string, any> | null => {
  if (!bizId) return null;
  try {
    const raw = localStorage.getItem(`storelly_bio_cache_${bizId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const BioProfileView: React.FC<Props> = ({ business, onBackToDashboard }) => {
  const initialCache = readBioCache(business?.id || '');
  const [links, setLinks] = useState<BioLink[]>(() => initialCache?.links || []);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => initialCache?.catalogItems || []);
  const [categories, setCategories] = useState<Category[]>(() => initialCache?.categories || []);
  const [affiliateProducts, setAffiliateProducts] = useState<AffiliateProductItem[]>(
    () => initialCache?.affiliateProducts || []
  );
  const [offers, setOffers] = useState<Offer[]>(() => initialCache?.offers || []);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>(
    () => initialCache?.membershipPlans || []
  );
  const [rateCardItems, setRateCardItems] = useState<RateCardItem[]>(
    () => initialCache?.rateCardItems || []
  );
  const [loading, setLoading] = useState<boolean>(() => !initialCache);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [bgImageLoadFailed, setBgImageLoadFailed] = useState(false);

  const businessId = business?.id || '';
  const businessName = business?.name || 'Creator';
  const businessSlug = business?.slug || '';
  const businessTagline = business?.tagline || '';
  const currencySymbol = business?.currencySymbol || '₹';
  const rawTheme = business?.bioTheme || {};
  const primaryThemeColor = resolveThemePrimaryColor(business);

  const presetKey = rawTheme?.themePreset || rawTheme?.presetId || 'classic_green';
  const preset = (BIO_THEME_PRESETS && BIO_THEME_PRESETS[presetKey]) ? BIO_THEME_PRESETS[presetKey] : (BIO_THEME_PRESETS?.['classic_green'] || DEFAULT_BIO_THEME);

  const resolvedBackground =
    (rawTheme?.backgroundGradient && rawTheme.backgroundGradient.trim() !== '')
      ? rawTheme.backgroundGradient
      : (rawTheme?.backgroundColor && rawTheme.backgroundColor.trim() !== '')
      ? rawTheme.backgroundColor
      : rawTheme?.background || preset?.backgroundGradient || preset?.backgroundColor || DEFAULT_BIO_THEME.backgroundColor;

  const explicitShowOffers = rawTheme?.showOffersCard ?? business?.showOffersOnBio;
  const showOffersCard = explicitShowOffers === true;
  const hideOffersCard = explicitShowOffers === false;
  const showServicesCard = rawTheme?.showServicesCard === true || business?.showServicesOnBio === true;

  const moduleTheme = resolveModuleThemeTokens(business);
  const useModuleThemeFallback = Boolean(business?.moduleThemeId && !rawTheme?.backgroundColor);

  const theme = {
    themePreset: presetKey,
    background: useModuleThemeFallback
      ? (moduleTheme.backgroundGradient || moduleTheme.backgroundColor)
      : resolvedBackground,
    backgroundColor: useModuleThemeFallback
      ? moduleTheme.backgroundColor
      : (rawTheme?.backgroundColor || preset?.backgroundColor || DEFAULT_BIO_THEME.backgroundColor),
    backgroundGradient: useModuleThemeFallback
      ? moduleTheme.backgroundGradient
      : (rawTheme?.backgroundGradient || preset?.backgroundGradient),
    textColor: useModuleThemeFallback
      ? moduleTheme.textColor
      : (rawTheme?.textColor || preset?.textColor || DEFAULT_BIO_THEME.textColor),
    subtitleColor: useModuleThemeFallback
      ? moduleTheme.mutedTextColor
      : (rawTheme?.subtitleColor || preset?.subtitleColor || DEFAULT_BIO_THEME.subtitleColor),
    buttonStyle: (rawTheme?.buttonStyle as string) || preset?.buttonStyle || DEFAULT_BIO_THEME.buttonStyle,
    buttonColor: rawTheme?.buttonColor || preset?.buttonColor || DEFAULT_BIO_THEME.buttonColor,
    buttonTextColor: rawTheme?.buttonTextColor || preset?.buttonTextColor || DEFAULT_BIO_THEME.buttonTextColor,
    buttonSubtitleColor: rawTheme?.buttonSubtitleColor || preset?.buttonSubtitleColor || DEFAULT_BIO_THEME.buttonSubtitleColor,
    buttonBorderColor: rawTheme?.buttonBorderColor || preset?.buttonBorderColor || DEFAULT_BIO_THEME.buttonBorderColor,
    buttonHoverEffect: rawTheme?.buttonHoverEffect || DEFAULT_BIO_THEME.buttonHoverEffect,
    fontFamily: rawTheme?.fontFamily || DEFAULT_BIO_THEME.fontFamily,
    avatarShape: rawTheme?.avatarShape || DEFAULT_BIO_THEME.avatarShape,
    avatarBorder: rawTheme?.avatarBorder !== false,
    showVerifiedBadge: rawTheme?.showVerifiedBadge !== false,
    profession: rawTheme?.profession || business?.tagline || businessTagline || DEFAULT_BIO_THEME.profession,
    showSocialIconsBar: rawTheme?.showSocialIconsBar !== false,
    linksLayout: (rawTheme?.linksLayout as 'stack' | 'grid') || DEFAULT_BIO_THEME.linksLayout || 'stack',
    showStoreLink: rawTheme?.showStoreLink === true || (business as any)?.showStoreOnBio === true,
    showPortfolioLink: rawTheme?.showPortfolioLink === true || (business as any)?.showPortfolioOnBio === true,
    showOfficialLinksBadge: rawTheme?.showOfficialLinksBadge === true || (business as any)?.showOfficialLinksBadge === true,
    showOffersCard,
    hideOffersCard,
    showServicesCard,
    primaryColor: business?.moduleThemeId ? moduleTheme.primaryColor : primaryThemeColor,
  };

  // Authoritative public module visibility gates for Bio page
  const publicConfig = resolvePublicPageConfig(business);
  const bioShowStore = isModuleVisibleOnBio(business, 'storefront');
  const bioShowPortfolio = isModuleVisibleOnBio(business, 'portfolio');
  const bioShowDigital = isModuleVisibleOnBio(business, 'digital_products');
  const bioShowRateCard = isModuleVisibleOnBio(business, 'rate_card');
  const bioShowBookings = isModuleVisibleOnBio(business, 'bookings');
  const bioShowOffers = isModuleVisibleOnBio(business, 'offers');
  const bioShowPasses = isModuleVisibleOnBio(business, 'membership_passes');
  const bioShowReelFinder = isModuleVisibleOnBio(business, 'reel_finder');
  const bioShowAffiliate = isModuleVisibleOnBio(business, 'affiliate');
  const bioShowVipClub = isModuleVisibleOnBio(business, 'vip_club');
  const bioShowEvents = isModuleVisibleOnBio(business, 'events');
  const bioShowQuotes = isModuleVisibleOnBio(business, 'quotes');
  const bioShowReviews = isModuleVisibleOnBio(business, 'reviews');
  const bioShowStampCard = isModuleVisibleOnBio(business, 'stamp_card');
  const bioShowCounterHub = isModuleVisibleOnBio(business, 'counter_hub');
  const bioShowForms = isModuleVisibleOnBio(business, 'forms');

  const canonicalBioUrl = getBioLinkUrl(businessSlug);

  const cleanBusinessName = (business?.name || 'Creator').replace(/["'\\]+$/, '').trim();

  const normalizePublicBioLinks = (rawList: BioLink[]): BioLink[] => {
    const sorted = sortBioLinks(
      (rawList || []).filter((l) => l && l.id && l.enabled !== false)
    );
    const seenIds = new Set<string>();
    const seenUrls = new Set<string>();
    const activeLinks: BioLink[] = [];
    for (const l of sorted) {
      if (seenIds.has(l.id)) continue;
      const normUrl = (l.url || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
      if (normUrl && seenUrls.has(normUrl)) continue;
      seenIds.add(l.id);
      if (normUrl) seenUrls.add(normUrl);
      activeLinks.push(l);
    }
    return activeLinks;
  };

  useEffect(() => {
    setBgImageLoadFailed(false);
  }, [businessId, rawTheme?.backgroundConfig?.imageUrl]);

  useEffect(() => {
    if (!businessId) return;
    const title = cleanBusinessName;
    document.title = title;
    recordAnalyticsEvent(businessId, 'bio_view', { slug: businessSlug }).catch(() => {});
    loadData();

    const unsubscribeBioLinks = subscribeToBioLinks(
      businessId,
      (liveItems) => {
        setLinks(normalizePublicBioLinks(liveItems as BioLink[]));
        setLoading(false);
      },
      () => {}
    );

    // Generate QR Code for sharing canonical public URL
    QRCode.toDataURL(canonicalBioUrl, {
      width: 260,
      margin: 2,
      color: { dark: '#064E3B', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});

    return () => {
      unsubscribeBioLinks();
    };
  }, [
    businessId,
    canonicalBioUrl,
    bioShowStore,
    bioShowDigital,
    bioShowBookings,
    bioShowOffers,
    bioShowPasses,
    bioShowRateCard,
    bioShowAffiliate,
  ]);

  const loadData = async () => {
    if (!businessId) return;
    try {
      const needCatalog = bioShowStore || bioShowDigital || bioShowBookings;
      const needCategories = bioShowStore;
      const needAffiliate = bioShowAffiliate;
      const needOffers = bioShowOffers;
      const needMembershipPlans = bioShowPasses;
      const needRateCard = bioShowRateCard;

      const [
        linksData,
        catalogData,
        categoriesData,
        affiliateData,
        offersData,
        membershipPlansData,
        rateCardData,
      ] = await Promise.all([
        getBioLinks(businessId).catch(() => []),
        needCatalog ? getCatalogItems(businessId, true).catch(() => []) : Promise.resolve([]),
        needCategories ? getCategories(businessId).catch(() => []) : Promise.resolve([]),
        needAffiliate ? getAffiliateProducts(businessId).catch(() => []) : Promise.resolve([]),
        needOffers ? getOffers(businessId).catch(() => []) : Promise.resolve([]),
        needMembershipPlans ? listMembershipPlans(businessId, true).catch(() => []) : Promise.resolve([]),
        needRateCard ? listRateCardItems(businessId, true).catch(() => []) : Promise.resolve([]),
      ]);

      const activeLinks = normalizePublicBioLinks((linksData as BioLink[]) || []);
      const cleanCatalog = (catalogData as CatalogItem[]) || [];
      const cleanCategories = (categoriesData as Category[]) || [];
      const cleanAffiliates = ((affiliateData as AffiliateProductItem[]) || []).filter(
        (a) => a.status !== 'archived'
      );
      const cleanOffers = ((offersData as Offer[]) || []).filter((o) => o.isActive !== false);
      const cleanPlans = ((membershipPlansData as MembershipPlan[]) || []).filter(
        (p) => p.isActive !== false
      );
      const cleanRates = ((rateCardData as RateCardItem[]) || []).filter(
        (r) => r.isAvailable !== false
      );

      setLinks(activeLinks);
      setCatalogItems(cleanCatalog);
      setCategories(cleanCategories);
      setAffiliateProducts(cleanAffiliates);
      setOffers(cleanOffers);
      setMembershipPlans(cleanPlans);
      setRateCardItems(cleanRates);

      try {
        localStorage.setItem(
          `storelly_bio_cache_${businessId}`,
          JSON.stringify({
            links: activeLinks,
            catalogItems: cleanCatalog,
            categories: cleanCategories,
            affiliateProducts: cleanAffiliates,
            offers: cleanOffers,
            membershipPlans: cleanPlans,
            rateCardItems: cleanRates,
            timestamp: Date.now(),
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    } catch (err) {
      console.error('Error loading biolinks:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!business) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-4">
        <div className="text-center space-y-4">
          <p className="text-lg font-bold">Profile not found or unavailable.</p>
        </div>
      </div>
    );
  }

  const handleLinkClick = (link: BioLink, e: React.MouseEvent) => {
    recordAnalyticsEvent(business.id, 'bio_click', {
      linkId: link.id,
      title: link.title,
      type: link.type,
    }).catch(() => {});

    if (link.url === '#share') {
      handleShare();
      return;
    }

    if (link.url === '#store') {
      window.open(getDigitalStoreUrl(business.slug), '_blank', 'noopener,noreferrer');
      return;
    }

    if (link.url === '#portfolio') {
      window.open(getPortfolioUrl(business.slug), '_blank', 'noopener,noreferrer');
      return;
    }

    let targetUrl = link.url;
    if (link.type === 'email' && !targetUrl.startsWith('mailto:')) {
      targetUrl = `mailto:${targetUrl}`;
    } else if (link.type === 'phone' && !targetUrl.startsWith('tel:')) {
      targetUrl = `tel:${targetUrl.replace(/[^0-9+]/g, '')}`;
    } else if (targetUrl.startsWith('/')) {
      window.location.href = targetUrl;
      return;
    } else if (!/^https?:\/\//i.test(targetUrl) && !targetUrl.startsWith('mailto:') && !targetUrl.startsWith('tel:')) {
      targetUrl = `https://${targetUrl}`;
    }

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  // Quick social icons
  const rawSocials = rawTheme.socials || {};
  const socialConfig = {
    whatsapp: rawSocials.whatsapp || business.whatsapp || getSocialLinkValue(business, 'whatsapp') || '',
    instagram: rawSocials.instagram || getSocialLinkValue(business, 'instagram') || '',
    youtube: rawSocials.youtube || getSocialLinkValue(business, 'youtube') || '',
    telegram: rawSocials.telegram || getSocialLinkValue(business, 'telegram') || '',
    linkedin: rawSocials.linkedin || getSocialLinkValue(business, 'linkedin') || '',
    twitter: rawSocials.twitter || getSocialLinkValue(business, 'twitter') || '',
    facebook: rawSocials.facebook || getSocialLinkValue(business, 'facebook') || '',
    discord: rawSocials.discord || getSocialLinkValue(business, 'discord') || '',
    spotify: rawSocials.spotify || getSocialLinkValue(business, 'spotify') || '',
    github: rawSocials.github || getSocialLinkValue(business, 'github') || '',
  };

  const getSocialUrl = (platform: string, rawVal: string) => {
    const val = (rawVal || '').trim();
    if (!val) return '#';
    if (/^https?:\/\//i.test(val)) return val;
    switch (platform) {
      case 'whatsapp':
        return val.startsWith('wa.me/') ? `https://${val}` : `https://wa.me/${val.replace(/[^0-9]/g, '')}`;
      case 'instagram':
        return val.includes('instagram.com/')
          ? `https://${val}`
          : `https://instagram.com/${val.replace(/^@/, '')}`;
      case 'youtube':
        if (val.includes('youtube.com/') || val.includes('youtu.be/')) return `https://${val}`;
        return val.startsWith('@') ? `https://youtube.com/${val}` : `https://youtube.com/@${val}`;
      case 'telegram':
        return val.includes('t.me/') ? `https://${val}` : `https://t.me/${val.replace(/^@/, '')}`;
      case 'linkedin':
        return val.includes('linkedin.com/') ? `https://${val}` : `https://linkedin.com/in/${val.replace(/^@/, '')}`;
      case 'twitter':
        return val.includes('x.com/') || val.includes('twitter.com/')
          ? `https://${val}`
          : `https://x.com/${val.replace(/^@/, '')}`;
      case 'facebook':
        return val.includes('facebook.com/') ? `https://${val}` : `https://facebook.com/${val.replace(/^@/, '')}`;
      case 'discord':
        return val.includes('discord.gg') || val.includes('discord.com') ? `https://${val}` : `https://discord.gg/${val}`;
      case 'spotify':
        return val.includes('open.spotify') ? `https://${val}` : `https://open.spotify.com/artist/${val}`;
      case 'github':
        return val.includes('github.com/') ? `https://${val}` : `https://github.com/${val.replace(/^@/, '')}`;
      default:
        return `https://${val}`;
    }
  };

  const trackSocialClick = (platform: string, label: string) => {
    if (!business?.id) return;
    recordAnalyticsEvent(business.id, 'bio_click', {
      linkId: `social_${platform}`,
      title: label,
      type: platform,
      source: 'social_bar',
    }).catch(() => {});
  };

  const handleShare = async () => {
    const shareData = {
      title: business.name,
      text: business.tagline || `Check out all links, services & updates for ${business.name}!`,
      url: canonicalBioUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // Fallback to modal if cancelled or unsupported
      }
    }
    setShareModalOpen(true);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(canonicalBioUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getRadiusClass = () => {
    if (theme.buttonStyle === 'pill') return 'rounded-full';
    if (theme.buttonStyle === 'square') return 'rounded-lg';
    if (theme.buttonStyle === 'glass') return 'rounded-2xl backdrop-blur-md border shadow-lg';
    if (theme.buttonStyle === 'brutalist') return 'rounded-xl border-2 border-slate-900 shadow-[4px_4px_0px_rgba(15,23,42,1)]';
    return 'rounded-2xl';
  };

  const getHoverClass = () => {
    if (theme.buttonHoverEffect === 'scale') return 'hover:scale-[1.02] active:scale-[0.98] transition-transform';
    if (theme.buttonHoverEffect === 'glow') return 'hover:ring-2 hover:ring-white/60 hover:shadow-xl transition-all';
    return 'hover:-translate-y-1 hover:shadow-lg active:scale-[0.99] transition-all';
  };

  const getAvatarRadiusClass = () => {
    if (theme.avatarShape === 'rounded') return 'rounded-2xl';
    if (theme.avatarShape === 'squircle') return 'rounded-[28%]';
    return 'rounded-full';
  };

  const getFontFamilyClass = () => {
    if (theme.fontFamily === 'serif') return 'font-serif';
    if (theme.fontFamily === 'mono') return 'font-mono';
    return 'font-sans';
  };

  const displayedLinks = links;

  const secCatalog = bioShowStore;
  const secDigital = bioShowDigital;
  const secBioLinks = isSectionVisible(business, 'showBioLinks');
  const secPortfolio = bioShowPortfolio;
  const secAffiliate = bioShowAffiliate;
  const secOffers = bioShowOffers;
  const secReelFinder = bioShowReelFinder;
  const secRateCard = bioShowRateCard;
  const secPasses = bioShowPasses;
  const secVipClub = bioShowVipClub;

  const hasStoreModule = bioShowStore;
  const hasPortfolioModule = bioShowPortfolio;

  const singleFocusModule =
    business.pageMode === 'single_focus' ? detectSingleFocusModule(business) : null;
  const isSingleFocusBio =
    publicConfig.mode === 'single_module'
      ? publicConfig.selectedSingleModule === 'bio'
      : singleFocusModule?.targetView === 'bio';

  const visibleSearchCatalogItems = catalogItems.filter((item) => {
    const isDigitalItem =
      item.productType === 'digital_file' ||
      item.type === 'course' ||
      (item.productType !== 'physical' && Boolean(item.digitalFileUrl && item.digitalFileUrl.trim().length > 0));
    if (isDigitalItem) return secDigital;
    return secCatalog;
  });

  const activeStorePreviewItems = bioShowStore
    ? catalogItems.filter((item) => item.isAvailable !== false).slice(0, 3)
    : [];
  const activeCollectionsPreview = bioShowStore
    ? categories.filter((cat) => cat.isActive !== false && !cat.isArchived).slice(0, 4)
    : [];

  const digitalPdfItems = catalogItems.filter(
    (item) =>
      item.isAvailable !== false &&
      (item.productType === 'digital_file' ||
        item.type === 'course' ||
        (item.productType !== 'physical' &&
          Boolean(item.digitalFileUrl && item.digitalFileUrl.trim().length > 0)))
  );
  const consultationItems = catalogItems.filter(
    (item) =>
      item.isAvailable !== false &&
      (item.type === 'consultation' || item.type === 'appointment' || item.type === 'booking')
  );
  const hasDigitalCard = bioShowDigital;
  const hasRateCard = bioShowRateCard;
  const hasBookingSlot = bioShowBookings;
  const servicesColsCount = Number(hasDigitalCard) + Number(hasRateCard) + Number(hasBookingSlot);
  const servicesGridColsClass =
    servicesColsCount === 1
      ? 'grid-cols-1'
      : servicesColsCount === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-3';

  const storeHref = getStorefrontUrl(business);
  const digitalStoreHref = getDigitalStoreUrl(business);
  const portfolioHref = getPortfolioUrl(business);

  const bgLayers = getBioBackgroundLayersStyles(
    bgImageLoadFailed
      ? { ...(rawTheme?.backgroundConfig || {}), type: 'none', imageUrl: '' }
      : rawTheme?.backgroundConfig,
    {
      backgroundColor: theme.backgroundColor,
      backgroundGradient: theme.backgroundGradient,
      background: theme.background,
    }
  );

  return (
    <div
      className={`min-h-screen w-full relative overflow-x-clip flex flex-col items-center justify-start ${getFontFamilyClass()}`}
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        ...((business.designStudio?.fontFamily || moduleTheme.presetId)
          ? { fontFamily: business.designStudio?.fontFamily ? getDesignFontCss(business.designStudio.fontFamily) : moduleTheme.fontCss }
          : undefined),
      }}
    >
      {/* Hidden Preflight Image Watcher for graceful fallback if external image URL becomes unreachable */}
      {bgLayers.resolvedImageUrl && !bgImageLoadFailed && (
        <img
          src={bgLayers.resolvedImageUrl}
          alt=""
          aria-hidden="true"
          className="hidden"
          onError={() => setBgImageLoadFailed(true)}
        />
      )}

      {/* Layer 1: Dedicated Full-Page Background Canvas (supports Scroll / Fixed, Blur, Brightness, Size, Position, Repeat) */}
      <div
        aria-hidden="true"
        className={`${
          bgLayers.effectiveAttachment === 'fixed' ? 'fixed' : 'absolute'
        } inset-0 z-0 pointer-events-none overflow-hidden`}
      >
        <div className="w-full h-full" style={bgLayers.baseLayerStyle} />
      </div>

      {/* Layer 2: Dedicated Overlay Color & Opacity Scrim */}
      {bgLayers.overlayLayerStyle && (
        <div
          aria-hidden="true"
          className={`${
            bgLayers.effectiveAttachment === 'fixed' ? 'fixed' : 'absolute'
          } inset-0 z-[1] pointer-events-none`}
          style={bgLayers.overlayLayerStyle}
        />
      )}

      {/* Decorative Cover / Top Banner if Available */}
      {(business.banner || business.coverImage) ? (
        <div className="w-full h-44 sm:h-56 md:h-64 relative z-10 overflow-hidden">
          <SmartImage
            src={business.banner || business.coverImage}
            alt={business.name}
            priority
            fallbackType="banner"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/80" />

          {/* Floating Top Bar (Module Links & Share) placed cleanly at top of banner */}
          <div className="absolute top-0 left-0 right-0 w-full max-w-6xl mx-auto px-4 sm:px-8 py-3.5 sm:py-4 z-20 flex items-center justify-between">
            {theme.showOfficialLinksBadge ? (
              <div className="flex items-center gap-2 opacity-80 text-xs sm:text-sm font-semibold tracking-wider uppercase text-white">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Official Links</span>
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2 sm:gap-3">
              {bioShowStore && (
                <a
                  href={storeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSocialClick('digital_store', 'Digital Store')}
                  title="Open digital store"
                  className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition backdrop-blur-md bg-emerald-500/30 hover:bg-emerald-500/40 text-emerald-200 border border-emerald-400/40 shadow-xs cursor-pointer active:scale-95 touch-manipulation"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Store</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              {bioShowPortfolio && (
                <a
                  href={portfolioHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSocialClick('portfolio', 'Work Portfolio')}
                  title="Open work portfolio"
                  className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition backdrop-blur-md bg-[#14532D]/30 hover:bg-[#14532D]/40 text-emerald-200 border border-[#14532D]/40 shadow-xs cursor-pointer active:scale-95 touch-manipulation"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Portfolio</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share profile"
                className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition backdrop-blur-md bg-black/40 hover:bg-black/60 text-white border border-white/20 shadow-xs hover:scale-105 active:scale-95 cursor-pointer touch-manipulation"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Floating Top Bar (Module Links & Share) when no banner */
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-3.5 sm:py-4 z-20 flex items-center justify-between">
          {theme.showOfficialLinksBadge ? (
            <div className="flex items-center gap-2 opacity-70 text-xs sm:text-sm font-semibold tracking-wider uppercase" style={{ color: theme.textColor }}>
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Official Links</span>
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 sm:gap-3">
            {bioShowStore && (
              <a
                href={storeHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('digital_store', 'Digital Store')}
                title="Open digital store"
                className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition backdrop-blur-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 shadow-xs cursor-pointer active:scale-95 touch-manipulation"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Store</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {bioShowPortfolio && (
              <a
                href={portfolioHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('portfolio', 'Work Portfolio')}
                title="Open work portfolio"
                className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition backdrop-blur-md bg-[#14532D]/20 hover:bg-[#14532D]/30 text-emerald-300 border border-[#14532D]/30 shadow-xs cursor-pointer active:scale-95 touch-manipulation"
              >
                <Briefcase className="w-4 h-4" />
                <span>Portfolio</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share profile"
              className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition backdrop-blur-md bg-black/20 hover:bg-black/40 border border-white/10 shadow-xs hover:scale-105 active:scale-95 cursor-pointer touch-manipulation"
              style={{ color: theme.textColor }}
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        </div>
      )}

      {/* Profile Header Container - Device Friendly & Fluid Scaling */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-2 sm:pt-4 pb-28 z-10 flex flex-col items-center text-center bio-viewport-container">
        {/* Profile Avatar with Verified Badge */}
        <div className={`relative mb-4 sm:mb-5 group ${(business.banner || business.coverImage) ? '-mt-16 sm:-mt-20 md:-mt-24' : 'mt-2 sm:mt-4'}`}>
          <div
            className={`w-28 h-28 xs:w-32 xs:h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 p-1 sm:p-1.5 backdrop-blur-md transition-transform duration-300 group-hover:scale-105 bio-avatar-fluid ${getAvatarRadiusClass()} ${
              theme.avatarBorder ? 'bg-white/30 ring-4 sm:ring-6 ring-white/25 shadow-2xl' : 'bg-transparent'
            }`}
          >
            {getBusinessLogo(business) ? (
              <SmartImage
                src={getBusinessLogo(business)!}
                alt={business.name}
                thumbnail
                priority
                fallbackType="avatar"
                fallbackText={business.name}
                className={`w-full h-full object-cover shadow-inner bg-slate-900 high-dpi-crisp ${getAvatarRadiusClass()}`}
              />
            ) : (
              <div
                className={`w-full h-full flex items-center justify-center text-4xl sm:text-5xl md:text-6xl font-black shadow-inner ${getAvatarRadiusClass()}`}
                style={{
                  backgroundColor: theme.buttonColor && theme.buttonColor !== '#FFFFFF' ? theme.buttonColor : primaryThemeColor,
                  color: '#ffffff',
                }}
              >
                {business.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* Green Verified Tick Checkmark */}
          {theme.showVerifiedBadge && Boolean(business.isVerified) && (
            <div
              className="absolute bottom-1 right-1 w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xl border-2 sm:border-3 border-white ring-2 ring-emerald-500/20"
              title="Verified Creator"
            >
              <Check className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[3]" />
            </div>
          )}
        </div>

        {/* Full Name */}
        <h1
          className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight bio-title-fluid"
          style={{ color: theme.textColor }}
        >
          {business.name}
        </h1>

        {/* Profession / Subtitle */}
        {(theme.profession || business.tagline) && (
          <p
            className="text-sm sm:text-base md:text-lg font-bold tracking-wide uppercase mt-1.5 sm:mt-2 opacity-90"
            style={{ color: theme.subtitleColor }}
          >
            {theme.profession || business.tagline}
          </p>
        )}

        {/* Description / Bio */}
        {(business.bio || business.description) && (
          <p
            className="text-sm sm:text-base md:text-lg max-w-md sm:max-w-xl md:max-w-2xl mt-3 sm:mt-3.5 opacity-85 leading-relaxed font-normal"
            style={{ color: theme.textColor }}
          >
            {business.bio || business.description}
          </p>
        )}

        {/* Social Icons Quick Bar - Large & Touch-Friendly (WCAG compliant >= 48px targets) */}
        {theme.showSocialIconsBar && (
          <div className="flex items-center justify-center flex-wrap gap-2.5 xs:gap-3 sm:gap-4 mt-5 xs:mt-6 sm:mt-7">
            {/* WhatsApp */}
            {socialConfig.whatsapp && (
              <a
                href={getSocialUrl('whatsapp', socialConfig.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('whatsapp', 'WhatsApp')}
                title="WhatsApp"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#25D366' }}
              >
                <SocialBrandIcon type="whatsapp" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* Instagram */}
            {socialConfig.instagram && (
              <a
                href={getSocialUrl('instagram', socialConfig.instagram)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('instagram', 'Instagram')}
                title="Instagram"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{
                  background: 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
                }}
              >
                <SocialBrandIcon type="instagram" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* YouTube */}
            {socialConfig.youtube && (
              <a
                href={getSocialUrl('youtube', socialConfig.youtube)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('youtube', 'YouTube')}
                title="YouTube"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#FF0000' }}
              >
                <SocialBrandIcon type="youtube" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* Telegram */}
            {socialConfig.telegram && (
              <a
                href={getSocialUrl('telegram', socialConfig.telegram)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('telegram', 'Telegram')}
                title="Telegram Channel"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#229ED9' }}
              >
                <SocialBrandIcon type="telegram" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* LinkedIn */}
            {socialConfig.linkedin && (
              <a
                href={getSocialUrl('linkedin', socialConfig.linkedin)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('linkedin', 'LinkedIn')}
                title="LinkedIn Profile"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#0A66C2' }}
              >
                <SocialBrandIcon type="linkedin" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* Twitter / X */}
            {socialConfig.twitter && (
              <a
                href={getSocialUrl('twitter', socialConfig.twitter)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('twitter', 'X (Twitter)')}
                title="Twitter / X"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#000000' }}
              >
                <SocialBrandIcon type="twitter" size={22} className="w-5.5 h-5.5 fill-current" />
              </a>
            )}

            {/* Facebook */}
            {socialConfig.facebook && (
              <a
                href={getSocialUrl('facebook', socialConfig.facebook)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('facebook', 'Facebook')}
                title="Facebook"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#1877F2' }}
              >
                <SocialBrandIcon type="facebook" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* Discord */}
            {socialConfig.discord && (
              <a
                href={getSocialUrl('discord', socialConfig.discord)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('discord', 'Discord')}
                title="Discord Community"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#5865F2' }}
              >
                <SocialBrandIcon type="discord" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* Spotify */}
            {socialConfig.spotify && (
              <a
                href={getSocialUrl('spotify', socialConfig.spotify)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('spotify', 'Spotify')}
                title="Spotify"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#1DB954' }}
              >
                <SocialBrandIcon type="spotify" size={24} className="w-6 h-6 fill-current" />
              </a>
            )}

            {/* GitHub */}
            {socialConfig.github && (
              <a
                href={getSocialUrl('github', socialConfig.github)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialClick('github', 'GitHub')}
                title="GitHub"
                className="w-12 h-12 sm:w-13 sm:h-13 md:w-14 md:h-14 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 touch-manipulation"
                style={{ backgroundColor: '#24292F' }}
              >
                <SocialBrandIcon type="github" size={22} className="w-5.5 h-5.5 fill-current" />
              </a>
            )}
          </div>
        )}

        {/* Direct Contact & Location Quick Bar (Call, Location, Website + Socials fallback) */}
        <PublicSocialContactBar
          business={business}
          isDark={moduleTheme.isDark}
          primaryColor={theme.primaryColor}
          compact
          className="mt-4"
        />

        {/* PORTFOLIO QUICK CARD (Strict Module Gate) */}
        {bioShowPortfolio && (
          <div className="w-full mt-6 xs:mt-7">
            <a
              href={portfolioHref}
              onClick={() => trackSocialClick('portfolio', 'Curated Portfolio')}
              className="group p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-white/20 bg-white/10 hover:bg-white/20 backdrop-blur-md transition-all duration-300 flex items-center justify-between shadow-lg text-left"
              style={{ color: theme.textColor }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#14532D]/30 text-emerald-200 border border-[#14532D]/40 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-300">Selected Works</div>
                  <div className="text-sm sm:text-base font-extrabold truncate">Curated Portfolio</div>
                  <div className="text-xs opacity-70 truncate mt-0.5">Explore case studies &amp; projects</div>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 ml-2 group-hover:translate-x-1 transition-transform">
                <ChevronRight className="w-4 h-4" />
              </div>
            </a>
          </div>
        )}

        {/* SELECTED PRODUCT STORE & COLLECTIONS PREVIEW CARD */}
        {bioShowStore && (
          <div className="w-full mt-6 rounded-3xl border border-white/20 bg-white/95 text-slate-900 shadow-xl p-4 sm:p-5 text-left space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                    Official Storefront
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    {businessName} Catalog &amp; Collections
                  </h3>
                </div>
              </div>
              <a
                href={storeHref}
                onClick={() => trackSocialClick('store_card', 'Visit Store')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14532D] hover:bg-emerald-900 text-white text-xs font-extrabold transition shrink-0 shadow-xs"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Open Store</span>
              </a>
            </div>

            {activeCollectionsPreview.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeCollectionsPreview.map((cat) => (
                  <a
                    key={cat.id}
                    href={getCategoryDeepUrl(business, cat.slug || cat.id)}
                    onClick={() => trackSocialClick('store_collection', cat.name)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold transition"
                  >
                    <span>{cat.name}</span>
                  </a>
                ))}
              </div>
            )}

            {activeStorePreviewItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeStorePreviewItems.map((item) => {
                  const pricing = resolveProductPricing(item);
                  return (
                    <a
                      key={item.id}
                      href={getProductDeepUrl(business, item.id)}
                      onClick={() => trackSocialClick('store_item_preview', item.name)}
                      className="group rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-emerald-300 p-2.5 flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2 transition shadow-2xs"
                    >
                      <div className="w-14 h-14 sm:w-full sm:h-24 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                        <SafeImage
                          src={item.image || item.images?.[0]}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col justify-between">
                        <div className="text-xs font-extrabold text-slate-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs font-black text-emerald-700 mt-0.5">
                          {pricing.isFree ? 'Free' : `${currencySymbol}${pricing.sellingPrice}`}
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SELECTED DIGITAL PDFs / RATE CARD / BOOKING SLOT CARDS (strictly gated individually) */}
        {(hasDigitalCard || hasRateCard || hasBookingSlot) && (
          <div className={`w-full mt-5 grid ${servicesGridColsClass} gap-3 text-left`}>
            {hasDigitalCard && (
              <a
                href={digitalStoreHref}
                onClick={() => trackSocialClick('digital_pdfs', 'Digital PDFs & Downloads')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">Digital PDFs</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">
                      {digitalPdfItems.length > 0
                        ? `${digitalPdfItems.length} instant download${digitalPdfItems.length > 1 ? 's' : ''}`
                        : 'Guides & templates'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {hasRateCard && (
              <a
                href={getGrowthModuleUrl(business, '/menu')}
                onClick={() => trackSocialClick('rate_card', 'Digital Rate Card')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                    <ListOrdered className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">Rate Card &amp; Menu</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">
                      {rateCardItems.length > 0
                        ? `From ${currencySymbol}${Math.min(...rateCardItems.map((r) => r.price || 0))}`
                        : 'View pricing & packages'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {hasBookingSlot && (
              <a
                href={getModuleDeepUrl(business, 'consultations')}
                onClick={() => trackSocialClick('booking_slot', '1:1 Booking Slot')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                    <CalendarCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">1:1 Booking Slot</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">
                      {consultationItems[0]?.name || 'Reserve a time slot'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}
          </div>
        )}

        {/* REEL CODE (#12) INSTANT SEARCH (strict module gate) */}
        {bioShowReelFinder && (
          <div className="w-full mt-6">
            <ReelCodeSearchBar
              business={business}
              catalogItems={bioShowStore || bioShowDigital ? visibleSearchCatalogItems : []}
              bioLinks={secBioLinks ? links : []}
              affiliateProducts={bioShowAffiliate ? affiliateProducts : []}
              onSelectBioLink={(link) => handleLinkClick(link, {} as React.MouseEvent)}
              variant="bio"
            />
          </div>
        )}

        {/* CUSTOM BIO LINKS CONTAINER (gated by showBioLinks) */}
        {secBioLinks && (
        <div
          className={
            theme.linksLayout === 'grid'
              ? 'w-full mt-6 xs:mt-7 sm:mt-8 grid grid-cols-1 sm:[grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-3 xs:gap-3.5 sm:gap-4 animate-in fade-in duration-200 bio-grid-adaptive'
              : 'w-full max-w-2xl mx-auto mt-6 xs:mt-7 sm:mt-8 flex flex-col gap-3 xs:gap-3.5 sm:gap-4 animate-in fade-in duration-200'
          }
          style={
            theme.linksLayout === 'grid'
              ? {
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                  gap: 'clamp(0.75rem, 2vw, 1.25rem)',
                }
              : undefined
          }
        >
          {loading && displayedLinks.length === 0 ? (
            <div className="col-span-full py-10 flex items-center justify-center">
              <div className="w-7 h-7 rounded-full border-2 border-white/25 border-t-white animate-spin" />
            </div>
          ) : displayedLinks.length === 0 ? (
            <div className="py-8 col-span-full flex flex-col items-center justify-center space-y-1.5 text-center p-5 rounded-2xl border border-white/10 bg-black/10 backdrop-blur-xs">
              <p className="text-sm font-bold opacity-80" style={{ color: theme.textColor }}>
                No additional links published yet
              </p>
              <p className="text-xs opacity-60 max-w-sm" style={{ color: theme.subtitleColor }}>
                Check back soon for upcoming digital resources, creative showcases, and social connections.
              </p>
            </div>
          ) : (
            displayedLinks.map((link) => {
              const brand = getBrandConfig(link.type);
              const displaySubtitle = link.subtitle || brand.defaultSubtitle;
              const isHighlight = link.highlight;

              return (
                <div
                  key={link.id}
                  onClick={(e) => handleLinkClick(link, e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleLinkClick(link, e as any);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${link.title}${displaySubtitle ? ` - ${displaySubtitle}` : ''}`}
                  className={`w-full h-full group text-left cursor-pointer flex items-center p-3.5 xs:p-4 sm:p-4.5 md:p-5 min-h-[64px] xs:min-h-[68px] sm:min-h-[76px] md:min-h-[82px] border relative overflow-hidden transition-all duration-200 hover:scale-[1.015] active:scale-[0.985] shadow-xs hover:shadow-md touch-manipulation select-none ${getRadiusClass()} ${getHoverClass()} ${
                    isHighlight
                      ? `ring-2 sm:ring-3 shadow-md ${theme.linksLayout === 'grid' ? 'col-span-full' : ''}`
                      : ''
                  }`}
                  style={{
                    backgroundColor: theme.buttonColor,
                    color: theme.buttonTextColor,
                    borderColor: isHighlight ? primaryThemeColor : theme.buttonBorderColor,
                    ...(isHighlight ? { ringColor: primaryThemeColor } : {}),
                  }}
                >
                  {/* Highlight Ribbon / Badge */}
                  {isHighlight && (
                    <div
                      className="absolute top-0 right-0 px-3 py-1 text-[10px] sm:text-xs font-black text-white uppercase tracking-wider rounded-bl-xl shadow-xs"
                      style={{ backgroundColor: primaryThemeColor }}
                    >
                      Featured
                    </div>
                  )}

                  {/* Left Column: Brand Icon Box */}
                  <div
                    className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center text-white shrink-0 mr-3.5 xs:mr-4 sm:mr-5 shadow-xs transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background:
                        link.type === 'instagram'
                          ? 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)'
                          : brand.color,
                    }}
                  >
                    <SocialBrandIcon
                      type={link.type}
                      size={24}
                      className="w-6 h-6 sm:w-7 sm:h-7 text-white"
                    />
                  </div>

                  {/* Middle Column: Title & Subtitle */}
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="font-extrabold text-base sm:text-lg md:text-xl leading-snug truncate">
                        {link.title}
                      </div>
                      {link.reelCode && (
                        <span className="shrink-0 px-2 py-0.5 rounded-md bg-amber-300 text-slate-950 font-mono font-black text-[10px] uppercase tracking-wider">
                          #{link.reelCode}
                        </span>
                      )}
                    </div>
                    {displaySubtitle && (
                      <div
                        className="text-xs sm:text-sm md:text-base leading-tight truncate mt-0.5 sm:mt-1 font-medium opacity-85"
                        style={{ color: theme.buttonSubtitleColor }}
                      >
                        {displaySubtitle}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Chevron Arrow */}
                  <div className="text-slate-400 group-hover:text-slate-600 transition-colors shrink-0 pl-1">
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                </div>
              );
            })
          )}
        </div>
        )}

        {/* AFFILIATE & RECOMMENDED PRODUCTS (strict module gate) */}
        {bioShowAffiliate && affiliateProducts.length > 0 && (
          <div className="w-full mt-8 text-left">
            <AffiliateProductsShowcase items={affiliateProducts} business={business} />
          </div>
        )}

        {/* ACTIVE OFFERS & GIFT PASSES (strict module gate) */}
        {bioShowOffers && (
          offers.length > 0 ? (
            <div className="w-full mt-8 p-4 sm:p-5 rounded-3xl bg-white/95 text-slate-900 shadow-lg text-left space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-700">
                  Active Offers &amp; Gift Passes
                </span>
                <a
                  href={getGrowthModuleUrl(business, '/offers')}
                  className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  <span>View All</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </a>
              </div>
              <OffersPassGrid business={business} offers={offers} />
            </div>
          ) : (
            <a
              href={getGrowthModuleUrl(business, '/offers')}
              onClick={() => trackSocialClick('offers', 'Active Offers & Coupons')}
              className="w-full mt-6 p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                  <Ticket className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate">Active Offers &amp; Deals</div>
                  <div className="text-[11px] text-slate-500 font-semibold truncate">Claim current coupons &amp; discount codes</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </a>
          )
        )}

        {/* MEMBERSHIP PASSES CARD (strict module gate) */}
        {bioShowPasses && (
          membershipPlans.length > 0 ? (
            <div className="w-full mt-5 p-4 sm:p-5 rounded-3xl bg-white/95 text-slate-900 shadow-lg text-left space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                    <Ticket className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                      Membership Passes
                    </div>
                    <div className="text-sm font-black text-slate-900">Member Benefits &amp; Packs</div>
                  </div>
                </div>
                <a
                  href={getGrowthModuleUrl(business, '/passes')}
                  onClick={() => trackSocialClick('membership_passes', 'Membership Passes')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold hover:bg-slate-800 transition shrink-0"
                >
                  <span>Explore Passes</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {membershipPlans.slice(0, 2).map((plan) => (
                  <a
                    key={plan.id}
                    href={getGrowthModuleUrl(business, '/passes')}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-amber-300 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">{plan.title}</div>
                      <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
                        {plan.totalVisits > 0 ? `${plan.totalVisits} visits` : 'Unlimited'} ·{' '}
                        {plan.validityDays > 0 ? `${plan.validityDays}d validity` : 'Lifetime'}
                      </div>
                    </div>
                    <div className="text-sm font-black text-emerald-700 shrink-0">
                      {currencySymbol}{plan.price}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <a
              href={getGrowthModuleUrl(business, '/passes')}
              onClick={() => trackSocialClick('membership_passes', 'Membership Passes')}
              className="w-full mt-5 p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
                  <Ticket className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate">Membership Passes</div>
                  <div className="text-[11px] text-slate-500 font-semibold truncate">View prepaid passes &amp; visit packs</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </a>
          )
        )}

        {/* SELECTED WORKSPACE ACTION CARDS (Events, Quotes, Reviews, Stamp Card, Counter Hub, Forms) */}
        {(bioShowEvents || bioShowQuotes || bioShowReviews || bioShowStampCard || bioShowCounterHub || bioShowForms) && (
          <div className="w-full mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            {bioShowStampCard && (
              <a
                href={getGrowthModuleUrl(business, '/stamp')}
                onClick={() => trackSocialClick('stamp_card', 'Loyalty Stamp Card')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">
                      {getIntentMetadata('stamp_card')?.label || 'Loyalty Stamp Card'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">Collect stamps &amp; unlock rewards</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {bioShowCounterHub && (
              <a
                href={getGrowthModuleUrl(business, '/hub')}
                onClick={() => trackSocialClick('counter_hub', 'Smart Counter Hub')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">
                      {getIntentMetadata('counter_hub')?.label || 'Smart Counter Hub'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">Quick actions, WiFi &amp; reviews</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {bioShowEvents && (
              <a
                href={getModuleDeepUrl(business, 'events')}
                onClick={() => trackSocialClick('events', 'Events & Tickets')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-700 border border-pink-200 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">Events &amp; Tickets</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">Reserve spots &amp; passes</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {bioShowQuotes && (
              <a
                href={getModuleDeepUrl(business, 'quotes')}
                onClick={() => trackSocialClick('quotes', 'Custom Quote')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">Request a Custom Quote</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">Share requirements &amp; get pricing</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {bioShowReviews && (
              <a
                href={getModuleDeepUrl(business, 'reviews')}
                onClick={() => trackSocialClick('reviews', 'Customer Reviews')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">Customer Reviews</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">Verified ratings &amp; feedback</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}

            {bioShowForms && (
              <a
                href={getGrowthModuleUrl(business, '/form')}
                onClick={() => trackSocialClick('forms', 'Enquiry Form')}
                className="group p-4 rounded-2xl border border-white/20 bg-white/95 hover:bg-white text-slate-900 shadow-lg transition flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-center shrink-0">
                    <MessageSquareText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">Enquiry &amp; Lead Form</div>
                    <div className="text-[11px] text-slate-500 font-semibold truncate">Send message or inquiry directly</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            )}
          </div>
        )}

        {/* VIP CUSTOMER OFFER CLUB (strict module gate) */}
        {bioShowVipClub && (
          <div className="w-full mt-6 text-left">
            <VipOfferClubCard business={business} variant="bio" />
          </div>
        )}

        {/* TRUST SECTION */}
        {!isSingleFocusBio && (
        <div className="w-full mt-8 sm:mt-10 p-5 sm:p-6 rounded-3xl border border-white/15 bg-black/15 backdrop-blur-md shadow-lg text-left space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
              <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                Verified Creator Profile
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold opacity-75">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Direct Link</span>
            </div>
          </div>
          <p className="text-xs sm:text-sm opacity-80 leading-relaxed font-normal">
            This creator profile is officially verified. All featured links, digital products, and portfolio works are published directly by {business.name}.
          </p>
        </div>
        )}

        {/* PRIMARY CTA BAR */}
        <div className="w-full mt-5 flex flex-col sm:flex-row items-center gap-3">
          {getWhatsAppCleanNumber(socialConfig.whatsapp || business.whatsapp || business.phone || '') && (
            <a
              href={`https://wa.me/${getWhatsAppCleanNumber(socialConfig.whatsapp || business.whatsapp || business.phone || '')}?text=${encodeURIComponent(
                `Hi ${business.name}, I found your bio page on PageBee.in and would like to connect!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:flex-1 min-h-[48px] px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm transition-all shadow-xl shadow-emerald-600/25 active:scale-95 flex items-center justify-center gap-2"
            >
              <SocialBrandIcon type="whatsapp" size={20} className="w-5 h-5 fill-current" />
              <span>Chat on WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3.5 rounded-2xl bg-white text-slate-900 border-2 border-slate-900 hover:bg-slate-50 font-black text-sm transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Profile</span>
          </button>
        </div>

        {/* Creator Footer */}
        <div className="mt-12 sm:mt-14 flex flex-col items-center space-y-2">
          <div
            className="flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 min-h-[44px] rounded-full backdrop-blur-md bg-black/15 text-xs sm:text-sm font-bold border border-white/10 select-none"
            style={{ color: theme.textColor }}
          >
            <span>© {new Date().getFullYear()} {business.name}</span>
          </div>
          <div className="text-xs sm:text-sm opacity-60 tracking-wider uppercase font-semibold">
            One Link. Everything You Do.
          </div>
          <div className="text-[11px] opacity-70 font-semibold">
            Powered by PageBee.in
          </div>
        </div>
      </div>

      {/* Share & QR Code Modal */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 text-slate-900 shadow-2xl relative space-y-5 animate-in zoom-in-95">
            <button
              onClick={() => setShareModalOpen(false)}
              aria-label="Close share dialog"
              className="absolute top-4 right-4 w-11 h-11 min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <h3 className="font-black text-xl sm:text-2xl text-slate-900">Share Bio Link</h3>
              <p className="text-xs sm:text-sm text-slate-500">
                Share this profile with your audience across WhatsApp, Instagram or QR code.
              </p>
            </div>

            {/* QR Code */}
            {qrDataUrl && (
              <div className="p-4 sm:p-5 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center">
                <img
                  src={qrDataUrl}
                  alt="QR Code"
                  className="w-48 h-48 sm:w-52 sm:h-52 rounded-2xl shadow-xs bg-white p-2 high-dpi-crisp"
                />
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-2.5">
                  Scan to Open Page
                </span>
              </div>
            )}

            {/* Copy URL Input */}
            <div className="flex items-center gap-2 p-2 bg-slate-100 rounded-xl border border-slate-200">
              <input
                type="text"
                readOnly
                value={canonicalBioUrl}
                className="bg-transparent text-xs sm:text-sm font-mono font-bold flex-1 outline-hidden text-slate-900 px-2 select-all truncate"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`px-4 py-2.5 min-h-[44px] rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer touch-manipulation ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-800 shadow-xs hover:bg-slate-50'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Direct WhatsApp Share Button */}
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Check out ${business.name}'s official bio page: ${canonicalBioUrl}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer active:scale-95 touch-manipulation"
            >
              <SocialBrandIcon type="whatsapp" size={20} className="w-5 h-5 fill-current" />
              <span>Share on WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
