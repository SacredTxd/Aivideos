// The filter column and the living filter: what stays in the column, what the water is like at each tap, and what the
// bacteria do. Pure logic and numbers, no 3D, so the unit tests can check every figure.
//
// A MODEL, and a simple one:
//   packing    the plate at the bottom has holes that hold gravel (graded: 20 mm at the bottom to 2 mm at the top, so
//              that sand of 0.5 mm stays on it) but not sand or carbon: anything below the gravel is washed out. The new
//              filter is first washed with water that flows upwards, as a real one is. The grains lift and settle again,
//              and sand (density about 2.6 g/cm³) sinks faster than the wet carbon (much less dense), so the sand always
//              ends up below the carbon.
//   bits       only sand takes out all the insoluble bits; carbon alone, with its coarser grains, takes out some.
//   tint       only activated carbon takes out the dissolved coloured substances (it adsorbs them).
//   ammonia    passes through all three layers unchanged.
//   bacteria   ammonia → nitrite → nitrate, one after the other, each at a rate in proportion to what is there, and
//              only with a surface to live on and air. Every nitrogen atom is kept count of, so nothing is lost.
import { AQUA_FILTER as F } from '../../data/aqua/aqua-filter';

export type Medium = 'gravel' | 'sand' | 'carbon';
export const MEDIA: readonly Medium[] = ['gravel', 'sand', 'carbon'];
export const MEDIUM_NAME: Record<Medium, string> = { gravel: 'Gravel', sand: 'Sand', carbon: 'Carbon' };

/** What the first wash does to the layers (listed from the bottom): which stay, in which order, and which are lost. */
export function settle(stack: readonly Medium[]): { kept: Medium[]; lost: Medium[]; turned: boolean } {
  const at = stack.indexOf('gravel');
  if (at < 0) return { kept: [], lost: [...stack], turned: false };
  const above = stack.slice(at + 1);
  const kept: Medium[] = ['gravel', ...(['sand', 'carbon'] as const).filter((m) => above.includes(m))];
  return { kept, lost: stack.slice(0, at), turned: above[0] === 'carbon' && above[1] === 'sand' };
}

export type Bits = 'cloudy' | 'a little cloudy' | 'clear';
export interface Look {
  bits: Bits;
  /** yellow with dissolved coloured substances, or not */
  yellow: boolean;
}
export const RAW: Look = { bits: 'cloudy', yellow: true };
/** What water looks like once it has run through the layers that stayed. */
export const after = (kept: readonly Medium[]): Look => ({ bits: kept.includes('sand') ? 'clear' : kept.includes('carbon') ? 'a little cloudy' : 'cloudy', yellow: !kept.includes('carbon') });
export const lookWords = (l: Look): string => `${l.bits}, ${l.yellow ? 'yellow' : 'colourless'}`;
export const isClean = (l: Look): boolean => l.bits === 'clear' && !l.yellow;

/** Amounts of dissolved nitrogen compounds, in mol/dm³. */
export interface Nitrogen {
  ammonia: number;
  nitrite: number;
  nitrate: number;
}
export const start = (): Nitrogen => ({ ammonia: F.ammonia, nitrite: 0, nitrate: 0 });
/** One step of the bacteria's work. The sum of the three never changes. */
export function nitrify(n: Nitrogen, dt: number): Nitrogen {
  const a = n.ammonia * (1 - Math.exp(-F.rate.ammonia * dt));
  const b = n.nitrite * (1 - Math.exp(-F.rate.nitrite * dt));
  return { ammonia: n.ammonia - a, nitrite: n.nitrite + a - b, nitrate: n.nitrate + b };
}
/** in mg/dm³ */
export const mg = (n: Nitrogen, what: keyof Nitrogen): number => n[what] * F.molar[what] * 1000;
/** as a test shows it, with one decimal place */
export const reading = (n: Nitrogen, what: keyof Nitrogen): string => {
  const v = mg(n, what);
  return (v < F.shown ? 0 : v).toFixed(1);
};
export const isSafe = (n: Nitrogen): boolean => mg(n, 'ammonia') < F.shown && mg(n, 'nitrite') < F.shown;

/** The mass of nitrate ions, in g, that so many grams of ammonia give: one ion for each molecule. */
export const nitrateFrom = (ammonia: number): number => (ammonia / F.molar.ammonia) * F.molar.nitrate;

export type Tap = 'tank' | 'filter' | 'living';
export const TAPS: readonly Tap[] = ['tank', 'filter', 'living'];
export interface Sample {
  look: Look;
  n: Nitrogen;
}

export class AquaFilterModel {
  /** the layers in the column, from the bottom */
  stack: Medium[] = [];
  /** the layer being tipped in now, and how much of it is in (0 to 1) */
  pouring: { medium: Medium; t: number } | null = null;
  /** 0 shut, 1 fully open */
  valve = 0;
  /** none: no water; wash: water flows up; run: water flows down; seconds since the phase began */
  phase: 'none' | 'wash' | 'run' = 'none';
  since = 0;
  /** the last wash: what it did */
  washed: ReturnType<typeof settle> | null = null;
  basket = false;
  air = false;
  n: Nitrogen = start();
  readonly samples: Record<Tap, Sample | null> = { tank: null, filter: null, living: null };

  has(m: Medium): boolean {
    return this.stack.includes(m);
  }
  canPour(m: Medium): boolean {
    return !this.pouring && !this.has(m) && this.phase === 'none' && this.valve < 0.5;
  }
  pour(m: Medium): boolean {
    if (!this.canPour(m)) return false;
    this.stack.push(m);
    this.pouring = { medium: m, t: 0 };
    return true;
  }

  get open(): boolean {
    return this.valve >= 0.5;
  }
  setValve(v: number): void {
    if (this.pouring) return;
    this.valve = Math.min(1, Math.max(0, v));
    if (this.open && this.phase === 'none') {
      this.phase = 'wash';
      this.since = 0;
      this.washed = settle(this.stack);
    } else if (!this.open && this.phase === 'run') {
      this.phase = 'none';
      this.since = 0;
    }
  }

  /** water has come through the column to the second tap and on to the living filter */
  get through(): boolean {
    return this.phase === 'run' && this.since >= F.runSeconds;
  }
  get look(): Look {
    return after(this.stack);
  }
  /** do the bacteria have all they need: water, a surface to live on, oxygen? */
  get working(): boolean {
    return this.through && this.basket && this.air;
  }

  canSample(tap: Tap): boolean {
    return tap === 'tank' || this.through;
  }
  sample(tap: Tap): Sample | null {
    if (!this.canSample(tap)) return null;
    // ammonia passes through the layers as it is; only the living filter changes it
    const s: Sample = tap === 'tank' ? { look: RAW, n: start() } : { look: this.look, n: tap === 'filter' ? start() : { ...this.n } };
    this.samples[tap] = s;
    return s;
  }
  /** the tap whose sample tells the most now: for the button */
  get nextTap(): Tap | null {
    const s = this.samples;
    if (!s.tank) return 'tank';
    if (!this.through) return null;
    if (!s.filter || lookWords(s.filter.look) !== lookWords(this.look)) return 'filter';
    return 'living';
  }

  /** Lift the basket of wheels into the living filter, or out again. */
  setBasket(on: boolean): void {
    this.basket = on;
  }

  update(dt: number): { washed: boolean; through: boolean } {
    const out = { washed: false, through: false };
    if (this.pouring && (this.pouring.t += dt / F.pourSeconds) >= 1) this.pouring = null;
    if (this.phase === 'none') return out;
    const was = this.through;
    this.since += dt;
    if (this.phase === 'wash' && this.since >= F.washSeconds) {
      this.stack = this.washed!.kept;
      this.phase = this.open ? 'run' : 'none';
      this.since = 0;
      out.washed = true;
    }
    out.through = this.through && !was;
    // the water goes round and round through the living filter
    if (this.working) for (let left = dt; left > 1e-9; left -= 0.05) this.n = nitrify(this.n, Math.min(left, 0.05));
    return out;
  }

  get solved(): boolean {
    const s = this.samples;
    return !!s.tank && !!s.filter && isClean(s.filter.look) && !!s.living && isClean(s.living.look) && isSafe(s.living.n);
  }
}
