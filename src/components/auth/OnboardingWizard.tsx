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
  applyIntentToBusinessUpdates,
  captureIntentFromUrl,
  getIntentMetadata,
  getPendingIntent,
  StarterPathId,
} from '../../utils/intentRouting';
import {
  MARKET_PRESETS,
  MarketPresetId,
  consumePendingMarketPreset,
  getMarketPresetById,
  seedMarketPresetContent,
} from '../../utils/marketPresets';

const SHOP_STARTER_MODULE_KEYS: (keyof BusinessModuleConfig)[] = [
  'products',
  'menu',
  'services',
  'rooms',
  'vehicles',
  'cart_ordering',
  'offers',
  'reviews',
  'inquiries',
];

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

  // Step 0: 3 Clear Starter Paths ('creator_coach' | 'shop_brand' | 'freelancer_pro')
  const [starterPath, setStarterPath] = useState<StarterPathId>(
    () => initialIntentMeta?.starterPath || 'shop_brand'
  );
  const [selectedMarketPreset, setSelectedMarketPreset] = useState<MarketPresetId | null>(null);
  const [selectedProfileType, setSelectedProfileType] = useState<ProfileType>(
    () => initialIntentMeta?.profileType || 'vendor'
  );
  const [step, setStep] = useState<number>(() => (initialIntentMeta ? 1 : 0));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMoreTools, setShowMoreTools] = useState<boolean>(false);

  // Common Identity States
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [professionTitle, setProfessionTitle] = useState(() =>
    initialIntentMeta?.starterPath === 'freelancer_pro'
      ? 'Freelancer / Personal Pro'
      : 'Creator / Coach'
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

  // Vendor-Specific States (Shop / Brand starter path defaults to Catalog, Collections, Offers, VIP Leads & Reviews)
  const [vendorType, setVendorType] = useState<BusinessType>('retail');
  const [vendorModules, setVendorModules] = useState<BusinessModuleConfig>(() => {
    const base: BusinessModuleConfig = {
      products: true,
      cart_ordering: true,
      offers: true,
      vip_club: true,
      reviews: true,
      inquiries: false,
      inventory_tracking: false,
      digital_card: false,
    };
    if (initialIntentMeta?.profileType === 'vendor') {
      initialIntentMeta.moduleKeys.forEach((k) => {
        base[k] = true;
      });
    }
    return base;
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

  // Creator & Freelancer Module Toggles (pre-configured per selected starter path & pending intent)
  const [creatorModules, setCreatorModules] = useState<BusinessModuleConfig>(() => {
    const isFreelancer = initialIntentMeta?.starterPath === 'freelancer_pro';
    const base: BusinessModuleConfig = isFreelancer
      ? {
          universal_links: true,
          work_portfolio: true,
          portfolio: true,
          rate_card: true,
          booking_appointments: true,
          custom_forms: true,
          custom_quotes: false,
          reviews: false,
          digital_products: false,
          events_tickets: false,
          affiliate_products: false,
          recommendations: false,
          products: false,
          cart_ordering: false,
          table_delivery: false,
          offers: false,
          stamp_card: false,
          counter_hub: false,
          reel_finder: false,
          vip_club: false,
          membership_passes: false,
        }
      : {
          universal_links: true,
          digital_products: true,
          affiliate_products: true,
          recommendations: true,
          reviews: true,
          work_portfolio: false,
          portfolio: false,
          rate_card: false,
          booking_appointments: false,
          custom_forms: false,
          custom_quotes: false,
          events_tickets: false,
          products: false,
          cart_ordering: false,
          table_delivery: false,
          offers: false,
          stamp_card: false,
          counter_hub: false,
          reel_finder: false,
          vip_club: false,
          membership_passes: false,
        };
    if (initialIntentMeta) {
      initialIntentMeta.moduleKeys.forEach((k) => {
        base[k] = true;
      });
      if (initialIntentMeta.intent === 'portfolio') {
        base.portfolio = true;
        base.work_portfolio = true;
      }
    }
    return base;
  });

  // Growth / QR Add-ons (optional under + Enable More Tools)
  const [growthAddons, setGrowthAddons] = useState<Record<string, boolean>>(() => {
    const isShopBrand = initialIntentMeta?.starterPath === 'shop_brand';
    const base: Record<string, boolean> = {
      offers: isShopBrand,
      stamp_card: false,
      counter_hub: false,
      reel_finder: false,
      vip_club: isShopBrand,
      membership_passes: false,
      custom_forms: initialIntentMeta?.starterPath === 'freelancer_pro',
    };
    if (initialIntentMeta) {
      initialIntentMeta.moduleKeys.forEach((k) => {
        base[String(k)] = true;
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

  const handleSelectMarketPreset = (presetId: MarketPresetId, advanceStep = true) => {
    const preset = getMarketPresetById(presetId);
    if (!preset) return;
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
    if (!professionTitle.trim()) {
      setProfessionTitle(preset.title);
    }

    if (preset.profileType === 'creator') {
      setCreatorModules(preset.modules);
    } else {
      setVendorModules(preset.modules);
    }

    setGrowthAddons({
      offers: Boolean(preset.modules.offers),
      stamp_card: Boolean(preset.modules.stamp_card),
      counter_hub: Boolean(preset.modules.counter_hub),
      reel_finder: Boolean(preset.modules.reel_finder),
      vip_club: Boolean(preset.modules.vip_club),
      membership_passes: Boolean(preset.modules.membership_passes),
      custom_forms: Boolean(preset.modules.custom_forms),
    });

    if (advanceStep) {
      setStep(1);
    }
  };

  // Auto-apply preset selected from landing page Template Gallery
  React.useEffect(() => {
    const pendingPreset = consumePendingMarketPreset();
    if (pendingPreset) {
      handleSelectMarketPreset(pendingPreset, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectStarterPath = (path: StarterPathId, advanceStep = false) => {
    setSelectedMarketPreset(null);
    setStarterPath(path);
    setShowMoreTools(false);

    if (path === 'creator_coach') {
      setSelectedProfileType('creator');
      setProfessionTitle('Creator / Coach');
      setCreatorModules({
        universal_links: true,
        digital_products: true,
        affiliate_products: true,
        recommendations: true,
        reviews: true,
        work_portfolio: false,
        portfolio: false,
        rate_card: false,
        booking_appointments: false,
        custom_forms: false,
        custom_quotes: false,
        events_tickets: false,
        products: false,
        cart_ordering: false,
        table_delivery: false,
      });
      setGrowthAddons({
        offers: false,
        stamp_card: false,
        counter_hub: false,
        reel_finder: false,
        vip_club: false,
        membership_passes: false,
        custom_forms: false,
      });
    } else if (path === 'freelancer_pro') {
      setSelectedProfileType('creator');
      setProfessionTitle('Freelancer / Personal Pro');
      setCreatorModules({
        universal_links: true,
        work_portfolio: true,
        portfolio: true,
        rate_card: true,
        booking_appointments: true,
        custom_forms: true,
        custom_quotes: false,
        reviews: false,
        digital_products: false,
        events_tickets: false,
        affiliate_products: false,
        recommendations: false,
        products: false,
        cart_ordering: false,
        table_delivery: false,
      });
      setGrowthAddons({
        offers: false,
        stamp_card: false,
        counter_hub: false,
        reel_finder: false,
        vip_club: false,
        membership_passes: false,
        custom_forms: true,
      });
    } else {
      // shop_brand
      setSelectedProfileType('vendor');
      const relevantKeys = getRelevantModulesForVertical(vendorType);
      const primaryCatalogKey =
        relevantKeys.find((k) =>
          ['products', 'menu', 'services', 'rooms', 'vehicles'].includes(String(k))
        ) || 'products';
      const nextVendorMods: BusinessModuleConfig = {};
      for (const k of relevantKeys) {
        nextVendorMods[k] =
          k === primaryCatalogKey ||
          k === 'cart_ordering' ||
          k === 'offers' ||
          k === 'reviews';
      }
      nextVendorMods.vip_club = true;
      nextVendorMods.booking_appointments = false;
      setVendorModules(nextVendorMods);
      setGrowthAddons({
        offers: true,
        stamp_card: false,
        counter_hub: false,
        reel_finder: false,
        vip_club: true,
        membership_passes: false,
        custom_forms: false,
      });
    }

    if (advanceStep) {
      setStep(1);
    }
  };

  const handleVendorTypeSelect = (selectedType: BusinessType) => {
    setVendorType(selectedType);
    const meta = BUSINESS_TYPES[selectedType];
    const relevantKeys = getRelevantModulesForVertical(selectedType);
    const primaryCatalogKey = relevantKeys.find((k) =>
      ['products', 'menu', 'services', 'rooms', 'vehicles'].includes(String(k))
    );

    // Pre-enable only Shop / Brand starter tools for this vertical
    const newConfig: BusinessModuleConfig = {};
    for (const key of relevantKeys) {
      newConfig[key] =
        key === primaryCatalogKey ||
        key === 'cart_ordering' ||
        key === 'offers' ||
        key === 'reviews';
    }
    newConfig.vip_club = true;
    newConfig.booking_appointments = false;
    setVendorModules(newConfig);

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
      const isCreator = selectedProfileType === 'creator';

      let finalModules: BusinessModuleConfig;
      let creatorModulesConfig: Record<string, any> | undefined = undefined;
      let starterEnabledSections: EnabledSectionsConfig;

      if (isCreator) {
        const isBio = Boolean(creatorModules.universal_links);
        const isPort = Boolean(creatorModules.work_portfolio || creatorModules.portfolio);
        const isDigital = Boolean(creatorModules.digital_products);
        const isConsult = Boolean(creatorModules.booking_appointments);
        const isQuotes = Boolean(creatorModules.custom_quotes);
        const isEvents = Boolean(creatorModules.events_tickets);
        const isReviews = Boolean(creatorModules.reviews);
        const isAffiliate = Boolean(creatorModules.affiliate_products);
        const isRateCard = Boolean(creatorModules.rate_card);
        const isCustomForms = Boolean(creatorModules.custom_forms || growthAddons.custom_forms);
        const isOffers = Boolean(growthAddons.offers);
        const isPasses = Boolean(growthAddons.membership_passes);
        const isReels = Boolean(growthAddons.reel_finder);
        const isVipClub = Boolean(growthAddons.vip_club);

        finalModules = {
          universal_links: isBio,
          work_portfolio: isPort,
          portfolio: isPort,
          digital_products: isDigital,
          booking_appointments: isConsult,
          custom_quotes: isQuotes,
          events_tickets: isEvents,
          reviews: isReviews,
          affiliate_products: isAffiliate,
          recommendations: isAffiliate,
          rate_card: isRateCard,
          custom_forms: isCustomForms,
          offers: isOffers,
          membership_passes: isPasses,
          stamp_card: Boolean(growthAddons.stamp_card),
          counter_hub: Boolean(growthAddons.counter_hub),
          reel_finder: isReels,
          vip_club: isVipClub,
          products: false,
          cart_ordering: false,
          table_delivery: false,
          analytics: true,
        };

        starterEnabledSections = {
          showBioLinks: isBio,
          showCatalog: false,
          showCollections: false,
          showOffers: isOffers,
          showReelFinder: isReels,
          showAffiliate: isAffiliate,
          showDigitalProducts: isDigital,
          showPortfolio: isPort,
          showConsultations: isConsult,
          showEvents: isEvents,
          showRateCard: isRateCard,
          showPasses: isPasses,
          showReviews: isReviews,
          showVipClub: isVipClub,
        };

        // Enabling a module in onboarding MUST NOT automatically publish it.
        // New module state must be enabled=true and published=false so Creator can configure before publishing.
        const now = Date.now();
        creatorModulesConfig = {
          portfolio: { enabled: isPort, published: false, updatedAt: now },
          universal_links: { enabled: isBio, published: true, updatedAt: now },
          digital_products: { enabled: isDigital, published: false, updatedAt: now },
          booking_appointments: { enabled: isConsult, published: false, updatedAt: now },
          custom_quotes: { enabled: isQuotes, published: false, updatedAt: now },
          events_tickets: { enabled: isEvents, published: false, updatedAt: now },
          reviews: { enabled: isReviews, published: false, updatedAt: now },
          affiliate_products: { enabled: isAffiliate, published: false, updatedAt: now },
        };
      } else {
        // Strict Vendor module saving:
        // Initialize ALL unrelated modules as explicitly false
        const relevantKeysSet = new Set(getRelevantModulesForVertical(vendorType));
        finalModules = {
          products: false,
          services: false,
          menu: false,
          rooms: false,
          vehicles: false,
          cart_ordering: false,
          table_delivery: false,
          booking_appointments: false,
          stay_booking: false,
          rental_booking: false,
          inquiries: false,
          reviews: false,
          offers: false,
          digital_card: false,
          inventory_tracking: false,
          digital_products: false,
          universal_links: false,
          work_portfolio: false,
          portfolio: false,
          affiliate_products: false,
          recommendations: false,
          custom_quotes: false,
          events_tickets: false,
          rate_card: false,
          membership_passes: Boolean(growthAddons.membership_passes),
          custom_forms: Boolean(growthAddons.custom_forms),
          stamp_card: Boolean(growthAddons.stamp_card),
          counter_hub: Boolean(growthAddons.counter_hub),
          reel_finder: Boolean(growthAddons.reel_finder),
          vip_club: Boolean(growthAddons.vip_club),
          analytics: true,
        };

        // Enable ONLY relevant modules that the vendor toggled on
        for (const key of relevantKeysSet) {
          if (vendorModules[key]) {
            finalModules[key] = true;
          }
        }

        const hasCatalog = Boolean(
          finalModules.products ||
            finalModules.menu ||
            finalModules.services ||
            finalModules.rooms ||
            finalModules.vehicles
        );

        starterEnabledSections = {
          showBioLinks: false,
          showCatalog: hasCatalog,
          showCollections: hasCatalog,
          showOffers: Boolean(finalModules.offers),
          showReelFinder: Boolean(finalModules.reel_finder),
          showAffiliate: false,
          showDigitalProducts: Boolean(finalModules.digital_products),
          showPortfolio: false,
          showConsultations: Boolean(finalModules.booking_appointments),
          showEvents: false,
          showRateCard: Boolean(finalModules.rate_card),
          showPasses: Boolean(finalModules.membership_passes),
          showReviews: Boolean(finalModules.reviews),
          showVipClub: Boolean(finalModules.vip_club),
        };
      }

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

      const updatedCreatorModules = {
        ...creatorModules,
        ...(hasSocials && isCreator ? { universal_links: true } : {}),
      };

      const businessData: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
        name: name.trim(),
        username: username.trim() || generateSlug(name),
        slug: slug.trim() || generateSlug(name),
        profileType: isCreator ? 'creator' : 'vendor',
        storeType: isCreator ? 'creator' : 'vendor',
        type: isCreator ? 'digital_creator' : vendorType,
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
        modules: finalModules,
        enabledSections: starterEnabledSections,
        creatorModulesConfig,
        moduleStates: creatorModulesConfig,
        primaryDestination: isCreator
          ? (updatedCreatorModules.work_portfolio || updatedCreatorModules.portfolio
              ? 'portfolio'
              : updatedCreatorModules.universal_links
              ? 'biolink'
              : updatedCreatorModules.digital_products
              ? 'store'
              : updatedCreatorModules.booking_appointments
              ? 'consultations'
              : updatedCreatorModules.events_tickets
              ? 'events'
              : updatedCreatorModules.custom_quotes
              ? 'quotes'
              : updatedCreatorModules.reviews
              ? 'reviews'
              : updatedCreatorModules.affiliate_products
              ? 'recommendations'
              : 'biolink')
          : undefined,
        status: 'active',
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

      const activePreset = getMarketPresetById(selectedMarketPreset);
      const activeIntent = getPendingIntent() || initialIntent;
      const baseWithPreset = activePreset
        ? {
            ...businessData,
            type: activePreset.businessType,
            primaryDestination: activePreset.primaryDestination,
            modules: { ...finalModules, ...activePreset.modules, analytics: true },
            enabledSections: { ...starterEnabledSections, ...activePreset.enabledSections },
            address: businessData.address || activePreset.sampleAddress,
            locationUrl: businessData.locationUrl || activePreset.sampleMapLink,
            creatorModulesConfig: creatorModulesConfig
              ? Object.fromEntries(
                  Object.entries(creatorModulesConfig).map(([k, v]: [string, any]) => [
                    k,
                    v?.enabled ? { ...v, published: true } : v,
                  ])
                )
              : undefined,
            moduleStates: creatorModulesConfig
              ? Object.fromEntries(
                  Object.entries(creatorModulesConfig).map(([k, v]: [string, any]) => [
                    k,
                    v?.enabled ? { ...v, published: true } : v,
                  ])
                )
              : undefined,
          }
        : businessData;

      const finalPayload = activeIntent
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

      // If user added Instagram, Website, YouTube, Twitter or WhatsApp, create initial Bio Links
      if (hasSocials) {
        try {
          if (cleanWhatsApp) {
            await createBioLink(newBiz.id, {
              businessId: newBiz.id,
              type: 'whatsapp',
              title: 'Chat on WhatsApp',
              url: `https://wa.me/${cleanWhatsApp.replace(/[^0-9]/g, '')}`,
              enabled: true,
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
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  3-Path Quick Start
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 font-heading">
                  Pick your starter setup
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
                  We pre-enable only the 4–5 essentials you need right now. You can add or switch tools anytime under + Enable More Tools.
                </p>
              </div>

              {/* 3 Starter Path Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch w-full pt-2">
                {/* PATH 1: CREATOR / COACH */}
                <div
                  onClick={() => handleSelectStarterPath('creator_coach', false)}
                  className={`p-5 sm:p-6 rounded-3xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between h-full relative bg-white group ${
                    starterPath === 'creator_coach'
                      ? 'border-indigo-600 ring-4 ring-indigo-500/15 shadow-lg'
                      : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
                  }`}
                >
                  {starterPath === 'creator_coach' && (
                    <div className="absolute top-4 right-4 z-20 w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="inline-flex items-center text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                        4 Starter Tools
                      </span>
                      <h2 className="text-xl font-black text-slate-900 font-heading tracking-tight mt-2">
                        Creator / Coach
                      </h2>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        For educators, influencers, fitness &amp; life coaches selling digital guides and sharing picks.
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                      {[
                        'Bio Links Hub (@username)',
                        'Digital Products & PDFs',
                        'Affiliate Picks & Gear',
                        'Customer & Client Reviews',
                      ].map((feat) => (
                        <div key={feat} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-5 mt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectStarterPath('creator_coach', true);
                      }}
                      className="w-full min-h-[44px] py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Start Creator / Coach</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* PATH 2: SHOP / BRAND */}
                <div
                  onClick={() => handleSelectStarterPath('shop_brand', false)}
                  className={`p-5 sm:p-6 rounded-3xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between h-full relative bg-white group ${
                    starterPath === 'shop_brand'
                      ? 'border-emerald-600 ring-4 ring-emerald-500/15 shadow-lg'
                      : 'border-slate-200 hover:border-emerald-300 hover:shadow-md'
                  }`}
                >
                  {starterPath === 'shop_brand' && (
                    <div className="absolute top-4 right-4 z-20 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="inline-flex items-center text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                        4 Starter Tools
                      </span>
                      <h2 className="text-xl font-black text-slate-900 font-heading tracking-tight mt-2">
                        Shop / Brand
                      </h2>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        For boutiques, stores, cafes, salons &amp; local businesses taking WhatsApp or UPI orders.
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                      {[
                        'Seasonal Collections & Catalog',
                        'Offers & Gift Passes',
                        'VIP Leads Club',
                        'Customer Star Reviews',
                      ].map((feat) => (
                        <div key={feat} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-5 mt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectStarterPath('shop_brand', true);
                      }}
                      className="w-full min-h-[44px] py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Start Shop / Brand</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* PATH 3: FREELANCER / PERSONAL PRO */}
                <div
                  onClick={() => handleSelectStarterPath('freelancer_pro', false)}
                  className={`p-5 sm:p-6 rounded-3xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between h-full relative bg-white group ${
                    starterPath === 'freelancer_pro'
                      ? 'border-sky-600 ring-4 ring-sky-500/15 shadow-lg'
                      : 'border-slate-200 hover:border-sky-300 hover:shadow-md'
                  }`}
                >
                  {starterPath === 'freelancer_pro' && (
                    <div className="absolute top-4 right-4 z-20 w-7 h-7 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-md">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="inline-flex items-center text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                        5 Starter Tools
                      </span>
                      <h2 className="text-xl font-black text-slate-900 font-heading tracking-tight mt-2">
                        Freelancer / Personal Pro
                      </h2>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        For designers, developers, photographers &amp; consultants winning clients fast.
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                      {[
                        'Bio Links & Contact Card',
                        'Work Portfolio Showcase',
                        'Digital Rate Card',
                        '1:1 Bookings & Slots',
                        'Custom Enquiry Form',
                      ].map((feat) => (
                        <div key={feat} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-5 mt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectStarterPath('freelancer_pro', true);
                      }}
                      className="w-full min-h-[44px] py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm bg-sky-600 hover:bg-sky-700 text-white shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Start Freelancer Pro</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 1-Click Role-Tailored Market Starter Presets */}
              <div className="pt-8 mt-4 border-t border-slate-200/80 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                      <Sparkles className="w-3.5 h-3.5 text-[#14532D]" />
                      1-Click Market Starter Templates
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading mt-0.5">
                      Launch ready-made pages with sample content
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Pre-configures existing modules, sample cards, forms, and QR passes for your exact category.
                    </p>
                  </div>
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
                        Tailored for {currentVerticalMeta.label}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading mt-1">
                      Relevant Modules &amp; Launch
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      We’ve activated only the modules built for your vertical. Unrelated features are automatically disabled.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {/* STARTER MODULES (4-5 focused tools) + EXPANDABLE MORE TOOLS */}
                    {(() => {
                      const starterKeys = relevantModuleKeys.filter((k) =>
                        SHOP_STARTER_MODULE_KEYS.includes(k)
                      );
                      const extraVerticalKeys = relevantModuleKeys.filter(
                        (k) => !SHOP_STARTER_MODULE_KEYS.includes(k)
                      );
                      const extraGrowthKeys = EXTRA_GROWTH_TOOL_DEFS.filter(
                        (g) => g.key !== 'offers'
                      );

                      return (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                              Starter Modules ({starterKeys.filter((k) => vendorModules[k]).length} of {starterKeys.length} Active)
                            </label>
                            <span className="text-[10px] text-slate-400">Tap any card to toggle</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {starterKeys.map((modKey) => {
                              const modDef = MODULE_DEFINITIONS.find((m) => m.key === modKey);
                              const isEnabled = Boolean(vendorModules[modKey]);
                              const IconComp = getModuleIcon(modKey);

                              return (
                                <button
                                  key={modKey}
                                  type="button"
                                  onClick={() => handleVendorModuleToggle(modKey)}
                                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer group ${
                                    isEnabled
                                      ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-500/20 text-emerald-950 shadow-xs'
                                      : 'bg-slate-50/80 border-slate-200 text-slate-500 hover:bg-slate-100'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <div
                                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                                        isEnabled
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-slate-200 text-slate-600 group-hover:bg-slate-300'
                                      }`}
                                    >
                                      <IconComp className="w-4 h-4" />
                                    </div>
                                    <span
                                      className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                                        isEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'
                                      }`}
                                    >
                                      {isEnabled && <Check className="w-3 h-3 stroke-[3]" />}
                                    </span>
                                  </div>
                                  <div>
                                    <h3 className="font-bold text-xs truncate">
                                      {modDef?.label || String(modKey).replace(/_/g, ' ')}
                                    </h3>
                                    <p className="text-[10px] text-slate-500 line-clamp-2 mt-1 leading-tight">
                                      {modDef?.description}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* + Enable More Tools Accordion */}
                          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                            <button
                              type="button"
                              aria-expanded={showMoreTools}
                              onClick={() => setShowMoreTools((prev) => !prev)}
                              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100/80 transition cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                <Plus className="w-4 h-4 text-emerald-600" />
                                <span>+ Enable More Tools ({extraVerticalKeys.length + extraGrowthKeys.length} Optional)</span>
                              </span>
                              {showMoreTools ? (
                                <ChevronUp className="w-4 h-4 text-slate-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-400" />
                              )}
                            </button>

                            {showMoreTools && (
                              <div className="p-4 pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {extraVerticalKeys.map((modKey) => {
                                  const modDef = MODULE_DEFINITIONS.find((m) => m.key === modKey);
                                  const isEnabled = Boolean(vendorModules[modKey]);
                                  const IconComp = getModuleIcon(modKey);

                                  return (
                                    <button
                                      key={modKey}
                                      type="button"
                                      onClick={() => handleVendorModuleToggle(modKey)}
                                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                                        isEnabled
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                      }`}
                                    >
                                      <div className="flex items-start gap-2.5 min-w-0">
                                        <IconComp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold truncate">
                                            {modDef?.label || String(modKey).replace(/_/g, ' ')}
                                          </div>
                                          <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                                            {modDef?.description}
                                          </p>
                                        </div>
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

                                {extraGrowthKeys.map((tool) => {
                                  const isEnabled = Boolean(growthAddons[tool.key]);
                                  return (
                                    <button
                                      key={String(tool.key)}
                                      type="button"
                                      onClick={() => handleGrowthAddonToggle(String(tool.key))}
                                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                                        isEnabled
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <div className="text-xs font-bold truncate">{tool.title}</div>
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
                const CREATOR_STARTER_DEFS: {
                  key: keyof BusinessModuleConfig;
                  title: string;
                  subLabel: string;
                  description: string;
                  iconBg: string;
                  subColor: string;
                  icon: React.ReactNode;
                }[] = [
                  {
                    key: 'work_portfolio',
                    title: 'Portfolio Website',
                    subLabel: `/portfolio/${slug || 'username'}`,
                    description: 'Showcase case studies, project galleries, skills, client testimonials, and services.',
                    iconBg: 'bg-indigo-100 text-indigo-700',
                    subColor: 'text-indigo-700',
                    icon: <Briefcase className="w-5 h-5" />,
                  },
                  {
                    key: 'universal_links',
                    title: 'Universal Bio Link',
                    subLabel: `/@${slug || 'username'}`,
                    description: 'All your social channels, resources, communities, and links in one link-in-bio hub.',
                    iconBg: 'bg-purple-100 text-purple-700',
                    subColor: 'text-purple-700',
                    icon: <LinkIcon className="w-5 h-5" />,
                  },
                  {
                    key: 'digital_products',
                    title: 'Digital Products',
                    subLabel: 'PDFs & Files',
                    description: 'Sell downloadable templates, design kits, codes, e-books, and guides.',
                    iconBg: 'bg-teal-100 text-teal-700',
                    subColor: 'text-teal-700',
                    icon: <ShoppingBag className="w-5 h-5" />,
                  },
                  {
                    key: 'booking_appointments',
                    title: '1:1 Consultations',
                    subLabel: `/consult/${slug || 'username'}`,
                    description: 'Offer 1-on-1 mentorship, strategy audits, and consultation appointments.',
                    iconBg: 'bg-blue-100 text-blue-700',
                    subColor: 'text-blue-700',
                    icon: <CalendarCheck className="w-5 h-5" />,
                  },
                  {
                    key: 'events_tickets',
                    title: 'Events & Workshops',
                    subLabel: `/events/${slug || 'username'}`,
                    description: 'Sell tickets for live masterclasses, webinars, cohorts, and meetups.',
                    iconBg: 'bg-rose-100 text-rose-700',
                    subColor: 'text-rose-700',
                    icon: <Ticket className="w-5 h-5" />,
                  },
                  {
                    key: 'custom_quotes',
                    title: 'Custom Project Quotes',
                    subLabel: `/quote/${slug || 'username'}`,
                    description: 'Receive client project briefs, send custom estimates, and accept proposals.',
                    iconBg: 'bg-amber-100 text-amber-800',
                    subColor: 'text-amber-700',
                    icon: <FileText className="w-5 h-5" />,
                  },
                  {
                    key: 'reviews',
                    title: 'Client Reviews & Ratings',
                    subLabel: `/reviews/${slug || 'username'}`,
                    description: 'Collect and display verified client feedback, star ratings, and social proof.',
                    iconBg: 'bg-amber-100 text-amber-700',
                    subColor: 'text-amber-700',
                    icon: <Star className="w-5 h-5 fill-amber-500 text-amber-500" />,
                  },
                  {
                    key: 'affiliate_products',
                    title: 'Affiliate & Recommendations',
                    subLabel: `/recommendations/${slug || 'username'}`,
                    description: 'Curate recommended gear, books, tools, discounts, and monetized affiliate links.',
                    iconBg: 'bg-teal-100 text-teal-700',
                    subColor: 'text-teal-700',
                    icon: <Tag className="w-5 h-5" />,
                  },
                ];

                const starterOrder: (keyof BusinessModuleConfig)[] =
                  starterPath === 'freelancer_pro'
                    ? ['work_portfolio', 'booking_appointments', 'custom_quotes', 'universal_links', 'reviews']
                    : ['universal_links', 'digital_products', 'booking_appointments', 'events_tickets', 'reviews'];

                const starterCards = starterOrder
                  .map((k) => CREATOR_STARTER_DEFS.find((d) => d.key === k))
                  .filter(Boolean) as typeof CREATOR_STARTER_DEFS;
                const extraCreatorCards = CREATOR_STARTER_DEFS.filter(
                  (d) => !starterOrder.includes(d.key)
                );

                const isCardActive = (key: keyof BusinessModuleConfig) =>
                  key === 'work_portfolio'
                    ? Boolean(creatorModules.work_portfolio || creatorModules.portfolio)
                    : Boolean(creatorModules[key]);

                const starterActiveCount = starterCards.filter((d) => isCardActive(d.key)).length;
                const extraCreatorActiveCount = extraCreatorCards.filter((d) => isCardActive(d.key)).length;
                const extraGrowthActiveCount = EXTRA_GROWTH_TOOL_DEFS.filter((t) => Boolean(growthAddons[t.key])).length;

                return (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                        {starterPath === 'freelancer_pro'
                          ? 'Your 5 Freelancer Starter Tools'
                          : 'Your 5 Creator Starter Tools'}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Pre-picked for your path so your dashboard stays clutter-free. Toggle anytime.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 border border-indigo-200 text-indigo-700">
                        {starterActiveCount + extraCreatorActiveCount + extraGrowthActiveCount} Active
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAllCreatorModules}
                        className="px-2.5 py-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        onClick={handleSelectAllCreatorModules}
                        className="px-2.5 py-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition cursor-pointer"
                      >
                        Select All
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {starterCards.map((mod) => {
                      const active = isCardActive(mod.key);
                      return (
                        <div
                          key={String(mod.key)}
                          onClick={() => handleCreatorModuleToggle(mod.key)}
                          className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                            active
                              ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${mod.iconBg}`}>
                                {mod.icon}
                              </div>
                              <div>
                                <h3 className="font-bold text-sm text-slate-900">{mod.title}</h3>
                                <span className={`text-[10px] font-bold uppercase ${mod.subColor}`}>
                                  {mod.subLabel}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                                active ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'
                              }`}
                            >
                              {active && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-3">{mod.description}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* + Enable More Tools Accordion (Remaining Creator Modules + QR Growth & Loyalty) */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={showMoreTools}
                      onClick={() => setShowMoreTools((prev) => !prev)}
                      className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100/80 transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="w-4 h-4 text-indigo-600" />
                        <span>
                          + Enable More Tools ({extraCreatorCards.length + EXTRA_GROWTH_TOOL_DEFS.length} Optional Tools)
                        </span>
                      </span>
                      {showMoreTools ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    {showMoreTools && (
                      <div className="p-4 pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {extraCreatorCards.map((mod) => {
                          const active = isCardActive(mod.key);
                          return (
                            <button
                              key={String(mod.key)}
                              type="button"
                              onClick={() => handleCreatorModuleToggle(mod.key)}
                              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                                active
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{mod.title}</div>
                                <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                                  {mod.description}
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

                        {EXTRA_GROWTH_TOOL_DEFS.map((tool) => {
                          const isEnabled = Boolean(growthAddons[tool.key]);
                          return (
                            <button
                              key={String(tool.key)}
                              type="button"
                              onClick={() => handleGrowthAddonToggle(String(tool.key))}
                              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                                isEnabled
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{tool.title}</div>
                                <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                                  {tool.description}
                                </p>
                              </div>
                              <span
                                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                  isEnabled ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'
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
