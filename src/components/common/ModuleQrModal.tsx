import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  MessageCircle,
  Sparkles,
  Printer,
  Smartphone,
} from 'lucide-react';
import QRCode from 'qrcode';
import { QRCodeSVG } from 'qrcode.react';

export interface ModuleQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  url: string;
  captionUrl?: string;
  businessName?: string;
  logoUrl?: string;
  accentColor?: 'indigo' | 'emerald' | 'purple' | 'blue' | 'rose' | 'amber';
}

function appendQrTrackingParam(rawUrl: string): string {
  if (!rawUrl) return '';
  if (/[?&]src=qr\b/i.test(rawUrl)) return rawUrl;
  return `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}src=qr`;
}

export const ModuleQrModal: React.FC<ModuleQrModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  url,
  captionUrl,
  businessName,
  logoUrl,
}) => {
  const [copied, setCopied] = useState(false);
  const [qrPngDataUrl, setQrPngDataUrl] = useState<string>('');
  const [printMode, setPrintMode] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const qrEncodedUrl = appendQrTrackingParam(url);
  const displayUrl = (captionUrl || url || '').replace(/^https?:\/\//, '');

  useEffect(() => {
    if (!isOpen || !qrEncodedUrl) return;

    let isMounted = true;

    QRCode.toDataURL(qrEncodedUrl, {
      width: 640,
      margin: 2,
      color: {
        dark: '#14532D',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    })
      .then((dataUri) => {
        if (isMounted) {
          setQrPngDataUrl(dataUri);
        }
      })
      .catch((err) => {
        console.error('Failed to generate module QR:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, qrEncodedUrl]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQr = () => {
    if (qrPngDataUrl) {
      const a = document.createElement('a');
      a.href = qrPngDataUrl;
      const safeTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
      a.download = `${safeTitle}-qr.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    const svg = svgRef.current;
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 1000;
      canvas.height = 1000;
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 60, 60, 880, 880);
        const pngFile = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        const safeTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
        a.download = `${safeTitle}-qr.png`;
        a.href = pngFile;
        a.click();
      }
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handlePrintStandee = () => {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${businessName || 'PageBee.in'} — ${title}\n${subtitle ? `${subtitle}\n\n` : '\n'}Open directly:\n${url}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:static print:bg-white print:p-0">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 text-[#0F172A] max-h-[92vh] overflow-y-auto print:max-w-none print:max-h-none print:shadow-none print:border-0 print:rounded-none print:p-0">
        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            setPrintMode(false);
            onClose();
          }}
          aria-label="Close dialog"
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer print:hidden"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Printable A4 Counter Standee Preview (visible in print & when toggled) */}
        <div
          className={`${
            printMode ? 'block' : 'hidden print:block'
          } bg-white border-4 border-[#14532D] rounded-3xl p-8 text-center space-y-6 print:min-h-[260mm] print:flex print:flex-col print:justify-between`}
        >
          <div className="space-y-2">
            {businessName && (
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#166534]">
                {businessName}
              </p>
            )}
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          <div className="bg-[#F6FAF7] border-2 border-[#14532D]/20 rounded-3xl p-6 inline-flex flex-col items-center gap-3 mx-auto">
            {qrPngDataUrl ? (
              <img
                src={qrPngDataUrl}
                alt={`${title} QR Code`}
                className="w-60 h-60 object-contain rounded-xl bg-white p-2 border border-slate-200"
              />
            ) : (
              <QRCodeSVG value={qrEncodedUrl} size={220} level="H" includeMargin={true} />
            )}
            <p className="text-sm font-extrabold text-[#14532D]">
              Scan with your phone camera
            </p>
            <p className="text-[11px] font-mono font-bold text-slate-600 break-all bg-white px-3 py-1 rounded-lg border border-slate-200">
              {displayUrl}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200 text-xs font-semibold text-slate-500">
            Powered by <span className="font-extrabold text-[#14532D]">PageBee.in</span>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print A4 Standee
            </button>
            <button
              type="button"
              onClick={() => setPrintMode(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Back to QR Card
            </button>
          </div>
        </div>

        {/* Standard Interactive Modal View (hidden while printing) */}
        <div className={printMode ? 'hidden' : 'block print:hidden'}>
          <div className="text-center space-y-1 mb-5 pr-6">
            {badge && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border bg-[#F6FAF7] text-[#14532D] border-[#14532D]/20 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{badge}</span>
              </div>
            )}
            <h3 className="text-lg sm:text-xl font-black text-[#0F172A] font-heading leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                {subtitle}
              </p>
            )}
          </div>

          {/* QR Code Scannable Container */}
          <div className="flex flex-col items-center bg-[#F6FAF7] border border-[#14532D]/15 rounded-2xl p-5 mb-5 text-center">
            <div className="bg-white p-3 rounded-2xl shadow-xs border border-slate-200 mb-3 relative group">
              {qrPngDataUrl ? (
                <img
                  src={qrPngDataUrl}
                  alt={`${title} QR Code`}
                  className="w-48 h-48 object-contain rounded-lg transition-transform duration-200 group-hover:scale-105"
                />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center">
                  <QRCodeSVG
                    ref={svgRef}
                    value={qrEncodedUrl}
                    size={192}
                    level="H"
                    includeMargin={true}
                    imageSettings={
                      logoUrl
                        ? {
                            src: logoUrl,
                            x: undefined,
                            y: undefined,
                            height: 32,
                            width: 32,
                            excavate: true,
                          }
                        : undefined
                    }
                  />
                </div>
              )}
              <span className="absolute bottom-2 right-2 bg-[#14532D] text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">
                QR Tracked
              </span>
            </div>

            <div className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#166534]" />
              <span>Scan with phone camera to open</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Scans from this QR are automatically counted in Module Analytics
            </p>

            {/* Download & Print A4 Standee Row */}
            <div className="grid grid-cols-2 gap-2 w-full mt-4">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-xs font-bold rounded-xl shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#14532D]" />
                <span>Download PNG</span>
              </button>

              <button
                type="button"
                onClick={handlePrintStandee}
                className="py-2.5 px-3 bg-[#14532D] hover:bg-[#166534] text-white text-xs font-bold rounded-xl shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print A4 Standee</span>
              </button>
            </div>
          </div>

          {/* Link Display and Copy Action */}
          <div className="space-y-1.5 mb-4">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Standalone Module URL
            </label>
            <div className="flex items-center bg-[#F6FAF7] border border-slate-200 rounded-2xl p-2 gap-2">
              <input
                type="text"
                readOnly
                value={url}
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className="w-full bg-transparent font-mono text-xs text-[#0F172A] font-semibold focus:outline-none select-all truncate px-1"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer shadow-2xs ${
                  copied
                    ? 'bg-[#14532D] text-white'
                    : 'bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A]'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Action Buttons: WhatsApp and Open Live */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-[#F6FAF7] hover:bg-emerald-50 text-[#14532D] border border-[#14532D]/20 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 text-[#166534]" />
              <span>Share WhatsApp</span>
            </a>

            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Live Page</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
