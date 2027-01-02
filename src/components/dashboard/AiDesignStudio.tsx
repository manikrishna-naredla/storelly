import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Columns,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Sparkles,
  Upload,
  Wand2,
  ExternalLink,
  AlertCircle,
  Link2,
} from 'lucide-react';
import { auth } from '../../config/firebase';
import type { BusinessProfile, EnabledSectionsConfig, UnifiedSectionKey } from '../../types';
import type {
  AiThemeSuggestion,
  DesignBannerComposition,
  DesignButtonStyle,
  DesignCardRadius,
  DesignCardShadow,
  DesignCategoryKey,
  DesignFontFamily,
  DesignLayoutStyle,
  DesignSpacing,
  DesignStudioConfig,
} from '../../types/designStudio';
import {
  DESIGN_CATEGORY_OPTIONS,
  DESIGN_FONT_OPTIONS,
  buildDefaultDesignStudio,
  detectDesignCategory,
  getBannerCompositionStyle,
  getBannerPatternOverlayStyle,
  getDesignButtonRadiusClass,
  getDesignCardRadiusClass,
  getDesignCardShadowClass,
  getDesignFontCss,
  renderBannerCompositionToBlob,
  resolveDesignStudio,
  resolveEffectiveBackgroundState,
} from '../../utils/designStudio';
import {
  SPECIALIZED_TEMPLATE_META,
  resolveSpecializedData,
} from '../../utils/specializedTemplateDefaults';
import {
  MODULE_THEME_CATEGORY_LABELS,
  MODULE_THEME_PRESETS,
  type ModuleThemeCategory,
  type ModuleThemePreset,
} from '../../utils/moduleThemes';
import {
  UNIFIED_SECTION_DEFINITIONS,
  resolveEnabledSections,
  resolveSectionOrder,
} from '../../utils/sectionVisibility';
import { getCanonicalPageBeeUrl, updateBusinessProfile } from '../../services/firebaseService';
import { uploadToCloudinary } from '../../services/cloudinary';
import { ImageUploadInput } from '../common/ImageUploadInput';
import type { DashboardTab } from './Sidebar';
import { getIntentMetadata, resolveEnabledModuleIds } from '../../utils/intentRouting';

const SECTION_TO_MODULE_ID: Record<UnifiedSectionKey, string> = {
  collections: 'storefront',
  catalog: 'storefront',
  digital_products: 'digital_products',
  offers: 'offers',
  bio_links: 'bio',
  affiliate: 'affiliate',
  vip_club: 'vip_club',
  reviews: 'reviews',
};

interface AiDesignStudioProps {
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onOpenStorefront: () => void;
  onNavigateTab: (tab: DashboardTab) => void;
}

type StudioPanelTab = 'ai_themes' | 'banners' | 'customize' | 'sections';

const STYLE_QUICK_CHIPS = [
  'Minimal & premium white',
  'Warm Indian festive gold',
  'Modern Forest Green trust',
  'Bold vibrant youthful',
  'Soft pastel boutique',
  'Dark luxury editorial',
];

export const AiDesignStudio: React.FC<AiDesignStudioProps> = ({
  business,
  onBusinessUpdated,
  onOpenStorefront,
  onNavigateTab,
}) => {
  const initialConfig = useMemo(() => resolveDesignStudio(business), [business.id]);
  const [config, setConfig] = useState<DesignStudioConfig>(initialConfig);
  const [savedConfig, setSavedConfig] = useState<DesignStudioConfig>(initialConfig);

  const [sectionOrder, setSectionOrder] = useState<UnifiedSectionKey[]>(() =>
    resolveSectionOrder(business)
  );
  const [enabledSections, setEnabledSections] = useState<EnabledSectionsConfig>(() =>
    resolveEnabledSections(business)
  );
  const [savedSectionOrder, setSavedSectionOrder] = useState<UnifiedSectionKey[]>(() =>
    resolveSectionOrder(business)
  );
  const [savedEnabledSections, setSavedEnabledSections] = useState<EnabledSectionsConfig>(() =>
    resolveEnabledSections(business)
  );

  const [activePanel, setActivePanel] = useState<StudioPanelTab>('ai_themes');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  // AI Theme Generator state
  const [categoryKey, setCategoryKey] = useState<DesignCategoryKey>(() =>
    detectDesignCategory(business)
  );
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<ModuleThemeCategory>('creator_affiliate');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(business.moduleThemeId || '');
  const [stylePrompt, setStylePrompt] = useState<string>('');
  const [aiThemes, setAiThemes] = useState<AiThemeSuggestion[]>([]);
  const [isGeneratingThemes, setIsGeneratingThemes] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);

  // AI Banner & Background Generator state
  const [bannerPurpose, setBannerPurpose] = useState<'banner' | 'background'>('banner');
  const [bannerPrompt, setBannerPrompt] = useState<string>('');
  const [bannerOptions, setBannerOptions] = useState<DesignBannerComposition[]>([]);
  const [isGeneratingBanners, setIsGeneratingBanners] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [uploadingBannerId, setUploadingBannerId] = useState<string | null>(null);

  // Save state
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const lastBizIdRef = React.useRef<string>(business.id);
  const lastUpdatedAtRef = React.useRef<number | undefined>(business.updatedAt);

  // Reset cleanly whenever active page changes, or sync external updates when no unsaved edits exist
  useEffect(() => {
    const isSamePage = lastBizIdRef.current === business.id;
    const isSameTimestamp = lastUpdatedAtRef.current === business.updatedAt;
    if (isSamePage && isSameTimestamp) return;

    const currentlyUnsaved =
      JSON.stringify(config) !== JSON.stringify(savedConfig) ||
      JSON.stringify(sectionOrder) !== JSON.stringify(savedSectionOrder) ||
      JSON.stringify(enabledSections) !== JSON.stringify(savedEnabledSections);

    if (isSamePage && currentlyUnsaved) return;

    lastBizIdRef.current = business.id;
    lastUpdatedAtRef.current = business.updatedAt;

    const fresh = resolveDesignStudio(business);
    const freshOrder = resolveSectionOrder(business);
    const freshEnabled = resolveEnabledSections(business);
    setConfig(fresh);
    setSavedConfig(fresh);
    setSectionOrder(freshOrder);
    setSavedSectionOrder(freshOrder);
    setEnabledSections(freshEnabled);
    setSavedEnabledSections(freshEnabled);
    setCategoryKey(fresh.categoryKey || detectDesignCategory(business));
    if (!isSamePage) {
      setAiThemes([]);
      setBannerOptions([]);
      setThemeError(null);
      setBannerError(null);
      setSaveNotice(null);
      setSaveError(null);
    }
  }, [business.id, business.updatedAt]);

  const hasUnsaved =
    JSON.stringify(config) !== JSON.stringify(savedConfig) ||
    JSON.stringify(sectionOrder) !== JSON.stringify(savedSectionOrder) ||
    JSON.stringify(enabledSections) !== JSON.stringify(savedEnabledSections);

  const enabledModuleIds = useMemo(
    () => resolveEnabledModuleIds(business),
    [business.enabledModules, business.modules, business.creatorModulesConfig, business.specializedTemplate, business.profileType]
  );
  const enabledModuleSet = useMemo(() => new Set(enabledModuleIds), [enabledModuleIds]);
  const primaryModuleId =
    business.publicPageConfig?.selectedSingleModule ||
    enabledModuleIds[0] ||
    (business.profileType === 'creator' ? 'bio' : 'storefront');
  const primaryModuleMeta = getIntentMetadata(primaryModuleId);
  const hasStorefront = enabledModuleSet.has('storefront');
  const visibleSectionOrder = useMemo(
    () =>
      sectionOrder.filter((secKey) => {
        const modId = SECTION_TO_MODULE_ID[secKey];
        return !modId || enabledModuleSet.has(modId);
      }),
    [sectionOrder, enabledModuleSet]
  );

  const isSpecialized = Boolean(business.specializedTemplate);
  const specializedMeta = useMemo(
    () =>
      business.specializedTemplate
        ? SPECIALIZED_TEMPLATE_META[business.specializedTemplate] || null
        : null,
    [business.specializedTemplate]
  );
  const liveUrl = getCanonicalPageBeeUrl(business);
  const displayUrl = liveUrl.replace(/^https?:\/\//, '');

  const handleRevert = () => {
    setConfig(savedConfig);
    setSectionOrder(savedSectionOrder);
    setEnabledSections(savedEnabledSections);
    setSaveError(null);
    setSaveNotice('Reverted unsaved changes.');
    setTimeout(() => setSaveNotice(null), 2200);
  };

  const handleResetDefault = () => {
    const cleanDefault = buildDefaultDesignStudio({
      ...business,
      themeColor: '#14532D',
      accentColor: '#14532D',
      designStudio: undefined,
    });
    setConfig({
      ...cleanDefault,
      backgroundMode: 'solid',
      backgroundGradient: '',
      backgroundImage: '',
      heroBannerComposition: undefined,
    });
    setSaveError(null);
    setSaveNotice('Reset preview to clean PageBee default theme. Save to keep changes.');
  };

  const handleGenerateThemes = async () => {
    setThemeError(null);
    setIsGeneratingThemes(true);
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      if (!token) {
        throw new Error('Please sign in to generate AI themes.');
      }
      const catMeta = DESIGN_CATEGORY_OPTIONS.find((c) => c.key === categoryKey);
      const res = await fetch('/api/ai/design-themes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId: business.id,
          category: categoryKey,
          stylePrompt: stylePrompt.trim() || catMeta?.defaultPrompt || '',
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.themes)) {
        throw new Error(data?.error || 'Could not generate AI themes.');
      }
      setAiThemes(data.themes);
    } catch (err: any) {
      setThemeError(err?.message || 'Failed to generate AI themes. Please try again.');
    } finally {
      setIsGeneratingThemes(false);
    }
  };

  const applyThemeSuggestion = (theme: AiThemeSuggestion) => {
    setSelectedPresetId('');
    setConfig((prev) => ({
      ...prev,
      themeName: theme.name,
      categoryKey,
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      backgroundMode: theme.backgroundGradient ? 'gradient' : 'solid',
      backgroundColor: theme.backgroundColor,
      backgroundGradient: theme.backgroundGradient || '',
      surfaceColor: theme.surfaceColor,
      textColor: theme.textColor,
      mutedTextColor: theme.mutedTextColor,
      fontFamily: theme.fontFamily,
      buttonStyle: theme.buttonStyle,
      cardRadius: theme.cardRadius,
      cardShadow: theme.cardShadow,
      spacing: theme.spacing,
      layoutStyle: theme.layoutStyle,
      appliedByAi: true,
    }));
    setSaveNotice(`Previewing "${theme.name}" — click Save Draft or Save & Publish to keep it.`);
  };

  const handleGenerateBanners = async () => {
    setBannerError(null);
    setIsGeneratingBanners(true);
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      if (!token) {
        throw new Error('Please sign in to generate banner concepts.');
      }
      const res = await fetch('/api/ai/design-banner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          businessId: business.id,
          category: categoryKey,
          stylePrompt: bannerPrompt.trim() || stylePrompt.trim(),
          primaryColor: config.primaryColor,
          purpose: bannerPurpose,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.compositions)) {
        throw new Error(data?.error || 'Could not generate banner concepts.');
      }
      setBannerOptions(data.compositions);
    } catch (err: any) {
      setBannerError(err?.message || 'Failed to generate banner concepts. Please try again.');
    } finally {
      setIsGeneratingBanners(false);
    }
  };

  const handleUseComposition = async (comp: DesignBannerComposition, saveToCloudinary: boolean) => {
    setBannerError(null);
    if (!saveToCloudinary) {
      setConfig((prev) => ({
        ...prev,
        ...(bannerPurpose === 'banner'
          ? { heroBannerComposition: comp, heroBannerImage: '' }
          : {
              backgroundMode: 'gradient',
              backgroundGradient: `linear-gradient(${comp.angle}deg, ${comp.gradientFrom}${comp.gradientVia ? `, ${comp.gradientVia}` : ''}, ${comp.gradientTo})`,
              backgroundImage: '',
            }),
      }));
      setSaveNotice(`Applied "${comp.name}" in live preview.`);
      return;
    }

    setUploadingBannerId(comp.id);
    try {
      const pngBlob = await renderBannerCompositionToBlob(comp, {
        width: bannerPurpose === 'banner' ? 1600 : 1200,
        height: bannerPurpose === 'banner' ? 640 : 1200,
      });
      const file = new File([pngBlob], `${business.slug || 'page'}-${bannerPurpose}.png`, {
        type: 'image/png',
      });
      const url = await uploadToCloudinary(file, undefined, 'pagebee/design-studio');
      setConfig((prev) => ({
        ...prev,
        ...(bannerPurpose === 'banner'
          ? { heroBannerImage: url, heroBannerComposition: comp }
          : { backgroundMode: 'image', backgroundImage: url, backgroundGradient: '' }),
      }));
      setSaveNotice(`Uploaded "${comp.name}" and applied to preview.`);
    } catch (err: any) {
      setBannerError(err?.message || 'Could not upload generated image.');
    } finally {
      setUploadingBannerId(null);
    }
  };

  const moveSection = (key: UnifiedSectionKey, direction: 'up' | 'down') => {
    setSectionOrder((prev) => {
      const idx = prev.indexOf(key);
      if (idx === -1) return prev;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const toggleSectionVisibility = (visKey: keyof EnabledSectionsConfig) => {
    setEnabledSections((prev) => ({
      ...prev,
      [visKey]: prev[visKey] === false ? true : false,
    }));
  };

  const handleSave = async (publishNow: boolean) => {
    setIsSaving(true);
    setSaveError(null);
    setSaveNotice(null);

    try {
      const now = Date.now();
      const nextConfig: DesignStudioConfig = {
        ...config,
        categoryKey,
        updatedAt: now,
      };

      const updates: Partial<BusinessProfile> = {
        designStudio: nextConfig,
        moduleThemeId: selectedPresetId || undefined,
        themeColor: nextConfig.primaryColor,
        accentColor: nextConfig.primaryColor,
        bioTheme: {
          ...(business.bioTheme || {}),
          backgroundColor: nextConfig.backgroundColor,
          backgroundGradient: nextConfig.backgroundGradient || '',
          textColor: nextConfig.textColor,
          subtitleColor: nextConfig.mutedTextColor,
          buttonColor: nextConfig.primaryColor,
          buttonTextColor: '#FFFFFF',
          fontFamily: nextConfig.fontFamily,
        },
        enabledSections,
        sectionOrder,
        updatedAt: now,
      };

      if (nextConfig.heroBannerImage) {
        updates.banner = nextConfig.heroBannerImage;
        updates.coverImage = nextConfig.heroBannerImage;
      } else if (nextConfig.heroBannerComposition || savedConfig.heroBannerImage) {
        updates.banner = '';
        updates.coverImage = '';
      }

      if (enabledModuleSet.has('reviews')) {
        updates.reviewsConfig = {
          ...(business.reviewsConfig || {}),
          bannerImage: nextConfig.heroBannerImage || '',
        };
      }

      if (business.specializedTemplate) {
        const baseSpecData = resolveSpecializedData(business);
        const effBg = resolveEffectiveBackgroundState(nextConfig);
        updates.specializedData = {
          ...baseSpecData,
          theme: {
            ...baseSpecData.theme,
            accentColor: nextConfig.primaryColor,
            ...(effBg.hasImage && nextConfig.backgroundImage
              ? {
                  bgPreset: 'custom_image' as const,
                  customCoverImage: nextConfig.backgroundImage,
                  overlayOpacity: nextConfig.backgroundOverlayOpacity ?? 45,
                }
              : baseSpecData.theme.bgPreset === 'custom_image'
              ? {
                  bgPreset: 'clean_white' as const,
                  customCoverImage: '',
                }
              : {}),
          },
        };
      }

      if (publishNow) {
        updates.status = 'active';
        updates.publicProfileStatus = 'published';
        updates.isPublished = true;
        updates.storefrontActive = true;
      }

      await updateBusinessProfile(business.id, updates, business);

      lastUpdatedAtRef.current = now;
      const mergedBusiness: BusinessProfile = {
        ...business,
        ...updates,
      };
      onBusinessUpdated(mergedBusiness);
      setSavedConfig(nextConfig);
      setConfig(nextConfig);
      setSavedSectionOrder(sectionOrder);
      setSavedEnabledSections(enabledSections);
      setSaveNotice(
        publishNow
          ? 'Design saved & published live!'
          : 'Design draft saved to this page.'
      );
      setTimeout(() => setSaveNotice(null), 3500);
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save design settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Preview helpers
  const previewFontCss = getDesignFontCss(config.fontFamily);
  const previewBtnClass = getDesignButtonRadiusClass(config.buttonStyle);
  const previewCardClass = `${getDesignCardRadiusClass(config.cardRadius)} ${getDesignCardShadowClass(config.cardShadow)}`;
  const previewSpacingPad =
    config.spacing === 'compact' ? 'gap-2.5' : config.spacing === 'spacious' ? 'gap-5' : 'gap-3.5';
  const isMobilePreview = previewDevice === 'mobile';
  const effectiveBg = resolveEffectiveBackgroundState(config);
  const previewBgStyle: React.CSSProperties = effectiveBg.hasImage
    ? {
        backgroundImage: `linear-gradient(rgba(15,23,42,${(config.backgroundOverlayOpacity ?? 45) / 100}), rgba(15,23,42,${(config.backgroundOverlayOpacity ?? 45) / 100})), url(${config.backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : effectiveBg.hasGradient
    ? { backgroundImage: config.backgroundGradient, backgroundColor: config.backgroundColor }
    : { backgroundColor: config.backgroundColor };

  return (
    <div className="space-y-5 animate-in fade-in duration-200 max-w-7xl mx-auto pb-10">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#14532D] bg-[#EDF7F0] border border-[#CFE3D5] px-2.5 py-0.5 rounded-md">
              <Sparkles className="w-3 h-3" />
              AI Design Studio
            </span>
            <span className="text-xs font-medium text-slate-500 truncate">
              Page: <strong className="text-[#0F172A]">{business.name}</strong>
            </span>
            {hasUnsaved && (
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Customize themes, banners, colors, typography, and section layout for <span className="font-mono text-[#14532D]">{displayUrl}</span> without affecting your other pages.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* Desktop / Mobile preview switch */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                previewDevice === 'desktop' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-500 hover:text-slate-700'
              }`}
              title="Desktop preview"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                previewDevice === 'mobile' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-500 hover:text-slate-700'
              }`}
              title="Mobile preview"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          {hasUnsaved && (
            <button
              type="button"
              onClick={handleRevert}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revert</span>
            </button>
          )}

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-bold transition cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Save &amp; Publish</span>
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {saveNotice && (
        <div className="p-3 rounded-xl bg-[#EDF7F0] border border-[#CFE3D5] text-xs font-semibold text-[#14532D] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}
      {saveError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Clean Tabbed Controls */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/70">
            {([
              { id: 'ai_themes', label: 'AI Themes', icon: Sparkles },
              { id: 'banners', label: 'Banners', icon: ImageIcon },
              { id: 'customize', label: 'Style', icon: Palette },
              { id: 'sections', label: 'Sections', icon: Layers },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePanel(id)}
                className={`py-3 px-1.5 text-[11px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition cursor-pointer border-b-2 ${
                  activePanel === id
                    ? 'border-[#14532D] text-[#14532D] bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            {/* TAB 1: DESIGNER PRESETS & AI THEME GENERATOR */}
            {activePanel === 'ai_themes' && (
              <div className="space-y-4">
                {/* 1-Click Curated Module Designer Themes */}
                <div className="space-y-2.5 pb-4 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#14532D]">
                      1-Click Designer Themes
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Applies across Bio, Store &amp; Sub-pages
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(MODULE_THEME_CATEGORY_LABELS) as ModuleThemeCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPresetCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          presetCategoryFilter === cat
                            ? 'bg-[#14532D] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat === 'creator_affiliate'
                          ? 'Creator & Affiliate'
                          : cat === 'store_bakery'
                          ? 'Store & Bakery'
                          : 'Local Pros & Services'}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MODULE_THEME_PRESETS.filter((p) => p.category === presetCategoryFilter).map(
                      (preset: ModuleThemePreset) => {
                        const isSelected =
                          selectedPresetId === preset.id || config.themeName === preset.name;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setSelectedPresetId(preset.id);
                              setConfig((prev) => ({
                                ...prev,
                                ...preset.config,
                                heroBannerImage: prev.heroBannerImage,
                                heroBannerComposition: prev.heroBannerComposition,
                              }));
                              setSaveNotice(`Previewing "${preset.name}". Click Save to publish.`);
                            }}
                            className={`p-3 rounded-xl border-2 text-left transition cursor-pointer space-y-1.5 ${
                              isSelected
                                ? 'border-[#14532D] bg-[#F6FAF7]'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-slate-900 truncate">
                                {preset.name}
                              </span>
                              <div className="flex items-center -space-x-1 shrink-0">
                                {[
                                  preset.config.primaryColor,
                                  preset.config.secondaryColor,
                                  preset.config.backgroundColor,
                                ].map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-4 h-4 rounded-full border border-white shadow-2xs"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-500 leading-snug line-clamp-2">
                              {preset.tagline}
                            </p>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Business Category
                  </label>
                  <select
                    value={categoryKey}
                    onChange={(e) => setCategoryKey(e.target.value as DesignCategoryKey)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  >
                    {DESIGN_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label} — {opt.hint}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Describe your style (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={stylePrompt}
                    onChange={(e) => setStylePrompt(e.target.value)}
                    placeholder={
                      DESIGN_CATEGORY_OPTIONS.find((c) => c.key === categoryKey)?.defaultPrompt ||
                      'e.g. Clean, modern, trustworthy look for Indian customers'
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] resize-none"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {STYLE_QUICK_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setStylePrompt(chip)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#EDF7F0] hover:text-[#14532D] text-[11px] font-medium text-slate-600 transition cursor-pointer"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingThemes}
                  onClick={handleGenerateThemes}
                  className="w-full py-3 px-4 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                >
                  {isGeneratingThemes ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Designing 3 AI themes...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      <span>Generate 3 AI Themes</span>
                    </>
                  )}
                </button>

                {themeError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                    {themeError}
                  </div>
                )}

                {aiThemes.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      AI Suggestions — Click to Preview
                    </h4>
                    {aiThemes.map((t) => {
                      const isActive = config.themeName === t.name && config.primaryColor === t.primaryColor;
                      return (
                        <div
                          key={t.id}
                          className={`p-3.5 rounded-xl border-2 transition space-y-2.5 ${
                            isActive ? 'border-[#14532D] bg-[#F6FAF7]' : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h5 className="text-sm font-bold text-[#0F172A] truncate">{t.name}</h5>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{t.rationale}</p>
                            </div>
                            <div className="flex items-center -space-x-1 shrink-0">
                              {[t.primaryColor, t.secondaryColor, t.backgroundColor].map((hex, i) => (
                                <span
                                  key={i}
                                  className="w-6 h-6 rounded-full border-2 border-white shadow-xs"
                                  style={{ backgroundColor: hex }}
                                  title={hex}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="capitalize">
                              {t.fontFamily.replace('_', ' ')} • {t.buttonStyle} • {t.layoutStyle}
                            </span>
                            <button
                              type="button"
                              onClick={() => applyThemeSuggestion(t)}
                              className="px-3 py-1.5 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-[11px] font-bold cursor-pointer transition"
                            >
                              {isActive ? 'Previewing' : 'Apply Theme'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                  {isSpecialized ? (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('overview')}
                      className="text-xs font-bold text-[#14532D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Specialized Template Content Editor</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('biolink')}
                      className="text-xs font-bold text-[#14532D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>Open Bio Link Editor</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: BANNERS & BACKGROUNDS */}
            {activePanel === 'banners' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setBannerPurpose('banner');
                      setBannerOptions([]);
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                      bannerPurpose === 'banner' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Hero Banner
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBannerPurpose('background');
                      setBannerOptions([]);
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                      bannerPurpose === 'background' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Page Background
                  </button>
                </div>

                {/* Direct Cloudinary Upload */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Upload className="w-3.5 h-3.5 text-[#14532D]" />
                    <span>
                      {bannerPurpose === 'banner'
                        ? 'Upload Custom Hero Banner'
                        : 'Upload Custom Background Image'}
                    </span>
                  </div>
                  <ImageUploadInput
                    label=""
                    value={
                      bannerPurpose === 'banner'
                        ? config.heroBannerImage || ''
                        : config.backgroundImage || ''
                    }
                    onChange={(url) =>
                      setConfig((prev) =>
                        bannerPurpose === 'banner'
                          ? { ...prev, heroBannerImage: url }
                          : {
                              ...prev,
                              backgroundImage: url,
                              backgroundMode: url ? 'image' : prev.backgroundGradient ? 'gradient' : 'solid',
                            }
                      )
                    }
                    placeholder="Upload or paste https:// image URL"
                  />
                  {((bannerPurpose === 'banner' && config.heroBannerImage) ||
                    (bannerPurpose === 'background' && config.backgroundImage)) && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) =>
                          bannerPurpose === 'banner'
                            ? { ...prev, heroBannerImage: '' }
                            : {
                                ...prev,
                                backgroundImage: '',
                                backgroundMode: prev.backgroundGradient ? 'gradient' : 'solid',
                              }
                        )
                      }
                      className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear {bannerPurpose === 'banner' ? 'Hero Banner Image' : 'Background Image'}
                    </button>
                  )}
                  {bannerPurpose === 'background' && config.backgroundImage && (
                    <div className="pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                        <span>Background overlay darkness</span>
                        <span>{config.backgroundOverlayOpacity ?? 45}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={config.backgroundOverlayOpacity ?? 45}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            backgroundOverlayOpacity: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#14532D]"
                      />
                    </div>
                  )}
                </div>

                {/* AI Layered Banner / Backdrop Generator */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div>
                    <h4 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#14532D]" />
                      <span>
                        AI Layered {bannerPurpose === 'banner' ? 'Hero Banner' : 'Backdrop'} Designer
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Generates editable gradient &amp; geometric backdrop layers tailored to your brand. Optionally render and save as a crisp PNG image.
                    </p>
                  </div>

                  <input
                    type="text"
                    value={bannerPrompt}
                    onChange={(e) => setBannerPrompt(e.target.value)}
                    placeholder="e.g. Royal emerald with subtle gold rings"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />

                  <button
                    type="button"
                    disabled={isGeneratingBanners}
                    onClick={handleGenerateBanners}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    {isGeneratingBanners ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating 3 concepts...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        <span>Generate 3 {bannerPurpose === 'banner' ? 'Banner' : 'Backdrop'} Concepts</span>
                      </>
                    )}
                  </button>

                  {bannerError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                      {bannerError}
                    </div>
                  )}

                  {bannerOptions.length > 0 && (
                    <div className="space-y-3">
                      {bannerOptions.map((comp) => (
                        <div key={comp.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                          <div
                            className="h-20 relative flex items-end p-3 overflow-hidden"
                            style={getBannerCompositionStyle(comp)}
                          >
                            <div
                              className="absolute inset-0"
                              style={getBannerPatternOverlayStyle(comp.pattern)}
                            />
                            <div className="relative z-10 flex items-center justify-between w-full">
                              <div>
                                <div className="text-xs font-bold" style={{ color: comp.textColor }}>
                                  {comp.name}
                                </div>
                                <div className="text-[10px] opacity-85" style={{ color: comp.textColor }}>
                                  {comp.mood}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="p-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleUseComposition(comp, false)}
                              className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-[11px] font-bold cursor-pointer"
                            >
                              Apply Live Layer
                            </button>
                            <button
                              type="button"
                              disabled={uploadingBannerId === comp.id}
                              onClick={() => handleUseComposition(comp, true)}
                              className="flex-1 py-1.5 px-2 rounded-lg bg-[#14532D] hover:bg-[#166534] disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                            >
                              {uploadingBannerId === comp.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Upload className="w-3 h-3" />
                              )}
                              <span>Save PNG</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: COLORS, TYPOGRAPHY & LAYOUT */}
            {activePanel === 'customize' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Backdrop Mode
                  </span>
                  <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg">
                    {(['solid', 'gradient', 'image'] as const).map((mode) => {
                      const active = effectiveBg.mode === mode;
                      const disabled =
                        (mode === 'gradient' && !config.backgroundGradient) ||
                        (mode === 'image' && !config.backgroundImage);
                      return (
                        <button
                          key={mode}
                          type="button"
                          disabled={disabled}
                          onClick={() => setConfig((prev) => ({ ...prev, backgroundMode: mode }))}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            active ? 'bg-white text-[#14532D] shadow-xs' : 'text-slate-600'
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {([
                    { key: 'primaryColor', label: 'Primary Color' },
                    { key: 'secondaryColor', label: 'Secondary Color' },
                    { key: 'backgroundColor', label: 'Page Background' },
                    { key: 'surfaceColor', label: 'Card Surface' },
                    { key: 'textColor', label: 'Heading & Text' },
                    { key: 'mutedTextColor', label: 'Muted Caption' },
                  ] as const).map(({ key, label }) => (
                    <label key={key} className="space-y-1 block min-w-0">
                      <span className="text-[11px] font-bold text-slate-600 block truncate">{label}</span>
                      <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-2 py-1.5 bg-slate-50 min-w-0">
                        <input
                          type="color"
                          value={config[key]}
                          onChange={(e) => setConfig((prev) => ({ ...prev, [key]: e.target.value }))}
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                        />
                        <span className="text-[11px] sm:text-xs font-mono text-slate-700 uppercase truncate">
                          {config[key]}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                    Font Family
                  </label>
                  <select
                    value={config.fontFamily}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, fontFamily: e.target.value as DesignFontFamily }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
                  >
                    {DESIGN_FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} — {f.previewNote}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[11px] font-bold text-slate-600 mb-1.5">Button Style</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['rounded', 'pill', 'sharp'] as DesignButtonStyle[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, buttonStyle: style }))}
                        className={`py-2 text-xs font-bold capitalize border transition cursor-pointer ${getDesignButtonRadiusClass(style)} ${
                          config.buttonStyle === style
                            ? 'bg-[#14532D] border-[#14532D] text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Card Radius</label>
                    <select
                      value={config.cardRadius}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, cardRadius: e.target.value as DesignCardRadius }))
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="none">Square (0px)</option>
                      <option value="md">Subtle (6px)</option>
                      <option value="lg">Balanced (8px)</option>
                      <option value="xl">Rounded (12px)</option>
                      <option value="2xl">Soft (16px)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Card Shadow</label>
                    <select
                      value={config.cardShadow}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, cardShadow: e.target.value as DesignCardShadow }))
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="none">Flat</option>
                      <option value="soft">Soft</option>
                      <option value="medium">Medium</option>
                      <option value="elevated">Elevated</option>
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-bold text-slate-600 mb-1.5">Spacing</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['compact', 'comfortable', 'spacious'] as DesignSpacing[]).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, spacing: sp }))}
                        className={`py-2 text-xs font-bold capitalize rounded-xl border transition cursor-pointer ${
                          config.spacing === sp
                            ? 'bg-[#14532D] border-[#14532D] text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-bold text-slate-600 mb-1.5">
                    {hasStorefront ? 'Catalog Layout' : 'Card & Section Layout'}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'grid', label: 'Grid', icon: LayoutGrid },
                      { id: 'list', label: 'List', icon: List },
                      { id: 'carousel', label: 'Carousel', icon: Columns },
                    ] as { id: DesignLayoutStyle; label: string; icon: React.ElementType }[]).map(
                      ({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, layoutStyle: id }))}
                          className={`py-2 text-xs font-bold rounded-xl border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                            config.layoutStyle === id
                              ? 'bg-[#14532D] border-[#14532D] text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">Restore original PageBee defaults</span>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="text-xs font-bold text-slate-600 hover:text-[#14532D] hover:underline cursor-pointer"
                  >
                    Reset Default Theme
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: SECTION MANAGEMENT */}
            {activePanel === 'sections' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Reorder or show/hide storefront sections. Your products, offers, reviews, and other data are always preserved safely.
                </p>

                {isSpecialized ? (
                  <div className="p-4 rounded-xl bg-[#F6FAF7] border border-[#CFE3D5] space-y-2.5">
                    <p className="text-xs font-semibold text-[#14532D]">
                      This page uses a structured specialized template. Edit its sections, schedule, gallery, and items directly in the template editor.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('overview')}
                      className="px-3.5 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Open Template Content Editor</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleSectionOrder.length === 0 ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                        <div className="font-bold text-slate-800">
                          Focused Mode: {primaryModuleMeta?.label || 'Single Module'}
                        </div>
                        <p>
                          Your public page is focused cleanly on {primaryModuleMeta?.label || 'your active module'}. Unrelated storefront and social blocks are automatically hidden.
                        </p>
                      </div>
                    ) : (
                      visibleSectionOrder.map((secKey, idx) => {
                        const def = UNIFIED_SECTION_DEFINITIONS.find((d) => d.key === secKey);
                        if (!def) return null;
                        const visKey = def.visibilityKey;
                        const isVisible = visKey ? enabledSections[visKey] !== false : true;
                        return (
                          <div
                            key={secKey}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                              isVisible ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200/70 opacity-70'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#0F172A] truncate">{def.label}</div>
                              <div className="text-[11px] text-slate-500 truncate">{def.description}</div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSection(secKey, 'up')}
                                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer text-slate-600"
                                title="Move up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === visibleSectionOrder.length - 1}
                                onClick={() => moveSection(secKey, 'down')}
                                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer text-slate-600"
                                title="Move down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              {visKey && (
                                <button
                                  type="button"
                                  onClick={() => toggleSectionVisibility(visKey)}
                                  className={`p-1.5 rounded-lg cursor-pointer transition ${
                                    isVisible
                                      ? 'bg-[#EDF7F0] text-[#14532D]'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                  title={isVisible ? 'Hide section' : 'Show section'}
                                >
                                  {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Live Real-Time Preview Frame */}
        <div className="xl:col-span-7 space-y-3 xl:sticky xl:top-24">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live {isMobilePreview ? 'Mobile' : 'Desktop'} Draft Preview
            </span>
            <button
              type="button"
              onClick={onOpenStorefront}
              className="text-xs font-bold text-[#14532D] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open Live Public Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-slate-200/70 border border-slate-300/80 rounded-2xl p-3 sm:p-5 flex justify-center">
            <div
              className={`w-full overflow-hidden border border-slate-300 shadow-lg transition-all duration-300 ${
                isMobilePreview ? 'max-w-[375px] rounded-[28px]' : 'rounded-2xl'
              }`}
              style={{ ...previewBgStyle, fontFamily: previewFontCss }}
            >
              {/* Mock browser top bar */}
              <div className="bg-white/90 backdrop-blur-xs border-b border-slate-200 px-3 py-2 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                <span className="truncate">{displayUrl}</span>
                <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                  {config.themeName || 'Draft'}
                </span>
              </div>

              {/* Hero Banner */}
              <div
                className="relative h-36 sm:h-44 overflow-hidden flex items-end p-4"
                style={
                  config.heroBannerImage
                    ? {
                        backgroundImage: `linear-gradient(to top, rgba(15,23,42,0.72), rgba(15,23,42,0.18)), url(${config.heroBannerImage})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }
                    : config.heroBannerComposition
                    ? getBannerCompositionStyle(config.heroBannerComposition)
                    : {
                        backgroundImage: `linear-gradient(135deg, ${config.primaryColor} 0%, ${config.secondaryColor} 100%)`,
                      }
                }
              >
                {!config.heroBannerImage && config.heroBannerComposition && (
                  <div
                    className="absolute inset-0"
                    style={getBannerPatternOverlayStyle(config.heroBannerComposition.pattern)}
                  />
                )}
                <div className="relative z-10 space-y-1 text-white">
                  {specializedMeta && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/40 backdrop-blur-xs border border-white/20">
                      {specializedMeta.title}
                    </span>
                  )}
                  <h3 className="text-lg sm:text-xl font-bold leading-tight drop-shadow-xs">
                    {business.name}
                  </h3>
                  <p className="text-xs text-white/85 line-clamp-1">
                    {business.tagline || business.description || 'Direct WhatsApp ordering & instant digital page'}
                  </p>
                </div>
              </div>

              {/* Preview Content Body */}
              <div className={`p-4 sm:p-5 ${previewSpacingPad} flex flex-col`}>
                {/* Action CTA row */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-4 py-2 text-xs font-bold text-white shadow-xs ${previewBtnClass}`}
                    style={{ backgroundColor: config.primaryColor }}
                  >
                    {business.specializedTemplate === 'wedding'
                      ? 'RSVP Now (Free Pass)'
                      : business.specializedTemplate === 'real_estate'
                      ? 'Book Site Visit'
                      : business.specializedTemplate === 'printing_agency'
                      ? 'Get Print Quote'
                      : business.specializedTemplate === 'coaching'
                      ? 'Get Free PDF'
                      : business.specializedTemplate === 'restaurant'
                      ? 'Table Menu & QR'
                      : business.specializedTemplate === 'leader_trust'
                      ? 'Submit Request'
                      : primaryModuleId === 'reviews'
                      ? 'Write a 5★ Review'
                      : primaryModuleId === 'bio'
                      ? 'Explore Bio Links'
                      : primaryModuleId === 'portfolio'
                      ? 'View Portfolio'
                      : primaryModuleId === 'offers'
                      ? 'Claim Offer'
                      : primaryModuleId === 'bookings'
                      ? 'Book 1:1 Slot'
                      : primaryModuleId === 'forms'
                      ? 'Submit Form'
                      : primaryModuleId === 'rate_card'
                      ? 'View Rate Card'
                      : 'Order on WhatsApp'}
                  </span>
                  <span
                    className={`px-4 py-2 text-xs font-bold border ${previewBtnClass}`}
                    style={{
                      backgroundColor: config.surfaceColor,
                      color: config.textColor,
                      borderColor: 'rgba(15,23,42,0.14)',
                    }}
                  >
                    {primaryModuleId === 'reviews' ? 'Review on Google' : 'Call / Contact'}
                  </span>
                </div>

                {/* Live Ordered Visible Sections Preview */}
                {visibleSectionOrder
                  .filter((k) => {
                    const def = UNIFIED_SECTION_DEFINITIONS.find((d) => d.key === k);
                    return def?.visibilityKey ? enabledSections[def.visibilityKey] !== false : true;
                  })
                  .slice(0, 3)
                  .map((secKey) => {
                    const def = UNIFIED_SECTION_DEFINITIONS.find((d) => d.key === secKey);
                    if (!def) return null;
                    if (secKey === 'catalog' || secKey === 'digital_products') {
                      const items = isMobilePreview ? [1, 2] : [1, 2, 3];
                      return (
                        <div key={secKey} className="space-y-2.5">
                          <div
                            className="text-sm font-bold"
                            style={{ color: config.backgroundImage ? '#FFFFFF' : config.textColor }}
                          >
                            {def.label}
                          </div>
                          <div
                            className={
                              config.layoutStyle === 'list'
                                ? 'flex flex-col gap-2.5'
                                : config.layoutStyle === 'carousel'
                                ? 'flex overflow-x-auto gap-3 pb-1'
                                : isMobilePreview
                                ? 'grid grid-cols-2 gap-2.5'
                                : 'grid grid-cols-3 gap-3'
                            }
                          >
                            {items.map((n) => (
                              <div
                                key={n}
                                className={`p-3 border border-slate-200/80 ${previewCardClass} ${
                                  config.layoutStyle === 'carousel' ? 'min-w-[160px] shrink-0' : ''
                                } ${config.layoutStyle === 'list' ? 'flex items-center justify-between gap-3' : 'space-y-2'}`}
                                style={{ backgroundColor: config.surfaceColor }}
                              >
                                <div className={config.layoutStyle === 'list' ? 'flex items-center gap-3' : 'space-y-2'}>
                                  <div
                                    className={`${
                                      config.layoutStyle === 'list' ? 'w-11 h-11 shrink-0' : 'h-14 w-full'
                                    } ${getDesignCardRadiusClass(config.cardRadius)}`}
                                    style={{
                                      backgroundImage: `linear-gradient(135deg, ${config.primaryColor}22, ${config.secondaryColor}18)`,
                                    }}
                                  />
                                  <div>
                                    <div className="text-xs font-bold" style={{ color: config.textColor }}>
                                      Sample Item {n}
                                    </div>
                                    <div className="text-[11px]" style={{ color: config.mutedTextColor }}>
                                      ₹{n * 249}
                                    </div>
                                  </div>
                                </div>
                                <span
                                  className={`inline-block px-2.5 py-1 text-[10px] font-bold text-white ${previewBtnClass}`}
                                  style={{ backgroundColor: config.primaryColor }}
                                >
                                  Add
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={secKey}
                        className={`p-3 border border-slate-200/80 flex items-center justify-between ${previewCardClass}`}
                        style={{ backgroundColor: config.surfaceColor }}
                      >
                        <div>
                          <div className="text-xs font-bold" style={{ color: config.textColor }}>
                            {def.label}
                          </div>
                          <div className="text-[11px]" style={{ color: config.mutedTextColor }}>
                            {def.description}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 text-white shrink-0 ${previewBtnClass}`}
                          style={{ backgroundColor: config.primaryColor }}
                        >
                          Visible
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
