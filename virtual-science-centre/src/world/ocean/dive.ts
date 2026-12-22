// The dive, as plain numbers: how deep the submarine is, where it is heading, and what the hatch and the water
// at the bow window are doing. The hall (index.ts) runs one DiveControl. Every station in the cabin is handed
// it, as a `Dive`, in its rig (see OceanCabinRig), so a station can read the depth and steer the dive.
//
// The cabin itself never moves: it is a room on the dive platform. Going down, the sea outside slides up
// past the window. The ride is speeded up: the view moves at a steady pace, so the depth runs faster the
// deeper the submarine is (see `sceneryOf`). No three.js here.
import { clamp, smooth } from '../../core/math';

export interface DiveStop {
  id: 'surface' | 'reef' | 'twilight' | 'midnight' | 'vent';
  name: string;
  /** metres below the surface */
  depth: number;
}

/** The named depths the helm stops at. */
export const STOPS: readonly DiveStop[] = [
  { id: 'surface', name: 'Surface', depth: 0 },
  { id: 'reef', name: 'Sunlit reef', depth: 15 },
  { id: 'twilight', name: 'Twilight zone', depth: 200 },
  { id: 'midnight', name: 'Midnight zone', depth: 1000 },
  { id: 'vent', name: 'Vent field', depth: 2000 },
];

/** What a station in the cabin may read and ask of the dive. Depths are metres below the sea's surface. */
export interface Dive {
  /** depth of the cabin: 0 at the dock, 2000 at the vent field */
  readonly depth: number;
  /** the depth it is heading for */
  readonly target: number;
  /** how fast the depth is changing just now, in metres per second; positive is downwards */
  readonly rate: number;
  /** true while the cabin is under water with the hatch shut; false at the dock and while the hatch moves */
  readonly under: boolean;
  /** true while it rests at its target (also at the dock) */
  readonly holding: boolean;
  readonly maxDepth: number;
  readonly stops: readonly DiveStop[];
  /**
   * Go to a depth and hold there. From the dock this first shuts the hatch and lowers the platform into the
   * sea, which takes about six seconds. 0 comes back to the surface and opens the hatch. A depth between 0
   * and 3 m counts as 3 m: that is where the cabin sits once it is under.
   */
  goTo(depth: number): void;
  /** stop and hold at the present depth */
  hold(): void;
  /** steer by hand: 1 is full speed down, -1 full speed up, 0 holds. Does nothing until the cabin is under. */
  drive(rate: number): void;
  /** true while the floodlights outside the bow window are lit */
  readonly lamp: boolean;
  /** switch the floodlights on or off, or hand them back to 'auto' (on below about 150 m) */
  setLamp(on: boolean | 'auto'): void;
}

/** What the hall puts in the rig of every station whose exhibit stands in the cabin, next to the exhibit's own rig. */
export interface OceanCabinRig {
  dive: Dive;
}

export const DIVE = {
  maxDepth: 2000,
  /** where the cabin sits once the platform has lowered it into the sea */
  shallow: 3,
  /** seconds for the hatch to shut or open */
  doorTime: 1.3,
  /** seconds for the platform to lower the cabin into the sea, or lift it out */
  lowerTime: 4.4,
  /** how fast the view moves past the window at full speed, in metres of scenery per second */
  speed: 3.3,
  /** the floodlights come on by themselves below this depth, and go off above the second */
  lampOn: 150,
  lampOff: 110,
} as const;

/**
 * The ride squeezes the deep water: the first 30 m are drawn at full size, and each deeper zone (to 200 m,
 * to 1000 m, to 2000 m) is drawn 30 m tall. These pairs are [true depth, metres of scenery from the surface].
 */
const KNOTS: readonly [number, number][] = [
  [0, 0],
  [30, 30],
  [200, 60],
  [1000, 90],
  [2000, 120],
];
export const SCENERY_DEPTH = KNOTS[KNOTS.length - 1][1];

/** How far down the drawn sea a true depth lies. */
export function sceneryOf(depth: number): number {
  const d = clamp(depth, 0, DIVE.maxDepth);
  for (let i = 1; i < KNOTS.length; i++) {
    const [d0, s0] = KNOTS[i - 1];
    const [d1, s1] = KNOTS[i];
    if (d <= d1) return s0 + ((d - d0) / (d1 - d0)) * (s1 - s0);
  }
  return SCENERY_DEPTH;
}

/** The true depth of a point in the drawn sea. */
export function depthOf(scenery: number): number {
  const s = clamp(scenery, 0, SCENERY_DEPTH);
  for (let i = 1; i < KNOTS.length; i++) {
    const [d0, s0] = KNOTS[i - 1];
    const [d1, s1] = KNOTS[i];
    if (s <= s1) return d0 + ((s - s0) / (s1 - s0)) * (d1 - d0);
  }
  return DIVE.maxDepth;
}

export type DivePhase = 'docked' | 'sealing' | 'lowering' | 'under' | 'raising' | 'opening';
export type DiveEvent = 'seal' | 'lower' | 'under' | 'arrive' | 'raise' | 'open' | 'docked' | 'lamp';

/** The named stop at a depth, if the depth is one. */
export const stopAt = (depth: number): DiveStop | null => STOPS.find((s) => Math.abs(s.depth - depth) < 0.5) ?? null;
/** The next named stop below a depth, or null at the bottom. */
export const stopBelow = (depth: number): DiveStop | null => STOPS.find((s) => s.depth > depth + 0.5) ?? null;
/** The next named stop above a depth, or null at the surface. */
export const stopAbove = (depth: number): DiveStop | null => [...STOPS].reverse().find((s) => s.depth < depth - 0.5) ?? null;

export class DiveControl implements Dive {
  readonly maxDepth = DIVE.maxDepth;
  readonly stops = STOPS;
  phase: DivePhase = 'docked';
  /** 0..1 through a phase that runs on a clock: the hatch moving, the platform lowering or lifting */
  clock = 0;
  rate = 0;
  /** what happened in the last update, for sounds and notes */
  readonly events: DiveEvent[] = [];
  private s = 0;
  private v = 0;
  private goal = 0;
  private hand = 0;
  private arrived = true;
  private lampMode: boolean | 'auto' = 'auto';
  private lampLit = false;

  get depth(): number {
    return depthOf(this.s);
  }
  /** metres of drawn sea above the cabin */
  get scenery(): number {
    return this.s;
  }
  get target(): number {
    return this.goal;
  }
  get under(): boolean {
    return this.phase === 'under';
  }
  get holding(): boolean {
    return this.phase === 'docked' ? this.goal <= 0 : this.phase === 'under' && this.arrived && this.hand === 0;
  }
  get lamp(): boolean {
    return this.lampLit;
  }
  /** true while the sea, not the dock, lies outside the window. It changes only while the froth hides the window. */
  get submerged(): boolean {
    return this.phase === 'under' || (this.phase === 'lowering' && this.clock >= 0.5) || (this.phase === 'raising' && this.clock < 0.5);
  }
  /** true while the light and air should be the sea's. It leads `submerged` on the way up so the daylight is back before the window clears. */
  get seaAir(): boolean {
    return this.phase === 'under' || (this.phase === 'lowering' && this.clock >= 0.5) || (this.phase === 'raising' && this.clock < 0.3);
  }
  /** the hatch: 0 open, 1 shut */
  get door(): number {
    if (this.phase === 'docked') return 0;
    if (this.phase === 'sealing') return smooth(0, 1, this.clock);
    if (this.phase === 'opening') return 1 - smooth(0, 1, this.clock);
    return 1;
  }
  /**
   * The water at the bow window as the platform lowers or lifts the cabin. `level` is how far up the window
   * the waterline stands (0 below the sill, 1.2 well above the top); `thick` is how solid the churned-up
   * water is. With level above 1 and thick at 1 nothing can be seen through the window.
   */
  get froth(): { level: number; thick: number } {
    if (this.phase === 'lowering') return { level: 1.2 * smooth(0, 0.46, this.clock), thick: 1 - smooth(0.72, 1, this.clock) };
    if (this.phase === 'raising') return { level: 1.2 * (1 - smooth(0.54, 1, this.clock)), thick: this.clock < 0.5 ? smooth(0, 0.28, this.clock) : 1 };
    return { level: 0, thick: 0 };
  }

  goTo(depth: number): void {
    const d = clamp(depth, 0, DIVE.maxDepth);
    this.goal = d > 0 ? Math.max(d, DIVE.shallow) : 0;
    this.hand = 0;
    this.arrived = false;
  }

  hold(): void {
    this.hand = 0;
    if (this.phase !== 'under') return;
    // stop where the cabin can come to rest gently from its present speed
    this.goal = Math.max(DIVE.shallow, depthOf(clamp(this.s + this.v * 0.35, DIVE.shallow, SCENERY_DEPTH)));
    this.arrived = false;
  }

  drive(rate: number): void {
    if (this.phase !== 'under') return;
    const r = clamp(rate, -1, 1);
    if (r === 0) {
      if (this.hand !== 0) this.hold();
      return;
    }
    this.hand = r;
  }

  setLamp(on: boolean | 'auto'): void {
    this.lampMode = on;
  }

  /** Put the cabin back at the dock at once, with the hatch open (used if the student is moved out of the cabin). */
  reset(): void {
    this.phase = 'docked';
    this.clock = 0;
    this.s = this.v = this.goal = this.hand = this.rate = 0;
    this.arrived = true;
    this.lampMode = 'auto';
    this.lampLit = false;
  }

  update(dt: number): void {
    this.events.length = 0;
    if (dt <= 0) return;
    const before = this.depth;
    switch (this.phase) {
      case 'docked':
        if (this.goal > 0) this.enter('sealing', 'seal');
        break;
      case 'sealing':
        this.clock += dt / DIVE.doorTime;
        if (this.clock >= 1) this.enter('lowering', 'lower');
        break;
      case 'lowering':
        this.clock += dt / DIVE.lowerTime;
        this.s = DIVE.shallow * smooth(0.25, 1, this.clock);
        if (this.clock >= 1) {
          this.s = DIVE.shallow;
          this.v = 0;
          this.enter('under', 'under');
        }
        break;
      case 'under':
        this.move(dt);
        break;
      case 'raising':
        this.clock += dt / DIVE.lowerTime;
        this.s = DIVE.shallow * (1 - smooth(0, 0.75, this.clock));
        if (this.clock >= 1) {
          this.s = 0;
          this.enter('opening', 'open');
        }
        break;
      case 'opening':
        this.clock += dt / DIVE.doorTime;
        if (this.clock >= 1) this.enter('docked', 'docked');
        break;
    }
    this.rate = (this.depth - before) / dt;

    const lit = !this.submerged ? false : this.lampMode === 'auto' ? (this.lampLit ? this.depth > DIVE.lampOff : this.depth > DIVE.lampOn) : this.lampMode;
    if (lit !== this.lampLit) {
      this.lampLit = lit;
      if (this.submerged) this.events.push('lamp');
    }
  }

  private enter(phase: DivePhase, event: DiveEvent): void {
    this.phase = phase;
    this.clock = 0;
    this.events.push(event);
  }

  private move(dt: number): void {
    const top = DIVE.shallow;
    let want: number;
    if (this.hand !== 0) {
      want = this.hand * DIVE.speed;
      this.goal = Math.max(top, this.depth);
    } else {
      const to = sceneryOf(Math.max(this.goal, top));
      want = clamp((to - this.s) * 1.7, -DIVE.speed, DIVE.speed);
    }
    this.v += (want - this.v) * (1 - Math.exp(-4.5 * dt));
    this.s += this.v * dt;
    if (this.s <= top || this.s >= SCENERY_DEPTH) {
      this.s = clamp(this.s, top, SCENERY_DEPTH);
      this.v = 0;
    }
    if (this.hand !== 0) return;
    const to = sceneryOf(Math.max(this.goal, top));
    if (Math.abs(to - this.s) < 0.012 && Math.abs(this.v) < 0.06) {
      this.s = to;
      this.v = 0;
      if (!this.arrived) {
        this.arrived = true;
        if (this.goal > 0) this.events.push('arrive');
      }
      if (this.goal <= 0) this.enter('raising', 'raise');
    }
  }
}
