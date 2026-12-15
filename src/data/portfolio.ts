export interface ProjectImage {
  src: string;
  alt: string;
  caption: string;
  description?: string;
}

export interface ProjectSection {
  title: string;
  subtitle: string;
  layout?: 'annotated' | 'compact';
  featuredFirst?: boolean;
  items: ProjectImage[];
}

export interface ProjectHighlight {
  value: string;
  label: string;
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
  highlights?: ProjectHighlight[];
  sectionTabs?: boolean;
  cover: string;
  coverPosition?: string;
  images: ProjectImage[];
  sections?: ProjectSection[];
}

export const SITE_CONFIG = {
  brandMark: 'jbfr',
  fullName: 'John Bryan F. Racoma, NCB',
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
  highlights: [
    { value: 'NCB', label: 'National Certified Bookkeeper' },
    { value: '692 / wk', label: 'Automated STP document throughput' },
    { value: '4 Systems', label: 'Shipped live web, commerce & ERP' },
    { value: 'Dean’s List', label: 'Consistent · Batch 10 Naga Scholar' },
  ],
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
  availability:
    'Open for freelance web systems, workflow automation & accounting projects',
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
              'Store-wide gross revenue, net profit, order volume, and per-SKU margin tracking with private figures blurred.',
          },
          {
            src: '/projects/sbe-store/admin-02.webp',
            alt: 'USC SBE Store Admin Portal — Catalog Management',
            caption: 'Catalog & Live Visibility',
            description:
              'Real-time merch inventory controls, photo galleries, editions, promo toggles, and open/offline stock states.',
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
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://col-paints.vercel.app/',
    matColor: '#f3f1ec',
    logo: '/logos/col-paints.svg',
    logoBg: '#141210',
    summary:
      'A quiet, gallery-grade digital monograph for original paintings by Col. Neil J. Patterson. Built around warm parchment surfaces, circular detail-loupe magnification, multi-year study progression viewers (2012–2026), dual USD/PHP pricing, and direct collector acquisition flows.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Design & Development' },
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
        alt: 'Col Paints — Satisfied Collectors & Private Collections',
        caption: 'Satisfied Collectors — Private Residences & Collections',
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
    id: 'crosscourt',
    slug: 'crosscourt',
    title: 'CROSSCOURT',
    discipline: 'Booking Platform, CMS & Cashier',
    badge: 'Live Site',
    year: '2026',
    liveUrl: 'https://crosscourtpickleball-tanjay.vercel.app/',
    matColor: '#f3f3ec',
    logo: '/logos/crosscourt.svg',
    logoBg: '#0a1c14',
    summary:
      'A three-portal outdoor pickleball facility platform built for CROSSCOURT in Tanjay City. Combines a refined customer booking storefront (morning, afternoon, and night tier pricing across three courts plus private event inquiries) with a manager CMS for reservations, court locks, and dynamic rates, and a live front-desk Cashier portal for check-ins, walk-ins, GCash proof verification, and paddle rental POS.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Design & Full-Stack Engineering' },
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
        title: 'CMS Portal',
        subtitle:
          'Reservation Approvals, Dynamic Pricing & Court Controls (Player Info Redacted)',
        items: [
          {
            src: '/projects/crosscourt/05-cms-reservations.webp',
            alt: 'CROSSCOURT CMS — Reservations Dashboard',
            caption: 'Reservations & Revenue Ledger',
            description:
              'Daily revenue KPIs, pending booking review queue, court/status filters, GCash payment proof inspection, and CSV export.',
          },
          {
            src: '/projects/crosscourt/06-cms-rates.webp',
            alt: 'CROSSCOURT CMS — Rates & Products Management',
            caption: 'Rates, Court Locks & POS Catalog',
            description:
              'Configure morning/afternoon/night hourly rates, trigger maintenance court closures, and manage rental/merch POS items.',
          },
        ],
      },
      {
        title: 'Cashier Desk',
        subtitle:
          'Live Court Timeline, Check-Ins & Front-Desk Collection (Player Info Redacted)',
        items: [
          {
            src: '/projects/crosscourt/07-cashier-manifest.webp',
            alt: 'CROSSCOURT Cashier — Daily Player Manifest',
            caption: 'Master Daily Player Manifest',
            description:
              'Real-time daily schedule check-in queue with one-tap GCash proof verification, walk-in creation, and cash collection.',
          },
          {
            src: '/projects/crosscourt/08-cashier-timeline.webp',
            alt: 'CROSSCOURT Cashier — Live 3-Court Timeline',
            caption: 'Live 3-Court Timeline Grid',
            description:
              'Hour-by-hour occupancy timeline across Courts 1–3 highlighting active NOW slots, unpaid holds, and open slots.',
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
    badge: 'Windows & Android',
    year: '2026',
    liveUrl:
      'https://drive.google.com/drive/folders/1Ypx6de7m7t0sM-QXkCA4959A5f2aS45c',
    liveLabel: 'Try 30-Day Free Trial',
    availabilityNote: 'Windows (.exe) & Android (.apk) · 30-Day Free Trial · Offline-First',
    matColor: '#eff2f9',
    logo: '/logos/hoot-pos.webp',
    logoBg: '#ffffff',
    summary:
      'An offline-first point-of-sale register and full double-entry retail ERP engineered for Philippine businesses. Unifies retail, F&B, rentals, e-load, multi-unit inventory, BIR tax readiness, financial statements, and complete bookkeeping across Windows and Android—available with a 30-day free trial.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Product Design & Engineering' },
      { name: 'Electron, Capacitor, SQLite', role: 'Windows & Android' },
      { name: 'React, TypeScript, Supabase', role: 'Full-Stack Architecture' },
    ],
    highlights: [
      { value: '30 Modules', label: 'Retail, F&B, Rentals & E-Load' },
      { value: '62-Account GL', label: 'Live double-entry bookkeeping' },
      { value: 'BIR Ready', label: '2550Q, 2307, 1601-C & 1701' },
      { value: 'Offline-First', label: 'Windows .exe & Android .apk' },
    ],
    sectionTabs: true,
    cover: '/projects/hoot-pos/cover.webp',
    coverPosition: 'center center',
    images: [
      {
        src: '/projects/hoot-pos/cover.webp',
        alt: 'Hoot POS — Brand Mark',
        caption: 'Hoot POS — Offline-First Retail & BIR ERP',
        description:
          'Offline-first point-of-sale register and full 62-account double-entry ERP engineered for Philippine businesses on Windows and Android.',
      },
    ],
    sections: [
      {
        title: 'Operations',
        subtitle:
          'Front-of-House Checkout, Shifts, Credit, E-Load, F&B & Rentals',
        featuredFirst: true,
        items: [
          {
            src: '/projects/hoot-pos/01-pos-register.webp',
            alt: 'Hoot POS — Register',
            caption: 'Register',
            description:
              'High-speed checkout supporting retail items, F&B menu dishes, and services with multi-pack/weight variants, barcode scan, held tickets, promos, and split payments.',
          },
          {
            src: '/projects/hoot-pos/02-cash-shift.webp',
            alt: 'Hoot POS — Cash Shift',
            caption: 'Cash Shift',
            description:
              'Shift opening and closing drawer control with denomination-by-denomination bill/coin counting, cash-in/safe drops, and mid-shift X-reading.',
          },
          {
            src: '/projects/hoot-pos/03-customer-credit.webp',
            alt: 'Hoot POS — Customer Credit (Utang)',
            caption: 'Customer Credit (Utang)',
            description:
              'Tracks customer credit balances, credit limits, overdue day badges, partial settlements, and running payment histories.',
          },
          {
            src: '/projects/hoot-pos/04-eload-wallet.webp',
            alt: 'Hoot POS — E-Load & Wallet',
            caption: 'E-Load & Wallet',
            description:
              'Manages prepaid telco load sales and GCash/Maya cash-in/cash-out wallet float with automatic service fee and commission logging.',
          },
          {
            src: '/projects/hoot-pos/05-tables.webp',
            alt: 'Hoot POS — Tables & Seating',
            caption: 'Tables',
            description:
              'Live floor-plan table occupancy management with seat capacities, active dine-in tabs, and printable table QR code menus.',
          },
          {
            src: '/projects/hoot-pos/06-kitchen-kds.webp',
            alt: 'Hoot POS — Kitchen Display System',
            caption: 'Kitchen (KDS)',
            description:
              'Station-filtered Kitchen Display System (Hot Kitchen, Espresso & Bar, Pastry) tracking pending, cooking, and ready order tickets in real time.',
          },
          {
            src: '/projects/hoot-pos/07-rentals.webp',
            alt: 'Hoot POS — Rentals & Fleet',
            caption: 'Rentals',
            description:
              'Equipment and fleet rental ledger tracking active units out, security deposits held, return schedules, and overdue fees.',
          },
        ],
      },
      {
        title: 'Management',
        subtitle:
          'Multi-Unit Inventory, Cost Valuation, Directory & Store Calendar',
        items: [
          {
            src: '/projects/hoot-pos/08-inv-items.webp',
            alt: 'Hoot POS — Inventory: Stock Items',
            caption: 'Inventory · Stock Items',
            description:
              'Central SKU catalog with average cost, selling price, low-stock alerts, barcode label printing, Excel import/export, and raw materials/recipes.',
          },
          {
            src: '/projects/hoot-pos/09-inv-valuation.webp',
            alt: 'Hoot POS — Inventory: Stock Value',
            caption: 'Inventory · Stock Value',
            description:
              'Real-time inventory valuation comparing stock value at cost, projected retail value, expected gross profit, and markup percentage.',
          },
          {
            src: '/projects/hoot-pos/10-inv-stock-in.webp',
            alt: 'Hoot POS — Inventory: Stock In & Restock',
            caption: 'Inventory · Stock In / Restock',
            description:
              'Supplier purchase orders, delivery receiving workflows, and unpaid supplier credit invoice tracking.',
          },
          {
            src: '/projects/hoot-pos/11-inv-count.webp',
            alt: 'Hoot POS — Inventory: Stock Count',
            caption: 'Inventory · Stock Count',
            description:
              'Physical cycle-count worksheet reconciling system-on-hand quantities against actual shelf counts to catch shrinkage.',
          },
          {
            src: '/projects/hoot-pos/12-dir-customers.webp',
            alt: 'Hoot POS — Directory: Customers',
            caption: 'Directory · Customers',
            description:
              'Customer CRM profiles tracking loyalty points, prepaid wallet balances, credit limits, and lifetime purchase history.',
          },
          {
            src: '/projects/hoot-pos/13-dir-suppliers.webp',
            alt: 'Hoot POS — Directory: Suppliers',
            caption: 'Directory · Suppliers',
            description:
              'Commercial vendor directory storing TINs, payment terms, purchase order counts, and outstanding accounts payable balances.',
          },
          {
            src: '/projects/hoot-pos/14-dir-staff.webp',
            alt: 'Hoot POS — Directory: Staff & Cashiers',
            caption: 'Directory · Staff',
            description:
              'Operator accounts for owners, managers, and cashiers with base pay rates, statutory coverage, and role-based PIN locks.',
          },
          {
            src: '/projects/hoot-pos/15-calendar.webp',
            alt: 'Hoot POS — Calendar',
            caption: 'Calendar',
            description:
              'Monthly store schedule surfacing BIR tax filing deadlines, unpaid supplier PO due dates, table reservations, and daily notes.',
          },
        ],
      },
      {
        title: 'Finance & BIR',
        subtitle:
          'Financial Overview, Statements, BIR Tax Compliance, Sales & Double-Entry Bookkeeping',
        items: [
          {
            src: '/projects/hoot-pos/16-rep-overview.webp',
            alt: 'Hoot POS — Reports: Overview',
            caption: 'Reports · Financial Health Overview',
            description:
              'Executive financial health dashboard tracking gross revenue, net profit, available cash, Profit-to-Cash Bridge, and BIR readiness score.',
          },
          {
            src: '/projects/hoot-pos/19-acc-statements.webp',
            alt: 'Hoot POS — Statements & Tax: Financial Statements',
            caption: 'Statements & Tax · Financial Statements',
            description:
              'Auto-generated Income Statement (P&L), Balance Sheet, Cash Flow Statement, and Trial Balance updated live from POS transactions.',
          },
          {
            src: '/projects/hoot-pos/20-acc-tax.webp',
            alt: 'Hoot POS — Statements & Tax: Tax & Compliance',
            caption: 'Statements & Tax · Tax & Compliance',
            description:
              'Philippine BIR compliance cockpit monitoring 12% VAT registration, ₱3M VAT threshold progress, and Forms 2550Q, 2307, 1601-C, and 1701.',
          },
          {
            src: '/projects/hoot-pos/17-rep-sales.webp',
            alt: 'Hoot POS — Reports: Sales',
            caption: 'Reports · Sales',
            description:
              'Searchable transaction and receipt archive with net completed sales KPIs, average ticket size, reprints, voids, and refunds.',
          },
          {
            src: '/projects/hoot-pos/18-rep-expenses.webp',
            alt: 'Hoot POS — Reports: Expenses',
            caption: 'Reports · Expenses',
            description:
              'Store operating expense, payroll, and cash-advance ledger calculating deductible BIR tax shield impact.',
          },
          {
            src: '/projects/hoot-pos/21-bk-aging.webp',
            alt: 'Hoot POS — Bookkeeping: Aging',
            caption: 'Bookkeeping · Aging',
            description:
              'Accounts Receivable (AR) and Accounts Payable (AP) aging buckets (Current, 30d, 60d, 90d+) with bad debt provisioning.',
          },
          {
            src: '/projects/hoot-pos/22-bk-assets.webp',
            alt: 'Hoot POS — Bookkeeping: Fixed Assets',
            caption: 'Bookkeeping · Fixed Assets',
            description:
              'Capitalized store equipment register tracking acquisition cost, automated accumulated depreciation, and net book value.',
          },
          {
            src: '/projects/hoot-pos/23-bk-ledger.webp',
            alt: 'Hoot POS — Bookkeeping: General Ledger',
            caption: 'Bookkeeping · General Ledger',
            description:
              'Searchable 62-account general ledger displaying opening balances, chronological postings, and running closing balances.',
          },
          {
            src: '/projects/hoot-pos/24-bk-journal.webp',
            alt: 'Hoot POS — Bookkeeping: General Journal',
            caption: 'Bookkeeping · General Journal',
            description:
              'Balanced double-entry journal vouchers across sales, inventory, payroll, and manual adjusting entries.',
          },
          {
            src: '/projects/hoot-pos/25-bk-coa.webp',
            alt: 'Hoot POS — Bookkeeping: Chart of Accounts',
            caption: 'Bookkeeping · Chart of Accounts',
            description:
              'Structured 62-account hierarchy spanning Assets (1000), Liabilities (2000), Equity (3000), Revenue (4000), COGS (5000), and Expenses (6000).',
          },
        ],
      },
      {
        title: 'Settings',
        subtitle:
          'Store Identity, POS Rules, Tax Setup, Multi-Branch Sync & SQLite Maintenance',
        layout: 'compact',
        items: [
          {
            src: '/projects/hoot-pos/26-set-store.webp',
            alt: 'Hoot POS — Settings: Store & Display',
            caption: 'Settings · Store & Display',
            description:
              'Business identity, Simple vs. Advanced ERP view toggle, and modular capability switches (Retail, F&B, Rentals, E-Load).',
          },
          {
            src: '/projects/hoot-pos/27-set-pos.webp',
            alt: 'Hoot POS — Settings: POS, Receipts & Staff',
            caption: 'Settings · POS, Receipts & Staff',
            description:
              'Stock protection rules, manager PINs, thermal printer and receipt customization, loyalty rules, and keyboard shortcuts.',
          },
          {
            src: '/projects/hoot-pos/28-set-tax.webp',
            alt: 'Hoot POS — Settings: Tax & Accounting',
            caption: 'Settings · Tax & Accounting',
            description:
              'VAT/Non-VAT tax regime setup, GL posting rules, linked bank accounts, fiscal period lock, and audit log controls.',
          },
          {
            src: '/projects/hoot-pos/29-set-sync.webp',
            alt: 'Hoot POS — Settings: Sync & Branches',
            caption: 'Settings · Sync & Branches',
            description:
              'Same-store local Wi-Fi synchronization and multi-branch cloud sync configuration.',
          },
          {
            src: '/projects/hoot-pos/30-set-system.webp',
            alt: 'Hoot POS — Settings: Data, License & System',
            caption: 'Settings · Data, License & System',
            description:
              'SQLite database integrity checks, encrypted local backup/restore, 30-day trial & license activation, and demo dataset controls.',
          },
        ],
      },
    ],
  },
];
