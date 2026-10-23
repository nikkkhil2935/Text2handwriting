import type { APIRoute } from 'astro';
import { BLOG_POSTS } from '../lib/blog-data';

export const GET: APIRoute = async () => {
  const siteUrl = 'https://texttohandwriting.me';
  const currentDate = new Date().toISOString().split('T')[0];

  const staticPages = [
    { url: '', priority: '1.0', changefreq: 'daily' },
    { url: '/en', priority: '0.9', changefreq: 'daily' },
    { url: '/hi', priority: '0.9', changefreq: 'daily' },
    { url: '/hindi', priority: '0.9', changefreq: 'daily' },
    { url: '/es', priority: '0.9', changefreq: 'daily' },
    { url: '/fr', priority: '0.9', changefreq: 'daily' },
    { url: '/de', priority: '0.9', changefreq: 'daily' },
    { url: '/pt', priority: '0.9', changefreq: 'daily' },
    { url: '/id', priority: '0.9', changefreq: 'daily' },
    { url: '/ar', priority: '0.9', changefreq: 'daily' },
    { url: '/assignment-formatter', priority: '0.9', changefreq: 'weekly' },
    { url: '/bulk-generator', priority: '0.9', changefreq: 'weekly' },
    { url: '/text-to-cursive', priority: '0.9', changefreq: 'weekly' },
    { url: '/signature-generator', priority: '0.8', changefreq: 'weekly' },
    { url: '/notebook-paper-generator', priority: '0.8', changefreq: 'weekly' },
    { url: '/handwriting-font-preview', priority: '0.8', changefreq: 'weekly' },
    { url: '/blog', priority: '0.8', changefreq: 'daily' },
    { url: '/faq', priority: '0.7', changefreq: 'monthly' },
    { url: '/about-us', priority: '0.6', changefreq: 'monthly' },
    { url: '/contact-us', priority: '0.6', changefreq: 'monthly' },
    { url: '/privacy-policy', priority: '0.4', changefreq: 'monthly' },
    { url: '/terms-and-conditions', priority: '0.4', changefreq: 'monthly' },
    { url: '/disclaimer', priority: '0.4', changefreq: 'monthly' },
    { url: '/dmca', priority: '0.4', changefreq: 'monthly' },
    { url: '/website-credit', priority: '0.4', changefreq: 'monthly' }
  ];

  const blogPages = BLOG_POSTS.map(post => ({
    url: `/blog/${post.slug}`,
    priority: '0.7',
    changefreq: 'weekly'
  }));

  const allUrls = [...staticPages, ...blogPages];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allUrls.map(item => {
  const isMultilingual = ['', '/en', '/hi', '/hindi', '/es', '/fr', '/de', '/pt', '/id', '/ar'].includes(item.url);
  const alternates = isMultilingual ? `
    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}/" />
    <xhtml:link rel="alternate" hreflang="en" href="${siteUrl}/en" />
    <xhtml:link rel="alternate" hreflang="hi" href="${siteUrl}/hi" />
    <xhtml:link rel="alternate" hreflang="es" href="${siteUrl}/es" />
    <xhtml:link rel="alternate" hreflang="fr" href="${siteUrl}/fr" />
    <xhtml:link rel="alternate" hreflang="de" href="${siteUrl}/de" />
    <xhtml:link rel="alternate" hreflang="pt" href="${siteUrl}/pt" />
    <xhtml:link rel="alternate" hreflang="id" href="${siteUrl}/id" />
    <xhtml:link rel="alternate" hreflang="ar" href="${siteUrl}/ar" />` : '';
  return `  <url>
    <loc>${siteUrl}${item.url}</loc>${alternates}
    <lastmod>${currentDate}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`;
}).join('\n')}
</urlset>`;

  return new Response(sitemapXml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
