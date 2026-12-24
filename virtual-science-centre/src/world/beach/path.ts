// The way down to the beach from the dock's quay, between the oceanarium and the launch pad's bank: a boardwalk with a low
// lamp every few steps and the beach's name over the end by the quay. Like the campus's other paths it is part of the
// grounds, so it is drawn (and lit at night) wherever they are.
import * as THREE from 'three';
import { cylinderCollider } from '../../core/geo';
import { rng } from '../../core/math';
import { signQuad, type Patch } from '../campus/base/signs';
import type { Kit } from '../campus/base/kit';
import { LAYOUT } from '../campus/layout';
import { bough, DARK_WOOD, DRIFT, ROPE, WOOD } from './wood';

const P = LAYOUT.beachPath;
/** the gate of driftwood at the quay */
const GATE = { x: (P.minX + P.maxX) / 2, z: P.minZ + 1.5, span: 2.9 } as const;

export function buildBeachPath(k: Kit, name: Patch): void {
  /* ---- planks across, a kerb each side ---- */
  const R = rng(311);
  const step = 0.24;
  const y = 0.06;
  const n = Math.round((P.maxZ - P.minZ) / step);
  for (let i = 0; i < n; i++) {
    // (only their tops show between the kerbs: there are nearly three hundred of them)
    const plank = new THREE.PlaneGeometry(P.maxX - P.minX - 0.04 * R(), step - 0.018).rotateX(-Math.PI / 2);
    k.timber.add(plank.translate((P.minX + P.maxX) / 2 + (R() - 0.5) * 0.03, y, P.minZ + (i + 0.5) * step), new THREE.Color(0xbfa27a).multiplyScalar(0.74 + R() * 0.34));
  }
  // the dark under them, and a board across each end
  k.timber.add(new THREE.PlaneGeometry(P.maxX - P.minX - 0.1, P.maxZ - P.minZ).rotateX(-Math.PI / 2).translate((P.minX + P.maxX) / 2, y - 0.03, (P.minZ + P.maxZ) / 2), 0x3d3020);
  for (const z of [P.minZ + 0.01, P.maxZ - 0.01]) k.timber.box(P.maxX - P.minX, 0.07, 0.03, (P.minX + P.maxX) / 2, y - 0.038, z, 0x8d7150);
  for (const x of [P.minX + 0.03, P.maxX - 0.03]) k.timber.box(0.09, 0.07, P.maxZ - P.minZ, x, y + 0.03, (P.minZ + P.maxZ) / 2, 0x8d7150, 0, 'turn');

  /* ---- a low lamp on a post every few steps, on the side of the bank ---- */
  for (let i = 0, z = P.minZ + 6.2; z < P.maxZ; z += 7.6, i++) {
    const x = P.maxX + 0.14;
    k.timber.box(0.13, 0.62, 0.13, x, 0.31, z, DARK_WOOD);
    k.timber.box(0.17, 0.05, 0.17, x, 0.65, z, WOOD);
    k.lamp.box(0.134, 0.13, 0.134, x, 0.51, z, 0xffe2b0);
    // (their light together, as that of one lamp for every two of them)
    if (i % 2 === 0 && z < 92) k.posts.push(new THREE.Vector3(x - 1.2, 3.4, z + 3.8));
  }

  /* ---- two leaning driftwood posts with the beach's name hung between them ---- */
  const { x, z, span } = GATE;
  const at = (s: number, up: number, out = 0) => new THREE.Vector3(x + s, up, z + out);
  for (const s of [-1, 1]) {
    bough(k.timber, [at(s * (span / 2 + 0.1), -0.2), at(s * span * 0.5, 1.3, 0.04), at(s * (span / 2 - 0.04), 2.7), at(s * (span / 2 + 0.12), 3.55, -0.05)], 0.13, 0.085, DRIFT, 6);
    k.colliders.push(cylinderCollider(x + s * span * 0.5, z, 0.14, 3.2));
    k.steel.beam([x + s * 0.82, 3.2, z], [x + s * 0.82, 2.98, z], 0.02, ROPE);
  }
  bough(k.timber, [at(-span / 2 - 0.35, 3.2), at(-span * 0.2, 3.3), at(span * 0.2, 3.24), at(span / 2 + 0.4, 3.36)], 0.085, 0.06, DRIFT, 6);
  k.timber.box(2.3, 0.42, 0.05, x, 2.78, z, DARK_WOOD);
  for (const s of [1, -1]) signQuad(k.signs, name, 2.22, 0.34, x, 2.78, z + 0.031 * s, s < 0 ? Math.PI : 0);
}

/** The beach's name in cream letters on dark wood, for the gate. */
export function drawBeachName(font: string) {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = '#5b4128';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe9bd';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.66}px ${font}`;
    c.fillText('Sunset beach', w / 2, h * 0.54);
  };
}
