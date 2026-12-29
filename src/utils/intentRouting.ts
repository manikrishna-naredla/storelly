import type {
  BusinessModuleConfig,
  BusinessProfile,
  BusinessType,
  CreatorModulesConfig,
  CreatorModuleState,
  EnabledSectionsConfig,
  ProfileType,
  PublicPageDisplayConfig,
} from '../types';
import type { SpecializedTemplateId } from '../types/specializedTemplates';
import type { DashboardTab } from '../components/dashboard/Sidebar';

export const PENDING_INTENT_STORAGE_KEY = 'pagebee_pending_intent';
export const PENDING_VERTICAL_STORAGE_KEY = 'pagebee_pending_vertical';

export function persistPendingVertical(vertical: BusinessType | string | null | undefined): void {
  if (typeof window === 'undefined') return;
  try {
    if (vertical && String(vertical).trim()) {
      sessionStorage.setItem(PENDING_VERTICAL_STORAGE_KEY, String(vertical).trim());
    } else {
      sessionStorage.removeItem(PENDING_VERTICAL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage issues
  }
}

export function getPendingVertical(): BusinessType | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = sessionStorage.getItem(PENDING_VERTICAL_STORAGE_KEY);
    return val ? (val as BusinessType) : null;
  } catch {
    return null;
  }
}

export function clearPendingVertical(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PENDING_VERTICAL_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

export type StarterPathId = 'creator_coach' | 'shop_brand' | 'freelancer_pro';

export interface IntentMetadata {
  intent: string;
  label: string;
  shortTag: string;
  sidebarLabel: string;
  description: string;
  tab: DashboardTab;
  starterPath: StarterPathId;
  profileType: ProfileType;
  defaultBusinessType?: BusinessType;
  moduleKeys: (keyof BusinessModuleConfig)[];
  creatorModuleKey?:
    | 'universal_links'
    | 'portfolio'
    | 'digital_products'
    | 'booking_appointments'
    | 'custom_quotes'
    | 'events_tickets'
    | 'reviews'
    | 'affiliate_products';
  enabledSectionKey?: keyof EnabledSectionsConfig;
  secondarySectionKeys?: (keyof EnabledSectionsConfig)[];
  primaryDestination?: BusinessProfile['primaryDestination'];
  specializedTemplate?: SpecializedTemplateId;
  marketPresetId?:
    | 'weddings_functions'
    | 'real_estate'
    | 'printing_agency'
    | 'hotel_restaurant_dhaba'
    | 'college_coaching_teacher'
    | 'local_leader_trust_temple';
  badge?: string;
}

const ALL_MODULES_FALSE: BusinessModuleConfig = {
  products: false,
  services: false,
  menu: false,
  rooms: false,
  vehicles: false,
  cart_ordering: false,
  table_delivery: false,
  booking_appointments: false,
  stay_booking: false,
  rental_booking: false,
  inquiries: false,
  reviews: false,
  offers: false,
  offers_promotions: false,
  digital_card: false,
  inventory_tracking: false,
  digital_products: false,
  digitalProducts: false,
  universal_links: false,
  bio_links: false,
  biolink: false,
  work_portfolio: false,
  portfolio: false,
  affiliate_products: false,
  recommendations: false,
  custom_quotes: false,
  events_tickets: false,
  events_ticketing: false,
  rate_card: false,
  membership_passes: false,
  custom_forms: false,
  stamp_card: false,
  counter_hub: false,
  reel_finder: false,
  vip_club: false,
  analytics: true,
};

const ALL_SECTIONS_FALSE: EnabledSectionsConfig = {
  showBioLinks: false,
  showCatalog: false,
  showCollections: false,
  showOffers: false,
  showReelFinder: false,
  showAffiliate: false,
  showDigitalProducts: false,
  showPortfolio: false,
  showConsultations: false,
  showEvents: false,
  showRateCard: false,
  showPasses: false,
  showReviews: false,
  showVipClub: false,
};

const INTENT_MAP: Record<string, IntentMetadata> = {
  bio: {
    intent: 'bio',
    label: 'Bio Links',
    shortTag: 'Bio Links',
    sidebarLabel: 'My Bio Links',
    description: 'Share all your social links, WhatsApp, and key buttons on one mobile link-in-bio page.',
    tab: 'biolink',
    starterPath: 'creator_coach',
    profileType: 'creator',
    defaultBusinessType: 'digital_creator',
    moduleKeys: ['universal_links'],
    creatorModuleKey: 'universal_links',
    enabledSectionKey: 'showBioLinks',
    primaryDestination: 'biolink',
    badge: '@link',
  },
  storefront: {
    intent: 'storefront',
    label: 'WhatsApp Store',
    shortTag: 'WhatsApp Store',
    sidebarLabel: 'My Store & Products',
    description: 'List products or services with cart checkout and direct WhatsApp orders.',
    tab: 'catalog',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    defaultBusinessType: 'retail',
    moduleKeys: ['products', 'cart_ordering'],
    enabledSectionKey: 'showCatalog',
    secondarySectionKeys: ['showCollections'],
    primaryDestination: 'store',
  },
  rate_card: {
    intent: 'rate_card',
    label: 'QR Menu / Rate Card',
    shortTag: 'Rate Card',
    sidebarLabel: 'QR Menu & Rate Card',
    description: 'Publish a clean scannable service price list or menu with instant WhatsApp enquiry.',
    tab: 'rate_card',
    starterPath: 'freelancer_pro',
    profileType: 'vendor',
    defaultBusinessType: 'services',
    moduleKeys: ['rate_card'],
    enabledSectionKey: 'showRateCard',
    primaryDestination: 'store',
    badge: '/menu',
  },
  digital_products: {
    intent: 'digital_products',
    label: 'Digital PDFs',
    shortTag: 'Digital PDFs',
    sidebarLabel: 'Digital PDFs & Files',
    description: 'Sell or distribute paid and free PDFs, templates, courses, and digital downloads.',
    tab: 'catalog',
    starterPath: 'creator_coach',
    profileType: 'creator',
    defaultBusinessType: 'digital_creator',
    moduleKeys: ['digital_products'],
    creatorModuleKey: 'digital_products',
    enabledSectionKey: 'showDigitalProducts',
    primaryDestination: 'store',
    badge: 'PDFs',
  },
  wedding: {
    intent: 'wedding',
    label: 'Wedding Invite',
    shortTag: 'Wedding Invite',
    sidebarLabel: 'Wedding Editor',
    description: 'Create a digital wedding or family function invite with venue map, schedule, and free RSVP.',
    tab: 'overview',
    starterPath: 'creator_coach',
    profileType: 'creator',
    defaultBusinessType: 'custom',
    moduleKeys: [],
    primaryDestination: 'store',
    specializedTemplate: 'wedding',
    marketPresetId: 'weddings_functions',
    badge: 'RSVP',
  },
  real_estate: {
    intent: 'real_estate',
    label: 'Real Estate',
    shortTag: 'Real Estate',
    sidebarLabel: 'Property Editor',
    description: 'Showcase properties with pricing, Sq.Ft specs, map pin, and free site visit leads.',
    tab: 'overview',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    defaultBusinessType: 'real_estate',
    moduleKeys: ['inquiries'],
    primaryDestination: 'store',
    specializedTemplate: 'real_estate',
    marketPresetId: 'real_estate',
    badge: 'Site Visit',
  },
  leader_trust: {
    intent: 'leader_trust',
    label: 'Leader / Trust',
    shortTag: 'Leader / Trust',
    sidebarLabel: 'Leader & Trust Editor',
    description: 'Build a public profile for leaders, trusts, or temples with awards, grievance box, and volunteer ID.',
    tab: 'overview',
    starterPath: 'creator_coach',
    profileType: 'creator',
    defaultBusinessType: 'custom',
    moduleKeys: [],
    primaryDestination: 'store',
    specializedTemplate: 'leader_trust',
    marketPresetId: 'local_leader_trust_temple',
    badge: 'Trust ID',
  },
  printing_agency: {
    intent: 'printing_agency',
    label: 'Printing Agency',
    shortTag: 'Printing Agency',
    sidebarLabel: 'Agency Editor',
    description: 'Showcase printing services, capture Get Quote leads, and manage client QR pages.',
    tab: 'overview',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    defaultBusinessType: 'agency',
    moduleKeys: ['inquiries'],
    primaryDestination: 'store',
    specializedTemplate: 'printing_agency',
    marketPresetId: 'printing_agency',
    badge: 'Agency',
  },
  restaurant: {
    intent: 'restaurant',
    label: 'Restaurant QR Menu',
    shortTag: 'QR Menu',
    sidebarLabel: 'QR Menu Editor',
    description: 'Publish a visual food menu with veg/non-veg tags, prices, and table QR codes.',
    tab: 'overview',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    defaultBusinessType: 'restaurant',
    moduleKeys: [],
    primaryDestination: 'store',
    specializedTemplate: 'restaurant',
    marketPresetId: 'hotel_restaurant_dhaba',
    badge: 'Table QR',
  },
  coaching: {
    intent: 'coaching',
    label: 'Coaching & PDFs',
    shortTag: 'Coaching',
    sidebarLabel: 'Coaching Editor',
    description: 'Share free study notes PDFs with student WhatsApp lead capture and class links.',
    tab: 'overview',
    starterPath: 'creator_coach',
    profileType: 'creator',
    defaultBusinessType: 'education',
    moduleKeys: [],
    primaryDestination: 'store',
    specializedTemplate: 'coaching',
    marketPresetId: 'college_coaching_teacher',
    badge: 'Notes',
  },
  offers: {
    intent: 'offers',
    label: 'Offers & Counter Passes',
    shortTag: 'Offers & Passes',
    sidebarLabel: 'Offers & Passes',
    description: 'Publish discount coupons and claimable billing-counter passes for walk-in buyers.',
    tab: 'offers',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['offers', 'offers_promotions'],
    enabledSectionKey: 'showOffers',
    badge: 'QR',
  },
  stamp_card: {
    intent: 'stamp_card',
    label: 'Loyalty Stamp Card',
    shortTag: 'Stamp Card',
    sidebarLabel: 'Stamp Card',
    description: 'Reward repeat visitors with digital loyalty stamps and counter reward codes.',
    tab: 'stamp_card',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['stamp_card'],
    badge: 'Loyalty',
  },
  counter_hub: {
    intent: 'counter_hub',
    label: '1-Scan Counter Hub',
    shortTag: 'Counter Hub',
    sidebarLabel: 'Counter Hub',
    description: 'Put one counter QR standee that connects offers, WhatsApp chat, and Google reviews.',
    tab: 'counter_hub',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['counter_hub'],
    badge: '1-Scan',
  },
  reel_finder: {
    intent: 'reel_finder',
    label: 'Reel #Code Finder',
    shortTag: 'Reel Search',
    sidebarLabel: 'Reel Finder',
    description: 'Let Instagram followers enter #12 from reels to open the matching link or item instantly.',
    tab: 'reel_finder',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['reel_finder'],
    enabledSectionKey: 'showReelFinder',
    badge: '#Code',
  },
  vip_club: {
    intent: 'vip_club',
    label: 'VIP WhatsApp Club',
    shortTag: 'VIP Club',
    sidebarLabel: 'VIP Club',
    description: 'Capture customer WhatsApp numbers on your page for direct drops and festive offers.',
    tab: 'vip_club',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['vip_club'],
    enabledSectionKey: 'showVipClub',
    badge: 'VIP',
  },
  membership_passes: {
    intent: 'membership_passes',
    label: 'Membership Passes',
    shortTag: 'Passes',
    sidebarLabel: 'Membership Passes',
    description: 'Sell visit-based salon, gym, or clinic packs with downloadable QR check-in passes.',
    tab: 'membership_passes',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['membership_passes'],
    enabledSectionKey: 'showPasses',
    badge: 'Check-In',
  },
  forms: {
    intent: 'forms',
    label: 'Enquiry Forms',
    shortTag: 'Enquiry Forms',
    sidebarLabel: 'Enquiry Forms',
    description: 'Create custom intake, collab, or booking enquiry forms synced straight to your leads.',
    tab: 'custom_forms',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['custom_forms', 'inquiries'],
    badge: 'Form',
  },
  bookings: {
    intent: 'bookings',
    label: '1:1 Bookings',
    shortTag: 'Bookings',
    sidebarLabel: '1:1 Bookings',
    description: 'Let clients pick time slots and book 1:1 consultations or appointments.',
    tab: 'bookings',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['booking_appointments'],
    creatorModuleKey: 'booking_appointments',
    enabledSectionKey: 'showConsultations',
    primaryDestination: 'consultations',
  },
  events: {
    intent: 'events',
    label: 'Events & Tickets',
    shortTag: 'Events',
    sidebarLabel: 'Events & Tickets',
    description: 'Host workshops, webinars, or live meetups and issue QR entry tickets.',
    tab: 'events',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['events_tickets', 'events_ticketing'],
    creatorModuleKey: 'events_tickets',
    enabledSectionKey: 'showEvents',
    primaryDestination: 'events',
  },
  portfolio: {
    intent: 'portfolio',
    label: 'Work Portfolio',
    shortTag: 'Portfolio',
    sidebarLabel: 'Work Portfolio',
    description: 'Display completed client projects, case studies, and visual work galleries.',
    tab: 'portfolio',
    starterPath: 'freelancer_pro',
    profileType: 'creator',
    moduleKeys: ['portfolio', 'work_portfolio'],
    creatorModuleKey: 'portfolio',
    enabledSectionKey: 'showPortfolio',
    primaryDestination: 'portfolio',
  },
  quotes: {
    intent: 'quotes',
    label: 'Custom Quotes',
    shortTag: 'Custom Quotes',
    sidebarLabel: 'Custom Quotes',
    description: 'Accept detailed project briefs and send itemized custom quotes to clients.',
    tab: 'quotes',
    starterPath: 'freelancer_pro',
    profileType: 'creator',
    moduleKeys: ['custom_quotes'],
    creatorModuleKey: 'custom_quotes',
    primaryDestination: 'quotes',
  },
  affiliate: {
    intent: 'affiliate',
    label: 'Affiliate Picks',
    shortTag: 'Affiliate',
    sidebarLabel: 'Affiliate Picks',
    description: 'Curate recommended gear, partner links, and discount codes on your public page.',
    tab: 'recommendations',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['affiliate_products', 'recommendations'],
    creatorModuleKey: 'affiliate_products',
    enabledSectionKey: 'showAffiliate',
    primaryDestination: 'recommendations',
  },
  reviews: {
    intent: 'reviews',
    label: 'Customer Reviews',
    shortTag: 'Reviews',
    sidebarLabel: 'Customer Reviews',
    description: 'Collect verified star ratings, text, voice, and video reviews to build buyer trust.',
    tab: 'reviews',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['reviews'],
    creatorModuleKey: 'reviews',
    enabledSectionKey: 'showReviews',
    primaryDestination: 'reviews',
  },
  customers: {
    intent: 'customers',
    label: 'Leads & Enquiries',
    shortTag: 'Leads',
    sidebarLabel: 'Leads & Enquiries',
    description: 'View every enquiry, order contact, and tool lead captured across your public page.',
    tab: 'customers',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['products'],
  },
};

export const PRIMARY_GOAL_INTENTS: string[] = [
  'bio',
  'storefront',
  'portfolio',
  'affiliate',
  'reviews',
  'rate_card',
  'digital_products',
  'bookings',
  'events',
  'quotes',
  'membership_passes',
  'offers',
  'forms',
  'stamp_card',
  'counter_hub',
  'reel_finder',
  'vip_club',
  'wedding',
  'real_estate',
  'leader_trust',
  'printing_agency',
  'restaurant',
  'coaching',
];

export const ADD_MORE_TOOLS_IDS: string[] = [
  'bio',
  'storefront',
  'rate_card',
  'digital_products',
  'offers',
  'stamp_card',
  'counter_hub',
  'reel_finder',
  'vip_club',
  'membership_passes',
  'forms',
  'bookings',
  'events',
  'portfolio',
  'quotes',
  'affiliate',
  'reviews',
];

export function normalizeIntent(rawIntent: string | null | undefined): string | null {
  if (!rawIntent) return null;
  const cleaned = rawIntent.trim().toLowerCase().replace(/-/g, '_');
  if (!cleaned) return null;

  if (cleaned === 'biolink' || cleaned === 'universal_links' || cleaned === 'bio_links' || cleaned === 'links') return 'bio';
  if (cleaned === 'recommendations' || cleaned === 'affiliate_products') return 'affiliate';
  if (cleaned === 'digital' || cleaned === 'pdfs' || cleaned === 'digitalproducts') return 'digital_products';
  if (cleaned === 'store' || cleaned === 'catalog' || cleaned === 'vendor' || cleaned === 'shop' || cleaned === 'products' || cleaned === 'standard_store') return 'storefront';
  if (cleaned === 'standard_creator') return 'bio';
  if (cleaned === 'stamp') return 'stamp_card';
  if (cleaned === 'offer' || cleaned === 'offers_promotions' || cleaned === 'growth') return 'offers';
  if (cleaned === 'menu' || cleaned === 'rates') return 'rate_card';
  if (cleaned === 'form' || cleaned === 'custom_forms') return 'forms';
  if (cleaned === 'consult' || cleaned === 'consultations' || cleaned === 'booking' || cleaned === 'booking_appointments') return 'bookings';
  if (cleaned === 'event' || cleaned === 'events_tickets' || cleaned === 'events_ticketing') return 'events';
  if (cleaned === 'review' || cleaned === 'testimonials' || cleaned === 'voice_reviews') return 'reviews';
  if (cleaned === 'work_portfolio') return 'portfolio';
  if (cleaned === 'quote' || cleaned === 'custom_quotes') return 'quotes';
  if (cleaned === 'hub') return 'counter_hub';
  if (cleaned === 'vip') return 'vip_club';
  if (cleaned === 'reels') return 'reel_finder';
  if (cleaned === 'passes') return 'membership_passes';
  if (cleaned === 'crm' || cleaned === 'leads') return 'customers';
  if (cleaned === 'weddings_functions' || cleaned === 'weddings') return 'wedding';
  if (cleaned === 'local_leader_trust_temple' || cleaned === 'leader') return 'leader_trust';
  if (cleaned === 'hotel_restaurant_dhaba') return 'restaurant';
  if (cleaned === 'college_coaching_teacher') return 'coaching';

  return INTENT_MAP[cleaned] ? cleaned : null;
}

export function getIntentMetadata(rawIntent: string | null | undefined): IntentMetadata | null {
  const normalized = normalizeIntent(rawIntent);
  if (!normalized) return null;
  return INTENT_MAP[normalized] || null;
}

/**
 * Resolves the canonical list of active workspace module IDs for a business.
 * - When `business.enabledModules` is explicitly stored (array), it acts as the strict allowlist.
 * - When `business.enabledModules` is absent (pre-existing legacy documents), infers active tools
 *   conservatively from legacy `modules`, `creatorModulesConfig`, and `specializedTemplate`.
 */
export function resolveEnabledModuleIds(business: BusinessProfile | null | undefined): string[] {
  if (!business) return [];

  if (Array.isArray(business.enabledModules)) {
    const out: string[] = [];
    const seen = new Set<string>();
    if (business.specializedTemplate) {
      const tplId = normalizeIntent(business.specializedTemplate);
      if (tplId) {
        seen.add(tplId);
        out.push(tplId);
      }
    }
    for (const raw of business.enabledModules) {
      const id = normalizeIntent(raw) || raw;
      if (id && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  }

  // Legacy fallback for existing Firestore records created before enabledModules
  const inferred: string[] = [];
  const push = (id: string) => {
    if (!inferred.includes(id)) inferred.push(id);
  };

  if (business.specializedTemplate) {
    const tplId = normalizeIntent(business.specializedTemplate);
    if (tplId) push(tplId);
  }

  const m = business.modules;
  const cm = business.creatorModulesConfig || business.moduleStates;

  if (!m && !business.specializedTemplate) {
    push(business.profileType === 'creator' ? 'bio' : 'storefront');
    return inferred;
  }

  if (m) {
    if (m.universal_links === true || m.bio_links === true || m.biolink === true || cm?.universal_links?.enabled === true) {
      push('bio');
    }
    if (
      m.products === true ||
      m.menu === true ||
      m.services === true ||
      m.rooms === true ||
      m.vehicles === true ||
      m.catalog === true ||
      m.cart_ordering === true ||
      m.table_delivery === true
    ) {
      push('storefront');
    }
    if (m.rate_card === true) push('rate_card');
    if (m.digital_products === true || m.digitalProducts === true || cm?.digital_products?.enabled === true) {
      push('digital_products');
    }
    if (m.offers === true || m.offers_promotions === true) push('offers');
    if (m.stamp_card === true) push('stamp_card');
    if (m.counter_hub === true) push('counter_hub');
    if (m.reel_finder === true) push('reel_finder');
    if (m.vip_club === true) push('vip_club');
    if (m.membership_passes === true) push('membership_passes');
    if (m.custom_forms === true) push('forms');
    if (m.booking_appointments === true || m.stay_booking === true || m.rental_booking === true || cm?.booking_appointments?.enabled === true) {
      push('bookings');
    }
    if (m.events_tickets === true || m.events_ticketing === true || cm?.events_tickets?.enabled === true) {
      push('events');
    }
    if (m.work_portfolio === true || m.portfolio === true || cm?.portfolio?.enabled === true) {
      push('portfolio');
    }
    if (m.custom_quotes === true || cm?.custom_quotes?.enabled === true) push('quotes');
    if (m.affiliate_products === true || m.recommendations === true || cm?.affiliate_products?.enabled === true) {
      push('affiliate');
    }
    if (m.reviews === true || cm?.reviews?.enabled === true) push('reviews');
  }

  return inferred;
}

export function isWorkspaceToolEnabled(
  business: BusinessProfile | null | undefined,
  toolId: string
): boolean {
  const normalized = normalizeIntent(toolId) || toolId;
  return resolveEnabledModuleIds(business).includes(normalized);
}

/**
 * Builds a strict single-intent configuration payload for onboarding or creating a new page.
 * Ensures ONLY the chosen primary module is enabled and all unrelated modules/sections are false.
 */
export function buildStrictSingleIntentConfig(
  rawIntent: string,
  verticalType?: BusinessType
): {
  intentId: string;
  meta: IntentMetadata;
  enabledModules: string[];
  modules: BusinessModuleConfig;
  enabledSections: EnabledSectionsConfig;
  creatorModulesConfig: CreatorModulesConfig;
  profileType: ProfileType;
  businessType: BusinessType;
  primaryDestination?: BusinessProfile['primaryDestination'];
  specializedTemplate?: SpecializedTemplateId;
  publicPageConfig: PublicPageDisplayConfig;
} {
  const normalized = normalizeIntent(rawIntent) || 'storefront';
  const meta = INTENT_MAP[normalized] || INTENT_MAP.storefront;
  const now = Date.now();

  const modules: BusinessModuleConfig = { ...ALL_MODULES_FALSE };
  const enabledSections: EnabledSectionsConfig = { ...ALL_SECTIONS_FALSE };

  meta.moduleKeys.forEach((key) => {
    modules[key] = true;
  });

  if (normalized === 'storefront' && verticalType) {
    if (verticalType === 'restaurant') {
      modules.menu = true;
      modules.table_delivery = true;
      modules.products = false;
    } else if (verticalType === 'bakery') {
      modules.products = true;
      modules.menu = true;
      modules.cart_ordering = true;
    } else if (verticalType === 'salon' || verticalType === 'clinic' || verticalType === 'services' || verticalType === 'agency') {
      modules.services = true;
      modules.booking_appointments = true;
      modules.products = false;
    } else if (verticalType === 'hotel') {
      modules.rooms = true;
      modules.stay_booking = true;
      modules.products = false;
      modules.cart_ordering = false;
    } else if (verticalType === 'rental') {
      modules.vehicles = true;
      modules.rental_booking = true;
      modules.products = false;
      modules.cart_ordering = false;
    }
  }

  if (meta.enabledSectionKey) {
    enabledSections[meta.enabledSectionKey] = true;
  }
  meta.secondarySectionKeys?.forEach((secKey) => {
    enabledSections[secKey] = true;
  });

  const creatorModulesConfig: CreatorModulesConfig = {
    universal_links: { enabled: false, published: false, updatedAt: now },
    portfolio: { enabled: false, published: false, updatedAt: now },
    digital_products: { enabled: false, published: false, updatedAt: now },
    booking_appointments: { enabled: false, published: false, updatedAt: now },
    custom_quotes: { enabled: false, published: false, updatedAt: now },
    events_tickets: { enabled: false, published: false, updatedAt: now },
    reviews: { enabled: false, published: false, updatedAt: now },
    affiliate_products: { enabled: false, published: false, updatedAt: now },
  };

  if (meta.creatorModuleKey) {
    creatorModulesConfig[meta.creatorModuleKey] = {
      enabled: true,
      published: true,
      updatedAt: now,
    };
  }

  const isBioPrimary = meta.intent === 'bio';

  return {
    intentId: meta.intent,
    meta,
    enabledModules: [meta.intent],
    modules,
    enabledSections,
    creatorModulesConfig,
    profileType: meta.profileType,
    businessType: verticalType || meta.defaultBusinessType || (meta.profileType === 'creator' ? 'digital_creator' : 'retail'),
    primaryDestination: meta.primaryDestination,
    specializedTemplate: meta.specializedTemplate,
    publicPageConfig: {
      mode: isBioPrimary ? 'bio_selected' : 'single_module',
      selectedSingleModule: meta.intent,
      bioModules: [],
      updatedAt: now,
    },
  };
}

/**
 * Toggles a single optional tool ON or OFF cleanly in Firestore while preserving all other enabled tools
 * and migrating legacy businesses smoothly onto the `enabledModules` allowlist.
 *
 * Crucial separation:
 * - Turning a secondary tool ON adds it to the user's Workspace Sidebar (`enabledModules`, `modules`)
 *   so they can configure/edit it, WITHOUT auto-exposing it on their Bio Link or public page.
 * - The user explicitly chooses from Dashboard/Bio whether `pagebee.in/{slug}` shows a single module
 *   or Bio + selected enabled modules.
 */
export function toggleWorkspaceTool(
  business: BusinessProfile,
  toolId: string,
  enabled: boolean
): Partial<BusinessProfile> {
  const normalized = normalizeIntent(toolId) || toolId;
  const meta = INTENT_MAP[normalized];
  const currentIds = resolveEnabledModuleIds(business);
  const nextIds = enabled
    ? Array.from(new Set([...currentIds, normalized]))
    : currentIds.filter((id) => id !== normalized);

  const baseModules: BusinessModuleConfig = {
    ...ALL_MODULES_FALSE,
    ...(business.modules || {}),
    analytics: true,
  };

  if (meta) {
    meta.moduleKeys.forEach((key) => {
      baseModules[key] = enabled;
    });
    if (normalized === 'storefront' && enabled) {
      if (business.type === 'hotel') {
        baseModules.rooms = true;
        baseModules.stay_booking = true;
        baseModules.products = false;
        baseModules.cart_ordering = false;
      } else if (business.type === 'rental') {
        baseModules.vehicles = true;
        baseModules.rental_booking = true;
        baseModules.products = false;
        baseModules.cart_ordering = false;
      } else if (business.type === 'restaurant') {
        baseModules.menu = true;
        baseModules.table_delivery = true;
        baseModules.products = false;
        baseModules.cart_ordering = true;
      } else if (business.type === 'salon' || business.type === 'clinic') {
        baseModules.services = true;
        baseModules.booking_appointments = true;
        baseModules.products = false;
      } else {
        baseModules.products = true;
        baseModules.cart_ordering = true;
      }
    }
  } else {
    (baseModules as Record<string, boolean | undefined>)[normalized] = enabled;
  }

  const hadExistingWorkspace = currentIds.length > 0;
  const nextSections: EnabledSectionsConfig = {
    ...ALL_SECTIONS_FALSE,
    ...(business.enabledSections || {}),
  };

  if (!enabled) {
    if (meta?.enabledSectionKey) {
      nextSections[meta.enabledSectionKey] = false;
    }
    meta?.secondarySectionKeys?.forEach((secKey) => {
      nextSections[secKey] = false;
    });
  } else if (!hadExistingWorkspace) {
    // First ever tool enabled: make its primary section visible
    if (meta?.enabledSectionKey) {
      nextSections[meta.enabledSectionKey] = true;
    }
    meta?.secondarySectionKeys?.forEach((secKey) => {
      nextSections[secKey] = true;
    });
  } else {
    // Secondary tool enabled from "+ Add More Tools": keep hidden on Bio/public until explicitly selected
    if (meta?.enabledSectionKey && nextSections[meta.enabledSectionKey] !== true) {
      nextSections[meta.enabledSectionKey] = false;
    }
    meta?.secondarySectionKeys?.forEach((secKey) => {
      if (nextSections[secKey] !== true) {
        nextSections[secKey] = false;
      }
    });
  }

  // Preserve or derive publicPageConfig without auto-adding newly enabled tools onto Bio
  const prevPublicCfg = business.publicPageConfig;
  let nextPublicCfg = prevPublicCfg;
  if (!prevPublicCfg) {
    const primaryExisting =
      business.primaryDestination === 'biolink' || (currentIds.length === 1 && currentIds[0] === 'bio')
        ? 'bio'
        : currentIds[0] || normalized;
    const isBioMode = primaryExisting === 'bio' && nextIds.includes('bio');
    const rawTheme = (business.bioTheme || {}) as Record<string, any>;
    const existingBioMods: string[] = [];
    if (rawTheme.showStoreLink === true && nextIds.includes('storefront')) existingBioMods.push('storefront');
    if (rawTheme.showPortfolioLink === true && nextIds.includes('portfolio')) existingBioMods.push('portfolio');
    if (rawTheme.showOffersCard === true && nextIds.includes('offers')) existingBioMods.push('offers');
    if (rawTheme.showServicesCard === true && nextIds.includes('digital_products')) existingBioMods.push('digital_products');
    if (rawTheme.showServicesCard === true && nextIds.includes('rate_card')) existingBioMods.push('rate_card');
    if (rawTheme.showServicesCard === true && nextIds.includes('bookings')) existingBioMods.push('bookings');
    nextPublicCfg = {
      mode: isBioMode ? 'bio_selected' : 'single_module',
      selectedSingleModule: primaryExisting,
      bioModules: existingBioMods,
      updatedAt: Date.now(),
    };
  } else {
    const nextIdSet = new Set(nextIds);
    const cleanedBioMods = (prevPublicCfg.bioModules || []).filter((m) => nextIdSet.has(m));
    const fallbackSingle = nextIds[0] || 'bio';
    const nextSingle =
      prevPublicCfg.selectedSingleModule && nextIdSet.has(prevPublicCfg.selectedSingleModule)
        ? prevPublicCfg.selectedSingleModule
        : fallbackSingle;
    const nextMode =
      prevPublicCfg.mode === 'bio_selected' && nextIdSet.has('bio')
        ? 'bio_selected'
        : 'single_module';
    nextPublicCfg = {
      mode: nextMode,
      selectedSingleModule: nextSingle,
      bioModules: nextMode === 'bio_selected' ? cleanedBioMods : [],
      updatedAt: Date.now(),
    };
  }

  const updates: Partial<BusinessProfile> = {
    enabledModules: nextIds,
    modules: baseModules,
    enabledSections: nextSections,
    publicPageConfig: nextPublicCfg,
  };

  // If user disabled a module, clear its legacy Bio visibility flags so nothing lingers
  if (!enabled) {
    const rawTheme = { ...(business.bioTheme || {}) };
    let themeTouched = false;
    if (normalized === 'storefront') {
      rawTheme.showStoreLink = false;
      updates.showStoreOnBio = false;
      themeTouched = true;
    }
    if (normalized === 'portfolio') {
      rawTheme.showPortfolioLink = false;
      updates.showPortfolioOnBio = false;
      themeTouched = true;
    }
    if (normalized === 'offers') {
      rawTheme.showOffersCard = false;
      updates.showOffersOnBio = false;
      themeTouched = true;
    }
    if (themeTouched) {
      updates.bioTheme = rawTheme;
    }
  }

  if (meta?.creatorModuleKey) {
    const now = Date.now();
    const existingConfig: CreatorModulesConfig =
      business.creatorModulesConfig || business.moduleStates || {};
    const prevEntry: Partial<CreatorModuleState> = existingConfig[meta.creatorModuleKey] || {};
    const nextConfig: CreatorModulesConfig = {
      ...existingConfig,
      [meta.creatorModuleKey]: {
        ...prevEntry,
        enabled,
        published: enabled ? true : prevEntry.published ?? false,
        updatedAt: now,
      },
    };
    updates.creatorModulesConfig = nextConfig;
    updates.moduleStates = nextConfig;
  }

  return updates;
}

export function persistPendingIntent(rawIntent: string | null | undefined): string | null {
  const normalized = normalizeIntent(rawIntent);
  if (!normalized || typeof window === 'undefined') return null;
  try {
    sessionStorage.setItem(PENDING_INTENT_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota / private mode issues
  }
  return normalized;
}

export function getPendingIntent(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_INTENT_STORAGE_KEY);
    return normalizeIntent(raw);
  } catch {
    return null;
  }
}

export function clearPendingIntent(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PENDING_INTENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function captureIntentFromUrl(isPublicRoute = false): string | null {
  if (typeof window === 'undefined' || isPublicRoute) return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const urlIntent = params.get('intent');
    if (urlIntent) {
      return persistPendingIntent(urlIntent);
    }
  } catch {
    // Ignore malformed search params
  }
  return null;
}

export function syncIntentInLandingUrl(rawIntent: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeIntent(rawIntent);
  if (!normalized) return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('intent', normalized);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Non-blocking URL sync
  }
}

export function stripIntentFromUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('intent')) {
      url.searchParams.delete('intent');
      const nextSearch = url.searchParams.toString();
      window.history.replaceState(
        {},
        '',
        `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`
      );
    }
  } catch {
    // Non-blocking
  }
}

export function mapIntentToDashboardTab(rawIntent: string): DashboardTab {
  const meta = getIntentMetadata(rawIntent);
  if (meta) return meta.tab;
  return 'overview';
}

export function applyIntentToBusinessUpdates(
  business: BusinessProfile,
  rawIntent: string
): {
  targetTab: DashboardTab;
  updates: Partial<BusinessProfile>;
  updatedBusiness: BusinessProfile;
} {
  const meta = getIntentMetadata(rawIntent);
  if (!meta) {
    return {
      targetTab: 'overview',
      updates: {},
      updatedBusiness: business,
    };
  }

  const updates = toggleWorkspaceTool(business, meta.intent, true);

  const updatedBusiness: BusinessProfile = {
    ...business,
    ...updates,
  };

  return {
    targetTab: meta.tab,
    updates,
    updatedBusiness,
  };
}
