import React, { useId } from 'react';

export type SocialPlatformType =
  | 'instagram'
  | 'youtube'
  | 'facebook'
  | 'twitter'
  | 'x'
  | 'linkedin'
  | 'telegram'
  | 'whatsapp'
  | 'github'
  | 'google'
  | 'maps'
  | 'website'
  | 'phone'
  | 'call'
  | 'email';

interface BrandSocialIconProps {
  platform: SocialPlatformType | string;
  className?: string;
  colored?: boolean;
  onDark?: boolean;
}

export const BrandSocialIcon: React.FC<BrandSocialIconProps> = ({
  platform,
  className = 'w-4 h-4 shrink-0',
  colored = true,
  onDark = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const key = String(platform || '').toLowerCase();

  switch (key) {
    case 'instagram': {
      const gradId = `ig-grad-${uid}`;
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {colored && (
            <defs>
              <radialGradient id={gradId} cx="30%" cy="107%" r="150%">
                <stop offset="0%" stopColor="#FDF497" />
                <stop offset="8%" stopColor="#FDF497" />
                <stop offset="45%" stopColor="#FD5949" />
                <stop offset="65%" stopColor="#D6249F" />
                <stop offset="92%" stopColor="#285AEB" />
              </radialGradient>
            </defs>
          )}
          <rect
            x="2"
            y="2"
            width="20"
            height="20"
            rx="6"
            fill={colored ? `url(#${gradId})` : 'currentColor'}
          />
          <rect
            x="5.6"
            y="5.6"
            width="12.8"
            height="12.8"
            rx="3.8"
            fill="none"
            stroke={colored ? '#FFFFFF' : 'rgba(255,255,255,0.9)'}
            strokeWidth="1.75"
          />
          <circle
            cx="12"
            cy="12"
            r="3.1"
            fill="none"
            stroke={colored ? '#FFFFFF' : 'rgba(255,255,255,0.9)'}
            strokeWidth="1.75"
          />
          <circle cx="16.1" cy="7.9" r="1" fill={colored ? '#FFFFFF' : 'rgba(255,255,255,0.9)'} />
        </svg>
      );
    }

    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill={colored ? '#FF0000' : 'currentColor'}
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
          />
          <path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );

    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill={colored ? '#1877F2' : 'currentColor'} />
          <path
            fill="#FFFFFF"
            d="M15.4 12.9l.45-2.9h-2.8V8.1c0-.8.39-1.58 1.64-1.58H16V4.05S14.84 3.85 13.73 3.85c-2.32 0-3.83 1.4-3.83 3.95V10H7.35v2.9H9.9v7.1a10.2 10.2 0 0 0 3.15 0v-7.1h2.35z"
          />
        </svg>
      );

    case 'twitter':
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect
            x="1.5"
            y="1.5"
            width="21"
            height="21"
            rx="5.5"
            fill={colored ? (onDark ? '#FFFFFF' : '#0F172A') : 'currentColor'}
          />
          <path
            fill={colored ? (onDark ? '#0F172A' : '#FFFFFF') : '#FFFFFF'}
            d="M15.85 6h1.95l-4.26 4.87L18.55 18h-3.92l-3.07-4.01L8.05 18H6.1l4.56-5.21L5.85 6h4.02l2.77 3.67L15.85 6zm-.68 10.78h1.08L9.28 7.16H8.12l7.05 9.62z"
          />
        </svg>
      );

    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4.5" fill={colored ? '#0A66C2' : 'currentColor'} />
          <path
            fill="#FFFFFF"
            d="M8.1 17.5H5.75V10H8.1v7.5zM6.92 8.98a1.36 1.36 0 1 1 0-2.72 1.36 1.36 0 0 1 0 2.72zM18.25 17.5h-2.34v-3.65c0-.87-.02-1.99-1.21-1.99-1.22 0-1.4.95-1.4 1.93v3.71h-2.34V10h2.25v1.02h.03c.31-.59 1.08-1.22 2.22-1.22 2.38 0 2.82 1.56 2.82 3.6v4.1z"
          />
        </svg>
      );

    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill={colored ? '#229ED9' : 'currentColor'} />
          <path
            fill="#FFFFFF"
            d="M17.2 7.5L6.4 11.7c-.74.29-.73.71-.14.89l2.77.86 1.07 3.3c.13.36.07.5.45.5.3 0 .43-.14.6-.3l1.44-1.4 3 2.21c.55.31.95.15 1.09-.51l1.97-9.29c.2-.81-.31-1.18-.85-.96zm-7.54 5.91l5.55-3.5c.26-.16.5-.07.3.1l-4.5 4.07-.18 2.02-.67-2.08-2.03-.63 1.53-.98z"
          />
        </svg>
      );

    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {colored ? (
            <>
              <circle cx="12" cy="12" r="11" fill="#25D366" />
              <path
                fill="#FFFFFF"
                d="M12.04 5.5A6.47 6.47 0 0 0 6.46 15.2l-.73 2.68 2.75-.72a6.47 6.47 0 1 0 3.56-11.66zm3.78 9.15c-.16.45-.94.86-1.3.91-.34.05-.77.07-1.24-.08-.29-.09-.66-.22-1.13-.42-1.99-.86-3.29-2.87-3.39-3-.1-.14-.81-1.08-.81-2.06 0-.98.51-1.46.7-1.66.18-.2.4-.25.53-.25h.38c.12 0 .28-.05.44.33.16.39.55 1.35.6 1.45.05.1.08.22.02.35-.07.13-.1.22-.2.33-.1.11-.21.25-.3.34-.1.1-.2.21-.09.41.12.2.52.86 1.12 1.39.77.69 1.42.9 1.62 1 .2.1.32.08.43-.05.12-.13.5-.58.63-.78.13-.2.27-.17.45-.1.18.07 1.17.55 1.37.65.2.1.34.15.39.23.05.09.05.49-.11.94z"
              />
            </>
          ) : (
            <path
              fill="currentColor"
              d="M12.04 2A9.96 9.96 0 0 0 3.45 16.92L2 22l5.2-1.36A9.96 9.96 0 1 0 12.04 2zm5.82 14.08c-.25.69-1.45 1.32-2 1.4-.52.08-1.18.11-1.91-.12-.45-.14-1.02-.34-1.74-.65-3.07-1.33-5.08-4.42-5.23-4.62-.15-.21-1.25-1.66-1.25-3.17s.79-2.25 1.07-2.55c.28-.3.61-.38.81-.38h.59c.19 0 .44-.07.68.52.25.6.85 2.08.92 2.23.08.15.13.33.03.54-.1.2-.15.33-.3.51-.15.17-.32.39-.46.52-.15.15-.31.32-.13.63.18.31.8 1.32 1.72 2.14 1.19 1.06 2.18 1.39 2.49 1.54.31.15.49.13.67-.08.18-.2.77-.9.98-1.21.2-.3.41-.25.69-.15.28.1 1.8.85 2.11 1 .31.15.52.23.6.36.07.14.07.76-.18 1.45z"
            />
          )}
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill={colored ? (onDark ? '#F8FAFC' : '#181717') : 'currentColor'}
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
      );

    case 'google':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill={colored ? '#4285F4' : 'currentColor'}
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill={colored ? '#34A853' : 'currentColor'}
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill={colored ? '#FBBC05' : 'currentColor'}
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill={colored ? '#EA4335' : 'currentColor'}
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      );

    case 'maps':
    case 'location':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill={colored ? '#EA4335' : 'currentColor'}
            d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
          />
          <circle cx="12" cy="9" r="2.75" fill="#FFFFFF" />
        </svg>
      );

    case 'phone':
    case 'call':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill={colored ? '#16A34A' : 'currentColor'} />
          <path
            fill="#FFFFFF"
            d="M16.65 14.4c-.92-.39-1.88-.61-2.16-.58-.3.03-.62.4-.93.78-.25.3-.5.56-.74.54-.39-.04-1.58-.53-2.54-1.49-.96-.96-1.45-2.15-1.49-2.54-.02-.24.24-.49.54-.74.38-.31.75-.63.78-.93.03-.28-.19-1.24-.58-2.16-.29-.7-.64-1.08-1.07-1.08-.45 0-1.04.24-1.43.63-.63.63-.95 1.56-.79 2.61.3 1.98 1.46 4.02 3.16 5.72 1.7 1.7 3.74 2.86 5.72 3.16 1.05.16 1.98-.16 2.61-.79.39-.39.63-.98.63-1.43 0-.43-.38-.78-1.08-1.07z"
          />
        </svg>
      );

    case 'email':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3.5" fill={colored ? '#EA4335' : 'currentColor'} />
          <path
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.5 7.2L12 13l7.5-5.8"
          />
        </svg>
      );

    case 'website':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill={colored ? '#0284C7' : 'currentColor'} />
          <ellipse
            cx="12"
            cy="12"
            rx="4.2"
            ry="9"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <line x1="3" y1="12" x2="21" y2="12" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M4.8 8.2h14.4M4.8 15.8h14.4" stroke="#FFFFFF" strokeWidth="1.3" />
        </svg>
      );
  }
};
