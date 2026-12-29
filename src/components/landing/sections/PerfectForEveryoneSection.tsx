import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';
import {
  PAGE_MODULE_CARDS,
  PAGE_MODULE_FILTER_TABS,
  PageModuleCardItem,
  PageModuleCartoonVisual,
  PageModuleCategoryFilter,
  PageModuleSubOption,
  PageModuleSubOptionModal,
} from '../../common/PageTypeCartoonCards';
import { persistPendingVertical } from '../../../utils/intentRouting';
import {
  consumePendingMarketPreset,
  savePendingMarketPreset,
} from '../../../utils/marketPresets';

interface PerfectForEveryoneSectionProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onSelectModule?: (mod: InteractiveModuleKey) => void;
}

const WHY_PAGEBEE_PILLARS = [
  { verb: 'Build', detail: 'Launch any page, bio hub, or vertical template in 60 seconds' },
  { verb: 'Sell', detail: 'WhatsApp carts, digital PDFs & instant catalog checkouts' },
  { verb: 'Book', detail: '1:1 appointments, event tickets, RSVPs & site visits' },
  { verb: 'Manage', detail: 'Unified CRM leads, orders & counter QR passes in one place' },
  { verb: 'Grow', detail: 'Loyalty stamp cards, VIP clubs & 0% PageBee commission' },
];

type SectionBeeExpression = 'wave' | 'point' | 'happy';

/**
 * Cool Sunglasses PageBee Mascot Guide
 * Gently enters beside the section heading, points toward the cards as you scroll, and never blocks content.
 */
const CoolSectionBeeMascot: React.FC<{
  bubble: string;
  expression: SectionBeeExpression;
  pointDirection?: 'down' | 'left';
  reducedMotion?: boolean;
}> = ({ bubble, expression, pointDirection = 'down', reducedMotion = false }) => {
  const isPointing = expression === 'point';
  const isWaving = expression === 'wave';

  return (
    <div className="relative inline-flex flex-col items-end select-none pointer-events-none">
      <div className="mb-1.5 mr-1 flex flex-col items-end">
        <motion.div
          key={bubble}
          initial={reducedMotion ? false : { opacity: 0, y: 5, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative bg-[#FEF3C7] border border-[#F59E0B]/55 text-[#0F172A] px-3 py-1.5 rounded-2xl shadow-sm text-[11px] sm:text-xs font-extrabold tracking-[-0.01em] max-w-[190px] sm:max-w-[215px] text-center leading-snug"
        >
          <span>{bubble}</span>
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 right-7 w-2.5 h-2.5 bg-[#FEF3C7] border-r border-b border-[#F59E0B]/55 rotate-45"
          />
        </motion.div>
      </div>

      <div className="relative flex items-center">
        <svg
          width="60"
          height="38"
          viewBox="0 0 76 48"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block -mr-2.5 mt-3 opacity-85"
        >
          <path
            d="M4 34C18 42 30 14 48 22C58 26 65 21 72 14"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="5 5"
          />
        </svg>

        <div className={reducedMotion ? undefined : 'pfe-bee-float'}>
          <svg
            width="84"
            height="82"
            viewBox="0 0 96 96"
            fill="none"
            role="img"
            aria-label="Cool sunglasses wearing PageBee mascot"
            className="drop-shadow-sm overflow-visible w-[68px] h-[66px] sm:w-[84px] sm:h-[82px]"
          >
            <g className={reducedMotion ? undefined : 'pfe-wing-l'}>
              <ellipse
                cx="33"
                cy="25"
                rx="14"
                ry="9"
                transform="rotate(-26 33 25)"
                fill="#E0F2FE"
                fillOpacity="0.92"
                stroke="#0F172A"
                strokeWidth="2.1"
              />
              <path d="M26 23C30 22 35 24 39 27" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />
            </g>
            <g className={reducedMotion ? undefined : 'pfe-wing-r'}>
              <ellipse
                cx="61"
                cy="24"
                rx="13.5"
                ry="8.5"
                transform="rotate(24 61 24)"
                fill="#E0F2FE"
                fillOpacity="0.92"
                stroke="#0F172A"
                strokeWidth="2.1"
              />
              <path d="M55 26C59 23 64 21 68 22" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />
            </g>

            <path d="M41 25C38 16 33 13 28 15" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="27" cy="15" r="3" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.9" />
            <path d="M54 25C57 16 62 13 67 15" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="68" cy="15" r="3" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.9" />

            <g className={!reducedMotion && isPointing ? 'pfe-point-arm' : undefined}>
              {isPointing ? (
                <>
                  <path
                    d={
                      pointDirection === 'left'
                        ? 'M27 54C18 53 11 55 9 58'
                        : 'M27 54C20 60 19 68 22 73'
                    }
                    stroke="#0F172A"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={pointDirection === 'left' ? 8.5 : 22.5}
                    cy={pointDirection === 'left' ? 58.5 : 74}
                    r="3.4"
                    fill="#FDE047"
                    stroke="#0F172A"
                    strokeWidth="1.9"
                  />
                </>
              ) : (
                <>
                  <path d="M27 54C20 56 18 62 22 64" stroke="#0F172A" strokeWidth="2.9" strokeLinecap="round" />
                  <circle cx="22" cy="64" r="2.9" fill="#FDE047" stroke="#0F172A" strokeWidth="1.8" />
                </>
              )}
            </g>

            <g className={!reducedMotion && isWaving ? 'pfe-wave-arm' : undefined}>
              <path
                d={isWaving ? 'M67 51C76 46 82 37 79 29' : 'M68 54C75 56 76 62 72 64'}
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle
                cx={isWaving ? 79 : 72}
                cy={isWaving ? 28 : 64}
                r="3.5"
                fill="#FDE047"
                stroke="#0F172A"
                strokeWidth="1.9"
              />
            </g>

            <path d="M44.5 75L48 82.5L51.5 75Z" fill="#0F172A" />
            <path d="M39 74V80" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M56 74V80" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />

            <ellipse cx="47.5" cy="53" rx="21.5" ry="23.5" fill="#FACC15" stroke="#0F172A" strokeWidth="2.7" />
            <ellipse cx="43.5" cy="49" rx="13.5" ry="15" fill="#FEF08A" fillOpacity="0.62" />

            <path d="M27.5 57.5C35.5 61 59.5 61 67.5 57.5" stroke="#0F172A" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M31 66.5C38.5 69.8 56.5 69.8 64 66.5" stroke="#0F172A" strokeWidth="4.3" strokeLinecap="round" />

            <g className={reducedMotion ? undefined : 'pfe-shades-tilt'}>
              <rect x="29" y="34.5" width="16.5" height="10" rx="3.4" fill="#0F172A" />
              <rect x="49.5" y="34.5" width="16.5" height="10" rx="3.4" fill="#0F172A" />
              <path d="M45.5 38H49.5" stroke="#0F172A" strokeWidth="2.6" />
              <path d="M26.5 37L29.5 38" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M68.5 37L65.5 38" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M32.5 37L36 42" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M53 37L56.5 42" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.8" strokeLinecap="round" />
            </g>

            <ellipse cx="32" cy="47" rx="3" ry="1.6" fill="#FB7185" fillOpacity="0.65" />
            <ellipse cx="63" cy="47" rx="3" ry="1.6" fill="#FB7185" fillOpacity="0.65" />
            {expression === 'happy' || expression === 'wave' ? (
              <path
                d="M41.5 47.5C44.5 52 50.5 52 53.5 47.5Z"
                fill="#0F172A"
                stroke="#0F172A"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            ) : (
              <path d="M42.5 48C45 51 50 51 52.5 48" stroke="#0F172A" strokeWidth="2.3" strokeLinecap="round" />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

/**
 * End-of-Section Cool Sunglasses Bee for the "Why PageBee?" Split Card
 */
const CoolClosingBeeIllustration: React.FC<{
  showClosingBubble: boolean;
  reducedMotion?: boolean;
}> = ({ showClosingBubble, reducedMotion = false }) => (
  <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center shrink-0">
    {showClosingBubble && (
      <div className="hidden sm:block absolute -top-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
        <div className="relative bg-[#FEF3C7] border border-[#F59E0B]/55 text-[#0F172A] px-3 py-1 rounded-full shadow-xs text-[11px] font-extrabold whitespace-nowrap">
          Found your perfect page? Let&apos;s go!
          <span
            aria-hidden="true"
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#FEF3C7] border-r border-b border-[#F59E0B]/55 rotate-45"
          />
        </div>
      </div>
    )}

    <div aria-hidden="true" className="absolute inset-2 rounded-full bg-[#FEF3C7] border border-[#FDE68A]" />
    <svg
      width="116"
      height="112"
      viewBox="0 0 116 112"
      fill="none"
      role="img"
      aria-label="Cool sunglasses wearing PageBee mascot"
      className={`relative z-10 ${reducedMotion ? '' : 'pfe-bee-float'}`}
    >
      <g className={reducedMotion ? undefined : 'pfe-wing-l'}>
        <ellipse
          cx="38"
          cy="30"
          rx="16"
          ry="10"
          transform="rotate(-24 38 30)"
          fill="#E0F2FE"
          stroke="#0F172A"
          strokeWidth="2.4"
        />
      </g>
      <g className={reducedMotion ? undefined : 'pfe-wing-r'}>
        <ellipse
          cx="78"
          cy="30"
          rx="16"
          ry="10"
          transform="rotate(24 78 30)"
          fill="#E0F2FE"
          stroke="#0F172A"
          strokeWidth="2.4"
        />
      </g>

      <path d="M50 28C47 18 41 14 35 16" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="34" cy="16" r="3.4" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
      <path d="M66 28C69 18 75 14 81 16" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="82" cy="16" r="3.4" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />

      <path d="M33 62C23 61 20 53 24 47" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="46" r="3.8" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
      <path d="M83 62C91 65 93 72 87 75" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="87" cy="75" r="3.4" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />

      <ellipse cx="58" cy="62" rx="26" ry="28" fill="#FACC15" stroke="#0F172A" strokeWidth="3" />
      <path d="M34 66C43 70 73 70 82 66" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M38 77C46 80 70 80 78 77" stroke="#0F172A" strokeWidth="5.2" strokeLinecap="round" />

      <rect x="35" y="42" width="21" height="12" rx="4" fill="#0F172A" />
      <rect x="60" y="42" width="21" height="12" rx="4" fill="#0F172A" />
      <path d="M56 46H60" stroke="#0F172A" strokeWidth="3" />
      <path d="M32 45L36 46" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M84 45L80 46" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M39 45L44 51" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
      <path d="M64 45L69 51" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />

      <path d="M51 58C55 61.5 62 61.5 66 57.5" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M48 89V96" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M68 89V96" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  </div>
);

export const PerfectForEveryoneSection: React.FC<PerfectForEveryoneSectionProps> = ({
  onOpenAuth,
  onSelectModule,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [categoryFilter, setCategoryFilter] = useState<PageModuleCategoryFilter>('all');
  const [subOptionModalCard, setSubOptionModalCard] = useState<PageModuleCardItem | null>(null);
  const filteredCards =
    categoryFilter === 'all'
      ? PAGE_MODULE_CARDS
      : PAGE_MODULE_CARDS.filter((card) => card.category === categoryFilter);
  const totalDesktopRows = Math.ceil(PAGE_MODULE_CARDS.length / 4);
  const [headerVisible, setHeaderVisible] = useState<boolean>(false);
  const [revealedRows, setRevealedRows] = useState<boolean[]>(() =>
    Array.from({ length: totalDesktopRows }, () => false)
  );
  const [closingVisible, setClosingVisible] = useState<boolean>(false);
  const [activeRowIndex, setActiveRowIndex] = useState<number>(0);
  const [beePhraseTick, setBeePhraseTick] = useState<number>(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const headerRef = useRef<HTMLDivElement | null>(null);
  const rowAnchorRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closingRef = useRef<HTMLDivElement | null>(null);

  // Step-by-step progressive reveal: Header -> 4-col rows -> Closing Card
  useEffect(() => {
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setHeaderVisible(true);
      setRevealedRows(Array.from({ length: totalDesktopRows }, () => true));
      setClosingVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target;

          if (target === headerRef.current) {
            setHeaderVisible(true);
            setActiveRowIndex(0);
          } else if (target === closingRef.current) {
            setClosingVisible(true);
            setActiveRowIndex(7);
          } else {
            const rowAttr = target.getAttribute('data-row-anchor');
            if (rowAttr !== null) {
              const rowNum = Number(rowAttr);
              setRevealedRows((prev) => {
                const next = [...prev];
                for (let r = 0; r <= rowNum; r++) {
                  next[r] = true;
                }
                return next;
              });
              setActiveRowIndex((prev) => Math.max(prev, rowNum + 1));
            }
          }

          observer.unobserve(target);
        }
      },
      {
        threshold: 0.14,
        rootMargin: '0px 0px -45px 0px',
      }
    );

    if (headerRef.current) observer.observe(headerRef.current);
    if (closingRef.current) observer.observe(closingRef.current);
    for (const anchor of rowAnchorRefs.current) {
      if (anchor) observer.observe(anchor);
    }

    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  // Subtle calm phrase rotation while visible
  useEffect(() => {
    if (prefersReducedMotion || !headerVisible) return;
    const id = window.setInterval(() => {
      setBeePhraseTick((t) => t + 1);
    }, 4500);
    return () => window.clearInterval(id);
  }, [headerVisible, prefersReducedMotion]);

  const launchSelection = (
    slug: string,
    intent: string,
    moduleKey: InteractiveModuleKey,
    verticalType?: PageModuleCardItem['verticalType'],
    marketPresetId?: PageModuleCardItem['marketPresetId']
  ) => {
    try {
      sessionStorage.setItem('pagebee_selected_intent_slug', slug);
    } catch {
      // Ignore storage failures in private browsing
    }
    persistPendingVertical(verticalType || null);
    if (marketPresetId) {
      savePendingMarketPreset(marketPresetId);
    } else {
      consumePendingMarketPreset();
    }
    onSelectModule?.(moduleKey);
    onOpenAuth('signup', intent);
  };

  const handleSelectRoleCard = (card: PageModuleCardItem) => {
    if (card.subOptions && card.subOptions.length > 0) {
      setSubOptionModalCard(card);
      return;
    }
    launchSelection(
      card.slug,
      card.intent,
      card.moduleKey,
      card.verticalType,
      card.marketPresetId
    );
  };

  const handleSelectSubOption = (opt: PageModuleSubOption) => {
    setSubOptionModalCard(null);
    launchSelection(
      opt.slugSuggestion,
      opt.intent,
      opt.moduleKey,
      opt.verticalType,
      opt.marketPresetId
    );
  };

  const headerBubble =
    activeRowIndex >= 7
      ? "Found your perfect page? Let's go!"
      : activeRowIndex >= 4
        ? "Let's build your page!"
        : activeRowIndex === 2
          ? 'Pick your business type!'
          : beePhraseTick % 2 === 1
            ? "There's a PageBee for everyone!"
            : 'Hey! Look what you can create!';

  const headerExpression: SectionBeeExpression =
    activeRowIndex >= 7 ? 'happy' : activeRowIndex >= 1 ? 'point' : 'wave';

  return (
    <section
      id="perfect-for-everyone"
      aria-label="Perfect for Everyone on PageBee"
      className="w-full py-16 sm:py-20 bg-[#FFFFFF] border-b border-[#E2ECE5] relative overflow-x-clip"
    >
      <style>{`
        @keyframes pfeBeeFloat {
          0%, 100% { transform: translateY(0px) rotate(-1.5deg); }
          50% { transform: translateY(-7px) rotate(1.5deg); }
        }
        @keyframes pfeWingL {
          0%, 100% { transform: rotate(-24deg) scaleY(1); }
          50% { transform: rotate(-10deg) scaleY(0.84); }
        }
        @keyframes pfeWingR {
          0%, 100% { transform: rotate(22deg) scaleY(1); }
          50% { transform: rotate(10deg) scaleY(0.84); }
        }
        @keyframes pfeWaveArm {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(16deg); }
          55% { transform: rotate(-8deg); }
          80% { transform: rotate(12deg); }
        }
        @keyframes pfePointArm {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(3px) rotate(-8deg); }
        }
        @keyframes pfeShadesTilt {
          0%, 86%, 100% { transform: translateY(0px) rotate(0deg); }
          92% { transform: translateY(-1.5px) rotate(-2deg); }
        }
        .pfe-bee-float {
          animation: pfeBeeFloat 3.6s ease-in-out infinite;
          will-change: transform;
        }
        .pfe-wing-l {
          transform-origin: 42px 32px;
          animation: pfeWingL 0.24s ease-in-out infinite;
        }
        .pfe-wing-r {
          transform-origin: 52px 32px;
          animation: pfeWingR 0.24s ease-in-out infinite;
        }
        .pfe-wave-arm {
          transform-origin: 67px 51px;
          animation: pfeWaveArm 1.4s ease-in-out infinite;
        }
        .pfe-point-arm {
          transform-origin: 27px 54px;
          animation: pfePointArm 1.3s ease-in-out infinite;
        }
        .pfe-shades-tilt {
          transform-origin: 47px 39px;
          animation: pfeShadesTilt 5.5s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .pfe-bee-float,
          .pfe-wing-l,
          .pfe-wing-r,
          .pfe-wave-arm,
          .pfe-point-arm,
          .pfe-shades-tilt {
            animation: none !important;
          }
        }
      `}</style>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-8 sm:space-y-10">
        {/* SECTION HEADER + SINGLE DOCKED COOL SUNGLASSES MASCOT */}
        <div
          ref={headerRef}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={
              headerVisible || prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 20 }
            }
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-2.5"
          >
            <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
              One Link · Every Role &amp; Business Type
            </p>
            <h2
              className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              Perfect for <span className="text-[#14532D]">Everyone</span>
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Whether you&apos;re a creator, seller, leader, or local business — pick the exact page you want to create on PageBee.in!
            </p>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={
              headerVisible || prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 16 }
            }
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="self-end md:self-auto shrink-0"
          >
            <CoolSectionBeeMascot
              bubble={headerBubble}
              expression={headerExpression}
              pointDirection="down"
              reducedMotion={Boolean(prefersReducedMotion)}
            />
          </motion.div>
        </div>

        {/* CLEAN MODULE & BUSINESS CATEGORY FILTER TABS */}
        <div className="flex flex-wrap items-center gap-2">
          {PAGE_MODULE_FILTER_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-['Outfit',sans-serif] font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white border-[#14532D] shadow-sm'
                    : 'bg-[#F6FAF7] text-[#14532D] border-[#DCE8DF] hover:border-[#14532D]/50 hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* BALANCED 4-COLUMN DESKTOP GRID / 2-COLUMN TABLET / 1-COLUMN MOBILE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredCards.map((card, idx) => {
            const rowIdx = Math.floor(idx / 4);
            const colIdx = idx % 4;
            const isRowAnchor = colIdx === 0 && categoryFilter === 'all';
            const isRevealed =
              categoryFilter !== 'all' ||
              Boolean(revealedRows[rowIdx]) ||
              Boolean(prefersReducedMotion);

            return (
              <motion.button
                key={card.id}
                ref={
                  isRowAnchor
                    ? (el) => {
                        rowAnchorRefs.current[rowIdx] = el;
                      }
                    : undefined
                }
                data-row-anchor={isRowAnchor ? rowIdx : undefined}
                type="button"
                onClick={() => handleSelectRoleCard(card)}
                aria-label={`Create ${card.title} page at ${card.previewPath}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                animate={
                  isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }
                }
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : colIdx * 0.065,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group h-full text-left bg-white rounded-2xl border border-[#DCE8DF] hover:border-[#14532D]/45 p-4 flex flex-col justify-between transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-1 hover:shadow-md shadow-xs cursor-pointer focus-visible:outline-none"
              >
                <div>
                  {/* Clean Single-Module 2D Cartoon Illustration */}
                  <div
                    className="w-full aspect-[7/8] rounded-xl border flex items-center justify-center mb-4 overflow-hidden"
                    style={{
                      backgroundColor: card.pastelBg,
                      borderColor: card.pastelBorder,
                    }}
                  >
                    <PageModuleCartoonVisual
                      card={card}
                      imgFailed={Boolean(failedImages[card.id])}
                      onImageError={() =>
                        setFailedImages((prev) =>
                          prev[card.id] ? prev : { ...prev, [card.id]: true }
                        )
                      }
                    />
                  </div>

                  {/* Exact Module / Category Title & Short Description */}
                  <h3 className="text-base sm:text-[17px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.02em] leading-snug">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#475569] leading-relaxed line-clamp-2">
                    {card.subtitle}
                  </p>
                </div>

                {/* URL Label + Subtle Circular Arrow Action */}
                <div className="mt-3.5 pt-3 border-t border-[#E2ECE5]/80 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#F6FAF7] group-hover:bg-[#14532D] border border-[#DCE8DF] group-hover:border-[#14532D] text-[#14532D] group-hover:text-white font-mono text-[11px] font-bold transition-colors truncate">
                    {card.previewPath}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-[#FEF3C7] group-hover:bg-[#F59E0B] text-[#0F172A] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* COMPACT "WHY PAGEBEE?" SPLIT CARD WITH COOL SUNGLASSES CLOSING MASCOT */}
        <div
          ref={closingRef}
          className="rounded-3xl bg-[#F6FAF7] border border-[#DCE8DF] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <CoolClosingBeeIllustration
              showClosingBubble={closingVisible || Boolean(prefersReducedMotion)}
              reducedMotion={Boolean(prefersReducedMotion)}
            />
            <div className="space-y-2 max-w-sm">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                Why PageBee?
              </p>
              <h3 className="text-xl sm:text-2xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.025em] leading-tight">
                Build · Sell · Book · Manage · Grow
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Start with one focused tool and turn on extra modules anytime — without paying per-order commissions.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#14532D] hover:bg-[#166534] text-white font-['Outfit',sans-serif] font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <span>Create Free Page</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
            {WHY_PAGEBEE_PILLARS.map((item) => (
              <div
                key={item.verb}
                className="p-3.5 rounded-2xl bg-white border border-[#DCE8DF] flex items-start gap-2.5"
              >
                <div className="w-6 h-6 rounded-full bg-[#F6FAF7] border border-[#DCE8DF] text-[#14532D] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                    {item.verb}
                  </div>
                  <p className="text-xs text-[#475569] leading-snug mt-0.5">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <PageModuleSubOptionModal
        card={subOptionModalCard}
        onClose={() => setSubOptionModalCard(null)}
        onSelectOption={(opt) => handleSelectSubOption(opt)}
      />
    </section>
  );
};
