// The sea breeze and the land breeze: how warm the sand and the sea are through a day, and which way the air moves
// because of it. Plain numbers, no three.js. The station's tank reads this model, and so do the beach's own flags,
// kites, palms and smoke (src/world/beach/breeze.ts), so that the tank and the real beach always agree.
//
// Sand and sea are each one layer that takes in the same sunshine and gives thermal energy off to the air:
//
//   C dT/dt = S(t) - U (T - Tenv)        C = density × specific heat capacity × depth of the layer
//
// Only the top 8 cm of dry sand warms and cools in a day; in the sea the light goes deeper and the waves mix the water,
// so the layer is 3 m deep. S is half a sine wave from 7 am to 7 pm. The equation is linear, so it has one solution that
// repeats every 24 hours: that is the one used. The same hour always gives the same reading, whichever way the lamp came.

export const MINUTES = 24 * 60;
/** seconds in a day */
const DAY = 86400;

/** sunrise and sunset in Singapore, to the nearest hour, in minutes since midnight */
export const SUNRISE = 7 * 60;
export const SUNSET = 19 * 60;
/** the sunshine taken in by each square metre when the Sun is highest, in W/m² */
export const SUNSHINE = 640;

export interface Layer {
  /** kg/m³ */
  density: number;
  /** specific heat capacity, J/(kg °C) */
  c: number;
  /** how deep the layer is that warms and cools in a day, in metres */
  depth: number;
  /** how fast it gives thermal energy off, in W/(m² °C); the sea also cools by evaporation */
  loss: number;
  /** the temperature it would settle at without any sunshine, in °C */
  settles: number;
}
export const SAND: Layer = { density: 1600, c: 800, depth: 0.08, loss: 25, settles: 25.5 };
export const SEA: Layer = { density: 1000, c: 4200, depth: 3, loss: 42, settles: 24.8 };

/** Sunshine at a time on the clock, in W/m². */
export function sunshine(minutes: number): number {
  const m = wrap(minutes);
  return m > SUNRISE && m < SUNSET ? SUNSHINE * Math.sin((Math.PI * (m - SUNRISE)) / (SUNSET - SUNRISE)) : 0;
}
const wrap = (minutes: number): number => ((minutes % MINUTES) + MINUTES) % MINUTES;

/** The solution of dx/dt = (f(t) - x) / tau that repeats every day, at every minute. */
function periodic(f: (minute: number) => number, tau: number): Float64Array {
  const k = 1 - Math.exp(-60 / tau);
  let x = 0;
  for (let i = 0; i < MINUTES; i++) x += (f(i + 0.5) - x) * k;
  // after one day from 0 it stands at x; the start that comes back to itself follows from that
  x /= 1 - Math.exp(-DAY / tau);
  const out = new Float64Array(MINUTES);
  for (let i = 0; i < MINUTES; i++) {
    out[i] = x;
    x += (f(i + 0.5) - x) * k;
  }
  return out;
}
const layer = (l: Layer): Float64Array => periodic((m) => sunshine(m) / l.loss, (l.density * l.c * l.depth) / l.loss).map((v) => v + l.settles);
/** a table read between its minutes, round and round the clock */
const read = (table: Float64Array, minutes: number): number => {
  const m = wrap(minutes);
  const i = Math.floor(m);
  return table[i] + (table[(i + 1) % MINUTES] - table[i]) * (m - i);
};

const sand = layer(SAND);
const sea = layer(SEA);
export const sandTemp = (minutes: number): number => read(sand, minutes);
export const seaTemp = (minutes: number): number => read(sea, minutes);

/** the air takes half an hour to follow the ground */
export const AIR_LAG = 1800;
/** a difference of this many °C gives three quarters of the strongest breeze */
export const FULL = 8;
const air = periodic((m) => read(sand, m) - read(sea, m), AIR_LAG);

/**
 * The breeze near the ground, from -1 to 1. Positive: from the sea to the land (the sea breeze); negative: from the
 * land to the sea (the land breeze). The size is its strength, 1 for the strongest sea breeze of the day.
 */
export const breeze = (minutes: number): number => Math.tanh(read(air, minutes) / FULL);

export type Wind = 'sea' | 'land' | 'slack';
/** below this strength the flags hang */
export const SLACK = 0.15;
/** The breeze by its name: a breeze is named after the place it comes from. */
export const windAt = (minutes: number): Wind => {
  const w = breeze(minutes);
  return Math.abs(w) < SLACK ? 'slack' : w > 0 ? 'sea' : 'land';
};

/* ------------------------------------------------------------------ the air in the glass tank */

/** half the width of the air in the tank and its height, in metres, and how fast the air is at the ground in the strongest breeze */
export const AIR_BOX = { half: 1.03, height: 0.74, speed: 0.55 } as const;

/**
 * How the air moves at a place in the tank, in m/s (to the right, up). `X` runs from -1 at the wall over the sea to 1 at
 * the wall over the land, `Y` from 0 at the ground to 1 under the lid, `w` is the breeze. One convection cell: with the
 * stream function k sin(πY) cos(πX/2) no air is made or lost anywhere, and none passes through the walls, the ground or the lid.
 */
export function airAt(X: number, Y: number, w: number): [number, number] {
  const { half, height, speed } = AIR_BOX;
  return [w * speed * Math.cos(Math.PI * Y) * Math.cos((Math.PI * X) / 2), ((w * speed * height) / (2 * half)) * Math.sin(Math.PI * Y) * Math.sin((Math.PI * X) / 2)];
}
/** how quickly the air in the tank takes up a new breeze when the lamp is moved, in 1/s */
const TAKE_UP = 1.4;

/* ------------------------------------------------------------------ what the student finds out */

export type Arrow = 'sea' | 'land' | 'rise1' | 'rise2';
export const ARROWS: Arrow[] = ['sea', 'land', 'rise1', 'rise2'];
/** the hooks on the two pictures: near the ground, over the sea and over the land */
export type Hook = 'day-wind' | 'day-sea' | 'day-land' | 'night-wind' | 'night-sea' | 'night-land';
export const HOOKS: Hook[] = ['day-wind', 'day-sea', 'day-land', 'night-wind', 'night-sea', 'night-land'];
const rises = (a: Arrow): boolean => a === 'rise1' || a === 'rise2';

/** Whether an arrow says the right thing at a hook. The two arrows for rising air are alike, and one belongs in each picture. */
export const fits = (arrow: Arrow, hook: Hook): boolean => (rises(arrow) ? hook === 'day-land' || hook === 'night-sea' : hook === (arrow === 'sea' ? 'day-wind' : 'night-wind'));

/** the lamp is high enough, or far enough below, for the difference to be plain: sand this much warmer or cooler than the sea, in °C */
const PLAIN = { hot: 12, cold: -2 };
/** how long the smoke has to be watched in a steady breeze, in seconds */
export const WATCH = 5;

export class BreezeModel {
  minutes = 9 * 60;
  /** the breeze the air in the tank has taken up */
  flow = breeze(this.minutes);
  /** seconds the smoke has been watched in the sea breeze and in the land breeze */
  watched = { day: 0, night: 0 };
  readonly hung: Record<Arrow, Hook | null> = { sea: null, land: null, rise1: null, rise2: null };
  private felt = { hot: false, cold: false };

  /** Move the lamp to an hour. */
  turn(minutes: number): void {
    this.minutes = wrap(minutes);
    const d = this.sand - this.sea;
    if (d >= PLAIN.hot) this.felt.hot = true;
    if (d <= PLAIN.cold) this.felt.cold = true;
  }
  get sand(): number {
    return sandTemp(this.minutes);
  }
  get sea(): number {
    return seaTemp(this.minutes);
  }
  get wind(): Wind {
    return windAt(this.minutes);
  }

  /** `smoking`: the smoke stick gives off smoke in the tank */
  step(dt: number, smoking: boolean): void {
    const want = breeze(this.minutes);
    this.flow += (want - this.flow) * (1 - Math.exp(-dt * TAKE_UP));
    if (!smoking) return;
    if (this.flow > 0.6) this.watched.day += dt;
    if (this.flow < -0.25) this.watched.night += dt;
  }

  /** the thermometers have been read with the sand hot and with the sand cool */
  get warmed(): boolean {
    return this.felt.hot;
  }
  get cooled(): boolean {
    return this.felt.cold;
  }
  seen(which: 'day' | 'night'): boolean {
    return this.watched[which] >= WATCH;
  }
  get allSeen(): boolean {
    return this.seen('day') && this.seen('night');
  }

  /** Hang an arrow: 'right' and it stays, 'wrong' if it does not say what happens there, 'taken' if one hangs there already. */
  hang(arrow: Arrow, hook: Hook): 'right' | 'wrong' | 'taken' {
    if (!fits(arrow, hook)) return 'wrong';
    if (ARROWS.some((a) => a !== arrow && this.hung[a] === hook)) return 'taken';
    this.hung[arrow] = hook;
    return 'right';
  }
  /** the arrow whose turn it is with the buttons */
  get next(): Arrow | null {
    return ARROWS.find((a) => this.hung[a] === null) ?? null;
  }
  get solved(): boolean {
    return this.allSeen && this.next === null;
  }
}
