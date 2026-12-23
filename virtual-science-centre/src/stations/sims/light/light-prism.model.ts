// The prism bench: the working. White light comes along the bench in a narrow beam and goes through a glass
// prism on a turntable. Each colour is followed through the glass with Snell's law, n₁ sin θ₁ = n₂ sin θ₂, at
// every face it meets, with its own refractive index.
//
// Everything is worked on the flat of the bench: x runs along the beam, away from the lamp, and y runs across
// the bench, away from the visitor. Angles are anticlockwise from x. A prism is the triangle of its three corners.
//
// The refractive indices are model values close to those of ordinary crown glass (n = A + B ÷ λ², with A and B
// chosen so that n is 1.513 for red of 700 nm and 1.531 for violet of 400 nm). Crown glass spreads white light by less than
// 2°, too little to see on a bench this size, so the PICTURE is drawn for a glass that spreads the colours SPREAD
// times as far either side of yellow. The angles that the station quotes are worked with the true indices.

export interface P2 {
  x: number;
  y: number;
}
export type Triangle = readonly [P2, P2, P2];

export const RAD = Math.PI / 180;

export const COLOURS = [
  { id: 'red', name: 'red', wavelength: 700 },
  { id: 'orange', name: 'orange', wavelength: 610 },
  { id: 'yellow', name: 'yellow', wavelength: 580 },
  { id: 'green', name: 'green', wavelength: 530 },
  { id: 'blue', name: 'blue', wavelength: 470 },
  { id: 'indigo', name: 'indigo', wavelength: 440 },
  { id: 'violet', name: 'violet', wavelength: 400 },
] as const;
export const RED = 0;
export const YELLOW = 2;
export const VIOLET = COLOURS.length - 1;

export const PRISM = {
  /** length of each side of the prism, in m: a big demonstration prism, all three angles 60° */
  side: 0.2,
  /** width of the beam of white light, in m */
  beam: 0.016,
  /** the picture spreads the colours this many times as far either side of yellow as the real glass does */
  spread: 6,
  /** the gap between the two prisms when the second stands beside the first, in m */
  gap: 0.012,
  /** where the lamp's beam starts, along x */
  lamp: -0.8,
  /** a colour goes through the slot in the middle of the card when it falls within this distance of it, in m */
  slot: 0.02,
  /** the card slides round an arc of this radius, centred on the first prism, between these two angles */
  arc: 0.72,
  arcFrom: -8,
  arcTo: 58,
  /** half the width of the card */
  card: 0.17,
  /** the second prism stands this far behind the card, and the back card this far behind that */
  behind: 0.15,
  back: 0.24,
  /** half the width of the back card */
  backCard: 0.15,
  /** how far each press of a button moves the turntable and the card, in degrees */
  turnStep: 5,
  cardStep: 4,
  /** the turntable starts here, in degrees */
  start: -12,
  cardStart: 4,
} as const;

/** refractive index of the glass for light of a wavelength in nm: n = A + B ÷ λ² (λ in μm) */
const B = (1.531 - 1.513) / (1 / 0.4 ** 2 - 1 / 0.7 ** 2);
const A = 1.513 - B / 0.7 ** 2;
export const indexAt = (wavelength: number): number => A + B / (wavelength / 1000) ** 2;
/** the refractive index of the glass for a colour, and the one the picture is drawn with */
export const indexOf = (colour: number): number => indexAt(COLOURS[colour].wavelength);
export const drawnIndexOf = (colour: number): number => indexOf(YELLOW) + PRISM.spread * (indexOf(colour) - indexOf(YELLOW));

const turn = (p: P2, a: number): P2 => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });
const add = (p: P2, q: P2): P2 => ({ x: p.x + q.x, y: p.y + q.y });

/** A prism standing at `at`, turned by `angle` degrees. At 0 its apex points straight at the visitor (-y). */
export function prismAt(at: P2, angle: number): Triangle {
  const r = PRISM.side / Math.sqrt(3);
  const corner = (k: number): P2 => add(at, turn({ x: 0, y: -r }, angle * RAD + (k * 2 * Math.PI) / 3));
  return [corner(0), corner(1), corner(2)];
}

/** The angle, in degrees, of the second prism beside the first: the other way round, so its faces are parallel to the first one's. */
export const besideAngle = (angle: number): number => angle + 180;
/** Where the second prism's middle is when it stands beside the first, on the side the light comes out of. */
export function besideAt(angle: number): P2 {
  const inradius = PRISM.side / (2 * Math.sqrt(3));
  // the way out is the face to the right of the apex, whose normal points 30° towards the visitor from x at angle 0
  return turn({ x: 2 * inradius + PRISM.gap, y: 0 }, (angle - 30) * RAD);
}

/** The bench seen from the card's carriage: `along` metres further out from the first prism than the card, `across` metres to the left of the line out. */
export function onCarriage(card: number, along: number, across: number): P2 {
  return turn({ x: PRISM.arc + along, y: across }, card * RAD);
}
/** where the second prism stands behind the card, and how far it is turned, for a card at this angle */
export const behindAt = (card: number): P2 => onCarriage(card, PRISM.behind, 0);
/** turned so that yellow light, coming straight through the slot, is bent as little as it can be: it meets the first face at 49.3° */
export const behindAngle = (card: number): number => card + symmetrical(indexOf(YELLOW)) - 30;
/** the angle, from the line out, of the back card */
export const BACK_TURN = 41;
export function backCard(card: number): { at: P2; facing: number } {
  const at = add(behindAt(card), turn({ x: PRISM.back, y: 0 }, (card + BACK_TURN) * RAD));
  return { at, facing: card + BACK_TURN };
}

/** the angle of incidence at which a 60° prism bends light least, in degrees: inside, the ray meets both faces at 30° */
export const symmetrical = (n: number): number => Math.asin(n * Math.sin(30 * RAD)) / RAD;
/** the least deviation of a 60° prism, in degrees: 2i - 60 */
export const leastDeviation = (n: number): number => 2 * symmetrical(n) - 60;

/** Snell's law going from index n1 to n2: the angle of refraction in degrees, or null when the light is totally reflected. */
export function snell(angle: number, n1: number, n2: number): number | null {
  const s = (n1 * Math.sin(angle * RAD)) / n2;
  return Math.abs(s) > 1 ? null : Math.asin(s) / RAD;
}

/** The deviation of light by a 60° prism, worked face by face: the angle it is turned through, in degrees, or null if it does not come out of the second face. */
export function deviation(incidence: number, n: number): number | null {
  const r1 = snell(incidence, 1, n)!;
  const r2 = 60 - r1;
  const out = snell(r2, n, 1);
  return out === null ? null : incidence + out - 60;
}

export interface Path {
  /** the corners of the ray's path, starting at the lamp; the last point is where it leaves the last prism */
  points: P2[];
  /** the direction it leaves in: a unit vector */
  out: P2;
  /** which faces it met: 'in' and 'out' by refraction, 'turn' by total internal reflection */
  events: ('in' | 'out' | 'turn')[];
}

/** distance along a ray to an edge, or Infinity */
function hitEdge(p: P2, d: P2, a: P2, b: P2): number {
  const ex = b.x - a.x;
  const ey = b.y - a.y;
  const det = d.x * ey - d.y * ex;
  if (Math.abs(det) < 1e-12) return Infinity;
  const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / det;
  const u = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / det;
  return t > 1e-6 && u >= 0 && u <= 1 ? t : Infinity;
}

/** Follow one colour, whose refractive index in the glass is n, from a point in a direction through the prisms. */
export function follow(from: P2, dir: P2, prisms: readonly Triangle[], n: number): Path {
  const points: P2[] = [from];
  const events: Path['events'] = [];
  let p = from;
  let d = dir;
  let inside: Triangle | null = null;
  for (let step = 0; step < 14; step++) {
    let best = Infinity;
    let edge: [P2, P2] | null = null;
    let which: Triangle | null = null;
    const near: readonly Triangle[] = inside ? [inside] : prisms;
    for (const t of near)
      for (let k = 0; k < 3; k++) {
        const at = hitEdge(p, d, t[k], t[(k + 1) % 3]);
        if (at < best) {
          best = at;
          edge = [t[k], t[(k + 1) % 3]];
          which = t;
        }
      }
    if (!edge) break;
    p = { x: p.x + d.x * best, y: p.y + d.y * best };
    points.push(p);
    // the normal of the face, on the side the light comes from
    let nx = edge[1].y - edge[0].y;
    let ny = edge[0].x - edge[1].x;
    const l = Math.hypot(nx, ny);
    nx /= l;
    ny /= l;
    let cos = -(d.x * nx + d.y * ny);
    if (cos < 0) {
      nx = -nx;
      ny = -ny;
      cos = -cos;
    }
    const ratio = inside ? n : 1 / n;
    const sin2 = ratio * ratio * (1 - cos * cos);
    if (sin2 > 1) {
      d = { x: d.x + 2 * cos * nx, y: d.y + 2 * cos * ny };
      events.push('turn');
    } else {
      const k = ratio * cos - Math.sqrt(1 - sin2);
      d = { x: ratio * d.x + k * nx, y: ratio * d.y + k * ny };
      events.push(inside ? 'out' : 'in');
      inside = inside ? null : which;
    }
  }
  return { points, out: d, events };
}

/** the angle a direction makes with the beam from the lamp, in degrees, anticlockwise */
export const angleOf = (d: P2): number => Math.atan2(d.y, d.x) / RAD;

/** Where a ray crosses a card: how far from its middle, in m (positive to the left of the line out), or null if it misses the line of the card or comes from behind. */
export function onCard(p: P2, d: P2, at: P2, facing: number): number | null {
  const out = { x: Math.cos(facing * RAD), y: Math.sin(facing * RAD) };
  const towards = d.x * out.x + d.y * out.y;
  if (towards < 0.05) return null;
  const t = ((at.x - p.x) * out.x + (at.y - p.y) * out.y) / towards;
  if (t < 0) return null;
  const x = p.x + d.x * t - at.x;
  const y = p.y + d.y * t - at.y;
  return -x * out.y + y * out.x;
}

/** where the second prism is */
export type Second = 'rest' | 'beside' | 'behind';

/** One colour's light, as it is drawn. */
export interface Ray {
  colour: number;
  path: Path;
  /** where it falls on the card, in m from the card's middle, or null */
  card: number | null;
  /** through the slot and the second prism, when that stands behind the card */
  beyond: { path: Path; card: number | null } | null;
}

/** What a student has done with the bench. */
export class PrismModel {
  /** the turntable's angle, in degrees */
  angle: number = PRISM.start;
  /** the card's place round its arc, in degrees */
  card: number = PRISM.cardStart;
  second: Second = 'rest';

  /** all seven colours have been caught side by side on the card */
  band = false;
  /** all of them have been brought back together into white, with the second prism the other way round */
  white = false;
  /** the single colours that have been sent through the second prism */
  readonly single = new Set<number>();

  get solved(): boolean {
    return this.band && this.white && this.single.size >= 2;
  }

  turnTo(angle: number): void {
    // the triangle looks the same after a third of a turn, but the hand wheel may go round as often as it likes
    this.angle = angle;
  }
  slideTo(card: number): void {
    this.card = Math.max(PRISM.arcFrom, Math.min(PRISM.arcTo, card));
  }
  put(second: Second): void {
    this.second = second;
  }

  /** the prisms that the light meets before the card */
  get prisms(): Triangle[] {
    const first = prismAt({ x: 0, y: 0 }, this.angle);
    return this.second === 'beside' ? [first, prismAt(besideAt(this.angle), besideAngle(this.angle))] : [first];
  }

  /** Follow every colour. `drawn` uses the picture's widened spread; false uses the true indices. */
  rays(drawn = true): Ray[] {
    const prisms = this.prisms;
    const at = onCarriage(this.card, 0, 0);
    const list: Ray[] = COLOURS.map((_, colour) => {
      const path = follow({ x: PRISM.lamp, y: 0 }, { x: 1, y: 0 }, prisms, drawn ? drawnIndexOf(colour) : indexOf(colour));
      const u = onCard(path.points[path.points.length - 1], path.out, at, this.card);
      return { colour, path, card: u !== null && Math.abs(u) <= PRISM.card ? u : null, beyond: null };
    });
    const through = this.second === 'behind' ? this.throughSlot(list) : null;
    if (through) {
      const p = onCarriage(this.card, 0, through.card!);
      const glass = prismAt(behindAt(this.card), behindAngle(this.card));
      const path = follow(p, through.path.out, [glass], drawn ? drawnIndexOf(through.colour) : indexOf(through.colour));
      const back = backCard(this.card);
      const u = onCard(path.points[path.points.length - 1], path.out, back.at, back.facing);
      through.beyond = { path, card: u !== null && Math.abs(u) <= PRISM.backCard ? u : null };
    }
    return list;
  }

  /** with the second prism beside the first: every colour, as drawn, goes in and out of both */
  get through(): boolean {
    return this.rays().every((r) => r.path.events.length === 4 && r.path.events[3] === 'out');
  }

  /** how wide the band is on the card, in m, or null when some of the colours miss it */
  private widthOf(rays: readonly Ray[]): number | null {
    const u = rays.map((r) => r.card);
    if (u.some((x) => x === null)) return null;
    return Math.max(...(u as number[])) - Math.min(...(u as number[]));
  }

  /** the colour in the middle of the card, that goes through the slot: the nearest one, if the band reaches the slot at all */
  private throughSlot(rays: readonly Ray[]): Ray | null {
    let best: Ray | null = null;
    for (const r of rays) if (r.card !== null && (!best || Math.abs(r.card) < Math.abs(best.card!))) best = r;
    if (!best) return null;
    // white light is not a single colour
    const width = this.widthOf(rays);
    if (width !== null && width < PRISM.beam) return null;
    return Math.abs(best.card!) <= PRISM.slot ? best : null;
  }

  /** what is on the card now */
  look(rays: readonly Ray[] = this.rays()): { kind: 'none' | 'some' | 'band' | 'white'; colours: number[]; slot: number | null } {
    const colours = rays.filter((r) => r.card !== null).map((r) => r.colour);
    const slot = rays.find((r) => r.beyond)?.colour ?? null;
    if (!colours.length) return { kind: 'none', colours, slot };
    const width = this.widthOf(rays);
    if (width !== null && width < PRISM.beam) return { kind: 'white', colours, slot };
    return { kind: width !== null ? 'band' : 'some', colours, slot };
  }

  /** Note what the student can see now. Returns what is new, if anything. */
  note(): 'band' | 'white' | 'single' | null {
    const now = this.look();
    if (now.kind === 'band' && this.second !== 'beside' && !this.band) {
      this.band = true;
      return 'band';
    }
    // white light that has only gone straight past, or round the inside of the first prism, has not been put together again
    if (now.kind === 'white' && this.second === 'beside' && this.split && !this.white) {
      this.white = true;
      return 'white';
    }
    if (now.slot !== null && !this.single.has(now.slot) && this.rays().find((r) => r.beyond)?.beyond?.card != null) {
      this.single.add(now.slot);
      return 'single';
    }
    return null;
  }

  /** true while the first prism on its own would split the light: in through one face and out through another, never reflected inside */
  get split(): boolean {
    const first = [prismAt({ x: 0, y: 0 }, this.angle)];
    return COLOURS.every((_, k) => {
      const e = follow({ x: PRISM.lamp, y: 0 }, { x: 1, y: 0 }, first, drawnIndexOf(k)).events;
      return e.length === 2 && e[0] === 'in' && e[1] === 'out';
    });
  }

  /** The angle the real glass turns red and violet through now, in degrees, or null while the first prism does not split the light. */
  get turned(): { red: number; violet: number } | null {
    if (!this.split) return null;
    const first = [prismAt({ x: 0, y: 0 }, this.angle)];
    const by = (k: number): number => angleOf(follow({ x: PRISM.lamp, y: 0 }, { x: 1, y: 0 }, first, indexOf(k)).out);
    return { red: by(RED), violet: by(VIOLET) };
  }
}
