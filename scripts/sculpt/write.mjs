// Writes sculpted meshes as compact GLBs: one node per mesh, COLOR_0 = region weights + baked occlusion, and
// an optional morph target (the jaw opening).
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, reorder, simplifyPrimitive, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer';
import { mkdirSync, statSync } from 'node:fs';
import { dirname } from 'node:path';

export async function writeGlb(path, meshes) {
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene();
  const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  for (const [name, m] of Object.entries(meshes)) {
    const prim = doc.createPrimitive().setIndices(acc('SCALAR', m.index)).setAttribute('POSITION', acc('VEC3', m.position)).setAttribute('NORMAL', acc('VEC3', m.normal)).setAttribute('COLOR_0', acc('VEC4', m.color, true));
    for (const k of ['morph', 'morph2']) if (m[k]) prim.addTarget(doc.createPrimitiveTarget(k).setAttribute('POSITION', acc('VEC3', m[k])));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  const { keep = 0.3, error = 0.001 } = Object.values(meshes)[0];
  await doc.transform(weld());
  // a mesh marked `raw` was built loop by loop to its final shape: it is kept as it is
  for (const m of doc.getRoot().listMeshes()) if (keep < 1 && !meshes[m.getName()].raw) for (const p of m.listPrimitives()) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: keep, error });
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  mkdirSync(dirname(path), { recursive: true });
  await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }).write(path, doc);
  for (const m of doc.getRoot().listMeshes()) console.log('  ', m.getName(), m.listPrimitives()[0].getIndices().getCount() / 3);
  const tris = doc.getRoot().listMeshes().reduce((k, m) => k + m.listPrimitives().reduce((j, p) => j + p.getIndices().getCount() / 3, 0), 0);
  console.log(`${path}: ${(statSync(path).size / 1024).toFixed(0)} kB, ${Math.round(tris)} triangles`);
}
