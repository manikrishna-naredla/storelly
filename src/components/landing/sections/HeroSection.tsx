import React, { useState, useEffect } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Award,
  Check,
  Link2,
  Pause,
  Play,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import { HeroVerticalDeck } from './HeroVerticalDeck';
import { UpiPaymentsStrip } from '../../common/UpiBrandIcons';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';
import { adminGetLandingHero } from '../../../services/adminService';

interface Props {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onSelectModule?: (mod: InteractiveModuleKey) => void;
}

interface FloatingModuleBadge {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  positionClass: string;
  durationSec: number;
  delaySec: number;
  tiltClass: string;
}

const FLOATING_MODULES: FloatingModuleBadge[] = [
  {
    id: 'biolink',
    label: 'Bio Link',
    icon: Link2,
    positionClass: 'hidden 2xl:flex top-24 left-6',
    durationSec: 6.4,
    delaySec: 0,
    tiltClass: '-rotate-6',
  },
  {
    id: 'store',
    label: 'WhatsApp Store',
    icon: ShoppingBag,
    positionClass: 'hidden 2xl:flex bottom-20 left-6',
    durationSec: 7.2,
    delaySec: 0.8,
    tiltClass: 'rotate-3',
  },
  {
    id: 'offers',
    label: 'Offer Tag',
    icon: Tag,
    positionClass: 'hidden 2xl:flex top-24 right-6',
    durationSec: 6.8,
    delaySec: 1.1,
    tiltClass: 'rotate-6',
  },
  {
    id: 'stamp',
    label: 'Stamp Card',
    icon: Award,
    positionClass: 'hidden 2xl:flex bottom-20 right-6',
    durationSec: 7.6,
    delaySec: 0.4,
    tiltClass: '-rotate-6',
  },
];

export const HeroSection: React.FC<Props> = ({ onOpenAuth, onSelectModule }) => {
  const [isMotionPaused, setIsMotionPaused] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  const [heroBadge, setHeroBadge] = useState<string>('Built for Creators, Brands & Local Stores');
  const [heroSubtitle, setHeroSubtitle] = useState<string>('');

  useEffect(() => {
    const applyHero = (hero: any) => {
      if (hero?.badge && !String(hero.badge).toLowerCase().includes('storelly')) {
        setHeroBadge(hero.badge);
      }
      if (hero?.subtitle && !String(hero.subtitle).toLowerCase().includes('storelly')) {
        setHeroSubtitle(hero.subtitle);
      }
    };
    adminGetLandingHero().then(applyHero).catch(() => {});
    const onHeroChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) applyHero(detail);
    };
    window.addEventListener('storelly_hero_changed', onHeroChanged);
    return () => window.removeEventListener('storelly_hero_changed', onHeroChanged);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setIsMotionPaused(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: isMotionPaused ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      aria-label="PageBee Hero"
      className="relative pt-24 lg:pt-28 pb-16 lg:pb-20 overflow-hidden bg-[#F6FAF7] border-b border-[#E2ECE5]"
    >
      <style>{`
        @keyframes beeFloat {
          0%, 100% {
            transform: translateY(0px) rotate(-6deg);
          }
          50% {
            transform: translateY(-7px) rotate(-2deg);
          }
        }
        @keyframes beeWingLeft {
          0%, 100% {
            transform: rotate(0deg) scale(1);
          }
          50% {
            transform: rotate(-14deg) scale(1.04);
          }
        }
        @keyframes beeWingRight {
          0%, 100% {
            transform: rotate(0deg) scale(1);
          }
          50% {
            transform: rotate(14deg) scale(1.04);
          }
        }
        @keyframes heroModuleFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-10px);
          }
        }
        .pb-bee-bob {
          animation: beeFloat 3.4s ease-in-out infinite;
          transform-origin: center bottom;
        }
        .pb-wing-left {
          animation: beeWingLeft 0.36s ease-in-out infinite;
          transform-origin: 224px 236px;
        }
        .pb-wing-right {
          animation: beeWingRight 0.36s ease-in-out infinite;
          transform-origin: 288px 236px;
        }
        .pb-module-float {
          animation-name: heroModuleFloat;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        .pb-motion-paused,
        .pb-motion-paused * {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .pb-bee-bob,
          .pb-wing-left,
          .pb-wing-right,
          .pb-module-float {
            animation: none !important;
          }
        }
      `}</style>

      {/* Subtle Radial Daylight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_35%_48%,rgba(255,255,255,0.9)_0%,rgba(246,250,247,0.35)_65%,transparent_100%)]"
      />

      {/* Outer Ultra-Wide Floating Module Badges (Never Collides with Content or Mobile Deck) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 max-w-[1600px] mx-auto select-none ${
          isMotionPaused ? 'pb-motion-paused' : ''
        }`}
      >
        {FLOATING_MODULES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              style={{
                animationDuration: `${item.durationSec}s`,
                animationDelay: `${item.delaySec}s`,
              }}
              className={`pb-module-float absolute ${item.positionClass} items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm text-[#14532D] ${item.tiltClass}`}
            >
              <span className="w-7 h-7 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] flex items-center justify-center shrink-0">
                <Icon className="w-3.5 h-3.5 text-[#14532D]" />
              </span>
              <span className="text-xs font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Main 2-Column Hero Grid: Editorial PageBee Left + Animated 9:16 Mobile Showcase Right */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column: PageBee Hero Content */}
          <div
            className={`lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left ${
              isMotionPaused ? 'pb-motion-paused' : ''
            }`}
          >
            {/* Top Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm mb-6">
              <Sparkles className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
              <span className="text-xs sm:text-[13px] font-semibold text-[#0F172A] tracking-tight">
                {heroBadge}
              </span>
            </div>

            {/* Giant Wordmark with Animated Honeybee Chain-Link Mascot Perched on "Bee" */}
            <h1 className="mt-3 sm:mt-4 text-6xl sm:text-7xl xl:text-8xl font-['Outfit',sans-serif] font-black tracking-[-0.04em] leading-none select-none mb-4 pt-6 sm:pt-8">
              <span className="text-[#14532D]">Page</span>
              <span className="relative inline-block text-[#0F172A]">
                Bee
            {/* Perched Animated PageBee Chain-Link + Honeybee Mascot */}
            <span
              aria-hidden="true"
              className="pb-bee-bob absolute -top-9 sm:-top-12 left-1 sm:left-2 w-11 h-11 sm:w-14 sm:h-14 pointer-events-none drop-shadow-sm"
            >
              <svg
                viewBox="0 0 512 512"
                className="w-full h-full overflow-visible"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="hero_bee_bg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#14532D" />
                    <stop offset="100%" stopColor="#166534" />
                  </linearGradient>
                  <linearGradient id="hero_bee_gold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FDE047" />
                    <stop offset="100%" stopColor="#FACC15" />
                  </linearGradient>
                </defs>

                {/* Fluttering Wings */}
                <g className="pb-wing-left">
                  <path
                    d="M220 198 C184 108 86 102 68 164 C52 214 118 248 206 244 Z"
                    fill="#FFFFFF"
                    stroke="#14532D"
                    strokeOpacity="0.22"
                    strokeWidth="10"
                  />
                  <path
                    d="M212 260 C148 250 108 286 124 326 C138 358 190 344 220 304 Z"
                    fill="#FACC15"
                    fillOpacity="0.82"
                  />
                </g>

                <g className="pb-wing-right">
                  <path
                    d="M292 198 C328 108 426 102 444 164 C460 214 394 248 306 244 Z"
                    fill="#FFFFFF"
                    stroke="#14532D"
                    strokeOpacity="0.22"
                    strokeWidth="10"
                  />
                  <path
                    d="M300 260 C364 250 404 286 388 326 C374 358 322 344 292 304 Z"
                    fill="#FACC15"
                    fillOpacity="0.82"
                  />
                </g>

                {/* Forest-Green Medallion Body Frame */}
                <rect
                  x="156"
                  y="108"
                  width="200"
                  height="312"
                  rx="100"
                  fill="url(#hero_bee_bg)"
                  stroke="#FFFFFF"
                  strokeWidth="14"
                />

                {/* Interlocking Rounded Chain-Link Honeybee Stripes */}
                <rect
                  x="198"
                  y="144"
                  width="116"
                  height="152"
                  rx="58"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="26"
                />
                <rect
                  x="198"
                  y="228"
                  width="116"
                  height="152"
                  rx="58"
                  fill="none"
                  stroke="url(#hero_bee_gold)"
                  strokeWidth="26"
                />
                <path
                  d="M198 252 V202 A58 58 0 0 1 314 202 V226"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="26"
                  strokeLinecap="round"
                />

                {/* Golden Bee Antennae */}
                <path
                  d="M232 104 L204 62"
                  stroke="#14532D"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M280 104 L308 62"
                  stroke="#14532D"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <circle cx="200" cy="56" r="14" fill="#FACC15" stroke="#14532D" strokeWidth="8" />
                <circle cx="312" cy="56" r="14" fill="#FACC15" stroke="#14532D" strokeWidth="8" />
              </svg>
            </span>
          </span>
        </h1>

        {/* Editorial Tagline */}
        <p className="text-sm sm:text-base font-semibold text-[#475569] tracking-tight mb-4">
          One Smart Brand Page for Links, WhatsApp Orders &amp; UPI Payments <span aria-hidden="true" className="mx-2 text-slate-300">·</span> 0% PageBee commission.
        </p>

        {/* Bold Subheading */}
        <h2
          className="text-2xl sm:text-4xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.03em] text-[#0F172A] leading-tight mb-4"
          style={{ textWrap: 'balance' }}
        >
          An All-in-One Page &amp; Store OS for{' '}
          <span className="text-[#14532D]">Creators, Shops &amp; Communities</span>
        </h2>

        {/* Concise 2-Line Description */}
        <p
          className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl mb-8"
          style={{ textWrap: 'balance' }}
        >
          {heroSubtitle ? (
            heroSubtitle
          ) : (
            <>
              Launch WhatsApp storefronts, Bio Links, Reel Code Finder, QR menus, wedding invites, property showcases, and free lead-capture pages on{' '}
              <span className="font-semibold text-[#0F172A]">pagebee.in/yourname</span> with 0% PageBee platform commission.
            </>
          )}
        </p>

        {/* Dual CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3.5 w-full sm:w-auto mb-8">
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="min-h-[50px] bg-[#14532D] hover:bg-[#166534] text-white rounded-full px-7 py-3.5 font-bold text-sm sm:text-base shadow-md shadow-[#14532D]/15 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Get started free</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('specialized-templates')}
            className="min-h-[50px] bg-white hover:bg-[#EDF7F0] border border-slate-300 text-slate-900 rounded-full px-7 py-3.5 font-bold text-sm sm:text-base shadow-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
            <span>Explore 6 templates</span>
          </button>
        </div>

        {/* Direct UPI Strip */}
        <UpiPaymentsStrip align="responsive" label="Direct UPI · 0% PageBee Commission" className="mb-6 w-full" />

        {/* Bottom Micro-Row */}
        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2.5 text-xs font-semibold text-[#475569]">
          <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
            <Check className="w-3.5 h-3.5 text-[#166534] shrink-0" />
            Free to start · No card needed
          </span>

          <span aria-hidden="true" className="hidden sm:inline text-slate-300">
            ·
          </span>

          <button
            type="button"
            onClick={() => setIsMotionPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-[#0F172A] transition-colors cursor-pointer"
          >
            {isMotionPaused ? (
              <>
                <Play className="w-3 h-3 text-[#14532D]" />
                <span>Resume motion</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3 text-[#14532D]" />
                <span>Pause motion</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label="Scroll to showcase"
            onClick={() => scrollToSection('vertical-showcase')}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:border-[#14532D]/40 text-[#14532D] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
          </div>

          {/* Right Column: Animated 9:16 Mobile Showcase Deck */}
          <div className="lg:col-span-6 relative flex items-center justify-center">
            <HeroVerticalDeck onSelectModule={onSelectModule} onOpenAuth={onOpenAuth} />
          </div>
        </div>
      </div>
    </section>
  );
};
