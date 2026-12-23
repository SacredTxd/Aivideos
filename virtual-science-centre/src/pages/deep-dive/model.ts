// The deep dive as plain numbers: the pressure of the sea, how strong the hull is, where every animal lives, and
// the rules of a dive (steering, the lamp's cone, the hull giving way, the fish caught in the rail, the way up).
// Nothing is drawn here, so the unit test can work every figure the page shows.
//
// The picture is measured in "units", about one pixel each. Across, a unit is only a unit. Down, the picture is
// squeezed more and more with depth (KNOTS), so a dive takes half a minute and not an hour. The gauge always
// shows the true depth of the submarine, worked back from the picture.
import { clamp, lerp, smooth } from '../../core/math';

/* ------------------------------------------------------------------ the sea */

export const SEA = {
  /** density of sea water, in kg/m³ */
  density: 1025,
  /** gravitational field strength, in N/kg */
  g: 10,
  /** pressure of the air at the surface, in Pa. The air in the cabin stays at this pressure */
  air: 100_000,
} as const;

/** The pressure of the water alone at a depth, in Pa: p = hρg. This is what the gauge in the cabin shows. */
export const waterPressure = (depth: number): number => depth * SEA.density * SEA.g;
/** The whole pressure at a depth, in Pa: the water's and the air's above it. This is what squeezes a gas. */
export const totalPressure = (depth: number): number => SEA.air + waterPressure(depth);
/** A pressure in megapascals, to two decimal places. */
export const inMPa = (pa: number): string => `${(Math.round(pa / 1e4) / 100).toFixed(2)} MPa`;

/** How many times its first volume a gas takes when it goes from one depth to another at constant temperature: p₁V₁ = p₂V₂. */
export const gasTimes = (from: number, to: number): number => totalPressure(from) / totalPressure(to);

/** What the water's temperature is about at a depth in a warm sea, in °C. Typical values, joined by straight lines. */
const WARMTH: readonly [number, number][] = [[0, 29], [50, 28], [100, 23], [200, 15], [500, 9], [1000, 4.4], [2000, 2.4], [6000, 2.2]];
export const temperature = (depth: number): number => along(WARMTH, depth);

export interface ZoneOfSea {
  id: 'sunlit' | 'twilight' | 'midnight' | 'abyss';
  name: string;
  from: number;
  to: number;
}
export const ZONES: readonly ZoneOfSea[] = [
  { id: 'sunlit', name: 'Sunlit zone', from: 0, to: 200 },
  { id: 'twilight', name: 'Twilight zone', from: 200, to: 1000 },
  { id: 'midnight', name: 'Midnight zone', from: 1000, to: 4000 },
  { id: 'abyss', name: 'The abyss', from: 4000, to: 6000 },
];
export const zoneAt = (depth: number): ZoneOfSea => ZONES.find((z) => depth < z.to) ?? ZONES[ZONES.length - 1];

/** How much daylight the picture shows at a depth, 0 to 1. The eye adapts, so it fades later than the light itself; from about 200 m the lamp is what the pilot sees by. */
const DAY: readonly [number, number][] = [[0, 1], [60, 0.92], [130, 0.62], [200, 0.3], [320, 0.11], [500, 0.035], [800, 0.008], [1000, 0]];
export const daylight = (depth: number): number => along(DAY, depth);

/** Read a list of [x, y] pairs as straight lines between them. */
export function along(list: readonly (readonly [number, number])[], x: number): number {
  if (x <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [x1, y1] = list[i];
    if (x > x1) continue;
    const [x0, y0] = list[i - 1];
    return lerp(y0, y1, (x - x0) / (x1 - x0));
  }
  return list[list.length - 1][1];
}

/* ------------------------------------------------------------------ the picture */

/** [true depth in metres, units down the picture] */
const KNOTS: readonly [number, number][] = [[0, 0], [50, 420], [200, 1000], [1000, 2550], [2000, 4050], [2600, 4950], [4200, 6700]];
const BACK: readonly [number, number][] = KNOTS.map(([d, y]) => [y, d]);
export const yAt = (depth: number): number => along(KNOTS, depth);
export const depthAt = (y: number): number => along(BACK, y);

export const WORLD = {
  /** the picture's width, in units */
  width: 5200,
  /** the submarine keeps between these */
  minX: 640,
  maxX: 5080,
  /** where it hangs by the pier when the dive begins */
  startX: 860,
  /** the pier's end */
  pierX: 560,
} as const;

/** The seabed: [units across, true depth in metres]. A reef by the pier, a slope with two terraces, and a cliff down into the deep. */
const BED: readonly [number, number][] = [
  [0, 5], [250, 6], [430, 9], [520, 20], [590, 75], [680, 190], [830, 380], [1020, 610], [1180, 715], [1500, 745], [1640, 900], [1820, 1230],
  [2020, 1560], [2160, 1655], [2700, 1690], [2850, 1780], [3000, 1850], [3560, 1940], [3660, 1990], [3700, 2300], [3730, 2900], [3790, 3700], [3900, 4200], [5200, 4200],
];
const BED_Y: readonly [number, number][] = BED.map(([x, d]) => [x, yAt(d)]);
/** Height of the seabed in the picture. A few small waves keep it from being a ruled line. */
export const floorY = (x: number): number => along(BED_Y, x) + 5 * Math.sin(x * 0.031) + 3 * Math.sin(x * 0.083 + 1);
export const DEEPEST = 4200;

/* ------------------------------------------------------------------ the hull */

/**
 * What the hull can bear. These are the exhibit's own figures: a small submarine built for 2000 m, bending beyond
 * it, and crushed at 2600 m. (Real ones are tested well past the depth they are allowed to go to.)
 */
export const HULL = {
  /** built for this depth */
  design: 2000,
  /** a word of warning this far above it */
  near: 1850,
  /** a fish gets caught in the bent rail */
  fish: 2150,
  /** the caught fish's swim bladder bursts just before the top on the way up, while it can still be seen in the water */
  burst: 7,
  /** the dents are deep and the rivets go */
  buckle: 2300,
  /** the hull gives way */
  crush: 2600,
  /** the bottom of the gauge */
  gauge: 3000,
} as const;

export type Strain = 'green' | 'amber' | 'red';
export const strainAt = (depth: number): Strain => (depth < HULL.design ? 'green' : depth < HULL.buckle ? 'amber' : 'red');
/** How far the hull is bent in at a depth: 0 as built, 1 as it gives way. */
export const flexAt = (depth: number): number => clamp((depth - HULL.design) / (HULL.crush - HULL.design), 0, 1);
/** What the hull has to bear, in Pa: the water and the air above press in, the cabin's air presses out. */
export const load = (depth: number): number => totalPressure(depth) - SEA.air;

/* ------------------------------------------------------------------ the animals */

export type AnimalId =
  | 'shark' | 'trevally' | 'sunfish' | 'swordfish' | 'hatchetfish' | 'lanternfish' | 'squid' | 'isopod' | 'siphonophore' | 'vampire'
  | 'viperfish' | 'whale' | 'anglerfish' | 'gulper' | 'hagfish' | 'dumbo' | 'seapig' | 'tripod' | 'rattail';

export interface Animal {
  id: AnimalId;
  name: string;
  /** how large it grows, in words */
  size: string;
  /** one true line for the logbook */
  line: string;
  /** where it lives in the picture: units across, true depth in metres */
  x: number;
  depth: number;
  /** stands or lies on the seabed: its height comes from the ground */
  onBed?: boolean;
  /** how it moves about its place: units across and down, and radians per second */
  roam: [number, number, number];
  /** half its width and height in the picture, for the light to fall on */
  half: [number, number];
}

/** From the surface down. Depths are within the range each is known from (sources in the builder's report). */
export const ANIMALS: readonly Animal[] = [
  { id: 'shark', name: 'Blacktip reef shark', size: 'about 1.5 m long', line: 'It hunts small fish over shallow reefs. Every fin has a black tip.', x: 1000, depth: 12, roam: [210, 10, 0.32], half: [90, 26] },
  { id: 'trevally', name: 'Bigeye trevally', size: 'about 60 cm long', line: 'By day it swims in a large school. At night it leaves the school to hunt.', x: 1180, depth: 38, roam: [150, 18, 0.26], half: [120, 60] },
  { id: 'sunfish', name: 'Ocean sunfish', size: 'up to 3 m long', line: 'It swims by sweeping its two tall fins from side to side, and dives to 200 m and deeper to feed.', x: 1980, depth: 110, roam: [120, 26, 0.17], half: [70, 90] },
  { id: 'swordfish', name: 'Swordfish', size: 'about 3 m long', line: 'It hunts in the cold twilight zone by day. A special organ keeps its brain warm there.', x: 3050, depth: 520, roam: [380, 30, 0.24], half: [130, 36] },
  { id: 'hatchetfish', name: 'Hatchetfish', size: 'under 10 cm long', line: 'Lights on its belly match the dim light from above, so hunters below cannot see its outline.', x: 1560, depth: 440, roam: [60, 14, 0.3], half: [80, 48] },
  { id: 'lanternfish', name: 'Lanternfish', size: 'most under 15 cm long', line: 'Every night huge numbers of them swim up towards the surface to feed, and go down again before day.', x: 2350, depth: 580, roam: [130, 26, 0.22], half: [120, 56] },
  { id: 'squid', name: 'Giant squid', size: 'up to 12 m long', line: 'Its eyes can be 27 cm across. They are among the largest eyes of any animal.', x: 4080, depth: 720, roam: [90, 24, 0.2], half: [170, 46] },
  { id: 'isopod', name: 'Giant isopod', size: 'about 30 cm long', line: 'This relative of the woodlouse feeds mostly on dead animals that sink to the seabed.', x: 1340, depth: 730, onBed: true, roam: [46, 0, 0.12], half: [56, 26] },
  { id: 'siphonophore', name: 'Giant siphonophore', size: 'about 40 m long', line: 'It looks like one animal but is a colony of many small ones joined in a chain, longer than a blue whale.', x: 2760, depth: 800, roam: [50, 20, 0.12], half: [300, 60] },
  { id: 'vampire', name: 'Vampire squid', size: 'about 30 cm long', line: 'It lives where the water has little oxygen, and catches sinking scraps of food on two long threads.', x: 2080, depth: 860, roam: [40, 26, 0.2], half: [64, 70] },
  { id: 'whale', name: 'Sperm whale', size: 'up to 16 m long', line: 'It breathes air, yet it dives this deep to hunt squid. It finds them in the dark by the echoes of its clicks.', x: 4500, depth: 980, roam: [170, 40, 0.11], half: [260, 80] },
  { id: 'viperfish', name: 'Viperfish', size: 'about 30 cm long', line: 'Its front teeth are so long that they do not fit inside its mouth.', x: 3420, depth: 1130, roam: [90, 20, 0.3], half: [82, 34] },
  { id: 'anglerfish', name: 'Black seadevil', size: 'up to 15 cm long', line: 'This anglerfish waits for prey to come to its lure. Bacteria living in the lure make the light. Only females have one.', x: 2380, depth: 1330, roam: [46, 20, 0.22], half: [70, 58] },
  { id: 'gulper', name: 'Gulper eel', size: 'about 75 cm long', line: 'Its huge mouth opens far wider than its body. The tip of its long tail glows.', x: 3150, depth: 1480, roam: [110, 22, 0.2], half: [170, 44] },
  { id: 'hagfish', name: 'Hagfish at a whale fall', size: 'about 50 cm long', line: 'Hagfish feed on a dead whale that sank to the seabed. One whale can feed the animals here for years.', x: 2430, depth: 1675, onBed: true, roam: [0, 0, 0.1], half: [180, 60] },
  { id: 'dumbo', name: 'Dumbo octopus', size: 'about 25 cm long', line: 'It swims just above the seabed by flapping two fins that look like ears.', x: 3000, depth: 1725, roam: [90, 12, 0.18], half: [58, 60] },
  { id: 'seapig', name: 'Sea pigs', size: 'about 10 cm long', line: 'These sea cucumbers walk over the mud on tube feet and eat the scraps of food in it.', x: 3230, depth: 1885, onBed: true, roam: [26, 0, 0.08], half: [110, 26] },
  { id: 'tripod', name: 'Tripod fish', size: 'about 30 cm long', line: 'It stands on three long fin rays, faces the current and waits for small prey to drift to it.', x: 3500, depth: 1930, onBed: true, roam: [0, 0, 0.1], half: [66, 62] },
  { id: 'rattail', name: 'Rattail', size: 'up to 1 m long', line: 'It has a swim bladder filled with gas, which keeps it from sinking, even at this depth.', x: 3640, depth: 1800, roam: [170, 18, 0.2], half: [106, 34] },
];

export interface Place {
  x: number;
  y: number;
  /** 1 facing right, -1 facing left, and between the two as it turns */
  face: number;
}
/** Where an animal is at a time. */
export function whereIs(a: Animal, t: number, out: Place = { x: 0, y: 0, face: 1 }): Place {
  const [rx, ry, w] = a.roam;
  out.x = a.x + rx * Math.sin(w * t + a.x);
  out.y = a.onBed ? floorY(out.x) : yAt(a.depth) + ry * Math.sin(w * 1.7 * t + a.depth);
  out.face = rx > 30 ? clamp(Math.cos(w * t + a.x) * 5, -1, 1) : 1;
  return out;
}

/* ------------------------------------------------------------------ the lamp */

export const LAMP = {
  /** half the angle of the cone, in radians */
  half: 0.42,
  /** how far it reaches, in units */
  reach: 470,
  /** seconds in the light before an animal is in the logbook */
  hold: 1,
} as const;

/** How well a point is lit by the lamp: 0 outside its cone, 1 near it and in the middle. */
export function lit(px: number, py: number, lx: number, ly: number, aim: number): number {
  const dx = px - lx;
  const dy = py - ly;
  const d = Math.hypot(dx, dy);
  if (d > LAMP.reach) return 0;
  if (d < 1) return 1;
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
  return (1 - smooth(LAMP.half * 0.62, LAMP.half * 1.02, off)) * (1 - smooth(LAMP.reach * 0.62, LAMP.reach, d));
}

/* ------------------------------------------------------------------ a dive */

/** half the submarine's height, with its skids: how near it comes to the seabed */
const KEEL = 50;
/** Units per second at full speed. */
export const SPEED = { across: 250, down: 190, gain: 3.2 } as const;
/** seconds from the hull giving way to the words */
export const CRUSH_TIME = 3.6;
/** seconds the fish takes from coming into sight to being caught */
export const FISH_TIME = 1.5;

export interface Steer {
  /** -1 to 1 */
  x: number;
  y: number;
  /** where the pointer wants the lamp to shine, in radians (0 right, positive down), or null to follow the way ahead */
  aim: number | null;
}

export type DiveEvent = 'zone' | 'near' | 'limit' | 'buckle' | 'eased' | 'creak' | 'rivet' | 'fish' | 'caught' | 'burst' | 'found' | 'full' | 'surface' | 'left' | 'crush' | 'over';

export class DiveModel {
  x: number = WORLD.startX;
  y = 0;
  vx = 0;
  vy = 0;
  /** seconds since the hatch was shut */
  t = 0;
  /** 1 facing right, -1 facing left; it swings over in between */
  face = 1;
  heading: 1 | -1 = 1;
  aim = 0.35;
  phase: 'dive' | 'crush' | 'over' = 'dive';
  /** seconds since the hull gave way */
  crushed = 0;
  deepest = 0;
  /** how far the hull is bent in now: it springs back only part of the way */
  dent = 0;
  rivets = 0;
  fish: 'none' | 'coming' | 'caught' | 'burst' = 'none';
  fishClock = 0;
  /** the depth where the fish was caught, in metres */
  caughtAt = 0;
  readonly found: Set<AnimalId>;
  /** the animal in the light just now, and for how long */
  watching: AnimalId | null = null;
  watched = 0;
  /** the last one written down */
  last: Animal | null = null;
  events: DiveEvent[] = [];
  private zone = 0;
  private creakIn = 0.4;
  private warned: Strain | 'near' = 'green';
  private afloat = true;
  private readonly spot: Place = { x: 0, y: 0, face: 1 };

  /** @param found the logbook so far: it goes on from dive to dive */
  constructor(found: Iterable<AnimalId> = []) {
    this.found = new Set(found);
  }

  get depth(): number {
    return depthAt(Math.max(0, this.y));
  }
  get atSurface(): boolean {
    return this.phase === 'dive' && this.y <= 1;
  }
  get full(): boolean {
    return this.found.size === ANIMALS.length;
  }
  /** where the lamp is */
  get lampX(): number {
    return this.x + this.face * 52;
  }
  get lampY(): number {
    return this.y + 24;
  }
  /** How many times its first volume the gas in the caught fish would take now. */
  get gas(): number {
    return this.fish === 'caught' || this.fish === 'burst' ? gasTimes(this.caughtAt, this.depth) : 1;
  }

  update(dt: number, steer: Steer): void {
    this.events = [];
    for (let left = Math.min(dt, 0.5); left > 1e-6; left -= 1 / 60) this.tick(Math.min(left, 1 / 60), steer);
  }

  private say(e: DiveEvent): void {
    this.events.push(e);
  }

  private tick(dt: number, steer: Steer): void {
    this.t += dt;
    if (this.phase === 'crush') {
      this.crushed += dt;
      // what is left of it sinks slowly
      this.y += 26 * dt * smooth(0.4, 1.4, this.crushed);
      if (this.crushed >= CRUSH_TIME) {
        this.phase = 'over';
        this.say('over');
      }
      return;
    }
    if (this.phase === 'over') return;
    this.move(dt, steer);
    const d = this.depth;
    this.deepest = Math.max(this.deepest, d);
    this.strain(dt, d);
    if (d >= HULL.crush) {
      this.phase = 'crush';
      this.watching = null;
      this.say('crush');
      return;
    }
    this.snag(dt, d);
    this.look(dt);
    const zone = ZONES.indexOf(zoneAt(d));
    if (zone !== this.zone) {
      this.zone = zone;
      this.say('zone');
    }
    if (this.atSurface !== this.afloat) {
      this.afloat = this.atSurface;
      this.say(this.afloat ? 'surface' : 'left');
    }
  }

  private move(dt: number, steer: Steer): void {
    const size = Math.max(1, Math.hypot(steer.x, steer.y));
    const k = 1 - Math.exp(-SPEED.gain * dt);
    this.vx += ((steer.x / size) * SPEED.across - this.vx) * k;
    this.vy += ((steer.y / size) * SPEED.down - this.vy) * k;
    // across: a gentle slope lifts it over, a cliff stops it
    const nx = clamp(this.x + this.vx * dt, WORLD.minX, WORLD.maxX);
    const rise = this.y - this.lowest(nx);
    if (rise > 0 && rise > Math.abs(nx - this.x) * 2.4 + 0.5) this.vx = 0;
    else this.x = nx;
    if (this.x <= WORLD.minX || this.x >= WORLD.maxX) this.vx = 0;
    const low = this.lowest(this.x);
    this.y += this.vy * dt;
    if (this.y > low) {
      this.y = low;
      this.vy = Math.min(0, this.vy);
    }
    if (this.y < 0) {
      this.y = 0;
      this.vy = Math.max(0, this.vy);
    }
    // the lamp: where the pointer is, or the way ahead
    let want = this.aim;
    const v = Math.hypot(this.vx, this.vy);
    if (steer.aim !== null) want = steer.aim;
    else if (v > 40) want = Math.atan2(this.vy, Math.abs(this.vx) < 24 ? this.heading * 60 : this.vx);
    const turn = Math.atan2(Math.sin(want - this.aim), Math.cos(want - this.aim));
    this.aim += turn * (1 - Math.exp(-(steer.aim !== null ? 11 : 4.5) * dt));
    const c = Math.cos(this.aim);
    if (Math.abs(c) > 0.18) this.heading = c > 0 ? 1 : -1;
    this.face += (this.heading - this.face) * (1 - Math.exp(-7 * dt));
  }

  /** the lowest the submarine can go over a place on the seabed */
  private lowest(x: number): number {
    return Math.min(floorY(x - 46), floorY(x), floorY(x + 46)) - KEEL;
  }

  private strain(dt: number, d: number): void {
    const f = flexAt(d);
    this.dent = Math.max(f, this.dent - 0.25 * dt, 0.62 * flexAt(this.deepest));
    const now = d >= HULL.buckle ? 'red' : d >= HULL.design ? 'amber' : d >= HULL.near ? 'near' : 'green';
    if (now !== this.warned) {
      const order = ['green', 'near', 'amber', 'red'];
      const deeper = order.indexOf(now) > order.indexOf(this.warned);
      this.say(deeper ? (now === 'red' ? 'buckle' : now === 'amber' ? 'limit' : 'near') : 'eased');
      this.warned = now;
    }
    if (f <= 0) return;
    this.creakIn -= dt * (0.45 + 1.9 * f);
    if (this.creakIn <= 0) {
      this.creakIn = 0.7 + 0.5 * Math.abs(Math.sin(this.t * 7.3));
      this.say('creak');
    }
    const out = Math.floor(f * 9);
    if (out > this.rivets) {
      this.rivets = out;
      this.say('rivet');
    }
  }

  /** The fish that blunders into the bent rail. */
  private snag(dt: number, d: number): void {
    if (this.fish === 'none' && d >= HULL.fish) {
      this.fish = 'coming';
      this.fishClock = 0;
      this.say('fish');
    } else if (this.fish === 'coming') {
      this.fishClock += dt;
      if (this.fishClock >= FISH_TIME) {
        this.fish = 'caught';
        this.caughtAt = d;
        this.say('caught');
      }
    } else if (this.fish === 'caught' && this.y <= yAt(HULL.burst)) {
      this.fish = 'burst';
      this.fishClock = 0;
      this.say('burst');
    } else if (this.fish === 'burst') this.fishClock += dt;
  }

  /** What the lamp falls on. */
  private look(dt: number): void {
    let best: Animal | null = null;
    let most = 0.3;
    for (const a of ANIMALS) {
      if (this.found.has(a.id) || Math.abs(a.x - this.x) > 1100) continue;
      const p = whereIs(a, this.t, this.spot);
      const up = a.onBed ? a.half[1] : 0;
      // its middle, or either end of it
      for (const s of [0, -0.6, 0.6]) {
        const k = lit(p.x + s * a.half[0], p.y - up, this.lampX, this.lampY, this.aim);
        if (k > most) [most, best] = [k, a];
      }
    }
    if (best?.id !== this.watching) {
      this.watching = best?.id ?? null;
      this.watched = 0;
    }
    if (!best) return;
    this.watched += dt;
    if (this.watched < LAMP.hold) return;
    this.found.add(best.id);
    this.last = best;
    this.watching = null;
    this.watched = 0;
    this.say('found');
    if (this.full) this.say('full');
  }
}

/* ------------------------------------------------------------------ the words */

/** What the end of a dive says, once the hull has given way. */
export const crushText = (): string =>
  `At ${HULL.crush} m the water outside pressed on the hull with ${inMPa(load(HULL.crush))} more than the air inside pressed back. That difference was larger than the hull could bear.`;

/** The way Dr Kavitha runs, from her place to the submarine: up the ramp and along the pier. */
export const KAVITHA = {
  npc: 'ocean-scientist',
  path: [[-52.6, 2.6], [-57.4, 1.2], [-61.5, 0.6]] as [number, number][],
  lines: [
    'I ran as soon as I saw the fish in your rail. Its swim bladder has burst. Let me explain what happened.',
    'Deep down, the water presses hard on the fish. The gas in its swim bladder is squeezed into a small space.',
    'On the way up the pressure falls, so the gas expands. At constant temperature, pressure × volume stays the same for the same amount of gas.',
    'This fish cannot let the gas out quickly. It came up too fast, the gas took more and more space, and the wall of the swim bladder gave way.',
    'That is why deep-sea fish are brought up slowly, or in tanks that keep the pressure high. If an animal gets caught on your submarine, take it back down.',
    'Come and try it with a model. Move the fish up and down yourself.',
  ],
};

/* ------------------------------------------------------------------ the model Dr Kavitha opens */

export const WHY = {
  /** the fish starts here, in metres */
  from: 1000,
  /**
   * The wall of the model's swim bladder gives way when the gas takes this many times its first volume. In cod, a
   * fast fall in pressure of 60 to 70 per cent did it, which is 2.5 to 3.3 times the volume.
   */
  bursts: 3,
  /** the marks beside the water: [depth in metres, how far down the picture from 0 to 1]. The top is stretched, because most of the change is there */
  scale: [[0, 0], [10, 0.13], [50, 0.27], [100, 0.4], [200, 0.55], [500, 0.77], [1000, 1]] as [number, number][],
  /** the buttons move the fish by this much of the picture */
  step: 0.05,
} as const;

/** One fish in the model. Moving it changes the pressure; once the wall has given way it stays so. */
export class WhyModel {
  /** 0 at the surface, 1 at the bottom of the picture */
  at = 1;
  burst = false;
  /** where the wall gave way, in metres */
  burstAt = 0;

  get depth(): number {
    return along(WHY.scale.map(([d, k]) => [k, d] as const), this.at);
  }
  get pressure(): number {
    return totalPressure(this.depth);
  }
  /** the volume of the gas, in times its volume at 1000 m */
  get volume(): number {
    return gasTimes(WHY.from, this.depth);
  }
  moveTo(at: number): boolean {
    this.at = clamp(at, 0, 1);
    if (this.burst || this.volume < WHY.bursts) return false;
    this.burst = true;
    // where the gas reached that space, even if the fish was moved past it in one go
    this.burstAt = (totalPressure(WHY.from) / WHY.bursts - SEA.air) / (SEA.density * SEA.g);
    return true;
  }
  again(): void {
    this.at = 1;
    this.burst = false;
    this.burstAt = 0;
  }
}
