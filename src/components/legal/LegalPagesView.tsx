import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  RefreshCcw,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { StorellyLogo } from '../common/StorellyLogo';

export type LegalPageSlug = 'privacy' | 'terms' | 'refund-policy' | 'contact';

interface LegalPagesViewProps {
  page: LegalPageSlug;
  onNavigate?: (slug: LegalPageSlug | 'home') => void;
}

const LEGAL_TABS: { slug: LegalPageSlug; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { slug: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { slug: 'terms', label: 'Terms & Conditions', icon: FileText },
  { slug: 'refund-policy', label: 'Refund & Cancellation', icon: RefreshCcw },
  { slug: 'contact', label: 'Contact Us', icon: Mail },
];

const LAST_UPDATED = 'December 2026';

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({ page, onNavigate }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const titles: Record<LegalPageSlug, string> = {
      privacy: 'Privacy Policy — PageBee.in',
      terms: 'Terms & Conditions — PageBee.in',
      'refund-policy': 'Refund & Cancellation Policy — PageBee.in',
      contact: 'Contact Us — PageBee.in',
    };
    document.title = titles[page] || 'PageBee.in';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  const handleGo = (target: LegalPageSlug | 'home') => {
    if (onNavigate) {
      onNavigate(target);
      return;
    }
    if (target === 'home') {
      window.location.href = '/';
    } else {
      window.location.href = `/${target}`;
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-[#0F172A] flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2ECE5]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleGo('home')}
            className="flex items-center gap-2.5 cursor-pointer"
            aria-label="Back to PageBee home"
          >
            <StorellyLogo size="sm" />
          </button>

          <button
            type="button"
            onClick={() => handleGo('home')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#14532D] hover:text-[#166534] bg-[#EDF7F0] hover:bg-[#DCF0E2] border border-[#CFE3D5] px-3.5 py-2 rounded-full transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Navigation Pills */}
        <nav
          aria-label="Legal and support navigation"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {LEGAL_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.slug === page;
            return (
              <a
                key={tab.slug}
                href={`/${tab.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleGo(tab.slug);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap border transition cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white border-[#14532D] shadow-sm'
                    : 'bg-white text-slate-700 border-[#DCE8DF] hover:border-[#14532D]/40 hover:text-[#14532D]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Content Card */}
        <article className="bg-white rounded-3xl border border-[#DCE8DF] shadow-sm p-6 sm:p-10 space-y-6">
          {page === 'privacy' && (
            <>
              <div className="space-y-2 border-b border-[#E2ECE5] pb-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#166534]">
                  Legal Documentation
                </p>
                <h1 className="text-2xl sm:text-4xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-tight">
                  Privacy Policy
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Last updated: {LAST_UPDATED} · Applies to PageBee.in and all hosted storefronts
                </p>
              </div>

              <div className="space-y-5 text-sm leading-relaxed text-slate-700">
                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    1. Information We Collect
                  </h2>
                  <p>
                    When you create an account or operate a storefront on <strong>PageBee.in</strong>, we collect only the
                    information required to run your workspace reliably: your account email address, display name,
                    business profile information (such as store name, category, contact number, logo, banner, and
                    catalog items), and customer leads or order records submitted through your public page.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    2. How Your Data Is Stored &amp; Protected
                  </h2>
                  <p>
                    Account credentials, business profiles, orders, and customer leads are stored securely using{' '}
                    <strong>Google Firebase</strong> (Firebase Authentication and Cloud Firestore) with strict
                    access controls. Uploaded product photos, banners, and media assets are hosted and delivered
                    securely via <strong>Cloudinary</strong> over encrypted HTTPS connections.
                  </p>
                  <p>
                    Payment transactions for subscriptions and online checkouts are processed directly through
                    PCI-DSS compliant payment partners such as <strong>Razorpay</strong>. PageBee.in does not store
                    your raw card numbers, CVV, or banking passwords on its servers.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    3. Zero Sale of User Data
                  </h2>
                  <p>
                    <strong>We never sell, rent, or trade your personal information or your customers&apos; data</strong> to
                    data brokers, advertisers, or third parties. Your customer list belongs strictly to your business
                    and is used solely to deliver the features you enable (such as WhatsApp order summaries, digital
                    deliveries, loyalty stamp cards, and booking confirmations).
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    4. Your Rights &amp; Data Deletion
                  </h2>
                  <p>
                    You may update or export your business data at any time from your PageBee.in dashboard. To request
                    permanent deletion of your account and associated records, email{' '}
                    <a
                      href="mailto:maninaredla218@gmail.com"
                      className="text-[#14532D] font-bold underline hover:text-[#166534]"
                    >
                      maninaredla218@gmail.com
                    </a>{' '}
                    from your registered email address.
                  </p>
                </section>
              </div>
            </>
          )}

          {page === 'terms' && (
            <>
              <div className="space-y-2 border-b border-[#E2ECE5] pb-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#166534]">
                  Legal Documentation
                </p>
                <h1 className="text-2xl sm:text-4xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-tight">
                  Terms &amp; Conditions
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Last updated: {LAST_UPDATED} · Governing use of PageBee.in SaaS platform
                </p>
              </div>

              <div className="space-y-5 text-sm leading-relaxed text-slate-700">
                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    1. SaaS Platform Usage
                  </h2>
                  <p>
                    PageBee.in provides software-as-a-service (SaaS) tools enabling creators, freelancers, and local
                    businesses to publish bio-link pages, digital stores, product catalogs, booking widgets, offers,
                    and QR hubs. By accessing or using PageBee.in, you agree to comply with these terms and all
                    applicable laws of India and your local jurisdiction.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    2. Merchant &amp; Creator Responsibility
                  </h2>
                  <p>
                    Every creator and merchant is solely responsible for the accuracy, legality, pricing, quality,
                    delivery, licensing, and customer support of any physical goods, services, events, or digital
                    products listed on their PageBee.in page. PageBee.in acts only as a technology platform and is not
                    a party to buyer-seller transactions.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    3. Prohibited Content &amp; Conduct
                  </h2>
                  <p>You may not use PageBee.in to list, promote, distribute, or transact any of the following:</p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                    <li>Illegal goods, controlled substances, weapons, or counterfeit merchandise.</li>
                    <li>Fraudulent schemes, phishing pages, impersonation, or deceptive payment links.</li>
                    <li>Pirated software, copyrighted material without authorization, or malware.</li>
                    <li>Adult/explicit content, hate speech, harassment, or content promoting violence.</li>
                  </ul>
                  <p>
                    Accounts violating these rules may be suspended or permanently terminated without prior notice to
                    protect users and payment-network integrity.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    4. Billing &amp; Subscriptions
                  </h2>
                  <p>
                    Paid plans are billed in your selected supported currency via authorized payment gateways
                    (including Razorpay). Plan pricing may be updated prospectively with notice displayed on the
                    platform pricing page.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    5. Limitation of Liability
                  </h2>
                  <p>
                    PageBee.in is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. To the
                    maximum extent permitted by law, PageBee.in shall not be liable for indirect, incidental, or
                    consequential damages resulting from service interruptions, third-party gateway outages, or
                    merchant-customer disputes.
                  </p>
                </section>
              </div>
            </>
          )}

          {page === 'refund-policy' && (
            <>
              <div className="space-y-2 border-b border-[#E2ECE5] pb-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#166534]">
                  Billing &amp; Payments
                </p>
                <h1 className="text-2xl sm:text-4xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-tight">
                  Refund &amp; Cancellation Policy
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Last updated: {LAST_UPDATED} · Transparent subscription &amp; digital fee terms
                </p>
              </div>

              <div className="space-y-5 text-sm leading-relaxed text-slate-700">
                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    1. Subscription Cancellation
                  </h2>
                  <p>
                    You can cancel your PageBee.in subscription renewal at any time directly from your account
                    dashboard or by contacting our support team. Once cancelled, no further renewal charges will be
                    billed, and your paid features remain active until the end of your current billing cycle.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    2. Digital &amp; SaaS Fee Refund Policy
                  </h2>
                  <p>
                    Because SaaS platform access and digital products are activated and delivered immediately upon
                    confirmation, <strong>subscription fees and digital product fees are non-refundable once
                    activated</strong>. We encourage trying our free plan before upgrading to a paid tier.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    3. Exceptions for Verified Billing Errors
                  </h2>
                  <p>Refunds are approved strictly for:</p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                    <li>Verified duplicate charges for the same subscription period or order.</li>
                    <li>Technical billing errors where payment was debited but plan activation failed.</li>
                  </ul>
                  <p>
                    Approved refunds are processed back to the <strong>original payment method within 5–7 business
                    days</strong> (depending on your bank or card issuer).
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    4. How to Request a Billing Review
                  </h2>
                  <p>
                    Please write to{' '}
                    <a
                      href="mailto:maninaredla218@gmail.com"
                      className="text-[#14532D] font-bold underline hover:text-[#166534]"
                    >
                      maninaredla218@gmail.com
                    </a>{' '}
                    with your registered email, Razorpay Payment ID, transaction date, and a brief description. Our
                    team responds within 24 hours.
                  </p>
                </section>
              </div>
            </>
          )}

          {page === 'contact' && (
            <>
              <div className="space-y-2 border-b border-[#E2ECE5] pb-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#166534]">
                  Support &amp; Enquiries
                </p>
                <h1 className="text-2xl sm:text-4xl font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-tight">
                  Contact Us
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Have a question about PageBee.in, billing, or onboarding? We&apos;re here to help.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-6 sm:gap-8">
                {/* Business Details */}
                <div className="md:col-span-2 space-y-4">
                  <div className="p-5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8DF] space-y-4">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#166534]">
                        Business Name
                      </p>
                      <p className="text-base font-extrabold text-[#0F172A] mt-0.5">
                        PageBee.in
                      </p>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">Registered Address</p>
                        <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                          Vemulawada, Telangana, India — 505302
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Mail className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">Support Email</p>
                        <a
                          href="mailto:maninaredla218@gmail.com"
                          className="text-xs font-semibold text-[#14532D] hover:underline break-all"
                        >
                          maninaredla218@gmail.com
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">Response Time</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Within 24 hours (Monday – Saturday)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact Form */}
                <div className="md:col-span-3">
                  {submitted ? (
                    <div className="p-6 sm:p-8 rounded-2xl bg-[#EDF7F0] border border-[#CFE3D5] text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-[#14532D] text-white flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h2 className="text-lg font-extrabold text-[#0F172A]">
                        Message Received
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-700 max-w-sm mx-auto">
                        Thank you, <span className="font-bold">{name}</span>. We&apos;ve recorded your enquiry and
                        will reply to <span className="font-bold">{email}</span> within 24 hours. For urgent billing
                        help, you can also email{' '}
                        <a
                          href="mailto:maninaredla218@gmail.com"
                          className="text-[#14532D] font-bold underline"
                        >
                          maninaredla218@gmail.com
                        </a>
                        .
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          setName('');
                          setEmail('');
                          setSubject('');
                          setMessage('');
                        }}
                        className="mt-2 inline-flex items-center px-4 py-2 rounded-full text-xs font-bold text-[#14532D] bg-white border border-[#CFE3D5] hover:bg-[#F6FAF7] cursor-pointer"
                      >
                        Send Another Message
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Your Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Suresh Reddy"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 focus:border-[#14532D]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 focus:border-[#14532D]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Subject
                        </label>
                        <input
                          type="text"
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          placeholder="Billing, Storefront Setup, Feature Request..."
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 focus:border-[#14532D]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Message *
                        </label>
                        <textarea
                          required
                          rows={4}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="How can we help you?"
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 focus:border-[#14532D] resize-y"
                        />
                      </div>

                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-bold text-sm shadow-sm transition cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>Send Message</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </>
          )}
        </article>
      </main>

      {/* Compact Footer */}
      <footer className="bg-[#0D2F1A] text-emerald-100/90 py-6 border-t border-[#184D2C]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>© {new Date().getFullYear()} PageBee.in · Vemulawada, Telangana, India — 505302</p>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            {LEGAL_TABS.map((t) => (
              <a
                key={t.slug}
                href={`/${t.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleGo(t.slug);
                }}
                className="hover:text-white transition-colors"
              >
                {t.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
