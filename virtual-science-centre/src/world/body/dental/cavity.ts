// The top of the lower molar that is filled or sealed, as plain numbers: its cusps and grooves, the decay in it, and
// what each tool does to it. Units as in arch.ts: 1 is 5 mm. x runs along the row of teeth, z towards the cheek (and
// the student), y up. The top is a net of points; everything that happens is kept for each point of the net.
import { clamp, rng, smooth } from '../../../core/math';

/** points along one side of the net */
export const NET = 121;
/** half the width of the crown along the row and across it, and its height: 11.2 mm, 10.4 mm and 7.4 mm */
export const SIZE = { a: 1.12, b: 1.04, h: 1.48 } as const;
/** thickness of the enamel on top, about 2 mm */
export const ENAMEL = 0.36;
/** the most filling that is put in at once: 2 mm, which the blue light still goes through */
export const LAYER = 0.4;
/** reach of the tools over the tooth */
export const REACH = { drill: 0.17, gel: 0.24, spray: 0.42, brush: 0.24, fill: 0.26, light: 0.5, trim: 0.18, clean: 0.26, seal: 0.13, bur: 0.15, cap: 0.2, shape: 0.32, scan: 0.36, lute: 0.3, wipe: 0.27 } as const;

const POWER = 2.9;
/** The shape of a crown seen from above: half its width along the row and across, its height, its cusps and its grooves. */
export interface Crown {
  a: number;
  b: number;
  h: number;
  cusps: [x: number, z: number, h: number, r: number][];
  grooves: [number, number][][];
}
/** the grooves: one along the row, two to the cheek, one to the tongue */
export const GROOVES: [number, number][][] = [
  [[-0.66, -0.04], [-0.44, 0.04], [-0.2, 0.03], [0.02, 0.08], [0.24, 0.02], [0.44, 0.05], [0.66, -0.02]],
  [[-0.2, 0.03], [-0.22, 0.3], [-0.26, 0.56], [-0.27, 0.8]],
  [[0.3, 0.02], [0.38, 0.28], [0.45, 0.52], [0.5, 0.72]],
  [[-0.02, 0.07], [0.02, -0.2], [0.0, -0.48], [0.02, -0.78]],
];
/** the lower first molar, with its five cusps; its neighbours: a premolar with two, and the second molar with four */
export const FIRST: Crown = { ...SIZE, cusps: [[-0.56, 0.5, 0.27, 0.36], [0.1, 0.56, 0.25, 0.32], [0.66, 0.36, 0.2, 0.29], [-0.5, -0.5, 0.31, 0.37], [0.42, -0.52, 0.29, 0.38]], grooves: GROOVES };
export const PREMOLAR: Crown = { a: 0.71, b: 0.8, h: 1.5, cusps: [[0, 0.34, 0.36, 0.36], [0, -0.4, 0.2, 0.3]], grooves: [[[-0.4, 0.02], [-0.1, -0.06], [0.4, 0.02]]] };
export const SECOND: Crown = { a: 1.06, b: 1.0, h: 1.42, cusps: [[-0.48, 0.48, 0.27, 0.36], [0.46, 0.46, 0.24, 0.35], [-0.46, -0.48, 0.29, 0.36], [0.46, -0.48, 0.26, 0.36]], grooves: [[[-0.64, 0], [0, 0.03], [0.64, 0]], [[0, 0.8], [0.02, 0], [0, -0.78]]] };
/** the pits where decay starts */
export const PITS: [number, number][] = [[-0.46, 0.04], [0.0, 0.07], [0.46, 0.04]];

/** distance to the nearest groove */
export function toGroove(x: number, z: number, grooves = GROOVES): number {
  let best = Infinity;
  for (const line of grooves)
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i];
      const [dx, dz] = [line[i + 1][0] - ax, line[i + 1][1] - az];
      const k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
    }
  return best;
}

/** height of the whole tooth at (x, z), before anything was done to it; `rho` is 0 in the middle and 1 at the rim */
export function topAt(x: number, z: number, rho: number, t: Crown = FIRST): number {
  let y = t.h - 0.34;
  for (const [cx, cz, h, r] of t.cusps) y += h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
  // the ridge along both ends
  y += 0.12 * smooth(0.5, 0.82, Math.abs(x) / t.a) * (1 - smooth(0.2, 0.7, Math.abs(z)));
  y -= 0.1 * Math.exp(-(x * x) / 0.3 - (z * z) / 0.07);
  const g = toGroove(x, z, t.grooves);
  y -= (0.12 * Math.exp(-((g / 0.055) ** 2)) + 0.05 * Math.exp(-((g / 0.16) ** 2))) * (1 - smooth(0.72, 0.95, rho));
  return y - 0.5 * smooth(0.74, 1.04, rho) ** 1.6;
}

/** distance from the middle to the rim in the direction (c, s) */
export const rim = (c: number, s: number, t: Crown = FIRST): number => (Math.abs(c / t.a) ** POWER + Math.abs(s / t.b) ** POWER) ** (-1 / POWER);

/** Where the points of the net lie: a square net bent to the round outline of the crown. */
export function netOf(t: Crown = FIRST, side = NET): { x: Float32Array; z: Float32Array; rho: Float32Array; y: Float32Array } {
  const n = side * side;
  const net = { x: new Float32Array(n), z: new Float32Array(n), rho: new Float32Array(n), y: new Float32Array(n) };
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const [u, v] = [(2 * i) / (side - 1) - 1, (2 * j) / (side - 1) - 1];
    const [p, q] = [u * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (u * u) / 2)];
    const r = Math.hypot(p, q);
    const far = r > 1e-6 ? rim(p / r, q / r, t) : 0;
    const k = j * side + i;
    net.x[k] = p * far;
    net.z[k] = q * far;
    net.rho[k] = r;
    net.y[k] = topAt(net.x[k], net.z[k], r, t);
  }
  return net;
}

/** what is done to the tooth: a filling and a sealed groove here, a deep cavity in deep.ts and a crown in stump.ts */
export type Work = 'fill' | 'seal' | 'deep' | 'crown';
export type Way = 'drill' | 'gel' | 'rinse' | 'bond' | 'fill' | 'trim' | 'clean' | 'seal' | 'light' | 'open' | 'cap' | 'shape' | 'scan' | 'lute' | 'seat' | 'wipe';

/** what a touch of a tool did */
export interface Touch {
  /** how much work was done, for the sparks and the sound; 0 for nothing */
  did: number;
  /** the tool was on healthy tooth */
  harm?: boolean;
}

export class Molar {
  readonly net = netOf();
  /** where the points are seen: on the net, but for a tooth that is ground narrower */
  seen: { readonly x: Float32Array; readonly z: Float32Array } = this.net;
  /** how deep the decay goes at each point, and how much has been taken away */
  readonly decay = new Float32Array(NET * NET);
  readonly dug = new Float32Array(NET * NET);
  /** filling that is hard, and filling that is still soft */
  readonly hard = new Float32Array(NET * NET);
  readonly soft = new Float32Array(NET * NET);
  /** filling above the old surface: the high spots that a bite finds */
  readonly high = new Float32Array(NET * NET);
  /** what lies on the surface, 0 to 1: dirt in the grooves, acid gel, roughened enamel, bond, sealant, blue bite marks */
  readonly dirt = new Float32Array(NET * NET);
  readonly gel = new Float32Array(NET * NET);
  readonly etched = new Float32Array(NET * NET);
  readonly bond = new Float32Array(NET * NET);
  readonly seal = new Float32Array(NET * NET);
  readonly mark = new Float32Array(NET * NET);
  /** the points where each step has to be done */
  protected readonly zone = new Uint8Array(NET * NET);
  /** how far the lamp has hardened the bond, the soft layer or the sealant, 0 to 1 */
  cured = 0;
  /** layers of filling that are hard already, and how many it takes */
  layers = 0;
  sealHard = false;
  bondHard = false;
  /** the middle of the decay */
  readonly at = { x: 0, z: 0, r: 0.5, deep: 0.5 };
  spots: { x: number; z: number; left: number }[] = [];
  protected total = 0;
  protected readonly r: () => number;

  constructor(readonly work: Work, seed: number) {
    const r = (this.r = rng(seed));
    const { x, z, rho } = this.net;
    if (work === 'fill') {
      const pit = PITS[Math.floor(r() * PITS.length)];
      this.at.x = pit[0] * 0.82;
      this.at.z = pit[1];
      this.at.r = 0.4 + 0.1 * r();
      this.at.deep = 0.52 + 0.12 * r();
      const [p1, p2, p3] = [r() * 6.28, r() * 6.28, r() * 6.28];
      for (let i = 0; i < x.length; i++) {
        const [dx, dz] = [x[i] - this.at.x, z[i] - this.at.z];
        const f = Math.atan2(dz, dx);
        const far = Math.hypot(dx, dz * 1.12) / (this.at.r * (1 + 0.12 * Math.sin(2 * f + p1) + 0.08 * Math.sin(3 * f + p2) + 0.05 * Math.sin(5 * f + p3)));
        if (far >= 1) continue;
        this.decay[i] = this.at.deep * (1 - far * far) ** 0.62 * (0.93 + 0.07 * Math.sin(x[i] * 19 + p1) * Math.sin(z[i] * 23 + p2));
        // a small hole is open already
        this.dug[i] = Math.min(this.decay[i], 0.17 * Math.exp(-((far / 0.34) ** 2)));
        this.total += this.decay[i];
      }
    } else if (work === 'seal') {
      for (let i = 0; i < x.length; i++) {
        const g = toGroove(x[i], z[i]);
        if (rho[i] > 0.8) continue;
        this.dirt[i] = clamp(1.15 - g / 0.075, 0, 1) * (0.7 + 0.3 * Math.sin(x[i] * 31) * Math.sin(z[i] * 27));
        if (g < 0.06) this.zone[i] = 1;
      }
    }
  }

  /** the height of the surface now */
  height(i: number): number {
    return this.net.y[i] - this.dug[i] + this.hard[i] + this.soft[i] + this.high[i] + 0.05 * this.gel[i] + 0.055 * this.seal[i];
  }

  /** Colours of a tooth's own that lie under any filling: `mix` puts them on. Returns by how much it is rougher there. */
  under(_i: number, _mix: (to: readonly number[], k: number) => void): number {
    return 0;
  }

  /** the points within `reach` of (x, z), with 1 in the middle and 0 at the edge */
  protected each(x: number, z: number, reach: number, fn: (i: number, k: number) => void): void {
    const { x: px, z: pz } = this.net;
    const r2 = reach * reach;
    for (let i = 0; i < px.length; i++) {
      const d2 = (px[i] - x) ** 2 + (pz[i] - z) ** 2;
      if (d2 < r2) fn(i, 1 - d2 / r2);
    }
  }
  protected share(of: Float32Array, enough = 0.5): number {
    let [n, all] = [0, 0];
    for (let i = 0; i < this.zone.length; i++) if (this.zone[i]) {
      all++;
      if (of[i] >= enough) n++;
    }
    return all ? n / all : 1;
  }

  /* ---------------------------------------------------------------------------------------- the filling */

  drill(x: number, z: number, dt: number): Touch {
    let did = 0;
    let bad = 0;
    let sound = 0;
    this.each(x, z, REACH.drill, (i, k) => {
      const left = this.decay[i] - this.dug[i];
      if (left > 0) {
        const cut = Math.min(left, 2.1 * dt * (0.35 + 0.65 * k));
        this.dug[i] += cut;
        if (this.decay[i] - this.dug[i] < 0.03) this.dug[i] = this.decay[i];
        did += cut;
        bad++;
      } else {
        // sound enamel and dentine are much harder: the drill takes only a little
        const cut = Math.min(this.decay[i] + 0.09 - this.dug[i], 0.12 * dt * k);
        if (cut > 0) this.dug[i] += cut;
        sound++;
      }
    });
    return { did, harm: bad < 3 && sound > 0 };
  }
  get drilled(): number {
    let left = 0;
    for (let i = 0; i < this.decay.length; i++) left += Math.max(0, this.decay[i] - this.dug[i]);
    const k = 1 - left / this.total;
    return k;
  }
  /** The last thin film of decay comes out by itself, and the walls are where the next steps are done. */
  finishDrilling(): void {
    const { x, z } = this.net;
    for (let i = 0; i < this.decay.length; i++) {
      this.dug[i] = Math.max(this.dug[i], this.decay[i]);
      const far = Math.hypot(x[i] - this.at.x, z[i] - this.at.z);
      this.zone[i] = this.decay[i] > 0 || far < this.at.r * 1.02 ? 1 : 0;
    }
  }

  /** acid gel on the walls of the cavity, or in the grooves */
  etch(x: number, z: number, dt: number): Touch {
    return { did: this.lay(this.gel, x, z, REACH.gel, 4.5 * dt) };
  }
  get gelled(): number {
    return this.share(this.gel);
  }
  /** Water and air wash the gel off; where it lay the enamel is rough now. */
  rinse(x: number, z: number, dt: number): Touch {
    let did = 0;
    this.each(x, z, REACH.spray, (i, k) => {
      if (!this.gel[i]) return;
      const off = Math.min(this.gel[i], 4.2 * dt * (0.3 + k));
      this.gel[i] -= off;
      if (this.gel[i] < 0.08) this.gel[i] = 0;
      this.etched[i] = 1;
      did += off;
    });
    return { did };
  }
  get rinsed(): number {
    let [left, all] = [0, 0];
    for (let i = 0; i < this.gel.length; i++) {
      if (this.gel[i] > 0.05) left++;
      if (this.etched[i] > 0 || this.gel[i] > 0) all++;
    }
    return all ? 1 - left / all : 0;
  }
  finishRinsing(): void {
    for (let i = 0; i < this.gel.length; i++) if (this.gel[i] || this.zone[i]) {
      this.etched[i] = 1;
      this.gel[i] = 0;
    }
  }
  brush(x: number, z: number, dt: number): Touch {
    return { did: this.lay(this.bond, x, z, REACH.brush, 5 * dt) };
  }
  get bonded(): number {
    return this.share(this.bond);
  }

  protected lay(of: Float32Array, x: number, z: number, reach: number, much: number): number {
    let did = 0;
    this.each(x, z, reach, (i, k) => {
      // beside the place it runs out thin, and it does not run down the side of the tooth
      const near = this.zone[i] ? 1 : 0.55 * smooth(0, 0.45, k) * (1 - smooth(0.76, 0.94, this.net.rho[i]));
      const add = Math.min(near - of[i], much * (0.3 + k));
      if (add <= 0) return;
      of[i] += add;
      if (this.zone[i]) did += add;
    });
    return did;
  }

  /** how deep the cavity still is over the hard filling */
  protected room(i: number): number {
    return this.dug[i] - this.hard[i];
  }
  /** layers it takes from here on */
  get toGo(): number {
    let deep = 0;
    for (let i = 0; i < this.dug.length; i++) if (this.zone[i]) deep = Math.max(deep, this.room(i));
    return Math.ceil(deep / LAYER - 0.02);
  }
  /** Soft filling pressed in: never more than one layer over what is hard. */
  fill(x: number, z: number, dt: number): Touch {
    let did = 0;
    const level = this.level();
    this.each(x, z, REACH.fill, (i, k) => {
      if (!this.zone[i]) return;
      const want = this.want(i, level);
      const add = Math.min(want - this.soft[i], 2.6 * dt * (0.3 + k));
      if (add <= 0) return;
      this.soft[i] += add;
      did += add;
    });
    return { did };
  }
  /** height of the top of the first layer: one layer over the lowest place */
  protected level(): number {
    let low = Infinity;
    for (let i = 0; i < this.dug.length; i++) if (this.zone[i] && this.dug[i] > 0.01) low = Math.min(low, this.net.y[i] - this.dug[i]);
    return low + LAYER;
  }
  /** How thick this layer has to be at a point. The first one lies level, and also covers the walls where more than one
      layer is missing; the second one fills what is left. So no layer is ever thicker than LAYER. */
  protected want(i: number, level: number): number {
    const room = this.room(i);
    return this.layers ? room : clamp(Math.max(level - (this.net.y[i] - room), room - LAYER), 0, Math.min(room, LAYER));
  }
  get filled(): number {
    const level = this.level();
    let [n, all] = [0, 0];
    for (let i = 0; i < this.dug.length; i++) {
      if (!this.zone[i]) continue;
      const want = this.want(i, level);
      if (want < 0.012) continue;
      all++;
      if (this.soft[i] > want * 0.8) n++;
    }
    return all ? n / all : 1;
  }
  /** The rest of the layer runs level by itself. */
  finishLayer(): void {
    const level = this.level();
    for (let i = 0; i < this.dug.length; i++) if (this.zone[i]) this.soft[i] = this.want(i, level);
  }

  /** Blue light held over the tooth: hardens the bond, the layer or the sealant. `seconds` is what it takes in the game. */
  cure(x: number, z: number, dt: number, seconds: number): Touch {
    const [cx, cz] = this.work === 'fill' ? [this.at.x, this.at.z] : [0, 0];
    const near = 1 - smooth(REACH.light, REACH.light + 0.35, Math.hypot(x - cx, z - cz));
    const add = Math.min(1 - this.cured, (dt / seconds) * near);
    this.cured += add;
    return { did: add };
  }
  finishCuring(): 'bond' | 'layer' | 'seal' {
    this.cured = 0;
    if (this.work === 'seal') {
      this.sealHard = true;
      return 'seal';
    }
    if (!this.bondHard) {
      this.bondHard = true;
      return 'bond';
    }
    for (let i = 0; i < this.soft.length; i++) {
      this.hard[i] += this.soft[i];
      this.soft[i] = 0;
    }
    this.layers++;
    if (this.toGo <= 0) this.raise();
    return 'layer';
  }
  /** The finished filling stands a little proud in two or three places. */
  protected raise(): void {
    const n = 2 + Math.floor(this.r() * 2);
    const turn = this.r() * 6.28;
    for (let k = 0; k < n; k++) {
      const f = turn + (k * 6.28) / n;
      this.spots.push({ x: this.at.x + Math.cos(f) * this.at.r * 0.55, z: this.at.z + Math.sin(f) * this.at.r * 0.5, left: 1 });
    }
    for (const s of this.spots) this.each(s.x, s.z, 0.17, (i, k) => (this.high[i] = Math.max(this.high[i], 0.07 * smooth(0, 0.8, k))));
  }
  /** The patient bites on blue paper: it marks what stands too high. */
  bite(): void {
    for (let i = 0; i < this.high.length; i++) if (this.high[i] > 0.02) this.mark[i] = clamp(this.high[i] / 0.05, 0, 1);
  }
  trim(x: number, z: number, dt: number): Touch {
    let did = 0;
    this.each(x, z, REACH.trim, (i, k) => {
      if (!this.high[i]) return;
      const off = Math.min(this.high[i], 0.42 * dt * (0.35 + k));
      this.high[i] -= off;
      if (this.high[i] < 0.006) this.high[i] = 0;
      this.mark[i] = clamp(this.high[i] / 0.05, 0, this.mark[i]);
      did += off;
    });
    if (did) for (const s of this.spots) {
      let left = 0;
      this.each(s.x, s.z, 0.17, (i) => (left = Math.max(left, this.high[i])));
      s.left = left / 0.07;
      if (s.left < 0.16) {
        s.left = 0;
        this.each(s.x, s.z, 0.17, (i) => (this.high[i] = this.mark[i] = 0));
      }
    }
    return { did };
  }
  get trimmed(): number {
    return this.spots.length ? 1 - this.spots.reduce((n, s) => n + s.left, 0) / this.spots.length : 0;
  }

  /* ---------------------------------------------------------------------------------------- the sealant */

  clean(x: number, z: number, dt: number): Touch {
    let did = 0;
    this.each(x, z, REACH.clean, (i, k) => {
      if (!this.dirt[i]) return;
      const off = Math.min(this.dirt[i], 3.4 * dt * (0.3 + k));
      this.dirt[i] -= off;
      if (this.dirt[i] < 0.12) this.dirt[i] = 0;
      did += off;
    });
    return { did };
  }
  get cleaned(): number {
    let [n, all] = [0, 0];
    for (let i = 0; i < this.zone.length; i++) if (this.zone[i]) {
      all++;
      if (this.dirt[i] < 0.12) n++;
    }
    return all ? n / all : 1;
  }
  /** Liquid sealant from the thin tip: it runs down into the groove. */
  flow(x: number, z: number, dt: number): Touch {
    let did = 0;
    let off = 0;
    this.each(x, z, REACH.seal, (i, k) => {
      if (this.net.rho[i] > 0.86) return;
      const g = toGroove(this.net.x[i], this.net.z[i]);
      const want = 1 - smooth(0.05, 0.12, g);
      const add = Math.min(want - this.seal[i], 6 * dt * (0.3 + k));
      if (add > 0) {
        this.seal[i] += add;
        if (this.zone[i]) did += add;
      } else if (g > 0.14 && k > 0.6) off++;
    });
    return { did, harm: !did && off > 3 };
  }
  get sealed(): number {
    return this.share(this.seal);
  }

  /** a point that still needs this step, the nearest to (x, z): for the button */
  next(step: Way, x: number, z: number): [number, number] | null {
    if (step === 'light') return this.work === 'fill' ? [this.at.x, this.at.z] : [0, 0];
    const level = step === 'fill' ? this.level() : 0;
    return this.nearest(x, z, (i) => this.needs(i, step, level));
  }
  /** does point i still need this step? */
  protected needs(i: number, step: Way, level: number): boolean {
    switch (step) {
      case 'drill': return this.decay[i] - this.dug[i] > 0.02;
      case 'gel': return !!this.zone[i] && this.gel[i] < 0.5;
      case 'rinse': return this.gel[i] > 0.05;
      case 'bond': return !!this.zone[i] && this.bond[i] < 0.5;
      case 'fill': return !!this.zone[i] && this.soft[i] < 0.8 * this.want(i, level) - 0.004;
      case 'trim': return this.high[i] > 0.006;
      case 'clean': return !!this.zone[i] && this.dirt[i] >= 0.12;
      case 'seal': return !!this.zone[i] && this.seal[i] < 0.5;
      default: return false;
    }
  }
  protected nearest(x: number, z: number, open: (i: number) => boolean): [number, number] | null {
    let [best, far]: [number, number] = [-1, Infinity];
    for (let i = 0; i < this.zone.length; i++) {
      const d = Math.hypot(this.net.x[i] - x, this.net.z[i] - z);
      if (d < far && open(i)) [best, far] = [i, d];
    }
    return best < 0 ? null : [this.net.x[best], this.net.z[best]];
  }
}
