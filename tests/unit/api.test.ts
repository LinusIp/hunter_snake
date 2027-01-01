import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, saving } from '../../src/state/api.ts';

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
afterEach(() => vi.unstubAllGlobals());

describe('saving', () => {
  it('sends changes one at a time, in order, also after one fails', async () => {
    const log: string[] = [];
    let busy = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      busy++;
      expect(busy).toBe(1);
      log.push(url);
      await new Promise((r) => setTimeout(r, 5));
      busy--;
      return url.endsWith('equip') ? answer({ error: 'no' }, 400) : answer({});
    });
    const all = [api.story(['intro']), api.equip('skin', 'moss').catch((e: Error) => e.message), api.nest({ do: 'hatch' }), api.me()];
    expect(saving()).toBe(true);
    expect((await Promise.all(all))[1]).toBe('no');
    expect(log).toEqual(['/api/story', '/api/equip', '/api/nest', '/api/me']);
    expect(saving()).toBe(false);
  });
});
