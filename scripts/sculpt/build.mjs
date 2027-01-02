// Builds the sculpted dragon parts: node scripts/sculpt/build.mjs [part ...]  (writes public/models/sculpt/*.glb)
import { mesh } from './sdf.mjs';
import { writeGlb } from './write.mjs';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as C from './crimson-head.mjs';
import * as B from './body.mjs';
import * as F from './phoenix-head.mjs';
import * as FB from './phoenix-body.mjs';
import * as E from './ember.mjs';
import * as J from './jade-head.mjs';
import * as JB from './jade-body.mjs';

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
    const lift = H.press ? H.press(P[i + 1], P[i + 2]) : H.SLOT * (H.seal ? H.seal(P[i + 1], P[i + 2], P[i]) : w);
    P[i + 1] += lift * 0.95;
    if (!w) continue;
    const y = P[i + 1] - lift * 0.95 - H.HINGE[0];
    const z = P[i + 2] - H.HINGE[1];
    const t = a * w;
    m.morph[i + 1] = y * Math.cos(t) + z * Math.sin(t) - y;
    m.morph[i + 2] = z * Math.cos(t) - y * Math.sin(t) - z;
  }
  return m;
}
const joined = (a, b) => ({
  ...Object.fromEntries([['position', Float32Array], ['normal', Float32Array], ['color', Uint8Array], ['morph', Float32Array], ['morph2', Float32Array]].filter(([k]) => a[k]).map(([k, T]) => [k, T.from([...a[k], ...b[k]])])),
  index: Uint32Array.from([...a.index, ...[...b.index].map((i) => i + a.position.length / 3)]),
});
/** Lines drawn on the clay: they stay with the upper lip, and move with the brows. */
function browed(m, H) {
  const P = m.position;
  m.morph = new Float32Array(P.length);
  m.morph2 = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) m.morph2.set(H.browMove(P[i], P[i + 1], P[i + 2]), i);
  return m;
}
/** Thins a mesh where neither its shape nor its paint changes (the writer's own pass looks at the shape alone). */
async function thinPainted(m, keep, error, paint = 0.35) {
  await MeshoptSimplifier.ready;
  const n = m.position.length / 3;
  const attr = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) attr.set([...m.normal.subarray(i * 3, i * 3 + 3), ...[0, 1, 2, 3].map((k) => m.color[i * 4 + k] / 255)], i * 7);
  const [index] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(m.index), Float32Array.from(m.position), 3, attr, 7, [0.1, 0.1, 0.1, paint, paint, paint, paint * 0.5], null, Math.floor((m.index.length * keep) / 3) * 3, error, []);
  const at = new Map();
  for (const i of index) if (!at.has(i)) at.set(i, at.size);
  const pick = (a, k) => { const out = new a.constructor(at.size * k); for (const [i, j] of at) for (let c = 0; c < k; c++) out[j * k + c] = a[i * k + c]; return out; };
  return { ...m, ...Object.fromEntries(['position', 'normal', 'morph', 'morph2'].filter((k) => m[k]).map((k) => [k, pick(m[k], 3)])), color: pick(m.color, 4), index: Uint32Array.from(index, (i) => at.get(i)), keep: 1 };
}
/** Thins a mesh to about `tris` triangles, keeping them where the clay turns or its shading changes: thinned by
 *  position alone, broad soft curves come out faceted. */
function thin(m, tris) {
  const n = m.position.length / 3;
  const A = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) A.set([m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2], m.color[i * 4 + 1] / 255, m.color[i * 4 + 3] / 255], i * 5);
  const [index] = MeshoptSimplifier.simplifyWithAttributes(m.index, m.position, 3, A, 5, [0.35, 0.35, 0.35, 0.3, 0.3], null, tris * 3, 1, []);
  const map = new Map();
  for (const i of index) if (!map.has(i)) map.set(i, map.size);
  const pick = (a, k) => { const o = new a.constructor(map.size * k); for (const [i, j] of map) for (let c = 0; c < k; c++) o[j * k + c] = a[i * k + c]; return o; };
  return { ...m, raw: true, index: Uint32Array.from(index, (i) => map.get(i)), position: pick(m.position, 3), normal: pick(m.normal, 3), color: pick(m.color, 4), morph: pick(m.morph, 3), morph2: pick(m.morph2, 3) };
}
await MeshoptSimplifier.ready;
const PARTS = {
  'crimson-head': () => writeGlb(`${OUT}/crimson-head.glb`, { head: thin(jawed(mesh(C.head, { ...C.BOX, cell: CELL * 0.8, paint: C.paint, ao: 0.28 }), C), 30000), horn: C.horn(), lids: C.lids() }),
};
PARTS.body = () => writeGlb(`${OUT}/body.glb`, {
  block: { ...B.block(), keep: 1 },
  plate: B.plate(),
  spike: B.spike(),
});
PARTS['bat-wing'] = () => writeGlb(`${OUT}/bat-wing.glb`, {
  bones: { ...mesh(B.bones, { ...B.WING_BOX, cell: 0.012, paint: B.bonePaint }), keep: 0.25, error: 0.0012 },
  membrane: B.membrane(),
});
PARTS['phoenix-head'] = async () => writeGlb(`${OUT}/phoenix-head.glb`, {
  head: await thinPainted(jawed(mesh(F.head, { ...F.BOX, cell: CELL * 0.8, paint: F.paint, aoGain: 0.55 }), F), 0.24, 0.004),
  ink: await thinPainted(browed(F.lines().reduce(joined, mesh(F.ink, { ...F.BOX, cell: CELL / 2, paint: F.inkPaint })), F), 0.4, 0.002),
  horn: C.horn(),
});
PARTS['phoenix-body'] = () => writeGlb(`${OUT}/phoenix-body.glb`, {
  block: { ...mesh(FB.block, { ...FB.BLOCK_BOX, cell: 0.026, paint: FB.blockPaint }), keep: 0.13, error: 0.003 },
});
// Jade (docs/concepts/09-shop-screen-v2.webp): its own face, and body blocks edged in gold
PARTS['jade-head'] = async () => writeGlb(`${OUT}/jade-head.glb`, {
  head: await thinPainted(jawed(mesh(J.head, { ...J.BOX, cell: CELL * 0.8, paint: J.paint, aoGain: 0.55 }), J), 0.24, 0.004),
  ink: await thinPainted([browed(J.lines().reduce(joined, mesh(J.ink, { ...J.BOX, cell: CELL / 2, paint: J.inkPaint })), J), browed(mesh(J.brow, { ...J.BOX, cell: CELL * 0.6, paint: J.browPaint, aoGain: 0.2 }), { browMove: J.padMove })].reduce(joined), 0.3, 0.001),
});
PARTS['jade-body'] = async () => {
  const { block, chest, ruff } = JB.parts();
  await writeGlb(`${OUT}/jade-body.glb`, { block: await thinPainted(block, 0.09, 0.006, 0.1), chest: await thinPainted(chest, 0.035, 0.02, 0.2), ruff: await thinPainted(ruff, 0.045, 0.03, 0.1) });
};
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
