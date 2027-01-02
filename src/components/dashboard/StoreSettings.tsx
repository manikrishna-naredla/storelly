import { useLanguage } from '../../context/LanguageContext';
import React, { useState, useEffect, useRef } from 'react';
import {
  Store,
  MapPin,
  Phone,
  MessageCircle,
  CreditCard,
  Image as ImageIcon,
  Save,
  Loader2,
  CheckCircle2,
  Globe,
  Sparkles,
  Bell,
  ShieldAlert,
  Trash2, Plus, Share2,
  FileEdit,
  RotateCcw,
  ShoppingBag,
  Zap,
  Palette,
  Check,
} from 'lucide-react';
import { BusinessProfile, BusinessType } from '../../types';
import { updateBusinessProfile, permanentlyDeleteStoreAccount } from '../../services/firebaseService';
import { BUSINESS_TYPES } from '../../services/businessConfig';
import {
  STOREFRONT_COLOR_PRESETS,
  getRecommendedPresetForBusinessType,
  getStorefrontFallbackBannerStyle,
} from '../../utils/storefrontPresets';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { deleteImageFromStorage } from '../../services/cloudinary';
import { requestFcmNotificationPermission, showMerchantNotification } from '../../services/fcmPushService';
import { SeoManager } from './SeoManager';
import { normalizeSocialLinksToArray as normalizeHelperToArray, normalizeSocialLinksToObject } from '../../utils/profileHelper';
import { sanitizePhoneNumberInput } from '../../utils/phoneHelper';
import { getIntentMetadata, resolveEnabledModuleIds } from '../../utils/intentRouting';
import { resolveDesignStudio } from '../../utils/designStudio';
import { BrandSocialIcon } from '../common/BrandSocialIcons';

const normalizeSocialLinksToArray = (raw: any): { platform: string; url: string }[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .filter((item) => item && (typeof item === 'object' || typeof item === 'string'))
      .map((item) => {
        if (typeof item === 'string') {
          return { platform: 'website', url: item };
        }
        return {
          platform: String(item.platform || 'website').toLowerCase(),
          url: String(item.url || ''),
        };
      })
      .filter((item) => item.url.trim() !== '');
  }
  if (typeof raw === 'object') {
    const list: { platform: string; url: string }[] = [];
    Object.entries(raw).forEach(([key, val]) => {
      if (typeof val === 'string' && val.trim() !== '') {
        if (isNaN(Number(key))) {
          list.push({ platform: key.toLowerCase(), url: val.trim() });
        }
      } else if (val && typeof val === 'object' && !Array.isArray(val)) {
        const itemObj = val as any;
        if (itemObj.platform && typeof itemObj.url === 'string' && itemObj.url.trim() !== '') {
          list.push({ platform: String(itemObj.platform).toLowerCase(), url: itemObj.url.trim() });
        }
      }
    });
    return list;
  }
  return [];
};

const formatSocialLinksForStorage = (links: any): Record<string, string> => {
  const result: Record<string, string> = {};
  if (Array.isArray(links)) {
    links.forEach((l) => {
      if (l && l.platform && typeof l.url === 'string' && l.url.trim() !== '') {
        result[String(l.platform).toLowerCase()] = l.url.trim();
      }
    });
  } else if (links && typeof links === 'object') {
    Object.entries(links).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim() !== '' && isNaN(Number(k))) {
        result[k.toLowerCase()] = v.trim();
      }
    });
  }
  return result;
};

interface StoreSettingsProps {
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onBusinessDeleted?: (businessId: string) => void;
}

export const StoreSettings: React.FC<StoreSettingsProps> = ({
  business,
  onBusinessUpdated,
  onBusinessDeleted,
}) => {
  const enabledModuleIds = resolveEnabledModuleIds(business);
  const primaryModuleId =
    business.publicPageConfig?.selectedSingleModule ||
    enabledModuleIds[0] ||
    (business.profileType === 'creator' ? 'bio' : 'storefront');
  const primaryModuleMeta = getIntentMetadata(primaryModuleId);
  const hasStorefront = enabledModuleIds.includes('storefront');
  const hasDigitalProducts = enabledModuleIds.includes('digital_products');
  const hasReviews = enabledModuleIds.includes('reviews');
  const hasPaidModules =
    hasStorefront ||
    hasDigitalProducts ||
    enabledModuleIds.some((id) =>
      ['bookings', 'events', 'membership_passes', 'quotes', 'real_estate', 'printing_agency', 'restaurant', 'coaching'].includes(id)
    );

  const [activeTab, setActiveTab] = useState<'profile' | 'seo'>('profile');
  const [name, setName] = useState(business.name);
  const [tagline, setTagline] = useState(business.tagline || '');
  const [type, setType] = useState<BusinessType>(business.type);
  const [description, setDescription] = useState(business.description || '');
  const [logo, setLogo] = useState(business.logo || '');
  const [coverImage, setCoverImage] = useState(
    business.coverImage || business.banner || business.designStudio?.heroBannerImage || ''
  );
  const [themeColor, setThemeColor] = useState(business.themeColor || '');
  const [phone, setPhone] = useState(business.phone);
  const [whatsapp, setWhatsapp] = useState(business.whatsapp);
  const [email, setEmail] = useState(business.email || '');
  const [address, setAddress] = useState(business.address || '');
  const [city, setCity] = useState(business.city || '');
  const [state, setState] = useState(business.state || '');
  const [pincode, setPincode] = useState(business.pincode || '');
  const [gstin, setGstin] = useState(business.gstin || business.sellerGstin || '');
  const [googleReviewUrl, setGoogleReviewUrl] = useState(
    business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || ''
  );
  const [currencySymbol, setCurrencySymbol] = useState(business.currencySymbol || '₹');
  const [deliveryFee, setDeliveryFee] = useState(business.deliveryFee ?? 0);
  const [minOrderValue, setMinOrderValue] = useState(business.minOrderValue ?? 0);
  const [taxRate, setTaxRate] = useState(business.taxRate ?? 0);
  const [enableCod, setEnableCod] = useState(business.enableCod ?? true);
  const [enableOnlinePayment, setEnableOnlinePayment] = useState(
    business.enableOnlinePayment ?? false
  );
  const [upiId, setUpiId] = useState(business.upiId || '');
  const [upiQrImage, setUpiQrImage] = useState(business.upiQrImage || '');
  const [checkoutMode, setCheckoutMode] = useState<'cart' | 'direct_buy' | 'walkin_hold'>(
    business.checkoutMode || 'cart'
  );
  const [socialLinks, setSocialLinks] = useState<{ platform: string; url: string }[]>(() =>
    normalizeSocialLinksToArray(business.socialLinks)
  );
  const safeSocialLinks = Array.isArray(socialLinks)
    ? socialLinks
    : normalizeSocialLinksToArray(socialLinks);
  const platforms = ['instagram', 'facebook', 'youtube', 'linkedin', 'twitter', 'website'];
  const [seoMetaTitle, setSeoMetaTitle] = useState(business.seoMetaTitle || '');
  const [seoMetaDescription, setSeoMetaDescription] = useState(business.seoMetaDescription || '');
  const [seoMetaImage, setSeoMetaImage] = useState(business.seoMetaImage || '');
  const [status, setStatus] = useState<any>(business.status || 'active');
  const [maintenanceMessage, setMaintenanceMessage] = useState(business.maintenanceMessage || 'We are currently undergoing scheduled maintenance or taking a short break. We will be back online shortly!');
  const [maintenanceImage, setMaintenanceImage] = useState(business.maintenanceImage || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=800');

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debounced auto-save & draft persistence state
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showAutoSavedToast, setShowAutoSavedToast] = useState(false);
  const [isDraftRestored, setIsDraftRestored] = useState(false);
  const hasInitializedRef = useRef(false);
  const lastSavedPayloadRef = useRef<string>('');
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const DRAFT_KEY = `storelly_settings_draft_${business.id}`;

  // Load uncommitted draft on initial mount
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        // Only restore if draft has contents and differs from saved business profile
        if (draft && typeof draft === 'object') {
          if (draft.name !== undefined) setName(draft.name);
          if (draft.tagline !== undefined) setTagline(draft.tagline);
          if (draft.type !== undefined) setType(draft.type);
          if (draft.description !== undefined) setDescription(draft.description);
          if (draft.logo !== undefined) setLogo(draft.logo);
          if (draft.coverImage !== undefined) setCoverImage(draft.coverImage);
          if (draft.themeColor !== undefined) setThemeColor(draft.themeColor);
          if (draft.phone !== undefined) setPhone(draft.phone);
          if (draft.whatsapp !== undefined) setWhatsapp(draft.whatsapp);
          if (draft.email !== undefined) setEmail(draft.email);
          if (draft.address !== undefined) setAddress(draft.address);
          if (draft.city !== undefined) setCity(draft.city);
          if (draft.currencySymbol !== undefined) setCurrencySymbol(draft.currencySymbol);
          if (draft.deliveryFee !== undefined) setDeliveryFee(draft.deliveryFee);
          if (draft.minOrderValue !== undefined) setMinOrderValue(draft.minOrderValue);
          if (draft.taxRate !== undefined) setTaxRate(draft.taxRate);
          if (draft.enableCod !== undefined) setEnableCod(draft.enableCod);
          if (draft.enableOnlinePayment !== undefined) setEnableOnlinePayment(draft.enableOnlinePayment);
          if (draft.upiId !== undefined) setUpiId(draft.upiId);
          if (draft.upiQrImage !== undefined) setUpiQrImage(draft.upiQrImage);
          if (draft.checkoutMode !== undefined) setCheckoutMode(draft.checkoutMode);
          if (draft.socialLinks !== undefined) setSocialLinks(normalizeSocialLinksToArray(draft.socialLinks));
          if (draft.seoMetaTitle !== undefined) setSeoMetaTitle(draft.seoMetaTitle);
          if (draft.seoMetaDescription !== undefined) setSeoMetaDescription(draft.seoMetaDescription);
          if (draft.status !== undefined) setStatus(draft.status);
          setIsDraftRestored(true);
        }
      }
    } catch (e) {
      console.warn('Could not read settings draft from localStorage:', e);
    }

    // Capture initial baseline payload
    const initialPayload = {
      name: business.name,
      tagline: business.tagline || '',
      type: business.type,
      description: business.description || '',
      logo: business.logo || '',
      coverImage: business.coverImage || business.banner || business.designStudio?.heroBannerImage || '',
      themeColor: business.themeColor || '',
      phone: business.phone,
      whatsapp: business.whatsapp,
      email: business.email || '',
      address: business.address || '',
      city: business.city || '',
      googleReviewUrl: business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || '',
      currencySymbol: business.currencySymbol || '₹',
      deliveryFee: business.deliveryFee ?? 0,
      minOrderValue: business.minOrderValue ?? 0,
      taxRate: business.taxRate ?? 0,
      enableCod: business.enableCod ?? true,
      enableOnlinePayment: business.enableOnlinePayment ?? false,
      upiId: business.upiId || '',
      upiQrImage: business.upiQrImage || '',
      checkoutMode: business.checkoutMode || 'cart',
      socialLinks: formatSocialLinksForStorage(normalizeSocialLinksToArray(business.socialLinks)),
      seoMetaTitle: business.seoMetaTitle || '',
      seoMetaDescription: business.seoMetaDescription || '',
      status: business.status || 'active',
    };
    lastSavedPayloadRef.current = JSON.stringify(initialPayload);
    hasInitializedRef.current = true;
  }, [business.id]);

  // Debounced auto-save to Firestore after 2-second delay of inactivity
  useEffect(() => {
    if (!hasInitializedRef.current) return;
    if (!name.trim() || !phone.trim()) return;

    const syncedDesignStudio = {
      ...(business.designStudio || resolveDesignStudio(business)),
      heroBannerImage: coverImage || '',
      ...(themeColor.trim() ? { primaryColor: themeColor.trim() } : {}),
      updatedAt: Date.now(),
    };

    const payload: Partial<BusinessProfile> = {
      name: name.trim(),
      tagline: tagline.trim() || undefined,
      type,
      description: description.trim() || undefined,
      logo: logo || undefined,
      coverImage: coverImage || undefined,
      banner: coverImage || undefined,
      designStudio: syncedDesignStudio,
      themeColor: themeColor.trim() || undefined,
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || phone.trim(),
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      city: city.trim() || undefined,
      state: state.trim() || undefined,
      pincode: pincode.trim() || undefined,
      gstin: gstin.trim() || undefined,
      sellerGstin: gstin.trim() || undefined,
      googleReviewUrl: googleReviewUrl.trim() || undefined,
      ...(hasReviews || googleReviewUrl.trim()
        ? {
            reviewsConfig: {
              ...(business.reviewsConfig || {}),
              ...(googleReviewUrl.trim() ? { googleReviewUrl: googleReviewUrl.trim() } : {}),
              bannerImage: coverImage || '',
            },
          }
        : {}),
      currencySymbol: currencySymbol.trim() || '₹',
      deliveryFee: Number(deliveryFee) || 0,
      minOrderValue: Number(minOrderValue) || 0,
      taxRate: Number(taxRate) || 0,
      enableCod,
      enableOnlinePayment,
      upiId: upiId.trim() || undefined,
      upiQrImage: upiQrImage.trim() || undefined,
      checkoutMode,
      socialLinks: formatSocialLinksForStorage(socialLinks),
      seoMetaTitle: seoMetaTitle.trim() || undefined,
      seoMetaDescription: seoMetaDescription.trim() || undefined,
      seoMetaImage: seoMetaImage.trim() || undefined,
      status,
      maintenanceMode: status === 'maintenance',
      maintenanceMessage: maintenanceMessage.trim() || undefined,
      maintenanceImage: maintenanceImage.trim() || undefined,
    };

    const payloadKey = JSON.stringify({ ...payload, designStudio: undefined });
    // Only proceed if payload has changed compared to last saved state
    if (payloadKey === lastSavedPayloadRef.current) return;

    // Save draft locally immediately as safety net
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...payload, updatedAt: Date.now() }));
    } catch (e) {
      console.warn('Failed to save settings draft:', e);
    }

    // Debounce Firestore persistence with 2-second inactivity delay
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        setAutoSaveStatus('saving');
        await updateBusinessProfile(business.id, payload);
        lastSavedPayloadRef.current = payloadKey;
        onBusinessUpdated({
          ...business,
          ...payload,
        });
        setAutoSaveStatus('saved');
        setShowAutoSavedToast(true);
        setTimeout(() => setShowAutoSavedToast(false), 3000);
        setTimeout(() => setAutoSaveStatus('idle'), 3500);

        // Clear local draft once persisted
        try {
          localStorage.removeItem(DRAFT_KEY);
          setIsDraftRestored(false);
        } catch (e) {}
      } catch (err) {
        console.error('Debounced auto-save error in StoreSettings:', err);
        setAutoSaveStatus('idle');
      }
    }, 2000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [
    name, tagline, type, description, logo, coverImage, themeColor, phone, whatsapp,
    email, address, city, state, pincode, gstin, googleReviewUrl, currencySymbol, deliveryFee, minOrderValue,
    taxRate, enableCod, enableOnlinePayment, upiId, upiQrImage, checkoutMode, socialLinks,
    seoMetaTitle, seoMetaDescription, seoMetaImage, status,
    maintenanceMessage, maintenanceImage, business, onBusinessUpdated, DRAFT_KEY
  ]);

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (e) {
      console.warn('Failed to remove draft:', e);
    }
    setName(business.name);
    setTagline(business.tagline || '');
    setType(business.type);
    setDescription(business.description || '');
    setLogo(business.logo || '');
    setCoverImage(business.coverImage || business.banner || business.designStudio?.heroBannerImage || '');
    setThemeColor(business.themeColor || '');
    setPhone(business.phone);
    setWhatsapp(business.whatsapp);
    setEmail(business.email || '');
    setAddress(business.address || '');
    setCity(business.city || '');
    setGoogleReviewUrl(business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || '');
    setCurrencySymbol(business.currencySymbol || '₹');
    setDeliveryFee(business.deliveryFee ?? 0);
    setMinOrderValue(business.minOrderValue ?? 0);
    setTaxRate(business.taxRate ?? 0);
    setEnableCod(business.enableCod ?? true);
    setEnableOnlinePayment(business.enableOnlinePayment ?? false);
    setUpiId(business.upiId || '');
    setUpiQrImage(business.upiQrImage || '');
    setCheckoutMode(business.checkoutMode || 'cart');
    setSocialLinks(normalizeSocialLinksToArray(business.socialLinks));
    setSeoMetaTitle(business.seoMetaTitle || '');
    setSeoMetaDescription(business.seoMetaDescription || '');
    setStatus(business.status || 'active');
    setIsDraftRestored(false);
  };

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingStore, setIsDeletingStore] = useState(false);

  const handleDeleteStorePermanent = async () => {
    if (deleteConfirmText.trim() !== business.name.trim()) {
      setError('Please type your exact store name to confirm permanent deletion.');
      return;
    }
    try {
      setIsDeletingStore(true);
      setError(null);
      await permanentlyDeleteStoreAccount(business);
      
      if (onBusinessDeleted) {
        onBusinessDeleted(business.id);
      } else {
        window.location.href = '/';
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete store');
      setIsDeletingStore(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Business name is required');
      return;
    }
    if (!phone.trim()) {
      setError('Phone number is required');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const syncedDesignStudio = {
        ...(business.designStudio || resolveDesignStudio(business)),
        heroBannerImage: coverImage || '',
        ...(themeColor.trim() ? { primaryColor: themeColor.trim() } : {}),
        updatedAt: Date.now(),
      };

      const payload: Partial<BusinessProfile> = {
        name: name.trim(),
        tagline: tagline.trim() || undefined,
        type,
        description: description.trim() || undefined,
        logo: logo, // pass empty string to clear it in DB
        coverImage: coverImage, // pass empty string to clear it in DB
        banner: coverImage,
        designStudio: syncedDesignStudio,
        themeColor: themeColor.trim() || '',
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || undefined,
        pincode: pincode.trim() || undefined,
        gstin: gstin.trim() || undefined,
        sellerGstin: gstin.trim() || undefined,
        googleReviewUrl: googleReviewUrl.trim() || '',
        ...(hasReviews || googleReviewUrl.trim()
          ? {
              reviewsConfig: {
                ...(business.reviewsConfig || {}),
                googleReviewUrl: googleReviewUrl.trim(),
                bannerImage: coverImage || '',
              },
            }
          : {}),
        currencySymbol: currencySymbol.trim() || '₹',
        deliveryFee: Number(deliveryFee) || 0,
        minOrderValue: Number(minOrderValue) || 0,
        taxRate: Number(taxRate) || 0,
        enableCod,
        enableOnlinePayment,
        upiId: upiId.trim() || undefined,
        upiQrImage: upiQrImage.trim() || undefined,
        checkoutMode,
        socialLinks: formatSocialLinksForStorage(socialLinks),
        seoMetaTitle: seoMetaTitle.trim() || undefined,
        seoMetaDescription: seoMetaDescription.trim() || undefined,
        seoMetaImage: seoMetaImage.trim() || undefined,
        status,
        maintenanceMode: status === 'maintenance',
        maintenanceMessage: maintenanceMessage.trim() || undefined,
        maintenanceImage: maintenanceImage.trim() || undefined,
      };

      // Clean up old images from storage if they were removed or replaced
      if (business.logo && business.logo !== logo) {
        deleteImageFromStorage(business.logo);
      }
      if (business.coverImage && business.coverImage !== coverImage) {
        deleteImageFromStorage(business.coverImage);
      } else if (business.banner && business.banner !== coverImage) {
        deleteImageFromStorage(business.banner);
      }

      await updateBusinessProfile(business.id, payload);
      onBusinessUpdated({
        ...business,
        ...payload,
      });

      // Clear draft since changes have been persisted
      try {
        localStorage.removeItem(DRAFT_KEY);
        setIsDraftRestored(false);
      } catch (e) {
        console.warn('Failed to clean draft after save:', e);
      }

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save store settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--t1)] font-heading">
            {hasStorefront ? 'Store Settings' : `${primaryModuleMeta?.shortTag || 'Page'} Settings`}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--t2)] mt-0.5">
            Configure branding, hero banner, contact details, social links, and SEO.
          </p>
        </div>

        <div className="flex p-1 bg-[var(--bg)] border border-[var(--border)] rounded-[var(--r12)]">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-1.5 text-xs font-bold rounded-[var(--r8)] transition cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[var(--card)] text-[var(--t1)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--t2)] hover:text-[var(--t1)]'
            }`}
          >
            {hasStorefront ? 'Store Profile' : 'Page Profile'}
          </button>
          <button
            onClick={() => setActiveTab('seo')}
            className={`px-4 py-1.5 text-xs font-bold rounded-[var(--r8)] transition cursor-pointer ${
              activeTab === 'seo'
                ? 'bg-[var(--card)] text-[var(--t1)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--t2)] hover:text-[var(--t1)]'
            }`}
          >
            SEO Manager
          </button>
        </div>
      </div>

      {isDraftRestored && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <FileEdit className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">Unsaved draft recovered: </span>
              <span>Loaded your edits from this browser session.</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDiscardDraft}
            className="px-3 py-1.5 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Discard Draft</span>
          </button>
        </div>
      )}

      {activeTab === 'seo' ? (
        <SeoManager business={business} />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {savedSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Changes saved successfully!</span>
          </div>
        )}

        {/* Branding & Visuals */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-emerald-600" />
              Brand Visuals &amp; Media
            </h3>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Fast Loading
            </span>
          </div>

          {/* Image Size & Performance Guidance Helper Component */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/80 via-teal-50/40 to-slate-50 border border-emerald-100/80 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0 shadow-sm shadow-emerald-600/30">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-extrabold text-slate-900">
                  Image Size & Performance Guidelines
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload photos under <strong className="text-emerald-700 font-bold">1MB</strong> for faster storefront loading and buttery-smooth customer experiences on mobile and desktop.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[11px] text-slate-600 border-t border-emerald-100/60 mt-2">
              <div className="flex items-center gap-2 bg-white/80 px-3 py-2 rounded-xl border border-emerald-100/50">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span><strong>Logo:</strong> 500×500px (1:1 Square)</span>
              </div>
              <div className="flex items-center gap-2 bg-white/80 px-3 py-2 rounded-xl border border-emerald-100/50">
                <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0"></span>
                <span><strong>Cover Banner:</strong> 1200×400px (16:5 Wide)</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImageUploadInput
              label={hasStorefront ? 'Store Logo' : 'Brand Logo / Avatar'}
              value={logo}
              onChange={setLogo}
              aspectRatio="square"
              suggestedPresetType="logo"
              helperText="Square icon (1:1) shown on headers and cards. < 1MB recommended."
            />

            <ImageUploadInput
              label={hasStorefront ? 'Store Cover Banner' : 'Page Cover Banner'}
              value={coverImage}
              onChange={(val) => setCoverImage(val)}
              aspectRatio="banner"
              suggestedPresetType="banner"
              helperText="Wide hero banner displayed at the top of your public page. Syncs live with Design Studio."
            />
          </div>
        </div>

        {/* Page Theme & Brand Color */}
        {(() => {
          const recommendedPreset = getRecommendedPresetForBusinessType(type);
          const effectivePreviewColor = themeColor.trim() || recommendedPreset.color;
          const bannerPreviewStyle = getStorefrontFallbackBannerStyle(
            { type, themeColor: themeColor.trim() || undefined },
            effectivePreviewColor
          );
          const verticalLabel = hasStorefront
            ? BUSINESS_TYPES[type]?.label || 'Your Store'
            : primaryModuleMeta?.label || 'Public Page';

          return (
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <Palette className="w-4 h-4 text-emerald-600" />
                    {hasStorefront ? 'Storefront Theme & Brand Color' : 'Public Page Theme & Brand Color'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Match your public page accent buttons and fallback hero banner to your brand.
                  </p>
                </div>
                {themeColor && (
                  <button
                    type="button"
                    onClick={() => setThemeColor('')}
                    className="self-start sm:self-center min-h-[36px] px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset to Default
                  </button>
                )}
              </div>

              {/* Vertical recommendation callout */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 rounded-xl shrink-0 shadow-xs border border-white"
                    style={{ backgroundImage: recommendedPreset.bannerGradient }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      Recommended for {verticalLabel}: {recommendedPreset.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {recommendedPreset.bestFor}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setThemeColor(recommendedPreset.color)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                    themeColor.toLowerCase() === recommendedPreset.color.toLowerCase()
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {themeColor.toLowerCase() === recommendedPreset.color.toLowerCase()
                    ? 'Applied'
                    : 'Use Recommended'}
                </button>
              </div>

              {/* Curated Swatches */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {STOREFRONT_COLOR_PRESETS.map((preset) => {
                  const isActive = themeColor.trim().toLowerCase() === preset.color.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setThemeColor(preset.color)}
                      className={`min-h-[56px] p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                        isActive
                          ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-xl shrink-0 flex items-center justify-center shadow-xs"
                        style={{ backgroundColor: preset.color }}
                      >
                        {isActive && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-bold text-slate-900 truncate">
                          {preset.name}
                        </span>
                        <span className="block text-[10px] text-slate-500 uppercase font-mono">
                          {preset.color}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Hex Color Picker + Live Header Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                <div className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <input
                    type="color"
                    aria-label="Pick custom storefront brand color"
                    value={/^#[0-9a-fA-F]{6}$/.test(effectivePreviewColor) ? effectivePreviewColor : '#2d8a45'}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="w-11 h-11 rounded-xl border border-slate-200 bg-white cursor-pointer shrink-0 p-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="custom-theme-hex"
                      className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider"
                    >
                      Custom Brand Hex
                    </label>
                    <input
                      id="custom-theme-hex"
                      type="text"
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      placeholder={recommendedPreset.color}
                      className="mt-0.5 w-full bg-white px-2.5 py-1.5 text-sm sm:text-xs font-mono border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                  <div className="h-10 w-full relative" style={coverImage ? undefined : bannerPreviewStyle}>
                    {coverImage && (
                      <img src={coverImage} alt="" className="w-full h-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                  </div>
                  <div className="px-3.5 pb-3 -mt-4 flex items-end justify-between gap-2 relative">
                    <div className="flex items-end gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl border-2 border-white shadow-sm flex items-center justify-center text-white text-xs font-black uppercase shrink-0 overflow-hidden"
                        style={{ backgroundColor: effectivePreviewColor }}
                      >
                        {logo ? (
                          <img src={logo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (name || 'PB').substring(0, 2)
                        )}
                      </div>
                      <div className="min-w-0 pb-0.5">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {name || 'Your Store Name'}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{verticalLabel}</div>
                      </div>
                    </div>
                    <span
                      className="px-3 py-1.5 rounded-lg text-white text-[11px] font-bold shrink-0 shadow-xs"
                      style={{ backgroundColor: effectivePreviewColor }}
                    >
                      WhatsApp
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Basic Business Details */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Store className="w-4 h-4 text-emerald-600" />
            Business Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                {hasStorefront ? 'Store / Business Name *' : 'Page / Brand Name *'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {hasStorefront ? (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Business Type / Vertical
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as BusinessType)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  {Object.entries(BUSINESS_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Active Workspace Tool
                </label>
                <div className="w-full px-3 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                  <span className="truncate">{primaryModuleMeta?.label || 'Standalone Public Page'}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 shrink-0">
                    Focused Mode
                  </span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Tagline / Subtitle
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder={
                hasReviews && !hasStorefront
                  ? 'e.g. Verified Customer Reviews & Google Feedback Hub'
                  : 'e.g. Authentic Homemade Andhra Pickles & Podis'
              }
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              {hasStorefront ? 'Store Description / About' : 'Page Description / About'}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Tell visitors about your brand, quality standards, or story..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Contact & Address */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-600" />
            Contact & Location Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(sanitizePhoneNumberInput(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                WhatsApp Number *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={whatsapp}
                onChange={(e) => setWhatsapp(sanitizePhoneNumberInput(e.target.value))}
                placeholder="Include country code, e.g. +91 9876543210"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Store Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Physical Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 4, Market Road, Near City Center"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                City / Region
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Hyderabad, Bengaluru, Mumbai"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                State / Province
              </label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Telangana, Karnataka"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                PIN / Postal Code
              </label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 500081"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            {hasPaidModules && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  GSTIN / Reg No. (Optional)
                </label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="e.g. 36AAAAA0000A1Z5"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono uppercase"
                />
              </div>
            )}
          </div>

          {(hasReviews || hasStorefront) && (
            <div className="pt-2 border-t border-slate-100">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                <BrandSocialIcon platform="google" className="w-3.5 h-3.5" />
                <span>Google Review / Maps GMB Link</span>
              </label>
              <input
                type="url"
                value={googleReviewUrl}
                onChange={(e) => setGoogleReviewUrl(e.target.value)}
                placeholder="https://g.page/r/.../review or https://maps.google.com/..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Powers the "Review Us on Google" floating button and GMB badge on your public Reviews page.
              </p>
            </div>
          )}
        </div>

                
        {/* Social Media Links */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Share2 className="w-4 h-4 text-blue-600" />
            Social Media Links
          </h3>
          <div className="space-y-3">
            {safeSocialLinks.map((link, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={link.platform}
                  onChange={(e) => {
                    const newLinks = [...safeSocialLinks];
                    newLinks[idx] = { ...newLinks[idx], platform: e.target.value };
                    setSocialLinks(newLinks);
                  }}
                  className="w-32 px-3 py-2 text-xs border border-slate-200 rounded-xl"
                >
                  {platforms.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
                <input
                  type="url"
                  value={link.url}
                  onChange={(e) => {
                    const newLinks = [...safeSocialLinks];
                    newLinks[idx] = { ...newLinks[idx], url: e.target.value };
                    setSocialLinks(newLinks);
                  }}
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    const newLinks = safeSocialLinks.filter((_, i) => i !== idx);
                    setSocialLinks(newLinks);
                  }}
                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setSocialLinks([...safeSocialLinks, { platform: 'instagram', url: '' }])}
              className="px-4 py-2 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Social Link
            </button>
          </div>
        </div>
{/* Commerce & Pricing Terms — strictly shown for Commerce / Paid Modules */}
        {(hasStorefront || hasDigitalProducts) ? (
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            Commerce &amp; Checkout Rules
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Currency Symbol
              </label>
              <select
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="₹">₹ (INR)</option>
                <option value="$">$ (USD)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
                <option value="AED">AED</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Standard Delivery Fee
              </label>
              <input
                type="number"
                min="0"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Min Order Amount
              </label>
              <input
                type="number"
                min="0"
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Tax / GST Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                Customer Order &amp; Payment Options
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Keep checkout friction-free — no merchant payment gateway keys required.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer hover:border-emerald-300 transition">
                <input
                  type="checkbox"
                  checked={enableCod}
                  onChange={(e) => setEnableCod(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-emerald-600"
                />
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    WhatsApp Order &amp; Manual Confirmation
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Customers submit orders directly to your WhatsApp &amp; pay cash/UPI on delivery or pickup.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer hover:border-emerald-300 transition">
                <input
                  type="checkbox"
                  checked={enableOnlinePayment}
                  onChange={(e) => setEnableOnlinePayment(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-emerald-600"
                />
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    Optional Direct UPI ID / QR
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Show your UPI ID or custom QR code at checkout so customers can pay you directly with 0% commission.
                  </div>
                </div>
              </label>
            </div>

            {enableOnlinePayment && (
              <div className="p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Direct UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourstore@okhdfcbank"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Customers see a 1-tap Pay via UPI link or scan your QR below.
                  </p>
                </div>

                <div>
                  <ImageUploadInput
                    label="Direct UPI QR Image (Optional)"
                    value={upiQrImage}
                    onChange={setUpiQrImage}
                    aspectRatio="square"
                    helperText="Upload your GPay / PhonePe / Paytm QR image if preferred."
                  />
                </div>
              </div>
            )}
          </div>

          {/* Primary Customer Checkout Action Mode */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                Customer Checkout Action Mode
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pick 1 primary action button shown on your public storefront product cards and item detail view.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  id: 'cart' as const,
                  title: 'Multi-Item Cart Drawer',
                  desc: 'Customers add multiple items & check out via itemized WhatsApp / UPI.',
                  icon: ShoppingBag,
                },
                {
                  id: 'direct_buy' as const,
                  title: 'Instant Direct Buy',
                  desc: 'Single-tap "Buy Now / Order on WhatsApp" skipping the cart drawer.',
                  icon: Zap,
                },
                {
                  id: 'walkin_hold' as const,
                  title: 'Walk-in Store Hold',
                  desc: '"Hold at Store / Ask on WhatsApp" — no shipping address required.',
                  icon: Store,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = checkoutMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCheckoutMode(opt.id)}
                    className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                      active
                        ? 'bg-emerald-50 border-emerald-600 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {active ? 'Selected' : 'Choose'}
                      </span>
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">{opt.title}</div>
                      <div className="text-[11px] text-slate-500 leading-snug mt-0.5">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        ) : hasPaidModules ? (
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            Currency &amp; Direct UPI Preferences
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Currency Symbol
              </label>
              <select
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="₹">₹ (INR)</option>
                <option value="$">$ (USD)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Direct UPI ID (Optional)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourname@okhdfcbank"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>
        ) : null}

        {/* Browser & Push Notifications Permission Status */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-heading">Browser & Push Notifications</h3>
                <p className="text-[11px] text-slate-500">Real-time alerts for new orders and bookings even when your app is in background.</p>
              </div>
            </div>
            <div>
              {typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Notifications Enabled</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  <span>Action Required</span>
                </span>
              )}
            </div>
          </div>

          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                <span>Your browser is configured correctly to receive system push notifications for new orders and bookings.</span>
                <button
                  type="button"
                  onClick={() => showMerchantNotification(`🧪 Test Order #${Math.floor(1000 + Math.random() * 9000)}`, `Test order placed for ${business.name}`, business)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs shrink-0 cursor-pointer"
                >
                  Send Test Alert
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Browser notifications are currently blocked or not enabled.</span>
                </p>
                <p className="text-amber-800">
                  To ensure you never miss customer orders or appointment bookings when your dashboard is closed, please enable notifications using the guide below:
                </p>
              </div>

              {/* Browser Guides */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Google Chrome / Edge</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Click the lock icon (🔒) or site settings icon next to the address bar &rarr; Find <strong>Notifications</strong> &rarr; Change from Block to <strong>Allow</strong>.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Apple Safari (Mac/iOS)</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Open Safari Settings &rarr; Websites &rarr; Notifications &rarr; Locate this app and select <strong>Allow</strong>.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">Mobile Web Browsers (Android/iOS)</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Open device browser Notification Settings &rarr; Ensure <strong>Allow Notifications</strong> is enabled for this site.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    const granted = await requestFcmNotificationPermission();
                    if (granted) {
                      setSavedSuccess(true);
                      setTimeout(() => window.location.reload(), 1500);
                    } else {
                      setError('Permission was denied or blocked by your browser settings. Please enable notifications in your browser.');
                      setTimeout(() => setError(null), 5000);
                    }
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-2 cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span>Enable Browser Notifications Now</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Maintenance Mode Section */}
        <div className="p-6 bg-amber-50/40 rounded-3xl border border-amber-200/60 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {hasStorefront ? 'Shop Maintenance & Closed Mode' : 'Public Page Maintenance Mode'}
                </h3>
                <p className="text-[11px] text-slate-600">
                  {hasStorefront
                    ? 'Temporarily pause orders when closed for days, restocking, or holidays.'
                    : 'Temporarily pause public submissions while updating your page.'}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={status === 'maintenance'}
                onChange={(e) => setStatus(e.target.checked ? 'maintenance' : 'active')}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              <span className="ml-2 text-xs font-bold text-slate-700">
                {status === 'maintenance' ? 'Maintenance ON' : 'Page Live'}
              </span>
            </label>
          </div>

          {status === 'maintenance' && (
            <div className="space-y-4 pt-2 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-2xl bg-amber-100/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>When Maintenance Mode is active, visitors to your storefront will see your custom closed message with a friendly 2D illustration and cannot place new orders, preventing order cancellations.</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Custom Closed / Maintenance Message
                </label>
                <textarea
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  rows={2}
                  placeholder="e.g. We are currently closed for 2 days restocking fresh ingredients! Back on Friday."
                  className="w-full px-3 py-2 text-xs border border-amber-200 rounded-xl bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium"
                />
              </div>

              <div>
                <ImageUploadInput
                  label="Maintenance / Closed Illustration Image (Optional)"
                  value={maintenanceImage}
                  onChange={setMaintenanceImage}
                  aspectRatio="banner"
                  suggestedPresetType="banner"
                  helperText="Friendly 2D illustration or photo shown on your closed storefront."
                />
              </div>
            </div>
          )}
        </div>

        {/* Danger Zone: Permanent Store Deletion & Storage Cleanup */}
        <div className="p-6 bg-red-50/40 rounded-3xl border border-red-200/80 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-1">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-100 text-red-700 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Danger Zone: Permanently Delete Store</h3>
                <p className="text-[11px] text-slate-600">Permanently delete your store, items, categories, orders, and wipe all images from cloud storage to save server bucket costs.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer shrink-0"
            >
              Delete Store Permanently
            </button>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-red-100 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3 text-red-600">
                <div className="p-3 bg-red-50 rounded-2xl">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Permanent Store Deletion</h3>
                  <p className="text-xs text-slate-500">This action cannot be undone.</p>
                </div>
              </div>

              <div className="p-3.5 bg-red-50 rounded-2xl border border-red-200 text-xs text-red-900 leading-relaxed">
                This will permanently remove <strong>{business.name}</strong>, all products, orders, and permanently delete all uploaded logos, banners, and product images.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Type your exact store name <span className="text-red-600 font-extrabold">"{business.name}"</span> to confirm:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={business.name}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-red-500 font-medium"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteConfirmText('');
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingStore || deleteConfirmText.trim() !== business.name.trim()}
                  onClick={handleDeleteStorePermanent}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-md flex items-center gap-2 cursor-pointer"
                >
                  {isDeletingStore ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>I understand, Delete Store</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Save CTA & Auto-Save Status */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            {autoSaveStatus === 'saving' && (
              <span className="flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                <span>Saving changes...</span>
              </span>
            )}
            {autoSaveStatus === 'saved' && (
              <span className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Auto-saved</span>
              </span>
            )}
            {autoSaveStatus === 'idle' && (
              <span className="text-slate-400 hidden sm:inline-block">
                Auto-saves automatically after 2s of inactivity
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-2xl shadow-lg shadow-emerald-600/20 transition flex items-center gap-2 cursor-pointer"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Store Configuration</span>
          </button>
        </div>
      </form>
      )}

      {/* Floating Auto-Saved Toast */}
      {showAutoSavedToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700/80 animate-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Saved</span>
        </div>
      )}
    </div>
  );
};
