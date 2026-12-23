// The challenge post: a big stopwatch on a pole marks the spot where a mini-game starts.
// It carries no words: the game's name floats over it in the interface. In the playground everything goes
// into the solid list, and in a hall into the hall's painted batch, so a post adds no draw call.
import * as THREE from 'three';
import { cylinderCollider } from '../../../core/geo';
import { TAU } from '../../../core/math';
import type { Batches } from '../../hall';
import type { Parts } from '../garden/furniture';
import { bar, moved, solid } from '../garden/kit';

const POLE = 0x3c6770;
const CASE = 0xe2a51f;
const FACE = 0xf4efe2;
const INK = 0x1f2c38;
const SWEEP = 0x2c9bb8;
const HAND = 0xd8452f;
const STEEL = 0x8d9499;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** How one piece of the post is finished: the playground packs roughness and metal into the colour, a hall's batch takes the colour alone. */
type Finish = (g: THREE.BufferGeometry, colour: number, rough?: number, metal?: boolean) => THREE.BufferGeometry;

/** Everything printed on one face of the dial, looking along +z. `sweep` is how far round the hand has gone. */
function dialFace(R: number, sweep: number, finish: Finish): THREE.BufferGeometry[] {
  const list: THREE.BufferGeometry[] = [];
  const flat = (g: THREE.BufferGeometry, z: number, colour: number, rough = 0.6) => list.push(finish(g.translate(0, 0, z), colour, rough));
  flat(new THREE.CircleGeometry(R - 0.05, 48), 0, FACE, 0.55);
  // the part of the minute already gone, clockwise from the top
  flat(new THREE.CircleGeometry(R - 0.075, 24, Math.PI / 2 - sweep, sweep), 0.002, SWEEP, 0.6);
  for (let i = 0; i < 12; i++) {
    const big = i % 3 === 0;
    const len = big ? 0.085 : 0.05;
    const g = new THREE.BoxGeometry(big ? 0.03 : 0.018, len, 0.006);
    g.translate(0, R - 0.075 - len / 2, 0);
    g.rotateZ((-i / 12) * TAU);
    flat(g, 0.004, INK, 0.5);
  }
  const hand = new THREE.BoxGeometry(0.028, R - 0.1, 0.01);
  hand.translate(0, (R - 0.1) / 2 - 0.04, 0);
  hand.rotateZ(-sweep);
  flat(hand, 0.009, HAND, 0.45);
  const hub = new THREE.CylinderGeometry(0.036, 0.036, 0.014, 16);
  hub.rotateX(Math.PI / 2);
  flat(hub, 0.012, INK, 0.4);
  return list;
}

/** A stopwatch on a pole, round its own origin. The dial shows on both sides. */
function postShape(finish: Finish): THREE.BufferGeometry[] {
  const s: THREE.BufferGeometry[] = [];
  const R = 0.36;
  const Y = 1.64;
  const D = 0.1;
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, colour: number, rough = 0.5, metal = false) => s.push(finish(g.translate(x, y, z), colour, rough, metal));

  // foot, pole and the bracket that holds the watch
  put(new THREE.CylinderGeometry(0.17, 0.2, 0.035, 20), 0, 0.0175, 0, 0x2c3035, 0.6);
  put(new THREE.CylinderGeometry(0.075, 0.09, 0.1, 14), 0, 0.085, 0, POLE, 0.42);
  put(new THREE.CylinderGeometry(0.045, 0.045, Y - R - 0.03, 12), 0, (Y - R - 0.03) / 2, 0, POLE, 0.42);
  put(new THREE.CylinderGeometry(0.085, 0.06, 0.07, 14), 0, Y - R - 0.045, 0, POLE, 0.42);

  // the case: a thick disc on edge with a raised rim on each side
  const disc = new THREE.CylinderGeometry(R, R, D, 48);
  disc.rotateX(Math.PI / 2);
  put(disc, 0, Y, 0, CASE, 0.38);
  for (const side of [1, -1]) {
    const rim = new THREE.TorusGeometry(R - 0.03, 0.028, 8, 48);
    put(rim, 0, Y, side * (D / 2), CASE, 0.38);
    s.push(...dialFace(R, TAU * 0.29, (g, ...rest) => finish(g.rotateY(side < 0 ? Math.PI : 0).translate(0, Y, side * (D / 2 + 0.004)), ...rest)));
  }

  // the crown on top and a push button either side of it
  put(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 10), 0, Y + R + 0.03, 0, STEEL, 0.35, true);
  put(new THREE.CylinderGeometry(0.066, 0.066, 0.05, 16), 0, Y + R + 0.085, 0, CASE, 0.38);
  for (const side of [1, -1]) {
    const a = side * 0.62;
    const out = (r: number) => v(Math.sin(a) * r, Y + Math.cos(a) * r, 0);
    s.push(finish(bar(out(R - 0.01), out(R + 0.05), 0.026, 8), STEEL, 0.35, true));
    s.push(finish(bar(out(R + 0.05), out(R + 0.085), 0.042, 12), HAND, 0.45));
  }

  return s;
}

/** The post in the playground; `ry` turns the front face from south towards where people come from. */
export function challengePost(parts: Parts, cx: number, cz: number, ry: number): void {
  parts.solid.push(...moved(postShape(solid), cx, cz, ry));
  parts.colliders.push(cylinderCollider(cx, cz, 0.2, 2.1));
}

/** The post in a hall. */
export function hallChallengePost(paint: Batches['paint'], colliders: THREE.BufferGeometry[], at: { x: number; z: number; yaw: number }): void {
  const place = new THREE.Matrix4().makeRotationY(at.yaw).setPosition(at.x, 0, at.z);
  postShape((g, colour) => {
    paint.add(g.applyMatrix4(place), colour);
    return g;
  });
  colliders.push(cylinderCollider(at.x, at.z, 0.2, 2.1));
}
