// The way of the digestive coaster on plain numbers: one line from the front teeth to the large intestine, with the
// slope and the bends of every metre, the shape of the canal round it, and where each part begins. The line runs
// along the middle of the floor on which the food lies, so five lanes lie side by side across it.
//
// Lengths are stretched and widths are not to scale: the stages have to last as long as they are played.
import * as THREE from 'three';
import { clamp, lerp, smooth, TAU } from '../../../core/math';
import { lengthOf, STAGES, type StageId } from '../../../minigames/games/digestive-defender.model';

export type Organ = 'mouth' | 'throat' | 'oesophagus' | 'stomach' | 'pylorus' | 'intestine' | 'colon';

/** Metres of track for each metre that the food comes nearer: the food itself is carried along a little. */
export const DRIFT: Record<StageId, number> = { mouth: 1.3, stomach: 1.4, intestine: 1.5 };
const span = (id: StageId): number => lengthOf(STAGES.find((s) => s.id === id)!) * DRIFT[id];

/** The marks along the way, in metres. A stage is played from `from`; it ends when its food has gone past. */
export const START = 9;
const mouthTo = START + 8 + span('mouth');
/** the opening of the windpipe on the floor of the throat, with the epiglottis hinged in front of it */
export const FLAP = mouthTo + 19;
export const DROP = { from: FLAP + 6, to: FLAP + 84 } as const;
const stomachFrom = DROP.to + 8;
const stomachTo = stomachFrom + span('stomach');
export const GATE = stomachTo + 17;
const gutFrom = GATE + 9;
const gutTo = gutFrom + span('intestine');
export const END = gutTo + 46;

export const PLAY: Record<StageId, { from: number; to: number }> = {
  mouth: { from: START + 8, to: mouthTo },
  stomach: { from: stomachFrom, to: stomachTo },
  intestine: { from: gutFrom, to: gutTo },
};

export const ORGANS: { id: Organ; from: number; to: number }[] = [
  { id: 'mouth', from: -8, to: mouthTo + 9 },
  { id: 'throat', from: mouthTo + 9, to: DROP.from },
  { id: 'oesophagus', from: DROP.from, to: DROP.to - 2 },
  { id: 'stomach', from: DROP.to - 2, to: GATE - 9 },
  { id: 'pylorus', from: GATE - 9, to: GATE + 4 },
  { id: 'intestine', from: GATE + 4, to: gutTo + 12 },
  { id: 'colon', from: gutTo + 12, to: END },
];
export const organAt = (s: number): Organ => ORGANS.find((o) => s < o.to)?.id ?? 'colon';

/** Eases from value to value between the metres given: [metre, value] */
function table(rows: [number, number][]): (s: number) => number {
  return (s) => {
    if (s <= rows[0][0]) return rows[0][1];
    for (let i = 1; i < rows.length; i++) if (s < rows[i][0]) return lerp(rows[i - 1][1], rows[i][1], smooth(rows[i - 1][0], rows[i][0], s));
    return rows[rows.length - 1][1];
  };
}
const deg = Math.PI / 180;

/** which way the line looks, in degrees to the left */
const heading = table([[START + 6, 0], [START + 40, 13], [START + 80, -9], [mouthTo + 4, 0], [DROP.from, 0], [DROP.from + 30, 26], [DROP.to - 14, 4], [stomachFrom + 4, 0], [stomachFrom + 34, -24], [stomachFrom + 72, -48], [GATE - 12, -62], [gutFrom, -62], [gutFrom + 24, -36], [gutFrom + 52, -68], [gutFrom + 82, -30], [gutFrom + 112, -66], [gutTo + 14, -50], [END, -30]]);
/** how steeply it climbs, in degrees */
const slope = table([[START + 4, 0], [START + 28, 3], [START + 60, -3], [mouthTo, 0], [FLAP - 6, 0], [FLAP + 2, -5], [DROP.from + 11, -54], [DROP.to - 26, -56], [DROP.to - 6, -7], [stomachFrom + 2, 0], [stomachTo, 0], [GATE - 8, 4], [GATE, 0], [gutFrom, 0], [gutFrom + 26, -5], [gutFrom + 58, 4], [gutFrom + 92, -4], [gutTo, 0], [gutTo + 14, 0]]);

/** half the width of the canal, half its height, and the height of its middle over the floor */
const wide = table([[-8, 7.6], [START + 10, 9.4], [mouthTo - 8, 9.4], [mouthTo + 9, 6.6], [FLAP + 4, 5.6], [DROP.from + 12, 4.1], [DROP.to - 12, 3.9], [DROP.to - 3, 4.4], [stomachFrom + 12, 12.4], [stomachTo - 16, 12.4], [GATE - 9, 6.4], [GATE - 2, 4.2], [GATE + 4, 4.8], [gutFrom + 6, 7.7], [gutTo - 2, 7.7], [gutTo + 9, 4.6], [gutTo + 13, 4.8], [gutTo + 22, 9.5]]);
const high = table([[-8, 5.4], [START + 10, 6.6], [mouthTo - 8, 6.4], [mouthTo + 9, 6.2], [FLAP + 4, 5.4], [DROP.from + 12, 4.1], [DROP.to - 12, 3.9], [DROP.to - 3, 4.4], [stomachFrom + 12, 9.4], [stomachTo - 16, 9.4], [GATE - 9, 5.6], [GATE - 2, 4.2], [GATE + 4, 4.8], [gutFrom + 6, 6.9], [gutTo - 2, 6.9], [gutTo + 9, 4.6], [gutTo + 13, 4.8], [gutTo + 22, 8.6]]);
const middle = table([[-8, 2.6], [START + 10, 3.4], [mouthTo, 3.3], [FLAP, 3.2], [DROP.from + 12, 1.8], [DROP.to - 12, 1.8], [DROP.to - 3, 2.2], [stomachFrom + 12, 4.4], [stomachTo - 16, 4.4], [GATE - 3, 2.6], [GATE + 4, 2.8], [gutFrom + 6, 3.5], [gutTo - 2, 3.5], [gutTo + 9, 2.4], [gutTo + 22, 4.2]]);
/** how flat the floor is: 1 where food lies in lanes, 0 in a round tube */
const flat = table([[mouthTo + 4, 1], [FLAP + 10, 0.8], [DROP.from + 12, 0], [DROP.to - 12, 0], [stomachFrom, 1], [GATE - 12, 1], [GATE - 4, 0], [GATE + 5, 0], [gutFrom + 4, 1], [gutTo + 4, 1], [gutTo + 10, 0.2], [gutTo + 22, 0.8]]);
/** how far the floor of the canal itself lies under the line: under the tongue, or under the juice */
const under = table([[mouthTo + 2, 1.7], [FLAP - 7, 0.05], [DROP.from, 0.1], [DROP.to, 0.6], [stomachFrom + 8, 1.6], [stomachTo - 6, 1.5], [GATE - 6, 0.3], [gutFrom + 4, 0.5], [gutTo, 0.4]]);

export interface Frame {
  /** a point of the line; ahead, up (as near to upright as it can be) and left */
  p: THREE.Vector3;
  f: THREE.Vector3;
  u: THREE.Vector3;
  l: THREE.Vector3;
}
export const makeFrame = (): Frame => ({ p: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3(), l: new THREE.Vector3() });

const STEP = 0.25;
const FROM = -12;

export class GutTrack {
  private readonly pos: Float64Array;
  private readonly n: number;

  constructor() {
    this.n = Math.ceil((END + 12 - FROM) / STEP) + 1;
    this.pos = new Float64Array(this.n * 3);
    let [x, y, z] = [0, 0, 0];
    for (let i = 0; i < this.n; i++) {
      this.pos.set([x, y, z], i * 3);
      const s = FROM + (i + 0.5) * STEP;
      const [h, k] = [heading(s) * deg, slope(s) * deg];
      x += Math.sin(h) * Math.cos(k) * STEP;
      y += Math.sin(k) * STEP;
      z += Math.cos(h) * Math.cos(k) * STEP;
    }
  }

  point(s: number, out: THREE.Vector3): THREE.Vector3 {
    const x = clamp((s - FROM) / STEP, 0, this.n - 1.001);
    const i = Math.floor(x);
    const k = x - i;
    const P = this.pos;
    return out.set(lerp(P[i * 3], P[i * 3 + 3], k), lerp(P[i * 3 + 1], P[i * 3 + 4], k), lerp(P[i * 3 + 2], P[i * 3 + 5], k));
  }

  frame(s: number, out: Frame): Frame {
    this.point(s, out.p);
    const [h, k] = [heading(s) * deg, slope(s) * deg];
    out.f.set(Math.sin(h) * Math.cos(k), Math.sin(k), Math.cos(h) * Math.cos(k));
    out.u.set(-Math.sin(h) * Math.sin(k), Math.cos(k), -Math.cos(h) * Math.sin(k));
    out.l.crossVectors(out.u, out.f);
    return out;
  }

  private readonly fr = makeFrame();
  /** A place `side` metres to the left of the line at metre s and `up` metres over the floor. */
  place(s: number, side: number, up: number, out: THREE.Vector3): THREE.Vector3 {
    const { p, u, l } = this.frame(s, this.fr);
    return out.copy(p).addScaledVector(l, side).addScaledVector(u, up);
  }
}

export const shapeAt = (s: number): { wide: number; high: number; middle: number; flat: number; under: number } => ({ wide: wide(s), high: high(s), middle: middle(s), flat: flat(s), under: under(s) });
export const slopeAt = (s: number): number => slope(s);
export const headingAt = (s: number): number => heading(s);

/**
 * How far the smooth wall is from the middle of the canal at metre s, towards the angle a, counted from the left, up.
 * The middle is `shapeAt(s).middle` metres over the line.
 */
export function wallAt(s: number, a: number): number {
  const [c, d] = [Math.cos(a), Math.sin(a)];
  const [w, h] = [wide(s), high(s)];
  const round = 1 / Math.hypot(c / w, d / h);
  const k = flat(s);
  if (d >= -0.02 || k <= 0) return round;
  // the floor cuts the round shape off, with a soft edge
  const floor = (middle(s) + under(s)) / -d;
  const soft = -Math.log(Math.exp(-round * 1.6) + Math.exp(-floor * 1.6)) / 1.6;
  return lerp(round, Math.min(round, soft), k);
}

/* ------------------------------------------------------------------------------------------- how fast it goes */

/** metres a second between the stages: at the start, down the oesophagus, and through the pylorus */
export const RUSH = { start: 4.5, throat: 5.5, drop: 17.5, gate: 7, home: 8.5 } as const;
/** of the thrill at the slower pace, for less movement */
export const GENTLE = 0.6;
/** metres between two waves of muscle in the oesophagus */
export const WAVE = 24;
export const TURN = TAU;
