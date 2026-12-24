import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Store,
  Sparkles,
  QrCode,
  Award,
  Tag,
  Mic,
  Hash,
  Users,
} from 'lucide-react';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';

// Dedicated, non-repeated ES-imported HD 9:16 images from src/assets/images/
import growthCounterHubImg from '../../../assets/images/growth_counter_hub_1797330595684.jpg';
import growthStampCardImg from '../../../assets/images/growth_stamp_card_1797330595707.jpg';
import growthOffersPassImg from '../../../assets/images/growth_offers_pass_1797330595756.jpg';
import growthReelSearchImg from '../../../assets/images/growth_reel_search_1797330594793.jpg';
import growthVipLeadsImg from '../../../assets/images/growth_vip_leads_1797330596739.jpg';
import growthVoiceReviewsImg from '../../../assets/images/growth_voice_reviews_1797330597546.jpg';

import vendorGroceryImg from '../../../assets/images/vendor_fresh_grocery_1797173547457.jpg';
import vendorBoutiqueImg from '../../../assets/images/vendor_ethnic_boutique_1797173546978.jpg';
import vendorCafeImg from '../../../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import vendorJewelleryImg from '../../../assets/images/vendor_jewellery_luxury_1797329475005.jpg';
import vendorSalonImg from '../../../assets/images/vendor_salon_spa_1797173548510.jpg';
import vendorHotelImg from '../../../assets/images/vendor_hotel_resort_1797329476940.jpg';

import creatorFilmmakerImg from '../../../assets/images/creator_filmmaker_hub_1797173547506.jpg';
import creatorPortfolioImg from '../../../assets/images/creator_ui_portfolio_1797173548761.jpg';
import creatorEducatorImg from '../../../assets/images/creator_educator_notes_1797173550104.jpg';
import creatorWorkshopImg from '../../../assets/images/creator_live_workshop_1797173550288.jpg';

type DeckCategory = 'all' | 'vendors' | 'creators' | 'new';

interface HeroSlide {
  id: string;
  group: 'vendors' | 'creators' | 'new';
  tagLabel: string;
  title: string;
  caption: string;
  subDetail: string;
  image: string;
  moduleKey: InteractiveModuleKey;
  intent: string;
  scrollTarget: string;
  icon: React.ReactNode;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'counter-hub',
    group: 'new',
    tagLabel: '1-Scan Counter Hub',
    title: '1-Scan Smart Counter Hub',
    caption: 'Offers · Stamps · WhatsApp · Reviews',
    subDetail: '/{slug}/hub · Printable A4 QR Standee',
    image: growthCounterHubImg,
    moduleKey: 'growth',
    intent: 'counter_hub',
    scrollTarget: 'platform-matrix',
    icon: <QrCode className="w-3.5 h-3.5" />,
  },
  {
    id: 'stamp-card',
    group: 'new',
    tagLabel: 'Digital Stamp Card',
    title: 'Anti-Cheat Loyalty Stamps',
    caption: 'GPS + Cooldown · RWD-482 Rewards',
    subDetail: '/{slug}/stamp · Auto Counter Reset',
    image: growthStampCardImg,
    moduleKey: 'stamp',
    intent: 'stamp_card',
    scrollTarget: 'platform-matrix',
    icon: <Award className="w-3.5 h-3.5" />,
  },
  {
    id: 'vendor-grocery',
    group: 'vendors',
    tagLabel: 'Vendor OS · Grocery',
    title: 'Grocery & Supermarket',
    caption: 'Kg / g / Pack · WhatsApp Checkout',
    subDetail: '17 Auto-Tailored Business Verticals',
    image: vendorGroceryImg,
    moduleKey: 'vendor',
    intent: 'storefront',
    scrollTarget: 'vertical-showcase',
    icon: <Store className="w-3.5 h-3.5" />,
  },
  {
    id: 'creator-bio',
    group: 'creators',
    tagLabel: 'Creator Studio',
    title: 'Bio Link Hub & vCard',
    caption: 'Social Links · Direct vCard · #12 Search',
    subDetail: '0% PageBee Commission · Direct UPI',
    image: creatorFilmmakerImg,
    moduleKey: 'biolink',
    intent: 'bio',
    scrollTarget: 'creator-showcase',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    id: 'offers-pass',
    group: 'new',
    tagLabel: 'Offers & Gift Pass',
    title: '2-Column Offers & Passes',
    caption: '6 Offer Types · MAHA-409 Verifier',
    subDetail: 'Single-Use Counter Redemption',
    image: growthOffersPassImg,
    moduleKey: 'growth',
    intent: 'offers',
    scrollTarget: 'platform-matrix',
    icon: <Tag className="w-3.5 h-3.5" />,
  },
  {
    id: 'vendor-boutique',
    group: 'vendors',
    tagLabel: 'Vendor OS · Fashion',
    title: 'Fashion & Ethnic Boutique',
    caption: 'Size & Color Variants · Live Cart',
    subDetail: '0% PageBee Commission · Direct WhatsApp',
    image: vendorBoutiqueImg,
    moduleKey: 'vendor',
    intent: 'storefront',
    scrollTarget: 'vertical-showcase',
    icon: <Store className="w-3.5 h-3.5" />,
  },
  {
    id: 'reel-search',
    group: 'new',
    tagLabel: 'Reel Code #12',
    title: 'Reel Code Instant Search',
    caption: 'Type #12 · Jump to Exact Product',
    subDetail: 'Built for Instagram Reels & YouTube Shorts',
    image: growthReelSearchImg,
    moduleKey: 'affiliate',
    intent: 'affiliate',
    scrollTarget: 'platform-matrix',
    icon: <Hash className="w-3.5 h-3.5" />,
  },
  {
    id: 'creator-digital',
    group: 'creators',
    tagLabel: 'Digital Products',
    title: 'PDFs, Notes & Presets',
    caption: 'Instant File Unlock · Direct UPI',
    subDetail: '0% PageBee Platform Commission',
    image: creatorEducatorImg,
    moduleKey: 'digital',
    intent: 'digital_products',
    scrollTarget: 'creator-showcase',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    id: 'vendor-cafe',
    group: 'vendors',
    tagLabel: 'Vendor OS · Food',
    title: 'Restaurant, Cafe & Bakery',
    caption: 'Add-ons · Spice Levels · Table QR',
    subDetail: 'Dine-in Menu & Takeaway Ordering',
    image: vendorCafeImg,
    moduleKey: 'vendor',
    intent: 'rate_card',
    scrollTarget: 'vertical-showcase',
    icon: <Store className="w-3.5 h-3.5" />,
  },
  {
    id: 'vip-leads',
    group: 'new',
    tagLabel: 'VIP Offer Club',
    title: 'WhatsApp VIP & Leads CRM',
    caption: 'Auto-Capture Buyers · 1-Click CSV',
    subDetail: 'Turn Walk-ins into Repeat Customers',
    image: growthVipLeadsImg,
    moduleKey: 'growth',
    intent: 'vip_club',
    scrollTarget: 'platform-matrix',
    icon: <Users className="w-3.5 h-3.5" />,
  },
  {
    id: 'vendor-jewellery',
    group: 'vendors',
    tagLabel: 'Vendor OS · Luxury',
    title: 'Jewellery & Ornaments',
    caption: 'High-Res Gallery · Direct Inquiries',
    subDetail: 'Gold, Diamond & Custom Designs',
    image: vendorJewelleryImg,
    moduleKey: 'vendor',
    intent: 'storefront',
    scrollTarget: 'vertical-showcase',
    icon: <Store className="w-3.5 h-3.5" />,
  },
  {
    id: 'voice-reviews',
    group: 'new',
    tagLabel: 'Reviews & /widget.js',
    title: 'Voice Reviews & Site Embed',
    caption: '15s Audio Notes · Grid & Badge Widget',
    subDetail: 'Paste 1 Script on Shopify or WordPress',
    image: growthVoiceReviewsImg,
    moduleKey: 'growth',
    intent: 'reviews',
    scrollTarget: 'voice-reviews',
    icon: <Mic className="w-3.5 h-3.5" />,
  },
  {
    id: 'creator-portfolio',
    group: 'creators',
    tagLabel: 'Creator Studio',
    title: 'Work Portfolio & Quotes',
    caption: 'Case Studies · Client Brief Capture',
    subDetail: 'Built for Designers & Agencies',
    image: creatorPortfolioImg,
    moduleKey: 'portfolio',
    intent: 'portfolio',
    scrollTarget: 'creator-showcase',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    id: 'vendor-salon',
    group: 'vendors',
    tagLabel: 'Vendor OS · Bookings',
    title: 'Salon, Spa & Clinics',
    caption: 'Service Durations · Live Slot Booking',
    subDetail: 'Appointments & Consultations',
    image: vendorSalonImg,
    moduleKey: 'bookings',
    intent: 'bookings',
    scrollTarget: 'vertical-showcase',
    icon: <Store className="w-3.5 h-3.5" />,
  },
  {
    id: 'creator-events',
    group: 'creators',
    tagLabel: 'Workshops & Tickets',
    title: 'Events & Seating Passes',
    caption: 'Seat Limits · Instant QR Tickets',
    subDetail: 'Cohorts, Meetups & Masterclasses',
    image: creatorWorkshopImg,
    moduleKey: 'events',
    intent: 'events',
    scrollTarget: 'creator-showcase',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    id: 'vendor-hotel',
    group: 'vendors',
    tagLabel: 'Vendor OS · Stays',
    title: 'Hotels, Resorts & Rentals',
    caption: 'Check-In Dates · Direct Bookings',
    subDetail: 'Villas, Rooms & Vehicle Fleets',
    image: vendorHotelImg,
    moduleKey: 'bookings',
    intent: 'bookings',
    scrollTarget: 'vertical-showcase',
    icon: <Store className="w-3.5 h-3.5" />,
  },
];

interface HeroVerticalDeckProps {
  onSelectModule?: (mod: InteractiveModuleKey) => void;
  onOpenAuth?: (mode: 'login' | 'signup', intent?: string) => void;
}

export const HeroVerticalDeck: React.FC<HeroVerticalDeckProps> = ({
  onSelectModule,
  onOpenAuth,
}) => {
  const [category, setCategory] = useState<DeckCategory>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const slides =
    category === 'all'
      ? HERO_SLIDES
      : HERO_SLIDES.filter((s) => s.group === category);

  const count = slides.length;
  const safeIndex = ((activeIndex % count) + count) % count;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Smooth continuous circular auto-orbit (pauses on hover, manual pause, or reduced motion)
  useEffect(() => {
    if (isPaused || isHovering || count <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(goNext, 2600);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovering, count, goNext]);

  const handleCategoryChange = (nextCat: DeckCategory) => {
    setCategory(nextCat);
    setActiveIndex(0);
  };

  const handleActiveCardClick = (slide: HeroSlide) => {
    if (onSelectModule) {
      onSelectModule(slide.moduleKey);
    }
    if (onOpenAuth) {
      onOpenAuth('signup', slide.intent);
      return;
    }
    const target = document.getElementById(slide.scrollTarget);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Compute shortest circular signed offset so every card orbits smoothly around the circle
  const getCircularOffset = (idx: number) => {
    let diff = idx - safeIndex;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <div
      className="w-full flex flex-col items-center select-none"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Interactive Category Filter above the 9:16 Circular Deck */}
      <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#DCE8DF] shadow-xs mb-5 max-w-full overflow-x-auto">
        {(
          [
            { id: 'all', label: 'All Highlights' },
            { id: 'vendors', label: 'Vendors' },
            { id: 'creators', label: 'Creators' },
            { id: 'new', label: 'New Modules' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleCategoryChange(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-['Outfit',sans-serif] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              category === tab.id
                ? 'bg-[#14532D] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* True Continuous 3D Circular 9:16 Orbit Stage — Tall Full-Presence Scale */}
      <div
        className="relative w-full max-w-[520px] sm:max-w-[580px] h-[505px] sm:h-[575px] lg:h-[605px] flex items-center justify-center"
        style={{ perspective: '1500px' }}
      >
        {/* Subtle Forest-Green Elliptical Orbit Ring Under the Circular Loop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[280px] sm:w-[440px] h-[64px] rounded-[100%] border border-[#14532D]/20 bg-gradient-to-b from-[#14532D]/[0.05] to-transparent"
        />

        {slides.map((slide, idx) => {
          const diff = getCircularOffset(idx);
          const absDiff = Math.abs(diff);

          // Keep center (0), immediate neighbours (±1), and incoming/outgoing orbit horizon (±2) mounted
          if (absDiff > 2) return null;

          const isCenter = diff === 0;
          const xPos =
            diff === 0
              ? 0
              : diff === -1
              ? -134
              : diff === 1
              ? 134
              : diff < 0
              ? -215
              : 215;
          const yPos = diff === 0 ? -6 : absDiff === 1 ? 16 : 30;
          const scaleVal = diff === 0 ? 1 : absDiff === 1 ? 0.84 : 0.68;
          const rotateYVal = diff === 0 ? 0 : diff === -1 ? 18 : diff === 1 ? -18 : diff < 0 ? 30 : -30;
          const rotateZVal = diff === 0 ? 0 : diff === -1 ? -4 : diff === 1 ? 4 : diff < 0 ? -7 : 7;
          const opacityVal = diff === 0 ? 1 : absDiff === 1 ? 0.75 : 0;
          const zIndexVal = diff === 0 ? 30 : absDiff === 1 ? 20 : 10;

          return (
            <motion.div
              key={slide.id}
              role="button"
              tabIndex={isCenter || absDiff === 1 ? 0 : -1}
              aria-label={
                isCenter
                  ? `Explore ${slide.title}`
                  : `Rotate to ${slide.title}`
              }
              onClick={() => {
                if (isCenter) {
                  handleActiveCardClick(slide);
                } else {
                  setActiveIndex(idx);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isCenter) {
                    handleActiveCardClick(slide);
                  } else {
                    setActiveIndex(idx);
                  }
                }
              }}
              initial={false}
              animate={{
                x: xPos,
                y: yPos,
                scale: scaleVal,
                rotateY: rotateYVal,
                rotateZ: rotateZVal,
                opacity: opacityVal,
                zIndex: zIndexVal,
              }}
              transition={{
                duration: 0.72,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                transformStyle: 'preserve-3d',
                pointerEvents: absDiff <= 1 ? 'auto' : 'none',
              }}
              className={`absolute aspect-[9/16] h-[465px] sm:h-[535px] lg:h-[565px] rounded-[30px] overflow-hidden bg-[#0F172A] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                isCenter
                  ? 'border-[3px] border-[#14532D] shadow-2xl shadow-[#14532D]/25 group'
                  : 'border border-[#CFE3D5] shadow-lg'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
                  isCenter
                    ? 'group-hover:scale-105'
                    : 'grayscale-[22%] brightness-[0.86]'
                }`}
              />

              {/* High-contrast Dark Scrim */}
              <div
                className={`absolute inset-0 bg-gradient-to-t ${
                  isCenter
                    ? 'from-black/90 via-black/25 to-black/25'
                    : 'from-black/80 via-black/35 to-black/25'
                }`}
              />

              {/* Top Identifier Pill */}
              <div
                className={`absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 transition-opacity duration-300 ${
                  isCenter ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white">
                  <span className="text-emerald-300">{slide.icon}</span>
                  <span>{slide.tagLabel}</span>
                </span>
                <span className="text-[11px] font-bold text-white/95 tabular-nums drop-shadow">
                  {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                </span>
              </div>

              {/* Crisp Editorial Caption Card */}
              <div
                className={`absolute bottom-4 inset-x-3.5 space-y-2 transition-opacity duration-300 ${
                  isCenter ? 'opacity-100' : 'opacity-65'
                }`}
              >
                <div className="bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-lg border border-white/70 text-center">
                  <p className="text-sm sm:text-[15px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.02em] leading-tight">
                    {slide.title}
                  </p>
                  <p className="text-[11px] font-bold text-[#14532D] mt-0.5 leading-snug">
                    {slide.caption}
                  </p>
                </div>
                {isCenter && (
                  <p className="text-[11px] font-semibold text-white/90 text-center drop-shadow">
                    {slide.subDetail}
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}

        {/* Circular Left / Right Orbit Controls */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous showcase slide"
          className="absolute left-1 sm:left-2 z-40 w-10 h-10 rounded-full bg-white hover:bg-[#F6FAF7] text-[#0F172A] border border-[#DCE8DF] shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next showcase slide"
          className="absolute right-1 sm:right-2 z-40 w-10 h-10 rounded-full bg-white hover:bg-[#F6FAF7] text-[#0F172A] border border-[#DCE8DF] shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Compact Pagination + Pause Motion Toggle */}
      <div className="mt-4 flex items-center justify-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          {slides.map((slide, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  isCurrent
                    ? 'w-6 bg-[#14532D]'
                    : 'w-2 bg-[#CBD8CE] hover:bg-[#166534]/60'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={isPaused ? 'Resume motion' : 'Pause motion'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#14532D] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
        >
          {isPaused ? (
            <>
              <Play className="w-3 h-3 fill-[#166534] text-[#166534]" />
              <span>Resume motion</span>
            </>
          ) : (
            <>
              <Pause className="w-3 h-3 text-[#14532D]" />
              <span>Pause motion</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
