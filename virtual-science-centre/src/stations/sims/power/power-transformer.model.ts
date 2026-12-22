// Transformer bench and model power line: the figures, with no three.js in sight.
//
// THE BENCH. A primary coil of 200 turns on a 12 V a.c. supply and a loose secondary coil of 100, 200 or 400
// turns share a soft-iron core. The alternating current in the primary coil sets up a changing magnetic field in
// the core; the changing field induces an e.m.f. in the secondary coil. For an ideal transformer
//     Vp / Vs = Np / Ns      so      Vs = Vp x Ns / Np     (6 V, 12 V and 24 V here)
// and no power is lost, so Vp x Ip = Vs x Is.
// On steady d.c. the field in the core does not change, so no e.m.f. is induced: the voltmeter reads 0 V.
//
// THE LINE. The model station sends 2000 W along a line of resistance 10 ohms.
//   straight from the generator, at 200 V:  I = P / V = 2000 / 200 = 10 A
//                                           lost as heat = I x I x R = 10 x 10 x 10 = 1000 W
//                                           the line drops I x R = 100 V, so the town gets 100 V and 1000 W
//   stepped up 1 : 10 to 2000 V:            I = 2000 / 2000 = 1.0 A
//                                           lost as heat = 1.0 x 1.0 x 10 = 10 W
//                                           the line drops 10 V, so 1990 V reaches the step-down transformer,
//                                           which gives the town 199 V and 1990 W
//
// What is the model's own, and not the syllabus's:
//   - both transformers are ideal (no power lost in them), and the voltages and currents are r.m.s. values
//     treated as steady numbers;
//   - the station sends 2000 W in every case;
//   - the brief kick on a meter at the moment a d.c. supply is switched on or off is left out;
//   - with a transformer at one end only, the town would get a voltage far too high (about 2000 V) or far too
//     low (20 V at most) for its 200 V lamps, so the model town's circuit breaker stays open and no current
//     flows in the line.

export type Supply = 'ac' | 'dc';
/** a knife switch: open, closed on the direct jaws, or closed on the transformer's jaws */
export type Throw = 'open' | 'direct' | 'transformer';

export const BENCH = {
  primaryTurns: 200,
  supplyVolts: 12,
  coils: [100, 200, 400] as const,
  /** full scale of the bench voltmeter, in volts */
  meterFull: 30,
  /** seconds a coil has to sit on the closed core before its reading counts */
  dwell: 0.6,
};
export type Turns = (typeof BENCH.coils)[number];

export const GRID = {
  /** watts sent by the model station */
  power: 2000,
  /** volts at the generator */
  generatorVolts: 200,
  /** resistance of the whole line, in ohms */
  lineOhms: 10,
  /** the step-up transformer is 1 : 10 and the step-down transformer 10 : 1 */
  ratio: 10,
  /** seconds the line has to run one way before that way counts as seen */
  dwell: 1,
};

/** Vp / Vs = Np / Ns for an ideal transformer on a.c. A steady d.c. induces no e.m.f. at all. */
export function secondaryVolts(primaryVolts: number, primaryTurns: number, secondaryTurns: number, supply: Supply = 'ac'): number {
  if (supply === 'dc') return 0;
  return (primaryVolts * secondaryTurns) / primaryTurns;
}

/** An ideal transformer loses no power: Vp x Ip = Vs x Is. */
export function secondaryCurrent(primaryVolts: number, primaryCurrent: number, secondaryVoltage: number): number {
  return (primaryVolts * primaryCurrent) / secondaryVoltage;
}

/** I = P / V */
export function lineCurrent(power: number, volts: number): number {
  return power / volts;
}

/** Power lost as heat in a cable: P = I x I x R */
export function powerLost(current: number, ohms: number): number {
  return current * current * ohms;
}

/** Potential difference across the cable itself: V = I x R */
export function lineDrop(current: number, ohms: number): number {
  return current * ohms;
}

export type GridState = 'open' | 'direct' | 'stepped' | 'too-high' | 'too-low';

export interface GridReading {
  state: GridState;
  /** volts between the line's two conductors at the station end (0 with the station's switch open) */
  lineVolts: number;
  lineAmps: number;
  /** watts lost as heat in the line */
  lost: number;
  /** watts reaching the town */
  delivered: number;
  /** volts across the town's lamps */
  townVolts: number;
  /** the fraction of the power sent that reaches the town */
  share: number;
}

/** The model line for one setting of the two knife switches. */
export function grid(station: Throw, town: Throw): GridReading {
  const high = GRID.generatorVolts * GRID.ratio;
  const lineVolts = station === 'open' ? 0 : station === 'transformer' ? high : GRID.generatorVolts;
  const idle = (state: GridState): GridReading => ({ state, lineVolts, lineAmps: 0, lost: 0, delivered: 0, townVolts: 0, share: 0 });
  if (station === 'open' || town === 'open') return idle('open');
  if (station === 'transformer' && town === 'direct') return idle('too-high');
  if (station === 'direct' && town === 'transformer') return idle('too-low');
  const lineAmps = lineCurrent(GRID.power, lineVolts);
  const lost = powerLost(lineAmps, GRID.lineOhms);
  const delivered = GRID.power - lost;
  const farEnd = lineVolts - lineDrop(lineAmps, GRID.lineOhms);
  const stepped = station === 'transformer';
  return { state: stepped ? 'stepped' : 'direct', lineVolts, lineAmps, lost, delivered, townVolts: stepped ? farEnd / GRID.ratio : farEnd, share: delivered / GRID.power };
}

export type TransformerEvent = 'reading' | 'dc' | 'direct' | 'stepped';

export class TransformerModel {
  supply: Supply = 'ac';
  /** the coil sitting on the secondary limb with the core closed over it, if any */
  coil: Turns | null = null;
  station: Throw = 'open';
  town: Throw = 'open';
  /** the a.c. readings taken so far: turns on the secondary coil, and the volts read */
  readonly readings = new Map<Turns, number>();
  /** steady d.c. has been tried with a coil on the core */
  dcTried = false;
  directSeen = false;
  steppedSeen = false;
  private benchFor = '';
  private benchTime = 0;
  private gridFor: GridState = 'open';
  private gridTime = 0;

  /** what the bench voltmeter reads */
  get volts(): number {
    return this.coil === null ? 0 : secondaryVolts(BENCH.supplyVolts, BENCH.primaryTurns, this.coil, this.supply);
  }

  get line(): GridReading {
    return grid(this.station, this.town);
  }

  get benchDone(): boolean {
    return this.readings.size === BENCH.coils.length && this.dcTried;
  }

  get gridDone(): boolean {
    return this.directSeen && this.steppedSeen;
  }

  get solved(): boolean {
    return this.benchDone && this.gridDone;
  }

  /** Move time on. Says what has just been found out. */
  step(dt: number): TransformerEvent[] {
    const events: TransformerEvent[] = [];
    const bench = this.coil === null ? '' : `${this.coil},${this.supply}`;
    if (bench !== this.benchFor) {
      this.benchFor = bench;
      this.benchTime = 0;
    } else if (this.coil !== null) {
      const before = this.benchTime;
      this.benchTime += dt;
      if (before < BENCH.dwell && this.benchTime >= BENCH.dwell) {
        if (this.supply === 'ac' && !this.readings.has(this.coil)) {
          this.readings.set(this.coil, this.volts);
          events.push('reading');
        } else if (this.supply === 'dc' && !this.dcTried) {
          this.dcTried = true;
          events.push('dc');
        }
      }
    }
    const state = this.line.state;
    if (state !== this.gridFor) {
      this.gridFor = state;
      this.gridTime = 0;
    } else if (state === 'direct' || state === 'stepped') {
      const before = this.gridTime;
      this.gridTime += dt;
      if (before < GRID.dwell && this.gridTime >= GRID.dwell) {
        if (state === 'direct' && !this.directSeen) {
          this.directSeen = true;
          events.push('direct');
        } else if (state === 'stepped' && !this.steppedSeen) {
          this.steppedSeen = true;
          events.push('stepped');
        }
      }
    }
    return events;
  }
}
