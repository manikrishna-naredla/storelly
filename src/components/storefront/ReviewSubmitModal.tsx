import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Star,
  User,
  MapPin,
  Mic,
  Square,
  Video,
  MessageSquare,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Upload,
  ExternalLink,
} from 'lucide-react';
import { BusinessProfile } from '../../types';
import { uploadReviewMediaToCloudinary } from '../../services/cloudinary';
import { submitPublicMediaReview } from '../../services/growthModulesService';

interface ReviewSubmitModalProps {
  business: BusinessProfile;
  isOpen: boolean;
  onClose: () => void;
  onReviewSubmitted: (rating?: number) => void;
}

const MAX_RECORD_SECONDS = 15;

export const ReviewSubmitModal: React.FC<ReviewSubmitModalProps> = ({
  business,
  isOpen,
  onClose,
  onReviewSubmitted,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [cityOrTag, setCityOrTag] = useState('');
  const [comment, setComment] = useState('');
  const [mediaType, setMediaType] = useState<'text' | 'audio' | 'video'>('text');

  // Voice Note Recorder State
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Short Video Upload State
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | undefined>(undefined);

  // Submission State
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submittedRating, setSubmittedRating] = useState<number>(5);

  const safeGoogleReviewUrl = (() => {
    const raw = String(
      business.googleReviewUrl || business.reviewsConfig?.googleReviewUrl || ''
    ).trim();
    return /^https?:\/\//i.test(raw) ? raw : null;
  })();

  const handleDoneAfterGmbPrompt = () => {
    setSuccess(false);
    setCustomerName('');
    setCityOrTag('');
    setComment('');
    resetVoiceNote();
    setVideoFile(null);
    setVideoPreviewUrl(null);
    onReviewSubmitted(submittedRating);
    onClose();
  };

  const cleanupRecordingResources = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupRecordingResources();
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [audioPreviewUrl, videoPreviewUrl]);

  useEffect(() => {
    if (!isOpen) {
      cleanupRecordingResources();
      setIsRecording(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const startVoiceRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone recording is not supported in this browser. Try Text or Video review.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioBlob(finalBlob);
        setAudioPreviewUrl(URL.createObjectURL(finalBlob));
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };

      mediaRecorderRef.current = recorder;
      setAudioBlob(null);
      setAudioPreviewUrl(null);
      setRecordSeconds(0);
      setIsRecording(true);
      recorder.start(250);

      let elapsed = 0;
      timerRef.current = window.setInterval(() => {
        elapsed += 1;
        setRecordSeconds(elapsed);
        if (elapsed >= MAX_RECORD_SECONDS) {
          stopVoiceRecording();
        }
      }, 1000);
    } catch (err: any) {
      setError(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Please allow mic access or submit a text review.'
          : 'Unable to access microphone. Please check your device settings.'
      );
    }
  };

  const stopVoiceRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const resetVoiceNote = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioBlob(null);
    setAudioPreviewUrl(null);
    setRecordSeconds(0);
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, MOV, or WebM).');
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      setError('Please pick a short video under 18MB (max 15 seconds).');
      return;
    }

    const preview = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const dur = Math.round(probe.duration || 0);
      if (dur > 18) {
        URL.revokeObjectURL(preview);
        setError('Please upload a short video clip of 15 seconds or less.');
        return;
      }
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setVideoFile(file);
      setVideoPreviewUrl(preview);
      setVideoDuration(dur);
    };
    probe.onerror = () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setVideoFile(file);
      setVideoPreviewUrl(preview);
      setVideoDuration(undefined);
    };
    probe.src = preview;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (mediaType === 'text' && !comment.trim()) {
      setError('Please write a short review message.');
      return;
    }
    if (mediaType === 'audio' && !audioBlob) {
      setError('Please record a quick voice note first (up to 15 seconds).');
      return;
    }
    if (mediaType === 'video' && !videoFile) {
      setError('Please select a short video clip first (up to 15 seconds).');
      return;
    }

    try {
      setIsSubmitting(true);
      setUploadProgress(0);

      let mediaUrl: string | undefined;
      let mediaPublicId: string | undefined;
      let mediaDuration: number | undefined;

      if (mediaType === 'audio' && audioBlob) {
        const res = await uploadReviewMediaToCloudinary(audioBlob, business.id, setUploadProgress);
        mediaUrl = res.url;
        mediaPublicId = res.publicId;
        mediaDuration = res.duration || recordSeconds || undefined;
      } else if (mediaType === 'video' && videoFile) {
        const res = await uploadReviewMediaToCloudinary(videoFile, business.id, setUploadProgress);
        mediaUrl = res.url;
        mediaPublicId = res.publicId;
        mediaDuration = res.duration || videoDuration;
      }

      await submitPublicMediaReview({
        businessId: business.id,
        ownerId: business.ownerId,
        pageSlug: business.slug,
        autoApprove: business.autoApproveReviews === true,
        customerName: customerName.trim(),
        cityOrTag: cityOrTag.trim() || undefined,
        rating,
        comment:
          comment.trim() ||
          (mediaType === 'audio'
            ? 'Shared a verified voice review.'
            : 'Shared a verified video review.'),
        mediaType,
        mediaUrl,
        mediaPublicId,
        mediaDuration,
      });

      setSubmittedRating(rating);
      setSuccess(true);
      onReviewSubmitted(rating);

      const shouldPromptGmb = Boolean(safeGoogleReviewUrl && rating >= 4);
      if (!shouldPromptGmb) {
        setTimeout(() => {
          onClose();
          setSuccess(false);
          setCustomerName('');
          setCityOrTag('');
          setComment('');
          resetVoiceNote();
          setVideoFile(null);
          setVideoPreviewUrl(null);
        }, 1700);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to submit review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[var(--card)] rounded-3xl shadow-2xl border border-[var(--border)] p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            cleanupRecordingResources();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--t3)] hover:text-[var(--t1)] hover:bg-[var(--bg)] transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {success ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-[var(--t1)] font-heading">
                Thank You for Your {submittedRating}★ Review!
              </h3>
              <p className="text-xs text-[var(--t2)] max-w-xs mx-auto">
                {business.autoApproveReviews
                  ? `Your review is now live on ${business.name}.`
                  : `Your review was submitted to ${business.name} and will appear once approved.`}
              </p>
            </div>

            {safeGoogleReviewUrl && submittedRating >= 4 && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3 text-center">
                <p className="text-xs font-bold text-slate-900 leading-relaxed">
                  Please also share your {submittedRating}★ rating on Google Maps — it helps {business.name} reach more local customers!
                </p>
                <a
                  href={safeGoogleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white font-black text-xs inline-flex items-center justify-center gap-2 shadow-md transition"
                >
                  <span>Post {submittedRating}★ Review on Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={handleDoneAfterGmbPrompt}
                  className="w-full py-2 text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="pr-7">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-2">
                <Star className="w-4.5 h-4.5 fill-amber-500 text-amber-500" />
              </div>
              <h3 className="text-lg font-black text-[var(--t1)] font-heading">
                Review {business.name}
              </h3>
              <p className="text-xs text-[var(--t2)]">
                Share a quick text, 15s voice note, or short video review — no login required.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {error}
              </div>
            )}

            {/* Star Rating Picker */}
            <div className="py-1 text-center bg-[var(--bg)] rounded-2xl border border-[var(--border)]">
              <div className="flex justify-center gap-1.5 pt-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating ?? rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => setRating(star)}
                      className="p-1 transition hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          active ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-bold text-[var(--t2)] pb-2 block">
                {rating === 5
                  ? '5/5 • Loved it!'
                  : rating === 4
                  ? '4/5 • Great experience'
                  : rating === 3
                  ? '3/5 • Good'
                  : rating === 2
                  ? '2/5 • Could be better'
                  : '1/5 • Needs work'}
              </span>
            </div>

            {/* Review Format Selector */}
            <div className="grid grid-cols-3 gap-1.5 bg-[var(--bg)] p-1 rounded-xl border border-[var(--border)]">
              {[
                { id: 'text', label: 'Text', icon: MessageSquare },
                { id: 'audio', label: 'Voice (15s)', icon: Mic },
                { id: 'video', label: 'Video (15s)', icon: Video },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = mediaType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (isRecording) stopVoiceRecording();
                      setMediaType(opt.id as any);
                      setError(null);
                    }}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-[var(--g600)] text-white shadow-xs'
                        : 'text-[var(--t2)] hover:text-[var(--t1)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Name & City/Tag */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name *"
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                  required
                />
              </div>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
                <input
                  type="text"
                  value={cityOrTag}
                  onChange={(e) => setCityOrTag(e.target.value)}
                  placeholder="City or Tag (e.g. Hyderabad)"
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                />
              </div>
            </div>

            {/* VOICE RECORDER PANEL */}
            {mediaType === 'audio' && (
              <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--border)] space-y-3 text-center">
                {!audioPreviewUrl ? (
                  <>
                    <div className="flex items-center justify-center gap-2">
                      {isRecording ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-mono font-black animate-pulse">
                          <span className="w-2 h-2 rounded-full bg-rose-600" />
                          REC 00:{String(recordSeconds).padStart(2, '0')} / 00:{MAX_RECORD_SECONDS}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[var(--t2)]">
                          Tap below to record a quick voice review (max 15s)
                        </span>
                      )}
                    </div>

                    {isRecording ? (
                      <button
                        type="button"
                        onClick={stopVoiceRecording}
                        className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center gap-2 shadow-md cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop Recording</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startVoiceRecording}
                        className="px-5 py-2.5 rounded-xl bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-bold text-xs inline-flex items-center gap-2 shadow-md cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        <span>Start Voice Recording</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-bold text-[var(--g700)]">
                      Voice Note Ready ({recordSeconds || 1}s)
                    </div>
                    <audio controls src={audioPreviewUrl} className="w-full h-10" />
                    <button
                      type="button"
                      onClick={resetVoiceNote}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Record Again
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* SHORT VIDEO UPLOAD PANEL */}
            {mediaType === 'video' && (
              <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--border)] space-y-3 text-center">
                {!videoPreviewUrl ? (
                  <label className="block cursor-pointer py-4 px-3 rounded-xl border-2 border-dashed border-[var(--border)] hover:border-[var(--g500)] transition space-y-1.5">
                    <Upload className="w-6 h-6 text-[var(--g600)] mx-auto" />
                    <div className="text-xs font-bold text-[var(--t1)]">
                      Upload Short Video Review (Max 15s)
                    </div>
                    <div className="text-[10px] text-[var(--t3)]">MP4, MOV, or WebM • up to 18MB</div>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFileChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="space-y-2">
                    <video
                      src={videoPreviewUrl}
                      controls
                      playsInline
                      className="w-full max-h-44 rounded-xl bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
                        setVideoFile(null);
                        setVideoPreviewUrl(null);
                        setVideoDuration(undefined);
                      }}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Choose Another Video
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Comment Textarea */}
            <div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  mediaType === 'text'
                    ? 'Write your authentic experience...'
                    : 'Optional caption for your voice/video review...'
                }
                rows={mediaType === 'text' ? 3 : 2}
                className="w-full px-3.5 py-2.5 text-xs bg-[var(--bg)] border border-[var(--border)] rounded-xl text-[var(--t1)] focus:outline-none focus:ring-2 focus:ring-[var(--g500)]"
                required={mediaType === 'text'}
              />
            </div>

            {isSubmitting && uploadProgress > 0 && uploadProgress < 100 && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-bold text-[var(--t2)]">
                  <span>Uploading media...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--g600)] transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isRecording}
              className="w-full py-3 px-4 bg-[var(--g600)] hover:bg-[var(--g700)] disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Review...</span>
                </>
              ) : (
                <span>Submit Review</span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
