import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  Loader2,
  MapPin,
  MessageCircle,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  Copy,
  Check,
} from 'lucide-react';
import QRCode from 'qrcode';
import { BusinessProfile } from '../../types';
import { updateBusinessProfile, getCanonicalPageBeeUrl, getGrowthModuleUrl } from '../../services/firebaseService';
import {
  buildWhatsAppLink,
  DEFAULT_STAMP_CARD_SETTINGS,
  deleteStampMember,
  getStampCardSettings,
  listStampMembers,
  redeemAndResetStampMember,
  resetStampCardSettings,
  saveStampCardSettings,
  StampCardSettings,
  StampMember,
} from '../../services/counterModulesService';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { ModuleActivityLeadsPanel } from './ModuleActivityLeadsPanel';
import { notifyCrmUpdated } from '../../services/crmSyncService';

interface StampCardManagerProps {
  business: BusinessProfile;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
  onOpenCrm?: () => void;
}

export const StampCardManager: React.FC<StampCardManagerProps> = ({
  business,
  onBusinessUpdated,
  onOpenCrm,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [subTab, setSubTab] = useState<'setup' | 'members' | 'leads'>('setup');
  const [settings, setSettings] = useState<StampCardSettings>({
    ...DEFAULT_STAMP_CARD_SETTINGS,
  });
  const [members, setMembers] = useState<StampMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Counter Lookup & Member Actions
  const [searchQuery, setSearchQuery] = useState('');
  const [redeemingPhone, setRedeemingPhone] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StampMember | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Printable A4 Counter QR Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3800);
  };

  const publicStampUrl = useMemo(
    () => getGrowthModuleUrl(business, '/stamp'),
    [business]
  );
  const canonicalStampUrl = useMemo(
    () => getCanonicalPageBeeUrl(business, '/stamp'),
    [business]
  );

  const loadAll = async () => {
    setIsLoading(true);
    try {
      const { settings: loadedSettings, exists } = await getStampCardSettings(business.id);
      const resolvedSettings =
        business.modules?.stamp_card === false
          ? { ...loadedSettings, isEnabled: false }
          : business.modules?.stamp_card === true || !exists
            ? { ...loadedSettings, isEnabled: true }
            : loadedSettings;
      setSettings(resolvedSettings);

      try {
        const loadedMembers = await listStampMembers(business.id);
        setMembers(loadedMembers);
      } catch (memberErr: any) {
        console.warn('Stamp members load notice:', memberErr);
        setMembers([]);
      }
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to load stamp card data.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [business.id]);

  useEffect(() => {
    if (!isPrintModalOpen) return;
    QRCode.toDataURL(`${publicStampUrl}?src=qr`, {
      width: 360,
      margin: 2,
      color: { dark: '#14532D', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [isPrintModalOpen, publicStampUrl]);

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const saved = await saveStampCardSettings(business.id, settings, business);
      setSettings(saved);
      const nextModules = { ...(business.modules || {}), stamp_card: saved.isEnabled };
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated?.({ ...business, modules: nextModules });
      showToast('Digital Stamp Card settings saved!');
    } catch (err: any) {
      showToast(err?.message || 'Could not save stamp card settings.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnabled = async () => {
    const prev = settings;
    const next = { ...settings, isEnabled: !settings.isEnabled };
    setSettings(next);
    setIsSaving(true);
    try {
      const saved = await saveStampCardSettings(business.id, next, business);
      setSettings(saved);
      const nextModules = { ...(business.modules || {}), stamp_card: saved.isEnabled };
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated?.({ ...business, modules: nextModules });
      showToast(saved.isEnabled ? 'Digital Stamp Card is now LIVE!' : 'Digital Stamp Card paused.');
    } catch (err: any) {
      setSettings(prev);
      showToast(err?.message || 'Could not update status.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCaptureShopLocation = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const updated: StampCardSettings = {
          ...settings,
          shopLat: lat,
          shopLng: lng,
        };
        setSettings(updated);
        try {
          const saved = await saveStampCardSettings(business.id, updated, business);
          setSettings(saved);
          showToast('Shop GPS location saved for anti-cheat verification!');
        } catch (err: any) {
          showToast(err?.message || 'Captured coordinates, please click Save.', 'error');
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission was denied. Please allow location access in your browser site settings and try again.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGeoError('Unable to determine your location right now. Ensure GPS/Location is turned on.');
        } else if (err.code === err.TIMEOUT) {
          setGeoError('Location request timed out. Please move near a window or try again.');
        } else {
          setGeoError('Could not read shop location. Please try again.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleClearLocation = async () => {
    const updated: StampCardSettings = { ...settings, shopLat: null, shopLng: null };
    setSettings(updated);
    setGeoError(null);
    try {
      const saved = await saveStampCardSettings(business.id, updated, business);
      setSettings(saved);
      showToast('Shop geofence cleared (customers can stamp without GPS check).');
    } catch (err: any) {
      showToast(err?.message || 'Could not clear location.', 'error');
    }
  };

  const handleResetSettings = async () => {
    try {
      const fresh = await resetStampCardSettings(business.id, business);
      setSettings(fresh);
      const nextModules = { ...(business.modules || {}), stamp_card: fresh.isEnabled };
      await updateBusinessProfile(business.id, { modules: nextModules }, business).catch(() => {});
      onBusinessUpdated?.({ ...business, modules: nextModules });
      setGeoError(null);
      setIsResetModalOpen(false);
      showToast('Stamp Card settings reset to defaults.');
    } catch (err: any) {
      showToast(err?.message || 'Reset failed.', 'error');
    }
  };

  const handleRedeemAndReset = async (member: StampMember) => {
    setRedeemingPhone(member.phone);
    try {
      const updated = await redeemAndResetStampMember(business.id, member.phone, {
        ownerId: business.ownerId,
        pageSlug: business.slug,
      });
      setMembers((prev) => prev.map((m) => (m.phone === member.phone ? updated : m)));
      notifyCrmUpdated(business.id);
      showToast(`Reward confirmed for ${member.name}! Card reset to 0 stamps.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to redeem reward.', 'error');
    } finally {
      setRedeemingPhone(null);
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteTarget) return;
    try {
      await deleteStampMember(business.id, deleteTarget.phone);
      setMembers((prev) => prev.filter((m) => m.phone !== deleteTarget.phone));
      notifyCrmUpdated(business.id);
      showToast(`Removed ${deleteTarget.name} from stamp card members.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not delete member.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const readyRewardsCount = useMemo(
    () => members.filter((m) => m.rewardStatus === 'READY').length,
    [members]
  );

  const totalRedeemedCount = useMemo(
    () => members.reduce((acc, m) => acc + (m.totalRewardsRedeemed || 0), 0),
    [members]
  );

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    const stripped = q.replace(/^rwd-/, '');
    return members.filter((m) => {
      const code = (m.rewardCode || '').toLowerCase();
      return (
        m.phone.includes(q) ||
        m.name.toLowerCase().includes(q) ||
        code.includes(q) ||
        (stripped && code.includes(stripped))
      );
    });
  }, [members, searchQuery]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 text-[#14532D] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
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

      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-[#14532D]/15 flex items-center justify-center text-[#14532D]">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                    Digital Stamp Card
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
                  Turn walk-in buyers into repeat regulars with anti-cheat cooldown & shop GPS verification.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleEnabled}
              disabled={isSaving}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                settings.isEnabled
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  : 'bg-[#14532D] text-white border-[#14532D] hover:bg-[#166534]'
              }`}
            >
              {settings.isEnabled ? 'Pause Card' : 'Enable Stamp Card'}
            </button>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(publicStampUrl);
                setCopiedUrl(true);
                showToast('Standalone Stamp Card URL copied!');
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="px-3.5 py-2.5 rounded-xl text-sm font-bold bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/20 hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedUrl ? 'Copied' : 'Copy URL'}
            </button>

            <a
              href={publicStampUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl text-sm font-bold bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/20 hover:bg-emerald-50 inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              Open Live
            </a>

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 rounded-xl text-sm font-bold bg-[#14532D] text-white hover:bg-[#166534] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print A4 Stamp QR
            </button>
          </div>
        </div>

        {/* Quick KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
          <div className="bg-[#F6FAF7] rounded-xl p-3.5 border border-[#14532D]/10">
            <p className="text-xs font-semibold text-slate-600">Loyalty Members</p>
            <p className="text-2xl font-extrabold text-[#0F172A] mt-0.5">{members.length}</p>
          </div>
          <div className="bg-[#F6FAF7] rounded-xl p-3.5 border border-[#14532D]/10">
            <p className="text-xs font-semibold text-slate-600">Rewards Ready Now</p>
            <p className="text-2xl font-extrabold text-[#14532D] mt-0.5">{readyRewardsCount}</p>
          </div>
          <div className="bg-[#F6FAF7] rounded-xl p-3.5 border border-[#14532D]/10">
            <p className="text-xs font-semibold text-slate-600">Rewards Redeemed</p>
            <p className="text-2xl font-extrabold text-[#0F172A] mt-0.5">{totalRedeemedCount}</p>
          </div>
          <div className="bg-[#F6FAF7] rounded-xl p-3.5 border border-[#14532D]/10">
            <p className="text-xs font-semibold text-slate-600">GPS Geofence</p>
            <p className="text-sm font-bold text-[#14532D] mt-1.5">
              {settings.shopLat !== null && settings.shopLng !== null
                ? `Active (${settings.radiusMeters}m)`
                : 'Off (Cooldown only)'}
            </p>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setSubTab('setup')}
          className={`px-4 py-2.5 text-sm font-bold rounded-t-xl border-b-2 transition-colors cursor-pointer ${
            subTab === 'setup'
              ? 'border-[#14532D] text-[#14532D] bg-[#F6FAF7]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Card Setup & Anti-Cheat
        </button>
        <button
          type="button"
          onClick={() => setSubTab('members')}
          className={`px-4 py-2.5 text-sm font-bold rounded-t-xl border-b-2 transition-colors inline-flex items-center gap-2 cursor-pointer ${
            subTab === 'members'
              ? 'border-[#14532D] text-[#14532D] bg-[#F6FAF7]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Counter Redeem & Members
          {readyRewardsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#14532D] text-white text-[11px] font-bold tabular-nums">
              {readyRewardsCount} Ready
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('leads')}
          className={`px-4 py-2.5 text-sm font-bold rounded-t-xl border-b-2 transition-colors cursor-pointer ${
            subTab === 'leads'
              ? 'border-[#14532D] text-[#14532D] bg-[#F6FAF7]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Recent Activity &amp; Leads
        </button>
      </div>

      {/* TAB 1: SETUP & ANTI-CHEAT */}
      {subTab === 'setup' && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#14532D]" />
                Loyalty Card Rules
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                  Card Title
                </label>
                <input
                  type="text"
                  value={settings.cardTitle}
                  onChange={(e) => setSettings({ ...settings, cardTitle: e.target.value })}
                  maxLength={100}
                  placeholder="e.g., VIP Coffee Stamp Card"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                  Reward Unlocked on Completion
                </label>
                <input
                  type="text"
                  value={settings.rewardTitle}
                  onChange={(e) => setSettings({ ...settings, rewardTitle: e.target.value })}
                  maxLength={160}
                  placeholder="e.g., 1 Free Large Cold Coffee or ₹250 OFF"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Stamps Required
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={settings.totalStampsRequired}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        totalStampsRequired: Number(e.target.value) || 10,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Between 2 and 30 stamps</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Cooldown (Hours)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={720}
                    value={settings.cooldownHours}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        cooldownHours: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Min wait between stamps</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    GPS Radius (Meters)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={5000}
                    value={settings.radiusMeters}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        radiusMeters: Number(e.target.value) || 100,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Default 100m around shop</p>
                </div>
              </div>
            </div>

            {/* Anti-Cheat Shop GPS Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#14532D]" />
                    In-Shop Location Lock (Zero Paid APIs)
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Save your counter GPS coordinates using your device browser. Customers must be within{' '}
                    <strong>{settings.radiusMeters}m</strong> to collect a stamp.
                  </p>
                </div>
              </div>

              {settings.shopLat !== null && settings.shopLng !== null ? (
                <div className="bg-[#F6FAF7] border border-[#14532D]/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-5 h-5 text-[#14532D] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#14532D]">Shop Location Verified</p>
                      <p className="text-xs font-mono text-slate-600">
                        Lat: {settings.shopLat.toFixed(6)}, Lng: {settings.shopLng.toFixed(6)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearLocation}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg border border-rose-200 bg-white self-start sm:self-auto cursor-pointer"
                  >
                    Remove GPS Lock
                  </button>
                </div>
              ) : (
                <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 text-xs text-slate-600">
                  No shop coordinates saved yet. Stand inside your shop and click the button below to lock stamp collection to your store location.
                </div>
              )}

              {geoError && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs font-medium text-rose-700">
                  {geoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCaptureShopLocation}
                  disabled={isLocating}
                  className="px-4 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/30 text-[#14532D] text-sm font-bold hover:bg-emerald-50 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isLocating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                  {isLocating ? 'Reading GPS...' : 'Save My Current Shop Location'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(true)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Settings
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#166534] inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Stamp Card
              </button>
            </div>
          </div>

          {/* Live Customer Card Preview */}
          <div className="lg:col-span-5">
            <div className="bg-[#F6FAF7] border border-[#14532D]/15 rounded-2xl p-5 sticky top-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#14532D] mb-3">
                Live Customer Card Preview
              </p>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{business.name}</p>
                    <h4 className="text-lg font-extrabold text-[#0F172A]">
                      {settings.cardTitle || 'VIP Loyalty Stamp Card'}
                    </h4>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#14532D] text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-[#F6FAF7] border border-[#14532D]/15 rounded-xl p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#166534]">
                    Collect {settings.totalStampsRequired} Stamps to Unlock
                  </p>
                  <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                    {settings.rewardTitle || 'Special Loyalty Reward'}
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-2.5 py-1">
                  {Array.from({ length: Math.min(20, Math.max(2, settings.totalStampsRequired)) }).map(
                    (_, i) => {
                      const filled = i < 3;
                      return (
                        <div
                          key={i}
                          className={`aspect-square rounded-full flex items-center justify-center text-xs font-extrabold border-2 ${
                            filled
                              ? 'bg-[#14532D] border-[#14532D] text-white'
                              : 'bg-white border-dashed border-[#14532D]/30 text-slate-400'
                          }`}
                        >
                          {filled ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                        </div>
                      );
                    }
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#14532D]" />
                    {settings.cooldownHours}h cooldown
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#14532D]" />
                    {settings.shopLat !== null ? `${settings.radiusMeters}m GPS lock` : 'GPS optional'}
                  </span>
                </div>
              </div>

              <div className="mt-4 bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Public Stamp Link</p>
                  <p className="text-xs font-mono text-[#14532D] truncate">{publicStampUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(publicStampUrl);
                    showToast('Stamp Card URL copied!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F6FAF7] border border-[#14532D]/20 text-xs font-bold text-[#14532D] hover:bg-emerald-50 shrink-0 cursor-pointer"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: COUNTER REDEEM & MEMBERS */}
      {subTab === 'members' && (
        <div className="space-y-5">
          {/* Counter Verification Search Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Billing Counter Reward Verifier
                </h3>
                <p className="text-xs text-slate-600">
                  Enter a customer&apos;s 10-digit WhatsApp number or reward code (e.g., RWD-482) to confirm reward & reset card.
                </p>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F6FAF7] text-[#14532D] text-xs font-bold hover:bg-emerald-50 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh List
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by phone (9876543210), customer name, or reward code (RWD-482)..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
              />
            </div>
          </div>

          {/* Members List */}
          {filteredMembers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-base font-bold text-[#0F172A]">
                {searchQuery ? 'No matching stamp members found' : 'No stamp card members yet'}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {searchQuery
                  ? 'Double-check the phone number or RWD-XXX code.'
                  : 'Print the A4 Counter Stamp QR standee and place it at your billing desk.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMembers.map((member) => {
                const remaining = Math.max(0, settings.totalStampsRequired - member.stampCount);
                const isReady = member.rewardStatus === 'READY';
                const waText = isReady
                  ? `Hi ${member.name}! Your reward (${settings.rewardTitle}) at ${business.name} is READY to claim! Show code ${member.rewardCode} on your next visit.`
                  : `Hi ${member.name}! You have ${member.stampCount}/${settings.totalStampsRequired} stamps at ${business.name}. Just ${remaining} more visit(s) to unlock: ${settings.rewardTitle}!`;

                return (
                  <div
                    key={member.phone}
                    className={`bg-white rounded-2xl p-5 border shadow-xs flex flex-col justify-between gap-4 ${
                      isReady ? 'border-[#14532D] ring-1 ring-[#14532D]/15' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-base font-extrabold text-[#0F172A]">
                              {member.name}
                            </h4>
                            {isReady && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#14532D] text-white text-[11px] font-bold tracking-wide">
                                REWARD READY • {member.rewardCode}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-slate-600 mt-0.5">
                            +91 {member.phone}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(member)}
                          title="Delete member"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Progress Bar */}
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                          <span className="text-[#14532D]">
                            {member.stampCount} / {settings.totalStampsRequired} Stamps
                          </span>
                          <span className="text-slate-500">
                            Redeemed: {member.totalRewardsRedeemed}×
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-[#14532D] rounded-full transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (member.stampCount / Math.max(1, settings.totalStampsRequired)) *
                                    100
                                )
                              )}%`,
                            }}
                          />
                        </div>
                        {member.lastStampedAt > 0 && (
                          <p className="text-[11px] text-slate-500 mt-1.5">
                            Last stamp: {new Date(member.lastStampedAt).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                      {isReady && (
                        <button
                          type="button"
                          onClick={() => handleRedeemAndReset(member)}
                          disabled={redeemingPhone === member.phone}
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-[#166534] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {redeemingPhone === member.phone ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Confirm Reward & Reset Card
                        </button>
                      )}

                      <a
                        href={buildWhatsAppLink(member.phone, waText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/25 text-[#14532D] text-xs font-bold hover:bg-emerald-50 inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CONTEXTUAL MINI-CRM */}
      {subTab === 'leads' && (
        <ModuleActivityLeadsPanel
          business={business}
          moduleType="stamp_card"
          stampMembers={members}
          stampTarget={settings.totalStampsRequired}
          onRefresh={loadAll}
          onOpenMasterCrm={onOpenCrm}
        />
      )}

      {/* PRINTABLE A4 COUNTER STAMP QR STANDEE MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0 print:static">
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              #pagebee-stamp-a4-poster, #pagebee-stamp-a4-poster * { visibility: visible !important; }
              #pagebee-stamp-a4-poster {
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
                A4 Counter Stamp QR Standee
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-[#166534] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print A4 Poster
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
              id="pagebee-stamp-a4-poster"
              className="p-8 sm:p-10 bg-white text-center space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] text-xs font-extrabold uppercase tracking-wider">
                <Award className="w-4 h-4" />
                VIP Digital Loyalty Card
              </div>

              <div>
                <h2 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">
                  {business.name}
                </h2>
                <p className="text-lg font-bold text-[#14532D] mt-2">
                  Collect {settings.totalStampsRequired} Stamps &amp; Unlock:
                </p>
                <p className="text-xl font-extrabold text-[#0F172A] mt-1">
                  {settings.rewardTitle}
                </p>
              </div>

              <div className="inline-block p-5 rounded-3xl bg-[#F6FAF7] border-2 border-[#14532D]/20">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Digital Stamp Card QR"
                    className="w-60 h-60 mx-auto rounded-xl bg-white p-2"
                  />
                ) : (
                  <div className="w-60 h-60 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#14532D]" />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-base font-bold text-[#0F172A]">
                  Scan at the Billing Counter to Collect Your +1 Stamp
                </p>
                <p className="text-xs font-mono text-slate-500 break-all">{canonicalStampUrl.replace(/^https?:\/\//, '')}</p>
                <p className="text-[11px] font-semibold text-slate-400 pt-1">
                  Powered by <span className="font-extrabold text-[#14532D]">PageBee.in</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Member Confirm */}
      <ConfirmActionModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Loyalty Member?"
        message={`Remove ${deleteTarget?.name || 'this customer'} (+91 ${deleteTarget?.phone || ''}) and their stamp history? This cannot be undone.`}
        confirmText="Delete Member"
        isDestructive={true}
        onConfirm={handleDeleteMember}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Reset Settings Confirm */}
      <ConfirmActionModal
        isOpen={isResetModalOpen}
        title="Reset Stamp Card Settings?"
        message="This will reset the title, reward text, cooldown, and saved shop GPS coordinates back to defaults. Existing customer stamps are kept."
        confirmText="Reset Settings"
        isDestructive={false}
        onConfirm={handleResetSettings}
        onCancel={() => setIsResetModalOpen(false)}
      />
    </div>
  );
};
