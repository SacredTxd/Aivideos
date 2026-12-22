// Burning jet fuel: a test burner whose air hole is opened and closed, and an equation balanced with number
// tiles. Pure numbers, no 3D, so the unit tests can check every figure the station shows.
//
// The burner. `air` is how far the air hole is open, from 0 to 1.
//   air above 0.7: plenty of oxygen, complete combustion. The flame is clean and blue; the products are carbon
//     dioxide and water.
//   air below 0.3: not enough oxygen, incomplete combustion. The flame is yellow and smoky; soot (carbon)
//     coats the plate and the carbon monoxide detector sounds. Water still forms.
//   Water is a product whenever a hydrocarbon burns, complete or not, so a mist gathers on the cold plate
//   under either flame.
//   in between the flame is part blue, part yellow, and the station counts it as neither.
//
// The equation:  a C₁₂H₂₆ + b O₂ → c CO₂ + d H₂O   (an empty box counts as 1, as in any equation)
//   carbon atoms:    12a on the left,  c on the right
//   hydrogen atoms:  26a on the left,  2d on the right
//   oxygen atoms:    2b on the left,   2c + d on the right
//   With a = 1: c = 12, d = 13, and oxygen needs 2b = 37, which no whole number gives. Doubling everything:
//   a = 2, c = 24, d = 26, 2b = 48 + 26 = 74, b = 37. Each side: 24 C, 52 H, 74 O.
import { FUEL as F } from '../../data/plane/plane-jet-fuel';

/** The number tile in each of the four boxes, in front of C₁₂H₂₆, O₂, CO₂ and H₂O; null for an empty box. */
export type Slots = (number | null)[];

export interface Count {
  left: number;
  right: number;
}

/** Atoms of each element on the two sides of the equation. An empty box counts as 1. */
export function atoms(slots: Slots): { C: Count; H: Count; O: Count } {
  const [a, b, c, d] = slots.map((n) => n ?? 1);
  return {
    C: { left: F.carbon * a, right: c },
    H: { left: F.hydrogen * a, right: 2 * d },
    O: { left: 2 * b, right: 2 * c + d },
  };
}

export function balanced(slots: Slots): boolean {
  const n = atoms(slots);
  return n.C.left === n.C.right && n.H.left === n.H.right && n.O.left === n.O.right;
}

export type Flame = 'yellow' | 'mixed' | 'blue';

export const flameOf = (air: number): Flame => (air < F.yellowBelow ? 'yellow' : air > F.blueAbove ? 'blue' : 'mixed');

export class FuelModel {
  /** how far open the air hole is, 0 to 1: the burner is lit with the hole closed */
  air = 0;
  /** the tile in each box of the equation */
  slots: Slots = [null, null, null, null];
  /** what has gathered on the cold plate, 0 to 1 */
  soot = 0;
  mist = 0;
  /** the two finds at the burner */
  seenYellow = false;
  seenBlue = false;
  /** where a button is swinging the lever to, if one is */
  private airTo: number | null = null;
  /** seconds the flame has been yellow without a break, and blue without a break */
  private yellowFor = 0;
  private blueFor = 0;

  get flame(): Flame {
    return flameOf(this.air);
  }

  /** the carbon monoxide detector sounds once the yellow flame has burned for a moment */
  get alarm(): boolean {
    return this.yellowFor >= F.alarmTime;
  }

  get balanced(): boolean {
    return balanced(this.slots);
  }

  get solved(): boolean {
    return this.seenYellow && this.seenBlue && this.balanced;
  }

  get moving(): boolean {
    return this.airTo !== null;
  }

  /** The hand has the lever. */
  setAir(air: number): void {
    this.airTo = null;
    this.air = Math.min(1, Math.max(0, air));
  }

  /** A button: swing the lever to open (1) or closed (0). */
  swing(to: 0 | 1): void {
    this.airTo = to;
  }

  /** Which box a tile is in, or -1 if it is on the rack. */
  where(tile: number): number {
    return this.slots.indexOf(tile);
  }

  /** Put a tile in a box. A tile already there goes back to the rack. */
  place(tile: number, slot: number): void {
    if (!(F.tiles as readonly number[]).includes(tile) || slot < 0 || slot > 3) return;
    this.take(tile);
    this.slots[slot] = tile;
  }

  /** Take a tile back to the rack. */
  take(tile: number): void {
    const at = this.where(tile);
    if (at >= 0) this.slots[at] = null;
  }

  /** The first empty box, or -1 if all four are full. */
  firstEmpty(): number {
    return this.slots.indexOf(null);
  }

  /** A button: change a box to the next larger tile still on the rack; after the largest, empty the box. */
  cycle(slot: number): void {
    const now = this.slots[slot] ?? 0;
    const next = F.tiles.find((t) => t > now && this.where(t) < 0);
    this.slots[slot] = next ?? null;
  }

  step(dt: number): void {
    if (this.airTo !== null) {
      const d = this.airTo - this.air;
      const most = dt / F.leverTime;
      if (Math.abs(d) <= most) {
        this.air = this.airTo;
        this.airTo = null;
      } else this.air += Math.sign(d) * most;
    }
    const flame = this.flame;
    this.yellowFor = flame === 'yellow' ? this.yellowFor + dt : 0;
    this.blueFor = flame === 'blue' ? this.blueFor + dt : 0;
    // soot (carbon) forms only in the yellow flame and stays on the plate; water forms whenever the fuel burns,
    // complete or not, so the mist gathers under every flame
    if (flame === 'yellow') this.soot = Math.min(1, this.soot + dt / F.sootTime);
    this.mist = Math.min(1, this.mist + dt / F.mistTime);
    if (this.soot >= 1 && this.alarm) this.seenYellow = true;
    if (this.blueFor >= F.mistTime) this.seenBlue = true;
  }
}
