// The arch over the way in: two steel ribs with a crown of fifteen fins, one in the colour of each part of the
// museum, and the centre's name on a board under the crown. The name and the lights along the ribs shine at night.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import { drawLettering, FONT, HALL_COLOURS } from '../campus/base/signs';
import { LAYOUT } from '../campus/layout';
import type { Batches, Plates } from '../hall';
import { ARCH } from './layout';

const RIB = 0xf4f1e8;
const BOARD = 0x1f3038;

export function buildArch(b: Batches, lit: Plates, colliders: THREE.BufferGeometry[]): void {
  const { a, b: e, height: H, board: Y } = ARCH;
  const cx = (a.x + e.x) / 2;
  const cz = (a.z + e.z) / 2;
  const half = Math.hypot(e.x - a.x, e.z - a.z) / 2;
  // built facing +z, then turned so that its front looks back at whoever walks up to it from the stop
  const yaw = Math.atan2(e.z - a.z, e.x - a.x) * -1;
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, 0, cz);
  const all = [b.stone, b.paint, b.steel, b.lamp, b.timber];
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

  /* ---- the crown: a fin for each part of the museum, longest at the top ---- */
  const parts = LAYOUT.halls;
  parts.forEach((g, i) => {
    const t = 0.13 + (0.74 * i) / (parts.length - 1);
    const long = 0.55 + 0.55 * Math.sin(Math.PI * t) ** 2;
    const p = at(t, 0, 0.16);
    const q = at(t, 0, 0.16 + long);
    const col = new THREE.Color(HALL_COLOURS[g.id].main).lerp(new THREE.Color(0xffffff), 0.16);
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
    const p = new THREE.Vector3(s * half, 1, 0).applyMatrix4(m);
    colliders.push(boxCollider(p.x, 1.4, p.z, 1.5, 2.8, 1.9, yaw));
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
  lit.add(9.1, 0.8, [0, Y - 0.01, 0.156], drawLettering, { px: 200 });
  lit.add(
    9.1, 0.72, [0, Y, -0.156],
    (c, pw, ph) => {
      c.fillStyle = 'rgba(255,255,255,0.004)';
      c.fillRect(0, 0, pw, ph);
      c.fillStyle = '#f6f1e4';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ph * 0.7}px ${FONT}`;
      c.fillText('TRAM, HOTEL AND CAMP', pw / 2, ph * 0.54);
    },
    { ry: Math.PI, px: 160 },
  );
  lit.xf = null;
}
