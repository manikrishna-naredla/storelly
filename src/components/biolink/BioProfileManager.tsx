import React, { useState, useEffect, useRef } from 'react';
import { BusinessProfile, BioLink } from '../../types';
import {
  getBioLinks,
  subscribeToBioLinks,
  createBioLink,
  updateBioLink,
  deleteBioLink,
  updateBioLinksOrder,
  updateBusinessProfile,
  getBioLinkAnalytics,
  subscribeToBioLinkAnalytics,
  BioLinkAnalyticsData,
  computeBioLinkAnalytics,
  getBioLinkUrl,
  getDigitalStoreUrl,
  getPortfolioUrl,
} from '../../services/firebaseService';
import { getBusinessLogo } from '../../utils/branding';
import { DashboardEmptyState } from '../common/DashboardEmptyState';
import { DashboardSkeleton } from '../common/DashboardSkeleton';
import { ConfirmActionModal } from '../common/ConfirmActionModal';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { checkReelCodeConflict, normalizeReelCode } from '../../services/growthModulesService';
import {
  Loader2,
  MoveUp,
  MoveDown,
  ArrowUpToLine,
  Plus,
  GripVertical,
  Edit2,
  Trash2,
  ExternalLink,
  Palette,
  Copy,
  Check,
  Share2,
  QrCode,
  BarChart2,
  Eye,
  MousePointerClick,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Sliders,
  ShieldCheck,
  HelpCircle,
  Download,
  Smartphone,
  Monitor,
  CheckCircle2,
  Store,
  Layers,
  LayoutGrid,
  Rows3,
  Zap,
  Save,
  Star,
  Briefcase,
  ShoppingBag,
  RefreshCw,
  AlertCircle,
  Tag,
  FileText,
} from 'lucide-react';
import {
  getNextBottomBioLinkOrder,
  hasBioLinkOrderCollisionOrGaps,
  normalizeBioLinksOrder,
  reorderBioLinksToIndex,
  sortBioLinks,
} from '../../utils/bioLinkOrder';
import QRCode from 'qrcode';
import { normalizeSocialLinksToObject, getSocialLinkValue } from '../../utils/profileHelper';
import {
  SocialBrandIcon,
  getBrandConfig,
  BIO_THEME_PRESETS,
  BRAND_CONFIGS,
} from './SocialBrandIcons';
import { BioBackgroundCustomizer } from './BioBackgroundCustomizer';
import {
  BioBackgroundSettings,
  DEFAULT_BIO_BACKGROUND_SETTINGS,
  getBioBackgroundLayersStyles,
  normalizeBioBackgroundSettings,
} from './bioBackgroundThemes';
import { PublicPageModuleController } from '../dashboard/PublicPageModuleController';
import { isModuleVisibleOnBio, resolvePublicPageConfig } from '../../utils/publicPageControl';

interface Props {
  business: BusinessProfile;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
  onOpenAddTools?: () => void;
}

// Quick Preset Links to Add with 1 Click
const QUICK_PRESET_ITEMS = [
  { type: 'whatsapp', label: 'WhatsApp', desc: 'Chat on WhatsApp', subtitle: 'Quickly connect with me' },
  { type: 'instagram', label: 'Instagram', desc: 'Follow on Instagram', subtitle: 'Reels, posts & stories' },
  { type: 'youtube', label: 'YouTube', desc: 'YouTube Channel', subtitle: 'Subscribe & watch videos' },
  { type: 'telegram', label: 'Telegram', desc: 'Telegram Channel', subtitle: 'Join community' },
  { type: 'digital_store', label: 'Store', desc: 'My Digital Store', subtitle: 'Products, catalog & downloads' },
  { type: 'portfolio', label: 'Portfolio', desc: 'My Portfolio', subtitle: 'Projects, gallery & case studies' },
  { type: 'website', label: 'Website', desc: 'Visit My Website', subtitle: 'Portfolio & services' },
  { type: 'twitter', label: 'X (Twitter)', desc: 'Follow on X', subtitle: 'Thoughts & updates' },
  { type: 'google_form', label: 'Google Form', desc: 'Google Form', subtitle: 'Fill this form' },
  { type: 'google_sheet', label: 'Google Sheet', desc: 'Google Sheets', subtitle: 'Resources & data' },
  { type: 'google_doc', label: 'Google Doc', desc: 'Google Docs', subtitle: 'Read documentation' },
  { type: 'email', label: 'Email', desc: 'Email Me', subtitle: "Let's work together" },
  { type: 'phone', label: 'Phone Call', desc: 'Call Me Directly', subtitle: 'Quick phone call' },
  { type: 'consultation', label: 'Consultation', desc: 'Book 1:1 Call', subtitle: 'Pick a slot that works' },
  { type: 'custom', label: 'Custom Link', desc: 'Custom Destination', subtitle: 'Tap to view' },
];

export const BioProfileManager: React.FC<Props> = ({ business, onBusinessUpdated, onOpenAddTools }) => {
  const [activeTab, setActiveTab] = useState<'links' | 'appearance' | 'analytics'>('links');
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>('mobile');
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<string>('All');
  const [links, setLinks] = useState<BioLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showAutoSavedToast, setShowAutoSavedToast] = useState(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isRefreshingAnalytics, setIsRefreshingAnalytics] = useState(false);
  const latestBusinessRef = useRef(business);
  const latestOnUpdatedRef = useRef(onBusinessUpdated);
  latestBusinessRef.current = business;
  latestOnUpdatedRef.current = onBusinessUpdated;
  const [copied, setCopied] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  // Link Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [type, setType] = useState('whatsapp');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [url, setUrl] = useState('');
  const [reelCode, setReelCode] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState<BioLink | null>(null);
  const [isDeletingLink, setIsDeletingLink] = useState(false);
  const [insertPosition, setInsertPosition] = useState<'top' | 'bottom'>('bottom');
  const [editTargetIndex, setEditTargetIndex] = useState<number>(0);
  const [isReordering, setIsReordering] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const pendingOrderSyncRef = useRef(false);
  const normalizedLegacyBizRef = useRef<string | null>(null);

  // Appearance & Theme State
  const [bannerImage, setBannerImage] = useState(business.banner || business.coverImage || '');
  const [logoImage, setLogoImage] = useState(business.logo || business.profileImage || '');
  const rawTheme = business.bioTheme || {};
  const currentPresetId = rawTheme.themePreset || 'classic_green';
  const defaultPreset = BIO_THEME_PRESETS[currentPresetId] || BIO_THEME_PRESETS.classic_green;

  const [theme, setTheme] = useState({
    themePreset: currentPresetId,
    backgroundColor: rawTheme.backgroundColor || defaultPreset.backgroundColor,
    backgroundGradient:
      rawTheme.backgroundColor && !rawTheme.backgroundGradient
        ? undefined
        : rawTheme.backgroundGradient || defaultPreset.backgroundGradient,
    textColor: rawTheme.textColor || defaultPreset.textColor,
    subtitleColor: rawTheme.subtitleColor || defaultPreset.subtitleColor,
    buttonStyle:
      (rawTheme.buttonStyle as 'rounded' | 'pill' | 'square' | 'glass' | 'brutalist') ||
      defaultPreset.buttonStyle ||
      'rounded',
    buttonColor: rawTheme.buttonColor || defaultPreset.buttonColor,
    buttonTextColor: rawTheme.buttonTextColor || defaultPreset.buttonTextColor,
    buttonSubtitleColor: rawTheme.buttonSubtitleColor || defaultPreset.buttonSubtitleColor,
    buttonBorderColor: rawTheme.buttonBorderColor || defaultPreset.buttonBorderColor,
    buttonHoverEffect: (rawTheme.buttonHoverEffect as 'lift' | 'scale' | 'glow') || 'lift',
    fontFamily: (rawTheme.fontFamily as 'modern' | 'serif' | 'mono') || 'modern',
    avatarShape: (rawTheme.avatarShape as 'circle' | 'rounded' | 'squircle') || 'circle',
    avatarBorder: rawTheme.avatarBorder !== false,
    showVerifiedBadge: rawTheme.showVerifiedBadge !== false,
    profession: rawTheme.profession || business.tagline || 'Entrepreneur | Content Creator',
    showSocialIconsBar: rawTheme.showSocialIconsBar !== false,
    linksLayout: (rawTheme.linksLayout as 'stack' | 'grid') || 'stack',
    showStoreLink: rawTheme.showStoreLink === true || (business as any)?.showStoreOnBio === true,
    showPortfolioLink: rawTheme.showPortfolioLink === true || (business as any)?.showPortfolioOnBio === true,
    showOfficialLinksBadge: rawTheme.showOfficialLinksBadge === true || (business as any)?.showOfficialLinksBadge === true,
    showOffersCard: rawTheme.showOffersCard === true || business.showOffersOnBio === true,
    showServicesCard: rawTheme.showServicesCard === true || business.showServicesOnBio === true,
    backgroundConfig: normalizeBioBackgroundSettings(rawTheme.backgroundConfig, currentPresetId),
    socials: rawTheme.socials || (() => {
      const existingSocials = normalizeSocialLinksToObject(business.socialLinks, business.socials);
      return {
        whatsapp: business.whatsapp || existingSocials.whatsapp || '',
        instagram: existingSocials.instagram || '',
        youtube: existingSocials.youtube || '',
        telegram: existingSocials.telegram || '',
        linkedin: existingSocials.linkedin || '',
        twitter: existingSocials.twitter || '',
        facebook: existingSocials.facebook || '',
        discord: existingSocials.discord || '',
        spotify: existingSocials.spotify || '',
        github: existingSocials.github || '',
      };
    })(),
  });

  const [bioText, setBioText] = useState(
    business.bio || business.description || business.tagline || ''
  );

  const [analytics, setAnalytics] = useState<BioLinkAnalyticsData>(() =>
    computeBioLinkAnalytics([])
  );

  // Bio Link URL
  const publicUrl = getBioLinkUrl(business.slug);

  useEffect(() => {
    QRCode.toDataURL(publicUrl, {
      width: 280,
      margin: 2,
      color: { dark: '#064E3B', light: '#FFFFFF' },
    })
      .then((data) => setQrCodeUrl(data))
      .catch(() => {});
  }, [publicUrl]);

  useEffect(() => {
    if (!business.id) return;
    setLoading(true);
    let linksArrived = false;
    pendingOrderSyncRef.current = false;

    const applyIncomingLinks = (rawItems: BioLink[]) => {
      const sorted = sortBioLinks(rawItems);
      if (pendingOrderSyncRef.current) return;

      if (
        sorted.length > 0 &&
        hasBioLinkOrderCollisionOrGaps(sorted) &&
        normalizedLegacyBizRef.current !== business.id
      ) {
        normalizedLegacyBizRef.current = business.id;
        const normalized = normalizeBioLinksOrder(sorted);
        setLinks(normalized);
        updateBioLinksOrder(normalized, business.id).catch(() => {});
        return;
      }

      setLinks(sorted);
    };

    const unsubLinks = subscribeToBioLinks(
      business.id,
      (items) => {
        applyIncomingLinks(items as BioLink[]);
        linksArrived = true;
        setLoading(false);
      },
      () => {
        if (!linksArrived) setLoading(false);
      }
    );

    const unsubAnalytics = subscribeToBioLinkAnalytics(
      business.id,
      (data) => {
        setAnalytics(data);
      },
      (err) => {
        console.warn('Bio analytics live subscription fallback:', err);
      }
    );

    // Fallback quick initial read in case cache already has items
    getBioLinks(business.id)
      .then((cachedItems) => {
        if (!linksArrived && Array.isArray(cachedItems) && cachedItems.length > 0) {
          applyIncomingLinks(cachedItems as BioLink[]);
          setLoading(false);
        }
      })
      .catch(() => {});

    return () => {
      unsubLinks();
      unsubAnalytics();
    };
  }, [business.id]);

  // Profile switching safety: reset full theme, images, toggles, socials & bio text whenever active profile changes
  useEffect(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    const currentTheme = (business.bioTheme || {}) as any;
    const currentPreset = currentTheme.themePreset || 'classic_green';
    const defPreset = BIO_THEME_PRESETS[currentPreset] || BIO_THEME_PRESETS.classic_green;
    const existingSocials = normalizeSocialLinksToObject(business.socialLinks, business.socials);

    setBannerImage(business.banner || business.coverImage || '');
    setLogoImage(business.logo || business.profileImage || '');
    setTheme({
      themePreset: currentPreset,
      backgroundColor: currentTheme.backgroundColor || defPreset.backgroundColor,
      backgroundGradient:
        currentTheme.backgroundColor && !currentTheme.backgroundGradient
          ? undefined
          : currentTheme.backgroundGradient || defPreset.backgroundGradient,
      textColor: currentTheme.textColor || defPreset.textColor,
      subtitleColor: currentTheme.subtitleColor || defPreset.subtitleColor,
      buttonStyle:
        (currentTheme.buttonStyle as any) ||
        defPreset.buttonStyle ||
        'rounded',
      buttonColor: currentTheme.buttonColor || defPreset.buttonColor,
      buttonTextColor: currentTheme.buttonTextColor || defPreset.buttonTextColor,
      buttonSubtitleColor: currentTheme.buttonSubtitleColor || defPreset.buttonSubtitleColor,
      buttonBorderColor: currentTheme.buttonBorderColor || defPreset.buttonBorderColor,
      buttonHoverEffect: (currentTheme.buttonHoverEffect as any) || 'lift',
      fontFamily: (currentTheme.fontFamily as any) || 'modern',
      avatarShape: (currentTheme.avatarShape as any) || 'circle',
      avatarBorder: currentTheme.avatarBorder !== false,
      showVerifiedBadge: currentTheme.showVerifiedBadge !== false,
      profession: currentTheme.profession || business.tagline || 'Entrepreneur | Content Creator',
      showSocialIconsBar: currentTheme.showSocialIconsBar !== false,
      linksLayout: (currentTheme.linksLayout as 'stack' | 'grid') || 'stack',
      showStoreLink: currentTheme.showStoreLink === true || (business as any)?.showStoreOnBio === true,
      showPortfolioLink: currentTheme.showPortfolioLink === true || (business as any)?.showPortfolioOnBio === true,
      showOfficialLinksBadge:
        currentTheme.showOfficialLinksBadge === true || (business as any)?.showOfficialLinksBadge === true,
      showOffersCard: currentTheme.showOffersCard === true || business.showOffersOnBio === true,
      showServicesCard: currentTheme.showServicesCard === true || business.showServicesOnBio === true,
      backgroundConfig: normalizeBioBackgroundSettings(currentTheme.backgroundConfig, currentPreset),
      socials: currentTheme.socials || {
        whatsapp: business.whatsapp || existingSocials.whatsapp || '',
        instagram: existingSocials.instagram || '',
        youtube: existingSocials.youtube || '',
        telegram: existingSocials.telegram || '',
        linkedin: existingSocials.linkedin || '',
        twitter: existingSocials.twitter || '',
        facebook: existingSocials.facebook || '',
        discord: existingSocials.discord || '',
        spotify: existingSocials.spotify || '',
        github: existingSocials.github || '',
      },
    });
    setBioText(business.bio || business.description || business.tagline || '');
    setHasUnsavedChanges(false);
    setSaveStatus('idle');
    setActionError(null);
    setLinkError(null);
  }, [business.id]);

  const loadLinksAndStats = async (forceStatsRefresh = false) => {
    try {
      const [data, stats] = await Promise.all([
        getBioLinks(business.id) as Promise<BioLink[]>,
        getBioLinkAnalytics(business.id, forceStatsRefresh),
      ]);
      setLinks(sortBioLinks(data));
      setAnalytics(stats);
    } catch (err) {
      console.error('Error loading bio links:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshAnalytics = async () => {
    if (isRefreshingAnalytics) return;
    setIsRefreshingAnalytics(true);
    try {
      const stats = await getBioLinkAnalytics(business.id, true);
      setAnalytics(stats);
    } catch (err: any) {
      setActionError(err?.message || 'Unable to refresh live analytics right now.');
    } finally {
      setIsRefreshingAnalytics(false);
    }
  };

  const openAddPreset = (presetItem: typeof QUICK_PRESET_ITEMS[0]) => {
    const brand = getBrandConfig(presetItem.type);
    setType(presetItem.type);
    setTitle(presetItem.desc);
    setSubtitle(presetItem.subtitle || brand.defaultSubtitle);

    // Auto populate URL if business already has it
    if (presetItem.type === 'whatsapp') {
      const waNumber = (business.whatsapp || theme.socials?.whatsapp || '').replace(/[^0-9]/g, '');
      setUrl(waNumber ? `https://wa.me/${waNumber}` : 'https://wa.me/91');
    } else if (presetItem.type === 'instagram' && (getSocialLinkValue(business, 'instagram') || theme.socials?.instagram)) {
      const rawIg = getSocialLinkValue(business, 'instagram') || theme.socials?.instagram || '';
      setUrl(/^https?:\/\//i.test(rawIg) ? rawIg : `https://instagram.com/${rawIg.replace(/^@/, '')}`);
    } else if (presetItem.type === 'youtube' && (getSocialLinkValue(business, 'youtube') || theme.socials?.youtube)) {
      setUrl(getSocialLinkValue(business, 'youtube') || theme.socials?.youtube || brand.placeholderUrl);
    } else if (presetItem.type === 'telegram' && (getSocialLinkValue(business, 'telegram') || theme.socials?.telegram)) {
      const rawTg = getSocialLinkValue(business, 'telegram') || theme.socials?.telegram || '';
      setUrl(/^https?:\/\//i.test(rawTg) ? rawTg : `https://t.me/${rawTg.replace(/^@/, '')}`);
    } else if (presetItem.type === 'twitter' && (getSocialLinkValue(business, 'twitter') || theme.socials?.twitter)) {
      const rawTw = getSocialLinkValue(business, 'twitter') || theme.socials?.twitter || '';
      setUrl(/^https?:\/\//i.test(rawTw) ? rawTw : `https://x.com/${rawTw.replace(/^@/, '')}`);
    } else if (presetItem.type === 'website' && business.website) {
      setUrl(business.website);
    } else if (presetItem.type === 'digital_store') {
      setUrl(getDigitalStoreUrl(business.slug || business.id));
      setTitle('My Digital Store');
      setSubtitle('Products, downloads & catalog');
    } else if (presetItem.type === 'portfolio') {
      setUrl(getPortfolioUrl(business.slug || business.id));
      setTitle('My Portfolio');
      setSubtitle('Selected works & showcase');
    } else {
      setUrl(brand.placeholderUrl);
    }

    setEditingLinkId(null);
    setInsertPosition('bottom');
    setReelCode('');
    setLinkError(null);
    setActionError(null);
    setHighlight(false);
    setIsEditing(true);
    setActiveTab('links');
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    let safeUrl = url.trim();
    if (
      !safeUrl.startsWith('http://') &&
      !safeUrl.startsWith('https://') &&
      !safeUrl.startsWith('mailto:') &&
      !safeUrl.startsWith('tel:') &&
      !safeUrl.startsWith('#') &&
      !safeUrl.startsWith('/')
    ) {
      safeUrl = 'https://' + safeUrl;
    }

    setIsSaving(true);
    setLinkError(null);
    setActionError(null);
    try {
      const cleanReelCode = normalizeReelCode(reelCode);
      if (cleanReelCode) {
        const conflictCheck = await checkReelCodeConflict(
          business.id,
          cleanReelCode,
          editingLinkId || undefined
        );
        if (conflictCheck.conflict) {
          setLinkError(
            `Reel Code #${cleanReelCode} is already used by ${conflictCheck.existingType} "${conflictCheck.existingTitle}". Please choose a different code.`
          );
          setIsSaving(false);
          return;
        }
      }

      if (editingLinkId) {
        const payload = {
          type,
          title: title.trim() || getBrandConfig(type).defaultTitle,
          subtitle: subtitle.trim(),
          url: safeUrl,
          reelCode: cleanReelCode || undefined,
          highlight,
        };
        await updateBioLink(editingLinkId, payload);
        const currentIndex = links.findIndex((l) => l.id === editingLinkId);
        const updatedList = links.map((l) =>
          l.id === editingLinkId ? { ...l, ...payload } : l
        );
        if (currentIndex !== -1 && editTargetIndex !== currentIndex) {
          const reordered = reorderBioLinksToIndex(updatedList, currentIndex, editTargetIndex);
          pendingOrderSyncRef.current = true;
          setLinks(reordered);
          try {
            await updateBioLinksOrder(reordered, business.id);
          } finally {
            pendingOrderSyncRef.current = false;
          }
        } else {
          setLinks(sortBioLinks(updatedList));
        }
      } else {
        const nextOrder =
          insertPosition === 'top' ? 0 : getNextBottomBioLinkOrder(links);
        const payload = {
          type,
          title: title.trim() || getBrandConfig(type).defaultTitle,
          subtitle: subtitle.trim(),
          url: safeUrl,
          reelCode: cleanReelCode || undefined,
          highlight,
          enabled: true,
          order: nextOrder,
        };
        const createdId = await createBioLink(business.id, payload);
        const createdItem: BioLink = {
          id: createdId,
          businessId: business.id,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          ...payload,
        } as BioLink;

        if (insertPosition === 'top' && links.length > 0) {
          const remaining = links.filter((l) => l.id !== createdId);
          const reorderedTop = normalizeBioLinksOrder([createdItem, ...remaining]);
          pendingOrderSyncRef.current = true;
          setLinks(reorderedTop);
          try {
            await updateBioLinksOrder(reorderedTop, business.id);
          } finally {
            pendingOrderSyncRef.current = false;
          }
        } else {
          setLinks((prev) =>
            prev.some((l) => l.id === createdId)
              ? sortBioLinks(prev)
              : sortBioLinks([...prev, createdItem])
          );
        }
      }
      setIsEditing(false);
      setEditingLinkId(null);
      setInsertPosition('bottom');
      setTitle('');
      setSubtitle('');
      setUrl('');
      setReelCode('');
      setLinkError(null);
      setHighlight(false);
      setShowAutoSavedToast(true);
      setTimeout(() => setShowAutoSavedToast(false), 2000);
    } catch (err: any) {
      console.error('Error saving link:', err);
      setLinkError(err?.message || 'Could not save this link. Please check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteLink = async () => {
    if (!linkToDelete) return;
    setIsDeletingLink(true);
    setActionError(null);
    const targetId = linkToDelete.id;
    try {
      await deleteBioLink(targetId);
      const remaining = normalizeBioLinksOrder(links.filter((l) => l.id !== targetId));
      setLinks(remaining);
      if (remaining.length > 0) {
        updateBioLinksOrder(remaining, business.id).catch(() => {});
      }
      setLinkToDelete(null);
    } catch (err: any) {
      console.error('Error deleting bio link:', err);
      setActionError(err?.message || 'Failed to delete bio link. Please try again.');
    } finally {
      setIsDeletingLink(false);
    }
  };

  const toggleLinkItem = async (id: string, current: boolean) => {
    setActionError(null);
    setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, enabled: !current } : l)));
    try {
      await updateBioLink(id, { enabled: !current });
    } catch (err: any) {
      setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, enabled: current } : l)));
      setActionError(err?.message || 'Failed to update link visibility.');
    }
  };

  const commitLinksOrder = async (nextLinks: BioLink[]) => {
    const previousLinks = links.map((l) => ({ ...l }));
    const normalized = normalizeBioLinksOrder(nextLinks);

    setActionError(null);
    pendingOrderSyncRef.current = true;
    setIsReordering(true);
    setLinks(normalized);

    try {
      await updateBioLinksOrder(normalized, business.id);
      setShowAutoSavedToast(true);
      setTimeout(() => setShowAutoSavedToast(false), 1800);
    } catch (err: any) {
      setLinks(previousLinks);
      setActionError(err?.message || 'Failed to save new link order. Please try again.');
    } finally {
      pendingOrderSyncRef.current = false;
      setIsReordering(false);
    }
  };

  const moveLinkToPosition = async (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= links.length ||
      toIndex >= links.length
    ) {
      return;
    }
    const reordered = reorderBioLinksToIndex<BioLink>(links, fromIndex, toIndex);
    await commitLinksOrder(reordered);
  };

  const moveLink = async (index: number, dir: 'up' | 'down') => {
    if (dir === 'up' && index === 0) return;
    if (dir === 'down' && index === links.length - 1) return;
    const target = dir === 'up' ? index - 1 : index + 1;
    await moveLinkToPosition(index, target);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const syncBusinessUpdate = async (updates: Partial<BusinessProfile>): Promise<boolean> => {
    const updatedBiz: BusinessProfile = {
      ...latestBusinessRef.current,
      ...updates,
      updatedAt: Date.now(),
    };
    try {
      setActionError(null);
      await updateBusinessProfile(latestBusinessRef.current.id, updates);
      latestOnUpdatedRef.current?.(updatedBiz);
      return true;
    } catch (err: any) {
      console.error('Failed to update business profile:', err);
      setActionError(err?.message || 'Unable to sync changes right now. Please try again.');
      return false;
    }
  };

  const handleSaveAppearance = async () => {
    setIsSaving(true);
    setSaveStatus('saving');
    setActionError(null);
    try {
      const updatedTheme = { ...theme };
      const baseSocials = normalizeSocialLinksToObject(business.socialLinks, business.socials);
      const mergedSocialLinks = {
        ...baseSocials,
        whatsapp: theme.socials?.whatsapp || '',
        instagram: theme.socials?.instagram || '',
        youtube: theme.socials?.youtube || '',
        telegram: theme.socials?.telegram || '',
        linkedin: theme.socials?.linkedin || '',
        twitter: theme.socials?.twitter || '',
        facebook: theme.socials?.facebook || '',
        discord: theme.socials?.discord || '',
        spotify: theme.socials?.spotify || '',
        github: theme.socials?.github || '',
      };
      const payloadUpdates: Partial<BusinessProfile> = {
        banner: bannerImage || undefined,
        coverImage: bannerImage || undefined,
        logo: logoImage || undefined,
        profileImage: logoImage || undefined,
        bio: bioText,
        description: bioText,
        tagline: theme.profession,
        whatsapp: theme.socials?.whatsapp || business.whatsapp,
        socialLinks: mergedSocialLinks,
        bioTheme: updatedTheme,
        showStoreOnBio: updatedTheme.showStoreLink === true,
        showPortfolioOnBio: updatedTheme.showPortfolioLink === true,
        showOfficialLinksBadge: updatedTheme.showOfficialLinksBadge === true,
        showOffersOnBio: updatedTheme.showOffersCard === true,
        showServicesOnBio: updatedTheme.showServicesCard === true,
      };
      const updatedBiz: BusinessProfile = {
        ...business,
        ...payloadUpdates,
        updatedAt: Date.now(),
      };
      await updateBusinessProfile(business.id, payloadUpdates);
      onBusinessUpdated?.(updatedBiz);
      setHasUnsavedChanges(false);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err: any) {
      console.error('Failed to save appearance:', err);
      setSaveStatus('idle');
      setActionError(err?.message || 'Failed to save appearance changes.');
    } finally {
      setIsSaving(false);
    }
  };

  // Debounced auto-save to Firestore after 2-second delay of inactivity
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        setSaveStatus('saving');
        setActionError(null);
        const currentBiz = latestBusinessRef.current;
        const baseSocials = normalizeSocialLinksToObject(currentBiz.socialLinks, currentBiz.socials);
        const mergedSocialLinks = {
          ...baseSocials,
          whatsapp: theme.socials?.whatsapp || '',
          instagram: theme.socials?.instagram || '',
          youtube: theme.socials?.youtube || '',
          telegram: theme.socials?.telegram || '',
          linkedin: theme.socials?.linkedin || '',
          twitter: theme.socials?.twitter || '',
          facebook: theme.socials?.facebook || '',
          discord: theme.socials?.discord || '',
          spotify: theme.socials?.spotify || '',
          github: theme.socials?.github || '',
        };
        const payloadUpdates: Partial<BusinessProfile> = {
          banner: bannerImage || undefined,
          coverImage: bannerImage || undefined,
          logo: logoImage || undefined,
          profileImage: logoImage || undefined,
          bio: bioText,
          description: bioText,
          tagline: theme.profession,
          whatsapp: theme.socials?.whatsapp || currentBiz.whatsapp,
          socialLinks: mergedSocialLinks,
          bioTheme: theme,
          showStoreOnBio: theme.showStoreLink === true,
          showPortfolioOnBio: theme.showPortfolioLink === true,
          showOfficialLinksBadge: theme.showOfficialLinksBadge === true,
          showOffersOnBio: theme.showOffersCard === true,
          showServicesOnBio: theme.showServicesCard === true,
        };
        const updatedBiz: BusinessProfile = {
          ...currentBiz,
          ...payloadUpdates,
          updatedAt: Date.now(),
        };
        await updateBusinessProfile(currentBiz.id, payloadUpdates);
        latestOnUpdatedRef.current?.(updatedBiz);
        setHasUnsavedChanges(false);
        setSaveStatus('saved');
        setShowAutoSavedToast(true);
        setTimeout(() => setShowAutoSavedToast(false), 2500);
        setTimeout(() => setSaveStatus('idle'), 3000);
      } catch (err: any) {
        console.error('Debounced auto-save error in BioProfileManager:', err);
        setSaveStatus('idle');
        setActionError(err?.message || 'Auto-save failed. Click Save Changes to retry.');
      }
    }, 1800);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [theme, bioText, logoImage, bannerImage, hasUnsavedChanges, business.id]);

  const handleThemeChange = (key: string, value: any) => {
    const updatedTheme: any = { ...theme, [key]: value };
    // If background color is changed, clear gradient so solid color is immediately visible
    if (key === 'backgroundColor') {
      updatedTheme.backgroundGradient = '';
      updatedTheme.backgroundConfig = {
        ...normalizeBioBackgroundSettings(theme.backgroundConfig, theme.themePreset),
        type: 'none',
        imageUrl: '',
      };
    }
    setTheme(updatedTheme);
    setHasUnsavedChanges(true);
  };

  const handleBackgroundChange = (
    nextBackground: BioBackgroundSettings,
    themeColors?: {
      backgroundColor?: string;
      backgroundGradient?: string;
      textColor?: string;
      subtitleColor?: string;
    }
  ) => {
    setTheme((prev) => ({
      ...prev,
      ...(themeColors?.backgroundColor ? { backgroundColor: themeColors.backgroundColor } : {}),
      ...(themeColors && 'backgroundGradient' in themeColors
        ? { backgroundGradient: themeColors.backgroundGradient || undefined }
        : {}),
      ...(themeColors?.textColor ? { textColor: themeColors.textColor } : {}),
      ...(themeColors?.subtitleColor ? { subtitleColor: themeColors.subtitleColor } : {}),
      backgroundConfig: normalizeBioBackgroundSettings(nextBackground, prev.themePreset),
    }));
    setHasUnsavedChanges(true);
  };

  const handleResetBackground = () => {
    const activePreset = BIO_THEME_PRESETS[theme.themePreset] || BIO_THEME_PRESETS.classic_green;
    setTheme((prev) => ({
      ...prev,
      backgroundColor: activePreset.backgroundColor,
      backgroundGradient: activePreset.backgroundGradient,
      textColor: activePreset.textColor,
      subtitleColor: activePreset.subtitleColor,
      backgroundConfig: {
        ...DEFAULT_BIO_BACKGROUND_SETTINGS,
        type: 'theme',
        themeId: activePreset.id,
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleRemoveBackground = () => {
    setTheme((prev) => ({
      ...prev,
      backgroundGradient: undefined,
      backgroundConfig: {
        ...DEFAULT_BIO_BACKGROUND_SETTINGS,
        type: 'none',
        imageUrl: '',
        overlayOpacity: 0,
        blur: 0,
        brightness: 100,
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleToggleSection = async (
    key:
      | 'showStoreLink'
      | 'showPortfolioLink'
      | 'showOfficialLinksBadge'
      | 'showOffersCard'
      | 'showServicesCard',
    val: boolean
  ) => {
    const prevVal = theme[key];
    const updatedTheme: any = { ...theme, [key]: val };
    setTheme(updatedTheme);
    setHasUnsavedChanges(false);

    const updates: Partial<BusinessProfile> = {
      bioTheme: updatedTheme,
    };
    if (key === 'showStoreLink') updates.showStoreOnBio = val;
    if (key === 'showPortfolioLink') updates.showPortfolioOnBio = val;
    if (key === 'showOfficialLinksBadge') updates.showOfficialLinksBadge = val;
    if (key === 'showOffersCard') updates.showOffersOnBio = val;
    if (key === 'showServicesCard') updates.showServicesOnBio = val;

    const ok = await syncBusinessUpdate(updates);
    if (ok) {
      setShowAutoSavedToast(true);
      setTimeout(() => setShowAutoSavedToast(false), 2000);
    } else {
      setTheme((curr: any) => ({ ...curr, [key]: prevVal }));
    }
  };

  const handleApplyPreset = async (presetId: string) => {
    const p = BIO_THEME_PRESETS[presetId];
    if (!p) return;
    const prevTheme = theme;
    const updatedTheme = {
      ...theme,
      themePreset: p.id,
      backgroundColor: p.backgroundColor,
      backgroundGradient: p.backgroundGradient,
      textColor: p.textColor,
      subtitleColor: p.subtitleColor,
      buttonStyle: p.buttonStyle,
      buttonColor: p.buttonColor,
      buttonTextColor: p.buttonTextColor,
      buttonSubtitleColor: p.buttonSubtitleColor,
      buttonBorderColor: p.buttonBorderColor,
      backgroundConfig: {
        ...DEFAULT_BIO_BACKGROUND_SETTINGS,
        type: 'theme' as const,
        themeId: p.id,
      },
    };
    setTheme(updatedTheme);
    setHasUnsavedChanges(false);
    const ok = await syncBusinessUpdate({ bioTheme: updatedTheme });
    if (ok) {
      setShowAutoSavedToast(true);
      setTimeout(() => setShowAutoSavedToast(false), 2000);
    } else {
      setTheme(prevTheme);
    }
  };

  const handleSocialChange = (platform: string, val: string) => {
    const newSocials = { ...(theme.socials || {}), [platform]: val };
    const updatedTheme = { ...theme, socials: newSocials };
    setTheme(updatedTheme);
    setHasUnsavedChanges(true);
  };

  // Pre-seed Starter Links if list is completely empty (batched in parallel for speed)
  const handleAddStarterLinks = async () => {
    setIsSaving(true);
    setActionError(null);
    try {
      const waNumber = (business.whatsapp || business.phone || '').replace(/[^0-9]/g, '');
      const defaultLinks = [
        {
          type: 'whatsapp',
          title: 'Chat on WhatsApp',
          subtitle: 'Quickly connect with me',
          url: waNumber ? `https://wa.me/${waNumber}` : 'https://wa.me/91',
          order: 0,
          enabled: true,
        },
        {
          type: 'website',
          title: 'Visit My Website',
          subtitle: 'Check my portfolio & services',
          url: business.website || 'https://pagebee.in',
          order: 1,
          enabled: true,
        },
        {
          type: 'youtube',
          title: 'YouTube Channel',
          subtitle: 'Subscribe & watch my videos',
          url: 'https://youtube.com',
          order: 2,
          enabled: true,
        },
        {
          type: 'telegram',
          title: 'Telegram Channel',
          subtitle: 'Join my Telegram community',
          url: 'https://t.me',
          order: 3,
          enabled: true,
        },
        {
          type: 'digital_store',
          title: 'My Digital Products',
          subtitle: 'Notes, eBooks, Templates & more',
          url: getDigitalStoreUrl(business.slug),
          order: 4,
          enabled: true,
        },
        {
          type: 'consultation',
          title: 'Book a 1:1 Consultation',
          subtitle: 'Pick a slot that works for you',
          url: 'https://calendly.com',
          order: 5,
          enabled: true,
        },
      ];

      await Promise.all(defaultLinks.map((item) => createBioLink(business.id, item)));
      await loadLinksAndStats(false);
      setShowAutoSavedToast(true);
      setTimeout(() => setShowAutoSavedToast(false), 2000);
    } catch (err: any) {
      console.error('Error adding starter links:', err);
      setActionError(err?.message || 'Could not add starter links. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const getRadiusClass = () => {
    if (theme.buttonStyle === 'pill') return 'rounded-full px-4';
    if (theme.buttonStyle === 'square') return 'rounded-lg';
    if (theme.buttonStyle === 'glass') return 'rounded-2xl backdrop-blur-md bg-white/20 border-white/20 shadow-sm';
    if (theme.buttonStyle === 'brutalist') return 'rounded-none border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]';
    return 'rounded-2xl';
  };

  const getFontFamilyClass = () => {
    if (theme.fontFamily === 'serif') return 'font-serif';
    if (theme.fontFamily === 'mono') return 'font-mono';
    return 'font-sans';
  };

  const getAvatarShapeClass = () => {
    if (theme.avatarShape === 'rounded') return 'rounded-2xl';
    if (theme.avatarShape === 'squircle') return 'rounded-3xl';
    return 'rounded-full';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-24 animate-in fade-in">
      {actionError && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-rose-600 hover:text-rose-800 font-bold shrink-0 px-2 py-0.5 rounded-lg hover:bg-rose-100"
          >
            Dismiss
          </button>
        </div>
      )}
      {/* Top Value Banner (Matching reference image) */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-500/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-emerald-500/10 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Store className="w-3.5 h-3.5" />
              <span>Universal Bio Link</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black font-heading tracking-tight leading-tight">
              One Link. <span className="text-emerald-400">Everything You Do.</span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              All your links, services, products & more in one beautiful, high-converting bio page.
              Share it on Instagram, WhatsApp, YouTube, and X.
            </p>

            {/* Micro feature pills */}
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-xs font-semibold text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> One Link for Everything
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-xs font-semibold text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Real Social Media Icons
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-xs font-semibold text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 7 High-Craft Themes
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-xs font-semibold text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Real Time Click Analytics
              </span>
            </div>
          </div>

          {/* Quick URL & Action Box */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 flex flex-col gap-3 min-w-[280px]">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Your Universal Bio Link</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            <div className="p-2.5 bg-black/40 rounded-xl border border-white/10 font-mono text-xs text-emerald-300 truncate select-all">
              {publicUrl}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleCopy}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  copied
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white text-slate-900 hover:bg-slate-100'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>

              <button
                onClick={() => setQrModalOpen(true)}
                className="py-2 px-3 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white transition flex items-center justify-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Code</span>
              </button>
            </div>

            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Public View</span>
            </a>
          </div>
        </div>
      </div>

      {/* 3-Column Work Area: Left = Controls & Management, Right = Live Phone Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: Tabs, Links Management, Customization */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Navigation Tabs */}
          <div className="flex overflow-x-auto sm:overflow-visible gap-1.5 p-1.5 bg-slate-100 rounded-2xl border border-slate-200 shadow-inner no-scrollbar">
            {[
              { id: 'links', icon: Layers, label: 'Links & Content' },
              { id: 'appearance', icon: Palette, label: 'Customize Everything' },
              { id: 'analytics', icon: BarChart2, label: 'Real Time Analytics' },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 sm:flex-1 justify-center cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white shadow-md text-emerald-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: LINKS MANAGEMENT */}
          {activeTab === 'links' && (
            <div className="space-y-6">
              {/* Unified Public Page & Bio Modules Chooser (Zero-Confusion) */}
              <PublicPageModuleController
                business={business}
                onBusinessUpdated={(updated) => onBusinessUpdated?.(updated)}
                onOpenAddTools={onOpenAddTools}
                compact
              />

              {/* "Add Any Link Type" Preset Grid (From reference image!) */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-slate-900 text-base">Add Any Link Type</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Click any platform below to instantly pre-fill and add with authentic brand styling.
                    </p>
                  </div>
                  {links.length === 0 && (
                    <button
                      onClick={handleAddStarterLinks}
                      disabled={isSaving}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition flex items-center gap-1.5 border border-emerald-200"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Add Starter Links</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 pt-2">
                  {QUICK_PRESET_ITEMS.map((item) => {
                    const brand = getBrandConfig(item.type);
                    return (
                      <button
                        key={item.type}
                        onClick={() => openAddPreset(item)}
                        className="group flex flex-col items-center p-3 rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-emerald-400 hover:shadow-md transition text-center"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm mb-2 transition-transform duration-200 group-hover:scale-110"
                          style={{
                            background:
                              item.type === 'instagram'
                                ? 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)'
                                : brand.color,
                          }}
                        >
                          <SocialBrandIcon type={item.type} size={20} className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-bold text-slate-800 leading-tight group-hover:text-emerald-700">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add / Edit Form */}
              {isEditing && (
                <form
                  onSubmit={handleSaveLink}
                  className="bg-white p-6 rounded-3xl shadow-md border-2 border-emerald-500 space-y-4 animate-in fade-in"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                        style={{ backgroundColor: getBrandConfig(type).color }}
                      >
                        <SocialBrandIcon type={type} size={16} />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {editingLinkId ? 'Edit Link' : 'Add New Link'}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="text-xs font-bold text-slate-400 hover:text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Platform */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Platform / Icon
                      </label>
                      <select
                        value={type}
                        onChange={(e) => {
                          const newType = e.target.value;
                          setType(newType);
                          const cfg = getBrandConfig(newType);
                          if (!title) setTitle(cfg.defaultTitle);
                          if (!subtitle) setSubtitle(cfg.defaultSubtitle);
                        }}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        {Object.values(BRAND_CONFIGS).map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Title */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Main Title (Bold)
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Chat on WhatsApp"
                        required
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>

                    {/* Subtitle */}
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Subtitle / Description (Secondary text)
                      </label>
                      <input
                        type="text"
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        placeholder="e.g. Quickly connect with me, Subscribe to my channel, etc."
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>

                    {/* Destination URL */}
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Destination URL
                      </label>
                      <input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://..."
                        required
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>

                    {/* Optional Reel Code (#12) */}
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Reel Code (Optional — e.g. 12, 45)
                      </label>
                      <input
                        type="text"
                        value={reelCode}
                        onChange={(e) => {
                          setReelCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12));
                          setLinkError(null);
                        }}
                        placeholder="12 (lets followers type #12 to find this link instantly)"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                      {linkError && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">{linkError}</p>
                      )}
                    </div>

                    {/* Display Position / Order Control */}
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Display Order on Bio Page
                      </label>
                      {editingLinkId ? (
                        <select
                          value={editTargetIndex}
                          onChange={(e) => setEditTargetIndex(Number(e.target.value))}
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                        >
                          {links.map((item, idx) => (
                            <option key={item.id} value={idx}>
                              #{idx + 1} {idx === 0 ? '(First / Top Position)' : ''}
                              {idx === links.length - 1 && links.length > 1 ? '(Last / Bottom)' : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setInsertPosition('top')}
                            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              insertPosition === 'top'
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <ArrowUpToLine className="w-3.5 h-3.5 shrink-0" />
                            <span>Add First (#1 Top)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setInsertPosition('bottom')}
                            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              insertPosition === 'bottom'
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <MoveDown className="w-3.5 h-3.5 shrink-0" />
                            <span>Add at Bottom (#{links.length + 1})</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Featured / Highlight Toggle */}
                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-3 p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl cursor-pointer hover:bg-amber-50 transition select-none">
                        <input
                          type="checkbox"
                          checked={highlight}
                          onChange={(e) => setHighlight(e.target.checked)}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                            <span>Feature This Link</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-black">
                              High Priority
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Adds an attention-grabbing ribbon badge & pulse glow to drive up to 3x more clicks.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 text-slate-500 hover:text-slate-800 font-bold text-xs rounded-xl hover:bg-slate-100 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                    >
                      {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Save Link</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Store & Portfolio Modules Visibility Switches Card */}
              {/* Header Official Links Badge Toggle */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 block leading-tight">
                      Official Links Header Badge
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Show or hide the small "Official Links" sparkle text at the top of your Bio page.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSection('showOfficialLinksBadge', !theme.showOfficialLinksBadge)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                    theme.showOfficialLinksBadge ? 'bg-purple-600' : 'bg-slate-300'
                  }`}
                  title={theme.showOfficialLinksBadge ? 'Official links header text enabled' : 'Official links header text disabled'}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform shadow-xs ${
                      theme.showOfficialLinksBadge ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Existing Links List */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-black text-slate-900 text-base">
                        Your Bio Links ({links.length})
                      </h3>
                      {isReordering && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Saving order…</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Drag &amp; drop, pick exact position (#1, #2…), or click Pin #1 to set which link appears first.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div
                      className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200"
                      title="Desktop & public link display layout"
                    >
                      <button
                        type="button"
                        onClick={() => handleThemeChange('linksLayout', 'stack')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                          theme.linksLayout !== 'grid'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Rows3 className="w-3.5 h-3.5" />
                        <span>Stack #1→N</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleThemeChange('linksLayout', 'grid')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                          theme.linksLayout === 'grid'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>2-Col Grid</span>
                      </button>
                    </div>
                    {!isEditing && (
                      <button
                        onClick={() => {
                          setEditingLinkId(null);
                          setInsertPosition('bottom');
                          setTitle('');
                          setSubtitle('');
                          setUrl('');
                          setReelCode('');
                          setLinkError(null);
                          setHighlight(false);
                          setActionError(null);
                          setType('custom');
                          setIsEditing(true);
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Custom Link</span>
                      </button>
                    )}
                  </div>
                </div>

                {loading ? (
                  <div className="py-8">
                    <DashboardSkeleton count={3} type="list" />
                  </div>
                ) : links.length === 0 && !isEditing ? (
                  <DashboardEmptyState
                    icon={Layers}
                    title="No Bio Links Created Yet"
                    description="Click on any preset icon above (like WhatsApp or Instagram) or add starter links to create your bio page instantly."
                    actionLabel="Add Starter Links"
                    onAction={handleAddStarterLinks}
                  />
                ) : (
                  <div className="space-y-3">
                    {links.map((link, index) => {
                      const brand = getBrandConfig(link.type);
                      const displaySubtitle = link.subtitle || brand.defaultSubtitle;
                      const isDragging = draggedIndex === index;
                      const isDropTarget = dragOverIndex === index && draggedIndex !== null && draggedIndex !== index;

                      return (
                        <div
                          key={link.id}
                          draggable={!isReordering && !isSaving}
                          onDragStart={(e) => {
                            setDraggedIndex(index);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(index));
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverIndex !== index) {
                              setDragOverIndex(index);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverIndex === index) {
                              setDragOverIndex(null);
                            }
                          }}
                          onDrop={async (e) => {
                            e.preventDefault();
                            const rawSource = e.dataTransfer.getData('text/plain');
                            const from = draggedIndex !== null ? draggedIndex : Number(rawSource);
                            setDraggedIndex(null);
                            setDragOverIndex(null);
                            if (Number.isInteger(from) && from !== index) {
                              await moveLinkToPosition(from, index);
                            }
                          }}
                          onDragEnd={() => {
                            setDraggedIndex(null);
                            setDragOverIndex(null);
                          }}
                          className={`flex flex-wrap sm:flex-nowrap items-center gap-3 p-3.5 rounded-2xl border transition-all ${
                            isDropTarget
                              ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/50 scale-[1.01]'
                              : link.enabled
                              ? 'bg-white border-slate-200 hover:border-emerald-400 hover:shadow-sm'
                              : 'bg-slate-50 border-slate-200/60 opacity-60'
                          } ${isDragging ? 'opacity-50 ring-2 ring-emerald-400' : ''}`}
                        >
                          {/* Reorder Handle + Up/Down + Rank Badge */}
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <div className="flex flex-col gap-0.5 items-center px-1">
                              <button
                                type="button"
                                onClick={() => moveLink(index, 'up')}
                                disabled={index === 0 || isReordering}
                                title="Move Up"
                                aria-label={`Move ${link.title} up`}
                                className="text-slate-400 hover:text-slate-800 disabled:opacity-20 transition cursor-pointer disabled:cursor-default"
                              >
                                <MoveUp className="w-3.5 h-3.5" />
                              </button>
                              <span
                                title="Drag to reorder"
                                className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-emerald-600 p-0.5"
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <button
                                type="button"
                                onClick={() => moveLink(index, 'down')}
                                disabled={index === links.length - 1 || isReordering}
                                title="Move Down"
                                aria-label={`Move ${link.title} down`}
                                className="text-slate-400 hover:text-slate-800 disabled:opacity-20 transition cursor-pointer disabled:cursor-default"
                              >
                                <MoveDown className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Clear #1, #2, #3 Position Indicator */}
                            <span
                              className={`min-w-[30px] h-7 px-2 rounded-lg text-[11px] font-black flex items-center justify-center border ${
                                index === 0
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                              title={index === 0 ? 'Shown 1st on your Bio Link page' : `Shown #${index + 1} on your Bio Link page`}
                            >
                              #{index + 1}
                            </span>
                          </div>

                          {/* Authentic Brand Icon Container */}
                          <div
                            className="w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0 shadow-sm"
                            style={{
                              background:
                                link.type === 'instagram'
                                  ? 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)'
                                  : brand.color,
                            }}
                          >
                            <SocialBrandIcon
                              type={link.type}
                              size={22}
                              className="w-5.5 h-5.5 text-white"
                            />
                          </div>

                          {/* Title and Subtitle */}
                          <div className="flex-1 min-w-[140px] pr-2">
                            <div className="font-bold text-slate-900 text-sm truncate flex items-center gap-1.5 flex-wrap">
                              <span className="truncate">{link.title}</span>
                              {index === 0 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                                  1st · Top
                                </span>
                              )}
                              {link.highlight && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                                  <Star className="w-2.5 h-2.5 fill-amber-600 text-amber-600" />
                                  <span>Featured</span>
                                </span>
                              )}
                              {link.reelCode && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-mono font-bold">
                                  #{link.reelCode}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                <MousePointerClick className="w-2.5 h-2.5" />
                                {(analytics.clicksPerLink?.[link.id] || 0).toLocaleString()}
                              </span>
                            </div>
                            {displaySubtitle && (
                              <div className="text-xs text-slate-500 truncate mt-0.5">
                                {displaySubtitle}
                              </div>
                            )}
                            <div className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                              {link.url}
                            </div>
                          </div>

                          {/* Order Selector + Pin #1 + Actions: Toggle, Edit, Delete */}
                          <div className="flex items-center gap-1.5 flex-shrink-0 ml-auto">
                            {links.length > 1 && (
                              <>
                                {index > 0 && (
                                  <button
                                    type="button"
                                    disabled={isReordering}
                                    onClick={() => moveLinkToPosition(index, 0)}
                                    title="Make 1st link (Move to Top)"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition whitespace-nowrap cursor-pointer disabled:opacity-40"
                                  >
                                    <ArrowUpToLine className="w-3 h-3" />
                                    <span>Pin #1</span>
                                  </button>
                                )}
                                <select
                                  aria-label={`Set position for ${link.title}`}
                                  title="Jump to exact position"
                                  disabled={isReordering}
                                  value={index}
                                  onChange={(e) => moveLinkToPosition(index, Number(e.target.value))}
                                  className="h-7 px-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                                >
                                  {links.map((_, posIdx) => (
                                    <option key={posIdx} value={posIdx}>
                                      Pos #{posIdx + 1}
                                    </option>
                                  ))}
                                </select>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleLinkItem(link.id, link.enabled)}
                              className={`w-10 h-5.5 rounded-full flex items-center transition-colors px-0.5 cursor-pointer ${
                                link.enabled ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                              title={link.enabled ? 'Visible on profile' : 'Hidden'}
                            >
                              <div
                                className={`w-4.5 h-4.5 rounded-full bg-white shadow-sm transform transition-transform ${
                                  link.enabled ? 'translate-x-4.5' : 'translate-x-0'
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingLinkId(link.id);
                                setEditTargetIndex(index);
                                setType(link.type);
                                setTitle(link.title);
                                setSubtitle(link.subtitle || '');
                                setUrl(link.url);
                                setReelCode(link.reelCode || '');
                                setLinkError(null);
                                setHighlight(link.highlight || false);
                                setIsEditing(true);
                              }}
                              className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition cursor-pointer"
                              title="Edit link"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setLinkToDelete(link)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                              title="Delete link"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: APPEARANCE & CUSTOMIZATION (Matching reference image) */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Top Appearance Action Bar */}
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 rounded-3xl text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-black text-lg flex items-center gap-2">
                    <Sliders className="w-5 h-5" />
                    <span>Bio Appearance Studio</span>
                  </h3>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    Customize your background, profile theme, typography, shapes, and colors with instant mobile &amp; desktop preview.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {hasUnsavedChanges && (
                    <span className="text-[11px] font-bold bg-amber-400 text-slate-900 px-3 py-1 rounded-full animate-pulse shadow-sm">
                      ● Unsaved Changes
                    </span>
                  )}
                  <button
                    onClick={handleSaveAppearance}
                    disabled={isSaving}
                    className="px-5 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 active:scale-95 font-black text-xs rounded-xl shadow-lg transition flex items-center gap-2 cursor-pointer"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    ) : saveStatus === 'saved' ? (
                      <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                    ) : (
                      <Save className="w-4 h-4 text-emerald-600" />
                    )}
                    <span>
                      {saveStatus === 'saved'
                        ? 'Saved!'
                        : isSaving
                        ? 'Saving...'
                        : 'Save Changes'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Bio Links Background Customization System */}
              <BioBackgroundCustomizer
                businessId={business.id}
                backgroundConfig={theme.backgroundConfig || DEFAULT_BIO_BACKGROUND_SETTINGS}
                isSaving={isSaving}
                hasUnsavedChanges={hasUnsavedChanges}
                onBackgroundChange={handleBackgroundChange}
                onSaveChanges={handleSaveAppearance}
                onResetBackground={handleResetBackground}
                onRemoveBackground={handleRemoveBackground}
              />

              {/* Curated Theme Presets Grid */}
              {(() => {
                const allPresets = Object.values(BIO_THEME_PRESETS);
                const categories = ['All', ...Array.from(new Set(allPresets.map((p) => p.category)))];
                const visiblePresets =
                  themeCategoryFilter === 'All'
                    ? allPresets
                    : allPresets.filter((p) => p.category === themeCategoryFilter);

                return (
                  <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="font-black text-slate-900 text-base">One-Tap Theme Presets</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Browse {allPresets.length} designer presets or customize colors below.
                        </p>
                      </div>
                      <span className="self-start sm:self-center text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        {BIO_THEME_PRESETS[theme.themePreset]?.name || theme.themePreset || 'Custom'} Active
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {categories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setThemeCategoryFilter(cat)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                            themeCategoryFilter === cat
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      {visiblePresets.map((p) => {
                        const isSelected = theme.themePreset === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleApplyPreset(p.id)}
                            className={`p-3 rounded-2xl border text-left flex flex-col justify-between h-24 transition-all relative overflow-hidden cursor-pointer ${
                              isSelected
                                ? 'border-emerald-600 ring-2 ring-emerald-500/20 shadow-md'
                                : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                            }`}
                            style={{
                              backgroundColor: p.backgroundColor,
                              backgroundImage: p.backgroundGradient,
                            }}
                          >
                            <div className="flex items-center justify-between w-full gap-1">
                              <span
                                className="font-black text-xs truncate drop-shadow-sm"
                                style={{ color: p.textColor }}
                              >
                                {p.name}
                              </span>
                              {isSelected && (
                                <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                            </div>

                            {/* Mini preview card */}
                            <div
                              className="w-full py-1.5 px-2 rounded text-[10px] font-bold text-center truncate shadow-sm mt-auto"
                              style={{
                                backgroundColor: p.buttonColor,
                                color: p.buttonTextColor,
                                border: `1px solid ${p.buttonBorderColor || 'transparent'}`,
                              }}
                            >
                              Button Card
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Profile Card & Info */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-5">
                <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>Profile Identity & Cover Banner</span>
                </h3>

                {/* Profile Photo & Cover Banner Upload Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                  <ImageUploadInput
                    label="Profile Photo / Avatar"
                    value={logoImage || getBusinessLogo(business) || ''}
                    onChange={(val) => {
                      setLogoImage(val);
                      setHasUnsavedChanges(true);
                    }}
                    aspectRatio="square"
                    suggestedPresetType="logo"
                    placeholder="Enter avatar URL (HTTPS/HTTP) or upload..."
                    helperText="1:1 square profile picture shown in your bio header."
                  />

                  <ImageUploadInput
                    label="Cover Banner Image"
                    value={bannerImage || business.banner || business.coverImage || ''}
                    onChange={(val) => {
                      setBannerImage(val);
                      setHasUnsavedChanges(true);
                    }}
                    aspectRatio="banner"
                    suggestedPresetType="banner"
                    placeholder="Enter cover banner URL (HTTPS/HTTP) or upload..."
                    helperText="Wide cover banner displayed at the very top of your Bio Link page."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Profession / Tagline */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Profession / Title (Subtitle)
                    </label>
                    <input
                      type="text"
                      value={theme.profession}
                      onChange={(e) => handleThemeChange('profession', e.target.value)}
                      placeholder="e.g. Entrepreneur | Content Creator"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>

                  {/* Verified Badge Toggle */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Verified Creator Badge
                    </label>
                    <button
                      type="button"
                      onClick={() => handleThemeChange('showVerifiedBadge', !theme.showVerifiedBadge)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition ${
                        theme.showVerifiedBadge
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Green Verified Checkmark</span>
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          theme.showVerifiedBadge ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Avatar Shape Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Avatar Picture Shape
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'circle', label: 'Circle', radius: 'rounded-full' },
                        { id: 'rounded', label: 'Rounded', radius: 'rounded-2xl' },
                        { id: 'squircle', label: 'Squircle', radius: 'rounded-3xl' },
                      ].map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => handleThemeChange('avatarShape', av.id)}
                          className={`py-2 px-2 border text-center text-xs font-bold transition ${
                            theme.avatarShape === av.id
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          } rounded-xl`}
                        >
                          <div className={`w-5 h-5 mx-auto mb-1 bg-slate-300 ${av.radius}`} />
                          <span>{av.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Avatar Border Glow Toggle */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Avatar Halo & Border Ring
                    </label>
                    <button
                      type="button"
                      onClick={() => handleThemeChange('avatarBorder', !theme.avatarBorder)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition mt-2.5 ${
                        theme.avatarBorder
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span>Show Glowing White Halo Ring</span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          theme.avatarBorder ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Bio / Description */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Bio Description
                    </label>
                    <textarea
                      rows={3}
                      value={bioText}
                      onChange={(e) => {
                        setBioText(e.target.value);
                        setHasUnsavedChanges(true);
                      }}
                      placeholder="Helping businesses grow online 🚀\nExplore, connect & let's build something amazing!"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 outline-none leading-relaxed"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Supports emojis, new lines, and handles. Changes preview instantly on the right.
                    </p>
                  </div>
                </div>
              </div>

              {/* Header Badge Control */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 block">
                      Official Links Header Badge
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Show the top "Official Links" sparkle badge in the profile header.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSection('showOfficialLinksBadge', !theme.showOfficialLinksBadge)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                    theme.showOfficialLinksBadge ? 'bg-purple-600' : 'bg-slate-300'
                  }`}
                  title={theme.showOfficialLinksBadge ? 'Official links badge enabled' : 'Official links badge disabled'}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform shadow-xs ${
                      theme.showOfficialLinksBadge ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Quick Social Media Bar Manager (All 10 Brands) */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-slate-900 text-base">Quick Social Media Bar</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Show colorful circle brand icons directly below your bio for fast 1-tap connection.
                    </p>
                  </div>
                  <button
                    onClick={() => handleThemeChange('showSocialIconsBar', !theme.showSocialIconsBar)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                      theme.showSocialIconsBar
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {theme.showSocialIconsBar ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {theme.showSocialIconsBar && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {/* WhatsApp */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="whatsapp" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="WhatsApp Number (e.g. 919876543210)"
                        value={theme.socials?.whatsapp || ''}
                        onChange={(e) => handleSocialChange('whatsapp', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* Instagram */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div
                        className="w-8 h-8 rounded-full text-white flex items-center justify-center flex-shrink-0 shadow-sm"
                        style={{
                          background:
                            'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
                        }}
                      >
                        <SocialBrandIcon type="instagram" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="Instagram Handle (e.g. @rahulverma)"
                        value={theme.socials?.instagram || ''}
                        onChange={(e) => handleSocialChange('instagram', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* YouTube */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#FF0000] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="youtube" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="YouTube Channel or @handle"
                        value={theme.socials?.youtube || ''}
                        onChange={(e) => handleSocialChange('youtube', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* Telegram */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#229ED9] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="telegram" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="Telegram username or link"
                        value={theme.socials?.telegram || ''}
                        onChange={(e) => handleSocialChange('telegram', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* LinkedIn */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#0A66C2] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="linkedin" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="LinkedIn profile URL or username"
                        value={theme.socials?.linkedin || ''}
                        onChange={(e) => handleSocialChange('linkedin', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* Twitter / X */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="twitter" size={15} />
                      </div>
                      <input
                        type="text"
                        placeholder="X / Twitter handle"
                        value={theme.socials?.twitter || ''}
                        onChange={(e) => handleSocialChange('twitter', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* Facebook */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="facebook" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="Facebook Page or Profile link"
                        value={theme.socials?.facebook || ''}
                        onChange={(e) => handleSocialChange('facebook', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* Discord */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#5865F2] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="discord" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="Discord server invite link"
                        value={theme.socials?.discord || ''}
                        onChange={(e) => handleSocialChange('discord', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* Spotify */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#1DB954] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="spotify" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="Spotify Artist, Playlist, or Track URL"
                        value={theme.socials?.spotify || ''}
                        onChange={(e) => handleSocialChange('spotify', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>

                    {/* GitHub */}
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="w-8 h-8 rounded-full bg-[#24292F] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <SocialBrandIcon type="github" size={16} />
                      </div>
                      <input
                        type="text"
                        placeholder="GitHub profile (e.g. username)"
                        value={theme.socials?.github || ''}
                        onChange={(e) => handleSocialChange('github', e.target.value)}
                        className="bg-transparent text-xs font-medium w-full outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Card & Button Shape Options */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <h3 className="font-black text-slate-900 text-base">Card & Button Shape</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { id: 'rounded', label: 'Rounded (Modern)', desc: '16px smooth corners' },
                    { id: 'pill', label: 'Pill (Curved)', desc: 'Full capsule curve' },
                    { id: 'square', label: 'Flat (Classic)', desc: '8px sleek edge' },
                    { id: 'glass', label: 'Glassmorphism', desc: 'Frosted blur effect' },
                    { id: 'brutalist', label: 'Neo-Brutalist', desc: 'Bold outline & shadow' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleThemeChange('buttonStyle', s.id)}
                      className={`p-3 border text-left font-bold text-xs transition-all ${
                        theme.buttonStyle === s.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20 shadow-sm'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      } rounded-2xl`}
                    >
                      <div className="text-xs font-bold">{s.label}</div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">{s.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Hover Animation & Typography */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Button Hover Animation */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                  <h3 className="font-black text-slate-900 text-base">Hover & Tap Animation</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'lift', label: 'Smooth Lift' },
                      { id: 'scale', label: 'Subtle Zoom' },
                      { id: 'glow', label: 'Ambient Glow' },
                    ].map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => handleThemeChange('buttonHoverEffect', h.id)}
                        className={`p-2.5 border text-center text-xs font-bold rounded-xl transition ${
                          theme.buttonHoverEffect === h.id
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Typography Font Family */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-3">
                  <h3 className="font-black text-slate-900 text-base">Typography Font Family</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'modern', label: 'Modern Sans', preview: 'Inter / System' },
                      { id: 'serif', label: 'Editorial Serif', preview: 'Georgia / Playfair' },
                      { id: 'mono', label: 'Tech Mono', preview: 'Monospace' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleThemeChange('fontFamily', f.id)}
                        className={`p-2.5 border text-center text-xs font-bold rounded-xl transition ${
                          theme.fontFamily === f.id
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>{f.label}</div>
                        <div className="text-[10px] text-slate-400 font-normal mt-0.5">{f.preview}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detailed Color Palette Controls */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-slate-900 text-base">Custom Color Palette</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pick any exact hex color for your page canvas, cards, text, and borders.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Page Background */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Page Background Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={theme.backgroundColor || '#064E3B'}
                        onChange={(e) => handleThemeChange('backgroundColor', e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 shadow-sm"
                      />
                      <input
                        type="text"
                        value={theme.backgroundColor || '#064E3B'}
                        onChange={(e) => handleThemeChange('backgroundColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Button Card Background */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Button Card Background
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={theme.buttonColor || '#047857'}
                        onChange={(e) => handleThemeChange('buttonColor', e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 shadow-sm"
                      />
                      <input
                        type="text"
                        value={theme.buttonColor || '#047857'}
                        onChange={(e) => handleThemeChange('buttonColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Page Heading Text Color */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Page Heading Text Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={theme.textColor || '#FFFFFF'}
                        onChange={(e) => handleThemeChange('textColor', e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 shadow-sm"
                      />
                      <input
                        type="text"
                        value={theme.textColor || '#FFFFFF'}
                        onChange={(e) => handleThemeChange('textColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Button Title Text Color */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Button Title Text Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={theme.buttonTextColor || '#FFFFFF'}
                        onChange={(e) => handleThemeChange('buttonTextColor', e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 shadow-sm"
                      />
                      <input
                        type="text"
                        value={theme.buttonTextColor || '#FFFFFF'}
                        onChange={(e) => handleThemeChange('buttonTextColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Button Subtitle Text Color */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Button Subtitle Text Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={theme.buttonSubtitleColor || '#A7F3D0'}
                        onChange={(e) => handleThemeChange('buttonSubtitleColor', e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 shadow-sm"
                      />
                      <input
                        type="text"
                        value={theme.buttonSubtitleColor || '#A7F3D0'}
                        onChange={(e) => handleThemeChange('buttonSubtitleColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Button Border Color */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Button Border Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={theme.buttonBorderColor || '#10B981'}
                        onChange={(e) => handleThemeChange('buttonBorderColor', e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 shadow-sm"
                      />
                      <input
                        type="text"
                        value={theme.buttonBorderColor || '#10B981'}
                        onChange={(e) => handleThemeChange('buttonBorderColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Sticky Floating Save Bar */}
              <div className="sticky bottom-6 z-20 bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl text-white shadow-xl border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${hasUnsavedChanges ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
                  <span className="text-xs font-bold">
                    {hasUnsavedChanges
                      ? 'You have unsaved changes in appearance'
                      : 'All customizations saved and synced'}
                  </span>
                </div>
                <button
                  onClick={handleSaveAppearance}
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-black text-xs rounded-xl shadow-lg transition flex items-center gap-2"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : saveStatus === 'saved' ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>
                    {saveStatus === 'saved'
                      ? 'Saved Live!'
                      : isSaving
                      ? 'Saving...'
                      : 'Save Appearance'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: REAL TIME CLICK ANALYTICS */}
          {activeTab === 'analytics' && (() => {
            const series = analytics.dailySeries?.length
              ? analytics.dailySeries
              : computeBioLinkAnalytics([]).dailySeries;
            const maxVal = Math.max(
              1,
              ...series.map((d) => Math.max(d.views, d.clicks))
            );
            const width = 500;
            const height = 110;
            const stepX = series.length > 1 ? width / (series.length - 1) : width;

            const clickPoints = series.map((d, i) => ({
              x: Math.round(i * stepX * 10) / 10,
              y: Math.round((height - (d.clicks / maxVal) * (height - 18) - 8) * 10) / 10,
              d,
            }));
            const viewPoints = series.map((d, i) => ({
              x: Math.round(i * stepX * 10) / 10,
              y: Math.round((height - (d.views / maxVal) * (height - 18) - 8) * 10) / 10,
              d,
            }));

            const buildPath = (pts: Array<{ x: number; y: number }>) =>
              pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
            const clickLinePath = buildPath(clickPoints);
            const clickAreaPath = `${clickLinePath} L ${width} ${height} L 0 ${height} Z`;
            const viewLinePath = buildPath(viewPoints);

            const clicksMap: Record<string, number> = analytics.clicksPerLink || {};
            const totalLinkClicks: number = Object.values(clicksMap).reduce<number>(
              (acc, n) => acc + Number(n || 0),
              0
            );
            const sortedActiveLinks = [...links]
              .filter((l) => l.enabled)
              .sort(
                (a, b) =>
                  Number(clicksMap[b.id] || 0) -
                  Number(clicksMap[a.id] || 0)
              );
            const socialMap: Record<string, number> = analytics.socialClicks || {};
            const socialEntries = Object.entries(socialMap).sort(
              (a, b) => Number(b[1] || 0) - Number(a[1] || 0)
            );
            const firstLabel = series[0]?.label || '';
            const midLabel = series[Math.floor(series.length / 2)]?.label || '';
            const lastLabel = series[series.length - 1]?.label || 'Today';

            return (
              <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-black text-slate-900 text-lg flex items-center gap-2">
                      <BarChart2 className="w-5 h-5 text-emerald-600" />
                      <span>Real Time Click Analytics</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live Firestore telemetry tracking profile impressions, link taps, social bar clicks & CTR.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black ${
                        analytics.growthPct !== null && analytics.growthPct < 0
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>
                        {analytics.growthPct !== null
                          ? `${analytics.growthPct >= 0 ? '+' : ''}${analytics.growthPct}% vs prev 7d`
                          : analytics.views + analytics.clicks > 0
                          ? 'Active Last 7 Days'
                          : 'Ready to Track'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshAnalytics}
                      disabled={isRefreshingAnalytics}
                      title="Refresh analytics"
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-emerald-700 transition"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${isRefreshingAnalytics ? 'animate-spin text-emerald-600' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/40 border border-emerald-100">
                    <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2">
                      <MousePointerClick className="w-4 h-4 text-emerald-600" />
                      <span>Total Clicks</span>
                    </div>
                    <div className="text-3xl font-black text-slate-900">
                      {analytics.clicks.toLocaleString()}
                    </div>
                    <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                      Direct outbound link & social taps
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50/40 border border-blue-100">
                    <div className="flex items-center gap-2 text-blue-800 text-xs font-bold uppercase tracking-wider mb-2">
                      <Eye className="w-4 h-4 text-blue-600" />
                      <span>Total Views</span>
                    </div>
                    <div className="text-3xl font-black text-slate-900">
                      {analytics.views.toLocaleString()}
                    </div>
                    <p className="text-[11px] text-blue-700 font-semibold mt-1">
                      Bio page visits recorded live
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50/40 border border-purple-100">
                    <div className="flex items-center gap-2 text-purple-800 text-xs font-bold uppercase tracking-wider mb-2">
                      <Zap className="w-4 h-4 text-purple-600" />
                      <span>Click-Through Rate (CTR)</span>
                    </div>
                    <div className="text-3xl font-black text-slate-900">
                      {analytics.views > 0
                        ? `${Math.min(100, Math.round((analytics.clicks / analytics.views) * 100))}%`
                        : '0%'}
                    </div>
                    <p className="text-[11px] text-purple-700 font-semibold mt-1">
                      Share of visitors clicking a link
                    </p>
                  </div>
                </div>

                {/* Real 14-Day Activity Chart */}
                <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
                    <span>Views & Clicks (Last 14 Days)</span>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        Clicks
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-blue-700">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                        Views
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-36 relative">
                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                      <defs>
                        <linearGradient id="clickGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="22" x2={width} y2="22" stroke="#E2E8F0" strokeDasharray="4 4" />
                      <line x1="0" y1="62" x2={width} y2="62" stroke="#E2E8F0" strokeDasharray="4 4" />
                      <line x1="0" y1="102" x2={width} y2="102" stroke="#CBD5E1" />

                      {/* Views dashed line */}
                      <path
                        d={viewLinePath}
                        fill="none"
                        stroke="#3B82F6"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        strokeLinecap="round"
                      />

                      {/* Clicks area & line */}
                      <path d={clickAreaPath} fill="url(#clickGrad)" />
                      <path
                        d={clickLinePath}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {clickPoints.map((pt, idx) => (
                        <circle
                          key={idx}
                          cx={pt.x}
                          cy={pt.y}
                          r={pt.d.clicks > 0 ? 4 : 2.5}
                          fill={pt.d.clicks > 0 ? '#065F46' : '#94A3B8'}
                          stroke="#FFF"
                          strokeWidth="1.5"
                        >
                          <title>{`${pt.d.label}: ${pt.d.views} views, ${pt.d.clicks} clicks`}</title>
                        </circle>
                      ))}
                    </svg>
                  </div>

                  <div className="flex justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider pt-1">
                    <span>{firstLabel}</span>
                    <span>{midLabel}</span>
                    <span>{lastLabel}</span>
                  </div>
                </div>

                {/* Top Links Breakdown */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900">Top Performing Links</h4>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {sortedActiveLinks.length} active
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {sortedActiveLinks.length === 0 ? (
                      <div className="text-xs text-slate-400 py-4 text-center">
                        No active links to track yet.
                      </div>
                    ) : (
                      sortedActiveLinks.map((link) => {
                        const brand = getBrandConfig(link.type);
                        const count = analytics.clicksPerLink?.[link.id] || 0;
                        const sharePct =
                          totalLinkClicks > 0 ? Math.round((count / totalLinkClicks) * 100) : 0;
                        return (
                          <div
                            key={link.id}
                            className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0 pr-2">
                                <div
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                                  style={{ backgroundColor: brand.color }}
                                >
                                  <SocialBrandIcon type={link.type} size={16} />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                                    <span className="truncate">{link.title}</span>
                                    {link.reelCode && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[9px] font-mono">
                                        #{link.reelCode}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {link.subtitle || brand.defaultSubtitle}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {totalLinkClicks > 0 && (
                                  <span className="text-[10px] font-bold text-slate-500">
                                    {sharePct}%
                                  </span>
                                )}
                                <span className="font-black text-xs text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                                  {count.toLocaleString()} clicks
                                </span>
                              </div>
                            </div>
                            {count > 0 && (
                              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.max(4, sharePct)}%` }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Quick Social Bar Clicks & Recent Activity */}
                {(socialEntries.length > 0 || analytics.recentClicks?.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    {socialEntries.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                          Quick Social Bar Taps
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {socialEntries.map(([platform, count]) => (
                            <span
                              key={platform}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
                            >
                              <SocialBrandIcon type={platform} size={13} />
                              <span className="capitalize">{platform}</span>
                              <span className="text-emerald-700 font-black">{count}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {analytics.recentClicks?.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                          Recent Click Stream
                        </h4>
                        <div className="space-y-1.5">
                          {analytics.recentClicks.slice(0, 4).map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between text-[11px] bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100"
                            >
                              <span className="font-semibold text-slate-700 truncate pr-2">
                                {item.title}
                              </span>
                              <span className="text-slate-400 shrink-0 font-mono text-[10px]">
                                {item.timestamp
                                  ? new Date(item.timestamp).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : 'Just now'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Right 5 Columns: Live Interactive Preview (Mobile / Desktop Toggle) */}
        <div className="lg:col-span-5 flex flex-col items-center w-full min-w-0">
          {(() => {
            const previewBgLayers = getBioBackgroundLayersStyles(
              theme.backgroundConfig,
              {
                backgroundColor: theme.backgroundColor,
                backgroundGradient: theme.backgroundGradient,
              },
              { previewMode: true }
            );
            const isDesktopPreview = previewViewport === 'desktop';

            return (
              <div
                className={`static lg:sticky lg:top-20 w-full space-y-4 px-1 sm:px-0 transition-all duration-200 ${
                  isDesktopPreview ? 'max-w-lg' : 'max-w-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                    {isDesktopPreview ? (
                      <Monitor className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                    )}
                    <span>Live Preview</span>
                  </div>

                  {/* Mobile / Desktop Switcher */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('mobile')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                        !isDesktopPreview
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('desktop')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                        isDesktopPreview
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop</span>
                    </button>
                  </div>
                </div>

                {/* Device Outer Casing (Mobile Phone or Desktop Browser Window) */}
                <div
                  className={
                    isDesktopPreview
                      ? 'w-full max-w-full border-2 border-slate-800 rounded-2xl overflow-hidden bg-slate-900 shadow-2xl relative h-[600px] sm:h-[640px] flex flex-col'
                      : 'w-full max-w-full border-[6px] sm:border-[10px] border-slate-900 rounded-[2.5rem] sm:rounded-[3rem] overflow-hidden bg-slate-900 shadow-2xl relative h-[620px] sm:h-[680px] ring-4 ring-slate-900/10 flex flex-col'
                  }
                >
                  {isDesktopPreview ? (
                    /* Browser Chrome Header */
                    <div className="h-9 bg-slate-900 text-slate-300 flex items-center gap-2 px-3.5 text-[10px] font-mono border-b border-slate-800 flex-shrink-0 relative z-40">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                      </div>
                      <div className="flex-1 bg-slate-800/80 rounded-md px-2.5 py-1 text-center truncate text-slate-400">
                        pagebee.in/{business.slug}
                      </div>
                    </div>
                  ) : (
                    /* Phone Status Bar */
                    <div className="h-10 bg-slate-950/40 text-white flex items-center justify-between px-6 text-[11px] font-bold flex-shrink-0 relative z-40">
                      <span>9:41</span>
                      <div className="w-24 h-4 bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-2 shadow-inner" />
                      <div className="flex items-center gap-1.5 text-xs opacity-90">
                        <span className="text-[10px]">5G</span>
                        <div className="w-5 h-2.5 border border-white rounded-sm p-0.5 flex items-center">
                          <div className="w-full h-full bg-white rounded-xs" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Screen Inner Canvas with Isolated Background & Overlay Layers */}
                  <div
                    className={`w-full flex-1 relative overflow-hidden ${getFontFamilyClass()}`}
                    style={{
                      backgroundColor: theme.backgroundColor,
                      color: theme.textColor,
                    }}
                  >
                    {/* Base Background Layer (Theme / Image / URL with blur & brightness) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 z-0 pointer-events-none transition-all duration-200"
                      style={previewBgLayers.baseLayerStyle}
                    />
                    {/* Overlay Scrim Layer */}
                    {previewBgLayers.overlayLayerStyle && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 z-[1] pointer-events-none transition-all duration-200"
                        style={previewBgLayers.overlayLayerStyle}
                      />
                    )}

                    {/* Foreground Scrollable Bio Preview Content */}
                    <div className="relative z-10 w-full h-full overflow-y-auto hide-scrollbar flex flex-col items-center text-center">
                      {/* Live Cover Banner Preview */}
                      {(bannerImage || business.banner || business.coverImage) && (
                        <div className="w-full h-24 shrink-0 relative overflow-hidden">
                          <img
                            src={bannerImage || business.banner || business.coverImage}
                            alt="Cover banner"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-black/15 to-black/35" />
                        </div>
                      )}

                      <div
                        className={`w-full flex-1 flex flex-col items-center text-center ${
                          isDesktopPreview ? 'max-w-sm mx-auto p-6' : 'p-5'
                        }`}
                      >
                  {/* Profile Avatar + Verified Checkmark Badge */}
                  <div
                    className={`relative mb-3 group ${
                      bannerImage || business.banner || business.coverImage ? '-mt-12 z-10' : 'mt-2'
                    }`}
                  >
                    <div
                      className={`w-20 h-20 p-1 bg-white/20 backdrop-blur-md shadow-lg transition-all ${getAvatarShapeClass()} ${
                        theme.avatarBorder ? 'ring-4 ring-white/30 shadow-xl' : ''
                      }`}
                    >
                      {(logoImage || getBusinessLogo(business)) ? (
                        <img
                          src={logoImage || getBusinessLogo(business)!}
                          alt={business.name}
                          className={`w-full h-full object-cover bg-slate-900 ${getAvatarShapeClass()}`}
                        />
                      ) : (
                        <div
                          className={`w-full h-full flex items-center justify-center text-2xl font-black ${getAvatarShapeClass()}`}
                          style={{
                            backgroundColor: theme.buttonColor,
                            color: theme.buttonTextColor,
                          }}
                        >
                          {business.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    {/* Green Verified Badge */}
                    {theme.showVerifiedBadge && (
                      <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border-2 border-white">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    )}
                  </div>

                {/* Name */}
                <h2 className="font-black text-lg leading-tight" style={{ color: theme.textColor }}>
                  {business.name}
                </h2>

                {/* Subtitle / Profession */}
                {theme.profession && (
                  <p
                    className="text-[11px] font-semibold tracking-wide uppercase mt-0.5 opacity-90"
                    style={{ color: theme.subtitleColor || theme.textColor }}
                  >
                    {theme.profession}
                  </p>
                )}

                {/* Bio (Updates live as typed) */}
                {(bioText || business.bio || business.description || business.tagline) && (
                  <p
                    className="mt-2 text-[11px] leading-relaxed max-w-xs whitespace-pre-wrap opacity-90 px-2 font-medium"
                    style={{ color: theme.textColor }}
                  >
                    {bioText || business.bio || business.description || business.tagline}
                  </p>
                )}

                {/* Quick Social Badges Row */}
                {theme.showSocialIconsBar && (
                  <div className="mt-4 flex items-center justify-center flex-wrap gap-2">
                    {/* Render active socials or defaults */}
                    {[
                      { key: 'whatsapp', bg: '#25D366', icon: 'whatsapp' },
                      {
                        key: 'instagram',
                        bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
                        icon: 'instagram',
                      },
                      { key: 'youtube', bg: '#FF0000', icon: 'youtube' },
                      { key: 'telegram', bg: '#229ED9', icon: 'telegram' },
                      { key: 'linkedin', bg: '#0A66C2', icon: 'linkedin' },
                      { key: 'twitter', bg: '#000000', icon: 'twitter' },
                      { key: 'facebook', bg: '#1877F2', icon: 'facebook' },
                      { key: 'discord', bg: '#5865F2', icon: 'discord' },
                      { key: 'spotify', bg: '#1DB954', icon: 'spotify' },
                      { key: 'github', bg: '#24292F', icon: 'github' },
                    ]
                      .filter((s) => {
                        // If user entered any custom social, only show those entered.
                        const hasCustom = Object.values(theme.socials || {}).some((v) => !!v);
                        if (hasCustom) {
                          return !!theme.socials?.[s.key];
                        }
                        // Default preview icons
                        return ['whatsapp', 'instagram', 'youtube', 'telegram', 'linkedin', 'twitter'].includes(s.key);
                      })
                      .map((s) => (
                        <div
                          key={s.key}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm transition hover:scale-110"
                          style={{
                            backgroundColor: s.bg.startsWith('#') ? s.bg : undefined,
                            backgroundImage: !s.bg.startsWith('#') ? s.bg : undefined,
                          }}
                        >
                          <SocialBrandIcon type={s.icon} size={15} />
                        </div>
                      ))}
                  </div>
                )}

                {/* Strict Public Page Mode & Selected Bio Modules Preview */}
                {(() => {
                  const previewCfg = resolvePublicPageConfig(business);
                  const previewCards: Array<{
                    id: string;
                    title: string;
                    subtitle: string;
                    badgeBg: string;
                    badgeText: string;
                    icon: React.ReactNode;
                  }> = [];

                  if (isModuleVisibleOnBio(business, 'portfolio')) {
                    previewCards.push({
                      id: 'portfolio',
                      title: 'Curated Portfolio',
                      subtitle: 'Selected works & case studies',
                      badgeBg: 'bg-indigo-500/30 border-indigo-400/40',
                      badgeText: 'text-indigo-300',
                      icon: <Briefcase className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'storefront')) {
                    previewCards.push({
                      id: 'storefront',
                      title: 'Product Store & Collections',
                      subtitle: 'Live catalog & product preview',
                      badgeBg: 'bg-emerald-500/30 border-emerald-400/40',
                      badgeText: 'text-emerald-300',
                      icon: <ShoppingBag className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'digital_products')) {
                    previewCards.push({
                      id: 'digital_products',
                      title: 'Digital PDFs & Downloads',
                      subtitle: 'Guides, eBooks & files',
                      badgeBg: 'bg-sky-500/30 border-sky-400/40',
                      badgeText: 'text-sky-300',
                      icon: <FileText className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'rate_card')) {
                    previewCards.push({
                      id: 'rate_card',
                      title: 'Rate Card & Menu',
                      subtitle: 'Services & price list',
                      badgeBg: 'bg-amber-500/30 border-amber-400/40',
                      badgeText: 'text-amber-300',
                      icon: <Tag className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'bookings')) {
                    previewCards.push({
                      id: 'bookings',
                      title: '1:1 Booking Slot',
                      subtitle: 'Reserve an appointment time',
                      badgeBg: 'bg-emerald-500/30 border-emerald-400/40',
                      badgeText: 'text-emerald-300',
                      icon: <Sparkles className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'offers')) {
                    previewCards.push({
                      id: 'offers',
                      title: 'Active Offers & Deals',
                      subtitle: 'Claim coupons & discount codes',
                      badgeBg: 'bg-amber-500/30 border-amber-400/40',
                      badgeText: 'text-amber-300',
                      icon: <Tag className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'membership_passes')) {
                    previewCards.push({
                      id: 'membership_passes',
                      title: 'Membership Passes',
                      subtitle: 'Prepaid packs & visit passes',
                      badgeBg: 'bg-teal-500/30 border-teal-400/40',
                      badgeText: 'text-teal-300',
                      icon: <Star className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'reel_finder')) {
                    previewCards.push({
                      id: 'reel_finder',
                      title: '#Reel Code Search',
                      subtitle: 'Instant reel code lookup bar',
                      badgeBg: 'bg-purple-500/30 border-purple-400/40',
                      badgeText: 'text-purple-300',
                      icon: <Zap className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'affiliate')) {
                    previewCards.push({
                      id: 'affiliate',
                      title: 'Recommended Products',
                      subtitle: 'Curated affiliate gear picks',
                      badgeBg: 'bg-indigo-500/30 border-indigo-400/40',
                      badgeText: 'text-indigo-300',
                      icon: <ShoppingBag className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'vip_club')) {
                    previewCards.push({
                      id: 'vip_club',
                      title: 'VIP WhatsApp Club',
                      subtitle: 'Exclusive deals & early drops',
                      badgeBg: 'bg-amber-500/30 border-amber-400/40',
                      badgeText: 'text-amber-300',
                      icon: <Star className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'stamp_card')) {
                    previewCards.push({
                      id: 'stamp_card',
                      title: 'Loyalty Stamp Card',
                      subtitle: 'Collect stamps & rewards',
                      badgeBg: 'bg-emerald-500/30 border-emerald-400/40',
                      badgeText: 'text-emerald-300',
                      icon: <Star className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'counter_hub')) {
                    previewCards.push({
                      id: 'counter_hub',
                      title: 'Smart Counter Hub',
                      subtitle: 'WiFi, reviews & quick actions',
                      badgeBg: 'bg-indigo-500/30 border-indigo-400/40',
                      badgeText: 'text-indigo-300',
                      icon: <QrCode className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'events')) {
                    previewCards.push({
                      id: 'events',
                      title: 'Events & Tickets',
                      subtitle: 'Upcoming shows & bookings',
                      badgeBg: 'bg-pink-500/30 border-pink-400/40',
                      badgeText: 'text-pink-300',
                      icon: <Sparkles className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'quotes')) {
                    previewCards.push({
                      id: 'quotes',
                      title: 'Custom Quote Request',
                      subtitle: 'Get project estimates fast',
                      badgeBg: 'bg-rose-500/30 border-rose-400/40',
                      badgeText: 'text-rose-300',
                      icon: <FileText className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'reviews')) {
                    previewCards.push({
                      id: 'reviews',
                      title: 'Customer Reviews',
                      subtitle: 'Verified ratings & feedback',
                      badgeBg: 'bg-amber-500/30 border-amber-400/40',
                      badgeText: 'text-amber-300',
                      icon: <Star className="w-3.5 h-3.5" />,
                    });
                  }
                  if (isModuleVisibleOnBio(business, 'forms')) {
                    previewCards.push({
                      id: 'forms',
                      title: 'Enquiry Form',
                      subtitle: 'Direct message & lead capture',
                      badgeBg: 'bg-sky-500/30 border-sky-400/40',
                      badgeText: 'text-sky-300',
                      icon: <FileText className="w-3.5 h-3.5" />,
                    });
                  }

                  return (
                    <>
                      {previewCfg.mode === 'single_module' && (
                        <div className="w-full mt-3 px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/15 text-[10px] font-bold text-emerald-200 text-center">
                          {previewCfg.selectedSingleModule === 'bio'
                            ? `Public URL shows Bio Links only (other modules hidden)`
                            : `Public URL currently shows "${previewCfg.selectedSingleModule}" standalone`}
                        </div>
                      )}
                      {previewCards.length > 0 && (
                        <div className="w-full mt-3 space-y-2 text-left">
                          {previewCards.map((card) => (
                            <div
                              key={card.id}
                              className="p-2.5 rounded-xl border border-white/20 bg-white/10 backdrop-blur-xs flex items-center justify-between text-left"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div
                                  className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${card.badgeBg} ${card.badgeText}`}
                                >
                                  {card.icon}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold truncate">{card.title}</div>
                                  <div className="text-[9px] opacity-70 truncate">{card.subtitle}</div>
                                </div>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Link Cards Preview */}
                <div
                  className={`w-full mt-4 pb-6 ${
                    isDesktopPreview && theme.linksLayout === 'grid'
                      ? 'grid grid-cols-2 gap-2'
                      : 'space-y-2.5'
                  }`}
                >
                  {sortBioLinks(links).filter((l) => l.enabled).length === 0 ? (
                    /* Smart starter preview cards if none added yet */
                    <div className="space-y-2.5 col-span-full">
                      {[
                        { title: 'Chat on WhatsApp', sub: 'Instant inquiry & order updates', type: 'whatsapp' },
                        { title: 'Visit Online Store', sub: 'Browse digital catalog & shop', type: 'digital_store' },
                        { title: 'Follow on Instagram', sub: 'Watch reels & daily stories', type: 'instagram' },
                        { title: 'Book a 1:1 Consultation', sub: 'Schedule quick strategy call', type: 'consultation' },
                      ].map((item, idx) => (
                        <div
                          key={idx}
                          className={`w-full text-left flex items-center p-2.5 border transition shadow-sm ${getRadiusClass()}`}
                          style={{
                            backgroundColor: theme.buttonColor,
                            color: theme.buttonTextColor,
                            borderColor: theme.buttonBorderColor || 'transparent',
                          }}
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white flex-shrink-0 mr-2.5 shadow-sm bg-black/20">
                            <SocialBrandIcon type={item.type} size={18} />
                          </div>
                          <div className="flex-1 min-w-0 pr-1">
                            <div className="font-bold text-xs leading-snug truncate">{item.title}</div>
                            <div
                              className="text-[10px] leading-tight truncate mt-0.5"
                              style={{ color: theme.buttonSubtitleColor || '#A7F3D0' }}
                            >
                              {item.sub}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-40 flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    sortBioLinks(links)
                      .filter((l) => l.enabled)
                      .map((link) => {
                        const brand = getBrandConfig(link.type);
                        const displaySubtitle = link.subtitle || brand.defaultSubtitle;

                        return (
                          <div
                            key={link.id}
                            className={`w-full text-left flex items-center p-2.5 border transition shadow-sm relative overflow-hidden ${getRadiusClass()} ${
                              isDesktopPreview && theme.linksLayout === 'grid' && link.highlight
                                ? 'col-span-full'
                                : ''
                            }`}
                            style={{
                              backgroundColor: theme.buttonColor,
                              color: theme.buttonTextColor,
                              borderColor: theme.buttonBorderColor || 'transparent',
                            }}
                          >
                            {/* Featured Highlight Ribbon */}
                            {link.highlight && (
                              <div className="absolute top-0 right-0 bg-amber-400 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-bl-lg shadow-sm">
                                FEATURED
                              </div>
                            )}

                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-white flex-shrink-0 mr-2.5 shadow-sm"
                              style={{
                                background:
                                  link.type === 'instagram'
                                    ? 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)'
                                    : brand.color,
                              }}
                            >
                              <SocialBrandIcon
                                type={link.type}
                                size={18}
                                className="w-4.5 h-4.5 text-white"
                              />
                            </div>

                            <div className="flex-1 min-w-0 pr-1">
                              <div className="font-bold text-xs leading-snug truncate">
                                {link.title}
                              </div>
                              {displaySubtitle && (
                                <div
                                  className="text-[10px] leading-tight truncate mt-0.5"
                                  style={{ color: theme.buttonSubtitleColor }}
                                >
                                  {displaySubtitle}
                                </div>
                              )}
                            </div>

                            <ChevronRight className="w-4 h-4 opacity-40 flex-shrink-0" />
                          </div>
                        );
                      })
                  )}
                </div>

                      {/* Phone Mockup Footer */}
                      <div className="mt-auto pt-4 pb-2 text-[10px] opacity-60 flex items-center gap-1 font-semibold">
                        <Store className="w-3 h-3 text-emerald-400" />
                        <span>Made with ❤️ by PageBee.in</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* SECTION 4: "Beautiful Themes for Every Style" */}
      {(() => {
        const allPresets = Object.values(BIO_THEME_PRESETS);
        const categories = ['All', ...Array.from(new Set(allPresets.map((p) => p.category)))];
        const visiblePresets =
          themeCategoryFilter === 'All'
            ? allPresets
            : allPresets.filter((p) => p.category === themeCategoryFilter);

        return (
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-slate-900 text-lg sm:text-xl">
                  Beautiful Themes for Every Style
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Choose from {allPresets.length} designer themes crafted for creators, professionals, and brands.
                  1-click to apply instantly.
                </p>
              </div>
              <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 self-start">
                Current: {BIO_THEME_PRESETS[theme.themePreset]?.name || 'Classic Green'}
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setThemeCategoryFilter(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    themeCategoryFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Balanced Responsive Theme Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
              {visiblePresets.map((p) => {
                const isSelected = theme.themePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleApplyPreset(p.id)}
                    className={`group text-left cursor-pointer rounded-2xl border-2 p-3.5 transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/40 ring-4 ring-emerald-500/10 shadow-md'
                        : 'border-slate-200 hover:border-slate-400 bg-white hover:shadow-sm'
                    }`}
                  >
                    {/* Visual Palette Preview */}
                    <div
                      className={`h-24 w-full rounded-xl shadow-inner mb-3 p-2.5 flex flex-col justify-between relative overflow-hidden bg-gradient-to-b ${p.previewClass}`}
                    >
                      <div className="flex items-center gap-1">
                        <div className="w-4 h-4 rounded-full bg-white/30" />
                        <div className="w-10 h-1.5 bg-white/40 rounded-full" />
                      </div>

                      <div
                        className="w-full py-1 px-2 rounded-lg text-[9px] font-bold text-center shadow-xs truncate"
                        style={{ backgroundColor: p.buttonColor, color: p.buttonTextColor }}
                      >
                        Button Preview
                      </div>
                    </div>

                    <div className="w-full">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-slate-900 truncate">{p.name}</span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 font-medium block mt-0.5 leading-tight truncate">
                        {p.category}
                      </span>
                    </div>

                    <span
                      className={`w-full mt-3 py-2 rounded-lg text-[11px] font-bold text-center transition block ${
                        isSelected
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 group-hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isSelected ? 'Active Theme' : 'Apply Theme'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* SECTION 5: "Why Use PageBee.in Bio Link?" */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 space-y-8 relative overflow-hidden">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h3 className="text-xl sm:text-2xl font-black font-heading">
            Why Use PageBee.in Bio Link?
          </h3>
          <p className="text-slate-400 text-xs sm:text-sm">
            Everything you need to share, connect, convert, and monetize from one link.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              1
            </div>
            <h4 className="font-bold text-sm text-white">Share Anywhere</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Put your PageBee.in bio link in your Instagram bio, WhatsApp status, YouTube channel, and X bio.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
              2
            </div>
            <h4 className="font-bold text-sm text-white">Grow Your Audience</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Connect visitors to your Telegram channel, WhatsApp community, and social media handles.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
              3
            </div>
            <h4 className="font-bold text-sm text-white">Sell & Book Calls</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Directly link your Digital Products (eBooks, courses) and Calendly 1:1 consultations with 0% commission.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              4
            </div>
            <h4 className="font-bold text-sm text-white">Printable QR Code</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Download your custom QR code to print on visiting cards, banners, stands, and merchandise.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 text-center text-xs text-slate-400 flex flex-wrap items-center justify-center gap-4">
          <span>WhatsApp First</span>
          <span>•</span>
          <span>Secure Payments (UPI / Razorpay)</span>
          <span>•</span>
          <span>No Commission on Sales</span>
          <span>•</span>
          <span>Made for Creators in India</span>
        </div>
      </div>

      {/* QR Code Modal */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-slate-900 shadow-2xl relative space-y-5 animate-in zoom-in-95">
            <div className="text-center space-y-1">
              <h3 className="font-black text-xl text-slate-900">Your Bio QR Code</h3>
              <p className="text-xs text-slate-500">
                Anyone can scan this code with their phone camera to open your bio page.
              </p>
            </div>

            {qrCodeUrl && (
              <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center">
                <img
                  src={qrCodeUrl}
                  alt="QR Code"
                  className="w-48 h-48 rounded-xl shadow-sm bg-white p-2"
                />
                <div className="mt-3 font-mono text-[11px] text-slate-500 truncate max-w-[220px]">
                  {publicUrl}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy URL'}</span>
              </button>

              {qrCodeUrl && (
                <a
                  href={qrCodeUrl}
                  download={`${business.slug}-bio-qrcode.png`}
                  className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download QR</span>
                </a>
              )}
            </div>

            <button
              onClick={() => setQrModalOpen(false)}
              className="w-full py-2 text-slate-400 hover:text-slate-600 font-bold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Delete Bio Link Confirmation Modal */}
      <ConfirmActionModal
        isOpen={!!linkToDelete}
        title="Delete Bio Link?"
        message={`Are you sure you want to delete "${linkToDelete?.title}"? This link will immediately be removed from your public Bio Link page.`}
        confirmText="Delete Link"
        cancelText="Keep Link"
        isDestructive={true}
        isLoading={isDeletingLink}
        onConfirm={confirmDeleteLink}
        onCancel={() => setLinkToDelete(null)}
      />

      {/* Floating Auto-Saved Toast */}
      {showAutoSavedToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700/80 animate-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Saved</span>
        </div>
      )}
    </div>
  );
};
