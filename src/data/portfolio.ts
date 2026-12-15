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
  socials: [
    { label: 'Facebook', href: 'https://www.facebook.com/john.bryan.fanilag.racoma/' },
    { label: 'Instagram', href: 'https://www.instagram.com/blckmaidn/' },
    { label: 'GitHub', href: 'https://github.com/BlackedMaiden' },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/john-bryan-racoma-099244364/',
    },
  ],
  copyright: 'jbfr ©2026 · sacré bleu',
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
      'Online merch store and operations dashboard for the University of San Carlos School of Business and Economics. Customers browse a 3D collection carousel, inspect garments from six angles, and check out for campus pickup. Behind it, an admin portal handles live stock, order fulfillment, and sales and profit tracking.',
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
              'Gross revenue, net profit, order counts, and per-SKU margins across the store, with private figures blurred.',
          },
          {
            src: '/projects/sbe-store/admin-02.webp',
            alt: 'USC SBE Store Admin Portal — Catalog Management',
            caption: 'Catalog & Live Visibility',
            description:
              'Live inventory controls for product photos, editions, promos, and open or offline stock states.',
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
      'Digital catalog for original paintings by Col. Neil J. Patterson. Built with a circular zoom loupe for brushwork details, a 2012 to 2026 progress viewer for long-running pieces, USD and PHP pricing, and direct collector inquiries.',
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
      'Three-portal platform for CROSSCOURT, an outdoor pickleball facility in Tanjay City. Players book morning, afternoon, or night slots across three courts or inquire about private events. Managers control reservations, court locks, and hourly rates in the CMS, while the front-desk cashier handles check-ins, walk-ins, GCash verification, and paddle rentals.',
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
              'Daily revenue totals, pending booking queue, court and status filters, GCash payment proof checks, and CSV export.',
          },
          {
            src: '/projects/crosscourt/06-cms-rates.webp',
            alt: 'CROSSCOURT CMS — Rates & Products Management',
            caption: 'Rates, Court Locks & POS Catalog',
            description:
              'Set morning, afternoon, and night hourly rates, lock courts for maintenance, and manage rental and merch items.',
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
              'Daily check-in list with one-tap GCash proof verification, walk-in bookings, and cash collection.',
          },
          {
            src: '/projects/crosscourt/08-cashier-timeline.webp',
            alt: 'CROSSCOURT Cashier — Live 3-Court Timeline',
            caption: 'Live 3-Court Timeline Grid',
            description:
              'Hour-by-hour grid across Courts 1 to 3 showing active NOW slots, unpaid holds, and open times.',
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
    availabilityNote: '30-Day Free Trial · Offline-First',
    matColor: '#eff2f9',
    logo: '/logos/hoot-pos.webp',
    logoBg: '#ffffff',
    summary:
      'Offline-first point-of-sale and double-entry retail ERP built for Philippine businesses on Windows and Android. Covers retail, F&B, rentals, e-load, multi-unit inventory, BIR tax forms, financial statements, and full bookkeeping, with a 30-day free trial.',
    credits: [
      { name: 'John Bryan F. Racoma, NCB', role: 'Product Design & Engineering' },
      { name: 'Electron, Capacitor, SQLite', role: 'Windows & Android' },
      { name: 'React, TypeScript, Supabase', role: 'Full-Stack Architecture' },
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
          'Offline-first point-of-sale and 62-account double-entry ERP built for Philippine businesses on Windows and Android.',
      },
    ],
    sections: [
      {
        title: 'Operations',
        subtitle:
          'Front-of-House Checkout, Shifts, Credit, E-Load, F&B & Rentals',
        items: [
          {
            src: '/projects/hoot-pos/01-pos-register.webp',
            alt: 'Hoot POS — Register',
            caption: 'Register',
            description:
              'Fast checkout for retail items, F&B dishes, and services with pack and weight variants, barcode scanning, held tickets, promos, and split payments.',
          },
          {
            src: '/projects/hoot-pos/02-cash-shift.webp',
            alt: 'Hoot POS — Cash Shift',
            caption: 'Cash Shift',
            description:
              'Opening and closing drawer counts by bill and coin denomination, cash-ins, safe drops, and mid-shift X-readings.',
          },
          {
            src: '/projects/hoot-pos/03-customer-credit.webp',
            alt: 'Hoot POS — Customer Credit (Utang)',
            caption: 'Customer Credit (Utang)',
            description:
              'Tracks customer credit balances, credit limits, overdue day counts, partial payments, and full settlement history.',
          },
          {
            src: '/projects/hoot-pos/04-eload-wallet.webp',
            alt: 'Hoot POS — E-Load & Wallet',
            caption: 'E-Load & Wallet',
            description:
              'Handles prepaid load sales and GCash or Maya cash-in and cash-out float, logging service fees and commissions automatically.',
          },
          {
            src: '/projects/hoot-pos/05-tables.webp',
            alt: 'Hoot POS — Tables & Seating',
            caption: 'Tables',
            description:
              'Floor-plan table view with seat counts, open dine-in tabs, and printable QR code menus.',
          },
          {
            src: '/projects/hoot-pos/06-kitchen-kds.webp',
            alt: 'Hoot POS — Kitchen Display System',
            caption: 'Kitchen (KDS)',
            description:
              'Live kitchen display split by station (Hot Kitchen, Espresso & Bar, Pastry) to track pending, cooking, and ready tickets.',
          },
          {
            src: '/projects/hoot-pos/07-rentals.webp',
            alt: 'Hoot POS — Rentals & Fleet',
            caption: 'Rentals',
            description:
              'Tracks rented units out on the floor, security deposits held, return dates, and overdue fees.',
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
              'SKU catalog with average cost, selling price, low-stock alerts, barcode labels, Excel import and export, and raw material recipes.',
          },
          {
            src: '/projects/hoot-pos/09-inv-valuation.webp',
            alt: 'Hoot POS — Inventory: Stock Value',
            caption: 'Inventory · Stock Value',
            description:
              'Compares current stock value at cost against expected retail value, gross profit, and markup.',
          },
          {
            src: '/projects/hoot-pos/10-inv-stock-in.webp',
            alt: 'Hoot POS — Inventory: Stock In & Restock',
            caption: 'Inventory · Stock In / Restock',
            description:
              'Manages supplier purchase orders, delivery receiving, and unpaid supplier credit invoices.',
          },
          {
            src: '/projects/hoot-pos/11-inv-count.webp',
            alt: 'Hoot POS — Inventory: Stock Count',
            caption: 'Inventory · Stock Count',
            description:
              'Physical count sheet that compares system stock against shelf counts to spot shrinkage.',
          },
          {
            src: '/projects/hoot-pos/12-dir-customers.webp',
            alt: 'Hoot POS — Directory: Customers',
            caption: 'Directory · Customers',
            description:
              'Customer profiles with loyalty points, prepaid wallet balances, credit limits, and purchase history.',
          },
          {
            src: '/projects/hoot-pos/13-dir-suppliers.webp',
            alt: 'Hoot POS — Directory: Suppliers',
            caption: 'Directory · Suppliers',
            description:
              'Vendor directory with TINs, payment terms, purchase order counts, and open payables.',
          },
          {
            src: '/projects/hoot-pos/14-dir-staff.webp',
            alt: 'Hoot POS — Directory: Staff & Cashiers',
            caption: 'Directory · Staff',
            description:
              'Accounts for owners, managers, and cashiers with base pay, statutory coverage, and PIN locks by role.',
          },
          {
            src: '/projects/hoot-pos/15-calendar.webp',
            alt: 'Hoot POS — Calendar',
            caption: 'Calendar',
            description:
              'Monthly store calendar showing BIR filing deadlines, supplier PO due dates, table reservations, and daily notes.',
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
              'Dashboard showing gross revenue, net profit, available cash, a profit-to-cash bridge, and a BIR readiness score.',
          },
          {
            src: '/projects/hoot-pos/19-acc-statements.webp',
            alt: 'Hoot POS — Statements & Tax: Financial Statements',
            caption: 'Statements & Tax · Financial Statements',
            description:
              'Income Statement, Balance Sheet, Cash Flow Statement, and Trial Balance generated directly from POS entries.',
          },
          {
            src: '/projects/hoot-pos/20-acc-tax.webp',
            alt: 'Hoot POS — Statements & Tax: Tax & Compliance',
            caption: 'Statements & Tax · Tax & Compliance',
            description:
              'Philippine BIR tracker monitoring 12% VAT status, the ₱3M VAT threshold, and Forms 2550Q, 2307, 1601-C, and 1701.',
          },
          {
            src: '/projects/hoot-pos/17-rep-sales.webp',
            alt: 'Hoot POS — Reports: Sales',
            caption: 'Reports · Sales',
            description:
              'Searchable receipt archive with net sales totals, average ticket size, reprints, voids, and refunds.',
          },
          {
            src: '/projects/hoot-pos/18-rep-expenses.webp',
            alt: 'Hoot POS — Reports: Expenses',
            caption: 'Reports · Expenses',
            description:
              'Operating expenses, payroll, and cash advances, with deductible BIR tax shield totals calculated automatically.',
          },
          {
            src: '/projects/hoot-pos/21-bk-aging.webp',
            alt: 'Hoot POS — Bookkeeping: Aging',
            caption: 'Bookkeeping · Aging',
            description:
              'Receivables and payables grouped into Current, 30d, 60d, and 90d+ buckets with bad debt provisioning.',
          },
          {
            src: '/projects/hoot-pos/22-bk-assets.webp',
            alt: 'Hoot POS — Bookkeeping: Fixed Assets',
            caption: 'Bookkeeping · Fixed Assets',
            description:
              'Store equipment register tracking purchase cost, accumulated depreciation, and net book value.',
          },
          {
            src: '/projects/hoot-pos/23-bk-ledger.webp',
            alt: 'Hoot POS — Bookkeeping: General Ledger',
            caption: 'Bookkeeping · General Ledger',
            description:
              'Searchable 62-account general ledger with opening balances, chronological postings, and closing balances.',
          },
          {
            src: '/projects/hoot-pos/24-bk-journal.webp',
            alt: 'Hoot POS — Bookkeeping: General Journal',
            caption: 'Bookkeeping · General Journal',
            description:
              'Balanced double-entry journal vouchers for sales, inventory, payroll, and manual adjusting entries.',
          },
          {
            src: '/projects/hoot-pos/25-bk-coa.webp',
            alt: 'Hoot POS — Bookkeeping: Chart of Accounts',
            caption: 'Bookkeeping · Chart of Accounts',
            description:
              '62-account chart spanning Assets (1000), Liabilities (2000), Equity (3000), Revenue (4000), COGS (5000), and Expenses (6000).',
          },
        ],
      },
      {
        title: 'Settings',
        subtitle:
          'Store Identity, POS Rules, Tax Setup, Multi-Branch Sync & SQLite Maintenance',
        items: [
          {
            src: '/projects/hoot-pos/26-set-store.webp',
            alt: 'Hoot POS — Settings: Store & Display',
            caption: 'Settings · Store & Display',
            description:
              'Store details, Simple or Advanced ERP view switch, and toggles for Retail, F&B, Rentals, and E-Load.',
          },
          {
            src: '/projects/hoot-pos/27-set-pos.webp',
            alt: 'Hoot POS — Settings: POS, Receipts & Staff',
            caption: 'Settings · POS, Receipts & Staff',
            description:
              'Stock protection rules, manager PINs, thermal receipt layout, loyalty rules, and keyboard shortcuts.',
          },
          {
            src: '/projects/hoot-pos/28-set-tax.webp',
            alt: 'Hoot POS — Settings: Tax & Accounting',
            caption: 'Settings · Tax & Accounting',
            description:
              'VAT or Non-VAT setup, GL posting rules, linked bank accounts, fiscal period lock, and audit log.',
          },
          {
            src: '/projects/hoot-pos/29-set-sync.webp',
            alt: 'Hoot POS — Settings: Sync & Branches',
            caption: 'Settings · Sync & Branches',
            description:
              'Local Wi-Fi sync for registers in the same store and cloud sync across branches.',
          },
          {
            src: '/projects/hoot-pos/30-set-system.webp',
            alt: 'Hoot POS — Settings: Data, License & System',
            caption: 'Settings · Data, License & System',
            description:
              'SQLite integrity checks, encrypted local backup and restore, 30-day trial or license activation, and demo data controls.',
          },
        ],
      },
    ],
  },
];
