import type { DashboardTab } from '../components/dashboard/Sidebar';

const prefetched = new Set<string>();

const TAB_IMPORTERS: Partial<Record<DashboardTab, () => Promise<unknown>>> = {
  overview: () => import('../components/dashboard/DashboardOverview'),
  catalog: () => import('../components/dashboard/CatalogManager'),
  orders: () => import('../components/dashboard/OrderManager'),
  biolink: () => import('../components/biolink/BioProfileManager'),
  analytics: () => import('../components/dashboard/AnalyticsView'),
  portfolio: () => import('../components/dashboard/PortfolioManager'),
  offers: () => import('../components/dashboard/OffersManager'),
  modules: () => import('../components/dashboard/ModuleManager'),
  settings: () => import('../components/dashboard/StoreSettings'),
  categories: () => import('../components/dashboard/CategoryManager'),
  bookings: () => import('../components/dashboard/BookingManager'),
  customers: () => import('../components/dashboard/CustomerManager'),
  reviews: () => import('../components/dashboard/ReviewsManager'),
  payments: () => import('../components/dashboard/StorePaymentsManager'),
  notifications: () => import('../components/dashboard/NotificationHistoryView'),
  share: () => import('../components/common/DigitalCardPreview'),
  events: () => import('../components/dashboard/EventManager'),
  quotes: () => import('../components/dashboard/CustomQuoteManager'),
  recommendations: () => import('../components/dashboard/AffiliateManager'),
  stamp_card: () => import('../components/dashboard/StampCardManager'),
  counter_hub: () => import('../components/dashboard/CounterHubManager'),
  reel_finder: () => import('../components/dashboard/ReelFinderManager'),
  vip_club: () => import('../components/dashboard/VipClubManager'),
  membership_passes: () => import('../components/dashboard/MembershipPassManager'),
  custom_forms: () => import('../components/dashboard/CustomFormManager'),
  rate_card: () => import('../components/dashboard/RateCardManager'),
  agency: () => import('../components/dashboard/AgencyManager'),
};

export function prefetchTabChunk(tab: DashboardTab): void {
  if (prefetched.has(tab)) return;
  const loader = TAB_IMPORTERS[tab];
  if (!loader) return;
  prefetched.add(tab);
  loader().catch(() => {
    prefetched.delete(tab);
  });
}

let didScheduleIdlePrefetch = false;

export function scheduleIdleDashboardPrefetch(isCreator: boolean): void {
  if (didScheduleIdlePrefetch || typeof window === 'undefined') return;
  didScheduleIdlePrefetch = true;

  const priorityTabs: DashboardTab[] = isCreator
    ? ['biolink', 'analytics', 'portfolio', 'offers', 'modules', 'settings']
    : ['offers', 'analytics', 'categories', 'customers', 'modules', 'settings'];

  const run = () => {
    priorityTabs.forEach((tab, idx) => {
      setTimeout(() => {
        prefetchTabChunk(tab);
      }, idx * 120);
    });
  };

  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 400);
  }
}
