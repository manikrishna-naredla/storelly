import type {
  BusinessModuleConfig,
  BusinessProfile,
  CreatorModulesConfig,
  CreatorModuleState,
  EnabledSectionsConfig,
  ProfileType,
} from '../types';
import type { DashboardTab } from '../components/dashboard/Sidebar';

export const PENDING_INTENT_STORAGE_KEY = 'pagebee_pending_intent';

export type StarterPathId = 'creator_coach' | 'shop_brand' | 'freelancer_pro';

export interface IntentMetadata {
  intent: string;
  label: string;
  shortTag: string;
  tab: DashboardTab;
  starterPath: StarterPathId;
  profileType: ProfileType;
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
  primaryDestination?: BusinessProfile['primaryDestination'];
}

const INTENT_MAP: Record<string, IntentMetadata> = {
  bio: {
    intent: 'bio',
    label: 'Bio Link Hub',
    shortTag: 'Bio Link',
    tab: 'biolink',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['universal_links'],
    creatorModuleKey: 'universal_links',
    enabledSectionKey: 'showBioLinks',
    primaryDestination: 'biolink',
  },
  affiliate: {
    intent: 'affiliate',
    label: 'Affiliate Grid & Reel Picks',
    shortTag: 'Affiliate',
    tab: 'recommendations',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['affiliate_products', 'recommendations', 'reel_finder'],
    creatorModuleKey: 'affiliate_products',
    enabledSectionKey: 'showAffiliate',
    primaryDestination: 'recommendations',
  },
  digital_products: {
    intent: 'digital_products',
    label: 'Digital Products & PDFs',
    shortTag: 'Digital Store',
    tab: 'catalog',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['digital_products'],
    creatorModuleKey: 'digital_products',
    enabledSectionKey: 'showDigitalProducts',
    primaryDestination: 'store',
  },
  storefront: {
    intent: 'storefront',
    label: 'WhatsApp Storefront',
    shortTag: 'Storefront',
    tab: 'catalog',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['products', 'cart_ordering', 'inquiries'],
    enabledSectionKey: 'showCatalog',
  },
  stamp_card: {
    intent: 'stamp_card',
    label: 'Digital Loyalty Stamp Card',
    shortTag: 'Stamp Card',
    tab: 'stamp_card',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['stamp_card'],
  },
  offers: {
    intent: 'offers',
    label: 'Offers & Counter Passes',
    shortTag: 'Offers & Passes',
    tab: 'offers',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['offers', 'offers_promotions'],
    enabledSectionKey: 'showOffers',
  },
  rate_card: {
    intent: 'rate_card',
    label: 'Rate Card & Price List',
    shortTag: 'Rate Card',
    tab: 'rate_card',
    starterPath: 'freelancer_pro',
    profileType: 'creator',
    moduleKeys: ['rate_card', 'universal_links'],
  },
  forms: {
    intent: 'forms',
    label: 'Custom Enquiry Forms',
    shortTag: 'Enquiry Forms',
    tab: 'custom_forms',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['custom_forms', 'inquiries'],
  },
  bookings: {
    intent: 'bookings',
    label: '1:1 Consultations & Bookings',
    shortTag: 'Bookings',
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
    label: 'Events, Workshops & Tickets',
    shortTag: 'Events',
    tab: 'events',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['events_tickets', 'events_ticketing'],
    creatorModuleKey: 'events_tickets',
    enabledSectionKey: 'showEvents',
    primaryDestination: 'events',
  },
  reviews: {
    intent: 'reviews',
    label: 'Voice & Text Reviews Hub',
    shortTag: 'Reviews',
    tab: 'reviews',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['reviews'],
    creatorModuleKey: 'reviews',
    enabledSectionKey: 'showReviews',
    primaryDestination: 'reviews',
  },
  portfolio: {
    intent: 'portfolio',
    label: 'Work Portfolio Showcase',
    shortTag: 'Portfolio',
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
    label: 'Custom Quotes & Briefs',
    shortTag: 'Custom Quotes',
    tab: 'quotes',
    starterPath: 'freelancer_pro',
    profileType: 'creator',
    moduleKeys: ['custom_quotes'],
    creatorModuleKey: 'custom_quotes',
    primaryDestination: 'quotes',
  },
  counter_hub: {
    intent: 'counter_hub',
    label: '1-Scan Smart Counter Hub',
    shortTag: 'Counter Hub',
    tab: 'counter_hub',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['counter_hub'],
  },
  vip_club: {
    intent: 'vip_club',
    label: 'VIP WhatsApp Offer Club',
    shortTag: 'VIP Club',
    tab: 'vip_club',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['vip_club'],
    enabledSectionKey: 'showVipClub',
  },
  reel_finder: {
    intent: 'reel_finder',
    label: 'Reel #Code Instant Finder',
    shortTag: 'Reel Search',
    tab: 'reel_finder',
    starterPath: 'creator_coach',
    profileType: 'creator',
    moduleKeys: ['reel_finder'],
  },
  membership_passes: {
    intent: 'membership_passes',
    label: 'Membership & Check-In Passes',
    shortTag: 'Passes',
    tab: 'membership_passes',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['membership_passes'],
  },
  customers: {
    intent: 'customers',
    label: 'Customers & CRM',
    shortTag: 'CRM',
    tab: 'customers',
    starterPath: 'shop_brand',
    profileType: 'vendor',
    moduleKeys: ['products'],
  },
};

export function normalizeIntent(rawIntent: string | null | undefined): string | null {
  if (!rawIntent) return null;
  const cleaned = rawIntent.trim().toLowerCase().replace(/-/g, '_');
  if (!cleaned) return null;

  if (cleaned === 'biolink' || cleaned === 'universal_links' || cleaned === 'links') return 'bio';
  if (cleaned === 'recommendations' || cleaned === 'affiliate_products') return 'affiliate';
  if (cleaned === 'digital' || cleaned === 'pdfs') return 'digital_products';
  if (cleaned === 'store' || cleaned === 'catalog' || cleaned === 'vendor' || cleaned === 'shop') return 'storefront';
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
  if (cleaned === 'crm') return 'customers';

  return INTENT_MAP[cleaned] ? cleaned : null;
}

export function getIntentMetadata(rawIntent: string | null | undefined): IntentMetadata | null {
  const normalized = normalizeIntent(rawIntent);
  if (!normalized) return null;
  return INTENT_MAP[normalized] || null;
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

  const nextModules: BusinessModuleConfig = {
    ...(business.modules || {}),
  };
  meta.moduleKeys.forEach((key) => {
    nextModules[key] = true;
  });

  const updates: Partial<BusinessProfile> = {
    modules: nextModules,
  };

  if (meta.creatorModuleKey) {
    const now = Date.now();
    const existingConfig: CreatorModulesConfig =
      business.creatorModulesConfig || business.moduleStates || {};
    const prevEntry: Partial<CreatorModuleState> =
      existingConfig[meta.creatorModuleKey] || {};
    const nextConfig: CreatorModulesConfig = {
      ...existingConfig,
      [meta.creatorModuleKey]: {
        ...prevEntry,
        enabled: true,
        published: prevEntry.published ?? (meta.creatorModuleKey === 'universal_links'),
        updatedAt: now,
      },
    };
    updates.creatorModulesConfig = nextConfig;
    updates.moduleStates = nextConfig;
  }

  if (meta.enabledSectionKey) {
    updates.enabledSections = {
      ...(business.enabledSections || {}),
      [meta.enabledSectionKey]: true,
    };
  }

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
