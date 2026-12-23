// Museum dash: the course round the campus, the clock and the score, without the 3D code so the unit tests can run it.
// The file and its id keep the name the game had when it was planned; the student reads "Museum dash".

export interface Gate {
  x: number;
  z: number;
  /** the way the runner goes through it (0 south, π/2 east) */
  yaw: number;
  /** an arch to run through, or a hurdle to jump */
  kind: 'arch' | 'hurdle';
  /** half the width that counts, m */
  half: number;
}

const S = 0;
const E = Math.PI / 2;
const N = Math.PI;
const W = -Math.PI / 2;
const arch = (x: number, z: number, yaw: number, half = 1.7): Gate => ({ x, z, yaw, kind: 'arch', half });
const hurdle = (x: number, z: number, yaw: number): Gate => ({ x, z, yaw, kind: 'hurdle', half: 1.9 });

/** the starting line, beside the pool on the forecourt */
export const START = { x: -4.2, z: -4.6, yaw: -0.75 } as const;

/** The course, in order: promenade, lawn, forecourt, herb garden, the court, the south walk, the east lawn and home. */
export const GATES: readonly Gate[] = [
  arch(-9, 1, W),
  hurdle(-15.5, 1, W),
  arch(-23.65, -4, N),
  arch(-14.5, -6.4, E),
  arch(0, 3.6, S),
  hurdle(0, 9, S),
  arch(-8.6, 15, W),
  arch(-18.75, 22.8, S, 1.4),
  arch(-11.4, 25.7, E, 1.4),
  hurdle(-5.5, 25.7, E),
  arch(8, 31.9, E),
  hurdle(18, 31.9, E),
  arch(32.5, 25, N),
  hurdle(32.5, 16, N),
  arch(29.9, 7, N, 1.5),
  hurdle(23, 1, W),
  arch(10, 1, W),
  arch(-2.4, -3.6, W),
];

/** The length of the course from gate to gate, m. */
export const COURSE = GATES.reduce((sum, g, i) => {
  const from = i ? GATES[i - 1] : START;
  return sum + Math.hypot(g.x - from.x, g.z - from.z);
}, 0);

export const DASH = {
  /** seconds on the clock at the start */
  limit: 180,
  /** points for a gate, and for every second left at the finish */
  gate: 20,
  second: 5,
  /** seconds lost at a hurdle that is touched */
  penalty: 2,
  /** the height of a hurdle's bar, and how high the feet must be to clear it, m */
  bar: 0.36,
  clear: 0.3,
  /** no honest run scores more: see the unit test */
  most: 1150,
} as const;

/** Where the straight way from one point to another crosses the line of a gate: how far along that way (0 to 1), or null. */
export function crossing(g: Gate, ax: number, az: number, bx: number, bz: number): number | null {
  const fx = Math.sin(g.yaw);
  const fz = Math.cos(g.yaw);
  const a = (ax - g.x) * fx + (az - g.z) * fz;
  const b = (bx - g.x) * fx + (bz - g.z) * fz;
  if (a === b || a > 0 === b > 0) return null;
  const t = a / (a - b);
  const side = (ax + (bx - ax) * t - g.x) * fz - (az + (bz - az) * t - g.z) * fx;
  return Math.abs(side) <= g.half ? t : null;
}

export class DashModel {
  /** the gate to go through next, from 0 */
  next = 0;
  timeLeft: number = DASH.limit;
  over = false;
  finished = false;
  /** seconds on the way, penalties included */
  time = 0;
  /** seconds spent running, without the penalties */
  taken = 0;
  /** metres run, over the ground */
  run = 0;
  /** hurdles that were touched, by gate number */
  touched: number[] = [];
  /** what happened in the last step */
  event: 'gate' | 'clear' | 'touch' | 'finish' | 'late' | null = null;
  private last: { x: number; y: number; z: number } | null = null;

  get score(): number {
    const base = this.next * DASH.gate;
    return Math.min(DASH.most, this.finished ? base + Math.floor(this.timeLeft) * DASH.second : base);
  }

  /** One frame: the clock runs and the runner has moved to a new place. */
  step(dt: number, x: number, y: number, z: number): void {
    this.event = null;
    if (this.over) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.time += dt;
    this.taken += dt;
    const from = this.last;
    this.last = { x, y, z };
    if (from) {
      const d = Math.hypot(x - from.x, z - from.z);
      // the first frame puts the runner on the starting line
      if (d < 3) {
        this.run += d;
        const g = GATES[this.next];
        const t = crossing(g, from.x, from.z, x, z);
        if (t !== null) {
          this.event = 'gate';
          if (g.kind === 'hurdle') {
            const high = from.y + (y - from.y) * t;
            this.event = high >= DASH.clear ? 'clear' : 'touch';
            if (this.event === 'touch') {
              this.touched.push(this.next);
              this.timeLeft = Math.max(0, this.timeLeft - DASH.penalty);
              this.time += DASH.penalty;
            }
          }
          this.next++;
          if (this.next === GATES.length) {
            this.finished = this.over = true;
            this.event = 'finish';
            return;
          }
        }
      }
    }
    if (this.timeLeft <= 0) {
      this.over = true;
      this.event = 'late';
    }
  }
}
