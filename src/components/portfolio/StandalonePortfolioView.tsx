import React, { useState, useEffect } from 'react';
import { getBusinessLogo } from '../../utils/branding';
import {
  Briefcase,
  Star,
  MessageCircle,
  Sparkles,
  Award,
  Instagram,
  Youtube,
  Twitter,
  Linkedin,
  Github,
  Globe,
  Facebook,
  Share2,
  ExternalLink,
  MapPin,
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  ArrowRight,
  ArrowUpRight,
  Layers,
  Camera,
  PenTool,
  Code2,
  Feather,
  HeartHandshake,
  Brush,
  PartyPopper,
  Smile,
  Mail,
  ShieldCheck,
  CheckCircle,
  Send,
  Terminal,
  Eye,
  GraduationCap,
  Download,
  ChevronDown,
  Plus,
  Minus,
} from 'lucide-react';
import { BrandSocialIcon } from '../common/BrandSocialIcons';
import {
  BusinessProfile,
  PortfolioItem,
  Testimonial,
  PlatformStat,
  BrandCollab,
  CatalogItem,
  PortfolioThemeColor,
  PortfolioLayoutMode,
  PortfolioServicePackage,
  PortfolioBlock,
  PortfolioTemplateId,
  PortfolioPortraitStyle,
  PortfolioTimelineEntry,
  PortfolioToolItem,
} from '../../types';
import {
  getPortfolioItems,
  getTestimonials,
  recordAnalyticsEvent,
} from '../../services/firebaseService';
import { SafeImage } from '../common/SafeImage';
import { PortfolioProjectPageView } from './PortfolioProjectPageView';
import { PortfolioShareModal } from './PortfolioShareModal';
import { PORTFOLIO_PRESETS, PortfolioPreset } from '../../data/portfolioPresets';
import {
  getEffectivePortfolioTheme,
  getCardStyleClasses,
  getFontFamilyClass,
  getBorderRadiusClass,
  getDefaultPortfolioBlocks,
  getReadableAccentColor,
  getContrastInkColor,
  normalizePortfolioTemplateId,
} from '../../utils/portfolioTheme';
import { normalizeSocialLinksToObject } from '../../utils/profileHelper';

interface StandalonePortfolioViewProps {
  business: BusinessProfile;
  onBackToDashboard?: () => void;
  onBookConsultation?: (item?: CatalogItem) => void;
  isOwner?: boolean;
}

const PROFESSION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  photographer: Camera,
  designer: PenTool,
  developer: Code2,
  youtuber: Youtube,
  writer: Feather,
  coach: HeartHandshake,
  artist: Brush,
  event_planner: PartyPopper,
  beauty: Smile,
  custom: Sparkles,
};

function normalizeSocialHref(platform: string, raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const cleanHandle = trimmed.replace(/^@/, '');
  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'facebook':
      return trimmed.includes('facebook.com') ? `https://${trimmed}` : `https://facebook.com/${cleanHandle}`;
    case 'telegram':
      return trimmed.includes('t.me') ? `https://${trimmed}` : `https://t.me/${cleanHandle}`;
    case 'twitter':
      return `https://x.com/${cleanHandle}`;
    case 'github':
      return trimmed.includes('github.com') ? `https://${trimmed}` : `https://github.com/${cleanHandle}`;
    case 'linkedin':
      return trimmed.includes('linkedin.com') ? `https://${trimmed}` : `https://linkedin.com/in/${cleanHandle}`;
    case 'youtube':
      return trimmed.includes('youtube.com') || trimmed.includes('youtu.be')
        ? `https://${trimmed}`
        : `https://youtube.com/@${cleanHandle}`;
    default:
      return `https://${trimmed}`;
  }
}

const readPortfolioCache = (bizId: string): { items?: PortfolioItem[]; testimonials?: Testimonial[] } | null => {
  if (!bizId) return null;
  try {
    const raw = localStorage.getItem(`storelly_portfolio_cache_${bizId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const HeroPortraitFrame: React.FC<{
  avatarUrl?: string;
  businessName: string;
  accentColor: string;
  glowColor: string;
  portraitStyle: PortfolioPortraitStyle;
  sizeClass?: string;
  isAvailableBadge?: boolean;
}> = ({
  avatarUrl,
  businessName,
  accentColor,
  glowColor,
  portraitStyle,
  sizeClass = 'w-44 h-44 sm:w-56 sm:h-56',
  isAvailableBadge = false,
}) => {
  const accentInk = getContrastInkColor(accentColor);

  if (portraitStyle === 'editorial_arch') {
    return (
      <div className="relative inline-flex items-end justify-center shrink-0">
        <div
          className="absolute inset-x-3 bottom-0 top-5 rounded-t-full rounded-b-3xl opacity-90"
          style={{ backgroundColor: accentColor }}
        />
        <div className={`relative ${sizeClass} aspect-square rounded-t-full rounded-b-3xl overflow-hidden shadow-xl border-4 border-white/80`}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={businessName}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center font-black text-5xl font-heading"
              style={{ backgroundColor: accentColor, color: accentInk }}
            >
              {businessName.charAt(0)}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (portraitStyle === 'blob_cutout') {
    return (
      <div className="relative inline-flex items-center justify-center shrink-0 p-4">
        <div className="absolute inset-2 rounded-[44%_56%_65%_35%/48%_42%_58%_52%] bg-amber-300/85 rotate-6" />
        <div
          className="absolute inset-3 rounded-[58%_42%_38%_62%/50%_58%_42%_50%] opacity-85 -rotate-6"
          style={{ backgroundColor: accentColor }}
        />
        <div className={`relative ${sizeClass} aspect-square rounded-[42%_58%_60%_40%/48%_40%_60%_52%] overflow-hidden shadow-2xl border-4 border-white`}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={businessName}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center font-black text-5xl font-heading"
              style={{ backgroundColor: accentColor, color: accentInk }}
            >
              {businessName.charAt(0)}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (portraitStyle === 'circle_glow') {
    return (
      <div
        className="relative inline-flex items-center justify-center p-3 rounded-full shrink-0"
        style={{
          background: `radial-gradient(circle, ${glowColor}55 0%, transparent 72%)`,
        }}
      >
        <div
          className="absolute inset-4 rounded-full opacity-90"
          style={{ backgroundColor: accentColor }}
        />
        <div className={`relative ${sizeClass} aspect-square rounded-full overflow-hidden shadow-2xl ring-4 ring-white/20`}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={businessName}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center font-black text-5xl font-heading"
              style={{ backgroundColor: accentColor, color: accentInk }}
            >
              {businessName.charAt(0)}
            </div>
          )}
          {isAvailableBadge && (
            <div
              className="absolute bottom-3 right-3 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white"
              title="Available"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative p-3 rounded-3xl shrink-0"
      style={{
        background: `radial-gradient(circle, ${glowColor}32 0%, transparent 72%)`,
      }}
    >
      <div className={`relative ${sizeClass} aspect-square rounded-3xl overflow-hidden shadow-2xl`}>
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={businessName}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center font-black text-5xl font-heading"
            style={{ backgroundColor: accentColor, color: accentInk }}
          >
            {businessName.charAt(0)}
          </div>
        )}
        {isAvailableBadge && (
          <div
            className="absolute bottom-2.5 right-2.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white"
            title="Available"
          />
        )}
      </div>
    </div>
  );
};

export const StandalonePortfolioView: React.FC<StandalonePortfolioViewProps> = ({
  business,
  onBackToDashboard,
  onBookConsultation,
  isOwner,
}) => {
  const initialCache = readPortfolioCache(business.id);
  const [items, setItems] = useState<PortfolioItem[]>(() => initialCache?.items || []);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => initialCache?.testimonials || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCache);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTechFilter, setSelectedTechFilter] = useState<string>('all');
  const [reviewSlideIdx, setReviewSlideIdx] = useState<number>(0);
  const [expandedServiceIdx, setExpandedServiceIdx] = useState<number>(0);
  const [fullPageItem, setFullPageItem] = useState<PortfolioItem | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Active section for header indicator
  const [activeSection, setActiveSection] = useState<string>('projects');

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const settings = business.portfolioSettings || { ctaMode: 'whatsapp' };
  const professionKey = settings.profession || 'custom';
  const preset: PortfolioPreset = PORTFOLIO_PRESETS[professionKey] || PORTFOLIO_PRESETS.custom;

  const rawTemplateId: PortfolioTemplateId = settings.templateId || 'creator';
  const templateId = normalizePortfolioTemplateId(rawTemplateId);
  const themeConfig = getEffectivePortfolioTheme(business);
  const isDark =
    themeConfig.colorMode === 'dark' ||
    templateId === 'designer' ||
    templateId === 'noir_lime';
  const accentColor = getReadableAccentColor(themeConfig.primaryColor, isDark);
  const accentInk = getContrastInkColor(accentColor);
  const glowColor = themeConfig.primaryColor || '#14532D';

  const portraitStyle: PortfolioPortraitStyle =
    settings.portraitStyle ||
    (templateId === 'editorial_amber' || templateId === 'swiss_minimal'
      ? 'editorial_arch'
      : templateId === 'playful_studio'
      ? 'blob_cutout'
      : templateId === 'noir_lime' || templateId === 'creator' || templateId === 'coach_authority'
      ? 'circle_glow'
      : 'rounded_frame');

  const themeColor: PortfolioThemeColor =
    settings.themeColor || (isDark ? 'dark' : 'default');
  const layoutMode: PortfolioLayoutMode = settings.layoutMode || preset?.layoutMode || 'grid';

  // Load items and testimonials from Firebase with instant per-business cache
  useEffect(() => {
    const cached = readPortfolioCache(business.id);
    if (cached) {
      setItems(cached.items || []);
      setTestimonials(cached.testimonials || []);
      setIsLoading(false);
    }

    const loadData = async () => {
      if (!cached) {
        setIsLoading(true);
      }
      try {
        const [fetchedItems, fetchedTestimonials] = await Promise.all([
          getPortfolioItems(business.id),
          getTestimonials(business.id),
        ]);
        const activeItems = fetchedItems.filter((i) => i.isActive !== false);
        const activeTestimonials = fetchedTestimonials.filter((t) => t.isActive !== false);
        setItems(activeItems);
        setTestimonials(activeTestimonials);

        try {
          localStorage.setItem(
            `storelly_portfolio_cache_${business.id}`,
            JSON.stringify({
              items: activeItems,
              testimonials: activeTestimonials,
              timestamp: Date.now(),
            })
          );
        } catch {}

        recordAnalyticsEvent(business.id, 'portfolio_view', {
          slug: business.slug,
          timestamp: Date.now(),
        }).catch(() => {});
      } catch (err) {
        console.error('Error loading portfolio:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [business.id]);

  // Categories resolution (only from real items so visitors never see empty tabs)
  const categoriesFromItems: string[] = Array.from(
    new Set(
      items
        .map((i) => i.category)
        .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    )
  );
  const allAvailableCategories: string[] = categoriesFromItems.filter(
    (c) => c.toLowerCase() !== 'all'
  );

  const filteredItems = items.filter((item) => {
    const matchesCat =
      selectedCategory === 'all' ||
      item.category.toLowerCase() === selectedCategory.toLowerCase();

    if (!matchesCat) return false;
    if (selectedTechFilter === 'all') return true;

    const q = selectedTechFilter.toLowerCase();
    const matchTag = item.tags?.some((t) => t.toLowerCase().includes(q));
    const matchTitle = item.title.toLowerCase().includes(q);
    const matchDesc = (item.description || '').toLowerCase().includes(q);
    const matchCat = item.category.toLowerCase().includes(q);
    return Boolean(matchTag || matchTitle || matchDesc || matchCat);
  });

  // Deep-link initial item selection from URL (?item=id or /project/id)
  useEffect(() => {
    if (items.length === 0) return;
    const urlParams = new URLSearchParams(window.location.search);
    const itemParam = urlParams.get('item') || urlParams.get('project');
    const pathname = window.location.pathname;
    const projectMatch = pathname.match(/\/project\/([^/?#]+)/i);
    const targetId = itemParam || (projectMatch ? projectMatch[1] : null);

    if (targetId) {
      const found = items.find((i) => i.id === targetId);
      if (found) {
        setFullPageItem(found);
      }
    }
  }, [items]);

  const handleOpenItem = (item: PortfolioItem) => {
    setFullPageItem(item);
    recordAnalyticsEvent(business.id, 'project_view', {
      projectId: item.id,
      title: item.title,
      category: item.category,
    }).catch(() => {});
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('project', item.id);
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleOpenFullPageItem = (item: PortfolioItem) => {
    setFullPageItem(item);
    recordAnalyticsEvent(business.id, 'project_view', {
      projectId: item.id,
      title: item.title,
      category: item.category,
    }).catch(() => {});
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('project', item.id);
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleBackFromFullPage = () => {
    setFullPageItem(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('item');
      url.searchParams.delete('project');
      window.history.pushState({}, '', url.toString());
    }
  };

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const elem = document.getElementById(sectionId);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // WhatsApp and CTA Handlers
  const handlePrimaryCta = () => {
    if (settings.primaryCtaAction === 'booking' || settings.ctaMode === 'booking') {
      if (onBookConsultation) {
        onBookConsultation();
        return;
      }
      if (servicesList.length > 0) {
        scrollToSection('services');
      } else {
        scrollToSection('contact');
      }
      return;
    }
    if (settings.primaryCtaUrl) {
      const safeUrl = settings.primaryCtaUrl.trim();
      if (/^https?:\/\//i.test(safeUrl)) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    const phone = business.whatsapp || business.phone;
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    const defaultMsg =
      preset?.whatsappMessage ||
      `Hi ${business.name}, I checked your portfolio and would love to enquire about working together!`;
    const msg = settings.whatsappMessage || defaultMsg;
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSecondaryCta = () => {
    if (settings.secondaryCtaUrl) {
      const safeUrl = settings.secondaryCtaUrl.trim();
      if (/^https?:\/\//i.test(safeUrl)) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    scrollToSection('contact');
  };

  const handleTertiaryCta = () => {
    if (settings.tertiaryCtaUrl) {
      const safeUrl = settings.tertiaryCtaUrl.trim();
      if (/^https?:\/\//i.test(safeUrl)) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    scrollToSection('services');
  };

  const handleDirectWhatsApp = (customMsg?: string) => {
    const phone = business.whatsapp || business.phone;
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    const defaultMsg = `Hi ${business.name}, I was checking your portfolio and would love to get in touch!`;
    const msg = customMsg || settings.whatsappMessage || defaultMsg;
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSendContactMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const phone = business.whatsapp || business.phone;
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    const formattedMsg = `*New Inquiry*\n*Name:* ${contactName || 'Visitor'}\n*Contact:* ${contactPhone || 'Not provided'}\n*Message:* ${contactMessage}`;
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(formattedMsg)}`,
      '_blank',
      'noopener,noreferrer'
    );
    setContactSent(true);
    setTimeout(() => {
      setContactSent(false);
      setContactName('');
      setContactPhone('');
      setContactMessage('');
    }, 4000);
  };

  // Theme Styling Classes
  const getThemeWrapperClass = () => {
    const fontClass = getFontFamilyClass(themeConfig.fontFamily);
    if (templateId === 'noir_lime') {
      return `bg-[#0A0D0B] text-slate-100 ${fontClass} selection:bg-emerald-500 selection:text-slate-950`;
    }
    if (templateId === 'designer') {
      return `bg-[#0F172A] text-slate-100 ${fontClass} selection:bg-indigo-500 selection:text-white`;
    }
    if (templateId === 'editorial_amber') {
      return `bg-[#FAF7F2] text-neutral-900 ${fontClass} selection:bg-amber-300`;
    }
    if (templateId === 'playful_studio') {
      return `bg-white text-slate-900 ${fontClass} selection:bg-orange-200`;
    }
    if (templateId === 'swiss_minimal') {
      return `bg-[#F9F9F8] text-zinc-900 ${fontClass} selection:bg-zinc-300`;
    }

    switch (themeColor) {
      case 'dark':
        return `bg-[#0F172A] text-slate-100 ${fontClass} selection:bg-indigo-500 selection:text-white`;
      case 'minimal':
        return `bg-[#F9F9F8] text-[#1A1A1A] ${fontClass} selection:bg-stone-300`;
      case 'photo':
        return `bg-white text-slate-900 ${fontClass} selection:bg-black selection:text-white`;
      case 'rose':
        return `bg-[#FFF7F7] text-rose-950 ${fontClass} selection:bg-rose-200`;
      case 'indigo':
        return `bg-[#F5F3FF] text-slate-900 ${fontClass} selection:bg-indigo-200`;
      case 'emerald':
        return `bg-[#F3F8F5] text-emerald-950 ${fontClass} selection:bg-emerald-200`;
      case 'amber':
        return `bg-[#FFFDF8] text-amber-950 ${fontClass} selection:bg-amber-200`;
      default:
        return `bg-slate-50 text-slate-900 ${fontClass} selection:bg-indigo-100`;
    }
  };

  const getCardClass = () => {
    return getCardStyleClasses(themeConfig.cardStyle, isDark);
  };

  const getCardRadiusClass = () => {
    return getBorderRadiusClass(themeConfig.borderRadius);
  };

  // Services list (Only real creator services)
  const servicesList: PortfolioServicePackage[] =
    settings.services && settings.services.length > 0 ? settings.services : [];

  // Profile data
  const heroAvatar = settings.avatarUrl || getBusinessLogo(business);
  const aboutAvatar = settings.aboutAvatarUrl || heroAvatar;
  const professionTitle =
    settings.professionTitle ||
    (settings.profession ? settings.profession.replace('_', ' ').toUpperCase() : business.tagline || 'Creator');

  const locationText = (settings.location || '').trim();
  const specializations = settings.specializations || [];
  const marqueeTags =
    settings.marqueeItems && settings.marqueeItems.length > 0
      ? settings.marqueeItems
      : specializations;
  const templateFallbackTagline: Record<string, string> = {
    editorial_amber: 'Ideas Brought to Life.',
    noir_lime: 'Crafted With Precision.',
    playful_studio: 'Bold Design & Real Impact.',
    creator: 'Create. Inspire. Grow.',
    designer: 'Design Beyond Limits',
    developer: 'Build. Deploy. Innovate.',
    agency: 'Your Growth Our Mission',
    swiss_minimal: 'Clarity. Craft. Substance.',
    photo_editorial: 'Moments Preserved Forever.',
    coach_authority: 'Clarity. Strategy. Results.',
  };
  const sloganText = (settings.slogan || settings.headline || '').trim();
  const aboutStory = (
    settings.aboutStory ||
    business.description ||
    business.bio ||
    settings.subheadline ||
    ''
  ).trim();
  const skillsList = settings.skillsList || [];
  const toolsList = settings.toolsList || [];
  const toolsProficiency: PortfolioToolItem[] = settings.toolsProficiency || [];
  const educationList: PortfolioTimelineEntry[] = settings.educationList || [];
  const experienceList: PortfolioTimelineEntry[] = settings.experienceList || [];
  const devTechPills = toolsList.length > 0 ? toolsList : skillsList;
  const experienceYears = (settings.experienceYears || '').trim();
  const completedProjectsCount = (settings.completedProjectsCount || '').trim();
  const clientsCount = (settings.clientsCount || '').trim();

  const primaryBtnLabel = settings.primaryCtaText || 'WhatsApp';
  const secondaryBtnLabel = settings.secondaryCtaText || 'Hire Me';
  const tertiaryBtnLabel = settings.tertiaryCtaText || 'View Packages';

  const baseBusinessSocials = normalizeSocialLinksToObject(business.socialLinks, business.socials);
  const social = {
    ...baseBusinessSocials,
    ...(settings.socialLinks || {}),
  };

  // Platform Stats and Brand Collabs (Support both nested mediaKit and root fields cleanly)
  const mediaKitEnabled = settings.mediaKit?.enabled !== false;
  const platformStats: PlatformStat[] = mediaKitEnabled
    ? settings.mediaKit?.platformStats || settings.platformStats || []
    : [];
  const brandCollabs: BrandCollab[] = mediaKitEnabled
    ? settings.mediaKit?.brandCollabs || settings.brandCollabs || []
    : [];

  const hasWorksContent = items.length > 0;
  const hasAboutContent = Boolean(
    aboutStory || experienceYears || completedProjectsCount || clientsCount || settings.aboutAvatarUrl
  );
  const hasJourneyContent = educationList.length > 0 || experienceList.length > 0;
  const hasSkillsContent =
    skillsList.length > 0 || toolsList.length > 0 || toolsProficiency.length > 0;
  const hasServicesContent = servicesList.length > 0;
  const hasReviewsContent = testimonials.length > 0;
  const hasStats = platformStats.length > 0;
  const hasCollabs = brandCollabs.length > 0;
  const hasMediaKitContent = hasStats || hasCollabs;

  const isProfileVerified = Boolean(business.isVerified || (business as any).verified);

  // Template & Modular Page Blocks (auto-include Journey after About for legacy docs when Journey items exist)
  const rawBlocks: PortfolioBlock[] =
    settings.blocks && settings.blocks.length > 0
      ? settings.blocks
      : getDefaultPortfolioBlocks(business);

  const configuredBlocks: PortfolioBlock[] =
    hasJourneyContent && !rawBlocks.some((b) => b.type === 'journey')
      ? [
          ...rawBlocks,
          {
            id: 'block_journey_auto',
            type: 'journey',
            title: 'Academic & Work Experience',
            subtitle: 'Education history & professional career timeline',
            enabled: true,
            order: (rawBlocks.find((b) => b.type === 'about')?.order || 3) + 0.5,
          },
        ]
      : rawBlocks;

  const activeBlocks = [...configuredBlocks]
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .filter((b) => b.enabled !== false);

  const hasAnySocial = Boolean(
    social &&
      (social.instagram ||
        social.youtube ||
        social.facebook ||
        social.twitter ||
        social.linkedin ||
        social.github ||
        social.telegram ||
        social.website)
  );

  // Reusable Social Icons Bar (Used in both Hero card and Contact card)
  const renderSocialIconsRow = (centered = false, compact = false) => {
    if (!hasAnySocial) return null;
    const itemSize = compact
      ? 'w-10 h-10 min-h-[40px] min-w-[40px] rounded-xl'
      : 'w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl';
    const tileClass = isDark
      ? 'bg-white/10 border border-white/15 hover:bg-white/15'
      : 'bg-white border border-slate-200/80 shadow-2xs hover:bg-slate-50';

    return (
      <div className={`flex items-center gap-2 flex-wrap ${centered ? 'justify-center' : ''}`}>
        {social.instagram && (
          <a
            href={normalizeSocialHref('instagram', social.instagram)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="Instagram"
            aria-label="Instagram"
          >
            <BrandSocialIcon platform="instagram" className="w-5 h-5" />
          </a>
        )}
        {social.youtube && (
          <a
            href={normalizeSocialHref('youtube', social.youtube)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="YouTube"
            aria-label="YouTube"
          >
            <BrandSocialIcon platform="youtube" className="w-5 h-5" />
          </a>
        )}
        {social.facebook && (
          <a
            href={normalizeSocialHref('facebook', social.facebook)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="Facebook"
            aria-label="Facebook"
          >
            <BrandSocialIcon platform="facebook" className="w-5 h-5" />
          </a>
        )}
        {social.linkedin && (
          <a
            href={normalizeSocialHref('linkedin', social.linkedin)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="LinkedIn"
            aria-label="LinkedIn"
          >
            <BrandSocialIcon platform="linkedin" className="w-5 h-5" />
          </a>
        )}
        {social.github && (
          <a
            href={normalizeSocialHref('github', social.github)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="GitHub"
            aria-label="GitHub"
          >
            <BrandSocialIcon platform="github" className="w-5 h-5" onDark={isDark} />
          </a>
        )}
        {social.twitter && (
          <a
            href={normalizeSocialHref('twitter', social.twitter)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="Twitter / X"
            aria-label="Twitter / X"
          >
            <BrandSocialIcon platform="twitter" className="w-5 h-5" onDark={isDark} />
          </a>
        )}
        {social.telegram && (
          <a
            href={normalizeSocialHref('telegram', social.telegram)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="Telegram"
            aria-label="Telegram"
          >
            <BrandSocialIcon platform="telegram" className="w-5 h-5" />
          </a>
        )}
        {social.website && (
          <a
            href={normalizeSocialHref('website', social.website)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${itemSize} ${tileClass} flex items-center justify-center transition hover:scale-105 touch-manipulation active:scale-95`}
            title="Website"
            aria-label="Website"
          >
            <BrandSocialIcon platform="website" className="w-5 h-5" />
          </a>
        )}
      </div>
    );
  };

  // Dedicated Full-Page Project View
  if (fullPageItem) {
    return (
      <PortfolioProjectPageView
        item={fullPageItem}
        business={business}
        allItems={items}
        onBack={handleBackFromFullPage}
        onSelectOtherItem={handleOpenFullPageItem}
        isOwner={isOwner}
      />
    );
  }



  const pageBackgroundStyle =
    templateId === 'noir_lime'
      ? '#0A0D0B'
      : templateId === 'designer'
      ? '#0F172A'
      : templateId === 'editorial_amber'
      ? '#FAF7F2'
      : templateId === 'playful_studio'
      ? '#FFFFFF'
      : templateId === 'swiss_minimal'
      ? '#F9F9F8'
      : themeConfig.backgroundColor;

  return (
    <div
      className={`min-h-screen pb-24 ${getThemeWrapperClass()}`}
      style={{ backgroundColor: pageBackgroundStyle }}
    >
      {/* OWNER PREVIEW STICKY BANNER */}
      {isOwner && onBackToDashboard && (
        <div className="bg-slate-950 text-white px-4 py-2.5 sticky top-0 z-50 border-b border-slate-800 flex items-center justify-between text-xs shadow-md">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="font-bold">Live Portfolio Website</span>
            <span className="hidden sm:inline text-slate-400 font-mono">
              (/{business.slug || business.id})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition cursor-pointer hover:opacity-95 shadow-xs"
              style={{ backgroundColor: accentColor, color: accentInk }}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share &amp; QR</span>
            </button>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="px-3.5 py-1 bg-white text-slate-950 hover:bg-slate-200 rounded-lg font-bold transition cursor-pointer"
            >
              Dashboard
            </button>
          </div>
        </div>
      )}

      {/* STICKY WEBSITE HEADER NAVIGATION */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b shadow-2xs ${
          isDark
            ? 'bg-[#0A0D0B]/90 border-slate-800/80 text-white'
            : 'bg-white/90 border-slate-200/80 text-slate-900'
        }`}
      >
        <div className="max-w-6xl mx-auto px-3.5 xs:px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 flex items-center justify-between gap-3">
          {/* Brand Logo & Name */}
          <div
            onClick={() => scrollToSection('hero')}
            role="button"
            tabIndex={0}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0 min-h-[44px] touch-manipulation"
          >
            <div className="relative w-9 h-9 aspect-square rounded-full overflow-hidden shadow-sm shrink-0">
              {heroAvatar ? (
                <img
                  src={heroAvatar}
                  alt={business.name}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center font-bold text-xs"
                  style={{ backgroundColor: accentColor, color: accentInk }}
                >
                  {business.name.charAt(0)}
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs xs:text-sm font-black tracking-tight font-heading truncate max-w-[120px] xs:max-w-[160px] sm:max-w-none">
                  {business.name}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Available for Work" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold opacity-60 truncate max-w-[110px] xs:max-w-[150px] sm:max-w-[220px]">
                {professionTitle}
              </span>
            </div>
          </div>

          {/* Desktop Dynamic Nav Links (Auto-hidden for empty sections) */}
          <nav className="hidden md:flex items-center gap-1 text-xs font-bold opacity-85">
            {activeBlocks.map((blk) => {
              if (blk.type === 'hero') return null;
              if (blk.type === 'works' && !hasWorksContent) return null;
              if (blk.type === 'about' && !hasAboutContent) return null;
              if (blk.type === 'journey' && !hasJourneyContent) return null;
              if (blk.type === 'skills' && !hasSkillsContent) return null;
              if (blk.type === 'services' && !hasServicesContent) return null;
              if (blk.type === 'testimonials' && !hasReviewsContent) return null;
              if (blk.type === 'mediakit' && !hasMediaKitContent) return null;

              const targetId = blk.type === 'works' ? 'projects' : blk.type;
              const isBlockActive = activeSection === targetId;
              let label = blk.title;
              if (blk.type === 'works') label = 'Works';
              if (blk.type === 'about') label = 'About';
              if (blk.type === 'journey') label = 'Journey';
              if (blk.type === 'skills') label = 'Tools';
              if (blk.type === 'services') label = 'Services';
              if (blk.type === 'testimonials') label = 'Reviews';
              if (blk.type === 'mediakit') label = 'Media Kit';
              if (blk.type === 'contact') label = 'Contact';

              return (
                <button
                  key={blk.id}
                  type="button"
                  onClick={() => scrollToSection(targetId)}
                  style={isBlockActive ? { color: accentColor } : undefined}
                  className={`px-3.5 py-2.5 min-h-[44px] rounded-lg transition cursor-pointer hover:opacity-100 touch-manipulation ${
                    isBlockActive
                      ? isDark
                        ? 'bg-slate-800/80 font-black'
                        : 'bg-slate-100 font-black'
                      : isDark
                      ? 'hover:bg-slate-800/60'
                      : 'hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className={`p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-xs font-bold transition cursor-pointer touch-manipulation ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
              title="Share Portfolio"
              aria-label="Share Portfolio"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-3.5 py-2.5 min-h-[44px] min-w-[44px] rounded-xl text-white font-black text-xs sm:text-sm shadow-xs transition flex items-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-95 touch-manipulation"
              style={{ backgroundColor: '#25D366' }}
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-6xl mx-auto px-3.5 xs:px-4 sm:px-6 md:px-8 lg:px-10 pt-4 sm:pt-6 md:pt-8 pb-16 sm:pb-20 space-y-10 sm:space-y-14 md:space-y-16 bio-viewport-container">
        {activeBlocks.map((block) => {
          // ----------------------------------------------------
          // 1. HERO BLOCK (Adapted per Signature Template)
          // ----------------------------------------------------
          if (block.type === 'hero') {
            const bannerImg = settings.bannerImage || business.banner || business.coverImage;
            const displaySlogan = sloganText || templateFallbackTagline[templateId] || '';

            const renderHeroMarqueeStrip = () => {
              if (settings.marqueeEnabled === false || marqueeTags.length === 0) return null;
              const isDarkCharcoalTicker = templateId === 'editorial_amber';
              const isAccentTicker = templateId === 'noir_lime' || templateId === 'coach_authority';
              const stripBg = isDarkCharcoalTicker
                ? '#171717'
                : isAccentTicker
                ? accentColor
                : isDark
                ? '#121714'
                : '#18181B';
              const stripInk = isAccentTicker ? accentInk : isDarkCharcoalTicker ? '#F59E0B' : '#FFFFFF';

              return (
                <div
                  className="rounded-2xl px-4 py-3 flex items-center justify-around gap-4 overflow-x-auto no-scrollbar shadow-xs"
                  style={{ backgroundColor: stripBg, color: stripInk }}
                >
                  {marqueeTags.slice(0, 6).map((tag, i) => (
                    <span
                      key={i}
                      className="text-xs sm:text-sm font-black tracking-wide uppercase shrink-0 flex items-center gap-3"
                    >
                      <span>{tag}</span>
                      {i < Math.min(5, marqueeTags.length - 1) && (
                        <span className="opacity-50 text-[10px]">✦</span>
                      )}
                    </span>
                  ))}
                </div>
              );
            };

            const heroCtaGrid = (centered = false) => (
              <div
                className={`flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2 ${
                  centered ? 'justify-center' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="py-3.5 px-5 min-h-[48px] rounded-xl text-white font-black text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-[0.99] touch-manipulation"
                  style={{
                    backgroundColor: professionKey === 'youtuber' ? '#dc2626' : '#25D366',
                  }}
                >
                  {professionKey === 'youtuber' ? (
                    <Youtube className="w-4 h-4 fill-current" />
                  ) : (
                    <MessageCircle className="w-4 h-4 fill-current" />
                  )}
                  <span>{primaryBtnLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSecondaryCta}
                  className="py-3.5 px-5 min-h-[48px] rounded-xl font-black text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-[0.99] touch-manipulation"
                  style={{ backgroundColor: accentColor, color: accentInk }}
                >
                  <Briefcase className="w-4 h-4" />
                  <span>{secondaryBtnLabel}</span>
                </button>

                {settings.resumeUrl && (
                  <a
                    href={settings.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`py-3.5 px-5 min-h-[48px] rounded-xl border font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] touch-manipulation ${
                      isDark
                        ? 'border-white/25 text-white hover:bg-white/10'
                        : 'border-slate-300 text-slate-900 bg-white hover:bg-slate-100'
                    }`}
                  >
                    <Download className="w-4 h-4" />
                    <span>{settings.cvButtonText || 'Download CV'}</span>
                  </a>
                )}

                {!settings.resumeUrl && (hasServicesContent || settings.tertiaryCtaUrl) && (
                  <button
                    type="button"
                    onClick={handleTertiaryCta}
                    className={`py-3.5 px-5 min-h-[48px] rounded-xl font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-[0.99] touch-manipulation ${
                      isDark
                        ? 'bg-white text-slate-950 hover:bg-slate-100'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>{tertiaryBtnLabel}</span>
                  </button>
                )}
              </div>
            );

            // FLAGSHIP 1: EDITORIAL AMBER PRO (Warm cream centered display, arch portrait + rating proof + ticker)
            if (templateId === 'editorial_amber') {
              return (
                <section key={block.id} id="hero" className="space-y-6 portfolio-hero-container">
                  <div className="relative overflow-hidden p-6 sm:p-10 md:p-14 rounded-[2rem] border border-amber-200/80 bg-[#FAF7F2] text-neutral-900 shadow-sm space-y-8 text-center">
                    <div className="max-w-3xl mx-auto space-y-3">
                      {settings.heroBadgeText && (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 border border-amber-300/70 text-amber-950 text-xs font-bold">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>{settings.heroBadgeText}</span>
                        </span>
                      )}

                      <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-heading tracking-tight leading-[1.05]">
                        I&apos;m <span style={{ color: accentColor }}>{business.name}</span>
                      </h1>

                      <p className="text-sm sm:text-lg font-bold text-neutral-700">
                        {professionTitle}
                        {locationText ? ` · ${locationText}` : ''}
                      </p>

                      {displaySlogan && (
                        <p className="text-xs sm:text-base text-neutral-600 max-w-xl mx-auto leading-relaxed">
                          {displaySlogan}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      <div className="md:col-span-4 space-y-3 text-center md:text-left order-2 md:order-1">
                        {settings.ratingText && (
                          <div className="p-4 rounded-2xl bg-white border border-amber-200/70 shadow-2xs inline-block md:block">
                            <div className="text-amber-500 text-sm font-black">★★★★★</div>
                            <div className="text-xs font-bold text-neutral-900 mt-0.5">
                              {settings.ratingText}
                            </div>
                          </div>
                        )}
                        {renderSocialIconsRow(false, true)}
                      </div>

                      <div className="md:col-span-4 flex justify-center order-1 md:order-2">
                        <HeroPortraitFrame
                          avatarUrl={heroAvatar}
                          businessName={business.name}
                          accentColor={accentColor}
                          glowColor={glowColor}
                          portraitStyle={portraitStyle}
                          sizeClass="w-44 h-52 sm:w-52 sm:h-60"
                        />
                      </div>

                      <div className="md:col-span-4 space-y-2.5 text-center md:text-right order-3">
                        {specializations.length > 0 && (
                          <div className="flex flex-wrap justify-center md:justify-end gap-1.5">
                            {specializations.slice(0, 5).map((spec, idx) => (
                              <span
                                key={idx}
                                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                                  idx % 2 === 0
                                    ? 'bg-neutral-900 text-white'
                                    : 'bg-amber-400 text-neutral-950'
                                }`}
                              >
                                {spec}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {heroCtaGrid(true)}
                  </div>

                  {renderHeroMarqueeStrip()}
                </section>
              );
            }

            // FLAGSHIP 2: NOIR EMERALD PRO (Obsidian dark split hero + circular emerald halo + green marquee strip)
            if (templateId === 'noir_lime') {
              return (
                <section key={block.id} id="hero" className="space-y-5 portfolio-hero-container">
                  <div className="relative overflow-hidden p-6 sm:p-10 md:p-12 rounded-[2rem] border border-emerald-500/20 bg-[#121714] text-white shadow-2xl">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                      <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-emerald-300">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accentColor }} />
                          <span>{settings.heroBadgeText || 'Hello There!'}</span>
                        </div>

                        <h1 className="text-3xl sm:text-5xl font-black font-heading tracking-tight leading-[1.08]">
                          I&apos;m <span style={{ color: accentColor }}>{business.name}</span>,{' '}
                          <span className="block sm:inline text-white">
                            {professionTitle}
                            {locationText ? ` in ${locationText}` : ''}
                          </span>
                        </h1>

                        {displaySlogan && (
                          <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed mx-auto lg:mx-0">
                            {displaySlogan}
                          </p>
                        )}

                        <div className="flex justify-center lg:justify-start">
                          {renderSocialIconsRow(false, true)}
                        </div>

                        {heroCtaGrid(false)}
                      </div>

                      <div className="lg:col-span-5 flex justify-center lg:justify-end">
                        <HeroPortraitFrame
                          avatarUrl={heroAvatar}
                          businessName={business.name}
                          accentColor={accentColor}
                          glowColor={glowColor}
                          portraitStyle={portraitStyle}
                          sizeClass="w-48 h-48 sm:w-64 sm:h-64"
                          isAvailableBadge={true}
                        />
                      </div>
                    </div>
                  </div>

                  {renderHeroMarqueeStrip()}
                </section>
              );
            }

            // FLAGSHIP 3: STUDIO POP SPLIT (White crisp 60/40 split + specialty summary card + organic two-tone splash portrait + KPI ring strip)
            if (templateId === 'playful_studio') {
              return (
                <section key={block.id} id="hero" className="space-y-6 portfolio-hero-container">
                  <div className="relative overflow-hidden p-6 sm:p-10 md:p-12 rounded-[2rem] border border-slate-200/80 bg-white text-slate-900 shadow-sm">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                      <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
                        {settings.heroBadgeText && (
                          <span className="inline-block px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-black uppercase tracking-wider text-orange-700">
                            {settings.heroBadgeText}
                          </span>
                        )}
                        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-heading tracking-tight leading-[1.05]">
                          {business.name}
                          <span className="block mt-1" style={{ color: accentColor }}>
                            {professionTitle}
                          </span>
                        </h1>

                        {displaySlogan && (
                          <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed mx-auto lg:mx-0">
                            {displaySlogan}
                          </p>
                        )}

                        {specializations.length > 0 && (
                          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/80 max-w-md mx-auto lg:mx-0 text-left space-y-2">
                            <div className="text-xs font-black uppercase tracking-wider text-slate-800">
                              What We Deliver
                            </div>
                            <ul className="space-y-1.5 text-xs font-bold text-slate-600">
                              {specializations.slice(0, 4).map((item, idx) => (
                                <li key={idx} className="flex items-center gap-2">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: accentColor }}
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex justify-center lg:justify-start">
                          {renderSocialIconsRow(false, true)}
                        </div>
                        {heroCtaGrid(false)}
                      </div>

                      <div className="lg:col-span-5 flex justify-center lg:justify-end">
                        <HeroPortraitFrame
                          avatarUrl={heroAvatar}
                          businessName={business.name}
                          accentColor={accentColor}
                          glowColor={glowColor}
                          portraitStyle={portraitStyle}
                          sizeClass="w-48 h-48 sm:w-64 sm:h-64"
                        />
                      </div>
                    </div>

                    {(completedProjectsCount || experienceYears || settings.ratingText || items.length > 0) && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 mt-8 border-t border-slate-100">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-full border-4 border-amber-400 flex items-center justify-center font-black text-xs shrink-0">
                            {completedProjectsCount || `${Math.max(items.length, 10)}+`}
                          </div>
                          <div>
                            <div className="text-xs font-black text-slate-900">Completed Projects</div>
                            <div className="text-[11px] text-slate-500">Verified shipped work</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-full border-4 border-sky-400 flex items-center justify-center font-black text-xs shrink-0">
                            {experienceYears || '5+'}
                          </div>
                          <div>
                            <div className="text-xs font-black text-slate-900">Active Experience</div>
                            <div className="text-[11px] text-slate-500">{locationText || 'Global Delivery'}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3.5">
                          <div
                            className="w-12 h-12 rounded-full border-4 flex items-center justify-center font-black text-xs shrink-0"
                            style={{ borderColor: accentColor }}
                          >
                            {settings.clientsCount || '4.9★'}
                          </div>
                          <div>
                            <div className="text-xs font-black text-slate-900">
                              {settings.ratingText || 'Happy Client Trust'}
                            </div>
                            <div className="text-[11px] text-slate-500">Verified testimonials</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {renderHeroMarqueeStrip()}
                </section>
              );
            }

            // TEMPLATE A: CREATOR HERO (Warm gradient, centered glowing circular portrait, social icons, centered CTAs)
            if (templateId === 'creator') {
              return (
                <section key={block.id} id="hero" className="space-y-5 portfolio-hero-container">
                  <div
                    className={`relative overflow-hidden p-5 xs:p-7 sm:p-10 md:p-12 border shadow-sm space-y-6 ${getCardRadiusClass()} ${getCardClass()}`}
                    style={{
                      background: isDark
                        ? `radial-gradient(circle at top center, ${glowColor}25 0%, #0F172A 70%)`
                        : `radial-gradient(circle at top center, ${glowColor}16 0%, #FFFDF9 65%)`,
                    }}
                  >
                    {bannerImg && (
                      <div className="w-full h-36 xs:h-44 sm:h-52 rounded-3xl overflow-hidden relative shadow-md group">
                        <img
                          src={bannerImg}
                          alt={`${business.name} Cover Banner`}
                          className="w-full h-full object-cover object-center group-hover:scale-[1.01] transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
                      <HeroPortraitFrame
                        avatarUrl={heroAvatar}
                        businessName={business.name}
                        accentColor={accentColor}
                        glowColor={glowColor}
                        portraitStyle={portraitStyle}
                        sizeClass="w-28 h-28 sm:w-36 sm:h-36"
                      />

                      <div className="space-y-2.5">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-heading tracking-tight leading-tight bio-title-fluid">
                            {business.name}
                          </h1>
                          {isProfileVerified && (
                            <div
                              className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-500 text-white shadow-xs"
                              title="Verified Creator"
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-center gap-2.5 text-xs font-bold flex-wrap">
                          <span
                            className="px-3 py-1 rounded-full shadow-xs"
                            style={{ backgroundColor: accentColor, color: accentInk }}
                          >
                            {professionTitle}
                          </span>
                          {locationText && (
                            <span className="flex items-center gap-1 opacity-75">
                              <MapPin className="w-3.5 h-3.5 text-red-500" />
                              <span>{locationText}</span>
                            </span>
                          )}
                          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Available for Hire</span>
                          </span>
                        </div>

                        {displaySlogan && (
                          <p className="text-base sm:text-lg font-bold opacity-90 pt-1">
                            {displaySlogan}
                          </p>
                        )}

                        {specializations.length > 0 && (
                          <p className="text-xs sm:text-sm opacity-75 font-medium">
                            {specializations.join(' • ')}
                          </p>
                        )}
                      </div>

                      {renderSocialIconsRow(true)}
                    </div>

                    {heroCtaGrid(true)}
                  </div>
                  {renderHeroMarqueeStrip()}
                </section>
              );
            }

            // TEMPLATE B: DESIGNER HERO (Dark editorial high-contrast typography + portrait framing)
            if (templateId === 'designer') {
              return (
                <section key={block.id} id="hero" className="space-y-5 portfolio-hero-container">
                  <div
                    className="relative overflow-hidden p-6 sm:p-10 md:p-12 rounded-3xl border border-slate-800 bg-slate-900/90 text-slate-100 shadow-2xl space-y-8"
                    style={{
                      background: `radial-gradient(circle at top right, ${accentColor}26 0%, #0F172A 68%)`,
                    }}
                  >
                    {bannerImg && (
                      <div className="w-full h-40 sm:h-56 rounded-3xl overflow-hidden relative shadow-lg">
                        <img
                          src={bannerImg}
                          alt={`${business.name} Cover Banner`}
                          className="w-full h-full object-cover object-center"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                      <div className="lg:col-span-8 space-y-4 text-center lg:text-left">
                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-indigo-300">
                          <PenTool className="w-3.5 h-3.5" />
                          <span>{professionTitle}</span>
                          {locationText && (
                            <>
                              <span className="opacity-40">•</span>
                              <span className="text-slate-300">{locationText}</span>
                            </>
                          )}
                        </div>

                        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-heading tracking-tight leading-[1.05] text-white">
                          {business.name}
                        </h1>

                        {displaySlogan && (
                          <p className="text-lg sm:text-2xl font-bold text-slate-300 leading-snug">
                            {displaySlogan}
                          </p>
                        )}

                        {specializations.length > 0 && (
                          <p className="text-xs sm:text-sm text-slate-400 font-medium">
                            {specializations.join(' · ')}
                          </p>
                        )}

                        <div className="flex justify-center lg:justify-start pt-1">
                          {renderSocialIconsRow(false)}
                        </div>
                      </div>

                      <div className="lg:col-span-4 flex justify-center lg:justify-end">
                        <HeroPortraitFrame
                          avatarUrl={heroAvatar}
                          businessName={business.name}
                          accentColor={accentColor}
                          glowColor={glowColor}
                          portraitStyle={portraitStyle}
                          sizeClass="w-40 h-40 sm:w-52 sm:h-52"
                        />
                      </div>
                    </div>

                    {heroCtaGrid(false)}
                  </div>
                  {renderHeroMarqueeStrip()}
                </section>
              );
            }

            // TEMPLATE C: DEVELOPER HERO (Tech-focused split hero with interactive Tech Stack & Skills pills)
            if (templateId === 'developer') {
              return (
                <section key={block.id} id="hero" className="space-y-5 portfolio-hero-container">
                  <div
                    className={`p-5 xs:p-6 sm:p-8 md:p-10 border shadow-sm space-y-6 ${getCardRadiusClass()} ${getCardClass()}`}
                  >
                    {bannerImg && (
                      <div className="w-full h-36 sm:h-48 rounded-3xl overflow-hidden relative shadow-sm">
                        <img
                          src={bannerImg}
                          alt={`${business.name} Cover Banner`}
                          className="w-full h-full object-cover object-center"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
                      <div className="lg:col-span-8 space-y-4 text-center lg:text-left">
                        <div className="flex items-center justify-center lg:justify-start gap-2 flex-wrap">
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-bold"
                            style={{ backgroundColor: accentColor, color: accentInk }}
                          >
                            <Terminal className="w-3.5 h-3.5" />
                            <span>{professionTitle}</span>
                          </span>
                          {locationText && (
                            <span className="flex items-center gap-1 text-xs font-semibold opacity-75">
                              <MapPin className="w-3.5 h-3.5 text-red-500" />
                              <span>{locationText}</span>
                            </span>
                          )}
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" /> Open to Work
                          </span>
                        </div>

                        <div className="flex items-center justify-center lg:justify-start gap-2">
                          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-heading tracking-tight">
                            {business.name}
                          </h1>
                          {isProfileVerified && (
                            <div className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-500 text-white">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </div>

                        {displaySlogan && (
                          <p className="text-sm sm:text-base font-mono font-bold opacity-85">
                            &gt; {displaySlogan}
                          </p>
                        )}

                        {devTechPills.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
                              Interactive Tech Stack {hasWorksContent ? '— Tap to filter projects' : ''}
                            </div>
                            <div className="flex flex-wrap justify-center lg:justify-start gap-2">
                              {hasWorksContent && selectedTechFilter !== 'all' && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedTechFilter('all')}
                                  className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                                >
                                  All Stack ×
                                </button>
                              )}
                              {devTechPills.map((tech, idx) => {
                                const active = selectedTechFilter.toLowerCase() === tech.toLowerCase();
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      if (!hasWorksContent) return;
                                      setSelectedTechFilter(active ? 'all' : tech);
                                      scrollToSection('projects');
                                    }}
                                    style={active ? { backgroundColor: accentColor, color: accentInk } : undefined}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition cursor-pointer border ${
                                      active
                                        ? 'border-transparent shadow-sm'
                                        : isDark
                                        ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-indigo-400'
                                        : 'bg-slate-100 border-slate-200 text-slate-800 hover:border-indigo-400'
                                    }`}
                                  >
                                    {tech}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex justify-center lg:justify-start pt-1">
                          {renderSocialIconsRow(false)}
                        </div>
                      </div>

                      <div className="lg:col-span-4 flex justify-center lg:justify-end">
                        <HeroPortraitFrame
                          avatarUrl={heroAvatar}
                          businessName={business.name}
                          accentColor={accentColor}
                          glowColor={glowColor}
                          portraitStyle={portraitStyle}
                          sizeClass="w-36 h-36 sm:w-44 sm:h-44"
                          isAvailableBadge={true}
                        />
                      </div>
                    </div>

                    {heroCtaGrid(false)}
                  </div>
                  {renderHeroMarqueeStrip()}
                </section>
              );
            }

            // DEFAULT & REMAINING ARCHETYPES (agency, swiss_minimal, photo_editorial, coach_authority)
            return (
              <section key={block.id} id="hero" className="space-y-5 portfolio-hero-container">
                <div
                  className={`p-5 xs:p-6 sm:p-8 md:p-10 border shadow-sm space-y-6 ${getCardRadiusClass()} ${getCardClass()}`}
                >
                  {bannerImg && (
                    <div className="w-full h-36 xs:h-44 sm:h-56 rounded-3xl overflow-hidden relative shadow-sm">
                      <img
                        src={bannerImg}
                        alt={`${business.name} Cover Banner`}
                        className="w-full h-full object-cover object-center"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-8 text-center sm:text-left">
                    <HeroPortraitFrame
                      avatarUrl={heroAvatar}
                      businessName={business.name}
                      accentColor={accentColor}
                      glowColor={glowColor}
                      portraitStyle={portraitStyle}
                      sizeClass="w-28 h-28 sm:w-36 sm:h-36"
                    />

                    <div className="space-y-2.5 flex-1">
                      <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                        <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black font-heading tracking-tight leading-tight bio-title-fluid">
                          {business.name}
                        </h1>
                        {isProfileVerified && (
                          <div
                            className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-500 text-white shadow-xs"
                            title="Verified Business"
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-bold opacity-90 flex-wrap">
                        <span
                          className="px-3 py-1 rounded-full"
                          style={{ backgroundColor: accentColor, color: accentInk }}
                        >
                          {professionTitle}
                        </span>
                        {locationText && (
                          <span className="flex items-center gap-1 opacity-75">
                            <MapPin className="w-3.5 h-3.5 text-red-500" />
                            <span>{locationText}</span>
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Accepting New Clients</span>
                        </span>
                      </div>

                      {displaySlogan && (
                        <p className="text-sm sm:text-base font-bold opacity-90">
                          {displaySlogan}
                        </p>
                      )}

                      {specializations.length > 0 && (
                        <p className="text-xs sm:text-sm opacity-80 font-medium leading-relaxed">
                          {specializations.join(' • ')}
                        </p>
                      )}

                      <div className="pt-1 flex justify-center sm:justify-start">
                        {renderSocialIconsRow(false, true)}
                      </div>
                    </div>
                  </div>

                  {heroCtaGrid(false)}
                </div>
                {renderHeroMarqueeStrip()}
              </section>
            );
          }

          // ----------------------------------------------------
          // 2. WORKS / CASE STUDIES BLOCK (Auto-hidden when items.length === 0)
          // ----------------------------------------------------
          if (block.type === 'works') {
            if (!hasWorksContent) return null;

            return (
              <section key={block.id} id="projects" className="space-y-6 scroll-mt-20">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: accentColor }}
                      />
                      <span className="text-xs font-bold opacity-60 uppercase tracking-widest">
                        {block.title || 'Featured Portfolio'}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-3xl font-black font-heading tracking-tight">
                      {templateId === 'designer'
                        ? 'Selected Case Studies'
                        : templateId === 'developer'
                        ? 'Deployed Builds & Repositories'
                        : 'Projects & Featured Work'}
                    </h2>
                    {block.subtitle && (
                      <p className="text-xs sm:text-sm opacity-75">{block.subtitle}</p>
                    )}
                  </div>

                  {/* Category Filter Pills (Only shown when >= 2 categories exist) */}
                  {allAvailableCategories.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        style={
                          selectedCategory === 'all'
                            ? { backgroundColor: accentColor, color: accentInk }
                            : undefined
                        }
                        className={`px-4 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center transition shrink-0 cursor-pointer touch-manipulation ${
                          selectedCategory === 'all'
                            ? 'shadow-md'
                            : isDark
                            ? 'bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800'
                            : 'bg-white/80 text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        All ({items.length})
                      </button>

                      {allAvailableCategories.map((cat) => {
                        const count = items.filter(
                          (i) => i.category.toLowerCase() === cat.toLowerCase()
                        ).length;
                        const isCatActive = selectedCategory.toLowerCase() === cat.toLowerCase();
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            style={
                              isCatActive
                                ? { backgroundColor: accentColor, color: accentInk }
                                : undefined
                            }
                            className={`px-4 py-2.5 min-h-[44px] rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center transition shrink-0 cursor-pointer touch-manipulation ${
                              isCatActive
                                ? 'shadow-md'
                                : isDark
                                ? 'bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800'
                                : 'bg-white/80 text-slate-700 border border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {cat} <span className="opacity-75 ml-1 font-mono">({count})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {filteredItems.length === 0 ? (
                  <div className={`p-8 text-center border space-y-3 ${getCardRadiusClass()} ${getCardClass()}`}>
                    <p className="text-xs sm:text-sm opacity-75">
                      No projects match the current filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSelectedTechFilter('all');
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      style={{ backgroundColor: accentColor, color: accentInk }}
                    >
                      Show All Projects
                    </button>
                  </div>
                ) : (
                  <div
                    className={`grid gap-5 sm:gap-6 ${
                      layoutMode === 'feed'
                        ? 'grid-cols-1 max-w-2xl mx-auto'
                        : templateId === 'creator' || templateId === 'designer'
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {filteredItems.map((item, idx) => {
                      const isFeaturedDesignerCard =
                        templateId === 'designer' && idx === 0 && filteredItems.length >= 3;
                      const liveUrl = item.liveDemoUrl || item.externalUrl;

                      return (
                        <div
                          key={item.id}
                          onClick={() => handleOpenItem(item)}
                          className={`group border overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer flex flex-col justify-between ${getCardRadiusClass()} ${getCardClass()} ${
                            isFeaturedDesignerCard ? 'sm:col-span-2' : ''
                          }`}
                        >
                          {/* Seamless Blended Media Cover Image (object-cover, radial highlight, zero white letterbox) */}
                          <div
                            className={`relative w-full overflow-hidden ${
                              isFeaturedDesignerCard ? 'aspect-[16/9]' : 'aspect-[4/3]'
                            }`}
                            style={{
                              background: `radial-gradient(circle, ${glowColor}22 0%, ${
                                isDark ? '#0F172A' : '#F1F5F9'
                              } 85%)`,
                            }}
                          >
                            <SafeImage
                              src={item.coverImage}
                              alt={item.title}
                              fallbackType="product"
                              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                              <span className="text-white text-xs font-bold inline-flex items-center gap-1.5">
                                <Eye className="w-4 h-4" /> View Case Study
                              </span>
                            </div>

                            <div className="absolute top-3 left-3">
                              <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-slate-950/80 text-white backdrop-blur-xs shadow-sm">
                                {item.category}
                              </span>
                            </div>

                            <div className="absolute top-3 right-3 flex items-center gap-1">
                              {item.mediaType === 'external_video' && (
                                <span className="p-1.5 rounded-lg bg-red-600 text-white shadow-md">
                                  <Play className="w-3 h-3 fill-current" />
                                </span>
                              )}
                              {item.mediaType === 'gallery' && (
                                <span className="px-2 py-1 rounded-lg bg-slate-950/80 text-white text-[10px] font-bold backdrop-blur-xs">
                                  +{item.mediaUrls?.length || 1} Photos
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Content Details */}
                          <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                            <div className="space-y-2">
                              {(item.clientName || item.projectYear || item.year || item.role) && (
                                <div className="flex items-center gap-2 text-[11px] font-semibold opacity-60 flex-wrap">
                                  {item.clientName && <span>Client: {item.clientName}</span>}
                                  {item.clientName && (item.projectYear || item.year) && <span>•</span>}
                                  {(item.projectYear || item.year) && <span>{item.projectYear || item.year}</span>}
                                  {item.role && <span>• {item.role}</span>}
                                </div>
                              )}

                              <h3
                                className={`font-black font-heading tracking-tight leading-snug line-clamp-2 ${
                                  isFeaturedDesignerCard ? 'text-xl sm:text-2xl' : 'text-base'
                                }`}
                              >
                                {item.title}
                              </h3>

                              {item.description && (
                                <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">
                                  {item.description}
                                </p>
                              )}

                              {item.tags && item.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {item.tags.slice(0, 4).map((t, tagIdx) => (
                                    <span
                                      key={tagIdx}
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                        isDark
                                          ? 'bg-slate-800 text-slate-300 border-slate-700'
                                          : 'bg-slate-100 text-slate-700 border-slate-200/70'
                                      }`}
                                    >
                                      #{t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Outcome badge & action row */}
                            <div className="space-y-2.5 pt-3 border-t border-slate-200/60 dark:border-slate-800">
                              {item.projectOutcome && (
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1.5 rounded-lg border border-emerald-500/20">
                                  <Award className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{item.projectOutcome}</span>
                                </div>
                              )}

                              {/* Developer GitHub / Live Demo Action Buttons */}
                              {(item.githubUrl || liveUrl) && (
                                <div className="flex items-center gap-2 pt-0.5">
                                  {item.githubUrl && (
                                    <a
                                      href={item.githubUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className={`flex-1 py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition ${
                                        isDark
                                          ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700'
                                          : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                                      }`}
                                    >
                                      <Github className="w-3.5 h-3.5" />
                                      <span>GitHub</span>
                                    </a>
                                  )}
                                  {liveUrl && (
                                    <a
                                      href={liveUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="flex-1 py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition hover:opacity-90"
                                      style={{ backgroundColor: accentColor, color: accentInk }}
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      <span>Live Demo</span>
                                    </a>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                                <span className="font-bold text-[11px] opacity-60">
                                  {item.clientName || 'Case Study'}
                                </span>
                                <span
                                  className="font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                                  style={{ color: accentColor }}
                                >
                                  <span>View Details</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          }

          // ----------------------------------------------------
          // 3. ABOUT STORY BLOCK (Contrast showcase band + portrait + KPIs + CV CTA)
          // ----------------------------------------------------
          if (block.type === 'about') {
            if (!hasAboutContent) return null;

            const isEditorialContrastBand = templateId === 'editorial_amber';
            const projectsStatValue =
              completedProjectsCount || (items.length > 0 ? `${items.length}+` : '');

            return (
              <section key={block.id} id="about" className="space-y-6 scroll-mt-20">
                <div
                  className={`p-5 xs:p-7 sm:p-10 md:p-12 border shadow-xs ${
                    isEditorialContrastBand
                      ? 'rounded-[2rem] bg-[#171717] text-white border-neutral-800'
                      : `${getCardRadiusClass()} ${getCardClass()}`
                  }`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {aboutAvatar && (
                      <div className="lg:col-span-4 flex justify-center lg:justify-start">
                        <HeroPortraitFrame
                          avatarUrl={aboutAvatar}
                          businessName={business.name}
                          accentColor={accentColor}
                          glowColor={glowColor}
                          portraitStyle={portraitStyle}
                          sizeClass="w-44 h-44 sm:w-56 sm:h-56"
                        />
                      </div>
                    )}

                    <div className={`${aboutAvatar ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-5`}>
                      <div className="space-y-1.5">
                        <span
                          className="text-xs font-bold uppercase tracking-widest"
                          style={{ color: accentColor }}
                        >
                          {block.title || 'About Me'}
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black font-heading tracking-tight">
                          Who is <span style={{ color: accentColor }}>{business.name}</span>?
                        </h2>
                      </div>

                      {aboutStory && (
                        <p
                          className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line max-w-3xl ${
                            isEditorialContrastBand ? 'text-neutral-300' : 'opacity-85'
                          }`}
                        >
                          {aboutStory}
                        </p>
                      )}

                      {(experienceYears ||
                        projectsStatValue ||
                        clientsCount ||
                        testimonials.length > 0 ||
                        platformStats.length > 0) && (
                        <div className="grid gap-3 pt-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr))]">
                          {projectsStatValue && (
                            <div
                              className={`p-3.5 rounded-2xl border ${
                                isEditorialContrastBand
                                  ? 'bg-neutral-900 border-neutral-800'
                                  : isDark
                                  ? 'bg-slate-800/60 border-slate-700/60'
                                  : 'bg-slate-50 border-slate-200/70'
                              }`}
                            >
                              <div
                                className="text-xl sm:text-2xl font-black font-heading"
                                style={{ color: accentColor }}
                              >
                                {projectsStatValue}
                              </div>
                              <div className="text-xs font-bold opacity-70">Projects Completed</div>
                            </div>
                          )}
                          {clientsCount && (
                            <div
                              className={`p-3.5 rounded-2xl border ${
                                isEditorialContrastBand
                                  ? 'bg-neutral-900 border-neutral-800'
                                  : isDark
                                  ? 'bg-slate-800/60 border-slate-700/60'
                                  : 'bg-slate-50 border-slate-200/70'
                              }`}
                            >
                              <div
                                className="text-xl sm:text-2xl font-black font-heading"
                                style={{ color: accentColor }}
                              >
                                {clientsCount}
                              </div>
                              <div className="text-xs font-bold opacity-70">Happy Clients</div>
                            </div>
                          )}
                          {experienceYears && (
                            <div
                              className={`p-3.5 rounded-2xl border ${
                                isEditorialContrastBand
                                  ? 'bg-neutral-900 border-neutral-800'
                                  : isDark
                                  ? 'bg-slate-800/60 border-slate-700/60'
                                  : 'bg-slate-50 border-slate-200/70'
                              }`}
                            >
                              <div
                                className="text-xl sm:text-2xl font-black font-heading"
                                style={{ color: accentColor }}
                              >
                                {experienceYears}
                              </div>
                              <div className="text-xs font-bold opacity-70">Experience</div>
                            </div>
                          )}
                          {testimonials.length > 0 && (
                            <div
                              className={`p-3.5 rounded-2xl border ${
                                isEditorialContrastBand
                                  ? 'bg-neutral-900 border-neutral-800'
                                  : isDark
                                  ? 'bg-slate-800/60 border-slate-700/60'
                                  : 'bg-slate-50 border-slate-200/70'
                              }`}
                            >
                              <div
                                className="text-xl sm:text-2xl font-black font-heading"
                                style={{ color: accentColor }}
                              >
                                {(
                                  testimonials.reduce((acc, t) => acc + (t.rating || 5), 0) /
                                  testimonials.length
                                ).toFixed(1)}
                                ★
                              </div>
                              <div className="text-xs font-bold opacity-70">
                                {testimonials.length} Verified{' '}
                                {testimonials.length === 1 ? 'Review' : 'Reviews'}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {settings.resumeUrl && (
                        <div className="pt-2">
                          <a
                            href={settings.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-black text-xs sm:text-sm shadow-md transition hover:opacity-95"
                            style={{ backgroundColor: accentColor, color: accentInk }}
                          >
                            <Download className="w-4 h-4" />
                            <span>{settings.cvButtonText || 'Download CV'}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          // ----------------------------------------------------
          // 3B. ACADEMIC & WORK EXPERIENCE JOURNEY BLOCK
          // ----------------------------------------------------
          if (block.type === 'journey') {
            if (!hasJourneyContent) return null;

            return (
              <section key={block.id} id="journey" className="space-y-6 scroll-mt-20">
                <div className="text-center max-w-xl mx-auto space-y-1">
                  <span
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: accentColor }}
                  >
                    Education &amp; Experience
                  </span>
                  <h2 className="text-xl sm:text-3xl font-black font-heading">
                    {block.title || 'Academic & Professional Journey'}
                  </h2>
                </div>

                <div
                  className={`grid gap-5 sm:gap-6 ${
                    educationList.length > 0 && experienceList.length > 0
                      ? 'grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-1 max-w-2xl mx-auto'
                  }`}
                >
                  {educationList.length > 0 && (
                    <div
                      className={`p-5 sm:p-7 border shadow-xs space-y-4 ${getCardRadiusClass()} ${getCardClass()}`}
                    >
                      <div className="flex items-center gap-2.5 border-b border-slate-200/70 dark:border-slate-800 pb-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: accentColor, color: accentInk }}
                        >
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <h3 className="text-base sm:text-lg font-black font-heading">Education</h3>
                      </div>

                      <div className="space-y-3.5">
                        {educationList.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between gap-3 pb-3 last:pb-0 border-b last:border-0 border-slate-200/50 dark:border-slate-800/80"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-xs sm:text-sm truncate">{entry.title}</div>
                              <div className="text-[11px] opacity-65 truncate">{entry.subtitle}</div>
                            </div>
                            <span
                              className="px-2.5 py-1 rounded-full font-mono text-[10px] font-black shrink-0"
                              style={{ backgroundColor: accentColor, color: accentInk }}
                            >
                              {entry.period}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {experienceList.length > 0 && (
                    <div
                      className={`p-5 sm:p-7 border shadow-xs space-y-4 ${getCardRadiusClass()} ${getCardClass()}`}
                    >
                      <div className="flex items-center gap-2.5 border-b border-slate-200/70 dark:border-slate-800 pb-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: accentColor, color: accentInk }}
                        >
                          <Briefcase className="w-4 h-4" />
                        </div>
                        <h3 className="text-base sm:text-lg font-black font-heading">Work Experience</h3>
                      </div>

                      <div className="space-y-3.5">
                        {experienceList.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between gap-3 pb-3 last:pb-0 border-b last:border-0 border-slate-200/50 dark:border-slate-800/80"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-xs sm:text-sm truncate">{entry.title}</div>
                              <div className="text-[11px] opacity-65 truncate">{entry.subtitle}</div>
                            </div>
                            <span
                              className="px-2.5 py-1 rounded-full font-mono text-[10px] font-black shrink-0"
                              style={{ backgroundColor: accentColor, color: accentInk }}
                            >
                              {entry.period}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          // ----------------------------------------------------
          // 4. SKILLS & TOOLS PROFICIENCY BLOCK (Auto-hidden if empty)
          // ----------------------------------------------------
          if (block.type === 'skills') {
            if (!hasSkillsContent) return null;

            return (
              <section key={block.id} id="skills" className="space-y-6 scroll-mt-20">
                <div className={`p-4 xs:p-6 sm:p-8 md:p-10 border shadow-xs space-y-6 ${getCardRadiusClass()} ${getCardClass()}`}>
                  <div className="space-y-1">
                    <span
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{ color: accentColor }}
                    >
                      {block.title || 'Favorite Tools & Stack'}
                    </span>
                    <h2 className="text-xl sm:text-3xl font-black font-heading">
                      Tools &amp; Specializations Behind My Work
                    </h2>
                  </div>

                  {/* Tools With Proficiency Percentage Meters */}
                  {toolsProficiency.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                      {toolsProficiency.map((tool) => {
                        const pct = Math.min(100, Math.max(0, tool.percentage ?? 90));
                        return (
                          <div
                            key={tool.id}
                            className={`p-4 rounded-2xl border space-y-2.5 ${
                              isDark
                                ? 'bg-slate-900/80 border-slate-800'
                                : 'bg-slate-50/80 border-slate-200/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-black text-xs sm:text-sm">{tool.name}</div>
                                {tool.category && (
                                  <div className="text-[10px] opacity-60 font-medium">{tool.category}</div>
                                )}
                              </div>
                              <span
                                className="px-2 py-0.5 rounded-full text-[11px] font-black font-mono"
                                style={{ backgroundColor: accentColor, color: accentInk }}
                              >
                                {pct}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%`, backgroundColor: accentColor }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(skillsList.length > 0 || toolsList.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                      {skillsList.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-sm font-black font-heading flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            <span>Specializations &amp; Skills</span>
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {skillsList.map((skill, idx) => (
                              <span
                                key={idx}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                                  isDark
                                    ? 'bg-slate-800 border-slate-700 text-slate-200'
                                    : 'bg-slate-100 border-slate-200 text-slate-800'
                                }`}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {toolsList.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-sm font-black font-heading flex items-center gap-2">
                            <Layers className="w-4 h-4" style={{ color: accentColor }} />
                            <span>Tools &amp; Technology Stack</span>
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {toolsList.map((tool, idx) => (
                              <span
                                key={idx}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                                  isDark
                                    ? 'bg-slate-800 border-slate-700 text-slate-200'
                                    : 'bg-slate-100 border-slate-200 text-slate-800'
                                }`}
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            );
          }

          // ----------------------------------------------------
          // 5. SERVICES & PRICING PACKAGES BLOCK (Interactive Accordion or Pricing Tiers)
          // ----------------------------------------------------
          if (block.type === 'services') {
            if (!hasServicesContent) return null;

            const useAccordionServices =
              templateId === 'editorial_amber' || templateId === 'swiss_minimal';

            return (
              <section key={block.id} id="services" className="space-y-6 scroll-mt-20">
                <div className="text-center max-w-xl mx-auto space-y-1">
                  <span
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: accentColor }}
                  >
                    {block.title || 'Services & Offerings'}
                  </span>
                  <h2 className="text-xl sm:text-3xl font-black font-heading">
                    {useAccordionServices
                      ? 'How I Bring Ideas to Life'
                      : templateId === 'agency' || templateId === 'noir_lime'
                      ? 'Service Packages & Pricing Model'
                      : 'Packages, Retainers & Pricing'}
                  </h2>
                  <p className="text-xs sm:text-sm opacity-75">
                    {block.subtitle || 'Transparent pricing with verified deliverables and rapid turnaround timelines.'}
                  </p>
                </div>

                {useAccordionServices ? (
                  <div className="max-w-4xl mx-auto space-y-3">
                    {servicesList.map((pkg, idx) => {
                      const isExpanded = expandedServiceIdx === idx;
                      const numLabel = String(idx + 1).padStart(2, '0');

                      return (
                        <div
                          key={pkg.id}
                          className={`rounded-3xl border transition-all overflow-hidden ${
                            isExpanded
                              ? 'bg-[#171717] text-white border-neutral-800 shadow-xl'
                              : isDark
                              ? 'bg-slate-900 border-slate-800 text-white'
                              : 'bg-white border-slate-200/90 text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedServiceIdx(isExpanded ? -1 : idx)}
                            className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-4 min-w-0">
                              <span
                                className="font-mono text-sm sm:text-base font-black shrink-0"
                                style={{ color: isExpanded ? accentColor : undefined }}
                              >
                                {numLabel}
                              </span>
                              <div className="min-w-0">
                                <h3 className="text-base sm:text-xl font-black font-heading truncate">
                                  {pkg.title}
                                </h3>
                                {!isExpanded && pkg.price && (
                                  <span className="text-xs opacity-65 font-semibold">{pkg.price}</span>
                                )}
                              </div>
                            </div>

                            <span
                              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition"
                              style={{ backgroundColor: accentColor, color: accentInk }}
                            >
                              {isExpanded ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-white/10 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-baseline gap-2">
                                  <span
                                    className="text-2xl sm:text-3xl font-black font-heading"
                                    style={{ color: accentColor }}
                                  >
                                    {pkg.price}
                                  </span>
                                  {pkg.duration && (
                                    <span className="text-xs text-neutral-400 font-medium">
                                      / {pkg.duration}
                                    </span>
                                  )}
                                </div>
                                {pkg.badge && (
                                  <span
                                    className="px-3 py-1 rounded-full text-[10px] font-black uppercase"
                                    style={{ backgroundColor: accentColor, color: accentInk }}
                                  >
                                    {pkg.badge}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                                {pkg.description}
                              </p>

                              {pkg.deliverables && pkg.deliverables.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {pkg.deliverables.map((deliv, dIdx) => (
                                    <span
                                      key={dIdx}
                                      className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                      <span>{deliv}</span>
                                    </span>
                                  ))}
                                </div>
                              )}

                              <div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDirectWhatsApp(
                                      `Hi ${business.name}, I am interested in booking your "${pkg.title}" package (${pkg.price}). Can we discuss scope and schedule?`
                                    )
                                  }
                                  className="px-5 py-3 rounded-xl font-black text-xs sm:text-sm shadow-md transition cursor-pointer inline-flex items-center gap-2 hover:opacity-95"
                                  style={{ backgroundColor: accentColor, color: accentInk }}
                                >
                                  <MessageCircle className="w-4 h-4 fill-current" />
                                  <span>Book on WhatsApp</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    className={`grid gap-4 sm:gap-6 ${
                      (templateId === 'agency' || templateId === 'noir_lime') && servicesList.length >= 2
                        ? 'grid-cols-1 md:grid-cols-3 items-stretch'
                        : '[grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]'
                    }`}
                  >
                    {servicesList.map((pkg) => (
                      <div
                        key={pkg.id}
                        className={`p-5 xs:p-6 sm:p-7 border shadow-xs flex flex-col justify-between space-y-6 relative ${getCardRadiusClass()} ${getCardClass()} ${
                          pkg.popular ? 'ring-2 shadow-lg' : ''
                        }`}
                        style={pkg.popular ? { borderColor: accentColor } : undefined}
                      >
                        {pkg.badge && (
                          <div className="absolute -top-3 right-5">
                            <span
                              className="px-3 py-1 rounded-full text-[10px] font-black shadow-xs uppercase tracking-wider"
                              style={{ backgroundColor: accentColor, color: accentInk }}
                            >
                              {pkg.badge}
                            </span>
                          </div>
                        )}

                        <div className="space-y-3.5">
                          <h3 className="text-lg font-black font-heading">{pkg.title}</h3>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl sm:text-3xl font-black font-heading">
                              {pkg.price}
                            </span>
                            {pkg.duration && (
                              <span className="text-xs opacity-60 font-medium">/ {pkg.duration}</span>
                            )}
                          </div>
                          <p className="text-xs opacity-80 leading-relaxed">{pkg.description}</p>

                          {pkg.deliverables && pkg.deliverables.length > 0 && (
                            <div className="space-y-2.5 pt-3.5 border-t border-slate-200/60 dark:border-slate-800">
                              <span className="text-[11px] font-bold opacity-60 uppercase tracking-wider">
                                What&apos;s Included:
                              </span>
                              <ul className="space-y-2 text-xs">
                                {pkg.deliverables.map((deliv, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                    <span className="opacity-90">{deliv}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleDirectWhatsApp(
                              `Hi ${business.name}, I am interested in booking your "${pkg.title}" package (${pkg.price}). Can we discuss scope and schedule?`
                            )
                          }
                          className="w-full py-3.5 px-4 min-h-[48px] rounded-xl font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] touch-manipulation"
                          style={{ backgroundColor: accentColor, color: accentInk }}
                        >
                          <MessageCircle className="w-4 h-4 fill-current" />
                          <span>Book on WhatsApp</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          }

          // ----------------------------------------------------
          // 6. TESTIMONIALS & REVIEWS BLOCK (Auto-hidden if empty; Carousel for Agency)
          // ----------------------------------------------------
          if (block.type === 'testimonials') {
            if (!hasReviewsContent) return null;

            if (templateId === 'agency') {
              const safeIndex = reviewSlideIdx % testimonials.length;
              const activeReview = testimonials[safeIndex];
              return (
                <section key={block.id} id="reviews" className="space-y-6 scroll-mt-20">
                  <div className="text-center max-w-xl mx-auto space-y-1">
                    <span className="text-xs font-bold opacity-60 uppercase tracking-widest">
                      {block.title || 'Client Proof'}
                    </span>
                    <h2 className="text-xl sm:text-3xl font-black font-heading">
                      Verified Client Reviews
                    </h2>
                  </div>

                  <div className="max-w-3xl mx-auto space-y-4">
                    <div
                      className={`p-6 sm:p-8 border shadow-sm space-y-5 relative ${getCardRadiusClass()} ${getCardClass()}`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-1 text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s <= (activeReview.rating || 5) ? 'fill-current' : 'opacity-30'
                              }`}
                            />
                          ))}
                        </div>
                        {testimonials.length > 1 && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setReviewSlideIdx((prev) =>
                                  prev === 0 ? testimonials.length - 1 : prev - 1
                                )
                              }
                              aria-label="Previous Review"
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                                isDark
                                  ? 'border-slate-700 hover:bg-slate-800'
                                  : 'border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewSlideIdx((prev) => (prev + 1) % testimonials.length)
                              }
                              aria-label="Next Review"
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                                isDark
                                  ? 'border-slate-700 hover:bg-slate-800'
                                  : 'border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-sm sm:text-base italic opacity-90 leading-relaxed">
                        &ldquo;{activeReview.quote}&rdquo;
                      </p>

                      <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200/60 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          {activeReview.clientPhoto ? (
                            <img
                              src={activeReview.clientPhoto}
                              alt={activeReview.clientName}
                              className="w-11 h-11 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div
                              className="w-11 h-11 rounded-full font-black flex items-center justify-center text-sm shrink-0"
                              style={{ backgroundColor: accentColor, color: accentInk }}
                            >
                              {activeReview.clientName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-bold">{activeReview.clientName}</div>
                            {activeReview.clientRole && (
                              <div className="text-xs opacity-60">{activeReview.clientRole}</div>
                            )}
                          </div>
                        </div>

                        {testimonials.length > 1 && (
                          <div className="flex items-center gap-1.5">
                            {testimonials.map((_, dotIdx) => (
                              <button
                                key={dotIdx}
                                type="button"
                                aria-label={`Go to review ${dotIdx + 1}`}
                                onClick={() => setReviewSlideIdx(dotIdx)}
                                className={`h-2 rounded-full transition-all cursor-pointer ${
                                  dotIdx === safeIndex ? 'w-5' : 'w-2 opacity-30 bg-current'
                                }`}
                                style={dotIdx === safeIndex ? { backgroundColor: accentColor } : undefined}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            }

            return (
              <section key={block.id} id="reviews" className="space-y-6 scroll-mt-20">
                <div className="text-center max-w-xl mx-auto space-y-1">
                  <span className="text-xs font-bold opacity-60 uppercase tracking-widest">
                    {block.title || 'Social Proof'}
                  </span>
                  <h2 className="text-xl sm:text-3xl font-black font-heading">
                    Verified Client Reviews
                  </h2>
                </div>

                <div className="grid gap-4 sm:gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
                  {testimonials.map((t) => (
                    <div
                      key={t.id}
                      className={`p-5 xs:p-6 sm:p-7 border shadow-xs space-y-4 ${getCardRadiusClass()} ${getCardClass()}`}
                    >
                      <div className="flex items-center gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${s <= (t.rating || 5) ? 'fill-current' : 'opacity-30'}`}
                          />
                        ))}
                      </div>
                      <p className="text-xs sm:text-sm italic opacity-85 leading-relaxed">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                      <div className="flex items-center gap-3 pt-3 border-t border-slate-200/60 dark:border-slate-800">
                        {t.clientPhoto ? (
                          <img
                            src={t.clientPhoto}
                            alt={t.clientName}
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-full font-black flex items-center justify-center text-xs shrink-0"
                            style={{ backgroundColor: accentColor, color: accentInk }}
                          >
                            {t.clientName.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold">{t.clientName}</div>
                          {t.clientRole && <div className="text-[11px] opacity-60">{t.clientRole}</div>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          // ----------------------------------------------------
          // 7. MEDIA KIT & STATS / BRAND COLLABS BLOCK (Auto-hidden if empty)
          // ----------------------------------------------------
          if (block.type === 'mediakit') {
            if (!hasMediaKitContent) return null;

            return (
              <section key={block.id} id="mediakit" className="space-y-6 scroll-mt-20">
                <div className={`p-4 xs:p-6 sm:p-8 md:p-10 border shadow-xs space-y-8 ${getCardRadiusClass()} ${getCardClass()}`}>
                  <div className="space-y-1 text-center sm:text-left">
                    <span className="text-xs font-bold opacity-60 uppercase tracking-widest">
                      {block.title || 'Audience & Partnerships'}
                    </span>
                    <h2 className="text-xl sm:text-3xl font-black font-heading">
                      Media Kit &amp; Brand Reach
                    </h2>
                    <p className="text-xs sm:text-sm opacity-75">
                      {block.subtitle || 'Verified social footprint, audience demographics and brand collaborations.'}
                    </p>
                  </div>

                  {hasStats && (
                    <div className="grid gap-2.5 xs:gap-3 sm:gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr))]">
                      {platformStats.map((stat) => (
                        <div
                          key={stat.id}
                          className={`p-3.5 xs:p-4 rounded-2xl border text-center space-y-1 ${
                            isDark
                              ? 'bg-slate-800/60 border-slate-700/80'
                              : 'bg-slate-50 border-slate-200/80'
                          }`}
                        >
                          <div className="text-lg sm:text-2xl font-black font-heading" style={{ color: accentColor }}>
                            {stat.count || stat.label || '0'}
                          </div>
                          <div className="text-xs font-bold opacity-80">{stat.platform}</div>
                          {stat.engagementRate && (
                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                              {stat.engagementRate} Engagement
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {hasCollabs && (
                    <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-4">
                      <h3 className="text-xs font-bold opacity-60 uppercase tracking-wider">
                        Brand Collaborations &amp; Clients
                      </h3>
                      <div className="flex flex-wrap items-center gap-3">
                        {brandCollabs.map((collab) => (
                          <div
                            key={collab.id}
                            className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                              isDark
                                ? 'bg-slate-800 border-slate-700'
                                : 'bg-slate-100 border-slate-200'
                            }`}
                          >
                            {collab.logoUrl && (
                              <img src={collab.logoUrl} alt={collab.brandName} className="w-4 h-4 object-cover rounded" />
                            )}
                            <span>{collab.brandName}</span>
                            {collab.description && (
                              <span className="text-[10px] opacity-60 font-normal">({collab.description})</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          // ----------------------------------------------------
          // 8. CONTACT & INQUIRY BLOCK
          // ----------------------------------------------------
          if (block.type === 'contact') {
            return (
              <section key={block.id} id="contact" className="space-y-6 scroll-mt-20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Direct Info Card */}
                  <div
                    className={`p-4 xs:p-6 sm:p-8 border shadow-xs space-y-6 ${getCardRadiusClass()} ${getCardClass()}`}
                  >
                    <div className="space-y-1">
                      <span className="text-xs font-bold opacity-60 uppercase tracking-wider">
                        {block.title || 'Get in Touch'}
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black font-heading">
                        Direct Contact Details
                      </h2>
                    </div>

                    <div className="space-y-4 text-xs sm:text-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-green-500/10 text-green-600 flex items-center justify-center shrink-0">
                          <MessageCircle className="w-4 h-4 fill-current" />
                        </div>
                        <div>
                          <div className="font-bold">WhatsApp Direct</div>
                          <div className="opacity-70">
                            {business.whatsapp || business.phone || 'Available for Chat'}
                          </div>
                        </div>
                      </div>

                      {business.email && (
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                            <Mail className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold">Email</div>
                            <div className="opacity-70">{business.email}</div>
                          </div>
                        </div>
                      )}

                      {locationText && (
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold">Location</div>
                            <div className="opacity-70">{locationText}</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {hasAnySocial && (
                      <div className="pt-4 border-t border-slate-200/60 dark:border-slate-800 space-y-3">
                        <div className="text-xs font-bold opacity-60">Connect on Social</div>
                        {renderSocialIconsRow(false)}
                      </div>
                    )}
                  </div>

                  {/* Inquiry Form */}
                  <div
                    className={`p-4 xs:p-6 sm:p-8 border shadow-xs space-y-5 ${getCardRadiusClass()} ${getCardClass()}`}
                  >
                    <div className="space-y-1">
                      <span className="text-xs font-bold opacity-60 uppercase tracking-wider">
                        Quick Inquiry
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black font-heading">Send a Message</h2>
                    </div>

                    {contactSent ? (
                      <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                        <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto" />
                        <div className="text-sm font-bold text-emerald-600 dark:text-emerald-300">
                          Message Prepared!
                        </div>
                        <p className="text-xs opacity-80">
                          Opening WhatsApp to connect with {business.name}.
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handleSendContactMessage} className="space-y-3.5 text-xs sm:text-sm">
                        <div>
                          <label className="block font-bold opacity-80 mb-1">Your Name</label>
                          <input
                            type="text"
                            required
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder="Your full name"
                            className={`w-full px-3.5 py-3 min-h-[44px] rounded-xl border focus:outline-hidden focus:ring-2 focus:ring-indigo-500 ${
                              isDark
                                ? 'bg-slate-800/80 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block font-bold opacity-80 mb-1">
                            Phone / WhatsApp Number
                          </label>
                          <input
                            type="tel"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            placeholder="Mobile number"
                            className={`w-full px-3.5 py-3 min-h-[44px] rounded-xl border focus:outline-hidden focus:ring-2 focus:ring-indigo-500 ${
                              isDark
                                ? 'bg-slate-800/80 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block font-bold opacity-80 mb-1">
                            Project Requirements / Brief
                          </label>
                          <textarea
                            required
                            rows={3}
                            value={contactMessage}
                            onChange={(e) => setContactMessage(e.target.value)}
                            placeholder="Describe your project goals, timelines, or specific deliverables..."
                            className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-hidden focus:ring-2 focus:ring-indigo-500 resize-none ${
                              isDark
                                ? 'bg-slate-800/80 border-slate-700 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3.5 px-4 min-h-[48px] rounded-xl font-bold text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] touch-manipulation"
                          style={{ backgroundColor: accentColor, color: accentInk }}
                        >
                          <Send className="w-4 h-4" />
                          <span>Send Message on WhatsApp</span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          // ----------------------------------------------------
          // 9. CUSTOM / RICH CONTENT BLOCK
          // ----------------------------------------------------
          if (
            block.type === 'custom' ||
            block.type === 'custom_rich' ||
            block.type === 'custom_rich_text' ||
            block.type === 'custom_cta'
          ) {
            const bodyContent = block.content || block.customContent?.bodyText || '';
            const ctaUrl = block.customContent?.buttonUrl;
            const ctaText = block.customContent?.buttonText;
            const highlightBadge = block.customContent?.badge;
            const imageUrl = block.customContent?.imageUrl;

            if (!bodyContent && !imageUrl && !ctaUrl) return null;

            return (
              <section key={block.id} className="space-y-4">
                <div className={`p-4 xs:p-6 sm:p-10 border shadow-xs space-y-4 ${getCardRadiusClass()} ${getCardClass()}`}>
                  <div className="space-y-1">
                    {highlightBadge && (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 mb-1">
                        {highlightBadge}
                      </span>
                    )}
                    <span className="block text-xs font-bold opacity-60 uppercase tracking-wider">
                      {block.title}
                    </span>
                    {block.subtitle && (
                      <h2 className="text-xl sm:text-2xl font-black font-heading">
                        {block.subtitle}
                      </h2>
                    )}
                  </div>

                  {imageUrl && (
                    <div className="rounded-2xl overflow-hidden max-h-72 w-full">
                      <img src={imageUrl} alt={block.title} className="w-full h-full object-cover" />
                    </div>
                  )}

                  {bodyContent && (
                    <div className="text-xs sm:text-sm opacity-85 leading-relaxed whitespace-pre-line">
                      {bodyContent}
                    </div>
                  )}

                  {ctaUrl && ctaText && (
                    <div className="pt-2">
                      <a
                        href={ctaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-bold text-xs sm:text-sm shadow-xs transition hover:opacity-90 active:scale-[0.99] touch-manipulation"
                        style={{ backgroundColor: accentColor, color: accentInk }}
                      >
                        <span>{ctaText}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          return null;
        })}

        {/* BOTTOM READY TO WORK TOGETHER CONVERSION FOOTER */}
        <section
          className={`p-6 sm:p-10 border shadow-xs text-center space-y-4 ${getCardRadiusClass()} ${getCardClass()}`}
        >
          <h3 className="text-xl sm:text-2xl font-black font-heading">
            Ready to Work Together?
          </h3>
          <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
            Have a project, consulting requirement, or collaboration in mind? Let&apos;s discuss dates and requirements!
          </p>

          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-6 py-3.5 min-h-[48px] rounded-xl text-white font-black text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center gap-2 hover:scale-[1.01] active:scale-[0.99] touch-manipulation"
              style={{ backgroundColor: '#25D366' }}
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              <span>Chat on WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className={`px-5 py-3.5 min-h-[48px] rounded-xl border text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.99] touch-manipulation ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700'
                  : 'bg-white/90 border-slate-200 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Share2 className="w-4 h-4" />
              <span>Share Portfolio</span>
            </button>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="text-center pt-2 pb-6 space-y-1">
          <p className="text-xs opacity-60 font-medium">
            © {new Date().getFullYear()} {business.name} • One Link. Every Portfolio.
          </p>
        </footer>
      </main>

      {/* Share & QR Code Modal */}
      {isShareModalOpen && (
        <PortfolioShareModal
          business={business}
          onClose={() => setIsShareModalOpen(false)}
        />
      )}
    </div>
  );
};

export default StandalonePortfolioView;
