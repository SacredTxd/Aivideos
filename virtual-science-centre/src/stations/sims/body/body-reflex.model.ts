// The numbers and rules of the reflex station (Body hall, station 6). Pure: no three.js.
//
// Part one, the ruler drop. A ruler let go from rest falls faster and faster, so the distance it has fallen
// tells how long it has been falling:
//   distance = average speed × time. The speed grows steadily from 0 to g × t, so the average speed is
//   ½ × g × t, and distance = ½ × g × t × t. With g = 10 m/s²: t = √(2 × distance ÷ g).
//   5 cm: √(2 × 0.05 ÷ 10) = √0.01 = 0.10 s. 20 cm: √0.04 = 0.20 s. 45 cm: √0.09 = 0.30 s.
// Air resistance on a ruler over a fall of a metre is far too small to matter, and is left out.
//
// Part two, the reflex arc: receptor → sensory neurone → relay neurone (in the spinal cord) → motor neurone
// → effector. Nerve impulses travel one way only along it. No time is given for the reflex: the station says
// only that it is faster than the timed catch, because its pathway is shorter and the brain makes no decision.

/** acceleration of free fall, m/s² (the syllabus value) */
export const G = 10;
/** the ruler is a metre rule */
export const RULER_CM = 100;
/**
 * A catch with less than this on the scale (under 0.10 s) is too quick to be a reaction to seeing the ruler
 * move: it is taken as a guess and does not count. This is the station's own rule, not a syllabus number.
 */
export const GUESS_CM = 5;
/** catches the board takes the mean of */
export const CATCHES = 3;
/** the button that catches for the student closes the hand this long after the ruler is let go, s */
export const AUTO_CATCH = 0.2;

export const round2 = (x: number): number => Math.round(x * 100) / 100;

/** Distance fallen from rest after t seconds, in centimetres: ½ × g × t × t. */
export function fallCm(t: number): number {
  return 0.5 * G * t * t * 100;
}

/** Time to fall a distance from rest, in seconds: √(2 × distance ÷ g). */
export function timeFor(cm: number): number {
  return Math.sqrt((2 * (cm / 100)) / G);
}

/** after this long the whole ruler has gone past the fingers, s */
export const FALL_TIME = timeFor(RULER_CM);

/** The card beside the ruler: distance fallen and the time it takes, to 2 decimal places. */
export const CARD_CM = [5, 10, 20, 30, 45, 60, 80] as const;
export const CARD: readonly { cm: number; s: number }[] = CARD_CM.map((cm) => ({ cm, s: round2(timeFor(cm)) }));

export type Neurone = 'sensory' | 'relay' | 'motor';
/** the three neurones in the order the impulse meets them; each is also the name of its place in the arc */
export const NEURONES: readonly Neurone[] = ['sensory', 'relay', 'motor'];
/** the reflex arc, in order */
export const ARC = ['receptor', 'sensory neurone', 'relay neurone', 'motor neurone', 'effector'] as const;

export const JOB: Record<Neurone, string> = {
  sensory: 'A sensory neurone carries nerve impulses from a receptor to the central nervous system, here the spinal cord.',
  relay: 'A relay neurone lies inside the central nervous system, here the spinal cord, and passes nerve impulses from the sensory neurone to the motor neurone.',
  motor: 'A motor neurone carries nerve impulses from the central nervous system, here the spinal cord, to an effector, here the biceps.',
};
export const PLACE: Record<Neurone, string> = {
  sensory: 'This place runs from the receptor in the fingertip to the spinal cord',
  relay: 'This place is inside the spinal cord, between the other two neurones',
  motor: 'This place runs from the spinal cord to the biceps',
};

/** Why a neurone is turned away from a place that is not its own ('' if it is its own). */
export function refusal(neurone: Neurone, place: Neurone): string {
  return neurone === place ? '' : `${JOB[neurone]} ${PLACE[place]}: it is the ${place} neurone’s.`;
}

/** What stops the impulse when a neurone is missing. */
export function gapReason(missing: Neurone): string {
  if (missing === 'sensory') return 'The receptor in the fingertip is stimulated, but there is no sensory neurone to carry the nerve impulses to the spinal cord.';
  if (missing === 'relay') return 'The nerve impulses reach the spinal cord, but there is no relay neurone to pass them on to the motor neurone.';
  return 'The nerve impulses reach the relay neurone, but there is no motor neurone to carry them to the biceps, so it does not contract.';
}

export interface Catch {
  /** the reading at the fingers: the distance fallen, to the nearest centimetre */
  cm: number;
  /** the time that distance takes, to 2 decimal places */
  s: number;
}
export type Caught = 'caught' | 'early' | 'missed';
export type Placed = 'ok' | 'wrong' | 'taken' | 'done';

export class ReflexModel {
  /** the last three catches that counted */
  readonly catches: Catch[] = [];
  early = 0;
  missed = 0;
  readonly placed: Record<Neurone, boolean> = { sensory: false, relay: false, motor: false };
  fired = false;

  /** The hand closed before the ruler was let go: it does not count. */
  tooSoon(): void {
    this.early++;
  }

  /** The ruler fell right through the open hand: it does not count. */
  miss(): void {
    this.missed++;
  }

  /**
   * The hand closed t seconds after the ruler was let go. A catch in the first 5 cm (under 0.10 s) is a guess
   * made as the ruler was let go, not a reaction to seeing it move, and does not count.
   */
  record(t: number): Caught {
    const cm = t < 0 ? 0 : Math.round(fallCm(t));
    if (cm < GUESS_CM) {
      this.early++;
      return 'early';
    }
    if (cm > RULER_CM) {
      this.missed++;
      return 'missed';
    }
    this.catches.push({ cm, s: round2(timeFor(cm)) });
    if (this.catches.length > CATCHES) this.catches.shift();
    return 'caught';
  }

  /** The mean of the three reaction times, to 2 decimal places, once there are three. */
  get mean(): number | null {
    if (this.catches.length < CATCHES) return null;
    return round2(this.catches.reduce((sum, c) => sum + c.s, 0) / CATCHES);
  }

  /** The first empty place along the arc, from the receptor. */
  get nextPlace(): Neurone | null {
    return NEURONES.find((n) => !this.placed[n]) ?? null;
  }

  /** Lift a neurone into a place in the arc. */
  place(neurone: Neurone, at: Neurone): Placed {
    if (this.placed[neurone]) return 'done';
    if (this.placed[at]) return 'taken';
    if (neurone !== at) return 'wrong';
    this.placed[at] = true;
    return 'ok';
  }

  get inPlace(): number {
    return NEURONES.filter((n) => this.placed[n]).length;
  }

  get arcComplete(): boolean {
    return this.inPlace === NEURONES.length;
  }

  /** The hot object touches the fingertip. Gives the neurone whose absence stops the impulse, or null if the reflex runs. */
  fire(): Neurone | null {
    const gap = this.nextPlace;
    if (!gap) this.fired = true;
    return gap;
  }

  get solved(): boolean {
    return this.catches.length >= CATCHES && this.arcComplete && this.fired;
  }
}
