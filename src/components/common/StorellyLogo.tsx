import React from 'react';
import { getAppLogo } from '../../utils/branding';

interface StorellyLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'mark-only' | 'text-only';
  badge?: string;
  className?: string;
  onClick?: () => void;
  logoUrl?: string;
}

export const StorellyLogo: React.FC<StorellyLogoProps> = ({
  size = 'md',
  variant = 'full',
  badge,
  className = '',
  onClick,
  logoUrl,
}) => {
  const [imgError, setImgError] = React.useState(false);

  // Size dimensions for icon mark
  const sizeMap = {
    xs: { icon: 'w-6 h-6', text: 'text-sm', badge: 'text-[8px] px-1 py-0.2' },
    sm: { icon: 'w-7 h-7', text: 'text-base', badge: 'text-[9px] px-1.5 py-0.5' },
    md: { icon: 'w-9 h-9', text: 'text-xl', badge: 'text-[10px] px-1.5 py-0.5' },
    lg: { icon: 'w-11 h-11', text: 'text-2xl', badge: 'text-xs px-2 py-0.5' },
    xl: { icon: 'w-14 h-14', text: 'text-3xl', badge: 'text-xs px-2.5 py-1' },
  };

  const dims = sizeMap[size] || sizeMap.md;

  const activeLogoUrl = logoUrl || getAppLogo();

  // Only render a custom image if an explicit non-legacy URL is supplied
  const showCustomImg =
    Boolean(activeLogoUrl) &&
    !imgError &&
    activeLogoUrl.trim().length > 0 &&
    !activeLogoUrl.includes('main logo.jpg');

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 select-none ${onClick ? 'cursor-pointer group' : ''} ${className}`}
    >
      {variant !== 'text-only' && (
        <div
          className={`${dims.icon} rounded-xl bg-[#14532D] border border-emerald-500/30 overflow-hidden shrink-0 flex items-center justify-center shadow-sm shadow-emerald-950/20 transition-transform ${
            onClick ? 'group-hover:scale-105' : ''
          }`}
        >
          {showCustomImg ? (
            <img
              src={activeLogoUrl}
              alt="PageBee.in Logo"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <svg
              viewBox="0 0 64 64"
              className="w-full h-full"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="PageBee.in Icon Mark"
            >
              <defs>
                <linearGradient id="pb_logo_bg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#14532D" />
                  <stop offset="100%" stopColor="#166534" />
                </linearGradient>
                <linearGradient id="pb_logo_link" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="16" fill="url(#pb_logo_bg)" />
              {/* Bee Wings flanking the chain-link */}
              <path
                d="M27 24 C23 14 12 13 10 20 C8 26 16 30 25 30 Z"
                fill="#FFFFFF"
                fillOpacity="0.92"
              />
              <path
                d="M37 24 C41 14 52 13 54 20 C56 26 48 30 39 30 Z"
                fill="#FFFFFF"
                fillOpacity="0.92"
              />
              <path
                d="M26 32 C18 31 13 35 15 40 C17 44 23 42 27 38 Z"
                fill="#A7F3D0"
                fillOpacity="0.72"
              />
              <path
                d="M38 32 C46 31 51 35 49 40 C47 44 41 42 37 38 Z"
                fill="#A7F3D0"
                fillOpacity="0.72"
              />
              {/* Rounded vertical chain-link body */}
              <rect
                x="24.5"
                y="16"
                width="15"
                height="22"
                rx="7.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.8"
              />
              <rect
                x="24.5"
                y="27"
                width="15"
                height="22"
                rx="7.5"
                fill="none"
                stroke="url(#pb_logo_link)"
                strokeWidth="3.8"
              />
              <path
                d="M24.5 30 V23.5 A7.5 7.5 0 0 1 39.5 23.5 V26.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              {/* Subtle bee antennae */}
              <path d="M29.5 14 L27 10" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" />
              <path d="M34.5 14 L37 10" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" />
            </svg>
          )}
        </div>
      )}

      {variant !== 'mark-only' && (
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`font-heading font-black tracking-tight text-[#0F172A] ${dims.text}`}>
            PageBee<span className="text-[#166534]">.in</span>
          </span>
          {badge && (
            <span
              className={`font-bold uppercase tracking-wider rounded-md border bg-[#F6FAF7] text-[#14532D] border-emerald-200 ${dims.badge}`}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const PageBeeLogo = StorellyLogo;

export default StorellyLogo;
