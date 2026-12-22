// Every formula a station simulation uses, in one place so the unit tests can check each against the
// worked numbers in the build brief. g = 10 N/kg, as in SEC papers.
export const G = 10;

/** Weight in newtons of a mass in kilograms: W = mg. */
export const weight = (massKg: number): number => massKg * G;

/** Moment of a force about a pivot, in N m: moment = force x perpendicular distance from the pivot. */
export const moment = (forceN: number, distanceM: number): number => forceN * distanceM;

/**
 * Resultant moment about the pivot, in N m. Positive is clockwise.
 * Each load is a force in newtons and a signed distance: positive on the clockwise side of the pivot.
 */
export function netMoment(loads: { force: number; distance: number }[]): number {
  return loads.reduce((sum, l) => sum + moment(l.force, l.distance), 0);
}

/** Distance from the pivot at which a force balances a given moment: d = moment / force. */
export const balanceDistance = (momentNm: number, forceN: number): number => momentNm / forceN;
