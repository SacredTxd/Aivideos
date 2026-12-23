// The filter column: which layers stay in place, how clear the filtrate is, what chlorine does and what
// happens to dissolved salt. Pure logic and numbers, no 3D, so the unit tests can check every figure.
//
// A MODEL, and a simple one:
//   layers     the column has a grid at the bottom with holes that hold gravel but not sand. A layer stays in
//              place only if it rests on what can hold its grains: gravel on the grid, coarse sand on gravel,
//              fine sand on coarse sand. Any other layer washes through the gaps beneath it when water is
//              poured in. (A real filter bed is graded in the same way, with more grades of gravel.)
//   clearness  the filtrate is as clear as the finest layer it has passed through can make it (figures in the
//              station's data file; model values).
//   microbes   filtering does not make the water safe: harmful microorganisms pass through. Chlorine kills them.
//   salt       dissolved salt passes through every filter unchanged.
import { FILTER } from '../../data/mangrove/mangrove-filter';

export type Layer = 'gravel' | 'coarse' | 'fine';
export const LAYERS: Layer[] = ['gravel', 'coarse', 'fine'];
export const LAYER_NAME: Record<Layer, string> = { gravel: 'Gravel', coarse: 'Coarse sand', fine: 'Fine sand' };
const IN_WORDS: Record<Layer, string> = { gravel: 'gravel', coarse: 'coarse sand', fine: 'fine sand' };
export type Water = 'muddy' | 'salty';
export const WATER_NAME: Record<Water, string> = { muddy: 'Muddy water', salty: 'Salty water' };

/** What each layer must rest on to stay in place; null is the grid at the bottom of the column. */
export const RESTS_ON: Record<Layer, Layer | null> = { gravel: null, coarse: 'gravel', fine: 'coarse' };

export interface Lost {
  layer: Layer;
  /** what it was resting on; null is the grid */
  on: Layer | null;
}
/** Sort a stack (bottom first) into the layers that stay in place when water runs through and those that wash away. */
export function settle(stack: Layer[]): { kept: Layer[]; lost: Lost[] } {
  const kept: Layer[] = [];
  const lost: Lost[] = [];
  for (const layer of stack) {
    const on = kept.length ? kept[kept.length - 1] : null;
    if (RESTS_ON[layer] === on) kept.push(layer);
    else lost.push({ layer, on });
  }
  return { kept, lost };
}
/** Why a layer washed away. */
export function whyLost(l: Lost): string {
  const name = LAYER_NAME[l.layer];
  if (l.on === null) return `${name} lay on the grid at the bottom of the column. Its grains are smaller than the holes in the grid, so it washed through.`;
  return `${name} lay on the ${IN_WORDS[l.on]}. Its grains are smaller than the gaps in the ${IN_WORDS[l.on]}, so it washed down through them.`;
}

/** the finest layer in a filter, or null if there is none */
export const finest = (kept: Layer[]): Layer | null => (kept.includes('fine') ? 'fine' : kept.includes('coarse') ? 'coarse' : kept.includes('gravel') ? 'gravel' : null);
/** The clearness of the filtrate, in % of light passing through, when a water runs through the layers that stayed in place. */
export function clearnessOf(water: Water, kept: Layer[]): number {
  if (water === 'salty') return FILTER.saltyClearness;
  const f = finest(kept);
  return f ? FILTER.clearness[f] : FILTER.clearness.muddy;
}
export const isClear = (clearness: number): boolean => clearness >= FILTER.clearAt;
export const clearWord = (clearness: number): string => (isClear(clearness) ? 'clear' : clearness >= 50 ? 'cloudy' : clearness >= 15 ? 'very cloudy' : 'muddy');
/** Dissolved salt in the filtrate, in g/dm³: filtration does not remove dissolved substances. */
export const saltOf = (water: Water): number => (water === 'salty' ? FILTER.salt : 0);
/** What a filter leaves in muddy water, for the bench's hint. */
export function whyCloudy(kept: Layer[]): string {
  const f = finest(kept);
  if (f === null) return 'With no layer in the column the muddy water runs straight through.';
  if (f === 'gravel') return 'Gravel alone stops only the biggest bits: the mud passes through the gaps between its pieces.';
  if (f === 'coarse') return 'The gaps between grains of coarse sand still let the smallest mud particles through.';
  return 'The gaps between grains of fine sand are too small for the mud particles: they stay behind as the residue.';
}

export interface Filtrate {
  water: Water;
  /** the layers it passed through, bottom first */
  through: Layer[];
  /** % of light passing through */
  clearness: number;
  /** dissolved salt, g/dm³ */
  salt: number;
  /** true while harmful microorganisms are alive in it (looked for in the filtrate of muddy water only) */
  microbes: boolean;
  chlorinated: boolean;
}

export class FilterModel {
  /** the layers in the column, bottom first */
  stack: Layer[] = [];
  /** true while mud from a run sits in the filter */
  residue = false;
  /** a jug of water on its way through: how far it has got (0 to 1), and what became of the layers */
  pouring: { water: Water; t: number; before: Layer[]; kept: Layer[]; lost: Lost[] } | null = null;
  /** what is in the beaker under the column */
  filtrate: Filtrate | null = null;
  /** the layers that washed away in the last run */
  lost: Lost[] = [];
  /** the probe's reading of this filtrate in g/dm³, once it has been dipped */
  probed: number | null = null;
  clearDone = false;
  safeDone = false;
  saltDone = false;

  has(l: Layer): boolean {
    return this.stack.includes(l);
  }

  /** what a layer's button would do now: lower it in, lift it out (the top layer only), or nothing */
  step(l: Layer): 'lower' | 'lift' | null {
    if (this.pouring) return null;
    if (!this.has(l)) return 'lower';
    return this.stack[this.stack.length - 1] === l ? 'lift' : null;
  }

  lower(l: Layer): boolean {
    if (this.step(l) !== 'lower') return false;
    this.stack.push(l);
    return true;
  }

  /** Lift the top layer out, with any mud lying on it. */
  lift(l: Layer): boolean {
    if (this.step(l) !== 'lift') return false;
    this.stack.pop();
    this.residue = false;
    return true;
  }

  get full(): boolean {
    return this.stack.length === 3 && settle(this.stack).lost.length === 0;
  }

  /** Pour a jug into the column. The beaker under the column is emptied first. */
  pour(water: Water): boolean {
    if (this.pouring) return false;
    const before = [...this.stack];
    const { kept, lost } = settle(before);
    this.pouring = { water, t: 0, before, kept, lost };
    this.stack = [...kept];
    this.lost = lost;
    this.filtrate = null;
    this.probed = null;
    return true;
  }

  /** Let the water run for some seconds. Returns true at the moment the run ends. */
  run(seconds: number): boolean {
    const p = this.pouring;
    if (!p) return false;
    p.t = Math.min(1, p.t + seconds / FILTER.pourSeconds);
    if (p.t < 1) return false;
    const clearness = clearnessOf(p.water, p.kept);
    this.filtrate = { water: p.water, through: [...p.kept], clearness, salt: saltOf(p.water), microbes: p.water === 'muddy', chlorinated: false };
    if (p.water === 'muddy' && p.kept.length) this.residue = true;
    if (p.water === 'muddy' && isClear(clearness)) this.clearDone = true;
    this.pouring = null;
    return true;
  }

  /** Chlorine goes into filtered water that is already clear. */
  canChlorinate(): boolean {
    const f = this.filtrate;
    return !!f && f.water === 'muddy' && isClear(f.clearness) && !f.chlorinated;
  }

  chlorinate(): boolean {
    if (!this.canChlorinate() || !this.filtrate) return false;
    this.filtrate.chlorinated = true;
    this.filtrate.microbes = false;
    this.safeDone = true;
    return true;
  }

  canProbe(): boolean {
    return this.filtrate !== null && this.probed === null;
  }

  /** Dip the probe in the filtrate and read the dissolved salt. */
  probe(): boolean {
    const f = this.filtrate;
    if (!f || !this.canProbe()) return false;
    this.probed = f.salt;
    if (f.water === 'salty' && f.through.length === 3) this.saltDone = true;
    return true;
  }

  /** Muddy water made clear, the clear water made safe, and salty water found to be as salty after the filter. */
  get solved(): boolean {
    return this.clearDone && this.safeDone && this.saltDone;
  }
}
