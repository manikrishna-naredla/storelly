import React, { useState } from 'react';
import type { BusinessProfile } from '../../types';
import {
  getBannerCompositionStyle,
  getBannerPatternOverlayStyle,
} from '../../utils/designStudio';
import { SafeImage } from './SafeImage';

interface PublicModuleHeroBannerProps {
  business: BusinessProfile;
  overrideBannerUrl?: string | null;
  primaryColor?: string;
  children?: React.ReactNode;
  heightClass?: string;
}

/**
 * Renders the business cover banner (uploaded image, Design Studio heroBannerImage,
 * or layered AI heroBannerComposition) consistently across standalone public views.
 * Returns null if neither a banner image nor a banner composition is configured,
 * preserving the compact header when unconfigured.
 */
export const PublicModuleHeroBanner: React.FC<PublicModuleHeroBannerProps> = ({
  business,
  overrideBannerUrl,
  primaryColor = '#14532D',
  children,
  heightClass = 'h-36 sm:h-48 md:h-52',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const bannerUrl = String(
    overrideBannerUrl ||
      business.banner ||
      business.coverImage ||
      business.designStudio?.heroBannerImage ||
      ''
  ).trim();

  const composition = business.designStudio?.heroBannerComposition;

  if ((!bannerUrl || imgFailed) && !composition) {
    return null;
  }

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden bg-slate-900`}
      style={
        !bannerUrl || imgFailed
          ? composition
            ? getBannerCompositionStyle(composition)
            : { background: `linear-gradient(135deg, ${primaryColor}, #0F172A)` }
          : undefined
      }
    >
      {bannerUrl && !imgFailed ? (
        <SafeImage
          src={bannerUrl}
          alt={`${business.name} banner`}
          fallbackType="banner"
          loading="eager"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      ) : (
        composition && (
          <div
            className="absolute inset-0"
            style={getBannerPatternOverlayStyle(composition.pattern)}
          />
        )
      )}

      {/* Readability scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-black/25 pointer-events-none" />

      {children}
    </div>
  );
};
