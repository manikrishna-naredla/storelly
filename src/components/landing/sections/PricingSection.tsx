import React, { useState, useEffect } from 'react';
import { CheckCircle2, Star, ShieldCheck } from 'lucide-react';
import { UpiPaymentsStrip } from '../../common/UpiBrandIcons';
import { PlatformPricingPlan, PlatformPricingCMS } from '../../../types/admin';
import {
  adminGetPricingPlans,
  adminGetPricingCMS,
  DEFAULT_PRICING_PLANS,
  DEFAULT_PRICING_CMS,
} from '../../../services/adminService';

interface Props {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
}

export const PricingSection: React.FC<Props> = ({ onOpenAuth }) => {
  const [plans, setPlans] = useState<PlatformPricingPlan[]>(DEFAULT_PRICING_PLANS);
  const [cms, setCms] = useState<PlatformPricingCMS>(DEFAULT_PRICING_CMS);

  useEffect(() => {
    const loadPricing = async () => {
      try {
        const [loadedPlans, loadedCms] = await Promise.all([
          adminGetPricingPlans(),
          adminGetPricingCMS(),
        ]);
        if (loadedPlans && loadedPlans.length > 0) {
          setPlans(loadedPlans.filter((p) => p.isActive !== false));
        }
        if (loadedCms && loadedCms.title) {
          setCms(loadedCms);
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

    window.addEventListener(
      'storelly_pricing_changed' as any,
      handlePlansChange as EventListener
    );
    window.addEventListener(
      'storelly_pricing_cms_changed' as any,
      handleCmsChange as EventListener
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
    };
  }, []);

  const gridColsClass =
    plans.length === 1
      ? 'md:grid-cols-1 max-w-md mx-auto'
      : plans.length === 2
      ? 'md:grid-cols-2 max-w-4xl mx-auto'
      : 'md:grid-cols-3';

  return (
    <section
      id="pricing"
      className="scroll-mt-24 py-20 sm:py-28 bg-[#F6FAF7] border-b border-[#E2ECE5]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
            {cms.badge || 'Transparent Pricing · Zero Commission'}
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
              'Zero commission on every order and booking. Keep 100% of your UPI payments.'}
          </p>
        </div>

        {/* Dynamic Pricing Tiers */}
        <div className={`grid grid-cols-1 ${gridColsClass} gap-6 lg:gap-8 items-stretch`}>
          {plans.map((plan) => {
            const isRecommended =
              plan.isRecommended || plan.badge === 'Recommended';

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

                  <div className="mb-7 pb-6 border-b border-current/15 flex items-baseline gap-1.5">
                    <span
                      className={`text-4xl font-heading font-black tabular-nums ${
                        isRecommended ? 'text-white' : 'text-[#0F172A]'
                      }`}
                    >
                      {plan.currency || '₹'}
                      {plan.monthlyPrice}
                    </span>
                    {plan.billingCycle && (
                      <span
                        className={`text-xs font-semibold ${
                          isRecommended ? 'text-emerald-100' : 'text-slate-600'
                        }`}
                      >
                        {plan.billingCycle}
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

        {/* Direct 0% Fee UPI Strip */}
        <div className="mt-12 flex justify-center">
          <UpiPaymentsStrip centered label="Direct 0% Fee Payments" />
        </div>

        {/* Footer Guarantee Note */}
        <div className="mt-6 flex items-center justify-center gap-2 text-center text-xs sm:text-sm text-slate-600 font-medium">
          <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
          <span>
            {cms.footerNote ||
              '0% transaction fee across all plans · Cancel or switch anytime · Direct UPI settlements.'}
          </span>
        </div>
      </div>
    </section>
  );
};
