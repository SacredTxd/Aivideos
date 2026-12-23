// What the campfire station works out: how far heat gets along a steel poker and a wooden stick, how warm three
// cards get beside the fire, and which evidence belongs to conduction, convection and radiation. No three.js here.

/** the evening air, and everything that starts in it, in °C */
export const AIR = 28;
/** glowing embers, in °C (model value) */
export const EMBERS = 700;
/** the wax that holds each bead melts here, in °C (model value for candle wax) */
export const WAX = 60;
/** one second at the exhibit stands for this many seconds at the fire */
export const LAPSE = 60;

export type Rod = 'steel' | 'wood';
/** conductivity k in W/(m °C) and diffusivity a in m²/s (model values: mild steel, and dry wood along the grain) */
export const RODS: Record<Rod, { name: string; k: number; a: number }> = {
  steel: { name: 'Steel poker', k: 50, a: 1.3e-5 },
  wood: { name: 'Wooden stick', k: 0.3, a: 3.5e-7 },
};
/** both rods have this radius, in metres, and lose heat from their sides to the air at h W/(m² °C) */
export const ROD_RADIUS = 0.008;
const SIDE_LOSS = 15;
/** the beads hang at these distances from the edge of the embers, in metres */
export const BEADS = [0.05, 0.1, 0.15, 0.2, 0.25] as const;

/** The complementary error function (Abramowitz and Stegun 7.1.26, good to about 1.5 parts in 10 million). */
export function erfc(x: number): number {
  if (x < 0) return 2 - erfc(-x);
  const t = 1 / (1 + 0.3275911 * x);
  return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
}

const lossPerMetre = (rod: Rod): number => Math.sqrt((2 * SIDE_LOSS) / (RODS[rod].k * ROD_RADIUS));

/** Temperature of a rod x metres from the embers, once nothing changes any more. */
export const steadyTemp = (rod: Rod, x: number): number => AIR + (EMBERS - AIR) * Math.exp(-lossPerMetre(rod) * x);

/** Temperature of a rod x metres from the embers, t seconds after its end went in: a long rod that conducts heat along itself and loses some from its sides. */
export function rodTemp(rod: Rod, x: number, t: number): number {
  if (t <= 0) return AIR;
  const m = lossPerMetre(rod);
  const s = Math.sqrt(RODS[rod].a * t);
  const near = Math.exp(-m * x) * erfc(x / (2 * s) - m * s);
  // far from the embers the second part is a tiny number times a huge one: leave it out before it overflows
  const c = erfc(x / (2 * s) + m * s);
  const far = c > 0 && m * x < 300 ? Math.exp(m * x) * c : 0;
  return AIR + (EMBERS - AIR) * 0.5 * (near + far);
}

/** Seconds until the wax x metres from the embers melts, or Infinity if it never gets that hot. */
export function meltTime(rod: Rod, x: number): number {
  if (steadyTemp(rod, x) <= WAX) return Infinity;
  let lo = 0;
  let hi = 1e5;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (rodTemp(rod, x, mid) < WAX) lo = mid;
    else hi = mid;
  }
  return hi;
}

export const MELT: Record<Rod, number[]> = { steel: BEADS.map((x) => meltTime('steel', x)), wood: BEADS.map((x) => meltTime('wood', x)) };

export type Card = 'black' | 'white' | 'foil';
export const CARDS: Card[] = ['black', 'white', 'foil'];
/** the share of the fire's radiation each surface absorbs (model values) */
export const ABSORBS: Record<Card, number> = { black: 0.95, white: 0.6, foil: 0.1 };
/** radiation that arrives at a card 1.6 m from the middle of the fire, in W/m², and what a card loses, in W/(m² °C) (model values) */
export const ARRIVES = 500;
const CARD_LOSS = 20;
/** how quickly a card settles, in seconds */
const CARD_TAU = 90;
/** by now a card is within 1 % of its final rise */
export const CARD_SETTLED = CARD_TAU * Math.log(100);

/** What a card's thermometer ends at: absorbed power per area divided by loss per area and degree gives the rise. */
export const cardFinal = (card: Card): number => AIR + (ABSORBS[card] * ARRIVES) / CARD_LOSS;
export const cardTemp = (card: Card, t: number): number => AIR + (cardFinal(card) - AIR) * (1 - Math.exp(-t / CARD_TAU));

/** How fast the paper spiral turns, in turns a second, when it hangs r metres from the line straight up from the fire. */
export const spin = (r: number): number => {
  const v = 0.9 * Math.exp(-((r / 0.42) ** 2));
  return v < 0.01 ? 0 : v;
};

/** energy to warm water, E = m c ΔT, in joules, with c = 4200 J/(kg °C) */
export const waterEnergy = (kg: number, from: number, to: number): number => kg * 4200 * (to - from);

export type Evidence = 'beads' | 'spiral' | 'cards';
export type Tag = 'conduction' | 'convection' | 'radiation' | 'face';
export const TAGS: Tag[] = ['conduction', 'convection', 'radiation', 'face'];
/** where each tag belongs; your face, beside the fire, is warmed the way the cards are */
export const RIGHT: Record<Tag, Evidence> = { conduction: 'beads', convection: 'spiral', radiation: 'cards', face: 'cards' };

export class CampfireModel {
  /** seconds at the fire that each rod's end has been in the embers */
  rods: Record<Rod, { inside: boolean; t: number }> = { steel: { inside: false, t: 0 }, wood: { inside: false, t: 0 } };
  /** which stand each card hangs on, and for how many seconds */
  cards: Record<Card, { stand: number | null; t: number }> = { black: { stand: null, t: 0 }, white: { stand: null, t: 0 }, foil: { stand: null, t: 0 } };
  /** how far the spiral hangs from the middle of the fire */
  away = 2;
  private turned = 0;
  private done = { beads: false, spiral: false, cards: false };
  tags: Record<Tag, Evidence | null> = { conduction: null, convection: null, radiation: null, face: null };

  /** `dt` in seconds at the exhibit */
  step(dt: number): void {
    // the rods' clock runs until the last bead on the poker is down; the stick's is then level with it
    for (const r of Object.values(this.rods)) if (r.inside) r.t = Math.min(ROD_STOP, r.t + dt * LAPSE);
    for (const c of Object.values(this.cards)) if (c.stand !== null) c.t += dt * LAPSE;
    if (spin(this.away) > 0.3) this.turned += dt;
    // evidence once seen stays seen, whatever is moved afterwards
    this.done.beads ||= this.rods.steel.t >= ROD_STOP && this.rods.wood.t >= ROD_STOP;
    this.done.spiral ||= this.turned >= 2;
    this.done.cards ||= CARDS.every((c) => this.cards[c].stand !== null && this.cards[c].t >= CARD_SETTLED);
  }

  /** Push a rod's end into the embers, or pull it out. A rod that is out cools, and its beads are stuck back on. */
  push(rod: Rod, inside: boolean): void {
    const r = this.rods[rod];
    if (r.inside !== inside) r.t = 0;
    r.inside = inside;
  }

  /** how many beads have dropped from a rod */
  down(rod: Rod): number {
    return MELT[rod].filter((m) => m <= this.rods[rod].t).length;
  }

  /** Hang a card on a stand. A card that hangs there already changes places with it. */
  hang(card: Card, stand: number | null): void {
    const mine = this.cards[card];
    if (stand !== null) {
      const other = CARDS.find((c) => c !== card && this.cards[c].stand === stand);
      if (other) {
        this.cards[other].stand = mine.stand;
        this.cards[other].t = 0;
      }
    }
    if (mine.stand !== stand) mine.t = 0;
    mine.stand = stand;
  }
  freeStand(): number | null {
    return [0, 1, 2].find((s) => CARDS.every((c) => this.cards[c].stand !== s)) ?? null;
  }

  /** the student has seen this piece of evidence through */
  seen(e: Evidence): boolean {
    return this.done[e];
  }
  get allSeen(): boolean {
    return this.seen('beads') && this.seen('spiral') && this.seen('cards');
  }

  /** Hang a tag at a piece of evidence: it stays only where it belongs. */
  tag(tag: Tag, at: Evidence): boolean {
    if (RIGHT[tag] !== at) return false;
    this.tags[tag] = at;
    return true;
  }
  /** the next tag to hang */
  get next(): Tag | null {
    return TAGS.find((t) => this.tags[t] === null) ?? null;
  }
  get solved(): boolean {
    return this.next === null;
  }
}

/** the rods' clock stops here: a little after the last bead on the steel poker drops */
export const ROD_STOP = MELT.steel[MELT.steel.length - 1] + 30;
