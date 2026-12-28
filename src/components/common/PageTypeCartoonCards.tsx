import React from 'react';
import type { InteractiveModuleKey } from '../landing/sections/FannedPhoneShowcaseSection';
import type { MarketPresetId } from '../../utils/marketPresets';

import creatorScene from '../../assets/images/role_creator_scene.webp';
import shopScene from '../../assets/images/role_shop_scene.webp';
import freelancerScene from '../../assets/images/role_freelancer_scene.webp';
import coachScene from '../../assets/images/role_coach_scene.webp';
import educatorScene from '../../assets/images/role_educator_scene.webp';
import salonScene from '../../assets/images/role_salon_scene.webp';
import restaurantScene from '../../assets/images/role_restaurant_scene.webp';
import weddingScene from '../../assets/images/role_wedding_scene.webp';
import realestateScene from '../../assets/images/role_realestate_scene.webp';
import printingScene from '../../assets/images/role_printing_scene.webp';
import leaderScene from '../../assets/images/role_leader_scene.webp';
import eventsScene from '../../assets/images/role_events_scene.webp';
import affiliateScene from '../../assets/images/role_affiliate_scene_1798449667550.jpg';
import reelfinderScene from '../../assets/images/role_reelfinder_scene_1798449668657.jpg';
import offersScene from '../../assets/images/role_offers_scene_1798449670404.jpg';
import stampScene from '../../assets/images/role_stamp_scene_1798449671674.jpg';
import reviewsScene from '../../assets/images/role_reviews_scene_1798449671663.jpg';
import formScene from '../../assets/images/role_form_scene_1798449671923.jpg';

export type PageModuleCategoryFilter = 'all' | 'creators' | 'shops_food' | 'events_local';

export interface PageModuleCardItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  previewPath: string;
  intent: string;
  marketPresetId?: MarketPresetId;
  moduleKey: InteractiveModuleKey;
  category: Exclude<PageModuleCategoryFilter, 'all'>;
  pastelBg: string;
  pastelBorder: string;
  imageSrc: string;
  imageAlt: string;
}

export const PAGE_MODULE_FILTER_TABS: {
  id: PageModuleCategoryFilter;
  label: string;
}[] = [
  { id: 'all', label: 'All 18' },
  { id: 'creators', label: 'Creators' },
  { id: 'shops_food', label: 'Shops & Food' },
  { id: 'events_local', label: 'Events & Local' },
];

export const PAGE_MODULE_CARDS: PageModuleCardItem[] = [
  {
    id: 'creator',
    slug: 'creator',
    title: 'Creator & Influencer',
    subtitle: 'Bio links, brand collabs & #Reel code search',
    previewPath: 'pagebee.in/creator',
    intent: 'bio',
    moduleKey: 'biolink',
    category: 'creators',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: creatorScene,
    imageAlt:
      '2D cartoon studio scene of a creator with bio-link hub, #Reel search, blog, store, hearts, camera setup, and downloadable PDF cards',
  },
  {
    id: 'shop',
    slug: 'shop',
    title: 'Shop & D2C Brand',
    subtitle: 'WhatsApp catalog, cart & zero-fee orders',
    previewPath: 'pagebee.in/shop',
    intent: 'storefront',
    moduleKey: 'vendor',
    category: 'shops_food',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: shopScene,
    imageAlt:
      '2D cartoon boutique retail shop scene with owner, product shelves, branded bag, counter QR checkout standee, mobile cart, and packed boxes',
  },
  {
    id: 'freelancer',
    slug: 'freelancer',
    title: 'Freelancer & Agency',
    subtitle: 'Curated portfolio, case studies & quotes',
    previewPath: 'pagebee.in/freelancer',
    intent: 'portfolio',
    moduleKey: 'portfolio',
    category: 'creators',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: freelancerScene,
    imageAlt:
      '2D cartoon agency studio scene with designer on laptop, portfolio cards, website mockups, color palette, and project quote clipboard',
  },
  {
    id: 'coach',
    slug: 'coach',
    title: 'Coach & Consultant',
    subtitle: '1:1 calendar slots, call links & instant bookings',
    previewPath: 'pagebee.in/coach',
    intent: 'bookings',
    moduleKey: 'bookings',
    category: 'creators',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: coachScene,
    imageAlt:
      '2D cartoon consulting office scene with coach on video call, 1:1 booking calendar slots, session timer, and consultation notes',
  },
  {
    id: 'educator',
    slug: 'educator',
    title: 'Educator & Tutor',
    subtitle: 'Study notes PDFs, batches & student leads',
    previewPath: 'pagebee.in/educator',
    intent: 'coaching',
    marketPresetId: 'college_coaching_teacher',
    moduleKey: 'digital',
    category: 'creators',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: educatorScene,
    imageAlt:
      '2D cartoon study studio scene with educator, chalkboard, textbooks, tablet study notes PDFs, batch schedule, and student lead form',
  },
  {
    id: 'salon',
    slug: 'salon',
    title: 'Salon & Beauty Studio',
    subtitle: 'Digital rate card, passes & appointment slots',
    previewPath: 'pagebee.in/salon',
    intent: 'rate_card',
    moduleKey: 'bookings',
    category: 'shops_food',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: salonScene,
    imageAlt:
      '2D cartoon beauty salon interior with stylist, illuminated mirror, rate card menu, loyalty stamp offer, and appointment booking clock',
  },
  {
    id: 'restaurant',
    slug: 'restaurant',
    title: 'Restaurant & Cafe',
    subtitle: 'Table QR menu, veg tags & quick table orders',
    previewPath: 'pagebee.in/restaurant',
    intent: 'restaurant',
    marketPresetId: 'hotel_restaurant_dhaba',
    moduleKey: 'vendor',
    category: 'shops_food',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: restaurantScene,
    imageAlt:
      '2D cartoon cafe interior with chef holding cloche, QR menu table standee, plated dish, coffee cup, and takeaway order bag',
  },
  {
    id: 'wedding',
    slug: 'wedding',
    title: 'Wedding & Invites',
    subtitle: 'Digital invite card, venue map pin & free RSVP',
    previewPath: 'pagebee.in/wedding',
    intent: 'wedding',
    marketPresetId: 'weddings_functions',
    moduleKey: 'events',
    category: 'events_local',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: weddingScene,
    imageAlt:
      '2D cartoon Indian wedding mandap courtyard scene with couple holding digital invite card, venue map pin, and RSVP envelope',
  },
  {
    id: 'realestate',
    slug: 'realestate',
    title: 'Real Estate & Builders',
    subtitle: 'Property specs, gallery & site-visit inquiries',
    previewPath: 'pagebee.in/realestate',
    intent: 'real_estate',
    marketPresetId: 'real_estate',
    moduleKey: 'vendor',
    category: 'events_local',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: realestateScene,
    imageAlt:
      '2D cartoon residential skyline balcony scene with property advisor, house key, blueprint, photo gallery, floorplan specs, and site-visit booking',
  },
  {
    id: 'printing',
    slug: 'printing',
    title: 'Printing & Gift Studio',
    subtitle: 'Custom print packages, samples & quote capture',
    previewPath: 'pagebee.in/printing',
    intent: 'printing_agency',
    marketPresetId: 'printing_agency',
    moduleKey: 'portfolio',
    category: 'events_local',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: printingScene,
    imageAlt:
      '2D cartoon printing and gift studio workshop with designer holding swatches and gift box beside mug, tote bag, and custom quote pad',
  },
  {
    id: 'leader',
    slug: 'leader',
    title: 'Leader, NGO & Trust',
    subtitle: 'Verified civic hub, seva updates & grievance box',
    previewPath: 'pagebee.in/leader',
    intent: 'leader_trust',
    marketPresetId: 'local_leader_trust_temple',
    moduleKey: 'biolink',
    category: 'events_local',
    pastelBg: '#FFFBEB',
    pastelBorder: '#FDE68A',
    imageSrc: leaderScene,
    imageAlt:
      '2D cartoon civic courtyard scene with welcoming leader doing namaste beside verified badge, public notice board, seva box, and feedback box',
  },
  {
    id: 'events',
    slug: 'events',
    title: 'Events & Workshops',
    subtitle: 'Live show schedule, seat booking & QR passes',
    previewPath: 'pagebee.in/events',
    intent: 'events',
    moduleKey: 'events',
    category: 'events_local',
    pastelBg: '#F0FDF4',
    pastelBorder: '#BBF7D0',
    imageSrc: eventsScene,
    imageAlt:
      '2D cartoon live auditorium stage scene with host on microphone, interactive seating chart, event schedule, and QR entry pass ticket',
  },
  // ── 6 ADDITIONAL MODULE 2D CARTOON SCENE CARDS (#13–18) ──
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
      '2D cartoon fashion and tech creator studio scene with curated product cards, price tags, and Shop Link buttons',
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
      '2D cartoon creator studio scene with smartphone playing a vertical Reel and #12 search bar popping out the exact outfit card',
  },
  {
    id: 'offers',
    slug: 'offers',
    title: 'Offer & Discount Coupons',
    subtitle: 'Golden discount passes & counter coupon redemptions',
    previewPath: 'pagebee.in/offers',
    intent: 'offers',
    moduleKey: 'growth',
    category: 'shops_food',
    pastelBg: '#EFF6FF',
    pastelBorder: '#BFDBFE',
    imageSrc: offersScene,
    imageAlt:
      '2D cartoon boutique store counter scene with happy shopper holding a golden ₹200 OFF festive coupon pass beside counter QR standee',
  },
  {
    id: 'stamp',
    slug: 'stamp',
    title: 'Loyalty Stamp Card & Counter QR',
    subtitle: '5+1 Free reward stamp cards beside a counter QR standee',
    previewPath: 'pagebee.in/stamp',
    intent: 'stamp_card',
    moduleKey: 'stamp',
    category: 'shops_food',
    pastelBg: '#FDF2F8',
    pastelBorder: '#FBCFE8',
    imageSrc: stampScene,
    imageAlt:
      '2D cartoon cafe interior scene with barista stamping a 5+1 Free loyalty stamp card beside a Scan & Pay counter QR standee',
  },
  {
    id: 'reviews',
    slug: 'reviews',
    title: 'Voice & Video Reviews Hub',
    subtitle: 'Collect 5-star ratings, voice notes & customer video trust',
    previewPath: 'pagebee.in/reviews',
    intent: 'reviews',
    moduleKey: 'vendor',
    category: 'shops_food',
    pastelBg: '#F5F3FF',
    pastelBorder: '#DDD6FE',
    imageSrc: reviewsScene,
    imageAlt:
      '2D cartoon studio lounge scene with happy customer speaking into microphone with 5 golden stars, waveform speech bubbles, and 4.9 verified review card',
  },
  {
    id: 'form',
    slug: 'form',
    title: 'Custom Enquiry & Collab Forms',
    subtitle: 'Intake forms sending instant WhatsApp leads to your CRM',
    previewPath: 'pagebee.in/form',
    intent: 'forms',
    moduleKey: 'vendor',
    category: 'events_local',
    pastelBg: '#ECFEFF',
    pastelBorder: '#A5F3FC',
    imageSrc: formScene,
    imageAlt:
      '2D cartoon creative office scene with owner holding intake clipboard connecting form leads to WhatsApp notification and CRM inbox monitor',
  },
];

export const PageModuleCartoonVisual: React.FC<{
  card: PageModuleCardItem;
  imgFailed?: boolean;
  onImageError?: () => void;
}> = ({ card, imgFailed = false, onImageError }) => {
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
