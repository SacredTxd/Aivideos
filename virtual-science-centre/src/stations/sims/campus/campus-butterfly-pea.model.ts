// The indicator bench's chemistry. Pure numbers, no 3D, so the unit tests can check every figure.
//
// A MODEL, not a measurement. The pH of a glass is found from the charge balance of what is in it:
//   - tea brewed with tap water: water at pH 7 holding a little hydrogencarbonate (as tap water does), which
//     makes the pH fall step by step, not all at once, as acid is added;
//   - lime juice: treated as one weak acid, citric acid's first dissociation;
//   - sodium carbonate solution: the carbonate and hydrogencarbonate equilibria;
//   - nothing escapes: any carbon dioxide formed stays dissolved.
// The colours against pH are likewise a model of the real pigment (its colours shift gradually and depend on
// how strong the tea is): pink at pH 3 or below, purple at pH 4 to 5, blue at pH 6 to 8, green at pH 9 to 11.
// Because of all this the meter shows whole numbers, and the colour's name always goes with that number.
import { TEA } from '../../data/campus/campus-butterfly-pea';

export type Band = 'pink' | 'purple' | 'blue' | 'green' | 'yellow';

/** Average negative charge carried by each carbonate at hydrogen ion concentration h: 0 for carbonic acid, 1 for hydrogencarbonate, 2 for carbonate. */
const carbonateCharge = (h: number): number => {
  const { carbonicKa1: k1, carbonicKa2: k2 } = TEA;
  return (k1 * h + 2 * k1 * k2) / (h * h + k1 * h + k1 * k2);
};

/** pH of a glass of tea after `drops` of lime juice and `squirts` of sodium carbonate solution. */
export function pHOf(drops: number, squirts: number): number {
  const litres = (TEA.glassVolume + drops * TEA.dropVolume + squirts * TEA.squirtVolume) / 1000;
  // moles of each thing in the glass
  const tap = (TEA.tapCarbonate * TEA.glassVolume) / 1000;
  const tapSodium = tap * carbonateCharge(1e-7); // the positive ions that go with the hydrogencarbonate at pH 7
  const added = (TEA.carbonate * squirts * TEA.squirtVolume) / 1000;
  const acid = (TEA.limeAcid * drops * TEA.dropVolume) / 1000 / litres;
  const carbonate = (tap + added) / litres;
  const sodium = (tapSodium + 2 * added) / litres;
  // positive charge minus negative charge; it rises with h, so the pH where it is zero is found by halving
  const balance = (h: number): number => sodium + h - TEA.kw / h - (acid * TEA.limeKa) / (TEA.limeKa + h) - carbonate * carbonateCharge(h);
  let lo = 0;
  let hi = 14;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (balance(10 ** -mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** What the pH meter shows: a whole number. */
export const meterReading = (pH: number): number => Math.round(pH);

/** The colour's name for a pH, taken from the whole number the meter shows. */
export function bandOf(pH: number): Band {
  const shown = meterReading(pH);
  if (shown <= 3) return 'pink';
  if (shown <= 5) return 'purple';
  if (shown <= 8) return 'blue';
  if (shown <= 11) return 'green';
  return 'yellow';
}

export const BAND_NAMES: Record<Band, string> = { pink: 'Pink', purple: 'Purple', blue: 'Blue', green: 'Green', yellow: 'Yellow' };

/** Colours of the tea, as [red, green, blue] from 0 to 1. */
export const BAND_COLOURS: Record<Band, [number, number, number]> = {
  pink: [0.91, 0.26, 0.52],
  purple: [0.5, 0.23, 0.74],
  blue: [0.15, 0.31, 0.8],
  green: [0.16, 0.6, 0.38],
  yellow: [0.62, 0.68, 0.2],
};

const EDGES: { at: number; half: number; below: Band; above: Band }[] = [
  { at: 3.5, half: 0.05, below: 'pink', above: 'purple' },
  { at: 5.5, half: 0.25, below: 'purple', above: 'blue' },
  { at: 8.5, half: 0.3, below: 'blue', above: 'green' },
  { at: 11.5, half: 0.3, below: 'green', above: 'yellow' },
];

/** The tea's colour at a pH: steady inside each band, with a short blend where one band meets the next. */
export function colourOf(pH: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  let a: Band = 'pink';
  let b: Band = 'pink';
  let t = 0;
  for (const e of EDGES) {
    if (pH >= e.at + e.half) {
      a = b = e.above;
      continue;
    }
    if (pH > e.at - e.half) {
      a = e.below;
      b = e.above;
      const x = (pH - (e.at - e.half)) / (2 * e.half);
      t = x * x * (3 - 2 * x);
    }
    break;
  }
  const ca = BAND_COLOURS[a];
  const cb = BAND_COLOURS[b];
  for (let i = 0; i < 3; i++) out[i] = ca[i] + (cb[i] - ca[i]) * t;
  return out;
}

export interface Glass {
  poured: boolean;
  drops: number;
  squirts: number;
}

/** The four colours the station asks for. */
export const WANTED: Band[] = ['blue', 'purple', 'pink', 'green'];

export class TeaModel {
  /** flowers dropped into the jug */
  picked = 0;
  /** 0 (clear hot water) to 1 (blue tea ready to pour) */
  strength = 0;
  glasses: Glass[] = Array.from({ length: TEA.glasses }, () => ({ poured: false, drops: 0, squirts: 0 }));
  /** the glass the pH probe stands in */
  probe = 0;

  get brewed(): boolean {
    return this.strength >= 1;
  }

  canPick(): boolean {
    return this.picked < TEA.flowers;
  }

  pick(): boolean {
    if (!this.canPick()) return false;
    this.picked += 1;
    return true;
  }

  /** Fresh tea into a glass: fills it if empty, or replaces what was in it. */
  pour(i: number): boolean {
    const g = this.glasses[i];
    if (!g || !this.brewed) return false;
    g.poured = true;
    g.drops = 0;
    g.squirts = 0;
    this.probe = i;
    return true;
  }

  /** The button's pour: the first empty glass, or fresh tea in the glass with the probe once all are full. */
  pourNext(): number {
    const empty = this.glasses.findIndex((g) => !g.poured);
    const i = empty >= 0 ? empty : this.probe;
    return this.pour(i) ? i : -1;
  }

  canDose(i: number, what: 'lime' | 'carbonate'): boolean {
    const g = this.glasses[i];
    return !!g && g.poured && (what === 'lime' ? g.drops < TEA.maxDrops : g.squirts < TEA.maxSquirts);
  }

  /** One drop of lime juice into a glass. */
  addLime(i: number): boolean {
    if (!this.canDose(i, 'lime')) return false;
    this.glasses[i].drops += 1;
    this.probe = i;
    return true;
  }

  /** One squirt of sodium carbonate solution into a glass. */
  addCarbonate(i: number): boolean {
    if (!this.canDose(i, 'carbonate')) return false;
    this.glasses[i].squirts += 1;
    this.probe = i;
    return true;
  }

  moveProbe(i: number): boolean {
    if (!this.glasses[i]?.poured) return false;
    this.probe = i;
    return true;
  }

  /** The probe to the next glass that has tea in it. */
  nextGlass(): boolean {
    for (let k = 1; k <= TEA.glasses; k++) {
      const i = (this.probe + k) % TEA.glasses;
      if (this.glasses[i].poured) return this.moveProbe(i);
    }
    return false;
  }

  pH(i: number): number {
    const g = this.glasses[i];
    return pHOf(g.drops, g.squirts);
  }

  band(i: number): Band | null {
    return this.glasses[i].poured ? bandOf(this.pH(i)) : null;
  }

  /** The wanted colours that are on the bench now, in the order the station names them. */
  made(): Band[] {
    const have = new Set(this.glasses.map((_, i) => this.band(i)));
    return WANTED.filter((b) => have.has(b));
  }

  get solved(): boolean {
    return this.made().length === WANTED.length;
  }

  /** The flowers steep: the water turns blue over a few seconds once enough are in. */
  step(dt: number): void {
    const target = Math.min(1, this.picked / TEA.flowersNeeded);
    if (this.strength < target) this.strength = Math.min(target, this.strength + dt / 2.4);
  }
}
