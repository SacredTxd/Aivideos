// The hot air balloon on plain numbers: the temperature inside, the forces, the flight, the wind at each height, and the
// points. No three.js here, so the unit tests can work every figure that is shown.
//
//   Upwards is positive.
//   density outside   ρ = 1.20 × e^(-h ÷ 8500 m)             kg/m³: the air is a little thinner higher up
//   density inside    ρ × T outside ÷ T inside               temperatures in kelvin; the bottom is open, so the pressure is the same
//   upthrust          U = ρ V g                              the weight of the outside air that the balloon pushes aside
//   weight of the hot air, and the weight of the balloon with basket, burner, fuel and people (5000 N)
//   air resistance    70 v² against the motion
//   resultant force ÷ moving mass = acceleration             moving mass = 500 kg + the hot air inside
//
// The model keeps the air outside at 27 °C at every height.

export const AIR = {
  /** the envelope, in cubic metres */
  volume: 2500,
  g: 10,
  /** temperature of the air outside, in kelvin (27 °C) */
  outside: 300,
  /** density of the air at the ground, kg/m³, and the height over which it thins to 1/e, in metres */
  density: 1.2,
  scale: 8500,
  /** balloon, basket, burner, fuel and people, in kilograms */
  load: 500,
  /** air resistance = drag × speed² */
  drag: 70,
  /** °C a second: the burner heats, the open vent lets hot air out, and the envelope loses heat by itself */
  burn: 2.5,
  vent: 4,
  /** share of the temperature difference lost by itself each second */
  leak: 0.004,
  /** °C inside when the student climbs in: it stands, but does not lift */
  start: 78,
  /** °C: above this the fabric is in danger, and the burner cuts out until it is back below `again` */
  limit: 120,
  again: 112,
  /** °C at which a warning shows */
  warn: 112,
  /** the fastest landing that is safe, and one that is soft, in m/s */
  safe: 4,
  soft: 2,
  /** the rope's length in the easy first go, in metres */
  rope: 30,
  every: 0.2,
} as const;

export const KELVIN = 273;
export const LOAD_WEIGHT = AIR.load * AIR.g;
export const densityOutside = (h: number): number => AIR.density * Math.exp(-Math.max(0, h) / AIR.scale);
/** @param celsius the temperature inside */
export const densityInside = (h: number, celsius: number): number => (densityOutside(h) * AIR.outside) / (celsius + KELVIN);
export const upthrust = (h: number): number => densityOutside(h) * AIR.volume * AIR.g;
export const airWeight = (h: number, celsius: number): number => densityInside(h, celsius) * AIR.volume * AIR.g;
/** upthrust less the total weight, in newtons: what is left over to lift the balloon when it is not moving */
export const leftOver = (h: number, celsius: number): number => upthrust(h) - airWeight(h, celsius) - LOAD_WEIGHT;
/** the temperature inside at which the balloon just floats at a height, in °C */
export const floatsAt = (h: number): number => AIR.outside / (1 - LOAD_WEIGHT / upthrust(h)) - KELVIN;

export interface Flight {
  t: number;
  h: number;
  /** velocity upwards, m/s */
  v: number;
  /** °C inside */
  temp: number;
  /** forces in N: upthrust, weight of the hot air, air resistance (positive when it acts upwards) */
  up: number;
  air: number;
  drag: number;
  /** the push of the ground (upwards, positive) or the pull of the rope (downwards, negative) */
  hold: number;
  x: number;
  z: number;
}

export class BalloonModel {
  t = 0;
  h = 0;
  v = 0;
  temp: number = AIR.start;
  burning = false;
  venting = false;
  /** the burner has cut out because it is too hot inside */
  cut = false;
  /** metres of rope, or null in free flight */
  rope: number | null;
  /** height of whatever is under the basket */
  floor = 0;
  onGround = true;
  /** true once the balloon has been well off the ground */
  flown = false;
  hold = 0;
  x = 0;
  z = 0;
  readonly samples: Flight[] = [];
  private next = 0;

  constructor(rope: number | null = null) {
    this.rope = rope;
    this.hold = -leftOver(0, this.temp);
    this.keep();
  }

  get drag(): number {
    return -AIR.drag * this.v * Math.abs(this.v);
  }
  get mass(): number {
    return AIR.load + densityInside(this.h, this.temp) * AIR.volume;
  }
  /** total weight of balloon, load and hot air */
  get weight(): number {
    return LOAD_WEIGHT + airWeight(this.h, this.temp);
  }
  /** resultant force, upwards when positive */
  get resultant(): number {
    return upthrust(this.h) - this.weight + this.drag + this.hold;
  }
  get acceleration(): number {
    return this.resultant / this.mass;
  }
  get now(): Flight {
    return { t: this.t, h: this.h, v: this.v, temp: this.temp, up: upthrust(this.h), air: airWeight(this.h, this.temp), drag: this.drag, hold: this.hold, x: this.x, z: this.z };
  }

  /** @returns the speed of a landing in this step, downwards in m/s, or null */
  step(dt: number, wind: { x: number; z: number } = { x: 0, z: 0 }): number | null {
    let landed: number | null = null;
    let left = dt;
    while (left > 1e-9) {
      const k = Math.min(1 / 60, left);
      left -= k;
      if (this.temp >= AIR.limit) this.cut = true;
      else if (this.temp <= AIR.again) this.cut = false;
      let rate = -AIR.leak * (this.temp + KELVIN - AIR.outside);
      if (this.burning && !this.cut) rate += AIR.burn;
      if (this.venting) rate -= AIR.vent;
      this.temp = Math.max(AIR.outside - KELVIN, this.temp + rate * k);

      const free = leftOver(this.h, this.temp);
      const top = this.rope === null ? Infinity : this.rope;
      this.hold = 0;
      if (this.onGround && free <= 0) {
        this.hold = -free;
        this.v = 0;
      } else if (this.h >= top && free > 0 && this.v >= 0) {
        // the rope is taut: it pulls down with whatever is left over
        this.hold = -free;
        this.v = 0;
        this.h = top;
      } else {
        const mid = this.v + ((free + this.drag) / this.mass) * (k / 2);
        const a = (free - AIR.drag * mid * Math.abs(mid)) / this.mass;
        this.onGround = false;
        this.v += a * k;
        this.h += mid * k;
        if (this.h > this.floor + 3) this.flown = true;
        if (this.h <= this.floor && this.v <= 0) {
          landed = Math.max(landed ?? 0, -this.v);
          this.h = this.floor;
          this.v = 0;
          this.onGround = true;
          this.hold = Math.max(0, -leftOver(this.h, this.temp));
        } else if (this.h >= top) {
          this.h = top;
          this.v = Math.min(0, this.v);
        }
      }
      if (!this.onGround && this.rope === null) {
        this.x += wind.x * k;
        this.z += wind.z * k;
      }
      this.t += k;
      if (this.t >= this.next) this.keep();
    }
    return landed;
  }

  private keep(): void {
    this.samples.push(this.now);
    this.next = this.t + AIR.every - 1e-6;
  }
}

/* ---------------------------------------------------------------------------------------- what is happening */

export type State = 'ground' | 'rope' | 'up-faster' | 'up-steady' | 'up-slower' | 'hang' | 'down-faster' | 'down-steady' | 'down-slower';
/** a resultant force smaller than this counts as balanced, in N: it changes the velocity by less than 0.03 m/s each second */
export const BALANCED = 80;
export const STILL = 0.25;

export function stateOf(f: Flight): State {
  if (f.hold > 0) return 'ground';
  if (f.hold < 0) return 'rope';
  const resultant = f.up - f.air - LOAD_WEIGHT + f.drag;
  if (Math.abs(f.v) < STILL && Math.abs(resultant) < BALANCED) return 'hang';
  if (Math.abs(resultant) < BALANCED) return f.v > 0 ? 'up-steady' : 'down-steady';
  if (f.v >= 0) return resultant > 0 ? 'up-faster' : f.v < 0.02 ? 'down-faster' : 'up-slower';
  return resultant < 0 ? 'down-faster' : 'down-slower';
}

/* --------------------------------------------------------------------------------------------------- the wind */

export interface Layer {
  /** from this height up, in metres */
  from: number;
  /** where the wind blows to, in m/s: +x is east, +z is south */
  x: number;
  z: number;
  /** the direction it blows towards, in words */
  to: string;
}
export const LAYERS: Layer[] = [
  { from: 0, x: 1.2, z: 0.3, to: 'east' },
  { from: 60, x: -5, z: 0.6, to: 'west' },
  { from: 150, x: 3.4, z: -3.4, to: 'north-east' },
  { from: 240, x: 1.4, z: 5, to: 'south' },
];
/** metres over which one wind changes into the next */
const BLEND = 16;

export const layerAt = (h: number): Layer => [...LAYERS].reverse().find((l) => h >= l.from) ?? LAYERS[0];
export function windAt(h: number): { x: number; z: number } {
  const out = { x: LAYERS[0].x, z: LAYERS[0].z };
  for (const l of LAYERS.slice(1)) {
    const k = Math.min(1, Math.max(0, (h - l.from) / BLEND + 0.5));
    out.x += (l.x - out.x) * k;
    out.z += (l.z - out.z) * k;
  }
  // it is calmer close to the ground
  const calm = Math.min(1, 0.35 + Math.max(0, h) / 25);
  return { x: out.x * calm, z: out.z * calm };
}

/* ------------------------------------------------------------------------------------------- kites and points */

/** The marker kites: metres east and south of the launch circle, and their height. */
export const KITES = [
  { id: 'red', name: 'red kite', x: -96, z: 20, h: 105 },
  { id: 'yellow', name: 'yellow kite', x: -134, z: -34, h: 195 },
  { id: 'blue', name: 'blue kite', x: -26, z: -14, h: 285 },
] as const;
/** how close the basket must come, in metres: across the ground and in height */
export const CATCH = { across: 22, height: 16 } as const;

export const caught = (dx: number, dz: number, dh: number): boolean => Math.hypot(dx, dz) <= CATCH.across && Math.abs(dh) <= CATCH.height;

/** The easy first go: hold this height on the rope, for so many seconds. */
export const HOVER = { low: 15, high: 25, seconds: 10 } as const;

export const POINTS = { kite: 200, soft: 200, safe: 120, field: 200, hover: 150, roped: 100 } as const;
export const MAX_SCORE = KITES.length * POINTS.kite + POINTS.soft + POINTS.field;
export const landingPoints = (speed: number): number => (speed <= AIR.soft ? POINTS.soft : speed <= AIR.safe ? POINTS.safe : 0);
