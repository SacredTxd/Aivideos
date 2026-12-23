import type { Zone } from '../../core/types';
import type { HallCtx } from '../hall';
import { stubZone } from '../stub';
import { ANCHORS, AREA, ENTRANCE, GAP, NAME } from './layout';

export function buildCamp(h: HallCtx): Zone {
  return stubZone(h, { id: 'camp', name: NAME, area: AREA, gap: GAP, entrance: ENTRANCE, anchors: ANCHORS, yard: 'grass' });
}
