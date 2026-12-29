// The prize wheel station as numbers: 12 equal sectors, 3 of them win. First single spins, whose share of wins settles near
// 1/4. Then rounds of ten spins, whose numbers of wins spread out as the binomial distribution B(10, 1/4) says.
import { rng } from '../../../core/math';
import { exactly } from '../../chance';

export const WHEEL = { sectors: 12, wins: 3 } as const;
export const CHANCE = WHEEL.wins / WHEEL.sectors;
/** spins in a round */
export const ROUND = 10;
/** the spins and the rounds that the task asks for */
export const NEED = { spins: 200, rounds: 100 } as const;
/** the station stops counting here */
export const MOST = { spins: 2000, rounds: 1000 } as const;
/** P(k wins in a round of ten) */
export const expected = (k: number): number => exactly(k, ROUND, CHANCE);

export class WheelModel {
  mode: 'spins' | 'rounds' = 'spins';
  spins = 0;
  wins = 0;
  /** the share of wins after certain numbers of spins, for the graph */
  readonly line: { n: number; f: number }[] = [];
  /** how many rounds had 0, 1, … 10 wins */
  readonly tally: number[] = Array.from({ length: ROUND + 1 }, () => 0);
  rounds = 0;
  /** wins in the last round */
  last: number | null = null;
  /** losses in a row up to now, and the longest such row */
  dry = 0;
  driest = 0;
  private readonly random: () => number;

  constructor(seed: number) {
    this.random = rng(seed);
  }

  get share(): number | null {
    return this.spins ? this.wins / this.spins : null;
  }
  get canSpin(): boolean {
    return this.spins < MOST.spins;
  }
  get canRound(): boolean {
    return this.rounds < MOST.rounds;
  }
  /** the rounds are open once there are enough single spins */
  get open(): boolean {
    return this.spins >= NEED.spins;
  }

  /** where a spin ends: a place on the wheel from 0 to 1, which nobody can choose. The winning sectors are given. */
  land(winners: readonly boolean[]): { at: number; win: boolean } {
    const at = this.random();
    return { at, win: winners[Math.min(winners.length - 1, Math.floor(at * winners.length))] };
  }
  /** one single spin is counted */
  count(win: boolean): void {
    this.spins++;
    if (win) this.wins++;
    this.dry = win ? 0 : this.dry + 1;
    this.driest = Math.max(this.driest, this.dry);
    const n = this.spins;
    if (n <= 40 || n % 10 === 0) this.line.push({ n, f: this.wins / n });
  }
  spin(times: number, winners: readonly boolean[]): void {
    for (let i = 0; i < times && this.canSpin; i++) this.count(this.land(winners).win);
  }
  play(rounds: number, winners: readonly boolean[]): void {
    for (let i = 0; i < rounds && this.canRound; i++) {
      let k = 0;
      for (let j = 0; j < ROUND; j++) if (this.land(winners).win) k++;
      this.tally[k]++;
      this.rounds++;
      this.last = k;
    }
  }
  get solved(): boolean {
    return this.open && this.rounds >= NEED.rounds;
  }
}
