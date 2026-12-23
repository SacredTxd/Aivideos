// The salt bench with no drawing in it: the pressure pump and the salt in the sap, the two leaves under the lens,
// and the seedlings dropped at low and at high tide.
//
// What is real: seawater holds about 35 g of salt in each cubic decimetre. Mangrove roots let water in and hold back
// most of the salt: measured values run from about 90 % to more than 99 %. Trees of the api-api kind (Avicennia) let
// more in than those of the bakau kind (Rhizophora), and get rid of it through glands in their leaves. In the 1960s
// Scholander pressed seawater through cut mangrove roots and caught sap with little salt in it. To press fresh water
// out of seawater at all takes more than about 25 times the pressure of the air.
// What is a model: the two saps are 3.5 g/dm³ and 0.7 g/dm³ exactly, so 90 % and 98 % are kept out; the pump's stroke,
// its leak and the time a tube takes to fill; and the order in which the seedlings land.

export type Tree = 'apiapi' | 'bakau';
export const TREES: readonly Tree[] = ['apiapi', 'bakau'];
export const TREE_NAME: Record<Tree, string> = { apiapi: 'Api-api', bakau: 'Bakau' };

/** grams of salt in each cubic decimetre */
export const SEAWATER = 35;
export const SAP: Record<Tree, number> = { apiapi: 3.5, bakau: 0.7 };
/** The percentage of the seawater's salt that did not come through. */
export const keptOut = (sap: number, sea = SEAWATER): number => ((sea - sap) / sea) * 100;

/** The pump: pressures as a number of times the pressure of the air. */
export const PUMP = { stroke: 12, max: 40, leak: 1, need: 25 } as const;
/** Parts of the tube that fill in a second at this pressure. Below the pressure it takes, nothing comes through. */
export const flow = (pressure: number): number => (pressure > PUMP.need ? (pressure - PUMP.need) * 0.06 : 0);

export type Landing = 'stands' | 'flat' | 'floats';
/** at low tide some darts stick upright in the mud and the others fall over; which ones is made up */
export const LOW: readonly Landing[] = ['stands', 'flat', 'flat', 'stands'];
export const LANDING_WORD: Record<Landing, string> = { stands: 'It sticks upright in the mud', flat: 'It lies flat on the mud', floats: 'It floats away on the tide' };

export class SaltModel {
  /** the root piece in the pump, the pressure there and how full the sap tube is */
  root: Tree | null = null;
  pressure = 0;
  tube = 0;
  readonly sap: Partial<Record<Tree, number>> = {};
  /** the leaf under the lens now, and those that have been looked at */
  leaf: Tree | null = null;
  readonly seen = new Set<Tree>();
  /** how high the tide stands, 0 to 1 */
  tide = 0;
  low = 0;
  high = 0;
  last: Landing | null = null;

  fit(t: Tree): boolean {
    if (this.root === t) return false;
    this.root = t;
    this.pressure = 0;
    this.tube = 0;
    return true;
  }
  pump(): boolean {
    if (!this.root) return false;
    this.pressure = Math.min(PUMP.max, this.pressure + PUMP.stroke);
    return true;
  }
  /** returns true when a tube has just filled and been measured */
  tick(dt: number): boolean {
    if (!this.root) return false;
    this.tube = Math.min(1, this.tube + flow(this.pressure) * dt);
    this.pressure = Math.max(0, this.pressure - PUMP.leak * dt);
    if (this.tube >= 1 && this.sap[this.root] === undefined) {
      this.sap[this.root] = SAP[this.root];
      return true;
    }
    return false;
  }
  look(t: Tree | null): boolean {
    if (this.leaf === t) return false;
    this.leaf = t;
    if (t) this.seen.add(t);
    return true;
  }
  /** Let a seedling fall: how it lands. */
  drop(): Landing {
    if (this.tide >= 0.5) {
      this.high++;
      this.last = 'floats';
    } else {
      this.last = LOW[this.low % LOW.length];
      this.low++;
    }
    return this.last;
  }
  get rootsDone(): boolean {
    return TREES.every((t) => this.sap[t] !== undefined);
  }
  get leavesDone(): boolean {
    return this.seen.size === TREES.length;
  }
  get dropsDone(): boolean {
    return this.low >= 2 && this.high >= 1;
  }
  get solved(): boolean {
    return this.rootsDone && this.leavesDone && this.dropsDone;
  }
}
