import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Loader2,
  MessageCircle,
  QrCode,
  Users,
  AlertCircle,
} from 'lucide-react';
import { BusinessProfile, PageLeadRecord, VipLead } from '../../types';
import { updateBusinessProfile } from '../../services/firebaseService';
import {
  getPageLeads,
  getVipLeads,
  normalizeIndianPhone,
} from '../../services/growthModulesService';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import { ModuleQrModal } from '../common/ModuleQrModal';

interface VipClubManagerProps {
  business: BusinessProfile;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
  onOpenCrm?: () => void;
}

export const VipClubManager: React.FC<VipClubManagerProps> = ({
  business,
  onBusinessUpdated,
  onOpenCrm,
}) => {
  const [isEnabled, setIsEnabled] = useState<boolean>(business.modules?.vip_club !== false);
  const [isToggling, setIsToggling] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [vipMembers, setVipMembers] = useState<
    Array<{ phone: string; name: string; joinedAt: number }>
  >([]);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://storelly.in';
  const standaloneUrl = `${origin}/${business.slug}/vip`;

  useEffect(() => {
    setIsEnabled(business.modules?.vip_club !== false);
  }, [business.modules?.vip_club]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const [pageLeads, legacyLeads] = await Promise.all([
          getPageLeads(business).catch(() => [] as PageLeadRecord[]),
          getVipLeads(business.id).catch(() => [] as VipLead[]),
        ]);
        if (!active) return;

        const map = new Map<string, { phone: string; name: string; joinedAt: number }>();

        pageLeads
          .filter((l) => l.source === 'vip_club' || (l.sources || []).includes('vip_club'))
          .forEach((l) => {
            const p = normalizeIndianPhone(l.phone);
            if (!p) return;
            map.set(p, {
              phone: p,
              name: l.name || 'VIP Member',
              joinedAt: l.lastActivityAt || l.createdAt || 0,
            });
          });

        legacyLeads
          .filter((l) => !String(l.source || '').toLowerCase().includes('stamp'))
          .forEach((l) => {
            const p = normalizeIndianPhone(l.phone);
            if (!p) return;
            if (!map.has(p)) {
              map.set(p, {
                phone: p,
                name: l.name || 'VIP Member',
                joinedAt: l.createdAt || 0,
              });
            }
          });

        setVipMembers(Array.from(map.values()).sort((a, b) => b.joinedAt - a.joinedAt));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [business.id, business.slug, business.ownerId]);

  const handleToggleEnabled = async () => {
    const nextVal = !isEnabled;
    setIsEnabled(nextVal);
    setIsToggling(true);
    try {
      const nextModules = { ...(business.modules || {}), vip_club: nextVal };
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated?.({ ...business, modules: nextModules });
      showToast(nextVal ? 'VIP Offer Club is now LIVE!' : 'VIP Offer Club paused.');
    } catch (err: any) {
      setIsEnabled(!nextVal);
      showToast(err?.message || 'Could not update module status.', 'error');
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#14532D] text-white border-[#166534]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                  VIP Offer Club
                </h2>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    isEnabled
                      ? 'bg-[#F6FAF7] text-[#14532D] border-[#14532D]/25'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {isEnabled ? 'ACTIVE' : 'PAUSED'}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-0.5">
                Standalone VIP signup page to build your own WhatsApp deal list — automatically tagged &ldquo;VIP Club&rdquo; in Customer CRM.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleEnabled}
              disabled={isToggling}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                isEnabled
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  : 'bg-[#14532D] text-white border-[#14532D] hover:bg-[#166534]'
              }`}
            >
              {isEnabled ? 'Pause Module' : 'Activate Module'}
            </button>
            <button
              type="button"
              onClick={() => setIsQrOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#14532D] hover:bg-[#166534] text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              QR &amp; A4 Standee
            </button>
          </div>
        </div>

        {/* Standalone URL Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="font-extrabold text-[#0F172A] shrink-0">Standalone URL:</span>
            <span className="font-mono font-semibold text-[#14532D] truncate">{standaloneUrl}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(standaloneUrl);
                setCopiedUrl(true);
                showToast('VIP Club URL copied!');
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy URL'}
            </button>
            <a
              href={standaloneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#14532D]" />
              Open Live
            </a>
          </div>
        </div>
      </div>

      {/* Recent VIP Signups */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F6FAF7] text-[#14532D] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                VIP Members ({vipMembers.length})
              </h3>
              <p className="text-xs text-slate-500">
                Deduplicated by 10-digit WhatsApp number &amp; synced to Customer CRM
              </p>
            </div>
          </div>

          {onOpenCrm && (
            <button
              type="button"
              onClick={onOpenCrm}
              className="px-3.5 py-2 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold cursor-pointer"
            >
              Open Full CRM &amp; Export CSV →
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="py-10 text-center">
            <Loader2 className="w-6 h-6 text-[#14532D] animate-spin mx-auto" />
          </div>
        ) : vipMembers.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 bg-[#F6FAF7] rounded-2xl border border-dashed border-slate-200">
            No VIP Club members yet. Print your QR standee or share /{business.slug}/vip on WhatsApp &amp; Instagram!
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {vipMembers.slice(0, 20).map((m) => (
              <div
                key={m.phone}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] truncate">{m.name}</p>
                  <p className="text-xs font-mono text-slate-500">+91 {m.phone}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {m.joinedAt > 0 && (
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      {new Date(m.joinedAt).toLocaleDateString()}
                    </span>
                  )}
                  <a
                    href={buildWhatsAppLink(
                      m.phone,
                      `Hi ${m.name}! Thanks for joining ${business.name}'s VIP Offer Club. Here is an exclusive offer for you!`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ModuleQrModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        title="Join Our VIP Offer Club"
        subtitle={`Scan to get secret WhatsApp drops, festival discounts & gift passes from ${business.name}.`}
        badge="Standalone VIP Club"
        url={standaloneUrl}
        businessName={business.name}
        logoUrl={business.logo || business.profileImage}
        accentColor="emerald"
      />
    </div>
  );
};
