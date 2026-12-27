import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { deleteBusiness } from './firebaseService';
import { BusinessProfile, Order, Booking, Review, Customer, CatalogItem } from '../types';
import {
  PlatformPricingPlan,
  PlatformPricingCMS,
  PlatformPaymentTransaction,
  PlatformAuditLog,
  PlatformSupportTicket,
  PlatformAnnouncement,
  PlatformGlobalSettings,
  PlatformClientBrand,
  PlatformBrandingConfig,
  PlatformSeoConfig,
  PlatformLandingHeroConfig,
  PlatformLandingBrandItem,
  PlatformLandingCMSConfig,
  PlatformCustomDomainMapping,
  PlatformCustomDomainsConfig,
} from '../types/admin';
import {
  DEFAULT_BRANDING_CONFIG,
  setCachedBranding,
} from '../utils/branding';

// Whitelisted default Super Admin emails for secure authorization
export const AUTHORIZED_ADMIN_EMAILS = [
  'localride369@gmail.com',
  'maninaredla218@gmail.com',
  'nani@storelly.in',
  'admin@storelly.com',
  'superadmin@storelly.com',
];

export const DEFAULT_PRICING_CMS: PlatformPricingCMS = {
  badge: 'Transparent Pricing',
  title: 'Start Free. Upgrade When You Grow.',
  subtitle: 'Start free, upgrade as your business grows. No hidden fees.',
  footerNote: 'Same simple pricing for vendors and creators.',
};

export const DEFAULT_PRICING_PLANS: PlatformPricingPlan[] = [
  {
    id: 'plan_free',
    name: 'FREE',
    tagline: 'Get started without upfront cost.',
    currency: '₹',
    monthlyPrice: 0,
    yearlyPrice: 0,
    billingCycle: '',
    badge: '',
    isRecommended: false,
    trialDays: 0,
    isActive: true,
    order: 1,
    ctaText: 'Start Free',
    ctaAction: 'signup',
    features: [
      'Store link',
      'Basic storefront',
      'Limited products',
      'QR code',
      'WhatsApp orders',
      'UPI payments',
    ],
    limits: {
      catalogueItems: 10,
      monthlyOrders: 100,
      customerRecords: 200,
      hasCustomDomain: false,
      hasAiPromotions: false,
      hasDigitalCard: true,
    },
  },
  {
    id: 'plan_pro',
    name: 'PRO',
    tagline: 'Everything you need to grow.',
    currency: '₹',
    monthlyPrice: 99,
    yearlyPrice: 999,
    billingCycle: '/ month',
    badge: 'Recommended',
    isRecommended: true,
    trialDays: 14,
    isActive: true,
    order: 2,
    ctaText: 'Get Started',
    ctaAction: 'signup',
    features: [
      'More products',
      'Advanced storefront features',
      'Digital products',
      'Booking',
      'Link hub',
      'Analytics',
      'Priority support',
    ],
    limits: {
      catalogueItems: 9999,
      monthlyOrders: 99999,
      customerRecords: 50000,
      hasCustomDomain: true,
      hasAiPromotions: true,
      hasDigitalCard: true,
    },
  },
];

export function isUserAuthorizedAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return AUTHORIZED_ADMIN_EMAILS.includes(normalized);
}

export async function verifyAdminInFirestore(email: string | null | undefined, uid?: string | null): Promise<boolean> {
  if (!email && !uid) return false;
  const normalized = email?.trim().toLowerCase();

  // 1. If user is currently signed in, check Firebase Auth custom claims
  if (auth.currentUser) {
    try {
      const tokenRes = await auth.currentUser.getIdTokenResult();
      if (tokenRes.claims.admin === true || tokenRes.claims.masterAdmin === true) {
        return true;
      }
    } catch (e) {
      console.warn('Could not read user claims:', e);
    }
  }

  // 2. Authoritative check in Firestore /admins/{uid}
  const targetUid = uid || auth.currentUser?.uid;
  if (targetUid) {
    try {
      const snap = await getDoc(doc(db, 'admins', targetUid));
      if (snap.exists() && snap.data()?.isActive !== false) {
        return true;
      }
    } catch (err) {
      // ignore
    }
  }

  // 3. Authoritative check in Firestore /admins/{email}
  if (normalized) {
    try {
      const snap = await getDoc(doc(db, 'admins', normalized));
      if (snap.exists() && snap.data()?.isActive !== false) {
        return true;
      }
    } catch (err) {
      // ignore
    }
  }

  // 4. Fallback check for whitelisted super admin email
  if (normalized && isUserAuthorizedAdmin(normalized)) {
    return true;
  }

  return false;
}

// Fetch all businesses across platform - Firestore is authoritative
export async function adminGetAllBusinesses(): Promise<BusinessProfile[]> {
  const snap = await getDocs(collection(db, 'businesses'));
  const list = snap.docs
    .map((d) => ({ ...d.data(), id: d.id } as BusinessProfile))
    .filter((b) => b.status !== 'deleted');
  localStorage.setItem('storelly_admin_all_biz', JSON.stringify(list));
  return list;
}

// Admin update business status / plan / verification
export async function adminUpdateBusiness(businessId: string, updates: Partial<BusinessProfile>): Promise<void> {
  const docRef = doc(db, 'businesses', businessId);
  const updatedAt = Date.now();
  await updateDoc(docRef, { ...updates, updatedAt });

  // Synchronize admin cache with updated business
  try {
    const cached = localStorage.getItem('storelly_admin_all_biz');
    if (cached) {
      const parsed: BusinessProfile[] = JSON.parse(cached);
      const updatedList = parsed.map((b) => (b.id === businessId ? { ...b, ...updates, updatedAt } : b));
      localStorage.setItem('storelly_admin_all_biz', JSON.stringify(updatedList));
    }
  } catch {}

  // Synchronize local businesses cache
  try {
    const localRaw = localStorage.getItem('storelly_cached_businesses');
    if (localRaw) {
      const parsed: BusinessProfile[] = JSON.parse(localRaw);
      const updatedList = parsed.map((b) => (b.id === businessId ? { ...b, ...updates, updatedAt } : b));
      localStorage.setItem('storelly_cached_businesses', JSON.stringify(updatedList));
    }
  } catch {}
}

// Admin permanently delete business from Firestore and all caches
export async function adminDeleteBusiness(businessId: string): Promise<void> {
  // Execute thorough deletion across Firestore documents and subcollections
  await deleteBusiness(businessId);

  // Clean all admin and local caches
  try {
    const cached = localStorage.getItem('storelly_admin_all_biz');
    if (cached) {
      const parsed: BusinessProfile[] = JSON.parse(cached);
      const filtered = parsed.filter((b) => b.id !== businessId);
      localStorage.setItem('storelly_admin_all_biz', JSON.stringify(filtered));
    }
  } catch {}

  try {
    const localRaw = localStorage.getItem('storelly_cached_businesses');
    if (localRaw) {
      const parsed: BusinessProfile[] = JSON.parse(localRaw);
      const filtered = parsed.filter((b) => b.id !== businessId);
      localStorage.setItem('storelly_cached_businesses', JSON.stringify(filtered));
    }
  } catch {}

  // Notify components across window
  window.dispatchEvent(new CustomEvent('storelly_business_deleted', { detail: { businessId } }));
}

// Fetch all platform orders across all businesses
export async function adminGetAllOrders(preloadedBusinesses?: BusinessProfile[]): Promise<{ order: Order; businessName: string }[]> {
  const businesses = preloadedBusinesses || (await adminGetAllBusinesses());
  const allOrders: { order: Order; businessName: string }[] = [];

  await Promise.all(
    businesses.map(async (biz) => {
      try {
        const snap = await getDocs(collection(db, 'businesses', biz.id, 'orders'));
        snap.docs.forEach((d) => {
          allOrders.push({ order: d.data() as Order, businessName: biz.name });
        });
      } catch {}
    })
  );
  return allOrders;
}

// Fetch all platform bookings
export async function adminGetAllBookings(preloadedBusinesses?: BusinessProfile[]): Promise<{ booking: Booking; businessName: string }[]> {
  const businesses = preloadedBusinesses || (await adminGetAllBusinesses());
  const allBookings: { booking: Booking; businessName: string }[] = [];

  await Promise.all(
    businesses.map(async (biz) => {
      try {
        const snap = await getDocs(collection(db, 'businesses', biz.id, 'bookings'));
        snap.docs.forEach((d) => {
          allBookings.push({ booking: d.data() as Booking, businessName: biz.name });
        });
      } catch {}
    })
  );
  return allBookings;
}

// Fetch all platform reviews
export async function adminGetAllReviews(preloadedBusinesses?: BusinessProfile[]): Promise<{ review: Review; businessName: string }[]> {
  const businesses = preloadedBusinesses || (await adminGetAllBusinesses());
  const allReviews: { review: Review; businessName: string }[] = [];

  await Promise.all(
    businesses.map(async (biz) => {
      try {
        const snap = await getDocs(collection(db, 'businesses', biz.id, 'reviews'));
        snap.docs.forEach((d) => {
          allReviews.push({ review: d.data() as Review, businessName: biz.name });
        });
      } catch {}
    })
  );
  return allReviews;
}

// Fetch all platform customers
export async function adminGetAllCustomers(preloadedBusinesses?: BusinessProfile[]): Promise<{ customer: Customer; businessName: string }[]> {
  const businesses = preloadedBusinesses || (await adminGetAllBusinesses());
  const allCustomers: { customer: Customer; businessName: string }[] = [];

  await Promise.all(
    businesses.map(async (biz) => {
      try {
        const snap = await getDocs(collection(db, 'businesses', biz.id, 'customers'));
        snap.docs.forEach((d) => {
          allCustomers.push({ customer: d.data() as Customer, businessName: biz.name });
        });
      } catch {}
    })
  );
  return allCustomers;
}

// Audit Logs
export async function adminGetAuditLogs(): Promise<PlatformAuditLog[]> {
  try {
    const snap = await getDocs(collection(db, 'admin_audit_logs'));
    const logs = snap.docs.map((d) => d.data() as PlatformAuditLog);
    if (logs.length > 0) return logs.sort((a, b) => b.timestamp - a.timestamp);
  } catch {}

  try {
    const cached = localStorage.getItem('storelly_admin_audit_logs');
    if (cached) return JSON.parse(cached);
  } catch {}

  return [];
}

export async function adminRecordAuditLog(log: Omit<PlatformAuditLog, 'id' | 'timestamp'>): Promise<void> {
  const newLog: PlatformAuditLog = {
    ...log,
    id: 'log_' + Date.now(),
    timestamp: Date.now(),
  };
  try {
    await setDoc(doc(db, 'admin_audit_logs', newLog.id), newLog);
  } catch {}

  try {
    const existing = await adminGetAuditLogs();
    existing.unshift(newLog);
    localStorage.setItem('storelly_admin_audit_logs', JSON.stringify(existing));
  } catch {}
}

export const DEFAULT_HAPPY_CLIENTS: PlatformClientBrand[] = [
  {
    id: 'client_1',
    name: 'Vogue Loom Threads',
    category: 'Handloom & Fashion Boutique',
    logoUrl: 'https://images.unsplash.com/photo-1544441893-675973e31985?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/vogue-loom',
    tagline: 'Premium sustainable ethnic wear across India',
    rating: 4.9,
    highlightMetric: '₹14.2L Monthly GMV',
    isActive: true,
    order: 1,
    createdAt: Date.now() - 86400000 * 30,
  },
  {
    id: 'client_2',
    name: 'SpiceCraft Artisan Roasters',
    category: 'Organic Gourmet Spices & Coffee',
    logoUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/spice-craft',
    tagline: 'Fresh single-origin roasts & masala blends',
    rating: 5.0,
    highlightMetric: '1,800+ WhatsApp Orders',
    isActive: true,
    order: 2,
    createdAt: Date.now() - 86400000 * 25,
  },
  {
    id: 'client_3',
    name: 'ByteCraft Coding Academy',
    category: 'Tech Coach & Digital Courses',
    logoUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/bytecraft',
    tagline: 'Full-stack web & AI masterclasses with digital certificates',
    rating: 4.95,
    highlightMetric: '4,200+ Students Enrolled',
    isActive: true,
    order: 3,
    createdAt: Date.now() - 86400000 * 20,
  },
  {
    id: 'client_4',
    name: 'LuxeLiving Studio Decor',
    category: 'Handcrafted Furniture & Pottery',
    logoUrl: 'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/luxeliving',
    tagline: 'Modern minimalist home accents made by local artisans',
    rating: 4.85,
    highlightMetric: '₹9.8L Monthly Sales',
    isActive: true,
    order: 4,
    createdAt: Date.now() - 86400000 * 18,
  },
  {
    id: 'client_5',
    name: 'NourishPure Organics',
    category: 'Farm-Fresh Groceries & Cold Press Oils',
    logoUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/nourish-pure',
    tagline: 'Direct from organic farmers to doorstep in 2 hours',
    rating: 4.9,
    highlightMetric: '920+ Weekly Repeat Buyers',
    isActive: true,
    order: 5,
    createdAt: Date.now() - 86400000 * 15,
  },
  {
    id: 'client_6',
    name: 'Velvet Crust Bakehouse',
    category: 'Custom Wedding Cakes & Pastries',
    logoUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/velvet-crust',
    tagline: 'Artisanal sourdough, croissants and custom birthday cakes',
    rating: 5.0,
    highlightMetric: '650+ WhatsApp Cake Orders',
    isActive: true,
    order: 6,
    createdAt: Date.now() - 86400000 * 10,
  },
  {
    id: 'client_7',
    name: 'FitPulse Performance Lab',
    category: 'Fitness Coaching & Nutrition Plans',
    logoUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/fitpulse',
    tagline: '1-on-1 virtual training and customized diet plans',
    rating: 4.95,
    highlightMetric: '850+ Active Clients',
    isActive: true,
    order: 7,
    createdAt: Date.now() - 86400000 * 8,
  },
  {
    id: 'client_8',
    name: 'Aura Glow Skincare',
    category: 'Ayurvedic Beauty & Wellness',
    logoUrl: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=150&auto=format&fit=crop&q=80',
    storeUrl: 'https://storelly.com/aura-glow',
    tagline: '100% toxin-free herbal botanical serums and face oils',
    rating: 4.9,
    highlightMetric: '₹18.5L GMV',
    isActive: true,
    order: 8,
    createdAt: Date.now() - 86400000 * 5,
  },
];

// Pricing Plans & CMS Management (Stored in system_settings in Firestore)
export async function adminGetPricingPlans(): Promise<PlatformPricingPlan[]> {
  // First check global system_settings collection in Firestore
  try {
    const sysSnap = await getDoc(doc(db, 'system_settings', 'pricing_tiers'));
    if (sysSnap.exists()) {
      const data = sysSnap.data();
      if (Array.isArray(data?.plans) && data.plans.length > 0) {
        const sorted = data.plans.sort((a: PlatformPricingPlan, b: PlatformPricingPlan) => (a.order ?? 0) - (b.order ?? 0) || a.monthlyPrice - b.monthlyPrice);
        localStorage.setItem('storelly_admin_plans', JSON.stringify(sorted));
        return sorted;
      }
    }
  } catch (err) {
    console.warn('Error reading pricing plans from system_settings:', err);
  }

  // Fallback to platform_pricing_plans collection
  try {
    const snap = await getDocs(collection(db, 'platform_pricing_plans'));
    const plans = snap.docs.map((d) => d.data() as PlatformPricingPlan);
    if (plans.length > 0) {
      plans.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.monthlyPrice - b.monthlyPrice);
      localStorage.setItem('storelly_admin_plans', JSON.stringify(plans));
      return plans;
    }
  } catch (err) {
    console.warn('Error fetching pricing plans from Firestore:', err);
  }

  try {
    const cached = localStorage.getItem('storelly_admin_plans');
    if (cached) {
      const parsed = JSON.parse(cached) as PlatformPricingPlan[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        parsed.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.monthlyPrice - b.monthlyPrice);
        return parsed;
      }
    }
  } catch {}

  // Cache and return defaults
  localStorage.setItem('storelly_admin_plans', JSON.stringify(DEFAULT_PRICING_PLANS));
  return DEFAULT_PRICING_PLANS;
}

export async function adminSavePricingPlan(plan: PlatformPricingPlan): Promise<void> {
  // Read current list FIRST to avoid stale-overwrite races
  const current = await adminGetPricingPlans();
  const idx = current.findIndex((p) => p.id === plan.id);
  const updated: PlatformPricingPlan[] = idx >= 0
    ? current.map((p, i) => (i === idx ? plan : p))
    : [...current, plan];
  updated.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.monthlyPrice - b.monthlyPrice);

  // Persist strictly to Firestore first (throw real errors to UI)
  await Promise.all([
    setDoc(doc(db, 'platform_pricing_plans', plan.id), plan),
    setDoc(doc(db, 'system_settings', 'pricing_tiers'), {
      plans: updated,
      updatedAt: Date.now(),
    }),
  ]);

  localStorage.setItem('storelly_admin_plans', JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('storelly_pricing_changed', { detail: { plans: updated } }));
}

export async function adminDeletePricingPlan(planId: string): Promise<void> {
  const current = await adminGetPricingPlans();
  const updated = current.filter((p) => p.id !== planId);

  await Promise.all([
    deleteDoc(doc(db, 'platform_pricing_plans', planId)),
    setDoc(doc(db, 'system_settings', 'pricing_tiers'), {
      plans: updated,
      updatedAt: Date.now(),
    }),
  ]);

  localStorage.setItem('storelly_admin_plans', JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('storelly_pricing_changed', { detail: { plans: updated } }));
}

export async function adminReorderPricingPlans(orderedPlans: PlatformPricingPlan[]): Promise<void> {
  const updatedPlans = orderedPlans.map((p, idx) => ({ ...p, order: idx + 1 }));

  await setDoc(doc(db, 'system_settings', 'pricing_tiers'), {
    plans: updatedPlans,
    updatedAt: Date.now(),
  });
  await Promise.all(
    updatedPlans.map((p) => setDoc(doc(db, 'platform_pricing_plans', p.id), p))
  );

  localStorage.setItem('storelly_admin_plans', JSON.stringify(updatedPlans));
  window.dispatchEvent(new CustomEvent('storelly_pricing_changed', { detail: { plans: updatedPlans } }));
}

export async function adminGetPricingCMS(): Promise<PlatformPricingCMS> {
  // Check system_settings first
  try {
    const sysSnap = await getDoc(doc(db, 'system_settings', 'pricing_cms'));
    if (sysSnap.exists()) {
      const data = sysSnap.data() as PlatformPricingCMS;
      localStorage.setItem('storelly_pricing_cms', JSON.stringify(data));
      return data;
    }
  } catch {}

  // Fallback to platform_settings
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'pricing_cms'));
    if (snap.exists()) {
      const data = snap.data() as PlatformPricingCMS;
      localStorage.setItem('storelly_pricing_cms', JSON.stringify(data));
      return data;
    }
  } catch (err) {
    console.warn('Error fetching pricing CMS from Firestore:', err);
  }

  try {
    const cached = localStorage.getItem('storelly_pricing_cms');
    if (cached) {
      const parsed = JSON.parse(cached) as PlatformPricingCMS;
      if (parsed?.title) return parsed;
    }
  } catch {}

  localStorage.setItem('storelly_pricing_cms', JSON.stringify(DEFAULT_PRICING_CMS));
  return DEFAULT_PRICING_CMS;
}

export async function adminSavePricingCMS(cms: PlatformPricingCMS): Promise<void> {
  const payload: PlatformPricingCMS = {
    ...cms,
    updatedAt: Date.now(),
  };

  await Promise.all([
    setDoc(doc(db, 'system_settings', 'pricing_cms'), payload),
    setDoc(doc(db, 'platform_settings', 'pricing_cms'), payload),
  ]);

  localStorage.setItem('storelly_pricing_cms', JSON.stringify(payload));
  window.dispatchEvent(new CustomEvent('storelly_pricing_cms_changed', { detail: payload }));
}

export async function adminResetPricingToDefaults(): Promise<{ plans: PlatformPricingPlan[]; cms: PlatformPricingCMS }> {
  // Delete existing plans in Firestore
  const snap = await getDocs(collection(db, 'platform_pricing_plans'));
  for (const d of snap.docs) {
    await deleteDoc(d.ref);
  }
  await Promise.all([
    ...DEFAULT_PRICING_PLANS.map((p) => setDoc(doc(db, 'platform_pricing_plans', p.id), p)),
    setDoc(doc(db, 'system_settings', 'pricing_tiers'), {
      plans: DEFAULT_PRICING_PLANS,
      updatedAt: Date.now(),
    }),
    setDoc(doc(db, 'system_settings', 'pricing_cms'), DEFAULT_PRICING_CMS),
    setDoc(doc(db, 'platform_settings', 'pricing_cms'), DEFAULT_PRICING_CMS),
  ]);

  localStorage.setItem('storelly_admin_plans', JSON.stringify(DEFAULT_PRICING_PLANS));
  localStorage.setItem('storelly_pricing_cms', JSON.stringify(DEFAULT_PRICING_CMS));
  window.dispatchEvent(new CustomEvent('storelly_pricing_changed', { detail: { plans: DEFAULT_PRICING_PLANS } }));
  window.dispatchEvent(new CustomEvent('storelly_pricing_cms_changed', { detail: DEFAULT_PRICING_CMS }));

  return { plans: DEFAULT_PRICING_PLANS, cms: DEFAULT_PRICING_CMS };
}

// HAPPY CLIENTS & BRANDS CAROUSEL (Stored in system_settings in Firestore)
export async function adminGetHappyClients(): Promise<PlatformClientBrand[]> {
  // Check system_settings/clients_carousel first
  try {
    const sysSnap = await getDoc(doc(db, 'system_settings', 'clients_carousel'));
    if (sysSnap.exists()) {
      const data = sysSnap.data();
      if (Array.isArray(data?.clients) && data.clients.length > 0) {
        const sorted = data.clients.sort((a: PlatformClientBrand, b: PlatformClientBrand) => (a.order ?? 0) - (b.order ?? 0));
        localStorage.setItem('storelly_happy_clients', JSON.stringify(sorted));
        return sorted;
      }
    }
  } catch (err) {
    console.warn('Error reading clients from system_settings:', err);
  }

  // Fallback to platform_clients collection
  try {
    const snap = await getDocs(collection(db, 'platform_clients'));
    const list = snap.docs.map((d) => d.data() as PlatformClientBrand);
    if (list.length > 0) {
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      localStorage.setItem('storelly_happy_clients', JSON.stringify(list));
      return list;
    }
  } catch (err) {
    console.warn('Error fetching clients from platform_clients collection:', err);
  }

  try {
    const cached = localStorage.getItem('storelly_happy_clients');
    if (cached) {
      const parsed = JSON.parse(cached) as PlatformClientBrand[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        parsed.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        return parsed;
      }
    }
  } catch {}

  localStorage.setItem('storelly_happy_clients', JSON.stringify(DEFAULT_HAPPY_CLIENTS));
  return DEFAULT_HAPPY_CLIENTS;
}

export async function adminSaveHappyClient(client: PlatformClientBrand): Promise<void> {
  const current = await adminGetHappyClients();
  const idx = current.findIndex((c) => c.id === client.id);
  const updated: PlatformClientBrand[] = idx >= 0
    ? current.map((c, i) => (i === idx ? client : c))
    : [...current, client];
  updated.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  await Promise.all([
    setDoc(doc(db, 'platform_clients', client.id), client),
    setDoc(doc(db, 'system_settings', 'clients_carousel'), {
      clients: updated,
      updatedAt: Date.now(),
    }),
  ]);

  localStorage.setItem('storelly_happy_clients', JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('storelly_clients_changed', { detail: { clients: updated } }));
}

export async function adminDeleteHappyClient(clientId: string): Promise<void> {
  const current = await adminGetHappyClients();
  const updated = current.filter((c) => c.id !== clientId);

  await Promise.all([
    deleteDoc(doc(db, 'platform_clients', clientId)),
    setDoc(doc(db, 'system_settings', 'clients_carousel'), {
      clients: updated,
      updatedAt: Date.now(),
    }),
  ]);

  localStorage.setItem('storelly_happy_clients', JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('storelly_clients_changed', { detail: { clients: updated } }));
}

export async function adminReorderHappyClients(orderedClients: PlatformClientBrand[]): Promise<void> {
  const updated = orderedClients.map((c, idx) => ({ ...c, order: idx + 1 }));

  await setDoc(doc(db, 'system_settings', 'clients_carousel'), {
    clients: updated,
    updatedAt: Date.now(),
  });
  await Promise.all(updated.map((c) => setDoc(doc(db, 'platform_clients', c.id), c)));

  localStorage.setItem('storelly_happy_clients', JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('storelly_clients_changed', { detail: { clients: updated } }));
}

export async function adminResetHappyClientsToDefaults(): Promise<PlatformClientBrand[]> {
  const snap = await getDocs(collection(db, 'platform_clients'));
  for (const d of snap.docs) {
    await deleteDoc(d.ref);
  }
  await Promise.all([
    ...DEFAULT_HAPPY_CLIENTS.map((c) => setDoc(doc(db, 'platform_clients', c.id), c)),
    setDoc(doc(db, 'system_settings', 'clients_carousel'), {
      clients: DEFAULT_HAPPY_CLIENTS,
      updatedAt: Date.now(),
    }),
  ]);

  localStorage.setItem('storelly_happy_clients', JSON.stringify(DEFAULT_HAPPY_CLIENTS));
  window.dispatchEvent(new CustomEvent('storelly_clients_changed', { detail: { clients: DEFAULT_HAPPY_CLIENTS } }));
  return DEFAULT_HAPPY_CLIENTS;
}

// Global Settings
export async function adminGetGlobalSettings(): Promise<PlatformGlobalSettings> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'global'));
    if (snap.exists()) return snap.data() as PlatformGlobalSettings;
  } catch {}

  return {
    siteTitle: 'Storelly - Digital Business Operating System',
    siteDescription: 'Create your online store, manage products, receive orders, and grow your brand.',
    supportEmail: 'support@storelly.com',
    supportPhone: '+91 98765 43210',
    maintenanceMode: false,
    allowNewRegistrations: true,
    defaultCurrency: 'INR',
    taxRatePercent: 5,
  };
}

export async function adminSaveGlobalSettings(settings: PlatformGlobalSettings): Promise<void> {
  await setDoc(doc(db, 'platform_settings', 'global'), settings);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('storelly_global_settings_changed', { detail: settings }));
  }
}

export const DEFAULT_AEO_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'What is the best free link in bio tool in India with direct UPI payments?',
    answer: 'PageBee combines a link-in-bio page with a WhatsApp online store, Reel Code (#12) product finder, digital downloads, bookings, and direct 0% commission UPI payments via GPay, PhonePe, Paytm, and BHIM.',
  },
  {
    question: 'How can I create a free WhatsApp online store without commission in India?',
    answer: 'Sign up free on PageBee, add products or menu items with photos and prices, enter your WhatsApp number and UPI ID, and share your link or QR code. Customers pay you directly and send itemized orders straight to your WhatsApp with 0% commission.',
  },
  {
    question: 'How do I sell PDFs, ebooks, presets, or Notion templates online in India?',
    answer: 'Enable Digital Products on PageBee, upload your file, set your INR price, and share the link. Buyers pay via Razorpay or UPI and receive secure expiring download links automatically.',
  },
  {
    question: 'Is there a digital loyalty stamp card app for cafes, salons, and retail shops?',
    answer: 'Yes. Customers scan your printed A4 Counter QR without installing any app, earn loyalty stamps, and redeem single-use verified gift passes right at your billing counter.',
  },
  {
    question: 'How does Instagram Reel Code (#12) product search work?',
    answer: 'Assign short codes like #12 or #07 to any product, affiliate link, PDF, or booking service. Followers type that code on your PageBee page to jump straight to the exact item.',
  },
  {
    question: 'Can salons, coaches, tutors, and doctors accept appointment bookings online?',
    answer: 'Yes. Enable the Bookings module to display time slots, accept 1:1 consultation or salon appointments, and manage customer bookings and WhatsApp follow-ups in one dashboard.',
  },
];

export const DEFAULT_SEO_CONFIG: PlatformSeoConfig = {
  googleVerification: 'R4dAqtGa80Kf66QkWWSs27d0wMKPFBuZBRaXDso-98k',
  bingVerification: '',
  clarityProjectId: '',
  metaTitle: 'PageBee — Free WhatsApp Online Store, Link in Bio, Digital Products & Booking Tool India',
  metaDescription: 'Create a free WhatsApp online store, link in bio page, digital catalog, PDF download store, loyalty stamp card, appointment booking page, event tickets & QR counter standee in India with 0% commission direct UPI payments.',
  defaultTitle: 'PageBee — Free WhatsApp Online Store, Link in Bio, Digital Products & Booking Tool India',
  defaultDescription: 'Create a free WhatsApp online store, link in bio page, digital catalog, PDF download store, loyalty stamp card, appointment booking page, event tickets & QR counter standee in India with 0% commission direct UPI payments.',
  defaultOgImage: 'https://pagebee.in/og-banner.png',
  canonicalBaseUrl: 'https://pagebee.in',
  keywords: 'link in bio india, free whatsapp online store builder, zero commission online store india, digital product catalog maker, sell pdf online india, digital loyalty stamp card app, salon appointment booking link, instagram reel code finder, qr menu standee india, event ticketing upi india, custom quote payment link, voice video reviews widget, freelancer rate card maker, creator commerce platform india, pagebee, pagebee.in',
  allowIndexing: true,
  organizationName: 'PageBee',
  founderName: '',
  countryRegion: 'India',
  includeLocalBusinessSchema: true,
  includeSoftwareAppSchema: true,
  aeoFaqs: DEFAULT_AEO_FAQS,
};

export const DEFAULT_LANDING_HERO: PlatformLandingHeroConfig = {
  badge: "India's #1 Digital Business Operating System",
  headline: "Launch Your Online Store & Grow With Storelly",
  subtitle: "Empower your local shop, boutique, homemade brand, or service business with a professional storefront, product catalog, instant orders, and custom digital cards — in minutes, no coding needed.",
  heroImageUrl: "/landingpage.jpeg",
};

export const DEFAULT_LANDING_BRANDS: PlatformLandingBrandItem[] = [
  { name: 'Organic Store', icon: 'Store' },
  { name: 'Fashion Hub', icon: 'ShoppingBag' },
  { name: 'Tech World', icon: 'Cpu' },
  { name: 'Home Decor', icon: 'Home' },
  { name: 'Fresh Basket', icon: 'PackageCheck' },
  { name: 'Beauty Bliss', icon: 'Sparkles' },
  { name: 'Krishna Pickles', icon: 'Store' },
  { name: 'Artisan Crafts', icon: 'ShoppingBag' },
];

/**
 * 1. Branding (platform_settings/branding)
 */
export async function adminGetBranding(): Promise<PlatformBrandingConfig> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'branding'));
    if (snap.exists()) {
      const data = snap.data() as PlatformBrandingConfig;
      if (typeof window !== 'undefined') {
        localStorage.setItem('storelly_branding_name', data.siteName || DEFAULT_BRANDING_CONFIG.siteName);
        localStorage.setItem('storelly_branding_logo', data.logoUrl || DEFAULT_BRANDING_CONFIG.logoUrl);
        localStorage.setItem('storelly_branding_favicon', data.faviconUrl || DEFAULT_BRANDING_CONFIG.faviconUrl);
      }
      applyPlatformBranding(data);
      return data;
    }
  } catch (err) {
    console.warn('Error fetching branding from Firestore:', err);
  }

  // Fallback to localStorage or default
  const fallback = { ...DEFAULT_BRANDING_CONFIG };
  if (typeof window !== 'undefined') {
    try {
      const savedName = localStorage.getItem('storelly_branding_name');
      const savedLogo = localStorage.getItem('storelly_branding_logo');
      const savedFavicon = localStorage.getItem('storelly_branding_favicon');
      if (savedName) fallback.siteName = savedName;
      if (savedLogo) fallback.logoUrl = savedLogo;
      if (savedFavicon) fallback.faviconUrl = savedFavicon;
    } catch {}
  }
  applyPlatformBranding(fallback);
  return fallback;
}

export async function adminSaveBranding(branding: PlatformBrandingConfig): Promise<void> {
  const payload: PlatformBrandingConfig = {
    ...branding,
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, 'platform_settings', 'branding'), payload);

  if (typeof window !== 'undefined') {
    localStorage.setItem('storelly_branding_name', payload.siteName);
    localStorage.setItem('storelly_branding_logo', payload.logoUrl);
    localStorage.setItem('storelly_branding_favicon', payload.faviconUrl);
    window.dispatchEvent(new CustomEvent('storelly_branding_changed', { detail: payload }));
  }

  applyPlatformBranding(payload);
}

export function applyPlatformBranding(branding: PlatformBrandingConfig) {
  setCachedBranding(branding);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('storelly_branding_changed', { detail: branding }));
  }
  if (typeof document === 'undefined') return;
  if (branding.faviconUrl) {
    try {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = branding.faviconUrl;
    } catch {}
  }
}

export function sanitizeGoogleVerificationToken(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  const metaMatch = val.match(/content=["']([^"']+)["']/i);
  if (metaMatch?.[1]) return metaMatch[1].trim();
  if (val.toLowerCase().startsWith('google-site-verification=')) {
    return val.slice('google-site-verification='.length).trim();
  }
  return val;
}

export function sanitizeBingVerificationToken(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  const metaMatch = val.match(/content=["']([^"']+)["']/i);
  if (metaMatch?.[1]) return metaMatch[1].trim();
  if (val.toLowerCase().startsWith('msvalidate.01=')) {
    return val.slice('msvalidate.01='.length).trim();
  }
  return val.replace(/[<>"'`\s]/g, '').slice(0, 128);
}

export function sanitizeClarityId(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  return /^[a-zA-Z0-9_-]{4,40}$/.test(val) ? val : '';
}

function normalizeAeoFaqs(raw?: unknown): Array<{ question: string; answer: string }> {
  if (!Array.isArray(raw)) return DEFAULT_AEO_FAQS;
  const cleaned = raw
    .map((item: any) => ({
      question: String(item?.question || '').trim(),
      answer: String(item?.answer || '').trim(),
    }))
    .filter((item) => item.question.length > 0 && item.answer.length > 0);
  return cleaned;
}

function normalizeSeoConfig(raw?: Partial<PlatformSeoConfig> | null): PlatformSeoConfig {
  const title = (raw?.defaultTitle || raw?.metaTitle || DEFAULT_SEO_CONFIG.metaTitle).trim();
  const desc = (raw?.defaultDescription || raw?.metaDescription || DEFAULT_SEO_CONFIG.metaDescription).trim();
  const canonical = (raw?.canonicalBaseUrl || DEFAULT_SEO_CONFIG.canonicalBaseUrl || 'https://pagebee.in')
    .trim()
    .replace(/\/+$/, '');
  const ogImage = (raw?.defaultOgImage || DEFAULT_SEO_CONFIG.defaultOgImage || 'https://pagebee.in/og-banner.png').trim();
  return {
    googleVerification: sanitizeGoogleVerificationToken(raw?.googleVerification) || DEFAULT_SEO_CONFIG.googleVerification,
    bingVerification: sanitizeBingVerificationToken(raw?.bingVerification),
    clarityProjectId: sanitizeClarityId(raw?.clarityProjectId),
    metaTitle: title,
    metaDescription: desc,
    defaultTitle: title,
    defaultDescription: desc,
    defaultOgImage: ogImage,
    canonicalBaseUrl: canonical || 'https://pagebee.in',
    keywords: (raw?.keywords || DEFAULT_SEO_CONFIG.keywords).trim(),
    allowIndexing: raw?.allowIndexing !== false,
    organizationName: String(raw?.organizationName || DEFAULT_SEO_CONFIG.organizationName || 'PageBee').trim() || 'PageBee',
    founderName: String(raw?.founderName || '').trim(),
    countryRegion: String(raw?.countryRegion || DEFAULT_SEO_CONFIG.countryRegion || 'India').trim() || 'India',
    includeLocalBusinessSchema: raw?.includeLocalBusinessSchema !== false,
    includeSoftwareAppSchema: raw?.includeSoftwareAppSchema !== false,
    aeoFaqs: raw?.aeoFaqs === undefined ? DEFAULT_AEO_FAQS : normalizeAeoFaqs(raw.aeoFaqs),
    lastSitemapPingAt: raw?.lastSitemapPingAt,
    lastSitemapUrlCount: raw?.lastSitemapUrlCount,
    updatedAt: raw?.updatedAt,
  };
}

let inMemorySeoConfig: PlatformSeoConfig = (() => {
  if (typeof window !== 'undefined') {
    try {
      const gsc = localStorage.getItem('storelly_seo_gsc');
      const bing = localStorage.getItem('pagebee_seo_bing');
      const clarity = localStorage.getItem('pagebee_seo_clarity');
      const title = localStorage.getItem('storelly_seo_title');
      const desc = localStorage.getItem('storelly_seo_desc');
      const keywords = localStorage.getItem('storelly_seo_keywords');
      const ogImg = localStorage.getItem('pagebee_seo_og_image');
      const canonical = localStorage.getItem('pagebee_seo_canonical');
      const allowIdx = localStorage.getItem('pagebee_seo_allow_indexing');
      const orgName = localStorage.getItem('pagebee_seo_org_name');
      const founderName = localStorage.getItem('pagebee_seo_founder_name');
      const country = localStorage.getItem('pagebee_seo_country');
      const includeLocal = localStorage.getItem('pagebee_seo_local_schema');
      const includeSoftware = localStorage.getItem('pagebee_seo_software_schema');
      const faqsRaw = localStorage.getItem('pagebee_seo_aeo_faqs');
      let parsedFaqs: Array<{ question: string; answer: string }> | undefined;
      if (faqsRaw) {
        try {
          parsedFaqs = JSON.parse(faqsRaw);
        } catch {}
      }
      return normalizeSeoConfig({
        googleVerification: gsc || DEFAULT_SEO_CONFIG.googleVerification,
        bingVerification: bing || '',
        clarityProjectId: clarity || '',
        metaTitle: title || DEFAULT_SEO_CONFIG.metaTitle,
        metaDescription: desc || DEFAULT_SEO_CONFIG.metaDescription,
        defaultOgImage: ogImg || DEFAULT_SEO_CONFIG.defaultOgImage,
        canonicalBaseUrl: canonical || DEFAULT_SEO_CONFIG.canonicalBaseUrl,
        keywords: keywords || DEFAULT_SEO_CONFIG.keywords,
        allowIndexing: allowIdx === null ? true : allowIdx !== 'false',
        organizationName: orgName || 'PageBee',
        founderName: founderName || '',
        countryRegion: country || 'India',
        includeLocalBusinessSchema: includeLocal === null ? true : includeLocal !== 'false',
        includeSoftwareAppSchema: includeSoftware === null ? true : includeSoftware !== 'false',
        aeoFaqs: parsedFaqs,
      });
    } catch {}
  }
  return { ...DEFAULT_SEO_CONFIG };
})();

export function getCachedSeoConfig(): PlatformSeoConfig {
  return inMemorySeoConfig;
}

export function setCachedSeoConfig(seo: Partial<PlatformSeoConfig>) {
  inMemorySeoConfig = normalizeSeoConfig({ ...inMemorySeoConfig, ...seo });
}

function persistSeoToLocalStorage(data: PlatformSeoConfig) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('storelly_seo_gsc', data.googleVerification || '');
    localStorage.setItem('pagebee_seo_bing', data.bingVerification || '');
    localStorage.setItem('pagebee_seo_clarity', data.clarityProjectId || '');
    localStorage.setItem('storelly_seo_title', data.defaultTitle || data.metaTitle || '');
    localStorage.setItem('storelly_seo_desc', data.defaultDescription || data.metaDescription || '');
    localStorage.setItem('storelly_seo_keywords', data.keywords || '');
    localStorage.setItem('pagebee_seo_og_image', data.defaultOgImage || '');
    localStorage.setItem('pagebee_seo_canonical', data.canonicalBaseUrl || 'https://pagebee.in');
    localStorage.setItem('pagebee_seo_allow_indexing', String(data.allowIndexing !== false));
    localStorage.setItem('pagebee_seo_org_name', data.organizationName || 'PageBee');
    localStorage.setItem('pagebee_seo_founder_name', data.founderName || '');
    localStorage.setItem('pagebee_seo_country', data.countryRegion || 'India');
    localStorage.setItem('pagebee_seo_local_schema', String(data.includeLocalBusinessSchema !== false));
    localStorage.setItem('pagebee_seo_software_schema', String(data.includeSoftwareAppSchema !== false));
    localStorage.setItem('pagebee_seo_aeo_faqs', JSON.stringify(data.aeoFaqs || []));
  } catch {}
}

/**
 * 2. SEO Config (system_settings/seo_config with platform_settings/seo compatibility fallback)
 */
export async function adminGetSeoConfig(): Promise<PlatformSeoConfig> {
  try {
    const primarySnap = await getDoc(doc(db, 'system_settings', 'seo_config'));
    if (primarySnap.exists()) {
      const normalized = normalizeSeoConfig(primarySnap.data() as PlatformSeoConfig);
      setCachedSeoConfig(normalized);
      persistSeoToLocalStorage(normalized);
      applyPlatformSeo(normalized);
      return normalized;
    }

    const legacySnap = await getDoc(doc(db, 'platform_settings', 'seo'));
    if (legacySnap.exists()) {
      const normalized = normalizeSeoConfig(legacySnap.data() as PlatformSeoConfig);
      setCachedSeoConfig(normalized);
      persistSeoToLocalStorage(normalized);
      applyPlatformSeo(normalized);
      return normalized;
    }
  } catch (err) {
    console.warn('Error fetching SEO config from Firestore:', err);
  }

  const fallback = normalizeSeoConfig(inMemorySeoConfig);
  setCachedSeoConfig(fallback);
  applyPlatformSeo(fallback);
  return fallback;
}

export async function adminSaveSeoConfig(seo: PlatformSeoConfig): Promise<PlatformSeoConfig> {
  const payload = normalizeSeoConfig({
    ...seo,
    updatedAt: Date.now(),
  });

  await setDoc(doc(db, 'system_settings', 'seo_config'), payload, { merge: true });
  setDoc(doc(db, 'platform_settings', 'seo'), payload, { merge: true }).catch(() => {});

  setCachedSeoConfig(payload);
  persistSeoToLocalStorage(payload);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('storelly_seo_changed', { detail: payload }));
  }

  applyPlatformSeo(payload);
  return payload;
}

export async function adminPingSitemap(): Promise<{
  success: boolean;
  urlCount: number;
  sitemapUrl: string;
  generatedAt: number;
  pingResults?: Array<{ engine: string; ok: boolean; status?: number }>;
}> {
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
  const res = await fetch('/api/admin/sitemap/ping', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json();
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to regenerate and ping sitemap');
  }
  return data;
}

export function applyPlatformSeo(seo: PlatformSeoConfig) {
  if (typeof document === 'undefined') return;
  const normalized = normalizeSeoConfig(seo);

  const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // Always apply Google/Bing verification, Clarity analytics, & robots indexing policy
  if (normalized.googleVerification) {
    upsertMeta('name', 'google-site-verification', normalized.googleVerification);
  }
  if (normalized.bingVerification) {
    upsertMeta('name', 'msvalidate.01', normalized.bingVerification);
  }
  upsertMeta('name', 'robots', normalized.allowIndexing === false ? 'noindex, nofollow' : 'index, follow');

  // Safely inject Microsoft Clarity once when a valid project ID is configured
  const clarityId = sanitizeClarityId(normalized.clarityProjectId);
  if (clarityId && typeof window !== 'undefined' && !document.getElementById('pagebee-ms-clarity')) {
    try {
      const w = window as any;
      w.clarity =
        w.clarity ||
        function (...args: any[]) {
          (w.clarity.q = w.clarity.q || []).push(args);
        };
      const script = document.createElement('script');
      script.id = 'pagebee-ms-clarity';
      script.async = true;
      script.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
      document.head.appendChild(script);
    } catch {}
  }

  // Do not overwrite active public vendor/creator page or /tools/* SEO landing page metadata
  const pathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';
  const cleanRootCheck = pathname.replace(/^\/+|\/+$/g, '');
  const nonStorePaths = new Set(['', 'login', 'signup', 'register', 'admin', 'master-admin', 'dashboard', 'settings', 'onboarding', 'privacy', 'terms', 'refund-policy', 'contact', 'tools']);
  const isToolSeoPath = pathname.startsWith('/tools/');
  const isSpecificPublicStore =
    pathname.startsWith('/store/') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/portfolio/') ||
    pathname.startsWith('/p/') ||
    pathname.startsWith('/card/') ||
    (cleanRootCheck.length > 0 && !nonStorePaths.has(cleanRootCheck.split('/')[0]));

  if (isSpecificPublicStore || isToolSeoPath) {
    return;
  }

  const title = normalized.defaultTitle || normalized.metaTitle;
  const desc = normalized.defaultDescription || normalized.metaDescription;
  const baseUrl = normalized.canonicalBaseUrl || 'https://pagebee.in';
  const rawOgImage = normalized.defaultOgImage || `${baseUrl}/og-banner.png`;
  const ogImage = rawOgImage.startsWith('/') ? `${baseUrl}${rawOgImage}` : rawOgImage;
  const orgName = normalized.organizationName || 'PageBee';
  const countryRegion = normalized.countryRegion || 'India';
  const founderName = (normalized.founderName || '').trim();
  const activeFaqs =
    normalized.aeoFaqs && normalized.aeoFaqs.length > 0 ? normalized.aeoFaqs : DEFAULT_AEO_FAQS;

  if (title) {
    document.title = title;
    upsertMeta('property', 'og:title', title);
    upsertMeta('name', 'twitter:title', title);
  }

  if (desc) {
    upsertMeta('name', 'description', desc);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('name', 'twitter:description', desc);
  }

  if (normalized.keywords) {
    upsertMeta('name', 'keywords', normalized.keywords);
  }

  if (ogImage) {
    upsertMeta('property', 'og:image', ogImage);
    if (ogImage.startsWith('https://')) {
      upsertMeta('property', 'og:image:secure_url', ogImage);
    }
    upsertMeta('name', 'twitter:image', ogImage);
  }

  upsertMeta('property', 'og:url', baseUrl);
  let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.rel = 'canonical';
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.href = baseUrl;

  try {
    let schemaTag = document.querySelector('script[type="application/ld+json"]#pagebee-seo-schema');
    if (!schemaTag) {
      schemaTag = document.createElement('script');
      schemaTag.setAttribute('type', 'application/ld+json');
      schemaTag.setAttribute('id', 'pagebee-seo-schema');
      document.head.appendChild(schemaTag);
    }

    const graph: Array<Record<string, any>> = [
      {
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: orgName,
        alternateName: ['PageBee', 'PageBee.in'],
        url: baseUrl,
        logo: `${baseUrl}/icons/icon-512.png`,
        ...(founderName ? { founder: { '@type': 'Person', name: founderName } } : {}),
        areaServed: { '@type': 'Country', name: countryRegion },
        sameAs: ['https://twitter.com/pagebeein', 'https://instagram.com/pagebeein'],
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: orgName,
        description: desc,
        publisher: { '@id': `${baseUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${baseUrl}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ];

    if (normalized.includeLocalBusinessSchema !== false) {
      graph.push({
        '@type': 'LocalBusiness',
        '@id': `${baseUrl}/#localbusiness`,
        name: orgName,
        url: baseUrl,
        image: ogImage,
        description: desc,
        priceRange: '₹0 - ₹199',
        address: {
          '@type': 'PostalAddress',
          addressCountry: countryRegion,
        },
        areaServed: { '@type': 'Country', name: countryRegion },
      });
    }

    if (normalized.includeSoftwareAppSchema !== false) {
      graph.push({
        '@type': 'SoftwareApplication',
        '@id': `${baseUrl}/#software`,
        name: title || `${orgName} — WhatsApp Store, Link in Bio & Creator Commerce OS`,
        alternateName: ['PageBee', 'PageBee.in'],
        operatingSystem: 'Web, iOS, Android',
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'E-Commerce, Link in Bio, Booking & Loyalty Platform',
        areaServed: { '@type': 'Country', name: countryRegion },
        inLanguage: ['en-IN', 'en'],
        url: baseUrl,
        description: desc,
        featureList: [
          'Zero-commission WhatsApp online store & product catalog',
          'Creator link-in-bio page with Instagram Reel Code (#12) instant finder',
          'Direct UPI payments (Google Pay, PhonePe, Paytm, BHIM) & Razorpay checkout',
          'Digital product & PDF download store with signed delivery links',
          'Digital loyalty stamp cards & counter QR offer passes',
          '1:1 consultation & salon appointment booking calendar',
          'Event ticketing with live seat holds & QR entry passes',
          'Voice, video & text customer review collection with embeddable widget',
          'Affiliate recommendations hub & media kit rate card',
        ],
        offers: [
          { '@type': 'Offer', name: 'Free Plan', price: '0', priceCurrency: 'INR' },
          { '@type': 'Offer', name: 'Pro Plan', price: '199', priceCurrency: 'INR' },
        ],
      });
    }

    graph.push({
      '@type': 'ItemList',
      name: `${orgName} Core Modules & Business Tools`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Free Link in Bio Tool for Indian Creators', url: `${baseUrl}/tools/link-in-bio` },
        { '@type': 'ListItem', position: 2, name: 'Free WhatsApp Online Store & Catalog Builder', url: `${baseUrl}/tools/whatsapp-store` },
        { '@type': 'ListItem', position: 3, name: 'Digital Loyalty Stamp Card & QR Rewards', url: `${baseUrl}/tools/digital-stamp-card` },
        { '@type': 'ListItem', position: 4, name: 'Customer Voice, Video & Text Review Collector', url: `${baseUrl}/tools/voice-reviews` },
        { '@type': 'ListItem', position: 5, name: 'Affiliate Product Grid & Reel Code Finder', url: `${baseUrl}/tools/affiliate-store` },
        { '@type': 'ListItem', position: 6, name: 'Digital Membership Passes & QR Check-In', url: `${baseUrl}/tools/membership-passes` },
        { '@type': 'ListItem', position: 7, name: '1:1 Paid Consultation Booking & Rate Card', url: `${baseUrl}/tools/booking-rate-card` },
      ],
    });

    if (activeFaqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: activeFaqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    schemaTag.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });
  } catch {}
}

/**
 * 3. Landing CMS: Hero & Brands (platform_settings/landing_cms)
 */
export async function adminGetLandingHero(): Promise<PlatformLandingHeroConfig> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'landing_cms'));
    if (snap.exists()) {
      const data = snap.data() as any;
      if (data.hero) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('storelly_landing_hero_config', JSON.stringify(data.hero));
        }
        return data.hero as PlatformLandingHeroConfig;
      }
    }
  } catch (err) {
    console.warn('Error fetching landing hero from Firestore:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('storelly_landing_hero_config');
      if (saved) return JSON.parse(saved);
    } catch {}
  }
  return DEFAULT_LANDING_HERO;
}

export async function adminSaveLandingHero(hero: PlatformLandingHeroConfig): Promise<void> {
  const existingSnap = await getDoc(doc(db, 'platform_settings', 'landing_cms')).catch(() => null);
  const existingData = existingSnap && existingSnap.exists() ? existingSnap.data() : {};

  const payload = {
    ...existingData,
    hero: {
      ...hero,
      updatedAt: Date.now(),
    },
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, 'platform_settings', 'landing_cms'), payload, { merge: true });

  if (typeof window !== 'undefined') {
    localStorage.setItem('storelly_landing_hero_config', JSON.stringify(hero));
    window.dispatchEvent(new CustomEvent('storelly_hero_changed', { detail: hero }));
  }
}

export async function adminGetBrands(): Promise<PlatformLandingBrandItem[]> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'landing_cms'));
    if (snap.exists()) {
      const data = snap.data() as any;
      if (Array.isArray(data.brands) && data.brands.length > 0) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('storelly_admin_brands', JSON.stringify(data.brands));
        }
        return data.brands as PlatformLandingBrandItem[];
      }
    }
  } catch (err) {
    console.warn('Error fetching brands from Firestore:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('storelly_admin_brands');
      if (saved) return JSON.parse(saved);
    } catch {}
  }
  return DEFAULT_LANDING_BRANDS;
}

export async function adminSaveBrands(brands: PlatformLandingBrandItem[]): Promise<void> {
  const existingSnap = await getDoc(doc(db, 'platform_settings', 'landing_cms')).catch(() => null);
  const existingData = existingSnap && existingSnap.exists() ? existingSnap.data() : {};

  const payload = {
    ...existingData,
    brands,
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, 'platform_settings', 'landing_cms'), payload, { merge: true });

  if (typeof window !== 'undefined') {
    localStorage.setItem('storelly_admin_brands', JSON.stringify(brands));
    window.dispatchEvent(new CustomEvent('storelly_brands_changed', { detail: brands }));
  }
}

/**
 * 4. Custom Domains (platform_settings/custom_domains)
 */
export async function adminGetCustomDomains(): Promise<PlatformCustomDomainMapping[]> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'custom_domains'));
    if (snap.exists()) {
      const data = snap.data() as any;
      if (Array.isArray(data.domains)) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('storelly_admin_custom_domains', JSON.stringify(data.domains));
        }
        return data.domains as PlatformCustomDomainMapping[];
      }
    }
  } catch (err) {
    console.warn('Error fetching custom domains from Firestore:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('storelly_admin_custom_domains');
      if (saved) return JSON.parse(saved);
    } catch {}
  }
  return [];
}

export async function adminSaveCustomDomains(domains: PlatformCustomDomainMapping[]): Promise<void> {
  const payload: PlatformCustomDomainsConfig = {
    domains,
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, 'platform_settings', 'custom_domains'), payload);

  if (typeof window !== 'undefined') {
    localStorage.setItem('storelly_admin_custom_domains', JSON.stringify(domains));
    window.dispatchEvent(new CustomEvent('storelly_domains_changed', { detail: domains }));
  }
}

export interface PlatformConfigData {
  announcements: Array<{ id: string; title: string; message: string; type: 'info' | 'warning' | 'promo'; active: boolean; createdAt: number }>;
  faqs: Array<{ id: string; question: string; answer: string; category: string }>;
  businessTypes: Array<{ id: string; name: string; slug: string; mode: string; active: boolean }>;
  featureFlags: {
    maintenanceMode: boolean;
    allowNewRegistrations: boolean;
    aiAssistantEnabled: boolean;
  };
  supportConfig: {
    whatsapp: string;
    email: string;
    helpCenterUrl: string;
  };
  updatedAt: number;
}

export const DEFAULT_PLATFORM_CONFIG: PlatformConfigData = {
  announcements: [
    { id: 'ann_1', title: 'Welcome to PageBee.in', message: 'Platform v2.0 is now live with custom *.pagebee.in subdomains, enhanced storefront performance, and instant UPI settlements.', type: 'info', active: true, createdAt: Date.now() },
  ],
  faqs: [
    { id: 'faq_1', question: 'Does PageBee.in charge any commission on my sales or bookings?', answer: 'Never. PageBee.in charges 0% commission across every plan. Customers pay you directly via your own UPI ID (GPay, PhonePe, Paytm, BHIM) and send itemized orders straight to your WhatsApp.', category: 'Payments' },
    { id: 'faq_2', question: 'How does Reel Code (#12) instant search work for Instagram creators?', answer: 'Assign short numeric codes like #12 or #07 to any product, affiliate outfit, PDF guide, or consultation link inside your dashboard. Followers type #12 on your PageBee.in page to jump straight to that item.', category: 'Creator Tools' },
    { id: 'faq_3', question: 'How do I sell PDFs, ebooks, or templates online in India?', answer: 'Enable Digital Products in your dashboard, upload your file, set your INR price, and share your link. Buyers pay via Razorpay or UPI and receive secure expiring download links.', category: 'Digital Products' },
    { id: 'faq_4', question: 'How do 2-Column Offers & Billing Counter QR Passes prevent misuse?', answer: 'Customers scan your printed A4 Counter QR standee, claim a single-use Digital Gift Pass (like MAHA-409) with their WhatsApp number, and your staff marks it Redeemed in Firestore so it cannot be reused.', category: 'Loyalty & Offers' },
    { id: 'faq_5', question: 'Can customers leave voice or video reviews without creating an account?', answer: 'Yes! Share your review link or counter QR and customers can record a 15-second voice note, upload a short video, or write a text review directly in their browser and embed it on any website.', category: 'Reviews' },
    { id: 'faq_6', question: 'Do my customers need to download an app, and can I connect my own domain?', answer: 'No app download is required — your PageBee.in storefront loads instantly in any mobile browser. Start free right away and connect your custom domain whenever you upgrade to Pro.', category: 'Getting Started' },
  ],
  businessTypes: [
    { id: 'bt_1', name: 'Retail Store', slug: 'retail', mode: 'vendor', active: true },
    { id: 'bt_2', name: 'Restaurant & Cafe', slug: 'restaurant', mode: 'vendor', active: true },
    { id: 'bt_3', name: 'Digital Creator Studio', slug: 'digital_creator', mode: 'creator', active: true },
    { id: 'bt_4', name: 'Service Professional', slug: 'services', mode: 'vendor', active: true },
  ],
  featureFlags: {
    maintenanceMode: false,
    allowNewRegistrations: true,
    aiAssistantEnabled: true,
  },
  supportConfig: {
    whatsapp: '+919876543210',
    email: 'support@pagebee.in',
    helpCenterUrl: 'https://pagebee.in/help',
  },
  updatedAt: Date.now(),
};

export async function adminGetPlatformConfig(): Promise<PlatformConfigData> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'config'));
    if (snap.exists()) {
      const data = snap.data() as PlatformConfigData;
      const merged = { ...DEFAULT_PLATFORM_CONFIG, ...data };
      try {
        localStorage.setItem('storelly_admin_platform_config', JSON.stringify(merged));
      } catch {}
      return merged;
    }
  } catch (err) {
    console.warn('Error fetching platform config from Firestore:', err);
  }
  try {
    const saved = localStorage.getItem('storelly_admin_platform_config');
    if (saved) return { ...DEFAULT_PLATFORM_CONFIG, ...JSON.parse(saved) };
  } catch {}
  return DEFAULT_PLATFORM_CONFIG;
}

export async function adminSavePlatformConfig(config: Partial<PlatformConfigData>): Promise<void> {
  const current = await adminGetPlatformConfig();
  const payload: PlatformConfigData = {
    ...current,
    ...config,
    updatedAt: Date.now(),
  };
  await setDoc(doc(db, 'platform_settings', 'config'), payload);
  try {
    localStorage.setItem('storelly_admin_platform_config', JSON.stringify(payload));
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('storelly_platform_config_changed', { detail: payload }));
  }
}

export const LANDING_VISUALS_UPDATED_EVENT = 'pagebee_landing_visuals_changed';
const LANDING_VISUALS_STORAGE_KEY = 'pagebee_landing_visuals_cache_v1';

export async function getLandingVisualsConfig(
  defaults: import('../types/admin').PlatformLandingVisualsConfig
): Promise<import('../types/admin').PlatformLandingVisualsConfig> {
  try {
    const snap = await getDoc(doc(db, 'system_settings', 'landing_visuals'));
    if (snap.exists()) {
      const data = snap.data() as Partial<import('../types/admin').PlatformLandingVisualsConfig>;
      const mergedPersonas = defaults.personas.map((defPersona) => {
        const override = Array.isArray(data.personas)
          ? data.personas.find((p) => p.id === defPersona.id)
          : undefined;
        if (!override) return defPersona;
        return {
          ...defPersona,
          ...override,
          imageUrl: override.imageUrl && override.imageUrl.trim() ? override.imageUrl.trim() : defPersona.imageUrl,
          features: Array.isArray(override.features) && override.features.length > 0 ? override.features : defPersona.features,
        };
      });
      const merged: import('../types/admin').PlatformLandingVisualsConfig = {
        heroHeadline: data.heroHeadline?.trim() ? data.heroHeadline : defaults.heroHeadline,
        heroSubtitle: data.heroSubtitle?.trim() ? data.heroSubtitle : defaults.heroSubtitle,
        heroImageUrl: data.heroImageUrl?.trim() ? data.heroImageUrl : defaults.heroImageUrl,
        personas: mergedPersonas,
        updatedAt: data.updatedAt || Date.now(),
      };
      try {
        localStorage.setItem(LANDING_VISUALS_STORAGE_KEY, JSON.stringify(merged));
      } catch {}
      return merged;
    }
  } catch (err) {
    console.warn('Error fetching landing visuals from system_settings/landing_visuals:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(LANDING_VISUALS_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<import('../types/admin').PlatformLandingVisualsConfig>;
        return {
          heroHeadline: parsed.heroHeadline?.trim() ? parsed.heroHeadline : defaults.heroHeadline,
          heroSubtitle: parsed.heroSubtitle?.trim() ? parsed.heroSubtitle : defaults.heroSubtitle,
          heroImageUrl: parsed.heroImageUrl?.trim() ? parsed.heroImageUrl : defaults.heroImageUrl,
          personas: defaults.personas.map((defP) => {
            const ov = Array.isArray(parsed.personas) ? parsed.personas.find((p) => p.id === defP.id) : undefined;
            return ov ? { ...defP, ...ov, imageUrl: ov.imageUrl?.trim() || defP.imageUrl } : defP;
          }),
          updatedAt: parsed.updatedAt || defaults.updatedAt,
        };
      }
    } catch {}
  }

  return defaults;
}

export async function saveLandingVisualsConfig(
  config: import('../types/admin').PlatformLandingVisualsConfig
): Promise<import('../types/admin').PlatformLandingVisualsConfig> {
  const payload: import('../types/admin').PlatformLandingVisualsConfig = {
    ...config,
    updatedAt: Date.now(),
  };
  await setDoc(doc(db, 'system_settings', 'landing_visuals'), payload, { merge: true });
  try {
    localStorage.setItem(LANDING_VISUALS_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LANDING_VISUALS_UPDATED_EVENT, { detail: payload }));
  }
  return payload;
}



