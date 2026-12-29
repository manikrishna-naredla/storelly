import React, { useState, useEffect } from 'react';
import { ArrowDown, ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { UpiPaymentsStrip } from '../../common/UpiBrandIcons';
import { HeroVerticalDeck } from './HeroVerticalDeck';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';
import { adminGetLandingHero } from '../../../services/adminService';

interface Props {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onSelectModule?: (mod: InteractiveModuleKey) => void;
}

const DEFAULT_HERO_COPY = {
  badge: "India's #1 Digital Business & Creator OS",
  headline: 'One Smart Page for Your Store, Creator Studio & Counter QR.',
  subtitle:
    'Launch a WhatsApp Storefront, Bio Link Hub, Digital Catalog, 1:1 Bookings, or Printable Counter QR Standee in minutes — with 0% PageBee commission.',
};

export const HeroSection: React.FC<Props> = ({ onOpenAuth, onSelectModule }) => {
  const [heroCopy, setHeroCopy] = useState(DEFAULT_HERO_COPY);

  useEffect(() => {
    let mounted = true;
    adminGetLandingHero()
      .then((hero: any) => {
        if (!mounted || !hero) return;
        const clean = (val: unknown) =>
          typeof val === 'string' && val.trim() && !val.toLowerCase().includes('storelly')
            ? val.trim()
            : '';
        setHeroCopy({
          badge: clean(hero.badge) || DEFAULT_HERO_COPY.badge,
          headline: clean(hero.headline) || DEFAULT_HERO_COPY.headline,
          subtitle: clean(hero.subtitle) || DEFAULT_HERO_COPY.subtitle,
        });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-label="PageBee Hero"
      className="w-full relative pt-24 lg:pt-28 pb-20 lg:pb-24 overflow-hidden bg-[#F6FAF7] border-b border-[#E2ECE5]"
    >
      {/* Subtle Daylight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_30%_45%,rgba(255,255,255,0.92)_0%,rgba(246,250,247,0.4)_65%,transparent_100%)]"
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT COLUMN: Editorial Headline, CTAs & Direct UPI Trust */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#14532D] mb-3.5">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{heroCopy.badge}</span>
            </p>

            <h1
              className="text-3xl sm:text-5xl lg:text-[48px] xl:text-[54px] font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.06] mb-5"
              style={{ textWrap: 'balance' }}
            >
              {heroCopy.headline}
            </h1>

            <p
              className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl mb-7"
              style={{ textWrap: 'balance' }}
            >
              {heroCopy.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 mb-7">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="min-h-[50px] bg-[#14532D] hover:bg-[#166534] text-white rounded-full px-7 py-3.5 font-['Outfit',sans-serif] font-bold text-sm sm:text-base shadow-md shadow-[#14532D]/15 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Create Free Page</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('vertical-showcase')}
                className="min-h-[50px] bg-white hover:bg-[#EDF7F0] border border-[#CFE3D5] text-[#0F172A] rounded-full px-6 py-3.5 font-['Outfit',sans-serif] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Explore 17 Verticals</span>
                <ArrowDown className="w-4 h-4 text-[#14532D] shrink-0" />
              </button>
            </div>

            <UpiPaymentsStrip
              align="responsive"
              label="Direct UPI · 0% PageBee Platform Commission"
              className="mb-5 w-full"
            />

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-semibold text-[#475569]">
              <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
                <Check className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                Free to start · No credit card needed
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => scrollToSection('interactive-modules')}
                className="inline-flex items-center gap-1 text-[#14532D] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>See live 3D previews</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Continuous 3D Circular 9:16 Orbit Stage */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <HeroVerticalDeck
              onSelectModule={onSelectModule}
              onOpenAuth={onOpenAuth}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
