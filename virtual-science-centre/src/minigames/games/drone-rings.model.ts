// "Drone rings" as numbers: five courses, four flights for each. The graph is not shown before the drone flies, so the
// numbers have to come from the places of the rings. The sooner every ring is passed, the more points.
import { clampTo, FAMILIES, Flight, ROUNDS, shows } from '../../stations/sims/sky/curves';

export const POINTS = [200, 160, 120, 80] as const;
/** for a ring, if no flight went through all of them: the best flight counts */
export const EACH = 15;
export const MAX = ROUNDS.length * POINTS[0];

export class RingsModel {
  round = 0;
  p: number[] = [...ROUNDS[0].from];
  /** which number the two buttons change */
  chosen = 0;
  phase: 'set' | 'fly' | 'shown' = 'set';
  flight: Flight | null = null;
  /** the numbers of the flights of this round */
  flown: number[][] = [];
  best = 0;
  readonly points = ROUNDS.map(() => 0);

  get course(): (typeof ROUNDS)[number] {
    return ROUNDS[Math.min(this.round, ROUNDS.length - 1)];
  }
  get family(): (typeof FAMILIES)[keyof typeof FAMILIES] {
    return FAMILIES[this.course.kind];
  }
  get left(): number {
    return POINTS.length - this.flown.length;
  }
  get over(): boolean {
    return this.round >= ROUNDS.length;
  }
  choose(i: number): void {
    if (this.phase === 'set' && i < this.family.params.length) this.chosen = i;
  }
  canTurn(d: -1 | 1): boolean {
    const q = this.family.params[this.chosen];
    return this.phase === 'set' && clampTo(q, this.p[this.chosen] + d * q.step) !== this.p[this.chosen];
  }
  turn(d: -1 | 1): void {
    if (!this.canTurn(d)) return;
    const q = this.family.params[this.chosen];
    this.p[this.chosen] = clampTo(q, this.p[this.chosen] + d * q.step);
  }
  /** the same numbers again would show nothing new, and a graph outside the frame cannot be flown */
  get canFly(): 'yes' | 'same' | 'outside' | 'no' {
    if (this.phase !== 'set' || this.left <= 0) return 'no';
    if (this.flown.some((f) => f.join() === this.p.join())) return 'same';
    return shows(this.course.kind, this.p) ? 'yes' : 'outside';
  }
  fly(): boolean {
    if (this.canFly !== 'yes') return false;
    this.flight = new Flight(this.course, [...this.p]);
    this.phase = 'fly';
    return true;
  }
  step(dt: number): ('hit' | 'miss')[] {
    if (this.phase !== 'fly' || !this.flight) return [];
    const out = this.flight.step(dt);
    if (this.flight.over) {
      const n = this.flown.push([...this.p]);
      this.best = Math.max(this.best, this.flight.through);
      if (this.flight.all) this.points[this.round] = POINTS[n - 1];
      else if (n >= POINTS.length) this.points[this.round] = this.best * EACH;
      this.phase = this.flight.all || n >= POINTS.length ? 'shown' : 'set';
    }
    return out;
  }
  next(): void {
    if (this.phase !== 'shown') return;
    this.round++;
    this.flight = null;
    this.flown = [];
    this.best = 0;
    this.chosen = 0;
    if (!this.over) {
      this.p = [...this.course.from];
      this.phase = 'set';
    }
  }
  get score(): number {
    return this.points.reduce((a, b) => a + b, 0);
  }
}
