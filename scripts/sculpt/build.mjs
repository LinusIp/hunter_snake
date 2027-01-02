// Builds the sculpted dragon parts: node scripts/sculpt/build.mjs [part ...]  (writes public/models/sculpt/*.glb)
import { mesh } from './sdf.mjs';
import { writeGlb } from './write.mjs';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as C from './crimson-head.mjs';
import * as B from './body.mjs';
import * as F from './phoenix-head.mjs';
import * as FB from './phoenix-body.mjs';
import * as E from './ember.mjs';
import * as S from './shadow-head.mjs';
import * as SB from './shadow-body.mjs';
import * as SH from './sakura-head.mjs';
import * as SKB from './sakura-body.mjs';
import * as J from './jade-head.mjs';
import * as JB from './jade-body.mjs';

const CELL = Number(process.env.CELL ?? 0.013);
const OUT = 'public/models/sculpt';
/** low quality draws `name-low` instead of `name` where a file has one: a head's triangles there */
const LOW = 6000;
/** Adds the jaw morph, and presses the lips together at rest. */
function jawed(m, H) {
  const P = m.position;
  m.morph = new Float32Array(P.length);
  m.morph2 = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) m.morph2.set(H.browMove(P[i], P[i + 1], P[i + 2]), i);
  const a = 0.5;
  const shut = H.press ? 1.06 : 0.95; // pressed a little into each other, so no slit shows
  for (let i = 0; i < P.length; i += 3) {
    const w = H.jaw(P[i + 1], P[i + 2], P[i]);
    const lift = H.press ? H.press(P[i + 1], P[i + 2]) : H.SLOT * (H.seal ? H.seal(P[i + 1], P[i + 2], P[i]) : w);
    P[i + 1] += lift * shut;
    if (!w) continue;
    const y = P[i + 1] - lift * shut - H.HINGE[0];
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
  const [index] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(m.index), Float32Array.from(m.position), 3, A, 5, [0.35, 0.35, 0.35, 0.3, 0.3], null, tris * 3, 1, []);
  const map = new Map();
  for (const i of index) if (!map.has(i)) map.set(i, map.size);
  const pick = (a, k) => { const o = new a.constructor(map.size * k); for (const [i, j] of map) for (let c = 0; c < k; c++) o[j * k + c] = a[i * k + c]; return o; };
  return { ...m, raw: true, index: Uint32Array.from(index, (i) => map.get(i)), position: pick(m.position, 3), normal: pick(m.normal, 3), color: pick(m.color, 4), ...Object.fromEntries(['morph', 'morph2'].filter((k) => m[k]).map((k) => [k, pick(m[k], 3)])) };
}
await MeshoptSimplifier.ready;
const PARTS = {
  'crimson-head': () => {
    const full = jawed(mesh(C.head, { ...C.BOX, cell: CELL * 0.8, paint: C.paint, ao: 0.28, aoGain: 0.7 }), C);
    return writeGlb(`${OUT}/crimson-head.glb`, { head: thin(full, 30000), 'head-low': thin(full, LOW), horn: C.horn(), 'horn-low': C.horn(true), lids: C.lids(), 'lids-low': thin(C.lids(), 900) });
  },
};
PARTS.body = () => writeGlb(`${OUT}/body.glb`, {
  block: { ...B.block(), keep: 1 },
  'block-low': { ...B.block(true), raw: true },
  plate: B.plate(),
  'plate-low': { ...B.plate(true), raw: true },
  spike: B.spike(),
});
PARTS['bat-wing'] = () => {
  const bones = mesh(B.bones, { ...B.WING_BOX, cell: 0.012, paint: B.bonePaint });
  return writeGlb(`${OUT}/bat-wing.glb`, {
    bones: { ...bones, keep: 0.25, error: 0.0012 },
    'bones-low': thin(bones, 900),
    membrane: B.membrane(),
    'membrane-low': { ...B.membrane(12, 8), raw: true },
  });
};
PARTS['phoenix-head'] = async () => {
  const full = jawed(mesh(F.head, { ...F.BOX, cell: CELL * 0.8, paint: F.paint, aoGain: 0.55 }), F);
  const ink = browed([...F.lines(), ...F.marks()].reduce(joined), F);
  return writeGlb(`${OUT}/phoenix-head.glb`, {
    head: await thinPainted(full, 0.24, 0.004),
    'head-low': { ...thin(full, LOW), raw: true },
    ink: { ...ink, raw: true },
    'ink-low': thin(ink, 1500),
  });
};
PARTS['phoenix-body'] = () => {
  const block = mesh(FB.block, { ...FB.BLOCK_BOX, cell: 0.022, paint: FB.blockPaint });
  return writeGlb(`${OUT}/phoenix-body.glb`, { block: { ...block, keep: 0.1, error: 0.002 }, 'block-low': thin(block, 340) });
};
PARTS['phoenix-pillows'] = () => writeGlb(`${OUT}/phoenix-pillows.glb`, Object.fromEntries(Object.entries(FB.pillows()).map(([k, m]) => [k, { ...m, raw: true, keep: 1 }])));
// ------------------------------------------------------------------ the Phoenix's relatives (docs/concepts/09-shop-screen-v2.webp)
/** A relative's head, and the lines drawn on it. */
const relative = async (name, H, aoGain, keep, lines = [0.4, 0.002], more = []) => {
  const full = jawed(mesh(H.head, { ...H.BOX, cell: CELL * 0.8, paint: H.paint, aoGain }), H);
  const ink = [browed(H.lines().reduce(joined, mesh(H.ink, { ...H.BOX, cell: CELL / 2, paint: H.inkPaint })), H), ...more].reduce(joined);
  await writeGlb(`${OUT}/${name}.glb`, { head: await thinPainted(full, keep, 0.004), 'head-low': thin(full, LOW), ink: await thinPainted(ink, ...lines), 'ink-low': thin(ink, 1500) });
};
PARTS['shadow-head'] = () => relative('shadow-head', S, 0.8, 0.26);
PARTS['shadow-body'] = () => {
  const block = SB.lit(mesh(SB.block, { ...SB.BLOCK_BOX, cell: 0.026, paint: SB.blockPaint }));
  return writeGlb(`${OUT}/shadow-body.glb`, { block: { ...block, keep: 0.16, error: 0.003 }, 'block-low': thin(block, 340) });
};
PARTS['sakura-head'] = () => relative('sakura-head', SH, 0.75, 0.24);
PARTS['sakura-body'] = () => writeGlb(`${OUT}/sakura-body.glb`, { block: { ...SKB.blockMesh(), keep: 1, raw: true }, 'block-low': { ...SKB.blockMesh(true), keep: 1, raw: true } });
PARTS['jade-head'] = () => relative('jade-head', J, 0.55, 0.24, [0.3, 0.001], [browed(mesh(J.brow, { ...J.BOX, cell: CELL * 0.6, paint: J.browPaint, aoGain: 0.2 }), { browMove: J.padMove })]);
PARTS['jade-body'] = async () => {
  const { block, light, chest, leaves, hem } = JB.parts();
  const ruff = joined(await thinPainted(leaves, 0.045, 0.03, 0.1), hem);
  await writeGlb(`${OUT}/jade-body.glb`, { block: { ...block, keep: 1 }, 'block-low': { ...light, keep: 1 }, chest, ruff, 'ruff-low': thin(joined(leaves, hem), 320) });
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
