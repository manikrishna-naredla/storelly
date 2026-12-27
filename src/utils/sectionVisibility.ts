import { BusinessProfile, EnabledSectionsConfig, UnifiedSectionKey } from '../types';
import { isCreatorProfile } from './profileHelper';
import { isCreatorModuleEnabled } from './creatorModuleManager';

export type EnabledSectionKey = keyof EnabledSectionsConfig;

export interface UnifiedSectionDefinition {
  key: UnifiedSectionKey;
  label: string;
  description: string;
  visibilityKey?: EnabledSectionKey;
}

export const DEFAULT_SECTION_ORDER: UnifiedSectionKey[] = [
  'collections',
  'catalog',
  'digital_products',
  'offers',
  'bio_links',
  'affiliate',
  'vip_club',
  'reviews',
];

export const UNIFIED_SECTION_DEFINITIONS: UnifiedSectionDefinition[] = [
  {
    key: 'collections',
    label: 'Seasonal Collections',
    description: 'Pinned drops, collection albums & category filter shelf.',
    visibilityKey: 'showCollections',
  },
  {
    key: 'catalog',
    label: 'Storefront Catalog',
    description: 'Product grid, search bar, variants & direct checkout actions.',
    visibilityKey: 'showCatalog',
  },
  {
    key: 'digital_products',
    label: 'Digital PDFs & Downloads',
    description: 'Paid or free PDFs, templates, guides & instant digital files.',
    visibilityKey: 'showDigitalProducts',
  },
  {
    key: 'offers',
    label: 'Offers Grid & Passes',
    description: 'Claimable counter gift passes, coupon deals & discounts.',
    visibilityKey: 'showOffers',
  },
  {
    key: 'bio_links',
    label: 'Bio Links',
    description: 'Quick destination links, social buttons & curated resources.',
    visibilityKey: 'showBioLinks',
  },
  {
    key: 'affiliate',
    label: 'Affiliate Gear',
    description: 'Recommended tools, partner deals & affiliate product picks.',
    visibilityKey: 'showAffiliate',
  },
  {
    key: 'vip_club',
    label: 'VIP Club',
    description: 'WhatsApp VIP offer club signup & member perks card.',
    visibilityKey: 'showVipClub',
  },
  {
    key: 'reviews',
    label: 'Reviews & Trust',
    description: 'Customer star ratings, verified text, voice & video reviews.',
    visibilityKey: 'showReviews',
  },
];

export interface SectionVisibilityOption {
  key: EnabledSectionKey;
  label: string;
  description: string;
  group: 'Commerce & Links' | 'Creator & Showcase' | 'Growth & Trust';
}

/**
 * Sections that MUST be explicitly opted IN (`=== true`) by the owner before
 * rendering on public Bio or Storefront pages. Default strictly to `false`.
 */
export const OPT_IN_SECTION_KEYS = new Set<EnabledSectionKey>([
  'showReelFinder',
  'showAffiliate',
  'showVipClub',
]);

export const SECTION_VISIBILITY_OPTIONS: SectionVisibilityOption[] = [
  {
    key: 'showBioLinks',
    label: 'Bio Links & Social Buttons',
    description: 'Show your clickable bio links hub and direct destination buttons.',
    group: 'Commerce & Links',
  },
  {
    key: 'showCatalog',
    label: 'Product Catalog & Cart',
    description: 'Show your product grid, categories, search bar, and checkout actions on your public page.',
    group: 'Commerce & Links',
  },
  {
    key: 'showCollections',
    label: 'Seasonal Collections Shelf',
    description: 'Display pinned collection albums, seasonal drops, and category filter cards.',
    group: 'Commerce & Links',
  },
  {
    key: 'showOffers',
    label: 'Offers & Gift Passes',
    description: 'Display claimable counter passes, discounts, and limited-time offer cards.',
    group: 'Growth & Trust',
  },
  {
    key: 'showReelFinder',
    label: 'Reel Code Finder (#12)',
    description: 'Opt-in search bar that lets visitors jump to products or links by Reel code.',
    group: 'Growth & Trust',
  },
  {
    key: 'showAffiliate',
    label: 'Affiliate & Recommended Gear',
    description: 'Opt-in curated recommendations, coupon codes, and partner deal cards.',
    group: 'Creator & Showcase',
  },
  {
    key: 'showDigitalProducts',
    label: 'Digital Products & PDFs',
    description: 'Display downloadable PDFs, templates, courses, and paid digital files.',
    group: 'Creator & Showcase',
  },
  {
    key: 'showPortfolio',
    label: 'Work Portfolio Showcase',
    description: 'Show your portfolio projects, case studies, and quick portfolio links.',
    group: 'Creator & Showcase',
  },
  {
    key: 'showConsultations',
    label: '1:1 Consultations & Bookings',
    description: 'Allow visitors to browse and book 1:1 consultation or appointment slots.',
    group: 'Creator & Showcase',
  },
  {
    key: 'showEvents',
    label: 'Events & Workshops',
    description: 'Display upcoming live sessions, webinars, and ticket registration cards.',
    group: 'Creator & Showcase',
  },
  {
    key: 'showRateCard',
    label: 'Digital Rate Card & Menu',
    description: 'Show your service price list, menu items, or sponsorship rate card.',
    group: 'Creator & Showcase',
  },
  {
    key: 'showPasses',
    label: 'Membership Passes Card',
    description: 'Show prepaid visit packs, punch passes, and recurring membership plans.',
    group: 'Growth & Trust',
  },
  {
    key: 'showReviews',
    label: 'Customer Reviews & Trust',
    description: 'Show star ratings, verified text/voice/video reviews, and review submission.',
    group: 'Growth & Trust',
  },
  {
    key: 'showVipClub',
    label: 'VIP Offer Club Signup',
    description: 'Opt-in WhatsApp VIP club signup card for direct deals and updates.',
    group: 'Growth & Trust',
  },
];

export const ALL_SECTIONS_ENABLED: Required<EnabledSectionsConfig> = {
  showBioLinks: true,
  showCatalog: true,
  showCollections: true,
  showOffers: true,
  showReelFinder: true,
  showAffiliate: true,
  showDigitalProducts: true,
  showPortfolio: true,
  showConsultations: true,
  showEvents: true,
  showRateCard: true,
  showPasses: true,
  showReviews: true,
  showVipClub: true,
};

const SECTION_TO_MODULE_ID: Record<EnabledSectionKey, string> = {
  showBioLinks: 'bio',
  showCatalog: 'storefront',
  showCollections: 'storefront',
  showOffers: 'offers',
  showReelFinder: 'reel_finder',
  showAffiliate: 'affiliate',
  showDigitalProducts: 'digital_products',
  showPortfolio: 'portfolio',
  showConsultations: 'bookings',
  showEvents: 'events',
  showRateCard: 'rate_card',
  showPasses: 'membership_passes',
  showReviews: 'reviews',
  showVipClub: 'vip_club',
};

/**
 * Resolves whether a public page section should render.
 * - If `business.enabledModules` array is present, strictly gates sections by enabled module allowlist.
 * - Opt-in widgets (`showReelFinder`, `showAffiliate`, `showVipClub`) strictly default to `false`
 *   and render ONLY when `business.enabledSections[key] === true`.
 * - Legacy profiles without `enabledModules` preserve backward compatibility.
 */
export function isSectionVisible(
  business: BusinessProfile | null | undefined,
  key: EnabledSectionKey
): boolean {
  if (business?.publicPageConfig) {
    const reqMod = SECTION_TO_MODULE_ID[key];
    if (Array.isArray(business.enabledModules) && !business.enabledModules.includes(reqMod)) {
      return false;
    }
    if (business.publicPageConfig.mode === 'bio_selected') {
      if (key === 'showBioLinks') {
        return !Array.isArray(business.enabledModules) || business.enabledModules.includes('bio');
      }
      const allowedBio = Array.isArray(business.publicPageConfig.bioModules)
        ? business.publicPageConfig.bioModules
        : [];
      return allowedBio.includes(reqMod) && business.enabledSections?.[key] !== false;
    }
    if (business.publicPageConfig.mode === 'single_module') {
      const selected = business.publicPageConfig.selectedSingleModule;
      if (!selected) return false;
      if (selected === 'storefront') {
        if (key === 'showCatalog' || key === 'showCollections') return true;
        if (key === 'showReviews') {
          return Array.isArray(business.enabledModules)
            ? business.enabledModules.includes('reviews') && business.enabledSections?.showReviews !== false
            : business.enabledSections?.showReviews !== false;
        }
        return false;
      }
      return reqMod === selected;
    }
  }

  if (Array.isArray(business?.enabledModules)) {
    const reqMod = SECTION_TO_MODULE_ID[key];
    if (!business.enabledModules.includes(reqMod)) {
      return false;
    }
    if (business.enabledSections && business.enabledSections[key] === false) {
      return false;
    }
    return true;
  }
  if (OPT_IN_SECTION_KEYS.has(key)) {
    return business?.enabledSections?.[key] === true;
  }
  if (!business?.enabledSections) return true;
  return business.enabledSections[key] !== false;
}

/**
 * Returns a complete map of all 14 public visibility switches with safe defaults.
 */
export function resolveEnabledSections(
  business: BusinessProfile | null | undefined
): Required<EnabledSectionsConfig> {
  if (Array.isArray(business?.enabledModules)) {
    return {
      showBioLinks: isSectionVisible(business, 'showBioLinks'),
      showCatalog: isSectionVisible(business, 'showCatalog'),
      showCollections: isSectionVisible(business, 'showCollections'),
      showOffers: isSectionVisible(business, 'showOffers'),
      showReelFinder: isSectionVisible(business, 'showReelFinder'),
      showAffiliate: isSectionVisible(business, 'showAffiliate'),
      showDigitalProducts: isSectionVisible(business, 'showDigitalProducts'),
      showPortfolio: isSectionVisible(business, 'showPortfolio'),
      showConsultations: isSectionVisible(business, 'showConsultations'),
      showEvents: isSectionVisible(business, 'showEvents'),
      showRateCard: isSectionVisible(business, 'showRateCard'),
      showPasses: isSectionVisible(business, 'showPasses'),
      showReviews: isSectionVisible(business, 'showReviews'),
      showVipClub: isSectionVisible(business, 'showVipClub'),
    };
  }
  const raw = business?.enabledSections || {};
  return {
    showBioLinks: raw.showBioLinks !== false,
    showCatalog: raw.showCatalog !== false,
    showCollections: raw.showCollections !== false,
    showOffers: raw.showOffers !== false,
    showReelFinder: raw.showReelFinder === true,
    showAffiliate: raw.showAffiliate === true,
    showDigitalProducts: raw.showDigitalProducts !== false,
    showPortfolio: raw.showPortfolio !== false,
    showConsultations: raw.showConsultations !== false,
    showEvents: raw.showEvents !== false,
    showRateCard: raw.showRateCard !== false,
    showPasses: raw.showPasses !== false,
    showReviews: raw.showReviews !== false,
    showVipClub: raw.showVipClub === true,
  };
}

export function countVisibleSections(
  business: BusinessProfile | null | undefined
): number {
  const resolved = resolveEnabledSections(business);
  return Object.values(resolved).filter(Boolean).length;
}

/**
 * Resolves custom section order for Unified Smart Page while safely preserving
 * backward compatibility with businesses that haven't customized sectionOrder yet.
 */
export function resolveSectionOrder(
  business: BusinessProfile | null | undefined
): UnifiedSectionKey[] {
  const validSet = new Set<UnifiedSectionKey>(DEFAULT_SECTION_ORDER);
  const raw = Array.isArray(business?.sectionOrder) ? business!.sectionOrder : [];
  const deduped: UnifiedSectionKey[] = [];
  for (const key of raw) {
    if (validSet.has(key) && !deduped.includes(key)) {
      deduped.push(key);
    }
  }
  for (const defKey of DEFAULT_SECTION_ORDER) {
    if (!deduped.includes(defKey)) {
      deduped.push(defKey);
    }
  }
  return deduped;
}

export interface SingleFocusDetectionResult {
  targetView:
    | 'store'
    | 'bio'
    | 'portfolio'
    | 'consultations'
    | 'events'
    | 'quotes'
    | 'reviews'
    | 'recommendations'
    | 'offers'
    | 'reels'
    | 'vip'
    | 'stamp'
    | 'hub'
    | 'passes'
    | 'form'
    | 'menu';
  label: string;
  digitalOnly?: boolean;
}

/**
 * Detects whether a business in `single_focus` mode has effectively enabled ONLY ONE module
 * (either via enabledSections narrowing OR via active module flags), so its main public URL
 * renders that single module full-screen with zero extra storefront clutter.
 */
export function detectSingleFocusModule(
  business: BusinessProfile | null | undefined
): SingleFocusDetectionResult | null {
  if (!business) return null;

  if (business.publicPageConfig?.mode === 'single_module' && business.publicPageConfig.selectedSingleModule) {
    const sel = business.publicPageConfig.selectedSingleModule;
    const singleMap: Record<string, SingleFocusDetectionResult> = {
      bio: { targetView: 'bio', label: 'Bio Links' },
      storefront: { targetView: 'store', label: 'WhatsApp Store', digitalOnly: false },
      digital_products: { targetView: 'store', label: 'Digital PDFs & Downloads', digitalOnly: true },
      rate_card: { targetView: 'menu', label: 'QR Menu / Rate Card' },
      offers: { targetView: 'offers', label: 'Offers & Counter Passes' },
      stamp_card: { targetView: 'stamp', label: 'Loyalty Stamp Card' },
      counter_hub: { targetView: 'hub', label: '1-Scan Counter Hub' },
      reel_finder: { targetView: 'reels', label: 'Reel #Code Finder' },
      vip_club: { targetView: 'vip', label: 'VIP WhatsApp Club' },
      membership_passes: { targetView: 'passes', label: 'Membership Passes' },
      forms: { targetView: 'form', label: 'Enquiry Forms' },
      bookings: { targetView: 'consultations', label: '1:1 Bookings' },
      events: { targetView: 'events', label: 'Events & Tickets' },
      portfolio: { targetView: 'portfolio', label: 'Work Portfolio' },
      quotes: { targetView: 'quotes', label: 'Custom Quotes' },
      affiliate: { targetView: 'recommendations', label: 'Affiliate Picks' },
      reviews: { targetView: 'reviews', label: 'Customer Reviews' },
      wedding: { targetView: 'store', label: 'Wedding Invite' },
      real_estate: { targetView: 'store', label: 'Real Estate' },
      leader_trust: { targetView: 'store', label: 'Leader / Trust' },
      printing_agency: { targetView: 'store', label: 'Printing Agency' },
      restaurant: { targetView: 'store', label: 'Restaurant QR Menu' },
      coaching: { targetView: 'store', label: 'Coaching & PDFs' },
    };
    if (singleMap[sel]) {
      return singleMap[sel];
    }
  }

  const isCreator = isCreatorProfile(business);
  const modules = business.modules || {};

  // 1. Check if owner explicitly narrowed visible public sections to a single section
  if (business.enabledSections) {
    const resolved = resolveEnabledSections(business);
    const activeSectionKeys = (Object.keys(resolved) as EnabledSectionKey[]).filter(
      (k) => resolved[k]
    );
    if (activeSectionKeys.length === 1) {
      const only = activeSectionKeys[0];
      switch (only) {
        case 'showBioLinks':
          if (!isCreator || isCreatorModuleEnabled(business, 'universal_links')) {
            return { targetView: 'bio', label: 'Bio Links' };
          }
          break;
        case 'showOffers':
          return { targetView: 'offers', label: 'Offers & Gift Passes' };
        case 'showDigitalProducts':
          return { targetView: 'store', label: 'Digital Products', digitalOnly: true };
        case 'showPortfolio':
          return { targetView: 'portfolio', label: 'Portfolio Showcase' };
        case 'showConsultations':
          return { targetView: 'consultations', label: '1:1 Consultations' };
        case 'showEvents':
          return { targetView: 'events', label: 'Events & Workshops' };
        case 'showReviews':
          return { targetView: 'reviews', label: 'Customer Reviews' };
        case 'showAffiliate':
          return { targetView: 'recommendations', label: 'Affiliate & Recommended Gear' };
        case 'showVipClub':
          return { targetView: 'vip', label: 'VIP Offer Club' };
        case 'showRateCard':
          return { targetView: 'menu', label: 'QR Menu / Rate Card' };
        case 'showPasses':
          return { targetView: 'passes', label: 'Membership Passes' };
        case 'showReelFinder':
          return { targetView: 'reels', label: 'Reel Code Finder' };
        case 'showCatalog':
          return { targetView: 'store', label: 'Product Catalog' };
      }
    }
  }

  // 2. Check active module flags (only count explicitly enabled modules)
  const activeCandidates: SingleFocusDetectionResult[] = [];

  const hasCatalog =
    !isCreator &&
    isSectionVisible(business, 'showCatalog') &&
    Boolean(
      modules.products ||
        modules.menu ||
        modules.services ||
        modules.rooms ||
        modules.vehicles ||
        modules.cart_ordering ||
        modules.table_delivery ||
        modules.catalog
    );
  if (hasCatalog) {
    activeCandidates.push({ targetView: 'store', label: 'Storefront Catalog' });
  }

  const hasDigital =
    isSectionVisible(business, 'showDigitalProducts') &&
    Boolean(modules.digital_products || modules.digitalProducts);
  if (hasDigital) {
    activeCandidates.push({
      targetView: 'store',
      label: 'Digital Products',
      digitalOnly: !hasCatalog,
    });
  }

  const hasBio =
    isSectionVisible(business, 'showBioLinks') &&
    (isCreator
      ? isCreatorModuleEnabled(business, 'universal_links')
      : Boolean(modules.universal_links || modules.bio_links || modules.biolink));
  if (hasBio) {
    activeCandidates.push({ targetView: 'bio', label: 'Bio Links' });
  }

  if (modules.stamp_card === true) {
    activeCandidates.push({ targetView: 'stamp', label: 'Digital Stamp Card' });
  }
  if (modules.counter_hub === true) {
    activeCandidates.push({ targetView: 'hub', label: 'Smart Counter Hub' });
  }
  if (modules.reel_finder === true) {
    activeCandidates.push({ targetView: 'reels', label: 'Reel Code Finder' });
  }
  if (modules.membership_passes === true) {
    activeCandidates.push({ targetView: 'passes', label: 'Membership Passes' });
  }
  if (modules.custom_forms === true) {
    activeCandidates.push({ targetView: 'form', label: 'Custom Enquiry Form' });
  }
  if (modules.rate_card === true) {
    activeCandidates.push({ targetView: 'menu', label: 'Digital Rate Card' });
  }
  if (modules.vip_club === true && isSectionVisible(business, 'showVipClub')) {
    activeCandidates.push({ targetView: 'vip', label: 'VIP Offer Club' });
  }
  if (
    (modules.offers === true || modules.offers_promotions === true) &&
    isSectionVisible(business, 'showOffers')
  ) {
    activeCandidates.push({ targetView: 'offers', label: 'Offers & Gift Passes' });
  }

  const hasPortfolio =
    isSectionVisible(business, 'showPortfolio') &&
    (isCreator
      ? isCreatorModuleEnabled(business, 'portfolio')
      : Boolean(modules.work_portfolio || modules.portfolio));
  if (hasPortfolio) {
    activeCandidates.push({ targetView: 'portfolio', label: 'Portfolio Showcase' });
  }

  const hasConsultations =
    isSectionVisible(business, 'showConsultations') &&
    (isCreator
      ? isCreatorModuleEnabled(business, 'booking_appointments')
      : Boolean(modules.booking_appointments));
  if (hasConsultations) {
    activeCandidates.push({ targetView: 'consultations', label: '1:1 Consultations' });
  }

  const hasEvents =
    isSectionVisible(business, 'showEvents') &&
    (isCreator
      ? isCreatorModuleEnabled(business, 'events_tickets')
      : Boolean(modules.events_tickets || modules.events_ticketing));
  if (hasEvents) {
    activeCandidates.push({ targetView: 'events', label: 'Events & Workshops' });
  }

  const hasQuotes = isCreator
    ? isCreatorModuleEnabled(business, 'custom_quotes')
    : Boolean(modules.custom_quotes);
  if (hasQuotes) {
    activeCandidates.push({ targetView: 'quotes', label: 'Custom Quotes' });
  }

  const hasAffiliate =
    isSectionVisible(business, 'showAffiliate') &&
    (isCreator
      ? isCreatorModuleEnabled(business, 'affiliate_products')
      : Boolean(modules.affiliate_products));
  if (hasAffiliate) {
    activeCandidates.push({ targetView: 'recommendations', label: 'Affiliate Gear' });
  }

  if (activeCandidates.length === 1) {
    return activeCandidates[0];
  }

  return null;
}
