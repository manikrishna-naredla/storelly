import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Facebook,
  FileText,
  Globe,
  Image as ImageIcon,
  Instagram,
  Layers,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  PlayCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  Twitter,
  UserCheck,
  X,
  Youtube,
  Calendar,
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
import { useAuth } from '../../context/AuthContext';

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
  onBackToDashboard,
}) => {
  const { authLoading, resolved, currentUser } = useAuth();
  const authReady = !authLoading && resolved;
  const isStrictVerifiedOwner = Boolean(
    authReady &&
      currentUser?.uid &&
      business.ownerId &&
      currentUser.uid === business.ownerId &&
      business.status !== 'deleted'
  );

  const templateId = business.specializedTemplate as SpecializedTemplateId;
  const data = useMemo(() => resolveSpecializedData(business), [business]);
  const bgMeta = getBgPresetMeta(data.theme.bgPreset);
  const accent = data.theme.accentColor || bgMeta.defaultAccent || '#14532D';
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
      // Non-blocking so user confirmation always completes smoothly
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

  const handleEditPage = () => {
    if (onBackToDashboard) {
      onBackToDashboard();
      return;
    }
    window.location.href = '/dashboard?tab=overview';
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

  // Social Media & Direct Contact Links Bar (rendered inside Hero card across ALL 6 templates)
  const renderSocialLinksBar = (fallbackPhone?: string, fallbackMaps?: string) => {
    const s = data.socialLinks || {};
    const waDigits = buildCleanPhoneDigits(s.whatsapp || fallbackPhone || business.whatsapp || business.phone);
    const callDigits = (s.phone || fallbackPhone || business.phone || '').replace(/\D/g, '');
    const items: Array<{ label: string; href: string; icon: React.ReactNode }> = [];

    const ig = safeExternalUrl(s.instagram);
    if (ig) items.push({ label: 'Instagram', href: ig, icon: <Instagram className="w-4 h-4" /> });
    const yt = safeExternalUrl(s.youtube);
    if (yt) items.push({ label: 'YouTube', href: yt, icon: <Youtube className="w-4 h-4" /> });
    const fb = safeExternalUrl(s.facebook);
    if (fb) items.push({ label: 'Facebook', href: fb, icon: <Facebook className="w-4 h-4" /> });
    const tw = safeExternalUrl(s.twitter);
    if (tw) items.push({ label: 'X', href: tw, icon: <Twitter className="w-4 h-4" /> });
    if (waDigits) {
      items.push({
        label: 'WhatsApp',
        href: `https://wa.me/${waDigits}`,
        icon: <MessageCircle className="w-4 h-4" />,
      });
    }
    if (callDigits.length >= 10) {
      items.push({
        label: 'Call',
        href: `tel:${callDigits}`,
        icon: <Phone className="w-4 h-4" />,
      });
    }
    const web = safeExternalUrl(s.website || fallbackMaps || business.locationUrl);
    if (web) {
      items.push({
        label: s.website ? 'Website' : 'Location',
        href: web,
        icon: s.website ? <Globe className="w-4 h-4" /> : <MapPin className="w-4 h-4" />,
      });
    }

    if (items.length === 0) return null;

    return (
      <div className={`flex flex-wrap items-center gap-2 pt-3 border-t ${bgMeta.borderClass}`}>
        {items.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target={item.href.startsWith('tel:') ? undefined : '_blank'}
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-semibold border transition-colors hover:opacity-85 ${bgMeta.borderClass}`}
            style={{ color: bgMeta.isDark ? '#F8FAFC' : '#0F172A' }}
          >
            <span style={{ color: accent }}>{item.icon}</span>
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    );
  };

  // =========================================================================
  // 1. WEDDINGS & FUNCTIONS — Full-Width Responsive Website
  // =========================================================================
  const renderWedding = () => {
    const w = data.wedding!;
    const mapsLink = safeExternalUrl(w.mapsUrl);
    return (
      <div className="space-y-6">
        <section className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-64 sm:h-80 lg:h-96 bg-slate-200">
            <img
              src={w.bannerImage}
              alt={w.coupleNames}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">
                Wedding Invitation
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mt-1.5 tracking-tight">
                {w.coupleNames}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-3 max-w-2xl">
                <p className={`text-sm sm:text-base leading-relaxed ${bgMeta.textMutedClass}`}>
                  {w.invitationLine}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                    <Calendar className="w-4 h-4" style={{ color: accent }} />
                    {w.eventDate} · {w.eventTime}
                  </span>
                  <span className={`inline-flex items-center gap-2 ${bgMeta.textMutedClass}`}>
                    <MapPin className="w-4 h-4 shrink-0" style={{ color: accent }} />
                    {w.venueName}, {w.venueAddress}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 shrink-0">
                {w.rsvpEnabled && (
                  <button
                    type="button"
                    onClick={() => openModal({ type: 'rsvp' })}
                    className="min-h-[46px] px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap"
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
                    className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold border whitespace-nowrap ${bgMeta.borderClass}`}
                  >
                    <MapPin className="w-4 h-4" /> Venue Map
                  </a>
                )}
              </div>
            </div>

            {renderSocialLinksBar(w.hostPhone, w.mapsUrl)}
          </div>
        </section>

        {/* Function Schedule — 2-column desktop */}
        {w.schedule.length > 0 && (
          <section className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Function Schedule
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {w.schedule.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-2xl border p-5 shadow-xs space-y-1.5 ${bgMeta.cardClass}`}
                >
                  <p className="text-xs font-bold uppercase tracking-wider tabular-nums" style={{ color: accent }}>
                    {ev.date} · {ev.time}
                  </p>
                  <h3 className="text-base font-bold">{ev.title}</h3>
                  <p className={`text-sm flex items-center gap-1.5 ${bgMeta.textMutedClass}`}>
                    <MapPin className="w-3.5 h-3.5 shrink-0" /> {ev.venue}
                  </p>
                  {ev.notes && <p className={`text-xs pt-1 ${bgMeta.textMutedClass}`}>{ev.notes}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Photo Gallery — 2-col mobile, 3-col desktop */}
        {w.gallery.length > 0 && (
          <section className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Photo Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {w.gallery.filter((g) => g.url).map((g) => (
                <div key={g.id} className={`rounded-2xl overflow-hidden border shadow-xs ${bgMeta.cardClass}`}>
                  <img
                    src={g.url}
                    alt={g.caption || 'Wedding moment'}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 sm:h-52 object-cover bg-slate-200"
                  />
                  {g.caption && (
                    <p className={`text-xs font-medium px-3.5 py-2.5 ${bgMeta.textMutedClass}`}>
                      {g.caption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${bgMeta.cardClass}`}>
          <div>
            <p className="text-sm font-bold">Share Invitation QR</p>
            <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>
              Print on wedding cards or share digitally on WhatsApp
            </p>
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
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer shrink-0 ${bgMeta.borderClass}`}
          >
            <QrCode className="w-4 h-4" /> View Invite QR
          </button>
        </section>
      </div>
    );
  };

  // =========================================================================
  // 2. REAL ESTATE AGENTS & DEVELOPERS — Full-Width Responsive Website
  // =========================================================================
  const renderRealEstate = () => {
    const r = data.real_estate!;
    const mapsLink = safeExternalUrl(r.mapsUrl);
    const videoLink = safeExternalUrl(r.videoTourUrl);
    const waDigits = buildCleanPhoneDigits(r.agentPhone || business.whatsapp || business.phone);

    return (
      <div className="space-y-6">
        <section className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-64 sm:h-80 lg:h-96 bg-slate-200">
            <img
              src={r.heroImage}
              alt={r.heroTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                {r.agencyName}
              </p>
              <h1 className="text-2xl sm:text-4xl font-bold mt-1 leading-tight">{r.heroTitle}</h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-extrabold tabular-nums" style={{ color: accent }}>
                    {r.heroPrice}
                  </span>
                  <span className={`text-sm font-semibold tabular-nums ${bgMeta.textMutedClass}`}>
                    {r.heroArea} · {r.heroLocation}
                  </span>
                </div>
                <p className={`text-sm ${bgMeta.textMutedClass}`}>{r.tagline}</p>
              </div>

              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => openModal({ type: 'site_visit', propertyTitle: r.heroTitle })}
                  className="min-h-[46px] px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: accent }}
                >
                  Book Free Site Visit
                </button>
                {waDigits && (
                  <a
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                      `Hi, I am interested in ${r.heroTitle} (${r.heroPrice}). Please share details.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold border whitespace-nowrap ${bgMeta.borderClass}`}
                  >
                    <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => scrollToSection('re-gallery')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
              >
                <ImageIcon className="w-4 h-4" style={{ color: accent }} /> Photos
              </button>
              {videoLink && (
                <a
                  href={videoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold ${bgMeta.borderClass}`}
                >
                  <PlayCircle className="w-4 h-4" style={{ color: accent }} /> Video Tour
                </a>
              )}
              {mapsLink && (
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold ${bgMeta.borderClass}`}
                >
                  <MapPin className="w-4 h-4" style={{ color: accent }} /> Google Maps
                </a>
              )}
            </div>

            {renderSocialLinksBar(r.agentPhone, r.mapsUrl)}
          </div>
        </section>

        {/* Property Listings — 2-column desktop */}
        {r.properties.length > 0 && (
          <section id="re-listings" className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Available Properties
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {r.properties.map((prop) => (
                <div
                  key={prop.id}
                  className={`border rounded-2xl overflow-hidden flex flex-col shadow-xs ${bgMeta.cardClass}`}
                >
                  <img
                    src={prop.image}
                    alt={prop.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-48 sm:h-52 object-cover bg-slate-200"
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: accent }}>
                        {prop.propertyType} · {prop.areaLabel}
                      </p>
                      <h3 className="text-base font-bold mt-1">{prop.title}</h3>
                      <p className={`text-xs mt-1 ${bgMeta.textMutedClass}`}>
                        {prop.location}
                        {prop.highlights ? ` · ${prop.highlights}` : ''}
                      </p>
                    </div>
                    <div className={`flex items-center justify-between gap-2 pt-3 border-t ${bgMeta.borderClass}`}>
                      <span className="text-lg font-extrabold tabular-nums">{prop.priceLabel}</span>
                      <button
                        type="button"
                        onClick={() => openModal({ type: 'site_visit', propertyTitle: prop.title })}
                        className="px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        Book Visit
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {r.gallery.length > 0 && (
          <section id="re-gallery" className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Project Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {r.gallery.filter((g) => g.url).map((g) => (
                <img
                  key={g.id}
                  src={g.url}
                  alt={g.caption || 'Property photo'}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 sm:h-52 object-cover rounded-2xl bg-slate-200 shadow-xs"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  // =========================================================================
  // 3. PRINTING SHOPS & DESIGN AGENCIES — Full-Width Responsive Website
  // =========================================================================
  const renderPrintingAgency = () => {
    const p = data.printing_agency!;
    const phoneDigits = p.phone.replace(/\D/g, '');
    return (
      <div className="space-y-6">
        <section className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-60 sm:h-72 lg:h-80 bg-slate-200">
            <img
              src={p.bannerImage}
              alt={p.studioName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                Print & Design Studio
              </p>
              <h1 className="text-2xl sm:text-4xl font-bold mt-1">{p.studioName}</h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className={`text-sm sm:text-base ${bgMeta.textMutedClass}`}>{p.tagline}</p>
                <p className={`text-xs flex items-center gap-1.5 ${bgMeta.textMutedClass}`}>
                  <MapPin className="w-3.5 h-3.5" style={{ color: accent }} /> {p.address}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => openModal({ type: 'quote' })}
                  className="min-h-[46px] px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: accent }}
                >
                  Get Quote
                </button>
                {phoneDigits && (
                  <a
                    href={`tel:${phoneDigits}`}
                    className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold border whitespace-nowrap ${bgMeta.borderClass}`}
                  >
                    <Phone className="w-4 h-4" /> Call Now
                  </a>
                )}
              </div>
            </div>
            {renderSocialLinksBar(p.phone, p.mapsUrl)}
          </div>
        </section>

        {/* Services Grid — 2-col mobile, 4-col desktop */}
        <section className="space-y-4">
          <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>Our Services</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {p.services.map((srv) => (
              <div key={srv.id} className={`p-5 rounded-2xl border shadow-xs ${bgMeta.cardClass}`}>
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                  {renderServiceIcon(srv.iconKey)}
                </div>
                <p className="text-sm font-bold">{srv.title}</p>
                <p className={`text-xs mt-1 ${bgMeta.textMutedClass}`}>{srv.subtitle}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Samples — 2-col desktop, 3-col wide */}
        {p.samples.length > 0 && (
          <section className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Portfolio Samples
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {p.samples.map((s) => (
                <div key={s.id} className={`rounded-2xl overflow-hidden border shadow-xs ${bgMeta.cardClass}`}>
                  <img
                    src={s.image}
                    alt={s.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-48 object-cover bg-slate-200"
                  />
                  <div className="p-4">
                    <p className="text-sm font-bold truncate">{s.title}</p>
                    <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>{s.category}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${bgMeta.cardClass}`}>
          <div>
            <p className="text-sm font-bold">Studio Print QR</p>
            <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>
              High-res QR for visiting cards, flex banners & counter standees
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              openModal({
                type: 'qr_modal',
                title: `${p.studioName} Print QR`,
                subtitle: 'Scan or download high-resolution PNG for printing.',
              })
            }
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer shrink-0 ${bgMeta.borderClass}`}
          >
            <QrCode className="w-4 h-4" /> Print QR
          </button>
        </section>
      </div>
    );
  };

  // =========================================================================
  // 4. COLLEGES, COACHING & TEACHERS — Full-Width Responsive Website
  // =========================================================================
  const renderCoaching = () => {
    const c = data.coaching!;
    return (
      <div className="space-y-6">
        <section className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-60 sm:h-72 bg-slate-200">
            <img
              src={c.photo}
              alt={c.educatorName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
                Educator & Study Hub
              </p>
              <h1 className="text-2xl sm:text-4xl font-bold mt-1">{c.educatorName}</h1>
            </div>
          </div>
          <div className="p-6 sm:p-8 space-y-4">
            <p className={`text-sm sm:text-base max-w-2xl ${bgMeta.textMutedClass}`}>{c.courseTagline}</p>
            {c.instituteAddress && (
              <p className={`text-xs flex items-center gap-1.5 ${bgMeta.textMutedClass}`}>
                <MapPin className="w-3.5 h-3.5" style={{ color: accent }} /> {c.instituteAddress}
              </p>
            )}
            {renderSocialLinksBar(c.phone)}
          </div>
        </section>

        {/* Free PDFs — 2-column desktop */}
        <section className="space-y-4">
          <div>
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Free Study Notes & Mock Tests
            </h2>
            <p className={`text-xs mt-1 ${isCustomCover ? 'text-slate-200' : bgMeta.textMutedClass}`}>
              Enter your Name & WhatsApp for instant free download — zero payment required.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {c.pdfs.map((pdf) => (
              <div
                key={pdf.id}
                className={`border rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs ${bgMeta.cardClass}`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" style={{ color: accent }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold" style={{ color: accent }}>
                      {pdf.subject} · {pdf.pagesLabel || 'Free PDF'}
                    </p>
                    <h3 className="text-base font-bold mt-0.5">{pdf.title}</h3>
                    {pdf.description && (
                      <p className={`text-xs mt-1.5 leading-relaxed ${bgMeta.textMutedClass}`}>
                        {pdf.description}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openModal({ type: 'pdf_gate', pdf })}
                  className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  <Download className="w-4 h-4" /> Get Free PDF
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Online Class Links — 2-column desktop */}
        {c.classLinks.length > 0 && (
          <section className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Online Class Links
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {c.classLinks.map((cls) => {
                const link = safeExternalUrl(cls.url);
                return (
                  <a
                    key={cls.id}
                    href={link || '#'}
                    target={link ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between gap-3 p-5 rounded-2xl border shadow-xs hover:opacity-90 ${bgMeta.cardClass}`}
                  >
                    <div>
                      <p className="text-sm font-bold">{cls.title}</p>
                      <p className={`text-xs mt-1 ${bgMeta.textMutedClass}`}>{cls.schedule}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 shrink-0" style={{ color: accent }} />
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  };

  // =========================================================================
  // 5. HOTELS, RESTAURANTS & DHABAS — Full-Width Responsive Website
  // =========================================================================
  const renderRestaurant = () => {
    const rest = data.restaurant!;
    const categories = ['All', ...Array.from(new Set(rest.menuItems.map((i) => i.category)))];
    const visibleItems = rest.menuItems.filter(
      (i) => menuCategory === 'All' || i.category === menuCategory
    );

    return (
      <div className="space-y-6">
        <section className={`rounded-3xl overflow-hidden border shadow-sm ${bgMeta.cardClass}`}>
          <div className="relative h-60 sm:h-72 lg:h-80 bg-slate-200">
            <img
              src={rest.bannerImage}
              alt={rest.restaurantName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-200">
                Digital Table Menu
              </p>
              <h1 className="text-2xl sm:text-4xl font-bold mt-1">{rest.restaurantName}</h1>
            </div>
          </div>
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className={`text-sm sm:text-base ${bgMeta.textMutedClass}`}>{rest.tagline}</p>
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
              <button
                type="button"
                onClick={() =>
                  openModal({
                    type: 'qr_modal',
                    title: `${rest.restaurantName} Table QR`,
                    subtitle: 'Print and place on tables for instant menu scanning.',
                  })
                }
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer shrink-0 ${bgMeta.borderClass}`}
              >
                <QrCode className="w-4 h-4" /> Table QR
              </button>
            </div>
            {renderSocialLinksBar(rest.phone, rest.mapsUrl)}
          </div>
        </section>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = menuCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setMenuCategory(cat)}
                className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active ? 'text-white border-transparent' : `${bgMeta.cardClass}`
                }`}
                style={active ? { backgroundColor: accent } : undefined}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Dishes Grid — 2-column desktop */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>Our Menu</h2>
            <span className={`text-xs font-medium ${isCustomCover ? 'text-slate-200' : bgMeta.textMutedClass}`}>
              {rest.payAtCounterNote}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleItems.map((dish) => (
              <div
                key={dish.id}
                className={`rounded-2xl border p-4 flex items-center gap-4 shadow-xs ${bgMeta.cardClass}`}
              >
                <img
                  src={dish.image}
                  alt={dish.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-cover bg-slate-200 shrink-0"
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
                    <p className={`text-xs mt-1 line-clamp-2 ${bgMeta.textMutedClass}`}>
                      {dish.description}
                    </p>
                  )}
                  <p className="text-[11px] mt-1 font-medium" style={{ color: accent }}>
                    {dish.category}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-base font-extrabold tabular-nums">₹{dish.price}</p>
                  {!dish.isAvailable && (
                    <p className="text-[10px] font-semibold text-rose-600">Sold out</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  };

  // =========================================================================
  // 6. LEADERS, PUBLIC FIGURES, TRUSTS & TEMPLES — Full-Width Responsive Website
  // =========================================================================
  const renderLeaderTrust = () => {
    const l = data.leader_trust!;
    return (
      <div className="space-y-6">
        <section className={`rounded-3xl border p-6 sm:p-8 shadow-sm ${bgMeta.cardClass}`}>
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left">
            <img
              src={l.photo}
              alt={l.name}
              referrerPolicy="no-referrer"
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl object-cover border-4 border-white shadow-md bg-slate-200 shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: accent }}>
                  {l.designation}
                </p>
                <h1 className="text-2xl sm:text-4xl font-bold mt-1">{l.name}</h1>
                <p className={`text-sm mt-0.5 flex items-center justify-center md:justify-start gap-1.5 ${bgMeta.textMutedClass}`}>
                  <MapPin className="w-3.5 h-3.5" style={{ color: accent }} /> {l.constituency}
                </p>
              </div>
              <p className={`text-sm sm:text-base max-w-2xl leading-relaxed ${bgMeta.textMutedClass}`}>
                {l.bio}
              </p>

              <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => openModal({ type: 'grievance' })}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Submit Your Request
                </button>
                {l.volunteerPassEnabled && (
                  <button
                    type="button"
                    onClick={() => openModal({ type: 'volunteer_id' })}
                    className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${bgMeta.borderClass}`}
                  >
                    <UserCheck className="w-4 h-4" /> Volunteer QR ID
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick-Action Jump Bar */}
          <div className="grid grid-cols-4 gap-2.5 mt-6">
            <button
              type="button"
              onClick={() => scrollToSection('lt-works')}
              className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <span className="truncate">Works / Seva</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('lt-awards')}
              className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <Award className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <span className="truncate">Awards</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('lt-gallery')}
              className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <ImageIcon className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <span className="truncate">Gallery</span>
            </button>
            <button
              type="button"
              onClick={() => openModal({ type: 'grievance' })}
              className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.borderClass}`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <span className="truncate">Grievance</span>
            </button>
          </div>

          <div className="mt-5">{renderSocialLinksBar(l.phone, l.mapsUrl)}</div>
        </section>

        {/* Awards & Achievements Timeline — 2-column desktop */}
        {l.awards.length > 0 && (
          <section id="lt-awards" className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Achievements & Awards Timeline
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {l.awards.map((awd) => (
                <div
                  key={awd.id}
                  className={`rounded-2xl border p-5 flex items-start gap-4 shadow-xs ${bgMeta.cardClass}`}
                >
                  <span
                    className="text-xs font-extrabold tabular-nums px-3 py-1.5 rounded-lg bg-slate-100 shrink-0"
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
          </section>
        )}

        {/* Completed Works & Initiatives — 2-column desktop */}
        {l.works.length > 0 && (
          <section id="lt-works" className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Completed Works & Initiatives
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {l.works.map((w) => (
                <div
                  key={w.id}
                  className={`rounded-2xl overflow-hidden border shadow-xs ${bgMeta.cardClass}`}
                >
                  <img
                    src={w.image}
                    alt={w.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-52 object-cover bg-slate-200"
                  />
                  <div className="p-5">
                    <p className="text-base font-bold">{w.title}</p>
                    <p className={`text-xs mt-1 flex items-center gap-1 ${bgMeta.textMutedClass}`}>
                      <MapPin className="w-3.5 h-3.5" style={{ color: accent }} /> {w.location}
                    </p>
                    {w.description && (
                      <p className={`text-xs mt-2 leading-relaxed ${bgMeta.textMutedClass}`}>
                        {w.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Photo Gallery — 2-col mobile, 3-col desktop */}
        {l.gallery.length > 0 && (
          <section id="lt-gallery" className="space-y-4">
            <h2 className={`text-xl font-bold ${isCustomCover ? 'text-white' : ''}`}>
              Photo Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {l.gallery.filter((g) => g.url).map((g) => (
                <img
                  key={g.id}
                  src={g.url}
                  alt={g.caption || 'Community photo'}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 sm:h-52 object-cover rounded-2xl bg-slate-200 shadow-xs"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  const isCustomCover =
    data.theme.bgPreset === 'custom_image' && Boolean(data.theme.customCoverImage);
  const overlayOpacity = Math.max(0, Math.min(90, data.theme.overlayOpacity ?? 55)) / 100;
  const bgBlurPx = Math.max(0, Math.min(16, data.theme.bgBlur ?? 0));
  const overlayColor =
    data.theme.overlayTone === 'light'
      ? `rgba(255,255,255,${overlayOpacity})`
      : `rgba(15,23,42,${overlayOpacity})`;

  return (
    <div
      className={`min-h-screen relative ${bgMeta.isDark && !isCustomCover ? 'text-slate-50' : 'text-[#0F172A]'}`}
      style={!isCustomCover ? { background: bgMeta.pageStyle } : undefined}
    >
      {/* Custom Background Wallpaper with adjustable overlay & blur */}
      {isCustomCover && (
        <div className="fixed inset-0 -z-10 overflow-hidden">
          <div
            className="absolute inset-[-20px] bg-cover bg-center"
            style={{
              backgroundImage: `url(${data.theme.customCoverImage})`,
              filter: bgBlurPx > 0 ? `blur(${bgBlurPx}px)` : undefined,
            }}
          />
          <div className="absolute inset-0" style={{ backgroundColor: overlayColor }} />
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        {templateId === 'wedding' && renderWedding()}
        {templateId === 'real_estate' && renderRealEstate()}
        {templateId === 'printing_agency' && renderPrintingAgency()}
        {templateId === 'coaching' && renderCoaching()}
        {templateId === 'restaurant' && renderRestaurant()}
        {templateId === 'leader_trust' && renderLeaderTrust()}

        <footer className="text-center pt-6 pb-16">
          <a
            href="https://pagebee.in"
            target="_blank"
            rel="noopener noreferrer"
            className={`text-xs font-medium hover:underline ${
              bgMeta.isDark || (isCustomCover && data.theme.overlayTone !== 'light')
                ? 'text-slate-300'
                : 'text-slate-500'
            }`}
          >
            pagebee.in/{business.slug}
          </a>
        </footer>
      </main>

      {/* STRICT Owner-Only Floating "Edit Page" Pill (bottom-left) */}
      {authReady && isStrictVerifiedOwner && (
        <button
          type="button"
          onClick={handleEditPage}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold shadow-xl border border-white/15 cursor-pointer transition-colors"
        >
          <Pencil className="w-3.5 h-3.5 text-emerald-400" />
          <span>Edit Page</span>
        </button>
      )}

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
