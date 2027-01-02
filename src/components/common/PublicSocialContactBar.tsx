import React from 'react';
import type { BusinessProfile } from '../../types';
import { normalizeSocialLinksToObject } from '../../utils/profileHelper';
import { getWhatsAppCleanNumber } from '../../utils/phoneHelper';
import { BrandSocialIcon, type SocialPlatformType } from './BrandSocialIcons';

interface PublicSocialContactBarProps {
  business: BusinessProfile;
  isDark?: boolean;
  primaryColor?: string;
  align?: 'center' | 'start';
  compact?: boolean;
  className?: string;
}

function sanitizeSafeUrl(raw?: string, platform?: string): string | null {
  const val = String(raw || '').trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) return val;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(val)) return `https://${val}`;

  const cleanHandle = val.replace(/^@+/, '').replace(/^\/+/, '');
  if (!cleanHandle || /\s/.test(cleanHandle)) return null;

  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'youtube':
      return cleanHandle.startsWith('c/') || cleanHandle.startsWith('channel/') || cleanHandle.startsWith('@')
        ? `https://youtube.com/${cleanHandle}`
        : `https://youtube.com/@${cleanHandle}`;
    case 'facebook':
      return `https://facebook.com/${cleanHandle}`;
    case 'twitter':
      return `https://x.com/${cleanHandle}`;
    case 'linkedin':
      return cleanHandle.startsWith('in/') || cleanHandle.startsWith('company/')
        ? `https://linkedin.com/${cleanHandle}`
        : `https://linkedin.com/in/${cleanHandle}`;
    case 'telegram':
      return `https://t.me/${cleanHandle}`;
    default:
      return null;
  }
}

export const PublicSocialContactBar: React.FC<PublicSocialContactBarProps> = ({
  business,
  isDark = false,
  primaryColor = '#14532D',
  align = 'center',
  compact = false,
  className = '',
}) => {
  const socials = normalizeSocialLinksToObject(business.socialLinks, business.socials);
  const instagramUrl = sanitizeSafeUrl(socials.instagram, 'instagram');
  const youtubeUrl = sanitizeSafeUrl(socials.youtube, 'youtube');
  const facebookUrl = sanitizeSafeUrl(socials.facebook, 'facebook');
  const twitterUrl = sanitizeSafeUrl(socials.twitter || socials.x, 'twitter');
  const linkedinUrl = sanitizeSafeUrl(socials.linkedin, 'linkedin');
  const telegramUrl = sanitizeSafeUrl(socials.telegram, 'telegram');
  const websiteUrl = sanitizeSafeUrl(socials.website);

  const rawGoogleReview = sanitizeSafeUrl(
    business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl
  );

  const waClean = getWhatsAppCleanNumber(business.whatsapp || business.phone || '');
  const phoneClean = String(business.phone || business.whatsapp || '').replace(/[^0-9+]/g, '');
  const emailClean = String(business.email || '').trim();

  const rawLocation = sanitizeSafeUrl(business.locationUrl);
  const addressQuery = [business.address, business.city, business.state].filter(Boolean).join(', ');
  const mapsUrl =
    rawLocation ||
    (addressQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressQuery)}`
      : null);

  const items: Array<{
    key: string;
    platform: SocialPlatformType;
    label: string;
    href: string;
    external: boolean;
  }> = [];

  if (instagramUrl) {
    items.push({
      key: 'instagram',
      platform: 'instagram',
      label: 'Instagram',
      href: instagramUrl,
      external: true,
    });
  }

  if (youtubeUrl) {
    items.push({
      key: 'youtube',
      platform: 'youtube',
      label: 'YouTube',
      href: youtubeUrl,
      external: true,
    });
  }

  if (facebookUrl) {
    items.push({
      key: 'facebook',
      platform: 'facebook',
      label: 'Facebook',
      href: facebookUrl,
      external: true,
    });
  }

  if (twitterUrl) {
    items.push({
      key: 'twitter',
      platform: 'twitter',
      label: 'X',
      href: twitterUrl,
      external: true,
    });
  }

  if (linkedinUrl) {
    items.push({
      key: 'linkedin',
      platform: 'linkedin',
      label: 'LinkedIn',
      href: linkedinUrl,
      external: true,
    });
  }

  if (telegramUrl) {
    items.push({
      key: 'telegram',
      platform: 'telegram',
      label: 'Telegram',
      href: telegramUrl,
      external: true,
    });
  }

  if (websiteUrl) {
    items.push({
      key: 'website',
      platform: 'website',
      label: 'Website',
      href: websiteUrl,
      external: true,
    });
  }

  if (rawGoogleReview) {
    items.push({
      key: 'google',
      platform: 'google',
      label: 'Google',
      href: rawGoogleReview,
      external: true,
    });
  }

  if (waClean) {
    items.push({
      key: 'whatsapp',
      platform: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/${waClean}?text=${encodeURIComponent(
        `Hi ${business.name}, I visited your PageBee page and would like to connect!`
      )}`,
      external: true,
    });
  }

  if (phoneClean.replace(/\D/g, '').length >= 7) {
    items.push({
      key: 'call',
      platform: 'phone',
      label: 'Call',
      href: `tel:${phoneClean}`,
      external: false,
    });
  }

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
    items.push({
      key: 'email',
      platform: 'email',
      label: 'Email',
      href: `mailto:${emailClean}`,
      external: false,
    });
  }

  if (mapsUrl) {
    items.push({
      key: 'location',
      platform: 'maps',
      label: 'Location',
      href: mapsUrl,
      external: true,
    });
  }

  if (items.length === 0) return null;

  const chipStyle: React.CSSProperties = isDark
    ? {
        backgroundColor: 'rgba(255,255,255,0.10)',
        borderColor: 'rgba(255,255,255,0.18)',
        color: '#F8FAFC',
      }
    : {
        backgroundColor: '#FFFFFF',
        borderColor: 'rgba(15,23,42,0.12)',
        color: '#0F172A',
      };

  const iconSizeClass = compact ? 'w-4 h-4 shrink-0' : 'w-[18px] h-[18px] shrink-0';

  return (
    <nav
      aria-label="Social and direct contact links"
      className={`flex flex-wrap items-center gap-1.5 sm:gap-2 ${
        align === 'center' ? 'justify-center' : 'justify-start'
      } ${className}`}
    >
      {items.map((item) => {
        const isWhatsApp = item.key === 'whatsapp';
        return (
          <a
            key={item.key}
            href={item.href}
            target={item.external ? '_blank' : undefined}
            rel={item.external ? 'noopener noreferrer' : undefined}
            aria-label={item.label}
            title={item.label}
            style={
              isWhatsApp
                ? {
                    backgroundColor: primaryColor || '#14532D',
                    borderColor: primaryColor || '#14532D',
                    color: '#FFFFFF',
                  }
                : chipStyle
            }
            className={`inline-flex items-center gap-1.5 rounded-full border font-bold transition hover:scale-[1.03] active:scale-95 shadow-2xs whitespace-nowrap touch-manipulation ${
              compact ? 'min-h-[36px] px-2.5 py-1.5 text-[11px]' : 'min-h-[40px] px-3.5 py-2 text-xs'
            }`}
          >
            <BrandSocialIcon
              platform={item.platform}
              className={iconSizeClass}
              colored={!isWhatsApp}
              onDark={isDark || isWhatsApp}
            />
            <span>{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
};
