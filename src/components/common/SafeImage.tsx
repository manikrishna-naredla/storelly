import React, { useState, useRef, useEffect } from 'react';
import { Image as ImageIcon, Package, User } from 'lucide-react';
import { optimizeCloudinaryUrl } from './SmartImage';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackType?: 'avatar' | 'banner' | 'product' | 'item' | 'none';
  containerClassName?: string;
  showSkeleton?: boolean;
  thumbnail?: boolean;
  priority?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackType = 'product',
  containerClassName = '',
  className = '',
  loading = 'lazy',
  showSkeleton = true,
  thumbnail = false,
  priority = false,
  onLoad,
  onError,
  ...props
}) => {
  const [error, setError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const optimizedSrc = optimizeCloudinaryUrl(
    src,
    thumbnail || fallbackType === 'avatar' ? 400 : 800
  );

  useEffect(() => {
    setError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [optimizedSrc]);

  if (!optimizedSrc || error) {
    if (fallbackType === 'none') return null;
    return (
      <div
        className={`bg-gradient-to-br from-[#F6FAF7] to-[#E6F1EA] flex items-center justify-center text-[#14532D]/50 select-none overflow-hidden ${className} ${containerClassName}`}
        role="img"
        aria-label={alt || 'Fallback placeholder'}
      >
        {fallbackType === 'avatar' && <User className="w-1/2 h-1/2 opacity-60 stroke-[1.5] text-[#166534]" />}
        {(fallbackType === 'product' || fallbackType === 'item') && (
          <Package className="w-1/2 h-1/2 opacity-60 stroke-[1.5] text-[#166534]" />
        )}
        {fallbackType === 'banner' && <ImageIcon className="w-1/4 h-1/4 opacity-50 stroke-[1.5] text-[#166534]" />}
      </div>
    );
  }

  const defaultObjectFit =
    !className.includes('object-') &&
    (fallbackType === 'product' || fallbackType === 'item' || fallbackType === 'avatar')
      ? 'object-contain object-center'
      : '';

  return (
    <div className={`relative overflow-hidden ${containerClassName}`}>
      {!isLoaded && showSkeleton && (
        <div className={`absolute inset-0 bg-[#F6FAF7] flex items-center justify-center text-[#166534]/30 animate-pulse ${className}`}>
          {fallbackType === 'avatar' && <User className="w-1/3 h-1/3 opacity-40" />}
          {(fallbackType === 'product' || fallbackType === 'item') && <Package className="w-1/3 h-1/3 opacity-40" />}
          {fallbackType === 'banner' && <ImageIcon className="w-1/6 h-1/6 opacity-40" />}
        </div>
      )}
      <img
        ref={imgRef}
        src={optimizedSrc}
        alt={alt || ''}
        loading={priority ? 'eager' : loading}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          setIsLoaded(true);
          if (onLoad) onLoad(e);
        }}
        onError={(e) => {
          setError(true);
          if (onError) onError(e);
        }}
        className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'} ${defaultObjectFit} ${className}`}
        {...props}
      />
    </div>
  );
};
