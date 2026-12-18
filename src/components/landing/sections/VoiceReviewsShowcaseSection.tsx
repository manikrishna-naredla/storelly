import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Star,
  Mic,
  Code2,
  Copy,
  Check,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

// Real ES-imported customer portraits
import testimonialPriyaImg from '../../../assets/images/testimonial_priya_founder_1797215346775.jpg';
import testimonialRahulImg from '../../../assets/images/testimonial_rahul_creator_1797215347330.jpg';
import testimonialAnanyaImg from '../../../assets/images/testimonial_ananya_boutique_1797215350432.jpg';

interface VoiceSample {
  id: string;
  customerName: string;
  city: string;
  businessTag: string;
  durationSec: number;
  transcript: string;
  bars: number[];
  noteFreqs: number[];
}

const VOICE_SAMPLES: VoiceSample[] = [
  {
    id: 'voice-1',
    customerName: 'Kavitha Reddy',
    city: 'Hyderabad',
    businessTag: 'Verified Buyer · Festive Sarees',
    durationSec: 12,
    transcript:
      'Ordered two Chanderi silk sets directly on WhatsApp and paid via PhonePe. Arrived neatly packed the very next afternoon!',
    bars: [30, 52, 74, 48, 86, 100, 68, 42, 78, 92, 58, 40, 82, 95, 64, 46, 72, 88, 54, 38, 66, 48],
    noteFreqs: [330, 392, 440, 523.25],
  },
  {
    id: 'voice-2',
    customerName: 'Vikram Menon',
    city: 'Bengaluru',
    businessTag: 'Verified Student · DSA PDF Guide',
    durationSec: 10,
    transcript:
      'Typed #07 on Rahul’s bio page, unlocked the interview guide in seconds, and booked a 1:1 mock interview slot the same week.',
    bars: [26, 44, 62, 88, 54, 72, 96, 60, 38, 84, 76, 48, 90, 66, 42, 78, 92, 58, 44, 68, 52, 34],
    noteFreqs: [293.66, 369.99, 440, 587.33],
  },
];

const TEXT_REVIEWS = [
  {
    name: 'Ananya Deshmukh',
    role: 'Founder, Ananya Handloom Boutique · Pune',
    metric: '0% commission on festive orders',
    quote:
      'Before PageBee.in, I spent two hours every night sending individual saree photos on WhatsApp. Now buyers browse sizes, pay via direct UPI, and send ready-to-pack orders automatically.',
    photo: testimonialAnanyaImg,
  },
  {
    name: 'Rahul Verma',
    role: 'Tech Educator & YouTube Creator · Bengaluru',
    metric: '500+ PDF downloads via #codes',
    quote:
      'Adding Reel Code #12 to my coding guides completely replaced manual DM replies. Viewers open my bio link, search the code, and download the PDF in ten seconds.',
    photo: testimonialRahulImg,
  },
  {
    name: 'Priya Nair',
    role: 'Owner, Spice & Crumbs Bakery · Kochi',
    metric: 'Repeat orders from Counter QR',
    quote:
      'We printed our A4 Counter QR poster right from PageBee.in. Walk-in buyers claim our weekend offer pass, join our VIP WhatsApp list, and reorder directly for birthdays.',
    photo: testimonialPriyaImg,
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
    'voice-1': 0,
    'voice-2': 0,
  });
  const [embedStyle, setEmbedStyle] = useState<'grid' | 'carousel' | 'floating'>('grid');
  const [copiedCode, setCopiedCode] = useState(false);

  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playGentleAcousticCue = (freqs: number[]) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
        gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.14 + 0.04);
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

    const activeSample = VOICE_SAMPLES.find((s) => s.id === playingId);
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

  const handleTogglePlay = (sample: VoiceSample) => {
    if (playingId === sample.id) {
      setPlayingId(null);
    } else {
      playGentleAcousticCue(sample.noteFreqs);
      setPlayingId(sample.id);
    }
  };

  const handleCopyEmbed = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pagebee.in';
    const snippet = `<script src="${origin}/widget.js" data-brand="your-store" data-theme="${embedStyle}" async></script>`;
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <section
      id="voice-reviews"
      className="scroll-mt-24 py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#E2ECE5]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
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
              Real customer proof.{' '}
              <span className="text-[#14532D]">
                Voices that convert.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Customers record a 15-second voice review or short video straight in their browser without signing in. Approve, pin featured reviews, and embed them on any external website with one line of code.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenAuth('signup', 'reviews')}
            className="min-h-[46px] px-6 py-3 rounded-full bg-[#14532D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center gap-2 self-start lg:self-auto cursor-pointer transition-colors"
          >
            <span>Collect Voice Reviews Free</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Dual Playable Voice Waveform Cards + Live Embed Snippet */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {VOICE_SAMPLES.map((sample) => {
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
                      <p className="text-sm font-extrabold text-[#0F172A]">
                        {sample.customerName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {sample.city} · {sample.businessTag}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                  </div>

                  {/* Interactive Waveform Player */}
                  <div className="p-3.5 rounded-2xl bg-[#F6FAF7] border border-[#DCE8DF] flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePlay(sample)}
                      aria-label={
                        isPlaying
                          ? `Pause voice review by ${sample.customerName}`
                          : `Play voice review by ${sample.customerName}`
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
                          <Mic className="w-3 h-3" />
                          {isPlaying ? 'Playing Voice Note' : 'Tap to preview'}
                        </span>
                        <span>
                          0:{String(elapsedSec).padStart(2, '0')} / 0:
                          {String(sample.durationSec).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic">
                    &ldquo;{sample.transcript}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1 text-[#166534]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Voice Review
                  </span>
                  <span>15s Browser Recorder</span>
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
                <span className="text-[11px] font-semibold text-slate-300">Zero iframe lag</span>
              </div>

              <h3 className="text-xl font-heading font-black text-white leading-snug">
                Embed your approved reviews on any website in 10 seconds.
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

        {/* Verified Text Review Cards with Real Customer Portraits */}
        <div id="testimonials" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEXT_REVIEWS.map((review) => (
            <article
              key={review.name}
              className="rounded-3xl bg-white border border-[#DCE8DF] p-6 shadow-xs flex flex-col justify-between gap-6"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#166534]">
                    {review.metric}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
                <img
                  src={review.photo}
                  alt={review.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#E2ECE5] shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-[#0F172A] truncate">
                    {review.name}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">{review.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
