// The diver's swim, as plain numbers: where the reef floor lies, what the diver cannot swim through, how deep
// they are, and what the depth chip says. No three.js here, so the unit tests can check every figure.
//
// A diver cannot follow the submarine to 2000 m. The swim keeps to the sunlit reef under and beside the dock:
// the sand lies about 6 m down under the pier and the platform and slopes to about 18 m at the foot of the reef.
// Beyond the buoy line the sea bed falls away, and that water is for the submarine.
import { GAUGE } from '../../stations/data/ocean/ocean-depth-gauge';
import { depthText, kPaText, liquidKPa } from '../../stations/sims/ocean/ocean-depth-gauge.model';
import { lightRGB } from '../../stations/sims/ocean/ocean-fading-light.model';
import { BAY_N, BAY_S, DECK, PIER, PLATFORM, QUAY, SEA } from './layout';

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const SWIM = {
  /** the diver's body is taken as a ball of this radius about its middle, which is this far above the feet of the upright capsule */
  body: 0.45,
  middle: 0.9,
  /** height of the upright capsule: its top never passes the surface */
  tall: 1.7,
  /** the feet stay this far above the sand */
  clear: 0.1,
  /** swimming speeds in m/s: steady, with Shift, and straight up or down */
  speed: 2,
  fast: 2.8,
  rise: 1.4,
  /** how quickly the swimmer picks up speed and glides to rest, per second */
  drag: 2.2,
  /** the reef the diver may swim over, in metres: the buoy line runs along its north and west edges */
  area: { minX: -111.5, maxX: -61.5, minZ: -29.5, maxZ: 10.5 },
  /** no diver goes deeper than this, in metres below the surface (the reef floor is shallower everywhere) */
  maxDepth: 20,
  /** the sand under the dock and at the foot of the reef, in metres below the surface */
  shallow: 6.2,
  deep: 18,
  /** the reef slopes down between these two lines, going north */
  slopeFrom: -8,
  slopeTo: -22,
} as const;

/** The ladder on the north arm of the dive platform: where it stands, and where the diver floats at its foot. */
export const LADDER = {
  x: -99,
  /** the platform's north edge */
  z: PLATFORM.north.minZ,
  /** where the student stands to take it, and is put back afterwards */
  top: { x: -99, y: DECK, z: PLATFORM.north.minZ + 1.1 },
  /** the foot of the ladder under water: feet of the upright diver */
  foot: { x: -99, y: SEA - SWIM.tall - 0.35, z: PLATFORM.north.minZ - 0.75 },
  /** how far below the surface the rails go */
  reach: 2.6,
} as const;

/** Depth of the sand below the surface at a point, in metres. Outside the swim area it carries on to the quay wall and into the deep. */
export function floorDepth(x: number, z: number): number {
  const A = SWIM.area;
  let d = SWIM.shallow + (SWIM.deep - SWIM.shallow) * smooth(SWIM.slopeFrom, SWIM.slopeTo, z);
  // ripples and hollows in the sand, smaller on the slope
  d += 0.32 * Math.sin(x * 0.41 + 1.3) * Math.cos(z * 0.47 - 0.6) + 0.14 * Math.sin(x * 1.07 + z * 0.83);
  // beyond the buoy line the sea bed falls away into the deep
  d += Math.min(30, Math.max(0, A.minZ - 0.6 - z) * 2.6) + Math.min(30, Math.max(0, A.minX - 0.6 - x) * 2.6);
  // towards the land it climbs to the foot of the quay wall
  const shore = smooth(A.maxX - 0.5, QUAY - 1.2, x);
  return d + (0.6 - d) * shore;
}

/** Height of the sand at a point, in world metres. */
export const floorY = (x: number, z: number): number => SEA - floorDepth(x, z);

/** Things the diver cannot swim through. A ball has a centre; a post stands upright from `bottom` to `top`. */
export type Solid = { kind: 'ball'; x: number; y: number; z: number; r: number } | { kind: 'post'; x: number; z: number; r: number; bottom: number; top: number };

/** Where the dock's piles stand: the same places dock.ts puts them, so the reef can carry each one on down to the sand. */
export function piles(): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (const a of [PIER, BAY_N, BAY_S, PLATFORM.east, PLATFORM.north, PLATFORM.south]) {
    const w = a.maxX - a.minX;
    const d = a.maxZ - a.minZ;
    const nx = Math.max(1, Math.round(w / 6));
    const nz = Math.max(1, Math.round(d / 5));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      if (i > 0 && i < nx && j > 0 && j < nz) continue;
      const x = a.minX + 0.4 + ((w - 0.8) * i) / nx;
      const z = a.minZ + 0.4 + ((d - 0.8) * j) / nz;
      if (x < SWIM.area.minX - 2 || x > SWIM.area.maxX + 1) continue;
      out.push({ x, z });
    }
  }
  return out;
}

/** The big coral heads and rocks of the reef: x, z, radius, and how much of the ball stands clear of the sand (0..1). */
export const HEADS: readonly { x: number; z: number; r: number; up: number; kind: 'rock' | 'brain' | 'boulder' }[] = [
  { x: -93.5, z: -12.2, r: 1.5, up: 0.55, kind: 'rock' },
  { x: -104.6, z: -13.5, r: 1.9, up: 0.5, kind: 'boulder' },
  { x: -86.8, z: -15.6, r: 1.3, up: 0.6, kind: 'rock' },
  { x: -98.2, z: -17.4, r: 1.7, up: 0.6, kind: 'brain' },
  { x: -79.4, z: -13.1, r: 1.6, up: 0.5, kind: 'boulder' },
  { x: -72.5, z: -17.8, r: 1.4, up: 0.55, kind: 'rock' },
  { x: -108.1, z: -20.6, r: 1.5, up: 0.6, kind: 'rock' },
  { x: -90.3, z: -21.2, r: 2.1, up: 0.5, kind: 'boulder' },
  { x: -66.8, z: -12.4, r: 1.2, up: 0.6, kind: 'rock' },
  { x: -82.1, z: -23.4, r: 1.3, up: 0.55, kind: 'rock' },
  { x: -101.3, z: -24.4, r: 1.6, up: 0.5, kind: 'boulder' },
  { x: -69.2, z: -23.6, r: 1.8, up: 0.5, kind: 'rock' },
];

/** centre of a coral head's ball */
export const headY = (h: { x: number; z: number; r: number; up: number }): number => floorY(h.x, h.z) + h.r * (2 * h.up - 1);

export function solids(): Solid[] {
  const out: Solid[] = HEADS.map((h) => ({ kind: 'ball' as const, x: h.x, y: headY(h), z: h.z, r: h.r }));
  for (const p of piles()) out.push({ kind: 'post', x: p.x, z: p.z, r: 0.3, bottom: floorY(p.x, p.z) - 0.5, top: SEA + 1 });
  return out;
}

/** The things on the reef a diver can find by swimming close: names only. The turtle and the ray move; these are where they start. */
export const FINDS: readonly { id: string; name: string; x: number; z: number; within: number }[] = [
  { id: 'reef-clam', name: 'Giant clam', x: -88.6, z: -10.4, within: 3 },
  { id: 'reef-sea-fan', name: 'Sea fan', x: -95.6, z: -14.9, within: 3 },
  { id: 'reef-brain-coral', name: 'Brain coral', x: -98.2, z: -17.4, within: 3.6 },
  { id: 'reef-ray', name: 'Ray', x: -85, z: -27.3, within: 3.2 },
  { id: 'reef-turtle', name: 'Sea turtle', x: -84, z: -16, within: 3.6 },
];

/** what `host.did` is told when the diver first reaches the reef floor */
export const SWIM_VISIT = 'ocean-swim';

/** Depth of the diver, in metres below the surface, from the height of the feet of the upright capsule. */
export const diverDepth = (feetY: number): number => Math.max(0, SEA - (feetY + SWIM.middle));

export type Turned = 'deep' | 'edge' | null;

/**
 * How far the middle of the body keeps from the sand below and from the surface above, in metres. Upright
 * (tilt 0) the feet stay just clear of the sand and the top of the head just under the surface; lying flat
 * (tilt of a quarter turn or more) only the body's own half-thickness is needed.
 */
export function room(tilt: number): { below: number; above: number } {
  const up = Math.max(0, Math.cos(tilt));
  return { below: SWIM.body + (SWIM.middle + SWIM.clear - SWIM.body) * up, above: SWIM.body + (SWIM.tall - SWIM.middle - SWIM.body) * up };
}

/**
 * Keep a diver inside the water over the reef. `p` is the feet of the upright capsule; it is moved in place.
 * `tilt` is how far the body lies forward, in radians from upright (see room).
 * Returns 'deep' when the buoy line at the deep edges turned the diver back, 'edge' for the other edges.
 */
export function confine(p: { x: number; y: number; z: number }, shapes: readonly Solid[], tilt = 0): Turned {
  const A = SWIM.area;
  let turned: Turned = null;
  // the edges of the reef: the buoy line to the north and west, the quay and the open sand to the east and south
  if (p.x < A.minX || p.z < A.minZ) turned = 'deep';
  else if (p.x > A.maxX || p.z > A.maxZ) turned = 'edge';
  p.x = clamp(p.x, A.minX, A.maxX);
  p.z = clamp(p.z, A.minZ, A.maxZ);

  // rocks, coral heads and the dock's piles. Two of them can stand close together, so being pushed out of one
  // may mean being pushed out of its neighbour as well: go round until nothing moves.
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const s of shapes) {
      const cy = p.y + SWIM.middle;
      const min = s.r + SWIM.body;
      if (s.kind === 'post') {
        if (cy < s.bottom - SWIM.body || cy > s.top + SWIM.body) continue;
        const dx = p.x - s.x;
        const dz = p.z - s.z;
        const d = Math.hypot(dx, dz);
        if (d >= min - 1e-9) continue;
        const k = d > 1e-6 ? min / d : 0;
        p.x = s.x + (d > 1e-6 ? dx * k : min);
        p.z = s.z + dz * k;
      } else {
        const dx = p.x - s.x;
        const dy = cy - s.y;
        const dz = p.z - s.z;
        const d = Math.hypot(dx, dy, dz);
        if (d >= min - 1e-9) continue;
        const k = d > 1e-6 ? min / d : 0;
        p.x = s.x + dx * k;
        p.y = s.y + (d > 1e-6 ? dy * k : min) - SWIM.middle;
        p.z = s.z + dz * k;
      }
      moved = true;
    }
    if (!moved) break;
  }

  // the sand below, the surface above, and never deeper than a diver goes
  const r = room(tilt);
  const lowest = Math.max(floorY(p.x, p.z) + r.below, SEA - SWIM.maxDepth) - SWIM.middle;
  if (p.y < lowest) p.y = lowest;
  const highest = SEA - r.above - SWIM.middle;
  if (p.y > highest) p.y = highest;
  return turned;
}

/** Keep the camera in the water: under the surface, over the sand, and out of the rocks and coral heads. */
export function confineCamera(p: { x: number; y: number; z: number }, shapes: readonly Solid[] = []): void {
  for (const s of shapes) {
    if (s.kind !== 'ball') continue;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const dz = p.z - s.z;
    const d = Math.hypot(dx, dy, dz);
    const min = s.r + 0.35;
    if (d >= min || d < 1e-6) continue;
    p.x = s.x + (dx * min) / d;
    p.y = s.y + (dy * min) / d;
    p.z = s.z + (dz * min) / d;
  }
  const low = floorY(p.x, p.z) + 0.35;
  if (p.y < low) p.y = low;
  if (p.y > SEA - 0.3) p.y = SEA - 0.3;
}

/** True while a point lies in the water the diver may be in (with a little slack): a diver moved outside it has left the swim. */
export function inWater(p: { x: number; y: number; z: number }): boolean {
  const A = SWIM.area;
  return p.y < SEA - 1 && p.x > A.minX - 2 && p.x < A.maxX + 2 && p.z > A.minZ - 2 && p.z < A.maxZ + 2;
}

/** Liquid pressure on the diver in kPa: p = hρg, with the depth gauge station's seawater and g. */
export const diverPressure = (depth: number): number => liquidKPa(depth);

/** The depth chip while swimming: the depth to 0.1 m and the liquid pressure, in the depth gauge station's words and figures. */
export function swimGauge(feetY: number): { label: string; value: string } {
  // the pressure is worked from the depth as shown, in whole pascals (1025 Pa for each tenth of a metre), so the
  // two figures always agree and a figure that ends in 5 is rounded up, never left to the last bit of a fraction
  const tenths = Math.round(diverDepth(feetY) * 10);
  const pascals = Math.round((tenths * GAUGE.density * GAUGE.g) / 10);
  // a figure and its unit are never parted where the chip is narrow: the line breaks only at the dot
  const whole = (text: string): string => text.replace(/ /g, '\u00a0');
  return { label: 'Depth · liquid\u00a0pressure', value: `${whole(depthText(tenths / 10))} · ${whole(kPaText(Math.floor((pascals + 50) / 100) / 10))}` };
}

/**
 * The sunlight left at a depth as the picture shows it, each part from 0 to 1 (the Fading light station's
 * figures). The eye adapts, so the picture fades more gently than the light; the balance of colours is kept.
 */
export function seaLight(depth: number): [number, number, number] {
  const [r, g, b] = lightRGB(depth);
  const most = Math.max(r, g, b, 1e-12);
  const k = Math.pow(most, 0.45) / most;
  return [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)];
}

/** how much brighter the picture is drawn than the light really is at a depth (see seaLight) */
export function eyeGain(depth: number): number {
  const [r, g, b] = lightRGB(depth);
  const most = Math.max(r, g, b, 1e-12);
  return Math.pow(most, 0.45) / most;
}
