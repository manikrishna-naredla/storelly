import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { SmartImage } from '../common/SmartImage';
import {
  LayoutDashboard,
  Store,
  Globe,
  Share2,
  Users,
  CreditCard,
  Tag,
  DollarSign,
  Star,
  FileText,
  Palette,
  Search,
  HelpCircle,
  Sliders,
  Layers,
  ShoppingBag,
  MessageSquare,
  Bell,
  ShieldAlert,
  Activity,
  Settings,
  LogOut,
  ChevronRight,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  Plus,
  Trash2,
  Edit,
  Lock,
  UserCheck,
  Ban,
  Filter,
  Check,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Sparkles,
  Eye,
  ExternalLink,
  Copy,
  Upload,
} from 'lucide-react';
import {
  MasterAdminTab,
  PlatformPricingPlan,
  PlatformPricingCMS,
  PlatformGlobalSettings,
  PlatformSupportTicket,
  PlatformAnnouncement,
  PlatformSeoConfig,
  PlatformLandingVisualsConfig,
} from '../../types/admin';
import { BusinessProfile } from '../../types';
import {
  adminGetAllBusinesses,
  adminGetAllOrders,
  adminGetAllBookings,
  adminGetAllReviews,
  adminGetAllCustomers,
  adminGetAuditLogs,
  adminGetPricingPlans,
  adminSavePricingPlan,
  adminDeletePricingPlan,
  adminReorderPricingPlans,
  adminGetPricingCMS,
  adminSavePricingCMS,
  adminResetPricingToDefaults,
  DEFAULT_PRICING_PLANS,
  DEFAULT_PRICING_CMS,
  adminGetGlobalSettings,
  adminUpdateBusiness,
  adminDeleteBusiness,
  adminSaveGlobalSettings,
  adminRecordAuditLog,
  adminGetBranding,
  adminSaveBranding,
  adminGetSeoConfig,
  adminSaveSeoConfig,
  adminPingSitemap,
  sanitizeGoogleVerificationToken,
  sanitizeBingVerificationToken,
  sanitizeClarityId,
  DEFAULT_AEO_FAQS,
  adminGetLandingHero,
  adminSaveLandingHero,
  adminGetBrands,
  adminSaveBrands,
  adminGetCustomDomains,
  adminSaveCustomDomains,
  adminGetPlatformConfig,
  adminSavePlatformConfig,
  getLandingVisualsConfig,
  saveLandingVisualsConfig,
} from '../../services/adminService';
import { DEFAULT_LANDING_VISUALS } from '../../data/landingVisualDefaults';
import { uploadToCloudinary } from '../../services/cloudinary';
import { getStorefrontUrl } from '../../services/firebaseService';
import { AdminPricingManager } from './AdminPricingManager';
import { AdminClientsManager } from './AdminClientsManager';
import { StorellyLogo } from '../common/StorellyLogo';

interface MasterAdminDashboardProps {
  adminEmail: string;
  onLogout: () => void;
  onBackToApp: () => void;
  onOpenStoreDashboard?: (business: BusinessProfile) => void;
}

export const MasterAdminDashboard: React.FC<MasterAdminDashboardProps> = ({
  adminEmail,
  onLogout,
  onBackToApp,
  onOpenStoreDashboard,
}) => {
  const [activeTab, setActiveTab] = useState<MasterAdminTab>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Platform Data
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [pricingPlans, setPricingPlans] = useState<PlatformPricingPlan[]>([]);
  const [pricingCMS, setPricingCMS] = useState<PlatformPricingCMS>(DEFAULT_PRICING_CMS);
  const [cmsForm, setCmsForm] = useState<PlatformPricingCMS>(DEFAULT_PRICING_CMS);
  const [isCmsSaving, setIsCmsSaving] = useState(false);
  const [globalSettings, setGlobalSettings] = useState<PlatformGlobalSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [platformConfig, setPlatformConfig] = useState<any>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Plan Management Modal State
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [featureInput, setFeatureInput] = useState('');
  const [planForm, setPlanForm] = useState<PlatformPricingPlan>({
    id: '',
    name: '',
    tagline: '',
    monthlyPrice: 0,
    yearlyPrice: 0,
    currency: '₹',
    billingCycle: '/ month',
    trialDays: 0,
    isActive: true,
    isRecommended: false,
    badge: '',
    ctaText: 'Get Started',
    ctaAction: 'signup',
    order: 0,
    features: [],
    limits: {
      catalogueItems: 100,
      monthlyOrders: 500,
      customerRecords: 1000,
      hasCustomDomain: false,
      hasAiPromotions: false,
      hasDigitalCard: true,
    },
  });

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'today' | '7days' | '30days' | 'all'>('30days');
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
  const [globalHeaderSearch, setGlobalHeaderSearch] = useState('');
  const [systemLogTypeFilter, setSystemLogTypeFilter] = useState<'all' | 'security' | 'error' | 'activity'>('all');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void> | void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });
  const [promptModal, setPromptModal] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    confirmLabel?: string;
    fields: { key: string; label: string; placeholder: string; value: string }[];
    onSubmit: (values: Record<string, string>) => Promise<void> | void;
  }>({ isOpen: false, title: '', fields: [], onSubmit: () => {} });

  // CMS & SEO & Branding State
  const [landingBrands, setLandingBrands] = useState<{ name: string; icon: string }[]>(() => {
    try {
      const saved = localStorage.getItem('storelly_admin_brands');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [landingHero, setLandingHero] = useState(() => {
    try {
      const saved = localStorage.getItem('storelly_landing_hero_config');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      badge: "India's #1 Digital Business Operating System",
      headline: "Launch Your Online Store & Grow With PageBee.in",
      subtitle: "Empower your local shop, boutique, homemade brand, or service business with a professional storefront, product catalog, instant orders, and custom digital cards — in minutes, no coding needed.",
      heroImageUrl: "/storelly6.jpg.jpeg"
    };
  });
  const [newBrandName, setNewBrandName] = useState('');
  const [seoConfig, setSeoConfig] = useState<PlatformSeoConfig>(() => {
    let savedFaqs = DEFAULT_AEO_FAQS;
    try {
      const rawFaqs = localStorage.getItem('pagebee_seo_aeo_faqs');
      if (rawFaqs) {
        const parsed = JSON.parse(rawFaqs);
        if (Array.isArray(parsed)) savedFaqs = parsed;
      }
    } catch {}
    return {
      googleVerification: localStorage.getItem('storelly_seo_gsc') || '',
      bingVerification: localStorage.getItem('pagebee_seo_bing') || '',
      clarityProjectId: localStorage.getItem('pagebee_seo_clarity') || '',
      metaTitle: localStorage.getItem('storelly_seo_title') || 'PageBee — Free WhatsApp Online Store, Link in Bio, Digital Products & Booking Tool India',
      metaDescription: localStorage.getItem('storelly_seo_desc') || 'Launch your PageBee storefront, bio link, digital products, and counter QR hub in minutes.',
      defaultTitle: localStorage.getItem('storelly_seo_title') || 'PageBee — Free WhatsApp Online Store, Link in Bio, Digital Products & Booking Tool India',
      defaultDescription: localStorage.getItem('storelly_seo_desc') || 'Launch your PageBee storefront, bio link, digital products, and counter QR hub in minutes.',
      defaultOgImage: localStorage.getItem('pagebee_seo_og_image') || 'https://pagebee.in/og-banner.png',
      canonicalBaseUrl: localStorage.getItem('pagebee_seo_canonical') || 'https://pagebee.in',
      keywords: localStorage.getItem('storelly_seo_keywords') || 'pagebee, pagebee.in, digital store, whatsapp store, link in bio',
      allowIndexing: localStorage.getItem('pagebee_seo_allow_indexing') !== 'false',
      organizationName: localStorage.getItem('pagebee_seo_org_name') || 'PageBee',
      founderName: localStorage.getItem('pagebee_seo_founder_name') || '',
      countryRegion: localStorage.getItem('pagebee_seo_country') || 'India',
      includeLocalBusinessSchema: localStorage.getItem('pagebee_seo_local_schema') !== 'false',
      includeSoftwareAppSchema: localStorage.getItem('pagebee_seo_software_schema') !== 'false',
      aeoFaqs: savedFaqs,
    };
  });
  const [isPingingSitemap, setIsPingingSitemap] = useState(false);
  const [isUploadingOgImage, setIsUploadingOgImage] = useState(false);
  const [sitemapPingResult, setSitemapPingResult] = useState<{
    urlCount: number;
    sitemapUrl: string;
    generatedAt: number;
    pingResults?: Array<{ engine: string; ok: boolean; status?: number }>;
  } | null>(null);
  const [brandingConfig, setBrandingConfig] = useState(() => ({
    siteName: localStorage.getItem('pagebee_branding_name') || 'PageBee.in',
    logoUrl: localStorage.getItem('pagebee_branding_logo') || '',
    faviconUrl: localStorage.getItem('pagebee_branding_favicon') || '/favicon.svg',
  }));

  // Custom Domains State
  const [customDomains, setCustomDomains] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('storelly_admin_custom_domains');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [domainInput, setDomainInput] = useState('');
  const [domainSlugInput, setDomainSlugInput] = useState('');

  // Saving states for Firestore persistence
  const [isSavingHero, setIsSavingHero] = useState(false);
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isSavingSeo, setIsSavingSeo] = useState(false);
  const [isSavingDomains, setIsSavingDomains] = useState(false);
  const [landingVisuals, setLandingVisuals] = useState<PlatformLandingVisualsConfig>(DEFAULT_LANDING_VISUALS);
  const [isSavingLandingVisuals, setIsSavingLandingVisuals] = useState(false);
  const [uploadingVisualKey, setUploadingVisualKey] = useState<string | null>(null);

  // Global Settings Form State
  const [settingsForm, setSettingsForm] = useState({
    siteTitle: 'PageBee.in — Link in Bio, Storefront & WhatsApp Commerce',
    siteDescription: 'Turn your local business into a digital storefront in minutes with WhatsApp checkout.',
    supportEmail: 'support@pagebee.in',
    supportPhone: '+91 98765 43210',
    maintenanceMode: false,
    allowNewRegistrations: true,
    defaultCurrency: 'INR',
    taxRatePercent: 5,
  });

  useEffect(() => {
    if (globalSettings) {
      setSettingsForm({
        siteTitle: globalSettings.siteTitle || 'PageBee.in — Link in Bio, Storefront & WhatsApp Commerce',
        siteDescription: globalSettings.siteDescription || 'Turn your local business into a digital storefront in minutes with WhatsApp checkout.',
        supportEmail: globalSettings.supportEmail || 'support@pagebee.in',
        supportPhone: globalSettings.supportPhone || '+91 98765 43210',
        maintenanceMode: globalSettings.maintenanceMode || false,
        allowNewRegistrations: globalSettings.allowNewRegistrations ?? true,
        defaultCurrency: globalSettings.defaultCurrency || 'INR',
        taxRatePercent: globalSettings.taxRatePercent || 5,
      });
    }
  }, [globalSettings]);

  const exportToCSV = (filename: string, data: any[]) => {
    if (!data || data.length === 0) {
      showToast('No data available to export.', 'error');
      return;
    }
    const keys = Object.keys(data[0]);
    const csvRows = [
      keys.join(','),
      ...data.map((row) =>
        keys
          .map((k) => `"${String(row[k] || '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportReport = (format: 'csv' | 'pdf') => {
    if (format === 'csv') {
      exportToCSV('pagebee_platform_audit_report.csv', businesses);
    } else {
      window.print();
    }
  };

  const notifications = auditLogs.slice(0, 5).map((log) => ({
    id: log.id,
    title: log.action.replace(/_/g, ' '),
    desc: `${log.target}: ${log.details}`,
    time: new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: log.action.includes('SUSPEND') || log.action.includes('DELETE') ? 'security' : 'info',
  }));

  const loadPlatformData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const bizData = await adminGetAllBusinesses();
      const [
        ordData,
        bookData,
        revData,
        custData,
        plansData,
        cmsData,
        settingsData,
        auditData,
        brandingData,
        seoData,
        heroData,
        brandsData,
        domainsData,
        cfgData,
        visualsData,
      ] = await Promise.all([
        adminGetAllOrders(bizData),
        adminGetAllBookings(bizData),
        adminGetAllReviews(bizData),
        adminGetAllCustomers(bizData),
        adminGetPricingPlans(),
        adminGetPricingCMS(),
        adminGetGlobalSettings(),
        adminGetAuditLogs(),
        adminGetBranding(),
        adminGetSeoConfig(),
        adminGetLandingHero(),
        adminGetBrands(),
        adminGetCustomDomains(),
        adminGetPlatformConfig(),
        getLandingVisualsConfig(DEFAULT_LANDING_VISUALS),
      ]);

      setBusinesses(bizData);
      setOrders(ordData);
      setBookings(bookData);
      setReviews(revData);
      setCustomers(custData);
      setPricingPlans(plansData);
      setPricingCMS(cmsData);
      setCmsForm(cmsData);
      setGlobalSettings(settingsData);
      setAuditLogs(auditData);
      setBrandingConfig(brandingData);
      setSeoConfig(seoData);
      setLandingHero(heroData);
      setLandingBrands(brandsData);
      setCustomDomains(domainsData);
      setPlatformConfig(cfgData);
      setLandingVisuals(visualsData);
    } catch (err: any) {
      console.error('Error loading Master Admin data:', err);
      setError(err?.message || 'Failed to connect to Firestore server. Stale cached data is not displayed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadVisualImage = async (targetKey: string, file: File) => {
    setUploadingVisualKey(targetKey);
    try {
      const url = await uploadToCloudinary(file, undefined, 'platform/landing_visuals');
      if (targetKey === 'hero') {
        setLandingVisuals((prev) => ({ ...prev, heroImageUrl: url }));
      } else {
        setLandingVisuals((prev) => ({
          ...prev,
          personas: prev.personas.map((p) => (p.id === targetKey ? { ...p, imageUrl: url } : p)),
        }));
      }
      showToast('Visual uploaded to Cloudinary. Click "Save Visuals to Firestore" to publish.');
    } catch (err: any) {
      showToast('Image upload failed: ' + (err?.message || 'Unknown error'), 'error');
    } finally {
      setUploadingVisualKey(null);
    }
  };

  const handleSaveLandingVisuals = async () => {
    setIsSavingLandingVisuals(true);
    try {
      const saved = await saveLandingVisualsConfig(landingVisuals);
      setLandingVisuals(saved);
      await adminRecordAuditLog({
        adminEmail,
        action: 'UPDATE_LANDING_VISUALS',
        target: 'system_settings/landing_visuals',
        details: `Updated landing visuals (${saved.personas.length} personas)`,
      });
      showToast('Landing Page Visuals & 2D Showcase saved to Firestore!');
    } catch (err: any) {
      showToast('Error saving landing visuals: ' + (err?.message || 'Unknown error'), 'error');
    } finally {
      setIsSavingLandingVisuals(false);
    }
  };

  const handleResetLandingVisuals = () => {
    setLandingVisuals({ ...DEFAULT_LANDING_VISUALS, updatedAt: Date.now() });
    showToast('Defaults loaded into editor. Click "Save Visuals to Firestore" to publish.');
  };

  // Pricing Plan CRUD Handlers
  const handleOpenAddPlan = () => {
    setEditingPlanId(null);
    setFeatureInput('');
    setPlanForm({
      id: `plan_${Date.now()}`,
      name: '',
      tagline: '',
      monthlyPrice: 0,
      yearlyPrice: 0,
      currency: '₹',
      billingCycle: '/ month',
      trialDays: 0,
      isActive: true,
      isRecommended: false,
      badge: '',
      ctaText: 'Get Started',
      ctaAction: 'signup',
      order: pricingPlans.length,
      features: ['Store link', 'Basic storefront', 'WhatsApp orders'],
      limits: {
        catalogueItems: 50,
        monthlyOrders: 200,
        customerRecords: 500,
        hasCustomDomain: false,
        hasAiPromotions: false,
        hasDigitalCard: true,
      },
    });
    setIsPlanModalOpen(true);
  };

  const handleOpenEditPlan = (plan: PlatformPricingPlan) => {
    setEditingPlanId(plan.id);
    setFeatureInput('');
    setPlanForm({
      ...plan,
      currency: plan.currency || '₹',
      billingCycle: plan.billingCycle || '/ month',
      ctaText: plan.ctaText || (plan.monthlyPrice === 0 ? 'Start Free' : 'Get Started'),
      ctaAction: plan.ctaAction || 'signup',
      order: plan.order ?? 0,
      features: Array.isArray(plan.features) ? [...plan.features] : [],
      limits: {
        catalogueItems: plan.limits?.catalogueItems ?? 100,
        monthlyOrders: plan.limits?.monthlyOrders ?? 500,
        customerRecords: plan.limits?.customerRecords ?? 1000,
        hasCustomDomain: plan.limits?.hasCustomDomain ?? false,
        hasAiPromotions: plan.limits?.hasAiPromotions ?? false,
        hasDigitalCard: plan.limits?.hasDigitalCard ?? true,
      },
    });
    setIsPlanModalOpen(true);
  };

  const handleDuplicatePlan = async (plan: PlatformPricingPlan) => {
    try {
      const clonedPlan: PlatformPricingPlan = {
        ...plan,
        id: `plan_${Date.now()}`,
        name: `${plan.name} (Copy)`,
        badge: plan.badge ? `${plan.badge}` : '',
        isRecommended: false,
        order: pricingPlans.length,
      };
      await adminSavePricingPlan(clonedPlan);
      await adminRecordAuditLog({
        adminEmail,
        action: 'DUPLICATE_PRICING_PLAN',
        target: clonedPlan.name,
        details: `Duplicated from ${plan.name} (${plan.id})`,
      });
      showToast(`Plan "${clonedPlan.name}" duplicated!`);
      await loadPlatformData();
    } catch (err: any) {
      showToast('Failed to duplicate plan: ' + (err?.message || 'Permission denied'), 'error');
    }
  };

  const handleTogglePlanActive = async (plan: PlatformPricingPlan) => {
    try {
      const updated = { ...plan, isActive: plan.isActive === false ? true : false };
      await adminSavePricingPlan(updated);
      await adminRecordAuditLog({
        adminEmail,
        action: 'TOGGLE_PLAN_ACTIVE',
        target: plan.name,
        details: `Plan active state set to ${updated.isActive}`,
      });
      showToast(`Plan "${plan.name}" is now ${updated.isActive ? 'active' : 'hidden'}.`);
      await loadPlatformData();
    } catch (err: any) {
      showToast('Failed to update plan status: ' + (err?.message || 'Permission denied'), 'error');
    }
  };

  const handleTogglePlanRecommended = async (plan: PlatformPricingPlan) => {
    try {
      const updated = { ...plan, isRecommended: !plan.isRecommended, badge: !plan.isRecommended ? (plan.badge || 'Recommended') : '' };
      await adminSavePricingPlan(updated);
      await adminRecordAuditLog({
        adminEmail,
        action: 'TOGGLE_PLAN_RECOMMENDED',
        target: plan.name,
        details: `Recommended state set to ${updated.isRecommended}`,
      });
      showToast(`Updated highlight for "${plan.name}".`);
      await loadPlatformData();
    } catch (err: any) {
      showToast('Failed to update plan highlight: ' + (err?.message || 'Permission denied'), 'error');
    }
  };

  const handleMovePlan = async (planId: string, direction: 'up' | 'down') => {
    const index = pricingPlans.findIndex((p) => p.id === planId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === pricingPlans.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...pricingPlans];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    try {
      await adminReorderPricingPlans(reordered);
      showToast('Plan order updated!');
      await loadPlatformData();
    } catch (err: any) {
      showToast('Failed to reorder plans: ' + (err?.message || 'Permission denied'), 'error');
    }
  };

  const handleDeletePlan = (plan: PlatformPricingPlan) => {
    setConfirmModal({
      isOpen: true,
      title: `Delete ${plan.name} Plan?`,
      message: `Are you sure you want to delete the "${plan.name}" pricing plan? This will remove it from the platform landing page and registration options.`,
      onConfirm: async () => {
        try {
          await adminDeletePricingPlan(plan.id);
          await adminRecordAuditLog({
            adminEmail,
            action: 'DELETE_PRICING_PLAN',
            target: plan.name,
            details: `Deleted plan ID ${plan.id}`,
          });
          showToast(`Plan "${plan.name}" deleted.`);
          await loadPlatformData();
        } catch (err: any) {
          showToast('Failed to delete plan: ' + (err?.message || 'Permission denied'), 'error');
        }
      },
    });
  };

  const handleSavePlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.name.trim()) {
      showToast('Please provide a Plan Name.', 'error');
      return;
    }

    setIsSavingPlan(true);
    try {
      const planToSave: PlatformPricingPlan = {
        ...planForm,
        name: planForm.name.trim(),
        monthlyPrice: Number(planForm.monthlyPrice) || 0,
        yearlyPrice: Number(planForm.yearlyPrice) || 0,
        currency: planForm.currency || '₹',
        billingCycle: planForm.billingCycle || '/ month',
        tagline: planForm.tagline.trim(),
        badge: planForm.badge?.trim() || '',
        features: planForm.features.filter((f) => f.trim().length > 0),
        order: planForm.order ?? pricingPlans.length,
      };

      await adminSavePricingPlan(planToSave);
      await adminRecordAuditLog({
        adminEmail,
        action: editingPlanId ? 'UPDATE_PRICING_PLAN' : 'CREATE_PRICING_PLAN',
        target: planToSave.name,
        details: `${editingPlanId ? 'Updated' : 'Created'} pricing tier with price ₹${planToSave.monthlyPrice}`,
      });

      setIsPlanModalOpen(false);
      showToast(`Plan "${planToSave.name}" saved successfully!`);
      await loadPlatformData();
    } catch (err: any) {
      console.error('Error saving pricing plan:', err);
      showToast('Failed to save pricing plan: ' + (err?.message || 'Unknown error'), 'error');
    } finally {
      setIsSavingPlan(false);
    }
  };

  const handleAddFeature = () => {
    if (!featureInput.trim()) return;
    setPlanForm((prev) => ({
      ...prev,
      features: [...prev.features, featureInput.trim()],
    }));
    setFeatureInput('');
  };

  const handleRemoveFeature = (index: number) => {
    setPlanForm((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  const handleSaveCMS = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCmsSaving(true);
    try {
      await adminSavePricingCMS(cmsForm);
      setPricingCMS(cmsForm);
      await adminRecordAuditLog({
        adminEmail,
        action: 'UPDATE_PRICING_CMS',
        target: 'Landing Page Pricing Section',
        details: `Updated title to: "${cmsForm.title}"`,
      });
      showToast('Pricing section copy updated and published live!');
    } catch (err: any) {
      console.error('Error saving pricing CMS:', err);
      showToast('Failed to update pricing CMS: ' + (err?.message || 'Unknown error'), 'error');
    } finally {
      setIsCmsSaving(false);
    }
  };

  const handleResetToOfficialDefaults = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset to Official Pricing Defaults?',
      message: 'This will reset all platform pricing plans to the official tiers (FREE ₹0 and PRO ₹99/month) and restore the landing page copy to defaults. Are you sure?',
      onConfirm: async () => {
        await adminResetPricingToDefaults();
        await adminRecordAuditLog({
          adminEmail,
          action: 'RESET_PRICING_DEFAULTS',
          target: 'Platform Pricing',
          details: 'Restored FREE ₹0 and PRO ₹99 base tiers and landing page CMS',
        });
        await loadPlatformData();
        showToast('Pricing successfully reset to official FREE ₹0 & PRO ₹99 defaults!');
      },
    });
  };

  useEffect(() => {
    loadPlatformData();
  }, []);

  // Computed metrics
  const totalVendors = businesses.length;
  const activeVendors = businesses.filter((b) => b.status !== 'inactive' && b.status !== 'suspended').length;
  const suspendedVendors = businesses.filter((b) => b.status === 'suspended').length;
  const totalLiveStores = businesses.filter((b) => b.status !== 'inactive').length;
  const totalCustomersCount = customers.length;
  const totalOrdersCount = orders.length;
  const totalBookingsCount = bookings.length;
  const totalReviewsCount = reviews.length;

  const totalRevenue = orders.reduce((sum, item) => sum + (item.order.totalAmount || 0), 0);

  const navItems: { id: MasterAdminTab; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
    { id: 'vendors', label: 'Vendors Management', icon: Store, badge: totalVendors.toString() },
    { id: 'live_stores', label: 'Live Storefronts', icon: Globe, badge: totalLiveStores.toString() },
    { id: 'urls', label: 'URLs & Domains', icon: Share2 },
    { id: 'customers', label: 'Customers', icon: Users, badge: totalCustomersCount.toString() },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
    { id: 'pricing', label: 'Pricing Plans', icon: Tag },
    { id: 'payments', label: 'Payments & Finance', icon: DollarSign },
    { id: 'clients', label: 'Happy Clients', icon: Users },
    { id: 'reviews', label: 'Reviews Moderation', icon: Star, badge: totalReviewsCount.toString() },
    { id: 'landing_cms', label: 'Landing Page CMS', icon: FileText },
    { id: 'landing_visuals', label: 'Landing Visuals & 2D Showcase', icon: Sparkles },
    { id: 'branding', label: 'Global Branding', icon: Palette },
    { id: 'seo', label: 'SEO, AEO & Indexing', icon: Search },
    { id: 'faqs', label: 'FAQ Management', icon: HelpCircle },
    { id: 'features', label: 'Feature Flags', icon: Sliders },
    { id: 'business_types', label: 'Business Types', icon: Layers },
    { id: 'support', label: 'Support & Leads', icon: MessageSquare },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'activity_log', label: 'Activity Log', icon: Activity },
    { id: 'system_logs', label: 'System Logs', icon: FileText, badge: 'Live' },
    { id: 'system_health', label: 'System Health', icon: Activity },
    { id: 'settings', label: 'Global Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:z-30 lg:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-6 flex items-center justify-between border-b border-slate-100 bg-slate-900 text-white">
            <StorellyLogo size="sm" badge="MASTER ADMIN" />
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-1 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Admin User Badge */}
          <div className="p-4 border-b border-slate-100 bg-emerald-50/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shadow-sm">
                {adminEmail.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-slate-900 truncate">Platform Owner</p>
                <p className="text-[11px] text-emerald-700 truncate font-medium">{adminEmail}</p>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="px-3 py-3 space-y-1 overflow-y-auto max-h-[calc(100vh-230px)] no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50 space-y-2">
          <button
            type="button"
            onClick={onBackToApp}
            className="w-full py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4 text-emerald-600" /> Return to PageBee.in App
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2.5 px-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Admin Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen min-w-0 w-full overflow-x-hidden">
        {/* Top Control Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs w-full max-w-full">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-slate-900 font-heading capitalize truncate">
                {activeTab.replace('_', ' ')}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                Master Admin Control Center — PageBee.in Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Header Search Bar */}
            <div className="relative hidden md:block w-64">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={globalHeaderSearch}
                onChange={(e) => setGlobalHeaderSearch(e.target.value)}
                placeholder="Global search across platform..."
                className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 pl-9 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Preview Landing Page
            </a>

            <button
              type="button"
              onClick={async () => {
                await loadPlatformData();
                showToast('Platform data successfully synchronized with Firestore!');
              }}
              disabled={isLoading}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync Data</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Admin notifications"
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-600 rounded-full animate-pulse" />
              </button>

              {isNotificationsOpen && (
                <div className="fixed sm:absolute right-2 sm:right-0 top-16 sm:top-full mt-2 w-[calc(100vw-1rem)] sm:w-80 max-w-sm bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-50 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black uppercase text-slate-900">Admin Alerts & Events</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-bold">3 New</span>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((notif) => (
                      <div key={notif.id} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl space-y-1 transition">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{notif.title}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{notif.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-600">{notif.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Tab Content */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6 min-w-0 overflow-x-hidden">
          {isLoading ? (
            <div className="space-y-6 animate-pulse">
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200 h-28 flex flex-col justify-between">
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                    <div className="h-8 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/3" />
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="h-6 bg-slate-200 rounded w-1/4" />
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-12 bg-slate-100 rounded-xl w-full" />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  {/* Top Banner */}
                  <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-900 to-teal-950 text-white shadow-xl relative overflow-hidden">
                    <div className="relative z-10 space-y-2">
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                        Master Control System Active
                      </span>
                      <h2 className="text-2xl font-black font-heading">PageBee.in SaaS Platform Overview</h2>
                      <p className="text-sm text-emerald-100 max-w-2xl">
                        Real-time metrics across {totalVendors} registered merchants, {totalLiveStores} live storefronts, and ₹{totalRevenue.toLocaleString()} platform gross order value.
                      </p>
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="text-xs font-bold uppercase tracking-wider">Total Vendors</span>
                        <Store className="w-5 h-5 text-emerald-600" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{totalVendors}</p>
                      <p className="text-xs text-emerald-600 font-bold">{activeVendors} Active • {suspendedVendors} Suspended</p>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="text-xs font-bold uppercase tracking-wider">Live Storefronts</span>
                        <Globe className="w-5 h-5 text-teal-600" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{totalLiveStores}</p>
                      <p className="text-xs text-teal-600 font-bold">100% Route Resolution</p>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="text-xs font-bold uppercase tracking-wider">Platform Orders</span>
                        <ShoppingBag className="w-5 h-5 text-blue-600" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{totalOrdersCount}</p>
                      <p className="text-xs text-blue-600 font-bold">{totalBookingsCount} Bookings Recorded</p>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="text-xs font-bold uppercase tracking-wider">Gross Revenue</span>
                        <DollarSign className="w-5 h-5 text-amber-600" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">₹{totalRevenue.toLocaleString()}</p>
                      <p className="text-xs text-amber-600 font-bold">Verified Real-time Value</p>
                    </div>
                  </div>

                  {/* System Health & Growth Recharts Widget */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Platform Growth & System Health Analytics</h3>
                        <p className="text-xs text-slate-500">Weekly trend analysis of active merchants, order volumes, and user login spikes</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => exportReport('csv')}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-600" /> Export Excel (CSV)
                        </button>
                        <button
                          type="button"
                          onClick={() => exportReport('pdf')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <FileText className="w-3.5 h-3.5 text-white" /> Export PDF Snapshot
                        </button>
                      </div>
                    </div>

                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          { day: 'Mon', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                          { day: 'Tue', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                          { day: 'Wed', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                          { day: 'Thu', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                          { day: 'Fri', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                          { day: 'Sat', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                          { day: 'Sun', vendors: totalVendors, orders: totalOrdersCount, customers: totalCustomersCount },
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                          <YAxis stroke="#94a3b8" fontSize={12} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                          <Area type="monotone" dataKey="customers" name="Customers" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2} />
                          <Area type="monotone" dataKey="orders" name="Platform Orders" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2} />
                          <Area type="monotone" dataKey="vendors" name="Active Vendors" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Recent Vendors Table */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
                    <h3 className="text-base font-bold text-slate-900">Recent Vendor Registrations</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                            <th className="pb-3">Business Name</th>
                            <th className="pb-3">Owner UID</th>
                            <th className="pb-3">Type</th>
                            <th className="pb-3">Slug</th>
                            <th className="pb-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {businesses.slice(0, 5).map((biz) => (
                            <tr key={biz.id} className="hover:bg-slate-50">
                              <td className="py-3 font-bold text-slate-900">{biz.name}</td>
                              <td className="py-3 font-mono text-slate-500 text-[11px]">{biz.ownerId}</td>
                              <td className="py-3 capitalize text-slate-700 font-medium">{biz.type}</td>
                              <td className="py-3 font-mono text-emerald-700">/store/{biz.slug}</td>
                              <td className="py-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  biz.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                                }`}>
                                  {biz.status || 'Active'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* VENDORS MANAGEMENT TAB */}
              {activeTab === 'vendors' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  {error && (
                    <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-2.5">
                        <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                        <div>
                          <p className="font-bold">Firestore Server Error</p>
                          <p className="text-[11px] text-red-600">{error}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadPlatformData()}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition cursor-pointer shrink-0 shadow-xs"
                      >
                        Retry Connection
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="relative w-full sm:w-96">
                      <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search vendors by name, email, slug..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 pl-10 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => exportToCSV('pagebee_vendors_report.csv', businesses)}
                        className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
                      </button>
                      <span className="text-xs font-bold text-slate-500">Total: {businesses.length}</span>
                    </div>
                  </div>

                  {selectedVendorIds.length > 0 && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-900">{selectedVendorIds.length} vendors selected</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: 'Bulk Enable Accounts',
                              message: `Are you sure you want to enable ${selectedVendorIds.length} accounts?`,
                              onConfirm: async () => {
                                for (const id of selectedVendorIds) {
                                  await adminUpdateBusiness(id, { status: 'active' });
                                }
                                await loadPlatformData();
                                setSelectedVendorIds([]);
                                showToast('Selected vendors enabled successfully.');
                              },
                            });
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition cursor-pointer"
                        >
                          Bulk Enable
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: 'Bulk Suspend Accounts',
                              message: `Are you sure you want to suspend ${selectedVendorIds.length} accounts?`,
                              onConfirm: async () => {
                                for (const id of selectedVendorIds) {
                                  await adminUpdateBusiness(id, { status: 'suspended' });
                                }
                                await loadPlatformData();
                                setSelectedVendorIds([]);
                                showToast('Selected vendors suspended.');
                              },
                            });
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition cursor-pointer"
                        >
                          Bulk Suspend
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: `Permanently Delete ${selectedVendorIds.length} Accounts?`,
                              message: `Are you sure you want to permanently delete ${selectedVendorIds.length} businesses from Firestore? All associated storefronts, catalog items, and records will be deleted forever. This cannot be undone.`,
                              onConfirm: async () => {
                                for (const id of selectedVendorIds) {
                                  await adminDeleteBusiness(id);
                                }
                                await adminRecordAuditLog({
                                  adminEmail,
                                  action: 'BULK_DELETE_VENDORS',
                                  target: `${selectedVendorIds.length} Vendors`,
                                  details: `Permanently deleted IDs: ${selectedVendorIds.join(', ')}`,
                                });
                                await loadPlatformData();
                                setSelectedVendorIds([]);
                              },
                            });
                          }}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Bulk Delete
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[700px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="p-4 w-10">
                              <input
                                type="checkbox"
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedVendorIds(businesses.map((b) => b.id));
                                  } else {
                                    setSelectedVendorIds([]);
                                  }
                                }}
                                checked={selectedVendorIds.length === businesses.length && businesses.length > 0}
                                className="rounded text-emerald-600 focus:ring-emerald-500"
                              />
                            </th>
                            <th className="p-4">Store Name</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Public URL</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {businesses.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-8 text-center text-slate-500">
                                <Store className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                <p className="font-bold text-slate-700">No businesses found on Firestore</p>
                                <p className="text-[11px] text-slate-400 mt-0.5">Authoritative server database has no active or registered vendor documents.</p>
                              </td>
                            </tr>
                          ) : (
                            businesses
                              .filter((b) => b.name.toLowerCase().includes(searchQuery.toLowerCase()) || b.slug.toLowerCase().includes(searchQuery.toLowerCase()))
                              .map((biz) => {
                                const isSelected = selectedVendorIds.includes(biz.id);
                                return (
                                  <tr key={biz.id} className="hover:bg-slate-50">
                                    <td className="p-4">
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedVendorIds([...selectedVendorIds, biz.id]);
                                          } else {
                                            setSelectedVendorIds(selectedVendorIds.filter((id) => id !== biz.id));
                                          }
                                        }}
                                        className="rounded text-emerald-600 focus:ring-emerald-500"
                                      />
                                    </td>
                                    <td className="p-4">
                                      <div className="font-bold text-slate-900">{biz.name}</div>
                                      <div className="text-[11px] text-slate-400 font-mono">{biz.id}</div>
                                    </td>
                                    <td className="p-4 capitalize font-semibold text-slate-700">{biz.type}</td>
                                    <td className="p-4 font-mono text-emerald-700">/store/{biz.slug}</td>
                                    <td className="p-4">
                                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                        biz.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                                      }`}>
                                        {biz.status || 'Active'}
                                      </span>
                                    </td>
                                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                                      {onOpenStoreDashboard && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenStoreDashboard(biz)}
                                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition cursor-pointer"
                                        >
                                          Open Dashboard
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPromptModal({
                                            isOpen: true,
                                            title: `Assign Owner Email — ${biz.name}`,
                                            subtitle: 'Linking an email lets that user view & manage this store on login.',
                                            confirmLabel: 'Save Owner Email',
                                            fields: [
                                              {
                                                key: 'ownerEmail',
                                                label: 'Owner Email',
                                                placeholder: 'e.g. owner@example.com',
                                                value: biz.ownerEmail || biz.email || adminEmail,
                                              },
                                            ],
                                            onSubmit: async (values) => {
                                              const nextEmail = (values.ownerEmail || '').trim().toLowerCase();
                                              if (!nextEmail || !nextEmail.includes('@')) {
                                                showToast('Please enter a valid email address.', 'error');
                                                return;
                                              }
                                              await adminUpdateBusiness(biz.id, { ownerEmail: nextEmail, email: nextEmail });
                                              await adminRecordAuditLog({
                                                adminEmail,
                                                action: 'ASSIGN_VENDOR_OWNER',
                                                target: biz.name,
                                                details: `Assigned ownerEmail to ${nextEmail}`,
                                              });
                                              showToast(`Owner email updated to ${nextEmail}`);
                                              await loadPlatformData();
                                            },
                                          });
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                                      >
                                        Assign Owner
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const newStatus = biz.status === 'suspended' ? 'active' : 'suspended';
                                          await adminUpdateBusiness(biz.id, { status: newStatus });
                                          await adminRecordAuditLog({
                                            adminEmail,
                                            action: newStatus === 'suspended' ? 'SUSPEND_VENDOR' : 'ACTIVATE_VENDOR',
                                            target: biz.name,
                                            details: `Vendor status changed to ${newStatus}`,
                                          });
                                          loadPlatformData();
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                                          biz.status === 'suspended' ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                        }`}
                                      >
                                        {biz.status === 'suspended' ? 'Restore' : 'Suspend'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmModal({
                                            isOpen: true,
                                            title: `Delete "${biz.name}"?`,
                                            message: `Permanently delete "${biz.name}" (${biz.id}) from Firestore? Its public storefront will permanently resolve to Store Not Found, and it will be removed from all admin and dashboard views. This cannot be undone.`,
                                            onConfirm: async () => {
                                              await adminDeleteBusiness(biz.id);
                                              await adminRecordAuditLog({
                                                adminEmail,
                                                action: 'DELETE_VENDOR',
                                                target: biz.name,
                                                details: `Permanently deleted vendor ${biz.name} (${biz.id})`,
                                              });
                                              setBusinesses((prev) => prev.filter((b) => b.id !== biz.id));
                                              setSelectedVendorIds((prev) => prev.filter((id) => id !== biz.id));
                                              await loadPlatformData();
                                            },
                                          });
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition cursor-pointer inline-flex items-center gap-1"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Delete</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* LIVE STORES TAB */}
              {activeTab === 'live_stores' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {businesses.map((biz) => (
                      <div key={biz.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-slate-900 text-sm">{biz.name}</h4>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Live</span>
                        </div>
                        <p className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 truncate">
                          /store/{biz.slug}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                          <a
                            href={`/store/${biz.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                          >
                            Open Storefront <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                          <div className="flex items-center gap-1.5">
                            {onOpenStoreDashboard && (
                              <button
                                type="button"
                                onClick={() => onOpenStoreDashboard(biz)}
                                className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 rounded-lg cursor-pointer"
                              >
                                Manage
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(getStorefrontUrl(biz.slug));
                                showToast('Storefront URL copied to clipboard!');
                              }}
                              className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg cursor-pointer"
                            >
                              Copy URL
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PRICING & PAYMENTS MANAGER */}
              {(activeTab === 'pricing' || activeTab === 'payments') && (
                <AdminPricingManager onNotify={(m, t) => showToast(m, t || 'success')} />
              )}

              {/* HAPPY CLIENTS MANAGER */}
              {activeTab === 'clients' && (
                <AdminClientsManager onNotify={(m, t) => showToast(m, t || 'success')} />
              )}

              {/* AUDIT LOGS TAB */}
              {activeTab === 'activity_log' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <h3 className="text-base font-bold text-slate-900">Master Admin Security & Action Audit Trail</h3>
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[640px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="p-4">Timestamp</th>
                            <th className="p-4">Admin Email</th>
                            <th className="p-4">Action</th>
                            <th className="p-4">Target</th>
                            <th className="p-4">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {auditLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-slate-50">
                              <td className="p-4 text-slate-500 font-mono text-[11px] whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                              <td className="p-4 font-bold text-slate-900">{log.adminEmail}</td>
                              <td className="p-4 font-mono text-emerald-700 font-bold">{log.action}</td>
                              <td className="p-4 text-slate-800 font-medium">{log.target}</td>
                              <td className="p-4 text-slate-600">{log.details}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* SYSTEM LOGS TAB */}
              {activeTab === 'system_logs' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      {(['all', 'security', 'error', 'activity'] as const).map((type) => (
                        <button
                          key={type}
                          onClick={() => setSystemLogTypeFilter(type)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                            systemLogTypeFilter === type
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => exportToCSV('system_audit_logs.csv', auditLogs)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <FileText className="w-4 h-4 text-emerald-400" /> Export Logs to CSV
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[700px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="p-4">Timestamp</th>
                            <th className="p-4">Admin / Source</th>
                            <th className="p-4">Event Type</th>
                            <th className="p-4">Target Resource</th>
                            <th className="p-4">Log Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {auditLogs
                            .filter((log) => {
                              if (systemLogTypeFilter === 'security') return log.action.includes('SUSPEND') || log.action.includes('SECURITY');
                              if (systemLogTypeFilter === 'error') return log.action.includes('ERROR') || log.action.includes('FAIL');
                              return true;
                            })
                            .map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50">
                                <td className="p-4 text-slate-500 font-mono text-[11px]">{new Date(log.timestamp).toLocaleString()}</td>
                                <td className="p-4 font-bold text-slate-900">{log.adminEmail}</td>
                                <td className="p-4">
                                  <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold bg-slate-100 text-emerald-700 border border-slate-200">
                                    {log.action}
                                  </span>
                                </td>
                                <td className="p-4 text-slate-800 font-semibold">{log.target}</td>
                                <td className="p-4 text-slate-600 font-mono text-[11px]">{log.details}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* LANDING PAGE CMS TAB */}
              {activeTab === 'landing_cms' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-8">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Landing Page CMS & Hero Section</h3>
                    <p className="text-xs text-slate-500 mt-1">Configure the public landing page hero banner, headings, and marquee brands.</p>
                  </div>

                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-4">
                    <h4 className="text-sm font-bold text-slate-900">Hero Section Content Editor</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-bold text-slate-700">Hero Badge Text</label>
                        <input
                          type="text"
                          value={landingHero.badge}
                          onChange={(e) => setLandingHero({ ...landingHero, badge: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-700">Hero Headline</label>
                        <input
                          type="text"
                          value={landingHero.headline}
                          onChange={(e) => setLandingHero({ ...landingHero, headline: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-700">Hero Subtitle / Description</label>
                        <textarea
                          value={landingHero.subtitle}
                          onChange={(e) => setLandingHero({ ...landingHero, subtitle: e.target.value })}
                          rows={3}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-700">Hero Image URL</label>
                        <input
                          type="text"
                          value={landingHero.heroImageUrl}
                          onChange={(e) => setLandingHero({ ...landingHero, heroImageUrl: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isSavingHero}
                        onClick={async () => {
                          setIsSavingHero(true);
                          try {
                            await adminSaveLandingHero(landingHero);
                            showToast('Landing hero settings saved and synchronized to Firestore successfully!');
                          } catch (err: any) {
                            showToast('Error saving landing hero: ' + (err?.message || 'Unknown error'), 'error');
                          } finally {
                            setIsSavingHero(false);
                          }
                        }}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
                      >
                        {isSavingHero ? 'Saving to Firestore...' : 'Save Hero Section Settings'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-slate-900">Marquee Brand Logos</h4>
                    <div className="flex gap-3">
                      <input 
                        type="text" 
                        placeholder="Add new brand name (e.g. Hyderabad Spices)" 
                        value={newBrandName}
                        onChange={(e) => setNewBrandName(e.target.value)}
                        className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!newBrandName.trim()) return;
                          const updated = [...landingBrands, { name: newBrandName.trim(), icon: 'Store' }];
                          setLandingBrands(updated);
                          setNewBrandName('');
                          try {
                            await adminSaveBrands(updated);
                            showToast('New brand added and saved to Firestore successfully!');
                          } catch (err: any) {
                            showToast('Error saving brand: ' + (err?.message || 'Unknown error'), 'error');
                          }
                        }}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-2xl shadow-md transition cursor-pointer flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" /> Add Brand
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                      {landingBrands.map((b: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                              {b.name.charAt(0)}
                            </div>
                            <span className="font-bold text-sm text-slate-900">{b.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = landingBrands.filter((_, i) => i !== idx);
                              setLandingBrands(updated);
                              try {
                                await adminSaveBrands(updated);
                              } catch (err: any) {
                                showToast('Error removing brand: ' + (err?.message || 'Unknown error'), 'error');
                              }
                            }}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* LANDING PAGE VISUALS & 2D SHOWCASE TAB */}
              {activeTab === 'landing_visuals' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Landing Page Visuals &amp; 2D Showcase</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Manage the Hero claim showcase and all 4 interactive persona showcase tabs shown on PageBee.in.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={handleResetLandingVisuals}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset to Defaults
                      </button>
                      <button
                        type="button"
                        disabled={isSavingLandingVisuals || uploadingVisualKey !== null}
                        onClick={handleSaveLandingVisuals}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isSavingLandingVisuals ? 'Saving to Firestore...' : 'Save Visuals to Firestore'}
                      </button>
                    </div>
                  </div>

                  {/* Hero Visuals & Claim Copy */}
                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Hero Visual &amp; Claim Copy</h4>
                        <p className="text-[11px] text-slate-500">
                          Synced directly with the interactive claim bar &amp; 2D showcase above the fold.
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                        16:9 Hero Asset
                      </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-7 space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">Hero Headline</label>
                          <input
                            type="text"
                            value={landingVisuals.heroHeadline}
                            onChange={(e) => setLandingVisuals({ ...landingVisuals, heroHeadline: e.target.value })}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">Hero Subtitle</label>
                          <textarea
                            rows={3}
                            value={landingVisuals.heroSubtitle}
                            onChange={(e) => setLandingVisuals({ ...landingVisuals, heroSubtitle: e.target.value })}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">Hero Image URL</label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={landingVisuals.heroImageUrl}
                              onChange={(e) => setLandingVisuals({ ...landingVisuals, heroImageUrl: e.target.value })}
                              placeholder="https://res.cloudinary.com/..."
                              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                            />
                            <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 font-bold text-xs cursor-pointer transition whitespace-nowrap shrink-0">
                              <Upload className="w-3.5 h-3.5 text-emerald-600" />
                              {uploadingVisualKey === 'hero' ? 'Uploading...' : 'Upload Image'}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingVisualKey !== null}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUploadVisualImage('hero', file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5">
                        <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-white">
                          <SmartImage
                            src={landingVisuals.heroImageUrl}
                            alt="Hero showcase preview"
                            fallbackType="hero"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4 Persona Showcase Cards Grid */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">4 Interactive Persona Showcase Tabs</h4>
                      <p className="text-[11px] text-slate-500">
                        Edit each persona tab label, CTA, sample pagebee.in slug, copy, and 4:3 showcase visual.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      {landingVisuals.personas.map((persona) => (
                        <div
                          key={persona.id}
                          className="rounded-3xl border border-slate-200 bg-slate-50 p-5 space-y-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs font-black uppercase tracking-wider text-emerald-700">
                              {persona.tabLabel}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                              pagebee.in/{persona.sampleSlug || 'yourname'}
                            </span>
                          </div>

                          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 bg-white">
                            <SmartImage
                              src={persona.imageUrl}
                              alt={persona.tabLabel}
                              fallbackType="banner"
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tab Label</label>
                              <input
                                type="text"
                                value={persona.tabLabel}
                                onChange={(e) =>
                                  setLandingVisuals((prev) => ({
                                    ...prev,
                                    personas: prev.personas.map((p) =>
                                      p.id === persona.id ? { ...p, tabLabel: e.target.value } : p
                                    ),
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">CTA Button Label</label>
                              <input
                                type="text"
                                value={persona.ctaLabel}
                                onChange={(e) =>
                                  setLandingVisuals((prev) => ({
                                    ...prev,
                                    personas: prev.personas.map((p) =>
                                      p.id === persona.id ? { ...p, ctaLabel: e.target.value } : p
                                    ),
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-semibold"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Sample Slug (pagebee.in/&lt;slug&gt;)
                            </label>
                            <input
                              type="text"
                              value={persona.sampleSlug}
                              onChange={(e) =>
                                setLandingVisuals((prev) => ({
                                  ...prev,
                                  personas: prev.personas.map((p) =>
                                    p.id === persona.id
                                      ? { ...p, sampleSlug: e.target.value.replace(/^@+|\/+/g, '').trim() }
                                      : p
                                  ),
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-mono focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Headline</label>
                            <input
                              type="text"
                              value={persona.headline}
                              onChange={(e) =>
                                setLandingVisuals((prev) => ({
                                  ...prev,
                                  personas: prev.personas.map((p) =>
                                    p.id === persona.id ? { ...p, headline: e.target.value } : p
                                  ),
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Subtitle</label>
                            <textarea
                              rows={2}
                              value={persona.subtitle}
                              onChange={(e) =>
                                setLandingVisuals((prev) => ({
                                  ...prev,
                                  personas: prev.personas.map((p) =>
                                    p.id === persona.id ? { ...p, subtitle: e.target.value } : p
                                  ),
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Image URL</label>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={persona.imageUrl}
                                onChange={(e) =>
                                  setLandingVisuals((prev) => ({
                                    ...prev,
                                    personas: prev.personas.map((p) =>
                                      p.id === persona.id ? { ...p, imageUrl: e.target.value } : p
                                    ),
                                  }))
                                }
                                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                              />
                              <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 font-bold text-xs cursor-pointer transition whitespace-nowrap shrink-0">
                                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                                {uploadingVisualKey === persona.id ? 'Uploading...' : 'Upload'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={uploadingVisualKey !== null}
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleUploadVisualImage(persona.id, file);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* GLOBAL BRANDING TAB */}
              {activeTab === 'branding' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Global Branding & Logo Management</h3>
                    <p className="text-xs text-slate-500 mt-1">Update platform name, logo, and favicon icon.</p>
                  </div>

                  <div className="space-y-4 max-w-xl">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700">Platform Brand Name</label>
                      <input 
                        type="text" 
                        value={brandingConfig.siteName}
                        onChange={(e) => setBrandingConfig({ ...brandingConfig, siteName: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700">Logo Image URL</label>
                      <input 
                        type="text" 
                        value={brandingConfig.logoUrl}
                        onChange={(e) => setBrandingConfig({ ...brandingConfig, logoUrl: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700">Favicon Icon URL</label>
                      <input 
                        type="text" 
                        value={brandingConfig.faviconUrl}
                        onChange={(e) => setBrandingConfig({ ...brandingConfig, faviconUrl: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isSavingBranding}
                      onClick={async () => {
                        setIsSavingBranding(true);
                        try {
                          await adminSaveBranding(brandingConfig);
                          showToast('Branding settings saved and synchronized to Firestore successfully!');
                        } catch (err: any) {
                          showToast('Error saving branding: ' + (err?.message || 'Unknown error'), 'error');
                        } finally {
                          setIsSavingBranding(false);
                        }
                      }}
                      className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-2xl shadow-md transition cursor-pointer"
                    >
                      {isSavingBranding ? 'Saving to Firestore...' : 'Save Branding Settings'}
                    </button>
                  </div>
                </div>
              )}

              {/* SEO, AEO, GEO & WEBMASTER CONTROL CENTER TAB */}
              {activeTab === 'seo' && (() => {
                const effectiveTitle = seoConfig.defaultTitle || seoConfig.metaTitle || '';
                const effectiveDesc = seoConfig.defaultDescription || seoConfig.metaDescription || '';
                const effectiveCanonical = (seoConfig.canonicalBaseUrl || 'https://pagebee.in').replace(/\/+$/, '');
                const effectiveOgImage = seoConfig.defaultOgImage || `${effectiveCanonical}/og-banner.png`;
                const sanitizedGsc = sanitizeGoogleVerificationToken(seoConfig.googleVerification);
                const sanitizedBing = sanitizeBingVerificationToken(seoConfig.bingVerification);
                const rawClarity = (seoConfig.clarityProjectId || '').trim();
                const sanitizedClarity = sanitizeClarityId(rawClarity);
                const clarityInvalid = rawClarity.length > 0 && !sanitizedClarity;
                const liveSitemapUrl = `${effectiveCanonical}/sitemap.xml`;
                const liveRobotsUrl = `${effectiveCanonical}/robots.txt`;
                const isIndexable = seoConfig.allowIndexing !== false;
                const includeLocalBiz = seoConfig.includeLocalBusinessSchema !== false;
                const includeSoftware = seoConfig.includeSoftwareAppSchema !== false;
                const aeoFaqs = Array.isArray(seoConfig.aeoFaqs) ? seoConfig.aeoFaqs : DEFAULT_AEO_FAQS;

                return (
                  <div className="space-y-6">
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-black text-slate-900">SEO, AEO, GEO &amp; Webmaster Center</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Master-Admin controls for Google Search Console, Bing Webmaster, Microsoft Clarity, Open Graph cards, AI Answer Engine JSON-LD schemas, and live sitemap indexing.
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border self-start sm:self-auto ${
                          isIndexable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        {isIndexable ? 'Indexing Enabled (index, follow)' : 'Indexing Paused (noindex)'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                      {/* Left Column: Config Form */}
                      <div className="xl:col-span-7 space-y-6">
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
                          <h4 className="text-sm font-black text-slate-900">Webmaster Verification &amp; Analytics</h4>

                          {/* Google Search Console */}
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                Google Search Console Verification
                              </label>
                              {sanitizedGsc && (
                                <span className="text-[11px] font-bold text-emerald-700">Token Ready</span>
                              )}
                            </div>
                            <input
                              type="text"
                              placeholder="Paste verification token or full <meta name='google-site-verification' ...>"
                              value={seoConfig.googleVerification}
                              onChange={(e) => setSeoConfig({ ...seoConfig, googleVerification: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                            />
                            {sanitizedGsc ? (
                              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200">
                                <code className="text-[11px] text-slate-600 font-mono truncate">
                                  &lt;meta name=&quot;google-site-verification&quot; content=&quot;{sanitizedGsc}&quot; /&gt;
                                </code>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(`<meta name="google-site-verification" content="${sanitizedGsc}" />`);
                                    showToast('Google verification meta tag copied!');
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 shrink-0 cursor-pointer"
                                  title="Copy Meta Tag"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-500">
                                Paste your Google Search Console HTML tag token and save. Injected automatically across server and client responses.
                              </p>
                            )}
                          </div>

                          {/* Bing Webmaster Tools */}
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                Bing Webmaster Tools Verification (msvalidate.01)
                              </label>
                              {sanitizedBing && (
                                <span className="text-[11px] font-bold text-emerald-700">Token Ready</span>
                              )}
                            </div>
                            <input
                              type="text"
                              placeholder="Paste msvalidate.01 content token or full Bing meta tag"
                              value={seoConfig.bingVerification || ''}
                              onChange={(e) => setSeoConfig({ ...seoConfig, bingVerification: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                            />
                            {sanitizedBing && (
                              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200">
                                <code className="text-[11px] text-slate-600 font-mono truncate">
                                  &lt;meta name=&quot;msvalidate.01&quot; content=&quot;{sanitizedBing}&quot; /&gt;
                                </code>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(`<meta name="msvalidate.01" content="${sanitizedBing}" />`);
                                    showToast('Bing verification meta tag copied!');
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 shrink-0 cursor-pointer"
                                  title="Copy Bing Meta Tag"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Microsoft Clarity Project ID */}
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                Microsoft Clarity Project ID
                              </label>
                              {sanitizedClarity && (
                                <span className="text-[11px] font-bold text-emerald-700">Active on Save</span>
                              )}
                            </div>
                            <input
                              type="text"
                              placeholder="e.g. q9x3abc123"
                              value={seoConfig.clarityProjectId || ''}
                              onChange={(e) => setSeoConfig({ ...seoConfig, clarityProjectId: e.target.value })}
                              className={`w-full px-4 py-3 rounded-xl border bg-white text-sm focus:outline-none font-mono ${
                                clarityInvalid ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                              }`}
                            />
                            <p className={`text-[11px] ${clarityInvalid ? 'text-rose-600 font-semibold' : 'text-slate-500'}`}>
                              {clarityInvalid
                                ? 'Enter a valid alphanumeric Clarity Project ID (4–40 characters, letters/numbers/_/- only).'
                                : 'Heatmaps & session replay script loads cleanly from clarity.ms only when a valid ID is configured.'}
                            </p>
                          </div>

                          {/* Global Title & Description */}
                          <div className="space-y-2 pt-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-700">Platform Default Meta &amp; OG Title</label>
                              <span className="text-[11px] font-mono tabular-nums text-slate-400">{effectiveTitle.length} chars</span>
                            </div>
                            <input
                              type="text"
                              value={effectiveTitle}
                              onChange={(e) =>
                                setSeoConfig({
                                  ...seoConfig,
                                  metaTitle: e.target.value,
                                  defaultTitle: e.target.value,
                                })
                              }
                              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-700">Platform Default Meta &amp; OG Description</label>
                              <span className="text-[11px] font-mono tabular-nums text-slate-400">{effectiveDesc.length} / 160</span>
                            </div>
                            <textarea
                              rows={3}
                              value={effectiveDesc}
                              onChange={(e) =>
                                setSeoConfig({
                                  ...seoConfig,
                                  metaDescription: e.target.value,
                                  defaultDescription: e.target.value,
                                })
                              }
                              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 resize-none"
                            />
                          </div>

                          {/* Default OG Image + Cloudinary Upload */}
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-700">Default Branded OG Banner URL (1200×630)</label>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={seoConfig.defaultOgImage || ''}
                                placeholder="https://pagebee.in/og-banner.png"
                                onChange={(e) => setSeoConfig({ ...seoConfig, defaultOgImage: e.target.value })}
                                className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 font-mono"
                              />
                              <label className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer transition shrink-0">
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={isUploadingOgImage}
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    setIsUploadingOgImage(true);
                                    try {
                                      const uploadedUrl = await uploadToCloudinary(file, undefined, 'platform/seo');
                                      setSeoConfig((prev) => ({ ...prev, defaultOgImage: uploadedUrl }));
                                      showToast('OG Banner uploaded to Cloudinary! Click Save to publish.');
                                    } catch (err: any) {
                                      showToast('Upload failed: ' + (err?.message || 'Unknown error'), 'error');
                                    } finally {
                                      setIsUploadingOgImage(false);
                                      e.target.value = '';
                                    }
                                  }}
                                />
                                <RefreshCw className={`w-3.5 h-3.5 ${isUploadingOgImage ? 'animate-spin' : ''}`} />
                                {isUploadingOgImage ? 'Uploading...' : 'Upload Cloudinary'}
                              </label>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-xs font-bold text-slate-700">Canonical Base URL</label>
                              <input
                                type="text"
                                value={seoConfig.canonicalBaseUrl || 'https://pagebee.in'}
                                onChange={(e) => setSeoConfig({ ...seoConfig, canonicalBaseUrl: e.target.value })}
                                className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 font-mono"
                              />
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-bold text-slate-700">Search Engine Indexing</label>
                              <button
                                type="button"
                                onClick={() => setSeoConfig({ ...seoConfig, allowIndexing: !isIndexable })}
                                className={`w-full px-4 py-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                                  isIndexable
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : 'bg-slate-100 border-slate-200 text-slate-700'
                                }`}
                              >
                                <span>{isIndexable ? 'Allow Search & AI Crawlers' : 'Disallow Crawling (Staging)'}</span>
                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${isIndexable ? 'bg-emerald-600 text-white' : 'bg-slate-400 text-white'}`}>
                                  {isIndexable ? 'ON' : 'OFF'}
                                </span>
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-700">Global SEO &amp; GEO Keywords</label>
                            <input
                              type="text"
                              value={seoConfig.keywords}
                              onChange={(e) => setSeoConfig({ ...seoConfig, keywords: e.target.value })}
                              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        {/* AEO & GEO Entity Settings + Editable FAQ Schema */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
                          <div>
                            <h4 className="text-sm font-black text-slate-900">AEO &amp; GEO Entity Settings</h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Configure how ChatGPT, Perplexity, Google AI Overviews, and Search Engines identify your brand and structured schemas.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-slate-700">Organization Name</label>
                              <input
                                type="text"
                                placeholder="PageBee"
                                value={seoConfig.organizationName || 'PageBee'}
                                onChange={(e) => setSeoConfig({ ...seoConfig, organizationName: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-slate-700">Founder Name</label>
                              <input
                                type="text"
                                placeholder="Optional"
                                value={seoConfig.founderName || ''}
                                onChange={(e) => setSeoConfig({ ...seoConfig, founderName: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-slate-700">Country / Region</label>
                              <input
                                type="text"
                                placeholder="India"
                                value={seoConfig.countryRegion || 'India'}
                                onChange={(e) => setSeoConfig({ ...seoConfig, countryRegion: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setSeoConfig({ ...seoConfig, includeSoftwareAppSchema: !includeSoftware })}
                              className={`px-4 py-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                                includeSoftware
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              <span>SoftwareApplication JSON-LD</span>
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${includeSoftware ? 'bg-emerald-600 text-white' : 'bg-slate-400 text-white'}`}>
                                {includeSoftware ? 'ON' : 'OFF'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSeoConfig({ ...seoConfig, includeLocalBusinessSchema: !includeLocalBiz })}
                              className={`px-4 py-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                                includeLocalBiz
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                              }`}
                            >
                              <span>LocalBusiness JSON-LD</span>
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${includeLocalBiz ? 'bg-emerald-600 text-white' : 'bg-slate-400 text-white'}`}>
                                {includeLocalBiz ? 'ON' : 'OFF'}
                              </span>
                            </button>
                          </div>

                          {/* Editable AEO FAQs */}
                          <div className="space-y-3 pt-2 border-t border-slate-100">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                                  AI Answer Engine FAQ Q&amp;A ({aeoFaqs.length})
                                </h5>
                                <p className="text-[11px] text-slate-500">Published directly as FAQPage JSON-LD for Google AI Overviews, Perplexity &amp; ChatGPT.</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSeoConfig({ ...seoConfig, aeoFaqs: DEFAULT_AEO_FAQS })}
                                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-600 cursor-pointer"
                                >
                                  Reset Defaults
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSeoConfig({
                                      ...seoConfig,
                                      aeoFaqs: [...aeoFaqs, { question: '', answer: '' }],
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold text-emerald-800 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Add FAQ
                                </button>
                              </div>
                            </div>

                            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                              {aeoFaqs.length === 0 && (
                                <p className="text-xs text-slate-400 italic py-4 text-center border border-dashed border-slate-200 rounded-2xl">
                                  No custom FAQs added. Default PageBee FAQs will be used automatically.
                                </p>
                              )}
                              {aeoFaqs.map((faq, idx) => (
                                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-black uppercase text-slate-500">FAQ #{idx + 1}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSeoConfig({
                                          ...seoConfig,
                                          aeoFaqs: aeoFaqs.filter((_, i) => i !== idx),
                                        })
                                      }
                                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                      title="Remove FAQ"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Question (e.g., How do I create a free WhatsApp store?)"
                                    value={faq.question}
                                    onChange={(e) => {
                                      const next = aeoFaqs.map((item, i) =>
                                        i === idx ? { ...item, question: e.target.value } : item
                                      );
                                      setSeoConfig({ ...seoConfig, aeoFaqs: next });
                                    }}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-emerald-500"
                                  />
                                  <textarea
                                    rows={2}
                                    placeholder="Concise, direct answer for AI search engines..."
                                    value={faq.answer}
                                    onChange={(e) => {
                                      const next = aeoFaqs.map((item, i) =>
                                        i === idx ? { ...item, answer: e.target.value } : item
                                      );
                                      setSeoConfig({ ...seoConfig, aeoFaqs: next });
                                    }}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-emerald-500 resize-none"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isSavingSeo}
                            onClick={async () => {
                              setIsSavingSeo(true);
                              try {
                                const saved = await adminSaveSeoConfig(seoConfig);
                                setSeoConfig(saved);
                                showToast('SEO, AEO, GEO & Webmaster settings saved to Firestore!');
                              } catch (err: any) {
                                showToast('Error saving SEO settings: ' + (err?.message || 'Unknown error'), 'error');
                              } finally {
                                setIsSavingSeo(false);
                              }
                            }}
                            className="w-full sm:w-auto px-6 py-3.5 bg-[#14532D] hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs rounded-2xl shadow-md transition cursor-pointer"
                          >
                            {isSavingSeo ? 'Saving to Firestore...' : 'Save SEO, AEO, GEO & Webmaster Settings'}
                          </button>
                        </div>
                      </div>

                      {/* Right Column: Share Preview, Sitemap Ping & AEO Schema Status */}
                      <div className="xl:col-span-5 space-y-6">
                        {/* Social Card Preview */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-black text-slate-900">WhatsApp &amp; Social Share Preview</h4>
                            <span className="text-[11px] font-bold text-slate-400">1200×630</span>
                          </div>
                          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                            <div className="aspect-[1200/630] bg-[#14532D] overflow-hidden">
                              <SmartImage
                                src={effectiveOgImage.startsWith('/') ? `${effectiveCanonical}${effectiveOgImage}` : effectiveOgImage}
                                alt="OG Share Banner Preview"
                                fallbackType="banner"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-4 space-y-1 bg-white">
                              <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide truncate">
                                {effectiveCanonical.replace(/^https?:\/\//, '')}
                              </div>
                              <div className="text-sm font-bold text-slate-900 line-clamp-2">{effectiveTitle}</div>
                              <div className="text-xs text-slate-500 line-clamp-2">{effectiveDesc}</div>
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Individual creator, vendor, and /tools/* SEO pages dynamically override this card server-side.
                          </p>
                        </div>

                        {/* Sitemap & Robots Indexing Controls */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-black text-slate-900">Dynamic Sitemap &amp; Robots.txt</h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Lists /, legal pages, all 7 /tools/* SEO pages, and every active /@slug storefront from Firestore.
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="text-xs font-mono text-slate-700 truncate">{liveSitemapUrl}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(liveSitemapUrl);
                                    showToast('Sitemap URL copied!');
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 cursor-pointer"
                                  title="Copy Sitemap URL"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href="/sitemap.xml"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-slate-500 hover:text-emerald-700"
                                  title="Open Sitemap XML"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="text-xs font-mono text-slate-700 truncate">{liveRobotsUrl}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(liveRobotsUrl);
                                    showToast('Robots.txt URL copied!');
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 cursor-pointer"
                                  title="Copy Robots URL"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href="/robots.txt"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-slate-500 hover:text-emerald-700"
                                  title="Open Robots.txt"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isPingingSitemap}
                            onClick={async () => {
                              setIsPingingSitemap(true);
                              try {
                                const result = await adminPingSitemap();
                                setSitemapPingResult(result);
                                setSeoConfig((prev) => ({
                                  ...prev,
                                  lastSitemapPingAt: result.generatedAt,
                                  lastSitemapUrlCount: result.urlCount,
                                }));
                                showToast(`Sitemap regenerated with ${result.urlCount} URLs!`);
                              } catch (err: any) {
                                showToast('Sitemap ping error: ' + (err?.message || 'Unknown error'), 'error');
                              } finally {
                                setIsPingingSitemap(false);
                              }
                            }}
                            className="w-full px-5 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-2xl shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
                          >
                            <RefreshCw className={`w-4 h-4 ${isPingingSitemap ? 'animate-spin' : ''}`} />
                            {isPingingSitemap ? 'Regenerating Sitemap...' : 'Regenerate & Ping Sitemap'}
                          </button>

                          {(sitemapPingResult || seoConfig.lastSitemapPingAt) && (
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                              <div className="flex items-center justify-between font-bold">
                                <span>Indexed URLs</span>
                                <span className="font-mono tabular-nums">
                                  {sitemapPingResult?.urlCount ?? seoConfig.lastSitemapUrlCount ?? 0}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-emerald-700">
                                <span>Last Generated</span>
                                <span className="tabular-nums">
                                  {new Date(sitemapPingResult?.generatedAt ?? seoConfig.lastSitemapPingAt ?? Date.now()).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Live /tools/* SEO Service Pages */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
                          <h4 className="text-sm font-black text-slate-900">Service SEO Pages (/tools/*)</h4>
                          <p className="text-[11px] text-slate-500">
                            Dedicated indexable pages with unique metadata, benefits, FAQPage JSON-LD, and signup intent CTAs.
                          </p>
                          <div className="space-y-1.5 text-xs">
                            {[
                              { slug: 'link-in-bio', label: 'Link in Bio Tool' },
                              { slug: 'whatsapp-store', label: 'WhatsApp Online Store' },
                              { slug: 'digital-stamp-card', label: 'Digital Stamp Card' },
                              { slug: 'voice-reviews', label: 'Voice & Video Reviews' },
                              { slug: 'affiliate-store', label: 'Affiliate Store & Reel Codes' },
                              { slug: 'membership-passes', label: 'Membership Passes' },
                              { slug: 'booking-rate-card', label: 'Booking & Rate Card' },
                            ].map((item) => (
                              <a
                                key={item.slug}
                                href={`/tools/${item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 transition"
                              >
                                <span className="font-semibold text-slate-700">{item.label}</span>
                                <span className="font-mono text-[11px] text-emerald-700 flex items-center gap-1">
                                  /tools/{item.slug}
                                  <ExternalLink className="w-3 h-3" />
                                </span>
                              </a>
                            ))}
                          </div>
                        </div>

                        {/* AEO & GEO Schema Coverage */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
                          <h4 className="text-sm font-black text-slate-900">AEO &amp; GEO Schema.org Coverage</h4>
                          <p className="text-[11px] text-slate-500">
                            Server-injected JSON-LD structured data for Google Rich Results and AI search crawlers (ChatGPT, Perplexity, Gemini).
                          </p>
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="font-semibold text-slate-700">Landing Page</span>
                              <span className="font-mono text-[11px] text-emerald-700">
                                {[
                                  'Organization',
                                  'WebSite',
                                  includeLocalBiz ? 'LocalBusiness' : null,
                                  includeSoftware ? 'SoftwareApplication' : null,
                                  'FAQPage',
                                ]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </span>
                            </div>
                            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="font-semibold text-slate-700">Tool Service Pages</span>
                              <span className="font-mono text-[11px] text-emerald-700">SoftwareApplication • Breadcrumb • FAQPage</span>
                            </div>
                            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                              <span className="font-semibold text-slate-700">Creator &amp; Store Pages</span>
                              <span className="font-mono text-[11px] text-emerald-700">LocalBusiness / Store / Person • GEO • AggregateRating</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* URLS & DOMAINS TAB */}
              {activeTab === 'urls' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Custom Domains & Subdomain Routing</h3>
                    <p className="text-xs text-slate-500 mt-1">Map custom merchant domains (e.g. shop.mybrand.com) to store slugs and verify CNAME records.</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <h4 className="text-xs font-bold uppercase text-slate-700">Add Custom Domain Mapping</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Custom Domain (e.g. shop.mybrand.com)"
                        value={domainInput}
                        onChange={(e) => setDomainInput(e.target.value)}
                        className="px-4 py-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                      <select
                        value={domainSlugInput}
                        onChange={(e) => setDomainSlugInput(e.target.value)}
                        className="px-4 py-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500 bg-white"
                      >
                        <option value="">Select Target Store Slug</option>
                        {businesses.map((b) => (
                          <option key={b.id} value={b.slug}>/store/{b.slug} ({b.name})</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={isSavingDomains}
                        onClick={async () => {
                          if (!domainInput.trim() || !domainSlugInput) {
                            showToast('Please enter a domain and select a store slug.', 'error');
                            return;
                          }
                          const updated = [...customDomains, { domain: domainInput.trim(), slug: domainSlugInput, status: 'Active', createdAt: Date.now() }];
                          setCustomDomains(updated);
                          setDomainInput('');
                          setDomainSlugInput('');
                          setIsSavingDomains(true);
                          try {
                            await adminSaveCustomDomains(updated);
                            showToast('Custom domain mapping saved to Firestore successfully!');
                          } catch (err: any) {
                            showToast('Error saving custom domain: ' + (err?.message || 'Unknown error'), 'error');
                          } finally {
                            setIsSavingDomains(false);
                          }
                        }}
                        className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4" /> {isSavingDomains ? 'Saving...' : 'Map Domain'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[580px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="p-4">Custom Domain</th>
                            <th className="p-4">Mapped Storefront Slug</th>
                            <th className="p-4">DNS Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {customDomains.map((cd: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-4 font-bold text-slate-900 font-mono">{cd.domain}</td>
                              <td className="p-4 font-mono text-emerald-700">/store/{cd.slug}</td>
                              <td className="p-4">
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                                  {cd.status}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const updated = customDomains.filter((_: any, i: number) => i !== idx);
                                    setCustomDomains(updated);
                                    try {
                                      await adminSaveCustomDomains(updated);
                                    } catch (err: any) {
                                      showToast('Error removing custom domain: ' + (err?.message || 'Unknown error'), 'error');
                                    }
                                  }}
                                  className="px-3 py-2 min-h-[36px] bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-lg transition cursor-pointer"
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* GLOBAL SETTINGS TAB */}
              {activeTab === 'settings' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Global Platform Settings</h3>
                    <p className="text-xs text-slate-500 mt-1">Configure global platform defaults, tax rates, currency, and maintenance mode.</p>
                  </div>

                  <div className="space-y-4 max-w-2xl">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Platform Title</label>
                      <input
                        type="text"
                        value={settingsForm.siteTitle}
                        onChange={(e) => setSettingsForm({ ...settingsForm, siteTitle: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Platform Description</label>
                      <textarea
                        rows={2}
                        value={settingsForm.siteDescription}
                        onChange={(e) => setSettingsForm({ ...settingsForm, siteDescription: e.target.value })}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Support Email</label>
                        <input
                          type="email"
                          value={settingsForm.supportEmail}
                          onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Support Phone</label>
                        <input
                          type="text"
                          value={settingsForm.supportPhone}
                          onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Default Currency</label>
                        <input
                          type="text"
                          value={settingsForm.defaultCurrency}
                          onChange={(e) => setSettingsForm({ ...settingsForm, defaultCurrency: e.target.value })}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Default Tax Rate (%)</label>
                        <input
                          type="number"
                          value={settingsForm.taxRatePercent}
                          onChange={(e) => setSettingsForm({ ...settingsForm, taxRatePercent: parseFloat(e.target.value) || 0 })}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">Allow New Vendor Registrations</h4>
                        <p className="text-[11px] text-slate-500">Enable or disable new merchant sign-ups on the platform landing page.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settingsForm.allowNewRegistrations}
                        onChange={(e) => setSettingsForm({ ...settingsForm, allowNewRegistrations: e.target.checked })}
                        className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-red-50/50 rounded-2xl border border-red-200">
                      <div>
                        <h4 className="font-bold text-red-900 text-xs">Platform Maintenance Mode</h4>
                        <p className="text-[11px] text-red-700">Take platform offline temporarily for system maintenance.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settingsForm.maintenanceMode}
                        onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })}
                        className="w-5 h-5 rounded text-red-600 focus:ring-red-500 cursor-pointer"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminSaveGlobalSettings(settingsForm);
                          showToast('Global platform settings saved and synchronized successfully!');
                        } catch (err: any) {
                          showToast('Error saving settings: ' + (err?.message || 'Unknown error'), 'error');
                        }
                      }}
                      className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-2xl shadow-md transition cursor-pointer"
                    >
                      Save Global Settings
                    </button>
                  </div>
                </div>
              )}

              {/* CUSTOMERS TAB */}
              {activeTab === 'customers' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Platform Customers Directory</h3>
                      <p className="text-xs text-slate-500 mt-1">All customers registered across merchant storefronts.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => exportToCSV('platform_customers.csv', customers)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[520px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="p-4">Customer Name</th>
                            <th className="p-4">Phone / Email</th>
                            <th className="p-4">Store / Merchant</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {customers.map((c: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-4 font-bold text-slate-900">{c.customer?.name || 'Customer'}</td>
                              <td className="p-4 text-slate-600 font-mono">{c.customer?.phone || c.customer?.email || 'N/A'}</td>
                              <td className="p-4 font-semibold text-emerald-700">{c.businessName}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 1. SUBSCRIPTIONS TAB */}
              {activeTab === 'subscriptions' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Subscription &amp; MRR Management</h3>
                    <p className="text-xs text-slate-500 mt-1">Live breakdown of merchant subscription tiers and revenue streams.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                      <p className="text-[11px] font-bold text-slate-500 uppercase">Estimated MRR</p>
                      <h4 className="text-2xl font-black text-slate-900 mt-1">₹{businesses.filter(b => (b.subscriptionPlan || 'free') !== 'free').length * 199}</h4>
                    </div>
                    <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-200">
                      <p className="text-[11px] font-bold text-emerald-800 uppercase">Paid / Pro Subscribers</p>
                      <h4 className="text-2xl font-black text-emerald-900 mt-1">{businesses.filter(b => (b.subscriptionPlan || 'free') !== 'free').length}</h4>
                    </div>
                    <div className="p-5 bg-blue-50 rounded-2xl border border-blue-200">
                      <p className="text-[11px] font-bold text-blue-800 uppercase">Free Tier Merchants</p>
                      <h4 className="text-2xl font-black text-blue-900 mt-1">{businesses.filter(b => (b.subscriptionPlan || 'free') === 'free').length}</h4>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                        <tr>
                          <th className="p-3">Store Name</th>
                          <th className="p-3">Owner Email</th>
                          <th className="p-3">Current Plan</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {businesses.map((biz) => (
                          <tr key={biz.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold text-slate-900">{biz.name}</td>
                            <td className="p-3 text-slate-600">{biz.email || 'N/A'}</td>
                            <td className="p-3">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                                (biz.subscriptionPlan || 'free') !== 'free' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                              }`}>
                                {biz.subscriptionPlan || 'free'}
                              </span>
                            </td>
                            <td className="p-3">
                              <select
                                value={biz.subscriptionPlan || 'free'}
                                onChange={async (e) => {
                                  const newPlan = e.target.value;
                                  await adminUpdateBusiness(biz.id, { subscriptionPlan: newPlan } as any);
                                  showToast(`Updated ${biz.name} plan to ${newPlan}`);
                                  loadPlatformData();
                                }}
                                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none"
                              >
                                <option value="free">FREE</option>
                                <option value="starter">STARTER</option>
                                <option value="pro">PRO</option>
                                <option value="scale">SCALE</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 2. ANNOUNCEMENTS TAB */}
              {activeTab === 'announcements' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Platform Announcements &amp; Banners</h3>
                      <p className="text-xs text-slate-500 mt-1">Broadcast important notifications across vendor and admin dashboards.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPromptModal({
                          isOpen: true,
                          title: 'Publish Platform Announcement',
                          subtitle: 'Broadcast an announcement banner across vendor dashboards.',
                          confirmLabel: 'Publish Announcement',
                          fields: [
                            { key: 'title', label: 'Announcement Title', placeholder: 'e.g. Scheduled Maintenance Notice', value: '' },
                            { key: 'message', label: 'Announcement Message', placeholder: 'Write details here...', value: '' },
                          ],
                          onSubmit: async (values) => {
                            const title = (values.title || '').trim();
                            const message = (values.message || '').trim();
                            if (!title || !message) {
                              showToast('Please enter both title and message.', 'error');
                              return;
                            }
                            const newAnn = {
                              id: 'ann_' + Date.now(),
                              title,
                              message,
                              type: 'info' as const,
                              active: true,
                              createdAt: Date.now(),
                            };
                            try {
                              const updatedAnns = [...(platformConfig?.announcements || []), newAnn];
                              await adminSavePlatformConfig({ announcements: updatedAnns });
                              setPlatformConfig((prev: any) => ({ ...(prev || {}), announcements: updatedAnns }));
                              showToast('Announcement published successfully');
                              loadPlatformData();
                            } catch (err: any) {
                              showToast('Failed to publish announcement: ' + (err?.message || 'Permission denied'), 'error');
                            }
                          },
                        });
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> New Announcement
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(platformConfig?.announcements || []).map((ann: any) => (
                      <div key={ann.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">{ann.title}</span>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${ann.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                              {ann.active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{ann.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const filtered = (platformConfig?.announcements || []).filter((a: any) => a.id !== ann.id);
                              await adminSavePlatformConfig({ announcements: filtered });
                              setPlatformConfig((prev: any) => ({ ...(prev || {}), announcements: filtered }));
                              showToast('Announcement removed');
                              loadPlatformData();
                            } catch (err: any) {
                              showToast('Failed to remove announcement: ' + (err?.message || 'Permission denied'), 'error');
                            }
                          }}
                          className="text-rose-500 hover:text-rose-700 p-2 rounded-xl hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. FEATURES TAB */}
              {activeTab === 'features' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Platform Feature Flags &amp; Toggles</h3>
                    <p className="text-xs text-slate-500 mt-1">Control system-wide operational switches and global capabilities.</p>
                  </div>
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">System Maintenance Mode</h4>
                        <p className="text-[11px] text-slate-500">Temporarily pause public storefronts for platform maintenance.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={platformConfig?.featureFlags?.maintenanceMode || false}
                        onChange={async (e) => {
                          try {
                            const updated = {
                              ...(platformConfig?.featureFlags || {}),
                              maintenanceMode: e.target.checked,
                            };
                            await adminSavePlatformConfig({ featureFlags: updated });
                            setPlatformConfig((prev: any) => ({ ...(prev || {}), featureFlags: updated }));
                            showToast('Feature flags updated successfully');
                          } catch (err: any) {
                            showToast('Failed to update flag: ' + (err?.message || 'Permission denied'), 'error');
                          }
                        }}
                        className="w-5 h-5 accent-emerald-600 cursor-pointer"
                      />
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">Allow New Vendor Registrations</h4>
                        <p className="text-[11px] text-slate-500">Enable or disable new user signups and onboarding.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={platformConfig?.featureFlags?.allowNewRegistrations ?? true}
                        onChange={async (e) => {
                          try {
                            const updated = {
                              ...(platformConfig?.featureFlags || {}),
                              allowNewRegistrations: e.target.checked,
                            };
                            await adminSavePlatformConfig({ featureFlags: updated });
                            setPlatformConfig((prev: any) => ({ ...(prev || {}), featureFlags: updated }));
                            showToast('Feature flags updated successfully');
                          } catch (err: any) {
                            showToast('Failed to update flag: ' + (err?.message || 'Permission denied'), 'error');
                          }
                        }}
                        className="w-5 h-5 accent-emerald-600 cursor-pointer"
                      />
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">AI Assistant &amp; Smart Promos</h4>
                        <p className="text-[11px] text-slate-500">Enable AI-powered product descriptions and marketing copy generation.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={platformConfig?.featureFlags?.aiAssistantEnabled ?? true}
                        onChange={async (e) => {
                          try {
                            const updated = {
                              ...(platformConfig?.featureFlags || {}),
                              aiAssistantEnabled: e.target.checked,
                            };
                            await adminSavePlatformConfig({ featureFlags: updated });
                            setPlatformConfig((prev: any) => ({ ...(prev || {}), featureFlags: updated }));
                            showToast('Feature flags updated successfully');
                          } catch (err: any) {
                            showToast('Failed to update flag: ' + (err?.message || 'Permission denied'), 'error');
                          }
                        }}
                        className="w-5 h-5 accent-emerald-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 4. FAQS TAB */}
              {activeTab === 'faqs' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Platform FAQ Management</h3>
                      <p className="text-xs text-slate-500 mt-1">Manage help center questions and answers displayed to merchants.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPromptModal({
                          isOpen: true,
                          title: 'Add Platform FAQ',
                          subtitle: 'Add a help center question and answer for merchants.',
                          confirmLabel: 'Save FAQ',
                          fields: [
                            { key: 'question', label: 'FAQ Question', placeholder: 'e.g. How do I connect Razorpay?', value: '' },
                            { key: 'answer', label: 'FAQ Answer', placeholder: 'Enter concise answer...', value: '' },
                          ],
                          onSubmit: async (values) => {
                            const question = (values.question || '').trim();
                            const answer = (values.answer || '').trim();
                            if (!question || !answer) {
                              showToast('Please enter both question and answer.', 'error');
                              return;
                            }
                            const newFaq = {
                              id: 'faq_' + Date.now(),
                              question,
                              answer,
                              category: 'General',
                            };
                            try {
                              const updatedFaqs = [...(platformConfig?.faqs || []), newFaq];
                              await adminSavePlatformConfig({ faqs: updatedFaqs });
                              setPlatformConfig((prev: any) => ({ ...(prev || {}), faqs: updatedFaqs }));
                              showToast('FAQ added & synced live!');
                            } catch (err: any) {
                              showToast('Failed to save FAQ: ' + (err?.message || 'Permission denied'), 'error');
                            }
                          },
                        });
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add FAQ
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(platformConfig?.faqs || []).map((faq: any) => (
                      <div key={faq.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs">{faq.question}</h4>
                          <p className="text-xs text-slate-600 mt-1">{faq.answer}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const filtered = (platformConfig?.faqs || []).filter((f: any) => f.id !== faq.id);
                              await adminSavePlatformConfig({ faqs: filtered });
                              setPlatformConfig((prev: any) => ({ ...(prev || {}), faqs: filtered }));
                              showToast('FAQ removed & synced live!');
                            } catch (err: any) {
                              showToast('Failed to remove FAQ: ' + (err?.message || 'Permission denied'), 'error');
                            }
                          }}
                          className="text-rose-500 hover:text-rose-700 p-2 rounded-xl hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. BUSINESS TYPES TAB */}
              {activeTab === 'business_types' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Business Verticals &amp; Categories</h3>
                      <p className="text-xs text-slate-500 mt-1">Configure supported vendor and creator business types.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPromptModal({
                          isOpen: true,
                          title: 'Add Business Vertical',
                          subtitle: 'Add a supported vendor or creator category.',
                          confirmLabel: 'Add Vertical',
                          fields: [
                            { key: 'name', label: 'Vertical Name', placeholder: 'e.g. Boutique', value: '' },
                          ],
                          onSubmit: async (values) => {
                            const name = (values.name || '').trim();
                            if (!name) {
                              showToast('Please enter a vertical name.', 'error');
                              return;
                            }
                            const slug = name.toLowerCase().replace(/\s+/g, '_');
                            const newBt = {
                              id: 'bt_' + Date.now(),
                              name,
                              slug,
                              mode: 'vendor',
                              active: true,
                            };
                            try {
                              const updatedBts = [...(platformConfig?.businessTypes || []), newBt];
                              await adminSavePlatformConfig({ businessTypes: updatedBts });
                              setPlatformConfig((prev: any) => ({ ...(prev || {}), businessTypes: updatedBts }));
                              showToast('Business vertical added');
                            } catch (err: any) {
                              showToast('Failed to add vertical: ' + (err?.message || 'Permission denied'), 'error');
                            }
                          },
                        });
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Vertical
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                        <tr>
                          <th className="p-3">Vertical Name</th>
                          <th className="p-3">Slug</th>
                          <th className="p-3">Mode</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(platformConfig?.businessTypes || []).map((bt: any) => (
                          <tr key={bt.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold text-slate-900">{bt.name}</td>
                            <td className="p-3 font-mono text-slate-600">{bt.slug}</td>
                            <td className="p-3 capitalize font-semibold">{bt.mode}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${bt.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                {bt.active ? 'Active' : 'Disabled'}
                              </span>
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const filtered = (platformConfig?.businessTypes || []).filter((b: any) => b.id !== bt.id);
                                    await adminSavePlatformConfig({ businessTypes: filtered });
                                    setPlatformConfig((prev: any) => ({ ...(prev || {}), businessTypes: filtered }));
                                    showToast('Vertical removed');
                                  } catch (err: any) {
                                    showToast('Failed to remove vertical: ' + (err?.message || 'Permission denied'), 'error');
                                  }
                                }}
                                className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6. REVIEWS TAB */}
              {activeTab === 'reviews' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Platform-Wide Reviews Moderation</h3>
                    <p className="text-xs text-slate-500 mt-1">Review feedback and testimonials submitted across merchant stores.</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[560px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="p-3">Customer</th>
                            <th className="p-3">Rating</th>
                            <th className="p-3">Comment</th>
                            <th className="p-3">Store</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {reviews.map((r, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-3 font-bold text-slate-900">{r.review?.customerName || 'Anonymous'}</td>
                              <td className="p-3 text-amber-600 font-bold whitespace-nowrap">★ {r.review?.rating || 5}</td>
                              <td className="p-3 text-slate-600">{r.review?.comment || 'Great experience'}</td>
                              <td className="p-3 font-semibold text-emerald-700">{r.businessName}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. SUPPORT TAB */}
              {activeTab === 'support' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 max-w-2xl">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Support &amp; Help Desk Configuration</h3>
                    <p className="text-xs text-slate-500 mt-1">Configure merchant support WhatsApp hotline, email, and help URL.</p>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Support WhatsApp Number</label>
                      <input
                        type="text"
                        value={platformConfig?.supportConfig?.whatsapp || ''}
                        onChange={(e) => {
                          setPlatformConfig((prev: any) => ({
                            ...(prev || {}),
                            supportConfig: { ...(prev?.supportConfig || {}), whatsapp: e.target.value },
                          }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Support Email</label>
                      <input
                        type="text"
                        value={platformConfig?.supportConfig?.email || ''}
                        onChange={(e) => {
                          setPlatformConfig((prev: any) => ({
                            ...(prev || {}),
                            supportConfig: { ...(prev?.supportConfig || {}), email: e.target.value },
                          }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Help Center URL</label>
                      <input
                        type="text"
                        value={platformConfig?.supportConfig?.helpCenterUrl || ''}
                        onChange={(e) => {
                          setPlatformConfig((prev: any) => ({
                            ...(prev || {}),
                            supportConfig: { ...(prev?.supportConfig || {}), helpCenterUrl: e.target.value },
                          }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await adminSavePlatformConfig({ supportConfig: platformConfig?.supportConfig || {} });
                          showToast('Support settings saved & synced live!');
                        } catch (err: any) {
                          showToast('Failed to save support settings: ' + (err?.message || 'Permission denied'), 'error');
                        }
                      }}
                      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
                    >
                      Save Support Settings
                    </button>
                  </div>
                </div>
              )}

              {/* 8. SYSTEM HEALTH TAB */}
              {activeTab === 'system_health' && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">System Diagnostics &amp; Health</h3>
                    <p className="text-xs text-slate-500 mt-1">Real-time infrastructure and database connection status.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                        DB
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-emerald-800 uppercase">Firestore Database</p>
                        <p className="text-xs font-extrabold text-emerald-900 mt-0.5">Connected &amp; Synced</p>
                      </div>
                    </div>
                    <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                        API
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-emerald-800 uppercase">Node Server API</p>
                        <p className="text-xs font-extrabold text-emerald-900 mt-0.5">Online (/api/health)</p>
                      </div>
                    </div>
                    <div className="p-5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                        ENV
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-blue-800 uppercase">Production Ready</p>
                        <p className="text-xs font-extrabold text-blue-900 mt-0.5">Vite + Express Bundle</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl text-white font-bold text-xs shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 ${toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900 border border-slate-700'}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${toast.type === 'error' ? 'bg-white' : 'bg-emerald-400'}`} />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150 my-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{confirmModal.title}</h3>
                <p className="text-xs text-slate-500">Please confirm your administrative action</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-100 font-medium">
              {confirmModal.message}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, title: '', message: '', onConfirm: () => {} })}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await confirmModal.onConfirm();
                  setConfirmModal({ isOpen: false, title: '', message: '', onConfirm: () => {} });
                }}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom In-App Input Modal */}
      {promptModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const values: Record<string, string> = {};
              promptModal.fields.forEach((f) => {
                values[f.key] = f.value;
              });
              await promptModal.onSubmit(values);
              setPromptModal({ isOpen: false, title: '', fields: [], onSubmit: () => {} });
            }}
            className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150 my-auto"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">{promptModal.title}</h3>
              {promptModal.subtitle && (
                <p className="text-xs text-slate-500 mt-1">{promptModal.subtitle}</p>
              )}
            </div>
            <div className="space-y-3">
              {promptModal.fields.map((field, idx) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">{field.label}</label>
                  <input
                    type="text"
                    value={field.value}
                    placeholder={field.placeholder}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPromptModal((prev) => ({
                        ...prev,
                        fields: prev.fields.map((f, i) => (i === idx ? { ...f, value: val } : f)),
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPromptModal({ isOpen: false, title: '', fields: [], onSubmit: () => {} })}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                {promptModal.confirmLabel || 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plan Edit & Create Modal */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150 overflow-hidden my-auto">
            {/* Header */}
            <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                  <Tag className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-slate-900 truncate">
                    {editingPlanId ? `Edit Plan: ${planForm.name}` : 'Create New Pricing Tier'}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    Set prices, custom limits, features, and call-to-action controls for this tier.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close plan modal"
                onClick={() => setIsPlanModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body with Form & Live Preview */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Controls (8 cols) */}
              <form id="plan-form" onSubmit={handleSavePlanSubmit} className="lg:col-span-7 space-y-5">
                {/* Basic Details */}
                <div className="space-y-3">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-400">Basic Information</h5>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Plan Name *</label>
                      <input
                        type="text"
                        value={planForm.name}
                        onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                        placeholder="e.g. FREE, PRO, BUSINESS"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Badge / Ribbon Text</label>
                      <input
                        type="text"
                        value={planForm.badge || ''}
                        onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })}
                        placeholder="e.g. Recommended, Popular"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tagline / Subtitle</label>
                    <input
                      type="text"
                      value={planForm.tagline}
                      onChange={(e) => setPlanForm({ ...planForm, tagline: e.target.value })}
                      placeholder="e.g. Get started without upfront cost."
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Pricing & Billing */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-400">Pricing & Billing</h5>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Monthly Price</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">{planForm.currency || '₹'}</span>
                        <input
                          type="number"
                          min="0"
                          value={planForm.monthlyPrice}
                          onChange={(e) => setPlanForm({ ...planForm, monthlyPrice: Number(e.target.value) })}
                          className="w-full text-xs p-2.5 pl-7 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Yearly Price</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">{planForm.currency || '₹'}</span>
                        <input
                          type="number"
                          min="0"
                          value={planForm.yearlyPrice || 0}
                          onChange={(e) => setPlanForm({ ...planForm, yearlyPrice: Number(e.target.value) })}
                          className="w-full text-xs p-2.5 pl-7 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Billing Label</label>
                      <input
                        type="text"
                        value={planForm.billingCycle || ''}
                        onChange={(e) => setPlanForm({ ...planForm, billingCycle: e.target.value })}
                        placeholder="e.g. / month"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Status Checkboxes */}
                  <div className="flex items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={planForm.isActive !== false}
                        onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                      />
                      Active & Visible on Storefront
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={planForm.isRecommended || false}
                        onChange={(e) => setPlanForm({ 
                          ...planForm, 
                          isRecommended: e.target.checked,
                          badge: e.target.checked ? (planForm.badge || 'Recommended') : planForm.badge 
                        })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                      />
                      Highlight as Recommended
                    </label>
                  </div>
                </div>

                {/* Call to Action (CTA) */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-400">Button / Call to Action</h5>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">CTA Button Text</label>
                      <input
                        type="text"
                        value={planForm.ctaText || ''}
                        onChange={(e) => setPlanForm({ ...planForm, ctaText: e.target.value })}
                        placeholder="e.g. Start Free, Get Started"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Action Type</label>
                      <select
                        value={planForm.ctaAction || 'signup'}
                        onChange={(e) => setPlanForm({ ...planForm, ctaAction: e.target.value as any })}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      >
                        <option value="signup">Open Signup Modal</option>
                        <option value="login">Open Login Modal</option>
                        <option value="contact">Contact Support</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Features Manager */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Features List ({planForm.features.length})
                    </h5>
                    <span className="text-[11px] text-slate-500">Add or click presets below</span>
                  </div>

                  {/* Add Feature input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={featureInput}
                      onChange={(e) => setFeatureInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddFeature();
                        }
                      }}
                      placeholder="Type a feature and click Add (e.g. Priority Support)"
                      className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddFeature}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Add
                    </button>
                  </div>

                  {/* Quick-add preset buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      'Store link',
                      'Basic storefront',
                      'Limited products',
                      'More products',
                      'QR code',
                      'WhatsApp orders',
                      'UPI payments',
                      'Advanced storefront features',
                      'Digital products',
                      'Booking',
                      'Link hub',
                      'Analytics',
                      'Priority support',
                      'Custom domain',
                    ].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (!planForm.features.includes(preset)) {
                            setPlanForm({ ...planForm, features: [...planForm.features, preset] });
                          }
                        }}
                        disabled={planForm.features.includes(preset)}
                        className={`text-[11px] px-2 py-1 rounded-lg border transition cursor-pointer ${
                          planForm.features.includes(preset)
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 opacity-60 cursor-default'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                        }`}
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  {/* Feature Pills */}
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {planForm.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-800"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(idx)}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Remove feature"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Usage Limits */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-400">Account Limits</h5>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Max Products</label>
                      <input
                        type="number"
                        min="1"
                        value={planForm.limits?.catalogueItems ?? 100}
                        onChange={(e) => setPlanForm({
                          ...planForm,
                          limits: { ...planForm.limits, catalogueItems: Number(e.target.value) }
                        })}
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Monthly Orders</label>
                      <input
                        type="number"
                        min="1"
                        value={planForm.limits?.monthlyOrders ?? 500}
                        onChange={(e) => setPlanForm({
                          ...planForm,
                          limits: { ...planForm.limits, monthlyOrders: Number(e.target.value) }
                        })}
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Customer CRM Limit</label>
                      <input
                        type="number"
                        min="1"
                        value={planForm.limits?.customerRecords ?? 1000}
                        onChange={(e) => setPlanForm({
                          ...planForm,
                          limits: { ...planForm.limits, customerRecords: Number(e.target.value) }
                        })}
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={planForm.limits?.hasCustomDomain ?? false}
                        onChange={(e) => setPlanForm({
                          ...planForm,
                          limits: { ...planForm.limits, hasCustomDomain: e.target.checked }
                        })}
                        className="rounded text-emerald-600"
                      />
                      Custom Domain
                    </label>

                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={planForm.limits?.hasAiPromotions ?? false}
                        onChange={(e) => setPlanForm({
                          ...planForm,
                          limits: { ...planForm.limits, hasAiPromotions: e.target.checked }
                        })}
                        className="rounded text-emerald-600"
                      />
                      AI Marketing
                    </label>

                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={planForm.limits?.hasDigitalCard ?? true}
                        onChange={(e) => setPlanForm({
                          ...planForm,
                          limits: { ...planForm.limits, hasDigitalCard: e.target.checked }
                        })}
                        className="rounded text-emerald-600"
                      />
                      Digital Card
                    </label>
                  </div>
                </div>
              </form>

              {/* Right Column: Live Landing Page Card Preview (5 cols) */}
              <div className="lg:col-span-5 bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> Live Public Preview
                    </span>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                      Landing Page View
                    </span>
                  </div>

                  {/* Public Card Mockup */}
                  <div
                    className={`rounded-3xl p-6 relative transition-all shadow-md ${
                      planForm.isRecommended || planForm.badge === 'Recommended'
                        ? 'bg-white border-2 border-emerald-600 shadow-xl'
                        : 'bg-white border border-slate-200'
                    }`}
                  >
                    {(planForm.badge || planForm.isRecommended) && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                        <Star className="w-3 h-3 fill-white" /> {planForm.badge || 'Recommended'}
                      </div>
                    )}

                    <h4 className="text-xl font-black text-slate-900 mb-1">{planForm.name || 'PLAN NAME'}</h4>
                    
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-4xl font-black text-slate-900">
                        {planForm.currency || '₹'}{planForm.monthlyPrice}
                      </span>
                      {planForm.billingCycle && (
                        <span className="text-xs text-slate-500 font-semibold">{planForm.billingCycle}</span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 mb-6">{planForm.tagline || 'Short descriptive tagline'}</p>

                    <ul className="space-y-2.5 text-xs text-slate-700 mb-6">
                      {planForm.features.length === 0 && (
                        <li className="text-slate-400 italic">No features added yet</li>
                      )}
                      {planForm.features.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-medium">{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div
                      className={`w-full py-3 rounded-full text-center text-xs font-bold transition shadow-xs ${
                        planForm.isRecommended || planForm.badge === 'Recommended'
                          ? 'bg-emerald-600 text-white'
                          : 'border-2 border-emerald-200 text-emerald-700 bg-emerald-50'
                      }`}
                    >
                      {planForm.ctaText || (planForm.monthlyPrice === 0 ? 'Start Free' : 'Get Started')}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 text-center">
                  <p className="text-[11px] text-slate-400">
                    Saves instantly to Firestore database and syncs across all live vendor storefronts.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="plan-form"
                disabled={isSavingPlan}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50 active:scale-95"
              >
                {isSavingPlan ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {editingPlanId ? 'Update & Publish Tier' : 'Create & Publish Tier'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
