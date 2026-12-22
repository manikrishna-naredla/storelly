import { BusinessProfile, BusinessType } from '../types';

export interface StorefrontColorPreset {
  id: string;
  name: string;
  color: string;
  softBg: string;
  bannerGradient: string;
  bestFor: string;
}

export const STOREFRONT_COLOR_PRESETS: StorefrontColorPreset[] = [
  {
    id: 'pagebee_emerald',
    name: 'PageBee Emerald',
    color: '#2d8a45',
    softBg: '#f2f7f3',
    bannerGradient: 'linear-gradient(135deg, #163d24 0%, #2d8a45 55%, #1e6032 100%)',
    bestFor: 'Retail, Grocery & General',
  },
  {
    id: 'fresh_market',
    name: 'Fresh Market',
    color: '#15803d',
    softBg: '#f0fdf4',
    bannerGradient: 'linear-gradient(135deg, #14532d 0%, #15803d 55%, #0f766e 100%)',
    bestFor: 'Organic, Grocery & Produce',
  },
  {
    id: 'warm_spice',
    name: 'Warm Spice',
    color: '#c2410c',
    softBg: '#fff7ed',
    bannerGradient: 'linear-gradient(135deg, #431407 0%, #9a3412 52%, #c2410c 100%)',
    bestFor: 'Restaurants, Cafes & Cloud Kitchens',
  },
  {
    id: 'artisan_amber',
    name: 'Artisan Amber',
    color: '#b45309',
    softBg: '#fffbeb',
    bannerGradient: 'linear-gradient(135deg, #451a03 0%, #92400e 52%, #b45309 100%)',
    bestFor: 'Bakeries, Sweets & Home Foods',
  },
  {
    id: 'boutique_rose',
    name: 'Boutique Rose',
    color: '#be123c',
    softBg: '#fff1f2',
    bannerGradient: 'linear-gradient(135deg, #4c0519 0%, #9f1239 52%, #be123c 100%)',
    bestFor: 'Fashion, Apparel & Beauty',
  },
  {
    id: 'royal_plum',
    name: 'Royal Plum',
    color: '#6d28d9',
    softBg: '#f5f3ff',
    bannerGradient: 'linear-gradient(135deg, #2e1065 0%, #5b21b6 55%, #6d28d9 100%)',
    bestFor: 'Jewellery, Salons & Luxury',
  },
  {
    id: 'ocean_trust',
    name: 'Ocean Trust',
    color: '#0369a1',
    softBg: '#f0f9ff',
    bannerGradient: 'linear-gradient(135deg, #0c4a6e 0%, #0369a1 55%, #0e7490 100%)',
    bestFor: 'Clinics, Health & Services',
  },
  {
    id: 'coastal_teal',
    name: 'Coastal Teal',
    color: '#0f766e',
    softBg: '#f0fdfa',
    bannerGradient: 'linear-gradient(135deg, #134e4a 0%, #0f766e 55%, #0e7490 100%)',
    bestFor: 'Hotels, Stays & Rentals',
  },
  {
    id: 'tech_indigo',
    name: 'Studio Indigo',
    color: '#4338ca',
    softBg: '#eef2ff',
    bannerGradient: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 55%, #4338ca 100%)',
    bestFor: 'Electronics, Agencies & Creators',
  },
  {
    id: 'obsidian_noir',
    name: 'Obsidian Noir',
    color: '#1e293b',
    softBg: '#f8fafc',
    bannerGradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #334155 100%)',
    bestFor: 'Real Estate, Furniture & Minimal',
  },
];

const BUSINESS_TYPE_PRESET_MAP: Record<BusinessType, string> = {
  retail: 'pagebee_emerald',
  grocery: 'fresh_market',
  restaurant: 'warm_spice',
  bakery: 'artisan_amber',
  fashion: 'boutique_rose',
  jewellery: 'royal_plum',
  salon: 'royal_plum',
  clinic: 'ocean_trust',
  services: 'ocean_trust',
  education: 'ocean_trust',
  hotel: 'coastal_teal',
  rental: 'coastal_teal',
  electronics: 'tech_indigo',
  agency: 'tech_indigo',
  digital_creator: 'tech_indigo',
  real_estate: 'obsidian_noir',
  furniture: 'obsidian_noir',
  custom: 'pagebee_emerald',
};

export function getRecommendedPresetForBusinessType(type?: BusinessType): StorefrontColorPreset {
  const presetId = (type && BUSINESS_TYPE_PRESET_MAP[type]) || 'pagebee_emerald';
  return (
    STOREFRONT_COLOR_PRESETS.find((preset) => preset.id === presetId) ||
    STOREFRONT_COLOR_PRESETS[0]
  );
}

/**
 * Generates an intentional, vertical-matched fallback cover banner backdrop
 * when a business has not uploaded a custom banner image yet.
 * Does NOT affect stores that already have an uploaded cover image.
 */
export function getStorefrontFallbackBannerStyle(
  business: Pick<BusinessProfile, 'type' | 'themeColor'>,
  resolvedPrimaryColor: string
): { backgroundColor: string; backgroundImage: string } {
  const matchedPreset = business.themeColor
    ? STOREFRONT_COLOR_PRESETS.find(
        (preset) => preset.color.toLowerCase() === business.themeColor!.trim().toLowerCase()
      )
    : getRecommendedPresetForBusinessType(business.type);

  if (matchedPreset) {
    return {
      backgroundColor: matchedPreset.color,
      backgroundImage: matchedPreset.bannerGradient,
    };
  }

  return {
    backgroundColor: resolvedPrimaryColor || '#1e3a28',
    backgroundImage: `linear-gradient(135deg, #0f172a 0%, ${resolvedPrimaryColor || '#2d8a45'} 100%)`,
  };
}
