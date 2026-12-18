import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { LandingNavbar } from './LandingNavbar';
import { LandingFooter } from './LandingFooter';
import {
  UpiLogo,
  GooglePayLogo,
  PhonePeLogo,
  PaytmLogo,
  BhimLogo,
} from './LandingIcons';
import { TrustSection } from './sections/TrustSection';
import { VerticalShowcaseCarousel } from './sections/VerticalShowcaseCarousel';
import {
  FannedPhoneShowcaseSection,
  InteractiveModuleKey,
} from './sections/FannedPhoneShowcaseSection';
import { ThemeGallerySection } from './sections/ThemeGallerySection';
import { PlatformMatrixAndStandeeSection } from './sections/PlatformMatrixAndStandeeSection';
import { VoiceReviewsShowcaseSection } from './sections/VoiceReviewsShowcaseSection';
import { PricingSection } from './sections/PricingSection';
import { FAQSection } from './sections/FAQSection';
import { HeroVerticalDeck } from './sections/HeroVerticalDeck';
import { adminGetLandingHero, DEFAULT_LANDING_HERO } from '../../services/adminService';
import { PlatformLandingHeroConfig } from '../../types/admin';

interface MasterLandingViewProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onOpenMasterAdmin?: () => void;
}

/**
 * Static WhatsApp-chat-wallpaper-style tiled SVG doodle background for the Hero section.
 */
const HeroWallpaperSvg: React.FC = () => (
  <svg
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.055] text-[#14532D]"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <pattern
        id="pagebee-chat-doodle"
        width="180"
        height="180"
        patternUnits="userSpaceOnUse"
      >
        <g transform="translate(18 20) rotate(-8)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l2-5h14l2 5" />
          <path d="M4 9v10h16V9" />
          <path d="M9 19v-5h6v5" />
        </g>
        <g transform="translate(96 14) rotate(10)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8h14l-1.5 11h-11L5 8z" />
          <path d="M8.5 8V6a3.5 3.5 0 017 0v2" />
        </g>
        <g transform="translate(142 64) rotate(-6)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="2" width="7" height="7" rx="1.5" />
          <rect x="13" y="2" width="7" height="7" rx="1.5" />
          <rect x="2" y="13" width="7" height="7" rx="1.5" />
          <path d="M13 13h3v3h-3zM18 18h2" />
        </g>
        <g transform="translate(64 78) rotate(-10)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 11a7.5 7.5 0 01-11.2 6.5L3 19l1.5-4.5A7.5 7.5 0 1119 11z" />
          <path d="M8.5 10.5h5M8.5 13.5h3" />
        </g>
        <g transform="translate(16 112) rotate(12)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="9" />
          <path d="M8 7.5h6M8 10.5h6M9.5 7.5c2 0 3 1 3 2.5s-1 2.5-3 2.5l3.5 3.5" />
        </g>
        <g transform="translate(116 128) rotate(8)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13a4 4 0 005.6 0l2-2a4 4 0 00-5.6-5.6l-1 1" />
          <path d="M12 9a4 4 0 00-5.6 0l-2 2a4 4 0 005.6 5.6l1-1" />
        </g>
        <g transform="translate(68 142) rotate(-7)" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h8l4 4v13H6V3z" />
          <path d="M14 3v4h4M9 12h6M9 15.5h4" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#pagebee-chat-doodle)" />
  </svg>
);

export const MasterLandingView: React.FC<MasterLandingViewProps> = ({
  onOpenAuth,
  onOpenMasterAdmin,
}) => {
  const [activeModule, setActiveModule] = useState<InteractiveModuleKey>('biolink');

  const [heroConfig, setHeroConfig] = useState<PlatformLandingHeroConfig>(() => {
    try {
      const saved = localStorage.getItem('storelly_landing_hero_config');
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback to default config
    }
    return DEFAULT_LANDING_HERO;
  });

  useEffect(() => {
    let isMounted = true;
    adminGetLandingHero().then((data) => {
      if (isMounted && data) {
        setHeroConfig(data);
      }
    });

    const handleHeroChanged = (e: CustomEvent<PlatformLandingHeroConfig>) => {
      if (e?.detail) {
        setHeroConfig(e.detail);
      }
    };

    window.addEventListener('storelly_hero_changed', handleHeroChanged as EventListener);
    return () => {
      isMounted = false;
      window.removeEventListener('storelly_hero_changed', handleHeroChanged as EventListener);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A] font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Fixed 72px Sticky Navbar */}
      <LandingNavbar onOpenAuth={onOpenAuth} />

      {/* 2. Hero Section — Fixed Top Spacing (pt-24 lg:pt-28 pb-14) so Headline NEVER Clips */}
      <section className="relative pt-24 lg:pt-28 pb-16 lg:pb-20 overflow-hidden bg-[#F6FAF7] border-b border-[#E2ECE5]">
        <HeroWallpaperSvg />

        {/* Subtle Forest-Mint Accent Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-20 right-0 w-[400px] h-[400px] rounded-full bg-[#DCFCE7]/60 blur-3xl"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Editorial Hero Column */}
            <div className="lg:col-span-6 space-y-5">
              {/* Crisp Upright Kicker Line (Reference Style in PageBee.in Forest Green) */}
              <p className="text-sm sm:text-[15px] font-['Outfit',sans-serif] font-semibold tracking-[-0.01em] text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Zero commission, 5-minute setup</span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span className="text-[#14532D] font-bold">More orders, more repeat buyers.</span>
              </p>

              <h1
                className="text-4xl sm:text-5xl lg:text-[58px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] leading-[1.06] tracking-[-0.035em]"
                style={{ textWrap: 'balance' }}
              >
                {heroConfig.headline && (heroConfig.headline.includes('PageBee') || heroConfig.headline.includes('Storelly')) ? (
                  <>
                    {heroConfig.headline.replace(/Storelly/g, 'PageBee.in').split('PageBee.in')[0]}
                    <span className="text-[#14532D]">PageBee.in</span>
                    {heroConfig.headline.replace(/Storelly/g, 'PageBee.in').split('PageBee.in')[1] || ''}
                  </>
                ) : (
                  <>
                    One Digital Business OS for{' '}
                    <span className="text-[#14532D]">
                      Local Shops &amp; Creators.
                    </span>
                  </>
                )}
              </h1>

              {/* 0% Commission Hand-Drawn SVG Circle Callout (Upright Bold Geometric) */}
              <div className="flex flex-wrap items-center justify-start gap-2 sm:gap-4 py-1">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.03em] text-[#0F172A]">
                  Sell with
                </span>

                <div className="inline-flex items-center">
                  <div className="relative inline-flex items-center justify-center mx-2 px-1 py-0.5">
                    <span className="relative z-10 px-4 sm:px-5 py-1 text-[#14532D] font-['Outfit',sans-serif] font-extrabold text-5xl sm:text-6xl lg:text-7xl tracking-tighter select-none">
                      0
                    </span>
                    <svg
                      className="absolute -inset-3.5 sm:-inset-4 lg:-inset-5 w-[calc(100%+28px)] sm:w-[calc(100%+32px)] lg:w-[calc(100%+40px)] h-[calc(100%+28px)] sm:h-[calc(100%+32px)] lg:h-[calc(100%+40px)] pointer-events-none z-20 text-[#166534] overflow-visible"
                      viewBox="0 0 160 160"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M 80 12 C 122 9, 154 36, 150 82 C 146 126, 112 152, 68 154 C 24 156, 6 122, 8 80 C 10 38, 44 12, 92 10 C 136 8, 156 38, 152 82 C 147 120, 114 148, 76 150"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 74 18 C 114 16, 144 42, 142 80 C 140 114, 108 142, 64 144 C 32 146, 14 116, 16 78 C 18 42, 50 18, 86 16"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        className="opacity-70"
                      />
                    </svg>
                  </div>

                  <span className="text-4xl sm:text-5xl font-['Outfit',sans-serif] font-extrabold text-[#14532D]">
                    %
                  </span>
                </div>

                <span className="text-2xl sm:text-3xl lg:text-4xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.03em] text-[#14532D]">
                  Commission
                </span>
              </div>

              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl font-medium">
                {heroConfig.subtitle}
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="min-h-[52px] px-7 py-3.5 rounded-full bg-[#14532D] hover:bg-[#166534] text-white font-['Outfit',sans-serif] font-bold text-base tracking-[-0.01em] shadow-md shadow-[#14532D]/15 flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <span>Get started free</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('interactive-modules')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="min-h-[52px] px-7 py-3.5 rounded-full bg-white hover:bg-[#EDF7F0] text-[#0F172A] border border-[#CFE3D5] font-['Outfit',sans-serif] font-bold text-base tracking-[-0.01em] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                >
                  Explore the tools
                </button>
              </div>

              {/* Trust Ticks & Direct UPI Strip */}
              <div className="pt-4 border-t border-[#DCE8DF] space-y-3.5">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                    <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
                    <span>Free to start · No card needed</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                    <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
                    <span>Setup in under 5 minutes</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                    <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
                    <span>17 Store Verticals + Creator Studio</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                    Direct 0% Fee Payments:
                  </span>
                  <div className="inline-flex flex-wrap items-center gap-3 bg-white border border-[#DCE8DF] px-3.5 py-1.5 rounded-full shadow-xs">
                    <UpiLogo size={20} />
                    <GooglePayLogo height={18} />
                    <PhonePeLogo size={20} />
                    <PaytmLogo height={18} />
                    <BhimLogo height={18} />
                  </div>
                </div>
              </div>
            </div>

            {/* Right 3D Circular 9:16 Animated Showcase Deck */}
            <div className="lg:col-span-6 relative flex items-center justify-center">
              <HeroVerticalDeck onSelectModule={setActiveModule} onOpenAuth={onOpenAuth} />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Floating 4-Column White Trust Bar */}
      <TrustSection />

      {/* 4. Step 01 (17 Vendor Verticals) & Step 02 (9 Creator Modules) — 9:16 Vertical Sliders */}
      <VerticalShowcaseCarousel
        onOpenAuth={onOpenAuth}
        onSelectModule={setActiveModule}
      />

      {/* 5. Step 03 — New Growth, Loyalty & Counter Suite + Full Platform Matrix & A4 QR Standee */}
      <PlatformMatrixAndStandeeSection
        onOpenAuth={onOpenAuth}
        onSelectModule={setActiveModule}
      />

      {/* 6. Interactive 3D Tilted 3-Phone Live Preview Stage */}
      <FannedPhoneShowcaseSection
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        onOpenAuth={onOpenAuth}
      />

      {/* 7. Portrait 2-Row Theme Gallery (12 Themes) */}
      <ThemeGallerySection onOpenAuth={onOpenAuth} />

      {/* 8. Interactive Voice & Text Reviews + Website Embed Widget */}
      <VoiceReviewsShowcaseSection onOpenAuth={onOpenAuth} />

      {/* 9. Dynamic PageBee.in Pricing Section */}
      <PricingSection onOpenAuth={onOpenAuth} />

      {/* 10. FAQ & Contact */}
      <FAQSection />

      {/* 11. PageBee.in Forest Green Footer */}
      <LandingFooter
        onOpenMasterAdmin={onOpenMasterAdmin}
        onOpenAuth={onOpenAuth}
      />
    </div>
  );
};
