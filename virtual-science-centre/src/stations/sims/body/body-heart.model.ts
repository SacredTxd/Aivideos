// The heart as a double pump, in whole steps. Pure: no three.js, so the unit tests can work it.
//
// A model. Four lots of blood stand in six places: the two atria, the two ventricles, the lungs and the rest
// of the body. Squeezing the atria moves the blood in them into the ventricles; squeezing the ventricles
// sends the blood in them out along the arteries, and the blood that was in the lungs and in the body comes
// on into the atria. Blood moves only on a squeeze, and never backwards: that is what the valves are for.
// (In a real heart the blood flows all the time, and most of it enters the ventricles before the atria contract.)
import { HEARTPUMP } from '../../data/body/body-heart';

/** The six places, in the order blood passes through them. */
export type Place = 'RA' | 'RV' | 'lungs' | 'LA' | 'LV' | 'body';
export const CIRCUIT: readonly Place[] = ['RA', 'RV', 'lungs', 'LA', 'LV', 'body'];
export const PLACE_NAMES: Record<Place, string> = {
  RA: 'right atrium',
  RV: 'right ventricle',
  lungs: 'lungs',
  LA: 'left atrium',
  LV: 'left ventricle',
  body: 'rest of the body',
};
/** The vessel blood leaves each place by; the atria empty straight into their ventricles. */
export const VESSEL_OUT: Record<Place, string | null> = {
  RA: null,
  RV: 'pulmonary artery',
  lungs: 'pulmonary veins',
  LA: null,
  LV: 'aorta',
  body: 'venae cavae',
};
export type Pump = 'atria' | 'ventricles';

export const nextPlace = (p: Place): Place => CIRCUIT[(CIRCUIT.indexOf(p) + 1) % CIRCUIT.length];

/** Is the blood in this place oxygenated, once it has been there? Blood takes in oxygen in the lungs and gives it up in the body. */
export const oxygenatedIn = (p: Place): boolean => p === 'lungs' || p === 'LA' || p === 'LV';

/** Which side of the heart a chamber is on, or null for the lungs and the body. */
export const sideOf = (p: Place): 'right' | 'left' | null => (p === 'RA' || p === 'RV' ? 'right' : p === 'LA' || p === 'LV' ? 'left' : null);

/** Pressure in a ventricle as it contracts, in kilopascals to the nearest whole number. */
export const peakKPa = (side: 'right' | 'left'): number => Math.round(HEARTPUMP.peakMmHg[side] * HEARTPUMP.kPaPerMmHg);

export interface Squeeze {
  pump: Pump;
  /** false when the chambers squeezed were empty */
  moved: boolean;
  /** where the marked cell was, and where it is now */
  from: Place;
  to: Place;
  /** what to tell the student when nothing moved */
  why: string | null;
}

export class HeartModel {
  /** where each lot of blood is; lot 0 carries the marked red blood cell */
  lots: Place[] = ['RA', 'lungs', 'LA', 'body'];
  /** which pair of chambers holds blood now */
  filled: Pump = 'atria';
  /** every place the marked cell has been, in order, starting in the right atrium */
  route: Place[] = ['RA'];
  squeezes = 0;
  /** squeezes that moved no blood */
  wasted = 0;
  /** how many times the marked cell has been pumped out of the heart since the start */
  passes = 0;
  /** whole circuits the marked cell has finished */
  circuits = 0;
  last: Squeeze | null = null;

  get cell(): Place {
    return this.lots[0];
  }

  /** Is the marked cell carrying oxygen? */
  get oxygenated(): boolean {
    return oxygenatedIn(this.cell);
  }

  /** The pump whose chambers are full: the one that will move blood. */
  get due(): Pump {
    return this.filled;
  }

  get solved(): boolean {
    return this.circuits >= 1;
  }

  squeeze(pump: Pump): Squeeze {
    const from = this.cell;
    this.squeezes++;
    if (pump !== this.filled) {
      this.wasted++;
      const why =
        pump === 'atria'
          ? 'The atria are empty: the blood is in the ventricles now. Squeeze the ventricles.'
          : 'The ventricles are empty: the blood is still in the atria. Squeeze the atria first.';
      return (this.last = { pump, moved: false, from, to: from, why });
    }
    if (pump === 'atria') {
      // each atrium empties into the ventricle below it
      this.lots = this.lots.map((p) => (p === 'RA' || p === 'LA' ? nextPlace(p) : p));
      this.filled = 'ventricles';
    } else {
      // the ventricles empty into the arteries, and the blood ahead of them moves on into the atria
      this.lots = this.lots.map(nextPlace);
      this.filled = 'atria';
      if (from === 'RV' || from === 'LV') this.passes++;
    }
    const to = this.cell;
    if (to !== from) {
      this.route.push(to);
      if (to === 'RA') this.circuits++;
    }
    return (this.last = { pump, moved: true, from, to, why: null });
  }

  reset(): void {
    this.lots = ['RA', 'lungs', 'LA', 'body'];
    this.filled = 'atria';
    this.route = ['RA'];
    this.squeezes = this.wasted = this.passes = this.circuits = 0;
    this.last = null;
  }
}
