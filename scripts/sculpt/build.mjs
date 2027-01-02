// Builds the sculpted dragon parts: node scripts/sculpt/build.mjs [part ...]  (writes public/models/sculpt/*.glb)
import { mesh } from './sdf.mjs';
import { writeGlb } from './write.mjs';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as C from './crimson-head.mjs';
import * as B from './body.mjs';
import * as F from './phoenix-head.mjs';
import * as FB from './phoenix-body.mjs';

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
    const lift = H.press ? H.press(P[i + 1], P[i + 2]) : H.SLOT * w;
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
PARTS['phoenix-head'] = () => writeGlb(`${OUT}/phoenix-head.glb`, {
  head: { ...jawed(mesh(F.head, { ...F.BOX, cell: CELL, paint: F.paint }), F), keep: 0.28, error: 0.0012 },
  horn: C.horn(),
});
PARTS['phoenix-body'] = () => writeGlb(`${OUT}/phoenix-body.glb`, {
  block: { ...mesh(FB.block, { ...FB.BLOCK_BOX, cell: 0.026, paint: FB.blockPaint }), keep: 0.13, error: 0.003 },
});
const want = process.argv.slice(2);
await Promise.all(Object.entries(PARTS).filter(([k]) => !want.length || want.includes(k)).map(([, f]) => f()));
