import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  Layers,
  Plus,
  Search,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { getCanonicalPageBeeUrl } from '../../services/firebaseService';
import { getBusinessLogo, resolvePreviewableHref } from '../../utils/branding';
import { getIntentMetadata } from '../../utils/intentRouting';
import { SafeImage } from '../common/SafeImage';

interface ActivePageSwitcherBarProps {
  business: BusinessProfile;
  userBusinesses: BusinessProfile[];
  onSelectBusiness: (business: BusinessProfile) => void;
  onCreateNewBusiness: () => void;
  onNavigateToPages: () => void;
}

function formatPageTypeLabel(biz: BusinessProfile): string {
  const rawType =
    biz.pageType ||
    biz.specializedTemplate ||
    (Array.isArray(biz.enabledModules) && biz.enabledModules.length > 0
      ? biz.enabledModules[0]
      : undefined) ||
    biz.primaryDestination;

  if (rawType) {
    const intentMeta = getIntentMetadata(rawType);
    if (intentMeta?.shortTag) return intentMeta.shortTag;
    const cleaned = String(rawType).replace(/_/g, ' ').trim();
    if (cleaned) {
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
  }
  return biz.profileType === 'creator' ? 'Creator Page' : 'Storefront';
}

export const ActivePageSwitcherBar: React.FC<ActivePageSwitcherBarProps> = ({
  business,
  userBusinesses,
  onSelectBusiness,
  onCreateNewBusiness,
  onNavigateToPages,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedActive, setCopiedActive] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const nonDeletedPages = useMemo(
    () => (userBusinesses || []).filter((b) => b && b.status !== 'deleted'),
    [userBusinesses]
  );

  const filteredPages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return nonDeletedPages;
    return nonDeletedPages.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.slug || '').toLowerCase().includes(q) ||
        formatPageTypeLabel(b).toLowerCase().includes(q)
    );
  }, [nonDeletedPages, searchTerm]);

  const activeCanonicalUrl = getCanonicalPageBeeUrl(business);
  const activeDisplayHost = activeCanonicalUrl.replace(/^https?:\/\//, '');
  const activeTypeLabel = formatPageTypeLabel(business);
  const isDraft =
    business.status === 'draft' ||
    business.publicProfileStatus === 'draft' ||
    business.isPublished === false;

  const handleCopyActiveUrl = () => {
    navigator.clipboard?.writeText(activeCanonicalUrl);
    setCopiedActive(true);
    window.setTimeout(() => setCopiedActive(false), 1800);
  };

  return (
    <div className="mb-5 bg-white border border-slate-200/90 rounded-2xl px-3.5 py-2.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Left: Active Page Switcher Pill + Unboxed Clean Metadata */}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setIsOpen((prev) => !prev);
              setSearchTerm('');
            }}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-xl bg-[#EDF7F0] hover:bg-[#E1F3E7] border border-[#CFE3D5] text-[#14532D] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 max-w-full"
          >
            <span className="font-mono tracking-tight truncate max-w-[180px] sm:max-w-[240px]">
              /{business.slug || 'page'}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isOpen && (
            <div
              role="listbox"
              aria-label="Switch active page"
              className="absolute left-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="px-2.5 py-2 border-b border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Your Independent Pages ({nonDeletedPages.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigateToPages();
                  }}
                  className="text-[11px] font-semibold text-[#14532D] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Manage All
                </button>
              </div>

              {nonDeletedPages.length > 4 && (
                <div className="px-1.5 pt-2 pb-1">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Filter by name, slug, or type..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    />
                  </div>
                </div>
              )}

              <div className="max-h-64 overflow-y-auto py-1 space-y-1">
                {filteredPages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">
                    No matching pages found.
                  </p>
                ) : (
                  filteredPages.map((page) => {
                    const isSelected = page.id === business.id;
                    const logo = getBusinessLogo(page);
                    const pageUrl = getCanonicalPageBeeUrl(page).replace(/^https?:\/\//, '');
                    const typeLabel = formatPageTypeLabel(page);
                    const pageDraft =
                      page.status === 'draft' ||
                      page.publicProfileStatus === 'draft' ||
                      page.isPublished === false;

                    return (
                      <button
                        key={page.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setIsOpen(false);
                          if (page.id !== business.id) {
                            onSelectBusiness(page);
                          }
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#EDF7F0] border border-[#CFE3D5]'
                            : 'hover:bg-slate-50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center text-[11px] font-bold text-[#14532D]">
                            {logo ? (
                              <SafeImage
                                src={logo}
                                alt={page.name}
                                fallbackType="avatar"
                                loading="lazy"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span>{page.name.slice(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {page.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                              <span className="font-mono text-[#14532D] truncate">
                                {pageUrl}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0">{typeLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0">{pageDraft ? 'Draft' : 'Live'}</span>
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <Check className="w-4 h-4 text-[#14532D] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="pt-2 mt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onCreateNewBusiness();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create New Independent Page</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
          <span className="font-semibold text-slate-900 truncate max-w-[180px] sm:max-w-[240px]">
            {business.name}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="whitespace-nowrap">{activeTypeLabel}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="whitespace-nowrap font-medium text-[#14532D]">
            {isDraft ? 'Draft' : 'Live'}
          </span>
        </div>
      </div>

      {/* Right: Canonical Public Link & Quick Multi-Page Actions */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 min-w-0 max-w-full">
          <Globe className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
          <span className="font-mono text-[11px] truncate max-w-[170px] sm:max-w-[220px]">
            {activeDisplayHost}
          </span>
          <button
            type="button"
            onClick={handleCopyActiveUrl}
            title="Copy page link"
            className="p-1 rounded-md text-slate-500 hover:text-[#14532D] hover:bg-white transition cursor-pointer"
          >
            {copiedActive ? (
              <Check className="w-3.5 h-3.5 text-[#14532D]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => window.open(resolvePreviewableHref(activeCanonicalUrl), '_blank')}
            title="Open live page"
            className="p-1 rounded-md text-slate-500 hover:text-[#14532D] hover:bg-white transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {nonDeletedPages.length > 1 && (
          <button
            type="button"
            onClick={onNavigateToPages}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>All Pages ({nonDeletedPages.length})</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCreateNewBusiness}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Page</span>
        </button>
      </div>
    </div>
  );
};
