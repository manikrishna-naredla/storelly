import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  MessageCircle,
  Loader2,
  X,
  LogOut,
  ChevronDown,
  ChevronUp,
  Sliders,
} from 'lucide-react';
import {
  BusinessProfile,
  BusinessType,
  BusinessModuleConfig,
  ProfileType,
  EnabledSectionsConfig,
} from '../../types';
import {
  generateSlug,
  checkSlugAvailability,
  createCategory,
  createBioLink,
} from '../../services/firebaseService';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import {
  buildStrictSingleIntentConfig,
  captureIntentFromUrl,
  clearPendingIntent,
  clearPendingVertical,
  getIntentMetadata,
  getPendingIntent,
  getPendingVertical,
  normalizeIntent,
  persistPendingIntent,
  persistPendingVertical,
} from '../../utils/intentRouting';
import {
  MarketPresetId,
  consumePendingMarketPreset,
  getMarketPresetById,
  seedMarketPresetContent,
} from '../../utils/marketPresets';
import {
  PAGE_MODULE_CARDS,
  PAGE_MODULE_FILTER_TABS,
  PageModuleCardItem,
  PageModuleCartoonVisual,
  PageModuleCategoryFilter,
  PageModuleSubOption,
  PageModuleSubOptionModal,
} from '../common/PageTypeCartoonCards';

interface OnboardingWizardProps {
  onComplete: (business: BusinessProfile) => void;
  onCancel?: () => void;
  createBusinessFn: (
    data: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<BusinessProfile>;
  currentUserEmail?: string;
  currentUserName?: string;
  onSignOut?: () => void;
  isAdditionalPage?: boolean;
  existingSlugs?: string[];
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  onComplete,
  onCancel,
  createBusinessFn,
  currentUserEmail,
  onSignOut,
  isAdditionalPage = false,
  existingSlugs = [],
}) => {
  const initialIntent = isAdditionalPage
    ? null
    : getPendingIntent() || captureIntentFromUrl(false);
  const initialVertical = isAdditionalPage ? null : getPendingVertical();
  const initialIntentMeta = initialIntent ? getIntentMetadata(initialIntent) : null;

  // Strict Intent-First primary module selection (exactly ONE primary intent active)
  const [selectedIntent, setSelectedIntent] = useState<string>(
    () => initialIntentMeta?.intent || 'storefront'
  );
  const [selectedMarketPreset, setSelectedMarketPreset] = useState<MarketPresetId | null>(
    () => initialIntentMeta?.marketPresetId || null
  );
  const [selectedProfileType, setSelectedProfileType] = useState<ProfileType>(
    () => initialIntentMeta?.profileType || 'vendor'
  );
  const [vendorType, setVendorType] = useState<BusinessType>(
    () => initialVertical || initialIntentMeta?.defaultBusinessType || 'retail'
  );

  // Skip Step 0 whenever user already clicked a role/module card on the landing page
  const [step, setStep] = useState<number>(() =>
    initialIntentMeta && !isAdditionalPage ? 1 : 0
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step0CategoryFilter, setStep0CategoryFilter] =
    useState<PageModuleCategoryFilter>('all');
  const [subOptionModalCard, setSubOptionModalCard] =
    useState<PageModuleCardItem | null>(null);
  const [failedCartoonCards, setFailedCartoonCards] = useState<Record<string, boolean>>({});
  const [showOptionalDetails, setShowOptionalDetails] = useState<boolean>(false);

  // Core 2-field creation state (honoring claimed slug only on first-time signup)
  const [claimedSlug] = useState<string>(() => {
    if (isAdditionalPage) return '';
    try {
      const raw = sessionStorage.getItem('pagebee_claimed_slug') || '';
      return raw ? generateSlug(raw) : '';
    } catch {
      return '';
    }
  });
  const [name, setName] = useState('');
  const [slug, setSlug] = useState(() => claimedSlug);
  const [slugCheckStatus, setSlugCheckStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'taken';
    message?: string;
  }>({ state: 'idle' });

  // Optional collapsed fields (never required to launch)
  const [tagline, setTagline] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [logo, setLogo] = useState('');

  // Auto-slug generator
  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === generateSlug(name)) {
      setSlug(generateSlug(val));
    }
  };

  const handleSelectSingleIntent = (
    rawIntent: string,
    advanceStep = true,
    explicitVertical?: BusinessType
  ) => {
    const strict = buildStrictSingleIntentConfig(rawIntent, explicitVertical);
    setSelectedIntent(strict.intentId);
    setSelectedMarketPreset(strict.meta.marketPresetId || null);
    setSelectedProfileType(strict.profileType);
    setVendorType(explicitVertical || strict.businessType);
    setError(null);
    persistPendingIntent(strict.intentId);
    persistPendingVertical(explicitVertical || null);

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
    setError(null);
    persistPendingIntent(strict.intentId);
    persistPendingVertical(preset.businessType);

    if (!tagline.trim()) {
      setTagline(preset.sampleTagline);
    }

    if (advanceStep) {
      setStep(1);
    }
  };

  // Auto-apply preset selected from landing page & consume claimed slug (skip on "+ Create New Page")
  React.useEffect(() => {
    if (claimedSlug) {
      try {
        sessionStorage.removeItem('pagebee_claimed_slug');
      } catch {
        // Ignore storage issues
      }
    }
    if (isAdditionalPage) {
      consumePendingMarketPreset();
      clearPendingVertical();
      return;
    }
    const pendingPreset = consumePendingMarketPreset();
    clearPendingVertical();
    if (pendingPreset) {
      handleSelectMarketPreset(pendingPreset, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced live top-level slug availability verification
  React.useEffect(() => {
    const clean = generateSlug((slug || '').replace(/^@+/, ''));
    if (!clean) {
      setSlugCheckStatus({ state: 'idle' });
      return;
    }

    const ownedMatch = existingSlugs.some(
      (s) => String(s || '').trim().toLowerCase() === clean
    );
    if (ownedMatch) {
      setSlugCheckStatus({
        state: 'taken',
        message: `You already have a page at "pagebee.in/${clean}". Pick a unique slug.`,
      });
      return;
    }

    let cancelled = false;
    setSlugCheckStatus({ state: 'checking', message: `Checking pagebee.in/${clean}...` });
    const timer = window.setTimeout(async () => {
      try {
        const res = await checkSlugAvailability(clean);
        if (cancelled) return;
        if (res.available) {
          setSlugCheckStatus({
            state: 'available',
            message: `Available: pagebee.in/${res.normalizedSlug}`,
          });
        } else {
          setSlugCheckStatus({
            state: 'taken',
            message: res.reason || `pagebee.in/${clean} is already taken.`,
          });
        }
      } catch {
        if (!cancelled) setSlugCheckStatus({ state: 'idle' });
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slug, existingSlugs]);

  const activeIntentMeta = getIntentMetadata(selectedIntent) || getIntentMetadata('storefront')!;
  const selectedSubOption: PageModuleSubOption | undefined = PAGE_MODULE_CARDS.flatMap(
    (card) => card.subOptions || []
  ).find(
    (opt) =>
      opt.intent === selectedIntent &&
      (!opt.verticalType || opt.verticalType === vendorType) &&
      (!opt.marketPresetId || opt.marketPresetId === selectedMarketPreset)
  );
  const selectedModuleCard: PageModuleCardItem | undefined =
    PAGE_MODULE_CARDS.find((card) =>
      selectedMarketPreset
        ? card.marketPresetId === selectedMarketPreset
        : card.intent === selectedIntent &&
          Boolean(card.verticalType) &&
          card.verticalType === vendorType
    ) ||
    PAGE_MODULE_CARDS.find((card) =>
      card.subOptions?.some(
        (opt) =>
          opt.intent === selectedIntent &&
          (!opt.verticalType || opt.verticalType === vendorType)
      )
    ) ||
    PAGE_MODULE_CARDS.find(
      (card) => card.intent === selectedIntent && (!card.verticalType || card.verticalType === vendorType)
    ) ||
    PAGE_MODULE_CARDS.find((card) => card.intent === selectedIntent);

  const handleFinalSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!name.trim()) {
      setError('Please enter a page title');
      return;
    }
    const cleanSlugCandidate = generateSlug((slug || name).replace(/^@+/, ''));
    if (!cleanSlugCandidate) {
      setError('Please enter a valid custom URL slug');
      return;
    }
    if (slugCheckStatus.state === 'taken') {
      setError(slugCheckStatus.message || 'Please choose an available custom URL slug');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const cleanWhatsApp = whatsapp.trim();
      const strictBase = buildStrictSingleIntentConfig(
        selectedIntent || (selectedProfileType === 'creator' ? 'bio' : 'storefront'),
        vendorType
      );
      const isCreator = strictBase.profileType === 'creator';

      const finalModules: BusinessModuleConfig = {
        ...strictBase.modules,
        analytics: true,
      };

      const activeEnabledModules = Array.from(new Set<string>(strictBase.enabledModules));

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

      const socialLinksDict: Record<string, string> = {
        ...(cleanWhatsApp ? { whatsapp: cleanWhatsApp } : {}),
      };

      const resolvedPageType =
        selectedMarketPreset ||
        strictBase.specializedTemplate ||
        normalizeIntent(selectedIntent) ||
        (isCreator ? 'bio' : 'storefront');

      const finalSlug = cleanSlugCandidate;

      const resolvedPublicPageConfig = {
        mode:
          strictBase.intentId === 'bio' && activeEnabledModules.length === 1
            ? ('bio_selected' as const)
            : ('single_module' as const),
        selectedSingleModule: strictBase.intentId,
        bioModules: [] as string[],
        updatedAt: now,
      };

      const businessData: Omit<BusinessProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
        name: name.trim(),
        username: finalSlug,
        slug: finalSlug,
        pageType: resolvedPageType,
        profileType: isCreator ? 'creator' : 'vendor',
        storeType: isCreator ? 'creator' : 'vendor',
        type: isCreator ? strictBase.businessType : vendorType,
        category: isCreator ? 'creator' : vendorType,
        tagline: tagline.trim() || (isCreator ? activeIntentMeta.label : ''),
        description: '',
        bio: isCreator ? tagline.trim() : undefined,
        logo: logo.trim() || '',
        profileImage: isCreator ? logo.trim() || '' : undefined,
        banner: '',
        coverImage: '',
        phone: cleanWhatsApp,
        whatsapp: cleanWhatsApp,
        email: currentUserEmail || '',
        address: '',
        city: '',
        currency: 'INR',
        currencySymbol: '₹',
        deliveryAvailable: isCreator
          ? false
          : Boolean(finalModules.table_delivery || finalModules.cart_ordering),
        enabledModules: activeEnabledModules,
        modules: finalModules,
        enabledSections: starterEnabledSections,
        creatorModulesConfig,
        moduleStates: creatorModulesConfig,
        publicPageConfig: resolvedPublicPageConfig,
        primaryDestination: strictBase.primaryDestination,
        specializedTemplate: strictBase.specializedTemplate,
        status: 'active',
        publicProfileStatus: 'published',
        isPublished: true,
        storefrontActive: true,
        socials: {},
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

      const activePreset = getMarketPresetById(
        selectedMarketPreset || strictBase.meta.marketPresetId
      );
      const baseWithPreset = activePreset
        ? {
            ...businessData,
            pageType: activePreset.specializedTemplate || activePreset.id,
            type: activePreset.businessType,
            primaryDestination: activePreset.primaryDestination,
            specializedTemplate: activePreset.specializedTemplate,
            enabledModules: [normalizeIntent(activePreset.specializedTemplate) || selectedIntent],
            modules: { ...activePreset.modules, analytics: true },
            enabledSections: { ...activePreset.enabledSections },
            publicPageConfig: {
              mode: 'single_module' as const,
              selectedSingleModule:
                normalizeIntent(activePreset.specializedTemplate) || selectedIntent,
              bioModules: [],
              updatedAt: now,
            },
            address: businessData.address || '',
            locationUrl: businessData.locationUrl || '',
          }
        : businessData;

      const finalPayload = baseWithPreset;

      clearPendingIntent();
      clearPendingVertical();
      const newBiz = await createBusinessFn(finalPayload);

      if (activePreset) {
        await seedMarketPresetContent(newBiz, activePreset.id);
      }

      const hasStoreCatalogModule = Boolean(
        finalModules.products ||
          finalModules.menu ||
          finalModules.services ||
          finalModules.rooms ||
          finalModules.vehicles
      );

      // Seed one default category cleanly for Storefront vendors
      if (!isCreator && hasStoreCatalogModule) {
        try {
          const defaultCatName =
            vendorType === 'hotel'
              ? 'Deluxe Rooms'
              : vendorType === 'rental'
              ? 'Vehicles'
              : vendorType === 'grocery'
              ? 'Daily Essentials'
              : vendorType === 'bakery'
              ? 'Fresh Food & Sweets'
              : vendorType === 'electronics'
              ? 'Mobiles & Gadgets'
              : 'Featured';
          await createCategory(newBiz.id, {
            name: defaultCatName,
            slug: generateSlug(defaultCatName) || 'featured',
            sortOrder: 0,
            isActive: true,
          });
        } catch (catErr) {
          console.warn('Initial category creation non-blocking notice:', catErr);
        }
      }

      // Seed WhatsApp link only if user entered a WhatsApp number and Bio Links is enabled
      if (cleanWhatsApp && finalModules.universal_links) {
        try {
          await createBioLink(newBiz.id, {
            businessId: newBiz.id,
            type: 'whatsapp',
            title: 'Chat on WhatsApp',
            url: `https://wa.me/${cleanWhatsApp.replace(/[^0-9]/g, '')}`,
            enabled: true,
            order: 0,
            clicks: 0,
          });
        } catch (linkErr) {
          console.warn('Initial bio link creation notice:', linkErr);
        }
      }

      onComplete(newBiz);
    } catch (err: any) {
      console.error('Failed to create page:', err);
      setError(err?.message || 'Could not create your page. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayModuleLabel =
    selectedSubOption?.label || selectedModuleCard?.title || activeIntentMeta.label;
  const displayModuleDescription =
    selectedSubOption?.description ||
    selectedModuleCard?.subtitle ||
    activeIntentMeta.description;

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#0F172A] flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Clean SaaS Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#DCE8DF] px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-black text-lg tracking-tight text-[#0F172A] font-heading">
            PageBee<span className="text-[#14532D]">.in</span>
          </span>
          <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#14532D] text-[11px] font-bold border border-[#BBF7D0]">
            {step === 0 ? 'Choose Page Type' : displayModuleLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(0);
              }}
              className="text-xs font-bold text-[#14532D] hover:bg-[#F0FDF4] px-3 py-1.5 rounded-xl border border-[#DCE8DF] transition flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Modules</span>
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

      {/* Main Content Container */}
      <main
        className={`flex-1 flex flex-col justify-start mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-10 ${
          step === 0 ? 'max-w-6xl' : 'max-w-2xl'
        }`}
      >
        {error && (
          <div className="mb-5 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-500 hover:text-rose-800 text-xs font-bold px-2 py-1 rounded-lg hover:bg-rose-100 transition cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {/* STEP 0: 18 2D CARTOON ILLUSTRATED ROLE & MODULE CARDS */}
        {step === 0 && (
          <div className="bg-white rounded-3xl shadow-sm border border-[#DCE8DF] p-5 sm:p-8 space-y-6 animate-in fade-in duration-200">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                One Link · Every Role &amp; Business Type
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading text-balance">
                {isAdditionalPage ? 'Create a New Independent Page' : 'Pick the Page You Want to Create'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                {isAdditionalPage
                  ? 'Every new page gets its own standalone top-level link (pagebee.in/your-slug) and dedicated editor.'
                  : 'Click any role or module below to name your link and open that exact editor right away.'}
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {PAGE_MODULE_FILTER_TABS.map((tab) => {
                const activeFilter = step0CategoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStep0CategoryFilter(tab.id)}
                    className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                      activeFilter
                        ? 'bg-[#14532D] text-white border-[#14532D] shadow-sm'
                        : 'bg-[#F6FAF7] text-[#14532D] border-[#DCE8DF] hover:border-[#14532D]/50 hover:bg-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 18 2D Cartoon Scene Cards with Pastel Backgrounds */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch w-full pt-1">
              {PAGE_MODULE_CARDS.filter(
                (card) => step0CategoryFilter === 'all' || card.category === step0CategoryFilter
              ).map((card: PageModuleCardItem) => {
                const isActive = card.marketPresetId
                  ? selectedMarketPreset === card.marketPresetId
                  : selectedIntent === card.intent && !selectedMarketPreset;

                const handleCardSelect = () => {
                  if (card.subOptions && card.subOptions.length > 0) {
                    setSubOptionModalCard(card);
                    return;
                  }
                  try {
                    sessionStorage.setItem('pagebee_selected_intent_slug', card.slug);
                  } catch {
                    // Ignore storage issues
                  }
                  if (card.marketPresetId) {
                    handleSelectMarketPreset(card.marketPresetId, true);
                  } else {
                    handleSelectSingleIntent(card.intent, true, card.verticalType);
                  }
                };

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={handleCardSelect}
                    aria-label={`Create ${card.title} page`}
                    className={`group h-full text-left bg-white rounded-2xl border p-4 flex flex-col justify-between transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 cursor-pointer ${
                      isActive
                        ? 'border-[#14532D] ring-2 ring-[#14532D]/20 shadow-md'
                        : 'border-[#DCE8DF] hover:border-[#14532D]/55 hover:shadow-md shadow-xs'
                    }`}
                  >
                    <div>
                      <div
                        className="relative w-full aspect-[7/8] rounded-xl border flex items-center justify-center mb-3.5 overflow-hidden"
                        style={{
                          backgroundColor: card.pastelBg,
                          borderColor: card.pastelBorder,
                        }}
                      >
                        <PageModuleCartoonVisual
                          card={card}
                          imgFailed={Boolean(failedCartoonCards[card.id])}
                          onImageError={() =>
                            setFailedCartoonCards((prev) =>
                              prev[card.id] ? prev : { ...prev, [card.id]: true }
                            )
                          }
                        />
                        {isActive && (
                          <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#14532D] text-white flex items-center justify-center shadow-sm">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      <h2 className="text-base font-extrabold text-[#0F172A] font-heading tracking-[-0.02em] leading-snug">
                        {card.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {card.subtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-[#E2ECE5]/80 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#F6FAF7] group-hover:bg-[#14532D] border border-[#DCE8DF] group-hover:border-[#14532D] text-[#14532D] group-hover:text-white font-mono text-[11px] font-bold transition-colors truncate">
                        {card.previewPath}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#14532D] shrink-0 group-hover:translate-x-0.5 transition-transform">
                        <span>Select</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 1: CLEAN 1-STEP, 2-FIELD MODULE CREATION SCREEN (NO 17-VERTICAL PICKER) */}
        {step >= 1 && (
          <form
            onSubmit={handleFinalSubmit}
            className="bg-white rounded-3xl shadow-sm border border-[#DCE8DF] p-5 sm:p-8 space-y-6 animate-in fade-in duration-200"
          >
            {/* Selected Module Preview Header */}
            <div
              className="p-4 rounded-2xl border flex items-center gap-4"
              style={{
                backgroundColor: selectedModuleCard?.pastelBg || '#F0FDF4',
                borderColor: selectedModuleCard?.pastelBorder || '#BBF7D0',
              }}
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-black/5 overflow-hidden shrink-0 flex items-center justify-center">
                {selectedModuleCard ? (
                  <PageModuleCartoonVisual
                    card={selectedModuleCard}
                    imgFailed={Boolean(failedCartoonCards[selectedModuleCard.id])}
                    onImageError={() =>
                      setFailedCartoonCards((prev) =>
                        prev[selectedModuleCard.id]
                          ? prev
                          : { ...prev, [selectedModuleCard.id]: true }
                      )
                    }
                  />
                ) : (
                  <Sliders className="w-7 h-7 text-[#14532D]" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#14532D] text-white">
                    {activeIntentMeta.shortTag}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep(0);
                    }}
                    className="text-[11px] font-bold text-[#14532D] hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
                <h1 className="text-lg sm:text-xl font-black text-[#0F172A] font-heading leading-tight truncate">
                  {displayModuleLabel}
                </h1>
                <p className="text-xs text-slate-700 line-clamp-2 leading-snug">
                  {displayModuleDescription}
                </p>
              </div>
            </div>

            {/* Clean 2-Field Form: Page Title + Custom URL Slug */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="onboarding-page-title"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
                >
                  Page Title *
                </label>
                <input
                  id="onboarding-page-title"
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={`e.g. My ${displayModuleLabel}`}
                  autoFocus
                  className="w-full px-4 py-3.5 text-sm font-semibold text-[#0F172A] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:border-[#14532D] focus:outline-hidden transition"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-page-slug"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
                >
                  Custom URL Slug *
                </label>
                <div className="flex items-center text-sm border border-slate-200 rounded-xl bg-[#F6FAF7] overflow-hidden focus-within:ring-2 focus-within:ring-[#14532D] focus-within:border-[#14532D] transition">
                  <span className="pl-4 text-slate-500 font-mono text-xs sm:text-sm select-none shrink-0">
                    pagebee.in/
                  </span>
                  <input
                    id="onboarding-page-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(generateSlug(e.target.value));
                    }}
                    placeholder={selectedModuleCard?.slug || 'your-custom-slug'}
                    className="w-full py-3.5 pr-4 text-xs sm:text-sm bg-transparent focus:outline-hidden font-mono text-[#14532D] font-bold"
                    required
                  />
                </div>
                {slugCheckStatus.state !== 'idle' && (
                  <p
                    className={`mt-1.5 text-[11px] font-semibold ${
                      slugCheckStatus.state === 'available'
                        ? 'text-emerald-700'
                        : slugCheckStatus.state === 'taken'
                        ? 'text-rose-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {slugCheckStatus.message}
                  </p>
                )}
              </div>
            </div>

            {/* Optional Quick Details (Collapsed by default so screen stays strictly focused) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
              <button
                type="button"
                aria-expanded={showOptionalDetails}
                onClick={() => setShowOptionalDetails((prev) => !prev)}
                className="w-full min-h-[42px] px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100/80 transition cursor-pointer"
              >
                <span>Optional: Add WhatsApp number, tagline or logo</span>
                {showOptionalDetails ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {showOptionalDetails && (
                <div className="p-4 pt-3 border-t border-slate-200/80 space-y-4 bg-white">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        WhatsApp Number (Optional)
                      </label>
                      <div className="relative">
                        <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600" />
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(sanitizePhoneNumberInput(e.target.value))}
                          placeholder="e.g. +91 9876543210"
                          className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:outline-hidden font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Short Tagline (Optional)
                      </label>
                      <input
                        type="text"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        placeholder="e.g. Handmade with love"
                        className="w-full px-3 py-2.5 text-xs text-slate-900 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <ImageUploadInput
                    label="Logo / Profile Photo (Optional)"
                    value={logo}
                    onChange={setLogo}
                    aspectRatio="square"
                    suggestedPresetType="logo"
                  />
                </div>
              )}
            </div>

            {/* Direct Launch Footer */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setError(null);
                  setStep(0);
                }}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to All Modules</span>
              </button>

              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !name.trim() ||
                  !slug.trim() ||
                  slugCheckStatus.state === 'taken' ||
                  slugCheckStatus.state === 'checking'
                }
                className="px-7 py-3.5 bg-[#14532D] hover:bg-[#166534] disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating your page...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Create &amp; Open {activeIntentMeta.shortTag} Editor</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </main>

      <PageModuleSubOptionModal
        card={subOptionModalCard}
        onClose={() => setSubOptionModalCard(null)}
        onSelectOption={(opt) => {
          setSubOptionModalCard(null);
          try {
            sessionStorage.setItem('pagebee_selected_intent_slug', opt.slugSuggestion);
          } catch {
            // Ignore storage issues
          }
          if (opt.marketPresetId) {
            handleSelectMarketPreset(opt.marketPresetId, true);
          } else {
            handleSelectSingleIntent(opt.intent, true, opt.verticalType);
          }
        }}
      />
    </div>
  );
};
