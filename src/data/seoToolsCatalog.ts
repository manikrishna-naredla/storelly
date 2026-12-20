export interface SeoToolFaq {
  question: string;
  answer: string;
}

export interface SeoToolPageConfig {
  slug: string;
  path: string;
  intent: string;
  badge: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  summary: string;
  ctaLabel: string;
  audienceTags: string[];
  benefits: Array<{ title: string; description: string }>;
  steps: Array<{ title: string; description: string }>;
  faqs: SeoToolFaq[];
}

export const SEO_TOOLS_CATALOG: SeoToolPageConfig[] = [
  {
    slug: 'link-in-bio',
    path: '/tools/link-in-bio',
    intent: 'bio',
    badge: 'Creator Bio Hub · 0% Commission',
    h1: 'Free Link in Bio Tool for Indian Creators',
    metaTitle: 'Free Link in Bio Tool for Indian Creators — PageBee',
    metaDescription:
      'Build a fast, branded link in bio page for Instagram and YouTube with direct UPI tips, Reel Code (#12) search, digital downloads, and WhatsApp CTA. Free on PageBee.',
    keywords:
      'free link in bio tool india, instagram bio link creator, linktree alternative india upi, reel code link finder, pagebee link in bio',
    summary:
      'Replace cluttered link lists with a conversion-ready PageBee bio hub. Connect your YouTube, WhatsApp, store catalog, digital PDFs, bookings, and Reel Code (#12) links in one mobile-first page.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Instagram Creators', 'YouTubers', 'Coaches', 'Influencers'],
    benefits: [
      {
        title: 'Auto-Connected Store & Growth Cards',
        description:
          'Toggle your product catalog, PDFs, offers, or VIP club directly onto your bio page without copying and pasting links.',
      },
      {
        title: 'Reel Code (#12) Instant Jump',
        description:
          'Tag featured products or guides with short codes like #12 so followers find exact items from your reels in one tap.',
      },
      {
        title: 'Direct UPI & WhatsApp Actions',
        description:
          'Accept zero-commission payments via GPay, PhonePe, Paytm, and BHIM or route leads straight to WhatsApp.',
      },
      {
        title: 'Fast Mobile Speed & Social Previews',
        description:
          'Server-rendered Open Graph previews make your link look crisp whenever shared on WhatsApp, Instagram, X, or LinkedIn.',
      },
    ],
    steps: [
      {
        title: 'Claim your handle',
        description: 'Pick yourname.pagebee.in or connect your own custom domain in under a minute.',
      },
      {
        title: 'Add links & turn on cards',
        description: 'Arrange social links, featured embeds, WhatsApp CTAs, and optional store previews in your preferred order.',
      },
      {
        title: 'Drop it in your bio',
        description: 'Share across Instagram, YouTube, LinkedIn, and WhatsApp with live click tracking.',
      },
    ],
    faqs: [
      {
        question: 'Is PageBee link in bio really free for Indian creators?',
        answer:
          'Yes. You can launch a branded PageBee link-in-bio page free forever with unlimited link taps, social icons, and zero commission on direct UPI payments.',
      },
      {
        question: 'How is PageBee better than Linktree for India?',
        answer:
          'PageBee combines link-in-bio with native INR pricing, direct UPI (GPay, PhonePe, Paytm, BHIM), WhatsApp storefront ordering, Reel Code (#12) search, and digital product delivery.',
      },
      {
        question: 'Can I sell digital PDFs or accept bookings from my bio page?',
        answer:
          'Yes. Enable Digital Products or Bookings inside your dashboard and they connect directly to your bio page without extra tools.',
      },
    ],
  },
  {
    slug: 'whatsapp-store',
    path: '/tools/whatsapp-store',
    intent: 'storefront',
    badge: 'Zero-Commission Storefront',
    h1: 'Free WhatsApp Online Store & Catalog Builder',
    metaTitle: 'Free WhatsApp Online Store & Catalog Builder — PageBee',
    metaDescription:
      'Create a zero-commission WhatsApp online store and digital product catalog in minutes. Take itemized cart orders and direct UPI payments via GPay, PhonePe & Paytm.',
    keywords:
      'free whatsapp online store builder, whatsapp catalog maker india, zero commission online store, dukaan alternative free, sell on whatsapp upi',
    summary:
      'Turn your shop, boutique, bakery, or homemade brand into a mobile online catalog. Customers browse variants, add items to cart, pay directly via UPI, and send itemized orders right to your WhatsApp.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Boutiques', 'Bakeries', 'Local Retail', 'Home Brands'],
    benefits: [
      {
        title: '0% Commission on Every Order',
        description:
          'Keep 100% of every sale. Payments go straight to your UPI ID or merchant gateway with no platform cut.',
      },
      {
        title: 'Itemized WhatsApp Cart Checkout',
        description:
          'Customers pick sizes, weights, or variants and send you one structured order message ready for confirmation.',
      },
      {
        title: 'Walk-In Hold & Pickup Options',
        description:
          'Let local shoppers reserve stock online for in-store pickup or request instant WhatsApp delivery.',
      },
      {
        title: 'Automatic Customer CRM',
        description:
          'Every buyer and inquiry is saved automatically in your Customers & CRM hub with one-click WhatsApp follow-up.',
      },
    ],
    steps: [
      {
        title: 'Add products & photos',
        description: 'Upload items, prices, sale discounts, categories, and size or weight options from your phone.',
      },
      {
        title: 'Connect WhatsApp & UPI',
        description: 'Enter your business WhatsApp number and UPI details so customers can order and pay effortlessly.',
      },
      {
        title: 'Share your store link or QR',
        description: 'Post on WhatsApp Status, Instagram bio, or print your counter QR standee to start receiving orders.',
      },
    ],
    faqs: [
      {
        question: 'Do I pay any commission on WhatsApp store orders?',
        answer:
          'No. PageBee charges 0% transaction commission on orders and bookings across all plans.',
      },
      {
        question: 'Do my customers need to download an app to order?',
        answer:
          'No. Your PageBee storefront opens instantly in any mobile browser with fast loading and direct WhatsApp checkout.',
      },
      {
        question: 'Can I showcase both physical items and digital downloads?',
        answer:
          'Yes. You can enable both the storefront catalog and digital downloads on a single unified PageBee page or run a single-focus store.',
      },
    ],
  },
  {
    slug: 'digital-stamp-card',
    path: '/tools/digital-stamp-card',
    intent: 'stamp_card',
    badge: 'QR Loyalty & Repeat Visits',
    h1: 'Digital Loyalty Stamp Card & QR Rewards for Cafes & Salons',
    metaTitle: 'Digital Loyalty Stamp Card & QR Rewards App — PageBee',
    metaDescription:
      'Replace paper punch cards with a QR digital loyalty stamp card for cafes, salons, bakeries, and retail shops. No app install required for customers.',
    keywords:
      'digital loyalty stamp card india, qr punch card app, cafe loyalty program free, salon repeat customer rewards, counter qr standee rewards',
    summary:
      'Bring walk-in customers back again and again. Shoppers scan your billing counter QR code, collect stamps digitally in their browser, and unlock single-use reward passes — with zero app download.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Cafes & Coffee Shops', 'Salons & Spas', 'Bakeries', 'Gyms & Retail'],
    benefits: [
      {
        title: 'No App Download Needed',
        description:
          'Customers simply scan your counter QR code on any phone camera and see their live stamp progress immediately.',
      },
      {
        title: 'Single-Use Verified Rewards',
        description:
          'Prevent misuse with staff-verified reward redemptions and track exact redemption counts inside your dashboard.',
      },
      {
        title: 'Printable Counter QR Standee',
        description:
          'Download a crisp counter QR display ready to place beside your billing desk or cash register.',
      },
      {
        title: 'Synced Loyalty CRM',
        description:
          'View active stamp holders right inside the module and reach repeat customers on WhatsApp with one click.',
      },
    ],
    steps: [
      {
        title: 'Set your stamp goal & reward',
        description: 'Choose how many visits unlock a free coffee, haircut discount, or gift voucher.',
      },
      {
        title: 'Print your Counter QR',
        description: 'Place the generated QR standee at your checkout desk so every customer can join in seconds.',
      },
      {
        title: 'Award stamps & redeem rewards',
        description: 'Log stamps in one tap and watch repeat footfall grow week after week.',
      },
    ],
    faqs: [
      {
        question: 'Do cafe or salon customers have to install an app to collect stamps?',
        answer:
          'No. The digital stamp card runs directly in the mobile browser after scanning your QR code.',
      },
      {
        question: 'Can I customize the number of stamps and reward offer?',
        answer:
          'Yes. Configure stamp milestones (for example Buy 5 Get 1 Free), expiry terms, and brand colors anytime.',
      },
      {
        question: 'Does PageBee keep a list of my loyalty members?',
        answer:
          'Yes. Every enrolled member is tracked under Recent Activity & Leads inside the Stamp Card manager and synced to your master CRM.',
      },
    ],
  },
  {
    slug: 'voice-reviews',
    path: '/tools/voice-reviews',
    intent: 'reviews',
    badge: 'Trust & Social Proof Widget',
    h1: 'Customer Voice, Video & Text Review Collector & Website Widget',
    metaTitle: 'Customer Voice, Video & Text Review Collector Widget — PageBee',
    metaDescription:
      'Collect authentic voice notes, short video testimonials, and star ratings with zero customer login. Embed your approved review widget on any website.',
    keywords:
      'voice review collector, video testimonial widget india, customer review embed widget, google review alternative testimonial, social proof widget',
    summary:
      'Build instant buyer trust with real human voices. Share a single link or QR code so happy clients leave a 15-second voice review, short video, or star rating without signing up — then showcase them everywhere.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Clinics & Salons', 'Coaches', 'Agencies', 'Local Stores'],
    benefits: [
      {
        title: 'Voice, Video & Text in One Link',
        description:
          'Let customers choose the easiest way to praise your service: quick audio note, short video clip, or written rating.',
      },
      {
        title: 'Zero Login Friction',
        description:
          'Higher review completion rates because customers never have to create an account or remember a password.',
      },
      {
        title: 'Moderation & Approval Queue',
        description:
          'Review every submission inside your dashboard before publishing it live to your public page or embedded widget.',
      },
      {
        title: 'Embeddable Website Widget',
        description:
          'Paste one lightweight script snippet to display verified PageBee reviews on WordPress, Webflow, Shopify, or custom sites.',
      },
    ],
    steps: [
      {
        title: 'Share your review QR or link',
        description: 'Send after delivery on WhatsApp or display the QR code at your reception counter.',
      },
      {
        title: 'Collect voice, video & ratings',
        description: 'Customers record genuine feedback right from their phone browser in under 30 seconds.',
      },
      {
        title: 'Publish & embed',
        description: 'Approve your best testimonials to boost conversions on your storefront and external website.',
      },
    ],
    faqs: [
      {
        question: 'Can customers record a voice review directly from their phone browser?',
        answer:
          'Yes. PageBee supports built-in voice recording, short video uploads, and written star ratings directly in mobile and desktop browsers.',
      },
      {
        question: 'Can I hide spam or unapproved reviews?',
        answer:
          'Yes. Only reviews you approve are shown publicly on your storefront or embedded website widget.',
      },
      {
        question: 'Can I embed these reviews on my own website?',
        answer:
          'Yes. PageBee provides a lightweight embed widget script you can drop into any external site.',
      },
    ],
  },
  {
    slug: 'affiliate-store',
    path: '/tools/affiliate-store',
    intent: 'affiliate',
    badge: 'Creator Affiliate Storefront',
    h1: 'Affiliate Product Grid & Reel Code Finder for Influencers',
    metaTitle: 'Affiliate Product Grid & Reel Code Finder — PageBee',
    metaDescription:
      'Build a shoppable affiliate product grid with instant Instagram Reel Code (#12) search. Share Amazon, Flipkart, Meesho, and Myntra finds in one fast link.',
    keywords:
      'affiliate product grid india, instagram reel code finder, link for reel products, influencer storefront amazon meesho, creator recommendation hub',
    summary:
      'Stop losing sales to lost DM replies. Organize all your recommended gear, outfits, gadgets, and affiliate picks into a searchable grid tagged with Reel Codes (#01, #12, #45) so followers find links instantly.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Fashion Creators', 'Tech Reviewers', 'Home Decor', 'Affiliate Marketers'],
    benefits: [
      {
        title: 'Instant Reel Code (#12) Search',
        description:
          'Say "Search #12 in my bio" in your video and take viewers straight to the exact product card with zero DM automation fees.',
      },
      {
        title: 'Works With Any Affiliate Network',
        description:
          'Add links from Amazon, Flipkart, Myntra, Meesho, Nykaa, Ajio, or direct brand tracking URLs.',
      },
      {
        title: 'Category Filters & Visual Grid',
        description:
          'Group recommendations by outfits, desk setup, skincare, or budget finds for clean mobile browsing.',
      },
      {
        title: 'Auto-Embed Inside Bio Hub',
        description:
          'Connect your Affiliate Gear card directly inside your main PageBee bio link with one toggle.',
      },
    ],
    steps: [
      {
        title: 'Paste your affiliate links',
        description: 'Add product photos, titles, categories, and outbound affiliate URLs in seconds.',
      },
      {
        title: 'Assign short Reel Codes',
        description: 'Tag each featured item with a memorable code like #12 or #07 to mention in your captions.',
      },
      {
        title: 'Convert viewers automatically',
        description: 'Followers visit your bio, type the code, and click directly through your affiliate link.',
      },
    ],
    faqs: [
      {
        question: 'How does the Reel Code (#12) finder work?',
        answer:
          'Assign a short code such as #12 to any affiliate link or product. When followers enter that code on your PageBee page, the matching item appears immediately.',
      },
      {
        question: 'Can I add Amazon, Meesho, Myntra, and Flipkart links together?',
        answer:
          'Yes. PageBee supports any outbound product or affiliate URL alongside categories and images.',
      },
      {
        question: 'Does PageBee take a share of my affiliate commissions?',
        answer:
          'No. You keep 100% of every affiliate commission earned through your outbound links.',
      },
    ],
  },
  {
    slug: 'membership-passes',
    path: '/tools/membership-passes',
    intent: 'membership_passes',
    badge: 'Passes & QR Check-In',
    h1: 'Digital Membership Passes & QR Check-In System',
    metaTitle: 'Digital Membership Passes & QR Check-In System — PageBee',
    metaDescription:
      'Issue digital membership passes, club cards, and workshop QR entry tickets. Track active members, renewals, and instant check-ins from your phone.',
    keywords:
      'digital membership pass india, qr check in system, gym membership card app, club pass maker online, event entry qr pass',
    summary:
      'Manage gyms, yoga studios, coaching batches, communities, and VIP clubs effortlessly. Issue branded digital passes with unique QR codes, verify check-ins on arrival, and track member status in one place.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Gyms & Fitness', 'Yoga Studios', 'Coaching Centers', 'VIP Clubs'],
    benefits: [
      {
        title: 'Unique QR Pass Per Member',
        description:
          'Each member receives a crisp digital pass displaying plan tier, validity, and scannable QR code.',
      },
      {
        title: 'Fast Front-Desk Check-In',
        description:
          'Verify active status and log attendance in seconds using any smartphone camera — no special hardware needed.',
      },
      {
        title: 'Built-In Pass Holder CRM',
        description:
          'Filter active and expiring pass holders right inside Membership Passes with one-click WhatsApp renewal reminders.',
      },
      {
        title: 'Exportable CSV & Activity Logs',
        description:
          'Download member records anytime for accounting, attendance audits, or broadcast updates.',
      },
    ],
    steps: [
      {
        title: 'Create pass tiers',
        description: 'Define monthly, quarterly, or VIP membership plans with clear pricing and perks.',
      },
      {
        title: 'Issue digital QR passes',
        description: 'Share pass links on WhatsApp when members join or renew.',
      },
      {
        title: 'Scan & manage renewals',
        description: 'Check members in effortlessly and send timely renewal nudges before passes expire.',
      },
    ],
    faqs: [
      {
        question: 'Do I need a dedicated barcode scanner for QR check-ins?',
        answer:
          'No. Any smartphone browser can verify digital passes and log check-ins quickly.',
      },
      {
        question: 'Can I remind members on WhatsApp when a pass is expiring?',
        answer:
          'Yes. Every pass holder appears inside your Recent Activity & Leads tab with one-click WhatsApp follow-up and CSV export.',
      },
      {
        question: 'Can gyms, classes, and private communities all use this?',
        answer:
          'Yes. Membership Passes work for fitness studios, coaching batches, coworking spaces, libraries, and VIP shopping clubs.',
      },
    ],
  },
  {
    slug: 'booking-rate-card',
    path: '/tools/booking-rate-card',
    intent: 'bookings',
    badge: 'Bookings & Freelancer Rates',
    h1: '1:1 Paid Consultation Booking & Digital Rate Card',
    metaTitle: '1:1 Paid Consultation Booking & Digital Rate Card — PageBee',
    metaDescription:
      'Launch a 1:1 consultation booking calendar, salon appointment link, and clean digital rate card or media kit with direct UPI payments and zero commission.',
    keywords:
      '1 on 1 consultation booking link india, creator media kit rate card, paid call booking topmate alternative, salon appointment booking free, freelancer price list maker',
    summary:
      'Monetize your expertise and showcase clear pricing. Offer 1:1 strategy calls, coaching sessions, or salon appointments alongside a crisp digital rate card and brand collaboration media kit.',
    ctaLabel: 'Create Free Now',
    audienceTags: ['Consultants', 'Creators & UGC', 'Photographers', 'Salons & Tutors'],
    benefits: [
      {
        title: 'Clear Digital Rate Card & Packages',
        description:
          'Present Reels, UGC, design, consulting, or salon service tiers in a sleek mobile-friendly menu instead of heavy PDFs.',
      },
      {
        title: '1:1 Slot Bookings & Leads',
        description:
          'Let clients request or book consultation slots with contact details captured automatically in your CRM.',
      },
      {
        title: 'Direct Payments & Zero Commission',
        description:
          'Collect session fees via UPI or Razorpay and keep your margins without marketplace cuts.',
      },
      {
        title: 'WhatsApp Follow-Up in One Click',
        description:
          'Confirm appointments, share meeting links, and manage reschedules straight from your Bookings manager.',
      },
    ],
    steps: [
      {
        title: 'Publish your services & rates',
        description: 'Add session durations, deliverables, transparent pricing, and availability preferences.',
      },
      {
        title: 'Share in bio or client DMs',
        description: 'Send one professional PageBee URL instead of typing rates repeatedly in chats.',
      },
      {
        title: 'Confirm & manage bookings',
        description: 'Track requests inside your dashboard CRM and confirm instantly via WhatsApp.',
      },
    ],
    faqs: [
      {
        question: 'Can creators share a media kit rate card alongside consultation bookings?',
        answer:
          'Yes. Combine the Rate Card and Bookings modules on one unified PageBee page or run either standalone.',
      },
      {
        question: 'Is there a platform commission on consultation bookings?',
        answer:
          'No. PageBee charges 0% commission on bookings and direct UPI payments.',
      },
      {
        question: 'Can salons, doctors, and tutors also use this for appointments?',
        answer:
          'Yes. Service businesses use the same booking flow for haircut slots, trial classes, clinic visits, and 1:1 coaching calls.',
      },
    ],
  },
];

export const SEO_TOOLS_MAP: Record<string, SeoToolPageConfig> = SEO_TOOLS_CATALOG.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<string, SeoToolPageConfig>,
);

export function getSeoToolBySlug(slug?: string | null): SeoToolPageConfig | null {
  if (!slug) return null;
  const clean = String(slug).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  return SEO_TOOLS_MAP[clean] || null;
}

export function extractToolSlugFromPath(pathname?: string | null): string | null {
  if (!pathname) return null;
  const clean = String(pathname).toLowerCase().replace(/\/+$/, '');
  if (!clean.startsWith('/tools/')) return null;
  const parts = clean.split('/').filter(Boolean);
  if (parts.length !== 2 || parts[0] !== 'tools') return null;
  return getSeoToolBySlug(parts[1]) ? parts[1] : null;
}
