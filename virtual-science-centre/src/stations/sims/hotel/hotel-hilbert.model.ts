// Hilbert's hotel as rules on whole numbers: rooms 1, 2, 3 … without end, and every one of them taken.
// The rules move everybody at once, and each is one-to-one: no two guests are ever sent to the same room.

/** The first move: everyone goes k rooms on. The guest of room n goes to n + k, and rooms 1 to k are left free. */
export const shiftTo = (n: number, k: number): number => n + k;
/** The second move: everyone goes to twice the number of their own room, and every odd room is left free. */
export const doubleTo = (n: number): number => 2 * n;
/** Where guest number k of the endless coach goes after the second move: the k-th odd number. */
export const oddRoom = (k: number): number => 2 * k - 1;

const primes: number[] = [3];
/** The c-th odd prime number: 3, 5, 7, 11, 13 … */
export function oddPrime(c: number): number {
  for (let n = primes[primes.length - 1] + 2; primes.length < c; n += 2) if (primes.every((p) => n % p !== 0)) primes.push(n);
  return primes[c - 1];
}
/** Endlessly many endless coaches, after the second move: guest g of coach c goes to the c-th odd prime to the power g. */
export const powerRoom = (c: number, g: number): number => oddPrime(c) ** g;
/** Who from the endless coaches is sent to room n: the coach and the guest's number in it, or null if nobody is. */
export function fromCoach(n: number): { coach: number; guest: number } | null {
  if (n < 3 || n % 2 === 0) return null;
  for (let c = 1; oddPrime(c) <= n; c++) {
    const p = oddPrime(c);
    if (n % p) continue;
    let g = 0;
    let m = n;
    for (; m % p === 0; m /= p) g++;
    return m === 1 ? { coach: c, guest: g } : null;
  }
  return null;
}

/** what is asked of the student: one more guest, five more, an endless coach; then everyone is in, and as an extra endless coaches */
export type Stage = 'one' | 'five' | 'coach' | 'done' | 'all';
/** how many rooms on the guests can be moved by hand */
export const MOST = 8;

export type Rung =
  /** nobody has moved, so there is no free room */
  | { kind: 'full' }
  /** so many guests have gone in, to rooms 1 to that number; `spare` rooms more had been freed than were needed */
  | { kind: 'some'; entered: number; spare: number; stage: Stage }
  /** the endless coach has gone in, one guest to each odd room */
  | { kind: 'odd'; stage: Stage }
  /** the endless coaches have gone in, to the powers of the odd primes */
  | { kind: 'powers'; stage: Stage };

export class HotelModel {
  stage: Stage = 'one';
  /** guests in the lobby without a room; Infinity for the endless coach and for the endless coaches */
  waiting = 1;
  /** how many rooms on everyone has moved */
  shift = 0;
  /** everyone has gone to twice their room's number */
  doubled = false;
  /** how many guests have been let in from the endless coach in ones and twos, which never makes its line shorter */
  trickle = 0;

  /** The second move can be made once somebody is waiting who needs it. */
  get canDouble(): boolean {
    return this.waiting === Infinity;
  }
  get moved(): boolean {
    return this.shift > 0 || this.doubled;
  }
  get solved(): boolean {
    return this.stage === 'done' || this.stage === 'all';
  }

  /** Stand everyone k rooms on from where they woke up. */
  setShift(k: number): void {
    if (this.stage === 'all' || this.doubled) return;
    this.shift = Math.min(MOST, Math.max(0, Math.round(k)));
  }
  double(): void {
    if (!this.canDouble) return;
    this.shift = 0;
    this.doubled = true;
  }
  undouble(): void {
    this.doubled = false;
  }

  /** The room in which the guest of room n is now. */
  roomOf(n: number): number {
    return this.doubled ? doubleTo(n) : shiftTo(n, this.shift);
  }
  /** Is room r free before anybody new is let in? */
  isFree(r: number): boolean {
    return this.doubled ? r % 2 === 1 : r <= this.shift;
  }

  /** The bell: guests waiting in the lobby go to the rooms that are free. Everyone then belongs to the room they are in. */
  ring(): Rung {
    if (!this.moved || this.stage === 'all') return { kind: 'full' };
    if (this.doubled) {
      this.doubled = false;
      if (this.stage === 'coach') {
        this.stage = 'done';
        this.waiting = Infinity;
        this.trickle = 0;
        return { kind: 'odd', stage: this.stage };
      }
      this.stage = 'all';
      this.waiting = 0;
      return { kind: 'powers', stage: this.stage };
    }
    const entered = Math.min(this.shift, this.waiting);
    const spare = this.shift - entered;
    this.shift = 0;
    if (this.waiting === Infinity) this.trickle += entered;
    else {
      this.waiting -= entered;
      if (this.waiting === 0) {
        this.stage = this.stage === 'one' ? 'five' : 'coach';
        this.waiting = this.stage === 'five' ? 5 : Infinity;
      }
    }
    return { kind: 'some', entered, spare, stage: this.stage };
  }
}
