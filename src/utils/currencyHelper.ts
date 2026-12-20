import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export type SupportedCurrencyCode =
  | 'INR'
  | 'USD'
  | 'SGD'
  | 'AED'
  | 'GBP'
  | 'EUR'
  | 'AUD'
  | 'CAD';

export interface CurrencyMeta {
  code: SupportedCurrencyCode;
  symbol: string;
  label: string;
  shortLabel: string;
  regionLabel: string;
  flag: string;
  /** Approximate INR value of 1 unit of this currency (used for display conversion & net payout estimation) */
  inrPerUnit: number;
  /** True when Razorpay treats this as an international card payment (3% + 18% GST = 3.54%) */
  isInternational: boolean;
}

export interface MultiCurrencyPlanPrice {
  monthlyPrice: number;
  yearlyPrice: number;
}

export type MultiCurrencyPricingMap = Record<SupportedCurrencyCode, MultiCurrencyPlanPrice>;

export const CURRENCY_STORAGE_KEY = 'pagebee_currency';
export const CURRENCY_CHANGED_EVENT = 'pagebee_currency_changed';
export const MULTI_CURRENCY_CHANGED_EVENT = 'pagebee_multi_currency_pricing_changed';
export const MULTI_CURRENCY_CACHE_KEY = 'pagebee_multi_currency_pricing_v1';
export const MULTI_CURRENCY_DOC_COLLECTION = 'platform_pricing_plans';
export const MULTI_CURRENCY_DOC_ID = 'pro_multi_currency';

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  {
    code: 'INR',
    symbol: '₹',
    label: 'INR ₹',
    shortLabel: 'INR ₹',
    regionLabel: 'India',
    flag: '🇮🇳',
    inrPerUnit: 1,
    isInternational: false,
  },
  {
    code: 'USD',
    symbol: '$',
    label: 'USD $',
    shortLabel: 'USD $',
    regionLabel: 'USA & Global',
    flag: '🇺🇸',
    inrPerUnit: 84,
    isInternational: true,
  },
  {
    code: 'SGD',
    symbol: 'S$',
    label: 'SGD S$',
    shortLabel: 'SGD S$',
    regionLabel: 'Singapore',
    flag: '🇸🇬',
    inrPerUnit: 63,
    isInternational: true,
  },
  {
    code: 'AED',
    symbol: 'AED ',
    label: 'AED',
    shortLabel: 'AED',
    regionLabel: 'UAE & Gulf',
    flag: '🇦🇪',
    inrPerUnit: 22.9,
    isInternational: true,
  },
  {
    code: 'GBP',
    symbol: '£',
    label: 'GBP £',
    shortLabel: 'GBP £',
    regionLabel: 'United Kingdom',
    flag: '🇬🇧',
    inrPerUnit: 106,
    isInternational: true,
  },
  {
    code: 'EUR',
    symbol: '€',
    label: 'EUR €',
    shortLabel: 'EUR €',
    regionLabel: 'Europe',
    flag: '🇪🇺',
    inrPerUnit: 91,
    isInternational: true,
  },
  {
    code: 'AUD',
    symbol: 'A$',
    label: 'AUD A$',
    shortLabel: 'AUD A$',
    regionLabel: 'Australia',
    flag: '🇦🇺',
    inrPerUnit: 55,
    isInternational: true,
  },
  {
    code: 'CAD',
    symbol: 'C$',
    label: 'CAD C$',
    shortLabel: 'CAD C$',
    regionLabel: 'Canada',
    flag: '🇨🇦',
    inrPerUnit: 61,
    isInternational: true,
  },
];

export const CURRENCY_META_MAP: Record<SupportedCurrencyCode, CurrencyMeta> = SUPPORTED_CURRENCIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<SupportedCurrencyCode, CurrencyMeta>,
);

export const DEFAULT_MULTI_CURRENCY_PRICING: MultiCurrencyPricingMap = {
  INR: { monthlyPrice: 99, yearlyPrice: 999 },
  USD: { monthlyPrice: 5, yearlyPrice: 49 },
  SGD: { monthlyPrice: 7, yearlyPrice: 65 },
  AED: { monthlyPrice: 19, yearlyPrice: 179 },
  GBP: { monthlyPrice: 4, yearlyPrice: 39 },
  EUR: { monthlyPrice: 5, yearlyPrice: 45 },
  AUD: { monthlyPrice: 8, yearlyPrice: 75 },
  CAD: { monthlyPrice: 7, yearlyPrice: 65 },
};

export function isSupportedCurrency(value: unknown): value is SupportedCurrencyCode {
  return typeof value === 'string' && value.toUpperCase() in CURRENCY_META_MAP;
}

export function normalizeCurrencyCode(value?: string | null): SupportedCurrencyCode {
  const upper = String(value || '').trim().toUpperCase();
  if (isSupportedCurrency(upper)) return upper;
  return 'INR';
}

export function getCurrencyMeta(code?: string | null): CurrencyMeta {
  return CURRENCY_META_MAP[normalizeCurrencyCode(code)];
}

/**
 * Zero-cost browser signal currency detection using timezone and locale.
 */
export function detectVisitorCurrency(): SupportedCurrencyCode {
  if (typeof window === 'undefined') return 'INR';

  try {
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved && isSupportedCurrency(saved)) {
      return saved.toUpperCase() as SupportedCurrencyCode;
    }
  } catch {
    // Ignore storage errors
  }

  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    tz = '';
  }

  const locale = (
    typeof navigator !== 'undefined'
      ? (navigator.languages?.[0] || navigator.language || '')
      : ''
  ).toLowerCase();

  // Canada check before generic America/*
  if (
    tz.startsWith('America/Toronto') ||
    tz.startsWith('America/Vancouver') ||
    tz.startsWith('America/Montreal') ||
    tz.startsWith('America/Edmonton') ||
    tz.startsWith('America/Winnipeg') ||
    tz.startsWith('America/Halifax') ||
    tz.startsWith('America/St_Johns') ||
    locale.endsWith('-ca')
  ) {
    return 'CAD';
  }

  if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta' || locale.endsWith('-in')) {
    return 'INR';
  }
  if (tz === 'Asia/Singapore' || locale.endsWith('-sg')) {
    return 'SGD';
  }
  if (
    tz === 'Asia/Dubai' ||
    tz === 'Asia/Riyadh' ||
    tz === 'Asia/Qatar' ||
    tz === 'Asia/Muscat' ||
    tz === 'Asia/Kuwait' ||
    tz === 'Asia/Bahrain' ||
    locale.endsWith('-ae') ||
    locale.endsWith('-sa') ||
    locale.endsWith('-qa')
  ) {
    return 'AED';
  }
  if (tz.startsWith('Australia/') || locale.endsWith('-au')) {
    return 'AUD';
  }
  if (tz === 'Europe/London' || locale.endsWith('-gb') || locale.endsWith('-uk')) {
    return 'GBP';
  }
  if (tz.startsWith('Europe/')) {
    return 'EUR';
  }
  if (tz.startsWith('America/')) {
    return 'USD';
  }

  return 'INR';
}

export function setPreferredCurrency(code: SupportedCurrencyCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, code);
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(CURRENCY_CHANGED_EVENT, { detail: code }));
}

export function getPreferredCurrency(): SupportedCurrencyCode {
  return detectVisitorCurrency();
}

/**
 * Clean psychological rounding for converted display prices:
 * e.g. ₹999 -> $12, ₹149 -> $2, ₹499 -> $6
 */
export function convertInrAmount(amountInInr: number, targetCurrency?: SupportedCurrencyCode | string | null): number {
  const numeric = Number(amountInInr);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;

  const code = normalizeCurrencyCode(targetCurrency);
  if (code === 'INR') return Math.round(numeric);

  const meta = CURRENCY_META_MAP[code];
  const rawConverted = numeric / meta.inrPerUnit;
  if (rawConverted < 1) return Math.max(1, Math.ceil(rawConverted));
  return Math.max(1, Math.round(rawConverted));
}

export function formatCurrencyAmount(amount: number, currency?: SupportedCurrencyCode | string | null): string {
  const code = normalizeCurrencyCode(currency);
  const meta = CURRENCY_META_MAP[code];
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const formattedNumber =
    code === 'INR'
      ? Math.round(safe).toLocaleString('en-IN')
      : Number.isInteger(safe)
      ? safe.toLocaleString('en-US')
      : safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${meta.symbol}${formattedNumber}`;
}

export function formatPrice(amountInInr: number, targetCurrency?: SupportedCurrencyCode | string | null): string {
  const code = normalizeCurrencyCode(targetCurrency);
  const converted = convertInrAmount(amountInInr, code);
  return formatCurrencyAmount(converted, code);
}

/**
 * Razorpay effective gateway fee estimate including 18% GST:
 * - Domestic INR: 2% + 18% GST = 2.36%
 * - International: 3% + 18% GST = 3.54%
 */
export function estimateNetInrPayout(
  amount: number,
  currency: SupportedCurrencyCode,
): {
  grossInr: number;
  feeRatePercent: number;
  feeInr: number;
  netInr: number;
} {
  const meta = CURRENCY_META_MAP[currency];
  const safeAmount = Math.max(0, Number(amount) || 0);
  const grossInr = safeAmount * meta.inrPerUnit;
  const feeRatePercent = meta.isInternational ? 3.54 : 2.36;
  const feeInr = grossInr * (feeRatePercent / 100);
  const netInr = Math.max(0, grossInr - feeInr);
  return {
    grossInr: Math.round(grossInr),
    feeRatePercent,
    feeInr: Math.round(feeInr * 100) / 100,
    netInr: Math.round(netInr),
  };
}

function mergeMultiCurrencyDefaults(raw: any): MultiCurrencyPricingMap {
  const source = raw?.prices || raw?.currencies || raw || {};
  const merged = {} as MultiCurrencyPricingMap;
  for (const c of SUPPORTED_CURRENCIES) {
    const entry = source?.[c.code];
    const def = DEFAULT_MULTI_CURRENCY_PRICING[c.code];
    const monthly = Number(entry?.monthlyPrice);
    const yearly = Number(entry?.yearlyPrice);
    merged[c.code] = {
      monthlyPrice: Number.isFinite(monthly) && monthly >= 0 ? monthly : def.monthlyPrice,
      yearlyPrice: Number.isFinite(yearly) && yearly >= 0 ? yearly : def.yearlyPrice,
    };
  }
  return merged;
}

export function getCachedMultiCurrencyPricing(): MultiCurrencyPricingMap {
  if (typeof window === 'undefined') return DEFAULT_MULTI_CURRENCY_PRICING;
  try {
    const raw = window.localStorage.getItem(MULTI_CURRENCY_CACHE_KEY);
    if (raw) {
      return mergeMultiCurrencyDefaults(JSON.parse(raw));
    }
  } catch {
    // Ignore cache errors
  }
  return DEFAULT_MULTI_CURRENCY_PRICING;
}

export async function fetchMultiCurrencyPricing(): Promise<MultiCurrencyPricingMap> {
  try {
    const snap = await getDoc(doc(db, MULTI_CURRENCY_DOC_COLLECTION, MULTI_CURRENCY_DOC_ID));
    if (snap.exists()) {
      const merged = mergeMultiCurrencyDefaults(snap.data());
      try {
        window.localStorage.setItem(MULTI_CURRENCY_CACHE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore storage errors
      }
      return merged;
    }
  } catch (err) {
    console.warn('Could not load multi-currency pricing from Firestore:', err);
  }
  return getCachedMultiCurrencyPricing();
}

export async function saveMultiCurrencyPricing(pricing: MultiCurrencyPricingMap): Promise<MultiCurrencyPricingMap> {
  const sanitized = mergeMultiCurrencyDefaults(pricing);
  const payload = {
    id: MULTI_CURRENCY_DOC_ID,
    name: 'Pro Multi-Currency Pricing',
    prices: sanitized,
    currencies: sanitized,
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, MULTI_CURRENCY_DOC_COLLECTION, MULTI_CURRENCY_DOC_ID), payload, {
    merge: true,
  });

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MULTI_CURRENCY_CACHE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(
      new CustomEvent(MULTI_CURRENCY_CHANGED_EVENT, { detail: sanitized }),
    );
  }

  return sanitized;
}

export function usePreferredCurrency(): [SupportedCurrencyCode, (code: SupportedCurrencyCode) => void] {
  const [currency, setCurrencyState] = useState<SupportedCurrencyCode>(() => detectVisitorCurrency());

  useEffect(() => {
    const onCurrencyChange = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (isSupportedCurrency(detail)) {
        setCurrencyState(detail.toUpperCase() as SupportedCurrencyCode);
      } else {
        setCurrencyState(detectVisitorCurrency());
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === CURRENCY_STORAGE_KEY && isSupportedCurrency(e.newValue)) {
        setCurrencyState(e.newValue.toUpperCase() as SupportedCurrencyCode);
      }
    };

    window.addEventListener(CURRENCY_CHANGED_EVENT, onCurrencyChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CURRENCY_CHANGED_EVENT, onCurrencyChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updateCurrency = useCallback((code: SupportedCurrencyCode) => {
    setCurrencyState(code);
    setPreferredCurrency(code);
  }, []);

  return [currency, updateCurrency];
}
