import type {
  BusinessProfile,
  EnabledSectionsConfig,
  PublicPageDisplayConfig,
} from '../types';
import { getIntentMetadata, normalizeIntent, resolveEnabledModuleIds } from './intentRouting';
import { isCreatorProfile } from './profileHelper';

export type CanonicalPublicTargetView =
  | 'store'
  | 'bio'
  | 'portfolio'
  | 'card'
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

export interface PublicModuleOption {
  id: string;
  label: string;
  shortTag: string;
  description: string;
  singleTargetView: CanonicalPublicTargetView;
  canEmbedInBio: boolean;
  bioSummary: string;
}

const SINGLE_VIEW_BY_MODULE_ID: Record<string, CanonicalPublicTargetView> = {
  bio: 'bio',
  storefront: 'store',
  rate_card: 'menu',
  digital_products: 'store',
  wedding: 'store',
  real_estate: 'store',
  leader_trust: 'store',
  printing_agency: 'store',
  restaurant: 'store',
  coaching: 'store',
  offers: 'offers',
  stamp_card: 'stamp',
  counter_hub: 'hub',
  reel_finder: 'reels',
  vip_club: 'vip',
  membership_passes: 'passes',
  forms: 'form',
  bookings: 'consultations',
  events: 'events',
  portfolio: 'portfolio',
  quotes: 'quotes',
  affiliate: 'recommendations',
  reviews: 'reviews',
};

const BIO_EMBED_DESCRIPTION_BY_MODULE: Record<string, string> = {
  storefront: 'Show a live Product Catalog preview card & shopping button inside your Bio page',
  digital_products: 'Show your Digital PDFs & instant download cards inside your Bio page',
  rate_card: 'Show your QR Menu / Service Rate Card preview inside your Bio page',
  offers: 'Show your Active Offers & Gift Passes inside your Bio page',
  membership_passes: 'Show your Membership Passes & visit packs inside your Bio page',
  bookings: 'Show your 1:1 Booking / Appointment slot card inside your Bio page',
  portfolio: 'Show your Work Portfolio showcase card inside your Bio page',
  reel_finder: 'Show the #Code Reel Search bar on your Bio page',
  affiliate: 'Show your Affiliate Picks / Recommended Gear cards on your Bio page',
  vip_club: 'Show the VIP WhatsApp Offer Club signup box on your Bio page',
  events: 'Show your upcoming Events & Workshops card on your Bio page',
  quotes: 'Show a Custom Project Quote request card on your Bio page',
  reviews: 'Show Customer Reviews & Ratings card on your Bio page',
  stamp_card: 'Show your Digital Loyalty Stamp Card widget on your Bio page',
  counter_hub: 'Show your Smart Counter Hub actions on your Bio page',
  forms: 'Show your Custom Enquiry Form link card on your Bio page',
};

/**
 * Modules that cannot be meaningfully embedded as sub-cards (e.g., `bio` itself is the container).
 */
const NON_BIO_CHILD_MODULES = new Set([
  'bio',
  'customers',
  'wedding',
  'real_estate',
  'leader_trust',
  'printing_agency',
  'restaurant',
  'coaching',
]);

export function mapModuleIdToSingleTargetView(moduleId: string): CanonicalPublicTargetView {
  const norm = normalizeIntent(moduleId) || moduleId;
  return SINGLE_VIEW_BY_MODULE_ID[norm] || 'store';
}

export function getPublicModuleOptionsForBusiness(
  business: BusinessProfile | null | undefined
): PublicModuleOption[] {
  const enabledIds = resolveEnabledModuleIds(business);
  const options: PublicModuleOption[] = [];

  for (const modId of enabledIds) {
    const meta = getIntentMetadata(modId);
    const label = meta?.label || modId;
    options.push({
      id: modId,
      label,
      shortTag: meta?.shortTag || label,
      description: meta?.description || '',
      singleTargetView: mapModuleIdToSingleTargetView(modId),
      canEmbedInBio: !NON_BIO_CHILD_MODULES.has(modId),
      bioSummary:
        BIO_EMBED_DESCRIPTION_BY_MODULE[modId] ||
        `Show ${label} section inside your Bio page`,
    });
  }

  return options;
}

/**
 * Infers the effective `PublicPageDisplayConfig` for a business while preserving
 * full backward compatibility with legacy profiles that predate `publicPageConfig`.
 */
export function resolvePublicPageConfig(
  business: BusinessProfile | null | undefined
): PublicPageDisplayConfig {
  if (!business) {
    return {
      mode: 'single_module',
      selectedSingleModule: 'bio',
      bioModules: [],
    };
  }

  const enabledIds = resolveEnabledModuleIds(business);
  const enabledSet = new Set(enabledIds);

  if (business.publicPageConfig && (business.publicPageConfig.mode === 'single_module' || business.publicPageConfig.mode === 'bio_selected')) {
    const rawSingle = normalizeIntent(business.publicPageConfig.selectedSingleModule) || business.publicPageConfig.selectedSingleModule;
    const validSingle =
      rawSingle && enabledSet.has(rawSingle)
        ? rawSingle
        : enabledIds[0] || (isCreatorProfile(business) ? 'bio' : 'storefront');

    const validBioModules = Array.isArray(business.publicPageConfig.bioModules)
      ? Array.from(
          new Set(
            business.publicPageConfig.bioModules
              .map((m) => normalizeIntent(m) || m)
              .filter((m) => Boolean(m) && enabledSet.has(m) && !NON_BIO_CHILD_MODULES.has(m))
          )
        )
      : [];

    // Ensure 'bio' mode only stays in bio_selected if 'bio' is still enabled in workspace
    if (business.publicPageConfig.mode === 'bio_selected' && !enabledSet.has('bio')) {
      return {
        mode: 'single_module',
        selectedSingleModule: validSingle,
        bioModules: [],
      };
    }

    return {
      mode: business.publicPageConfig.mode,
      selectedSingleModule: validSingle,
      bioModules: validBioModules,
      updatedAt: business.publicPageConfig.updatedAt,
    };
  }

  // Legacy inference (no `publicPageConfig` saved yet)
  const rawTheme = (business.bioTheme || {}) as Record<string, any>;
  const isCreator = isCreatorProfile(business);
  const isBioRoot =
    enabledSet.has('bio') &&
    (business.primaryDestination === 'biolink' ||
      (!business.specializedTemplate &&
        (enabledIds.length === 1 && enabledIds[0] === 'bio')) ||
      (isCreator && !business.primaryDestination && !enabledSet.has('portfolio')));

  const inferredBioModules: string[] = [];
  if ((rawTheme.showStoreLink === true || business.showStoreOnBio === true) && enabledSet.has('storefront')) {
    inferredBioModules.push('storefront');
  }
  if ((rawTheme.showPortfolioLink === true || business.showPortfolioOnBio === true) && enabledSet.has('portfolio')) {
    inferredBioModules.push('portfolio');
  }
  if ((rawTheme.showOffersCard === true || business.showOffersOnBio === true) && enabledSet.has('offers')) {
    inferredBioModules.push('offers');
  }
  if ((rawTheme.showOffersCard === true || business.showOffersOnBio === true) && enabledSet.has('membership_passes')) {
    inferredBioModules.push('membership_passes');
  }
  if (rawTheme.showServicesCard === true || business.showServicesOnBio === true) {
    if (enabledSet.has('digital_products')) inferredBioModules.push('digital_products');
    if (enabledSet.has('rate_card')) inferredBioModules.push('rate_card');
    if (enabledSet.has('bookings')) inferredBioModules.push('bookings');
  }
  if (business.enabledSections?.showReelFinder === true && enabledSet.has('reel_finder')) {
    inferredBioModules.push('reel_finder');
  }
  if (business.enabledSections?.showAffiliate === true && enabledSet.has('affiliate')) {
    inferredBioModules.push('affiliate');
  }
  if (business.enabledSections?.showVipClub === true && enabledSet.has('vip_club')) {
    inferredBioModules.push('vip_club');
  }

  if (isBioRoot && inferredBioModules.length > 0) {
    return {
      mode: 'bio_selected',
      selectedSingleModule: 'bio',
      bioModules: inferredBioModules,
    };
  }

  // Legacy default primary module for single_module fallback
  let defaultSingle = enabledIds[0] || (isCreator ? 'bio' : 'storefront');
  if (business.specializedTemplate) {
    const tpl = normalizeIntent(business.specializedTemplate);
    if (tpl && enabledSet.has(tpl)) defaultSingle = tpl;
  } else if (business.primaryDestination) {
    const mappedFromDest: Record<string, string> = {
      biolink: 'bio',
      portfolio: 'portfolio',
      store: enabledSet.has('storefront') ? 'storefront' : enabledSet.has('digital_products') ? 'digital_products' : defaultSingle,
      consultations: 'bookings',
      events: 'events',
      quotes: 'quotes',
      reviews: 'reviews',
      recommendations: 'affiliate',
    };
    const cand = mappedFromDest[business.primaryDestination];
    if (cand && enabledSet.has(cand)) defaultSingle = cand;
  } else if (isCreator && enabledSet.has('portfolio')) {
    defaultSingle = 'portfolio';
  }

  return {
    mode: isBioRoot ? 'bio_selected' : 'single_module',
    selectedSingleModule: defaultSingle,
    bioModules: inferredBioModules,
  };
}

/**
 * Authoritative check used by `BioProfileView` and Live Phone Preview:
 * Determines whether a given workspace module ID is allowed to render on the Bio page.
 * - If `business.publicPageConfig` is present: STRICTLY checks `publicPageConfig.bioModules.includes(moduleId)` AND `enabledModules.includes(moduleId)`.
 * - If legacy profile (no `publicPageConfig`): preserves legacy `bioTheme` / `enabledSections` behavior.
 */
export function isModuleVisibleOnBio(
  business: BusinessProfile | null | undefined,
  moduleId: string
): boolean {
  if (!business) return false;
  const norm = normalizeIntent(moduleId) || moduleId;
  const enabledIds = resolveEnabledModuleIds(business);
  if (!enabledIds.includes(norm)) return false;

  if (business.publicPageConfig) {
    if (business.publicPageConfig.mode === 'single_module') {
      // Pure single-focus Bio Links only shows links unless user uses bio_selected
      return false;
    }
    const list = (business.publicPageConfig.bioModules || []).map(
      (m) => normalizeIntent(m) || m
    );
    return list.includes(norm);
  }

  // Legacy fallback for pre-existing profiles
  const rawTheme = (business.bioTheme || {}) as Record<string, any>;
  switch (norm) {
    case 'storefront':
      return rawTheme.showStoreLink === true || business.showStoreOnBio === true;
    case 'portfolio':
      return rawTheme.showPortfolioLink === true || business.showPortfolioOnBio === true;
    case 'offers':
      return rawTheme.showOffersCard === true || business.showOffersOnBio === true;
    case 'membership_passes':
      return (
        (rawTheme.showOffersCard === true || business.showOffersOnBio === true) &&
        business.enabledSections?.showPasses !== false
      );
    case 'digital_products':
    case 'rate_card':
    case 'bookings':
      return rawTheme.showServicesCard === true || business.showServicesOnBio === true;
    case 'reel_finder':
      return business.enabledSections?.showReelFinder === true;
    case 'affiliate':
      return business.enabledSections?.showAffiliate === true;
    case 'vip_club':
      return business.enabledSections?.showVipClub === true;
    default:
      return false;
  }
}

/**
 * Builds the complete atomic Firestore update payload when the user changes
 * their public page display selection in the Dashboard or Bio Links editor.
 * Keeps `publicPageConfig`, `pageMode`, `primaryDestination`, `enabledSections`,
 * `bioTheme` visibility flags, and legacy boolean fields 100% synchronized.
 */
export function buildPublicPageConfigUpdates(
  business: BusinessProfile,
  nextConfig: PublicPageDisplayConfig
): Partial<BusinessProfile> {
  const enabledIds = resolveEnabledModuleIds(business);
  const enabledSet = new Set(enabledIds);

  const sanitizedSingle =
    nextConfig.selectedSingleModule && enabledSet.has(nextConfig.selectedSingleModule)
      ? nextConfig.selectedSingleModule
      : enabledIds[0] || (isCreatorProfile(business) ? 'bio' : 'storefront');

  const sanitizedBioModules = Array.from(
    new Set(
      (nextConfig.bioModules || [])
        .map((m) => normalizeIntent(m) || m)
        .filter((m) => Boolean(m) && enabledSet.has(m) && !NON_BIO_CHILD_MODULES.has(m))
    )
  );

  // If user chose `bio_selected` without having `'bio'` in enabledModules, preserve safety
  const effectiveMode: 'single_module' | 'bio_selected' =
    nextConfig.mode === 'bio_selected' && enabledSet.has('bio')
      ? 'bio_selected'
      : nextConfig.mode === 'single_module'
      ? 'single_module'
      : 'single_module';

  const finalConfig: PublicPageDisplayConfig = {
    mode: effectiveMode,
    selectedSingleModule: sanitizedSingle,
    bioModules: effectiveMode === 'bio_selected' ? sanitizedBioModules : [],
    updatedAt: Date.now(),
  };

  const bioSet = new Set(finalConfig.bioModules || []);

  const showStore = effectiveMode === 'bio_selected' && bioSet.has('storefront');
  const showPortfolio = effectiveMode === 'bio_selected' && bioSet.has('portfolio');
  const showOffers = effectiveMode === 'bio_selected' && bioSet.has('offers');
  const showPasses = effectiveMode === 'bio_selected' && bioSet.has('membership_passes');
  const showDigital = effectiveMode === 'bio_selected' && bioSet.has('digital_products');
  const showRateCard = effectiveMode === 'bio_selected' && bioSet.has('rate_card');
  const showBookings = effectiveMode === 'bio_selected' && bioSet.has('bookings');
  const showServices = showDigital || showRateCard || showBookings;
  const showReelFinder = effectiveMode === 'bio_selected' && bioSet.has('reel_finder');
  const showAffiliate = effectiveMode === 'bio_selected' && bioSet.has('affiliate');
  const showVipClub = effectiveMode === 'bio_selected' && bioSet.has('vip_club');
  const showEvents = effectiveMode === 'bio_selected' && bioSet.has('events');
  const showReviews = effectiveMode === 'bio_selected' && bioSet.has('reviews');

  const isSingleFocus = effectiveMode === 'single_module';

  // Compute primaryDestination cleanly for legacy helpers
  const destMap: Record<string, BusinessProfile['primaryDestination']> = {
    bio: 'biolink',
    portfolio: 'portfolio',
    storefront: 'store',
    digital_products: 'store',
    bookings: 'consultations',
    events: 'events',
    quotes: 'quotes',
    reviews: 'reviews',
    affiliate: 'recommendations',
  };
  const nextPrimaryDest: BusinessProfile['primaryDestination'] =
    effectiveMode === 'bio_selected'
      ? 'biolink'
      : destMap[sanitizedSingle] || business.primaryDestination || 'store';

  const singleSelectedSet = new Set(isSingleFocus ? [sanitizedSingle] : ['bio', ...sanitizedBioModules]);

  const nextEnabledSections: EnabledSectionsConfig = {
    ...(business.enabledSections || {}),
    showBioLinks: effectiveMode === 'bio_selected' || sanitizedSingle === 'bio',
    showCatalog: isSingleFocus ? sanitizedSingle === 'storefront' : showStore,
    showCollections: isSingleFocus ? sanitizedSingle === 'storefront' : showStore,
    showDigitalProducts: isSingleFocus ? sanitizedSingle === 'digital_products' : showDigital,
    showPortfolio: isSingleFocus ? sanitizedSingle === 'portfolio' : showPortfolio,
    showOffers: isSingleFocus ? sanitizedSingle === 'offers' : showOffers,
    showPasses: isSingleFocus ? sanitizedSingle === 'membership_passes' : showPasses,
    showRateCard: isSingleFocus ? sanitizedSingle === 'rate_card' : showRateCard,
    showConsultations: isSingleFocus ? sanitizedSingle === 'bookings' : showBookings,
    showEvents: isSingleFocus ? sanitizedSingle === 'events' : showEvents,
    showReelFinder: isSingleFocus ? sanitizedSingle === 'reel_finder' : showReelFinder,
    showAffiliate: isSingleFocus ? sanitizedSingle === 'affiliate' : showAffiliate,
    showVipClub: isSingleFocus ? sanitizedSingle === 'vip_club' : showVipClub,
    showReviews: isSingleFocus ? sanitizedSingle === 'reviews' : showReviews,
  };

  // Ensure enabledModules & creatorModulesConfig/modules stay intact so dashboard editing never vanishes
  const nextBioTheme = {
    ...(business.bioTheme || {}),
    showStoreLink: showStore,
    showPortfolioLink: showPortfolio,
    showOffersCard: showOffers || showPasses,
    showServicesCard: showServices,
  };

  // Also ensure any published creator module used in single_module/bio_selected is marked published
  const existingCreatorCfg = business.creatorModulesConfig || business.moduleStates || {};
  const nextCreatorCfg = { ...existingCreatorCfg };
  const now = Date.now();
  const creatorKeyForIntent: Record<string, keyof NonNullable<BusinessProfile['creatorModulesConfig']>> = {
    bio: 'universal_links',
    portfolio: 'portfolio',
    digital_products: 'digital_products',
    bookings: 'booking_appointments',
    quotes: 'custom_quotes',
    events: 'events_tickets',
    reviews: 'reviews',
    affiliate: 'affiliate_products',
  };
  for (const activeId of Array.from(singleSelectedSet)) {
    const ck = creatorKeyForIntent[activeId];
    if (ck) {
      nextCreatorCfg[ck] = {
        ...(nextCreatorCfg[ck] || {}),
        enabled: true,
        published: true,
        updatedAt: now,
      };
    }
  }

  return {
    publicPageConfig: finalConfig,
    pageMode: isSingleFocus ? 'single_focus' : 'unified',
    primaryDestination: nextPrimaryDest,
    enabledSections: nextEnabledSections,
    bioTheme: nextBioTheme,
    showStoreOnBio: showStore,
    showPortfolioOnBio: showPortfolio,
    showOffersOnBio: showOffers || showPasses,
    showServicesOnBio: showServices,
    creatorModulesConfig: nextCreatorCfg,
    moduleStates: nextCreatorCfg,
  };
}
