// "Which stall is rigged?" as numbers: three stalls that all say the same chance, one of which wins far less often. The
// player has 30 tokens to test them, names the cheat, and keeps the tokens that are left as points. The rigged wheel looks
// the same as the others: only counting shows it. How unlikely its result is on an honest wheel follows from the binomial
// distribution (stations/chance.ts).
import { rng } from '../../core/math';
import { atMost } from '../../stations/chance';
import { SECTORS, WINNING, type Winning } from '../../world/fair/stalls';
import { winners } from '../../world/fair/prizewheel';

export const TOKENS = 30;
export const STALLS = 3;
export const LETTERS = ['A', 'B', 'C'] as const;
/** a round: how many of the 12 sectors win, what that chance is called, and the chance that the rigged stall really gives */
export const ROUNDS: readonly { winning: Winning; says: string; cheat: number }[] = [
  { winning: WINNING[0], says: '1 in 2', cheat: 0.15 },
  { winning: WINNING[1], says: '1 in 3', cheat: 0.07 },
  { winning: WINNING[2], says: '1 in 4', cheat: 0.03 },
];
export const POINTS = { right: 200, token: 4 } as const;
/** the best there is: every stall tried once and the right one named, in every round */
export const MAX = ROUNDS.length * (POINTS.right + POINTS.token * (TOKENS - STALLS));

export interface Tally {
  spins: number;
  wins: number;
}
export interface Spin {
  /** the sector that stops under the pointer */
  sector: number;
  win: boolean;
}

export class StallsModel {
  round = 0;
  phase: 'play' | 'shown' = 'play';
  tokens = TOKENS;
  tally: Tally[] = [];
  /** which stall cheats in each round */
  readonly cheats: number[];
  named: number | null = null;
  readonly points: number[] = [0, 0, 0];
  private readonly random: () => number;

  constructor(seed: number) {
    this.random = rng(seed);
    this.cheats = ROUNDS.map(() => Math.floor(this.random() * STALLS));
    this.fresh();
  }
  private fresh(): void {
    this.tokens = TOKENS;
    this.tally = Array.from({ length: STALLS }, () => ({ spins: 0, wins: 0 }));
    this.named = null;
    this.phase = 'play';
  }

  get now(): (typeof ROUNDS)[number] {
    return ROUNDS[Math.min(this.round, ROUNDS.length - 1)];
  }
  get says(): number {
    return this.now.winning / SECTORS;
  }
  get cheat(): number {
    return this.cheats[Math.min(this.round, ROUNDS.length - 1)];
  }
  get canSpin(): boolean {
    return this.phase === 'play' && this.tokens > 0;
  }
  /** a token goes in; the result counts once the wheel stands still (count) */
  spin(stall: number): Spin | null {
    if (!this.canSpin) return null;
    this.tokens--;
    const win = this.random() < (stall === this.cheat ? this.now.cheat : this.says);
    const like = winners(SECTORS, this.now.winning).flatMap((w, i) => (w === win ? [i] : []));
    return { sector: like[Math.floor(this.random() * like.length)], win };
  }
  count(stall: number, win: boolean): void {
    this.tally[stall].spins++;
    if (win) this.tally[stall].wins++;
  }
  /** every stall must have been tried */
  get canName(): boolean {
    return this.phase === 'play' && this.tally.every((t) => t.spins > 0);
  }
  name(stall: number): boolean {
    if (!this.canName) return false;
    this.named = stall;
    this.phase = 'shown';
    if (stall === this.cheat) this.points[this.round] = POINTS.right + POINTS.token * this.tokens;
    return true;
  }
  get right(): boolean {
    return this.named === this.cheat;
  }
  /** how often an honest wheel does as badly as this stall did, or worse: P(X ≤ wins) with X ~ B(spins, chance it says) */
  luck(stall: number): number {
    const t = this.tally[stall];
    return atMost(t.wins, t.spins, this.says);
  }
  next(): void {
    if (this.phase !== 'shown') return;
    this.round++;
    if (!this.over) this.fresh();
  }
  get over(): boolean {
    return this.round >= ROUNDS.length;
  }
  get score(): number {
    return this.points.reduce((a, b) => a + b, 0);
  }
}

/** "4%", "0.3%", "less than 0.1%" */
export function percent(p: number): string {
  const x = p * 100;
  if (x < 0.1) return 'less than 0.1%';
  return `${x < 9.95 ? x.toFixed(1).replace(/\.0$/, '') : Math.round(x)}%`;
}
