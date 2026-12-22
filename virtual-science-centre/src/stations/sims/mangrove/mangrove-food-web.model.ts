// The mangrove's food web and what happens when the crabs are taken out. Pure logic and numbers, no 3D, so
// the unit tests can check every link and every figure.
//
// A SIMPLIFIED web of eight organisms and ten feeding links. A real mangrove has many more of both.
// What happens when a population is removed is a MODEL, right for the direction of each change and for which
// change is bigger, not for real numbers. Its rules (the figures are in the station's data file):
//   a producer   with some of its eaters gone, less of it is eaten, so there is more of it
//   a consumer   with a share of its food sources gone, it decreases by a part of that share, because it eats
//                more of its other foods; with every food source gone it has nothing to eat and dies out
//   its prey     a consumer that has lost food eats more of each food it has left, so those decrease a little
// Levels are relative: 1 means "as at the start". Each level moves towards where it settles at its own pace.
import { WEB } from '../../data/mangrove/mangrove-food-web';

export type Organism = 'tree' | 'algae' | 'crab' | 'prawn' | 'mudskipper' | 'fish' | 'kingfisher' | 'heron';
export const ORGANISMS: Organism[] = ['tree', 'algae', 'crab', 'prawn', 'mudskipper', 'fish', 'kingfisher', 'heron'];
/** the name on each plaque */
export const NAMES: Record<Organism, string> = { tree: 'Mangrove tree', algae: 'Algae', crab: 'Tree-climbing crab', prawn: 'Prawn', mudskipper: 'Mudskipper', fish: 'Small fish', kingfisher: 'Kingfisher', heron: 'Heron' };
/** each as it is named as an eater, in the plural */
export const EATERS: Record<Organism, string> = { tree: 'mangrove trees', algae: 'algae', crab: 'tree-climbing crabs', prawn: 'prawns', mudskipper: 'mudskippers', fish: 'small fish', kingfisher: 'kingfishers', heron: 'herons' };
/** each as it is named as food */
export const AS_FOOD: Record<Organism, string> = { ...EATERS, tree: 'mangrove leaves' };
/** What each one eats. The mangrove tree and the algae are producers: they make their own food. */
export const FOODS: Record<Organism, Organism[]> = {
  tree: [],
  algae: [],
  crab: ['tree'],
  prawn: ['algae'],
  mudskipper: ['algae'],
  fish: ['prawn'],
  kingfisher: ['crab', 'fish'],
  heron: ['crab', 'mudskipper', 'fish', 'prawn'],
};
export const isProducer = (o: Organism): boolean => FOODS[o].length === 0;

export interface Link {
  eaten: Organism;
  eater: Organism;
}
/** Every feeding link. Each is drawn as an arrow from the organism eaten to the organism that eats it: the way the energy flows. */
export const LINKS: Link[] = ORGANISMS.flatMap((eater) => FOODS[eater].map((eaten) => ({ eaten, eater })));
export const linkIndex = (eaten: Organism, eater: Organism): number => LINKS.findIndex((l) => l.eaten === eaten && l.eater === eater);
/** the organisms that eat this one */
export const eatersOf = (o: Organism): Organism[] => ORGANISMS.filter((e) => FOODS[e].includes(o));

const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

export interface Verdict {
  ok: boolean;
  reason: string;
}

/** Judge an arrow hung from one plaque to another: `eaten` is where it starts, `eater` is where it points. */
export function judge(eaten: Organism, eater: Organism): Verdict {
  if (eaten === eater) return { ok: false, reason: 'An arrow joins two different organisms.' };
  if (FOODS[eater].includes(eaten)) return { ok: true, reason: `${cap(EATERS[eater])} eat ${AS_FOOD[eaten]}.` };
  if (FOODS[eaten].includes(eater)) return { ok: false, reason: `${cap(EATERS[eaten])} eat ${AS_FOOD[eater]}, so the arrow goes the other way: it points from the organism that is eaten to the organism that eats it.` };
  if (isProducer(eater)) return { ok: false, reason: `${cap(EATERS[eater])} are producers: they make their own food by photosynthesis and do not eat other organisms.` };
  return { ok: false, reason: `In this food web ${EATERS[eater]} do not eat ${AS_FOOD[eaten]}.` };
}

export type Levels = Record<Organism, number>;
export const START: Levels = { tree: 1, algae: 1, crab: 1, prawn: 1, mudskipper: 1, fish: 1, kingfisher: 1, heron: 1 };

/** the share of an organism's food sources that are among those removed */
export const lostShare = (o: Organism, removed: Organism[]): number => (FOODS[o].length ? FOODS[o].filter((f) => removed.includes(f)).length / FOODS[o].length : 0);

/** The level each population settles at once some populations have been removed. */
export function settlesAt(removed: Organism[]): Levels {
  const out = { ...START };
  for (const o of ORGANISMS) {
    if (removed.includes(o)) {
      out[o] = 0;
      continue;
    }
    if (isProducer(o)) {
      const eaters = eatersOf(o);
      out[o] = 1 + WEB.uneaten * (eaters.filter((e) => removed.includes(e)).length / eaters.length);
      continue;
    }
    const lost = lostShare(o, removed);
    if (lost >= 1) {
      out[o] = 0;
      continue;
    }
    let level = 1 - WEB.switching * lost;
    // eaten more by each consumer that has lost some of its other food
    for (const q of eatersOf(o)) {
      if (removed.includes(q)) continue;
      const left = FOODS[q].filter((f) => !removed.includes(f)).length;
      level -= (WEB.pressure * lostShare(q, removed)) / left;
    }
    out[o] = level;
  }
  return out;
}

/** Move the populations on by some seasons towards where they settle. Exact, however the time is cut up. */
export function advance(levels: Levels, seasons: number, removed: Organism[]): Levels {
  const goal = settlesAt(removed);
  const k = Math.exp(-seasons / WEB.responseSeasons);
  const out = { ...levels };
  for (const o of ORGANISMS) out[o] = removed.includes(o) ? 0 : goal[o] + (levels[o] - goal[o]) * k;
  return out;
}

export type Trend = 'more' | 'same' | 'slightly-fewer' | 'fewer' | 'none';
export const TREND_WORD: Record<Trend, string> = { more: 'more', same: 'about the same', 'slightly-fewer': 'slightly fewer', fewer: 'fewer', none: 'none left' };
/** The word for a level, compared with the start. */
export function trendOf(level: number): Trend {
  if (level >= 1.05) return 'more';
  if (level > 0.95) return 'same';
  if (level >= 0.85) return 'slightly-fewer';
  if (level > 0.05) return 'fewer';
  return 'none';
}

/** what the student can predict for the herons, in the order the arrow steps through them */
export const GUESSES: Trend[] = ['more', 'same', 'slightly-fewer', 'none'];

export class WebModel {
  /** which links have an arrow, by index in LINKS */
  hung: boolean[] = LINKS.map(() => false);
  /** what the board said about the last arrow tried */
  last: Verdict | null = null;
  prediction: Trend | null = null;
  /** true while the crabs' plaque is off the board */
  removed = false;
  season = 0;
  levels: Levels = { ...START };
  private done = false;

  get count(): number {
    return this.hung.filter(Boolean).length;
  }

  get complete(): boolean {
    return this.hung.every(Boolean);
  }

  /** Hang an arrow from the organism eaten to the organism that eats it. A wrong arrow does not stay up. */
  hang(eaten: Organism, eater: Organism): Verdict {
    const i = linkIndex(eaten, eater);
    const v = i >= 0 && this.hung[i] ? { ok: false, reason: 'That arrow is already up.' } : judge(eaten, eater);
    if (v.ok) this.hung[i] = true;
    this.last = v;
    return v;
  }

  /** The prediction is made once the web is complete and before the crabs come off. */
  canPredict(): boolean {
    return this.complete && !this.removed && this.season === 0;
  }

  predict(t: Trend): boolean {
    if (!this.canPredict() || !GUESSES.includes(t)) return false;
    this.prediction = t;
    return true;
  }

  cyclePrediction(): boolean {
    const i = this.prediction === null ? -1 : GUESSES.indexOf(this.prediction);
    return this.predict(GUESSES[(i + 1) % GUESSES.length]);
  }

  canRemove(): boolean {
    return this.complete && this.prediction !== null && !this.removed;
  }

  /** Lift the crabs' plaque off the board. */
  remove(): boolean {
    if (!this.canRemove()) return false;
    this.removed = true;
    this.levels.crab = 0;
    return true;
  }

  canRun(): boolean {
    return this.removed && this.season < WEB.seasons;
  }

  /** Let some seasons pass. */
  run(seasons: number): boolean {
    if (!this.canRun() || seasons <= 0) return false;
    const step = Math.min(seasons, WEB.seasons - this.season);
    this.levels = advance(this.levels, step, ['crab']);
    this.season += step;
    if (this.season > WEB.seasons - 1e-6) {
      this.season = WEB.seasons;
      this.done = true;
    }
    return true;
  }

  get finished(): boolean {
    return this.season >= WEB.seasons;
  }

  trend(o: Organism): Trend {
    return trendOf(this.levels[o]);
  }

  /** true once the seasons have run and the herons did what was predicted */
  get matched(): boolean {
    return this.finished && this.prediction === this.trend('heron');
  }

  /** The web was built, a prediction made, the crabs removed and the seasons watched to the end. */
  get solved(): boolean {
    return this.done;
  }

  /** Put the crabs back and wind the seasons back, for another go. The web stays on the board. */
  restore(): void {
    this.removed = false;
    this.levels = { ...START };
    this.season = 0;
    this.prediction = null;
  }
}
