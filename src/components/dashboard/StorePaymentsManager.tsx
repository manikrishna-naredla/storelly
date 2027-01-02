import React, { useState, useEffect } from 'react';
import {
  QrCode,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Copy,
  Check,
  AlertTriangle,
  MessageCircle,
  Crown,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { PlatformPricingPlan } from '../../types/admin';
import { updateBusinessProfile } from '../../services/firebaseService';
import { initiateRazorpaySubscription } from '../../services/razorpayService';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { usePaymentValidation } from '../../hooks/usePaymentValidation';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import { resolveEnabledModuleIds } from '../../utils/intentRouting';

interface StorePaymentsManagerProps {
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
}

const UPGRADE_OPTIONS: {
  id: string;
  title: string;
  priceLabel: string;
  cycleLabel: string;
  description: string;
  billingInterval: 'monthly' | 'yearly';
  plan: PlatformPricingPlan;
  badge?: string;
}[] = [
  {
    id: 'pro_monthly',
    title: 'PageBee Pro Monthly',
    priceLabel: '₹99/mo',
    cycleLabel: 'Billed monthly',
    description: 'Unlock all Pro tools, custom domain, and priority WhatsApp checkout.',
    billingInterval: 'monthly',
    plan: {
      id: 'plan_pro',
      name: 'PageBee Pro',
      tagline: 'Full business toolkit with zero platform commission',
      currency: 'INR',
      monthlyPrice: 99,
      yearlyPrice: 999,
      billingCycle: 'Monthly',
      isActive: true,
      features: ['All tools unlocked', 'Custom domain support', 'Zero PageBee commission'],
    },
  },
  {
    id: 'one_time_pass',
    title: 'Starter Launch Pass',
    priceLabel: '₹149 One-Time Pass',
    cycleLabel: 'Single payment',
    description: 'One-time pass to unlock Pro storefront & QR tools for your launch.',
    billingInterval: 'monthly',
    badge: 'Popular',
    plan: {
      id: 'plan_one_time_pass',
      name: 'One-Time Pass',
      tagline: '₹149 single launch pass',
      currency: 'INR',
      monthlyPrice: 149,
      yearlyPrice: 149,
      billingCycle: 'One-Time Pass',
      isActive: true,
      features: ['All starter tools unlocked', 'Downloadable QR kit', 'Zero recurring auto-charge'],
    },
  },
  {
    id: 'pro_yearly',
    title: 'PageBee Pro Yearly',
    priceLabel: '₹999/yr',
    cycleLabel: 'Save ₹189/year',
    description: 'Best value for year-round stores, agencies, and creators.',
    billingInterval: 'yearly',
    plan: {
      id: 'plan_pro',
      name: 'PageBee Pro Yearly',
      tagline: 'Annual Pro subscription',
      currency: 'INR',
      monthlyPrice: 99,
      yearlyPrice: 999,
      billingCycle: 'Yearly',
      isActive: true,
      features: ['Full annual Pro access', 'All add-on tools', 'Priority support'],
    },
  },
];

export const StorePaymentsManager: React.FC<StorePaymentsManagerProps> = ({
  business,
  onBusinessUpdated,
}) => {
  const [whatsapp, setWhatsapp] = useState(business.whatsapp || business.phone || '');
  const [upiId, setUpiId] = useState(business.upiId || '');
  const [upiQrImage, setUpiQrImage] = useState(business.upiQrImage || '');
  const [enableOnlinePayment, setEnableOnlinePayment] = useState(
    business.enableOnlinePayment ?? true
  );
  const [enableCod, setEnableCod] = useState(business.enableCod ?? true);
  const [paymentInstructions, setPaymentInstructions] = useState(
    business.paymentInstructions || ''
  );

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});

  // Platform Pro Subscription state
  const [upgradingOptionId, setUpgradingOptionId] = useState<string | null>(null);
  const [upgradeSuccessMsg, setUpgradeSuccessMsg] = useState<string | null>(null);
  const [upgradeErrorMsg, setUpgradeErrorMsg] = useState<string | null>(null);

  const enabledModuleIds = resolveEnabledModuleIds(business);
  const hasStorefrontOrPaid = enabledModuleIds.some((id) =>
    [
      'storefront',
      'digital_products',
      'bookings',
      'events',
      'membership_passes',
      'quotes',
      'real_estate',
      'printing_agency',
      'restaurant',
      'coaching',
    ].includes(id)
  );
  const [showCheckoutConfig, setShowCheckoutConfig] = useState<boolean>(hasStorefrontOrPaid);

  useEffect(() => {
    setWhatsapp(business.whatsapp || business.phone || '');
    setUpiId(business.upiId || '');
    setUpiQrImage(business.upiQrImage || '');
    setEnableOnlinePayment(business.enableOnlinePayment ?? true);
    setEnableCod(business.enableCod ?? true);
    setPaymentInstructions(business.paymentInstructions || '');
    setTouchedFields({});
    setError(null);
    setUpgradeSuccessMsg(null);
    setUpgradeErrorMsg(null);
    setShowCheckoutConfig(
      resolveEnabledModuleIds(business).some((id) =>
        [
          'storefront',
          'digital_products',
          'bookings',
          'events',
          'membership_passes',
          'quotes',
          'real_estate',
          'printing_agency',
          'restaurant',
          'coaching',
        ].includes(id)
      )
    );
  }, [business.id]);

  const formState = {
    whatsapp,
    upiId,
    upiQrImage,
    enableOnlinePayment,
    enableCod,
    paymentInstructions,
  };

  const { errors, warnings, isValid, getSanitizedPayload } = usePaymentValidation(
    formState,
    business
  );

  const handleBlur = (field: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedFields({ whatsapp: true, upiId: true });

    if (!isValid) {
      const firstError = Object.values(errors)[0];
      setError(firstError || 'Please fix validation errors before saving.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const payload = getSanitizedPayload(business.id);
      await updateBusinessProfile(business.id, payload, business);
      onBusinessUpdated({
        ...business,
        ...payload,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err: any) {
      setError(err?.message || 'Failed to save payment settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpgradePlan = async (option: (typeof UPGRADE_OPTIONS)[number]) => {
    setUpgradeErrorMsg(null);
    setUpgradeSuccessMsg(null);
    setUpgradingOptionId(option.id);

    try {
      await initiateRazorpaySubscription({
        plan: option.plan,
        billingInterval: option.billingInterval,
        currency: 'INR',
        business,
        customer: {
          name: business.name,
          email: business.email,
          phone: whatsapp || business.phone,
        },
        onSuccess: () => {
          const nextPlanKey = option.plan.id === 'plan_one_time_pass' ? 'one_time_pass' : 'pro';
          const durationMs =
            option.billingInterval === 'yearly' ? 365 * 86400000 : 30 * 86400000;
          const updated: BusinessProfile = {
            ...business,
            subscriptionPlan: nextPlanKey,
            subscriptionStatus: 'active',
            subscriptionExpiry: Date.now() + durationMs,
          };
          onBusinessUpdated(updated);
          setUpgradingOptionId(null);
          setUpgradeSuccessMsg(`${option.title} (${option.priceLabel}) activated for ${business.name}.`);
        },
        onFailure: (err: any) => {
          setUpgradingOptionId(null);
          const msg = err?.message || 'Upgrade checkout could not be completed.';
          if (!msg.toLowerCase().includes('dismissed')) {
            setUpgradeErrorMsg(msg);
          }
        },
      });
    } catch (err: any) {
      setUpgradingOptionId(null);
      setUpgradeErrorMsg(err?.message || 'Unable to start subscription checkout.');
    }
  };

  const sampleDeepLink = upiId.trim()
    ? `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
        business.name
      )}&am=500&cu=INR&tn=${encodeURIComponent('OrderPayment')}`
    : '';

  const handleCopyUpi = () => {
    if (!upiId) return;
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const currentPlanLabel =
    business.subscriptionStatus === 'active'
      ? business.subscriptionPlan === 'one_time_pass'
        ? 'One-Time Pass Active'
        : 'PageBee Pro Active'
      : 'Free Trial';

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14532D]">
            <ShieldCheck className="w-4 h-4 text-[#14532D]" />
            <span>
              {hasStorefrontOrPaid ? `Direct Customer Payments • ${business.name}` : `Workspace Plan & Billing • ${business.name}`}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-heading text-[var(--t1)]">
            {hasStorefrontOrPaid ? 'Payments & Plan' : 'Plan & Billing'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--t2)] max-w-xl">
            {hasStorefrontOrPaid
              ? 'Receive orders directly on your WhatsApp and optionally display your Direct UPI ID or QR. Zero PageBee commission on your customer payments.'
              : 'Manage your PageBee Pro workspace plan. Customer checkout setup is optional unless you enable WhatsApp Store, Bookings, Events, or Digital Products.'}
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#EDF7F0] border border-[#CFE3D5] text-xs font-bold text-[#14532D] shrink-0 self-start sm:self-center">
          Plan: {currentPlanLabel}
        </div>
      </div>

      {!hasStorefrontOrPaid && (
        <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[var(--t2)]">
            <strong className="text-[var(--t1)] block sm:inline">Checkout payments are optional for this page.</strong>{' '}
            Your active tool doesn&apos;t require cart checkout or UPI collection. You can still configure optional direct UPI settings anytime.
          </div>
          <button
            type="button"
            onClick={() => setShowCheckoutConfig((prev) => !prev)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--g100)] text-xs font-bold text-[var(--t1)] transition cursor-pointer"
          >
            <span>{showCheckoutConfig ? 'Hide Payment Setup' : 'Configure Optional UPI / WhatsApp'}</span>
            {showCheckoutConfig ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Payment settings saved for {business.name}.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {warnings.length > 0 && showCheckoutConfig && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{warnings[0]}</span>
        </div>
      )}

      {showCheckoutConfig && (
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: WhatsApp Order Number + Optional Direct UPI & QR */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. WhatsApp Order Number */}
          <div className="bg-[var(--card)] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-xs)] border border-[var(--border)] space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#14532D] flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base text-[var(--t1)]">
                  WhatsApp Order Number
                </h3>
                <p className="text-xs text-[var(--t2)]">
                  Customer cart orders, bookings, and enquiries open directly in this WhatsApp chat
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--t1)] uppercase tracking-wider mb-1.5">
                WhatsApp Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={whatsapp}
                onChange={(e) => {
                  setWhatsapp(sanitizePhoneNumberInput(e.target.value));
                  if (error) setError(null);
                }}
                onBlur={() => handleBlur('whatsapp')}
                placeholder="e.g. +91 9876543210"
                className={`w-full px-4 py-3 bg-[var(--bg)] border rounded-xl text-[var(--t1)] font-mono text-sm focus:ring-2 focus:bg-white focus:outline-hidden transition ${
                  touchedFields.whatsapp && errors.whatsapp
                    ? 'border-rose-400 focus:ring-rose-400'
                    : 'border-[var(--border)] focus:ring-[#14532D]'
                }`}
              />
              {touchedFields.whatsapp && errors.whatsapp && (
                <p className="text-xs text-rose-600 font-medium mt-1.5">{errors.whatsapp}</p>
              )}
            </div>
          </div>

          {/* 2. Optional Direct UPI ID / Custom UPI QR */}
          <div className="bg-[var(--card)] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-xs)] border border-[var(--border)] space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#14532D] flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-base text-[var(--t1)]">
                  Direct UPI ID &amp; Custom QR (Optional)
                </h3>
                <p className="text-xs text-[var(--t2)]">
                  Show GPay / PhonePe / Paytm tap-to-pay and your QR code directly to customers
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--t1)] uppercase tracking-wider mb-1.5">
                  Direct UPI ID (Optional)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (error) setError(null);
                    }}
                    onBlur={() => handleBlur('upiId')}
                    placeholder="e.g. yourname@okaxis or 9876543210@paytm"
                    className={`w-full px-4 py-3 bg-[var(--bg)] border rounded-xl text-[var(--t1)] font-mono text-sm focus:ring-2 focus:bg-white focus:outline-hidden transition ${
                      touchedFields.upiId && errors.upiId
                        ? 'border-rose-400 focus:ring-rose-400'
                        : 'border-[var(--border)] focus:ring-[#14532D]'
                    }`}
                  />
                  {upiId && (
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-white border border-[var(--border)] hover:bg-[var(--bg)] text-[var(--t1)] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                    >
                      {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                {touchedFields.upiId && errors.upiId && (
                  <p className="text-xs text-rose-600 font-medium mt-1.5">{errors.upiId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--t1)] uppercase tracking-wider mb-1.5">
                  Custom UPI QR Image (Optional)
                </label>
                <ImageUploadInput
                  value={upiQrImage}
                  onChange={(url) => setUpiQrImage(url)}
                  label="Upload Store Counter QR Code"
                  placeholder="Paste QR image URL or upload image"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableOnlinePayment}
                    onChange={(e) => setEnableOnlinePayment(e.target.checked)}
                    className="w-4 h-4 text-[#14532D] rounded border-slate-300 mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-xs text-[var(--t1)] block">Show Direct UPI Pay</span>
                    <span className="text-[11px] text-[var(--t2)]">Show UPI app buttons &amp; QR at checkout</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableCod}
                    onChange={(e) => setEnableCod(e.target.checked)}
                    className="w-4 h-4 text-[#14532D] rounded border-slate-300 mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-xs text-[var(--t1)] block">Pay on Delivery / Counter</span>
                    <span className="text-[11px] text-[var(--t2)]">Accept cash or UPI at delivery / pickup</span>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--t1)] uppercase tracking-wider mb-1.5">
                  Payment Note for Customers (Optional)
                </label>
                <textarea
                  rows={2}
                  value={paymentInstructions}
                  onChange={(e) => setPaymentInstructions(e.target.value)}
                  placeholder="e.g. Send payment screenshot on WhatsApp for quick dispatch."
                  className="w-full px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl text-xs text-[var(--t1)] focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3.5 bg-[#14532D] hover:bg-[#166534] disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Payment Settings</span>
              </>
            )}
          </button>
        </div>

        {/* Right Column: Live Direct UPI QR Preview */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-[var(--shadow-xs)] space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                Checkout Preview
              </span>
              <QrCode className="w-4 h-4 text-[#14532D]" />
            </div>

            <div className="bg-[var(--bg)] p-4 rounded-xl border border-[var(--border)] text-center space-y-3">
              <div className="flex justify-center">
                {upiQrImage ? (
                  <img
                    src={upiQrImage}
                    alt="Custom UPI QR"
                    className="w-36 h-36 rounded-xl object-contain border border-[var(--border)] p-1 bg-white mx-auto"
                  />
                ) : upiId.trim() ? (
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                      sampleDeepLink
                    )}`}
                    alt="UPI QR Code"
                    className="w-36 h-36 rounded-xl border border-[var(--border)] p-1 bg-white mx-auto"
                  />
                ) : (
                  <div className="w-36 h-36 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 mx-auto p-3">
                    <QrCode className="w-8 h-8 stroke-1 text-slate-300 mb-1" />
                    <span className="text-[10px] text-center font-semibold">
                      Add optional UPI ID or QR
                    </span>
                  </div>
                )}
              </div>

              <div className="text-[11px] font-mono font-bold text-[var(--t1)] bg-white border border-[var(--border)] py-1.5 px-2 rounded-lg truncate">
                {upiId.trim() || whatsapp.trim() || 'WhatsApp Direct Orders'}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border)] text-[11px] text-[var(--t2)] space-y-1.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
              <span>100% direct customer-to-owner settlement</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
              <span>0% PageBee commission on any order</span>
            </div>
          </div>
        </div>
      </form>
      )}

      {/* 3. Platform Pro Subscription Upgrade Card */}
      <section className="bg-[var(--card)] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-xs)] border border-[var(--border)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#14532D] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg font-heading text-[var(--t1)]">
                Platform Pro Subscription Upgrade
              </h3>
              <p className="text-xs text-[var(--t2)]">
                Upgrade your PageBee workspace anytime with transparent pricing — ₹99/mo, ₹149 One-Time Pass, or ₹999/yr.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#14532D] bg-[#EDF7F0] border border-[#CFE3D5] px-3 py-1 rounded-lg self-start sm:self-center">
            {currentPlanLabel}
          </span>
        </div>

        {upgradeSuccessMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{upgradeSuccessMsg}</span>
          </div>
        )}

        {upgradeErrorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{upgradeErrorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {UPGRADE_OPTIONS.map((option) => {
            const isBusy = upgradingOptionId === option.id;
            return (
              <div
                key={option.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition ${
                  option.badge
                    ? 'border-[#14532D] bg-[#F6FAF7]'
                    : 'border-[var(--border)] bg-[var(--bg)]/40'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--t2)]">{option.title}</span>
                    {option.badge && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#14532D] text-white">
                        {option.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xl font-black font-heading text-[var(--t1)]">
                    {option.priceLabel}
                  </div>
                  <div className="text-[11px] font-semibold text-[#14532D]">
                    {option.cycleLabel}
                  </div>
                  <p className="text-xs text-[var(--t2)] leading-relaxed">
                    {option.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={Boolean(upgradingOptionId)}
                  onClick={() => handleUpgradePlan(option)}
                  className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    option.badge
                      ? 'bg-[#14532D] hover:bg-[#166534] text-white'
                      : 'bg-white hover:bg-[#EDF7F0] text-[#14532D] border border-[#CFE3D5]'
                  }`}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Opening Checkout...</span>
                    </>
                  ) : (
                    <span>Upgrade — {option.priceLabel}</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
