import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Loader2,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import {
  createBusiness,
  generateSlug,
  getBusinessBySlug,
  getCanonicalPageBeeUrl,
  isSlugBlocked,
  updateBusinessProfile,
} from '../../services/firebaseService';
import { auth } from '../../config/firebase';
import {
  MARKET_PRESETS,
  MarketPresetId,
  getMarketPresetById,
  seedMarketPresetContent,
} from '../../utils/marketPresets';
import { BUSINESS_TYPES } from '../../services/businessConfig';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import { SPECIALIZED_TEMPLATE_META } from '../../utils/specializedTemplateDefaults';
import { buildStrictSingleIntentConfig, normalizeIntent } from '../../utils/intentRouting';

interface AgencyManagerProps {
  businesses: BusinessProfile[];
  selectedBusiness: BusinessProfile;
  onSelectBusiness: (business: BusinessProfile) => void;
  onOpenSettings?: (business: BusinessProfile) => void;
  onBusinessCreated: (business: BusinessProfile) => void;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onOpenStorefront: (slug: string) => void;
}

type PrintFormatId = 'raw_qr' | 'visiting_card' | 'table_standee' | 'flex_banner';

const PRINT_FORMATS: {
  id: PrintFormatId;
  label: string;
  sizeNote: string;
  width: number;
  height: number;
}[] = [
  { id: 'table_standee', label: 'Table Standee', sizeNote: '1080 × 1520 px', width: 1080, height: 1520 },
  { id: 'visiting_card', label: 'Visiting Card', sizeNote: '1050 × 600 px', width: 1050, height: 600 },
  { id: 'flex_banner', label: 'Flex Banner', sizeNote: '1600 × 900 px', width: 1600, height: 900 },
  { id: 'raw_qr', label: 'Plain High-Res QR', sizeNote: '1200 × 1200 px', width: 1200, height: 1200 },
];

export const AgencyManager: React.FC<AgencyManagerProps> = ({
  businesses,
  selectedBusiness,
  onSelectBusiness,
  onOpenSettings,
  onBusinessCreated,
  onBusinessUpdated,
  onOpenStorefront,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'trial' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // New Client Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientSlug, setClientSlug] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientCity, setClientCity] = useState('');
  const [clientPreset, setClientPreset] = useState<
    | MarketPresetId
    | 'bio'
    | 'storefront'
    | 'portfolio'
    | 'affiliate'
    | 'reviews'
    | 'rate_card'
    | 'digital_products'
    | 'bookings'
    | 'events'
    | 'quotes'
    | 'membership_passes'
    | 'offers'
    | 'forms'
  >('storefront');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // High-Res Print QR Modal state
  const [qrClient, setQrClient] = useState<BusinessProfile | null>(null);
  const [printFormat, setPrintFormat] = useState<PrintFormatId>('table_standee');
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);

  const visibleBusinesses = useMemo(
    () => (businesses || []).filter((b) => b.status !== 'deleted'),
    [businesses]
  );

  const isPageDraft = (b: BusinessProfile) =>
    b.status === 'draft' || b.publicProfileStatus === 'draft' || b.isPublished === false;

  const getPageCategoryLabel = (b: BusinessProfile): string => {
    if (b.specializedTemplate && SPECIALIZED_TEMPLATE_META[b.specializedTemplate]) {
      return SPECIALIZED_TEMPLATE_META[b.specializedTemplate].shortTitle;
    }
    return (BUSINESS_TYPES[b.type] || BUSINESS_TYPES.retail).label;
  };

  const getPageCategoryKey = (b: BusinessProfile): string => {
    if (b.specializedTemplate) return `tpl:${b.specializedTemplate}`;
    return `type:${b.type || 'retail'}`;
  };

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    visibleBusinesses.forEach((b) => {
      map.set(getPageCategoryKey(b), getPageCategoryLabel(b));
    });
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [visibleBusinesses]);

  const stats = useMemo(() => {
    const active = visibleBusinesses.filter((b) => !isPageDraft(b)).length;
    const trial = visibleBusinesses.filter((b) => b.subscriptionStatus === 'trial').length;
    const draft = visibleBusinesses.filter((b) => isPageDraft(b)).length;
    return { total: visibleBusinesses.length, active, trial, draft };
  }, [visibleBusinesses]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleBusinesses.filter((b) => {
      const draft = isPageDraft(b);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && !draft) ||
        (statusFilter === 'trial' && b.subscriptionStatus === 'trial') ||
        (statusFilter === 'draft' && draft);

      if (!matchesStatus) return false;
      if (categoryFilter !== 'all' && getPageCategoryKey(b) !== categoryFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        (b.slug || '').toLowerCase().includes(q) ||
        (b.city || '').toLowerCase().includes(q) ||
        getPageCategoryLabel(b).toLowerCase().includes(q)
      );
    });
  }, [visibleBusinesses, searchQuery, statusFilter, categoryFilter]);

  const handleCopyUrl = (biz: BusinessProfile) => {
    const url = getCanonicalPageBeeUrl(biz);
    navigator.clipboard.writeText(url);
    setCopiedId(biz.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleToggleStatus = async (biz: BusinessProfile) => {
    const nextIsLive = isPageDraft(biz);
    const nextStatus: BusinessProfile['status'] = nextIsLive ? 'active' : 'draft';
    const nextProfileStatus: BusinessProfile['publicProfileStatus'] = nextIsLive ? 'published' : 'draft';
    setUpdatingStatusId(biz.id);
    try {
      await updateBusinessProfile(biz.id, {
        status: nextStatus,
        publicProfileStatus: nextProfileStatus,
        isPublished: nextIsLive,
        storefrontActive: nextIsLive,
      });
      onBusinessUpdated({
        ...biz,
        status: nextStatus,
        publicProfileStatus: nextProfileStatus,
        isPublished: nextIsLive,
        storefrontActive: nextIsLive,
      });
    } catch (err) {
      console.error('Page publish status update failed:', err);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const cleanName = clientName.trim();
    const cleanSlug = generateSlug(clientSlug || cleanName);
    const cleanPhone = sanitizePhoneNumberInput(clientPhone);

    if (cleanName.length < 2) {
      setCreateError('Please enter the page, store, or event name.');
      return;
    }
    if (!cleanSlug || cleanSlug.length < 2) {
      setCreateError('Please enter a valid URL slug (at least 2 characters).');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 10) {
      setCreateError('Please enter a valid 10-digit WhatsApp or phone number.');
      return;
    }
    if (!auth.currentUser?.uid) {
      setCreateError('You must be signed in to create a page or store.');
      return;
    }

    setIsCreating(true);
    try {
      // Check reserved/blocked slugs and existing URL collisions before creating
      const localCollision = visibleBusinesses.some(
        (b) => (b.slug || '').trim().toLowerCase() === cleanSlug.toLowerCase()
      );
      if (localCollision) {
        setCreateError(`The URL slug "pagebee.in/${cleanSlug}" is already used by one of your pages. Please choose another.`);
        setIsCreating(false);
        return;
      }

      const blocked = await isSlugBlocked(cleanSlug);
      if (blocked) {
        setCreateError(`The URL slug "pagebee.in/${cleanSlug}" is reserved. Please try a different name.`);
        setIsCreating(false);
        return;
      }

      const existing = await getBusinessBySlug(cleanSlug);
      if (existing && existing.status !== 'deleted') {
        setCreateError(`The URL slug "pagebee.in/${cleanSlug}" is already taken. Please try a unique slug.`);
        setIsCreating(false);
        return;
      }
      const preset = getMarketPresetById(clientPreset);
      const intentId = preset
        ? normalizeIntent(preset.specializedTemplate) || 'storefront'
        : clientPreset;
      const strict = buildStrictSingleIntentConfig(intentId, preset?.businessType);
      const isCreator = strict.profileType === 'creator';

      const newBiz = await createBusiness({
        ownerId: auth.currentUser.uid,
        name: cleanName,
        slug: cleanSlug,
        username: cleanSlug,
        pageType: preset?.specializedTemplate || strict.specializedTemplate || intentId,
        profileType: strict.profileType,
        type: strict.businessType,
        tagline: preset?.sampleTagline || `Official page for ${cleanName}`,
        description: preset?.description || `Managed via PageBee.in`,
        phone: cleanPhone,
        whatsapp: cleanPhone,
        city: clientCity.trim() || undefined,
        address: clientCity.trim() || undefined,
        currency: 'INR',
        currencySymbol: '₹',
        deliveryAvailable: false,
        themeColor: '#14532D',
        primaryDestination: strict.primaryDestination || (isCreator ? 'biolink' : 'store'),
        status: 'active',
        publicProfileStatus: 'published',
        isPublished: true,
        storefrontActive: true,
        subscriptionStatus: 'trial',
        subscriptionPlan: 'trial',
        enabledModules: strict.enabledModules,
        modules: strict.modules,
        enabledSections: strict.enabledSections,
        publicPageConfig: strict.publicPageConfig,
        specializedTemplate: preset?.specializedTemplate || strict.specializedTemplate,
        creatorModulesConfig: isCreator && !preset ? strict.creatorModulesConfig : undefined,
      });

      if (preset) {
        await seedMarketPresetContent(newBiz, preset.id);
      }

      onBusinessCreated(newBiz);
      setIsCreateOpen(false);
      setClientName('');
      setClientSlug('');
      setClientPhone('');
      setClientCity('');
      setQrClient(newBiz);
      setPrintFormat('table_standee');
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create client page. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // Generate crisp high-res Print PNG data URL on canvas whenever modal opens or format changes
  useEffect(() => {
    if (!qrClient) return;
    let cancelled = false;

    const buildPrintAsset = async () => {
      setIsGeneratingQr(true);
      try {
        const format = PRINT_FORMATS.find((f) => f.id === printFormat) || PRINT_FORMATS[0];
        const canonicalUrl = getCanonicalPageBeeUrl(qrClient);
        const qrTargetUrl = `${canonicalUrl}${canonicalUrl.includes('?') ? '&' : '?'}src=qr`;
        const displayHost = canonicalUrl.replace(/^https?:\/\//, '');

        const qrSize =
          printFormat === 'raw_qr'
            ? 1040
            : printFormat === 'visiting_card'
            ? 380
            : printFormat === 'flex_banner'
            ? 620
            : 680;

        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, qrTargetUrl, {
          width: qrSize,
          margin: 2,
          color: { dark: '#14532D', light: '#FFFFFF' },
          errorCorrectionLevel: 'H',
        });

        const canvas = document.createElement('canvas');
        canvas.width = format.width;
        canvas.height = format.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clean white background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const safeName = qrClient.name.slice(0, 34);
        const safeSub = (qrClient.tagline || qrClient.city || 'Scan to view our live page').slice(0, 62);

        if (printFormat === 'raw_qr') {
          ctx.drawImage(qrCanvas, 80, 80, 1040, 1040);
        } else if (printFormat === 'visiting_card') {
          // Left Forest Green accent bar
          ctx.fillStyle = '#14532D';
          ctx.fillRect(0, 0, 26, canvas.height);
          // Right QR panel tint
          ctx.fillStyle = '#F6FAF7';
          ctx.fillRect(610, 0, 440, canvas.height);
          // Border line
          ctx.strokeStyle = '#DCE8DF';
          ctx.lineWidth = 3;
          ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);

          // Left text
          ctx.fillStyle = '#14532D';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText('PAGEBEE.IN DIGITAL CARD', 72, 130);

          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 46px sans-serif';
          ctx.fillText(safeName.slice(0, 22), 72, 225);

          ctx.fillStyle = '#475569';
          ctx.font = '24px sans-serif';
          ctx.fillText(safeSub.slice(0, 36), 72, 285);

          if (qrClient.phone || qrClient.whatsapp) {
            ctx.fillStyle = '#0F172A';
            ctx.font = 'bold 26px sans-serif';
            ctx.fillText(`WhatsApp: ${qrClient.whatsapp || qrClient.phone}`, 72, 395);
          }

          ctx.fillStyle = '#14532D';
          ctx.font = 'bold 24px monospace';
          ctx.fillText(displayHost, 72, 470);

          // Right QR
          ctx.drawImage(qrCanvas, 640, 95, 380, 380);
          ctx.fillStyle = '#14532D';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('SCAN WITH CAMERA', 830, 520);
          ctx.textAlign = 'left';
        } else if (printFormat === 'flex_banner') {
          // Bold top bar
          ctx.fillStyle = '#14532D';
          ctx.fillRect(0, 0, canvas.width, 190);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 58px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(safeName, canvas.width / 2, 112);
          ctx.font = '26px sans-serif';
          ctx.fillStyle = '#BBF7D0';
          ctx.fillText('SCAN TO VIEW MENU, CATALOG & CONTACT DIRECTLY', canvas.width / 2, 160);

          // Left info block
          ctx.textAlign = 'left';
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 42px sans-serif';
          ctx.fillText('Instant Digital Access', 100, 360);

          ctx.fillStyle = '#475569';
          ctx.font = '30px sans-serif';
          ctx.fillText(safeSub.slice(0, 42), 100, 425);

          if (qrClient.phone || qrClient.whatsapp) {
            ctx.fillStyle = '#14532D';
            ctx.font = 'bold 34px sans-serif';
            ctx.fillText(`Call / WhatsApp: ${qrClient.whatsapp || qrClient.phone}`, 100, 540);
          }

          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 32px monospace';
          ctx.fillText(displayHost, 100, 625);

          // Right giant QR
          ctx.fillStyle = '#F6FAF7';
          ctx.fillRect(880, 225, 650, 635);
          ctx.strokeStyle = '#14532D';
          ctx.lineWidth = 6;
          ctx.strokeRect(880, 225, 650, 635);
          ctx.drawImage(qrCanvas, 895, 238, 620, 610);
        } else {
          // Table Standee (vertical 1080 x 1520)
          ctx.fillStyle = '#14532D';
          ctx.fillRect(0, 0, canvas.width, 320);

          ctx.textAlign = 'center';
          ctx.fillStyle = '#BBF7D0';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText('SCAN TO EXPLORE', canvas.width / 2, 105);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 62px sans-serif';
          ctx.fillText(safeName.slice(0, 24), canvas.width / 2, 195);

          ctx.fillStyle = '#E2ECE5';
          ctx.font = '28px sans-serif';
          ctx.fillText(safeSub.slice(0, 46), canvas.width / 2, 260);

          // Framed QR
          ctx.fillStyle = '#F6FAF7';
          ctx.fillRect(150, 390, 780, 780);
          ctx.strokeStyle = '#14532D';
          ctx.lineWidth = 10;
          ctx.strokeRect(150, 390, 780, 780);
          ctx.drawImage(qrCanvas, 200, 440, 680, 680);

          // Bottom caption
          ctx.fillStyle = '#14532D';
          ctx.font = 'bold 38px monospace';
          ctx.fillText(displayHost, canvas.width / 2, 1280);

          ctx.fillStyle = '#475569';
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText('No App Required · Instant Phone Camera Scan', canvas.width / 2, 1350);

          ctx.fillStyle = '#14532D';
          ctx.fillRect(0, 1430, canvas.width, 90);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText('Powered by PageBee.in', canvas.width / 2, 1485);
        }

        if (!cancelled) {
          setQrPreviewUrl(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        console.error('Failed to render print QR asset:', err);
      } finally {
        if (!cancelled) setIsGeneratingQr(false);
      }
    };

    buildPrintAsset();
    return () => {
      cancelled = true;
    };
  }, [qrClient, printFormat]);

  const handleDownloadPrintPng = () => {
    if (!qrPreviewUrl || !qrClient) return;
    const a = document.createElement('a');
    a.href = qrPreviewUrl;
    a.download = `${qrClient.slug || 'client'}-${printFormat}-print.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 sm:p-7 rounded-3xl bg-[#14532D] text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/15 text-emerald-100 text-[11px] font-bold uppercase tracking-wider">
            <Store className="w-3.5 h-3.5" />
            Multi-Store &amp; Print QR Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-heading tracking-tight">
            My Pages &amp; Stores
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
            Create, switch, publish, and manage all your stores and client pages (<span className="font-mono text-white">pagebee.in/&#123;slug&#125;</span>) from one workspace, complete with print-ready QR codes for cards, standees, and banners.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setIsCreateOpen(true);
          }}
          className="px-5 min-h-[46px] rounded-xl bg-white hover:bg-[#EDF7F0] text-[#14532D] font-bold text-sm shadow-md transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Create New Page</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Pages & Stores', value: stats.total, icon: Layers },
          { label: 'Live & Published', value: stats.active, icon: Check },
          { label: 'In Trial Setup', value: stats.trial, icon: Sparkles },
          { label: 'Draft / Offline', value: stats.draft, icon: Building2 },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
              <p className="text-2xl font-black text-[#0F172A] tabular-nums mt-0.5">{value}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-[#CFE3D5] text-[#14532D] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Search, Category & Status Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search page name, slug, city, or category..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden"
            />
          </div>

          {categoryOptions.length > 1 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by business category"
              className="px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {([
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Live' },
            { id: 'trial', label: 'Trial' },
            { id: 'draft', label: 'Draft' },
          ] as const).map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                statusFilter === id
                  ? 'bg-[#14532D] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Pages Grid / Empty States */}
      {visibleBusinesses.length === 0 ? (
        <div className="p-10 sm:p-12 text-center bg-white rounded-3xl border border-dashed border-slate-300 space-y-4">
          <Store className="w-11 h-11 text-[#14532D]/40 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-900">Create your first page or store</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Launch a storefront, QR restaurant menu, wedding invite, real estate showcase, coaching notes hub, or trust page with a clean <span className="font-mono font-semibold text-[#14532D]">pagebee.in/&#123;slug&#125;</span> link.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Your First Page</span>
          </button>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-3xl border border-dashed border-slate-300 space-y-3">
          <Search className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No matching pages found</h3>
          <p className="text-xs text-slate-500">
            Try adjusting your search query, category filter, or publish status.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
              setCategoryFilter('all');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map((client) => {
            const isSelected = client.id === selectedBusiness.id;
            const isDraft = isPageDraft(client);
            const canonicalUrl = getCanonicalPageBeeUrl(client);
            const displayUrl = canonicalUrl.replace(/^https?:\/\//, '');
            const categoryLabel = getPageCategoryLabel(client);
            const isSpecialized = Boolean(client.specializedTemplate);

            return (
              <div
                key={client.id}
                className={`p-5 rounded-2xl bg-white border-2 transition flex flex-col justify-between gap-4 shadow-xs ${
                  isSelected ? 'border-[#14532D] ring-2 ring-[#14532D]/10' : 'border-slate-200 hover:border-[#14532D]/50'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#14532D] text-white font-black text-base flex items-center justify-center shrink-0">
                        {client.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#0F172A] truncate">{client.name}</h3>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span
                            className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                              isSpecialized
                                ? 'bg-[#EDF7F0] text-[#14532D] border border-[#CFE3D5]'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {categoryLabel}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold text-[#14532D]">• Active</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={updatingStatusId === client.id}
                      onClick={() => handleToggleStatus(client)}
                      title="Toggle Live / Draft status"
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider cursor-pointer shrink-0 transition ${
                        isDraft
                          ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                          : 'bg-emerald-50 text-[#14532D] border border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {updatingStatusId === client.id ? '...' : isDraft ? 'Draft' : 'Live'}
                    </button>
                  </div>

                  {/* Canonical URL pill */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F6FAF7] border border-[#DCE8DF]">
                    <span className="font-mono text-[11px] font-bold text-[#14532D] truncate">
                      {displayUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(client)}
                      className="text-slate-500 hover:text-[#14532D] p-1 rounded cursor-pointer shrink-0"
                      title="Copy page URL"
                    >
                      {copiedId === client.id ? (
                        <Check className="w-3.5 h-3.5 text-[#14532D]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectBusiness(client)}
                      className="py-2.5 px-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>{isSelected ? 'Open Editor' : 'Switch & Edit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenStorefront(client.slug)}
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-[#F6FAF7] border border-slate-200 text-[#0F172A] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#14532D]" />
                      <span>Preview Live</span>
                    </button>
                  </div>

                  <div className={`grid gap-2 ${onOpenSettings ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setQrClient(client);
                        setPrintFormat('table_standee');
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#14532D]" />
                      <span>Print QR</span>
                    </button>

                    {onOpenSettings && (
                      <button
                        type="button"
                        onClick={() => onOpenSettings(client)}
                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-600" />
                        <span>Settings</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==========================================
          NEW CLIENT PAGE MODAL
          ========================================== */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-black text-[#0F172A] font-heading">Create Client Page</h2>
              <p className="text-xs text-slate-500 mt-1">
                Instantly launch a ready-made <span className="font-mono font-bold text-[#14532D]">pagebee.in/&#123;slug&#125;</span> page with print QR codes.
              </p>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateClient} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Client / Business / Event Name *
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setClientName(next);
                    if (!clientSlug || clientSlug === generateSlug(clientName)) {
                      setClientSlug(generateSlug(next));
                    }
                  }}
                  placeholder="e.g. Sri Sai Family Dhaba"
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Share URL Slug *
                </label>
                <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden focus-within:ring-2 focus-within:ring-[#14532D]">
                  <span className="pl-3.5 text-xs font-mono text-slate-500 select-none">pagebee.in/</span>
                  <input
                    type="text"
                    value={clientSlug}
                    onChange={(e) => setClientSlug(generateSlug(e.target.value))}
                    placeholder="client-slug"
                    className="w-full py-2.5 pr-3 text-xs font-mono font-bold text-[#14532D] bg-transparent focus:outline-hidden"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Client WhatsApp *
                  </label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    City / Area
                  </label>
                  <input
                    type="text"
                    value={clientCity}
                    onChange={(e) => setClientCity(e.target.value)}
                    placeholder="e.g. Hyderabad"
                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Primary Page Purpose
                </label>
                <select
                  value={clientPreset}
                  onChange={(e) => setClientPreset(e.target.value as any)}
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#14532D] focus:bg-white focus:outline-hidden"
                >
                  <option value="bio">Bio Links (@username Hub)</option>
                  <option value="storefront">WhatsApp Store &amp; Catalog</option>
                  <option value="portfolio">Work Portfolio</option>
                  <option value="affiliate">Affiliate Picks</option>
                  <option value="reviews">Customer Reviews</option>
                  <option value="rate_card">QR Menu / Service Rate Card</option>
                  <option value="digital_products">Digital PDFs &amp; Downloads</option>
                  <option value="bookings">1:1 Consultations &amp; Bookings</option>
                  <option value="events">Events &amp; Tickets</option>
                  <option value="quotes">Custom Quotes</option>
                  <option value="membership_passes">Membership Passes</option>
                  <option value="offers">Offers &amp; Coupons</option>
                  <option value="forms">Enquiry Forms</option>
                  {MARKET_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} — {p.badge}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-3.5 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Client Page &amp; Sample Content...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Create Client Page &amp; Open Print QR</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          HIGH-RES PRINT QR STUDIO MODAL
          ========================================== */}
      {qrClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={() => setQrClient(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              aria-label="Close print QR studio"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                <Printer className="w-3.5 h-3.5" />
                Print-Ready QR Generator
              </span>
              <h2 className="text-xl font-black text-[#0F172A] font-heading mt-0.5">
                {qrClient.name}
              </h2>
              <p className="text-xs font-mono text-[#14532D]">
                {getCanonicalPageBeeUrl(qrClient).replace(/^https?:\/\//, '')}
              </p>
            </div>

            {/* Format Picker */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRINT_FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setPrintFormat(fmt.id)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    printFormat === fmt.id
                      ? 'bg-[#14532D] border-[#14532D] text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">{fmt.label}</div>
                  <div className={`text-[10px] mt-0.5 ${printFormat === fmt.id ? 'text-emerald-200' : 'text-slate-400'}`}>
                    {fmt.sizeNote}
                  </div>
                </button>
              ))}
            </div>

            {/* Live High-Res Preview */}
            <div className="bg-[#F6FAF7] border border-[#DCE8DF] rounded-2xl p-4 flex items-center justify-center min-h-[280px]">
              {isGeneratingQr ? (
                <div className="flex flex-col items-center gap-2 text-[#14532D]">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs font-bold">Rendering high-res print PNG...</span>
                </div>
              ) : qrPreviewUrl ? (
                <img
                  src={qrPreviewUrl}
                  alt={`${qrClient.name} ${printFormat} print QR`}
                  className="max-h-[380px] w-auto rounded-lg shadow-md border border-slate-200 bg-white"
                />
              ) : null}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPrintPng}
                disabled={!qrPreviewUrl || isGeneratingQr}
                className="flex-1 py-3 px-4 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Download className="w-4 h-4" />
                <span>Download High-Res Print PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyUrl(qrClient)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedId === qrClient.id ? <Check className="w-4 h-4 text-[#14532D]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId === qrClient.id ? 'Copied URL' : 'Copy URL'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
