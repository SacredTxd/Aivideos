// The high striker as plain numbers, with nothing drawn.
//
// The model, and what it leaves out:
// - The mallet's head has kinetic energy ½mv² as it meets the pad (4.0 kg head; v is the head's speed). All of
//   it is taken as passed to the puck: a real striker loses a good deal in the lever and the pad.
// - The reading is rounded to the nearest 5 J, and the puck is given exactly the energy on the reading, so that
//   the figures on screen can be worked by hand.
// - The puck slides up the rail with no friction: ½mv² = mgh, so it rises h = E ÷ (mg), or to the bell, which
//   stops it. It then falls back freely.
// - Left alone, the raised mallet falls as a pendulum with all its mass in the head, so it arrives with the
//   energy its head lost in falling: mgh of the head.
import { STRIKER } from '../../data/fair/fair-high-striker';
import { G } from '../../physics';

/** Energy needed to lift a mass through a height: mgh. */
export const energyFor = (mass: number, height: number): number => mass * G * height;
/** How high an energy lifts a mass: h = E ÷ (mg). */
export const heightFor = (energy: number, mass: number): number => energy / (mass * G);
/** The speed a puck leaves the pad with: ½mv² = E. */
export const launchSpeed = (energy: number, mass: number): number => Math.sqrt((2 * energy) / mass);
/** Kinetic energy of the mallet's head at a speed. */
export const headEnergy = (speed: number): number => 0.5 * STRIKER.head * speed * speed;
/** The head's speed for an energy. */
export const headSpeedFor = (energy: number): number => Math.sqrt((2 * energy) / STRIKER.head);
/** The energy the head arrives with if the mallet is let go from rest at an angle above the pad: mgh of the head. */
export const dropEnergy = (angle: number): number => STRIKER.head * G * STRIKER.handle * Math.sin(angle);
/** The reading: to the nearest step, and no more than the scale shows. */
export const reading = (energy: number): number => Math.min(STRIKER.maxEnergy, Math.round(energy / STRIKER.step) * STRIKER.step);

export type Guess = 'half' | 'same' | 'twice';
/** How high a puck goes compared with the 2.0 kg puck, for the same energy: h is inversely proportional to m. */
export function comparedWithStandard(mass: number): Guess {
  const ratio = STRIKER.standard / mass;
  return ratio > 1.5 ? 'twice' : ratio < 0.75 ? 'half' : 'same';
}

export interface Hit {
  mass: number;
  energy: number;
  /** how high the puck would go with nothing in the way, and how high it went */
  free: number;
  height: number;
  rang: boolean;
  /** its speed as it left the pad */
  speed: number;
}

/** What a hit of an energy does to a puck. */
export function hitOf(energy: number, mass: number): Hit {
  const free = heightFor(energy, mass);
  const rang = free >= STRIKER.bell - 1e-9;
  return { mass, energy, free, height: rang ? STRIKER.bell : free, rang, speed: launchSpeed(energy, mass) };
}

export type StrikeEvent = 'bell' | 'top' | 'back';
export type Strike = 'hit' | 'predict' | 'busy' | 'weak';

export class StrikerModel {
  /** the puck on the rail, in kilograms */
  puck: number = STRIKER.standard;
  /** height of the puck above its rest, in metres */
  y = 0;
  /** the hit in progress */
  private flight: { hit: Hit; clock: number; turn: number; falling: boolean } | null = null;
  /** the last hit whose puck has reached its highest point */
  last: Hit | null = null;
  /** with the 2.0 kg puck: the lightest hit that rang the bell, and the heaviest that fell short */
  leastRing: number | null = null;
  mostShort: number | null = null;
  /** the prediction for another puck, and the hit that tested it */
  prediction: { mass: number; guess: Guess; hit: Hit | null } | null = null;

  get flying(): boolean {
    return this.flight !== null;
  }
  /** the energy of the hit in progress, for the readout */
  get struck(): Hit | null {
    return this.flight?.hit ?? null;
  }
  /** another puck may not be hit until its height has been predicted */
  get mustPredict(): boolean {
    return this.puck !== STRIKER.standard && this.prediction === null;
  }
  get found(): boolean {
    return this.leastRing !== null && this.mostShort !== null;
  }
  get solved(): boolean {
    return this.found && this.prediction !== null && this.prediction.hit !== null;
  }

  /** Put another puck on the rail. */
  fit(mass: number): boolean {
    if (this.flight || mass === this.puck || !STRIKER.pucks.includes(mass as 1)) return false;
    this.puck = mass;
    this.y = 0;
    return true;
  }

  predict(guess: Guess): boolean {
    if (!this.mustPredict) return false;
    this.prediction = { mass: this.puck, guess, hit: null };
    return true;
  }

  /** The mallet meets the pad with this much energy (already on the reading's steps). */
  strike(energy: number): Strike {
    if (this.flight) return 'busy';
    if (energy < STRIKER.least) return 'weak';
    if (this.mustPredict) return 'predict';
    const hit = hitOf(energy, this.puck);
    // the time to the top of the climb, or to the bell: h = vt − ½gt²
    const turn = hit.rang ? (hit.speed - Math.sqrt(Math.max(0, hit.speed * hit.speed - 2 * G * STRIKER.bell))) / G : hit.speed / G;
    this.flight = { hit, clock: 0, turn, falling: false };
    return 'hit';
  }

  step(dt: number): StrikeEvent[] {
    const f = this.flight;
    if (!f) return [];
    const events: StrikeEvent[] = [];
    f.clock += dt;
    if (!f.falling && f.clock >= f.turn) {
      f.falling = true;
      const hit = f.hit;
      this.last = hit;
      if (hit.mass === STRIKER.standard) {
        if (hit.rang) this.leastRing = Math.min(this.leastRing ?? Infinity, hit.energy);
        else this.mostShort = Math.max(this.mostShort ?? 0, hit.energy);
      }
      if (this.prediction && this.prediction.hit === null && this.prediction.mass === hit.mass) this.prediction.hit = hit;
      events.push(hit.rang ? 'bell' : 'top');
    }
    if (!f.falling) this.y = f.hit.speed * f.clock - 0.5 * G * f.clock * f.clock;
    else {
      const t = f.clock - f.turn;
      this.y = f.hit.height - 0.5 * G * t * t;
      if (this.y <= 0) {
        this.y = 0;
        this.flight = null;
        events.push('back');
      }
    }
    return events;
  }
}

/**
 * The mallet: a head on a handle, turning about a pivot. Angle 0 is with the head on the pad; it is raised to
 * a positive angle. A hand moves it (hold), or it falls by itself (release). `step` returns the head's speed
 * when it meets the pad, or null.
 */
export class Mallet {
  angle = 0;
  /** radians per second, positive upwards */
  omega = 0;
  held = false;
  /** it must be raised this far before a blow counts, so that resting on the pad is not a blow */
  private armed = false;
  private samples: { t: number; angle: number }[] = [];
  private blow: number | null = null;

  /** A hand has the mallet at this angle at this time (seconds on any clock). */
  hold(angle: number, time: number): void {
    const a = Math.min(STRIKER.maxAngle, Math.max(0, angle));
    this.held = true;
    this.samples.push({ t: time, angle: a });
    while (this.samples.length > 2 && time - this.samples[0].t > 0.12) this.samples.shift();
    if (a > 0.35) this.armed = true;
    if (a <= 0.02 && this.armed) {
      // the speed of the swing over the last tenth of a second before it met the pad
      const from = this.samples[0];
      const span = Math.max(1 / 240, time - from.t);
      this.blow = (Math.max(0, from.angle - a) / span) * STRIKER.handle;
      this.armed = false;
      this.samples = [];
    }
    this.angle = a;
    this.omega = 0;
  }

  release(): void {
    this.held = false;
    this.samples = [];
  }

  /** Send the mallet down from where it is so that its head meets the pad with this energy (for the buttons). */
  swing(energy: number): void {
    const final = headSpeedFor(energy) / STRIKER.handle;
    const start = Math.sqrt(Math.max(0, final * final - (2 * G * Math.sin(this.angle)) / STRIKER.handle));
    this.held = false;
    this.armed = true;
    this.omega = -start;
  }

  step(dt: number): number | null {
    if (this.blow !== null) {
      const speed = this.blow;
      this.blow = null;
      this.angle = 0;
      return speed;
    }
    if (this.held || (this.angle <= 0 && this.omega === 0)) return null;
    // a pendulum with its mass in the head: the pull of gravity along the swing is g cos(angle)
    const n = Math.max(1, Math.ceil(dt / (1 / 480)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.omega -= (G / STRIKER.handle) * Math.cos(this.angle) * h;
      this.angle += this.omega * h;
      if (this.angle > 0.35) this.armed = true;
      if (this.angle <= 0) {
        const speed = -this.omega * STRIKER.handle;
        const counted = this.armed;
        this.angle = 0;
        this.omega = 0;
        this.armed = false;
        return counted ? speed : null;
      }
    }
    return null;
  }
}
