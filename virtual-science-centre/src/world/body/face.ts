// The front of the giant's face on plain numbers: where its surface lies, and the edge of the open mouth in it.
import { HEAD, headAt } from './rooms';
import { MOUTH } from './ways';

/** half the width of the open mouth at height y */
export function gape(y: number): number {
  const M = MOUTH;
  if (y <= M.corner) return M.half + (M.wide - M.half) * Math.sin((Math.max(0, y) / M.corner) * (Math.PI / 2)) ** 0.9;
  const t = (y - M.corner) / (M.high - M.corner);
  return t >= 1 ? 0 : M.wide * (1 - t ** 1.7) ** (1 / 2.1);
}

/** Below 0 in the opening of the mouth, 0 on its edge and above 0 on the skin round it; it changes evenly across the edge. */
export function lipside(b: number, y: number): number {
  const M = MOUTH;
  if (y <= M.corner) return (Math.abs(b) - gape(y)) / M.wide;
  return (Math.abs(b) / M.wide) ** 2.1 + ((y - M.corner) / (M.high - M.corner)) ** 1.7 - 1;
}

/** the cheeks and the brow swell, the eyes lie deeper */
export function swell(b: number, y: number): number {
  const g = (x: number, s: number): number => Math.exp(-((x / s) ** 2));
  const ab = Math.abs(b);
  return 0.62 * g(ab - 3.6, 1.15) * g(y - 3.9, 1.15) - 0.35 * g(ab - 2.35, 1.1) * g(y - 6.5, 1.0) + 0.25 * g(ab - 2.3, 1.7) * g(y - 8.1, 0.7) - 0.18 * g(b, 1.6) * g(y - 1.0, 0.8);
}

/** v of the front of the face at a place on it (b, y) */
export const face = (b: number, y: number): number => {
  const k = headAt(y);
  return HEAD.v - HEAD.rv * k * Math.sqrt(Math.max(0, 1 - (b / (HEAD.rb * Math.max(0.01, k))) ** 2)) - swell(b, y);
};

/** The middle of the lip at height y, on the giant's left (b > 0): [b, v] */
export const lipAt = (y: number): [b: number, v: number] => {
  const b = gape(y);
  return [b, face(b, Math.max(0.05, y)) - 0.03];
};

/** A smooth line through some figures, in order, that never swings past them. */
export function through(points: readonly (readonly [x: number, y: number])[]): (x: number) => number {
  const n = points.length;
  const step = points.slice(1).map((q, i) => (q[1] - points[i][1]) / (q[0] - points[i][0]));
  const slope = points.map((_, i) => {
    if (i === 0) return step[0];
    if (i === n - 1) return step[n - 2];
    const [a, b] = [step[i - 1], step[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0];
    const t = (x - points[i][0]) / h;
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * points[i][1] + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * points[i + 1][1] + (t3 - t2) * h * slope[i + 1];
  };
}
