import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrencyCode,
  getCurrencyMeta,
} from '../../utils/currencyHelper';

interface CurrencySwitcherPillProps {
  value: SupportedCurrencyCode;
  onChange: (code: SupportedCurrencyCode) => void;
  variant?: 'light' | 'overlay';
  align?: 'left' | 'right';
  className?: string;
}

export const CurrencySwitcherPill: React.FC<CurrencySwitcherPillProps> = ({
  value,
  onChange,
  variant = 'light',
  align = 'right',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const currentMeta = getCurrencyMeta(value);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const buttonClasses =
    variant === 'overlay'
      ? 'h-9 px-3 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white border border-white/25 shadow-md text-xs font-bold flex items-center gap-1.5 transition cursor-pointer'
      : 'h-9 px-3 rounded-full bg-white hover:bg-[#EDF7F0] text-[#14532D] border border-[#CFE3D5] shadow-xs text-xs font-bold flex items-center gap-1.5 transition cursor-pointer';

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Select currency (current: ${currentMeta.code})`}
        className={buttonClasses}
      >
        <Globe className={`w-3.5 h-3.5 ${variant === 'overlay' ? 'text-emerald-200' : 'text-[#166534]'}`} />
        <span className="whitespace-nowrap">{currentMeta.shortLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Available currencies"
          className={`absolute top-full mt-2 z-50 w-52 bg-white rounded-2xl shadow-2xl border border-slate-200 py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
            Display Currency
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {SUPPORTED_CURRENCIES.map((item) => {
              const isSelected = item.code === value;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(item.code);
                    setIsOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#EDF7F0] text-[#14532D] font-bold'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-sm leading-none" aria-hidden="true">
                      {item.flag}
                    </span>
                    <span className="font-bold whitespace-nowrap">{item.shortLabel}</span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {item.regionLabel}
                    </span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#166534] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
