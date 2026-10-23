import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

/** Vite plugin to automatically reconcile stale browser cache hashes and prevent 504 Outdated Optimize Dep */
function handleStaleOptimizeDeps() {
  return {
    name: 'handle-stale-optimize-deps',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.includes('/node_modules/.vite/deps/lucide-react.js')) {
          res.writeHead(302, { Location: '/node_modules/lucide-react/dist/esm/lucide-react.mjs' });
          res.end();
          return;
        }
        if (req.url && req.url.includes('/node_modules/.vite/deps/')) {
          const meta = server._optimizeDepsMetadata;
          if (meta && meta.browserHash) {
            try {
              const u = new URL(req.url, 'http://localhost');
              const v = u.searchParams.get('v');
              if (v && v !== meta.browserHash) {
                u.searchParams.set('v', meta.browserHash);
                req.url = u.pathname + u.search;
              }
            } catch {
              // ignore url parse error
            }
          }
        }
        next();
      });
    }
  };
}

export default defineConfig({
  site: 'https://texttohandwriting.me',
  trailingSlash: 'never',
  output: 'static',
  build: {
    inlineStylesheets: 'always'
  },
  vite: {
    plugins: [tailwindcss(), handleStaleOptimizeDeps()],
    resolve: {
      dedupe: ['react', 'react-dom']
    },
    optimizeDeps: {
      include: [
        'pdf-lib',
        'jszip',
        'katex'
      ],
      exclude: ['lucide-react']
    },
    build: {
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
          }
        }
      }
    }
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        if (page.includes('/404') || page.includes('/500')) return false;
        if (page.endsWith('/hindi') || page.endsWith('/hindi/')) return false;
        const retiredSlugs = [
          'how-to-automate-100-pages-of-assignments',
          'best-handwriting-fonts-for-assignments',
          'how-to-make-typed-text-look-handwritten',
          'cursive-vs-print-handwriting-for-homework',
          'free-printable-notebook-paper-templates',
          'how-to-create-digital-signature-for-documents',
          'how-to-print-handwriting-on-ruled-paper-without-lines',
          'handwriting-speed-vs-typing-why-schools-still-require-handwritten-homework',
          'how-to-create-realistic-handwritten-lab-records-and-practical-files',
          'complete-guide-to-handwriting-jitter-and-baseline-drift',
          'how-to-batch-convert-multiple-assignments-with-csv',
          'how-to-insert-math-equations-and-diagrams-handwritten-assignments'
        ];
        return !retiredSlugs.some(slug => page.includes(`/blog/${slug}`));
      },
      changefreq: 'weekly',
      priority: 0.7,
      serialize(item) {
        // Higher priority for core tool pages
        if (item.url === 'https://texttohandwriting.me/') {
          item.priority = 1.0;
        } else if (
          item.url.includes('/bulk-generator') ||
          item.url.includes('/assignment-formatter') ||
          item.url.includes('/text-to-cursive')
        ) {
          item.priority = 0.9;
        } else if (
          item.url.includes('/signature-generator') ||
          item.url.includes('/notebook-paper-generator')
        ) {
          item.priority = 0.8;
        } else if (
          item.url.includes('/handwriting-font-preview') ||
          item.url.includes('/faq') ||
          item.url.includes('/blog')
        ) {
          item.priority = 0.7;
        } else if (
          item.url.includes('/about-us') ||
          item.url.includes('/contact-us')
        ) {
          item.priority = 0.5;
        } else if (
          item.url.includes('/privacy-policy') ||
          item.url.includes('/terms-and-conditions')
        ) {
          item.priority = 0.4;
        }
        return item;
      }
    })
  ]
});
