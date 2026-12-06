import { describe, expect, it } from 'vitest';
import { GET } from '../pages/sitemap.xml';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

describe('production sitemap', () => {
  it('uses trailing slash canonical URLs and no artificial modification dates', async () => {
    const xml = await (await GET({} as never)).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
    expect(urls.length).toBeGreaterThan(10);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every(url => url.endsWith('/'))).toBe(true);
    expect(xml).not.toContain('<lastmod>');
    expect(xml).toContain('hreflang="hi" href="https://texttohandwriting.me/hi/"');
  });
});

describe('render worker error protocol', () => {
  it('returns the request identifier on rendering failure', async () => {
    const messages: unknown[] = [];
    const self = { postMessage: (message: unknown) => messages.push(message), onmessage: async (_event: unknown) => {} };
    const source = readFileSync('public/workers/render.worker.js', 'utf8');
    runInNewContext(source, { self, console });
    await self.onmessage({ data: { requestId: 42, text: 'hello' } });
    expect(messages).toEqual([expect.objectContaining({ type: 'error', requestId: 42 })]);
  });
});
