import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import {
  CustomForm,
  CustomFormField,
  CustomFormSubmission,
  IssuedMembership,
  MembershipPlan,
  RateCardItem,
} from '../types';
import {
  OperationType,
  generateSlug,
  handleFirestoreError,
  sanitizeForFirestore,
} from './firebaseService';
import {
  isValid10DigitPhone,
  normalizeIndianPhone,
  upsertPageLead,
} from './growthModulesService';
import {
  cachedFirestoreRead,
  invalidateReadCache,
} from '../utils/firestoreQuotaGuard';

export const MEMBERSHIP_CHECKIN_COOLDOWN_MS = 2 * 60 * 60 * 1000; // 2 hours
const LOCAL_MEMBERSHIPS_PREFIX = 'pagebee_issued_memberships_';

export function getSavedLocalMemberships(businessId: string): IssuedMembership[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_MEMBERSHIPS_PREFIX}${businessId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalMembership(
  businessId: string,
  membership: IssuedMembership
): IssuedMembership[] {
  const existing = getSavedLocalMemberships(businessId).filter(
    (m) => m.id !== membership.id && m.passCode !== membership.passCode
  );
  const next = [membership, ...existing].slice(0, 20);
  try {
    localStorage.setItem(`${LOCAL_MEMBERSHIPS_PREFIX}${businessId}`, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function generateMembershipPassCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MEM-${suffix}`;
}

export function formatValidityLabel(validityDays: number): string {
  if (!validityDays || validityDays <= 0) return 'Lifetime';
  if (validityDays === 30) return '30 Days (1 Month)';
  if (validityDays === 90) return '90 Days (3 Months)';
  if (validityDays === 180) return '180 Days (6 Months)';
  if (validityDays === 365) return '365 Days (1 Year)';
  return `${validityDays} Days`;
}

export function isMembershipExpired(membership: Pick<IssuedMembership, 'validityDays' | 'expiresAt'>): boolean {
  if (!membership.validityDays || membership.validityDays <= 0 || !membership.expiresAt) {
    return false;
  }
  return Date.now() > membership.expiresAt;
}

// =========================================================================
// MODULE 1: SERVICE & MEMBERSHIP PLANS + QR CHECK-IN
// =========================================================================

export async function listMembershipPlans(
  businessId: string,
  activeOnly = false
): Promise<MembershipPlan[]> {
  if (!businessId) return [];
  const cacheKey = `membership_plans:${businessId}:${activeOnly ? 'active' : 'all'}`;
  return cachedFirestoreRead<MembershipPlan[]>({
    cacheKey,
    ttlMs: 45_000,
    localStorageKey: `pagebee_cache_${cacheKey}`,
    defaultValue: [],
    context: 'listMembershipPlans',
    fetcher: async () => {
      const path = `businesses/${businessId}/membership_plans`;
      try {
        const colRef = collection(db, 'businesses', businessId, 'membership_plans');
        const q = activeOnly
          ? query(colRef, where('isActive', '==', true), limit(100))
          : query(colRef, limit(100));
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) } as MembershipPlan))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
  });
}

export async function saveMembershipPlan(
  businessId: string,
  plan: Partial<MembershipPlan> & {
    title: string;
    price: number;
    validityDays: number;
    totalVisits: number;
    isActive: boolean;
  }
): Promise<MembershipPlan> {
  const now = Date.now();
  const isEdit = Boolean(plan.id);
  const colRef = collection(db, 'businesses', businessId, 'membership_plans');
  const docRef = isEdit ? doc(colRef, plan.id!) : doc(colRef);
  const path = `businesses/${businessId}/membership_plans/${docRef.id}`;

  const payload: MembershipPlan = {
    id: docRef.id,
    businessId,
    ownerId: auth?.currentUser?.uid || plan.ownerId,
    title: plan.title.trim().slice(0, 100),
    description: plan.description?.trim().slice(0, 400) || '',
    price: Math.max(0, Number(plan.price) || 0),
    validityDays: Math.max(0, Math.round(Number(plan.validityDays) || 0)),
    totalVisits: Math.max(1, Math.round(Number(plan.totalVisits) || 1)),
    isActive: Boolean(plan.isActive),
    createdAt: plan.createdAt || now,
    updatedAt: now,
  };

  try {
    await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
    invalidateReadCache(`membership_plans:${businessId}`);
    return payload;
  } catch (err) {
    handleFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMembershipPlan(
  businessId: string,
  planId: string
): Promise<void> {
  const path = `businesses/${businessId}/membership_plans/${planId}`;
  try {
    await deleteDoc(doc(db, 'businesses', businessId, 'membership_plans', planId));
    invalidateReadCache(`membership_plans:${businessId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function issueMembershipPass(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  plan: MembershipPlan;
  customerName: string;
  customerPhone: string;
  paymentMethod?: 'upi' | 'whatsapp' | 'counter';
}): Promise<IssuedMembership> {
  const { businessId, ownerId, pageSlug, plan, customerName, customerPhone, paymentMethod } = params;
  const cleanPhone = normalizeIndianPhone(customerPhone);
  if (!isValid10DigitPhone(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit WhatsApp number.');
  }
  const cleanName = customerName.trim();
  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }

  const now = Date.now();
  const expiresAt =
    plan.validityDays && plan.validityDays > 0
      ? now + plan.validityDays * 24 * 60 * 60 * 1000
      : undefined;

  const colRef = collection(db, 'businesses', businessId, 'issued_memberships');
  const passRef = doc(colRef);
  const passCode = generateMembershipPassCode();
  const path = `businesses/${businessId}/issued_memberships/${passRef.id}`;

  const issued: IssuedMembership = {
    id: passRef.id,
    businessId,
    pageSlug,
    planId: plan.id,
    planTitle: plan.title,
    passCode,
    customerName: cleanName.slice(0, 80),
    customerPhone: cleanPhone,
    pricePaid: Math.max(0, Number(plan.price) || 0),
    validityDays: plan.validityDays,
    totalVisits: Math.max(1, Number(plan.totalVisits) || 1),
    remainingVisits: Math.max(1, Number(plan.totalVisits) || 1),
    paymentMethod: paymentMethod || 'whatsapp',
    status: 'active',
    expiresAt,
    checkInCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(passRef, sanitizeForFirestore(issued));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  invalidateReadCache(`issued_memberships:${businessId}`);
  saveLocalMembership(businessId, issued);

  if (ownerId && pageSlug) {
    upsertPageLead({
      businessId,
      ownerId,
      pageSlug,
      phone: cleanPhone,
      name: cleanName,
      source: 'membership_pass',
      tags: ['Membership Pass', plan.title.slice(0, 32), passCode],
      lastPassCode: passCode,
    }).catch(() => {});
  }

  return issued;
}

export async function listIssuedMemberships(
  businessId: string
): Promise<IssuedMembership[]> {
  if (!businessId || !auth?.currentUser) return [];
  const cacheKey = `issued_memberships:${businessId}`;
  return cachedFirestoreRead<IssuedMembership[]>({
    cacheKey,
    ttlMs: 30_000,
    localStorageKey: `pagebee_cache_${cacheKey}`,
    defaultValue: [],
    context: 'listIssuedMemberships',
    fetcher: async () => {
      const path = `businesses/${businessId}/issued_memberships`;
      try {
        const snap = await getDocs(
          query(collection(db, 'businesses', businessId, 'issued_memberships'), limit(300))
        );
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) } as IssuedMembership))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
  });
}

export async function lookupMembershipPass(
  businessId: string,
  searchInput: string
): Promise<IssuedMembership[]> {
  const raw = searchInput.trim();
  if (!raw) return [];
  const upper = raw.toUpperCase();
  const digits = raw.replace(/\D/g, '');
  const list = await listIssuedMemberships(businessId);
  return list.filter((m) => {
    const code = (m.passCode || '').toUpperCase();
    const suffix = code.replace(/^MEM-/, '');
    if (code === upper || suffix === upper || code.includes(upper)) return true;
    if (digits.length >= 4 && m.customerPhone.includes(digits)) return true;
    if (m.customerName.toLowerCase().includes(raw.toLowerCase())) return true;
    return false;
  });
}

export async function checkInMembershipPass(
  businessId: string,
  membershipId: string
): Promise<IssuedMembership> {
  const passRef = doc(db, 'businesses', businessId, 'issued_memberships', membershipId);
  const path = `businesses/${businessId}/issued_memberships/${membershipId}`;

  try {
    const updated = await runTransaction(db, async (tx) => {
      const snap = await tx.get(passRef);
      if (!snap.exists()) {
        throw new Error('Membership pass not found.');
      }
      const data = { id: snap.id, ...(snap.data() as any) } as IssuedMembership;
      const now = Date.now();

      if (data.status === 'expired' || isMembershipExpired(data)) {
        throw new Error('This membership pass has expired and cannot be checked in.');
      }

      if ((data.remainingVisits ?? 0) <= 0 || data.status === 'completed') {
        throw new Error('No visits remaining on this membership pass.');
      }

      if (data.lastCheckedInAt && now - data.lastCheckedInAt < MEMBERSHIP_CHECKIN_COOLDOWN_MS) {
        const minsLeft = Math.ceil(
          (MEMBERSHIP_CHECKIN_COOLDOWN_MS - (now - data.lastCheckedInAt)) / 60_000
        );
        const hrs = Math.floor(minsLeft / 60);
        const mins = minsLeft % 60;
        const waitStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} min`;
        throw new Error(
          `Duplicate check-in blocked: this pass was checked in recently. Please wait ${waitStr} before the next check-in.`
        );
      }

      const nextRemaining = Math.max(0, Number(data.remainingVisits) - 1);
      const nextStatus: IssuedMembership['status'] = nextRemaining === 0 ? 'completed' : 'active';
      const nextCheckInCount = (Number(data.checkInCount) || 0) + 1;

      const patch = {
        remainingVisits: nextRemaining,
        status: nextStatus,
        lastCheckedInAt: now,
        checkInCount: nextCheckInCount,
        updatedAt: now,
      };
      tx.update(passRef, patch);

      return {
        ...data,
        ...patch,
      };
    });

    invalidateReadCache(`issued_memberships:${businessId}`);
    return updated;
  } catch (err: any) {
    // Preserve friendly business-rule validation errors cleanly
    const msg = String(err?.message || '');
    if (
      msg.includes('Duplicate check-in blocked') ||
      msg.includes('expired') ||
      msg.includes('No visits remaining') ||
      msg.includes('not found')
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteIssuedMembership(
  businessId: string,
  membershipId: string
): Promise<void> {
  const path = `businesses/${businessId}/issued_memberships/${membershipId}`;
  try {
    await deleteDoc(doc(db, 'businesses', businessId, 'issued_memberships', membershipId));
    invalidateReadCache(`issued_memberships:${businessId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =========================================================================
// MODULE 2: CUSTOM ENQUIRY & COLLAB FORM BUILDER
// =========================================================================

export async function listCustomForms(
  businessId: string,
  activeOnly = false
): Promise<CustomForm[]> {
  if (!businessId) return [];
  const cacheKey = `custom_forms:${businessId}:${activeOnly ? 'active' : 'all'}`;
  return cachedFirestoreRead<CustomForm[]>({
    cacheKey,
    ttlMs: 45_000,
    localStorageKey: `pagebee_cache_${cacheKey}`,
    defaultValue: [],
    context: 'listCustomForms',
    fetcher: async () => {
      const path = `businesses/${businessId}/custom_forms`;
      try {
        const colRef = collection(db, 'businesses', businessId, 'custom_forms');
        const q = activeOnly
          ? query(colRef, where('isActive', '==', true), limit(100))
          : query(colRef, limit(100));
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) } as CustomForm))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
  });
}

export async function getCustomFormBySlug(
  businessId: string,
  formSlug?: string | null
): Promise<CustomForm | null> {
  const forms = await listCustomForms(businessId, true);
  if (forms.length === 0) return null;
  if (!formSlug) return forms[0];
  const normalizedTarget = formSlug.trim().toLowerCase();
  return (
    forms.find((f) => (f.formSlug || '').toLowerCase() === normalizedTarget) ||
    forms.find((f) => f.id === formSlug) ||
    null
  );
}

export async function saveCustomForm(
  businessId: string,
  form: Partial<CustomForm> & {
    title: string;
    formSlug?: string;
    fields: CustomFormField[];
    isActive: boolean;
  }
): Promise<CustomForm> {
  const now = Date.now();
  const isEdit = Boolean(form.id);
  const colRef = collection(db, 'businesses', businessId, 'custom_forms');
  const docRef = isEdit ? doc(colRef, form.id!) : doc(colRef);
  const path = `businesses/${businessId}/custom_forms/${docRef.id}`;

  const rawSlug = form.formSlug?.trim() || form.title;
  const cleanSlug =
    generateSlug(rawSlug).slice(0, 60) || `form-${docRef.id.slice(0, 6).toLowerCase()}`;

  const cleanedFields: CustomFormField[] = (form.fields || []).map((f, idx) => ({
    id: f.id || `field_${idx + 1}_${Date.now()}`,
    label: String(f.label || `Field ${idx + 1}`).trim().slice(0, 80),
    type: f.type,
    placeholder: f.placeholder ? String(f.placeholder).trim().slice(0, 120) : undefined,
    required: Boolean(f.required),
    options:
      f.type === 'dropdown_select'
        ? (f.options || []).map((o) => String(o || '').trim()).filter(Boolean).slice(0, 40)
        : undefined,
  }));

  const payload: CustomForm = {
    id: docRef.id,
    businessId,
    ownerId: auth?.currentUser?.uid || form.ownerId,
    title: form.title.trim().slice(0, 100),
    formSlug: cleanSlug,
    description: form.description?.trim().slice(0, 400) || '',
    submitButtonText: form.submitButtonText?.trim().slice(0, 50) || 'Submit Enquiry',
    fields: cleanedFields,
    isActive: Boolean(form.isActive),
    submissionCount: form.submissionCount ?? 0,
    createdAt: form.createdAt || now,
    updatedAt: now,
  };

  try {
    await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
    invalidateReadCache(`custom_forms:${businessId}`);
    return payload;
  } catch (err) {
    handleFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function duplicateCustomForm(
  businessId: string,
  source: CustomForm
): Promise<CustomForm> {
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  return saveCustomForm(businessId, {
    title: `${source.title} (Copy)`,
    formSlug: `${source.formSlug}-${randomSuffix}`,
    description: source.description,
    submitButtonText: source.submitButtonText,
    fields: source.fields.map((f) => ({ ...f })),
    isActive: false,
  });
}

export async function deleteCustomForm(
  businessId: string,
  formId: string
): Promise<void> {
  const path = `businesses/${businessId}/custom_forms/${formId}`;
  try {
    await deleteDoc(doc(db, 'businesses', businessId, 'custom_forms', formId));
    invalidateReadCache(`custom_forms:${businessId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function submitCustomFormResponse(params: {
  businessId: string;
  ownerId?: string;
  pageSlug?: string;
  form: CustomForm;
  answers: Record<string, string>;
  submitterName?: string;
  submitterPhone?: string;
}): Promise<CustomFormSubmission> {
  const { businessId, ownerId, pageSlug, form, answers } = params;

  // Derive name and phone cleanly from explicit props or matching form fields
  let derivedName = (params.submitterName || '').trim();
  let derivedPhone = (params.submitterPhone || '').trim();

  if (!derivedPhone) {
    const phoneField = form.fields.find((f) => f.type === 'whatsapp_phone');
    if (phoneField && answers[phoneField.id]) {
      derivedPhone = answers[phoneField.id];
    }
  }
  if (!derivedName) {
    const nameField =
      form.fields.find(
        (f) => f.type === 'short_text' && /name|brand|client|company/i.test(f.label)
      ) || form.fields.find((f) => f.type === 'short_text');
    if (nameField && answers[nameField.id]) {
      derivedName = answers[nameField.id];
    }
  }

  const cleanPhone = normalizeIndianPhone(derivedPhone);
  if (!isValid10DigitPhone(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit WhatsApp number.');
  }

  const safeName = (derivedName || 'Form Enquiry').trim().slice(0, 80) || 'Form Enquiry';

  const colRef = collection(db, 'businesses', businessId, 'form_submissions');
  const subRef = doc(colRef);
  const path = `businesses/${businessId}/form_submissions/${subRef.id}`;

  const sanitizedAnswers: Record<string, string> = {};
  for (const field of form.fields) {
    const val = answers[field.id];
    if (val !== undefined && val !== null) {
      sanitizedAnswers[field.label] = String(val).trim().slice(0, 1500);
    }
  }

  const submission: CustomFormSubmission = {
    id: subRef.id,
    businessId,
    formId: form.id,
    formSlug: form.formSlug,
    formTitle: form.title,
    submitterName: safeName,
    submitterPhone: cleanPhone,
    answers: sanitizedAnswers,
    createdAt: Date.now(),
  };

  try {
    await setDoc(subRef, sanitizeForFirestore(submission));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  invalidateReadCache(`form_submissions:${businessId}`);

  if (ownerId && pageSlug) {
    upsertPageLead({
      businessId,
      ownerId,
      pageSlug,
      phone: cleanPhone,
      name: safeName,
      source: 'custom_form',
      tags: ['Custom Form', form.title.slice(0, 32)],
    }).catch(() => {});
  }

  return submission;
}

export async function listFormSubmissions(
  businessId: string,
  formId?: string
): Promise<CustomFormSubmission[]> {
  if (!businessId || !auth?.currentUser) return [];
  const cacheKey = `form_submissions:${businessId}:${formId || 'all'}`;
  return cachedFirestoreRead<CustomFormSubmission[]>({
    cacheKey,
    ttlMs: 30_000,
    localStorageKey: `pagebee_cache_${cacheKey}`,
    defaultValue: [],
    context: 'listFormSubmissions',
    fetcher: async () => {
      const path = `businesses/${businessId}/form_submissions`;
      try {
        const colRef = collection(db, 'businesses', businessId, 'form_submissions');
        const q = formId
          ? query(colRef, where('formId', '==', formId), limit(300))
          : query(colRef, limit(300));
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) } as CustomFormSubmission))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
  });
}

export async function deleteFormSubmission(
  businessId: string,
  submissionId: string
): Promise<void> {
  const path = `businesses/${businessId}/form_submissions/${submissionId}`;
  try {
    await deleteDoc(doc(db, 'businesses', businessId, 'form_submissions', submissionId));
    invalidateReadCache(`form_submissions:${businessId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =========================================================================
// MODULE 3: DIGITAL RATE CARD & PRICE LIST
// =========================================================================

export async function listRateCardItems(
  businessId: string,
  availableOnly = false
): Promise<RateCardItem[]> {
  if (!businessId) return [];
  const cacheKey = `rate_card_items:${businessId}:${availableOnly ? 'available' : 'all'}`;
  return cachedFirestoreRead<RateCardItem[]>({
    cacheKey,
    ttlMs: 45_000,
    localStorageKey: `pagebee_cache_${cacheKey}`,
    defaultValue: [],
    context: 'listRateCardItems',
    fetcher: async () => {
      const path = `businesses/${businessId}/rate_card_items`;
      try {
        const colRef = collection(db, 'businesses', businessId, 'rate_card_items');
        const q = availableOnly
          ? query(colRef, where('isAvailable', '==', true), limit(250))
          : query(colRef, limit(250));
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) } as RateCardItem))
          .sort(
            (a, b) =>
              (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
              (a.createdAt || 0) - (b.createdAt || 0)
          );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
  });
}

export async function saveRateCardItem(
  businessId: string,
  item: Partial<RateCardItem> & {
    title: string;
    section: string;
    price: number;
    isAvailable: boolean;
  }
): Promise<RateCardItem> {
  const now = Date.now();
  const isEdit = Boolean(item.id);
  const colRef = collection(db, 'businesses', businessId, 'rate_card_items');
  const docRef = isEdit ? doc(colRef, item.id!) : doc(colRef);
  const path = `businesses/${businessId}/rate_card_items/${docRef.id}`;

  const payload: RateCardItem = {
    id: docRef.id,
    businessId,
    ownerId: auth?.currentUser?.uid || item.ownerId,
    title: item.title.trim().slice(0, 120),
    section: (item.section || 'General').trim().slice(0, 60) || 'General',
    price: Math.max(0, Number(item.price) || 0),
    durationOrNote: item.durationOrNote?.trim().slice(0, 140) || '',
    isAvailable: Boolean(item.isAvailable),
    sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : now,
    createdAt: item.createdAt || now,
    updatedAt: now,
  };

  try {
    await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
    invalidateReadCache(`rate_card_items:${businessId}`);
    return payload;
  } catch (err) {
    handleFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function reorderRateCardItems(
  businessId: string,
  items: RateCardItem[]
): Promise<void> {
  const path = `businesses/${businessId}/rate_card_items`;
  try {
    const batch = writeBatch(db);
    const now = Date.now();
    items.forEach((item, index) => {
      const ref = doc(db, 'businesses', businessId, 'rate_card_items', item.id);
      batch.update(ref, { sortOrder: index + 1, updatedAt: now });
    });
    await batch.commit();
    invalidateReadCache(`rate_card_items:${businessId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRateCardItem(
  businessId: string,
  itemId: string
): Promise<void> {
  const path = `businesses/${businessId}/rate_card_items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'businesses', businessId, 'rate_card_items', itemId));
    invalidateReadCache(`rate_card_items:${businessId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
