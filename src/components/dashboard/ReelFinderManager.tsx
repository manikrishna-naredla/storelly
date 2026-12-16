import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Hash,
  Loader2,
  QrCode,
  Save,
  Search,
  ShoppingBag,
  Link2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  AffiliateProductItem,
  BioLink,
  BusinessProfile,
  CatalogItem,
} from '../../types';
import {
  getAffiliateProducts,
  getBioLinks,
  getCatalogItems,
  updateAffiliateProduct,
  updateBioLink,
  updateBusinessProfile,
  updateCatalogItem,
} from '../../services/firebaseService';
import {
  checkReelCodeConflict,
  normalizeReelCode,
} from '../../services/growthModulesService';
import { ModuleQrModal } from '../common/ModuleQrModal';

interface ReelFinderManagerProps {
  business: BusinessProfile;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
}

interface EditableReelEntry {
  id: string;
  kind: 'catalog' | 'biolink' | 'affiliate';
  title: string;
  subtitle?: string;
  currentCode: string;
}

export const ReelFinderManager: React.FC<ReelFinderManagerProps> = ({
  business,
  onBusinessUpdated,
}) => {
  const [isEnabled, setIsEnabled] = useState<boolean>(business.modules?.reel_finder !== false);
  const [isToggling, setIsToggling] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [entries, setEntries] = useState<EditableReelEntry[]>([]);
  const [draftCodes, setDraftCodes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://storelly.in';
  const standaloneUrl = `${origin}/${business.slug}/reels`;

  useEffect(() => {
    setIsEnabled(business.modules?.reel_finder !== false);
  }, [business.modules?.reel_finder]);

  const loadItems = async () => {
    setIsLoading(true);
    try {
      const [catalog, links, affs] = await Promise.all([
        getCatalogItems(business.id).catch(() => [] as CatalogItem[]),
        getBioLinks(business.id).catch(() => [] as BioLink[]),
        getAffiliateProducts(business.id).catch(() => [] as AffiliateProductItem[]),
      ]);

      const merged: EditableReelEntry[] = [
        ...catalog
          .filter((i) => i.isActive !== false)
          .map((item) => ({
            id: item.id,
            kind: 'catalog' as const,
            title: item.name,
            subtitle: item.productType === 'digital_file' ? 'Digital File' : 'Catalog Item',
            currentCode: normalizeReelCode(item.reelCode),
          })),
        ...links
          .filter((l) => l.enabled !== false)
          .map((link) => ({
            id: link.id,
            kind: 'biolink' as const,
            title: link.title,
            subtitle: 'Bio Link',
            currentCode: normalizeReelCode(link.reelCode),
          })),
        ...affs
          .filter((a) => a.status !== 'archived')
          .map((aff) => ({
            id: aff.id,
            kind: 'affiliate' as const,
            title: aff.title,
            subtitle: aff.platform || 'Recommendation',
            currentCode: normalizeReelCode(aff.reelCode),
          })),
      ];

      setEntries(merged);
      const nextDrafts: Record<string, string> = {};
      merged.forEach((e) => {
        nextDrafts[`${e.kind}_${e.id}`] = e.currentCode;
      });
      setDraftCodes(nextDrafts);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [business.id]);

  const handleToggleEnabled = async () => {
    const nextVal = !isEnabled;
    setIsEnabled(nextVal);
    setIsToggling(true);
    try {
      const nextModules = { ...(business.modules || {}), reel_finder: nextVal };
      await updateBusinessProfile(business.id, { modules: nextModules }, business);
      onBusinessUpdated?.({ ...business, modules: nextModules });
      showToast(nextVal ? 'Reel Code Finder is now LIVE!' : 'Reel Code Finder paused.');
    } catch (err: any) {
      setIsEnabled(!nextVal);
      showToast(err?.message || 'Could not update module status.', 'error');
    } finally {
      setIsToggling(false);
    }
  };

  const handleSaveCode = async (entry: EditableReelEntry) => {
    const key = `${entry.kind}_${entry.id}`;
    const normalized = normalizeReelCode(draftCodes[key] || '');
    setSavingId(key);
    try {
      if (normalized) {
        const conflict = await checkReelCodeConflict(business.id, normalized, entry.id);
        if (conflict.conflict) {
          showToast(
            `Code #${normalized} is already assigned to "${conflict.existingTitle}".`,
            'error'
          );
          return;
        }
      }

      if (entry.kind === 'catalog') {
        await updateCatalogItem(business.id, entry.id, { reelCode: normalized || '' });
      } else if (entry.kind === 'biolink') {
        await updateBioLink(entry.id, { reelCode: normalized || '' });
      } else {
        await updateAffiliateProduct(business.id, entry.id, { reelCode: normalized || '' });
      }

      setEntries((prev) =>
        prev.map((item) =>
          item.kind === entry.kind && item.id === entry.id
            ? { ...item, currentCode: normalized }
            : item
        )
      );
      setDraftCodes((prev) => ({ ...prev, [key]: normalized }));
      showToast(normalized ? `Assigned #${normalized} to "${entry.title}"!` : 'Reel code cleared.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save reel code.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const codedCount = useMemo(() => entries.filter((e) => Boolean(e.currentCode)).length, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.currentCode.toLowerCase().includes(q) ||
        (e.subtitle || '').toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#14532D] text-white border-[#166534]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] flex items-center justify-center shrink-0">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                  Reel Code Instant Finder
                </h2>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    isEnabled
                      ? 'bg-[#F6FAF7] text-[#14532D] border-[#14532D]/25'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {isEnabled ? 'ACTIVE' : 'PAUSED'}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-0.5">
                Tell followers &ldquo;Type #12 at our Reel Finder link&rdquo; — works across products, digital downloads, bio links &amp; affiliate picks.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleEnabled}
              disabled={isToggling}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                isEnabled
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  : 'bg-[#14532D] text-white border-[#14532D] hover:bg-[#166534]'
              }`}
            >
              {isEnabled ? 'Pause Module' : 'Activate Module'}
            </button>
            <button
              type="button"
              onClick={() => setIsQrOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#14532D] hover:bg-[#166534] text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              QR &amp; A4 Standee
            </button>
          </div>
        </div>

        {/* Standalone URL Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="font-extrabold text-[#0F172A] shrink-0">Standalone URL:</span>
            <span className="font-mono font-semibold text-[#14532D] truncate">{standaloneUrl}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-500">
              {codedCount} active code{codedCount === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(standaloneUrl);
                setCopiedUrl(true);
                showToast('Reel Finder URL copied!');
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy URL'}
            </button>
            <a
              href={standaloneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#14532D]" />
              Open Live
            </a>
          </div>
        </div>
      </div>

      {/* Inline Reel Code Directory & Assignment Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#0F172A]">
              Assign Short Reel Codes (#12, #45, #KURTA)
            </h3>
            <p className="text-xs text-slate-500">
              Changes go live instantly on /{business.slug}/reels
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items or codes..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 text-center">
            <Loader2 className="w-6 h-6 text-[#14532D] animate-spin mx-auto" />
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 bg-[#F6FAF7] rounded-2xl border border-dashed border-slate-200">
            Add products, bio links, or recommendations first to assign Reel Codes.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredEntries.map((entry) => {
              const key = `${entry.kind}_${entry.id}`;
              const val = draftCodes[key] ?? '';
              const isDirty = normalizeReelCode(val) !== entry.currentCode;
              return (
                <div
                  key={key}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#F6FAF7] border border-[#14532D]/15 text-[#14532D] flex items-center justify-center shrink-0">
                      {entry.kind === 'catalog' ? (
                        <ShoppingBag className="w-4 h-4" />
                      ) : entry.kind === 'biolink' ? (
                        <Link2 className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A] truncate">{entry.title}</p>
                      <p className="text-[11px] text-slate-500">{entry.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="relative w-32">
                      <Hash className="w-3.5 h-3.5 text-[#166534] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={14}
                        value={val}
                        onChange={(e) =>
                          setDraftCodes((prev) => ({
                            ...prev,
                            [key]: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                          }))
                        }
                        placeholder="e.g. 12"
                        className="w-full pl-7 pr-2.5 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveCode(entry)}
                      disabled={savingId === key || !isDirty}
                      className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                        isDirty
                          ? 'bg-[#14532D] hover:bg-[#166534] text-white'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {savingId === key ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ModuleQrModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        title="Reel Code Instant Finder"
        subtitle={`Scan to search Reel Codes & jump straight to products from ${business.name}.`}
        badge="Standalone Reel Finder"
        url={standaloneUrl}
        businessName={business.name}
        logoUrl={business.logo || business.profileImage}
        accentColor="emerald"
      />
    </div>
  );
};
