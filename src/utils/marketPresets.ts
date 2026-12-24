import type {
  BusinessModuleConfig,
  BusinessProfile,
  BusinessType,
  EnabledSectionsConfig,
  ProfileType,
} from '../types';
import type { SpecializedTemplateId } from '../types/specializedTemplates';
import { updateBusinessProfile } from '../services/firebaseService';
import { buildDefaultSpecializedData } from './specializedTemplateDefaults';

import weddingImg from '../assets/images/creator_live_workshop_1797173550288.jpg';
import realEstateImg from '../assets/images/vendor_realestate_decor_1797329478042.jpg';
import printingImg from '../assets/images/standee_shop_counter_1797215346407.jpg';
import foodImg from '../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import educatorImg from '../assets/images/creator_educator_notes_1797173550104.jpg';
import leaderImg from '../assets/images/testimonial_rahul_creator_1797215347330.jpg';

export type MarketPresetId =
  | 'weddings_functions'
  | 'real_estate'
  | 'printing_agency'
  | 'hotel_restaurant_dhaba'
  | 'college_coaching_teacher'
  | 'local_leader_trust_temple';

export const PENDING_MARKET_PRESET_KEY = 'pagebee_pending_market_preset';

export interface MarketPresetDefinition {
  id: MarketPresetId;
  specializedTemplate: SpecializedTemplateId;
  title: string;
  shortLabel: string;
  tagline: string;
  description: string;
  badge: string;
  previewImage: string;
  sampleBusinessName: string;
  sampleTagline: string;
  sampleAddress: string;
  sampleMapLink: string;
  profileType: ProfileType;
  businessType: BusinessType;
  primaryDestination: BusinessProfile['primaryDestination'];
  modules: BusinessModuleConfig;
  enabledSections: EnabledSectionsConfig;
  highlights: string[];
  accentHex: string;
}

const CLEAN_MODULES_BASE: BusinessModuleConfig = {
  analytics: true,
  portfolio: false,
  work_portfolio: false,
  products: false,
  menu: false,
  services: false,
  cart_ordering: false,
  digital_products: false,
  reviews: false,
  offers: false,
  vip_club: false,
  reel_finder: false,
  affiliate_products: false,
  universal_links: false,
  events_tickets: false,
  custom_forms: false,
  membership_passes: false,
  digital_card: true,
};

const CLEAN_SECTIONS_BASE: EnabledSectionsConfig = {
  showBioLinks: false,
  showPortfolio: false,
  showEvents: false,
  showCatalog: false,
  showDigitalProducts: false,
  showConsultations: false,
  showReviews: false,
  showOffers: false,
  showAffiliate: false,
  showReelFinder: false,
  showVipClub: false,
};

export const MARKET_PRESETS: MarketPresetDefinition[] = [
  {
    id: 'weddings_functions',
    specializedTemplate: 'wedding',
    title: 'Weddings & Functions',
    shortLabel: 'Weddings',
    tagline: 'Couple invite, schedule, maps & Free Guest RSVP QR',
    description:
      'Dedicated digital wedding & family function invite with couple banner, event schedule, Google Maps venue pin, photo gallery, and instant Free Guest RSVP + QR Entry Pass.',
    badge: 'Free RSVP + QR',
    previewImage: weddingImg,
    sampleBusinessName: 'Ananya & Rohan Wedding',
    sampleTagline: 'Together with our families, we warmly invite you to celebrate with us',
    sampleAddress: 'Sri Lakshmi Convention Hall, Jubilee Hills, Hyderabad',
    sampleMapLink: 'https://maps.google.com/?q=Jubilee+Hills+Hyderabad',
    profileType: 'creator',
    businessType: 'custom',
    primaryDestination: 'store',
    modules: { ...CLEAN_MODULES_BASE },
    enabledSections: { ...CLEAN_SECTIONS_BASE },
    highlights: [
      'Dedicated Wedding Editor',
      'Haldi / Reception Schedule',
      'Google Maps Venue Link',
      'Free Guest RSVP + QR Pass',
    ],
    accentHex: '#B45309',
  },
  {
    id: 'real_estate',
    specializedTemplate: 'real_estate',
    title: 'Real Estate & Developers',
    shortLabel: 'Real Estate',
    tagline: 'Property showcase, ₹ price, specs & Free Site Visit form',
    description:
      'Clean property showcase with bold ₹ pricing, Sq.Ft/Sq.Yds specs, photos & video tour URL, Maps pin, and zero-fee "Book Free Site Visit" WhatsApp lead form.',
    badge: 'Free Site Visit',
    previewImage: realEstateImg,
    sampleBusinessName: 'GreenLeaf Estates & Plots',
    sampleTagline: 'HMDA Approved Open Plots & Ready-to-Move 3 BHK Flats',
    sampleAddress: 'Financial District Road, Gachibowli, Hyderabad',
    sampleMapLink: 'https://maps.google.com/?q=Gachibowli+Hyderabad',
    profileType: 'vendor',
    businessType: 'real_estate',
    primaryDestination: 'store',
    modules: { ...CLEAN_MODULES_BASE, inquiries: true },
    enabledSections: { ...CLEAN_SECTIONS_BASE },
    highlights: [
      'Dedicated Property Editor',
      'Price, Size & Video Tour',
      'Google Maps Location Pin',
      '"Book Free Site Visit" Form',
    ],
    accentHex: '#14532D',
  },
  {
    id: 'printing_agency',
    specializedTemplate: 'printing_agency',
    title: 'Printing Shops & Agencies',
    shortLabel: 'Printing Agency',
    tagline: 'Services grid, Get Quote, Client Page Creator & Print QR',
    description:
      'Built for printing shops and design agencies: showcase services & portfolio samples, capture Get Quote leads, and create client pages with high-res Print QRs.',
    badge: 'Client QR Studio',
    previewImage: printingImg,
    sampleBusinessName: 'Sri Sai Print & Design Studio',
    sampleTagline: 'Fast Digital Printing, Flex Banners, Visiting Cards & Client QR Pages',
    sampleAddress: 'Main Market Road, Near Bus Stand',
    sampleMapLink: 'https://maps.google.com/?q=Hyderabad',
    profileType: 'vendor',
    businessType: 'agency',
    primaryDestination: 'store',
    modules: { ...CLEAN_MODULES_BASE, inquiries: true },
    enabledSections: { ...CLEAN_SECTIONS_BASE },
    highlights: [
      '4-Icon Services Grid',
      'Portfolio Samples CRUD',
      '"Get Quote" Lead Form',
      'Client Pages + Print QR',
    ],
    accentHex: '#14532D',
  },
  {
    id: 'college_coaching_teacher',
    specializedTemplate: 'coaching',
    title: 'Colleges, Coaching & Teachers',
    shortLabel: 'Coaching & PDFs',
    tagline: 'Free PDF notes with Student Name + WhatsApp lead gate',
    description:
      'Dedicated educator page with Free Study Notes & Mock Test PDFs (captures Student Name + WhatsApp before instant free download) plus Online Class links.',
    badge: 'Lead Magnet PDFs',
    previewImage: educatorImg,
    sampleBusinessName: 'Apex Academy & Notes Hub',
    sampleTagline: 'Free Study Notes, Mock Tests & Exam Prep Guidance',
    sampleAddress: 'Ameerpet Main Road, Academic Block',
    sampleMapLink: 'https://maps.google.com/?q=Ameerpet+Hyderabad',
    profileType: 'creator',
    businessType: 'education',
    primaryDestination: 'store',
    modules: { ...CLEAN_MODULES_BASE },
    enabledSections: { ...CLEAN_SECTIONS_BASE },
    highlights: [
      'Dedicated Educator Editor',
      'Free PDF Notes & Mock Tests',
      'Name + WhatsApp Gate',
      'Online Class Links',
    ],
    accentHex: '#1E3A8A',
  },
  {
    id: 'hotel_restaurant_dhaba',
    specializedTemplate: 'restaurant',
    title: 'Hotels, Restaurants & Dhabas',
    shortLabel: 'QR Table Menu',
    tagline: 'Visual food menu with ₹ prices & Pay at Counter',
    description:
      'Clean QR Table Digital Menu with dish photos, Veg/Non-Veg badges, editable ₹ prices, printable Table QR code, and zero online cart/payment clutter.',
    badge: 'Pay at Counter',
    previewImage: foodImg,
    sampleBusinessName: 'Royal Spice Dhaba & Kitchen',
    sampleTagline: 'Authentic Tandoor, Biryani & Fresh Home-Style Meals',
    sampleAddress: 'NH-44 Highway Corner, Near City Plaza',
    sampleMapLink: 'https://maps.google.com/?q=City+Plaza+Hyderabad',
    profileType: 'vendor',
    businessType: 'restaurant',
    primaryDestination: 'store',
    modules: { ...CLEAN_MODULES_BASE },
    enabledSections: { ...CLEAN_SECTIONS_BASE },
    highlights: [
      'Dedicated Menu Editor',
      'Dish Photos & Veg/Non-Veg',
      'Editable ₹ Prices',
      '"Pay at Counter" + Table QR',
    ],
    accentHex: '#9F1239',
  },
  {
    id: 'local_leader_trust_temple',
    specializedTemplate: 'leader_trust',
    title: 'Leaders, Trusts & Temples',
    shortLabel: 'Leader & Trust',
    tagline: 'Awards timeline, Works gallery, Grievance & Volunteer QR ID',
    description:
      'Structured public figure, trust, or temple page with profile & designation, year-wise Awards timeline, Completed Works gallery, Grievance box, and Volunteer QR ID.',
    badge: 'Volunteer QR ID',
    previewImage: leaderImg,
    sampleBusinessName: 'Suresh Kumar Reddy',
    sampleTagline: 'Ward Member & Seva Trust Chairperson · Serving Citizens & Devotees',
    sampleAddress: 'Temple Road, Main Circle, Ward 14',
    sampleMapLink: 'https://maps.google.com/?q=Hyderabad',
    profileType: 'creator',
    businessType: 'custom',
    primaryDestination: 'store',
    modules: { ...CLEAN_MODULES_BASE },
    enabledSections: { ...CLEAN_SECTIONS_BASE },
    highlights: [
      'Profile & Designation Header',
      'Awards & Milestones Timeline',
      'Completed Works Gallery',
      'Grievance Box + Volunteer QR',
    ],
    accentHex: '#14532D',
  },
];

export function getMarketPresetById(id?: string | null): MarketPresetDefinition | undefined {
  if (!id) return undefined;
  return MARKET_PRESETS.find((p) => p.id === id || p.specializedTemplate === id);
}

export function savePendingMarketPreset(presetId: MarketPresetId): void {
  try {
    sessionStorage.setItem(PENDING_MARKET_PRESET_KEY, presetId);
  } catch {
    // ignore storage restrictions
  }
}

export function consumePendingMarketPreset(): MarketPresetId | null {
  try {
    const val = sessionStorage.getItem(PENDING_MARKET_PRESET_KEY) as MarketPresetId | null;
    if (val && getMarketPresetById(val)) {
      sessionStorage.removeItem(PENDING_MARKET_PRESET_KEY);
      return val;
    }
  } catch {
    // ignore storage restrictions
  }
  return null;
}

/**
 * Attaches the clean dedicated `specializedTemplate` + seeded `specializedData` directly onto
 * the business profile document — zero Portfolio dump and zero extra subcollection clutter.
 */
export async function seedMarketPresetContent(
  business: BusinessProfile,
  presetId: MarketPresetId
): Promise<void> {
  if (!business.id) return;
  const preset = getMarketPresetById(presetId);
  if (!preset) return;

  try {
    const specializedData = buildDefaultSpecializedData(preset.specializedTemplate, business);
    await updateBusinessProfile(business.id, {
      specializedTemplate: preset.specializedTemplate,
      specializedData,
    });
  } catch (err) {
    console.warn('Market preset specialized data save notice:', err);
  }
}
