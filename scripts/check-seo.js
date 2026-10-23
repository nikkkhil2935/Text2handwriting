import fs from 'fs';

const files = [
  'dist/index.html',
  'dist/en/index.html',
  'dist/hi/index.html',
  'dist/hindi/index.html',
  'dist/about-us/index.html',
  'dist/bulk-generator/index.html',
  'dist/blog/how-to-automate-100-pages-of-assignments/index.html'
];

files.forEach(f => {
  if (fs.existsSync(f)) {
    const h = fs.readFileSync(f, 'utf8');
    const c = h.match(/<link rel="canonical" href="([^"]+)"/);
    const a = [...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m => `${m[1]} -> ${m[2]}`);
    console.log(f);
    console.log('  CANONICAL:', c ? c[1] : 'NONE');
    console.log('  HREFLANGS:', a);
  }
});
