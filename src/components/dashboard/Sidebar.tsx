import React, { useState, useEffect } from "react";
import { useLanguage } from "../../context/LanguageContext";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  CalendarCheck,
  Users,
  Star,
  Tag,
  BarChart3,
  Sliders,
  Settings,
  Share2,
  Link,
  CreditCard,
  ExternalLink,
  LogOut,
  X,
  Store,
  Sparkles,
  ShieldCheck,
  Bell,
  Briefcase,
  Ticket,
  FileText,
  Copy,
  Check,
  QrCode,
  Award,
  Film,
  Crown,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ListOrdered,
  Printer,
} from "lucide-react";
import { BusinessProfile } from "../../types";
import { BUSINESS_TYPES } from "../../services/businessConfig";
import { subscribeToPendingOrdersCount, getStorefrontUrl } from "../../services/firebaseService";
import { CRM_UPDATED_EVENT, getUniqueCrmContactCount } from "../../services/crmSyncService";
import { auth } from "../../config/firebase";
import { isCreatorProfile } from "../../utils/profileHelper";
import { isCreatorModuleEnabled } from "../../utils/creatorModuleManager";
import { SafeImage } from "../common/SafeImage";
import { getBusinessLogo } from "../../utils/branding";
import { StorellyLogo } from "../common/StorellyLogo";
import { prefetchTabChunk } from "../../utils/prefetchTabs";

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
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  business,
  isOpen,
  onClose,
  onOpenStorefront,
  onLogout,
  onOpenMasterAdmin,
}) => {
  const { t } = useLanguage();
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState(false);

  type SidebarGroupId = "overview_crm" | "my_public_page" | "growth_qr" | "orders_settings";
  const [expandedGroups, setExpandedGroups] = useState<Record<SidebarGroupId, boolean>>({
    overview_crm: true,
    my_public_page: true,
    growth_qr: false,
    orders_settings: false,
  });

  const toggleGroup = (groupId: SidebarGroupId) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const storeUrl = business ? getStorefrontUrl(business) : '';

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!storeUrl) return;
    navigator.clipboard.writeText(storeUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleOpenExternal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!storeUrl) return;
    window.open(storeUrl, '_blank');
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
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Close sidebar on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const bizMeta = business
    ? BUSINESS_TYPES[business.type] || BUSINESS_TYPES.retail
    : BUSINESS_TYPES.retail;
  const modules = business?.modules;
  const isCreator = isCreatorProfile(business);

  const isCatalogEnabled = isCreator
    ? isCreatorModuleEnabled(business, "digital_products")
    : !modules ||
      Boolean(
        modules.products ||
          modules.menu ||
          modules.services ||
          modules.rooms ||
          modules.vehicles ||
          modules.digital_products ||
          modules.digitalProducts ||
          modules.catalog ||
          modules.cart_ordering ||
          modules.table_delivery
      );
  const isPortfolioEnabled = isCreator
    ? isCreatorModuleEnabled(business, "portfolio")
    : Boolean(modules?.work_portfolio || modules?.portfolio);
  const isBioLinkEnabled = isCreator
    ? isCreatorModuleEnabled(business, "universal_links")
    : modules?.universal_links !== false &&
      modules?.bio_links !== false &&
      modules?.biolink !== false;
  const isBookingsEnabled = isCreator
    ? isCreatorModuleEnabled(business, "booking_appointments")
    : Boolean(
        modules?.booking_appointments ||
          modules?.stay_booking ||
          modules?.rental_booking
      );
  const isQuotesEnabled = isCreator
    ? isCreatorModuleEnabled(business, "custom_quotes")
    : Boolean(modules?.custom_quotes);
  const isEventsEnabled = isCreator
    ? isCreatorModuleEnabled(business, "events_tickets")
    : Boolean(modules?.events_tickets || modules?.events_ticketing);
  const isAffiliateEnabled = isCreator
    ? isCreatorModuleEnabled(business, "affiliate_products")
    : Boolean(modules?.affiliate_products || modules?.recommendations);
  const isReviewsEnabled = isCreator
    ? isCreatorModuleEnabled(business, "reviews")
    : modules?.reviews !== false;
  const isOrdersEnabled = isCreator
    ? isCreatorModuleEnabled(business, "digital_products") ||
      isCreatorModuleEnabled(business, "events_tickets")
    : !modules ||
      Boolean(
        modules.cart_ordering ||
          modules.table_delivery ||
          modules.products ||
          modules.menu ||
          modules.digital_products ||
          modules.digitalProducts ||
          modules.offers
      );

  const isRateCardEnabled = modules?.rate_card === true;
  const isOffersEnabled = modules?.offers === true;
  const isPassesEnabled = modules?.membership_passes === true;
  const isStampCardEnabled = modules?.stamp_card === true;
  const isCounterHubEnabled = modules?.counter_hub === true;
  const isReelFinderEnabled = modules?.reel_finder === true;
  const isVipClubEnabled = modules?.vip_club === true;
  const isCustomFormsEnabled = modules?.custom_forms === true;

  const specializedTpl = business?.specializedTemplate;
  const isSpecializedMode = Boolean(specializedTpl);

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ElementType;
    badge?: string;
    prominent?: boolean;
    visible: boolean;
    section: SidebarGroupId;
  }[] = [
    // 1. Overview & Customers (CRM) — always visible at top
    {
      id: "overview",
      label: isSpecializedMode ? "Edit Page & Content" : t("sidebar.dashboard") || "Dashboard Overview",
      icon: LayoutDashboard,
      visible: true,
      section: "overview_crm",
    },
    { id: "customers", label: t("sidebar.customers") || "Customers & CRM", icon: Users, badge: customerCount.toString(), prominent: true, visible: true, section: "overview_crm" },
    {
      id: "agency",
      label: "Agency & Print QR",
      icon: Printer,
      badge: "Multi",
      visible: !isSpecializedMode || specializedTpl === "printing_agency",
      section: "overview_crm",
    },

    // 2. My Page & Content — hidden in specialized template mode to avoid clutter
    { id: "biolink", label: "Bio Link Hub", icon: Link, badge: "@link", visible: !isSpecializedMode && isBioLinkEnabled, section: "my_public_page" },
    { id: "catalog", label: bizMeta.itemPlural || t("sidebar.catalog") || "Catalog", icon: Package, visible: !isSpecializedMode && isCatalogEnabled, section: "my_public_page" },
    { id: "categories", label: t("sidebar.categories") || "Collections & Categories", icon: Layers, visible: !isSpecializedMode && isCatalogEnabled, section: "my_public_page" },
    { id: "rate_card", label: "Digital Rate Card", icon: ListOrdered, visible: !isSpecializedMode && isRateCardEnabled, section: "my_public_page" },
    { id: "portfolio", label: "Work Portfolio", icon: Briefcase, visible: !isSpecializedMode && isPortfolioEnabled, section: "my_public_page" },
    { id: "bookings", label: t("sidebar.bookings") || "1:1 Bookings", icon: CalendarCheck, visible: !isSpecializedMode && isBookingsEnabled, section: "my_public_page" },
    { id: "quotes", label: "Custom Quotes", icon: FileText, visible: !isSpecializedMode && isQuotesEnabled, section: "my_public_page" },
    { id: "events", label: "Events & Workshops", icon: Ticket, visible: !isSpecializedMode && isEventsEnabled, section: "my_public_page" },
    { id: "recommendations", label: "Affiliate Picks", icon: Tag, visible: !isSpecializedMode && isAffiliateEnabled, section: "my_public_page" },
    { id: "reviews", label: t("sidebar.reviews") || "Reviews Hub", icon: Star, visible: !isSpecializedMode && isReviewsEnabled, section: "my_public_page" },

    // 3. Offers, Passes & Growth — hidden in specialized template mode to avoid clutter
    { id: "offers", label: t("sidebar.offers") || "Offers & Gift Passes", icon: Tag, badge: "QR", visible: !isSpecializedMode && isOffersEnabled, section: "growth_qr" },
    { id: "membership_passes", label: "Membership Passes", icon: Ticket, badge: "Check-In", visible: !isSpecializedMode && isPassesEnabled, section: "growth_qr" },
    { id: "stamp_card", label: "Stamp Card", icon: Award, badge: "Loyalty", visible: !isSpecializedMode && isStampCardEnabled, section: "growth_qr" },
    { id: "counter_hub", label: "Counter Hub", icon: QrCode, badge: "1-Scan", visible: !isSpecializedMode && isCounterHubEnabled, section: "growth_qr" },
    { id: "reel_finder", label: "Reel Finder", icon: Film, badge: "#Code", visible: !isSpecializedMode && isReelFinderEnabled, section: "growth_qr" },
    { id: "vip_club", label: "VIP Club", icon: Crown, badge: "VIP", visible: !isSpecializedMode && isVipClubEnabled, section: "growth_qr" },
    { id: "custom_forms", label: "Enquiry Forms", icon: ClipboardList, badge: "Form", visible: !isSpecializedMode && isCustomFormsEnabled, section: "growth_qr" },

    // 4. Payments & Settings — streamlined in specialized template mode
    { id: "orders", label: t("sidebar.orders") || "Orders & Sales", icon: ShoppingBag, badge: pendingOrdersCount > 0 ? pendingOrdersCount.toString() : undefined, visible: !isSpecializedMode && isOrdersEnabled, section: "orders_settings" },
    { id: "analytics", label: t("sidebar.analytics") || "Traffic & Sales", icon: BarChart3, visible: !isSpecializedMode && modules?.analytics !== false, section: "orders_settings" },
    { id: "payments", label: t("sidebar.payments") || "Payments & Bank", icon: CreditCard, visible: !isSpecializedMode, section: "orders_settings" },
    { id: "share", label: "Domain & Share Links", icon: Share2, badge: "Live", visible: true, section: "orders_settings" },
    { id: "modules", label: isSpecializedMode ? "Switch Template / Modules" : "+ Enable / Disable Modules", icon: Sliders, visible: true, section: "orders_settings" },
    { id: "notifications", label: t("sidebar.notifications") || "Activity Alerts", icon: Bell, visible: !isSpecializedMode, section: "orders_settings" },
    { id: "settings", label: t("sidebar.settings") || "Settings & Profile", icon: Settings, visible: true, section: "orders_settings" },
  ];

  // Ensure the group holding the active tab automatically expands when navigating
  useEffect(() => {
    const matchedItem = navItems.find((i) => i.id === activeTab && i.visible);
    if (matchedItem && !expandedGroups[matchedItem.section]) {
      setExpandedGroups((prev) => ({
        ...prev,
        [matchedItem.section]: true,
      }));
    }
  }, [activeTab]);

  const navGroups: {
    id: SidebarGroupId;
    title: string;
    statusPill: string;
    items: typeof navItems;
  }[] = [
    {
      id: "overview_crm",
      title: "Overview & Customers (CRM)",
      items: navItems.filter((item) => item.visible && item.section === "overview_crm"),
      statusPill: `${customerCount} contacts`,
    },
    {
      id: "my_public_page",
      title: "My Page & Content",
      items: navItems.filter((item) => item.visible && item.section === "my_public_page"),
      statusPill: `${navItems.filter((item) => item.visible && item.section === "my_public_page").length} active`,
    },
    {
      id: "growth_qr",
      title: "Offers, Passes & Growth",
      items: navItems.filter((item) => item.visible && item.section === "growth_qr"),
      statusPill: `${navItems.filter((item) => item.visible && item.section === "growth_qr").length} tools`,
    },
    {
      id: "orders_settings",
      title: "Payments & Settings",
      items: navItems.filter((item) => item.visible && item.section === "orders_settings"),
      statusPill: pendingOrdersCount > 0 ? `${pendingOrdersCount} pending` : "Setup",
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container: z-50 on mobile with shadow-2xl, lg:z-30 lg:w-64 on desktop */}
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
              title={isCreator ? "Click to view live creator portfolio" : "Click to view live storefront"}
              className="touch-target-accessible min-h-[44px] flex items-center text-left group cursor-pointer"
            >
              <StorellyLogo size="sm" badge={isCreator ? 'CREATOR' : 'OS'} />
            </button>
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="lg:hidden touch-target-accessible min-h-[44px] min-w-[44px] flex items-center justify-center p-1.5 text-[var(--t3)] hover:text-[var(--t1)] rounded-[var(--r8)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Current Business Card - Click to Open Storefront / Portfolio */}
          {business && (
            <div className="shrink-0 px-3.5 pt-3 pb-1">
              <button
                type="button"
                onClick={() => {
                  onOpenStorefront();
                  onClose();
                }}
                title={isCreator ? "Click to view your live portfolio / public page" : "Click to open your live public storefront"}
                className="w-full text-left p-2.5 rounded-[var(--r12)] border border-[var(--border)] hover:border-[var(--g400)] bg-[var(--bg)] hover:bg-[var(--g100)] active:bg-[var(--g100)] flex items-center gap-2.5 transition group cursor-pointer shadow-[var(--shadow-xs)] touch-target-accessible min-h-[48px]"
              >
                <div className="w-9 h-9 rounded-[var(--r8)] bg-[var(--card)] border border-[var(--border)] group-hover:border-[var(--g500)] overflow-hidden shrink-0 transition">
                  {getBusinessLogo(business) ? (
                    <SafeImage
                      src={getBusinessLogo(business)!}
                      alt={business.name}
                      fallbackType="avatar"
                      loading="lazy"
                      className="w-full h-full object-contain object-center group-hover:scale-110 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-black text-xs text-white bg-[var(--g600)]">
                      {business.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="text-xs font-heading font-bold truncate text-[var(--t1)] group-hover:text-[var(--g700)]">
                      {business.name}
                    </h4>
                    <ExternalLink className="w-3 h-3 text-[var(--t3)] shrink-0 group-hover:text-[var(--g600)]" />
                  </div>
                  <p className="text-[10px] font-medium truncate flex items-center justify-between gap-1 text-[var(--g600)]">
                    <span className="flex items-center gap-1 truncate">
                      <span className="w-1.5 h-1.5 rounded-full inline-block shrink-0 bg-[var(--g500)]" />
                      <span className="truncate">{isCreator ? 'Creator Studio' : bizMeta.label}</span>
                    </span>
                    <span className="text-[9px] font-semibold shrink-0 text-[var(--t3)] group-hover:text-[var(--g700)]">
                      {isCreator ? "Live Profile →" : "Open Store →"}
                    </span>
                  </p>
                </div>
              </button>

              {/* Quick URL & QR Action Strip */}
              <div className="mt-1.5 flex items-center justify-between gap-1 px-1 text-[11px] text-[var(--t2)]">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  title="Copy store link"
                  className="flex-1 touch-target-accessible min-h-[44px] py-1 px-2 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] text-[var(--t1)] font-medium flex items-center justify-center gap-1 transition cursor-pointer border border-[var(--border)]"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--g600)]" />
                      <span className="text-[var(--g700)] font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[var(--t3)]" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("share");
                    onClose();
                  }}
                  title="Open Store QR Code"
                  className="touch-target-accessible min-h-[44px] min-w-[44px] py-1 px-2.5 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] text-[var(--t1)] font-medium flex items-center justify-center gap-1 transition cursor-pointer border border-[var(--border)]"
                >
                  <QrCode className="w-3.5 h-3.5 text-[var(--t2)]" />
                  <span>QR</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenExternal}
                  title="Open live store in a new browser tab"
                  className="touch-target-accessible min-h-[44px] min-w-[44px] py-1 px-2.5 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] text-[var(--t1)] font-medium flex items-center justify-center gap-1 transition cursor-pointer border border-[var(--border)]"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--t2)]" />
                  <span>New Tab</span>
                </button>
              </div>
            </div>
          )}

          {/* Navigation Links - 4 Clutter-Free Collapsible Groups */}
          <div className="flex-1 min-h-0 px-3 py-2 space-y-2 overflow-y-auto">
            {navGroups
              .filter((group) => group.items.length > 0)
              .map((group) => {
                const isExpanded = expandedGroups[group.id];
                const hasActiveChild = group.items.some((i) => i.id === activeTab);

                return (
                  <div
                    key={group.id}
                    className={`rounded-[var(--r12)] border transition-colors ${
                      hasActiveChild
                        ? "border-[var(--g500)]/30 bg-[var(--bg)]/50"
                        : "border-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleGroup(group.id)}
                      className="w-full min-h-[40px] px-2.5 py-2 flex items-center justify-between gap-2 text-left rounded-[var(--r8)] hover:bg-[var(--bg)] transition cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[var(--t3)] shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[var(--t3)] shrink-0" />
                        )}
                        <span className="text-[11px] font-black uppercase tracking-wider text-[var(--t2)] truncate">
                          {group.title}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-[var(--r6)] border shrink-0 tabular-nums ${
                          hasActiveChild || (group.id === "overview_crm" && (pendingOrdersCount > 0 || customerCount > 0))
                            ? "bg-[var(--g100)] text-[var(--g700)] border-[var(--g200)]"
                            : "bg-[var(--bg)] text-[var(--t3)] border-[var(--border)]"
                        }`}
                      >
                        {group.statusPill}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-1 pb-1.5 space-y-0.5">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const isActive = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseEnter={() => prefetchTabChunk(item.id)}
                              onFocus={() => prefetchTabChunk(item.id)}
                                onClick={() => {
                                  setActiveTab(item.id);
                                  onClose();
                                }}
                                className={`w-full touch-target-accessible min-h-[44px] flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold rounded-[var(--r8)] transition-all cursor-pointer ${
                                  isActive
                                    ? "bg-[var(--g100)] text-[var(--g700)] font-bold shadow-[var(--shadow-xs)] border border-[var(--g200)]"
                                    : item.prominent
                                    ? "bg-[var(--bg)] text-[var(--t1)] hover:bg-[var(--g100)] hover:text-[var(--g700)] border border-[var(--border)] font-bold"
                                    : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)] border border-transparent"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div
                                    className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? "bg-[var(--g600)] text-white shadow-[var(--shadow-xs)]"
                                        : item.prominent
                                        ? "bg-[var(--g100)] text-[var(--g700)]"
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
                                      isActive
                                        ? "bg-[var(--g600)] text-white"
                                        : item.prominent
                                        ? "bg-[var(--g100)] text-[var(--g700)] border border-[var(--g200)]"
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
                    )}
                  </div>
                );
              })}
          </div>

        {/* Footer Actions - Fixed at bottom, NEVER pushed off-screen or overlapped */}
        <div className="shrink-0 p-3 border-t border-[var(--border)] space-y-2 bg-[var(--bg)] mt-auto">
          {onOpenMasterAdmin && (
            <button
              type="button"
              onClick={onOpenMasterAdmin}
              className="w-full touch-target-accessible min-h-[44px] flex items-center justify-center gap-2 py-2 px-3 bg-[var(--card)] hover:bg-[var(--g100)] border border-[var(--border)] text-[var(--t1)] rounded-[var(--r8)] text-xs font-bold transition shadow-[var(--shadow-xs)] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--t2)]" />
              <span>Master Admin Portal</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveTab("modules");
              onClose();
            }}
            className={`w-full touch-target-accessible min-h-[44px] flex items-center justify-center gap-2 py-2 px-3 rounded-[var(--r8)] text-xs font-bold transition shadow-[var(--shadow-xs)] cursor-pointer border ${
              activeTab === "modules"
                ? "bg-[var(--g600)] text-white border-[var(--g600)]"
                : "bg-[var(--card)] hover:bg-[var(--g100)] hover:text-[var(--g700)] border-[var(--border)] text-[var(--t1)]"
            }`}
          >
            <Sliders className={`w-3.5 h-3.5 ${activeTab === "modules" ? "text-white" : "text-[var(--g600)]"}`} />
            <span>+ Manage Modules</span>
          </button>

          <button
            type="button"
            onClick={onOpenStorefront}
            className="w-full touch-target-accessible min-h-[44px] flex items-center justify-center gap-2 py-2 px-3 bg-[var(--card)] hover:bg-[var(--g100)] hover:text-[var(--g700)] border border-[var(--border)] text-[var(--t1)] rounded-[var(--r8)] text-xs font-semibold shadow-[var(--shadow-xs)] transition cursor-pointer"
          >
            {isCreator ? <Sparkles className="w-3.5 h-3.5 text-[var(--g600)]" /> : <Store className="w-3.5 h-3.5 text-[var(--g600)]" />}
            <span>{isCreator ? 'View Public Profile' : 'View Public Store'}</span>
            <ExternalLink className="w-3 h-3 text-[var(--t3)]" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full touch-target-accessible min-h-[44px] flex items-center gap-2 py-2 px-3 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200/60 hover:border-rose-300 rounded-[var(--r8)] text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
