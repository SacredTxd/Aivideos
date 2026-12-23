// The examination and the fair test as plain numbers, with nothing drawn.
//
// The model, and what it leaves out:
// - A place on the wax is given in cun from the point's landmark, along the limb and across it. A needle pushed
//   in close enough to the point (the slack in the data file) is right: far kinder than the real examination.
// - The figure is divided into a few plain areas (hands, forearms, lower legs), with a margin round each for fingers.
// - Each group of the fair test has exactly the number of patients helped that the average response rate gives
//   (30%, 42.5% and 50% of 200). Real trials scatter about their averages; the beads leave that out.
// - A bead slides out of the hopper for a fixed time, then falls freely down its tray: h = ½gt².
import { rng } from '../../../core/math';
import { EXAM, TRIAL, type ExamPoint, type PartId } from '../../data/tcm/tcm-acupuncture';
import { G } from '../../physics';

/** Where the needle's tip is, in cun from the point's landmark. */
export interface Place {
  along: number;
  across: number;
}

export type Verdict = { right: true } | { right: false; far: boolean; advice: string };

/** "½ cun", "1 cun", "1½ cun": how far to move, to the nearest half cun and never nothing. */
export function inCun(d: number): string {
  const halves = Math.max(1, Math.round(Math.abs(d) * 2));
  const whole = Math.floor(halves / 2);
  return `${whole || ''}${halves % 2 ? '½' : ''} cun`;
}

/** Marks a needle pushed in at a place, and says which way to move if it is wrong. */
export function judge(p: ExamPoint, at: Place): Verdict {
  const da = p.along - at.along;
  const dc = p.across - at.across;
  const [offA, offC] = [Math.abs(da) > p.slackAlong, Math.abs(dc) > p.slackAcross];
  if (!offA && !offC) return { right: true };
  const far = Math.abs(da) > 5 || Math.abs(dc) > 3;
  const a = `${inCun(da)} ${da > 0 ? p.ways[0] : p.ways[1]}`;
  const c = `${inCun(dc)} ${dc > 0 ? p.ways[2] : p.ways[3]}`;
  return { right: false, far, advice: offA && offC ? `about ${a}, and ${c}` : `about ${offA ? a : c}` };
}

/** How far a place is from the point in a straight line, in cun. A direction that is near enough counts as nothing. */
export function offBy(p: ExamPoint, at: Place): number {
  const da = p.along - at.along;
  const dc = p.across - at.across;
  return Math.hypot(Math.abs(da) > p.slackAlong ? da : 0, Math.abs(dc) > p.slackAcross ? dc : 0);
}

/** A part of the figure as it faces the visitor: its right hand shows the back, its left arm shows the inside. */
export type Look = PartId | 'palm' | 'back of the forearm' | 'other';

/**
 * What is at a place on the bronze figure, in metres from the middle of its feet: x to the visitor's right, y up.
 * Its wrists are 0.82 m up, its elbows 1.08 m, the hollows of its knees 0.43 m.
 */
export function partAt(x: number, y: number): Look {
  const out = Math.abs(x);
  if (y >= 0.07 && y < 0.53) return out < 0.24 ? 'leg' : 'other';
  if (y >= 0.58 && y < 0.835 && out > 0.24 && out < 0.5) return x < 0 ? 'hand' : 'palm';
  if (y >= 0.835 && y < 1.09 && out > 0.2 && out < 0.46) return x > 0 ? 'forearm' : 'back of the forearm';
  return 'other';
}

/** What to say when the part pressed is not the one the point is on. */
export function wrongPart(p: ExamPoint, look: Look): string {
  if (look === 'palm' && p.part === 'hand') return `This hand shows its palm. ${p.name} is on the back of the hand, so try the figure's other hand.`;
  if (look === 'back of the forearm' && p.part === 'forearm') return `This arm shows its back. ${p.name} is on the inside of the forearm, so try the figure's other arm.`;
  const is: Record<Look, string> = {
    hand: 'That is the hand',
    palm: 'That is the hand',
    forearm: 'That is the forearm',
    'back of the forearm': 'That is the forearm',
    leg: 'That is the lower leg',
    other: 'That is another part of the body',
  };
  return `${is[look]}. Read again where ${p.name} is.`;
}

/** Part A: the three points in order, the part of the body, the strip and the wrong tries. */
export class ExamModel {
  /** which point is asked for: 3 when all are found */
  index = 0;
  /** wrong tries at the point asked for */
  misses = 0;
  /** the right part of the body has been picked out, and is looked at from close by */
  chosen = false;
  /** the three marked spots are on show */
  marked = false;
  /** the brass strip lies with its 0 on the landmark */
  measured = false;
  last: Verdict | null = null;

  get point(): ExamPoint {
    return EXAM.points[Math.min(this.index, EXAM.points.length - 1)];
  }
  get done(): boolean {
    return this.index >= EXAM.points.length;
  }
  /** the point asked for is measured from a landmark, and the strip has not been laid yet */
  get toMeasure(): boolean {
    return !this.done && this.point.zeroAt !== null && !this.measured;
  }

  /** Pick a part of the figure to look at: true if the point asked for is on it. */
  choose(look: Look): boolean {
    if (this.done || this.chosen || look !== this.point.part) return false;
    this.chosen = true;
    return true;
  }

  /** Lay the strip with its 0 on the landmark. */
  lay(): boolean {
    if (!this.toMeasure) return false;
    this.measured = true;
    return true;
  }

  /** Push the needle in at a place. A right one moves on to the next point. */
  push(at: Place): Verdict | null {
    if (this.done) return null;
    const v = judge(this.point, at);
    this.last = v;
    if (v.right) {
      this.index++;
      this.misses = 0;
      this.measured = false;
      this.chosen = false;
      this.marked = false;
    } else this.misses++;
    return v;
  }
}

/** Seconds from leaving the hopper to the top of a tray. */
export const LEAD = 0.42;
const ROWS = Math.ceil((TRIAL.patients - Math.min(...TRIAL.groups.map((g) => g.halved))) / TRIAL.perRow);
/** The height of a tray, in rows of beads: the fullest one (140 beads, 28 rows) and a little to spare. */
export const TRAY_ROWS = ROWS + 1;

/** Which patients of a group had their pain at least halved: exactly the right number, in a mixed order. */
export function outcomes(halved: number, patients: number, seed: number): boolean[] {
  const r = rng(seed);
  const list = Array.from({ length: patients }, (_, i) => i < halved);
  for (let i = patients - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export interface Bead {
  helped: boolean;
  /** its place in its tray: the row from the bottom and the channel from the left */
  row: number;
  channel: number;
  /** seconds after the lever is pulled that it leaves the hopper, enters the tray and lands */
  leaves: number;
  enters: number;
  lands: number;
}

export type Pair = 'none-sham' | 'none-real' | 'sham-real';

export class TrialModel {
  /** every bead of each group */
  readonly beads: Bead[][];
  /** seconds since each lever was pulled, or null */
  readonly clock: (number | null)[] = TRIAL.groups.map(() => null);
  /** when the last bead of each group has landed */
  readonly ends: number[];
  /** the groups the two jaws of the bracket stand on, or null while parked. The left jaw is never right of the other. */
  left: number | null = null;
  right: number | null = null;
  /** the pairs measured so far */
  readonly tried = new Set<Pair>();

  constructor() {
    this.beads = TRIAL.groups.map((g, k) => {
      const seen = { yes: 0, no: 0 };
      return outcomes(g.halved, TRIAL.patients, 41 + k * 7).map((helped, i): Bead => {
        const n = helped ? seen.yes++ : seen.no++;
        const row = Math.floor(n / TRIAL.perRow);
        const leaves = i * TRIAL.gap;
        const enters = leaves + LEAD;
        const fall = (TRAY_ROWS - row - 0.5) * TRIAL.bead;
        // each row fills from a different side, so that it does not look like a machine laying bricks
        const step = n % TRIAL.perRow;
        const channel = (step * 2 + row * 3 + (helped ? 0 : 1)) % TRIAL.perRow;
        return { helped, row, channel, leaves, enters, lands: enters + Math.sqrt((2 * fall) / G) };
      });
    });
    this.ends = this.beads.map((b) => Math.max(...b.map((x) => x.lands)));
  }

  pull(group: number): boolean {
    if (this.clock[group] !== null) return false;
    this.clock[group] = 0;
    return true;
  }
  step(dt: number): void {
    this.clock.forEach((t, k) => {
      if (t !== null) this.clock[k] = Math.min(t + dt, this.ends[k] + 0.01);
    });
  }
  falling(group: number): boolean {
    const t = this.clock[group];
    return t !== null && t < this.ends[group];
  }
  finished(group: number): boolean {
    const t = this.clock[group];
    return t !== null && t >= this.ends[group];
  }
  get allDown(): boolean {
    return TRIAL.groups.every((_, k) => this.finished(k));
  }
  /** How many beads have landed in a group's two trays. */
  count(group: number): { helped: number; not: number } {
    const t = this.clock[group];
    if (t === null) return { helped: 0, not: 0 };
    const down = this.beads[group].filter((b) => b.lands <= t);
    const helped = down.filter((b) => b.helped).length;
    return { helped, not: down.length - helped };
  }

  /** Stand a jaw of the bracket on a group's column. The other jaw is pushed along if it is in the way. */
  setJaw(jaw: 'left' | 'right', group: number): void {
    if (!this.allDown) return;
    const last = TRIAL.groups.length - 1;
    if (jaw === 'left') {
      this.left = Math.min(Math.max(0, group), last - 1);
      if (this.right !== null && this.right <= this.left) this.right = this.left + 1;
    } else {
      this.right = Math.max(Math.min(last, group), 1);
      if (this.left !== null && this.left >= this.right) this.left = this.right - 1;
    }
    const pair = this.pair;
    if (pair) this.tried.add(pair);
  }
  get pair(): Pair | null {
    if (this.left === null || this.right === null) return null;
    return `${TRIAL.groups[this.left].id}-${TRIAL.groups[this.right].id}` as Pair;
  }
  get difference(): { beads: number; points: number } | null {
    return this.left === null || this.right === null ? null : differenceOf(this.left, this.right);
  }
  /** the bracket stands on real and sham: what real needles in the right places add */
  get solved(): boolean {
    return this.allDown && this.pair === 'sham-real';
  }
}

/** Patients helped out of 200, as a percentage. */
export const rate = (helped: number, patients: number = TRIAL.patients): number => (helped / patients) * 100;

/** How many more beads one column has than another, and the same in percentage points. */
export function differenceOf(low: number, high: number): { beads: number; points: number } {
  const beads = TRIAL.groups[high].halved - TRIAL.groups[low].halved;
  return { beads, points: rate(beads) };
}

/** What each comparison shows. */
export const MEANING: Record<Pair, string> = {
  'none-sham': 'This is what sham treatment does: attention, expecting to get better, and perhaps some effect of the sham needles themselves. Try another pair of columns.',
  'none-real': 'This is the whole package: the needles, and also the attention and the expecting to get better. Which group had those two, but not the real needles?',
  'sham-real': 'Both groups had the same attention and expected to get better. Only the needles and their places differ, so this is what they add.',
};
