// Builds the sculpted dragon parts: node scripts/sculpt/build.mjs [part ...]  (writes public/models/sculpt/*.glb)
import { mesh } from './sdf.mjs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { writeGlb } from './write.mjs';
import * as C from './crimson-head.mjs';
import * as B from './body.mjs';
import * as F from './phoenix-head.mjs';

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
    P[i + 1] += H.SLOT * 0.95 * (H.seal ? H.seal(y + H.HINGE[0], z + H.HINGE[1], P[i]) : w);
  }
  return m;
}
const joined = (a, b) => ({
  ...Object.fromEntries([['position', Float32Array], ['normal', Float32Array], ['color', Uint8Array]].map(([k, T]) => [k, T.from([...a[k], ...b[k]])])),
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
async function thin(m, keep, error, paint = 0.35) {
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
PARTS['phoenix-head'] = async () => writeGlb(`${OUT}/phoenix-head.glb`, {
  head: await thin(jawed(mesh(F.head, { ...F.BOX, cell: CELL * 0.8, paint: F.paint, aoGain: 0.55 }), F), 0.24, 0.004),
  ink: await thin(browed(F.lines().reduce(joined, mesh(F.ink, { ...F.BOX, cell: CELL / 2, paint: F.inkPaint })), F), 0.4, 0.002),
  horn: await thin(mesh(C.horn, { ...C.HORN_BOX, cell: CELL, paint: C.hornPaint }), 0.3, 0.002),
});
const want = process.argv.slice(2);
await Promise.all(Object.entries(PARTS).filter(([k]) => !want.length || want.includes(k)).map(([, f]) => f()));
