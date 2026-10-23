import fs from 'fs';

const file = process.argv[2] || './baseline-remote-mobile.json';
const report = JSON.parse(fs.readFileSync(file, 'utf8'));

console.log('=== Lighthouse Report Summary ===');
console.log('URL:', report.finalUrl || report.requestedUrl);
console.log('Fetch Time:', report.fetchTime);
console.log('Form Factor:', report.configSettings?.formFactor);
console.log('Benchmark Index:', report.environment?.benchmarkIndex);

console.log('\n--- Categories ---');
for (const [k, v] of Object.entries(report.categories || {})) {
  console.log(`${k.padEnd(16)}: ${Math.round((v.score ?? 0) * 100)}`);
}

console.log('\n--- Core Web Vitals & Metrics ---');
const metricKeys = [
  'first-contentful-paint',
  'largest-contentful-paint',
  'total-blocking-time',
  'cumulative-layout-shift',
  'speed-index',
  'interactive'
];
for (const m of metricKeys) {
  const audit = report.audits[m] || {};
  console.log(`${m.padEnd(26)}: ${audit.displayValue || audit.numericValue} (score: ${audit.score})`);
}

console.log('\n--- Failing / Warning Audits ---');
for (const [k, v] of Object.entries(report.audits || {})) {
  if (v.score !== null && v.score < 0.9) {
    console.log(`[${k}] score=${v.score} | ${v.title} | ${v.displayValue || ''}`);
  }
}

if (report.audits['largest-contentful-paint-element']?.details?.items) {
  console.log('\n--- LCP Element ---');
  console.log(JSON.stringify(report.audits['largest-contentful-paint-element'].details.items, null, 2));
}

if (report.audits['layout-shifts']?.details?.items) {
  console.log('\n--- Layout Shift Items ---');
  console.log(JSON.stringify(report.audits['layout-shifts'].details.items.slice(0, 5), null, 2));
}

if (report.audits['network-requests']?.details?.items) {
  const items = report.audits['network-requests'].details.items;
  console.log(`\n--- Network Requests (${items.length} requests) ---`);
  let totalBytes = 0;
  for (const item of items) {
    totalBytes += item.transferSize || 0;
  }
  console.log(`Total Transfer Size: ${(totalBytes / 1024).toFixed(1)} KB`);
  // Top 10 largest
  const sorted = [...items].sort((a, b) => (b.transferSize || 0) - (a.transferSize || 0)).slice(0, 10);
  console.log('Top 10 largest requests:');
  for (const item of sorted) {
    console.log(`  ${(item.transferSize / 1024).toFixed(1)} KB | ${item.resourceType} | ${item.url}`);
  }
}
