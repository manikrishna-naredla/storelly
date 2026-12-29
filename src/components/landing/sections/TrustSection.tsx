import React from 'react';
import { ShoppingBag, MessageCircle, ShieldCheck, Zap } from 'lucide-react';

const TRUST_ITEMS = [
  {
    icon: <MessageCircle className="w-5 h-5" />,
    title: 'WhatsApp Commerce',
    subtitle: 'Direct itemized orders',
  },
  {
    icon: <Zap className="w-5 h-5" />,
    title: '0% PageBee Commission',
    subtitle: 'Gateway fees apply if enabled',
  },
  {
    icon: <ShoppingBag className="w-5 h-5" />,
    title: '6 Ready Templates',
    subtitle: 'Events, Real Estate, Menus & more',
  },
  {
    icon: <ShieldCheck className="w-5 h-5" />,
    title: 'Direct UPI & Free Flows',
    subtitle: 'No payment gate on free forms',
  },
];

export const TrustSection: React.FC = () => {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 relative z-20 -mt-8">
      <div className="w-full bg-white py-6 sm:py-7 border border-[#DCE8DF] rounded-3xl shadow-lg shadow-[#14532D]/6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 px-5 sm:px-8 items-center justify-center text-center md:divide-x md:divide-[#E2ECE5]">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="space-y-1 flex flex-col items-center">
              <div className="w-10 h-10 rounded-xl bg-[#F6FAF7] text-[#14532D] border border-[#DCE8DF] flex items-center justify-center mb-1">
                {item.icon}
              </div>
              <p className="text-sm font-['Plus_Jakarta_Sans',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.02em]">
                {item.title}
              </p>
              <p className="text-xs font-medium text-[#475569]">{item.subtitle}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
