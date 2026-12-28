import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Link as LinkIcon,
  Loader2,
  Plus,
  Sparkles,
  Store,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { updateBusinessProfile, getCanonicalPageBeeUrl } from '../../services/firebaseService';
import { toggleWorkspaceTool } from '../../utils/intentRouting';
import {
  buildPublicPageConfigUpdates,
  getPublicModuleOptionsForBusiness,
  resolvePublicPageConfig,
} from '../../utils/publicPageControl';

interface PublicPageModuleControllerProps {
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onOpenAddTools?: () => void;
  compact?: boolean;
}

export const PublicPageModuleController: React.FC<PublicPageModuleControllerProps> = ({
  business,
  onBusinessUpdated,
  onOpenAddTools,
  compact = false,
}) => {
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const moduleOptions = getPublicModuleOptionsForBusiness(business);
  const config = resolvePublicPageConfig(business);
  const hasBioModule = moduleOptions.some((m) => m.id === 'bio');
  const embeddableOptions = moduleOptions.filter((m) => m.canEmbedInBio);
  const selectedBioSet = new Set(config.bioModules || []);
  const cleanPublicUrl = getCanonicalPageBeeUrl(business).replace(/^https?:\/\//, '');

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => {
      setSavedToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const applyConfig = async (
    nextConfig: ReturnType<typeof resolvePublicPageConfig>,
    actionKey: string,
    toastLabel: string
  ) => {
    if (savingKey) return;
    setErrorMsg(null);
    setSavingKey(actionKey);

    const updates = buildPublicPageConfigUpdates(business, nextConfig);
    const optimistic: BusinessProfile = {
      ...business,
      ...updates,
    };
    onBusinessUpdated(optimistic);

    try {
      await updateBusinessProfile(business.id, updates, business);
      showToast(toastLabel);
    } catch (err: any) {
      console.error('Failed to save public page module setting:', err);
      onBusinessUpdated(business);
      setErrorMsg(err?.message || 'Could not save your public page selection. Please try again.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleSelectSingleModule = (moduleId: string, label: string) => {
    applyConfig(
      {
        mode: 'single_module',
        selectedSingleModule: moduleId,
        bioModules: [],
      },
      `single_${moduleId}`,
      `Visitors on ${cleanPublicUrl} now see ONLY ${label}.`
    );
  };

  const handleSwitchToBioMode = () => {
    if (!hasBioModule) return;
    applyConfig(
      {
        mode: 'bio_selected',
        selectedSingleModule: 'bio',
        bioModules: config.bioModules || [],
      },
      'mode_bio',
      `${cleanPublicUrl} now shows your Bio page with only your chosen modules.`
    );
  };

  const handleToggleBioChildModule = (moduleId: string, label: string) => {
    const nextBioModules = selectedBioSet.has(moduleId)
      ? (config.bioModules || []).filter((id) => id !== moduleId)
      : [...(config.bioModules || []), moduleId];

    applyConfig(
      {
        mode: 'bio_selected',
        selectedSingleModule: 'bio',
        bioModules: nextBioModules,
      },
      `bio_${moduleId}`,
      selectedBioSet.has(moduleId)
        ? `${label} hidden from your unified page.`
        : `${label} is now shown on your unified page.`
    );
  };

  const handleSelectAllBioModules = () => {
    const allIds = embeddableOptions.map((m) => m.id);
    applyConfig(
      {
        mode: 'bio_selected',
        selectedSingleModule: 'bio',
        bioModules: allIds,
      },
      'bio_select_all',
      `All ${allIds.length} enabled modules are now stacked on ${cleanPublicUrl}.`
    );
  };

  const handleEnableBioTool = async () => {
    if (savingKey) return;
    setErrorMsg(null);
    setSavingKey('enable_bio');
    const bioEnableUpdates = toggleWorkspaceTool(business, 'bio', true);
    const optimisticAfterTool: BusinessProfile = {
      ...business,
      ...bioEnableUpdates,
    };
    const modeUpdates = buildPublicPageConfigUpdates(optimisticAfterTool, {
      mode: 'bio_selected',
      selectedSingleModule: 'bio',
      bioModules: [],
    });
    const finalUpdates = {
      ...bioEnableUpdates,
      ...modeUpdates,
    };
    onBusinessUpdated({ ...business, ...finalUpdates });

    try {
      await updateBusinessProfile(business.id, finalUpdates, business);
      showToast('Bio Links turned ON and set as your Bio page.');
    } catch (err: any) {
      console.error('Failed to enable Bio Links:', err);
      onBusinessUpdated(business);
      setErrorMsg(err?.message || 'Could not turn on Bio Links right now.');
    } finally {
      setSavingKey(null);
    }
  };

  const activeSingleOpt =
    moduleOptions.find((m) => m.id === config.selectedSingleModule) || moduleOptions[0];

  return (
    <section
      className={`rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4 ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      {/* Header + Single Clean URL summary */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span>Public Link Control</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-mono font-bold">
              {cleanPublicUrl}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black font-heading text-slate-900">
            Public Page Display Mode ({cleanPublicUrl})
          </h3>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Choose whether <strong>{cleanPublicUrl}</strong> displays a <strong>Focused Single-Module Mode</strong> (standalone links like <span className="font-mono">/{business.slug || 'you'}/affiliate</span> and <span className="font-mono">/{business.slug || 'you'}/reviews</span> stay accessible) or a <strong>Unified Multi-Module Page</strong> stacking your enabled modules cleanly.
          </p>
        </div>

        {onOpenAddTools && (
          <button
            type="button"
            onClick={onOpenAddTools}
            className="self-start shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-xs font-bold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add More Tools</span>
          </button>
        )}
      </div>

      {/* Status / Toast / Error */}
      {savedToast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Step 1: Active Workspace Modules Summary */}
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            1. Modules You Enabled in Dashboard ({moduleOptions.length})
          </span>
          <span className="text-[11px] font-semibold text-slate-500">
            Only chosen items below go live publicly
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {moduleOptions.map((mod) => (
            <span
              key={mod.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-2xs"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{mod.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Step 2: 2 Clear Display Mode Choices */}
      <div className="space-y-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          2. Choose How Visitors See {cleanPublicUrl}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {/* OPTION A: ONE SINGLE MODULE ONLY */}
          <div
            className={`p-4 rounded-2xl border-2 transition space-y-3 ${
              config.mode === 'single_module'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                      config.mode === 'single_module'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900">
                    Focused Single-Module Mode
                  </h4>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Visitors opening {cleanPublicUrl} see ONLY the selected primary module below — standalone links like /affiliate, /reviews, and /menu remain accessible.
                </p>
              </div>
              {config.mode === 'single_module' && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                  Active
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {moduleOptions.map((mod) => {
                const isSelectedSingle =
                  config.mode === 'single_module' && config.selectedSingleModule === mod.id;
                const isBusy = savingKey === `single_${mod.id}`;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    disabled={Boolean(savingKey)}
                    onClick={() => handleSelectSingleModule(mod.id, mod.label)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelectedSingle
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-800'
                    }`}
                  >
                    <span className="text-xs font-bold truncate">{mod.label}</span>
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : isSelectedSingle ? (
                      <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* OPTION B: UNIFIED MULTI-MODULE PAGE */}
          <div
            className={`p-4 rounded-2xl border-2 transition space-y-3 ${
              config.mode === 'bio_selected'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                      config.mode === 'bio_selected'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900">
                    Unified Multi-Module Page
                  </h4>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Displays Bio Links plus your selected owner-enabled modules (Store, Affiliate Picks, Reviews, Social Links) stacked cleanly on {cleanPublicUrl}.
                </p>
              </div>
              {config.mode === 'bio_selected' ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                  Active
                </span>
              ) : hasBioModule ? (
                <button
                  type="button"
                  disabled={Boolean(savingKey)}
                  onClick={handleSwitchToBioMode}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                >
                  {savingKey === 'mode_bio' ? 'Switching...' : 'Use This Mode'}
                </button>
              ) : null}
            </div>

            {!hasBioModule ? (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-2.5">
                <p className="text-xs text-slate-600">
                  Turn on <strong>Bio Links</strong> first if you want a Bio page that combines selected modules.
                </p>
                <button
                  type="button"
                  disabled={Boolean(savingKey)}
                  onClick={handleEnableBioTool}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  {savingKey === 'enable_bio' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LinkIcon className="w-3.5 h-3.5" />
                  )}
                  <span>Enable Bio Links Tool</span>
                </button>
              </div>
            ) : embeddableOptions.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Pure Bio Links Only</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  No extra modules are enabled in your workspace yet. Only your Bio links &amp; social buttons appear on {cleanPublicUrl}.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-700">
                    Select which enabled modules stack on {cleanPublicUrl}:
                  </span>
                  {embeddableOptions.length > 1 && selectedBioSet.size < embeddableOptions.length && (
                    <button
                      type="button"
                      disabled={Boolean(savingKey)}
                      onClick={handleSelectAllBioModules}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                    >
                      Select All Enabled
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {embeddableOptions.map((mod) => {
                    const isShownOnBio =
                      config.mode === 'bio_selected' && selectedBioSet.has(mod.id);
                    const isBusy = savingKey === `bio_${mod.id}`;
                    return (
                      <div
                        key={mod.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                          isShownOnBio
                            ? 'border-emerald-300 bg-white shadow-2xs'
                            : 'border-slate-200 bg-white/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {mod.label}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                isShownOnBio
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {isShownOnBio ? 'Shown on Bio' : 'Hidden'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {mod.bioSummary}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isShownOnBio}
                          aria-label={`Show ${mod.label} on Bio page`}
                          disabled={Boolean(savingKey)}
                          onClick={() => handleToggleBioChildModule(mod.id, mod.label)}
                          className="shrink-0 min-h-[36px] flex items-center cursor-pointer disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                          ) : (
                            <span
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                isShownOnBio ? 'bg-emerald-600' : 'bg-slate-300'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                                  isShownOnBio ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Summary Footer */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-600 flex-wrap">
        <div className="flex items-center gap-1.5">
          {config.mode === 'single_module' ? (
            <>
              <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                Live on <strong>{cleanPublicUrl}</strong>: Only{' '}
                <strong>{activeSingleOpt?.label || 'Selected Module'}</strong>
              </span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                Live on <strong>{cleanPublicUrl}</strong>: <strong>Bio Links</strong>
                {selectedBioSet.size > 0
                  ? ` + ${Array.from(selectedBioSet)
                      .map((id) => moduleOptions.find((m) => m.id === id)?.label || id)
                      .join(', ')}`
                  : ' only (other workspace tools stay hidden)'}
              </span>
            </>
          )}
        </div>
        {config.mode === 'bio_selected' &&
          embeddableOptions.length > selectedBioSet.size && (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <EyeOff className="w-3 h-3" />
              <span>
                {embeddableOptions.length - selectedBioSet.size} tool
                {embeddableOptions.length - selectedBioSet.size === 1 ? '' : 's'} hidden from visitors
              </span>
            </span>
          )}
      </div>
    </section>
  );
};
