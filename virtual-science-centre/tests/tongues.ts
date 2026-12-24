// Made-up tongues beside white paper, of any body colour and coat, in any light, with the grain of a phone camera: for
// the unit tests of the tongue reader, and for the camera of its end-to-end tests.
import { rng } from '../src/core/math';
import { MEASURED, PAPER, SIZE, fromLab, halfWidth, toSrgb, type Lab, type Pixels, type Rgb } from '../src/pages/tongue-check/model';
import type { Body, Coat } from '../src/pages/tongue-check/names';

const { w: W, h: H } = SIZE;
export const LIGHTS: Record<string, Rgb> = { day: [1, 1, 1], warm: [1.05, 0.8, 0.45], cool: [0.72, 0.9, 1.15], dim: [0.36, 0.33, 0.27] };
export const SKIN: Lab = [64, 12, 19];
const COATS_LAB: Record<'white' | 'yellow', Lab> = { white: [68, 4, 5], yellow: [64, 6, 26] };

export interface Made {
  body: Body;
  coat: Coat;
  light: Rgb;
  marks?: boolean;
  cracks?: boolean;
  noise?: number;
  seed?: number;
}
const mix = (a: Lab, b: Lab, t: number): Lab => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Lab;
/** a colour in white light, as the camera sees it in another light */
const seen = (lab: Lab, light: Rgb, wobble: () => number): Rgb => fromLab(lab).map((c, i) => toSrgb(c * light[i]) + wobble()) as Rgb;

export function picture(m: Made): { tongue: Pixels; paper: Pixels } {
  const r = rng(m.seed ?? 5);
  const noise = m.noise ?? 5;
  const wobble = () => (r() + r() - 1) * noise;
  const data = new Uint8ClampedArray(W * H * 4);
  const body = MEASURED[m.body];
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    // tooth marks: a row of dents along both edges
    const wave = m.marks && v > 0.24 && v < 0.72 ? 0.022 * Math.sin(v * 72) : 0;
    const half = halfWidth(v) ? halfWidth(v) + wave : 0;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W - 0.5;
      const side = half ? Math.abs(u) / half : 9;
      let lab: Lab = SKIN;
      if (side < 1) {
        lab = body;
        // the coat lies in the middle and at the back, and thins out towards the edges
        const lies = Math.max(0, Math.min(1, (0.74 - side) / 0.12)) * Math.max(0, Math.min(1, (0.72 - v) / 0.1));
        const cover = { thin: 0.42, thick: 0.92, yellow: 0.8, peeled: 0.06 }[m.coat];
        lab = mix(lab, m.coat === 'yellow' ? COATS_LAB.yellow : COATS_LAB.white, lies * cover);
        if (Math.abs(u) < 0.008 && v < 0.75) lab = [lab[0] - 12, lab[1], lab[2]];
        if (m.cracks) for (const k of [0.3, 0.42, 0.55, 0.66]) if (Math.abs(u) < half * 0.62 && Math.abs(v - k - Math.abs(u) * 0.35) < 0.007) lab = [lab[0] - 20, lab[1], lab[2]];
        lab = [lab[0] - 5 * side ** 4, lab[1], lab[2]];
      }
      data.set([...seen(lab, m.light, wobble), 255], (y * W + x) * 4);
    }
  }
  return { tongue: { data, width: W, height: H }, paper: sheet(m.light, noise, r) };
}
export function sheet(light: Rgb, noise = 5, r = rng(9), part = PAPER): Pixels {
  const data = new Uint8ClampedArray(30 * 30 * 4);
  for (let i = 0; i < 900; i++) data.set([...light.map((l) => toSrgb(part * l) + (r() + r() - 1) * noise), 255], i * 4);
  return { data, width: 30, height: 30 };
}
