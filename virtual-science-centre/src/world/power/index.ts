// The Power station. For now only its level ground, its boundary and a paved yard: the part itself is still to be built.
import type { Zone } from '../../core/types';
import type { HallCtx } from '../hall';
import { stubZone } from '../stub';
import { ANCHORS, AREA, ENTRANCE, GAP, NAME } from './layout';

export function buildPowerHall(h: HallCtx): Zone {
  return stubZone(h, { id: 'power', name: NAME, area: AREA, gap: GAP, entrance: ENTRANCE, anchors: ANCHORS, yard: 'slabs' });
}
