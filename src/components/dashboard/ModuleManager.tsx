import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Check,
  ToggleLeft,
  ToggleRight,
  ShieldCheck,
  ShoppingBag,
  CalendarCheck,
  MessageCircle,
  CreditCard,
  Star,
  Tag,
  Loader2,
  UtensilsCrossed,
  BedDouble,
  Car,
  Layers,
  Share2,
  Box,
  Sliders,
  Link as LinkIcon,
  Briefcase,
  Ticket,
  FileText,
  Eye,
  EyeOff,
  Crown,
  Gift,
  Users,
  ClipboardList,
  ListOrdered,
  ArrowRight,
  LayoutGrid,
  GripVertical,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Film,
  CheckCircle2,
  Search,
  X,
  Plus,
  ChevronDown,
  Award,
  QrCode,
  CalendarCheck as CalendarIcon,
} from "lucide-react";
import { BusinessProfile, BusinessModules, EnabledSectionsConfig, UnifiedSectionKey } from "../../types";
import { updateBusinessProfile } from "../../services/firebaseService";
import { ConfirmActionModal } from "../common/ConfirmActionModal";
import { isCreatorProfile } from "../../utils/profileHelper";
import { getRelevantModulesForVertical } from "../../services/businessConfig";
import {
  EnabledSectionKey,
  SECTION_VISIBILITY_OPTIONS,
  ALL_SECTIONS_ENABLED,
  resolveEnabledSections,
  DEFAULT_SECTION_ORDER,
  UNIFIED_SECTION_DEFINITIONS,
  resolveSectionOrder,
  detectSingleFocusModule,
} from "../../utils/sectionVisibility";
import {
  ADD_MORE_TOOLS_IDS,
  getIntentMetadata,
  resolveEnabledModuleIds,
  toggleWorkspaceTool,
} from "../../utils/intentRouting";

interface ModuleManagerProps {
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onNavigateTab?: (tab: any) => void;
}

interface ModuleDefinition {
  key: keyof BusinessModules;
  title: string;
  description: string;
  category: "Catalog" | "Ordering" | "Bookings" | "Marketing";
  icon: React.ReactNode;
}

const COMMERCE_MODULE_DEFINITIONS: ModuleDefinition[] = [
  {
    key: "products",
    title: "Physical Products Catalog",
    description:
      "Sell retail goods, groceries, electronics, apparel with variants, SKUs and inventory tracking.",
    category: "Catalog",
    icon: <ShoppingBag className="w-4 h-4 text-emerald-600" />,
  },
  {
    key: "menu",
    title: "Restaurant & Food Menu",
    description:
      "Digital food menu with veg/non-veg tags, spice levels, preparation times & custom toppings.",
    category: "Catalog",
    icon: <UtensilsCrossed className="w-4 h-4 text-amber-600" />,
  },
  {
    key: "services",
    title: "Services & Rates",
    description:
      "Display salon, spa, freelance, medical, and repair services with duration and transparent pricing.",
    category: "Catalog",
    icon: <Sparkles className="w-4 h-4 text-purple-600" />,
  },
  {
    key: "rooms",
    title: "Hotel Rooms & Stays",
    description:
      "Room guest capacities, bed types, amenities checklist & per-night pricing for hotels and homestays.",
    category: "Catalog",
    icon: <BedDouble className="w-4 h-4 text-blue-600" />,
  },
  {
    key: "vehicles",
    title: "Vehicle Fleet & Rentals",
    description:
      "Car and bike model listings, fuel types, transmission, seating capacity & daily rates.",
    category: "Catalog",
    icon: <Car className="w-4 h-4 text-teal-600" />,
  },
  {
    key: "inventory_tracking",
    title: "Inventory & Stock Tracking",
    description:
      "Track real-time stock levels, low-stock warnings, and out-of-stock badges on product items.",
    category: "Catalog",
    icon: <Box className="w-4 h-4 text-indigo-600" />,
  },
  {
    key: "cart_ordering",
    title: "Direct Cart & Checkout",
    description:
      "Allow buyers to add multiple items to cart, choose delivery or pickup, and place orders online.",
    category: "Ordering",
    icon: <ShoppingBag className="w-4 h-4 text-emerald-600" />,
  },
  {
    key: "table_delivery",
    title: "Dine-In / Table QR Ordering",
    description:
      "Let in-house diners scan a table QR code and submit contactless kitchen food orders.",
    category: "Ordering",
    icon: <UtensilsCrossed className="w-4 h-4 text-amber-600" />,
  },
  {
    key: "inquiries",
    title: "Direct WhatsApp Checkout",
    description:
      "One-click ordering button that sends item summary and customer details straight to your WhatsApp.",
    category: "Ordering",
    icon: <MessageCircle className="w-4 h-4 text-emerald-600" />,
  },
  {
    key: "booking_appointments",
    title: "Appointment Booking Engine",
    description:
      "Allow clients to select dates and choose available time slots for service sessions.",
    category: "Bookings",
    icon: <CalendarCheck className="w-4 h-4 text-purple-600" />,
  },
  {
    key: "stay_booking",
    title: "Room Reservation Engine",
    description:
      "Check-in and check-out date picker for homestays, resorts, boutique hotels and villas.",
    category: "Bookings",
    icon: <BedDouble className="w-4 h-4 text-blue-600" />,
  },
  {
    key: "rental_booking",
    title: "Vehicle Rental Booking",
    description:
      "Trip start and end date selector for rental cars, bikes, cameras, and equipment.",
    category: "Bookings",
    icon: <Car className="w-4 h-4 text-teal-600" />,
  },
  {
    key: "reviews",
    title: "Customer Reviews & Ratings",
    description:
      "Allow verified buyers to submit star ratings, reviews, and read vendor replies on your store.",
    category: "Marketing",
    icon: <Star className="w-4 h-4 text-amber-600" />,
  },
  {
    key: "offers",
    title: "Promotions & Discount Coupons",
    description:
      "Display banner promotions, percentage discounts, and coupon code entry during checkout.",
    category: "Marketing",
    icon: <Tag className="w-4 h-4 text-emerald-600" />,
  },
  {
    key: "digital_card",
    title: "Digital Visiting Card & QR",
    description:
      "Generate shareable digital business cards with your contact details, map location, and QR code.",
    category: "Marketing",
    icon: <Share2 className="w-4 h-4 text-indigo-600" />,
  },
];

export const PublicSectionsVisibilityPanel: React.FC<{
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
}> = ({ business, onBusinessUpdated }) => {
  const [sections, setSections] = useState<Required<EnabledSectionsConfig>>(() =>
    resolveEnabledSections(business)
  );
  const [savingSectionKey, setSavingSectionKey] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [sectionToast, setSectionToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSectionToast(msg);
    setTimeout(() => {
      setSectionToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  useEffect(() => {
    setSections(resolveEnabledSections(business));
  }, [business.id, business.enabledSections]);

  const getSectionIcon = (key: EnabledSectionKey) => {
    switch (key) {
      case "showBioLinks":
        return <LinkIcon className="w-4 h-4 text-purple-600" />;
      case "showCatalog":
        return <ShoppingBag className="w-4 h-4 text-emerald-600" />;
      case "showCollections":
        return <LayoutGrid className="w-4 h-4 text-emerald-700" />;
      case "showOffers":
        return <Gift className="w-4 h-4 text-amber-600" />;
      case "showReelFinder":
        return <Film className="w-4 h-4 text-rose-600" />;
      case "showAffiliate":
        return <Tag className="w-4 h-4 text-teal-600" />;
      case "showDigitalProducts":
        return <FileText className="w-4 h-4 text-indigo-600" />;
      case "showPortfolio":
        return <Briefcase className="w-4 h-4 text-blue-600" />;
      case "showConsultations":
        return <CalendarCheck className="w-4 h-4 text-sky-600" />;
      case "showEvents":
        return <Ticket className="w-4 h-4 text-rose-600" />;
      case "showRateCard":
        return <ListOrdered className="w-4 h-4 text-emerald-700" />;
      case "showPasses":
        return <Ticket className="w-4 h-4 text-amber-600" />;
      case "showReviews":
        return <Star className="w-4 h-4 text-amber-500" />;
      case "showVipClub":
        return <Crown className="w-4 h-4 text-amber-600" />;
      default:
        return <Eye className="w-4 h-4 text-emerald-600" />;
    }
  };

  const persistSections = async (
    next: Required<EnabledSectionsConfig>,
    savingId: string,
    toastLabel?: string
  ) => {
    const previous = sections;
    setSectionError(null);
    setSections(next);
    setSavingSectionKey(savingId);

    try {
      await updateBusinessProfile(
        business.id,
        { enabledSections: next },
        business
      );
      onBusinessUpdated({
        ...business,
        enabledSections: next,
      });
      showToast(toastLabel || "Public page section visibility saved.");
    } catch (err: any) {
      console.error("Error updating enabledSections:", err);
      setSectionError(
        err?.message || "Could not save public section visibility. Please try again."
      );
      setSections(previous);
    } finally {
      setSavingSectionKey(null);
    }
  };

  const handleToggleSection = (key: EnabledSectionKey) => {
    const nextVal = !sections[key];
    const opt = SECTION_VISIBILITY_OPTIONS.find((o) => o.key === key);
    const next: Required<EnabledSectionsConfig> = {
      ...sections,
      [key]: nextVal,
    };
    persistSections(
      next,
      key,
      `${opt?.label || "Section"} is now ${nextVal ? "visible" : "hidden"} on your public page.`
    );
  };

  const applyPreset = (
    presetName: string,
    overrides: Partial<Required<EnabledSectionsConfig>>,
    label: string
  ) => {
    const next: Required<EnabledSectionsConfig> = {
      ...ALL_SECTIONS_ENABLED,
      ...overrides,
    };
    persistSections(next, presetName, `Applied "${label}" preset.`);
  };

  const visibleCount = Object.values(sections).filter(Boolean).length;

  return (
    <section className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--r8)] bg-[var(--g100)] border border-[var(--g200)] text-[var(--g700)] text-[11px] font-bold uppercase tracking-wider">
              <Eye className="w-3.5 h-3.5 text-[var(--g600)]" />
              Public Page Sections
            </span>
            <span className="px-2.5 py-0.5 rounded-[var(--r8)] bg-[var(--bg)] border border-[var(--border)] text-[var(--t2)] text-[11px] font-bold tabular-nums">
              {visibleCount} / {SECTION_VISIBILITY_OPTIONS.length} Visible
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black font-heading text-[var(--t1)]">
            Show or Hide Sections on Your Public Page
          </h3>
          <p className="text-xs text-[var(--t2)] max-w-2xl">
            Turn off any section without deleting your items, links, or offers. Only enabled sections render on your live PageBee page.
          </p>
        </div>

        {/* Quick Layout Presets */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            disabled={savingSectionKey !== null}
            onClick={() => applyPreset("preset_all", ALL_SECTIONS_ENABLED, "Show All")}
            className="px-3 py-2 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-[11px] font-bold text-[var(--t1)] transition cursor-pointer disabled:opacity-50"
          >
            Show All
          </button>
          <button
            type="button"
            disabled={savingSectionKey !== null}
            onClick={() =>
              applyPreset(
                "preset_offers_reviews",
                {
                  showBioLinks: false,
                  showCatalog: false,
                  showCollections: false,
                  showOffers: true,
                  showReelFinder: false,
                  showAffiliate: false,
                  showDigitalProducts: false,
                  showPortfolio: false,
                  showConsultations: false,
                  showEvents: false,
                  showRateCard: false,
                  showPasses: true,
                  showReviews: true,
                  showVipClub: true,
                },
                "Offers + Reviews Only"
              )
            }
            className="px-3 py-2 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-[11px] font-bold text-[var(--t1)] transition cursor-pointer disabled:opacity-50"
          >
            Offers + Reviews Only
          </button>
          <button
            type="button"
            disabled={savingSectionKey !== null}
            onClick={() =>
              applyPreset(
                "preset_bio_pdfs",
                {
                  showBioLinks: true,
                  showCatalog: false,
                  showCollections: false,
                  showOffers: false,
                  showReelFinder: false,
                  showAffiliate: true,
                  showDigitalProducts: true,
                  showPortfolio: false,
                  showConsultations: false,
                  showEvents: false,
                  showRateCard: false,
                  showPasses: false,
                  showReviews: true,
                  showVipClub: false,
                },
                "Bio Links + PDFs Only"
              )
            }
            className="px-3 py-2 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-[11px] font-bold text-[var(--t1)] transition cursor-pointer disabled:opacity-50"
          >
            Bio Links + PDFs Only
          </button>
        </div>
      </div>

      {sectionToast && (
        <div className="p-3 rounded-[var(--r12)] bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{sectionToast}</span>
        </div>
      )}

      {sectionError && (
        <div className="p-3 rounded-[var(--r12)] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
          <span>{sectionError}</span>
          <button
            type="button"
            onClick={() => setSectionError(null)}
            className="text-rose-700 font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {SECTION_VISIBILITY_OPTIONS.map((opt) => {
          const isVisible = sections[opt.key];
          const isSaving = savingSectionKey === opt.key;

          return (
            <div
              key={opt.key}
              className={`p-3.5 sm:p-4 rounded-[var(--r12)] border transition-all flex items-center justify-between gap-3 ${
                isVisible
                  ? "bg-[var(--card)] border-[var(--g500)]/40 shadow-[var(--shadow-xs)]"
                  : "bg-[var(--bg)] border-[var(--border)] opacity-75"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[var(--r8)] bg-[var(--g100)] flex items-center justify-center shrink-0 mt-0.5">
                  {getSectionIcon(opt.key)}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs font-bold text-[var(--t1)]">
                      {opt.label}
                    </h4>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[var(--r4)] border ${
                        isVisible
                          ? "bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)]"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      {isVisible ? "Visible" : "Hidden"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--t2)] leading-snug">
                    {opt.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isVisible}
                aria-label={`Toggle ${opt.label}`}
                disabled={isSaving || savingSectionKey?.startsWith("preset_")}
                onClick={() => handleToggleSection(opt.key)}
                className={`p-1 rounded-[var(--r8)] transition cursor-pointer shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center ${
                  isVisible ? "text-[var(--g600)]" : "text-[var(--t3)] hover:text-[var(--t2)]"
                }`}
                title={isVisible ? `Hide ${opt.label} on public page` : `Show ${opt.label} on public page`}
              >
                {isSaving ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--g600)]" />
                ) : isVisible ? (
                  <ToggleRight className="w-8 h-8" />
                ) : (
                  <ToggleLeft className="w-8 h-8" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface StandaloneToolOption {
  key: 'membership_passes' | 'custom_forms' | 'rate_card';
  tabId: 'membership_passes' | 'custom_forms' | 'rate_card';
  title: string;
  routeHint: string;
  description: string;
  icon: React.ReactNode;
}

const STANDALONE_TOOL_OPTIONS: StandaloneToolOption[] = [
  {
    key: 'membership_passes',
    tabId: 'membership_passes',
    title: 'Service & Membership Passes',
    routeHint: '/passes',
    description:
      'Sell visit-based salon, gym, or grooming passes with downloadable QR cards and counter check-in.',
    icon: <Ticket className="w-4 h-4 text-emerald-700" />,
  },
  {
    key: 'custom_forms',
    tabId: 'custom_forms',
    title: 'Custom Enquiry & Collab Forms',
    routeHint: '/form/{slug}',
    description:
      'Create shareable enquiry, brand collab, or bridal booking forms with CSV export and auto-CRM sync.',
    icon: <ClipboardList className="w-4 h-4 text-emerald-700" />,
  },
  {
    key: 'rate_card',
    tabId: 'rate_card',
    title: 'Digital Rate Card & Price List',
    routeHint: '/menu',
    description:
      'Publish a fast, searchable service & rate list grouped by section with 1-tap WhatsApp booking.',
    icon: <ListOrdered className="w-4 h-4 text-emerald-700" />,
  },
];

export const StandaloneToolsTogglePanel: React.FC<{
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onNavigateTab?: (tab: any) => void;
}> = ({ business, onBusinessUpdated, onNavigateTab }) => {
  const [modules, setModules] = useState<BusinessModules>(business.modules || {});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setModules(business.modules || {});
  }, [business.id, business.modules]);

  const handleToggleTool = async (key: StandaloneToolOption['key']) => {
    const currentEnabled = modules[key] === true;
    const tool = STANDALONE_TOOL_OPTIONS.find((t) => t.key === key);
    const nextModules: BusinessModules = {
      ...modules,
      [key]: !currentEnabled,
    };

    setErrorMsg(null);
    setModules(nextModules);
    setSavingKey(key);

    try {
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated({
        ...business,
        modules: nextModules,
      });
      const msg = `${tool?.title || 'Tool'} ${!currentEnabled ? 'enabled' : 'paused'}.`;
      setToastMsg(msg);
      setTimeout(() => setToastMsg((p) => (p === msg ? null : p)), 2500);
    } catch (err: any) {
      console.error(`Error updating standalone module ${key}:`, err);
      setErrorMsg(err?.message || 'Could not update tool status. Please try again.');
      setModules(business.modules || {});
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <section className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-4">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--r8)] bg-[var(--g100)] border border-[var(--g200)] text-[var(--g700)] text-[11px] font-bold uppercase tracking-wider">
          <Layers className="w-3.5 h-3.5 text-[var(--g600)]" />
          Standalone Growth &amp; Service Tools
        </span>
        <h3 className="text-base sm:text-lg font-black font-heading text-[var(--t1)]">
          Membership Passes, Enquiry Forms &amp; Rate Card
        </h3>
        <p className="text-xs text-[var(--t2)] max-w-2xl">
          Enable or pause these independent public links anytime without affecting your main storefront or saved records.
        </p>
      </div>

      {toastMsg && (
        <div className="p-3 rounded-[var(--r12)] bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-[var(--r12)] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-700 font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {STANDALONE_TOOL_OPTIONS.map((tool) => {
          const isEnabled = modules[tool.key] === true;
          const isSaving = savingKey === tool.key;

          return (
            <div
              key={tool.key}
              className={`p-4 rounded-[var(--r12)] border transition-all flex flex-col justify-between gap-3 ${
                isEnabled
                  ? 'bg-[var(--card)] border-[var(--g500)]/40 shadow-[var(--shadow-xs)]'
                  : 'bg-[var(--bg)] border-[var(--border)] opacity-80'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[var(--r8)] bg-[var(--g100)] flex items-center justify-center shrink-0">
                      {tool.icon}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[var(--t1)] leading-snug">
                        {tool.title}
                      </h4>
                      <span className="text-[10px] font-mono text-[var(--t3)]">
                        {tool.routeHint}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    aria-label={`Toggle ${tool.title}`}
                    disabled={isSaving}
                    onClick={() => handleToggleTool(tool.key)}
                    className={`p-1 rounded-[var(--r8)] transition cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center ${
                      isEnabled ? 'text-[var(--g600)]' : 'text-[var(--t3)] hover:text-[var(--t2)]'
                    }`}
                  >
                    {isSaving ? (
                      <Loader2 className="w-6 h-6 animate-spin text-[var(--g600)]" />
                    ) : isEnabled ? (
                      <ToggleRight className="w-8 h-8" />
                    ) : (
                      <ToggleLeft className="w-8 h-8" />
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-[var(--t2)] leading-relaxed">
                  {tool.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[var(--r6)] border ${
                    isEnabled
                      ? 'bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)]'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {isEnabled ? 'Active' : 'Paused'}
                </span>

                {onNavigateTab && isEnabled && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(tool.tabId)}
                    className="text-xs font-bold text-[var(--g700)] hover:text-[var(--g600)] flex items-center gap-1 cursor-pointer transition"
                  >
                    <span>Manage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const PageModeSelector: React.FC<{
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
}> = ({ business, onBusinessUpdated }) => {
  const [pageMode, setPageMode] = useState<'unified' | 'single_focus'>(business.pageMode || 'unified');
  const [sectionOrder, setSectionOrder] = useState<UnifiedSectionKey[]>(() =>
    resolveSectionOrder(business)
  );
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setPageMode(business.pageMode || 'unified');
    setSectionOrder(resolveSectionOrder(business));
  }, [business.id, business.pageMode, business.sectionOrder]);

  const handleModeChange = async (newMode: 'unified' | 'single_focus') => {
    const prev = pageMode;
    setPageMode(newMode);
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await updateBusinessProfile(business.id, { pageMode: newMode }, business);
      onBusinessUpdated({ ...business, pageMode: newMode });
    } catch (err: any) {
      console.error('Error saving pageMode:', err);
      setErrorMsg(err?.message || 'Could not update page mode.');
      setPageMode(prev);
    } finally {
      setIsSaving(false);
    }
  };

  const persistSectionOrder = async (nextOrder: UnifiedSectionKey[]) => {
    const prevOrder = sectionOrder;
    setSectionOrder(nextOrder);
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await updateBusinessProfile(business.id, { sectionOrder: nextOrder }, business);
      onBusinessUpdated({ ...business, sectionOrder: nextOrder });
    } catch (err: any) {
      console.error('Error saving sectionOrder:', err);
      setErrorMsg(err?.message || 'Could not save section order.');
      setSectionOrder(prevOrder);
    } finally {
      setIsSaving(false);
    }
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sectionOrder.length) return;
    const next = [...sectionOrder];
    [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
    persistSectionOrder(next);
  };

  const handleDropAt = (dropIdx: number) => {
    if (draggedIdx === null || draggedIdx === dropIdx) {
      setDraggedIdx(null);
      return;
    }
    const next = [...sectionOrder];
    const [moved] = next.splice(draggedIdx, 1);
    next.splice(dropIdx, 0, moved);
    setDraggedIdx(null);
    persistSectionOrder(next);
  };

  const enabledSections = resolveEnabledSections(business);
  const singleFocusResult = detectSingleFocusModule(business);

  return (
    <section className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--r8)] bg-[#14532D]/10 border border-[#14532D]/20 text-[#14532D] text-[11px] font-bold uppercase tracking-wider">
            <LayoutGrid className="w-3.5 h-3.5 text-[#14532D]" />
            Page Rendering Mode
          </span>
          <h3 className="text-base sm:text-lg font-black font-heading text-[var(--t1)]">
            Unified Smart Page vs. Single-Focus Mode
          </h3>
          <p className="text-xs text-[var(--t2)] max-w-2xl">
            Unified Smart Page renders your chosen sections in custom order below. Single-Focus Mode renders a dedicated full-screen page with zero storefront clutter when only one module is active.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[var(--bg)] p-1 rounded-xl border border-[var(--border)] shrink-0">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleModeChange('unified')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              pageMode === 'unified'
                ? 'bg-[#14532D] text-white shadow-sm'
                : 'text-[var(--t2)] hover:text-[var(--t1)]'
            }`}
          >
            Unified Smart Page
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleModeChange('single_focus')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              pageMode === 'single_focus'
                ? 'bg-[#14532D] text-white shadow-sm'
                : 'text-[var(--t2)] hover:text-[var(--t1)]'
            }`}
          >
            Single-Focus Mode
          </button>
        </div>
      </div>

      {pageMode === 'unified' ? (
        <div className="pt-4 border-t border-[var(--border)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--t1)]">
                Custom Section Display Order
              </h4>
              <p className="text-[11px] text-[var(--t2)]">
                Drag rows or use the arrows to choose the exact top-to-bottom order on your Unified Smart Page.
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => persistSectionOrder([...DEFAULT_SECTION_ORDER])}
              className="self-start sm:self-auto px-3 py-1.5 rounded-[var(--r8)] border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--g100)] text-[11px] font-bold text-[var(--t2)] hover:text-[var(--t1)] flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Default Order</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sectionOrder.map((key, idx) => {
              const def = UNIFIED_SECTION_DEFINITIONS.find((d) => d.key === key);
              if (!def) return null;
              const isVisible = def.visibilityKey ? enabledSections[def.visibilityKey] : true;

              return (
                <div
                  key={key}
                  draggable={!isSaving}
                  onDragStart={() => setDraggedIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropAt(idx)}
                  onDragEnd={() => setDraggedIdx(null)}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-[var(--r12)] border transition ${
                    draggedIdx === idx
                      ? 'border-[#14532D] bg-[var(--g50)] opacity-75'
                      : isVisible
                      ? 'bg-[var(--bg)] border-[var(--border)] hover:border-[#14532D]/40'
                      : 'bg-[var(--bg)]/60 border-[var(--border)] opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="text-[var(--t3)] cursor-grab active:cursor-grabbing shrink-0"
                      title="Drag to reorder"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <span className="w-5 h-5 rounded-md bg-[var(--g100)] text-[var(--g700)] text-[10px] font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--t1)] truncate">
                          {def.label}
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                            isVisible
                              ? 'bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)]'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {isVisible ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--t2)] truncate">
                        {def.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isSaving || idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      aria-label={`Move ${def.label} up`}
                      className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--g100)] text-[var(--t2)] disabled:opacity-30 cursor-pointer transition"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isSaving || idx === sectionOrder.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      aria-label={`Move ${def.label} down`}
                      className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--g100)] text-[var(--t2)] disabled:opacity-30 cursor-pointer transition"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-[var(--r12)] bg-[var(--g50)] border border-[var(--g200)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-[#14532D]">
              {singleFocusResult
                ? `Active Single-Focus Destination: ${singleFocusResult.label}`
                : 'Multiple modules are currently active'}
            </div>
            <p className="text-[11px] text-[var(--t2)]">
              {singleFocusResult
                ? `Visitors opening your main PageBee URL will see only "${singleFocusResult.label}" full-screen with zero extra storefront clutter.`
                : 'Keep only 1 module or 1 visible section enabled below to automatically render it full-screen on your main public URL.'}
            </p>
          </div>
          {isSaving && <Loader2 className="w-4 h-4 animate-spin text-[#14532D] shrink-0" />}
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-50 text-rose-800 text-xs font-semibold">
          {errorMsg}
        </div>
      )}
    </section>
  );
};

const TOOL_ICON_MAP: Record<string, React.ReactNode> = {
  bio: <LinkIcon className="w-4 h-4 text-[#14532D]" />,
  storefront: <ShoppingBag className="w-4 h-4 text-[#14532D]" />,
  rate_card: <ListOrdered className="w-4 h-4 text-[#14532D]" />,
  digital_products: <FileText className="w-4 h-4 text-[#14532D]" />,
  offers: <Tag className="w-4 h-4 text-[#14532D]" />,
  stamp_card: <Award className="w-4 h-4 text-[#14532D]" />,
  counter_hub: <QrCode className="w-4 h-4 text-[#14532D]" />,
  reel_finder: <Film className="w-4 h-4 text-[#14532D]" />,
  vip_club: <Crown className="w-4 h-4 text-[#14532D]" />,
  membership_passes: <Ticket className="w-4 h-4 text-[#14532D]" />,
  forms: <ClipboardList className="w-4 h-4 text-[#14532D]" />,
  bookings: <CalendarIcon className="w-4 h-4 text-[#14532D]" />,
  events: <Ticket className="w-4 h-4 text-[#14532D]" />,
  portfolio: <Briefcase className="w-4 h-4 text-[#14532D]" />,
  quotes: <FileText className="w-4 h-4 text-[#14532D]" />,
  affiliate: <Tag className="w-4 h-4 text-[#14532D]" />,
  reviews: <Star className="w-4 h-4 text-[#14532D]" />,
};

export const ToolsCatalogList: React.FC<{
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onNavigateTab?: (tab: any) => void;
  onAfterNavigate?: () => void;
  searchQuery?: string;
}> = ({ business, onBusinessUpdated, onNavigateTab, onAfterNavigate, searchQuery = "" }) => {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const enabledIds = resolveEnabledModuleIds(business);
  const query = searchQuery.trim().toLowerCase();

  const tools = ADD_MORE_TOOLS_IDS.map((id) => getIntentMetadata(id))
    .filter((m): m is NonNullable<ReturnType<typeof getIntentMetadata>> => Boolean(m))
    .filter((m) =>
      !query
        ? true
        : m.label.toLowerCase().includes(query) ||
          m.description.toLowerCase().includes(query) ||
          m.shortTag.toLowerCase().includes(query)
    );

  const handleToggle = async (toolId: string) => {
    const meta = getIntentMetadata(toolId);
    if (!meta || savingId) return;
    const currentlyEnabled = enabledIds.includes(meta.intent);
    const nextEnabled = !currentlyEnabled;
    const updates = toggleWorkspaceTool(business, meta.intent, nextEnabled);

    setErrorMsg(null);
    setSavingId(meta.intent);
    const optimisticBusiness: BusinessProfile = {
      ...business,
      ...updates,
    };
    onBusinessUpdated(optimisticBusiness);

    try {
      await updateBusinessProfile(business.id, updates, business);
      const msg = `${meta.label} turned ${nextEnabled ? "ON" : "OFF"}.`;
      setToastMsg(msg);
      setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2200);
    } catch (err: any) {
      console.error("Failed to toggle workspace tool:", err);
      onBusinessUpdated(business);
      setErrorMsg(err?.message || "Could not save tool change. Please try again.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {toastMsg && (
        <div className="p-3 rounded-[var(--r12)] bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-[var(--r12)] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-700 font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {tools.length === 0 ? (
        <div className="p-8 text-center rounded-[var(--r12)] border border-dashed border-[var(--border)] text-xs text-[var(--t2)]">
          No tools matched &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="space-y-2.5">
          {tools.map((tool) => {
            const isOn = enabledIds.includes(tool.intent);
            const isSaving = savingId === tool.intent;

            return (
              <div
                key={tool.intent}
                className={`p-4 rounded-[var(--r12)] border transition-all flex items-center justify-between gap-3 ${
                  isOn
                    ? "bg-[var(--card)] border-[#14532D]/35 shadow-[var(--shadow-xs)]"
                    : "bg-[var(--bg)]/60 border-[var(--border)] hover:border-slate-300"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[var(--r8)] bg-[#EDF7F0] flex items-center justify-center shrink-0 mt-0.5">
                    {TOOL_ICON_MAP[tool.intent] || <Sparkles className="w-4 h-4 text-[#14532D]" />}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-bold text-[var(--t1)]">
                        {tool.label}
                      </h4>
                      {isOn && onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateTab(tool.tab);
                            onAfterNavigate?.();
                          }}
                          className="text-[11px] font-bold text-[#14532D] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--t2)] leading-snug">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${tool.label}`}
                  disabled={Boolean(savingId)}
                  onClick={() => handleToggle(tool.intent)}
                  className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-end cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 className="w-5 h-5 animate-spin text-[#14532D]" />
                  ) : (
                    <span
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        isOn ? "bg-[#14532D]" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                          isOn ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AddMoreToolsDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onNavigateTab?: (tab: any) => void;
}> = ({ isOpen, onClose, business, onBusinessUpdated, onNavigateTab }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const enabledCount = resolveEnabledModuleIds(business).length;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add More Tools"
        className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200"
      >
        <div className="shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 font-heading flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#14532D]" />
              <span>Add More Tools</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Turn tools ON or OFF anytime. Only active tools appear in your sidebar and public page ({enabledCount} active).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add More Tools"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="shrink-0 px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools (e.g. Bio Links, Stamp Card, Bookings)..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#14532D]"
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          <ToolsCatalogList
            business={business}
            onBusinessUpdated={onBusinessUpdated}
            onNavigateTab={onNavigateTab}
            onAfterNavigate={onClose}
            searchQuery={searchQuery}
          />
        </div>

        <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Disabling a tool hides it safely without deleting data.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export const ModuleManager: React.FC<ModuleManagerProps> = ({
  business,
  onBusinessUpdated,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAdvancedLayout, setShowAdvancedLayout] = useState(false);
  const enabledCount = resolveEnabledModuleIds(business).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-4xl mx-auto">
      <div className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black font-heading text-[var(--t1)]">
            Tools &amp; Apps
          </h2>
          <p className="text-xs sm:text-sm text-[var(--t2)]">
            Keep your workspace clean — turn ON only the tools you use ({enabledCount} active).
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[var(--t3)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter tools..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--bg)] border border-[var(--border)] rounded-[var(--r10)] focus:outline-hidden focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      <ToolsCatalogList
        business={business}
        onBusinessUpdated={onBusinessUpdated}
        onNavigateTab={onNavigateTab}
        searchQuery={searchQuery}
      />

      <div className="rounded-[var(--r16)] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <button
          type="button"
          aria-expanded={showAdvancedLayout}
          onClick={() => setShowAdvancedLayout((prev) => !prev)}
          className="w-full min-h-[48px] px-5 py-3 flex items-center justify-between text-xs font-bold text-[var(--t1)] hover:bg-[var(--bg)] transition cursor-pointer"
        >
          <span>Advanced Public Page Order &amp; Mode</span>
          <ChevronDown
            className={`w-4 h-4 text-[var(--t3)] transition-transform ${
              showAdvancedLayout ? "rotate-180" : ""
            }`}
          />
        </button>
        {showAdvancedLayout && (
          <div className="p-5 pt-2 border-t border-[var(--border)]">
            <PageModeSelector business={business} onBusinessUpdated={onBusinessUpdated} />
          </div>
        )}
      </div>
    </div>
  );
};
