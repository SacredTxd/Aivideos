// The science of the Fuel tanks station. Pure numbers, no 3D, so the unit tests can check every figure.
//
// Part 1, the molecules: 2H₂ + O₂ → 2H₂O. The bench holds two H₂ models and one O₂ model, so each bond on the
// bench stands for one mole of bonds in the equation as written. Breaking a bond takes in its bond energy and
// making a bond gives out its bond energy:
//   taken in    2 × 436 (H–H) + 496 (O=O) = 1368 kJ
//   given out   4 × 463 (O–H)             = 1852 kJ
//   overall     1852 − 1368 = 484 kJ given out for every 2 mol of water made (as a gas): exothermic.
// The energy level is counted from the reactants: it goes up when a bond is broken and down when one is made,
// and ends 484 kJ below where it started in whatever order the bonds are handled.
//
// Part 2, the cylinder: a fixed mass of hydrogen under a piston. The piston rests on the gas with the
// atmosphere above it, so with no push the gas is at 100 kPa.
// - Pushing the piston raises the pressure, at most to 5 times atmospheric, and the volume of the gas falls
//   in proportion (the temperature stays the same): one-fifth of the volume at the hardest push.
// - Turning the chiller cools the gas from 27 °C to −253 °C. At a steady pressure the volume of a gas is
//   proportional to its temperature counted from absolute zero (°C + 273): at −253 °C, 20 ÷ 300 = 1/15.
// - At −253 °C, its boiling point at atmospheric pressure, the hydrogen condenses. The liquid takes up about
//   800 times less room than the gas did at ordinary temperature and pressure (the densities are in the data
//   file: 788 times against the gas at 0 °C, 845 times against the gas at 20 °C; for oxygen 798 and 857).
//   A liquid can hardly be squeezed, so pushing the piston no longer changes the volume.
// Left out: under a hard push hydrogen would condense a few degrees sooner. Here it condenses only at −253 °C.
import { FUEL } from '../../data/rocket/rocket-fuel-tanks';

export type BondKind = 'HH' | 'OO' | 'OH';

export interface Bond {
  /** the two atoms it joins: 0 to 3 are the hydrogen atoms, 4 and 5 the oxygen atoms */
  a: number;
  b: number;
  kind: BondKind;
}

export interface Step {
  kind: BondKind;
  /** true for a bond made (energy given out), false for a bond broken (energy taken in) */
  made: boolean;
  /** the bond energy, in kJ */
  energy: number;
  /** the energy level after this step, in kJ, counted from the reactants */
  level: number;
}

/** Atoms 0 to 3 are hydrogen, 4 and 5 are oxygen. */
export const isOxygen = (atom: number): boolean => atom >= 4;

/** Energy taken in to break every bond in 2 mol of H₂ and 1 mol of O₂, in kJ. */
export const takenIn = (): number => 2 * FUEL.bond.HH + FUEL.bond.OO;
/** Energy given out when the four moles of O–H bonds in 2 mol of H₂O are made, in kJ. */
export const givenOut = (): number => 4 * FUEL.bond.OH;
/** Energy given out overall by 2H₂ + O₂ → 2H₂O, in kJ. */
export const overall = (): number => givenOut() - takenIn();

export class BondModel {
  bonds: Bond[] = [
    { a: 0, b: 1, kind: 'HH' },
    { a: 2, b: 3, kind: 'HH' },
    { a: 4, b: 5, kind: 'OO' },
  ];
  /** every bond broken or made so far, in order */
  steps: Step[] = [];
  /** energy taken in and given out so far, in kJ */
  takenIn = 0;
  givenOut = 0;

  /** The energy level now, in kJ, counted from the reactants. */
  get level(): number {
    return this.takenIn - this.givenOut;
  }

  /** The bond an atom has in a molecule that has not reacted yet (H–H or O=O), if any. */
  oldBond(atom: number): Bond | null {
    return this.bonds.find((x) => x.kind !== 'OH' && (x.a === atom || x.b === atom)) ?? null;
  }

  /** true if the atom has no bond at all */
  free(atom: number): boolean {
    return !this.bonds.some((x) => x.a === atom || x.b === atom);
  }

  /** How many hydrogen atoms are bonded to an oxygen atom. */
  hydrogensOn(oxygen: number): number {
    return this.bonds.filter((x) => x.kind === 'OH' && x.b === oxygen).length;
  }

  /** Break an H–H or O=O bond. Energy is taken in. */
  breakBond(bond: Bond): boolean {
    const i = this.bonds.indexOf(bond);
    if (i < 0 || bond.kind === 'OH') return false;
    this.bonds.splice(i, 1);
    this.takenIn += FUEL.bond[bond.kind];
    this.steps.push({ kind: bond.kind, made: false, energy: FUEL.bond[bond.kind], level: this.level });
    return true;
  }

  /** A free hydrogen atom can bond to an oxygen atom that has left its O=O bond and holds fewer than two hydrogens. */
  canMake(hydrogen: number, oxygen: number): boolean {
    return !isOxygen(hydrogen) && isOxygen(oxygen) && this.free(hydrogen) && !this.oldBond(oxygen) && this.hydrogensOn(oxygen) < 2;
  }

  /** Make an O–H bond. Energy is given out. */
  makeBond(hydrogen: number, oxygen: number): boolean {
    if (!this.canMake(hydrogen, oxygen)) return false;
    this.bonds.push({ a: hydrogen, b: oxygen, kind: 'OH' });
    this.givenOut += FUEL.bond.OH;
    this.steps.push({ kind: 'OH', made: true, energy: FUEL.bond.OH, level: this.level });
    return true;
  }

  /** The next bond the "Break a bond" button breaks, if any is left. */
  nextBreak(): Bond | null {
    return this.bonds.find((x) => x.kind !== 'OH') ?? null;
  }

  /** The next pair the "Make a bond" button joins: a free hydrogen and an oxygen with room, filling one water at a time. */
  nextMake(): [number, number] | null {
    const oxygens = [4, 5].filter((o) => !this.oldBond(o) && this.hydrogensOn(o) < 2).sort((p, q) => this.hydrogensOn(q) - this.hydrogensOn(p));
    const hydrogen = [0, 1, 2, 3].find((h) => this.free(h));
    return oxygens.length && hydrogen !== undefined ? [hydrogen, oxygens[0]] : null;
  }

  /** true once both water molecules are made */
  get done(): boolean {
    return this.bonds.length === 4 && this.bonds.every((x) => x.kind === 'OH');
  }
}

/** Temperature counted from absolute zero, in kelvin. */
export const kelvin = (celsius: number): number => celsius + 273;

/** Temperature of the hydrogen, in °C, for how far the chiller has been turned: 0 not at all, 1 all the way. */
export const temperature = (chill: number): number => FUEL.room + (FUEL.boiling - FUEL.room) * Math.max(0, Math.min(1, chill));

/** Pressure of the gas, in kPa, for how hard the piston is pushed: 0 not at all, 1 as hard as a visitor can. */
export const pressure = (push: number): number => FUEL.atmosphere * (1 + (FUEL.maxSqueeze - 1) * Math.max(0, Math.min(1, push)));

/** Volume of the gas as a fraction of its volume at room temperature and atmospheric pressure. */
export const gasVolume = (celsius: number, kPa: number): number => (kelvin(celsius) / kelvin(FUEL.room)) * (FUEL.atmosphere / kPa);

/** How many times less room a liquid takes up than the same mass of its gas: the ratio of their densities. */
export const timesSmaller = (gasDensity: number, liquidDensity: number): number => liquidDensity / gasDensity;

export class TankModel {
  /** how far the chiller has been turned: 0 not at all, 1 all the way */
  chill = 0;
  /** how hard the piston is pushed: 0 not at all, 1 as hard as a visitor can */
  push = 0;
  /** true once the gas has been squeezed as far as a push can */
  squeezed = false;
  /** true once the hydrogen has been made a liquid */
  liquefied = false;

  /** Turn the chiller's wheel: positive turns cool, negative turns warm. */
  turn(turns: number): void {
    this.chill = Math.max(0, Math.min(1, this.chill + turns / FUEL.chillTurns));
    if (this.liquid) this.liquefied = true;
  }

  /** Push the piston: 0 not at all, 1 as hard as a visitor can. */
  setPush(push: number): void {
    this.push = Math.max(0, Math.min(1, push));
    if (!this.liquid && this.push >= 0.98) this.squeezed = true;
  }

  get temperature(): number {
    return temperature(this.chill);
  }

  /** At its boiling point the hydrogen is a liquid. */
  get liquid(): boolean {
    return this.temperature <= FUEL.boiling + 1e-6;
  }

  get pressure(): number {
    return pressure(this.push);
  }

  /** Volume of the hydrogen as a fraction of its volume as a gas at room temperature and atmospheric pressure. */
  get volume(): number {
    return this.liquid ? 1 / FUEL.factor : gasVolume(this.temperature, this.pressure);
  }

  /** Volume the gas would have with no push on the piston. */
  get unpushed(): number {
    return this.liquid ? 1 / FUEL.factor : gasVolume(this.temperature, FUEL.atmosphere);
  }

  /** How fast the particles are drawn moving, against their speed at room temperature: the square root of the temperature in kelvin. */
  get speed(): number {
    return Math.sqrt(kelvin(this.temperature) / kelvin(FUEL.room));
  }
}

/** The station is done when the water is made, the gas has been squeezed and the hydrogen has been made a liquid. */
export const solved = (bonds: BondModel, tank: TankModel): boolean => bonds.done && tank.squeezed && tank.liquefied;
