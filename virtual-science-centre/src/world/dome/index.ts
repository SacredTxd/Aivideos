import type { Zone } from '../../core/types';
import type { HallCtx } from '../hall';
import { stubZone } from '../stub';
import { ANCHORS, AREA, ENTRANCE, NAME } from './layout';

export function buildDome(h: HallCtx): Zone {
  return stubZone(h, { id: 'dome', name: NAME, area: AREA, entrance: ENTRANCE, anchors: ANCHORS });
}
