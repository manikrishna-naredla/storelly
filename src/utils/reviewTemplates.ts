export type ReviewLayoutId = 'grid' | 'carousel' | 'masonry' | 'badge';

export type ReviewTemplateId =
  | 'classic_wall'
  | 'dark_luxury'
  | 'editorial_spotlight'
  | 'warm_story'
  | 'verified_strip'
  | 'bento_mosaic'
  | 'minimal_journal'
  | 'media_stage';

export interface ReviewTemplateSpec {
  id: ReviewTemplateId;
  name: string;
  tagline: string;
  audience: string;
  isDark: boolean;
  pageBg: string;
  pageText: string;
  pageMuted: string;
  cardBg: string;
  cardBorder: string;
  featuredBorder: string;
  cardText: string;
  cardMuted: string;
  avatarBg: string;
  avatarText: string;
  starColor: string;
  pillBg: string;
  pillText: string;
  replyBg: string;
  replyBorder: string;
  accentColor: string;
  quoteItalic?: boolean;
  serifQuote?: boolean;
  trustpilotBlocks?: boolean;
  cardRadiusClass: string;
  previewSwatches: [string, string, string];
}

export const REVIEW_TEMPLATES: ReviewTemplateSpec[] = [
  {
    id: 'classic_wall',
    name: 'Classic Trust Wall',
    tagline: 'Clean crisp cards with verified merchant highlights',
    audience: 'Stores & Clinics',
    isDark: false,
    pageBg: '#F8FAFC',
    pageText: '#0F172A',
    pageMuted: '#475569',
    cardBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
    featuredBorder: '#16A34A',
    cardText: '#0F172A',
    cardMuted: '#64748B',
    avatarBg: '#ECFDF5',
    avatarText: '#14532D',
    starColor: '#F59E0B',
    pillBg: '#ECFDF5',
    pillText: '#14532D',
    replyBg: '#F6FAF7',
    replyBorder: '#BBF7D0',
    accentColor: '#14532D',
    cardRadiusClass: 'rounded-2xl',
    previewSwatches: ['#FFFFFF', '#14532D', '#F59E0B'],
  },
  {
    id: 'dark_luxury',
    name: 'Midnight Noir Glass',
    tagline: 'High-contrast dark studio cards with golden ratings',
    audience: 'Agencies & Luxury',
    isDark: true,
    pageBg: '#090D16',
    pageText: '#F8FAFC',
    pageMuted: '#94A3B8',
    cardBg: '#131A29',
    cardBorder: 'rgba(255,255,255,0.12)',
    featuredBorder: '#10B981',
    cardText: '#F8FAFC',
    cardMuted: '#94A3B8',
    avatarBg: 'rgba(16,185,129,0.18)',
    avatarText: '#6EE7B7',
    starColor: '#FBBF24',
    pillBg: 'rgba(16,185,129,0.18)',
    pillText: '#6EE7B7',
    replyBg: 'rgba(255,255,255,0.06)',
    replyBorder: 'rgba(255,255,255,0.14)',
    accentColor: '#10B981',
    cardRadiusClass: 'rounded-2xl',
    previewSwatches: ['#090D16', '#131A29', '#10B981'],
  },
  {
    id: 'editorial_spotlight',
    name: 'Editorial Magazine',
    tagline: 'Warm ivory paper cards with large pull-quote styling',
    audience: 'Coaches & Studios',
    isDark: false,
    pageBg: '#FAF7F2',
    pageText: '#1C1917',
    pageMuted: '#57534E',
    cardBg: '#FFFDF9',
    cardBorder: '#E7E0D6',
    featuredBorder: '#B45309',
    cardText: '#1C1917',
    cardMuted: '#78716C',
    avatarBg: '#FEF3C7',
    avatarText: '#92400E',
    starColor: '#D97706',
    pillBg: '#FEF3C7',
    pillText: '#92400E',
    replyBg: '#F5EFE6',
    replyBorder: '#E7E0D6',
    accentColor: '#92400E',
    serifQuote: true,
    quoteItalic: true,
    cardRadiusClass: 'rounded-xl',
    previewSwatches: ['#FAF7F2', '#FFFDF9', '#B45309'],
  },
  {
    id: 'warm_story',
    name: 'Warm Creator Story',
    tagline: 'Soft golden-hour tint designed for creators & D2C',
    audience: 'Creators & D2C',
    isDark: false,
    pageBg: '#FFFBF2',
    pageText: '#1F2937',
    pageMuted: '#6B7280',
    cardBg: '#FFFFFF',
    cardBorder: '#FDE68A',
    featuredBorder: '#EA580C',
    cardText: '#1F2937',
    cardMuted: '#6B7280',
    avatarBg: '#FFEDD5',
    avatarText: '#C2410C',
    starColor: '#F97316',
    pillBg: '#FFEDD5',
    pillText: '#9A3412',
    replyBg: '#FFF7ED',
    replyBorder: '#FED7AA',
    accentColor: '#EA580C',
    cardRadiusClass: 'rounded-3xl',
    previewSwatches: ['#FFFBF2', '#FFEDD5', '#EA580C'],
  },
  {
    id: 'verified_strip',
    name: 'Verified Pro Badge',
    tagline: 'Crisp emerald rating blocks & verified buyer seals',
    audience: 'SaaS & Services',
    isDark: false,
    pageBg: '#F1F5F9',
    pageText: '#0F172A',
    pageMuted: '#475569',
    cardBg: '#FFFFFF',
    cardBorder: '#CBD5E1',
    featuredBorder: '#059669',
    cardText: '#0F172A',
    cardMuted: '#475569',
    avatarBg: '#059669',
    avatarText: '#FFFFFF',
    starColor: '#059669',
    pillBg: '#D1FAE5',
    pillText: '#065F46',
    replyBg: '#F8FAFC',
    replyBorder: '#CBD5E1',
    accentColor: '#059669',
    trustpilotBlocks: true,
    cardRadiusClass: 'rounded-xl',
    previewSwatches: ['#FFFFFF', '#059669', '#0F172A'],
  },
  {
    id: 'bento_mosaic',
    name: 'Indigo Bento Wall',
    tagline: 'Cool modern indigo-tinted cards for digital brands',
    audience: 'Tech & Freelancers',
    isDark: false,
    pageBg: '#F4F6FF',
    pageText: '#1E1B4B',
    pageMuted: '#4338CA',
    cardBg: '#FFFFFF',
    cardBorder: '#E0E7FF',
    featuredBorder: '#4F46E5',
    cardText: '#1E1B4B',
    cardMuted: '#6366F1',
    avatarBg: '#EEF2FF',
    avatarText: '#4338CA',
    starColor: '#F59E0B',
    pillBg: '#EEF2FF',
    pillText: '#3730A3',
    replyBg: '#F5F7FF',
    replyBorder: '#C7D2FE',
    accentColor: '#4F46E5',
    cardRadiusClass: 'rounded-3xl',
    previewSwatches: ['#F4F6FF', '#FFFFFF', '#4F46E5'],
  },
  {
    id: 'minimal_journal',
    name: 'Minimalist Ink',
    tagline: 'Pure architectural black & white with crisp dividers',
    audience: 'Portfolios & Boutiques',
    isDark: false,
    pageBg: '#FFFFFF',
    pageText: '#111827',
    pageMuted: '#6B7280',
    cardBg: '#FAFAFA',
    cardBorder: '#E5E7EB',
    featuredBorder: '#111827',
    cardText: '#111827',
    cardMuted: '#6B7280',
    avatarBg: '#111827',
    avatarText: '#FFFFFF',
    starColor: '#111827',
    pillBg: '#F3F4F6',
    pillText: '#111827',
    replyBg: '#F3F4F6',
    replyBorder: '#D1D5DB',
    accentColor: '#111827',
    cardRadiusClass: 'rounded-lg',
    previewSwatches: ['#FFFFFF', '#FAFAFA', '#111827'],
  },
  {
    id: 'media_stage',
    name: 'Voice & Video Stage',
    tagline: 'Deep twilight gradient spotlighting audio & video clips',
    audience: 'Video & Audio Creators',
    isDark: true,
    pageBg: '#110F24',
    pageText: '#F8FAFC',
    pageMuted: '#C4B5FD',
    cardBg: '#1B1738',
    cardBorder: 'rgba(196,181,253,0.22)',
    featuredBorder: '#A855F7',
    cardText: '#FFFFFF',
    cardMuted: '#C4B5FD',
    avatarBg: 'rgba(168,85,247,0.24)',
    avatarText: '#E9D5FF',
    starColor: '#FACC15',
    pillBg: 'rgba(168,85,247,0.24)',
    pillText: '#E9D5FF',
    replyBg: 'rgba(255,255,255,0.06)',
    replyBorder: 'rgba(196,181,253,0.2)',
    accentColor: '#9333EA',
    cardRadiusClass: 'rounded-3xl',
    previewSwatches: ['#110F24', '#1B1738', '#A855F7'],
  },
];

export function resolveReviewTemplate(templateId?: string | null): ReviewTemplateSpec {
  const clean = String(templateId || '').trim().toLowerCase();
  return REVIEW_TEMPLATES.find((t) => t.id === clean) || REVIEW_TEMPLATES[0];
}
