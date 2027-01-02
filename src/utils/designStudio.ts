import type { BusinessProfile } from '../types';
import type {
  DesignBannerComposition,
  DesignButtonStyle,
  DesignCardRadius,
  DesignCardShadow,
  DesignCategoryKey,
  DesignFontFamily,
  DesignLayoutStyle,
  DesignSpacing,
  DesignStudioConfig,
} from '../types/designStudio';
import { resolveThemePrimaryColor } from './portfolioTheme';

export const DESIGN_FONT_OPTIONS: {
  id: DesignFontFamily;
  label: string;
  cssFamily: string;
  previewNote: string;
}[] = [
  { id: 'inter', label: 'Inter', cssFamily: "'Inter', system-ui, sans-serif", previewNote: 'Clean & Modern' },
  { id: 'poppins', label: 'Poppins', cssFamily: "'Poppins', system-ui, sans-serif", previewNote: 'Friendly & Bold' },
  { id: 'plus_jakarta', label: 'Plus Jakarta Sans', cssFamily: "'Plus Jakarta Sans', system-ui, sans-serif", previewNote: 'Premium SaaS' },
  { id: 'outfit', label: 'Outfit', cssFamily: "'Outfit', system-ui, sans-serif", previewNote: 'Geometric & Crisp' },
  { id: 'playfair', label: 'Playfair Display', cssFamily: "'Playfair Display', Georgia, serif", previewNote: 'Editorial & Royal' },
];

export const DESIGN_CATEGORY_OPTIONS: {
  key: DesignCategoryKey;
  label: string;
  hint: string;
  defaultPrompt: string;
}[] = [
  { key: 'boutique', label: 'Boutique & Fashion', hint: 'Warm editorial fashion feel', defaultPrompt: 'Luxury Indian boutique with silk tones, elegant typography, and spacious gallery cards' },
  { key: 'restaurant', label: 'Restaurant & Cafe', hint: 'Appetizing menu-first design', defaultPrompt: 'Warm inviting cafe & restaurant menu with appetizing accents and clear food cards' },
  { key: 'photography', label: 'Photography & Studio', hint: 'Gallery-first visual layout', defaultPrompt: 'Clean minimalist photography portfolio that puts photos front and center' },
  { key: 'wedding', label: 'Wedding & Events', hint: 'Festive & royal invitation look', defaultPrompt: 'Royal Indian wedding invitation with soft ivory, marigold gold, and classic serif font' },
  { key: 'real_estate', label: 'Real Estate & Builders', hint: 'Trustworthy property showcase', defaultPrompt: 'Professional real estate showcase with architectural navy, emerald trust accents, and structured cards' },
  { key: 'education', label: 'Education & Coaching', hint: 'Clear notes & course layout', defaultPrompt: 'Focused coaching & educator hub with calm slate tones and clear download cards' },
  { key: 'digital_products', label: 'Digital Products', hint: 'Conversion-focused store', defaultPrompt: 'Modern creator digital store with high-contrast CTA buttons and sleek rounded cards' },
  { key: 'freelancer', label: 'Freelancer & Agency', hint: 'Clean portfolio & services', defaultPrompt: 'Refined independent studio portfolio with balanced whitespace and sharp professional accents' },
  { key: 'printing_agency', label: 'Printing & Flex Agency', hint: 'Crisp B2B print services', defaultPrompt: 'Vibrant yet professional printing press catalog with bold service cards and clear contrast' },
  { key: 'leader_trust', label: 'Leader / Trust / Temple', hint: 'Heritage & public service look', defaultPrompt: 'Dignified public service and trust page with warm heritage tones and readable typography' },
  { key: 'retail', label: 'General Store & Retail', hint: 'Fast WhatsApp catalog layout', defaultPrompt: 'Fresh trustworthy local Indian shop with Forest Green accents and clean shopping cards' },
];

export function detectDesignCategory(business?: BusinessProfile | null): DesignCategoryKey {
  const tpl = business?.specializedTemplate;
  if (tpl === 'wedding') return 'wedding';
  if (tpl === 'real_estate') return 'real_estate';
  if (tpl === 'printing_agency') return 'printing_agency';
  if (tpl === 'coaching') return 'education';
  if (tpl === 'restaurant') return 'restaurant';
  if (tpl === 'leader_trust') return 'leader_trust';

  switch (business?.type) {
    case 'fashion':
    case 'jewellery':
      return 'boutique';
    case 'restaurant':
    case 'bakery':
      return 'restaurant';
    case 'real_estate':
      return 'real_estate';
    case 'education':
      return 'education';
    case 'digital_creator':
      return 'digital_products';
    case 'agency':
    case 'services':
      return 'freelancer';
    default:
      return 'retail';
  }
}

export function getDesignFontCss(font?: DesignFontFamily): string {
  return DESIGN_FONT_OPTIONS.find((f) => f.id === font)?.cssFamily || DESIGN_FONT_OPTIONS[0].cssFamily;
}

export function getDesignButtonRadiusClass(style?: DesignButtonStyle): string {
  if (style === 'pill') return 'rounded-full';
  if (style === 'sharp') return 'rounded-sm';
  return 'rounded-xl';
}

export function getDesignCardRadiusClass(radius?: DesignCardRadius): string {
  switch (radius) {
    case 'none': return 'rounded-none';
    case 'md': return 'rounded-md';
    case 'lg': return 'rounded-lg';
    case '2xl': return 'rounded-2xl';
    case 'xl':
    default:
      return 'rounded-xl';
  }
}

export function getDesignCardShadowClass(shadow?: DesignCardShadow): string {
  switch (shadow) {
    case 'none': return 'shadow-none';
    case 'medium': return 'shadow-md';
    case 'elevated': return 'shadow-xl';
    case 'soft':
    default:
      return 'shadow-xs';
  }
}

export function getDesignSpacingClass(spacing?: DesignSpacing): string {
  if (spacing === 'compact') return 'space-y-4';
  if (spacing === 'spacious') return 'space-y-10';
  return 'space-y-8';
}

export function getDesignCatalogGridClass(layout?: DesignLayoutStyle): string {
  if (layout === 'list') return 'grid grid-cols-1 gap-3.5 sm:gap-4';
  if (layout === 'carousel') return 'flex overflow-x-auto gap-4 pb-3 snap-x snap-mandatory';
  return 'grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6';
}

export function getDesignCarouselItemClass(layout?: DesignLayoutStyle): string {
  if (layout === 'carousel') return 'min-w-[260px] w-[260px] sm:min-w-[280px] sm:w-[280px] shrink-0 snap-start';
  return '';
}

export function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

export function buildDefaultDesignStudio(business?: BusinessProfile | null): DesignStudioConfig {
  const existingPrimary = resolveThemePrimaryColor(business, '#14532D');
  const categoryKey = detectDesignCategory(business);
  const specializedAccent = business?.specializedData?.theme?.accentColor;
  const primaryColor = isValidHexColor(specializedAccent)
    ? specializedAccent
    : isValidHexColor(existingPrimary)
    ? existingPrimary
    : '#14532D';

  const isWeddingOrBoutique = categoryKey === 'wedding' || categoryKey === 'boutique';
  const defaultFont: DesignFontFamily = isWeddingOrBoutique ? 'playfair' : 'plus_jakarta';

  const hasBgImage = Boolean(business?.specializedData?.theme?.customCoverImage);

  return {
    themeName: 'Current Page Theme',
    categoryKey,
    primaryColor,
    secondaryColor: '#0F172A',
    backgroundMode: hasBgImage ? 'image' : 'solid',
    backgroundColor: '#F8FAFC',
    backgroundGradient: '',
    backgroundImage: business?.specializedData?.theme?.customCoverImage || '',
    backgroundOverlayOpacity: business?.specializedData?.theme?.overlayOpacity ?? 45,
    surfaceColor: '#FFFFFF',
    textColor: '#0F172A',
    mutedTextColor: '#475569',
    fontFamily: defaultFont,
    buttonStyle: 'rounded',
    cardRadius: '2xl',
    cardShadow: 'soft',
    spacing: 'comfortable',
    layoutStyle: 'grid',
    heroBannerImage: business?.banner || business?.coverImage || '',
    appliedByAi: false,
  };
}

export function resolveDesignStudio(business?: BusinessProfile | null): DesignStudioConfig {
  const base = buildDefaultDesignStudio(business);
  const saved = business?.designStudio;
  if (!saved) return base;
  const effectiveHeroBanner =
    saved.heroBannerImage ||
    (!saved.heroBannerComposition ? base.heroBannerImage : '');
  return {
    ...base,
    ...saved,
    heroBannerImage: effectiveHeroBanner,
    primaryColor: isValidHexColor(saved.primaryColor) ? saved.primaryColor : base.primaryColor,
    secondaryColor: isValidHexColor(saved.secondaryColor) ? saved.secondaryColor : base.secondaryColor,
    backgroundColor: isValidHexColor(saved.backgroundColor) ? saved.backgroundColor : base.backgroundColor,
    surfaceColor: isValidHexColor(saved.surfaceColor) ? saved.surfaceColor : base.surfaceColor,
    textColor: isValidHexColor(saved.textColor) ? saved.textColor : base.textColor,
    mutedTextColor: isValidHexColor(saved.mutedTextColor) ? saved.mutedTextColor : base.mutedTextColor,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16) || 255;
  const g = parseInt(clean.slice(2, 4), 16) || 255;
  const b = parseInt(clean.slice(4, 6), 16) || 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function getBannerCompositionStyle(comp: DesignBannerComposition): React.CSSProperties {
  const angle = Number.isFinite(comp.angle) ? comp.angle : 135;
  const stops = comp.gradientVia
    ? `${comp.gradientFrom} 0%, ${comp.gradientVia} 52%, ${comp.gradientTo} 100%`
    : `${comp.gradientFrom} 0%, ${comp.gradientTo} 100%`;
  const orb1 = `radial-gradient(circle at 16% 22%, ${hexToRgba(comp.orb1Color, 0.36)} 0%, transparent 45%)`;
  const orb2 = `radial-gradient(circle at 86% 78%, ${hexToRgba(comp.orb2Color, 0.32)} 0%, transparent 48%)`;
  return {
    backgroundImage: `${orb1}, ${orb2}, linear-gradient(${angle}deg, ${stops})`,
  };
}

export function getBannerPatternOverlayStyle(
  pattern?: DesignBannerComposition['pattern']
): React.CSSProperties {
  if (pattern === 'dots') {
    return {
      backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1.5px, transparent 1.5px)',
      backgroundSize: '20px 20px',
    };
  }
  if (pattern === 'grid') {
    return {
      backgroundImage:
        'linear-gradient(rgba(255,255,255,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.10) 1px, transparent 1px)',
      backgroundSize: '28px 28px',
    };
  }
  if (pattern === 'diagonal') {
    return {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 16px)',
    };
  }
  if (pattern === 'rings') {
    return {
      backgroundImage:
        'radial-gradient(circle at 85% 50%, transparent 18%, rgba(255,255,255,0.10) 18.5%, transparent 19%, transparent 34%, rgba(255,255,255,0.08) 34.5%, transparent 35%)',
    };
  }
  if (pattern === 'waves') {
    return {
      backgroundImage:
        'repeating-radial-gradient(circle at 50% 120%, transparent 0px, transparent 22px, rgba(255,255,255,0.08) 23px, transparent 24px)',
    };
  }
  return {};
}

export function resolveEffectiveBackgroundState(ds?: DesignStudioConfig | null): {
  mode: 'solid' | 'gradient' | 'image';
  hasImage: boolean;
  hasGradient: boolean;
} {
  if (!ds) return { mode: 'solid', hasImage: false, hasGradient: false };
  if (ds.backgroundMode === 'solid') {
    return { mode: 'solid', hasImage: false, hasGradient: false };
  }
  if (ds.backgroundImage && (ds.backgroundMode === 'image' || !ds.backgroundMode)) {
    return { mode: 'image', hasImage: true, hasGradient: false };
  }
  if (ds.backgroundGradient && (ds.backgroundMode === 'gradient' || !ds.backgroundMode)) {
    return { mode: 'gradient', hasImage: false, hasGradient: true };
  }
  return { mode: 'solid', hasImage: false, hasGradient: false };
}

/**
 * Renders a layered AI banner/background composition onto an HTML5 canvas
 * and returns a crisp PNG Blob ready for signed Cloudinary upload.
 */
export async function renderBannerCompositionToBlob(
  comp: DesignBannerComposition,
  options?: { width?: number; height?: number; title?: string; subtitle?: string }
): Promise<Blob> {
  const width = options?.width ?? 1600;
  const height = options?.height ?? 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas rendering is unavailable in this browser.');

  // Base angled linear gradient
  const rad = ((comp.angle || 135) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.max(width, height) * 0.72;
  const grad = ctx.createLinearGradient(
    cx - Math.cos(rad) * len,
    cy - Math.sin(rad) * len,
    cx + Math.cos(rad) * len,
    cy + Math.sin(rad) * len
  );
  grad.addColorStop(0, comp.gradientFrom);
  if (comp.gradientVia) grad.addColorStop(0.52, comp.gradientVia);
  grad.addColorStop(1, comp.gradientTo);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft radial light orbs
  const drawOrb = (x: number, y: number, r: number, hex: string, alpha: number) => {
    const clean = hex.replace('#', '');
    const ri = parseInt(clean.slice(0, 2), 16) || 255;
    const gi = parseInt(clean.slice(2, 4), 16) || 255;
    const bi = parseInt(clean.slice(4, 6), 16) || 255;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${ri},${gi},${bi},${alpha})`);
    rg.addColorStop(1, `rgba(${ri},${gi},${bi},0)`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  drawOrb(width * 0.16, height * 0.22, Math.max(width, height) * 0.36, comp.orb1Color, 0.36);
  drawOrb(width * 0.86, height * 0.78, Math.max(width, height) * 0.42, comp.orb2Color, 0.32);

  // Subtle geometric overlay pattern
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1.5;

  if (comp.pattern === 'dots') {
    for (let x = 32; x < width; x += 48) {
      for (let y = 32; y < height; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (comp.pattern === 'grid') {
    for (let x = 0; x < width; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 72) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (comp.pattern === 'rings') {
    for (let r = 120; r <= 760; r += 120) {
      ctx.beginPath();
      ctx.arc(width * 0.85, height * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (comp.pattern === 'diagonal') {
    for (let x = -height; x < width + height; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height, height);
      ctx.stroke();
    }
  } else if (comp.pattern === 'waves') {
    for (let row = 0; row < 5; row++) {
      const baseY = height * (0.28 + row * 0.16);
      ctx.beginPath();
      for (let x = 0; x <= width; x += 24) {
        const y = baseY + Math.sin(x * 0.008 + row * 1.1) * 26;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // Optional subtle vignette for foreground readability
  const vig = ctx.createLinearGradient(0, 0, 0, height);
  vig.addColorStop(0, 'rgba(0,0,0,0.06)');
  vig.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode PNG banner.'))),
      'image/png',
      0.95
    );
  });
}

// Keep TypeScript happy for React.CSSProperties without importing React runtime
import type React from 'react';
