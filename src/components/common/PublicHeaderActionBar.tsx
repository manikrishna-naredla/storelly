import React, { useState } from 'react';
import { Check, Share2, Store } from 'lucide-react';
import type { BusinessProfile } from '../../types';
import { getStorefrontUrl } from '../../services/firebaseService';

interface PublicHeaderActionBarProps {
  business: BusinessProfile;
  shareTitle?: string;
  shareText?: string;
  shareUrl?: string;
  storeLabel?: string;
  primaryColor?: string;
  borderColor?: string;
  bgColor?: string;
  textColor?: string;
  isDark?: boolean;
  className?: string;
}

export const PublicHeaderActionBar: React.FC<PublicHeaderActionBarProps> = ({
  business,
  shareTitle,
  shareText,
  shareUrl,
  storeLabel = 'Visit Store',
  primaryColor = '#14532D',
  borderColor,
  bgColor,
  textColor,
  isDark = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const storeUrl = getStorefrontUrl(business);

  const handleShare = () => {
    const targetUrl =
      shareUrl || (typeof window !== 'undefined' ? window.location.href : storeUrl);
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: shareTitle || business.name,
          text: shareText || `Check out ${business.name} on PageBee`,
          url: targetUrl,
        })
        .catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(targetUrl).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={`flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 ${className}`}>
      <button
        type="button"
        onClick={handleShare}
        aria-label="Share page link"
        className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition hover:opacity-90 active:scale-95 whitespace-nowrap shrink-0"
        style={{
          backgroundColor:
            bgColor || (isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF'),
          borderColor:
            borderColor || (isDark ? 'rgba(255,255,255,0.18)' : '#E2E8F0'),
          color: textColor || (isDark ? '#F8FAFC' : '#0F172A'),
        }}
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        ) : (
          <Share2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{copied ? 'Copied' : 'Share'}</span>
      </button>

      <a
        href={storeUrl}
        className="min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition hover:opacity-95 active:scale-95 whitespace-nowrap shrink-0"
        style={{ backgroundColor: primaryColor }}
      >
        <Store className="w-3.5 h-3.5 shrink-0" />
        <span>{storeLabel}</span>
      </a>
    </div>
  );
};
