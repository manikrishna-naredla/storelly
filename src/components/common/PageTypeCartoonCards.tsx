import React, { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { BusinessType } from '../../types';
import type { InteractiveModuleKey } from '../landing/sections/FannedPhoneShowcaseSection';
import type { MarketPresetId } from '../../utils/marketPresets';

// Full-scene rich 2D clipart illustrations (1 cohesive image = 1 clear module/vertical)
import biolinkScene from '../../assets/images/clipart_biolink_studio_1798545764425.jpg';
import foodGroceryScene from '../../assets/images/clipart_food_grocery_1798545762096.jpg';
import roomsHotelScene from '../../assets/images/clipart_rooms_hotel_1798545764434.jpg';
import carRentalScene from '../../assets/images/clipart_car_rental_1798545762802.jpg';
import electronicsShopScene from '../../assets/images/clipart_electronics_shop_1798545764483.jpg';
import reviewsScene from '../../assets/images/clipart_reviews_hub_v2_1798545764240.jpg';

import portfolioScene from '../../assets/images/module_portfolio_scene_1798544451703.jpg';
import digitalPdfsScene from '../../assets/images/module_digital_pdfs_scene_1798544452643.jpg';
import ratecardScene from '../../assets/images/module_ratecard_scene_1798544451599.jpg';
import counterHubScene from '../../assets/images/module_counter_hub_scene_1798544454453.jpg';
import vipClubScene from '../../assets/images/module_vip_club_scene_1798544454654.jpg';

import shopScene from '../../assets/images/role_shop_scene.webp';
import coachScene from '../../assets/images/role_coach_scene.webp';
import restaurantScene from '../../assets/images/role_restaurant_scene.webp';
import weddingScene from '../../assets/images/role_wedding_scene.webp';
import realestateScene from '../../assets/images/role_realestate_scene.webp';
import printingScene from '../../assets/images/role_printing_scene.webp';
import leaderScene from '../../assets/images/role_leader_scene.webp';
import eventsScene from '../../assets/images/role_events_scene.webp';
import salonScene from '../../assets/images/role_salon_scene.webp';
import educatorScene from '../../assets/images/role_educator_scene.webp';
import freelancerScene from '../../assets/images/role_freelancer_scene.webp';
import affiliateScene from '../../assets/images/role_affiliate_scene_1798449667550.jpg';
import reelfinderScene from '../../assets/images/role_reelfinder_scene_1798449668657.jpg';
import offersScene from '../../assets/images/role_offers_scene_1798449670404.jpg';
import stampScene from '../../assets/images/role_stamp_scene_1798449671674.jpg';
import formScene from '../../assets/images/role_form_scene_1798449671923.jpg';

export type PageModuleCategoryFilter =
  | 'all'
  | 'creators'
  | 'commerce_growth'
  | 'industries';

export interface PageModuleSubOption {
  id: string;
  label: string;
  description: string;
  badge: string;
  intent: string;
  verticalType?: BusinessType;
  marketPresetId?: MarketPresetId;
  moduleKey: InteractiveModuleKey;
  slugSuggestion: string;
}

export interface PageModuleCardItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  previewPath: string;
  intent: string;
  verticalType?: BusinessType;
  marketPresetId?: MarketPresetId;
  moduleKey: InteractiveModuleKey;
  category: Exclude<PageModuleCategoryFilter, 'all'>;
  pastelBg: string;
  pastelBorder: string;
  imageSrc?: string;
  imageAlt: string;
  svgVariant?: 'passes';
  subOptions?: PageModuleSubOption[];
}

export const PAGE_MODULE_FILTER_TABS: {
  id: PageModuleCategoryFilter;
  label: string;
}[] = [
  { id: 'all', label: 'All 28 Modules & Types' },
  { id: 'creators', label: 'Creator & Booking' },
  { id: 'commerce_growth', label: 'Store & Growth' },
  { id: 'industries', label: 'Business Categories' },
];

export const PAGE_MODULE_CARDS: PageModuleCardItem[] = [
  // ── ROW 1: CORE CREATOR & STOREFRONT MODULES ──
  {
    id: 'bio',
    slug: 'bio',
    title: 'Bio Links Hub',
    subtitle: 'Stack all your social, YouTube & WhatsApp buttons cleanly',
    previewPath: 'pagebee.in/bio',
    intent: 'bio',
    moduleKey: 'biolink',
    category: 'creators',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: biolinkScene,
    imageAlt:
      '2D cartoon illustration of a creator inside a cozy sunlit studio holding a smartphone Link-in-Bio hub',
  },
  {
    id: 'storefront',
    slug: 'shop',
    title: 'Online Product Store',
    subtitle: 'WhatsApp cart store for Retail, Fashion, Jewellery & Home Decor',
    previewPath: 'pagebee.in/shop',
    intent: 'storefront',
    verticalType: 'retail',
    moduleKey: 'vendor',
    category: 'commerce_growth',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: shopScene,
    imageAlt:
      '2D cartoon boutique retail shop scene with shelves, shopping bag, and mobile cart checkout',
    subOptions: [
      {
        id: 'store_retail',
        label: 'Retail & D2C Product Store',
        description: 'Catalog with cart checkout & direct WhatsApp orders for any shop.',
        badge: 'Most Popular',
        intent: 'storefront',
        verticalType: 'retail',
        moduleKey: 'vendor',
        slugSuggestion: 'my-store',
      },
      {
        id: 'store_fashion',
        label: 'Fashion, Apparel & Boutique',
        description: 'Showcase clothing, ethnic wear & collections with size/color options.',
        badge: 'Boutique',
        intent: 'storefront',
        verticalType: 'fashion',
        moduleKey: 'vendor',
        slugSuggestion: 'boutique',
      },
      {
        id: 'store_jewellery',
        label: 'Jewellery & Luxury Studio',
        description: 'Display gold, silver & artificial ornaments with inquiry or cart checkout.',
        badge: 'Showcase',
        intent: 'storefront',
        verticalType: 'jewellery',
        moduleKey: 'vendor',
        slugSuggestion: 'jewellery',
      },
      {
        id: 'store_furniture',
        label: 'Furniture, Home Decor & Gifts',
        description: 'Showcase home furnishings & custom craft orders cleanly.',
        badge: 'Home & Living',
        intent: 'storefront',
        verticalType: 'furniture',
        moduleKey: 'vendor',
        slugSuggestion: 'home-decor',
      },
    ],
  },
  {
    id: 'portfolio',
    slug: 'portfolio',
    title: 'Work Portfolio',
    subtitle: 'Visual project gallery, case studies & client showcase',
    previewPath: 'pagebee.in/portfolio',
    intent: 'portfolio',
    moduleKey: 'portfolio',
    category: 'creators',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: portfolioScene,
    imageAlt:
      '2D cartoon illustration of a designer displaying clean project portfolio showcase cards',
  },
  {
    id: 'bookings',
    slug: 'bookings',
    title: '1:1 Bookings & Slots',
    subtitle: 'Calendar availability, call duration & appointment booking',
    previewPath: 'pagebee.in/bookings',
    intent: 'bookings',
    moduleKey: 'bookings',
    category: 'creators',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: coachScene,
    imageAlt:
      '2D cartoon illustration of an advisor on a video consultation beside a 1:1 booking calendar',
  },

  // ── ROW 2: DEDICATED BUSINESS VERTICALS (FOOD/GROCERY, DINING, ROOMS, CAR RENTAL) ──
  {
    id: 'food_grocery',
    slug: 'fresh-mart',
    title: 'Food, Grocery, Milk & Ghee Store',
    subtitle: 'Sell fresh milk, pure ghee, groceries, pickles, sweets & bakery via WhatsApp',
    previewPath: 'pagebee.in/fresh-mart',
    intent: 'storefront',
    verticalType: 'grocery',
    moduleKey: 'vendor',
    category: 'industries',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: foodGroceryScene,
    imageAlt:
      '2D cartoon Indian grocery and food shop stocked with milk bottles, pure ghee jars, mango pickles, sweets, and fresh produce',
    subOptions: [
      {
        id: 'food_grocery_dairy',
        label: 'Grocery, Milk, Pure Ghee & Daily Essentials',
        description:
          'Weight/pack pricing (Kg, g, Litre) for dairy, pure ghee, kirana & daily home delivery.',
        badge: 'Grocery & Dairy',
        intent: 'storefront',
        verticalType: 'grocery',
        moduleKey: 'vendor',
        slugSuggestion: 'fresh-mart',
      },
      {
        id: 'food_bakery_pickles',
        label: 'Food, Pickles, Sweets & Bakery Store',
        description:
          'Sell homemade pickles, traditional sweets, cakes & packaged food with WhatsApp checkout.',
        badge: 'Food Store',
        intent: 'storefront',
        verticalType: 'bakery',
        moduleKey: 'vendor',
        slugSuggestion: 'food-store',
      },
    ],
  },
  {
    id: 'food_dining',
    slug: 'cafe-menu',
    title: 'Restaurant, Cafe & Dhaba Menu',
    subtitle: 'Visual dine-in food menu with Veg/Non-Veg tags & Table QR ordering',
    previewPath: 'pagebee.in/cafe-menu',
    intent: 'restaurant',
    verticalType: 'restaurant',
    marketPresetId: 'hotel_restaurant_dhaba',
    moduleKey: 'vendor',
    category: 'industries',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: restaurantScene,
    imageAlt:
      '2D cartoon restaurant and cafe scene with chef, dish cloche, and table QR menu standee',
  },
  {
    id: 'rooms_stays',
    slug: 'rooms',
    title: 'Hotel, Rooms & Stays Booking',
    subtitle: 'Showcase deluxe rooms, check-in/out dates, guest capacity & stay bookings',
    previewPath: 'pagebee.in/rooms',
    intent: 'storefront',
    verticalType: 'hotel',
    moduleKey: 'bookings',
    category: 'industries',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: roomsHotelScene,
    imageAlt:
      '2D cartoon boutique hotel lobby and suite terrace with welcoming host and Rooms and Stays booking card',
  },
  {
    id: 'car_rental',
    slug: 'rentals',
    title: 'Car & Bike Rental',
    subtitle: 'Fleet catalog with per-day rates, fuel/seats specs & vehicle bookings',
    previewPath: 'pagebee.in/rentals',
    intent: 'storefront',
    verticalType: 'rental',
    moduleKey: 'bookings',
    category: 'industries',
    pastelBg: '#ECFEFF',
    pastelBorder: '#A5F3FC',
    imageSrc: carRentalScene,
    imageAlt:
      '2D cartoon coastal car and bike rental showroom with teal SUV, scooter, host holding keys, and rental rate board',
  },

  // ── ROW 3: ELECTRONICS, DIGITAL PDFs, QUOTES & RATE CARD ──
  {
    id: 'electronics',
    slug: 'electronics',
    title: 'Electronics & Mobiles Store',
    subtitle: 'Phones, audio, laptops, accessories & warranty specs with WhatsApp orders',
    previewPath: 'pagebee.in/electronics',
    intent: 'storefront',
    verticalType: 'electronics',
    moduleKey: 'vendor',
    category: 'industries',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: electronicsShopScene,
    imageAlt:
      '2D cartoon electronics and mobile store interior with lit gadget shelves and shopkeeper at counter',
  },
  {
    id: 'digital_products',
    slug: 'pdfs',
    title: 'Digital PDFs & Courses',
    subtitle: 'Sell or share study PDFs, templates & instant downloads',
    previewPath: 'pagebee.in/pdfs',
    intent: 'digital_products',
    moduleKey: 'digital',
    category: 'creators',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: digitalPdfsScene,
    imageAlt:
      '2D cartoon illustration of an author in a library holding a digital Study Guide PDF download card',
  },
  {
    id: 'quotes',
    slug: 'quotes',
    title: 'Custom Quotes & Proposals',
    subtitle: 'Accept client briefs & send itemized custom project quotes',
    previewPath: 'pagebee.in/quotes',
    intent: 'quotes',
    moduleKey: 'portfolio',
    category: 'creators',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: freelancerScene,
    imageAlt:
      '2D cartoon studio desk scene with designer preparing a Project Quote proposal clipboard',
  },
  {
    id: 'rate_card',
    slug: 'rates',
    title: 'QR Rate Card & Price List',
    subtitle: 'Clean scannable service menu with direct WhatsApp enquiry',
    previewPath: 'pagebee.in/rates',
    intent: 'rate_card',
    moduleKey: 'vendor',
    category: 'commerce_growth',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: ratecardScene,
    imageAlt:
      '2D cartoon illustration of a business owner holding a Service Rate Card price menu',
  },

  // ── ROW 4: EVENTS, AFFILIATE, REEL FINDER & OFFERS ──
  {
    id: 'events',
    slug: 'events',
    title: 'Events & QR Tickets',
    subtitle: 'Workshops, live schedules, seat booking & QR entry passes',
    previewPath: 'pagebee.in/events',
    intent: 'events',
    moduleKey: 'events',
    category: 'creators',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: eventsScene,
    imageAlt:
      '2D cartoon live stage workshop scene with event schedule and QR entry pass ticket',
  },
  {
    id: 'affiliate',
    slug: 'affiliate',
    title: 'Affiliate & Shop-the-Look',
    subtitle: 'Curated picks, price tags & glowing Shop Link cards',
    previewPath: 'pagebee.in/affiliate',
    intent: 'affiliate',
    moduleKey: 'affiliate',
    category: 'creators',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: affiliateScene,
    imageAlt:
      '2D cartoon creator studio scene with curated affiliate product cards and Shop Link buttons',
  },
  {
    id: 'reelfinder',
    slug: 'reelfinder',
    title: 'Reel Code #12 Finder',
    subtitle: 'Search #12 from viral Reels to open the exact item link',
    previewPath: 'pagebee.in/reelfinder',
    intent: 'reel_finder',
    moduleKey: 'growth',
    category: 'creators',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: reelfinderScene,
    imageAlt:
      '2D cartoon creator studio scene with smartphone playing a Reel and #12 search bar',
  },
  {
    id: 'offers',
    slug: 'offers',
    title: 'Offer & Discount Coupons',
    subtitle: 'Golden discount passes & billing-counter coupon claims',
    previewPath: 'pagebee.in/offers',
    intent: 'offers',
    moduleKey: 'growth',
    category: 'commerce_growth',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: offersScene,
    imageAlt:
      '2D cartoon store counter scene with shopper holding a ₹200 OFF festive coupon pass',
  },

  // ── ROW 5: STAMP CARD, COUNTER HUB, MEMBERSHIP PASSES & VIP CLUB ──
  {
    id: 'stamp',
    slug: 'stamp',
    title: 'Loyalty Stamp Card',
    subtitle: '5+1 Free repeat-visit reward cards with counter QR',
    previewPath: 'pagebee.in/stamp',
    intent: 'stamp_card',
    moduleKey: 'stamp',
    category: 'commerce_growth',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: stampScene,
    imageAlt:
      '2D cartoon cafe counter scene with barista stamping a 5+1 Free loyalty stamp card',
  },
  {
    id: 'counter_hub',
    slug: 'counter',
    title: '1-Scan Counter Hub',
    subtitle: 'One desk QR connecting menu, offers, reviews & WhatsApp',
    previewPath: 'pagebee.in/counter',
    intent: 'counter_hub',
    moduleKey: 'growth',
    category: 'commerce_growth',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: counterHubScene,
    imageAlt:
      '2D cartoon illustration of a shopkeeper beside a tabletop Scan Counter QR standee',
  },
  {
    id: 'membership_passes',
    slug: 'passes',
    title: 'Membership Passes',
    subtitle: 'Visit packs & VIP QR check-in passes for salons, gyms & spas',
    previewPath: 'pagebee.in/passes',
    intent: 'membership_passes',
    moduleKey: 'growth',
    category: 'commerce_growth',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    svgVariant: 'passes',
    imageAlt:
      '2D cartoon club reception lounge with golden 10-Visit Membership Pass and QR check-in standee',
  },
  {
    id: 'vip_club',
    slug: 'vip',
    title: 'VIP WhatsApp Club',
    subtitle: 'Grow direct customer lists for festive drops & VIP deals',
    previewPath: 'pagebee.in/vip',
    intent: 'vip_club',
    moduleKey: 'growth',
    category: 'commerce_growth',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: vipClubScene,
    imageAlt:
      '2D cartoon illustration of a boutique owner holding a smartphone with VIP WhatsApp Club signup',
  },

  // ── ROW 6: REVIEWS HUB, FORMS, SALON/CLINIC & COACHING ──
  {
    id: 'reviews',
    slug: 'reviews',
    title: 'Voice, Video & Text Reviews Hub',
    subtitle: 'Collect 5-star text, voice & video reviews + embed styles (Grid/Carousel/Badge)',
    previewPath: 'pagebee.in/reviews',
    intent: 'reviews',
    moduleKey: 'vendor',
    category: 'commerce_growth',
    pastelBg: '#F5F3FF',
    pastelBorder: '#DDD6FE',
    imageSrc: reviewsScene,
    imageAlt:
      '2D cartoon studio lounge showing Text Review 4.9, Audio Voice Waveform, Video Testimonial, Layout Templates and Embed Code badge',
  },
  {
    id: 'form',
    slug: 'form',
    title: 'Enquiry & Collab Forms',
    subtitle: 'Intake forms sending instant WhatsApp leads to your inbox',
    previewPath: 'pagebee.in/form',
    intent: 'forms',
    moduleKey: 'vendor',
    category: 'commerce_growth',
    pastelBg: '#ECFEFF',
    pastelBorder: '#A5F3FC',
    imageSrc: formScene,
    imageAlt:
      '2D cartoon office scene connecting an intake form to WhatsApp lead notifications',
  },
  {
    id: 'salon',
    slug: 'salon',
    title: 'Salon, Clinic & Wellness',
    subtitle: 'Choose Service Rate Card, Appointments OR Visit Passes',
    previewPath: 'pagebee.in/salon',
    intent: 'rate_card',
    verticalType: 'salon',
    moduleKey: 'bookings',
    category: 'industries',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: salonScene,
    imageAlt:
      '2D cartoon beauty studio mirror, styling chair, and botanical salon scene with stylist',
    subOptions: [
      {
        id: 'salon_rate_card',
        label: 'Salon & Clinic Rate Card',
        description: 'Clean menu of treatments & prices with instant WhatsApp enquiry.',
        badge: 'Price Menu',
        intent: 'rate_card',
        verticalType: 'salon',
        moduleKey: 'vendor',
        slugSuggestion: 'salon-rates',
      },
      {
        id: 'salon_bookings',
        label: 'Salon 1:1 Appointment Bookings',
        description: 'Let clients book hair, skin, or spa time slots directly.',
        badge: 'Slot Calendar',
        intent: 'bookings',
        verticalType: 'salon',
        moduleKey: 'bookings',
        slugSuggestion: 'book-salon',
      },
      {
        id: 'clinic_bookings',
        label: 'Clinic & Doctor Consultation Booking',
        description: 'Medical appointments, consultation fees & department schedule.',
        badge: 'Healthcare',
        intent: 'bookings',
        verticalType: 'clinic',
        moduleKey: 'bookings',
        slugSuggestion: 'clinic-care',
      },
      {
        id: 'salon_passes',
        label: 'Visit & Membership Passes',
        description: 'Issue 5-visit or 10-visit prepaid QR check-in packs to regulars.',
        badge: 'Packages',
        intent: 'membership_passes',
        verticalType: 'salon',
        moduleKey: 'growth',
        slugSuggestion: 'salon-passes',
      },
    ],
  },
  {
    id: 'coaching',
    slug: 'coaching',
    title: 'Educator & Coaching',
    subtitle: 'Choose Study Notes & Leads, Paid PDFs OR 1:1 Mentoring',
    previewPath: 'pagebee.in/coaching',
    intent: 'coaching',
    marketPresetId: 'college_coaching_teacher',
    moduleKey: 'digital',
    category: 'industries',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: educatorScene,
    imageAlt:
      '2D cartoon classroom board and study desk scene for educators and coaching institutes',
    subOptions: [
      {
        id: 'coaching_notes',
        label: 'Coaching Notes & Student Lead Capture',
        description:
          'Share free study PDFs that unlock after collecting Student Name & WhatsApp.',
        badge: 'Lead Magnet',
        intent: 'coaching',
        verticalType: 'education',
        marketPresetId: 'college_coaching_teacher',
        moduleKey: 'digital',
        slugSuggestion: 'coaching-hub',
      },
      {
        id: 'coaching_paid_pdfs',
        label: 'Paid Study Guides & Course PDFs',
        description: 'Sell mock tests, revision booklets & eBooks straight from your page.',
        badge: 'Digital Store',
        intent: 'digital_products',
        verticalType: 'education',
        moduleKey: 'digital',
        slugSuggestion: 'study-pdfs',
      },
      {
        id: 'coaching_bookings',
        label: '1:1 Doubt & Mentorship Bookings',
        description: 'Book paid career counselling, demo classes or tutoring sessions.',
        badge: 'Calendar Slots',
        intent: 'bookings',
        verticalType: 'education',
        moduleKey: 'bookings',
        slugSuggestion: 'tutor-slots',
      },
    ],
  },

  // ── ROW 7: SPECIALIZED INDUSTRY PAGES ──
  {
    id: 'wedding',
    slug: 'wedding',
    title: 'Wedding & Invites',
    subtitle: 'Digital invite card, venue map pin & free guest RSVP',
    previewPath: 'pagebee.in/wedding',
    intent: 'wedding',
    marketPresetId: 'weddings_functions',
    moduleKey: 'events',
    category: 'industries',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: weddingScene,
    imageAlt:
      '2D cartoon Indian wedding mandap courtyard scene with couple holding Save the Date invite',
  },
  {
    id: 'realestate',
    slug: 'realestate',
    title: 'Real Estate & Builders',
    subtitle: 'Property specs, photo gallery & site-visit inquiries',
    previewPath: 'pagebee.in/realestate',
    intent: 'real_estate',
    marketPresetId: 'real_estate',
    moduleKey: 'vendor',
    category: 'industries',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: realestateScene,
    imageAlt:
      '2D cartoon residential skyline balcony scene with property advisor and house key',
  },
  {
    id: 'printing',
    slug: 'printing',
    title: 'Printing & Gift Studio',
    subtitle: 'Custom print packages, sample showcase & quote capture',
    previewPath: 'pagebee.in/printing',
    intent: 'printing_agency',
    marketPresetId: 'printing_agency',
    moduleKey: 'portfolio',
    category: 'industries',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: printingScene,
    imageAlt:
      '2D cartoon printing and gift studio workshop with designer holding color swatches and gift box',
  },
  {
    id: 'leader',
    slug: 'leader',
    title: 'Leader, NGO & Trust',
    subtitle: 'Verified civic hub, seva updates & community feedback',
    previewPath: 'pagebee.in/leader',
    intent: 'leader_trust',
    marketPresetId: 'local_leader_trust_temple',
    moduleKey: 'biolink',
    category: 'industries',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: leaderScene,
    imageAlt:
      '2D cartoon civic courtyard scene with welcoming leader and verified notice board',
  },
];

const SingleModuleVectorScene: React.FC<{
  variant: NonNullable<PageModuleCardItem['svgVariant']>;
}> = () => {
  // Rich full-room 2D reception lounge scene for Membership Passes (no flat empty backdrop)
  return (
    <svg
      viewBox="0 0 280 320"
      fill="none"
      className="w-full h-full"
      role="img"
      aria-label="Cozy studio reception lounge with 10-Visit Gold Membership Pass and QR check-in stand"
    >
      {/* Cozy studio room wall & warm wooden wainscoting */}
      <rect width="280" height="320" fill="#FFF7ED" />
      <rect x="0" y="0" width="280" height="225" fill="#FEF3C7" />
      {/* Sunlit Arched Window */}
      <path
        d="M84 190V76C84 45.1 109.1 20 140 20C170.9 20 196 45.1 196 76V190H84Z"
        fill="#E0F2FE"
        stroke="#0F172A"
        strokeWidth="3"
      />
      <path d="M140 20V190" stroke="#0F172A" strokeWidth="2.4" />
      <path d="M84 112H196" stroke="#0F172A" strokeWidth="2.4" />
      {/* Hanging Warm Pendant Lamps */}
      <line x1="48" y1="0" x2="48" y2="38" stroke="#0F172A" strokeWidth="2.5" />
      <path d="M28 54C28 42 68 42 68 54Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
      <circle cx="48" cy="57" r="5" fill="#FEF08A" />
      <line x1="232" y1="0" x2="232" y2="38" stroke="#0F172A" strokeWidth="2.5" />
      <path d="M212 54C212 42 252 42 252 54Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
      <circle cx="232" cy="57" r="5" fill="#FEF08A" />
      {/* Potted Tropical Plants */}
      <path d="M34 220C20 198 16 172 30 156C40 176 44 198 40 220Z" fill="#16A34A" stroke="#0F172A" strokeWidth="2.4" />
      <path d="M38 220C48 194 60 172 52 152C40 170 34 194 36 220Z" fill="#22C55E" stroke="#0F172A" strokeWidth="2.4" />
      <rect x="22" y="218" width="32" height="24" rx="5" fill="#B45309" stroke="#0F172A" strokeWidth="2.5" />
      <path d="M242 220C230 196 224 174 238 158C248 178 250 198 246 220Z" fill="#16A34A" stroke="#0F172A" strokeWidth="2.4" />
      <rect x="226" y="218" width="32" height="24" rx="5" fill="#B45309" stroke="#0F172A" strokeWidth="2.5" />
      {/* Reception Wooden Desk Counter */}
      <rect x="0" y="236" width="280" height="84" fill="#D97706" stroke="#0F172A" strokeWidth="3" />
      <rect x="0" y="236" width="280" height="16" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
      {/* Spotlight Golden Membership Pass Card */}
      <g transform="rotate(-3 140 156)">
        <rect
          x="32"
          y="74"
          width="216"
          height="168"
          rx="22"
          fill="#14532D"
          stroke="#0F172A"
          strokeWidth="3.5"
        />
        <rect x="48" y="90" width="102" height="22" rx="11" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
        <text
          x="99"
          y="105"
          textAnchor="middle"
          fill="#0F172A"
          fontFamily="Outfit, sans-serif"
          fontWeight="900"
          fontSize="10.5"
        >
          MEMBER PASS
        </text>
        <text
          x="48"
          y="142"
          fill="#FFFFFF"
          fontFamily="Outfit, sans-serif"
          fontWeight="800"
          fontSize="20"
        >
          10-VISIT GOLD
        </text>
        <text x="48" y="162" fill="#BBF7D0" fontFamily="sans-serif" fontWeight="700" fontSize="11.5">
          7 Visits Remaining
        </text>
        <rect x="48" y="180" width="112" height="12" rx="6" fill="#064E3B" stroke="#0F172A" strokeWidth="2" />
        <rect x="48" y="180" width="78" height="12" rx="6" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
        <rect x="176" y="156" width="54" height="54" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
        <rect x="184" y="164" width="15" height="15" rx="2" fill="#0F172A" />
        <rect x="207" y="164" width="15" height="15" rx="2" fill="#0F172A" />
        <rect x="184" y="187" width="15" height="15" rx="2" fill="#0F172A" />
        <rect x="207" y="187" width="10" height="10" rx="2" fill="#14532D" />
        <text x="203" y="226" textAnchor="middle" fill="#FDE68A" fontFamily="sans-serif" fontWeight="800" fontSize="9.5">
          SCAN CHECK-IN
        </text>
      </g>
    </svg>
  );
};

export const PageModuleCartoonVisual: React.FC<{
  card: PageModuleCardItem;
  imgFailed?: boolean;
  onImageError?: () => void;
}> = ({ card, imgFailed = false, onImageError }) => {
  if (card.svgVariant && (!card.imageSrc || imgFailed)) {
    return <SingleModuleVectorScene variant={card.svgVariant} />;
  }

  if (imgFailed || !card.imageSrc) {
    return (
      <div className="w-20 h-20 rounded-2xl bg-white/90 border border-[#DCE8DF] flex items-center justify-center font-['Outfit',sans-serif] font-extrabold text-2xl text-[#14532D] shadow-xs">
        {card.title.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={card.imageSrc}
      alt={card.imageAlt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={onImageError}
      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
};

export const PageModuleSubOptionModal: React.FC<{
  card: PageModuleCardItem | null;
  onClose: () => void;
  onSelectOption: (option: PageModuleSubOption, parentCard: PageModuleCardItem) => void;
}> = ({ card, onClose, onSelectOption }) => {
  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, onClose]);

  if (!card || !card.subOptions || card.subOptions.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pagebee-suboption-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl border border-[#DCE8DF] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-5 border-b flex items-center justify-between gap-4"
          style={{
            backgroundColor: card.pastelBg,
            borderColor: card.pastelBorder,
          }}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#14532D]">
              {card.title}
            </p>
            <h3
              id="pagebee-suboption-title"
              className="text-lg sm:text-xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] leading-tight mt-0.5"
            >
              Choose the exact page to set up
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close selector"
            className="w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-black/10 flex items-center justify-center text-slate-600 hover:text-slate-900 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          {card.subOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectOption(opt, card)}
              className="w-full text-left p-4 rounded-2xl border border-[#DCE8DF] hover:border-[#14532D] bg-[#F6FAF7]/55 hover:bg-[#F0FDF4] transition-all flex items-center justify-between gap-4 group cursor-pointer"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm sm:text-base font-['Outfit',sans-serif] font-extrabold text-[#0F172A] group-hover:text-[#14532D]">
                    {opt.label}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                    {opt.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {opt.description}
                </p>
              </div>
              <span className="w-8 h-8 rounded-full bg-white border border-[#DCE8DF] group-hover:bg-[#14532D] group-hover:border-[#14532D] text-[#14532D] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
