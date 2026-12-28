import React from 'react';
import { Globe, Instagram, MapPin, MessageCircle, Phone, Youtube } from 'lucide-react';
import type { BusinessProfile } from '../../types';
import { normalizeSocialLinksToObject } from '../../utils/profileHelper';
import { getWhatsAppCleanNumber } from '../../utils/phoneHelper';

interface PublicSocialContactBarProps {
  business: BusinessProfile;
  isDark?: boolean;
  primaryColor?: string;
  align?: 'center' | 'start';
  compact?: boolean;
  className?: string;
}

function sanitizeSafeUrl(raw?: string): string | null {
  const val = String(raw || '').trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) return val;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(val)) return `https://${val}`;
  return null;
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
  const instagramUrl = sanitizeSafeUrl(socials.instagram);
  const youtubeUrl = sanitizeSafeUrl(socials.youtube);
  const websiteUrl = sanitizeSafeUrl(socials.website);

  const waClean = getWhatsAppCleanNumber(business.whatsapp || business.phone || '');
  const phoneClean = String(business.phone || business.whatsapp || '').replace(/[^0-9+]/g, '');

  const rawLocation = sanitizeSafeUrl(business.locationUrl);
  const addressQuery = [business.address, business.city, business.state].filter(Boolean).join(', ');
  const mapsUrl =
    rawLocation ||
    (addressQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressQuery)}`
      : null);

  const items: Array<{
    key: string;
    label: string;
    href: string;
    icon: React.ReactNode;
    accentBg?: string;
    external: boolean;
  }> = [];

  if (instagramUrl) {
    items.push({
      key: 'instagram',
      label: 'Instagram',
      href: instagramUrl,
      icon: <Instagram className="w-3.5 h-3.5" />,
      external: true,
    });
  }

  if (youtubeUrl) {
    items.push({
      key: 'youtube',
      label: 'YouTube',
      href: youtubeUrl,
      icon: <Youtube className="w-3.5 h-3.5" />,
      external: true,
    });
  }

  if (waClean) {
    items.push({
      key: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/${waClean}?text=${encodeURIComponent(
        `Hi ${business.name}, I visited your PageBee page and would like to connect!`
      )}`,
      icon: <MessageCircle className="w-3.5 h-3.5" />,
      external: true,
    });
  }

  if (phoneClean.replace(/\D/g, '').length >= 7) {
    items.push({
      key: 'call',
      label: 'Call',
      href: `tel:${phoneClean}`,
      icon: <Phone className="w-3.5 h-3.5" />,
      external: false,
    });
  }

  if (mapsUrl) {
    items.push({
      key: 'location',
      label: 'Location',
      href: mapsUrl,
      icon: <MapPin className="w-3.5 h-3.5" />,
      external: true,
    });
  }

  if (websiteUrl) {
    items.push({
      key: 'website',
      label: 'Website',
      href: websiteUrl,
      icon: <Globe className="w-3.5 h-3.5" />,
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

  return (
    <nav
      aria-label="Social and direct contact links"
      className={`flex flex-wrap items-center gap-2 ${
        align === 'center' ? 'justify-center' : 'justify-start'
      } ${className}`}
    >
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target={item.external ? '_blank' : undefined}
          rel={item.external ? 'noopener noreferrer' : undefined}
          style={
            item.key === 'whatsapp'
              ? {
                  backgroundColor: primaryColor,
                  borderColor: primaryColor,
                  color: '#FFFFFF',
                }
              : chipStyle
          }
          className={`inline-flex items-center gap-1.5 rounded-full border font-bold transition hover:scale-[1.03] active:scale-95 shadow-2xs ${
            compact ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
          }`}
        >
          {item.icon}
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
};
