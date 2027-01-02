import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Tag,
  ShoppingBag,
  CalendarCheck,
  FolderTree,
  FileSpreadsheet,
  Briefcase,
  Star,
  ExternalLink,
  Sparkles,
  Store,
  ChevronRight,
  X,
  Link as LinkIcon,
  FileText,
  Ticket,
  Palette,
  Settings,
  QrCode,
  Award,
  Film,
  Crown,
  ClipboardList,
  ListOrdered,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { isCreatorProfile } from '../../utils/profileHelper';
import { getIntentMetadata, resolveEnabledModuleIds } from '../../utils/intentRouting';

export interface FloatingActionButtonProps {
  business: BusinessProfile | null;
  onSelectTab: (tab: string) => void;
  onOpenStorefront?: () => void;
  onOpenShareModal?: () => void;
}

interface QuickActionItem {
  key: string;
  tab: string;
  label: string;
  icon: React.ElementType;
  bgClass: string;
  hoverClass: string;
  chevronClass: string;
}

const MODULE_ACTION_STYLE: Record<
  string,
  { icon: React.ElementType; bgClass: string; hoverClass: string; chevronClass: string }
> = {
  reviews: {
    icon: Star,
    bgClass: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    hoverClass: 'hover:bg-amber-50 hover:text-amber-900',
    chevronClass: 'group-hover:text-amber-500',
  },
  bio: {
    icon: LinkIcon,
    bgClass: 'bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
    hoverClass: 'hover:bg-purple-50 hover:text-purple-900',
    chevronClass: 'group-hover:text-purple-500',
  },
  portfolio: {
    icon: Briefcase,
    bgClass: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
    hoverClass: 'hover:bg-indigo-50 hover:text-indigo-900',
    chevronClass: 'group-hover:text-indigo-500',
  },
  offers: {
    icon: Tag,
    bgClass: 'bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
    hoverClass: 'hover:bg-purple-50 hover:text-purple-900',
    chevronClass: 'group-hover:text-purple-500',
  },
  bookings: {
    icon: CalendarCheck,
    bgClass: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    hoverClass: 'hover:bg-amber-50 hover:text-amber-900',
    chevronClass: 'group-hover:text-amber-500',
  },
  events: {
    icon: Ticket,
    bgClass: 'bg-rose-100 text-rose-700 group-hover:bg-rose-600 group-hover:text-white',
    hoverClass: 'hover:bg-rose-50 hover:text-rose-900',
    chevronClass: 'group-hover:text-rose-500',
  },
  quotes: {
    icon: FileSpreadsheet,
    bgClass: 'bg-cyan-100 text-cyan-700 group-hover:bg-cyan-600 group-hover:text-white',
    hoverClass: 'hover:bg-cyan-50 hover:text-cyan-900',
    chevronClass: 'group-hover:text-cyan-500',
  },
  affiliate: {
    icon: Tag,
    bgClass: 'bg-teal-100 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
    hoverClass: 'hover:bg-teal-50 hover:text-teal-900',
    chevronClass: 'group-hover:text-teal-500',
  },
  stamp_card: {
    icon: Award,
    bgClass: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    hoverClass: 'hover:bg-amber-50 hover:text-amber-900',
    chevronClass: 'group-hover:text-amber-500',
  },
  counter_hub: {
    icon: QrCode,
    bgClass: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
    hoverClass: 'hover:bg-emerald-50 hover:text-emerald-900',
    chevronClass: 'group-hover:text-emerald-500',
  },
  reel_finder: {
    icon: Film,
    bgClass: 'bg-pink-100 text-pink-700 group-hover:bg-pink-600 group-hover:text-white',
    hoverClass: 'hover:bg-pink-50 hover:text-pink-900',
    chevronClass: 'group-hover:text-pink-500',
  },
  vip_club: {
    icon: Crown,
    bgClass: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    hoverClass: 'hover:bg-amber-50 hover:text-amber-900',
    chevronClass: 'group-hover:text-amber-500',
  },
  membership_passes: {
    icon: Ticket,
    bgClass: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
    hoverClass: 'hover:bg-emerald-50 hover:text-emerald-900',
    chevronClass: 'group-hover:text-emerald-500',
  },
  forms: {
    icon: ClipboardList,
    bgClass: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
    hoverClass: 'hover:bg-blue-50 hover:text-blue-900',
    chevronClass: 'group-hover:text-blue-500',
  },
  rate_card: {
    icon: ListOrdered,
    bgClass: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
    hoverClass: 'hover:bg-indigo-50 hover:text-indigo-900',
    chevronClass: 'group-hover:text-indigo-500',
  },
};

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  business,
  onSelectTab,
  onOpenStorefront,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isCreator = isCreatorProfile(business);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!business) return null;

  const displayImage = business.logo || business.profileImage || null;
  const initials = (business.name || (isCreator ? 'CR' : 'ST')).slice(0, 2).toUpperCase();
  const enabledIds = resolveEnabledModuleIds(business);
  const primaryModuleId =
    business.publicPageConfig?.selectedSingleModule ||
    enabledIds[0] ||
    (isCreator ? 'bio' : 'storefront');
  const primaryMeta = getIntentMetadata(primaryModuleId);

  const handleAction = (callback: () => void) => {
    setIsOpen(false);
    callback();
  };

  // Build quick actions strictly scoped to the user's enabled modules
  const actions: QuickActionItem[] = [];
  const seenTabs = new Set<string>();

  enabledIds.forEach((modId) => {
    const meta = getIntentMetadata(modId);
    if (!meta) return;

    if (modId === 'storefront') {
      const isHotel = business.type === 'hotel' || business.modules?.stay_booking === true;
      const isRental = business.type === 'rental' || business.modules?.rental_booking === true;

      if (!seenTabs.has('catalog')) {
        seenTabs.add('catalog');
        actions.push({
          key: 'store-catalog',
          tab: 'catalog',
          label: isHotel ? 'Manage Rooms & Stays' : isRental ? 'Manage Fleet' : 'Add Product / Menu Item',
          icon: Plus,
          bgClass: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
          hoverClass: 'hover:bg-emerald-50 hover:text-emerald-900',
          chevronClass: 'group-hover:text-emerald-500',
        });
      }
      if (!seenTabs.has('categories')) {
        seenTabs.add('categories');
        actions.push({
          key: 'store-categories',
          tab: 'categories',
          label: 'Categories & Shelf',
          icon: FolderTree,
          bgClass: 'bg-teal-100 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
          hoverClass: 'hover:bg-teal-50 hover:text-teal-900',
          chevronClass: 'group-hover:text-teal-500',
        });
      }
      if ((isHotel || isRental) && !seenTabs.has('bookings')) {
        seenTabs.add('bookings');
        actions.push({
          key: 'store-bookings',
          tab: 'bookings',
          label: isHotel ? 'Stay Bookings' : 'Rental Bookings',
          icon: CalendarCheck,
          bgClass: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
          hoverClass: 'hover:bg-amber-50 hover:text-amber-900',
          chevronClass: 'group-hover:text-amber-500',
        });
      } else if (!isHotel && !isRental && !seenTabs.has('orders')) {
        seenTabs.add('orders');
        actions.push({
          key: 'store-orders',
          tab: 'orders',
          label: 'View Orders & Sales',
          icon: ShoppingBag,
          bgClass: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
          hoverClass: 'hover:bg-blue-50 hover:text-blue-900',
          chevronClass: 'group-hover:text-blue-500',
        });
      }
      return;
    }

    if (modId === 'digital_products') {
      if (!seenTabs.has('catalog')) {
        seenTabs.add('catalog');
        actions.push({
          key: 'digital-catalog',
          tab: 'catalog',
          label: 'Digital PDFs & Files',
          icon: FileText,
          bgClass: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
          hoverClass: 'hover:bg-indigo-50 hover:text-indigo-900',
          chevronClass: 'group-hover:text-indigo-500',
        });
      }
      if (!seenTabs.has('orders')) {
        seenTabs.add('orders');
        actions.push({
          key: 'digital-orders',
          tab: 'orders',
          label: 'Digital Orders',
          icon: ShoppingBag,
          bgClass: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
          hoverClass: 'hover:bg-blue-50 hover:text-blue-900',
          chevronClass: 'group-hover:text-blue-500',
        });
      }
      return;
    }

    if (!seenTabs.has(meta.tab)) {
      seenTabs.add(meta.tab);
      const style = MODULE_ACTION_STYLE[modId] || {
        icon: Sparkles,
        bgClass: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
        hoverClass: 'hover:bg-emerald-50 hover:text-emerald-900',
        chevronClass: 'group-hover:text-emerald-500',
      };
      actions.push({
        key: `mod-${modId}`,
        tab: meta.tab,
        label: meta.sidebarLabel,
        icon: style.icon,
        bgClass: style.bgClass,
        hoverClass: style.hoverClass,
        chevronClass: style.chevronClass,
      });
    }
  });

  // Clean universal workspace shortcuts (Banner/Design + Settings)
  if (!seenTabs.has('design')) {
    actions.push({
      key: 'design-studio',
      tab: 'design',
      label: 'Design, Banner & Theme',
      icon: Palette,
      bgClass: 'bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white',
      hoverClass: 'hover:bg-slate-50 hover:text-slate-900',
      chevronClass: 'group-hover:text-slate-600',
    });
  }
  if (!seenTabs.has('settings')) {
    actions.push({
      key: 'page-settings',
      tab: 'settings',
      label: 'Page & Contact Settings',
      icon: Settings,
      bgClass: 'bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white',
      hoverClass: 'hover:bg-slate-50 hover:text-slate-900',
      chevronClass: 'group-hover:text-slate-600',
    });
  }

  return (
    <div ref={menuRef} className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-50">
      {isOpen && (
        <div className="absolute bottom-16 right-0 bg-white rounded-3xl shadow-2xl border border-slate-200/90 p-2.5 w-[calc(100vw-2rem)] sm:w-72 max-w-xs space-y-1.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md z-50">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                  isCreator ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {enabledIds.includes('storefront') ? (
                  <Store className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider block text-slate-500 truncate">
                  {primaryMeta?.shortTag || (isCreator ? 'Creator' : 'Page')} Quick Actions
                </span>
                <span className="text-xs font-bold text-slate-900 block truncate">
                  {business.name}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1 max-h-72 overflow-y-auto p-0.5">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.key}
                  type="button"
                  onClick={() => handleAction(() => onSelectTab(action.tab))}
                  className={`w-full px-3 py-2 text-xs font-bold text-slate-700 rounded-xl transition flex items-center justify-between group cursor-pointer ${action.hoverClass}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`p-1.5 rounded-lg transition shrink-0 ${action.bgClass}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="truncate">{action.label}</span>
                  </div>
                  <ChevronRight className={`w-3.5 h-3.5 text-slate-300 shrink-0 ${action.chevronClass}`} />
                </button>
              );
            })}

            {onOpenStorefront && (
              <button
                type="button"
                onClick={() => handleAction(onOpenStorefront)}
                className="w-full px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50/80 rounded-xl transition flex items-center justify-between group cursor-pointer border-t border-slate-100 pt-2"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                  <span>Open Live {primaryMeta?.shortTag || 'Page'}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer shadow-xl border-2 border-white relative group ${
          isCreator
            ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-600/35 ring-4 ring-indigo-500/20'
            : 'bg-gradient-to-tr from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/35 ring-4 ring-emerald-500/20'
        }`}
        title={`${business.name} — Quick Actions`}
        aria-label="Quick Actions"
      >
        {displayImage ? (
          <img
            src={displayImage}
            alt={business.name}
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="font-heading font-black text-sm text-white tracking-wider">
            {initials}
          </span>
        )}

        <div
          className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-white text-[9px] shadow-sm ${
            isCreator ? 'bg-purple-600' : 'bg-emerald-600'
          }`}
        >
          {isCreator ? <Sparkles className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
        </div>
      </button>
    </div>
  );
};
