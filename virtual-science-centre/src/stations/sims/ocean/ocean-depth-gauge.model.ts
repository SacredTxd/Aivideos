// Depth gauge: the pressure on a probe lowered into the sea. Pure numbers, no 3D, so the unit tests can check
// every figure the station shows.
import { GAUGE } from '../../data/ocean/ocean-depth-gauge';

/** Pressure due to the seawater above a depth in metres, in pascals: p = hρg. */
export const liquidPressure = (depth: number): number => Math.max(0, depth) * GAUGE.density * GAUGE.g;

/** The same in kilopascals. */
export const liquidKPa = (depth: number): number => liquidPressure(depth) / 1000;

/** Total pressure at a depth, in kilopascals: atmospheric pressure plus liquid pressure. */
export const totalKPa = (depth: number): number => GAUGE.atmosphere + liquidKPa(depth);

/** The depth in metres at which the liquid pressure is a given number of kilopascals: h = p / (ρg). */
export const depthFor = (kPa: number): number => (kPa * 1000) / (GAUGE.density * GAUGE.g);

/** A pressure as the screen shows it: one decimal place below 1000 kPa, whole kilopascals above, thousands spaced. */
export function kPaText(kPa: number): string {
  if (kPa < 1000) return `${kPa.toFixed(1)} kPa`;
  // four figures are written closed up (1025 kPa), five or more in groups of three (10 250 kPa)
  if (kPa < 9999.5) return `${Math.round(kPa)} kPa`;
  return `${Math.round(kPa).toString().replace(/\B(?=(\d{3})+$)/g, ' ')} kPa`;
}

/** A depth as the cable counter shows it: tenths of a metre. */
export const depthText = (depth: number): string => `${depth.toFixed(1)} m`;

export interface GaugeLog {
  depth: number;
  liquid: number;
  total: number;
}

export type LogResult = 'ok' | 'off' | 'low' | 'high' | 'done';

/**
 * The winch and the steps of the "Try it": log the pressure at 10 m and at 20 m, then, with the gauge covered,
 * put the probe where the liquid pressure is 1025 kPa.
 */
export class GaugeModel {
  /** metres of cable paid out: the depth of the probe */
  depth = 0;
  /** which gear the winch is in: an index into GAUGE.gears */
  gear = 1;
  /** 0 and 1 = log at the two set depths, 2 = find the depth for the pressure, 3 = done */
  step: 0 | 1 | 2 | 3 = 0;
  readonly logs: GaugeLog[] = [];
  /** what the last log showed, for the hint line */
  message = '';
  /** how far the handle has turned in all, in turns: positive lowers the probe */
  turns = 0;
  private target: number | null = null;

  get solved(): boolean {
    return this.step === 3;
  }
  /** metres of cable for one turn of the handle in the present gear */
  get perTurn(): number {
    return GAUGE.gears[this.gear];
  }
  /** true while the pressure readings are covered, so the student has to work the depth out */
  get covered(): boolean {
    return this.step === 2;
  }
  /** true while a button's turn is still running */
  get running(): boolean {
    return this.target !== null;
  }

  /** The student turns the handle by hand: positive turns lower the probe. */
  crank(turns: number): void {
    this.target = null;
    this.move(turns * this.perTurn);
  }

  /** A button: run the winch one turn down (1) or up (-1) from where the probe is, or from where it is heading. */
  turn(direction: 1 | -1): void {
    const from = this.target ?? this.depth;
    this.target = Math.min(GAUGE.cable, Math.max(0, Math.round((from + direction * this.perTurn) * 10) / 10));
  }

  nextGear(): void {
    this.gear = (this.gear + 1) % GAUGE.gears.length;
  }

  update(dt: number): void {
    if (this.target === null) return;
    const left = this.target - this.depth;
    const most = (this.perTurn / GAUGE.turnSeconds) * dt;
    if (Math.abs(left) <= most) {
      this.move(left);
      this.depth = this.target;
      this.target = null;
    } else this.move(Math.sign(left) * most);
  }

  private move(metres: number): void {
    const next = Math.min(GAUGE.cable, Math.max(0, this.depth + metres));
    this.turns += (next - this.depth) / this.perTurn;
    this.depth = next;
  }

  /** The student presses the log button. */
  log(): LogResult {
    const d = Math.round(this.depth * 10) / 10;
    if (this.step === 3) return 'done';
    if (this.step === 0 || this.step === 1) {
      const want: number = GAUGE.logs[this.step];
      if (Math.abs(d - want) > GAUGE.logWithin) {
        this.message = `The probe is at ${depthText(d)}. Put it at ${want} m, then log.`;
        return 'off';
      }
      const entry = { depth: want, liquid: liquidKPa(want), total: totalKPa(want) };
      this.logs.push(entry);
      if (this.step === 0) {
        this.step = 1;
        this.message = `Logged ${want} m: liquid pressure ${kPaText(entry.liquid)}, total ${kPaText(entry.total)}. Now log at ${GAUGE.logs[1]} m.`;
      } else {
        this.step = 2;
        this.message = `Twice the depth, twice the liquid pressure. Gauge covered: now find the depth for ${kPaText(GAUGE.findPressure)}.`;
      }
      return 'ok';
    }
    const want = depthFor(GAUGE.findPressure);
    if (Math.abs(d - want) > GAUGE.findWithin) {
      const low = d < want;
      this.message = `At ${depthText(d)} it is ${kPaText(liquidKPa(d))}: too ${low ? 'low' : 'high'}. Every 10 m adds 102.5 kPa. Go ${low ? 'deeper' : 'back up'}.`;
      return low ? 'low' : 'high';
    }
    this.logs.push({ depth: want, liquid: liquidKPa(want), total: totalKPa(want) });
    this.step = 3;
    this.message = `Right: ${kPaText(GAUGE.findPressure)} is ten times the liquid pressure at 10 m, so the depth is ten times as great: 10 × 10 m = ${want} m.`;
    return 'ok';
  }
}
