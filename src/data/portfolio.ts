export interface ProjectImage {
  src: string;
  alt: string;
  caption: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  discipline: string;
  badge?: string;
  year: string;
  liveUrl?: string;
  liveLabel?: string;
  availabilityNote?: string;
  matColor: string;
  logo: string;
  logoBg: string;
  summary: string;
  credits: Array<{ name: string; role: string }>;
  cover: string;
  images: ProjectImage[];
  adminImages?: ProjectImage[];
}

export const SITE_CONFIG = {
  brandMark: 'jbfr',
  fullName: 'John Bryan F. Racoma',
  location: 'Naga City, Cebu',
  tagline: 'sacré bleu',
  roleLabel: 'BS Accountancy · Automation & Systems',
  phone: '+63 976 125 4236',
  phoneHref: 'tel:+639761254236',
  email: 'johnbryanracoma@gmail.com',
  facebook: 'https://www.facebook.com/john.bryan.fanilag.racoma/',
  copyright: 'jbfr ©2026 · sacré bleu',
};

export const ABOUT_CV = {
  statementLead: 'BS Accountancy student turning',
  statementMid: 'complex workflows into sharp',
  statementEnd: 'systems',
  summary:
    'BS Accountancy student at the University of San Carlos pairing analytical rigor and financial statement preparation with hands-on automation using Google Apps Script, AI tools, and custom web & retail software. Experienced in leading teams and preserving accuracy under high-volume processing demands.',
  skills: [
    'MS Excel',
    'Financial Statement Preparation',
    'Analytical Reasoning',
    'AI Automation',
    'Google Apps Script',
    'React & TypeScript',
    'E-Commerce & POS Systems',
  ],
  experience: [
    {
      role: 'Logistics Co-Head',
      org: 'USC Student Training Program (STP)',
      period: '2026 — Present',
      summary:
        'Oversee application document compliance, lead an 8-student operations team, and engineered Google Apps Script & AI automations processing up to 692 documents per week.',
    },
    {
      role: 'Tax & Audit Intern',
      org: 'Mora, Sanchez, Meñoza and Associates',
      period: '2026',
      summary:
        'Handled tax and audit engagements, conducting on-site client audit fieldwork and preparing BIR schedules to support client tax schedule audits.',
    },
    {
      role: 'Logistics Committee',
      org: '10th Accountancy and Business Convention',
      period: '2026',
      summary:
        'Coordinated operational logistics and scheduling for a large-scale accountancy and business convention.',
    },
    {
      role: 'Accounting Intern',
      org: 'Azzela Properties & Development Corporation',
      period: '2022',
      summary:
        'Supported financial record-keeping, document organization, and accounting encoding workflows.',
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
};

export const PROJECTS: Project[] = [
  {
    id: 'sbe-store',
    slug: 'sbe-store',
    title: 'USC SBE Store',
    discipline: 'E-Commerce, Creative Direction',
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://sbe-store.vercel.app/',
    matColor: '#eef0f6',
    logo: '/logos/sbe-store.svg',
    logoBg: '#080808',
    summary:
      'Designed as an editorial digital flagship and operations suite for the University of San Carlos — School of Business & Economics. Pairs an interactive 3D collection carousel, multi-angle garment customization, and 4-step campus pickup flow with a dedicated Admin Portal for live inventory control, order fulfillment, and sales & profit analytics.',
    credits: [
      { name: 'John Bryan F. Racoma', role: 'Design & Full-Stack Development' },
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
        src: '/projects/sbe-store/03.webp',
        alt: 'USC SBE Store — SBE Jersey 6-Angle Detail Modal',
        caption: 'SBE Jersey — Multi-Angle Detail & Fit',
      },
      {
        src: '/projects/sbe-store/04.webp',
        alt: 'USC SBE Store — SBE Cap Colorway Selector',
        caption: 'SBE Cap — Accessories & Colorways',
      },
      {
        src: '/projects/sbe-store/02.webp',
        alt: 'USC SBE Store — All Merch Catalog View',
        caption: 'All Merch — Filtering & Inventory Grid',
      },
      {
        src: '/projects/sbe-store/05.webp',
        alt: 'USC SBE Store — Studio Bag & 4-Step Checkout',
        caption: 'Studio Bag — 4-Step Campus Pickup',
      },
      {
        src: '/projects/sbe-store/06.webp',
        alt: 'USC SBE Store — Navigation & Enquiries Overlay',
        caption: 'Editorial Navigation & Audio Toggle',
      },
    ],
    adminImages: [
      {
        src: '/projects/sbe-store/admin-01.webp',
        alt: 'USC SBE Store Admin Portal — Sales & Profit Analytics (Redacted)',
        caption: 'Admin Portal — Sales & Profit Analytics (Figures Blurred for Privacy)',
      },
      {
        src: '/projects/sbe-store/admin-02.webp',
        alt: 'USC SBE Store Admin Portal — Catalog & Inventory Management',
        caption: 'Admin Portal — Live Catalog & Visibility Controls',
      },
    ],
  },
  {
    id: 'col-paints',
    slug: 'col-paints',
    title: 'Col Paints',
    discipline: 'Editorial Web, Visual Identity',
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://col-paints.vercel.app/',
    matColor: '#f3f1ec',
    logo: '/logos/col-paints.svg',
    logoBg: '#141210',
    summary:
      'A quiet, gallery-grade digital monograph for original paintings by Col. Neil J. Patterson. Built around warm parchment surfaces, circular detail-loupe magnification, multi-year study progression viewers (2012–2026), dual USD/PHP pricing, and direct collector acquisition flows.',
    credits: [
      { name: 'John Bryan F. Racoma', role: 'Design & Development' },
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
        alt: 'Col Paints — Loupe Zoom & 2012–2026 Progress Lightbox',
        caption: 'Circular Loupe Zoom & Study Progression',
      },
      {
        src: '/projects/col-paints/04.webp',
        alt: 'Col Paints — Behind the Canvas Studio Process',
        caption: 'In the Studio — Four-Phase Craftsmanship',
      },
      {
        src: '/projects/col-paints/05.webp',
        alt: 'Col Paints — Artist Biography & Portrait',
        caption: 'Artist Statement & Studio Portrait',
      },
      {
        src: '/projects/col-paints/06.webp',
        alt: 'Col Paints — Acquire & Private Collector List',
        caption: 'Acquire & Collector Inquiries',
      },
    ],
  },
  {
    id: 'hoot-pos',
    slug: 'hoot-pos',
    title: 'Hoot POS',
    discipline: 'Product Design, Retail Systems',
    badge: 'Windows & Android',
    year: '2026',
    liveUrl:
      'https://drive.google.com/drive/folders/1Ypx6de7m7t0sM-QXkCA4959A5f2aS45c',
    liveLabel: 'Try 30-Day Free Trial ↗',
    availabilityNote: 'Windows & Android · 30-Day Free Trial',
    matColor: '#eff2f9',
    logo: '/logos/hoot-pos.webp',
    logoBg: '#ffffff',
    summary:
      'An offline-first point-of-sale register and back-office ERP engineered for real retail floors. Unifies high-speed barcode checkout, multi-pack inventory control, financial analytics & BIR tax readiness, detailed receipt history, and customer credit (utang) ledgers. Available for Windows & Android with a 30-day free trial.',
    credits: [
      { name: 'John Bryan F. Racoma', role: 'Product Design & Engineering' },
      { name: 'Electron, Capacitor, SQLite', role: 'Desktop & Android' },
      { name: 'React, TypeScript, Supabase', role: 'Stack' },
    ],
    cover: '/projects/hoot-pos/01-register.webp',
    images: [
      {
        src: '/projects/hoot-pos/01-register.webp',
        alt: 'Hoot POS — Main Point of Sale Register',
        caption: 'POS Checkout Register & Split Payments',
      },
      {
        src: '/projects/hoot-pos/02-inventory.webp',
        alt: 'Hoot POS — Multi-Unit Inventory Management',
        caption: 'Inventory & Multi-Pack Stock Control',
      },
      {
        src: '/projects/hoot-pos/03-analytics.webp',
        alt: 'Hoot POS — Financial Health & Sales Analytics',
        caption: 'Sales Statistics & BIR Readiness',
      },
      {
        src: '/projects/hoot-pos/04-transactions.webp',
        alt: 'Hoot POS — Transactions & Receipt Log',
        caption: 'Order Reports & Receipt Archive',
      },
      {
        src: '/projects/hoot-pos/05-credit-ledger.webp',
        alt: 'Hoot POS — Customer Credit Utang Ledger',
        caption: 'Customer Credit (Utang) Account Ledger',
      },
      {
        src: '/projects/hoot-pos/06-settings.webp',
        alt: 'Hoot POS — Store & Display Settings',
        caption: 'Modular Store & Accounting Configuration',
      },
    ],
  },
];
