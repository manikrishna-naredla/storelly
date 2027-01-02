import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  writeBatch,
  runTransaction
} from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { firestoreSyncManager } from './firestoreSyncService';
import { deleteImageFromStorage, uploadToCloudinary } from './cloudinary';
import {
  cachedFirestoreRead,
  evictLocalCacheKeys,
  invalidateReadCache,
  isFirestoreQuotaError,
  isQuotaCooldownActive,
  markQuotaExceeded,
} from '../utils/firestoreQuotaGuard';
import {
  getNextBottomBioLinkOrder,
  normalizeBioLinksOrder,
  sortBioLinks,
} from '../utils/bioLinkOrder';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo: auth?.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
import {
  BusinessProfile,
  Category,
  CatalogItem,
    Order,
  Booking,
  Customer,
  Review,
  Notification,
  Offer,
  AnalyticsSummary,
  OrderStatus,
  BookingStatus,
  PortfolioItem,
  Testimonial,
  PortfolioSettings,
  EventItem,
  EventTicket,
  CustomQuoteRequest,
  EventStatus,
  EventFormat,
  QuoteRequestStatus,
  AffiliateProductItem,
  CreatorAnalyticsSummary,
  CanonicalAnalyticsEventType,
  Expense,
} from '../types';

/**
 * Sanitize object for Firestore: recursively remove all keys with `undefined` values
 * to prevent Firestore "Function setDoc() called with invalid data. Unsupported field value: undefined" errors.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)) as any;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleaned[key] = sanitizeForFirestore(value);
      }
    }
    return cleaned as any;
  }
  return data;
}

/**
 * Generate URL-friendly slug
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const CANONICAL_APP_DOMAIN =
  (typeof window !== 'undefined' && window.location?.origin) ||
  (typeof process !== 'undefined' && process.env?.APP_BASE_URL) ||
  'http://localhost:3000';

export const CANONICAL_PRODUCTION_URL = 'https://pagebee.in';
export const PAGEBEE_ROOT_DOMAIN = 'pagebee.in';

function normalizeDomainHost(domain?: string | null): string {
  return (domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/\.$/, '');
}

function isRunningOnPageBeeProduction(): boolean {
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  const host = window.location.hostname.toLowerCase();
  return host === PAGEBEE_ROOT_DOMAIN || host.endsWith(`.${PAGEBEE_ROOT_DOMAIN}`);
}

function isRunningOnTenantHost(slug?: string, customDomain?: string): boolean {
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  const host = normalizeDomainHost(window.location.hostname);
  if (customDomain && normalizeDomainHost(customDomain) === host) return true;
  if (slug && host === `${slug.toLowerCase()}.${PAGEBEE_ROOT_DOMAIN}`) return true;
  return false;
}

/**
 * Always builds the canonical PageBee.in share URL (`https://pagebee.in/{slug}{subpath}` or verified custom domain)
 * for QR standees, copy-to-clipboard share badges, and WhatsApp order message footers.
 * Legacy `/@<slug>` and `<slug>.pagebee.in` links remain backward-compatible via publicRouteResolver.
 */
export function getCanonicalPageBeeUrl(businessOrSlug: any, subpath = ''): string {
  const cleanSubpath = subpath
    ? subpath.startsWith('/') || subpath.startsWith('?')
      ? subpath
      : `/${subpath}`
    : '';
  if (typeof businessOrSlug === 'object' && businessOrSlug !== null) {
    const rawDomain = normalizeDomainHost(businessOrSlug.customDomain);
    const customDomain = rawDomain === 'www.pagebee.in' ? PAGEBEE_ROOT_DOMAIN : rawDomain;
    if (customDomain && businessOrSlug.customDomainVerified !== false) {
      return `https://${customDomain}${cleanSubpath}`;
    }
    const slug = (businessOrSlug.slug || businessOrSlug.username || businessOrSlug.id || '')
      .toString()
      .trim()
      .replace(/^@+/, '')
      .replace(/\/(bio|store)\/?$/i, '');
    return slug ? `${CANONICAL_PRODUCTION_URL}/${encodeURIComponent(slug)}${cleanSubpath}` : `${CANONICAL_PRODUCTION_URL}${cleanSubpath}`;
  }
  const slug = (businessOrSlug || '')
    .toString()
    .trim()
    .replace(/^@+/, '')
    .replace(/\/(bio|store)\/?$/i, '');
  return slug ? `${CANONICAL_PRODUCTION_URL}/${encodeURIComponent(slug)}${cleanSubpath}` : `${CANONICAL_PRODUCTION_URL}${cleanSubpath}`;
}

/**
 * Resolves the authoritative base URL for public links, QR codes, and sharing.
 * Uses window.location.origin on localhost/preview when specifically requested,
 * and defaults to canonical https://pagebee.in for clean share links.
 */
export function getBaseUrl(_allowLocalDev = true): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  if (typeof process !== 'undefined' && process.env?.APP_BASE_URL) {
    return process.env.APP_BASE_URL;
  }
  return CANONICAL_PRODUCTION_URL;
}

/**
 * Get canonical primary share URL (`https://pagebee.in/{slug}` or verified custom domain)
 */
export function getStorefrontUrl(businessOrSlug: any): string {
  return getCanonicalPageBeeUrl(businessOrSlug);
}

export function getBioLinkUrl(businessOrSlug: any): string {
  return getCanonicalPageBeeUrl(businessOrSlug);
}

export function getPortfolioUrl(businessOrSlug: any): string {
  return getCanonicalPageBeeUrl(businessOrSlug, '/portfolio');
}

export function getDigitalStoreUrl(businessOrSlug: any): string {
  return getCanonicalPageBeeUrl(businessOrSlug);
}

export function getQuotePayUrl(businessId: string, requestId: string): string {
  return `${getBaseUrl()}/quote-pay/${encodeURIComponent(businessId)}/${encodeURIComponent(requestId)}`;
}

export function getProductDeepUrl(businessOrSlug: any, itemId: string): string {
  const storeUrl = getStorefrontUrl(businessOrSlug);
  const separator = storeUrl.includes('?') ? '&' : '?';
  return `${storeUrl}${separator}item=${encodeURIComponent(itemId)}`;
}

export function getCategoryDeepUrl(businessOrSlug: any, categoryIdOrSlug: string): string {
  const storeUrl = getStorefrontUrl(businessOrSlug);
  const separator = storeUrl.includes('?') ? '&' : '?';
  return `${storeUrl}${separator}category=${encodeURIComponent(categoryIdOrSlug)}`;
}

export function getModuleDeepUrl(
  businessOrSlug: any,
  moduleType:
    | 'catalog'
    | 'digital'
    | 'services'
    | 'portfolio'
    | 'events'
    | 'quotes'
    | 'reviews'
    | 'consultations'
    | 'bookings'
    | 'card'
    | 'biolink'
    | 'affiliate'
    | 'recommendations'
): string {
  const subpathMap: Record<string, string> = {
    biolink: '',
    catalog: '',
    digital: '',
    services: '',
    portfolio: '/portfolio',
    consultations: '/consult',
    bookings: '/consult',
    events: '/events',
    quotes: '/quote',
    reviews: '/reviews',
    card: '/card',
    affiliate: '/affiliate',
    recommendations: '/affiliate',
  };
  return getCanonicalPageBeeUrl(businessOrSlug, subpathMap[moduleType] || '');
}

export function getGrowthModuleUrl(
  businessOrSlug: any,
  subpath: string
): string {
  const cleanSubpath = subpath.startsWith('/') ? subpath : `/${subpath}`;
  return getCanonicalPageBeeUrl(businessOrSlug, cleanSubpath);
}

export function getTrustCardUrl(businessOrSlug: any): string {
  return getCanonicalPageBeeUrl(businessOrSlug, '/card');
}

// Local Storage Business Cache Helpers
const LOCAL_BIZ_KEY = 'storelly_cached_businesses';

function getLocalBusinesses(): BusinessProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_BIZ_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalBusiness(biz: BusinessProfile) {
  try {
    const list = getLocalBusinesses().filter((b) => b.id !== biz.id);
    list.unshift(biz);
    localStorage.setItem(LOCAL_BIZ_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Local storage write warning:', e);
  }
}

function removeLocalBusiness(bizId: string) {
  try {
    const list = getLocalBusinesses().filter((b) => b.id !== bizId);
    localStorage.setItem(LOCAL_BIZ_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Local storage delete warning:', e);
  }
}

const BLOCKED_SLUGS = new Set([
  'admin',
  'api',
  'login',
  'auth',
  'dashboard',
  'master-admin',
  'settings',
  'checkout',
  'cart',
  'support',
  'terms',
  'privacy',
  'static',
  'assets',
  'public',
  'store',
  'sitemap.xml'
]);

function syncBusinessesToServerCache(businesses: BusinessProfile[]) {
  if (typeof window === 'undefined' || !businesses || businesses.length === 0) return;
  const payload = businesses.filter((b) => b && b.status !== 'deleted').slice(0, 25);
  if (payload.length === 0) return;

  (async () => {
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : '';
      await fetch('/api/public/business-cache', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ businesses: payload }),
      });
    } catch {
      // Non-blocking background sync
    }
  })();
}

export async function isSlugBlocked(slug: string): Promise<boolean> {
  if (!slug) return true;
  const clean = slug.trim().toLowerCase().replace(/^@/, '');
  if (!clean || BLOCKED_SLUGS.has(clean)) return true;
  if (isQuotaCooldownActive()) return false;

  return cachedFirestoreRead<boolean>({
    cacheKey: `blocked_slug:${clean}`,
    ttlMs: 5 * 60 * 1000,
    defaultValue: false,
    context: 'isSlugBlocked',
    fetcher: async () => {
      const docRef = doc(db, 'blocked_slugs', clean);
      const snap = await getDoc(docRef);
      return snap.exists();
    },
  });
}

export interface SlugAvailabilityResult {
  available: boolean;
  normalizedSlug: string;
  reason?: string;
}

const RESERVED_TOP_LEVEL_SLUGS = new Set([
  ...Array.from(BLOCKED_SLUGS),
  'onboarding',
  'pricing',
  'quote-pay',
  'privacy-policy',
  'terms-of-service',
  'refund-policy',
  'contact',
  'about',
  'features',
  'templates',
  'signup',
  'register',
  'help',
  'docs',
  'app',
  'bio',
  'portfolio',
  'menu',
  'offers',
  'reviews',
  'affiliate',
  'recommendations',
]);

export async function checkSlugAvailability(
  rawSlug: string,
  excludeBusinessId?: string
): Promise<SlugAvailabilityResult> {
  const normalizedSlug = generateSlug(String(rawSlug || '').replace(/^@+/, ''));
  if (!normalizedSlug || normalizedSlug.length < 2) {
    return {
      available: false,
      normalizedSlug,
      reason: 'Slug must be at least 2 characters (letters, numbers, or hyphens).',
    };
  }

  if (RESERVED_TOP_LEVEL_SLUGS.has(normalizedSlug)) {
    return {
      available: false,
      normalizedSlug,
      reason: `"pagebee.in/${normalizedSlug}" is a reserved PageBee system path. Choose another slug.`,
    };
  }

  if (await isSlugBlocked(normalizedSlug)) {
    return {
      available: false,
      normalizedSlug,
      reason: `"pagebee.in/${normalizedSlug}" is blocked or reserved. Choose another slug.`,
    };
  }

  // Fast local check across already-cached user pages
  const localMatch = getLocalBusinesses().find(
    (b) =>
      b &&
      b.status !== 'deleted' &&
      b.id !== excludeBusinessId &&
      (b.slug?.trim().toLowerCase() === normalizedSlug ||
        b.username?.trim().toLowerCase().replace(/^@+/, '') === normalizedSlug)
  );
  if (localMatch) {
    return {
      available: false,
      normalizedSlug,
      reason: `"pagebee.in/${normalizedSlug}" is already used by "${localMatch.name}". Pick a different top-level slug.`,
    };
  }

  if (!isQuotaCooldownActive()) {
    try {
      const [slugSnap, usernameSnap] = await Promise.all([
        getDocs(query(collection(db, 'businesses'), where('slug', '==', normalizedSlug), limit(3))),
        getDocs(query(collection(db, 'businesses'), where('username', '==', normalizedSlug), limit(3))),
      ]);

      const conflictingDoc = [...slugSnap.docs, ...usernameSnap.docs].find((d) => {
        const docData = d.data() as Partial<BusinessProfile>;
        return d.id !== excludeBusinessId && docData?.status !== 'deleted';
      });

      if (conflictingDoc) {
        return {
          available: false,
          normalizedSlug,
          reason: `"pagebee.in/${normalizedSlug}" is already taken. Please choose another slug.`,
        };
      }
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded('checkSlugAvailability');
      }
      // Fall through cleanly if offline/quota restricted
    }
  }

  return { available: true, normalizedSlug };
}

export async function incrementShareCount(businessId: string): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as BusinessProfile;
      const current = data.shareCount || 0;
      await updateDoc(docRef, sanitizeForFirestore({ shareCount: current + 1, updatedAt: Date.now() }));
    }
  } catch (e) {
    console.warn('Share count increment note:', e);
  }
}

/**
 * Business CRUD & Queries
 */
export async function createBusiness(
  dataOrOwnerId: string | Omit<BusinessProfile, 'id' | 'createdAt' | 'updatedAt'>,
  maybeData?: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<BusinessProfile> {
  const data: Omit<BusinessProfile, 'id' | 'createdAt' | 'updatedAt'> =
    typeof dataOrOwnerId === 'string'
      ? { ...maybeData!, ownerId: dataOrOwnerId }
      : dataOrOwnerId;

  const hasExplicitSlug = Boolean(data.slug && data.slug.trim().length > 0);
  const rawSlugCandidate = generateSlug((data.slug || data.name || 'page').replace(/^@+/, '')) || 'page';
  let finalSlug = rawSlugCandidate;

  const availability = await checkSlugAvailability(finalSlug);
  if (!availability.available) {
    if (hasExplicitSlug) {
      throw new Error(
        availability.reason ||
          `The URL "pagebee.in/${finalSlug}" is already taken. Please choose a unique slug.`
      );
    }
    // Auto-generated slug collided: append short unique suffix so auto creation succeeds
    finalSlug = `${rawSlugCandidate}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const businessDocRef = doc(collection(db, 'businesses'));
  const businessId = businessDocRef.id;
  const now = Date.now();

  const resolvedPageType =
    data.pageType ||
    data.specializedTemplate ||
    (Array.isArray(data.enabledModules) && data.enabledModules.length > 0
      ? data.enabledModules[0]
      : undefined) ||
    data.primaryDestination ||
    (data.profileType === 'creator' ? 'bio' : 'storefront');

  const business: BusinessProfile = {
    subscriptionStatus: 'trial',
    subscriptionPlan: 'trial',
    ...data,
    pageType: resolvedPageType,
    ownerEmail: data.ownerEmail || auth.currentUser?.email || data.email || undefined,
    id: businessId,
    slug: finalSlug,
    username: data.username ? generateSlug(data.username.replace(/^@+/, '')) || finalSlug : finalSlug,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const sanitized = sanitizeForFirestore(business);
    await setDoc(businessDocRef, sanitized);
    saveLocalBusiness(business);
    cacheSlugInMemory(business, business.slug);
    syncBusinessesToServerCache([business]);
    try {
      localStorage.setItem('storelly_active_biz', business.id);
    } catch {}
    invalidateReadCache();
    return business;
  } catch (err: any) {
    console.warn('Direct Firestore client write note for createBusiness, attempting backend endpoint:', err);

    // Fallback: Authoritative backend endpoint with user's Firebase Auth token
    try {
      let token = '';
      if (auth.currentUser) {
        token = await auth.currentUser.getIdToken();
      }
      const res = await fetch('/api/businesses/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          business,
          ownerId: data.ownerId || auth.currentUser?.uid,
        }),
      });

      if (res.ok) {
        const payload = await res.json();
        if (payload.business) {
          saveLocalBusiness(payload.business);
          cacheSlugInMemory(payload.business, payload.business.slug);
          syncBusinessesToServerCache([payload.business]);
          try {
            localStorage.setItem('storelly_active_biz', payload.business.id);
          } catch {}
          invalidateReadCache();
          return payload.business;
        }
      }
    } catch (fallbackErr) {
      console.error('Backend business creation fallback failed:', fallbackErr);
    }

    throw err; // Rethrow to handle failure in UI if both failed
  }
}

export async function getBusinessById(businessId: string): Promise<BusinessProfile | null> {
  if (!businessId) return null;
  try {
    const docRef = doc(db, 'businesses', businessId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as BusinessProfile;
      if (data.status === 'deleted') {
        removeLocalBusiness(data.id);
        return null;
      }
      saveLocalBusiness(data);
      return data;
    } else {
      // Document does not exist in Firestore: clear from local cache
      removeLocalBusiness(businessId);
      return null;
    }
  } catch (err) {
    console.warn('Error fetching business by ID from Firestore:', err);
    return null;
  }
}

export async function forceSyncLocalToFirestore() {
  // Purge any local business records that do not exist in Firestore or are deleted.
  // Never restore missing or deleted businesses from localStorage.
  const localList = getLocalBusinesses();
  for (const lb of localList) {
    if (lb && lb.id) {
      try {
        const docRef = doc(db, 'businesses', lb.id);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists() || docSnap.data()?.status === 'deleted') {
          removeLocalBusiness(lb.id);
        }
      } catch (e) {
        console.warn('Sync cleanup note:', e);
      }
    }
  }
}

const slugMemoryCache = new Map<string, { business: BusinessProfile; expiresAt: number }>();

function cacheSlugInMemory(biz: BusinessProfile, requestedSlug?: string) {
  for (const [existingKey, entry] of Array.from(slugMemoryCache.entries())) {
    if (entry?.business?.id === biz.id) {
      slugMemoryCache.delete(existingKey);
    }
  }
  const expiresAt = Date.now() + 5 * 60_000;
  const keys = new Set<string>();
  if (requestedSlug) keys.add(requestedSlug.trim().toLowerCase().replace(/^@/, ''));
  if (biz.slug) keys.add(biz.slug.trim().toLowerCase());
  if (biz.username) keys.add(biz.username.trim().toLowerCase().replace(/^@/, ''));
  if (biz.id) keys.add(biz.id.trim().toLowerCase());
  for (const k of keys) {
    if (k) slugMemoryCache.set(k, { business: biz, expiresAt });
  }
}

function findLocalBusinessBySlug(slug: string): BusinessProfile | null {
  if (!slug) return null;
  const clean = slug.trim().replace(/^@/, '');
  const lowerSlug = clean.toLowerCase();
  if (!clean || BLOCKED_SLUGS.has(lowerSlug)) return null;
  const localList = getLocalBusinesses();
  const match = localList.find(
    (b) =>
      b &&
      b.status !== 'deleted' &&
      (b.slug?.toLowerCase() === lowerSlug ||
        b.username?.toLowerCase().replace(/^@/, '') === lowerSlug ||
        b.id === clean)
  );
  return match || null;
}

/**
 * Synchronous zero-latency lookup from in-memory + localStorage cache
 */
export function getCachedBusinessBySlug(rawSlug: string): BusinessProfile | null {
  if (!rawSlug) return null;
  const slug = rawSlug.trim().replace(/^@/, '');
  const lowerSlug = slug.toLowerCase();
  if (!slug || BLOCKED_SLUGS.has(lowerSlug)) return null;

  const mem = slugMemoryCache.get(lowerSlug);
  if (mem && Date.now() < mem.expiresAt && mem.business.status !== 'deleted') {
    return mem.business;
  }

  const localCached = findLocalBusinessBySlug(slug);
  if (localCached) {
    cacheSlugInMemory(localCached, slug);
    return localCached;
  }
  return null;
}

export async function resolveBusinessBySlugWithStatus(rawSlug: string): Promise<{
  business: BusinessProfile | null;
  quotaExceeded: boolean;
  blocked: boolean;
}> {
  if (!rawSlug) return { business: null, quotaExceeded: false, blocked: false };
  const slug = rawSlug.trim().replace(/^@/, '');
  const lowerSlug = slug.toLowerCase();
  if (!slug) return { business: null, quotaExceeded: false, blocked: false };

  // Synchronous reserved/blocked slug short-circuit
  if (BLOCKED_SLUGS.has(lowerSlug)) {
    console.warn('Blocked slug access attempt:', rawSlug);
    return { business: null, quotaExceeded: false, blocked: true };
  }

  // 0. Fast in-memory hit
  const mem = slugMemoryCache.get(lowerSlug);
  if (mem && Date.now() < mem.expiresAt && mem.business.status !== 'deleted') {
    return { business: mem.business, quotaExceeded: false, blocked: false };
  }

  const findLocalMatch = (): BusinessProfile | null => findLocalBusinessBySlug(slug);

  // Check Firestore blocked_slugs IN PARALLEL with business lookup instead of blocking sequentially
  const blockedCheckPromise = isSlugBlocked(slug).catch(() => false);

  // If quota cooldown is active, check local cache first and then Express server cache
  if (isQuotaCooldownActive()) {
    const isBlocked = await blockedCheckPromise;
    if (isBlocked) return { business: null, quotaExceeded: false, blocked: true };

    const localCached = findLocalMatch();
    if (localCached) {
      cacheSlugInMemory(localCached, slug);
      return { business: localCached, quotaExceeded: false, blocked: false };
    }
    try {
      const resp = await fetch(`/api/public/business/${encodeURIComponent(slug)}`);
      if (resp.ok) {
        const payload = await resp.json();
        if (payload?.found && payload.business && payload.business.status !== 'deleted') {
          saveLocalBusiness(payload.business);
          cacheSlugInMemory(payload.business, slug);
          return { business: payload.business, quotaExceeded: false, blocked: false };
        }
        if (payload?.quotaExceeded) {
          return { business: null, quotaExceeded: true, blocked: false };
        }
      }
    } catch {
      // Ignore network error
    }
    return { business: null, quotaExceeded: true, blocked: false };
  }

  let quotaHit = false;

  // 1. Fire Firestore exact slug lookup AND Express warm server cache IN PARALLEL
  const firestoreExactPromise = (async (): Promise<BusinessProfile | 'deleted' | null> => {
    try {
      const q = query(collection(db, 'businesses'), where('slug', '==', slug), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const data = { ...snap.docs[0].data(), id: snap.docs[0].id } as BusinessProfile;
        if (data.status === 'deleted') {
          removeLocalBusiness(data.id);
          return 'deleted';
        }
        saveLocalBusiness(data);
        cacheSlugInMemory(data, slug);
        return data;
      }
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        quotaHit = true;
        markQuotaExceeded('getBusinessBySlug');
      } else {
        console.warn('Firestore slug lookup (exact) warning:', err);
      }
    }
    return null;
  })();

  const serverCachePromise = (async (): Promise<BusinessProfile | null> => {
    try {
      const resp = await fetch(`/api/public/business/${encodeURIComponent(slug)}`);
      if (resp.ok) {
        const payload = await resp.json();
        if (payload?.quotaExceeded) {
          quotaHit = true;
        }
        if (payload?.found && payload.business && payload.business.status !== 'deleted') {
          return payload.business as BusinessProfile;
        }
      }
    } catch {
      // Non-blocking
    }
    return null;
  })();

  // Return immediately on whichever resolves positively first, after ensuring blocked check clears
  const fastestPositiveMatch = await new Promise<BusinessProfile | 'deleted' | null>((resolve) => {
    let pending = 2;
    let settled = false;
    const finishIfDone = (val: BusinessProfile | 'deleted' | null) => {
      if (settled) return;
      if (val && val !== 'deleted') {
        settled = true;
        resolve(val);
        return;
      }
      if (val === 'deleted') {
        settled = true;
        resolve('deleted');
        return;
      }
      pending -= 1;
      if (pending <= 0) {
        settled = true;
        resolve(null);
      }
    };
    firestoreExactPromise.then(finishIfDone);
    serverCachePromise.then(finishIfDone);
  });

  if (await blockedCheckPromise) {
    console.warn('Blocked slug access attempt:', rawSlug);
    return { business: null, quotaExceeded: false, blocked: true };
  }

  if (fastestPositiveMatch === 'deleted') {
    return { business: null, quotaExceeded: false, blocked: false };
  }

  if (fastestPositiveMatch) {
    saveLocalBusiness(fastestPositiveMatch);
    cacheSlugInMemory(fastestPositiveMatch, slug);
    return { business: fastestPositiveMatch, quotaExceeded: false, blocked: false };
  }

  // 2. Parallel fallback lookups (lowercase slug, username handle, direct document ID)
  if (!quotaHit) {
    const handleFallbackErr = (err: unknown, label: string) => {
      if (isFirestoreQuotaError(err)) {
        quotaHit = true;
        markQuotaExceeded('getBusinessBySlug');
      } else {
        console.warn(`Firestore ${label} lookup warning:`, err);
      }
      return null;
    };

    const candidates = await Promise.all([
      slug !== lowerSlug
        ? getDocs(query(collection(db, 'businesses'), where('slug', '==', lowerSlug), limit(1)))
            .then((s) => (!s.empty ? ({ ...s.docs[0].data(), id: s.docs[0].id } as BusinessProfile) : null))
            .catch((err) => handleFallbackErr(err, 'slug (lower)'))
        : Promise.resolve(null),
      getDocs(query(collection(db, 'businesses'), where('username', '==', lowerSlug), limit(1)))
        .then((s) => (!s.empty ? ({ ...s.docs[0].data(), id: s.docs[0].id } as BusinessProfile) : null))
        .catch((err) => handleFallbackErr(err, 'username')),
      getDoc(doc(db, 'businesses', slug))
        .then((s) => (s.exists() ? ({ ...s.data(), id: s.id } as BusinessProfile) : null))
        .catch((err) => handleFallbackErr(err, 'ID')),
    ]);

    const matched = candidates.find(Boolean) || null;
    if (matched) {
      if (matched.status === 'deleted') {
        removeLocalBusiness(matched.id);
        return { business: null, quotaExceeded: false, blocked: false };
      }
      saveLocalBusiness(matched);
      cacheSlugInMemory(matched, slug);
      return { business: matched, quotaExceeded: false, blocked: false };
    }
  }

  // 3. LocalStorage fallback when quota hit
  const localMatch = findLocalMatch();
  if (quotaHit && localMatch) {
    cacheSlugInMemory(localMatch, slug);
    return { business: localMatch, quotaExceeded: false, blocked: false };
  }

  if (!quotaHit && localMatch) {
    removeLocalBusiness(localMatch.id);
  }

  return { business: null, quotaExceeded: quotaHit, blocked: false };
}

export async function getBusinessBySlug(rawSlug: string): Promise<BusinessProfile | null> {
  const result = await resolveBusinessBySlugWithStatus(rawSlug);
  return result.business;
}

const customDomainMemoryCache = new Map<string, { business: BusinessProfile; expiresAt: number }>();

/**
 * Synchronous zero-latency lookup for custom domains from memory + localStorage
 */
export function getCachedBusinessByCustomDomain(rawHost: string): BusinessProfile | null {
  const cleanHost = normalizeDomainHost(rawHost);
  if (!cleanHost) return null;
  const altHost = cleanHost.startsWith('www.') ? cleanHost.slice(4) : `www.${cleanHost}`;
  const candidates = [cleanHost, altHost];

  for (const cand of candidates) {
    const mem = customDomainMemoryCache.get(cand);
    if (mem && Date.now() < mem.expiresAt && mem.business.status !== 'deleted') {
      return mem.business;
    }
  }

  const localMatch = getLocalBusinesses().find((b) => {
    const bizDomain = normalizeDomainHost(b.customDomain);
    return (
      b.status !== 'deleted' &&
      b.customDomainVerified !== false &&
      Boolean(bizDomain) &&
      candidates.includes(bizDomain)
    );
  });

  if (localMatch) {
    customDomainMemoryCache.set(cleanHost, { business: localMatch, expiresAt: Date.now() + 5 * 60_000 });
    return localMatch;
  }
  return null;
}

/**
 * Resolves a verified custom domain hostname (e.g. `shop.brand.in` or `www.shop.brand.in`)
 * against `businesses.customDomain` OR `platform_settings/custom_domains`.
 */
export async function resolveBusinessByCustomDomainWithStatus(rawHost: string): Promise<{
  business: BusinessProfile | null;
  quotaExceeded: boolean;
}> {
  const cleanHost = normalizeDomainHost(rawHost);
  if (!cleanHost) return { business: null, quotaExceeded: false };

  const altHost = cleanHost.startsWith('www.') ? cleanHost.slice(4) : `www.${cleanHost}`;
  const candidates = Array.from(new Set([cleanHost, altHost]));

  // 0. Fast memory hit
  for (const cand of candidates) {
    const mem = customDomainMemoryCache.get(cand);
    if (mem && Date.now() < mem.expiresAt && mem.business.status !== 'deleted') {
      return { business: mem.business, quotaExceeded: false };
    }
  }

  // 1. Local cache match
  const localMatch = getLocalBusinesses().find((b) => {
    const bizDomain = normalizeDomainHost(b.customDomain);
    return (
      b.status !== 'deleted' &&
      b.customDomainVerified !== false &&
      Boolean(bizDomain) &&
      candidates.includes(bizDomain)
    );
  });
  if (localMatch && isQuotaCooldownActive()) {
    customDomainMemoryCache.set(cleanHost, { business: localMatch, expiresAt: Date.now() + 60_000 });
    return { business: localMatch, quotaExceeded: false };
  }

  let quotaHit = false;

  // 2. Direct Firestore lookup on businesses.customDomain (parallel candidates)
  try {
    const snaps = await Promise.all(
      candidates.map((cand) =>
        getDocs(query(collection(db, 'businesses'), where('customDomain', '==', cand), limit(1)))
      )
    );
    for (const snap of snaps) {
      if (!snap.empty) {
        const data = { ...snap.docs[0].data(), id: snap.docs[0].id } as BusinessProfile;
        if (data.status !== 'deleted' && data.customDomainVerified !== false) {
          saveLocalBusiness(data);
          cacheSlugInMemory(data, data.slug);
          customDomainMemoryCache.set(cleanHost, { business: data, expiresAt: Date.now() + 5 * 60_000 });
          return { business: data, quotaExceeded: false };
        }
      }
    }
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      quotaHit = true;
      markQuotaExceeded('resolveBusinessByCustomDomain');
    }
  }

  // 3. Fallback to admin-mapped custom domains (`platform_settings/custom_domains`)
  if (!quotaHit) {
    try {
      const settingsSnap = await getDoc(doc(db, 'platform_settings', 'custom_domains'));
      if (settingsSnap.exists()) {
        const domains = (settingsSnap.data()?.domains || []) as Array<{
          domain?: string;
          slug?: string;
          status?: string;
        }>;
        const matched = domains.find((entry) => {
          const d = normalizeDomainHost(entry.domain);
          const isActive = !entry.status || entry.status.toLowerCase() === 'active' || entry.status.toLowerCase() === 'verified';
          return isActive && Boolean(d) && candidates.includes(d) && Boolean(entry.slug);
        });
        if (matched?.slug) {
          const slugRes = await resolveBusinessBySlugWithStatus(matched.slug);
          if (slugRes.business) {
            customDomainMemoryCache.set(cleanHost, { business: slugRes.business, expiresAt: Date.now() + 60_000 });
            return { business: slugRes.business, quotaExceeded: false };
          }
          if (slugRes.quotaExceeded) {
            quotaHit = true;
          }
        }
      }
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        quotaHit = true;
        markQuotaExceeded('resolveBusinessByCustomDomainSettings');
      }
    }
  }

  if (quotaHit && localMatch) {
    return { business: localMatch, quotaExceeded: false };
  }

  return { business: null, quotaExceeded: quotaHit };
}

const PLATFORM_ADMIN_EMAILS = new Set([
  'localride369@gmail.com',
  'maninaredla218@gmail.com',
  'nani@pagebee.in',
  'admin@pagebee.in',
  'superadmin@pagebee.in',
  'nani@storelly.in',
  'admin@storelly.com',
  'superadmin@storelly.com',
]);

function isPlatformAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return PLATFORM_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function getUserBusinesses(ownerId: string, email?: string): Promise<BusinessProfile[]> {
  if (!ownerId && !email) return [];
  const foundMap = new Map<string, BusinessProfile>();
  const userEmail = email || auth.currentUser?.email;
  const isAdminUser = isPlatformAdminEmail(userEmail);

  if (isQuotaCooldownActive()) {
    const localList = getLocalBusinesses();
    const adminCachedRaw = isAdminUser ? localStorage.getItem('storelly_admin_all_biz') : null;
    let combined = localList;
    if (adminCachedRaw) {
      try {
        const adminList = JSON.parse(adminCachedRaw) as BusinessProfile[];
        const map = new Map<string, BusinessProfile>();
        [...localList, ...adminList].forEach((b) => {
          if (b?.id && b.status !== 'deleted') map.set(b.id, b);
        });
        combined = Array.from(map.values());
      } catch {}
    }
    if (isAdminUser) return combined.filter((b) => b.status !== 'deleted');
    return combined.filter(
      (b) =>
        (b.ownerId === ownerId ||
          (userEmail &&
            (b.email?.toLowerCase() === userEmail.toLowerCase() ||
              b.ownerEmail?.toLowerCase() === userEmail.toLowerCase() ||
              b.ownerId?.toLowerCase() === userEmail.toLowerCase()))) &&
        b.status !== 'deleted'
    );
  }

  let quotaHit = false;

  // 1 & 2. Run ownerId, email, ownerEmail, and admin-check lookups IN PARALLEL
  const cleanEmail = userEmail ? userEmail.trim() : '';
  const lowerEmail = cleanEmail.toLowerCase();

  const collectBusinessesFromQuery = async (q: ReturnType<typeof query>, contextLabel: string) => {
    try {
      const snap = await getDocs(q);
      snap.docs.forEach((d) => {
        const data = { ...(d.data() as Record<string, any>), id: d.id } as BusinessProfile;
        if (data.status !== 'deleted') {
          foundMap.set(data.id, data);
        }
      });
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        quotaHit = true;
        markQuotaExceeded(contextLabel);
      }
    }
  };

  const parallelLookups: Promise<any>[] = [];

  if (ownerId) {
    parallelLookups.push(
      collectBusinessesFromQuery(
        query(collection(db, 'businesses'), where('ownerId', '==', ownerId), limit(25)),
        'getUserBusinesses:ownerId'
      )
    );
  }

  if (cleanEmail) {
    parallelLookups.push(
      collectBusinessesFromQuery(
        query(collection(db, 'businesses'), where('email', '==', cleanEmail), limit(25)),
        'getUserBusinesses:email'
      ),
      collectBusinessesFromQuery(
        query(collection(db, 'businesses'), where('ownerEmail', '==', cleanEmail), limit(25)),
        'getUserBusinesses:ownerEmail'
      ),
      collectBusinessesFromQuery(
        query(collection(db, 'businesses'), where('ownerId', '==', cleanEmail), limit(25)),
        'getUserBusinesses:ownerAsEmail'
      )
    );

    if (cleanEmail !== lowerEmail) {
      parallelLookups.push(
        collectBusinessesFromQuery(
          query(collection(db, 'businesses'), where('email', '==', lowerEmail), limit(25)),
          'getUserBusinesses:emailLower'
        ),
        collectBusinessesFromQuery(
          query(collection(db, 'businesses'), where('ownerEmail', '==', lowerEmail), limit(25)),
          'getUserBusinesses:ownerEmailLower'
        )
      );
    }
  }

  let hasAdminAccess = isAdminUser;
  if (!hasAdminAccess && ownerId) {
    parallelLookups.push(
      getDoc(doc(db, 'admins', ownerId))
        .then((adminSnap) => {
          if (adminSnap.exists() && adminSnap.data()?.isActive !== false) {
            hasAdminAccess = true;
          }
        })
        .catch(() => {})
    );
  }

  await Promise.all(parallelLookups);

  // 3. For authorized platform admins, also load platform stores
  if (!quotaHit && hasAdminAccess) {
    try {
      const allSnap = await getDocs(query(collection(db, 'businesses'), limit(100)));
      allSnap.docs.forEach((d) => {
        const data = { ...d.data(), id: d.id } as BusinessProfile;
        if (data.status !== 'deleted' && !foundMap.has(data.id)) {
          foundMap.set(data.id, data);
        }
      });
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        quotaHit = true;
        markQuotaExceeded('getUserBusinesses:admin');
      }
    }
  }

  const businesses = Array.from(foundMap.values()).sort((a, b) => {
    const aOwned = a.ownerId === ownerId ? 1 : 0;
    const bOwned = b.ownerId === ownerId ? 1 : 0;
    if (aOwned !== bOwned) return bOwned - aOwned;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  if (businesses.length > 0) {
    const localList = getLocalBusinesses();
    const mergedMap = new Map<string, BusinessProfile>();
    localList.forEach((b) => {
      if (
        b?.id &&
        b.status !== 'deleted' &&
        b.ownerId !== ownerId &&
        (!userEmail || (b.email !== userEmail && b.ownerEmail !== userEmail))
      ) {
        mergedMap.set(b.id, b);
      }
    });
    businesses.forEach((b) => mergedMap.set(b.id, b));
    localStorage.setItem(LOCAL_BIZ_KEY, JSON.stringify(Array.from(mergedMap.values())));
    syncBusinessesToServerCache(businesses);
    return businesses;
  }

  // 4. Fallback to locally cached businesses for this user UID or email (and auto-sync to (default) DB if missing)
  const localList = getLocalBusinesses();
  const userBizs = localList.filter(
    (b) =>
      (b.ownerId === ownerId ||
        (userEmail &&
          (b.email?.toLowerCase() === userEmail.toLowerCase() ||
            b.ownerEmail?.toLowerCase() === userEmail.toLowerCase() ||
            b.ownerId?.toLowerCase() === userEmail.toLowerCase()))) &&
      b.status !== 'deleted'
  );
  if (userBizs.length > 0) {
    if (!quotaHit && auth.currentUser) {
      const synced = await Promise.all(
        userBizs.slice(0, 10).map((b) =>
          ensureBusinessInFirestore(b).catch(() => b)
        )
      );
      syncBusinessesToServerCache(synced);
      return synced;
    }
    syncBusinessesToServerCache(userBizs);
    return userBizs;
  }

  return [];
}

export function getLocalBusinessById(businessId: string): BusinessProfile | undefined {
  if (!businessId) return undefined;
  return getLocalBusinesses().find((b) => b.id === businessId && b.status !== 'deleted');
}

export async function ensureBusinessInFirestore(
  business: BusinessProfile
): Promise<BusinessProfile> {
  if (!business?.id || business.status === 'deleted') {
    throw new Error('Cannot sync an invalid or deleted business profile.');
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to save changes to your business profile.');
  }

  const docRef = doc(db, 'businesses', business.id);
  const existingSnap = await getDoc(docRef);
  if (existingSnap.exists()) {
    const existingData = { ...existingSnap.data(), id: existingSnap.id } as BusinessProfile;
    if (existingData.status === 'deleted') {
      removeLocalBusiness(business.id);
      throw new Error(`Business ${business.id} has been deleted.`);
    }
    return existingData;
  }

  const uid = user.uid;
  const emailLower = (user.email || '').trim().toLowerCase();
  const isOwnerMatch =
    business.ownerId === uid ||
    (emailLower &&
      (String(business.ownerId || '').trim().toLowerCase() === emailLower ||
        String(business.ownerEmail || '').trim().toLowerCase() === emailLower ||
        String(business.email || '').trim().toLowerCase() === emailLower ||
        emailLower === 'maninaredla218@gmail.com' ||
        emailLower === 'nani@storelly.in'));

  if (!isOwnerMatch) {
    throw new Error('Missing or insufficient permissions for this business profile.');
  }

  const allowedPlans = new Set(['free', 'starter', 'trial']);
  const allowedStatuses = new Set(['trial', 'inactive', 'pending']);
  const now = Date.now();

  const payload: BusinessProfile = sanitizeForFirestore({
    ...business,
    id: business.id,
    slug: business.slug || generateSlug(business.name || business.id),
    ownerId: uid,
    ownerEmail: business.ownerEmail || user.email || business.email,
    subscriptionPlan: allowedPlans.has(String(business.subscriptionPlan))
      ? business.subscriptionPlan
      : 'trial',
    subscriptionStatus: allowedStatuses.has(String(business.subscriptionStatus))
      ? business.subscriptionStatus
      : 'trial',
    isPlatformAdmin: false,
    isVerified: false,
    createdAt: business.createdAt || now,
    updatedAt: now,
  });

  try {
    await setDoc(docRef, payload);
  } catch (clientErr) {
    // Fallback to authoritative backend endpoint if client rule check fails during migration
    const token = await user.getIdToken().catch(() => '');
    const res = await fetch('/api/businesses/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ business: payload, ownerId: uid }),
    });
    if (!res.ok) {
      throw clientErr;
    }
    const resJson = await res.json().catch(() => null);
    if (resJson?.business) {
      saveLocalBusiness(resJson.business);
      cacheSlugInMemory(resJson.business);
      syncBusinessesToServerCache([resJson.business]);
      return resJson.business as BusinessProfile;
    }
  }

  saveLocalBusiness(payload);
  cacheSlugInMemory(payload);
  syncBusinessesToServerCache([payload]);
  return payload;
}

export async function updateBusiness(
  businessId: string,
  data: Partial<BusinessProfile>,
  fallbackBusiness?: BusinessProfile
): Promise<void> {
  const finishSync = firestoreSyncManager.startOperation();
  const updatedData = {
    ...data,
    updatedAt: Date.now(),
  };

  try {
    const docRef = doc(db, 'businesses', businessId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      const candidate =
        fallbackBusiness || getLocalBusinesses().find((b) => b.id === businessId);
      if (candidate && candidate.status !== 'deleted' && auth.currentUser) {
        const mergedCandidate: BusinessProfile = {
          ...candidate,
          ...updatedData,
          id: businessId,
        };
        await ensureBusinessInFirestore(mergedCandidate);
        return;
      }
      removeLocalBusiness(businessId);
      throw new Error(`Business ${businessId} does not exist in Firestore or has been deleted.`);
    }

    if (snap.data()?.status === 'deleted') {
      removeLocalBusiness(businessId);
      throw new Error(`Business ${businessId} does not exist in Firestore or has been deleted.`);
    }

    const sanitized = sanitizeForFirestore(updatedData);
    await updateDoc(docRef, sanitized);

    // Update local & server caches
    const localList = getLocalBusinesses();
    const existing = localList.find((b) => b.id === businessId) || ({ ...snap.data(), id: businessId } as BusinessProfile);
    if (existing) {
      const merged = { ...existing, ...updatedData };
      saveLocalBusiness(merged);
      cacheSlugInMemory(merged);
      syncBusinessesToServerCache([merged]);
    }
    evictLocalCacheKeys(
      `storelly_store_cache_${businessId}`,
      `storelly_portfolio_cache_${businessId}`,
      `storelly_bio_cache_${businessId}`,
      `storelly_reviews_cache_${businessId}`
    );
  } catch (err) {
    console.warn('Firestore updateBusiness error:', err);
    throw err;
  } finally {
    finishSync();
  }
}

export const updateBusinessProfile = updateBusiness;

export async function deleteBusiness(businessId: string): Promise<void> {
  // 1. Immediately clean up all local storage entries
  removeLocalBusiness(businessId);
  try {
    const active = localStorage.getItem('storelly_active_biz');
    if (active === businessId) {
      localStorage.removeItem('storelly_active_biz');
    }
    localStorage.removeItem(`storelly_biolinks_${businessId}`);
    localStorage.removeItem(`storelly_cart_${businessId}`);
    localStorage.removeItem(`storelly_fcm_notifications_${businessId}`);
    localStorage.removeItem(`storelly_razorpay_config_${businessId}`);
    localStorage.removeItem(`storelly_offline_catalog_${businessId}`);
    localStorage.removeItem(`storelly_offline_reviews_${businessId}`);
    localStorage.removeItem(`storelly_analytics_${businessId}`);
    const adminCached = localStorage.getItem('storelly_admin_all_biz');
    if (adminCached) {
      const parsed: BusinessProfile[] = JSON.parse(adminCached);
      const filtered = parsed.filter((b) => b.id !== businessId);
      localStorage.setItem('storelly_admin_all_biz', JSON.stringify(filtered));
    }
  } catch (e) {
    console.warn('LocalStorage cleanup warning:', e);
  }

  try {
    const docRef = doc(db, 'businesses', businessId);
    
    // 2. Soft-delete tombstone with unique slug so it will never conflict or resurrect
    try {
      await setDoc(docRef, { 
        status: 'deleted', 
        slug: `deleted_${businessId}_${Date.now()}`,
        deletedAt: Date.now() 
      }, { merge: true });
    } catch (softErr) {
      console.warn('Soft-delete tombstone note:', softErr);
    }
    
    // 3. Hard delete main document from Firestore
    try {
      await deleteDoc(docRef);
    } catch (hardErr) {
      console.warn('Hard delete document warning:', hardErr);
    }

    // 4. Clean all Firestore subcollections
    const subcollections = [
      'catalog',
      'categories',
      'orders',
      'bookings',
      'customers',
      'offers',
      'portfolio',
      'testimonials',
      'events',
      'tickets',
      'quote_requests',
      'digital_products',
      'reviews',
      'analyticsEvents',
      'communityLinks'
    ];

    for (const sub of subcollections) {
      try {
        const subSnap = await getDocs(collection(db, 'businesses', businessId, sub));
        const deletePromises = subSnap.docs.map((d) => deleteDoc(d.ref));
        await Promise.all(deletePromises);
      } catch (subErr) {
        // Continue cleaning remaining subcollections
      }
    }

    // 5. Clean any top-level collections referencing this business
    const rootCols = [
      'catalogItems',
      'biolinks',
      'communityLinks',
      'orders',
      'bookings',
      'customers',
      'events',
      'tickets',
      'portfolio',
      'testimonials',
      'quote_requests'
    ];

    for (const colName of rootCols) {
      try {
        const q = query(collection(db, colName), where('businessId', '==', businessId));
        const snap = await getDocs(q);
        const deletePromises = snap.docs.map((d) => deleteDoc(d.ref));
        await Promise.all(deletePromises);
      } catch (rootErr) {
        // ignore
      }
    }

    console.log(`[Permanent Deletion] Successfully deleted business ${businessId} and associated records.`);
  } catch (err) {
    console.warn('Firestore deleteBusiness warning:', err);
  }
}

/**
 * Categories CRUD
 */
export async function getCategories(businessId: string): Promise<Category[]> {
  if (!businessId) return [];
  return cachedFirestoreRead<Category[]>({
    cacheKey: `categories:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_categories_${businessId}`,
    defaultValue: [],
    context: 'getCategories',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'categories');
      const snap = await getDocs(query(colRef, limit(100)));
      const list = snap.docs.map((d) => d.data() as Category);
      return list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    },
  });
}

export async function createCategory(businessId: string, data: Omit<Category, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>): Promise<Category> {
  const catDocRef = doc(collection(db, 'businesses', businessId, 'categories'));
  const catId = catDocRef.id;
  const now = Date.now();
  const category: Category = {
    ...data,
    id: catId,
    businessId,
    ownerId: auth.currentUser?.uid || undefined,
    slug: data.slug || generateSlug(data.name),
    createdAt: now,
    updatedAt: now,
  };

  try {
    const sanitized = sanitizeForFirestore(category);
    await setDoc(catDocRef, sanitized);
    invalidateReadCache(`categories:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  } catch (err) {
    console.error('Firestore createCategory error:', err);
    throw err;
  }
  return category;
}

export async function updateCategory(businessId: string, catId: string, data: Partial<Category>): Promise<void> {
  try {
    const sanitized = sanitizeForFirestore({
      ...data,
      updatedAt: Date.now(),
    });
    const docRef = doc(db, 'businesses', businessId, 'categories', catId);
    await setDoc(docRef, sanitized, { merge: true });
    invalidateReadCache(`categories:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  } catch (err) {
    console.error('Firestore updateCategory error:', err);
    throw err;
  }
}

export async function deleteCategory(businessId: string, catId: string): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'categories', catId);
    await deleteDoc(docRef);
    invalidateReadCache(`categories:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  } catch (err) {
    console.error('Firestore deleteCategory error:', err);
    throw err;
  }
}

export async function reorderCategories(businessId: string, orderedCategoryIds: string[]): Promise<void> {
  try {
    const updatePromises = orderedCategoryIds.map((id, index) => {
      const docRef = doc(db, 'businesses', businessId, 'categories', id);
      return updateDoc(docRef, { sortOrder: index, updatedAt: Date.now() }).catch(async () => {
        return setDoc(docRef, { sortOrder: index, updatedAt: Date.now() }, { merge: true });
      });
    });
    await Promise.all(updatePromises);
    invalidateReadCache(`categories:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  } catch (err) {
    console.error('Firestore reorderCategories error:', err);
    throw err;
  }
}

/**
 * Catalog Items CRUD (Products, Services, Rooms, Vehicles, Menu Items, etc.)
 */
export async function getCatalogItems(businessId: string, activeOnly = false): Promise<CatalogItem[]> {
  if (!businessId) return [];
  const allItems = await cachedFirestoreRead<CatalogItem[]>({
    cacheKey: `catalog:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_catalog_${businessId}`,
    defaultValue: [],
    context: 'getCatalogItems',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'catalog');
      const snap = await getDocs(query(colRef, limit(250)));
      return snap.docs
        .map((d) => d.data() as CatalogItem)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });

  return activeOnly ? allItems.filter((item) => item.isActive !== false) : allItems;
}

export async function getCatalogItemById(businessId: string, itemId: string): Promise<CatalogItem | null> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'catalog', itemId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as CatalogItem;
    }
  } catch (err) {
    console.error('Error getting catalog item by id:', err);
  }
  return null;
}

export async function createCatalogItem(
  businessId: string,
  data: Omit<CatalogItem, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
): Promise<CatalogItem> {
  const itemDocRef = doc(collection(db, 'businesses', businessId, 'catalog'));
  const itemId = itemDocRef.id;
  const now = Date.now();
  const item: CatalogItem = {
    ...data,
    id: itemId,
    businessId,
    ownerId: auth.currentUser?.uid || undefined,
    slug: data.slug || generateSlug(data.name),
    createdAt: now,
    updatedAt: now,
  };

  const finishSync = firestoreSyncManager.startOperation();
  try {
    const sanitized = sanitizeForFirestore(item);
    await setDoc(itemDocRef, sanitized);

    if (data.productType === 'digital_file') {
      try {
        const dpRef = doc(db, 'businesses', businessId, 'digital_products', itemId);
        await setDoc(dpRef, sanitizeForFirestore({
          ...item,
          title: item.name,
          coverImage: item.images?.[0] || '',
          fileUrl: item.digitalFileUrl || '',
          fileUrls: item.digitalFiles?.map((f: any) => f.url) || [item.digitalFileUrl || ''],
        }), { merge: true });
      } catch (dpErr) {
        console.warn('Sync notice for digital_products subcollection:', dpErr);
      }
    }
  } catch (err) {
    console.error('Firestore createCatalogItem error:', err);
    throw err;
  } finally {
    invalidateReadCache(`catalog:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`, `storelly_offline_catalog_${businessId}`);
    finishSync();
  }
  return item;
}

export async function updateCatalogItem(businessId: string, itemId: string, data: Partial<CatalogItem>): Promise<void> {
  const finishSync = firestoreSyncManager.startOperation();
  try {
    const sanitized = sanitizeForFirestore({
      ...data,
      updatedAt: Date.now(),
    });
    const docRef = doc(db, 'businesses', businessId, 'catalog', itemId);
    await setDoc(docRef, sanitized, { merge: true });

    if (data.productType === 'digital_file' || data.digitalFileUrl || data.digitalFiles) {
      try {
        const dpRef = doc(db, 'businesses', businessId, 'digital_products', itemId);
        await setDoc(dpRef, sanitizeForFirestore({
          ...data,
          ...(data.name ? { title: data.name } : {}),
          ...(data.images?.[0] ? { coverImage: data.images[0] } : {}),
          ...(data.digitalFileUrl ? { fileUrl: data.digitalFileUrl } : {}),
          ...(data.digitalFiles ? { fileUrls: data.digitalFiles.map((f: any) => f.url) } : {}),
          updatedAt: Date.now(),
        }), { merge: true });
      } catch (dpErr) {
        console.warn('Sync update notice for digital_products subcollection:', dpErr);
      }
    }
  } catch (err) {
    console.error('Firestore updateCatalogItem error:', err);
    throw err;
  } finally {
    invalidateReadCache(`catalog:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`, `storelly_offline_catalog_${businessId}`);
    finishSync();
  }
}

export async function deleteCatalogItem(businessId: string, itemId: string): Promise<void> {
  const finishSync = firestoreSyncManager.startOperation();
  try {
    const docRef = doc(db, 'businesses', businessId, 'catalog', itemId);
    await deleteDoc(docRef);
    try {
      const dpRef = doc(db, 'businesses', businessId, 'digital_products', itemId);
      await deleteDoc(dpRef);
    } catch (_) {}
  } catch (err) {
    console.error('Firestore deleteCatalogItem error:', err);
    throw err;
  } finally {
    invalidateReadCache(`catalog:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
    evictLocalCacheKeys(`storelly_store_cache_${businessId}`, `storelly_offline_catalog_${businessId}`);
    finishSync();
  }
}

export async function duplicateCatalogItem(businessId: string, originalItem: CatalogItem): Promise<CatalogItem> {
  const { id, createdAt, updatedAt, ...rest } = originalItem;
  return createCatalogItem(businessId, {
    ...rest,
    name: rest.name,
    slug: generateSlug(`${rest.name}-${Date.now().toString().slice(-4)}`),
  });
}

/**
 * Orders Management
 */
export async function createPublicOrder(
  businessId: string,
  data: Omit<Order, 'id' | 'businessId' | 'orderNumber' | 'createdAt' | 'updatedAt'>
): Promise<Order> {
  // First attempt authoritative server endpoint (ideal for Instagram bio / in-app browsers)
  try {
    const res = await fetch('/api/orders/create-public', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessId, orderData: data }),
    });

    if (res.ok) {
      const result = await res.json();
      if (result.success && result.order) {
        return result.order as Order;
      }
    }
  } catch (apiErr) {
    console.warn('[Public Order] Server endpoint unreachable, falling back to direct client write:', apiErr);
  }

  // Fallback to client-side Firestore execution
  const orderDocRef = doc(collection(db, 'businesses', businessId, 'orders'));
  const orderId = orderDocRef.id;
  const orderNumber = 'ORD-' + orderId.slice(-6).toUpperCase();
  const now = Date.now();

  const order: Order = {
    ...data,
    id: orderId,
    businessId,
    orderNumber,
    createdAt: now,
    updatedAt: now,
  };

  try {
    try {
      await runTransaction(db, async (transaction) => {
        // 1. Phase 1: Execute ALL reads first
        const itemSnapshots: { itemRef: ReturnType<typeof doc>; itemSnap: any; item: typeof order.items[0] }[] = [];
        for (const item of order.items) {
          const itemRef = doc(db, 'businesses', businessId, 'catalog', item.itemId);
          const itemSnap = await transaction.get(itemRef);
          itemSnapshots.push({ itemRef, itemSnap, item });
        }

        // 2. Phase 2: Execute ALL writes after every read has completed
        const sanitized = sanitizeForFirestore(order);
        transaction.set(orderDocRef, sanitized);

        for (const { itemRef, itemSnap, item } of itemSnapshots) {
          if (itemSnap.exists()) {
            const itemData = itemSnap.data() as CatalogItem;
            // Only decrement if it's actually tracking stock (not null/undefined)
            if (typeof itemData.stockQuantity === 'number') {
              const currentStock = itemData.stockQuantity;
              const newQty = currentStock - item.quantity;
              
              // Prevent negative stock - floor at 0
              const safeQty = Math.max(0, newQty);
              
              transaction.update(itemRef, {
                stockQuantity: safeQty,
                inStock: safeQty > 0,
                updatedAt: Date.now(),
              });
            }
          }
        }
      });
    } catch (txErr) {
      console.warn('Transaction failed, falling back to direct order setDoc:', txErr);
      const sanitized = sanitizeForFirestore(order);
      await setDoc(orderDocRef, sanitized);
    }

    // Automatically update or create customer record (non-blocking)
    try {
      await upsertCustomerFromOrder(businessId, order);
    } catch (custErr) {
      console.warn('Customer upsert non-blocking notice:', custErr);
    }

    // Create notification (non-blocking)
    try {
      await createNotification(businessId, {
        type: 'order',
        title: 'New Order Received',
        message: `You have a new ${order.orderType} order from ${order.customerName} for ${order.total}.`,
        link: '/dashboard/orders',
        entityType: 'order',
        entityId: order.id,
        idempotencyKey: `order_${order.id}`,
        metadata: { orderId: order.id, orderNumber: order.orderNumber }
      });
    } catch (notifErr) {
      console.warn('Notification create non-blocking notice:', notifErr);
    }
  } catch (err) {
    console.error('Firestore createOrder error:', err);
    throw err; 
  }

  invalidateReadCache(`orders:${businessId}`);
  invalidateReadCache(`customers:${businessId}`);
  invalidateReadCache(`analytics:${businessId}`);
  return order;
}

export const createOrder = createPublicOrder;

export async function getOrders(businessId: string, status?: OrderStatus): Promise<Order[]> {
  if (!businessId || !auth?.currentUser) return [];
  const allOrders = await cachedFirestoreRead<Order[]>({
    cacheKey: `orders:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_orders_${businessId}`,
    defaultValue: [],
    context: 'getOrders',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'orders');
      const snap = await getDocs(query(colRef, limit(250)));
      return snap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });

  return status ? allOrders.filter((o) => o.status === status) : allOrders;
}

export async function getOrder(businessId: string, orderId: string): Promise<Order | null> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'orders', orderId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as Order;
    }
    return null;
  } catch (err) {
    console.warn(`Could not get order ${orderId}:`, err);
    return null;
  }
}

export function subscribeToPendingOrdersCount(
  businessId: string,
  callback: (count: number) => void
): () => void {
  if (!businessId || !auth?.currentUser || isQuotaCooldownActive()) {
    callback(0);
    return () => {};
  }
  try {
    const colRef = collection(db, 'businesses', businessId, 'orders');
    const q = query(colRef, where('status', '==', 'pending'), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        callback(snap.size);
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          markQuotaExceeded('subscribeToPendingOrdersCount');
        } else {
          console.warn('Firestore pending orders count notice:', err?.message || err);
        }
        callback(0);
      }
    );
  } catch {
    return () => {};
  }
}

export function subscribeToOrders(businessId: string, callback: (orders: Order[]) => void): () => void {
  if (!businessId || !auth?.currentUser || isQuotaCooldownActive()) {
    callback([]);
    return () => {};
  }
  try {
    const colRef = collection(db, 'businesses', businessId, 'orders');
    const q = query(colRef, limit(200));
    
    const unsubscribe = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => d.data() as Order);
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(list);
    }, (err) => {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded('subscribeToOrders');
      } else {
        console.warn('Firestore orders subscription notice:', err?.message || err);
      }
      callback([]);
    });
    
    return unsubscribe;
  } catch (e) {
    console.warn('Could not initialize orders subscription:', e);
    return () => {};
  }
}

export async function updateOrderStatus(businessId: string, orderId: string, status: OrderStatus): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'orders', orderId);
    const snap = await getDoc(docRef);
    
    if (snap.exists()) {
      const order = snap.data() as Order;
      const oldStatus = order.status;

      // If status is changed TO cancelled and it WAS NOT already cancelled, restore stock
      if (status === 'cancelled' && oldStatus !== 'cancelled') {
        for (const item of order.items) {
          try {
            const itemRef = doc(db, 'businesses', businessId, 'catalog', item.itemId);
            const itemSnap = await getDoc(itemRef);
            if (itemSnap.exists()) {
              const itemData = itemSnap.data() as CatalogItem;
              if (typeof itemData.stockQuantity === 'number') {
                const newQty = itemData.stockQuantity + item.quantity;
                await updateDoc(itemRef, {
                  stockQuantity: newQty,
                  inStock: newQty > 0,
                  updatedAt: Date.now(),
                });
              }
            }
          } catch (e) {
            console.warn('Inventory restoration note:', e);
          }
        }
      } 
      // If status is changed FROM cancelled TO something else, re-decrement stock
      else if (oldStatus === 'cancelled' && status !== 'cancelled') {
        for (const item of order.items) {
          try {
            const itemRef = doc(db, 'businesses', businessId, 'catalog', item.itemId);
            const itemSnap = await getDoc(itemRef);
            if (itemSnap.exists()) {
              const itemData = itemSnap.data() as CatalogItem;
              if (typeof itemData.stockQuantity === 'number') {
                const newQty = Math.max(0, itemData.stockQuantity - item.quantity);
                await updateDoc(itemRef, {
                  stockQuantity: newQty,
                  inStock: newQty > 0,
                  updatedAt: Date.now(),
                });
              }
            }
          } catch (e) {
            console.warn('Inventory re-decrement note:', e);
          }
        }
      }
    }

    await updateDoc(docRef, {
      status,
      updatedAt: Date.now(),
    });
    invalidateReadCache(`orders:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
  } catch (err) {
    console.error('Firestore updateOrderStatus error:', err);
    throw err;
  }
}

export async function updateOrder(
  businessId: string,
  orderId: string,
  data: Partial<Order>
): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'orders', orderId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: Date.now(),
    });
    invalidateReadCache(`orders:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
  } catch (err) {
    console.error('Firestore updateOrder error:', err);
    throw err;
  }
}

export async function deleteOrder(businessId: string, orderId: string): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'orders', orderId);
    await deleteDoc(docRef);
    invalidateReadCache(`orders:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
  } catch (err) {
    console.error('Firestore deleteOrder error:', err);
    throw err;
  }
}

/**
 * Bookings Management
 */
export async function createBooking(
  businessId: string,
  data: Omit<Booking, 'id' | 'businessId' | 'bookingNumber' | 'createdAt' | 'updatedAt'>
): Promise<Booking> {
  const bookingDocRef = doc(collection(db, 'businesses', businessId, 'bookings'));
  const bookingId = bookingDocRef.id;
  const bookingNumber = 'BK-' + bookingId.slice(-6).toUpperCase();
  const now = Date.now();

  const booking: Booking = {
    ...data,
    id: bookingId,
    businessId,
    bookingNumber,
    createdAt: now,
    updatedAt: now,
  };

  const slotKey = (data.itemId && data.bookingDate && data.bookingTimeSlot)
    ? `${data.itemId}_${data.bookingDate}_${data.bookingTimeSlot.replace(/[^a-zA-Z0-9]/g, '_')}`
    : null;

  try {
    await runTransaction(db, async (transaction) => {
      // 1. Phase 1: Reads first - Deterministic atomic slot lock
      let slotRef: ReturnType<typeof doc> | null = null;
      if (slotKey) {
        slotRef = doc(db, 'businesses', businessId, 'slot_reservations', slotKey);
        const slotSnap = await transaction.get(slotRef);
        if (slotSnap.exists()) {
          const slotData = slotSnap.data();
          if (slotData && (slotData.status === 'pending' || slotData.status === 'confirmed' || slotData.status === 'active')) {
            throw new Error('This time slot is already booked. Please choose another time.');
          }
        }
      }

      // 2. Phase 2: Writes only after all reads
      if (slotRef && slotKey) {
        transaction.set(slotRef, sanitizeForFirestore({
          id: slotKey,
          bookingId,
          businessId,
          itemId: data.itemId,
          bookingDate: data.bookingDate,
          bookingTimeSlot: data.bookingTimeSlot,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        }));
      }

      const sanitized = sanitizeForFirestore(booking);
      transaction.set(bookingDocRef, sanitized);
    });

    // Create notification
    await createNotification(businessId, {
      type: 'booking',
      title: 'New Booking Request',
      message: `New ${data.bookingType.replace('_', ' ')} request from ${data.customerName} for ${data.itemName}.`,
      link: '/dashboard/bookings',
      entityType: 'booking',
      entityId: booking.id,
      idempotencyKey: `booking_${booking.id}`,
      metadata: { bookingId: booking.id, bookingNumber: booking.bookingNumber }
    });

    // Automatically update/create customer
    await upsertCustomerFromBooking(businessId, booking);
    invalidateReadCache(`bookings:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
  } catch (err: any) {
    console.error('Firestore createBooking error:', err);
    throw err;
  }

  return booking;
}

export async function getBookings(businessId: string, status?: BookingStatus): Promise<Booking[]> {
  if (!businessId || !auth?.currentUser) return [];
  const allBookings = await cachedFirestoreRead<Booking[]>({
    cacheKey: `bookings:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_bookings_${businessId}`,
    defaultValue: [],
    context: 'getBookings',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'bookings');
      const snap = await getDocs(query(colRef, limit(250)));
      return snap.docs
        .map((d) => d.data() as Booking)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });

  return status ? allBookings.filter((b) => b.status === status) : allBookings;
}

export async function updateBookingStatus(businessId: string, bookingId: string, status: BookingStatus): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'bookings', bookingId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const bookingData = snap.data() as Booking;
      if (status === 'cancelled' && bookingData.itemId && bookingData.bookingDate && bookingData.bookingTimeSlot) {
        const slotKey = `${bookingData.itemId}_${bookingData.bookingDate}_${bookingData.bookingTimeSlot.replace(/[^a-zA-Z0-9]/g, '_')}`;
        const slotRef = doc(db, 'businesses', businessId, 'slot_reservations', slotKey);
        await updateDoc(slotRef, { status: 'cancelled', updatedAt: Date.now() }).catch(() => {});
      }
    }

    await updateDoc(docRef, {
      status,
      updatedAt: Date.now(),
    });
    invalidateReadCache(`bookings:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
  } catch (err) {
    console.error('Firestore updateBookingStatus error:', err);
    throw err;
  }
}

export async function updateBookingDetails(
  businessId: string,
  bookingId: string,
  updates: Partial<Booking>
): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'bookings', bookingId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Booking not found');
  const existing = snap.data() as Booking;

  await updateDoc(docRef, sanitizeForFirestore({
    ...updates,
    updatedAt: Date.now(),
  }));

  if (updates.bookingDate || updates.bookingTimeSlot || updates.status) {
    try {
      const newDate = updates.bookingDate || existing.bookingDate;
      const newSlot = updates.bookingTimeSlot || existing.bookingTimeSlot;
      const newStatus = updates.status || existing.status;
      const slotKey = `${existing.itemId}_${newDate}_${newSlot.replace(/[^a-zA-Z0-9]/g, '_')}`;
      const slotRef = doc(db, 'businesses', businessId, 'slot_reservations', slotKey);
      if (newStatus === 'cancelled') {
        await deleteDoc(slotRef).catch(() => {});
      } else {
        await setDoc(slotRef, sanitizeForFirestore({
          id: slotKey,
          businessId,
          itemId: existing.itemId,
          bookingDate: newDate,
          bookingTimeSlot: newSlot,
          status: newStatus,
          updatedAt: Date.now(),
        }), { merge: true });
      }
    } catch (e) {
      console.warn('Slot reservation sync error:', e);
    }
  }
  invalidateReadCache(`bookings:${businessId}`);
  invalidateReadCache(`analytics:${businessId}`);
}

export async function deleteBooking(businessId: string, bookingId: string): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'bookings', bookingId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    const booking = snap.data() as Booking;
    if (booking.itemId && booking.bookingDate && booking.bookingTimeSlot) {
      const slotKey = `${booking.itemId}_${booking.bookingDate}_${booking.bookingTimeSlot.replace(/[^a-zA-Z0-9]/g, '_')}`;
      const slotRef = doc(db, 'businesses', businessId, 'slot_reservations', slotKey);
      await deleteDoc(slotRef).catch(() => {});
    }
  }
  await deleteDoc(docRef);
  invalidateReadCache(`bookings:${businessId}`);
  invalidateReadCache(`analytics:${businessId}`);
}

export function subscribeToBookings(businessId: string, callback: (bookings: Booking[]) => void): () => void {
  if (!businessId || !auth?.currentUser || isQuotaCooldownActive()) {
    callback([]);
    return () => {};
  }
  try {
    const colRef = collection(db, 'businesses', businessId, 'bookings');
    const q = query(colRef, limit(200));
    
    const unsubscribe = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => d.data() as Booking);
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      callback(list);
    }, (err) => {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded('subscribeToBookings');
      } else {
        console.warn('Firestore bookings subscription notice:', err?.message || err);
      }
      callback([]);
    });
    
    return unsubscribe;
  } catch (e) {
    console.warn('Could not initialize bookings subscription:', e);
    return () => {};
  }
}

/**
 * Customers Aggregation & CRM
 */
export async function getCustomers(businessId: string): Promise<Customer[]> {
  if (!businessId || !auth?.currentUser) return [];
  return cachedFirestoreRead<Customer[]>({
    cacheKey: `customers:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_customers_${businessId}`,
    defaultValue: [],
    context: 'getCustomers',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'customers');
      const snap = await getDocs(query(colRef, limit(300)));
      return snap.docs
        .map((d) => d.data() as Customer)
        .sort((a, b) => (b.lastInteractionAt || 0) - (a.lastInteractionAt || 0));
    },
  });
}

export async function createCustomerManual(businessId: string, data: Partial<Customer>): Promise<Customer> {
  const rawPhone = data.phone || data.whatsapp || '';
  const cleanPhone = rawPhone.replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
  const custId = cleanPhone ? 'cust_' + cleanPhone : 'cust_' + Date.now();
  const docRef = doc(db, 'businesses', businessId, 'customers', custId);
  const now = Date.now();
  const newCustomer: Customer = {
    id: custId,
    businessId,
    name: data.name || 'Customer',
    phone: rawPhone,
    whatsapp: data.whatsapp || rawPhone,
    email: data.email || '',
    address: data.address || '',
    notes: data.notes || '',
    tags: data.tags || [],
    totalOrders: data.totalOrders || 0,
    totalBookings: data.totalBookings || 0,
    totalSpent: data.totalSpent || 0,
    firstInteractionAt: now,
    lastInteractionAt: now,
  };
  await setDoc(docRef, sanitizeForFirestore(newCustomer));
  invalidateReadCache(`customers:${businessId}`);
  invalidateReadCache(`analytics:${businessId}`);
  return newCustomer;
}

export async function updateCustomer(businessId: string, customerId: string, updates: Partial<Customer>): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'customers', customerId);
  await updateDoc(docRef, sanitizeForFirestore({
    ...updates,
    updatedAt: Date.now(),
    lastInteractionAt: Date.now(),
  }));
  invalidateReadCache(`customers:${businessId}`);
}

export async function deleteCustomer(businessId: string, customerId: string): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'customers', customerId);
  await deleteDoc(docRef);
  invalidateReadCache(`customers:${businessId}`);
  invalidateReadCache(`analytics:${businessId}`);
}

async function safeUpsertCustomer(businessId: string, customerData: {
  name?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  orderDelta?: number;
  bookingDelta?: number;
  spentDelta?: number;
  sourceModule?: string;
  sourceModules?: string[];
}): Promise<void> {
  const rawPhone = customerData.phone;
  if (!rawPhone) return;
  const cleanPhone = rawPhone.replace(/\D/g, '').replace(/^91(\d{10})$/, '$1');
  if (!cleanPhone || cleanPhone.length < 10) return;

  try {
    // Delegate public customer upsert to rate-limited backend endpoint (customers subcollection is owner-only for direct writes)
    await fetch('/api/customers/upsert-public', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId,
        ...customerData,
        phone: cleanPhone,
      }),
    }).catch(() => {});
    invalidateReadCache(`customers:${businessId}`);
    invalidateReadCache(`analytics:${businessId}`);
  } catch (e) {
    console.warn('Customer upsert notice:', e);
  }
}

export async function upsertCustomerFromOrder(businessId: string, order: Order): Promise<void> {
  await safeUpsertCustomer(businessId, {
    name: order.customerName,
    phone: order.customerPhone,
    whatsapp: order.customerWhatsApp || order.customerPhone,
    email: order.customerEmail,
    address: order.customerAddress,
    orderDelta: 1,
    spentDelta: order.total,
    sourceModule: 'storefront',
  });
}

export async function upsertCustomerFromBooking(businessId: string, booking: Booking): Promise<void> {
  await safeUpsertCustomer(businessId, {
    name: booking.customerName,
    phone: booking.customerPhone,
    email: booking.customerEmail,
    bookingDelta: 1,
    spentDelta: booking.totalAmount || 0,
    sourceModule: 'consultation',
  });
}

export async function upsertCustomerFromEventTicket(businessId: string, ticket: EventTicket): Promise<void> {
  await safeUpsertCustomer(businessId, {
    name: ticket.customerName,
    phone: ticket.customerPhone,
    email: ticket.customerEmail,
    bookingDelta: 1,
    spentDelta: ticket.price || 0,
    sourceModule: 'event',
  });
}

export async function upsertCustomerFromQuoteRequest(businessId: string, quote: CustomQuoteRequest): Promise<void> {
  await safeUpsertCustomer(businessId, {
    name: quote.customerName,
    phone: quote.customerPhone,
    email: quote.customerEmail,
    sourceModule: 'quote',
  });
}

export async function upsertCustomerFromReview(businessId: string, review: Review): Promise<void> {
  await safeUpsertCustomer(businessId, {
    name: review.customerName,
    phone: review.customerPhone,
    sourceModule: 'review',
  });
}

/**
 * Reviews & Ratings
 */
export async function getReviews(businessId: string): Promise<Review[]> {
  if (!businessId) return [];
  return cachedFirestoreRead<Review[]>({
    cacheKey: `reviews:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_reviews_${businessId}`,
    defaultValue: [],
    context: 'getReviews',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'reviews');
      const snap = await getDocs(query(colRef, limit(200)));
      return snap.docs
        .map((d) => d.data() as Review)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });
}

export async function createReview(
  businessId: string,
  data: Omit<Review, 'id' | 'businessId' | 'createdAt'>
): Promise<Review> {
  const reviewDocRef = doc(collection(db, 'businesses', businessId, 'reviews'));
  const reviewId = reviewDocRef.id;
  const review: Review = {
    ...data,
    id: reviewId,
    businessId,
    createdAt: Date.now(),
  };

  await setDoc(reviewDocRef, sanitizeForFirestore(review));
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_offline_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );

  // Upsert customer CRM record
  await upsertCustomerFromReview(businessId, review);

  // Create notification
  await createNotification(businessId, {
    type: 'review',
    title: 'New Review Received',
    message: `${data.customerName} gave a ${data.rating}-star review.`,
    link: '/dashboard/reviews',
    entityType: 'review',
    entityId: reviewId,
    idempotencyKey: `review_${reviewId}`,
    metadata: { reviewId: reviewId }
  });

  return review;
}

export async function replyToReview(businessId: string, reviewId: string, reply: string): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'reviews', reviewId);
  await updateDoc(docRef, sanitizeForFirestore({
    reply,
    replyAt: Date.now(),
  }));
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_offline_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );
}

export async function updateReview(businessId: string, reviewId: string, updates: Partial<Review>): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'reviews', reviewId);
  const updatePayload: any = {
    ...updates,
    updatedAt: Date.now(),
  };
  if (updates.reply !== undefined && updates.reply !== null && updates.reply !== '') {
    updatePayload.repliedAt = Date.now();
  } else if (updates.reply === '') {
    updatePayload.repliedAt = null;
  }
  await updateDoc(docRef, sanitizeForFirestore(updatePayload));
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_offline_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );
}

export async function updateReviewStatus(businessId: string, reviewId: string, status: 'published' | 'hidden' | 'pending'): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'reviews', reviewId);
  await updateDoc(docRef, sanitizeForFirestore({
    status,
    isApproved: status === 'published',
    updatedAt: Date.now(),
  }));
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_offline_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );
}

export async function deleteReview(businessId: string, reviewId: string): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'reviews', reviewId);
  await deleteDoc(docRef);
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_offline_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );
}

/**
 * Notifications
 */
export async function createNotification(
  businessId: string,
  data: Omit<Notification, 'id' | 'businessId' | 'createdAt' | 'read'> & {
    idempotencyKey?: string;
  }
): Promise<Notification | null> {
  if (!businessId) return null;
  try {
    // 1. Fetch business doc to determine profileType, ownerId, and module eligibility
    const bizRef = doc(db, 'businesses', businessId);
    const bizSnap = await getDoc(bizRef);
    if (!bizSnap.exists()) {
      console.warn('Cannot create notification: Business profile not found:', businessId);
      return null;
    }
    const biz = bizSnap.data() as BusinessProfile;
    const isCreator = biz.profileType === 'creator' || biz.storeType === 'creator' || biz.type === 'digital_creator';
    const profileType: 'creator' | 'vendor' = isCreator ? 'creator' : 'vendor';
    const ownerId = biz.ownerId;
    const modules = biz.modules || {};

    // 2. Module-aware gating: strictly prevent creating notifications for disabled modules
    if (data.type === 'order' || data.type === 'digital_product') {
      if (isCreator && !modules.digital_products && !modules.digitalProducts && !modules.cart_ordering) {
        return null;
      }
      if (!isCreator && !modules.products && !modules.menu && !modules.cart_ordering && !modules.table_delivery && !modules.digital_products) {
        return null;
      }
    } else if (data.type === 'booking' || data.type === 'consultation') {
      if (!modules.booking_appointments && !modules.stay_booking && !modules.rental_booking) {
        return null;
      }
    } else if (data.type === 'quote') {
      if (!modules.custom_quotes) return null;
    } else if (data.type === 'event') {
      if (!modules.events_tickets && !modules.events_ticketing) return null;
    } else if (data.type === 'review') {
      if (!modules.reviews) return null;
    }

    // 3. Delegate notification creation to trusted server API
    try {
      const resp = await fetch('/api/notifications/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          ...data,
        }),
      });
      if (resp.ok) {
        return {
          ...data,
          id: data.idempotencyKey || `notif_${Date.now()}`,
          businessId,
          ownerId: ownerId || undefined,
          profileType,
          read: false,
          createdAt: Date.now(),
        } as Notification;
      }
    } catch (apiErr) {
      console.warn('[Notification] Server notification endpoint unreachable, checking client auth:', apiErr);
    }

    // 4. Authenticated Owner fallback write
    if (auth?.currentUser && auth.currentUser.uid === ownerId) {
      const notifDocId = data.idempotencyKey || `notif_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const docRef = doc(db, 'businesses', businessId, 'notifications', notifDocId);
      const notification: Notification = {
        ...data,
        id: notifDocId,
        businessId,
        ownerId: ownerId || undefined,
        profileType,
        read: false,
        createdAt: Date.now(),
      };
      await setDoc(docRef, sanitizeForFirestore(notification));
      return notification;
    }

    return null;
  } catch (err) {
    console.error('Error creating notification:', err);
    return null;
  }
}

export function subscribeToNotifications(
  businessId: string,
  callback: (notifications: Notification[]) => void,
  profileType?: 'vendor' | 'creator'
): () => void {
  if (!businessId || !auth?.currentUser || isQuotaCooldownActive()) {
    callback([]);
    return () => {};
  }
  try {
    const colRef = collection(db, 'businesses', businessId, 'notifications');
    const q = query(colRef, orderBy('createdAt', 'desc'), limit(25));
    return onSnapshot(
      q,
      (snap) => {
        // Strict tenant + profile isolation (Firestore security rules already enforce owner/admin authorization)
        const list = snap.docs
          .map((d) => d.data() as Notification)
          .filter((n) => {
            if (n.businessId !== businessId) return false;
            if (profileType && n.profileType && n.profileType !== profileType) return false;
            return true;
          });

        callback(list);
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          markQuotaExceeded('subscribeToNotifications');
        } else {
          console.warn('Firestore notifications subscription notice:', err?.message || err);
        }
        callback([]);
      }
    );
  } catch (e) {
    console.warn('Could not initialize notifications subscription:', e);
    return () => {};
  }
}

export async function markNotificationAsRead(businessId: string, notificationId: string): Promise<void> {
  if (!businessId || !notificationId || !auth?.currentUser) return;
  const docRef = doc(db, 'businesses', businessId, 'notifications', notificationId);
  await updateDoc(docRef, { read: true, updatedAt: Date.now() });
}

export async function markAllNotificationsAsRead(businessId: string): Promise<void> {
  if (!businessId || !auth?.currentUser) return;
  try {
    const colRef = collection(db, 'businesses', businessId, 'notifications');
    const q = query(colRef, where('read', '==', false));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => {
      batch.update(d.ref, { read: true, updatedAt: Date.now() });
    });
    await batch.commit();
  } catch (err) {
    console.error('Error marking all as read:', err);
  }
}

export async function deleteNotification(businessId: string, notificationId: string): Promise<void> {
  if (!businessId || !notificationId || !auth?.currentUser) return;
  const docRef = doc(db, 'businesses', businessId, 'notifications', notificationId);
  await deleteDoc(docRef);
}

/**
 * Offers & Coupons
 */
export async function getOffers(businessId: string): Promise<Offer[]> {
  if (!businessId) return [];
  return cachedFirestoreRead<Offer[]>({
    cacheKey: `offers:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_offers_${businessId}`,
    defaultValue: [],
    context: 'getOffers',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'offers');
      const snap = await getDocs(query(colRef, limit(100)));
      return snap.docs
        .map((d) => d.data() as Offer)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });
}

export async function createOffer(
  businessId: string,
  data: Omit<Offer, 'id' | 'businessId' | 'createdAt'>
): Promise<Offer> {
  const offerDocRef = doc(collection(db, 'businesses', businessId, 'offers'));
  const offerId = offerDocRef.id;
  const offer: Offer = {
    ...data,
    id: offerId,
    businessId,
    createdAt: Date.now(),
  };

  await setDoc(offerDocRef, sanitizeForFirestore(offer));
  invalidateReadCache(`offers:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  return offer;
}

export async function updateOffer(businessId: string, offerId: string, data: Partial<Offer>): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'offers', offerId);
  await updateDoc(docRef, sanitizeForFirestore(data));
  invalidateReadCache(`offers:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
}

export async function deleteOffer(businessId: string, offerId: string): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'offers', offerId);
  await deleteDoc(docRef);
  invalidateReadCache(`offers:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
}

/**
 * Analytics Events & Dashboard Metrics
 */
export async function recordAnalyticsEvent(
  businessId: string,
  eventType: CanonicalAnalyticsEventType | string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const eventDocRef = doc(collection(db, 'businesses', businessId, 'analyticsEvents'));
    const eventId = eventDocRef.id;
    await setDoc(eventDocRef, sanitizeForFirestore({
      id: eventId,
      businessId,
      eventType,
      metadata: metadata || {},
      timestamp: Date.now(),
    }));
  } catch (e) {
    // Non-blocking telemetry
  }
}

export async function getAnalyticsSummary(businessId: string): Promise<AnalyticsSummary> {
  const fallback: AnalyticsSummary = {
    totalOrders: 0,
    totalRevenue: 0,
    totalBookings: 0,
    totalCustomers: 0,
    totalProducts: 0,
    storeViews: 0,
    whatsappClicks: 0,
    conversionRate: 0,
    recentOrders: [],
    recentBookings: [],
  };
  if (!businessId) return fallback;

  return cachedFirestoreRead<AnalyticsSummary>({
    cacheKey: `analytics:${businessId}:summary`,
    ttlMs: 60_000,
    defaultValue: fallback,
    context: 'getAnalyticsSummary',
    fetcher: async () => {
      const [orders, bookings, customers, items, eventsSnap] = await Promise.all([
        getOrders(businessId),
        getBookings(businessId),
        getCustomers(businessId),
        getCatalogItems(businessId),
        getDocs(
          query(
            collection(db, 'businesses', businessId, 'analyticsEvents'),
            orderBy('timestamp', 'desc'),
            limit(400)
          )
        ).catch(() => ({ docs: [] } as any)),
      ]);

      const completedOrders = orders.filter((o) =>
        o.status !== 'cancelled' &&
        o.paymentStatus !== 'refunded' &&
        (o.paymentStatus === 'paid' || o.status === 'delivered' || o.status === 'confirmed')
      );
      const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.total || 0), 0);

      const events = eventsSnap.docs.map((d: any) => d.data());
      const storeViews = events.filter((e: any) => e.eventType === 'store_view').length;
      const whatsappClicks = events.filter((e: any) => e.eventType === 'whatsapp_click').length;
      const bioLinkViews = events.filter((e: any) => e.eventType === 'biolink_view' || e.eventType === 'bio_view').length;
      const bioLinkClicks = events.filter((e: any) => e.eventType === 'biolink_click' || e.eventType === 'bio_click').length;

      const totalConversions = completedOrders.length + bookings.filter((b) => b.status !== 'cancelled').length;
      const conversionRate = storeViews > 0 ? (totalConversions / storeViews) * 100 : totalConversions > 0 ? 100 : 0;

      return {
        totalOrders: orders.length,
        totalRevenue,
        totalBookings: bookings.length,
        totalCustomers: customers.length,
        totalProducts: items.length,
        storeViews: Math.max(storeViews, orders.length + bookings.length),
        whatsappClicks,
        bioLinkViews,
        bioLinkClicks,
        conversionRate: Math.min(100, Math.round(conversionRate * 10) / 10),
        recentOrders: orders.slice(0, 5),
        recentBookings: bookings.slice(0, 5),
      };
    },
  });
}

export async function getCreatorAnalyticsSummary(
  businessId: string,
  timeRange: 'today' | '7d' | '30d' | '90d' | 'all' = '7d'
): Promise<CreatorAnalyticsSummary> {
  const now = Date.now();
  let startTime = 0;
  if (timeRange === 'today') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    startTime = today.getTime();
  } else if (timeRange === '7d') {
    startTime = now - 7 * 24 * 60 * 60 * 1000;
  } else if (timeRange === '30d') {
    startTime = now - 30 * 24 * 60 * 60 * 1000;
  } else if (timeRange === '90d') {
    startTime = now - 90 * 24 * 60 * 60 * 1000;
  }

  try {
    const [
      eventsSnap,
      orders,
      bookings,
      eventsList,
      ticketsList,
      quotesSnap,
      quoteReqsSnap,
      reviewsList,
      affiliatesList,
      catalogList,
    ] = await Promise.all([
      getDocs(
        query(
          collection(db, 'businesses', businessId, 'analyticsEvents'),
          orderBy('timestamp', 'desc'),
          limit(400)
        )
      ).catch(() => ({ docs: [] } as any)),
      getOrders(businessId).catch(() => []),
      getBookings(businessId).catch(() => []),
      getEvents(businessId).catch(() => []),
      getEventTickets(businessId).catch(() => []),
      getDocs(query(collection(db, 'businesses', businessId, 'quotes'), limit(200))).catch(() => ({ docs: [] } as any)),
      getDocs(query(collection(db, 'businesses', businessId, 'quote_requests'), limit(200))).catch(() => ({ docs: [] } as any)),
      getReviews(businessId).catch(() => []),
      getAffiliateProducts(businessId).catch(() => []),
      getCatalogItems(businessId).catch(() => []),
    ]);

    const rawEvents = eventsSnap.docs.map((d: any) => d.data());
    const filteredEvents = startTime > 0 ? rawEvents.filter((e: any) => (e.timestamp || 0) >= startTime) : rawEvents;

    const normalizeType = (type: string): CanonicalAnalyticsEventType => {
      if (type === 'biolink_view' || type === 'bio_views') return 'bio_view';
      if (type === 'biolink_click' || type === 'bio_clicks' || type === 'bio_link_click') return 'bio_click';
      if (type === 'portfolio_views') return 'portfolio_view';
      if (type === 'project_views') return 'project_view';
      if (type === 'resume_downloads') return 'digital_download';
      return type as CanonicalAnalyticsEventType;
    };

    let totalViews = 0;
    let totalClicks = 0;
    
    let bioViews = 0;
    let bioClicks = 0;
    const clicksPerLink: Record<string, number> = {};

    let portfolioViews = 0;
    let projectViews = 0;
    let portfolioEnquiries = 0;
    const viewsPerProject: Record<string, number> = {};

    let digitalViews = 0;
    let digitalDownloads = 0;

    let affiliateImpressions = 0;
    let affiliateClicks = 0;
    const clicksPerProduct: Record<string, { title: string; clicks: number }> = {};

    filteredEvents.forEach((ev: any) => {
      const norm = normalizeType(ev.eventType);
      if (['profile_view', 'bio_view', 'portfolio_view', 'digital_product_view', 'consultation_view', 'event_view', 'quote_view', 'review_view', 'affiliate_impression', 'store_view'].includes(norm)) {
        totalViews++;
      }
      if (['bio_click', 'affiliate_click', 'whatsapp_click', 'project_view', 'share', 'qr_scan'].includes(norm)) {
        totalClicks++;
      }

      if (norm === 'bio_view') bioViews++;
      if (norm === 'bio_click') {
        bioClicks++;
        const linkId = ev.metadata?.linkId;
        if (linkId) {
          clicksPerLink[linkId] = (clicksPerLink[linkId] || 0) + 1;
        }
      }

      if (norm === 'portfolio_view') portfolioViews++;
      if (norm === 'project_view') {
        projectViews++;
        const projectId = ev.metadata?.projectId || ev.metadata?.itemId;
        if (projectId) {
          viewsPerProject[projectId] = (viewsPerProject[projectId] || 0) + 1;
        }
      }
      if (norm === 'whatsapp_click' && ev.metadata?.source === 'portfolio') {
        portfolioEnquiries++;
      }

      if (norm === 'digital_product_view') digitalViews++;
      if (norm === 'digital_download') digitalDownloads++;

      if (norm === 'affiliate_impression') affiliateImpressions++;
      if (norm === 'affiliate_click') {
        affiliateClicks++;
        const itemId = ev.metadata?.itemId || ev.metadata?.productId;
        const title = ev.metadata?.title || 'Affiliate Item';
        if (itemId) {
          if (!clicksPerProduct[itemId]) {
            clicksPerProduct[itemId] = { title, clicks: 0 };
          }
          clicksPerProduct[itemId].clicks += 1;
        }
      }
    });

    // 1. Digital Store Revenue: Realized paid digital transactions only (not pending or unverified)
    const digitalOrders = orders.filter((o) => {
      if (startTime > 0 && (o.createdAt || 0) < startTime) return false;
      const isPaid = o.paymentStatus === 'paid' || (o.total === 0 && (o.status === 'confirmed' || o.status === 'delivered'));
      const notRefundedOrCancelled = o.status !== 'cancelled' && o.paymentStatus !== 'refunded';
      return isPaid && notRefundedOrCancelled;
    });
    const digitalSalesCount = digitalOrders.length;
    const digitalRevenue = digitalOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const digitalProductsCount = catalogList.filter((c: any) => c.itemType === 'course' || c.downloadUrl || (c.digitalFiles && c.digitalFiles.length > 0)).length;

    // 2. Consultation Revenue: Authoritative paid/confirmed transactions only
    const filteredBookings = bookings.filter((b) => {
      if (startTime > 0 && (b.createdAt || 0) < startTime) return false;
      return (b.status as string) !== 'cancelled' && (b.status as string) !== 'refunded' && b.paymentStatus !== 'refunded';
    });
    const pendingBookings = filteredBookings.filter((b) => b.status === 'pending' && b.paymentStatus !== 'paid').length;
    const completedBookings = filteredBookings.filter((b) => b.status === 'completed' || (b.status === 'confirmed' && b.paymentStatus === 'paid')).length;
    const paidBookings = filteredBookings.filter((b) => b.paymentStatus === 'paid' || (b.totalAmount === 0 && (b.status === 'confirmed' || b.status === 'completed')));
    const consultationRevenue = paidBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    // 3. Event Revenue: Only paid/valid tickets, not pending or failed payments, excluding refunds
    const filteredTickets = ticketsList.filter((t) => {
      if (startTime > 0 && (t.createdAt || 0) < startTime) return false;
      const isPaid = t.paymentStatus === 'paid' || (t.price === 0 && t.status !== 'cancelled');
      const notRefundedOrCancelled = t.status !== 'cancelled' && t.status !== 'refunded' && t.paymentStatus !== 'refunded';
      return isPaid && notRefundedOrCancelled;
    });
    const eventRevenue = filteredTickets.reduce((sum, t) => sum + (t.price || 0), 0);

    // 4. Quote Revenue: Only paid quotes, excluding refunds
    const quoteReqs = quoteReqsSnap.docs.map((d: any) => d.data()).filter((q: any) => startTime === 0 || (q.createdAt || 0) >= startTime);
    const quotes = quotesSnap.docs.map((d: any) => d.data()).filter((q: any) => startTime === 0 || (q.createdAt || 0) >= startTime);
    const quotesSent = quotes.length;
    const quotesAccepted = quotes.filter((q: any) => q.status === 'accepted' || q.status === 'paid').length;
    const quotesPaidList = quotes.filter((q: any) => {
      const isPaid = q.status === 'paid' || q.paymentStatus === 'paid';
      const notRefundedOrCancelled = q.status !== 'refunded' && q.paymentStatus !== 'refunded' && q.status !== 'cancelled';
      return isPaid && notRefundedOrCancelled;
    });
    const quoteRevenue = quotesPaidList.reduce((sum: number, q: any) => sum + (q.totalAmount || q.amount || 0), 0);

    const filteredReviews = reviewsList.filter((r) => startTime === 0 || (r.createdAt || 0) >= startTime);
    const publishedReviews = filteredReviews.filter((r) => r.status === 'published');
    const pendingReviews = filteredReviews.filter((r) => r.status === 'pending');
    const avgRating = publishedReviews.length > 0
      ? Number((publishedReviews.reduce((sum, r) => sum + r.rating, 0) / publishedReviews.length).toFixed(1))
      : 0;

    const totalConversions = digitalSalesCount + completedBookings + filteredTickets.length + quotesPaidList.length;
    const totalRevenue = digitalRevenue + consultationRevenue + eventRevenue + quoteRevenue;
    const overallCtr = totalViews > 0 ? Number(((totalClicks / totalViews) * 100).toFixed(1)) : 0;
    const bioCtr = bioViews > 0 ? Number(((bioClicks / bioViews) * 100).toFixed(1)) : 0;
    const affiliateCtr = affiliateImpressions > 0 ? Number(((affiliateClicks / affiliateImpressions) * 100).toFixed(1)) : 0;
    const digitalConversionRate = digitalViews > 0 ? Number(((digitalSalesCount / digitalViews) * 100).toFixed(1)) : 0;

    const daysCount = timeRange === 'today' ? 1 : timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 14;
    const dailyTrends: Array<{ dateStr: string; day: string; views: number; clicks: number; conversions: number; revenue: number }> = [];

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
      const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
      const dayName = d.toLocaleDateString(undefined, { weekday: 'short' });
      const dateFormatted = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

      const dayEvents = rawEvents.filter((e: any) => (e.timestamp || 0) >= startOfDay && (e.timestamp || 0) <= endOfDay);
      const dayViews = dayEvents.filter((e: any) => ['profile_view', 'bio_view', 'portfolio_view', 'digital_product_view', 'consultation_view', 'event_view', 'quote_view', 'review_view', 'affiliate_impression', 'store_view'].includes(normalizeType(e.eventType))).length;
      const dayClicks = dayEvents.filter((e: any) => ['bio_click', 'affiliate_click', 'whatsapp_click', 'project_view', 'share', 'qr_scan'].includes(normalizeType(e.eventType))).length;

      const dayOrders = digitalOrders.filter((o) => (o.createdAt || 0) >= startOfDay && (o.createdAt || 0) <= endOfDay);
      const dayBookings = paidBookings.filter((b) => (b.createdAt || 0) >= startOfDay && (b.createdAt || 0) <= endOfDay);
      const dayTickets = filteredTickets.filter((t) => (t.createdAt || 0) >= startOfDay && (t.createdAt || 0) <= endOfDay);
      const dayQuotesPaid = quotesPaidList.filter((q: any) => (q.updatedAt || q.createdAt || 0) >= startOfDay && (q.updatedAt || q.createdAt || 0) <= endOfDay);

      const dayConversions = dayOrders.length + dayBookings.length + dayTickets.length + dayQuotesPaid.length;
      const dayRevenue = dayOrders.reduce((sum, o) => sum + (o.total || 0), 0) +
        dayBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0) +
        dayTickets.reduce((sum, t) => sum + (t.price || 0), 0) +
        dayQuotesPaid.reduce((sum: number, q: any) => sum + (q.totalAmount || q.amount || 0), 0);

      dailyTrends.push({
        dateStr: dateFormatted,
        day: dayName,
        views: dayViews,
        clicks: dayClicks,
        conversions: dayConversions,
        revenue: dayRevenue,
      });
    }

    const recentEvents = filteredEvents
      .sort((a: any, b: any) => (b.timestamp || 0) - (a.timestamp || 0))
      .slice(0, 15)
      .map((e: any) => {
        const norm = normalizeType(e.eventType);
        let title = 'Interaction';
        let subtitle = e.metadata?.title || e.metadata?.url || 'Direct visitor';
        if (norm === 'bio_view') title = 'Bio Link Viewed';
        else if (norm === 'bio_click') title = `Bio Link Clicked: ${e.metadata?.title || 'Link'}`;
        else if (norm === 'portfolio_view') title = 'Portfolio Viewed';
        else if (norm === 'project_view') title = `Project Showcase Viewed: ${e.metadata?.title || 'Case Study'}`;
        else if (norm === 'digital_product_view') title = `Digital Product Viewed: ${e.metadata?.title || 'Product'}`;
        else if (norm === 'digital_purchase') title = `Digital Purchase: ${e.metadata?.productName || 'Asset'}`;
        else if (norm === 'digital_download') title = `Digital Asset Downloaded: ${e.metadata?.productName || 'File'}`;
        else if (norm === 'consultation_booking') title = `1:1 Consultation Booked: ${e.metadata?.customerName || 'Client'}`;
        else if (norm === 'event_registration' || norm === 'event_ticket_purchase') title = `Event Ticket Confirmed: ${e.metadata?.eventName || 'Pass'}`;
        else if (norm === 'quote_request') title = `Quote Requested by ${e.metadata?.customerName || 'Client'}`;
        else if (norm === 'quote_paid') title = `Quote Payment Received: #${e.metadata?.quoteNumber || ''}`;
        else if (norm === 'review_submitted') title = `Review Submitted (${e.metadata?.rating || 5} Stars)`;
        else if (norm === 'affiliate_click') title = `Affiliate Outbound Click: ${e.metadata?.title || 'Product'}`;
        else if (norm === 'whatsapp_click') title = 'WhatsApp Direct Inquiry';

        return {
          id: e.id || `ev_${e.timestamp}_${Math.random().toString(36).slice(2, 6)}`,
          eventType: norm,
          timestamp: e.timestamp || Date.now(),
          title,
          subtitle,
          metadata: e.metadata,
        };
      });

    return {
      timeRange,
      totalViews,
      totalClicks,
      overallCtr,
      totalRevenue,
      totalConversions,
      bioLink: {
        views: bioViews,
        clicks: bioClicks,
        ctr: bioCtr,
        clicksPerLink,
      },
      portfolio: {
        views: portfolioViews,
        projectViews,
        enquiries: portfolioEnquiries,
        viewsPerProject,
      },
      digitalStore: {
        productsCount: digitalProductsCount,
        salesCount: digitalSalesCount,
        revenue: digitalRevenue,
        downloadsCount: digitalDownloads,
        conversionRate: digitalConversionRate,
        salesPerProduct: {},
      },
      consultations: {
        totalBookings: filteredBookings.length,
        pendingBookings,
        completedBookings,
        revenue: consultationRevenue,
      },
      events: {
        eventsCount: eventsList.length,
        ticketsSold: filteredTickets.length,
        attendanceCount: filteredTickets.filter((t) => t.checkedIn).length,
        revenue: eventRevenue,
      },
      quotes: {
        enquiriesCount: quoteReqs.length,
        quotesSent,
        quotesAccepted,
        quotesPaid: quotesPaidList.length,
        revenue: quoteRevenue,
      },
      reviews: {
        total: filteredReviews.length,
        published: publishedReviews.length,
        pending: pendingReviews.length,
        averageRating: avgRating,
      },
      affiliate: {
        impressions: affiliateImpressions,
        outboundClicks: affiliateClicks,
        ctr: affiliateCtr,
        clicksPerProduct,
      },
      dailyTrends,
      recentEvents,
    };
  } catch (err) {
    console.error('Error computing creator analytics summary:', err);
    return {
      timeRange,
      totalViews: 0,
      totalClicks: 0,
      overallCtr: 0,
      totalRevenue: 0,
      totalConversions: 0,
      bioLink: { views: 0, clicks: 0, ctr: 0, clicksPerLink: {} },
      portfolio: { views: 0, projectViews: 0, enquiries: 0, viewsPerProject: {} },
      digitalStore: { productsCount: 0, salesCount: 0, revenue: 0, downloadsCount: 0, conversionRate: 0, salesPerProduct: {} },
      consultations: { totalBookings: 0, pendingBookings: 0, completedBookings: 0, revenue: 0 },
      events: { eventsCount: 0, ticketsSold: 0, attendanceCount: 0, revenue: 0 },
      quotes: { enquiriesCount: 0, quotesSent: 0, quotesAccepted: 0, quotesPaid: 0, revenue: 0 },
      reviews: { total: 0, published: 0, pending: 0, averageRating: 0 },
      affiliate: { impressions: 0, outboundClicks: 0, ctr: 0, clicksPerProduct: {} },
      dailyTrends: [],
      recentEvents: [],
    };
  }
}

/**
 * Permanently delete store account, all items, categories, orders, offers, and wipe all storage bucket images (Cloudinary / Firebase) to save storage costs.
 */
export async function permanentlyDeleteStoreAccount(business: BusinessProfile): Promise<void> {
  const businessId = business.id;
  try {
    // 1. Delete all storage images (logo, cover, banner, maintenance image)
    if (business.logo) await deleteImageFromStorage(business.logo);
    if (business.coverImage) await deleteImageFromStorage(business.coverImage);
    if (business.banner) await deleteImageFromStorage(business.banner);
    if (business.maintenanceImage) await deleteImageFromStorage(business.maintenanceImage);

    // 2. Fetch and delete catalog items & their images
    const items = await getCatalogItems(businessId);
    for (const item of items) {
      if (item.images && Array.isArray(item.images)) {
        for (const img of item.images) {
          await deleteImageFromStorage(img);
        }
      }
      await deleteCatalogItem(businessId, item.id);
    }

    // 3. Fetch and delete categories
    const categories = await getCategories(businessId);
    for (const cat of categories) {
      await deleteCategory(businessId, cat.id);
    }

    // 4. Fetch and delete orders
    const orders = await getOrders(businessId);
    for (const order of orders) {
      await deleteOrder(businessId, order.id);
    }

    // 5. Fetch and delete offers
    const offers = await getOffers(businessId);
    for (const offer of offers) {
      await deleteOffer(businessId, offer.id);
    }

    // 5a. Fetch and delete biolinks
    const links = await getBioLinks(businessId);
    for (const link of links) {
      await deleteBioLink(link.id);
    }

    // 5b. Fetch and delete portfolio items & media
    const portfolioItems = await getPortfolioItems(businessId);
    for (const pItem of portfolioItems) {
      await deletePortfolioItem(businessId, pItem.id, pItem);
    }

    // 5c. Fetch and delete events & media
    const events = await getEvents(businessId);
    for (const ev of events) {
      if (ev.coverImage) await deleteImageFromStorage(ev.coverImage);
      await deleteDoc(doc(db, 'businesses', businessId, 'events', ev.id));
    }

    // 5d. Fetch and delete testimonials
    const testimonials = await getTestimonials(businessId);
    for (const t of testimonials) {
      if (t.clientPhoto) await deleteImageFromStorage(t.clientPhoto);
      await deleteDoc(doc(db, 'businesses', businessId, 'testimonials', t.id));
    }

    // 5e. Fetch and delete custom quotes
    const quotes = await getCustomQuoteRequests(businessId);
    for (const q of quotes) {
      await deleteDoc(doc(db, 'businesses', businessId, 'quote_requests', q.id));
    }

    // 5f. Fetch and delete digital products & images/files
    try {
      const dpSnap = await getDocs(collection(db, 'businesses', businessId, 'digital_products'));
      for (const d of dpSnap.docs) {
        const dp = d.data() as any;
        if (dp.coverImage) await deleteImageFromStorage(dp.coverImage);
        if (dp.fileUrls && Array.isArray(dp.fileUrls)) {
          for (const fUrl of dp.fileUrls) {
            await deleteImageFromStorage(fUrl, 'raw');
          }
        }
        await deleteDoc(d.ref);
      }
    } catch (dpErr) {
      console.warn('Digital products cleanup note:', dpErr);
    }

    // 5g. Fetch and delete bookings
    try {
      const bookings = await getBookings(businessId);
      for (const b of bookings) {
        await deleteDoc(doc(db, 'businesses', businessId, 'bookings', b.id));
      }
    } catch (bkErr) {
      console.warn('Bookings cleanup note:', bkErr);
    }

    // 5h. Fetch and delete customers
    try {
      const customers = await getCustomers(businessId);
      for (const c of customers) {
        await deleteDoc(doc(db, 'businesses', businessId, 'customers', c.id));
      }
    } catch (cErr) {
      console.warn('Customers cleanup note:', cErr);
    }

    // 6. Finally delete business doc & local storage
    await deleteBusiness(businessId);
  } catch (err) {
    console.error('Error permanently deleting store account:', err);
    throw err;
  }
}

// BIO LINKS HELPERS
const getLocalBioLinks = (businessId: string): any[] => {
  try {
    const raw = localStorage.getItem(`storelly_biolinks_${businessId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveLocalBioLinks = (businessId: string, links: any[]) => {
  try {
    localStorage.setItem(`storelly_biolinks_${businessId}`, JSON.stringify(links));
  } catch (e) {
    console.warn('Failed to save biolinks locally:', e);
  }
};

// BIO LINKS
export const getBioLinks = async (businessId: string) => {
  if (!businessId) return [];
  return cachedFirestoreRead<any[]>({
    cacheKey: `biolinks:${businessId}`,
    ttlMs: 15_000,
    localStorageKey: `storelly_biolinks_${businessId}`,
    defaultValue: [],
    context: 'getBioLinks',
    fetcher: async () => {
      const q = query(
        collection(db, 'biolinks'),
        where('businessId', '==', businessId),
        limit(100)
      );
      const snapshot = await getDocs(q);
      const items = sortBioLinks(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      );

      if (items.length > 0) {
        saveLocalBioLinks(businessId, items);
      }
      return items;
    },
  });
};

export const subscribeToBioLinks = (
  businessId: string,
  onData: (links: any[]) => void,
  onError?: (err: unknown) => void
): (() => void) => {
  if (!businessId || isQuotaCooldownActive()) {
    onData(sortBioLinks(getLocalBioLinks(businessId)));
    return () => {};
  }

  const q = query(
    collection(db, 'biolinks'),
    where('businessId', '==', businessId),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = sortBioLinks(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
      saveLocalBioLinks(businessId, items);
      onData(items);
    },
    (err) => {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded('subscribeToBioLinks');
      }
      const localItems = sortBioLinks(getLocalBioLinks(businessId));
      if (localItems.length > 0) onData(localItems);
      onError?.(err);
    }
  );
};

export const createBioLink = async (businessId: string, data: any) => {
  const current = getLocalBioLinks(businessId);
  const resolvedOrder =
    typeof data?.order === 'number' && Number.isFinite(data.order)
      ? data.order
      : getNextBottomBioLinkOrder(current);

  const newLink = {
    ...data,
    order: resolvedOrder,
    businessId,
    ownerId: auth.currentUser?.uid || data.ownerId || '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const tempDocRef = doc(collection(db, 'biolinks'));
  const tempId = tempDocRef.id;
  saveLocalBioLinks(businessId, sortBioLinks([...current, { ...newLink, id: tempId }]));
  invalidateReadCache(`biolinks:${businessId}`);
  evictLocalCacheKeys(`storelly_bio_cache_${businessId}`, `storelly_store_cache_${businessId}`);

  try {
    await setDoc(tempDocRef, sanitizeForFirestore(newLink));
    return tempId;
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded('createBioLink');
      return tempId;
    }
    throw err;
  }
};

export const updateBioLink = async (linkId: string, data: any) => {
  let matchedBusinessId: string | null = data?.businessId || null;
  const localList = getLocalBusinesses();
  for (const b of localList) {
    const bLinks = getLocalBioLinks(b.id);
    const target = bLinks.find((l) => l.id === linkId);
    if (target) {
      matchedBusinessId = b.id;
      const updatedList = bLinks.map((l) =>
        l.id === linkId ? { ...l, ...data, updatedAt: Date.now() } : l
      );
      saveLocalBioLinks(b.id, updatedList);
      break;
    }
  }
  if (matchedBusinessId) {
    invalidateReadCache(`biolinks:${matchedBusinessId}`);
    evictLocalCacheKeys(`storelly_bio_cache_${matchedBusinessId}`, `storelly_store_cache_${matchedBusinessId}`);
  } else {
    invalidateReadCache('biolinks:');
  }

  try {
    const docRef = doc(db, 'biolinks', linkId);
    await updateDoc(
      docRef,
      sanitizeForFirestore({
        ...data,
        updatedAt: Date.now(),
      })
    );
  } catch (err: any) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded('updateBioLink');
      return;
    }
    throw err;
  }
};

export const deleteBioLink = async (linkId: string) => {
  const localList = getLocalBusinesses();
  for (const b of localList) {
    const bLinks = getLocalBioLinks(b.id);
    if (bLinks.some((l) => l.id === linkId)) {
      saveLocalBioLinks(
        b.id,
        bLinks.filter((l) => l.id !== linkId)
      );
      invalidateReadCache(`biolinks:${b.id}`);
      evictLocalCacheKeys(`storelly_bio_cache_${b.id}`, `storelly_store_cache_${b.id}`);
      break;
    }
  }

  try {
    const docRef = doc(db, 'biolinks', linkId);
    await deleteDoc(docRef);
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded('deleteBioLink');
      return;
    }
    throw err;
  }
};

export const updateBioLinksOrder = async (links: any[], fallbackBusinessId?: string) => {
  const now = Date.now();
  const resolvedBusinessId =
    fallbackBusinessId || links.find((l) => l?.businessId)?.businessId || '';
  const normalizedLinks = normalizeBioLinksOrder(links).map((link) => ({
    ...link,
    businessId: link.businessId || resolvedBusinessId,
    updatedAt: now,
  }));

  if (resolvedBusinessId) {
    saveLocalBioLinks(resolvedBusinessId, normalizedLinks);
    invalidateReadCache(`biolinks:${resolvedBusinessId}`);
    evictLocalCacheKeys(`storelly_bio_cache_${resolvedBusinessId}`, `storelly_store_cache_${resolvedBusinessId}`);
  }

  try {
    const batch = writeBatch(db);
    normalizedLinks.forEach((link, index) => {
      if (!link?.id) return;
      const ref = doc(db, 'biolinks', link.id);
      batch.set(
        ref,
        sanitizeForFirestore({
          order: index,
          updatedAt: now,
          businessId: link.businessId || resolvedBusinessId,
          ownerId: link.ownerId || auth.currentUser?.uid || '',
        }),
        { merge: true }
      );
    });
    await batch.commit();
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded('updateBioLinksOrder');
      return;
    }
    throw err;
  }
};

export const recordBioLinkClick = async (businessId: string, linkId: string) => {
  if (!businessId || isQuotaCooldownActive()) return;
  try {
    const eventDocRef = doc(collection(db, 'businesses', businessId, 'analyticsEvents'));
    await setDoc(
      eventDocRef,
      sanitizeForFirestore({
        id: eventDocRef.id,
        businessId,
        eventType: 'bio_click',
        metadata: { linkId },
        timestamp: Date.now(),
      })
    );
  } catch (e) {
    if (isFirestoreQuotaError(e)) markQuotaExceeded('recordBioLinkClick');
    else console.warn('BioLink click tracking notice:', (e as any)?.message || e);
  }
};

export const recordBioLinkView = async (businessId: string) => {
  if (!businessId || isQuotaCooldownActive()) return;
  try {
    const eventDocRef = doc(collection(db, 'businesses', businessId, 'analyticsEvents'));
    await setDoc(
      eventDocRef,
      sanitizeForFirestore({
        id: eventDocRef.id,
        businessId,
        eventType: 'bio_view',
        metadata: {},
        timestamp: Date.now(),
      })
    );
  } catch (e) {
    if (isFirestoreQuotaError(e)) markQuotaExceeded('recordBioLinkView');
    else console.warn('BioLink view tracking notice:', (e as any)?.message || e);
  }
};

export interface BioDailyPoint {
  dateStr: string;
  label: string;
  views: number;
  clicks: number;
}

export interface BioLinkAnalyticsData {
  views: number;
  clicks: number;
  clicksPerLink: Record<string, number>;
  socialClicks: Record<string, number>;
  growthPct: number | null;
  dailySeries: BioDailyPoint[];
  recentClicks: Array<{ id: string; title: string; type: string; timestamp: number }>;
}

const isBioViewType = (t: string) => t === 'bio_view' || t === 'biolink_view' || t === 'bio_views';
const isBioClickType = (t: string) =>
  t === 'bio_click' || t === 'biolink_click' || t === 'bio_clicks' || t === 'bio_link_click';

export function computeBioLinkAnalytics(events: any[]): BioLinkAnalyticsData {
  let views = 0;
  let clicks = 0;
  const clicksPerLink: Record<string, number> = {};
  const socialClicks: Record<string, number> = {};
  const clickItems: Array<{ id: string; title: string; type: string; timestamp: number }> = [];

  const now = new Date();
  const dayBuckets = new Map<string, BioDailyPoint>();
  const orderedKeys: string[] = [];

  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    orderedKeys.push(key);
    dayBuckets.set(key, { dateStr: key, label, views: 0, clicks: 0 });
  }

  const last7Start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
  const prev7Start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13).getTime();
  let last7Total = 0;
  let prev7Total = 0;

  events.forEach((ev: any) => {
    const type = String(ev?.eventType || '');
    const ts = typeof ev?.timestamp === 'number' ? ev.timestamp : Number(ev?.timestamp) || 0;
    let dayKey = '';
    if (ts > 0) {
      const d = new Date(ts);
      dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (ts >= last7Start) last7Total++;
      else if (ts >= prev7Start) prev7Total++;
    }

    if (isBioViewType(type)) {
      views++;
      const bucket = dayBuckets.get(dayKey);
      if (bucket) bucket.views++;
    } else if (isBioClickType(type)) {
      clicks++;
      const bucket = dayBuckets.get(dayKey);
      if (bucket) bucket.clicks++;

      const linkId = ev?.metadata?.linkId;
      if (linkId) {
        clicksPerLink[linkId] = (clicksPerLink[linkId] || 0) + 1;
        if (String(linkId).startsWith('social_')) {
          const platform = String(linkId).replace(/^social_/, '');
          socialClicks[platform] = (socialClicks[platform] || 0) + 1;
        }
      }
      clickItems.push({
        id: ev?.id || `clk_${ts}_${clickItems.length}`,
        title: ev?.metadata?.title || ev?.metadata?.type || 'Link Click',
        type: ev?.metadata?.type || 'custom',
        timestamp: ts,
      });
    }
  });

  const growthPct =
    prev7Total > 0 ? Math.round(((last7Total - prev7Total) / prev7Total) * 100) : null;

  clickItems.sort((a, b) => b.timestamp - a.timestamp);

  return {
    views,
    clicks,
    clicksPerLink,
    socialClicks,
    growthPct,
    dailySeries: orderedKeys.map((k) => dayBuckets.get(k)!),
    recentClicks: clickItems.slice(0, 8),
  };
}

export const getBioLinkAnalytics = async (
  businessId: string,
  forceRefresh = false
): Promise<BioLinkAnalyticsData> => {
  const fallback = computeBioLinkAnalytics([]);
  if (!businessId || !auth?.currentUser) return fallback;

  if (forceRefresh) {
    invalidateReadCache(`biolink_analytics:${businessId}`);
  }

  return cachedFirestoreRead<BioLinkAnalyticsData>({
    cacheKey: `biolink_analytics:${businessId}`,
    ttlMs: 10_000,
    defaultValue: fallback,
    context: 'getBioLinkAnalytics',
    fetcher: async () => {
      const q = query(
        collection(db, 'businesses', businessId, 'analyticsEvents'),
        where('eventType', 'in', ['bio_view', 'biolink_view', 'bio_click', 'biolink_click']),
        limit(500)
      );
      const snap = await getDocs(q);
      const events = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return computeBioLinkAnalytics(events);
    },
  });
};

export const subscribeToBioLinkAnalytics = (
  businessId: string,
  onData: (data: BioLinkAnalyticsData) => void,
  onError?: (err: unknown) => void
): (() => void) => {
  if (!businessId || !auth?.currentUser || isQuotaCooldownActive()) {
    return () => {};
  }

  const q = query(
    collection(db, 'businesses', businessId, 'analyticsEvents'),
    where('eventType', 'in', ['bio_view', 'biolink_view', 'bio_click', 'biolink_click']),
    limit(500)
  );

  return onSnapshot(
    q,
    (snap) => {
      const events = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(computeBioLinkAnalytics(events));
    },
    (err) => {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded('subscribeToBioLinkAnalytics');
      }
      onError?.(err);
    }
  );
};

// ==========================================
// MODULE 3: WORK PORTFOLIO & SHOWCASE SERVICE
// ==========================================

/**
 * Fetch all portfolio items for a business.
 */
export async function getPortfolioItems(
  businessId: string,
  activeOnly = false
): Promise<PortfolioItem[]> {
  if (!businessId) return [];
  const all = await cachedFirestoreRead<PortfolioItem[]>({
    cacheKey: `portfolio:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_portfolio_${businessId}`,
    defaultValue: [],
    context: 'getPortfolioItems',
    fetcher: async () => {
      const portfolioRef = collection(db, 'businesses', businessId, 'portfolio');
      const snap = await getDocs(query(portfolioRef, limit(100)));
      const items: PortfolioItem[] = [];
      snap.forEach((docSnap) => {
        items.push({
          id: docSnap.id,
          businessId,
          ...docSnap.data(),
        } as PortfolioItem);
      });
      return items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    },
  });
  return activeOnly ? all.filter((i) => i.isActive !== false) : all;
}

/**
 * Create a new portfolio work sample.
 */
export async function createPortfolioItem(
  businessId: string,
  data: Omit<PortfolioItem, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
): Promise<PortfolioItem> {
  const portfolioRef = collection(db, 'businesses', businessId, 'portfolio');
  const now = Date.now();

  const cleanData = sanitizeForFirestore({
    ...data,
    createdAt: now,
    updatedAt: now,
  });

  const docRef = await addDoc(portfolioRef, cleanData);
  invalidateReadCache(`portfolio:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);

  return {
    id: docRef.id,
    businessId,
    ...cleanData,
  } as PortfolioItem;
}

/**
 * Update an existing portfolio item.
 */
export async function updatePortfolioItem(
  businessId: string,
  itemId: string,
  data: Partial<PortfolioItem>
): Promise<void> {
  const itemRef = doc(db, 'businesses', businessId, 'portfolio', itemId);
  const cleanData = sanitizeForFirestore({
    ...data,
    updatedAt: Date.now(),
  });

  await updateDoc(itemRef, cleanData);
  invalidateReadCache(`portfolio:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

/**
 * Delete a portfolio item and cleanup associated Cloudinary images/videos.
 */
export async function deletePortfolioItem(
  businessId: string,
  itemId: string,
  itemData?: PortfolioItem
): Promise<void> {
  // Delete from Cloudinary if media exists
  if (itemData) {
    if (itemData.coverImage) {
      deleteImageFromStorage(itemData.coverImage).catch(() => {});
    }
    if (itemData.mediaUrls && itemData.mediaUrls.length > 0) {
      itemData.mediaUrls.forEach((url) => {
        const isVideo = itemData.mediaType === 'video_file' || url.includes('/video/');
        deleteImageFromStorage(url, isVideo ? 'video' : 'image').catch(() => {});
      });
    }
    if (itemData.cloudinaryPublicIds && itemData.cloudinaryPublicIds.length > 0) {
      itemData.cloudinaryPublicIds.forEach((pid) => {
        deleteImageFromStorage(pid).catch(() => {});
      });
    }
  }

  const itemRef = doc(db, 'businesses', businessId, 'portfolio', itemId);
  await deleteDoc(itemRef);
  invalidateReadCache(`portfolio:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

/**
 * Batch reorder portfolio items.
 */
export async function reorderPortfolioItems(
  businessId: string,
  items: { id: string; order: number }[]
): Promise<void> {
  const batch = writeBatch(db);
  items.forEach((item) => {
    const itemRef = doc(db, 'businesses', businessId, 'portfolio', item.id);
    batch.update(itemRef, { order: item.order, updatedAt: Date.now() });
  });
  await batch.commit();
  invalidateReadCache(`portfolio:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

/**
 * Fetch testimonials for a business.
 */
export async function getTestimonials(
  businessId: string,
  activeOnly = false
): Promise<Testimonial[]> {
  if (!businessId) return [];
  const all = await cachedFirestoreRead<Testimonial[]>({
    cacheKey: `testimonials:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_testimonials_${businessId}`,
    defaultValue: [],
    context: 'getTestimonials',
    fetcher: async () => {
      const testimonialsRef = collection(db, 'businesses', businessId, 'testimonials');
      const snap = await getDocs(query(testimonialsRef, limit(100)));
      const testimonials: Testimonial[] = [];
      snap.forEach((docSnap) => {
        testimonials.push({
          id: docSnap.id,
          businessId,
          ...docSnap.data(),
        } as Testimonial);
      });
      return testimonials.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    },
  });
  return activeOnly ? all.filter((t) => t.isActive !== false) : all;
}

/**
 * Create a new client testimonial.
 */
export async function createTestimonial(
  businessId: string,
  data: Omit<Testimonial, 'id' | 'businessId' | 'createdAt'>
): Promise<Testimonial> {
  const testimonialsRef = collection(db, 'businesses', businessId, 'testimonials');
  const now = Date.now();

  const cleanData = sanitizeForFirestore({
    ...data,
    createdAt: now,
    updatedAt: now,
  });

  const docRef = await addDoc(testimonialsRef, cleanData);
  invalidateReadCache(`testimonials:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);

  return {
    id: docRef.id,
    businessId,
    ...cleanData,
  } as Testimonial;
}

/**
 * Update a testimonial.
 */
export async function updateTestimonial(
  businessId: string,
  testimonialId: string,
  data: Partial<Testimonial>
): Promise<void> {
  const testimonialRef = doc(db, 'businesses', businessId, 'testimonials', testimonialId);
  const cleanData = sanitizeForFirestore({
    ...data,
    updatedAt: Date.now(),
  });

  await updateDoc(testimonialRef, cleanData);
  invalidateReadCache(`testimonials:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

/**
 * Delete a testimonial.
 */
export async function deleteTestimonial(
  businessId: string,
  testimonialId: string,
  photoUrl?: string
): Promise<void> {
  if (photoUrl) {
    deleteImageFromStorage(photoUrl).catch(() => {});
  }
  const testimonialRef = doc(db, 'businesses', businessId, 'testimonials', testimonialId);
  await deleteDoc(testimonialRef);
  invalidateReadCache(`testimonials:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

/**
 * Batch reorder testimonials.
 */
export async function reorderTestimonials(
  businessId: string,
  testimonials: { id: string; order: number }[]
): Promise<void> {
  const batch = writeBatch(db);
  testimonials.forEach((t) => {
    const tRef = doc(db, 'businesses', businessId, 'testimonials', t.id);
    batch.update(tRef, { order: t.order, updatedAt: Date.now() });
  });
  await batch.commit();
  invalidateReadCache(`testimonials:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

/**
 * Update portfolio showcase settings on BusinessProfile.
 */
export async function updatePortfolioSettings(
  businessId: string,
  settings: Partial<PortfolioSettings>
): Promise<void> {
  const bizRef = doc(db, 'businesses', businessId);
  const cleanSettings = sanitizeForFirestore(settings);
  const updatePayload: Record<string, any> = {
    portfolioSettings: cleanSettings,
    updatedAt: Date.now(),
  };
  if (cleanSettings.templateId) {
    updatePayload.template = cleanSettings.templateId;
  }
  await updateDoc(bizRef, updatePayload);
  const localList = getLocalBusinesses();
  const existing = localList.find((b) => b.id === businessId);
  if (existing) {
    const merged: BusinessProfile = {
      ...existing,
      portfolioSettings: cleanSettings as PortfolioSettings,
      ...(cleanSettings.templateId ? { template: cleanSettings.templateId } : {}),
      updatedAt: updatePayload.updatedAt,
    };
    saveLocalBusiness(merged);
    cacheSlugInMemory(merged);
    syncBusinessesToServerCache([merged]);
  }
  invalidateReadCache(`portfolio:${businessId}`);
  evictLocalCacheKeys(`storelly_portfolio_cache_${businessId}`, `storelly_store_cache_${businessId}`);
}

// ==========================================
// MODULE 4: EVENT & WEBINAR TICKETING SERVICES
// ==========================================

/**
 * Fetch all events for a business
 */
export async function getEvents(businessId: string): Promise<EventItem[]> {
  if (!businessId) return [];
  return cachedFirestoreRead<EventItem[]>({
    cacheKey: `events:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_events_${businessId}`,
    defaultValue: [],
    context: 'getEvents',
    fetcher: async () => {
      const eventsRef = collection(db, 'businesses', businessId, 'events');
      const q = query(eventsRef, orderBy('createdAt', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as EventItem[];
    },
  });
}

/**
 * Real-time subscription to events
 */
export function subscribeToEvents(
  businessId: string,
  callback: (events: EventItem[]) => void
): () => void {
  if (!businessId || isQuotaCooldownActive()) {
    callback([]);
    return () => {};
  }
  try {
    const eventsRef = collection(db, 'businesses', businessId, 'events');
    const q = query(eventsRef, orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as EventItem[];
        callback(items);
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          markQuotaExceeded('subscribeToEvents');
        } else {
          console.warn('Firestore events subscription notice:', err?.message || err);
        }
        callback([]);
      }
    );
  } catch (e) {
    console.warn('Could not initialize events subscription:', e);
    return () => {};
  }
}

/**
 * Create a new event
 */
export async function createEvent(
  businessId: string,
  data: Omit<EventItem, 'id' | 'businessId' | 'ticketsSold' | 'seatsRemaining' | 'createdAt' | 'updatedAt'>
): Promise<EventItem> {
  const eventsRef = collection(db, 'businesses', businessId, 'events');
  const newDocRef = doc(eventsRef);

  const capacity = Number(data.capacity) || 50;
  const newEvent: EventItem = {
    ...data,
    id: newDocRef.id,
    businessId,
    capacity,
    seatsRemaining: capacity,
    ticketsSold: 0,
    status: data.status || 'upcoming',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const cleanData = sanitizeForFirestore(newEvent);
  await setDoc(newDocRef, cleanData);
  invalidateReadCache(`events:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  return newEvent;
}

/**
 * Update an existing event
 */
export async function updateEvent(
  businessId: string,
  eventId: string,
  data: Partial<EventItem>
): Promise<void> {
  const eventRef = doc(db, 'businesses', businessId, 'events', eventId);
  const cleanData = sanitizeForFirestore({
    ...data,
    updatedAt: Date.now(),
  });
  await updateDoc(eventRef, cleanData);
  invalidateReadCache(`events:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
}

/**
 * Delete an event
 */
export async function deleteEvent(
  businessId: string,
  eventId: string,
  coverImage?: string
): Promise<void> {
  if (coverImage) {
    deleteImageFromStorage(coverImage).catch(() => {});
  }
  const eventRef = doc(db, 'businesses', businessId, 'events', eventId);
  await deleteDoc(eventRef);
  invalidateReadCache(`events:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
}

/**
 * Cancel an event and execute real Razorpay refunds for paid tickets
 */
export async function cancelEvent(
  businessId: string,
  eventId: string,
  cancellationReason?: string
): Promise<{
  event: EventItem;
  tickets: EventTicket[];
  refundedCount: number;
  failedRefundCount: number;
}> {
  const eventRef = doc(db, 'businesses', businessId, 'events', eventId);
  const eventSnap = await getDoc(eventRef);
  if (!eventSnap.exists()) {
    throw new Error('Event not found');
  }

  const eventData = { id: eventSnap.id, ...eventSnap.data() } as EventItem;

  // 1. Mark event as cancelled
  await updateDoc(eventRef, {
    status: 'cancelled',
    cancellationReason: cancellationReason || 'Cancelled by organizer',
    updatedAt: Date.now(),
  });

  // 2. Fetch all tickets for this event
  const ticketsRef = collection(db, 'businesses', businessId, 'tickets');
  const q = query(ticketsRef, where('eventId', '==', eventId));
  const ticketSnaps = await getDocs(q);

  const updatedTickets: EventTicket[] = [];
  let refundedCount = 0;
  let failedRefundCount = 0;

  for (const tDoc of ticketSnaps.docs) {
    const tData = { id: tDoc.id, ...tDoc.data() } as EventTicket;
    const ticketDocRef = doc(db, 'businesses', businessId, 'tickets', tData.id);

    // Skip already refunded tickets
    if (tData.paymentStatus === 'refunded') {
      updatedTickets.push(tData);
      continue;
    }

    // For free tickets or tickets without a payment ID / price 0
    if (tData.paymentStatus === 'free' || !tData.paymentId || (tData.price || 0) <= 0) {
      await updateDoc(ticketDocRef, {
        paymentStatus: 'refunded',
        refundedAt: Date.now(),
        updatedAt: Date.now(),
      });
      updatedTickets.push({ ...tData, paymentStatus: 'refunded', refundedAt: Date.now() });
      refundedCount++;
      continue;
    }

    // Paid ticket with paymentId: Call server refund endpoint that invokes Razorpay Node SDK
    try {
      const response = await fetch('/api/events/refund-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          ticketId: tData.id,
          paymentId: tData.paymentId,
          amount: tData.price,
          reason: cancellationReason || 'Event cancelled by organizer',
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Server confirms Razorpay refund call succeeded
        const refundId = data.refundId || `refund_${Date.now()}`;
        await updateDoc(ticketDocRef, {
          paymentStatus: 'refunded',
          refundId,
          refundedAt: Date.now(),
          updatedAt: Date.now(),
        });
        updatedTickets.push({
          ...tData,
          paymentStatus: 'refunded',
          refundId,
          refundedAt: Date.now(),
        });
        refundedCount++;
      } else {
        // Razorpay refund call failed: leave as refund_failed
        const errorMsg = data.error || 'Refund rejected by payment provider';
        console.error(`Razorpay refund failed for ticket ${tData.ticketId}:`, errorMsg);
        await updateDoc(ticketDocRef, {
          paymentStatus: 'refund_failed',
          refundError: errorMsg,
          refundAttemptedAt: Date.now(),
          updatedAt: Date.now(),
        });
        updatedTickets.push({
          ...tData,
          paymentStatus: 'refund_failed',
          refundError: errorMsg,
          refundAttemptedAt: Date.now(),
        });
        failedRefundCount++;
      }
    } catch (refundErr: any) {
      console.error(`Network error refunding ticket ${tData.ticketId}:`, refundErr);
      const errorMsg = refundErr.message || 'Network error triggering refund';
      await updateDoc(ticketDocRef, {
        paymentStatus: 'refund_failed',
        refundError: errorMsg,
        refundAttemptedAt: Date.now(),
        updatedAt: Date.now(),
      });
      updatedTickets.push({
        ...tData,
        paymentStatus: 'refund_failed',
        refundError: errorMsg,
        refundAttemptedAt: Date.now(),
      });
      failedRefundCount++;
    }
  }

  invalidateReadCache(`events:${businessId}`);
  invalidateReadCache(`tickets:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);

  return {
    event: { ...eventData, status: 'cancelled', cancellationReason },
    tickets: updatedTickets,
    refundedCount,
    failedRefundCount,
  };
}

/**
 * Manually retry or initiate refund for a single ticket
 */
export async function refundSingleTicket(
  businessId: string,
  ticketId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const ticketDocRef = doc(db, 'businesses', businessId, 'tickets', ticketId);
    const snap = await getDoc(ticketDocRef);
    if (!snap.exists()) {
      return { success: false, error: 'Ticket not found' };
    }

    const tData = snap.data() as EventTicket;
    if (tData.paymentStatus === 'refunded') {
      return { success: true };
    }

    if (tData.paymentStatus === 'free' || !tData.paymentId || (tData.price || 0) <= 0) {
      await updateDoc(ticketDocRef, {
        paymentStatus: 'refunded',
        refundedAt: Date.now(),
        updatedAt: Date.now(),
      });
      return { success: true };
    }

    const response = await fetch('/api/events/refund-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId,
        ticketId: tData.id,
        paymentId: tData.paymentId,
        amount: tData.price,
        reason: reason || 'Manual refund requested by organizer',
      }),
    });

    const data = await response.json();
    if (response.ok && data.success) {
      const refundId = data.refundId || `refund_${Date.now()}`;
      await updateDoc(ticketDocRef, {
        paymentStatus: 'refunded',
        refundId,
        refundedAt: Date.now(),
        updatedAt: Date.now(),
      });
      invalidateReadCache(`tickets:${businessId}`);
      return { success: true };
    } else {
      const errorMsg = data.error || 'Refund rejected by payment provider';
      await updateDoc(ticketDocRef, {
        paymentStatus: 'refund_failed',
        refundError: errorMsg,
        refundAttemptedAt: Date.now(),
        updatedAt: Date.now(),
      });
      return { success: false, error: errorMsg };
    }
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to process refund' };
  }
}

/**
 * Fetch all tickets for an event or entire business
 */
export async function getEventTickets(
  businessId: string,
  eventId?: string
): Promise<EventTicket[]> {
  if (!businessId || !auth?.currentUser) return [];

  const allTickets = await cachedFirestoreRead<EventTicket[]>({
    cacheKey: `tickets:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_tickets_${businessId}`,
    defaultValue: [],
    context: 'getEventTickets',
    fetcher: async () => {
      const ticketsRef = collection(db, 'businesses', businessId, 'tickets');
      const snapshot = await getDocs(query(ticketsRef, limit(250)));
      return snapshot.docs
        .map((d) => ({
          id: d.id,
          ...d.data(),
        })) as EventTicket[];
    },
  });

  const sorted = [...allTickets].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (eventId && eventId !== 'all') {
    return sorted.filter((t) => t.eventId === eventId);
  }
  return sorted;
}

/**
 * Real-time subscription to tickets of an event or all business events
 */
export function subscribeToEventTickets(
  businessId: string,
  eventIdOrCallback: string | ((tickets: EventTicket[]) => void) | undefined,
  maybeCallback?: (tickets: EventTicket[]) => void
): () => void {
  const eventId = typeof eventIdOrCallback === 'string' ? eventIdOrCallback : undefined;
  const callback = typeof eventIdOrCallback === 'function' ? eventIdOrCallback : maybeCallback;

  if (!businessId || !callback || !auth?.currentUser || isQuotaCooldownActive()) {
    if (callback) callback([]);
    return () => {};
  }
  try {
    const ticketsRef = collection(db, 'businesses', businessId, 'tickets');
    const q = eventId && eventId !== 'all'
      ? query(ticketsRef, where('eventId', '==', eventId), limit(250))
      : query(ticketsRef, limit(250));

    return onSnapshot(
      q,
      (snapshot) => {
        const items = (snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as EventTicket[]).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        callback(items);
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          markQuotaExceeded('subscribeToEventTickets');
        } else {
          console.warn('Firestore tickets subscription notice:', err?.message || err);
        }
        callback([]);
      }
    );
  } catch (e) {
    console.warn('Could not initialize tickets subscription:', e);
    return () => {};
  }
}

export async function getBookedSlotsForDate(
  businessId: string,
  itemId: string,
  date: string
): Promise<string[]> {
  try {
    const slotsRef = collection(db, 'businesses', businessId, 'slot_reservations');
    const q = query(
      slotsRef,
      where('itemId', '==', itemId),
      where('bookingDate', '==', date)
    );
    const snapshot = await getDocs(q);
    const now = Date.now();
    const slots: string[] = [];
    snapshot.forEach(d => {
      const data = d.data();
      if (data.status && data.status !== 'cancelled') {
        if (data.status === 'pending' && data.expiresAt && data.expiresAt < now) {
          return;
        }
        if (data.bookingTimeSlot) {
          slots.push(data.bookingTimeSlot);
        }
      }
    });

    try {
      const bookingsRef = collection(db, 'businesses', businessId, 'bookings');
      const bq = query(
        bookingsRef,
        where('itemId', '==', itemId),
        where('bookingDate', '==', date)
      );
      const bSnap = await getDocs(bq);
      bSnap.forEach(d => {
        const data = d.data() as Booking;
        if (data.status && data.status !== 'cancelled' && data.bookingTimeSlot) {
          if (!slots.includes(data.bookingTimeSlot)) {
            slots.push(data.bookingTimeSlot);
          }
        }
      });
    } catch {}

    return slots;
  } catch (err) {
    console.error('Error fetching booked slots:', err);
    return [];
  }
}

/**
 * CRITICAL SEAT MANAGEMENT TRANSACTION:
 * Purchases / claims an event ticket atomically.
 * Ensures seatsRemaining > 0 and ticketsSold < capacity before decrementing.
 */
export async function purchaseEventTicketTransaction(
  businessId: string,
  eventId: string,
  buyerDetails: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    eventDate?: string;
    eventTime?: string;
    slotId?: string;
    timezone?: string;
    paymentStatus?: 'paid' | 'free';
    paymentId?: string;
    razorpayOrderId?: string;
    seatNumber?: string;
    seatSection?: string;
    notes?: string;
    holdId?: string;
  }
): Promise<{ ticket: EventTicket; updatedEvent: EventItem }> {
  const eventRef = doc(db, 'businesses', businessId, 'events', eventId);
  const ticketRef = doc(collection(db, 'businesses', businessId, 'tickets'));
  const ticketCode = `TKT-${ticketRef.id.slice(-8).toUpperCase()}`;

  const result = await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) {
      throw new Error('Event not found or has been deleted');
    }

    const event = eventSnap.data() as EventItem;

    if (event.status === 'cancelled') {
      throw new Error('This event has been cancelled by the organizer');
    }

    const capacity = Number(event.capacity) || 1;
    const currentSold = Number(event.ticketsSold) || 0;
    let seatsRemaining = event.seatsRemaining !== undefined ? Number(event.seatsRemaining) : capacity - currentSold;

    const selectedDate = buyerDetails.eventDate || event.eventDate;
    const selectedTime = buyerDetails.eventTime || event.eventTime;
    const selectedSlotId = buyerDetails.slotId;

    // Check & update slot-level capacity if event has multi-date / multi-slot schedule configured
    let updatedScheduleDates = event.scheduleDates ? [...event.scheduleDates] : undefined;
    if (updatedScheduleDates && selectedDate) {
      const dateIdx = updatedScheduleDates.findIndex((d) => d.date === selectedDate);
      if (dateIdx !== -1 && updatedScheduleDates[dateIdx].slots) {
        const slots = [...updatedScheduleDates[dateIdx].slots];
        const slotIdx = slots.findIndex((s) => s.id === selectedSlotId || s.startTime === selectedTime || `${s.startTime} - ${s.endTime}` === selectedTime);
        if (slotIdx !== -1) {
          const slot = { ...slots[slotIdx] };
          const slotCap = Number(slot.capacity) || capacity || 1;
          const slotSold = Number(slot.ticketsSold) || 0;
          const slotRemaining = slot.seatsRemaining !== undefined ? Number(slot.seatsRemaining) : slotCap - slotSold;
          if (slotRemaining <= 0 || slotSold >= slotCap) {
            throw new Error('Sorry, this time slot just became full. Please select another available slot.');
          }
          slot.ticketsSold = slotSold + 1;
          slot.seatsRemaining = Math.max(0, slotRemaining - 1);
          slots[slotIdx] = slot;
          updatedScheduleDates[dateIdx] = { ...updatedScheduleDates[dateIdx], slots };
        }
      }
    }

    // Check if we have an active hold
    if (buyerDetails.holdId) {
      const holdRef = doc(db, 'businesses', businessId, 'events', eventId, 'seat_holds', buyerDetails.holdId);
      const holdSnap = await transaction.get(holdRef);
      if (holdSnap.exists() && holdSnap.data().status === 'active') {
        // Seat already decremented in reserveEventSeat, just finalize the hold
        transaction.update(holdRef, {
          status: 'completed',
          completedAt: Date.now()
        });
      } else {
        // Hold expired/released, decrement now if available
        if (seatsRemaining <= 0 || currentSold >= capacity || event.status === 'sold_out') {
          throw new Error('Sold Out - No seats remaining for this event (hold expired)');
        }
        seatsRemaining -= 1;
      }
    } else {
      // Normal flow without hold
      if (seatsRemaining <= 0 || currentSold >= capacity || event.status === 'sold_out') {
        throw new Error('Sold Out - No seats remaining for this event');
      }
      seatsRemaining -= 1;
    }

    const nextSold = currentSold + 1;
    const nextStatus: EventStatus = seatsRemaining <= 0 ? 'sold_out' : (event.status !== 'sold_out' ? event.status || 'upcoming' : 'upcoming');

    // Seat allocation if event has seating chart enabled
    let assignedSeatNumber = buyerDetails.seatNumber;
    let assignedSeatSection = buyerDetails.seatSection;
    let updatedSeatingChart = event.seatingChart;

    if (event.seatingChart?.enabled && event.seatingChart.seats?.length) {
      const allSeats = [...event.seatingChart.seats];

      // If specific seat requested
      if (assignedSeatNumber) {
        const targetSeatIndex = allSeats.findIndex(
          (s) => (s.label === assignedSeatNumber || s.id === assignedSeatNumber) && s.status === 'available'
        );
        if (targetSeatIndex !== -1) {
          allSeats[targetSeatIndex] = {
            ...allSeats[targetSeatIndex],
            status: 'booked',
            bookedByTicketId: ticketCode,
            bookedByCustomerName: buyerDetails.customerName.trim(),
          };
          assignedSeatSection = allSeats[targetSeatIndex].section;
        }
      } else {
        // Auto-assign next available seat
        const firstAvailIndex = allSeats.findIndex((s) => s.status === 'available');
        if (firstAvailIndex !== -1) {
          assignedSeatNumber = allSeats[firstAvailIndex].label;
          assignedSeatSection = allSeats[firstAvailIndex].section;
          allSeats[firstAvailIndex] = {
            ...allSeats[firstAvailIndex],
            status: 'booked',
            bookedByTicketId: ticketCode,
            bookedByCustomerName: buyerDetails.customerName.trim(),
          };
        }
      }

      updatedSeatingChart = {
        ...event.seatingChart,
        seats: allSeats,
        totalSeats: allSeats.filter((s) => s.status !== 'blocked').length,
      };
    }

    // 1. Update event atomically
    const eventUpdatePayload: any = {
      ticketsSold: nextSold,
      seatsRemaining: seatsRemaining,
      status: nextStatus,
      updatedAt: Date.now(),
    };

    if (updatedScheduleDates) {
      eventUpdatePayload.scheduleDates = updatedScheduleDates;
    }

    if (updatedSeatingChart) {
      eventUpdatePayload.seatingChart = updatedSeatingChart;
    }

    transaction.update(eventRef, eventUpdatePayload);

    // 2. Create the ticket document
    const newTicket: EventTicket = {
      id: ticketRef.id,
      ticketId: ticketCode,
      eventId,
      eventTitle: event.title,
      businessId,
      customerName: buyerDetails.customerName.trim(),
      customerPhone: buyerDetails.customerPhone.trim(),
      customerEmail: buyerDetails.customerEmail?.trim(),
      format: event.format,
      eventDate: selectedDate,
      eventTime: selectedTime,
      slotId: selectedSlotId,
      timezone: buyerDetails.timezone || event.timezone || 'Asia/Kolkata',
      price: event.price || 0,
      paymentStatus: buyerDetails.paymentStatus || (event.price === 0 ? 'free' : 'paid'),
      paymentId: buyerDetails.paymentId,
      razorpayOrderId: buyerDetails.razorpayOrderId,
      seatNumber: assignedSeatNumber,
      seatSection: assignedSeatSection,
      checkedIn: false,
      meetingUrl: event.meetingUrl,
      venueAddress: event.venueAddress,
      venueCity: event.venueCity,
      notes: buyerDetails.notes,
      createdAt: Date.now(),
    };

    const cleanTicket = sanitizeForFirestore(newTicket);
    transaction.set(ticketRef, cleanTicket);

    const updatedEvent: EventItem = {
      ...event,
      ticketsSold: nextSold,
      seatsRemaining: seatsRemaining,
      status: nextStatus,
      scheduleDates: updatedScheduleDates,
      seatingChart: updatedSeatingChart,
    };

    return { ticket: newTicket, updatedEvent };
  });

  // Create notification (non-blocking)
  try {
    await createNotification(businessId, {
      type: 'event',
      title: 'New Ticket Purchased',
      message: `${buyerDetails.customerName} bought a ticket for ${result.ticket.eventTitle}.`,
      link: '/dashboard/events',
      entityType: 'event',
      entityId: result.ticket.eventId,
      idempotencyKey: `ticket_${result.ticket.id}`,
      metadata: { ticketId: result.ticket.id, eventId: result.ticket.eventId }
    });
  } catch (notifErr) {
    console.warn('Non-blocking notification warning:', notifErr);
  }

  // Upsert customer for CRM (non-blocking)
  try {
    if (buyerDetails.customerPhone) {
      await upsertCustomerFromEventTicket(businessId, result.ticket);
    }
  } catch (custErr) {
    console.warn('Customer upsert non-blocking notice:', custErr);
  }

  return result;
}

/**
 * Toggle check-in status for an attendee ticket
 */
export async function checkInTicket(
  businessId: string,
  ticketId: string,
  checkedIn: boolean
): Promise<void> {
  const ticketRef = doc(db, 'businesses', businessId, 'tickets', ticketId);
  await updateDoc(ticketRef, {
    checkedIn,
    checkedInAt: checkedIn ? Date.now() : null,
    updatedAt: Date.now(),
  });
  invalidateReadCache(`tickets:${businessId}`);
}

// ==========================================
// MODULE 5: CUSTOM ORDER & QUOTE REQUEST SERVICES
// ==========================================

/**
 * Fetch all quote requests for a business
 */
export async function getCustomQuoteRequests(
  businessId: string,
  includeArchived: boolean = false
): Promise<CustomQuoteRequest[]> {
  if (!businessId || !auth?.currentUser) return [];

  const all = await cachedFirestoreRead<CustomQuoteRequest[]>({
    cacheKey: `quote_requests:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_quote_reqs_${businessId}`,
    defaultValue: [],
    context: 'getCustomQuoteRequests',
    fetcher: async () => {
      const quotesRef = collection(db, 'businesses', businessId, 'quote_requests');
      const snapshot = await getDocs(query(quotesRef, limit(250)));
      return (snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as CustomQuoteRequest[]).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });

  if (includeArchived) return all;
  return all.filter((r) => !r.isArchived);
}

/**
 * Real-time subscription to quote requests
 */
export function subscribeToCustomQuoteRequests(
  businessId: string,
  callback: (requests: CustomQuoteRequest[]) => void,
  includeArchived: boolean = false
): () => void {
  if (!businessId || !auth?.currentUser) {
    callback([]);
    return () => {};
  }
  try {
    const quotesRef = collection(db, 'businesses', businessId, 'quote_requests');
    const q = query(quotesRef, orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const all = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as CustomQuoteRequest[];
        callback(includeArchived ? all : all.filter((r) => !r.isArchived));
      },
      (err) => {
        console.warn('Firestore quote_requests subscription notice:', err?.message || err);
        callback([]);
      }
    );
  } catch (e) {
    console.warn('Could not initialize quote_requests subscription:', e);
    return () => {};
  }
}

/**
 * Submit a new custom quote request (Customer side)
 */
export async function createCustomQuoteRequest(
  businessId: string,
  data: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    description: string;
    budgetRange?: string;
    referenceImages?: string[];
  }
): Promise<CustomQuoteRequest> {
  const quotesRef = collection(db, 'businesses', businessId, 'quote_requests');
  const newDocRef = doc(quotesRef);
  const requestNumber = `REQ-${newDocRef.id.slice(-6).toUpperCase()}`;

  const newRequest: CustomQuoteRequest = {
    id: newDocRef.id,
    businessId,
    requestNumber,
    customerName: data.customerName.trim(),
    customerPhone: data.customerPhone.trim(),
    customerEmail: data.customerEmail?.trim(),
    description: data.description.trim(),
    budgetRange: data.budgetRange,
    referenceImages: data.referenceImages || [],
    status: 'new',
    isArchived: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const cleanData = sanitizeForFirestore(newRequest);
  await setDoc(newDocRef, cleanData);

  // Upsert customer CRM record
  await upsertCustomerFromQuoteRequest(businessId, newRequest);

  // Create notification
  await createNotification(businessId, {
    type: 'quote',
    title: 'New Quote Request',
    message: `Custom quote requested by ${data.customerName}.`,
    link: '/dashboard/quotes',
    entityType: 'quote',
    entityId: newDocRef.id,
    idempotencyKey: `quote_${newDocRef.id}`,
    metadata: { requestId: newDocRef.id, requestNumber: requestNumber }
  });

  invalidateReadCache(`quote_requests:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_quote_reqs_${businessId}`);
  return newRequest;
}

/**
 * Creator sends a custom price quote & generates one-time payment link
 */
export async function submitQuoteOffer(
  businessId: string,
  requestId: string,
  quoteDetails: {
    quotedPrice: number;
    quoteNotes?: string;
    estimatedDeliveryDays?: number;
  }
): Promise<{ request: CustomQuoteRequest; paymentUrl: string; paymentLinkId: string }> {
  const quoteRef = doc(db, 'businesses', businessId, 'quote_requests', requestId);
  const quoteSnap = await getDoc(quoteRef);
  if (!quoteSnap.exists()) {
    throw new Error('Quote request not found');
  }

  const paymentLinkId = `paylink_qr_${requestId}_${Date.now()}`;
  const paymentUrl = getQuotePayUrl(businessId, requestId);

  const updatePayload = {
    quotedPrice: quoteDetails.quotedPrice,
    quoteNotes: quoteDetails.quoteNotes || '',
    estimatedDeliveryDays: quoteDetails.estimatedDeliveryDays || 3,
    quotedAt: Date.now(),
    paymentLinkId,
    paymentLinkUrl: paymentUrl,
    paymentStatus: 'pending' as const,
    status: 'quoted' as QuoteRequestStatus,
    updatedAt: Date.now(),
  };

  await updateDoc(quoteRef, updatePayload);
  invalidateReadCache(`quote_requests:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_quote_reqs_${businessId}`);

  const updatedReq: CustomQuoteRequest = {
    ...(quoteSnap.data() as CustomQuoteRequest),
    ...updatePayload,
    id: requestId,
  };

  return { request: updatedReq, paymentUrl, paymentLinkId };
}

/**
 * Mark payment completed on custom quote request
 */
export async function acceptQuotePayment(
  businessId: string,
  requestId: string,
  paymentDetails: {
    paymentId?: string;
    razorpayOrderId?: string;
    amountPaid?: number;
  }
): Promise<CustomQuoteRequest> {
  const quoteRef = doc(db, 'businesses', businessId, 'quote_requests', requestId);
  const quoteSnap = await getDoc(quoteRef);
  if (!quoteSnap.exists()) {
    throw new Error('Quote request not found');
  }

  const current = quoteSnap.data() as CustomQuoteRequest;
  const updatePayload = {
    status: 'accepted' as QuoteRequestStatus,
    paymentStatus: 'paid' as const,
    paymentId: paymentDetails.paymentId || `pay_${Date.now()}`,
    paidAt: Date.now(),
    updatedAt: Date.now(),
  };

  await updateDoc(quoteRef, updatePayload);
  invalidateReadCache(`quote_requests:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_quote_reqs_${businessId}`);
  return { ...current, ...updatePayload };
}

/**
 * Update custom quote request status / fields
 */
export async function updateCustomQuoteRequest(
  businessId: string,
  requestId: string,
  data: Partial<CustomQuoteRequest>
): Promise<void> {
  const quoteRef = doc(db, 'businesses', businessId, 'quote_requests', requestId);
  const cleanData = sanitizeForFirestore({
    ...data,
    updatedAt: Date.now(),
  });
  await updateDoc(quoteRef, cleanData);
  invalidateReadCache(`quote_requests:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_quote_reqs_${businessId}`);
}

/**
 * Toggle archive on custom quote request
 */
export async function archiveCustomQuoteRequest(
  businessId: string,
  requestId: string,
  isArchived: boolean = true
): Promise<void> {
  const quoteRef = doc(db, 'businesses', businessId, 'quote_requests', requestId);
  await updateDoc(quoteRef, {
    isArchived,
    updatedAt: Date.now(),
  });
  invalidateReadCache(`quote_requests:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_quote_reqs_${businessId}`);
}

/**
 * Delete custom quote request
 */
export async function deleteCustomQuoteRequest(
  businessId: string,
  requestId: string
): Promise<void> {
  const quoteRef = doc(db, 'businesses', businessId, 'quote_requests', requestId);
  await deleteDoc(quoteRef);
  invalidateReadCache(`quote_requests:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_quote_reqs_${businessId}`);
}

/**
 * Fetch a single quote request by ID
 */
export async function getCustomQuoteRequest(
  businessId: string,
  requestId: string
): Promise<CustomQuoteRequest | null> {
  try {
    const quoteRef = doc(db, 'businesses', businessId, 'quote_requests', requestId);
    const snap = await getDoc(quoteRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as CustomQuoteRequest;
  } catch (err) {
    console.error('Error fetching custom quote request:', err);
    return null;
  }
}

/**
 * Check and automatically expire custom quotes that are unpaid after 48 hours
 */
export async function checkAndExpireOldQuotes(
  businessId: string,
  expiryHours: number = 48
): Promise<CustomQuoteRequest[]> {
  if (!businessId || !auth?.currentUser || isQuotaCooldownActive()) return [];
  try {
    const quoteColl = collection(db, 'businesses', businessId, 'quote_requests');
    const q = query(quoteColl, where('status', '==', 'quoted'), limit(100));
    const snap = await getDocs(q);
    const now = Date.now();
    const expiryMs = expiryHours * 60 * 60 * 1000;
    const expiredList: CustomQuoteRequest[] = [];

    for (const d of snap.docs) {
      const data = d.data() as CustomQuoteRequest;
      if (data.paymentStatus === 'paid') continue;

      const quotedTime = data.quotedAt || data.updatedAt || data.createdAt;
      if (quotedTime && now - quotedTime >= expiryMs) {
        const docRef = doc(db, 'businesses', businessId, 'quote_requests', d.id);
        const reason = `Quote Expired: Customer did not complete payment within ${expiryHours} hours.`;
        await updateDoc(docRef, {
          status: 'rejected' as QuoteRequestStatus,
          rejectionReason: reason,
          updatedAt: now,
        });

        expiredList.push({
          ...data,
          id: d.id,
          status: 'rejected',
          rejectionReason: reason,
          updatedAt: now,
        });
      }
    }

    return expiredList;
  } catch (err) {
    if (isFirestoreQuotaError(err)) markQuotaExceeded('checkAndExpireOldQuotes');
    else console.warn('Quote expiry check notice:', (err as any)?.message || err);
    return [];
  }
}

/**
 * Submit a new custom quote request (Customer side alias)
 */
export const submitCustomQuoteRequest = createCustomQuoteRequest;





/**
 * Securely uploads a file (PDF, Image, etc.) using Cloudinary with client-side fallback,
 * returning the public CDN URL.
 */
export const uploadFileToStorage = async (
  file: File,
  _pathFolder: string = 'uploads',
  onProgress?: (progress: number) => void
): Promise<string> => {
  return await uploadToCloudinary(file, onProgress);
};



// ============================================================================
// EVENT SEAT HOLD MECHANISM
// ============================================================================

/**
 * Reserve a seat before opening checkout to prevent race conditions.
 */
export async function reserveEventSeat(businessId: string, eventId: string, holdId: string, holdDurationMs = 10 * 60 * 1000): Promise<boolean> {
  const eventRef = doc(db, 'businesses', businessId, 'events', eventId);
  const holdRef = doc(db, 'businesses', businessId, 'events', eventId, 'seat_holds', holdId);
  
  return await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) throw new Error('Event not found');
    
    const event = eventSnap.data() as EventItem;
    if (event.status === 'cancelled') throw new Error('Event is cancelled');
    
    const capacity = Number(event.capacity) || 1;
    const currentSold = Number(event.ticketsSold) || 0;
    const seatsRemaining = event.seatsRemaining !== undefined ? Number(event.seatsRemaining) : capacity - currentSold;
    
    if (seatsRemaining <= 0 || event.status === 'sold_out') {
      throw new Error('Sold Out - No seats remaining');
    }
    
    const nextRemaining = seatsRemaining - 1;
    const nextStatus = nextRemaining <= 0 ? 'sold_out' : (event.status || 'upcoming');
    
    transaction.update(eventRef, {
      seatsRemaining: nextRemaining,
      status: nextStatus,
      updatedAt: Date.now()
    });
    
    transaction.set(holdRef, {
      id: holdId,
      heldUntil: Date.now() + holdDurationMs,
      status: 'active',
      createdAt: Date.now()
    });
    
    return true;
  });
}

/**
 * Release a seat if checkout is dismissed or payment fails.
 */
export async function releaseEventSeat(businessId: string, eventId: string, holdId: string): Promise<void> {
  const eventRef = doc(db, 'businesses', businessId, 'events', eventId);
  const holdRef = doc(db, 'businesses', businessId, 'events', eventId, 'seat_holds', holdId);
  
  return await runTransaction(db, async (transaction) => {
    const holdSnap = await transaction.get(holdRef);
    if (!holdSnap.exists()) return; // Nothing to release
    
    const hold = holdSnap.data();
    if (hold.status !== 'active') return; // Already completed or released
    
    const eventSnap = await transaction.get(eventRef);
    if (eventSnap.exists()) {
      const event = eventSnap.data() as EventItem;
      const capacity = Number(event.capacity) || 1;
      let seatsRemaining = event.seatsRemaining !== undefined ? Number(event.seatsRemaining) : capacity - (Number(event.ticketsSold) || 0);
      
      const nextRemaining = seatsRemaining + 1;
      const nextStatus = nextRemaining > 0 && event.status === 'sold_out' ? 'upcoming' : event.status;
      
      transaction.update(eventRef, {
        seatsRemaining: nextRemaining,
        status: nextStatus,
        updatedAt: Date.now()
      });
    }
    
    transaction.update(holdRef, {
      status: 'released',
      releasedAt: Date.now()
    });
  });
}

/**
 * Cleanup stale holds that were never confirmed or released.
 * Safe to call periodically from the client side (e.g. when loading the event page).
 */
export async function cleanupStaleEventHolds(businessId: string, eventId: string): Promise<void> {
  const holdsRef = collection(db, 'businesses', businessId, 'events', eventId, 'seat_holds');
  const q = query(holdsRef, where('status', '==', 'active'), where('heldUntil', '<', Date.now()));
  
  try {
    const snap = await getDocs(q);
    if (snap.empty) return;
    
    // Process each stale hold
    for (const holdDoc of snap.docs) {
      try {
        await releaseEventSeat(businessId, eventId, holdDoc.id);
      } catch (err) {
        console.warn('Failed to clean up hold:', holdDoc.id, err);
      }
    }
  } catch (err) {
    console.warn('Error fetching stale holds:', err);
  }
}

/**
 * Secure utility to delete a creator asset recursively,
 * removing documents and associated cloud storage files.
 */
export async function deleteCreatorAsset(businessId: string, assetId: string, assetType: 'biolink' | 'portfolio' | 'product' | 'event' | 'quote' | 'affiliate'): Promise<void> {
  try {
    switch (assetType) {
      case 'biolink':
        await deleteDoc(doc(db, 'biolinks', assetId));
        break;
      case 'portfolio': {
        const pRef = doc(db, 'businesses', businessId, 'portfolio', assetId);
        const pSnap = await getDoc(pRef);
        if (pSnap.exists()) {
          const itemData = pSnap.data() as PortfolioItem;
          if (itemData.coverImage) await deleteImageFromStorage(itemData.coverImage);
          if (itemData.mediaUrls) {
            for (const url of itemData.mediaUrls) {
              const isVideo = itemData.mediaType === 'video_file' || url.includes('/video/');
              await deleteImageFromStorage(url, isVideo ? 'video' : 'image');
            }
          }
          if (itemData.cloudinaryPublicIds) {
            for (const pid of itemData.cloudinaryPublicIds) await deleteImageFromStorage(pid);
          }
          await deleteDoc(pRef);
        }
        break;
      }
      case 'product': {
        const prodRef = doc(db, 'businesses', businessId, 'catalog', assetId);
        const prodSnap = await getDoc(prodRef);
        if (prodSnap.exists()) {
          const prodData = prodSnap.data() as CatalogItem;
          if (prodData.images) {
            for (const img of prodData.images) await deleteImageFromStorage(img);
          }
          if (prodData.digitalFileUrl) await deleteImageFromStorage(prodData.digitalFileUrl, 'raw');
          await deleteDoc(prodRef);
        }
        break;
      }
      case 'event': {
        const evRef = doc(db, 'businesses', businessId, 'events', assetId);
        const evSnap = await getDoc(evRef);
        if (evSnap.exists()) {
          const evData = evSnap.data() as EventItem;
          if (evData.coverImage) await deleteImageFromStorage(evData.coverImage);
          await deleteDoc(evRef);
        }
        break;
      }
      case 'quote': {
        await deleteDoc(doc(db, 'businesses', businessId, 'quote_requests', assetId));
        break;
      }
      case 'affiliate': {
        const affRef = doc(db, 'businesses', businessId, 'affiliate_products', assetId);
        const affSnap = await getDoc(affRef);
        if (affSnap.exists()) {
          const affData = affSnap.data() as AffiliateProductItem;
          if (affData.imageUrl) await deleteImageFromStorage(affData.imageUrl);
          await deleteDoc(affRef);
        }
        break;
      }
    }
  } catch (err) {
    console.error(`Failed to delete ${assetType} ${assetId}:`, err);
    throw err;
  }
}

// ==========================================
// MODULE 8: AFFILIATE & RECOMMENDED PRODUCTS
// ==========================================

/**
 * Fetch all affiliate recommendations for a business
 */
export async function getAffiliateProducts(businessId: string): Promise<AffiliateProductItem[]> {
  if (!businessId) return [];
  return cachedFirestoreRead<AffiliateProductItem[]>({
    cacheKey: `affiliate:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_affiliate_${businessId}`,
    defaultValue: [],
    context: 'getAffiliateProducts',
    fetcher: async () => {
      const q = query(
        collection(db, 'businesses', businessId, 'affiliate_products'),
        orderBy('createdAt', 'desc'),
        limit(150)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AffiliateProductItem));
    },
  });
}

/**
 * Real-time subscription to affiliate recommendations
 */
export function subscribeToAffiliateProducts(
  businessId: string,
  callback: (items: AffiliateProductItem[]) => void
): () => void {
  if (!businessId || isQuotaCooldownActive()) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, 'businesses', businessId, 'affiliate_products'),
    orderBy('createdAt', 'desc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as AffiliateProductItem));
      callback(items);
    },
    (err) => {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded('subscribeToAffiliateProducts');
      } else {
        console.warn('Affiliate products subscription notice:', err);
      }
      callback([]);
    }
  );
}

/**
 * Create a new affiliate / recommended product item
 */
export async function createAffiliateProduct(
  businessId: string,
  itemData: Omit<AffiliateProductItem, 'id' | 'businessId' | 'createdAt'>
): Promise<AffiliateProductItem> {
  const colRef = collection(db, 'businesses', businessId, 'affiliate_products');
  const docRef = doc(colRef);
  const now = Date.now();

  const newItem: AffiliateProductItem = {
    id: docRef.id,
    businessId,
    title: itemData.title.trim(),
    category: itemData.category?.trim() || 'General',
    description: itemData.description?.trim(),
    imageUrl: itemData.imageUrl,
    affiliateUrl: itemData.affiliateUrl.trim(),
    platform: itemData.platform?.trim(),
    priceDisplay: itemData.priceDisplay?.trim(),
    badgeText: itemData.badgeText?.trim(),
    discountCode: itemData.discountCode?.trim(),
    clicks: 0,
    featured: itemData.featured || false,
    order: itemData.order || 0,
    status: itemData.status || 'active',
    createdAt: now,
    updatedAt: now,
  };

  const clean = sanitizeForFirestore(newItem);
  await setDoc(docRef, clean);
  invalidateReadCache(`affiliate:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
  return newItem;
}

/**
 * Update an existing affiliate / recommended product item
 */
export async function updateAffiliateProduct(
  businessId: string,
  itemId: string,
  updates: Partial<AffiliateProductItem>
): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'affiliate_products', itemId);
  const clean = sanitizeForFirestore({
    ...updates,
    updatedAt: Date.now(),
  });
  await updateDoc(docRef, clean);
  invalidateReadCache(`affiliate:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
}

/**
 * Delete an affiliate recommendation
 */
export async function deleteAffiliateProduct(businessId: string, itemId: string): Promise<void> {
  await deleteCreatorAsset(businessId, itemId, 'affiliate');
  invalidateReadCache(`affiliate:${businessId}`);
  evictLocalCacheKeys(`storelly_store_cache_${businessId}`);
}

/**
 * Atomically record click event for an affiliate recommendation link
 */
export async function recordAffiliateProductClick(businessId: string, itemId: string): Promise<void> {
  try {
    const docRef = doc(db, 'businesses', businessId, 'affiliate_products', itemId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (snap.exists()) {
        const curClicks = Number(snap.data().clicks) || 0;
        tx.update(docRef, { clicks: curClicks + 1, updatedAt: Date.now() });
      }
    });
  } catch (err) {
    console.warn('Non-blocking affiliate click tracking notice:', err);
  }
}

// ==========================================
// MODULE 9: EXPENSES TRACKER & P&L
// ==========================================

export async function getExpenses(businessId: string): Promise<Expense[]> {
  if (!businessId || !auth?.currentUser) return [];

  return cachedFirestoreRead<Expense[]>({
    cacheKey: `expenses:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_expenses_${businessId}`,
    defaultValue: [],
    context: 'getExpenses',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'expenses');
      const snap = await getDocs(query(colRef, limit(300)));
      const list = snap.docs.map((d) => ({
        id: d.id,
        businessId,
        ...d.data(),
      } as Expense));
      return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });
}

export async function createExpense(
  businessId: string,
  data: Omit<Expense, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
): Promise<Expense> {
  const colRef = collection(db, 'businesses', businessId, 'expenses');
  const now = Date.now();
  const docRef = await addDoc(colRef, {
    ...data,
    createdAt: now,
    updatedAt: now,
  });
  invalidateReadCache(`expenses:${businessId}`);
  return {
    id: docRef.id,
    businessId,
    ...data,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateExpense(
  businessId: string,
  expenseId: string,
  data: Partial<Expense>
): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'expenses', expenseId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: Date.now(),
  });
  invalidateReadCache(`expenses:${businessId}`);
}

export async function deleteExpense(businessId: string, expenseId: string): Promise<void> {
  const docRef = doc(db, 'businesses', businessId, 'expenses', expenseId);
  await deleteDoc(docRef);
  invalidateReadCache(`expenses:${businessId}`);
}

