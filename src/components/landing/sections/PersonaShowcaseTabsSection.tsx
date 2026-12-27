import React, { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Landmark,
  Sparkles,
  Store,
} from 'lucide-react';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';
import {
  getLandingVisualsConfig,
  LANDING_VISUALS_UPDATED_EVENT,
} from '../../../services/adminService';
import { DEFAULT_LANDING_VISUALS } from '../../../data/landingVisualDefaults';
import type {
  LandingPersonaId,
  PlatformLandingVisualsConfig,
} from '../../../types/admin';
import { SafeImage } from '../../common/SafeImage';

interface PersonaShowcaseTabsSectionProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onSelectModule?: (mod: InteractiveModuleKey) => void;
}

const PERSONA_ICONS: Record<LandingPersonaId, React.ComponentType<{ className?: string }>> = {
  creators: Sparkles,
  shops: Store,
  weddings_pros: Building2,
  leaders_agencies: Landmark,
};

const PERSONA_MODULE_MAP: Record<LandingPersonaId, InteractiveModuleKey> = {
  creators: 'biolink',
  shops: 'vendor',
  weddings_pros: 'bookings',
  leaders_agencies: 'growth',
};

export const PersonaShowcaseTabsSection: React.FC<PersonaShowcaseTabsSectionProps> = ({
  onOpenAuth,
  onSelectModule,
}) => {
  const [visuals, setVisuals] = useState<PlatformLandingVisualsConfig>(DEFAULT_LANDING_VISUALS);
  const [activePersonaId, setActivePersonaId] = useState<LandingPersonaId>('creators');

  useEffect(() => {
    let mounted = true;
    getLandingVisualsConfig(DEFAULT_LANDING_VISUALS)
      .then((cfg) => {
        if (mounted) setVisuals(cfg);
      })
      .catch(() => {});

    const handleUpdated = (e: Event) => {
      const detail = (e as CustomEvent<PlatformLandingVisualsConfig>).detail;
      if (detail) setVisuals(detail);
    };
    window.addEventListener(LANDING_VISUALS_UPDATED_EVENT, handleUpdated);
    return () => {
      mounted = false;
      window.removeEventListener(LANDING_VISUALS_UPDATED_EVENT, handleUpdated);
    };
  }, []);

  const personas = visuals.personas?.length ? visuals.personas : DEFAULT_LANDING_VISUALS.personas;
  const activePersona =
    personas.find((p) => p.id === activePersonaId) || personas[0];
  const PersonaIcon = PERSONA_ICONS[activePersona.id] || Sparkles;

  return (
    <section
      id="persona-showcase"
      aria-label="Built for Every Indian and Global Hustle"
      className="py-16 lg:py-24 bg-[#FFFFFF] border-b border-slate-200/80"
    >
      <style>{`
        @keyframes personaFadeSlide {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0px);
          }
        }
        .pb-persona-enter {
          animation: personaFadeSlide 0.36s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @media (prefers-reduced-motion: reduce) {
          .pb-persona-enter {
            animation: none !important;
          }
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Section Heading */}
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#14532D]">
            One Platform · Four Focused Workspaces
          </p>
          <h2
            className="text-3xl sm:text-5xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.03em] text-[#0F172A] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Built for Every Indian &amp; Global Hustle
          </h2>
          <p
            className="text-base sm:text-lg text-[#475569] leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            Choose your category below. PageBee activates only the tools you need — keeping your page and dashboard clean from day one.
          </p>
        </div>

        {/* 4 Interactive Persona Tabs */}
        <div
          role="tablist"
          aria-label="Business and creator categories"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {personas.map((persona) => {
            const Icon = PERSONA_ICONS[persona.id] || Sparkles;
            const isActive = persona.id === activePersona.id;
            return (
              <button
                key={persona.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActivePersonaId(persona.id);
                  onSelectModule?.(PERSONA_MODULE_MAP[persona.id]);
                }}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#14532D] border-[#14532D] text-white shadow-md shadow-[#14532D]/15'
                    : 'bg-[#F6FAF7] border-[#DCE8DF] text-[#0F172A] hover:border-[#14532D]/40 hover:bg-white'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-white border border-[#DCE8DF] text-[#14532D]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-sm font-bold leading-snug">
                  {persona.tabLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Persona Showcase Stage */}
        <div
          key={activePersona.id}
          role="tabpanel"
          className="pb-persona-enter rounded-3xl border border-[#DCE8DF] bg-[#F6FAF7] p-6 sm:p-8 lg:p-10 shadow-xs"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Visual Showcase Card */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-3xl overflow-hidden border border-[#DCE8DF] bg-white shadow-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E7F2EA]">
                  <SafeImage
                    src={activePersona.imageUrl}
                    alt={activePersona.tabLabel}
                    fallbackType="banner"
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                    <div className="bg-white/95 backdrop-blur rounded-xl px-3.5 py-2 shadow-sm">
                      <p className="text-xs font-mono font-bold text-[#14532D]">
                        https://pagebee.in/{activePersona.sampleSlug}
                      </p>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-[#14532D] text-white text-xs font-bold whitespace-nowrap">
                      0% Commission
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Persona Story + Clickable Feature Actions */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#14532D]">
                  <PersonaIcon className="w-4 h-4 shrink-0" />
                  <span>{activePersona.tabLabel}</span>
                </div>
                <h3
                  className="text-2xl sm:text-3xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.02em] text-[#0F172A] leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  {activePersona.headline}
                </h3>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {activePersona.subtitle}
                </p>
              </div>

              {/* Clean Feature List (Interactive Intent Buttons) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activePersona.features.map((feat) => (
                  <button
                    key={feat.title}
                    type="button"
                    onClick={() => onOpenAuth('signup', feat.intent)}
                    className="group p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-[#14532D] hover:shadow-sm text-left transition-all cursor-pointer flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#14532D] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-[#0F172A] group-hover:text-[#14532D] flex items-center justify-between gap-1">
                        <span className="truncate">{feat.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5 leading-snug">
                        {feat.detail}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Primary CTA */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup', activePersona.defaultIntent)}
                  className="min-h-[48px] bg-[#14532D] hover:bg-[#166534] text-white rounded-xl px-6 py-3 font-bold text-sm shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{activePersona.ctaLabel}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </button>
                <span className="text-xs font-medium text-[#475569]">
                  Add or remove extra tools anytime from your dashboard.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
