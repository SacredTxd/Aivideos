// Digestive defender on plain numbers: one meal, the enzymes and what each of them digests, the queues of food in five
// lanes, and the points. No three.js here: the unit tests check every enzyme with every food and every figure.
//
// The same pieces of food go through the whole ride. What is not digested in the mouth goes on to the stomach, and what
// is not digested there goes on to the small intestine. The first thing in a lane takes the spray: if the enzyme does
// not fit it, nothing happens, and the food behind it is out of reach until the first one has gone past the car.
import { clamp, rng } from '../../core/math';

/** The nutrient, or the fibre, that a piece of the meal stands for. */
export type Base = 'starch' | 'protein' | 'fat' | 'fibre';
/** What a piece is now. `droplets`: fat after bile has broken it up; it is still fat. */
export type Kind = Base | 'maltose' | 'polypeptide' | 'droplets';
export type Enzyme = 'amylase' | 'maltase' | 'protease' | 'lipase';
/** What can be sprayed: the enzymes, and bile, which is not an enzyme. */
export type Tank = Enzyme | 'bile';
export type StageId = 'mouth' | 'stomach' | 'intestine';

export const TANKS: Tank[] = ['amylase', 'maltase', 'protease', 'lipase', 'bile'];
export const TANK_NAMES: Record<Tank, string> = { amylase: 'Amylase', maltase: 'Maltase', protease: 'Protease', lipase: 'Lipase', bile: 'Bile' };
/** The name of a tank in a stage. The amylase of the mouth is the one in saliva, and it is still that one in the stomach. */
export const tankName = (tank: Tank, stage: StageId): string => (tank === 'amylase' && stage !== 'intestine' ? 'Salivary amylase' : TANK_NAMES[tank]);
export const KIND_NAMES: Record<Kind, string> = { starch: 'Starch', protein: 'Protein', fat: 'Fat', fibre: 'Fibre', maltose: 'Maltose', polypeptide: 'Polypeptide', droplets: 'Fat droplets' };

/* ---------------------------------------------------------------------------------------- what digests what */

export interface Step {
  /** what the piece becomes; null once it is digested as far as it goes, and the villi absorb it */
  to: Kind | null;
  points: number;
  /** how many sprays it takes */
  sprays: number;
  /** what is shown when it is done */
  text: string;
}
/** points for each step of digestion */
export const POINTS = 10;
/** sprays of lipase for one large drop of fat; a drop that bile has broken up takes one */
export const DROP = 3;

export const DIGESTS: Record<Tank, Partial<Record<Kind, Step>>> = {
  amylase: { starch: { to: 'maltose', points: POINTS, sprays: 1, text: 'Starch digested to maltose' } },
  maltase: { maltose: { to: null, points: POINTS, sprays: 1, text: 'Maltose digested to glucose' } },
  protease: {
    protein: { to: 'polypeptide', points: POINTS, sprays: 1, text: 'Protein digested to polypeptides' },
    polypeptide: { to: null, points: POINTS, sprays: 1, text: 'Polypeptides digested to amino acids' },
  },
  lipase: {
    fat: { to: null, points: POINTS, sprays: DROP, text: 'Fat digested to fatty acids and glycerol' },
    droplets: { to: null, points: POINTS, sprays: 1, text: 'Fat digested to fatty acids and glycerol' },
  },
  bile: { fat: { to: 'droplets', points: 0, sprays: 1, text: 'Bile broke the drop into small droplets' } },
};

/** Why nothing happened to a food. */
export function nothing(tank: Tank, kind: Kind, stage: StageId = 'intestine'): string {
  if (tank === 'bile') {
    if (kind === 'droplets') return 'This fat is in small droplets already. Now use lipase.';
    return 'Bile is not an enzyme. It only breaks up large drops of fat.';
  }
  if (kind === 'fibre') return 'The body makes no enzyme that digests fibre.';
  if (DIGESTS[tank][kind]) return 'It is digested further on, in the small intestine.';
  const what: Record<Exclude<Kind, 'fibre'>, string> = { starch: 'starch', protein: 'proteins', fat: 'fats', maltose: 'maltose', polypeptide: 'polypeptides', droplets: 'fats' };
  return `${tankName(tank, stage)} does not digest ${what[kind]}.`;
}

/* ------------------------------------------------------------------------------------------------- the meal */

/** the pieces of one meal: always the same number, so that the most that can be scored is always the same */
export const MEAL: Record<Base, number> = { starch: 8, protein: 6, fat: 4, fibre: 6 };
/** how the pieces come in each of the three mouthfuls of a stage */
export const WAVES: Record<Base, number>[] = [
  { starch: 3, protein: 2, fat: 1, fibre: 2 },
  { starch: 3, protein: 2, fat: 1, fibre: 2 },
  { starch: 2, protein: 2, fat: 2, fibre: 2 },
];
export const BASES: Base[] = ['starch', 'protein', 'fat', 'fibre'];
export const LANES = 5;

export interface Piece {
  readonly id: number;
  readonly base: Base;
  /** which of the foods of its sort it is: bread or rice, chicken or fish, butter or oil, celery or a leaf */
  readonly look: 0 | 1;
  kind: Kind;
  lane: number;
  /** metres in front of the car; less than nothing once it has gone past */
  d: number;
  /** sprays of lipase that a large drop of fat has taken */
  hits: number;
  /** `ahead` in its lane, `past` the car and on the way to the next stage, or `absorbed` by the villi */
  at: 'ahead' | 'past' | 'absorbed';
}

/** what is said of a food the first time it is met: a food holds several nutrients at once */
export const RICH: Record<Base, string> = { starch: 'rich in starch', protein: 'rich in protein', fat: 'rich in fat', fibre: 'rich in fibre' };
/** The foods by name. */
export const FOODS: Record<Base, [string, string]> = {
  starch: ['Bread', 'Rice'],
  protein: ['Chicken', 'Fish'],
  fat: ['Butter', 'Oil'],
  fibre: ['Celery', 'Leaf'],
};

/* ----------------------------------------------------------------------------------------------- the stages */

export interface Stage {
  id: StageId;
  name: string;
  tanks: Tank[];
  /** metres a second at which the car comes up to the food */
  speed: number;
  /** metres to the first food, from one mouthful to the next, and between two foods in a queue */
  lead: number;
  wave: number;
  gap: number;
}
export const STAGES: Stage[] = [
  { id: 'mouth', name: 'Mouth', tanks: ['amylase'], speed: 3.04, lead: 19, wave: 20, gap: 4.2 },
  { id: 'stomach', name: 'Stomach', tanks: ['protease'], speed: 3.04, lead: 19, wave: 20, gap: 4.2 },
  { id: 'intestine', name: 'Small intestine', tanks: ['amylase', 'maltase', 'protease', 'lipase', 'bile'], speed: 1.75, lead: 21, wave: 27, gap: 4.2 },
];
/** rows of food in one mouthful */
export const ROWS = 3;
/** how much faster the car goes once nothing is left that this stage can digest */
export const HURRY = 2.6;
/** metres from the first food to the end of a stage: the last row has gone past */
export const lengthOf = (s: Stage): number => s.lead + (WAVES.length - 1) * s.wave + (ROWS - 1) * s.gap + 1.5;
/** seconds of a stage without any hurry */
export const secondsOf = (s: Stage): number => lengthOf(s) / s.speed;

/** metres a second of a spray, how far it reaches, and seconds to the next one: after a wasted spray it takes longer */
export const SPRAY = { speed: 26, reach: 25, rest: 0.42, waste: 1.3 } as const;
/** metres in front of the car at which a mouthful is stirred, and seconds it takes */
export const STIR = { at: 10.5, long: 0.9 } as const;

/** so many digested one after the other without a wasted spray are a run, and what a run is worth */
export const RUN = 5;
export const BONUS = 5;

/** steps of digestion in the whole meal: starch and protein take two each, fat one, fibre none */
export const ALL_STEPS = 2 * MEAL.starch + 2 * MEAL.protein + MEAL.fat;
export const MAX_SCORE = ALL_STEPS * POINTS + Math.floor(ALL_STEPS / RUN) * BONUS;

/* ------------------------------------------------------------------------------------------- what is said */

/** The lines at the top of the screen, one after the other in a stage. */
export const LINES = {
  start: 'Into the car. It runs in over the tongue, and then the food comes towards you.',
  mouth: [
    'Saliva contains salivary amylase. Aim at a lane with starch in front, and spray.',
    'The first food in a lane takes the spray. Other food blocks the starch behind it.',
    'Food stays in the mouth for only a short time, so much of the starch goes on undigested.',
  ],
  swallow: 'You swallow. The epiglottis covers the opening of the windpipe.',
  drop: 'Peristalsis: muscles of the wall contract and relax in waves and push the food along.',
  stomach: [
    'Gastric juice contains hydrochloric acid and protease (pepsin), which works best at about pH 2.',
    'The acid stops the action of the amylase from the saliva. Digest the protein here.',
    'Your car digests only protein here. Starch, fat and fibre block the lanes.',
  ],
  gate: 'The pyloric sphincter opens and lets the food into the small intestine.',
  intestine: [
    'Pancreatic juice contains amylase, protease and lipase. The small intestine itself makes maltase.',
    'Bile breaks large drops of fat into small droplets. The total surface is larger, so lipase works faster.',
    'Bile and pancreatic juice are alkaline and neutralise the acid from the stomach.',
    'The villi absorb glucose and amino acids into the blood capillaries.',
    'Fatty acids and glycerol are absorbed too. Inside the villi they form fats again, which enter the lacteals.',
  ],
  fibre: 'The human body makes no enzyme that digests fibre. Fibre adds bulk and leaves the body in the faeces.',
  empty: 'No food in reach in this lane.',
  slow: 'Lipase works slowly on a large drop. Bile breaks it up first.',
  run: `${RUN} digested in a row: +${BONUS}`,
  made: { maltose: 'made from starch', polypeptide: 'made from protein', droplets: 'broken up by bile' },
} as const;

/** Why a tank is not filled in a stage. */
export function outOfUse(tank: Tank, stage: StageId): string {
  if (stage === 'stomach' && tank === 'amylase') return 'the acid stops it';
  return stage === 'stomach' ? 'empty in the stomach' : 'empty in the mouth';
}

/** What goes on from a stage, for its card. */
export function wentOn(stage: StageId, left: { kind: Kind; count: number }[]): string {
  const n = left.reduce((sum, x) => sum + x.count, 0);
  if (stage === 'intestine') return n ? `The fibre and ${n} other ${n === 1 ? 'piece' : 'pieces'} went on into the large intestine.` : 'The fibre went on into the large intestine. All the rest was digested.';
  const [what, made] = stage === 'mouth' ? ['starch', 'maltose'] : ['protein', 'polypeptides'];
  return n ? `${n} ${n === 1 ? 'piece' : 'pieces'} of ${what} went on undigested.` : `All the ${what} went on as ${made}.`;
}

/* ------------------------------------------------------------------------------------------------- the game */

export type Happening =
  | { type: 'spray'; tank: Tank; lane: number }
  | { type: 'digest'; piece: Piece; from: Kind; step: Step; tank: Tank }
  /** lipase has worked on a large drop, but not all of it yet */
  | { type: 'soften'; piece: Piece; tank: Tank }
  | { type: 'nothing'; piece: Piece; tank: Tank; text: string }
  | { type: 'empty'; lane: number; tank: Tank }
  | { type: 'past'; piece: Piece }
  | { type: 'stir'; wave: number }
  | { type: 'run'; points: number }
  | { type: 'end' };

export interface Shot {
  tank: Tank;
  lane: number;
  /** metres in front of the car */
  d: number;
}

export interface Tally {
  points: number;
  /** pieces that this stage could have digested, and how many of them it did */
  could: number;
  did: number;
}

function shuffled<T>(list: T[], R: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Slot {
  lane: number;
  row: number;
}
/** how many stand one behind the other in the five lanes of a mouthful, before they are mixed */
const DEPTHS = [3, 2, 2, 1, 0];

/**
 * Lays one mouthful out in queues. At least one food that this stage digests stands free in front, and at least one
 * stands behind a food that it does not digest.
 */
function queues(ids: number[], target: (id: number) => boolean, R: () => number): Map<number, Slot> {
  for (let tries = 0; ; tries++) {
    const depth = shuffled(DEPTHS, R);
    const slots: Slot[] = [];
    for (let row = 0; row < ROWS; row++) depth.forEach((n, lane) => row < n && slots.push({ lane, row }));
    const order = shuffled(ids, R);
    const at = new Map(order.map((id, i) => [id, slots[i]] as const));
    const front = order.filter((id) => at.get(id)!.row === 0);
    const free = front.filter(target).length;
    const blocked = order.filter((id) => target(id) && order.some((o) => !target(o) && at.get(o)!.lane === at.get(id)!.lane && at.get(o)!.row < at.get(id)!.row)).length;
    if ((free >= 1 && blocked >= 1 && free < front.length) || tries > 200) return at;
  }
}

export class Defender {
  readonly pieces: Piece[] = [];
  readonly tally: Record<StageId, Tally> = { mouth: { points: 0, could: 0, did: 0 }, stomach: { points: 0, could: 0, did: 0 }, intestine: { points: 0, could: 0, did: 0 } };
  /** 0 to 2, or −1 before the first */
  stage = -1;
  running = false;
  /** metres gone in this stage */
  gone = 0;
  lane = 2;
  tank: Tank = 'amylase';
  shots: Shot[] = [];
  /** digested one after the other without a wasted spray */
  run = 0;
  private rest = 0;
  /** a spray asked for while the nozzle was still at rest */
  private asked = false;
  private readonly R: () => number;
  private readonly plans: Map<number, Slot & { wave: number }>[] = [];
  private stirred = 0;
  private out: Happening[] = [];

  constructor(seed: number) {
    const R = (this.R = rng(seed));
    let id = 0;
    for (const base of BASES) for (let i = 0; i < MEAL[base]; i++) this.pieces.push({ id: id++, base, look: (i % 2) as 0 | 1, kind: base, lane: 0, d: 0, hits: 0, at: 'past' });
    // where every piece will be in every stage is settled here: it does not depend on how the student plays
    for (const s of STAGES) {
      const plan = new Map<number, Slot & { wave: number }>();
      const left = Object.fromEntries(BASES.map((b) => [b, shuffled(this.pieces.filter((p) => p.base === b).map((p) => p.id), R)])) as Record<Base, number[]>;
      WAVES.forEach((w, wave) => {
        const ids = BASES.flatMap((b) => left[b].splice(0, w[b]));
        const target = (i: number): boolean => (s.id === 'mouth' ? this.pieces[i].base === 'starch' : s.id === 'stomach' ? this.pieces[i].base === 'protein' : this.pieces[i].base !== 'fibre');
        for (const [i, slot] of queues(ids, target, R)) plan.set(i, { ...slot, wave });
      });
      this.plans.push(plan);
    }
  }

  get now(): Stage {
    return STAGES[clamp(this.stage, 0, STAGES.length - 1)];
  }
  get score(): number {
    return this.tally.mouth.points + this.tally.stomach.points + this.tally.intestine.points;
  }
  /** can this be digested, or broken up, by one of the tanks of the stage? */
  open(kind: Kind, stage: Stage = this.now): boolean {
    // amino acids are only made in the small intestine
    if (stage.id === 'stomach') return kind === 'protein';
    return stage.tanks.some((t) => DIGESTS[t][kind]);
  }
  /** what a tank does to a food in this stage */
  step(tank: Tank, kind: Kind): Step | null {
    return this.open(kind) ? (DIGESTS[tank][kind] ?? null) : null;
  }

  /** On to the next stage: the food that is left comes towards the car again. */
  next(): void {
    this.stage++;
    this.running = true;
    this.gone = 0;
    this.shots = [];
    this.rest = 0;
    this.asked = false;
    this.stirred = 0;
    const s = this.now;
    for (const p of this.pieces) {
      if (p.at === 'absorbed') continue;
      const slot = this.plans[this.stage].get(p.id)!;
      p.at = 'ahead';
      p.lane = slot.lane;
      p.d = s.lead + slot.wave * s.wave + slot.row * s.gap;
    }
    this.tally[s.id].could = this.pieces.filter((p) => p.at === 'ahead' && this.open(p.kind)).length;
    this.tank = s.tanks.includes(this.tank) ? this.tank : s.tanks[0];
  }

  /** The first food in a lane: the one that takes the spray. */
  first(lane: number): Piece | null {
    let best: Piece | null = null;
    for (const p of this.pieces) if (p.at === 'ahead' && p.lane === lane && (!best || p.d < best.d)) best = p;
    return best;
  }

  load(tank: Tank): boolean {
    if (!this.now.tanks.includes(tank)) return false;
    this.tank = tank;
    return true;
  }
  aim(lane: number): void {
    this.lane = clamp(Math.round(lane), 0, LANES - 1);
  }
  /** Spray down the lane that is aimed at, now or as soon as the nozzle is ready. */
  spray(): void {
    if (this.running) this.asked = true;
  }
  get ready(): boolean {
    return this.rest <= 0;
  }
  /** nothing is left in front that this stage can digest */
  get idle(): boolean {
    return this.running && !this.pieces.some((p) => p.at === 'ahead' && this.open(p.kind)) && !this.shots.length;
  }

  update(dt: number): Happening[] {
    this.out = [];
    if (!this.running) return this.out;
    const s = this.now;
    this.rest -= dt;
    if (this.asked && this.ready) {
      this.asked = false;
      this.rest = SPRAY.rest;
      this.shots.push({ tank: this.tank, lane: this.lane, d: 0 });
      this.out.push({ type: 'spray', tank: this.tank, lane: this.lane });
    }
    const step = s.speed * (this.idle ? HURRY : 1) * dt;
    this.gone += step;
    for (const p of this.pieces) {
      if (p.at !== 'ahead') continue;
      p.d -= step;
      if (p.d > 0) continue;
      p.at = 'past';
      this.out.push({ type: 'past', piece: p });
    }
    for (const shot of [...this.shots]) {
      shot.d += SPRAY.speed * dt;
      const p = this.first(shot.lane);
      if (p && p.d <= shot.d) this.meet(shot, p);
      else if (shot.d < SPRAY.reach) continue;
      else {
        this.waste();
        this.out.push({ type: 'empty', lane: shot.lane, tank: shot.tank });
      }
      this.shots.splice(this.shots.indexOf(shot), 1);
    }
    this.stir(s);
    if (this.gone >= lengthOf(s)) {
      this.running = false;
      this.shots = [];
      this.out.push({ type: 'end' });
    }
    return this.out;
  }

  private waste(): void {
    this.run = 0;
    this.rest = SPRAY.waste;
  }

  private meet(shot: Shot, p: Piece): void {
    const step = this.step(shot.tank, p.kind);
    if (!step) {
      this.waste();
      this.out.push({ type: 'nothing', piece: p, tank: shot.tank, text: nothing(shot.tank, p.kind, this.now.id) });
      return;
    }
    if (++p.hits < step.sprays) {
      this.out.push({ type: 'soften', piece: p, tank: shot.tank });
      return;
    }
    const from = p.kind;
    p.hits = 0;
    if (step.to) p.kind = step.to;
    // the products of the mouth and of the stomach go on at once; in the small intestine they are food for the next enzyme
    if (!step.to) p.at = 'absorbed';
    else if (this.now.id !== 'intestine') p.at = 'past';
    const t = this.tally[this.now.id];
    t.points += step.points;
    this.out.push({ type: 'digest', piece: p, from, step, tank: shot.tank });
    if (!step.points) return;
    if (this.now.id !== 'intestine' || !step.to) t.did++;
    if (++this.run % RUN) return;
    t.points += BONUS;
    this.out.push({ type: 'run', points: BONUS });
  }

  /** Once for each mouthful after the first of the ride, neighbours in each of its rows change places. */
  private stir(s: Stage): void {
    const wave = this.stirred;
    if (wave >= WAVES.length || this.gone < s.lead + wave * s.wave - STIR.at) return;
    this.stirred++;
    // the first mouthful of all is left in peace, so that the student learns how a queue works
    if (this.stage === 0 && wave === 0) return;
    const plan = this.plans[this.stage];
    const flip = Math.floor(this.R() * 2);
    let moved = false;
    for (const p of this.pieces) {
      const slot = plan.get(p.id)!;
      if (p.at !== 'ahead' || slot.wave !== wave) continue;
      const to = p.lane + ((p.lane + slot.row + flip) % 2 ? 1 : -1);
      if (to < 0 || to >= LANES) continue;
      p.lane = to;
      moved = true;
    }
    if (moved) this.out.push({ type: 'stir', wave });
  }

  /** the pieces that this stage could digest and that went on: what they are now, and how many of each */
  left(): { kind: Kind; count: number }[] {
    const kinds: Kind[] = ['starch', 'maltose', 'protein', 'polypeptide', 'fat', 'droplets'];
    return kinds.map((kind) => ({ kind, count: this.pieces.filter((p) => p.at !== 'absorbed' && p.kind === kind && this.open(kind)).length })).filter((x) => x.count > 0);
  }
}
