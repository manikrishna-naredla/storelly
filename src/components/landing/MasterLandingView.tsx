import React, { useState } from 'react';
import { LandingNavbar } from './LandingNavbar';
import { LandingFooter } from './LandingFooter';
import { TrustSection } from './sections/TrustSection';
import { VerticalShowcaseCarousel } from './sections/VerticalShowcaseCarousel';
import {
  FannedPhoneShowcaseSection,
  InteractiveModuleKey,
} from './sections/FannedPhoneShowcaseSection';
import { ThemeGallerySection } from './sections/ThemeGallerySection';
import { PlatformMatrixAndStandeeSection } from './sections/PlatformMatrixAndStandeeSection';
import { VoiceReviewsShowcaseSection } from './sections/VoiceReviewsShowcaseSection';
import { PricingSection } from './sections/PricingSection';
import { FAQSection } from './sections/FAQSection';
import { HeroSection } from './sections/HeroSection';

interface MasterLandingViewProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onOpenMasterAdmin?: () => void;
}

export const MasterLandingView: React.FC<MasterLandingViewProps> = ({
  onOpenAuth,
  onOpenMasterAdmin,
}) => {
  const [activeModule, setActiveModule] = useState<InteractiveModuleKey>('biolink');

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FFFFFF] text-[#0F172A] font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Fixed 72px Sticky Navbar */}
      <LandingNavbar onOpenAuth={onOpenAuth} />

      {/* 2. PageBee Hero Section with Animated 9:16 Mobile Deck */}
      <HeroSection onOpenAuth={onOpenAuth} onSelectModule={setActiveModule} />

      {/* 3. Floating 4-Column White Trust Bar */}
      <TrustSection />

      {/* 4. Step 01 (17 Vendor Verticals) & Step 02 (9 Creator Modules) — 9:16 Vertical Sliders */}
      <VerticalShowcaseCarousel
        onOpenAuth={onOpenAuth}
        onSelectModule={setActiveModule}
      />

      {/* 5. Step 03 — New Growth, Loyalty & Counter Suite + Full Platform Matrix & A4 QR Standee */}
      <PlatformMatrixAndStandeeSection
        onOpenAuth={onOpenAuth}
        onSelectModule={setActiveModule}
      />

      {/* 6. Interactive 3D Tilted 3-Phone Live Preview Stage */}
      <FannedPhoneShowcaseSection
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        onOpenAuth={onOpenAuth}
      />

      {/* 7. Portrait 2-Row Theme Gallery (12 Themes) */}
      <ThemeGallerySection onOpenAuth={onOpenAuth} />

      {/* 8. Interactive Voice & Text Reviews + Website Embed Widget */}
      <VoiceReviewsShowcaseSection onOpenAuth={onOpenAuth} />

      {/* 9. Dynamic PageBee.in Pricing Section */}
      <PricingSection onOpenAuth={onOpenAuth} />

      {/* 10. FAQ & Contact */}
      <FAQSection />

      {/* 11. PageBee.in Forest Green Footer */}
      <LandingFooter
        onOpenMasterAdmin={onOpenMasterAdmin}
        onOpenAuth={onOpenAuth}
      />
    </div>
  );
};
