// Thin-layer chromatography: four spots on a coated plate, a closed jar whose air is full of solvent vapour, a
// solvent front that climbs and has to be marked, spots that only a UV lamp shows, and two spots of the tablet to
// be named by comparing them with three references on the same plate. No three.js here: chem-tlc.ts reads the hands
// and moves the exhibit.
//
// MODEL: every substance moves its Rf value times the distance of the solvent front above the start line. The front
// slows down as it rises and waits at 6.0 cm. With the lid off, the solvent evaporates from the plate as it climbs:
// it is four times slower, and a front that finishes like that is uneven and has to be run again.
import { TLC as F } from '../../data/chem/chem-tlc';

export type Lane = 'T' | 'P' | 'A' | 'C';
export type Medicine = 'paracetamol' | 'aspirin' | 'caffeine';
export type Which = 'upper' | 'lower';
export type Step = 'spots' | 'open' | 'plate' | 'close' | 'run' | 'uneven' | 'out' | 'mark' | 'dried' | 'lamp' | 'circle' | 'name' | 'done';
export interface PlateSpot {
  lane: Lane;
  what: Medicine;
  /** how far it has moved from the start line, in cm */
  d: number;
}

export const LANES: readonly Lane[] = ['T', 'P', 'A', 'C'];
export const NAMES: Record<Lane, string> = { T: 'tablet', P: 'paracetamol', A: 'aspirin', C: 'caffeine' };
export const MEDICINES: readonly Medicine[] = ['paracetamol', 'aspirin', 'caffeine'];
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

/** How far a substance with this Rf value has moved when the solvent front has moved this far. */
export const distance = (rf: number, front: number): number => rf * Math.max(0, front);

export class TlcModel {
  readonly spots: Record<Lane, boolean> = { T: false, P: false, A: false, C: false };
  lid = true;
  place: 'rest' | 'jar' = 'rest';
  /** the solvent front above the start line, in cm (negative: still below it) */
  front: number = F.depth - F.line;
  dry = 0;
  marked = false;
  uneven = false;
  /** is the lamp held over the plate? where its light falls, in cm from the middle of the plate's bottom edge */
  lamp: { x: number; y: number } | null = null;
  readonly circled = new Set<string>();
  readonly named: Partial<Record<Which, Medicine>> = {};

  get full(): boolean {
    return this.front >= F.stop - 1e-6;
  }
  get next(): Lane | null {
    return LANES.find((l) => !this.spots[l]) ?? null;
  }
  /** Every spot on the plate now. */
  get plate(): PlateSpot[] {
    return LANES.flatMap((lane) => (F.holds[lane] as readonly Medicine[]).map((what) => ({ lane, what, d: distance(F.rf[what], this.front) })));
  }
  get toName(): Which | null {
    return this.named.upper ? (this.named.lower ? null : 'lower') : 'upper';
  }

  get step(): Step {
    if (this.uneven) return 'uneven';
    if (this.next) return 'spots';
    if (this.place === 'jar') return this.full ? 'out' : this.lid ? 'run' : 'close';
    if (!this.full) return this.lid ? 'open' : 'plate';
    if (!this.marked) return this.dry >= 1 ? 'dried' : 'mark';
    if (this.circled.size < this.plate.length) return this.lamp ? 'circle' : 'lamp';
    return this.toName ? 'name' : 'done';
  }
  get solved(): boolean {
    return this.step === 'done';
  }

  spot(sample: Lane, lane: Lane | null): string | null {
    if (this.place !== 'rest' || this.front > 0) return 'The plate has been in the solvent already.';
    if (this.spots[sample]) return `The ${NAMES[sample]} has its spot already.`;
    if (lane !== sample) return `The ${NAMES[sample]} goes on the mark with its own letter, ${sample}.`;
    this.spots[sample] = true;
    return null;
  }

  openLid(): string | null {
    if (!this.lid) return null;
    if (this.next) return 'Leave the lid on until the plate is ready. It keeps the air in the jar full of solvent vapour.';
    if (this.place === 'jar' && !this.full) return 'Leave the lid on while the solvent climbs.';
    if (this.full && this.place === 'rest') return 'The jar is not needed any more.';
    this.lid = false;
    return null;
  }
  closeLid(): string | null {
    if (this.lid) return null;
    if (this.place !== 'jar') return 'Put the plate in first.';
    this.lid = true;
    return null;
  }
  lower(): string | null {
    if (this.next) return `The ${NAMES[this.next]} has no spot yet.`;
    if (this.full) return 'The plate has been in the solvent already.';
    if (this.lid) return 'Take the lid off first.';
    this.place = 'jar';
    return null;
  }
  takeOut(): string | null {
    if (this.place !== 'jar') return 'The plate is not in the jar.';
    if (!this.full) return 'The solvent has not climbed far enough yet.';
    this.place = 'rest';
    this.lid = false;
    this.dry = 0;
    return null;
  }

  /** Draw a pencil line along the solvent front, at this height above the start line. */
  markFront(height: number): string | null {
    if (this.step === 'dried') return 'The plate is dry. The solvent front cannot be seen any more.';
    if (this.step !== 'mark') return 'There is no solvent front to mark now.';
    if (Math.abs(height - this.front) > F.near) return 'That is not the solvent front. Draw along the top edge of the wet part.';
    this.marked = true;
    return null;
  }

  /** Hold the lamp so that its light falls here, or take it away. */
  shine(at: { x: number; y: number } | null): string | null {
    if (at && !this.marked) return 'Run the plate and mark the solvent front first. The lamp comes after that.';
    this.lamp = at;
    return null;
  }
  /** Does the lamp light this place on the plate (cm from the middle, cm above the bottom edge)? */
  lit(x: number, y: number): boolean {
    const l = this.lamp;
    return !!l && ((x - l.x) / F.pool.x) ** 2 + ((y - l.y) / F.pool.y) ** 2 <= 1;
  }
  /** Draw a circle round a spot that can be seen. True when there was one to circle. */
  circle(s: PlateSpot): boolean {
    const key = `${s.lane} ${s.what}`;
    if (!this.marked || this.circled.has(key) || !this.lit(F.lanes[s.lane], F.line + s.d)) return false;
    this.circled.add(key);
    if (this.circled.size === this.plate.length) this.lamp = null;
    return true;
  }
  isCircled(s: PlateSpot): boolean {
    return this.circled.has(`${s.lane} ${s.what}`);
  }

  /** What each spot of the tablet is, from the top down. */
  spotOf(which: Which): PlateSpot {
    const two = this.plate.filter((s) => s.lane === 'T').sort((a, b) => b.d - a.d);
    return two[which === 'upper' ? 0 : 1];
  }
  /** Pin a name to a spot of the tablet. Null when it fits, or why it does not. */
  name(what: Medicine, which: Which): string | null {
    if (this.step !== 'name') return 'Circle every spot first.';
    if (this.named[which]) return 'This spot has its name already.';
    const spot = this.spotOf(which);
    if (spot.what !== what) {
      const ref = distance(F.rf[what], this.front);
      return `${cap(what)} moved ${ref.toFixed(1)} cm on this plate. The ${which} spot of the tablet moved ${spot.d.toFixed(1)} cm.`;
    }
    this.named[which] = what;
    return null;
  }

  /** A fresh plate with its four spots, after an uneven run or a lost front. */
  again(): boolean {
    if (this.step !== 'uneven' && this.step !== 'dried') return false;
    this.uneven = false;
    this.place = 'rest';
    this.lid = true;
    this.front = F.depth - F.line;
    this.dry = 0;
    return true;
  }

  update(dt: number): void {
    if (this.place === 'rest') {
      if (this.full && this.dry < 1) this.dry = Math.min(1, this.dry + dt / (this.marked ? 2 : F.dries));
      return;
    }
    if (this.full || this.uneven) return;
    const rise = this.front + F.line - F.depth;
    this.front = Math.min(F.stop, this.front + ((this.lid ? 1 : F.open) * F.climb * dt) / Math.max(0.6, rise));
    if (this.full && !this.lid) this.uneven = true;
  }
}
