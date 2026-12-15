import React, { useState, useMemo } from 'react';
import {
  Search,
  Hash,
  X,
  ExternalLink,
  ShoppingBag,
  FileText,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import {
  AffiliateProductItem,
  BioLink,
  BusinessProfile,
  CatalogItem,
} from '../../types';
import { normalizeReelCode } from '../../services/growthModulesService';
import { getWhatsAppCleanNumber } from '../../utils/phoneHelper';
import { SafeImage } from '../common/SafeImage';

export interface ReelSearchResultItem {
  id: string;
  kind: 'product' | 'digital_pdf' | 'biolink' | 'affiliate';
  reelCode?: string;
  title: string;
  subtitle?: string;
  priceLabel?: string;
  image?: string;
  url?: string;
  catalogItem?: CatalogItem;
  bioLink?: BioLink;
  affiliateItem?: AffiliateProductItem;
}

interface ReelCodeSearchBarProps {
  business: BusinessProfile;
  catalogItems?: CatalogItem[];
  bioLinks?: BioLink[];
  affiliateProducts?: AffiliateProductItem[];
  onSelectCatalogItem?: (item: CatalogItem) => void;
  onSelectBioLink?: (link: BioLink) => void;
  variant?: 'storefront' | 'bio';
}

export const ReelCodeSearchBar: React.FC<ReelCodeSearchBarProps> = ({
  business,
  catalogItems = [],
  bioLinks = [],
  affiliateProducts = [],
  onSelectCatalogItem,
  onSelectBioLink,
  variant = 'storefront',
}) => {
  const [query, setQuery] = useState('');

  const allSearchableItems = useMemo<ReelSearchResultItem[]>(() => {
    const list: ReelSearchResultItem[] = [];

    for (const item of catalogItems) {
      if (item.isActive === false) continue;
      const isDigital =
        item.productType === 'digital_file' || Boolean(item.digitalFileUrl);
      const effectivePrice =
        typeof item.salePrice === 'number' && item.salePrice >= 0 && item.salePrice < item.price
          ? item.salePrice
          : item.price;

      list.push({
        id: `cat_${item.id}`,
        kind: isDigital ? 'digital_pdf' : 'product',
        reelCode: normalizeReelCode(item.reelCode),
        title: item.name,
        subtitle: item.shortDescription || item.unit || undefined,
        priceLabel:
          item.isFree || effectivePrice === 0
            ? 'FREE'
            : `${business.currencySymbol || '₹'}${effectivePrice}`,
        image: item.images?.[0],
        catalogItem: item,
      });
    }

    for (const link of bioLinks) {
      if (link.enabled === false) continue;
      list.push({
        id: `bio_${link.id}`,
        kind: 'biolink',
        reelCode: normalizeReelCode(link.reelCode),
        title: link.title,
        subtitle: link.subtitle || link.type,
        url: link.url,
        bioLink: link,
      });
    }

    for (const aff of affiliateProducts) {
      if (aff.status === 'archived') continue;
      list.push({
        id: `aff_${aff.id}`,
        kind: 'affiliate',
        reelCode: normalizeReelCode(aff.reelCode),
        title: aff.title,
        subtitle: aff.description || aff.platform || aff.category,
        priceLabel: aff.priceDisplay,
        image: aff.imageUrl,
        url: aff.affiliateUrl,
        affiliateItem: aff,
      });
    }

    return list;
  }, [catalogItems, bioLinks, affiliateProducts, business.currencySymbol]);

  const sampleReelCodes = useMemo(() => {
    return allSearchableItems
      .filter((i) => i.reelCode)
      .slice(0, 4)
      .map((i) => `#${i.reelCode}`);
  }, [allSearchableItems]);

  const matchedResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const normalizedCodeQuery = normalizeReelCode(trimmed);
    const lowerText = trimmed.toLowerCase();

    const exactCodeMatches: ReelSearchResultItem[] = [];
    const partialMatches: ReelSearchResultItem[] = [];

    for (const item of allSearchableItems) {
      if (item.reelCode && item.reelCode === normalizedCodeQuery) {
        exactCodeMatches.push(item);
      } else if (
        (item.reelCode && item.reelCode.includes(normalizedCodeQuery)) ||
        item.title.toLowerCase().includes(lowerText) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(lowerText))
      ) {
        partialMatches.push(item);
      }
    }

    return [...exactCodeMatches, ...partialMatches].slice(0, 6);
  }, [allSearchableItems, query]);

  if (allSearchableItems.length === 0) return null;

  const waClean = getWhatsAppCleanNumber(business.whatsapp || business.phone || '');

  const handleAction = (res: ReelSearchResultItem) => {
    if (res.catalogItem && onSelectCatalogItem) {
      onSelectCatalogItem(res.catalogItem);
      return;
    }
    if (res.bioLink && onSelectBioLink) {
      onSelectBioLink(res.bioLink);
      return;
    }
    if (res.url) {
      const target = /^https?:\/\//i.test(res.url) ? res.url : `https://${res.url}`;
      window.open(target, '_blank', 'noopener,noreferrer');
      return;
    }
    if (waClean) {
      const msg = encodeURIComponent(
        `Hi ${business.name}, I saw ${res.reelCode ? `Reel Code #${res.reelCode} ` : ''}"${res.title}" on your page and would like to order!`
      );
      window.open(`https://wa.me/${waClean}?text=${msg}`, '_blank', 'noopener,noreferrer');
    }
  };

  const isBio = variant === 'bio';

  return (
    <div
      className={
        isBio
          ? 'w-full mt-5 p-3.5 rounded-2xl bg-white/95 text-slate-900 border border-white/60 shadow-lg backdrop-blur-md space-y-3 text-left'
          : 'rounded-[var(--r20)] bg-[var(--card)] border border-[var(--border)] p-4 sm:p-5 shadow-[var(--shadow-xs)] space-y-3'
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-wider">
            <Hash className="w-3 h-3" /> Reel Finder
          </span>
          <span className="text-xs font-bold text-[var(--t1)]">
            Looking for something from Instagram or YouTube?
          </span>
        </div>

        {sampleReelCodes.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-semibold text-[var(--t3)]">Try:</span>
            {sampleReelCodes.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setQuery(code)}
                className="px-2 py-0.5 rounded-md bg-[var(--g100)] hover:bg-[var(--g200)] text-[var(--g700)] font-mono font-black text-[10px] transition cursor-pointer"
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--g600)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Reel Code (e.g. #12) or item name..."
          className="w-full pl-10 pr-10 py-3 text-xs sm:text-sm font-semibold bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)] focus:bg-white transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--t3)] hover:text-[var(--t1)] hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Instant Surfaced Results */}
      {query.trim() && (
        <div className="space-y-2 pt-1 animate-in fade-in duration-150">
          {matchedResults.length === 0 ? (
            <div className="p-4 rounded-xl bg-[var(--bg)] border border-dashed border-[var(--border)] text-center text-xs text-[var(--t2)]">
              No product, PDF, or link found for <span className="font-bold">"{query}"</span>. Try another Reel Code or keyword.
            </div>
          ) : (
            matchedResults.map((res, idx) => {
              const isExact =
                res.reelCode && res.reelCode === normalizeReelCode(query);
              const ctaLabel =
                res.kind === 'digital_pdf'
                  ? 'Buy PDF'
                  : res.kind === 'product'
                  ? onSelectCatalogItem
                    ? 'Order / View'
                    : 'Order on WhatsApp'
                  : 'Open Link';

              return (
                <div
                  key={res.id}
                  className={`p-3 sm:p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                    isExact || idx === 0
                      ? 'bg-[var(--g50)] border-[var(--g500)] ring-2 ring-[var(--g200)]'
                      : 'bg-[var(--bg)] border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {res.image ? (
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[var(--border)] shrink-0">
                        <SafeImage
                          src={res.image}
                          alt={res.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[var(--g100)] text-[var(--g700)] flex items-center justify-center shrink-0">
                        {res.kind === 'digital_pdf' ? (
                          <FileText className="w-5 h-5" />
                        ) : res.kind === 'product' ? (
                          <ShoppingBag className="w-5 h-5" />
                        ) : (
                          <ExternalLink className="w-5 h-5" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {res.reelCode && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-amber-300 font-mono font-black text-[10px]">
                            #{res.reelCode}
                          </span>
                        )}
                        {isExact && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[var(--g700)] uppercase">
                            <Sparkles className="w-3 h-3" /> Exact Match
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-[var(--t1)] truncate mt-0.5">
                        {res.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--t2)]">
                        {res.priceLabel && (
                          <span className="font-black text-[var(--g700)]">{res.priceLabel}</span>
                        )}
                        {res.subtitle && <span className="truncate">{res.subtitle}</span>}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAction(res)}
                    className="px-3.5 py-2 rounded-xl bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-black text-xs shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition"
                  >
                    {res.kind === 'product' && !onSelectCatalogItem ? (
                      <MessageCircle className="w-3.5 h-3.5" />
                    ) : res.kind === 'digital_pdf' ? (
                      <FileText className="w-3.5 h-3.5" />
                    ) : (
                      <ExternalLink className="w-3.5 h-3.5" />
                    )}
                    <span>{ctaLabel}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
