import { BusinessProfile, ProfileType } from '../types';
import { getCanonicalPageBeeUrl, getDigitalStoreUrl } from '../services/firebaseService';
import {
  getCreatorModulePublicUrl,
  getCreatorModuleDisplayPath,
  isCreatorModulePublished,
  isCreatorModuleEnabled,
} from './creatorModuleManager';

/**
 * Determine if a business profile is a Creator profile or a Vendor profile.
 * Source of truth:
 * 1. Explicit `profileType === 'creator'` or `storeType === 'creator'`
 * 2. Explicit `profileType === 'vendor'` or `storeType === 'vendor'`
 * 3. Fallback for legacy profiles:
 *    - type is 'digital_creator' or 'creator'
 *    - or has creator modules (portfolio, work_portfolio, universal_links) without physical store modules (products, menu, rooms, vehicles)
 */
export function isCreatorProfile(business?: BusinessProfile | null): boolean {
  if (!business) return false;

  // Authoritative check
  if (business.profileType === 'creator' || business.storeType === 'creator') {
    return true;
  }
  if (business.profileType === 'vendor' || business.storeType === 'vendor') {
    return false;
  }

  // Legacy fallback - only for migration/normalization
  if (business.type === 'digital_creator' || (business.type as string) === 'creator') {
    return true;
  }

  return false;
}

/**
 * Determine if a profile is a Vendor profile.
 */
export function isVendorProfile(business?: BusinessProfile | null): boolean {
  return !isCreatorProfile(business);
}

/**
 * Get normalized profile type ('vendor' | 'creator')
 */
export function getProfileType(business?: BusinessProfile | null): ProfileType {
  return isCreatorProfile(business) ? 'creator' : 'vendor';
}

/**
 * Get human-readable badge label
 */
export function getProfileTypeLabel(business?: BusinessProfile | null): string {
  return isCreatorProfile(business) ? 'Creator Account' : 'Vendor Account';
}

export interface PublicDestination {
  id: string;
  moduleKey: string;
  title: string;
  badgeLabel: string;
  description: string;
  url: string;
  displayPath: string;
  isPrimary: boolean;
  enabled: boolean;
}

/**
 * Get all active public destinations for a given business/creator profile
 */
export function getPublicDestinations(business: BusinessProfile): PublicDestination[] {
  const isCreator = isCreatorProfile(business);
  const slug = business.slug;
  const destinations: PublicDestination[] = [];

  if (isCreator) {
    // 1. Work Portfolio
    if (isCreatorModulePublished(business, 'portfolio')) {
      destinations.push({
        id: 'portfolio',
        moduleKey: 'work_portfolio',
        title: 'Work Portfolio',
        badgeLabel: 'Portfolio',
        description: 'Showcase your work samples, case studies, galleries, and client outcomes.',
        url: getCreatorModulePublicUrl(business, 'portfolio'),
        displayPath: getCreatorModuleDisplayPath(business, 'portfolio'),
        isPrimary: false,
        enabled: true,
      });
    }

    // 2. Universal Bio Link
    if (isCreatorModulePublished(business, 'universal_links')) {
      destinations.push({
        id: 'biolink',
        moduleKey: 'universal_links',
        title: 'Universal Bio Link',
        badgeLabel: 'Bio Link',
        description: 'One professional link for all your socials, projects, and contact channels.',
        url: getCreatorModulePublicUrl(business, 'universal_links'),
        displayPath: getCreatorModuleDisplayPath(business, 'universal_links'),
        isPrimary: false,
        enabled: true,
      });
    }

    // 3. Digital Store & Downloads
    if (isCreatorModulePublished(business, 'digital_products')) {
      destinations.push({
        id: 'digital_store',
        moduleKey: 'digital_products',
        title: 'Digital Products Store',
        badgeLabel: 'Digital Store',
        description: 'Sell downloadable PDFs, templates, software, and products on WhatsApp.',
        url: getCreatorModulePublicUrl(business, 'digital_products'),
        displayPath: getCreatorModuleDisplayPath(business, 'digital_products'),
        isPrimary: false,
        enabled: true,
      });
    }

    // 4. 1:1 Consultations & Mentorship
    if (isCreatorModulePublished(business, 'booking_appointments')) {
      destinations.push({
        id: 'consultations',
        moduleKey: 'booking_appointments',
        title: '1:1 Consultations & Mentorship',
        badgeLabel: 'Consultations',
        description: 'Book 1:1 video calls, portfolio reviews, and mentorship sessions.',
        url: getCreatorModulePublicUrl(business, 'booking_appointments'),
        displayPath: getCreatorModuleDisplayPath(business, 'booking_appointments'),
        isPrimary: false,
        enabled: true,
      });
    }

    // 5. Events, Workshops & Webinars
    if (isCreatorModulePublished(business, 'events_tickets')) {
      destinations.push({
        id: 'events',
        moduleKey: 'events_tickets',
        title: 'Events & Masterclasses',
        badgeLabel: 'Events',
        description: 'Attend live workshops, webinars, meetups, and conferences.',
        url: getCreatorModulePublicUrl(business, 'events_tickets'),
        displayPath: getCreatorModuleDisplayPath(business, 'events_tickets'),
        isPrimary: false,
        enabled: true,
      });
    }

    // 6. Custom Project Quotes
    if (isCreatorModulePublished(business, 'custom_quotes')) {
      destinations.push({
        id: 'quotes',
        moduleKey: 'custom_quotes',
        title: 'Custom Project Quotes',
        badgeLabel: 'Quotes',
        description: 'Request tailored pricing and submit customized project briefs.',
        url: getCreatorModulePublicUrl(business, 'custom_quotes'),
        displayPath: getCreatorModuleDisplayPath(business, 'custom_quotes'),
        isPrimary: false,
        enabled: true,
      });
    }

    // 7. Client Reviews
    if (isCreatorModulePublished(business, 'reviews')) {
      destinations.push({
        id: 'reviews',
        moduleKey: 'reviews',
        title: 'Client Reviews & Ratings',
        badgeLabel: 'Reviews',
        description: 'Read testimonials and submit verified client reviews.',
        url: getCreatorModulePublicUrl(business, 'reviews'),
        displayPath: getCreatorModuleDisplayPath(business, 'reviews'),
        isPrimary: false,
        enabled: true,
      });
    }

    // Fallback if none explicitly published: check enabled or default portfolio
    if (destinations.length === 0) {
      const firstEnabled = ['portfolio', 'universal_links', 'digital_products', 'booking_appointments', 'events_tickets'].find(k => isCreatorModuleEnabled(business, k)) || 'portfolio';
      destinations.push({
        id: firstEnabled === 'universal_links' ? 'biolink' : firstEnabled === 'digital_products' ? 'digital_store' : firstEnabled,
        moduleKey: firstEnabled,
        title: firstEnabled === 'universal_links' ? 'Universal Bio Link' : firstEnabled === 'digital_products' ? 'Digital Products Store' : 'Work Portfolio',
        badgeLabel: firstEnabled === 'universal_links' ? 'Bio Link' : firstEnabled === 'digital_products' ? 'Digital Store' : 'Portfolio',
        description: 'Public creator profile destination.',
        url: getCreatorModulePublicUrl(business, firstEnabled),
        displayPath: getCreatorModuleDisplayPath(business, firstEnabled),
        isPrimary: true,
        enabled: true,
      });
    }

    // Resolve primary destination:
    let primarySet = false;
    const userPreferredPrimary = business.primaryDestination;
    if (userPreferredPrimary) {
      const match = destinations.find(
        (d) =>
          (userPreferredPrimary === 'portfolio' && d.id === 'portfolio') ||
          (userPreferredPrimary === 'biolink' && d.id === 'biolink') ||
          (userPreferredPrimary === 'store' && d.id === 'digital_store') ||
          (userPreferredPrimary === 'consultations' && d.id === 'consultations') ||
          (userPreferredPrimary === 'events' && d.id === 'events') ||
          (userPreferredPrimary === 'quotes' && d.id === 'quotes')
      );
      if (match) {
        match.isPrimary = true;
        primarySet = true;
      }
    }

    if (!primarySet) {
      // Default priority for creator: Portfolio -> BioLink -> Digital Store -> Consultations -> Events
      destinations[0].isPrimary = true;
    }

    // Ensure the primary destination always exposes the clean root URL (`https://pagebee.in/{slug}`) and `/{slug}`
    const primaryDest = destinations.find((d) => d.isPrimary) || destinations[0];
    if (primaryDest) {
      primaryDest.url = getCanonicalPageBeeUrl(business);
      primaryDest.displayPath = `/${encodeURIComponent(slug)}`;
    }
  } else {
    // Vendor Storefront
    destinations.push({
      id: 'storefront',
      moduleKey: 'products',
      title: 'Digital Storefront',
      badgeLabel: 'Storefront',
      description: 'Online catalog, digital ordering, and instant WhatsApp customer checkout.',
      url: getDigitalStoreUrl(business),
      displayPath: `/${encodeURIComponent(slug)}`,
      isPrimary: true,
      enabled: true,
    });
  }

  return destinations;
}

/**
 * Get primary public URL for a business or creator profile (`https://pagebee.in/{slug}`)
 */
export function getPrimaryPublicUrl(business: BusinessProfile): string {
  return getCanonicalPageBeeUrl(business);
}

/**
 * Get primary public display path (`/{slug}`)
 */
export function getPrimaryPublicDisplayPath(business: BusinessProfile): string {
  const cleanSlug = String(business.slug || business.username || business.id || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\/(bio|store)\/?$/i, '');
  return `/${encodeURIComponent(cleanSlug)}`;
}

/**
 * Helper to get a social link value safely regardless of whether socialLinks is stored as an object or an array
 */
export function getSocialLinkValue(business?: BusinessProfile | null, platform?: string): string {
  if (!business || !platform) return '';
  const p = platform.toLowerCase();

  // 1. Check array format
  if (Array.isArray(business.socialLinks)) {
    const found = (business.socialLinks as Array<{ platform: string; url: string }>).find(
      (item) => item.platform && item.platform.toLowerCase() === p
    );
    if (found?.url) return found.url;
  }

  // 2. Check object format in socialLinks
  if (business.socialLinks && typeof business.socialLinks === 'object' && !Array.isArray(business.socialLinks)) {
    const val = (business.socialLinks as Record<string, string>)[p];
    if (val) return val;
  }

  // 3. Check legacy socials object
  if (business.socials && typeof business.socials === 'object') {
    const val = (business.socials as Record<string, string>)[p];
    if (val) return val;
  }

  return '';
}

/**
 * Normalize any social links structure into a standard array for forms
 */
export function normalizeSocialLinksToArray(
  socialLinks?: any,
  socials?: any
): Array<{ platform: string; url: string }> {
  if (Array.isArray(socialLinks)) {
    return socialLinks
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        platform: String(item.platform || 'website').toLowerCase(),
        url: String(item.url || ''),
      }));
  }

  const mergedObj: Record<string, string> = {};
  if (socials && typeof socials === 'object') {
    Object.entries(socials).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) mergedObj[k.toLowerCase()] = v.trim();
    });
  }
  if (socialLinks && typeof socialLinks === 'object') {
    Object.entries(socialLinks).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) mergedObj[k.toLowerCase()] = v.trim();
    });
  }

  return Object.entries(mergedObj).map(([platform, url]) => ({
    platform,
    url,
  }));
}

/**
 * Normalize any social links structure into a standard object
 */
export function normalizeSocialLinksToObject(
  socialLinks?: any,
  socials?: any
): Record<string, string> {
  const result: Record<string, string> = {};

  if (socials && typeof socials === 'object') {
    Object.entries(socials).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) {
        const key = k.toLowerCase() === 'x' ? 'twitter' : k.toLowerCase();
        result[key] = v.trim();
      }
    });
  }

  if (Array.isArray(socialLinks)) {
    socialLinks.forEach((item) => {
      if (item && item.platform && typeof item.url === 'string' && item.url.trim()) {
        const key = String(item.platform).toLowerCase() === 'x' ? 'twitter' : String(item.platform).toLowerCase();
        result[key] = item.url.trim();
      }
    });
    return result;
  }

  if (socialLinks && typeof socialLinks === 'object') {
    Object.entries(socialLinks).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) {
        const key = k.toLowerCase() === 'x' ? 'twitter' : k.toLowerCase();
        result[key] = v.trim();
      }
    });
  }

  return result;
}

