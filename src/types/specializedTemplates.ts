export type SpecializedTemplateId =
  | 'wedding'
  | 'real_estate'
  | 'printing_agency'
  | 'coaching'
  | 'restaurant'
  | 'leader_trust';

export type SpecializedBgPreset =
  | 'forest_emerald'
  | 'royal_wedding_gold'
  | 'saffron_tiranga'
  | 'midnight_executive'
  | 'rose_silk'
  | 'oceanic_teal'
  | 'warm_sand'
  | 'minimal_white'
  | 'slate_pro'
  | 'custom_image'
  // Legacy aliases kept for seamless backward compatibility
  | 'clean_white'
  | 'soft_mint'
  | 'warm_cream'
  | 'royal_navy';

export interface SpecializedThemeConfig {
  bgPreset: SpecializedBgPreset;
  accentColor: string;
  customCoverImage?: string;
  overlayTone?: 'dark' | 'light';
  overlayOpacity?: number; // 0 to 90 (%)
  bgBlur?: number; // 0 to 16 (px)
}

export interface SpecializedSocialLinks {
  instagram?: string;
  youtube?: string;
  facebook?: string;
  twitter?: string;
  whatsapp?: string;
  phone?: string;
  website?: string;
}

export interface WeddingScheduleItem {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  notes?: string;
}

export interface SpecializedGalleryPhoto {
  id: string;
  url: string;
  caption?: string;
}

export interface WeddingData {
  coupleNames: string;
  invitationLine: string;
  eventDate: string;
  eventTime: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  bannerImage: string;
  rsvpEnabled: boolean;
  rsvpQrEnabled: boolean;
  hostPhone: string;
  schedule: WeddingScheduleItem[];
  gallery: SpecializedGalleryPhoto[];
}

export interface RealEstatePropertyItem {
  id: string;
  title: string;
  priceLabel: string;
  areaLabel: string;
  propertyType: 'Plot' | 'Flat' | 'Villa' | 'Commercial';
  location: string;
  mapsUrl: string;
  videoUrl?: string;
  image: string;
  highlights?: string;
}

export interface RealEstateData {
  agencyName: string;
  tagline: string;
  heroTitle: string;
  heroPrice: string;
  heroArea: string;
  heroLocation: string;
  mapsUrl: string;
  videoTourUrl: string;
  heroImage: string;
  agentPhone: string;
  properties: RealEstatePropertyItem[];
  gallery: SpecializedGalleryPhoto[];
}

export interface PrintingServiceItem {
  id: string;
  title: string;
  subtitle: string;
  iconKey: 'cards' | 'flex' | 'stickers' | 'brochures';
}

export interface PrintingPortfolioSample {
  id: string;
  title: string;
  category: string;
  image: string;
}

export interface PrintingAgencyData {
  studioName: string;
  tagline: string;
  bannerImage: string;
  phone: string;
  address: string;
  mapsUrl: string;
  services: PrintingServiceItem[];
  samples: PrintingPortfolioSample[];
}

export interface CoachingPdfItem {
  id: string;
  title: string;
  subject: string;
  description: string;
  pdfUrl: string;
  pagesLabel?: string;
}

export interface CoachingClassLink {
  id: string;
  title: string;
  schedule: string;
  url: string;
}

export interface CoachingData {
  educatorName: string;
  courseTagline: string;
  photo: string;
  phone: string;
  instituteAddress?: string;
  pdfs: CoachingPdfItem[];
  classLinks: CoachingClassLink[];
}

export interface RestaurantMenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  description?: string;
  image: string;
  isAvailable: boolean;
}

export interface RestaurantData {
  restaurantName: string;
  tagline: string;
  bannerImage: string;
  address: string;
  mapsUrl: string;
  phone: string;
  timing: string;
  payAtCounterNote: string;
  menuItems: RestaurantMenuItem[];
}

export interface LeaderAwardItem {
  id: string;
  year: string;
  title: string;
  description: string;
}

export interface LeaderWorkItem {
  id: string;
  title: string;
  location: string;
  image: string;
  description?: string;
}

export interface LeaderTrustData {
  name: string;
  designation: string;
  constituency: string;
  bio: string;
  photo: string;
  phone: string;
  officeAddress: string;
  mapsUrl: string;
  volunteerPassEnabled: boolean;
  awards: LeaderAwardItem[];
  works: LeaderWorkItem[];
  gallery: SpecializedGalleryPhoto[];
}

export interface SpecializedTemplateData {
  theme: SpecializedThemeConfig;
  socialLinks?: SpecializedSocialLinks;
  wedding?: WeddingData;
  real_estate?: RealEstateData;
  printing_agency?: PrintingAgencyData;
  coaching?: CoachingData;
  restaurant?: RestaurantData;
  leader_trust?: LeaderTrustData;
}
