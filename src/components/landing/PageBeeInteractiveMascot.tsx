import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

type BeeMood = 'happy' | 'curious' | 'excited' | 'gentle' | 'surprised';
type BeeSequenceState =
  | 'idle'
  | 'fly'
  | 'land'
  | 'walk'
  | 'wave'
  | 'lookAround'
  | 'speak'
  | 'takeOff'
  | 'hidden';
type EdgeSide = 'left' | 'right';

interface BeeSequenceStep {
  state: BeeSequenceState;
  mood: BeeMood;
  x: number | number[];
  y: number | number[];
  rotate?: number | number[];
  scaleX?: number | number[];
  scaleY?: number | number[];
  facing: 1 | -1;
  headLookOffset?: -1 | 0 | 1;
  bubble: string | null;
  edgeBias: EdgeSide;
  durationSec: number;
  dwellMs: number;
}

const HERO_WELCOME_LINES = [
  'Hey there! 👋',
  'Welcome to PageBee!',
] as const;

const MODULE_EXPLORE_LINES = [
  'So many ways to grow your business!',
  "Let's build something sweet!",
  'Your business deserves its own page!',
] as const;

const CTA_PROMPT_LINES = [
  'Ready to create your page?',
  'Ready to grow?',
  "Let's get started!",
] as const;

/**
 * Consistent 2.5D Layered SVG Honeybee Character
 * Features golden radial shading, soft charcoal stripes, translucent wings,
 * natural eye blinking, dynamic eyebrows & mouth moods, subtle head turns,
 * tiny waving hand, and animated walking boots.
 */
const PageBeeCharacterSvg: React.FC<{
  mood: BeeMood;
  state: BeeSequenceState;
  facing: 1 | -1;
  headLookOffset?: -1 | 0 | 1;
  compact?: boolean;
}> = ({ mood, state, facing, headLookOffset = 0, compact = false }) => {
  const isFastFlap = state === 'fly' || state === 'takeOff';
  const isTakeOff = state === 'takeOff';
  const isWaving = state === 'wave';
  const isWalking = state === 'walk';
  const isLookingAround = state === 'lookAround';
  const isGrounded =
    state === 'land' || state === 'walk' || state === 'lookAround' || state === 'idle';

  const eyeScaleY =
    mood === 'excited'
      ? 0.85
      : mood === 'surprised'
        ? 1.18
        : mood === 'gentle'
          ? 0.92
          : 1;

  // Subtle natural head-turn / tilt expression shift
  const headShiftX = headLookOffset * 2.2;
  const headTiltDeg =
    mood === 'curious'
      ? -4.5
      : mood === 'surprised'
        ? 3.5
        : headLookOffset * 3;

  return (
    <svg
      width={compact ? 58 : 82}
      height={compact ? 58 : 82}
      viewBox="0 0 96 96"
      fill="none"
      role="img"
      aria-label="PageBee friendly animated honeybee mascot"
      className="select-none overflow-visible drop-shadow-[0_6px_12px_rgba(20,83,45,0.14)]"
      style={{
        transform: `scaleX(${facing})`,
        transition: 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <defs>
        <radialGradient id="pbBodyGrad" cx="38%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>

        <radialGradient id="pbHeadSheen" cx="36%" cy="28%" r="60%">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="pbWingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="65%" stopColor="#E0F2FE" stopOpacity="0.84" />
          <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      {/* Soft Contact Shadow when Landed / Walking / Resting */}
      <ellipse
        cx="48"
        cy="86"
        rx={isGrounded ? 15.5 : 10.5}
        ry={isGrounded ? 3.4 : 2.1}
        fill="#0F172A"
        fillOpacity={isGrounded ? 0.16 : 0.08}
        className="transition-all duration-300"
      />

      {/* Body Kinematics Group */}
      <g
        className={
          isTakeOff
            ? 'pb-char-takeoff'
            : isWalking
              ? 'pb-char-walk-waddle'
              : state === 'fly'
                ? 'pb-char-fly-bob'
                : state === 'land'
                  ? 'pb-char-land-settle'
                  : 'pb-char-idle-breathe'
        }
      >
        {/* Back Translucent Wing */}
        <g
          className={
            isTakeOff
              ? 'pb-wing-back-turbo'
              : isFastFlap
                ? 'pb-wing-back-fast'
                : 'pb-wing-back-idle'
          }
        >
          <ellipse
            cx="33"
            cy="26"
            rx="15"
            ry="9.5"
            transform="rotate(-28 33 26)"
            fill="url(#pbWingGrad)"
            stroke="#1E293B"
            strokeWidth="2"
          />
          <path
            d="M25 24C30 22.5 36 24.5 40 28"
            stroke="#93C5FD"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>

        {/* Front Translucent Wing */}
        <g
          className={
            isTakeOff
              ? 'pb-wing-front-turbo'
              : isFastFlap
                ? 'pb-wing-front-fast'
                : 'pb-wing-front-idle'
          }
        >
          <ellipse
            cx="60"
            cy="25"
            rx="14"
            ry="9"
            transform="rotate(24 60 25)"
            fill="url(#pbWingGrad)"
            stroke="#1E293B"
            strokeWidth="2"
          />
          <path
            d="M53 27C57 23.5 63 22 68 23.5"
            stroke="#93C5FD"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>

        {/* Antennae with Gentle Head-Turn Sync */}
        <g
          className={isLookingAround ? 'pb-head-look-around' : undefined}
          style={{
            transform: `translateX(${headShiftX * 0.55}px) rotate(${headTiltDeg * 0.6}deg)`,
            transformOrigin: '48px 34px',
            transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <path
            d="M41 26C38 17 33 13.5 28 15"
            stroke="#0F172A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx="27"
            cy="15"
            r="3.2"
            fill="#F59E0B"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <path
            d="M54 26C57 17 62 13.5 67 15"
            stroke="#0F172A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx="68"
            cy="15"
            r="3.2"
            fill="#F59E0B"
            stroke="#0F172A"
            strokeWidth="2"
          />
        </g>

        {/* Back / Left Arm */}
        <g className={isWalking ? 'pb-arm-swing-l' : undefined}>
          <path
            d="M28 53C21 55 19 61 23 63"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle
            cx="23"
            cy="63"
            r="3"
            fill="#FDE047"
            stroke="#0F172A"
            strokeWidth="1.8"
          />
        </g>

        {/* Front / Right Arm (Waves warmly when waving, swings naturally when walking) */}
        <g className={isWaving ? 'pb-arm-wave' : isWalking ? 'pb-arm-swing-r' : undefined}>
          {isWaving ? (
            <>
              <path
                d="M66 50C75 46 81 37 78 29"
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle
                cx="78"
                cy="28"
                r="3.8"
                fill="#FDE047"
                stroke="#0F172A"
                strokeWidth="2"
              />
            </>
          ) : (
            <>
              <path
                d="M67 53C74 55 76 61 72 63"
                stroke="#0F172A"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle
                cx="72"
                cy="63"
                r="3"
                fill="#FDE047"
                stroke="#0F172A"
                strokeWidth="1.8"
              />
            </>
          )}
        </g>

        {/* Tiny Feet & Boots */}
        <g className={isWalking ? 'pb-leg-l' : undefined}>
          <path
            d="M39 74V80"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <ellipse cx="40.5" cy="81" rx="4" ry="2.2" fill="#0F172A" />
        </g>
        <g className={isWalking ? 'pb-leg-r' : undefined}>
          <path
            d="M56 74V80"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <ellipse cx="57.5" cy="81" rx="4" ry="2.2" fill="#0F172A" />
        </g>

        {/* Cute Soft Stinger Tip */}
        <path d="M44.5 75L48 82.5L51.5 75Z" fill="#1E293B" />

        {/* 2.5D Golden Bee Body */}
        <ellipse
          cx="48"
          cy="53"
          rx="22"
          ry="23.5"
          fill="url(#pbBodyGrad)"
          stroke="#0F172A"
          strokeWidth="2.6"
        />
        <ellipse cx="44" cy="45" rx="15" ry="14" fill="url(#pbHeadSheen)" />

        {/* Soft Black Stripes */}
        <path
          d="M27.5 57.5C35.5 61 60.5 61 68.5 57.5"
          stroke="#1E293B"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <path
          d="M31.5 66.5C39 69.8 57 69.8 64.5 66.5"
          stroke="#1E293B"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Expressive Head & Face Group (Subtle head turns, curiosity tilts, natural blinking) */}
        <g
          className={isLookingAround ? 'pb-head-look-around' : undefined}
          style={{
            transform: `translateX(${headShiftX}px) rotate(${headTiltDeg}deg)`,
            transformOrigin: '48px 43px',
            transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Dynamic Eyebrows */}
          {mood === 'curious' && (
            <>
              <path
                d="M34 34.8C36.5 33.2 40 33.2 42.5 34.5"
                stroke="#0F172A"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M52 31.6C54.6 29.4 58.6 30 60.8 32.2"
                stroke="#0F172A"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </>
          )}
          {mood === 'surprised' && (
            <>
              <path
                d="M33.8 31.8C36.8 29.2 40.5 29.2 43 31.5"
                stroke="#0F172A"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M52 31.5C54.5 29.2 58.2 29.2 61.2 31.8"
                stroke="#0F172A"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}
          {(mood === 'happy' || mood === 'excited' || mood === 'gentle') && (
            <>
              <path
                d="M35 34.4C37.5 33 40 33 42.5 34.4"
                stroke="#0F172A"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M52.5 34.4C55 33 57.5 33 60 34.4"
                stroke="#0F172A"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Expressive Blinking Eyes */}
          <g className="pb-eye-blink" style={{ transformOrigin: '48px 40.5px' }}>
            {mood === 'excited' ? (
              <>
                <path
                  d="M35.5 41.5C37 37.3 41.5 37.3 43 41.5"
                  stroke="#0F172A"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M52.5 41.5C54 37.3 58.5 37.3 60 41.5"
                  stroke="#0F172A"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <g
                style={{
                  transform: `scaleY(${eyeScaleY})`,
                  transformOrigin: '48px 40.5px',
                }}
              >
                <circle cx="39.5" cy="40.5" r="4.1" fill="#0F172A" />
                <circle cx="38.1" cy="39" r="1.5" fill="#FFFFFF" />
                <circle cx="40.8" cy="42" r="0.7" fill="#FFFFFF" />

                <circle cx="56" cy="40.5" r="4.1" fill="#0F172A" />
                <circle cx="54.6" cy="39" r="1.5" fill="#FFFFFF" />
                <circle cx="57.3" cy="42" r="0.7" fill="#FFFFFF" />
              </g>
            )}
          </g>

          {/* Warm Rosy Cheeks */}
          <ellipse
            cx="33"
            cy="45.5"
            rx="3.3"
            ry="1.8"
            fill="#FB7185"
            fillOpacity={mood === 'gentle' ? 0.48 : 0.65}
          />
          <ellipse
            cx="62.5"
            cy="45.5"
            rx="3.3"
            ry="1.8"
            fill="#FB7185"
            fillOpacity={mood === 'gentle' ? 0.48 : 0.65}
          />

          {/* Personality-Driven Mouth */}
          {mood === 'surprised' ? (
            <ellipse cx="47.8" cy="48" rx="2.7" ry="3.2" fill="#0F172A" />
          ) : mood === 'curious' ? (
            <path
              d="M44.5 47.6C46.5 48.9 49.5 48.2 51.2 46.8"
              stroke="#0F172A"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          ) : mood === 'excited' ? (
            <path
              d="M42.5 46C44.8 51 50.8 51 53 46Z"
              fill="#0F172A"
              stroke="#0F172A"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          ) : mood === 'gentle' ? (
            <path
              d="M44 46.8C46 48.6 49.6 48.6 51.5 46.8"
              stroke="#0F172A"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M42.8 46.2C45.2 50 50.3 50 52.7 46.2"
              stroke="#0F172A"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
    </svg>
  );
};

/**
 * PageBee Interactive Bee Mascot — Phase 2: Premium Character Personality
 * Smooth multi-state living mascot (Idle, Fly, Land, Walk, Wave, Look Around, Speak, Take Off)
 * strictly placed in safe non-blocking outer lanes without touching the rest of the landing page.
 */
export const PageBeeInteractiveMascot: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [activeContext, setActiveContext] = useState<'hero' | 'modules' | 'cta'>('hero');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isClickReacting, setIsClickReacting] = useState<boolean>(false);
  const [staticGreetingIndex, setStaticGreetingIndex] = useState<number>(0);
  const clickTimerRef = useRef<number | null>(null);

  // Lightweight passive scroll landmark detector (Hero -> Modules -> CTA)
  useEffect(() => {
    if (prefersReducedMotion) return;
    let timer: number | null = null;

    const evaluateSection = () => {
      const vh = window.innerHeight || 800;
      const pricingEl = document.getElementById('pricing');
      const modulesEl =
        document.getElementById('interactive-modules') ||
        document.getElementById('vertical-showcase');

      if (pricingEl) {
        const rect = pricingEl.getBoundingClientRect();
        if (rect.top < vh * 0.72 && rect.bottom > vh * 0.15) {
          setActiveContext('cta');
          return;
        }
      }
      if (modulesEl) {
        const rect = modulesEl.getBoundingClientRect();
        if (rect.top < vh * 0.78 && rect.bottom > vh * 0.12) {
          setActiveContext('modules');
          return;
        }
      }
      setActiveContext('hero');
    };

    const onScroll = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        evaluateSection();
      }, 300);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [prefersReducedMotion]);

  // Compact docked bottom-left sequence (subtle idle/wave/lookAround expressions without wandering over cards)
  const dockedSequence = useMemo<
    Array<{
      state: BeeSequenceState;
      mood: BeeMood;
      headLookOffset: -1 | 0 | 1;
      showBubble: boolean;
      dwellMs: number;
    }>
  >(
    () => [
      { state: 'wave', mood: 'happy', headLookOffset: 1, showBubble: true, dwellMs: 3600 },
      { state: 'idle', mood: 'gentle', headLookOffset: 0, showBubble: false, dwellMs: 3200 },
      { state: 'lookAround', mood: 'curious', headLookOffset: 1, showBubble: false, dwellMs: 2200 },
      { state: 'speak', mood: 'excited', headLookOffset: 1, showBubble: true, dwellMs: 3400 },
      { state: 'idle', mood: 'happy', headLookOffset: 0, showBubble: false, dwellMs: 4200 },
    ],
    []
  );

  const currentStep = dockedSequence[stepIndex % dockedSequence.length];

  useEffect(() => {
    if (prefersReducedMotion || isClickReacting) return;
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % dockedSequence.length);
    }, currentStep.dwellMs);
    return () => window.clearTimeout(timer);
  }, [currentStep.dwellMs, dockedSequence.length, isClickReacting, prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  const handleMascotClick = () => {
    if (prefersReducedMotion) {
      setStaticGreetingIndex((i) => (i + 1) % 3);
      return;
    }

    setIsClickReacting(true);
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
    }
    clickTimerRef.current = window.setTimeout(() => {
      setIsClickReacting(false);
    }, 2600);
  };

  const contextBubble =
    activeContext === 'cta'
      ? CTA_PROMPT_LINES[stepIndex % CTA_PROMPT_LINES.length]
      : activeContext === 'modules'
        ? MODULE_EXPLORE_LINES[stepIndex % MODULE_EXPLORE_LINES.length]
        : HERO_WELCOME_LINES[stepIndex % HERO_WELCOME_LINES.length];

  // Accessible static fallback for prefers-reduced-motion (compact bottom-left, hidden on mobile)
  if (prefersReducedMotion) {
    const staticMessages = [
      'Hey! Nice to meet you!',
      'Hey there! 👋',
      'Ready to create your page?',
    ];
    return (
      <div className="fixed bottom-5 left-5 z-40 hidden md:flex flex-col items-start pointer-events-none select-none">
        <div className="mb-1.5 bg-[#FEF3C7] border border-[#F59E0B]/55 text-[#0F172A] px-3 py-1.5 rounded-2xl shadow-sm text-xs font-bold whitespace-nowrap">
          {staticMessages[staticGreetingIndex]}
        </div>
        <button
          type="button"
          onClick={handleMascotClick}
          aria-label="PageBee mascot"
          className="pointer-events-auto cursor-pointer rounded-full focus-visible:outline-none"
        >
          <PageBeeCharacterSvg
            mood="happy"
            state="wave"
            facing={1}
            compact
          />
        </button>
      </div>
    );
  }

  const activeState: BeeSequenceState = isClickReacting ? 'wave' : currentStep.state;
  const activeMood: BeeMood = isClickReacting ? 'happy' : currentStep.mood;
  const displayedBubble = isClickReacting
    ? 'Hey! Nice to meet you!'
    : currentStep.showBubble
      ? contextBubble
      : null;

  return (
    <div
      aria-live="off"
      className="fixed bottom-5 left-5 z-40 hidden md:flex flex-col items-start pointer-events-none select-none"
    >
      <style>{`
        @keyframes pbWingIdleL {
          0%, 100% { transform: rotate(-4deg); }
          50% { transform: rotate(4deg); }
        }
        @keyframes pbWingIdleR {
          0%, 100% { transform: rotate(4deg); }
          50% { transform: rotate(-4deg); }
        }
        @keyframes pbIdleBreathe {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-2.5px) scaleY(1.018); }
        }
        @keyframes pbHeadLookAround {
          0%, 100% { transform: translateX(0px) rotate(0deg); }
          25% { transform: translateX(2.4px) rotate(4deg); }
          55% { transform: translateX(-2.2px) rotate(-4deg); }
          80% { transform: translateX(1.2px) rotate(2deg); }
        }
        @keyframes pbWaveArm {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(19deg); }
          50% { transform: rotate(-9deg); }
          75% { transform: rotate(17deg); }
        }
        @keyframes pbEyeBlink {
          0%, 42%, 46%, 88%, 92%, 100% { transform: scaleY(1); }
          44%, 90% { transform: scaleY(0.1); }
        }

        .pb-wing-back-idle {
          transform-origin: 42px 32px;
          animation: pbWingIdleL 1.6s ease-in-out infinite;
        }
        .pb-wing-front-idle {
          transform-origin: 52px 32px;
          animation: pbWingIdleR 1.6s ease-in-out infinite;
        }
        .pb-char-idle-breathe {
          animation: pbIdleBreathe 2.8s ease-in-out infinite;
        }
        .pb-head-look-around {
          animation: pbHeadLookAround 2.2s ease-in-out infinite;
        }
        .pb-arm-wave {
          transform-origin: 66px 50px;
          animation: pbWaveArm 0.8s ease-in-out infinite;
        }
        .pb-eye-blink {
          animation: pbEyeBlink 4.8s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .pb-wing-back-idle,
          .pb-wing-front-idle,
          .pb-char-idle-breathe,
          .pb-head-look-around,
          .pb-arm-wave,
          .pb-eye-blink {
            animation: none !important;
          }
        }
      `}</style>

      {/* Compact Speech Bubble above bottom-left Mascot */}
      <motion.div
        initial={false}
        animate={{
          opacity: displayedBubble ? 1 : 0,
          y: displayedBubble ? 0 : 6,
          scale: displayedBubble ? 1 : 0.94,
        }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mb-1.5 w-max max-w-[205px] pointer-events-none"
      >
        {displayedBubble && (
          <div className="relative bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#F59E0B]/55 text-[#0F172A] px-3 py-1.5 rounded-2xl shadow-[0_6px_20px_rgba(20,83,45,0.14)] text-[11px] font-['Plus_Jakarta_Sans',sans-serif] font-bold leading-snug">
            <span>{displayedBubble}</span>
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-5 w-2.5 h-2.5 bg-[#FFFFFF] border-r border-b border-[#F59E0B]/55 rotate-45"
            />
          </div>
        )}
      </motion.div>

      {/* Compact Interactive Mascot Character */}
      <button
        type="button"
        onClick={handleMascotClick}
        aria-label="PageBee animated mascot — click to say hello"
        className="pointer-events-auto cursor-pointer rounded-full p-0.5 transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none"
      >
        <PageBeeCharacterSvg
          mood={activeMood}
          state={activeState}
          facing={1}
          headLookOffset={currentStep.headLookOffset}
          compact
        />
      </button>
    </div>
  );
};
