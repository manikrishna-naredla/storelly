import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { SEO_TOOLS_CATALOG, SeoToolPageConfig } from '../../data/seoToolsCatalog';
import { StorellyLogo } from '../common/StorellyLogo';

interface ToolSeoLandingViewProps {
  tool: SeoToolPageConfig;
  onCreateFree: (intent: string) => void;
  onNavigateTool: (slug: string) => void;
  onNavigateHome: () => void;
}

export const ToolSeoLandingView: React.FC<ToolSeoLandingViewProps> = ({
  tool,
  onCreateFree,
  onNavigateTool,
  onNavigateHome,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    const baseUrl =
      typeof window !== 'undefined' && window.location.origin.includes('pagebee.in')
        ? 'https://pagebee.in'
        : 'https://pagebee.in';
    const canonicalUrl = `${baseUrl}${tool.path}`;

    document.title = tool.metaTitle;

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsertMeta('name', 'description', tool.metaDescription);
    upsertMeta('name', 'keywords', tool.keywords);
    upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1');
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', tool.metaTitle);
    upsertMeta('property', 'og:description', tool.metaDescription);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', tool.metaTitle);
    upsertMeta('name', 'twitter:description', tool.metaDescription);

    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = canonicalUrl;

    const schemaScriptId = 'pagebee-tool-seo-schema';
    let schemaEl = document.getElementById(schemaScriptId) as HTMLScriptElement | null;
    if (!schemaEl) {
      schemaEl = document.createElement('script');
      schemaEl.type = 'application/ld+json';
      schemaEl.id = schemaScriptId;
      document.head.appendChild(schemaEl);
    }

    schemaEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: tool.h1,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web, iOS, Android',
          url: canonicalUrl,
          description: tool.metaDescription,
          areaServed: { '@type': 'Country', name: 'India' },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'INR',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'PageBee', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: tool.h1, item: canonicalUrl },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: tool.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        },
      ],
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      const existing = document.getElementById(schemaScriptId);
      if (existing) existing.remove();
    };
  }, [tool]);

  const relatedTools = SEO_TOOLS_CATALOG.filter((t) => t.slug !== tool.slug);

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#0F172A] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2ECE5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2 cursor-pointer"
            aria-label="Go to PageBee homepage"
          >
            <StorellyLogo size="sm" />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#14532D] px-3 py-2 rounded-full transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Features</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateFree(tool.intent)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#14532D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <span>{tool.ctaLabel}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-white border-b border-[#E2ECE5]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EDF7F0] border border-[#CFE3D5] text-[#14532D] text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tool.badge}</span>
            </div>

            <h1
              className="text-3xl sm:text-5xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.03em] leading-[1.1]"
              style={{ textWrap: 'balance' }}
            >
              {tool.h1}
            </h1>

            <p className="text-sm sm:text-lg text-[#475569] max-w-3xl mx-auto leading-relaxed">
              {tool.summary}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {tool.audienceTags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-[#F6FAF7] border border-[#DCE8DF] text-xs font-semibold text-[#14532D]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onCreateFree(tool.intent)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#14532D] hover:bg-[#166534] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-[#14532D]/20 transition cursor-pointer"
              >
                <span>{tool.ctaLabel} ↗</span>
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-[#F6FAF7] text-[#14532D] border border-[#CFE3D5] font-bold text-sm transition cursor-pointer"
              >
                Explore All PageBee Tools
              </button>
            </div>
          </div>
        </section>

        {/* Benefits Grid */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-18 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
              Why choose PageBee for this workflow?
            </h2>
            <p className="text-sm text-[#475569]">
              Zero commission, fast mobile loading, and built for direct UPI &amp; WhatsApp growth.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {tool.benefits.map((benefit) => (
              <div
                key={benefit.title}
                className="p-6 rounded-3xl bg-white border border-[#DCE8DF] shadow-sm space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
                  <h3 className="text-base font-extrabold text-[#0F172A]">{benefit.title}</h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed pl-7">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="bg-white border-y border-[#E2ECE5]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-18 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                Launch in 3 simple steps
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {tool.steps.map((step, idx) => (
                <div
                  key={step.title}
                  className="p-6 rounded-3xl bg-[#F6FAF7] border border-[#DCE8DF] space-y-2"
                >
                  <span className="inline-flex w-8 h-8 rounded-full bg-[#14532D] text-white font-extrabold text-sm items-center justify-center">
                    {idx + 1}
                  </span>
                  <h3 className="text-base font-extrabold text-[#0F172A] pt-1">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Accordion (Synced to FAQPage Schema) */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-18 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {tool.faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl bg-white border border-[#DCE8DF] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#0F172A]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#14532D] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-6 text-center">
            <button
              type="button"
              onClick={() => onCreateFree(tool.intent)}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#14532D] hover:bg-[#166534] text-white font-extrabold text-sm sm:text-base shadow-md transition cursor-pointer"
            >
              <span>{tool.ctaLabel} ↗</span>
            </button>
          </div>
        </section>

        {/* Cross-links to all other SEO Service Pages */}
        <section className="bg-white border-t border-[#E2ECE5]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-5">
            <h2 className="text-lg font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
              Explore more free PageBee tools
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {relatedTools.map((rel) => (
                <a
                  key={rel.slug}
                  href={rel.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateTool(rel.slug);
                  }}
                  className="p-4 rounded-2xl border border-[#DCE8DF] hover:border-[#14532D]/50 bg-[#F6FAF7] hover:bg-[#EDF7F0] transition flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#166534]">{rel.badge}</div>
                    <div className="text-sm font-bold text-[#0F172A] mt-0.5 leading-snug">
                      {rel.h1}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#14532D] shrink-0 mt-1" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Compact Footer */}
      <footer className="bg-[#0D2F1A] text-emerald-100/90 py-6 border-t border-[#184D2C]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>© {new Date().getFullYear()} PageBee.in · Built for Indian Creators &amp; Local Businesses.</p>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-white transition-colors">Terms</a>
            <a href="/refund-policy" className="hover:text-white transition-colors">Refund Policy</a>
            <a href="/contact" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
