import type { CSSProperties } from 'react';

export type BioBackgroundType = 'theme' | 'image' | 'url' | 'none';
export type BioBackgroundSize = 'cover' | 'contain' | 'auto';
export type BioBackgroundPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type BioBackgroundRepeat = 'no-repeat' | 'repeat';
export type BioBackgroundAttachment = 'scroll' | 'fixed';

export type BioBackgroundThemeCategory =
  | 'Solid Colors'
  | 'Soft Gradients'
  | 'Pastel'
  | 'Minimal & Premium'
  | 'Abstract'
  | 'Nature-Inspired'
  | 'Professional Business';

export interface BioBackgroundSettings {
  type: BioBackgroundType;
  themeId?: string;
  imageUrl?: string;
  size: BioBackgroundSize;
  position: BioBackgroundPosition;
  repeat: BioBackgroundRepeat;
  overlayColor: string;
  overlayOpacity: number; // 0 - 85 (%)
  blur: number; // 0 - 16 (px)
  brightness: number; // 50 - 150 (%)
  attachment: BioBackgroundAttachment;
}

export interface BioBackgroundThemePreset {
  id: string;
  name: string;
  category: BioBackgroundThemeCategory;
  description: string;
  backgroundColor: string;
  backgroundGradient?: string;
  suggestedOverlayColor: string;
  suggestedOverlayOpacity: number;
  suggestedTextColor: string;
  suggestedSubtitleColor: string;
  isDark: boolean;
}

export const BIO_BACKGROUND_THEME_CATEGORIES: BioBackgroundThemeCategory[] = [
  'Solid Colors',
  'Soft Gradients',
  'Pastel',
  'Minimal & Premium',
  'Abstract',
  'Nature-Inspired',
  'Professional Business',
];

export const BIO_BACKGROUND_THEMES: BioBackgroundThemePreset[] = [
  // 1. Solid Colors
  {
    id: 'solid_alabaster',
    name: 'Pure Alabaster',
    category: 'Solid Colors',
    description: 'Crisp warm white canvas for effortless reading',
    backgroundColor: '#FAFAFA',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#0F172A',
    suggestedSubtitleColor: '#475569',
    isDark: false,
  },
  {
    id: 'solid_warm_sand',
    name: 'Warm Sand',
    category: 'Solid Colors',
    description: 'Soft neutral beige for editorial creators',
    backgroundColor: '#F5EFE6',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#1C1917',
    suggestedSubtitleColor: '#57534E',
    isDark: false,
  },
  {
    id: 'solid_emerald_studio',
    name: 'Emerald Studio',
    category: 'Solid Colors',
    description: 'Deep brand forest green with crisp contrast',
    backgroundColor: '#064E3B',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#A7F3D0',
    isDark: true,
  },
  {
    id: 'solid_midnight_ink',
    name: 'Midnight Ink',
    category: 'Solid Colors',
    description: 'Clean obsidian solid tone for modern brands',
    backgroundColor: '#0B1120',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#F8FAFC',
    suggestedSubtitleColor: '#94A3B8',
    isDark: true,
  },

  // 2. Soft Gradients
  {
    id: 'grad_mint_horizon',
    name: 'Mint Horizon',
    category: 'Soft Gradients',
    description: 'Fresh emerald to sage gradient flow',
    backgroundColor: '#064E3B',
    backgroundGradient: 'linear-gradient(160deg, #065F46 0%, #064E3B 45%, #022C22 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#A7F3D0',
    isDark: true,
  },
  {
    id: 'grad_sunset_peach',
    name: 'Sunset Peach',
    category: 'Soft Gradients',
    description: 'Warm coral and golden amber fade',
    backgroundColor: '#FFF1EB',
    backgroundGradient: 'linear-gradient(155deg, #FFE4D6 0%, #FBD3E9 52%, #FCEABB 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 8,
    suggestedTextColor: '#1F2937',
    suggestedSubtitleColor: '#6B7280',
    isDark: false,
  },
  {
    id: 'grad_ocean_mist',
    name: 'Ocean Mist',
    category: 'Soft Gradients',
    description: 'Calm sky-to-teal depth for wellness & travel',
    backgroundColor: '#0F172A',
    backgroundGradient: 'linear-gradient(165deg, #0C4A6E 0%, #0F766E 55%, #0F172A 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 5,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#BAE6FD',
    isDark: true,
  },
  {
    id: 'grad_indigo_velvet',
    name: 'Indigo Velvet',
    category: 'Soft Gradients',
    description: 'Rich twilight indigo gradient for creators',
    backgroundColor: '#1E1B4B',
    backgroundGradient: 'linear-gradient(150deg, #312E81 0%, #1E1B4B 55%, #0F172A 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 5,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#C7D2FE',
    isDark: true,
  },

  // 3. Pastel
  {
    id: 'pastel_blush',
    name: 'Pastel Blush',
    category: 'Pastel',
    description: 'Gentle rosewater & soft cream glow',
    backgroundColor: '#FDF2F8',
    backgroundGradient: 'linear-gradient(160deg, #FCE7F3 0%, #FFF1F2 55%, #FEF3C7 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#3B0764',
    suggestedSubtitleColor: '#831843',
    isDark: false,
  },
  {
    id: 'pastel_matcha_cream',
    name: 'Matcha Cream',
    category: 'Pastel',
    description: 'Airy sage pistachio pastel backdrop',
    backgroundColor: '#ECFDF5',
    backgroundGradient: 'linear-gradient(160deg, #DCFCE7 0%, #F0FDF4 50%, #FEFCE8 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#14532D',
    suggestedSubtitleColor: '#3F6212',
    isDark: false,
  },
  {
    id: 'pastel_sky_sorbet',
    name: 'Sky Sorbet',
    category: 'Pastel',
    description: 'Dreamy powder blue and lavender wash',
    backgroundColor: '#EFF6FF',
    backgroundGradient: 'linear-gradient(160deg, #DBEAFE 0%, #EFF6FF 48%, #F3E8FF 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#1E293B',
    suggestedSubtitleColor: '#475569',
    isDark: false,
  },

  // 4. Minimal & Premium
  {
    id: 'minimal_ivory_editorial',
    name: 'Ivory Editorial',
    category: 'Minimal & Premium',
    description: 'Gallery-grade warm alabaster with subtle depth',
    backgroundColor: '#F8F7F4',
    backgroundGradient:
      'radial-gradient(circle at 20% 15%, rgba(214, 211, 209, 0.35) 0%, transparent 55%), linear-gradient(180deg, #FAF9F6 0%, #F1EFEA 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#1C1917',
    suggestedSubtitleColor: '#57534E',
    isDark: false,
  },
  {
    id: 'minimal_obsidian_glass',
    name: 'Obsidian Glass',
    category: 'Minimal & Premium',
    description: 'Architectural charcoal with subtle radial sheen',
    backgroundColor: '#09090B',
    backgroundGradient:
      'radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.09) 0%, transparent 60%), linear-gradient(180deg, #18181B 0%, #09090B 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#FAFAFA',
    suggestedSubtitleColor: '#A1A1AA',
    isDark: true,
  },
  {
    id: 'minimal_champagne_silk',
    name: 'Champagne Silk',
    category: 'Minimal & Premium',
    description: 'Refined warm metallic ivory tone',
    backgroundColor: '#F6F1E7',
    backgroundGradient:
      'radial-gradient(circle at 80% 10%, rgba(217, 179, 130, 0.25) 0%, transparent 55%), linear-gradient(170deg, #FBF8F3 0%, #EFE6D5 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#292524',
    suggestedSubtitleColor: '#78716C',
    isDark: false,
  },

  // 5. Abstract
  {
    id: 'abstract_aurora_mesh',
    name: 'Aurora Borealis',
    category: 'Abstract',
    description: 'Layered emerald and teal light ribbons',
    backgroundColor: '#042F2E',
    backgroundGradient:
      'radial-gradient(at 15% 20%, rgba(16, 185, 129, 0.45) 0px, transparent 55%), radial-gradient(at 85% 15%, rgba(56, 189, 248, 0.35) 0px, transparent 50%), radial-gradient(at 60% 85%, rgba(139, 92, 246, 0.32) 0px, transparent 55%), linear-gradient(180deg, #042F2E 0%, #020617 100%)',
    suggestedOverlayColor: '#020617',
    suggestedOverlayOpacity: 10,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#A7F3D0',
    isDark: true,
  },
  {
    id: 'abstract_prism_wave',
    name: 'Prism Wave',
    category: 'Abstract',
    description: 'Soft studio mesh with magenta and amber light',
    backgroundColor: '#1E1B4B',
    backgroundGradient:
      'radial-gradient(at 20% 15%, rgba(244, 63, 94, 0.4) 0px, transparent 50%), radial-gradient(at 85% 30%, rgba(251, 146, 60, 0.3) 0px, transparent 50%), radial-gradient(at 45% 85%, rgba(99, 102, 241, 0.45) 0px, transparent 55%), linear-gradient(160deg, #1E1B4B 0%, #0F172A 100%)',
    suggestedOverlayColor: '#0F172A',
    suggestedOverlayOpacity: 12,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#E2E8F0',
    isDark: true,
  },
  {
    id: 'abstract_velvet_ripple',
    name: 'Velvet Ripple',
    category: 'Abstract',
    description: 'Subtle geometric aura on warm slate',
    backgroundColor: '#1E293B',
    backgroundGradient:
      'radial-gradient(circle at 80% 20%, rgba(20, 184, 166, 0.25) 0%, transparent 45%), radial-gradient(circle at 15% 75%, rgba(245, 158, 11, 0.18) 0%, transparent 50%), linear-gradient(165deg, #1E293B 0%, #0F172A 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 8,
    suggestedTextColor: '#F8FAFC',
    suggestedSubtitleColor: '#CBD5E1',
    isDark: true,
  },

  // 6. Nature-Inspired
  {
    id: 'nature_forest_canopy',
    name: 'Forest Canopy',
    category: 'Nature-Inspired',
    description: 'Dappled pine green & mossy earth atmosphere',
    backgroundColor: '#052E16',
    backgroundGradient:
      'radial-gradient(at 30% 15%, rgba(74, 222, 128, 0.24) 0px, transparent 55%), radial-gradient(at 80% 70%, rgba(20, 83, 45, 0.6) 0px, transparent 60%), linear-gradient(180deg, #064E3B 0%, #052E16 100%)',
    suggestedOverlayColor: '#022C22',
    suggestedOverlayOpacity: 10,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#BBF7D0',
    isDark: true,
  },
  {
    id: 'nature_coastal_horizon',
    name: 'Coastal Horizon',
    category: 'Nature-Inspired',
    description: 'Seafoam aqua and sunlit sand tones',
    backgroundColor: '#ECFEFF',
    backgroundGradient:
      'radial-gradient(at 50% 0%, rgba(34, 211, 238, 0.28) 0px, transparent 55%), linear-gradient(180deg, #CFFAFE 0%, #F0FDFA 55%, #FEF3C7 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#0F172A',
    suggestedSubtitleColor: '#0E7490',
    isDark: false,
  },
  {
    id: 'nature_desert_dunes',
    name: 'Desert Dunes',
    category: 'Nature-Inspired',
    description: 'Terracotta clay & sun-washed sandstone',
    backgroundColor: '#7C2D12',
    backgroundGradient:
      'radial-gradient(at 25% 15%, rgba(251, 146, 60, 0.35) 0px, transparent 55%), linear-gradient(170deg, #9A3412 0%, #7C2D12 52%, #431407 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 10,
    suggestedTextColor: '#FFF7ED',
    suggestedSubtitleColor: '#FED7AA',
    isDark: true,
  },

  // 7. Professional Business
  {
    id: 'pro_corporate_navy',
    name: 'Corporate Navy',
    category: 'Professional Business',
    description: 'Authoritative deep navy for agencies & consultants',
    backgroundColor: '#0F172A',
    backgroundGradient: 'linear-gradient(170deg, #1E3A8A 0%, #0F172A 65%, #020617 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 5,
    suggestedTextColor: '#FFFFFF',
    suggestedSubtitleColor: '#93C5FD',
    isDark: true,
  },
  {
    id: 'pro_consulting_slate',
    name: 'Consulting Slate',
    category: 'Professional Business',
    description: 'Clean executive light gray canvas',
    backgroundColor: '#F1F5F9',
    backgroundGradient: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 65%, #E2E8F0 100%)',
    suggestedOverlayColor: '#FFFFFF',
    suggestedOverlayOpacity: 0,
    suggestedTextColor: '#0F172A',
    suggestedSubtitleColor: '#475569',
    isDark: false,
  },
  {
    id: 'pro_executive_espresso',
    name: 'Executive Espresso',
    category: 'Professional Business',
    description: 'Warm dark walnut tone for luxury & architecture',
    backgroundColor: '#1C1917',
    backgroundGradient: 'linear-gradient(165deg, #292524 0%, #1C1917 55%, #0C0A09 100%)',
    suggestedOverlayColor: '#000000',
    suggestedOverlayOpacity: 5,
    suggestedTextColor: '#FAFAF9',
    suggestedSubtitleColor: '#D6D3D1',
    isDark: true,
  },
];

export const DEFAULT_BIO_BACKGROUND_SETTINGS: BioBackgroundSettings = {
  type: 'theme',
  themeId: 'classic_green',
  imageUrl: '',
  size: 'cover',
  position: 'center',
  repeat: 'no-repeat',
  overlayColor: '#000000',
  overlayOpacity: 0,
  blur: 0,
  brightness: 100,
  attachment: 'scroll',
};

const VALID_SIZES = new Set<BioBackgroundSize>(['cover', 'contain', 'auto']);
const VALID_POSITIONS = new Set<BioBackgroundPosition>(['center', 'top', 'bottom', 'left', 'right']);
const VALID_REPEATS = new Set<BioBackgroundRepeat>(['no-repeat', 'repeat']);
const VALID_ATTACHMENTS = new Set<BioBackgroundAttachment>(['scroll', 'fixed']);
const VALID_TYPES = new Set<BioBackgroundType>(['theme', 'image', 'url', 'none']);

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function normalizeHexColor(value: unknown, fallback = '#000000'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function normalizeBioBackgroundSettings(
  raw?: Partial<BioBackgroundSettings> | null,
  fallbackThemeId?: string,
  allowTransientBlob = false
): BioBackgroundSettings {
  const src = raw && typeof raw === 'object' ? raw : {};
  const type: BioBackgroundType = VALID_TYPES.has(src.type as BioBackgroundType)
    ? (src.type as BioBackgroundType)
    : DEFAULT_BIO_BACKGROUND_SETTINGS.type;

  const size: BioBackgroundSize = VALID_SIZES.has(src.size as BioBackgroundSize)
    ? (src.size as BioBackgroundSize)
    : 'cover';

  const position: BioBackgroundPosition = VALID_POSITIONS.has(src.position as BioBackgroundPosition)
    ? (src.position as BioBackgroundPosition)
    : 'center';

  const repeat: BioBackgroundRepeat = VALID_REPEATS.has(src.repeat as BioBackgroundRepeat)
    ? (src.repeat as BioBackgroundRepeat)
    : 'no-repeat';

  const attachment: BioBackgroundAttachment = VALID_ATTACHMENTS.has(src.attachment as BioBackgroundAttachment)
    ? (src.attachment as BioBackgroundAttachment)
    : 'scroll';

  const rawUrl = typeof src.imageUrl === 'string' ? src.imageUrl.trim() : '';
  const sanitizedUrl = sanitizeRenderableBackgroundUrl(rawUrl, allowTransientBlob) || '';

  return {
    type: (type === 'image' || type === 'url') && !sanitizedUrl ? 'theme' : type,
    themeId: typeof src.themeId === 'string' && src.themeId.trim() ? src.themeId.trim() : fallbackThemeId || 'classic_green',
    imageUrl: sanitizedUrl,
    size,
    position,
    repeat,
    overlayColor: normalizeHexColor(src.overlayColor, '#000000'),
    overlayOpacity: clampNumber(src.overlayOpacity, 0, 85, 0),
    blur: clampNumber(src.blur, 0, 16, 0),
    brightness: clampNumber(src.brightness, 50, 150, 100),
    attachment,
  };
}

export const ALLOWED_BG_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_BG_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadedImageFile(file: {
  name?: string;
  type?: string;
  size?: number;
}): { valid: boolean; error?: string } {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' };
  }

  const fileName = (file.name || '').trim();
  const mime = (file.type || '').toLowerCase().trim();
  const size = typeof file.size === 'number' ? file.size : 0;

  if (size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }

  if (size > MAX_BG_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 10 MB maximum file size. Please choose a smaller file.',
    };
  }

  const hasAllowedExtension = /\.(jpe?g|png|webp)$/i.test(fileName);
  const hasAllowedMime = mime ? ALLOWED_BG_IMAGE_MIME_TYPES.has(mime) : false;

  if (!hasAllowedMime && !hasAllowedExtension) {
    return {
      valid: false,
      error: 'Unsupported image format. Only JPG, JPEG, PNG, and WebP images are allowed.',
    };
  }

  if (mime && !ALLOWED_BG_IMAGE_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: 'Unsupported MIME type. Only JPG, JPEG, PNG, and WebP files are allowed.',
    };
  }

  return { valid: true };
}

export function getUploadFileFingerprint(file: {
  name: string;
  size: number;
  lastModified?: number;
}): string {
  return `${file.name}::${file.size}::${file.lastModified ?? 0}`;
}

const PRIVATE_OR_LOCAL_HOST_REGEX =
  /^(localhost|0\.0\.0\.0|\[::1\]|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)$/i;

export function validateExternalImageUrl(rawUrl: string): {
  valid: boolean;
  sanitizedUrl?: string;
  error?: string;
} {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, error: 'Please enter an image URL starting with https:// or http://.' };
  }

  const trimmed = rawUrl.trim();
  if (/[\s<>'"`\\]/.test(trimmed)) {
    return { valid: false, error: 'URL contains invalid characters or spaces.' };
  }

  const lowered = trimmed.toLowerCase();
  if (
    lowered.startsWith('javascript:') ||
    lowered.startsWith('data:') ||
    lowered.startsWith('vbscript:') ||
    lowered.startsWith('file:') ||
    lowered.startsWith('blob:')
  ) {
    return {
      valid: false,
      error: 'Unsupported URL scheme. Only public HTTP/HTTPS image URLs are allowed.',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        error: 'Only HTTP and HTTPS image URLs are permitted.',
      };
    }

    if (!parsed.hostname || PRIVATE_OR_LOCAL_HOST_REGEX.test(parsed.hostname)) {
      return {
        valid: false,
        error: 'Local or private network image URLs are not allowed.',
      };
    }

    return { valid: true, sanitizedUrl: parsed.toString() };
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Example: https://images.example.com/background.webp',
    };
  }
}

/**
 * Sanitizes URL values before injecting inside CSS url("...") on public/preview views.
 * Note: blob: URLs are only permitted transiently in-memory during local upload preview.
 */
export function sanitizeRenderableBackgroundUrl(
  rawUrl?: string,
  allowTransientBlob = false
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\n\r"'()<>\\]/.test(trimmed)) return null;
  if (allowTransientBlob && trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const check = validateExternalImageUrl(trimmed);
  return check.valid && check.sanitizedUrl ? check.sanitizedUrl : null;
}

export function hexToRgba(hexColor: string, opacityPercent: number): string {
  const safeHex = normalizeHexColor(hexColor, '#000000').replace('#', '');
  const expanded =
    safeHex.length === 3
      ? safeHex
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : safeHex;
  const r = parseInt(expanded.slice(0, 2), 16) || 0;
  const g = parseInt(expanded.slice(2, 4), 16) || 0;
  const b = parseInt(expanded.slice(4, 6), 16) || 0;
  const alpha = Math.min(0.85, Math.max(0, opacityPercent / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

export interface BioBackgroundLayerOutput {
  baseLayerStyle: CSSProperties;
  overlayLayerStyle: CSSProperties | null;
  hasCustomImage: boolean;
  resolvedImageUrl: string | null;
  effectiveAttachment: BioBackgroundAttachment;
  activeThemePreset?: BioBackgroundThemePreset;
}

export function getBioBackgroundLayersStyles(
  settingsInput?: Partial<BioBackgroundSettings> | null,
  fallbackTheme?: {
    backgroundColor?: string;
    backgroundGradient?: string;
    background?: string;
  },
  options?: {
    allowTransientBlob?: boolean;
    previewMode?: boolean;
  }
): BioBackgroundLayerOutput {
  const allowBlob = options?.allowTransientBlob === true;
  const settings = normalizeBioBackgroundSettings(settingsInput, undefined, allowBlob);
  const candidateImage =
    settingsInput?.imageUrl && typeof settingsInput.imageUrl === 'string'
      ? sanitizeRenderableBackgroundUrl(settingsInput.imageUrl, allowBlob)
      : null;

  const isImageActive =
    (settings.type === 'image' || settings.type === 'url') && Boolean(candidateImage);

  const matchedBgTheme =
    settings.type === 'theme' && settings.themeId
      ? BIO_BACKGROUND_THEMES.find((t) => t.id === settings.themeId)
      : undefined;

  const baseColor =
    matchedBgTheme?.backgroundColor ||
    fallbackTheme?.backgroundColor ||
    '#064E3B';

  const gradientOrBackground =
    matchedBgTheme?.backgroundGradient ||
    fallbackTheme?.backgroundGradient ||
    (fallbackTheme?.background && fallbackTheme.background.includes('gradient')
      ? fallbackTheme.background
      : undefined);

  const filterParts: string[] = [];
  if (settings.blur > 0) {
    filterParts.push(`blur(${settings.blur}px)`);
  }
  if (settings.brightness !== 100) {
    filterParts.push(`brightness(${settings.brightness}%)`);
  }

  const positionMap: Record<BioBackgroundPosition, string> = {
    center: 'center center',
    top: 'center top',
    bottom: 'center bottom',
    left: 'left center',
    right: 'right center',
  };

  const baseLayerStyle: CSSProperties = {
    backgroundColor: baseColor,
    ...(isImageActive && candidateImage
      ? {
          backgroundImage: `url("${candidateImage}")`,
          backgroundSize: settings.size === 'auto' ? 'auto' : settings.size,
          backgroundPosition: positionMap[settings.position] || 'center center',
          backgroundRepeat: settings.repeat,
          backgroundAttachment: options?.previewMode ? 'scroll' : settings.attachment,
        }
      : settings.type === 'none'
      ? {
          backgroundImage: 'none',
        }
      : gradientOrBackground
      ? {
          backgroundImage: gradientOrBackground,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
        }
      : {}),
    ...(filterParts.length > 0 ? { filter: filterParts.join(' ') } : {}),
    // Slightly scale blurred edge canvas so filter: blur() never leaks pale edges
    ...(settings.blur > 0 ? { transform: 'scale(1.06)' } : {}),
  };

  const overlayLayerStyle: CSSProperties | null =
    settings.overlayOpacity > 0
      ? {
          backgroundColor: hexToRgba(settings.overlayColor, settings.overlayOpacity),
        }
      : null;

  return {
    baseLayerStyle,
    overlayLayerStyle,
    hasCustomImage: isImageActive,
    resolvedImageUrl: isImageActive ? candidateImage : null,
    effectiveAttachment: settings.attachment,
    activeThemePreset: matchedBgTheme,
  };
}
