import { BusinessProfile, PortfolioThemeConfig, PortfolioCardStyle, PortfolioFontStyle, PortfolioThemeColor, PortfolioTemplateId, PortfolioBlock } from '../types';

export type PortfolioSignatureTemplateId = 'creator' | 'designer' | 'developer' | 'agency';

export interface PortfolioTemplateDefinition {
  id: PortfolioTemplateId;
  name: string;
  tagline: string;
  description: string;
  recommendedTheme: PortfolioThemeColor;
  recommendedPrimaryColor: string;
  recommendedBgColor: string;
  recommendedCardStyle: PortfolioCardStyle;
  recommendedFont: PortfolioFontStyle;
  recommendedColorMode: 'light' | 'dark';
  badge: string;
  iconName: string;
}

export const PORTFOLIO_SIGNATURE_TEMPLATES: PortfolioTemplateDefinition[] = [
  {
    id: 'creator',
    name: 'Creator',
    tagline: 'Create. Inspire. Grow.',
    description:
      'Soft warm gradient hero, centered circular portrait with radial glow, hero social bar, and 2-column visual showcase grid.',
    recommendedTheme: 'amber',
    recommendedPrimaryColor: '#D97706',
    recommendedBgColor: '#FFFDF8',
    recommendedCardStyle: 'elevated',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    badge: 'Creator Favorite',
    iconName: 'Sparkles',
  },
  {
    id: 'designer',
    name: 'Designer',
    tagline: 'Design Beyond Limits',
    description:
      'Dark-mode editorial hero (#0F172A), high-contrast architectural typography, and oversized visual case-study cards.',
    recommendedTheme: 'dark',
    recommendedPrimaryColor: '#0F172A',
    recommendedBgColor: '#0F172A',
    recommendedCardStyle: 'glassmorphism',
    recommendedFont: 'display',
    recommendedColorMode: 'dark',
    badge: 'Editorial Dark',
    iconName: 'PenTool',
  },
  {
    id: 'developer',
    name: 'Developer',
    tagline: 'Build. Deploy. Innovate.',
    description:
      'Tech split hero with interactive Tech Stack & Skills pills, GitHub & Live Demo links on every project card.',
    recommendedTheme: 'indigo',
    recommendedPrimaryColor: '#4338CA',
    recommendedBgColor: '#F5F3FF',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'mono',
    recommendedColorMode: 'light',
    badge: 'Tech Stack',
    iconName: 'Code2',
  },
  {
    id: 'agency',
    name: 'Agency',
    tagline: 'Your Growth Our Mission',
    description:
      'Crisp corporate layout featuring service package comparison cards, client reviews carousel, and quick WhatsApp inquiry.',
    recommendedTheme: 'emerald',
    recommendedPrimaryColor: '#14532D',
    recommendedBgColor: '#F4F9F6',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    badge: 'High Converting',
    iconName: 'Briefcase',
  },
];

export const PORTFOLIO_LAYOUT_TEMPLATES: PortfolioTemplateDefinition[] = PORTFOLIO_SIGNATURE_TEMPLATES;

export const PORTFOLIO_ACCENT_SWATCHES: Array<{
  id: string;
  name: string;
  hex: string;
  bgHex: string;
  themeColor: PortfolioThemeColor;
  colorMode: 'light' | 'dark';
}> = [
  {
    id: 'forest_green',
    name: 'Forest Green',
    hex: '#14532D',
    bgHex: '#F3F8F5',
    themeColor: 'emerald',
    colorMode: 'light',
  },
  {
    id: 'midnight_dark',
    name: 'Midnight Dark',
    hex: '#0F172A',
    bgHex: '#0F172A',
    themeColor: 'dark',
    colorMode: 'dark',
  },
  {
    id: 'royal_indigo',
    name: 'Royal Indigo',
    hex: '#4338CA',
    bgHex: '#F5F3FF',
    themeColor: 'indigo',
    colorMode: 'light',
  },
  {
    id: 'warm_amber',
    name: 'Warm Amber',
    hex: '#D97706',
    bgHex: '#FFFBEB',
    themeColor: 'amber',
    colorMode: 'light',
  },
];

/**
 * Maps both new and legacy template IDs to one of the 4 distinct signature layouts.
 */
export function normalizePortfolioTemplateId(templateId?: PortfolioTemplateId | string): PortfolioSignatureTemplateId {
  switch (templateId) {
    case 'designer':
    case 'dark_luxury':
    case 'minimalist_studio':
      return 'designer';
    case 'developer':
    case 'bento_grid':
      return 'developer';
    case 'agency':
    case 'executive_agency':
      return 'agency';
    case 'creator':
    case 'modern_showcase':
    case 'creative_masonry':
    default:
      return 'creator';
  }
}

export function isHexDark(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

/**
 * Ensures buttons/links retain crisp contrast even when accent color is #0F172A on dark canvas.
 */
export function getReadableAccentColor(primaryColor: string, isDark: boolean): string {
  if (isDark && isHexDark(primaryColor)) {
    return '#6366F1';
  }
  return primaryColor || '#14532D';
}

export function getDefaultPortfolioBlocks(business?: BusinessProfile): PortfolioBlock[] {
  return [
    {
      id: 'block_hero',
      type: 'hero',
      title: 'Hero & Introduction',
      subtitle: 'Creator avatar, profession badge, headline, and primary call-to-actions',
      enabled: true,
      order: 1,
    },
    {
      id: 'block_works',
      type: 'works',
      title: 'Works & Case Studies Showcase',
      subtitle: 'Filterable gallery of verified client projects, showreels, and case studies',
      enabled: true,
      order: 2,
    },
    {
      id: 'block_about',
      type: 'about',
      title: 'About Story & Experience',
      subtitle: 'Narrative bio, years of industry experience, and milestones',
      enabled: true,
      order: 3,
    },
    {
      id: 'block_skills',
      type: 'skills',
      title: 'Specializations & Tech Stack',
      subtitle: 'Core competencies, software tools, and domain specializations',
      enabled: true,
      order: 4,
    },
    {
      id: 'block_services',
      type: 'services',
      title: 'Services & Pricing Packages',
      subtitle: 'Structured service tiers, deliverable checklists, and WhatsApp inquiry buttons',
      enabled: true,
      order: 5,
    },
    {
      id: 'block_testimonials',
      type: 'testimonials',
      title: 'Client Reviews & Social Proof',
      subtitle: 'Verified client feedback, star ratings, and company/role badges',
      enabled: true,
      order: 6,
    },
    {
      id: 'block_mediakit',
      type: 'mediakit',
      title: 'Media Kit & Collabs',
      subtitle: 'Social audience reach, platform follower counts, and sponsor logos',
      enabled: true,
      order: 7,
    },
    {
      id: 'block_contact',
      type: 'contact',
      title: 'Inquiry & Direct Booking',
      subtitle: 'Direct WhatsApp project inquiry form and contact channels',
      enabled: true,
      order: 8,
    },
  ];
}

export const DEFAULT_PORTFOLIO_THEME: PortfolioThemeConfig = {
  primaryColor: '#14532D',
  accentColor: '#15803D',
  backgroundColor: '#F3F8F5',
  fontFamily: 'sans',
  cardStyle: 'bordered',
  borderRadius: 'xl',
  colorMode: 'light',
};

export const PRESET_PRIMARY_COLORS = [
  { name: 'Forest Green', value: '#14532D' },
  { name: 'Midnight Dark', value: '#0F172A' },
  { name: 'Royal Indigo', value: '#4338CA' },
  { name: 'Warm Amber', value: '#D97706' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Cyan', value: '#0891b2' },
];

export const PORTFOLIO_THEME_PALETTES: Array<{
  id: PortfolioThemeColor;
  name: string;
  primary: string;
  bg: string;
}> = [
  { id: 'emerald', name: 'Forest Green', primary: '#14532D', bg: '#F3F8F5' },
  { id: 'dark', name: 'Midnight Dark', primary: '#0F172A', bg: '#0F172A' },
  { id: 'indigo', name: 'Royal Indigo', primary: '#4338CA', bg: '#F5F3FF' },
  { id: 'amber', name: 'Warm Amber', primary: '#D97706', bg: '#FFFBEB' },
  { id: 'default', name: 'PageBee Emerald', primary: '#2d8a45', bg: '#f2f7f3' },
  { id: 'minimal', name: 'Warm Ivory', primary: '#18181b', bg: '#F9F9F8' },
  { id: 'photo', name: 'Studio Pure', primary: '#0f172a', bg: '#ffffff' },
  { id: 'rose', name: 'Chic Rose', primary: '#e11d48', bg: '#FFF7F7' },
];

export const CARD_STYLE_OPTIONS: Array<{
  id: PortfolioCardStyle;
  label: string;
  description: string;
}> = [
  {
    id: 'bordered',
    label: 'Clean Bordered',
    description: 'Crisp 1px outline with delicate hover accents',
  },
  {
    id: 'elevated',
    label: 'Elevated Float',
    description: 'Layered soft shadows with subtle hover lift',
  },
  {
    id: 'minimal',
    label: 'Minimalist Flush',
    description: 'Border-free clean layout focusing purely on imagery',
  },
  {
    id: 'glassmorphism',
    label: 'Frosted Glass',
    description: 'Translucent frosted backdrop with subtle reflection',
  },
  {
    id: 'brutalist',
    label: 'Neo-Brutalist',
    description: 'Solid 2px dark border with hard offset retro block shadow',
  },
];

export const PORTFOLIO_CARD_STYLES = CARD_STYLE_OPTIONS;

export const FONT_STYLE_OPTIONS: Array<{
  id: PortfolioFontStyle;
  label: string;
  sample: string;
  fontClass: string;
}> = [
  { id: 'sans', label: 'Modern Sans', sample: 'Clean, contemporary & geometric', fontClass: 'font-sans' },
  { id: 'serif', label: 'Editorial Serif', sample: 'Timeless, literary & refined', fontClass: 'font-serif' },
  { id: 'mono', label: 'Tech Monospace', sample: 'build.deploy.innovate()', fontClass: 'font-mono' },
  { id: 'display', label: 'Bold Display', sample: 'DESIGN BEYOND LIMITS', fontClass: 'font-heading font-black' },
];

export const PORTFOLIO_FONT_OPTIONS = FONT_STYLE_OPTIONS;

export const BORDER_RADIUS_OPTIONS = [
  { id: 'none', label: 'Sharp (0px)' },
  { id: 'sm', label: 'Small (8px)' },
  { id: 'md', label: 'Medium (12px)' },
  { id: 'lg', label: 'Large (16px)' },
  { id: 'xl', label: 'Extra Large (24px)' },
  { id: '2xl', label: 'Curved (32px)' },
  { id: 'full', label: 'Pill Rounded' },
];

export const COLOR_NAME_TO_HEX: Record<string, string> = {
  indigo: '#4338CA',
  violet: '#7c3aed',
  purple: '#9333ea',
  cyan: '#0891b2',
  emerald: '#14532D',
  green: '#14532D',
  rose: '#e11d48',
  pink: '#db2777',
  amber: '#D97706',
  orange: '#ea580c',
  blue: '#2563eb',
  slate: '#334155',
  dark: '#0F172A',
  photo: '#0f172a',
  minimal: '#18181b',
};

/**
 * Resolves the primary brand accent color for a business,
 * supporting hex codes (#...), rgb/hsl, named colors (purple, emerald, etc.),
 * and settings overrides across Portfolio, Storefront, and Bio Link.
 */
export function resolveThemePrimaryColor(business?: BusinessProfile | null, fallback = '#14532D'): string {
  if (!business) return fallback;
  const settings = business.portfolioSettings;
  const tc = settings?.themeConfig;

  const rawColor =
    tc?.primaryColor ||
    business.themeColor ||
    business.accentColor ||
    (settings?.themeColor && COLOR_NAME_TO_HEX[settings.themeColor]) ||
    fallback;

  if (!rawColor) return fallback;

  if (rawColor.startsWith('#') || rawColor.startsWith('rgb') || rawColor.startsWith('hsl')) {
    return rawColor;
  }

  const lower = rawColor.toLowerCase().trim();
  if (COLOR_NAME_TO_HEX[lower]) {
    return COLOR_NAME_TO_HEX[lower];
  }

  return rawColor;
}

/**
 * Resolves the effective PortfolioThemeConfig for a business,
 * with fallbacks to legacy fields if themeConfig is not fully populated.
 */
export function getEffectivePortfolioTheme(business: BusinessProfile): PortfolioThemeConfig {
  const settings = business.portfolioSettings;
  const tc = settings?.themeConfig;
  const normalizedTmpl = settings?.templateId ? normalizePortfolioTemplateId(settings.templateId) : undefined;

  let paletteBg = '#F3F8F5';
  let palettePrimary = '#14532D';
  const themeColor = settings?.themeColor || (normalizedTmpl === 'designer' ? 'dark' : 'default');

  switch (themeColor) {
    case 'dark':
      paletteBg = '#0F172A';
      palettePrimary = '#0F172A';
      break;
    case 'minimal':
      paletteBg = '#F9F9F8';
      palettePrimary = '#18181b';
      break;
    case 'rose':
      paletteBg = '#FFF7F7';
      palettePrimary = '#e11d48';
      break;
    case 'indigo':
      paletteBg = '#F5F3FF';
      palettePrimary = '#4338CA';
      break;
    case 'emerald':
      paletteBg = '#F3F8F5';
      palettePrimary = '#14532D';
      break;
    case 'amber':
      paletteBg = '#FFFBEB';
      palettePrimary = '#D97706';
      break;
    case 'photo':
      paletteBg = '#ffffff';
      palettePrimary = '#0f172a';
      break;
    case 'default':
    default:
      paletteBg = '#f2f7f3';
      palettePrimary = '#14532D';
      break;
  }

  const primaryColor = resolveThemePrimaryColor(business, palettePrimary);
  const fontFamily = tc?.fontFamily || settings?.fontStyle || DEFAULT_PORTFOLIO_THEME.fontFamily;
  const cardStyle = tc?.cardStyle || DEFAULT_PORTFOLIO_THEME.cardStyle;
  const borderRadius = tc?.borderRadius || DEFAULT_PORTFOLIO_THEME.borderRadius;
  const backgroundColor = tc?.backgroundColor || paletteBg;
  const colorMode =
    tc?.colorMode || (themeColor === 'dark' || isHexDark(backgroundColor) ? 'dark' : 'light');

  return {
    primaryColor,
    accentColor: tc?.accentColor || DEFAULT_PORTFOLIO_THEME.accentColor,
    backgroundColor,
    fontFamily,
    cardStyle,
    borderRadius,
    colorMode,
  };
}

/**
 * Returns Tailwind class names for the card style.
 */
export function getCardStyleClasses(cardStyle: PortfolioCardStyle, isDark = false): string {
  switch (cardStyle) {
    case 'minimal':
      return isDark
        ? 'bg-slate-900 border-0 shadow-xs hover:shadow-md transition-all duration-300'
        : 'bg-white border-0 shadow-xs hover:shadow-md transition-all duration-300';
    case 'elevated':
      return isDark
        ? 'bg-slate-900 border-0 shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300'
        : 'bg-white border-0 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300';
    case 'glassmorphism':
      return isDark
        ? 'bg-slate-900/80 backdrop-blur-md border border-slate-800/80 shadow-md hover:shadow-xl hover:bg-slate-900/95 transition-all duration-300'
        : 'bg-white/80 backdrop-blur-md border border-white/60 shadow-md hover:shadow-xl hover:bg-white/95 transition-all duration-300';
    case 'brutalist':
      return isDark
        ? 'bg-slate-900 border-2 border-white shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all duration-200'
        : 'bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all duration-200';
    case 'bordered':
    default:
      return isDark
        ? 'bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-xs hover:shadow-md transition-all duration-300'
        : 'bg-white border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-300';
  }
}

/**
 * Returns Tailwind font family class
 */
export function getFontFamilyClass(fontFamily: PortfolioFontStyle): string {
  switch (fontFamily) {
    case 'serif':
      return 'font-serif';
    case 'mono':
      return 'font-mono';
    case 'display':
      return 'font-heading font-black';
    case 'sans':
    default:
      return 'font-sans';
  }
}

/**
 * Returns Tailwind border-radius class
 */
export function getBorderRadiusClass(radius?: string): string {
  switch (radius) {
    case 'none':
      return 'rounded-none';
    case 'sm':
      return 'rounded-lg';
    case 'md':
      return 'rounded-xl';
    case 'lg':
      return 'rounded-2xl';
    case '2xl':
      return 'rounded-3xl';
    case 'full':
      return 'rounded-full';
    case 'xl':
    default:
      return 'rounded-2xl sm:rounded-3xl';
  }
}
