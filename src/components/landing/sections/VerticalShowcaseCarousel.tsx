import React, { useState } from 'react';
import { Pause, Play, ArrowUpRight, ArrowRight } from 'lucide-react';
import type { InteractiveModuleKey } from './FannedPhoneShowcaseSection';

// Static ES imports from src/assets/images/ (Existing + Newly Generated 9:16 Assets)
import vendorBoutiqueImg from '../../../assets/images/vendor_ethnic_boutique_1797173546978.jpg';
import vendorCafeImg from '../../../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import vendorGroceryImg from '../../../assets/images/vendor_fresh_grocery_1797173547457.jpg';
import vendorSalonImg from '../../../assets/images/vendor_salon_spa_1797173548510.jpg';
import vendorSweetsImg from '../../../assets/images/vendor_sweets_pickles_1797173545757.jpg';
import vendorJewelleryImg from '../../../assets/images/vendor_jewellery_luxury_1797329475005.jpg';
import vendorClinicImg from '../../../assets/images/vendor_clinic_healthcare_1797329476874.jpg';
import vendorHotelImg from '../../../assets/images/vendor_hotel_resort_1797329476940.jpg';
import vendorVehicleImg from '../../../assets/images/vendor_vehicle_rental_1797329477478.jpg';
import vendorRealEstateImg from '../../../assets/images/vendor_realestate_decor_1797329478042.jpg';
import vendorElectronicsImg from '../../../assets/images/vendor_electronics_retail_1797329479646.jpg';
import standeeCounterImg from '../../../assets/images/standee_shop_counter_1797215346407.jpg';

import creatorFilmmakerImg from '../../../assets/images/creator_filmmaker_hub_1797173547506.jpg';
import creatorPortfolioImg from '../../../assets/images/creator_ui_portfolio_1797173548761.jpg';
import creatorEducatorImg from '../../../assets/images/creator_educator_notes_1797173550104.jpg';
import creatorConsultationImg from '../../../assets/images/creator_consultation_call_1797173548742.jpg';
import creatorWorkshopImg from '../../../assets/images/creator_live_workshop_1797173550288.jpg';
import testimonialPriyaImg from '../../../assets/images/testimonial_priya_founder_1797215346775.jpg';
import testimonialAnanyaImg from '../../../assets/images/testimonial_ananya_boutique_1797215350432.jpg';
import growthCounterHubImg from '../../../assets/images/growth_counter_hub_1797330595684.jpg';
import growthStampCardImg from '../../../assets/images/growth_stamp_card_1797330595707.jpg';
import growthReelSearchImg from '../../../assets/images/growth_reel_search_1797330594793.jpg';
import growthVipLeadsImg from '../../../assets/images/growth_vip_leads_1797330596739.jpg';
import growthVoiceReviewsImg from '../../../assets/images/growth_voice_reviews_1797330597546.jpg';

interface VerticalCard {
  id: string;
  index: string;
  group: 'retail_food' | 'bookings_stays' | 'services_agencies';
  title: string;
  tagline: string;
  highlights: string;
  image: string;
  moduleKey: InteractiveModuleKey;
  intent: string;
}

interface CreatorVerticalCard {
  id: string;
  index: string;
  group: 'monetize' | 'engage';
  moduleTitle: string;
  brandExample: string;
  highlights: string;
  image: string;
  moduleKey: InteractiveModuleKey;
  intent: string;
}

/**
 * STEP 01 — ALL 17 VENDOR BUSINESS VERTICALS (Auto-tailored modules & first-item fields)
 */
const VENDOR_VERTICALS: VerticalCard[] = [
  {
    id: 'retail',
    index: '01',
    group: 'retail_food',
    title: 'Retail & General Shop',
    tagline: 'Categories · Variants · Inventory',
    highlights: 'Sell physical goods with categories, variants, stock control & WhatsApp checkout.',
    image: standeeCounterImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'restaurant',
    index: '02',
    group: 'retail_food',
    title: 'Restaurant, Cafe & Food',
    tagline: 'Add-ons · Spice Levels · Prep Time',
    highlights: 'Digital food menu with add-ons, spice levels, dine-in QR & takeaway delivery.',
    image: vendorCafeImg,
    moduleKey: 'vendor',
    intent: 'rate_card',
  },
  {
    id: 'grocery',
    index: '03',
    group: 'retail_food',
    title: 'Grocery & Supermarket',
    tagline: 'Kg / g / Pack · Daily Delivery',
    highlights: 'Quick local grocery ordering, fast unit pricing (kg, g, pack) & daily delivery.',
    image: vendorGroceryImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'bakery',
    index: '04',
    group: 'retail_food',
    title: 'Bakery & Sweets',
    tagline: 'Weight Variants · Advance Orders',
    highlights: 'Cakes, pastries & customized sweets with weight variants and advance booking.',
    image: vendorSweetsImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'salon',
    index: '05',
    group: 'bookings_stays',
    title: 'Salon, Spa & Beauty',
    tagline: 'Service Duration · Slot Booking',
    highlights: 'Hair, skin & spa menus with duration times, pricing and live slot booking.',
    image: vendorSalonImg,
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    id: 'clinic',
    index: '06',
    group: 'bookings_stays',
    title: 'Clinic & Healthcare',
    tagline: 'Doctor Slots · Checkups',
    highlights: 'Doctor appointments, consultations, health checkups & clinic services.',
    image: vendorClinicImg,
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    id: 'hotel',
    index: '07',
    group: 'bookings_stays',
    title: 'Hotel, Resort & Stays',
    tagline: 'Check-In/Out · Guest Capacity',
    highlights: 'Rooms, suites & villas with check-in/out dates, amenities and direct bookings.',
    image: vendorHotelImg,
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    id: 'rental',
    index: '08',
    group: 'bookings_stays',
    title: 'Car & Vehicle Rental',
    tagline: 'Fuel & Transmission · Rental Dates',
    highlights: 'Self-drive cars, luxury bikes & vans with specs and direct rental bookings.',
    image: vendorVehicleImg,
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    id: 'realestate',
    index: '09',
    group: 'bookings_stays',
    title: 'Real Estate & Property',
    tagline: 'Photos · Specs · WhatsApp Leads',
    highlights: 'Apartments, plots & commercial spaces with specs and direct WhatsApp inquiries.',
    image: vendorRealEstateImg,
    moduleKey: 'vendor',
    intent: 'forms',
  },
  {
    id: 'fashion',
    index: '10',
    group: 'retail_food',
    title: 'Fashion & Boutique',
    tagline: 'Size & Color · Cart Checkout',
    highlights: 'Designer clothing, ethnic wear & footwear with size/color variants and cart.',
    image: vendorBoutiqueImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'jewellery',
    index: '11',
    group: 'retail_food',
    title: 'Jewellery & Ornaments',
    tagline: 'Gold · Diamond · High-Res Gallery',
    highlights: 'Gold, diamond, silver & artificial jewellery showcase with high-res gallery.',
    image: vendorJewelleryImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'electronics',
    index: '12',
    group: 'retail_food',
    title: 'Electronics & Mobiles',
    tagline: 'Warranty · Accessories · Repairs',
    highlights: 'Smartphones, accessories, appliances, repair services and warranty details.',
    image: vendorElectronicsImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'furniture',
    index: '13',
    group: 'retail_food',
    title: 'Furniture & Home Decor',
    tagline: 'Sofas · Lighting · Custom Quotes',
    highlights: 'Sofas, beds, dining sets & interior decor with custom measurement inquiries.',
    image: testimonialAnanyaImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
  {
    id: 'tutor',
    index: '14',
    group: 'services_agencies',
    title: 'Tutor, Coaching & Courses',
    tagline: 'Batches · Notes · Enrollments',
    highlights: 'Classes, coaching batches, test series, PDF study materials & enrollments.',
    image: creatorEducatorImg,
    moduleKey: 'digital',
    intent: 'digital_products',
  },
  {
    id: 'services',
    index: '15',
    group: 'services_agencies',
    title: 'Professional & Home Services',
    tagline: 'Doorstep Repairs · Legal & Tax',
    highlights: 'Electrician, AC repair, cleaning, accounting & doorstep service bookings.',
    image: testimonialPriyaImg,
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    id: 'agency',
    index: '16',
    group: 'services_agencies',
    title: 'Digital Agency & Freelancer',
    tagline: 'Portfolio · Custom Quotes',
    highlights: 'Web design, graphic design, social media marketing & structured client quotes.',
    image: creatorPortfolioImg,
    moduleKey: 'portfolio',
    intent: 'portfolio',
  },
  {
    id: 'custom',
    index: '17',
    group: 'services_agencies',
    title: 'Other / Custom Business',
    tagline: 'Hybrid Store · Smart Counter Hub',
    highlights: 'Tailor-made setup for unique products, specialized services & hybrid brands.',
    image: growthCounterHubImg,
    moduleKey: 'vendor',
    intent: 'storefront',
  },
];

/**
 * STEP 02 — CREATOR STUDIO VERTICALS & MODULES (All Creator Tools in 9:16 Showcase)
 */
const CREATOR_VERTICALS: CreatorVerticalCard[] = [
  {
    id: 'creator-biolink',
    index: '01',
    group: 'engage',
    moduleTitle: 'Bio Link Hub & Direct vCard',
    brandExample: 'Filmmakers & Influencers',
    highlights: 'Bento social links, featured videos & 1-tap Save Contact.',
    image: creatorFilmmakerImg,
    moduleKey: 'biolink',
    intent: 'bio',
  },
  {
    id: 'creator-portfolio',
    index: '02',
    group: 'monetize',
    moduleTitle: 'Work Portfolio & Case Studies',
    brandExample: 'Designers & Agencies',
    highlights: 'Visual project showcases, client outcomes & inquiry triggers.',
    image: creatorPortfolioImg,
    moduleKey: 'portfolio',
    intent: 'portfolio',
  },
  {
    id: 'creator-digital',
    index: '03',
    group: 'monetize',
    moduleTitle: 'Digital PDFs, Notes & Presets',
    brandExample: 'Educators & Coaches',
    highlights: 'Sell ebooks, LUTs, templates & courses with instant UPI delivery.',
    image: creatorEducatorImg,
    moduleKey: 'digital',
    intent: 'digital_products',
  },
  {
    id: 'creator-calls',
    index: '04',
    group: 'monetize',
    moduleTitle: '1:1 Paid Consultations',
    brandExample: 'Mentors & Advisors',
    highlights: 'Time-slot calendar booking with direct UPI payments (0% PageBee commission).',
    image: creatorConsultationImg,
    moduleKey: 'bookings',
    intent: 'bookings',
  },
  {
    id: 'creator-events',
    index: '05',
    group: 'monetize',
    moduleTitle: 'Events, Workshops & Tickets',
    brandExample: 'Cohorts & Masterclasses',
    highlights: 'Seat capacity limits, ticket tiers & instant QR attendee passes.',
    image: creatorWorkshopImg,
    moduleKey: 'events',
    intent: 'events',
  },
  {
    id: 'creator-affiliate',
    index: '06',
    group: 'engage',
    moduleTitle: 'Affiliate Grid & #12 Reel Search',
    brandExample: 'Reels & YouTube Creators',
    highlights: 'Followers type #12 to jump straight to your curated gear or outfit.',
    image: growthReelSearchImg,
    moduleKey: 'affiliate',
    intent: 'affiliate',
  },
  {
    id: 'creator-quotes',
    index: '07',
    group: 'monetize',
    moduleTitle: 'Custom Quotes & Commissions',
    brandExample: 'Freelancers & Studios',
    highlights: 'Capture structured project briefs, send quotes & collect direct payment.',
    image: growthVipLeadsImg,
    moduleKey: 'bookings',
    intent: 'quotes',
  },
  {
    id: 'creator-reviews',
    index: '08',
    group: 'engage',
    moduleTitle: 'Voice/Video Reviews & Embed',
    brandExample: 'Coaches & Consultants',
    highlights: 'Collect 15s voice testimonials & embed on any external website.',
    image: growthVoiceReviewsImg,
    moduleKey: 'growth',
    intent: 'reviews',
  },
  {
    id: 'creator-growth',
    index: '09',
    group: 'engage',
    moduleTitle: 'VIP Club, Offers & Stamp Cards',
    brandExample: 'Community & Brand Creators',
    highlights: 'Capture WhatsApp VIP leads, issue digital passes & reward regulars.',
    image: growthStampCardImg,
    moduleKey: 'growth',
    intent: 'stamp_card',
  },
];

interface VerticalShowcaseCarouselProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onSelectModule?: (mod: InteractiveModuleKey) => void;
}

export const VerticalShowcaseCarousel: React.FC<VerticalShowcaseCarouselProps> = ({
  onOpenAuth,
  onSelectModule,
}) => {
  const [vendorFilter, setVendorFilter] = useState<
    'all' | 'retail_food' | 'bookings_stays' | 'services_agencies'
  >('all');
  const [vendorPaused, setVendorPaused] = useState(false);

  const [creatorFilter, setCreatorFilter] = useState<'all' | 'monetize' | 'engage'>('all');
  const [creatorPaused, setCreatorPaused] = useState(false);

  const filteredVendors =
    vendorFilter === 'all'
      ? VENDOR_VERTICALS
      : VENDOR_VERTICALS.filter((v) => v.group === vendorFilter);

  const filteredCreators =
    creatorFilter === 'all'
      ? CREATOR_VERTICALS
      : CREATOR_VERTICALS.filter((c) => c.group === creatorFilter);

  const vendorTrack = [...filteredVendors, ...filteredVendors];
  const creatorTrack = [...filteredCreators, ...filteredCreators];

  const handleCardLaunch = (moduleKey: InteractiveModuleKey, intent: string) => {
    if (onSelectModule) {
      onSelectModule(moduleKey);
    }
    onOpenAuth('signup', intent);
  };

  return (
    <div id="vertical-showcase" className="scroll-mt-24">
      <style>{`
        @keyframes pagebeeMarqueeLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes pagebeeMarqueeRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .pagebee-vendor-marquee {
          display: flex;
          width: max-content;
          animation: pagebeeMarqueeLeft 58s linear infinite;
          will-change: transform;
        }
        .pagebee-creator-marquee {
          display: flex;
          width: max-content;
          animation: pagebeeMarqueeRight 42s linear infinite;
          will-change: transform;
        }
        .pagebee-marquee-wrap:hover .pagebee-vendor-marquee,
        .pagebee-marquee-wrap:hover .pagebee-creator-marquee {
          animation-play-state: paused;
        }
        .pagebee-marquee-paused {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .pagebee-vendor-marquee,
          .pagebee-creator-marquee {
            animation: none !important;
          }
        }
      `}</style>

      {/* ====================================================================
          STEP 01 — ALL 17 VENDOR BUSINESS VERTICALS (9:16 VERTICAL SLIDER)
         ==================================================================== */}
      <section className="w-full py-20 sm:py-24 bg-[#FFFFFF] border-b border-[#E2ECE5] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
                Step 01 · Local Vendors &amp; Stores · 17 Verticals Available
              </p>
              <h2
                className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.06]"
                style={{ textWrap: 'balance' }}
              >
                Every local store vertical,{' '}
                <span className="text-[#14532D]">
                  auto-tailored.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Pick from 17 ready-made business verticals — from Grocery, Bakery, and Fashion to Clinics, Resorts, Vehicle Rentals, and Real Estate. Modules and item fields adapt automatically.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Interactive Vertical Group Filter */}
              <div className="inline-flex items-center p-1 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] overflow-x-auto max-w-full">
                {(
                  [
                    { id: 'all', label: 'All 17 Verticals' },
                    { id: 'retail_food', label: 'Retail & Food (8)' },
                    { id: 'bookings_stays', label: 'Bookings & Stays (5)' },
                    { id: 'services_agencies', label: 'Services & Courses (4)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setVendorFilter(tab.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      vendorFilter === tab.id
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
                onClick={() => setVendorPaused((p) => !p)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-[#DCE8DF] hover:bg-[#F6FAF7] text-xs font-bold text-[#0F172A] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {vendorPaused ? (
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

        {/* Continuous 9:16 Portrait Slider for All 17 Vendor Verticals */}
        <div className="pagebee-marquee-wrap relative w-full overflow-hidden py-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-white to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-white to-transparent z-10"
          />

          <div
            className={`pagebee-vendor-marquee gap-5 px-4 ${
              vendorPaused ? 'pagebee-marquee-paused' : ''
            }`}
          >
            {vendorTrack.map((card, idx) => (
              <button
                key={`${card.id}-${idx}`}
                type="button"
                onClick={() => handleCardLaunch(card.moduleKey, card.intent)}
                className="group relative aspect-[9/16] w-[215px] sm:w-[240px] rounded-[22px] overflow-hidden shadow-lg shadow-slate-900/10 border border-[#DCE8DF] bg-[#0F172A] shrink-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14532D]"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />

                {/* High-contrast dark gradient scrim for crisp WCAG AA legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

                {/* Top Clean Unboxed Editorial Metadata */}
                <div className="absolute top-3.5 left-4 right-3.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wide text-white/95 tabular-nums drop-shadow">
                    {card.index} · Vendor OS
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Editorial Bottom Copy */}
                <div className="absolute bottom-0 inset-x-0 p-4 space-y-1.5">
                  <p className="text-[11px] font-semibold text-emerald-200 leading-snug">
                    {card.tagline}
                  </p>
                  <h3 className="text-lg font-['Plus_Jakarta_Sans',sans-serif] font-extrabold text-white tracking-[-0.02em] leading-tight">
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

        {/* Clean Unboxed 17-Vertical Index Strip */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mt-8">
          <div className="pt-6 border-t border-[#E2ECE5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#475569] leading-relaxed max-w-4xl">
              <span className="font-bold text-[#0F172A]">All 17 verticals included:</span>{' '}
              {VENDOR_VERTICALS.map((v) => v.title).join(' · ')}
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('signup', 'storefront')}
              className="text-xs font-extrabold text-[#14532D] hover:text-[#166534] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Launch Your Vertical Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ====================================================================
          STEP 02 — CREATOR STUDIO VERTICALS & MODULES (9:16 VERTICAL SLIDER)
         ==================================================================== */}
      <section
        id="creator-showcase"
        className="w-full scroll-mt-24 py-20 sm:py-24 bg-[#F6FAF7] border-b border-[#E2ECE5] overflow-hidden"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
                Step 02 · Creator Studio · 9 Dedicated Creator Modules
              </p>
              <h2
                className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold tracking-[-0.035em] text-[#0F172A] leading-[1.06]"
                style={{ textWrap: 'balance' }}
              >
                Built for creators who{' '}
                <span className="text-[#14532D]">
                  sell directly.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                From your Bio Link Hub, Portfolio, and Digital PDFs to 1:1 Paid Calls, Ticketed Workshops, #12 Reel Code Affiliate Search, and Voice Reviews — keep 100% of every rupee via direct UPI.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#DCE8DF]">
                {(
                  [
                    { id: 'all', label: 'All Creator Tools (9)' },
                    { id: 'monetize', label: 'Sell & Book (5)' },
                    { id: 'engage', label: 'Grow & Capture (4)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCreatorFilter(tab.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      creatorFilter === tab.id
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
                onClick={() => setCreatorPaused((p) => !p)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-[#DCE8DF] hover:bg-[#EDF7F0] text-xs font-bold text-[#0F172A] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {creatorPaused ? (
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

        {/* Continuous Reverse-Direction 9:16 Portrait Slider for Creators */}
        <div className="pagebee-marquee-wrap relative w-full overflow-hidden py-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#F6FAF7] to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#F6FAF7] to-transparent z-10"
          />

          <div
            className={`pagebee-creator-marquee gap-5 px-4 ${
              creatorPaused ? 'pagebee-marquee-paused' : ''
            }`}
          >
            {creatorTrack.map((card, idx) => (
              <button
                key={`${card.id}-${idx}`}
                type="button"
                onClick={() => handleCardLaunch(card.moduleKey, card.intent)}
                className="group relative aspect-[9/16] w-[215px] sm:w-[240px] rounded-[22px] overflow-hidden shadow-lg shadow-slate-900/10 border border-[#DCE8DF] bg-[#0F172A] shrink-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14532D]"
              >
                <img
                  src={card.image}
                  alt={`${card.moduleTitle} — ${card.brandExample}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

                <div className="absolute top-3.5 left-4 right-3.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wide text-white/95 tabular-nums drop-shadow">
                    {card.index} · Creator Studio
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div className="absolute bottom-0 inset-x-0 p-4 space-y-1.5">
                  <p className="text-[11px] font-semibold text-emerald-200 leading-snug">
                    {card.brandExample}
                  </p>
                  <h3 className="text-lg font-['Plus_Jakarta_Sans',sans-serif] font-extrabold text-white tracking-[-0.02em] leading-tight">
                    {card.moduleTitle}
                  </h3>
                  <p className="text-xs text-white/85 font-medium leading-snug line-clamp-2">
                    {card.highlights}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
