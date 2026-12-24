import type {
  SpecializedBgPreset,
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
  swatchClass: string;
  pageClass: string;
  cardClass: string;
  textPrimaryClass: string;
  textMutedClass: string;
  borderClass: string;
  isDark: boolean;
}

export const SPECIALIZED_BG_PRESETS: BgPresetMeta[] = [
  {
    id: 'clean_white',
    label: 'Clean White',
    swatchClass: 'bg-white border-slate-300',
    pageClass: 'bg-[#F8FAFC] text-[#0F172A]',
    cardClass: 'bg-white border-slate-200/90 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-slate-200',
    isDark: false,
  },
  {
    id: 'soft_mint',
    label: 'Soft Mint',
    swatchClass: 'bg-[#ECFDF3] border-emerald-300',
    pageClass: 'bg-[#F1F8F4] text-[#0F172A]',
    cardClass: 'bg-white border-emerald-100 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-emerald-200/80',
    isDark: false,
  },
  {
    id: 'warm_cream',
    label: 'Warm Festive Cream',
    swatchClass: 'bg-[#FBF6EA] border-amber-300',
    pageClass: 'bg-[#FAF5E9] text-[#1F1A12]',
    cardClass: 'bg-[#FFFDF8] border-amber-200/70 text-[#1F1A12]',
    textPrimaryClass: 'text-[#1F1A12]',
    textMutedClass: 'text-stone-600',
    borderClass: 'border-amber-200/80',
    isDark: false,
  },
  {
    id: 'royal_navy',
    label: 'Royal Navy',
    swatchClass: 'bg-[#0F172A] border-slate-600',
    pageClass: 'bg-[#0B1426] text-slate-50',
    cardClass: 'bg-[#12203A] border-slate-700/80 text-slate-50',
    textPrimaryClass: 'text-white',
    textMutedClass: 'text-slate-300',
    borderClass: 'border-slate-700',
    isDark: true,
  },
  {
    id: 'custom_image',
    label: 'Custom Cover',
    swatchClass: 'bg-gradient-to-br from-emerald-800 to-slate-900 border-emerald-600',
    pageClass: 'bg-[#0F172A] text-slate-50',
    cardClass: 'bg-white/95 backdrop-blur-md border-white/60 text-[#0F172A]',
    textPrimaryClass: 'text-[#0F172A]',
    textMutedClass: 'text-slate-600',
    borderClass: 'border-slate-200/80',
    isDark: false,
  },
];

export const SPECIALIZED_ACCENT_SWATCHES: { hex: string; name: string }[] = [
  { hex: '#14532D', name: 'Forest Green' },
  { hex: '#B45309', name: 'Festive Gold' },
  { hex: '#1E3A8A', name: 'Royal Blue' },
  { hex: '#9F1239', name: 'Crimson' },
  { hex: '#0F766E', name: 'Teal' },
  { hex: '#4338CA', name: 'Indigo' },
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
    defaultBg: 'warm_cream',
    defaultAccent: '#B45309',
    previewImage: weddingImg,
  },
  real_estate: {
    id: 'real_estate',
    title: 'Real Estate & Developers',
    shortTitle: 'Real Estate',
    description: 'Property showcase, ₹ price & specs, video tour, Maps pin & Free Site Visit form.',
    defaultBg: 'clean_white',
    defaultAccent: '#14532D',
    previewImage: realEstateImg,
  },
  printing_agency: {
    id: 'printing_agency',
    title: 'Printing Shops & Design Agencies',
    shortTitle: 'Printing Agency',
    description: 'Services grid, samples, Get Quote form, plus Client Page Creator & Print QR Studio.',
    defaultBg: 'soft_mint',
    defaultAccent: '#14532D',
    previewImage: printingImg,
  },
  coaching: {
    id: 'coaching',
    title: 'Colleges, Coaching & Teachers',
    shortTitle: 'Coaching & PDFs',
    description: 'Educator banner, Free PDF notes with Name + WhatsApp lead gate & online class links.',
    defaultBg: 'clean_white',
    defaultAccent: '#1E3A8A',
    previewImage: educatorImg,
  },
  restaurant: {
    id: 'restaurant',
    title: 'Hotels, Restaurants & Dhabas',
    shortTitle: 'QR Table Menu',
    description: 'Visual food menu with Veg/Non-Veg badges, ₹ prices, Pay at Counter & Table QR.',
    defaultBg: 'warm_cream',
    defaultAccent: '#9F1239',
    previewImage: foodImg,
  },
  leader_trust: {
    id: 'leader_trust',
    title: 'Leaders, Public Figures & Trusts',
    shortTitle: 'Leader / Trust',
    description: 'Profile & role, Awards timeline, Completed Works gallery, Grievance box & Volunteer QR ID.',
    defaultBg: 'soft_mint',
    defaultAccent: '#14532D',
    previewImage: leaderImg,
  },
};

export function getBgPresetMeta(preset?: SpecializedBgPreset): BgPresetMeta {
  return (
    SPECIALIZED_BG_PRESETS.find((p) => p.id === preset) || SPECIALIZED_BG_PRESETS[0]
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
  };

  if (templateId === 'wedding') {
    return {
      theme,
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

  return {
    theme: {
      bgPreset: existing.theme?.bgPreset || defaults.theme.bgPreset,
      accentColor: existing.theme?.accentColor || defaults.theme.accentColor,
      customCoverImage: existing.theme?.customCoverImage || '',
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
