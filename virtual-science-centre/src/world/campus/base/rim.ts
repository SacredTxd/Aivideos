// The hedge along the outer edge of the museum. The edge itself is closed by walls that are not drawn (see edges.ts), so
// wherever a part does not mark it with something of its own, a clipped hedge stands in the thickness of that wall:
// the student is only ever stopped by something they can see. It belongs to no part and is always drawn, as one mesh.
import * as THREE from 'three';
import { outline, closed, type Closed } from '../../edges';
import { LAYOUT } from '../layout';
import { Batch, makeNoise, type Kit } from './kit';
import type { Materials } from './materials';
import { hedge } from './plants';

const L = LAYOUT;
const HEIGHT = 1.9;

/** What the parts themselves put on the edge: hedges, fences, a rail along the top of a bank, a wall. */
function marked(): Closed[] {
  const area = (id: string) => L.halls.find((h) => h.id === id)!.area;
  const own = ['fair', 'camp', 'rocket'].flatMap((id) => closed(area(id)));
  own.push(...closed(area('body')).filter((c) => c.side === 'n'));
  // the stone wall at the east end of the concourse, and the back wall of the hotel
  own.push(...closed(L.north.concourse), ...closed(area('hotel')).map((c) => ({ ...c, from: c.from + 0.8, to: c.to - 1.8 })));
  return own;
}

/** The stretches of the edge, on land, that are left for this hedge. */
export function bare(): Closed[] {
  const own = marked();
  const out: Closed[] = [];
  for (const e of outline()) {
    const along = e.side === 'n' || e.side === 's';
    const at = e.side === 'n' ? e.maxZ : e.side === 's' ? e.minZ : e.side === 'w' ? e.maxX : e.minX;
    // (west of the quay there is only water)
    if (!along && at < L.quayX) continue;
    let left: [number, number][] = [along ? [Math.max(e.minX, L.quayX + 0.6), e.maxX] : [e.minZ, e.maxZ]];
    for (const o of own) {
      if (o.side !== e.side || Math.abs(o.at - at) > 0.01) continue;
      left = left.flatMap(([a, b]): [number, number][] => (o.to <= a || o.from >= b ? [[a, b]] : [[a, o.from], [o.to, b]]));
    }
    for (const [from, to] of left) if (to - from > 0.3) out.push({ side: e.side, at, from, to });
  }
  return out;
}

export function buildRim(mats: Materials): THREE.Mesh | null {
  const leaf = new Batch('rim', mats.leafSolid, { cast: false, uvScale: 1.3 });
  const k = { leaf, noise: makeNoise(41), colliders: [] } as unknown as Kit;
  for (const c of bare()) {
    const mid = c.at + (c.side === 'n' || c.side === 'w' ? -0.5 : 0.5);
    if (c.side === 'n' || c.side === 's') hedge(k, c.from, mid, c.to, mid, HEIGHT, 1, false, true);
    else hedge(k, mid, c.from, mid, c.to, HEIGHT, 1, false, true);
  }
  return leaf.build();
}
