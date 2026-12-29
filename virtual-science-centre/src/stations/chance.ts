// Chance: the binomial distribution, for the prize wheel station and the game "Which stall is rigged?".
// X ~ B(n, p) counts the wins in n separate tries that each win with the same probability p.

/** nCr, the number of ways to choose r of n */
export function choose(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 1; i <= Math.min(r, n - r); i++) out = (out * (n - Math.min(r, n - r) + i)) / i;
  return Math.round(out);
}
/** P(X = k) */
export const exactly = (k: number, n: number, p: number): number => choose(n, k) * p ** k * (1 - p) ** (n - k);
/** P(X ≤ k) */
export function atMost(k: number, n: number, p: number): number {
  let sum = 0;
  for (let i = 0; i <= Math.min(k, n); i++) sum += exactly(i, n, p);
  return Math.min(1, sum);
}
