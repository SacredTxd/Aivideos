// The gut: an arched passage to walk through, from the lips along the mouth, down the gullet, through the
// stomach and round the bends of the small intestine. A model: the real gut is far longer and narrower, and
// the large intestine is left out.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import type { Batches, Plates } from '../hall';
import { board } from './building';
import { GUT } from './layout';
import { passage, skin } from './shapes';

/** samples for each stretch between two points of the path */
const PER = 5;

/** The triangles of a skin whose middle is higher than `y`. */
function overhead(g: THREE.BufferGeometry, y: number): THREE.BufferGeometry {
  const p = (g.index ? g.toNonIndexed() : g).attributes.position;
  const kept: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if ((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 < y) continue;
    for (let j = i; j < i + 3; j++) kept.push(p.getX(j), p.getY(j), p.getZ(j));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(kept, 3));
  return out;
}

export function buildGut(model: Batch, inn: Batches, signs: Plates, colliders: THREE.BufferGeometry[]): void {
  const n = GUT.path.length - 1;
  const P = passage([...GUT.path], n * PER, 10, 0.22);
  const parts: [readonly [number, number], number, number][] = [
    [GUT.mouth, 0xf39aa6, 0xe77f8e],
    [GUT.gullet, 0xeeaa98, 0xdf917e],
    [GUT.stomach, 0xf4bd95, 0xe6a276],
    [GUT.intestine, 0xf6cda8, 0xe9b488],
  ];
  for (const [[from, to], lining, outside] of parts) {
    const a = from * PER;
    const b = to * PER + 1;
    // the lining has a darker band every other step, like the folds of the gut's wall
    const fold = new THREE.Color();
    for (let i = a; i < b - 1; i++) {
      fold.set(lining);
      if (i % 2) fold.multiplyScalar(0.93);
      model.add(skin(P.inner.slice(i, i + 2), { closed: false, out: false }), fold.getHex());
    }
    model.add(skin(P.outer.slice(a, b), { closed: false, out: true }), outside);
  }
  // the thickness of the wall at the two open ends, seen from either side
  for (const i of [0, n * PER]) {
    for (const out of [true, false]) model.add(skin([P.outer[i], P.inner[i]], { closed: false, out }), 0xe77f8e);
  }

  /* walls to walk between: a short upright box along each side of every step */
  for (let i = 0; i < n * PER; i++) {
    for (const side of [0, 1] as const) {
      const a = P.feet[i][side];
      const b = P.feet[i + 1][side];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.02) continue;
      colliders.push(boxCollider((a.x + b.x) / 2, 1.5, (a.z + b.z) / 2, len + 0.14, 3, 0.24, Math.atan2(-(b.z - a.z), b.x - a.x)));
    }
  }

  // and the arch overhead, well above anyone's head: it keeps the camera in the passage with the student
  colliders.push(overhead(skin(P.inner, { closed: false, out: false }), 2.3));

  /* the mouth: a row of teeth round the lips and a tongue to walk in on */
  const lips = P.inner[0];
  for (let k = 2; k <= 8; k++) {
    const p = lips[k];
    model.add(place(new THREE.BoxGeometry(0.52, 0.6, 0.26), p.x + (GUT.path[0].x - p.x) * 0.06, p.y - 0.26, p.z - 0.2, 0, 0, ((5 - k) * Math.PI) / 14), 0xfffdf6);
  }
  const first = GUT.path[0];
  for (const side of [-1, 1]) {
    for (const d of [0.35, 0.95]) {
      const x = first.x + side * (first.w - d);
      model.add(place(new THREE.BoxGeometry(0.5, 0.55, 0.26), x, 0.3, first.z - 0.2), 0xfffdf6);
      colliders.push(boxCollider(x, 0.3, first.z - 0.2, 0.5, 0.6, 0.26));
    }
  }
  model.add(place(new THREE.BoxGeometry(2.3, 0.05, 5.6), first.x + 1.7, 0.06, first.z - 3.1), 0xe5687c);

  /* a name at the way into each part, facing the visitor who walks north */
  const pt = (i: number) => GUT.path[i];
  board(inn.paint, signs, [first.x, first.h + 0.75, first.z + 0.3], 3.4, 0.62, 'Walk through the gut (alimentary canal)', 'mouth · gullet · stomach · small intestine (the large intestine is not shown)', '#a8324a');
  board(inn.paint, signs, [pt(4).x, 2.6, pt(4).z + 0.5], 1.7, 0.36, 'Gullet (oesophagus)', null, '#8a4a3a');
  board(inn.paint, signs, [pt(6).x, 2.5, pt(6).z - 0.5], 1.4, 0.36, 'Stomach', null, '#8a5a2a');
  board(inn.paint, signs, [pt(10).x + 0.1, 2.4, pt(10).z + 0.2], 1.3, 0.3, 'Small intestine', null, '#8a6a2a');
}
