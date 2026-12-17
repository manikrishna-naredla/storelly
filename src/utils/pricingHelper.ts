import { CatalogItem, CatalogItemVariant } from '../types';

/**
 * Pricing resolution helper for Storelly items.
 * Universally resolves Selling Price, Original MRP (Strike Price), Savings, and Discount percentage.
 * Handles all conventions cleanly without breaking existing Firestore items:
 * - Explicit `mrpPrice` (higher original price) paired with `price` (selling price)
 * - Selected Variant override (`weights` per-option pricing or `sizes` option)
 * - Legacy Case A: `price` is original MRP (e.g. 300) and `salePrice` is selling price (e.g. 199)
 * - Legacy Case B: `price` is selling price (e.g. 199) and `salePrice` is original MRP (e.g. 300)
 */
export interface ProductPricingResult {
  sellingPrice: number;
  originalPrice: number | null;
  hasDiscount: boolean;
  discountPercent: number;
  savingsAmount: number;
  isFree: boolean;
}

export function resolveProductPricing(
  item: {
    price?: number;
    mrpPrice?: number;
    salePrice?: number;
    isFree?: boolean;
    pricingMode?: 'single' | 'sizes' | 'weights';
    variants?: CatalogItemVariant[];
  } | null | undefined,
  selectedVariant?: CatalogItemVariant | null
): ProductPricingResult {
  if (!item) {
    return {
      sellingPrice: 0,
      originalPrice: null,
      hasDiscount: false,
      discountPercent: 0,
      savingsAmount: 0,
      isFree: false,
    };
  }

  // If a variant with an explicit price is selected (e.g. Weight/Pack variant), use that price live
  if (selectedVariant && typeof selectedVariant.price === 'number' && !isNaN(selectedVariant.price)) {
    const variantPrice = Math.max(0, selectedVariant.price);
    const mode = inferCatalogPricingMode(item as CatalogItem);
    const explicitMrp =
      mode !== 'weights' && typeof item.mrpPrice === 'number' && item.mrpPrice > variantPrice
        ? item.mrpPrice
        : mode !== 'weights' && typeof item.salePrice === 'number' && item.salePrice > variantPrice
        ? item.salePrice
        : null;
    const savingsAmount = explicitMrp ? explicitMrp - variantPrice : 0;
    const discountPercent =
      explicitMrp && savingsAmount > 0 ? Math.round((savingsAmount / explicitMrp) * 100) : 0;

    return {
      sellingPrice: variantPrice,
      originalPrice: savingsAmount > 0 ? explicitMrp : null,
      hasDiscount: savingsAmount > 0,
      discountPercent,
      savingsAmount: Math.max(0, savingsAmount),
      isFree: variantPrice === 0 && Boolean(item.isFree),
    };
  }

  if (item.isFree || item.price === 0) {
    // Wait: in weights mode a legacy item might have price=0 while variants have prices
    const mode = inferCatalogPricingMode(item as CatalogItem);
    if (mode === 'weights' && Array.isArray(item.variants) && item.variants.length > 0 && item.variants[0].price > 0) {
      return {
        sellingPrice: item.variants[0].price,
        originalPrice: null,
        hasDiscount: false,
        discountPercent: 0,
        savingsAmount: 0,
        isFree: false,
      };
    }
    return {
      sellingPrice: 0,
      originalPrice: null,
      hasDiscount: false,
      discountPercent: 0,
      savingsAmount: 0,
      isFree: true,
    };
  }

  const p1 = typeof item.price === 'number' ? item.price : Number(item.price) || 0;
  const rawMrp = item.mrpPrice !== undefined && item.mrpPrice !== null ? Number(item.mrpPrice) : null;
  if (rawMrp !== null && !isNaN(rawMrp) && rawMrp > p1) {
    const savingsAmount = rawMrp - p1;
    const discountPercent = Math.round((savingsAmount / rawMrp) * 100);
    return {
      sellingPrice: p1,
      originalPrice: rawMrp,
      hasDiscount: savingsAmount > 0,
      discountPercent,
      savingsAmount,
      isFree: false,
    };
  }

  const rawP2 = item.salePrice !== undefined && item.salePrice !== null ? Number(item.salePrice) : null;
  const p2 = rawP2 !== null && !isNaN(rawP2) && rawP2 > 0 ? rawP2 : null;

  if (p2 !== null && p2 !== p1) {
    const sellingPrice = Math.min(p1, p2);
    const originalPrice = Math.max(p1, p2);
    const savingsAmount = originalPrice - sellingPrice;
    const discountPercent = Math.round((savingsAmount / originalPrice) * 100);

    return {
      sellingPrice,
      originalPrice: savingsAmount > 0 ? originalPrice : null,
      hasDiscount: savingsAmount > 0,
      discountPercent: savingsAmount > 0 ? discountPercent : 0,
      savingsAmount: Math.max(0, savingsAmount),
      isFree: false,
    };
  }

  return {
    sellingPrice: p1,
    originalPrice: null,
    hasDiscount: false,
    discountPercent: 0,
    savingsAmount: 0,
    isFree: false,
  };
}

const STANDARD_SIZE_TOKENS = new Set([
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '2XL',
  '3XL',
  '4XL',
  'FREE SIZE',
  'ONESIZE',
]);

export function cleanSizeLabel(rawName: string): string {
  return String(rawName || '')
    .replace(/^Size:\s*/i, '')
    .trim();
}

/**
 * Infers pricing mode ('single' | 'sizes' | 'weights') safely for both new and legacy Firestore items.
 */
export function inferCatalogPricingMode(
  item: Pick<CatalogItem, 'pricingMode' | 'sizeOptions' | 'variants' | 'price'> | null | undefined
): 'single' | 'sizes' | 'weights' {
  if (!item) return 'single';
  if (item.pricingMode === 'single' || item.pricingMode === 'sizes' || item.pricingMode === 'weights') {
    if (item.pricingMode === 'sizes') {
      const hasSizes = (item.sizeOptions && item.sizeOptions.length > 0) || (item.variants && item.variants.length > 0);
      if (hasSizes) return 'sizes';
    }
    if (item.pricingMode === 'weights') {
      if (item.variants && item.variants.length > 0) return 'weights';
    }
    if (item.pricingMode === 'single') return 'single';
  }

  if (Array.isArray(item.sizeOptions) && item.sizeOptions.length > 0) {
    return 'sizes';
  }

  const variants = Array.isArray(item.variants) ? item.variants : [];
  if (variants.length === 0) return 'single';

  const allLookLikeSizes = variants.every((v) => {
    const raw = String(v.name || '').trim();
    const cleaned = cleanSizeLabel(raw).toUpperCase();
    return /^Size:\s*/i.test(raw) || STANDARD_SIZE_TOKENS.has(cleaned);
  });

  if (allLookLikeSizes) {
    const firstPrice = Number(variants[0]?.price ?? item.price ?? 0);
    const allSharePrice = variants.every((v) => Number(v.price ?? firstPrice) === firstPrice);
    if (allSharePrice) return 'sizes';
  }

  return 'weights';
}

/**
 * Normalizes option pills for sizes vs weights mode consistently across Storefront & ItemDetailModal.
 */
export function resolveCatalogVariantOptions(item: CatalogItem | null | undefined): {
  mode: 'single' | 'sizes' | 'weights';
  options: CatalogItemVariant[];
} {
  if (!item) return { mode: 'single', options: [] };
  const mode = inferCatalogPricingMode(item);
  const pricing = resolveProductPricing(item);

  if (mode === 'sizes') {
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      return {
        mode: 'sizes',
        options: item.variants.map((v) => ({
          ...v,
          name: cleanSizeLabel(v.name),
          price: pricing.sellingPrice,
        })),
      };
    }
    const labels = Array.isArray(item.sizeOptions) ? item.sizeOptions : [];
    return {
      mode: 'sizes',
      options: labels.map((sz) => ({
        id: `size_${sz.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name: cleanSizeLabel(sz),
        price: pricing.sellingPrice,
      })),
    };
  }

  if (mode === 'weights') {
    return {
      mode: 'weights',
      options: Array.isArray(item.variants) ? item.variants : [],
    };
  }

  return { mode: 'single', options: [] };
}
