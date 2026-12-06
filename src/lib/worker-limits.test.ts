import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync('public/workers/render.worker.js', 'utf8');
async function run(data: Record<string, unknown>) {
  const messages: unknown[] = [];
  const self = { postMessage: (m: unknown) => messages.push(m), onmessage: async (_e: unknown) => {} };
  runInNewContext(source, { self, console });
  await self.onmessage({ data: { text: 'test', requestId: 7, ...data } });
  return messages;
}
describe('worker resource limits', () => {
  it.each([
    [{ text: 'x'.repeat(500001) }, 'character limit'],
    [{ dpiMultiplier: Infinity }, 'Invalid rendering'],
    [{ dpiMultiplier: 100 }, 'resolution is too large'],
    [{ margins: { top: 0, bottom: 0, left: 800, right: 0 } }, 'no printable space'],
    [{ gridSize: 0 }, 'Invalid rendering']
  ])('rejects invalid settings %#', async (data, expected) => {
    expect(await run(data as Record<string, unknown>)).toEqual([expect.objectContaining({
      type: 'error', requestId: 7, message: expect.stringContaining(expected as string)
    })]);
  });
});
