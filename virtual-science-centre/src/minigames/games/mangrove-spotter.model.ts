// Mangrove spotter with no drawing in it: the cards, the clock and the points.
//
// A card names an animal that lives on the bank in front of the hide. The student finds it, turns the camera to it
// and takes its picture. The points for an animal are made up here: the smaller it is and the better it hides, the
// more it is worth. Every hint says something true about where that animal is found.
import { rng } from '../../core/math';
import type { Beast } from '../../world/mangrove/life';

export interface Card {
  kind: Beast;
  /** with its article, for the middle of a sentence */
  name: string;
  /** where to look */
  hint: string;
  points: number;
}
export const CARDS: Card[] = [
  { kind: 'monitor', name: 'Malayan water monitor', hint: 'It walks on the mud and swims.', points: 10 },
  { kind: 'heron', name: 'grey heron', hint: 'It stands in shallow water.', points: 10 },
  { kind: 'otter', name: 'smooth-coated otter', hint: 'The family swims past together.', points: 10 },
  { kind: 'kingfisher', name: 'collared kingfisher', hint: 'It watches the mud and the water from a bare branch.', points: 15 },
  { kind: 'skipper', name: 'giant mudskipper', hint: 'It comes out of a pool of water in the mud.', points: 15 },
  { kind: 'horseshoe', name: 'mangrove horseshoe crab', hint: 'It creeps along the edge of the mud.', points: 15 },
  { kind: 'archer', name: 'banded archerfish', hint: 'It swims at the surface, near a leaf with a fly on it.', points: 20 },
  { kind: 'climber', name: 'tree-climbing crab', hint: 'It clings to a trunk, a little above the water.', points: 20 },
  { kind: 'fiddler', name: 'orange fiddler crab', hint: 'The male waves his one large claw on open mud.', points: 20 },
  { kind: 'viper', name: 'mangrove pit viper', hint: 'It lies coiled on a low branch and hardly moves.', points: 25 },
];
export const cardOf = (kind: Beast): Card => CARDS.find((c) => c.kind === kind)!;

export const RULES = {
  seconds: 75,
  /** points on top for having the animal in the very middle, and for finding it at once */
  centred: 5,
  quick: 10,
  /** the bonus for quickness is gone after this many seconds */
  quickFor: 10,
  /** what a picture of the wrong animal costs */
  wrong: 3,
  /** a card is taken away if its animal is not found in this time */
  patience: 20,
  /** a moment to read how it went before the next card, and before the shutter works again */
  next: 0.9,
  again: 0.5,
} as const;

/** The order of the cards: every animal once before any comes again, an easy one first and the viper never early. */
export function deal(seed: number, rounds = 4): Card[] {
  const r = rng(seed * 104729 + 31);
  const out: Card[] = [];
  for (let n = 0; n < rounds; n++) {
    const pack = [...CARDS];
    for (let i = pack.length - 1; i > 0; i--) {
      const k = Math.floor(r() * (i + 1));
      [pack[i], pack[k]] = [pack[k], pack[i]];
    }
    if (n === 0) {
      const easy = pack.findIndex((c) => c.points === 10);
      [pack[0], pack[easy]] = [pack[easy], pack[0]];
      const snake = pack.findIndex((c) => c.kind === 'viper');
      if (snake < 4) [pack[snake], pack[6]] = [pack[6], pack[snake]];
    } else if (pack[0].kind === out[out.length - 1].kind) [pack[0], pack[3]] = [pack[3], pack[0]];
    out.push(...pack);
  }
  return out;
}

/** Points for the right animal. `off` is 0 when it is in the very middle and 1 when it is only just in the picture; `secs` is how long the card has been up. */
export function pointsFor(card: Card, off: number, secs: number): { base: number; centred: number; quick: number; total: number } {
  const centred = Math.round(RULES.centred * Math.min(1, Math.max(0, 1 - off)));
  const quick = Math.round(RULES.quick * Math.min(1, Math.max(0, 1 - secs / RULES.quickFor)));
  return { base: card.points, centred, quick, total: card.points + centred + quick };
}

/** What was in the picture: each animal's kind, and how far it was from the middle (0) to the edge (1). */
export interface Caught {
  kind: Beast;
  off: number;
}
export type Shot = { result: 'right'; points: ReturnType<typeof pointsFor>; card: Card } | { result: 'wrong'; card: Card; got: Card; lost: number } | { result: 'empty'; card: Card } | { result: 'late'; card: Card };

export class SpotterModel {
  phase: 'idle' | 'play' | 'over' = 'idle';
  timeLeft: number;
  score = 0;
  /** how many animals have been photographed */
  found = 0;
  /** seconds this card has been up */
  age = 0;
  last: Shot | null = null;
  /** seconds since the last picture */
  since = 99;
  private n = 0;
  private wait = 0;
  private turning = false;
  readonly cards: Card[];

  constructor(seed: number, seconds: number = RULES.seconds) {
    this.timeLeft = seconds;
    this.cards = deal(seed);
  }
  get card(): Card {
    return this.cards[this.n % this.cards.length];
  }
  /** which card this is, counting from 1 */
  get round(): number {
    return this.n + 1;
  }
  /** false for a moment after each picture */
  get ready(): boolean {
    return this.phase === 'play' && this.wait <= 0;
  }
  start(): void {
    this.phase = 'play';
  }
  /** returns true when a new card has come up */
  step(dt: number): boolean {
    if (this.phase !== 'play') return false;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.since += dt;
    if (this.timeLeft <= 0) {
      this.phase = 'over';
      return false;
    }
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait > 0 || !this.turning) return false;
      this.turning = false;
      this.n++;
      this.age = 0;
      return true;
    }
    this.age += dt;
    if (this.age >= RULES.patience) {
      this.last = { result: 'late', card: this.card };
      this.since = 0;
      this.wait = RULES.next;
      this.turning = true;
    }
    return false;
  }
  /** A picture is taken, with these animals in it. */
  shoot(caught: Caught[]): Shot | null {
    if (!this.ready) return null;
    const card = this.card;
    const seen = [...caught].sort((a, b) => a.off - b.off);
    const right = seen.find((c) => c.kind === card.kind);
    this.since = 0;
    if (right) {
      const points = pointsFor(card, right.off, this.age);
      this.score += points.total;
      this.found++;
      this.wait = RULES.next;
      this.turning = true;
      this.last = { result: 'right', points, card };
    } else if (seen.length) {
      const lost = Math.min(RULES.wrong, this.score);
      this.score -= lost;
      this.wait = RULES.again;
      this.last = { result: 'wrong', card, got: cardOf(seen[0].kind), lost };
    } else {
      this.wait = RULES.again;
      this.last = { result: 'empty', card };
    }
    return this.last;
  }
}

/* ---- the camera's head: how far it turns ---- */
export const AIM = { pan: 62, up: 12, down: -54, step: 3.4 } as const;
/** Hold the camera inside its range. Degrees: pan from the middle of the view, right positive; tilt up positive. */
export const hold = (pan: number, tilt: number): [number, number] => [Math.min(AIM.pan, Math.max(-AIM.pan, pan)), Math.min(AIM.up, Math.max(AIM.down, tilt))];
/** The direction for a turn of the camera: with none it looks level and due west. */
export function direction(pan: number, tilt: number): [number, number, number] {
  const a = -Math.PI / 2 - (pan * Math.PI) / 180;
  const t = (tilt * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)];
}
