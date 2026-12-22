// Deep sea food chain: which tile stands in which space of the board, whether a chain is right, and the
// energy pyramid's figures. Pure numbers, no 3D, so the unit tests can check everything the station shows.
import { FOOD } from '../../data/ocean/ocean-food-chain';

export type Organism = keyof typeof FOOD.organisms;
export type ChainId = 'deep' | 'vent';

export const CHAINS: Record<ChainId, readonly Organism[]> = { deep: FOOD.deep, vent: FOOD.vent };
export const TRAY: readonly Organism[] = FOOD.tray;
export const NAMES = Object.fromEntries(Object.entries(FOOD.organisms).map(([id, o]) => [id, o.name])) as Record<Organism, string>;

/** Which chain a tile belongs to. */
export const chainOf = (o: Organism): ChainId => ((FOOD.deep as readonly Organism[]).includes(o) ? 'deep' : 'vent');

/** Units of energy at a level of the pyramid: level 0 is the producers. An illustration: a tenth is passed on at each step. */
export const energyAt = (level: number): number => Math.round(FOOD.energy.start * Math.pow(FOOD.energy.passedOn, level) * 1000) / 1000;

/** Units of energy lost between a level and the next one up. */
export const lostAfter = (level: number): number => energyAt(level) - energyAt(level + 1);

/** A whole number as the board prints it: five figures and more have their thousands spaced (10 000), four do not (1000). */
export const spaced = (n: number): string => (Math.round(n) < 10000 ? `${Math.round(n)}` : Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' '));

/** The pyramid's levels for a chain, from the producers up: the organism and its units of energy. */
export const pyramid = (chain: ChainId): { organism: Organism; energy: number }[] => FOOD.levels[chain].map((organism, level) => ({ organism, energy: energyAt(level) }));

export type CheckResult = 'right' | 'wrong';

/** The board: the student fills the spaces of the deep sea chain, then those of the vent chain. */
export class FoodChainModel {
  /** 0 = build the chain from the surface to the sea floor, 1 = build the vent chain, 2 = done */
  step: 0 | 1 | 2 = 0;
  readonly placed: Record<ChainId, (Organism | null)[]> = { deep: FOOD.deep.map(() => null), vent: FOOD.vent.map(() => null) };
  message = '';
  /** the tiles the last check sent back to the ledge */
  sentBack: Organism[] = [];

  get solved(): boolean {
    return this.step === 2;
  }
  /** the chain being built now, or null once both are done */
  get chain(): ChainId | null {
    return this.step === 0 ? 'deep' : this.step === 1 ? 'vent' : null;
  }
  /** true once a chain has been checked and found right */
  right(chain: ChainId): boolean {
    return chain === 'deep' ? this.step > 0 : this.step > 1;
  }
  /** true for a tile that can be handled now */
  usable(o: Organism): boolean {
    return this.chain === chainOf(o);
  }
  /** the space a tile stands in on its own chain's row, or -1 while it lies on the ledge */
  slotOf(o: Organism): number {
    return this.placed[chainOf(o)].indexOf(o);
  }
  /** true when every space of the present chain holds a tile */
  get full(): boolean {
    return this.chain !== null && this.placed[this.chain].every((o) => o !== null);
  }
  /** the usable tiles still on the ledge, in the order they lie there */
  get waiting(): Organism[] {
    return TRAY.filter((o) => this.usable(o) && this.slotOf(o) < 0);
  }

  /** Set a tile in a space of its row (the first empty one if none is named). Returns the space, or -1 if it cannot go there. */
  place(o: Organism, slot?: number): number {
    if (!this.usable(o)) return -1;
    const row = this.placed[chainOf(o)];
    const at = slot ?? row.indexOf(null);
    if (at < 0 || at >= row.length || (row[at] !== null && row[at] !== o)) return -1;
    const from = row.indexOf(o);
    if (from >= 0) row[from] = null;
    row[at] = o;
    return at;
  }

  /** Put a tile back on the ledge. */
  takeBack(o: Organism): void {
    if (!this.usable(o)) return;
    const row = this.placed[chainOf(o)];
    const from = row.indexOf(o);
    if (from >= 0) row[from] = null;
  }

  /** Check a full row. Tiles in the wrong space go back to the ledge. */
  check(): CheckResult | null {
    const chain = this.chain;
    if (chain === null || !this.full) return null;
    const row = this.placed[chain];
    const want = CHAINS[chain];
    const wrong = row.map((o, i) => (o === want[i] ? -1 : i)).filter((i) => i >= 0);
    if (wrong.length === 0) {
      this.sentBack = [];
      if (chain === 'deep') {
        this.step = 1;
        this.message = 'Right. Energy is lost at every arrow: see the pyramid. Now build the chain at a hot vent.';
      } else {
        this.step = 2;
        this.message = 'Right: vent bacteria make food using chemicals instead of light. Energy is still lost at each step.';
      }
      return 'right';
    }
    const first = wrong[0];
    const tile = row[first]!;
    // slots before the first wrong one are right, so the question can name the tile that stands there
    if (first === 0) this.message = chain === 'deep' ? `${NAMES[tile]} cannot come first. A food chain starts with a producer, which makes its own food.` : `${NAMES[tile]} cannot come first. Start with what makes food from the vent's chemicals.`;
    else this.message = `Not quite. Where does the energy in the ${NAMES[want[first - 1]].toLowerCase()} go next? Read the tiles.`;
    this.sentBack = wrong.map((i) => row[i]!);
    for (const i of wrong) row[i] = null;
    return 'wrong';
  }
}
