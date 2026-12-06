<div align="center">

# Text to Handwriting

**A browser-based document editor and handwriting rendering engine.**

Turn typed text into customizable handwritten-style documents, with realistic pen effects, automatic pagination, mathematical formulas, and high-resolution exports.

[![Live website](https://img.shields.io/badge/Live%20website-texttohandwriting.me-2563eb?style=flat-square)](https://texttohandwriting.me/)
[![Production quality](https://github.com/nikkkhil2935/Text2handwriting/actions/workflows/quality.yml/badge.svg)](https://github.com/nikkkhil2935/Text2handwriting/actions/workflows/quality.yml)
[![Browser quality](https://github.com/nikkkhil2935/Text2handwriting/actions/workflows/browser-quality.yml/badge.svg)](https://github.com/nikkkhil2935/Text2handwriting/actions/workflows/browser-quality.yml)

![Astro](https://img.shields.io/badge/Astro-7-BC52EE?style=flat-square&logo=astro&logoColor=white)
![React](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white)

[Try the converter](https://texttohandwriting.me/) · [Report an issue](https://github.com/nikkkhil2935/Text2handwriting/issues) · [Project updates](https://github.com/nikkkhil2935/Text2handwriting/pulls?q=is%3Apr+is%3Amerged)

</div>

---

## Overview

Text to Handwriting is an independently built web product that combines a document editor, procedural handwriting simulation, and client-side document generation. It is designed for creating study notes, worksheets, creative letters, printable paper, and other documents that benefit from a handwritten appearance.

Rather than simply applying a handwriting font to a text block, the application lays out content across pages and introduces controlled variations in character position, angle, spacing, baseline, and ink appearance. A dedicated browser worker performs the canvas rendering, while the editor handles document composition and export.

The application does not require an account, a database, or a server-side document rendering API. The core conversion and export pipeline runs in the user's browser.

### Product milestone

The site recorded **411,000+ HTTP requests in a 30-day period**, as reported by the maintainer from Cloudflare analytics in October 2026. This is a historical request count, not a count of unique users or a current traffic measurement.

The project is actively maintained, with improvements to rendering reliability, browser compatibility, performance, search visibility, and privacy controls.

## Contents

- [Features](#features)
- [Tools and routes](#tools-and-routes)
- [How to use the converter](#how-to-use-the-converter)
- [Architecture](#architecture)
- [Rendering engine](#rendering-engine)
- [Import and export pipeline](#import-and-export-pipeline)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Testing and CI](#testing-and-ci)
- [Deployment](#deployment)
- [Performance and SEO](#performance-and-seo)
- [Privacy and security](#privacy-and-security)
- [Limits and troubleshooting](#limits-and-troubleshooting)
- [Contributing](#contributing)
- [Maintainer and licensing](#maintainer-and-licensing)

## Features

| Area | Capabilities |
| --- | --- |
| Document editing | Live preview, inline text formatting, alignment, lists, undo/redo, and manual page breaks |
| Handwriting fonts | Self-hosted catalog of 20+ fonts, categorized by style, with custom font uploads |
| Paper design | Ruled, grid and plain paper options, configurable margins and custom background images |
| Typography | Adjustable font size, line height, letter spacing, word spacing and baseline offset |
| Ink and realism | Ink colors, pen textures, character jitter, rotation, baseline drift, messiness and seeded variation |
| Embedded content | Images, sketches, LaTeX equations and hand-drawn-style tables |
| Document import | Local extraction of selectable text from PDFs |
| Pagination | Automatic page layout and explicit page-break markers |
| Export | PNG page images, ZIP archives and multi-page PDFs with selectable output quality |
| Bulk processing | Multiple documents, delimited text, CSV and text-file imports, shared settings and per-document overrides |
| Local preferences | Saved presets and explicit save, restore and delete controls for a text draft |
| Internationalization | Localized converter routes and translated interface strings |

## Tools and routes

| Tool | Description |
| --- | --- |
| [Main converter](https://texttohandwriting.me/) | Compose, customize, preview and export handwritten-style documents. |
| [Bulk generator](https://texttohandwriting.me/bulk-generator/) | Process a collection of documents with shared or individual settings. |
| [Assignment formatter](https://texttohandwriting.me/assignment-formatter/) | Format study materials and assignments where digital handwriting is permitted. |
| [Text to cursive](https://texttohandwriting.me/text-to-cursive/) | Explore cursive handwriting styles. |
| [Signature generator](https://texttohandwriting.me/signature-generator/) | Create decorative signatures for your own use. |
| [Notebook paper generator](https://texttohandwriting.me/notebook-paper-generator/) | Generate printable notebook-style paper. |
| [Font preview](https://texttohandwriting.me/handwriting-font-preview/) | Compare handwriting fonts before choosing a style. |
| [Blog](https://texttohandwriting.me/blog/) | Guides and articles about handwriting and document formatting. |
| [FAQ](https://texttohandwriting.me/faq/) | Product usage and common questions. |

Localized landing routes include English, Hindi, Spanish, French, German, Portuguese, Indonesian and Arabic. Glyph coverage depends on the selected font; a translated interface does not imply that every font supports every script.

## How to use the converter

1. Open the [live converter](https://texttohandwriting.me/) and enter text, paste notes or import a PDF containing selectable text.
2. Choose a handwriting font, ink color and paper style.
3. Adjust typography, margins and realism settings until the preview matches the desired appearance.
4. Add images, tables, sketches or mathematical formulas where needed.
5. Review the generated pages and insert manual page breaks if necessary.
6. Select the export format and output quality, then download the document.

### Example document

```text
**Introduction**

This document demonstrates handwritten-style formatting.
Use the editor to adjust the paper and ink settings.

---page break---

**Conclusion**

The second section starts on a new page.
```

The editor supports its own lightweight formatting syntax, including bold (`**text**`), italic (`*text*`) and underline (`__text__`). It is not intended to be a complete Markdown renderer.

## Architecture

The project uses Astro for static pages and React islands for interactive tools. The document pipeline runs inside the browser, independently of the hosting infrastructure.

```mermaid
flowchart TD
    A["Static Astro pages"] --> B["React converter / bulk editor"]
    C["Typed text or local file"] --> B
    D["Font, paper and realism settings"] --> B
    B --> E["Prepare render payload and assets"]
    E --> F["Browser Web Worker"]
    G["Self-hosted fonts"] --> F
    F --> H["OffscreenCanvas: layout and drawing"]
    H --> I["PNG page buffers"]
    I --> J["Live page preview"]
    I --> K["Client-side export"]
    K --> L["PNG / ZIP / PDF download"]
```

### Architectural decisions

| Decision | Reason and trade-off |
| --- | --- |
| Static generation | Keeps public content available as HTML without a runtime application server. Interactive functionality still requires browser JavaScript. |
| React islands | Isolates interactive editing from informational pages; the main converter uses idle hydration. |
| Web Workers | Moves expensive layout and drawing away from the UI thread. Worker startup and asset transfer still carry overhead. |
| OffscreenCanvas | Allows canvas operations in the worker; compatible browser APIs are required. |
| Local document processing | Avoids a server-side document upload and generation pipeline, but rendering speed and memory depend on the user's device. |
| Self-hosted fonts | Gives the application control over font delivery and avoids a third-party font CDN dependency for bundled fonts. |
| Raster PDF export | Preserves the rendered handwriting appearance; exported PDF pages are images rather than inherently searchable vector text. |

## Rendering engine

The renderer is implemented in [public/workers/render.worker.js](public/workers/render.worker.js), with document preparation and UI coordination in [ConverterApp.tsx](src/components/converter/ConverterApp.tsx).

### Layout and drawing

1. Register the selected font in the worker where supported.
2. Validate the document text, page dimensions, scale and printable area.
3. Parse text into formatted words and embedded asset references.
4. Measure text and determine available line segments around positioned elements.
5. Wrap content and paginate it using font metrics, line spacing and margins.
6. Draw the paper background, text, embedded assets and applicable visual effects.
7. Encode each page as PNG and return transferable page buffers to the caller.

### Handwriting realism

The renderer uses a Mulberry32 pseudorandom number generator for controlled variation. The realism settings influence multiple aspects of drawing:

- Horizontal and vertical jitter.
- Character and word rotation.
- Line angle and baseline drift.
- Ink appearance and pressure-related variation.
- Messiness and applicable smudge or texture effects.

A fixed nonzero seed helps reproduce a particular variation pattern when the same inputs and assets are used. Identical output across all browsers, fonts or rendering resolutions is not guaranteed.

This is procedural handwriting simulation, not a generative AI model, handwriting recognition engine, or a system for authenticating penmanship.

### Preview and export lifecycle

The interactive editor debounces preview requests, assigns a request ID to each render and discards obsolete responses. It can terminate superseded preview workers to avoid unnecessary work. High-resolution export uses a separate worker, with timeout and cleanup handling, so preview and download operations have distinct lifecycles.

The worker response protocol includes a request identifier:

| Response | Fields |
| --- | --- |
| Success | `type: 'success'`, `requestId`, `pages` (PNG ArrayBuffers) |
| Error | `type: 'error'`, `requestId`, `message` |

Illustrative minimal worker call (from a browser on the running application):

```js
const worker = new Worker('/workers/render.worker.js');

worker.onmessage = ({ data }) => {
  console.log(data.type, data.requestId, data.pages?.length, data.message);
  worker.terminate();
};

worker.onerror = () => worker.terminate();

worker.postMessage({
  requestId: 1,
  text: 'Hello, handwritten world!',
  fontName: 'Architects Daughter',
  fontUrl: '/fonts/neat/ArchitectsDaughter.woff2',
});
```

See [the worker implementation](public/workers/render.worker.js) for the full payload and defaults.

## Import and export pipeline

| Operation | Implementation |
| --- | --- |
| PDF import | PDF.js extracts selectable text, groups text items by line and inserts page-break markers between source pages. |
| Mathematical content | KaTeX supports mathematical formula preview and preparation for rendering. |
| Embedded assets | The converter prepares image and other canvas elements for the worker. |
| PNG export | Rendered page buffers are converted to downloadable image blobs. |
| ZIP export | JSZip packages generated images or bulk document outputs into archives. |
| PDF export | pdf-lib embeds PNG page images in a PDF document using the selected paper dimensions. |
| Bulk processing | The bulk editor coordinates document rendering and supports combined PDF and separate-PDF archive exports. |

PDF exports support A4, Letter and Legal dimensions. Higher output quality increases pixel count and memory usage. Imported scanned PDFs require OCR before import; PDF.js text extraction is not OCR.

Relevant source: [converter](src/components/converter/ConverterApp.tsx), [bulk editor](src/components/bulk/BulkApp.tsx), [export helpers](src/lib/exporter.ts) and [font catalog](src/lib/fonts.ts).

## Technology stack

| Layer | Technologies |
| --- | --- |
| Site framework | Astro, Vite |
| Interactive interface | React, TypeScript, Tailwind CSS, Lucide React |
| Rendering | Web Workers, OffscreenCanvas, Canvas 2D, FontFace |
| PDF import | pdfjs-dist |
| PDF generation | pdf-lib |
| Archive generation | JSZip |
| Mathematics | KaTeX |
| Browser persistence | localStorage |
| Unit and regression tests | Vitest |
| Browser automation | Playwright |
| CI and dependency maintenance | GitHub Actions, Dependabot |
| Deployment | Cloudflare Pages, Wrangler |

Dependency versions and runtime requirements are defined in [package.json](package.json) and its lockfile.

## Repository structure

Selected paths from the current repository:

```text
.
├── .github/
│   ├── workflows/
│   │   ├── quality.yml
│   │   └── browser-quality.yml
│   ├── dependabot.yml
│   └── pull_request_template.md
├── e2e/
│   └── converter.spec.mjs
├── public/
│   ├── fonts/
│   ├── workers/
│   │   └── render.worker.js
│   ├── _headers
│   └── robots.txt
├── scripts/
│   └── verify-build.js
├── src/
│   ├── components/
│   │   ├── bulk/BulkApp.tsx
│   │   ├── converter/ConverterApp.tsx
│   │   └── common/CookieConsent.astro
│   ├── data/faq.ts
│   ├── layouts/BaseLayout.astro
│   ├── lib/
│   │   ├── exporter.ts
│   │   ├── fonts.ts
│   │   ├── i18n.ts
│   │   ├── katex-loader.ts
│   │   ├── production-regression.test.ts
│   │   └── worker-limits.test.ts
│   ├── pages/
│   │   ├── index.astro
│   │   └── sitemap.xml.ts
│   └── styles/global.css
├── astro.config.mjs
├── package.json
├── package-lock.json
├── playwright.config.mjs
└── wrangler.jsonc
```

## Getting started

### Prerequisites

- Node.js **22.12.0 or newer**, as specified in the package manifest.
- npm and Git.
- A modern browser supporting the rendering APIs used by the application.

No database provisioning or private API keys are required for the core converter.

### Local development

```bash
git clone https://github.com/nikkkhil2935/Text2handwriting.git
cd Text2handwriting
npm ci
npm run dev
```

Open **http://localhost:4321**.

### Production build

```bash
npm run build
node scripts/verify-build.js
npm run preview
```

The static production output is generated in `dist/`.

### Commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from the committed lockfile. |
| `npm run dev` | Start Astro's development server. |
| `npm run build` | Generate static production assets. |
| `npm run preview` | Serve the generated production build locally. |
| `npm test` | Run Vitest tests once. |
| `node --check public/workers/render.worker.js` | Check worker JavaScript syntax. |
| `node scripts/verify-build.js` | Validate the generated site. |
| `npm run astro -- --help` | View Astro CLI commands. |
| `npm run deploy` | Build, verify and deploy to the configured Cloudflare Pages production branch. |

## Testing and CI

### Unit and production regression checks

```bash
npm test
node --check public/workers/render.worker.js
npm run build
node scripts/verify-build.js
npm audit --audit-level=high
```

The repository includes coverage for sitemap consistency, canonical URL conventions, worker error response identifiers, and rejection of invalid or excessive rendering inputs. The build verification script inspects generated HTML and site metadata.

### Browser regression tests

Playwright is installed separately by the browser CI workflow. To reproduce its setup locally:

```bash
npm ci
npm run build
npm install --no-save --package-lock=false @playwright/test@1.58.2
npx playwright install chromium firefox webkit
npx playwright test
```

On Linux CI environments, use `npx playwright install --with-deps chromium firefox webkit` to install required system dependencies.

The [Playwright configuration](playwright.config.mjs) launches the local preview server automatically. Its projects include desktop Chromium, desktop Firefox and an iPhone 13 mobile WebKit configuration. Mobile WebKit is emulation, not physical-device validation.

The [browser suite](e2e/converter.spec.mjs) checks editor hydration, canonical metadata, PNG worker output and request IDs, sitemap availability and reachability of major tools.

### Continuous integration

| Workflow | Purpose |
| --- | --- |
| [Production quality](.github/workflows/quality.yml) | Dependency installation, Vitest, worker syntax, build, build verification and high-severity dependency audit. |
| [Browser quality](.github/workflows/browser-quality.yml) | Production build and browser regression checks; retains failure traces as artifacts. |
| [Dependency updates](.github/dependabot.yml) | Automated dependency maintenance configuration. |

Workflow badges show live GitHub Actions status. They are not a claim that every possible user flow or security scenario has been tested.

## Deployment

The repository is configured for **Cloudflare Pages**. The application uses Astro's static output mode, with the production domain configured in [astro.config.mjs](astro.config.mjs).

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output | `dist` |
| Production branch | `main` |
| Pages project in Wrangler config | `text-to-handwriting` |
| Canonical domain | `https://texttohandwriting.me` |

### Deploy through Wrangler

For authorized maintainers, authenticate to the correct Cloudflare account and deploy:

```bash
npx wrangler login
npm run deploy
```

The deploy script builds and verifies the output before invoking Wrangler Pages deployment. The target Pages project must exist or be configured in your Cloudflare account. For a fork, use your own project and update the domain configuration before deploying; do not deploy to the maintainer's production project.

Other static hosts can serve the generated output, but their MIME types, headers, caching and routing rules should be configured and checked separately.

## Performance and SEO

### Performance design

- Pre-rendered HTML for informational content and localized pages.
- Idle hydration for the main React converter island.
- Background rendering through Web Workers.
- Debounced previews, stale response rejection and superseded worker cleanup.
- Self-hosted fonts and lazy loading of heavier PDF and mathematics modules.
- Transferable page buffers and cleanup of temporary object URLs where implemented.
- Long-lived cache rules for hashed build assets, with revalidation for worker scripts and HTML.

### Search visibility

- Page-specific titles, descriptions and canonical URLs.
- Open Graph metadata and structured data.
- SoftwareApplication and FAQPage markup on the main converter.
- XML sitemap, robots directives and multilingual alternate links.
- Consistent trailing-slash URLs.
- Build-time validation of generated page metadata and links.

See [BaseLayout](src/layouts/BaseLayout.astro), [sitemap generator](src/pages/sitemap.xml.ts) and [cache/header configuration](public/_headers). These are engineering measures, not a guarantee of Lighthouse scores, search rankings or indexing.

## Privacy and security

Document content is processed locally by the core rendering and export pipeline. This does not mean the website makes no network requests: static assets, hosting logs, and consent-dependent analytics or advertising integrations are separate from document processing.

- No account or server-side document storage is required for the core converter.
- Presets can be retained in browser local storage.
- Text draft storage is explicit: users can save, restore or remove a draft on their device. Local storage is not encrypted document storage.
- Cookie settings can be revisited through the consent controls.
- Imported content and rendering settings are subject to resource limits.
- Worker errors and timeouts are handled by the application.
- The Cloudflare headers configuration includes MIME-sniffing protection, same-origin framing and restrictions on camera, microphone and geolocation permissions.

Read the [privacy policy](https://texttohandwriting.me/privacy-policy/) and [terms](https://texttohandwriting.me/terms-and-conditions/) for product policies. Avoid including sensitive content in public bug reports, screenshots or reproduction files.

## Limits and troubleshooting

### Current implementation limits

| Input or resource | Guard |
| --- | --- |
| PDF import | 25 MB maximum file size; 250 pages maximum |
| Extracted or rendered text | 500,000 characters |
| Rendered document | 250 pages |
| Render resolution | 25 million pixels per page |
| Custom font upload | 5 MB |
| Custom background image | 15 MB; 20 megapixels |
| Bulk file import | 5 MB |
| CSV import | Up to 500 documents, as described by the importer |

These guards are upper bounds, not recommended document sizes. Lower limits may be practical on mobile devices because multiple high-resolution canvases and buffers can consume substantial memory.

### Common problems

| Problem | What to try |
| --- | --- |
| PDF import returns no text | Check whether the PDF contains selectable text. Run OCR externally for scanned documents. |
| Font fails to render | Choose another bundled font, reload the page or verify that an uploaded font is valid and covers the desired script. |
| Preview stalls or export fails | Reduce document length, resolution or embedded image size. Retry with a current browser. |
| Exported PDF text cannot be selected | This is expected for raster-image PDF pages. Retain the original text for accessible/searchable content. |
| Saved draft is unavailable | Use the original browser and device; private browsing, cleared site data or storage restrictions can prevent recovery. |
| Local preview cannot start | Verify Node.js version, install dependencies with npm ci, and check whether port 4321 is already in use. |

Use the project for legitimate creative and educational purposes. Do not use it to impersonate someone, forge signatures or misrepresent digitally generated work as physical handwriting where that is prohibited.

## Contributing

Bug reports and suggestions are welcome through [GitHub Issues](https://github.com/nikkkhil2935/Text2handwriting/issues).

For a proposed change, use a separate branch, keep the scope focused, document reproduction steps and add relevant regression tests. Run the local quality checks before opening a pull request. For rendering changes, test multiple pages, mobile layouts, fonts and export settings, not only the default preview.

Possible future improvements (not current feature claims):

- Broader end-to-end coverage for PDF imports, exports and draft recovery.
- Memory and rendering benchmarks on physical low-end mobile devices.
- More accessibility testing and improved keyboard workflows.
- Better automated visual comparison of generated handwriting pages.

Please report suspected security issues privately to the maintainer where possible rather than publishing exploit details or confidential data.

## Maintainer and licensing

**[Nikhil Mahendra Patil](https://github.com/nikkkhil2935)** — independent developer and maintainer.

[GitHub profile](https://github.com/nikkkhil2935) · [Live website](https://texttohandwriting.me/) · [Contact](https://texttohandwriting.me/contact-us/)

No root LICENSE file was found when this documentation was prepared. Public source visibility does not by itself grant permission to redistribute or reuse the project. Consult the maintainer regarding reuse, and review the applicable licenses for third-party dependencies and bundled fonts.

---

<div align="center">

Built as an independent web product, with a focus on practical browser engineering and document rendering.

[Visit Text to Handwriting](https://texttohandwriting.me/)

</div>
