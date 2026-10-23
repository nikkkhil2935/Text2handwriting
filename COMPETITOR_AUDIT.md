# TextToHandwriting.me — Competitor Audit & Feature Strategy

**Date:** 23 October 2026
**Scope:** the 8 live products competing for "text to handwriting" demand, the demand signals around them, this repository's actual feature set, and a prioritised feature plan.
**Method:** competitor pages read directly; mobile Lighthouse on three competitors; HTML/script weight fetched over the wire; demand data from third-party Semrush estimates (India, Sep 2026) and app-store review pages, collected by web research. Vendor feature counts are the vendors' own published claims. Single-run Lighthouse numbers are directional, not lab-grade.

**Verdict:** this app already has the best *rendering engine* in the category, but it is still selling "a converter". The winning move is not more fonts — it is turning the engine into a **structured assignment studio** (cover page → index → Q&A → print-ready PDF) with *personal* handwriting and *document import*, while keeping the free / no-watermark / client-side position that every paid competitor cannot match.

---

## 1. Market snapshot

### 1.1 The demand is "assignment", not "converter"

Third-party Semrush estimates for India, September 2026:

| Query | Est. monthly searches | Evidence |
|---|---:|---|
| handwritten assignment | **27,100** | texttohandwriting.com ranks #3; 21% of its keyword traffic |
| how to make handwritten assignment | **14,800** | texttohandwriting.com ranks #2; 15% of its traffic |
| handwriting text generator | 3,600 | direct generator intent |
| convert text to handwriting | 2,900 | core conversion phrase |
| "handwritten text" | 74,000 | ambiguous: generating *or* transcribing handwriting |

Estimated traffic for the closest competitor: **167.82K visits/month** (`texttohandwriting.com`) and **16.32K** (`texttohandwriting.in`). Sources: [Semrush .com overview](https://www.semrush.com/website/texttohandwriting.com/overview/), [Semrush .in overview](https://www.semrush.com/website/texttohandwriting.in/overview/).

The lesson: traffic is won by owning the **assignment** phrase cluster and the formats teachers actually ask for, not by ranking for "text to handwriting converter" alone.

### 1.2 Why now

- Professors are moving some assessment back to in-class handwriting in response to generative AI, while noting accommodation and workload problems ([Inside Higher Ed, June 2025](https://www.insidehighered.com/news/deep-dives/2025/06/17/amid-ai-plagiarism-more-professors-turn-handwritten-work)).
- Student AI use for homework rose from 48% to 62% between May and December 2025 ([RAND, March 2026](https://www.rand.org/news/press/2026/03/student-use-of-ai-for-homework-rises-as-concerns-grow.html)). Demand for a *handwriting formatting* tool grows alongside it — but the product must be positioned for legitimate uses (formatting your own draft, notes, worksheets, accessibility), never as an AI-detection bypass. That positioning is also what AdSense review rewards.

### 1.3 Monetisation reality

| Model | Who | Price |
|---|---|---|
| Subscription, page quotas | HandtextAI | $5.99 / $9.99 / $19.99 per month (150 / 600 / 2,000 pages); $3.99–$12.99 monthly equivalent annually |
| Subscription | Realistic Handwriting | $4.99/month or $39.99/year; free 5 docs × 3 pages |
| Credits / watermark-free export | Handwriting AI | $4.99–$39.99 one-time packs; $5.99–$19.99 monthly |
| Free, ad-supported | iLoveNote (ex-EditPad) | ads; premium removes ads |
| Free, no watermark | 10015, Pi7, HandwritingTool, texttohandwriting.com | $0 |

Free is table stakes, and paid competitors charge only $4–20/month — there is no room for a paywall on the core converter. The defensible free offer is **no watermark + no page limits + local processing**, monetised by ads and later by optional power-user extras (class packs, personal-font export, embeds), not by crippling exports.

---

## 2. Competitor matrix

Ranked by verified product breadth. "Not listed" means not found on the pages checked — not proof of absence.

| # | Product | Free / paid | Fonts | Papers | Import | Math | Assignment / exam | Batch | Signature | Languages | API |
|---|---|---|---|---|---:|---|---|---|---|---|---|
| 1 | [HandtextAI](https://handtextai.com/) | Free tier; $5.99–19.99/mo | 10 free, **95** paid | "all papers" paid, desk scenes | **PDF, DOCX, PPTX, images** (paid) | editor equations | page-format controls, no exam template verified | long docs, no batch jobs | no | not stated | **yes** ([docs](https://docs.handtextai.com/api-reference/endpoints/generate-handwritten-text)) |
| 2 | [10015](https://10015.io/tools/text-to-handwriting-converter) | Free | **35** + draw-your-own alphabet → **OTF download** | **26** + upload | paste from Word/PDF | no | no exam layout | multipage, no batch jobs | no | Latin, Devanagari, Arabic, Cyrillic (per font) | no |
| 3 | [Realistic Handwriting](https://www.realistichandwriting.com/pricing) | Free 5 docs × 3 pages; $4.99/mo or $39.99/yr | **88** | **53**, incl. **exam sheets** | **PDF, DOCX** (Pro) | "math equations" tool | **exam templates**, assignment use cases | unlimited pages Pro | **yes** | not stated | no |
| 4 | [Pi7](https://image.pi7.org/text-to-handwriting) | Free, no watermark | 16 + custom TTF/OTF | register, ruled, legal, spiral, grid, dotted, upload | paste only | **LaTeX-style math** | register layouts, Q&A ink colours, page numbers, date | multipage | separate tool | **Hindi** (2 styles) + English | no |
| 5 | [Handwriting AI](https://handwritingai.net/text-to-handwriting) | Watermarked free; 2 credits = 1 clean doc | 30 + custom fonts | 6 | weak/undefined | no | general pages | no | separate tool | not stated | no |
| 6 | [HandwritingTool](https://www.handwritingtool.com/) | Free | 10 + custom TTF/OTF | 4 + A4/Letter | text only | `$$…$$`, **not typeset** | worksheet pages | no | separate tool | not stated | no |
| 7 | [texttohandwriting.com](https://texttohandwriting.com/) | Free | 8 | lined / plain (pages contradict) | PDF via separate tool | no | marketed for assignments, no exam layout | multipage PDF | no | not stated | no |
| 8 | [iLoveNote](https://www.ilovenote.net/tool/text-to-handwriting) | Free, ads | 8 | 5 | local file upload (format unspecified) | no | no | no | no | **English only** | no |

Legacy note: [Saurabh Daware's tool](https://saurabhdaware.github.io/text-to-handwriting/) still exists but its FAQ calls the project read-only; not an active competitor.

### 2.1 Measured performance (mobile Lighthouse, 1 run each, 23 Oct 2026)

| Site | Perf | A11y | Best-practices | SEO | LCP | TBT | HTML | External scripts |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **ours (current build)** | — | **100** | **100** | **100** | — | **30 ms** | 230 KB | 0 |
| **ours (live, stale)** | **71** | 75 | 96 | 100 | **3.7 s** | 190 ms | 226 KB | 0 (+9 inline) |
| HandtextAI | 75 | 93 | 100 | 100 | 5.3 s | 213 ms | **317 KB** | **36** |
| Realistic Handwriting | 74 | 87 | 81 | 100 | 6.8 s | 108 ms | 123 KB | 15 |
| 10015 | 61 | 100 | 77 | 100 | 4.4 s | **1,016 ms** | 129 KB | 23 |
| Pi7 | — | — | — | — | — | — | **28 KB** | 6 |
| Handwriting AI | — | — | — | — | — | — | 242 KB | 25 |
| texttohandwriting.com | — | — | — | — | — | — | 45 KB | 7 |
| iLoveNote | — | — | — | — | — | — | 135 KB | 17 |
| HandwritingTool | — | — | — | — | — | — | 93 KB | 12 |

Two conclusions:
1. Our **current** build is the fastest and most accessible product measured — once `main` is deployed, "fastest, most accessible handwriting tool" is a defensible claim.
2. The stale production build throws that advantage away (a11y 75, CLS 0.201). Deploying `main` is a competitive action, not just maintenance.

---

## 3. Where this app already wins

| Strength | Evidence |
|---|---|
| **45 self-hosted fonts** | More than Pi7 (16), 10015 (35), texttohandwriting.com (8), iLoveNote (8); behind paid tiers (88–95) — but fonts are commodity. |
| **Deep realism engine** | Seeded PRNG, per-character slant/vertical jitter, baseline drift, ink-pressure variance, pen textures, 300 DPI export. Only HandtextAI advertises comparable controls, and not the deterministic seed. |
| **STEM rendering** | KaTeX formulas, hand-drawn wobbly tables, diagram/image upload in the same document. No competitor combines all three. Pi7 has math only. |
| **Batch at scale, free** | Delimiter splitting, CSV upload, Web Worker queue, combined PDF/ZIP. Paid competitors gate this; free ones do not have it. |
| **8-language UI + RTL** | `/en`, `/hi`, `/es`, `/fr`, `/de`, `/pt`, `/id`, `/ar`; Hindi has 4 Devanagari fonts. |
| **Privacy** | 100% client-side; no document upload, no storage. This is a real differentiator against HandtextAI's server-side API and Realistic's upload flow. |
| **Price** | Free, no watermark, no page cap. Handwriting AI watermarks free exports; HandtextAI/Realistic charge monthly. |
| **Performance headroom** | Current build: TBT 30 ms, CLS 0.001, a11y 100 vs competitors' LCP 4.4–6.8 s. |

---

## 4. Where we lose (honest gaps)

1. **Paper library is thin:** 8 styles in the converter (plain, single-ruled, A4 notebook, legal, double-ruled, graph, dot-grid, custom) vs **26–53** at 10015/Realistic. Missing register/answer-sheet, French ruled, music staff, Cornell, narrow/wide variants, perforated/spiral edges, exam answer booklets.
2. **Assignment output is still a textarea + header.** No cover page, index page, question numbering with sub-parts, marks in the margin, answer spacing, per-student personalisation. This is exactly the 27,100 + 14,800/month intent, and Realistic already markets "exam sheets".
3. **No personal handwriting.** Custom font upload exists, but the user must first build a TTF elsewhere (Calligraphr). 10015 has a draw-your-own OTF builder. No competitor makes "write once → use everywhere" seamless, which is the strongest unmet request in reviews.
4. **Document import loses structure.** PDF import extracts text only; DOCX/PPTX/images are not supported. HandtextAI and Realistic accept PDF/DOCX. "Convert PDF to handwriting" and "Word to handwriting" are unserved high-intent clusters.
5. **Arabic is broken in practice.** `/ar` loads `defaultFont="Kalam"`, which has no Arabic glyphs, and `src/lib/fonts.ts` contains **zero Arabic fonts**. Arabic visitors get a system fallback, not handwriting. Hindi has only Kalam-family styles.
6. **No draft persistence.** Only presets and theme are saved to `localStorage`; a refresh, crash or accidental close loses the assignment. App-store reviewers explicitly ask for save/resume; one request had 72 helpful votes.
7. **PWA/offline is claimed but not implemented.** The blog tells users to install the app and that a service worker caches fonts; there is no `sw.js` and no `serviceWorker` registration anywhere. Either implement it or remove the claim (it is also an AdSense trust issue).
8. **No photo-realistic output.** Flat digital pages, no paper texture, page tilt/perspective, edge shadow, ink bleed or uneven lighting. HandtextAI advertises texture/ink flow; Handwriter reviewers praise page tilt and shadows. This is the difference between "a font" and "a photo of homework".
9. **No saved/shared settings or teacher workflow.** No named projects, no shareable preset URLs, no class packs (one PDF per student), no worksheet/tracing generator.
10. **No API/SDK.** HandtextAI has a documented generation API. Low priority for a free consumer tool, but an opening for a privacy-first embeddable SDK later.

---

## 5. Feature ideas, scored

Impact = demand × differentiation; Effort = 1 (days) … 5 (months); Moat = how hard to copy.

| # | Feature | Impact | Effort | Moat | Why |
|---|---|---:|---:|---:|---|
| 1 | Structured Assignment & Exam Pack | 5 | 3 | 3 | Owns the 27k + 15k/month cluster; no competitor has cover + index + Q&A + answer sheet in one flow |
| 2 | Realism 2.0: glyph variants, word drift, scan mode | 5 | 3 | 4 | #1 complaint in reviews is "it looks like a font"; we already own the rendering stack |
| 3 | "My Handwriting" capture studio | 5 | 4 | 5 | Strongest unmet personalisation request; 10015's builder is the only web equivalent and is not integrated |
| 4 | DOCX/PDF **structure-preserving** import | 4 | 4 | 4 | High-intent "Word/PDF to handwriting" searches; competitors import but re-flow badly |
| 5 | Draft autosave, projects, restore | 4 | 2 | 1 | Explicit top review request; prevents catastrophic loss; table stakes |
| 6 | Goal presets + expanded paper library | 4 | 2 | 2 | Fast perceived value, cheap SEO pages, closes 26–53-paper gap |
| 7 | Mobile editor + real PWA/offline | 4 | 3 | 3 | Majority-mobile student audience; makes privacy claim tangible |
| 8 | Teacher class pack + shareable presets | 3 | 3 | 3 | New audience (teachers), organic distribution, no backend needed |
| 9 | Signature studio 2.0 (stroke-based) | 3 | 3 | 3 | High-volume adjacent query; currently font-rendered only |
| 10 | Arabic/Urdu + Tamil/Telugu/Bengali scripts | 4 | 4 | 4 | Fixes a broken locale; India demand; competitors are weak |
| 11 | Embeddable engine / white-label SDK | 2 | 4 | 4 | B2B revenue later; conflicts with current static-free model until product-market fit |
| 12 | Handwriting-to-text OCR | 2 | 4 | 2 | Different intent, poor accuracy on cursive, dilutes the brand — do not build now |

### 5.1 The five bets, in order

#### 1. Structured Assignment & Exam Pack (build first)
A wizard on `/assignment-formatter`, not a new editor:
- **Cover page:** school/college, name, roll no, class/section, subject, teacher, assignment no, date; 4–6 layouts (CBSE-style, university, US, plain).
- **Index page:** auto-generated question list with page numbers.
- **Q&A blocks:** `Q1`, `(a)(b)(c)`, marks in the margin, configurable answer gap, auto-numbering, "OR" questions, rough-work box.
- **Running header/footer:** already exists — extend to cover/index exclusion and "Page X of Y".
- **Answer-sheet paper:** ruled answer booklet, register, double rule, margin line; page size A4/Letter/Legal.
- **Templates gallery:** "Class 10 science assignment", "lab record", "university answer sheet", each previewable and one-click applied.

Why it wins: it converts a generic converter into a tool that produces the exact artefact the highest-volume queries ask for. It also creates six new SEO landing pages with genuine utility (`/templates/cbse-assignment`, `/templates/lab-record`, …).

#### 2. Realism 2.0 (the moat)
- **Glyph variants:** 2–3 alternates for high-frequency letters + double letters (`ee`, `ll`, `oo`, `tt`, `ss`), chosen by the seeded PRNG. This directly answers 10015's own warning that repeated letters betray the render.
- **Word-level physics:** per-word slant and baseline drift, slight size modulation by word length, random inter-word spacing, line-start creep down the page (already partially there), descender/ascender collision avoidance.
- **Realism slider:** "Neat exam" → "Class notes" → "Rushed homework", changing amplitude, spacing and ink pressure together.
- **Scan/photo mode:** paper grain overlay, ±1.5° page rotation, edge shadow, subtle curl, ink bleed/feathering, uneven lighting; export a "camera JPEG" alongside the clean PDF. This is what makes a screenshot look like a photograph of paper.

Why it wins: it is the only axis where the product can be visibly, obviously better than an 88-font competitor, and it compounds with every font.

#### 3. "My Handwriting" capture studio
- **Phase 1 (on-screen):** guided sheet in the browser — uppercase, lowercase, digits, punctuation; draw each glyph with finger/stylus; two variants for common letters. Vectorise, generate a font locally (`opentype.js` or equivalent), register via `FontFace`, use immediately, offer OTF download.
- **Phase 2 (paper):** print the template or upload a photo/scan; client-side corner detection + thresholding; reuse the same pipeline.
- **Phase 3:** ligature pairs and alternate glyphs learned from the sample (the "variant engine" already exists for built-ins).

Why it wins: "type in *my* handwriting" is the most valuable promise in the category, it is inherently private (local processing), and it is a natural optional paid extra later without touching the free core.

#### 4. Document import that preserves structure
- **DOCX:** unzip + parse `document.xml` client-side; map Heading 1–3 → larger/underlined handwriting, bold → heavier ink, bullets/numbering → hand-drawn markers, tables → wobbly tables, page breaks preserved.
- **PDF:** use pdf.js text items with positions to rebuild paragraphs/columns; detect headings by font size; keep page breaks and image blocks where possible.
- **Images/PPTX:** image upload already exists; PPTX text extraction follows the DOCX path.

Why it wins: "I have a typed assignment, make it handwritten" is the real job. Text-only extraction forces users to re-format, which is where competitors lose them.

#### 5. Retention layer: autosave, projects, PWA
- IndexedDB autosave (debounced 1–2 s), "Recent documents" on load, duplicate/rename, export/import project JSON, optional "restore last session" prompt.
- Service worker precaching the app shell, fonts and worker script; offline indicator; install prompt. This makes the existing blog claim true and turns "no upload" into a visible feature.
- Mobile pass: 16 px inputs, 44 px targets, bottom-sheet controls, native share sheet, sticky export button.

---

## 6. Quick wins (days, not weeks)

These are cheap and compound with the bets above:

1. **Goal presets** in the toolbar: "CBSE notebook", "US college ruled", "Lab record", "Answer sheet", "Legal pad", "Plain letter" — each sets font, size, line height, ink, paper, realism and header defaults. One click to a credible page.
2. **Paper library expansion:** register/double-rule, French ruled, Cornell, music staff, narrow/wide ruled, spiral edge, perforated edge, answer-booklet. Most are canvas patterns — days of work, 8+ new landing pages.
3. **Fix Arabic:** add 2–3 Arabic handwriting fonts (e.g. Noto Naskh Arabic, Aref Ruqaa, Lateef), set a script-appropriate default, verify RTL shaping and line breaking on `/ar`; add Urdu (Nastaliq) as a separate page if quality holds.
4. **Paper/ink calibration:** "print calibration" page that measures the user's printer/notebook line offset and stores a correction; a genuinely useful, unique helper for the print-on-real-paper workflow.
5. **Template gallery** at `/templates`: cover pages, lab records, letters, notes — each a live preview + "use this template". Cheap SEO with real utility, consistent with the AdSense consolidation strategy.
6. **Export metadata:** filename patterns (`Name_Subject_Assignment.pdf`), PDF title/author, optional "draft" label — small but valued by students.
7. **Undo/redo + destructive-action safety** on bulk delete (the converter already has confirm; bulk does not).

---

## 7. What not to build

- **A paywall or watermark on the core converter.** Free/no-watermark is the acquisition wedge against $4.99–19.99/month competitors and their watermark complaints. Monetise ads and optional power features instead.
- **AI-detection evasion or "fool your teacher" messaging.** It is the fastest route back to AdSense rejection and a brand liability; the current ethical copy is an asset.
- **Accounts, social feed or cloud document storage.** Contradicts the client-side privacy story and adds compliance cost for no user benefit.
- **Native iOS/Android apps.** The PWA covers install/offline; app-store review complaints in this category are about failed conversions and paid fonts, not about the browser.
- **Handwriting OCR right now.** Different intent, weak accuracy on cursive, and it would split the roadmap. Revisit only as a separate product.
- **More fonts as a strategy.** 45 is enough; the paid competitors' 88–95 is not why people choose them. Font *variation* matters more than font *count*.

---

## 8. Recommended 90-day sequence

| Sprint | Ship | Success signal |
|---|---|---|
| **0 (this week)** | Deploy `main`; fix `_headers`; label controls; contrast; URL form (§ AUDIT_REPORT.md) | Live a11y 100, LCP < 2.5 s, no 308 on internal links |
| **1 (weeks 1–2)** | Draft autosave + projects; goal presets; paper library v1 | Return-visit rate, sessions with >1 export |
| **2 (weeks 3–4)** | Assignment & Exam Pack v2 (cover, index, Q&A, answer sheet) + template gallery | Organic clicks on `/assignment-formatter` and `/templates/*`; time-to-first-export |
| **3 (weeks 5–8)** | Realism 2.0 (variants, word physics, scan mode) + mobile/PWA | Exports per session; mobile conversion; "realism" preset usage |
| **4 (weeks 9–12)** | DOCX/PDF structured import; My Handwriting capture beta | New-user activation from import; beta sign-ups |

Instrument from sprint 1: time-to-first-export, exports/session, pages/export, 7-day return, mobile share, preset vs manual settings, and per-landing-page conversion. Without these numbers the roadmap is opinion.

---

## 9. Positioning

> **The free, private handwriting studio for real assignments.**
> Type or import your work, choose a school-real paper and pen, and export a print-ready PDF that looks handwritten — with formulas, tables and diagrams. No sign-up, no watermark, no uploads: everything happens in your browser.

Proof points, in order: 45 fonts and a realism engine; assignment/exam templates; LaTeX + hand-drawn tables; free and watermark-free; 100% local; fastest and most accessible in the category (once deployed).

Avoid: "undetectable", "fool teachers", "AI bypass", "100% identical to human handwriting". Use: "format your own draft", "study notes", "worksheets", "practice sheets", "accessible handwriting output".

---

## 10. Sources

Competitors: [HandtextAI](https://handtextai.com/) · [HandtextAI pricing](https://handtextai.com/upgrade) · [HandtextAI API](https://docs.handtextai.com/api-reference/endpoints/generate-handwritten-text) · [10015](https://10015.io/tools/text-to-handwriting-converter) · [Realistic Handwriting pricing](https://www.realistichandwriting.com/pricing) · [Realistic features](https://www.realistichandwriting.com/features) · [Realistic PDF import](https://www.realistichandwriting.com/features/pdf-to-handwriting) · [Realistic signature](https://www.realistichandwriting.com/features/signature-generator) · [Pi7](https://image.pi7.org/text-to-handwriting) · [Handwriting AI](https://handwritingai.net/text-to-handwriting) · [HandwritingTool](https://www.handwritingtool.com/) · [texttohandwriting.com](https://texttohandwriting.com/) · [iLoveNote](https://www.ilovenote.net/tool/text-to-handwriting) · [Saurabh Daware legacy tool](https://saurabhdaware.github.io/text-to-handwriting/).

Demand and reviews: [Semrush texttohandwriting.com](https://www.semrush.com/website/texttohandwriting.com/overview/) · [Semrush texttohandwriting.in](https://www.semrush.com/website/texttohandwriting.in/overview/) · [Inside Higher Ed on handwritten assessment](https://www.insidehighered.com/news/deep-dives/2025/06/17/amid-ai-plagiarism-more-professors-turn-handwritten-work) · [RAND student AI use](https://www.rand.org/news/press/2026/03/student-use-of-ai-for-homework-rises-as-concerns-grow.html) · [Handwriter Google Play](https://play.google.com/store/apps/details?id=com.androxus.handwriter) · [Text to Handwriting Converter Google Play](https://play.google.com/store/apps/details?id=com.text.handwriting.converter.convert.notes) · [Handwriting AI App Store](https://apps.apple.com/us/app/6744276524?see-all=reviews&platform=iphone) · [Conwrite App Store](https://apps.apple.com/us/app/conwrite-text-to-handwriting/id1585355403) · [D&D Beyond handwriting thread](https://www.dndbeyond.com/forums/dungeons-dragons-discussion/dungeon-masters-only/79450-handwriting-generator) · [Calligraphr features](https://www.calligraphr.com/en/features/) · [Goodnotes pricing](https://www.goodnotes.com/pricing) · [DocuSign signature generator](https://www.docusign.com/signature-generator).

---

## 11. Skills ledger

| Skill | Use in this audit |
|---|---|
| **web-perf** | Live competitor Lighthouse (mobile) on HandtextAI, 10015, Realistic Handwriting; HTML/script/font counting; LCP/TBT comparison; own-build baseline (TBT 30 ms, CLS 0.001) |
| **web-design-guidelines / ui-ux-pro-max** | Audit of editor UX, mobile targets, draft persistence, destructive actions, autofill, touch defaults; the retention/mobile features above |
| **frontend-design** | Positioning and visual differentiation: scan/photo mode, paper texture, one primary CTA, avoiding template defaults |
| **tailwind-4-docs** | Not initialised (licensed docs snapshot absent); no UI was written in this pass |
| **wrangler / workers-best-practices** | Confirmed all recommendations remain compatible with static Cloudflare Pages (PWA service worker, IndexedDB, local fonts); no runtime/binding changes proposed |
| **turnstile-spin / cloudflare-email-service** | Not applicable: no server form, no authentication, no transactional email |
| **agents-sdk / durable-objects / sandbox-sdk / sites / hyperframes / canvas** | Not applicable to this product and scope |

**Limits:** Lighthouse figures are single-run and network-dependent; Semrush volumes are India-only third-party estimates; competitor feature counts are vendor claims, not hands-on tests; review evidence is a small, non-random sample (Reddit/Trustpilot were not readable). No competitor was paid for or subscribed to, so paid-tier behaviour is unverified.
