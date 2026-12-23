// Circuit wall: the figures, with no three.js in sight.
//
// THE BOARD. A 6.0 V battery drives one loop of wire. Along the top of the loop there are three gaps in a row,
// S1, S2 and S3, and a branch with a fourth gap, P, is joined across S1 (so P is in parallel with S1). A lamp
// or a plain wire link can be hung in each gap. The ammeter's plug goes into one of four sockets, each of which
// is a break in a wire: MAIN (beside the battery's positive terminal), BRANCH 1 (in S1's own branch),
// BRANCH P (in P's branch) and RETURN (on the way back to the negative terminal). The voltmeter's two clips go
// across one part, or across the battery.
//
//   + ── MAIN ──┬── BRANCH 1 ── S1 ──┬── S2 ── S3 ──┐
//   battery     └── BRANCH P ── P ───┘              │
//   − ─────────────────────── RETURN ───────────────┘
//
// THE WORKING, for a 6.0 V battery and 3.0 ohm lamps:
//   one lamp            R = 3.0                      I = V / R = 6.0 / 3.0 = 2.0 A      6.0 V across it
//   two in series       R = R1 + R2 = 6.0            I = 6.0 / 6.0 = 1.0 A everywhere   3.0 V across each
//   two in parallel     1/R = 1/R1 + 1/R2, R = 1.5   6.0 V across each, 2.0 A in each   4.0 A from the battery
//   three in series     R = 9.0                      I = 6.0 / 9.0 = 0.67 A             2.0 V across each
// The power of a lamp is P = I x I x R: 12 W alone or in parallel, 3.0 W each for two in series, 1.3 W each for
// three in series. The brighter lamp is the one with more power.
//
// What is the model's own, and not the syllabus's:
//   - each lamp is a fixed 3.0 ohm resistor (a real filament lamp's resistance rises as it gets hotter);
//   - the battery has no internal resistance, so it gives 6.0 V whatever current is drawn;
//   - the ammeter has no resistance and the voltmeter takes no current, and the wires and links have no
//     resistance;
//   - an ammeter socket with no plug in it is closed by a spring contact, so the loop is never broken there;
//   - the board has only two wire links, so its three sections can never all be plain wire: the battery's
//     terminals cannot be joined by wire alone (a short circuit). solve() still names that case.

export type Part = 'lamp' | 'link';
export type Gap = 's1' | 'p' | 's2' | 's3';
export const GAPS: readonly Gap[] = ['s1', 'p', 's2', 's3'];
export type Socket = 'main' | 'branch1' | 'branchP' | 'return';
export const SOCKETS: readonly Socket[] = ['main', 'branch1', 'branchP', 'return'];
/** what the voltmeter's clips are across */
export type Across = Gap | 'battery';
/** what hangs in each gap */
export type Layout = Record<Gap, Part | null>;

export const WALL = {
  /** e.m.f. of the battery, in volts */
  emf: 6.0,
  /** resistance of each lamp, in ohms */
  lampOhms: 3.0,
  /** seconds a meter has to stay put before its reading counts */
  dwell: 0.7,
  /** full scale of the ammeter, in amperes, and of the voltmeter, in volts */
  ammeterFull: 5,
  voltmeterFull: 10,
} as const;

/** I = V / R */
export const currentFor = (volts: number, ohms: number): number => volts / ohms;
/** Resistors in series: R = R1 + R2 + ... */
export const inSeries = (...ohms: number[]): number => ohms.reduce((sum, r) => sum + r, 0);
/** Resistors in parallel: 1/R = 1/R1 + 1/R2 + ... */
export const inParallel = (...ohms: number[]): number => 1 / ohms.reduce((sum, r) => sum + 1 / r, 0);
/** Power of a resistor: P = I x I x R */
export const powerOf = (amps: number, ohms: number): number => amps * amps * ohms;

const ohmsOf = (part: Part | null): number => (part === 'lamp' ? WALL.lampOhms : part === 'link' ? 0 : Infinity);

export interface Solved {
  /** open: no complete path. short: a path of wire alone. on: current flows through at least one lamp. */
  state: 'open' | 'short' | 'on';
  /** resistance of the whole circuit, in ohms (Infinity when open) */
  ohms: number;
  /** current from the battery, in amperes */
  amps: number;
  /** the current in each gap's part and the potential difference across it */
  gap: Record<Gap, { amps: number; volts: number }>;
}

/** Work the board out for what hangs in the four gaps. */
export function solve(layout: Layout): Solved {
  const r1 = ohmsOf(layout.s1);
  const rp = ohmsOf(layout.p);
  const r2 = ohmsOf(layout.s2);
  const r3 = ohmsOf(layout.s3);
  const none = { amps: 0, volts: 0 };
  const dead = (state: 'open' | 'short'): Solved => ({ state, ohms: state === 'open' ? Infinity : 0, amps: 0, gap: { s1: none, p: none, s2: none, s3: none } });
  // S1 and P side by side: nothing in either leaves the loop open; a link in either carries everything
  const both = Number.isFinite(r1) && Number.isFinite(rp);
  const pair = !Number.isFinite(r1) && !Number.isFinite(rp) ? Infinity : r1 === 0 || rp === 0 ? 0 : both ? inParallel(r1, rp) : Math.min(r1, rp);
  if (!Number.isFinite(pair) || !Number.isFinite(r2) || !Number.isFinite(r3)) return dead('open');
  const ohms = inSeries(pair, r2, r3);
  if (ohms === 0) return dead('short');
  const amps = currentFor(WALL.emf, ohms);
  const across = amps * pair;
  /** the current in one of the two side-by-side gaps */
  const share = (mine: number, other: number): number => {
    if (!Number.isFinite(mine)) return 0;
    if (mine === 0) return other === 0 ? amps / 2 : amps;
    return other === 0 ? 0 : across / mine;
  };
  return {
    state: 'on',
    ohms,
    amps,
    gap: {
      s1: { amps: share(r1, rp), volts: Number.isFinite(r1) ? across : 0 },
      p: { amps: share(rp, r1), volts: Number.isFinite(rp) ? across : 0 },
      s2: { amps, volts: amps * r2 },
      s3: { amps, volts: amps * r3 },
    },
  };
}

/** The gaps whose lamps are lit. */
export function litLamps(layout: Layout): Gap[] {
  const s = solve(layout);
  return GAPS.filter((g) => layout[g] === 'lamp' && s.gap[g].amps > 1e-9);
}

export type Kind = 'open' | 'one' | 'series' | 'parallel' | 'three' | 'mixed';

/** Which of the circuits the station asks for is on the board. */
export function kindOf(layout: Layout): Kind {
  const lit = litLamps(layout);
  const sideBySide = lit.includes('s1') && lit.includes('p');
  if (lit.length === 0) return 'open';
  if (lit.length === 1) return 'one';
  if (lit.length === 2) return sideBySide ? 'parallel' : 'series';
  return sideBySide ? 'mixed' : 'three';
}

/** What the ammeter reads with its plug in a socket. */
export function ammeterReads(layout: Layout, socket: Socket): number {
  const s = solve(layout);
  return socket === 'branch1' ? s.gap.s1.amps : socket === 'branchP' ? s.gap.p.amps : s.amps;
}

/** What the voltmeter reads with its clips across a part, or across the battery. */
export function voltmeterReads(layout: Layout, across: Across): number {
  return across === 'battery' ? WALL.emf : solve(layout).gap[across].volts;
}

/** How bright a lamp looks, 0 to 1, from its power. The picture only: 12 W is full brightness. */
export const brightness = (watts: number): number => Math.min(1, Math.pow(watts / powerOf(currentFor(WALL.emf, WALL.lampOhms), WALL.lampOhms), 0.6));

/** The board with `n` lamps in series and links in the other gaps of the row. */
export function seriesOf(n: 1 | 2 | 3): Layout {
  return { s1: 'lamp', p: null, s2: n >= 2 ? 'lamp' : 'link', s3: n >= 3 ? 'lamp' : 'link' };
}
export const PARALLEL: Layout = { s1: 'lamp', p: 'lamp', s2: 'link', s3: 'link' };

/**
 * The three cards for "three lamps in series: what will the meters read?". Each card is what one of the series
 * circuits really gives: the right one, and the readings of one lamp and of two lamps for the wrong ones.
 */
export const CARDS = ([1, 2, 3] as const).map((n) => {
  const s = solve(seriesOf(n));
  return { lamps: n, amps: s.amps, volts: s.gap.s1.volts };
});
export const RIGHT_CARD = 2;

/** A meter reading to two significant figures, as the station writes it: 2.0, 0.67, 1.3. */
export const reading = (value: number): string => (value > 0 && value < 0.995 ? value.toFixed(2) : value.toFixed(1));
/** What is printed on a card. */
export const cardText = (card: number): string => `${reading(CARDS[card].amps)} A, and ${reading(CARDS[card].volts)} V across each`;

export type WallEvent = 'one' | 'series-amps' | 'series-volts' | 'parallel-main' | 'parallel-branch' | 'parallel-volts' | 'three';

export class WallModel {
  /** what hangs in each gap; the board starts with a link in S2 and in S3 */
  layout: Layout = { s1: null, p: null, s2: 'link', s3: 'link' };
  /** the socket the ammeter's plug is in, or null while it is in the hand */
  socket: Socket | null = 'main';
  /** what the voltmeter's clips are across, or null while they are parked */
  across: Across | null = null;
  /** the card chosen for three lamps in series, or null */
  prediction: number | null = null;
  /** readings taken: the single lamp's current, and so on */
  oneAmps: number | null = null;
  readonly seriesPlaces = new Set<Socket>();
  seriesVolts: number | null = null;
  parallelMain: number | null = null;
  parallelBranch: number | null = null;
  parallelVolts: number | null = null;
  threeAmps: number | null = null;
  private key = '';
  private held = 0;

  get solution(): Solved {
    return solve(this.layout);
  }

  get kind(): Kind {
    return kindOf(this.layout);
  }

  /** what the ammeter reads now */
  get amps(): number {
    return this.socket ? ammeterReads(this.layout, this.socket) : 0;
  }

  /** what the voltmeter reads now */
  get volts(): number {
    return this.across ? voltmeterReads(this.layout, this.across) : 0;
  }

  get oneDone(): boolean {
    return this.oneAmps !== null;
  }

  /** two lamps in series: the ammeter read in two places, and the voltmeter across a lamp */
  get seriesDone(): boolean {
    return this.seriesPlaces.size >= 2 && this.seriesVolts !== null;
  }

  /** two lamps in parallel: the ammeter read beside the battery and in a branch, and the voltmeter across a lamp */
  get parallelDone(): boolean {
    return this.parallelMain !== null && this.parallelBranch !== null && this.parallelVolts !== null;
  }

  get threeDone(): boolean {
    return this.threeAmps !== null;
  }

  get predictionRight(): boolean | null {
    return this.prediction === null ? null : this.prediction === RIGHT_CARD;
  }

  get solved(): boolean {
    return this.oneDone && this.seriesDone && this.parallelDone && this.prediction !== null && this.threeDone;
  }

  /** Choose a card. Only the first choice counts: it is a prediction, made before the test. */
  predict(card: number): void {
    if (this.prediction === null) this.prediction = card;
  }

  /** Move time on. Says which readings have just been taken. */
  step(dt: number): WallEvent[] {
    const key = `${GAPS.map((g) => this.layout[g] ?? '-').join()}|${this.socket}|${this.across}`;
    if (key !== this.key) {
      this.key = key;
      this.held = 0;
      return [];
    }
    const before = this.held;
    this.held += dt;
    if (!(before < WALL.dwell && this.held >= WALL.dwell)) return [];
    const events: WallEvent[] = [];
    const kind = this.kind;
    const amps = this.amps;
    const live = this.socket !== null && amps > 1e-9;
    const acrossLamp = this.across !== null && this.across !== 'battery' && this.layout[this.across] === 'lamp' && this.volts > 1e-9;
    if (kind === 'one' && live && this.oneAmps === null) {
      this.oneAmps = amps;
      events.push('one');
    }
    if (kind === 'series') {
      if (live && !this.seriesPlaces.has(this.socket!)) {
        this.seriesPlaces.add(this.socket!);
        events.push('series-amps');
      }
      if (acrossLamp && this.seriesVolts === null) {
        this.seriesVolts = this.volts;
        events.push('series-volts');
      }
    }
    if (kind === 'parallel') {
      const inBranch = this.socket === 'branch1' || this.socket === 'branchP';
      if (live && !inBranch && this.parallelMain === null) {
        this.parallelMain = amps;
        events.push('parallel-main');
      }
      if (live && inBranch && this.parallelBranch === null) {
        this.parallelBranch = amps;
        events.push('parallel-branch');
      }
      if (acrossLamp && this.parallelVolts === null) {
        this.parallelVolts = this.volts;
        events.push('parallel-volts');
      }
    }
    if (kind === 'three' && this.prediction !== null && live && this.threeAmps === null) {
      this.threeAmps = amps;
      events.push('three');
    }
    return events;
  }
}
