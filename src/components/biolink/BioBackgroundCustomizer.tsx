import React, { useState, useEffect, useRef } from 'react';
import {
  Palette,
  Upload,
  Link2,
  Check,
  Loader2,
  AlertCircle,
  RotateCcw,
  Trash2,
  Sparkles,
  SlidersHorizontal,
  Image as ImageIcon,
  Save,
  CheckCircle2,
  Eye,
  X,
} from 'lucide-react';
import { uploadToCloudinary } from '../../services/cloudinary';
import {
  BIO_BACKGROUND_THEMES,
  BIO_BACKGROUND_THEME_CATEGORIES,
  DEFAULT_BIO_BACKGROUND_SETTINGS,
  BioBackgroundSettings,
  BioBackgroundThemePreset,
  BioBackgroundSize,
  BioBackgroundPosition,
  BioBackgroundRepeat,
  BioBackgroundAttachment,
  validateUploadedImageFile,
  getUploadFileFingerprint,
  validateExternalImageUrl,
  normalizeBioBackgroundSettings,
} from './bioBackgroundThemes';

export interface BioBackgroundCustomizerProps {
  businessId: string;
  backgroundConfig: BioBackgroundSettings;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  onBackgroundChange: (
    nextConfig: BioBackgroundSettings,
    themeColors?: {
      backgroundColor?: string;
      backgroundGradient?: string;
      textColor?: string;
      subtitleColor?: string;
    }
  ) => void;
  onSaveChanges: () => Promise<void> | void;
  onResetBackground: () => void;
  onRemoveBackground: () => void;
}

type BackgroundSourceTab = 'themes' | 'upload' | 'url';

export const BioBackgroundCustomizer: React.FC<BioBackgroundCustomizerProps> = ({
  businessId,
  backgroundConfig,
  isSaving,
  hasUnsavedChanges,
  onBackgroundChange,
  onSaveChanges,
  onResetBackground,
  onRemoveBackground,
}) => {
  const safeConfig = normalizeBioBackgroundSettings(backgroundConfig);

  const [sourceTab, setSourceTab] = useState<BackgroundSourceTab>(() => {
    if (safeConfig.type === 'image') return 'upload';
    if (safeConfig.type === 'url') return 'url';
    return 'themes';
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Option B: File upload state + fingerprint dedupe cache
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedCacheRef = useRef<Map<string, string>>(new Map());
  const objectUrlRef = useRef<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [stagedPreviewUrl, setStagedPreviewUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  // Option C: External Image URL state
  const [urlInput, setUrlInput] = useState<string>(
    safeConfig.type === 'url' ? safeConfig.imageUrl || '' : ''
  );
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlPreviewCandidate, setUrlPreviewCandidate] = useState<string>(
    safeConfig.type === 'url' ? safeConfig.imageUrl || '' : ''
  );
  const [urlLoadStatus, setUrlLoadStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>(
    safeConfig.type === 'url' && safeConfig.imageUrl ? 'loaded' : 'idle'
  );

  // Isolate transient upload/URL UI state cleanly when switching Bio Link pages
  useEffect(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedFile(null);
    setStagedPreviewUrl('');
    setIsUploading(false);
    setUploadProgress(0);
    setUploadError(null);
    setUploadNotice(null);

    const normalized = normalizeBioBackgroundSettings(backgroundConfig);
    setSourceTab(
      normalized.type === 'image' ? 'upload' : normalized.type === 'url' ? 'url' : 'themes'
    );
    setUrlInput(normalized.type === 'url' ? normalized.imageUrl || '' : '');
    setUrlPreviewCandidate(normalized.type === 'url' ? normalized.imageUrl || '' : '');
    setUrlLoadStatus(normalized.type === 'url' && normalized.imageUrl ? 'loaded' : 'idle');
    setUrlError(null);
  }, [businessId]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const updateControl = <K extends keyof BioBackgroundSettings>(
    key: K,
    value: BioBackgroundSettings[K]
  ) => {
    onBackgroundChange({
      ...safeConfig,
      [key]: value,
    });
  };

  const handleApplyReadyTheme = (preset: BioBackgroundThemePreset) => {
    onBackgroundChange(
      {
        ...safeConfig,
        type: 'theme',
        themeId: preset.id,
        imageUrl: '',
        overlayColor: preset.suggestedOverlayColor,
        overlayOpacity: preset.suggestedOverlayOpacity,
        blur: 0,
        brightness: 100,
      },
      {
        backgroundColor: preset.backgroundColor,
        backgroundGradient: preset.backgroundGradient || '',
        textColor: preset.suggestedTextColor,
        subtitleColor: preset.suggestedSubtitleColor,
      }
    );
  };

  const handleFilePicked = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    const check = validateUploadedImageFile(file);
    if (!check.valid) {
      setUploadError(check.error || 'Invalid image file.');
      setUploadNotice(null);
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const previewBlobUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewBlobUrl;
    setSelectedFile(file);
    setStagedPreviewUrl(previewBlobUrl);
    setUploadError(null);
    setUploadNotice('Preview ready. Click "Upload & Apply Background" to apply it to your Bio page.');
  };

  const handleUploadAndApply = async () => {
    if (!selectedFile || isUploading) return;

    const validation = validateUploadedImageFile(selectedFile);
    if (!validation.valid) {
      setUploadError(validation.error || 'Invalid image file.');
      return;
    }

    const fingerprint = `${businessId}::${getUploadFileFingerprint(selectedFile)}`;
    const existingUrl = uploadedCacheRef.current.get(fingerprint);

    if (existingUrl) {
      onBackgroundChange({
        ...safeConfig,
        type: 'image',
        imageUrl: existingUrl,
        overlayOpacity: safeConfig.overlayOpacity > 0 ? safeConfig.overlayOpacity : 25,
      });
      setUploadError(null);
      setUploadNotice('Reused previously uploaded image without duplicate upload.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(5);
    setUploadError(null);
    setUploadNotice(null);

    try {
      const uploadedUrl = await uploadToCloudinary(
        selectedFile,
        (pct) => setUploadProgress(pct),
        'pagebee/biolinks-bg'
      );

      uploadedCacheRef.current.set(fingerprint, uploadedUrl);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      setSelectedFile(null);
      setStagedPreviewUrl('');
      setUploadProgress(100);
      setUploadNotice('Background uploaded & applied cleanly! Save changes when ready.');

      onBackgroundChange({
        ...safeConfig,
        type: 'image',
        imageUrl: uploadedUrl,
        size: safeConfig.size || 'cover',
        position: safeConfig.position || 'center',
        repeat: safeConfig.repeat || 'no-repeat',
        overlayOpacity: safeConfig.overlayOpacity > 0 ? safeConfig.overlayOpacity : 25,
      });
    } catch (err: any) {
      setUploadError(err?.message || 'Upload failed. Please verify connection and retry.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearStagedFile = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedFile(null);
    setStagedPreviewUrl('');
    setUploadError(null);
    setUploadNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleValidateAndPreviewUrl = () => {
    const check = validateExternalImageUrl(urlInput);
    if (!check.valid || !check.sanitizedUrl) {
      setUrlError(check.error || 'Please enter a valid HTTPS image URL.');
      setUrlPreviewCandidate('');
      setUrlLoadStatus('error');
      return;
    }

    setUrlError(null);
    setUrlPreviewCandidate(check.sanitizedUrl);
    setUrlLoadStatus('loading');
  };

  const handleApplyImageUrl = () => {
    const check = validateExternalImageUrl(urlPreviewCandidate || urlInput);
    if (!check.valid || !check.sanitizedUrl) {
      setUrlError(check.error || 'Please validate a working image URL first.');
      return;
    }
    if (urlLoadStatus === 'error') {
      setUrlError('This image URL could not be loaded. Please check the URL.');
      return;
    }
    onBackgroundChange({
      ...safeConfig,
      type: 'url',
      imageUrl: check.sanitizedUrl,
      size: safeConfig.size || 'cover',
      position: safeConfig.position || 'center',
      repeat: safeConfig.repeat || 'no-repeat',
      overlayOpacity: safeConfig.overlayOpacity > 0 ? safeConfig.overlayOpacity : 25,
    });
  };

  const visibleThemes =
    selectedCategory === 'All'
      ? BIO_BACKGROUND_THEMES
      : BIO_BACKGROUND_THEMES.filter((t) => t.category === selectedCategory);

  const hasImageBackground =
    (safeConfig.type === 'image' || safeConfig.type === 'url') && Boolean(safeConfig.imageUrl);

  const activeBackgroundBadge = (() => {
    if (safeConfig.type === 'image') return 'Custom Uploaded Image';
    if (safeConfig.type === 'url') return 'External Image URL';
    if (safeConfig.type === 'none') return 'Solid Color Only';
    const match = BIO_BACKGROUND_THEMES.find((t) => t.id === safeConfig.themeId);
    return match ? match.name : 'Theme Default';
  })();

  return (
    <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-slate-200 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
            <h3 className="font-black text-slate-900 text-base">Background Customization</h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Choose a curated background theme, upload an image, or use an image URL — with overlay, blur, fit, and attachment controls.
          </p>
        </div>

        <span className="self-start sm:self-center inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>{activeBackgroundBadge}</span>
        </span>
      </div>

      {/* 3 Background Source Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl">
        {[
          { id: 'themes' as const, label: 'Ready-Made Themes', icon: Palette },
          { id: 'upload' as const, label: 'Upload Image', icon: Upload },
          { id: 'url' as const, label: 'Image URL', icon: Link2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = sourceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceTab(tab.id)}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* OPTION A: Ready-Made Visual Background Themes */}
      {sourceTab === 'themes' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {['All', ...BIO_BACKGROUND_THEME_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {visibleThemes.map((preset) => {
              const isSelected =
                safeConfig.type === 'theme' && safeConfig.themeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleApplyReadyTheme(preset)}
                  className={`group text-left rounded-2xl border-2 p-2.5 transition-all cursor-pointer flex flex-col ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-500/15 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div
                    className="h-20 w-full rounded-xl mb-2.5 p-2 flex flex-col justify-between relative overflow-hidden border border-black/5 shadow-inner"
                    style={{
                      backgroundColor: preset.backgroundColor,
                      backgroundImage: preset.backgroundGradient || undefined,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-md backdrop-blur-xs"
                        style={{
                          backgroundColor: preset.isDark
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(15,23,42,0.08)',
                          color: preset.suggestedTextColor,
                        }}
                      >
                        {preset.isDark ? 'Dark' : 'Light'}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div
                      className="text-[10px] font-bold truncate"
                      style={{ color: preset.suggestedTextColor }}
                    >
                      Aa Bb Cc
                    </div>
                  </div>
                  <div className="font-bold text-xs text-slate-900 truncate">{preset.name}</div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                    {preset.category}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* OPTION B: Upload Background Image */}
      {sourceTab === 'upload' && (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFilePicked(e.target.files)}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleFilePicked(e.dataTransfer.files);
            }}
            className="border-2 border-dashed border-slate-300 hover:border-emerald-400 bg-slate-50/70 rounded-2xl p-5 text-center transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto mb-3 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              Upload Custom Bio Background Image
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports JPG, JPEG, PNG, and WebP up to 10 MB. Stored securely via PageBee CDN.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                {selectedFile || safeConfig.type === 'image' ? 'Choose Different Image' : 'Select Image File'}
              </button>

              {safeConfig.type === 'image' && safeConfig.imageUrl && (
                <button
                  type="button"
                  onClick={onRemoveBackground}
                  disabled={isUploading}
                  className="min-h-[40px] px-4 py-2 bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Current Image</span>
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">{uploadError}</div>
            </div>
          )}

          {uploadNotice && !uploadError && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{uploadNotice}</span>
            </div>
          )}

          {/* Staged Upload Preview Before Applying */}
          {(stagedPreviewUrl || (safeConfig.type === 'image' && safeConfig.imageUrl)) && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {stagedPreviewUrl ? `Ready to Apply: ${selectedFile?.name}` : 'Active Uploaded Background'}
                  </span>
                </div>
                {stagedPreviewUrl && (
                  <button
                    type="button"
                    onClick={handleClearStagedFile}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Discard</span>
                  </button>
                )}
              </div>

              <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                <img
                  src={stagedPreviewUrl || safeConfig.imageUrl}
                  alt="Background preview"
                  className="w-full h-full object-cover"
                />
                {isUploading && (
                  <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-white">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mb-2" />
                    <div className="text-xs font-bold">Uploading to CDN... {uploadProgress}%</div>
                    <div className="w-48 h-1.5 bg-white/20 rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-200"
                        style={{ width: `${Math.max(8, uploadProgress)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {stagedPreviewUrl && (
                <button
                  type="button"
                  onClick={handleUploadAndApply}
                  disabled={isUploading}
                  className="w-full min-h-[42px] py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Uploading {uploadProgress}%...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Upload & Apply Background</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* OPTION C: Image URL */}
      {sourceTab === 'url' && (
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
              Public Image URL (HTTPS / HTTP)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setUrlError(null);
                  setUrlLoadStatus('idle');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleValidateAndPreviewUrl();
                  }
                }}
                placeholder="https://images.unsplash.com/photo-..."
                className="flex-1 min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={handleValidateAndPreviewUrl}
                className="min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                Load Preview
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Enter a direct public image URL ending in JPG, PNG, WebP, or a CDN image endpoint. Unsafe or local links are blocked.
            </p>
          </div>

          {urlError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{urlError}</span>
            </div>
          )}

          {urlPreviewCandidate && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">URL Image Preview</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    urlLoadStatus === 'loaded'
                      ? 'bg-emerald-100 text-emerald-800'
                      : urlLoadStatus === 'error'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {urlLoadStatus === 'loaded'
                    ? 'Verified Image'
                    : urlLoadStatus === 'error'
                    ? 'Failed to Load'
                    : 'Checking URL...'}
                </span>
              </div>

              <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center">
                <img
                  src={urlPreviewCandidate}
                  alt="External URL background preview"
                  onLoad={() => {
                    setUrlLoadStatus('loaded');
                    setUrlError(null);
                  }}
                  onError={() => {
                    setUrlLoadStatus('error');
                    setUrlError(
                      'Could not load image from this URL. Make sure it points directly to a public image.'
                    );
                  }}
                  className={`w-full h-full object-cover ${
                    urlLoadStatus === 'error' ? 'hidden' : 'block'
                  }`}
                />
                {urlLoadStatus === 'loading' && (
                  <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center text-white text-xs font-semibold gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading image...</span>
                  </div>
                )}
                {urlLoadStatus === 'error' && (
                  <div className="text-xs text-rose-300 font-semibold px-4 text-center">
                    Image preview unavailable for this URL.
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleApplyImageUrl}
                  disabled={urlLoadStatus !== 'loaded'}
                  className="flex-1 min-h-[40px] py-2 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Apply Image URL</span>
                </button>

                {safeConfig.type === 'url' && safeConfig.imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput('');
                      setUrlPreviewCandidate('');
                      setUrlLoadStatus('idle');
                      setUrlError(null);
                      onRemoveBackground();
                    }}
                    className="min-h-[40px] px-4 py-2 bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* BACKGROUND CONTROLS PANEL (Size, Position, Repeat, Overlay, Blur, Brightness, Attachment) */}
      <div className="pt-4 border-t border-slate-100 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
            <h4 className="text-sm font-black text-slate-900">Fine-Tune Background Appearance</h4>
          </div>
          {!hasImageBackground && (
            <span className="text-[11px] font-medium text-slate-500">
              Image fit controls activate automatically when an image is used
            </span>
          )}
        </div>

        {/* Row 1: Image Fit & Placement (Size, Position, Repeat, Attachment) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Background Size */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Background Size
            </label>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'cover' as BioBackgroundSize, label: 'Cover' },
                { id: 'contain' as BioBackgroundSize, label: 'Contain' },
                { id: 'auto' as BioBackgroundSize, label: 'Original' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!hasImageBackground}
                  onClick={() => updateControl('size', opt.id)}
                  className={`py-2 px-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    safeConfig.size === opt.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Background Position */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Position
            </label>
            <select
              disabled={!hasImageBackground}
              value={safeConfig.position}
              onChange={(e) => updateControl('position', e.target.value as BioBackgroundPosition)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 disabled:opacity-45 disabled:cursor-not-allowed outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          </div>

          {/* Background Repeat */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Repeat
            </label>
            <div className="grid grid-cols-2 gap-1">
              {[
                { id: 'no-repeat' as BioBackgroundRepeat, label: 'No Repeat' },
                { id: 'repeat' as BioBackgroundRepeat, label: 'Repeat' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!hasImageBackground}
                  onClick={() => updateControl('repeat', opt.id)}
                  className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    safeConfig.repeat === opt.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scroll / Fixed Attachment */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Attachment
            </label>
            <div className="grid grid-cols-2 gap-1">
              {[
                { id: 'scroll' as BioBackgroundAttachment, label: 'Scroll' },
                { id: 'fixed' as BioBackgroundAttachment, label: 'Fixed' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateControl('attachment', opt.id)}
                  className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    safeConfig.attachment === opt.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Overlay Color + Opacity + Blur + Brightness */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70">
          {/* Overlay Color & Opacity */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                Overlay Tint &amp; Readability Scrim
              </label>
              <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {safeConfig.overlayOpacity}%
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                aria-label="Overlay color"
                value={safeConfig.overlayColor}
                onChange={(e) => updateControl('overlayColor', e.target.value)}
                className="w-9 h-9 rounded-lg cursor-pointer border border-slate-200 p-0.5 bg-white shrink-0"
              />
              <input
                type="range"
                min={0}
                max={85}
                step={1}
                value={safeConfig.overlayOpacity}
                onChange={(e) => updateControl('overlayOpacity', Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Blur & Brightness */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Background Blur</label>
                <span className="text-[11px] font-mono font-bold text-slate-700">
                  {safeConfig.blur}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={safeConfig.blur}
                onChange={(e) => updateControl('blur', Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  Background Brightness
                </label>
                <span className="text-[11px] font-mono font-bold text-slate-700">
                  {safeConfig.brightness}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={safeConfig.brightness}
                onChange={(e) => updateControl('brightness', Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Action Row: Reset, Remove, Save Changes */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetBackground}
              className="min-h-[40px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Background</span>
            </button>

            <button
              type="button"
              onClick={onRemoveBackground}
              className="min-h-[40px] px-3.5 py-2 bg-white border border-slate-200 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 text-slate-600 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Background</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onSaveChanges}
            disabled={isSaving}
            className="min-h-[40px] px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition cursor-pointer flex items-center gap-2"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{hasUnsavedChanges ? 'Save Background Changes' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
