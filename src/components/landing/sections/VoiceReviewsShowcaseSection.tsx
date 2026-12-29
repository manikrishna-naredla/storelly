import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Mic,
  Code2,
  Copy,
  Check,
  ShieldCheck,
  ArrowRight,
  MessageSquareText,
  Video,
  Globe,
} from 'lucide-react';

interface VoiceDemoItem {
  id: string;
  label: string;
  useCase: string;
  durationSec: number;
  sampleDescription: string;
  bars: number[];
  noteFreqs: number[];
}

const VOICE_DEMO_ITEMS: VoiceDemoItem[] = [
  {
    id: 'voice-demo-1',
    label: 'Retail & WhatsApp Store',
    useCase: 'Example Voice Review Layout',
    durationSec: 12,
    sampleDescription:
      'Shoppers tap Record inside the browser after pickup or delivery, leave a short voice note without creating an account, and wait for your approval before it appears live.',
    bars: [30, 52, 74, 48, 86, 100, 68, 42, 78, 92, 58, 40, 82, 95, 64, 46, 72, 88, 54, 38, 66, 48],
    noteFreqs: [330, 392, 440, 523.25],
  },
  {
    id: 'voice-demo-2',
    label: 'Educators, Services & Local Shops',
    useCase: 'Example Audio Feedback Flow',
    durationSec: 10,
    sampleDescription:
      'Approve, reject, or feature submitted audio notes inside your PageBee dashboard, then show them cleanly on your storefront or embed them on another site.',
    bars: [26, 44, 62, 88, 54, 72, 96, 60, 38, 84, 76, 48, 90, 66, 42, 78, 92, 58, 44, 68, 52, 34],
    noteFreqs: [293.66, 369.99, 440, 587.33],
  },
];

const REVIEW_FORMAT_CARDS = [
  {
    icon: Mic,
    badge: 'Audio Notes',
    title: 'Browser-Native Voice Recording',
    description:
      'Let customers record quick voice reviews directly from their mobile browser with zero app downloads or forced logins.',
    footer: 'Owner approval required before publishing',
  },
  {
    icon: MessageSquareText,
    badge: 'Text & Star Ratings',
    title: 'Structured Moderation Queue',
    description:
      'Collect written feedback and ratings alongside voice notes, then pin your favorites and hide spam from one dashboard view.',
    footer: 'Works across storefronts & counter hubs',
  },
  {
    icon: Video,
    badge: 'Portable Embed',
    title: 'Share Anywhere With /widget.js',
    description:
      'Display approved PageBee reviews as a Grid, Carousel, or Floating Badge on Shopify, WordPress, Framer, or custom HTML sites.',
    footer: 'Single lightweight script tag',
  },
];

interface VoiceReviewsShowcaseSectionProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
}

export const VoiceReviewsShowcaseSection: React.FC<VoiceReviewsShowcaseSectionProps> = ({
  onOpenAuth,
}) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({
    'voice-demo-1': 0,
    'voice-demo-2': 0,
  });
  const [embedStyle, setEmbedStyle] = useState<'grid' | 'carousel' | 'floating'>('grid');
  const [copiedCode, setCopiedCode] = useState(false);

  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playGentleAcousticCue = (freqs: number[]) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.04, now + idx * 0.14 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.38);
      });
    } catch {
      // Silent fallback if browser blocks Web Audio
    }
  };

  useEffect(() => {
    if (!playingId) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }

    const activeSample = VOICE_DEMO_ITEMS.find((s) => s.id === playingId);
    if (!activeSample) return;

    timerRef.current = window.setInterval(() => {
      setProgressMap((prev) => {
        const nextVal = (prev[playingId] || 0) + 100 / (activeSample.durationSec * 10);
        if (nextVal >= 100) {
          setPlayingId(null);
          return { ...prev, [playingId]: 0 };
        }
        return { ...prev, [playingId]: nextVal };
      });
    }, 100);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [playingId]);

  const handleTogglePlay = (sample: VoiceDemoItem) => {
    if (playingId === sample.id) {
      setPlayingId(null);
    } else {
      playGentleAcousticCue(sample.noteFreqs);
      setPlayingId(sample.id);
    }
  };

  const handleCopyEmbed = () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://pagebee.in';
    const snippet = `<script src="${origin}/widget.js" data-brand="your-store" data-theme="${embedStyle}" async></script>`;
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <section
      id="voice-reviews"
      className="w-full scroll-mt-24 py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#E2ECE5]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-14 space-y-14">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-['Outfit',sans-serif] font-bold text-[#14532D]">
              Voice, Video &amp; Text Reviews · External Website Embed Widget
            </p>
            <h2
              className="text-3xl sm:text-4xl lg:text-[46px] font-['Outfit',sans-serif] font-extrabold text-[#0F172A] tracking-[-0.035em] leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              Collect real feedback.{' '}
              <span className="text-[#14532D]">Publish only what you approve.</span>
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              PageBee includes browser-native voice, text, and video review collection with moderation controls — plus a lightweight embed script for any external website.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenAuth('signup', 'reviews')}
            className="min-h-[46px] px-6 py-3 rounded-full bg-[#14532D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center gap-2 self-start lg:self-auto cursor-pointer transition-colors"
          >
            <span>Set Up Reviews Free</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Player Layout Previews + Live Embed Snippet */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {VOICE_DEMO_ITEMS.map((sample) => {
            const isPlaying = playingId === sample.id;
            const pct = progressMap[sample.id] || 0;
            const elapsedSec = Math.round((pct / 100) * sample.durationSec);

            return (
              <div
                key={sample.id}
                className="lg:col-span-4 rounded-3xl bg-white border border-[#DCE8DF] p-6 shadow-sm flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#EDF7F0] text-[#14532D] text-[10px] font-bold uppercase tracking-wider mb-1.5">
                        Interactive UI Preview
                      </span>
                      <p className="text-sm font-extrabold text-[#0F172A]">{sample.label}</p>
                      <p className="text-xs text-slate-500">{sample.useCase}</p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#F6FAF7] border border-[#DCE8DF] flex items-center justify-center shrink-0">
                      <Mic className="w-4 h-4 text-[#14532D]" />
                    </div>
                  </div>

                  {/* Interactive Waveform UI Preview */}
                  <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8DF] flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePlay(sample)}
                      aria-label={
                        isPlaying
                          ? `Pause interactive waveform preview for ${sample.label}`
                          : `Play interactive waveform preview for ${sample.label}`
                      }
                      className="w-11 h-11 rounded-full bg-[#14532D] hover:bg-[#166534] text-white flex items-center justify-center shrink-0 shadow-sm transition-transform active:scale-95 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>

                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-end gap-[3px] h-9" aria-hidden="true">
                        {sample.bars.map((height, idx) => {
                          const barPct = ((idx + 1) / sample.bars.length) * 100;
                          const isFilled = barPct <= pct;
                          return (
                            <button
                              key={idx}
                              type="button"
                              tabIndex={-1}
                              onClick={() =>
                                setProgressMap((prev) => ({ ...prev, [sample.id]: barPct }))
                              }
                              className={`flex-1 rounded-full transition-all duration-150 cursor-pointer ${
                                isFilled
                                  ? 'bg-[#14532D]'
                                  : isPlaying
                                  ? 'bg-[#86C499]'
                                  : 'bg-[#BDD9C5]'
                              }`}
                              style={{ height: `${height}%` }}
                            />
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-500 tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[#166534]">
                          <Globe className="w-3 h-3" />
                          {isPlaying ? 'Simulating playback' : 'Preview animation'}
                        </span>
                        <span>
                          0:{String(elapsedSec).padStart(2, '0')} / 0:
                          {String(sample.durationSec).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {sample.sampleDescription}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1 text-[#166534]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Moderation Enabled
                  </span>
                  <span>Live pages play real audio</span>
                </div>
              </div>
            );
          })}

          {/* Website Embed Code Card */}
          <div className="lg:col-span-4 rounded-3xl bg-[#0F172A] text-white p-6 shadow-md border border-slate-800 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Code2 className="w-4 h-4" />
                  <span>Website Embed Widget</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-300">1-line script</span>
              </div>

              <h3 className="text-xl font-heading font-black text-white leading-snug">
                Embed your approved reviews on any website.
              </h3>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Pick a layout (`Grid`, `Carousel`, or `Floating Badge`) inside your dashboard and paste one lightweight script into Shopify, WordPress, Framer, or custom HTML.
              </p>

              {/* Style Switcher */}
              <div className="flex items-center gap-2">
                {(['grid', 'carousel', 'floating'] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setEmbedStyle(style)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${
                      embedStyle === style
                        ? 'bg-[#166534] text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-emerald-300 font-bold">HTML Embed Code</span>
                <button
                  type="button"
                  onClick={handleCopyEmbed}
                  className="inline-flex items-center gap-1 text-white hover:text-emerald-300 font-bold cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-nowrap">
                {`<script src="${typeof window !== 'undefined' ? window.location.origin : 'https://pagebee.in'}/widget.js" data-brand="your-store" data-theme="${embedStyle}" async></script>`}
              </pre>
            </div>
          </div>
        </div>

        {/* Review Capabilities Strip (Replaces fabricated customer testimonials) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {REVIEW_FORMAT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-3xl bg-[#F6FAF7] border border-[#DCE8DF] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-white border border-[#DCE8DF] text-[#14532D]">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#166534]">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-['Outfit',sans-serif] font-extrabold text-[#0F172A]">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                </div>

                <div className="pt-4 border-t border-[#DCE8DF] text-xs font-semibold text-[#14532D] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{card.footer}</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
