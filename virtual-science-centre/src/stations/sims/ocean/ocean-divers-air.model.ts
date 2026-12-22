// Diver's air: the air in a model diver's lungs as the diver is wound up from 30 m. Pure numbers, no 3D, so
// the unit tests can check every figure the station shows.
//
// The water presses on the diver with the total pressure of the depth: atmospheric pressure + hρg. The air in
// the lungs is at the same pressure. For a fixed amount of air at a steady temperature, pressure × volume
// stays the same (enrichment), so as the pressure falls the volume grows.
import { AIR } from '../../data/ocean/ocean-divers-air';

/** kilopascals added by every metre of seawater: ρg ÷ 1000 */
const PER_METRE = (AIR.density * AIR.g) / 1000;

/** Pressure due to the seawater above a depth in metres, in kilopascals: p = hρg. */
export const liquidKPa = (depth: number): number => Math.max(0, depth) * PER_METRE;

/** Total pressure at a depth, in kilopascals: atmospheric pressure plus liquid pressure. */
export const totalKPa = (depth: number): number => AIR.atmosphere + liquidKPa(depth);

/** The volume that `volume` litres of air at one depth takes up at another: pressure × volume stays the same. */
export const volumeAt = (volume: number, from: number, to: number): number => (volume * totalKPa(from)) / totalKPa(to);

/** The depth at which `volume` litres of air taken at depth `from` has grown to `grown` litres. Below zero: never, before the surface. */
export const depthWhere = (volume: number, from: number, grown: number): number => ((volume * totalKPa(from)) / grown - AIR.atmosphere) / PER_METRE;

export const litres = (volume: number): string => `${volume.toFixed(1)} L`;
export const depthText = (depth: number): string => `${depth.toFixed(1)} m`;
export const kPaText = (kPa: number): string => `${kPa.toFixed(1)} kPa`;

/** What has just happened, for the sounds: the warning starts, the winch is turned against its catch, a breath starts and ends, the diver surfaces. */
export type DiverEvent = 'warn' | 'blocked' | 'out' | 'eased' | 'surface';

/**
 * The model diver on its winch. The lungs start with an easy breath at 30 m. Winding the diver up lets the air
 * grow; when the lungs are full the winch's safety catch holds until the diver has breathed out.
 */
export class DiverModel {
  /** metres below the surface */
  depth: number = AIR.depth;
  /** the amount of air in the lungs, as pressure × volume in kPa × litres: it changes only when the diver breathes out */
  amount: number = AIR.breath * totalKPa(AIR.depth);
  /** true while the lungs are full and the catch holds the winch */
  warning = false;
  /** true while air is leaving the lungs */
  exhaling = false;
  /** how many times the diver has breathed out */
  breaths = 0;
  /** the depths at which the lungs were full */
  readonly stops: number[] = [];
  surfaced = false;
  /** how far the handle has turned in all, in turns: positive raises the diver */
  turns = 0;
  message = '';
  readonly events: DiverEvent[] = [];
  private target: number | null = null;

  /** litres of air in the lungs at the present depth */
  get volume(): number {
    return this.amount / totalKPa(this.depth);
  }
  get solved(): boolean {
    return this.surfaced;
  }
  /** true while a button's turn is still running */
  get running(): boolean {
    return this.target !== null;
  }
  /** the shallowest depth the diver can reach before the lungs are full */
  get ceiling(): number {
    return Math.max(0, (this.amount / AIR.full - AIR.atmosphere) / PER_METRE);
  }

  /** The student turns the handle by hand: positive turns raise the diver. */
  crank(turns: number): void {
    this.target = null;
    this.move(turns * AIR.perTurn);
  }

  /** A button: run the winch one turn up (1) or down (-1) from where the diver is, or from where it is heading. */
  turn(direction: 1 | -1): void {
    const from = this.target ?? this.depth;
    this.target = Math.min(AIR.depth, Math.max(0, from - direction * AIR.perTurn));
  }

  /** The student presses the button: the diver breathes out until the lungs are back to an easy breath. */
  breatheOut(): boolean {
    if (this.exhaling) return true;
    if (this.volume <= AIR.breath + 0.005) {
      this.message = `The lungs hold an easy ${litres(AIR.breath)} already. Wind the diver up and watch the air grow.`;
      return false;
    }
    this.exhaling = true;
    this.breaths++;
    this.events.push('out');
    return true;
  }

  update(dt: number): void {
    if (this.exhaling) {
      const volume = Math.max(AIR.breath, this.volume - AIR.outRate * dt);
      this.amount = volume * totalKPa(this.depth);
      if (volume <= AIR.breath) {
        this.exhaling = false;
        this.warning = false;
        this.events.push('eased');
        if (!this.surfaced) this.message = `Breathed out: back to ${litres(AIR.breath)}. Carry on up.`;
      }
    }
    if (this.target === null) return;
    const left = this.depth - this.target;
    const most = (AIR.perTurn / AIR.turnSeconds) * dt;
    if (Math.abs(left) <= most) {
      const to = this.target;
      this.move(left);
      if (this.target !== null && Math.abs(this.depth - to) < 1e-9) this.depth = to;
      this.target = null;
    } else this.move(Math.sign(left) * most);
  }

  /** Move the diver up by a number of metres (down if negative), as far as the catch and the cable allow. */
  private move(up: number): void {
    let next = Math.min(AIR.depth, Math.max(0, this.depth - up));
    if (up < 0) this.warning = false;
    if (up > 0) {
      const ceiling = Math.min(this.depth, this.ceiling);
      if (next < ceiling) {
        next = ceiling;
        this.target = null;
        if (!this.warning) {
          this.warning = true;
          const last = this.stops[this.stops.length - 1];
          if (last === undefined || Math.abs(last - next) > 0.05) this.stops.push(next);
          this.events.push('warn');
          this.message = `Lungs full at ${depthText(next)}: ${litres(AIR.full)}. Press the green button to breathe out.`;
        } else if (up > 0.01) this.events.push('blocked');
      }
    }
    this.turns += (this.depth - next) / AIR.perTurn;
    this.depth = next;
    if (next <= 1e-6 && !this.surfaced) {
      this.depth = 0;
      this.surfaced = true;
      this.events.push('surface');
      const times = this.breaths === 1 ? 'once' : `${this.breaths} times`;
      this.message = `At the surface, safe: the diver breathed out ${times} on the way. Holding the breath from ${AIR.depth} m, ${litres(AIR.breath)} would have grown to ${litres(volumeAt(AIR.breath, AIR.depth, 0))}.`;
    }
  }
}
