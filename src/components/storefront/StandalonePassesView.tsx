import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  Loader2,
  MapPin,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import { BusinessProfile, IssuedMembership, MembershipPlan } from '../../types';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import { isValid10DigitPhone, normalizeIndianPhone } from '../../services/growthModulesService';
import {
  formatValidityLabel,
  getSavedLocalMemberships,
  issueMembershipPass,
  listMembershipPlans,
} from '../../services/standaloneModulesService';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import { SmartImage } from '../common/SmartImage';
import { UpiPaymentsStrip } from '../common/UpiBrandIcons';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface StandalonePassesViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandalonePassesView: React.FC<StandalonePassesViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);

  // Customer Checkout / Claim State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'whatsapp'>('whatsapp');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Active Digital Pass Card
  const [activePass, setActivePass] = useState<IssuedMembership | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [savedPasses, setSavedPasses] = useState<IssuedMembership[]>([]);
  const [isDownloadingCard, setIsDownloadingCard] = useState(false);

  const currency = business.currencySymbol || '₹';
  const themeTokens = resolveModuleThemeTokens(business);

  useEffect(() => {
    document.title = `Membership Passes — ${business.name}`;
    setSavedPasses(getSavedLocalMemberships(business.id));
    let mounted = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const list = await listMembershipPlans(business.id, true);
        if (mounted) {
          setPlans(list.filter((p) => p.isActive !== false));
        }
      } catch (err) {
        console.error('Failed to load membership plans:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [business.id, business.name]);

  useEffect(() => {
    if (!activePass) {
      setQrDataUrl('');
      return;
    }
    let mounted = true;
    QRCode.toDataURL(activePass.passCode, {
      width: 420,
      margin: 2,
      color: { dark: '#14532D', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activePass]);

  const handleIssuePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    const cleanPhone = normalizeIndianPhone(customerPhone);
    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValid10DigitPhone(cleanPhone)) {
      setFormError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const issued = await issueMembershipPass({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        plan: selectedPlan,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        paymentMethod,
      });
      setActivePass(issued);
      setSavedPasses(getSavedLocalMemberships(business.id));
      setSelectedPlan(null);
      setCustomerName('');
      setCustomerPhone('');
    } catch (err: any) {
      setFormError(err?.message || 'Could not issue pass. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadPassCard = async (pass: IssuedMembership) => {
    try {
      setIsDownloadingCard(true);
      const codeQr = await QRCode.toDataURL(pass.passCode, {
        width: 340,
        margin: 1,
        color: { dark: '#14532D', light: '#FFFFFF' },
        errorCorrectionLevel: 'H',
      });

      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Outer Background (#FFFFFF)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Forest Green Top Header (#14532D)
      ctx.fillStyle = '#14532D';
      ctx.fillRect(0, 0, canvas.width, 138);

      // Header Business Name & Badge
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('OFFICIAL DIGITAL MEMBERSHIP PASS', 42, 46);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(business.name.slice(0, 34), 42, 92);

      // Pass Code Pill on Top Right
      ctx.fillStyle = '#166534';
      ctx.fillRect(670, 38, 248, 62);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(670, 38, 248, 62);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pass.passCode, 794, 79);
      ctx.textAlign = 'left';

      // Body Left Details
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(pass.planTitle.slice(0, 34), 42, 198);

      ctx.fillStyle = '#475569';
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('MEMBER NAME', 42, 248);
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(pass.customerName.slice(0, 28), 42, 282);

      // Stat Boxes (#F6FAF7)
      ctx.fillStyle = '#F6FAF7';
      ctx.fillRect(42, 318, 260, 112);
      ctx.fillRect(322, 318, 260, 112);
      ctx.strokeStyle = '#D1FAE5';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 318, 260, 112);
      ctx.strokeRect(322, 318, 260, 112);

      ctx.fillStyle = '#166534';
      ctx.font = '700 16px system-ui, -apple-system, sans-serif';
      ctx.fillText('REMAINING VISITS', 62, 354);
      ctx.fillStyle = '#14532D';
      ctx.font = '900 38px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${pass.remainingVisits} / ${pass.totalVisits}`, 62, 405);

      ctx.fillStyle = '#166534';
      ctx.font = '700 16px system-ui, -apple-system, sans-serif';
      ctx.fillText('VALID UNTIL', 342, 354);
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 24px system-ui, -apple-system, sans-serif';
      const expiryLabel = pass.expiresAt
        ? new Date(pass.expiresAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : 'Lifetime Access';
      ctx.fillText(expiryLabel, 342, 402);

      // QR Code on Right
      const qrImg = new Image();
      qrImg.onload = () => {
        ctx.fillStyle = '#F6FAF7';
        ctx.fillRect(630, 174, 288, 288);
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 2;
        ctx.strokeRect(630, 174, 288, 288);
        ctx.drawImage(qrImg, 650, 194, 248, 248);

        ctx.fillStyle = '#475569';
        ctx.font = '700 15px system-ui, -apple-system, sans-serif';
        ctx.fillText('Show QR at counter to check in • Powered by PageBee.in', 42, 496);

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `${pass.passCode}-${business.slug || 'pagebee'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setIsDownloadingCard(false);
      };
      qrImg.src = codeQr;
    } catch {
      setIsDownloadingCard(false);
    }
  };

  const confirmWhatsAppHref = (pass: IssuedMembership) =>
    buildWhatsAppLink(
      business.whatsapp || business.phone || '',
      `Hi ${business.name}, I just registered for *${pass.planTitle}* (${currency}${pass.pricePaid}).\nPass ID: *${pass.passCode}*\nName: ${pass.customerName}\nPhone: +91 ${pass.customerPhone}`
    );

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
      {isOwner && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: themeTokens.primaryColor }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview</span>
            <span className="text-white/80 hidden sm:inline">
              • Service &amp; Membership Passes (/{business.slug}/passes)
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

      {/* Header */}
      <header
        className="border-b overflow-hidden"
        style={{
          backgroundColor: themeTokens.surfaceColor,
          borderColor: themeTokens.borderColor,
        }}
      >
        <PublicModuleHeroBanner
          business={business}
          primaryColor={themeTokens.primaryColor}
          heightClass="h-32 sm:h-44"
        />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-3.5 pb-5 space-y-3">
          <div
            className="flex items-center justify-between gap-2 pb-3 border-b"
            style={{ borderColor: themeTokens.borderColor }}
          >
            <span
              className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider truncate"
              style={{ color: themeTokens.primaryColor }}
            >
              <Ticket className="w-3 h-3 shrink-0" />
              <span className="truncate">Digital Membership Passes</span>
            </span>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — Digital Membership Passes`}
              shareText={`Explore membership passes from ${business.name}`}
              primaryColor={themeTokens.primaryColor}
              borderColor={themeTokens.borderColor}
              bgColor={themeTokens.isDark ? 'rgba(255,255,255,0.08)' : themeTokens.backgroundColor}
              textColor={themeTokens.textColor}
              isDark={themeTokens.isDark}
            />
          </div>

          <div className="flex items-center gap-3.5 min-w-0">
            {business.logo || business.profileImage ? (
              <img
                src={business.logo || business.profileImage}
                alt={business.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0 bg-white"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-2xl text-white font-extrabold text-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: themeTokens.primaryColor }}
              >
                {business.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold truncate" style={{ color: themeTokens.textColor }}>
                {business.name}
              </h1>
              {(business.city || business.address) && (
                <p className="text-xs flex items-center gap-1 truncate" style={{ color: themeTokens.mutedTextColor }}>
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: themeTokens.primaryColor }} />
                  <span className="truncate">{business.city || business.address}</span>
                </p>
              )}
            </div>
          </div>

          <PublicSocialContactBar
            business={business}
            isDark={themeTokens.isDark}
            primaryColor={themeTokens.primaryColor}
            align="start"
            compact
          />
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Issued Digital Pass Card Showcase */}
        {activePass && (
          <div className="bg-white rounded-3xl border-2 border-[#14532D] shadow-lg overflow-hidden animate-in fade-in duration-200">
            <div className="bg-[#14532D] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                  Digital Membership Pass Issued
                </div>
                <h2 className="text-lg font-black">{activePass.planTitle}</h2>
              </div>
              <span className="font-mono text-sm font-black px-3 py-1 rounded-xl bg-white text-[#14532D]">
                {activePass.passCode}
              </span>
            </div>

            <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="bg-[#F6FAF7] border border-[#14532D]/20 rounded-2xl p-3 shrink-0">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR ${activePass.passCode}`}
                    className="w-40 h-40 object-contain rounded-lg bg-white p-1"
                  />
                ) : (
                  <div className="w-40 h-40 flex items-center justify-center">
                    <QrCode className="w-12 h-12 text-[#14532D]" />
                  </div>
                )}
              </div>

              <div className="flex-1 w-full space-y-3">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Member</div>
                  <div className="text-base font-extrabold text-[#0F172A]">
                    {activePass.customerName}
                  </div>
                  <div className="text-xs text-slate-600">+91 {activePass.customerPhone}</div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-[#F6FAF7] rounded-xl p-3 border border-slate-100">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Remaining Visits
                    </div>
                    <div className="text-lg font-black text-[#14532D]">
                      {activePass.remainingVisits} / {activePass.totalVisits}
                    </div>
                  </div>
                  <div className="bg-[#F6FAF7] rounded-xl p-3 border border-slate-100">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Valid Until
                    </div>
                    <div className="text-sm font-black text-[#0F172A] mt-0.5">
                      {activePass.expiresAt
                        ? new Date(activePass.expiresAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Lifetime'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isDownloadingCard}
                    onClick={() => handleDownloadPassCard(activePass)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isDownloadingCard ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>Download Pass Image</span>
                  </button>

                  {confirmWhatsAppHref(activePass) !== '#' && (
                    <a
                      href={confirmWhatsAppHref(activePass)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-4 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/20 text-[#14532D] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Confirm on WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Pass Plans */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#14532D]" />
              <span>Available Membership &amp; Service Passes</span>
            </h2>
          </div>

          {isLoading ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#14532D] animate-spin" />
              <p className="text-xs font-semibold text-slate-500">Loading passes...</p>
            </div>
          ) : plans.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
              <Ticket className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-[#0F172A]">No active passes right now</h3>
              <p className="text-xs text-slate-500">
                Please check back soon or message {business.name} on WhatsApp for pass details.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#14532D]/40 transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/15">
                        {plan.totalVisits} {plan.totalVisits === 1 ? 'Visit' : 'Visits'} •{' '}
                        {formatValidityLabel(plan.validityDays)}
                      </span>
                      <span className="text-xl font-black text-[#14532D]">
                        {currency}
                        {plan.price.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-[#0F172A]">{plan.title}</h3>
                    {plan.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">{plan.description}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan(plan);
                      setFormError(null);
                    }}
                    className="w-full py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>Get Digital Pass</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Previously Issued Passes on This Device */}
        {savedPasses.length > 0 && (
          <section className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Your Saved Passes on This Device
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedPasses.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePass(p)}
                  className="text-left p-3.5 rounded-2xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#14532D]/15 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-black text-[#14532D]">{p.passCode}</div>
                    <div className="text-xs font-bold text-[#0F172A] truncate">{p.planTitle}</div>
                    <div className="text-[11px] text-slate-500 truncate">{p.customerName}</div>
                  </div>
                  <span className="text-xs font-extrabold text-[#166534] shrink-0">
                    View Card →
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Customer Purchase / Claim Pass Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#166534]">
                  Instant Digital QR Pass
                </span>
                <h3 className="text-lg font-black text-[#0F172A]">{selectedPlan.title}</h3>
                <p className="text-xs text-slate-500">
                  {currency}
                  {selectedPlan.price.toLocaleString('en-IN')} • {selectedPlan.totalVisits} Visits •{' '}
                  {formatValidityLabel(selectedPlan.validityDays)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleIssuePass} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  10-Digit WhatsApp Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(sanitizePhoneNumberInput(e.target.value))}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                  required
                />
              </div>

              {/* Payment Confirmation Mode */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Confirmation / Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('whatsapp')}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left cursor-pointer ${
                      paymentMethod === 'whatsapp'
                        ? 'bg-[#F6FAF7] border-[#14532D] text-[#14532D]'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    WhatsApp / At Counter
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left cursor-pointer ${
                      paymentMethod === 'upi'
                        ? 'bg-[#F6FAF7] border-[#14532D] text-[#14532D]'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    Pay via UPI ID
                  </button>
                </div>

                {paymentMethod === 'upi' && (business.upiId || business.upiQrImage) && (
                  <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-xs space-y-2.5">
                    <div className="font-bold text-[#14532D] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Pay {currency}{selectedPlan.price} via UPI</span>
                    </div>
                    <UpiPaymentsStrip compact label="Supported UPI Apps" />
                    {business.upiId && (
                      <div className="font-mono font-bold text-[#0F172A] select-all">
                        UPI ID: {business.upiId}
                      </div>
                    )}
                    {business.upiQrImage && (
                      <SmartImage
                        src={business.upiQrImage}
                        alt="UPI QR"
                        fallbackType="qr"
                        priority
                        className="w-28 h-28 object-contain rounded-lg border border-slate-200 bg-white"
                      />
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Generate My Digital Pass</span>
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="py-5 text-center text-xs" style={{ color: themeTokens.mutedTextColor }}>
        Powered by <span className="font-extrabold" style={{ color: themeTokens.primaryColor }}>PageBee.in</span>
      </footer>
    </div>
  );
};
