// Ocean warming: the same energy into 1 kg of water and 1 kg of rock. Pure numbers, no 3D, so the unit tests
// can check every figure the station shows.
//
// ΔE = mcΔθ, so Δθ = ΔE ÷ (m × c). The model leaves out the energy that a real beaker and block would lose to
// the surroundings, and the energy that warms the heaters themselves; the exhibit's screen says so.
import { WARMING } from '../../data/ocean/ocean-warming';

/** Rise in temperature in °C when `energy` joules are transferred to `mass` kg of specific heat capacity `c` J/(kg °C). */
export const tempRise = (energy: number, mass: number, c: number): number => energy / (mass * c);

/** Energy in joules needed to raise `mass` kg of specific heat capacity `c` J/(kg °C) by `rise` °C: ΔE = mcΔθ. */
export const energyNeeded = (mass: number, c: number, rise: number): number => mass * c * rise;

export const joulesText = (j: number): string => `${Math.round(j)} J`;
export const riseText = (d: number): string => `${d.toFixed(2)} °C`;

const snap = (v: number): number => Math.min(WARMING.markerMax, Math.max(0, Math.round(v / WARMING.markerStep) * WARMING.markerStep));

export class WarmingModel {
  /** energy transferred to each sample so far, in J */
  energy = 0;
  /** how far the handle has turned, in turns, for drawing */
  turns = 0;
  /** 0: warm both to 4200 J. 1: predict with the marker. 2: turn on to 8400 J. 3: done. */
  stage: 0 | 1 | 2 | 3 = 0;
  /** the student's prediction of the rock's rise in temperature at the end, in °C */
  marker = 0;
  markerMoved = false;
  /** what to tell the student now; empty at the very start */
  message = '';
  private queued = 0;

  get waterRise(): number {
    return tempRise(this.energy, WARMING.mass, WARMING.cWater);
  }

  get rockRise(): number {
    return tempRise(this.energy, WARMING.mass, WARMING.cRock);
  }

  get waterTemp(): number {
    return WARMING.start + this.waterRise;
  }

  get rockTemp(): number {
    return WARMING.start + this.rockRise;
  }

  /** true while the red marker may be moved */
  get markerOpen(): boolean {
    return this.stage === 1;
  }

  /** true while the handle is held by its lock: a prediction comes first */
  get locked(): boolean {
    return this.stage === 1 && !this.markerMoved;
  }

  /** true while a button is turning the handle */
  get running(): boolean {
    return this.queued > 0;
  }

  get solved(): boolean {
    return this.stage === 3;
  }

  /** The hand turned the handle by `delta` turns (either way: a generator gives energy whichever way it turns). False if the handle is locked. */
  crank(delta: number): boolean {
    const d = Math.abs(delta);
    if (d === 0) return true;
    if (this.stage === 3) {
      // the heaters are switched off once the test is over; the handle turns freely
      this.turns += delta;
      return true;
    }
    if (this.stage === 1) {
      if (!this.markerMoved) {
        this.message = `The handle is locked. First slide the red marker to predict the rock's rise at ${joulesText(WARMING.goal)}.`;
        return false;
      }
      this.stage = 2;
      this.message = `Testing your prediction of ${riseText(this.marker)}. Turn on to ${joulesText(WARMING.goal)}.`;
    }
    const limit = this.stage === 0 ? WARMING.first : WARMING.goal;
    this.energy += d * WARMING.perTurn;
    this.turns += delta;
    // many small steps do not add up exactly: within a thousandth of a joule of the stop counts as there
    if (this.energy >= limit - 1e-3) {
      this.energy = limit;
      if (this.stage === 0) {
        this.stage = 1;
        this.marker = snap(this.rockRise);
        this.queued = 0;
        this.message = `Predict: slide the red marker to the rock's rise at ${joulesText(WARMING.goal)}.`;
      } else {
        this.stage = 3;
        this.queued = 0;
        const off = this.marker - this.rockRise;
        const verdict = Math.abs(off) <= WARMING.close ? 'Your prediction was right.' : `You predicted ${riseText(this.marker)}: ${riseText(Math.abs(off))} too ${off < 0 ? 'low' : 'high'}.`;
        this.message = `Water rose ${riseText(this.waterRise)}, rock ${riseText(this.rockRise)}: ${(WARMING.cWater / WARMING.cRock).toFixed(2)} times as much. ${verdict}`;
      }
    }
    return true;
  }

  /** A button: turn the handle `n` times at a steady rate. */
  turn(n: number): void {
    if (this.queued > 0 || this.solved) return;
    if (this.locked) {
      this.crank(1);
      return;
    }
    this.queued = n;
  }

  /** Put the marker at a predicted rise, in °C. Only while predicting. */
  setMarker(rise: number): void {
    if (this.stage !== 1) return;
    const to = snap(rise);
    if (to === this.marker && this.markerMoved) return;
    this.marker = to;
    this.markerMoved = true;
    this.message = `You predict a rise of ${riseText(this.marker)} for the rock at ${joulesText(WARMING.goal)}. Turn the handle to test it.`;
  }

  moveMarker(by: number): void {
    this.setMarker(this.marker + by);
  }

  update(dt: number): void {
    if (this.queued <= 0 || dt <= 0) return;
    const d = Math.min(this.queued, WARMING.autoRate * dt);
    this.queued -= d;
    if (!this.crank(d)) this.queued = 0;
  }
}
