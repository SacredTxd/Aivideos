// The student on the seesaw as one of the loads, with no drawing in it: their weight from the mass they typed, where
// their seat and the sandbags are, and the two moments.
//
// The mass is the student's own business. It lives in this object alone, for as long as the experiment runs, and
// nothing outside the seesaw's own files reads it: it is not part of the save data, it is not sent anywhere, and
// forget() puts the neutral starting value back when they leave (tests/unit/seesaw-rider.test.ts and
// tests/e2e/seesaw.spec.ts check this).
import { clamp } from '../../core/math';
import { SEESAW, SEESAW_RIDE as RIDE } from '../data/campus';
import { balanceDistance, moment, weight } from '../physics';
import type { Beam } from './seesawModel';

const cm = (d: number): number => Math.round(d * 100) / 100;

/** What the student can do next, if the sandbags cannot balance them from where they sit. */
export type Reach = 'on the beam' | 'past the end' | 'too near the pivot';

export class RiderModel {
  /** mass of the person on the seat, in kg */
  kg: number = RIDE.startKg;
  /** middle of the seat, in metres from the pivot, on the anticlockwise side */
  seat: number = RIDE.seatStart;
  /** middle of the sandbags, in metres from the pivot, on the clockwise side */
  bagsAt: number = RIDE.bagStart;
  /** sandbags on the beam */
  bags = 1;

  constructor(private readonly beam: Beam) {}

  /** Take a mass in whole kilograms; false (and nothing changes) if the seesaw does not take it. */
  setMass(kg: number): boolean {
    if (!Number.isInteger(kg) || kg < RIDE.minKg || kg > RIDE.maxKg) return false;
    this.kg = kg;
    return true;
  }
  forget(): void {
    this.kg = RIDE.startKg;
  }

  /** weight of the person, in N */
  get weight(): number {
    return weight(this.kg);
  }
  /** weight of the sandbags on the beam, in N */
  get load(): number {
    return this.bags * weight(RIDE.bagKg);
  }
  /** anticlockwise moment of the person, in N m */
  get anticlockwise(): number {
    return moment(this.weight, this.seat);
  }
  /** clockwise moment of the sandbags, in N m */
  get clockwise(): number {
    return moment(this.load, this.bagsAt);
  }
  /** resultant moment, positive clockwise, in N m */
  get resultant(): number {
    return this.clockwise - this.anticlockwise;
  }
  get balanced(): boolean {
    return Math.abs(this.resultant) < 0.5;
  }
  /** true once the beam has stayed balanced and level for a moment */
  get solved(): boolean {
    return this.beam.settled;
  }

  /** how far from the pivot these sandbags balance the person: always a whole number of centimetres */
  get balancePlace(): number {
    return cm(balanceDistance(this.anticlockwise, this.load));
  }
  get reach(): Reach {
    const d = this.balancePlace;
    return d > RIDE.bagMax + 1e-9 ? 'past the end' : d < RIDE.bagMin - 1e-9 ? 'too near the pivot' : 'on the beam';
  }

  /** Move the seat to the nearest numbered mark. */
  setSeat(distance: number): void {
    this.seat = RIDE.seats.reduce((a, b) => (Math.abs(b - distance) < Math.abs(a - distance) ? b : a));
  }
  /** One numbered mark further from the pivot (1) or nearer to it (-1). */
  nudgeSeat(step: 1 | -1): void {
    this.seat = RIDE.seats[clamp(this.seatIndex + step, 0, RIDE.seats.length - 1)];
  }
  canSeat(step: 1 | -1): boolean {
    return RIDE.seats[this.seatIndex + step] !== undefined;
  }
  private get seatIndex(): number {
    return RIDE.seats.findIndex((s) => s === this.seat);
  }

  /** where the sandbags can stop: every 0.1 m mark, and the one place where they balance the person */
  private get stops(): number[] {
    const out: number[] = [];
    for (let k = Math.round(RIDE.bagMin / SEESAW.step); k * SEESAW.step <= RIDE.bagMax + 1e-9; k++) out.push(cm(k * SEESAW.step));
    if (this.reach === 'on the beam' && !out.includes(this.balancePlace)) out.push(this.balancePlace);
    return out.sort((a, b) => a - b);
  }
  /**
   * Slide the sandbags. They stop on the nearest mark, or where the beam is level if that is within half a mark, since
   * no finger can place a load to the centimetre.
   */
  setBags(distance: number): void {
    const d = clamp(distance, RIDE.bagMin, RIDE.bagMax);
    const level = this.balancePlace;
    if (this.reach === 'on the beam' && Math.abs(level - d) <= SEESAW.step / 2 + 1e-9) this.bagsAt = level;
    else this.bagsAt = cm(Math.round(d / SEESAW.step) * SEESAW.step);
  }
  /** On to the next stop, away from the pivot (1) or towards it (-1). */
  nudgeBags(step: 1 | -1): void {
    const next = this.next(step);
    if (next !== undefined) this.bagsAt = next;
  }
  canBags(step: 1 | -1): boolean {
    return this.next(step) !== undefined;
  }
  private next(step: 1 | -1): number | undefined {
    const past = this.stops.filter((s) => (s - this.bagsAt) * step > 1e-9);
    return step > 0 ? past[0] : past[past.length - 1];
  }

  /** Put this many sandbags on the beam; there is always at least one. */
  setCount(n: number): void {
    this.bags = clamp(Math.round(n), 1, RIDE.bags);
  }

  step(dt: number): void {
    this.beam.step(dt, this.resultant, this.balanced);
  }
}
