# CLAUDE.md

Guidance for AI agents and developers working in this repository. Read this
first, then `README.md` for the human-oriented editing walkthrough.

## What this is

The **IamLogic** marketing website. Plain **HTML + CSS + JS**. No framework, no
bundler, no Node server, **no build step**. What you edit is what ships — edit a
file and refresh the browser.

## Run it locally

Serve with a static server — do **not** open files with `file://` (the shared
header/footer won't load). Paths are relative, so serving the repo root works,
and so does serving it from any subpath (see "Paths are RELATIVE" below).

```bash
python3 -m http.server 4599     # then open http://localhost:4599
# or: npx serve .
```

## Layout

```
index.html                        Home page
404.html                          Not-found page
<route>/index.html                Every route is a folder + index.html
                                  (about/, pricing/, products/access-manager/,
                                   solutions/<slug>/, compliance/<slug>/,
                                   blog/<slug>/, resources/<sub>/, …)
sitemap.xml, robots.txt           SEO
favicon.svg                       Brand logomark favicon (modern browsers)
favicon.ico                       Raster fallback favicon
apple-touch-icon.png              180×180 iOS home-screen icon
.publishignore                    Repo files never published (notes, functions/,
                                  tooling) — see "Deploy"
.nojekyll                         (keeps GitHub Pages from processing the site)

assets/
  styles.css        ALL styling. Hand-written, sectioned (see header comment),
                    driven by CSS variables in the :root { … } block.
  main.js           SINGLE SOURCE for the header + footer, the quick-contact
                    bar (built from SITE: Contact Us, LinkedIn, YouTube,
                    WhatsApp, email, phone — a right-edge tab at >=1310px,
                    a bottom bar below that),
                    nav data, dropdown /
                    mobile-nav behaviour, lead-form logic, the icon set, and
                    consent-gated analytics (Google Tag Manager).
  booking-modal.js  The Microsoft Bookings appointment modal — self-contained,
                    included only on pages that trigger it (see "Analytics,
                    consent & booking" below).
  fonts/            Self-hosted Source Sans 3 (no external font requests).
  *.svg             Product / platform illustrations.

functions/          Lead-form backend (DigitalOcean Functions) — deployed
                    separately from the static site, see "Lead forms" below.

reckoner/           Infra Reckoner — the sizing / cost estimator. A COMPILED
                    app, not hand-written like the rest of the site. Read
                    reckoner/DEVELOPERS.md before touching it.
```

## The Infra Reckoner is different from the rest of this site

Everything above applies to the hand-written marketing site. `reckoner/` is the
one exception: it is the **built output** of a Vite/React app whose source is
**not in this repo**, served at `reckoner/cloud/` and `reckoner/on-prem/`
(two byte-identical copies of each asset). `reckoner/` itself is retired:
its `index.html` is a copy of `404.html` (paths one level deeper — keep it in
sync), and its `sw.js` is a self-destructing worker that must stay published
(never delete, 404 or redirect it — see `reckoner/DEVELOPERS.md` §2).

Two things bite people, both covered in **`reckoner/DEVELOPERS.md`**:

- Changes made here are string edits against minified JavaScript, and are wiped
  whenever someone rebuilds from the real source. The whole edit set is data in
  `reckoner/tools/reckoner-patches.js`; `--apply` restores it.
- Each deployment has a Workbox service worker that precaches its assets by
  content hash. Edit a bundle without re-stamping those hashes and returning
  visitors keep the old version. Run
  `node reckoner/tools/sw-revisions.js --apply` after **any** edit under
  `reckoner/`, before committing.

Both scripts are plain Node with no dependencies and are developer tools only —
they add no build step, and nothing in the shipped site loads them.

## The three files that control almost everything

1. **`assets/main.js`** — an IIFE (`"use strict"`). Near the top are the only
   things you normally edit here:
   - `SITE` — name, email, phone, address, and `leadEndpoint` (see forms below).
   - `NAV` — header navigation. A `groups` entry renders a dropdown; a bare
     `href` entry is a plain link.
   - `FOOTER_COLUMNS` — footer link columns.
   - `ICONS` — the icon registry (SVG inner paths).
   - `GTM_CONTAINER_ID` — the Google Tag Manager container ID (see
     "Analytics, consent & booking" below).
   Edit these and **every page updates at once**, because the header/footer are
   injected into each page's `<header id="site-header">` / `<footer id="site-footer">`.

2. **`assets/styles.css`** — change colours/spacing/fonts by editing the CSS
   variables in `:root { … }` (e.g. `--indigo-800` is the brand colour, `--ink`,
   `--line`, `--surface-muted`). Everything else references these tokens, so
   don't hard-code colours. Reusable component classes (`.section`, `.container`,
   `.card`, `.btn`, `.check-list`, `.faq`, `.section-heading`, `.band-dark`, …)
   are documented section-by-section in the file.

3. Each **`index.html`** — page content only. Compose from the existing
   component classes rather than inventing new markup patterns.

## Paths are RELATIVE — the site must work at any base

This is the most important convention. **Never use root-absolute links**
(`/assets/…`, `/about/`). All internal links are **page-relative** so the site
runs unchanged at a domain root, a project subpath (`…/IAMLOGIC_WEBSITE/`), or
any other mount point. The prefix depends on the page's folder depth:

| Page | Depth | Prefix |
|------|-------|--------|
| `index.html`, `404.html` | 0 | `./` |
| `about/index.html` | 1 | `../` |
| `products/access-manager/index.html` | 2 | `../../` |

`assets/main.js` computes the site root at runtime from its own
`<script src="…assets/main.js">` (itself relative) into a `ROOT` var, and every
injected header/footer link goes through `url(path)` = `ROOT + path`. So nav
data in `NAV` / `FOOTER_COLUMNS` is stored **root-relative without a leading
slash** (e.g. `href: "contact/"`), and `main.js` prefixes it per page. Active-nav
state compares `new URL(url(href), location.href).pathname` so it holds at any base.

**Always climb to the root, then descend** — write `../../blog/other-post/`,
never `../other-post/` or a bare `child/`. Production (DigitalOcean) serves a
page at `/blog` without adding the trailing slash, which shifts the base one
level up: a full climb still lands on the root (extra `../` stop there), but a
partial one points at the wrong folder and 404s. Same-folder and sibling links
were rewritten this way site-wide after the October 2026 audit.

CSS `url(fonts/…)` is relative to the stylesheet already — leave it.

## Page anatomy (copy this when adding a page)

Every page is a folder with an `index.html`. Copy an existing page **at the same
depth** so the `../` count is already right, then edit content. Skeleton (shown
for a depth-2 page — use `./` at root, `../` one deep):

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>… — IamLogic</title>
  <meta name="description" content="…">
  <link rel="icon" href="../../favicon.ico" sizes="32x32">
  <link rel="icon" href="../../favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../../apple-touch-icon.png">
  <meta name="theme-color" content="#3a2a85">
  <link rel="preload" href="../../assets/fonts/source-sans-3-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../assets/styles.css">
  <script src="../../assets/main.js" defer></script>
</head>
<body>
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-T5LC3HBB"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->
  <a class="skip-link" href="#main">Skip to main content</a>
  <header id="site-header"></header>       <!-- filled by main.js -->
  <main id="main">
    <!-- page sections here; in-page links also use ../../ etc. -->
  </main>
  <footer id="site-footer"></footer>       <!-- filled by main.js -->
</body>
</html>
```

The GTM `<noscript>` block is a static fallback for JS-disabled visitors and
is **not** consent-gated (unlike the JS-loaded GTM container in `main.js` —
see "Analytics, consent & booking" below) since it can't run any consent
check itself. Every page includes it immediately after `<body>`. If the GTM
container ID ever changes, update the `id=` query param here on all pages
(it's a plain string, not sourced from `main.js`).

When you add a page, also:
- add it to `sitemap.xml` (with a `<lastmod>` date),
- give it Open Graph / X share tags — copy the block under
  `<!-- Open Graph / X — share cards for this page -->` from any page, set
  its title/description/url, and point `og:image` at a 1200×630 PNG in
  `assets/og/` (`<path-with-dashes>.png`; same style as the existing cards:
  logo, section eyebrow, the page's H1, its URL),
- link to it from `NAV` / `FOOTER_COLUMNS` in `assets/main.js` (root-relative,
  no leading slash) if it should be reachable from the chrome.

**Blog posts** — copy an existing `blog/<slug>/index.html`. The side column
(`.article-rail`) is three `.rail-seg` stages that pin one after another on
desktop (contents for 2 screens, related boxes for 2, then the CTA to the
end — heights in `styles.css`). It holds, in order: the table of contents
(`[data-toc]`, empty — `assets/blog.js` builds it), "Related resources"
(hand-picked links), "Related articles" (`[data-related-posts]` — blog.js
refills it from the `/blog/` listing: every post in the same topic family —
Identity Governance and Compliance count as one family, see `RELATED_FAMILY`
— then the latest posts if that gives fewer than 4; up to 6 shown; the static
list is only the no-JS fallback) and the `.rail-cta` box
(copy the Access Manager version — "Secure Every Login with Access Manager"
— for access-management posts, or the IGA version — "Automate Governance with
IamLogic IGA" — for governance/compliance posts; then rewrite its four ticks
for the post's own topic, kept to claims the product page makes; then
"Request a Demo" and "Contact Us"; below 1120px blog.js copies that box into
the article, after the body and before the FAQs, and hides the side-column one). So a new post must also get
a card on `blog/index.html` (with its `data-category` and `<time datetime>`),
or it won't appear in other posts' related articles. Update the three cards on
the home page's "From the blog" section by hand.

> **`404.html` caveat:** the host can serve it at any URL depth, so its relative
> assets only resolve for top-level misses; a deep miss renders it unstyled.
> Inherent to relative-path static hosting — accept it, don't "fix" it by
> hard-coding an absolute base.

## Icons

Written as `<i data-icon="name"></i>` and drawn from the `ICONS` registry in
`assets/main.js`. To add one, add an entry (its SVG inner paths) to `ICONS`.

## Lead forms (demo / contact / pricing / partner application)

Add `data-lead-form` to a `<form>` to wire up client-side validation (see
`/demo/`) — every field marked `required` on the form is enforced (not just
name/email/company), with inline errors and focus-on-first-invalid-field.
Submissions POST JSON (`{ name, email, company, phone, interest, message,
intent, hp, token, website, itRevenuePercent }`) to `SITE.leadEndpoint` in
`assets/main.js`; `intent` (`data-intent` on the `<form>`: `demo`, `contact`,
`quote`, `partner`, `quick-contact`) tells the leads apart in the CRM.

Two deliberate exceptions to this repo's "no backend, self-hosted only" rule
power this, both scoped narrowly to the lead forms:

- **`functions/`** — a small Node backend (DigitalOcean App Platform
  Functions, `functions/packages/forms/lead/index.js`), deployed as its own
  component alongside the static site. It verifies Cloudflare Turnstile
  server-side, then creates the lead in **IamLogic CRM** (a separate app,
  `https://crm.iamlogic.com/crm`; Zoho CRM is no longer used) by POSTing to
  its intake address `/crm/api/public/leads` with a shared secret
  (`CRM_LEAD_TOKEN` on the functions component = `LEAD_INTAKE_TOKEN` in the
  CRM's `.env`), so the secret never reaches the browser. The page the form
  was on (the request's Referer) goes along as `page`. If the CRM doesn't
  accept the lead, the visitor sees the "email us directly" error. The CRM
  stores it as an unassigned lead (source "Website", tagged with the intent)
  and emails it to the To/CC lists in the CRM's Settings → Email → Website
  leads. It does **not** add a build step to the site itself — the
  HTML/CSS/JS still ships unbuilt. `SITE.leadEndpoint` assumes the functions
  component is routed at `/api`. Partner applications also send `website`
  and `itRevenuePercent`; their `interest` select is the partner track.
- **Cloudflare Turnstile script** (`challenges.cloudflare.com/turnstile/v0/api.js`,
  never in a page's HTML: `main.js` injects it on demand, so it stays out of
  page load (PageSpeed). A `[data-lead-form]` with a `[data-turnstile]` box
  loads it on the visitor's first focus or tap in the form; the quick-contact
  form box — the right-edge bar's "Contact Us" tab, `[data-quick-contact]` —
  and the case-study download modal load it when opened. The quick-contact
  box is a shortened contact form posting to the same endpoint with
  `intent: "quick-contact"`. Don't add the script tag to pages) — the one
  external CDN script in the site. Unavoidable: no hosted captcha can be
  self-hosted. Replace the placeholder `TURNSTILE_SITEKEY` in `assets/main.js`
  (currently Cloudflare's public "always passes" test key) with your real
  site key, and set `TURNSTILE_SECRET` as an encrypted env var on the
  functions component.

If `SITE.leadEndpoint` is unset, or the backend is unreachable, a submission
shows an error banner prompting the visitor to email directly instead.

## Gated case-study downloads

`resources/case-studies/` follows the same "no backend, self-hosted only"
exception as the lead forms, extended one step further: `assets/case-study-modal.js`
opens an accessible modal for any `[data-cs="<id>"]` trigger (see the
"Download PDF" buttons on the case-study listing cards and the "Download as
PDF" callouts on each individual case-study page), captures name/work
email/company + Turnstile, and POSTs to `functions/packages/forms/download`
— a second Functions action alongside `forms/lead`. That function verifies
Turnstile, creates the lead in IamLogic CRM the same way as `forms/lead`
(intent `case-study-download`, plus the case study's title and the consent
time; a CRM hiccup is logged but doesn't block the download), then presigns
a short-lived (2-minute) URL to the requested PDF in a
**private DigitalOcean Spaces bucket** (`ASSETS` in that file maps each
`id` to a Spaces object key and a display title — add a new PDF by adding an
entry there and uploading the file to Spaces under that exact key; nothing
else references the file). Requires four more encrypted env vars on the
functions component beyond `TURNSTILE_SECRET` and `CRM_LEAD_TOKEN`: `SPACES_KEY`, `SPACES_SECRET`,
`SPACES_BUCKET`, `SPACES_REGION` (see `functions/project.yml`'s header
comment). The site itself still ships unbuilt — only the functions component
gained a dependency (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`).
Until Spaces is configured and the real PDFs are uploaded, submitting the
form still captures the lead but the presigned link will 404.

`resources/downloads/` is the ungated counterpart, for plain marketing
collateral (whitepaper, product brochures, a slide deck) rather than
case-study PDFs — no modal, no lead capture. Each "Download" button is a
plain GET `<form action="/api/forms/asset">` with a hidden `id` input (a
form, not a link, so crawlers don't follow and report the redirect), pointing at a third Functions
action, `forms/asset`: given `?id=`, it looks up the Spaces object key in
that file's `ASSETS` map and issues an HTTP 302 redirect straight to a
short-lived (2-minute) presigned URL — no Turnstile check, no CRM lead.
It reuses the same Spaces credentials already configured for
`forms/download` (`SPACES_KEY`/`SPACES_SECRET`/`SPACES_BUCKET`/
`SPACES_REGION`/`SPACES_ENDPOINT`), so no additional env vars are needed —
just upload each file to the bucket under the exact key listed in `ASSETS`.

## Analytics, consent & booking

Three more deliberate exceptions to the "self-hosted only" rule.

- **Google Tag Manager** — wired up in `assets/main.js`, no per-page script
  tags needed since `main.js` already loads on every page. Consent-gated
  (opt-in): the container doesn't load for a first-time visitor until they
  click "Accept" on the cookie bar, which appears once per visitor (choice
  persisted in `localStorage`, reopenable from the footer's "Cookie settings"
  link) — a returning visitor whose stored choice isn't "denied" loads it
  immediately, no re-prompt. Rejecting best-effort clears cookies commonly
  set by tags configured inside the container (`ANALYTICS_COOKIES` in that
  file). `GTM_CONTAINER_ID` near the top of `main.js` is the real container
  ID (Tag Manager → your container, format `GTM-XXXXXXX`). Whatever tags
  (GA4, Clarity, etc.) are configured inside that GTM container are managed
  entirely in the Tag Manager UI, not in this repo — if finer-grained
  consent (Google Consent Mode) is needed, configure it there. Every page
  also carries GTM's static `<noscript><iframe>` fallback right after
  `<body>` (see "Page anatomy" above) — unlike the JS loader, it's **not**
  consent-gated, since plain HTML can't run a consent check.
  **Production only:** `PRODUCTION_HOSTS` in `main.js` (`iamlogic.com`,
  `www.iamlogic.com`). On any other host — the GitHub Pages staging copy,
  localhost — GTM never loads, even after "Accept", and `main.js` switches
  the page's robots meta to `noindex, nofollow` (GitHub Pages can't send an
  X-Robots-Tag header, and `robots.txt` doesn't apply at a project subpath).
  Add a host there if production ever moves.
  Successful lead-form submissions (and gated case-study downloads) push
  `{ event: "generate_lead", form_intent }` to the dataLayer — never on a
  button click, and with no personal data. Ungated download forms
  (`/resources/downloads/`) push `{ event: "file_download", file_id }` on
  submit. The matching triggers, GA4 event tags and key-event setting live
  in the Tag Manager / GA4 UIs.
- **Microsoft Bookings iframe** — `assets/booking-modal.js` is a separate,
  self-contained file (unlike everything else, which lives in `main.js`) so
  it can be dropped onto only the pages that need it, the same way the
  Turnstile script is scoped to specific pages. It embeds your published
  Bookings URL (the `BOOKINGS` array's `url`, at the top of the file) in an
  iframe inside a modal dialog, and opens for any `data-book` element or a
  link to `#book-a-call`. Currently included via
  `<script src="../assets/booking-modal.js" defer></script>` on `/demo/` and
  `/contact/` — add the same tag to any other page that gets a `data-book`
  trigger, or the click silently does nothing.
  `BOOKINGS` holds one entry today; the chooser step and "back" button are
  dead code until a second entry is added (they re-appear automatically). A
  `url` containing the literal string `PLACEHOLDER` shows a friendly
  "coming soon" card instead of a broken iframe.
- If the Bookings page is ever republished, update the `url` in
  `assets/booking-modal.js`; nothing else references it.

`privacy/index.html` documents the GTM-loaded analytics cookies — keep it in
sync if the analytics setup changes materially (still marked "draft for legal
review" pending counsel sign-off).

## Deploy

Upload the folder to any static host (GitHub Pages, Netlify, Cloudflare
Pages, S3, nginx) **minus the paths in `.publishignore`**. Nothing to build,
and no per-host base config — paths are relative (see above).

**Never publish repo internals.** Developer notes (`CLAUDE.md`, `AGENTS.md`,
`README.md`, `reckoner/DEVELOPERS.md`), the form backend's source
(`functions/`), tooling (`reckoner/tools/`, `.github/`) and `.gitignore` are
listed in `.publishignore`, and both deploys delete them before publishing:
staging in `.github/workflows/staging.yml`, production through the
DigitalOcean static-site component's build command (the same one-liner:
`tr -d '\r' < .publishignore | grep -Ev '^[[:space:]]*(#|$)' | xargs rm -rf --`).
Add any new internal file or folder to `.publishignore` — not to the two
deploy configs. After a change, check that the listed paths return 404 on
both sites. Never put a secret value in the repo (it is public on GitHub):
secrets are runtime env vars on the Functions component.

Staging is GitHub Pages at
`https://uniqueperform-development-repositories.github.io/IAMLOGIC_WEBSITE/`,
published from the `seo_development` branch. Production is `https://iamlogic.com`
on DigitalOcean App Platform (app `iamlogic-website-2026`, static-site
component built from `main`).

`functions/` deploys separately as a Functions component in the same
DigitalOcean App Platform app, routed at `/api` (Create/Edit App → Add
Component → Function, pointing at the `functions/` directory). It only needs
to exist wherever the lead forms are actually used in production — it plays
no part in serving the static pages.

Server-side redirects for retired pages live in the App Platform app spec
(`ingress.rules[].redirect`), not in this repo: `/resources/datasheets/` →
`/resources/downloads/` (301). The page folder stays as a meta-refresh stub
so any other host, and staging, still forwards visitors. Cloudflare rules
don't currently reach iamlogic.com.

## Conventions & guardrails for agents

- **No dependencies, no build tooling for the site itself.** Don't introduce
  npm packages, a framework, or a bundler into the static site. If a task
  seems to need one, stop and ask first. (`functions/` is a narrow, documented
  exception — see "Lead forms" above — not a precedent for adding more.)
- **Keep everything self-hosted**, with documented exceptions: the Cloudflare
  Turnstile script used by the lead forms (see "Lead forms" above), Google
  Tag Manager, and the Microsoft Bookings iframe (see "Analytics, consent &
  booking" below). No other external CDN scripts, fonts, or stylesheets —
  fonts are bundled in `assets/fonts/`.
- **Use page-relative links, never root-absolute** (`../assets/…`, not
  `/assets/…`) — see "Paths are RELATIVE" above. This is what lets the site run
  at any base.
- **Reuse existing component classes and CSS tokens** instead of adding one-off
  styles or inline colours.
- **No `#` URLs in links** (the `#main` skip link is the one exception). An
  in-page action — open a dialog, jump to a section, cookie settings — is a
  `<button type="button">` (`.btn` or `.link-button`), not `href="#…"`. Blog
  table-of-contents entries are buttons built by `assets/blog.js`; article
  breadcrumbs are Home / Blog / title (no category level), and structured
  data never uses `#fragment` item URLs.
- **Header/footer/nav/contact live only in `main.js`** — never hard-code them
  into individual pages (the Contact page duplicates address info intentionally).
- **After edits, verify by loading pages in the local server** above and
  checking the browser console — there are no automated tests.
