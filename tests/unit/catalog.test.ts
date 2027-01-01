import { describe, expect, it } from 'vitest';
import { BUNDLES, ITEMS, ITEM_BY_ID, SKINS, dailyDeals, isForSale } from '../../src/shared/catalog.ts';
import { ACHIEVEMENTS } from '../../src/shared/progress.ts';

describe('catalogue', () => {
  it('has 80+ skins, of which 15+ are shaped and animated, with unique ids', () => {
    expect(SKINS.length).toBeGreaterThanOrEqual(80);
    expect(SKINS.filter((s) => s.shape).length).toBeGreaterThanOrEqual(15);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
  });
  it('every shaped skin has a renderer definition', async () => {
    // Shapes.tsx pulls in three.js; import lazily so the rest of the suite stays light
    const { SHAPES } = await import('../../src/render/Shapes.tsx');
    for (const s of SKINS.filter((x) => x.shape)) expect(SHAPES[s.shape!], s.id).toBeTruthy();
  });
  it('shaped skins are the top price tier', () => {
    const top = Math.max(...SKINS.filter((s) => !s.shape && isForSale(s)).map((s) => s.price));
    for (const s of SKINS.filter((x) => x.shape)) expect(s.price).toBeGreaterThanOrEqual(5000);
    expect(top).toBeLessThan(10000);
  });
  it('bundles and unlocks point at real things', () => {
    for (const b of BUNDLES) for (const id of b.items) expect(ITEM_BY_ID.get(id), id).toBeTruthy();
    for (const i of ITEMS) if (i.unlock?.type === 'achievement') expect(ACHIEVEMENTS.some((a) => a.id === (i.unlock as { id: string }).id), i.id).toBe(true);
  });
  it('daily deals are three different items, the same for everyone on a day', () => {
    const d = dailyDeals(Date.UTC(2027, 0, 1, 3));
    expect(new Set(d).size).toBe(3);
    expect(dailyDeals(Date.UTC(2027, 0, 1, 22))).toEqual(d);
  });
});
