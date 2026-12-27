import React, { useState } from 'react';
import {
  Store,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Phone,
  MessageCircle,
  MapPin,
  Package,
  CheckCircle2,
  Loader2,
  Briefcase,
  Link as LinkIcon,
  ShoppingBag,
  CalendarCheck,
  FileText,
  Ticket,
  Instagram,
  Globe,
  Youtube,
  Twitter,
  ShoppingCart,
  UtensilsCrossed,
  Cake,
  Scissors,
  Stethoscope,
  Hotel,
  Car,
  Building2,
  Shirt,
  Gem,
  Smartphone,
  Armchair,
  GraduationCap,
  Wrench,
  Laptop,
  BedDouble,
  Tag,
  Boxes,
  QrCode,
  Star,
  Key,
  X,
  LogOut,
  Sliders,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Plus,
  Award,
  Film,
  Crown,
  ListOrdered,
} from 'lucide-react';
import {
  BusinessProfile,
  BusinessType,
  BusinessModuleConfig,
  ProfileType,
  EnabledSectionsConfig,
} from '../../types';
import {
  BUSINESS_TYPES,
  MODULE_DEFINITIONS,
  VERTICAL_RELEVANT_MODULES,
  getRelevantModulesForVertical,
} from '../../services/businessConfig';
import { generateSlug, createCategory, createCatalogItem, createBioLink } from '../../services/firebaseService';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { sanitizePhoneNumberInput, isValidPhoneNumber } from '../../utils/phoneHelper';
import {
  ADD_MORE_TOOLS_IDS,
  applyIntentToBusinessUpdates,
  buildStrictSingleIntentConfig,
  captureIntentFromUrl,
  getIntentMetadata,
  getPendingIntent,
  normalizeIntent,
  PRIMARY_GOAL_INTENTS,
  StarterPathId,
} from '../../utils/intentRouting';
import {
  MARKET_PRESETS,
  MarketPresetId,
  consumePendingMarketPreset,
  getMarketPresetById,
  seedMarketPresetContent,
} from '../../utils/marketPresets';

const EXTRA_GROWTH_TOOL_DEFS: {
  key: keyof BusinessModuleConfig;
  title: string;
  description: string;
}[] = [
  {
    key: 'offers',
    title: 'Offers & Counter Passes',
    description: 'Publish discount coupons and claimable billing-counter gift passes.',
  },
  {
    key: 'stamp_card',
    title: 'Digital Loyalty Stamp Card',
    description: 'Reward repeat visitors with stamps and counter reward codes.',
  },
  {
    key: 'counter_hub',
    title: '1-Scan Counter Hub',
    description: 'Single counter QR linking offers, WhatsApp chat, and Google reviews.',
  },
  {
    key: 'reel_finder',
    title: 'Reel #Code Finder',
    description: 'Let followers type #12 from reels to jump straight to items or links.',
  },
  {
    key: 'vip_club',
    title: 'VIP WhatsApp Offer Club',
    description: 'Capture repeat buyers on WhatsApp for festival drops and VIP passes.',
  },
];

interface OnboardingWizardProps {
  onComplete: (business: BusinessProfile) => void;
  onCancel?: () => void;
  createBusinessFn: (data: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<BusinessProfile>;
  currentUserEmail?: string;
  currentUserName?: string;
  onSignOut?: () => void;
}

// 17 Vendor Verticals in exact required sequence
const VENDOR_VERTICAL_KEYS: BusinessType[] = [
  'retail',
  'restaurant',
  'grocery',
  'bakery',
  'salon',
  'clinic',
  'hotel',
  'rental',
  'real_estate',
  'fashion',
  'jewellery',
  'electronics',
  'furniture',
  'education',
  'services',
  'agency',
  'custom',
];

const getVerticalIcon = (verticalId: BusinessType) => {
  switch (verticalId) {
    case 'retail':
      return ShoppingBag;
    case 'restaurant':
      return UtensilsCrossed;
    case 'grocery':
      return Store;
    case 'bakery':
      return Cake;
    case 'salon':
      return Scissors;
    case 'clinic':
      return Stethoscope;
    case 'hotel':
      return Hotel;
    case 'rental':
      return Car;
    case 'real_estate':
      return Building2;
    case 'fashion':
      return Shirt;
    case 'jewellery':
      return Gem;
    case 'electronics':
      return Smartphone;
    case 'furniture':
      return Armchair;
    case 'education':
      return GraduationCap;
    case 'services':
      return Wrench;
    case 'agency':
      return Laptop;
    case 'custom':
      return Briefcase;
    default:
      return Store;
  }
};

const getModuleIcon = (moduleKey: keyof BusinessModuleConfig) => {
  switch (moduleKey) {
    case 'products':
      return Package;
    case 'menu':
      return UtensilsCrossed;
    case 'services':
      return Sparkles;
    case 'rooms':
      return BedDouble;
    case 'vehicles':
      return Car;
    case 'cart_ordering':
      return ShoppingCart;
    case 'table_delivery':
      return UtensilsCrossed;
    case 'booking_appointments':
      return CalendarCheck;
    case 'stay_booking':
      return Hotel;
    case 'rental_booking':
      return Key;
    case 'inquiries':
      return MessageCircle;
    case 'reviews':
      return Star;
    case 'offers':
      return Tag;
    case 'digital_card':
      return QrCode;
    case 'inventory_tracking':
      return Boxes;
    case 'digital_products':
      return FileText;
    default:
      return Sliders;
  }
};

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  onComplete,
  onCancel,
  createBusinessFn,
  currentUserEmail,
  currentUserName,
  onSignOut,
}) => {
  const initialIntent = getPendingIntent() || captureIntentFromUrl(false);
  const initialIntentMeta = getIntentMetadata(initialIntent);

  // Strict Intent-First primary module selection (exactly ONE primary intent active by default)
  const [selectedIntent, setSelectedIntent] = useState<string>(
    () => initialIntentMeta?.intent || 'storefront'
  );
  const [starterPath, setStarterPath] = useState<StarterPathId>(
    () => initialIntentMeta?.starterPath || 'shop_brand'
  );
  const [selectedMarketPreset, setSelectedMarketPreset] = useState<MarketPresetId | null>(
    () => initialIntentMeta?.marketPresetId || null
  );
  const [selectedProfileType, setSelectedProfileType] = useState<ProfileType>(
    () => initialIntentMeta?.profileType || 'vendor'
  );
  const [step, setStep] = useState<number>(() => (initialIntentMeta ? 1 : 0));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMoreTools, setShowMoreTools] = useState<boolean>(false);

  // Common Identity States (honor claimed slug from Hero link-claim bar if present)
  const [claimedSlug] = useState<string>(() => {
    try {
      const raw = sessionStorage.getItem('pagebee_claimed_slug') || '';
      return raw ? generateSlug(raw) : '';
    } catch {
      return '';
    }
  });
  const [name, setName] = useState('');
  const [username, setUsername] = useState(() => claimedSlug);
  const [slug, setSlug] = useState(() => claimedSlug);
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [professionTitle, setProfessionTitle] = useState(() =>
    initialIntentMeta?.label || 'Business Page'
  );

  // Contact States
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState(currentUserEmail || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  // Branding States
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');

  // Vendor-Specific States (strictly single-intent unless user opts into extra tools)
  const [vendorType, setVendorType] = useState<BusinessType>(
    () => initialIntentMeta?.defaultBusinessType || 'retail'
  );
  const [vendorModules, setVendorModules] = useState<BusinessModuleConfig>(() => {
    const strict = buildStrictSingleIntentConfig(initialIntentMeta?.intent || 'storefront');
    return strict.profileType === 'vendor' ? { ...strict.modules } : {};
  });

  const [initialCategoryName, setInitialCategoryName] = useState('Featured');
  const [initialItemName, setInitialItemName] = useState('');
  const [initialItemPrice, setInitialItemPrice] = useState<number>(199);
  const [initialItemImage, setInitialItemImage] = useState('');
  // Vertical-specific initial item fields
  const [initialItemDuration, setInitialItemDuration] = useState<number>(30);
  const [initialItemIsVeg, setInitialItemIsVeg] = useState<boolean>(true);
  const [initialItemSpice, setInitialItemSpice] = useState<'mild' | 'medium' | 'hot'>('mild');
  const [initialItemPrepTime, setInitialItemPrepTime] = useState<number>(20);
  const [initialItemRoomCapacity, setInitialItemRoomCapacity] = useState<number>(2);
  const [initialItemBedType, setInitialItemBedType] = useState<string>('King Bed');
  const [initialItemVehicleModel, setInitialItemVehicleModel] = useState<string>('');
  const [initialItemFuelType, setInitialItemFuelType] = useState<'petrol' | 'diesel' | 'electric' | 'cng'>('petrol');
  const [initialItemTransmission, setInitialItemTransmission] = useState<'manual' | 'automatic'>('manual');
  const [initialItemStock, setInitialItemStock] = useState<number>(50);
  const [initialItemUnit, setInitialItemUnit] = useState<string>('pcs');

  // Creator Module Toggles (strictly ONLY the selected primary intent enabled by default)
  const [creatorModules, setCreatorModules] = useState<BusinessModuleConfig>(() => {
    const strict = buildStrictSingleIntentConfig(initialIntentMeta?.intent || 'bio');
    return { ...strict.modules };
  });

  // Growth / QR Add-ons (ALL off unless explicitly chosen as primary intent or toggled ON)
  const [growthAddons, setGrowthAddons] = useState<Record<string, boolean>>(() => {
    const base: Record<string, boolean> = {
      offers: false,
      stamp_card: false,
      counter_hub: false,
      reel_finder: false,
      vip_club: false,
      membership_passes: false,
      custom_forms: false,
    };
    if (initialIntentMeta) {
      initialIntentMeta.moduleKeys.forEach((k) => {
        if (String(k) in base) base[String(k)] = true;
      });
    }
    return base;
  });

  // Creator Social Links
  const [instagramHandle, setInstagramHandle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [twitterHandle, setTwitterHandle] = useState('');

  // Auto-slug generator
  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === generateSlug(name)) {
      setSlug(generateSlug(val));
    }
    if (!username || username === generateSlug(name)) {
      setUsername(generateSlug(val));
    }
  };

  const handleSelectSingleIntent = (rawIntent: string, advanceStep = true) => {
    const strict = buildStrictSingleIntentConfig(rawIntent);
    setSelectedIntent(strict.intentId);
    setSelectedMarketPreset(strict.meta.marketPresetId || null);
    setStarterPath(strict.meta.starterPath);
    setSelectedProfileType(strict.profileType);
    setVendorType(strict.businessType);
    setProfessionTitle(strict.meta.label);
    setShowMoreTools(false);

    if (strict.profileType === 'creator') {
      setCreatorModules({ ...strict.modules });
      setVendorModules({});
    } else {
      setVendorModules({ ...strict.modules });
      setCreatorModules({});
    }

    setGrowthAddons({
      offers: Boolean(strict.modules.offers),
      stamp_card: Boolean(strict.modules.stamp_card),
      counter_hub: Boolean(strict.modules.counter_hub),
      reel_finder: Boolean(strict.modules.reel_finder),
      vip_club: Boolean(strict.modules.vip_club),
      membership_passes: Boolean(strict.modules.membership_passes),
      custom_forms: Boolean(strict.modules.custom_forms),
    });

    if (advanceStep) {
      setStep(1);
    }
  };

  const handleSelectMarketPreset = (presetId: MarketPresetId, advanceStep = true) => {
    const preset = getMarketPresetById(presetId);
    if (!preset) return;
    const presetIntent = normalizeIntent(preset.specializedTemplate) || 'storefront';
    const strict = buildStrictSingleIntentConfig(presetIntent, preset.businessType);

    setSelectedIntent(strict.intentId);
    setSelectedMarketPreset(presetId);
    setSelectedProfileType(preset.profileType);
    setVendorType(preset.businessType);
    setShowMoreTools(false);
    setStarterPath(preset.profileType === 'creator' ? 'creator_coach' : 'shop_brand');

    if (!name.trim()) {
      setName(preset.sampleBusinessName);
      setSlug(generateSlug(preset.sampleBusinessName));
      setUsername(generateSlug(preset.sampleBusinessName));
    }
    if (!tagline.trim()) {
      setTagline(preset.sampleTagline);
    }
    if (!professionTitle.trim() || professionTitle === 'Business Page') {
      setProfessionTitle(preset.title);
    }

    if (preset.profileType === 'creator') {
      setCreatorModules({ ...strict.modules });
      setVendorModules({});
    } else {
      setVendorModules({ ...strict.modules });
      setCreatorModules({});
    }

    setGrowthAddons({
      offers: false,
      stamp_card: false,
      counter_hub: false,
      reel_finder: false,
      vip_club: false,
      membership_passes: false,
      custom_forms: false,
    });

    if (advanceStep) {
      setStep(1);
    }
  };

  // Auto-apply preset selected from landing page Template Gallery & consume claimed slug
  React.useEffect(() => {
    if (claimedSlug) {
      try {
        sessionStorage.removeItem('pagebee_claimed_slug');
      } catch {}
    }
    const pendingPreset = consumePendingMarketPreset();
    if (pendingPreset) {
      handleSelectMarketPreset(pendingPreset, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectStarterPath = (path: StarterPathId, advanceStep = false) => {
    const defaultIntent =
      path === 'creator_coach' ? 'bio' : path === 'freelancer_pro' ? 'rate_card' : 'storefront';
    handleSelectSingleIntent(defaultIntent, advanceStep);
  };

  const handleVendorTypeSelect = (selectedType: BusinessType) => {
    setVendorType(selectedType);
    const meta = BUSINESS_TYPES[selectedType];
    const strict = buildStrictSingleIntentConfig(selectedIntent || 'storefront', selectedType);
    setVendorModules({ ...strict.modules });

    if (meta.suggestedCategories && meta.suggestedCategories.length > 0) {
      setInitialCategoryName(meta.suggestedCategories[0]);
    }
  };

  const handleVendorModuleToggle = (key: keyof BusinessModuleConfig) => {
    setVendorModules((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleGrowthAddonToggle = (key: string) => {
    setGrowthAddons((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleCreatorModuleToggle = (key: keyof BusinessModuleConfig) => {
    setCreatorModules((prev) => {
      const isCurrentlyActive = (key === 'work_portfolio' || key === 'portfolio')
        ? Boolean(prev.work_portfolio || prev.portfolio)
        : Boolean(prev[key]);
      const nextVal = !isCurrentlyActive;
      const updated = { ...prev };
      if (key === 'work_portfolio' || key === 'portfolio') {
        updated.work_portfolio = nextVal;
        updated.portfolio = nextVal;
      } else {
        updated[key] = nextVal;
      }
      return updated;
    });
  };

  const handleSelectAllCreatorModules = () => {
    setCreatorModules((prev) => ({
      ...prev,
      work_portfolio: true,
      portfolio: true,
      universal_links: true,
      digital_products: true,
      booking_appointments: true,
      events_tickets: true,
      custom_quotes: true,
      reviews: true,
      affiliate_products: true,
    }));
  };

  const handleClearAllCreatorModules = () => {
    setCreatorModules((prev) => ({
      ...prev,
      work_portfolio: false,
      portfolio: false,
      universal_links: false,
      digital_products: false,
      booking_appointments: false,
      events_tickets: false,
      custom_quotes: false,
      reviews: false,
      affiliate_products: false,
    }));
  };

  const currentVerticalMeta = BUSINESS_TYPES[vendorType] || BUSINESS_TYPES.retail;
  const relevantModuleKeys = getRelevantModulesForVertical(vendorType);

  const handleFinalSubmit = async () => {
    if (!name.trim()) {
      setError('Business name is required');
      setStep(1);
      return;
    }
    if (!whatsapp.trim() && !phone.trim()) {
      setError('WhatsApp or phone number is required to receive customer orders');
      setStep(2);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const cleanPhone = phone.trim() || whatsapp.trim();
      const cleanWhatsApp = whatsapp.trim() || phone.trim();
      const strictBase = buildStrictSingleIntentConfig(
        selectedIntent || (selectedProfileType === 'creator' ? 'bio' : 'storefront'),
        selectedProfileType === 'vendor' ? vendorType : undefined
      );
      const isCreator = strictBase.profileType === 'creator';

      const finalModules: BusinessModuleConfig = {
        ...strictBase.modules,
        ...(isCreator ? creatorModules : vendorModules),
        ...(growthAddons.offers ? { offers: true, offers_promotions: true } : {}),
        ...(growthAddons.stamp_card ? { stamp_card: true } : {}),
        ...(growthAddons.counter_hub ? { counter_hub: true } : {}),
        ...(growthAddons.reel_finder ? { reel_finder: true } : {}),
        ...(growthAddons.vip_club ? { vip_club: true } : {}),
        ...(growthAddons.membership_passes ? { membership_passes: true } : {}),
        ...(growthAddons.custom_forms ? { custom_forms: true } : {}),
        analytics: true,
      };

      const activeEnabledModules = new Set<string>(strictBase.enabledModules);
      if (finalModules.universal_links) activeEnabledModules.add('bio');
      if (
        finalModules.products ||
        finalModules.menu ||
        finalModules.services ||
        finalModules.rooms ||
        finalModules.vehicles ||
        finalModules.cart_ordering
      ) {
        activeEnabledModules.add('storefront');
      }
      if (finalModules.rate_card) activeEnabledModules.add('rate_card');
      if (finalModules.digital_products) activeEnabledModules.add('digital_products');
      if (finalModules.offers) activeEnabledModules.add('offers');
      if (finalModules.stamp_card) activeEnabledModules.add('stamp_card');
      if (finalModules.counter_hub) activeEnabledModules.add('counter_hub');
      if (finalModules.reel_finder) activeEnabledModules.add('reel_finder');
      if (finalModules.vip_club) activeEnabledModules.add('vip_club');
      if (finalModules.membership_passes) activeEnabledModules.add('membership_passes');
      if (finalModules.custom_forms) activeEnabledModules.add('forms');
      if (finalModules.booking_appointments) activeEnabledModules.add('bookings');
      if (finalModules.events_tickets) activeEnabledModules.add('events');
      if (finalModules.work_portfolio || finalModules.portfolio) activeEnabledModules.add('portfolio');
      if (finalModules.custom_quotes) activeEnabledModules.add('quotes');
      if (finalModules.affiliate_products) activeEnabledModules.add('affiliate');
      if (finalModules.reviews) activeEnabledModules.add('reviews');

      const starterEnabledSections: EnabledSectionsConfig = {
        showBioLinks: Boolean(finalModules.universal_links),
        showCatalog: Boolean(
          finalModules.products ||
            finalModules.menu ||
            finalModules.services ||
            finalModules.rooms ||
            finalModules.vehicles
        ),
        showCollections: Boolean(
          finalModules.products ||
            finalModules.menu ||
            finalModules.services ||
            finalModules.rooms ||
            finalModules.vehicles
        ),
        showOffers: Boolean(finalModules.offers),
        showReelFinder: Boolean(finalModules.reel_finder),
        showAffiliate: Boolean(finalModules.affiliate_products),
        showDigitalProducts: Boolean(finalModules.digital_products),
        showPortfolio: Boolean(finalModules.work_portfolio || finalModules.portfolio),
        showConsultations: Boolean(finalModules.booking_appointments),
        showEvents: Boolean(finalModules.events_tickets),
        showRateCard: Boolean(finalModules.rate_card),
        showPasses: Boolean(finalModules.membership_passes),
        showReviews: Boolean(finalModules.reviews),
        showVipClub: Boolean(finalModules.vip_club),
      };

      const now = Date.now();
      const creatorModulesConfig = isCreator
        ? {
            portfolio: {
              enabled: Boolean(finalModules.work_portfolio || finalModules.portfolio),
              published: Boolean(finalModules.work_portfolio || finalModules.portfolio),
              updatedAt: now,
            },
            universal_links: {
              enabled: Boolean(finalModules.universal_links),
              published: Boolean(finalModules.universal_links),
              updatedAt: now,
            },
            digital_products: {
              enabled: Boolean(finalModules.digital_products),
              published: Boolean(finalModules.digital_products),
              updatedAt: now,
            },
            booking_appointments: {
              enabled: Boolean(finalModules.booking_appointments),
              published: Boolean(finalModules.booking_appointments),
              updatedAt: now,
            },
            custom_quotes: {
              enabled: Boolean(finalModules.custom_quotes),
              published: Boolean(finalModules.custom_quotes),
              updatedAt: now,
            },
            events_tickets: {
              enabled: Boolean(finalModules.events_tickets),
              published: Boolean(finalModules.events_tickets),
              updatedAt: now,
            },
            reviews: {
              enabled: Boolean(finalModules.reviews),
              published: Boolean(finalModules.reviews),
              updatedAt: now,
            },
            affiliate_products: {
              enabled: Boolean(finalModules.affiliate_products),
              published: Boolean(finalModules.affiliate_products),
              updatedAt: now,
            },
          }
        : undefined;

      const rawInsta = instagramHandle.trim();
      const cleanInstagram = rawInsta
        ? (rawInsta.startsWith('http://') || rawInsta.startsWith('https://') ? rawInsta : `https://instagram.com/${rawInsta.replace(/^@/, '').trim()}`)
        : '';
      const rawWeb = websiteUrl.trim();
      const cleanWebsite = rawWeb
        ? (rawWeb.startsWith('http://') || rawWeb.startsWith('https://') ? rawWeb : `https://${rawWeb.trim()}`)
        : '';
      const rawYT = youtubeUrl.trim();
      const cleanYouTube = rawYT
        ? (rawYT.startsWith('http://') || rawYT.startsWith('https://') ? rawYT : (rawYT.startsWith('@') ? `https://youtube.com/${rawYT}` : `https://youtube.com/@${rawYT}`))
        : '';
      const rawTwit = twitterHandle.trim();
      const cleanTwitter = rawTwit
        ? (rawTwit.startsWith('http://') || rawTwit.startsWith('https://') ? rawTwit : `https://x.com/${rawTwit.replace(/^@/, '').trim()}`)
        : '';
      const rawLinkedIn = linkedinUrl.trim();
      const cleanLinkedIn = rawLinkedIn
        ? (rawLinkedIn.startsWith('http://') || rawLinkedIn.startsWith('https://') ? rawLinkedIn : `https://${rawLinkedIn.trim()}`)
        : '';

      const socialLinksDict: Record<string, string> = {
        ...(cleanInstagram ? { instagram: cleanInstagram } : {}),
        ...(cleanWebsite ? { website: cleanWebsite } : {}),
        ...(cleanYouTube ? { youtube: cleanYouTube } : {}),
        ...(cleanTwitter ? { twitter: cleanTwitter } : {}),
        ...(cleanLinkedIn ? { linkedin: cleanLinkedIn } : {}),
        ...(cleanWhatsApp ? { whatsapp: cleanWhatsApp } : {}),
      };

      const hasSocials = Boolean(cleanInstagram || cleanWebsite || cleanYouTube || cleanTwitter || cleanLinkedIn || cleanWhatsApp);

      const businessData: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
        name: name.trim(),
        username: username.trim() || generateSlug(name),
        slug: slug.trim() || generateSlug(name),
        profileType: isCreator ? 'creator' : 'vendor',
        storeType: isCreator ? 'creator' : 'vendor',
        type: isCreator ? strictBase.businessType : vendorType,
        category: isCreator ? 'creator' : vendorType,
        tagline: tagline.trim() || (isCreator ? professionTitle : ''),
        description: description.trim() || '',
        bio: isCreator ? description.trim() || tagline.trim() : undefined,
        logo: logo.trim() || '',
        profileImage: isCreator ? logo.trim() || '' : undefined,
        banner: banner.trim() || '',
        coverImage: banner.trim() || '',
        phone: cleanPhone,
        whatsapp: cleanWhatsApp,
        email: email.trim() || currentUserEmail || '',
        address: isCreator ? '' : address.trim() || '',
        city: city.trim() || '',
        currency: currency || 'INR',
        currencySymbol: currencySymbol || '₹',
        deliveryAvailable: isCreator ? false : Boolean(finalModules.table_delivery || finalModules.cart_ordering),
        enabledModules: Array.from(activeEnabledModules),
        modules: finalModules,
        enabledSections: starterEnabledSections,
        creatorModulesConfig,
        moduleStates: creatorModulesConfig,
        primaryDestination: strictBase.primaryDestination,
        specializedTemplate: strictBase.specializedTemplate,
        status: 'active',
        publicProfileStatus: 'published',
        isPublished: true,
        storefrontActive: true,
        socials: {
          instagram: cleanInstagram || undefined,
          youtube: cleanYouTube || undefined,
          website: cleanWebsite || undefined,
          linkedin: cleanLinkedIn || undefined,
          twitter: cleanTwitter || undefined,
        },
        socialLinks: socialLinksDict,
        portfolioSettings: isCreator
          ? {
              profession: 'custom',
              themeColor: 'indigo',
              template: 'designer',
              ctaMode: 'whatsapp',
            }
          : undefined,
        subscriptionStatus: 'trial',
        subscriptionPlan: 'trial',
      };

      const activePreset = getMarketPresetById(selectedMarketPreset || strictBase.meta.marketPresetId);
      const activeIntent = getPendingIntent() || initialIntent;
      const baseWithPreset = activePreset
        ? {
            ...businessData,
            type: activePreset.businessType,
            primaryDestination: activePreset.primaryDestination,
            specializedTemplate: activePreset.specializedTemplate,
            enabledModules: [normalizeIntent(activePreset.specializedTemplate) || selectedIntent],
            modules: { ...activePreset.modules, analytics: true },
            enabledSections: { ...activePreset.enabledSections },
            address: businessData.address || activePreset.sampleAddress,
            locationUrl: businessData.locationUrl || activePreset.sampleMapLink,
          }
        : businessData;

      const finalPayload = activeIntent && !activePreset
        ? {
            ...baseWithPreset,
            ...applyIntentToBusinessUpdates(baseWithPreset as BusinessProfile, activeIntent).updates,
          }
        : baseWithPreset;

      const newBiz = await createBusinessFn(finalPayload);

      if (activePreset) {
        await seedMarketPresetContent(newBiz, activePreset.id);
      }

      // Create initial category and item for vendors if provided
      if (!isCreator && initialCategoryName.trim()) {
        try {
          const cat = await createCategory(newBiz.id, {
            name: initialCategoryName.trim(),
            slug: generateSlug(initialCategoryName),
            sortOrder: 0,
            isActive: true,
          });

          if (initialItemName.trim()) {
            const isFood = vendorType === 'restaurant' || vendorType === 'bakery';
            const isHotel = vendorType === 'hotel';
            const isRental = vendorType === 'rental';
            const isService = vendorType === 'salon' || vendorType === 'clinic' || vendorType === 'services' || vendorType === 'agency';

            await createCatalogItem(newBiz.id, {
              slug: generateSlug(initialItemName),
              name: initialItemName.trim(),
              type: isFood
                ? 'menu_item'
                : isHotel
                ? 'room'
                : isRental
                ? 'vehicle'
                : isService
                ? 'service'
                : 'product',
              categoryId: cat.id,
              shortDescription: `Freshly listed offering for ${name.trim()}`,
              detailedDescription: '',
              price: initialItemPrice || 199,
              salePrice: initialItemPrice || 199,
              unit: isHotel ? 'night' : isRental ? 'day' : isFood ? 'portion' : isService ? 'session' : initialItemUnit || currentVerticalMeta.itemLabel.toLowerCase(),
              images: initialItemImage ? [initialItemImage] : [],
              inStock: true,
              stockQuantity: !isService && !isHotel && !isFood ? initialItemStock : undefined,
              durationMinutes: isService ? initialItemDuration : undefined,
              isVeg: isFood ? initialItemIsVeg : undefined,
              spiceLevel: isFood ? initialItemSpice : undefined,
              prepTimeMinutes: isFood ? initialItemPrepTime : undefined,
              roomCapacity: isHotel ? initialItemRoomCapacity : undefined,
              bedType: isHotel ? initialItemBedType : undefined,
              vehicleModel: isRental ? initialItemVehicleModel || undefined : undefined,
              fuelType: isRental ? initialItemFuelType : undefined,
              transmission: isRental ? initialItemTransmission : undefined,
              isFeatured: true,
              isOffer: false,
              isActive: true,
            });
          }
        } catch (catErr) {
          console.warn('Initial category creation non-blocking notice:', catErr);
        }
      }

      // Create initial bio links ONLY if the user's selected intent includes Bio Links
      if (hasSocials && finalModules.universal_links) {
        try {
          let initialBioOrder = 0;
          if (cleanWhatsApp) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'whatsapp',
              title: 'Chat on WhatsApp',
              url: `https://wa.me/${cleanWhatsApp.replace(/[^0-9]/g, '')}`,
              enabled: true,
              order: initialBioOrder++,
              clicks: 0,
            });
          }
          if (cleanInstagram) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'instagram',
              title: 'Follow on Instagram',
              url: cleanInstagram,
              enabled: true,
              order: initialBioOrder++,
              clicks: 0,
            });
          }
          if (cleanWebsite) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'website',
              title: 'Official Website',
              url: cleanWebsite,
              enabled: true,
              order: initialBioOrder++,
              clicks: 0,
            });
          }
          if (cleanYouTube) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'youtube',
              title: 'YouTube Channel',
              url: cleanYouTube,
              enabled: true,
              order: initialBioOrder++,
              clicks: 0,
            });
          }
          if (cleanTwitter) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'twitter',
              title: 'Follow on X',
              url: cleanTwitter,
              enabled: true,
              order: initialBioOrder++,
              clicks: 0,
            });
          }
          if (cleanLinkedIn) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'custom',
              title: 'LinkedIn Profile',
              url: cleanLinkedIn,
              enabled: true,
              order: initialBioOrder++,
              clicks: 0,
            });
          }
        } catch (linkErr) {
          console.warn('Initial bio link creation notice:', linkErr);
        }
      }

      onComplete(newBiz);
    } catch (err: any) {
      console.error('Failed to create store:', err);
      setError(err?.message || 'Failed to initialize store profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalSteps = selectedProfileType === 'creator' ? 3 : 4;

  const vendorStepTitles = [
    { num: 1, title: 'Identity & Vertical' },
    { num: 2, title: 'Contact & WhatsApp' },
    { num: 3, title: 'Store Branding' },
    { num: 4, title: 'Modules & Launch' },
  ];

  const creatorStepTitles = [
    { num: 1, title: 'Handle & Identity' },
    { num: 2, title: 'Creator Modules' },
    { num: 3, title: 'Avatar & Socials' },
  ];

  const currentStepList = selectedProfileType === 'creator' ? creatorStepTitles : vendorStepTitles;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* =========================================================================
          FULL-PAGE SAAS TOP HEADER
         ========================================================================= */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-2xs">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-black text-lg tracking-tight text-slate-900 font-heading">PageBee<span className="text-[#14532D]">.in</span></span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider border border-emerald-200/60">
              Setup Wizard
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-medium hidden md:block border-l border-slate-200 pl-3">
            {selectedProfileType === 'creator' ? 'Creator Studio Setup' : 'Vendor Merchant Store Setup'}
          </p>
        </div>

        {/* Center: Desktop / Tablet Step Stepper */}
        {step > 0 && (
          <nav aria-label="Progress" className="hidden md:flex items-center gap-2">
            {currentStepList.map((s, idx) => {
              const isPassed = step > s.num;
              const isCurrent = step === s.num;
              return (
                <React.Fragment key={s.num}>
                  {idx > 0 && (
                    <div
                      className={`h-0.5 w-6 transition-colors ${
                        isPassed ? 'bg-emerald-600' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isPassed) setStep(s.num);
                    }}
                    disabled={!isPassed}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      isCurrent
                        ? selectedProfileType === 'creator'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-emerald-600 text-white shadow-xs'
                        : isPassed
                        ? 'bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : isPassed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-300 text-slate-600'
                      }`}
                    >
                      {isPassed ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : s.num}
                    </span>
                    <span className="hidden lg:inline">{s.title}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
        )}

        {/* Right: Actions (Exit or Sign Out) */}
        <div className="flex items-center gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(0)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Type</span>
            </button>
          )}

          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Exit Setup</span>
            </button>
          ) : onSignOut ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : null}
        </div>
      </header>

      {/* Mobile Step Progress Indicator */}
      {step > 0 && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                selectedProfileType === 'creator' ? 'bg-indigo-600' : 'bg-emerald-600'
              }`}
            />
            <span className="font-bold text-slate-800">
              Step {step} of {totalSteps}: {currentStepList[step - 1]?.title}
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-400">
            {Math.round((step / totalSteps) * 100)}%
          </span>
        </div>
      )}

      {/* =========================================================================
          MAIN FULL-PAGE SAAS CONTAINER
         ========================================================================= */}
      <main className="flex-1 flex flex-col justify-start max-w-4xl lg:max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {initialIntentMeta && (
          <div className="mb-5 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Setting up <span className="font-bold">{initialIntentMeta.label}</span> — we&apos;ll enable this module and open it directly once setup finishes.
              </span>
            </div>
            <span className="hidden sm:inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200 shrink-0">
              {initialIntentMeta.shortTag}
            </span>
          </div>
        )}
        {/* Error notification banner */}
        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold flex items-center justify-between animate-in fade-in shadow-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-500 hover:text-rose-800 text-xs font-bold px-2 py-1 rounded-lg hover:bg-rose-100 transition cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <div className="w-full bg-white rounded-3xl shadow-sm border border-slate-200/90 p-5 sm:p-8 md:p-10 space-y-8">
          {/* =========================================================================
              STEP 0: 3 CLEAR STARTER PATHS
             ========================================================================= */}
          {step === 0 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                  Clean Intent-First Workspace
                </p>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 font-heading text-balance">
                  What are you building first?
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
                  We activate ONLY the single tool you pick so your dashboard stays clean. Add any extra tools anytime from + Add More Tools.
                </p>
              </div>

              {/* Primary Single-Intent Goal Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch w-full pt-1">
                {[
                  {
                    intentId: 'bio',
                    title: 'Bio Links',
                    desc: 'Share your social links, WhatsApp, and key buttons on one link-in-bio page.',
                    icon: LinkIcon,
                  },
                  {
                    intentId: 'storefront',
                    title: 'WhatsApp Store',
                    desc: 'List products or services with cart checkout and instant WhatsApp orders.',
                    icon: Store,
                  },
                  {
                    intentId: 'rate_card',
                    title: 'QR Menu / Rate Card',
                    desc: 'Publish a fast scannable service price list or menu with WhatsApp booking.',
                    icon: ListOrdered,
                  },
                  {
                    intentId: 'digital_products',
                    title: 'Digital PDFs',
                    desc: 'Sell or distribute paid and free downloadable PDFs, guides, and files.',
                    icon: FileText,
                  },
                ].map((goal) => {
                  const IconComp = goal.icon;
                  const isActive = selectedIntent === goal.intentId && !selectedMarketPreset;
                  return (
                    <button
                      key={goal.intentId}
                      type="button"
                      onClick={() => handleSelectSingleIntent(goal.intentId, true)}
                      className={`p-5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-4 bg-white group ${
                        isActive
                          ? 'border-[#14532D] ring-2 ring-[#14532D]/15 shadow-sm'
                          : 'border-slate-200 hover:border-[#14532D]/60 hover:shadow-sm'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#14532D] flex items-center justify-center">
                            <IconComp className="w-5 h-5" />
                          </div>
                          {isActive && (
                            <span className="w-5 h-5 rounded-full bg-[#14532D] text-white flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div>
                          <h2 className="text-base font-black text-slate-900 font-heading">
                            {goal.title}
                          </h2>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {goal.desc}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D] group-hover:translate-x-0.5 transition-transform">
                        <span>Start with {goal.title}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 1-Click Role-Tailored Market Starter Presets */}
              <div className="pt-6 mt-2 border-t border-slate-200/80 space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                    <Sparkles className="w-3.5 h-3.5 text-[#14532D]" />
                    Or pick a ready-made category template
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 font-heading mt-0.5">
                    Wedding Invite, Real Estate, Leader / Trust, Printing Agency &amp; more
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  {MARKET_PRESETS.map((preset) => {
                    const isSelected = selectedMarketPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectMarketPreset(preset.id, true)}
                        className={`text-left rounded-2xl border-2 bg-white overflow-hidden transition-all cursor-pointer flex flex-col justify-between group ${
                          isSelected
                            ? 'border-[#14532D] ring-4 ring-[#14532D]/15 shadow-lg'
                            : 'border-slate-200 hover:border-[#14532D]/60 hover:shadow-md'
                        }`}
                      >
                        <div>
                          <div className="relative h-28 bg-slate-100 overflow-hidden">
                            <img
                              src={preset.previewImage}
                              alt={preset.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                            <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-[#14532D] text-white text-[10px] font-bold">
                              {preset.badge}
                            </span>
                          </div>
                          <div className="p-3.5 space-y-1.5">
                            <h3 className="text-sm font-black text-slate-900 leading-snug">
                              {preset.title}
                            </h3>
                            <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                              {preset.tagline}
                            </p>
                            <ul className="pt-1.5 space-y-1 text-[10px] text-slate-700">
                              {preset.highlights.slice(0, 3).map((item) => (
                                <li key={item} className="flex items-center gap-1.5">
                                  <Check className="w-3 h-3 text-[#14532D] shrink-0" />
                                  <span className="truncate">{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <div className="px-3.5 pb-3.5 pt-2">
                          <span className="w-full py-2 px-3 rounded-xl bg-[#F6FAF7] group-hover:bg-[#14532D] text-[#14532D] group-hover:text-white border border-[#CFE3D5] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors">
                            <span>Use Template</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              VENDOR ONBOARDING FLOW
             ========================================================================= */}
          {selectedProfileType === 'vendor' && step > 0 && (
            <div className="space-y-6">
              {/* VENDOR STEP 1: Business Identity & Business Vertical */}
              {step === 1 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      Business Identity &amp; Vertical
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Set your store name, URL slug, and select your business vertical.
                    </p>
                  </div>

                  <div className="space-y-5">
                    {/* Business Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Business Name *
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => handleNameChange(e.target.value)}
                        placeholder={`e.g. ${currentVerticalMeta.label} Store`}
                        className="w-full px-4 py-3 text-sm font-semibold text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition"
                        required
                      />
                    </div>

                    {/* Slug & Tagline */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Store URL Slug *
                        </label>
                        <div className="flex items-center text-xs border border-slate-200 rounded-xl bg-slate-50 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500 transition">
                          <span className="pl-3.5 text-slate-400 font-mono select-none">
                            https://
                          </span>
                          <input
                            type="text"
                            value={slug}
                            onChange={(e) => setSlug(generateSlug(e.target.value))}
                            placeholder="store-slug"
                            className="w-full py-3 text-xs bg-transparent focus:outline-hidden font-mono text-emerald-800 font-bold"
                          />
                          <span className="pr-3.5 text-slate-500 font-mono select-none shrink-0">
                            .pagebee.in
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Tagline / One-liner
                        </label>
                        <input
                          type="text"
                          value={tagline}
                          onChange={(e) => setTagline(e.target.value)}
                          placeholder="e.g. Quality You Can Trust"
                          className="w-full px-4 py-3 text-sm text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition"
                        />
                      </div>
                    </div>

                    {/* Business Vertical Selection (17 Verticals Grid) */}
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Business Vertical * ({VENDOR_VERTICAL_KEYS.length} Verticals Available)
                        </label>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          Selected: {currentVerticalMeta.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[380px] overflow-y-auto p-2 border border-slate-200 rounded-2xl bg-slate-50/70">
                        {VENDOR_VERTICAL_KEYS.map((vertId) => {
                          const vertMeta = BUSINESS_TYPES[vertId];
                          if (!vertMeta) return null;
                          const isSelected = vendorType === vertId;
                          const IconComp = getVerticalIcon(vertId);

                          return (
                            <button
                              key={vertId}
                              type="button"
                              onClick={() => handleVendorTypeSelect(vertId)}
                              className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between min-h-[92px] cursor-pointer group ${
                                isSelected
                                  ? 'bg-white border-emerald-600 ring-2 ring-emerald-500/25 shadow-md text-slate-900'
                                  : 'bg-white/80 border-slate-200/90 text-slate-700 hover:border-emerald-300 hover:bg-white hover:shadow-xs'
                              }`}
                            >
                              <div className="flex items-start justify-between w-full mb-1.5">
                                <div
                                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-100 text-slate-600 group-hover:bg-emerald-50 group-hover:text-emerald-700'
                                  }`}
                                >
                                  <IconComp className="w-4 h-4" />
                                </div>
                                {isSelected && (
                                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                              </div>
                              <div>
                                <h3 className="text-xs font-bold leading-tight truncate">{vertMeta.label}</h3>
                                <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5 leading-tight">
                                  {vertMeta.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Modules and first item fields will automatically tailor to your selected vertical.</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Type</span>
                    </button>

                    <button
                      type="button"
                      disabled={!name.trim()}
                      onClick={() => {
                        if (!name.trim()) {
                          setError('Please enter your business name');
                          return;
                        }
                        setError(null);
                        setStep(2);
                      }}
                      className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Continue to Contact</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* VENDOR STEP 2: Contact & WhatsApp Ordering */}
              {step === 2 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      Contact &amp; WhatsApp Ordering
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Customer orders, inquiries, and booking confirmations will be dispatched directly to your WhatsApp.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          WhatsApp Order Number *
                        </label>
                        <div className="relative">
                          <MessageCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            value={whatsapp}
                            onChange={(e) => {
                              const sanitized = sanitizePhoneNumberInput(e.target.value);
                              setWhatsapp(sanitized);
                              if (!phone) setPhone(sanitized);
                            }}
                            placeholder="e.g. +91 9876543210"
                            className="w-full pl-10 pr-4 py-3 text-sm font-semibold text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition font-mono"
                            required
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Orders from storefront cart will open directly in this WhatsApp chat
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Calling Phone Number (Optional)
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            value={phone}
                            onChange={(e) => setPhone(sanitizePhoneNumberInput(e.target.value))}
                            placeholder="e.g. +91 9876543210"
                            className="w-full pl-10 pr-4 py-3 text-sm font-semibold text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          City / Locality
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Mumbai, Bengaluru, Delhi"
                          className="w-full px-4 py-3 text-sm text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Store Currency
                        </label>
                        <select
                          value={currency}
                          onChange={(e) => {
                            setCurrency(e.target.value);
                            setCurrencySymbol(
                              e.target.value === 'INR'
                                ? '₹'
                                : e.target.value === 'USD'
                                ? '$'
                                : e.target.value === 'EUR'
                                ? '€'
                                : e.target.value === 'GBP'
                                ? '£'
                                : '₹'
                            );
                          }}
                          className="w-full px-4 py-3 text-sm font-semibold text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white transition"
                        >
                          <option value="INR">INR (₹ - Indian Rupee)</option>
                          <option value="USD">USD ($ - US Dollar)</option>
                          <option value="EUR">EUR (€ - Euro)</option>
                          <option value="GBP">GBP (£ - British Pound)</option>
                          <option value="AED">AED (AED - UAE Dirham)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Physical Store / Office Address (Optional)
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                        <textarea
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Shop / Unit Number, Street Name, Landmark, PIN Code"
                          rows={2}
                          className="w-full pl-10 pr-4 py-3 text-sm text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      disabled={!whatsapp.trim() && !phone.trim()}
                      onClick={() => {
                        if (!whatsapp.trim() && !phone.trim()) {
                          setError('WhatsApp order number is required');
                          return;
                        }
                        setError(null);
                        setStep(3);
                      }}
                      className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Continue to Branding</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* VENDOR STEP 3: Store Branding */}
              {step === 3 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      Store Branding &amp; Visuals
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Upload your store logo and banner image to build credibility with buyers.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <ImageUploadInput
                      label="Store Logo / Profile Picture"
                      value={logo}
                      onChange={setLogo}
                      aspectRatio="square"
                      suggestedPresetType="logo"
                      helperText="Square 1:1 image displayed on your storefront and WhatsApp shares"
                    />

                    <ImageUploadInput
                      label="Store Header Banner"
                      value={banner}
                      onChange={setBanner}
                      aspectRatio="banner"
                      suggestedPresetType="banner"
                      helperText="16:9 banner displayed across the top of your digital store"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Connect Social Channels (Optional)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                          <Instagram className="w-3.5 h-3.5 text-pink-600" />
                          Instagram Handle
                        </label>
                        <input
                          type="text"
                          value={instagramHandle}
                          onChange={(e) => setInstagramHandle(e.target.value)}
                          placeholder="@username"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-emerald-600" />
                          Website URL
                        </label>
                        <input
                          type="text"
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          placeholder="https://mywebsite.com"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Continue to Modules</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* VENDOR STEP 4: Tailored Modules & Launch */}
              {step === 4 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                        {currentVerticalMeta.label} • Intent-First Setup
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading mt-1">
                      Primary Module &amp; Launch
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Only your selected module is turned on so your dashboard stays focused. You can add any extra tools anytime from + Add More Tools.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {(() => {
                      const primaryMeta = getIntentMetadata(selectedIntent) || getIntentMetadata('storefront')!;
                      const extraToolMetas = ADD_MORE_TOOLS_IDS
                        .filter((id) => id !== primaryMeta.intent)
                        .map((id) => getIntentMetadata(id))
                        .filter(Boolean) as NonNullable<ReturnType<typeof getIntentMetadata>>[];

                      const isExtraToolActive = (toolId: string) => {
                        const meta = getIntentMetadata(toolId);
                        if (!meta) return false;
                        return meta.moduleKeys.some((k) =>
                          k in growthAddons ? Boolean(growthAddons[String(k)]) : Boolean(vendorModules[k])
                        );
                      };

                      const handleToggleExtraTool = (toolId: string) => {
                        const meta = getIntentMetadata(toolId);
                        if (!meta) return;
                        const currentlyActive = isExtraToolActive(toolId);
                        const nextVal = !currentlyActive;
                        meta.moduleKeys.forEach((k) => {
                          if (String(k) in growthAddons) {
                            setGrowthAddons((prev) => ({ ...prev, [String(k)]: nextVal }));
                          } else {
                            setVendorModules((prev) => ({ ...prev, [k]: nextVal }));
                          }
                        });
                      };

                      return (
                        <div className="space-y-4">
                          <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50/70 flex items-start justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-black text-emerald-950">{primaryMeta.label}</span>
                                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold uppercase">
                                  Active Primary Module
                                </span>
                              </div>
                              <p className="text-xs text-emerald-900/80 leading-relaxed">
                                {primaryMeta.description}
                              </p>
                            </div>
                            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          </div>

                          {/* Collapsed + Enable More Tools Accordion */}
                          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                            <button
                              type="button"
                              aria-expanded={showMoreTools}
                              onClick={() => setShowMoreTools((prev) => !prev)}
                              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100/80 transition cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                <Plus className="w-4 h-4 text-emerald-600" />
                                <span>+ Add More Tools (Optional — keep off for a clean workspace)</span>
                              </span>
                              {showMoreTools ? (
                                <ChevronUp className="w-4 h-4 text-slate-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-400" />
                              )}
                            </button>

                            {showMoreTools && (
                              <div className="p-4 pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {extraToolMetas.map((tool) => {
                                  const isEnabled = isExtraToolActive(tool.intent);
                                  return (
                                    <button
                                      key={tool.intent}
                                      type="button"
                                      onClick={() => handleToggleExtraTool(tool.intent)}
                                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                                        isEnabled
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <div className="text-xs font-bold truncate">{tool.label}</div>
                                        <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                                          {tool.description}
                                        </p>
                                      </div>
                                      <span
                                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                          isEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'
                                        }`}
                                      >
                                        {isEnabled && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* First Offering / Item Tailored to Vertical */}
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Package className="w-4 h-4 text-emerald-600" />
                          <span>Add Your First {currentVerticalMeta.itemLabel} (Optional)</span>
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-500">
                          Can be updated anytime
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            {currentVerticalMeta.categoryName} *
                          </label>
                          <input
                            type="text"
                            value={initialCategoryName}
                            onChange={(e) => setInitialCategoryName(e.target.value)}
                            placeholder={`e.g. ${currentVerticalMeta.suggestedCategories[0] || 'Featured'}`}
                            className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-900 border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Price ({currencySymbol})
                          </label>
                          <input
                            type="number"
                            value={initialItemPrice}
                            onChange={(e) => setInitialItemPrice(Number(e.target.value))}
                            className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-900 border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {currentVerticalMeta.itemLabel} Name
                        </label>
                        <input
                          type="text"
                          value={initialItemName}
                          onChange={(e) => setInitialItemName(e.target.value)}
                          placeholder={`e.g. Signature ${currentVerticalMeta.itemLabel}`}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-900 border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <ImageUploadInput
                        label={`${currentVerticalMeta.itemLabel} Photo (Optional)`}
                        value={initialItemImage}
                        onChange={setInitialItemImage}
                        aspectRatio="square"
                        suggestedPresetType="item"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setStep(3)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleFinalSubmit}
                      className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/25 transition flex items-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Setting Up Storefront...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>Launch {name || 'Store'} Storefront</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
              CREATOR ONBOARDING FLOW
             ========================================================================= */}
          {selectedProfileType === 'creator' && step > 0 && (
            <div className="space-y-6">
              {/* CREATOR STEP 1 */}
              {step === 1 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      Creator Identity &amp; Handle
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Set your creator brand name, public @handle, and professional title.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Creator / Brand Name *
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => handleNameChange(e.target.value)}
                          placeholder="e.g. Alex Rivera, DevStudio"
                          className="w-full px-4 py-3 text-sm font-semibold border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Public Handle @username *
                        </label>
                        <div className="flex items-center text-xs border border-slate-200 rounded-xl bg-slate-50 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500">
                          <span className="pl-3.5 text-slate-400 font-mono">@</span>
                          <input
                            type="text"
                            value={username}
                            onChange={(e) => {
                              setUsername(generateSlug(e.target.value));
                              setSlug(generateSlug(e.target.value));
                            }}
                            placeholder="username"
                            className="w-full py-3 pr-3 text-xs bg-transparent focus:outline-hidden font-mono text-indigo-800 font-bold"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Profession / Headline *
                        </label>
                        <input
                          type="text"
                          value={professionTitle}
                          onChange={(e) => setProfessionTitle(e.target.value)}
                          placeholder="e.g. UI/UX Designer, Growth Consultant"
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          WhatsApp / Contact Phone *
                        </label>
                        <div className="relative">
                          <MessageCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-600" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            value={whatsapp}
                            onChange={(e) => {
                              const sanitized = sanitizePhoneNumberInput(e.target.value);
                              setWhatsapp(sanitized);
                              if (!phone) setPhone(sanitized);
                            }}
                            placeholder="e.g. +91 9876543210"
                            className="w-full pl-10 pr-4 py-3 text-sm font-semibold border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-mono"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Bio / Elevator Pitch (Optional)
                      </label>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="e.g. Helping startups craft conversion-focused digital products and brand systems."
                        rows={2}
                        className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Type</span>
                    </button>
                    <button
                      type="button"
                      disabled={!name.trim() || !whatsapp.trim()}
                      onClick={() => {
                        if (!name.trim() || !whatsapp.trim()) {
                          setError('Name and contact number are required');
                          return;
                        }
                        setError(null);
                        setStep(2);
                      }}
                      className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20 transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Continue to Modules</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* CREATOR STEP 2 */}
              {step === 2 && (() => {
                const primaryMeta = getIntentMetadata(selectedIntent) || getIntentMetadata('bio')!;
                const extraToolMetas = ADD_MORE_TOOLS_IDS
                  .filter((id) => id !== primaryMeta.intent)
                  .map((id) => getIntentMetadata(id))
                  .filter(Boolean) as NonNullable<ReturnType<typeof getIntentMetadata>>[];

                const isExtraActive = (toolId: string) => {
                  const meta = getIntentMetadata(toolId);
                  if (!meta) return false;
                  return meta.moduleKeys.some((k) =>
                    String(k) in growthAddons ? Boolean(growthAddons[String(k)]) : Boolean(creatorModules[k])
                  );
                };

                const handleToggleExtra = (toolId: string) => {
                  const meta = getIntentMetadata(toolId);
                  if (!meta) return;
                  const nextVal = !isExtraActive(toolId);
                  meta.moduleKeys.forEach((k) => {
                    if (String(k) in growthAddons) {
                      setGrowthAddons((prev) => ({ ...prev, [String(k)]: nextVal }));
                    } else {
                      handleCreatorModuleToggle(k);
                    }
                  });
                };

                return (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      Your Primary Module
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Only <strong>{primaryMeta.label}</strong> is enabled so your workspace stays clean. Add more tools anytime inside your dashboard.
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl border-2 border-indigo-600 bg-indigo-50/50 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-black text-base text-slate-900">{primaryMeta.label}</h3>
                        <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold uppercase">
                          Active Primary Module
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{primaryMeta.description}</p>
                    </div>
                    <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </div>

                  {/* Collapsed + Add More Tools Accordion */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={showMoreTools}
                      onClick={() => setShowMoreTools((prev) => !prev)}
                      className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100/80 transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="w-4 h-4 text-indigo-600" />
                        <span>+ Add More Tools (Optional — {extraToolMetas.length} available)</span>
                      </span>
                      {showMoreTools ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    {showMoreTools && (
                      <div className="p-4 pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {extraToolMetas.map((tool) => {
                          const active = isExtraActive(tool.intent);
                          return (
                            <button
                              key={tool.intent}
                              type="button"
                              onClick={() => handleToggleExtra(tool.intent)}
                              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                                active
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{tool.label}</div>
                                <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                                  {tool.description}
                                </p>
                              </div>
                              <span
                                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                  active ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'
                                }`}
                              >
                                {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20 transition flex items-center gap-2 cursor-pointer"
                    >
                      <span>Continue to Branding</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                );
              })()}

              {/* CREATOR STEP 3 */}
              {step === 3 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      Profile Photo &amp; Social Links
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Upload your avatar photo and connect your social handles.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <ImageUploadInput
                      label="Creator Avatar / Photo"
                      value={logo}
                      onChange={setLogo}
                      aspectRatio="square"
                      suggestedPresetType="logo"
                      helperText="Square 1:1 headshot or brand mark"
                    />

                    <ImageUploadInput
                      label="Cover Banner (Optional)"
                      value={banner}
                      onChange={setBanner}
                      aspectRatio="banner"
                      suggestedPresetType="banner"
                      helperText="16:9 banner displayed on portfolio & bio"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Connect Social Channels (Optional)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                          <Instagram className="w-3.5 h-3.5 text-pink-600" />
                          Instagram Handle
                        </label>
                        <input
                          type="text"
                          value={instagramHandle}
                          onChange={(e) => setInstagramHandle(e.target.value)}
                          placeholder="@username"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-indigo-600" />
                          Website URL
                        </label>
                        <input
                          type="text"
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          placeholder="https://mywebsite.com"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                          <Youtube className="w-3.5 h-3.5 text-red-600" />
                          YouTube Channel (Optional)
                        </label>
                        <input
                          type="text"
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          placeholder="https://youtube.com/@channel"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                          <Twitter className="w-3.5 h-3.5 text-slate-900" />
                          Twitter / X Handle (Optional)
                        </label>
                        <input
                          type="text"
                          value={twitterHandle}
                          onChange={(e) => setTwitterHandle(e.target.value)}
                          placeholder="@handle"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setStep(2)}
                      className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleFinalSubmit}
                      className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition flex items-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating Creator Studio...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>Launch Creator Studio</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
