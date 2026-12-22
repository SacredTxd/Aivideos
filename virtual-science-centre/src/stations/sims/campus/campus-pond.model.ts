// The pond's food chain and what happens when the tadpoles are taken out. Pure logic and numbers, no 3D,
// so the unit tests can check every step.
//
// A MODEL of one food chain, right for the direction of each change and the order the changes come in:
//   algae      with fewer tadpoles eating them, the algae increase
//   small fish with fewer tadpoles to eat, the small fish decrease
//   kingfisher with fewer small fish to eat, the kingfishers decrease, after the fish have
// Each population moves towards the level its food and its eaters allow, at its own pace. The sizes of the
// changes are made up. A real pond is a food web: fish and kingfishers have other food, so real changes
// are less simple. Levels are relative: 1 means "as at the start".
import { PONDLIFE } from '../../data/campus/campus-pond';

export type Organism = 'algae' | 'tadpoles' | 'fish' | 'kingfisher';
export type Watched = 'algae' | 'fish' | 'kingfisher';
export type Trend = 'more' | 'fewer' | 'same';

/** The food chain, from the producer to the last consumer. Energy passes along it in this order. */
export const CHAIN: Organism[] = ['algae', 'tadpoles', 'fish', 'kingfisher'];
export const WATCHED: Watched[] = ['algae', 'fish', 'kingfisher'];
export const NAMES: Record<Organism, string> = { algae: 'Algae', tadpoles: 'Tadpoles', fish: 'Small fish', kingfisher: 'Kingfisher' };
/** What each consumer eats. Algae are producers and eat nothing. */
export const FOOD: Record<Organism, Organism | null> = { algae: null, tadpoles: 'algae', fish: 'tadpoles', kingfisher: 'fish' };
const EATS: Record<Organism, string> = {
  algae: 'Algae are producers: they do not eat other organisms',
  tadpoles: 'Tadpoles eat algae',
  fish: 'Small fish eat tadpoles',
  kingfisher: 'A kingfisher eats small fish',
};

export interface ChainCheck {
  right: boolean;
  /** slots whose tile is in the wrong place */
  wrong: number[];
  /** one sentence on the first thing that is wrong, or '' */
  reason: string;
}

/** Check four tiles set out in order. The arrows run from each slot to the next. */
export function checkChain(order: (Organism | null)[]): ChainCheck {
  const wrong = order.map((o, i) => (o === CHAIN[i] ? -1 : i)).filter((i) => i >= 0);
  if (!wrong.length) return { right: true, wrong, reason: '' };
  const first = order[0];
  if (first && first !== 'algae') return { right: false, wrong, reason: `A food chain starts with a producer. ${EATS[first]}, so ${first === 'kingfisher' ? 'it' : 'they'} cannot come first.` };
  for (let i = 1; i < order.length; i++) {
    const eaten = order[i - 1];
    const eater = order[i];
    if (!eaten || !eater || FOOD[eater] === eaten) continue;
    return { right: false, wrong, reason: `${EATS[eater]}, not ${NAMES[eaten].toLowerCase()}. Each arrow points from the organism that is eaten to the organism that eats it.` };
  }
  return { right: false, wrong, reason: 'Put a tile in every space.' };
}

export interface Levels {
  algae: number;
  tadpoles: number;
  fish: number;
  kingfisher: number;
}

/** The level each watched population settles at, given the levels of what it eats and what eats it. */
export function settlesAt(levels: Levels): Record<Watched, number> {
  return {
    // fewer tadpoles eat less algae
    algae: 1 + (PONDLIFE.algaeUngrazed - 1) * (1 - levels.tadpoles),
    // fewer tadpoles feed fewer fish
    fish: PONDLIFE.fishUnfed + (1 - PONDLIFE.fishUnfed) * levels.tadpoles,
    // fewer fish feed fewer kingfishers
    kingfisher: PONDLIFE.kingfisherUnfed + (1 - PONDLIFE.kingfisherUnfed) * levels.fish,
  };
}

/** Move the pond on by some weeks. Small steps, so the result does not depend on how the time is cut up. */
export function advance(levels: Levels, weeks: number): Levels {
  const out = { ...levels };
  const h = 0.02;
  for (let left = weeks; left > 1e-9; left -= h) {
    const dt = Math.min(h, left);
    const goal = settlesAt(out);
    for (const w of WATCHED) out[w] += ((goal[w] - out[w]) * dt) / PONDLIFE.responseWeeks[w];
  }
  return out;
}

/** How many of an organism are drawn in the pond at a level. */
export const shownCount = (o: Organism, level: number): number => Math.round(PONDLIFE.start[o] * level);

/** "more", "fewer" or "same", judged by the number drawn, so the word always agrees with what is seen. */
export function trendOf(o: Organism, level: number): Trend {
  const n = shownCount(o, level);
  return n > PONDLIFE.start[o] ? 'more' : n < PONDLIFE.start[o] ? 'fewer' : 'same';
}

export class PondModel {
  /** the tile in each space of the board, in order */
  order: (Organism | null)[] = [null, null, null, null];
  /** true once the four tiles are in the right order */
  chainRight = false;
  /** what the board said about the last full set of tiles */
  lastCheck: ChainCheck | null = null;
  /** tadpoles still in the pond */
  tadpoles: number = PONDLIFE.start.tadpoles;
  prediction: Record<Watched, Trend | null> = { algae: null, fish: null, kingfisher: null };
  week = 0;
  levels: Levels = { algae: 1, tadpoles: 1, fish: 1, kingfisher: 1 };
  private done = false;

  slotOf(o: Organism): number {
    return this.order.indexOf(o);
  }

  /** Put a tile in a space; -1 means the first empty space. Returns the space used, or -1. */
  place(o: Organism, slot = -1): number {
    if (this.chainRight) return -1;
    const at = slot < 0 ? this.order.indexOf(null) : slot;
    if (at < 0 || at >= CHAIN.length || this.order[at] !== null) return -1;
    this.takeBack(o);
    this.order[at] = o;
    return at;
  }

  takeBack(o: Organism): boolean {
    const at = this.slotOf(o);
    if (at < 0 || this.chainRight) return false;
    this.order[at] = null;
    return true;
  }

  get full(): boolean {
    return this.order.every((o) => o !== null);
  }

  /** Check a full board. Tiles in the wrong space go back to the tray; the reason is kept for the student. */
  check(): ChainCheck | null {
    if (!this.full || this.chainRight) return null;
    const result = checkChain(this.order);
    this.lastCheck = result;
    if (result.right) this.chainRight = true;
    else for (const i of result.wrong) this.order[i] = null;
    return result;
  }

  get scooped(): boolean {
    return this.tadpoles === 0;
  }

  /** Lift some tadpoles out with the net. */
  scoop(n: number): boolean {
    if (!this.chainRight || this.week > 0 || this.tadpoles <= 0 || n <= 0) return false;
    this.tadpoles = Math.max(0, this.tadpoles - n);
    this.levels.tadpoles = this.tadpoles / PONDLIFE.start.tadpoles;
    return true;
  }

  get predicted(): boolean {
    return WATCHED.every((w) => this.prediction[w] !== null);
  }

  /** Predictions are made after the tadpoles are out and before the wheel turns. */
  canPredict(): boolean {
    return this.scooped && this.week === 0;
  }

  predict(w: Watched, t: Trend): boolean {
    if (!this.canPredict()) return false;
    this.prediction[w] = t;
    return true;
  }

  /** The button's way to predict: step through more, fewer, same. */
  cyclePrediction(w: Watched): boolean {
    const now = this.prediction[w];
    return this.predict(w, now === null ? 'more' : now === 'more' ? 'fewer' : now === 'fewer' ? 'same' : 'more');
  }

  canRun(): boolean {
    return this.scooped && this.predicted && this.week < PONDLIFE.weeks;
  }

  /** Let some weeks pass. */
  run(weeks: number): boolean {
    if (!this.canRun() || weeks <= 0) return false;
    const step = Math.min(weeks, PONDLIFE.weeks - this.week);
    this.levels = advance(this.levels, step);
    this.week = Math.min(PONDLIFE.weeks, this.week + step);
    if (this.week > PONDLIFE.weeks - 1e-6) {
      this.week = PONDLIFE.weeks;
      this.done = true;
    }
    return true;
  }

  get finished(): boolean {
    return this.week >= PONDLIFE.weeks;
  }

  trend(w: Watched): Trend {
    return trendOf(w, this.levels[w]);
  }

  /** How many predictions matched what happened, once the run is over. */
  score(): number {
    return this.finished ? WATCHED.filter((w) => this.prediction[w] === this.trend(w)).length : 0;
  }

  /** The chain was built, the tadpoles removed, a prediction made for each of the others and the run watched to the end. */
  get solved(): boolean {
    return this.done;
  }

  /** Put the tadpoles back and wind the weeks back, for another go. The food chain stays on the board. */
  restore(): void {
    this.tadpoles = PONDLIFE.start.tadpoles;
    this.levels = { algae: 1, tadpoles: 1, fish: 1, kingfisher: 1 };
    this.week = 0;
    this.prediction = { algae: null, fish: null, kingfisher: null };
  }
}
