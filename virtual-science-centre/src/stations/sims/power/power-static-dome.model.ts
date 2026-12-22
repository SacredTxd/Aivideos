// The dome generator's physics, as a model. Pure numbers, no 3D, so the unit tests can check everything the
// station shows.
//
// What the model says, and keeps to everywhere:
//   - Turning the crank runs a rubber belt over a roller. They rub together and electrons are transferred from
//     the roller to the belt (charging by friction). The belt carries these electrons up to the metal dome.
//     The dome GAINS electrons, so it is NEGATIVELY charged. (A real machine's dome can be positive or
//     negative: it depends on what the belt and rollers are made of. This one is built to be negative.)
//   - The model head touches the dome, so electrons spread onto every hair. Every hair is negative; like
//     charges repel, so the hairs push away from the dome and from each other.
//   - An uncharged foil ball near the dome is pulled towards it: the dome's charge pushes the foil's electrons
//     to its far side, the near side is left positive, and unlike charges attract. When the ball touches the
//     dome, electrons move onto it. Now it is negative like the dome, and it is pushed away.
//   - An earthed metal ball brought near lets the dome's extra electrons jump through the air to it as a spark
//     and flow to earth. The dome is left uncharged and the hair falls.
//
// The numbers are the model's own (a real dome's charge is a few millionths of a coulomb and depends on the
// weather): charge is shown as a percentage of the most this dome holds.

/** What the model is built on. */
export const DOME = {
  /** charge added by one turn of the crank, as a percentage of the most the dome holds */
  perTurn: 10,
  full: 100,
  /** the hair starts to lift at this charge and stands straight out at `hairUp` */
  hairStart: 10,
  hairUp: 60,
  /** the least charge on the dome that moves the foil ball */
  ballMoves: 30,
  /** how far along its rail (0 parked, 1 at the dome) the ball's stand must be brought before the ball feels the dome */
  ballNear: 0.85,
  /** charge that moves onto the foil ball when it touches, in the same percentage points */
  ballShare: 5,
  /** seconds the ball takes to swing in and touch */
  swingIn: 0.9,
  /** the gap between the earthed ball and the dome when the earthed ball is parked, in centimetres */
  parkedGap: 40,
  /** the longest gap a spark jumps, with the dome fully charged, in centimetres; a smaller charge jumps a smaller gap in proportion */
  fullSpark: 20,
  /** a charge below this leaves quietly when the earthed ball touches: too little for a spark */
  leastSpark: 5,
  /** turns each second when the button turns the crank */
  buttonRate: 1.2,
} as const;

/** The sign of a charge: -1 negative, +1 positive, 0 uncharged. */
export type Sign = -1 | 0 | 1;

/** An object that gains electrons is negatively charged; one that loses electrons is positively charged. */
export function signAfter(electronsGained: number): Sign {
  return electronsGained > 0 ? -1 : electronsGained < 0 ? 1 : 0;
}

/**
 * What two objects near each other do. Like charges repel and unlike charges attract. A charged object also
 * attracts an uncharged one, because it pulls the unlike charges in it nearer and pushes the like charges away.
 */
export function between(a: Sign, b: Sign): 'repel' | 'attract' | 'none' {
  if (a === 0 && b === 0) return 'none';
  return a === b ? 'repel' : 'attract';
}

/** How far the hair has lifted, from 0 (lying flat) to 1 (standing straight out), for a charge on the dome. */
export function hairLift(charge: number): number {
  return Math.max(0, Math.min(1, (charge - DOME.hairStart) / (DOME.hairUp - DOME.hairStart)));
}

/** The longest gap, in centimetres, that a spark from the dome can jump with this charge on it. */
export function sparkGap(charge: number): number {
  return (Math.max(0, charge) / DOME.full) * DOME.fullSpark;
}

/** The gap between the earthed ball and the dome, in centimetres, for the earthed ball's place on its rail (0 parked, 1 touching). */
export function gapAt(wandAt: number): number {
  return (1 - Math.max(0, Math.min(1, wandAt))) * DOME.parkedGap;
}

export type Prediction = 'stays' | 'away';
export type DomeEvent = 'touch' | 'spark' | 'drain';

export class DomeModel {
  /** charge on the dome, 0 to 100; it is negative: extra electrons */
  charge = 0;
  /** the foil ball's own charge: uncharged until it touches the dome */
  ball: Sign = 0;
  /** where the foil ball's stand is on its rail: 0 parked, 1 at the dome */
  ballAt = 0;
  /** where the ball hangs: -1 touching the dome, 0 straight down, up to +1 pushed far away */
  swing = 0;
  /** where the earthed ball is on its rail: 0 parked, 1 touching the dome */
  wandAt = 0;
  /** what the student said the foil ball would do once it has touched, if they have said */
  prediction: Prediction | null = null;
  /** true once the hair has stood straight out */
  hairStood = false;
  /** true once the ball has touched the dome and been pushed away, with a prediction made first */
  ballTested = false;
  /** true once a spark has taken the charge away after the hair had stood */
  discharged = false;

  /** The dome's sign: it gains electrons from the belt. */
  get domeSign(): Sign {
    return this.charge > 0 ? signAfter(1) : 0;
  }

  get lift(): number {
    return hairLift(this.charge);
  }

  get gap(): number {
    return gapAt(this.wandAt);
  }

  /** Is the foil ball's stand close enough to the dome for the ball to feel it? */
  get ballNear(): boolean {
    return this.ballAt >= DOME.ballNear;
  }

  /** null until the ball has been tested; then whether the prediction was right. The ball is pushed away. */
  get predictionRight(): boolean | null {
    return this.ballTested && this.prediction ? this.prediction === 'away' : null;
  }

  get solved(): boolean {
    return this.hairStood && this.ballTested && this.discharged;
  }

  /** Turn the crank by this many turns, either way: whichever way the belt runs, one side of it travels up to the dome. */
  crank(turns: number): void {
    this.charge = Math.min(DOME.full, this.charge + Math.abs(turns) * DOME.perTurn);
    if (this.lift >= 1) this.hairStood = true;
  }

  predict(p: Prediction): void {
    // a prediction is made before the test: once the ball has touched, it stands
    if (!this.ballTested) this.prediction = p;
  }

  setBall(at: number): void {
    this.ballAt = Math.max(0, Math.min(1, at));
  }

  setWand(at: number): void {
    this.wandAt = Math.max(0, Math.min(1, at));
  }

  /** Move the model on by dt seconds. Returns what happened in that time, for sounds. */
  step(dt: number): DomeEvent[] {
    const events: DomeEvent[] = [];
    // the foil ball
    const pair = between(this.domeSign, this.ball);
    if (this.ballNear && this.ball === 0 && this.charge >= DOME.ballMoves && pair === 'attract') {
      // uncharged ball, charged dome: it swings in until it touches
      this.swing = Math.max(-1, this.swing - dt / DOME.swingIn);
      if (this.swing <= -1) {
        this.ball = this.domeSign;
        this.charge = Math.max(0, this.charge - DOME.ballShare);
        events.push('touch');
        if (this.prediction) this.ballTested = true;
      }
    } else if (this.ballNear && pair === 'repel') {
      // like charges repel: the more charge on the dome, the further the ball is pushed
      const target = 0.2 + 0.8 * (this.charge / DOME.full);
      this.swing += (target - this.swing) * (1 - Math.exp(-dt * 6));
    } else {
      // too far away, or too little charge on the dome: the ball hangs straight down. (The weak pull between
      // a charged foil ball and an uncharged dome is left out of the model.)
      this.swing += (0 - this.swing) * (1 - Math.exp(-dt * 5));
      if (Math.abs(this.swing) < 0.002) this.swing = 0;
    }
    // the earthed ball
    if (this.charge > 0) {
      if (this.charge >= DOME.leastSpark && this.gap <= sparkGap(this.charge)) {
        if (this.hairStood) this.discharged = true;
        this.charge = 0;
        events.push('spark');
      } else if (this.gap <= 0) {
        this.charge = 0;
        events.push('drain');
      }
    }
    return events;
  }
}
