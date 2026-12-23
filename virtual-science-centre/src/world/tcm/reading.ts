// The things to read that belong to the Chinese medicine hall: the wall of drawers, the acupuncture chart, the scroll
// of the four examinations and, on the other side of the gate, the herb book in the garden. Each opens a page.
import * as THREE from 'three';
import type { Host, Interactable } from '../../core/types';
import { LAYOUT } from '../campus/layout';
import { CHART, DRAWERS_AT, HALL, SCROLL } from './layout';

const BOOK = LAYOUT.herbBook;
const PLACES: { id: string; page: string; prompt: string; at: [number, number, number]; radius: number }[] = [
  { id: 'tcm-drawers', page: 'tcm-herbs', prompt: 'Open the drawers', at: [DRAWERS_AT.x, 1.2, DRAWERS_AT.z], radius: 1.6 },
  { id: 'tcm-chart', page: 'tcm-chart', prompt: 'Look closer at the acupuncture chart', at: [CHART.x, 1.6, HALL.minZ + 0.5], radius: 1.9 },
  { id: 'tcm-scroll', page: 'tcm-four-ways', prompt: 'Read the scroll', at: [SCROLL.x + 0.3, 1.8, SCROLL.z], radius: 2 },
  { id: 'garden-herb-book', page: 'garden-herbs', prompt: 'Read the herb book', at: [BOOK.x - Math.sin(BOOK.yaw) * 0.35, 1, BOOK.z - Math.cos(BOOK.yaw) * 0.35], radius: 1.5 },
];

export function thingsToRead(): { interactables: Interactable[]; attach(host: Host): void } {
  let host: Host | null = null;
  return {
    interactables: PLACES.map((p): Interactable => ({
      id: p.id,
      kind: 'use',
      position: new THREE.Vector3(...p.at),
      radius: p.radius,
      prompt: p.prompt,
      onInteract: () => {
        host?.sound('open');
        host?.open(p.page);
      },
    })),
    attach(to) {
      host = to;
    },
  };
}
