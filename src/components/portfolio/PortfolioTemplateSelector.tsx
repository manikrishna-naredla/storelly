import React, { useState } from 'react';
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
  PortfolioTemplateDefinition,
  normalizePortfolioTemplateId,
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
};

/**
 * Visual Layout Mockup Wireframe Component for each Signature Template Archetype
 */
const TemplateWireframeMockup: React.FC<{ templateId: PortfolioTemplateId; accentHex?: string }> = ({
  templateId,
  accentHex,
}) => {
  const normalized = normalizePortfolioTemplateId(templateId);

  switch (normalized) {
    case 'creator':
      return (
        <div className="w-full h-36 rounded-xl bg-gradient-to-b from-amber-50/90 to-white dark:from-amber-950/30 dark:to-slate-900 border border-amber-200/70 dark:border-slate-800 p-3 flex flex-col justify-between overflow-hidden relative">
          {/* Centered Warm Gradient Hero */}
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
          {/* 2-Col Visual Showcase Grid */}
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <div className="h-11 rounded-lg bg-amber-100/70 dark:bg-slate-800 border border-amber-200/70 dark:border-slate-700" />
            <div className="h-11 rounded-lg bg-orange-100/70 dark:bg-slate-800 border border-orange-200/70 dark:border-slate-700" />
          </div>
        </div>
      );

    case 'designer':
      return (
        <div className="w-full h-36 rounded-xl bg-[#0F172A] border border-slate-800 p-3 flex flex-col justify-between overflow-hidden relative">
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
          {/* Large Editorial Case Study Card */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="col-span-2 h-12 rounded-lg bg-slate-800/90 border border-slate-700 p-1.5 flex items-end">
              <div className="h-1.5 w-14 bg-white/80 rounded-full" />
            </div>
            <div className="h-12 rounded-lg bg-indigo-950/60 border border-indigo-500/30" />
          </div>
        </div>
      );

    case 'developer':
      return (
        <div className="w-full h-36 rounded-xl bg-slate-50 dark:bg-slate-900 border border-indigo-200/70 dark:border-slate-800 p-3 flex flex-col justify-between overflow-hidden relative">
          {/* Split Tech Hero */}
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1 flex-1">
              <div className="text-[10px] font-black font-mono text-indigo-700 dark:text-indigo-300 leading-tight">
                Build. Deploy. Innovate.
              </div>
              <div className="flex flex-wrap gap-1">
                <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[7px] font-bold font-mono">
                  React
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[7px] font-bold font-mono">
                  Next.js
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[7px] font-bold font-mono">
                  Python
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-600/15 border border-indigo-500/30 shrink-0" />
          </div>
          {/* Project Cards with GitHub & Live Demo pills */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="h-5 rounded bg-slate-100 dark:bg-slate-700" />
              <div className="flex gap-1">
                <span className="h-2.5 flex-1 rounded bg-slate-900 dark:bg-white/80" />
                <span className="h-2.5 flex-1 rounded bg-indigo-600" />
              </div>
            </div>
            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="h-5 rounded bg-slate-100 dark:bg-slate-700" />
              <div className="flex gap-1">
                <span className="h-2.5 flex-1 rounded bg-slate-900 dark:bg-white/80" />
                <span className="h-2.5 flex-1 rounded bg-indigo-600" />
              </div>
            </div>
          </div>
        </div>
      );

    case 'agency':
    default:
      return (
        <div className="w-full h-36 rounded-xl bg-[#F4F9F6] dark:bg-slate-900 border border-emerald-200/80 dark:border-slate-800 p-3 flex flex-col justify-between overflow-hidden relative">
          <div className="flex items-center justify-between border-b border-emerald-200/60 dark:border-slate-800 pb-1.5">
            <span className="text-[10px] font-black text-emerald-950 dark:text-white">
              Your Growth Our Mission
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#14532D] text-white text-[7px] font-bold">
              WhatsApp
            </span>
          </div>
          {/* Comparison Pricing Packages */}
          <div className="grid grid-cols-3 gap-1">
            <div className="h-9 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            <div className="h-9 rounded-md bg-white dark:bg-slate-800 border-2 border-[#14532D] dark:border-emerald-500" />
            <div className="h-9 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          {/* Reviews Carousel + Quick Form */}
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
  const [savingTemplateId, setSavingTemplateId] = useState<PortfolioTemplateId | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const normalizedSelected = normalizePortfolioTemplateId(selectedTemplateId);

  const handleApplyTemplate = async (tmpl: PortfolioTemplateDefinition, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // 1. Immediately trigger live preview callback in parent
    onSelectTemplate(tmpl);

    // 2. Persist template + recommended themeConfig cleanly to Firestore
    if (business?.id) {
      setSavingTemplateId(tmpl.id);
      try {
        const updatedSettings: PortfolioSettings = {
          ...business.portfolioSettings,
          templateId: tmpl.id,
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

        setSavedFeedback(`Applied "${tmpl.name}" designer template!`);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase tracking-wider">
              Portfolio Style &amp; Theme
            </span>
            {savedFeedback && (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-xs animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedFeedback}
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white mt-1">
            4 One-Click Portfolio Designer Templates
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pick a signature layout, then fine-tune your accent swatch and typography live.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-indigo-600" />
            <span>Live Interactive Preview</span>
          </div>
        </div>
      </div>

      {/* 4 Signature Designer Template Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PORTFOLIO_LAYOUT_TEMPLATES.map((tmpl) => {
          const isSelected = normalizedSelected === tmpl.id;
          const IconComponent = TEMPLATE_ICONS[tmpl.iconName] || Sparkles;
          const isSaving = savingTemplateId === tmpl.id;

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
                  <Check className="w-3 h-3 stroke-[3]" /> Active Style
                </div>
              )}

              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition shadow-2xs text-white shrink-0"
                    style={{ backgroundColor: tmpl.recommendedPrimaryColor }}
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
                    accentHex={selectedAccentHex || tmpl.recommendedPrimaryColor}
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
                  <span>{isSelected ? 'Applied & Saved' : 'Use Template'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Accent Color Swatches + Font Switcher */}
      {(onSelectAccentSwatch || onSelectFont) && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          {onSelectAccentSwatch && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                <Palette className="w-4 h-4 text-indigo-600" />
                <span>Live Accent Color Swatches</span>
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
                <span>Typography Font Switcher</span>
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
