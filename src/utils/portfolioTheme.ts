import {
  BusinessProfile,
  PortfolioThemeConfig,
  PortfolioCardStyle,
  PortfolioFontStyle,
  PortfolioThemeColor,
  PortfolioTemplateId,
  PortfolioBlock,
  PortfolioPortraitStyle,
} from '../types';

export type PortfolioSignatureTemplateId =
  | 'editorial_amber'
  | 'noir_lime'
  | 'playful_studio'
  | 'creator'
  | 'designer'
  | 'developer'
  | 'agency'
  | 'swiss_minimal'
  | 'photo_editorial'
  | 'coach_authority';

export type PortfolioTemplateCategory =
  | 'all'
  | 'design'
  | 'development'
  | 'agency'
  | 'creator'
  | 'photography'
  | 'coaching'
  | 'writing';

export interface PortfolioTemplateDefinition {
  id: PortfolioSignatureTemplateId;
  name: string;
  tagline: string;
  description: string;
  category: Exclude<PortfolioTemplateCategory, 'all'>;
  categories: Exclude<PortfolioTemplateCategory, 'all'>[];
  recommendedTheme: PortfolioThemeColor;
  recommendedPrimaryColor: string;
  recommendedBgColor: string;
  recommendedCardStyle: PortfolioCardStyle;
  recommendedFont: PortfolioFontStyle;
  recommendedColorMode: 'light' | 'dark';
  recommendedPortraitStyle: PortfolioPortraitStyle;
  badge: string;
  iconName: string;
}

export const PORTFOLIO_TEMPLATE_CATEGORY_TABS: Array<{
  id: PortfolioTemplateCategory;
  label: string;
}> = [
  { id: 'all', label: 'All Styles' },
  { id: 'design', label: 'UI/UX & Product' },
  { id: 'development', label: 'Developer & Tech' },
  { id: 'agency', label: 'Agency & Studio' },
  { id: 'creator', label: 'Creator & Video' },
  { id: 'photography', label: 'Photo & Visual Art' },
  { id: 'coaching', label: 'Coach & Consultant' },
  { id: 'writing', label: 'Writer & Editorial' },
];

export const PORTFOLIO_SIGNATURE_TEMPLATES: PortfolioTemplateDefinition[] = [
  {
    id: 'editorial_amber',
    name: 'Editorial Amber Pro',
    tagline: 'Ideas Brought to Life.',
    description:
      'Warm cream canvas, centered arch portrait with client ratings, ticker strip, interactive numbered 01–05 services accordion, and dark charcoal About story band.',
    category: 'design',
    categories: ['design', 'agency', 'creator'],
    recommendedTheme: 'amber',
    recommendedPrimaryColor: '#F59E0B',
    recommendedBgColor: '#FAF7F2',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'editorial_arch',
    badge: 'UI/UX Top Pick',
    iconName: 'PenTool',
  },
  {
    id: 'noir_lime',
    name: 'Noir Emerald Pro',
    tagline: 'Crafted With Precision.',
    description:
      'Deep obsidian dark mode with electric emerald highlights, circular portrait glow, tools proficiency grid, dual Education & Work Experience timeline, and 3-tier pricing model.',
    category: 'development',
    categories: ['development', 'design'],
    recommendedTheme: 'dark',
    recommendedPrimaryColor: '#22C55E',
    recommendedBgColor: '#0A0D0B',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'sans',
    recommendedColorMode: 'dark',
    recommendedPortraitStyle: 'circle_glow',
    badge: 'Dark Flagship',
    iconName: 'Terminal',
  },
  {
    id: 'playful_studio',
    name: 'Studio Pop Split',
    tagline: 'Bold Design & Impact.',
    description:
      'Crisp white asymmetric hero with coral-orange display headline, specialty card, organic two-tone portrait splash framing, and KPI achievement rings.',
    category: 'design',
    categories: ['design', 'creator', 'agency'],
    recommendedTheme: 'minimal',
    recommendedPrimaryColor: '#FF6B35',
    recommendedBgColor: '#FFFFFF',
    recommendedCardStyle: 'elevated',
    recommendedFont: 'display',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'blob_cutout',
    badge: 'Studio Trending',
    iconName: 'Layers',
  },
  {
    id: 'creator',
    name: 'Creator Aura',
    tagline: 'Create. Inspire. Grow.',
    description:
      'Soft warm sunlight radial hero, centered glowing circular portrait, social links bar, media kit reach stats, and 2-column visual showcase grid.',
    category: 'creator',
    categories: ['creator', 'photography'],
    recommendedTheme: 'amber',
    recommendedPrimaryColor: '#D97706',
    recommendedBgColor: '#FFFDF8',
    recommendedCardStyle: 'elevated',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'circle_glow',
    badge: 'Creator Favorite',
    iconName: 'Sparkles',
  },
  {
    id: 'designer',
    name: 'Obsidian Showcase',
    tagline: 'Design Beyond Limits',
    description:
      'Dark slate editorial split hero (#0F172A), architectural typography, 16:9 flagship featured case study, and frosted glass project cards.',
    category: 'design',
    categories: ['design', 'photography'],
    recommendedTheme: 'dark',
    recommendedPrimaryColor: '#6366F1',
    recommendedBgColor: '#0F172A',
    recommendedCardStyle: 'glassmorphism',
    recommendedFont: 'display',
    recommendedColorMode: 'dark',
    recommendedPortraitStyle: 'rounded_frame',
    badge: 'Editorial Dark',
    iconName: 'PenTool',
  },
  {
    id: 'developer',
    name: 'Dev Terminal & Stack',
    tagline: 'Build. Deploy. Innovate.',
    description:
      'Tech split hero with interactive clickable stack pills to filter builds, tools breakdown, career journey timeline, and GitHub + Live Demo cards.',
    category: 'development',
    categories: ['development'],
    recommendedTheme: 'indigo',
    recommendedPrimaryColor: '#4338CA',
    recommendedBgColor: '#F5F3FF',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'mono',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'rounded_frame',
    badge: 'Full-Stack Dev',
    iconName: 'Code2',
  },
  {
    id: 'agency',
    name: 'Executive Agency',
    tagline: 'Your Growth Our Mission',
    description:
      'Forest emerald conversion layout with comparison pricing tiers, verified client review carousel, brand collabs, and instant WhatsApp booking.',
    category: 'agency',
    categories: ['agency', 'coaching'],
    recommendedTheme: 'emerald',
    recommendedPrimaryColor: '#14532D',
    recommendedBgColor: '#F4F9F6',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'rounded_frame',
    badge: 'High Converting',
    iconName: 'Briefcase',
  },
  {
    id: 'swiss_minimal',
    name: 'Swiss Monograph',
    tagline: 'Clarity. Craft. Substance.',
    description:
      'Warm paper editorial typography pairing expressive serif headings with clean grid dividers — built for writers, architects, and strategists.',
    category: 'writing',
    categories: ['writing', 'design'],
    recommendedTheme: 'minimal',
    recommendedPrimaryColor: '#18181B',
    recommendedBgColor: '#F9F9F8',
    recommendedCardStyle: 'bordered',
    recommendedFont: 'serif',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'editorial_arch',
    badge: 'Editorial Serif',
    iconName: 'Feather',
  },
  {
    id: 'photo_editorial',
    name: 'Gallery Pure Frame',
    tagline: 'Moments Preserved Forever.',
    description:
      'Minimalist pure-white canvas where photography, film reels, and fine art take center stage with generous negative space and shoot packages.',
    category: 'photography',
    categories: ['photography', 'creator'],
    recommendedTheme: 'photo',
    recommendedPrimaryColor: '#2563EB',
    recommendedBgColor: '#FFFFFF',
    recommendedCardStyle: 'minimal',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'rounded_frame',
    badge: 'Media First',
    iconName: 'Camera',
  },
  {
    id: 'coach_authority',
    name: 'Coach & Mentor',
    tagline: 'Clarity. Strategy. Results.',
    description:
      'Trust-centered authority profile spotlighting credentials timeline, transformation metrics, 1:1 discovery booking CTA, and coaching programs.',
    category: 'coaching',
    categories: ['coaching', 'writing', 'agency'],
    recommendedTheme: 'emerald',
    recommendedPrimaryColor: '#059669',
    recommendedBgColor: '#F0FDF4',
    recommendedCardStyle: 'elevated',
    recommendedFont: 'sans',
    recommendedColorMode: 'light',
    recommendedPortraitStyle: 'circle_glow',
    badge: '1:1 Booking',
    iconName: 'Award',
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
    id: 'editorial_amber',
    name: 'Golden Amber',
    hex: '#F59E0B',
    bgHex: '#FAF7F2',
    themeColor: 'amber',
    colorMode: 'light',
  },
  {
    id: 'noir_lime',
    name: 'Electric Emerald',
    hex: '#22C55E',
    bgHex: '#0A0D0B',
    themeColor: 'dark',
    colorMode: 'dark',
  },
  {
    id: 'coral_studio',
    name: 'Coral Studio',
    hex: '#FF6B35',
    bgHex: '#FFFFFF',
    themeColor: 'minimal',
    colorMode: 'light',
  },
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
    name: 'Obsidian Indigo',
    hex: '#6366F1',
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
    id: 'cobalt_studio',
    name: 'Cobalt Pure',
    hex: '#2563EB',
    bgHex: '#FFFFFF',
    themeColor: 'photo',
    colorMode: 'light',
  },
  {
    id: 'warm_ink',
    name: 'Monograph Ink',
    hex: '#18181B',
    bgHex: '#F9F9F8',
    themeColor: 'minimal',
    colorMode: 'light',
  },
];

/**
 * Maps both new and legacy template IDs to one of the 10 distinct signature layouts.
 */
export function normalizePortfolioTemplateId(templateId?: PortfolioTemplateId | string): PortfolioSignatureTemplateId {
  switch (templateId) {
    case 'editorial_amber':
      return 'editorial_amber';
    case 'noir_lime':
      return 'noir_lime';
    case 'playful_studio':
      return 'playful_studio';
    case 'swiss_minimal':
    case 'minimalist_studio':
      return 'swiss_minimal';
    case 'photo_editorial':
    case 'creative_masonry':
      return 'photo_editorial';
    case 'coach_authority':
      return 'coach_authority';
    case 'designer':
    case 'dark_luxury':
      return 'designer';
    case 'developer':
    case 'bento_grid':
      return 'developer';
    case 'agency':
    case 'executive_agency':
      return 'agency';
    case 'creator':
    case 'modern_showcase':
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
 * Returns crisp accessible foreground text color (#0A0D0B or #FFFFFF) on any button background hex.
 */
export function getContrastInkColor(bgHex?: string): '#0A0D0B' | '#FFFFFF' {
  if (!bgHex || !bgHex.startsWith('#')) return '#FFFFFF';
  const clean = bgHex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return '#FFFFFF';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return '#FFFFFF';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#0A0D0B' : '#FFFFFF';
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
      title: 'About Story & Impact',
      subtitle: 'Personal bio narrative, portrait, years of experience, and impact milestones',
      enabled: true,
      order: 3,
    },
    {
      id: 'block_journey',
      type: 'journey',
      title: 'Academic & Work Experience',
      subtitle: 'Two-column education history and professional career journey',
      enabled: true,
      order: 4,
    },
    {
      id: 'block_skills',
      type: 'skills',
      title: 'Tools & Specializations',
      subtitle: 'Design/tech tools with proficiency meters and domain specializations',
      enabled: true,
      order: 5,
    },
    {
      id: 'block_services',
      type: 'services',
      title: 'Services & Pricing Packages',
      subtitle: 'Expandable service scopes, transparent pricing tiers, and WhatsApp booking',
      enabled: true,
      order: 6,
    },
    {
      id: 'block_testimonials',
      type: 'testimonials',
      title: 'Client Reviews & Social Proof',
      subtitle: 'Verified client feedback, star ratings, and company/role badges',
      enabled: true,
      order: 7,
    },
    {
      id: 'block_mediakit',
      type: 'mediakit',
      title: 'Media Kit & Collabs',
      subtitle: 'Social audience reach, platform follower counts, and sponsor logos',
      enabled: true,
      order: 8,
    },
    {
      id: 'block_contact',
      type: 'contact',
      title: 'Inquiry & Direct Booking',
      subtitle: 'Direct WhatsApp project inquiry form and contact channels',
      enabled: true,
      order: 9,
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
  const tmplDef = normalizedTmpl
    ? PORTFOLIO_SIGNATURE_TEMPLATES.find((t) => t.id === normalizedTmpl)
    : undefined;

  let paletteBg = tmplDef?.recommendedBgColor || '#F3F8F5';
  let palettePrimary = tmplDef?.recommendedPrimaryColor || '#14532D';
  const themeColor =
    settings?.themeColor ||
    tmplDef?.recommendedTheme ||
    (normalizedTmpl === 'designer' || normalizedTmpl === 'noir_lime' ? 'dark' : 'default');

  if (!tmplDef) {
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
  }

  const primaryColor = resolveThemePrimaryColor(business, palettePrimary);
  const fontFamily = tc?.fontFamily || settings?.fontStyle || tmplDef?.recommendedFont || DEFAULT_PORTFOLIO_THEME.fontFamily;
  const cardStyle = tc?.cardStyle || tmplDef?.recommendedCardStyle || DEFAULT_PORTFOLIO_THEME.cardStyle;
  const borderRadius = tc?.borderRadius || DEFAULT_PORTFOLIO_THEME.borderRadius;
  const backgroundColor = tc?.backgroundColor || paletteBg;
  const colorMode =
    tc?.colorMode ||
    tmplDef?.recommendedColorMode ||
    (themeColor === 'dark' || isHexDark(backgroundColor) ? 'dark' : 'light');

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
