// The electromagnet crane's physics, as a model. Pure numbers, no 3D, so the unit tests can check every figure
// and direction the station shows.
//
// A coil hangs upright on a crane over a tray of paper clips. Its strength is given as the number of clips it
// can hold. What is real: the strength rises with the number of turns, with the current and with a soft-iron
// core; soft iron loses its magnetism when the current is switched off and steel keeps some; reversing the
// current reverses the poles.
//
// What is the model's own (not measured from a real electromagnet):
//   strength = 0.2 clips x current (A) x turns x a factor for the core, rounded down to whole clips. The factors
//   are 1 for soft iron, 0.5 for steel (harder to magnetise) and 0.02 for no core. A real electromagnet does not
//   lift clips in exact proportion, and a real core reaches a limit (it saturates); the numbers stay small so
//   that this model never needs one.
//   A steel core keeps half of the greatest strength it has had; soft iron keeps none.
//   Each cell is 1.5 V. A 3.0 ohm resistor is in the circuit and the thick wire's own resistance is ignored, so
//   the current does not change when turns are added.
//   The pull on the compass needle is five times the Earth's for each clip of strength.
//
// Directions, as the visitor sees the coil: x to the right, y up, z towards the visitor. With the battery the
// first way round, conventional current crosses the front of the coil from left to right. Seen from above that
// is anticlockwise, so by the right-hand grip rule (fingers curl with the current, thumb to the north pole) the
// north pole is at the top.

import { cross } from './power-motor.model';

export type Core = 'none' | 'iron' | 'steel';

export const MAGNET = {
  /** e.m.f. of one cell, in volts */
  cellVolts: 1.5,
  /** resistance of the whole circuit, in ohms */
  ohms: 3,
  minCells: 1,
  maxCells: 3,
  /** turns of wire: the coil starts with ten, and one turn of the handle winds on ten more */
  minTurns: 10,
  maxTurns: 40,
  turnStep: 10,
  /** clips held for each ampere in each turn, with a soft-iron core */
  clipsPerAmpTurn: 0.2,
  factor: { none: 0.02, iron: 1, steel: 0.5 } as Record<Core, number>,
  /** the part of its strength that a steel core keeps when the current is switched off */
  steelKeeps: 0.5,
  /** clips to be lifted */
  target: 8,
  /** clips in the tray */
  clips: 16,
  /** how strongly the coil turns the compass needle, for each clip of strength, compared with the Earth's field */
  needlePull: 5,
} as const;

/** I = V / R, in amperes, with the cells in series */
export const currentOf = (cells: number): number => (cells * MAGNET.cellVolts) / MAGNET.ohms;

/** strength with the current on, in clips (not rounded) */
export const strengthOf = (core: Core, turns: number, amps: number): number => MAGNET.clipsPerAmpTurn * amps * turns * MAGNET.factor[core];

/** whole clips that a strength can hold; the small addition only undoes rounding in the arithmetic */
export const clipsFor = (strength: number): number => Math.floor(Math.abs(strength) + 1e-6);

/** which end of the coil is the north pole: +1 the top, -1 the bottom. `sense` is +1 when the current crosses the front from left to right. */
export function northEnd(sense: 1 | -1): 1 | -1 {
  // the front of the coil is at +z and the current there runs along +x or -x, so it turns about z x (that
  // direction): with the fingers curled this way, that is where the thumb points
  const thumb = cross([0, 0, 1], [sense, 0, 0]);
  return thumb[1] > 0 ? 1 : -1;
}

/**
 * The compass needle's direction, in radians anticlockwise from the visitor's right. The needle stands on edge,
 * facing the visitor, who looks east: its red end rests pointing north, to the left. The coil's field is that
 * of a north pole at one end of the core and a south pole at the other, as for a bar magnet.
 * strength: in clips, positive with the north pole at the top. dx: how far the compass is to the right of the
 * core. fromTop, fromBottom: how far it is above the core's top end and above its bottom end.
 */
export function needleAngle(strength: number, dx: number, fromTop: number, fromBottom: number): number {
  const k = strength * MAGNET.needlePull * dx * dx;
  const t = Math.hypot(dx, fromTop) ** 3;
  const b = Math.hypot(dx, fromBottom) ** 3;
  const x = -1 + k * (dx / t - dx / b);
  const y = k * (fromTop / t - fromBottom / b);
  return Math.atan2(y, x);
}

export interface Lift {
  core: Core;
  turns: number;
  cells: number;
  /** clips lifted */
  n: number;
}

/** 'lift': a lift has been counted. The rest are the things to find out. */
export type MagnetEvent = 'lift' | 'turns' | 'current' | 'core' | 'released' | 'kept' | 'poles';

type Setting = 'turns' | 'cells' | 'core';

/** true if two lifts, or a lift and the settings now, differ in one setting and in nothing else */
export function onlyDiffer(a: Omit<Lift, 'n'>, b: Omit<Lift, 'n'>, by: Setting): boolean {
  return (['turns', 'cells', 'core'] as const).every((k) => (k === by ? a[k] !== b[k] : a[k] === b[k]));
}

export class MagnetModel {
  core: Core = 'none';
  turns: number = MAGNET.minTurns;
  cells: number = MAGNET.minCells;
  /** the battery has been turned round */
  reversed = false;
  /** the switch is closed and the circuit is complete */
  closed = false;
  /** where the magnet is */
  spot: 'tray' | 'air' | 'top' = 'top';
  /** clips on the magnet */
  hanging = 0;
  /** what the steel core has kept, in clips; positive with the north pole at the top */
  steelKept = 0;
  readonly lifts: Lift[] = [];
  /** the two lifts that showed each thing: the weaker one, then the stronger one */
  found: Record<'turns' | 'current' | 'core', [Lift, Lift] | null> = { turns: null, current: null, core: null };
  /** clips let go by the soft-iron core in the air, once it has lifted the target */
  released: number | null = null;
  /** clips on the steel core in the air before and after the switch was opened */
  kept: { before: number; after: number } | null = null;
  private poles = new Set<number>();
  private trial: Lift | null = null;
  private wasClosed = false;
  private lastStrength = 0;

  get sense(): 1 | -1 {
    return this.reversed ? -1 : 1;
  }
  /** size of the current, in amperes */
  get amps(): number {
    return this.closed ? currentOf(this.cells) : 0;
  }
  /** strength now, in clips: positive with the north pole at the top, negative with it at the bottom */
  get strength(): number {
    const kept = this.core === 'steel' ? this.steelKept : 0;
    if (!this.closed) return kept;
    const driven = strengthOf(this.core, this.turns, this.amps) * northEnd(this.sense);
    // a steel core that is already a stronger magnet, the same way round, stays as it is
    return kept * driven > 0 && Math.abs(kept) > Math.abs(driven) ? kept : driven;
  }
  get bothPoles(): boolean {
    return this.poles.size === 2;
  }
  get solved(): boolean {
    return this.found.turns !== null && this.found.current !== null && this.found.core !== null && this.released !== null && this.kept !== null && this.bothPoles;
  }
  /** is there a lift to compare with the settings now, that differs in this one thing only? */
  comparable(by: Setting): boolean {
    return this.lifts.some((l) => onlyDiffer(l, this, by));
  }
  /** has a lift been counted with the settings now? */
  get lifted(): Lift | null {
    return this.lifts.find((l) => l.core === this.core && l.turns === this.turns && l.cells === this.cells) ?? null;
  }

  private count(lift: Lift): MagnetEvent[] {
    if (this.lifted) return ['lift'];
    const out: MagnetEvent[] = ['lift'];
    for (const l of this.lifts) {
      if (l.n === lift.n) continue;
      const pair: [Lift, Lift] = l.n < lift.n ? [l, lift] : [lift, l];
      if (!this.found.turns && onlyDiffer(l, lift, 'turns')) {
        this.found.turns = pair;
        out.push('turns');
      } else if (!this.found.current && onlyDiffer(l, lift, 'cells')) {
        this.found.current = pair;
        out.push('current');
      } else if (!this.found.core && onlyDiffer(l, lift, 'core') && pair[1].core === 'iron') {
        this.found.core = pair;
        out.push('core');
      }
    }
    this.lifts.push(lift);
    return out;
  }

  /** Call whenever something has changed (every frame will do). Returns what has just happened. */
  step(): MagnetEvent[] {
    const out: MagnetEvent[] = [];
    const strength = this.strength;
    if (this.closed && this.core === 'steel') {
      const keep = strengthOf('steel', this.turns, this.amps) * MAGNET.steelKeeps;
      this.steelKept = this.steelKept * this.sense > 0 ? this.sense * Math.max(Math.abs(this.steelKept), keep) : this.sense * keep;
    }
    const was = this.hanging;
    // when the poles change ends the core's magnetism passes through zero, so clips in the air are let go
    const can = this.spot !== 'tray' && strength * this.lastStrength < 0 ? 0 : clipsFor(strength);
    this.lastStrength = strength;
    // clips are picked up only from the tray; in the air the magnet can only hold on to them or drop them
    this.hanging = this.spot === 'tray' ? can : Math.min(was, can);

    /* a lift counts when the magnet goes from the tray to the top with the switch closed and nothing changed on the way */
    if (this.spot === 'tray') {
      const fresh = clipsFor(strengthOf(this.core, this.turns, this.amps)) === this.hanging;
      this.trial = this.closed && fresh ? { core: this.core, turns: this.turns, cells: this.cells, n: this.hanging } : null;
    } else if (this.trial) {
      const t = this.trial;
      if (!this.closed || t.core !== this.core || t.turns !== this.turns || t.cells !== this.cells) this.trial = null;
      else if (this.spot === 'top') {
        out.push(...this.count(t));
        this.trial = null;
      }
    }

    /* opening the switch with the load in the air */
    if (this.wasClosed && !this.closed && this.spot === 'top') {
      if (this.core === 'iron' && was >= MAGNET.target && this.released === null) {
        this.released = was - this.hanging;
        out.push('released');
      }
      if (this.core === 'steel' && this.hanging > 0 && this.kept === null) {
        this.kept = { before: was, after: this.hanging };
        out.push('kept');
      }
    }
    this.wasClosed = this.closed;

    if (this.closed && this.core !== 'none' && !this.poles.has(this.sense)) {
      this.poles.add(this.sense);
      if (this.poles.size === 2) out.push('poles');
    }
    return out;
  }
}
