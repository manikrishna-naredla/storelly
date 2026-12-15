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
} from "lucide-react";
import { BusinessProfile } from "../../types";
import { BUSINESS_TYPES, getRelevantModulesForVertical } from "../../services/businessConfig";
import { subscribeToOrders, getStorefrontUrl } from "../../services/firebaseService";
import { auth } from "../../config/firebase";
import { isCreatorProfile, getProfileTypeLabel } from "../../utils/profileHelper";
import { isCreatorModuleEnabled } from "../../utils/creatorModuleManager";
import { SafeImage } from "../common/SafeImage";
import { getBusinessLogo } from "../../utils/branding";
import { StorellyLogo } from "../common/StorellyLogo";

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
  | "analytics"
  | "modules"
  | "payments"
  | "notifications"
  | "biolink"
  | "share"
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
  const [copiedUrl, setCopiedUrl] = useState(false);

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
    if (!business?.id || !auth?.currentUser) {
      setPendingOrdersCount(0);
      return;
    }
    const unsubscribe = subscribeToOrders(business.id, (orders) => {
      const pendingCount = orders.filter((o) => o.status === "pending").length;
      setPendingOrdersCount(pendingCount);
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
  const relevantModules = new Set(
    getRelevantModulesForVertical(business?.type || (isCreator ? 'digital_creator' : 'retail'))
  );
  
  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ElementType;
    badge?: string;
    visible: boolean;
    section?: "core" | "growth" | "system";
  }[] = isCreator
    ? [
        { id: "overview", label: "Overview", icon: LayoutDashboard, visible: true, section: "core" },
        { id: "share", label: "Profile Link & QR", icon: Share2, badge: "Public", visible: true, section: "core" },
        { id: "modules", label: "Creator Modules", icon: Layers, badge: "Modules", visible: true, section: "core" },
        { id: "portfolio", label: "Portfolio", icon: Briefcase, badge: "Showcase", visible: isCreatorModuleEnabled(business, 'portfolio'), section: "core" },
        { id: "biolink", label: "Bio Link", icon: Link, badge: "@link", visible: isCreatorModuleEnabled(business, 'universal_links'), section: "core" },
        { id: "catalog", label: "Digital Products", icon: ShoppingBag, visible: isCreatorModuleEnabled(business, 'digital_products'), section: "core" },
        { id: "orders", label: "Digital Sales", icon: Package, visible: isCreatorModuleEnabled(business, 'digital_products'), section: "core" },
        { id: "bookings", label: "1:1 Consultations", icon: CalendarCheck, visible: isCreatorModuleEnabled(business, 'booking_appointments'), section: "core" },
        { id: "quotes", label: "Custom Quotes", icon: FileText, visible: isCreatorModuleEnabled(business, 'custom_quotes'), section: "core" },
        { id: "events", label: "Events & Workshops", icon: Ticket, visible: isCreatorModuleEnabled(business, 'events_tickets'), section: "core" },
        { id: "recommendations", label: "Recommendations", icon: Tag, visible: isCreatorModuleEnabled(business, 'affiliate_products'), section: "core" },
        { id: "customers", label: "Unified CRM & Leads", icon: Users, visible: true, section: "core" },
        // Growth & QR Modules (toggle-aware, standalone URLs)
        { id: "offers", label: "Offers & Passes", icon: Tag, badge: "QR", visible: modules?.offers !== false, section: "growth" },
        { id: "stamp_card", label: "Stamp Card", icon: Award, badge: "Loyalty", visible: modules?.stamp_card !== false, section: "growth" },
        { id: "counter_hub", label: "Counter Hub", icon: QrCode, badge: "1-Scan", visible: modules?.counter_hub !== false, section: "growth" },
        { id: "reel_finder", label: "Reel Finder", icon: Film, badge: "#Code", visible: modules?.reel_finder !== false, section: "growth" },
        { id: "vip_club", label: "VIP Club", icon: Crown, badge: "VIP", visible: modules?.vip_club !== false, section: "growth" },
        { id: "reviews", label: "Reviews Hub", icon: Star, visible: isCreatorModuleEnabled(business, 'reviews') && modules?.reviews !== false, section: "growth" },
        // System & Analytics
        { id: "analytics", label: "Traffic & Sales", icon: BarChart3, visible: true, section: "system" },
        { id: "payments", label: "Payments", icon: CreditCard, visible: true, section: "system" },
        { id: "notifications", label: "Activity", icon: Bell, visible: true, section: "system" },
        { id: "settings", label: "Creator Profile", icon: Settings, visible: true, section: "system" },
      ]
    : [
        {
          id: "overview",
          label: t("sidebar.dashboard"),
          icon: LayoutDashboard,
          visible: true,
          section: "core",
        },
        {
          id: "share",
          label: "Store URL & QR",
          icon: Share2,
          badge: "QR & Link",
          visible: true,
          section: "core",
        },
        {
          id: "catalog",
          label: bizMeta.itemPlural || t("sidebar.catalog"),
          icon: Package,
          visible:
            (relevantModules.has('products') && !!modules?.products) ||
            (relevantModules.has('services') && !!modules?.services) ||
            (relevantModules.has('menu') && !!modules?.menu) ||
            (relevantModules.has('rooms') && !!modules?.rooms) ||
            (relevantModules.has('vehicles') && !!modules?.vehicles),
          section: "core",
        },
        {
          id: "categories",
          label: t("sidebar.categories"),
          icon: Layers,
          visible:
            (relevantModules.has('products') && !!modules?.products) ||
            (relevantModules.has('services') && !!modules?.services) ||
            (relevantModules.has('menu') && !!modules?.menu) ||
            (relevantModules.has('rooms') && !!modules?.rooms) ||
            (relevantModules.has('vehicles') && !!modules?.vehicles),
          section: "core",
        },
        {
          id: "orders",
          label: t("sidebar.orders"),
          icon: ShoppingBag,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount.toString() : undefined,
          visible:
            (relevantModules.has('cart_ordering') && !!modules?.cart_ordering) ||
            (relevantModules.has('menu') && !!modules?.menu) ||
            (relevantModules.has('products') && !!modules?.products) ||
            (relevantModules.has('table_delivery') && !!modules?.table_delivery) ||
            (relevantModules.has('inquiries') && !!modules?.inquiries),
          section: "core",
        },
        {
          id: "bookings",
          label: t("sidebar.bookings"),
          icon: CalendarCheck,
          visible:
            (relevantModules.has('booking_appointments') && !!modules?.booking_appointments) ||
            (relevantModules.has('stay_booking') && !!modules?.stay_booking) ||
            (relevantModules.has('rental_booking') && !!modules?.rental_booking),
          section: "core",
        },
        {
          id: "customers",
          label: t("sidebar.customers"),
          icon: Users,
          visible: true,
          section: "core",
        },
        // Growth & QR Modules (standalone, toggle-aware)
        {
          id: "offers",
          label: t("sidebar.offers"),
          icon: Tag,
          badge: "QR",
          visible: modules?.offers !== false,
          section: "growth",
        },
        {
          id: "stamp_card",
          label: "Stamp Card",
          icon: Award,
          badge: "Loyalty",
          visible: modules?.stamp_card !== false,
          section: "growth",
        },
        {
          id: "counter_hub",
          label: "Counter Hub",
          icon: QrCode,
          badge: "1-Scan",
          visible: modules?.counter_hub !== false,
          section: "growth",
        },
        {
          id: "reel_finder",
          label: "Reel Finder",
          icon: Film,
          badge: "#Code",
          visible: modules?.reel_finder !== false,
          section: "growth",
        },
        {
          id: "vip_club",
          label: "VIP Club",
          icon: Crown,
          badge: "VIP",
          visible: modules?.vip_club !== false,
          section: "growth",
        },
        {
          id: "reviews",
          label: t("sidebar.reviews"),
          icon: Star,
          visible: modules?.reviews !== false,
          section: "growth",
        },
        // System & Analytics
        {
          id: "analytics",
          label: t("sidebar.analytics"),
          icon: BarChart3,
          visible: true,
          section: "system",
        },
        {
          id: "modules",
          label: t("sidebar.modules"),
          icon: Sliders,
          visible: true,
          section: "system",
        },
        {
          id: "payments",
          label: t("sidebar.payments"),
          icon: CreditCard,
          visible: true,
          section: "system",
        },
        {
          id: "notifications",
          label: t("sidebar.notifications"),
          icon: Bell,
          visible: true,
          section: "system",
        },
        {
          id: "settings",
          label: t("sidebar.settings"),
          icon: Settings,
          visible: true,
          section: "system",
        },
      ];

  const coreNavItems = navItems.filter((item) => item.visible && item.section === "core");
  const growthNavItems = navItems.filter((item) => item.visible && item.section === "growth");
  const systemNavItems = navItems.filter((item) => item.visible && item.section === "system");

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
                      <span className="w-1.5 h-1.5 rounded-full inline-block animate-pulse shrink-0 bg-[var(--g500)]" />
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

          {/* Navigation Links - Grouped into Core Workspace, Growth & QR Modules, and System */}
          <div className="flex-1 min-h-0 px-3 py-2 space-y-3 overflow-y-auto">
            {[
              { title: "Core Workspace", items: coreNavItems },
              { title: "Growth & QR Modules", items: growthNavItems },
              { title: "Analytics & Settings", items: systemNavItems },
            ]
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <div key={group.title} className="space-y-1">
                  <div className="px-3 pt-1 pb-0.5 text-[10px] font-black uppercase tracking-widest text-[var(--t3)]">
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          onClose();
                        }}
                        className={`w-full touch-target-accessible min-h-[42px] flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-[var(--r8)] transition-all cursor-pointer ${
                          isActive
                            ? "bg-[var(--g100)] text-[var(--g700)] font-bold shadow-[var(--shadow-xs)]"
                            : "text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--bg)]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-7 h-7 rounded-[var(--r8)] flex items-center justify-center transition-colors ${
                              isActive
                                ? "bg-[var(--g600)] text-white shadow-[var(--shadow-xs)]"
                                : "bg-[var(--bg)] text-[var(--t3)] group-hover:bg-[var(--card)]"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span>{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[var(--r4)] bg-[var(--g100)] text-[var(--g700)]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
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
