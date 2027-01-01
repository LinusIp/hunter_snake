// Builds the sculpted dragon parts: node scripts/sculpt/build.mjs [part ...]  (writes public/models/sculpt/*.glb)
import { mesh } from './sdf.mjs';
import { writeGlb } from './write.mjs';
import * as C from './crimson-head.mjs';
import * as B from './body.mjs';
import * as F from './phoenix-head.mjs';
import * as E from './ember.mjs';

const CELL = Number(process.env.CELL ?? 0.013);
const OUT = 'public/models/sculpt';
/** Adds the jaw morph, and presses the lips together at rest. */
function jawed(m, H) {
  const P = m.position;
  m.morph = new Float32Array(P.length);
  m.morph2 = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) m.morph2.set(H.browMove(P[i], P[i + 1], P[i + 2]), i);
  const a = 0.5;
  for (let i = 0; i < P.length; i += 3) {
    const w = H.jaw(P[i + 1], P[i + 2], P[i]);
    if (!w) continue;
    const y = P[i + 1] - H.HINGE[0];
    const z = P[i + 2] - H.HINGE[1];
    const t = a * w;
    m.morph[i + 1] = y * Math.cos(t) + z * Math.sin(t) - y;
    m.morph[i + 2] = z * Math.cos(t) - y * Math.sin(t) - z;
    P[i + 1] += H.SLOT * 0.95 * w;
  }
  return m;
}
const PARTS = {
  'crimson-head': () => writeGlb(`${OUT}/crimson-head.glb`, { head: { ...jawed(mesh(C.head, { ...C.BOX, cell: CELL, paint: C.paint }), C), keep: 0.28, error: 0.0012 }, horn: mesh(C.horn, { ...C.HORN_BOX, cell: CELL, paint: C.hornPaint }) }),
};
PARTS.body = () => writeGlb(`${OUT}/body.glb`, {
  block: { ...mesh(B.block, { ...B.BLOCK_BOX, cell: 0.03, paint: B.blockPaint }), keep: 0.12, error: 0.004 },
  plate: mesh(B.plate, { ...B.PLATE_BOX, cell: 0.02 }),
  spike: mesh(B.spike, { ...B.SPIKE_BOX, cell: 0.02 }),
});
PARTS['bat-wing'] = () => writeGlb(`${OUT}/bat-wing.glb`, {
  bones: { ...mesh(B.bones, { ...B.WING_BOX, cell: 0.016, paint: B.bonePaint }), keep: 0.25, error: 0.002 },
  membrane: mesh(B.membrane, { ...B.WING_BOX, cell: 0.016 }),
});
PARTS['phoenix-head'] = () => writeGlb(`${OUT}/phoenix-head.glb`, {
  head: { ...jawed(mesh(F.head, { ...F.BOX, cell: CELL, paint: F.paint }), F), keep: 0.28, error: 0.0012 },
  horn: mesh(C.horn, { ...C.HORN_BOX, cell: CELL, paint: C.hornPaint }),
});
// Ember the hatchling (docs/concepts/11-evo-1-hatchling-sheet.webp)
PARTS['ember-head'] = () => writeGlb(`${OUT}/ember-head.glb`, { head: { ...E.jawed(mesh(E.head, { ...E.BOX, cell: CELL * 0.85, paint: E.paint, aoGain: 0.65 })), keep: 0.25, error: 0.0006 } });
const clad = (g, s) => E.clad(mesh(g, { ...E.BLOCK_BOX, cell: 0.03 }), mesh(s, { ...E.BLOCK_BOX, cell: 0.03 }));
PARTS['ember-body'] = () => writeGlb(`${OUT}/ember-body.glb`, {
  block: { ...clad(E.green, E.slab), keep: 0.16, error: 0.003 },
  inset: clad(E.green, E.slabInset),
  tail: clad(E.tailGreen, E.tailSlab),
});
PARTS['ember-bits'] = () => writeGlb(`${OUT}/ember-bits.glb`, { shell: { ...E.shell(), keep: 1, error: 0 }, tongue: mesh(E.tongue, { ...E.TONGUE_BOX, cell: 0.01 }) });
const want = process.argv.slice(2);
await Promise.all(Object.entries(PARTS).filter(([k]) => !want.length || want.includes(k)).map(([, f]) => f()));
