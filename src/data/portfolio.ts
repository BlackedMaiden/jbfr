export interface ProjectImage {
  src: string;
  alt: string;
  caption: string;
  description?: string;
}

export interface ProjectSection {
  title: string;
  subtitle: string;
  items: ProjectImage[];
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  discipline: string;
  cardDesc: string;
  badge?: string;
  year: string;
  liveUrl?: string;
  liveLabel?: string;
  availabilityNote?: string;
  matColor: string;
  logo: string;
  logoBg: string;
  summary: string;
  valueProp: string;
  footnote?: string;
  credits: Array<{ name: string; role: string }>;
  cover: string;
  coverPosition?: string;
  images: ProjectImage[];
  sections?: ProjectSection[];
}

export const ASSET_VERSION = '5';

export const SITE_CONFIG = {
  brandMark: 'jbfr',
  fullName: 'John Bryan F. Racoma, NCB',
  location: 'Naga City, Cebu',
  tagline: 'sacré bleu',
  phone: '+63 976 125 4236',
  phoneHref: 'tel:+639761254236',
  email: 'johnbryanracoma@gmail.com',
  socials: [
    { label: 'Facebook', href: 'https://www.facebook.com/john.bryan.fanilag.racoma/' },
    { label: 'Instagram', href: 'https://www.instagram.com/blckmaidn/' },
    { label: 'GitHub', href: 'https://github.com/BlackedMaiden' },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/john-bryan-racoma-099244364/',
    },
  ],
};

export const ABOUT_CV = {
  statementLead: 'Accountant by training,',
  statementMid: 'builder by habit',
  summary:
    'I am a BS Accountancy student at the University of San Carlos. Alongside financial statements and audit work, I build tools with Google Apps Script, AI workflows, and custom web and retail software. Most of my work comes from taking repetitive processes, automating the tedious parts, and keeping the numbers accurate under heavy volume.',
  pillars: [
    {
      title: 'Accountancy & Audit',
      items: [
        'Financial Statement Preparation',
        'BIR Tax Schedules',
        'On-Site Audit Fieldwork',
        'Double-Entry Bookkeeping',
        'MS Excel',
      ],
    },
    {
      title: 'Systems & Automation',
      items: [
        'React & TypeScript',
        'Google Apps Script',
        'AI Workflow Automation',
        'E-Commerce & Retail ERP',
      ],
    },
  ],
  experience: [
    {
      role: 'Logistics Co-Head',
      org: 'USC Student Training Program (STP)',
      period: 'Aug — Dec 2026',
      summary:
        'Lead an 8-student operations team managing application document compliance, and built Google Apps Script and AI workflows that process up to 692 documents a week.',
    },
    {
      role: 'Tax & Audit Intern',
      org: 'Mora, Sanchez, Meñoza and Associates',
      period: 'Aug — Oct 2026',
      summary:
        'Worked on tax and audit engagements, including on-site client fieldwork and preparing BIR schedules for client tax audits.',
    },
    {
      role: 'Logistics Committee',
      org: '10th Accountancy and Business Convention',
      period: '2026',
      summary:
        'Handled venue logistics and scheduling for the 10th Accountancy and Business Convention.',
    },
    {
      role: 'Accounting Intern',
      org: 'Azzela Properties & Development Corporation',
      period: '2022',
      summary:
        'Assisted with financial record-keeping, document filing, and accounting data entry.',
    },
  ],
  education: [
    {
      degree: 'Bachelor of Science in Accountancy',
      school: 'University of San Carlos',
      period: '2023 — Present',
      note: 'Consistent Dean’s Lister · City of Naga Scholar, Batch 10',
    },
    {
      degree: 'Senior High School',
      school: "Saint Cecilia's College — Cebu",
      period: '2021 — 2023',
      note: 'School Valedictorian (June 2023) · Consistent Honor Student',
    },
  ],
  certifications: [
    {
      title: 'National Certified Bookkeeper (NCB)',
      issuer: 'Accounting Certification and Training Institute, Inc. (ACTI)',
      date: 'Certified',
    },
    {
      title: 'SMART SHEETS: Excel in Business Workshop',
      issuer: 'USC School of Business and Economics',
      date: 'Jan 2026',
    },
    {
      title: 'Cybersecurity & Business Continuity Management (BCMS)',
      issuer: 'Deloitte Academy WorldImpact',
      date: '2025',
    },
    {
      title: 'Generative AI Masterclass',
      issuer: 'Deloitte Academy WorldImpact',
      date: 'May 2025',
    },
  ],
  faqs: [
    {
      id: 'work',
      title: 'What kind of work do you take on?',
      description:
        "I build websites, e-commerce stores, booking platforms, and retail POS tools, along with Google Apps Script and AI automations that take over repetitive document or spreadsheet work. I also take on bookkeeping and accounting projects.\n\nI can also do other stuff, like creating a website dedicated to a loved one or your own e-portfolio. Basically, if something can be built, there's a good chance I can make it (not video games, my knowledge in that world stops at using Blender for 3D stuff).",
    },
    {
      id: 'timeline',
      title: 'How long does a typical project take?',
      description:
        "Reskins take about a week, and custom websites or larger systems take around two weeks. I admit that I utilize AI tools in my work, I'm not a programmer, I just learnt python during SHS and that's the extent of my coding knowledge. Therefore, I utilize token resets hehe.",
    },
    {
      id: 'remote',
      title: 'Are you open to remote or international clients?',
      description:
        'Yes. I am based in Cebu, Philippines (PHT), and I work remotely with clients across the country or overseas, including US clients like Col Paints.',
    },
    {
      id: 'process',
      title: 'How do we get started and how do payments work?',
      description:
        'Message me through email, phone, or any of my socials below with what you have in mind, plus any reference sites or inspirations you like. I will build a free preview first, and you only pay in full through GCash once you are happy with how it looks.',
    },
    {
      id: 'why-accounting-code',
      title: 'Why does an accountancy student build websites and software?',
      description:
        'It started when I got tired of doing repetitive spreadsheet and document checks by hand for school orgs, so I began automating them. Somewhere along the way I realized building working software for real businesses was a lot more fun, and it helps pay for college.',
    },
  ],
  availability:
    'Open for freelance web systems, workflow automation & accounting projects',
};

export const PROJECTS: Project[] = [
  {
    id: 'sbe-store',
    slug: 'sbe-store',
    title: 'USC SBE Store',
    discipline: 'E-Commerce, Creative Direction',
    cardDesc: 'Official student merch storefront and order admin for USC SBE.',
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://sbe-store.vercel.app/',
    matColor: '#eef0f6',
    logo: '/logos/sbe-store.svg',
    logoBg: '#080808',
    summary:
      'Online merch store and operations dashboard for the University of San Carlos School of Business and Economics. Customers browse a 3D collection carousel, inspect garments from six angles, and check out for campus pickup. Behind it, an admin portal handles live stock, order fulfillment, and sales and profit tracking.',
    valueProp:
      'If you sell merch, apparel, or seasonal drops, you get a storefront that lets buyers see every detail before ordering and check out without messaging back and forth. Your team manages stock, verifies GCash or GoTyme payments, exports order sheets, and tracks profit from one admin dashboard instead of piecing everything together in Google Forms and spreadsheets.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Design & Full-Stack Development' },
      { name: 'USC SBE Student Council', role: 'Client & Merchandising' },
      { name: 'Storefront + Admin Portal', role: 'Architecture' },
    ],
    cover: '/projects/sbe-store/01.webp',
    images: [
      {
        src: '/projects/sbe-store/01.webp',
        alt: 'USC SBE Store — BLACK RYU 3D Collection Carousel',
        caption: 'BLACK RYU! — 3D Collection Carousel',
      },
      {
        src: '/projects/sbe-store/04.webp',
        alt: 'USC SBE Store — SBE Jersey Detail & Customization Modal',
        caption: 'SBE Jersey — Multi-Angle Detail & Customization',
      },
      {
        src: '/projects/sbe-store/05.webp',
        alt: 'USC SBE Store — USC Lanyard Colorway Selector',
        caption: 'USC Lanyard — Accessories & Colorways',
      },
      {
        src: '/projects/sbe-store/02.webp',
        alt: 'USC SBE Store — All Merch Catalog View',
        caption: 'All Merch — Filtering & Inventory Grid',
      },
      {
        src: '/projects/sbe-store/03.webp',
        alt: 'USC SBE Store — Navigation & Enquiries Overlay',
        caption: 'Editorial Navigation & Audio Toggle',
      },
    ],
    sections: [
      {
        title: 'Admin Portal',
        subtitle:
          'Order Fulfillment, Inventory & Treasury Operations (Figures Redacted)',
        items: [
          {
            src: '/projects/sbe-store/admin-01.webp',
            alt: 'USC SBE Store Admin Portal — Sales & Profit Analytics',
            caption: 'Analytics Overview',
            description:
              'Gross revenue, net profit, order counts, and per-SKU margins across the store, with private figures blurred.',
          },
          {
            src: '/projects/sbe-store/admin-02.webp',
            alt: 'USC SBE Store Admin Portal — Orders & Verification Queue',
            caption: 'Orders & Payment Verification',
            description:
              'Order queue with GoTyme and GCash reference verification, status filtering, and cut-sheet exports (student details blurred).',
          },
          {
            src: '/projects/sbe-store/admin-03.webp',
            alt: 'USC SBE Store Admin Portal — Catalog Management',
            caption: 'Catalog & Live Visibility',
            description:
              'Live inventory controls for product photos, editions, promos, and open or offline stock states.',
          },
          {
            src: '/projects/sbe-store/admin-04.webp',
            alt: 'USC SBE Store Admin Portal — Storefront & Campaign Settings',
            caption: 'Storefront & Campaign Settings',
            description:
              'Pause storefront controls, active campaign metadata, payment accounts, and automated order email templates.',
          },
        ],
      },
    ],
  },
  {
    id: 'col-paints',
    slug: 'col-paints',
    title: 'Col Paints',
    discipline: 'Editorial Web, Visual Identity',
    cardDesc: 'Digital painting catalog with brushwork zoom and collector inquiries.',
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://col-paints.vercel.app/',
    matColor: '#f3f1ec',
    logo: '/logos/col-paints.svg',
    logoBg: '#141210',
    summary:
      'Digital catalog for original paintings by Col. Neil J. Patterson. Built with a circular zoom loupe for brushwork details, a 2012 to 2026 progress viewer for long-running pieces, USD and PHP pricing, and direct collector inquiries.',
    valueProp:
      'For artists, studios, and bespoke brands whose work loses impact in a compressed social media feed, you get a quiet digital catalog built around high-resolution inspection. Visitors can study fine textures up close, follow the story behind each piece, switch currencies automatically, and reach out directly when they are ready to inquire.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Design & Development' },
      { name: 'Chelsea Nicole La Viña', role: 'Collaborator' },
      { name: 'Col. Neil J. Patterson', role: 'Original Paintings & Artist' },
      { name: 'Editorial Web & Lightbox', role: 'Interaction' },
    ],
    cover: '/projects/col-paints/01.webp',
    images: [
      {
        src: '/projects/col-paints/01.webp',
        alt: 'Col Paints — In Vino Veritas Hero',
        caption: 'In Vino Veritas — Framed Centerpiece',
      },
      {
        src: '/projects/col-paints/02.webp',
        alt: 'Col Paints — Currently Available Works Grid',
        caption: 'Currently Available — Dual USD/PHP Pricing',
      },
      {
        src: '/projects/col-paints/03.webp',
        alt: 'Col Paints — Original Paintings Catalogue',
        caption: 'Original Collection — Full Catalogue Grid',
      },
      {
        src: '/projects/col-paints/04.webp',
        alt: 'Col Paints — In the Studio Four-Phase Craftsmanship',
        caption: 'In the Studio — Four-Phase Craftsmanship',
      },
      {
        src: '/projects/col-paints/08.webp',
        alt: 'Col Paints — In Vino Veritas 2012–2026 Study Progression',
        caption: 'In Vino Veritas — 2012–2026 Study Progression',
      },
      {
        src: '/projects/col-paints/09.webp',
        alt: 'Col Paints — Viva Las Vegas Editions & Collector Details',
        caption: 'Viva Las Vegas — Editions & Collector Details',
      },
      {
        src: '/projects/col-paints/05.webp',
        alt: 'Col Paints — Artist Biography & Portrait',
        caption: 'Artist Statement & Studio Portrait',
      },
      {
        src: '/projects/col-paints/06.webp',
        alt: 'Col Paints — Satisfied Collectors & Private Collections',
        caption: 'Satisfied Collectors — Private Residences & Collections',
      },
      {
        src: '/projects/col-paints/07.webp',
        alt: 'Col Paints — Acquire & Private Collector List',
        caption: 'Acquire & Collector Inquiries',
      },
    ],
  },
  {
    id: 'crosscourt',
    slug: 'crosscourt',
    title: 'CROSSCOURT',
    discipline: 'Booking Platform, CMS & Cashier',
    cardDesc: 'Three-portal pickleball court booking, CMS, and cashier desk.',
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://crosscourtpickleball-tanjay.vercel.app/',
    matColor: '#f3f3ec',
    logo: '/logos/crosscourt.svg',
    logoBg: '#0a1c14',
    summary:
      'Three-portal platform for CROSSCOURT, an outdoor pickleball facility in Tanjay City. Players book morning, afternoon, or night slots across three courts or inquire about private events. Managers control reservations, court locks, and hourly rates in the CMS, while the front-desk cashier handles check-ins, walk-ins, GCash verification, and paddle rentals.',
    valueProp:
      'If you run a court, studio, or space rented by the hour, you get a booking site connected straight to your front desk. Guests pick open time slots and submit payment proofs on their own, while your staff checks walk-ins, adjusts hourly rates, locks slots, and tracks daily collections from a live timeline without double-booking.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Design & Full-Stack Engineering' },
      { name: 'Rica Ann San Jose', role: 'Client' },
      { name: 'CROSSCOURT Tanjay', role: 'Outdoor Recreational Services' },
      { name: 'Storefront · CMS · Cashier', role: 'Three-Portal Architecture' },
    ],
    cover: '/projects/crosscourt/cover.webp',
    coverPosition: 'center center',
    images: [
      {
        src: '/projects/crosscourt/cover.webp',
        alt: 'CROSSCOURT — Outdoor Pickleball Hero',
        caption: 'Landing Hero — Tanjay City Outdoor Courts',
      },
      {
        src: '/projects/crosscourt/02-booking.webp',
        alt: 'CROSSCOURT — Interactive Court Schedule & Reservation Summary',
        caption: 'Interactive Court Ledger & Multi-Hour Booking',
      },
      {
        src: '/projects/crosscourt/03-rates.webp',
        alt: 'CROSSCOURT — Morning, Afternoon & Night Court Rates',
        caption: 'Dynamic Tiered Court Rates (₱150–₱250/hr)',
      },
      {
        src: '/projects/crosscourt/04-details.webp',
        alt: 'CROSSCOURT — Court Rules, Etiquette & Venue Location',
        caption: 'Court Rules, Etiquette & Venue Location',
      },
    ],
    sections: [
      {
        title: 'CMS & Cashier Portals',
        subtitle:
          'Reservation Approvals, Dynamic Pricing & Live 3-Court Timeline (Player Info Redacted)',
        items: [
          {
            src: '/projects/crosscourt/05-cms-reservations.webp',
            alt: 'CROSSCOURT CMS — Reservations Dashboard',
            caption: 'CMS · Reservations & Revenue Ledger',
            description:
              'Daily revenue totals, pending booking queue, court and status filters, GCash payment proof checks, and CSV export.',
          },
          {
            src: '/projects/crosscourt/06-cashier-timeline.webp',
            alt: 'CROSSCOURT Cashier — Live 3-Court Timeline',
            caption: 'Cashier Desk · Live 3-Court Timeline',
            description:
              'Hour-by-hour grid across Courts 1 to 3 showing check-ins, walk-ins, unpaid holds, and open slots.',
          },
        ],
      },
    ],
  },
  {
    id: 'hoot-pos',
    slug: 'hoot-pos',
    title: 'Hoot POS',
    discipline: 'Product Design, Retail & BIR ERP',
    cardDesc: 'Offline-first retail POS, inventory, and BIR tax ERP.',
    badge: 'Windows & Android',
    year: '2026',
    liveUrl:
      'https://drive.google.com/drive/folders/1Ypx6de7m7t0sM-QXkCA4959A5f2aS45c',
    liveLabel: 'Try 30-Day Free Trial',
    availabilityNote: '30-Day Free Trial · Offline-First',
    matColor: '#eff2f9',
    logo: '/logos/hoot-pos.webp',
    logoBg: '#ffffff',
    summary:
      'Offline-first point-of-sale and double-entry retail ERP built for Philippine businesses on Windows and Android. Covers retail, F&B, rentals, e-load, multi-unit inventory, BIR tax forms, financial statements, and full bookkeeping, with a 30-day free trial.',
    valueProp:
      'Built for shops and small businesses that need a register that keeps working even when the internet drops. Every sale updates your stock counts, customer credit balances, double-entry journals, and financial statements on the spot, so you spend less time reconciling notebooks and stay ready for quarterly BIR filings.',
    footnote:
      'Note: Hoot POS is intended for internal monitoring and bookkeeping reference only, and is not yet BIR accredited.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Product Design & Engineering' },
      { name: 'Chelsea Nicole La Viña', role: 'Collaborator' },
      { name: 'Electron, Capacitor, SQLite', role: 'Windows & Android' },
      { name: 'React, TypeScript, Supabase', role: 'Full-Stack Architecture' },
    ],
    cover: '/projects/hoot-pos/cover.webp',
    coverPosition: 'center center',
    images: [
      {
        src: '/projects/hoot-pos/cover.webp',
        alt: 'Hoot POS — Brand Mark',
        caption: 'Hoot POS — Offline-First Retail & BIR ERP',
        description:
          'Offline-first point-of-sale and 62-account double-entry ERP built for Philippine businesses on Windows and Android.',
      },
      {
        src: '/projects/hoot-pos/01-register.webp',
        alt: 'Hoot POS — Register (Sell faster. Online or offline.)',
        caption: 'Register — Online or Offline Checkout',
        description:
          'Ring up retail, cafe, salon, and rental orders with pack pricing, auto promos, held baskets, and instant receipts.',
      },
      {
        src: '/projects/hoot-pos/02-credit.webp',
        alt: 'Hoot POS — Customer Credit (Track customer credit without notebooks.)',
        caption: 'Customer Credit — Utang & Receivables Ledger',
        description:
          'Set per-customer credit limits, spot overdue balances instantly, and record cash, GCash, Maya, or partial payments cleanly.',
      },
      {
        src: '/projects/hoot-pos/03-inventory.webp',
        alt: 'Hoot POS — Inventory & Stock Items (Track every piece, pack, and bulk sack.)',
        caption: 'Inventory — Pieces, Packs & Bulk Sacks',
        description:
          'Perpetual inventory valuation with strip-and-sack splitting, moving average cost, barcode labels, and low-stock reorder alerts.',
      },
      {
        src: '/projects/hoot-pos/04-journal.webp',
        alt: 'Hoot POS — General Journal (Every sale books itself automatically.)',
        caption: 'General Journal — Automated Double-Entry',
        description:
          'Balanced debit-and-credit journal vouchers with plain-English explanations generated automatically from every store transaction.',
      },
      {
        src: '/projects/hoot-pos/05-statements.webp',
        alt: 'Hoot POS — Financial Statements (Live Profit & Loss. Zero spreadsheets.)',
        caption: 'Financial Statements — Live PFRS Reports',
        description:
          'Every sale, cost of goods, and expense updates your Income Statement, Balance Sheet, Cash Flow, and Trial Balance automatically.',
      },
      {
        src: '/projects/hoot-pos/06-tax.webp',
        alt: 'Hoot POS — Tax & BIR Compliance (Stay tax-ready every single quarter.)',
        caption: 'Tax & BIR Compliance — Quarterly Working Papers',
        description:
          'Automated ₱3M VAT threshold monitoring, filing deadline alerts, and printable working papers for Forms 2550Q, 2307, 1601-C, and 1604.',
      },
    ],
  },
];
