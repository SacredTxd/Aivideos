// Making sea water, testing an unknown solution and dosing calcium. Pure numbers and words, no 3D.
//
// SALT        concentration = mass ÷ volume. The density of the solution is taken to rise in a straight line from fresh
//             water (0.998 kg/dm³) to sea water (1.025 kg/dm³ at 35.9 g/dm³), which is close to the truth in this range.
// HYDROMETER  it floats when it pushes away its own mass of water, so it stands higher in a denser liquid.
// TESTS       the solution is calcium chloride. The words are those of the notes for qualitative analysis.
// CALCIUM     what is added is shared by the whole tank. The volume of the dose (a few dm³ in 2000) is left out.
import { AQUA_MINERALS as M } from '../../data/aqua/aqua-minerals';

/** grams of salts in 1 dm³ of sea water: 35 g in every kg, 1.025 kg in every dm³ */
export const SALTS_PER_DM3 = M.perKg * M.density;
/** grams of salts for the jug */
export const saltFor = (volume: number): number => SALTS_PER_DM3 * volume;
/** density in kg/dm³ of a solution of sea salt with this many g/dm³ */
export const densityOf = (gramsPerDm3: number): number => M.fresh + ((M.density - M.fresh) * gramsPerDm3) / SALTS_PER_DM3;
/** what the hydrometer shows: three decimal places */
export const shown = (density: number): string => density.toFixed(3);
/** how much higher the hydrometer stands than in water of density 1, in metres: its volume over the area of its stem is
 *  1.6 m (say 40 cm³ and 0.25 cm²) */
export const rise = (density: number): number => 1.6 * (1 - 1 / density);

/** grams of an ion in 1 dm³ of sea water */
export const inOneDm3 = (ion: keyof typeof M.ions): number => M.ions[ion] * M.density;
/** grams of calcium ions to bring a tank from one concentration to another */
export const massToAdd = (volume: number, from: number, to: number): number => (to - from) * volume;
/** dm³ of a solution with this many g/dm³ that hold a mass */
export const volumeOf = (mass: number, gramsPerDm3: number): number => mass / gramsPerDm3;

export type Reagent = 'naoh' | 'ammonia' | 'silver' | 'barium';
export const REAGENTS: readonly Reagent[] = ['naoh', 'ammonia', 'silver', 'barium'];
export interface Test {
  name: string;
  formula: string;
  /** the test is made in a tube with dilute nitric acid */
  acid: boolean;
  /** what is seen, and in short for the card */
  seen: string;
  card: [string, string];
  precipitate: boolean;
  means: string;
}
/** What the top-up solution (calcium chloride) does with each reagent. */
export const TESTS: Record<Reagent, Test> = {
  naoh: { name: 'aqueous sodium hydroxide', formula: 'NaOH', acid: false, seen: 'a white precipitate that does not dissolve in excess', card: ['white', 'precipitate'], precipitate: true, means: 'calcium ions may be there' },
  ammonia: { name: 'aqueous ammonia', formula: 'NH₃', acid: false, seen: 'no precipitate', card: ['no', 'precipitate'], precipitate: false, means: 'with the sodium hydroxide test this shows calcium ions, Ca²⁺' },
  silver: { name: 'aqueous silver nitrate', formula: 'AgNO₃', acid: true, seen: 'a white precipitate', card: ['white', 'precipitate'], precipitate: true, means: 'chloride ions, Cl⁻, are there' },
  barium: { name: 'aqueous barium nitrate', formula: 'Ba(NO₃)₂', acid: true, seen: 'no precipitate', card: ['no', 'precipitate'], precipitate: false, means: 'there are no sulfate ions' },
};
/** the four tubes all hold the top-up solution; the last two also hold dilute nitric acid */
export const TUBE_ACID: readonly boolean[] = [false, false, true, true];

export class AquaMineralsModel {
  /** grams of salts on the dish, and in the jug: lying at the bottom, and dissolved */
  dish = 0;
  solid = 0;
  dissolved = 0;
  /** the last reading of the hydrometer, or null */
  reading: string | null = null;
  /** the reagent that is in each tube, or null */
  readonly tubes: (Reagent | null)[] = [null, null, null, null];
  /** dm³ of the top-up solution pushed into the tank, and the part that has mixed in */
  dosed = 0;
  mixed = 0;

  addSalt(grams: number): void {
    // the balance shows 0.1 g
    this.dish = Math.min(M.most, Math.max(0, this.dish + grams));
  }
  emptyDish(): void {
    this.dish = 0;
  }
  tip(): boolean {
    if (this.dish < 0.05) return false;
    this.solid += this.dish;
    this.dish = 0;
    this.reading = null;
    return true;
  }
  /** Stir with this much vigour (1 is a good steady stir) for `dt` seconds. */
  stir(vigour: number, dt: number): void {
    if (!this.solid) return;
    const go = Math.min(this.solid, (this.solid * 1.1 + 4) * vigour * dt);
    this.solid -= go;
    this.dissolved += go;
    if (this.solid < 0.01) {
      this.dissolved += this.solid;
      this.solid = 0;
    }
    this.reading = null;
  }
  /** g/dm³ of salts in the jug */
  get concentration(): number {
    return this.dissolved / M.jug;
  }
  get density(): number {
    return densityOf(this.concentration);
  }
  float(): string {
    this.reading = shown(this.density);
    return this.reading;
  }
  /** too much salt cannot be taken out again */
  emptyJug(): void {
    this.solid = 0;
    this.dissolved = 0;
    this.reading = null;
  }
  get salted(): boolean {
    return this.reading === shown(M.density) && this.solid === 0;
  }

  /** Put a reagent into tube i: true if it was done, otherwise why not. */
  test(r: Reagent, i: number): true | 'used' | 'done' | 'acid' | 'plain' {
    if (this.tubes[i]) return 'used';
    if (this.tubes.includes(r)) return 'done';
    if (TESTS[r].acid !== TUBE_ACID[i]) return TESTS[r].acid ? 'acid' : 'plain';
    this.tubes[i] = r;
    return true;
  }
  /** the next test for the button, with a tube for it */
  get nextTest(): { r: Reagent; i: number } | null {
    const r = REAGENTS.find((k) => !this.tubes.includes(k));
    if (!r) return null;
    return { r, i: this.tubes.findIndex((t, i) => !t && TUBE_ACID[i] === TESTS[r].acid) };
  }
  get tested(): boolean {
    return this.tubes.every((t) => t !== null);
  }

  dose(volume: number): void {
    if (this.tested) this.dosed = Math.min(M.cylinder, this.dosed + volume);
  }
  /** Change part of the water of the tank and fill the cylinder: back to where it was. */
  undo(): void {
    this.dosed = 0;
    this.mixed = 0;
  }
  /** The dose spreads through the tank within a few seconds (speeded up). */
  update(dt: number): void {
    this.mixed += (this.dosed - this.mixed) * (1 - Math.exp(-1.8 * dt));
    if (Math.abs(this.dosed - this.mixed) < 0.004) this.mixed = this.dosed;
  }
  /** g/dm³ of calcium ions in the tank */
  get calcium(): number {
    return M.now + (this.mixed * M.stock) / M.tank;
  }
  get settled(): boolean {
    return this.mixed === this.dosed;
  }
  get dosedRight(): boolean {
    return this.settled && this.calcium.toFixed(2) === M.wanted.toFixed(2);
  }
  get solved(): boolean {
    return this.salted && this.tested && this.dosedRight;
  }
}
