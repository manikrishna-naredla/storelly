import React, { useState, useEffect } from 'react';
import { getAppLogo, getAppName } from '../../utils/branding';
import { StorellyLogo } from '../common/StorellyLogo';
import { Menu, X } from 'lucide-react';

interface Props {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
}

export const LandingNavbar: React.FC<Props> = ({ onOpenAuth }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [, setBrandingTick] = useState(0);

  useEffect(() => {
    const handleBrandingChanged = () => {
      setBrandingTick((t) => t + 1);
    };
    window.addEventListener('storelly_branding_changed', handleBrandingChanged);
    return () => {
      window.removeEventListener('storelly_branding_changed', handleBrandingChanged);
    };
  }, []);

  const navLinks = [
    { label: 'Verticals', href: '#vertical-showcase' },
    { label: 'Creator Studio', href: '#creator-showcase' },
    { label: 'Live Preview', href: '#interactive-modules' },
    { label: 'Themes', href: '#themes-gallery' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
  ];

  const appLogo = getAppLogo();
  const appName = getAppName();
  const cleanBrandLabel =
    !appName || appName.trim() === 'PageBee.in' || appName.trim() === 'PageBee'
      ? 'PageBee'
      : appName.trim();
  const isDefaultPageBee = cleanBrandLabel === 'PageBee';

  return (
    <header className="fixed top-0 left-0 right-0 w-full h-[72px] z-50 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 lg:px-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          className="flex items-center gap-2.5 cursor-pointer text-left shrink-0 whitespace-nowrap"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <StorellyLogo size="md" variant="mark-only" logoUrl={appLogo} />
          {isDefaultPageBee ? (
            <span className="text-xl font-['Outfit',sans-serif] font-black tracking-[-0.03em] whitespace-nowrap">
              <span className="text-[#14532D]">Page</span>
              <span className="text-[#0F172A]">Bee</span>
            </span>
          ) : (
            <span className="text-lg font-['Plus_Jakarta_Sans',sans-serif] font-extrabold tracking-[-0.03em] text-[#0F172A] whitespace-nowrap">
              {cleanBrandLabel}
            </span>
          )}
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7"
        >
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-semibold text-[#475569] hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Actions */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="text-sm font-semibold text-[#0F172A] hover:text-[#14532D] px-3.5 py-2 rounded-xl hover:bg-[#F6FAF7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="bg-[#14532D] hover:bg-[#166534] text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Get Started Free
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#0F172A] hover:bg-[#F6FAF7] cursor-pointer"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-[72px] left-0 right-0 bg-white border-b border-slate-200/80 shadow-xl py-4 px-4 flex flex-col gap-1.5">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-sm font-semibold text-[#0F172A] hover:text-[#14532D] px-3 py-2.5 rounded-xl hover:bg-[#F6FAF7]"
            >
              {link.label}
            </a>
          ))}
          <div className="h-px bg-slate-200/80 my-1.5" />
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              onOpenAuth('login');
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-bold text-[#0F172A] rounded-xl hover:bg-[#F6FAF7] cursor-pointer"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              onOpenAuth('signup');
            }}
            className="w-full text-center text-sm font-bold py-3 mt-1 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white cursor-pointer"
          >
            Get Started Free
          </button>
        </div>
      )}
    </header>
  );
};
