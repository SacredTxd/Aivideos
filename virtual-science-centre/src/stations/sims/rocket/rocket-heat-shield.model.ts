// The physics of the Heat shield station. Pure numbers, no 3D, so the unit tests can check every figure.
//
// The rig: a tile stands between a hot block, which holds the tile's hot face at 600 °C, and the cabin wall,
// an aluminium plate that starts at 30 °C. Every tile has the same area A and thickness d, so the only thing
// that changes from test to test is the material.
//
// Conduction: the rate at which energy passes through the tile is
//   P = k A (T_hot - T_wall) / d
// where k is the material's thermal conductivity: proportional to k and to the temperature difference between
// the two faces. All of that energy warms the wall (heat capacity C = mass x specific heat capacity), so the
// wall's temperature climbs towards 600 °C, fast at first and slower as the difference shrinks:
//   T_wall(t) = T_hot - (T_hot - T_start) x e^(-t / tau),  tau = C d / (k A)
//
// What is left out, to keep the comparison clean: the energy the tile itself takes in while it warms up, any
// energy the wall loses to the air in 15 s, and the fall in the hot block's own temperature (it is heavy, and
// the burner keeps heating it). These make a real test slower, most of all for the poor conductors, so they
// do not change the order of the tiles.
import { SHIELD } from '../../data/rocket/rocket-heat-shield';

export type MaterialId = (typeof SHIELD.materials)[number]['id'];
export const MATERIAL_IDS: readonly MaterialId[] = SHIELD.materials.map((m) => m.id);

export const materialOf = (id: MaterialId) => SHIELD.materials.find((m) => m.id === id)!;

/** Area of a tile's face, in m². */
export const TILE_AREA = SHIELD.tile.side * SHIELD.tile.side;

/** Heat capacity of the cabin wall, in J/°C: mass x specific heat capacity. */
export const WALL_CAPACITY = SHIELD.wall.mass * SHIELD.wall.specificHeatCapacity;

/** Rate of energy transfer through a tile by conduction, in watts, for the temperatures of its two faces in °C. */
export const conductionRate = (k: number, hot: number, cold: number): number => (k * TILE_AREA * (hot - cold)) / SHIELD.tile.thickness;

/** How long the wall takes to close 63% of the gap to the hot block, in seconds. */
export const timeConstant = (k: number): number => (WALL_CAPACITY * SHIELD.tile.thickness) / (k * TILE_AREA);

/** Temperature of the cabin wall, in °C, after `seconds` of heating through a tile of conductivity k. */
export const wallAfter = (k: number, seconds: number, start: number = SHIELD.start): number => SHIELD.hot - (SHIELD.hot - start) * Math.exp(-seconds / timeConstant(k));

/** The reading at the end of a full test of one material, in °C. */
export const resultOf = (id: MaterialId): number => wallAfter(materialOf(id).k, SHIELD.seconds);

/** The poorest thermal conductor of the set: the one to fit to the capsule. */
export const BEST: MaterialId = SHIELD.materials.reduce((a, b) => (b.k < a.k ? b : a)).id;

/** How fast the wall is cooled back to the air's temperature between tests, by a fan: the time to lose 63% of the difference, in seconds. */
const COOLING = 0.2;

export class ShieldModel {
  /** the tile in the slot, and the tile fitted to the capsule */
  slot: MaterialId | null = null;
  fitted: MaterialId | null = null;
  /** true while the hot block is pressed against the tile and the clock is running */
  heating = false;
  /** seconds since the hot block was pushed on */
  time = 0;
  /** temperature of the cabin wall, in °C */
  wall: number = SHIELD.start;
  /** the wall's reading at the end of each finished test, by material */
  readonly results = new Map<MaterialId, number>();
  /** set for one step when a test finishes */
  justFinished: MaterialId | null = null;

  /** Put a tile in the slot (or take it out with null). Not while a test is running. */
  place(id: MaterialId | null): boolean {
    if (this.heating) return false;
    if (id !== null && this.fitted === id) this.fitted = null;
    this.slot = id;
    return true;
  }

  /** Fit a tile to the capsule (or take it off with null). Not the tile that is being heated. */
  fit(id: MaterialId | null): boolean {
    if (this.heating && id === this.slot) return false;
    if (id !== null && this.slot === id) this.slot = null;
    this.fitted = id;
    return true;
  }

  /** true once the wall is back at the air's temperature and a test can start */
  get ready(): boolean {
    return !this.heating && this.wall <= SHIELD.start;
  }

  /** Push the hot block against the tile. Needs a tile in the slot and a wall that has cooled. */
  press(): boolean {
    if (this.slot === null || !this.ready) return false;
    this.heating = true;
    this.time = 0;
    return true;
  }

  /** Rate of energy transfer through the tile at this moment, in watts. */
  get rate(): number {
    return this.heating && this.slot ? conductionRate(materialOf(this.slot).k, SHIELD.hot, this.wall) : 0;
  }

  /** The tested tile that kept the wall coolest, or null before any test. */
  get coolest(): MaterialId | null {
    let best: MaterialId | null = null;
    for (const [id, t] of this.results) if (best === null || t < this.results.get(best)!) best = id;
    return best;
  }

  /** Enough tiles tested, and the poorest conductor, itself tested, fitted to the capsule. */
  get solved(): boolean {
    return this.results.size >= SHIELD.need && this.fitted === BEST && this.results.has(BEST);
  }

  step(dt: number): void {
    this.justFinished = null;
    if (this.heating && this.slot) {
      this.time = Math.min(SHIELD.seconds, this.time + dt);
      this.wall = wallAfter(materialOf(this.slot).k, this.time);
      if (this.time >= SHIELD.seconds) {
        this.results.set(this.slot, this.wall);
        this.justFinished = this.slot;
        this.heating = false;
      }
    } else if (this.wall > SHIELD.start) {
      this.wall = SHIELD.start + (this.wall - SHIELD.start) * Math.exp(-dt / COOLING);
      if (this.wall - SHIELD.start < 0.05) this.wall = SHIELD.start;
    }
  }
}
