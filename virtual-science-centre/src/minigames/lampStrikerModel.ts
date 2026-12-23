// Lamp striker with no drawing in it: the rounds, the clock and the score.
//
// The science is the high striker station's and nothing more. The raised head of the mallet has energy mgh in
// its gravitational potential store. As it falls the energy goes to its kinetic store; the pad and the lever
// pass all of it to the puck; and the puck rises until all of it is in the puck's gravitational potential store:
//   mass of head × g × height raised = mass of puck × g × height of lamp
// What it leaves out, as the station does: the mass of the handle, friction on the rail, and the energy a real
// striker loses in the pad and the lever.
// The station's mallet has a 4.0 kg head; here heads of 5, 8 and 10 kg are fitted as well. The numbers of each
// round are made up here, so they need the owner's check like any station number.
import { rng } from '../core/math';
import { STRIKER } from '../stations/data/fair/fair-high-striker';
import { G } from '../stations/physics';

export const LAMP = {
  /** the mallet can be left at marks this far apart, in metres above the pad */
  step: 0.05,
  /** the lowest and the highest mark */
  min: 0.05,
  max: 0.9,
  /** where the head hangs when the game begins */
  start: 0.5,
  /** points for a lamp reached, and the bonus when it is reached the first time the mallet falls */
  points: 10,
  bonus: 5,
  /** seconds a new round takes to set; the mallet cannot be let go before that */
  ready: 0.6,
  /** the shortest time a result is shown for, once the puck has turned back */
  shown: 1.1,
  /** seconds to lift the mallet back to where it was after a miss */
  reset: 0.5,
} as const;

/** heights of the head are counted in marks and lamps in half metres, so that "just reaches" is a whole-number test */
const PER_M = Math.round(1 / LAMP.step);
const MIN = Math.round(LAMP.min * PER_M);
const MAX = Math.round(LAMP.max * PER_M);
const metres = (marks: number): number => marks / PER_M;

export interface Round {
  /** mass of the mallet's head and of the puck, in kilograms */
  head: number;
  puck: number;
  /** height of the lamp above the puck's rest, in metres */
  lamp: number;
  /** how high the head must be raised above the pad, in metres */
  answer: number;
  /** 0 = a 10 kg head and lamps at whole metres, 1 = 5 kg and 10 kg heads and lamps every half metre, 2 = 4, 5 and 8 kg heads */
  level: number;
}

const LEVELS: { heads: number[]; pucks: number[]; every: number }[] = [
  { heads: [10], pucks: [1, 2], every: 2 },
  { heads: [5, 10], pucks: [1, 2, 4], every: 1 },
  { heads: [4, 5, 8], pucks: [1, 2, 4], every: 1 },
];
/** the highest lamp, in half metres: below the bell, so that a puck with too much energy is seen to pass it */
const TOP_LAMP = 9;

/** the level of a round, counting rounds from 1 */
export const levelOf = (roundNumber: number): number => (roundNumber <= 2 ? 0 : roundNumber <= 5 ? 1 : 2);

const cache = new Map<number, Round[]>();
/** Every round a level allows: the answer lands exactly on a mark, and not on the lowest one. */
export function candidates(level: number): Round[] {
  let list = cache.get(level);
  if (list) return list;
  list = [];
  const L = LEVELS[level];
  for (const head of L.heads)
    for (const puck of L.pucks)
      for (let halves = L.every; halves <= TOP_LAMP; halves += L.every) {
        // head × (marks ÷ 20) = puck × (halves ÷ 2)
        const need = puck * halves * (PER_M / 2);
        if (need % head) continue;
        const marks = need / head;
        if (marks < MIN + 1 || marks > MAX) continue;
        list.push({ head, puck, lamp: halves / 2, answer: metres(marks), level });
      }
  cache.set(level, list);
  return list;
}

export type Phase = 'idle' | 'ready' | 'placing' | 'falling' | 'rising' | 'lit' | 'missed' | 'resetting' | 'over';

export interface Outcome {
  lit: boolean;
  /** energy the head passed to the puck, in joules */
  energy: number;
  /** how high that energy would lift the puck with no bell in the way, and how high it went, in metres */
  free: number;
  height: number;
  /** the bell stopped it */
  rang: boolean;
  /** points this fall earned */
  points: number;
}

/** What the head does to the puck when it falls from a height: mgh is the same for both. */
export function strike(head: number, raised: number, puck: number): Omit<Outcome, 'lit' | 'points'> {
  const energy = head * G * raised;
  const free = energy / (puck * G);
  const rang = free >= STRIKER.bell - 1e-9;
  return { energy, free, height: rang ? STRIKER.bell : free, rang };
}

/** An energy as it is written up: every one in the game is a whole number of joules or a half. */
export function joules(energy: number): string {
  const e = Math.round(energy * 10) / 10;
  return `${Number.isInteger(e) ? e : e.toFixed(1)} J`;
}

export class LampStrikerModel {
  round!: Round;
  /** counting from 1; 0 before the game starts */
  roundNumber = 0;
  score = 0;
  /** lamps reached so far */
  solved = 0;
  timeLeft: number;
  phase: Phase = 'idle';
  /** seconds spent in the current phase */
  phaseTime = 0;
  /** times the mallet has fallen this round */
  tries = 0;
  /** how the last fall went, once the puck has turned back; a new object each time */
  last: Outcome | null = null;
  /** true once the mallet has been moved since the last fall */
  moved = false;
  /** the mallet's angle above the pad, in radians, as it stands or falls */
  angle: number;
  /** height of the puck above its rest, in metres */
  y = 0;
  private omega = 0;
  private marks: number;
  private flight: { result: Omit<Outcome, 'lit' | 'points'>; speed: number; turn: number } | null = null;
  private rand: () => number;

  constructor(seed: number, seconds: number) {
    this.rand = rng(seed);
    this.timeLeft = seconds;
    this.marks = Math.round(LAMP.start * PER_M);
    this.angle = this.rest;
  }

  /** the height the head is raised to, in metres above the pad */
  get raised(): number {
    return metres(this.marks);
  }
  /** the mallet's angle at that height: the head turns about the pivot at the end of the handle */
  private get rest(): number {
    return Math.asin(this.raised / STRIKER.handle);
  }
  get canMove(): boolean {
    return this.phase === 'ready' || this.phase === 'placing';
  }
  get canRelease(): boolean {
    return this.phase === 'placing';
  }
  get over(): boolean {
    return this.phase === 'over';
  }

  /** The clock starts and the first lamp lights. */
  start(): void {
    if (this.phase !== 'idle') return;
    this.nextRound();
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private nextRound(): void {
    this.roundNumber += 1;
    const level = levelOf(this.roundNumber);
    const prev = this.roundNumber > 1 ? this.round : null;
    // never the same lamp or the same pair of masses twice running, and never a round the mallet already stands right for
    const fresh = candidates(level).filter((c) => Math.round(c.answer * PER_M) !== this.marks);
    let pool = fresh.filter((c) => !prev || (c.lamp !== prev.lamp && (c.head !== prev.head || c.puck !== prev.puck)));
    if (!pool.length) pool = fresh.filter((c) => !prev || c.lamp !== prev.lamp);
    this.round = pool[Math.min(pool.length - 1, Math.floor(this.rand() * pool.length))];
    this.tries = 0;
    this.moved = false;
    this.y = 0;
    this.enter('ready');
  }

  /** Raise or lower the head to the mark nearest to this height above the pad. */
  raiseTo(height: number): void {
    if (!this.canMove) return;
    const m = Math.min(MAX, Math.max(MIN, Math.round(height * PER_M)));
    if (m === this.marks) return;
    this.marks = m;
    this.moved = true;
  }

  /** Move the head this many marks up (negative: down). */
  nudge(steps: number): void {
    this.raiseTo(this.raised + steps * LAMP.step);
  }

  canNudge(steps: number): boolean {
    const m = this.marks + steps;
    return this.canMove && m >= MIN && m <= MAX;
  }

  /** Let the mallet fall. Nothing happens while a round is being set or the puck is still moving. */
  release(): boolean {
    if (!this.canRelease) return false;
    this.tries += 1;
    this.moved = false;
    this.angle = this.rest;
    this.omega = 0;
    this.enter('falling');
    return true;
  }

  /** Advance the clock. A mallet let go before the clock ran out still plays through, then the game is over. */
  step(dt: number): void {
    for (let left = dt; left > 1e-9 && this.phase !== 'idle' && this.phase !== 'over'; left -= 1 / 60) this.tick(Math.min(left, 1 / 60));
  }

  /** The mallet falls as a pendulum with all its mass in the head. True when the head meets the pad. */
  private swing(dt: number): boolean {
    const n = 8;
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.omega += (G / STRIKER.handle) * Math.cos(this.angle) * h;
      this.angle -= this.omega * h;
      if (this.angle <= 0) {
        this.angle = 0;
        return true;
      }
    }
    return false;
  }

  private tick(dt: number): void {
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.phaseTime += dt;
    const out = this.timeLeft <= 0;
    const t = this.phaseTime;
    switch (this.phase) {
      case 'ready':
        // the mallet is lifted back to where the player left it
        this.lift(t / (LAMP.ready * 0.8));
        if (out) this.enter('over');
        else if (t >= LAMP.ready) this.enter('placing');
        break;
      case 'placing':
        this.angle = this.rest;
        if (out) this.enter('over');
        break;
      case 'falling':
        if (this.swing(dt)) {
          const result = strike(this.round.head, this.raised, this.round.puck);
          // ½mv² = E as it leaves; the time to the top, or to the bell: h = vt − ½gt²
          const speed = Math.sqrt((2 * result.energy) / this.round.puck);
          const turn = result.rang ? (speed - Math.sqrt(Math.max(0, speed * speed - 2 * G * STRIKER.bell))) / G : speed / G;
          this.flight = { result, speed, turn };
          this.enter('rising');
        }
        break;
      case 'rising': {
        const f = this.flight!;
        this.y = Math.min(f.result.height, f.speed * t - 0.5 * G * t * t);
        if (t < f.turn) break;
        this.y = f.result.height;
        const lit = this.marks * this.round.head === this.round.puck * Math.round(this.round.lamp * 2) * (PER_M / 2);
        const points = lit ? LAMP.points + (this.tries === 1 ? LAMP.bonus : 0) : 0;
        this.score += points;
        if (lit) this.solved += 1;
        this.last = { ...f.result, lit, points };
        this.enter(lit ? 'lit' : 'missed');
        break;
      }
      case 'lit':
      case 'missed':
        this.y = Math.max(0, this.flight!.result.height - 0.5 * G * t * t);
        if (this.y > 0 || t < LAMP.shown) break;
        if (out) this.enter('over');
        else if (this.phase === 'lit') this.nextRound();
        else this.enter('resetting');
        break;
      case 'resetting':
        this.lift(t / (LAMP.reset * 0.9));
        if (out) this.enter('over');
        else if (t >= LAMP.reset) this.enter('placing');
        break;
    }
  }

  private lift(k: number): void {
    const u = Math.min(1, Math.max(0, k));
    this.angle = Math.max(this.angle, this.rest * u * u * (3 - 2 * u));
    if (u >= 1) this.angle = this.rest;
  }
}
