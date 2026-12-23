// The mudskipper bench with no drawing in it: the big model fish that is worked by hand, the trips with air down
// the burrow, and the six cards that are sorted by the kind of adaptation.
//
// What is real: a giant mudskipper (Periophthalmodon schlosseri) grows to about 25 cm. It pushes itself over the mud
// on its front fins, pulls its eyes down into their sockets to wet them, keeps water in its gill chambers, takes in
// oxygen through its wet skin and the lining of its mouth, and lays its eggs in a chamber of its burrow that is
// kept full of air carried down by mouth.
// What is a model: the fish on the bench is three times life size; four swings of the fins cross the tray; its skin
// dries in well under a minute; a mouthful is 10 cm³ of air; and the eggs use 6.3 cm³ of oxygen in an hour.

export const KINDS = ['structure', 'behaviour', 'process'] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_NAME: Record<Kind, string> = { structure: 'Structure', behaviour: 'Behaviour', process: 'Body process' };
export const KIND_SAYS: Record<Kind, string> = { structure: 'a part of its body', behaviour: 'something it does', process: 'works inside its body' };

export type Find = 'fins' | 'eyes' | 'gills' | 'roll' | 'skin' | 'air';
export interface Card {
  id: Find;
  name: string;
  kind: Kind;
  /** what the hand action showed */
  says: string;
  /** why it belongs where it does */
  why: string;
}
export const CARDS: readonly Card[] = [
  { id: 'fins', name: 'Arm-like front fins', kind: 'structure', says: 'The two front fins swing back together and push the body forward, like a person on crutches.', why: 'The fins are a part of its body, so this is a structure.' },
  { id: 'eyes', name: 'Eyes on top', kind: 'structure', says: 'High eyes look out over the mud and the water. The fish pulls them down into their sockets to wet them.', why: 'The place of the eyes is part of how its body is built, so this is a structure.' },
  { id: 'gills', name: 'Closed gill chambers', kind: 'structure', says: 'The cover shuts tightly. The water it holds inside keeps the gills wet on land.', why: 'The gill chamber and its cover are parts of its body, so this is a structure.' },
  { id: 'roll', name: 'Rolls in puddles', kind: 'behaviour', says: 'It rolls over in a puddle, and its drying skin is wet again.', why: 'Rolling is something the fish does, so this is a behaviour.' },
  { id: 'skin', name: 'Oxygen through skin', kind: 'process', says: 'Oxygen dissolves in the water on the skin and diffuses into the blood just below.', why: 'Taking in oxygen by diffusion is a process of its body, not a part of it or something it does, so this is a body process.' },
  { id: 'air', name: 'Carries air to its eggs', kind: 'behaviour', says: 'A parent takes a mouthful of air, swims down and lets it go in the egg chamber.', why: 'Carrying air is something the fish does, so this is a behaviour.' },
];
export const cardOf = (id: Find): Card => CARDS.find((c) => c.id === id)!;

/** strokes of the fins to cross the tray */
export const STEPS = 4;
/** How wet the skin is, 0 to 1: where it starts, how much it loses each second and where it stops. */
export const SKIN = { start: 0.6, dries: 1 / 45, least: 0.12 } as const;
/** A mouthful of air, the part of air that is oxygen, and what the eggs use in an hour. */
export const NEST = { mouthful: 10, oxygen: 0.21, use: 6.3, trips: 3 } as const;
/** the oxygen in this many mouthfuls, in cm³ */
export const oxygenIn = (mouthfuls: number): number => mouthfuls * NEST.mouthful * NEST.oxygen;
/** mouthfuls that bring this much oxygen */
export const mouthfulsFor = (oxygen: number): number => oxygen / (NEST.mouthful * NEST.oxygen);

export class SkipperBench {
  /** how far it has come along the tray, 0 to 1 */
  along = 0;
  /** where the fins are: 0 forward, 1 swung right back */
  swing = 0;
  wet: number = SKIN.start;
  trips = 0;
  /** a mouthful of air is on its way down */
  carrying = false;
  last: Find | null = null;
  readonly found = new Set<Find>();
  readonly sorted = new Map<Find, Kind>();
  /** the card that went to the wrong column last, until the next one is placed */
  wrong: { id: Find; kind: Kind } | null = null;

  private find(id: Find): boolean {
    this.last = id;
    if (this.found.has(id)) return false;
    this.found.add(id);
    return true;
  }
  /** The fins are moved to here. Going back they push the body on; coming forward they slide over the mud. */
  fins(to: number): boolean {
    const d = to - this.swing;
    this.swing = to;
    if (d <= 0 || this.along >= 1) return false;
    this.along = Math.min(1, this.along + d / STEPS);
    if (this.along > 1 - 1e-6) this.along = 1;
    return this.along > 0.6 / STEPS && this.find('fins');
  }
  get atPuddle(): boolean {
    return this.along >= 1;
  }
  blink(): boolean {
    return this.find('eyes');
  }
  gill(): boolean {
    return this.find('gills');
  }
  /** Rolled right over in the puddle: wet again. Two things are found at once. */
  roll(): boolean {
    if (!this.atPuddle) return false;
    this.wet = 1;
    const first = this.find('roll');
    this.found.add('skin');
    this.last = 'skin';
    return first;
  }
  gulp(): boolean {
    if (this.carrying) return false;
    this.carrying = true;
    return true;
  }
  /** Let the mouthful go in the egg chamber. */
  give(): boolean {
    if (!this.carrying) return false;
    this.carrying = false;
    this.trips++;
    if (this.trips >= NEST.trips) this.find('air');
    return true;
  }
  /** the air pocket: how full, 0 to 1 */
  get pocket(): number {
    return Math.min(1, 0.22 + (0.78 * this.trips) / NEST.trips);
  }
  tick(dt: number): void {
    this.wet = Math.max(SKIN.least, this.wet - SKIN.dries * dt);
  }
  /** the next found card that has no column yet */
  get next(): Card | null {
    return CARDS.find((c) => this.found.has(c.id) && !this.sorted.has(c.id)) ?? null;
  }
  place(id: Find, kind: Kind): boolean {
    if (!this.found.has(id) || this.sorted.has(id)) return false;
    if (cardOf(id).kind !== kind) {
      this.wrong = { id, kind };
      return false;
    }
    this.wrong = null;
    this.sorted.set(id, kind);
    return true;
  }
  get allFound(): boolean {
    return this.found.size === CARDS.length;
  }
  get solved(): boolean {
    return this.sorted.size === CARDS.length;
  }
}
