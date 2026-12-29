import React, { useState, useEffect } from 'react';
import {
  Mail,
  ShieldCheck,
  ArrowRight,
  MessageCircle,
  QrCode,
} from 'lucide-react';
import { getAppLogo, getAppName } from '../../utils/branding';
import { StorellyLogo } from '../common/StorellyLogo';

interface LandingFooterProps {
  onOpenMasterAdmin?: () => void;
  onOpenAuth?: (mode: 'login' | 'signup', intent?: string) => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({
  onOpenMasterAdmin,
  onOpenAuth,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [, setBrandingTick] = useState(0);

  useEffect(() => {
    const handleBrandingChanged = () => {
      setLogoError(false);
      setBrandingTick((t) => t + 1);
    };
    window.addEventListener('storelly_branding_changed', handleBrandingChanged);
    return () =>
      window.removeEventListener('storelly_branding_changed', handleBrandingChanged);
  }, []);

  const appLogo = getAppLogo();
  const appName = getAppName();
  const cleanBrandLabel =
    !appName || appName.trim() === 'PageBee.in' || appName.trim() === 'PageBee'
      ? 'PageBee'
      : appName.trim();

  return (
    <footer className="w-full bg-[#0D2F1A] text-emerald-100 py-16 sm:py-20 border-t border-[#184D2C]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14">
        {/* Top Conversion Banner (Replaces dead app store buttons with real action) */}
        <div className="mb-14 p-6 sm:p-8 rounded-3xl bg-[#14532D] border border-emerald-400/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-['Outfit',sans-serif] font-bold tracking-wide text-emerald-200">
              Launch in under 5 minutes
            </p>
            <h3 className="text-2xl sm:text-3xl font-['Outfit',sans-serif] font-extrabold tracking-[-0.03em] text-white leading-tight">
              Ready to launch with 0% PageBee commission{' '}
              <span className="text-emerald-300">
                on WhatsApp &amp; UPI?
              </span>
            </h3>
            <p className="text-sm text-emerald-100/90">
              No app download needed for you or your customers. Standard payment gateway charges apply only if you enable an online gateway.
            </p>
          </div>
          {onOpenAuth && (
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#FFFFFF] hover:bg-[#EDF7F0] text-[#14532D] font-extrabold text-sm inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer shadow-md"
            >
              <span>Create Your Free Store</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 5 Columns Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 mb-14">
          {/* Col 1: Brand */}
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <StorellyLogo size="md" variant="mark-only" logoUrl={!logoError ? appLogo : ''} />
              <span className="text-xl font-['Plus_Jakarta_Sans',sans-serif] font-extrabold text-white tracking-[-0.03em]">
                {cleanBrandLabel}
              </span>
            </div>
            <p className="text-sm text-emerald-100/90 leading-relaxed max-w-sm">
              All-in-one WhatsApp storefront, Creator Studio, counter QR offers, and voice reviews platform built for Indian local shops and creators.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-emerald-100">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-300" />
                WhatsApp Ready
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
                <QrCode className="w-3.5 h-3.5 text-emerald-300" />
                Printable Counter QR
              </span>
            </div>
          </div>

          {/* Col 2: Product */}
          <div className="space-y-3">
            <h4 className="text-white font-extrabold uppercase text-xs tracking-wider">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-emerald-100/90">
              <li>
                <a href="#specialized-templates" className="hover:text-white transition-colors">
                  6 Specialized Templates
                </a>
              </li>
              <li>
                <a href="#vertical-showcase" className="hover:text-white transition-colors">
                  9:16 Showcase
                </a>
              </li>
              <li>
                <a href="#interactive-modules" className="hover:text-white transition-colors">
                  3D Module Stage
                </a>
              </li>
              <li>
                <a href="#themes-gallery" className="hover:text-white transition-colors">
                  12 Theme Gallery
                </a>
              </li>
              <li>
                <a href="#platform-matrix" className="hover:text-white transition-colors">
                  Platform Matrix
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Growth Tools */}
          <div className="space-y-3">
            <h4 className="text-white font-extrabold uppercase text-xs tracking-wider">
              Growth Tools
            </h4>
            <ul className="space-y-2.5 text-sm text-emerald-100/90">
              <li>
                <a href="#interactive-modules" className="hover:text-white transition-colors">
                  Reel Code (#12)
                </a>
              </li>
              <li>
                <a href="#interactive-modules" className="hover:text-white transition-colors">
                  Offers &amp; Counter QR
                </a>
              </li>
              <li>
                <a href="#voice-reviews" className="hover:text-white transition-colors">
                  Voice Reviews Widget
                </a>
              </li>
              <li>
                <a href="#interactive-modules" className="hover:text-white transition-colors">
                  VIP Offer Club
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Support & Legal */}
          <div className="space-y-3">
            <h4 className="text-white font-extrabold uppercase text-xs tracking-wider">
              Support &amp; Legal
            </h4>
            <ul className="space-y-2.5 text-sm text-emerald-100/90">
              <li>
                <a href="#faq" className="hover:text-white transition-colors">
                  FAQ &amp; Help
                </a>
              </li>
              <li>
                <a href="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a href="/refund-policy" className="hover:text-white transition-colors">
                  Refund &amp; Cancellation
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="pt-8 border-t border-[#184D2C] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-emerald-100/90">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5 text-center sm:text-left">
            <p>
              © {new Date().getFullYear()} {appName}. Built for Indian Local Businesses &amp; Creators.
            </p>
            <div className="flex items-center gap-4 flex-wrap justify-center">
              <a href="/privacy" className="hover:text-white transition-colors">
                Privacy
              </a>
              <a href="/terms" className="hover:text-white transition-colors">
                Terms
              </a>
              <a href="/refund-policy" className="hover:text-white transition-colors">
                Refund Policy
              </a>
              <a href="/contact" className="hover:text-white transition-colors">
                Contact
              </a>
            </div>
          </div>
          <div className="flex items-center gap-5 flex-wrap justify-center">
            <a
              href="mailto:support@pagebee.in"
              className="flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-emerald-300" />
              <span>support@pagebee.in</span>
            </a>
            {onOpenMasterAdmin && (
              <button
                type="button"
                onClick={onOpenMasterAdmin}
                className="text-white hover:bg-[#166534] font-bold flex items-center gap-1.5 transition-colors cursor-pointer bg-[#14532D] border border-emerald-400/30 px-3 py-1.5 rounded-lg"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Master Admin Portal</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
