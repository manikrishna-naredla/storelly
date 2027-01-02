/**
 * Firestore Quota Guard & Read-Through Cache
 *
 * Prevents redundant/duplicate Firestore reads across mounted components,
 * enforces a short cooldown when Enterprise free-tier daily quota is reached,
 * and gracefully falls back to cached localStorage data instead of throwing
 * repeated runtime errors.
 */

import appletConfig from '../../firebase-applet-config.json';

export const FIRESTORE_UPGRADE_URL =
  `https://console.firebase.google.com/project/${appletConfig.projectId}/firestore/databases/(default)/data?openUpgradeDialog=true`;

export const FIRESTORE_PRICING_URL =
  'https://firebase.google.com/pricing#cloud-firestore';

const COOLDOWN_STORAGE_KEY = 'storelly_firestore_quota_cooldown_until';
const QUOTA_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const inflightRequests = new Map<string, Promise<any>>();
const localKeyRegistry = new Map<string, string>();
let hasLoggedQuotaWarning = false;

export function evictLocalCacheKeys(...keys: Array<string | undefined | null>): void {
  if (typeof window === 'undefined') return;
  for (const key of keys) {
    if (!key) continue;
    try {
      window.localStorage?.removeItem(key);
    } catch {
      // Ignore storage removal errors
    }
  }
}

export function isFirestoreQuotaError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = err as any;
  const code = String(anyErr?.code || '').toLowerCase();
  const msg = String(anyErr?.message || err || '').toLowerCase();
  return (
    code === 'resource-exhausted' ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes('free daily read units') ||
    msg.includes('free daily write units') ||
    msg.includes('resource-exhausted')
  );
}

export function isQuotaCooldownActive(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const raw =
      window.localStorage?.getItem(COOLDOWN_STORAGE_KEY) ||
      window.sessionStorage?.getItem(COOLDOWN_STORAGE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until) || Date.now() > until) {
      window.localStorage?.removeItem(COOLDOWN_STORAGE_KEY);
      window.sessionStorage?.removeItem(COOLDOWN_STORAGE_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function markQuotaExceeded(context?: string): void {
  const until = String(Date.now() + QUOTA_COOLDOWN_MS);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage?.setItem(COOLDOWN_STORAGE_KEY, until);
      window.sessionStorage?.setItem(COOLDOWN_STORAGE_KEY, until);
      window.dispatchEvent(
        new CustomEvent('storelly_firestore_quota_exceeded', {
          detail: { context, upgradeUrl: FIRESTORE_UPGRADE_URL },
        })
      );
    }
  } catch {
    // Ignore storage issues
  }

  if (!hasLoggedQuotaWarning) {
    hasLoggedQuotaWarning = true;
    console.warn(
      `[Storelly Firestore] Daily free-tier quota limit reached${context ? ` (${context})` : ''}. Serving cached data until quota resets at midnight Pacific or database plan is upgraded: ${FIRESTORE_UPGRADE_URL}`
    );
  }
}

export function clearQuotaCooldown(): void {
  hasLoggedQuotaWarning = false;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage?.removeItem(COOLDOWN_STORAGE_KEY);
      window.sessionStorage?.removeItem(COOLDOWN_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}

function readLocalFallback<T>(localStorageKey?: string): T | null {
  if (!localStorageKey || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(localStorageKey);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeLocalFallback<T>(localStorageKey: string | undefined, value: T): void {
  if (!localStorageKey || typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(value);
    // Keep per-key local cache compact (< 250KB) to avoid quota bloat
    if (serialized.length <= 250_000) {
      window.localStorage.setItem(localStorageKey, serialized);
    }
  } catch {
    // Ignore localStorage space limits
  }
}

/**
 * Deduplicates inflight Firestore reads, caches results for `ttlMs`,
 * and gracefully returns local fallback data when Firestore quota is exceeded.
 */
export async function cachedFirestoreRead<T>(options: {
  cacheKey: string;
  ttlMs?: number;
  localStorageKey?: string;
  defaultValue: T;
  context?: string;
  fetcher: () => Promise<T>;
}): Promise<T> {
  const {
    cacheKey,
    ttlMs = 60_000,
    localStorageKey,
    defaultValue,
    context,
    fetcher,
  } = options;

  if (localStorageKey) {
    localKeyRegistry.set(cacheKey, localStorageKey);
  }

  // 1. Fresh in-memory cache hit -> 0 Firestore reads
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value as T;
  }

  // 2. Cooldown active (quota recently exceeded) -> serve local cache without hammering Firestore
  if (isQuotaCooldownActive()) {
    const fallback = cached?.value ?? readLocalFallback<T>(localStorageKey);
    return fallback !== null ? fallback : defaultValue;
  }

  // 3. Inflight request deduplication -> 1 Firestore read for concurrent callers
  const existing = inflightRequests.get(cacheKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const run = (async () => {
    try {
      const result = await fetcher();
      memoryCache.set(cacheKey, {
        value: result,
        expiresAt: Date.now() + ttlMs,
      });
      writeLocalFallback(localStorageKey, result);
      return result;
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded(context || cacheKey);
      } else {
        console.warn(`Firestore read fallback (${context || cacheKey}):`, (err as any)?.message || err);
      }
      const fallback = cached?.value ?? readLocalFallback<T>(localStorageKey);
      return fallback !== null ? fallback : defaultValue;
    } finally {
      inflightRequests.delete(cacheKey);
    }
  })();

  inflightRequests.set(cacheKey, run);
  return run;
}

export function invalidateReadCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  for (const [cacheKey, lsKey] of Array.from(localKeyRegistry.entries())) {
    if (cacheKey.startsWith(prefix)) {
      evictLocalCacheKeys(lsKey);
    }
  }
  if (typeof window !== 'undefined') {
    try {
      const pagebeePrefix = `pagebee_cache_${prefix}`;
      const storellyPrefix = `storelly_cache_${prefix.replace(/:/g, '_')}`;
      for (let i = window.localStorage.length - 1; i >= 0; i--) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith(pagebeePrefix) || k.startsWith(storellyPrefix))) {
          window.localStorage.removeItem(k);
        }
      }
    } catch {
      // Ignore storage scan errors
    }
  }
}
