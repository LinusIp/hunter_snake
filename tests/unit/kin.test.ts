import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { KIN, type Kin } from '../../src/render/models/kin/index.ts';
import { portrait, standing } from '../../src/render/models/ShopPose.tsx';

const sound = (g: BufferGeometry) => {
  const p = g.attributes.position!.array;
  return p.length > 0 && p.every((v) => Number.isFinite(v));
};
const triangles = (g: BufferGeometry) => (g.index?.count ?? g.attributes.position!.count) / 3;

describe("the Phoenix's relatives", () => {
  for (const [name, kin] of Object.entries(KIN) as [string, Kin][]) {
    it(`${name}: wings and plume are sound, and lighter on low quality`, () => {
      const F = kin.feathers;
      const parts: ((low: boolean) => BufferGeometry)[] = [(low) => F.wing(false, low), (low) => F.plume(low)];
      if (F.arm) parts.push((low) => F.arm!(false, low));
      for (const make of parts) {
        expect(sound(make(false))).toBe(true);
        expect(sound(make(true))).toBe(true);
        expect(triangles(make(true))).toBeLessThan(triangles(make(false)) * 0.6);
      }
    });
    it(`${name}: the shop looks at it through its card's camera, or through a wider one of its own`, () => {
      const { look, tall } = kin.card.shop ?? kin.card;
      const [at, to] = portrait(`x_${name}`, 20);
      expect(standing(`x_${name}`)).toBe(kin.pose);
      expect(to).toEqual([0, look, 0]);
      expect(Math.hypot(...at.map((v, i) => v - to[i]!))).toBeCloseTo(tall / 2 / Math.tan(Math.PI / 18), 5);
    });
    it(`${name}: each bent block has its curve`, () => {
      if (kin.pose.turns) expect(kin.pose.turns.length).toBe(kin.pose.placed!.length);
    });
  }
});
