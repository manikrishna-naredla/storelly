import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  IssuedOfferPass,
  Offer,
  Review,
  VipLead,
} from '../types';
import { deleteCloudinaryAsset } from './cloudinary';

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
  const cleanPrefix = (prefix || 'PASS')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8) || 'PASS';
  const randNum = Math.floor(100 + Math.random() * 900);
  return `${cleanPrefix}-${randNum}`;
}

export async function claimOfferPass(params: {
  businessId: string;
  pageSlug?: string;
  offer: Offer;
  customerName: string;
  customerPhone: string;
}): Promise<IssuedOfferPass> {
  const { businessId, pageSlug, offer, customerName, customerPhone } = params;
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

  // Persist locally so customer can revisit their Digital Pass anytime
  saveLocalPass(businessId, newPass);

  return newPass;
}

export async function getIssuedPasses(businessId: string): Promise<IssuedOfferPass[]> {
  try {
    const colRef = collection(db, 'businesses', businessId, 'issued_passes');
    const snap = await getDocs(colRef);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as IssuedOfferPass));
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (err) {
    console.error('Error loading issued passes:', err);
    return [];
  }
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
  passId: string
): Promise<{ redeemedAt: number }> {
  const redeemedAt = Date.now();
  const passRef = doc(db, 'businesses', businessId, 'issued_passes', passId);
  await updateDoc(passRef, {
    status: 'REDEEMED',
    redeemedAt,
  });
  return { redeemedAt };
}

export async function deleteIssuedPass(businessId: string, passId: string): Promise<void> {
  const passRef = doc(db, 'businesses', businessId, 'issued_passes', passId);
  await deleteDoc(passRef);
}

// =========================================================================
// MODULE 2: ENHANCED REVIEWS (AUDIO/VIDEO/TEXT + FEATURED + MODERATION)
// =========================================================================

export async function submitPublicMediaReview(params: {
  businessId: string;
  pageSlug?: string;
  autoApprove?: boolean;
  customerName: string;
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

  const reviewDoc: Review = {
    id: reviewRef.id,
    businessId: params.businessId,
    pageSlug: params.pageSlug,
    customerName: params.customerName.trim(),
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
  return reviewDoc;
}

export async function updateReviewModeration(
  businessId: string,
  reviewId: string,
  updates: { status?: 'published' | 'hidden' | 'pending'; isApproved?: boolean; isFeatured?: boolean }
): Promise<void> {
  const ref = doc(db, 'businesses', businessId, 'reviews', reviewId);
  await updateDoc(ref, stripUndefined({ ...updates, updatedAt: Date.now() }));
}

export async function deleteReviewWithMedia(
  businessId: string,
  review: Review
): Promise<void> {
  if (review.mediaPublicId || review.mediaUrl) {
    await deleteCloudinaryAsset(
      review.mediaPublicId || review.mediaUrl!,
      'video'
    ).catch(() => {});
  }
  const ref = doc(db, 'businesses', businessId, 'reviews', review.id);
  await deleteDoc(ref);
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
  pageSlug?: string;
  name: string;
  phone: string;
  source?: string;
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

  try {
    await setDoc(leadRef, stripUndefined(lead));
    return { lead, alreadyJoined: false };
  } catch (err: any) {
    // Firestore rejects overwrite (update) for unauthenticated users if `lead_{phone}` already exists
    if (err?.code === 'permission-denied' || String(err?.message || '').includes('permission')) {
      return { lead, alreadyJoined: true };
    }
    throw err;
  }
}

export async function getVipLeads(businessId: string): Promise<VipLead[]> {
  try {
    const colRef = collection(db, 'businesses', businessId, 'leads');
    const q = query(colRef, where('businessId', '==', businessId));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as VipLead));
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (err) {
    console.error('Error loading VIP leads:', err);
    return [];
  }
}

export async function deleteVipLead(businessId: string, leadId: string): Promise<void> {
  const ref = doc(db, 'businesses', businessId, 'leads', leadId);
  await deleteDoc(ref);
}
