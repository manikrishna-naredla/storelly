import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  PenTool,
  Code2,
  Briefcase,
  Check,
  Eye,
  Save,
  CheckCircle2,
  Palette,
  Type,
  Terminal,
  Layers,
  Feather,
  Camera,
  Award,
  Search,
} from 'lucide-react';
import {
  PortfolioTemplateId,
  BusinessProfile,
  PortfolioSettings,
  PortfolioFontStyle,
} from '../../types';
import {
  PORTFOLIO_LAYOUT_TEMPLATES,
  PORTFOLIO_ACCENT_SWATCHES,
  PORTFOLIO_FONT_OPTIONS,
  PORTFOLIO_TEMPLATE_CATEGORY_TABS,
  PortfolioTemplateCategory,
  PortfolioTemplateDefinition,
  normalizePortfolioTemplateId,
  getContrastInkColor,
} from '../../utils/portfolioTheme';
import { updateBusinessProfile, updatePortfolioSettings } from '../../services/firebaseService';

interface PortfolioTemplateSelectorProps {
  selectedTemplateId: PortfolioTemplateId;
  onSelectTemplate: (template: PortfolioTemplateDefinition | PortfolioTemplateId) => void;
  business?: BusinessProfile;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
  selectedAccentHex?: string;
  onSelectAccentSwatch?: (swatch: (typeof PORTFOLIO_ACCENT_SWATCHES)[number]) => void;
  selectedFont?: PortfolioFontStyle;
  onSelectFont?: (font: PortfolioFontStyle) => void;
}

const TEMPLATE_ICONS: Record<string, React.ElementType> = {
  Sparkles,
  PenTool,
  Code2,
  Briefcase,
  Terminal,
  Layers,
  Feather,
  Camera,
  Award,
};

/**
 * Rich miniature layout wireframe preview for all 10 Signature Template Archetypes.
 */
const TemplateWireframeMockup: React.FC<{ templateId: PortfolioTemplateId; accentHex?: string }> = ({
  templateId,
  accentHex,
}) => {
  const normalized = normalizePortfolioTemplateId(templateId);

  switch (normalized) {
    case 'editorial_amber': {
      const amber = accentHex || '#F59E0B';
      return (
        <div className="w-full h-40 rounded-xl bg-[#FAF7F2] border border-amber-200/80 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between text-[7px] font-bold text-neutral-700">
            <span className="font-black">Studio.</span>
            <span className="px-1.5 py-0.5 rounded-full bg-neutral-900 text-amber-300">★ 4.9</span>
          </div>
          {/* Centered headline + Arch Portrait */}
          <div className="flex flex-col items-center text-center gap-1">
            <div className="text-[10px] font-black text-neutral-900 leading-none">
              I&apos;m <span style={{ color: amber }}>Creative Lead</span>
            </div>
            <div
              className="w-11 h-12 rounded-t-full rounded-b-lg border-2 border-neutral-900/10 flex items-center justify-center shadow-xs"
              style={{ backgroundColor: amber }}
            >
              <div className="w-5 h-5 rounded-full bg-neutral-900/20" />
            </div>
          </div>
          {/* Dark ticker + Accordion Preview */}
          <div className="space-y-1">
            <div className="h-3 rounded bg-neutral-900 px-2 flex items-center justify-between text-[6px] font-bold text-amber-400">
              <span>UI/UX</span>
              <span>✦</span>
              <span>Brand</span>
              <span>✦</span>
              <span>Web</span>
            </div>
            <div className="h-4 rounded bg-neutral-900/90 px-2 flex items-center justify-between text-[6px] text-white">
              <span className="font-bold">01. Design Systems</span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            </div>
          </div>
        </div>
      );
    }

    case 'noir_lime': {
      const lime = accentHex || '#22C55E';
      return (
        <div className="w-full h-40 rounded-xl bg-[#0A0D0B] border border-emerald-500/30 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="space-y-1 flex-1">
              <div className="text-[9px] font-black text-white leading-tight">
                I&apos;m <span style={{ color: lime }}>Product Lead</span>
              </div>
              <div className="h-1 w-16 bg-white/20 rounded-full" />
              <div className="flex gap-1 pt-0.5">
                <span
                  className="px-1.5 py-0.5 rounded text-[6px] font-black"
                  style={{ backgroundColor: lime, color: getContrastInkColor(lime) }}
                >
                  Hire Me
                </span>
                <span className="px-1.5 py-0.5 rounded border border-white/20 text-[6px] text-white/80">
                  CV
                </span>
              </div>
            </div>
            {/* Circular Glowing Halo Portrait */}
            <div
              className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center shadow-md ring-2 ring-white/10"
              style={{ backgroundColor: lime }}
            >
              <div className="w-6 h-6 rounded-full bg-[#0A0D0B]/30" />
            </div>
          </div>
          {/* Lime Marquee + Tools Bento */}
          <div
            className="h-3 rounded px-2 flex items-center justify-between text-[6px] font-black uppercase"
            style={{ backgroundColor: lime, color: getContrastInkColor(lime) }}
          >
            <span>Figma</span>
            <span>React</span>
            <span>Systems</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-7 rounded-md bg-[#121714] border border-white/10 p-1 flex flex-col justify-between">
              <div className="w-3 h-1 rounded bg-emerald-400" />
              <div className="h-1 w-full bg-white/10 rounded" />
            </div>
            <div className="h-7 rounded-md bg-[#121714] border border-white/10 p-1 flex flex-col justify-between">
              <div className="w-3 h-1 rounded bg-emerald-400" />
              <div className="h-1 w-full bg-white/10 rounded" />
            </div>
            <div className="h-7 rounded-md bg-[#121714] border border-emerald-500/40 p-1 flex flex-col justify-between">
              <div className="w-3 h-1 rounded bg-emerald-400" />
              <div className="h-1 w-full bg-white/10 rounded" />
            </div>
          </div>
        </div>
      );
    }

    case 'playful_studio': {
      const coral = accentHex || '#FF6B35';
      return (
        <div className="w-full h-40 rounded-xl bg-white border border-orange-200/80 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="space-y-1 flex-1">
              <div className="text-[10px] font-black text-slate-900 leading-tight">
                Bold <span style={{ color: coral }}>Studio</span>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-0.5">
                <div className="h-1 w-12 bg-slate-400 rounded" />
                <div className="h-1 w-9 bg-slate-300 rounded" />
              </div>
            </div>
            {/* Organic Two-Tone Splash Cutout */}
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <div className="absolute inset-0 rounded-[40%_60%_65%_35%/50%_40%_60%_50%] bg-amber-300/80 rotate-12" />
              <div className="absolute inset-1 rounded-[55%_45%_35%_65%/45%_55%_45%_55%] bg-sky-500/80 -rotate-6" />
              <div
                className="relative w-9 h-9 rounded-2xl border-2 border-white shadow-sm"
                style={{ backgroundColor: coral }}
              />
            </div>
          </div>
          {/* Bottom Ring KPI Counters */}
          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-100">
            <div className="flex items-center gap-1">
              <span className="w-5 h-5 rounded-full border-2 border-amber-400 text-[6px] font-black flex items-center justify-center">
                1.7k
              </span>
              <span className="h-1 w-6 bg-slate-200 rounded" />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-5 h-5 rounded-full border-2 border-sky-400 text-[6px] font-black flex items-center justify-center">
                6+
              </span>
              <span className="h-1 w-6 bg-slate-200 rounded" />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-5 h-5 rounded-full border-2 border-orange-500 text-[6px] font-black flex items-center justify-center">
                4.9
              </span>
              <span className="h-1 w-6 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      );
    }

    case 'creator':
      return (
        <div className="w-full h-40 rounded-xl bg-gradient-to-b from-amber-50/90 to-white dark:from-amber-950/30 dark:to-slate-900 border border-amber-200/70 dark:border-slate-800 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex flex-col items-center text-center gap-1.5">
            <div
              className="w-9 h-9 rounded-full shadow-md flex items-center justify-center text-[10px] font-black text-white ring-4 ring-amber-400/20"
              style={{ backgroundColor: accentHex || '#D97706' }}
            >
              C
            </div>
            <div className="text-[10px] font-black text-slate-900 dark:text-white tracking-tight">
              Create. Inspire. Grow.
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-200 dark:bg-amber-800" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-200 dark:bg-amber-800" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-200 dark:bg-amber-800" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <div className="h-12 rounded-lg bg-amber-100/70 dark:bg-slate-800 border border-amber-200/70 dark:border-slate-700" />
            <div className="h-12 rounded-lg bg-orange-100/70 dark:bg-slate-800 border border-orange-200/70 dark:border-slate-700" />
          </div>
        </div>
      );

    case 'designer':
      return (
        <div className="w-full h-40 rounded-xl bg-[#0F172A] border border-slate-800 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between">
            <span className="text-[8px] font-bold uppercase tracking-widest text-slate-400">
              Editorial Dark
            </span>
            <span className="w-2 h-2 rounded-full bg-indigo-400" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-black text-white tracking-tight leading-none">
              Design Beyond Limits
            </div>
            <div className="h-1 w-24 bg-slate-700 rounded-full" />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="col-span-2 h-14 rounded-lg bg-slate-800/90 border border-slate-700 p-1.5 flex items-end">
              <div className="h-1.5 w-14 bg-white/80 rounded-full" />
            </div>
            <div className="h-14 rounded-lg bg-indigo-950/60 border border-indigo-500/30" />
          </div>
        </div>
      );

    case 'developer':
      return (
        <div className="w-full h-40 rounded-xl bg-slate-50 dark:bg-slate-900 border border-indigo-200/70 dark:border-slate-800 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1 flex-1">
              <div className="text-[10px] font-black font-mono text-indigo-700 dark:text-indigo-300 leading-tight">
                Build. Deploy. Scale.
              </div>
              <div className="flex flex-wrap gap-1">
                <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[7px] font-bold font-mono">
                  React
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[7px] font-bold font-mono">
                  Next.js
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[7px] font-bold font-mono">
                  TS
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-600/15 border border-indigo-500/30 shrink-0" />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="h-6 rounded bg-slate-100 dark:bg-slate-700" />
              <div className="flex gap-1">
                <span className="h-2.5 flex-1 rounded bg-slate-900 dark:bg-white/80" />
                <span className="h-2.5 flex-1 rounded bg-indigo-600" />
              </div>
            </div>
            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="h-6 rounded bg-slate-100 dark:bg-slate-700" />
              <div className="flex gap-1">
                <span className="h-2.5 flex-1 rounded bg-slate-900 dark:bg-white/80" />
                <span className="h-2.5 flex-1 rounded bg-indigo-600" />
              </div>
            </div>
          </div>
        </div>
      );

    case 'swiss_minimal':
      return (
        <div className="w-full h-40 rounded-xl bg-[#F9F9F8] border border-zinc-300 p-2.5 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-300 pb-1">
            <span className="font-serif italic text-[9px] font-bold text-zinc-900">Monograph</span>
            <span className="text-[7px] font-mono uppercase text-zinc-500">Issue 01</span>
          </div>
          <div className="space-y-1 py-1">
            <div className="font-serif text-xs font-black text-zinc-900 leading-none">
              Clarity &amp; Substance.
            </div>
            <div className="h-1 w-24 bg-zinc-400 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-zinc-300 pt-1.5">
            <div className="h-10 border border-zinc-300 bg-white p-1.5 space-y-1">
              <div className="h-1 w-8 bg-zinc-800" />
              <div className="h-1 w-12 bg-zinc-300" />
            </div>
            <div className="h-10 border border-zinc-300 bg-white p-1.5 space-y-1">
              <div className="h-1 w-10 bg-zinc-800" />
              <div className="h-1 w-12 bg-zinc-300" />
            </div>
          </div>
        </div>
      );

    case 'photo_editorial':
      return (
        <div className="w-full h-40 rounded-xl bg-white border border-slate-200 p-2.5 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-900">
              Visual Archive
            </span>
            <span className="text-[7px] font-semibold text-blue-600">Book Shoot</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 flex-1 mt-1.5">
            <div className="col-span-2 rounded-lg bg-slate-900/90 border border-slate-200 flex items-end p-1.5">
              <div className="h-1 w-12 bg-white/80 rounded-full" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex-1 rounded-lg bg-slate-100 border border-slate-200" />
              <div className="flex-1 rounded-lg bg-blue-50 border border-blue-200" />
            </div>
          </div>
        </div>
      );

    case 'coach_authority':
      return (
        <div className="w-full h-40 rounded-xl bg-[#F0FDF4] border border-emerald-200 p-2.5 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-[10px] flex items-center justify-center ring-2 ring-emerald-200">
              M
            </div>
            <div className="space-y-0.5">
              <div className="text-[9px] font-black text-emerald-950">Clarity &amp; Results</div>
              <div className="text-[7px] font-bold text-emerald-700">1:1 Executive Mentor</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-9 rounded-lg bg-white border border-emerald-200 p-1.5 flex flex-col justify-between">
              <div className="text-[7px] font-black text-emerald-700">450+ Clients</div>
              <div className="h-1 w-10 bg-emerald-200 rounded" />
            </div>
            <div className="h-9 rounded-lg bg-emerald-700 text-white p-1.5 flex flex-col justify-between">
              <div className="text-[7px] font-black">1:1 Session</div>
              <div className="h-1 w-8 bg-emerald-300 rounded" />
            </div>
          </div>
          <div className="h-5 rounded-md bg-white border border-emerald-200 px-2 flex items-center justify-between text-[7px] font-bold text-emerald-800">
            <span>Credentials &amp; Journey</span>
            <span>★★★★★</span>
          </div>
        </div>
      );

    case 'agency':
    default:
      return (
        <div className="w-full h-40 rounded-xl bg-[#F4F9F6] dark:bg-slate-900 border border-emerald-200/80 dark:border-slate-800 p-2.5 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between border-b border-emerald-200/60 dark:border-slate-800 pb-1.5">
            <span className="text-[10px] font-black text-emerald-950 dark:text-white">
              Your Growth Our Mission
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#14532D] text-white text-[7px] font-bold">
              WhatsApp
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            <div className="h-10 rounded-md bg-white dark:bg-slate-800 border-2 border-[#14532D] dark:border-emerald-500" />
            <div className="h-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          <div className="h-6 rounded-lg bg-white dark:bg-slate-800 border border-emerald-200/70 dark:border-slate-700 px-2 flex items-center justify-between">
            <div className="text-[8px] font-bold text-amber-500">★★★★★ Reviews</div>
            <div className="h-3 w-10 rounded bg-[#14532D]/90" />
          </div>
        </div>
      );
  }
};

export const PortfolioTemplateSelector: React.FC<PortfolioTemplateSelectorProps> = ({
  selectedTemplateId,
  onSelectTemplate,
  business,
  onBusinessUpdated,
  selectedAccentHex,
  onSelectAccentSwatch,
  selectedFont,
  onSelectFont,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PortfolioTemplateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [savingTemplateId, setSavingTemplateId] = useState<PortfolioTemplateId | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const normalizedSelected = normalizePortfolioTemplateId(selectedTemplateId);

  const filteredTemplates = useMemo(() => {
    return PORTFOLIO_LAYOUT_TEMPLATES.filter((tmpl) => {
      const matchesCat =
        selectedCategory === 'all' || tmpl.categories.includes(selectedCategory);
      if (!matchesCat) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        tmpl.name.toLowerCase().includes(q) ||
        tmpl.tagline.toLowerCase().includes(q) ||
        tmpl.description.toLowerCase().includes(q) ||
        tmpl.badge.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const handleApplyTemplate = async (tmpl: PortfolioTemplateDefinition, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    onSelectTemplate(tmpl);

    if (business?.id) {
      setSavingTemplateId(tmpl.id);
      try {
        const updatedSettings: PortfolioSettings = {
          ...business.portfolioSettings,
          templateId: tmpl.id,
          portraitStyle: tmpl.recommendedPortraitStyle,
          themeColor: tmpl.recommendedTheme,
          fontStyle: tmpl.recommendedFont,
          themeConfig: {
            ...business.portfolioSettings?.themeConfig,
            primaryColor: tmpl.recommendedPrimaryColor,
            backgroundColor: tmpl.recommendedBgColor,
            fontFamily: tmpl.recommendedFont,
            cardStyle: tmpl.recommendedCardStyle,
            colorMode: tmpl.recommendedColorMode,
          },
        };

        await updateBusinessProfile(business.id, {
          template: tmpl.id,
          portfolioSettings: updatedSettings,
        });

        await updatePortfolioSettings(business.id, updatedSettings);

        if (onBusinessUpdated) {
          onBusinessUpdated({
            ...business,
            template: tmpl.id,
            portfolioSettings: updatedSettings,
          });
        }

        setSavedFeedback(`Applied "${tmpl.name}" template!`);
        setTimeout(() => setSavedFeedback(null), 3000);
      } catch (err) {
        console.error('Error saving template to Firestore:', err);
      } finally {
        setSavingTemplateId(null);
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase tracking-wider">
              {PORTFOLIO_LAYOUT_TEMPLATES.length} Pro Designer Templates
            </span>
            {savedFeedback && (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-xs animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedFeedback}
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white mt-1">
            Role-Filterable Portfolio Templates
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Filter by profession or aesthetic — switches layout, portrait framing, typography, and colors in one click.
          </p>
        </div>

        <div className="relative w-full sm:w-52 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter style or role..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {PORTFOLIO_TEMPLATE_CATEGORY_TABS.map((cat) => {
          const isActive = selectedCategory === cat.id;
          const count =
            cat.id === 'all'
              ? PORTFOLIO_LAYOUT_TEMPLATES.length
              : PORTFOLIO_LAYOUT_TEMPLATES.filter((t) =>
                  (t.categories as string[]).includes(cat.id)
                ).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isActive
                    ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Signature Template Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            No templates matched &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            Show All Templates
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTemplates.map((tmpl) => {
            const isSelected = normalizedSelected === tmpl.id;
            const IconComponent = TEMPLATE_ICONS[tmpl.iconName] || Sparkles;
            const isSaving = savingTemplateId === tmpl.id;
            const iconInk = getContrastInkColor(tmpl.recommendedPrimaryColor);

            return (
              <div
                key={tmpl.id}
                onClick={() => onSelectTemplate(tmpl)}
                className={`relative rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between overflow-hidden group hover:shadow-lg ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/30 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl shadow-xs flex items-center gap-1 z-10">
                    <Check className="w-3 h-3 stroke-[3]" /> Active
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition shadow-2xs shrink-0"
                      style={{
                        backgroundColor: tmpl.recommendedPrimaryColor,
                        color: iconInk,
                      }}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 pr-16">
                      <h4 className="font-black text-sm text-slate-900 dark:text-white truncate">
                        {tmpl.name}
                      </h4>
                      <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate block">
                        &ldquo;{tmpl.tagline}&rdquo;
                      </span>
                    </div>
                  </div>

                  <div className="mb-3.5">
                    <TemplateWireframeMockup
                      templateId={tmpl.id}
                      accentHex={isSelected ? selectedAccentHex : tmpl.recommendedPrimaryColor}
                    />
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                    {tmpl.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                    {tmpl.badge}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => handleApplyTemplate(tmpl, e)}
                    disabled={isSaving}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600'
                    }`}
                  >
                    {isSaving ? (
                      <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    ) : isSelected ? (
                      <Save className="w-3 h-3" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                    <span>{isSelected ? 'Applied & Saved' : 'Apply Template'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Accent Color Swatches + Font Switcher */}
      {(onSelectAccentSwatch || onSelectFont) && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          {onSelectAccentSwatch && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                <Palette className="w-4 h-4 text-indigo-600" />
                <span>Curated Color Swatches</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PORTFOLIO_ACCENT_SWATCHES.map((swatch) => {
                  const isActive =
                    selectedAccentHex?.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => onSelectAccentSwatch(swatch)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                        isActive
                          ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-lg shrink-0 border border-black/10 shadow-2xs"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {swatch.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {swatch.hex}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {onSelectFont && (
            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                <Type className="w-4 h-4 text-indigo-600" />
                <span>Typography Switcher</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PORTFOLIO_FONT_OPTIONS.map((font) => {
                  const isActive = selectedFont === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onSelectFont(font.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className={`text-xs font-bold text-slate-900 dark:text-white ${font.fontClass}`}>
                        {font.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {font.sample}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PortfolioTemplateSelector;
