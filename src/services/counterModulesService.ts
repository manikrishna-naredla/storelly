import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { BusinessProfile } from '../types';
import {
  isValid10DigitPhone,
  joinVipClubLead,
  normalizeIndianPhone,
  upsertPageLead,
} from './growthModulesService';
import { trackEvent } from '../utils/analytics';
import {
  cachedFirestoreRead,
  invalidateReadCache,
} from '../utils/firestoreQuotaGuard';
import {
  ensureBusinessInFirestore,
  getLocalBusinessById,
} from './firebaseService';

// =========================================================================
// TYPES — MODULE A: DIGITAL STAMP CARD
// =========================================================================

export interface StampCardSettings {
  isEnabled: boolean;
  cardTitle: string;
  rewardTitle: string;
  totalStampsRequired: number;
  cooldownHours: number;
  radiusMeters: number;
  shopLat: number | null;
  shopLng: number | null;
  updatedAt?: number;
}

export interface StampMember {
  id: string; // 10-digit normalized phone
  businessId: string;
  phone: string;
  name: string;
  stampCount: number;
  lastStampedAt: number;
  rewardCode?: string;
  rewardStatus: 'NONE' | 'READY';
  totalRewardsRedeemed: number;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_STAMP_CARD_SETTINGS: StampCardSettings = {
  isEnabled: false,
  cardTitle: 'VIP Loyalty Stamp Card',
  rewardTitle: 'Get ₹200 OFF or a Free Signature Gift',
  totalStampsRequired: 10,
  cooldownHours: 6,
  radiusMeters: 100,
  shopLat: null,
  shopLng: null,
};

// =========================================================================
// TYPES — MODULE B: 1-SCAN SMART COUNTER HUB
// =========================================================================

export interface CounterHubExtraLink {
  id: string;
  label: string;
  url: string;
  enabled: boolean;
}

export interface CounterHubSettings {
  isEnabled: boolean;
  headline: string;
  showOffersGrid: boolean;
  showStampCard: boolean;
  whatsappGroup: {
    enabled: boolean;
    label: string;
    url: string;
  };
  whatsappChat: {
    enabled: boolean;
    label: string;
    phone: string;
    defaultMessage: string;
  };
  instagram: {
    enabled: boolean;
    label: string;
    url: string;
  };
  googleReview: {
    enabled: boolean;
    label: string;
    url: string;
  };
  voiceReview: {
    enabled: boolean;
    label: string;
  };
  extraLinks: CounterHubExtraLink[];
  updatedAt?: number;
}

export function buildDefaultCounterHubSettings(
  business?: Pick<BusinessProfile, 'name' | 'whatsapp' | 'phone'>
): CounterHubSettings {
  const defaultPhone = normalizeIndianPhone(business?.whatsapp || business?.phone || '');
  return {
    isEnabled: false,
    headline: business?.name
      ? `Welcome to ${business.name} — Exclusive Counter Perks`
      : 'Welcome! Claim Exclusive Offers & Perks',
    showOffersGrid: true,
    showStampCard: true,
    whatsappGroup: {
      enabled: false,
      label: 'Join Our VIP WhatsApp Group',
      url: '',
    },
    whatsappChat: {
      enabled: isValid10DigitPhone(defaultPhone),
      label: 'Chat on WhatsApp',
      phone: defaultPhone,
      defaultMessage: business?.name
        ? `Hi ${business.name}, I scanned your counter QR code!`
        : 'Hi! I scanned your counter QR code.',
    },
    instagram: {
      enabled: false,
      label: 'Follow Us on Instagram',
      url: '',
    },
    googleReview: {
      enabled: false,
      label: 'Rate Us on Google',
      url: '',
    },
    voiceReview: {
      enabled: true,
      label: 'Leave a Quick Voice or Text Review',
    },
    extraLinks: [],
  };
}

// =========================================================================
// SHARED PURE HELPERS (ZERO PAID APIS)
// =========================================================================

export function validateHttpUrl(rawUrl: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'URL is required.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalized: trimmed,
        error: 'Only https:// and http:// links are allowed.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: trimmed,
        error: 'Please enter a valid web address (e.g., https://example.com).',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Invalid URL format. Start with https:// or http://.',
    };
  }
}

export function buildWhatsAppLink(rawPhone: string, message?: string): string {
  const clean = normalizeIndianPhone(rawPhone);
  if (!clean) return '#';
  const base = `https://wa.me/91${clean}`;
  if (!message || !message.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Pure JavaScript Haversine formula returning distance in meters between two lat/lng coordinates.
 */
export function calculateHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatCooldownRemaining(msRemaining: number): string {
  if (msRemaining <= 0) return '0m';
  const totalMinutes = Math.ceil(msRemaining / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

function generateRewardCode(): string {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `RWD-${randomDigits}`;
}

function clampNumber(val: number, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function stampCustomerStorageKey(businessId: string): string {
  return `storelly_stamp_customer_${businessId}`;
}

export function getStoredStampCustomer(
  businessId: string
): { name: string; phone: string } | null {
  try {
    const raw = localStorage.getItem(stampCustomerStorageKey(businessId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.phone === 'string') {
      return {
        name: String(parsed.name || ''),
        phone: normalizeIndianPhone(parsed.phone),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredStampCustomer(
  businessId: string,
  customer: { name: string; phone: string }
): void {
  try {
    localStorage.setItem(
      stampCustomerStorageKey(businessId),
      JSON.stringify({
        name: customer.name.trim(),
        phone: normalizeIndianPhone(customer.phone),
      })
    );
  } catch {
    // ignore private browsing quota errors
  }
}

// =========================================================================
// FIRESTORE CRUD — MODULE A: STAMP CARD SETTINGS & MEMBERS
// =========================================================================

export async function getStampCardSettings(businessId: string): Promise<{
  settings: StampCardSettings;
  exists: boolean;
}> {
  if (!businessId) {
    return { settings: { ...DEFAULT_STAMP_CARD_SETTINGS }, exists: false };
  }
  return cachedFirestoreRead<{ settings: StampCardSettings; exists: boolean }>({
    cacheKey: `stamp_settings:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_stamp_settings_${businessId}`,
    defaultValue: { settings: { ...DEFAULT_STAMP_CARD_SETTINGS }, exists: false },
    context: 'getStampCardSettings',
    fetcher: async () => {
      const ref = doc(db, 'businesses', businessId, 'settings', 'stampCard');
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return { settings: { ...DEFAULT_STAMP_CARD_SETTINGS }, exists: false };
      }
      const data = snap.data() as Partial<StampCardSettings>;
      return {
        exists: true,
        settings: {
          isEnabled: Boolean(data.isEnabled),
          cardTitle: String(data.cardTitle || DEFAULT_STAMP_CARD_SETTINGS.cardTitle).slice(0, 100),
          rewardTitle: String(data.rewardTitle || DEFAULT_STAMP_CARD_SETTINGS.rewardTitle).slice(0, 160),
          totalStampsRequired: clampNumber(
            data.totalStampsRequired ?? DEFAULT_STAMP_CARD_SETTINGS.totalStampsRequired,
            2,
            30,
            10
          ),
          cooldownHours: clampNumber(
            data.cooldownHours ?? DEFAULT_STAMP_CARD_SETTINGS.cooldownHours,
            0,
            720,
            6
          ),
          radiusMeters: clampNumber(
            data.radiusMeters ?? DEFAULT_STAMP_CARD_SETTINGS.radiusMeters,
            25,
            5000,
            100
          ),
          shopLat:
            typeof data.shopLat === 'number' && Number.isFinite(data.shopLat)
              ? data.shopLat
              : null,
          shopLng:
            typeof data.shopLng === 'number' && Number.isFinite(data.shopLng)
              ? data.shopLng
              : null,
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined,
        },
      };
    },
  });
}

export async function saveStampCardSettings(
  businessId: string,
  input: StampCardSettings,
  businessFallback?: BusinessProfile
): Promise<StampCardSettings> {
  if (!auth?.currentUser) {
    throw new Error('Please sign in to save Stamp Card settings.');
  }

  const sanitized: StampCardSettings = {
    isEnabled: Boolean(input.isEnabled),
    cardTitle: String(input.cardTitle || DEFAULT_STAMP_CARD_SETTINGS.cardTitle).trim().slice(0, 100),
    rewardTitle: String(input.rewardTitle || DEFAULT_STAMP_CARD_SETTINGS.rewardTitle).trim().slice(0, 160),
    totalStampsRequired: clampNumber(input.totalStampsRequired, 2, 30, 10),
    cooldownHours: clampNumber(input.cooldownHours, 0, 720, 6),
    radiusMeters: clampNumber(input.radiusMeters, 25, 5000, 100),
    shopLat:
      typeof input.shopLat === 'number' &&
      Number.isFinite(input.shopLat) &&
      input.shopLat >= -90 &&
      input.shopLat <= 90
        ? Number(input.shopLat.toFixed(6))
        : null,
    shopLng:
      typeof input.shopLng === 'number' &&
      Number.isFinite(input.shopLng) &&
      input.shopLng >= -180 &&
      input.shopLng <= 180
        ? Number(input.shopLng.toFixed(6))
        : null,
    updatedAt: Date.now(),
  };

  if (!sanitized.cardTitle) {
    throw new Error('Card title cannot be empty.');
  }
  if (!sanitized.rewardTitle) {
    throw new Error('Reward description cannot be empty.');
  }

  const candidateBiz = businessFallback || getLocalBusinessById(businessId);
  if (candidateBiz) {
    await ensureBusinessInFirestore(candidateBiz);
  }

  const ref = doc(db, 'businesses', businessId, 'settings', 'stampCard');
  await setDoc(ref, sanitized, { merge: false });
  invalidateReadCache(`stamp_settings:${businessId}`);
  return sanitized;
}

export async function resetStampCardSettings(
  businessId: string,
  businessFallback?: BusinessProfile
): Promise<StampCardSettings> {
  if (!auth?.currentUser) {
    throw new Error('Please sign in to reset Stamp Card settings.');
  }
  const candidateBiz = businessFallback || getLocalBusinessById(businessId);
  if (candidateBiz) {
    await ensureBusinessInFirestore(candidateBiz);
  }
  const fresh: StampCardSettings = {
    ...DEFAULT_STAMP_CARD_SETTINGS,
    updatedAt: Date.now(),
  };
  const ref = doc(db, 'businesses', businessId, 'settings', 'stampCard');
  await setDoc(ref, fresh, { merge: false });
  invalidateReadCache(`stamp_settings:${businessId}`);
  return fresh;
}

export async function getStampMember(
  businessId: string,
  rawPhone: string
): Promise<StampMember | null> {
  const cleanPhone = normalizeIndianPhone(rawPhone);
  if (!isValid10DigitPhone(cleanPhone)) return null;
  const ref = doc(db, 'businesses', businessId, 'stamp_members', cleanPhone);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const d = snap.data() as any;
  return {
    id: snap.id,
    businessId: String(d.businessId || businessId),
    phone: String(d.phone || cleanPhone),
    name: String(d.name || 'Customer'),
    stampCount: Number(d.stampCount) || 0,
    lastStampedAt: Number(d.lastStampedAt) || 0,
    rewardCode: typeof d.rewardCode === 'string' ? d.rewardCode : '',
    rewardStatus: d.rewardStatus === 'READY' ? 'READY' : 'NONE',
    totalRewardsRedeemed: Number(d.totalRewardsRedeemed) || 0,
    createdAt: Number(d.createdAt) || Date.now(),
    updatedAt: Number(d.updatedAt) || Date.now(),
  };
}

export async function listStampMembers(businessId: string): Promise<StampMember[]> {
  if (!businessId || !auth?.currentUser) return [];

  return cachedFirestoreRead<StampMember[]>({
    cacheKey: `stamp_members:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_stamp_members_${businessId}`,
    defaultValue: [],
    context: 'listStampMembers',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'stamp_members');
      const snap = await getDocs(query(colRef, limit(300)));
      const list: StampMember[] = snap.docs.map((d) => {
        const data = d.data() as any;
        return {
          id: d.id,
          businessId: String(data.businessId || businessId),
          phone: String(data.phone || d.id),
          name: String(data.name || 'Customer'),
          stampCount: Number(data.stampCount) || 0,
          lastStampedAt: Number(data.lastStampedAt) || 0,
          rewardCode: typeof data.rewardCode === 'string' ? data.rewardCode : '',
          rewardStatus: data.rewardStatus === 'READY' ? 'READY' : 'NONE',
          totalRewardsRedeemed: Number(data.totalRewardsRedeemed) || 0,
          createdAt: Number(data.createdAt) || 0,
          updatedAt: Number(data.updatedAt) || 0,
        };
      });
      return list.sort((a, b) => {
        const readyDiff = (b.rewardStatus === 'READY' ? 1 : 0) - (a.rewardStatus === 'READY' ? 1 : 0);
        if (readyDiff !== 0) return readyDiff;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
    },
  });
}

export async function collectStampForMember(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  name: string;
  phone: string;
  settings: StampCardSettings;
  customerCoords?: { lat: number; lng: number } | null;
}): Promise<{
  member: StampMember;
  unlockedNow: boolean;
  distanceMeters?: number;
}> {
  const trimmedName = params.name.trim();
  const cleanPhone = normalizeIndianPhone(params.phone);

  if (trimmedName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (!isValid10DigitPhone(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit WhatsApp number.');
  }
  if (!params.settings.isEnabled) {
    throw new Error('This loyalty stamp card is currently paused by the store.');
  }

  // 1. Check existing member & cooldown
  const existing = await getStampMember(params.businessId, cleanPhone);

  if (existing && existing.rewardStatus === 'READY') {
    throw new Error(
      `Your reward is already ready! Show code ${existing.rewardCode || 'RWD'} at the billing counter to redeem and start a fresh card.`
    );
  }

  const now = Date.now();
  if (existing && existing.lastStampedAt > 0 && params.settings.cooldownHours > 0) {
    const cooldownMs = params.settings.cooldownHours * 60 * 60 * 1000;
    const elapsed = now - existing.lastStampedAt;
    if (elapsed < cooldownMs) {
      const remaining = formatCooldownRemaining(cooldownMs - elapsed);
      throw new Error(
        `Cooldown active: you can collect your next stamp in ${remaining}.`
      );
    }
  }

  // 2. Check shop geofence using native Haversine math (only when shopLat & shopLng are configured)
  let distanceMeters: number | undefined;
  if (
    typeof params.settings.shopLat === 'number' &&
    typeof params.settings.shopLng === 'number'
  ) {
    if (!params.customerCoords) {
      throw new Error(
        'Location verification is required to collect a stamp at this shop. Please allow location access and try again.'
      );
    }
    distanceMeters = calculateHaversineMeters(
      params.settings.shopLat,
      params.settings.shopLng,
      params.customerCoords.lat,
      params.customerCoords.lng
    );
    if (distanceMeters > params.settings.radiusMeters) {
      throw new Error(
        `You are ${Math.round(distanceMeters)}m away from the shop. Please collect your stamp within ${params.settings.radiusMeters}m of the counter.`
      );
    }
  }

  // 3. Increment stampCount & unlock reward if threshold reached
  const nextCount = (existing?.stampCount || 0) + 1;
  const reachedGoal = nextCount >= params.settings.totalStampsRequired;
  const rewardCode = reachedGoal ? generateRewardCode() : '';
  const rewardStatus: 'NONE' | 'READY' = reachedGoal ? 'READY' : 'NONE';

  const memberRef = doc(db, 'businesses', params.businessId, 'stamp_members', cleanPhone);

  let updatedMember: StampMember;
  if (!existing) {
    updatedMember = {
      id: cleanPhone,
      businessId: params.businessId,
      phone: cleanPhone,
      name: trimmedName.slice(0, 80),
      stampCount: 1,
      lastStampedAt: now,
      rewardCode,
      rewardStatus,
      totalRewardsRedeemed: 0,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(memberRef, updatedMember);
  } else {
    const patch = {
      name: trimmedName.slice(0, 80),
      stampCount: nextCount,
      lastStampedAt: now,
      rewardCode,
      rewardStatus,
      updatedAt: now,
    };
    await updateDoc(memberRef, patch);
    updatedMember = {
      ...existing,
      ...patch,
    };
  }

  // Persist customer locally & sync to VIP leads (non-blocking)
  saveStoredStampCustomer(params.businessId, {
    name: trimmedName,
    phone: cleanPhone,
  });

  joinVipClubLead({
    businessId: params.businessId,
    ownerId: params.ownerId,
    pageSlug: params.pageSlug,
    name: trimmedName,
    phone: cleanPhone,
    source: 'Stamp Card',
    sourceKey: 'stamp_card',
  }).catch(() => {});

  if (params.ownerId && params.pageSlug) {
    upsertPageLead({
      businessId: params.businessId,
      ownerId: params.ownerId,
      pageSlug: params.pageSlug,
      phone: cleanPhone,
      name: trimmedName,
      source: 'stamp_card',
      tags: reachedGoal ? ['Stamp Card', 'Reward Ready'] : ['Stamp Card'],
      lastPassCode: reachedGoal ? rewardCode : undefined,
      stampCount: updatedMember.stampCount,
      totalRewardsRedeemed: updatedMember.totalRewardsRedeemed,
    }).catch(() => {});
  }

  trackEvent(params.businessId, 'growth_module_action', {
    moduleKey: 'stamp_card',
    action: reachedGoal ? 'stamp_reward_unlocked' : 'collect_stamp',
    stampCount: updatedMember.stampCount,
  }).catch(() => {});

  invalidateReadCache(`stamp_members:${params.businessId}`);

  return {
    member: updatedMember,
    unlockedNow: reachedGoal,
    distanceMeters,
  };
}

export async function redeemAndResetStampMember(
  businessId: string,
  rawPhone: string,
  context?: { ownerId?: string; pageSlug?: string }
): Promise<StampMember> {
  const cleanPhone = normalizeIndianPhone(rawPhone);
  const existing = await getStampMember(businessId, cleanPhone);
  if (!existing) {
    throw new Error('Stamp card member not found.');
  }
  const now = Date.now();
  const patch = {
    stampCount: 0,
    rewardCode: '',
    rewardStatus: 'NONE' as const,
    totalRewardsRedeemed: (existing.totalRewardsRedeemed || 0) + 1,
    updatedAt: now,
  };
  const ref = doc(db, 'businesses', businessId, 'stamp_members', cleanPhone);
  await updateDoc(ref, patch);

  if (context?.ownerId && context?.pageSlug) {
    upsertPageLead({
      businessId,
      ownerId: context.ownerId,
      pageSlug: context.pageSlug,
      phone: cleanPhone,
      name: existing.name,
      source: 'stamp_card',
      tags: ['Stamp Card', 'Reward Redeemed'],
      stampCount: 0,
      totalRewardsRedeemed: patch.totalRewardsRedeemed,
    }).catch(() => {});
  }

  trackEvent(businessId, 'growth_module_redemption', {
    moduleKey: 'stamp_card',
    action: 'redeem_stamp_reward',
    totalRewardsRedeemed: patch.totalRewardsRedeemed,
  }).catch(() => {});

  invalidateReadCache(`stamp_members:${businessId}`);

  return {
    ...existing,
    ...patch,
  };
}

export async function deleteStampMember(
  businessId: string,
  rawPhone: string
): Promise<void> {
  const cleanPhone = normalizeIndianPhone(rawPhone);
  const ref = doc(db, 'businesses', businessId, 'stamp_members', cleanPhone);
  await deleteDoc(ref);
  invalidateReadCache(`stamp_members:${businessId}`);
}

// =========================================================================
// FIRESTORE CRUD — MODULE B: 1-SCAN SMART COUNTER HUB
// =========================================================================

export async function getCounterHubSettings(
  businessId: string,
  business?: Pick<BusinessProfile, 'name' | 'whatsapp' | 'phone'>
): Promise<{ settings: CounterHubSettings; exists: boolean }> {
  const fallback = buildDefaultCounterHubSettings(business);
  if (!businessId) return { settings: fallback, exists: false };

  return cachedFirestoreRead<{ settings: CounterHubSettings; exists: boolean }>({
    cacheKey: `counter_hub_settings:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_counter_hub_${businessId}`,
    defaultValue: { settings: fallback, exists: false },
    context: 'getCounterHubSettings',
    fetcher: async () => {
      const ref = doc(db, 'businesses', businessId, 'settings', 'counterHub');
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return { settings: fallback, exists: false };
      }
      const d = snap.data() as Partial<CounterHubSettings>;
      const rawLinks = Array.isArray(d.extraLinks) ? d.extraLinks : [];
      const safeLinks: CounterHubExtraLink[] = rawLinks
        .slice(0, 12)
        .map((item: any, idx: number) => ({
          id: String(item?.id || `link_${idx}`),
          label: String(item?.label || '').slice(0, 80),
          url: String(item?.url || '').slice(0, 500),
          enabled: Boolean(item?.enabled),
        }))
        .filter((item) => item.label || item.url);

      return {
        exists: true,
        settings: {
          isEnabled: Boolean(d.isEnabled),
          headline: String(d.headline || fallback.headline).slice(0, 140),
          showOffersGrid: d.showOffersGrid !== undefined ? Boolean(d.showOffersGrid) : true,
          showStampCard: d.showStampCard !== undefined ? Boolean(d.showStampCard) : true,
          whatsappGroup: {
            enabled: Boolean(d.whatsappGroup?.enabled),
            label: String(d.whatsappGroup?.label || fallback.whatsappGroup.label).slice(0, 80),
            url: String(d.whatsappGroup?.url || '').slice(0, 500),
          },
          whatsappChat: {
            enabled: d.whatsappChat?.enabled !== undefined ? Boolean(d.whatsappChat?.enabled) : fallback.whatsappChat.enabled,
            label: String(d.whatsappChat?.label || fallback.whatsappChat.label).slice(0, 80),
            phone: normalizeIndianPhone(d.whatsappChat?.phone || fallback.whatsappChat.phone),
            defaultMessage: String(
              d.whatsappChat?.defaultMessage || fallback.whatsappChat.defaultMessage
            ).slice(0, 240),
          },
          instagram: {
            enabled: Boolean(d.instagram?.enabled),
            label: String(d.instagram?.label || fallback.instagram.label).slice(0, 80),
            url: String(d.instagram?.url || '').slice(0, 500),
          },
          googleReview: {
            enabled: Boolean(d.googleReview?.enabled),
            label: String(d.googleReview?.label || fallback.googleReview.label).slice(0, 80),
            url: String(d.googleReview?.url || '').slice(0, 500),
          },
          voiceReview: {
            enabled: d.voiceReview?.enabled !== undefined ? Boolean(d.voiceReview?.enabled) : true,
            label: String(d.voiceReview?.label || fallback.voiceReview.label).slice(0, 80),
          },
          extraLinks: safeLinks,
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
        },
      };
    },
  });
}

export async function saveCounterHubSettings(
  businessId: string,
  input: CounterHubSettings,
  businessFallback?: BusinessProfile
): Promise<CounterHubSettings> {
  if (!auth?.currentUser) {
    throw new Error('Please sign in to save Smart Counter Hub settings.');
  }
  // Strictly validate every URL that is non-empty or belongs to an enabled link
  const checkOptionalUrl = (url: string, enabled: boolean, fieldLabel: string): string => {
    const trimmed = String(url || '').trim();
    if (!trimmed) {
      if (enabled) {
        throw new Error(`${fieldLabel} is enabled — please paste a valid https:// or http:// URL.`);
      }
      return '';
    }
    const res = validateHttpUrl(trimmed);
    if (!res.valid) {
      throw new Error(`${fieldLabel}: ${res.error}`);
    }
    return res.normalized;
  };

  const whatsappGroupUrl = checkOptionalUrl(
    input.whatsappGroup.url,
    input.whatsappGroup.enabled,
    'WhatsApp Group Link'
  );
  const instagramUrl = checkOptionalUrl(
    input.instagram.url,
    input.instagram.enabled,
    'Instagram Link'
  );
  const googleReviewUrl = checkOptionalUrl(
    input.googleReview.url,
    input.googleReview.enabled,
    'Google Review Link'
  );

  const cleanWaPhone = normalizeIndianPhone(input.whatsappChat.phone);
  if (input.whatsappChat.enabled && !isValid10DigitPhone(cleanWaPhone)) {
    throw new Error('WhatsApp Chat is enabled — please enter a valid 10-digit WhatsApp number.');
  }

  const sanitizedExtraLinks: CounterHubExtraLink[] = (input.extraLinks || [])
    .slice(0, 12)
    .map((item, idx) => {
      const label = String(item.label || '').trim().slice(0, 80);
      if (!label) {
        throw new Error(`Extra link #${idx + 1} needs a button label.`);
      }
      const checked = validateHttpUrl(item.url);
      if (!checked.valid) {
        throw new Error(`Extra link "${label}": ${checked.error}`);
      }
      return {
        id: String(item.id || `link_${Date.now()}_${idx}`),
        label,
        url: checked.normalized,
        enabled: Boolean(item.enabled),
      };
    });

  const sanitized: CounterHubSettings = {
    isEnabled: Boolean(input.isEnabled),
    headline: String(input.headline || '').trim().slice(0, 140) || 'Welcome! Scan & Save',
    showOffersGrid: Boolean(input.showOffersGrid),
    showStampCard: Boolean(input.showStampCard),
    whatsappGroup: {
      enabled: Boolean(input.whatsappGroup.enabled),
      label: String(input.whatsappGroup.label || 'Join VIP WhatsApp Group').trim().slice(0, 80),
      url: whatsappGroupUrl,
    },
    whatsappChat: {
      enabled: Boolean(input.whatsappChat.enabled),
      label: String(input.whatsappChat.label || 'Chat on WhatsApp').trim().slice(0, 80),
      phone: cleanWaPhone,
      defaultMessage: String(input.whatsappChat.defaultMessage || '').trim().slice(0, 240),
    },
    instagram: {
      enabled: Boolean(input.instagram.enabled),
      label: String(input.instagram.label || 'Follow on Instagram').trim().slice(0, 80),
      url: instagramUrl,
    },
    googleReview: {
      enabled: Boolean(input.googleReview.enabled),
      label: String(input.googleReview.label || 'Rate Us on Google').trim().slice(0, 80),
      url: googleReviewUrl,
    },
    voiceReview: {
      enabled: Boolean(input.voiceReview.enabled),
      label: String(input.voiceReview.label || 'Leave a Voice or Text Review').trim().slice(0, 80),
    },
    extraLinks: sanitizedExtraLinks,
    updatedAt: Date.now(),
  };

  const candidateBiz = businessFallback || getLocalBusinessById(businessId);
  if (candidateBiz) {
    await ensureBusinessInFirestore(candidateBiz);
  }

  const ref = doc(db, 'businesses', businessId, 'settings', 'counterHub');
  await setDoc(ref, sanitized, { merge: false });
  invalidateReadCache(`counter_hub_settings:${businessId}`);
  return sanitized;
}

export async function deleteCounterHubSettings(
  businessId: string,
  businessFallback?: BusinessProfile
): Promise<void> {
  if (!auth?.currentUser) {
    throw new Error('Please sign in to delete Smart Counter Hub settings.');
  }
  const candidateBiz = businessFallback || getLocalBusinessById(businessId);
  if (candidateBiz) {
    await ensureBusinessInFirestore(candidateBiz);
  }
  const ref = doc(db, 'businesses', businessId, 'settings', 'counterHub');
  await deleteDoc(ref);
  invalidateReadCache(`counter_hub_settings:${businessId}`);
}
