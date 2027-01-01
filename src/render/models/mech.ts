/** Geometry for the Mecha Serpent: chamfered armour blocks, screw heads and glowing joint rings. */
import * as THREE from 'three';
import { merge } from './clay.ts';

/** A box with its four long edges cut at 45° (an octagonal section), lightly bevelled, centred, length along z. */
export function chamferBox(w: number, h: number, l: number, c: number, bevel = 0.03): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const k = c;
  s.moveTo(-x + k, -y);
  s.lineTo(x - k, -y);
  s.lineTo(x, -y + k);
  s.lineTo(x, y - k);
  s.lineTo(x - k, y);
  s.lineTo(-x + k, y);
  s.lineTo(-x, y - k);
  s.lineTo(-x, -y + k);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: l - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -(l - bevel * 2) / 2);
  g.computeVertexNormals();
  return g;
}

/** Little domed screw heads at the given points (x, y, z, face: 0 = -z front, 1 = +x side, 2 = top), merged. */
export function screwHeads(pts: [number, number, number, number][], r: number): THREE.BufferGeometry {
  const one = new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  one.scale(1, 0.55, 1);
  const parts = pts.map(([x, y, z, face]) => {
    const g = one.clone();
    if (face === 0) g.rotateX(-Math.PI / 2);
    else if (face === 1) g.rotateZ(-Math.PI / 2);
    else if (face === 3) g.rotateZ(Math.PI / 2);
    g.translate(x, y, z);
    return g;
  });
  const out = merge(parts);
  if (out.attributes.uv) out.deleteAttribute('uv');
  return out;
}

/** Screws at the corners of a block's side panels and top plate. */
export function blockScrews(w: number, h: number, l: number): THREE.BufferGeometry {
  const pts: [number, number, number, number][] = [];
  const ix = w / 2 + 0.002;
  const iy = h / 2 - 0.14;
  const iz = l / 2 - 0.13;
  for (const s of [1, -1]) for (const y of [-iy, iy]) for (const z of [-iz, iz]) pts.push([s * ix, y, z, s > 0 ? 1 : 3]);
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) for (const z of [-iz, iz]) pts.push([x, h / 2 + 0.002, z, 2]);
  return screwHeads(pts, 0.032);
}
