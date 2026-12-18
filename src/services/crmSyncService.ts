import { BusinessProfile } from '../types';
import { getBookings, getCustomers } from './firebaseService';
import {
  getIssuedPasses,
  getPageLeads,
  getVipLeads,
  normalizeIndianPhone,
} from './growthModulesService';
import { listStampMembers } from './counterModulesService';
import {
  listFormSubmissions,
  listIssuedMemberships,
} from './standaloneModulesService';
import { invalidateReadCache } from '../utils/firestoreQuotaGuard';

export const CRM_UPDATED_EVENT = 'pagebee-crm-updated';

/**
 * Notify Sidebar, Header, and CustomerManager (plus open module mini-CRMs)
 * whenever a customer, lead, booking, pass, stamp member, or form submission changes.
 */
export function notifyCrmUpdated(businessId?: string): void {
  if (businessId) {
    invalidateReadCache(`customers:${businessId}`);
    invalidateReadCache(`bookings:${businessId}`);
    invalidateReadCache(`issued_memberships:${businessId}`);
    invalidateReadCache(`form_submissions:${businessId}`);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(CRM_UPDATED_EVENT, {
        detail: { businessId: businessId || '' },
      })
    );
  }
}

/**
 * Computes a deduplicated total unique contact count across CustomerManager +
 * all growth/standalone lead sources (Store Customers, Page Leads, VIP Club,
 * Offers Passes, Stamp Card, Membership Passes, Custom Forms, and Bookings).
 */
export async function getUniqueCrmContactCount(
  business: BusinessProfile | null | undefined
): Promise<number> {
  if (!business?.id) return 0;

  const [
    custRes,
    pageLeadsRes,
    vipRes,
    passesRes,
    stampsRes,
    membershipsRes,
    formsRes,
    bookingsRes,
  ] = await Promise.allSettled([
    getCustomers(business.id),
    getPageLeads(business),
    getVipLeads(business.id),
    getIssuedPasses(business.id),
    listStampMembers(business.id),
    listIssuedMemberships(business.id),
    listFormSubmissions(business.id),
    getBookings(business.id),
  ]);

  const keys = new Set<string>();
  const addKey = (rawPhone?: string, fallbackId?: string) => {
    const cleanPhone = normalizeIndianPhone(rawPhone || '');
    if (cleanPhone && cleanPhone.length >= 10) {
      keys.add(`p:${cleanPhone}`);
      return;
    }
    const cleanFallback = (fallbackId || '').trim().toLowerCase();
    if (cleanFallback) {
      keys.add(`id:${cleanFallback}`);
    }
  };

  if (custRes.status === 'fulfilled') {
    custRes.value.forEach((c) => addKey(c.whatsapp || c.phone, c.email || c.id));
  }
  if (pageLeadsRes.status === 'fulfilled') {
    pageLeadsRes.value.forEach((l) => addKey(l.phone, l.id));
  }
  if (vipRes.status === 'fulfilled') {
    vipRes.value.forEach((v) => addKey(v.phone, v.id));
  }
  if (passesRes.status === 'fulfilled') {
    passesRes.value.forEach((p) => addKey(p.customerPhone, p.id));
  }
  if (stampsRes.status === 'fulfilled') {
    stampsRes.value.forEach((m) => addKey(m.phone || m.id, m.id));
  }
  if (membershipsRes.status === 'fulfilled') {
    membershipsRes.value.forEach((m) => addKey(m.customerPhone, m.id));
  }
  if (formsRes.status === 'fulfilled') {
    formsRes.value.forEach((s) => addKey(s.submitterPhone, s.id));
  }
  if (bookingsRes.status === 'fulfilled') {
    bookingsRes.value.forEach((b) => addKey(b.customerPhone, b.customerEmail || b.id));
  }

  return keys.size;
}

export function buildCrmWhatsAppUrl(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '#';
  const normalized =
    digits.length === 10
      ? `91${digits}`
      : digits.startsWith('0') && digits.length === 11
      ? `91${digits.slice(1)}`
      : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function openWhatsAppChat(phone: string, message: string): void {
  const url = buildCrmWhatsAppUrl(phone, message);
  if (url === '#' || typeof window === 'undefined') return;
  window.open(url, '_blank', 'noopener,noreferrer');
}
