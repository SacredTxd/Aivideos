// What moves and what can be worked in the giant body: the beating heart, the epiglottis that the student swings
// shut when a mouthful goes down, and the places on the two ways that the quests ask for.
import * as THREE from 'three';
import type { Host, Interactable, ViewInfo } from '../../core/types';
import { smooth } from '../../core/math';
import { W } from './details';
import { east, north, UPPER } from './layout';
import { egg, limb, Mesher } from './mesher';
import { LINES } from './rooms';
import { tongueTop } from './tongue';

/* ------------------------------------------------------------------------------------------------ the heart */

/** The middle of the heart on the map: it shrinks and swells round this point. */
export const HEART_AT = { b: 6.6, v: 75.2 } as const;
/** beats in a minute at rest (a usual value for a healthy adult is 60 to 100) */
export const RESTING = 70;
/** the two sounds of one beat, in seconds after it starts: the valves to the ventricles shut, then those of the arteries */
const LUB = 0.02;
const DUB = 0.34;

/** How far the ventricles are squeezed, 0 to 1, `s` seconds after a beat begins. */
export function squeeze(s: number): number {
  return smooth(0, 0.12, s) * (1 - smooth(0.26, 0.5, s));
}
/** loudness of the double thump, `s` seconds after a beat begins */
export function thump(s: number): number {
  const one = (at: number, long: number): number => (s < at ? 0 : Math.exp(-(s - at) / long) * smooth(at, at + 0.012, s));
  return Math.min(1, one(LUB, 0.055) + 0.7 * one(DUB, 0.04));
}

/** The beating heart. Another part of the game may set `perMinute`, or `hold` the beat and squeeze it by hand. */
export class HeartBeat {
  perMinute = RESTING;
  /** while true the heart waits for `beat()` */
  hold = false;
  /** seconds since the last beat began */
  since = 0;
  private sound: ReturnType<Host['voice']> | null = null;
  host: Host | null = null;

  constructor(private readonly mesh: THREE.Mesh, private readonly calm: boolean) {}

  /** start one beat now */
  beat(): void {
    this.since = 0;
  }

  update(dt: number, player: THREE.Vector3): void {
    this.since += dt;
    if (!this.hold && this.since >= 60 / this.perMinute) this.since %= 60 / this.perMinute;
    const k = squeeze(this.since) * (this.calm ? 0.35 : 1);
    this.mesh.scale.set(1 - 0.018 * k, 1 - 0.045 * k, 1 - 0.018 * k);
    // the sound carries through the chest and a few metres out of the round door
    const d = Math.hypot(player.x - east(HEART_AT.b), player.z - north(HEART_AT.v));
    const near = 1 - smooth(5, 13, d);
    if (near > 0.01 && this.host) {
      this.sound ??= this.host.voice('sine', 52);
      this.sound.set(0.5 * near * thump(this.since), this.since < DUB ? 50 : 62);
    } else this.quiet();
  }

  quiet(): void {
    this.sound?.stop();
    this.sound = null;
  }
}

/* ------------------------------------------------------------------------------------------- the epiglottis */

/** the hinge of the flap: at the front edge of the windpipe's opening, which is on the floor in this body */
const HINGE = { b: -1.85, v: 55.05, y: 0.09 } as const;
/** seconds: the flap is shut, the mouthful passes, the flap opens again */
export const SWALLOW = { shut: 0.55, pass: 2.6, open: 4.0, end: 8.2 } as const;

/** How far the flap is shut, 0 to 1, t seconds after the student swings it. */
export const flapAt = (t: number): number => smooth(0, SWALLOW.shut, t) * (1 - smooth(SWALLOW.open, SWALLOW.open + 0.9, t));

/** Where the mouthful is, as metres along its way from the tongue, t seconds after the swing. */
export function mouthfulAt(t: number): number {
  return Math.min(1, Math.max(0, (t - 0.35) / (SWALLOW.end - 0.35)));
}

export class Epiglottis {
  readonly object = new THREE.Group();
  readonly interactable: Interactable;
  private readonly flap = new THREE.Group();
  private readonly meal: THREE.Mesh;
  private readonly ring: THREE.Mesh;
  /** seconds since the flap was swung, or −1 */
  private t = -1;
  private host: Host | null = null;
  private readonly way: THREE.CatmullRomCurve3;
  private readonly spot = new THREE.Vector3();

  constructor(material: THREE.Material) {
    this.object.name = 'body-epiglottis';
    const leaf = new Mesher();
    // a leaf of cartilage: narrow at its stalk, broad and round at the free end. It lies towards the tongue while air goes in
    leaf.add(egg(0, 0.02, 0.98, 1.22, 0.075, 1.02, { across: 24, up: 12 }), 0xf0b9a8, (x, _y, z, c) => {
      const k = 1 - 0.14 * Math.exp(-((x / 0.1) ** 2)) + 0.06 * z;
      return [c[0] * k, c[1] * k, c[2] * k];
    });
    leaf.add(limb([[-0.5, 0, 0.05, 0.11], [0, 0.01, -0.02, 0.14], [0.5, 0, 0.05, 0.11]], 8, 8), 0xe59d90);
    const mesh = leaf.build('body-epiglottis-flap', material);
    mesh.castShadow = true;
    this.flap.add(mesh);
    this.flap.position.set(...W(HINGE.b, HINGE.y, HINGE.v));

    const food = new Mesher();
    food.add(egg(0, 0.4, 0, 0.42, 0.38, 0.5, { across: 16, up: 11 }), 0xc99a4e, (x, y, z, c) => {
      const k = 0.85 + 0.18 * Math.sin(x * 14 + z * 9) * Math.sin(y * 13);
      return [c[0] * k, c[1] * k, c[2] * k];
    });
    this.meal = food.build('body-mouthful', material);
    // the wall of the oesophagus squeezes in behind the food and so pushes it on
    const wall = new Mesher();
    for (const s of [-1, 1]) wall.add(egg(s * 1.18, 0.72, 0, 0.42, 0.85, 0.5, { across: 14, up: 10 }), 0xdd8468);
    wall.add(egg(0, -0.02, 0, 1.15, 0.13, 0.45, { across: 14, up: 8 }), 0xc46f57);
    this.ring = wall.build('body-peristalsis', material);
    this.meal.visible = this.ring.visible = false;
    this.object.add(this.flap, this.meal, this.ring);

    // over the back of the tongue, and round into the oesophagus
    const pts = [48.2, 49.4, 50.6, 51.6].map((v) => new THREE.Vector3(...W(0, tongueTop(0, v), v)));
    pts.push(...[W(0.5, 0.06, 52.7), W(1.6, 0.03, 54.4)].map((p) => new THREE.Vector3(...p)));
    for (const [b, v, , y] of LINES.oesophagus) if (v > 55.6 && v < 66.6) pts.push(new THREE.Vector3(...W(b, Math.max(0, y ?? 0) + 0.02, v)));
    this.way = new THREE.CatmullRomCurve3(pts);

    this.interactable = {
      id: 'body-epiglottis',
      kind: 'use',
      position: new THREE.Vector3(...W(-1.5, 0, 53.4)),
      radius: 2.3,
      prompt: 'Swing the epiglottis shut',
      enabled: () => this.t < 0,
      onInteract: () => this.swing(),
    };
  }

  attach(host: Host): void {
    this.host = host;
  }

  swing(): void {
    if (this.t >= 0) return;
    this.t = 0;
    this.host?.sound('whoosh');
    this.host?.did('body-epiglottis');
  }

  update(dt: number): void {
    if (this.t < 0) return;
    const before = this.t;
    this.t += dt;
    const passed = (s: number): boolean => before < s && this.t >= s;
    if (passed(SWALLOW.shut)) this.host?.sound('thud');
    if (passed(SWALLOW.pass)) this.host?.note('Swallowed', 'The epiglottis covered the trachea, so the food went down the oesophagus.');
    // it lies on the floor at 0 and stands across the opening at 1
    this.flap.rotation.x = -flapAt(this.t) * 1.63;
    const s = mouthfulAt(this.t);
    const on = s > 0 && s < 1;
    this.meal.visible = on;
    this.way.getPointAt(s, this.spot);
    this.meal.position.copy(this.spot);
    this.meal.rotation.x = this.spot.z * 1.6;
    const v = -this.spot.z;
    this.ring.visible = on && v > 57;
    this.ring.position.set(east(1.85), this.spot.y - 0.24, this.spot.z + 0.85);
    this.ring.rotation.x = Math.atan2(UPPER, 9.1);
    if (this.t >= SWALLOW.end) {
      this.t = -1;
      this.flap.rotation.x = 0;
      this.meal.visible = this.ring.visible = false;
    }
  }
}

/* --------------------------------------------------------------------------------- places the quests ask for */

/** a place on the map (b, v), how near counts, and the heights it holds for */
export const PLACES: { id: string; b: number; v: number; r: number; low: number; high: number }[] = [
  { id: 'body-mouth', b: 0, v: 49, r: 2.4, low: -1, high: 1 },
  { id: 'body-oesophagus', b: 1.85, v: 60, r: 1.6, low: 0.6, high: 4 },
  { id: 'body-stomach', b: 8.2, v: 83.2, r: 2.6, low: 2, high: 4 },
  { id: 'body-small-intestine', b: 5.6, v: 92.4, r: 2.2, low: 1, high: 3 },
  { id: 'body-appendix', b: -5.4, v: 97.0, r: 1.9, low: -1, high: 1 },
  { id: 'body-large-intestine', b: 0, v: 87.85, r: 2, low: -1, high: 1 },
  { id: 'body-way-out', b: 0, v: 100.2, r: 1.5, low: -1, high: 1 },
  { id: 'body-windpipe', b: -1.85, v: 60, r: 2, low: -1, high: 1 },
  { id: 'body-alveoli', b: -7.85, v: 72.6, r: 2.7, low: -1, high: 1 },
  { id: 'body-heart-hall', b: 8.9, v: 72.4, r: 2.3, low: -1, high: 1 },
];

/** Tells the game each time the student comes to one of the places. */
export class Places {
  private at = new Set<string>();
  constructor(private readonly b0: number) {}

  update(view: ViewInfo, did: (id: string) => void): void {
    const [b, v, y] = [view.player.x - this.b0, -view.player.z, view.player.y];
    for (const p of PLACES) {
      const here = Math.hypot(b - p.b, v - p.v) < p.r && y > p.low && y < p.high;
      if (here && !this.at.has(p.id)) {
        this.at.add(p.id);
        did(p.id);
      } else if (!here) this.at.delete(p.id);
    }
  }
}
