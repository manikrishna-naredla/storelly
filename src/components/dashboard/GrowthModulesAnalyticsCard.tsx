import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  QrCode,
  Eye,
  Users,
  CheckCircle2,
  TrendingUp,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { BusinessProfile, GrowthModuleAnalyticsRow } from '../../types';
import { getGrowthModuleAnalytics } from '../../services/growthModulesService';

interface GrowthModulesAnalyticsCardProps {
  business: BusinessProfile;
}

export const GrowthModulesAnalyticsCard: React.FC<GrowthModulesAnalyticsCardProps> = ({
  business,
}) => {
  const [rows, setRows] = useState<GrowthModuleAnalyticsRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAnalytics = async () => {
    try {
      setIsLoading(true);
      const data = await getGrowthModuleAnalytics(business);
      setRows(data);
    } catch (err) {
      console.error('Failed to load growth modules analytics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [business.id, business.slug]);

  const totals = rows.reduce(
    (acc, r) => ({
      views: acc.views + r.views,
      qrScans: acc.qrScans + r.qrScans,
      leads: acc.leads + r.leads,
      actions: acc.actions + r.actions,
      redemptions: acc.redemptions + r.redemptions,
    }),
    { views: 0, qrScans: 0, leads: 0, actions: 0, redemptions: 0 }
  );

  const overallConversion =
    totals.views > 0
      ? Math.min(100, Number(((totals.actions / totals.views) * 100).toFixed(1)))
      : 0;

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://storelly.in';

  return (
    <div className="p-5 sm:p-6 rounded-[var(--r16)] bg-white border border-emerald-200/80 shadow-[var(--shadow-xs)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#166534]">
            <QrCode className="w-3.5 h-3.5" />
            <span>Standalone Modules Telemetry</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] font-heading flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#14532D]" />
            <span>Growth &amp; QR Modules Breakdown</span>
          </h3>
          <p className="text-xs text-slate-600">
            Per-module page views, counter QR scans (?src=qr), captured leads, actions, and conversion rate.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAnalytics}
          disabled={isLoading}
          className="self-start sm:self-auto px-3 py-2 rounded-xl bg-[#F6FAF7] hover:bg-emerald-100/70 border border-emerald-200 text-xs font-bold text-[#14532D] inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-emerald-100 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Module Views</span>
            <Eye className="w-3.5 h-3.5 text-[#166534]" />
          </div>
          <div className="text-xl font-black text-[#0F172A] tabular-nums">
            {isLoading ? '—' : totals.views.toLocaleString()}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-emerald-100 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>QR Scans</span>
            <QrCode className="w-3.5 h-3.5 text-[#166534]" />
          </div>
          <div className="text-xl font-black text-[#14532D] tabular-nums">
            {isLoading ? '—' : totals.qrScans.toLocaleString()}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-emerald-100 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Module Leads</span>
            <Users className="w-3.5 h-3.5 text-[#166534]" />
          </div>
          <div className="text-xl font-black text-[#0F172A] tabular-nums">
            {isLoading ? '—' : totals.leads.toLocaleString()}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-emerald-100 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Actions / Claims</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
          </div>
          <div className="text-xl font-black text-[#0F172A] tabular-nums">
            {isLoading ? '—' : totals.actions.toLocaleString()}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-[#14532D] text-white space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-200">
            <span>Avg Conv.</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-200" />
          </div>
          <div className="text-xl font-black tabular-nums">
            {isLoading ? '—' : `${overallConversion}%`}
          </div>
        </div>
      </div>

      {/* Per-Module Breakdown Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F6FAF7] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-600">
              <th className="py-3 px-4">Standalone Module</th>
              <th className="py-3 px-3 text-right">Views</th>
              <th className="py-3 px-3 text-right">QR Scans</th>
              <th className="py-3 px-3 text-right">Leads</th>
              <th className="py-3 px-3 text-right">Actions</th>
              <th className="py-3 px-3 text-right">Redeemed</th>
              <th className="py-3 px-4 text-right">Conv. Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {isLoading ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <tr key={i}>
                  <td colSpan={7} className="py-3 px-4">
                    <div className="h-5 bg-slate-100 rounded animate-pulse" />
                  </td>
                </tr>
              ))
            ) : (
              rows.map((row) => {
                const liveUrl = `${origin}/${business.slug}/${row.routeSuffix}`;
                return (
                  <tr key={row.moduleKey} className="hover:bg-[#F6FAF7]/70 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#0F172A]">{row.label}</div>
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#166534] hover:underline mt-0.5"
                      >
                        <span>/{business.slug}/{row.routeSuffix}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#0F172A] tabular-nums">
                      {row.views.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#14532D] tabular-nums">
                      {row.qrScans.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#0F172A] tabular-nums">
                      {row.leads.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                      {row.actions.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                      {row.redemptions.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#F6FAF7] text-[#14532D] border border-emerald-200 tabular-nums">
                        {row.conversionRate}%
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
