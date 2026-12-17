import React, { useState } from 'react';
import { Plus, Minus, Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const faqs = [
    {
      q: 'Does PageBee.in charge any commission on my sales or bookings?',
      a: 'Never. PageBee.in charges 0% commission across every plan. Customers pay you directly via your own UPI ID (GPay, PhonePe, Paytm, BHIM) and send itemized orders straight to your WhatsApp.',
    },
    {
      q: 'How does Reel Code (#12) instant search work for Instagram creators?',
      a: 'Assign short numeric codes like #12 or #07 to any product, affiliate outfit, PDF guide, or consultation link inside your dashboard. Mention the code in your Reel, and followers type #12 on your PageBee.in page to jump straight to that item.',
    },
    {
      q: 'How do 2-Column Offers & Billing Counter QR Passes prevent misuse?',
      a: 'Customers scan your printed A4 Counter QR standee, claim a single-use Digital Gift Pass (like MAHA-409) with their WhatsApp number, and show it at your counter. Your staff enters the code in the Counter Verifier and marks it Redeemed in Firestore so it cannot be reused.',
    },
    {
      q: 'Can customers leave voice or video reviews without creating an account?',
      a: 'Yes! Share your review link or counter QR and customers can record a 15-second voice note, upload a short video, or write a text review directly in their browser. Once approved, you can also embed your reviews on any external website with one snippet.',
    },
    {
      q: 'Do my customers need to download an app, and can I connect my own domain?',
      a: 'No app download is required — your PageBee.in storefront loads instantly in any mobile browser. You can start free right away and connect your own custom domain whenever you upgrade to Pro.',
    },
  ];

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section
      id="faq"
      className="scroll-mt-24 py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#E2ECE5]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* FAQ Accordion */}
          <div className="lg:col-span-7">
            <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D] mb-2">
              Frequently Asked Questions
            </p>
            <h2
              className="text-3xl sm:text-4xl lg:text-[44px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.035em] mb-8 leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              Got questions?{' '}
              <span className="text-[#14532D]">
                Clear answers.
              </span>
            </h2>

            <div className="space-y-3.5">
              {faqs.map((faq, i) => {
                const isOpen = openIndex === i;
                return (
                  <div
                    key={faq.q}
                    className={`rounded-2xl border transition-colors overflow-hidden ${
                      isOpen
                        ? 'bg-[#FFFFFF] border-[#166534]/40 shadow-sm'
                        : 'bg-[#FFFFFF] border-[#DCE8DF] hover:border-[#166534]/30'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIndex(isOpen ? null : i)}
                      className="w-full flex items-center justify-between p-5 sm:p-6 text-left cursor-pointer gap-4"
                    >
                      <span className="font-bold text-sm sm:text-base text-[#0F172A]">
                        {faq.q}
                      </span>
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isOpen
                            ? 'bg-[#14532D] text-white'
                            : 'bg-[#EDF7F0] text-[#14532D]'
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="w-4 h-4" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </div>
                    </button>
                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-5 sm:pb-6 text-slate-600 text-sm leading-relaxed border-t border-[#E2ECE5] pt-4">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contact Details + Newsletter */}
          <div id="contact" className="lg:col-span-5 space-y-6">
            <div className="bg-[#FFFFFF] rounded-3xl border border-[#DCE8DF] p-6 sm:p-8 shadow-sm">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#166534] mb-2">
                Let&apos;s Talk
              </p>
              <h3 className="text-2xl font-heading font-black text-[#0F172A] mb-2">
                Contact Our Team
              </h3>
              <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                Need help setting up your catalog, QR standee, or custom domain? Reach out anytime.
              </p>

              <div className="space-y-4">
                <a
                  href="tel:+919876543210"
                  className="flex items-center gap-4 p-3 rounded-2xl hover:bg-[#F6FAF7] transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#EDF7F0] border border-[#D4E9DA] flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-[#14532D]" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Call Us
                    </p>
                    <p className="font-bold text-sm text-[#0F172A]">+91 98765 43210</p>
                  </div>
                </a>

                <a
                  href="mailto:support@pagebee.in"
                  className="flex items-center gap-4 p-3 rounded-2xl hover:bg-[#F6FAF7] transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#EDF7F0] border border-[#D4E9DA] flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-[#14532D]" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Email Us
                    </p>
                    <p className="font-bold text-sm text-[#0F172A]">
                      support@pagebee.in
                    </p>
                  </div>
                </a>

                <div className="flex items-center gap-4 p-3 rounded-2xl">
                  <div className="w-11 h-11 rounded-xl bg-[#EDF7F0] border border-[#D4E9DA] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-[#14532D]" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Visit Us
                    </p>
                    <p className="font-bold text-sm text-[#0F172A]">
                      Hyderabad, Telangana, India
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Working Newsletter Box */}
            <div className="bg-[#FFFFFF] p-6 sm:p-7 rounded-3xl border border-[#DCE8DF] shadow-sm">
              <h3 className="font-heading font-extrabold text-[#0F172A] mb-1.5">
                Merchant &amp; Creator Playbook
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                Get monthly WhatsApp growth tips and new PageBee.in template drops.
              </p>
              {subscribed ? (
                <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#EDF7F0] border border-[#CFE3D5] text-[#14532D] text-sm font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>You&apos;re subscribed! Watch your inbox for our next drop.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    aria-label="Email address for newsletter"
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DCE8DF] bg-[#F6FAF7] text-sm text-[#0F172A] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#166534] focus:bg-white"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] bg-[#14532D] hover:bg-[#166534] text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer shrink-0"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
