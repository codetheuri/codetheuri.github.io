/*
  Single source of truth for the portfolio (index.html) and the CV (cv.html).
  Add or edit work here; both pages update.

  work[].category: "product" | "system" | "website" | "open-source"
  work[].featured: shows in the "Building" section on the home page
  work[].cv:       include on the CV (cvSummary, if set, replaces summary there)
  work[].image:    screenshot in assets/imgs/work/ (1200x750 webp)
  work[].metrics:  optional real numbers, e.g. [{ value: "57", label: "farmers" }]
*/
window.PROFILE = {
  name: "Joseph Theuri",
  role: "Software Engineer",
  location: "Mombasa, Kenya",
  timezone: "Africa/Nairobi",
  email: "theurij113@gmail.com",
  phone: "+254 706 063 617",
  phoneHref: "tel:+254706063617",
  site: "https://codetheuri.github.io/",
  headline: "Backend-leaning full-stack engineer",
  openTo: "Remote work (available now) or relocation",
  workAuth: "Kenyan citizen, visa sponsorship needed to relocate",
  utcOffsetLabel: "UTC+3",
  workHours: [8, 18], // local working hours, shown on the timezone-overlap chart
  links: [
    { label: "GitHub", text: "github.com/codetheuri", url: "https://github.com/codetheuri" },
    { label: "Company", text: "urizon.co.ke", url: "https://urizon.co.ke/" },
    { label: "X", text: "@theurijoseph3", url: "https://x.com/theurijoseph3" }
  ],

  summary:
    "Backend-leaning full-stack engineer with 3+ years of shipping production software, and founder of Urizon Software, " +
    "where I built a multi-tenant dairy co-operative platform now in production (57 farmers, 10 staff accounts) and an " +
    "offline-first point-of-sale app piloting in 8 shops. I specialise in offline-first apps that sync safely, payment and " +
    "government-API integrations, device data pipelines, and typed, documented Go and PHP services, and have delivered systems " +
    "for hospitality, logistics, construction and a public university.",

  strengths: [
    "Offline-first apps with local storage and background sync",
    "Payment, tax-authority and government-gateway integrations",
    "Device and webhook pipelines: normalising, deduplicating, signing",
    "API design: typed handlers, OpenAPI, role-based access control",
    "Owning delivery end to end, from architecture to deployment and support"
  ],

  experience: [
    {
      role: "Founder & Lead Engineer",
      org: "Urizon Software",
      url: "https://urizon.co.ke/",
      place: "Nyali, Mombasa",
      start: "2026",
      end: "Present",
      points: [
        "Founded and run a registered software company that delivers client systems and builds its own products; I own architecture, delivery and client relationships.",
        "Built DairyGo, a multi-tenant co-operative management platform in production at Maru Dairy (Laikipia County): 57 farmers and 10 staff accounts across milk collection, farmer payouts and advances, processing, and buyer sales and credit.",
        "Built Salio, an offline-first Android point-of-sale app for small retailers (local-first data, background sync, mobile-money and credit payments, per-staff roles); piloting in 8 shops ahead of a Google Play release in December 2026."
      ]
    },
    {
      role: "Freelance Software Engineer",
      org: "Self-employed",
      place: "Remote / Mombasa",
      start: "2023",
      end: "Present",
      points: [
        "Built and maintained full-stack web applications with Laravel, Yii2, Nuxt and Vue for SMEs, working remotely with clients over GitHub and Slack.",
        "Delivered a hotel direct-booking engine, a university maritime-training portal with government payment-gateway checkout, and construction project-tracking platforms.",
        "Designed REST APIs and integrated third-party services: mobile-money payments, messaging, and biometric attendance devices from five vendors.",
        "Created Tusk, an open-source Go REST framework with generated OpenAPI 3 docs and code-first RBAC."
      ]
    }
  ],

  education: [
    {
      title: "BSc Computer Science",
      org: "Technical University of Mombasa",
      year: "2026",
      note: "Graduated"
    }
  ],

  skills: [
    { group: "Languages", items: ["Go", "PHP", "Python", "TypeScript", "JavaScript", "Dart", "SQL"] },
    { group: "Back end", items: ["Huma", "chi", "Yii2", "Laravel", "Django", "FastAPI", "Node.js"] },
    { group: "Front end & mobile", items: ["Nuxt", "Vue", "Flutter", "Tailwind", "HTML/CSS"] },
    { group: "Data", items: ["PostgreSQL", "MySQL", "SQLite", "GORM"] },
    { group: "Integrations", items: ["Mobile money (M-Pesa Daraja)", "Tax authority APIs (KRA eTIMS)", "Gov. payments (eCitizen Pesaflow)", "Biometric devices (ZKTeco, Hikvision)", "Webhooks"] },
    { group: "Ops", items: ["Docker", "Nginx", "GitHub Actions", "GCP", "Linux"] },
    { group: "Ways of working", items: ["Remote-first", "Git/GitHub flow", "Written specs", "Async communication"] }
  ],

  languages: ["English (fluent)", "Kiswahili (fluent)"],

  work: [
    /* ---- Products ---- */
    {
      slug: "salio",
      name: "Salio",
      category: "product",
      client: "Urizon Software",
      status: "Pilot · 8 shops",
      url: "https://salio.urizon.co.ke/",
      image: "assets/imgs/work/salio.webp",
      cvSummary: "Offline-first Android point-of-sale app for small retailers: local-first data with background sync, mobile-money and credit payments. Piloting in 8 shops; Google Play release planned for December 2026.",
      summary:
        "An offline-first Android point-of-sale app for small retailers. It records sales, tracks stock and manages customer credit. Every action is saved on the device first and synced when the phone reconnects, so the shop never stops selling. Now piloting with 8 shops, with a Google Play release planned for December 2026.",
      metrics: [{ value: "8", label: "pilot shops" }, { value: "Dec 2026", label: "Play Store release" }],
      highlights: ["Local-first storage with background sync", "Cash, mobile money (M-Pesa), bank or part on credit", "Staff logins with per-role permissions", "Receipts over WhatsApp or a Bluetooth thermal printer"],
      stack: ["Android", "Offline-first", "Mobile money", "Nuxt"],
      featured: true,
      cv: true
    },
    {
      slug: "dairygo",
      name: "DairyGo",
      category: "product",
      client: "Maru Dairy, Laikipia County",
      status: "In production",
      repo: "https://github.com/codetheuri/DairyGo",
      cvSummary: "Multi-tenant co-operative platform in production at Maru Dairy: 57 farmers and 10 staff accounts across milk collection, payouts and advances, processing and buyer credit.",
      summary:
        "A multi-tenant management platform for dairy co-operatives, in production at Maru Dairy. Collectors record milk intake from farmers; the office runs farmer records, payouts and advances, processing, and sales and credit balances for buyers.",
      metrics: [{ value: "57", label: "farmers" }, { value: "10", label: "staff accounts" }],
      modules: ["Milk collection", "Farmer records", "Payouts & advances", "Processing", "Buyer sales & credit"],
      stack: ["Dart", "Flutter", "Web dashboard", "Multi-tenant"],
      featured: true,
      cv: true
    },
    {
      slug: "urizon",
      name: "Urizon Software",
      category: "product",
      client: "My company",
      status: "Live",
      url: "https://urizon.co.ke/",
      image: "assets/imgs/work/urizon.webp",
      summary:
        "My software company. We design and build custom systems for clients (web platforms, mobile apps, payment and government-API integrations, and the infrastructure they run on) alongside products of our own.",
      highlights: ["Own products: Salio, DairyGo, Tusk, P9 Generator", "Client systems: HR and payroll, ERP, healthcare, education, retail"],
      stack: ["Go", "Nuxt", "Flutter", "Laravel", "Python"],
      featured: true,
      cv: false
    },
    {
      slug: "p9",
      name: "Urizon P9 Generator",
      category: "product",
      client: "Urizon Software",
      status: "In development",
      url: "https://urizon.co.ke/portfolio",
      summary:
        "Automates annual employee tax certificates (Kenya's KRA P9 forms) from payroll tax filings. It extracts figures from spreadsheets or screenshots, flags mismatches and missing months, and exports PDF, Excel or bulk ZIP.",
      stack: ["Python", "OCR", "Excel parsing"],
      cv: false
    },
    {
      slug: "vatify",
      name: "Vatify",
      category: "product",
      client: "Personal project",
      status: "Prototype",
      repo: "https://github.com/codetheuri/vatify",
      summary:
        "Tax-compliance automation for small businesses. It reconciles mobile-money statements, syncs filing obligations and submits VAT returns through the national tax authority's API (KRA sandbox).",
      stack: ["Nuxt", "TypeScript", "FastAPI", "SQLite"],
      cv: false
    },

    /* ---- Client systems ---- */
    {
      slug: "lemawasi",
      name: "Lemawasi Hotel",
      category: "system",
      client: "Lemawasi Hotel",
      status: "Live",
      url: "https://lemawasihotel.com/",
      image: "assets/imgs/work/lemawasi.webp",
      cvSummary: "Hotel website and direct-booking engine with live room availability and guest accounts for managing reservations.",
      summary:
        "Website and direct-booking engine for a hotel. Guests search live room availability, reserve online and manage their booking from a guest account, so the hotel doesn't depend on third-party booking sites.",
      stack: ["Nuxt", "Booking engine", "Guest accounts"],
      cv: true
    },
    {
      slug: "seasmart",
      name: "SeaSmart Portal",
      category: "system",
      client: "IMSS, Technical University of Mombasa",
      status: "Live",
      url: "https://seasmart.tum.ac.ke/",
      image: "assets/imgs/work/seasmart.webp",
      cvSummary: "University maritime-training portal: course catalogue, applications, certificates and fee payment through the national government gateway (eCitizen), plus a mobile app.",
      summary:
        "Training and certification portal for a university maritime institute. It covers the course catalogue, applications and certificate management, takes fee payments through the national government payment gateway (eCitizen / Pesaflow), and has a companion mobile app.",
      stack: ["Vue", "Vite", "Payment gateway"],
      cv: true
    },
    {
      slug: "clickconnect",
      name: "ClickConnect",
      category: "system",
      client: "ClickConnect Ltd",
      status: "Live",
      url: "https://clickconnectionltd.com/",
      image: "assets/imgs/work/clickconnect.webp",
      cvSummary: "Construction platform built around a public project register, with a dated photo diary and live progress for each build.",
      summary:
        "Construction company platform built around a public project register. Each project gets a dated photo diary and a live progress figure, so clients can follow a build from foundation to handover.",
      stack: ["Yii2", "PHP", "Project register"],
      cv: true
    },
    {
      slug: "strobell",
      name: "Strobell Africa",
      category: "system",
      client: "Strobell Africa Ltd",
      status: "Live",
      url: "https://strobellafrica.com/",
      image: "assets/imgs/work/strobell.webp",
      cvSummary: "Website and STROBELL360 login portal for a civil-engineering and materials-testing firm.",
      summary:
        "Website and STROBELL360 login portal for a civil-engineering, construction and materials-testing laboratory firm.",
      stack: ["Yii2", "PHP", "Portal"],
      cv: true
    },
    {
      slug: "repair-experts",
      name: "Repair Experts",
      category: "system",
      client: "Repair Experts",
      status: "In use",
      summary:
        "Shop-management system for a phone-repair business in Mombasa. Staff run the whole shop from one dashboard.",
      stack: ["Web app"],
      cv: false
    },
    {
      slug: "attendance-gateway",
      name: "Attendance Gateway",
      category: "system",
      client: "Open source",
      status: "Open source",
      repo: "https://github.com/codetheuri/attendance-gateway",
      cvSummary: "Ingests clock-in punches from five biometric device vendors, deduplicates them and delivers signed webhooks to HR and payroll systems.",
      summary:
        "Collects punches from ZKTeco, Hikvision, Suprema, Anviz and Dahua biometric terminals, cleans and deduplicates them, and delivers them to any HR or payroll system through signed webhooks and a REST API.",
      stack: ["PHP", "Yii2", "Webhooks"],
      cv: true
    },

    /* ---- Websites ---- */
    {
      slug: "stonefield",
      name: "Stonefield Networks",
      category: "website",
      client: "Stonefield Networks Ltd",
      status: "Live",
      url: "https://stonefieldnetworks.co.ke/",
      image: "assets/imgs/work/stonefield.webp",
      summary:
        "Site for a freight and shipping company running cargo from the Port of Mombasa across East Africa, with service, route and quote pages built for search.",
      stack: ["Nuxt", "Tailwind"],
      cv: false
    },
    {
      slug: "drnadia",
      name: "Dr Nadia Beauty Spa & FeNa Clinic",
      category: "website",
      client: "Dr Nadia Clinic",
      status: "Live",
      url: "https://drnadia.co.ke/",
      image: "assets/imgs/work/drnadia.webp",
      summary:
        "Site for a medical aesthetics clinic, with a treatment catalogue, visit information, a blog and WhatsApp booking.",
      stack: ["Website", "SEO", "WhatsApp booking"],
      cv: false
    },
    {
      slug: "makao360",
      name: "BestBuys (Makao360)",
      category: "website",
      client: "Makao360",
      status: "Live",
      url: "https://bestbuys.makao360.com/",
      summary: "A dynamic business site with a Yii2 back end and a Vue front end.",
      stack: ["Yii2", "Vue"],
      cv: false
    },
    {
      slug: "madhowcabs",
      name: "Madhow Cabs",
      category: "website",
      client: "Madhow Cabs",
      status: "Live",
      url: "https://madhowcabs.com/",
      summary: "A fast static site for a cab company.",
      stack: ["HTML", "CSS", "JS"],
      cv: false
    },
    {
      slug: "robbynature",
      name: "Robby Nature Tours",
      category: "website",
      client: "Robby Nature Tours",
      status: "Live",
      url: "https://robbynaturetours.com/",
      summary: "A static site for a safari and tour operator.",
      stack: ["HTML", "CSS", "JS"],
      cv: false
    },

    /* ---- Open source ---- */
    {
      slug: "tusk",
      name: "Tusk",
      category: "open-source",
      client: "Open source",
      status: "Open source",
      repo: "https://github.com/codetheuri/Tusk",
      cvSummary: "Go REST framework on Huma v2 with generated OpenAPI 3 docs, code-first RBAC and a migration/seed CLI.",
      summary:
        "A Go REST API framework on Huma v2. Handlers are typed, OpenAPI 3.0 docs are generated from the code, role-based access is declared in code and synced with the tusk auth sync command, and a CLI handles GORM migrations and seeds.",
      stack: ["Go", "Huma v2", "chi", "GORM"],
      cv: true
    },
    {
      slug: "tracerai",
      name: "TracerAI",
      category: "open-source",
      client: "Personal project",
      status: "Open source",
      repo: "https://github.com/codetheuri/go-Tracer",
      summary:
        "Network-flow analysis in two parts: a stateful Go sensor that captures and summarises traffic, and a FastAPI service that adds GeoIP data and analyses the flows with scikit-learn.",
      stack: ["Go", "Python", "FastAPI", "scikit-learn"],
      cv: false
    },
    {
   slug: "orbital-saver",
      name: "Orbital Saver",
      category: "open-source",
      client: "Personal project",
      status: "Open source",
      repo: "https://github.com/codetheuri/orbital-saver",
      summary: "A retro wireframe solar-system screensaver for X11 with real Keplerian orbits. Written in pure Go, with no OpenGL.",
      stack: ["Go", "X11"],
      cv: false
    },
    {
      slug: "gophercave",
      name: "GopherCave",
      category: "open-source",
      client: "Personal project",
      status: "Open source",
      repo: "https://github.com/codetheuri/GopherCave",
      summary: "A concurrent web archiver. It saves sites for offline viewing, rewrites asset paths and exports page components as JSON.",
      stack: ["Go", "goquery"],
      cv: false
    }
  ]
};
