import React, { useState, useEffect } from 'react';

export type SmartImageFallbackType =
  | 'avatar'
  | 'banner'
  | 'product'
  | 'item'
  | 'qr'
  | 'hero'
  | 'none';

export interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  alt: string;
  fallbackType?: SmartImageFallbackType;
  fallbackText?: string;
  /** Set true for small thumbnails/avatars to optimize Cloudinary width to 400px instead of 800px */
  thumbnail?: boolean;
  /** Override Cloudinary width injection (default 800, or 400 for thumbnails/avatars) */
  cloudinaryWidth?: number;
  /** Set true for above-the-fold hero/primary images to prioritize loading */
  priority?: boolean;
  wrapperClassName?: string;
}

/**
 * Automatically injects Cloudinary transformations (`f_auto,q_auto,w_<width>`)
 * when given a raw Cloudinary `/image/upload/` URL without existing optimization flags.
 */
export function optimizeCloudinaryUrl(
  rawUrl?: string | null,
  width = 800
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Skip data URIs, blob URLs, local assets, or non-Cloudinary URLs
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/') ||
    !trimmed.includes('cloudinary.com')
  ) {
    return trimmed;
  }

  const uploadToken = '/image/upload/';
  const uploadIdx = trimmed.indexOf(uploadToken);
  if (uploadIdx === -1) return trimmed;

  const afterUpload = trimmed.slice(uploadIdx + uploadToken.length);
  // Check if transformation parameters already exist in the first path segment
  const firstSegment = afterUpload.split('/')[0] || '';
  if (
    firstSegment.includes('f_auto') ||
    firstSegment.includes('q_auto') ||
    /(^|,)w_\d+/.test(firstSegment)
  ) {
    return trimmed;
  }

  const prefix = trimmed.slice(0, uploadIdx + uploadToken.length);
  return `${prefix}f_auto,q_auto,w_${width}/${afterUpload}`;
}

const CategoryFallbackSvg: React.FC<{
  fallbackType: SmartImageFallbackType;
  fallbackText?: string;
  className?: string;
}> = ({ fallbackType, fallbackText, className = '' }) => {
  if (fallbackType === 'avatar') {
    const initials = (fallbackText || 'P')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s.charAt(0).toUpperCase())
      .join('');
    return (
      <div
        className={`flex items-center justify-center bg-[#EDF7F0] text-[#14532D] font-bold select-none w-full h-full ${className}`}
        role="img"
        aria-label={fallbackText || 'Store avatar'}
      >
        {fallbackText ? (
          <span className="text-sm sm:text-base tracking-tight">{initials || 'P'}</span>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-1/2 h-1/2 text-[#166534]"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 9l9-6 9 6v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 22V12h6v10" />
          </svg>
        )}
      </div>
    );
  }

  if (fallbackType === 'qr') {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-50 text-slate-400 border border-slate-200 w-full h-full p-2 ${className}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-7 h-7 text-slate-400"
          stroke="currentColor"
          strokeWidth="1.75"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (fallbackType === 'banner' || fallbackType === 'hero') {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#F6FAF7] via-[#EBF5EE] to-[#DCECE1] text-[#14532D]/40 w-full h-full ${className}`}
      >
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className="w-12 h-12"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="6" y="10" width="36" height="28" rx="4" />
          <circle cx="17" cy="20" r="3.5" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 33l10-9 7 6 6-5 9 8"
          />
        </svg>
      </div>
    );
  }

  // 'product' | 'item' default
  return (
    <div
      className={`flex items-center justify-center bg-[#F6FAF7] text-[#166534]/45 w-full h-full ${className}`}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className="w-8 h-8"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 10h16l-1.5 14h-13L8 10z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 10V8a4 4 0 018 0v2"
        />
      </svg>
    </div>
  );
};

/**
 * SmartImage:
 * - Auto-optimizes Cloudinary URLs (`f_auto,q_auto,w_800` or `w_400` for thumbnails)
 * - Uses `loading="lazy"` and `decoding="async"` by default (or `eager` + `fetchPriority="high"` when `priority` is true)
 * - Renders clean category-matched inline SVG fallback on error or missing URL
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  fallbackType = 'product',
  fallbackText,
  thumbnail = false,
  cloudinaryWidth,
  priority = false,
  className = '',
  wrapperClassName = '',
  loading,
  decoding,
  referrerPolicy,
  onError,
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);

  const targetWidth =
    cloudinaryWidth ?? (thumbnail || fallbackType === 'avatar' ? 400 : 800);
  const optimizedSrc = optimizeCloudinaryUrl(src, targetWidth);

  useEffect(() => {
    setHasError(false);
  }, [optimizedSrc]);

  if (!optimizedSrc || hasError) {
    if (fallbackType === 'none') return null;
    return (
      <CategoryFallbackSvg
        fallbackType={fallbackType}
        fallbackText={fallbackText}
        className={`${wrapperClassName} ${className}`}
      />
    );
  }

  return (
    <img
      src={optimizedSrc}
      alt={alt}
      loading={priority ? 'eager' : loading || 'lazy'}
      decoding={decoding || 'async'}
      fetchPriority={priority ? 'high' : undefined}
      referrerPolicy={referrerPolicy || 'no-referrer'}
      className={className}
      onError={(e) => {
        setHasError(true);
        if (onError) onError(e);
      }}
      {...rest}
    />
  );
};
