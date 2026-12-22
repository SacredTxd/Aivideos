// The Mangrove boardwalk and water works. For now only its boundary and a plain timber deck over the water (there is no land west of the quay, so this part carries its own floor): the part itself is still to be built.
import type { Zone } from '../../core/types';
import type { HallCtx } from '../hall';
import { stubZone } from '../stub';
import { ANCHORS, AREA, ENTRANCE, GAP, NAME } from './layout';

export function buildMangroveHall(h: HallCtx): Zone {
  return stubZone(h, { id: 'mangrove', name: NAME, area: AREA, gap: GAP, entrance: ENTRANCE, anchors: ANCHORS, yard: 'deck' });
}
