// The popcorn box as plain numbers. Squares of side x are cut out of the corners of a card and the sides are folded up: the
// volume is x(a − 2x)(b − 2x), and there is one x that makes it largest. The third order turns it round: a box with a square
// base must hold a given volume, with the least card.
import { clamp } from '../../../core/math';

export interface Order {
  id: 'square' | 'long' | 'least';
  title: string;
  /** the card, in cm; for the last order there is none */
  card: [number, number] | null;
  /** what the slider sets: the cut, or the width of the base */
  min: number;
  max: number;
  step: number;
  from: number;
  /** the value that is best */
  best: number;
}
export const HOLDS = 4000;
export const ORDERS: readonly Order[] = [
  { id: 'square', title: 'A card of 30 cm by 30 cm', card: [30, 30], min: 0.5, max: 14.5, step: 0.5, from: 10, best: 5 },
  { id: 'long', title: 'A card of 48 cm by 30 cm', card: [48, 30], min: 0.5, max: 14.5, step: 0.5, from: 2, best: 6 },
  { id: 'least', title: 'A box for 4000 cm³, with the least card', card: null, min: 10, max: 32, step: 1, from: 12, best: 20 },
];
/** sheets of card for each order; then a new pack is opened */
export const SHEETS = 5;

export const volume = (a: number, b: number, x: number): number => x * (a - 2 * x) * (b - 2 * x);
/** the card a box without a lid needs: a square base of side x and four walls */
export const area = (x: number): number => x * x + (4 * HOLDS) / x;
/** how wide, how deep and how high the box is */
export const size = (o: Order, x: number): [number, number, number] => (o.card ? [o.card[0] - 2 * x, o.card[1] - 2 * x, x] : [x, x, HOLDS / (x * x)]);
export const value = (o: Order, x: number): number => (o.card ? volume(o.card[0], o.card[1], x) : area(x));

export class PopcornModel {
  order = 0;
  x: number = ORDERS[0].from;
  sheets = SHEETS;
  packs = 0;
  /** what was made, by order: the slider's value and what came out */
  readonly made: { x: number; v: number }[][] = ORDERS.map(() => []);
  readonly done: boolean[] = ORDERS.map(() => false);
  /** the box on the bench; null while the card is flat */
  box: { x: number; v: number } | null = null;

  get now(): Order {
    return ORDERS[this.order];
  }
  set(x: number): void {
    const o = this.now;
    const to = clamp(Math.round(x / o.step) * o.step, o.min, o.max);
    if (to === this.x) return;
    this.x = to;
    this.box = null;
  }
  /** cut, fold and fill it */
  make(): boolean {
    if (this.box) return false;
    if (!this.sheets) {
      this.sheets = SHEETS;
      this.packs++;
    }
    this.sheets--;
    this.box = { x: this.x, v: value(this.now, this.x) };
    if (!this.made[this.order].some((m) => m.x === this.x)) this.made[this.order].push(this.box);
    if (this.x === this.now.best) this.done[this.order] = true;
    return true;
  }
  begin(order: number): void {
    this.order = order;
    this.x = this.now.from;
    this.sheets = SHEETS;
    this.box = null;
  }
  /** the best one made so far in this order */
  get best(): { x: number; v: number } | null {
    const s = this.now.card ? 1 : -1;
    return this.made[this.order].reduce<{ x: number; v: number } | null>((a, b) => (!a || s * b.v > s * a.v ? b : a), null);
  }
  get solved(): boolean {
    return this.done[0] && this.done[1];
  }
}
