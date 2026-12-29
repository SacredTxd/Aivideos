// The Haber process as numbers, for the ammonia station and the game "Run the ammonia plant":
//   N₂(g) + 3H₂(g) ⇌ 2NH₃(g), ΔH = −92 kJ/mol of nitrogen
//
// At equilibrium: the formula of Larson and Dodge for K = p(NH₃) / (p(N₂)^½ p(H₂)^1½), in atm⁻¹, as printed in
//   log K = 2074.8/T − 2.4943 log T − 1.256×10⁻⁴ T + 1.8564×10⁻⁷ T² + c.
// c is 2.206 at 300 atm. At lower pressures it falls a little, because the gases come closer to ideal ones: 2.113 at 100 and
// 2.090 at 50 atm. The straight line through these three values is used here for 50 to 400 atm. The percentages it gives
// agree with the published tables to within one in a hundred (tests/unit/stations/chem-ammonia.test.ts).
//
// How fast: a model. The gas comes nearer to equilibrium by the same share in every second, k. k is proportional to the
// pressure and rises with the temperature as an activation energy of 100 kJ/mol with iron makes it. A real converter
// is more complicated, but every change goes the same way.

export const KELVIN = 273;
/** kJ per mole of nitrogen */
export const DELTA_H = -92;
export const EA = 100;
const R = 8.31;
/** k in 1/s at 250 atm and 450 °C with fresh iron */
const K_BASE = 0.08;
/** without iron next to nothing happens, even at 450 °C */
export const NO_IRON = 1e-5;

/** log₁₀ of K, for ½N₂ + 1½H₂ ⇌ NH₃ */
export function logK(celsius: number, atm: number): number {
  const t = celsius + KELVIN;
  return 2074.8 / t - 2.4943 * Math.log10(t) - 1.256e-4 * t + 1.8564e-7 * t * t + 2.0665 + 0.000465 * atm;
}

/** The share of ammonia in the gas at equilibrium, 0 to 1, from one part of nitrogen and three parts of hydrogen. */
export function equilibrium(celsius: number, atm: number): number {
  // with y of ammonia there are (1 − y)/4 of nitrogen and 3(1 − y)/4 of hydrogen, so K × p = y / (0.3248 (1 − y)²)
  const a = 10 ** logK(celsius, atm) * atm * Math.sqrt(0.25) * 0.75 ** 1.5;
  // a (1 − y)² = y
  return (2 * a + 1 - Math.sqrt(4 * a + 1)) / (2 * a);
}

/** The share by which the gas comes nearer to equilibrium in a second. activity: 1 for fresh iron. */
export const speed = (celsius: number, atm: number, activity: number): number =>
  K_BASE * (atm / 250) * activity * Math.exp(((-EA * 1000) / R) * (1 / (celsius + KELVIN) - 1 / (450 + KELVIN)));

/** The share of ammonia after some seconds, from none at the start. */
export const after = (seconds: number, celsius: number, atm: number, activity: number): number => equilibrium(celsius, atm) * (1 - Math.exp(-speed(celsius, atm, activity) * seconds));

/** Moles of ammonia for each mole of gas that went in, when the gas holds the share y: 2ξ with y = 2ξ/(1 − 2ξ). */
export const madeFrom = (y: number): number => y / (1 + y);
/** partial pressures in atm */
export const parts = (y: number, atm: number): { n2: number; h2: number; nh3: number } => ({ n2: ((1 - y) / 4) * atm, h2: ((3 * (1 - y)) / 4) * atm, nh3: y * atm });
/** K for N₂ + 3H₂ ⇌ 2NH₃, in atm⁻² */
export function kp(y: number, atm: number): number {
  const p = parts(y, atm);
  return p.nh3 ** 2 / (p.n2 * p.h2 ** 3);
}
