import type { BusinessProfile } from '../types';
import type { DesignStudioConfig } from '../types/designStudio';
import { getDesignFontCss, resolveDesignStudio } from './designStudio';

export type ModuleThemeCategory = 'creator_affiliate' | 'store_bakery' | 'local_pro_leader';

export interface ModuleThemePreset {
  id: string;
  name: string;
  category: ModuleThemeCategory;
  categoryLabel: string;
  tagline: string;
  isDark: boolean;
  borderColor: string;
  config: DesignStudioConfig;
}

export const MODULE_THEME_CATEGORY_LABELS: Record<ModuleThemeCategory, string> = {
  creator_affiliate: 'Affiliate & Creator Hub (/affiliate, /bio)',
  store_bakery: 'Storefronts & Bakeries (/store, /menu)',
  local_pro_leader: 'Local Pros, Leaders & Services',
};

export const MODULE_THEME_PRESETS: ModuleThemePreset[] = [
  // 1. Affiliate & Creator Hub (/affiliate, /bio)
  {
    id: 'editorial_magazine',
    name: 'Editorial Magazine',
    category: 'creator_affiliate',
    categoryLabel: 'Affiliate & Creator Hub',
    tagline: 'Ivory paper, crisp serif headlines & ink-black cards',
    isDark: false,
    borderColor: '#E5E0D8',
    config: {
      themeName: 'Editorial Magazine',
      categoryKey: 'digital_products',
      primaryColor: '#18181B',
      secondaryColor: '#D97706',
      backgroundMode: 'solid',
      backgroundColor: '#FAF8F5',
      surfaceColor: '#FFFFFF',
      textColor: '#18181B',
      mutedTextColor: '#52525B',
      fontFamily: 'playfair',
      buttonStyle: 'sharp',
      cardRadius: 'md',
      cardShadow: 'soft',
      spacing: 'spacious',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'dark_neon_bento',
    name: 'Dark Neon Bento',
    category: 'creator_affiliate',
    categoryLabel: 'Affiliate & Creator Hub',
    tagline: 'Obsidian dark canvas with vibrant emerald-lime accents',
    isDark: true,
    borderColor: '#1E293B',
    config: {
      themeName: 'Dark Neon Bento',
      categoryKey: 'digital_products',
      primaryColor: '#10B981',
      secondaryColor: '#38BDF8',
      backgroundMode: 'gradient',
      backgroundColor: '#09090B',
      backgroundGradient: 'linear-gradient(145deg, #09090B 0%, #0F172A 60%, #064E3B 100%)',
      surfaceColor: '#18181B',
      textColor: '#F8FAFC',
      mutedTextColor: '#94A3B8',
      fontFamily: 'outfit',
      buttonStyle: 'rounded',
      cardRadius: '2xl',
      cardShadow: 'elevated',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'soft_mint_creator',
    name: 'Soft Mint Creator',
    category: 'creator_affiliate',
    categoryLabel: 'Affiliate & Creator Hub',
    tagline: 'Fresh mint canvas with clean Forest Green trust',
    isDark: false,
    borderColor: '#D1FAE5',
    config: {
      themeName: 'Soft Mint Creator',
      categoryKey: 'digital_products',
      primaryColor: '#14532D',
      secondaryColor: '#10B981',
      backgroundMode: 'gradient',
      backgroundColor: '#ECFDF5',
      backgroundGradient: 'linear-gradient(180deg, #ECFDF5 0%, #F8FAFC 100%)',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      fontFamily: 'plus_jakarta',
      buttonStyle: 'pill',
      cardRadius: '2xl',
      cardShadow: 'soft',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'warm_sand_minimal',
    name: 'Warm Sand Minimal',
    category: 'creator_affiliate',
    categoryLabel: 'Affiliate & Creator Hub',
    tagline: 'Calm desert sand tones & terracotta buttons',
    isDark: false,
    borderColor: '#E7DFD3',
    config: {
      themeName: 'Warm Sand Minimal',
      categoryKey: 'freelancer',
      primaryColor: '#9A3412',
      secondaryColor: '#D97706',
      backgroundMode: 'solid',
      backgroundColor: '#F5F0E8',
      surfaceColor: '#FFFCF7',
      textColor: '#292524',
      mutedTextColor: '#78716C',
      fontFamily: 'plus_jakarta',
      buttonStyle: 'rounded',
      cardRadius: 'xl',
      cardShadow: 'soft',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },

  // 2. Storefronts & Bakeries (/store, /menu)
  {
    id: 'luxe_boutique',
    name: 'Luxe Boutique',
    category: 'store_bakery',
    categoryLabel: 'Storefronts & Bakeries',
    tagline: 'Blush ivory aesthetic with plum & champagne accents',
    isDark: false,
    borderColor: '#F3E8FF',
    config: {
      themeName: 'Luxe Boutique',
      categoryKey: 'boutique',
      primaryColor: '#701A75',
      secondaryColor: '#C084FC',
      backgroundMode: 'gradient',
      backgroundColor: '#FDF8FA',
      backgroundGradient: 'linear-gradient(180deg, #FDF8FA 0%, #FFFFFF 100%)',
      surfaceColor: '#FFFFFF',
      textColor: '#1E1B24',
      mutedTextColor: '#6B7280',
      fontFamily: 'playfair',
      buttonStyle: 'pill',
      cardRadius: '2xl',
      cardShadow: 'medium',
      spacing: 'spacious',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'warm_artisan_bakery',
    name: 'Warm Artisan Bakery',
    category: 'store_bakery',
    categoryLabel: 'Storefronts & Bakeries',
    tagline: 'Toasted cream, espresso brown & honey caramel CTA',
    isDark: false,
    borderColor: '#FDE68A',
    config: {
      themeName: 'Warm Artisan Bakery',
      categoryKey: 'restaurant',
      primaryColor: '#78350F',
      secondaryColor: '#F59E0B',
      backgroundMode: 'gradient',
      backgroundColor: '#FFFBEB',
      backgroundGradient: 'linear-gradient(180deg, #FFFBEB 0%, #FEF3C7 100%)',
      surfaceColor: '#FFFFFF',
      textColor: '#451A03',
      mutedTextColor: '#92400E',
      fontFamily: 'outfit',
      buttonStyle: 'pill',
      cardRadius: '2xl',
      cardShadow: 'soft',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'forest_organic',
    name: 'Forest Organic',
    category: 'store_bakery',
    categoryLabel: 'Storefronts & Bakeries',
    tagline: 'Signature PageBee sage & deep botanical green',
    isDark: false,
    borderColor: '#BBF7D0',
    config: {
      themeName: 'Forest Organic',
      categoryKey: 'retail',
      primaryColor: '#14532D',
      secondaryColor: '#166534',
      backgroundMode: 'solid',
      backgroundColor: '#F6FAF7',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      fontFamily: 'plus_jakarta',
      buttonStyle: 'rounded',
      cardRadius: 'xl',
      cardShadow: 'soft',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'midnight_streetwear',
    name: 'Midnight Streetwear',
    category: 'store_bakery',
    categoryLabel: 'Storefronts & Bakeries',
    tagline: 'High-contrast charcoal canvas with crimson drop highlights',
    isDark: true,
    borderColor: '#27272A',
    config: {
      themeName: 'Midnight Streetwear',
      categoryKey: 'boutique',
      primaryColor: '#EF4444',
      secondaryColor: '#F97316',
      backgroundMode: 'solid',
      backgroundColor: '#0A0A0A',
      surfaceColor: '#171717',
      textColor: '#FAFAFA',
      mutedTextColor: '#A1A1AA',
      fontFamily: 'outfit',
      buttonStyle: 'sharp',
      cardRadius: 'md',
      cardShadow: 'elevated',
      spacing: 'compact',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },

  // 3. Local Pros, Plumbers, Leaders & Services
  {
    id: 'trusted_navy_pro',
    name: 'Trusted Navy Pro',
    category: 'local_pro_leader',
    categoryLabel: 'Local Pros & Services',
    tagline: 'Crisp slate-blue trust for technicians, clinics & agencies',
    isDark: false,
    borderColor: '#BFDBFE',
    config: {
      themeName: 'Trusted Navy Pro',
      categoryKey: 'real_estate',
      primaryColor: '#1E3A8A',
      secondaryColor: '#2563EB',
      backgroundMode: 'solid',
      backgroundColor: '#F0F5FA',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      fontFamily: 'inter',
      buttonStyle: 'rounded',
      cardRadius: 'xl',
      cardShadow: 'soft',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'civic_emerald',
    name: 'Civic Emerald',
    category: 'local_pro_leader',
    categoryLabel: 'Local Pros & Leaders',
    tagline: 'Public-trust emerald with saffron-gold highlight',
    isDark: false,
    borderColor: '#A7F3D0',
    config: {
      themeName: 'Civic Emerald',
      categoryKey: 'leader_trust',
      primaryColor: '#065F46',
      secondaryColor: '#D97706',
      backgroundMode: 'gradient',
      backgroundColor: '#F2FBF7',
      backgroundGradient: 'linear-gradient(180deg, #ECFDF5 0%, #FFFFFF 100%)',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      fontFamily: 'poppins',
      buttonStyle: 'rounded',
      cardRadius: 'xl',
      cardShadow: 'soft',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
  {
    id: 'crisp_corporate_white',
    name: 'Crisp Corporate White',
    category: 'local_pro_leader',
    categoryLabel: 'Local Pros & Corporate',
    tagline: 'Ultra-clean pure white layout with cobalt clarity',
    isDark: false,
    borderColor: '#E2E8F0',
    config: {
      themeName: 'Crisp Corporate White',
      categoryKey: 'education',
      primaryColor: '#0F172A',
      secondaryColor: '#0284C7',
      backgroundMode: 'solid',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F8FAFC',
      textColor: '#0F172A',
      mutedTextColor: '#64748B',
      fontFamily: 'inter',
      buttonStyle: 'rounded',
      cardRadius: 'lg',
      cardShadow: 'none',
      spacing: 'comfortable',
      layoutStyle: 'grid',
      appliedByAi: true,
    },
  },
];

export function getModuleThemePresetById(themeId?: string | null): ModuleThemePreset | null {
  if (!themeId) return null;
  return MODULE_THEME_PRESETS.find((t) => t.id === themeId) || null;
}

export interface ResolvedModuleThemeTokens {
  presetId: string | null;
  isDark: boolean;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  backgroundGradient?: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  fontCss: string;
  buttonStyle: 'rounded' | 'pill' | 'sharp';
}

function isHexDark(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.42;
}

export function resolveModuleThemeTokens(
  business: BusinessProfile | null | undefined
): ResolvedModuleThemeTokens {
  const preset = getModuleThemePresetById(business?.moduleThemeId);
  const ds = resolveDesignStudio(business);
  const usePreset = Boolean(preset && (!business?.designStudio?.appliedByAi || business?.designStudio?.themeName === preset.name));

  const primaryColor = usePreset ? preset!.config.primaryColor : ds.primaryColor || '#14532D';
  const secondaryColor = usePreset ? preset!.config.secondaryColor : ds.secondaryColor || '#166534';
  const backgroundColor = usePreset ? preset!.config.backgroundColor : ds.backgroundColor || '#F6FAF7';
  const backgroundGradient = usePreset ? preset!.config.backgroundGradient : ds.backgroundGradient;
  const surfaceColor = usePreset ? preset!.config.surfaceColor : ds.surfaceColor || '#FFFFFF';
  const textColor = usePreset ? preset!.config.textColor : ds.textColor || '#0F172A';
  const mutedTextColor = usePreset ? preset!.config.mutedTextColor : ds.mutedTextColor || '#475569';
  const isDark = usePreset ? preset!.isDark : isHexDark(backgroundColor);

  return {
    presetId: preset?.id || null,
    isDark,
    primaryColor,
    secondaryColor,
    backgroundColor,
    backgroundGradient,
    surfaceColor,
    textColor,
    mutedTextColor,
    borderColor: usePreset
      ? preset!.borderColor
      : isDark
      ? 'rgba(255,255,255,0.14)'
      : 'rgba(15,23,42,0.1)',
    fontCss: getDesignFontCss(usePreset ? preset!.config.fontFamily : ds.fontFamily),
    buttonStyle: usePreset ? preset!.config.buttonStyle : ds.buttonStyle,
  };
}
