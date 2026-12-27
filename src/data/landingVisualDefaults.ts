import type { PlatformLandingVisualsConfig } from '../types/admin';

import heroPageBeeShowcaseImg from '../assets/images/hero_pagebee_showcase_1798270396102.jpg';
import personaCreatorsImg from '../assets/images/persona_creators_educators_1798270398499.jpg';
import personaShopsImg from '../assets/images/persona_shops_boutiques_1798270397837.jpg';
import personaWeddingsImg from '../assets/images/persona_weddings_realestate_1798270398245.jpg';
import personaLeadersImg from '../assets/images/persona_leaders_agencies_1798270397741.jpg';

export const DEFAULT_LANDING_VISUALS: PlatformLandingVisualsConfig = {
  heroHeadline: 'One Smart Brand Page for Links, WhatsApp Orders & UPI',
  heroSubtitle:
    'Claim your clean pagebee.in/yourname link in 60 seconds. Launch a Bio Hub, WhatsApp Store, QR Menu, Wedding Invite, or Counter Stamp Card with 0% PageBee commission.',
  heroImageUrl: heroPageBeeShowcaseImg,
  personas: [
    {
      id: 'creators',
      tabLabel: 'Creators & Educators',
      headline: 'Turn every Reel view and bio tap into instant PDF downloads & 1:1 bookings.',
      subtitle:
        'Give followers one ultra-fast pagebee.in link for your Bio Hub, digital PDFs, Reel Code #12 lookup, curated affiliate picks, and voice reviews.',
      imageUrl: personaCreatorsImg,
      ctaLabel: 'Launch Creator Page',
      defaultIntent: 'bio',
      sampleSlug: 'ananya-creates',
      features: [
        {
          title: 'Bio Hub & vCard',
          detail: 'Social buttons, pinned announcements & 1-tap contact save.',
          intent: 'bio',
        },
        {
          title: 'PDF Lead-Magnets',
          detail: 'Paid or free ebooks, notes & presets with instant delivery.',
          intent: 'digital_products',
        },
        {
          title: 'Reel Code #12 Finder',
          detail: 'Followers type #12 from reels to jump straight to the link.',
          intent: 'reel_finder',
        },
        {
          title: 'Affiliate Picks',
          detail: 'Curated gear lists & coupon codes in a clean 2-column grid.',
          intent: 'affiliate',
        },
        {
          title: 'Voice Reviews',
          detail: 'Collect 15-second customer audio testimonials & embed anywhere.',
          intent: 'reviews',
        },
      ],
    },
    {
      id: 'shops',
      tabLabel: 'Shops, Boutiques & Cafes',
      headline: 'Take direct WhatsApp orders & counter repeat scans with zero commissions.',
      subtitle:
        'Built for local boutiques, bakeries, cafes, and retail counters — fast catalogs, seasonal lookbooks, table QR menus, and anti-cheat loyalty stamps.',
      imageUrl: personaShopsImg,
      ctaLabel: 'Launch WhatsApp Store',
      defaultIntent: 'storefront',
      sampleSlug: 'zaika-cafe',
      features: [
        {
          title: '2-Min WhatsApp Catalog',
          detail: 'Upload products, variants & receive itemized orders on WhatsApp.',
          intent: 'storefront',
        },
        {
          title: 'Seasonal Lookbooks',
          detail: 'Curate festive drops and pinned collection shelves.',
          intent: 'storefront',
        },
        {
          title: 'QR Table Menu',
          detail: 'Dine-in & takeaway menu with add-ons, veg/non-veg & spice tags.',
          intent: 'rate_card',
        },
        {
          title: 'Offer Coupons',
          detail: 'Publish single-use billing counter passes like MAHA-409.',
          intent: 'offers',
        },
        {
          title: '1-Scan Counter Stamp Card',
          detail: 'Reward repeat buyers via GPS + cooldown verified loyalty stamps.',
          intent: 'stamp_card',
        },
      ],
    },
    {
      id: 'weddings_pros',
      tabLabel: 'Weddings, Real Estate & Pros',
      headline: 'Share interactive invites, property showcases & bookable rate cards.',
      subtitle:
        'Skip bulky PDFs. Share a clean mobile web page with live Google Maps venues, free RSVP capture, site-visit scheduling, and transparent rate cards.',
      imageUrl: personaWeddingsImg,
      ctaLabel: 'Create Showcase Page',
      defaultIntent: 'wedding_invite',
      sampleSlug: 'aarav-meera-2026',
      features: [
        {
          title: 'Digital Wedding Invite + Free RSVP',
          detail: 'Ceremony schedule, venue map pins & instant guest headcount.',
          intent: 'wedding_invite',
        },
        {
          title: 'Property Showcase + Site Visit Form',
          detail: 'Floor plans, amenities & WhatsApp-synced buyer tour bookings.',
          intent: 'real_estate',
        },
        {
          title: 'Rate Card & 1:1 Bookings',
          detail: 'Transparent pricing tiers & direct calendar slot reservations.',
          intent: 'bookings',
        },
      ],
    },
    {
      id: 'leaders_agencies',
      tabLabel: 'Leaders, Trusts & Printing Agencies',
      headline: 'Unite public service hubs, trust events & client QR studios under one roof.',
      subtitle:
        'Empower community leaders, temples/charitable trusts, and print shops to publish verified grievance portals, event passes, and client QR standees.',
      imageUrl: personaLeadersImg,
      ctaLabel: 'Open Community & B2B Studio',
      defaultIntent: 'leader_hub',
      sampleSlug: 'seva-foundation',
      features: [
        {
          title: 'Public Figure Awards & Grievance Hub',
          detail: 'Verified bio, community achievements & direct citizen ticket desk.',
          intent: 'leader_hub',
        },
        {
          title: 'Temple & Trust Events',
          detail: 'Publish seva schedules, festival timings, QR passes & updates.',
          intent: 'trust_temple',
        },
        {
          title: 'Printing Shop B2B Client QR Studio',
          detail: 'Create and manage standee QR pages for multiple local clients.',
          intent: 'printing_agency',
        },
      ],
    },
  ],
  updatedAt: 0,
};
