// The map totem on the forecourt: a plan of the whole museum on each face.
import { boxCollider } from '../../../core/geo';
import { LAYOUT } from '../layout';
import type { Kit } from './kit';
import { signQuad, type Patch } from './signs';

export function buildTotem(k: Kit, sign: { mapNorth: Patch; mapSouth: Patch }): void {
  const { x: tx, z: tz } = LAYOUT.totem;
  k.stone.box(1.5, 0.1, 0.44, tx, 0.05, tz, 0x8f8b85);
  k.paint.box(1.25, 2.4, 0.2, tx, 1.3, tz, 0x23303c);
  k.paint.box(1.25, 0.07, 0.2, tx, 2.535, tz, 0xe2a91a);
  signQuad(k.signs, sign.mapSouth, 1.06, 1.49, tx, 1.52, tz - 0.102, Math.PI);
  signQuad(k.signs, sign.mapNorth, 1.06, 1.49, tx, 1.52, tz + 0.102, 0);
  k.colliders.push(boxCollider(tx, 1.2, tz, 1.4, 2.4, 0.3));
}
