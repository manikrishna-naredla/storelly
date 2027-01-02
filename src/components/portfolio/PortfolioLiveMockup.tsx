import React, { useState } from 'react';
import {
  Smartphone,
  Monitor,
  ExternalLink,
  Sparkles,
  MessageCircle,
  Briefcase,
  Star,
  MapPin,
  Check,
  Award,
  Instagram,
  Linkedin,
  Github,
  Twitter,
  Globe,
  Youtube,
  GraduationCap,
  Download,
} from 'lucide-react';
import { BrandSocialIcon } from '../common/BrandSocialIcons';
import {
  BusinessProfile,
  PortfolioItem,
  Testimonial,
  PortfolioSettings,
  PortfolioServicePackage,
  PortfolioThemeConfig,
  PortfolioThemeColor,
  PortfolioLayoutMode,
  PortfolioPortraitStyle,
} from '../../types';
import { SafeImage } from '../common/SafeImage';
import { PORTFOLIO_PRESETS, getStarterPortfolioItems } from '../../data/portfolioPresets';
import {
  getBorderRadiusClass,
  getCardStyleClasses,
  getFontFamilyClass,
  getReadableAccentColor,
  getContrastInkColor,
  normalizePortfolioTemplateId,
} from '../../utils/portfolioTheme';
import { normalizeSocialLinksToObject } from '../../utils/profileHelper';

interface PortfolioLiveMockupProps {
  business: BusinessProfile;
  items: PortfolioItem[];
  testimonials: Testimonial[];
  settings: PortfolioSettings;
  services: PortfolioServicePackage[];
  themeConfig: PortfolioThemeConfig;
  themeColor: PortfolioThemeColor;
  layoutMode: PortfolioLayoutMode;
  onOpenItem?: (item: PortfolioItem) => void;
  deviceMode?: 'mobile' | 'desktop';
  onDeviceModeChange?: (mode: 'mobile' | 'desktop') => void;
  onRefresh?: () => void;
}

const PortraitCutoutPreview: React.FC<{
  avatarUrl?: string;
  businessName: string;
  accentColor: string;
  portraitStyle: PortfolioPortraitStyle;
  sizeClass?: string;
}> = ({ avatarUrl, businessName, accentColor, portraitStyle, sizeClass = 'w-14 h-14' }) => {
  const frameClass =
    portraitStyle === 'circle_glow'
      ? 'rounded-full ring-2 ring-white/80'
      : portraitStyle === 'editorial_arch'
      ? 'rounded-t-full rounded-b-xl'
      : portraitStyle === 'blob_cutout'
      ? 'rounded-[42%_58%_60%_40%/48%_40%_60%_52%] ring-2 ring-white'
      : 'rounded-2xl';

  return (
    <div
      className="relative p-1.5 rounded-3xl shrink-0"
      style={{
        background:
          portraitStyle === 'circle_glow'
            ? `radial-gradient(circle, ${accentColor}45 0%, transparent 72%)`
            : `radial-gradient(circle, ${accentColor}28 0%, transparent 72%)`,
      }}
    >
      {portraitStyle === 'blob_cutout' && (
        <div
          className="absolute inset-0 rounded-[40%_60%_65%_35%/50%_40%_60%_50%] opacity-60 scale-105"
          style={{ backgroundColor: '#FBBF24' }}
        />
      )}
      <div className={`relative ${sizeClass} aspect-square overflow-hidden shadow-lg ${frameClass}`}>
        {avatarUrl ? (
          <img src={avatarUrl} alt={businessName} className="w-full h-full object-cover" />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center font-black text-xl"
            style={{ backgroundColor: accentColor, color: getContrastInkColor(accentColor) }}
          >
            {businessName.charAt(0)}
          </div>
        )}
      </div>
    </div>
  );
};

export const PortfolioLiveMockup: React.FC<PortfolioLiveMockupProps> = ({
  business,
  items,
  testimonials,
  settings,
  services,
  themeConfig,
  themeColor,
  onOpenItem,
  deviceMode = 'mobile',
  onDeviceModeChange,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activePreviewSection, setActivePreviewSection] = useState<
    'works' | 'about' | 'journey' | 'services' | 'reviews'
  >('works');

  const professionKey = settings.profession || 'custom';
  const preset = PORTFOLIO_PRESETS[professionKey] || PORTFOLIO_PRESETS.custom;
  const normalizedTemplate = normalizePortfolioTemplateId(settings.templateId);

  const isDark =
    themeConfig.colorMode === 'dark' ||
    normalizedTemplate === 'designer' ||
    normalizedTemplate === 'noir_lime';
  const accentColor = getReadableAccentColor(themeConfig.primaryColor, isDark);
  const accentInk = getContrastInkColor(accentColor);
  const heroAvatar = settings.avatarUrl || business.logo || business.profileImage;
  const portraitStyle: PortfolioPortraitStyle =
    settings.portraitStyle ||
    (normalizedTemplate === 'editorial_amber'
      ? 'editorial_arch'
      : normalizedTemplate === 'playful_studio'
      ? 'blob_cutout'
      : normalizedTemplate === 'noir_lime' || normalizedTemplate === 'creator'
      ? 'circle_glow'
      : 'rounded_frame');

  const baseSocials = normalizeSocialLinksToObject(business.socialLinks, business.socials);
  const social = { ...baseSocials, ...(settings.socialLinks || {}) };
  const hasSocial = Boolean(
    social.instagram || social.youtube || social.linkedin || social.github || social.twitter || social.website
  );

  const effectiveItems: PortfolioItem[] =
    items.length > 0
      ? items.filter((i) => i.isActive !== false)
      : getStarterPortfolioItems(professionKey, business.name, business.id);

  const categoriesFromItems = Array.from(new Set(effectiveItems.map((i) => i.category))).filter(Boolean);
  const customCategories = settings.customCategories || [];
  const presetCategories = preset?.categories || [];
  const allAvailableCategories = Array.from(
    new Set([...presetCategories, ...customCategories, ...categoriesFromItems])
  ).filter((c) => c && c.toLowerCase() !== 'all');

  const filteredItems = effectiveItems.filter((item) => {
    if (selectedCategory === 'all') return true;
    return item.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const professionTitle =
    settings.professionTitle ||
    preset.professionTitle ||
    (settings.profession ? settings.profession.replace('_', ' ').toUpperCase() : 'Creator');

  const locationText = settings.location || '';
  const sloganText = settings.slogan || settings.headline || '';
  const aboutStory =
    settings.aboutStory ||
    preset.aboutStory ||
    business.description ||
    settings.subheadline ||
    preset.subheadline;
  const skillsList = settings.skillsList || preset.skillsList || [];
  const toolsProficiency = settings.toolsProficiency || [];
  const educationList = settings.educationList || [];
  const experienceList = settings.experienceList || [];
  const marqueeItems = settings.marqueeItems || settings.specializations || [];
  const experienceYears = settings.experienceYears || preset.experienceYears || '5+ Years';
  const completedProjects = settings.completedProjectsCount || `${effectiveItems.length}+`;

  const primaryBtnLabel = settings.primaryCtaText || preset.primaryCtaText || 'WhatsApp';
  const secondaryBtnLabel = settings.secondaryCtaText || preset.secondaryCtaText || 'Hire Me';

  const effectiveServices: PortfolioServicePackage[] =
    services.length > 0 ? services : preset.suggestedServices || [];

  const effectiveTestimonials: Testimonial[] =
    testimonials.length > 0
      ? testimonials.filter((t) => t.isActive !== false)
      : [
          {
            id: 'sample_1',
            businessId: business.id,
            clientName: 'Rohit Sharma',
            clientRole: 'Founder, TechScale',
            quote: 'Outstanding work quality and delivered ahead of schedule!',
            rating: 5,
            order: 1,
            isActive: true,
            createdAt: Date.now(),
          },
        ];

  const resolvedCanvasBg =
    normalizedTemplate === 'noir_lime'
      ? '#0A0D0B'
      : normalizedTemplate === 'designer'
      ? '#0F172A'
      : normalizedTemplate === 'editorial_amber'
      ? '#FAF7F2'
      : normalizedTemplate === 'playful_studio'
      ? '#FFFFFF'
      : themeConfig.backgroundColor;

  const getThemeWrapperClass = () => {
    const fontClass = getFontFamilyClass(themeConfig.fontFamily);
    if (isDark) return `text-slate-100 ${fontClass}`;
    switch (themeColor) {
      case 'minimal':
        return `text-[#1A1A1A] ${fontClass}`;
      case 'rose':
        return `text-rose-950 ${fontClass}`;
      case 'emerald':
        return `text-emerald-950 ${fontClass}`;
      case 'amber':
        return `text-amber-950 ${fontClass}`;
      default:
        return `text-slate-900 ${fontClass}`;
    }
  };

  const getCardClass = () => getCardStyleClasses(themeConfig.cardStyle, isDark);
  const getCardRadiusClass = () => getBorderRadiusClass(themeConfig.borderRadius);

  const handleOpenLiveUrl = () => {
    const slug = business.slug || business.id;
    window.open(`/${slug}`, '_blank');
  };

  const isCenteredHero =
    normalizedTemplate === 'creator' || normalizedTemplate === 'editorial_amber';

  return (
    <div className="flex flex-col items-center w-full">
      {/* Top Controls Bar */}
      <div className="w-full flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Live Interactive Preview</span>
          </div>
          <span className="hidden sm:inline-block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Auto-Synced
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onDeviceModeChange && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onDeviceModeChange('mobile')}
                className={`p-1.5 rounded-lg transition text-xs flex items-center gap-1 cursor-pointer ${
                  deviceMode === 'mobile'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Mobile Phone Preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden md:inline text-[11px]">Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => onDeviceModeChange('desktop')}
                className={`p-1.5 rounded-lg transition text-xs flex items-center gap-1 cursor-pointer ${
                  deviceMode === 'desktop'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Desktop / Wide Preview"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden md:inline text-[11px]">Desktop</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleOpenLiveUrl}
            className="p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-indigo-600 hover:border-indigo-300 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
            title="Open Live Portfolio Website in New Tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Open Site</span>
          </button>
        </div>
      </div>

      {/* MOBILE PREVIEW */}
      {deviceMode === 'mobile' ? (
        <div className="w-full max-w-[380px] border-[9px] border-slate-900 dark:border-slate-800 rounded-[2.8rem] overflow-hidden bg-slate-900 shadow-2xl relative h-[720px] ring-4 ring-slate-900/10 flex flex-col transition-all">
          <div className="h-10 bg-slate-950/80 text-white flex items-center justify-between px-6 text-[11px] font-bold shrink-0 relative z-40">
            <span>9:41</span>
            <div className="w-24 h-4 bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-2 shadow-inner" />
            <div className="flex items-center gap-1.5 text-xs opacity-90">
              <span className="text-[10px]">5G</span>
              <div className="w-5 h-2.5 border border-white rounded-xs p-0.5 flex items-center">
                <div className="w-full h-full bg-white rounded-2xs" />
              </div>
            </div>
          </div>

          <div
            className={`px-3.5 py-2 backdrop-blur-md border-b flex items-center justify-between z-30 shrink-0 ${
              isDark ? 'bg-slate-950/95 border-slate-800 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                {heroAvatar ? (
                  <img src={heroAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center font-bold text-[10px]"
                    style={{ backgroundColor: accentColor, color: accentInk }}
                  >
                    {business.name.charAt(0)}
                  </div>
                )}
              </div>
              <span className="font-black text-xs truncate font-heading">{business.name}</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-black text-white bg-[#25D366]">
              WhatsApp
            </span>
          </div>

          <div
            className={`w-full flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3.5 text-left transition-all ${getThemeWrapperClass()}`}
            style={{ backgroundColor: resolvedCanvasBg }}
          >
            {/* HERO CARD */}
            <div
              className={`p-4 border space-y-3 shadow-2xs ${getCardRadiusClass()} ${getCardClass()} ${
                isCenteredHero ? 'text-center' : ''
              } ${isDark ? 'bg-slate-900/90 border-slate-800 text-white' : ''}`}
            >
              {(settings.bannerImage || business.banner || business.coverImage) && (
                <div className="w-full h-24 rounded-2xl overflow-hidden relative shadow-sm">
                  <img
                    src={settings.bannerImage || business.banner || business.coverImage}
                    alt="Cover Banner"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              <div
                className={`flex gap-3 ${
                  isCenteredHero ? 'flex-col items-center text-center' : 'items-center'
                }`}
              >
                <PortraitCutoutPreview
                  avatarUrl={heroAvatar}
                  businessName={business.name}
                  accentColor={accentColor}
                  portraitStyle={portraitStyle}
                  sizeClass="w-16 h-16"
                />

                <div className="min-w-0 flex-1 space-y-1">
                  {settings.heroBadgeText && (
                    <span className="inline-block text-[9px] font-bold uppercase tracking-wider opacity-70">
                      {settings.heroBadgeText}
                    </span>
                  )}
                  <div
                    className={`flex items-center gap-1 flex-wrap ${
                      isCenteredHero ? 'justify-center' : ''
                    }`}
                  >
                    <h2 className="font-black text-sm tracking-tight truncate font-heading">
                      {business.name}
                    </h2>
                    <div className="w-3.5 h-3.5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[8px]">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  </div>
                  <p className="text-[10px] font-bold" style={{ color: accentColor }}>
                    {professionTitle}
                  </p>
                  {locationText && (
                    <p
                      className={`text-[10px] opacity-65 flex items-center gap-1 ${
                        isCenteredHero ? 'justify-center' : ''
                      }`}
                    >
                      <MapPin className="w-2.5 h-2.5 text-red-500" />
                      <span>{locationText}</span>
                    </p>
                  )}
                </div>
              </div>

              {sloganText && (
                <p className="text-[10px] italic font-serif opacity-80 border-t border-slate-100/80 dark:border-slate-800 pt-1.5">
                  &ldquo;{sloganText}&rdquo;
                </p>
              )}

              {settings.ratingText && (
                <div className={`text-[9px] font-bold text-amber-500 ${isCenteredHero ? 'text-center' : ''}`}>
                  ★★★★★ {settings.ratingText}
                </div>
              )}

              {hasSocial && (
                <div className={`flex items-center gap-1.5 flex-wrap ${isCenteredHero ? 'justify-center' : ''}`}>
                  {social.instagram && (
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      <BrandSocialIcon platform="instagram" className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {social.youtube && (
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      <BrandSocialIcon platform="youtube" className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {social.linkedin && (
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      <BrandSocialIcon platform="linkedin" className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {social.github && (
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      <BrandSocialIcon platform="github" className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {social.twitter && (
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      <BrandSocialIcon platform="twitter" className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {social.website && (
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      <BrandSocialIcon platform="website" className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  className="py-2 px-2.5 rounded-lg text-white font-bold text-[10px] flex items-center justify-center gap-1 shadow-xs bg-[#25D366]"
                >
                  <MessageCircle className="w-3 h-3 fill-current" />
                  <span>{primaryBtnLabel}</span>
                </button>
                <button
                  type="button"
                  className="py-2 px-2.5 rounded-lg font-bold text-[10px] flex items-center justify-center gap-1 shadow-xs"
                  style={{ backgroundColor: accentColor, color: accentInk }}
                >
                  <Briefcase className="w-3 h-3" />
                  <span>{secondaryBtnLabel}</span>
                </button>
              </div>
            </div>

            {/* MARQUEE STRIP */}
            {settings.marqueeEnabled !== false && marqueeItems.length > 0 && (
              <div
                className="rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar text-[9px] font-black uppercase tracking-wider"
                style={{
                  backgroundColor: normalizedTemplate === 'editorial_amber' ? '#171717' : accentColor,
                  color: normalizedTemplate === 'editorial_amber' ? '#F59E0B' : accentInk,
                }}
              >
                {marqueeItems.slice(0, 4).map((m, idx) => (
                  <span key={idx} className="shrink-0 flex items-center gap-1.5">
                    <span>{m}</span>
                    {idx < Math.min(3, marqueeItems.length - 1) && <span className="opacity-50">✦</span>}
                  </span>
                ))}
              </div>
            )}

            {/* PREVIEW SECTION TABS */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
              {(['works', 'about', 'journey', 'services', 'reviews'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActivePreviewSection(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize transition shrink-0 cursor-pointer ${
                    activePreviewSection === tab
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs'
                      : 'bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {tab === 'works' ? 'Works' : tab}
                </button>
              ))}
            </div>

            {/* WORKS TAB */}
            {activePreviewSection === 'works' && (
              <div className="space-y-3">
                {allAvailableCategories.length > 0 && (
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className="px-2 py-0.5 rounded-full text-[9px] font-bold transition shrink-0"
                      style={
                        selectedCategory === 'all'
                          ? { backgroundColor: accentColor, color: accentInk }
                          : undefined
                      }
                    >
                      All ({effectiveItems.length})
                    </button>
                    {allAvailableCategories.slice(0, 4).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold transition shrink-0 ${
                          selectedCategory.toLowerCase() === cat.toLowerCase()
                            ? ''
                            : 'bg-slate-200 dark:bg-slate-800 opacity-80'
                        }`}
                        style={
                          selectedCategory.toLowerCase() === cat.toLowerCase()
                            ? { backgroundColor: accentColor, color: accentInk }
                            : undefined
                        }
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5">
                  {filteredItems.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => onOpenItem && onOpenItem(item)}
                      className={`group border overflow-hidden transition hover:shadow-md cursor-pointer ${getCardRadiusClass()} ${getCardClass()}`}
                    >
                      <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                        <SafeImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute top-1.5 left-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-black/70 text-white">
                            {item.category}
                          </span>
                        </div>
                      </div>
                      <div className="p-2.5 space-y-1">
                        <h4 className="font-bold text-xs line-clamp-1 font-heading">{item.title}</h4>
                        <p className="text-[10px] opacity-70 line-clamp-2">{item.description}</p>
                        {item.projectOutcome && (
                          <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 pt-1">
                            <Award className="w-2.5 h-2.5" />
                            <span className="truncate">{item.projectOutcome}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ABOUT TAB */}
            {activePreviewSection === 'about' && (
              <div
                className={`p-3.5 border space-y-3 ${getCardRadiusClass()} ${
                  normalizedTemplate === 'editorial_amber'
                    ? 'bg-[#171717] text-white border-neutral-800'
                    : getCardClass()
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {(settings.aboutAvatarUrl || heroAvatar) && (
                    <img
                      src={settings.aboutAvatarUrl || heroAvatar}
                      alt={business.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div>
                    <h3 className="font-bold text-xs font-heading">Who is {business.name}?</h3>
                    <span className="text-[9px] opacity-70">{professionTitle}</span>
                  </div>
                </div>
                <p className="text-[10px] opacity-85 leading-relaxed whitespace-pre-line">{aboutStory}</p>
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/10 dark:border-slate-800 text-center">
                  <div className="p-1.5 rounded-xl bg-black/10 dark:bg-slate-800">
                    <div className="font-black text-xs">{experienceYears}</div>
                    <div className="text-[8px] opacity-65">Experience</div>
                  </div>
                  <div className="p-1.5 rounded-xl bg-black/10 dark:bg-slate-800">
                    <div className="font-black text-xs">{completedProjects}</div>
                    <div className="text-[8px] opacity-65">Projects</div>
                  </div>
                  <div className="p-1.5 rounded-xl bg-black/10 dark:bg-slate-800">
                    <div className="font-black text-xs">{settings.clientsCount || '18+'}</div>
                    <div className="text-[8px] opacity-65">Clients</div>
                  </div>
                </div>
                {settings.resumeUrl && (
                  <div
                    className="py-1.5 px-3 rounded-lg text-[10px] font-bold inline-flex items-center gap-1"
                    style={{ backgroundColor: accentColor, color: accentInk }}
                  >
                    <Download className="w-3 h-3" />
                    <span>{settings.cvButtonText || 'Download CV'}</span>
                  </div>
                )}
              </div>
            )}

            {/* JOURNEY & TOOLS TAB */}
            {activePreviewSection === 'journey' && (
              <div className="space-y-2.5">
                {toolsProficiency.length > 0 && (
                  <div className={`p-3 border space-y-2 ${getCardRadiusClass()} ${getCardClass()}`}>
                    <div className="text-[10px] font-black uppercase tracking-wider opacity-70 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" style={{ color: accentColor }} />
                      <span>Tools Proficiency</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {toolsProficiency.slice(0, 4).map((tool) => (
                        <div key={tool.id} className="p-2 rounded-lg bg-black/5 dark:bg-slate-800/60 space-y-1">
                          <div className="flex items-center justify-between text-[9px] font-bold">
                            <span className="truncate">{tool.name}</span>
                            <span style={{ color: accentColor }}>{tool.percentage ?? 90}%</span>
                          </div>
                          <div className="h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${tool.percentage ?? 90}%`, backgroundColor: accentColor }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(educationList.length > 0 || experienceList.length > 0) && (
                  <div className={`p-3 border space-y-2 ${getCardRadiusClass()} ${getCardClass()}`}>
                    <div className="text-[10px] font-black uppercase tracking-wider opacity-70 flex items-center gap-1">
                      <GraduationCap className="w-3 h-3" style={{ color: accentColor }} />
                      <span>Academic &amp; Work Journey</span>
                    </div>
                    {[...experienceList, ...educationList].slice(0, 4).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 text-[9px] py-1 border-b last:border-0 border-slate-200/50 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{entry.title}</div>
                          <div className="opacity-65 truncate">{entry.subtitle}</div>
                        </div>
                        <span
                          className="px-1.5 py-0.5 rounded font-mono text-[8px] font-bold shrink-0"
                          style={{ backgroundColor: accentColor, color: accentInk }}
                        >
                          {entry.period}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {toolsProficiency.length === 0 && educationList.length === 0 && experienceList.length === 0 && (
                  <div className={`p-4 border text-center text-[10px] opacity-70 ${getCardRadiusClass()} ${getCardClass()}`}>
                    Add Education, Experience, or Tool Meters in About &amp; Journey / Tools &amp; Skills.
                  </div>
                )}
              </div>
            )}

            {/* SERVICES TAB */}
            {activePreviewSection === 'services' && (
              <div className="space-y-2.5">
                {effectiveServices.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`p-3 border space-y-2 relative ${getCardRadiusClass()} ${getCardClass()}`}
                  >
                    {pkg.badge && (
                      <span
                        className="px-2 py-0.5 rounded text-[8px] font-bold uppercase"
                        style={{ backgroundColor: accentColor, color: accentInk }}
                      >
                        {pkg.badge}
                      </span>
                    )}
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs font-heading">{pkg.title}</h4>
                      <span className="font-black text-xs font-heading">{pkg.price}</span>
                    </div>
                    <p className="text-[10px] opacity-75 leading-relaxed">{pkg.description}</p>
                    <button
                      type="button"
                      className="w-full py-1.5 rounded-lg font-bold text-[10px] flex items-center justify-center gap-1 shadow-xs"
                      style={{ backgroundColor: accentColor, color: accentInk }}
                    >
                      <MessageCircle className="w-3 h-3 fill-current" />
                      <span>Book on WhatsApp</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* REVIEWS TAB */}
            {activePreviewSection === 'reviews' && (
              <div className="space-y-2.5">
                {effectiveTestimonials.map((t) => (
                  <div
                    key={t.id}
                    className={`p-3 border space-y-1.5 ${getCardRadiusClass()} ${getCardClass()}`}
                  >
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${s <= (t.rating || 5) ? 'fill-current' : 'opacity-25'}`}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] italic opacity-85 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                    <div className="text-[10px] font-bold pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span>{t.clientName}</span>
                      <span className="text-[9px] opacity-60">{t.clientRole}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* DESKTOP PREVIEW */
        <div className="w-full border-4 border-slate-800 rounded-3xl overflow-hidden bg-slate-900 shadow-2xl relative h-[720px] flex flex-col transition-all">
          <div className="h-9 bg-slate-950 text-slate-400 flex items-center justify-between px-4 text-xs font-mono shrink-0 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <div className="px-4 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 truncate max-w-xs">
              https://pagebee.in/{business.slug || business.id}
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-[10px] text-emerald-400 font-bold font-sans">Live Preview</span>
            </div>
          </div>

          <div
            className={`w-full flex-1 overflow-y-auto no-scrollbar p-6 space-y-5 text-left transition-all ${getThemeWrapperClass()}`}
            style={{ backgroundColor: resolvedCanvasBg }}
          >
            {/* Desktop Hero */}
            <div
              className={`p-6 border space-y-4 shadow-xs ${getCardRadiusClass()} ${getCardClass()} ${
                isCenteredHero ? 'text-center' : ''
              } ${isDark ? 'bg-slate-900/90 border-slate-800 text-white' : ''}`}
            >
              {(settings.bannerImage || business.banner || business.coverImage) && (
                <div className="w-full h-36 rounded-3xl overflow-hidden relative shadow-sm">
                  <img
                    src={settings.bannerImage || business.banner || business.coverImage}
                    alt="Cover Banner"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              <div
                className={`flex gap-4 ${
                  isCenteredHero ? 'flex-col items-center text-center' : 'items-center justify-between'
                }`}
              >
                <div className={`flex gap-4 ${isCenteredHero ? 'flex-col items-center' : 'items-center'}`}>
                  <PortraitCutoutPreview
                    avatarUrl={heroAvatar}
                    businessName={business.name}
                    accentColor={accentColor}
                    portraitStyle={portraitStyle}
                    sizeClass="w-20 h-20"
                  />
                  <div>
                    <div className={`flex items-center gap-2 ${isCenteredHero ? 'justify-center' : ''}`}>
                      <h2 className="font-black text-xl font-heading">{business.name}</h2>
                      <div className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px]">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                    <div
                      className={`flex items-center gap-2 text-xs font-bold opacity-85 mt-0.5 flex-wrap ${
                        isCenteredHero ? 'justify-center' : ''
                      }`}
                    >
                      <span
                        className="px-2.5 py-0.5 rounded-full"
                        style={{ backgroundColor: accentColor, color: accentInk }}
                      >
                        {professionTitle}
                      </span>
                      {locationText && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-red-500" />
                          <span>{locationText}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    className="py-2 px-3.5 rounded-xl text-white font-black text-xs flex items-center gap-1.5 shadow-xs bg-[#25D366]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 fill-current" />
                    <span>{primaryBtnLabel}</span>
                  </button>
                  <button
                    type="button"
                    className="py-2 px-3.5 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-xs"
                    style={{ backgroundColor: accentColor, color: accentInk }}
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>{secondaryBtnLabel}</span>
                  </button>
                </div>
              </div>

              {sloganText && <p className="text-xs italic font-serif opacity-80">&ldquo;{sloganText}&rdquo;</p>}
            </div>

            {settings.marqueeEnabled !== false && marqueeItems.length > 0 && (
              <div
                className="rounded-xl px-4 py-2 flex items-center justify-around gap-3 text-[11px] font-black uppercase tracking-wider"
                style={{
                  backgroundColor: normalizedTemplate === 'editorial_amber' ? '#171717' : accentColor,
                  color: normalizedTemplate === 'editorial_amber' ? '#F59E0B' : accentInk,
                }}
              >
                {marqueeItems.slice(0, 5).map((m, idx) => (
                  <span key={idx}>{m}</span>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <h3 className="font-black text-base font-heading">Featured Works &amp; Case Studies</h3>
              <div className="grid grid-cols-2 gap-4">
                {filteredItems.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onOpenItem && onOpenItem(item)}
                    className={`group border overflow-hidden transition hover:shadow-lg cursor-pointer flex flex-col justify-between ${getCardRadiusClass()} ${getCardClass()}`}
                  >
                    <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                      <SafeImage
                        src={item.coverImage}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <h4 className="font-bold text-xs font-heading line-clamp-1">{item.title}</h4>
                      <p className="text-[11px] opacity-75 line-clamp-2">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
