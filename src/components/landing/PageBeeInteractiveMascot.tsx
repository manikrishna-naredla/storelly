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
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: 1440,
    h: 900,
  });
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [activeContext, setActiveContext] = useState<'hero' | 'modules' | 'cta'>('hero');
  const [isClickReacting, setIsClickReacting] = useState<boolean>(false);
  const [staticGreetingIndex, setStaticGreetingIndex] = useState<number>(0);
  const clickTimerRef = useRef<number | null>(null);

  const isMobile = viewport.w < 768;

  // Track responsive viewport safely
  useEffect(() => {
    const syncViewport = () => {
      setViewport({
        w: window.innerWidth || 1440,
        h: window.innerHeight || 900,
      });
    };
    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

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

  // Choreographed continuous sequence with smooth believable transitions (never teleports)
  const currentStep = useMemo<BeeSequenceStep>(() => {
    const w = viewport.w;
    const h = viewport.h;
    const spriteSize = isMobile ? 64 : 86;

    const heroMsg = HERO_WELCOME_LINES[cycleCount % HERO_WELCOME_LINES.length];
    const moduleMsg = MODULE_EXPLORE_LINES[cycleCount % MODULE_EXPLORE_LINES.length];
    const ctaMsg = CTA_PROMPT_LINES[cycleCount % CTA_PROMPT_LINES.length];

    if (isMobile) {
      const safeRightX = Math.max(16, w - spriteSize - 14);
      const safeLeftX = 14;
      const safeBottomY = Math.max(120, h - spriteSize - 18);
      const enterFromLeft = cycleCount % 2 === 1;
      const startCornerX = enterFromLeft ? safeLeftX : safeRightX;
      const otherCornerX = enterFromLeft ? safeRightX : safeLeftX;
      const startBias: EdgeSide = enterFromLeft ? 'left' : 'right';
      const otherBias: EdgeSide = enterFromLeft ? 'right' : 'left';

      const mobileSequence: BeeSequenceStep[] = [
        // 1. Fly entrance from edge
        {
          state: 'fly',
          mood: 'happy',
          x: enterFromLeft ? -74 : w + 18,
          y: safeBottomY - 26,
          rotate: enterFromLeft ? 6 : -6,
          facing: enterFromLeft ? 1 : -1,
          bubble: null,
          edgeBias: startBias,
          durationSec: 0.25,
          dwellMs: 220,
        },
        // 2. Land softly near safe corner
        {
          state: 'land',
          mood: 'happy',
          x: startCornerX,
          y: safeBottomY,
          scaleX: [1, 1.08, 0.96, 1],
          scaleY: [1, 0.9, 1.04, 1],
          facing: enterFromLeft ? 1 : -1,
          bubble: null,
          edgeBias: startBias,
          durationSec: 1.05,
          dwellMs: 1100,
        },
        // 3. Wave & Speak friendly greeting
        {
          state: 'wave',
          mood: 'happy',
          x: startCornerX,
          y: safeBottomY,
          facing: enterFromLeft ? 1 : -1,
          bubble: heroMsg,
          edgeBias: startBias,
          durationSec: 0.35,
          dwellMs: 2900,
        },
        // 4. Fly gracefully across safe bottom lane
        {
          state: 'fly',
          mood: 'excited',
          x: otherCornerX,
          y: safeBottomY - 10,
          rotate: enterFromLeft ? 7 : -7,
          facing: enterFromLeft ? 1 : -1,
          bubble: null,
          edgeBias: otherBias,
          durationSec: 1.35,
          dwellMs: 1300,
        },
        // 5. Look Around + excited module intro
        {
          state: 'lookAround',
          mood: 'excited',
          x: otherCornerX,
          y: safeBottomY,
          facing: enterFromLeft ? -1 : 1,
          headLookOffset: 1,
          bubble: moduleMsg,
          edgeBias: otherBias,
          durationSec: 0.4,
          dwellMs: 3000,
        },
        // 6. Walk tiny steps + funny surprised / gentle moment
        {
          state: 'walk',
          mood: cycleCount % 2 === 0 ? 'surprised' : 'gentle',
          x: [
            otherCornerX,
            enterFromLeft ? otherCornerX - 18 : otherCornerX + 18,
          ],
          y: safeBottomY,
          facing: enterFromLeft ? -1 : 1,
          bubble: null,
          edgeBias: otherBias,
          durationSec: 1.2,
          dwellMs: 1350,
        },
        // 7. Gentle Idle rest with blinking eyes
        {
          state: 'idle',
          mood: 'gentle',
          x: enterFromLeft ? otherCornerX - 18 : otherCornerX + 18,
          y: safeBottomY,
          facing: enterFromLeft ? -1 : 1,
          bubble: ctaMsg,
          edgeBias: otherBias,
          durationSec: 0.35,
          dwellMs: 2700,
        },
        // 8. Take Off (wings accelerate, tiny crouch-lift)
        {
          state: 'takeOff',
          mood: 'excited',
          x: enterFromLeft ? w + 28 : -78,
          y: [safeBottomY, safeBottomY + 4, safeBottomY - 38],
          rotate: enterFromLeft ? 10 : -10,
          facing: enterFromLeft ? 1 : -1,
          bubble: null,
          edgeBias: otherBias,
          durationSec: 1.15,
          dwellMs: 1200,
        },
        // 9. Brief Hidden Pause before fresh return from opposite side
        {
          state: 'hidden',
          mood: 'gentle',
          x: enterFromLeft ? w + 28 : -78,
          y: safeBottomY - 24,
          facing: enterFromLeft ? -1 : 1,
          bubble: null,
          edgeBias: otherBias,
          durationSec: 0.2,
          dwellMs: 3400,
        },
      ];

      return mobileSequence[stepIndex % mobileSequence.length];
    }

    // Desktop safe outer lanes (never overlaps Hero text/buttons, module cards, or header)
    const safeRightX = Math.max(w - spriteSize - 26, w * 0.895);
    const safeLeftX = 24;
    const heroSafeY = Math.max(112, Math.round(h * 0.21));
    const midSafeY = Math.round(h * 0.54);
    const lowerSafeY = Math.min(h - spriteSize - 28, Math.round(h * 0.78));
    const enterFromLeft = cycleCount % 2 === 1;
    const primaryX = enterFromLeft ? safeLeftX + 6 : safeRightX - 6;
    const primaryBias: EdgeSide = enterFromLeft ? 'left' : 'right';
    const exploreX = activeContext === 'modules' ? safeLeftX + 6 : safeRightX;
    const exploreBias: EdgeSide = activeContext === 'modules' ? 'left' : 'right';

    const desktopSequence: BeeSequenceStep[] = [
      // 1. Fly entrance smoothly from edge near Hero
      {
        state: 'fly',
        mood: 'happy',
        x: enterFromLeft ? -94 : w + 30,
        y: heroSafeY - 12,
        rotate: enterFromLeft ? 6 : -6,
        facing: enterFromLeft ? 1 : -1,
        bubble: null,
        edgeBias: primaryBias,
        durationSec: 0.25,
        dwellMs: 220,
      },
      // 2. Land gently near Hero empty margin with tiny bounce
      {
        state: 'land',
        mood: 'happy',
        x: primaryX,
        y: heroSafeY + 8,
        scaleX: [1, 1.09, 0.96, 1],
        scaleY: [1, 0.9, 1.04, 1],
        facing: enterFromLeft ? 1 : -1,
        bubble: null,
        edgeBias: primaryBias,
        durationSec: 1.25,
        dwellMs: 1300,
      },
      // 3. Wave & Speak warm welcome
      {
        state: 'wave',
        mood: 'happy',
        x: primaryX,
        y: heroSafeY + 8,
        facing: enterFromLeft ? 1 : -1,
        bubble: heroMsg,
        edgeBias: primaryBias,
        durationSec: 0.3,
        dwellMs: 3000,
      },
      // 4. Fly toward features / modules side lane
      {
        state: 'fly',
        mood: 'curious',
        x: exploreX,
        y: midSafeY,
        rotate: exploreBias === 'left' ? -6 : 6,
        facing: exploreBias === 'left' ? 1 : -1,
        bubble: null,
        edgeBias: exploreBias,
        durationSec: 1.55,
        dwellMs: 1500,
      },
      // 5. Look Around at features with curious expression
      {
        state: 'lookAround',
        mood: 'curious',
        x: exploreX,
        y: midSafeY,
        facing: exploreBias === 'left' ? 1 : -1,
        headLookOffset: 1,
        bubble: null,
        edgeBias: exploreBias,
        durationSec: 0.35,
        dwellMs: 1700,
      },
      // 6. Speak excitedly when introducing modules
      {
        state: 'speak',
        mood: 'excited',
        x: exploreX,
        y: midSafeY,
        facing: exploreBias === 'left' ? 1 : -1,
        headLookOffset: 1,
        bubble: moduleMsg,
        edgeBias: exploreBias,
        durationSec: 0.35,
        dwellMs: 3200,
      },
      // 7. Gentle gliding arc down to lower safe ledge + Land
      {
        state: 'land',
        mood: 'gentle',
        x: [exploreX, Math.round(w * 0.5), safeLeftX + 18],
        y: [midSafeY, Math.max(h - 150, lowerSafeY - 26), lowerSafeY],
        rotate: [0, -8, 6, 0],
        scaleX: [1, 1, 1.08, 1],
        scaleY: [1, 1, 0.92, 1],
        facing: -1,
        bubble: null,
        edgeBias: 'left',
        durationSec: 1.8,
        dwellMs: 1850,
      },
      // 8. Walk a few tiny natural steps along safe edge
      {
        state: 'walk',
        mood: 'gentle',
        x: [safeLeftX + 18, safeLeftX + 48],
        y: lowerSafeY,
        facing: 1,
        bubble: null,
        edgeBias: 'left',
        durationSec: 1.4,
        dwellMs: 1500,
      },
      // 9. Funny occasional Surprised expression + quick look around
      {
        state: 'lookAround',
        mood: cycleCount % 2 === 0 ? 'surprised' : 'curious',
        x: safeLeftX + 48,
        y: lowerSafeY,
        facing: 1,
        headLookOffset: -1,
        bubble: null,
        edgeBias: 'left',
        durationSec: 0.3,
        dwellMs: 1550,
      },
      // 10. Fly to safe CTA margin & Idle gentle smile
      {
        state: 'fly',
        mood: 'happy',
        x: safeRightX - 6,
        y: activeContext === 'cta' ? Math.round(h * 0.67) : lowerSafeY - 10,
        rotate: 6,
        facing: 1,
        bubble: null,
        edgeBias: 'right',
        durationSec: 1.65,
        dwellMs: 1600,
      },
      // 11. Wave gently near CTA area without covering buttons
      {
        state: 'wave',
        mood: 'happy',
        x: safeRightX - 6,
        y: activeContext === 'cta' ? Math.round(h * 0.67) : lowerSafeY - 10,
        facing: -1,
        bubble: ctaMsg,
        edgeBias: 'right',
        durationSec: 0.35,
        dwellMs: 3100,
      },
      // 12. Calm Idle rest with gentle smile & blinking before takeoff
      {
        state: 'idle',
        mood: 'gentle',
        x: safeRightX - 6,
        y: activeContext === 'cta' ? Math.round(h * 0.67) : lowerSafeY - 10,
        facing: -1,
        bubble: null,
        edgeBias: 'right',
        durationSec: 0.3,
        dwellMs: 1800,
      },
      // 13. Take Off (accelerated wings + crouch-lift off edge)
      {
        state: 'takeOff',
        mood: 'excited',
        x: enterFromLeft ? w + 36 : -100,
        y: [
          activeContext === 'cta' ? Math.round(h * 0.67) : lowerSafeY - 10,
          (activeContext === 'cta' ? Math.round(h * 0.67) : lowerSafeY - 10) + 5,
          Math.round(h * 0.36),
        ],
        rotate: enterFromLeft ? 10 : -10,
        facing: enterFromLeft ? 1 : -1,
        bubble: null,
        edgeBias: enterFromLeft ? 'right' : 'left',
        durationSec: 1.3,
        dwellMs: 1350,
      },
      // 14. Quiet Hidden pause off-edge before next varied return
      {
        state: 'hidden',
        mood: 'gentle',
        x: enterFromLeft ? w + 36 : -100,
        y: heroSafeY,
        facing: enterFromLeft ? -1 : 1,
        bubble: null,
        edgeBias: enterFromLeft ? 'right' : 'left',
        durationSec: 0.2,
        dwellMs: 3600,
      },
    ];

    return desktopSequence[stepIndex % desktopSequence.length];
  }, [activeContext, cycleCount, isMobile, stepIndex, viewport.h, viewport.w]);

  // Sequence timer — pauses gently while reacting to a user click so the greeting completes naturally
  useEffect(() => {
    if (prefersReducedMotion || isClickReacting) return;

    const totalSteps = isMobile ? 9 : 14;
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = (prev + 1) % totalSteps;
        if (next === 0) {
          setCycleCount((c) => c + 1);
        }
        return next;
      });
    }, currentStep.dwellMs);

    return () => window.clearTimeout(timer);
  }, [currentStep.dwellMs, isClickReacting, isMobile, prefersReducedMotion]);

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

  // Accessible static fallback for prefers-reduced-motion
  if (prefersReducedMotion) {
    const staticMessages = [
      'Hey! Nice to meet you!',
      'Hey there! 👋',
      'Ready to create your page?',
    ];
    return (
      <div className="fixed bottom-4 right-4 z-40 pointer-events-none select-none flex flex-col items-end">
        <div className="mb-1.5 bg-[#FEF3C7] border border-[#F59E0B]/45 text-[#0F172A] px-3 py-1.5 rounded-2xl shadow-sm text-xs font-bold whitespace-nowrap">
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
            facing={-1}
            compact={isMobile}
          />
        </button>
      </div>
    );
  }

  const activeState: BeeSequenceState = isClickReacting ? 'wave' : currentStep.state;
  const activeMood: BeeMood = isClickReacting ? 'happy' : currentStep.mood;
  const displayedBubble =
    activeState === 'hidden'
      ? null
      : isClickReacting
        ? 'Hey! Nice to meet you!'
        : currentStep.bubble;

  const isOffscreen = currentStep.state === 'hidden' && !isClickReacting;
  const showTrail = activeState === 'fly' || activeState === 'takeOff';

  return (
    <div
      aria-live="off"
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
    >
      <style>{`
        @keyframes pbWingL {
          0%, 100% { transform: rotate(-16deg) scaleY(1); }
          50% { transform: rotate(12deg) scaleY(0.8); }
        }
        @keyframes pbWingR {
          0%, 100% { transform: rotate(14deg) scaleY(1); }
          50% { transform: rotate(-14deg) scaleY(0.8); }
        }
        @keyframes pbWingTurboL {
          0%, 100% { transform: rotate(-22deg) scaleY(1); }
          50% { transform: rotate(18deg) scaleY(0.72); }
        }
        @keyframes pbWingTurboR {
          0%, 100% { transform: rotate(20deg) scaleY(1); }
          50% { transform: rotate(-20deg) scaleY(0.72); }
        }
        @keyframes pbWingIdleL {
          0%, 100% { transform: rotate(-4deg); }
          50% { transform: rotate(4deg); }
        }
        @keyframes pbWingIdleR {
          0%, 100% { transform: rotate(4deg); }
          50% { transform: rotate(-4deg); }
        }
        @keyframes pbFlyBob {
          0%, 100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-6px) rotate(2.5deg); }
        }
        @keyframes pbLandSettle {
          0% { transform: translateY(-4px) scale(1); }
          45% { transform: translateY(2px) scaleX(1.06) scaleY(0.93); }
          75% { transform: translateY(-2px) scaleX(0.98) scaleY(1.03); }
          100% { transform: translateY(0px) scale(1); }
        }
        @keyframes pbTakeOffLift {
          0% { transform: translateY(2px) scaleY(0.94); }
          45% { transform: translateY(-5px) scaleY(1.03); }
          100% { transform: translateY(-7px) rotate(-3deg); }
        }
        @keyframes pbIdleBreathe {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-2.5px) scaleY(1.018); }
        }
        @keyframes pbWalkWaddle {
          0%, 100% { transform: translateY(0px) rotate(-2.4deg); }
          50% { transform: translateY(-3px) rotate(2.4deg); }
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
        @keyframes pbLegL {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-4px) rotate(-18deg); }
        }
        @keyframes pbLegR {
          0%, 100% { transform: translateY(-4px) rotate(18deg); }
          50% { transform: translateY(0px) rotate(0deg); }
        }
        @keyframes pbArmSwingL {
          0%, 100% { transform: rotate(10deg); }
          50% { transform: rotate(-10deg); }
        }
        @keyframes pbArmSwingR {
          0%, 100% { transform: rotate(-10deg); }
          50% { transform: rotate(10deg); }
        }
        @keyframes pbEyeBlink {
          0%, 42%, 46%, 88%, 92%, 100% { transform: scaleY(1); }
          44%, 90% { transform: scaleY(0.1); }
        }
        @keyframes pbSparkleTrail {
          0%, 100% { opacity: 0.28; transform: scale(0.85); }
          50% { opacity: 0.88; transform: scale(1.1); }
        }

        .pb-wing-back-fast {
          transform-origin: 42px 32px;
          animation: pbWingL 0.16s ease-in-out infinite;
        }
        .pb-wing-front-fast {
          transform-origin: 52px 32px;
          animation: pbWingR 0.16s ease-in-out infinite;
        }
        .pb-wing-back-turbo {
          transform-origin: 42px 32px;
          animation: pbWingTurboL 0.1s ease-in-out infinite;
        }
        .pb-wing-front-turbo {
          transform-origin: 52px 32px;
          animation: pbWingTurboR 0.1s ease-in-out infinite;
        }
        .pb-wing-back-idle {
          transform-origin: 42px 32px;
          animation: pbWingIdleL 1.6s ease-in-out infinite;
        }
        .pb-wing-front-idle {
          transform-origin: 52px 32px;
          animation: pbWingIdleR 1.6s ease-in-out infinite;
        }
        .pb-char-fly-bob {
          animation: pbFlyBob 2.4s ease-in-out infinite;
        }
        .pb-char-land-settle {
          animation: pbLandSettle 0.65s ease-out 1;
        }
        .pb-char-takeoff {
          animation: pbTakeOffLift 0.55s ease-in forwards;
        }
        .pb-char-idle-breathe {
          animation: pbIdleBreathe 2.8s ease-in-out infinite;
        }
        .pb-char-walk-waddle {
          animation: pbWalkWaddle 0.5s ease-in-out infinite;
        }
        .pb-head-look-around {
          animation: pbHeadLookAround 2.2s ease-in-out infinite;
        }
        .pb-arm-wave {
          transform-origin: 66px 50px;
          animation: pbWaveArm 0.8s ease-in-out infinite;
        }
        .pb-leg-l {
          transform-origin: 39px 74px;
          animation: pbLegL 0.44s ease-in-out infinite;
        }
        .pb-leg-r {
          transform-origin: 56px 74px;
          animation: pbLegR 0.44s ease-in-out infinite;
        }
        .pb-arm-swing-l {
          transform-origin: 28px 53px;
          animation: pbArmSwingL 0.44s ease-in-out infinite;
        }
        .pb-arm-swing-r {
          transform-origin: 67px 53px;
          animation: pbArmSwingR 0.44s ease-in-out infinite;
        }
        .pb-eye-blink {
          animation: pbEyeBlink 4.8s ease-in-out infinite;
        }
        .pb-sparkle-trail {
          animation: pbSparkleTrail 1.1s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .pb-wing-back-fast,
          .pb-wing-front-fast,
          .pb-wing-back-turbo,
          .pb-wing-front-turbo,
          .pb-wing-back-idle,
          .pb-wing-front-idle,
          .pb-char-fly-bob,
          .pb-char-land-settle,
          .pb-char-takeoff,
          .pb-char-idle-breathe,
          .pb-char-walk-waddle,
          .pb-head-look-around,
          .pb-arm-wave,
          .pb-leg-l,
          .pb-leg-r,
          .pb-arm-swing-l,
          .pb-arm-swing-r,
          .pb-eye-blink,
          .pb-sparkle-trail {
            animation: none !important;
          }
        }
      `}</style>

      {/* Fixed-Size Anchor Carrier (Pure GPU transform + opacity, zero bubble layout jump) */}
      <motion.div
        initial={false}
        animate={{
          x: currentStep.x,
          y: currentStep.y,
          rotate: currentStep.rotate ?? 0,
          scaleX: currentStep.scaleX ?? 1,
          scaleY: isClickReacting ? 1.07 : (currentStep.scaleY ?? 1),
          opacity: isOffscreen ? 0 : 1,
        }}
        transition={{
          duration: isClickReacting ? 0.25 : currentStep.durationSec,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: isMobile ? 64 : 86,
          height: isMobile ? 64 : 86,
          willChange: 'transform, opacity',
        }}
        className="flex items-center justify-center"
      >
        {/* Single Crisp Speech Bubble (Never overlaps sprite or triggers edge overflow) */}
        <motion.div
          initial={false}
          animate={{
            opacity: displayedBubble ? 1 : 0,
            y: displayedBubble ? 0 : 6,
            scale: displayedBubble ? 1 : 0.94,
          }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute bottom-full mb-2 w-max max-w-[195px] sm:max-w-[235px] pointer-events-none ${
            currentStep.edgeBias === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {displayedBubble && (
            <div className="relative bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#F59E0B]/55 text-[#0F172A] px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl shadow-[0_6px_20px_rgba(20,83,45,0.14)] text-[11px] sm:text-xs font-['Plus_Jakarta_Sans',sans-serif] font-bold leading-snug text-center">
              <span>{displayedBubble}</span>
              <span
                aria-hidden="true"
                className={`absolute -bottom-1.5 w-2.5 h-2.5 bg-[#FFFFFF] border-r border-b border-[#F59E0B]/55 rotate-45 ${
                  currentStep.edgeBias === 'right' ? 'right-6' : 'left-6'
                }`}
              />
            </div>
          )}
        </motion.div>

        {/* Golden Sparkle Flight Trail */}
        {showTrail && (
          <div
            aria-hidden="true"
            className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-1.5 pb-sparkle-trail ${
              currentStep.facing === 1 ? '-left-7' : '-right-7 flex-row-reverse'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]/70" />
            <span className="w-1 h-1 rounded-full bg-[#FACC15]/80" />
            <span className="w-1 h-1 rounded-full bg-[#FDE047]/60" />
          </div>
        )}

        {/* Interactive Mascot Character */}
        <button
          type="button"
          onClick={handleMascotClick}
          aria-label="PageBee animated mascot — click to say hello"
          className="pointer-events-auto cursor-pointer rounded-full p-0.5 transition-transform duration-150 active:scale-95 focus-visible:outline-none"
        >
          <PageBeeCharacterSvg
            mood={activeMood}
            state={activeState}
            facing={currentStep.facing}
            headLookOffset={currentStep.headLookOffset ?? 0}
            compact={isMobile}
          />
        </button>
      </motion.div>
    </div>
  );
};
