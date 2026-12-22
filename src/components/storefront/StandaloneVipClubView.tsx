import React, { useEffect } from 'react';
import {
  ArrowLeft,
  Crown,
  Gift,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { VipOfferClubCard } from './VipOfferClubCard';

interface StandaloneVipClubViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandaloneVipClubView: React.FC<StandaloneVipClubViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  useGrowthModuleAnalytics(business.id, 'vip_club', { disableAutoView: isOwner });

  useEffect(() => {
    document.title = `VIP Offer Club — ${business.name}`;
  }, [business.name]);

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#0F172A] flex flex-col">
      {isOwner && onBackToDashboard && (
        <div className="sticky top-0 z-50 bg-[#14532D] text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview</span>
            <span className="text-emerald-100 hidden sm:inline">
              • Standalone VIP Offer Club (/{business.slug}/vip)
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
        </div>
      )}

      <header className="bg-white border-b border-emerald-900/10">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {business.logo || business.profileImage ? (
              <img
                src={business.logo || business.profileImage}
                alt={business.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0 bg-white"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[#14532D] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                {business.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#166534]">
                <Crown className="w-3 h-3" />
                VIP Member Access
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#0F172A] truncate">
                {business.name}
              </h1>
              {(business.city || business.address) && (
                <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-[#14532D] shrink-0" />
                  <span className="truncate">{business.city || business.address}</span>
                </p>
              )}
            </div>
          </div>

          <a
            href={`/store/${business.slug}`}
            className="px-3 py-2 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Store</span>
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <VipOfferClubCard business={business} variant="storefront" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6FAF7] text-[#14532D] flex items-center justify-center">
              <Gift className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-extrabold text-[#0F172A]">Secret Drops</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              First access to festival vouchers and counter gift passes.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6FAF7] text-[#14532D] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-extrabold text-[#0F172A]">Member-Only Perks</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Priority invitations and special discounts shared on WhatsApp.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-[#F6FAF7] text-[#14532D] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-extrabold text-[#0F172A]">Zero Spam</h2>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              100% free to join. Direct updates only from {business.name}.
            </p>
          </div>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-slate-500">
        Powered by <span className="font-bold text-[#14532D]">PageBee.in</span>
      </footer>
    </div>
  );
};
