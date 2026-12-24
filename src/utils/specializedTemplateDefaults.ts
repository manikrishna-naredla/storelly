import type {
  SpecializedBgPreset,
  SpecializedSocialLinks,
  SpecializedTemplateData,
  SpecializedTemplateId,
  SpecializedThemeConfig,
} from '../types/specializedTemplates';
import type { BusinessProfile } from '../types';

import weddingImg from '../assets/images/creator_live_workshop_1797173550288.jpg';
import hotelImg from '../assets/images/vendor_hotel_resort_1797329476940.jpg';
import realEstateImg from '../assets/images/vendor_realestate_decor_1797329478042.jpg';
import printingImg from '../assets/images/standee_shop_counter_1797215346407.jpg';
import uiPortfolioImg from '../assets/images/creator_ui_portfolio_1797173548761.jpg';
import educatorImg from '../assets/images/creator_educator_notes_1797173550104.jpg';
import foodImg from '../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import sweetsImg from '../assets/images/vendor_sweets_pickles_1797173545757.jpg';
import leaderImg from '../assets/images/testimonial_rahul_creator_1797215347330.jpg';
import clinicImg from '../assets/images/vendor_clinic_healthcare_1797329476874.jpg';

export interface BgPresetMeta {
  id: SpecializedBgPreset;
  label: string;
  swatchStyle: string;
  pageStyle: string;
  cardClass: string;
  textPrimaryClass: string;
  textMutedClass: string;
  borderClass: string;
  defaultAccent: string;
  isDark: boolean;
}

export const SPECIALIZED_BG_PRESETS: BgPresetMeta[] = [
  {
    id: 'forest_emerald',
    label: 'Forest Emerald',
    swatchStyle: 'linear-gradient(135deg, #ECFDF3 0%, #D1FAE5 50%, #14532D 100%)',
    pageStyle: 'linear-gradient(180deg, #F0FAF4 0%, #E6F4EC 55%, #F8FCF9 100%)',
    cardClass: 'bg-white border-emerald-200/80 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-emerald-200/80',
    defaultAccent: '#14532D',
    isDark: false,
  },
  {
    id: 'royal_wedding_gold',
    label: 'Royal Wedding Gold',
    swatchStyle: 'linear-gradient(135deg, #FFFBEB 0%, #FDE68A 50%, #92400E 100%)',
    pageStyle: 'linear-gradient(180deg, #FFF9EB 0%, #FBF0D5 55%, #FFFDF8 100%)',
    cardClass: 'bg-[#FFFDF8] border-amber-300/70 text-[#231B0E]',
    textPrimaryClass: 'text-[#231B0E]',
    textMutedClass: 'text-stone-600',
    borderClass: 'border-amber-200/90',
    defaultAccent: '#B45309',
    isDark: false,
  },
  {
    id: 'saffron_tiranga',
    label: 'Saffron & Tiranga Heritage',
    swatchStyle: 'linear-gradient(180deg, #FF9933 0%, #FFFFFF 50%, #138808 100%)',
    pageStyle: 'linear-gradient(180deg, #FFF3E6 0%, #FFFFFF 48%, #EAF6EC 100%)',
    cardClass: 'bg-white/95 border-orange-200/80 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-orange-200/70',
    defaultAccent: '#C2410C',
    isDark: false,
  },
  {
    id: 'midnight_executive',
    label: 'Midnight Executive',
    swatchStyle: 'linear-gradient(135deg, #0F172A 0%, #1E293B 60%, #334155 100%)',
    pageStyle: 'linear-gradient(180deg, #090F1D 0%, #0F172A 55%, #111C33 100%)',
    cardClass: 'bg-[#132038] border-slate-700/80 text-slate-50',
    textPrimaryClass: 'text-white',
    textMutedClass: 'text-slate-300',
    borderClass: 'border-slate-700/80',
    defaultAccent: '#10B981',
    isDark: true,
  },
  {
    id: 'rose_silk',
    label: 'Rose Silk',
    swatchStyle: 'linear-gradient(135deg, #FFF1F2 0%, #FECDD3 55%, #9F1239 100%)',
    pageStyle: 'linear-gradient(180deg, #FFF5F6 0%, #FFE8EC 55%, #FFF9FA 100%)',
    cardClass: 'bg-white border-rose-200/80 text-[#1F1218]',
    textPrimaryClass: 'text-[#1F1218]',
    textMutedClass: 'text-rose-950/70',
    borderClass: 'border-rose-200/80',
    defaultAccent: '#9F1239',
    isDark: false,
  },
  {
    id: 'oceanic_teal',
    label: 'Oceanic Teal',
    swatchStyle: 'linear-gradient(135deg, #F0FDFA 0%, #99F6E4 55%, #0F766E 100%)',
    pageStyle: 'linear-gradient(180deg, #EFFCF9 0%, #DCF5F0 55%, #F7FDFB 100%)',
    cardClass: 'bg-white border-teal-200/80 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-teal-200/80',
    defaultAccent: '#0F766E',
    isDark: false,
  },
  {
    id: 'warm_sand',
    label: 'Warm Sand',
    swatchStyle: 'linear-gradient(135deg, #FAF6F0 0%, #EADBC8 60%, #9A7B56 100%)',
    pageStyle: 'linear-gradient(180deg, #F8F3EC 0%, #EFE6D8 55%, #FBF8F3 100%)',
    cardClass: 'bg-[#FFFDF9] border-stone-300/70 text-[#1F1A14]',
    textPrimaryClass: 'text-[#1F1A14]',
    textMutedClass: 'text-stone-600',
    borderClass: 'border-stone-300/70',
    defaultAccent: '#7C5A34',
    isDark: false,
  },
  {
    id: 'minimal_white',
    label: 'Minimal White',
    swatchStyle: 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 100%)',
    pageStyle: '#F8FAFC',
    cardClass: 'bg-white border-slate-200 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-slate-200',
    defaultAccent: '#14532D',
    isDark: false,
  },
  {
    id: 'slate_pro',
    label: 'Slate Pro',
    swatchStyle: 'linear-gradient(135deg, #E2E8F0 0%, #94A3B8 55%, #1E293B 100%)',
    pageStyle: 'linear-gradient(180deg, #E8EEF5 0%, #F1F5F9 60%, #E2E8F0 100%)',
    cardClass: 'bg-white border-slate-300/80 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-slate-300/80',
    defaultAccent: '#1E3A8A',
    isDark: false,
  },
  {
    id: 'custom_image',
    label: 'Custom Wallpaper',
    swatchStyle: 'linear-gradient(135deg, #14532D 0%, #0F172A 100%)',
    pageStyle: '#0F172A',
    cardClass: 'bg-white/92 backdrop-blur-md border-white/60 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-slate-200/80',
    defaultAccent: '#14532D',
    isDark: false,
  },
];

export const SPECIALIZED_ACCENT_SWATCHES: { hex: string; name: string }[] = [
  { hex: '#14532D', name: 'Forest Green' },
  { hex: '#B45309', name: 'Royal Gold' },
  { hex: '#C2410C', name: 'Saffron' },
  { hex: '#1E3A8A', name: 'Royal Blue' },
  { hex: '#9F1239', name: 'Rose Crimson' },
  { hex: '#0F766E', name: 'Ocean Teal' },
  { hex: '#4338CA', name: 'Indigo' },
  { hex: '#0F172A', name: 'Obsidian' },
];

export const SPECIALIZED_TEMPLATE_META: Record<
  SpecializedTemplateId,
  {
    id: SpecializedTemplateId;
    title: string;
    shortTitle: string;
    description: string;
    defaultBg: SpecializedBgPreset;
    defaultAccent: string;
    previewImage: string;
  }
> = {
  wedding: {
    id: 'wedding',
    title: 'Weddings & Functions',
    shortTitle: 'Wedding Invite',
    description: 'Couple header, schedule, Google Maps venue, photo gallery & Free Guest RSVP QR Pass.',
    defaultBg: 'royal_wedding_gold',
    defaultAccent: '#B45309',
    previewImage: weddingImg,
  },
  real_estate: {
    id: 'real_estate',
    title: 'Real Estate & Developers',
    shortTitle: 'Real Estate',
    description: 'Property showcase, ₹ price & specs, video tour, Maps pin & Free Site Visit form.',
    defaultBg: 'minimal_white',
    defaultAccent: '#14532D',
    previewImage: realEstateImg,
  },
  printing_agency: {
    id: 'printing_agency',
    title: 'Printing Shops & Design Agencies',
    shortTitle: 'Printing Agency',
    description: 'Services grid, samples, Get Quote form, plus Client Page Creator & Print QR Studio.',
    defaultBg: 'forest_emerald',
    defaultAccent: '#14532D',
    previewImage: printingImg,
  },
  coaching: {
    id: 'coaching',
    title: 'Colleges, Coaching & Teachers',
    shortTitle: 'Coaching & PDFs',
    description: 'Educator banner, Free PDF notes with Name + WhatsApp lead gate & online class links.',
    defaultBg: 'slate_pro',
    defaultAccent: '#1E3A8A',
    previewImage: educatorImg,
  },
  restaurant: {
    id: 'restaurant',
    title: 'Hotels, Restaurants & Dhabas',
    shortTitle: 'QR Table Menu',
    description: 'Visual food menu with Veg/Non-Veg badges, ₹ prices, Pay at Counter & Table QR.',
    defaultBg: 'warm_sand',
    defaultAccent: '#9F1239',
    previewImage: foodImg,
  },
  leader_trust: {
    id: 'leader_trust',
    title: 'Leaders, Public Figures & Trusts',
    shortTitle: 'Leader / Trust',
    description: 'Profile & role, Awards timeline, Completed Works gallery, Grievance box & Volunteer QR ID.',
    defaultBg: 'saffron_tiranga',
    defaultAccent: '#14532D',
    previewImage: leaderImg,
  },
};

const LEGACY_BG_MAP: Record<string, SpecializedBgPreset> = {
  clean_white: 'minimal_white',
  soft_mint: 'forest_emerald',
  warm_cream: 'warm_sand',
  royal_navy: 'midnight_executive',
};

export function getBgPresetMeta(preset?: SpecializedBgPreset): BgPresetMeta {
  const normalized = (preset && LEGACY_BG_MAP[preset]) || preset || 'minimal_white';
  return (
    SPECIALIZED_BG_PRESETS.find((p) => p.id === normalized) ||
    SPECIALIZED_BG_PRESETS.find((p) => p.id === 'minimal_white')!
  );
}

export function safeExternalUrl(raw?: string | null): string | null {
  const val = (raw || '').trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) return val;
  if (/^www\./i.test(val)) return `https://${val}`;
  return null;
}

export function buildCleanPhoneDigits(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function createItemId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getFutureDateIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

function extractInitialSocials(business?: Partial<BusinessProfile>): SpecializedSocialLinks {
  const dict =
    business?.socials ||
    (!Array.isArray(business?.socialLinks) ? business?.socialLinks : undefined) ||
    {};
  return {
    instagram: dict.instagram || '',
    youtube: dict.youtube || '',
    facebook: dict.facebook || '',
    twitter: dict.twitter || '',
    whatsapp: business?.whatsapp || business?.phone || '',
    phone: business?.phone || business?.whatsapp || '',
    website: dict.website || '',
  };
}

export function buildDefaultSpecializedData(
  templateId: SpecializedTemplateId,
  business?: Partial<BusinessProfile>
): SpecializedTemplateData {
  const meta = SPECIALIZED_TEMPLATE_META[templateId];
  const phone = business?.whatsapp || business?.phone || '';
  const name = business?.name || meta.title;
  const address = business?.address || business?.city || '';
  const mapsUrl =
    business?.locationUrl || 'https://maps.google.com/?q=Jubilee+Hills+Hyderabad';

  const theme: SpecializedThemeConfig = {
    bgPreset: meta.defaultBg,
    accentColor: meta.defaultAccent,
    customCoverImage: '',
    overlayTone: 'dark',
    overlayOpacity: 55,
    bgBlur: 0,
  };

  const socialLinks = extractInitialSocials(business);

  if (templateId === 'wedding') {
    return {
      theme,
      socialLinks,
      wedding: {
        coupleNames: business?.name || 'Ananya & Rohan',
        invitationLine:
          business?.tagline ||
          'Together with our families, we warmly invite you to celebrate our special day',
        eventDate: getFutureDateIso(21),
        eventTime: '10:30 AM Onwards',
        venueName: 'Sri Lakshmi Convention Hall',
        venueAddress: address || 'Jubilee Hills Road No. 36, Hyderabad',
        mapsUrl,
        bannerImage: business?.banner || weddingImg,
        rsvpEnabled: true,
        rsvpQrEnabled: true,
        hostPhone: phone,
        schedule: [
          {
            id: createItemId('sch'),
            title: 'Haldi & Mehendi',
            date: getFutureDateIso(20),
            time: '10:30 AM',
            venue: 'Garden Lawn, Main Venue',
            notes: 'Traditional yellow & festive attire',
          },
          {
            id: createItemId('sch'),
            title: 'Muhurtham Ceremony',
            date: getFutureDateIso(21),
            time: '09:15 AM',
            venue: 'Main Mandapam Hall',
            notes: 'Followed by blessings & traditional lunch',
          },
          {
            id: createItemId('sch'),
            title: 'Grand Reception Dinner',
            date: getFutureDateIso(21),
            time: '07:00 PM',
            venue: 'Crystal Banquet Hall',
            notes: 'Music, dinner & family portraits',
          },
        ],
        gallery: [
          { id: createItemId('gal'), url: weddingImg, caption: 'Celebration Moments' },
          { id: createItemId('gal'), url: hotelImg, caption: 'Reception Venue' },
        ],
      },
    };
  }

  if (templateId === 'real_estate') {
    return {
      theme,
      socialLinks,
      real_estate: {
        agencyName: name || 'GreenLeaf Estates & Plots',
        tagline:
          business?.tagline || 'HMDA Approved Open Plots & Ready-to-Move 3 BHK Flats',
        heroTitle: 'East-Facing 3 BHK Flat — Gated Community',
        heroPrice: '₹78.5 Lakhs',
        heroArea: '1,680 Sq.Ft',
        heroLocation: address || 'Financial District, Gachibowli, Hyderabad',
        mapsUrl,
        videoTourUrl: '',
        heroImage: business?.banner || realEstateImg,
        agentPhone: phone,
        properties: [
          {
            id: createItemId('prop'),
            title: 'East-Facing 3 BHK Luxury Flat',
            priceLabel: '₹78.5 Lakhs',
            areaLabel: '1,680 Sq.Ft',
            propertyType: 'Flat',
            location: 'Gachibowli, Hyderabad',
            mapsUrl,
            image: realEstateImg,
            highlights: '2 Covered Parkings · Ready to Move · RERA Approved',
          },
          {
            id: createItemId('prop'),
            title: 'HMDA Corner Open Plot',
            priceLabel: '₹36 Lakhs',
            areaLabel: '200 Sq.Yds',
            propertyType: 'Plot',
            location: 'Shadnagar Highway Venture',
            mapsUrl,
            image: hotelImg,
            highlights: 'Clear Title · 40 Ft BT Road · Bank Loan Ready',
          },
        ],
        gallery: [
          { id: createItemId('gal'), url: realEstateImg, caption: 'Living Area' },
          { id: createItemId('gal'), url: hotelImg, caption: 'Project Exterior' },
        ],
      },
    };
  }

  if (templateId === 'printing_agency') {
    return {
      theme,
      socialLinks,
      printing_agency: {
        studioName: name || 'Sri Sai Print & Design Studio',
        tagline:
          business?.tagline ||
          'Fast Digital Printing, Flex Banners, Visiting Cards & Client QR Pages',
        bannerImage: business?.banner || printingImg,
        phone,
        address: address || 'Main Market Road, Near Bus Stand',
        mapsUrl,
        services: [
          {
            id: createItemId('srv'),
            title: 'Visiting Cards',
            subtitle: 'Matte, Gloss & QR Cards',
            iconKey: 'cards',
          },
          {
            id: createItemId('srv'),
            title: 'Flex Banners',
            subtitle: 'Indoor, Outdoor & Star Flex',
            iconKey: 'flex',
          },
          {
            id: createItemId('srv'),
            title: 'Stickers & Labels',
            subtitle: 'Vinyl, Product & Die-Cut',
            iconKey: 'stickers',
          },
          {
            id: createItemId('srv'),
            title: 'Brochures & Flyers',
            subtitle: 'Pamphlets, Menus & Books',
            iconKey: 'brochures',
          },
        ],
        samples: [
          {
            id: createItemId('smp'),
            title: 'Shop Counter QR Standees',
            category: 'QR Print',
            image: printingImg,
          },
          {
            id: createItemId('smp'),
            title: 'Brand Identity & Cards',
            category: 'Design',
            image: uiPortfolioImg,
          },
        ],
      },
    };
  }

  if (templateId === 'coaching') {
    return {
      theme,
      socialLinks,
      coaching: {
        educatorName: name || 'Apex Academy & Notes Hub',
        courseTagline:
          business?.tagline ||
          'Free Chapter PDF Notes, Solved Mock Tests & Live Exam Prep Classes',
        photo: business?.logo || business?.banner || educatorImg,
        phone,
        instituteAddress: address || 'Ameerpet Main Road, Academic Block',
        pdfs: [
          {
            id: createItemId('pdf'),
            title: 'Complete Revision Notes PDF',
            subject: 'Core Syllabus',
            description: 'High-yield formulas, diagrams, and quick-revision tables for final prep.',
            pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            pagesLabel: '42 Pages · Free',
          },
          {
            id: createItemId('pdf'),
            title: 'Full-Length Mock Test #1 + Key',
            subject: 'Practice Paper',
            description: 'Timed exam paper with step-by-step solved answer explanations.',
            pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            pagesLabel: '28 Pages · Free',
          },
        ],
        classLinks: [
          {
            id: createItemId('cls'),
            title: 'Daily Live Doubt-Clearing Session',
            schedule: 'Mon – Sat · 7:00 PM IST',
            url: 'https://meet.google.com/',
          },
        ],
      },
    };
  }

  if (templateId === 'restaurant') {
    return {
      theme,
      socialLinks,
      restaurant: {
        restaurantName: name || 'Royal Spice Dhaba & Kitchen',
        tagline:
          business?.tagline ||
          'Fresh Tandoor, Dum Biryani & Home-Style Meals · Order at Table',
        bannerImage: business?.banner || foodImg,
        address: address || 'NH-44 Highway Corner, Near City Plaza',
        mapsUrl,
        phone,
        timing: '11:00 AM – 11:00 PM Daily',
        payAtCounterNote: 'No online payment required — Pay at Counter after your meal.',
        menuItems: [
          {
            id: createItemId('dish'),
            name: 'Special Paneer Butter Masala',
            category: 'Main Course',
            price: 220,
            isVeg: true,
            description: 'Rich creamy tomato gravy prepared with fresh homemade butter.',
            image: foodImg,
            isAvailable: true,
          },
          {
            id: createItemId('dish'),
            name: 'Hyderabadi Dum Biryani (Serves 2)',
            category: 'Biryani & Rice',
            price: 290,
            isVeg: false,
            description: 'Slow-cooked saffron basmati rice served with raita and mirchi ka salan.',
            image: sweetsImg,
            isAvailable: true,
          },
          {
            id: createItemId('dish'),
            name: 'Dal Tadka & 2 Butter Roti Combo',
            category: 'Combos',
            price: 160,
            isVeg: true,
            description: 'Quick lunch combo with roasted garlic dal and hot tandoori rotis.',
            image: foodImg,
            isAvailable: true,
          },
          {
            id: createItemId('dish'),
            name: 'Masala Chai / Fresh Lime Soda',
            category: 'Beverages',
            price: 40,
            isVeg: true,
            description: 'Refreshing freshly brewed tea or chilled lime soda.',
            image: sweetsImg,
            isAvailable: true,
          },
        ],
      },
    };
  }

  // leader_trust
  return {
    theme,
    socialLinks,
    leader_trust: {
      name: name || 'Suresh Kumar Reddy',
      designation: 'Ward Member & Seva Trust Chairperson',
      constituency: address || 'Ward 14 · Main Circle Constituency',
      bio:
        business?.tagline ||
        'Committed to transparent public service, rapid grievance redressal, and community development initiatives.',
      photo: business?.logo || business?.banner || leaderImg,
      phone,
      officeAddress: address || 'Public Service Office, Near Main Temple Circle',
      mapsUrl,
      volunteerPassEnabled: true,
      awards: [
        {
          id: createItemId('awd'),
          year: '2025',
          title: 'Best Community Service Recognition',
          description: 'Awarded for organizing free health camps and clean drinking water drives.',
        },
        {
          id: createItemId('awd'),
          year: '2023',
          title: 'Civic Sanitation Leadership Award',
          description: 'Completed LED streetlight installation and drainage repairs across 12 lanes.',
        },
      ],
      works: [
        {
          id: createItemId('wrk'),
          title: 'Free Medical & Eye Check-Up Camp',
          location: 'Community Hall, Ward 14',
          image: clinicImg,
          description: 'Served 450+ senior citizens and families with free consultations & medicines.',
        },
        {
          id: createItemId('wrk'),
          title: 'Annadanam & Festival Seva Drive',
          location: 'Main Temple Grounds',
          image: printingImg,
          description: 'Monthly community meal program coordinated by registered local volunteers.',
        },
      ],
      gallery: [
        { id: createItemId('gal'), url: clinicImg, caption: 'Public Health Camp' },
        { id: createItemId('gal'), url: weddingImg, caption: 'Community Gathering' },
      ],
    },
  };
}

export function resolveSpecializedData(
  business: BusinessProfile
): SpecializedTemplateData {
  const tid = business.specializedTemplate;
  if (!tid) {
    return buildDefaultSpecializedData('wedding', business);
  }
  const defaults = buildDefaultSpecializedData(tid, business);
  const existing = business.specializedData;
  if (!existing) return defaults;

  const rawPreset = existing.theme?.bgPreset || defaults.theme.bgPreset;
  const normalizedPreset = LEGACY_BG_MAP[rawPreset] || rawPreset;

  return {
    theme: {
      bgPreset: normalizedPreset,
      accentColor: existing.theme?.accentColor || defaults.theme.accentColor,
      customCoverImage: existing.theme?.customCoverImage || '',
      overlayTone: existing.theme?.overlayTone || 'dark',
      overlayOpacity:
        typeof existing.theme?.overlayOpacity === 'number'
          ? existing.theme.overlayOpacity
          : 55,
      bgBlur:
        typeof existing.theme?.bgBlur === 'number' ? existing.theme.bgBlur : 0,
    },
    socialLinks: {
      ...defaults.socialLinks,
      ...(existing.socialLinks || {}),
    },
    wedding: existing.wedding ? { ...defaults.wedding!, ...existing.wedding } : defaults.wedding,
    real_estate: existing.real_estate
      ? { ...defaults.real_estate!, ...existing.real_estate }
      : defaults.real_estate,
    printing_agency: existing.printing_agency
      ? { ...defaults.printing_agency!, ...existing.printing_agency }
      : defaults.printing_agency,
    coaching: existing.coaching
      ? { ...defaults.coaching!, ...existing.coaching }
      : defaults.coaching,
    restaurant: existing.restaurant
      ? { ...defaults.restaurant!, ...existing.restaurant }
      : defaults.restaurant,
    leader_trust: existing.leader_trust
      ? { ...defaults.leader_trust!, ...existing.leader_trust }
      : defaults.leader_trust,
  };
}
