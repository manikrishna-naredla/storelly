import { BusinessProfile } from '../types';
import { isCreatorProfile } from './profileHelper';
import { isCreatorModuleEnabled, isCreatorModulePublished } from './creatorModuleManager';
import { detectSingleFocusModule } from './sectionVisibility';
import { mapModuleIdToSingleTargetView, resolvePublicPageConfig } from './publicPageControl';

export type CanonicalPublicView =
  | 'store'
  | 'bio'
  | 'portfolio'
  | 'card'
  | 'quote_pay'
  | 'consultations'
  | 'events'
  | 'quotes'
  | 'reviews'
  | 'recommendations'
  | 'offers'
  | 'reels'
  | 'vip'
  | 'stamp'
  | 'hub'
  | 'passes'
  | 'form'
  | 'menu'
  | null;

export interface PublicRouteInfo {
  isPublicRoute: boolean;
  slug: string | null;
  customDomainHost?: string | null;
  isSubdomainRoute?: boolean;
  explicitView: CanonicalPublicView;
  quotePayInfo: { businessId: string; requestId: string } | null;
  isExplicitPreview: boolean;
  canonicalPath: string | null;
  itemDeepLink: string | null;
  categoryDeepLink: string | null;
  formSlug?: string | null;
}

export const RESERVED_SUBDOMAINS = new Set([
  'www',
  'app',
  'admin',
  'api',
  'mail',
  'cdn',
  'staging',
  'dev',
  'static',
  'assets',
]);

export const RESERVED_SYSTEM_PATHS = new Set([
  '',
  'login',
  'signin',
  'signup',
  'register',
  'onboarding',
  'auth',
  'dashboard',
  'admin',
  'api',
  'assets',
  'favicon.ico',
  'portfolio',
  'p',
  'store',
  'digital',
  'card',
  'quote-pay',
  'consult',
  'consultations',
  'book',
  'events',
  'event',
  'quote',
  'quotes',
  'reviews',
  'testimonials',
  'recommendations',
  'affiliate',
  'picks',
  'catalog',
  'categories',
  'orders',
  'bookings',
  'customers',
  'offers',
  'analytics',
  'modules',
  'payments',
  'notifications',
  'biolink',
  'share',
  'settings',
  'profile',
  'index.html',
  'vite.svg',
  'stamp',
  'hub',
  'reels',
  'vip',
  'collection',
  'collections',
  'passes',
  'form',
  'menu',
  'widget.js',
  'privacy',
  'terms',
  'refund-policy',
  'contact',
  'master-admin',
  'tools',
]);

/**
 * Extracts tenant slug from wildcard subdomain hostnames like `<slug>.pagebee.in`.
 * Excludes platform hosts (`www.pagebee.in`, `app.pagebee.in`, `admin.pagebee.in`, etc.).
 */
export function extractSubdomainSlug(hostname?: string | null): string | null {
  if (!hostname) return null;
  const host = hostname.toLowerCase().trim().split(':')[0].replace(/\.$/, '');
  if (!host.endsWith('.pagebee.in')) return null;
  const prefix = host.slice(0, -'.pagebee.in'.length);
  if (!prefix || prefix.includes('.') || RESERVED_SUBDOMAINS.has(prefix)) {
    return null;
  }
  return prefix;
}

/**
 * Determines whether a hostname is a potential merchant custom domain
 * (never localhost, preview hosting domains, or pagebee.in itself).
 */
export function isCustomDomainCandidate(hostname?: string | null): boolean {
  if (!hostname) return false;
  const host = hostname.toLowerCase().trim().split(':')[0].replace(/\.$/, '');
  if (!host || !host.includes('.')) return false;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host)
  ) {
    return false;
  }
  if (
    host === 'pagebee.in' ||
    host.endsWith('.pagebee.in') ||
    host === 'storelly.in' ||
    host.endsWith('.storelly.in') ||
    host === 'storelly.com' ||
    host.endsWith('.storelly.com') ||
    host === 'storelly.app' ||
    host.endsWith('.storelly.app') ||
    host.endsWith('.run.app') ||
    host.endsWith('.vercel.app') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.aistudio.google.com') ||
    host.endsWith('.googleusercontent.com') ||
    host.endsWith('.netlify.app') ||
    host.endsWith('.github.dev') ||
    host.endsWith('.gitpod.io')
  ) {
    return false;
  }
  return true;
}

/**
 * Maps explicit subpaths on `<slug>.pagebee.in/...` or verified custom domains `https://brand.in/...`
 * to a canonical public view + optional collection deep-link.
 */
function parseTenantSubdomainSubpath(
  pathname: string,
  queryView: string | null,
  initialCategoryDeepLink: string | null
): {
  explicitView: CanonicalPublicView;
  categoryDeepLink: string | null;
  formSlug: string | null;
  canonicalPath: string;
} {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';

  // Collection deep link on subdomain: /collection/:collectionSlug or /collections/:collectionSlug
  const colMatch = cleanPath.match(/^\/(?:collection|collections)\/([^/?#]+)$/i);
  if (colMatch && colMatch[1]) {
    const colSlug = decodeURIComponent(colMatch[1]).trim();
    return {
      explicitView: 'store',
      categoryDeepLink: colSlug,
      formSlug: null,
      canonicalPath: `/collection/${colSlug}`,
    };
  }

  // Custom form deep link on subdomain: /form/:formSlug
  const formMatch = cleanPath.match(/^\/form\/([^/?#]+)$/i);
  if (formMatch && formMatch[1]) {
    const formSlug = decodeURIComponent(formMatch[1]).trim();
    return {
      explicitView: 'form',
      categoryDeepLink: initialCategoryDeepLink,
      formSlug,
      canonicalPath: `/form/${formSlug}`,
    };
  }

  // Subpaths on wildcard subdomain / custom domain
  const segmentMatch = cleanPath.match(/^\/([^/?#]+)$/i);
  const seg = segmentMatch?.[1]?.toLowerCase() || '';

  if (seg === 'offers' || seg === 'offer') {
    return { explicitView: 'offers', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/offers' };
  }
  if (seg === 'stamp') {
    return { explicitView: 'stamp', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/stamp' };
  }
  if (seg === 'hub') {
    return { explicitView: 'hub', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/hub' };
  }
  if (seg === 'passes' || seg === 'pass') {
    return { explicitView: 'passes', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/passes' };
  }
  if (seg === 'form' || seg === 'forms') {
    return { explicitView: 'form', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/form' };
  }
  if (seg === 'menu' || seg === 'rate-card' || seg === 'rates') {
    return { explicitView: 'menu', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/menu' };
  }
  if (seg === 'reels' || seg === 'reel') {
    return { explicitView: 'reels', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/reels' };
  }
  if (seg === 'vip') {
    return { explicitView: 'vip', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/vip' };
  }
  if (seg === 'reviews' || seg === 'review' || seg === 'testimonials') {
    return { explicitView: 'reviews', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/reviews' };
  }
  if (seg === 'store' || seg === 'digital' || seg === 'shop') {
    return { explicitView: 'store', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/store' };
  }
  if (seg === 'bio' || seg === 'links') {
    return { explicitView: 'bio', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/bio' };
  }
  if (seg === 'portfolio' || seg === 'p') {
    return { explicitView: 'portfolio', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/portfolio' };
  }
  if (seg === 'card') {
    return { explicitView: 'card', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/card' };
  }
  if (seg === 'consult' || seg === 'consultations' || seg === 'book') {
    return { explicitView: 'consultations', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/consult' };
  }
  if (seg === 'events' || seg === 'event') {
    return { explicitView: 'events', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/events' };
  }
  if (seg === 'quote' || seg === 'quotes') {
    return { explicitView: 'quotes', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/quote' };
  }
  if (seg === 'recommendations' || seg === 'affiliate' || seg === 'picks') {
    return { explicitView: 'recommendations', categoryDeepLink: initialCategoryDeepLink, formSlug: null, canonicalPath: '/affiliate' };
  }

  // Root `/` on subdomain/custom domain (honoring optional ?view=...)
  let explicitView: CanonicalPublicView = null;
  if (queryView === 'offers') explicitView = 'offers';
  else if (queryView === 'stamp') explicitView = 'stamp';
  else if (queryView === 'hub') explicitView = 'hub';
  else if (queryView === 'passes') explicitView = 'passes';
  else if (queryView === 'form') explicitView = 'form';
  else if (queryView === 'menu') explicitView = 'menu';
  else if (queryView === 'reels') explicitView = 'reels';
  else if (queryView === 'vip') explicitView = 'vip';
  else if (queryView === 'reviews' || queryView === 'testimonials') explicitView = 'reviews';
  else if (queryView === 'store' || queryView === 'digital' || queryView === 'shop') explicitView = 'store';
  else if (queryView === 'bio') explicitView = 'bio';
  else if (queryView === 'portfolio') explicitView = 'portfolio';
  else if (queryView === 'card') explicitView = 'card';
  else if (queryView === 'consult' || queryView === 'consultations' || queryView === 'bookings') explicitView = 'consultations';
  else if (queryView === 'events' || queryView === 'event') explicitView = 'events';
  else if (queryView === 'quote' || queryView === 'quotes') explicitView = 'quotes';
  else if (queryView === 'recommendations' || queryView === 'affiliate' || queryView === 'picks') explicitView = 'recommendations';

  return {
    explicitView,
    categoryDeepLink: initialCategoryDeepLink,
    formSlug: null,
    canonicalPath: '/',
  };
}

/**
 * Parses current URL (including wildcard `<slug>.pagebee.in` subdomains & custom domains)
 * and extracts canonical public routing parameters.
 * Single source of truth for public routing resolution.
 */
export function resolvePublicRouteFromUrl(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '',
  search = typeof window !== 'undefined' ? window.location.search : '',
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
): PublicRouteInfo {
  const urlParams = new URLSearchParams(search);
  const previewParam = urlParams.get('preview') || urlParams.get('mode');
  const isExplicitPreview = previewParam === 'true' || previewParam === 'owner';
  const itemDeepLink = urlParams.get('item');
  const categoryDeepLink = urlParams.get('category');
  const queryView = urlParams.get('view') || urlParams.get('tab');

  // 0. Quote Payment Route always resolves identically on any host: /quote-pay/:businessId/:requestId
  const quotePayMatch = pathname.match(/^\/quote-pay\/([^/?#]+)\/([^/?#]+)/i);
  if (quotePayMatch && quotePayMatch[1] && quotePayMatch[2]) {
    return {
      isPublicRoute: true,
      slug: null,
      customDomainHost: null,
      isSubdomainRoute: false,
      explicitView: 'quote_pay',
      quotePayInfo: {
        businessId: decodeURIComponent(quotePayMatch[1]).trim(),
        requestId: decodeURIComponent(quotePayMatch[2]).trim(),
      },
      isExplicitPreview,
      canonicalPath: `/quote-pay/${quotePayMatch[1]}/${quotePayMatch[2]}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 0b. Wildcard PageBee.in Subdomain (`<slug>.pagebee.in`) or Custom Domain (`brand.in`)
  // Note: `www.pagebee.in` and `app.pagebee.in` are excluded by `extractSubdomainSlug`.
  const subdomainSlug = extractSubdomainSlug(hostname);
  const cleanHost = (hostname || '').toLowerCase().trim().split(':')[0].replace(/\.$/, '');
  const isCustomHost = !subdomainSlug && isCustomDomainCandidate(cleanHost);

  if (subdomainSlug || isCustomHost) {
    // Allow /admin even if accidentally accessed, without hijacking it as a storefront view
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      return {
        isPublicRoute: false,
        slug: null,
        customDomainHost: null,
        isSubdomainRoute: false,
        explicitView: null,
        quotePayInfo: null,
        isExplicitPreview: false,
        canonicalPath: null,
        itemDeepLink: null,
        categoryDeepLink: null,
      };
    }

    const parsedSubpath = parseTenantSubdomainSubpath(pathname, queryView, categoryDeepLink);
    return {
      isPublicRoute: true,
      slug: subdomainSlug,
      customDomainHost: isCustomHost ? cleanHost : null,
      isSubdomainRoute: true,
      explicitView: parsedSubpath.explicitView,
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: parsedSubpath.canonicalPath,
      itemDeepLink,
      categoryDeepLink: parsedSubpath.categoryDeepLink,
      formSlug: parsedSubpath.formSlug,
    };
  }

  // 2. Creator 1:1 Consultations Route: /consult/:slug, /consultations/:slug, /book/:slug
  const consultMatch = pathname.match(/^\/(?:consult|consultations|book)\/([^/?#]+)/i);
  if (consultMatch && consultMatch[1]) {
    const slug = decodeURIComponent(consultMatch[1]).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'consultations',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/consult/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 3. Creator Events Route: /events/:slug, /event/:slug
  const eventMatch = pathname.match(/^\/(?:events|event)\/([^/?#]+)/i);
  if (eventMatch && eventMatch[1]) {
    const slug = decodeURIComponent(eventMatch[1]).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'events',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/events/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 4. Creator Custom Quotes Route: /quote/:slug, /quotes/:slug
  const quoteReqMatch = pathname.match(/^\/(?:quote|quotes)\/([^/?#]+)/i);
  if (quoteReqMatch && quoteReqMatch[1]) {
    const slug = decodeURIComponent(quoteReqMatch[1]).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'quotes',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/quote/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 5. Creator Reviews Route: /reviews/:slug, /testimonials/:slug
  const reviewMatch = pathname.match(/^\/(?:reviews|testimonials)\/([^/?#]+)/i);
  if (reviewMatch && reviewMatch[1]) {
    const slug = decodeURIComponent(reviewMatch[1]).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'reviews',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/reviews/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 6. Creator Recommendations & Affiliate Route: /affiliate/:slug (legacy /recommendations/:slug, /picks/:slug)
  const recsMatch = pathname.match(/^\/(?:recommendations|affiliate|picks)\/([^/?#]+)/i);
  if (recsMatch && recsMatch[1]) {
    const slug = decodeURIComponent(recsMatch[1]).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'recommendations',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/${slug}/affiliate`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 7. Creator Bio: /@:slug (with optional trailing slash)
  const bioMatch = pathname.match(/^\/@([^/?#]+)\/?$/i);
  if (bioMatch && bioMatch[1]) {
    const slug = decodeURIComponent(bioMatch[1]).trim().replace(/^@/, '');
    let explicitView: CanonicalPublicView = 'bio';
    if (queryView === 'store' || queryView === 'shop' || queryView === 'catalog' || queryView === 'digital') {
      explicitView = 'store';
    } else if (queryView === 'events' || queryView === 'event') {
      explicitView = 'events';
    } else if (queryView === 'consult' || queryView === 'consultations' || queryView === 'bookings') {
      explicitView = 'consultations';
    } else if (queryView === 'quote' || queryView === 'quotes') {
      explicitView = 'quotes';
    } else if (queryView === 'reviews' || queryView === 'testimonials') {
      explicitView = 'reviews';
    } else if (queryView === 'recommendations' || queryView === 'affiliate' || queryView === 'picks') {
      explicitView = 'recommendations';
    }

    return {
      isPublicRoute: true,
      slug,
      explicitView,
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: explicitView === 'bio' ? `/@${slug}` : `/@${slug}?view=${explicitView}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 7b. Creator Portfolio: /portfolio/:slug or /p/:slug
  const portfolioMatch = pathname.match(/^\/(?:portfolio|p)\/([^/?#]+)\/?$/i);
  if (portfolioMatch && portfolioMatch[1]) {
    const slug = decodeURIComponent(portfolioMatch[1]).trim().replace(/^@/, '');
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'portfolio',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/portfolio/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 8. Creator Digital Store alias: /digital/:slug
  const digitalMatch = pathname.match(/^\/digital\/([^/?#]+)\/?$/i);
  if (digitalMatch && digitalMatch[1]) {
    const slug = decodeURIComponent(digitalMatch[1]).trim().replace(/^@/, '');
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'store',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/store/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 9. Vendor Storefront or Creator Digital Store: /store/:slug (or /store/:slug/:subview)
  const storeMatch = pathname.match(/^\/store\/([^/?#]+)(?:\/([^/?#]+))?\/?$/i);
  if (storeMatch && storeMatch[1]) {
    const slug = decodeURIComponent(storeMatch[1]).trim().replace(/^@/, '');
    const subView = (storeMatch[2] || '').toLowerCase();
    let explicitView: CanonicalPublicView = 'store';
    if (subView === 'offers' || subView === 'offer') explicitView = 'offers';
    else if (subView === 'reels' || subView === 'reel') explicitView = 'reels';
    else if (subView === 'vip') explicitView = 'vip';
    else if (subView === 'stamp') explicitView = 'stamp';
    else if (subView === 'hub') explicitView = 'hub';
    else if (subView === 'passes' || subView === 'pass') explicitView = 'passes';
    else if (subView === 'form' || subView === 'forms') explicitView = 'form';
    else if (subView === 'menu' || subView === 'rate-card' || subView === 'rates') explicitView = 'menu';
    else if (subView === 'reviews' || subView === 'review' || subView === 'testimonials') explicitView = 'reviews';
    else if (subView === 'card') explicitView = 'card';
    else if (subView === 'portfolio' || subView === 'p') explicitView = 'portfolio';
    else if (subView === 'bio' || subView === 'links') explicitView = 'bio';
    else if (subView === 'consult' || subView === 'consultations' || subView === 'book') explicitView = 'consultations';
    else if (subView === 'events' || subView === 'event') explicitView = 'events';
    else if (subView === 'quote' || subView === 'quotes') explicitView = 'quotes';
    else if (subView === 'recommendations' || subView === 'affiliate' || subView === 'picks') explicitView = 'recommendations';
    else if (queryView === 'events' || queryView === 'event') {
      explicitView = 'events';
    } else if (queryView === 'consult' || queryView === 'consultations' || queryView === 'bookings') {
      explicitView = 'consultations';
    } else if (queryView === 'quote' || queryView === 'quotes') {
      explicitView = 'quotes';
    } else if (queryView === 'reviews' || queryView === 'testimonials') {
      explicitView = 'reviews';
    }

    return {
      isPublicRoute: true,
      slug,
      explicitView,
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: subView && explicitView !== 'store' ? `/${slug}/${explicitView}` : `/store/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 10. Trust Card Route: /card/:slug
  const cardMatch = pathname.match(/^\/card\/([^/?#]+)\/?$/i);
  if (cardMatch && cardMatch[1]) {
    const slug = decodeURIComponent(cardMatch[1]).trim().replace(/^@/, '');
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'card',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/card/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // 10b. Symmetric Growth & Standalone Module prefix routes: /offers/:slug, /reels/:slug, /vip/:slug, /stamp/:slug, /hub/:slug, /passes/:slug, /menu/:slug, /form/:slug
  const prefixGrowthMatch = pathname.match(/^\/(offers|reels|vip|stamp|hub|passes|menu|form)\/([^/?#]+)\/?$/i);
  if (prefixGrowthMatch && prefixGrowthMatch[1] && prefixGrowthMatch[2]) {
    const mod = prefixGrowthMatch[1].toLowerCase() as 'offers' | 'reels' | 'vip' | 'stamp' | 'hub' | 'passes' | 'menu' | 'form';
    const slug = decodeURIComponent(prefixGrowthMatch[2]).trim().replace(/^@/, '');
    return {
      isPublicRoute: true,
      slug,
      explicitView: mod,
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/${slug}/${mod}`,
      itemDeepLink,
      categoryDeepLink,
      formSlug: null,
    };
  }

  // 10b2. Collection Deep-Link Route: /:slug/collection/:collectionSlug (or /store/:slug/collection/:collectionSlug)
  const collectionMatch = pathname.match(/^(?:\/store)?\/([a-zA-Z0-9_.@-]+)\/collection\/([^/?#]+)\/?$/i);
  if (collectionMatch && collectionMatch[1] && collectionMatch[2]) {
    const rawCandidate = collectionMatch[1].replace(/^@/, '');
    const candidate = rawCandidate.toLowerCase();
    if (!RESERVED_SYSTEM_PATHS.has(candidate)) {
      const slug = decodeURIComponent(rawCandidate).trim();
      const collectionSlug = decodeURIComponent(collectionMatch[2]).trim();
      return {
        isPublicRoute: true,
        slug,
        explicitView: 'store',
        quotePayInfo: null,
        isExplicitPreview,
        canonicalPath: `/${slug}/collection/${collectionSlug}`,
        itemDeepLink,
        categoryDeepLink: collectionSlug,
        formSlug: null,
      };
    }
  }

  // 10b3. Custom Form Deep-Link Route: /:slug/form/:formSlug (or /store/:slug/form/:formSlug)
  const customFormMatch = pathname.match(/^(?:\/store)?\/([a-zA-Z0-9_.@-]+)\/form\/([^/?#]+)\/?$/i);
  if (customFormMatch && customFormMatch[1] && customFormMatch[2]) {
    const rawCandidate = customFormMatch[1].replace(/^@/, '');
    const candidate = rawCandidate.toLowerCase();
    if (!RESERVED_SYSTEM_PATHS.has(candidate)) {
      const slug = decodeURIComponent(rawCandidate).trim();
      const formSlug = decodeURIComponent(customFormMatch[2]).trim();
      return {
        isPublicRoute: true,
        slug,
        explicitView: 'form',
        quotePayInfo: null,
        isExplicitPreview,
        canonicalPath: `/${slug}/form/${formSlug}`,
        itemDeepLink,
        categoryDeepLink,
        formSlug,
      };
    }
  }

  // 10c. Standalone Public Module Sub-Routes: /:slug/:module
  const slugModuleMatch = pathname.match(
    /^\/([a-zA-Z0-9_.@-]+)\/(reviews?|testimonials|offers?|reels?|vip|stamp|hub|passes|pass|forms?|menu|rate-card|rates|store|shop|digital|portfolio|p|bio|links|card|consult|consultations|book|events?|quotes?|recommendations|affiliate|picks)\/?$/i
  );
  if (slugModuleMatch && slugModuleMatch[1] && slugModuleMatch[2]) {
    const rawCandidate = slugModuleMatch[1].replace(/^@/, '');
    const candidate = rawCandidate.toLowerCase();
    if (!RESERVED_SYSTEM_PATHS.has(candidate)) {
      const slug = decodeURIComponent(rawCandidate).trim();
      const modRaw = slugModuleMatch[2].toLowerCase();
      let explicitView: CanonicalPublicView = 'store';
      let canonicalPath = `/${slug}/${modRaw}`;
      if (modRaw === 'review' || modRaw === 'reviews' || modRaw === 'testimonials') {
        explicitView = 'reviews';
        canonicalPath = `/${slug}/reviews`;
      } else if (modRaw === 'offers' || modRaw === 'offer') {
        explicitView = 'offers';
        canonicalPath = `/${slug}/offers`;
      } else if (modRaw === 'reels' || modRaw === 'reel') {
        explicitView = 'reels';
        canonicalPath = `/${slug}/reels`;
      } else if (modRaw === 'vip') {
        explicitView = 'vip';
      } else if (modRaw === 'stamp') {
        explicitView = 'stamp';
      } else if (modRaw === 'hub') {
        explicitView = 'hub';
      } else if (modRaw === 'passes' || modRaw === 'pass') {
        explicitView = 'passes';
        canonicalPath = `/${slug}/passes`;
      } else if (modRaw === 'form' || modRaw === 'forms') {
        explicitView = 'form';
        canonicalPath = `/${slug}/form`;
      } else if (modRaw === 'menu' || modRaw === 'rate-card' || modRaw === 'rates') {
        explicitView = 'menu';
        canonicalPath = `/${slug}/menu`;
      } else if (modRaw === 'portfolio' || modRaw === 'p') {
        explicitView = 'portfolio';
        canonicalPath = `/portfolio/${slug}`;
      } else if (modRaw === 'bio' || modRaw === 'links') {
        explicitView = 'bio';
        canonicalPath = `/@${slug}`;
      } else if (modRaw === 'card') {
        explicitView = 'card';
        canonicalPath = `/card/${slug}`;
      } else if (modRaw === 'consult' || modRaw === 'consultations' || modRaw === 'book') {
        explicitView = 'consultations';
        canonicalPath = `/consult/${slug}`;
      } else if (modRaw === 'event' || modRaw === 'events') {
        explicitView = 'events';
        canonicalPath = `/events/${slug}`;
      } else if (modRaw === 'quote' || modRaw === 'quotes') {
        explicitView = 'quotes';
        canonicalPath = `/quote/${slug}`;
      } else if (modRaw === 'recommendations' || modRaw === 'affiliate' || modRaw === 'picks') {
        explicitView = 'recommendations';
        canonicalPath = `/${slug}/affiliate`;
      } else {
        explicitView = 'store';
        canonicalPath = `/store/${slug}`;
      }

      return {
        isPublicRoute: true,
        slug,
        explicitView,
        quotePayInfo: null,
        isExplicitPreview,
        canonicalPath,
        itemDeepLink,
        categoryDeepLink,
        formSlug: null,
      };
    }
  }

  // 11. Direct Root Handle Fallback: /:slug or /:slug/ (excluding reserved system paths)
  const rawHandleMatch = pathname.match(/^\/([a-zA-Z0-9_.-]+)\/?$/);
  if (rawHandleMatch && rawHandleMatch[1]) {
    const candidate = rawHandleMatch[1].toLowerCase();
    if (!RESERVED_SYSTEM_PATHS.has(candidate)) {
      const slug = decodeURIComponent(rawHandleMatch[1]).trim();
      let explicitView: CanonicalPublicView = null;
      if (queryView === 'events' || queryView === 'event') explicitView = 'events';
      else if (queryView === 'consult' || queryView === 'consultations' || queryView === 'bookings') explicitView = 'consultations';
      else if (queryView === 'quote' || queryView === 'quotes') explicitView = 'quotes';
      else if (queryView === 'reviews') explicitView = 'reviews';
      else if (queryView === 'bio') explicitView = 'bio';
      else if (queryView === 'portfolio') explicitView = 'portfolio';
      else if (queryView === 'store' || queryView === 'digital') explicitView = 'store';
      else if (queryView === 'offers') explicitView = 'offers';
      else if (queryView === 'reels') explicitView = 'reels';
      else if (queryView === 'vip') explicitView = 'vip';
      else if (queryView === 'stamp') explicitView = 'stamp';
      else if (queryView === 'hub') explicitView = 'hub';
      else if (queryView === 'passes') explicitView = 'passes';
      else if (queryView === 'form') explicitView = 'form';
      else if (queryView === 'menu') explicitView = 'menu';

      return {
        isPublicRoute: true,
        slug,
        explicitView,
        quotePayInfo: null,
        isExplicitPreview,
        canonicalPath: null,
        itemDeepLink,
        categoryDeepLink,
      };
    }
  }

  // 12. Query parameter fallbacks (e.g. ?store=..., ?bio=..., ?portfolio=..., ?consult=..., ?events=...)
  const queryStore = urlParams.get('store');
  if (queryStore && queryStore.trim()) {
    const slug = decodeURIComponent(queryStore).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'store',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/store/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryBio = urlParams.get('bio');
  if (queryBio && queryBio.trim()) {
    const slug = decodeURIComponent(queryBio).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'bio',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/@${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryPortfolio = urlParams.get('portfolio') || urlParams.get('p');
  if (queryPortfolio && queryPortfolio.trim()) {
    const slug = decodeURIComponent(queryPortfolio).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'portfolio',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/portfolio/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryConsult = urlParams.get('consult') || urlParams.get('consultations');
  if (queryConsult && queryConsult.trim()) {
    const slug = decodeURIComponent(queryConsult).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'consultations',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/consult/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryEvents = urlParams.get('events') || urlParams.get('event');
  if (queryEvents && queryEvents.trim()) {
    const slug = decodeURIComponent(queryEvents).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'events',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/events/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryQuote = urlParams.get('quote') || urlParams.get('quotes');
  if (queryQuote && queryQuote.trim()) {
    const slug = decodeURIComponent(queryQuote).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'quotes',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/quote/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryReviews = urlParams.get('reviews') || urlParams.get('testimonials');
  if (queryReviews && queryReviews.trim()) {
    const slug = decodeURIComponent(queryReviews).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'reviews',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/reviews/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  const queryCard = urlParams.get('card');
  if (queryCard && queryCard.trim()) {
    const slug = decodeURIComponent(queryCard).trim();
    return {
      isPublicRoute: true,
      slug,
      explicitView: 'card',
      quotePayInfo: null,
      isExplicitPreview,
      canonicalPath: `/card/${slug}`,
      itemDeepLink,
      categoryDeepLink,
    };
  }

  // Non-public route (dashboard, admin, login, etc.)
  return {
    isPublicRoute: false,
    slug: null,
    customDomainHost: null,
    isSubdomainRoute: false,
    explicitView: null,
    quotePayInfo: null,
    isExplicitPreview: false,
    canonicalPath: null,
    itemDeepLink: null,
    categoryDeepLink: null,
  };
}

/**
 * Resolves the target view mode and canonical URL path for a loaded business profile.
 * Respects explicit view requests, wildcard subdomain routes, and custom domain routes.
 */
export function resolveTargetViewForBusiness(
  route: PublicRouteInfo,
  business: BusinessProfile
): {
  targetView: 'store' | 'bio' | 'portfolio' | 'card' | 'consultations' | 'events' | 'quotes' | 'reviews' | 'recommendations' | 'offers' | 'reels' | 'vip' | 'stamp' | 'hub' | 'passes' | 'form' | 'menu';
  canonicalPath: string;
} {
  const isCreator = isCreatorProfile(business);
  const slug = business.slug || route.slug || business.id;
  const isSubdomainOrCustom = Boolean(route.isSubdomainRoute || route.customDomainHost);
  const rootCanonicalPath = isSubdomainOrCustom ? '/' : `/${slug}`;

  const subPathFor = (view: Exclude<CanonicalPublicView, null | 'quote_pay'>): string => {
    if (!isSubdomainOrCustom) {
      if (view === 'bio') return `/${slug}`;
      if (view === 'portfolio') return `/portfolio/${slug}`;
      if (view === 'consultations') return `/consult/${slug}`;
      if (view === 'events') return `/events/${slug}`;
      if (view === 'quotes') return `/quote/${slug}`;
      if (view === 'recommendations') return `/${slug}/affiliate`;
      if (view === 'card') return `/card/${slug}`;
      if (view === 'form') {
        return route.formSlug ? `/${slug}/form/${route.formSlug}` : `/${slug}/form`;
      }
      if (view === 'store') {
        return route.categoryDeepLink ? `/${slug}/collection/${route.categoryDeepLink}` : `/${slug}`;
      }
      return `/${slug}/${view}`;
    }
    if (view === 'store') {
      return route.categoryDeepLink ? `/collection/${route.categoryDeepLink}` : '/';
    }
    if (view === 'form') {
      return route.formSlug ? `/form/${route.formSlug}` : '/form';
    }
    if (view === 'consultations') return '/consult';
    if (view === 'quotes') return '/quote';
    if (view === 'recommendations') return '/affiliate';
    return `/${view}`;
  };

  const activeCfg = resolvePublicPageConfig(business);
  const rootTargetView: CanonicalPublicView = business.specializedTemplate
    ? 'store'
    : activeCfg.mode === 'bio_selected'
    ? 'bio'
    : mapModuleIdToSingleTargetView(activeCfg.selectedSingleModule || (isCreator ? 'bio' : 'storefront'));

  // 1. Explicit module view requests:
  if (route.explicitView && route.explicitView !== 'quote_pay' && route.explicitView !== 'store') {
    const isRootMatchingExplicit =
      !route.formSlug &&
      !route.categoryDeepLink &&
      !route.itemDeepLink &&
      route.explicitView === rootTargetView &&
      activeCfg.mode === 'single_module';
    return {
      targetView: route.explicitView,
      canonicalPath: isRootMatchingExplicit ? rootCanonicalPath : subPathFor(route.explicitView),
    };
  }

  if (route.explicitView === 'store') {
    if (
      !route.categoryDeepLink &&
      !route.itemDeepLink &&
      business.publicPageConfig &&
      !route.isExplicitPreview
    ) {
      if (activeCfg.mode === 'bio_selected') {
        return { targetView: 'bio', canonicalPath: rootCanonicalPath };
      }
      if (activeCfg.mode === 'single_module' && activeCfg.selectedSingleModule) {
        return {
          targetView: mapModuleIdToSingleTargetView(activeCfg.selectedSingleModule),
          canonicalPath: rootCanonicalPath,
        };
      }
    }

    if (
      business.pageMode === 'single_focus' &&
      !route.categoryDeepLink &&
      !route.itemDeepLink
    ) {
      const singleFocus = detectSingleFocusModule(business);
      if (singleFocus) {
        return {
          targetView: singleFocus.targetView,
          canonicalPath: rootCanonicalPath,
        };
      }
    }

    // Creator smart resolution:
    // If a creator hasn't enabled the digital products module, gracefully route visitors
    // to their active creator experience (Portfolio, Bio Link, Consultations, Events, etc.)
    if (isCreator && !route.isExplicitPreview && !route.categoryDeepLink) {
      const hasDigitalStore = isCreatorModuleEnabled(business, 'digital_products');
      if (!hasDigitalStore) {
        if (isCreatorModuleEnabled(business, 'portfolio')) {
          return {
            targetView: 'portfolio',
            canonicalPath: rootTargetView === 'portfolio' ? rootCanonicalPath : subPathFor('portfolio'),
          };
        }
        if (isCreatorModuleEnabled(business, 'universal_links')) {
          return { targetView: 'bio', canonicalPath: rootCanonicalPath };
        }
        if (isCreatorModuleEnabled(business, 'booking_appointments')) {
          return {
            targetView: 'consultations',
            canonicalPath: rootTargetView === 'consultations' ? rootCanonicalPath : subPathFor('consultations'),
          };
        }
        if (isCreatorModuleEnabled(business, 'events_tickets')) {
          return {
            targetView: 'events',
            canonicalPath: rootTargetView === 'events' ? rootCanonicalPath : subPathFor('events'),
          };
        }
        if (isCreatorModuleEnabled(business, 'custom_quotes')) {
          return {
            targetView: 'quotes',
            canonicalPath: rootTargetView === 'quotes' ? rootCanonicalPath : subPathFor('quotes'),
          };
        }
        if (isCreatorModuleEnabled(business, 'reviews')) {
          return {
            targetView: 'reviews',
            canonicalPath: rootTargetView === 'reviews' ? rootCanonicalPath : subPathFor('reviews'),
          };
        }
        if (isCreatorModuleEnabled(business, 'affiliate_products')) {
          return {
            targetView: 'recommendations',
            canonicalPath: rootTargetView === 'recommendations' ? rootCanonicalPath : subPathFor('recommendations'),
          };
        }
      }
    }
    return { targetView: 'store', canonicalPath: subPathFor('store') };
  }

  // 2. Explicit Public Page Display Configuration on root handle `/{slug}` or subdomain `/`
  if (!route.categoryDeepLink && !route.itemDeepLink && business.publicPageConfig) {
    const cfg = resolvePublicPageConfig(business);
    if (cfg.mode === 'bio_selected') {
      return { targetView: 'bio', canonicalPath: rootCanonicalPath };
    }
    if (cfg.mode === 'single_module' && cfg.selectedSingleModule) {
      return {
        targetView: mapModuleIdToSingleTargetView(cfg.selectedSingleModule),
        canonicalPath: rootCanonicalPath,
      };
    }
  }

  // 2b. Legacy Single-Focus Mode at root handle `/{slug}` or subdomain `/`
  if (
    business.pageMode === 'single_focus' &&
    !route.categoryDeepLink &&
    !route.itemDeepLink
  ) {
    const singleFocus = detectSingleFocusModule(business);
    if (singleFocus) {
      return {
        targetView: singleFocus.targetView,
        canonicalPath: rootCanonicalPath,
      };
    }
  }

  // 3. Handle Root Handle `/{slug}` or Subdomain Root `/`:
  if (!isCreator) {
    if (
      Array.isArray(business.enabledModules) &&
      business.enabledModules.includes('bio') &&
      business.primaryDestination === 'biolink'
    ) {
      return { targetView: 'bio', canonicalPath: rootCanonicalPath };
    }
    return { targetView: 'store', canonicalPath: rootCanonicalPath };
  }

  // For Creators, root handle resolves according to their configured primary destination
  // while keeping canonicalPath strictly as `/{slug}` (or `/` on subdomain/custom domain).
  const preferred = business.primaryDestination;
  if (preferred === 'biolink') {
    return { targetView: 'bio', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'portfolio') {
    return { targetView: 'portfolio', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'store') {
    return { targetView: 'store', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'consultations') {
    return { targetView: 'consultations', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'events') {
    return { targetView: 'events', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'quotes') {
    return { targetView: 'quotes', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'reviews') {
    return { targetView: 'reviews', canonicalPath: rootCanonicalPath };
  }
  if (preferred === 'recommendations') {
    return { targetView: 'recommendations', canonicalPath: rootCanonicalPath };
  }

  // Default creator fallback priority if preferred is not set:
  if (isCreatorModuleEnabled(business, 'universal_links') && !isCreatorModuleEnabled(business, 'portfolio')) {
    return { targetView: 'bio', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'portfolio')) {
    return { targetView: 'portfolio', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'universal_links')) {
    return { targetView: 'bio', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'digital_products')) {
    return { targetView: 'store', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'events_tickets')) {
    return { targetView: 'events', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'booking_appointments')) {
    return { targetView: 'consultations', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'reviews')) {
    return { targetView: 'reviews', canonicalPath: rootCanonicalPath };
  }
  if (isCreatorModuleEnabled(business, 'affiliate_products')) {
    return { targetView: 'recommendations', canonicalPath: rootCanonicalPath };
  }

  return { targetView: 'bio', canonicalPath: rootCanonicalPath };
}

export interface ModuleStatusResult {
  isAvailable: boolean;
  title: string;
  message: string;
}

/**
 * Checks whether the target module is published/enabled for public viewing.
 * Returns clean unavailable information when disabled, preventing silent fallbacks.
 */
export function verifyModuleAvailability(
  business: BusinessProfile,
  targetView: CanonicalPublicView,
  isExplicitOwnerPreview: boolean
): ModuleStatusResult {
  const isCreator = isCreatorProfile(business);
  const modules = business.modules || {};

  // 1. Account status checks
  if (business.status === 'deleted' || business.status === 'suspended') {
    const typeLabel =
      targetView === 'bio'
        ? 'Bio Link'
        : targetView === 'portfolio'
        ? 'Portfolio'
        : targetView === 'card'
        ? 'Visiting Card'
        : targetView === 'consultations'
        ? 'Consultations'
        : targetView === 'events'
        ? 'Events'
        : targetView === 'quotes'
        ? 'Quotes'
        : 'Store';
    return {
      isAvailable: false,
      title: business.status === 'suspended' ? `${typeLabel} Suspended` : `${typeLabel} Inactive`,
      message:
        business.status === 'suspended'
          ? `This ${typeLabel.toLowerCase()} has been suspended by the platform administrator.`
          : `This ${typeLabel.toLowerCase()} is currently inactive.`,
    };
  }

  // 2. Store maintenance mode
  if (business.maintenanceMode || business.status === 'maintenance') {
    return {
      isAvailable: false,
      title: 'Store Under Maintenance',
      message:
        business.maintenanceMessage ||
        'We are currently offline for scheduled maintenance. Please check back shortly!',
    };
  }

  // 3. Draft status (only bypassed if explicit owner preview)
  if (!isExplicitOwnerPreview && (business.publicProfileStatus === 'draft' || business.status === 'draft')) {
    return {
      isAvailable: false,
      title: 'Coming Soon',
      message: 'This profile is currently in draft mode and has not yet been published.',
    };
  }

  // 4. View-specific module checks
  switch (targetView) {
    case 'bio': {
      const bioViaWorkspace =
        (Array.isArray(business.enabledModules) && business.enabledModules.includes('bio')) ||
        business.publicPageConfig?.mode === 'bio_selected' ||
        (business.publicPageConfig?.mode === 'single_module' &&
          business.publicPageConfig.selectedSingleModule === 'bio') ||
        Boolean(modules.universal_links || modules.bio_links || modules.biolink);
      const isEnabled = isCreatorModuleEnabled(business, 'universal_links') || bioViaWorkspace;
      const isPublished = isCreatorModulePublished(business, 'universal_links') || bioViaWorkspace;
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Universal Bio Link Inactive' : 'Universal Bio Link Unpublished',
        message: !isEnabled
          ? `The bio link profile for ${business.name} is currently disabled.`
          : `The bio link profile for ${business.name} has not yet been published.`,
      };
    }

    case 'portfolio': {
      const isEnabled = isCreatorModuleEnabled(business, 'portfolio');
      const isPublished = isCreatorModulePublished(business, 'portfolio');
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Portfolio Showcase Inactive' : 'Portfolio Showcase Unpublished',
        message: !isEnabled
          ? `The portfolio showcase for ${business.name} is currently disabled.`
          : `The portfolio showcase for ${business.name} has not yet been published.`,
      };
    }

    case 'consultations': {
      const isEnabled = isCreator
        ? isCreatorModuleEnabled(business, 'booking_appointments')
        : Boolean(modules.booking_appointments);
      const isPublished = isCreator
        ? isCreatorModulePublished(business, 'booking_appointments')
        : isEnabled;
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Consultations Inactive' : 'Consultations Unpublished',
        message: !isEnabled
          ? `1:1 consultations for ${business.name} are currently not active.`
          : `1:1 consultations for ${business.name} have not yet been published.`,
      };
    }

    case 'events': {
      const isEnabled = isCreator
        ? isCreatorModuleEnabled(business, 'events_tickets')
        : Boolean(modules.events_tickets || modules.events_ticketing);
      const isPublished = isCreator
        ? isCreatorModulePublished(business, 'events_tickets')
        : isEnabled;
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Events & Workshops Inactive' : 'Events & Workshops Unpublished',
        message: !isEnabled
          ? `Events and workshops for ${business.name} are currently not active.`
          : `Events and workshops for ${business.name} have not yet been published.`,
      };
    }

    case 'quotes': {
      const isEnabled = isCreator
        ? isCreatorModuleEnabled(business, 'custom_quotes')
        : Boolean(modules.custom_quotes);
      const isPublished = isCreator
        ? isCreatorModulePublished(business, 'custom_quotes')
        : isEnabled;
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Custom Quotes Inactive' : 'Custom Quotes Unpublished',
        message: !isEnabled
          ? `Custom project quotes for ${business.name} are currently not accepting inquiries.`
          : `Custom project quotes for ${business.name} have not yet been published.`,
      };
    }

    case 'reviews': {
      const isEnabled = isCreator
        ? isCreatorModuleEnabled(business, 'reviews')
        : modules.reviews !== false;
      const isPublished = isCreator
        ? isCreatorModulePublished(business, 'reviews')
        : isEnabled;
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Reviews Inactive' : 'Reviews Unpublished',
        message: !isEnabled
          ? `Customer reviews for ${business.name} are currently inactive.`
          : `Customer reviews for ${business.name} are not currently published.`,
      };
    }

    case 'recommendations': {
      const isEnabled = isCreator
        ? isCreatorModuleEnabled(business, 'affiliate_products')
        : modules.affiliate_products !== false;
      const isPublished = isCreator
        ? isCreatorModulePublished(business, 'affiliate_products')
        : modules.affiliate_products !== false;
      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: !isEnabled ? 'Recommendations Inactive' : 'Recommendations Unpublished',
        message: !isEnabled
          ? `Recommended products for ${business.name} are currently not active.`
          : `Recommended products for ${business.name} have not yet been published.`,
      };
    }

    case 'card': {
      const isEnabled = business.trustCardSettings?.enabled !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Visiting Card Unavailable',
        message: `The digital trust card for ${business.name} is not currently active.`,
      };
    }

    case 'offers': {
      const isEnabled = modules.offers !== false && modules.offers_promotions !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Offers & Gift Passes Paused',
        message: `Exclusive counter offers for ${business.name} are currently paused.`,
      };
    }

    case 'reels': {
      const isEnabled = modules.reel_finder !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Reel Code Finder Paused',
        message: `The Reel Code finder for ${business.name} is currently paused.`,
      };
    }

    case 'vip': {
      const isEnabled = modules.vip_club !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'VIP Offer Club Paused',
        message: `The VIP Offer Club for ${business.name} is currently paused.`,
      };
    }

    case 'stamp': {
      const isEnabled = modules.stamp_card !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Digital Stamp Card Paused',
        message: `The loyalty stamp card for ${business.name} is currently paused.`,
      };
    }

    case 'hub': {
      const isEnabled = modules.counter_hub !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Smart Counter Hub Paused',
        message: `The Smart Counter Hub for ${business.name} is currently paused.`,
      };
    }

    case 'passes': {
      const isEnabled = modules.membership_passes !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Membership Passes Paused',
        message: `Service & Membership Passes for ${business.name} are currently paused.`,
      };
    }

    case 'form': {
      const isEnabled = modules.custom_forms !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Custom Form Paused',
        message: `This enquiry form for ${business.name} is currently paused.`,
      };
    }

    case 'menu': {
      const isEnabled = modules.rate_card !== false;
      return {
        isAvailable: isEnabled || isExplicitOwnerPreview,
        title: 'Rate Card & Price List Paused',
        message: `The digital rate card for ${business.name} is currently paused.`,
      };
    }

    case 'store':
    default: {
      if (business.specializedTemplate) {
        return {
          isAvailable: true,
          title: 'Active',
          message: 'Profile is publicly active.',
        };
      }
      let isEnabled = false;
      let isPublished = false;
      const prefersPhysicalStore =
        business.publicPageConfig?.selectedSingleModule === 'storefront' ||
        (Array.isArray(business.enabledModules) &&
          business.enabledModules.includes('storefront') &&
          !business.enabledModules.includes('digital_products'));
      if (isCreator && !prefersPhysicalStore) {
        isEnabled = isCreatorModuleEnabled(business, 'digital_products');
        isPublished = isCreatorModulePublished(business, 'digital_products');
      } else {
        isEnabled =
          !business.modules ||
          business.storefrontActive === true ||
          Boolean(
            modules.products ||
              modules.services ||
              modules.menu ||
              modules.rooms ||
              modules.vehicles ||
              modules.cart_ordering ||
              modules.table_delivery ||
              modules.inquiries ||
              modules.catalog ||
              modules.booking_appointments ||
              modules.custom_quotes ||
              modules.events_tickets
          );
        isPublished = isEnabled;
      }

      return {
        isAvailable: (isEnabled && isPublished) || isExplicitOwnerPreview,
        title: isExplicitOwnerPreview
          ? 'Your page is currently in Draft mode'
          : 'This page is currently private or offline',
        message: isExplicitOwnerPreview
          ? `Publish ${business.name} to make it visible to visitors.`
          : 'The owner has temporarily set this page offline. Please check back later.',
      };
    }
  }
}
