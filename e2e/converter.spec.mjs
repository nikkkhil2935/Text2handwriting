import { test, expect } from '@playwright/test';
test('homepage metadata and editor hydration', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://texttohandwriting.me/');
  const editor = page.locator('textarea[placeholder^="Type or paste your text"]');
  await expect(editor).toBeVisible();
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await editor.fill('Browser regression test');
  await expect(editor).toHaveValue('Browser regression test');
});
test('worker renders a PNG and echoes request ID', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => new Promise((resolve, reject) => {
    const worker = new Worker('/workers/render.worker.js');
    const timer = setTimeout(() => { worker.terminate(); reject(new Error('Worker timeout')); }, 25000);
    worker.onmessage = ({ data }) => {
      clearTimeout(timer); worker.terminate();
      resolve({ type: data.type, message: data.message, requestId: data.requestId, pages: data.pages?.length, signature: data.pages?.[0] ? Array.from(new Uint8Array(data.pages[0]).slice(0, 8)) : [] });
    };
    worker.onerror = (error) => { clearTimeout(timer); worker.terminate(); reject(new Error(error.message)); };
    worker.postMessage({ requestId: 41, text: 'Test handwriting', fontName: 'Architects Daughter', fontUrl: '/fonts/neat/ArchitectsDaughter.woff2' });
  }));
  expect(result, result.message).toMatchObject({ type: 'success', requestId: 41, pages: 1, signature: [137,80,78,71,13,10,26,10] });
});
test('sitemap and main tools are reachable', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain('https://texttohandwriting.me/bulk-generator/');
  for (const path of ['/bulk-generator/', '/signature-generator/', '/notebook-paper-generator/', '/blog/']) {
    expect((await request.get(path)).ok(), path).toBeTruthy();
  }
});
