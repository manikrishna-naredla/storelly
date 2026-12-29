import React, { useState } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  QrCode,
  Sparkles,
  Store,
  Smartphone,
  ShieldCheck,
  Printer,
  MessageCircle,
  Pause,
  Play,
} from 'lucide-react';
import standeeCounterImg from '../../../assets/images/standee_shop_counter_1797215346407.jpg';
import growthCounterHubImg from '../../../assets/images/growth_counter_hub_1797330595684.jpg';
import growthStampCardImg from '../../../assets/images/growth_stamp_card_1797330595707.jpg';
import growthOffersPassImg from '../../../assets/images/growth_offers_pass_1797330595756.jpg';
import growthReelSearchImg from '../../../assets/images/growth_reel_search_1797330594793.jpg';
import growthVipLeadsImg from '../../../assets/images/growth_vip_leads_1797330596739.jpg';
import growthVoiceReviewsImg from '../../../assets/images/growth_voice_reviews_1797330597546.jpg';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';

interface MatrixItem {
  title: string;
  detail: string;
  moduleKey: InteractiveModuleKey;
  intent: string;
}

interface GrowthVerticalSlide {
  id: string;
  index: string;
  group: 'counter_loyalty' | 'leads_reviews';
  title: string;
  routeHint: string;
  highlights: string;
  image: string;
  moduleKey: InteractiveModuleKey;
  intent: string;
}

/**
 * STEP 03 — GROWTH, LOYALTY & OFFLINE-TO-ONLINE COUNTER SUITE (9:16 VERTICAL SLIDER)
 * Matches Step 01 & Step 02 vertical 9:16 portrait showcase format with 6 dedicated HD photos.
 */
const STEP3_GROWTH_SLIDES: GrowthVerticalSlide[] = [
  {
    id: 'counter-hub',
    index: '01',
    group: 'counter_loyalty',
    title: '1-Scan Smart Counter Hub',
    routeHint: '/{slug}/hub · Printable A4 QR',
    highlights: 'One standee opens Offers, Stamp Card, VIP WhatsApp Group & Reviews in 1 scan.',
    image: growthCounterHubImg,
    moduleKey: 'growth',
    intent: 'counter_hub',
  },
  {
    id: 'stamp-card',
    index: '02',
    group: 'counter_loyalty',
    title: 'Digital Stamp Card Loyalty',
    routeHint: '/{slug}/stamp · GPS + Cooldown',
    highlights: 'Anti-cheat in-shop check, cooldown lock, RWD-482 reward unlock & auto counter reset.',
    image: growthStampCardImg,
    moduleKey: 'stamp',
    intent: 'stamp_card',
  },
  {
    id: 'offers-pass',
    index: '03',
    group: 'counter_loyalty',
    title: '2-Column Offers & Gift Pass',
    routeHint: '6 Offer Types · MAHA-409 Verifier',
    highlights: 'Flat ₹ OFF, % Off, BOGO, Free Gift Slabs & single-use billing counter verification.',
    image: growthOffersPassImg,
    moduleKey: 'growth',
    intent: 'offers',
  },
  {
    id: 'reel-search',
    index: '04',
    group: 'leads_reviews',
    title: 'Reel Code (#12) Search',
    routeHint: 'Instagram & YouTube Ready',
    highlights: 'Followers type #12 on your PageBee.in page to jump straight to any product or PDF.',
    image: growthReelSearchImg,
    moduleKey: 'affiliate',
    intent: 'affiliate',
  },
  {
    id: 'vip-leads',
    index: '05',
    group: 'leads_reviews',
    title: 'VIP Offer Club & Leads CRM',
    routeHint: 'Deduplicated WhatsApp CSV',
    highlights: 'Auto-capture verified 10-digit WhatsApp buyers across passes, stamps & opt-ins.',
    image: growthVipLeadsImg,
    moduleKey: 'growth',
    intent: 'vip_club',
  },
  {
    id: 'voice-reviews',
    index: '06',
    group: 'leads_reviews',
    title: 'Voice Reviews & /widget.js',
    routeHint: 'Grid · Carousel · Floating Badge',
    highlights: 'Collect 15s browser voice notes and embed on Shopify, WordPress or any website.',
    image: growthVoiceReviewsImg,
    moduleKey: 'growth',
    intent: 'reviews',
  },
];

const CREATOR_STUDIO_MODULES: MatrixItem[] = [
  {
    title: 'Bio Link Hub & Direct vCard',
    detail: 'Social icons, bento link tiles, and 1-tap Save Contact.',
    moduleKey: 'biolink',
    intent: 'bio',
  },
  {
    title: 'Work Portfolio & Case Studies',
    detail: 'Visual gallery cards with project breakdown modals.',
    moduleKey: 'portfolio',
    intent: 'portfolio',
  },
  {
    title: 'Digital Products & Sales',
    detail: 'Instant PDF, LUT, and preset unlocks via direct UPI.',
    moduleKey: 'digital',
    intent: 'digital_products',
  },
  {
    title: 'Affiliate Product Grid',
    detail: '2-column curated gear and outfit picks with click tracking.',
    moduleKey: 'affiliate',
    intent: 'affiliate',
  },
  {
    title: '1:1 Consultations & Custom Quotes',
    detail: 'Live time slots, brief capture, and upfront UPI checkout.',
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    title: 'Events & Seating Chart',
    detail: 'Ticket tiers, interactive seating preview, and QR passes.',
    moduleKey: 'events',
    intent: 'events',
  },
  {
    title: 'Reel Code (#12) Instant Search',
    detail: 'Followers type #12 to jump straight to any featured item.',
    moduleKey: 'affiliate',
    intent: 'reel_finder',
  },
  {
    title: 'Voice/Video Reviews & Embed Widget',
    detail: 'Collect 15-second browser voice notes and embed anywhere.',
    moduleKey: 'growth',
    intent: 'reviews',
  },
  {
    title: '1-Scan Hub, Offers & Loyalty Stamps',
    detail: 'Shareable counter hub, VIP lead capture & digital passes.',
    moduleKey: 'stamp',
    intent: 'stamp_card',
  },
];

const VENDOR_OS_MODULES: MatrixItem[] = [
  {
    title: '17 Auto-Tailored Store Verticals',
    detail: 'Retail, Grocery, Cafe, Bakery, Salon, Clinic, Hotel, Rentals & more.',
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    title: 'WhatsApp Catalog & Live Cart Drawer',
    detail: 'Structured itemized WhatsApp orders with 0% PageBee commission.',
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    title: 'Categories, Variants & Stock Status',
    detail: 'Sizes, kg/g weights, add-ons, and instant price updates.',
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    title: 'Appointments, Rentals & Stays Booking',
    detail: 'Accept salon slots, clinic visits, villas, or vehicle rentals.',
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    title: '1-Scan Smart Counter Hub (/{slug}/hub)',
    detail: 'One counter QR for Offers, Stamps, WhatsApp Group & Reviews.',
    moduleKey: 'growth',
    intent: 'counter_hub',
  },
  {
    title: 'Digital Stamp Card & GPS Anti-Cheat',
    detail: 'Cooldown + shop radius lock with RWD-482 counter redemption.',
    moduleKey: 'stamp',
    intent: 'stamp_card',
  },
  {
    title: '2-Column Offers Grid & Digital Gift Pass',
    detail: '6 offer types with unique single-use MAHA-409 pass verifier.',
    moduleKey: 'growth',
    intent: 'offers',
  },
  {
    title: 'VIP Offer Club & Leads CSV Export',
    detail: 'Capture customer WhatsApp leads and export anytime.',
    moduleKey: 'growth',
    intent: 'vip_club',
  },
  {
    title: 'Voice/Video Reviews & /widget.js Embed',
    detail: 'Collect voice reviews and embed Grid, Carousel, or Trust Badge.',
    moduleKey: 'growth',
    intent: 'reviews',
  },
  {
    title: 'QR Share Cards & A4 Counter Posters',
    detail: 'Print-ready counter standees and shareable visiting cards.',
    moduleKey: 'growth',
    intent: 'counter_hub',
  },
  {
    title: 'Orders CRM & Shipping Labels',
    detail: 'Track statuses, customer history, and packing slips.',
    moduleKey: 'vendor',
    intent: 'customers',
  },
  {
    title: 'Multi-Business Workspace & SEO',
    detail: 'Run multiple outlets, analytics, and custom domains in one login.',
    moduleKey: 'biolink',
    intent: 'bio',
  },
];

interface PlatformMatrixAndStandeeSectionProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onSelectModule?: (mod: InteractiveModuleKey) => void;
}

export const PlatformMatrixAndStandeeSection: React.FC<
  PlatformMatrixAndStandeeSectionProps
> = ({ onOpenAuth, onSelectModule }) => {
  const [growthFilter, setGrowthFilter] = useState<'all' | 'counter_loyalty' | 'leads_reviews'>('all');
  const [growthPaused, setGrowthPaused] = useState(false);

  const filteredGrowth =
    growthFilter === 'all'
      ? STEP3_GROWTH_SLIDES
      : STEP3_GROWTH_SLIDES.filter((s) => s.group === growthFilter);

  // Repeat smoothly so marquee seamlessly fills wide desktop viewports even when filtered to 3 items
  const growthTrack =
    filteredGrowth.length <= 3
      ? [...filteredGrowth, ...filteredGrowth, ...filteredGrowth, ...filteredGrowth]
      : [...filteredGrowth, ...filteredGrowth];

  const handleLaunchIntent = (mod: InteractiveModuleKey, intent: string) => {
    if (onSelectModule) onSelectModule(mod);
    onOpenAuth('signup', intent);
  };

  return (
    <section
      id="platform-matrix"
      className="scroll-mt-24 py-20 sm:py-24 bg-[#FFFFFF] border-b border-[#E2ECE5] overflow-hidden"
    >
      <style>{`
        @keyframes pagebeeStep3Marquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .pagebee-step3-marquee {
          display: flex;
          width: max-content;
          animation: pagebeeStep3Marquee 38s linear infinite;
          will-change: transform;
        }
        .pagebee-step3-wrap:hover .pagebee-step3-marquee {
          animation-play-state: paused;
        }
        .pagebee-step3-paused {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .pagebee-step3-marquee {
            animation: none !important;
          }
        }
      `}</style>

      {/* ====================================================================
          PART A: STEP 03 — 9:16 VERTICAL SLIDER (MATCHING STEP 01 & STEP 02)
         ==================================================================== */}
      <div className="w-full mb-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
                Step 03 · Growth, Loyalty &amp; Offline-to-Online Counter Suite · 6 Built-In Modules
              </p>
              <h2
                className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.06]"
                style={{ textWrap: 'balance' }}
              >
                Close the loop from{' '}
                <span className="text-[#14532D]">
                  first scan to repeat sale.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Beyond your store and creator page, PageBee.in includes 6 built-in retention tools — Smart Counter Hub, Anti-Cheat Digital Stamp Cards, Counter Gift Passes, Reel Code Search, VIP Leads, and External Website Review Embeds.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] overflow-x-auto max-w-full">
                {(
                  [
                    { id: 'all', label: 'All Growth Tools (6)' },
                    { id: 'counter_loyalty', label: 'Counter & Loyalty (3)' },
                    { id: 'leads_reviews', label: 'Reel, VIP & Reviews (3)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGrowthFilter(tab.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      growthFilter === tab.id
                        ? 'bg-[#14532D] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setGrowthPaused((p) => !p)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-[#DCE8DF] hover:bg-[#F6FAF7] text-xs font-bold text-[#0F172A] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {growthPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#166534] fill-[#166534]" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#14532D]" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Continuous 9:16 Vertical Portrait Slider for Step 03 */}
        <div className="pagebee-step3-wrap relative w-full overflow-hidden py-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-white to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-white to-transparent z-10"
          />

          <div
            className={`pagebee-step3-marquee gap-5 px-4 ${
              growthPaused ? 'pagebee-step3-paused' : ''
            }`}
          >
            {growthTrack.map((card, idx) => (
              <button
                key={`${card.id}-${idx}`}
                type="button"
                onClick={() => handleLaunchIntent(card.moduleKey, card.intent)}
                className="group relative aspect-[9/16] w-[225px] sm:w-[250px] rounded-[24px] overflow-hidden shadow-lg shadow-slate-900/10 border border-[#DCE8DF] bg-[#0F172A] shrink-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14532D]"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />

                {/* High-contrast dark gradient scrim */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

                {/* Top Clean Metadata */}
                <div className="absolute top-3.5 left-4 right-3.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wide text-white/95 tabular-nums drop-shadow">
                    {card.index} · Growth Suite
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Bottom Copy */}
                <div className="absolute bottom-0 inset-x-0 p-4 space-y-1.5">
                  <p className="text-[11px] font-semibold text-emerald-200 leading-snug">
                    {card.routeHint}
                  </p>
                  <h3 className="text-lg font-['Outfit',sans-serif] font-extrabold text-white tracking-[-0.02em] leading-tight">
                    {card.title}
                  </h3>
                  <p className="text-xs text-white/85 font-medium leading-snug line-clamp-2">
                    {card.highlights}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Clean Index Strip under Step 03 Slider */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mt-8">
          <div className="pt-6 border-t border-[#E2ECE5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#475569] leading-relaxed max-w-4xl">
              <span className="font-bold text-[#0F172A]">All 6 retention tools included:</span>{' '}
              {STEP3_GROWTH_SLIDES.map((s) => s.title).join(' · ')}
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('signup', 'offers')}
              className="text-xs font-extrabold text-[#14532D] hover:text-[#166534] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Activate All Modules Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ====================================================================
          PART B & PART C: COMPLETE MATRIX + PRINTABLE A4 COUNTER QR STANDEE
         ==================================================================== */}
      <div className="w-full bg-[#F6FAF7] py-20 border-t border-[#E2ECE5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-20">
          {/* Part B: Complete 2-Column Platform Matrix (Creators vs Vendors) */}
          <div>
            <div className="max-w-3xl mb-10 space-y-2">
              <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
                Complete Platform Architecture
              </p>
              <h3
                className="text-2xl sm:text-3xl lg:text-4xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Everything built in.{' '}
                <span className="text-[#14532D]">
                  Zero duct-taped tools.
                </span>
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {/* Left Card: Creator Studio — 9 Modules */}
              <div className="bg-white rounded-3xl border border-[#DCE8DF] p-6 sm:p-8 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2ECE5]">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#F6FAF7] border border-[#DCE8DF] text-[#14532D] flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.02em] text-[#0F172A]">
                          Creator Studio
                        </h3>
                        <p className="text-xs font-semibold text-[#166534]">
                          9 Modules · Bio Link to Paid Events &amp; Loyalty
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#14532D] tabular-nums">
                      09
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {CREATOR_STUDIO_MODULES.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => handleLaunchIntent(item.moduleKey, item.intent)}
                        className="text-left p-3.5 rounded-2xl bg-[#F6FAF7] hover:bg-[#EDF7F0] border border-[#E2ECE5] transition-colors cursor-pointer group"
                      >
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-extrabold text-[#0F172A] group-hover:text-[#14532D] leading-snug">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#475569] mt-1 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-[#E2ECE5] flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#475569]">
                    Ideal for educators, filmmakers, coaches &amp; freelancers
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup', 'bio')}
                    className="text-xs font-extrabold text-[#14532D] hover:text-[#166534] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Start Creator Studio</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Card: Vendor Business OS — 12 Modules */}
              <div className="bg-white rounded-3xl border border-[#DCE8DF] p-6 sm:p-8 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2ECE5]">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#14532D] text-white flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.02em] text-[#0F172A]">
                          Vendor Business OS
                        </h3>
                        <p className="text-xs font-semibold text-[#166534]">
                          12 Modules · 17 Verticals to Smart Billing Counter
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#14532D] tabular-nums">
                      12
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {VENDOR_OS_MODULES.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => handleLaunchIntent(item.moduleKey, item.intent)}
                        className="text-left p-3.5 rounded-2xl bg-[#F6FAF7] hover:bg-[#EDF7F0] border border-[#E2ECE5] transition-colors cursor-pointer group"
                      >
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-extrabold text-[#0F172A] group-hover:text-[#14532D] leading-snug">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#475569] mt-1 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-[#E2ECE5] flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#475569]">
                    Built for all 17 retail, food, clinic, stay &amp; service verticals
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup', 'storefront')}
                    className="text-xs font-extrabold text-[#14532D] hover:text-[#166534] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Start Vendor OS</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Part C: Printable Counter QR Standee Showcase */}
          <div className="bg-white rounded-[28px] border border-[#DCE8DF] p-6 sm:p-10 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <div className="rounded-2xl overflow-hidden border border-[#E2ECE5] bg-[#F6FAF7] p-2.5">
                  <img
                    src={standeeCounterImg}
                    alt="PageBee.in Printable A4 Shop Counter QR Standee"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[420px] object-cover rounded-xl"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
                  Offline + Online Counter Commerce
                </p>

                <h3
                  className="text-3xl sm:text-4xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.08]"
                  style={{ textWrap: 'balance' }}
                >
                  Print your shop QR standee.{' '}
                  <span className="text-[#14532D]">
                    Turn walk-ins into repeat buyers.
                  </span>
                </h3>

                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  Export A4 print-ready QR posters for your 1-Scan Counter Hub, Digital Stamp Card, or Offers directly from your dashboard. Place them on your billing desk or inside delivery parcels so customers scan to claim passes, collect stamps, join your WhatsApp group, and leave reviews.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    {
                      icon: <Printer className="w-4 h-4" />,
                      title: '3 Printable A4 QR Standees',
                      sub: '1-Scan Hub, Loyalty Stamp Card & Counter Offers posters.',
                    },
                    {
                      icon: <QrCode className="w-4 h-4" />,
                      title: 'Single-Use Pass & Stamp Verifier',
                      sub: 'Verify MAHA-409 passes and RWD-482 loyalty rewards live.',
                    },
                    {
                      icon: <MessageCircle className="w-4 h-4" />,
                      title: 'WhatsApp VIP & Group Capture',
                      sub: 'Grow your repeat buyer list with 1-click CSV export.',
                    },
                    {
                      icon: <Smartphone className="w-4 h-4" />,
                      title: 'Zero App Download',
                      sub: 'Opens instantly in Chrome or Safari on any phone.',
                    },
                  ].map((feat) => (
                    <div
                      key={feat.title}
                      className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#E2ECE5] flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-xl bg-white border border-[#DCE8DF] text-[#14532D] flex items-center justify-center shrink-0">
                        {feat.icon}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#0F172A]">
                          {feat.title}
                        </p>
                        <p className="text-[11px] text-[#475569] mt-0.5 leading-snug">
                          {feat.sub}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup', 'counter_hub')}
                    className="min-h-[48px] px-6 py-3 rounded-full bg-[#14532D] hover:bg-[#166534] text-white font-['Outfit',sans-serif] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
                  >
                    <span>Generate Your Store &amp; QR Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                    <ShieldCheck className="w-4 h-4 text-[#166534]" />
                    <span>Included free with every PageBee.in account</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
