import type {
  BusinessModuleConfig,
  BusinessProfile,
  BusinessType,
  EnabledSectionsConfig,
  ProfileType,
} from '../types';
import {
  createBioLink,
  createCatalogItem,
  createCategory,
  createEvent,
  createPortfolioItem,
  generateSlug,
} from '../services/firebaseService';
import {
  saveCustomForm,
  saveMembershipPlan,
  saveRateCardItem,
} from '../services/standaloneModulesService';

import weddingImg from '../assets/images/creator_live_workshop_1797173550288.jpg';
import realEstateImg from '../assets/images/vendor_realestate_decor_1797329478042.jpg';
import foodImg from '../assets/images/vendor_artisan_cafe_1797173548572.jpg';
import sweetsImg from '../assets/images/vendor_sweets_pickles_1797173545757.jpg';
import educatorImg from '../assets/images/creator_educator_notes_1797173550104.jpg';
import communityImg from '../assets/images/standee_shop_counter_1797215346407.jpg';
import hotelImg from '../assets/images/vendor_hotel_resort_1797329476940.jpg';

export type MarketPresetId =
  | 'weddings_functions'
  | 'real_estate'
  | 'hotel_restaurant_dhaba'
  | 'college_coaching_teacher'
  | 'local_leader_trust_temple';

export const PENDING_MARKET_PRESET_KEY = 'pagebee_pending_market_preset';

export interface MarketPresetDefinition {
  id: MarketPresetId;
  title: string;
  shortLabel: string;
  tagline: string;
  description: string;
  badge: string;
  previewImage: string;
  sampleBusinessName: string;
  sampleTagline: string;
  sampleAddress: string;
  sampleMapLink: string;
  profileType: ProfileType;
  businessType: BusinessType;
  primaryDestination: BusinessProfile['primaryDestination'];
  modules: BusinessModuleConfig;
  enabledSections: EnabledSectionsConfig;
  highlights: string[];
  accentHex: string;
}

export const MARKET_PRESETS: MarketPresetDefinition[] = [
  {
    id: 'weddings_functions',
    title: 'Weddings & Functions',
    shortLabel: 'Weddings',
    tagline: 'Digital invite, schedule, maps & Free Guest RSVP QR',
    description:
      'Complete digital wedding or family function invite with event schedule, Google Maps venue link, photo gallery, and instant Free Guest RSVP + QR Entry Pass.',
    badge: 'Free RSVP + QR',
    previewImage: weddingImg,
    sampleBusinessName: 'Ananya & Rohan Wedding',
    sampleTagline: 'Together with our families, we invite you to celebrate with us',
    sampleAddress: 'Sri Lakshmi Convention Hall, Jubilee Hills, Hyderabad',
    sampleMapLink: 'https://maps.google.com/?q=Jubilee+Hills+Hyderabad',
    profileType: 'creator',
    businessType: 'custom',
    primaryDestination: 'events',
    modules: {
      events_tickets: true,
      universal_links: true,
      work_portfolio: true,
      portfolio: true,
      digital_card: true,
      custom_forms: false,
      cart_ordering: false,
      products: false,
      digital_products: false,
      reviews: false,
      offers: false,
      vip_club: false,
      reel_finder: false,
      affiliate_products: false,
    },
    enabledSections: {
      showBioLinks: true,
      showPortfolio: true,
      showEvents: true,
      showCatalog: false,
      showDigitalProducts: false,
      showConsultations: false,
      showReviews: false,
      showOffers: false,
      showAffiliate: false,
      showReelFinder: false,
      showVipClub: false,
    },
    highlights: [
      'Digital Invitation Header',
      'Haldi / Reception Schedule',
      'Google Maps Venue Link',
      'Free Guest RSVP + QR Pass',
    ],
    accentHex: '#14532D',
  },
  {
    id: 'real_estate',
    title: 'Real Estate Agent / Developer',
    shortLabel: 'Real Estate',
    tagline: 'Property gallery, specs, map pin & Free Site Visit form',
    description:
      'Showcase plots, flats, and villas with clear specs, pricing, Google Maps location, and a zero-friction "Book Free Site Visit" WhatsApp lead form.',
    badge: 'Free Site Visit',
    previewImage: realEstateImg,
    sampleBusinessName: 'GreenLeaf Estates & Plots',
    sampleTagline: 'HMDA Approved Plots & Ready-to-Move 3 BHK Flats',
    sampleAddress: 'Financial District Road, Gachibowli, Hyderabad',
    sampleMapLink: 'https://maps.google.com/?q=Gachibowli+Hyderabad',
    profileType: 'vendor',
    businessType: 'real_estate',
    primaryDestination: 'store',
    modules: {
      products: true,
      custom_forms: true,
      inquiries: true,
      universal_links: true,
      reviews: true,
      digital_card: true,
      cart_ordering: false,
      offers: false,
      vip_club: false,
      reel_finder: false,
      affiliate_products: false,
    },
    enabledSections: {
      showCatalog: true,
      showBioLinks: true,
      showReviews: true,
      showOffers: false,
      showAffiliate: false,
      showReelFinder: false,
      showVipClub: false,
    },
    highlights: [
      'Property Showcase Gallery',
      'Plot / Flat Specs & Area',
      'Google Maps Location Pin',
      '"Book Free Site Visit" Form',
    ],
    accentHex: '#14532D',
  },
  {
    id: 'hotel_restaurant_dhaba',
    title: 'Hotel / Restaurant / Dhaba',
    shortLabel: 'QR Table Menu',
    tagline: 'Digital /menu with photos, ₹ prices & Pay at Counter',
    description:
      'Launch a fast QR table digital menu (/menu) with appetizing photos, editable ₹ prices, categories, and a clean "Pay at Counter" badge — zero payment gateway hassle.',
    badge: 'Pay at Counter',
    previewImage: foodImg,
    sampleBusinessName: 'Royal Spice Dhaba & Kitchen',
    sampleTagline: 'Authentic Tandoor, Biryani & Fresh Home-Style Meals',
    sampleAddress: 'NH-44 Highway Corner, Near City Plaza',
    sampleMapLink: 'https://maps.google.com/?q=City+Plaza+Hyderabad',
    profileType: 'vendor',
    businessType: 'restaurant',
    primaryDestination: 'store',
    modules: {
      menu: true,
      rate_card: true,
      offers: true,
      reviews: true,
      counter_hub: true,
      digital_card: true,
      inquiries: true,
      cart_ordering: true,
      vip_club: false,
      reel_finder: false,
      affiliate_products: false,
    },
    enabledSections: {
      showCatalog: true,
      showReviews: true,
      showOffers: true,
      showBioLinks: true,
      showAffiliate: false,
      showReelFinder: false,
      showVipClub: false,
    },
    highlights: [
      'QR Table Menu (/menu)',
      'Food Photos & Veg/Non-Veg',
      'Editable ₹ Prices',
      '"Pay at Counter" Badge',
    ],
    accentHex: '#14532D',
  },
  {
    id: 'college_coaching_teacher',
    title: 'College / Coaching / Teacher',
    shortLabel: 'Coaching & PDFs',
    tagline: 'Free PDF notes & mock tests with Student WhatsApp capture',
    description:
      'Built for educators, institutes, and mentors. Share free PDF notes and mock tests that capture Student Name + WhatsApp before instant download — no payment prompt.',
    badge: 'Lead Magnet PDFs',
    previewImage: educatorImg,
    sampleBusinessName: 'Apex Academy & Notes Hub',
    sampleTagline: 'Free Study Notes, Mock Tests & Exam Prep Guidance',
    sampleAddress: 'Ameerpet Main Road, Academic Block',
    sampleMapLink: 'https://maps.google.com/?q=Ameerpet+Hyderabad',
    profileType: 'creator',
    businessType: 'education',
    primaryDestination: 'store',
    modules: {
      digital_products: true,
      universal_links: true,
      custom_forms: true,
      events_tickets: true,
      reviews: true,
      digital_card: true,
      cart_ordering: false,
      products: false,
      offers: false,
      vip_club: false,
      reel_finder: false,
      affiliate_products: false,
    },
    enabledSections: {
      showDigitalProducts: true,
      showBioLinks: true,
      showEvents: true,
      showReviews: true,
      showCatalog: false,
      showOffers: false,
      showAffiliate: false,
      showReelFinder: false,
      showVipClub: false,
    },
    highlights: [
      'Free PDF Notes Cards',
      'Mock Test Downloads',
      'Name + WhatsApp Capture',
      'Instant Zero-Fee Access',
    ],
    accentHex: '#14532D',
  },
  {
    id: 'local_leader_trust_temple',
    title: 'Local Leader / Trust / Temple',
    shortLabel: 'Leader & Trust',
    tagline: 'Public updates, grievance form & Volunteer QR ID Pass',
    description:
      'Serve citizens and devotees transparently with a public updates feed, photo gallery, free grievance/suggestion box, and instant Volunteer QR ID Passes.',
    badge: 'Volunteer QR ID',
    previewImage: communityImg,
    sampleBusinessName: 'Seva Charitable Trust & Temple',
    sampleTagline: 'Community Service, Daily Updates & Citizen Support',
    sampleAddress: 'Temple Road, Main Circle, Ward 14',
    sampleMapLink: 'https://maps.google.com/?q=Hyderabad',
    profileType: 'creator',
    businessType: 'custom',
    primaryDestination: 'biolink',
    modules: {
      universal_links: true,
      work_portfolio: true,
      portfolio: true,
      custom_forms: true,
      membership_passes: true,
      reviews: false,
      digital_card: true,
      cart_ordering: false,
      products: false,
      digital_products: false,
      offers: false,
      vip_club: false,
      reel_finder: false,
      affiliate_products: false,
    },
    enabledSections: {
      showBioLinks: true,
      showPortfolio: true,
      showCatalog: false,
      showDigitalProducts: false,
      showReviews: false,
      showOffers: false,
      showAffiliate: false,
      showReelFinder: false,
      showVipClub: false,
    },
    highlights: [
      'Public Updates Feed',
      'Community Photo Gallery',
      'Public Grievance / Suggestion',
      'Volunteer QR ID Pass',
    ],
    accentHex: '#14532D',
  },
];

export function getMarketPresetById(id?: string | null): MarketPresetDefinition | undefined {
  if (!id) return undefined;
  return MARKET_PRESETS.find((p) => p.id === id);
}

export function savePendingMarketPreset(presetId: MarketPresetId): void {
  try {
    sessionStorage.setItem(PENDING_MARKET_PRESET_KEY, presetId);
  } catch {
    // ignore storage restrictions
  }
}

export function consumePendingMarketPreset(): MarketPresetId | null {
  try {
    const val = sessionStorage.getItem(PENDING_MARKET_PRESET_KEY) as MarketPresetId | null;
    if (val && getMarketPresetById(val)) {
      sessionStorage.removeItem(PENDING_MARKET_PRESET_KEY);
      return val;
    }
  } catch {
    // ignore storage restrictions
  }
  return null;
}

/**
 * Seeds lightweight, editable sample content into the newly created business's existing subcollections.
 * Kept strictly small (<= 8 docs) and fully non-blocking so onboarding always completes cleanly.
 */
export async function seedMarketPresetContent(
  business: BusinessProfile,
  presetId: MarketPresetId
): Promise<void> {
  const businessId = business.id;
  if (!businessId) return;
  const preset = getMarketPresetById(presetId);
  if (!preset) return;

  const waDigits = (business.whatsapp || business.phone || '').replace(/\D/g, '');
  const mapUrl = business.locationUrl || preset.sampleMapLink;

  try {
    if (presetId === 'weddings_functions') {
      const todayPlus = (days: number) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().split('T')[0];
      };

      await Promise.allSettled([
        createEvent(businessId, {
          title: 'Haldi & Mehendi Celebration',
          description: `Join us for colors, music, and brunch at ${business.address || preset.sampleAddress}.\nGoogle Maps: ${mapUrl}\nTap RSVP below for your instant Free Guest QR Entry Pass.`,
          coverImage: weddingImg,
          eventDate: todayPlus(14),
          eventTime: '10:30 AM',
          eventDurationMinutes: 180,
          format: 'offline',
          venueAddress: business.address || preset.sampleAddress,
          price: 0,
          isFree: true,
          capacity: 300,
          status: 'upcoming',
          isActive: true,
          sortOrder: 0,
        }),
        createEvent(businessId, {
          title: 'Wedding Ceremony & Reception',
          description: `Muhurtham & dinner reception at ${business.address || preset.sampleAddress}.\nDirections: ${mapUrl}\nPresent your QR Entry Pass at the welcome desk.`,
          coverImage: hotelImg,
          eventDate: todayPlus(15),
          eventTime: '06:30 PM',
          eventDurationMinutes: 240,
          format: 'offline',
          venueAddress: business.address || preset.sampleAddress,
          price: 0,
          isFree: true,
          capacity: 500,
          status: 'upcoming',
          isActive: true,
          sortOrder: 1,
        }),
        createPortfolioItem(businessId, {
          title: 'Engagement Moments Gallery',
          category: 'Gallery',
          coverImage: weddingImg,
          mediaType: 'image',
          mediaUrls: [weddingImg, hotelImg],
          description: 'Replace with your pre-wedding and family celebration photos.',
          order: 0,
          isActive: true,
        }),
        createBioLink(businessId, {
          businessId,
          type: 'custom',
          title: 'Open Venue in Google Maps',
          url: mapUrl,
          enabled: true,
          clicks: 0,
        }),
      ]);
      return;
    }

    if (presetId === 'real_estate') {
      const cat = await createCategory(businessId, {
        name: 'Featured Properties',
        slug: generateSlug('Featured Properties'),
        sortOrder: 0,
        isActive: true,
      });

      await Promise.allSettled([
        createCatalogItem(businessId, {
          slug: 'east-facing-3bhk-flat',
          name: 'East-Facing 3 BHK Flat — 1,680 sq.ft',
          type: 'property',
          categoryId: cat.id,
          shortDescription: 'Gated community · 2 covered parkings · Ready to move · Near Metro',
          detailedDescription: `Location: ${business.address || preset.sampleAddress}\nGoogle Maps: ${mapUrl}\nCarpet Area: 1,390 sq.ft | Super Built-up: 1,680 sq.ft | RERA Approved.\nSubmit the free site visit form to schedule a guided tour.`,
          price: 7850000,
          salePrice: 7850000,
          unit: 'unit',
          images: [realEstateImg],
          inStock: true,
          isFeatured: true,
          isOffer: false,
          isActive: true,
        }),
        createCatalogItem(businessId, {
          slug: 'hmda-open-plot-200-sqyd',
          name: 'HMDA Open Plot — 200 sq.yds (Corner)',
          type: 'property',
          categoryId: cat.id,
          shortDescription: 'Clear title · 40 ft BT Road · Underground drainage · Bank loan ready',
          detailedDescription: `Directions: ${mapUrl}\nDimensions: 40 × 45 ft | East-North Corner | Immediate registration.`,
          price: 3600000,
          salePrice: 3600000,
          unit: 'plot',
          images: [hotelImg],
          inStock: true,
          isFeatured: true,
          isOffer: false,
          isActive: true,
        }),
        saveCustomForm(businessId, {
          title: 'Book Free Site Visit',
          formSlug: 'book-free-site-visit',
          description: 'Schedule a complimentary guided visit. Our team will confirm your slot on WhatsApp — zero booking fee.',
          submitButtonText: 'Book Free Site Visit',
          isActive: true,
          fields: [
            { id: 'visit_name', label: 'Full Name', type: 'short_text', placeholder: 'Your name', required: true },
            { id: 'visit_phone', label: 'WhatsApp Number', type: 'whatsapp_phone', placeholder: '10-digit mobile number', required: true },
            { id: 'visit_date', label: 'Preferred Visit Date', type: 'date_picker', required: true },
            {
              id: 'visit_property',
              label: 'Property Interest',
              type: 'dropdown_select',
              required: false,
              options: ['3 BHK Flat', '200 sq.yds Open Plot', 'Villa / Duplex', 'Commercial Space'],
            },
            { id: 'visit_notes', label: 'Questions / Budget Notes', type: 'long_notes', placeholder: 'Optional preferences', required: false },
          ],
        }),
        createBioLink(businessId, {
          businessId,
          type: 'custom',
          title: 'Open Property Location (Google Maps)',
          url: mapUrl,
          enabled: true,
          clicks: 0,
        }),
      ]);
      return;
    }

    if (presetId === 'hotel_restaurant_dhaba') {
      const cat = await createCategory(businessId, {
        name: 'Signature Dishes',
        slug: generateSlug('Signature Dishes'),
        sortOrder: 0,
        isActive: true,
      });

      await Promise.allSettled([
        createCatalogItem(businessId, {
          slug: 'special-paneer-butter-masala',
          name: 'Special Paneer Butter Masala',
          type: 'menu_item',
          categoryId: cat.id,
          shortDescription: 'Rich creamy tomato gravy · Served hot · Pay at Counter',
          detailedDescription: 'Prepared fresh with homemade butter and aromatic spices. Edit prices anytime from your dashboard.',
          price: 220,
          salePrice: 220,
          unit: 'plate',
          images: [foodImg],
          isVeg: true,
          spiceLevel: 'medium',
          inStock: true,
          isFeatured: true,
          isOffer: false,
          isActive: true,
        }),
        createCatalogItem(businessId, {
          slug: 'hyderabadi-dum-biryani',
          name: 'Hyderabadi Dum Biryani (Serves 2)',
          type: 'menu_item',
          categoryId: cat.id,
          shortDescription: 'Slow-cooked saffron rice with raita & salan · Pay at Counter',
          detailedDescription: 'Authentic family-recipe dum biryani served hot at your table or takeaway counter.',
          price: 290,
          salePrice: 290,
          unit: 'handi',
          images: [sweetsImg],
          isVeg: false,
          spiceLevel: 'spicy',
          inStock: true,
          isFeatured: true,
          isOffer: false,
          isActive: true,
        }),
        saveRateCardItem(businessId, {
          title: 'Special Paneer Butter Masala',
          section: 'Main Course (Veg)',
          price: 220,
          durationOrNote: 'Pay at Counter · Served hot',
          isAvailable: true,
          sortOrder: 1,
        }),
        saveRateCardItem(businessId, {
          title: 'Dal Tadka + 2 Butter Roti Combo',
          section: 'Combos & Thalis',
          price: 160,
          durationOrNote: 'Pay at Counter · Quick Lunch',
          isAvailable: true,
          sortOrder: 2,
        }),
        saveRateCardItem(businessId, {
          title: 'Hyderabadi Dum Biryani',
          section: 'Biryani & Rice',
          price: 290,
          durationOrNote: 'Pay at Counter · Serves 2',
          isAvailable: true,
          sortOrder: 3,
        }),
        saveRateCardItem(businessId, {
          title: 'Masala Chai / Fresh Lime Soda',
          section: 'Beverages',
          price: 40,
          durationOrNote: 'Pay at Counter',
          isAvailable: true,
          sortOrder: 4,
        }),
      ]);
      return;
    }

    if (presetId === 'college_coaching_teacher') {
      const cat = await createCategory(businessId, {
        name: 'Free Notes & Mock Tests',
        slug: generateSlug('Free Notes & Mock Tests'),
        sortOrder: 0,
        isActive: true,
      });

      await Promise.allSettled([
        createCatalogItem(businessId, {
          slug: 'complete-revision-notes-pdf',
          name: 'Complete Chapter Revision Notes (PDF)',
          type: 'course',
          productType: 'digital_file',
          categoryId: cat.id,
          shortDescription: 'Free downloadable PDF guide · Enter Student Name & WhatsApp for instant access',
          detailedDescription: 'Upload your real PDF file or share link anytime from Catalog Manager. Students enter Name + WhatsApp to download immediately with zero payment.',
          price: 0,
          salePrice: 0,
          isFree: true,
          digitalFileType: 'pdf',
          unit: 'PDF',
          images: [educatorImg],
          inStock: true,
          isFeatured: true,
          isOffer: false,
          isActive: true,
        }),
        createCatalogItem(businessId, {
          slug: 'full-length-mock-test-1-pdf',
          name: 'Full-Length Mock Test #1 + Answer Key',
          type: 'course',
          productType: 'digital_file',
          categoryId: cat.id,
          shortDescription: 'Free practice paper with solved solutions · Instant PDF download',
          detailedDescription: 'Lead-magnet mock test card capturing student contact directly into your CRM before download.',
          price: 0,
          salePrice: 0,
          isFree: true,
          digitalFileType: 'pdf',
          unit: 'PDF',
          images: [educatorImg],
          inStock: true,
          isFeatured: true,
          isOffer: false,
          isActive: true,
        }),
        saveCustomForm(businessId, {
          title: 'Free Admission & Doubt Enquiry',
          formSlug: 'student-enquiry',
          description: 'Need batch timings, syllabus details, or demo class link? Drop your details below.',
          submitButtonText: 'Request Details on WhatsApp',
          isActive: true,
          fields: [
            { id: 'stu_name', label: 'Student Name', type: 'short_text', placeholder: 'Enter student name', required: true },
            { id: 'stu_phone', label: 'WhatsApp Number', type: 'whatsapp_phone', placeholder: '10-digit WhatsApp number', required: true },
            {
              id: 'stu_course',
              label: 'Class / Exam Track',
              type: 'dropdown_select',
              required: false,
              options: ['Board Exams', 'NEET / JEE', 'UPSC / State PSC', 'College Semester', 'Skill Course'],
            },
            { id: 'stu_notes', label: 'Question or Doubt', type: 'long_notes', required: false },
          ],
        }),
        ...(waDigits
          ? [
              createBioLink(businessId, {
                businessId,
                type: 'whatsapp' as const,
                title: 'Student Doubts & Batch Help (WhatsApp)',
                url: `https://wa.me/${waDigits}`,
                enabled: true,
                clicks: 0,
              }),
            ]
          : []),
      ]);
      return;
    }

    if (presetId === 'local_leader_trust_temple') {
      await Promise.allSettled([
        createPortfolioItem(businessId, {
          title: 'Community Service & Weekly Updates',
          category: 'Public Updates',
          coverImage: communityImg,
          mediaType: 'image',
          mediaUrls: [communityImg, weddingImg],
          description: 'Post weekly community drives, festival timings, annadanam schedules, and development updates here.',
          order: 0,
          isActive: true,
        }),
        saveCustomForm(businessId, {
          title: 'Submit Public Grievance / Suggestion',
          formSlug: 'public-grievance',
          description: 'Share civic issues, temple feedback, or community suggestions directly with our office. 100% free & tracked in our office CRM.',
          submitButtonText: 'Submit Grievance / Suggestion',
          isActive: true,
          fields: [
            { id: 'cit_name', label: 'Your Full Name', type: 'short_text', placeholder: 'Citizen / devotee name', required: true },
            { id: 'cit_phone', label: 'WhatsApp / Mobile Number', type: 'whatsapp_phone', placeholder: '10-digit mobile number', required: true },
            { id: 'cit_ward', label: 'Ward / Area / Street', type: 'short_text', placeholder: 'e.g. Ward 14, Main Road', required: true },
            {
              id: 'cit_type',
              label: 'Category',
              type: 'dropdown_select',
              required: false,
              options: ['Water / Sanitation', 'Road / Streetlight', 'Temple Seva / Feedback', 'Community Suggestion', 'Urgent Help'],
            },
            { id: 'cit_details', label: 'Describe Issue or Suggestion', type: 'long_notes', required: true },
          ],
        }),
        saveMembershipPlan(businessId, {
          title: 'Volunteer QR ID Pass',
          description: 'Free official volunteer registration pass with instant scannable QR ID code for events and seva drives.',
          price: 0,
          validityDays: 365,
          totalVisits: 50,
          isActive: true,
        }),
        createBioLink(businessId, {
          businessId,
          type: 'custom',
          title: 'Open Office / Temple Location (Google Maps)',
          url: mapUrl,
          enabled: true,
          clicks: 0,
        }),
      ]);
    }
  } catch (err) {
    console.warn('Market preset sample seeding non-blocking notice:', err);
  }
}
