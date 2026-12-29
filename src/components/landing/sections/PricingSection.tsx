import React, { useState, useEffect } from 'react';
import { CheckCircle2, Star, ShieldCheck } from 'lucide-react';
import { UpiPaymentsStrip } from '../../common/UpiBrandIcons';
import { CurrencySwitcherPill } from '../../common/CurrencySwitcherPill';
import { PlatformPricingPlan, PlatformPricingCMS } from '../../../types/admin';
import {
  adminGetPricingPlans,
  adminGetPricingCMS,
  DEFAULT_PRICING_PLANS,
  DEFAULT_PRICING_CMS,
} from '../../../services/adminService';
import {
  DEFAULT_MULTI_CURRENCY_PRICING,
  MULTI_CURRENCY_CHANGED_EVENT,
  MultiCurrencyPricingMap,
  fetchMultiCurrencyPricing,
  formatCurrencyAmount,
  formatPrice,
  usePreferredCurrency,
} from '../../../utils/currencyHelper';

interface Props {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
}

export const PricingSection: React.FC<Props> = ({ onOpenAuth }) => {
  const [plans, setPlans] = useState<PlatformPricingPlan[]>(DEFAULT_PRICING_PLANS);
  const [cms, setCms] = useState<PlatformPricingCMS>(DEFAULT_PRICING_CMS);
  const [selectedCurrency, setSelectedCurrency] = usePreferredCurrency();
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'yearly'>('monthly');
  const [multiCurrencyPricing, setMultiCurrencyPricing] = useState<MultiCurrencyPricingMap>(
    DEFAULT_MULTI_CURRENCY_PRICING,
  );

  useEffect(() => {
    const loadPricing = async () => {
      try {
        const [loadedPlans, loadedCms, loadedMulti] = await Promise.all([
          adminGetPricingPlans(),
          adminGetPricingCMS(),
          fetchMultiCurrencyPricing(),
        ]);
        if (loadedPlans && loadedPlans.length > 0) {
          setPlans(loadedPlans.filter((p) => p.isActive !== false));
        }
        if (loadedCms && loadedCms.title) {
          setCms(loadedCms);
        }
        if (loadedMulti) {
          setMultiCurrencyPricing(loadedMulti);
        }
      } catch (e) {
        console.warn('Error loading dynamic pricing in PricingSection:', e);
      }
    };

    loadPricing();

    const handlePlansChange = (e: CustomEvent) => {
      if (e.detail?.plans) {
        setPlans(
          e.detail.plans.filter((p: PlatformPricingPlan) => p.isActive !== false)
        );
      }
    };

    const handleCmsChange = (e: CustomEvent) => {
      if (e.detail) {
        setCms(e.detail);
      }
    };

    const handleMultiChange = (e: CustomEvent) => {
      if (e.detail) {
        setMultiCurrencyPricing(e.detail);
      }
    };

    window.addEventListener(
      'storelly_pricing_changed' as any,
      handlePlansChange as EventListener
    );
    window.addEventListener(
      'storelly_pricing_cms_changed' as any,
      handleCmsChange as EventListener
    );
    window.addEventListener(
      MULTI_CURRENCY_CHANGED_EVENT as any,
      handleMultiChange as EventListener
    );

    return () => {
      window.removeEventListener(
        'storelly_pricing_changed' as any,
        handlePlansChange as EventListener
      );
      window.removeEventListener(
        'storelly_pricing_cms_changed' as any,
        handleCmsChange as EventListener
      );
      window.removeEventListener(
        MULTI_CURRENCY_CHANGED_EVENT as any,
        handleMultiChange as EventListener
      );
    };
  }, []);

  const gridColsClass =
    plans.length === 1
      ? 'md:grid-cols-1 max-w-md mx-auto'
      : plans.length === 2
      ? 'md:grid-cols-2 max-w-4xl mx-auto'
      : 'md:grid-cols-3';

  const activeCurrencyPrices =
    multiCurrencyPricing[selectedCurrency] || DEFAULT_MULTI_CURRENCY_PRICING.INR;

  return (
    <section
      id="pricing"
      className="w-full scroll-mt-24 py-20 sm:py-28 bg-[#F6FAF7] border-b border-[#E2ECE5]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
            {cms.badge || 'Transparent Pricing · 0% PageBee Commission'}
          </p>
          <h2
            className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.035em] leading-[1.06]"
            style={{ textWrap: 'balance' }}
          >
            {cms.title && cms.title.includes('.') ? (
              <>
                {cms.title.split('.')[0]}.{' '}
                <span className="text-[#14532D]">
                  {cms.title.split('.').slice(1).join('.').trim()}
                </span>
              </>
            ) : (
              cms.title || (
                <>
                  Start free.{' '}
                  <span className="text-[#14532D]">
                    Upgrade when you grow.
                  </span>
                </>
              )
            )}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {cms.subtitle ||
              '0% PageBee platform commission on your orders, bookings, and leads across every plan. Standard payment gateway charges apply only if you enable an online gateway.'}
          </p>

          {/* Compact Billing Toggle + Currency Switcher Pill */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#CFE3D5] shadow-xs">
              <button
                type="button"
                onClick={() => setBillingInterval('monthly')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  billingInterval === 'monthly'
                    ? 'bg-[#14532D] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#14532D]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingInterval('yearly')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  billingInterval === 'yearly'
                    ? 'bg-[#14532D] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#14532D]'
                }`}
              >
                Yearly
              </button>
            </div>

            <CurrencySwitcherPill
              value={selectedCurrency}
              onChange={setSelectedCurrency}
              variant="light"
              align="right"
            />
          </div>
        </div>

        {/* Dynamic Pricing Tiers */}
        <div className={`grid grid-cols-1 ${gridColsClass} gap-6 lg:gap-8 items-stretch`}>
          {plans.map((plan) => {
            const isRecommended =
              plan.isRecommended || plan.badge === 'Recommended';
            const isFree = Number(plan.monthlyPrice) === 0;
            const isProConfiguredTier =
              !isFree &&
              (isRecommended ||
                plan.id.toLowerCase().includes('pro') ||
                plan.name.toLowerCase().includes('pro'));

            const displayPrice = isFree
              ? formatCurrencyAmount(0, selectedCurrency)
              : isProConfiguredTier
              ? formatCurrencyAmount(
                  billingInterval === 'yearly'
                    ? activeCurrencyPrices.yearlyPrice
                    : activeCurrencyPrices.monthlyPrice,
                  selectedCurrency,
                )
              : formatPrice(
                  billingInterval === 'yearly' && plan.yearlyPrice && plan.yearlyPrice > 0
                    ? plan.yearlyPrice
                    : plan.monthlyPrice,
                  selectedCurrency,
                );

            const displayCycle = isFree
              ? plan.billingCycle || '/ forever'
              : billingInterval === 'yearly'
              ? '/ year'
              : plan.billingCycle || '/ month';

            return (
              <div
                key={plan.id}
                className={`p-7 sm:p-8 rounded-3xl flex flex-col justify-between relative transition-all ${
                  isRecommended
                    ? 'bg-[#14532D] text-white border-2 border-[#166534] shadow-2xl shadow-[#14532D]/20 md:-translate-y-2'
                    : 'bg-white border border-[#DCE8DF] text-[#0F172A] shadow-sm'
                }`}
              >
                {(plan.badge || isRecommended) && (
                  <div
                    className={`absolute -top-3.5 left-1/2 -translate-x-1/2 text-[11px] font-extrabold uppercase px-3.5 py-1 rounded-full tracking-wider flex items-center gap-1.5 shadow-sm whitespace-nowrap ${
                      isRecommended
                        ? 'bg-[#FFFFFF] text-[#14532D] border border-[#CFE3D5]'
                        : 'bg-[#14532D] text-white'
                    }`}
                  >
                    <Star
                      className={`w-3 h-3 ${
                        isRecommended
                          ? 'fill-[#14532D] text-[#14532D]'
                          : 'fill-white text-white'
                      }`}
                    />
                    <span>{plan.badge || 'Recommended'}</span>
                  </div>
                )}

                <div>
                  <h3
                    className={`text-xl font-heading font-black mb-1 ${
                      isRecommended ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    {plan.name}
                  </h3>
                  <p
                    className={`text-xs sm:text-sm mb-6 leading-relaxed ${
                      isRecommended ? 'text-emerald-100' : 'text-slate-600'
                    }`}
                  >
                    {plan.tagline}
                  </p>

                  <div className="mb-7 pb-6 border-b border-current/15 flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className={`text-4xl font-heading font-black tabular-nums ${
                        isRecommended ? 'text-white' : 'text-[#0F172A]'
                      }`}
                    >
                      {displayPrice}
                    </span>
                    {displayCycle && (
                      <span
                        className={`text-xs font-semibold ${
                          isRecommended ? 'text-emerald-100' : 'text-slate-600'
                        }`}
                      >
                        {displayCycle}
                      </span>
                    )}
                    {!isFree && billingInterval === 'monthly' && isProConfiguredTier && (
                      <span
                        className={`w-full text-[11px] font-semibold mt-1 ${
                          isRecommended ? 'text-emerald-200' : 'text-[#166534]'
                        }`}
                      >
                        or {formatCurrencyAmount(activeCurrencyPrices.yearlyPrice, selectedCurrency)} / year
                      </span>
                    )}
                  </div>

                  <ul
                    className={`space-y-3 mb-8 text-sm ${
                      isRecommended ? 'text-emerald-50' : 'text-slate-700'
                    }`}
                  >
                    {plan.features?.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isRecommended ? 'text-emerald-300' : 'text-[#166534]'
                          }`}
                        />
                        <span className="font-medium leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (plan.ctaAction === 'login') onOpenAuth('login');
                    else onOpenAuth('signup');
                  }}
                  className={`w-full min-h-[46px] py-3 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                    isRecommended
                      ? 'bg-[#FFFFFF] text-[#14532D] hover:bg-[#EDF7F0] shadow-md'
                      : 'bg-[#14532D] text-white hover:bg-[#166534] shadow-xs'
                  }`}
                >
                  {plan.ctaText ||
                    (plan.monthlyPrice === 0 ? 'Start Free' : 'Get Started')}
                </button>
              </div>
            );
          })}
        </div>

        {/* One-Time Event / Campaign Pass */}
        <div className="mt-8 max-w-4xl mx-auto p-6 sm:p-7 rounded-3xl bg-white border border-[#CFE3D5] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#14532D] text-[11px] font-bold uppercase tracking-wider">
              30-Day Validity · No Subscription
            </span>
            <h3 className="text-lg sm:text-xl font-heading font-black text-[#0F172A]">
              One-Time Event / Campaign Pass
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
              Perfect for workshops, festive pop-ups, launches, and seasonal campaigns. Pay once for 30 days of full Pro tools with zero auto-renewal.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-heading font-black text-[#14532D] tabular-nums">
                {selectedCurrency === 'INR' ? '₹149–₹499' : '$2–$6'}
              </span>
              <span className="text-xs font-semibold text-slate-500">/ 30 days</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('signup', 'campaign_pass')}
              className="px-5 min-h-[42px] rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              Get 30-Day Pass
            </button>
          </div>
        </div>

        {/* Direct UPI Strip (shown prominently for Indian visitors) */}
        {selectedCurrency === 'INR' && (
          <div className="mt-12 flex justify-center">
            <UpiPaymentsStrip centered label="Direct UPI · 0% PageBee Commission" />
          </div>
        )}

        {/* Transparent Commission vs Gateway Fee Disclosure */}
        <div className="mt-8 max-w-4xl mx-auto p-4 sm:p-5 rounded-2xl bg-white border border-[#DCE8DF] flex items-start gap-3 text-left text-xs sm:text-sm text-slate-600 leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#0F172A]">
              0% PageBee platform commission — clear fee breakdown
            </p>
            <p>
              PageBee does not take a percentage cut from your orders, bookings, or enquiries on any plan. Direct UPI payments settle straight into your account without PageBee fees. If you choose to enable a third-party online payment gateway (such as Razorpay for cards, netbanking, or wallets), standard gateway and bank processing charges apply directly from that provider.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
