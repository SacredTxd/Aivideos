// Balloon molecules as plain data: the molecules to build, and where the electron pairs round a central atom go. They repel each
// other and move as far apart as they can; a lone pair takes a little more room than a bond.
export type Shape = 'linear' | 'trigonal planar' | 'bent' | 'tetrahedral' | 'trigonal pyramidal' | 'trigonal bipyramidal' | 'octahedral' | 'square planar';

export interface Molecule {
  id: string;
  name: string;
  /** what the card says about the central atom */
  card: [string, string];
  /** atoms round it, and what they are */
  bonds: number;
  lone: number;
  atom: string;
  double: boolean;
  shape: Shape;
  /** the bond angle or angles, as they are written */
  angle: string;
  /** the other two answers offered */
  others: [Shape, Shape];
}
export const MOLECULES: readonly Molecule[] = [
  { id: 'CH₄', name: 'methane', card: ['C has 4 outer electrons', 'and shares one with each H'], bonds: 4, lone: 0, atom: 'H', double: false, shape: 'tetrahedral', angle: '109.5°', others: ['square planar', 'trigonal pyramidal'] },
  { id: 'NH₃', name: 'ammonia', card: ['N has 5 outer electrons', 'and shares one with each H'], bonds: 3, lone: 1, atom: 'H', double: false, shape: 'trigonal pyramidal', angle: '107°', others: ['trigonal planar', 'tetrahedral'] },
  { id: 'H₂O', name: 'water', card: ['O has 6 outer electrons', 'and shares one with each H'], bonds: 2, lone: 2, atom: 'H', double: false, shape: 'bent', angle: '104.5°', others: ['linear', 'trigonal pyramidal'] },
  { id: 'CO₂', name: 'carbon dioxide', card: ['C has 4 outer electrons', 'and a double bond to each O'], bonds: 2, lone: 0, atom: 'O', double: true, shape: 'linear', angle: '180°', others: ['bent', 'tetrahedral'] },
  { id: 'BF₃', name: 'boron trifluoride', card: ['B has 3 outer electrons', 'and shares one with each F'], bonds: 3, lone: 0, atom: 'F', double: false, shape: 'trigonal planar', angle: '120°', others: ['trigonal pyramidal', 'bent'] },
  { id: 'SF₆', name: 'sulfur hexafluoride', card: ['S has 6 outer electrons', 'and shares one with each F'], bonds: 6, lone: 0, atom: 'F', double: false, shape: 'octahedral', angle: '90°', others: ['trigonal bipyramidal', 'square planar'] },
  { id: 'BeCl₂', name: 'beryllium chloride, as a gas', card: ['Be has 2 outer electrons', 'and shares one with each Cl'], bonds: 2, lone: 0, atom: 'Cl', double: false, shape: 'linear', angle: '180°', others: ['bent', 'trigonal planar'] },
  { id: 'PCl₅', name: 'phosphorus pentachloride, as a gas', card: ['P has 5 outer electrons', 'and shares one with each Cl'], bonds: 5, lone: 0, atom: 'Cl', double: false, shape: 'trigonal bipyramidal', angle: '120° and 90°', others: ['octahedral', 'tetrahedral'] },
  { id: 'NH₄⁺', name: 'the ammonium ion', card: ['N⁺ has 4 outer electrons', 'and shares one with each H'], bonds: 4, lone: 0, atom: 'H', double: false, shape: 'tetrahedral', angle: '109.5°', others: ['trigonal pyramidal', 'square planar'] },
  { id: 'SO₂', name: 'sulfur dioxide', card: ['S has 6 outer electrons', 'and a double bond to each O'], bonds: 2, lone: 1, atom: 'O', double: true, shape: 'bent', angle: 'about 119°', others: ['linear', 'trigonal planar'] },
  { id: 'H₃O⁺', name: 'the hydroxonium ion', card: ['O⁺ has 5 outer electrons', 'and shares one with each H'], bonds: 3, lone: 1, atom: 'H', double: false, shape: 'trigonal pyramidal', angle: 'about 107°', others: ['trigonal planar', 'tetrahedral'] },
  { id: 'XeF₄', name: 'xenon tetrafluoride', card: ['Xe has 8 outer electrons', 'and shares one with each F'], bonds: 4, lone: 2, atom: 'F', double: false, shape: 'square planar', angle: '90°', others: ['tetrahedral', 'octahedral'] },
];
/** how many molecules there are in a round */
export const ROUND = 6;
export const ROUNDS = MOLECULES.length / ROUND;
/** a wrong answer costs this many seconds */
export const PENALTY = 5;
export const MOST = 6;

type V = [number, number, number];
const RAD = Math.PI / 180;
/** the bond angle a lone pair leaves, by number of bonds and lone pairs */
export const SQUEEZED: Record<string, number> = { '2,1': 119, '3,1': 107, '2,2': 104.5 };
/** Where the pairs go: the bonds first, then the lone pairs, as directions of length 1. */
export function directions(bonds: number, lone: number): V[] {
  const n = bonds + lone;
  const flat = (deg: number): V => [Math.sin(deg * RAD), Math.cos(deg * RAD), 0];
  if (n <= 1) return n ? [[0, 1, 0]] : [];
  if (n === 2) return [flat(90), flat(-90)];
  if (n === 3) {
    if (lone === 1 && bonds === 2) return [flat(180 - 119 / 2), flat(180 + 119 / 2), flat(0)];
    return [flat(0), flat(120), flat(240)];
  }
  if (n === 4) {
    if (lone === 2 && bonds === 2) {
      const [a, b] = [(104.5 / 2) * RAD, 57.5 * RAD];
      return [[Math.sin(a), -Math.cos(a), 0], [-Math.sin(a), -Math.cos(a), 0], [0, Math.cos(b), Math.sin(b)], [0, Math.cos(b), -Math.sin(b)]];
    }
    // three below, one on top: the angle between the three sets how far they spread
    const between = lone === 1 && bonds === 3 ? 107 : Math.acos(-1 / 3) / RAD;
    const s = Math.sqrt((1 - Math.cos(between * RAD)) / 1.5);
    const three = [90, 210, 330].map((d): V => [s * Math.cos(d * RAD), -Math.sqrt(1 - s * s), s * Math.sin(d * RAD)]);
    return [...three, [0, 1, 0]];
  }
  if (n === 5) {
    const ring = [90, 210, 330].map((d): V => [Math.cos(d * RAD), 0, Math.sin(d * RAD)]);
    const ends: V[] = [[0, 1, 0], [0, -1, 0]];
    // lone pairs take the places round the middle, where there is most room
    return lone ? [...ends, ...ring] : [...ring, ...ends];
  }
  const four: V[] = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
  return [...four, [0, 1, 0], [0, -1, 0]];
}

export type Phase = 'tie' | 'shape' | 'named' | 'end';

export class BalloonModel {
  round = 0;
  at = 0;
  phase: Phase = 'tie';
  bonds = 0;
  lone = 0;
  time = 0;
  slips = 0;
  /** what to say about the last wrong answer */
  nudge = '';
  /** the time of each round that was finished */
  readonly times: (number | null)[] = Array.from({ length: ROUNDS }, () => null);

  get now(): Molecule {
    return MOLECULES[this.round * ROUND + this.at];
  }
  step(dt: number): void {
    if (this.phase === 'tie' || this.phase === 'shape') this.time += dt;
  }
  add(kind: 'bonds' | 'lone', by: 1 | -1): void {
    if (this.phase !== 'tie') return;
    if (by > 0 ? this.bonds + this.lone >= MOST : this[kind] <= 0) return;
    this[kind] += by;
    this.nudge = '';
  }
  private slip(why: string): false {
    this.slips++;
    this.time += PENALTY;
    this.nudge = why;
    return false;
  }
  /** are the right balloons tied on? */
  check(): boolean {
    if (this.phase !== 'tie') return false;
    const m = this.now;
    if (this.bonds !== m.bonds) return this.slip(m.double && this.bonds === m.bonds * 2 ? 'A double bond counts as one balloon, because its two pairs point the same way.' : `There should be one bond balloon for each ${m.atom} atom.`);
    if (this.lone !== m.lone) return this.slip(this.lone < m.lone ? 'Some outer electrons are not used in bonds. They make lone pairs.' : 'There are fewer lone pairs. Count the outer electrons that are left after the bonds.');
    this.phase = 'shape';
    this.nudge = '';
    return true;
  }
  name(shape: Shape): boolean {
    if (this.phase !== 'shape') return false;
    if (shape !== this.now.shape) return this.slip('The shape is named after the atoms, not after the lone pairs.');
    this.phase = 'named';
    this.nudge = '';
    return true;
  }
  next(): void {
    if (this.phase !== 'named') return;
    this.bonds = this.lone = 0;
    if (this.at < ROUND - 1) {
      this.at++;
      this.phase = 'tie';
      return;
    }
    this.phase = 'end';
    const old = this.times[this.round];
    if (old === null || this.time < old) this.times[this.round] = this.time;
  }
  begin(round: number): void {
    this.round = round;
    this.at = this.time = this.slips = this.bonds = this.lone = 0;
    this.phase = 'tie';
    this.nudge = '';
  }
  get solved(): boolean {
    return this.times[0] !== null;
  }
  /** the three names in an order that does not give the answer away */
  get choices(): Shape[] {
    const m = this.now;
    const list: Shape[] = [m.shape, ...m.others];
    const turn = (this.round * 2 + this.at * 2 + 1) % 3;
    return [...list.slice(turn), ...list.slice(0, turn)];
  }
}
export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
