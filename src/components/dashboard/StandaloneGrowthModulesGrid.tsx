import React, { useState } from 'react';
import {
  Tag,
  Award,
  QrCode,
  Film,
  Crown,
  Star,
  Copy,
  Check,
  ExternalLink,
  Sliders,
  Loader2,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Ticket,
  ListOrdered,
} from 'lucide-react';
import { BusinessProfile, GrowthModuleKey } from '../../types';
import { updateBusiness, getGrowthModuleUrl, getCanonicalPageBeeUrl } from '../../services/firebaseService';
import {
  buildDefaultCounterHubSettings,
  DEFAULT_STAMP_CARD_SETTINGS,
  getStampCardSettings,
  saveStampCardSettings,
  getCounterHubSettings,
  saveCounterHubSettings,
} from '../../services/counterModulesService';
import {
  isValid10DigitPhone,
  normalizeIndianPhone,
} from '../../services/growthModulesService';
import { ModuleQrModal } from '../common/ModuleQrModal';
import { DashboardTab } from './Sidebar';

interface StandaloneGrowthModulesGridProps {
  business: BusinessProfile;
  setActiveTab: (tab: DashboardTab) => void;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
}

interface ModuleCardMeta {
  key: GrowthModuleKey | string;
  title: string;
  subtitle: string;
  routeSuffix: string;
  tab: DashboardTab;
  icon: React.ElementType;
  standeeHeadline: string;
  standeeSubtext: string;
}

const MODULE_CARDS: ModuleCardMeta[] = [
  {
    key: 'offers',
    title: 'Offers & Gift Passes',
    subtitle: 'Claimable counter passes & instant discounts',
    routeSuffix: 'offers',
    tab: 'offers',
    icon: Tag,
    standeeHeadline: 'Scan & Claim Today’s Counter Offer',
    standeeSubtext: 'Unlock an instant pass code and show it at billing',
  },
  {
    key: 'membership_passes',
    title: 'Service & Membership Passes',
    subtitle: 'Visit-based salon, gym & grooming passes',
    routeSuffix: 'passes',
    tab: 'membership_passes',
    icon: Ticket,
    standeeHeadline: 'Scan & Join Membership Pass',
    standeeSubtext: 'Unlock visit passes with QR check-in & WhatsApp confirmation',
  },
  {
    key: 'stamp_card',
    title: 'Digital Stamp Card',
    subtitle: 'Anti-cheat punch card & repeat rewards',
    routeSuffix: 'stamp',
    tab: 'stamp_card',
    icon: Award,
    standeeHeadline: 'Collect a Loyalty Stamp',
    standeeSubtext: 'Scan at every visit to unlock your free reward',
  },
  {
    key: 'counter_hub',
    title: '1-Scan Counter Hub',
    subtitle: 'Google review, Instagram, WiFi & offers in 1 QR',
    routeSuffix: 'hub',
    tab: 'counter_hub',
    icon: QrCode,
    standeeHeadline: 'Scan for WiFi, Offers & Reviews',
    standeeSubtext: 'Everything in one instant counter card — zero app needed',
  },
  {
    key: 'reel_finder',
    title: 'Reel Code Finder',
    subtitle: 'Search #104 codes from Instagram Reels',
    routeSuffix: 'reels',
    tab: 'reel_finder',
    icon: Film,
    standeeHeadline: 'Find Items Seen on Our Reels',
    standeeSubtext: 'Enter the #code from any reel to jump straight to it',
  },
  {
    key: 'vip_club',
    title: 'VIP Offer Club',
    subtitle: '1-tap WhatsApp VIP list for festive drops',
    routeSuffix: 'vip',
    tab: 'vip_club',
    icon: Crown,
    standeeHeadline: 'Join Our VIP WhatsApp Club',
    standeeSubtext: 'Get private deals & early festival drops first',
  },
  {
    key: 'rate_card',
    title: 'Digital Rate Card & Menu',
    subtitle: 'Fast searchable service & price list',
    routeSuffix: 'menu',
    tab: 'rate_card',
    icon: ListOrdered,
    standeeHeadline: 'Scan for Rate Card & Services',
    standeeSubtext: 'View transparent pricing and book instantly via WhatsApp',
  },
  {
    key: 'reviews',
    title: 'Customer Reviews Hub',
    subtitle: 'Text, voice & video testimonials wall',
    routeSuffix: 'reviews',
    tab: 'reviews',
    icon: Star,
    standeeHeadline: 'Loved Your Visit? Leave a Review',
    standeeSubtext: 'Share a quick text, voice, or video review in 15 seconds',
  },
];

export const StandaloneGrowthModulesGrid: React.FC<StandaloneGrowthModulesGridProps> = ({
  business,
  setActiveTab,
  onBusinessUpdated,
}) => {
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeQrModule, setActiveQrModule] = useState<ModuleCardMeta | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3800);
  };

  const getModuleUrl = (suffix: string) => getGrowthModuleUrl(business, `/${suffix}`);
  const getModuleCaptionUrl = (suffix: string) => getCanonicalPageBeeUrl(business, `/${suffix}`);

  const isModuleEnabled = (key: GrowthModuleKey | string): boolean => {
    const m = business.modules;
    if (!m) return true;
    if (m[key as keyof typeof m] === false) return false;
    return true;
  };

  const handleToggleModule = async (key: GrowthModuleKey | string) => {
    const nextEnabled = !isModuleEnabled(key);
    try {
      setTogglingKey(key);
      const updatedModules = {
        ...(business.modules || {}),
        [key]: nextEnabled,
      };
      await updateBusiness(business.id, { modules: updatedModules as any }, business);

      // Keep dedicated counter settings in sync when toggling Stamp Card or Counter Hub
      if (key === 'stamp_card') {
        const currentRes = await getStampCardSettings(business.id).catch(() => null);
        await saveStampCardSettings(
          business.id,
          { ...(currentRes?.settings || DEFAULT_STAMP_CARD_SETTINGS), isEnabled: nextEnabled },
          business
        );
      } else if (key === 'counter_hub') {
        const currentRes = await getCounterHubSettings(business.id, business).catch(() => null);
        const baseHub = currentRes?.settings || buildDefaultCounterHubSettings(business);
        const cleanWaPhone = normalizeIndianPhone(baseHub.whatsappChat?.phone || '');
        const safeWhatsappChat = {
          ...baseHub.whatsappChat,
          phone: cleanWaPhone,
          enabled: Boolean(baseHub.whatsappChat?.enabled) && isValid10DigitPhone(cleanWaPhone),
        };
        await saveCounterHubSettings(
          business.id,
          {
            ...baseHub,
            whatsappChat: safeWhatsappChat,
            isEnabled: nextEnabled,
          },
          business
        );
      }

      onBusinessUpdated?.({
        ...business,
        modules: updatedModules as any,
      });
      const label = MODULE_CARDS.find((m) => m.key === key)?.title || 'Module';
      showToast(`${label} is now ${nextEnabled ? 'Active' : 'Paused'}!`);
    } catch (err: any) {
      console.error(`Failed to toggle module ${key}:`, err);
      showToast(err?.message || `Could not update module status.`, 'error');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleToggleStorefrontPills = async () => {
    const nextValue = !Boolean(business.modules?.storefront_growth_pills);
    try {
      setTogglingKey('storefront_growth_pills');
      const updatedModules = {
        ...(business.modules || {}),
        storefront_growth_pills: nextValue,
      };
      await updateBusiness(business.id, { modules: updatedModules as any }, business);
      onBusinessUpdated?.({
        ...business,
        modules: updatedModules as any,
      });
      showToast(nextValue ? 'Storefront module pills enabled.' : 'Storefront module pills hidden.');
    } catch (err: any) {
      console.error('Failed to toggle storefront pills:', err);
      showToast(err?.message || 'Could not update storefront setting.', 'error');
    } finally {
      setTogglingKey(null);
    }
  };

  const storefrontPillsEnabled = Boolean(business.modules?.storefront_growth_pills);

  return (
    <div className="p-5 sm:p-6 rounded-[var(--r16)] bg-white border border-emerald-200/80 shadow-[var(--shadow-xs)] space-y-5 relative">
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#166534]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Independent Standalone URLs &amp; Counter QRs</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] font-heading">
            Growth &amp; QR Modules
          </h3>
          <p className="text-xs text-slate-600 max-w-2xl">
            Each module runs on its own fast, zero-login link and prints its own A4 counter standee — keeping your main storefront clean and fast.
          </p>
        </div>

        {/* Opt-in lightweight storefront link pills toggle */}
        <button
          type="button"
          onClick={handleToggleStorefrontPills}
          disabled={togglingKey === 'storefront_growth_pills'}
          className={`self-start lg:self-auto px-3.5 py-2.5 rounded-xl border text-left transition flex items-center gap-3 cursor-pointer ${
            storefrontPillsEnabled
              ? 'bg-[#F6FAF7] border-[#166534] text-[#0F172A]'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-[#F6FAF7]'
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#0F172A]">
              Show lightweight module pills on main Storefront
            </div>
            <div className="text-[10px] text-slate-500">
              {storefrontPillsEnabled
                ? 'Active module quick-link chips visible on storefront'
                : 'Off by default — main storefront stays 100% catalog-only'}
            </div>
          </div>
          {togglingKey === 'storefront_growth_pills' ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#166534] shrink-0" />
          ) : storefrontPillsEnabled ? (
            <ToggleRight className="w-7 h-7 text-[#14532D] shrink-0" />
          ) : (
            <ToggleLeft className="w-7 h-7 text-slate-400 shrink-0" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODULE_CARDS.map((mod) => {
          const Icon = mod.icon;
          const enabled = isModuleEnabled(mod.key);
          const url = getModuleUrl(mod.routeSuffix);
          const isToggling = togglingKey === mod.key;

          return (
            <div
              key={mod.key}
              className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                enabled
                  ? 'bg-[#F6FAF7]/70 border-emerald-200 hover:border-[#166534]/50'
                  : 'bg-slate-50/70 border-dashed border-slate-300 opacity-85'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        enabled
                          ? 'bg-[#14532D] text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-extrabold text-[#0F172A] truncate">
                        {mod.title}
                      </h4>
                      <p className="text-[11px] text-slate-600 line-clamp-1">
                        {mod.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleModule(mod.key)}
                    disabled={isToggling}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer transition shrink-0 ${
                      enabled
                        ? 'bg-emerald-100 text-[#14532D] border-emerald-300 hover:bg-emerald-200'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {isToggling ? '...' : enabled ? 'Active' : 'Paused'}
                  </button>
                </div>

                {/* Standalone URL */}
                <div className="px-3 py-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#0F172A] truncate">
                    /{business.slug}/{mod.routeSuffix}
                  </span>
                  <span className="text-[10px] font-bold text-[#166534] bg-[#F6FAF7] px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                    Standalone
                  </span>
                </div>
              </div>

              {/* Action Row */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(url);
                    setCopiedKey(mod.key);
                    setTimeout(() => setCopiedKey(null), 1800);
                  }}
                  className="py-2 px-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] font-bold text-[#0F172A] flex items-center justify-center gap-1 cursor-pointer transition"
                  title="Copy standalone URL"
                >
                  {copiedKey === mod.key ? (
                    <Check className="w-3.5 h-3.5 text-[#166534]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  <span className="hidden sm:inline">{copiedKey === mod.key ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveQrModule(mod)}
                  className="py-2 px-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] font-bold text-[#0F172A] flex items-center justify-center gap-1 cursor-pointer transition"
                  title="QR & Printable A4 Standee"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#166534]" />
                  <span className="hidden sm:inline">QR</span>
                </button>

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] font-bold text-[#0F172A] flex items-center justify-center gap-1 transition"
                  title="Open Live Page"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Open</span>
                </a>

                <button
                  type="button"
                  onClick={() => setActiveTab(mod.tab)}
                  className="py-2 px-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  title={`Manage ${mod.title}`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>Manage</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {activeQrModule && (
        <ModuleQrModal
          isOpen={true}
          onClose={() => setActiveQrModule(null)}
          title={activeQrModule.title}
          subtitle={activeQrModule.standeeSubtext}
          badge={activeQrModule.standeeHeadline}
          url={getModuleUrl(activeQrModule.routeSuffix)}
          captionUrl={getModuleCaptionUrl(activeQrModule.routeSuffix)}
          businessName={business.name}
          logoUrl={business.logoUrl}
        />
      )}
    </div>
  );
};
