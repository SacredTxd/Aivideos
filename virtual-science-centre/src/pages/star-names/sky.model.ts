// A chart of a piece of the real sky and the rules of "Name that constellation", with no page in it. The stars are
// those of the night sky in the game (src/world/stars.data.ts); a chart is flat, so the sky is laid on it by
// stereographic projection, which keeps the shapes. On a chart, as in the sky, east lies to the left of north.
import { rng } from '../../core/math';
import { LINES, STAR_NAMES, STARS } from '../../world/stars.data';

const RAD = Math.PI / 180;

export interface ChartStar {
  /** place on the chart: 0, 0 is the middle, and a circle of radius 1 always fits on the screen; y points down */
  x: number;
  y: number;
  mag: number;
  /** colour index B-V: below 0 blue, above 1 orange */
  tint: number;
  /** its place in the catalogue, which names it */
  id: number;
}
export type Line = readonly [number, number];
export interface Chart {
  stars: ChartStar[];
  /** the constellation's own lines, between stars of the catalogue */
  lines: Line[];
}

/** a line's name, the same from both ends */
export const keyOf = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** the star of the catalogue that lies at a place (degrees) */
export function starNear(ra: number, dec: number): number {
  let best = 0;
  let d = Infinity;
  for (let i = 0; i < STARS.length; i += 4) {
    const dr = ((((STARS[i] / 100 - ra + 540) % 360) + 360) % 360) - 180;
    const far = Math.hypot(dr * Math.cos(dec * RAD), STARS[i + 1] / 100 - dec);
    if (far < d) [d, best] = [far, i / 4];
  }
  return best;
}

const known = new Map<string, Line[]>();
/** the lines of a constellation, each once */
export function linesOf(abbr: string): Line[] {
  let out = known.get(abbr);
  if (!out) {
    const seen = new Set<string>();
    out = [];
    for (const run of LINES[abbr])
      for (let i = 2; i < run.length; i += 2) {
        const [a, b] = [starNear(run[i - 2] / 10, run[i - 1] / 10), starNear(run[i] / 10, run[i + 1] / 10)];
        if (a === b || seen.has(keyOf(a, b))) continue;
        seen.add(keyOf(a, b));
        out.push([a, b]);
      }
    known.set(abbr, out);
  }
  return out;
}

const unit = (ra: number, dec: number): [number, number, number] => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
const at = (id: number): [ra: number, dec: number] => [STARS[id * 4] / 100, STARS[id * 4 + 1] / 100];

/** Lay the sky round a place on a chart. `reach` is the angle, in degrees, from the middle to the edge of the circle of radius 1; `turn` turns the chart, in degrees. */
export function chartAt(ra0: number, dec0: number, reach: number, turn = 0): ChartStar[] {
  const out: ChartStar[] = [];
  const size = 2 * Math.tan((reach * RAD) / 2);
  const [st, ct] = [Math.sin(turn * RAD), Math.cos(turn * RAD)];
  const [s0, c0] = [Math.sin(dec0 * RAD), Math.cos(dec0 * RAD)];
  for (let id = 0; id < STARS.length / 4; id++) {
    const [ra, dec] = at(id);
    const [sd, cd, sa, ca] = [Math.sin(dec * RAD), Math.cos(dec * RAD), Math.sin((ra - ra0) * RAD), Math.cos((ra - ra0) * RAD)];
    const cos = s0 * sd + c0 * cd * ca;
    if (cos < 0.1) continue;
    const k = 2 / (1 + cos) / size;
    const x = -cd * sa * k;
    const y = -(c0 * sd - s0 * cd * ca) * k;
    if (Math.abs(x) > 2.4 || Math.abs(y) > 2.4) continue;
    out.push({ x: x * ct - y * st, y: x * st + y * ct, mag: STARS[id * 4 + 2] / 100, tint: STARS[id * 4 + 3] / 100, id });
  }
  return out;
}

/** The chart of a constellation, with it in the middle and its farthest star 72 % of the way to the edge. A small one is shown with more of the sky round it. */
export function chartOf(abbr: string, turn = 0): Chart {
  const lines = linesOf(abbr);
  const ids = [...new Set(lines.flat())];
  const places = ids.map((i) => unit(...at(i)));
  // the middle of the figure: halfway between the two stars that lie farthest apart
  let pair: [number, number] = [0, 0];
  let least = 2;
  for (let i = 0; i < places.length; i++)
    for (let j = 0; j < i; j++) {
      const cos = places[i][0] * places[j][0] + places[i][1] * places[j][1] + places[i][2] * places[j][2];
      if (cos < least) [least, pair] = [cos, [i, j]];
    }
  const m = [0, 1, 2].map((k) => places[pair[0]][k] + places[pair[1]][k]);
  const far = Math.hypot(...m);
  const ra = (Math.atan2(m[1], m[0]) / RAD + 360) % 360;
  const dec = Math.asin(m[2] / far) / RAD;
  const widest = Math.max(...places.map((p) => Math.acos(Math.min(1, (p[0] * m[0] + p[1] * m[1] + p[2] * m[2]) / far)))) / RAD;
  return { stars: chartAt(ra, dec, Math.max(widest / 0.72, 14), turn), lines };
}

/* ================================================================ the game */

/** the constellations of the game: name and meaning */
export const NAMES: Record<string, readonly [name: string, meaning: string]> = {
  Ori: ['Orion', 'the Hunter'], Cru: ['Crux', 'the Southern Cross'], Sco: ['Scorpius', 'the Scorpion'], Leo: ['Leo', 'the Lion'], UMa: ['Ursa Major', 'the Great Bear'],
  Tau: ['Taurus', 'the Bull'], Cyg: ['Cygnus', 'the Swan'], Gem: ['Gemini', 'the Twins'], CMa: ['Canis Major', 'the Greater Dog'], Sgr: ['Sagittarius', 'the Archer'],
  Cen: ['Centaurus', 'the Centaur'], Peg: ['Pegasus', 'the Winged Horse'], Cas: ['Cassiopeia', 'the Queen'], Aql: ['Aquila', 'the Eagle'], Crv: ['Corvus', 'the Crow'],
  Lib: ['Libra', 'the Scales'], Del: ['Delphinus', 'the Dolphin'], TrA: ['Triangulum Australe', 'the Southern Triangle'], Ara: ['Ara', 'the Altar'], Vir: ['Virgo', 'the Maiden'],
  Per: ['Perseus', 'the Hero'], Boo: ['Boötes', 'the Herdsman'], Aur: ['Auriga', 'the Charioteer'], Cap: ['Capricornus', 'the Sea Goat'], Oph: ['Ophiuchus', 'the Serpent Bearer'],
  Lyr: ['Lyra', 'the Lyre'], Phe: ['Phoenix', 'the Phoenix'], Ari: ['Aries', 'the Ram'],
};
/**
 * Where the pattern's brightest star is not the constellation's own: a corner of Pegasus belongs to Andromeda; in the
 * Altar two stars are equally bright; and one of Cassiopeia's changes, so that it is not always the brightest.
 */
const SPECIAL: Record<string, string | null> = { Peg: 'Enif', Ara: null, Cas: null };
/** its brightest star, if that has a name of its own */
export function brightest(abbr: string): string | null {
  if (abbr in SPECIAL) return SPECIAL[abbr];
  const ids = new Set(linesOf(abbr).flat());
  let best = -1;
  for (const i of ids) if (best < 0 || STARS[i * 4 + 2] < STARS[best * 4 + 2]) best = i;
  const [ra, dec] = at(best);
  return STAR_NAMES.find((s) => Math.abs(s[2] - ra) < 0.02 && Math.abs(s[3] - dec) < 0.02)?.[0] ?? null;
}

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Kind = 'join' | 'name';
interface Plan {
  kind: Kind;
  /** the constellations this round may take */
  from: readonly string[];
  /** the chart may be turned by up to this much, in degrees */
  turn: number;
}
/** eight rounds, from the well-known to the hard, joining and naming in turn */
export const PLAN: readonly Plan[] = [
  { kind: 'name', from: ['Ori', 'Sco', 'UMa'], turn: 0 },
  { kind: 'join', from: ['Cru'], turn: 0 },
  { kind: 'name', from: ['Leo', 'Tau', 'Ori', 'Sco'], turn: 0 },
  { kind: 'join', from: ['Cyg', 'Cas', 'Leo'], turn: 25 },
  { kind: 'name', from: ['Gem', 'CMa', 'Sgr', 'Cen', 'Peg'], turn: 45 },
  { kind: 'join', from: ['Crv', 'Lib', 'Del', 'TrA'], turn: 70 },
  { kind: 'name', from: ['Vir', 'Per', 'Boo', 'Aur', 'Cap', 'Oph', 'Aql'], turn: 120 },
  { kind: 'join', from: ['Lyr', 'Ari', 'Phe', 'Ara'], turn: 150 },
];
export const POINTS = { name: 20, helped: 10, join: 20, miss: 5, least: 5 } as const;
export const MOST = PLAN.length * 20;

export interface Round {
  kind: Kind;
  abbr: string;
  turn: number;
  /** the four names to choose from (a naming round) */
  choices: string[];
}

export function makeRounds(seed: number): Round[] {
  const random = rng(seed);
  const used = new Set<string>();
  return PLAN.map((p) => {
    const abbr = shuffle(p.from.filter((a) => !used.has(a)), random)[0];
    used.add(abbr);
    const others = shuffle(Object.keys(NAMES).filter((a) => a !== abbr), random).slice(0, 3);
    return { kind: p.kind, abbr, turn: p.turn ? (random() * 2 - 1) * p.turn : 0, choices: p.kind === 'name' ? shuffle([abbr, ...others], random) : [] };
  });
}

export class StarGame {
  readonly rounds: Round[];
  at = 0;
  score = 0;
  /** rounds answered without a mistake or help */
  clean = 0;
  over = false;
  /** the lines joined so far, and the wrong tries in this round */
  joined = new Set<string>();
  misses = 0;
  helped = false;
  done = false;

  constructor(seed: number) {
    this.rounds = makeRounds(seed);
  }
  get round(): Round {
    return this.rounds[this.at];
  }
  get lines(): Line[] {
    return linesOf(this.round.abbr);
  }
  private finish(points: number, clean: boolean): number {
    this.done = true;
    this.score += points;
    if (clean) this.clean++;
    return points;
  }
  /** Join two stars. `points` is set when that was the last line. */
  join(a: number, b: number): { result: 'right' | 'wrong' | 'again'; points?: number } {
    if (this.done || this.round.kind !== 'join' || a === b) return { result: 'again' };
    const k = keyOf(a, b);
    if (this.joined.has(k)) return { result: 'again' };
    if (!this.lines.some((l) => keyOf(l[0], l[1]) === k)) {
      this.misses++;
      return { result: 'wrong' };
    }
    this.joined.add(k);
    if (this.joined.size < this.lines.length) return { result: 'right' };
    return { result: 'right', points: this.finish(Math.max(POINTS.least, POINTS.join - POINTS.miss * this.misses), this.misses === 0) };
  }
  /** Draw the figure's lines in a naming round. The answer is then worth half. */
  help(): void {
    if (!this.done && this.round.kind === 'name') this.helped = true;
  }
  /** Choose a name. One try. */
  name(abbr: string): number | null {
    if (this.done || this.round.kind !== 'name') return null;
    if (abbr !== this.round.abbr) return this.finish(0, false);
    return this.finish(this.helped ? POINTS.helped : POINTS.name, !this.helped);
  }
  next(): void {
    if (!this.done) return;
    if (this.at === this.rounds.length - 1) {
      this.over = true;
      return;
    }
    this.at++;
    this.joined = new Set();
    this.misses = 0;
    this.helped = this.done = false;
  }
}

/* ================================================================ name your own */
/** the words of a new constellation's name: chosen from lists, never typed */
export const FIRST = ['Great', 'Little', 'Sleepy', 'Golden', 'Flying', 'Hungry', 'Dancing', 'Silent', 'Brave', 'Lost'] as const;
export const SECOND = ['Hornbill', 'Otter', 'Kite', 'Durian', 'Umbrella', 'Satay Stick', 'Kopi Cup', 'Robot', 'Bicycle', 'Dragon Boat', 'Gecko', 'Lantern'] as const;
/** pieces of sky with enough stars to draw with: right ascension and declination in degrees */
export const PATCHES: readonly (readonly [number, number])[] = [[84, 5], [186, -58], [255, -32], [310, 35], [150, 15], [125, -45], [350, 20], [40, 25], [215, 25], [285, 5]];
export const PATCH_REACH = 24;
