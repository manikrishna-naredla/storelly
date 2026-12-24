import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  PlayCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { BusinessProfile } from '../../types';
import type {
  CoachingPdfItem,
  SpecializedTemplateId,
} from '../../types/specializedTemplates';
import {
  buildCleanPhoneDigits,
  getBgPresetMeta,
  resolveSpecializedData,
  safeExternalUrl,
} from '../../utils/specializedTemplateDefaults';
import { getCanonicalPageBeeUrl } from '../../services/firebaseService';
import { upsertPageLead } from '../../services/growthModulesService';
import { notifyCrmUpdated } from '../../services/crmSyncService';

interface SpecializedPublicPageViewProps {
  business: BusinessProfile;
  isOwner?: boolean;
  onBackToDashboard?: () => void;
}

type ActiveModalState =
  | null
  | { type: 'rsvp' }
  | { type: 'site_visit'; propertyTitle?: string }
  | { type: 'quote' }
  | { type: 'pdf_gate'; pdf: CoachingPdfItem }
  | { type: 'grievance' }
  | { type: 'volunteer_id' }
  | { type: 'qr_modal'; title: string; subtitle: string };

export const SpecializedPublicPageView: React.FC<SpecializedPublicPageViewProps> = ({
  business,
  isOwner = false,
  onBackToDashboard,
}) => {
  const templateId = business.specializedTemplate as SpecializedTemplateId;
  const data = useMemo(() => resolveSpecializedData(business), [business]);
  const bgMeta = getBgPresetMeta(data.theme.bgPreset);
  const accent = data.theme.accentColor || '#14532D';
  const liveUrl = getCanonicalPageBeeUrl(business);

  const [modal, setModal] = useState<ActiveModalState>(null);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formExtra1, setFormExtra1] = useState('');
  const [formExtra2, setFormExtra2] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    heading: string;
    message: string;
    qrDataUrl?: string;
    passCode?: string;
    unlockedPdfUrl?: string;
  } | null>(null);

  const [menuCategory, setMenuCategory] = useState<string>('All');
  const [pageQrUrl, setPageQrUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(liveUrl, {
      width: 480,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then(setPageQrUrl)
      .catch(() => {});
  }, [liveUrl]);

  const openModal = (next: ActiveModalState) => {
    setFormName('');
    setFormPhone('');
    setFormExtra1('');
    setFormExtra2('');
    setFormError(null);
    setSuccessData(null);
    setModal(next);
  };

  const closeModal = () => {
    setModal(null);
    setSuccessData(null);
    setFormError(null);
  };

  const saveLeadToCrm = async (params: {
    name: string;
    phone: string;
    tags: string[];
    passCode?: string;
  }) => {
    try {
      await upsertPageLead({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        name: params.name,
        phone: params.phone,
        source: 'custom_form',
        tags: params.tags,
        lastPassCode: params.passCode,
      });
      notifyCrmUpdated(business.id);
    } catch {
      // Non-blocking so user confirmation always succeeds smoothly
    }
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal || modal.type === 'qr_modal') return;
    setFormError(null);

    const cleanName = formName.trim();
    const digits = formPhone.replace(/\D/g, '');
    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setFormError('Please enter a valid 10-digit WhatsApp / mobile number.');
      return;
    }

    setFormSubmitting(true);
    try {
      const code = `PB-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

      if (modal.type === 'rsvp') {
        const guests = formExtra1 || '1';
        await saveLeadToCrm({
          name: cleanName,
          phone: digits,
          tags: ['Wedding RSVP', `${guests} Guest(s)`],
          passCode: code,
        });
        const qrPayload = `${business.slug}|RSVP|${code}|${cleanName}|Guests:${guests}`;
        const qrDataUrl = data.wedding?.rsvpQrEnabled
          ? await QRCode.toDataURL(qrPayload, { width: 320, margin: 2 })
          : undefined;
        setSuccessData({
          heading: 'RSVP Confirmed!',
          message: `Thank you ${cleanName}. Your attendance for ${guests} guest(s) is confirmed.`,
          qrDataUrl,
          passCode: code,
        });
      } else if (modal.type === 'site_visit') {
        await saveLeadToCrm({
          name: cleanName,
          phone: digits,
          tags: ['Site Visit Enquiry', modal.propertyTitle || 'Property', formExtra1 || 'Any Date'].filter(Boolean),
        });
        setSuccessData({
          heading: 'Free Site Visit Requested!',
          message: `Our team will confirm your ${formExtra1 || 'preferred'} visit slot on WhatsApp shortly. Zero booking fee.`,
        });
      } else if (modal.type === 'quote') {
        await saveLeadToCrm({
          name: cleanName,
          phone: digits,
          tags: ['Print Quote', formExtra1 || 'Custom Print'].filter(Boolean),
        });
        setSuccessData({
          heading: 'Quote Request Sent!',
          message: `Thank you ${cleanName}. Our studio will send pricing and proof details on WhatsApp.`,
        });
      } else if (modal.type === 'pdf_gate') {
        await saveLeadToCrm({
          name: cleanName,
          phone: digits,
          tags: ['Free PDF Download', modal.pdf.title],
        });
        setSuccessData({
          heading: 'Your Free PDF is Ready!',
          message: 'Click below to download immediately — zero payment required.',
          unlockedPdfUrl: safeExternalUrl(modal.pdf.pdfUrl) || modal.pdf.pdfUrl,
        });
      } else if (modal.type === 'grievance') {
        await saveLeadToCrm({
          name: cleanName,
          phone: digits,
          tags: ['Public Grievance', formExtra1 || 'General Area', code],
          passCode: code,
        });
        setSuccessData({
          heading: 'Request Logged in Office CRM',
          message: `Reference ID: ${code}. Our team has received your submission and will follow up.`,
          passCode: code,
        });
      } else if (modal.type === 'volunteer_id') {
        await saveLeadToCrm({
          name: cleanName,
          phone: digits,
          tags: ['Volunteer ID', formExtra1 || 'Member'],
          passCode: code,
        });
        const qrDataUrl = await QRCode.toDataURL(
          `${business.slug}|VOLUNTEER|${code}|${cleanName}`,
          { width: 320, margin: 2 }
        );
        setSuccessData({
          heading: 'Volunteer QR ID Issued!',
          message: `Welcome ${cleanName}. Show this QR ID pass at events and seva drives.`,
          qrDataUrl,
          passCode: code,
        });
      }
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDownloadQrPng = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderServiceIcon = (iconKey: string) => {
    switch (iconKey) {
      case 'cards':
        return <CreditCard className="w-5 h-5" style={{ color: accent }} />;
      case 'flex':
        return <Printer className="w-5 h-5" style={{ color: accent }} />;
      case 'stickers':
        return <Tag className="w-5 h-5" style={{ color: accent }} />;
      default:
        return <Layers className="w-5 h-5" style={{ color: accent }} />;
    }
  };

  const isCustomCover =
    data.theme.bgPreset === 'custom_image' && Boolean(data.theme.customCoverImage);

  // Subtle top bar for verified owner ONLY (never rendered for guests!)
  const ownerBar = isOwner && onBackToDashboard && (
    <div className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur-md text-white px-4 py-2.5 flex items-center justify-between border-b border-white/10">
      <button
        type="button"
        onClick={onBackToDashboard}
        className="inline-flex items-center gap-2 text-xs font-semibold hover:text-emerald-300 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Edit Page
      </button>
      <span className="text-[11px] text-slate-300 font-mono truncate max-w-[200px]">
        pagebee.in/{business.slug}
      </span>
    </div>
  );

  // =========================================================================
  // 1. WEDDINGS & FUNCTIONS PUBLIC PAGE
  // =========================================================================
  const renderWedding = () => {
    const w = data.wedding!;
    const mapsLink = safeExternalUrl(w.mapsUrl);
    return (
      <div className="space-y-5">
        <div className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-64 sm:h-72 bg-slate-200">
            <img
              src={w.bannerImage}
              alt={w.coupleNames}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-200">
                Wedding Invitation
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-1">{w.coupleNames}</h1>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <p className={`text-sm leading-relaxed ${bgMeta.textMutedClass}`}>{w.invitationLine}</p>

            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t ${bgMeta.borderClass}`}>
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accent }} />
                <div>
                  <p className="font-semibold tabular-nums">{w.eventDate}</p>
                  <p className={bgMeta.textMutedClass}>{w.eventTime}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accent }} />
                <div>
                  <p className="font-semibold">{w.venueName}</p>
                  <p className={bgMeta.textMutedClass}>{w.venueAddress}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              {w.rsvpEnabled && (
                <button
                  type="button"
                  onClick={() => openModal({ type: 'rsvp' })}
                  className="flex-1 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer hover:opacity-95 transition-opacity"
                  style={{ backgroundColor: accent }}
                >
                  RSVP Now (Free QR Pass)
                </button>
              )}
              {mapsLink && (
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-3 rounded-xl text-sm font-semibold border ${bgMeta.borderClass}`}
                >
                  <MapPin className="w-4 h-4" /> Venue Map
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Function Schedule */}
        {w.schedule.length > 0 && (
          <div className={`rounded-3xl border p-5 sm:p-6 shadow-xs ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold mb-4">Function Schedule</h2>
            <div className="space-y-4">
              {w.schedule.map((ev) => (
                <div
                  key={ev.id}
                  className={`pb-4 last:pb-0 border-b last:border-b-0 ${bgMeta.borderClass}`}
                >
                  <p className="text-sm font-bold">{ev.title}</p>
                  <p className={`text-xs mt-1 tabular-nums ${bgMeta.textMutedClass}`}>
                    {ev.date} · {ev.time} · {ev.venue}
                  </p>
                  {ev.notes && <p className={`text-xs mt-1 ${bgMeta.textMutedClass}`}>{ev.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Photo Gallery */}
        {w.gallery.length > 0 && (
          <div className={`rounded-3xl border p-5 sm:p-6 shadow-xs ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold mb-4">Photo Gallery</h2>
            <div className="grid grid-cols-2 gap-3">
              {w.gallery.filter((g) => g.url).map((g) => (
                <div key={g.id} className="rounded-xl overflow-hidden bg-slate-200">
                  <img
                    src={g.url}
                    alt={g.caption || 'Wedding moment'}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 sm:h-44 object-cover"
                  />
                  {g.caption && (
                    <p className={`text-[11px] font-medium p-2 ${bgMeta.textMutedClass}`}>
                      {g.caption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shareable QR */}
        <div className={`rounded-3xl border p-5 flex items-center justify-between gap-4 ${bgMeta.cardClass}`}>
          <div>
            <p className="text-sm font-bold">Share Invite QR</p>
            <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>Save or print on invitation cards</p>
          </div>
          <button
            type="button"
            onClick={() =>
              openModal({
                type: 'qr_modal',
                title: `${w.coupleNames} Invite QR`,
                subtitle: 'Guests can scan to view schedule, venue map & RSVP.',
              })
            }
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${bgMeta.borderClass}`}
          >
            <QrCode className="w-4 h-4" /> View QR
          </button>
        </div>
      </div>
    );
  };

  // =========================================================================
  // 2. REAL ESTATE AGENTS & DEVELOPERS PUBLIC PAGE
  // =========================================================================
  const renderRealEstate = () => {
    const r = data.real_estate!;
    const mapsLink = safeExternalUrl(r.mapsUrl);
    const videoLink = safeExternalUrl(r.videoTourUrl);
    const waDigits = buildCleanPhoneDigits(r.agentPhone || business.whatsapp || business.phone);

    return (
      <div className="space-y-5">
        <div className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-64 sm:h-72 bg-slate-200">
            <img
              src={r.heroImage}
              alt={r.heroTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-xs font-medium text-emerald-200">{r.agencyName}</p>
              <h1 className="text-2xl font-bold mt-0.5 leading-tight">{r.heroTitle}</h1>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold tabular-nums" style={{ color: accent }}>
                {r.heroPrice}
              </span>
              <span className={`text-sm font-semibold tabular-nums ${bgMeta.textMutedClass}`}>
                {r.heroArea} · {r.heroLocation}
              </span>
            </div>

            <div className={`grid grid-cols-3 gap-2 pt-2 border-t ${bgMeta.borderClass}`}>
              <button
                type="button"
                onClick={() => scrollToSection('re-gallery')}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
              >
                <ImageIcon className="w-4 h-4" style={{ color: accent }} />
                Photos
              </button>
              {videoLink ? (
                <a
                  href={videoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-semibold ${bgMeta.borderClass}`}
                >
                  <PlayCircle className="w-4 h-4" style={{ color: accent }} />
                  Video
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => scrollToSection('re-listings')}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
                >
                  <Layers className="w-4 h-4" style={{ color: accent }} />
                  Listings
                </button>
              )}
              {mapsLink ? (
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-semibold ${bgMeta.borderClass}`}
                >
                  <MapPin className="w-4 h-4" style={{ color: accent }} />
                  Location
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openModal({ type: 'site_visit', propertyTitle: r.heroTitle })}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
                >
                  <MapPin className="w-4 h-4" style={{ color: accent }} />
                  Visit
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => openModal({ type: 'site_visit', propertyTitle: r.heroTitle })}
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                Book Site Visit
              </button>
              {waDigits && (
                <a
                  href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                    `Hi, I am interested in ${r.heroTitle} (${r.heroPrice}). Please share details.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-3 rounded-xl text-sm font-semibold border ${bgMeta.borderClass}`}
                >
                  <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Property Listings */}
        {r.properties.length > 0 && (
          <div id="re-listings" className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold">Available Properties</h2>
            {r.properties.map((prop) => (
              <div
                key={prop.id}
                className={`border rounded-2xl overflow-hidden flex flex-col sm:flex-row ${bgMeta.borderClass}`}
              >
                <img
                  src={prop.image}
                  alt={prop.title}
                  referrerPolicy="no-referrer"
                  className="w-full sm:w-44 h-40 sm:h-auto object-cover bg-slate-200 shrink-0"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold" style={{ color: accent }}>
                      {prop.propertyType} · {prop.areaLabel}
                    </p>
                    <h3 className="text-sm font-bold mt-0.5">{prop.title}</h3>
                    <p className={`text-xs mt-1 ${bgMeta.textMutedClass}`}>
                      {prop.location}
                      {prop.highlights ? ` · ${prop.highlights}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <span className="text-base font-extrabold tabular-nums">{prop.priceLabel}</span>
                    <button
                      type="button"
                      onClick={() => openModal({ type: 'site_visit', propertyTitle: prop.title })}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: accent }}
                    >
                      Book Visit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {r.gallery.length > 0 && (
          <div id="re-gallery" className={`rounded-3xl border p-5 sm:p-6 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold mb-4">Project Gallery</h2>
            <div className="grid grid-cols-2 gap-3">
              {r.gallery.filter((g) => g.url).map((g) => (
                <img
                  key={g.id}
                  src={g.url}
                  alt={g.caption || 'Property photo'}
                  referrerPolicy="no-referrer"
                  className="w-full h-36 sm:h-44 object-cover rounded-xl bg-slate-200"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // 3. PRINTING SHOPS & DESIGN AGENCIES PUBLIC PAGE
  // =========================================================================
  const renderPrintingAgency = () => {
    const p = data.printing_agency!;
    const phoneDigits = p.phone.replace(/\D/g, '');
    return (
      <div className="space-y-5">
        <div className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-52 sm:h-60 bg-slate-200">
            <img
              src={p.bannerImage}
              alt={p.studioName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-200">
                Print & Design Studio
              </p>
              <h1 className="text-2xl font-bold mt-0.5">{p.studioName}</h1>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <p className={`text-sm ${bgMeta.textMutedClass}`}>{p.tagline}</p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => openModal({ type: 'quote' })}
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                Get Quote
              </button>
              {phoneDigits && (
                <a
                  href={`tel:${phoneDigits}`}
                  className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold border ${bgMeta.borderClass}`}
                >
                  <Phone className="w-4 h-4" /> Call Now
                </a>
              )}
            </div>
          </div>
        </div>

        {/* 4-Icon Services Grid */}
        <div className={`rounded-3xl border p-5 sm:p-6 ${bgMeta.cardClass}`}>
          <h2 className="text-base font-bold mb-4">Our Services</h2>
          <div className="grid grid-cols-2 gap-3">
            {p.services.map((srv) => (
              <div key={srv.id} className={`p-4 rounded-2xl border ${bgMeta.borderClass}`}>
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center mb-2.5">
                  {renderServiceIcon(srv.iconKey)}
                </div>
                <p className="text-sm font-bold">{srv.title}</p>
                <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>{srv.subtitle}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Samples */}
        {p.samples.length > 0 && (
          <div className={`rounded-3xl border p-5 sm:p-6 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold mb-4">Recent Work Samples</h2>
            <div className="grid grid-cols-2 gap-3">
              {p.samples.map((s) => (
                <div key={s.id} className={`rounded-xl overflow-hidden border ${bgMeta.borderClass}`}>
                  <img
                    src={s.image}
                    alt={s.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover bg-slate-200"
                  />
                  <div className="p-2.5">
                    <p className="text-xs font-bold truncate">{s.title}</p>
                    <p className={`text-[11px] ${bgMeta.textMutedClass}`}>{s.category}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Print QR */}
        <div className={`rounded-3xl border p-5 flex items-center justify-between gap-4 ${bgMeta.cardClass}`}>
          <div>
            <p className="text-sm font-bold">Studio Print QR</p>
            <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>{p.address}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              openModal({
                type: 'qr_modal',
                title: `${p.studioName} Print QR`,
                subtitle: 'High-resolution QR for visiting cards, flex banners & counter standees.',
              })
            }
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${bgMeta.borderClass}`}
          >
            <QrCode className="w-4 h-4" /> Print QR
          </button>
        </div>
      </div>
    );
  };

  // =========================================================================
  // 4. COLLEGES, COACHING & TEACHERS PUBLIC PAGE
  // =========================================================================
  const renderCoaching = () => {
    const c = data.coaching!;
    return (
      <div className="space-y-5">
        <div className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-56 bg-slate-200">
            <img
              src={c.photo}
              alt={c.educatorName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-200">
                Educator & Study Hub
              </p>
              <h1 className="text-2xl font-bold mt-0.5">{c.educatorName}</h1>
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <p className={`text-sm ${bgMeta.textMutedClass}`}>{c.courseTagline}</p>
            {c.instituteAddress && (
              <p className={`text-xs mt-2 flex items-center gap-1.5 ${bgMeta.textMutedClass}`}>
                <MapPin className="w-3.5 h-3.5" /> {c.instituteAddress}
              </p>
            )}
          </div>
        </div>

        {/* Free PDF Lead-Magnet Cards */}
        <div className={`rounded-3xl border p-5 sm:p-6 space-y-3 ${bgMeta.cardClass}`}>
          <div>
            <h2 className="text-base font-bold">Free Study Notes & Mock Tests</h2>
            <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>
              Enter your Name & WhatsApp for instant free download — no payment required.
            </p>
          </div>
          {c.pdfs.map((pdf) => (
            <div
              key={pdf.id}
              className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${bgMeta.borderClass}`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" style={{ color: accent }} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{pdf.title}</p>
                  <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>
                    {pdf.subject} · {pdf.pagesLabel || 'Free PDF'}
                  </p>
                  {pdf.description && (
                    <p className={`text-xs mt-1 ${bgMeta.textMutedClass}`}>{pdf.description}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => openModal({ type: 'pdf_gate', pdf })}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
                style={{ backgroundColor: accent }}
              >
                <Download className="w-4 h-4" /> Get PDF
              </button>
            </div>
          ))}
        </div>

        {/* Online Class Links */}
        {c.classLinks.length > 0 && (
          <div className={`rounded-3xl border p-5 sm:p-6 space-y-3 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold">Online Class Links</h2>
            {c.classLinks.map((cls) => {
              const link = safeExternalUrl(cls.url);
              return (
                <a
                  key={cls.id}
                  href={link || '#'}
                  target={link ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className={`flex items-center justify-between gap-3 p-4 rounded-2xl border hover:opacity-90 ${bgMeta.borderClass}`}
                >
                  <div>
                    <p className="text-sm font-bold">{cls.title}</p>
                    <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>{cls.schedule}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 shrink-0" style={{ color: accent }} />
                </a>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // 5. HOTELS, RESTAURANTS & DHABAS PUBLIC PAGE (Pay at Counter — No Cart!)
  // =========================================================================
  const renderRestaurant = () => {
    const rest = data.restaurant!;
    const categories = ['All', ...Array.from(new Set(rest.menuItems.map((i) => i.category)))];
    const visibleItems = rest.menuItems.filter(
      (i) => menuCategory === 'All' || i.category === menuCategory
    );

    return (
      <div className="space-y-5">
        <div className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-56 sm:h-64 bg-slate-200">
            <img
              src={rest.bannerImage}
              alt={rest.restaurantName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-200">
                Digital Table Menu
              </p>
              <h1 className="text-2xl font-bold mt-0.5">{rest.restaurantName}</h1>
            </div>
          </div>
          <div className="p-5 space-y-2">
            <p className={`text-sm ${bgMeta.textMutedClass}`}>{rest.tagline}</p>
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${bgMeta.textMutedClass}`}>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {rest.timing}
              </span>
              <span>·</span>
              <span className="font-semibold" style={{ color: accent }}>
                Pay at Counter
              </span>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = menuCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setMenuCategory(cat)}
                className={`px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active ? 'text-white border-transparent' : `${bgMeta.cardClass}`
                }`}
                style={active ? { backgroundColor: accent } : undefined}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Menu List */}
        <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${bgMeta.cardClass}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Our Menu</h2>
            <span className={`text-xs ${bgMeta.textMutedClass}`}>Pay at Counter</span>
          </div>
          <div className="divide-y divide-slate-200/70">
            {visibleItems.map((dish) => (
              <div key={dish.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3.5">
                <img
                  src={dish.image}
                  alt={dish.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl object-cover bg-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                        dish.isVeg ? 'border-emerald-700' : 'border-rose-700'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          dish.isVeg ? 'bg-emerald-700' : 'bg-rose-700'
                        }`}
                      />
                    </span>
                    <p className="text-sm font-bold truncate">{dish.name}</p>
                  </div>
                  {dish.description && (
                    <p className={`text-xs mt-0.5 line-clamp-2 ${bgMeta.textMutedClass}`}>
                      {dish.description}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-extrabold tabular-nums">₹{dish.price}</p>
                  {!dish.isAvailable && (
                    <p className="text-[10px] font-semibold text-rose-600">Sold out</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className={`text-xs pt-3 border-t ${bgMeta.borderClass} ${bgMeta.textMutedClass}`}>
            {rest.payAtCounterNote}
          </p>
        </div>

        {/* Table QR */}
        <div className={`rounded-3xl border p-5 flex items-center justify-between gap-4 ${bgMeta.cardClass}`}>
          <div>
            <p className="text-sm font-bold">Table QR Code</p>
            <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>Print & place on every table</p>
          </div>
          <button
            type="button"
            onClick={() =>
              openModal({
                type: 'qr_modal',
                title: `${rest.restaurantName} Menu QR`,
                subtitle: 'Scan at the table to browse live ₹ prices anytime.',
              })
            }
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${bgMeta.borderClass}`}
          >
            <QrCode className="w-4 h-4" /> Table QR
          </button>
        </div>
      </div>
    );
  };

  // =========================================================================
  // 6. LEADERS, PUBLIC FIGURES, TRUSTS & TEMPLES PUBLIC PAGE
  // =========================================================================
  const renderLeaderTrust = () => {
    const l = data.leader_trust!;
    return (
      <div className="space-y-5">
        {/* Portrait & Designation Header */}
        <div className={`rounded-3xl border p-6 text-center shadow-sm ${bgMeta.cardClass}`}>
          <img
            src={l.photo}
            alt={l.name}
            referrerPolicy="no-referrer"
            className="w-28 h-28 rounded-full object-cover mx-auto border-4 border-white shadow-md bg-slate-200"
          />
          <h1 className="text-2xl font-bold mt-4">{l.name}</h1>
          <p className="text-sm font-semibold mt-1" style={{ color: accent }}>
            {l.designation}
          </p>
          <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>{l.constituency}</p>
          <p className={`text-sm mt-3 max-w-md mx-auto leading-relaxed ${bgMeta.textMutedClass}`}>
            {l.bio}
          </p>

          {/* 4 Quick-Action Icon Buttons */}
          <div className="grid grid-cols-4 gap-2 mt-5">
            <button
              type="button"
              onClick={() => scrollToSection('lt-works')}
              className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-2xl border text-[11px] font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <Sparkles className="w-4 h-4" style={{ color: accent }} />
              Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('lt-awards')}
              className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-2xl border text-[11px] font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <Award className="w-4 h-4" style={{ color: accent }} />
              Awards
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('lt-gallery')}
              className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-2xl border text-[11px] font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <ImageIcon className="w-4 h-4" style={{ color: accent }} />
              Gallery
            </button>
            <button
              type="button"
              onClick={() => openModal({ type: 'grievance' })}
              className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-2xl border text-[11px] font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <ShieldCheck className="w-4 h-4" style={{ color: accent }} />
              Grievance
            </button>
          </div>

          {/* Highlighted Submit Request Button */}
          <div className="flex flex-col sm:flex-row gap-2.5 mt-5">
            <button
              type="button"
              onClick={() => openModal({ type: 'grievance' })}
              className="flex-1 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Submit Your Request
            </button>
            {l.volunteerPassEnabled && (
              <button
                type="button"
                onClick={() => openModal({ type: 'volunteer_id' })}
                className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-3 rounded-xl text-sm font-semibold border cursor-pointer ${bgMeta.borderClass}`}
              >
                <UserCheck className="w-4 h-4" /> Volunteer QR ID
              </button>
            )}
          </div>
        </div>

        {/* Achievements & Awards Timeline */}
        {l.awards.length > 0 && (
          <div id="lt-awards" className={`rounded-3xl border p-5 sm:p-6 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold mb-4">Achievements & Awards</h2>
            <div className="space-y-4">
              {l.awards.map((awd) => (
                <div
                  key={awd.id}
                  className={`flex items-start gap-3.5 pb-4 last:pb-0 border-b last:border-b-0 ${bgMeta.borderClass}`}
                >
                  <span
                    className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-lg bg-slate-100 shrink-0"
                    style={{ color: accent }}
                  >
                    {awd.year}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{awd.title}</p>
                    {awd.description && (
                      <p className={`text-xs mt-1 leading-relaxed ${bgMeta.textMutedClass}`}>
                        {awd.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Completed Works & Initiatives */}
        {l.works.length > 0 && (
          <div id="lt-works" className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold">Completed Works & Initiatives</h2>
            <div className="space-y-3">
              {l.works.map((w) => (
                <div
                  key={w.id}
                  className={`rounded-2xl overflow-hidden border ${bgMeta.borderClass}`}
                >
                  <img
                    src={w.image}
                    alt={w.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover bg-slate-200"
                  />
                  <div className="p-4">
                    <p className="text-sm font-bold">{w.title}</p>
                    <p className={`text-xs mt-0.5 flex items-center gap-1 ${bgMeta.textMutedClass}`}>
                      <MapPin className="w-3.5 h-3.5" /> {w.location}
                    </p>
                    {w.description && (
                      <p className={`text-xs mt-1.5 ${bgMeta.textMutedClass}`}>{w.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Photo Gallery */}
        {l.gallery.length > 0 && (
          <div id="lt-gallery" className={`rounded-3xl border p-5 sm:p-6 ${bgMeta.cardClass}`}>
            <h2 className="text-base font-bold mb-4">Photo Gallery</h2>
            <div className="grid grid-cols-2 gap-3">
              {l.gallery.filter((g) => g.url).map((g) => (
                <img
                  key={g.id}
                  src={g.url}
                  alt={g.caption || 'Community photo'}
                  referrerPolicy="no-referrer"
                  className="w-full h-36 sm:h-44 object-cover rounded-xl bg-slate-200"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`min-h-screen relative ${bgMeta.pageClass}`}
      style={
        isCustomCover
          ? {
              backgroundImage: `linear-gradient(rgba(15,23,42,0.72), rgba(15,23,42,0.82)), url(${data.theme.customCoverImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundAttachment: 'fixed',
            }
          : undefined
      }
    >
      {ownerBar}

      <main className="max-w-xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        {templateId === 'wedding' && renderWedding()}
        {templateId === 'real_estate' && renderRealEstate()}
        {templateId === 'printing_agency' && renderPrintingAgency()}
        {templateId === 'coaching' && renderCoaching()}
        {templateId === 'restaurant' && renderRestaurant()}
        {templateId === 'leader_trust' && renderLeaderTrust()}

        <footer className="text-center pt-4 pb-6">
          <a
            href="https://pagebee.in"
            target="_blank"
            rel="noopener noreferrer"
            className={`text-[11px] font-medium hover:underline ${
              bgMeta.isDark || isCustomCover ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            pagebee.in/{business.slug}
          </a>
        </footer>
      </main>

      {/* Interactive Modal (Free RSVP, Site Visit, Quote, PDF Gate, Grievance, Volunteer ID, QR) */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-[#0F172A] rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold">
                  {modal.type === 'rsvp' && 'Free Guest RSVP'}
                  {modal.type === 'site_visit' && 'Book Free Site Visit'}
                  {modal.type === 'quote' && 'Get Printing Quote'}
                  {modal.type === 'pdf_gate' && 'Unlock Free PDF'}
                  {modal.type === 'grievance' && 'Public Grievance / Suggestion'}
                  {modal.type === 'volunteer_id' && 'Volunteer QR ID Pass'}
                  {modal.type === 'qr_modal' && modal.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {modal.type === 'pdf_gate'
                    ? modal.pdf.title
                    : modal.type === 'qr_modal'
                    ? modal.subtitle
                    : '100% free — no payment or OTP required.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 text-slate-500 hover:text-[#0F172A] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modal.type === 'qr_modal' ? (
              <div className="flex flex-col items-center gap-4 py-2">
                {pageQrUrl && (
                  <img
                    src={pageQrUrl}
                    alt="QR Code"
                    className="w-56 h-56 object-contain border border-slate-200 rounded-2xl p-3 bg-white"
                  />
                )}
                <p className="text-xs font-mono text-slate-600">{liveUrl.replace(/^https?:\/\//, '')}</p>
                <button
                  type="button"
                  onClick={() => handleDownloadQrPng(pageQrUrl, `${business.slug}-qr.png`)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Download QR PNG
                </button>
              </div>
            ) : successData ? (
              <div className="text-center space-y-4 py-2">
                <CheckCircle2 className="w-12 h-12 mx-auto" style={{ color: accent }} />
                <div>
                  <h4 className="text-lg font-bold">{successData.heading}</h4>
                  <p className="text-sm text-slate-600 mt-1">{successData.message}</p>
                </div>
                {successData.qrDataUrl && (
                  <div className="flex flex-col items-center gap-2 pt-2">
                    <img
                      src={successData.qrDataUrl}
                      alt="QR Pass"
                      className="w-44 h-44 border border-slate-200 rounded-xl p-2 bg-white"
                    />
                    {successData.passCode && (
                      <p className="text-xs font-mono font-bold text-slate-700">
                        Pass Code: {successData.passCode}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadQrPng(
                          successData.qrDataUrl!,
                          `${business.slug}-${successData.passCode || 'pass'}.png`
                        )
                      }
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer hover:bg-slate-50"
                    >
                      Save QR Pass PNG
                    </button>
                  </div>
                )}
                {successData.unlockedPdfUrl && (
                  <a
                    href={successData.unlockedPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[46px] px-4 py-3 rounded-xl text-sm font-semibold text-white"
                    style={{ backgroundColor: accent }}
                  >
                    <Download className="w-4 h-4" /> Download Free PDF Now
                  </a>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full py-2.5 text-sm font-semibold text-slate-600 hover:text-[#0F172A] cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitModal} className="space-y-3.5">
                {formError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                    {formError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {modal.type === 'pdf_gate' ? 'Student Name' : 'Full Name'}
                  </label>
                  <input
                    required
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Enter your name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp / Mobile Number
                  </label>
                  <input
                    required
                    type="tel"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </div>

                {modal.type === 'rsvp' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Number of Guests
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                      value={formExtra1}
                      onChange={(e) => setFormExtra1(e.target.value)}
                      placeholder="e.g. 2"
                    />
                  </div>
                )}

                {modal.type === 'site_visit' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Preferred Visit Date
                    </label>
                    <input
                      type="date"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                      value={formExtra1}
                      onChange={(e) => setFormExtra1(e.target.value)}
                    />
                  </div>
                )}

                {modal.type === 'quote' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      What do you need printed?
                    </label>
                    <textarea
                      rows={2}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                      value={formExtra1}
                      onChange={(e) => setFormExtra1(e.target.value)}
                      placeholder="e.g. 500 Visiting Cards + 1 Flex Banner"
                    />
                  </div>
                )}

                {modal.type === 'grievance' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ward / Area / Street
                      </label>
                      <input
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                        value={formExtra1}
                        onChange={(e) => setFormExtra1(e.target.value)}
                        placeholder="e.g. Ward 14, Main Circle"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Issue / Request Details
                      </label>
                      <textarea
                        rows={3}
                        required
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                        value={formExtra2}
                        onChange={(e) => setFormExtra2(e.target.value)}
                        placeholder="Describe your request or suggestion"
                      />
                    </div>
                  </>
                )}

                {modal.type === 'volunteer_id' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Area / Role (optional)
                    </label>
                    <input
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                      value={formExtra1}
                      onChange={(e) => setFormExtra1(e.target.value)}
                      placeholder="e.g. Ward 14 Youth Volunteer"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: accent }}
                >
                  {formSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {modal.type === 'pdf_gate'
                    ? 'Unlock & Download Free PDF'
                    : modal.type === 'rsvp'
                    ? 'Confirm RSVP & Get QR Pass'
                    : modal.type === 'volunteer_id'
                    ? 'Generate Volunteer QR ID'
                    : modal.type === 'grievance'
                    ? 'Submit Request'
                    : modal.type === 'quote'
                    ? 'Request Free Quote'
                    : 'Book Free Site Visit'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
