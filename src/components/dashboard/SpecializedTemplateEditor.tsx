import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  Briefcase,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  Palette,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Save,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { BusinessProfile } from '../../types';
import type {
  CoachingClassLink,
  CoachingPdfItem,
  LeaderAwardItem,
  LeaderWorkItem,
  PrintingPortfolioSample,
  PrintingServiceItem,
  RealEstatePropertyItem,
  RestaurantMenuItem,
  SpecializedGalleryPhoto,
  SpecializedTemplateData,
  SpecializedTemplateId,
  WeddingScheduleItem,
} from '../../types/specializedTemplates';
import {
  SPECIALIZED_ACCENT_SWATCHES,
  SPECIALIZED_BG_PRESETS,
  SPECIALIZED_TEMPLATE_META,
  buildDefaultSpecializedData,
  createItemId,
  resolveSpecializedData,
} from '../../utils/specializedTemplateDefaults';
import { getCanonicalPageBeeUrl, updateBusinessProfile } from '../../services/firebaseService';
import { ImageUploadInput } from '../common/ImageUploadInput';
import type { DashboardTab } from './Sidebar';

interface SpecializedTemplateEditorProps {
  business: BusinessProfile;
  setActiveTab: (tab: DashboardTab) => void;
  onOpenStorefront: () => void;
  onBusinessUpdated?: (updated: BusinessProfile) => void;
  initialSectionTab?: 'content' | 'theme' | 'qr';
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] transition-colors';
const LABEL_CLASS = 'block text-xs font-semibold text-slate-700 mb-1.5';
const SECTION_CARD_CLASS = 'bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs';
const BTN_PRIMARY_CLASS =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-xl transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0';
const BTN_SECONDARY_CLASS =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] text-sm font-medium text-[#0F172A] bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0';

export const SpecializedTemplateEditor: React.FC<SpecializedTemplateEditorProps> = ({
  business,
  setActiveTab,
  onOpenStorefront,
  onBusinessUpdated,
  initialSectionTab = 'content',
}) => {
  const templateId = business.specializedTemplate as SpecializedTemplateId;
  const meta = SPECIALIZED_TEMPLATE_META[templateId] || SPECIALIZED_TEMPLATE_META.wedding;

  const [data, setData] = useState<SpecializedTemplateData>(() =>
    resolveSpecializedData(business)
  );
  const [sectionTab, setSectionTab] = useState<'content' | 'theme' | 'qr'>(initialSectionTab);

  useEffect(() => {
    setSectionTab(initialSectionTab);
  }, [initialSectionTab]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [showSwitchModal, setShowSwitchModal] = useState(false);

  // Generic inline editor IDs for CRUD items
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingSampleId, setEditingSampleId] = useState<string | null>(null);
  const [editingPdfId, setEditingPdfId] = useState<string | null>(null);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [editingAwardId, setEditingAwardId] = useState<string | null>(null);
  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);

  const liveUrl = getCanonicalPageBeeUrl(business);
  const displayUrl = liveUrl.replace(/^https?:\/\//, '');

  useEffect(() => {
    setData(resolveSpecializedData(business));
    setHasUnsaved(false);
  }, [business.id, business.specializedTemplate]);

  useEffect(() => {
    QRCode.toDataURL(liveUrl, {
      width: 520,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [liveUrl]);

  const mutate = (updater: (prev: SpecializedTemplateData) => SpecializedTemplateData) => {
    setData((prev) => updater(prev));
    setHasUnsaved(true);
    setSaveMessage(null);
    setSaveError(null);
  };

  const handleSave = async (overrideData?: SpecializedTemplateData) => {
    const payload = overrideData || data;
    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const profileNameSync: Partial<BusinessProfile> = {};
      if (templateId === 'wedding' && payload.wedding?.coupleNames) {
        profileNameSync.name = payload.wedding.coupleNames;
        profileNameSync.tagline = payload.wedding.invitationLine;
        profileNameSync.banner = payload.wedding.bannerImage;
        profileNameSync.locationUrl = payload.wedding.mapsUrl;
      } else if (templateId === 'real_estate' && payload.real_estate?.agencyName) {
        profileNameSync.name = payload.real_estate.agencyName;
        profileNameSync.tagline = payload.real_estate.tagline;
        profileNameSync.banner = payload.real_estate.heroImage;
        profileNameSync.locationUrl = payload.real_estate.mapsUrl;
      } else if (templateId === 'printing_agency' && payload.printing_agency?.studioName) {
        profileNameSync.name = payload.printing_agency.studioName;
        profileNameSync.tagline = payload.printing_agency.tagline;
        profileNameSync.banner = payload.printing_agency.bannerImage;
        profileNameSync.locationUrl = payload.printing_agency.mapsUrl;
      } else if (templateId === 'coaching' && payload.coaching?.educatorName) {
        profileNameSync.name = payload.coaching.educatorName;
        profileNameSync.tagline = payload.coaching.courseTagline;
        profileNameSync.logo = payload.coaching.photo;
      } else if (templateId === 'restaurant' && payload.restaurant?.restaurantName) {
        profileNameSync.name = payload.restaurant.restaurantName;
        profileNameSync.tagline = payload.restaurant.tagline;
        profileNameSync.banner = payload.restaurant.bannerImage;
        profileNameSync.locationUrl = payload.restaurant.mapsUrl;
      } else if (templateId === 'leader_trust' && payload.leader_trust?.name) {
        profileNameSync.name = payload.leader_trust.name;
        profileNameSync.tagline = `${payload.leader_trust.designation} · ${payload.leader_trust.constituency}`;
        profileNameSync.logo = payload.leader_trust.photo;
        profileNameSync.locationUrl = payload.leader_trust.mapsUrl;
      }

      const updates: Partial<BusinessProfile> = {
        ...profileNameSync,
        themeColor: payload.theme.accentColor,
        accentColor: payload.theme.accentColor,
        isPublished: true,
        storefrontActive: true,
        publicProfileStatus: 'published',
        status: 'active',
        ...(payload.socialLinks
          ? {
              socials: {
                ...(business.socials || {}),
                instagram: payload.socialLinks.instagram || undefined,
                youtube: payload.socialLinks.youtube || undefined,
                facebook: payload.socialLinks.facebook || undefined,
                twitter: payload.socialLinks.twitter || undefined,
                website: payload.socialLinks.website || undefined,
              },
              socialLinks: {
                ...(!Array.isArray(business.socialLinks) && business.socialLinks ? business.socialLinks : {}),
                ...(payload.socialLinks.instagram ? { instagram: payload.socialLinks.instagram } : {}),
                ...(payload.socialLinks.youtube ? { youtube: payload.socialLinks.youtube } : {}),
                ...(payload.socialLinks.facebook ? { facebook: payload.socialLinks.facebook } : {}),
                ...(payload.socialLinks.twitter ? { twitter: payload.socialLinks.twitter } : {}),
                ...(payload.socialLinks.website ? { website: payload.socialLinks.website } : {}),
                ...(payload.socialLinks.whatsapp ? { whatsapp: payload.socialLinks.whatsapp } : {}),
                ...(payload.socialLinks.phone ? { phone: payload.socialLinks.phone } : {}),
              },
              whatsapp: payload.socialLinks.whatsapp || business.whatsapp,
              phone: payload.socialLinks.phone || business.phone,
            }
          : {}),
        specializedTemplate: templateId,
        specializedData: payload,
      };

      await updateBusinessProfile(business.id, updates);
      setHasUnsaved(false);
      setSaveMessage('Saved & live on your public page');
      if (onBusinessUpdated) {
        onBusinessUpdated({ ...business, ...updates });
      }
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save changes. Please retry.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSwitchTemplate = async (nextId: SpecializedTemplateId | null) => {
    setIsSaving(true);
    try {
      if (nextId === null) {
        const updates: Partial<BusinessProfile> = {
          specializedTemplate: undefined,
        };
        await updateBusinessProfile(business.id, {
          specializedTemplate: '' as any,
        });
        setShowSwitchModal(false);
        if (onBusinessUpdated) {
          onBusinessUpdated({ ...business, ...updates, specializedTemplate: undefined });
        }
        setActiveTab('modules');
        return;
      }
      const nextData = buildDefaultSpecializedData(nextId, business);
      const updates: Partial<BusinessProfile> = {
        specializedTemplate: nextId,
        specializedData: nextData,
        themeColor: nextData.theme.accentColor,
      };
      await updateBusinessProfile(business.id, updates);
      setShowSwitchModal(false);
      if (onBusinessUpdated) {
        onBusinessUpdated({ ...business, ...updates });
      }
    } catch (err: any) {
      setSaveError(err?.message || 'Could not switch template.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(liveUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadQr = () => {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `${business.slug || 'pagebee'}-${templateId}-qr.png`;
    link.click();
  };

  // Reusable Gallery CRUD block (used by Wedding, Real Estate, Leader/Trust)
  const renderGalleryEditor = (
    photos: SpecializedGalleryPhoto[],
    onUpdatePhotos: (next: SpecializedGalleryPhoto[]) => void,
    title = 'Photo Gallery'
  ) => (
    <div className={SECTION_CARD_CLASS}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-[#0F172A]">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload or paste image URLs to showcase on your public page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const newId = createItemId('gal');
            onUpdatePhotos([...photos, { id: newId, url: '', caption: '' }]);
            setEditingPhotoId(newId);
          }}
          className={BTN_SECONDARY_CLASS}
        >
          <Plus className="w-4 h-4" /> Add Photo
        </button>
      </div>

      {photos.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
          No photos added yet. Click &ldquo;Add Photo&rdquo; to upload or paste an image URL.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {photos.map((photo) => {
            const isEditing = editingPhotoId === photo.id;
            return (
              <div
                key={photo.id}
                className="border border-slate-200 rounded-xl p-3 bg-slate-50/60 space-y-2.5"
              >
                {photo.url && !isEditing && (
                  <img
                    src={photo.url}
                    alt={photo.caption || 'Gallery photo'}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover rounded-lg bg-slate-200"
                  />
                )}
                {isEditing ? (
                  <>
                    <ImageUploadInput
                      label="Photo"
                      value={photo.url}
                      onChange={(url) =>
                        onUpdatePhotos(
                          photos.map((p) => (p.id === photo.id ? { ...p, url } : p))
                        )
                      }
                      aspectRatio="landscape"
                    />
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      placeholder="Short caption (optional)"
                      value={photo.caption || ''}
                      onChange={(e) =>
                        onUpdatePhotos(
                          photos.map((p) =>
                            p.id === photo.id ? { ...p, caption: e.target.value } : p
                          )
                        )
                      }
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPhotoId(null)}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#14532D] text-white rounded-lg cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {photo.caption || 'Untitled Photo'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingPhotoId(photo.id)}
                        className="p-2 text-slate-600 hover:text-[#14532D] hover:bg-white rounded-lg cursor-pointer"
                        aria-label="Edit photo"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdatePhotos(photos.filter((p) => p.id !== photo.id))}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        aria-label="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // =========================================================================
  // TEMPLATE 1: WEDDINGS & FUNCTIONS
  // =========================================================================
  const renderWeddingEditor = () => {
    const w = data.wedding!;
    const setW = (patch: Partial<typeof w>) =>
      mutate((prev) => ({ ...prev, wedding: { ...prev.wedding!, ...patch } }));

    return (
      <div className="space-y-5">
        <div className={SECTION_CARD_CLASS}>
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Invitation Header & Venue</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ImageUploadInput
                label="Couple / Event Banner Photo"
                value={w.bannerImage}
                onChange={(url) => setW({ bannerImage: url })}
                aspectRatio="landscape"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Couple / Host Names</label>
              <input
                className={INPUT_CLASS}
                value={w.coupleNames}
                onChange={(e) => setW({ coupleNames: e.target.value })}
                placeholder="e.g. Couple or Host Names"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Host WhatsApp / Phone</label>
              <input
                className={INPUT_CLASS}
                value={w.hostPhone}
                onChange={(e) => setW({ hostPhone: e.target.value })}
                placeholder="10-digit mobile number"
              />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Invitation Line</label>
              <textarea
                rows={2}
                className={INPUT_CLASS}
                value={w.invitationLine}
                onChange={(e) => setW({ invitationLine: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Primary Event Date</label>
              <input
                type="date"
                className={INPUT_CLASS}
                value={w.eventDate}
                onChange={(e) => setW({ eventDate: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Event Time</label>
              <input
                className={INPUT_CLASS}
                value={w.eventTime}
                onChange={(e) => setW({ eventTime: e.target.value })}
                placeholder="e.g. 10:30 AM Onwards"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Venue Name</label>
              <input
                className={INPUT_CLASS}
                value={w.venueName}
                onChange={(e) => setW({ venueName: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Google Maps Venue Link</label>
              <input
                className={INPUT_CLASS}
                value={w.mapsUrl}
                onChange={(e) => setW({ mapsUrl: e.target.value })}
                placeholder="https://maps.google.com/..."
              />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Full Venue Address</label>
              <input
                className={INPUT_CLASS}
                value={w.venueAddress}
                onChange={(e) => setW({ venueAddress: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 flex flex-wrap gap-6 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={w.rsvpEnabled}
                  onChange={(e) => setW({ rsvpEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#14532D] rounded"
                />
                Enable Free Guest RSVP Form (saved to CRM)
              </label>
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={w.rsvpQrEnabled}
                  onChange={(e) => setW({ rsvpQrEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#14532D] rounded"
                />
                Issue Instant QR Entry Pass on RSVP
              </label>
            </div>
          </div>
        </div>

        {/* Function Schedule CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Function Schedule</h3>
              <p className="text-xs text-slate-500 mt-0.5">Haldi, Mehendi, Muhurtham, Reception, etc.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newEv: WeddingScheduleItem = {
                  id: createItemId('sch'),
                  title: 'New Ceremony',
                  date: w.eventDate,
                  time: '06:00 PM',
                  venue: w.venueName,
                  notes: '',
                };
                setW({ schedule: [...w.schedule, newEv] });
                setEditingScheduleId(newEv.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Ceremony
            </button>
          </div>
          <div className="space-y-3">
            {w.schedule.map((item) => {
              const isEditing = editingScheduleId === item.id;
              return (
                <div
                  key={item.id}
                  className="border border-slate-200 rounded-xl p-4 bg-slate-50/50"
                >
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>Ceremony Name</label>
                        <input
                          className={INPUT_CLASS}
                          value={item.title}
                          onChange={(e) =>
                            setW({
                              schedule: w.schedule.map((s) =>
                                s.id === item.id ? { ...s, title: e.target.value } : s
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Venue / Hall</label>
                        <input
                          className={INPUT_CLASS}
                          value={item.venue}
                          onChange={(e) =>
                            setW({
                              schedule: w.schedule.map((s) =>
                                s.id === item.id ? { ...s, venue: e.target.value } : s
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Date</label>
                        <input
                          type="date"
                          className={INPUT_CLASS}
                          value={item.date}
                          onChange={(e) =>
                            setW({
                              schedule: w.schedule.map((s) =>
                                s.id === item.id ? { ...s, date: e.target.value } : s
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Time</label>
                        <input
                          className={INPUT_CLASS}
                          value={item.time}
                          onChange={(e) =>
                            setW({
                              schedule: w.schedule.map((s) =>
                                s.id === item.id ? { ...s, time: e.target.value } : s
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Dress Code / Note (optional)</label>
                        <input
                          className={INPUT_CLASS}
                          value={item.notes || ''}
                          onChange={(e) =>
                            setW({
                              schedule: w.schedule.map((s) =>
                                s.id === item.id ? { ...s, notes: e.target.value } : s
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingScheduleId(null)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A]">{item.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          {item.date} · {item.time} · {item.venue}
                        </p>
                        {item.notes && (
                          <p className="text-xs text-slate-500 mt-1">{item.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingScheduleId(item.id)}
                          className="p-2 text-slate-600 hover:text-[#14532D] hover:bg-white rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setW({ schedule: w.schedule.filter((s) => s.id !== item.id) })
                          }
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {renderGalleryEditor(w.gallery, (gallery) => setW({ gallery }), 'Celebration Photo Gallery')}
      </div>
    );
  };

  // =========================================================================
  // TEMPLATE 2: REAL ESTATE AGENTS & DEVELOPERS
  // =========================================================================
  const renderRealEstateEditor = () => {
    const r = data.real_estate!;
    const setR = (patch: Partial<typeof r>) =>
      mutate((prev) => ({ ...prev, real_estate: { ...prev.real_estate!, ...patch } }));

    return (
      <div className="space-y-5">
        <div className={SECTION_CARD_CLASS}>
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Featured Venture / Hero Property</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ImageUploadInput
                label="Hero Property Photo"
                value={r.heroImage}
                onChange={(url) => setR({ heroImage: url })}
                aspectRatio="landscape"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Agency / Developer Name</label>
              <input className={INPUT_CLASS} value={r.agencyName} onChange={(e) => setR({ agencyName: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Agent WhatsApp / Phone</label>
              <input className={INPUT_CLASS} value={r.agentPhone} onChange={(e) => setR({ agentPhone: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Featured Property Title</label>
              <input className={INPUT_CLASS} value={r.heroTitle} onChange={(e) => setR({ heroTitle: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Price (₹)</label>
              <input className={INPUT_CLASS} value={r.heroPrice} onChange={(e) => setR({ heroPrice: e.target.value })} placeholder="e.g. ₹78.5 Lakhs" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Size / Area (Sq.Ft / Sq.Yds)</label>
              <input className={INPUT_CLASS} value={r.heroArea} onChange={(e) => setR({ heroArea: e.target.value })} placeholder="e.g. 1,680 Sq.Ft" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Location</label>
              <input className={INPUT_CLASS} value={r.heroLocation} onChange={(e) => setR({ heroLocation: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Google Maps Link</label>
              <input className={INPUT_CLASS} value={r.mapsUrl} onChange={(e) => setR({ mapsUrl: e.target.value })} placeholder="https://maps.google.com/..." />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Video Tour URL (YouTube / Reel, optional)</label>
              <input className={INPUT_CLASS} value={r.videoTourUrl} onChange={(e) => setR({ videoTourUrl: e.target.value })} placeholder="https://youtube.com/..." />
            </div>
          </div>
        </div>

        {/* Property Listings CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Property Listings</h3>
              <p className="text-xs text-slate-500 mt-0.5">Add plots, flats, villas, or commercial properties.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newProp: RealEstatePropertyItem = {
                  id: createItemId('prop'),
                  title: 'New Plot / Flat',
                  priceLabel: '₹45 Lakhs',
                  areaLabel: '200 Sq.Yds',
                  propertyType: 'Plot',
                  location: r.heroLocation,
                  mapsUrl: r.mapsUrl,
                  image: r.heroImage,
                  highlights: 'Clear Title · Bank Loan Ready',
                };
                setR({ properties: [...r.properties, newProp] });
                setEditingPropertyId(newProp.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Property
            </button>
          </div>
          <div className="space-y-3">
            {r.properties.map((prop) => {
              const isEditing = editingPropertyId === prop.id;
              return (
                <div key={prop.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <ImageUploadInput
                          label="Property Photo"
                          value={prop.image}
                          onChange={(url) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id ? { ...p, image: url } : p
                              ),
                            })
                          }
                          aspectRatio="landscape"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Property Title</label>
                        <input
                          className={INPUT_CLASS}
                          value={prop.title}
                          onChange={(e) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id ? { ...p, title: e.target.value } : p
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Type</label>
                        <select
                          className={INPUT_CLASS}
                          value={prop.propertyType}
                          onChange={(e) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id
                                  ? { ...p, propertyType: e.target.value as RealEstatePropertyItem['propertyType'] }
                                  : p
                              ),
                            })
                          }
                        >
                          <option value="Plot">Plot</option>
                          <option value="Flat">Flat</option>
                          <option value="Villa">Villa</option>
                          <option value="Commercial">Commercial</option>
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Price (₹)</label>
                        <input
                          className={INPUT_CLASS}
                          value={prop.priceLabel}
                          onChange={(e) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id ? { ...p, priceLabel: e.target.value } : p
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Area / Size</label>
                        <input
                          className={INPUT_CLASS}
                          value={prop.areaLabel}
                          onChange={(e) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id ? { ...p, areaLabel: e.target.value } : p
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Location</label>
                        <input
                          className={INPUT_CLASS}
                          value={prop.location}
                          onChange={(e) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id ? { ...p, location: e.target.value } : p
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Highlights</label>
                        <input
                          className={INPUT_CLASS}
                          value={prop.highlights || ''}
                          onChange={(e) =>
                            setR({
                              properties: r.properties.map((p) =>
                                p.id === prop.id ? { ...p, highlights: e.target.value } : p
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingPropertyId(null)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prop.image}
                          alt={prop.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 rounded-lg object-cover bg-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0F172A] truncate">{prop.title}</p>
                          <p className="text-xs text-slate-600 tabular-nums">
                            {prop.priceLabel} · {prop.areaLabel} · {prop.propertyType}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingPropertyId(prop.id)}
                          className="p-2 text-slate-600 hover:text-[#14532D] hover:bg-white rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setR({ properties: r.properties.filter((p) => p.id !== prop.id) })
                          }
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {renderGalleryEditor(r.gallery, (gallery) => setR({ gallery }), 'Property Photos Gallery')}
      </div>
    );
  };

  // =========================================================================
  // TEMPLATE 3: PRINTING SHOPS & DESIGN AGENCIES
  // =========================================================================
  const renderPrintingAgencyEditor = () => {
    const p = data.printing_agency!;
    const setP = (patch: Partial<typeof p>) =>
      mutate((prev) => ({ ...prev, printing_agency: { ...prev.printing_agency!, ...patch } }));

    return (
      <div className="space-y-5">
        {/* Direct link to Agency Client Page Creator & High-Res Print QR */}
        <div className="bg-[#14532D] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold">Client Page Creator & High-Res Print QR Studio</h3>
            <p className="text-xs text-emerald-100 mt-1">
              Create client pages (pagebee.in/&#123;clientSlug&#125;) and download print-ready PNGs for visiting cards, standees & flex banners.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('agency')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#14532D] bg-white hover:bg-emerald-50 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" /> Open Agency Studio
          </button>
        </div>

        <div className={SECTION_CARD_CLASS}>
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Studio Header & Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ImageUploadInput
                label="Studio Banner Photo"
                value={p.bannerImage}
                onChange={(url) => setP({ bannerImage: url })}
                aspectRatio="landscape"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Studio Name</label>
              <input className={INPUT_CLASS} value={p.studioName} onChange={(e) => setP({ studioName: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Phone / WhatsApp</label>
              <input className={INPUT_CLASS} value={p.phone} onChange={(e) => setP({ phone: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Tagline</label>
              <input className={INPUT_CLASS} value={p.tagline} onChange={(e) => setP({ tagline: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Shop Address</label>
              <input className={INPUT_CLASS} value={p.address} onChange={(e) => setP({ address: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Google Maps Link</label>
              <input className={INPUT_CLASS} value={p.mapsUrl} onChange={(e) => setP({ mapsUrl: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Services Grid CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-[#0F172A]">Services Grid</h3>
            <button
              type="button"
              onClick={() => {
                const newSrv: PrintingServiceItem = {
                  id: createItemId('srv'),
                  title: 'New Print Service',
                  subtitle: 'Fast turnaround',
                  iconKey: 'cards',
                };
                setP({ services: [...p.services, newSrv] });
                setEditingServiceId(newSrv.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Service
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {p.services.map((srv) => {
              const isEditing = editingServiceId === srv.id;
              return (
                <div key={srv.id} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <input
                        className={INPUT_CLASS}
                        value={srv.title}
                        placeholder="Service title"
                        onChange={(e) =>
                          setP({
                            services: p.services.map((s) =>
                              s.id === srv.id ? { ...s, title: e.target.value } : s
                            ),
                          })
                        }
                      />
                      <input
                        className={INPUT_CLASS}
                        value={srv.subtitle}
                        placeholder="Short description"
                        onChange={(e) =>
                          setP({
                            services: p.services.map((s) =>
                              s.id === srv.id ? { ...s, subtitle: e.target.value } : s
                            ),
                          })
                        }
                      />
                      <select
                        className={INPUT_CLASS}
                        value={srv.iconKey}
                        onChange={(e) =>
                          setP({
                            services: p.services.map((s) =>
                              s.id === srv.id
                                ? { ...s, iconKey: e.target.value as PrintingServiceItem['iconKey'] }
                                : s
                            ),
                          })
                        }
                      >
                        <option value="cards">Visiting Cards Icon</option>
                        <option value="flex">Flex Banners Icon</option>
                        <option value="stickers">Stickers Icon</option>
                        <option value="brochures">Brochures Icon</option>
                      </select>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingServiceId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{srv.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{srv.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingServiceId(srv.id)}
                          className="p-1.5 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setP({ services: p.services.filter((s) => s.id !== srv.id) })
                          }
                          className="p-1.5 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Portfolio Samples CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-[#0F172A]">Portfolio Samples</h3>
            <button
              type="button"
              onClick={() => {
                const newSmp: PrintingPortfolioSample = {
                  id: createItemId('smp'),
                  title: 'New Sample Work',
                  category: 'Print',
                  image: p.bannerImage,
                };
                setP({ samples: [...p.samples, newSmp] });
                setEditingSampleId(newSmp.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Sample
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {p.samples.map((smp) => {
              const isEditing = editingSampleId === smp.id;
              return (
                <div key={smp.id} className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2.5">
                  {!isEditing && smp.image && (
                    <img
                      src={smp.image}
                      alt={smp.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-36 object-cover rounded-lg bg-slate-200"
                    />
                  )}
                  {isEditing ? (
                    <>
                      <ImageUploadInput
                        label="Sample Photo"
                        value={smp.image}
                        onChange={(url) =>
                          setP({
                            samples: p.samples.map((x) =>
                              x.id === smp.id ? { ...x, image: url } : x
                            ),
                          })
                        }
                        aspectRatio="landscape"
                      />
                      <input
                        className={INPUT_CLASS}
                        value={smp.title}
                        placeholder="Sample title"
                        onChange={(e) =>
                          setP({
                            samples: p.samples.map((x) =>
                              x.id === smp.id ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                      />
                      <input
                        className={INPUT_CLASS}
                        value={smp.category}
                        placeholder="Category (e.g. Flex, Cards)"
                        onChange={(e) =>
                          setP({
                            samples: p.samples.map((x) =>
                              x.id === smp.id ? { ...x, category: e.target.value } : x
                            ),
                          })
                        }
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingSampleId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{smp.title}</p>
                        <p className="text-xs text-slate-500">{smp.category}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingSampleId(smp.id)}
                          className="p-1.5 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setP({ samples: p.samples.filter((x) => x.id !== smp.id) })
                          }
                          className="p-1.5 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TEMPLATE 4: COLLEGES, COACHING & TEACHERS
  // =========================================================================
  const renderCoachingEditor = () => {
    const c = data.coaching!;
    const setC = (patch: Partial<typeof c>) =>
      mutate((prev) => ({ ...prev, coaching: { ...prev.coaching!, ...patch } }));

    return (
      <div className="space-y-5">
        <div className={SECTION_CARD_CLASS}>
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Educator / Institute Profile</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ImageUploadInput
                label="Educator / Institute Banner Photo"
                value={c.photo}
                onChange={(url) => setC({ photo: url })}
                aspectRatio="landscape"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Educator / Institute Name</label>
              <input className={INPUT_CLASS} value={c.educatorName} onChange={(e) => setC({ educatorName: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>WhatsApp / Contact Number</label>
              <input className={INPUT_CLASS} value={c.phone} onChange={(e) => setC({ phone: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Subject / Course Tagline</label>
              <input className={INPUT_CLASS} value={c.courseTagline} onChange={(e) => setC({ courseTagline: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Institute Address (optional)</label>
              <input className={INPUT_CLASS} value={c.instituteAddress || ''} onChange={(e) => setC({ instituteAddress: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Free PDF Notes CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Free Study Notes & Mock Test PDFs</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Students enter Name + WhatsApp before instant free download (zero payment prompt).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newPdf: CoachingPdfItem = {
                  id: createItemId('pdf'),
                  title: 'New Study Notes PDF',
                  subject: 'General',
                  description: 'Free downloadable PDF for exam preparation.',
                  pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
                  pagesLabel: 'Free PDF',
                };
                setC({ pdfs: [...c.pdfs, newPdf] });
                setEditingPdfId(newPdf.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add PDF
            </button>
          </div>
          <div className="space-y-3">
            {c.pdfs.map((pdf) => {
              const isEditing = editingPdfId === pdf.id;
              return (
                <div key={pdf.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>PDF Title</label>
                        <input
                          className={INPUT_CLASS}
                          value={pdf.title}
                          onChange={(e) =>
                            setC({
                              pdfs: c.pdfs.map((x) =>
                                x.id === pdf.id ? { ...x, title: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Subject / Exam</label>
                        <input
                          className={INPUT_CLASS}
                          value={pdf.subject}
                          onChange={(e) =>
                            setC({
                              pdfs: c.pdfs.map((x) =>
                                x.id === pdf.id ? { ...x, subject: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Label (e.g. 40 Pages · Free)</label>
                        <input
                          className={INPUT_CLASS}
                          value={pdf.pagesLabel || ''}
                          onChange={(e) =>
                            setC({
                              pdfs: c.pdfs.map((x) =>
                                x.id === pdf.id ? { ...x, pagesLabel: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>PDF Download URL (Google Drive / Dropbox / Direct HTTPS)</label>
                        <input
                          className={INPUT_CLASS}
                          value={pdf.pdfUrl}
                          placeholder="https://..."
                          onChange={(e) =>
                            setC({
                              pdfs: c.pdfs.map((x) =>
                                x.id === pdf.id ? { ...x, pdfUrl: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Short Description</label>
                        <input
                          className={INPUT_CLASS}
                          value={pdf.description}
                          onChange={(e) =>
                            setC({
                              pdfs: c.pdfs.map((x) =>
                                x.id === pdf.id ? { ...x, description: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingPdfId(null)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A]">{pdf.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {pdf.subject} · {pdf.pagesLabel || 'Free PDF'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingPdfId(pdf.id)}
                          className="p-2 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setC({ pdfs: c.pdfs.filter((x) => x.id !== pdf.id) })}
                          className="p-2 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Online Class Links CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-[#0F172A]">Online Class & Batch Links</h3>
            <button
              type="button"
              onClick={() => {
                const newCls: CoachingClassLink = {
                  id: createItemId('cls'),
                  title: 'Live Doubt Class',
                  schedule: 'Daily · 7:00 PM',
                  url: 'https://meet.google.com/',
                };
                setC({ classLinks: [...c.classLinks, newCls] });
                setEditingClassId(newCls.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Class Link
            </button>
          </div>
          <div className="space-y-3">
            {c.classLinks.map((cls) => {
              const isEditing = editingClassId === cls.id;
              return (
                <div key={cls.id} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        className={INPUT_CLASS}
                        value={cls.title}
                        placeholder="Class title"
                        onChange={(e) =>
                          setC({
                            classLinks: c.classLinks.map((x) =>
                              x.id === cls.id ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                      />
                      <input
                        className={INPUT_CLASS}
                        value={cls.schedule}
                        placeholder="Schedule (e.g. Mon-Fri 7 PM)"
                        onChange={(e) =>
                          setC({
                            classLinks: c.classLinks.map((x) =>
                              x.id === cls.id ? { ...x, schedule: e.target.value } : x
                            ),
                          })
                        }
                      />
                      <div className="sm:col-span-2">
                        <input
                          className={INPUT_CLASS}
                          value={cls.url}
                          placeholder="https://meet.google.com/..."
                          onChange={(e) =>
                            setC({
                              classLinks: c.classLinks.map((x) =>
                                x.id === cls.id ? { ...x, url: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingClassId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{cls.title}</p>
                        <p className="text-xs text-slate-500">{cls.schedule}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingClassId(cls.id)}
                          className="p-1.5 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setC({ classLinks: c.classLinks.filter((x) => x.id !== cls.id) })
                          }
                          className="p-1.5 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TEMPLATE 5: HOTELS, RESTAURANTS & DHABAS
  // =========================================================================
  const renderRestaurantEditor = () => {
    const rest = data.restaurant!;
    const setRest = (patch: Partial<typeof rest>) =>
      mutate((prev) => ({ ...prev, restaurant: { ...prev.restaurant!, ...patch } }));

    return (
      <div className="space-y-5">
        <div className={SECTION_CARD_CLASS}>
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Restaurant / Dhaba Header</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ImageUploadInput
                label="Food Banner Photo"
                value={rest.bannerImage}
                onChange={(url) => setRest({ bannerImage: url })}
                aspectRatio="landscape"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Restaurant Name</label>
              <input className={INPUT_CLASS} value={rest.restaurantName} onChange={(e) => setRest({ restaurantName: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Phone / Table Help</label>
              <input className={INPUT_CLASS} value={rest.phone} onChange={(e) => setRest({ phone: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Tagline</label>
              <input className={INPUT_CLASS} value={rest.tagline} onChange={(e) => setRest({ tagline: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Opening Hours</label>
              <input className={INPUT_CLASS} value={rest.timing} onChange={(e) => setRest({ timing: e.target.value })} placeholder="11:00 AM – 11:00 PM" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Google Maps Link</label>
              <input className={INPUT_CLASS} value={rest.mapsUrl} onChange={(e) => setRest({ mapsUrl: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Address</label>
              <input className={INPUT_CLASS} value={rest.address} onChange={(e) => setRest({ address: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Pay at Counter Note (no online payment gateway)</label>
              <input className={INPUT_CLASS} value={rest.payAtCounterNote} onChange={(e) => setRest({ payAtCounterNote: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Digital Menu Items CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Digital Menu Items</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Instant live updates on your QR Table Menu — Pay at Counter only, zero checkout friction.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newDish: RestaurantMenuItem = {
                  id: createItemId('dish'),
                  name: 'New Dish',
                  category: 'Main Course',
                  price: 180,
                  isVeg: true,
                  description: '',
                  image: rest.bannerImage,
                  isAvailable: true,
                };
                setRest({ menuItems: [...rest.menuItems, newDish] });
                setEditingDishId(newDish.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Dish
            </button>
          </div>
          <div className="space-y-3">
            {rest.menuItems.map((dish) => {
              const isEditing = editingDishId === dish.id;
              return (
                <div key={dish.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <ImageUploadInput
                          label="Dish Photo"
                          value={dish.image}
                          onChange={(url) =>
                            setRest({
                              menuItems: rest.menuItems.map((d) =>
                                d.id === dish.id ? { ...d, image: url } : d
                              ),
                            })
                          }
                          aspectRatio="square"
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Dish Name</label>
                        <input
                          className={INPUT_CLASS}
                          value={dish.name}
                          onChange={(e) =>
                            setRest({
                              menuItems: rest.menuItems.map((d) =>
                                d.id === dish.id ? { ...d, name: e.target.value } : d
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Category</label>
                        <input
                          className={INPUT_CLASS}
                          value={dish.category}
                          placeholder="e.g. Starters, Biryani, Combos"
                          onChange={(e) =>
                            setRest({
                              menuItems: rest.menuItems.map((d) =>
                                d.id === dish.id ? { ...d, category: e.target.value } : d
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Price (₹)</label>
                        <input
                          type="number"
                          min={0}
                          className={INPUT_CLASS}
                          value={dish.price}
                          onChange={(e) =>
                            setRest({
                              menuItems: rest.menuItems.map((d) =>
                                d.id === dish.id ? { ...d, price: Math.max(0, Number(e.target.value) || 0) } : d
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="flex items-end gap-5 pb-2">
                        <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={dish.isVeg}
                            onChange={(e) =>
                              setRest({
                                menuItems: rest.menuItems.map((d) =>
                                  d.id === dish.id ? { ...d, isVeg: e.target.checked } : d
                                ),
                              })
                            }
                            className="w-4 h-4 accent-emerald-700"
                          />
                          Pure Veg
                        </label>
                        <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={dish.isAvailable}
                            onChange={(e) =>
                              setRest({
                                menuItems: rest.menuItems.map((d) =>
                                  d.id === dish.id ? { ...d, isAvailable: e.target.checked } : d
                                ),
                              })
                            }
                            className="w-4 h-4 accent-[#14532D]"
                          />
                          Available
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Short Description (optional)</label>
                        <input
                          className={INPUT_CLASS}
                          value={dish.description || ''}
                          onChange={(e) =>
                            setRest({
                              menuItems: rest.menuItems.map((d) =>
                                d.id === dish.id ? { ...d, description: e.target.value } : d
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingDishId(null)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={dish.image}
                          alt={dish.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-3 h-3 rounded-xs border flex items-center justify-center shrink-0 ${
                                dish.isVeg ? 'border-emerald-700' : 'border-rose-700'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  dish.isVeg ? 'bg-emerald-700' : 'bg-rose-700'
                                }`}
                              />
                            </span>
                            <p className="text-sm font-bold text-[#0F172A] truncate">{dish.name}</p>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                            {dish.category} · ₹{dish.price}
                            {!dish.isAvailable ? ' · Sold out' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingDishId(dish.id)}
                          className="p-2 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRest({
                              menuItems: rest.menuItems.filter((d) => d.id !== dish.id),
                            })
                          }
                          className="p-2 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // TEMPLATE 6: PUBLIC FIGURES, LEADERS, TRUSTS & TEMPLES
  // =========================================================================
  const renderLeaderTrustEditor = () => {
    const l = data.leader_trust!;
    const setL = (patch: Partial<typeof l>) =>
      mutate((prev) => ({ ...prev, leader_trust: { ...prev.leader_trust!, ...patch } }));

    return (
      <div className="space-y-5">
        <div className={SECTION_CARD_CLASS}>
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Profile & Role</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ImageUploadInput
                label="Portrait / Trust / Temple Photo"
                value={l.photo}
                onChange={(url) => setL({ photo: url })}
                aspectRatio="square"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Full Name / Trust / Temple Name</label>
              <input className={INPUT_CLASS} value={l.name} onChange={(e) => setL({ name: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Designation / Title</label>
              <input
                className={INPUT_CLASS}
                value={l.designation}
                placeholder="MLA, Chairperson, Ward Member, Trust, Temple"
                onChange={(e) => setL({ designation: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Constituency / Area</label>
              <input className={INPUT_CLASS} value={l.constituency} onChange={(e) => setL({ constituency: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Office Phone / WhatsApp</label>
              <input className={INPUT_CLASS} value={l.phone} onChange={(e) => setL({ phone: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Short Bio / Service Mission</label>
              <textarea rows={2} className={INPUT_CLASS} value={l.bio} onChange={(e) => setL({ bio: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Office / Temple Address</label>
              <input className={INPUT_CLASS} value={l.officeAddress} onChange={(e) => setL({ officeAddress: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Google Maps Link</label>
              <input className={INPUT_CLASS} value={l.mapsUrl} onChange={(e) => setL({ mapsUrl: e.target.value })} />
            </div>
            <div className="md:col-span-2 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={l.volunteerPassEnabled}
                  onChange={(e) => setL({ volunteerPassEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#14532D]"
                />
                Enable Free Volunteer / Member QR ID Pass
              </label>
            </div>
          </div>
        </div>

        {/* Achievements & Awards Timeline CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Achievements & Awards Timeline</h3>
              <p className="text-xs text-slate-500 mt-0.5">Year-wise recognitions, awards, and milestones.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newAwd: LeaderAwardItem = {
                  id: createItemId('awd'),
                  year: String(new Date().getFullYear()),
                  title: 'New Award / Milestone',
                  description: '',
                };
                setL({ awards: [newAwd, ...l.awards] });
                setEditingAwardId(newAwd.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Award
            </button>
          </div>
          <div className="space-y-3">
            {l.awards.map((awd) => {
              const isEditing = editingAwardId === awd.id;
              return (
                <div key={awd.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>Year</label>
                        <input
                          className={INPUT_CLASS}
                          value={awd.year}
                          placeholder="2025"
                          onChange={(e) =>
                            setL({
                              awards: l.awards.map((x) =>
                                x.id === awd.id ? { ...x, year: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className={LABEL_CLASS}>Award / Achievement Title</label>
                        <input
                          className={INPUT_CLASS}
                          value={awd.title}
                          onChange={(e) =>
                            setL({
                              awards: l.awards.map((x) =>
                                x.id === awd.id ? { ...x, title: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className={LABEL_CLASS}>Description</label>
                        <textarea
                          rows={2}
                          className={INPUT_CLASS}
                          value={awd.description}
                          onChange={(e) =>
                            setL({
                              awards: l.awards.map((x) =>
                                x.id === awd.id ? { ...x, description: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingAwardId(null)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#14532D] tabular-nums">{awd.year}</p>
                        <p className="text-sm font-bold text-[#0F172A]">{awd.title}</p>
                        {awd.description && (
                          <p className="text-xs text-slate-600 mt-0.5">{awd.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingAwardId(awd.id)}
                          className="p-2 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setL({ awards: l.awards.filter((x) => x.id !== awd.id) })}
                          className="p-2 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Completed Works & Initiatives CRUD */}
        <div className={SECTION_CARD_CLASS}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Completed Works & Initiatives</h3>
              <p className="text-xs text-slate-500 mt-0.5">Development works, seva drives, or temple/trust events.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newWork: LeaderWorkItem = {
                  id: createItemId('wrk'),
                  title: 'New Completed Work',
                  location: l.constituency,
                  image: l.photo,
                  description: '',
                };
                setL({ works: [...l.works, newWork] });
                setEditingWorkId(newWork.id);
              }}
              className={BTN_SECONDARY_CLASS}
            >
              <Plus className="w-4 h-4" /> Add Work
            </button>
          </div>
          <div className="space-y-3">
            {l.works.map((work) => {
              const isEditing = editingWorkId === work.id;
              return (
                <div key={work.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <ImageUploadInput
                          label="Work / Event Photo"
                          value={work.image}
                          onChange={(url) =>
                            setL({
                              works: l.works.map((x) =>
                                x.id === work.id ? { ...x, image: url } : x
                              ),
                            })
                          }
                          aspectRatio="landscape"
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Title</label>
                        <input
                          className={INPUT_CLASS}
                          value={work.title}
                          onChange={(e) =>
                            setL({
                              works: l.works.map((x) =>
                                x.id === work.id ? { ...x, title: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Location</label>
                        <input
                          className={INPUT_CLASS}
                          value={work.location}
                          onChange={(e) =>
                            setL({
                              works: l.works.map((x) =>
                                x.id === work.id ? { ...x, location: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Description</label>
                        <input
                          className={INPUT_CLASS}
                          value={work.description || ''}
                          onChange={(e) =>
                            setL({
                              works: l.works.map((x) =>
                                x.id === work.id ? { ...x, description: e.target.value } : x
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingWorkId(null)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={work.image}
                          alt={work.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 rounded-lg object-cover bg-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0F172A] truncate">{work.title}</p>
                          <p className="text-xs text-slate-600 truncate">{work.location}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingWorkId(work.id)}
                          className="p-2 text-slate-600 hover:text-[#14532D] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setL({ works: l.works.filter((x) => x.id !== work.id) })}
                          className="p-2 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {renderGalleryEditor(l.gallery, (gallery) => setL({ gallery }), 'Public Photo Gallery')}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      {/* Top Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D] uppercase tracking-wider">
            <span>{meta.shortTitle}</span>
            <span>·</span>
            <span>Dedicated Editor</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 truncate">
            {business.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
            <span className="font-mono text-[#0F172A] truncate max-w-[260px] sm:max-w-none">
              {displayUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1 text-[#14532D] font-semibold hover:underline cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button type="button" onClick={onOpenStorefront} className={BTN_SECONDARY_CLASS}>
            <ExternalLink className="w-4 h-4" /> View Live Page
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={isSaving}
            className={BTN_PRIMARY_CLASS}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isSaving ? 'Saving...' : hasUnsaved ? 'Save & Publish' : 'Saved'}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {(saveMessage || saveError) && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border ${
            saveError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-[#14532D]'
          }`}
        >
          {saveError || saveMessage}
        </div>
      )}

      {/* Clean Section Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
        {[
          { id: 'content' as const, label: 'Edit Content', icon: Layers },
          { id: 'theme' as const, label: 'Theme & Background', icon: Palette },
          {
            id: 'qr' as const,
            label: templateId === 'restaurant' ? 'Table QR Code' : 'Share & QR',
            icon: QrCode,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#14532D] text-[#14532D]'
                  : 'border-transparent text-slate-500 hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      {sectionTab === 'content' && (
        <div className="space-y-5">
          {templateId === 'wedding' && renderWeddingEditor()}
          {templateId === 'real_estate' && renderRealEstateEditor()}
          {templateId === 'printing_agency' && renderPrintingAgencyEditor()}
          {templateId === 'coaching' && renderCoachingEditor()}
          {templateId === 'restaurant' && renderRestaurantEditor()}
          {templateId === 'leader_trust' && renderLeaderTrustEditor()}

          {/* Social Media & Direct Contact Links (All 6 Templates) */}
          <div className={SECTION_CARD_CLASS}>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">
                Social Media & Direct Contact Links
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Interactive social and contact buttons displayed inside your public page hero card.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'instagram' as const, label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle' },
                { key: 'youtube' as const, label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel' },
                { key: 'facebook' as const, label: 'Facebook URL', placeholder: 'https://facebook.com/yourpage' },
                { key: 'twitter' as const, label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle' },
                { key: 'whatsapp' as const, label: 'WhatsApp Number', placeholder: '10-digit WhatsApp number' },
                { key: 'phone' as const, label: 'Phone Call Number', placeholder: '10-digit calling number' },
                { key: 'website' as const, label: 'Website / Location Link', placeholder: 'https://yourwebsite.com' },
              ].map((field) => (
                <div key={field.key} className={field.key === 'website' ? 'sm:col-span-2' : ''}>
                  <label className={LABEL_CLASS}>{field.label}</label>
                  <input
                    className={INPUT_CLASS}
                    value={data.socialLinks?.[field.key] || ''}
                    placeholder={field.placeholder}
                    onChange={(e) =>
                      mutate((prev) => ({
                        ...prev,
                        socialLinks: {
                          ...(prev.socialLinks || {}),
                          [field.key]: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {sectionTab === 'theme' && (
        <div className={SECTION_CARD_CLASS + ' space-y-6'}>
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">
              Curated Themes & Backgrounds ({SPECIALIZED_BG_PRESETS.length} Options)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a curated gradient theme or upload a custom wallpaper with adjustable overlay & blur.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-4">
              {SPECIALIZED_BG_PRESETS.map((preset) => {
                const selected = data.theme.bgPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      mutate((prev) => ({
                        ...prev,
                        theme: {
                          ...prev.theme,
                          bgPreset: preset.id,
                          accentColor: preset.defaultAccent || prev.theme.accentColor,
                        },
                      }))
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#14532D] ring-2 ring-[#14532D]/15 bg-emerald-50/40'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div
                      className="w-full h-11 rounded-lg border border-black/10 mb-2"
                      style={{ background: preset.swatchStyle }}
                    />
                    <p className="text-xs font-semibold text-[#0F172A] leading-tight">
                      {preset.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {data.theme.bgPreset === 'custom_image' && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <ImageUploadInput
                label="Custom Background Wallpaper (Upload Image or URL)"
                value={data.theme.customCoverImage || ''}
                onChange={(url) =>
                  mutate((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, customCoverImage: url },
                  }))
                }
                aspectRatio="landscape"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className={LABEL_CLASS}>Overlay Tone</label>
                  <div className="flex gap-2">
                    {(['dark', 'light'] as const).map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() =>
                          mutate((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, overlayTone: tone },
                          }))
                        }
                        className={`flex-1 py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                          (data.theme.overlayTone || 'dark') === tone
                            ? 'bg-[#14532D] text-white border-[#14532D]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Overlay Strength ({data.theme.overlayOpacity ?? 55}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={data.theme.overlayOpacity ?? 55}
                    onChange={(e) =>
                      mutate((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, overlayOpacity: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[#14532D] mt-2"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Background Blur ({data.theme.bgBlur ?? 0}px)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    value={data.theme.bgBlur ?? 0}
                    onChange={(e) =>
                      mutate((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, bgBlur: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[#14532D] mt-2"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-base font-bold text-[#0F172A]">Accent Color</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Applied to primary buttons, highlights, and key icons on your public page.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-4">
              {SPECIALIZED_ACCENT_SWATCHES.map((swatch) => {
                const selected = data.theme.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() =>
                      mutate((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, accentColor: swatch.hex },
                      }))
                    }
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      selected
                        ? 'border-[#0F172A] ring-2 ring-slate-200 bg-slate-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/10"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.name}
                  </button>
                );
              })}
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
                <input
                  type="color"
                  value={data.theme.accentColor}
                  onChange={(e) =>
                    mutate((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, accentColor: e.target.value },
                    }))
                  }
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                />
                Custom
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              className={BTN_PRIMARY_CLASS}
            >
              <Save className="w-4 h-4" /> Save Theme
            </button>
          </div>
        </div>
      )}

      {sectionTab === 'qr' && (
        <div className={SECTION_CARD_CLASS + ' flex flex-col sm:flex-row items-center gap-6'}>
          <div className="p-4 bg-white border border-slate-200 rounded-2xl shrink-0">
            {qrUrl ? (
              <img src={qrUrl} alt="Page QR Code" className="w-44 h-44 object-contain" />
            ) : (
              <div className="w-44 h-44 bg-slate-100 rounded-xl animate-pulse" />
            )}
          </div>
          <div className="space-y-3 text-center sm:text-left">
            <h3 className="text-lg font-bold text-[#0F172A]">
              {templateId === 'restaurant'
                ? 'Printable Table QR Menu'
                : templateId === 'wedding'
                ? 'Wedding Invite & RSVP QR'
                : 'Your Public Page QR'}
            </h3>
            <p className="text-sm text-slate-600 max-w-md">
              Scan to open <span className="font-mono text-[#0F172A]">{displayUrl}</span> directly on any phone — no app required.
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 pt-1">
              <button type="button" onClick={handleDownloadQr} className={BTN_PRIMARY_CLASS}>
                <Download className="w-4 h-4" /> Download PNG QR
              </button>
              <button type="button" onClick={handleCopyUrl} className={BTN_SECONDARY_CLASS}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Switch Template Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 text-xs text-slate-500">
        <span>
          Using dedicated <strong className="text-slate-700">{meta.title}</strong> editor (clutter hidden).
        </span>
        <button
          type="button"
          onClick={() => setShowSwitchModal(true)}
          className="text-[#14532D] font-semibold hover:underline cursor-pointer text-left sm:text-right"
        >
          Switch Template / Use Standard Modules
        </button>
      </div>

      {/* Template Switch Modal */}
      {showSwitchModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#0F172A]">Switch Template</h2>
              <button
                type="button"
                onClick={() => setShowSwitchModal(false)}
                className="p-2 text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(SPECIALIZED_TEMPLATE_META) as SpecializedTemplateId[]).map((id) => {
                const t = SPECIALIZED_TEMPLATE_META[id];
                const isCurrent = id === templateId;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={isSaving || isCurrent}
                    onClick={() => handleSwitchTemplate(id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#14532D] bg-emerald-50/50'
                        : 'border-slate-200 hover:border-[#14532D] bg-white'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#0F172A]">
                      {t.title} {isCurrent ? '(Current)' : ''}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{t.description}</p>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSwitchTemplate(null)}
                className="text-xs font-semibold text-slate-600 hover:text-[#0F172A] underline cursor-pointer"
              >
                Switch back to Standard Store / Creator Modules
              </button>
              <button
                type="button"
                onClick={() => setShowSwitchModal(false)}
                className={BTN_SECONDARY_CLASS}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
