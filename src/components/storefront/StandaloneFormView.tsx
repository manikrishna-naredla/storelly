import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MapPin,
  MessageCircle,
  Send,
} from 'lucide-react';
import { BusinessProfile, CustomForm } from '../../types';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import { isValid10DigitPhone, normalizeIndianPhone } from '../../services/growthModulesService';
import {
  getCustomFormBySlug,
  listCustomForms,
  submitCustomFormResponse,
} from '../../services/standaloneModulesService';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface StandaloneFormViewProps {
  business: BusinessProfile;
  formSlug?: string;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandaloneFormView: React.FC<StandaloneFormViewProps> = ({
  business,
  formSlug,
  isOwner = false,
  onBackToDashboard,
}) => {
  const [form, setForm] = useState<CustomForm | null>(null);
  const [allForms, setAllForms] = useState<CustomForm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [fallbackName, setFallbackName] = useState('');
  const [fallbackPhone, setFallbackPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submittedSummaryText, setSubmittedSummaryText] = useState('');
  const themeTokens = resolveModuleThemeTokens(business);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const activeForms = await listCustomForms(business.id, true);
        const resolved = formSlug
          ? await getCustomFormBySlug(business.id, formSlug)
          : activeForms[0] || null;
        if (mounted) {
          setAllForms(activeForms);
          setForm(resolved);
          document.title = resolved
            ? `${resolved.title} — ${business.name}`
            : `Enquiry Form — ${business.name}`;
        }
      } catch (err) {
        console.error('Error loading custom form:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [business.id, business.name, formSlug]);

  const hasPhoneField = Boolean(form?.fields?.some((f) => f.type === 'whatsapp_phone'));
  const hasNameField = Boolean(
    form?.fields?.some(
      (f) => f.type === 'short_text' && /name|brand|client|company/i.test(f.label)
    )
  );

  const handleSelectForm = (target: CustomForm) => {
    setForm(target);
    setAnswers({});
    setErrorMsg(null);
    setSubmittedSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setErrorMsg(null);

    // Client validation of required fields
    for (const field of form.fields || []) {
      const val = (answers[field.id] || '').trim();
      if (field.required && !val) {
        setErrorMsg(`Please fill in "${field.label}".`);
        return;
      }
      if (field.type === 'whatsapp_phone' && val) {
        const normalized = normalizeIndianPhone(val);
        if (!isValid10DigitPhone(normalized)) {
          setErrorMsg(`Please enter a valid 10-digit WhatsApp number for "${field.label}".`);
          return;
        }
      }
    }

    if (!hasPhoneField) {
      const normalizedFallback = normalizeIndianPhone(fallbackPhone);
      if (!isValid10DigitPhone(normalizedFallback)) {
        setErrorMsg('Please enter your 10-digit WhatsApp number.');
        return;
      }
    }
    if (!hasNameField && fallbackName.trim().length < 2) {
      setErrorMsg('Please enter your name.');
      return;
    }

    try {
      setIsSubmitting(true);
      const submission = await submitCustomFormResponse({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        form,
        answers,
        submitterName: hasNameField ? undefined : fallbackName.trim(),
        submitterPhone: hasPhoneField ? undefined : fallbackPhone.trim(),
      });

      const lines = Object.entries(submission.answers || {})
        .map(([k, v]) => `• ${k}: ${v}`)
        .join('\n');
      setSubmittedSummaryText(
        `Hi ${business.name}, I just submitted *${form.title}*:\n\n${lines}`
      );
      setSubmittedSuccess(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not submit the form. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappFollowupHref = buildWhatsAppLink(
    business.whatsapp || business.phone || '',
    submittedSummaryText || `Hi ${business.name}, I submitted an enquiry form!`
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
              • Custom Form (/{business.slug}/form/{form?.formSlug || formSlug || ''})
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
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-3.5 pb-5 space-y-3">
          <div
            className="flex items-center justify-between gap-2 pb-3 border-b"
            style={{ borderColor: themeTokens.borderColor }}
          >
            <span
              className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider truncate"
              style={{ color: themeTokens.primaryColor }}
            >
              <ClipboardList className="w-3 h-3 shrink-0" />
              <span className="truncate">Enquiry Form</span>
            </span>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — Enquiry Form`}
              shareText={`Submit an enquiry to ${business.name}`}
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

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {!formSlug && allForms.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {allForms.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectForm(f)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  form?.id === f.id
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-white text-[#0F172A] border-slate-200 hover:border-[#14532D]/40'
                }`}
              >
                {f.title}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-[#14532D] animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading form...</p>
          </div>
        ) : !form ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
            <h2 className="text-base font-extrabold text-[#0F172A]">Form not available</h2>
            <p className="text-xs text-slate-500">
              This form may have been paused or moved by {business.name}.
            </p>
          </div>
        ) : submittedSuccess ? (
          <div className="bg-white rounded-3xl border-2 border-[#14532D] p-6 sm:p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-black text-[#0F172A]">Enquiry Submitted!</h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Thank you! Your response for <strong>{form.title}</strong> has been sent to {business.name}.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {whatsappFollowupHref !== '#' && (
                <a
                  href={whatsappFollowupHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Also Send on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setFallbackName('');
                  setFallbackPhone('');
                  setSubmittedSuccess(false);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-slate-200 text-[#0F172A] text-xs font-bold cursor-pointer"
              >
                Submit Another Response
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-5">
            <div className="space-y-1 pb-3 border-b border-slate-100">
              <h2 className="text-xl font-black text-[#0F172A]">{form.title}</h2>
              {form.description && (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {form.description}
                </p>
              )}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!hasNameField && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    value={fallbackName}
                    onChange={(e) => setFallbackName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    required
                  />
                </div>
              )}

              {!hasPhoneField && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    10-Digit WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={fallbackPhone}
                    onChange={(e) => setFallbackPhone(sanitizePhoneNumberInput(e.target.value))}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    required
                  />
                </div>
              )}

              {(form.fields || []).map((field) => {
                const value = answers[field.id] || '';
                const setVal = (v: string) =>
                  setAnswers((prev) => ({ ...prev, [field.id]: v }));

                return (
                  <div key={field.id}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {field.label} {field.required && <span className="text-rose-600">*</span>}
                    </label>

                    {field.type === 'long_notes' ? (
                      <textarea
                        rows={3}
                        value={value}
                        onChange={(e) => setVal(e.target.value)}
                        placeholder={field.placeholder || 'Write details here...'}
                        required={field.required}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                      />
                    ) : field.type === 'dropdown_select' ? (
                      <select
                        value={value}
                        onChange={(e) => setVal(e.target.value)}
                        required={field.required}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                      >
                        <option value="">Select an option...</option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'date_picker' ? (
                      <input
                        type="date"
                        value={value}
                        onChange={(e) => setVal(e.target.value)}
                        required={field.required}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                      />
                    ) : field.type === 'whatsapp_phone' ? (
                      <input
                        type="tel"
                        inputMode="numeric"
                        value={value}
                        onChange={(e) => setVal(sanitizePhoneNumberInput(e.target.value))}
                        placeholder={field.placeholder || '10-digit WhatsApp number'}
                        required={field.required}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                      />
                    ) : (
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => setVal(e.target.value)}
                        placeholder={field.placeholder || ''}
                        required={field.required}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F6FAF7] text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                      />
                    )}
                  </div>
                );
              })}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{form.submitButtonText || 'Submit Enquiry'}</span>
              </button>
            </form>
          </div>
        )}
      </main>

      <footer className="py-5 text-center text-xs" style={{ color: themeTokens.mutedTextColor }}>
        Powered by <span className="font-extrabold" style={{ color: themeTokens.primaryColor }}>PageBee.in</span>
      </footer>
    </div>
  );
};
