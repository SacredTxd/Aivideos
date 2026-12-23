// The main building between the forecourt and the concourse.
import type { Zone } from '../../core/types';
import type { HallCtx } from '../hall';
import { stubZone } from '../stub';
import { buildFront } from './front';
import { ANCHORS, AREA, ENTRANCE, NAME } from './layout';

export function buildMainHall(h: HallCtx): Zone {
  return stubZone(h, { id: 'main', name: NAME, area: AREA, gap: { side: 's', from: -1.7, to: 1.7 }, entrance: ENTRANCE, anchors: ANCHORS, yard: 'grass', shellWithin: 150, more: buildFront });
}
