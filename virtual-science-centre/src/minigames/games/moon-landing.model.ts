// Moon landing: the lander's motion and the score, without the 3D code so the unit tests can fly it.
//
// The lander has a mass of 2000 kg. On the Moon the gravitational field strength is 1.6 N/kg, so its weight is
// 2000 kg × 1.6 N/kg = 3200 N. There is no air, so only two forces act on it: its weight, and the thrust of its
// engine (0 to 8000 N, set by the lever). Resultant force = thrust − weight, and acceleration = resultant force ÷ mass.
// Simplifications, said in the rules or in the code's comments: the lander only moves up and down, and the mass of
// the fuel that is burnt is left out, so the lander's mass and weight stay the same all the way down.

export const LANDER = {
  mass: 2000,
  g: 1.6,
  /** the engine's greatest thrust, N, and the steps of the lever's buttons, N */
  thrust: 8000,
  step: 400,
  /** a landing counts at this speed or less, m/s */
  safe: 2,
  /** a touch-down at this speed or less has full marks for softness, m/s */
  soft: 0.5,
} as const;

export const WEIGHT = LANDER.mass * LANDER.g;

/** The three landings: height in m, speed downwards in m/s at the start, fuel in seconds of full thrust, and what the landing is worth. */
export const LANDINGS = [
  { height: 40, speed: 0, fuel: 13, worth: 300 },
  { height: 60, speed: 4, fuel: 14, worth: 300 },
  { height: 80, speed: 8, fuel: 14, worth: 400 },
] as const;
/** how the worth of one landing is shared out */
export const SHARE = { safe: 0.35, soft: 0.35, fuel: 0.3 } as const;

/** Acceleration upwards for a thrust, m/s². */
export const acceleration = (thrust: number): number => (thrust - WEIGHT) / LANDER.mass;

/**
 * The least fuel a landing can be done with, in seconds of full thrust: fall freely, then brake at full thrust so
 * as to arrive at the ground at rest. The fall gains as much speed as the braking takes away.
 */
export function leastFuel(height: number, speed: number): number {
  const down = LANDER.g;
  const up = acceleration(LANDER.thrust);
  // v² = speed² + 2·down·d and v² = 2·up·(height − d)
  const v2 = (height + (speed * speed) / (2 * down)) / (1 / (2 * down) + 1 / (2 * up));
  return Math.sqrt(v2) / up;
}

export interface Result {
  speed: number;
  fuel: number;
  safe: boolean;
  points: number;
}

/** Points for one landing from the speed of the touch-down and the fuel that is left (seconds of full thrust). */
export function pointsFor(i: number, speed: number, fuel: number): number {
  const l = LANDINGS[i];
  if (speed > LANDER.safe) return 0;
  const soft = Math.min(1, Math.max(0, (LANDER.safe - speed) / (LANDER.safe - LANDER.soft)));
  const saved = Math.min(1, Math.max(0, fuel / (l.fuel - leastFuel(l.height, l.speed))));
  return Math.round(l.worth * (SHARE.safe + SHARE.soft * soft + SHARE.fuel * saved));
}

export type Phase = 'ready' | 'flying' | 'landed' | 'crashed' | 'done';

/** seconds that the result of a landing stays on show */
const SHOW = 2.6;

export class MoonLandingModel {
  /** which landing it is, from 0 */
  round = 0;
  phase: Phase = 'ready';
  /** height of the feet above the ground, m; speed downwards, m/s (negative is upwards) */
  height: number = LANDINGS[0].height;
  speed: number = LANDINGS[0].speed;
  /** seconds of full thrust left */
  fuel: number = LANDINGS[0].fuel;
  /** where the lever stands, N */
  lever = 0;
  results: Result[] = [];
  private wait = 0;

  get landing() {
    return LANDINGS[Math.min(this.round, LANDINGS.length - 1)];
  }
  /** what the engine gives now, N: nothing without fuel, nothing before the descent begins or after the landing */
  get thrust(): number {
    return this.phase === 'flying' && this.fuel > 0 ? this.lever : 0;
  }
  get resultant(): number {
    return this.thrust - WEIGHT;
  }
  get score(): number {
    return this.results.reduce((n, r) => n + r.points, 0);
  }
  get last(): Result | null {
    return this.results[this.results.length - 1] ?? null;
  }
  get over(): boolean {
    return this.phase === 'done';
  }
  get canGo(): boolean {
    return this.phase === 'ready';
  }

  go(): boolean {
    if (this.phase !== 'ready') return false;
    this.phase = 'flying';
    return true;
  }
  setLever(thrust: number): void {
    if (this.phase === 'landed' || this.phase === 'crashed' || this.phase === 'done') return;
    this.lever = Math.min(LANDER.thrust, Math.max(0, thrust));
  }
  nudge(dir: 1 | -1): void {
    this.setLever(Math.round(this.lever / LANDER.step + dir) * LANDER.step);
  }

  step(dt: number): void {
    let left = dt;
    while (left > 1e-9) {
      const d = Math.min(left, 1 / 120);
      left -= d;
      this.tick(d);
    }
  }

  private tick(dt: number): void {
    if (this.phase === 'landed' || this.phase === 'crashed') {
      this.wait -= dt;
      if (this.wait > 0) return;
      if (this.round + 1 >= LANDINGS.length) {
        this.phase = 'done';
        return;
      }
      this.round++;
      this.phase = 'ready';
      this.lever = 0;
      ({ height: this.height, speed: this.speed, fuel: this.fuel } = this.landing);
      return;
    }
    if (this.phase !== 'flying') return;
    const thrust = this.thrust;
    this.fuel = Math.max(0, this.fuel - (thrust / LANDER.thrust) * dt);
    const before = this.speed;
    this.speed -= acceleration(thrust) * dt;
    this.height -= ((before + this.speed) / 2) * dt;
    if (this.height > 0) return;
    this.height = 0;
    const speed = Math.max(0, this.speed);
    const safe = speed <= LANDER.safe;
    this.results.push({ speed, fuel: this.fuel, safe, points: pointsFor(this.round, speed, this.fuel) });
    this.phase = safe ? 'landed' : 'crashed';
    this.speed = 0;
    this.lever = 0;
    this.wait = SHOW;
  }
}
