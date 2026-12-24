// The numbers of the sonar detection station: which contact the beam meets, when its echo comes back
// (time = 2 × range ÷ speed), what a time means (range = speed × time ÷ 2), and the console's rules: ping, ping again
// to see whether the thing has moved, turn the range ring to the range, and log what it might be.
// No three.js here, so the unit test can work it all.
import { CONTACTS, DETECT, type ContactId, type Fix } from '../../data/ocean/ocean-detect';

/** Seconds for a pulse to reach something `range` metres away and for its echo to come back. */
export const echoTime = (range: number): number => (2 * range) / DETECT.speed;
/** The range an echo time means, in metres: speed × time ÷ 2. */
export const rangeOf = (time: number): number => (DETECT.speed * time) / 2;
/** how long the console listens: until an echo from the edge of the screen would be back, in seconds */
export const LISTEN = echoTime(DETECT.farthest);
/** A bearing as sailors write it: three figures, 005°. */
export const bearingText = (deg: number): string => `${String(Math.round(deg) % 360).padStart(3, '0')}°`;
export const timeText = (seconds: number): string => `${seconds.toFixed(2)} s`;

export const IDS = Object.keys(CONTACTS) as ContactId[];
/** Where a contact is at the ping with this number (the first is 0): a minute passes from each ping to the next. */
export const fixAt = (id: ContactId, ping: number): Fix => CONTACTS[id][ping % CONTACTS[id].length];

export const NAMES: Record<ContactId, string> = { wreck: 'wreck', shoal: 'shoal of fish', whale: 'whale' };
/** what the screen and the loudspeaker show of an echo, in words */
const LOOKS: Record<ContactId, string> = { wreck: 'strong and sharp', shoal: 'weak, spread out and flickering', whale: 'clear' };

export interface Echo {
  id: ContactId;
  /** which ping it answered, counted from 0 */
  ping: number;
  /** the way the head pointed when it came back, in degrees */
  bearing: number;
  /** in metres and seconds */
  range: number;
  time: number;
  /** 1 in the middle of the beam, less towards its edge: how bright the console draws it */
  level: number;
}
export interface Logged {
  id: ContactId;
  bearing: number;
  range: number;
}
export type PingResult = 'ok' | 'busy';
export type LogResult = 'ok' | 'done' | 'busy' | 'no-echo' | 'twice' | 'once' | 'doubled' | 'working' | 'kind';

/** pings in a row without an echo before the console says which way to turn */
const LOST = 3;

export class DetectModel {
  /** where the head points, in degrees */
  head: number = DETECT.head.start;
  /** what the range ring is set to, in metres */
  ring = 0;
  /** how many pings have been sent */
  pings = 0;
  /** seconds since the pulse left while the console listens, or null */
  clock: number | null = null;
  /** the echo of the latest ping; null if none has come back */
  last: Echo | null = null;
  /** every echo so far, for the marks on the screen */
  readonly echoes: Echo[] = [];
  readonly log: Logged[] = [];
  /** what the console says about the last thing the student did */
  message = '';
  /** pings in a row that brought no echo */
  private empty = 0;
  /** what the pulse on its way will meet, or null */
  private target: ContactId | null = null;
  /** true if the head was turned away before this ping's echo came back */
  private missed = false;

  get solved(): boolean {
    return this.log.length >= IDS.length;
  }
  get listening(): boolean {
    return this.clock !== null;
  }
  /** how far out an echo that came back now would have been reflected, in metres; negative when no pulse is out */
  get reach(): number {
    return this.clock === null ? -1 : rangeOf(this.clock);
  }
  has(id: ContactId): boolean {
    return this.log.some((l) => l.id === id);
  }
  /** the echoes one contact has given so far */
  private heard(id: ContactId): Echo[] {
    return this.echoes.filter((e) => e.id === id);
  }

  /** Turn the head by so many degrees, clockwise as seen from above. It stops at its two ends. */
  turn(degrees: number): void {
    this.head = Math.min(DETECT.head.to, Math.max(DETECT.head.from, Math.round(this.head + degrees)));
  }
  /** Turn the range ring by so many metres (it moves in clicks). */
  setRing(metres: number): void {
    const next = Math.round((this.ring + metres) / DETECT.ring.step) * DETECT.ring.step;
    this.ring = Math.min(DETECT.ring.max, Math.max(0, next));
  }

  /** What the beam meets on a bearing at a ping: the contact, or null. */
  meets(bearing: number, ping: number): ContactId | null {
    return IDS.find((id) => Math.abs(fixAt(id, ping).bearing - bearing) <= DETECT.halfBeam) ?? null;
  }

  ping(): PingResult {
    if (this.clock !== null) return 'busy';
    this.clock = 0;
    this.pings++;
    this.last = null;
    this.target = this.meets(this.head, this.pings - 1);
    this.missed = false;
    this.message = 'Listening.';
    return 'ok';
  }

  /** Let the pulse travel. Gives the echo on the step in which it comes back. */
  update(dt: number): Echo | null {
    if (this.clock === null) return null;
    this.clock += dt;
    let back: Echo | null = null;
    const ping = this.pings - 1;
    if (this.target && this.clock >= echoTime(fixAt(this.target, ping).range)) {
      // the head hears it only if it still points that way when the echo comes back
      if (this.meets(this.head, ping) === this.target) back = this.receive(this.target, ping);
      else this.missed = true;
      this.target = null;
    }
    if (this.clock >= LISTEN) {
      this.clock = null;
      if (!this.last) this.nothing();
    }
    return back;
  }

  private receive(id: ContactId, ping: number): Echo {
    const fix = fixAt(id, ping);
    const off = (fix.bearing - this.head) / DETECT.halfBeam;
    const echo: Echo = { id, ping, bearing: this.head, range: fix.range, time: echoTime(fix.range), level: 1 - 0.45 * off * off };
    const before = this.heard(id);
    this.echoes.push(echo);
    this.last = echo;
    this.empty = 0;
    const t = timeText(echo.time);
    if (this.has(id)) this.message = `Echo after ${t}: the ${NAMES[id]} you have logged. Sweep on.`;
    // (the whale swims round, and can come back to the same range: only two pings in a row show whether a thing moves)
    else if (!before.length || before[before.length - 1].ping !== ping - 1) this.message = `Echo after ${t}, ${LOOKS[id]}. Ping again: has it moved?`;
    else if (before[before.length - 1].range !== echo.range) this.message = `Echo after ${t}, not ${timeText(before[before.length - 1].time)}: it has moved. Set the ring to its range and log it.`;
    else this.message = `Echo after ${t} again: it has not moved. Set the ring to its range and log it.`;
    return echo;
  }
  private nothing(): void {
    if (this.missed) {
      this.message = 'The head turned away before the echo came back. Hold it still while it listens, and ping again.';
      return;
    }
    this.empty++;
    const before = this.echoes[this.echoes.length - 1];
    if (before && before.ping === this.pings - 2 && !this.has(before.id) && Math.abs(before.bearing - this.head) <= 2 * DETECT.halfBeam) {
      const moves = CONTACTS[before.id].length > 1;
      this.message = moves ? 'No echo now: it has moved out of the beam. Turn the head a little to either side and ping again.' : 'No echo now: the head has turned off it. Turn it back a little and ping again.';
      return;
    }
    const left = IDS.filter((id) => !this.has(id));
    if (this.empty >= LOST && left.length) {
      const next = left.map((id) => fixAt(id, this.pings).bearing).sort((a, b) => Math.abs(a - this.head) - Math.abs(b - this.head))[0];
      this.message = `No echo from there. Try further ${next < this.head ? 'left, towards the south-west' : 'right, towards the north-west'}.`;
      return;
    }
    this.message = 'No echo from there. Turn the head about 10° and ping again.';
  }

  /** Log the latest echo as a wreck, a shoal or a whale, at the range the ring is set to. */
  record(as: ContactId): LogResult {
    if (this.solved) return 'done';
    if (this.clock !== null) return 'busy';
    const e = this.last;
    if (!e) {
      this.message = this.pings ? 'The last ping brought no echo, so there is nothing to log.' : 'Nothing to log yet: strike the ping key.';
      return 'no-echo';
    }
    if (this.has(e.id)) {
      this.message = `The ${NAMES[e.id]} is in the log already. Sweep on.`;
      return 'twice';
    }
    const [was, now] = this.heard(e.id).slice(-2);
    if (!now || now.ping !== was.ping + 1) {
      this.message = 'One ping cannot show whether it moves. Ping it again first.';
      return 'once';
    }
    const want = rangeOf(e.time);
    if (Math.abs(this.ring - want) > DETECT.within + 1e-6) {
      if (Math.abs(this.ring - 2 * want) <= 2 * DETECT.within + 1e-6) {
        this.message = `${this.ring} m is how far the sound went, out and back. The object is half as far.`;
        return 'doubled';
      }
      this.message = `The ring is at ${this.ring} m. Work it out: range = ${DETECT.speed} m/s × ${timeText(e.time)} ÷ 2.`;
      return 'working';
    }
    if (as !== e.id) {
      this.message = this.why(as, e.id);
      return 'kind';
    }
    this.log.push({ id: e.id, bearing: e.bearing, range: this.ring });
    const left = IDS.length - this.log.length;
    const what = `${NAMES[e.id][0].toUpperCase()}${NAMES[e.id].slice(1)}: bearing ${bearingText(e.bearing)}, range ${this.ring} m.`;
    this.message = left ? `${what} ${left === 1 ? 'One more is' : 'Two more are'} out there: sweep on.` : `${what} All three are in the log.`;
    return 'ok';
  }
  /** why a contact is not what the student says it is */
  private why(as: ContactId, is: ContactId): string {
    if (is === 'whale') return 'It was somewhere else at the last ping. A wreck stays put, and this echo is not spread out like a shoal’s.';
    if (as === 'whale') return 'It was in the same place at both pings. Look at the echo itself: strong and sharp, or weak and spread out?';
    return is === 'wreck' ? 'This echo is strong and sharp. A shoal’s is weaker, spread out and flickering.' : 'This echo is weak and spread out. A steel hull gives a strong, sharp one.';
  }
}
