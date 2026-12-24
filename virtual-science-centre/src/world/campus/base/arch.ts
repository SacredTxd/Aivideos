// The arch over the broad walk between the campus and the north concourse: two steel ribs with a crown of fins, one in
// the colour of each place in the museum, and the centre's name on a board under the crown. The name and the lights
// along the ribs shine at night.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Plates } from '../../hall';
import { LAYOUT } from '../layout';
import { PLACES } from '../order';
import type { Kit } from './kit';
import { drawLettering } from './signs';

const RIB = 0xf4f1e8;
const BOARD = 0x1f3038;

/** its height at the crown, and the height of the board with the name */
const HEIGHT = 7.8;
const BOARD_Y = 5.55;

export function buildArch(b: Kit, lit: Plates): void {
  const { x: cx, z: cz, span } = LAYOUT.arch;
  const [H, Y] = [HEIGHT, BOARD_Y];
  const half = span / 2;
  const m = new THREE.Matrix4().setPosition(cx, 0, cz);
  const all = [b.stone, b.paint, b.steel, b.lamp];
  for (const x of all) x.xf = m;
  const at = (t: number, dz = 0, out = 0): [number, number, number] => {
    // t from 0 at one foot to 1 at the other, along half an ellipse; `out` steps away from its middle
    const q = Math.PI * (1 - t);
    const [x, y] = [Math.cos(q) * half, Math.sin(q) * H];
    const n = Math.hypot(Math.cos(q) / half, Math.sin(q) / H);
    return [x + (Math.cos(q) / half / n) * out, y + (Math.sin(q) / H / n) * out, dz];
  };
  const N = 30;
  for (const dz of [-0.5, 0.5])
    for (let i = 0; i < N; i++) {
      const p = at(i / N, dz);
      const q = at((i + 1) / N, dz);
      b.paint.beam(p, q, 0.24, RIB);
    }
  // the ribs are tied together, with a strip of light along the underside between them
  for (let i = 1; i < N; i++) {
    const [x, y] = at(i / N);
    if (i % 2 === 0) b.paint.box(0.1, 0.1, 1, x, y, 0, RIB);
  }
  for (let i = 1; i < N - 1; i++) b.lamp.beam(at(i / N, 0, -0.02), at((i + 1) / N, 0, -0.02), 0.07, 0xfff3d8);

  /* ---- the crown: a fin for each place in the museum, longest at the top ---- */
  PLACES.forEach((g, i) => {
    const t = 0.13 + (0.74 * i) / (PLACES.length - 1);
    const long = 0.55 + 0.55 * Math.sin(Math.PI * t) ** 2;
    const p = at(t, 0, 0.16);
    const q = at(t, 0, 0.16 + long);
    const col = new THREE.Color(g.colour.main).lerp(new THREE.Color(0xffffff), 0.16);
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], 0);
    const fin = new THREE.BoxGeometry(0.42, long, 0.1);
    fin.rotateZ(Math.atan2(d.y, d.x) - Math.PI / 2).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0);
    b.paint.add(fin, col);
    b.steel.beam(at(t, 0, 0), p, 0.08, 0x59616b);
  });

  /* ---- feet ---- */
  for (const s of [-1, 1]) {
    b.stone.box(1.5, 0.75, 1.9, s * half, 0.375, 0, 0xcfcac0);
    b.stone.box(1.7, 0.12, 2.1, s * half, 0.06, 0, 0xb7b3aa);
    b.stone.box(1.3, 0.12, 1.7, s * half, 0.8, 0, 0xe0dcd2);
    b.colliders.push(boxCollider(cx + s * half, 1.4, cz, 1.5, 2.8, 1.9));
  }

  /* ---- the name ---- */
  const w = 9.7;
  b.paint.box(w, 1.25, 0.3, 0, Y, 0, BOARD);
  for (const y of [-0.66, 0.66]) b.paint.box(w + 0.16, 0.08, 0.38, 0, Y + y, 0, 0xe2a91a);
  for (const x of [-3.4, 0, 3.4]) {
    const roof = H * Math.sqrt(1 - (x / half) ** 2);
    for (const dz of [-0.13, 0.13]) b.steel.beam([x, Y + 0.6, dz], [x, roof, dz * 3.6], 0.05, 0x59616b);
  }
  for (const x of all) x.xf = null;
  lit.xf = m;
  for (const ry of [0, Math.PI]) lit.add(9.1, 0.8, [0, Y - 0.01, ry ? -0.156 : 0.156], drawLettering, { ry, px: 200 });
  lit.xf = null;
}
