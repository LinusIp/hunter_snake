/** Flame feathers for the phoenix: a curved, pointed leaf with a colour gradient from the quill to the tip. */
import * as THREE from 'three';
import { geo, gradient } from './clay.ts';

/** A feather `len` long and `w` wide, quill at the origin, growing along +y, cupped towards +z. */
export function featherGeo(len: number, w: number, colors: [string, string, string]): THREE.BufferGeometry {
  return geo(`feather-${len}-${w}-${colors.join()}`, () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(w * 0.9, len * 0.18, w * 0.75, len * 0.65, w * 0.08, len * 0.97);
    s.quadraticCurveTo(0, len * 1.02, -w * 0.12, len * 0.9);
    s.bezierCurveTo(-w * 0.55, len * 0.6, -w * 0.6, len * 0.2, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 2, curveSegments: 10 });
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / len;
      const x = pos.getX(i) / w;
      // cup across, and curl the tip back
      pos.setZ(i, pos.getZ(i) + x * x * 0.06 + y * y * len * 0.18);
    }
    g.computeVertexNormals();
    return gradient(g, 'y', [[0, colors[0]], [0.55, colors[1]], [1, colors[2]]]);
  });
}
