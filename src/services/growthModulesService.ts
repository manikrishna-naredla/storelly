import {
  arrayUnion,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import {
  cachedFirestoreRead,
  evictLocalCacheKeys,
  invalidateReadCache,
} from '../utils/firestoreQuotaGuard';
import {
  BusinessProfile,
  GrowthModuleAnalyticsRow,
  GrowthModuleKey,
  IssuedOfferPass,
  LeadSourceKey,
  Offer,
  PageLeadRecord,
  Review,
  VipLead,
} from '../types';
import { deleteCloudinaryAsset } from './cloudinary';
import { trackEvent } from '../utils/analytics';

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const out: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== undefined) {
      out[key] = val;
    }
  }
  return out;
}

export function normalizeIndianPhone(input: string): string {
  const digits = (input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(-10);
}

export function isValid10DigitPhone(input: string): boolean {
  const normalized = normalizeIndianPhone(input);
  return /^[6-9]\d{9}$/.test(normalized) || /^\d{10}$/.test(normalized);
}

// =========================================================================
// UNIFIED MODULE-TAGGED CUSTOMER CRM (`pages/{slug}/leads/{phone}`)
// =========================================================================

export const LEAD_SOURCE_META: Record<
  LeadSourceKey,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  offers: {
    label: 'Offers',
    shortLabel: 'Offers',
    badgeClass: 'bg-emerald-50 text-[#14532D] border-emerald-200',
  },
  stamp_card: {
    label: 'Stamp Card',
    shortLabel: 'Stamp Card',
    badgeClass: 'bg-green-50 text-[#166534] border-green-200',
  },
  counter_hub: {
    label: 'Counter Hub',
    shortLabel: 'Counter Hub',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  reel_finder: {
    label: 'Reel Finder',
    shortLabel: 'Reel Finder',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
  },
  vip_club: {
    label: 'VIP Club',
    shortLabel: 'VIP Club',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  reviews: {
    label: 'Reviews',
    shortLabel: 'Reviews',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  store_order: {
    label: 'Store Orders',
    shortLabel: 'Store Order',
    badgeClass: 'bg-[#F6FAF7] text-[#0F172A] border-emerald-200',
  },
  membership_pass: {
    label: 'Membership Passes',
    shortLabel: 'Membership Pass',
    badgeClass: 'bg-emerald-50 text-[#14532D] border-emerald-200',
  },
  custom_form: {
    label: 'Custom Forms',
    shortLabel: 'Custom Form',
    badgeClass: 'bg-[#F6FAF7] text-[#166534] border-emerald-200',
  },
};

export const GROWTH_MODULES_CATALOG: Array<{
  key: GrowthModuleKey;
  label: string;
  routeSuffix: string;
}> = [
  { key: 'offers', label: 'Offers & Gift Passes', routeSuffix: 'offers' },
  { key: 'stamp_card', label: 'Digital Stamp Card', routeSuffix: 'stamp' },
  { key: 'counter_hub', label: '1-Scan Counter Hub', routeSuffix: 'hub' },
  { key: 'reel_finder', label: 'Reel Code Finder', routeSuffix: 'reels' },
  { key: 'vip_club', label: 'VIP Offer Club', routeSuffix: 'vip' },
  { key: 'reviews', label: 'Customer Reviews Hub', routeSuffix: 'reviews' },
];

/**
 * Deduplicated, zero-read public upsert into `pages/{pageSlug}/leads/{phone}`.
 * Attempts `updateDoc` with `arrayUnion` first so existing leads accumulate sources/tags
 * without exposing PII via public read permissions; falls back to `setDoc` when creating.
 */
export async function upsertPageLead(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  phone: string;
  name?: string;
  source: LeadSourceKey;
  tags?: string[];
  lastPassCode?: string;
  stampCount?: number;
  totalRewardsRedeemed?: number;
  lastReelCode?: string;
}): Promise<PageLeadRecord | null> {
  const cleanPhone = normalizeIndianPhone(params.phone);
  const cleanSlug = String(params.pageSlug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '');

  if (!isValid10DigitPhone(cleanPhone) || !cleanSlug || !params.businessId || !params.ownerId) {
    return null;
  }

  const now = Date.now();
  const safeName = String(params.name || 'Customer').trim().slice(0, 80) || 'Customer';
  const cleanTags = Array.from(
    new Set(
      [LEAD_SOURCE_META[params.source]?.shortLabel || params.source, ...(params.tags || [])]
        .map((t) => String(t || '').trim().slice(0, 48))
        .filter(Boolean)
    )
  ).slice(0, 12);

  const leadRef = doc(db, 'pages', cleanSlug, 'leads', cleanPhone);

  const updatePayload: Record<string, any> = stripUndefined({
    name: safeName,
    source: params.source,
    sources: arrayUnion(params.source),
    tags: cleanTags.length > 0 ? arrayUnion(...cleanTags) : undefined,
    lastPassCode: params.lastPassCode ? String(params.lastPassCode).slice(0, 40) : undefined,
    stampCount:
      typeof params.stampCount === 'number' && Number.isFinite(params.stampCount)
        ? Math.max(0, Math.round(params.stampCount))
        : undefined,
    totalRewardsRedeemed:
      typeof params.totalRewardsRedeemed === 'number' && Number.isFinite(params.totalRewardsRedeemed)
        ? Math.max(0, Math.round(params.totalRewardsRedeemed))
        : undefined,
    lastReelCode: params.lastReelCode ? String(params.lastReelCode).slice(0, 24) : undefined,
    lastActivityAt: now,
    updatedAt: now,
  });

  try {
    await updateDoc(leadRef, updatePayload);
    invalidateReadCache(`page_leads:${cleanSlug}:${params.businessId}`);
    return {
      id: cleanPhone,
      businessId: params.businessId,
      ownerId: params.ownerId,
      pageSlug: cleanSlug,
      phone: cleanPhone,
      name: safeName,
      source: params.source,
      sources: [params.source],
      tags: cleanTags,
      lastPassCode: params.lastPassCode,
      stampCount: params.stampCount,
      totalRewardsRedeemed: params.totalRewardsRedeemed,
      lastReelCode: params.lastReelCode,
      lastActivityAt: now,
      createdAt: now,
      updatedAt: now,
    };
  } catch (err: any) {
    const code = String(err?.code || '');
    const msg = String(err?.message || '').toLowerCase();
    // Document does not exist yet (or update rejected on missing doc) -> create it cleanly
    if (
      code === 'not-found' ||
      code === 'permission-denied' ||
      msg.includes('no document to update') ||
      msg.includes('not found')
    ) {
      const freshDoc: PageLeadRecord = {
        id: cleanPhone,
        businessId: params.businessId,
        ownerId: params.ownerId,
        pageSlug: cleanSlug,
        phone: cleanPhone,
        name: safeName,
        source: params.source,
        sources: [params.source],
        tags: cleanTags,
        lastPassCode: params.lastPassCode ? String(params.lastPassCode).slice(0, 40) : undefined,
        stampCount:
          typeof params.stampCount === 'number' && Number.isFinite(params.stampCount)
            ? Math.max(0, Math.round(params.stampCount))
            : undefined,
        totalRewardsRedeemed:
          typeof params.totalRewardsRedeemed === 'number' &&
          Number.isFinite(params.totalRewardsRedeemed)
            ? Math.max(0, Math.round(params.totalRewardsRedeemed))
            : undefined,
        lastReelCode: params.lastReelCode ? String(params.lastReelCode).slice(0, 24) : undefined,
        lastActivityAt: now,
        createdAt: now,
        updatedAt: now,
      };
      try {
        await setDoc(leadRef, stripUndefined(freshDoc));
        invalidateReadCache(`page_leads:${cleanSlug}:${params.businessId}`);
        return freshDoc;
      } catch (createErr) {
        console.debug('Page lead create skipped:', createErr);
        return null;
      }
    }
    console.debug('Page lead upsert notice:', err);
    return null;
  }
}

export async function getPageLeads(
  business: Pick<BusinessProfile, 'id' | 'slug' | 'ownerId'>
): Promise<PageLeadRecord[]> {
  const cleanSlug = String(business.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '');
  if (!cleanSlug || !business.id || !auth?.currentUser) return [];

  return cachedFirestoreRead<PageLeadRecord[]>({
    cacheKey: `page_leads:${cleanSlug}:${business.id}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_page_leads_${business.id}`,
    defaultValue: [],
    context: 'getPageLeads',
    fetcher: async () => {
      const colRef = collection(db, 'pages', cleanSlug, 'leads');
      const q = query(
        colRef,
        where('businessId', '==', business.id),
        limit(300)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data() as any;
          const rawSources: LeadSourceKey[] = Array.isArray(data.sources)
            ? data.sources
            : data.source
            ? [data.source]
            : ['vip_club'];
          return {
            id: d.id,
            businessId: String(data.businessId || business.id),
            ownerId: String(data.ownerId || business.ownerId || ''),
            pageSlug: String(data.pageSlug || cleanSlug),
            phone: normalizeIndianPhone(data.phone || d.id),
            name: String(data.name || 'Customer'),
            source: (data.source as LeadSourceKey) || rawSources[0] || 'vip_club',
            sources: rawSources,
            tags: Array.isArray(data.tags) ? data.tags : [],
            lastPassCode: typeof data.lastPassCode === 'string' ? data.lastPassCode : undefined,
            stampCount: typeof data.stampCount === 'number' ? data.stampCount : undefined,
            totalRewardsRedeemed:
              typeof data.totalRewardsRedeemed === 'number' ? data.totalRewardsRedeemed : undefined,
            lastReelCode: typeof data.lastReelCode === 'string' ? data.lastReelCode : undefined,
            lastActivityAt: Number(data.lastActivityAt || data.updatedAt || data.createdAt || 0),
            createdAt: Number(data.createdAt || 0),
            updatedAt: Number(data.updatedAt || data.createdAt || 0),
          } as PageLeadRecord;
        })
        .sort((a, b) => (b.lastActivityAt || 0) - (a.lastActivityAt || 0));
    },
  });
}

export async function deletePageLead(pageSlug: string, rawPhone: string): Promise<void> {
  const cleanSlug = String(pageSlug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '');
  const cleanPhone = normalizeIndianPhone(rawPhone);
  if (!cleanSlug || !cleanPhone) return;
  const ref = doc(db, 'pages', cleanSlug, 'leads', cleanPhone);
  await deleteDoc(ref);
  invalidateReadCache(`page_leads:${cleanSlug}`);
}

// =========================================================================
// MODULE 1: DIGITAL GIFT PASS & COUNTER REDEEM
// =========================================================================

const LOCAL_PASSES_STORAGE_PREFIX = 'storelly_claimed_passes_';

export function getSavedLocalPasses(businessId: string): IssuedOfferPass[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_PASSES_STORAGE_PREFIX}${businessId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalPass(businessId: string, pass: IssuedOfferPass): IssuedOfferPass[] {
  const existing = getSavedLocalPasses(businessId).filter((p) => p.id !== pass.id);
  const next = [pass, ...existing].slice(0, 20);
  try {
    localStorage.setItem(`${LOCAL_PASSES_STORAGE_PREFIX}${businessId}`, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function generatePassCode(prefix?: string): string {
  const cleanPrefix =
    (prefix || 'PASS')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8) || 'PASS';
  const randNum = Math.floor(100 + Math.random() * 900);
  return `${cleanPrefix}-${randNum}`;
}

export async function claimOfferPass(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  offer: Offer;
  customerName: string;
  customerPhone: string;
}): Promise<IssuedOfferPass> {
  const { businessId, ownerId, pageSlug, offer, customerName, customerPhone } = params;
  const cleanPhone = normalizeIndianPhone(customerPhone);
  if (!isValid10DigitPhone(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit WhatsApp number.');
  }

  const passDocRef = doc(collection(db, 'businesses', businessId, 'issued_passes'));
  const passCode = generatePassCode(offer.prefixCode || offer.code || 'OFFER');

  const newPass: IssuedOfferPass = {
    id: passDocRef.id,
    businessId,
    pageSlug,
    offerId: offer.id,
    offerTitle: offer.title,
    offerType: offer.offerType || (offer.discountType === 'flat' ? 'flat' : 'percentage'),
    badgeText:
      offer.badgeText ||
      (offer.discountType === 'flat'
        ? `FLAT ₹${offer.discountValue} OFF`
        : `${offer.discountValue}% OFF`),
    conditionText:
      offer.conditionText ||
      (offer.minOrderValue ? `Min order ₹${offer.minOrderValue}` : offer.description || ''),
    passCode,
    customerName: customerName.trim(),
    customerPhone: cleanPhone,
    status: 'ACTIVE',
    createdAt: Date.now(),
    expiryDate: offer.expiryDate || offer.endDate,
  };

  await setDoc(passDocRef, stripUndefined(newPass));
  invalidateReadCache(`issued_passes:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_issued_passes_${businessId}`);

  // Persist locally so customer can revisit their Digital Pass anytime
  saveLocalPass(businessId, newPass);

  // Sync unified CRM lead + module action event (non-blocking)
  if (ownerId && pageSlug) {
    upsertPageLead({
      businessId,
      ownerId,
      pageSlug,
      phone: cleanPhone,
      name: customerName.trim(),
      source: 'offers',
      tags: ['Offers', `Pass: ${passCode}`],
      lastPassCode: passCode,
    }).catch(() => {});
  }

  trackEvent(businessId, 'growth_module_action', {
    moduleKey: 'offers',
    action: 'claim_pass',
    passCode,
    offerId: offer.id,
  }).catch(() => {});

  return newPass;
}

export async function getIssuedPasses(businessId: string): Promise<IssuedOfferPass[]> {
  if (!businessId || !auth?.currentUser) return [];
  return cachedFirestoreRead<IssuedOfferPass[]>({
    cacheKey: `issued_passes:${businessId}`,
    ttlMs: 45_000,
    localStorageKey: `storelly_cache_issued_passes_${businessId}`,
    defaultValue: [],
    context: 'getIssuedPasses',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'issued_passes');
      const snap = await getDocs(query(colRef, limit(250)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as any) } as IssuedOfferPass))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });
}

export async function lookupPassByCode(
  businessId: string,
  codeInput: string
): Promise<IssuedOfferPass[]> {
  const cleaned = codeInput.trim().toUpperCase();
  if (!cleaned) return [];
  const allPasses = await getIssuedPasses(businessId);
  return allPasses.filter((p) => {
    const code = (p.passCode || '').toUpperCase();
    const numericSuffix = code.split('-').pop() || '';
    return (
      code === cleaned ||
      numericSuffix === cleaned ||
      code.includes(cleaned) ||
      p.customerPhone.includes(cleaned.replace(/\D/g, '') || '___')
    );
  });
}

export async function redeemOfferPass(
  businessId: string,
  passId: string,
  context?: { ownerId?: string; pageSlug?: string; customerPhone?: string; customerName?: string; passCode?: string }
): Promise<{ redeemedAt: number }> {
  const redeemedAt = Date.now();
  const passRef = doc(db, 'businesses', businessId, 'issued_passes', passId);
  await updateDoc(passRef, {
    status: 'REDEEMED',
    redeemedAt,
  });

  if (context?.ownerId && context?.pageSlug && context?.customerPhone) {
    upsertPageLead({
      businessId,
      ownerId: context.ownerId,
      pageSlug: context.pageSlug,
      phone: context.customerPhone,
      name: context.customerName,
      source: 'offers',
      tags: ['Offer Redeemed'],
      lastPassCode: context.passCode,
    }).catch(() => {});
  }

  trackEvent(businessId, 'growth_module_redemption', {
    moduleKey: 'offers',
    action: 'redeem_pass',
    passId,
    passCode: context?.passCode,
  }).catch(() => {});

  invalidateReadCache(`issued_passes:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_issued_passes_${businessId}`);
  return { redeemedAt };
}

export async function deleteIssuedPass(businessId: string, passId: string): Promise<void> {
  const passRef = doc(db, 'businesses', businessId, 'issued_passes', passId);
  await deleteDoc(passRef);
  invalidateReadCache(`issued_passes:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_issued_passes_${businessId}`);
}

// =========================================================================
// MODULE 2: ENHANCED REVIEWS (AUDIO/VIDEO/TEXT + FEATURED + MODERATION)
// =========================================================================

export async function submitPublicMediaReview(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  autoApprove?: boolean;
  customerName: string;
  customerPhone?: string;
  cityOrTag?: string;
  rating: number;
  comment: string;
  mediaType: 'text' | 'audio' | 'video';
  mediaUrl?: string;
  mediaPublicId?: string;
  mediaDuration?: number;
}): Promise<Review> {
  const reviewRef = doc(collection(db, 'businesses', params.businessId, 'reviews'));
  const status: Review['status'] = params.autoApprove ? 'published' : 'pending';
  const cleanPhone = params.customerPhone ? normalizeIndianPhone(params.customerPhone) : '';

  const reviewDoc: Review = {
    id: reviewRef.id,
    businessId: params.businessId,
    pageSlug: params.pageSlug,
    customerName: params.customerName.trim(),
    customerPhone: isValid10DigitPhone(cleanPhone) ? cleanPhone : undefined,
    cityOrTag: params.cityOrTag?.trim() || undefined,
    rating: Math.min(5, Math.max(1, Number(params.rating) || 5)),
    comment: params.comment.trim(),
    mediaType: params.mediaType,
    mediaUrl: params.mediaUrl,
    mediaPublicId: params.mediaPublicId,
    mediaDuration: params.mediaDuration,
    isFeatured: false,
    isApproved: status === 'published',
    isVerifiedPurchase: false,
    status,
    createdAt: Date.now(),
  };

  await setDoc(reviewRef, stripUndefined(reviewDoc));
  invalidateReadCache(`reviews:${params.businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${params.businessId}`,
    `storelly_cache_reviews_${params.businessId}`,
    `storelly_store_cache_${params.businessId}`
  );

  if (params.ownerId && params.pageSlug && isValid10DigitPhone(cleanPhone)) {
    upsertPageLead({
      businessId: params.businessId,
      ownerId: params.ownerId,
      pageSlug: params.pageSlug,
      phone: cleanPhone,
      name: params.customerName.trim(),
      source: 'reviews',
      tags: ['Reviews', `${reviewDoc.rating}★ Review`],
    }).catch(() => {});
  }

  trackEvent(params.businessId, 'growth_module_action', {
    moduleKey: 'reviews',
    action: 'submit_review',
    mediaType: params.mediaType,
    rating: reviewDoc.rating,
  }).catch(() => {});

  return reviewDoc;
}

export async function updateReviewModeration(
  businessId: string,
  reviewId: string,
  updates: { status?: 'published' | 'hidden' | 'pending'; isApproved?: boolean; isFeatured?: boolean }
): Promise<void> {
  const ref = doc(db, 'businesses', businessId, 'reviews', reviewId);
  await updateDoc(ref, stripUndefined({ ...updates, updatedAt: Date.now() }));
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_cache_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );
}

export async function deleteReviewWithMedia(
  businessId: string,
  review: Review
): Promise<void> {
  if (review.mediaPublicId || review.mediaUrl) {
    await deleteCloudinaryAsset(
      review.mediaPublicId || review.mediaUrl!,
      'video',
      businessId
    ).catch(() => {});
  }
  const ref = doc(db, 'businesses', businessId, 'reviews', review.id);
  await deleteDoc(ref);
  invalidateReadCache(`reviews:${businessId}`);
  evictLocalCacheKeys(
    `storelly_reviews_cache_${businessId}`,
    `storelly_cache_reviews_${businessId}`,
    `storelly_store_cache_${businessId}`
  );
}

// =========================================================================
// MODULE 3: REEL CODE UNIQUENESS VALIDATOR
// =========================================================================

export function normalizeReelCode(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^#+/, '').toUpperCase().slice(0, 16);
}

export async function checkReelCodeConflict(
  businessId: string,
  rawCode: string,
  excludeItemId?: string
): Promise<{ conflict: boolean; existingTitle?: string; existingType?: string }> {
  const normalized = normalizeReelCode(rawCode);
  if (!normalized) return { conflict: false };

  try {
    const [catalogSnap, bioSnap, affSnap] = await Promise.all([
      getDocs(collection(db, 'businesses', businessId, 'catalog')),
      getDocs(collection(db, 'businesses', businessId, 'biolinks')),
      getDocs(collection(db, 'businesses', businessId, 'affiliate_products')),
    ]);

    for (const d of catalogSnap.docs) {
      if (d.id === excludeItemId) continue;
      const data = d.data() as any;
      if (normalizeReelCode(data.reelCode) === normalized) {
        return { conflict: true, existingTitle: data.name || 'Product', existingType: 'Product / PDF' };
      }
    }

    for (const d of bioSnap.docs) {
      if (d.id === excludeItemId) continue;
      const data = d.data() as any;
      if (normalizeReelCode(data.reelCode) === normalized) {
        return { conflict: true, existingTitle: data.title || 'Bio Link', existingType: 'Bio Link' };
      }
    }

    for (const d of affSnap.docs) {
      if (d.id === excludeItemId) continue;
      const data = d.data() as any;
      if (normalizeReelCode(data.reelCode) === normalized) {
        return { conflict: true, existingTitle: data.title || 'Affiliate Item', existingType: 'Recommendation' };
      }
    }

    return { conflict: false };
  } catch (err) {
    console.warn('Reel code uniqueness check skipped:', err);
    return { conflict: false };
  }
}

// =========================================================================
// MODULE 4: VIP OFFER CLUB LEADS (DEDUPLICATED BY PHONE) & UNIFIED EXPORT
// =========================================================================

export async function joinVipClubLead(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  name: string;
  phone: string;
  source?: string;
  sourceKey?: LeadSourceKey;
  tags?: string[];
  lastReelCode?: string;
}): Promise<{ lead: VipLead; alreadyJoined: boolean }> {
  const cleanPhone = normalizeIndianPhone(params.phone);
  if (!isValid10DigitPhone(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit WhatsApp number.');
  }

  // Deterministic document ID prevents duplicate entries for the same phone number
  // while preserving strict owner-only read/list security rules on leads!
  const deterministicId = `lead_${cleanPhone}`;
  const leadRef = doc(db, 'businesses', params.businessId, 'leads', deterministicId);

  const lead: VipLead = {
    id: deterministicId,
    businessId: params.businessId,
    pageSlug: params.pageSlug,
    name: params.name.trim(),
    phone: cleanPhone,
    source: params.source || 'VIP Club',
    createdAt: Date.now(),
  };

  const resolvedSourceKey: LeadSourceKey =
    params.sourceKey ||
    (String(params.source || '').toLowerCase().includes('stamp')
      ? 'stamp_card'
      : String(params.source || '').toLowerCase().includes('offer')
      ? 'offers'
      : String(params.source || '').toLowerCase().includes('reel')
      ? 'reel_finder'
      : String(params.source || '').toLowerCase().includes('hub')
      ? 'counter_hub'
      : 'vip_club');

  let alreadyJoined = false;
  try {
    await setDoc(leadRef, stripUndefined(lead));
  } catch (err: any) {
    // Firestore rejects overwrite (update) for unauthenticated users if `lead_{phone}` already exists
    if (err?.code === 'permission-denied' || String(err?.message || '').includes('permission')) {
      alreadyJoined = true;
    } else {
      throw err;
    }
  }

  // Also upsert into unified `pages/{slug}/leads/{phone}` collection (non-blocking)
  if (params.ownerId && params.pageSlug) {
    upsertPageLead({
      businessId: params.businessId,
      ownerId: params.ownerId,
      pageSlug: params.pageSlug,
      phone: cleanPhone,
      name: params.name.trim(),
      source: resolvedSourceKey,
      tags: params.tags || [params.source || 'VIP Club'],
      lastReelCode: params.lastReelCode,
    }).catch(() => {});
  }

  if (resolvedSourceKey === 'vip_club') {
    trackEvent(params.businessId, 'growth_module_action', {
      moduleKey: 'vip_club',
      action: 'join_vip_club',
    }).catch(() => {});
  }

  invalidateReadCache(`vip_leads:${params.businessId}`);
  evictLocalCacheKeys(`storelly_cache_vip_leads_${params.businessId}`);
  return { lead, alreadyJoined };
}

export async function getVipLeads(businessId: string): Promise<VipLead[]> {
  if (!businessId || !auth?.currentUser) return [];
  return cachedFirestoreRead<VipLead[]>({
    cacheKey: `vip_leads:${businessId}`,
    ttlMs: 60_000,
    localStorageKey: `storelly_cache_vip_leads_${businessId}`,
    defaultValue: [],
    context: 'getVipLeads',
    fetcher: async () => {
      const colRef = collection(db, 'businesses', businessId, 'leads');
      const snap = await getDocs(query(colRef, limit(300)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as any) } as VipLead))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
  });
}

export async function deleteVipLead(businessId: string, leadId: string): Promise<void> {
  const ref = doc(db, 'businesses', businessId, 'leads', leadId);
  await deleteDoc(ref);
  invalidateReadCache(`vip_leads:${businessId}`);
  evictLocalCacheKeys(`storelly_cache_vip_leads_${businessId}`);
}

// =========================================================================
// MODULE-WISE ANALYTICS AGGREGATOR
// =========================================================================

export async function getGrowthModuleAnalytics(
  business: Pick<BusinessProfile, 'id' | 'slug' | 'ownerId'>
): Promise<GrowthModuleAnalyticsRow[]> {
  const baseMap: Record<GrowthModuleKey, GrowthModuleAnalyticsRow> = {
    offers: {
      moduleKey: 'offers',
      label: 'Offers & Gift Passes',
      routeSuffix: 'offers',
      views: 0,
      qrScans: 0,
      leads: 0,
      actions: 0,
      redemptions: 0,
      conversionRate: 0,
    },
    stamp_card: {
      moduleKey: 'stamp_card',
      label: 'Digital Stamp Card',
      routeSuffix: 'stamp',
      views: 0,
      qrScans: 0,
      leads: 0,
      actions: 0,
      redemptions: 0,
      conversionRate: 0,
    },
    counter_hub: {
      moduleKey: 'counter_hub',
      label: '1-Scan Counter Hub',
      routeSuffix: 'hub',
      views: 0,
      qrScans: 0,
      leads: 0,
      actions: 0,
      redemptions: 0,
      conversionRate: 0,
    },
    reel_finder: {
      moduleKey: 'reel_finder',
      label: 'Reel Code Finder',
      routeSuffix: 'reels',
      views: 0,
      qrScans: 0,
      leads: 0,
      actions: 0,
      redemptions: 0,
      conversionRate: 0,
    },
    vip_club: {
      moduleKey: 'vip_club',
      label: 'VIP Offer Club',
      routeSuffix: 'vip',
      views: 0,
      qrScans: 0,
      leads: 0,
      actions: 0,
      redemptions: 0,
      conversionRate: 0,
    },
    reviews: {
      moduleKey: 'reviews',
      label: 'Customer Reviews Hub',
      routeSuffix: 'reviews',
      views: 0,
      qrScans: 0,
      leads: 0,
      actions: 0,
      redemptions: 0,
      conversionRate: 0,
    },
  };

  return cachedFirestoreRead<GrowthModuleAnalyticsRow[]>({
    cacheKey: `growth_analytics:${business.id}`,
    ttlMs: 60_000,
    defaultValue: GROWTH_MODULES_CATALOG.map(({ key }) => baseMap[key]),
    context: 'getGrowthModuleAnalytics',
    fetcher: async () => {
      try {
        const [eventsSnap, pageLeads, legacyLeads, passes, stampSnap, reviewsSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'businesses', business.id, 'analyticsEvents'),
              orderBy('timestamp', 'desc'),
              limit(400)
            )
          ).catch(() => null),
          getPageLeads(business).catch(() => [] as PageLeadRecord[]),
          getVipLeads(business.id).catch(() => [] as VipLead[]),
          getIssuedPasses(business.id).catch(() => [] as IssuedOfferPass[]),
          getDocs(query(collection(db, 'businesses', business.id, 'stamp_members'), limit(200))).catch(
            () => null
          ),
          getDocs(query(collection(db, 'businesses', business.id, 'reviews'), limit(200))).catch(
            () => null
          ),
        ]);

    // 1. Aggregate analyticsEvents per moduleKey
    if (eventsSnap) {
      eventsSnap.docs.forEach((d) => {
        const ev = d.data() as any;
        const type = String(ev.eventType || '');
        const meta = ev.metadata || {};
        const key = (meta.moduleKey || meta.module) as GrowthModuleKey | undefined;

        if (key && baseMap[key]) {
          if (type === 'growth_module_view') baseMap[key].views += 1;
          else if (type === 'growth_module_qr_scan') baseMap[key].qrScans += 1;
          else if (type === 'growth_module_action') baseMap[key].actions += 1;
          else if (type === 'growth_module_redemption') baseMap[key].redemptions += 1;
        } else if (type === 'review_view') {
          baseMap.reviews.views += 1;
        } else if (type === 'review_submitted') {
          baseMap.reviews.actions += 1;
        }
      });
    }

    // 2. Count unique leads captured per module across unified + legacy collections
    const phoneSets: Record<GrowthModuleKey, Set<string>> = {
      offers: new Set(),
      stamp_card: new Set(),
      counter_hub: new Set(),
      reel_finder: new Set(),
      vip_club: new Set(),
      reviews: new Set(),
    };

    pageLeads.forEach((l) => {
      const phone = normalizeIndianPhone(l.phone);
      if (!phone) return;
      const sources = Array.isArray(l.sources) && l.sources.length > 0 ? l.sources : [l.source];
      sources.forEach((s) => {
        if (s in phoneSets) {
          phoneSets[s as GrowthModuleKey].add(phone);
        }
      });
    });

    legacyLeads.forEach((l) => {
      const phone = normalizeIndianPhone(l.phone);
      if (!phone) return;
      const src = String(l.source || '').toLowerCase();
      if (src.includes('stamp')) phoneSets.stamp_card.add(phone);
      else if (src.includes('offer')) phoneSets.offers.add(phone);
      else if (src.includes('reel')) phoneSets.reel_finder.add(phone);
      else if (src.includes('hub')) phoneSets.counter_hub.add(phone);
      else phoneSets.vip_club.add(phone);
    });

    let redeemedPasses = 0;
    passes.forEach((p) => {
      const phone = normalizeIndianPhone(p.customerPhone);
      if (phone) phoneSets.offers.add(phone);
      if (p.status === 'REDEEMED') redeemedPasses += 1;
    });

    let totalStampActions = 0;
    let totalStampRedemptions = 0;
    if (stampSnap) {
      stampSnap.docs.forEach((d) => {
        const s = d.data() as any;
        const phone = normalizeIndianPhone(s.phone || d.id);
        if (phone) phoneSets.stamp_card.add(phone);
        totalStampActions += Number(s.stampCount || 0) + Number(s.totalRewardsRedeemed || 0);
        totalStampRedemptions += Number(s.totalRewardsRedeemed || 0);
      });
    }

    const totalReviewsCount = reviewsSnap ? reviewsSnap.size : 0;

    // Reconcile floor counts from persistent collections so historical activity is never 0
    baseMap.offers.actions = Math.max(baseMap.offers.actions, passes.length);
    baseMap.offers.redemptions = Math.max(baseMap.offers.redemptions, redeemedPasses);
    baseMap.stamp_card.actions = Math.max(baseMap.stamp_card.actions, totalStampActions);
    baseMap.stamp_card.redemptions = Math.max(baseMap.stamp_card.redemptions, totalStampRedemptions);
    baseMap.reviews.actions = Math.max(baseMap.reviews.actions, totalReviewsCount);
    baseMap.vip_club.actions = Math.max(baseMap.vip_club.actions, phoneSets.vip_club.size);

    GROWTH_MODULES_CATALOG.forEach(({ key }) => {
      const row = baseMap[key];
      row.leads = phoneSets[key].size;
      row.conversionRate =
        row.views > 0 ? Math.min(100, Number(((row.actions / row.views) * 100).toFixed(1))) : 0;
    });
      } catch (err) {
        console.warn('Error aggregating growth module analytics:', err);
      }

      return GROWTH_MODULES_CATALOG.map(({ key }) => baseMap[key]);
    },
  });
}

