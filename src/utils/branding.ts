import { BusinessProfile } from '../types';
import { PlatformBrandingConfig } from '../types/admin';

export const DEFAULT_BRANDING_CONFIG: PlatformBrandingConfig = {
  siteName: 'PageBee.in',
  logoUrl: '',
  faviconUrl: '/favicon.svg',
};

const isLegacyBrandingName = (name?: string | null): boolean => {
  if (!name) return true;
  const normalized = name.trim().toLowerCase();
  return normalized === '' || normalized === 'storelly' || normalized === 'storellyos' || normalized === 'storelly os';
};

const isLegacyBrandingAsset = (url?: string | null): boolean => {
  if (!url) return true;
  const normalized = url.trim().toLowerCase();
  return normalized === '' || normalized.includes('main logo.jpg') || normalized.includes('storelly');
};

// In-memory branding cache initialized from localStorage (migrating away from legacy Storelly defaults)
let cachedBranding: PlatformBrandingConfig = (() => {
  if (typeof window !== 'undefined') {
    try {
      const savedName = localStorage.getItem('pagebee_branding_name') || localStorage.getItem('storelly_branding_name');
      const savedLogo = localStorage.getItem('pagebee_branding_logo') || localStorage.getItem('storelly_branding_logo');
      const savedFavicon =
        localStorage.getItem('pagebee_branding_favicon') || localStorage.getItem('storelly_branding_favicon');
      return {
        siteName: isLegacyBrandingName(savedName) ? DEFAULT_BRANDING_CONFIG.siteName : savedName!,
        logoUrl: isLegacyBrandingAsset(savedLogo) ? DEFAULT_BRANDING_CONFIG.logoUrl : savedLogo!,
        faviconUrl: isLegacyBrandingAsset(savedFavicon) ? DEFAULT_BRANDING_CONFIG.faviconUrl : savedFavicon!,
      };
    } catch {}
  }
  return { ...DEFAULT_BRANDING_CONFIG };
})();

// Immediately sync favicon to DOM if in browser environment
if (typeof document !== 'undefined') {
  try {
    let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = cachedBranding.faviconUrl || DEFAULT_BRANDING_CONFIG.faviconUrl;
  } catch {}
}

export function setCachedBranding(branding: Partial<PlatformBrandingConfig>) {
  const sanitizedSiteName =
    branding.siteName !== undefined
      ? isLegacyBrandingName(branding.siteName)
        ? DEFAULT_BRANDING_CONFIG.siteName
        : branding.siteName
      : cachedBranding.siteName;

  const sanitizedLogoUrl =
    branding.logoUrl !== undefined
      ? isLegacyBrandingAsset(branding.logoUrl)
        ? DEFAULT_BRANDING_CONFIG.logoUrl
        : branding.logoUrl
      : cachedBranding.logoUrl;

  const sanitizedFaviconUrl =
    branding.faviconUrl !== undefined
      ? isLegacyBrandingAsset(branding.faviconUrl)
        ? DEFAULT_BRANDING_CONFIG.faviconUrl
        : branding.faviconUrl
      : cachedBranding.faviconUrl;

  cachedBranding = {
    ...cachedBranding,
    siteName: sanitizedSiteName,
    logoUrl: sanitizedLogoUrl,
    faviconUrl: sanitizedFaviconUrl,
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('pagebee_branding_name', cachedBranding.siteName);
      localStorage.setItem('pagebee_branding_logo', cachedBranding.logoUrl);
      localStorage.setItem('pagebee_branding_favicon', cachedBranding.faviconUrl);
    } catch {}
  }

  // Sync to DOM favicon if provided
  if (typeof document !== 'undefined' && cachedBranding.faviconUrl) {
    try {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = cachedBranding.faviconUrl;
    } catch {}
  }
}

export function getAppLogo(): string {
  return cachedBranding.logoUrl || DEFAULT_BRANDING_CONFIG.logoUrl;
}

export function getAppName(): string {
  return cachedBranding.siteName || DEFAULT_BRANDING_CONFIG.siteName;
}

export function getAppFavicon(): string {
  return cachedBranding.faviconUrl || DEFAULT_BRANDING_CONFIG.faviconUrl;
}

export function getBusinessLogo(business?: BusinessProfile | null): string | null {
  if (!business) return null;
  const b = business as any;
  const logo =
    b.logo ||
    b.profileImage ||
    b.branding?.logoUrl ||
    b.branding?.logo ||
    b.avatar ||
    b.avatarUrl ||
    b.photoURL ||
    b.logoUrl ||
    null;
  if (typeof logo === 'string' && logo.trim().length > 0) {
    return logo.trim();
  }
  return null;
}

export const PAGEBEE_CANONICAL_ORIGIN = 'https://pagebee.in';

export function formatPageBeeShareUrl(businessOrSlug: any, subpath = ''): string {
  const cleanSubpath = subpath
    ? subpath.startsWith('/') || subpath.startsWith('?')
      ? subpath
      : `/${subpath}`
    : '';

  if (typeof businessOrSlug === 'object' && businessOrSlug !== null) {
    const rawDomain = String(businessOrSlug.customDomain || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .split(':')[0]
      .replace(/\.$/, '');
    if (rawDomain && businessOrSlug.customDomainVerified !== false) {
      const normalizedCustom = rawDomain === 'www.pagebee.in' ? 'pagebee.in' : rawDomain;
      return `https://${normalizedCustom}${cleanSubpath}`;
    }
    const rawSlug = String(businessOrSlug.slug || businessOrSlug.username || businessOrSlug.id || '')
      .trim()
      .replace(/^@+/, '')
      .replace(/\/(bio|store)\/?$/i, '');
    return rawSlug
      ? `${PAGEBEE_CANONICAL_ORIGIN}/${encodeURIComponent(rawSlug)}${cleanSubpath}`
      : `${PAGEBEE_CANONICAL_ORIGIN}${cleanSubpath}`;
  }

  const rawSlug = String(businessOrSlug || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\/(bio|store)\/?$/i, '');
  return rawSlug
    ? `${PAGEBEE_CANONICAL_ORIGIN}/${encodeURIComponent(rawSlug)}${cleanSubpath}`
    : `${PAGEBEE_CANONICAL_ORIGIN}${cleanSubpath}`;
}

export function resolvePreviewableHref(url: string): string {
  if (!url || typeof window === 'undefined' || !window.location?.origin) return url;
  const host = (window.location.hostname || '').toLowerCase();
  const isProdPageBee = host === 'pagebee.in' || host === 'www.pagebee.in' || host.endsWith('.pagebee.in');
  if (isProdPageBee) return url;
  if (url.startsWith(`${PAGEBEE_CANONICAL_ORIGIN}/`)) {
    return `${window.location.origin}${url.slice(PAGEBEE_CANONICAL_ORIGIN.length)}`;
  }
  if (url === PAGEBEE_CANONICAL_ORIGIN) {
    return window.location.origin;
  }
  return url;
}

