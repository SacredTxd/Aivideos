// The distillation set: where the thermometer's bulb sits, which way round the cooling water runs, what boils
// away, what collects and what the salt probe reads. Pure logic and numbers, no 3D, so the unit tests can check
// every figure.
//
// A MODEL, and a simple one:
//   salt        the flask starts with 100 cm³ of seawater at 35 g/dm³, so it holds 3.5 g of dissolved salt. Salt
//               does not vaporise: all of it stays in the flask, in less and less water.
//   boiling     pure water boils at 100 °C at atmospheric pressure. Dissolved salt raises the boiling point: in
//               this model by 0.6 °C for every 35 g/dm³ (about right for seawater; a model value).
//   thermometer with its bulb level with the side arm it reads the vapour that goes into the condenser: a steady
//               100 °C while water distils. Dipped in the liquid it reads the boiling seawater instead.
//   condenser   cold water in at the lower end and out at the upper end keeps the jacket full, and all the
//               vapour condenses. The other way round the jacket only part fills and, in this model, 40% of the
//               vapour leaves uncondensed as steam.
//   time        the bench's clock is speeded up: the flask comes to the boil in 4 s and loses 8 cm³ a second.
//   safety      the bench shuts off the gas with 20 cm³ left: a flask boiled dry can crack.
import { STILL } from '../../data/mangrove/mangrove-still';

/** where the thermometer's bulb sits: level with the side arm, or dipped in the liquid */
export type Bulb = 'arm' | 'liquid';
/** the two hoses: cold water in from the tap, and water out to the sink */
export type Hose = 'in' | 'out';
export const HOSES: Hose[] = ['in', 'out'];
export const HOSE_NAME: Record<Hose, string> = { in: 'Cold water hose', out: 'Outlet hose' };
/** the two ends of the condenser's jacket */
export type Port = 'lower' | 'upper';
/** how the cooling water runs: not at all, in at the lower end, or in at the upper end */
export type Flow = 'none' | 'right' | 'reversed';
/** the two liquids the salt probe can be dipped in */
export type Liquid = 'distillate' | 'flask';
export const LIQUIDS: Liquid[] = ['distillate', 'flask'];
/** the two drops for the warm plate */
export type Drop = 'sea' | 'distillate';
export const DROPS: Drop[] = ['sea', 'distillate'];

/** Mass of dissolved salt, in g, in a volume of solution (cm³) of a given concentration (g/dm³). */
export const saltMass = (volume: number = STILL.volume, concentration: number = STILL.salt): number => (concentration * volume) / 1000;
/** Concentration of the salt, in g/dm³, when the flask's salt is in `left` cm³ of solution. */
export const concentration = (left: number): number => saltMass() / (left / 1000);
/** Boiling point of the solution in the flask, in °C (model: 0.6 °C for every 35 g/dm³). */
export const boilingPoint = (conc: number): number => STILL.boil + (STILL.rise * conc) / STILL.salt;
/** The fraction of the vapour that condenses. */
export const condensed = (flow: Flow): number => (flow === 'right' ? 1 : flow === 'reversed' ? 1 - STILL.escape : 0);
/** A temperature as the thermometer shows it. */
export const degrees = (t: number): string => `${(Math.round(t * 10) / 10).toFixed(1)} °C`;

/** seconds a drop takes to dry on the warm plate */
export const DRY_SECONDS = 2;
/** how fast the liquid cools with the gas off, and how fast the thermometer in the vapour falls and rises, in °C a second */
const COOL = 3;
const ARM_FALL = 8;
const ARM_RISE = 60;

export class StillModel {
  bulb: Bulb = 'liquid';
  hoses: Record<Hose, Port | null> = { in: null, out: null };
  gas = false;
  /** temperature of the liquid in the flask, and of the thermometer when its bulb is at the side arm, in °C */
  liquidT: number = STILL.room;
  armT: number = STILL.room;
  /** cm³ of solution left in the flask, of distillate in the beaker, and of water lost as steam */
  left: number = STILL.volume;
  distillate = 0;
  steam = 0;
  /** cm³ distilled with the thermometer at the side arm reading 100 °C and the cooling water the right way round */
  good = 0;
  /** true once the bench has shut off the gas with little left in the flask */
  cutOut = false;
  /** what the student has seen go wrong: steam escaping, and the thermometer reading the boiling seawater */
  sawSteam = false;
  sawLiquid = false;
  /** the salt probe's readings in g/dm³, or null until it is dipped; and where it is now */
  probed: Record<Liquid, number | null> = { distillate: null, flask: null };
  probeAt: Liquid | null = null;
  /** seconds since each drop went on the warm plate, or null */
  dropT: Record<Drop, number | null> = { sea: null, distillate: null };

  get flow(): Flow {
    const { in: i, out: o } = this.hoses;
    if (i === null || o === null) return 'none';
    return i === 'lower' ? 'right' : 'reversed';
  }
  /** g/dm³ of dissolved salt in the flask now */
  get conc(): number {
    return concentration(this.left);
  }
  get boiling(): boolean {
    return this.gas && this.liquidT >= boilingPoint(this.conc) - 1e-6;
  }
  /** what the thermometer reads where its bulb is */
  get reading(): number {
    return this.bulb === 'arm' ? this.armT : this.liquidT;
  }
  /** true once enough water has distilled over with the set put together correctly */
  get setRight(): boolean {
    return this.good >= STILL.noted - 1e-9;
  }
  dried(d: Drop): boolean {
    const t = this.dropT[d];
    return t !== null && t >= DRY_SECONDS;
  }
  /** the flask reading counts once it shows the salt more concentrated than at the start */
  get flaskRose(): boolean {
    return this.probed.flask !== null && this.probed.flask > STILL.salt;
  }
  get solved(): boolean {
    return this.setRight && this.probed.distillate !== null && this.flaskRose && this.dried('sea') && this.dried('distillate');
  }

  slide(): boolean {
    this.bulb = this.bulb === 'arm' ? 'liquid' : 'arm';
    return true;
  }
  setBulb(b: Bulb): boolean {
    if (this.bulb === b) return false;
    this.bulb = b;
    return true;
  }

  /** Push a hose onto an end of the jacket. A hose already there changes places with it. Not while the burner is alight. */
  connect(h: Hose, port: Port): boolean {
    if (this.gas || this.hoses[h] === port) return false;
    const other: Hose = h === 'in' ? 'out' : 'in';
    if (this.hoses[other] === port) this.hoses[other] = this.hoses[h];
    this.hoses[h] = port;
    return true;
  }
  /** Where a tap on a hose (or its button) sends it next. */
  nextPort(h: Hose): Port {
    const now = this.hoses[h];
    if (now !== null) return now === 'lower' ? 'upper' : 'lower';
    const other = this.hoses[h === 'in' ? 'out' : 'in'];
    return other === 'upper' ? 'lower' : 'upper';
  }

  /** true when the flask has too little left to heat again and must be refilled */
  get spent(): boolean {
    return this.left <= STILL.cutOut + 1e-9;
  }
  /** Why the burner will not light, or '' if it will. */
  whyNoGas(): string {
    if (this.flow === 'none') return 'Push both hoses onto the condenser first. With no cooling water the vapour would not condense.';
    return '';
  }
  /** Turn the gas tap. Lighting needs both hoses on; a spent flask is refilled first. */
  turnGas(): boolean {
    if (this.gas) {
      this.gas = false;
      return true;
    }
    if (this.whyNoGas()) return false;
    if (this.spent) this.refill();
    if (this.probeAt === 'flask') this.probeAt = null;
    this.gas = true;
    this.cutOut = false;
    return true;
  }
  /** Fresh seawater in the flask and an empty beaker. Readings already taken stand. */
  refill(): void {
    this.left = STILL.volume;
    this.distillate = 0;
    this.steam = 0;
    this.liquidT = STILL.room;
    if (this.probeAt === 'distillate') this.probeAt = null;
    this.dropT.distillate = this.dried('distillate') ? this.dropT.distillate : null;
  }

  canProbe(l: Liquid): boolean {
    if (this.probeAt === l) return false;
    return l === 'distillate' ? this.distillate >= STILL.sample : !this.gas;
  }
  whyNoProbe(l: Liquid): string {
    if (l === 'distillate') return this.distillate >= STILL.sample ? '' : 'There is not yet enough distillate in the beaker to test.';
    return this.gas ? 'Turn the gas off before you put the probe in the flask.' : '';
  }
  /** Dip the salt probe: 0 g/dm³ in the distillate, and the flask's salt in what is left of its water. */
  probe(l: Liquid): boolean {
    if (!this.canProbe(l)) return false;
    this.probeAt = l;
    this.probed[l] = l === 'distillate' ? 0 : Math.round(this.conc);
    return true;
  }

  /** Take the probe out and put it back on its stand. Readings already taken stand. */
  lift(): void {
    this.probeAt = null;
  }

  canDrop(d: Drop): boolean {
    if (this.dropT[d] !== null && !this.dried(d)) return false;
    return d === 'sea' || this.distillate >= STILL.sample;
  }
  /** Put a drop on the warm plate. */
  drop(d: Drop): boolean {
    if (!this.canDrop(d)) return false;
    this.dropT[d] = 0;
    return true;
  }

  /** Move time on. Returns true at the moment the bench shuts off the gas. */
  run(dt: number): boolean {
    let shut = false;
    for (const d of DROPS) {
      const t = this.dropT[d];
      if (t !== null && t < DRY_SECONDS) this.dropT[d] = Math.min(DRY_SECONDS, t + dt);
    }
    let boiled = 0;
    if (this.gas) {
      const bp = boilingPoint(this.conc);
      if (this.liquidT < bp) this.liquidT = Math.min(bp, this.liquidT + ((STILL.boil - STILL.room) / STILL.heatSeconds) * dt);
      else {
        boiled = Math.min(STILL.rate * dt, Math.max(0, this.left - STILL.cutOut));
        this.left -= boiled;
        const flow = this.flow;
        this.distillate += boiled * condensed(flow);
        this.steam += boiled * (1 - condensed(flow));
        // the solution left behind is more concentrated, so it boils a little hotter
        this.liquidT = boilingPoint(this.conc);
        if (boiled > 0) {
          if (flow === 'reversed') this.sawSteam = true;
          if (this.bulb === 'liquid') this.sawLiquid = true;
        }
        if (this.spent) {
          this.gas = false;
          this.cutOut = true;
          shut = true;
        }
      }
    } else this.liquidT = Math.max(STILL.room, this.liquidT - COOL * dt);
    // the thermometer at the side arm: in the vapour while the water boils, cooling when it stops
    if (boiled > 0) this.armT = Math.min(STILL.boil, this.armT + ARM_RISE * dt);
    else this.armT = Math.max(STILL.room, this.armT - ARM_FALL * dt);
    if (boiled > 0 && this.flow === 'right' && this.bulb === 'arm' && this.armT >= STILL.boil - 0.05) this.good += boiled;
    return shut;
  }
}
