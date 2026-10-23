import fs from 'fs';
import { execSync } from 'child_process';

const targetUrl = process.argv[2] || 'https://texttohandwriting.me/';
const formFactor = process.argv[3] || 'mobile'; // 'mobile' or 'desktop'
const runs = parseInt(process.argv[4] || '3', 10);
const outPrefix = process.argv[5] || `lh-${formFactor}`;

console.log(`\n========================================`);
console.log(`Running Lighthouse Benchmark`);
console.log(`Target: ${targetUrl}`);
console.log(`Form Factor: ${formFactor}`);
console.log(`Runs: ${runs}`);
console.log(`========================================\n`);

const results = [];

for (let i = 1; i <= runs; i++) {
  const jsonPath = `./${outPrefix}-run${i}.json`;
  console.log(`Starting Run ${i}/${runs}...`);
  const chromeFlags = '--headless=new --no-sandbox';
  const cmd = `npx lighthouse ${targetUrl} --chrome-flags="${chromeFlags}" --output=json --output-path=${jsonPath} --form-factor=${formFactor} ${formFactor === 'desktop' ? '--preset=desktop' : ''} --only-categories=performance,accessibility,best-practices,seo --quiet`;
  
  execSync(cmd, { stdio: 'inherit' });
  
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const perf = Math.round((data.categories.performance?.score ?? 0) * 100);
  const a11y = Math.round((data.categories.accessibility?.score ?? 0) * 100);
  const bp = Math.round((data.categories['best-practices']?.score ?? 0) * 100);
  const seo = Math.round((data.categories.seo?.score ?? 0) * 100);
  
  const fcp = data.audits['first-contentful-paint']?.numericValue ?? 0;
  const lcp = data.audits['largest-contentful-paint']?.numericValue ?? 0;
  const tbt = data.audits['total-blocking-time']?.numericValue ?? 0;
  const cls = data.audits['cumulative-layout-shift']?.numericValue ?? 0;
  const si = data.audits['speed-index']?.numericValue ?? 0;
  
  const netRequests = data.audits['network-requests']?.details?.items || [];
  let totalBytes = 0;
  let jsBytes = 0;
  let cssBytes = 0;
  let imgBytes = 0;
  let fontBytes = 0;
  
  for (const r of netRequests) {
    const s = r.transferSize || 0;
    totalBytes += s;
    if (r.resourceType === 'Script') jsBytes += s;
    else if (r.resourceType === 'Stylesheet') cssBytes += s;
    else if (r.resourceType === 'Image') imgBytes += s;
    else if (r.resourceType === 'Font') fontBytes += s;
  }
  
  results.push({
    run: i,
    perf,
    a11y,
    bp,
    seo,
    fcp,
    lcp,
    tbt,
    cls,
    si,
    reqCount: netRequests.length,
    totalBytes,
    jsBytes,
    cssBytes,
    imgBytes,
    fontBytes
  });
  
  console.log(`Run ${i} completed: Perf=${perf}, A11y=${a11y}, BP=${bp}, SEO=${seo}, FCP=${(fcp/1000).toFixed(2)}s, LCP=${(lcp/1000).toFixed(2)}s, TBT=${Math.round(tbt)}ms, CLS=${cls.toFixed(3)}`);
}

function median(arr, key) {
  const sorted = [...arr].sort((a, b) => a[key] - b[key]);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid][key] : (sorted[mid - 1][key] + sorted[mid][key]) / 2;
}

const summary = {
  formFactor,
  targetUrl,
  runs: results.length,
  median: {
    perf: Math.round(median(results, 'perf')),
    a11y: Math.round(median(results, 'a11y')),
    bp: Math.round(median(results, 'bp')),
    seo: Math.round(median(results, 'seo')),
    fcp: (median(results, 'fcp') / 1000).toFixed(2) + 's',
    lcp: (median(results, 'lcp') / 1000).toFixed(2) + 's',
    tbt: Math.round(median(results, 'tbt')) + 'ms',
    cls: median(results, 'cls').toFixed(3),
    si: (median(results, 'si') / 1000).toFixed(2) + 's',
    reqCount: Math.round(median(results, 'reqCount')),
    totalKB: (median(results, 'totalBytes') / 1024).toFixed(1) + ' KB',
    jsKB: (median(results, 'jsBytes') / 1024).toFixed(1) + ' KB',
    cssKB: (median(results, 'cssBytes') / 1024).toFixed(1) + ' KB',
    imgKB: (median(results, 'imgBytes') / 1024).toFixed(1) + ' KB',
    fontKB: (median(results, 'fontBytes') / 1024).toFixed(1) + ' KB',
  },
  runsDetails: results
};

console.log('\n========================================');
console.log(`MEDIAN SUMMARY (${formFactor.toUpperCase()}):`);
console.log(JSON.stringify(summary.median, null, 2));
console.log('========================================\n');

fs.writeFileSync(`./${outPrefix}-summary.json`, JSON.stringify(summary, null, 2));
