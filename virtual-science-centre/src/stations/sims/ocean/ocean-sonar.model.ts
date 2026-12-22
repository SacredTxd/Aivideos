// The numbers of the sonar station: how long an echo takes (time = 2 × distance ÷ speed), what a time means
// (distance = speed × time ÷ 2), and the console itself: a ping, a stopwatch stopped by hand, a depth dial
// and a log of two readings taken from different depths. No three.js here, so the unit test can work it all.
import { SONAR } from '../../data/ocean/ocean-sonar';

/** Seconds for a pulse to reach something `distance` metres away and for its echo to come back. */
export const echoTime = (distance: number): number => (2 * distance) / SONAR.speed;
/** The distance an echo time means, in metres: speed × time ÷ 2. */
export const distanceOf = (time: number): number => (SONAR.speed * time) / 2;
/** A time as the stopwatch shows it: to the nearest 0.1 s. */
export const tenth = (time: number): number => Math.round(time * 10) / 10;
/** How far below the keel the seabed is when the submarine is at a depth, in metres. */
export const below = (depth: number): number => Math.max(0, SONAR.seabed - depth);

export interface Reading {
  /** depth of the submarine when the ping was sent, in metres */
  depth: number;
  /** the echo time the student took, in seconds */
  time: number;
  /** the distance to the seabed the student worked out and set on the dial, in metres */
  distance: number;
  /** what that makes the depth of the seabed: the submarine's depth and the distance below it, in metres */
  seabed: number;
}

/** idle: nothing sent. listening: the pulse is on its way. heard: the echo is back, the watch still runs. stopped: a time has been taken. */
export type SonarState = 'idle' | 'listening' | 'heard' | 'stopped';
export type PingResult = 'ok' | 'dry' | 'close';
export type StopResult = 'ok' | 'early' | 'late' | 'none';
export type LogResult = 'ok' | 'no-time' | 'moved' | 'same' | 'doubled' | 'working' | 'done';

/** the stopwatch gives up after this long */
const RUN_OUT = 9.9;

export class SonarModel {
  state: SonarState = 'idle';
  /** seconds since the ping */
  clock = 0;
  /** when the echo of this ping comes back, in seconds after the ping */
  echoAt = 0;
  /** the submarine's depth when the ping was sent */
  pingDepth = 0;
  /** the time taken, to 0.1 s; null until the watch has been stopped on an echo */
  time: number | null = null;
  /** what the depth dial is set to, in metres */
  dial = 0;
  readonly readings: Reading[] = [];
  /** what the console says about the last thing the student did */
  message = '';

  get solved(): boolean {
    return this.readings.length >= 2;
  }
  /** what the stopwatch shows, in seconds */
  get watch(): number {
    if (this.state === 'stopped' && this.time !== null) return this.time;
    return this.state === 'idle' ? 0 : tenth(this.clock);
  }
  /**
   * Where the pulse is on its way: 0 at the keel, 1 at the seabed, 2 back at the keel. Negative when no
   * pulse is travelling.
   */
  get pulse(): number {
    if (this.state !== 'listening' || this.echoAt <= 0) return -1;
    return Math.min(2, (this.clock / this.echoAt) * 2);
  }

  /** Strike the ping key. The sonar head is under the keel, so the submarine must be under water. */
  ping(depth: number, under: boolean): PingResult {
    if (!under) {
      this.message = 'Dive first: the sonar head under the keel must be in the water.';
      return 'dry';
    }
    if (below(depth) < SONAR.nearest) {
      this.message = 'Too close to the seabed to time the echo by hand. Move to the next depth, then ping.';
      return 'close';
    }
    this.state = 'listening';
    this.clock = 0;
    this.pingDepth = depth;
    this.echoAt = echoTime(below(depth));
    this.time = null;
    this.message = 'Pulse sent. Stop the watch the moment the echo comes back.';
    return 'ok';
  }

  /** Run the stopwatch. True on the step in which the echo comes back. */
  update(dt: number): boolean {
    if (this.state !== 'listening' && this.state !== 'heard') return false;
    this.clock += dt;
    if (this.clock > RUN_OUT) {
      this.state = 'idle';
      this.message = 'The watch was left running. Ping again.';
      return false;
    }
    if (this.state === 'listening' && this.clock >= this.echoAt) {
      this.state = 'heard';
      return true;
    }
    return false;
  }

  /** Stop the watch. A hand is never exact: a stop a little before or after the echo counts. */
  stop(): StopResult {
    if (this.state !== 'listening' && this.state !== 'heard') return 'none';
    const error = this.clock - this.echoAt;
    if (error < -SONAR.early) {
      this.state = 'idle';
      this.message = 'Too soon: the echo was not back yet. Ping again and wait for it.';
      return 'early';
    }
    if (error > SONAR.late) {
      this.state = 'idle';
      this.message = `That stop was more than ${SONAR.late} s after the echo. Ping again.`;
      return 'late';
    }
    this.time = tenth(this.clock);
    this.state = 'stopped';
    this.message = `Echo after ${this.time.toFixed(1)} s. Work out the distance to the seabed, set the dial and log it.`;
    return 'ok';
  }

  /** Turn the depth dial by so many metres (it moves in clicks). */
  turn(metres: number): void {
    const next = Math.round((this.dial + metres) / SONAR.dialStep) * SONAR.dialStep;
    this.dial = Math.min(SONAR.dialMax, Math.max(0, next));
  }

  /** Log the dial's distance against the time taken. `depth` and `holding` are the submarine's, now. */
  log(depth: number, holding: boolean): LogResult {
    if (this.solved) return 'done';
    if (this.state !== 'stopped' || this.time === null) {
      this.message = 'No time to log yet: ping, then stop the watch on the echo.';
      return 'no-time';
    }
    if (!holding || Math.abs(depth - this.pingDepth) > 5) {
      this.state = 'idle';
      this.message = 'The submarine has moved since that ping. Hold still and ping again.';
      return 'moved';
    }
    if (this.readings.length && Math.abs(this.pingDepth - this.readings[0].depth) < SONAR.apart) {
      this.message = `Take the second reading from a depth at least ${SONAR.apart} m away: move to the next depth, then ping.`;
      return 'same';
    }
    const want = distanceOf(this.time);
    if (Math.abs(this.dial - want) > SONAR.working) {
      if (Math.abs(this.dial - 2 * want) <= 2 * SONAR.working) {
        this.message = `${this.dial} m is how far the sound went, down and back. The seabed is half as far.`;
        return 'doubled';
      }
      this.message = `Check the working: distance = ${SONAR.speed} m/s × ${this.time.toFixed(1)} s ÷ 2. Set the dial to that.`;
      return 'working';
    }
    const from = Math.round(this.pingDepth);
    this.readings.push({ depth: from, time: this.time, distance: this.dial, seabed: from + this.dial });
    this.state = 'idle';
    this.time = null;
    if (this.readings.length === 1) {
      this.message = `Logged: ${this.dial} m below, from ${from} m down. Now move at least ${SONAR.apart} m deeper or shallower and measure again.`;
    } else {
      const [a, b] = this.readings;
      this.message = `${a.depth} m + ${a.distance} m, and ${b.depth} m + ${b.distance} m: both put the seabed about ${this.about} m down. Timing by hand is good to ${SONAR.hand} s, which is ${distanceOf(SONAR.hand)} m.`;
    }
    return 'ok';
  }

  /** The depth of the seabed from the readings so far: their mean, to the nearest 100 m. */
  get about(): number {
    if (!this.readings.length) return 0;
    const mean = this.readings.reduce((sum, r) => sum + r.seabed, 0) / this.readings.length;
    return Math.round(mean / 100) * 100;
  }
}
