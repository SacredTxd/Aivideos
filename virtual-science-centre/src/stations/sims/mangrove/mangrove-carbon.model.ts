// The carbon table: where every ball of carbon is, which step each handle makes, the route of the marked ball,
// and what a model year moves with the forest standing and with it cleared. Pure logic and numbers, no 3D, so
// the unit tests can check every count.
//
// A MODEL. The numbers of balls are the model's own: they show which way carbon moves and whether a store
// grows or shrinks, not real amounts.
//   stores    the air (as carbon dioxide), the trees, the animals and the mud. The mud has two parts: dead
//             matter and waste lying on it, and carbon buried in it.
//   steps     photosynthesis takes carbon from the air into the trees; feeding passes it from the trees to the
//             animals; respiration, decomposition and combustion return it to the air; death and waste carry
//             it onto the mud; burial keeps it there.
//   a year    forest standing: 3 balls from the air to the trees by photosynthesis; 1 passes to the animals by
//             feeding and comes back to the air by their respiration; 2 fall onto the mud as dead leaves and
//             wood, of which 1 is decomposed (back to the air) and 1 is buried. The air loses 1, the mud gains 1.
//             forest cleared: no photosynthesis; 2 balls from the felled trees go to the air (1 burnt, 1
//             decayed) and 1 from the disturbed mud. The air gains 3.
import { CARBON } from '../../data/mangrove/mangrove-carbon';

/** where a ball can be */
export type Place = 'air' | 'tree' | 'animal' | 'litter' | 'buried';
export const PLACES: Place[] = ['air', 'tree', 'animal', 'litter', 'buried'];
/** the four stores drawn on the table */
export type Store = 'air' | 'tree' | 'animal' | 'mud';
export const STORES: Store[] = ['air', 'tree', 'animal', 'mud'];
export const STORE_NAME: Record<Store, string> = { air: 'air', tree: 'trees', animal: 'animals', mud: 'mud' };
export const storeOf = (p: Place): Store => (p === 'litter' || p === 'buried' ? 'mud' : p);

/** the handles on the table */
export type Process = 'photosynthesis' | 'feeding' | 'respire-tree' | 'respire-animal' | 'death-tree' | 'death-animal' | 'decompose' | 'bury' | 'burn' | 'air-animal';
export const PROCESSES: Process[] = ['photosynthesis', 'feeding', 'respire-tree', 'respire-animal', 'death-tree', 'death-animal', 'decompose', 'bury', 'burn', 'air-animal'];
/** two more steps that only the year crank makes, in a cleared forest */
export type Step = Process | 'decay' | 'disturbed';

export interface Flow {
  from: Place;
  to: Place;
  /** the syllabus name of the process */
  name: string;
}
/** What each step does. Air straight into an animal does not happen, so it has no flow. */
export const FLOWS: Record<Step, Flow | null> = {
  photosynthesis: { from: 'air', to: 'tree', name: 'Photosynthesis' },
  feeding: { from: 'tree', to: 'animal', name: 'Feeding' },
  'respire-tree': { from: 'tree', to: 'air', name: 'Respiration' },
  'respire-animal': { from: 'animal', to: 'air', name: 'Respiration' },
  'death-tree': { from: 'tree', to: 'litter', name: 'Death and waste' },
  'death-animal': { from: 'animal', to: 'litter', name: 'Death and waste' },
  decompose: { from: 'litter', to: 'air', name: 'Decomposition' },
  bury: { from: 'litter', to: 'buried', name: 'Burial' },
  burn: { from: 'tree', to: 'air', name: 'Combustion' },
  'air-animal': null,
  decay: { from: 'tree', to: 'air', name: 'Decomposition' },
  disturbed: { from: 'buried', to: 'air', name: 'Decomposition' },
};
/** what the table says when a step is made */
export const SAID: Record<Process, string> = {
  photosynthesis: 'Photosynthesis: the trees take in carbon dioxide from the air and use its carbon to make food.',
  feeding: 'Feeding: an animal eats leaves, and the carbon in them passes to the animal.',
  'respire-tree': 'Respiration: the trees release carbon dioxide to the air.',
  'respire-animal': 'Respiration: the animals release carbon dioxide to the air.',
  'death-tree': 'Death and waste: fallen leaves and dead wood carry their carbon onto the mud.',
  'death-animal': 'Death and waste: dead animals and their waste carry their carbon onto the mud.',
  decompose: 'Decomposition: decomposers feed on the dead matter and release carbon dioxide to the air by their respiration.',
  bury: 'Burial: in waterlogged mud with very little oxygen, decomposers work slowly, so this carbon stays stored in the mud.',
  burn: 'Combustion: burning wood releases its carbon to the air as carbon dioxide.',
  'air-animal': '',
};
export const NOT_BY_AIR = 'That step does not happen. Animals cannot take in carbon dioxide from the air to build their bodies: they get their carbon only by feeding.';
const EMPTY: Record<Place, string> = {
  air: 'There is no carbon dioxide left in the model’s air.',
  tree: 'There is no carbon in the trees to move.',
  animal: 'There is no carbon in the animals to move.',
  litter: 'There is no dead matter or waste lying on the mud. Work a “death and waste” handle first.',
  buried: 'There is no carbon buried in the mud.',
};
const CLEARED: Partial<Record<Process, string>> = {
  photosynthesis: 'The trees have been cleared, so nothing here takes carbon dioxide out of the air by photosynthesis.',
  feeding: 'The trees have been cleared: there are no leaves for the animals to feed on.',
  'respire-tree': 'Felled trees are dead and no longer respire. Their carbon returns to the air when they decay or are burnt.',
};

/** The steps of one model year, in order, built from the station's figures. */
export function yearPlan(cleared: boolean): Step[] {
  const many = (step: Step, n: number): Step[] => Array.from({ length: n }, () => step);
  if (cleared) return [...many('burn', CARBON.cleared.burnt), ...many('decay', CARBON.cleared.decayed), ...many('disturbed', CARBON.cleared.fromMud)];
  const s = CARBON.standing;
  return [...many('photosynthesis', s.photosynthesis), ...many('feeding', s.feeding), ...many('respire-animal', s.respiration), ...many('death-tree', s.death), ...many('decompose', s.decomposition), ...many('bury', s.buried)];
}
/** How one model year changes each store's count of balls. */
export function yearChange(cleared: boolean): Record<Store, number> {
  const change: Record<Store, number> = { air: 0, tree: 0, animal: 0, mud: 0 };
  for (const step of yearPlan(cleared)) {
    const f = FLOWS[step]!;
    change[storeOf(f.from)] -= 1;
    change[storeOf(f.to)] += 1;
  }
  return change;
}
/** Balls that go into the air in a model year, and balls that leave it. */
export function airInOut(cleared: boolean): { out: number; back: number } {
  const flows = yearPlan(cleared).map((s) => FLOWS[s]!);
  return { out: flows.filter((f) => f.from === 'air').length, back: flows.filter((f) => f.to === 'air').length };
}
/** Carbon a sink stores in a year: what it takes in less what it returns. */
export const netStored = (taken: number, returned: number[]): number => taken - returned.reduce((a, b) => a + b, 0);
/** A count's change, written with its sign. */
export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** the prediction: what the air's count does each year once the forest is cleared */
export type Guess = 'rises' | 'same' | 'falls';
export const GUESSES: Guess[] = ['rises', 'same', 'falls'];
export const GUESS_WORD: Record<Guess, string> = { rises: 'rises', same: 'stays the same', falls: 'falls' };

export interface Move {
  ball: number;
  from: Place;
  to: Place;
  by: Step;
}
export type Worked = { ok: true; move: Move } | { ok: false; reason: string };
export type Cranked = { ok: true; moves: Move[] } | { ok: false; reason: string };

/** where each ball starts */
export const START_PLACES: Place[] = [
  ...Array.from({ length: CARBON.start.air }, (): Place => 'air'),
  ...Array.from({ length: CARBON.start.tree }, (): Place => 'tree'),
  ...Array.from({ length: CARBON.start.animal }, (): Place => 'animal'),
  ...Array.from({ length: CARBON.start.mud }, (): Place => 'buried'),
];
/** how many balls the table holds */
export const BALLS = START_PLACES.length;

export class CarbonModel {
  /** where each ball is */
  balls: Place[] = [...START_PLACES];
  /** the ball that is followed, or null once the year crank is in use */
  marked: number | null = 0;
  /** the stores the marked ball has been through since it last left the air */
  trail: Store[] = ['air'];
  /** the different routes found, each as the stores passed through */
  routes: string[] = [];
  /** what happened to the marked ball on its last step: a new route, one already found, or buried */
  outcome: 'new' | 'repeat' | 'buried' | null = null;
  /** true while the tree block is off the table */
  cleared = false;
  /** true once the year crank is in use */
  yearMode = false;
  years = { standing: 0, cleared: 0 };
  /** the last model year run */
  last: { cleared: boolean; year: number; change: Record<Store, number> } | null = null;
  prediction: Guess | null = null;

  countAt(p: Place): number {
    return this.balls.filter((b) => b === p).length;
  }
  count(s: Store): number {
    return this.balls.filter((b) => storeOf(b) === s).length;
  }
  get total(): number {
    return this.balls.length;
  }
  get routesDone(): boolean {
    return this.routes.length >= CARBON.routes;
  }
  /** true when the prediction was that the air's count rises */
  get matched(): boolean {
    return this.prediction === 'rises';
  }
  get solved(): boolean {
    return this.routesDone && this.years.standing >= 1 && this.prediction !== null && this.years.cleared >= 1;
  }

  /** the ball a step would move: the marked one if it is there, otherwise the last one in that place */
  private pick(from: Place): number {
    if (this.marked !== null && this.balls[this.marked] === from) return this.marked;
    return this.balls.lastIndexOf(from);
  }
  private shift(by: Step): Move | null {
    const f = FLOWS[by];
    if (!f) return null;
    const ball = this.pick(f.from);
    if (ball < 0) return null;
    this.balls[ball] = f.to;
    return { ball, from: f.from, to: f.to, by };
  }

  /** Why a handle will not work now, or '' if it will. */
  whyNot(p: Process): string {
    const f = FLOWS[p];
    if (!f) return NOT_BY_AIR;
    if (this.cleared && CLEARED[p]) return CLEARED[p]!;
    return this.countAt(f.from) ? '' : EMPTY[f.from];
  }
  /** Work a handle: one ball makes that step. A step that does not happen, or has nothing to move, is refused with the reason. */
  work(p: Process): Worked {
    const reason = this.whyNot(p);
    if (reason) return { ok: false, reason };
    const move = this.shift(p)!;
    this.outcome = null;
    if (move.ball === this.marked) this.follow(move.to);
    return { ok: true, move };
  }
  private follow(to: Place): void {
    if (to === 'air') {
      const route = [...this.trail, 'air' as Store].map((s) => STORE_NAME[s]).join(' → ');
      if (this.trail[0] !== 'air') this.outcome = null;
      else if (this.routes.includes(route)) this.outcome = 'repeat';
      else {
        this.routes.push(route);
        this.outcome = 'new';
      }
      this.trail = ['air'];
    } else if (to === 'buried') {
      // buried carbon stays: the mark moves to a ball in the air, or failing that to any ball still in the cycle
      this.outcome = 'buried';
      const next = this.balls.indexOf('air') >= 0 ? this.balls.indexOf('air') : this.balls.findIndex((b) => b !== 'buried');
      this.marked = next >= 0 ? next : null;
      this.trail = this.marked === null ? ['air'] : [storeOf(this.balls[this.marked])];
    } else this.trail.push(storeOf(to));
  }

  /** Every ball back where it started. */
  private reset(): void {
    this.balls = [...START_PLACES];
  }
  whyNoCrank(): string {
    if (!this.routesDone) return 'First follow the marked ball round and back to the air by two different routes.';
    if (!this.yearMode) return '';
    const left = [...this.balls];
    for (const step of yearPlan(this.cleared)) {
      const f = FLOWS[step]!;
      const i = left.lastIndexOf(f.from);
      if (i < 0) return this.cleared ? 'All the carbon of the felled trees has gone to the air. Put the tree block back to start again.' : 'This small model has run out of balls for another year like this one. Lift the tree block off to go on.';
      left[i] = f.to;
    }
    return '';
  }
  /** One full turn of the year crank: a model year. The first turn puts every ball back at the start. */
  crank(): Cranked {
    const reason = this.whyNoCrank();
    if (reason) return { ok: false, reason };
    if (!this.yearMode) {
      this.reset();
      this.yearMode = true;
      this.marked = null;
      this.outcome = null;
    }
    const moves = yearPlan(this.cleared).map((step) => this.shift(step)!);
    const year = this.cleared ? ++this.years.cleared : ++this.years.standing;
    this.last = { cleared: this.cleared, year, change: yearChange(this.cleared) };
    return { ok: true, moves };
  }

  canPredict(): boolean {
    return this.years.standing >= 1 && !this.cleared && this.years.cleared === 0;
  }
  predict(g: Guess): boolean {
    if (!this.canPredict() || this.prediction === g) return false;
    this.prediction = g;
    return true;
  }
  cyclePrediction(): boolean {
    const i = this.prediction === null ? -1 : GUESSES.indexOf(this.prediction);
    return this.predict(GUESSES[(i + 1) % GUESSES.length]);
  }

  whyNoLift(): string {
    if (this.cleared) return '';
    if (!this.routesDone) return 'First follow the marked ball round and back to the air by two different routes.';
    if (this.years.standing < 1) return 'First turn the year crank to see a year with the forest standing.';
    if (this.prediction === null) return 'First turn the arrow: predict what will happen to the air’s count when the forest is cleared.';
    return '';
  }
  /** Lift the tree block off (the forest is cleared) or put it back. Either way every ball goes back to the start. */
  toggleForest(): boolean {
    if (this.whyNoLift()) return false;
    this.cleared = !this.cleared;
    this.reset();
    this.yearMode = true;
    this.marked = null;
    this.outcome = null;
    this.last = null;
    return true;
  }
}
