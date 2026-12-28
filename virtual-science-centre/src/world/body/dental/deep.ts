// The deep cavity: decay that reaches down almost to the pulp. The fast drill opens the enamel, and the slow bur takes
// the soft decay out from above the pulp. It goes on into firm, healthy tooth as well if it is not lifted, and then
// through to the pulp. Plain numbers, as in cavity.ts: 1 is 5 mm.
import { clamp, smooth } from '../../../core/math';
import { ENAMEL, Molar, PITS, REACH, type Touch, type Way } from './cavity';

/** what lies between the soft decay and the pulp at the thinnest place: 1.3 mm, and 0.4 mm of it firm but stained */
export const OVER_PULP = 0.26;
export const FIRM = 0.08;
/** with less than this over the pulp (0.5 mm) the tooth is in danger */
export const THIN = 0.1;
/** the fast drill has a bur of 3 mm: it cannot reach the pulp */
export const FAST = 0.6;
/** how fast the slow bur goes down, a second: in soft decay, in firm stained tooth, in healthy dentine and in enamel */
export const SLOW = { soft: 0.9, firm: 0.3, dentine: 0.12, enamel: 0.04 } as const;

/** a colour as the shaders count it */
export const tone = (hex: number): readonly [number, number, number] => {
  const c = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return [c(((hex >> 16) & 255) / 255), c(((hex >> 8) & 255) / 255), c((hex & 255) / 255)];
};
const HUE = { firm: tone(0xb98546), blush: tone(0xe58a72), pulp: tone(0xb3121c), cap: tone(0xdfe4e6) } as const;

/** a cut through the tooth along the row, at the place of the tool: heights at each x, from the cheek's side */
export interface Cut {
  x: Float32Array;
  /** the old surface, the surface now, the bottom of the soft decay and of the stained layer, and the roof of the pulp (−9 where there is none) */
  top: Float32Array;
  now: Float32Array;
  soft: Float32Array;
  firm: Float32Array;
  pulp: Float32Array;
  /** how thick the new filling is */
  paste: Float32Array;
}

export class DeepMolar extends Molar {
  /** height of the roof of the pulp under each point, −9 beside it */
  readonly roof = new Float32Array(this.net.x.length).fill(-9);
  private readonly capped = new Float32Array(this.net.x.length);
  /** what is left over the pulp at the thinnest place */
  left = OVER_PULP;
  /** where the bur went through, if it did */
  hole: { x: number; z: number } | null = null;
  private readonly side = Math.sqrt(this.net.x.length);

  constructor(seed: number) {
    super('deep', seed);
    const { r, at } = this;
    const { x, z, y } = this.net;
    // under the grooves in the middle of the tooth, where the pulp is
    const pit = PITS[Math.floor(r() * PITS.length)];
    at.x = pit[0] * 0.55;
    at.z = pit[1];
    at.r = 0.47 + 0.06 * r();
    at.deep = 0.74 + 0.05 * r();
    const [p1, p2] = [r() * 6.28, r() * 6.28];
    for (let i = 0; i < x.length; i++) {
      const [dx, dz] = [x[i] - at.x, z[i] - at.z];
      const f = Math.atan2(dz, dx);
      const far = Math.hypot(dx, dz * 1.1) / (at.r * (1 + 0.1 * Math.sin(2 * f + p1) + 0.07 * Math.sin(3 * f + p2)));
      if (far >= 1) continue;
      this.decay[i] = at.deep * (1 - far * far) ** 0.6;
      this.dug[i] = Math.min(this.decay[i], 0.12 * Math.exp(-((far / 0.2) ** 2)));
      this.total += this.decay[i];
      this.zone[i] = 1;
    }
    // the pulp: a horn that points up at the decay, as high as leaves OVER_PULP at the thinnest place
    let high = Infinity;
    const down = (i: number): number => 0.6 * Math.hypot(x[i] - at.x, z[i] - at.z) ** 1.5;
    for (let i = 0; i < x.length; i++) if (this.zone[i]) high = Math.min(high, y[i] - this.decay[i] + down(i));
    for (let i = 0; i < x.length; i++) if (Math.hypot(x[i] - at.x * 0.6, (z[i] - at.z) * 1.15) < 0.6) this.roof[i] = high - OVER_PULP - down(i);
  }

  /** The fast drill: through enamel and decay alike, but no deeper than its bur is long. */
  open(x: number, z: number, dt: number): Touch {
    let [did, bad, sound] = [0, 0, 0];
    this.each(x, z, REACH.drill, (i, k) => {
      const soft = this.decay[i] - this.dug[i];
      const cut = Math.min((soft > 0 ? 1.6 : 0.3) * dt * (0.35 + 0.65 * k), Math.max(0, Math.min(FAST, this.decay[i] + 0.07) - this.dug[i]));
      this.dug[i] += Math.max(0, cut);
      if (soft > 0) {
        did += cut;
        bad++;
      } else sound++;
    });
    return { did, harm: bad < 3 && sound > 0 };
  }
  private lid(i: number): number {
    return Math.min(this.decay[i], ENAMEL + 0.03);
  }
  get opened(): number {
    let [n, all] = [0, 0];
    for (let i = 0; i < this.zone.length; i++) if (this.zone[i]) {
      all++;
      if (this.dug[i] >= this.lid(i) * 0.96) n++;
    }
    return n / all;
  }
  /** The last crumbs of the enamel's edge break off by themselves. */
  finishOpening(): void {
    for (let i = 0; i < this.zone.length; i++) if (this.zone[i]) this.dug[i] = Math.max(this.dug[i], this.lid(i));
  }

  /** The slow bur. It takes what is under it, soft or not: quickly in soft decay, and slowly on into healthy tooth. */
  dig(x: number, z: number, dt: number): Touch {
    let [did, bad, sound] = [0, 0, 0];
    this.each(x, z, REACH.bur, (i, k) => {
      const w = 0.3 + 0.7 * k;
      const soft = this.decay[i] - this.dug[i];
      if (soft > 0) {
        this.dug[i] += Math.min(soft, SLOW.soft * dt * w);
        did += SLOW.soft * dt * w;
        if (k > 0.2) bad++;
      } else {
        const firm = this.decay[i] > 0.3 && soft > -FIRM;
        this.dug[i] += (firm ? SLOW.firm : this.dug[i] > ENAMEL ? SLOW.dentine : SLOW.enamel) * dt * w;
        sound++;
      }
      const over = this.net.y[i] - this.dug[i] - this.roof[i];
      if (over < this.left) {
        this.left = over;
        if (over <= 0 && !this.hole) this.hole = { x: this.net.x[i], z: this.net.z[i] };
      }
    });
    this.left = Math.max(0, this.left);
    return { did, harm: bad < 3 && sound > 0 };
  }
  /** Is anything soft left under the bur at (x, z)? */
  softAt(x: number, z: number): boolean {
    let n = 0;
    this.each(x, z, REACH.bur, (i, k) => {
      if (k > 0.2 && this.decay[i] - this.dug[i] > 0.02) n++;
    });
    return n > 3;
  }
  override finishDrilling(): void {
    for (let i = 0; i < this.decay.length; i++) {
      this.dug[i] = Math.max(this.dug[i], this.decay[i]);
      this.zone[i] = this.dug[i] > 0.004 ? 1 : 0;
    }
  }

  /** Calcium cement over the place where the pulp is open. */
  cap(x: number, z: number, dt: number): Touch {
    let did = 0;
    const h = this.hole!;
    this.each(x, z, REACH.cap, (i, k) => {
      if (Math.hypot(this.net.x[i] - h.x, this.net.z[i] - h.z) > 0.24) return;
      const add = Math.min(1 - this.capped[i], 2.4 * dt * (0.3 + k));
      this.capped[i] += add;
      did += add;
    });
    return { did };
  }
  get covered(): number {
    let [n, all] = [0, 0];
    const h = this.hole;
    if (!h) return 1;
    for (let i = 0; i < this.capped.length; i++) if (Math.hypot(this.net.x[i] - h.x, this.net.z[i] - h.z) < 0.17) {
      all++;
      if (this.capped[i] > 0.5) n++;
    }
    return n / all;
  }

  /** the glass cement hardens by itself, all through: it needs no layers */
  protected override want(i: number): number {
    return this.room(i);
  }
  /** The paste is hard, and stands a little proud in two or three places. */
  harden(): void {
    this.finishLayer();
    for (let i = 0; i < this.soft.length; i++) {
      this.hard[i] += this.soft[i];
      this.soft[i] = 0;
    }
    this.layers = 1;
    this.raise();
  }

  protected override needs(i: number, step: Way, level: number): boolean {
    if (step === 'open') return !!this.zone[i] && this.dug[i] < this.lid(i) * 0.96;
    if (step === 'cap') return Math.hypot(this.net.x[i] - this.hole!.x, this.net.z[i] - this.hole!.z) < 0.17 && this.capped[i] <= 0.5;
    return super.needs(i, step, level);
  }

  /** the colours of the bottom of the hole: stained firm tooth, the pulp that shimmers through, and the open pulp */
  override under(i: number, mix: (to: readonly number[], k: number) => void): number {
    if (this.dug[i] < 0.02 || this.decay[i] - this.dug[i] > 0.004) return 0;
    if (this.decay[i] > 0.3) mix(HUE.firm, 0.75 * clamp(1 - (this.dug[i] - this.decay[i]) / FIRM, 0, 1));
    const over = this.net.y[i] - this.dug[i] - this.roof[i];
    mix(HUE.blush, 0.6 * (1 - smooth(0.03, 0.15, over)));
    // the open pulp bleeds round the place where the bur went through
    if (over < 0.02) mix(HUE.pulp, 1);
    if (this.hole) mix(HUE.pulp, 1 - smooth(0.09, 0.17, Math.hypot(this.net.x[i] - this.hole.x, this.net.z[i] - this.hole.z)));
    if (this.capped[i]) mix(HUE.cap, smooth(0.1, 0.5, this.capped[i]));
    return over < 0.02 && this.capped[i] < 0.5 ? -0.25 : 0;
  }

  /** the cut through the tooth at (x, z) */
  cut(x: number, z: number): Cut {
    const { net, side } = this;
    let [best, far] = [0, Infinity];
    for (let i = 0; i < net.x.length; i++) {
      const d = (net.x[i] - x) ** 2 + (net.z[i] - z) ** 2;
      if (d < far) [best, far] = [i, d];
    }
    const from = Math.floor(best / side) * side;
    const row = (fn: (i: number) => number): Float32Array => Float32Array.from({ length: side }, (_, k) => fn(from + k));
    return {
      x: row((i) => net.x[i]),
      top: row((i) => net.y[i]),
      now: row((i) => net.y[i] - this.dug[i] + this.hard[i] + this.soft[i]),
      soft: row((i) => net.y[i] - this.decay[i]),
      firm: row((i) => net.y[i] - this.decay[i] - (this.decay[i] > 0.3 ? FIRM : 0)),
      pulp: row((i) => this.roof[i]),
      paste: row((i) => this.hard[i] + this.soft[i]),
    };
  }
}
