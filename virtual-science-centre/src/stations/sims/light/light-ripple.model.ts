// The ripple tank: the working. A paddle dips into water at one end of a tank and sends straight waves along it.
// A glass plate laid on the bottom makes the water above it shallow, and there the waves are slower. A bar standing
// in the water throws them back.
//
// Lengths are in cm and times in s. Seen from above, x runs along the tank from the paddle, and y runs across it,
// away from the visitor, with (0, 0) in the middle of the tank.
//
// What is drawn is worked from one idea: the water at any point does now what the paddle did some time ago, and that time is
// how long the wave took to come. The path goes straight, turns at the edge of the plate by the law of refraction,
// and leaves the bar at the angle it came in at. So the picture has the right wavelengths and angles at every
// place and every moment, also while the paddle speeds up.
//
// Model values: the two speeds, which are close to those of real ripples of 5 Hz on water 13 mm and 3 mm deep
// (see waterSpeed). They are taken to be the same at every frequency, which is nearly true. Waves reflected by the plate's edge and
// by the tank's walls are left out, and the edges of shadows are only softened by a rule of thumb.

export const RAD = Math.PI / 180;

export interface V2 {
  x: number;
  y: number;
}

export const TANK = {
  /** half its length and half its width, in cm */
  halfW: 48,
  halfD: 21,
  /** where the paddle dips */
  paddle: -46,
  /** speed of the waves in the deep and in the shallow part, in cm/s */
  deep: 30,
  shallow: 18,
  /** depths of water that give about those speeds, in mm: the plate is 10 mm thick */
  deepWater: 13,
  shallowWater: 3,
  /** the slanted plate: the angle between the waves' direction and the normal to its edge, in degrees */
  slant: 40,
  /** half the length of the bar */
  bar: 12,
  /** the ruler */
  ruler: 20,
  /** the paddle's frequency, in Hz: the slowest and the quickest, and the step of a button */
  slowest: 3,
  quickest: 6,
  step: 0.5,
  /** dips of the paddle for each turn of the crank */
  gear: 5,
  /** the bar turns between these angles of incidence, and starts at the second */
  barMost: 70,
  barStart: 20,
  barStep: 5,
} as const;

/** speed of ripples on water h metres deep, for a wavelength in m: gravity and surface tension together (g = 10 N/kg, surface tension 0.073 N/m), in m/s */
export function waterSpeed(h: number, wavelength: number): number {
  const k = (2 * Math.PI) / wavelength;
  return Math.sqrt(((10 + (0.073 / 1000) * k * k) / k) * Math.tanh(k * h));
}

export type Plate = 'none' | 'straight' | 'slanted';
export interface Setup {
  plate: Plate;
  /** the angle of incidence at the bar, in degrees, or null while the bar is out of the water */
  bar: number | null;
}

/** λ = v ÷ f, in cm */
export const wavelength = (speed: number, f: number): number => speed / f;
/** the law of refraction for waves: sin i ÷ sin r = v₁ ÷ v₂; angles in degrees */
export const refracted = (i: number, v1: number = TANK.deep, v2: number = TANK.shallow): number => Math.asin((Math.sin(i * RAD) * v2) / v1) / RAD;

export const slantOf = (plate: Plate): number => (plate === 'slanted' ? TANK.slant : 0);
/** the normal to the plate's edge, pointing over the plate. The slanted plate's edge runs away from the visitor to the right. */
export const plateNormal = (plate: Plate): V2 => ({ x: Math.cos(slantOf(plate) * RAD), y: -Math.sin(slantOf(plate) * RAD) });
/** the direction of the waves over the plate: nearer to the normal than before */
export function overPlate(plate: Plate): V2 {
  const turn = slantOf(plate) - refracted(slantOf(plate));
  return { x: Math.cos(turn * RAD), y: -Math.sin(turn * RAD) };
}
/** the normal to the bar on the side the waves come from, and the direction of the waves it sends back */
export const barNormal = (i: number): V2 => ({ x: -Math.cos(i * RAD), y: Math.sin(i * RAD) });
export const reflected = (i: number): V2 => ({ x: -Math.cos(2 * i * RAD), y: Math.sin(2 * i * RAD) });

const dot = (a: V2, b: V2): number => a.x * b.x + a.y * b.y;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** how far the edge of a shadow is spread out, in cm, a way behind the edge that casts it */
export const spreadOf = (way: number, lambda: number): number => 0.5 + 0.55 * Math.sqrt(Math.max(0, way) * lambda);

/** One wave that passes a point: how long ago it left the paddle, which way it goes, how strong it is and how fast. */
export interface Pass {
  after: number;
  way: V2;
  strength: number;
  speed: number;
}

/** The waves at a point. The shader in the exhibit does the same sum for every point of the picture. */
export function passes(p: V2, setup: Setup, f: number): Pass[] {
  const start = -TANK.paddle / TANK.deep;
  const on = { x: 1, y: 0 };
  if (setup.plate !== 'none') {
    const m = plateNormal(setup.plate);
    if (dot(p, m) > 0) {
      const way = overPlate(setup.plate);
      const e = { x: -m.y, y: m.x };
      const s = dot(p, m) / dot(way, m);
      const foot = (dot(p, e) - s * dot(way, e)) * m.x;
      const w = spreadOf(s, TANK.shallow / f);
      return [{ after: start + dot(p, way) / TANK.shallow, way, strength: 1 - smooth(TANK.halfD - w, TANK.halfD + w, Math.abs(foot)), speed: TANK.shallow }];
    }
  }
  const direct: Pass = { after: start + p.x / TANK.deep, way: on, strength: 1, speed: TANK.deep };
  if (setup.bar === null) return [direct];
  const n = barNormal(setup.bar);
  const e = { x: Math.sin(setup.bar * RAD), y: Math.cos(setup.bar * RAD) };
  const out = dot(p, n);
  const s = Math.abs(out) / Math.cos(setup.bar * RAD);
  const foot = dot(p, e) - s * Math.sin(setup.bar * RAD);
  const w = spreadOf(s, TANK.deep / f);
  const inside = 1 - smooth(TANK.bar - w, TANK.bar + w, Math.abs(foot));
  if (out < 0) return [{ ...direct, strength: 1 - inside }];
  const back = reflected(setup.bar);
  return [direct, { after: start + dot(p, back) / TANK.deep, way: back, strength: inside, speed: TANK.deep }];
}

/** samples of the paddle's past in each second, and how many are kept: enough for the slowest way through the tank */
export const RATE = 60;
export const KEEP = 400;

/** where the ruler shows something */
export interface Reading {
  part: 'deep' | 'shallow';
  /** whole wavelengths counted along the ruler, and the distance they take up, in cm */
  waves: number;
  distance: number;
  wavelength: number;
  frequency: number;
  speed: number;
}

export class RippleModel {
  readonly setup: Setup = { plate: 'none', bar: null };
  /** the angle of the bar when it stands in the water */
  barAngle: number = TANK.barStart;
  /** what the crank has been set to, and how fast the paddle dips now, in Hz */
  wanted = 0;
  frequency = 0;
  /** dips since the start; how many turns the crank has made is this ÷ gear */
  dips = 0;
  strobe = false;
  /** the ruler: where its zero is, in cm; whether it is lying in the tank */
  readonly ruler: V2 = { x: -36, y: -7 };
  rulerIn = false;

  /** the paddle's past, newest first: how many dips it had made, and how strongly it was dipping (0 to 1) */
  readonly past = new Float64Array(KEEP);
  readonly strength = new Float32Array(KEEP);
  /** how many samples ago the lamp last flashed: between two samples, so not a whole number */
  private flash = 0;
  private rest = 0;

  /** wavelengths read off the ruler, for each frequency in half hertz */
  readonly read = new Map<number, { deep?: number; shallow?: number }>();
  slower = false;
  turned = false;
  thrown = false;
  private seen = 0;

  get solved(): boolean {
    return this.slower && this.turned && this.thrown;
  }

  /** set the crank's rhythm: to the nearest half hertz, or stop it */
  crank(f: number): void {
    this.wanted = f < TANK.slowest / 2 ? 0 : Math.max(TANK.slowest, Math.min(TANK.quickest, Math.round(f / TANK.step) * TANK.step));
  }
  lay(plate: Plate): void {
    this.setup.plate = plate;
    if (plate !== 'none') this.setup.bar = null;
    this.seen = 0;
  }
  stand(bar: boolean): void {
    this.setup.bar = bar ? this.barAngle : null;
    if (bar) {
      this.setup.plate = 'none';
      this.rulerIn = false;
    }
    this.seen = 0;
  }
  turnBar(i: number): void {
    this.barAngle = Math.max(0, Math.min(TANK.barMost, i));
    if (this.setup.bar !== null) this.setup.bar = this.barAngle;
    this.seen = 0;
  }

  /** the past as it looks in the light: from now, or from the last flash */
  get from(): number {
    return this.strobe ? this.flash : 0;
  }

  step(dt: number): void {
    this.rest += dt;
    while (this.rest > 1 / RATE - 1e-9) {
      this.rest -= 1 / RATE;
      const gap = this.wanted - this.frequency;
      this.frequency = Math.abs(gap) < 0.02 ? this.wanted : this.frequency + gap * 0.12;
      const before = this.dips;
      this.dips += this.frequency / RATE;
      this.past.copyWithin(1, 0);
      this.strength.copyWithin(1, 0);
      this.past[0] = this.dips;
      this.strength[0] = Math.min(1, this.frequency / 2);
      // the lamp flashes once for each dip, when the paddle is at the top
      const top = Math.floor(this.dips + 1e-9);
      if (this.frequency === 0) this.flash = 0;
      else if (top > Math.floor(before + 1e-9)) this.flash = Math.max(0, (this.dips - top) / (this.dips - before));
      else this.flash = Math.min(KEEP - 1, this.flash + 1);
    }
    const s = this.setup;
    const there = this.sample(s.plate === 'slanted' ? passes({ x: 20, y: -4 }, s, 4)[0].after : 1.9);
    const ready = this.frequency > 0 && there.strength > 0.9;
    const doing = ready && (s.plate === 'slanted' ? 'turned' : s.bar !== null && Math.abs(s.bar - 45) <= 1.5 ? 'thrown' : null);
    this.seen = doing ? this.seen + dt : 0;
    if (this.seen > 1) {
      if (doing === 'turned') this.turned = true;
      if (doing === 'thrown') this.thrown = true;
    }
  }

  /** what the paddle was doing `after` seconds before the moment that is lit up */
  sample(after: number): { dips: number; strength: number; frequency: number } {
    const at = Math.max(0, Math.min(KEEP - 2, after * RATE + this.from));
    const i = Math.min(KEEP - 2, Math.floor(at));
    const k = at - i;
    return { dips: this.past[i] + (this.past[i + 1] - this.past[i]) * k, strength: this.strength[i] + (this.strength[i + 1] - this.strength[i]) * k, frequency: (this.past[i] - this.past[i + 1]) * RATE };
  }

  /** the height of the water at a point, 1 for the crest of a single wave */
  height(p: V2): number {
    let h = 0;
    for (const w of passes(p, this.setup, this.wanted || 5)) {
      const s = this.sample(w.after);
      h += w.strength * s.strength * Math.cos(2 * Math.PI * s.dips);
    }
    return h;
  }

  /** which part of the tank a point is in */
  part(p: V2): 'deep' | 'shallow' {
    return this.setup.plate !== 'none' && dot(p, plateNormal(this.setup.plate)) > 0 ? 'shallow' : 'deep';
  }
  /** the ruler lies along the way the waves travel, whichever part its middle is in */
  get rulerWay(): V2 {
    const mid = { x: this.ruler.x + 9, y: this.ruler.y };
    return this.part(mid) === 'shallow' ? overPlate(this.setup.plate) : { x: 1, y: 0 };
  }
  putRuler(x: number, y: number): void {
    this.ruler.x = Math.max(TANK.paddle + 2, Math.min(TANK.halfW - TANK.ruler - 1, x));
    this.ruler.y = y;
    // its far end has to stay in the tank as well
    const down = Math.max(0, -this.rulerWay.y * TANK.ruler);
    this.ruler.y = Math.max(-TANK.halfD + 3 + down, Math.min(TANK.halfD - 3, y));
  }
  /** Slide the ruler along the waves so that its zero is on a crest of the still picture. */
  snapRuler(): void {
    const at = passes(this.ruler, this.setup, this.wanted || 5)[0];
    const s = this.sample(at.after);
    if (!this.strobe || s.frequency <= 0) return;
    const lambda = at.speed / s.frequency;
    // the wave is older further on: a crest lies a part of a wavelength ahead or behind
    let off = s.dips - Math.round(s.dips);
    if (this.ruler.x + off * lambda < TANK.paddle + 1) off += 1;
    this.ruler.x += off * lambda * at.way.x;
    this.ruler.y += off * lambda * at.way.y;
  }

  /** What the ruler shows, or null: the picture has to stand still, the waves have to be steady all along it, and it has to lie in one part of the tank. */
  get reading(): Reading | null {
    if (!this.rulerIn || !this.strobe || this.setup.bar !== null || this.frequency === 0 || this.frequency !== this.wanted) return null;
    const way = this.rulerWay;
    const end = { x: this.ruler.x + way.x * TANK.ruler, y: this.ruler.y + way.y * TANK.ruler };
    const part = this.part(this.ruler);
    if (part !== this.part(end)) return null;
    for (const p of [this.ruler, end]) {
      const [w] = passes(p, this.setup, this.wanted);
      const s = this.sample(w.after);
      if (Math.abs(s.frequency - this.frequency) > 0.01 || s.strength < 0.99 || w.strength < 0.5) return null;
    }
    // counted from the picture: how many wavelengths lie between the two ends
    const a = this.sample(passes(this.ruler, this.setup, this.wanted)[0].after).dips;
    const b = this.sample(passes(end, this.setup, this.wanted)[0].after).dips;
    const lambda = TANK.ruler / (a - b);
    const waves = Math.floor(TANK.ruler / lambda + 1e-6);
    return { part, waves, distance: waves * lambda, wavelength: lambda, frequency: this.frequency, speed: this.frequency * lambda };
  }

  /** Write down what the ruler shows. Returns true if it is new. */
  note(): boolean {
    const r = this.reading;
    if (!r) return false;
    const key = Math.round(r.frequency * 2);
    const row = this.read.get(key) ?? {};
    if (row[r.part] !== undefined) return false;
    row[r.part] = r.wavelength;
    this.read.set(key, row);
    if (row.deep !== undefined && row.shallow !== undefined) this.slower = true;
    return true;
  }
}
