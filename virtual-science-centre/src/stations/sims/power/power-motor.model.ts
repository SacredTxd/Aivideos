// The open d.c. motor's physics, as a model. Pure numbers, no 3D, so the unit tests can check every direction
// and figure the station shows.
//
// The picture the model uses, as the visitor sees the motor from the front:
//   x points to the visitor's right, y points up and z points towards the visitor.
//   The coil turns about the z axis. Its two long sides, A and B, lie parallel to z; side A is at the angle
//   `angle` from the x axis (anticlockwise as the visitor sees it) and side B is opposite it.
//   The magnetic field between the poles points from the north pole to the south pole: along +x when the north
//   pole is on the left.
//   The split-ring commutator is at the front. Each half of the ring is joined to one side of the coil, and a
//   brush presses on the ring from the left and from the right. So whichever side of the coil is on the left is
//   joined to the left brush, and the brushes change over to the other halves every half turn, as the coil
//   passes the upright position.
//   Conventional current leaves the battery's positive terminal, enters the brush that lead is clipped to, runs
//   along the side of the coil next to that brush from the front to the back (the -z direction), crosses the
//   back and returns along the other side towards the front (+z).
//
// The force on each side is at right angles to both the current and the field. Its direction is that of
// (current) x (field), which is what Fleming's left-hand rule gives: First finger Field, seCond finger Current,
// thuMb Motion (force). The two sides carry currents in opposite directions, so the forces on them are opposite
// and together they turn the coil.
//
// What is the model's own (not measured from a real motor): one cell is 1.5 V and the coil with its leads is
// 1.5 Ω, so one cell drives 1.0 A and two cells in series drive 2.0 A; the current is taken as steady while
// the coil spins; friction grows in step with the speed, so the steady speed is in proportion to the turning
// effect: 1.0 turn each second with one cell and 2.0 with two.

export type Vec = readonly [number, number, number];

export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The direction of the force on a conductor: (current direction) x (field direction). */
export function forceDirection(current: Vec, field: Vec): Vec {
  const f = cross(current, field);
  // tidy -0 to 0 so directions compare cleanly
  return [f[0] || 0, f[1] || 0, f[2] || 0];
}

const TAU = Math.PI * 2;

export const MOTOR = {
  /** e.m.f. of one cell, in volts */
  cellVolts: 1.5,
  /** resistance of the coil and its leads, in ohms */
  resistance: 1.5,
  /** within this angle of the upright position each brush sits on a gap of the split ring and no current flows, in radians */
  gap: (6 * Math.PI) / 180,
  /** steady speed with one cell, in turns each second */
  turnsPerCell: 1,
  /** how quickly the speed settles, per second */
  settle: 1.6,
  /** turns under its own power that count as "spinning" in one arrangement */
  goalTurns: 2,
  /** where the coil rests at the start: side A up and to the right, in radians */
  startAngle: Math.PI / 6,
} as const;

/** the mean of |cos| over a turn, leaving out the gaps: what the turning effect averages to */
const MEAN = (2 / Math.PI) * Math.cos(MOTOR.gap);
/** the speed the coil would reach if the best turning effect of one cell acted all the way round, in radians a second */
const TOP = (TAU * MOTOR.turnsPerCell) / MEAN;

/** Current in the coil, in amperes: the cells are in series, so their e.m.f.s add. I = V / R. */
export const current = (cells: number): number => (cells * MOTOR.cellVolts) / MOTOR.resistance;

/** The magnetic field between the poles: +x (left to right) with the north pole on the left. 0 while the magnet is lifted away. */
export const fieldDirection = (northOnLeft: 1 | -1 | 0): Vec => [northOnLeft, 0, 0];

/** x of a side of the coil (as a fraction of the coil's radius) and its height, for the coil's angle. */
export function sideAt(side: 'A' | 'B', angle: number): { x: number; y: number } {
  const s = side === 'A' ? 1 : -1;
  return { x: s * Math.cos(angle), y: s * Math.sin(angle) };
}

/** Are the brushes on the gaps of the split ring? True within MOTOR.gap of the upright position. */
export const onGap = (angle: number): boolean => Math.abs(Math.cos(angle)) < Math.sin(MOTOR.gap);

/**
 * Direction of the conventional current in one side of the coil: +1 towards the visitor (+z), -1 away, 0 for none.
 * positiveOnLeft: +1 when the battery's positive lead is on the left terminal, -1 when it is on the right, 0 when the circuit is open.
 */
export function currentInSide(side: 'A' | 'B', angle: number, positiveOnLeft: 1 | -1 | 0): 1 | -1 | 0 {
  if (positiveOnLeft === 0 || onGap(angle)) return 0;
  const left = sideAt(side, angle).x < 0;
  // the side next to the positive brush carries the current away from the visitor; the other brings it back
  const awayFromVisitor = left === (positiveOnLeft === 1);
  return awayFromVisitor ? -1 : 1;
}

/** The force on one side of the coil, as a direction: +1 up, -1 down, 0 for none. From (current) x (field). */
export function forceOnSide(side: 'A' | 'B', angle: number, positiveOnLeft: 1 | -1 | 0, northOnLeft: 1 | -1 | 0): 1 | -1 | 0 {
  const i = currentInSide(side, angle, positiveOnLeft);
  const f = forceDirection([0, 0, i], fieldDirection(northOnLeft));
  return f[1] > 0 ? 1 : f[1] < 0 ? -1 : 0;
}

/**
 * The turning effect on the coil, anticlockwise positive as the visitor sees it, in units of the greatest
 * turning effect one cell gives. It is the two forces times their distances from the axis: greatest with the
 * plane of the coil along the field, zero with it upright (and the brushes are on the gaps there too).
 */
export function turningEffect(angle: number, positiveOnLeft: 1 | -1 | 0, northOnLeft: 1 | -1 | 0, cells: number): number {
  const a = sideAt('A', angle);
  const b = sideAt('B', angle);
  const amps = current(cells) / current(1);
  // moment about the axis of an upward force at x is x times the force; each side is half the couple
  return (amps * (a.x * forceOnSide('A', angle, positiveOnLeft, northOnLeft) + b.x * forceOnSide('B', angle, positiveOnLeft, northOnLeft))) / 2;
}

/** Which way the coil is driven round: +1 anticlockwise as the visitor sees it, -1 clockwise, 0 not driven. */
export const spinDirection = (positiveOnLeft: 1 | -1 | 0, northOnLeft: 1 | -1 | 0): 1 | -1 | 0 => (positiveOnLeft * northOnLeft) as 1 | -1 | 0;

/** The model's steady speed, in turns each second. */
export const steadySpeed = (cells: number): number => (MOTOR.turnsPerCell * current(cells)) / current(1);

export type Answer = 'faster' | 'reverse' | 'same';

export class MotorModel {
  /** the coil's angle: side A from the x axis, anticlockwise as the visitor sees it, in radians */
  angle: number = MOTOR.startAngle;
  /** radians a second, anticlockwise positive */
  speed = 0;
  /** +1 positive lead on the left terminal, -1 on the right, 0 while the circuit is open */
  leads: 1 | -1 | 0 = 0;
  /** +1 north pole on the left, -1 on the right, 0 while the magnet is lifted off its rests */
  magnet: 1 | -1 | 0 = 1;
  cells: 1 | 2 = 1;
  /** true while a hand holds the coil: it goes where the hand puts it */
  held = false;
  /** the arrangements (leads, magnet) in which the coil has spun under its own power */
  seen = new Set<string>();
  /** true once it has spun with two cells in */
  twoCellsRun = false;
  /** what the student says a second cell does */
  answer: Answer | null = null;
  /** turns each second, smoothed, for the readout */
  shown = 0;
  private run = 0;
  private runKey = '';

  /** current in the coil, in amperes: it flows whenever both leads are clipped on */
  get amps(): number {
    return this.leads === 0 ? 0 : current(this.cells);
  }

  get powered(): boolean {
    return this.leads !== 0 && this.magnet !== 0;
  }

  get turning(): number {
    return turningEffect(this.angle, this.leads, this.magnet, this.cells);
  }

  /** Has it been made to spin both ways by swapping the leads (with the magnet left alone)? */
  get byLeads(): boolean {
    return (this.seen.has('1,1') && this.seen.has('-1,1')) || (this.seen.has('1,-1') && this.seen.has('-1,-1'));
  }

  /** Has it been made to spin both ways by turning the magnet round (with the leads left alone)? */
  get byMagnet(): boolean {
    return (this.seen.has('1,1') && this.seen.has('1,-1')) || (this.seen.has('-1,1') && this.seen.has('-1,-1'));
  }

  get spunBothWays(): boolean {
    const ways = new Set([...this.seen].map((k) => k.split(',').reduce((p, v) => p * Number(v), 1)));
    return ways.size === 2;
  }

  get answerRight(): boolean {
    return this.answer === 'faster';
  }

  get solved(): boolean {
    return this.byLeads && this.byMagnet && this.twoCellsRun && this.answerRight;
  }

  /** Stopped with the brushes on the gaps: no current, so it cannot start by itself. */
  get stuck(): boolean {
    return this.powered && !this.held && Math.abs(this.speed) < 0.05 && onGap(this.angle);
  }

  /** A small push by hand, just past the gap. */
  nudge(): void {
    if (this.stuck) this.angle = Math.PI / 2 - MOTOR.gap * 2.5;
  }

  hold(angle: number): void {
    this.held = true;
    this.angle = angle;
    this.speed = 0;
  }

  release(): void {
    this.held = false;
  }

  step(dt: number): void {
    if (!this.held) {
      // the turning effect speeds the coil up; friction, which grows with the speed, holds it back
      const drive = this.turning * TOP;
      this.speed += (drive - this.speed) * MOTOR.settle * dt;
      if (!this.powered && Math.abs(this.speed) < 0.02) this.speed = 0;
      const d = this.speed * dt;
      this.angle += d;
      // count the turns made under power in the present arrangement
      const key = `${this.leads},${this.magnet},${this.cells}`;
      if (key !== this.runKey) {
        this.runKey = key;
        this.run = 0;
      }
      if (this.powered) {
        this.run += d;
        if (Math.abs(this.run) >= MOTOR.goalTurns * TAU && Math.sign(this.run) === spinDirection(this.leads, this.magnet)) {
          this.seen.add(`${this.leads},${this.magnet}`);
          if (this.cells === 2) this.twoCellsRun = true;
        }
      }
    } else this.runKey = '';
    this.shown += (Math.abs(this.speed) / TAU - this.shown) * (1 - Math.exp(-dt * 1.5));
  }
}
