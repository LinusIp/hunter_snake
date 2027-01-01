// Prepares the Tripo image-to-3D parts for the game.
//   in:  assets/models-src/<skin>/<part>.glb   (raw uploads, not committed: see .gitignore)
//        assets/models-src/<skin>/parts.json   (optional per-part overrides, see NORMAL below)
//   out: public/models/<skin>/<part>.glb       (optimised), public/models/manifest.json
// Parts: head, block, tail, wing, whole. Usage: node scripts/glb.mjs [skin ...]
//
// Each part is simplified, its textures resized to at most 1024 px and stored as WebP, its vertices quantised
// and meshopt-compressed, and it is normalised to the game's axes (y up, the head looking down -z, one body
// block = one 0.9 grid cube) so the renderer can assemble it without knowing where it came from.
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, weld, simplify, textureCompress, reorder, quantize, meshopt, prune, flatten, join } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join as pjoin } from 'node:path';

const SRC = 'assets/models-src';
const OUT = 'public/models';

/**
 * How each part is placed. fit: which size to scale to (axis and length); at: where the box goes (per axis,
 * 'c' centre, or a number for the min/max face: { minY: -0.45 } etc.); rotateY: degrees, applied first (Tripo
 * models face +z; the head must face -z). ratio: how much of the mesh to keep when simplifying.
 */
const NORMAL = {
  head: { rotateY: 180, fit: ['x', 1.2], at: { x: 'c', minY: -0.45, maxZ: 0.55 }, ratio: 0.5, tex: 1024 },
  block: { rotateY: 0, fit: ['x', 0.9], at: { x: 'c', y: 'c', z: 'c' }, ratio: 0.25, tex: 512 },
  tail: { rotateY: 0, fit: ['x', 0.9], at: { x: 'c', y: 'c', minZ: 0 }, ratio: 0.35, tex: 512 },
  wing: { rotateY: 0, fit: ['max', 1.7], at: { minX: 0, y: 'c', z: 'c' }, ratio: 0.4, tex: 512 },
  whole: { rotateY: 0, fit: ['y', 2.4], at: { x: 'c', minY: 0, z: 'c' }, ratio: 0.5, tex: 1024 },
};

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const only = process.argv.slice(2);
const skins = existsSync(SRC) ? readdirSync(SRC).filter((d) => statSync(pjoin(SRC, d)).isDirectory() && (!only.length || only.includes(d))) : [];
const manifestPath = pjoin(OUT, 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

for (const skin of skins) {
  const overrides = existsSync(pjoin(SRC, skin, 'parts.json')) ? JSON.parse(readFileSync(pjoin(SRC, skin, 'parts.json'), 'utf8')) : {};
  mkdirSync(pjoin(OUT, skin), { recursive: true });
  manifest[skin] = {};
  for (const part of Object.keys(NORMAL)) {
    const file = pjoin(SRC, skin, `${part}.glb`);
    if (!existsSync(file)) continue;
    const n = { ...NORMAL[part], ...(overrides[part] ?? {}) };
    const doc = await io.read(file);
    const before = statSync(file).size;

    // one root that carries the normalising transform
    const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
    const root = doc.createNode(`${part}-root`);
    for (const c of scene.listChildren()) {
      scene.removeChild(c);
      root.addChild(c);
    }
    scene.addChild(root);
    const ry = ((n.rotateY ?? 0) * Math.PI) / 180;
    const rx = ((n.rotateX ?? 0) * Math.PI) / 180;
    // rotate (x then y), measure, scale to fit, then move the box where it belongs
    const qx = [Math.sin(rx / 2), 0, 0, Math.cos(rx / 2)];
    const qy = [0, Math.sin(ry / 2), 0, Math.cos(ry / 2)];
    const q = [
      qy[3] * qx[0] + qy[0] * qx[3] + qy[1] * qx[2] - qy[2] * qx[1],
      qy[3] * qx[1] - qy[0] * qx[2] + qy[1] * qx[3] + qy[2] * qx[0],
      qy[3] * qx[2] + qy[0] * qx[1] - qy[1] * qx[0] + qy[2] * qx[3],
      qy[3] * qx[3] - qy[0] * qx[0] - qy[1] * qx[1] - qy[2] * qx[2],
    ];
    root.setRotation(q);
    let b = getBounds(scene);
    const size = [0, 1, 2].map((k) => b.max[k] - b.min[k]);
    const [axis, len] = n.fit;
    const cur = axis === 'max' ? Math.max(...size) : size['xyz'.indexOf(axis)];
    const s = len / cur;
    root.setScale([s, s, s]);
    b = getBounds(scene);
    const t = [0, 0, 0];
    'xyz'.split('').forEach((ax, k) => {
      const A = ax.toUpperCase();
      if (n.at[ax] === 'c') t[k] = -(b.min[k] + b.max[k]) / 2;
      else if (n.at[`min${A}`] !== undefined) t[k] = n.at[`min${A}`] - b.min[k];
      else if (n.at[`max${A}`] !== undefined) t[k] = n.at[`max${A}`] - b.max[k];
    });
    root.setTranslation(t);

    await doc.transform(
      dedup(),
      flatten(),
      join(),
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: n.ratio, error: 0.0015 }),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [n.tex, n.tex], quality: 86 }),
      prune(),
      reorder({ encoder: MeshoptEncoder }),
      quantize(),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );
    doc.createExtension(EXTMeshoptCompression).setRequired(true);
    const out = pjoin(OUT, skin, `${part}.glb`);
    await io.write(out, doc);
    const after = statSync(out).size;
    const tris = doc.getRoot().listMeshes().reduce((k, m) => k + m.listPrimitives().reduce((j, p) => j + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
    manifest[skin][part] = { bytes: after, tris: Math.round(tris) };
    console.log(`${skin}/${part}: ${(before / 1e6).toFixed(2)} MB -> ${(after / 1e3).toFixed(0)} kB, ${Math.round(tris)} triangles`);
  }
  const total = Object.values(manifest[skin]).reduce((k, p) => k + p.bytes, 0);
  console.log(`${skin}: ${(total / 1e6).toFixed(2)} MB in all${total > 1.5e6 ? '  (over the 1.5 MB budget: lower ratio/tex in parts.json)' : ''}`);
}
mkdirSync(OUT, { recursive: true });
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
