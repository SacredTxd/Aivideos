// Plug and fuse: the figures and the rules, with no three.js in sight.
//
// THE PLUG. A three-pin plug seen from the back with its cover off and the cable coming in at the bottom:
//   earth    green-and-yellow wire    top terminal
//   neutral  blue wire                bottom left terminal
//   live     brown wire               bottom right terminal, which is joined to the fuse
//
// THE KETTLE. 2000 W on the 230 V mains: I = P / V = 2000 / 230 = 8.7 A. A fuse is chosen with a rating a
// little above the normal current: of 3 A, 5 A, 10 A and 13 A, that is 10 A. A 3 A or 5 A fuse melts as soon
// as the kettle is switched on. A 13 A fuse lets the kettle work, but a fault would need a larger current to
// melt it, so it protects less well.
//   Energy = power x time: 2.0 kW x 0.25 h = 0.50 kWh in 15 minutes; at 30 cents per kWh that costs 15 cents.
//
// THE FAULT. The lever pushes the live wire against the kettle's metal case.
//   Earth wire connected:   the case is joined to earth by a wire of low resistance, so a large current flows
//                           from the live wire through the case and the earth wire. It is far above the fuse's
//                           rating, so the fuse melts and cuts the kettle off from the live wire. The case is
//                           then safe to touch.
//   Earth wire undone:      no current flows to earth, so the fuse does not melt. The case is at 230 V. Anyone
//                           who touched it would complete a path to earth and get an electric shock.
// The fuse and the switch are in the live wire, so that when the fuse melts or the switch is off, the appliance
// is cut off from the high voltage.
//
// What is the model's own, and not the syllabus's:
//   - the fault path (live wire, case, earth wire) is given a resistance of 2.0 ohms, so the fault current is
//     230 / 2.0 = 115 A; a real one depends on the wiring;
//   - a fuse melts 0.6 s after the current rises above its rating, however large the excess. A real fuse takes
//     longer for a small excess;
//   - the price of 30 cents per kWh is an example, not a tariff;
//   - the wires and the fuse can be changed only with the switch off, as a real plug should be handled;
//   - no current is shown for the model hand: it only lights its lamp when the case it touches is live.

export type Wire = 'live' | 'neutral' | 'earth';
export const WIRES: readonly Wire[] = ['live', 'neutral', 'earth'];
export type Terminal = 'top' | 'left' | 'right';
export const TERMINALS: readonly Terminal[] = ['top', 'left', 'right'];

export const WIRE_COLOUR: Record<Wire, string> = { live: 'brown', neutral: 'blue', earth: 'green-and-yellow' };
/** where each wire belongs */
export const TERMINAL_FOR: Record<Wire, Terminal> = { earth: 'top', neutral: 'left', live: 'right' };
/** the wire each terminal is for */
export const WIRE_FOR: Record<Terminal, Wire> = { top: 'earth', left: 'neutral', right: 'live' };
export const TERMINAL_PLACE: Record<Terminal, string> = { top: 'top', left: 'bottom left', right: 'bottom right' };

export const PLUG = {
  /** mains voltage, in volts */
  volts: 230,
  /** the kettle's power, in watts */
  kettleWatts: 2000,
  /** the fuses on the rack, by rating in amperes */
  fuses: [3, 5, 10, 13] as const,
  /** resistance of the fault path through the case and the earth wire, in ohms (the model's own figure) */
  faultOhms: 2.0,
  /** seconds a fuse carries too large a current before it melts (the model's own figure) */
  meltTime: 0.6,
  /** seconds the kettle has to run, or the case stay live, before it counts as seen */
  dwell: 1,
  /** how long the kettle is run for the energy sum, in hours, and an example price in cents per kWh */
  hours: 0.25,
  centsPerKWh: 30,
} as const;
export type Rating = (typeof PLUG.fuses)[number];

/** I = P / V */
export const currentOf = (watts: number, volts: number): number => watts / volts;
/** I = V / R */
export const faultCurrent = (volts: number, ohms: number): number => volts / ohms;
/** The fuse to choose: the smallest rating above the normal current. */
export function fuseFor(amps: number, ratings: readonly number[] = PLUG.fuses): number {
  const above = ratings.filter((r) => r > amps);
  if (above.length === 0) throw new Error(`no fuse on the rack is rated above ${amps} A`);
  return Math.min(...above);
}
/** A fuse melts when the current through it is larger than its rating. */
export const melts = (rating: number, amps: number): boolean => amps > rating;
/** Energy in kilowatt-hours: E = P x t, with P in kilowatts and t in hours. */
export const energyKWh = (kilowatts: number, hours: number): number => kilowatts * hours;
/** Cost in cents. */
export const costCents = (kWh: number, centsPerKWh: number): number => kWh * centsPerKWh;

export const KETTLE_AMPS = currentOf(PLUG.kettleWatts, PLUG.volts);
export const RIGHT_FUSE = fuseFor(KETTLE_AMPS) as Rating;
export const FAULT_AMPS = faultCurrent(PLUG.volts, PLUG.faultOhms);

/** Why a wire is refused at a terminal that is not its own. */
export function whyNot(wire: Wire, terminal: Terminal): string {
  const own = TERMINAL_FOR[wire];
  return `Refused: the ${WIRE_COLOUR[wire]} wire is the ${wire} wire, and that is the ${WIRE_FOR[terminal]} terminal. The ${wire} wire goes to the ${TERMINAL_PLACE[own]} terminal${wire === 'live' ? ', the one joined to the fuse' : ''}.`;
}

export type PlugEvent = 'wired' | 'overload' | 'earth-fault' | 'running' | 'case-live';

export class PlugModel {
  /** the terminal each wire is clamped in, or null while it hangs free. Only a wire's own terminal takes it. */
  readonly wires: Record<Wire, Terminal | null> = { live: null, neutral: null, earth: null };
  /** the fuse in the plug's holder, by rating, or null */
  fuse: Rating | null = null;
  /** the fuse in the holder has melted, and why */
  blown: false | 'overload' | 'fault' = false;
  /** the switch at the socket */
  on = false;
  /** the fault lever: the live wire is pushed against the metal case */
  fault = false;
  /* what has been seen */
  wiredOnce = false;
  /** ratings the kettle has run on, and ratings that melted when it was switched on */
  readonly ranWith = new Set<Rating>();
  readonly meltedBy = new Set<Rating>();
  earthedSeen = false;
  unearthedSeen = false;
  private over = 0;
  private ran = 0;
  private liveFor = 0;

  /** Clamp a wire in a terminal. A terminal that is not the wire's own refuses it, and says why. */
  connect(wire: Wire, terminal: Terminal): { ok: true } | { ok: false; why: string } {
    if (TERMINAL_FOR[wire] !== terminal) return { ok: false, why: whyNot(wire, terminal) };
    this.wires[wire] = terminal;
    return { ok: true };
  }

  disconnect(wire: Wire): void {
    this.wires[wire] = null;
  }

  /** Put a new fuse in the holder (or take the fuse out, with null). */
  fit(rating: Rating | null): void {
    this.fuse = rating;
    this.blown = false;
    this.over = 0;
  }

  get wired(): boolean {
    return WIRES.every((w) => this.wires[w] === TERMINAL_FOR[w]);
  }

  get earthed(): boolean {
    return this.wires.earth === 'top';
  }

  /** Is the kettle joined to the live wire? Only through the live terminal, an unmelted fuse and the closed switch. */
  get liveReaches(): boolean {
    return this.wires.live === 'right' && this.fuse !== null && !this.blown && this.on;
  }

  /** The heating element has a complete circuit: live wire in, neutral wire back. */
  get kettleRuns(): boolean {
    return this.liveReaches && this.wires.neutral === 'left';
  }

  /** The fault current is flowing to earth through the case and the earth wire. */
  get faultToEarth(): boolean {
    return this.liveReaches && this.fault && this.earthed;
  }

  /** The metal case is at the live wire's voltage: the fault is there and no earth wire carries it away. */
  get caseLive(): boolean {
    return this.liveReaches && this.fault && !this.earthed;
  }

  /** Potential difference between the kettle's case and earth, in volts. */
  get caseVolts(): number {
    return this.caseLive ? PLUG.volts : 0;
  }

  /** Current in the live wire and the fuse, in amperes. */
  get amps(): number {
    if (this.faultToEarth) return FAULT_AMPS;
    return this.kettleRuns ? KETTLE_AMPS : 0;
  }

  /** Current in the earth wire, in amperes. */
  get earthAmps(): number {
    return this.faultToEarth ? FAULT_AMPS : 0;
  }

  get fuseDone(): boolean {
    return this.ranWith.has(RIGHT_FUSE);
  }

  get solved(): boolean {
    return this.wiredOnce && this.fuseDone && this.earthedSeen && this.unearthedSeen;
  }

  /** Move time on. Says what has just happened. */
  step(dt: number): PlugEvent[] {
    const events: PlugEvent[] = [];
    if (this.wired && !this.wiredOnce) {
      this.wiredOnce = true;
      events.push('wired');
    }
    // a fuse carrying more than its rating melts after a moment
    if (this.fuse !== null && !this.blown && melts(this.fuse, this.amps)) {
      this.over += dt;
      if (this.over >= PLUG.meltTime) {
        const byFault = this.faultToEarth;
        this.blown = byFault ? 'fault' : 'overload';
        this.over = 0;
        if (byFault) this.earthedSeen = true;
        else this.meltedBy.add(this.fuse);
        events.push(byFault ? 'earth-fault' : 'overload');
      }
    } else this.over = 0;
    // the kettle running as it should, on a fuse that carries its current
    if (this.kettleRuns && !this.fault && this.fuse !== null && !melts(this.fuse, this.amps)) {
      const before = this.ran;
      this.ran += dt;
      if (before < PLUG.dwell && this.ran >= PLUG.dwell && !this.ranWith.has(this.fuse)) {
        this.ranWith.add(this.fuse);
        events.push('running');
      }
    } else this.ran = 0;
    // the case left live
    if (this.caseLive) {
      const before = this.liveFor;
      this.liveFor += dt;
      if (before < PLUG.dwell && this.liveFor >= PLUG.dwell && !this.unearthedSeen) {
        this.unearthedSeen = true;
        events.push('case-live');
      }
    } else this.liveFor = 0;
    return events;
  }
}
