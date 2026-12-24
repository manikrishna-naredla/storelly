import React from 'react';
import { ShieldCheck, MessageCircle, QrCode } from 'lucide-react';

export const TestimonialSection: React.FC = () => {
  const highlights = [
    {
      icon: MessageCircle,
      label: 'WhatsApp Ordering',
      title: 'Structured Inquiries & Carts',
      text: 'Customers browse your catalog or services on mobile and send itemized requests straight to your WhatsApp.',
    },
    {
      icon: QrCode,
      label: 'Offline + Online',
      title: 'Print-Ready QR Codes',
      text: 'Generate clean QR codes for table menus, event passes, volunteer IDs, and billing counter standees.',
    },
    {
      icon: ShieldCheck,
      label: 'Transparent Fees',
      title: '0% PageBee Commission',
      text: 'Direct UPI payments settle straight to you with zero PageBee fee. Standard gateway fees apply only if online gateways are enabled.',
    },
  ];

  return (
    <section id="reviews" className="py-24 bg-slate-50 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-12">
          <h4 className="text-emerald-700 font-bold uppercase tracking-wider text-sm mb-3">
            Built for Real Operations
          </h4>
          <h2 className="text-4xl font-black text-slate-900 max-w-2xl leading-tight">
            Practical Tools for <span className="text-emerald-700">Creators &amp; Local Businesses</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {item.label}
                </p>
                <h3 className="font-bold text-slate-900 text-lg">{item.title}</h3>
                <p className="text-slate-600 leading-relaxed text-sm">{item.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
