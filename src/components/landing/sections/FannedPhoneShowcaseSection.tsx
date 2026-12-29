import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  QrCode,
  ShoppingBag,
  Briefcase,
  FileText,
  Calendar,
  Hash,
  Ticket,
  Search,
  MapPin,
  Share2,
  Star,
  Award,
  MessageCircle,
  ExternalLink,
  Instagram,
  Youtube,
  Mail,
  Download,
  Phone,
  Store,
  Gift,
  ShieldCheck,
  Users,
  Mic,
  LayoutGrid,
  Clock,
} from 'lucide-react';

// Static ES imports from src/assets/images/ for authentic PageBee previews
import creatorFilmmakerImg from '../../../assets/images/creator_filmmaker_hub_1797173547506.jpg';
import creatorPortfolioImg from '../../../assets/images/creator_ui_portfolio_1797173548761.jpg';
import creatorEducatorImg from '../../../assets/images/creator_educator_notes_1797173550104.jpg';
import creatorConsultationImg from '../../../assets/images/creator_consultation_call_1797173548742.jpg';
import creatorWorkshopImg from '../../../assets/images/creator_live_workshop_1797173550288.jpg';
import vendorBoutiqueImg from '../../../assets/images/vendor_ethnic_boutique_1797173546978.jpg';
import vendorSweetsImg from '../../../assets/images/vendor_sweets_pickles_1797173545757.jpg';
import vendorCafeImg from '../../../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import growthCounterHubImg from '../../../assets/images/growth_counter_hub_1797330595684.jpg';
import growthReelSearchImg from '../../../assets/images/growth_reel_search_1797330594793.jpg';
import testimonialPriyaImg from '../../../assets/images/testimonial_priya_founder_1797215346775.jpg';

export type InteractiveModuleKey =
  | 'vendor'
  | 'biolink'
  | 'growth'
  | 'stamp'
  | 'portfolio'
  | 'digital'
  | 'bookings'
  | 'affiliate'
  | 'events';

interface ModuleStageItem {
  id: InteractiveModuleKey;
  intent: string;
  tabLabel: string;
  routeSlug: string;
  headlinePrimary: string;
  headlineAccent: string;
  subtitle: string;
  themeDotColor: string;
  steps: {
    title: string;
    desc: string;
    icon: React.ReactNode;
  }[];
  ctaText: string;
}

const MODULE_INTENT_MAP: Record<InteractiveModuleKey, string> = {
  vendor: 'storefront',
  biolink: 'bio',
  growth: 'counter_hub',
  stamp: 'stamp_card',
  portfolio: 'portfolio',
  digital: 'digital_products',
  bookings: 'bookings',
  affiliate: 'affiliate',
  events: 'events',
};

const MODULE_STAGE_ITEMS: ModuleStageItem[] = [
  {
    id: 'vendor',
    intent: 'storefront',
    tabLabel: 'WhatsApp Storefront',
    routeSlug: 'ananya-silks.pagebee.in',
    headlinePrimary: 'Your real storefront.',
    headlineAccent: 'Direct WhatsApp checkout.',
    subtitle:
      'Exact StorefrontView layout — hero banner, overlapping store logo, VENDOR verified badge, WhatsApp Now & Call actions, search, categories, 2-column product cards, and live cart.',
    themeDotColor: '#14532D',
    steps: [
      {
        title: 'Auto-tailored for 17 verticals',
        desc: 'Grocery kg/g units, Boutique sizes, Cafe Veg/Non-Veg filters & stock badges load automatically.',
        icon: <Store className="w-4 h-4" />,
      },
      {
        title: 'Direct WhatsApp Now + Cart Drawer',
        desc: 'Customers browse 2-column cards, tap + Add, and send formatted orders to your WhatsApp.',
        icon: <MessageCircle className="w-4 h-4" />,
      },
      {
        title: 'Direct UPI settlement',
        desc: '0% PageBee commission on orders — direct UPI goes straight to your account.',
        icon: <CheckCircle2 className="w-4 h-4" />,
      },
    ],
    ctaText: 'Create your Storefront free',
  },
  {
    id: 'biolink',
    intent: 'bio',
    tabLabel: 'Bio Link Hub',
    routeSlug: 'arjunfilms.pagebee.in',
    headlinePrimary: 'One link.',
    headlineAccent: 'Your whole world.',
    subtitle:
      'Exact BioProfileView output — centered verified avatar, profession tagline, circular brand social icons, #12 Reel Code finder, stacked link cards, and PageBee.in footer.',
    themeDotColor: '#065F46',
    steps: [
      {
        title: 'Pick from 20+ real Bio themes',
        desc: 'Emerald Forest, Minimal White, Obsidian Stealth, Artisan Cafe, Midnight Gold & more.',
        icon: <Sparkles className="w-4 h-4" />,
      },
      {
        title: 'Stack links, social icons & #12 search',
        desc: 'Connect YouTube, Instagram, Portfolio, Digital Products, and WhatsApp in one screen.',
        icon: <Hash className="w-4 h-4" />,
      },
      {
        title: '1-tap Share & Visiting Card QR',
        desc: 'Works instantly in Instagram bio, YouTube descriptions, and offline business cards.',
        icon: <Share2 className="w-4 h-4" />,
      },
    ],
    ctaText: 'Build your Bio Link free',
  },
  {
    id: 'growth',
    intent: 'counter_hub',
    tabLabel: '1-Scan Counter Hub',
    routeSlug: 'roast-crumb.pagebee.in/hub',
    headlinePrimary: 'One billing-desk scan.',
    headlineAccent: 'Every growth tool in one hub.',
    subtitle:
      'Exact CounterHubView (/{slug}/hub) — brand header with Store shortcut, Exclusive Counter Offers grid, Loyalty Stamp Card banner, VIP WhatsApp Group, Quick Actions & Review box.',
    themeDotColor: '#166534',
    steps: [
      {
        title: '1 printable A4 standee at billing',
        desc: 'Replaces 4 cluttered QR standees with one clean forest-green PageBee.in Counter Hub.',
        icon: <QrCode className="w-4 h-4" />,
      },
      {
        title: 'Offers + VIP WhatsApp Group + Quick Actions',
        desc: 'Customers claim MAHA-409 passes, join your VIP group, and follow your Instagram in 1 scan.',
        icon: <Users className="w-4 h-4" />,
      },
      {
        title: 'Google + 15s Voice Review box built in',
        desc: 'Collect verified Google ratings or 15-second voice reviews right after billing.',
        icon: <Mic className="w-4 h-4" />,
      },
    ],
    ctaText: 'Launch Counter Hub free',
  },
  {
    id: 'stamp',
    intent: 'stamp_card',
    tabLabel: 'Digital Stamp Card',
    routeSlug: 'roast-crumb.pagebee.in/stamp',
    headlinePrimary: 'Anti-cheat loyalty.',
    headlineAccent: 'Built for repeat walk-ins.',
    subtitle:
      'Exact StampCardView (/{slug}/stamp) — forest-green reward banner, 5x2 visual stamp circles, +1 Collect Stamp form, RWD-482 counter reward ticket, and GPS + cooldown anti-cheat.',
    themeDotColor: '#0F766E',
    steps: [
      {
        title: 'Visual 5x2 Stamp Progress Grid',
        desc: 'Customers enter their 10-digit WhatsApp once and track stamps live toward the Gift slot.',
        icon: <Award className="w-4 h-4" />,
      },
      {
        title: 'Cooldown + In-Shop GPS verification',
        desc: 'Prevents remote fake stamping using cooldown hours and pure-JS Haversine shop radius.',
        icon: <ShieldCheck className="w-4 h-4" />,
      },
      {
        title: 'RWD-482 counter code & auto reset',
        desc: 'Unlocks a reward ticket at 10 stamps; staff redeems it once and resets for the next cycle.',
        icon: <Gift className="w-4 h-4" />,
      },
    ],
    ctaText: 'Create Stamp Card free',
  },
  {
    id: 'portfolio',
    intent: 'portfolio',
    tabLabel: 'Work Portfolio',
    routeSlug: 'kiran-ui.pagebee.in/portfolio',
    headlinePrimary: 'Your best projects.',
    headlineAccent: 'Direct WhatsApp inquiries.',
    subtitle:
      'Exact PortfolioShowcase output — CREATOR badge, category filter pills, rich case study cards with client outcomes, and 1-tap WhatsApp project inquiry buttons.',
    themeDotColor: '#1E3A8A',
    steps: [
      {
        title: 'Visual case study gallery',
        desc: 'Filterable across Design, Video/Motion, Photography, Development, Coaching & more.',
        icon: <Briefcase className="w-4 h-4" />,
      },
      {
        title: 'Per-project WhatsApp inquiry',
        desc: 'Clients tap any project to message you with the exact project title pre-filled.',
        icon: <MessageCircle className="w-4 h-4" />,
      },
      {
        title: 'Standalone link or Storefront tab',
        desc: 'Share directly at /portfolio/{slug} or link inside your main Bio Profile.',
        icon: <ExternalLink className="w-4 h-4" />,
      },
    ],
    ctaText: 'Publish your Portfolio free',
  },
  {
    id: 'digital',
    intent: 'digital_products',
    tabLabel: 'Digital Products',
    routeSlug: 'rahul-notes.pagebee.in',
    headlinePrimary: 'Sell PDFs & presets.',
    headlineAccent: 'Keep 100% of every rupee.',
    subtitle:
      'Exact StorefrontView Digital Catalog — CREATOR header, Digital indigo badge, % OFF discount tags, #07 Reel Code search, and instant UPI download unlock.',
    themeDotColor: '#047857',
    steps: [
      {
        title: 'Digital file cards with instant unlock',
        desc: 'Sell notes, eBooks, LUTs, or Figma kits with sale pricing and instant download links.',
        icon: <FileText className="w-4 h-4" />,
      },
      {
        title: 'Pair with #07 Reel Code lookup',
        desc: 'Mention #07 in your Reel so viewers open your bio and unlock the PDF immediately.',
        icon: <Hash className="w-4 h-4" />,
      },
      {
        title: '0% PageBee platform commission',
        desc: 'Keep direct UPI payments with zero PageBee commission (gateway fees apply if enabled).',
        icon: <Download className="w-4 h-4" />,
      },
    ],
    ctaText: 'Sell Digital Products free',
  },
  {
    id: 'bookings',
    intent: 'bookings',
    tabLabel: '1:1 Consultations',
    routeSlug: 'dr-meera.pagebee.in/consult',
    headlinePrimary: 'Live time slots.',
    headlineAccent: 'Paid upfront via UPI.',
    subtitle:
      'Exact Consultation & Appointment booking UI — service duration & price card, live date picker, IST time slot buttons, and instant WhatsApp + UPI confirmation.',
    themeDotColor: '#0369A1',
    steps: [
      {
        title: 'Appointments, calls, stays & rentals',
        desc: 'Dedicated booking flows for 1:1 coaching, salons, clinics, hotels, and vehicle rentals.',
        icon: <Calendar className="w-4 h-4" />,
      },
      {
        title: 'Upfront UPI confirmation',
        desc: 'Collect booking fees directly into your UPI account with zero middleman payout delays.',
        icon: <CheckCircle2 className="w-4 h-4" />,
      },
      {
        title: 'Auto-formatted WhatsApp confirmation',
        desc: 'Date, time slot, and client contact arrive neatly formatted on your WhatsApp.',
        icon: <MessageCircle className="w-4 h-4" />,
      },
    ],
    ctaText: 'Enable Slot Bookings free',
  },
  {
    id: 'affiliate',
    intent: 'affiliate',
    tabLabel: 'Reel #12 & Deals',
    routeSlug: 'kavya-style.pagebee.in',
    headlinePrimary: 'Type #12 in bio.',
    headlineAccent: 'Jump straight to the link.',
    subtitle:
      'Exact ReelCodeSearchBar + AffiliateProductsShowcase UI — instant #12 code search with quick sample chips and 2-column Curated Recommendations cards.',
    themeDotColor: '#B45309',
    steps: [
      {
        title: 'Reel Code (#12) instant finder',
        desc: 'Searches products, PDFs, bio links, and affiliate items by short code in milliseconds.',
        icon: <Search className="w-4 h-4" />,
      },
      {
        title: 'Curated Recommendations grid',
        desc: 'Display personally tested gear, outfits, and exclusive coupon codes with click tracking.',
        icon: <ShoppingBag className="w-4 h-4" />,
      },
      {
        title: 'Zero paid DM automation required',
        desc: 'Fans find the exact item themselves — no broken comment bots or monthly fees.',
        icon: <Hash className="w-4 h-4" />,
      },
    ],
    ctaText: 'Set up #12 Reel Search free',
  },
  {
    id: 'events',
    intent: 'events',
    tabLabel: 'Events & Workshops',
    routeSlug: 'cohorts.pagebee.in/events',
    headlinePrimary: 'Host live workshops.',
    headlineAccent: 'Track seats & issue QR tickets.',
    subtitle:
      'Exact EventsShowcase output — All / Online / Offline / Free filters, live remaining seat counter, venue/time details, WhatsApp share, and instant QR ticket checkout.',
    themeDotColor: '#4338CA',
    steps: [
      {
        title: 'Online webinars & offline meetups',
        desc: 'Filterable event showcase with date, duration, city venue, and live seat capacity.',
        icon: <Ticket className="w-4 h-4" />,
      },
      {
        title: 'Real-time seat urgency counter',
        desc: 'Shows exact seats remaining and cleans up stale holds automatically.',
        icon: <Clock className="w-4 h-4" />,
      },
      {
        title: 'Direct UPI checkout + QR entry pass',
        desc: 'Attendees pay directly via UPI and receive a scannable digital event ticket.',
        icon: <QrCode className="w-4 h-4" />,
      },
    ],
    ctaText: 'Launch Your Event free',
  },
];

/**
 * Authentic PageBee screen output renderer
 * Mirrors the live React components in src/components/storefront/* and src/components/biolink/*
 */
const RealPageBeePhoneScreen: React.FC<{ mod: ModuleStageItem }> = ({ mod }) => {
  const renderBody = () => {
    switch (mod.id) {
      case 'vendor':
        // EXACT mirror of StorefrontView.tsx (lines 684–1150)
        return (
          <div className="h-full flex flex-col justify-between bg-slate-50 text-[#0F172A]">
            <div className="overflow-hidden">
              {/* 1. Banner Cover + Top-right Share Button */}
              <div className="relative h-24 w-full bg-slate-900 overflow-hidden">
                <img
                  src={vendorBoutiqueImg}
                  alt="Ananya Handlooms Banner"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                <span className="absolute top-6 right-2.5 w-7 h-7 rounded-xl bg-black/45 backdrop-blur-md border border-white/20 text-white flex items-center justify-center">
                  <Share2 className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* 2. Overlapping Square Logo + Identity + Action Buttons */}
              <div className="bg-white border-b border-slate-200/80 px-3 pb-3">
                <div className="flex items-end gap-2.5 -mt-6 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-white p-1 border-2 border-white shadow-lg shrink-0 overflow-hidden">
                    <img
                      src={vendorBoutiqueImg}
                      alt="Ananya Handlooms Logo"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-left pb-0.5">
                    <div className="flex items-center gap-1">
                      <p className="text-[13px] font-['Outfit',sans-serif] font-extrabold text-slate-900 truncate">
                        Ananya Handlooms
                      </p>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                    </div>
                    <div className="flex items-center gap-1 flex-wrap mt-0.5">
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] font-extrabold uppercase">
                        <Store className="w-2.5 h-2.5" />
                        VENDOR
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[8px] font-semibold">
                        <LayoutGrid className="w-2.5 h-2.5 text-slate-400" />
                        Fashion
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[8px] text-slate-500 font-medium">
                        <MapPin className="w-2.5 h-2.5 text-slate-400" />
                        Hyderabad
                      </span>
                    </div>
                  </div>
                </div>

                {/* Real Action Buttons: WhatsApp Now + Call */}
                <div className="flex items-center gap-1.5 mt-2.5">
                  <div className="flex-1 py-2 px-2.5 rounded-xl bg-[#14532D] text-white text-[10px] font-bold flex items-center justify-center gap-1.5 shadow-sm">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Now</span>
                  </div>
                  <div className="py-2 px-3 rounded-xl bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center gap-1 shadow-sm">
                    <Phone className="w-3 h-3" />
                    <span>Call</span>
                  </div>
                </div>
              </div>

              {/* 3. Search Bar + Categories Navigation */}
              <div className="px-3 pt-2.5 space-y-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[9.5px] text-slate-400 shadow-2xs">
                  <Search className="w-3 h-3 text-slate-400" />
                  <span>Search in Ananya Handlooms...</span>
                </div>

                <div className="flex items-center gap-1.5 overflow-hidden">
                  <span className="px-2.5 py-1 rounded-xl bg-[#14532D] text-white text-[9px] font-extrabold whitespace-nowrap">
                    All Items
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-600 text-[9px] font-bold whitespace-nowrap">
                    Festive Silks <span className="text-[8px] text-slate-400 ml-0.5">14</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-600 text-[9px] font-bold whitespace-nowrap">
                    Sweets <span className="text-[8px] text-slate-400 ml-0.5">8</span>
                  </span>
                </div>

                {/* 4. Real 2-Column Product Card Grid */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  {[
                    {
                      img: vendorBoutiqueImg,
                      badge: '20% OFF',
                      name: 'Chanderi Silk Set',
                      price: '₹1,890',
                      mrp: '₹2,390',
                      added: true,
                    },
                    {
                      img: vendorSweetsImg,
                      badge: 'FRESH',
                      name: 'Kaju Barfi (500g)',
                      price: '₹590',
                      mrp: '₹680',
                      added: false,
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-2xs flex flex-col"
                    >
                      <div className="relative aspect-square bg-slate-100">
                        <img
                          src={item.img}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[7.5px] font-black uppercase">
                          {item.badge}
                        </span>
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-400 text-white flex items-center justify-center shadow">
                          <Star className="w-2.5 h-2.5 fill-current" />
                        </span>
                      </div>
                      <div className="p-2 text-left space-y-1">
                        <p className="text-[10px] font-extrabold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center justify-between gap-1">
                          <div>
                            <span className="text-[10.5px] font-black text-[#14532D]">
                              {item.price}
                            </span>
                            <span className="text-[8px] text-slate-400 line-through ml-1">
                              {item.mrp}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[8.5px] font-extrabold ${
                              item.added
                                ? 'bg-[#EDF7F0] text-[#14532D] border border-[#14532D]/30'
                                : 'bg-[#14532D] text-white'
                            }`}
                          >
                            {item.added ? '1 ✓' : '+ Add'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 5. Real Sticky WhatsApp Cart Drawer Bar */}
            <div className="px-3 pb-3">
              <div className="rounded-2xl bg-[#14532D] text-white px-3 py-2.5 flex items-center justify-between shadow-lg">
                <div className="text-left">
                  <p className="text-[8.5px] text-emerald-200 font-semibold">2 Items in Cart</p>
                  <p className="text-[12.5px] font-['Outfit',sans-serif] font-extrabold leading-tight">
                    ₹2,480
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white text-[#14532D] text-[9.5px] font-extrabold">
                  <ShoppingBag className="w-3 h-3" />
                  <span>View Cart →</span>
                </span>
              </div>
            </div>
          </div>
        );

      case 'biolink':
        // EXACT mirror of BioProfileView.tsx (Emerald Forest preset)
        return (
          <div className="h-full flex flex-col justify-between bg-gradient-to-b from-[#064E3B] to-[#022C22] text-white px-3.5 pt-8 pb-3.5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-100">
                  arjunfilms.pagebee.in
                </span>
                <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
                  <QrCode className="w-3.5 h-3.5 text-white" />
                </span>
              </div>

              <div className="flex flex-col items-center text-center pt-1">
                <div className="relative">
                  <img
                    src={creatorFilmmakerImg}
                    alt="Arjun Menon"
                    className="w-16 h-16 rounded-full object-cover border-2 border-emerald-300 shadow-lg"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#10B981] border-2 border-[#064E3B] flex items-center justify-center">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </span>
                </div>
                <p className="text-[15px] font-['Outfit',sans-serif] font-extrabold text-white mt-2 leading-tight">
                  Arjun Menon
                </p>
                <p className="text-[10px] font-medium text-emerald-200/95 leading-snug mt-0.5">
                  Filmmaker · LUTs, Gear &amp; 1:1 Audits
                </p>

                <div className="flex items-center justify-center gap-2 mt-2.5">
                  <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white shadow-sm">
                    <Instagram className="w-3.5 h-3.5" />
                  </span>
                  <span className="w-7 h-7 rounded-full bg-[#FF0000] flex items-center justify-center text-white shadow-sm">
                    <Youtube className="w-3.5 h-3.5" />
                  </span>
                  <span className="w-7 h-7 rounded-full bg-[#25D366] flex items-center justify-center text-white shadow-sm">
                    <MessageCircle className="w-3.5 h-3.5" />
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-white">
                    <Mail className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 border border-white/20 text-[10px] text-emerald-100">
                <Search className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Search Reel Code (e.g. #12, #07)</span>
              </div>

              <div className="space-y-2">
                {[
                  {
                    badgeBg: '#0D9488',
                    icon: <FileText className="w-3.5 h-3.5 text-white" />,
                    title: 'Cinema LUT Pack Vol. 3',
                    sub: 'Instant PDF + LUT download · ₹499',
                  },
                  {
                    badgeBg: '#6366F1',
                    icon: <Briefcase className="w-3.5 h-3.5 text-white" />,
                    title: 'Commercial Film Portfolio',
                    sub: '14 brand shoots & client case studies',
                  },
                  {
                    badgeBg: '#D97706',
                    icon: <Calendar className="w-3.5 h-3.5 text-white" />,
                    title: 'Book 1:1 Channel Audit',
                    sub: '45 min video call · Direct UPI slot',
                  },
                  {
                    badgeBg: '#25D366',
                    icon: <MessageCircle className="w-3.5 h-3.5 text-white" />,
                    title: 'Brand Collabs on WhatsApp',
                    sub: 'Quick response for shoot inquiries',
                  },
                ].map((link) => (
                  <div
                    key={link.title}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white text-[#0F172A] shadow-sm"
                  >
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: link.badgeBg }}
                    >
                      {link.icon}
                    </span>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="text-[11px] font-extrabold text-[#0F172A] truncate leading-tight">
                        {link.title}
                      </p>
                      <p className="text-[9px] text-[#64748B] truncate leading-tight mt-0.5">
                        {link.sub}
                      </p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 text-center">
              <span className="text-[9.5px] font-bold text-emerald-200/80">
                Powered by PageBee.in
              </span>
            </div>
          </div>
        );

      case 'growth':
        // EXACT mirror of CounterHubView.tsx (/{slug}/hub)
        return (
          <div className="h-full flex flex-col justify-between bg-[#F6FAF7] text-[#0F172A] px-3 pt-8 pb-3">
            <div className="space-y-2.5">
              {/* 1. Compact Brand Header (Matches CounterHubView lines 136-172) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs space-y-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={growthCounterHubImg}
                    alt="Roast & Crumb Cafe"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-[12px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] truncate">
                      Roast &amp; Crumb Cafe
                    </p>
                    <p className="text-[9px] text-slate-500 flex items-center gap-0.5">
                      <MapPin className="w-2.5 h-2.5 text-[#14532D]" />
                      <span>Jubilee Hills, Hyderabad</span>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#14532D]/20 text-[9px] font-bold text-[#14532D]">
                    Store
                  </span>
                </div>
                <p className="pt-2 border-t border-slate-100 text-[9.5px] font-semibold text-slate-700 text-left">
                  Welcome! Claim counter offers, earn coffee stamps &amp; join our VIP club.
                </p>
              </div>

              {/* 2. Active Offers Grid (Matches OffersPassGrid inside CounterHubView) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-2.5 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold text-[#0F172A] inline-flex items-center gap-1">
                    <Gift className="w-3 h-3 text-[#14532D]" />
                    Exclusive Counter Offers
                  </span>
                  <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-[#EDF7F0] text-[#14532D]">
                    2 Live
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] p-2 text-left">
                    <span className="text-[8px] font-extrabold text-[#166534]">MAHA-409</span>
                    <p className="text-[10.5px] font-extrabold text-[#0F172A] mt-0.5">
                      Flat ₹150 OFF
                    </p>
                    <span className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-[#14532D] text-white text-[8px] font-bold">
                      Claim Pass
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] p-2 text-left">
                    <span className="text-[8px] font-extrabold text-[#166534]">FREE GIFT</span>
                    <p className="text-[10.5px] font-extrabold text-[#0F172A] mt-0.5">
                      Free Brownie
                    </p>
                    <span className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-[#14532D] text-white text-[8px] font-bold">
                      Claim Pass
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Digital Stamp Card Forest-Green Banner (Matches lines 182-212) */}
              <div className="bg-[#14532D] text-white rounded-2xl p-3 flex items-center justify-between gap-2 shadow-sm">
                <div className="flex items-center gap-2.5 text-left min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5 text-emerald-100" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[8px] font-bold uppercase tracking-wider text-emerald-200">
                      Loyalty Stamp Card
                    </p>
                    <p className="text-[11px] font-extrabold truncate">
                      Collect 10 Stamps: Free Latte
                    </p>
                  </div>
                </div>
                <span className="w-7 h-7 rounded-full bg-white text-[#14532D] flex items-center justify-center shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* 4. Join VIP WhatsApp Group CTA (Matches lines 216-243) */}
              <div className="bg-white border-2 border-[#14532D]/25 rounded-2xl p-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-left min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#F6FAF7] text-[#14532D] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[8px] font-bold uppercase text-[#166534]">VIP Community</p>
                    <p className="text-[10.5px] font-extrabold text-[#0F172A] truncate">
                      Join VIP WhatsApp Group
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1.5 rounded-lg bg-[#14532D] text-white text-[9px] font-bold shrink-0">
                  Join ↗
                </span>
              </div>

              {/* 5. Review Box (Matches lines 309-358) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-2.5 space-y-2">
                <div className="flex items-center gap-2 text-left">
                  <Star className="w-3.5 h-3.5 fill-[#14532D] text-[#14532D]" />
                  <p className="text-[10.5px] font-extrabold text-[#0F172A]">
                    Loved your visit?
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <span className="py-1.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/25 text-[#14532D] text-[9px] font-bold text-center">
                    ★ Rate on Google
                  </span>
                  <span className="py-1.5 rounded-xl bg-[#14532D] text-white text-[9px] font-bold text-center">
                    Voice Review
                  </span>
                </div>
              </div>
            </div>

            <div className="text-center text-[8.5px] font-bold text-slate-500">
              View Full Storefront of Roast &amp; Crumb →
            </div>
          </div>
        );

      case 'stamp':
        // EXACT mirror of StampCardView.tsx (/{slug}/stamp — lines 251-495)
        return (
          <div className="h-full flex flex-col justify-between bg-[#F6FAF7] text-[#0F172A] px-3 pt-8 pb-3">
            <div className="space-y-2.5">
              {/* Top Nav Links */}
              <div className="flex items-center justify-between text-[9.5px]">
                <span className="inline-flex items-center gap-1 font-bold text-[#14532D]">
                  <ArrowLeft className="w-3 h-3" />
                  Counter Hub
                </span>
                <span className="font-semibold text-slate-500">Full Store →</span>
              </div>

              {/* Main White Loyalty Card Container */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Forest Green Brand Strip */}
                <div className="bg-[#14532D] text-white p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={vendorCafeImg}
                      alt="Roast & Crumb Cafe"
                      className="w-10 h-10 rounded-xl object-cover border border-white/25 shrink-0"
                    />
                    <div className="text-left min-w-0">
                      <p className="text-[9px] font-semibold text-emerald-200 truncate">
                        Roast &amp; Crumb Cafe
                      </p>
                      <p className="text-[13.5px] font-['Outfit',sans-serif] font-extrabold leading-tight">
                        Coffee Loyalty Card
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/10 border border-white/15 rounded-xl p-2.5 flex items-start gap-2 text-left">
                    <Gift className="w-4 h-4 text-emerald-200 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[8px] font-bold uppercase tracking-wider text-emerald-200">
                        Reward at 10 Stamps
                      </p>
                      <p className="text-[10.5px] font-bold text-white leading-snug">
                        Free Artisanal Cold Brew or Latte
                      </p>
                    </div>
                  </div>
                </div>

                {/* White Stamp Progress Body */}
                <div className="p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-[#0F172A]">
                      Your Stamp Progress
                    </span>
                    <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-[#F6FAF7] text-[#14532D] border border-[#14532D]/20">
                      7 / 10 Stamps
                    </span>
                  </div>

                  {/* Exact 5x2 Circle Stamp Grid (Slot 10 = Gift Icon) */}
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: 10 }).map((_, idx) => {
                      const isCollected = idx < 7;
                      const isFinal = idx === 9;
                      return (
                        <div
                          key={idx}
                          className={`aspect-square rounded-full flex items-center justify-center border-2 ${
                            isCollected
                              ? 'bg-[#14532D] border-[#14532D] text-white shadow-xs'
                              : isFinal
                              ? 'bg-[#F6FAF7] border-dashed border-[#14532D] text-[#14532D]'
                              : 'bg-white border-dashed border-slate-300 text-slate-400'
                          }`}
                        >
                          {isCollected ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : isFinal ? (
                            <Gift className="w-3.5 h-3.5" />
                          ) : (
                            <span className="text-[10px] font-extrabold">{idx + 1}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Customer Phone Row + Collect CTA */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden text-[10px]">
                      <span className="px-2.5 py-2 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">
                        +91
                      </span>
                      <span className="px-2.5 py-2 font-semibold text-[#0F172A]">
                        98765 43210
                      </span>
                    </div>

                    <div className="w-full py-2.5 rounded-xl bg-[#14532D] text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>+1 Collect Stamp</span>
                    </div>
                  </div>

                  {/* Real Anti-Cheat Trust Footer */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-[#14532D]" />
                      12h stamp cooldown
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#14532D]" />
                      In-shop check (150m)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center text-[8.5px] font-bold text-[#14532D]/75">
              Unlocks RWD-482 Counter Code at 10 Stamps
            </div>
          </div>
        );

      case 'portfolio':
        // EXACT mirror of PortfolioShowcase.tsx
        return (
          <div className="h-full flex flex-col justify-between bg-white text-[#0F172A] px-3.5 pt-8 pb-3.5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[14px] font-['Outfit',sans-serif] font-extrabold">
                      Kiran UI Studio
                    </p>
                    <span className="px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[8px] font-extrabold uppercase">
                      CREATOR
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-500">
                    Product Design · Brand Identity
                  </p>
                </div>
                <span className="w-7 h-7 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Share2 className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-hidden">
                {['All', 'Design', 'Video/Motion', 'Development'].map((cat, idx) => (
                  <span
                    key={cat}
                    className={`px-2.5 py-1 rounded-xl text-[9px] font-bold whitespace-nowrap ${
                      idx === 0
                        ? 'bg-[#14532D] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {cat}
                  </span>
                ))}
              </div>

              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs">
                <img
                  src={creatorPortfolioImg}
                  alt="SaaS Design System Case Study"
                  className="w-full h-40 object-cover"
                />
                <div className="p-3 text-left space-y-1.5">
                  <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-[#166534]">
                    Design · Fintech Mobile App
                  </span>
                  <p className="text-[12.5px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                    Mobile Banking Redesign
                  </p>
                  <p className="text-[9.5px] text-slate-600 leading-relaxed">
                    Complete iOS &amp; Android component library built for fast mobile onboarding.
                  </p>
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[9.5px] font-bold text-[#14532D]">
                      Inquire on WhatsApp ↗
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400">
                      Case Study
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#14532D] text-white py-2.5 text-center text-[10.5px] font-extrabold flex items-center justify-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Discuss a Similar Project on WhatsApp</span>
            </div>
          </div>
        );

      case 'digital':
        // EXACT mirror of StorefrontView.tsx Digital Products mode
        return (
          <div className="h-full flex flex-col justify-between bg-slate-50 text-[#0F172A] px-3 pt-8 pb-3">
            <div className="space-y-2.5">
              <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-left min-w-0">
                  <img
                    src={creatorEducatorImg}
                    alt="Rahul Codes"
                    className="w-10 h-10 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="text-[12px] font-['Outfit',sans-serif] font-extrabold truncate">
                        Rahul Codes
                      </p>
                      <span className="px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[7.5px] font-extrabold">
                        CREATOR
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-500">Notes, PDFs &amp; Interview Guides</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xs">
                <div className="relative h-44">
                  <img
                    src={creatorEducatorImg}
                    alt="DSA & System Design Playbook"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-600/90 text-white text-[8.5px] font-black uppercase tracking-wider">
                      Digital
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[8.5px] font-black uppercase">
                      50% OFF
                    </span>
                  </div>
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[8.5px] font-extrabold">
                    Reel #07
                  </span>
                </div>
                <div className="p-3.5 text-left space-y-2">
                  <p className="text-[13px] font-['Outfit',sans-serif] font-extrabold leading-snug">
                    Complete DSA &amp; System Design PDF
                  </p>
                  <p className="text-[9.5px] text-slate-600">
                    148 illustrated pages · Instant download link unlocked after UPI checkout
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-[15px] font-black text-[#14532D]">₹499</span>
                      <span className="text-[10px] text-slate-400 line-through ml-1.5">₹999</span>
                    </div>
                    <span className="text-[9px] font-bold text-[#166534]">
                      Instant PDF
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#14532D] text-white py-2.5 text-center text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm">
              <Download className="w-3.5 h-3.5" />
              <span>Pay ₹499 via Direct UPI &amp; Unlock</span>
            </div>
          </div>
        );

      case 'bookings':
        // EXACT mirror of ConsultationBookingModal / Appointment flow
        return (
          <div className="h-full flex flex-col justify-between bg-white text-[#0F172A] px-3.5 pt-8 pb-3.5">
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8DF]">
                <img
                  src={creatorConsultationImg}
                  alt="Dr. Meera Advisory"
                  className="w-12 h-12 rounded-2xl object-cover border border-white shadow-xs shrink-0"
                />
                <div className="text-left min-w-0">
                  <span className="text-[8.5px] font-extrabold uppercase text-[#166534]">
                    1:1 Consultation
                  </span>
                  <p className="text-[13px] font-['Outfit',sans-serif] font-extrabold truncate">
                    Growth &amp; Brand Audit Call
                  </p>
                  <p className="text-[9.5px] font-bold text-slate-600">
                    45 mins · Video Meet · ₹1,499
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold text-slate-700 text-left">
                  1. Select Date
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { day: 'TUE', num: '18', active: false },
                    { day: 'WED', num: '19', active: true },
                    { day: 'THU', num: '20', active: false },
                  ].map((d) => (
                    <div
                      key={d.num}
                      className={`rounded-xl py-2.5 text-center border ${
                        d.active
                          ? 'bg-[#14532D] text-white border-[#14532D] shadow-xs'
                          : 'bg-[#F6FAF7] text-[#0F172A] border-[#DCE8DF]'
                      }`}
                    >
                      <p className="text-[8.5px] font-bold opacity-80">{d.day}</p>
                      <p className="text-[14px] font-extrabold">{d.num}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold text-slate-700 text-left">
                  2. Pick Available Slot (IST)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {['11:00 AM', '02:30 PM', '05:00 PM', '07:30 PM'].map((slot, i) => (
                    <div
                      key={slot}
                      className={`py-2.5 rounded-xl text-[10.5px] font-bold text-center border ${
                        i === 2
                          ? 'bg-[#EDF7F0] border-[#14532D] text-[#14532D]'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {slot}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] p-2.5 text-left text-[9.5px] text-slate-600 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
                <span>Direct UPI (0% PageBee fee) + WhatsApp booking summary</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#14532D] text-white py-2.5 text-center text-[10.5px] font-extrabold shadow-sm">
              Confirm Wed 19 · 5:00 PM (₹1,499)
            </div>
          </div>
        );

      case 'affiliate':
        // EXACT mirror of ReelCodeSearchBar.tsx + AffiliateProductsShowcase.tsx
        return (
          <div className="h-full flex flex-col justify-between bg-[#F6FAF7] text-[#0F172A] px-3 pt-8 pb-3">
            <div className="space-y-2.5">
              {/* Real ReelCodeSearchBar Card */}
              <div className="bg-white rounded-2xl border border-[#DCE8DF] p-2.5 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[9.5px] font-extrabold text-[#14532D] inline-flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    Reel Code Instant Finder
                  </span>
                  <div className="flex items-center gap-1">
                    {['#07', '#12', '#14'].map((c) => (
                      <span
                        key={c}
                        className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold ${
                          c === '#12'
                            ? 'bg-[#14532D] text-white'
                            : 'bg-[#F6FAF7] text-[#14532D] border border-[#DCE8DF]'
                        }`}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-[#F6FAF7] border-2 border-[#14532D]">
                  <span className="text-[11px] font-extrabold text-[#0F172A]">#12</span>
                  <span className="text-[8.5px] font-bold text-[#166534]">1 Exact Match</span>
                </div>
              </div>

              {/* Real Curated Recommendations Section Header */}
              <div className="bg-white rounded-2xl border border-[#DCE8DF] p-2.5 space-y-2 shadow-2xs">
                <div className="text-left">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EDF7F0] text-[#14532D] text-[8px] font-black uppercase">
                    <Sparkles className="w-2.5 h-2.5" />
                    Curated Recommendations
                  </span>
                  <p className="text-[11.5px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] mt-1">
                    Recommended Gear &amp; Looks
                  </p>
                </div>

                {/* Matched Hero Item */}
                <div className="rounded-xl overflow-hidden border border-[#DCE8DF] bg-[#F6FAF7]">
                  <img
                    src={growthReelSearchImg}
                    alt="Reel Code #12 Item"
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-2.5 text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-[8.5px] font-extrabold text-[#166534]">
                        REEL CODE #12
                      </span>
                      <span className="text-[11px] font-black text-[#0F172A]">₹1,299</span>
                    </div>
                    <p className="text-[11px] font-extrabold text-[#0F172A] mt-0.5">
                      Creator Studio Desk Lamp &amp; Mic Kit
                    </p>
                  </div>
                </div>

                {/* Secondary Pick */}
                <div className="flex items-center gap-2 p-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF]">
                  <img
                    src={testimonialPriyaImg}
                    alt="Chef Apron Set"
                    className="w-9 h-9 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-[8.5px] font-extrabold text-[#166534]">#14 · Amazon Pick</p>
                    <p className="text-[10px] font-bold truncate">Linen Studio Apron &amp; Kit</p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#14532D] text-white py-2.5 text-center text-[10.5px] font-extrabold">
              Open Matched Product Link ↗
            </div>
          </div>
        );

      case 'events':
        // EXACT mirror of EventsShowcase.tsx
        return (
          <div className="h-full flex flex-col justify-between bg-slate-50 text-[#0F172A] px-3 pt-8 pb-3">
            <div className="space-y-2.5">
              <div className="text-left space-y-1">
                <p className="text-[13px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                  Live Masterclasses &amp; Events
                </p>
                <div className="flex items-center gap-1.5">
                  {['All', 'Online', 'Offline', 'Free'].map((f, i) => (
                    <span
                      key={f}
                      className={`px-2.5 py-1 rounded-lg text-[8.5px] font-bold ${
                        i === 0
                          ? 'bg-[#14532D] text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Real Event Card */}
              <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xs">
                <div className="relative h-36">
                  <img
                    src={creatorWorkshopImg}
                    alt="Reels to Revenue Live Workshop"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-white/95 text-[#14532D] text-[8.5px] font-extrabold shadow-xs">
                    In-Person · Hyderabad
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[8.5px] font-black shadow-xs">
                    8 seats left of 40
                  </span>
                </div>

                <div className="p-3.5 text-left space-y-2">
                  <p className="text-[13px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] leading-tight">
                    Reels to Revenue Live Workshop
                  </p>
                  <div className="space-y-1 text-[9.5px] text-slate-600 font-medium">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-[#14532D]" />
                      <span>Sat, 24 May · 10:30 AM (120 mins)</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[#14532D]" />
                      <span>T-Hub Auditorium, Hyderabad</span>
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div>
                      <p className="text-[8px] font-bold uppercase text-slate-400">Ticket Price</p>
                      <p className="text-[14px] font-black text-[#14532D]">₹999</p>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF] text-[#14532D] text-[9px] font-bold">
                      Share on WA
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#14532D] text-white py-2.5 text-center text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm">
              <Ticket className="w-3.5 h-3.5" />
              <span>Reserve Seat &amp; Get QR Pass</span>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="relative w-full h-full bg-white overflow-hidden">
      {/* Subtle Top Phone Speaker Pill */}
      <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-16 h-3.5 rounded-full bg-black/90 z-30" />
      {renderBody()}
    </div>
  );
};

interface FannedPhoneShowcaseSectionProps {
  activeModule: InteractiveModuleKey;
  onSelectModule: (mod: InteractiveModuleKey) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export const FannedPhoneShowcaseSection: React.FC<FannedPhoneShowcaseSectionProps> = ({
  activeModule,
  onSelectModule,
  onOpenAuth,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const count = MODULE_STAGE_ITEMS.length;
  const activeIdx = Math.max(
    0,
    MODULE_STAGE_ITEMS.findIndex((m) => m.id === activeModule)
  );
  const current = MODULE_STAGE_ITEMS[activeIdx] || MODULE_STAGE_ITEMS[0];

  const goNext = useCallback(() => {
    const next = MODULE_STAGE_ITEMS[(activeIdx + 1) % count];
    onSelectModule(next.id);
  }, [activeIdx, count, onSelectModule]);

  const goPrev = useCallback(() => {
    const prev = MODULE_STAGE_ITEMS[(activeIdx - 1 + count) % count];
    onSelectModule(prev.id);
  }, [activeIdx, count, onSelectModule]);

  // Smooth continuous circular auto-orbit (pauses on hover, manual pause, or reduced motion)
  useEffect(() => {
    if (isPaused || isHovering) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(goNext, 3500);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovering, goNext]);

  const getCircularOffset = (idx: number) => {
    let diff = idx - activeIdx;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <section
      id="interactive-modules"
      className="w-full scroll-mt-24 py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#E2ECE5] overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
        {/* Clean Module Switcher Strip */}
        <div className="flex items-center justify-between gap-4 flex-wrap mb-10">
          <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
            Interactive 3D Module Stage · Real PageBee.in Output ({activeIdx + 1} / {count})
          </p>

          <div className="inline-flex items-center gap-1.5 flex-wrap">
            {MODULE_STAGE_ITEMS.map((item) => {
              const selected = item.id === current.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectModule(item.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-['Outfit',sans-serif] font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#14532D] text-white shadow-xs'
                      : 'bg-[#F6FAF7] text-[#475569] hover:text-[#0F172A] border border-[#DCE8DF]'
                  }`}
                >
                  {item.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Editorial Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F6FAF7] border border-[#DCE8DF] text-xs font-['Outfit',sans-serif] font-bold text-[#14532D]">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: current.themeDotColor }}
                />
                <span>{current.tabLabel}</span>
              </div>

              <h2 className="text-4xl sm:text-5xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.035em] leading-[1.05]">
                {current.headlinePrimary}
                <span className="block text-[#14532D] mt-1">
                  {current.headlineAccent}
                </span>
              </h2>

              <div className="h-[2px] w-48 bg-gradient-to-r from-[#14532D]/40 to-transparent" />

              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {current.subtitle}
              </p>
            </div>

            {/* 3 Authentic Module Highlights */}
            <div className="space-y-4">
              {current.steps.map((step) => (
                <div key={step.title} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-[#CFE3D5] text-[#14532D] flex items-center justify-center shrink-0">
                    {step.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed mt-0.5">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Action CTA + Trust Strip */}
            <div className="pt-2 space-y-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup', MODULE_INTENT_MAP[current.id] || 'storefront')}
                className="min-h-[50px] px-7 py-3.5 rounded-full bg-[#14532D] hover:bg-[#166534] text-white font-['Outfit',sans-serif] font-bold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-md shadow-[#14532D]/15 transition-colors cursor-pointer"
              >
                <span>{current.ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#475569]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
                  100% real PageBee.in screen layout
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
                  0% PageBee platform commission
                </span>
              </div>
            </div>
          </div>

          {/* Right Continuous 3D Circular Phone Orbit Stage — Tall, Commanding Scale */}
          <div
            className="lg:col-span-7 flex flex-col items-center select-none"
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
          >
            <div
              className="relative w-full max-w-[660px] h-[585px] sm:h-[645px] lg:h-[675px] flex items-center justify-center"
              style={{ perspective: '1600px' }}
            >
              {/* Elliptical Floor Track Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 w-[400px] sm:w-[500px] h-[72px] rounded-[100%] border border-[#14532D]/20 bg-gradient-to-b from-[#14532D]/[0.05] to-transparent"
              />

              {MODULE_STAGE_ITEMS.map((item, idx) => {
                const diff = getCircularOffset(idx);
                const absDiff = Math.abs(diff);

                if (absDiff > 2) return null;

                const isCenter = diff === 0;
                const xPos =
                  diff === 0
                    ? 0
                    : diff === -1
                    ? -168
                    : diff === 1
                    ? 168
                    : diff < 0
                    ? -250
                    : 250;
                const yPos = diff === 0 ? -8 : absDiff === 1 ? 18 : 34;
                const scaleVal = diff === 0 ? 1 : absDiff === 1 ? 0.83 : 0.66;
                const rotateYVal =
                  diff === 0 ? 0 : diff === -1 ? 18 : diff === 1 ? -18 : diff < 0 ? 30 : -30;
                const rotateZVal =
                  diff === 0 ? 0 : diff === -1 ? -6 : diff === 1 ? 6 : diff < 0 ? -10 : 10;
                const opacityVal = diff === 0 ? 1 : absDiff === 1 ? 0.74 : 0;
                const zIndexVal = diff === 0 ? 30 : absDiff === 1 ? 20 : 10;

                return (
                  <motion.div
                    key={item.id}
                    role="button"
                    tabIndex={absDiff <= 1 ? 0 : -1}
                    aria-label={
                      isCenter
                        ? `Active preview: ${item.tabLabel}`
                        : `Rotate to ${item.tabLabel}`
                    }
                    onClick={() => onSelectModule(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectModule(item.id);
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
                      duration: 0.75,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      transformStyle: 'preserve-3d',
                      pointerEvents: absDiff <= 1 ? 'auto' : 'none',
                    }}
                    className={`absolute w-[275px] sm:w-[305px] lg:w-[320px] h-[545px] sm:h-[600px] lg:h-[625px] rounded-[40px] p-[8px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                      isCenter
                        ? 'bg-[#0F172A] ring-[3px] ring-[#14532D] shadow-2xl shadow-[#14532D]/25'
                        : 'bg-[#1E293B] border border-[#CFE3D5] shadow-xl'
                    }`}
                  >
                    <div className="w-full h-full rounded-[32px] overflow-hidden bg-white">
                      <RealPageBeePhoneScreen mod={item} />
                    </div>
                  </motion.div>
                );
              })}

              {/* Clean Floating Live Route Callout */}
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 backdrop-blur-md border border-[#DCE8DF] shadow-md absolute bottom-7 right-2 z-40">
                <span className="w-6 h-6 rounded-full bg-[#EDF7F0] text-[#14532D] flex items-center justify-center shrink-0">
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
                <div className="text-left">
                  <p className="text-[10px] font-bold text-[#0F172A] leading-tight">
                    Live PageBee.in Route
                  </p>
                  <p className="text-[10px] font-semibold text-[#166534] leading-tight">
                    {current.routeSlug}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Circular Orbit Controls + Indicator Dots + Pause */}
            <div className="mt-2 flex flex-col items-center gap-2.5">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous module preview"
                  className="w-9 h-9 rounded-full bg-white hover:bg-[#F6FAF7] border border-[#DCE8DF] shadow-xs flex items-center justify-center text-[#0F172A] transition-transform active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2">
                  {MODULE_STAGE_ITEMS.map((item) => {
                    const active = item.id === current.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectModule(item.id)}
                        aria-label={`Select ${item.tabLabel}`}
                        className={`rounded-full transition-all cursor-pointer ${
                          active
                            ? 'w-3.5 h-3.5 ring-2 ring-[#14532D] ring-offset-2'
                            : 'w-2.5 h-2.5 opacity-45 hover:opacity-85'
                        }`}
                        style={{ backgroundColor: item.themeDotColor }}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next module preview"
                  className="w-9 h-9 rounded-full bg-white hover:bg-[#F6FAF7] border border-[#DCE8DF] shadow-xs flex items-center justify-center text-[#0F172A] transition-transform active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                  {current.tabLabel}
                </span>
                <span className="text-[#475569] tabular-nums font-semibold">
                  {activeIdx + 1} / {count}
                </span>
                <span aria-hidden="true" className="text-[#CBD8CE]">|</span>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="inline-flex items-center gap-1 font-semibold text-[#475569] hover:text-[#14532D] cursor-pointer"
                >
                  {isPaused ? (
                    <>
                      <Play className="w-3 h-3 fill-[#166534] text-[#166534]" />
                      <span>Resume rotation</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3 text-[#14532D]" />
                      <span>Pause rotation</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
