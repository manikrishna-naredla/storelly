import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Official-style UPI tricolor chevron emblem + bold UPI mark
 */
export const UpiBrandIcon: React.FC<IconProps & { showText?: boolean }> = ({
  className = '',
  size = 24,
  showText = true,
}) => (
  <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#F8FAFC" />
      <path d="M17.5 6L26 18L13.5 30L17.5 6Z" fill="#097939" />
      <path d="M12.5 6L21 18L8.5 30L12.5 6Z" fill="#F47920" />
    </svg>
    {showText && (
      <span className="font-sans font-black tracking-tight text-slate-900 text-sm leading-none">
        UPI
      </span>
    )}
  </span>
);

/**
 * Google Pay (GPay) — 4-color Google 'G' emblem + Pay mark
 */
export const GPayBrandIcon: React.FC<IconProps & { showText?: boolean }> = ({
  className = '',
  size = 22,
  showText = true,
}) => (
  <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M43.6 20.1H42V20H24V28H35.3C33.7 32.7 29.2 36 24 36C17.4 36 12 30.6 12 24C12 17.4 17.4 12 24 12C27.1 12 29.8 13.1 32 15L37.7 9.3C34.1 6 29.3 4 24 4C13 4 4 13 4 24C4 35 13 44 24 44C35 44 43.6 36 43.6 24C43.6 22.7 43.5 21.4 43.6 20.1Z"
        fill="#FBBC04"
      />
      <path
        d="M6.3 14.7L12.9 19.5C14.7 15.1 18.9 12 24 12C27.1 12 29.8 13.1 32 15L37.7 9.3C34.1 6 29.3 4 24 4C16.3 4 9.7 8.4 6.3 14.7Z"
        fill="#EA4335"
      />
      <path
        d="M24 44C29.2 44 33.9 42.1 37.5 38.9L31.2 33.8C29.2 35.2 26.7 36 24 36C18.9 36 14.6 32.8 12.9 28.4L6.3 33.5C9.7 39.7 16.3 44 24 44Z"
        fill="#34A853"
      />
      <path
        d="M43.6 24C43.6 22.7 43.4 21.3 43.2 20H24V28H35.3C34.5 30.4 33.1 32.4 31.2 33.8L37.5 38.9C41.2 35.4 43.6 30.2 43.6 24Z"
        fill="#4285F4"
      />
    </svg>
    {showText && (
      <span className="font-sans font-bold tracking-tight text-slate-900 text-sm leading-none">
        GPay
      </span>
    )}
  </span>
);

/**
 * PhonePe — Royal purple (#5F259F) badge + Pe emblem
 */
export const PhonePeBrandIcon: React.FC<IconProps & { showText?: boolean }> = ({
  className = '',
  size = 24,
  showText = true,
}) => (
  <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="100" height="100" rx="24" fill="#5F259F" />
      <path
        d="M52 25V34H45C42.8 34 41 35.8 41 38V44H52V52H41V74H32V25H52Z"
        fill="#FFFFFF"
      />
      <path
        d="M52 44H63C68.5 44 73 48.5 73 54C73 59.5 68.5 64 63 64H52V44ZM52 52V56H62C63.1 56 64 55.1 64 54C64 52.9 63.1 52 62 52H52Z"
        fill="#FFFFFF"
      />
      <path d="M61 64L72 74H61L51 64H61Z" fill="#FFFFFF" />
    </svg>
    {showText && (
      <span className="font-sans font-extrabold tracking-tight text-[#5F259F] text-sm leading-none">
        PhonePe
      </span>
    )}
  </span>
);

/**
 * Paytm — Deep navy (#002970) + Sky blue (#00BAF2) Paytm mark
 */
export const PaytmBrandIcon: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <span className={`inline-flex items-center gap-1 shrink-0 ${className}`}>
    <svg
      width={Math.round(size * 3.1)}
      height={size}
      viewBox="0 0 78 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="38" height="24" rx="5" fill="#002970" />
      <text
        x="19"
        y="16.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        Pay
      </text>
      <rect x="40" width="38" height="24" rx="5" fill="#00BAF2" />
      <text
        x="59"
        y="16.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        tm
      </text>
    </svg>
  </span>
);

/**
 * BHIM — Signature saffron (#F47920) & green (#008C45) arrow emblem + BHIM mark
 */
export const BhimBrandIcon: React.FC<IconProps & { showText?: boolean }> = ({
  className = '',
  size = 24,
  showText = true,
}) => (
  <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#F8FAFC" />
      <path d="M18.5 6.5L27 18L14.5 29.5L18.5 6.5Z" fill="#008C45" />
      <path d="M13 6.5L21.5 18L9 29.5L13 6.5Z" fill="#F47920" />
    </svg>
    {showText && (
      <span className="font-sans font-extrabold tracking-tight text-sm leading-none">
        <span className="text-[#002970]">BHIM</span>
      </span>
    )}
  </span>
);

interface UpiPaymentsStripProps {
  label?: string;
  compact?: boolean;
  centered?: boolean;
  align?: 'start' | 'center' | 'responsive';
  className?: string;
}

/**
 * High-contrast "Direct 0% Fee Payments" strip for Landing, Pricing, and Checkout Modals
 */
export const UpiPaymentsStrip: React.FC<UpiPaymentsStripProps> = ({
  label = 'Direct 0% Fee Payments',
  compact = false,
  centered = false,
  align,
  className = '',
}) => {
  const pillClass = compact
    ? 'h-9 px-3 rounded-lg border border-slate-200 bg-white shadow-xs flex items-center gap-2 text-xs font-bold text-slate-800 whitespace-nowrap'
    : 'h-11 sm:h-12 px-4 rounded-xl border border-slate-200 bg-white shadow-sm flex items-center gap-2.5 text-sm font-bold text-slate-800 whitespace-nowrap';

  const iconSize = compact ? 18 : 22;
  const resolvedAlign = align ?? (centered ? 'center' : 'start');
  const outerAlignClass =
    resolvedAlign === 'center'
      ? 'items-center text-center'
      : resolvedAlign === 'responsive'
      ? 'items-center text-center lg:items-start lg:text-left'
      : 'items-start text-left';
  const rowAlignClass =
    resolvedAlign === 'center'
      ? 'justify-center'
      : resolvedAlign === 'responsive'
      ? 'justify-center lg:justify-start'
      : 'justify-start';

  return (
    <div className={`flex flex-col ${outerAlignClass} gap-2.5 ${className}`}>
      <div className="inline-flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#166534] shrink-0" aria-hidden="true" />
        <span className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
          {label}
        </span>
      </div>
      <div className={`flex flex-wrap items-center gap-2.5 ${rowAlignClass}`}>
        <div className={pillClass} title="Google Pay (GPay)">
          <GPayBrandIcon size={iconSize} />
        </div>
        <div className={pillClass} title="PhonePe">
          <PhonePeBrandIcon size={iconSize} />
        </div>
        <div className={pillClass} title="Paytm">
          <PaytmBrandIcon size={compact ? 18 : 22} />
        </div>
        <div className={pillClass} title="BHIM UPI">
          <BhimBrandIcon size={iconSize} />
        </div>
        <div className={pillClass} title="Unified Payments Interface (UPI)">
          <UpiBrandIcon size={iconSize} />
        </div>
      </div>
    </div>
  );
};
