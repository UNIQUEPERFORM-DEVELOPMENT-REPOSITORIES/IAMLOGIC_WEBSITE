/* ==========================================================================
   IamLogic — shared site chrome & behaviour (no framework, no build step)
   --------------------------------------------------------------------------
   This one file is the SINGLE SOURCE for the header and footer. Edit the
   NAV / FOOTER_COLUMNS / SITE data below and every page updates at once.

   Each page only needs (use a page-RELATIVE path to assets — "../" per folder
   depth — so the site works at any mount point: domain root, subpath, etc.):
     <header id="site-header"></header>   (right after <body>)
     <footer id="site-footer"></footer>   (just before </body>)
     <script src="../assets/main.js" defer></script>   (depth 1; "./" at root)

   All internal links are resolved through url()/ROOT below, which derives the
   site root from this script's own relative src — so nothing hard-codes a base.

   It also powers the lead form (add data-lead-form to a <form>, see demo/)
   and consent-gated analytics (Google Tag Manager — see GTM_CONTAINER_ID
   below). The Microsoft Bookings
   appointment modal lives separately in assets/booking-modal.js (loaded on
   pages that trigger it with data-book or a link to "#book-a-call"). test
   ========================================================================== */
(function () {
  "use strict";

  /* ----- Editable site data ---------------------------------------------- */
  var SITE = {
    name: "IamLogic",
    email: "info@iamlogic.com",
    phone: "+91-9916421806",
    // WhatsApp number in international format, digits only ("" hides the icon).
    whatsapp: "919916421806",
    address:
      "No. 14 & 15, KR Colony, Domlur Layout, Bengaluru, Karnataka 560071, India",
    // Social profiles — leave "" to hide that icon in the footer.
    linkedin: "https://www.linkedin.com/company/iamlogic",
    youtube: "https://www.youtube.com/@IamLogicIdentityManagement",
    // Serverless backend (see functions/packages/forms/lead) that verifies
    // Turnstile and creates the lead in IamLogic CRM. Leave "" to disable lead forms.
    leadEndpoint: "/api/forms/lead",
    // Gated case-study download (see functions/packages/forms/download) —
    // verifies Turnstile, forwards the lead, and returns a signed URL to the
    // requested PDF in private Spaces storage. Leave "" to disable.
    downloadEndpoint: "/api/forms/download",
  };

  // Cloudflare Turnstile (bot-check widget on lead forms). The site key is
  // public by design. This default is Cloudflare's own documented dummy
  // "always passes" test key (works on any hostname, no Cloudflare account
  // needed) — replace with your real site key from the Cloudflare dashboard
  // (Turnstile → Add site) before going live. Pair it with the matching
  // dummy secret 1x0000000000000000000000000000000AA as TURNSTILE_SECRET
  // until then (see functions/packages/forms/lead/index.js).
  var TURNSTILE_SITEKEY = "0x4AAAAAAEHyQ2dSD0UO1ll1"; 
  var turnstileReady = false;
  var turnstileQueue = [];
  window.iamlogicTurnstileOnload = function () {
    turnstileReady = true;
    turnstileQueue.forEach(function (fn) { fn(); });
    turnstileQueue = [];
  };
  // Turnstile's script is a heavy third-party load, so no page includes it
  // up front: the first widget that asks for it pulls it in (lead forms on
  // first focus or tap, the quick-contact box and case-study modal on open).
  var TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=iamlogicTurnstileOnload&render=explicit";
  function loadTurnstile() {
    if (window.turnstile || document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]')) return;
    var s = document.createElement("script");
    s.src = TURNSTILE_SRC; s.async = true; s.defer = true;
    document.head.appendChild(s);
  }
  function turnstileWhenReady(fn) {
    if (turnstileReady && window.turnstile) fn();
    else { turnstileQueue.push(fn); loadTurnstile(); }
  }
  function turnstileRender(el) {
    // The normal widget is a fixed 300px; on narrower phones it would push the
    // page sideways, so drop to Turnstile's compact (150px) size there.
    var narrow = el.clientWidth > 0 && el.clientWidth < 300;
    return window.turnstile.render(el, { sitekey: TURNSTILE_SITEKEY, size: narrow ? "compact" : "normal" });
  }
  function turnstileResponse(id) {
    try { return window.turnstile.getResponse(id); } catch (e) { return ""; }
  }
  function turnstileReset(id) {
    try { window.turnstile.reset(id); } catch (e) {}
  }
  function turnstileRemove(id) {
    try { window.turnstile.remove(id); } catch (e) {}
  }

  // Google Tag Manager (see "Analytics & cookie consent" below). Container
  // ID from tagmanager.google.com → your container (format "GTM-XXXXXXX").
  var GTM_CONTAINER_ID = "GTM-T5LC3HBB";

  // The live site. Anywhere else (the GitHub Pages staging copy, localhost)
  // Tag Manager never loads, and every page is switched to noindex so search
  // engines don't index the staging copy. GitHub Pages can't send an
  // X-Robots-Tag header, and robots.txt doesn't apply at a project subpath,
  // so this is the one place it can be done. Google renders JavaScript and
  // honours a robots meta changed to noindex this way.
  var PRODUCTION_HOSTS = ["iamlogic.com", "www.iamlogic.com"];
  var IS_PRODUCTION = PRODUCTION_HOSTS.indexOf(location.hostname) !== -1;
  if (!IS_PRODUCTION) {
    var robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.name = "robots";
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = "noindex, nofollow";
  }

  // Header navigation. `groups` renders a dropdown; a bare `href` is a plain link.
  var NAV = [
    {
      label: "Products",
      groups: [
        {
          heading: "Products",
          links: [
            { label: "Access Manager", href: "products/access-manager/", description: "SSO, adaptive MFA, passwordless and legacy app access" },
            { label: "IamLogic IGA", href: "products/identity-governance/", description: "Lifecycle automation, access reviews, SoD and role management" },
            { label: "Platform — Better Together", href: "platform/", description: "How Access Manager and IGA work as one identity fabric" },
            { label: "Integrations", href: "integrations/", description: "Directories, business apps, infrastructure and ticketing" }
          ]
        },
        {
          heading: "Tools",
          links: [
            { label: "IamLogic Infra Reckoner", href: "reckoner/on-prem/", description: "Size an on-premise Access Manager or IGA deployment from measured load-test capacity" },
            { subheading: "Compare Platforms" },
            { label: "Access Manager vs leading IAM / SSO platforms", href: "compare/iam-sso-platform-comparison/", description: "What to look for in an IAM or SSO platform, and how Access Manager handles it" },
            { label: "IamLogic IGA vs leading IGA platforms", href: "compare/iga-platform-comparison/", description: "What to look for in an IGA platform, and how IamLogic IGA handles it" }
          ]
        }
      ]
    },
    {
      label: "Solutions",
      groups: [
        {
          heading: "By industry",
          links: [
            { label: "Banking & Financial Services", href: "solutions/banking-financial-services/" },
            { label: "Government & PSU", href: "solutions/government-psu/" },
            { label: "NBFC & Fintech", href: "solutions/nbfc-fintech/" },
            { label: "Insurance", href: "solutions/insurance/" },
            { label: "Healthcare & Pharma", href: "solutions/healthcare-pharma/" },
            { label: "IT & ITeS", href: "solutions/it-ites/" },
            { label: "Manufacturing", href: "solutions/manufacturing/" }
          ]
        },
        {
          heading: "By use case",
          links: [
            { label: "Zero Trust access", href: "solutions/zero-trust-access/" },
            { label: "Joiner–Mover–Leaver automation", href: "solutions/joiner-mover-leaver-automation/" },
            { label: "Access reviews & audit readiness", href: "solutions/access-reviews-audit/" },
            { label: "Passwordless authentication", href: "solutions/passwordless-authentication/" },
            { label: "Legacy application SSO", href: "solutions/legacy-application-sso/" },
            { label: "Hybrid & remote workforce", href: "solutions/hybrid-workforce/" }
          ]
        },
        {
          heading: "By compliance",
          links: [
            { label: "Digital Personal Data Protection Act", href: "compliance/dpdp-act/" },
            { label: "RBI Cybersecurity Framework", href: "compliance/rbi-cybersecurity-framework/" },
            { label: "SEBI CSCRF", href: "compliance/sebi-cscrf/" },
            { label: "IRDAI Guidelines", href: "compliance/irdai-guidelines/" },
            { label: "ISO/IEC 27001", href: "compliance/iso-27001/" }
          ]
        }
      ]
    },
    {
      label: "Resources",
      groups: [
        {
          heading: "Resources",
          links: [
            { label: "Blog", href: "blog/", description: "Identity security and Indian compliance, explained" },
            { label: "Case studies", href: "resources/case-studies/", description: "Deployment stories by industry" },
            { label: "Downloads", href: "resources/downloads/", description: "Whitepapers and product overviews" },
            { label: "All resources", href: "resources/", description: "Everything in one place" }
          ]
        },
      ]
    },
    {
      label: "Company",
      groups: [
        {
          heading: "Company",
          links: [
            { label: "About IamLogic", href: "about/", description: "Who we are and why we build in India" },
            { label: "Security & Trust", href: "security/", description: "ISO/IEC 27001, architecture and data residency" },
            { label: "IAM Services", href: "services/", description: "Consulting, connectors and managed services" },
            { label: "Partners", href: "partners/", description: "Resell, implement or integrate with IamLogic" },
            { label: "Careers", href: "careers/", description: "Build identity security from Bengaluru" },
            { label: "Contact", href: "contact/", description: "Talk to our team" }
          ]
        }
      ]
    }
  ];

  var FOOTER_COLUMNS = [
    { heading: "Products", links: [
      { label: "Access Manager", href: "products/access-manager/" },
      { label: "IamLogic IGA", href: "products/identity-governance/" },
      { label: "Platform", href: "platform/" },
      { label: "Integrations", href: "integrations/" },
      { label: "Compare IAM / SSO platforms", href: "compare/iam-sso-platform-comparison/" },
      { label: "Compare IGA platforms", href: "compare/iga-platform-comparison/" },
      { label: "IamLogic Infra Reckoner", href: "reckoner/on-prem/" }
    ]},
    { heading: "Solutions", links: [
      { label: "Banking & Financial Services", href: "solutions/banking-financial-services/" },
      { label: "Government & PSU", href: "solutions/government-psu/" },
      { label: "Zero Trust access", href: "solutions/zero-trust-access/" },
      { label: "JML automation", href: "solutions/joiner-mover-leaver-automation/" },
      { label: "All solutions", href: "solutions/" }
    ]},
    { heading: "Compliance", links: [
      { label: "Digital Personal Data Protection Act", href: "compliance/dpdp-act/" },
      { label: "RBI Cybersecurity Framework", href: "compliance/rbi-cybersecurity-framework/" },
      { label: "SEBI CSCRF", href: "compliance/sebi-cscrf/" },
      { label: "IRDAI Guidelines", href: "compliance/irdai-guidelines/" },
      { label: "ISO/IEC 27001", href: "compliance/iso-27001/" }
    ]},
    { heading: "Resources", links: [
      { label: "Blog", href: "blog/" },
      { label: "Case studies", href: "resources/case-studies/" },
      { label: "Downloads", href: "resources/downloads/" },
      { label: "IAM Services", href: "services/" },
      { label: "Infra Reckoner", href: "reckoner/on-prem/" }
    ]},
    { heading: "Company", links: [
      { label: "About", href: "about/" },
      { label: "Security & Trust", href: "security/" },
      { label: "Partners", href: "partners/" },
      { label: "Careers", href: "careers/" },
      { label: "Contact", href: "contact/" }
    ]}
  ];

  /* ----- Icon registry --------------------------------------------------- */
  /* Line icons (Lucide, ISC-licensed). Add to <i data-icon="name">.
     They inherit colour (currentColor) and size (1em) from their context. */
  var ICONS = {
    "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    "arrow-left": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    "fingerprint": '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .13-5.35 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
    "key-round": '<path d="M2 18v3c0 .6.4 1 1 1h4v-3h3v-3h2l1.4-1.4a6.5 6.5 0 1 0-4-4Z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    "refresh-ccw": '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    "scroll-text": '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    "landmark": '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    "building-2": '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    "server-cog": '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    "workflow": '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
    "file-check-2": '<path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m3 15 2 2 4-4"/>',
    "puzzle": '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 19.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68L2.71 13.61a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>',
    "globe-2": '<path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"/><path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"/><path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"/><circle cx="12" cy="12" r="10"/>',
    "monitor-smartphone": '<path d="M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8"/><path d="M10 19v-2"/><path d="M7 19h5"/><rect width="6" height="10" x="16" y="12" rx="2"/>',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "network": '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    "shield-alert": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    "git-pull-request": '<circle cx="6" cy="6" r="3"/><path d="M6 9v12"/><circle cx="18" cy="18" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/>',
    "plug": '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    "bar-chart-3": '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    "mail": '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    "map-pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    "phone": '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    "server": '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    "activity": '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    "file-search": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><circle cx="11.5" cy="14.5" r="2.5"/><path d="M13.3 16.3 15 18"/>',
    "alert-triangle": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    "book-open": '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h5"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    "files": '<path d="M20 7h-3a2 2 0 0 1-2-2V2"/><path d="M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z"/><path d="M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8"/>',
    "download": '<path d="M12 15V3"/><path d="m6 9 6 6 6-6"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    "scale": '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    // Brand marks (filled) — stored as complete <svg> so injectIcons paints them
    // with fill=currentColor instead of the line-icon stroke wrapper.
    "linkedin": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
    "whatsapp": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>',
    "youtube": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>'
  };
  function injectIcons(root) {
    var wrap = "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>";
    Array.prototype.forEach.call((root || document).querySelectorAll("[data-icon]"), function (el) {
      var name = el.getAttribute("data-icon");
      if (ICONS[name] && !el.firstChild) {
        var v = ICONS[name];
        // Full <svg> entries (filled brand marks) are injected verbatim;
        // inner-path entries (line icons) get the stroke wrapper.
        el.innerHTML = v.slice(0, 4) === "<svg" ? v : wrap + v + "</svg>";
      }
    });
  }

  /* ----- Small helpers --------------------------------------------------- */
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  // Normalise a path for active-state comparison ("/about/index.html" -> "/about/")
  function normPath(p) {
    p = p.replace(/index\.html?$/i, "");
    if (p.length > 1 && p.charAt(p.length - 1) !== "/") p += "/";
    return p;
  }
  var CURRENT = normPath(location.pathname);

  // Site root RELATIVE to the current page, derived from this file's own
  // <script src="…assets/main.js">. Because that src is itself page-relative,
  // the whole site works at ANY mount point — a domain root, a project
  // subpath like /IAMLOGIC_WEBSITE/, or anywhere else — with no config.
  var ROOT = (function () {
    var s = document.querySelector('script[src*="assets/main.js"]');
    var src = s ? s.getAttribute("src") : "";
    return src.replace(/assets\/main\.js.*$/, "") || "./";
  })();
  // Resolve a root-relative site path (e.g. "contact/") for the current page.
  function url(p) { return ROOT + p; }

  // Small bridge so other self-contained page scripts (see booking-modal.js,
  // case-study-modal.js) can reuse the site root, the lead endpoint and the
  // shared Turnstile helpers instead of duplicating them.
  window.IAMLOGIC = {
    url: url,
    email: SITE.email,
    leadEndpoint: SITE.leadEndpoint,
    downloadEndpoint: SITE.downloadEndpoint,
    turnstile: {
      whenReady: turnstileWhenReady,
      render: turnstileRender,
      response: turnstileResponse,
      reset: turnstileReset,
      remove: turnstileRemove
    }
  };

  var LOGO_SVG =
    '<svg viewBox="0 0 48 48" fill="none" role="img" aria-label="IamLogic logomark">' +
    '<circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="5"/>' +
    '<circle cx="24" cy="17.5" r="4.75" fill="currentColor"/>' +
    '<path d="M15.5 28.5c1.2-4 4.6-6 8.5-6s7.3 2 8.5 6" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" fill="none"/>' +
    '<line x1="17" y1="30.5" x2="31" y2="30.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>' +
    '<line x1="18.5" y1="36" x2="29.5" y2="36" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
  var LOGO =
    '<a class="logo" href="' + url("") + '" aria-label="IamLogic home">' + LOGO_SVG +
    '<span class="logo__word">Iam<b>Logic</b></span></a>';
  var CHEVRON =
    '<svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  /* ----- Header ---------------------------------------------------------- */
  function renderHeader() {
    var desktop = NAV.map(function (item) {
      if (!item.groups) {
        var active = normPath(new URL(url(item.href), location.href).pathname) === CURRENT ? " is-active" : "";
        return '<div class="nav-item"><a class="nav-link' + active + '" href="' + url(item.href) + '">' + esc(item.label) + "</a></div>";
      }
      var mega = item.groups.length > 1;
      var panel = item.groups.map(function (g) {
        var links = g.links.map(function (l) {
          if (l.subheading) return '<li class="nav-group__sub"><p class="nav-group__heading">' + esc(l.subheading) + "</p></li>";
          return '<li><a href="' + url(l.href) + '"><span class="nav-group__label">' + esc(l.label) + "</span>" +
            (l.description ? '<span class="nav-group__desc">' + esc(l.description) + "</span>" : "") + "</a></li>";
        }).join("");
        return '<div class="nav-group"><p class="nav-group__heading">' + esc(g.heading) + '</p><ul>' + links + "</ul></div>";
      }).join("");
      return '<div class="nav-item" data-dropdown>' +
        '<button class="nav-trigger" type="button" aria-expanded="false">' + esc(item.label) + CHEVRON + "</button>" +
        '<div class="nav-panel ' + (mega ? "nav-panel--mega" : "nav-panel--single") + '">' + panel + "</div></div>";
    }).join("");

    var mobile = NAV.map(function (item) {
      if (!item.groups) {
        return '<a href="' + url(item.href) + '">' + esc(item.label) + "</a>";
      }
      var groups = item.groups.map(function (g) {
        var links = g.links.map(function (l) {
          if (l.subheading) return '<p class="nav-mobile__group-heading">' + esc(l.subheading) + "</p>";
          return '<a class="nav-mobile__sublink" href="' + url(l.href) + '">' + esc(l.label) + "</a>";
        }).join("");
        return '<p class="nav-mobile__group-heading">' + esc(g.heading) + "</p>" + links;
      }).join("");
      return '<details><summary>' + esc(item.label) + CHEVRON + "</summary><div>" + groups + "</div></details>";
    }).join("");

    return '<div class="container header-inner">' + LOGO +
      '<nav class="nav-desktop" aria-label="Main">' + desktop + "</nav>" +
      '<div class="header-actions"><a class="contact-link" href="' + url("contact/") + '">Contact</a>' +
      '<a class="btn btn--primary" href="' + url("demo/") + '">Request a Demo</a></div>' +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-label="Open menu">' +
      '<svg class="icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
      '<svg class="icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="6" y1="18" x2="18" y2="6"/></svg>' +
      "</button></div>" +
      '<nav class="nav-mobile" aria-label="Mobile"><div class="nav-mobile__inner">' + mobile +
      '<a href="' + url("contact/") + '">Contact</a>' +
      '<div class="mt-2"><a class="btn btn--primary btn--block" href="' + url("demo/") + '">Request a Demo</a></div>' +
      "</div></nav>";
  }

  /* ----- Footer ---------------------------------------------------------- */
  function renderFooter() {
    var cols = FOOTER_COLUMNS.map(function (col) {
      var links = col.links.map(function (l) {
        return '<li><a href="' + url(l.href) + '">' + esc(l.label) + "</a></li>";
      }).join("");
      return '<nav class="footer-col" aria-label="' + esc(col.heading) + '"><p class="footer-col__heading">' +
        esc(col.heading) + "</p><ul>" + links + "</ul></nav>";
    }).join("");

    // Social icons — each rendered only if its URL is set; row omitted if none.
    var socialLinks = [
      { href: SITE.linkedin, icon: "linkedin", label: "IamLogic on LinkedIn" },
      { href: SITE.youtube, icon: "youtube", label: "IamLogic on YouTube" }
    ].filter(function (s) { return s.href; }).map(function (s) {
      return '<a href="' + s.href + '" target="_blank" rel="noopener noreferrer" aria-label="' +
        s.label + '"><i data-icon="' + s.icon + '"></i></a>';
    }).join("");
    var social = socialLinks ? '<div class="social-links footer-social">' + socialLinks + "</div>" : "";

    return '<div class="band-dark"><div class="container" style="padding-block:3.5rem">' +
      '<div class="footer-grid"><div class="footer-brand">' +
      '<a class="logo" href="' + url("") + '" aria-label="IamLogic home">' + LOGO_SVG + '<span class="logo__word">Iam<b>Logic</b></span></a>' +
      '<p class="footer-brand__text">Enterprise-grade identity security — engineered in India, built for the world.</p>' +
      '<p class="footer-brand__contact">' + esc(SITE.address) + "<br>" +
      '<a href="mailto:' + SITE.email + '">' + SITE.email + "</a><br>" +
      '<a href="tel:' + SITE.phone + '">' + SITE.phone + "</a></p>" + social + "</div>" + cols + "</div>" +
      '<div class="footer-bottom"><p class="footer-bottom__copy">&copy; <span data-year></span> IamLogic. All rights reserved.</p>' +
      '<div class="footer-bottom__meta"><strong>ISO/IEC 27001 certified</strong>' +
      '<a href="' + url("privacy/") + '">Privacy</a><a href="' + url("terms/") + '">Terms</a>' +
      '<button type="button" class="link-button" data-consent="manage">Cookie settings</button></div></div>' +
      "</div></div>";
  }

  /* ----- Interactions ---------------------------------------------------- */
  function wireHeader(header) {
    var closeTimer = null;
    var items = header.querySelectorAll(".nav-item[data-dropdown]");

    function closeAll() {
      items.forEach(function (it) {
        it.classList.remove("is-open");
        var t = it.querySelector(".nav-trigger");
        if (t) t.setAttribute("aria-expanded", "false");
      });
    }
    function open(it) {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      closeAll();
      it.classList.add("is-open");
      var t = it.querySelector(".nav-trigger");
      if (t) t.setAttribute("aria-expanded", "true");
    }

    items.forEach(function (it) {
      var trigger = it.querySelector(".nav-trigger");
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();
        if (it.classList.contains("is-open")) closeAll();
        else open(it);
      });
      // Hover (desktop) with a small close delay
      it.addEventListener("mouseenter", function () {
        if (window.matchMedia("(min-width: 1024px)").matches) open(it);
      });
      it.addEventListener("mouseleave", function () {
        if (!window.matchMedia("(min-width: 1024px)").matches) return;
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(closeAll, 160);
      });
    });

    document.addEventListener("click", function (e) {
      if (!header.contains(e.target)) closeAll();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeAll(); closeMobile(); }
    });

    // Mobile drawer
    var toggle = header.querySelector(".nav-toggle");
    function closeMobile() {
      header.classList.remove("is-mobile-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    }
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("is-mobile-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  /* ----- Lead form ------------------------------------------------------- */
  function emailBad(v) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Please enter a valid work email address.";
    if (/@(gmail|yahoo|hotmail|outlook|rediffmail)\./i.test(v))
      return "Please use your work email so we can route your request correctly.";
    return "";
  }
  function validate(name, value, required) {
    if (name === "name" && value.trim().length < 2) return "Please enter your full name.";
    if (name === "email") return emailBad(value.trim());
    if (name === "company" && value.trim().length < 2) return "Please enter your organisation name.";
    if (name === "phone" && required) {
      var digits = value.replace(/\D/g, "").length;
      if (!digits) return "Please enter your phone number.";
      if (digits < 6 || digits > 14) return "Please enter a valid phone number.";
    }
    if (required && !value.trim()) return "This field is required.";
    return "";
  }
  function fieldError(form, name, msg) {
    var input = form.querySelector('[name="' + name + '"]');
    if (!input) return;
    var errId = input.id + "-err";
    var existing = document.getElementById(errId);
    if (msg) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", errId);
      if (!existing) {
        existing = document.createElement("p");
        existing.id = errId;
        existing.className = "field-error";
        existing.setAttribute("role", "alert");
        input.parentNode.appendChild(existing);
      }
      existing.textContent = msg;
    } else {
      input.removeAttribute("aria-invalid");
      if (existing) existing.remove();
    }
    return !msg;
  }

  // eagerTurnstile: render the widget at once (the quick-contact box, which is
  // only built when a visitor opens it) instead of on first focus or tap.
  function wireLeadForm(form, eagerTurnstile) {
    var requiredInputs = Array.prototype.filter.call(form.elements, function (el) {
      return el.name && el.hasAttribute("required");
    });
    requiredInputs.forEach(function (input) {
      input.addEventListener("blur", function () { fieldError(form, input.name, validate(input.name, input.value, true)); });
    });

    var tsId = null;
    var tsEl = form.querySelector("[data-turnstile]");
    // Render the widget (and so load Turnstile) only once the visitor starts
    // on the form, keeping it out of the page load.
    function startTurnstile() {
      form.removeEventListener("focusin", startTurnstile);
      form.removeEventListener("pointerdown", startTurnstile);
      turnstileWhenReady(function () { tsId = turnstileRender(tsEl); form._tsId = tsId; });
    }
    if (tsEl && eagerTurnstile) startTurnstile();
    else if (tsEl) {
      form.addEventListener("focusin", startTurnstile);
      form.addEventListener("pointerdown", startTurnstile);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      // A separate country-code select (quick-contact form) is sent as part
      // of the one phone value the backend expects, e.g. "+91 98765 43210".
      if ("phoneCode" in data) {
        if (data.phone) data.phone = data.phoneCode + " " + data.phone.trim();
        delete data.phoneCode;
      }

      var ok = true;
      requiredInputs.forEach(function (input) {
        if (!fieldError(form, input.name, validate(input.name, data[input.name] || "", true))) ok = false;
      });
      if (!ok) {
        var bad = form.querySelector('[aria-invalid="true"]');
        if (bad) bad.focus();
        return;
      }

      var submitBtn = form.querySelector('[type="submit"]');
      var banner = form.querySelector("[data-form-error]");
      data.intent = form.getAttribute("data-intent") || "demo";

      function showError(msg) {
        if (banner) { banner.hidden = false; if (msg) banner.textContent = msg; }
        if (submitBtn) submitBtn.disabled = false;
      }
      function showSuccess() {
        var card = form.closest("[data-lead-wrap]") || form;
        var box = document.createElement("div");
        box.className = "form-success";
        box.setAttribute("role", "status");
        box.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>' +
          "<h3>Thank you — we&rsquo;ve got it.</h3>" +
          "<p>Our team will reach out within one business day to schedule your session.</p>";
        form.replaceWith(box);
      }

      if (!SITE.leadEndpoint) { showError(); return; }

      if (tsEl) {
        data.token = turnstileResponse(tsId);
        if (!data.token) { showError("Please complete the verification check, then submit again."); return; }
      }

      if (banner) banner.hidden = true;
      if (submitBtn) { submitBtn.disabled = true; }
      fetch(SITE.leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (res) {
          if (!r.ok || !res.ok) throw new Error(res.error || "bad status");
          // Key event for GTM: fires only once the lead is accepted, never on a
          // bare button click. No personal data, just which form it was.
          (window.dataLayer = window.dataLayer || []).push({ event: "generate_lead", form_intent: data.intent });
          showSuccess();
        });
      }).catch(function (err) {
        if (tsId !== null) turnstileReset(tsId);
        showError(err && err.message === "captcha_failed"
          ? "Verification failed — please try again."
          : undefined);
      });
    });
  }

  /* ----- Analytics & cookie consent ---------------------------------------
     Google Tag Manager, opt-in: the container doesn't load for a first-time
     visitor until they click "Accept" on the banner below (a returning
     visitor whose stored choice isn't "denied" loads it immediately, no
     re-prompt). Rejecting skips the container entirely, plus a best-effort
     cookie cleanup for common tags (GA4, Clarity, etc.) that may already be
     configured inside it. Per-tag consent (e.g. Google Consent Mode) is
     configured inside the GTM container itself, not here. */
  var gtmLoaded = false;
  function loadGTM() {
    if (gtmLoaded || !IS_PRODUCTION) return;   // never on staging/localhost
    gtmLoaded = true;
    (function (w, d, s, l, i) {
      w[l] = w[l] || [];
      w[l].push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      var f = d.getElementsByTagName(s)[0],
        j = d.createElement(s),
        dl = l !== "dataLayer" ? "&l=" + l : "";
      j.async = true;
      j.src = "https://www.googletagmanager.com/gtm.js?id=" + i + dl;
      f.parentNode.insertBefore(j, f);
    })(window, document, "script", "dataLayer", GTM_CONTAINER_ID);
  }

  var CONSENT_KEY = "iamlogic_consent";
  // Cookies commonly set by tags deployed via Google Tag Manager (GA4,
  // Clarity, etc.), cleared on reject as a best effort.
  var ANALYTICS_COOKIES = [
    "_clck", "_clsk", "CLID", "ANONCHK", "MUID", "SM",
    "_ga", "_gid", "_gat"
  ];
  function readConsent() {
    try { return JSON.parse(localStorage.getItem(CONSENT_KEY) || "null"); } catch (e) { return null; }
  }
  function writeConsent(status) {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ status: status, ts: new Date().toISOString() })); } catch (e) {}
  }
  function clearAnalyticsCookies() {
    var host = location.hostname;
    var domains = ["", host, "." + host];
    var parts = host.split(".");
    if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    ANALYTICS_COOKIES.forEach(function (name) {
      domains.forEach(function (d) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  function initConsent() {
    var bar = null;
    function build() {
      if (bar) return;
      bar = document.createElement("div");
      bar.className = "cookie-bar";
      bar.setAttribute("hidden", "");
      bar.setAttribute("role", "dialog");
      bar.setAttribute("aria-label", "Cookie consent");
      bar.innerHTML =
        '<p class="cookie-bar__text">We use analytics cookies (via Google Tag Manager) to understand how visitors use this site. ' +
        'You can reject them or change your choice anytime. See our <a href="' + url("privacy/") + '">Privacy Policy</a>.</p>' +
        '<div class="cookie-bar__actions">' +
          '<button type="button" class="btn btn--secondary" data-consent-action="reject">Reject</button>' +
          '<button type="button" class="btn btn--primary" data-consent-action="accept">Accept</button>' +
        "</div>";
      document.body.appendChild(bar);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-consent-action]") : null;
        if (!b) return;
        if (b.getAttribute("data-consent-action") === "accept") accept(); else reject();
      });
    }
    function open() {
      build();
      bar.removeAttribute("hidden");
      void bar.offsetWidth; // reflow so the transition runs
      bar.classList.add("is-open");
    }
    function close() {
      if (!bar) return;
      bar.classList.remove("is-open");
      bar.setAttribute("hidden", "");
    }
    function accept() {
      writeConsent("granted");
      loadGTM();
      close();
    }
    function reject() {
      writeConsent("denied");
      clearAnalyticsCookies();
      close();
    }

    var consent = readConsent();
    if (!consent) open(); // first-time visitor — ask
    else if (consent.status !== "denied") loadGTM();

    // Footer "Cookie settings" (or any [data-consent="manage"]) reopens it.
    document.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest('[data-consent="manage"]') : null;
      if (!link) return;
      e.preventDefault();
      open();
    });
  }

  /* ----- Quick-contact bar (every page) ----------------------------------- */
  /* Built from SITE, like the footer: an item appears only if its value is
     set, so it never shows a channel we don't have. One element, two layouts
     (CSS): a vertical tab on the right edge on wide screens, a bar along the
     bottom of the screen below that. */
  function renderQuickBar() {
    var items = [
      SITE.linkedin && { href: SITE.linkedin, icon: "linkedin", label: "IamLogic on LinkedIn", mod: "linkedin", ext: true },
      SITE.youtube && { href: SITE.youtube, icon: "youtube", label: "IamLogic on YouTube", mod: "youtube", ext: true },
      SITE.whatsapp && { href: "https://wa.me/" + SITE.whatsapp, icon: "whatsapp", label: "Chat with IamLogic on WhatsApp", mod: "whatsapp", ext: true },
      SITE.email && { href: "mailto:" + SITE.email, icon: "mail", label: "Email " + SITE.email, mod: "mail" },
      SITE.phone && { href: "tel:" + SITE.phone, icon: "phone", label: "Call " + SITE.phone, mod: "phone" }
    ].filter(Boolean).map(function (it) {
      return '<a class="quick-bar__item quick-bar__item--' + it.mod + '" href="' + it.href + '"' +
        (it.ext ? ' target="_blank" rel="noopener noreferrer"' : "") +
        ' aria-label="' + esc(it.label) + '" title="' + esc(it.label) + '"><i data-icon="' + it.icon + '"></i></a>';
    }).join("");
    var bar = document.createElement("nav");
    bar.className = "quick-bar";
    bar.setAttribute("aria-label", "Quick contact");
    bar.innerHTML = '<a class="quick-bar__contact" href="' + url("contact/") + '" data-quick-contact' +
      ' aria-haspopup="dialog" aria-expanded="false">Contact Us</a>' + items;
    document.body.appendChild(bar);
  }

  /* ----- Quick-contact form box ([data-quick-contact]) ------------------ */
  /* A compact dark form that pops out beside the right-edge quick-contact
     bar (non-modal: no backdrop, the page stays usable). Fields are a short
     version of the Contact page form — name, phone, work email, organisation
     (all required; organisation is required by the lead backend) and an
     optional message — with placeholders as the visible labels (real labels
     stay for screen readers). It reuses wireLeadForm, so validation,
     Turnstile and the POST to SITE.leadEndpoint behave exactly like the full
     forms; intent "quick-contact" labels these leads in the CRM. The trigger
     keeps its href to contact/, so without JS (or with a modifier-click) it
     still goes to the full page. Turnstile's script loads on first open. */
  var qc = { box: null, body: null, last: null };
  // Country calling codes for the quick-contact phone field (India first =
  // default). Shown as "IN +91": flag emoji don't render on Windows.
  var PHONE_CODES = [
    ["IN", "+91"], ["US", "+1"], ["GB", "+44"], ["AE", "+971"], ["SA", "+966"],
    ["QA", "+974"], ["OM", "+968"], ["KW", "+965"], ["BH", "+973"], ["SG", "+65"],
    ["MY", "+60"], ["ID", "+62"], ["AU", "+61"], ["NZ", "+64"], ["CA", "+1"],
    ["DE", "+49"], ["FR", "+33"], ["NL", "+31"], ["IE", "+353"], ["CH", "+41"],
    ["ZA", "+27"], ["KE", "+254"], ["NG", "+234"], ["LK", "+94"], ["BD", "+880"],
    ["NP", "+977"], ["JP", "+81"], ["HK", "+852"], ["PH", "+63"]
  ];

  function qcBuild() {
    var o = document.createElement("div");
    o.className = "qc-pop";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-labelledby", "qc-title");
    o.setAttribute("hidden", "");
    o.innerHTML =
      '<div class="qc-pop__head">' +
        '<h2 id="qc-title" class="qc-pop__title">Contact Us</h2>' +
        '<button class="qc-pop__close" type="button" aria-label="Close contact form">&times;</button>' +
      "</div>" +
      '<div class="qc-pop__body" data-lead-wrap></div>';
    document.body.appendChild(o);
    o.querySelector(".qc-pop__close").addEventListener("click", qcClose);
    qc.box = o;
    qc.body = o.querySelector(".qc-pop__body");
  }

  function qcField(id, label, input) {
    return '<div class="field"><label class="sr-only" for="' + id + '">' + label + "</label>" + input + "</div>";
  }

  function qcForm() {
    return '<form class="lead-form qc-form" data-intent="quick-contact" novalidate>' +
      qcField("qc-name", "Full name (required)",
        '<input class="input" id="qc-name" name="name" autocomplete="name" required placeholder="Your name *">') +
      '<div class="field"><div class="qc-phone">' +
        '<label class="sr-only" for="qc-phone-code">Country code</label>' +
        '<select class="input qc-phone__code" id="qc-phone-code" name="phoneCode" autocomplete="tel-country-code">' +
          PHONE_CODES.map(function (c) { return '<option value="' + c[1] + '">' + c[0] + " " + c[1] + "</option>"; }).join("") +
        "</select>" +
        '<label class="sr-only" for="qc-phone">Mobile number (required)</label>' +
        '<input class="input" id="qc-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" required placeholder="Official mobile number *">' +
      "</div></div>" +
      qcField("qc-email", "Work email (required)",
        '<input class="input" id="qc-email" name="email" type="email" autocomplete="email" required placeholder="Official email *">') +
      qcField("qc-interest", "Product interest",
        '<select class="input" id="qc-interest" name="interest">' +
          ["Access Manager", "IamLogic IGA", "Both products", "IAM services & consulting"].map(function (v) {
            return '<option value="' + esc(v) + '"' + (v === "Both products" ? " selected" : "") + ">Interested in: " + esc(v) + "</option>";
          }).join("") +
        "</select>") +
      qcField("qc-company", "Organisation (required)",
        '<input class="input" id="qc-company" name="company" autocomplete="organization" required placeholder="Organisation *">') +
      qcField("qc-message", "Your requirements (optional)",
        '<textarea class="input" id="qc-message" name="message" rows="2" placeholder="Please explain your requirements"></textarea>') +
      '<input type="text" name="hp" class="lead-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="ts-widget" data-turnstile></div>' +
      '<p class="form-error-banner" data-form-error hidden>Something went wrong on our side. Please retry, or write to us directly at ' +
        '<a href="mailto:' + SITE.email + '">' + SITE.email + "</a>.</p>" +
      '<button class="btn btn--on-dark qc-form__submit" type="submit">Submit</button>' +
    "</form>";
  }

  function qcOpen(trigger) {
    if (!qc.box) qcBuild();
    if (!qc.box.hasAttribute("hidden")) { qcClose(); return; }   // tab toggles
    qc.last = trigger || document.activeElement;
    qc.body.innerHTML = qcForm();            // fresh form every time
    var form = qc.body.querySelector("form");
    wireLeadForm(form, true);
    qc.box.removeAttribute("hidden");
    void qc.box.offsetWidth;                 // reflow so the transition runs
    qc.box.classList.add("is-open");
    if (qc.last && qc.last.setAttribute) qc.last.setAttribute("aria-expanded", "true");
    form.querySelector("input").focus();
  }

  function qcClose() {
    if (!qc.box || qc.box.hasAttribute("hidden")) return;
    var form = qc.body.querySelector("form");
    if (form && form._tsId != null) turnstileRemove(form._tsId);
    qc.box.classList.remove("is-open");
    qc.box.setAttribute("hidden", "");
    qc.body.innerHTML = "";                  // drop anything typed but not sent
    if (qc.last && qc.last.setAttribute) qc.last.setAttribute("aria-expanded", "false");
    if (qc.last && qc.last.focus) qc.last.focus();
  }

  function wireQuickContact() {
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-quick-contact]") : null;
      if (!t || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!SITE.leadEndpoint) return;        // no backend: let the link go to contact/
      e.preventDefault();
      qcOpen(t);
    });
    // Escape, or a click anywhere outside the box (and its trigger), closes it.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && qc.box && !qc.box.hasAttribute("hidden")) qcClose();
    });
    document.addEventListener("mousedown", function (e) {
      if (!qc.box || qc.box.hasAttribute("hidden")) return;
      if (qc.box.contains(e.target)) return;
      if (e.target.closest && e.target.closest("[data-quick-contact]")) return;
      qcClose();
    });
  }

  /* ----- Card carousel ([data-carousel]) --------------------------------- */
  /* The track scrolls natively (swipe / trackpad / keyboard); this only wires
     the prev/next buttons and disables them at either end. */
  function wireCarousel(el) {
    var track = el.querySelector(".carousel__track");
    var prev = el.querySelector("[data-carousel-prev]");
    var next = el.querySelector("[data-carousel-next]");
    if (!track || !prev || !next) return;
    function step() {
      var card = track.firstElementChild;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
      prev.hidden = next.hidden = max <= 0; // everything fits — no arrows
    }
    prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ----- Boot ------------------------------------------------------------ */
  function init() {
    var header = document.getElementById("site-header");
    if (header) {
      header.className = "site-header";
      header.innerHTML = renderHeader();
      wireHeader(header);
    }
    var footer = document.getElementById("site-footer");
    if (footer) {
      footer.className = "site-footer";
      footer.innerHTML = renderFooter();
    }
    // Current year wherever requested
    Array.prototype.forEach.call(document.querySelectorAll("[data-year]"), function (el) {
      el.textContent = new Date().getFullYear();
    });
    // Lead forms
    Array.prototype.forEach.call(document.querySelectorAll("[data-lead-form]"), function (form) { wireLeadForm(form); });
    // Ungated downloads (/resources/downloads/) are plain GET forms to the
    // forms/asset function. Tell GTM which file was requested; nothing else.
    document.addEventListener("submit", function (e) {
      var form = e.target;
      if (!form.action || !/\/api\/forms\/asset$/.test(form.action) || !form.elements.id) return;
      (window.dataLayer = window.dataLayer || []).push({ event: "file_download", file_id: form.elements.id.value });
    });
    // Quick-contact bar (right edge) + its Contact Us dialog
    renderQuickBar();
    wireQuickContact();
    // Card carousels
    Array.prototype.forEach.call(document.querySelectorAll("[data-carousel]"), wireCarousel);
    // Icons
    injectIcons(document);
    // Analytics consent
    initConsent();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
