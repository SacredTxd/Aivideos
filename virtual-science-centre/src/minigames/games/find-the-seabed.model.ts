// Find the seabed with no drawing in it: the five places, the echo, the winch and the points.
//
// The science is the sonar station's and nothing more. A pulse of sound travels down to the seabed and back at
// 1500 m/s, so in the time t it covers twice the depth: depth = 1500 × t ÷ 2.
// The five depths are made up here. Each is a whole number of 75 m steps, because the sound takes exactly 0.1 s
// to travel 75 m down and 75 m back: every echo time is then exact to the 0.1 s the screen shows.
// The echo takes its true time. The boat's trip between the places and the fall of the weight are speeded up.
import { clamp, rng } from '../../core/math';
import { SONAR } from '../../stations/data/ocean/ocean-sonar';

export const SEABED = {
  /** speed of sound in seawater, in m/s: the station's figure */
  speed: SONAR.speed,
  rounds: 5,
  /** depths come in steps of this many metres, between these two numbers of steps: 525 m to 2700 m */
  step: 75,
  least: 7,
  most: 36,
  /** each depth is at least this far from the one before, in metres */
  apart: 300,
  /** the winch: its clicks, its longest cable and how much cable one full turn of the wheel sets, in metres */
  click: 25,
  bigStep: 250,
  dialMax: 5500,
  perTurn: 1000,
  /** points for being close: all of them for the exact depth, none at `far` metres out */
  close: 150,
  far: 300,
  /** points for being quick, for a depth within `near` metres: all by `fast` seconds after the echo, none after `slow` */
  quick: 50,
  near: 50,
  fast: 15,
  slow: 45,
  /** seconds: the boat's trip to a new place, and the weight's fall */
  sail: 1.4,
  fall: 1.6,
} as const;

/** How long the echo takes to come back from a seabed this deep, in seconds: twice the depth ÷ speed. */
export const echoTime = (depth: number): number => (2 * depth) / SEABED.speed;
/** The depth from the echo time, in metres: speed × time ÷ 2. */
export const depthFrom = (seconds: number): number => (SEABED.speed * seconds) / 2;

export interface Score {
  close: number;
  quick: number;
  total: number;
}
/** Points for one sounding: `out` metres from the true depth, `seconds` after the echo was heard. */
export function points(out: number, seconds: number): Score {
  const close = Math.round(SEABED.close * Math.max(0, 1 - Math.abs(out) / SEABED.far));
  const quick = Math.abs(out) <= SEABED.near ? Math.round(SEABED.quick * clamp((SEABED.slow - seconds) / (SEABED.slow - SEABED.fast), 0, 1)) : 0;
  return { close, quick, total: close + quick };
}

/** The depths of one game, in metres. */
export function placesOf(seed: number): number[] {
  const rand = rng(seed);
  const list: number[] = [];
  while (list.length < SEABED.rounds) {
    const depth = SEABED.step * (SEABED.least + Math.floor(rand() * (SEABED.most - SEABED.least + 1)));
    if (list.some((d) => d === depth) || (list.length && Math.abs(depth - list[list.length - 1]) < SEABED.apart)) continue;
    list.push(depth);
  }
  return list;
}

export type Kind = 'exact' | 'near' | 'twice' | 'short' | 'long';
export interface Outcome extends Score {
  /** the cable let out and the true depth, in metres, and the echo time, in seconds */
  cable: number;
  depth: number;
  echo: number;
  /** seconds from the echo to the drop */
  took: number;
  /** 'twice': the player forgot that the sound goes there and back */
  kind: Kind;
}
export function kindOf(cable: number, depth: number): Kind {
  const out = cable - depth;
  if (!out) return 'exact';
  if (Math.abs(out) <= SEABED.near) return 'near';
  if (Math.abs(cable - 2 * depth) <= SEABED.near) return 'twice';
  return out < 0 ? 'short' : 'long';
}

const seconds1 = (s: number): string => `${s.toFixed(1)} s`;
/** The working, as the screen and the result show it. */
export const working = (echo: number): string => `${SEABED.speed} m/s × ${seconds1(echo)} ÷ 2 = ${Math.round(depthFrom(echo))} m`;
/** What the result says in words. */
export function outcomeText(o: Outcome): string {
  const w = `${working(o.echo)}.`;
  const got = o.total ? ` +${o.total} points` : '';
  const out = Math.abs(o.cable - o.depth);
  if (o.kind === 'exact') return `${w} The weight stands right on the seabed.${got}`;
  if (o.kind === 'twice') return `${w} You set ${o.cable} m. The sound goes down and back, so halve the distance.`;
  if (o.cable < o.depth) return `${w} The weight hangs ${out} m above the seabed.${got}`;
  return `${w} The weight is down, with ${out} m of slack cable.${got}`;
}

export type Phase = 'idle' | 'sailing' | 'ready' | 'listening' | 'setting' | 'dropping' | 'shown' | 'over';

export class SeabedModel {
  phase: Phase = 'idle';
  /** seconds spent in the current phase */
  phaseTime = 0;
  /** counting from 1; 0 before the game starts */
  round = 0;
  score = 0;
  /** cable set on the winch, in metres */
  cable = 0;
  last: Outcome | null = null;
  readonly results: Outcome[] = [];
  readonly places: number[];
  private owed = 0;

  constructor(seed: number) {
    this.places = placesOf(seed);
  }

  /** the true depth at this place, in metres */
  get depth(): number {
    return this.places[Math.max(0, this.round - 1)];
  }
  /** the true time of its echo, in seconds */
  get echo(): number {
    return echoTime(this.depth);
  }
  get over(): boolean {
    return this.phase === 'over';
  }
  get canPing(): boolean {
    return this.phase === 'ready';
  }
  get canSet(): boolean {
    return this.phase === 'ready' || this.phase === 'listening' || this.phase === 'setting';
  }
  get canDrop(): boolean {
    return this.phase === 'setting' && this.cable > 0;
  }
  get canGoOn(): boolean {
    return this.phase === 'shown';
  }
  /** what the echo clock shows, in seconds; null before the ping */
  get watch(): number | null {
    if (this.phase === 'listening') return this.phaseTime;
    return this.phase === 'setting' || this.phase === 'dropping' || this.phase === 'shown' || this.phase === 'over' ? this.echo : null;
  }
  /** where the pulse is, in metres below the boat; null when there is none */
  get pulse(): number | null {
    if (this.phase !== 'listening') return null;
    const gone = this.phaseTime * SEABED.speed;
    return gone <= this.depth ? gone : Math.max(0, 2 * this.depth - gone);
  }
  /** how far down the weight is, in metres: it stops at the end of the cable or at the seabed */
  get weight(): number {
    const stop = Math.min(this.cable, this.depth);
    if (this.phase === 'dropping') return stop * Math.min(1, this.phaseTime / SEABED.fall);
    return this.phase === 'shown' || this.phase === 'over' ? stop : 0;
  }

  private go(phase: Phase): void {
    this.phase = phase;
    this.phaseTime = 0;
  }
  start(): void {
    if (this.phase !== 'idle') return;
    this.round = 1;
    this.go('sailing');
  }
  ping(): boolean {
    if (!this.canPing) return false;
    this.go('listening');
    return true;
  }
  /** Turn the wheel by an amount of cable in metres (positive lets out more). It moves in clicks. True if it clicked. */
  turn(metres: number): boolean {
    if (!this.canSet) return false;
    this.owed += metres;
    const clicks = Math.trunc(this.owed / SEABED.click + Math.sign(this.owed) * 1e-6);
    if (!clicks) return false;
    this.owed -= clicks * SEABED.click;
    return this.nudge(clicks * SEABED.click);
  }
  /** the hand has let go of the wheel: a part of a click is lost */
  settle(): void {
    this.owed = 0;
  }
  nudge(metres: number): boolean {
    if (!this.canSet) return false;
    const before = this.cable;
    this.cable = clamp(this.cable + metres, 0, SEABED.dialMax);
    return this.cable !== before;
  }
  drop(): boolean {
    if (!this.canDrop) return false;
    const { cable, depth, echo } = this;
    const took = this.phaseTime;
    this.last = { cable, depth, echo, took, kind: kindOf(cable, depth), ...points(cable - depth, took) };
    this.settle();
    this.go('dropping');
    return true;
  }
  /** on to the next place, or to the end after the last */
  next(): void {
    if (!this.canGoOn) return;
    if (this.round >= SEABED.rounds) return this.go('over');
    this.round++;
    this.cable = 0;
    this.go('sailing');
  }
  step(dt: number): void {
    if (this.phase === 'idle' || this.phase === 'over') return;
    this.phaseTime += dt;
    if (this.phase === 'sailing' && this.phaseTime >= SEABED.sail) this.go('ready');
    else if (this.phase === 'listening' && this.phaseTime >= this.echo) this.go('setting');
    else if (this.phase === 'dropping' && this.phaseTime >= SEABED.fall && this.last) {
      this.score += this.last.total;
      this.results.push(this.last);
      this.go('shown');
    }
  }
}
