import { BusinessProfile, EnabledSectionsConfig } from '../types';

export type EnabledSectionKey = keyof EnabledSectionsConfig;

export interface SectionVisibilityOption {
  key: EnabledSectionKey;
  label: string;
  description: string;
  group: 'Commerce & Links' | 'Creator & Showcase' | 'Growth & Trust';
}

export const SECTION_VISIBILITY_OPTIONS: SectionVisibilityOption[] = [
  {
    key: 'showCatalog',
    label: 'Product Catalog & Cart',
    description: 'Show your product grid, categories, search bar, and checkout actions on your public page.',
    group: 'Commerce & Links',
  },
  {
    key: 'showOffers',
    label: 'Offers & Gift Passes',
    description: 'Display claimable counter passes, discounts, and limited-time offer cards.',
    group: 'Growth & Trust',
  },
  {
    key: 'showBioLinks',
    label: 'Bio Links & Social Buttons',
    description: 'Show your clickable bio links hub and direct destination buttons.',
    group: 'Commerce & Links',
  },
  {
    key: 'showAffiliate',
    label: 'Affiliate & Recommended Gear',
    description: 'Show curated recommendations, coupon codes, and partner deal cards.',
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
    key: 'showReviews',
    label: 'Customer Reviews & Trust',
    description: 'Show star ratings, verified text/voice/video reviews, and review submission.',
    group: 'Growth & Trust',
  },
  {
    key: 'showVipClub',
    label: 'VIP Offer Club Signup',
    description: 'Show the WhatsApp VIP club signup card for direct deals and updates.',
    group: 'Growth & Trust',
  },
];

export const ALL_SECTIONS_ENABLED: Required<EnabledSectionsConfig> = {
  showCatalog: true,
  showOffers: true,
  showBioLinks: true,
  showAffiliate: true,
  showDigitalProducts: true,
  showPortfolio: true,
  showConsultations: true,
  showEvents: true,
  showReviews: true,
  showVipClub: true,
};

/**
 * Resolves whether a public page section should render.
 * Strictly defaults to `true` when `business.enabledSections` or the key is `undefined`
 * so existing live pages never break.
 */
export function isSectionVisible(
  business: BusinessProfile | null | undefined,
  key: EnabledSectionKey
): boolean {
  if (!business?.enabledSections) return true;
  return business.enabledSections[key] !== false;
}

/**
 * Returns a complete map of all 10 public visibility switches with `true` defaults.
 */
export function resolveEnabledSections(
  business: BusinessProfile | null | undefined
): Required<EnabledSectionsConfig> {
  const raw = business?.enabledSections || {};
  return {
    showCatalog: raw.showCatalog !== false,
    showOffers: raw.showOffers !== false,
    showBioLinks: raw.showBioLinks !== false,
    showAffiliate: raw.showAffiliate !== false,
    showDigitalProducts: raw.showDigitalProducts !== false,
    showPortfolio: raw.showPortfolio !== false,
    showConsultations: raw.showConsultations !== false,
    showEvents: raw.showEvents !== false,
    showReviews: raw.showReviews !== false,
    showVipClub: raw.showVipClub !== false,
  };
}

export function countVisibleSections(
  business: BusinessProfile | null | undefined
): number {
  const resolved = resolveEnabledSections(business);
  return Object.values(resolved).filter(Boolean).length;
}
