import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ListOrdered,
  Loader2,
  MapPin,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import { BusinessProfile, RateCardItem } from '../../types';
import { buildWhatsAppLink } from '../../services/counterModulesService';
import { listRateCardItems } from '../../services/standaloneModulesService';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';
import { PublicHeaderActionBar } from '../common/PublicHeaderActionBar';
import { PublicModuleHeroBanner } from '../common/PublicModuleHeroBanner';

interface StandaloneRateCardViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

export const StandaloneRateCardView: React.FC<StandaloneRateCardViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  const [items, setItems] = useState<RateCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('all');

  const currency = business.currencySymbol || '₹';
  const themeTokens = resolveModuleThemeTokens(business);

  useEffect(() => {
    document.title = `Rate Card & Price List — ${business.name}`;
    let mounted = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const list = await listRateCardItems(business.id, true);
        if (mounted) {
          setItems(list.filter((i) => i.isAvailable !== false));
        }
      } catch (err) {
        console.error('Failed to load rate card:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [business.id, business.name]);

  const sectionNames = useMemo(
    () => Array.from(new Set(items.map((i) => i.section || 'General'))),
    [items]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, RateCardItem[]>();

    items.forEach((item) => {
      const sec = item.section || 'General';
      if (selectedSection !== 'all' && sec !== selectedSection) return;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !sec.toLowerCase().includes(q) &&
        !(item.durationOrNote || '').toLowerCase().includes(q)
      ) {
        return;
      }
      if (!map.has(sec)) map.set(sec, []);
      map.get(sec)!.push(item);
    });

    return Array.from(map.entries());
  }, [items, searchQuery, selectedSection]);

  const buildBookingWhatsAppHref = (item: RateCardItem) =>
    buildWhatsAppLink(
      business.whatsapp || business.phone || '',
      `Hi ${business.name}, I'd like to enquire / book:\n*${item.title}* (${currency}${item.price.toLocaleString('en-IN')})${item.durationOrNote ? `\nNote: ${item.durationOrNote}` : ''}`
    );

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: themeTokens.backgroundColor,
        backgroundImage: themeTokens.backgroundGradient,
        color: themeTokens.textColor,
        fontFamily: themeTokens.fontCss,
      }}
    >
      {isOwner && onBackToDashboard && (
        <div
          className="sticky top-0 z-50 text-white px-4 py-2 text-xs flex items-center justify-between shadow-sm"
          style={{ backgroundColor: themeTokens.primaryColor }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span className="font-bold">Owner Preview</span>
            <span className="text-white/80 hidden sm:inline">
              • Digital Rate Card &amp; Menu (/{business.slug}/menu)
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
        </div>
      )}

      {/* Brand Header */}
      <header
        className="border-b overflow-hidden"
        style={{
          backgroundColor: themeTokens.surfaceColor,
          borderColor: themeTokens.borderColor,
        }}
      >
        <PublicModuleHeroBanner
          business={business}
          primaryColor={themeTokens.primaryColor}
          heightClass="h-32 sm:h-44"
        />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-3.5 pb-5 space-y-3">
          <div
            className="flex items-center justify-between gap-2 pb-3 border-b"
            style={{ borderColor: themeTokens.borderColor }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider truncate"
                style={{ color: themeTokens.primaryColor }}
              >
                <ListOrdered className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {business.type === 'restaurant' || business.type === 'bakery' || business.type === 'hotel'
                    ? 'QR Table Digital Menu'
                    : 'Rate Card & Price List'}
                </span>
              </span>
              {(business.type === 'restaurant' || business.type === 'bakery' || business.type === 'hotel') && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#14532D] text-[10px] font-bold shrink-0">
                  Pay at Counter
                </span>
              )}
            </div>
            <PublicHeaderActionBar
              business={business}
              shareTitle={`${business.name} — Rate Card & Menu`}
              shareText={`Explore the price list and menu of ${business.name}`}
              primaryColor={themeTokens.primaryColor}
              borderColor={themeTokens.borderColor}
              bgColor={themeTokens.isDark ? 'rgba(255,255,255,0.08)' : themeTokens.backgroundColor}
              textColor={themeTokens.textColor}
              isDark={themeTokens.isDark}
            />
          </div>

          <div className="flex items-center gap-3.5 min-w-0">
            {business.logo || business.profileImage ? (
              <img
                src={business.logo || business.profileImage}
                alt={business.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0 bg-white"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-2xl text-white font-extrabold text-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: themeTokens.primaryColor }}
              >
                {business.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold truncate" style={{ color: themeTokens.textColor }}>
                {business.name}
              </h1>
              {(business.city || business.address) && (
                <p className="text-xs flex items-center gap-1 truncate" style={{ color: themeTokens.mutedTextColor }}>
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: themeTokens.primaryColor }} />
                  <span className="truncate">{business.city || business.address}</span>
                </p>
              )}
            </div>
          </div>
          <PublicSocialContactBar
            business={business}
            isDark={themeTokens.isDark}
            primaryColor={themeTokens.primaryColor}
            align="start"
            compact
          />
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Search + Section Filter */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services, treatments, or rates..."
              className="w-full pl-10 pr-10 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-semibold text-[#0F172A] shadow-2xs focus:outline-none focus:border-[#14532D]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {sectionNames.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedSection('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  selectedSection === 'all'
                    ? 'text-white'
                    : 'bg-white text-[#0F172A] border-slate-200 hover:border-slate-300'
                }`}
                style={
                  selectedSection === 'all'
                    ? { backgroundColor: themeTokens.primaryColor, borderColor: themeTokens.primaryColor }
                    : undefined
                }
              >
                All ({items.length})
              </button>
              {sectionNames.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedSection(sec)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    selectedSection === sec
                      ? 'text-white'
                      : 'bg-white text-[#0F172A] border-slate-200 hover:border-slate-300'
                  }`}
                  style={
                    selectedSection === sec
                      ? { backgroundColor: themeTokens.primaryColor, borderColor: themeTokens.primaryColor }
                      : undefined
                  }
                >
                  {sec}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grouped Price List */}
        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-[#14532D] animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Loading price list...</p>
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
            <ListOrdered className="w-8 h-8 text-slate-300 mx-auto" />
            <h2 className="text-base font-extrabold text-[#0F172A]">
              {items.length === 0 ? 'Price list not published yet' : 'No matching items found'}
            </h2>
            <p className="text-xs text-slate-500">
              {items.length === 0
                ? `Message ${business.name} on WhatsApp for their latest rates.`
                : 'Try clearing your search or choosing another section.'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredSections.map(([sectionName, sectionItems]) => (
              <section
                key={sectionName}
                className="rounded-3xl border overflow-hidden shadow-xs"
                style={{
                  backgroundColor: themeTokens.surfaceColor,
                  borderColor: themeTokens.borderColor,
                }}
              >
                <div
                  className="text-white px-5 py-3 flex items-center justify-between"
                  style={{ backgroundColor: themeTokens.primaryColor }}
                >
                  <h2 className="text-sm font-black tracking-wide">{sectionName}</h2>
                  <span className="text-[11px] font-bold text-white/80">
                    Tap any service to book
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {sectionItems.map((item) => {
                    const waHref = buildBookingWhatsAppHref(item);
                    const rowContent = (
                      <div className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F6FAF7] transition">
                        <div className="min-w-0 space-y-0.5">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#0F172A]">
                            {item.title}
                          </h3>
                          {item.durationOrNote && (
                            <p className="text-xs text-slate-500">{item.durationOrNote}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-base sm:text-lg font-black text-[#14532D]">
                            {currency}
                            {item.price.toLocaleString('en-IN')}
                          </span>
                          {waHref !== '#' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F6FAF7] border border-[#14532D]/20 text-[#14532D] text-[11px] font-bold">
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Book</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );

                    return waHref !== '#' ? (
                      <a
                        key={item.id}
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        {rowContent}
                      </a>
                    ) : (
                      <div key={item.id}>{rowContent}</div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <footer className="py-5 text-center text-xs text-slate-500">
        Powered by <span className="font-extrabold text-[#14532D]">PageBee.in</span>
      </footer>
    </div>
  );
};
