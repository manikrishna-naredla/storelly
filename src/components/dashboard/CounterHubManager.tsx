import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Instagram,
  Link2,
  Loader2,
  MessageCircle,
  Mic,
  Plus,
  Printer,
  QrCode,
  Save,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { BusinessProfile } from '../../types';
import { updateBusinessProfile, getCanonicalPageBeeUrl, getGrowthModuleUrl } from '../../services/firebaseService';
import {
  buildDefaultCounterHubSettings,
  CounterHubExtraLink,
  CounterHubSettings,
  deleteCounterHubSettings,
  getCounterHubSettings,
  saveCounterHubSettings,
  validateHttpUrl,
} from '../../services/counterModulesService';
import { ConfirmActionModal } from '../common/ConfirmActionModal';

interface CounterHubManagerProps {
  business: BusinessProfile;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
}

export const CounterHubManager: React.FC<CounterHubManagerProps> = ({
  business,
  onBusinessUpdated,
}) => {
  const [settings, setSettings] = useState<CounterHubSettings>(() =>
    buildDefaultCounterHubSettings(business)
  );
  const [hasSavedDoc, setHasSavedDoc] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // New extra link draft
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkError, setNewLinkError] = useState<string | null>(null);

  // Printable A4 Counter QR Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const publicHubUrl = useMemo(
    () => getGrowthModuleUrl(business, '/hub'),
    [business]
  );
  const canonicalHubUrl = useMemo(
    () => getCanonicalPageBeeUrl(business, '/hub'),
    [business]
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await getCounterHubSettings(business.id, business);
        if (!active) return;
        const resolved =
          business.modules?.counter_hub === false
            ? { ...res.settings, isEnabled: false }
            : business.modules?.counter_hub === true || !res.exists
              ? { ...res.settings, isEnabled: true }
              : res.settings;
        setSettings(resolved);
        setHasSavedDoc(res.exists);
      } catch (err) {
        console.error(err);
        showToast('Failed to load Counter Hub settings.', 'error');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [business.id]);

  useEffect(() => {
    if (!isPrintModalOpen) return;
    QRCode.toDataURL(`${publicHubUrl}?src=qr`, {
      width: 380,
      margin: 2,
      color: { dark: '#14532D', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [isPrintModalOpen, publicHubUrl]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const saved = await saveCounterHubSettings(business.id, settings, business);
      setSettings(saved);
      setHasSavedDoc(true);
      const nextModules = { ...(business.modules || {}), counter_hub: saved.isEnabled };
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated?.({ ...business, modules: nextModules });
      showToast('1-Scan Smart Counter Hub saved!');
    } catch (err: any) {
      showToast(err?.message || 'Could not save Counter Hub settings.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleMaster = async () => {
    const prev = settings;
    const next = { ...settings, isEnabled: !settings.isEnabled };
    setSettings(next);
    setIsSaving(true);
    try {
      const saved = await saveCounterHubSettings(business.id, next, business);
      setSettings(saved);
      setHasSavedDoc(true);
      const nextModules = { ...(business.modules || {}), counter_hub: saved.isEnabled };
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated?.({ ...business, modules: nextModules });
      showToast(saved.isEnabled ? 'Smart Counter Hub is now LIVE!' : 'Smart Counter Hub paused.');
    } catch (err: any) {
      setSettings(prev);
      showToast(err?.message || 'Please fix invalid URLs before enabling.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteHub = async () => {
    try {
      await deleteCounterHubSettings(business.id, business);
      setSettings(buildDefaultCounterHubSettings(business));
      const nextModules = { ...(business.modules || {}), counter_hub: false };
      await updateBusinessProfile(business.id, { modules: nextModules }, business).catch(() => {});
      onBusinessUpdated?.({ ...business, modules: nextModules });
      setHasSavedDoc(false);
      setIsDeleteModalOpen(false);
      showToast('Counter Hub configuration deleted and reset.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete Counter Hub configuration.', 'error');
    }
  };

  const handleAddExtraLink = () => {
    setNewLinkError(null);
    const label = newLinkLabel.trim();
    if (!label) {
      setNewLinkError('Please enter a button label.');
      return;
    }
    const check = validateHttpUrl(newLinkUrl);
    if (!check.valid) {
      setNewLinkError(check.error || 'Please paste a valid https:// or http:// URL.');
      return;
    }
    if (settings.extraLinks.length >= 12) {
      setNewLinkError('Maximum 12 extra links allowed.');
      return;
    }
    const nextLink: CounterHubExtraLink = {
      id: `link_${Date.now()}`,
      label: label.slice(0, 80),
      url: check.normalized,
      enabled: true,
    };
    setSettings((prev) => ({
      ...prev,
      extraLinks: [...prev.extraLinks, nextLink],
    }));
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleUpdateExtraLink = (
    id: string,
    patch: Partial<CounterHubExtraLink>
  ) => {
    setSettings((prev) => ({
      ...prev,
      extraLinks: prev.extraLinks.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleDeleteExtraLink = (id: string) => {
    setSettings((prev) => ({
      ...prev,
      extraLinks: prev.extraLinks.filter((item) => item.id !== id),
    }));
  };

  const enabledSectionsCount = useMemo(() => {
    let count = 0;
    if (settings.showOffersGrid) count++;
    if (settings.showStampCard) count++;
    if (settings.whatsappGroup.enabled) count++;
    if (settings.whatsappChat.enabled) count++;
    if (settings.instagram.enabled) count++;
    if (settings.googleReview.enabled) count++;
    if (settings.voiceReview.enabled) count++;
    count += settings.extraLinks.filter((l) => l.enabled).length;
    return count;
  }, [settings]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 text-[#14532D] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#14532D] text-white border-[#166534]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <X className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-[#14532D]/15 flex items-center justify-center text-[#14532D] shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                  1-Scan Smart Counter Hub
                </h2>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    settings.isEnabled
                      ? 'bg-[#F6FAF7] text-[#14532D] border-[#14532D]/25'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {settings.isEnabled ? 'LIVE' : 'PAUSED'}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-0.5">
                One counter QR standee that gives walk-in customers Offers, Loyalty Stamps, WhatsApp Group, Instagram &amp; Reviews in 1 scan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleMaster}
              disabled={isSaving}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                settings.isEnabled
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  : 'bg-[#14532D] text-white border-[#14532D] hover:bg-[#166534]'
              }`}
            >
              {settings.isEnabled ? 'Pause Hub' : 'Enable Counter Hub'}
            </button>

            <a
              href={publicHubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl text-sm font-bold bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/20 hover:bg-emerald-50 inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              Open Hub
            </a>

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 rounded-xl text-sm font-bold bg-[#14532D] text-white hover:bg-[#166534] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print A4 Counter QR
            </button>
          </div>
        </div>

        {/* Public Link Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
            <span className="font-bold text-[#0F172A] shrink-0">Hub URL:</span>
            <span className="font-mono text-[#14532D] truncate">{publicHubUrl}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-semibold text-slate-500">
              {enabledSectionsCount} active block{enabledSectionsCount === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(publicHubUrl);
                showToast('Counter Hub URL copied!');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#F6FAF7] border border-[#14532D]/20 text-xs font-bold text-[#14532D] hover:bg-emerald-50 cursor-pointer"
            >
              Copy URL
            </button>
          </div>
        </div>
      </div>

      {/* Main Editor Form */}
      <form onSubmit={handleSave} className="space-y-5">
        {/* Welcome Headline & Built-In Modules */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Counter Hub Headline
            </label>
            <input
              type="text"
              value={settings.headline}
              onChange={(e) => setSettings({ ...settings, headline: e.target.value })}
              maxLength={140}
              placeholder="Welcome! Scan for Exclusive Offers, Stamps & Reviews"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Show Offers Grid Toggle */}
            <label className="flex items-start justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-[#F6FAF7]/60 cursor-pointer">
              <div className="flex items-start gap-3">
                <Tag className="w-5 h-5 text-[#14532D] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">Active Offers &amp; Gift Passes</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Displays your live 2-column offers grid directly inside the Counter Hub.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showOffersGrid}
                onChange={(e) => setSettings({ ...settings, showOffersGrid: e.target.checked })}
                className="w-5 h-5 accent-[#14532D] rounded cursor-pointer shrink-0 mt-0.5"
              />
            </label>

            {/* Show Stamp Card Toggle */}
            <label className="flex items-start justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-[#F6FAF7]/60 cursor-pointer">
              <div className="flex items-start gap-3">
                <Award className="w-5 h-5 text-[#14532D] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">Digital Stamp Card Link</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Shows a loyalty banner linking customers straight to /{business.slug}/stamp.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showStampCard}
                onChange={(e) => setSettings({ ...settings, showStampCard: e.target.checked })}
                className="w-5 h-5 accent-[#14532D] rounded cursor-pointer shrink-0 mt-0.5"
              />
            </label>
          </div>
        </div>

        {/* Community & Quick Actions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <h3 className="text-base font-bold text-[#0F172A]">
            WhatsApp, Social &amp; Review Actions
          </h3>

          {/* WhatsApp Group */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#14532D]" />
                <span className="text-sm font-bold text-[#0F172A]">VIP WhatsApp Group / Channel</span>
              </div>
              <input
                type="checkbox"
                checked={settings.whatsappGroup.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappGroup: { ...settings.whatsappGroup, enabled: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#14532D] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={settings.whatsappGroup.label}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappGroup: { ...settings.whatsappGroup, label: e.target.value },
                  })
                }
                placeholder="Button label (e.g., Join VIP WhatsApp Group)"
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
              <input
                type="url"
                value={settings.whatsappGroup.url}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappGroup: { ...settings.whatsappGroup, url: e.target.value },
                  })
                }
                placeholder="https://chat.whatsapp.com/..."
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
            </div>
          </div>

          {/* Direct WhatsApp Chat */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#14532D]" />
                <span className="text-sm font-bold text-[#0F172A]">Direct WhatsApp Chat (wa.me)</span>
              </div>
              <input
                type="checkbox"
                checked={settings.whatsappChat.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappChat: { ...settings.whatsappChat, enabled: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#14532D] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={settings.whatsappChat.label}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappChat: { ...settings.whatsappChat, label: e.target.value },
                  })
                }
                placeholder="Button label"
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
              <input
                type="tel"
                value={settings.whatsappChat.phone}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappChat: {
                      ...settings.whatsappChat,
                      phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                    },
                  })
                }
                placeholder="10-digit WhatsApp number"
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
              <input
                type="text"
                value={settings.whatsappChat.defaultMessage}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappChat: { ...settings.whatsappChat, defaultMessage: e.target.value },
                  })
                }
                placeholder="Prefilled message..."
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
            </div>
          </div>

          {/* Instagram */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Instagram className="w-4 h-4 text-[#14532D]" />
                <span className="text-sm font-bold text-[#0F172A]">Instagram Profile</span>
              </div>
              <input
                type="checkbox"
                checked={settings.instagram.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    instagram: { ...settings.instagram, enabled: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#14532D] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={settings.instagram.label}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    instagram: { ...settings.instagram, label: e.target.value },
                  })
                }
                placeholder="Button label (e.g., Follow Us on Instagram)"
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
              <input
                type="url"
                value={settings.instagram.url}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    instagram: { ...settings.instagram, url: e.target.value },
                  })
                }
                placeholder="https://instagram.com/yourhandle"
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
            </div>
          </div>

          {/* Google Review Link */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 text-[#14532D]" />
                <span className="text-sm font-bold text-[#0F172A]">Google Review Direct Link</span>
              </div>
              <input
                type="checkbox"
                checked={settings.googleReview.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    googleReview: { ...settings.googleReview, enabled: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#14532D] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={settings.googleReview.label}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    googleReview: { ...settings.googleReview, label: e.target.value },
                  })
                }
                placeholder="Button label (e.g., Rate Us on Google)"
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
              <input
                type="url"
                value={settings.googleReview.url}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    googleReview: { ...settings.googleReview, url: e.target.value },
                  })
                }
                placeholder="https://g.page/r/..."
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
            </div>
          </div>

          {/* Voice / Text Review Modal Trigger */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Mic className="w-4 h-4 text-[#14532D]" />
                <span className="text-sm font-bold text-[#0F172A]">
                  Voice &amp; Text Review Collector (In-Page Modal)
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.voiceReview.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    voiceReview: { ...settings.voiceReview, enabled: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#14532D] cursor-pointer"
              />
            </div>
            <input
              type="text"
              value={settings.voiceReview.label}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  voiceReview: { ...settings.voiceReview, label: e.target.value },
                })
              }
              placeholder="Button label (e.g., Leave a Quick Voice or Text Review)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#14532D]"
            />
          </div>
        </div>

        {/* Extra Custom Links (Add / Edit / Toggle / Delete) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#14532D]" />
              Extra Custom Links
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Add Wi-Fi instructions, digital menu PDFs, YouTube, Zomato, or Swiggy links (https:// or http:// only).
            </p>
          </div>

          {settings.extraLinks.length > 0 && (
            <div className="space-y-2.5">
              {settings.extraLinks.map((link) => (
                <div
                  key={link.id}
                  className="p-3 rounded-xl border border-slate-200 bg-[#F6FAF7]/50 flex flex-col sm:flex-row sm:items-center gap-2.5"
                >
                  <input
                    type="checkbox"
                    checked={link.enabled}
                    onChange={(e) =>
                      handleUpdateExtraLink(link.id, { enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#14532D] cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) => handleUpdateExtraLink(link.id, { label: e.target.value })}
                    placeholder="Link label"
                    className="sm:w-48 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:border-[#14532D]"
                  />
                  <input
                    type="url"
                    value={link.url}
                    onChange={(e) => handleUpdateExtraLink(link.id, { url: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#14532D]"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteExtraLink(link.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 self-end sm:self-auto cursor-pointer"
                    title="Delete link"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add New Extra Link Row */}
          <div className="p-3.5 rounded-xl border border-dashed border-[#14532D]/30 bg-[#F6FAF7]/40 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => {
                  setNewLinkLabel(e.target.value);
                  setNewLinkError(null);
                }}
                placeholder="Label (e.g., Order on Zomato)"
                className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#14532D]"
              />
              <input
                type="url"
                value={newLinkUrl}
                onChange={(e) => {
                  setNewLinkUrl(e.target.value);
                  setNewLinkError(null);
                }}
                placeholder="https://example.com"
                className="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#14532D]"
              />
              <button
                type="button"
                onClick={handleAddExtraLink}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-[#166534] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Link
              </button>
            </div>
            {newLinkError && (
              <p className="text-xs font-semibold text-rose-600">{newLinkError}</p>
            )}
          </div>
        </div>

        {/* Footer Save / Delete Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {hasSavedDoc ? (
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-rose-200 bg-white text-rose-600 text-sm font-bold hover:bg-rose-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete Hub Setup
            </button>
          ) : (
            <div />
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#166534] inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Counter Hub
          </button>
        </div>
      </form>

      {/* PRINTABLE A4 COUNTER HUB QR STANDEE MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0 print:static">
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              #pagebee-hub-a4-poster, #pagebee-hub-a4-poster * { visibility: visible !important; }
              #pagebee-hub-a4-poster {
                position: fixed !important;
                inset: 0 !important;
                width: 100% !important;
                max-width: none !important;
                margin: 0 !important;
                box-shadow: none !important;
                border: none !important;
              }
            }
          `}</style>
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 print:hidden">
              <h3 className="text-base font-bold text-[#0F172A]">
                A4 Smart Counter Hub QR Standee
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-[#166534] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print A4 Standee
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              id="pagebee-hub-a4-poster"
              className="p-8 sm:p-10 bg-white text-center space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] text-xs font-extrabold uppercase tracking-wider">
                <QrCode className="w-4 h-4" />
                1-Scan Smart Counter Hub
              </div>

              <div>
                <h2 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">
                  {business.name}
                </h2>
                <p className="text-lg font-bold text-[#14532D] mt-2">
                  Scan for Offers, WhatsApp Group &amp; Reviews
                </p>
              </div>

              <div className="inline-block p-5 rounded-3xl bg-[#F6FAF7] border-2 border-[#14532D]/20">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Smart Counter Hub QR"
                    className="w-64 h-64 mx-auto rounded-xl bg-white p-2"
                  />
                ) : (
                  <div className="w-64 h-64 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#14532D]" />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-[#14532D]">
                {settings.showOffersGrid && (
                  <span className="px-3 py-1 rounded-full bg-[#F6FAF7] border border-[#14532D]/15">
                    Instant Offers
                  </span>
                )}
                {settings.showStampCard && (
                  <span className="px-3 py-1 rounded-full bg-[#F6FAF7] border border-[#14532D]/15">
                    Loyalty Stamps
                  </span>
                )}
                {settings.whatsappGroup.enabled && (
                  <span className="px-3 py-1 rounded-full bg-[#F6FAF7] border border-[#14532D]/15">
                    VIP WhatsApp Group
                  </span>
                )}
                {(settings.googleReview.enabled || settings.voiceReview.enabled) && (
                  <span className="px-3 py-1 rounded-full bg-[#F6FAF7] border border-[#14532D]/15">
                    Quick Reviews
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs font-mono text-slate-500 break-all">{canonicalHubUrl.replace(/^https?:\/\//, '')}</p>
                <p className="text-[11px] font-semibold text-slate-400">
                  Powered by <span className="font-extrabold text-[#14532D]">PageBee.in</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      <ConfirmActionModal
        isOpen={isDeleteModalOpen}
        title="Delete Counter Hub Setup?"
        message="This removes your saved Counter Hub configuration and pauses the /{slug}/hub page until you save again."
        confirmText="Delete Hub Setup"
        isDestructive={true}
        onConfirm={handleDeleteHub}
        onCancel={() => setIsDeleteModalOpen(false)}
      />
    </div>
  );
};
