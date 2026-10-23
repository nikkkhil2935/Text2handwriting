# TextToHandwriting.me Performance Baseline

Date: October 23, 2026
Environment: Node v22.23.2, Lighthouse 13.5.0 (Headless Chromium), Astro 6.4.6, React 19.2.7, Tailwind CSS v4.3.0

## 1. Remote Production (https://texttohandwriting.me/) Baseline
*3 runs median per device profile using Lighthouse simulate throttling*

| Metric | Remote Mobile Median | Remote Desktop Median | Target |
| :--- | :--- | :--- | :--- |
| **Performance Score** | **66 / 100** | **96 / 100** | Mobile >= 90, Desktop >= 95 |
| **Accessibility Score** | **75 / 100** | **80 / 100** | >= 95 |
| **Best Practices Score** | **96 / 100** | **96 / 100** | >= 95 |
| **SEO Score** | **100 / 100** | **100 / 100** | >= 95 |
| **FCP (First Contentful Paint)** | **4.22 s** | **0.87 s** | <= 1.8 s |
| **LCP (Largest Contentful Paint)**| **5.92 s** | **1.13 s** | <= 2.5 s |
| **TBT (Total Blocking Time)** | **7 ms** | **0 ms** | <= 200 ms |
| **CLS (Cumulative Layout Shift)**| **0.001 (up to 0.169)** | **0.011** | <= 0.10 |
| **Speed Index** | **5.23 s** | **0.87 s** | - |
| **Total Requests** | **24** | **24** | Minimal |
| **Total Transfer Size** | **561.2 KB** | **561.4 KB** | Reduced |
| **JavaScript Transfer Size** | **393.2 KB** | **393.1 KB** | < 200 KB |
| **CSS Transfer Size** | **22.0 KB** | **22.0 KB** | Inlined / critical |
| **Font Transfer Size** | **81.4 KB** | **81.5 KB** | Self-hosted / subset |

---

## 2. Local Production Build Baseline (`astro preview` on port 4321)
*3 runs median per device profile on current codebase*

| Metric | Local Mobile Median | Local Desktop Median | Target |
| :--- | :--- | :--- | :--- |
| **Performance Score** | **81 / 100** | **99 / 100** | Mobile >= 90, Desktop >= 95 |
| **Accessibility Score** | **79 / 100** | **84 / 100** | >= 95 |
| **Best Practices Score** | **92 / 100** | **92 / 100** | >= 95 |
| **SEO Score** | **100 / 100** | **100 / 100** | >= 95 |
| **FCP** | **1.93 s** | **0.79 s** | <= 1.8 s |
| **LCP** | **3.78 s** | **0.85 s** | <= 2.5 s |
| **TBT** | **0 ms** | **0 ms** | <= 200 ms |
| **CLS** | **0.163** | **0.011** | <= 0.10 |
| **Total Transfer Size** | **369.2 KB** | **369.2 KB** | - |
| **JavaScript Size** | **179.9 KB** | **179.9 KB** | - |

---

## 3. Top Diagnostic Findings & Root Cause Analysis

### LCP Bottleneck (Mobile 5.92s remote / 3.78s local)
1. **LCP Element**: The editor textarea container inside the `<astro-island>` client component (`ConverterApp`).
2. **Subpart Breakdown**:
   - TTFB: ~252 ms
   - Element Render Delay: **3,116 ms** (accounting for >80% of LCP time!)
3. **Causes**:
   - **Render-Blocking CSS & Fonts**: External Google Fonts stylesheet (`fonts.googleapis.com/css2?...`) delays first paint by **828 ms**.
   - **BaseLayout CSS**: External linked CSS file delays paint by **450 ms**.
   - **Client-side only rendering**: The text editor has no statically prerendered skeleton / placeholder visible during first paint; user waits for React hydration and bundle execution to see the editor.
   - **Heavy Initial JS Bundle**: Production currently bundles `exporter.js` (including `pdf-lib` and `jszip` - over 200 KB) in the initial page path.

### Cumulative Layout Shift (CLS 0.163 on Mobile)
- When the React island mounts and hydrates, the textarea container dynamically shifts down or changes size as the font and canvas initialize, causing an observed CLS of **0.163**.
- Missing fixed aspect ratios / sizing reservations for dynamically rendered areas.

### Accessibility Issues (Score: 75-79)
- `button-name`: Action buttons (theme toggle, copy/clear/preset buttons, export buttons) missing accessible aria-label or text.
- `color-contrast`: Low contrast text in secondary labels (`#888888` / `#595959` on light background).
- `heading-order`: Skipped heading levels (h1 -> h3 or mis-nested h2/h3).
- `label` & `select-name`: Form controls (font select, paper size, slider inputs) missing `<label>` association or explicit aria-label.
- `target-size`: Touch targets under 48x48px on mobile controls.

### Best Practices (Score: 92-96)
- Console Error: `<path> attribute d: Expected arc flag ('0' or '1')` due to malformed SVG path string in layout/header/footer icon.
