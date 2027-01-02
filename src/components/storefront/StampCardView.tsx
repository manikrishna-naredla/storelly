import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Gift,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { BusinessProfile } from '../../types';
import {
  collectStampForMember,
  formatCooldownRemaining,
  getStampCardSettings,
  getStampMember,
  getStoredStampCustomer,
  StampCardSettings,
  StampMember,
} from '../../services/counterModulesService';
import {
  isValid10DigitPhone,
  normalizeIndianPhone,
} from '../../services/growthModulesService';
import { useGrowthModuleAnalytics } from '../../hooks/useModuleAnalytics';
import { PublicModuleUnavailableView } from '../common/PublicModuleUnavailableView';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface StampCardViewProps {
  business: BusinessProfile;
  isExplicitPreview?: boolean;
  onBackToDashboard?: () => void;
}

export const StampCardView: React.FC<StampCardViewProps> = ({
  business,
  isExplicitPreview = false,
  onBackToDashboard,
}) => {
  const [settings, setSettings] = useState<StampCardSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const themeTokens = resolveModuleThemeTokens(business);

  useGrowthModuleAnalytics(business.id, 'stamp_card', { disableAutoView: isExplicitPreview });

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [member, setMember] = useState<StampMember | null>(null);
  const [isCheckingMember, setIsCheckingMember] = useState(false);

  const [isStamping, setIsStamping] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(Date.now());

  // Tick every 30s so cooldown timer updates live
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setIsLoading(true);
      try {
        const { settings: loaded, exists } = await getStampCardSettings(business.id);
        if (!active) return;
        const effectiveSettings =
          business.modules?.stamp_card === false
            ? { ...loaded, isEnabled: false }
            : business.modules?.stamp_card === true || !exists
              ? { ...loaded, isEnabled: true }
              : loaded;
        setSettings(effectiveSettings);

        const stored = getStoredStampCustomer(business.id);
        if (stored && stored.phone) {
          setName(stored.name);
          setPhone(stored.phone);
          const existing = await getStampMember(business.id, stored.phone);
          if (active && existing) {
            setMember(existing);
            if (!stored.name && existing.name) setName(existing.name);
          }
        }
      } catch (err) {
        console.error('Failed to load stamp card:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [business.id]);

  const cooldownRemainingMs = useMemo(() => {
    if (!settings || !member || !member.lastStampedAt || settings.cooldownHours <= 0) return 0;
    const unlockAt = member.lastStampedAt + settings.cooldownHours * 60 * 60 * 1000;
    return Math.max(0, unlockAt - nowMs);
  }, [settings, member, nowMs]);

  const handleLookupPhone = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const clean = normalizeIndianPhone(phone);
    if (!isValid10DigitPhone(clean)) {
      setErrorMessage('Enter a valid 10-digit WhatsApp number to check your stamps.');
      return;
    }
    setIsCheckingMember(true);
    try {
      const found = await getStampMember(business.id, clean);
      setMember(found);
      if (found) {
        setName(found.name);
        setSuccessMessage(`Welcome back, ${found.name}! Your stamp card is loaded.`);
      } else {
        setSuccessMessage('New card ready — click "+1 Collect Stamp" to earn your first stamp!');
      }
    } catch {
      setErrorMessage('Could not check your card right now. Please try again.');
    } finally {
      setIsCheckingMember(false);
    }
  };

  const requestCustomerCoords = (): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Your browser does not support GPS location verification.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            reject(
              new Error(
                'Location access denied. Please allow location permission to verify you are inside the shop.'
              )
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            reject(new Error('Could not detect your GPS position. Turn on device location and retry.'));
          } else if (err.code === err.TIMEOUT) {
            reject(new Error('Location check timed out. Please try again.'));
          } else {
            reject(new Error('Unable to verify your location right now.'));
          }
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    });
  };

  const handleCollectStamp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedName = name.trim();
    const cleanPhone = normalizeIndianPhone(phone);

    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your name.');
      return;
    }
    if (!isValid10DigitPhone(cleanPhone)) {
      setErrorMessage('Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    setIsStamping(true);
    try {
      let coords: { lat: number; lng: number } | null = null;
      const needsGeofence =
        typeof settings.shopLat === 'number' && typeof settings.shopLng === 'number';

      if (needsGeofence) {
        setStatusMessage('Verifying your in-shop location...');
        coords = await requestCustomerCoords();
      }

      setStatusMessage('Adding your +1 loyalty stamp...');
      const result = await collectStampForMember({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        name: trimmedName,
        phone: cleanPhone,
        settings,
        customerCoords: coords,
      });

      setMember(result.member);
      setNowMs(Date.now());
      confetti({
        particleCount: result.unlockedNow ? 110 : 45,
        spread: result.unlockedNow ? 80 : 55,
        origin: { y: 0.65 },
        colors: ['#14532D', '#166534', '#22C55E', '#F59E0B'],
      });

      if (result.unlockedNow) {
        setSuccessMessage(
          `Congratulations! Your reward is unlocked! Show code ${result.member.rewardCode} at the counter.`
        );
      } else {
        const left = Math.max(0, settings.totalStampsRequired - result.member.stampCount);
        setSuccessMessage(
          `Stamp #${result.member.stampCount} collected! Only ${left} more to unlock your reward.`
        );
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not collect stamp. Please try again.');
    } finally {
      setIsStamping(false);
      setStatusMessage(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6FAF7] flex items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-[#14532D] animate-spin" />
      </div>
    );
  }

  if (!settings || (!settings.isEnabled && !isExplicitPreview)) {
    return (
      <PublicModuleUnavailableView
        business={business}
        moduleType="stamp"
        title="Digital Stamp Card Paused"
        message={`The Digital Loyalty Stamp Card for ${business.name} is currently paused. Check back on your next visit!`}
        isExplicitPreview={isExplicitPreview}
        onBackToDashboard={onBackToDashboard}
      />
    );
  }

  const stampCount = member?.stampCount || 0;
  const isRewardReady = member?.rewardStatus === 'READY';
  const hasGeofence =
    typeof settings.shopLat === 'number' && typeof settings.shopLng === 'number';

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: themeTokens.backgroundColor,
        backgroundImage: themeTokens.backgroundGradient,
        color: themeTokens.textColor,
        fontFamily: themeTokens.fontCss,
      }}
    >
      {isExplicitPreview && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: themeTokens.primaryColor }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview</span>
            <span className="text-white/80 hidden sm:inline">
              • Digital Loyalty Stamp Card (/{business.slug}/stamp)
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

      <div className="flex-1 py-6 px-4 sm:py-10">
        <div className="max-w-md mx-auto space-y-4">
          {/* Top Store Header */}
          <div className="flex items-center justify-between gap-2">
            <a
              href={`/${business.slug}/hub`}
              className="inline-flex items-center gap-1.5 text-xs font-bold hover:underline shrink-0"
              style={{ color: themeTokens.primaryColor }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Counter Hub
            </a>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — Loyalty Stamp Card`}
              shareText={`Collect stamps and unlock rewards at ${business.name}`}
              primaryColor={themeTokens.primaryColor}
              borderColor={themeTokens.borderColor}
              bgColor={themeTokens.isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF'}
              textColor={themeTokens.textColor}
              isDark={themeTokens.isDark}
              storeLabel="Store"
            />
          </div>

          {/* Main Loyalty Card */}
          <div className="bg-white text-[#0F172A] rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <PublicModuleHeroBanner
              business={business}
              primaryColor={themeTokens.primaryColor}
              heightClass="h-28 sm:h-36"
            />
            {/* Brand Strip */}
            <div className="text-white p-5 sm:p-6" style={{ backgroundColor: themeTokens.primaryColor }}>
              <div className="flex items-center gap-3.5">
                {business.logo || business.profileImage ? (
                  <img
                    src={business.logo || business.profileImage}
                    alt={business.name}
                    className="w-12 h-12 rounded-2xl object-cover bg-white border border-white/20 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-lg font-extrabold shrink-0">
                    {business.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-200 truncate">{business.name}</p>
                <h1 className="text-xl font-extrabold tracking-tight leading-snug">
                  {settings.cardTitle}
                </h1>
              </div>
            </div>

            <div className="mt-4 bg-white/10 border border-white/15 rounded-2xl p-3.5 flex items-start gap-2.5">
              <Gift className="w-5 h-5 text-emerald-200 shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  Reward at {settings.totalStampsRequired} Stamps
                </p>
                <p className="text-sm font-bold text-white mt-0.5">{settings.rewardTitle}</p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Visual Stamp Grid */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-extrabold text-[#0F172A]">
                  Your Stamp Progress
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/20">
                  {stampCount} / {settings.totalStampsRequired} Stamps
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2.5">
                {Array.from({ length: settings.totalStampsRequired }).map((_, idx) => {
                  const isCollected = idx < stampCount;
                  const isFinalSlot = idx === settings.totalStampsRequired - 1;
                  return (
                    <div
                      key={idx}
                      className={`aspect-square rounded-full flex flex-col items-center justify-center border-2 transition-all ${
                        isCollected
                          ? 'bg-[#14532D] border-[#14532D] text-white shadow-sm'
                          : isFinalSlot
                          ? 'bg-[#F6FAF7] border-dashed border-[#14532D] text-[#14532D]'
                          : 'bg-white border-dashed border-slate-300 text-slate-400'
                      }`}
                    >
                      {isCollected ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isFinalSlot ? (
                        <Gift className="w-4 h-4" />
                      ) : (
                        <span className="text-xs font-extrabold">{idx + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {member && member.totalRewardsRedeemed > 0 && (
                <p className="text-xs text-slate-500 mt-3 text-center">
                  You have unlocked &amp; redeemed{' '}
                  <strong className="text-[#14532D]">{member.totalRewardsRedeemed}</strong>{' '}
                  reward{member.totalRewardsRedeemed > 1 ? 's' : ''} here!
                </p>
              )}
            </div>

            {/* Reward Ready Ticket */}
            {isRewardReady && (
              <div className="bg-[#F6FAF7] border-2 border-[#14532D] rounded-2xl p-5 text-center space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14532D] text-white text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  REWARD UNLOCKED
                </div>
                <p className="text-sm font-bold text-[#0F172A]">{settings.rewardTitle}</p>
                <div className="bg-white border border-dashed border-[#14532D]/40 rounded-xl py-3 px-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Billing Counter Code
                  </p>
                  <p className="text-3xl font-black font-mono text-[#14532D] tracking-widest mt-0.5">
                    {member.rewardCode}
                  </p>
                </div>
                <p className="text-xs text-slate-600">
                  Show this code to the billing staff to claim your reward and reset your card for the next cycle.
                </p>
              </div>
            )}

            {/* Status / Error / Success Alerts */}
            {errorMessage && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs font-semibold text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="bg-[#F6FAF7] border border-[#14532D]/25 rounded-xl p-3.5 text-xs font-semibold text-[#14532D] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Cooldown Banner */}
            {!isRewardReady && cooldownRemainingMs > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs font-semibold text-amber-900 flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0 text-amber-700" />
                <span>
                  Next stamp unlocks in{' '}
                  <strong>{formatCooldownRemaining(cooldownRemainingMs)}</strong>. See you on your next visit!
                </span>
              </div>
            )}

            {/* Customer Identification & Collect Form */}
            {!isRewardReady && (
              <form onSubmit={handleCollectStamp} className="space-y-3.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    maxLength={80}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      10-Digit WhatsApp Number
                    </label>
                    <button
                      type="button"
                      onClick={handleLookupPhone}
                      disabled={isCheckingMember}
                      className="text-[11px] font-bold text-[#14532D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {isCheckingMember ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <UserCheck className="w-3 h-3" />
                      )}
                      Check Existing Stamps
                    </button>
                  </div>
                  <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#14532D]/20 focus-within:border-[#14532D]">
                    <span className="px-3 py-2.5 bg-slate-50 text-sm font-bold text-slate-600 border-r border-slate-200">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      required
                      className="w-full px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isStamping || cooldownRemainingMs > 0}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#14532D] text-white text-sm font-extrabold hover:bg-[#166534] transition-colors shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  {isStamping ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {statusMessage || 'Collecting Stamp...'}
                    </>
                  ) : cooldownRemainingMs > 0 ? (
                    <>
                      <Clock className="w-4 h-4" />
                      Locked ({formatCooldownRemaining(cooldownRemainingMs)} left)
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      +1 Collect Stamp
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Trust / Anti-cheat footer badges */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#14532D]" />
                {settings.cooldownHours}h stamp cooldown
              </span>
              {hasGeofence && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#14532D]" />
                  In-shop check ({settings.radiusMeters}m)
                </span>
              )}
            </div>
          </div>
        </div>

        <PublicSocialContactBar
          business={business}
          isDark={themeTokens.isDark}
          primaryColor={themeTokens.primaryColor}
          align="center"
          compact
        />
      </div>
      </div>
    </div>
  );
};
