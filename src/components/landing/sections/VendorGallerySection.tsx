import React from 'react';
import { Award } from 'lucide-react';
import vendorCraftsImg from '../../../assets/images/vendor_jewellery_luxury_1797329475005.jpg';
import creatorEduImg from '../../../assets/images/creator_educator_notes_1797173550104.jpg';
import vendorGroceryImg from '../../../assets/images/vendor_fresh_grocery_1797173547457.jpg';
import vendorBoutiqueImg from '../../../assets/images/vendor_ethnic_boutique_1797173546978.jpg';
import vendorTechImg from '../../../assets/images/vendor_electronics_retail_1797329479646.jpg';

export const VendorGallerySection: React.FC = () => {
  const showcaseItems = [
    {
      title: 'Jewellery & Handmade Decor',
      vendor: 'Example Retail Storefront',
      image: vendorCraftsImg,
      tag: 'Catalog + WhatsApp',
    },
    {
      title: 'Coaching Notes & Mock Tests',
      vendor: 'Example Educator Hub',
      image: creatorEduImg,
      tag: 'Free PDF Lead Capture',
    },
    {
      title: 'Organic Spices & Grocery',
      vendor: 'Example Food Store',
      image: vendorGroceryImg,
      tag: 'Weight Variants',
    },
    {
      title: 'Fashion & Apparel Boutique',
      vendor: 'Example Boutique Page',
      image: vendorBoutiqueImg,
      tag: 'Size & Color Grid',
    },
    {
      title: 'Electronics & Gadgets',
      vendor: 'Example Tech Store',
      image: vendorTechImg,
      tag: 'Specs & Inquiry',
    },
  ];

  return (
    <section className="py-20 bg-white border-b border-[#e7e5df]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2f9e5c]">
            Business Verticals
          </span>
          <h2 className="text-[32px] font-extrabold text-[#14201a]">
            Example Layouts Supported on PageBee.in
          </h2>
          <p className="text-[#5c6b63] text-sm">
            Explore flexible storefront and creator layouts designed for Indian shops, educators, and local brands.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {showcaseItems.map((item, idx) => (
            <div
              key={idx}
              className="bg-[#faf9f5] rounded-2xl border border-[#e7e5df] overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
            >
              <div className="relative h-48 overflow-hidden bg-slate-100">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-extrabold text-[#155330] flex items-center gap-1 shadow-sm">
                  <Award className="w-3 h-3 text-[#2f9e5c]" /> {item.tag}
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-[11px] font-bold text-[#2f9e5c] uppercase tracking-wider">
                    {item.vendor}
                  </p>
                  <h3 className="font-extrabold text-[#14201a] text-base mt-0.5">{item.title}</h3>
                </div>
                <div className="pt-3 border-t border-[#e7e5df] flex items-center justify-between text-xs text-[#5c6b63]">
                  <span>Template Preview</span>
                  <span className="font-bold text-[#155330]">Ready to Customize</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
