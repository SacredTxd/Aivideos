// The matching game: six rounds of four drawn tongues, each to be put on its name. Plain rules, no drawing.
// A tongue is worth 10 points at the first try, 5 at the second, 2 at the third and nothing after that. A round
// without a mistake earns up to 10 more for speed. The most anyone can get is 6 x (4 x 10 + 10) = 300.
import { rng } from '../../core/math';
import { both, NAMES, tell, type Body, type Coat, type Feature, type Look, type Shape } from './names';

export type Light = 'day' | 'warm' | 'cool';

export interface Card {
  id: number;
  look: Look;
  light: Light;
  /** the seed of the drawing, so that no two tongues look quite the same */
  seed: number;
  /** the features that its name is made of */
  is: Feature[];
}
export interface Round {
  title: string;
  /** what to look at */
  ask: string;
  /** a white card lies beside each tongue */
  paper: boolean;
  /** the tongues, in the order they are laid out */
  cards: Card[];
  /** the names, in the order they are laid out: each belongs to the card with that id */
  trays: { card: number; name: string }[];
}

export const RULES = { first: 10, second: 5, third: 2, quick: 10, rounds: 6 } as const;
export const MOST = RULES.rounds * (4 * RULES.first + RULES.quick);
const POINTS = [RULES.first, RULES.second, RULES.third];

/** Points for speed in a round without a mistake: 10 up to 10 s, then one less for every 2 s more. */
export const quick = (seconds: number): number => Math.max(0, Math.min(RULES.quick, RULES.quick - Math.floor((seconds - RULES.quick) / 2)));

const look = (body: Body = 'lightred', coat: Coat = 'thin', shape: Shape = 'plain'): Look => ({ body, coat, shape });
type Draft = Omit<Round, 'cards' | 'trays'> & { of: { look: Look; is: Feature[]; light?: Light }[] };

/** pairs that look alike in one thing and differ in the other */
const PAIRS: { look: Look; is: Feature[] }[][] = [
  [
    { look: look('red', 'yellow'), is: ['red', 'yellow'] },
    { look: look('red', 'thin'), is: ['red', 'thin'] },
    { look: look('pale', 'thick'), is: ['pale', 'thick'] },
    { look: look('pale', 'thin'), is: ['pale', 'thin'] },
  ],
  [
    { look: look('red', 'peeled'), is: ['red', 'peeled'] },
    { look: look('lightred', 'peeled'), is: ['lightred', 'peeled'] },
    { look: look('purple', 'thin'), is: ['purple', 'thin'] },
    { look: look('purple', 'thick'), is: ['purple', 'thick'] },
  ],
];
const TRIOS: { look: Look; is: Feature[] }[][] = [
  [
    { look: look('pale', 'thin', 'marks'), is: ['pale', 'marks'] },
    { look: look('pale', 'thin', 'swollen'), is: ['pale', 'swollen'] },
    { look: look('red', 'peeled', 'cracks'), is: ['red', 'cracks'] },
    { look: look('red', 'yellow', 'plain'), is: ['red', 'plain'] },
  ],
  [
    { look: look('pale', 'thick', 'cracks'), is: ['pale', 'cracks'] },
    { look: look('lightred', 'yellow', 'cracks'), is: ['lightred', 'cracks'] },
    { look: look('purple', 'thin', 'marks'), is: ['purple', 'marks'] },
    { look: look('lightred', 'thick', 'marks'), is: ['lightred', 'marks'] },
  ],
];

/** The six rounds of one game. */
export function deal(seed: number): Round[] {
  const r = rng(seed);
  const shuffle = <T>(list: readonly T[]): T[] => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const lights = shuffle<Light>(['warm', 'warm', 'cool', 'day']);
  const drafts: Draft[] = [
    { title: 'Colour', ask: 'Look at the edges and the tip, where the coat is thinnest.', paper: false, of: (['pale', 'lightred', 'red', 'purple'] as const).map((b) => ({ look: look(b), is: [b] })) },
    { title: 'Coat', ask: 'Look at the layer in the middle and at the back.', paper: false, of: (['thin', 'thick', 'yellow', 'peeled'] as const).map((c) => ({ look: look('lightred', c), is: [c] })) },
    { title: 'Shape', ask: 'Look along the edges and across the top.', paper: false, of: (['plain', 'marks', 'cracks', 'swollen'] as const).map((s) => ({ look: look('lightred', 'thin', s), is: [s] })) },
    { title: 'Colour in different light', ask: 'Each lamp has its own colour. The card beside the tongue is really white, so judge the tongue against the card.', paper: true, of: (['pale', 'lightred', 'red', 'purple'] as const).map((b, i) => ({ look: look(b), is: [b], light: lights[i] })) },
    { title: 'Colour and coat', ask: 'Two things at once: the colour at the edges, and the coat in the middle.', paper: false, of: PAIRS[r() < 0.5 ? 0 : 1] },
    { title: 'Colour and shape', ask: 'The colour at the edges, and the shape. Do not let the coat mislead you.', paper: false, of: TRIOS[r() < 0.5 ? 0 : 1] },
  ];
  return drafts.map(({ of, ...round }) => {
    const cards = of.map((c, id): Card => ({ id, look: c.look, is: c.is, light: c.light ?? 'day', seed: Math.floor(r() * 1e6) }));
    const nameOf = (c: Card): string => (c.is.length > 1 ? both(c.is[0], c.is[1]) : NAMES[c.is[0]].name);
    return { ...round, cards: shuffle(cards), trays: shuffle(cards).map((c) => ({ card: c.id, name: nameOf(c) })) };
  });
}

export interface Placed {
  right: boolean;
  points: number;
  /** what to tell the student */
  say: string;
}

export class MatchGame {
  readonly rounds: Round[];
  at = 0;
  score = 0;
  /** the cards that lie on their names in this round */
  readonly done = new Set<number>();
  /** points for speed in the round that has just ended */
  bonus = 0;
  /** tongues placed right at the first try, in the whole game */
  clean = 0;
  private misses = new Map<number, number>();
  private began = 0;

  constructor(seed: number, now: number) {
    this.rounds = deal(seed);
    this.began = now;
  }

  get round(): Round {
    return this.rounds[Math.min(this.at, this.rounds.length - 1)];
  }
  get roundOver(): boolean {
    return this.done.size === this.round.cards.length;
  }
  get over(): boolean {
    return this.at >= this.rounds.length;
  }

  /** Put a card on a name; `now` in seconds. Null when there is nothing to do. */
  place(card: number, tray: number, now: number): Placed | null {
    if (this.over || this.done.has(card) || this.done.has(tray)) return null;
    const c = this.round.cards.find((x) => x.id === card);
    const t = this.round.trays.find((x) => x.card === tray);
    if (!c || !t) return null;
    const missed = this.misses.get(card) ?? 0;
    if (card !== tray) {
      this.misses.set(card, missed + 1);
      const wanted = this.round.cards.find((x) => x.id === tray)!;
      // the feature that does not fit, and how the name is to be told
      const wrong = wanted.is.find((f) => !c.is.includes(f)) ?? wanted.is[0];
      return { right: false, points: 0, say: `Not this one. ${NAMES[wrong].name}: ${NAMES[wrong].see[0].toLowerCase()}${NAMES[wrong].see.slice(1)}` };
    }
    const points = POINTS[missed] ?? 0;
    this.score += points;
    this.done.add(card);
    if (!missed) this.clean++;
    if (this.roundOver) {
      this.bonus = this.misses.size ? 0 : quick(now - this.began);
      this.score += this.bonus;
    }
    return { right: true, points, say: c.is.length > 1 ? `${t.name}. Tradition reads ${NAMES[c.is[0]].reads} from the colour, and ${NAMES[c.is[1]].reads} from the ${c.is[1] in SHAPE ? 'shape' : 'coat'}.` : tell(c.is[0]) };
  }

  next(now: number): void {
    if (!this.roundOver || this.over) return;
    this.at++;
    this.done.clear();
    this.misses.clear();
    this.bonus = 0;
    this.began = now;
  }
}
const SHAPE = { plain: 1, marks: 1, cracks: 1, swollen: 1 } as const;
