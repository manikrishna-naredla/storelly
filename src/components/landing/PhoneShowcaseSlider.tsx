import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Check,
  Copy,
  Link2,
  Layers,
  BarChart3,
  Store,
  Sparkles,
  ShoppingBag,
  CalendarCheck,
  FileText,
  Ticket,
  Briefcase,
  MessageCircle,
  ExternalLink,
  Plus,
  Pause,
  Play,
  ShieldCheck,
  Star,
  Wifi,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

// High-resolution domain-authentic generated imagery for Vendors & Creators
import vendorSweetsImg from '../../assets/images/vendor_sweets_pickles_1797173545757.jpg';
import vendorBoutiqueImg from '../../assets/images/vendor_ethnic_boutique_1797173546978.jpg';
import vendorGroceryImg from '../../assets/images/vendor_fresh_grocery_1797173547457.jpg';
import vendorCafeImg from '../../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import vendorSalonImg from '../../assets/images/vendor_salon_spa_1797173548510.jpg';

import creatorFilmmakerImg from '../../assets/images/creator_filmmaker_hub_1797173547506.jpg';
import creatorEducatorImg from '../../assets/images/creator_educator_notes_1797173550104.jpg';
import creatorPortfolioImg from '../../assets/images/creator_ui_portfolio_1797173548761.jpg';
import creatorConsultationImg from '../../assets/images/creator_consultation_call_1797173548742.jpg';
import creatorWorkshopImg from '../../assets/images/creator_live_workshop_1797173550288.jpg';

export interface ShowcaseSlideCard {
  id: string;
  title: string;
  subtitle: string;
  price?: string;
  icon: 'bag' | 'file' | 'calendar' | 'link' | 'ticket' | 'briefcase' | 'star' | 'chat';
}

export interface ShowcaseSlide {
  id: string;
  themeName: string;
  dotColor: string;
  brandName: string;
  brandTagline: string;
  categoryLabel: string;
  heroImage: string;
  heroAlt: string;
  slugDisplay: string;
  isLightTheme?: boolean;
  bgGradient: string;
  accentBg: string;
  accentText: string;
  cardBg: string;
  cardBorder: string;
  cardTitleColor: string;
  cardSubColor: string;
  ctaLabel: string;
  footerTag: string;
  cards: ShowcaseSlideCard[];
}

export interface ShowcaseFeatureItem {
  title: string;
  description: string;
  slideIndex: number;
  icon: React.ReactNode;
}

export interface PhoneShowcaseSliderProps {
  id: string;
  variant: 'vendor' | 'creator';
  badgeLabel: string;
  headlineTop: string;
  headlineHighlight: string;
  subtitle: string;
  features: ShowcaseFeatureItem[];
  ctaLabel: string;
  trustItems: string[];
  topLeftCallout: string;
  topRightCallout: string;
  urlCalloutLabel: string;
  slides: ShowcaseSlide[];
  reverseLayout?: boolean;
  sectionBgClass?: string;
  onPrimaryAction: () => void;
}

const renderCardIcon = (
  icon: ShowcaseSlideCard['icon'],
  accentText: string
) => {
  const cls = `w-3.5 h-3.5 ${accentText}`;
  switch (icon) {
    case 'bag':
      return <ShoppingBag className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    case 'calendar':
      return <CalendarCheck className={cls} />;
    case 'link':
      return <Link2 className={cls} />;
    case 'ticket':
      return <Ticket className={cls} />;
    case 'briefcase':
      return <Briefcase className={cls} />;
    case 'star':
      return <Star className={cls} />;
    case 'chat':
      return <MessageCircle className={cls} />;
  }
};

export const VENDOR_SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: 'vendor-sweets',
    themeName: 'Sweets & Pickles',
    dotColor: '#D97706',
    brandName: 'Sri Lakshmi Homemade',
    brandTagline: 'Fresh Andhra Pickles & Pure Ghee Sweets',
    categoryLabel: 'Food & Homemade',
    heroImage: vendorSweetsImg,
    heroAlt: 'Traditional Indian ghee laddu sweets and spicy Andhra pickle jar',
    slugDisplay: 'storelly.in/srilakshmi',
    bgGradient: 'linear-gradient(170deg, #3D2312 0%, #1E1108 100%)',
    accentBg: '#D97706',
    accentText: 'text-amber-700',
    cardBg: '#FEF3C7',
    cardBorder: 'rgba(251, 191, 36, 0.35)',
    cardTitleColor: '#1C1008',
    cardSubColor: '#6B421A',
    ctaLabel: 'Order on WhatsApp',
    footerTag: '0% Fee UPI • PhonePe & GPay',
    cards: [
      { id: 'v1-1', title: 'Gongura Chicken Pickle', subtitle: '500g glass jar • Fresh batch', price: '₹249', icon: 'bag' },
      { id: 'v1-2', title: 'Pure Ghee Bellam Laddu', subtitle: '500g box • Dry fruit topped', price: '₹399', icon: 'bag' },
      { id: 'v1-3', title: 'Festival Gift Hamper', subtitle: 'Pickles + Sweets combo pack', price: '₹799', icon: 'star' },
    ],
  },
  {
    id: 'vendor-boutique',
    themeName: 'Ethnic Boutique',
    dotColor: '#BE123C',
    brandName: 'Maya Ethnic Studio',
    brandTagline: 'Handloom Sarees & Embroidered Kurtis',
    categoryLabel: 'Fashion Boutique',
    heroImage: vendorBoutiqueImg,
    heroAlt: 'Indian Kanchipuram silk saree and embroidered green handloom kurti',
    slugDisplay: 'storelly.in/mayafashion',
    isLightTheme: true,
    bgGradient: 'linear-gradient(170deg, #FFF5F7 0%, #FDE8EE 100%)',
    accentBg: '#BE123C',
    accentText: 'text-rose-700',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(190, 18, 60, 0.14)',
    cardTitleColor: '#1F1216',
    cardSubColor: '#7A4E5A',
    ctaLabel: 'Checkout via WhatsApp',
    footerTag: 'Size Variants • COD & UPI',
    cards: [
      { id: 'v2-1', title: 'Kanchipuram Silk Saree', subtitle: 'Pure zari border • Blouse incl.', price: '₹3,499', icon: 'bag' },
      { id: 'v2-2', title: 'Emerald Embroidered Kurti', subtitle: 'Sizes S, M, L, XL in stock', price: '₹1,299', icon: 'bag' },
      { id: 'v2-3', title: 'Custom Tailoring Chat', subtitle: 'Share measurements directly', icon: 'chat' },
    ],
  },
  {
    id: 'vendor-grocery',
    themeName: 'Fresh Grocery',
    dotColor: '#2D8A45',
    brandName: 'GreenBasket Mart',
    brandTagline: 'Organic Farm Veggies & Cold-Pressed Oils',
    categoryLabel: 'Local Grocery',
    heroImage: vendorGroceryImg,
    heroAlt: 'Organic vegetable harvest basket with fresh greens, tomatoes, and cold-pressed oil',
    slugDisplay: 'storelly.in/greenbasket',
    bgGradient: 'linear-gradient(170deg, #12391F 0%, #091D10 100%)',
    accentBg: '#2D8A45',
    accentText: 'text-emerald-700',
    cardBg: '#EAF7EE',
    cardBorder: 'rgba(125, 204, 144, 0.35)',
    cardTitleColor: '#0D3318',
    cardSubColor: '#356141',
    ctaLabel: 'Send Basket on WhatsApp',
    footerTag: '30-Min Neighbourhood Delivery',
    cards: [
      { id: 'v3-1', title: 'Organic Farm Veggie Box', subtitle: '5kg fresh morning harvest', price: '₹349', icon: 'bag' },
      { id: 'v3-2', title: 'Wood-Pressed Groundnut Oil', subtitle: '1 Litre glass bottle • Pure', price: '₹420', icon: 'bag' },
      { id: 'v3-3', title: 'Daily Fresh Delivery Slot', subtitle: 'Choose morning or evening', icon: 'calendar' },
    ],
  },
  {
    id: 'vendor-cafe',
    themeName: 'Artisan Cafe',
    dotColor: '#92400E',
    brandName: 'Oven & Bean Cafe',
    brandTagline: 'Specialty Cold Brew, Sourdough & Cakes',
    categoryLabel: 'Cafe & Bakery',
    heroImage: vendorCafeImg,
    heroAlt: 'Iced hazelnut cold brew coffee, crusty sourdough loaf, and chocolate truffle cake slice',
    slugDisplay: 'storelly.in/ovenbean',
    isLightTheme: true,
    bgGradient: 'linear-gradient(170deg, #FAF6F0 0%, #EFE4D3 100%)',
    accentBg: '#78350F',
    accentText: 'text-amber-800',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(120, 53, 15, 0.14)',
    cardTitleColor: '#291D14',
    cardSubColor: '#7A6352',
    ctaLabel: 'Order Table / Pickup',
    footerTag: 'QR Table Menu • Zero Commission',
    cards: [
      { id: 'v4-1', title: 'Hazelnut Iced Cold Brew', subtitle: '250ml • Single origin roast', price: '₹180', icon: 'bag' },
      { id: 'v4-2', title: 'Artisanal Sourdough Loaf', subtitle: 'Baked fresh every morning', price: '₹220', icon: 'bag' },
      { id: 'v4-3', title: 'Belgian Chocolate Truffle', subtitle: 'Rich pastry slice • Eggless', price: '₹260', icon: 'star' },
    ],
  },
  {
    id: 'vendor-salon',
    themeName: 'Salon & Spa',
    dotColor: '#7C3AED',
    brandName: 'Aura Glow Salon',
    brandTagline: 'Botanical Haircare, Facials & Bridal Studio',
    categoryLabel: 'Salon & Wellness',
    heroImage: vendorSalonImg,
    heroAlt: 'Luxury botanical hair serum bottles, folded white towels, and jade facial roller',
    slugDisplay: 'storelly.in/auraglow',
    bgGradient: 'linear-gradient(170deg, #2B1154 0%, #15082B 100%)',
    accentBg: '#7C3AED',
    accentText: 'text-purple-700',
    cardBg: '#F5F3FF',
    cardBorder: 'rgba(196, 181, 253, 0.35)',
    cardTitleColor: '#1E1038',
    cardSubColor: '#5B4680',
    ctaLabel: 'Book Appointment Slot',
    footerTag: 'Live Slot Booking • UPI Advance',
    cards: [
      { id: 'v5-1', title: 'Botanical Hair Spa & Cut', subtitle: '45 mins • Senior stylist', price: '₹899', icon: 'calendar' },
      { id: 'v5-2', title: 'Jade Sculpt Hydra Facial', subtitle: '60 mins • Organic serums', price: '₹1,499', icon: 'calendar' },
      { id: 'v5-3', title: 'Bridal Studio Consultation', subtitle: 'Reserve trial session', price: '₹1,999', icon: 'star' },
    ],
  },
];

export const CREATOR_SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: 'creator-biolink',
    themeName: 'Creator Bio Hub',
    dotColor: '#D97706',
    brandName: 'Ananya Creates',
    brandTagline: 'Filmmaker, LUT Presets & YouTube',
    categoryLabel: 'Bio Link + Shop',
    heroImage: creatorFilmmakerImg,
    heroAlt: 'Indian female filmmaker smiling in sunlit studio beside mirrorless camera',
    slugDisplay: 'storelly.in/@ananya',
    bgGradient: 'linear-gradient(170deg, #422B1B 0%, #1F140C 100%)',
    accentBg: '#D97706',
    accentText: 'text-amber-700',
    cardBg: '#FDE6C4',
    cardBorder: 'rgba(251, 191, 36, 0.3)',
    cardTitleColor: '#1E120A',
    cardSubColor: '#5E3C1E',
    ctaLabel: 'Explore All Links',
    footerTag: 'Smart Bio Link • Click Analytics',
    cards: [
      { id: 'c1-1', title: 'Cinematic LUTs & Presets', subtitle: '24 mobile + desktop files', price: '₹299', icon: 'file' },
      { id: 'c1-2', title: 'Latest YouTube Breakdown', subtitle: 'How I shoot sunlit Reels', icon: 'link' },
      { id: 'c1-3', title: 'Brand Collabs & Quotes', subtitle: 'Request campaign pricing', icon: 'briefcase' },
    ],
  },
  {
    id: 'creator-consultant',
    themeName: '1:1 Consultations',
    dotColor: '#0F172A',
    brandName: 'Meera Finance Mentor',
    brandTagline: 'Tax Strategy & 1:1 Video Calls',
    categoryLabel: '1:1 Video Calls',
    heroImage: creatorConsultationImg,
    heroAlt: 'Business mentor smiling during 1-on-1 video consultation call at minimalist desk',
    slugDisplay: 'storelly.in/@meeramentor',
    isLightTheme: true,
    bgGradient: 'linear-gradient(170deg, #F8FAFC 0%, #E2E8F0 100%)',
    accentBg: '#0F172A',
    accentText: 'text-slate-800',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(15, 23, 42, 0.12)',
    cardTitleColor: '#0F172A',
    cardSubColor: '#475569',
    ctaLabel: 'Book 1:1 Video Call',
    footerTag: 'UPI Upfront • Auto Google Meet',
    cards: [
      { id: 'c2-1', title: '30-Min Tax Strategy Call', subtitle: 'Pick open slot • Google Meet', price: '₹999', icon: 'calendar' },
      { id: 'c2-2', title: 'Freelancer GST Checklist', subtitle: 'Instant PDF + Excel sheet', price: '₹199', icon: 'file' },
      { id: 'c2-3', title: '4.9 ★ Client Reviews', subtitle: '140+ founders advised', icon: 'star' },
    ],
  },
  {
    id: 'creator-educator',
    themeName: 'Digital Notes',
    dotColor: '#2D8A45',
    brandName: 'Karthik Study Lab',
    brandTagline: 'Visual Notes, Cheatsheets & Guides',
    categoryLabel: 'Digital Files',
    heroImage: creatorEducatorImg,
    heroAlt: 'Digital tablet displaying structured study guide diagrams beside laptop and coffee',
    slugDisplay: 'storelly.in/@karthik',
    bgGradient: 'linear-gradient(170deg, #113820 0%, #081C10 100%)',
    accentBg: '#2D8A45',
    accentText: 'text-emerald-700',
    cardBg: '#E8F6EC',
    cardBorder: 'rgba(125, 204, 144, 0.32)',
    cardTitleColor: '#0D3318',
    cardSubColor: '#356141',
    ctaLabel: 'Get Instant Download',
    footerTag: 'Instant PDF Delivery • 0% Fee',
    cards: [
      { id: 'c3-1', title: 'Complete Visual DSA Notes', subtitle: '180 illustrated pages • PDF', price: '₹199', icon: 'file' },
      { id: 'c3-2', title: 'System Design Flowchart Kit', subtitle: 'Notion + high-res diagrams', price: '₹299', icon: 'file' },
      { id: 'c3-3', title: '1:1 Mock Interview Call', subtitle: '45-min feedback session', price: '₹499', icon: 'calendar' },
    ],
  },
  {
    id: 'creator-portfolio',
    themeName: 'Work Portfolio',
    dotColor: '#4F46E5',
    brandName: 'Riya UI Studio',
    brandTagline: 'Product Design, UI Kits & Quotes',
    categoryLabel: 'Freelance Portfolio',
    heroImage: creatorPortfolioImg,
    heroAlt: 'Product designer workspace with laptop showing clean mobile app interface wireframes',
    slugDisplay: 'storelly.in/@riyadesign',
    isLightTheme: true,
    bgGradient: 'linear-gradient(170deg, #EEF2FF 0%, #E0E7FF 100%)',
    accentBg: '#4F46E5',
    accentText: 'text-indigo-700',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(79, 70, 229, 0.16)',
    cardTitleColor: '#1E1B4B',
    cardSubColor: '#4338CA',
    ctaLabel: 'View Case Studies',
    footerTag: 'Portfolio + Custom Quote Links',
    cards: [
      { id: 'c4-1', title: 'FinTech App Case Study', subtitle: '+42% checkout conversion', icon: 'briefcase' },
      { id: 'c4-2', title: 'SaaS Figma UI Kit Pro', subtitle: '120+ mobile & web screens', price: '₹799', icon: 'file' },
      { id: 'c4-3', title: 'Request Project Quote', subtitle: 'Share brief & budget', icon: 'chat' },
    ],
  },
  {
    id: 'creator-events',
    themeName: 'Events & Workshops',
    dotColor: '#DB2777',
    brandName: 'Craft & Studio Live',
    brandTagline: 'Weekend Workshops & Live Cohorts',
    categoryLabel: 'Tickets & Seats',
    heroImage: creatorWorkshopImg,
    heroAlt: 'Sunlit creative workshop session with host presenting to engaged attendees',
    slugDisplay: 'storelly.in/@craftlive',
    bgGradient: 'linear-gradient(170deg, #3A0E2C 0%, #1B0614 100%)',
    accentBg: '#DB2777',
    accentText: 'text-pink-700',
    cardBg: '#FDF2F8',
    cardBorder: 'rgba(244, 114, 182, 0.35)',
    cardTitleColor: '#3B0D2C',
    cardSubColor: '#831843',
    ctaLabel: 'Reserve Your Seat',
    footerTag: 'QR E-Tickets • Seat Selection',
    cards: [
      { id: 'c5-1', title: 'Weekend Studio Masterclass', subtitle: 'Sat 5 PM IST • 12 seats left', price: '₹399', icon: 'ticket' },
      { id: 'c5-2', title: '2-Day Creator Launch Cohort', subtitle: 'Live session + workbook PDF', price: '₹999', icon: 'ticket' },
      { id: 'c5-3', title: 'Workshop Replay Bundle', subtitle: 'Instant HD video access', price: '₹249', icon: 'file' },
    ],
  },
];

export const PhoneShowcaseSlider: React.FC<PhoneShowcaseSliderProps> = ({
  id,
  variant,
  badgeLabel,
  headlineTop,
  headlineHighlight,
  subtitle,
  features,
  ctaLabel,
  trustItems,
  topLeftCallout,
  topRightCallout,
  urlCalloutLabel,
  slides,
  reverseLayout = false,
  sectionBgClass = 'bg-[var(--bg)]',
  onPrimaryAction,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Zero-lag GPU circular 3D orbit physics refs (ZERO React re-renders per frame!)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const orbitDotRef = useRef<HTMLDivElement | null>(null);

  // Monotonic step counter so orbiting wraps infinitely in a true circle without jumping
  const targetStepRef = useRef<number>(0);
  const currentStepRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartStepRef = useRef<number>(0);
  const isVisibleRef = useRef<boolean>(true);
  const compactRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  const total = slides.length;
  const activeSlide = slides[activeIndex];
  const isVendor = variant === 'vendor';

  // Normalize any monotonic step into 0..total-1
  const normalizeIndex = useCallback(
    (step: number) => ((Math.round(step) % total) + total) % total,
    [total]
  );

  // Move continuously around the 3D circle in the shortest angular direction
  const stepToIndex = useCallback(
    (targetIdx: number) => {
      const currentRounded = Math.round(targetStepRef.current);
      const currentMod = ((currentRounded % total) + total) % total;
      let delta = targetIdx - currentMod;
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;
      targetStepRef.current = currentRounded + delta;
      setActiveIndex(targetIdx);
      setSelectedCardId(null);
    },
    [total]
  );

  const handleNext = useCallback(() => {
    targetStepRef.current = Math.round(targetStepRef.current) + 1;
    setActiveIndex(normalizeIndex(targetStepRef.current));
    setSelectedCardId(null);
  }, [normalizeIndex]);

  const handlePrev = useCallback(() => {
    targetStepRef.current = Math.round(targetStepRef.current) - 1;
    setActiveIndex(normalizeIndex(targetStepRef.current));
    setSelectedCardId(null);
  }, [normalizeIndex]);

  // Responsive metrics & reduced-motion preference check
  useEffect(() => {
    const updateMetrics = () => {
      compactRef.current = window.innerWidth < 640;
      reducedMotionRef.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    };
    updateMetrics();
    window.addEventListener('resize', updateMetrics, { passive: true });
    return () => window.removeEventListener('resize', updateMetrics);
  }, []);

  // Only run rAF loop while section is near the viewport (saves CPU/GPU battery)
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '180px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Silky 60fps/120fps True 3D Circular Floating Orbit Engine
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!isVisibleRef.current) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      // Critically-damped spring interpolation toward targetStep for buttery orbital glide
      if (!isDraggingRef.current) {
        const displacement = targetStepRef.current - currentStepRef.current;
        const stiffness = 68;
        const damping = 15.5;
        const accel = displacement * stiffness - velocityRef.current * damping;
        velocityRef.current += accel * dt;
        currentStepRef.current += velocityRef.current * dt;

        if (Math.abs(displacement) < 0.0005 && Math.abs(velocityRef.current) < 0.0005) {
          currentStepRef.current = targetStepRef.current;
          velocityRef.current = 0;
        }
      }

      const compact = compactRef.current;
      const reduced = reducedMotionRef.current;
      const radiusX = compact ? 132 : 178;
      const radiusY = compact ? 16 : 22;
      const stepAngle = (Math.PI * 2) / total;

      for (let i = 0; i < total; i++) {
        const node = slideRefs.current[i];
        if (!node) continue;

        // Angle around the 3D circular orbit (0 = front center)
        const theta = (i - currentStepRef.current) * stepAngle;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta); // +1 = front, -1 = back

        // Smooth depth factor from 0 (back of circle) to 1 (front center)
        const depth01 = (cosT + 1) * 0.5;

        const x = sinT * radiusX;
        // Gentle floating levitation ("teliyaduthu") with organic per-phone phase
        const floatBob = reduced ? 0 : Math.sin(elapsed * 1.85 + i * 1.25) * (4 + depth01 * 4.5);
        const y = (1 - cosT) * radiusY + floatBob;
        const z = cosT * 110; // True 3D depth in perspective space
        const scale = (compact ? 0.68 : 0.72) + depth01 * (compact ? 0.32 : 0.28);
        const rotateY = -sinT * (compact ? 18 : 26);
        const rotateZ = sinT * (compact ? 3.5 : 4.5);

        // Smooth opacity around the circle so back phones softly recede behind front phone
        let opacity: number;
        if (compact) {
          opacity = depth01 > 0.58 ? 0.38 + ((depth01 - 0.58) / 0.42) * 0.62 : Math.max(0, (depth01 - 0.35) * 1.4);
        } else {
          opacity = depth01 > 0.45 ? 0.48 + ((depth01 - 0.45) / 0.55) * 0.52 : 0.14 + depth01 * 0.75;
        }

        const zIndex = Math.round(depth01 * 30) + 5;

        node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        node.style.opacity = opacity.toFixed(3);
        node.style.zIndex = String(zIndex);
        node.style.pointerEvents = depth01 > 0.52 ? 'auto' : 'none';
      }

      // Gently animate the traveling orbital light beacon along the circular base ring
      if (orbitDotRef.current && !reduced) {
        const ringAngle = elapsed * 0.75 + currentStepRef.current * stepAngle;
        const rx = compact ? 136 : 196;
        const ry = compact ? 22 : 28;
        const bx = Math.sin(ringAngle) * rx;
        const by = Math.cos(ringAngle) * ry;
        orbitDotRef.current.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [total]);

  // Smooth auto-orbit one slide at a time; pauses on hover or user drag
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      handleNext();
    }, 4400);
    return () => window.clearInterval(timer);
  }, [isPaused, handleNext]);

  const handleCopyPreviewUrl = () => {
    const fullUrl = `https://${activeSlide.slugDisplay}`;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedSlug(true);
    window.setTimeout(() => setCopiedSlug(false), 1800);
  };

  // Smooth touch & pointer orbital drag handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    isDraggingRef.current = true;
    dragStartXRef.current = e.touches[0].clientX;
    dragStartStepRef.current = currentStepRef.current;
    velocityRef.current = 0;
    setIsPaused(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current) return;
    const dx = dragStartXRef.current - e.touches[0].clientX;
    currentStepRef.current = dragStartStepRef.current + dx / 210;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const dx = dragStartXRef.current - e.changedTouches[0].clientX;
    let snapped = Math.round(currentStepRef.current);
    // Quick flick threshold for snappy 1-by-1 swipes
    if (Math.abs(dx) > 32 && snapped === Math.round(dragStartStepRef.current)) {
      snapped += dx > 0 ? 1 : -1;
    }
    targetStepRef.current = snapped;
    setActiveIndex(normalizeIndex(snapped));
    setSelectedCardId(null);
  };

  return (
    <section
      id={id}
      className={`py-20 lg:py-28 ${sectionBgClass} border-b border-[var(--border)] relative overflow-hidden`}
    >
      {/* Soft ambient accent glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-24 top-1/4 w-[520px] h-[220px] -rotate-35 rounded-full blur-3xl opacity-30 ${
          isVendor ? 'bg-[var(--g200)]' : 'bg-indigo-200 dark:bg-indigo-900/40'
        }`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div
          className={`flex flex-col ${
            reverseLayout ? 'lg:flex-row-reverse' : 'lg:flex-row'
          } items-center gap-12 lg:gap-14 xl:gap-16`}
        >
          {/* ==========================================================
              LEFT / TEXT & INTERACTIVE FEATURE STEPS COLUMN
             ========================================================== */}
          <div className="w-full lg:w-[46%] space-y-7">
            {/* Section Label */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] text-xs font-bold text-[var(--t1)]">
              {isVendor ? (
                <Store className="w-4 h-4 text-[var(--g600)] shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              )}
              <span>{badgeLabel}</span>
            </div>

            {/* Editorial Headline */}
            <div className="space-y-4">
              <h2 className="text-3xl sm:text-4xl xl:text-[44px] font-heading font-black tracking-tight leading-[1.12] text-[var(--t1)] [text-wrap:balance]">
                <span className="block">{headlineTop}</span>
                <span
                  className={`block italic mt-1 ${
                    isVendor
                      ? 'text-[var(--g600)]'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {headlineHighlight}
                </span>
              </h2>
              <div
                className={`h-[3px] w-48 sm:w-64 rounded-full ${
                  isVendor
                    ? 'bg-gradient-to-r from-[var(--g600)] via-[var(--g400)] to-transparent'
                    : 'bg-gradient-to-r from-indigo-600 via-purple-400 to-transparent'
                }`}
              />
              <p className="text-base sm:text-lg text-[var(--t2)] font-medium leading-relaxed max-w-xl">
                {subtitle}
              </p>
            </div>

            {/* 3 Interactive Feature Rows (Clicking orbits smoothly to matching phone) */}
            <div className="space-y-3 pt-1">
              {features.map((feat, idx) => {
                const isHighlighted = activeIndex === feat.slideIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      stepToIndex(feat.slideIndex);
                      setIsPaused(true);
                    }}
                    className={`w-full text-left flex items-start gap-4 p-3 rounded-2xl transition-colors duration-200 cursor-pointer group ${
                      isHighlighted
                        ? 'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)]'
                        : 'border border-transparent hover:bg-[var(--card)]/70 hover:border-[var(--border)]'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors border ${
                        isVendor
                          ? isHighlighted
                            ? 'bg-[var(--g600)] text-white border-[var(--g600)]'
                            : 'bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)] group-hover:bg-[var(--g200)]/60'
                          : isHighlighted
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60 group-hover:bg-indigo-100/70'
                      }`}
                    >
                      {feat.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-heading font-bold text-base text-[var(--t1)] leading-snug">
                        {feat.title}
                      </h3>
                      <p className="text-sm text-[var(--t2)] mt-0.5 leading-relaxed">
                        {feat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Primary CTA Button + Clean Trust Line */}
            <div className="space-y-4 pt-2">
              <button
                type="button"
                onClick={onPrimaryAction}
                className={`inline-flex items-center justify-center gap-2.5 font-heading font-bold text-base px-8 py-4 rounded-full shadow-lg transition-transform duration-150 active:scale-95 w-full sm:w-auto cursor-pointer whitespace-nowrap ${
                  isVendor
                    ? 'bg-[var(--g600)] hover:bg-[var(--g700)] text-white shadow-emerald-600/25'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/25'
                }`}
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[var(--t2)]">
                {trustItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5">
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isVendor ? 'text-[var(--g600)]' : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ==========================================================
              RIGHT / ZERO-LAG 3D CIRCULAR FLOATING SMARTPHONE ORBIT
             ========================================================== */}
          <div
            className="w-full lg:w-[54%] flex flex-col items-center justify-center"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            {/* 3D Perspective Orbital Stage */}
            <div
              ref={stageRef}
              className="relative w-full max-w-[620px] h-[560px] sm:h-[615px] md:h-[630px] flex items-center justify-center overflow-hidden sm:overflow-visible touch-pan-y"
              style={{ perspective: '1250px', perspectiveOrigin: '50% 48%' }}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* Dual 3D Circular Orbital Ring Track beneath the Floating Phones */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-7 sm:bottom-8 inset-x-0 flex items-center justify-center z-0"
              >
                {/* Outer luminous orbit ellipse */}
                <div
                  className={`relative w-[290px] sm:w-[430px] h-[48px] sm:h-[62px] rounded-full border-2 flex items-center justify-center ${
                    isVendor
                      ? 'border-[var(--g400)]/45 bg-[radial-gradient(ellipse_at_center,rgba(58,164,85,0.16),transparent_70%)]'
                      : 'border-indigo-400/45 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.16),transparent_70%)]'
                  }`}
                >
                  {/* Inner dashed circular ring */}
                  <div
                    className={`w-[74%] h-[62%] rounded-full border border-dashed ${
                      isVendor ? 'border-[var(--g500)]/35' : 'border-indigo-500/35'
                    }`}
                  />
                  {/* Floating grounded soft shadow directly below center phone */}
                  <div className="absolute w-44 sm:w-52 h-6 rounded-full bg-black/22 dark:bg-black/50 blur-md" />
                  {/* Smooth orbiting light beacon traveling around the circle */}
                  <div
                    ref={orbitDotRef}
                    className={`absolute w-2.5 h-2.5 rounded-full will-change-transform ${
                      isVendor
                        ? 'bg-[var(--g500)] shadow-[0_0_12px_3px_rgba(45,138,69,0.7)]'
                        : 'bg-indigo-500 shadow-[0_0_12px_3px_rgba(99,102,241,0.7)]'
                    }`}
                  />
                </div>
              </div>

              {/* Floating Callout 1: Top-Left */}
              <div className="hidden sm:flex flex-col items-start absolute left-0 md:left-1 top-10 z-40 pointer-events-none">
                <div className="bg-[var(--card)] border border-[var(--border)] shadow-md rounded-full px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-[var(--t1)]">
                  <Layers className={`w-3.5 h-3.5 ${isVendor ? 'text-[var(--g600)]' : 'text-indigo-600'}`} />
                  <span>{topLeftCallout}</span>
                </div>
                <svg
                  className={`w-10 h-7 ml-8 -mt-0.5 ${isVendor ? 'text-[var(--g500)]' : 'text-indigo-500'}`}
                  viewBox="0 0 44 30"
                  fill="none"
                >
                  <path d="M4 2 C 6 18, 22 24, 38 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M33 14 L 39 18 L 34 23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* Floating Callout 2: Top-Right */}
              <div className="hidden sm:flex flex-col items-end absolute right-0 md:right-1 top-5 z-40 pointer-events-none">
                <div className="bg-[var(--card)] border border-[var(--border)] shadow-md rounded-full px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-[var(--t1)]">
                  <BarChart3 className={`w-3.5 h-3.5 ${isVendor ? 'text-[var(--g600)]' : 'text-indigo-600'}`} />
                  <span>{topRightCallout}</span>
                </div>
                <svg
                  className={`w-10 h-7 mr-8 -mt-0.5 ${isVendor ? 'text-[var(--g500)]' : 'text-indigo-500'}`}
                  viewBox="0 0 44 30"
                  fill="none"
                >
                  <path d="M40 2 C 38 18, 22 24, 6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M11 14 L 5 18 L 10 23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* ALL 5 REALISTIC HARDWARE SMARTPHONES ON THE 3D CIRCULAR ORBIT */}
              {slides.map((slide, idx) => {
                const isCenter = idx === activeIndex;
                const isLight = Boolean(slide.isLightTheme);

                return (
                  <div
                    key={slide.id}
                    ref={(el) => {
                      slideRefs.current[idx] = el;
                    }}
                    style={{
                      willChange: 'transform, opacity',
                      backfaceVisibility: 'hidden',
                      transformStyle: 'preserve-3d',
                    }}
                    onClick={() => {
                      if (!isCenter) {
                        stepToIndex(idx);
                        setIsPaused(true);
                      }
                    }}
                    className={`absolute select-none ${!isCenter ? 'cursor-pointer' : ''}`}
                  >
                    {/* ========================================================
                        REALISTIC 3D TITANIUM FLAGSHIP SMARTPHONE CHASSIS
                       ======================================================== */}
                    <div className="relative">
                      {/* Physical Left Metallic Volume & Action Buttons */}
                      <div
                        aria-hidden="true"
                        className="absolute -left-[3px] top-[92px] w-[3px] h-6 rounded-l-sm bg-gradient-to-b from-[#7B808A] via-[#3A3E46] to-[#656A74]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -left-[3px] top-[132px] w-[3px] h-11 rounded-l-sm bg-gradient-to-b from-[#7B808A] via-[#3A3E46] to-[#656A74]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -left-[3px] top-[186px] w-[3px] h-11 rounded-l-sm bg-gradient-to-b from-[#7B808A] via-[#3A3E46] to-[#656A74]"
                      />
                      {/* Physical Right Metallic Power Button */}
                      <div
                        aria-hidden="true"
                        className="absolute -right-[3px] top-[146px] w-[3px] h-16 rounded-r-sm bg-gradient-to-b from-[#7B808A] via-[#3A3E46] to-[#656A74]"
                      />

                      {/* Outer Brushed Titanium Metallic Bezel (static cached shadow = zero lag) */}
                      <div
                        className="w-[266px] sm:w-[284px] md:w-[296px] rounded-[42px] sm:rounded-[46px] p-[2.5px] shadow-[0_26px_52px_-16px_rgba(10,20,14,0.48)]"
                        style={{
                          background:
                            'linear-gradient(145deg, #7C828D 0%, #24272D 28%, #101216 58%, #525760 100%)',
                        }}
                      >
                        {/* Deep Obsidian Inner OLED Frame */}
                        <div className="w-full rounded-[39.5px] sm:rounded-[43.5px] p-[6.5px] bg-[#090B0E] ring-1 ring-inset ring-white/12">
                          {/* Curved OLED Display Surface */}
                          <div
                            className="relative w-full h-[496px] sm:h-[530px] md:h-[546px] rounded-[33px] sm:rounded-[37px] overflow-hidden flex flex-col justify-between"
                            style={{ background: slide.bgGradient }}
                          >
                            {/* Subtle Diagonal Gorilla Glass Reflection Sheen */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 z-30 rounded-[33px] sm:rounded-[37px]"
                              style={{
                                background:
                                  'linear-gradient(128deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.03) 26%, transparent 48%)',
                              }}
                            />

                            {/* REAL HIGH-RES PHOTO HERO BANNER INSIDE PHONE */}
                            <div className="relative h-[170px] sm:h-[184px] w-full shrink-0 overflow-hidden">
                              <img
                                src={slide.heroImage}
                                alt={slide.heroAlt}
                                referrerPolicy="no-referrer"
                                decoding="async"
                                className="w-full h-full object-cover object-center"
                              />
                              {/* Measured contrast scrim for legible status bar & brand name */}
                              <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/10 to-black/80" />

                              {/* Realistic iOS Status Bar + Dynamic Island with Selfie Lens */}
                              <div className="absolute top-0 inset-x-0 px-4 pt-2.5 flex items-center justify-between text-[10px] font-bold text-white/95 z-20">
                                <span className="tabular-nums tracking-tight">9:41</span>
                                {/* Dynamic Island with camera lens glint */}
                                <div className="w-[74px] h-[20px] bg-[#060709] rounded-full flex items-center justify-end pr-2 shadow-inner ring-1 ring-white/10">
                                  <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#1B2B4B] via-[#0B1220] to-[#3B6998] ring-1 ring-white/15" />
                                </div>
                                <div className="flex items-center gap-1">
                                  <Wifi className="w-3 h-3 text-white/90" />
                                  <div className="flex items-center">
                                    <div className="w-4 h-2 rounded-[2.5px] border border-white/85 p-[1px]">
                                      <div className="w-full h-full bg-white rounded-[1px]" />
                                    </div>
                                    <div className="w-[1.5px] h-1 bg-white/85 rounded-r-[1px] ml-[0.5px]" />
                                  </div>
                                </div>
                              </div>

                              {/* Store / Creator Identity Overlay */}
                              <div className="absolute bottom-2.5 inset-x-3.5 flex items-end justify-between gap-2 text-left z-10">
                                <div className="min-w-0 flex-1">
                                  <span className="inline-block text-[9px] font-extrabold uppercase tracking-wider text-white/95 bg-black/55 px-2 py-0.5 rounded-md mb-1">
                                    {slide.categoryLabel}
                                  </span>
                                  <h4 className="font-heading font-black text-[15px] sm:text-base text-white leading-tight truncate">
                                    {slide.brandName}
                                  </h4>
                                  <p className="text-[10.5px] text-white/85 truncate leading-snug">
                                    {slide.brandTagline}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Interactive Product / Creator Cards Stack */}
                            <div className="relative z-10 px-3 pt-3 pb-1.5 space-y-2 flex-1 overflow-hidden">
                              {slide.cards.map((card) => {
                                const isSelected = isCenter && selectedCardId === card.id;
                                return (
                                  <button
                                    key={card.id}
                                    type="button"
                                    disabled={!isCenter}
                                    onClick={(e) => {
                                      if (!isCenter) return;
                                      e.stopPropagation();
                                      setSelectedCardId(isSelected ? null : card.id);
                                      setIsPaused(true);
                                    }}
                                    className={`w-full text-left rounded-2xl px-2.5 py-2 sm:px-3 sm:py-2.5 flex items-center gap-2.5 transition-transform duration-150 ${
                                      isCenter
                                        ? 'cursor-pointer hover:scale-[1.015] active:scale-[0.985]'
                                        : 'pointer-events-none'
                                    } ${isSelected ? 'ring-2 ring-emerald-400' : ''}`}
                                    style={{
                                      backgroundColor: slide.cardBg,
                                      border: `1px solid ${slide.cardBorder}`,
                                    }}
                                  >
                                    <div className="w-8 h-8 rounded-xl bg-white shadow-2xs flex items-center justify-center shrink-0">
                                      {renderCardIcon(card.icon, slide.accentText)}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div
                                        className="text-[11.5px] sm:text-xs font-extrabold leading-tight truncate"
                                        style={{ color: slide.cardTitleColor }}
                                      >
                                        {card.title}
                                      </div>
                                      <div
                                        className="text-[9.5px] sm:text-[10px] leading-tight truncate mt-0.5"
                                        style={{ color: slide.cardSubColor }}
                                      >
                                        {isSelected
                                          ? isVendor
                                            ? 'Added to WhatsApp cart preview'
                                            : 'Tap below to create your own'
                                          : card.subtitle}
                                      </div>
                                    </div>

                                    <div className="shrink-0 flex flex-col items-end gap-0.5">
                                      {card.price ? (
                                        <span
                                          className="text-[11px] font-black tabular-nums"
                                          style={{ color: slide.cardTitleColor }}
                                        >
                                          {card.price}
                                        </span>
                                      ) : null}
                                      <span
                                        className="w-4 h-4 rounded-full flex items-center justify-center opacity-75"
                                        style={{ color: slide.cardTitleColor }}
                                      >
                                        {isSelected ? (
                                          <Check className="w-3 h-3 text-emerald-700" />
                                        ) : isVendor && card.price ? (
                                          <Plus className="w-3 h-3" />
                                        ) : (
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        )}
                                      </span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Phone Action Button + Authentic Bottom Home Indicator */}
                            <div className="relative z-10 px-3 pt-1 pb-2.5 space-y-2">
                              <button
                                type="button"
                                disabled={!isCenter}
                                onClick={(e) => {
                                  if (!isCenter) return;
                                  e.stopPropagation();
                                  onPrimaryAction();
                                }}
                                className={`w-full py-2.5 px-3 rounded-xl text-[11.5px] font-bold text-white flex items-center justify-center gap-1.5 shadow-sm transition-transform duration-150 ${
                                  isCenter
                                    ? 'hover:brightness-110 active:scale-[0.98] cursor-pointer'
                                    : 'pointer-events-none opacity-90'
                                }`}
                                style={{ backgroundColor: slide.accentBg }}
                              >
                                {isVendor ? (
                                  <span className="shrink-0 flex items-center">
                                    <FaWhatsapp size={14} />
                                  </span>
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span className="truncate">
                                  {isCenter && selectedCardId
                                    ? isVendor
                                      ? 'Send Selected on WhatsApp'
                                      : 'Build This Page Free'
                                    : slide.ctaLabel}
                                </span>
                              </button>

                              <div className="flex items-center justify-center gap-1.5 text-[9.5px] font-semibold">
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    isLight ? 'text-slate-600' : 'text-white/75'
                                  }`}
                                >
                                  <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                                  <span>{slide.footerTag}</span>
                                </span>
                              </div>

                              {/* Realistic iOS Home Bar */}
                              <div className="flex justify-center pt-0.5">
                                <div
                                  className={`w-24 h-1 rounded-full ${
                                    isLight ? 'bg-slate-900/25' : 'bg-white/35'
                                  }`}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Floating Callout 3: Bottom-Right Interactive Copyable URL */}
              <button
                type="button"
                onClick={handleCopyPreviewUrl}
                title="Click to copy demo link"
                className="hidden sm:flex items-center gap-2.5 absolute right-0 md:right-1 bottom-11 z-40 bg-[var(--card)] hover:bg-[var(--g100)]/40 border border-[var(--border)] shadow-lg rounded-2xl px-3.5 py-2.5 text-left transition-transform duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer"
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isVendor
                      ? 'bg-[var(--g100)] text-[var(--g700)]'
                      : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300'
                  }`}
                >
                  {copiedSlug ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-[var(--t1)] leading-tight flex items-center gap-1.5">
                    <span>{copiedSlug ? 'Link copied!' : urlCalloutLabel}</span>
                    {!copiedSlug && <Copy className="w-2.5 h-2.5 text-[var(--t3)]" />}
                  </div>
                  <div
                    className={`text-[10.5px] font-mono font-bold truncate max-w-[165px] mt-0.5 ${
                      isVendor ? 'text-[var(--g600)]' : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {activeSlide.slugDisplay}
                  </div>
                </div>
              </button>
            </div>

            {/* Mobile-Friendly Dynamic URL Pill */}
            <button
              type="button"
              onClick={handleCopyPreviewUrl}
              className="sm:hidden mt-1 mb-2 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-xs text-xs font-mono font-bold text-[var(--t1)] active:scale-95 transition cursor-pointer"
            >
              {copiedSlug ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Link2 className={`w-3.5 h-3.5 shrink-0 ${isVendor ? 'text-[var(--g600)]' : 'text-indigo-600'}`} />
              )}
              <span className="truncate max-w-[200px]">
                {copiedSlug ? 'Copied!' : activeSlide.slugDisplay}
              </span>
            </button>

            {/* Carousel Controls Bar (Circular 1-by-1 Arrows + Theme Dots + Counter) */}
            <div className="mt-2 sm:mt-3 flex flex-col items-center gap-2.5">
              <div className="flex items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    handlePrev();
                    setIsPaused(true);
                  }}
                  aria-label="Previous template"
                  className="w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-sm hover:shadow-md flex items-center justify-center text-[var(--t1)] hover:border-[var(--g400)] transition active:scale-90 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Color-coded Theme Dots */}
                <div className="flex items-center gap-2 px-1" role="tablist" aria-label="Template slides">
                  {slides.map((slide, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Show ${slide.themeName}`}
                        onClick={() => {
                          stepToIndex(idx);
                          setIsPaused(true);
                        }}
                        className={`rounded-full transition-transform duration-150 cursor-pointer flex items-center justify-center ${
                          isCurrent
                            ? 'w-5 h-5 ring-2 ring-offset-2 ring-[var(--t1)]/40 ring-offset-[var(--bg)] scale-105'
                            : 'w-2.5 h-2.5 opacity-60 hover:opacity-100 hover:scale-125'
                        }`}
                        style={{ backgroundColor: slide.dotColor }}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleNext();
                    setIsPaused(true);
                  }}
                  aria-label="Next template"
                  className="w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-sm hover:shadow-md flex items-center justify-center text-[var(--t1)] hover:border-[var(--g400)] transition active:scale-90 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Active Theme Name + Counter + Auto-Orbit Toggle */}
              <div className="flex items-center gap-3 text-xs">
                <span className="font-heading font-bold text-[var(--t1)]">
                  {activeSlide.themeName}
                </span>
                <span className="text-[var(--t3)] font-mono tabular-nums font-semibold">
                  {activeIndex + 1} / {total}
                </span>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume orbit' : 'Pause orbit'}
                  title={isPaused ? 'Resume orbit' : 'Pause orbit'}
                  className="p-1 rounded-md text-[var(--t3)] hover:text-[var(--t1)] hover:bg-[var(--card)] transition cursor-pointer"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
