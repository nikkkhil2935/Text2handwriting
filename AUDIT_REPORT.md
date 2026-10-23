# TextToHandwriting.me — Full Application Audit

**Date:** 23 October 2026
**Scope:** whole repository (`main`), the built `dist/` output, and the live production origin
**Auditor:** Buffy (Freebuff), applying the account skills listed in §9
**Verdict:** The **current** codebase is in good shape technically, but **production is serving an older build**. That stale deployment is responsible for most of the regressions visible to users and to Lighthouse; the remaining issues below are real in `main`.

---

## 1. Executive summary

### 1.1 Live vs local scores (mobile, Lighthouse 13.x, simulated 4G, 1 run each)

| Metric | Live `texttohandwriting.me` | Current `dist/` (local server) | Comment |
|---|---:|---:|---|
| Performance | **71** | *(not comparable)* | Local run used a throwaway server with no brotli/HTTP2 — ignore its perf score |
| Accessibility | **75** | **100** | Live fails 7 a11y audits the repo has already fixed |
| Best Practices | **96** | **100** | Live console error from the old SVG arc path |
| SEO | **100** | **100** | Fine in both |
| LCP | **3.7 s** | — | Live needs ≤ 2.5 s |
| CLS | **0.201** | **0.001** | Live is 200× the repo baseline |
| TBT | **190 ms** | 30 ms | Live still passes (< 200 ms) |
| JS transferred | **393 KB / 24 requests** | 336 KB raw* | Repo baseline records 104.7 KB brotli |
| HTML transferred | 26 KB (brotli) | 230 KB raw (49 KB gzip) | Local server sends no compression |

\* local numbers are uncompressed and therefore only useful for a11y/BP/SEO/CLS.

### 1.2 What is good

- 50 pages build cleanly; `npm test` passes **34/34**; `scripts/verify-build.js` reports **0 errors** and 4 warnings (3 are the generated `/hindi` redirect stub lacking lang/description/h1; 1 is a missing `sitemap-0.xml`).
- The current island architecture is sound: `exporter`, `pdfjs`, `JSZip` and KaTeX are dynamically imported, fonts are self-hosted (40 woff2), and no ad SDK is loaded. Local CLS is **0.001**, TBT **30 ms**.
- Accessibility on the home page, contact page, blog index and blog posts is **100** in the current build.
- The Cloudflare Pages setup is fundamentally correct: static output, `_headers`, `_redirects`, `ads.txt`, `robots.txt`, `wrangler.jsonc`, canonical/hreflang/JSON-LD plumbing.
- Design is coherent: one hairline/mono system, dark-mode tokens, consistent radii and spacing (see §7 for weaknesses).

### 1.3 Top risks, in order

1. **Production is stale** — users get the pre-optimisation bundle and pre-fix accessibility.
2. **Unlabelled controls on four tool pages** — a11y 85–89 on Signature, Paper, Font Preview and Bulk pages in the current build.
3. **3,207 internal-link instances omit the trailing slash** the server requires, so almost every navigation takes an extra 308 round trip.
4. **`_headers` will send two conflicting `Cache-Control` values** for `/_astro/*` and `/fonts/*` once deployed.
5. **No CSP/HSTS**, and the consent banner cannot be withdrawn.
6. **225 KB HTML per page** because all CSS (~103 KB) is inlined on every page.
7. **Duplicate content is live right now** — 12 retired blog URLs and `/hindi/` return 200 with self-canonicals.

---

## 2. P0 — Production is an old build

This is the single most important finding: **what is deployed is not what is in `main`.**

Evidence collected on 23 Oct 2026:

| Signal | Live production | Current `dist/` |
|---|---|---|
| Main island | `ConverterApp.DtJlmqPk.js` — **394,477 B** | `ConverterApp.D_UZcS6-.js` — **137,085 B** |
| Initial JS shape | Eager `exporter.lg8Owzyr.js` (**202 KB**) + `client.js` (58 KB) + island (111 KB) | No `exporter` reference in HTML at all; **no modulepreloads** |
| CSS delivery | external `BaseLayout.D_jaJ6FJ.css` (20 KB) | inlined `<style>` (103 KB raw) |
| Fonts | Google Fonts CSS + `Inter` 47 KB + `JetBrains Mono` 21 KB + `Amiri` requested | one Inter request (still external), 60 KB self-hosted handwriting fonts |
| `favicon.svg` | **33 KB** | **429 B** |
| `/hindi/` | full duplicate Hindi page, canonical `/hindi`, **200** | Astro redirect stub → `/hi`, `noindex`, canonical `/hi` |
| Retired blog URL | full old article, self-canonical, **200** | “Redirecting to Consolidated Guide”, canonical → new slug, but **no meta-refresh and no noindex** |
| `_redirects` | **not in effect** (`/hindi` and old blog slug both 200 after one 308) | `dist/_redirects` present (2,987 B) |
| `_headers` caching | assets `max-age=14400, must-revalidate` | rules present (see §3.2 for the merge bug) |
| Console | `<path> attribute d: Expected arc flag` error | no console errors |

**Action:** fix the `_headers` merge bug (§3.2) first, then run `npm run deploy` (or the Pages Git integration) to ship `main`. Until then, every optimisation in `PERF_REPORT.md` is invisible to real users. This audit did **not** deploy anything.

After deploying, re-run:
```bash
npx lighthouse https://texttohandwriting.me/ --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile
```

---

## 3. Deployment, Cloudflare Pages, caching, security

### 3.1 `wrangler.jsonc`
- `compatibility_date: 2026-06-11` is four months old. For a static Pages project the runtime surface is small, but the workers best-practice is quarterly updates; move it to a current date on the next deploy.
- There are no `env` blocks, no `observability` (not applicable to static Pages), no bindings — correct for this app.
- `pages_build_output_dir` is correct; `npm run deploy` = build → `verify-build` → `wrangler pages deploy dist --branch main`. It does **not** run tests or a type check; add both before the deploy step (see §6.1).

### 3.2 `public/_headers` — two real bugs
Per [Cloudflare Pages header docs](https://developers.cloudflare.com/pages/configuration/headers/), a request matching multiple rules **inherits all of them**, and a header applied twice is **joined with a comma**. The current file applies `Cache-Control` twice to `/_astro/*` and `/fonts/*`:

```
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/*                     ← also matches /_astro/*
  Cache-Control: public, max-age=0, must-revalidate
```

After deploy, those assets will receive
`Cache-Control: public, max-age=31536000, immutable, public, max-age=0, must-revalidate` — conflicting directives whose behaviour is cache-dependent. Fix by detaching and re-setting:

```
/*.html
  Cache-Control: public, max-age=0, must-revalidate

/_astro/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
```
(Keep the global security headers in a `/*` block **without** `Cache-Control`, or use `! Cache-Control` in each specific block as above.)

Second bug: `https://text-to-handwriting.pages.dev*` is not a valid `_headers` source. Cloudflare’s documented form is `https://:project.pages.dev/*`. In practice Pages already returns `x-robots-tag: noindex` on `*.pages.dev` (verified live), so this rule is redundant — delete it or correct it.

Third, verified live: hashed assets are currently cached for **4 hours**, not a year.

### 3.3 Security headers
Live response has only: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.

Missing:
- **`Content-Security-Policy`** — the app runs several inline `<script is:inline>` blocks, one inline `onload`, GTM/GA, and (in future) AdSense. Start with `Content-Security-Policy-Report-Only` and explicit `'sha256-…'` hashes for the inline blocks, then enforce. At minimum: `default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`.
- **`Strict-Transport-Security`** — add `max-age=31536000; includeSubDomains; preload` once the custom domain is stable.
- `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin` are cheap additions.

No secrets, tokens or API keys exist in the repo or client bundle. The contact form uses `mailto:` and never posts to a server, so **no Turnstile/email service is warranted** here (see §9).

### 3.4 Redirect and URL-form consistency
- Cloudflare’s docs state redirects are always followed, even when an asset matches. The live site ignores `_redirects` entirely because that file is not in the deployed build — further proof of §2.
- Once deployed, `/hindi` and the 12 retired slugs will 301 correctly. The duplicate rules with and without a trailing slash are harmless but redundant (Pages normalises to the slash first).
- Current build emits **3,207 internal-link instances without a trailing slash** (across the 50 pages) vs 12 with one. Pages then 308s `/about-us` → `/about-us/`. That is one extra RTT on almost every click, and it splits crawl signals. Recommended fix: choose one form and enforce it.
  - **Simplest, matches existing links and sitemap:** set `build: { format: 'file' }` in [astro.config.mjs](astro.config.mjs), so `/about-us` is served directly with 200; then remove the trailing slash from canonical/hreflang/breadcrumb builders.
  - **Or keep directory output** and standardise on `/about-us/` everywhere (canonical, hreflang, nav, footer, related tools, blog cards). This is more edits but matches the current canonicals.

---

## 4. Performance

### 4.1 Live numbers are the ones that matter
Live mobile: FCP 3.2 s, **LCP 3.7 s**, **CLS 0.201**, TBT 190 ms, 24 requests, **393 KB JS**, 81 KB fonts, 22 KB CSS.
CLS culprits reported by Lighthouse: the editor panel mount (`div.flex.flex-col…`, shift 0.038) and WebFont swap for `ArchitectsDaughter.woff2`. Both are resolved in `main` (local CLS 0.001), again pointing to the stale deploy.

### 4.2 Current build’s performance profile
- `dist/index.html` is **230,445 B** raw / **49 KB gzip**, of which **103 KB is inline `<style>`** (79 KB average across all 50 pages). That CSS is re-downloaded on every page because it cannot be cached separately. The `inlineStylesheets: 'always'` decision in [astro.config.mjs](astro.config.mjs) trades one blocking request for ~4 MB of duplicated CSS across the site and a much larger HTML document.
  **Recommendation:** `inlineStylesheets: 'auto'` (or `'never'`) and let the single hashed CSS asset be cached; measure LCP before/after, since CLS is already 0.001.
- Lazy chunks are large but correctly deferred: `pdf.worker.min` 1.35 MB, `pdf` 334 KB, `katex` 260 KB, `jszip` 97 KB. There are **no `modulepreload`s** in the HTML, so they are only fetched on demand — good. Do not preload them.
- `og-image.png` is a **457,491 B JPEG** (1024×1024) with a `.png` extension. Social crawlers expect 1200×630 (Twitter `summary_large_image`), and the MIME/extension mismatch can break previews. Export a real 1200×630 PNG/WebP under ~150 KB.
- Google Fonts is still a third-party dependency: `fonts.googleapis.com` CSS + `fonts.gstatic.com` Inter. The `media="print" onload="this.media='all'"` trick avoids blocking but still causes FOUT and sends visitor IPs to Google (a GDPR concern in the EU). Self-host Inter alongside the other 40 fonts and drop the two `preconnect`s.
- Font preload of `ArchitectsDaughter.woff2` is correct and matches the default editor font.
- Homepage DOM is **~11,000 px tall on mobile** (footer starts at y≈10,949 px). It is a long SEO article below the tool; consider collapsing sections or moving the article to `/guide`, because the tool is the product and the article competes with it for attention and crawl budget.

### 4.3 Render worker
[public/workers/render.worker.js](public/workers/render.worker.js) is well-structured (OffscreenCanvas, seeded PRNG, pagination, transferable buffers, guarded `getImageData`). Two watch items if long-document jank appears:
- every debounce calls `prepareElementsForWorker(canvasElements)` on the main thread and posts the **entire text** to the worker; for 50-page documents this is repeated on each keystroke.
- fountain-pen mode sets `shadowBlur = 0.5` and `globalAlpha` **per glyph**, which is the most expensive path.
Current TBT (30 ms local, 190 ms live-stale) does not justify optimising this yet.

---

## 5. Accessibility

### 5.1 Page scores in the current build (Lighthouse, mobile)

| Page | A11y |
|---|---:|
| `/` | **100** |
| `/contact-us/` | **100** |
| `/blog/` | **100** |
| `/signature-generator/` | **89** |
| `/bulk-generator/` | **89** |
| `/handwriting-font-preview/` | **89** |
| `/notebook-paper-generator/` | **85** |

### 5.2 Unlabelled controls (P0/P1, current code)
Lighthouse `label` / `select-name` failures, all caused by `<label>`/`<span>` text that is not associated with its control (`htmlFor` missing, control not nested):

- [SignatureApp.tsx](src/components/signature/SignatureApp.tsx#L531) — “Cursive Script Style” select; font-size and slant range sliders ([L551](src/components/signature/SignatureApp.tsx#L551), [L565](src/components/signature/SignatureApp.tsx#L565)); stroke thickness slider ([L583](src/components/signature/SignatureApp.tsx#L583)); transparent-background checkbox ([L632](src/components/signature/SignatureApp.tsx#L632)).
- [PaperApp.tsx](src/components/paper/PaperApp.tsx#L482) — layout select, line-spacing range, two colour inputs, margin-line checkbox ([L548](src/components/paper/PaperApp.tsx#L548)), page-count number, page-size select ([L653](src/components/paper/PaperApp.tsx#L653)).
- [FontPreviewApp.tsx](src/components/fonts/FontPreviewApp.tsx#L33) — category select, font-size range ([L50](src/components/fonts/FontPreviewApp.tsx#L50)), line-height range ([L65](src/components/fonts/FontPreviewApp.tsx#L65)).
- [BulkApp.tsx](src/components/bulk/BulkApp.tsx#L749) — per-document “Font / Paper style / Ink Color / Font Size” controls use `<span>`; global ink/pen/size/messiness controls ([L846](src/components/bulk/BulkApp.tsx#L846), [L873](src/components/bulk/BulkApp.tsx#L873)); delimiter input label lacks `htmlFor` ([L632](src/components/bulk/BulkApp.tsx#L632)).

Fix: add `id` + `htmlFor` (or `aria-label`) to each. This alone should return these pages to 100.

### 5.3 Contrast failures (verified ratios against the theme tokens)
| Where | Pair | Ratio | Requirement |
|---|---|---:|---|
| Font comparison table, 9 pages incl. home | `text-green-500` #22c55e on #fafafa | **2.18:1** | 4.5:1 |
| Same table | `text-yellow-500` #eab308 on #fafafa | **1.84:1** | 4.5:1 |
| Contact “Direct Developer Inbox” | `text-green-600` #16a34a, 10 px, on canvas | **3.16:1** | 4.5:1 |
| Paper preset badge in **dark mode** | `text-white` on `bg-primary` #ededed | **1.17:1** | 4.5:1 |

- The table colours are in [index.astro](src/pages/index.astro#L177) and the eight locale pages (e.g. [en.astro](src/pages/en.astro#L210)).
- The PaperApp badge hardcodes `bg-white/20 text-white` ([PaperApp.tsx](src/components/paper/PaperApp.tsx#L431)); in dark mode `--color-primary` flips to near-white, making the label invisible. Use `text-on-primary` / `bg-on-primary/20`, which follow the theme.
- Body/mute tokens themselves are fine: `#595959` on `#fafafa` = **6.71:1**, link `#005bd3` = **5.85:1**.

### 5.4 Structural and interaction gaps (not caught by Lighthouse)
- **No skip link** and `<main>` has no `id` ([BaseLayout.astro](src/layouts/BaseLayout.astro#L504)). Keyboard users must tab through the full desktop nav, language menu, theme button and mobile drawer.
- **Mobile drawer stays focusable when closed**: it is translated off-screen with `translate-x-full` but not `hidden`/`inert`/`aria-hidden`, so Tab reaches invisible links ([BaseLayout.astro](src/layouts/BaseLayout.astro#L386)). Add `inert`, `aria-hidden`, focus trap and Escape-to-close.
- **Menus are hover/click only**: no Escape handling, no `aria-controls`, no `focus-within` opening. The `group-hover` CSS still exposes them to mouse only.
- **Toasts are silent**: [ConverterApp.tsx](src/components/converter/ConverterApp.tsx#L1749), [BulkApp.tsx](src/components/bulk/BulkApp.tsx#L14), [SignatureApp.tsx](src/components/signature/SignatureApp.tsx#L363) render a plain `div` — no `role="status"`, no `aria-live`. Copy/export/render results are never announced. The “rendering” state has no `aria-busy`.
- **No `prefers-reduced-motion` anywhere** (verified: zero occurrences in `src`/`public`). `html.scroll-smooth`, `animate-ping` on toasts, `animate-pulse` status dots, `transition-all` and the hero gradient blur all ignore the user setting. Add a global `@media (prefers-reduced-motion: reduce)` block and use `motion-safe:` variants.
- **28 `outline-none` utilities**; several inputs keep only a hairline border change as focus indication ([contact-us.astro](src/pages/contact-us.astro#L90), blog search, bulk inputs). Use `focus-visible:ring-2` consistently.
- **Touch targets**: 16×16 px ink swatches in the converter (Lighthouse `target-size` on the stale build), 10 px cookie buttons, 6 px signature swatches.
- **Headings**: 404 page jumps `h1 → h3` ([404.astro](src/pages/404.astro#L22)); cookie banner uses `h4` with no dialog semantics.
- **`theme-color` meta is missing** and there is no `color-scheme` meta (the CSS handles `color-scheme`, which is good).
- **i18n**: many `aria-label`s in [ConverterApp.tsx](src/components/converter/ConverterApp.tsx#L1901) are hard-coded English while the visible UI is translated. On `/ar` (RTL) this is a mixed-language screen-reader experience.

---

## 6. SEO, content, structured data

### 6.1 Canonical / hreflang / sitemap conflict
There are three different URL conventions in production today:

| Surface | Form | Actual server response |
|---|---|---|
| Internal links (3,207 instances) | `/about-us` | 308 → `/about-us/` |
| Canonical on most pages | `/about-us/` | 200 |
| Canonical on `/en`, `/hi`, … (`canonicalUrl` prop) | `/en` | **308 → `/en/`** |
| `hreflang` (`BaseLayout`) | `/en/` | 200 |
| `@astrojs/sitemap` output (35 URLs) | `/en` | 308 |
| `BreadcrumbList` items | trailing slash | 200 |

A canonical must be the final 200 URL. On the eight locale homepages it currently points at a redirect. [en.astro](src/pages/en.astro#L55) (and hi/es/fr/de/pt/id/ar) hard-code `canonicalUrl="https://texttohandwriting.me/en"`; [BaseLayout.astro](src/layouts/BaseLayout.astro#L21) appends a slash for every other page. Pick one convention (§3.4) and generate it from a single helper.

### 6.2 The custom sitemap is dead code
[src/pages/sitemap.xml.ts](src/pages/sitemap.xml.ts) is never shipped: `@astrojs/sitemap` writes `dist/sitemap.xml` and overwrites it. Consequences:
- the curated list (which excludes `/hindi` and retired slugs, and emits `xhtml:link` alternates) is lost;
- the live sitemap has **no `lastmod`** and lists slugless URLs that 308;
- `robots.txt` advertises both `/sitemap.xml` and `/sitemap-index.xml`, while `sitemap-index.xml` points back to `sitemap.xml` — a one-entry index around a non-index file. Delete one route and one line.

Recommendation: either configure `@astrojs/sitemap` properly (`i18n`, `serialize` for priority) and delete the custom route, or disable the integration for `/sitemap.xml` and deploy the custom route. Do not ship both.

### 6.3 Retired content and duplicate titles
- `getStaticPaths` in [blog/[slug].astro](src/pages/blog/%5Bslug%5D.astro#L7) still **builds 12 retired articles** as “Redirecting to Consolidated Guide” pages. They all share one `<title>`, are indexable and are only saved by `_redirects`.
- `canonicalUrl` is passed correctly and the built page canonicalises to the new slug — good. But the page also renders `<head slot="head">` with a meta-refresh, and `BaseLayout` has **no head slot**, so that markup is discarded. Verified: 0 `http-equiv="refresh"` and 0 `noindex` in the built retired page, which is therefore a 200 indexable page titled “Redirecting…”.
- Live today: those 12 URLs plus `/hindi/` return 200 with self-canonicals — genuine duplicate content until the redeploy.

### 6.4 Metadata length and structure
- **28 of 50** titles exceed 60 characters; **17 of 50** meta descriptions fall outside ~70–160 characters (e.g. `/en` = 167, `/de` = 161, `/blog/best-handwriting-fonts-2026-guide` = 161, retired pages = 58).
- `BlogPosting` JSON-LD lacks `image`, `dateModified` and `mainEntityOfPage`; `author.url` uses a trailing-slash URL that 308s.
- **`datePublished` is not a date.** Every post stores `date: "Updated October 2026"` in [blog-data.ts](src/lib/blog-data.ts#L38) and copies it straight into JSON-LD ([blog/[slug].astro](src/pages/blog/%5Bslug%5D.astro#L43)). The rendered value is `"datePublished":"Updated October 2026"`, which is invalid schema.org — Google cannot parse it. Add ISO `date` (`2026-10-12`) per post and a separate human display string; the UI also shows the identical “Updated October 2026” for every article, so there is no real freshness signal.
- `FAQPage` is emitted on `/`, `/en`, `/hi`, `/ar`… and `/faq` with the same 14 English Q&As. Google now limits FAQ rich results to authoritative government/health sites, so this adds bulk without a rich result; the duplicate English FAQ on localized pages is also a quality signal problem.
- Locale pages duplicate large blocks of English copy (font table, steps) with translated headings — acceptable for a tool, but be aware for AdSense “low-value content” review (see [ADSENSE_CONTENT_AUDIT.md](ADSENSE_CONTENT_AUDIT.md)).
- `Organization`/`WebSite` schema is emitted on every page with the same two blocks; harmless but redundant.

### 6.5 Routing edge cases
- [hindi.astro](src/pages/hindi.astro) uses `Astro.redirect('/hi', 301)` *and* contains a full HTML document. In static output Astro ignores the markup and emits its own redirect stub (`title: Redirecting to: /hi`, `noindex`, canonical `/hi`). It works, but it exists twice (Astro stub + `_redirects`). Deleting the page and relying on `_redirects` is cleaner.
- `404.html` is built and served with 404 (verified). It has no `noindex` meta, which is fine for a 404 status.
- `500.astro` exists; Pages only uses it with Functions, so it is effectively dead for this static project.

---

## 7. Design / frontend

**Strengths:** a deliberate Vercel-derived system — near-white canvas, one ink CTA, stacked hairline borders, mono eyebrows, consistent 4 px spacing, dark tokens that flip globally. The tool chrome is compact and the paper preview is the visual centre. This does not read as a generic template.

**Weaknesses:**
- **Type is too small in places**: `text-[9px]` (logo subtitle), `text-[10px]` labels, `text-[11px]` body in cards. At 9–10 px, contrast and legibility fail even when the ratio technically passes; it also drives the `target-size` problems.
- **All-caps mono headings everywhere** flatten hierarchy: the H1, H2 and card titles all read at the same volume. Reserving uppercase+mono for eyebrows/labels (as [DESIGN.md](DESIGN.md) intends) would restore hierarchy. Note the token drift between DESIGN.md (`--color-link #0070f3`, body `#4d4d4d`) and the implementation (`#005bd3`, `#404040`); update the doc or the tokens.
- **Homepage is 11,000 px tall** on mobile; the tool is above the fold but the article becomes a second product page. Consider a `/guide` route and a short “how it works” block on `/`.
- **Dark mode gaps**: hardcoded `text-white`/`bg-white/20` ([PaperApp](src/components/paper/PaperApp.tsx#L431)), `bg-blue-50 dark:bg-blue-950/40` pairs are fine, but the color tokens must be used for anything on `bg-primary`.
- **`transition-all` in ~40 places** (all files) — list properties instead (`transition-colors`, `transition-transform`) to avoid animating layout.
- **No `focus-visible` language on most buttons**; only RelatedTools has a proper ring. This is the single cheapest visual-quality upgrade.
- Copy is generally clear and specific (“Draft Email in App”, “300 DPI (3x Quality)”), though the homepage “Zero Cloud Telemetry” claim contradicts the consent-gated GA and the Cloudflare beacon (§8).

### 7.1 UX checklist findings (ui-ux-pro-max)
- **Mobile body text is 12 px.** The long homepage article, blog prose and contact form use `text-xs md:text-sm` = 12 px on phones (16 px is the readability floor; sub-16 px inputs also trigger iOS focus-zoom). Raise body copy to 16 px and inputs to ≥ 16 px.
- **Touch targets below 44 px**: 16×16 ink/colour swatches in the converter and signature maker, 24 px toolbar buttons, 28 px preset chips, 10 px cookie-banner buttons, 12 px footer links. Extend hit areas with padding rather than enlarging visuals.
- **Long documents are not saved.** Only presets and theme persist to `localStorage` ([ConverterApp](src/components/converter/ConverterApp.tsx#L827)); a refresh, crash or accidental tab close loses the typed assignment. Add an opt-in local draft autosave (no upload — consistent with the privacy claim) and restore it on load.
- **Bulk delete has no undo.** Deleting a queued document ([BulkApp](src/components/bulk/BulkApp.tsx#L149)) is immediate; the converter’s “Clear sheet” does use `window.confirm` ([ConverterApp](src/components/converter/ConverterApp.tsx#L1325)). Add undo or confirm for bulk deletes.
- **No `autocomplete` on the contact form** (0 occurrences site-wide): add `autocomplete="name"` / `"email"` (and `spellcheck="false"` on email) to reduce typing and password-manager noise.
- **Missing mobile interaction defaults**: no `touch-action: manipulation`, no `overscroll-behavior: contain` on the drawer/menus, no safe-area padding (`env(safe-area-inset-*)`) on the fixed cookie banner / mobile drawer, and `min-h-screen` instead of `min-h-dvh` on the shell.
- **Loading feedback**: async rendering and export show spinners, but silent 300 ms+ operations (PDF text extraction, batch render) have no progress or skeleton state; add one when they exceed ~1 s.

---

## 8. Privacy, consent, ads

1. **Consent cannot be withdrawn.** [CookieConsent.astro](src/components/common/CookieConsent.astro#L44) shows the banner only when `localStorage['cookie-consent']` is unset. After “Decline” the banner never returns; after “Accept” there is no way to revoke. GDPR/ePrivacy requires withdrawal to be as easy as consent. Add a persistent “Cookie settings” link in the footer that clears the key and reopens the banner, and a granular toggle (analytics vs advertising) before AdSense goes live.
2. **No `aria-live`/dialog semantics** on the banner, `h4` heading, 10 px buttons — see §5.4.
3. **Cloudflare Web Analytics loads before consent.** The live network trace shows `static.cloudflareinsights.com/beacon.min.js` (10 KB). It is cookieless, but it is a third-party request fired without consent and it is **not mentioned** in the privacy policy. Disclose it or disable Pages Web Analytics.
4. **Claims vs behaviour.** Homepage §09 says “Zero Cloud Telemetry”, while GA4 (`G-TEY89MX99W`) loads after consent and CF analytics loads always. Reword to “no document content leaves your browser” rather than “zero telemetry”.
5. **AdSense:** `google-adsense-account` meta and `ads.txt` are present, but `AdSlot.astro` is a disabled stub and [ads.ts](src/config/ads.ts) has placeholder slot IDs with `enabled: false`. That is consistent (no ads served), but the privacy policy describes DART/AdSense as active. Either enable ads with real slot IDs or soften the policy. When enabling, keep the `contain: layout`/fixed-height reservation the old audit recommends to protect CLS.
6. **Contact form is safe by design**: `mailto:` only, no server, no PII stored, no spam surface. **Do not add Turnstile** — there is nothing to protect server-side.

---

## 9. Skills ledger (what was applied, what did not apply)

| Skill | Applied? | Outcome |
|---|---|---|
| **web-perf** | Yes | Lighthouse mobile live + local, Core Web Vitals, network trace, CLS culprits, codebase bundle analysis (§4) |
| **web-design-guidelines** | Yes | Fetched the live guidelines file and checked it against the layout, forms, animation, typography, touch and dark-mode rules (§5, §7) |
| **workers-best-practices** | Yes (scoped) | Static Pages project: no Worker runtime concerns (streaming, floating promises, DO, bindings). Reviewed `wrangler.jsonc`, compatibility date, secrets, observability (§3) |
| **wrangler** | Yes | Validated Pages deploy command, `_headers`/`_redirects` semantics against current Cloudflare docs (§3.2, §3.4) |
| **frontend-design** | Yes (account + project-local) | Design critique: type scale, hierarchy, dark mode, focus, homepage length (§7) |
| **ui-ux-pro-max** (project-local `.agents/skills`) | Yes | Ran the 10-category UX checklist against the tool pages: body-text size, 44 px targets, destructive actions, autosave, autofill, mobile interaction defaults (§7.1) |
| **agent-browser** (project-local) | Not needed | The audit used Lighthouse + `curl` + the DOM/network data from those runs; no interactive browser session was requested |
| **tailwind-4-docs** (project-local) | Not initialized | The skill's licensed docs snapshot (`references/docs/`) is absent; v4 syntax was reviewed from the code and build output instead. Run its `sync_tailwind_docs.py --accept-docs-license` to enable full retrieval |
| **turnstile-spin** | Evaluated, not needed | No server-side form or auth surface; a `mailto:` form gains nothing from Turnstile |
| **cloudflare-email-service** | Evaluated, not needed | No transactional email; contact flow opens the user’s mail client |
| agents-sdk, durable-objects, sandbox-sdk, sites_*, cloudflare-email, hyperframes*, canvas, create-*, loop, review-* | Not applicable | No agents, DOs, sandboxes, video, canvas artifacts or managed Sites in this repo |

**Also checked, no issue found:** `robots.txt` (correctly disallows /404,/500), `ads.txt` format, `site.webmanifest` icons, 404 status, mailto encoding, no XSS sinks (`set:html` only consumes local trusted data; KaTeX HTML is rendered into an offscreen SVG and rasterised), `URL.createObjectURL` revocation, worker cleanup on unmount, no hard-coded secrets.

---

## 10. Code quality, testing, maintainability

1. **No type checking.** `typescript` is not a dependency, `npx tsc` is unavailable, and `astro build` does not type-check `.astro`/`.tsx`. Add `typescript` + `@astrojs/check` and a `check` script; wire it into `deploy`.
2. **Deploy pipeline runs no tests.** `deploy` = build → verify-build → upload. Add `npm test` (and the new check) before upload; add a CI workflow (GitHub Actions) for PRs.
3. **Test coverage is library-only**: 34 tests across `src/lib/xml`, `fonts`, `paper-pdf`, `scripts/lib/sitemap`. No component tests and no browser tests for the editor (typing → render → PDF), signature, paper or bulk flows. The highest-value additions are a Playwright smoke test for “type → export PDF” and an axe scan of the four tool pages.
4. **Dead/duplicated code**: custom sitemap route (§6.2), `hindi.astro` + `_redirects` (§6.5), `AdSlot.astro` stub + `ads.ts` config, `500.astro`, the unused `PDF`/`exporter` import path in the old build (fixed locally), and `post-step2-*`/`baseline-*` Lighthouse JSONs (**9.1 MB**) committed at the repo root.
5. **i18n**: 1,569-line [i18n.ts](src/lib/i18n.ts) is hand-maintained; missing keys silently fall back to English, and aria-labels are hard-coded (see §5.4). Add a key-completeness test.
6. **README is the Astro starter boilerplate** ([README.md](README.md)) — it tells a new contributor to delete `Welcome.astro` and links to Astro docs. Replace with: what the app is, `npm install/dev/build/test`, deploy command, Cloudflare Pages setup, where fonts live, and the content/redirect policy.
7. **Repo hygiene**: `DESIGN.md` is a generic Vercel design-system export (token drift noted), `ADSENSE_CONTENT_AUDIT.md`/`PERF_REPORT.md` describe states that are no longer live, and the root is littered with benchmark JSON. Move reports to `docs/` and benchmarks to `benchmarks/`.
8. **`vitest.config.ts`** includes `src/**/*.test.tsx` but there are none; environment is `node`, so DOM components cannot be tested without adding jsdom/happy-dom.
9. **Font licensing**: 40 Google fonts are self-hosted. Confirm each OFL/Apache license text ships with the woff2 files (or is listed on `/website-credit`) — OFL requires the license to accompany redistribution.

---

## 11. Prioritised remediation plan

### Ship first (hours)
1. **Fix `_headers` merging** with `! Cache-Control` (§3.2) and correct/remove the `pages.dev` rule — do this before the next upload so conflicting cache directives never reach the edge.
2. **Deploy `main`** to Pages and confirm `/hindi` and the 12 retired slugs now 301, assets return 1-year cache, and the a11y score returns to 100.
3. **Label the four tool pages’ controls** (§5.2) — ~40 attributes, restores 85–89 → 100.
4. **Fix contrast**: replace `green-500`/`yellow-500` table values with `emerald-700`/`amber-700` (or text + icon), fix the PaperApp dark-mode badge to `text-on-primary`, darken the contact status green.
5. **Pick one URL form** and generate canonical, hreflang, breadcrumbs, sitemap, nav and footer from it (§3.4/§6.1).

### Next (days)
6. Add CSP (report-only first), HSTS, COOP/CORP.
7. Add skip link, `main id`, drawer `inert`/focus trap/Escape, toast `role="status" aria-live="polite"`, global `prefers-reduced-motion` handling, `focus-visible` rings.
8. Consent: footer “Cookie settings”, withdrawal, granular analytics/ads, disclose Cloudflare analytics, fix the “zero telemetry” copy.
9. Replace `og-image.png` with a real 1200×630 PNG < 150 KB; self-host Inter and remove Google Fonts/preconnects.
10. Remove retired slugs from `getStaticPaths`; delete `/hindi` page; delete the custom sitemap or the integration — not both.
11. `inlineStylesheets: 'auto'` + measure LCP; add tests/typecheck to deploy; rewrite README.

### Later
12. Per-page metadata lengths, FAQ/BlogPosting schema cleanup, locale copy review.
13. Playwright + axe component/browser tests; move benchmark JSON out of the repo root.
14. Consider splitting the 11k-px homepage article into `/guide`.

---

## 12. Verification log (commands run)

```
npm test                                  → 4 files, 34/34 passing
npm run build                             → 50 pages, 11.9 s
node scripts/verify-build.js              → 50 pages, 0 errors, 4 warnings
node scripts/check-seo.js                 → canonical/hreflang extracted; mismatch found
npx tsc --noEmit                           → TypeScript is not installed (finding)
npx lighthouse <live> --form-factor=mobile → 71 / 75 / 96 / 100
npx lighthouse <local a11y pages>          → 100 / 100 / 100 / 85–89
curl -I <live URLs>                        → 308 trailing-slash redirects, 4 h asset cache, no CSP/HSTS
```

**Not verified:** desktop Lighthouse on the current build; Firefox/Safari rendering; real-device INP; signed-in/AdSense states (no account access). The local performance score is not reported because the throwaway static server does not compress or use HTTP/2.
