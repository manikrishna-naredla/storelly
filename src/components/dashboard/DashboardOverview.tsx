import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useLanguage } from '../../context/LanguageContext';
import {
  ShoppingBag,
  IndianRupee,
  DollarSign,
  CalendarCheck,
  Users,
  Eye,
  TrendingUp,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Plus,
  ArrowRight,
  Package,
  Layers,
  Sparkles,
  MessageCircle,
  Clock,
  QrCode,
  Store,
  Briefcase,
  Link as LinkIcon,
  FileText,
  Star,
  Ticket,
  BarChart3,
  CheckCircle2,
  Download,
  Printer,
  Globe,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BusinessProfile, AnalyticsSummary, CreatorAnalyticsSummary, Order, Booking } from '../../types';
import { getStorefrontUrl, getCanonicalPageBeeUrl, getAnalyticsSummary, getCreatorAnalyticsSummary, getOrders } from '../../services/firebaseService';
import { BUSINESS_TYPES } from '../../services/businessConfig';
import { DashboardTab } from './Sidebar';
import { SafeImage } from '../common/SafeImage';
import { isCreatorProfile, getPrimaryPublicUrl } from '../../utils/profileHelper';
import { getEnabledCreatorModules, isCreatorModuleEnabled } from '../../utils/creatorModuleManager';
import { VendorTrustShareModal } from '../common/VendorTrustShareModal';
import { SpecializedTemplateEditor } from './SpecializedTemplateEditor';
import { PublicPageModuleController } from './PublicPageModuleController';
import { getIntentMetadata, resolveEnabledModuleIds } from '../../utils/intentRouting';
import { resolvePreviewableHref } from '../../utils/branding';

interface DashboardOverviewProps {
  business: BusinessProfile;
  setActiveTab: (tab: DashboardTab) => void;
  onOpenStorefront: () => void;
  onOpenShareModal: () => void;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
  onOpenAddTools?: () => void;
  initialSectionTab?: 'content' | 'theme' | 'qr';
}

interface WeeklyTrendItem {
  day: string;
  dateStr: string;
  totalOrders: number;
  completedOrders: number;
  completionRate: number;
  revenue: number;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = (props) => {
  if (props.business?.specializedTemplate) {
    return (
      <SpecializedTemplateEditor
        business={props.business}
        setActiveTab={props.setActiveTab}
        onOpenStorefront={props.onOpenStorefront}
        onBusinessUpdated={props.onBusinessUpdated}
        initialSectionTab={props.initialSectionTab}
      />
    );
  }
  return <StandardDashboardOverview {...props} />;
};

const OVERVIEW_CACHE_PREFIX = 'pagebee_overview_cache_v1_';

interface CachedOverviewPayload {
  summary: AnalyticsSummary | null;
  creatorSummary: CreatorAnalyticsSummary | null;
  weeklyTrends: WeeklyTrendItem[];
  timestamp: number;
}

function readOverviewCache(businessId: string): CachedOverviewPayload | null {
  if (!businessId) return null;
  try {
    const raw = localStorage.getItem(`${OVERVIEW_CACHE_PREFIX}${businessId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CachedOverviewPayload;
  } catch {
    return null;
  }
}

function writeOverviewCache(businessId: string, payload: Omit<CachedOverviewPayload, 'timestamp'>) {
  if (!businessId) return;
  try {
    localStorage.setItem(
      `${OVERVIEW_CACHE_PREFIX}${businessId}`,
      JSON.stringify({ ...payload, timestamp: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

const StandardDashboardOverview: React.FC<DashboardOverviewProps> = ({
  business,
  setActiveTab,
  onOpenStorefront,
  onOpenShareModal,
  onBusinessUpdated,
  onOpenAddTools,
}) => {
  const { t } = useLanguage();
  const initialCache = readOverviewCache(business.id);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(() => initialCache?.summary ?? null);
  const [creatorSummary, setCreatorSummary] = useState<CreatorAnalyticsSummary | null>(
    () => initialCache?.creatorSummary ?? null
  );
  const [weeklyTrends, setWeeklyTrends] = useState<WeeklyTrendItem[]>(
    () => initialCache?.weeklyTrends ?? []
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCache);
  const [copied, setCopied] = useState(false);
  const [copiedUrlKey, setCopiedUrlKey] = useState<string | null>(null);
  const [cardQrUrl, setCardQrUrl] = useState<string>('');
  const [isTrustCardModalOpen, setIsTrustCardModalOpen] = useState(false);
  const [showPageModeDrawer, setShowPageModeDrawer] = useState<boolean>(
    () => resolveEnabledModuleIds(business).length > 1
  );

  useEffect(() => {
    setShowPageModeDrawer(resolveEnabledModuleIds(business).length > 1);
  }, [business.id]);

  const isCreator = isCreatorProfile(business);
  const enabledModuleIds = resolveEnabledModuleIds(business);
  const hasStorefront = enabledModuleIds.includes('storefront');
  const hasDigitalProducts = enabledModuleIds.includes('digital_products');
  const primaryModuleId =
    business.publicPageConfig?.selectedSingleModule ||
    enabledModuleIds[0] ||
    (isCreator ? 'bio' : 'storefront');
  const primaryModuleMeta = getIntentMetadata(primaryModuleId);

  const activeUrl = getCanonicalPageBeeUrl(business) || getStorefrontUrl(business);
  const primaryUrl = getPrimaryPublicUrl(business);
  const displayUrl = activeUrl.replace(/^https?:\/\//, '');
  const bizMeta = BUSINESS_TYPES[business.type] || BUSINESS_TYPES.retail;

  useEffect(() => {
    QRCode.toDataURL(activeUrl, {
      width: 280,
      margin: 1.5,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => setCardQrUrl(url))
      .catch((err) => console.error('Overview QR generation error:', err));
  }, [activeUrl]);

  useEffect(() => {
    let isMounted = true;
    const cached = readOverviewCache(business.id);
    if (cached) {
      setSummary(cached.summary ?? null);
      setCreatorSummary(cached.creatorSummary ?? null);
      setWeeklyTrends(cached.weeklyTrends ?? []);
      setIsLoading(false);
    } else {
      setSummary(null);
      setCreatorSummary(null);
      setWeeklyTrends([]);
      setIsLoading(true);
    }

    async function loadData() {
      try {
        if (isCreator) {
          const creatorData = await getCreatorAnalyticsSummary(business.id, '7d');
          if (isMounted) {
            setCreatorSummary(creatorData);
            setIsLoading(false);
            writeOverviewCache(business.id, {
              summary: null,
              creatorSummary: creatorData,
              weeklyTrends: [],
            });
          }
        } else if (hasStorefront || hasDigitalProducts) {
          const [summaryData, ordersData] = await Promise.all([
            getAnalyticsSummary(business.id),
            getOrders(business.id),
          ]);

          if (isMounted) {
            setSummary(summaryData);

            // Compute daily metrics for the last 7 days from vendor orders
            const now = new Date();
            const daysArr: WeeklyTrendItem[] = [];

            for (let i = 6; i >= 0; i--) {
              const d = new Date(now);
              d.setDate(now.getDate() - i);
              const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
              const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
              const dayName = d.toLocaleDateString(undefined, { weekday: 'short' });
              const dateFormatted = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

              const dayOrders = (ordersData || []).filter(
                (o) => o.createdAt >= startOfDay && o.createdAt <= endOfDay
              );
              const totalOrders = dayOrders.length;
              const completedOrders = dayOrders.filter(
                (o) => o.status === 'delivered' || o.status === 'confirmed'
              ).length;
              const completionRate =
                totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;
              const revenue = dayOrders
                .filter((o) => o.status !== 'cancelled' && o.paymentStatus !== 'refunded' && (o.paymentStatus === 'paid' || o.status === 'delivered' || o.status === 'confirmed'))
                .reduce((sum, o) => sum + (o.total || 0), 0);

              daysArr.push({
                day: dayName,
                dateStr: dateFormatted,
                totalOrders,
                completedOrders,
                completionRate,
                revenue,
              });
            }

            setWeeklyTrends(daysArr);
            setIsLoading(false);
            writeOverviewCache(business.id, {
              summary: summaryData,
              creatorSummary: null,
              weeklyTrends: daysArr,
            });
          }
        } else {
          const summaryData = await getAnalyticsSummary(business.id);
          if (isMounted) {
            setSummary(summaryData);
            setWeeklyTrends([]);
            setIsLoading(false);
            writeOverviewCache(business.id, {
              summary: summaryData,
              creatorSummary: null,
              weeklyTrends: [],
            });
          }
        }
      } catch (err) {
        console.error('Error loading dashboard analytics:', err);
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [business.id, isCreator, hasStorefront, hasDigitalProducts]);

  const weeklyTotalOrders = weeklyTrends.reduce((sum, item) => sum + item.totalOrders, 0);
  const weeklyCompletedOrders = weeklyTrends.reduce((sum, item) => sum + item.completedOrders, 0);
  const weeklyAvgCompletionRate =
    weeklyTotalOrders > 0
      ? Math.round((weeklyCompletedOrders / weeklyTotalOrders) * 100)
      : 0;
  const weeklyTotalRevenue = weeklyTrends.reduce((sum, item) => sum + item.revenue, 0);

  const handleCopyLink = (urlToCopy?: string, key?: string) => {
    const target = urlToCopy || activeUrl;
    navigator.clipboard.writeText(target);
    if (key) {
      setCopiedUrlKey(key);
      setTimeout(() => setCopiedUrlKey(null), 2000);
    } else {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenExternal = (urlToOpen?: string) => {
    window.open(resolvePreviewableHref(urlToOpen || activeUrl), '_blank');
  };

  const handleDownloadQr = () => {
    if (!cardQrUrl) return;
    const a = document.createElement('a');
    a.href = cardQrUrl;
    a.download = `${business.slug || 'store'}-qr-code.png`;
    a.click();
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      isCreator
        ? `✨ Check out my creative portfolio and digital shop at *${business.name}*:\n\n${activeUrl}\n\nTap to browse and connect directly!`
        : `👋 Check out our digital catalog and order directly on WhatsApp from *${business.name}*:\n\n${activeUrl}\n\nTap to browse products, offers, and place instant orders!`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* =========================================================================
          TOP BANNER: BRAND / PROFILE HERO & DIGITAL STORE LINK CENTER
         ========================================================================= */}
      <div
        className={`p-6 sm:p-7 rounded-[var(--r20)] relative overflow-hidden border shadow-[var(--shadow-sm)] ${
          isCreator
            ? 'bg-gradient-to-r from-purple-50/70 via-[var(--card)] to-purple-50/30 text-[var(--t1)] border-[var(--border)]'
            : 'bg-gradient-to-r from-[var(--g100)]/60 via-[var(--card)] to-[var(--g100)]/20 text-[var(--t1)] border-[var(--border)]'
        }`}
      >
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-[var(--r8)] shadow-[var(--shadow-xs)] flex items-center gap-1 text-white ${
                    isCreator ? 'bg-[var(--p500)] border border-purple-500' : 'bg-[var(--g600)] border border-[var(--g500)]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  {primaryModuleMeta ? `Live ${primaryModuleMeta.label} Page` : isCreator ? 'Live Creator Page' : 'Live Public Page'}
                </span>
                <span className={`text-xs font-bold ${isCreator ? 'text-[var(--p500)]' : 'text-[var(--g700)]'}`}>
                  {hasStorefront ? bizMeta.label : (primaryModuleMeta?.shortTag || business.tagline || 'Standalone Workspace')}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenStorefront}
                  title="Click to open live public page"
                  className={`w-12 h-12 rounded-[var(--r12)] bg-[var(--card)] border flex items-center justify-center shrink-0 shadow-[var(--shadow-xs)] transition group cursor-pointer overflow-hidden ${
                    isCreator
                      ? 'border-[var(--border)] hover:border-[var(--p500)]'
                      : 'border-[var(--border)] hover:border-[var(--g500)]'
                  }`}
                >
                  <SafeImage
                    fallbackType="avatar"
                    src={business.logo || business.profileImage || ''}
                    alt={business.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-[var(--r12)] group-hover:scale-110 transition duration-300"
                  />
                </button>

                <div
                  onClick={onOpenStorefront}
                  className="cursor-pointer group"
                  title="Click to open live public page"
                >
                  <h1 className={`text-xl sm:text-2xl font-black font-heading leading-tight text-[var(--t1)] transition flex items-center gap-2 ${
                    isCreator ? 'group-hover:text-[var(--p500)]' : 'group-hover:text-[var(--g700)]'
                  }`}>
                    <span>{business.name}</span>
                    <span className="text-xs font-normal text-[var(--t3)] hidden sm:inline">• Live Online</span>
                    <ExternalLink className={`w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition shrink-0 ${
                      isCreator ? 'text-[var(--p500)]' : 'text-[var(--g600)]'
                    }`} />
                  </h1>
                  <p className="text-xs text-[var(--t2)] line-clamp-1">
                    {business.tagline || business.description || primaryModuleMeta?.description || 'Direct public page on PageBee.in'}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Action Button Group */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => handleOpenExternal(activeUrl)}
                className="ds-btn-primary min-h-[44px] px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 shadow-[var(--shadow-xs)] cursor-pointer"
                title="Open live public page in a new browser tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Public Page ↗</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTrustCardModalOpen(true)}
                className="ds-btn-secondary min-h-[44px] px-3 py-2 text-xs font-bold shadow-[var(--shadow-xs)] flex items-center justify-center gap-1.5 cursor-pointer"
                title="Open and share rich WhatsApp card"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--g600)]" />
                <span>WhatsApp Card</span>
              </button>

              <button
                type="button"
                onClick={onOpenShareModal}
                className="ds-btn-secondary min-h-[44px] px-3 py-2 text-xs font-bold shadow-[var(--shadow-xs)] flex items-center justify-center gap-1.5 cursor-pointer"
                title="View and print QR code poster"
              >
                <QrCode className="w-3.5 h-3.5 text-[var(--g600)]" />
                <span>QR Code & Card</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyLink(activeUrl)}
                className="ds-btn-secondary min-h-[44px] px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 shadow-[var(--shadow-xs)] cursor-pointer"
                title="Copy public link"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Single Clean Canonical Public URL Bar */}
          <div className="pt-2 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs font-bold text-[var(--t1)] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[var(--g600)]" />
              <span>Your Single Clean Public Link:</span>
            </div>

            {/* URL Display & 1-Click Copy */}
            <div className="flex items-center gap-1.5 bg-[var(--card)] rounded-[var(--r12)] border border-[var(--border)] p-1 shadow-[var(--shadow-xs)] w-full sm:max-w-md min-h-[44px] min-w-0">
              <span className="w-2 h-2 rounded-full inline-block shrink-0 ml-1.5 bg-[var(--g500)]" />
              <input
                type="text"
                readOnly
                value={activeUrl}
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className="text-xs font-mono font-medium text-[var(--t1)] bg-transparent border-none focus:outline-none flex-1 min-w-0 truncate px-1 cursor-text"
              />
              <button
                type="button"
                onClick={() => handleCopyLink(activeUrl)}
                className="min-h-[36px] px-2.5 py-1 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] text-[var(--t1)] text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer border border-[var(--border)]"
                title="Copy URL to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--g600)]" />
                    <span className="text-[var(--g700)]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--t3)]" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleOpenExternal(activeUrl)}
                aria-label="Open in new tab"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1 rounded-[var(--r8)] bg-[var(--bg)] hover:bg-[var(--g100)] text-[var(--t2)] transition shrink-0 cursor-pointer border border-[var(--border)]"
                title="Open in new browser tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PUBLIC PAGE & BIO MODULES CHOOSER (Single Clean URL Control)
         ========================================================================= */}
      {onBusinessUpdated && (
        enabledModuleIds.length <= 1 && !business.specializedTemplate && !showPageModeDrawer ? (
          <div className="px-4 py-3 rounded-2xl bg-white border border-[var(--border)] shadow-[var(--shadow-xs)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EDF7F0] border border-[#CFE3D5] text-[#14532D] text-[11px] font-bold shrink-0">
                <Globe className="w-3.5 h-3.5" />
                Focused Mode
              </span>
              <span className="text-xs font-semibold text-[var(--t2)] truncate">
                <strong className="text-[var(--t1)]">{displayUrl}</strong> is showing strictly{' '}
                <strong className="text-[var(--g700)]">{primaryModuleMeta?.label || 'this module'}</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPageModeDrawer(true)}
              className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg)] hover:bg-[var(--g100)] border border-[var(--border)] text-[11px] font-bold text-[var(--t1)] transition cursor-pointer"
            >
              <span>Page Display Mode</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {enabledModuleIds.length <= 1 && !business.specializedTemplate && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowPageModeDrawer(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[var(--t2)] hover:text-[var(--t1)] bg-[var(--card)] border border-[var(--border)] cursor-pointer"
                >
                  <span>Collapse Display Mode</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <PublicPageModuleController
              business={business}
              onBusinessUpdated={onBusinessUpdated}
              onOpenAddTools={onOpenAddTools}
            />
          </div>
        )
      )}

      {/* =========================================================================
          MODULE-AWARE ANALYTICS METRIC CARDS
         ========================================================================= */}
      {isCreator ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider font-heading">
              Active Creator Module Metrics (Real-Time)
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 cursor-pointer"
            >
              <span>View Full Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Bio Link Card */}
            {isCreatorModuleEnabled(business, 'universal_links') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Bio Link</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-purple-100 text-purple-600">
                    <LinkIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.bioLink.views ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">views</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Clicks: <strong className="text-[var(--t1)]">{creatorSummary?.bioLink.clicks ?? 0}</strong></span>
                  <span>CTR: <strong className="text-purple-600">{creatorSummary?.bioLink.ctr ?? 0}%</strong></span>
                </div>
              </div>
            )}

            {/* Portfolio Card */}
            {isCreatorModuleEnabled(business, 'work_portfolio') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Portfolio</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-indigo-100 text-indigo-600">
                    <Briefcase className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.portfolio.views ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">showcase views</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Projects: <strong className="text-[var(--t1)]">{creatorSummary?.portfolio.projectViews ?? 0}</strong></span>
                  <span>Enquiries: <strong className="text-indigo-600">{creatorSummary?.portfolio.enquiries ?? 0}</strong></span>
                </div>
              </div>
            )}

            {/* Digital Store Card */}
            {isCreatorModuleEnabled(business, 'digital_products') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Digital Store</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-emerald-100 text-emerald-600">
                    <Download className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.digitalStore.salesCount ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">sales</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Revenue: <strong className="text-emerald-700">{business.currencySymbol}{creatorSummary?.digitalStore.revenue ?? 0}</strong></span>
                  <span>Downloads: <strong className="text-[var(--t1)]">{creatorSummary?.digitalStore.downloadsCount ?? 0}</strong></span>
                </div>
              </div>
            )}

            {/* Consultations Card */}
            {isCreatorModuleEnabled(business, 'booking_appointments') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">1:1 Mentorship</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-blue-100 text-blue-600">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.consultations.totalBookings ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">bookings</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Completed: <strong className="text-blue-600">{creatorSummary?.consultations.completedBookings ?? 0}</strong></span>
                  <span>Pending: <strong className="text-amber-600">{creatorSummary?.consultations.pendingBookings ?? 0}</strong></span>
                </div>
              </div>
            )}

            {/* Events Card */}
            {isCreatorModuleEnabled(business, 'events_ticketing') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Events &amp; Tickets</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-amber-100 text-amber-700">
                    <Ticket className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.events.ticketsSold ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">tickets sold</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Events: <strong className="text-[var(--t1)]">{creatorSummary?.events.eventsCount ?? 0}</strong></span>
                  <span>Revenue: <strong className="text-amber-700">{business.currencySymbol}{creatorSummary?.events.revenue ?? 0}</strong></span>
                </div>
              </div>
            )}

            {/* Custom Quotes Card */}
            {isCreatorModuleEnabled(business, 'custom_quotes') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Custom Quotes</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-rose-100 text-rose-600">
                    <FileText className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.quotes.enquiriesCount ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">requests</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Accepted: <strong className="text-rose-600">{creatorSummary?.quotes.quotesAccepted ?? 0}</strong></span>
                  <span>Paid: <strong className="text-emerald-700">{business.currencySymbol}{creatorSummary?.quotes.revenue ?? 0}</strong></span>
                </div>
              </div>
            )}

            {/* Reviews Card */}
            {isCreatorModuleEnabled(business, 'reviews') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Testimonials</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-amber-100 text-amber-600">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : creatorSummary?.reviews.averageRating ? `${creatorSummary.reviews.averageRating} ★` : '0 ★'}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">avg rating</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Total: <strong className="text-[var(--t1)]">{creatorSummary?.reviews.total ?? 0}</strong></span>
                  <span>Published: <strong className="text-emerald-600">{creatorSummary?.reviews.published ?? 0}</strong></span>
                </div>
              </div>
            )}

            {/* Affiliate Card */}
            {isCreatorModuleEnabled(business, 'affiliate_products') && (
              <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">Affiliate &amp; Deals</span>
                  <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-teal-100 text-teal-700">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                    {isLoading ? '...' : (creatorSummary?.affiliate.outboundClicks ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[var(--t2)] font-medium">referral clicks</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--t2)] pt-1 border-t border-[var(--border)]">
                  <span>Impressions: <strong className="text-[var(--t1)]">{creatorSummary?.affiliate.impressions ?? 0}</strong></span>
                  <span>CTR: <strong className="text-teal-600">{creatorSummary?.affiliate.ctr ?? 0}%</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : hasStorefront ? (
        /* Storefront Metric Cards */
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                {t('dashboard.totalOrders')}
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-[var(--g100)] text-[var(--g600)]">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                {isLoading ? '...' : summary?.totalOrders ?? 0}
              </span>
              <span className="text-[11px] text-[var(--t2)] font-medium">processed</span>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                Direct Revenue
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                {business.currencySymbol === '$' ? <DollarSign className="w-4 h-4" /> : <IndianRupee className="w-4 h-4" />}
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                {isLoading ? '...' : `${business.currencySymbol}${(summary?.totalRevenue ?? 0).toLocaleString()}`}
              </span>
              <span className="text-[11px] text-[var(--t2)] font-medium">gross</span>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                Customers
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                {isLoading ? '...' : summary?.totalCustomers ?? 0}
              </span>
              <span className="text-[11px] text-[var(--t2)] font-medium">in CRM</span>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                {bizMeta.itemPlural}
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                {isLoading ? '...' : summary?.totalProducts ?? 0}
              </span>
              <span className="text-[11px] text-[var(--t2)] font-medium">listed</span>
            </div>
          </div>
        </div>
      ) : (
        /* Standalone Non-Store Page Metric Cards (strictly scoped to enabled modules) */
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                Primary Page Module
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] flex items-center justify-center bg-[var(--g100)] text-[var(--g600)]">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[var(--t1)] font-heading truncate">
              {primaryModuleMeta?.label || 'Standalone Page'}
            </div>
            <p className="text-[11px] text-[var(--t2)] truncate">
              {enabledModuleIds.length} active {enabledModuleIds.length === 1 ? 'module' : 'modules'} enabled
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                Leads &amp; Contacts
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-[var(--t1)] font-heading tabular-nums">
                {isLoading ? '...' : summary?.totalCustomers ?? 0}
              </span>
              <span className="text-[11px] text-[var(--t2)] font-medium">saved leads</span>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider">
                Live Public URL
              </span>
              <div className="w-8 h-8 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                <Globe className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xs font-mono font-bold text-[var(--g700)] truncate pt-1">
              {displayUrl}
            </div>
            <p className="text-[11px] text-[var(--t2)]">
              Top-level standalone page
            </p>
          </div>
        </div>
      )}

      {/* Analytics & Trends */}

      {/* =========================================================================
          RECHARTS: CREATOR ENGAGEMENT OR STOREFRONT ORDER FULFILLMENT CHART ONLY
         ========================================================================= */}
      {(isCreator || hasStorefront) && (
      <div className="p-5 sm:p-6 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-[var(--r8)] ${isCreator ? 'bg-purple-100 text-purple-600' : 'bg-[var(--g100)] text-[var(--g600)]'}`}>
                <BarChart3 className="w-4 h-4" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--t1)] font-heading">
                {isCreator ? 'Weekly Profile Traffic, Clicks & Conversions' : 'Weekly Order Volume & Fulfillment Rate'}
              </h3>
            </div>
            <p className="text-xs text-[var(--t2)]">
              {isCreator
                ? `7-day visitor engagement, link clicks, and bookings computed from live analytics events for ${business.name}.`
                : `7-day order fulfillment velocity and delivery percentage for ${business.name}.`}
            </p>
          </div>

          {/* Quick Metrics Badges */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {isCreator ? (
              <>
                <div className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-[var(--r8)] bg-[var(--bg)] border border-[var(--border)] text-center">
                  <span className="text-[9px] sm:text-[10px] text-[var(--t3)] font-bold uppercase block truncate">7D Views</span>
                  <span className="text-[11px] sm:text-xs font-extrabold text-[var(--t1)] truncate block">
                    {creatorSummary?.totalViews ?? 0}
                  </span>
                </div>
                <div className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-[var(--r8)] border text-center bg-purple-50 border-purple-200 text-purple-800">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase block opacity-75 truncate">7D Clicks</span>
                  <span className="text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 truncate">
                    {creatorSummary?.totalClicks ?? 0}
                  </span>
                </div>
                <div className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-[var(--r8)] bg-[var(--bg)] border border-[var(--border)] text-center">
                  <span className="text-[9px] sm:text-[10px] text-[var(--t3)] font-bold uppercase block truncate">7D Revenue</span>
                  <span className="text-[11px] sm:text-xs font-extrabold text-[var(--t1)] truncate block">
                    {business.currencySymbol}{creatorSummary?.totalRevenue ?? 0}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-[var(--r8)] bg-[var(--bg)] border border-[var(--border)] text-center">
                  <span className="text-[9px] sm:text-[10px] text-[var(--t3)] font-bold uppercase block truncate">Weekly Vol</span>
                  <span className="text-[11px] sm:text-xs font-extrabold text-[var(--t1)] truncate block">{weeklyTotalOrders}</span>
                </div>
                <div className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-[var(--r8)] border text-center bg-[var(--g100)] border-[var(--g200)] text-[var(--g700)]">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase block opacity-75 truncate">Completion</span>
                  <span className="text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-0.5 truncate">
                    <CheckCircle2 className="w-3 h-3 text-[var(--g600)] shrink-0" />
                    {weeklyAvgCompletionRate}%
                  </span>
                </div>
                <div className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-[var(--r8)] bg-[var(--bg)] border border-[var(--border)] text-center">
                  <span className="text-[9px] sm:text-[10px] text-[var(--t3)] font-bold uppercase block truncate">Revenue</span>
                  <span className="text-[11px] sm:text-xs font-extrabold text-[var(--t1)] truncate block">
                    {business.currencySymbol}{weeklyTotalRevenue.toLocaleString()}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Chart View */}
        <div className="w-full h-64 sm:h-72">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-[#F6FAF7] rounded-2xl">
              <div className="w-6 h-6 rounded-full border-2 border-[#DCE8DF] border-t-[#14532D] animate-spin" />
            </div>
          ) : isCreator ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={creatorSummary?.dailyTrends || []}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="day"
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#94a3b8"
                  fontSize={10}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#8b5cf6"
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900/95 backdrop-blur-xs text-white p-3 rounded-2xl shadow-xl border border-slate-800 text-xs space-y-1.5 z-50 min-w-[170px]">
                          <div className="font-bold text-slate-200 border-b border-slate-800 pb-1 flex justify-between">
                            <span>{label}</span>
                            <span className="text-[10px] text-slate-400">{data.dateStr}</span>
                          </div>
                          <div className="flex justify-between text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                              Views:
                            </span>
                            <span className="font-bold text-white">{data.views}</span>
                          </div>
                          <div className="flex justify-between text-purple-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                              Clicks:
                            </span>
                            <span className="font-bold">{data.clicks}</span>
                          </div>
                          <div className="flex justify-between text-emerald-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                              Conversions:
                            </span>
                            <span className="font-bold">{data.conversions}</span>
                          </div>
                          {data.revenue > 0 && (
                            <div className="flex justify-between text-amber-300 pt-1 border-t border-slate-800 text-[11px]">
                              <span>Day Revenue:</span>
                              <span className="font-bold">{business.currencySymbol}{data.revenue}</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '12px', fontSize: '11px' }}
                  iconType="circle"
                  iconSize={8}
                />
                <Bar
                  yAxisId="left"
                  dataKey="views"
                  name="Page & Content Views"
                  fill="#818cf8"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
                <Bar
                  yAxisId="left"
                  dataKey="clicks"
                  name="Link & Outbound Clicks"
                  fill="#8b5cf6"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="conversions"
                  name="Conversions / Bookings"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10b981', strokeWidth: 1, stroke: '#ffffff' }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={weeklyTrends}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="day"
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#94a3b8"
                  fontSize={10}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#818cf8"
                  fontSize={11}
                  domain={[0, 100]}
                  unit="%"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as WeeklyTrendItem;
                      return (
                        <div className="bg-slate-900/95 backdrop-blur-xs text-white p-3 rounded-2xl shadow-xl border border-slate-800 text-xs space-y-1.5 z-50 min-w-[170px]">
                          <div className="font-bold text-slate-200 border-b border-slate-800 pb-1 flex justify-between">
                            <span>{label}</span>
                            <span className="text-[10px] text-slate-400">{data.dateStr}</span>
                          </div>
                          <div className="flex justify-between text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                              Total Orders:
                            </span>
                            <span className="font-bold text-white">{data.totalOrders}</span>
                          </div>
                          <div className="flex justify-between text-emerald-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                              Completed:
                            </span>
                            <span className="font-bold">{data.completedOrders}</span>
                          </div>
                          <div className="flex justify-between text-indigo-300">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                              Completion Rate:
                            </span>
                            <span className="font-bold">{data.completionRate}%</span>
                          </div>
                          {data.revenue > 0 && (
                            <div className="flex justify-between text-amber-300 pt-1 border-t border-slate-800 text-[11px]">
                              <span>Day Revenue:</span>
                              <span className="font-bold">{business.currencySymbol}{data.revenue}</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '12px', fontSize: '11px' }}
                  iconType="circle"
                  iconSize={8}
                />
                <Bar
                  yAxisId="left"
                  dataKey="totalOrders"
                  name="Total Orders"
                  fill="#94a3b8"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
                <Bar
                  yAxisId="left"
                  dataKey="completedOrders"
                  name="Completed Orders"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  barSize={18}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="completionRate"
                  name="Completion Rate (%)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10b981', strokeWidth: 1, stroke: '#ffffff' }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
      )}

      {/* =========================================================================
          QUICK OPERATIONS & RECENT ACTIVITY
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Action Hub */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Action Buttons strictly matching enabled modules */}
          <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)]">
            <h3 className="text-xs font-bold text-[var(--t3)] uppercase tracking-wider mb-3">
              Active Tools &amp; Shortcuts
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {resolveEnabledModuleIds(business).map((modId) => {
                const meta = getIntentMetadata(modId);
                if (!meta) return null;
                return (
                  <button
                    key={modId}
                    type="button"
                    onClick={() => setActiveTab(meta.tab)}
                    className="p-3 rounded-[var(--r12)] bg-[var(--bg)] hover:bg-[var(--g100)] hover:border-[var(--g300)] border border-[var(--border)] text-left transition flex flex-col justify-between gap-2 group cursor-pointer shadow-[var(--shadow-xs)]"
                  >
                    <div className="w-7 h-7 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g700)] flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--t1)] group-hover:text-[var(--g700)] truncate">
                        {meta.sidebarLabel}
                      </div>
                      <div className="text-[10px] text-[var(--t3)] truncate">
                        {meta.shortTag}
                      </div>
                    </div>
                  </button>
                );
              })}

              {resolveEnabledModuleIds(business).includes('storefront') && (
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="p-3 rounded-[var(--r12)] bg-[var(--bg)] hover:bg-[var(--g100)] hover:border-[var(--g300)] border border-[var(--border)] text-left transition flex flex-col justify-between gap-2 group cursor-pointer shadow-[var(--shadow-xs)]"
                >
                  <div className="w-7 h-7 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--t1)] group-hover:text-[var(--g700)]">
                      Orders
                    </div>
                    <div className="text-[10px] text-[var(--t3)]">Status &amp; dispatch</div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className="p-3 rounded-[var(--r12)] bg-[var(--bg)] hover:bg-[var(--g100)] hover:border-[var(--g300)] border border-[var(--border)] text-left transition flex flex-col justify-between gap-2 group cursor-pointer shadow-[var(--shadow-xs)]"
              >
                <div className="w-7 h-7 rounded-[var(--r8)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[var(--t1)] group-hover:text-[var(--g700)]">
                    Leads &amp; Enquiries
                  </div>
                  <div className="text-[10px] text-[var(--t3)]">Unified contacts</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onOpenAddTools) {
                    onOpenAddTools();
                  } else {
                    setActiveTab('modules');
                  }
                }}
                className="p-3 rounded-[var(--r12)] bg-[var(--bg)] hover:bg-[var(--g100)] hover:border-[var(--g300)] border border-dashed border-[var(--border)] text-left transition flex flex-col justify-between gap-2 group cursor-pointer shadow-[var(--shadow-xs)]"
              >
                <div className="w-7 h-7 rounded-[var(--r8)] bg-[#EDF7F0] text-[#14532D] flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#14532D]">
                    + Add More Tools
                  </div>
                  <div className="text-[10px] text-[var(--t3)]">Enable optional tools</div>
                </div>
              </button>
            </div>
          </div>

          {/* Recent Orders (Storefront / Digital Products ONLY) */}
          {(hasStorefront || hasDigitalProducts) && (
          <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isCreator ? (
                  <Sparkles className="w-4 h-4 text-[var(--p500)]" />
                ) : (
                  <ShoppingBag className="w-4 h-4 text-[var(--g600)]" />
                )}
                <h3 className="text-xs font-bold text-[var(--t1)] uppercase tracking-wider font-heading">
                  {isCreator ? 'Recent Digital Orders' : 'Recent Orders'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  isCreator ? 'text-[var(--p500)] hover:text-purple-700' : 'text-[var(--g600)] hover:text-[var(--g700)]'
                }`}
              >
                <span>{t('dashboard.viewAll')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isLoading ? (
              <div className="space-y-2 py-4">
                <div className="h-10 bg-[var(--bg)] rounded-[var(--r8)] animate-pulse" />
                <div className="h-10 bg-[var(--bg)] rounded-[var(--r8)] animate-pulse" />
              </div>
            ) : summary?.recentOrders && summary.recentOrders.length > 0 ? (
              <div className="divide-y divide-[var(--border)]">
                {summary.recentOrders.map((order) => (
                  <div key={order.id} className="py-3 flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--t1)]">{order.orderNumber}</span>
                        <span
                          className={`px-2 py-0.5 rounded-[var(--r4)] text-[10px] font-bold uppercase ${
                            order.status === 'delivered'
                              ? 'bg-[var(--g100)] text-[var(--g700)] border border-[var(--g200)]'
                              : order.status === 'cancelled'
                              ? 'bg-[var(--r100)] text-[var(--r500)]'
                              : 'bg-[var(--y100)] text-amber-800 border border-amber-200'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="text-[var(--t2)]">
                        {order.customerName} • {order.items.length} items
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-[var(--t1)]">
                        {business.currencySymbol}{order.total}
                      </div>
                      <div className="text-[10px] text-[var(--t3)]">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center bg-[var(--bg)] rounded-[var(--r12)] border border-dashed border-[var(--border)]">
                <ShoppingBag className="w-8 h-8 text-[var(--t3)] mx-auto mb-2" />
                <p className="text-xs font-semibold text-[var(--t1)]">
                  No orders received yet
                </p>
                <p className="text-[11px] text-[var(--t3)] mt-0.5">
                  Share your link on WhatsApp or Instagram to reach your audience!
                </p>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Right 1 Col: Public Page QR & Link Card */}
        <div className="space-y-4">
          <div className="p-5 rounded-[var(--r16)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-xs)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[var(--t1)] uppercase tracking-wider flex items-center gap-1.5 font-heading">
                <QrCode className={`w-4 h-4 ${isCreator ? 'text-[var(--p500)]' : 'text-[var(--g600)]'}`} />
                Page QR &amp; Link Card
              </h3>
            </div>

            <div className="p-4 bg-[var(--bg)] rounded-[var(--r12)] border border-[var(--border)] text-center space-y-3">
              {/* QR Code Scannable Canvas/Image Preview */}
              <div className="relative mx-auto w-36 h-36 bg-[var(--card)] p-2 rounded-[var(--r12)] border border-[var(--border)] shadow-[var(--shadow-xs)] flex items-center justify-center group">
                {cardQrUrl ? (
                  <img
                    src={cardQrUrl}
                    alt="Live Public Page QR Code"
                    className="w-full h-full object-contain rounded-[var(--r8)]"
                  />
                ) : (
                  <div className="w-full h-full bg-[var(--bg)] rounded-[var(--r8)] animate-pulse flex items-center justify-center text-[var(--t3)]">
                    <QrCode className="w-8 h-8" />
                  </div>
                )}
                <span className="absolute bottom-1 right-1 bg-[var(--card)]/95 text-[9px] font-bold text-[var(--t2)] px-1.5 py-0.5 rounded-[var(--r4)] shadow-[var(--shadow-xs)] border border-[var(--border)]">
                  Scan to Test
                </span>
              </div>

              <div>
                <button
                  type="button"
                  onClick={onOpenStorefront}
                  title="Click to open live public page"
                  className={`text-xs font-bold text-[var(--t1)] transition truncate max-w-full inline-flex items-center gap-1 cursor-pointer ${
                    isCreator ? 'hover:text-[var(--p500)]' : 'hover:text-[var(--g700)]'
                  }`}
                >
                  <span className="truncate">{business.name}</span>
                  <ExternalLink className={`w-3 h-3 text-[var(--t3)] shrink-0 ${
                    isCreator ? 'hover:text-[var(--p500)]' : 'hover:text-[var(--g600)]'
                  }`} />
                </button>
                <p className={`text-[10px] font-medium ${isCreator ? 'text-[var(--p500)]' : 'text-[var(--g700)]'}`}>
                  {primaryModuleMeta?.shortTag || bizMeta.label} • Live Page
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="py-2 px-2.5 bg-[var(--card)] hover:bg-[var(--bg)] active:bg-[var(--g100)] border border-[var(--border)] rounded-[var(--r8)] text-[var(--t1)] text-[11px] font-bold shadow-[var(--shadow-xs)] transition flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Download PNG QR Code image for print/stickers"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--t2)]" />
                  <span>Download QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenExternal(activeUrl)}
                  className={`py-2 px-2.5 text-white text-[11px] font-bold rounded-[var(--r8)] shadow-[var(--shadow-xs)] transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    isCreator ? 'bg-[var(--p500)] hover:bg-purple-700' : 'bg-[var(--g600)] hover:bg-[var(--g700)]'
                  }`}
                  title="Open live public page in new browser tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Page ↗</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsTrustCardModalOpen(true)}
                className="w-full ds-btn-primary py-2.5 px-3 text-xs font-bold shadow-[var(--shadow-xs)] transition flex items-center justify-center gap-1.5 cursor-pointer mb-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>WhatsApp Rich Card</span>
              </button>

              <button
                type="button"
                onClick={onOpenShareModal}
                className="w-full ds-btn-secondary py-2 px-3 font-bold text-xs shadow-[var(--shadow-xs)] transition flex items-center justify-center gap-1.5 cursor-pointer mb-2"
              >
                <Share2 className="w-3.5 h-3.5 text-[var(--g600)]" />
                <span>Full Digital Card &amp; Poster</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('agency')}
                className="w-full py-2 px-3 rounded-xl bg-[#F6FAF7] hover:bg-emerald-50 border border-[#CFE3D5] text-[#14532D] font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>All Pages &amp; Print QR</span>
              </button>
            </div>

            {/* Platform Feature Tips */}
            <div className="space-y-2 pt-2 border-t border-[var(--border)] text-xs text-[var(--t2)]">
              <p className="font-bold text-[var(--t1)]">
                {isCreator
                  ? 'Creator Advantage:'
                  : hasStorefront
                  ? 'The PageBee.in Advantage:'
                  : `${primaryModuleMeta?.shortTag || 'PageBee.in'} Advantage:`}
              </p>
              <ul className="space-y-1.5 text-[11px] text-[var(--t2)]">
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold ${isCreator ? 'text-[var(--p500)]' : 'text-[var(--g600)]'}`}>1.</span>
                  <span>
                    {isCreator
                      ? 'Put your portfolio or bio link in your Instagram & WhatsApp bio.'
                      : 'Customer receives your direct link via WhatsApp or scans QR.'}
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold ${isCreator ? 'text-[var(--p500)]' : 'text-[var(--g600)]'}`}>2.</span>
                  <span>
                    {isCreator
                      ? 'Clients explore your case studies & services with zero login required.'
                      : hasStorefront
                      ? 'Instant store opens without app installation or login.'
                      : `Visitors open your ${primaryModuleMeta?.label || 'page'} cleanly without app install or login.`}
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold ${isCreator ? 'text-[var(--p500)]' : 'text-[var(--g600)]'}`}>3.</span>
                  <span>
                    {isCreator
                      ? 'Direct WhatsApp inquiries, consultations, and digital sales come straight to you.'
                      : hasStorefront
                      ? 'Customer orders & you receive notification directly.'
                      : 'Every visitor interaction syncs straight into your dashboard & Leads CRM.'}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {isTrustCardModalOpen && (
        <VendorTrustShareModal
          isOpen={isTrustCardModalOpen}
          onClose={() => setIsTrustCardModalOpen(false)}
          business={business}
          onOpenStore={onOpenStorefront}
        />
      )}
    </div>
  );
};
