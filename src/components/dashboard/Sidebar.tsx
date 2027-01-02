import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  CalendarCheck,
  Users,
  Star,
  Tag,
  Settings,
  Link,
  CreditCard,
  ExternalLink,
  LogOut,
  X,
  Store,
  Sparkles,
  ShieldCheck,
  Briefcase,
  Ticket,
  FileText,
  Copy,
  Check,
  QrCode,
  Award,
  Film,
  Crown,
  ClipboardList,
  ListOrdered,
  Printer,
  Palette,
  Plus,
  Building2,
  GraduationCap,
  UtensilsCrossed,
  Heart,
} from "lucide-react";
import { BusinessProfile } from "../../types";
import { BUSINESS_TYPES } from "../../services/businessConfig";
import {
  subscribeToPendingOrdersCount,
  getStorefrontUrl,
  getCanonicalPageBeeUrl,
} from "../../services/firebaseService";
import { CRM_UPDATED_EVENT, getUniqueCrmContactCount } from "../../services/crmSyncService";
import { auth } from "../../config/firebase";
import { isCreatorProfile } from "../../utils/profileHelper";
import { SafeImage } from "../common/SafeImage";
import { getBusinessLogo } from "../../utils/branding";
import { StorellyLogo } from "../common/StorellyLogo";
import { prefetchTabChunk } from "../../utils/prefetchTabs";
import { getIntentMetadata, resolveEnabledModuleIds } from "../../utils/intentRouting";

export type DashboardTab =
  | "overview"
  | "catalog"
  | "portfolio"
  | "events"
  | "quotes"
  | "recommendations"
  | "categories"
  | "orders"
  | "bookings"
  | "customers"
  | "reviews"
  | "offers"
  | "stamp_card"
  | "counter_hub"
  | "reel_finder"
  | "vip_club"
  | "membership_passes"
  | "custom_forms"
  | "rate_card"
  | "analytics"
  | "modules"
  | "payments"
  | "notifications"
  | "biolink"
  | "share"
  | "agency"
  | "design"
  | "settings"
  | "profile";

interface SidebarProps {
  activeTab: DashboardTab;
  setActiveTab: (tab: DashboardTab) => void;
  business: BusinessProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenStorefront: () => void;
  onLogout: () => void;
  onOpenMasterAdmin?: () => void;
  onOpenAddTools?: () => void;
}

const MODULE_ICON_MAP: Record<string, React.ElementType> = {
  bio: Link,
  storefront: Store,
  rate_card: ListOrdered,
  digital_products: FileText,
  wedding: Heart,
  real_estate: Building2,
  leader_trust: Award,
  printing_agency: Printer,
  restaurant: UtensilsCrossed,
  coaching: GraduationCap,
  offers: Tag,
  stamp_card: Award,
  counter_hub: QrCode,
  reel_finder: Film,
  vip_club: Crown,
  membership_passes: Ticket,
  forms: ClipboardList,
  bookings: CalendarCheck,
  events: Ticket,
  portfolio: Briefcase,
  quotes: FileText,
  affiliate: Tag,
  reviews: Star,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  business,
  isOpen,
  onClose,
  onOpenStorefront,
  onLogout,
  onOpenMasterAdmin,
  onOpenAddTools,
}) => {
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const storeUrl = business ? getCanonicalPageBeeUrl(business) : "";
  const canonicalDisplayUrl = storeUrl
    ? storeUrl.replace(/^https?:\/\//, "")
    : "pagebee.in";

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!storeUrl) return;
    navigator.clipboard.writeText(storeUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  useEffect(() => {
    let isMounted = true;
    if (!business?.id) {
      setCustomerCount(0);
      return;
    }

    const refreshCount = () => {
      getUniqueCrmContactCount(business)
        .then((count) => {
          if (isMounted) setCustomerCount(count);
        })
        .catch(() => {});
    };

    refreshCount();

    const handleCrmSync = (event: Event) => {
      const detail = (event as CustomEvent<{ businessId?: string }>).detail;
      if (!detail?.businessId || detail.businessId === business.id) {
        refreshCount();
      }
    };

    window.addEventListener(CRM_UPDATED_EVENT, handleCrmSync);
    return () => {
      isMounted = false;
      window.removeEventListener(CRM_UPDATED_EVENT, handleCrmSync);
    };
  }, [business?.id, business?.slug, activeTab]);

  useEffect(() => {
    if (!business?.id || !auth?.currentUser) {
      setPendingOrdersCount(0);
      return;
    }
    const unsubscribe = subscribeToPendingOrdersCount(business.id, (count) => {
      setPendingOrdersCount(count);
    });
    return () => unsubscribe();
  }, [business?.id]);

  // Lock body scroll on mobile when sidebar drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Close sidebar on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const bizMeta = business
    ? BUSINESS_TYPES[business.type] || BUSINESS_TYPES.retail
    : BUSINESS_TYPES.retail;
  const isCreator = isCreatorProfile(business);
  const enabledModuleIds = resolveEnabledModuleIds(business);

  // Build Slot 2: Active Module(s) strictly from enabledModuleIds
  const activeModuleNavItems: {
    key: string;
    tab: DashboardTab;
    label: string;
    icon: React.ElementType;
    badge?: string;
    isActive: boolean;
  }[] = [];

  const seenTabs = new Set<string>();

  enabledModuleIds.forEach((modId) => {
    const meta = getIntentMetadata(modId);
    if (!meta) return;

    const IconComp = MODULE_ICON_MAP[modId] || Sparkles;

    if (modId === "storefront") {
      const isHotelBiz = business?.type === "hotel" || business?.modules?.stay_booking === true;
      const isRentalBiz = business?.type === "rental" || business?.modules?.rental_booking === true;
      if (!seenTabs.has("catalog")) {
        seenTabs.add("catalog");
        activeModuleNavItems.push({
          key: "storefront-catalog",
          tab: "catalog",
          label: isHotelBiz ? "Rooms & Stays" : isRentalBiz ? "Vehicle Fleet" : meta.sidebarLabel,
          icon: Store,
          isActive: activeTab === "catalog",
        });
      }
      if (!seenTabs.has("categories")) {
        seenTabs.add("categories");
        activeModuleNavItems.push({
          key: "storefront-categories",
          tab: "categories",
          label: isHotelBiz ? "Room Types" : isRentalBiz ? "Vehicle Categories" : "Categories",
          icon: Layers,
          isActive: activeTab === "categories",
        });
      }
      if ((isHotelBiz || isRentalBiz) && !seenTabs.has("bookings")) {
        seenTabs.add("bookings");
        activeModuleNavItems.push({
          key: "storefront-bookings",
          tab: "bookings",
          label: isHotelBiz ? "Stay Bookings" : "Rental Bookings",
          icon: CalendarCheck,
          isActive: activeTab === "bookings",
        });
      } else if (!isHotelBiz && !isRentalBiz && !seenTabs.has("orders")) {
        seenTabs.add("orders");
        activeModuleNavItems.push({
          key: "storefront-orders",
          tab: "orders",
          label: "Orders",
          icon: ShoppingBag,
          badge: pendingOrdersCount > 0 ? String(pendingOrdersCount) : undefined,
          isActive: activeTab === "orders",
        });
      }
      return;
    }

    if (modId === "digital_products") {
      if (!seenTabs.has("catalog")) {
        seenTabs.add("catalog");
        activeModuleNavItems.push({
          key: "digital-catalog",
          tab: "catalog",
          label: meta.sidebarLabel,
          icon: FileText,
          badge: meta.badge,
          isActive: activeTab === "catalog",
        });
      }
      if (!seenTabs.has("orders")) {
        seenTabs.add("orders");
        activeModuleNavItems.push({
          key: "digital-orders",
          tab: "orders",
          label: "Digital Orders",
          icon: ShoppingBag,
          badge: pendingOrdersCount > 0 ? String(pendingOrdersCount) : undefined,
          isActive: activeTab === "orders",
        });
      }
      return;
    }

    if (meta.specializedTemplate) {
      activeModuleNavItems.push({
        key: `tpl-${modId}`,
        tab: "overview",
        label: meta.sidebarLabel,
        icon: IconComp,
        badge: meta.badge,
        isActive: activeTab === "overview",
      });
      if (modId === "printing_agency" && !seenTabs.has("agency")) {
        seenTabs.add("agency");
        activeModuleNavItems.push({
          key: "printing-client-pages",
          tab: "agency",
          label: "Client QR Pages",
          icon: QrCode,
          isActive: activeTab === "agency",
        });
      }
      return;
    }

    if (!seenTabs.has(meta.tab)) {
      seenTabs.add(meta.tab);
      activeModuleNavItems.push({
        key: `mod-${modId}`,
        tab: meta.tab,
        label: meta.sidebarLabel,
        icon: IconComp,
        badge: meta.badge,
        isActive: activeTab === meta.tab,
      });
    }
  });

  const navigateTo = (tab: DashboardTab) => {
    setActiveTab(tab);
    onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Clean Intent-First Workspace Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-72 max-w-[85vw] bg-[var(--card)] border-r border-[var(--border)] flex flex-col transition-transform duration-200 ease-in-out lg:z-30 lg:w-64 lg:translate-x-0 ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="shrink-0 h-16 px-5 flex items-center justify-between border-b border-[var(--border)]">
          <button
            type="button"
            onClick={() => {
              onOpenStorefront();
              onClose();
            }}
            title="Click to view live public page"
            className="touch-target-accessible min-h-[44px] flex items-center text-left group cursor-pointer"
          >
            <StorellyLogo size="sm" badge={isCreator ? "CREATOR" : "OS"} />
          </button>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="lg:hidden touch-target-accessible min-h-[44px] min-w-[44px] flex items-center justify-center p-1.5 text-[var(--t3)] hover:text-[var(--t1)] rounded-[var(--r8)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Business Identity + Multi-Page Switch Link */}
        {business && (
          <div className="shrink-0 px-3.5 pt-3 pb-2 border-b border-[var(--border)] bg-[var(--bg)]/40">
            <div className="p-2.5 rounded-[var(--r12)] border border-[var(--border)] bg-[var(--card)] flex items-center gap-2.5 shadow-[var(--shadow-xs)]">
              <div className="w-9 h-9 rounded-[var(--r8)] bg-[var(--bg)] border border-[var(--border)] overflow-hidden shrink-0">
                {getBusinessLogo(business) ? (
                  <SafeImage
                    src={getBusinessLogo(business)!}
                    alt={business.name}
                    fallbackType="avatar"
                    loading="lazy"
                    className="w-full h-full object-contain object-center"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-black text-xs text-white bg-[var(--g600)]">
                    {business.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-heading font-bold truncate text-[var(--t1)]">
                  {business.name}
                </h4>
                <p className="text-[10px] font-medium truncate text-[var(--t3)] font-mono">
                  /{business.slug} · {getIntentMetadata(business.pageType || business.publicPageConfig?.selectedSingleModule || enabledModuleIds[0])?.shortTag || (isCreator ? "Creator" : bizMeta.label)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo("agency")}
                title="Switch or create pages"
                className={`px-2 py-1 rounded-[var(--r6)] text-[10px] font-bold border transition cursor-pointer shrink-0 ${
                  activeTab === "agency"
                    ? "bg-[#14532D] text-white border-[#14532D]"
                    : "bg-[var(--bg)] hover:bg-[var(--g100)] text-[var(--g700)] border-[var(--border)]"
                }`}
              >
                Pages
              </button>
            </div>
          </div>
        )}

        {/* 5 Clean Navigation Slots (plus Slot 6 in footer) */}
        <nav
          aria-label="Workspace navigation"
          className="flex-1 min-h-0 px-3 py-3 space-y-4 overflow-y-auto"
        >
          {/* 1. Home / Overview */}
          <div className="space-y-1">
            <button
              type="button"
              onMouseEnter={() => prefetchTabChunk("overview")}
              onClick={() => navigateTo("overview")}
              className={`w-full touch-target-accessible min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-[var(--r10)] transition-all cursor-pointer ${
                activeTab === "overview" && !business?.specializedTemplate
                  ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                  : activeTab === "overview" && business?.specializedTemplate
                  ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                  : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 ${
                  activeTab === "overview"
                    ? "bg-[var(--g600)] text-white"
                    : "bg-[var(--bg)] text-[var(--t3)]"
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">Home / Overview</span>
            </button>
          </div>

          {/* 2. Active Module(s) ONLY */}
          <div className="space-y-1">
            <div className="px-3 pb-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--t3)]">
              Active {activeModuleNavItems.length === 1 ? "Module" : "Modules"}
            </div>
            {activeModuleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => prefetchTabChunk(item.tab)}
                  onFocus={() => prefetchTabChunk(item.tab)}
                  onClick={() => navigateTo(item.tab)}
                  className={`w-full touch-target-accessible min-h-[44px] flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-[var(--r10)] transition-all cursor-pointer ${
                    item.isActive
                      ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 ${
                        item.isActive
                          ? "bg-[var(--g600)] text-white"
                          : "bg-[var(--bg)] text-[var(--t3)]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-extrabold tabular-nums px-2 py-0.5 rounded-[var(--r6)] shrink-0 ml-1 ${
                        item.isActive
                          ? "bg-[var(--g600)] text-white"
                          : "bg-[var(--g100)] text-[var(--g700)]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 3. Leads & Enquiries */}
          <div className="space-y-1">
            <button
              type="button"
              onMouseEnter={() => prefetchTabChunk("customers")}
              onFocus={() => prefetchTabChunk("customers")}
              onClick={() => navigateTo("customers")}
              className={`w-full touch-target-accessible min-h-[44px] flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-[var(--r10)] transition-all cursor-pointer ${
                activeTab === "customers"
                  ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                  : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 ${
                    activeTab === "customers"
                      ? "bg-[var(--g600)] text-white"
                      : "bg-[var(--bg)] text-[var(--t3)]"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                </div>
                <span className="truncate">Leads &amp; Enquiries</span>
              </div>
              {customerCount > 0 && (
                <span
                  className={`text-[10px] font-extrabold tabular-nums px-2 py-0.5 rounded-[var(--r6)] shrink-0 ml-1 ${
                    activeTab === "customers"
                      ? "bg-[var(--g600)] text-white"
                      : "bg-[var(--g100)] text-[var(--g700)]"
                  }`}
                >
                  {customerCount}
                </span>
              )}
            </button>
          </div>

          {/* 4. Design & Share Link */}
          <div className="space-y-1.5">
            <button
              type="button"
              onMouseEnter={() => prefetchTabChunk("design")}
              onFocus={() => prefetchTabChunk("design")}
              onClick={() => navigateTo("design")}
              className={`w-full touch-target-accessible min-h-[44px] flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-[var(--r10)] transition-all cursor-pointer ${
                activeTab === "design"
                  ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                  : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 ${
                    activeTab === "design"
                      ? "bg-[var(--g600)] text-white"
                      : "bg-[var(--bg)] text-[var(--t3)]"
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                </div>
                <span className="truncate">Design &amp; Share Link</span>
              </div>
            </button>

            {business && (
              <div className="mx-1 p-2 rounded-[var(--r10)] bg-[var(--bg)] border border-[var(--border)] space-y-1.5">
                <div className="text-[10px] font-mono font-semibold text-[var(--t2)] truncate px-1">
                  https://{canonicalDisplayUrl}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex-1 min-h-[36px] px-2 py-1 rounded-[var(--r8)] bg-[var(--card)] hover:bg-[var(--g100)] border border-[var(--border)] text-[11px] font-bold text-[var(--t1)] flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--g600)]" />
                        <span className="text-[var(--g700)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[var(--t3)]" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo("share")}
                    className={`min-h-[36px] px-2.5 py-1 rounded-[var(--r8)] border text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                      activeTab === "share"
                        ? "bg-[var(--g600)] text-white border-[var(--g600)]"
                        : "bg-[var(--card)] hover:bg-[var(--g100)] text-[var(--t1)] border-[var(--border)]"
                    }`}
                  >
                    <QrCode className="w-3 h-3" />
                    <span>QR</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 5. Payments / Plan & Settings */}
          {(() => {
            const hasStorefrontOrPaid = enabledModuleIds.some((id) =>
              [
                "storefront",
                "digital_products",
                "bookings",
                "events",
                "membership_passes",
                "quotes",
                "real_estate",
                "printing_agency",
                "restaurant",
                "coaching",
              ].includes(id)
            );
            return (
              <div className="space-y-1 pt-1 border-t border-[var(--border)]">
                <div className="px-3 pb-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--t3)]">
                  {hasStorefrontOrPaid ? "Payments & Settings" : "Plan & Settings"}
                </div>
                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk("payments")}
                  onFocus={() => prefetchTabChunk("payments")}
                  onClick={() => navigateTo("payments")}
                  className={`w-full touch-target-accessible min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-[var(--r10)] transition-all cursor-pointer ${
                    activeTab === "payments"
                      ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 ${
                      activeTab === "payments"
                        ? "bg-[var(--g600)] text-white"
                        : "bg-[var(--bg)] text-[var(--t3)]"
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                  </div>
                  <span className="truncate">
                    {hasStorefrontOrPaid ? "Payments & Plan" : "Plan & Billing"}
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk("settings")}
                  onFocus={() => prefetchTabChunk("settings")}
                  onClick={() => navigateTo("settings")}
                  className={`w-full touch-target-accessible min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-[var(--r10)] transition-all cursor-pointer ${
                    activeTab === "settings"
                      ? "bg-[var(--g100)] text-[var(--g700)] font-bold border border-[var(--g200)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 ${
                      activeTab === "settings"
                        ? "bg-[var(--g600)] text-white"
                        : "bg-[var(--bg)] text-[var(--t3)]"
                    }`}
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </div>
                  <span className="truncate">Settings</span>
                </button>
              </div>
            );
          })()}
        </nav>

        {/* 6. Prominent + Add More Tools CTA & Compact Footer Actions */}
        <div className="shrink-0 p-3 border-t border-[var(--border)] space-y-2 bg-[var(--bg)] mt-auto">
          <button
            type="button"
            onClick={() => {
              if (onOpenAddTools) {
                onOpenAddTools();
              } else {
                setActiveTab("modules");
              }
              onClose();
            }}
            className="w-full touch-target-accessible min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 bg-[#14532D] hover:bg-[#166534] text-white rounded-[var(--r10)] text-xs font-bold shadow-[var(--shadow-xs)] transition cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>+ Add More Tools</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onOpenStorefront();
                onClose();
              }}
              className="flex-1 touch-target-accessible min-h-[40px] flex items-center justify-center gap-1.5 py-1.5 px-2.5 bg-[var(--card)] hover:bg-[var(--g100)] border border-[var(--border)] text-[var(--t1)] rounded-[var(--r8)] text-[11px] font-semibold transition cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[var(--g600)] shrink-0" />
              <span className="truncate">View Live</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="touch-target-accessible min-h-[40px] flex items-center justify-center gap-1 py-1.5 px-2.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 bg-[var(--card)] border border-rose-200/70 rounded-[var(--r8)] text-[11px] font-bold transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>

          {onOpenMasterAdmin && (
            <button
              type="button"
              onClick={onOpenMasterAdmin}
              className="w-full min-h-[36px] flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[var(--card)] hover:bg-[var(--g100)] border border-[var(--border)] text-[var(--t2)] rounded-[var(--r8)] text-[11px] font-bold transition cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--t3)]" />
              <span>Master Admin</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
