// Oxygen masks: how much oxygen one breath holds as the cabin pressure changes, and what that does to the
// oxygen carried in a passenger's blood. Pure numbers, no 3D, so the unit tests can check every figure.
//
// The air: its pressure on the ground, in the cabin at cruising height and outside at 11 000 m is the window
// station's (about 101 kPa, 75 kPa and 23 kPa). Air is 21% oxygen at every height.
// One breath: at the same volume and temperature, the number of molecules in a breath is proportional to
// the pressure. The rig draws one dot for each kilopascal, so 101 dots on the ground and 23 at 23 kPa, and
// colours 21% of them as oxygen (through the mask, a larger share).
// Blood oxygen: a MODEL, there to show the direction and the rough timing, not to be quoted.
//   - oxygen reaching the alveoli = oxygen breathed in, less 7.5 kPa (water vapour and carbon dioxide take up
//     room in the lungs), and never less than 1.6 kPa;
//   - how full the haemoglobin is at that oxygen pressure follows the usual S-shaped curve (half full at
//     3.55 kPa, steepness 2.7), which gives about 97% on the ground and about 91% in the cabin at cruise;
//   - after the pressure is lost the gauge falls towards its new level with a time constant of 80 s, which
//     brings it to the red band (60%) after about 40 s: "within a minute or so", as the brief says.
import { MASKS as M } from '../../data/plane/plane-oxygen-masks';
import { outsidePressure } from './plane-window-hole.model';

/** Pressure of the air outside at cruising height, in kilopascals: about 23 kPa. */
export const outsideAtCruise = (): number => outsidePressure(M.cruiseHeight);

/** Dots drawn for one breath of air at a pressure in kilopascals: proportional to the pressure. */
export const dotsIn = (pressure: number): number => Math.round(pressure * M.dotsPerKPa);

/** How many of a breath's dots are oxygen, when `fraction` of the gas breathed in is oxygen. */
export const oxygenDots = (pressure: number, fraction: number): number => Math.floor(fraction * dotsIn(pressure) + 0.5);

/** Is dot number i (from 0) an oxygen dot? Chosen so that among the first n dots, the oxygen ones number round(fraction x n). */
export const isOxygen = (i: number, fraction: number): boolean => Math.floor((i + 1) * fraction + 0.5) > Math.floor(i * fraction + 0.5);

/** Pressure of the oxygen in the gas breathed in, in kilopascals: its share of the total pressure. */
export const oxygenPressure = (pressure: number, fraction: number): number => pressure * fraction;

/** The level the blood oxygen settles at, as a percentage of the most the haemoglobin can carry (the model above). */
export function steadyBlood(oxygen: number): number {
  const alveoli = Math.max(M.lungFloor, oxygen - M.lungLoss);
  const x = (alveoli / M.halfFull) ** M.steepness;
  return (100 * x) / (1 + x);
}

/** Seconds for the gauge to fall from one level to another while it heads for a steady level, at the slow time constant. */
export const timeToFall = (from: number, to: number, steady: number): number => M.fallTime * Math.log((from - steady) / (to - steady));

export class MaskModel {
  /** the lever: on the ground (false) or at cruising height (true) */
  flying = false;
  /** the red handle has been pulled: the cabin is open to the outside air */
  leaking = false;
  maskOn = false;
  /** cabin pressure, in kilopascals */
  cabin: number = M.ground;
  /** blood oxygen, as a percentage */
  blood: number = steadyBlood(oxygenPressure(M.ground, M.oxygenInAir));
  /** the masks have dropped from the panel */
  masksDown = false;
  /** the passenger has passed out: the gauge reached the red band with no mask */
  out = false;
  /** seconds since the handle was pulled, and since the masks dropped */
  sinceLeak = 0;
  sinceDrop = 0;
  /** the finds: a breath counted at the pressure outside, and the mask fitted in time */
  seenThin = false;
  saved = false;

  /** The pressure the cabin is heading for. */
  get target(): number {
    return !this.flying ? M.ground : this.leaking ? outsideAtCruise() : M.cruiseCabin;
  }

  get settled(): boolean {
    return Math.abs(this.cabin - this.target) < 0.05;
  }

  /** The share of the gas breathed in that is oxygen. */
  get oxygenShare(): number {
    return this.maskOn ? M.oxygenThroughMask : M.oxygenInAir;
  }

  get dots(): number {
    return dotsIn(this.cabin);
  }

  get oxygen(): number {
    return oxygenDots(this.cabin, this.oxygenShare);
  }

  /** The level the blood oxygen is heading for. */
  get steady(): number {
    return steadyBlood(oxygenPressure(this.cabin, this.oxygenShare));
  }

  /** true once a dropped mask hangs within reach */
  get maskReady(): boolean {
    return this.masksDown && this.sinceDrop >= M.dropTime;
  }

  get solved(): boolean {
    return this.seenThin && this.saved;
  }

  /** The lever. Going back to the ground resets the rig: the handle, the masks and the passenger. */
  setFlying(on: boolean): void {
    if (on === this.flying) return;
    this.flying = on;
    if (!on) {
      this.leaking = false;
      this.maskOn = false;
      this.masksDown = false;
      this.out = false;
      this.sinceLeak = 0;
      this.sinceDrop = 0;
    }
  }

  /** The red handle: only at cruising height, once. Returns whether it was pulled. */
  pullHandle(): boolean {
    if (!this.flying || this.leaking || !this.settled) return false;
    this.leaking = true;
    this.sinceLeak = 0;
    return true;
  }

  /** Put a dropped mask on the passenger. Returns whether it went on. */
  fitMask(): boolean {
    if (!this.maskReady || this.maskOn || this.out) return false;
    this.maskOn = true;
    return true;
  }

  step(dt: number): void {
    // the cabin heads for its target: slowly on a climb, in a second or two when the air rushes out
    const target = this.target;
    const rate = target > this.cabin ? M.refillRate : this.leaking ? (M.cruiseCabin - outsideAtCruise()) / M.leakTime : (M.ground - M.cruiseCabin) / M.climbTime;
    const d = target - this.cabin;
    this.cabin = Math.abs(d) <= rate * dt ? target : this.cabin + Math.sign(d) * rate * dt;

    if (this.leaking) {
      this.sinceLeak += dt;
      if (!this.masksDown && this.cabin < M.dropAt) this.masksDown = true;
      if (this.masksDown) this.sinceDrop += dt;
      if (!this.maskOn && this.settled) this.seenThin = true;
    }

    if (!this.out) {
      const steady = this.steady;
      const tau = steady > this.blood ? M.riseTime : steady < M.redBand ? M.fallTime : M.mildTime;
      this.blood += (steady - this.blood) * (1 - Math.exp(-dt / tau));
      if (this.leaking && !this.maskOn && this.blood <= M.redBand) this.out = true;
    }
    if (this.maskOn && !this.out && this.blood >= M.recovered) this.saved = true;
  }
}
