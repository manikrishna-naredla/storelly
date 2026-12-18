import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Download,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import {
  Booking,
  BusinessProfile,
  Customer,
  CustomFormSubmission,
  IssuedMembership,
  IssuedOfferPass,
  LeadSourceKey,
  PageLeadRecord,
} from '../../types';
import { getCustomers } from '../../services/firebaseService';
import { getPageLeads, normalizeIndianPhone } from '../../services/growthModulesService';
import { StampMember } from '../../services/counterModulesService';
import { buildCrmWhatsAppUrl, CRM_UPDATED_EVENT } from '../../services/crmSyncService';
import { exportToCSV } from '../../utils/csvExport';

export type MiniCrmModuleType =
  | 'offers'
  | 'stamp_card'
  | 'membership_pass'
  | 'custom_form'
  | 'bookings';

interface ModuleActivityLeadsPanelProps {
  business: BusinessProfile;
  moduleType: MiniCrmModuleType;
  issuedPasses?: IssuedOfferPass[];
  stampMembers?: StampMember[];
  stampTarget?: number;
  issuedMemberships?: IssuedMembership[];
  formSubmissions?: CustomFormSubmission[];
  bookings?: Booking[];
  onRefresh?: () => Promise<void> | void;
  onOpenMasterCrm?: () => void;
}

interface MiniCrmRow {
  key: string;
  name: string;
  phone: string;
  email?: string;
  activitySummary: string;
  statusLabel: string;
  statusTone: 'emerald' | 'amber' | 'slate';
  referenceCode?: string;
  interactionsCount: number;
  lastActivityAt: number;
  whatsappDraft: string;
}

const MODULE_META: Record<
  MiniCrmModuleType,
  {
    title: string;
    subtitle: string;
    leadSource?: LeadSourceKey;
    csvPrefix: string;
    emptyTitle: string;
    emptyDesc: string;
  }
> = {
  offers: {
    title: 'Offer Claimants & Recent Activity',
    subtitle: 'Every customer who claimed or redeemed an offer pass syncs automatically with Customers & CRM.',
    leadSource: 'offers',
    csvPrefix: 'Offers_Leads',
    emptyTitle: 'No offer leads yet',
    emptyDesc: 'When customers claim an offer pass on your page, their contact and pass status appear here.',
  },
  stamp_card: {
    title: 'Stamp Card Loyalty Leads & Activity',
    subtitle: 'Track repeat visitors collecting stamps and reach out on WhatsApp with 1 click.',
    leadSource: 'stamp_card',
    csvPrefix: 'StampCard_Leads',
    emptyTitle: 'No stamp card members yet',
    emptyDesc: 'Walk-in customers who scan your counter stamp QR appear here with live stamp progress.',
  },
  membership_pass: {
    title: 'Membership Pass Holders & Activity',
    subtitle: 'View all pass buyers, check-in progress, and send renewal reminders via WhatsApp.',
    leadSource: 'membership_pass',
    csvPrefix: 'Membership_Leads',
    emptyTitle: 'No membership pass holders yet',
    emptyDesc: 'Issued multi-visit passes and member check-ins appear here and sync to Customers & CRM.',
  },
  custom_form: {
    title: 'Form Leads & Recent Submissions',
    subtitle: 'Unique contacts captured from your custom enquiry forms, ready for instant WhatsApp follow-up.',
    leadSource: 'custom_form',
    csvPrefix: 'Form_Leads',
    emptyTitle: 'No form leads yet',
    emptyDesc: 'Submissions from any custom enquiry or collab form appear here grouped by contact.',
  },
  bookings: {
    title: 'Booked Clients & Recent Activity',
    subtitle: 'Client contacts from appointments, stays, rentals, and 1:1 consultations synced with Master CRM.',
    csvPrefix: 'Bookings_Leads',
    emptyTitle: 'No booked client leads yet',
    emptyDesc: 'Customers who schedule bookings or consultations appear here with 1-click WhatsApp follow-up.',
  },
};

export const ModuleActivityLeadsPanel: React.FC<ModuleActivityLeadsPanelProps> = ({
  business,
  moduleType,
  issuedPasses = [],
  stampMembers = [],
  stampTarget = 5,
  issuedMemberships = [],
  formSubmissions = [],
  bookings = [],
  onRefresh,
  onOpenMasterCrm,
}) => {
  const meta = MODULE_META[moduleType];
  const [searchQuery, setSearchQuery] = useState('');
  const [pageLeads, setPageLeads] = useState<PageLeadRecord[]>([]);
  const [bookingCustomers, setBookingCustomers] = useState<Customer[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSyncedLeads = async () => {
    try {
      const leadsPromise = getPageLeads(business).catch(() => []);
      const custPromise =
        moduleType === 'bookings'
          ? getCustomers(business.id).catch(() => [])
          : Promise.resolve([] as Customer[]);

      const [fetchedLeads, fetchedCustomers] = await Promise.all([leadsPromise, custPromise]);
      setPageLeads(fetchedLeads);
      setBookingCustomers(
        fetchedCustomers.filter(
          (c) =>
            c.sourceModule === 'consultation' ||
            c.sourceModule === 'booking' ||
            (c.sourceModules || []).some((m) => m === 'consultation' || m === 'booking')
        )
      );
    } catch {
      // ignore non-fatal sync read errors
    }
  };

  useEffect(() => {
    loadSyncedLeads();
  }, [business.id, business.slug, moduleType]);

  useEffect(() => {
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<{ businessId?: string }>).detail;
      if (!detail?.businessId || detail.businessId === business.id) {
        loadSyncedLeads();
      }
    };
    window.addEventListener(CRM_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(CRM_UPDATED_EVENT, handleSync);
  }, [business.id, business.slug, moduleType]);

  const rows = useMemo<MiniCrmRow[]>(() => {
    const map = new Map<string, MiniCrmRow>();

    const makeKey = (rawPhone?: string, fallbackId?: string): string => {
      const clean = normalizeIndianPhone(rawPhone || '');
      if (clean && clean.length >= 10) return `p:${clean}`;
      return `id:${(fallbackId || Math.random().toString(36)).trim()}`;
    };

    const normalizePhoneDisplay = (rawPhone?: string): string => {
      const clean = normalizeIndianPhone(rawPhone || '');
      return clean && clean.length >= 10 ? clean : (rawPhone || '').trim();
    };

    if (moduleType === 'offers') {
      issuedPasses.forEach((p) => {
        const key = makeKey(p.customerPhone, p.id);
        const phone = normalizePhoneDisplay(p.customerPhone);
        const ts = p.redeemedAt || p.createdAt || 0;
        const existing = map.get(key);
        const isRedeemed = p.status === 'REDEEMED';

        if (!existing) {
          map.set(key, {
            key,
            name: p.customerName || 'Customer',
            phone,
            activitySummary: `${p.offerTitle || 'Offer Pass'} • ${p.passCode}`,
            statusLabel: isRedeemed ? 'Redeemed' : 'Active Pass',
            statusTone: isRedeemed ? 'slate' : 'emerald',
            referenceCode: p.passCode,
            interactionsCount: 1,
            lastActivityAt: ts,
            whatsappDraft: `Hi ${p.customerName || 'there'}, thanks for claiming "${p.offerTitle}" (${p.passCode}) at ${business.name}!`,
          });
        } else {
          existing.interactionsCount += 1;
          if (ts >= existing.lastActivityAt) {
            existing.lastActivityAt = ts;
            existing.activitySummary = `${existing.interactionsCount} passes • Latest: ${p.offerTitle || p.passCode}`;
            existing.referenceCode = p.passCode;
            existing.statusLabel = isRedeemed ? 'Redeemed' : 'Active Pass';
            existing.statusTone = isRedeemed ? 'slate' : 'emerald';
          } else {
            existing.activitySummary = `${existing.interactionsCount} passes • Latest: ${existing.referenceCode || p.passCode}`;
          }
        }
      });
    } else if (moduleType === 'stamp_card') {
      stampMembers.forEach((m) => {
        const key = makeKey(m.phone || m.id, m.id);
        const phone = normalizePhoneDisplay(m.phone || m.id);
        const ts = m.lastStampedAt || m.updatedAt || m.createdAt || 0;
        const ready = (m.stampCount || 0) >= Math.max(1, stampTarget);

        map.set(key, {
          key,
          name: m.name || 'Stamp Member',
          phone,
          activitySummary: `${m.stampCount || 0}/${Math.max(1, stampTarget)} stamps • ${m.totalRewardsRedeemed || 0} rewards redeemed`,
          statusLabel: ready ? 'Reward Ready' : `${m.stampCount || 0} Stamps`,
          statusTone: ready ? 'amber' : 'emerald',
          referenceCode: m.rewardCode,
          interactionsCount: Math.max(1, (m.stampCount || 0) + (m.totalRewardsRedeemed || 0)),
          lastActivityAt: ts,
          whatsappDraft: ready
            ? `Hi ${m.name || 'there'}, your loyalty reward at ${business.name} is unlocked! Show code ${m.rewardCode || ''} on your next visit.`
            : `Hi ${m.name || 'there'}, you have ${m.stampCount || 0}/${Math.max(1, stampTarget)} stamps at ${business.name}. Visit soon to unlock your reward!`,
        });
      });
    } else if (moduleType === 'membership_pass') {
      issuedMemberships.forEach((m) => {
        const key = makeKey(m.customerPhone, m.id);
        const phone = normalizePhoneDisplay(m.customerPhone);
        const ts = m.lastCheckedInAt || m.updatedAt || m.createdAt || 0;
        const isExpired = Boolean(m.expiresAt && Date.now() > m.expiresAt) || m.status === 'expired';
        const isCompleted = (m.remainingVisits ?? 0) <= 0 || m.status === 'completed';
        const statusLabel = isExpired
          ? 'Expired'
          : isCompleted
          ? 'Completed'
          : `${m.remainingVisits}/${m.totalVisits} Left`;
        const statusTone: MiniCrmRow['statusTone'] = isExpired
          ? 'amber'
          : isCompleted
          ? 'slate'
          : 'emerald';

        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            key,
            name: m.customerName || 'Pass Holder',
            phone,
            activitySummary: `${m.planTitle} (${m.passCode}) • ${m.checkInCount || 0} check-ins`,
            statusLabel,
            statusTone,
            referenceCode: m.passCode,
            interactionsCount: 1 + (m.checkInCount || 0),
            lastActivityAt: ts,
            whatsappDraft: `Hi ${m.customerName || 'there'}, your ${m.planTitle} pass (${m.passCode}) at ${business.name} has ${m.remainingVisits} visits remaining.`,
          });
        } else {
          existing.interactionsCount += 1 + (m.checkInCount || 0);
          if (ts >= existing.lastActivityAt) {
            existing.lastActivityAt = ts;
            existing.activitySummary = `${m.planTitle} (${m.passCode}) • ${m.remainingVisits}/${m.totalVisits} visits left`;
            existing.statusLabel = statusLabel;
            existing.statusTone = statusTone;
            existing.referenceCode = m.passCode;
          }
        }
      });
    } else if (moduleType === 'custom_form') {
      formSubmissions.forEach((s) => {
        const key = makeKey(s.submitterPhone, s.id);
        const phone = normalizePhoneDisplay(s.submitterPhone);
        const ts = s.createdAt || 0;
        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            key,
            name: s.submitterName || 'Form Enquiry',
            phone,
            activitySummary: `Submitted "${s.formTitle}"`,
            statusLabel: 'New Lead',
            statusTone: 'emerald',
            referenceCode: s.formSlug,
            interactionsCount: 1,
            lastActivityAt: ts,
            whatsappDraft: `Hi ${s.submitterName || 'there'}, thank you for submitting "${s.formTitle}" on ${business.name}! How can we help?`,
          });
        } else {
          existing.interactionsCount += 1;
          if (ts >= existing.lastActivityAt) {
            existing.lastActivityAt = ts;
            existing.activitySummary = `${existing.interactionsCount} submissions • Latest: "${s.formTitle}"`;
          } else {
            existing.activitySummary = `${existing.interactionsCount} submissions`;
          }
        }
      });
    } else if (moduleType === 'bookings') {
      bookings.forEach((b) => {
        const key = makeKey(b.customerPhone, b.customerEmail || b.id);
        const phone = normalizePhoneDisplay(b.customerPhone);
        const ts = b.updatedAt || b.createdAt || 0;
        const dateLabel = b.bookingDate || b.checkInDate || b.startDate || '';
        const statusLabel = b.status ? b.status.charAt(0).toUpperCase() + b.status.slice(1) : 'Booked';
        const statusTone: MiniCrmRow['statusTone'] =
          b.status === 'confirmed' || b.status === 'completed'
            ? 'emerald'
            : b.status === 'pending'
            ? 'amber'
            : 'slate';

        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            key,
            name: b.customerName || 'Client',
            phone,
            email: b.customerEmail,
            activitySummary: `${b.itemName}${dateLabel ? ` • ${dateLabel}` : ''}${b.bookingTimeSlot ? ` (${b.bookingTimeSlot})` : ''}`,
            statusLabel,
            statusTone,
            referenceCode: b.bookingNumber,
            interactionsCount: 1,
            lastActivityAt: ts,
            whatsappDraft: `Hi ${b.customerName || 'there'}, following up on your booking ${b.bookingNumber} for ${b.itemName} with ${business.name}!`,
          });
        } else {
          existing.interactionsCount += 1;
          if (ts >= existing.lastActivityAt) {
            existing.lastActivityAt = ts;
            existing.activitySummary = `${existing.interactionsCount} bookings • Latest: ${b.itemName}`;
            existing.statusLabel = statusLabel;
            existing.statusTone = statusTone;
            existing.referenceCode = b.bookingNumber;
          }
        }
      });

      bookingCustomers.forEach((c) => {
        const key = makeKey(c.whatsapp || c.phone, c.email || c.id);
        if (!map.has(key)) {
          map.set(key, {
            key,
            name: c.name || 'Client',
            phone: normalizePhoneDisplay(c.whatsapp || c.phone),
            email: c.email,
            activitySummary: `${c.totalBookings || 1} booking(s) synced in CRM`,
            statusLabel: 'Synced CRM',
            statusTone: 'slate',
            interactionsCount: Math.max(1, c.totalBookings || 1),
            lastActivityAt: c.lastInteractionAt || c.firstInteractionAt || 0,
            whatsappDraft: `Hi ${c.name || 'there'}, greetings from ${business.name}! Checking in regarding your session.`,
          });
        }
      });
    }

    // Merge synced canonical pageLeads for this module (catches historical or cross-device leads)
    if (meta.leadSource) {
      pageLeads
        .filter(
          (l) =>
            l.source === meta.leadSource ||
            (Array.isArray(l.sources) && l.sources.includes(meta.leadSource!))
        )
        .forEach((l) => {
          const key = makeKey(l.phone, l.id);
          if (!map.has(key)) {
            const phone = normalizePhoneDisplay(l.phone);
            map.set(key, {
              key,
              name: l.name || 'Customer',
              phone,
              activitySummary:
                l.tags && l.tags.length > 0
                  ? l.tags.slice(0, 2).join(' • ')
                  : 'Synced via Unified CRM',
              statusLabel: 'CRM Synced',
              statusTone: 'slate',
              referenceCode: l.lastPassCode,
              interactionsCount: 1,
              lastActivityAt: l.lastActivityAt || l.updatedAt || l.createdAt || 0,
              whatsappDraft: `Hi ${l.name || 'there'}, thank you for connecting with ${business.name}!`,
            });
          }
        });
    }

    return Array.from(map.values()).sort((a, b) => (b.lastActivityAt || 0) - (a.lastActivityAt || 0));
  }, [
    moduleType,
    issuedPasses,
    stampMembers,
    stampTarget,
    issuedMemberships,
    formSubmissions,
    bookings,
    bookingCustomers,
    pageLeads,
    business.name,
    meta.leadSource,
  ]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        r.activitySummary.toLowerCase().includes(q) ||
        (r.referenceCode || '').toLowerCase().includes(q)
    );
  }, [rows, searchQuery]);

  const totalInteractions = useMemo(
    () => rows.reduce((sum, r) => sum + (r.interactionsCount || 1), 0),
    [rows]
  );

  const recent7dCount = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return rows.filter((r) => (r.lastActivityAt || 0) >= cutoff).length;
  }, [rows]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([loadSyncedLeads(), Promise.resolve(onRefresh?.())]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredRows.length === 0) return;
    const csvRows = filteredRows.map((r) => ({
      Name: r.name,
      WhatsApp: r.phone.length === 10 ? `+91${r.phone}` : r.phone,
      Email: r.email || '',
      Status: r.statusLabel,
      Activity: r.activitySummary,
      ReferenceCode: r.referenceCode || '',
      Interactions: r.interactionsCount,
      LastActivityAt: r.lastActivityAt ? new Date(r.lastActivityAt).toLocaleString('en-IN') : '',
    }));
    exportToCSV(`PageBee_${meta.csvPrefix}_${business.slug || business.id}`, csvRows);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Mini-CRM Header Bar */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-[var(--r16)] p-4 sm:p-5 shadow-[var(--shadow-xs)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[var(--t1)] font-heading flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--g600)] shrink-0" />
              <span>{meta.title}</span>
            </h3>
            <p className="text-xs text-[var(--t2)] mt-0.5">{meta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-3 py-2 rounded-[var(--r10)] bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-xs font-bold text-[var(--t1)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isRefreshing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--g600)]" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-[var(--g600)]" />
              )}
              <span>Sync</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
              className="px-3 py-2 rounded-[var(--r10)] bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-xs font-bold text-[var(--t1)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <Download className="w-3.5 h-3.5 text-[var(--g600)]" />
              <span>Export CSV ({filteredRows.length})</span>
            </button>

            {onOpenMasterCrm && (
              <button
                type="button"
                onClick={onOpenMasterCrm}
                className="px-3.5 py-2 rounded-[var(--r10)] bg-[var(--g600)] hover:bg-[var(--g700)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Open Master CRM</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3-Metric Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1">
          <div className="p-3 rounded-[var(--r12)] bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--t3)]">
              Unique Contacts
            </div>
            <div className="text-xl font-black text-[var(--t1)] font-heading tabular-nums mt-0.5">
              {rows.length}
            </div>
          </div>
          <div className="p-3 rounded-[var(--r12)] bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--t3)]">
              Total Activity
            </div>
            <div className="text-xl font-black text-[var(--g700)] font-heading tabular-nums mt-0.5">
              {totalInteractions}
            </div>
          </div>
          <div className="p-3 rounded-[var(--r12)] bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--t3)]">
              Last 7 Days
            </div>
            <div className="text-xl font-black text-[var(--t1)] font-heading tabular-nums mt-0.5">
              {recent7dCount}
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search leads by name, WhatsApp number, code, or activity..."
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-[var(--border)] rounded-[var(--r10)] bg-[var(--bg)] text-[var(--t1)] focus:outline-[var(--g500)]"
          />
        </div>
      </div>

      {/* Leads List */}
      {filteredRows.length === 0 ? (
        <div className="p-10 text-center bg-[var(--card)] rounded-[var(--r16)] border border-dashed border-[var(--border)] space-y-2">
          <Users className="w-8 h-8 text-[var(--t3)] mx-auto" />
          <h4 className="text-sm font-bold text-[var(--t1)]">{meta.emptyTitle}</h4>
          <p className="text-xs text-[var(--t2)] max-w-md mx-auto">
            {searchQuery ? `No leads matching "${searchQuery}".` : meta.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] shadow-[var(--shadow-xs)] divide-y divide-[var(--border)] overflow-hidden">
          {filteredRows.map((row) => {
            const waHref = buildCrmWhatsAppUrl(row.phone, row.whatsappDraft);
            const badgeClasses =
              row.statusTone === 'emerald'
                ? 'bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)]'
                : row.statusTone === 'amber'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-[var(--bg)] text-[var(--t2)] border-[var(--border)]';

            return (
              <div
                key={row.key}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg)]/60 transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-heading font-extrabold text-sm text-[var(--t1)] truncate">
                      {row.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-[var(--r6)] border text-[10px] font-bold uppercase tracking-wider tabular-nums ${badgeClasses}`}
                    >
                      {row.statusLabel}
                    </span>
                    {row.referenceCode && (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-[var(--r6)] bg-[var(--bg)] text-[var(--t2)] border border-[var(--border)]">
                        {row.referenceCode}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-medium text-[var(--t2)] truncate">
                    {row.activitySummary}
                  </p>

                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-[var(--t3)] font-mono tabular-nums">
                    {row.phone && <span>+91 {row.phone.replace(/^91(\d{10})$/, '$1')}</span>}
                    {row.email && <span>{row.email}</span>}
                    {row.lastActivityAt > 0 && (
                      <span className="inline-flex items-center gap-1 font-sans">
                        <Calendar className="w-3 h-3" />
                        {new Date(row.lastActivityAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {waHref !== '#' && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3.5 py-2 rounded-[var(--r10)] bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
