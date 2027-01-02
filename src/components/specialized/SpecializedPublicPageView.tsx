import React, { memo, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  Phone,
  PlayCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { BrandSocialIcon } from '../common/BrandSocialIcons';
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
import {
  getDesignFontCss,
  resolveEffectiveBackgroundState,
} from '../../utils/designStudio';
import { resolveModuleThemeTokens } from '../../utils/moduleThemes';
import { normalizeSocialLinksToObject } from '../../utils/profileHelper';
import { PublicSocialContactBar } from '../common/PublicSocialContactBar';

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

const INNER_CONTAINER = 'w-full max-w-6xl mx-auto px-4 sm:px-8';

const SpecializedPublicPageViewInner: React.FC<SpecializedPublicPageViewProps> = ({
  business,
}) => {
  const templateId = business.specializedTemplate as SpecializedTemplateId;
  const data = useMemo(() => resolveSpecializedData(business), [business]);
  const bgMeta = useMemo(() => getBgPresetMeta(data.theme.bgPreset), [data.theme.bgPreset]);
  const ds = business.designStudio;
  const dsEffectiveBg = resolveEffectiveBackgroundState(ds);
  const moduleTheme = resolveModuleThemeTokens(business);
  const hasModuleTheme = Boolean(business.moduleThemeId && !ds?.appliedByAi);
  const accent = (hasModuleTheme ? moduleTheme.primaryColor : ds?.primaryColor) || data.theme.accentColor || bgMeta.defaultAccent || '#14532D';
  const liveUrl = useMemo(() => getCanonicalPageBeeUrl(business), [business]);

  const customCoverUrl =
    (dsEffectiveBg.hasImage ? ds?.backgroundImage : undefined) ||
    (data.theme.bgPreset === 'custom_image' ? data.theme.customCoverImage : undefined);
  const isCustomCover = Boolean(customCoverUrl);
  const overlayTone = data.theme.overlayTone || 'dark';
  const rawOverlay = ds?.backgroundOverlayOpacity ?? data.theme.overlayOpacity ?? 55;
  const overlayOpacity = Math.max(0, Math.min(90, rawOverlay)) / 100;
  const bgBlurPx = Math.max(0, Math.min(16, data.theme.bgBlur ?? 0));
  const overlayColor =
    overlayTone === 'light'
      ? `rgba(255,255,255,${overlayOpacity})`
      : `rgba(15,23,42,${overlayOpacity})`;
  const isDarkPage =
    (hasModuleTheme ? moduleTheme.isDark : bgMeta.isDark) ||
    (isCustomCover && overlayTone !== 'light');

  const sectionHeadingClass = `text-2xl sm:text-3xl font-bold tracking-tight ${
    isDarkPage ? 'text-white' : 'text-[#0F172A]'
  }`;
  const sectionSubClass = `text-sm mt-1 ${
    isDarkPage ? 'text-slate-300' : 'text-slate-600'
  }`;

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
      // Non-blocking so user confirmation always succeeds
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

  const renderSocialLinksBar = (
    fallbackPhone?: string,
    fallbackMaps?: string,
    onDarkSurface = false
  ) => {
    const bizSocials = normalizeSocialLinksToObject(business.socialLinks, business.socials);
    const s = { ...bizSocials, ...(data.socialLinks || {}) } as Record<string, string | undefined>;
    const waDigits = buildCleanPhoneDigits(
      s.whatsapp || fallbackPhone || business.whatsapp || business.phone
    );
    const callDigits = (s.phone || fallbackPhone || business.phone || '').replace(/\D/g, '');
    const items: Array<{ label: string; href: string; icon: React.ReactNode }> = [];

    const ig = safeExternalUrl(s.instagram);
    if (ig) items.push({ label: 'Instagram', href: ig, icon: <BrandSocialIcon platform="instagram" className="w-4 h-4 shrink-0" /> });
    const yt = safeExternalUrl(s.youtube);
    if (yt) items.push({ label: 'YouTube', href: yt, icon: <BrandSocialIcon platform="youtube" className="w-4 h-4 shrink-0" /> });
    const fb = safeExternalUrl(s.facebook);
    if (fb) items.push({ label: 'Facebook', href: fb, icon: <BrandSocialIcon platform="facebook" className="w-4 h-4 shrink-0" /> });
    const tw = safeExternalUrl(s.twitter || s.x);
    if (tw) items.push({ label: 'X', href: tw, icon: <BrandSocialIcon platform="twitter" className="w-4 h-4 shrink-0" onDark={onDarkSurface} /> });
    if (waDigits) {
      items.push({
        label: 'WhatsApp',
        href: `https://wa.me/${waDigits}`,
        icon: <BrandSocialIcon platform="whatsapp" className="w-4 h-4 shrink-0" />,
      });
    }
    if (callDigits.length >= 10) {
      items.push({
        label: 'Call',
        href: `tel:${callDigits}`,
        icon: <BrandSocialIcon platform="phone" className="w-4 h-4 shrink-0" />,
      });
    }
    const web = safeExternalUrl(s.website || fallbackMaps || business.locationUrl);
    if (web) {
      items.push({
        label: s.website ? 'Website' : 'Location',
        href: web,
        icon: <BrandSocialIcon platform={s.website ? 'website' : 'maps'} className="w-4 h-4 shrink-0" />,
      });
    }

    if (items.length === 0) return null;

    return (
      <div className="flex flex-wrap items-center gap-2.5 pt-4">
        {items.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target={item.href.startsWith('tel:') ? undefined : '_blank'}
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition-opacity hover:opacity-85 ${
              onDarkSurface
                ? 'bg-white/15 backdrop-blur-md border-white/25 text-white'
                : `${bgMeta.borderClass} bg-white/80 text-[#0F172A]`
            }`}
          >
            <span style={onDarkSurface ? undefined : { color: accent }}>{item.icon}</span>
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    );
  };

  // =========================================================================
  // 1. WEDDINGS & FUNCTIONS — Full-Width Edge-to-Edge Website
  // =========================================================================
  const renderWedding = () => {
    const w = data.wedding!;
    const mapsLink = safeExternalUrl(w.mapsUrl);
    return (
      <div className="w-full">
        {/* Full-Width Edge-to-Edge Hero */}
        <section className="relative w-full min-h-[380px] sm:min-h-[460px] flex items-end bg-slate-900">
          <img
            src={w.bannerImage}
            alt={w.coupleNames}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />
          <div className={`relative z-10 py-10 sm:py-14 text-white ${INNER_CONTAINER}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">
              Wedding Invitation
            </p>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold mt-2 tracking-tight leading-tight">
              {w.coupleNames}
            </h1>
            <p className="text-sm sm:text-lg text-white/90 mt-3 max-w-2xl leading-relaxed">
              {w.invitationLine}
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 text-xs sm:text-sm text-white/90">
              <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                <Calendar className="w-4 h-4 text-amber-300" />
                {w.eventDate} · {w.eventTime}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
                {w.venueName}, {w.venueAddress}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 mt-6">
              {w.rsvpEnabled && (
                <button
                  type="button"
                  onClick={() => openModal({ type: 'rsvp' })}
                  className="min-h-[48px] px-7 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap"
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
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4" /> Venue Map
                </a>
              )}
              <button
                type="button"
                onClick={() =>
                  openModal({
                    type: 'qr_modal',
                    title: `${w.coupleNames} Invite QR`,
                    subtitle: 'Print on invitation cards or share on WhatsApp.',
                  })
                }
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" /> Invite QR
              </button>
            </div>
            {renderSocialLinksBar(w.hostPhone, w.mapsUrl, true)}
          </div>
        </section>

        {/* Function Schedule */}
        {w.schedule.length > 0 && (
          <section className="w-full py-12 sm:py-16">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Function Schedule</h2>
              <p className={sectionSubClass}>Join us for every ceremony and celebration.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {w.schedule.map((ev) => (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border p-6 shadow-xs h-auto ${bgMeta.cardClass}`}
                  >
                    <p
                      className="text-xs font-bold uppercase tracking-wider tabular-nums"
                      style={{ color: accent }}
                    >
                      {ev.date} · {ev.time}
                    </p>
                    <h3 className="text-lg font-bold mt-2">{ev.title}</h3>
                    <p className={`text-sm mt-1.5 flex items-start gap-1.5 ${bgMeta.textMutedClass}`}>
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accent }} />
                      <span>{ev.venue}</span>
                    </p>
                    {ev.notes && (
                      <p className={`text-xs mt-2.5 leading-relaxed ${bgMeta.textMutedClass}`}>
                        {ev.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Photo Gallery */}
        {w.gallery.length > 0 && (
          <section className="w-full py-10 sm:py-14">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Photo Gallery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {w.gallery.filter((g) => g.url).map((g) => (
                  <div
                    key={g.id}
                    className={`rounded-2xl border shadow-xs h-auto ${bgMeta.cardClass}`}
                  >
                    <img
                      src={g.url}
                      alt={g.caption || 'Wedding moment'}
                      referrerPolicy="no-referrer"
                      className="w-full h-60 object-cover rounded-t-2xl bg-slate-200"
                    />
                    {g.caption && (
                      <p className={`text-sm font-medium px-4 py-3 ${bgMeta.textMutedClass}`}>
                        {g.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  // =========================================================================
  // 2. REAL ESTATE AGENTS & DEVELOPERS — Full-Width Edge-to-Edge Website
  // =========================================================================
  const renderRealEstate = () => {
    const r = data.real_estate!;
    const mapsLink = safeExternalUrl(r.mapsUrl);
    const videoLink = safeExternalUrl(r.videoTourUrl);
    const waDigits = buildCleanPhoneDigits(r.agentPhone || business.whatsapp || business.phone);

    return (
      <div className="w-full">
        <section className="relative w-full min-h-[380px] sm:min-h-[460px] flex items-end bg-slate-900">
          <img
            src={r.heroImage}
            alt={r.heroTitle}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />
          <div className={`relative z-10 py-10 sm:py-14 text-white ${INNER_CONTAINER}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
              {r.agencyName}
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold mt-2 tracking-tight leading-tight">
              {r.heroTitle}
            </h1>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mt-3">
              <span className="text-2xl sm:text-4xl font-extrabold tabular-nums text-emerald-300">
                {r.heroPrice}
              </span>
              <span className="text-sm sm:text-base font-medium text-white/90 tabular-nums">
                {r.heroArea} · {r.heroLocation}
              </span>
            </div>
            <p className="text-sm sm:text-base text-white/85 mt-2 max-w-2xl">{r.tagline}</p>

            <div className="flex flex-wrap gap-3 mt-6">
              <button
                type="button"
                onClick={() => openModal({ type: 'site_visit', propertyTitle: r.heroTitle })}
                className="min-h-[48px] px-7 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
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
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 whitespace-nowrap"
                >
                  <BrandSocialIcon platform="whatsapp" size={16} onDark /> Chat on WhatsApp
                </a>
              )}
              {videoLink && (
                <a
                  href={videoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4" /> Video Tour
                </a>
              )}
              {mapsLink && (
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4" /> Location Map
                </a>
              )}
            </div>
            {renderSocialLinksBar(r.agentPhone, r.mapsUrl, true)}
          </div>
        </section>

        {r.properties.length > 0 && (
          <section id="re-listings" className="w-full py-12 sm:py-16">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Available Properties</h2>
              <p className={sectionSubClass}>Transparent pricing with zero-fee guided site visits.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {r.properties.map((prop) => (
                  <div
                    key={prop.id}
                    className={`rounded-2xl border shadow-xs flex flex-col h-auto ${bgMeta.cardClass}`}
                  >
                    <img
                      src={prop.image}
                      alt={prop.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-52 object-cover rounded-t-2xl bg-slate-200"
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: accent }}>
                          {prop.propertyType} · {prop.areaLabel}
                        </p>
                        <h3 className="text-lg font-bold mt-1">{prop.title}</h3>
                        <p className={`text-xs mt-1.5 ${bgMeta.textMutedClass}`}>
                          {prop.location}
                          {prop.highlights ? ` · ${prop.highlights}` : ''}
                        </p>
                      </div>
                      <div className={`flex items-center justify-between gap-2 pt-3 border-t ${bgMeta.borderClass}`}>
                        <span className="text-lg font-extrabold tabular-nums">{prop.priceLabel}</span>
                        <button
                          type="button"
                          onClick={() => openModal({ type: 'site_visit', propertyTitle: prop.title })}
                          className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-white cursor-pointer"
                          style={{ backgroundColor: accent }}
                        >
                          Book Visit
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {r.gallery.length > 0 && (
          <section id="re-gallery" className="w-full py-10 sm:py-14">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Project Gallery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {r.gallery.filter((g) => g.url).map((g) => (
                  <img
                    key={g.id}
                    src={g.url}
                    alt={g.caption || 'Property photo'}
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover rounded-2xl bg-slate-200 shadow-xs"
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  // =========================================================================
  // 3. PRINTING SHOPS & DESIGN AGENCIES — Full-Width Edge-to-Edge Website
  // =========================================================================
  const renderPrintingAgency = () => {
    const p = data.printing_agency!;
    const phoneDigits = p.phone.replace(/\D/g, '');
    return (
      <div className="w-full">
        <section className="relative w-full min-h-[340px] sm:min-h-[420px] flex items-end bg-slate-900">
          <img
            src={p.bannerImage}
            alt={p.studioName}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />
          <div className={`relative z-10 py-10 sm:py-14 text-white ${INNER_CONTAINER}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
              Print & Design Studio
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{p.studioName}</h1>
            <p className="text-sm sm:text-lg text-white/90 mt-2.5 max-w-2xl">{p.tagline}</p>
            <p className="text-xs sm:text-sm text-white/80 mt-2 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-300" /> {p.address}
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <button
                type="button"
                onClick={() => openModal({ type: 'quote' })}
                className="min-h-[48px] px-7 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: accent }}
              >
                Get Quote
              </button>
              {phoneDigits && (
                <a
                  href={`tel:${phoneDigits}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 whitespace-nowrap"
                >
                  <Phone className="w-4 h-4" /> Call Now
                </a>
              )}
              <button
                type="button"
                onClick={() =>
                  openModal({
                    type: 'qr_modal',
                    title: `${p.studioName} Print QR`,
                    subtitle: 'High-resolution PNG for visiting cards, standees & banners.',
                  })
                }
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" /> Print QR
              </button>
            </div>
            {renderSocialLinksBar(p.phone, p.mapsUrl, true)}
          </div>
        </section>

        <section className="w-full py-12 sm:py-16">
          <div className={INNER_CONTAINER}>
            <h2 className={sectionHeadingClass}>Our Services</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
              {p.services.map((srv) => (
                <div key={srv.id} className={`p-6 rounded-2xl border shadow-xs h-auto ${bgMeta.cardClass}`}>
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3.5">
                    {renderServiceIcon(srv.iconKey)}
                  </div>
                  <h3 className="text-base font-bold">{srv.title}</h3>
                  <p className={`text-sm mt-1 ${bgMeta.textMutedClass}`}>{srv.subtitle}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {p.samples.length > 0 && (
          <section className="w-full py-10 sm:py-14">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Portfolio Samples</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {p.samples.map((s) => (
                  <div key={s.id} className={`rounded-2xl border shadow-xs h-auto ${bgMeta.cardClass}`}>
                    <img
                      src={s.image}
                      alt={s.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-56 object-cover rounded-t-2xl bg-slate-200"
                    />
                    <div className="p-4">
                      <p className="text-base font-bold">{s.title}</p>
                      <p className={`text-xs mt-0.5 ${bgMeta.textMutedClass}`}>{s.category}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  // =========================================================================
  // 4. COLLEGES, COACHING & TEACHERS — Full-Width Edge-to-Edge Website
  // =========================================================================
  const renderCoaching = () => {
    const c = data.coaching!;
    return (
      <div className="w-full">
        <section className="relative w-full min-h-[340px] sm:min-h-[420px] flex items-end bg-slate-900">
          <img
            src={c.photo}
            alt={c.educatorName}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />
          <div className={`relative z-10 py-10 sm:py-14 text-white ${INNER_CONTAINER}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              Educator & Study Hub
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{c.educatorName}</h1>
            <p className="text-sm sm:text-lg text-white/90 mt-2.5 max-w-2xl">{c.courseTagline}</p>
            {c.instituteAddress && (
              <p className="text-xs sm:text-sm text-white/80 mt-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-300" /> {c.instituteAddress}
              </p>
            )}
            {renderSocialLinksBar(c.phone, undefined, true)}
          </div>
        </section>

        <section className="w-full py-12 sm:py-16">
          <div className={INNER_CONTAINER}>
            <h2 className={sectionHeadingClass}>Free Study Notes & Mock Tests</h2>
            <p className={sectionSubClass}>
              Enter your Name & WhatsApp for instant free download — zero payment required.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
              {c.pdfs.map((pdf) => (
                <div
                  key={pdf.id}
                  className={`border rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-xs h-auto ${bgMeta.cardClass}`}
                >
                  <div className="space-y-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                      <FileText className="w-6 h-6" style={{ color: accent }} />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: accent }}>
                        {pdf.subject} · {pdf.pagesLabel || 'Free PDF'}
                      </p>
                      <h3 className="text-lg font-bold mt-1">{pdf.title}</h3>
                      {pdf.description && (
                        <p className={`text-sm mt-1.5 leading-relaxed ${bgMeta.textMutedClass}`}>
                          {pdf.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal({ type: 'pdf_gate', pdf })}
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    <Download className="w-4 h-4" /> Get Free PDF
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {c.classLinks.length > 0 && (
          <section className="w-full py-10 sm:py-14">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Online Class Links</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                {c.classLinks.map((cls) => {
                  const link = safeExternalUrl(cls.url);
                  return (
                    <a
                      key={cls.id}
                      href={link || '#'}
                      target={link ? '_blank' : undefined}
                      rel="noopener noreferrer"
                      className={`flex items-center justify-between gap-4 p-6 rounded-2xl border shadow-xs hover:opacity-90 h-auto ${bgMeta.cardClass}`}
                    >
                      <div>
                        <p className="text-base font-bold">{cls.title}</p>
                        <p className={`text-sm mt-1 ${bgMeta.textMutedClass}`}>{cls.schedule}</p>
                      </div>
                      <ExternalLink className="w-5 h-5 shrink-0" style={{ color: accent }} />
                    </a>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  // =========================================================================
  // 5. HOTELS, RESTAURANTS & DHABAS — Full-Width Edge-to-Edge Website
  // =========================================================================
  const renderRestaurant = () => {
    const rest = data.restaurant!;
    const categories = ['All', ...Array.from(new Set(rest.menuItems.map((i) => i.category)))];
    const visibleItems = rest.menuItems.filter(
      (i) => menuCategory === 'All' || i.category === menuCategory
    );

    return (
      <div className="w-full">
        <section className="relative w-full min-h-[340px] sm:min-h-[420px] flex items-end bg-slate-900">
          <img
            src={rest.bannerImage}
            alt={rest.restaurantName}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />
          <div className={`relative z-10 py-10 sm:py-14 text-white ${INNER_CONTAINER}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">
              Digital Table Menu · Pay at Counter
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold mt-2 tracking-tight">
              {rest.restaurantName}
            </h1>
            <p className="text-sm sm:text-lg text-white/90 mt-2 max-w-2xl">{rest.tagline}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-xs sm:text-sm text-white/85">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-300" /> {rest.timing}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-300" /> {rest.address}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                type="button"
                onClick={() =>
                  openModal({
                    type: 'qr_modal',
                    title: `${rest.restaurantName} Table QR`,
                    subtitle: 'Print and place on tables for instant scanning.',
                  })
                }
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl text-sm font-semibold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 cursor-pointer"
              >
                <QrCode className="w-4 h-4" /> Table QR Code
              </button>
            </div>
            {renderSocialLinksBar(rest.phone, rest.mapsUrl, true)}
          </div>
        </section>

        <section className="w-full py-12 sm:py-16">
          <div className={`${INNER_CONTAINER} space-y-6`}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className={sectionHeadingClass}>Our Menu</h2>
                <p className={sectionSubClass}>{rest.payAtCounterNote}</p>
              </div>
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleItems.map((dish) => (
                <div
                  key={dish.id}
                  className={`rounded-2xl border p-4 flex items-start gap-4 shadow-xs h-auto ${bgMeta.cardClass}`}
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
                      <p className="text-sm font-bold">{dish.name}</p>
                    </div>
                    {dish.description && (
                      <p className={`text-xs mt-1 leading-relaxed ${bgMeta.textMutedClass}`}>
                        {dish.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 mt-2.5">
                      <span className="text-base font-extrabold tabular-nums">₹{dish.price}</span>
                      <span className="text-[11px] font-medium" style={{ color: accent }}>
                        {dish.isAvailable ? dish.category : 'Sold out'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  };

  // =========================================================================
  // 6. LEADERS, PUBLIC FIGURES, TRUSTS & TEMPLES — Full-Width Edge-to-Edge Website
  // =========================================================================
  const renderLeaderTrust = () => {
    const l = data.leader_trust!;
    return (
      <div className="w-full">
        <section className={`w-full border-b ${bgMeta.borderClass}`}>
          <div className={`${INNER_CONTAINER} py-12 sm:py-16`}>
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8 text-center md:text-left">
              <img
                src={l.photo}
                alt={l.name}
                referrerPolicy="no-referrer"
                className="w-32 h-32 sm:w-44 sm:h-44 rounded-3xl object-cover border-4 border-white shadow-lg bg-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-3">
                <p
                  className="text-xs font-bold uppercase tracking-[0.2em]"
                  style={{ color: isDarkPage ? '#6EE7B7' : accent }}
                >
                  {l.designation}
                </p>
                <h1 className={`text-3xl sm:text-5xl font-bold tracking-tight ${isDarkPage ? 'text-white' : 'text-[#0F172A]'}`}>
                  {l.name}
                </h1>
                <p className={`text-sm sm:text-base flex items-center justify-center md:justify-start gap-1.5 ${isDarkPage ? 'text-slate-200' : 'text-slate-600'}`}>
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: accent }} /> {l.constituency}
                </p>
                <p className={`text-sm sm:text-base max-w-2xl leading-relaxed ${isDarkPage ? 'text-slate-300' : 'text-slate-700'}`}>
                  {l.bio}
                </p>

                <div className="flex flex-wrap justify-center md:justify-start gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openModal({ type: 'grievance' })}
                    className="min-h-[48px] px-7 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    Submit Your Request
                  </button>
                  {l.volunteerPassEnabled && (
                    <button
                      type="button"
                      onClick={() => openModal({ type: 'volunteer_id' })}
                      className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold border cursor-pointer ${bgMeta.cardClass}`}
                    >
                      <UserCheck className="w-4 h-4" /> Volunteer QR ID
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
                  {[
                    { label: 'Works / Seva', icon: Sparkles, action: () => scrollToSection('lt-works') },
                    { label: 'Awards', icon: Award, action: () => scrollToSection('lt-awards') },
                    { label: 'Gallery', icon: ImageIcon, action: () => scrollToSection('lt-gallery') },
                    { label: 'Grievance', icon: ShieldCheck, action: () => openModal({ type: 'grievance' }) },
                  ].map((nav) => {
                    const Icon = nav.icon;
                    return (
                      <button
                        key={nav.label}
                        type="button"
                        onClick={nav.action}
                        className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${bgMeta.cardClass}`}
                      >
                        <Icon className="w-4 h-4" style={{ color: accent }} />
                        <span>{nav.label}</span>
                      </button>
                    );
                  })}
                </div>

                {renderSocialLinksBar(l.phone, l.mapsUrl, isDarkPage)}
              </div>
            </div>
          </div>
        </section>

        {l.awards.length > 0 && (
          <section id="lt-awards" className="w-full py-12 sm:py-16">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Achievements & Awards Timeline</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {l.awards.map((awd) => (
                  <div
                    key={awd.id}
                    className={`rounded-2xl border p-6 flex flex-col gap-2.5 shadow-xs h-auto ${bgMeta.cardClass}`}
                  >
                    <span
                      className="text-xs font-extrabold tabular-nums px-3 py-1 rounded-lg bg-slate-100 self-start"
                      style={{ color: accent }}
                    >
                      {awd.year}
                    </span>
                    <h3 className="text-base font-bold">{awd.title}</h3>
                    {awd.description && (
                      <p className={`text-sm leading-relaxed ${bgMeta.textMutedClass}`}>
                        {awd.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {l.works.length > 0 && (
          <section id="lt-works" className="w-full py-10 sm:py-14">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Completed Works & Initiatives</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {l.works.map((w) => (
                  <div
                    key={w.id}
                    className={`rounded-2xl border shadow-xs h-auto ${bgMeta.cardClass}`}
                  >
                    <img
                      src={w.image}
                      alt={w.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-56 object-cover rounded-t-2xl bg-slate-200"
                    />
                    <div className="p-5">
                      <h3 className="text-base font-bold">{w.title}</h3>
                      <p className={`text-xs mt-1 flex items-center gap-1 ${bgMeta.textMutedClass}`}>
                        <MapPin className="w-3.5 h-3.5" style={{ color: accent }} /> {w.location}
                      </p>
                      {w.description && (
                        <p className={`text-sm mt-2 leading-relaxed ${bgMeta.textMutedClass}`}>
                          {w.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {l.gallery.length > 0 && (
          <section id="lt-gallery" className="w-full py-10 sm:py-14">
            <div className={INNER_CONTAINER}>
              <h2 className={sectionHeadingClass}>Photo Gallery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {l.gallery.filter((g) => g.url).map((g) => (
                  <img
                    key={g.id}
                    src={g.url}
                    alt={g.caption || 'Community photo'}
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover rounded-2xl bg-slate-200 shadow-xs"
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  const pageBackgroundStyle = dsEffectiveBg.hasGradient && ds?.backgroundGradient
    ? ds.backgroundGradient
    : ds?.appliedByAi && ds.backgroundColor
    ? ds.backgroundColor
    : hasModuleTheme
    ? (moduleTheme.backgroundGradient || moduleTheme.backgroundColor)
    : bgMeta.pageStyle;

  return (
    <div
      className={`w-full min-h-screen relative flex flex-col ${
        isDarkPage ? 'text-slate-50' : 'text-[#0F172A]'
      }`}
      style={{
        ...(!isCustomCover ? { background: pageBackgroundStyle } : undefined),
        ...((ds?.fontFamily || moduleTheme.presetId)
          ? { fontFamily: ds?.fontFamily ? getDesignFontCss(ds.fontFamily) : moduleTheme.fontCss }
          : undefined),
      }}
    >
      {isCustomCover && customCoverUrl && (
        <div className="fixed inset-0 -z-10 overflow-hidden">
          <div
            className="absolute inset-[-20px] bg-cover bg-center"
            style={{
              backgroundImage: `url(${customCoverUrl})`,
              filter: bgBlurPx > 0 ? `blur(${bgBlurPx}px)` : undefined,
            }}
          />
          <div className="absolute inset-0" style={{ backgroundColor: overlayColor }} />
        </div>
      )}

      <main className="w-full flex-1">
        {templateId === 'wedding' && renderWedding()}
        {templateId === 'real_estate' && renderRealEstate()}
        {templateId === 'printing_agency' && renderPrintingAgency()}
        {templateId === 'coaching' && renderCoaching()}
        {templateId === 'restaurant' && renderRestaurant()}
        {templateId === 'leader_trust' && renderLeaderTrust()}

        <section className="w-full py-6">
          <div className={INNER_CONTAINER}>
            <PublicSocialContactBar
              business={business}
              isDark={isDarkPage}
              primaryColor={accent}
            />
          </div>
        </section>
      </main>

      <footer className={`w-full py-8 text-center border-t ${bgMeta.borderClass}`}>
        <a
          href="https://pagebee.in"
          target="_blank"
          rel="noopener noreferrer"
          className={`text-xs font-medium hover:underline ${
            isDarkPage ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          pagebee.in/{business.slug}
        </a>
      </footer>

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
                <p className="text-xs font-mono text-slate-600">
                  {liveUrl.replace(/^https?:\/\//, '')}
                </p>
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

export const SpecializedPublicPageView = memo(SpecializedPublicPageViewInner);
