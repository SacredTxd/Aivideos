// The Fun fair. For now only its level ground, a lawn, and its boundary: the part itself is still to be built.
import type { Zone } from '../../core/types';
import type { HallCtx } from '../hall';
import { stubZone } from '../stub';
import { ANCHORS, AREA, ENTRANCE, GAP, NAME } from './layout';

export function buildFairHall(h: HallCtx): Zone {
  return stubZone(h, { id: 'fair', name: NAME, area: AREA, gap: GAP, entrance: ENTRANCE, anchors: ANCHORS, yard: 'grass' });
}
