// Fuel in the wings: the moments about a wing's root. Pure numbers, no 3D, so the unit tests can check every
// figure the station shows.
//
// The model jet flies level, so the total lift equals the total weight, and all of the lift is taken to act
// on the two wings: half on each. Forces are in kilonewtons and distances in metres from the wing root, which
// is the pivot. The lift on a wing bends it upwards about the root; the weight of the wing and the weight of
// the fuel in its tank act downwards, so their moments are in the opposite direction:
//   resultant moment at the root = lift × 6.0 m − weight of wing × 4.0 m − weight of fuel in the wing × 5.0 m
// Fuel in the body tank is carried by the body itself, inboard of the root: it has no moment about the root.
// Moving fuel does not change the total weight, so the lift stays the same.
import { WING as W } from '../../data/plane/plane-wing-fuel';

/** Weight in kilonewtons of a mass in kilograms: W = mg. */
export const weight = (mass: number): number => (mass * W.g) / 1000;

/** Total weight of the model jet, in kilonewtons: body, two wings and all the fuel. */
export const totalWeight = (): number => weight(W.bodyMass + 2 * W.wingMass + W.fuelMass);

/** Lift on one wing in level flight, in kilonewtons: half of the total weight. */
export const liftOnWing = (): number => totalWeight() / 2;

/** Mass of fuel in ONE wing tank, in kilograms, when this fraction of all the fuel is in the wings. */
export const wingFuelMass = (inWings: number): number => (W.fuelMass * inWings) / 2;

/** Mass of fuel in the body tank, in kilograms. */
export const bodyFuelMass = (inWings: number): number => W.fuelMass * (1 - inWings);

/** The fuel masses as the station shows them: each wing tank to the nearest 100 kg, and the body tank holding the rest. */
export function fuelShown(inWings: number): { wing: number; body: number } {
  const wing = Math.round(wingFuelMass(inWings) / 100) * 100;
  return { wing, body: W.fuelMass - 2 * wing };
}

/** Moment of the lift about the wing root, in kN m: it bends the wing upwards. */
export const liftMoment = (): number => liftOnWing() * W.liftAt;

/** Moment of the wing's own weight about its root, in kN m: opposite to the lift's. */
export const wingMoment = (): number => weight(W.wingMass) * W.wingAt;

/** Moment about the root of the weight of fuel in the wing tank, in kN m, for a mass of fuel in kilograms. */
export const fuelMoment = (mass: number): number => weight(mass) * W.fuelAt;

/** Resultant moment about the wing root, in kN m, with this mass of fuel (kg) in the wing's tank. Positive bends the wing upwards. */
export const rootMoment = (wingFuel: number): number => liftMoment() - wingMoment() - fuelMoment(wingFuel);

/** The moment as the station shows it: worked from the fuel mass on the screen, so the working on the screen adds up. */
export const momentShown = (inWings: number): number => rootMoment(fuelShown(inWings).wing);

export class WingModel {
  /** fraction of all the fuel that is in the wing tanks, 0 to 1; the rest is in the body tank */
  inWings = 0.5;
  /** the two finds: the root moment has been read with all the fuel in the body, and with all of it in the wings */
  seenBody = false;
  seenWings = false;
  /** which way the buttons are pumping: 1 to the wings, -1 to the body, 0 stopped */
  private auto: -1 | 0 | 1 = 0;

  get pumping(): -1 | 0 | 1 {
    return this.auto;
  }

  get moment(): number {
    return momentShown(this.inWings);
  }

  get solved(): boolean {
    return this.seenBody && this.seenWings;
  }

  /** The hand turned the wheel: move this fraction of the fuel to the wings (negative: back to the body). */
  pump(fraction: number): void {
    this.auto = 0;
    this.inWings = Math.min(1, Math.max(0, this.inWings + fraction));
    this.look();
  }

  setAuto(direction: -1 | 0 | 1): void {
    this.auto = direction;
  }

  step(dt: number): void {
    if (this.auto) {
      this.inWings = Math.min(1, Math.max(0, this.inWings + (this.auto * dt) / W.pumpTime));
      if (this.inWings <= 0 || this.inWings >= 1) this.auto = 0;
    }
    this.look();
  }

  private look(): void {
    const { wing } = fuelShown(this.inWings);
    if (wing === 0) this.seenBody = true;
    if (wing === W.fuelMass / 2) this.seenWings = true;
  }
}
