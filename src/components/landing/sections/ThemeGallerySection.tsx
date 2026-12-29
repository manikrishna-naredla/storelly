import React, { useState } from 'react';
import {
  Pause,
  Play,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  QrCode,
  Instagram,
  Youtube,
  MessageCircle,
  Mail,
} from 'lucide-react';

// Static ES imports for authentic creator/brand avatars inside real BioProfileView previews
import creatorFilmmakerImg from '../../../assets/images/creator_filmmaker_hub_1797173547506.jpg';
import creatorPortfolioImg from '../../../assets/images/creator_ui_portfolio_1797173548761.jpg';
import creatorEducatorImg from '../../../assets/images/creator_educator_notes_1797173550104.jpg';
import creatorConsultationImg from '../../../assets/images/creator_consultation_call_1797173548742.jpg';
import creatorWorkshopImg from '../../../assets/images/creator_live_workshop_1797173550288.jpg';
import vendorBoutiqueImg from '../../../assets/images/vendor_ethnic_boutique_1797173546978.jpg';
import vendorCafeImg from '../../../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import vendorJewelleryImg from '../../../assets/images/vendor_jewellery_luxury_1797329475005.jpg';
import vendorSalonImg from '../../../assets/images/vendor_salon_spa_1797173548510.jpg';
import vendorGroceryImg from '../../../assets/images/vendor_fresh_grocery_1797173547457.jpg';
import testimonialAnanyaImg from '../../../assets/images/testimonial_ananya_boutique_1797215350432.jpg';
import testimonialRahulImg from '../../../assets/images/testimonial_rahul_creator_1797215347330.jpg';
import { MARKET_PRESETS, savePendingMarketPreset } from '../../../utils/marketPresets';

interface RealBioThemeCard {
  id: string;
  presetName: string;
  category: string;
  displayName: string;
  handle: string;
  profession: string;
  avatar: string;
  bgGradient: string;
  textColor: string;
  subtitleColor: string;
  badgeColor: string;
  buttonRadius: string;
  buttonBg: string;
  buttonText: string;
  buttonSub: string;
  buttonBorder: string;
  links: {
    dotColor: string;
    title: string;
    sub: string;
  }[];
}

/**
 * 12 REAL PAGEBEE.IN BIO_THEME_PRESETS rendered with authentic BioProfileView layout
 * (centered avatar + verified badge + handle + social icons + real link cards with chevron + footer)
 */
const ROW_ONE_THEMES: RealBioThemeCard[] = [
  {
    id: 'classic_green',
    presetName: 'Emerald Forest',
    category: 'Signature PageBee.in',
    displayName: 'Ananya Handlooms',
    handle: '@ananya.silks',
    profession: 'Festive Silks · Direct UPI Store',
    avatar: vendorBoutiqueImg,
    bgGradient: 'linear-gradient(180deg, #064E3B 0%, #022C22 100%)',
    textColor: '#FFFFFF',
    subtitleColor: '#A7F3D0',
    badgeColor: '#10B981',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFFFF',
    buttonText: '#0F172A',
    buttonSub: '#64748B',
    buttonBorder: 'rgba(255,255,255,0.12)',
    links: [
      { dotColor: '#14532D', title: 'Shop Festive Catalog', sub: 'Chanderi & Silk · WhatsApp Cart' },
      { dotColor: '#25D366', title: 'Claim MAHA-409 Offer', sub: 'Flat ₹300 OFF in-store pass' },
      { dotColor: '#D97706', title: 'Book Boutique Visit', sub: 'Pick a styling slot · Hyderabad' },
    ],
  },
  {
    id: 'minimal_white',
    presetName: 'Minimal White',
    category: 'Clean Editorial',
    displayName: 'Kiran UI Studio',
    handle: '@kiran.design',
    profession: 'Product Designer · Case Studies',
    avatar: creatorPortfolioImg,
    bgGradient: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 100%)',
    textColor: '#0F172A',
    subtitleColor: '#475569',
    badgeColor: '#10B981',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFFFF',
    buttonText: '#0F172A',
    buttonSub: '#64748B',
    buttonBorder: '#E2E8F0',
    links: [
      { dotColor: '#6366F1', title: 'View UI Portfolio', sub: 'Mobile & SaaS case studies' },
      { dotColor: '#0D9488', title: 'Figma UI Kit (PDF)', sub: 'Instant unlock · ₹799 UPI' },
      { dotColor: '#0284C7', title: 'Request Project Quote', sub: 'Structured brief in 60 seconds' },
    ],
  },
  {
    id: 'dark_mode',
    presetName: 'Obsidian Stealth',
    category: 'Creator Studio',
    displayName: 'Arjun Menon',
    handle: '@arjunfilms',
    profession: 'Filmmaker · LUTs & Camera Gear',
    avatar: creatorFilmmakerImg,
    bgGradient: 'linear-gradient(180deg, #111827 0%, #090D16 100%)',
    textColor: '#F8FAFC',
    subtitleColor: '#94A3B8',
    badgeColor: '#10B981',
    buttonRadius: 'rounded-xl',
    buttonBg: '#1F2937',
    buttonText: '#F8FAFC',
    buttonSub: '#9CA3AF',
    buttonBorder: '#374151',
    links: [
      { dotColor: '#0D9488', title: 'Cinema LUT Pack #07', sub: 'Sony & iPhone Log · ₹499' },
      { dotColor: '#E1306C', title: 'Reel Gear Picks #12', sub: 'Mics, lights & travel tripods' },
      { dotColor: '#25D366', title: 'Brand Shoot Inquiry', sub: 'Direct WhatsApp booking' },
    ],
  },
  {
    id: 'zen_matcha',
    presetName: 'Mindful Matcha',
    category: 'Wellness & Spa',
    displayName: 'Aura Botanical Spa',
    handle: '@auraspa.in',
    profession: 'Skin · Hair · Live Slot Booking',
    avatar: vendorSalonImg,
    bgGradient: 'linear-gradient(180deg, #E8F0EA 0%, #F2F6F3 100%)',
    textColor: '#1B3B2B',
    subtitleColor: '#4C735B',
    badgeColor: '#166534',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFFFF',
    buttonText: '#1B3B2B',
    buttonSub: '#5C8A6F',
    buttonBorder: '#D1E0D6',
    links: [
      { dotColor: '#166534', title: 'Book Salon Appointment', sub: 'Pick therapist & live time slot' },
      { dotColor: '#D97706', title: 'Digital Stamp Card', sub: 'Collect 5 visits · Free Facial' },
      { dotColor: '#25D366', title: 'Join VIP Offer Club', sub: 'Weekday combo alerts on WA' },
    ],
  },
  {
    id: 'espresso_cafe',
    presetName: 'Artisan Cafe',
    category: 'Food & Bakery',
    displayName: 'Roast & Crumb',
    handle: '@roastandcrumb',
    profession: 'Specialty Coffee · Bakery Menu',
    avatar: vendorCafeImg,
    bgGradient: 'linear-gradient(180deg, #4A2818 0%, #2C1810 100%)',
    textColor: '#FFF7ED',
    subtitleColor: '#FED7AA',
    badgeColor: '#D97706',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFBF5',
    buttonText: '#431407',
    buttonSub: '#78350F',
    buttonBorder: 'rgba(254,215,170,0.3)',
    links: [
      { dotColor: '#D97706', title: 'Order Cafe Menu', sub: 'Dine-in QR & takeaway cart' },
      { dotColor: '#14532D', title: '10-Cup Loyalty Card', sub: '7/10 stamps · Free Artisanal Latte' },
      { dotColor: '#EA580C', title: 'Custom Birthday Cakes', sub: 'Weight variants & advance slots' },
    ],
  },
  {
    id: 'executive_sapphire',
    presetName: 'Executive Sapphire',
    category: 'Educator & Coach',
    displayName: 'Rahul Verma',
    handle: '@rahulcodes',
    profession: 'Tech Educator · Interview Prep',
    avatar: testimonialRahulImg,
    bgGradient: 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
    textColor: '#FFFFFF',
    subtitleColor: '#93C5FD',
    badgeColor: '#3B82F6',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFFFF',
    buttonText: '#0F172A',
    buttonSub: '#64748B',
    buttonBorder: 'rgba(147,197,253,0.25)',
    links: [
      { dotColor: '#0284C7', title: 'DSA Notes PDF (#07)', sub: '148 pages · Instant UPI unlock' },
      { dotColor: '#D97706', title: '1:1 Mock Interview', sub: '45 min call · Direct slot booking' },
      { dotColor: '#166534', title: 'Weekend Live Cohort', sub: 'Reserve seat & get QR ticket' },
    ],
  },
];

const ROW_TWO_THEMES: RealBioThemeCard[] = [
  {
    id: 'luxury_gold',
    presetName: 'Midnight Gold',
    category: 'Luxury Jewellery',
    displayName: 'Zaveri Heritage',
    handle: '@zaverigold',
    profession: '22K Hallmarked Gold & Diamonds',
    avatar: vendorJewelleryImg,
    bgGradient: 'linear-gradient(180deg, #17140B 0%, #0A0A0A 100%)',
    textColor: '#F5E6C8',
    subtitleColor: '#D4AF37',
    badgeColor: '#D4AF37',
    buttonRadius: 'rounded-xl',
    buttonBg: '#1A1813',
    buttonText: '#FDE68A',
    buttonSub: '#D4AF37',
    buttonBorder: '#D4AF37',
    links: [
      { dotColor: '#D4AF37', title: 'Bridal Collection 2026', sub: 'High-res gallery · Direct inquiry' },
      { dotColor: '#25D366', title: 'Video Call Showcase', sub: 'Live WhatsApp jeweller preview' },
      { dotColor: '#10B981', title: 'Showroom Counter Hub', sub: 'Festive making-charge passes' },
    ],
  },
  {
    id: 'rose_glamour',
    presetName: 'Rose Glamour',
    category: 'Boutique & Beauty',
    displayName: 'Meera Couture',
    handle: '@meeracouture',
    profession: 'Bridal Wear · Custom Stitching',
    avatar: testimonialAnanyaImg,
    bgGradient: 'linear-gradient(180deg, #FFE4E6 0%, #FFF1F2 100%)',
    textColor: '#881337',
    subtitleColor: '#BE123C',
    badgeColor: '#E11D48',
    buttonRadius: 'rounded-full',
    buttonBg: '#FFFFFF',
    buttonText: '#881337',
    buttonSub: '#BE123C',
    buttonBorder: '#FDA4AF',
    links: [
      { dotColor: '#E11D48', title: 'Shop Reel Looks #12', sub: 'Lehengas, drapes & festive sets' },
      { dotColor: '#25D366', title: 'WhatsApp Measurements', sub: 'Custom tailoring consultation' },
      { dotColor: '#D97706', title: 'Customer Voice Reviews', sub: 'Listen to approved buyer notes' },
    ],
  },
  {
    id: 'emerald_prestige',
    presetName: 'Prestige Gold',
    category: 'Consulting & Tax',
    displayName: 'Dr. Meera Advisory',
    handle: '@meera.advisory',
    profession: '1:1 Growth & Finance Mentor',
    avatar: creatorConsultationImg,
    bgGradient: 'linear-gradient(180deg, #064E3B 0%, #022C22 100%)',
    textColor: '#ECFDF5',
    subtitleColor: '#FDE68A',
    badgeColor: '#F59E0B',
    buttonRadius: 'rounded-xl',
    buttonBg: '#0A3F26',
    buttonText: '#FDE68A',
    buttonSub: '#D1FAE5',
    buttonBorder: '#F59E0B',
    links: [
      { dotColor: '#F59E0B', title: 'Book 1:1 Strategy Slot', sub: '30 min · Direct UPI confirmation' },
      { dotColor: '#10B981', title: '2026 Tax Checklist PDF', sub: 'Instant digital download · ₹299' },
      { dotColor: '#25D366', title: 'Client WhatsApp Desk', sub: 'Fast queries & document review' },
    ],
  },
  {
    id: 'terracotta_dune',
    presetName: 'Tuscan Terracotta',
    category: 'Grocery & Organic',
    displayName: 'FreshRoots Market',
    handle: '@freshroots.hyd',
    profession: 'Farm Produce · Same-Day Delivery',
    avatar: vendorGroceryImg,
    bgGradient: 'linear-gradient(180deg, #FBEFE8 0%, #FDF8F5 100%)',
    textColor: '#7C2D12',
    subtitleColor: '#C2410C',
    badgeColor: '#EA580C',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFFFF',
    buttonText: '#7C2D12',
    buttonSub: '#9A3412',
    buttonBorder: '#FDBA74',
    links: [
      { dotColor: '#166534', title: 'Daily Grocery Basket', sub: 'Kg / g / Pack · WhatsApp order' },
      { dotColor: '#EA580C', title: 'Weekly Loyalty Stamps', sub: '5 orders = Free Organic Honey' },
      { dotColor: '#25D366', title: 'Morning Fresh List WA', sub: 'Join daily WhatsApp updates' },
    ],
  },
  {
    id: 'aurora_creator',
    presetName: 'Cosmic Aurora',
    category: 'Workshops & Events',
    displayName: 'Crafted Cohorts',
    handle: '@craftedlive',
    profession: 'Live Creator Bootcamps & Tickets',
    avatar: creatorWorkshopImg,
    bgGradient: 'radial-gradient(ellipse at 80% 0%, #06b6d4 0%, #3b82f6 35%, #1e1b4b 85%, #090d16 100%)',
    textColor: '#FFFFFF',
    subtitleColor: '#BAE6FD',
    badgeColor: '#06B6D4',
    buttonRadius: 'rounded-xl',
    buttonBg: 'rgba(255,255,255,0.14)',
    buttonText: '#FFFFFF',
    buttonSub: '#E2E8F0',
    buttonBorder: 'rgba(255,255,255,0.28)',
    links: [
      { dotColor: '#06B6D4', title: 'Reels Workshop Ticket', sub: 'Interactive seating · QR pass' },
      { dotColor: '#10B981', title: 'Creator Playbook PDF', sub: 'Templates & hooks · ₹399' },
      { dotColor: '#25D366', title: 'Join Alumni Community', sub: 'Private WhatsApp group link' },
    ],
  },
  {
    id: 'nordic_ivory',
    presetName: 'Nordic Minimal',
    category: 'Notes & Courses',
    displayName: 'Priya Study Hub',
    handle: '@priyastudies',
    profession: 'NEET & UPSC Notes · Mentorship',
    avatar: creatorEducatorImg,
    bgGradient: 'linear-gradient(180deg, #FAF9F6 0%, #F3F1EC 100%)',
    textColor: '#18181B',
    subtitleColor: '#71717A',
    badgeColor: '#14532D',
    buttonRadius: 'rounded-xl',
    buttonBg: '#FFFFFF',
    buttonText: '#18181B',
    buttonSub: '#71717A',
    buttonBorder: '#E4E4E7',
    links: [
      { dotColor: '#14532D', title: 'Biology Mindmaps PDF', sub: 'Instant unlock · ₹249 UPI' },
      { dotColor: '#D97706', title: '1:1 Study Plan Call', sub: 'Pick weekly mentoring slot' },
      { dotColor: '#FF0000', title: 'Free Revision Playlist', sub: 'Watch 40+ YouTube sessions' },
    ],
  },
];

interface ThemeGallerySectionProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
}

const RealBioPreviewCard: React.FC<{
  theme: RealBioThemeCard;
  onSelect: () => void;
}> = ({ theme, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className="group relative w-[240px] sm:w-[260px] h-[395px] rounded-[28px] overflow-hidden border border-[#DCE8DF] shadow-lg shadow-slate-900/10 shrink-0 text-left flex flex-col justify-between p-4 transition-transform duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14532D]"
    style={{ background: theme.bgGradient, color: theme.textColor }}
  >
    <div className="space-y-2.5">
      {/* Top Row: Real Preset Name + QR Share Micro Icon */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[10px] font-['Outfit',sans-serif] font-extrabold px-2.5 py-0.5 rounded-full backdrop-blur-sm"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.14)',
            color: theme.textColor,
            border: `1px solid ${theme.buttonBorder}`,
          }}
        >
          {theme.presetName}
        </span>
        <span
          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.12)',
            color: theme.textColor,
          }}
        >
          <QrCode className="w-3 h-3" />
        </span>
      </div>

      {/* Authentic BioProfileView Centered Avatar + Verified Check + Handle */}
      <div className="flex flex-col items-center text-center pt-0.5">
        <div className="relative">
          <img
            src={theme.avatar}
            alt={theme.displayName}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover shadow-md"
            style={{ border: `2px solid ${theme.badgeColor}` }}
          />
          <span
            className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center shadow-xs"
            style={{ backgroundColor: theme.badgeColor }}
          >
            <CheckCircle2 className="w-2.5 h-2.5 text-white" />
          </span>
        </div>

        <h3 className="text-[14px] font-['Outfit',sans-serif] font-extrabold tracking-[-0.02em] mt-2 leading-tight">
          {theme.displayName}
        </h3>
        <p
          className="text-[10px] font-semibold leading-snug mt-0.5 line-clamp-1"
          style={{ color: theme.subtitleColor }}
        >
          {theme.profession}
        </p>

        {/* Authentic Mini Brand Social Icon Bar */}
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white flex items-center justify-center">
            <Instagram className="w-2.5 h-2.5" />
          </span>
          <span className="w-5 h-5 rounded-full bg-[#FF0000] text-white flex items-center justify-center">
            <Youtube className="w-2.5 h-2.5" />
          </span>
          <span className="w-5 h-5 rounded-full bg-[#25D366] text-white flex items-center justify-center">
            <MessageCircle className="w-2.5 h-2.5" />
          </span>
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center"
            style={{ backgroundColor: theme.badgeColor, color: '#FFFFFF' }}
          >
            <Mail className="w-2.5 h-2.5" />
          </span>
        </div>
      </div>

      {/* Real BioProfileView Stacked Link Cards (Icon Dot + Title + Subtitle + ChevronRight) */}
      <div className="space-y-1.5 pt-1">
        {theme.links.map((link) => (
          <div
            key={link.title}
            className={`px-2.5 py-2 ${theme.buttonRadius} flex items-center gap-2 shadow-xs transition-transform group-hover:translate-x-0.5`}
            style={{
              backgroundColor: theme.buttonBg,
              color: theme.buttonText,
              border: `1px solid ${theme.buttonBorder}`,
            }}
          >
            <span
              className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white text-[9px] font-extrabold"
              style={{ backgroundColor: link.dotColor }}
            >
              ↗
            </span>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[10px] font-extrabold truncate leading-tight">
                {link.title}
              </p>
              <p
                className="text-[8.5px] truncate leading-tight mt-0.5"
                style={{ color: theme.buttonSub }}
              >
                {link.sub}
              </p>
            </div>
            <ChevronRight
              className="w-3.5 h-3.5 shrink-0 opacity-60"
              style={{ color: theme.buttonText }}
            />
          </div>
        ))}
      </div>
    </div>

    {/* Authentic BioProfileView Footer */}
    <div className="pt-2 flex items-center justify-between text-[9px] font-bold opacity-80">
      <span>{theme.handle}</span>
      <span>Powered by PageBee.in</span>
    </div>
  </button>
);

export const ThemeGallerySection: React.FC<ThemeGallerySectionProps> = ({
  onOpenAuth,
}) => {
  const [isPaused, setIsPaused] = useState(false);

  const row1Track = [...ROW_ONE_THEMES, ...ROW_ONE_THEMES];
  const row2Track = [...ROW_TWO_THEMES, ...ROW_TWO_THEMES];

  return (
    <section
      id="themes-gallery"
      className="scroll-mt-24 py-20 sm:py-28 bg-[#F6FAF7] border-b border-[#E2ECE5] overflow-hidden"
    >
      <style>{`
        @keyframes pagebeeThemeRowLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes pagebeeThemeRowRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .theme-row-left {
          display: flex;
          width: max-content;
          animation: pagebeeThemeRowLeft 46s linear infinite;
          will-change: transform;
        }
        .theme-row-right {
          display: flex;
          width: max-content;
          animation: pagebeeThemeRowRight 50s linear infinite;
          will-change: transform;
        }
        .theme-marquee-zone:hover .theme-row-left,
        .theme-marquee-zone:hover .theme-row-right {
          animation-play-state: paused;
        }
        .theme-row-paused {
          animation-play-state: paused !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .theme-row-left,
          .theme-row-right {
            animation: none !important;
          }
        }
      `}</style>

      {/* Editorial Header */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mb-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
              Portrait Bio Theme Gallery · 12 Live PageBee.in Presets
            </p>
            <h2
              className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.035em] leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              Find your Bio Link&apos;s{' '}
              <span className="text-[#14532D]">
                real personality.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Every card below mirrors PageBee.in&apos;s real Bio Link output — centered verified avatar, social icons, stacked link tiles, and instant theme switching with zero coding.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#DCE8DF] hover:bg-[#EDF7F0] text-xs font-['Outfit',sans-serif] font-bold text-[#0F172A] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-[#166534] text-[#166534]" />
                  <span>Resume gallery</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#14532D]" />
                  <span>Pause gallery</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenAuth('signup', 'bio')}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#14532D] hover:bg-[#166534] text-white font-['Outfit',sans-serif] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <span>Customize Your Bio Free</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Dual Opposite-Scrolling Real Bio Profile Theme Rows */}
      <div className="theme-marquee-zone space-y-6 relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#F6FAF7] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#F6FAF7] to-transparent z-10"
        />

        {/* Row 1 -> Smooth Left Loop */}
        <div className="w-full overflow-hidden py-1">
          <div className={`theme-row-left gap-5 px-4 ${isPaused ? 'theme-row-paused' : ''}`}>
            {row1Track.map((theme, idx) => (
              <RealBioPreviewCard
                key={`${theme.id}-${idx}`}
                theme={theme}
                onSelect={() => onOpenAuth('signup', 'bio')}
              />
            ))}
          </div>
        </div>

        {/* Row 2 -> Smooth Right Loop */}
        <div className="w-full overflow-hidden py-1">
          <div className={`theme-row-right gap-5 px-4 ${isPaused ? 'theme-row-paused' : ''}`}>
            {row2Track.map((theme, idx) => (
              <RealBioPreviewCard
                key={`${theme.id}-${idx}`}
                theme={theme}
                onSelect={() => onOpenAuth('signup', 'bio')}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 6 Specialized Ready-to-Launch Industry Templates */}
      <div
        id="specialized-templates"
        className="scroll-mt-24 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 mt-16 pt-14 border-t border-[#DCE8DF]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-9">
          <div className="max-w-2xl">
            <p className="text-xs font-['Outfit',sans-serif] font-bold uppercase tracking-wider text-[#14532D]">
              6 Specialized Templates · Dedicated Editors Included
            </p>
            <h3 className="text-2xl sm:text-3xl lg:text-4xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.03em] mt-1.5 leading-tight">
              Launch a full-width page tailored to your exact market
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] max-w-md leading-relaxed">
            Every template ships with its own focused editor, customizable themes &amp; backgrounds, and zero payment prompts on free RSVPs, PDFs, menus, or enquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {MARKET_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                savePendingMarketPreset(preset.id);
                onOpenAuth('signup');
              }}
              className="h-full text-left rounded-3xl bg-white border border-[#DCE8DF] hover:border-[#14532D] hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={preset.previewImage}
                    alt={preset.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <span
                    className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm"
                    style={{ backgroundColor: preset.accentHex }}
                  >
                    {preset.badge}
                  </span>
                  <span className="absolute bottom-3 left-3.5 right-3.5 text-white text-xs font-semibold drop-shadow">
                    {preset.sampleBusinessName}
                  </span>
                </div>
                <div className="p-5 space-y-2.5">
                  <h4 className="text-lg font-['Outfit',sans-serif] font-extrabold text-[#0F172A] leading-snug">
                    {preset.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {preset.tagline}
                  </p>
                  <ul className="space-y-1.5 pt-1">
                    {preset.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-xs font-semibold text-[#1E293B]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="px-5 pb-5">
                <span className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F6FAF7] group-hover:bg-[#14532D] text-[#14532D] group-hover:text-white border border-[#CFE3D5] group-hover:border-[#14532D] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors">
                  <span>Use {preset.shortLabel} Template</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
