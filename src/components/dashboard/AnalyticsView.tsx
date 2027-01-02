import React, { useState, useEffect } from 'react';
import { isCreatorProfile } from '../../utils/profileHelper';
import {
  TrendingUp,
  ShoppingBag,
  IndianRupee,
  DollarSign,
  Users,
  ArrowUpRight,
  Eye,
  MessageCircle,
  MousePointerClick,
  Sparkles,
} from 'lucide-react';
import { BusinessProfile, AnalyticsSummary } from '../../types';
import { getAnalyticsSummary } from '../../services/firebaseService';
import { CreatorAnalyticsView } from './CreatorAnalyticsView';
import { GrowthModulesAnalyticsCard } from './GrowthModulesAnalyticsCard';
import { getIntentMetadata, resolveEnabledModuleIds } from '../../utils/intentRouting';

interface AnalyticsViewProps {
  business: BusinessProfile;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ business }) => {
  const isCreator = isCreatorProfile(business);
  const enabledModuleIds = resolveEnabledModuleIds(business);
  const hasCommerce =
    enabledModuleIds.includes('storefront') || enabledModuleIds.includes('digital_products');
  const primaryModuleId =
    business.publicPageConfig?.selectedSingleModule ||
    enabledModuleIds[0] ||
    (isCreator ? 'bio' : 'storefront');
  const primaryMeta = getIntentMetadata(primaryModuleId);

  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(!isCreator);

  useEffect(() => {
    if (isCreator) return;
    let isMounted = true;
    async function loadData() {
      try {
        setIsLoading(true);
        const data = await getAnalyticsSummary(business.id);
        if (isMounted) setSummary(data);
      } catch (err) {
        console.error('Error loading analytics:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [business.id, isCreator]);

  if (isCreator) {
    return <CreatorAnalyticsView business={business} />;
  }

  const avgOrderValue =
    summary && summary.totalOrders > 0
      ? Math.round(summary.totalRevenue / summary.totalOrders)
      : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-[var(--t1)] font-heading">
          {hasCommerce
            ? 'Store Analytics & Intelligence'
            : `${primaryMeta?.shortTag || 'Page'} Analytics & Performance`}
        </h2>
        <p className="text-xs sm:text-sm text-[var(--t2)] mt-0.5">
          {hasCommerce
            ? 'Real-time metrics computed directly from your live orders, bookings, and customer records.'
            : `Real-time page views, engagement, and leads tracked for your ${primaryMeta?.label || 'public page'}.`}
        </p>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Gross Revenue (Commerce) or Page Views (Standalone Tools) */}
        <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
              {hasCommerce ? 'Gross Revenue' : 'Page Views'}
            </span>
            <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-[var(--g100)] text-[var(--g600)]">
              {!hasCommerce ? (
                <Eye className="w-4 h-4" />
              ) : business.currencySymbol === '$' ? (
                <DollarSign className="w-4 h-4" />
              ) : (
                <IndianRupee className="w-4 h-4" />
              )}
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
            {isLoading
              ? '...'
              : hasCommerce
              ? `${business.currencySymbol}${(summary?.totalRevenue ?? 0).toLocaleString()}`
              : (summary?.totalViews ?? 0).toLocaleString()}
          </div>
          <p className="text-[11px] font-semibold flex items-center gap-1 text-[var(--g700)]">
            <ArrowUpRight className="w-3 h-3 text-[var(--g600)]" />
            <span>{hasCommerce ? 'Direct storefront revenue' : 'Total public page visits'}</span>
          </p>
        </div>

        {/* Card 2: Total Orders (Commerce) or Engagement / Clicks */}
        <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
              {hasCommerce ? 'Total Orders' : 'CTA Clicks'}
            </span>
            <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-[var(--g100)] text-[var(--g600)]">
              {hasCommerce ? <ShoppingBag className="w-4 h-4" /> : <MousePointerClick className="w-4 h-4" />}
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
            {isLoading
              ? '...'
              : hasCommerce
              ? summary?.totalOrders ?? 0
              : (summary?.totalClicks ?? 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-[var(--t3)]">
            {hasCommerce ? 'Total checkouts processed' : 'Actions & button interactions'}
          </p>
        </div>

        {/* Card 3: Average Order (Commerce) or Enquiries / Activity */}
        <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
              {hasCommerce ? 'Average Order' : 'Bookings & Entries'}
            </span>
            <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-[var(--g100)] text-[var(--g600)]">
              {hasCommerce ? <TrendingUp className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
            {isLoading
              ? '...'
              : hasCommerce
              ? `${business.currencySymbol}${avgOrderValue}`
              : summary?.totalBookings ?? 0}
          </div>
          <p className="text-[11px] text-[var(--t3)]">
            {hasCommerce ? 'Per customer order value' : 'Submitted requests & slots'}
          </p>
        </div>

        {/* Card 4: Customer / Contact Base */}
        <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
              {hasCommerce ? 'Customer Base' : 'Saved Leads'}
            </span>
            <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
            {isLoading ? '...' : summary?.totalCustomers ?? 0}
          </div>
          <p className="text-[11px] text-[var(--t3)]">
            {hasCommerce ? 'Direct buyers in CRM' : 'Verified contacts in Leads CRM'}
          </p>
        </div>
      </div>

      {/* Deep Dive Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-4">
          <h3 className="text-xs font-bold text-[var(--t1)] uppercase tracking-wider font-heading">
            {hasCommerce ? 'Operational Summary' : `${primaryMeta?.shortTag || 'Page'} Summary`}
          </h3>

          <div className="divide-y divide-[var(--border)] text-xs">
            {hasCommerce ? (
              <>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-[var(--t2)]">Active Listed Products / Services</span>
                  <span className="font-bold text-[var(--t1)]">{summary?.totalProducts ?? 0}</span>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-[var(--t2)]">Total Bookings &amp; Inquiries</span>
                  <span className="font-bold text-[var(--t1)]">{summary?.totalBookings ?? 0}</span>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-[var(--t2)]">WhatsApp Commerce Readiness</span>
                  <span className="font-bold text-[var(--g700)] bg-[var(--g100)] px-2 py-0.5 rounded-[var(--r4)] border border-[var(--g200)]">
                    Active 100%
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-[var(--t2)]">Active Module</span>
                  <span className="font-bold text-[var(--t1)]">{primaryMeta?.label || 'Standalone Page'}</span>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-[var(--t2)]">Total Page Views</span>
                  <span className="font-bold text-[var(--t1)]">{summary?.totalViews ?? 0}</span>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <span className="text-[var(--t2)]">Public Link Status</span>
                  <span className="font-bold text-[var(--g700)] bg-[var(--g100)] px-2 py-0.5 rounded-[var(--r4)] border border-[var(--g200)]">
                    Live &amp; Ready
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Growth Recommendations */}
        <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-3">
          <div className="flex items-center gap-2 text-[var(--g600)] font-bold text-xs font-heading">
            <MessageCircle className="w-4 h-4" />
            <span>PageBee.in Growth Tips</span>
          </div>

          <h4 className="text-base font-bold font-heading text-[var(--t1)]">
            {hasCommerce ? 'How to increase your direct sales' : `Get more responses on your ${primaryMeta?.shortTag || 'page'}`}
          </h4>

          {hasCommerce ? (
            <ul className="space-y-2 text-xs text-[var(--t2)]">
              <li className="flex items-start gap-2">
                <span className="text-[var(--g600)] font-bold">•</span>
                <span>
                  <strong className="text-[var(--t1)]">Share WhatsApp Catalog:</strong> Post your public link on your WhatsApp Status and Instagram bio.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[var(--g600)] font-bold">•</span>
                <span>
                  <strong className="text-[var(--t1)]">Print &amp; Display QR Code:</strong> Use the Digital Card view to download and display table/counter QR stands.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[var(--g600)] font-bold">•</span>
                <span>
                  <strong className="text-[var(--t1)]">Launch Festive Offers:</strong> Use the Promotions manager to create discounts for repeat customers.
                </span>
              </li>
            </ul>
          ) : (
            <ul className="space-y-2 text-xs text-[var(--t2)]">
              <li className="flex items-start gap-2">
                <span className="text-[var(--g600)] font-bold">•</span>
                <span>
                  <strong className="text-[var(--t1)]">Share Your Direct Link:</strong> Put your PageBee.in link in WhatsApp messages, Instagram bio, or email signatures.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[var(--g600)] font-bold">•</span>
                <span>
                  <strong className="text-[var(--t1)]">Display Counter QR Stand:</strong> Download your ready-to-print QR poster from Design &amp; Share Link.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[var(--g600)] font-bold">•</span>
                <span>
                  <strong className="text-[var(--t1)]">Add Hero Banner &amp; Socials:</strong> Keep your hero banner and social links updated so visitors trust and engage immediately.
                </span>
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Standalone Growth & QR Modules Breakdown */}
      <GrowthModulesAnalyticsCard business={business} />
    </div>
  );
};
