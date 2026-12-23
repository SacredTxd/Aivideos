// How well a student follows the leader. Every moment the camera's view of the student is set beside what the
// leader did in the last second or so (people follow a little behind), and the better the angles match, the more
// that moment is worth. Standing still would match a slow movement now and then, so what standing still would earn is
// taken off: no points for doing nothing, all 100 for following exactly.
import { ARM, handAt, headAt, HEEL_RISE, type V3 } from './body';
import { shapeOf, type Shape } from './measure';
import { LENGTH, MOVEMENTS, poseIn, STANDING, type Movement } from './routine';

/** points for one movement followed exactly */
export const FULL = 100;
/** how far behind the leader still counts as following, in seconds */
export const BEHIND = 1.2;
const STEP = 0.15;
/** the depth of a joint is seen less surely than its place in the picture, so it counts for less */
const DEPTH = 0.6;

const rad = (d: number): number => (d * Math.PI) / 180;
/** within `good` of the leader is full marks, `bad` or more is none; both in radians */
const marks = (off: number, good: number, bad: number): number => Math.max(0, Math.min(1, (bad - off) / (bad - good)));

/** the angle between two directions, with depth played down */
function off(a: V3, b: V3): number {
  const [al, bl] = [Math.hypot(a[0], a[1], a[2] * DEPTH), Math.hypot(b[0], b[1], b[2] * DEPTH)];
  return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] * DEPTH * DEPTH) / (al * bl || 1))));
}

/** the parts a moment is judged on, each 0 to 1; a part that is out of the picture and cannot be judged is left out */
export interface Parts {
  arms?: number;
  head?: number;
  trunk?: number;
  stance?: number;
}

/** How much each part of each arm counts: the arm that is doing something counts for more than one that rests. */
export type Share = Record<'upper' | 'fore', [number, number]>;
const EVEN: Share = { upper: [1, 1], fore: [1, 1] };

/** How far the head's turn is from the leader's. Turning a little further than the leader is as good. */
function turnGap(mine: number, theirs: number): number {
  const further = Math.abs(theirs) > rad(25) ? (mine - theirs) * Math.sign(theirs) : 0;
  return further > 0 ? Math.max(0, further - rad(20)) : Math.abs(mine - theirs);
}

/** Set one view of the student beside one pose of the leader. */
export function compare(seen: Shape, leader: Shape, share: Share = EVEN): Parts {
  let arms = 0;
  let of = 0;
  for (const side of [0, 1] as const)
    for (const part of ['upper', 'fore'] as const) {
      const mine = seen[part][side];
      const theirs = leader[part][side]!;
      // An arm below the picture cannot be judged while the leader's would be there too: at a desk that is where it
      // should be. Any other arm out of the picture earns nothing, and the student is asked to step back.
      const drop = -leader.upper[side]![1] * ARM.upper - (part === 'fore' ? leader.fore[side]![1] * ARM.fore : 0);
      if (!mine && drop > seen.below - 0.07) continue;
      const w = share[part][side];
      of += w;
      if (mine) arms += w * marks(off(mine, theirs), rad(18), rad(65));
    }
  const out: Parts = {};
  if (of) out.arms = arms / of;
  out.head = seen.yaw === null ? 0 : marks(turnGap(seen.yaw, leader.yaw!), rad(13), rad(38));
  if (seen.trunk) {
    const [x, y] = leader.trunk!;
    out.trunk = marks(off(seen.trunk, seen.flat ? [x, Math.max(0.3, y), 0] : leader.trunk!), rad(8), rad(28));
  }
  // wide enough is right: nobody loses points for a wider stance than the leader's
  if (seen.stance !== null) out.stance = leader.stance! > 2 ? Math.max(0, Math.min(1, (seen.stance - 1) / 0.8)) : 1;
  return out;
}

/** One number from the parts, weighted as this movement counts them; null if nothing it counts can be judged. `heels` is judged over time, not in one moment. */
function weigh(m: Movement, p: Parts, heels: number): number | null {
  let sum = 0;
  let all = 0;
  for (const part of ['arms', 'head', 'trunk', 'stance'] as const) {
    const w = m.counts[part];
    const v = p[part];
    if (!w || v === undefined) continue;
    sum += w * v;
    all += w;
  }
  if (m.counts.heels) {
    sum += m.counts.heels * heels;
    all += m.counts.heels;
  }
  return all ? sum / all : null;
}

/** the leader's shapes through each movement, every STEP seconds */
const leaderShapes = MOVEMENTS.map((m) => Array.from({ length: Math.ceil(LENGTH / STEP) + 1 }, (_, i) => shapeOf(poseIn(m, i * STEP))));
/** the share each part of each arm has at those moments, by how far it has moved from where the movement starts */
const shares = leaderShapes.map((list) =>
  list.map((s): Share => {
    const of = (part: 'upper' | 'fore', side: 0 | 1): number => 1 + 3 * Math.min(1, off(s[part][side]!, list[0][part][side]!) / rad(75));
    return { upper: [of('upper', 0), of('upper', 1)], fore: [of('fore', 0), of('fore', 1)] };
  }),
);
const STILL = shapeOf(STANDING);

/** Somebody standing still, as they would look from where this student is seen: what is out of the picture for one is out of it for the other. */
function stillIn(seen: Shape): Shape {
  const gone = (drop: number): boolean => drop > seen.below;
  const elbow = gone(ARM.upper);
  const hand = gone(ARM.upper + ARM.fore);
  return {
    ...STILL,
    upper: elbow ? [null, null] : STILL.upper,
    fore: hand ? [null, null] : STILL.fore,
    below: seen.below,
    flat: seen.flat,
    stance: seen.stance === null ? null : STILL.stance,
  };
}

/** The best match with anything the leader did from `BEHIND` seconds ago until now; null if there is nothing to judge. */
function best(index: number, t: number, seen: Shape, heels: number): number | null {
  const list = leaderShapes[index];
  const last = Math.max(0, Math.min(list.length - 1, Math.round(t / STEP)));
  const first = Math.max(0, Math.min(last, Math.round((t - BEHIND) / STEP)));
  let top: number | null = null;
  for (let i = first; i <= last; i++) {
    const v = weigh(MOVEMENTS[index], compare(seen, list[i], shares[index][i]), heels);
    if (v !== null && (top === null || v > top)) top = v;
  }
  return top;
}

/** a movement with less than this many seconds to be judged on cannot reach full marks */
const LEAST = 1.5;
/** heel drops are judged on the beat, over this many seconds */
const WINDOW = 2.4;

/** Adds up one movement after another: what was earned, out of what there was to earn beyond standing still. */
class Tally {
  /** points for each movement finished so far */
  readonly points: number[] = [];
  /** how well the last second or so matched, 0 to 1 */
  form = 0;
  protected index = -1;
  protected last = 0;
  private sum = 0;
  private all = 0;
  private time = 0;

  constructor(private full: number) {}

  /** Start judging a movement. The one before it is marked, if it has not been. */
  begin(index: number): void {
    this.finish();
    this.index = index;
    this.sum = this.all = this.last = this.time = 0;
  }

  /** Mark the movement that is running, if there is one. */
  finish(): void {
    if (this.index >= 0) this.points[this.index] = this.now;
    this.index = -1;
  }

  /** the movement being judged, or -1 */
  get running(): number {
    return this.index;
  }

  /** A moment of `dt` seconds: how well it matched, and how well standing still would have. Null: nothing to judge by. */
  protected count(dt: number, mine: number | null, still: number): void {
    this.time += dt;
    if (mine === null) return;
    this.sum += dt * (mine - still);
    this.all += dt * (1 - still);
    // what a resting student would earn anyway says nothing about how well this one follows
    const gain = still > 0.95 ? this.form : Math.max(0, mine - still) / (1 - still);
    this.form += (gain - this.form) * Math.min(1, dt * 2.5 * (1.1 - still));
  }

  /** Points for the movement so far, as if it ended here. */
  get now(): number {
    if (this.index < 0 || !this.time) return 0;
    // the part of the movement that was not looked at counts as not done
    const whole = Math.max(LEAST, this.all / Math.min(1, this.time / (LENGTH * 0.97)));
    return Math.round(this.full * Math.max(0, Math.min(1, this.sum / whole)));
  }

  get total(): number {
    return this.points.reduce((n, p) => n + (p ?? 0), 0);
  }
}

/** a student whose body changes by less than this through a movement is standing still, whatever the tracker's wobble says */
const [STILL_BELOW, MOVING_ABOVE] = [rad(8), rad(16)];

/** Judges what the camera sees. */
export class Judge extends Tally {
  private heights: { t: number; y: number }[] = [];
  /** each part of the body, smoothed; as it was when the movement began; and the furthest any of them has gone from there */
  private smooth: V3[] = [];
  private first: V3[] = [];
  private gone = 0;

  constructor() {
    super(FULL);
  }

  override begin(index: number): void {
    super.begin(index);
    this.heights = [];
    this.smooth = [];
    this.first = [];
    this.gone = 0;
  }

  /** Points as the tally has them, less for a student who has hardly moved. Rising on the toes is judged by the beat instead. */
  override get now(): number {
    const m = MOVEMENTS[this.running];
    if (!m || m.counts.heels) return super.now;
    return Math.round(super.now * Math.max(0, Math.min(1, (this.gone - STILL_BELOW) / (MOVING_ABOVE - STILL_BELOW))));
  }

  private move(seen: Shape, dt: number): void {
    const parts = [...seen.upper, ...seen.fore, seen.trunk, seen.yaw === null ? null : ([Math.sin(seen.yaw), Math.cos(seen.yaw), 0] as V3)];
    parts.forEach((p, i) => {
      if (!p) return;
      const s = this.smooth[i];
      const k = 1 - Math.exp(-dt / 0.35);
      this.smooth[i] = s ? [s[0] + (p[0] - s[0]) * k, s[1] + (p[1] - s[1]) * k, s[2] + (p[2] - s[2]) * k] : p;
      this.first[i] ??= p;
      // the first look can be a poor one: the start settles during the first second
      if (this.last < 1) this.first[i] = this.smooth[i];
      else this.gone = Math.max(this.gone, off(this.smooth[i], this.first[i]));
    });
  }

  /** What was seen `t` seconds into the movement; null for nobody in the picture. Give them in order. */
  add(t: number, seen: Shape | null): void {
    if (this.index < 0 || t <= this.last || t > LENGTH + (MOVEMENTS[this.index].counts.heels ? 0.2 : BEHIND)) return;
    // a view stands for the time since the one before it, but a long gap is not filled in
    const dt = Math.min(0.5, t - this.last);
    this.last = t;
    if (!seen) {
      const still = best(this.index, t, STILL, 0) ?? 0;
      this.count(dt, still, still);
      return;
    }
    this.move(seen, dt);
    const heels = MOVEMENTS[this.index].counts.heels ? this.beat(t, seen) : 0;
    this.count(dt, best(this.index, t, seen, heels), best(this.index, t, stillIn(seen), 0) ?? 0);
  }

  /** How well the last few rises and drops keep the leader's beat: the height of the head and shoulders against the leader's heels. */
  private beat(t: number, seen: Shape): number {
    if (seen.height !== null) this.heights.push({ t, y: seen.height });
    while (this.heights.length && this.heights[0].t < t - WINDOW) this.heights.shift();
    const h = this.heights;
    if (h.length < 6) return 0;
    const ys = h.map((x) => x.y);
    const spread = Math.max(...ys) - Math.min(...ys);
    const size = Math.max(0, Math.min(1, (spread - 0.012) / 0.02)) * (spread < 0.35 ? 1 : 0);
    let top = 0;
    for (let lag = 0; lag <= 0.9; lag += 0.1) top = Math.max(top, correlation(ys, h.map((x) => heelsAt(x.t - lag))));
    return size * Math.max(0, Math.min(1, (top - 0.3) / 0.45));
  }
}

const heelsMovement = MOVEMENTS.find((m) => m.counts.heels)!;
const heelsAt = (t: number): number => poseIn(heelsMovement, Math.max(0, t)).heels * HEEL_RISE;

function correlation(a: number[], b: number[]): number {
  const mean = (x: number[]): number => x.reduce((n, v) => n + v, 0) / x.length;
  const [ma, mb] = [mean(a), mean(b)];
  let [ab, aa, bb] = [0, 0, 0];
  a.forEach((v, i) => {
    ab += (v - ma) * (b[i] - mb);
    aa += (v - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  });
  return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0;
}

/* ---------------- following by hand ---------------- */

/** points for one movement followed exactly by hand: half of what doing it earns */
export const BY_HAND = FULL / 2;

/** Where the leader's lead is `t` seconds into a movement: what the student's pointer follows. Metres to the student's left, and up. */
export function leadAt(m: Movement, t: number): [number, number] {
  const p = poseIn(m, t);
  if (m.lead === 'hands') {
    const [x, y] = handAt(p, 0);
    return [x, y];
  }
  if (m.lead === 'hand') {
    // the hand that leads: the left in the first half, the right in the second. A punch goes straight ahead, so its reach is drawn upwards
    const [x, y, z] = handAt(p, t < LENGTH / 2 ? 0 : 1);
    return [x, m.id === 'fist' ? y + z * 0.5 : y];
  }
  if (m.id === 'look') return [p.headYaw * 0.38, 1.5];
  if (m.id === 'heels') return [0, 1.5 + p.heels * 0.22];
  const h = headAt(p);
  return [h[0], h[1]];
}

/** Judges how closely a pointer follows the leader's lead. */
export class HandJudge extends Tally {
  constructor() {
    super(BY_HAND);
  }

  add(t: number, at: readonly [number, number]): void {
    if (this.index < 0 || t <= this.last || t > LENGTH) return;
    const dt = Math.min(0.5, t - this.last);
    this.last = t;
    const m = MOVEMENTS[this.index];
    const start = leadAt(m, 0);
    let [mine, still] = [0, 0];
    for (let lag = 0; lag <= 0.6; lag += 0.15) {
      const [x, y] = leadAt(m, Math.max(0, t - lag));
      // where both hands move alike, either will do
      const gap = (p: readonly [number, number]): number => Math.hypot((m.lead === 'hands' ? Math.abs(p[0]) : p[0]) - x, p[1] - y);
      mine = Math.max(mine, marks(gap(at), 0.08, 0.3));
      still = Math.max(still, marks(gap(start), 0.08, 0.3));
    }
    this.count(dt, mine, still);
  }
}
