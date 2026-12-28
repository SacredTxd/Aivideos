// The tooth that gets a crown: it is ground down to a stump, scanned, covered with cement and closed with the crown.
// Plain numbers, as in cavity.ts: 1 is 5 mm.
import { clamp, smooth } from '../../../core/math';
import { FIRST, Molar, REACH, rim, type Touch, type Way } from './cavity';
import { tone } from './deep';

/** what the drill takes off for the crown: 1.5 mm from the top and 1 mm from the sides */
export const TOP = 0.3;
export const SIDE = 0.2;
/** height of the step in the side of the stump on which the crown's edge sits */
export const SHOULDER = 0.28;
/** the three colours of teeth in the game, as what a white tooth is multiplied by; the samples have the same */
export const TINTS: readonly [number, number, number][] = [[1, 1, 1], [0.95, 0.86, 0.68], [0.84, 0.69, 0.46]];
/** ground this much too deep, a place counts as weakened; and the share of the tooth that may be */
export const WEAK = { deep: 1.25, share: 0.06 } as const;

const HUE = { dye: tone(0x2fa866), dentine: tone(0xe3bd7c), deep: tone(0xc98f4a), old: tone(0x7d858c), crack: tone(0x2a1c12), scan: tone(0x37b6e6), dark: tone(0x0f5f8c), lute: tone(0xf2ecd2) } as const;

export interface Bead {
  x: number;
  y: number;
  z: number;
  r: number;
  left: number;
}

export class CrownMolar extends Molar {
  /** how much of what has to go is gone at each point: 1 is just right, more is too much */
  readonly off = new Float32Array(this.net.x.length);
  readonly scan = new Float32Array(this.net.x.length);
  readonly lute = new Float32Array(this.net.x.length);
  private readonly moved = { x: Float32Array.from(this.net.x), z: Float32Array.from(this.net.z) };
  /** which of the three colours this patient's teeth have */
  readonly shade: number;
  /** the green dye is on: it shows where there is still something to grind */
  dyed = false;
  /** how far the crown has been pressed down, 0 to 1, and whether it is on */
  seated = 0;
  crowned = false;
  beads: Bead[] = [];
  private readonly turn: number;

  constructor(seed: number) {
    super('crown', seed);
    this.shade = Math.floor(this.r() * TINTS.length);
    this.turn = this.r() * 6.28;
    this.zone.fill(1);
    this.at.x = this.at.z = 0;
    this.at.r = 0.72;
    this.seen = this.moved;
  }

  override height(i: number): number {
    if (this.crowned) return this.net.y[i] + this.high[i];
    return this.net.y[i] - TOP * this.off[i] + 0.03 * this.lute[i];
  }

  /** The drill grinds the top and the edge. It is quick down to the right shape, and slower beyond it. */
  grind(x: number, z: number, dt: number): Touch {
    let [did, over, all] = [0, 0, 0];
    this.each(x, z, REACH.shape, (i, k) => {
      const w = 0.3 + 0.7 * k;
      const was = this.off[i];
      if (k > 0.25) {
        all++;
        if (was >= 1.02) over++;
      }
      this.off[i] = Math.min(1.6, was < 1 ? Math.min(1.04, was + 3.4 * dt * w) : was + 0.13 * dt * w);
      if (was < 1) did += this.off[i] - was;
      this.shift(i);
    });
    return { did, harm: all > 0 && over > 0.7 * all };
  }
  /** a point of the side moves in as it is ground */
  private shift(i: number): void {
    const [x, z, rho] = [this.net.x[i], this.net.z[i], this.net.rho[i]];
    const r = Math.hypot(x, z);
    const k = r > 1e-5 ? (r - SIDE * this.off[i] * smooth(0.2, 1, rho)) / r : 1;
    this.moved.x[i] = x * k;
    this.moved.z[i] = z * k;
  }
  get shaped(): number {
    return this.share(this.off, 0.9);
  }
  finishShaping(): void {
    for (let i = 0; i < this.off.length; i++) {
      this.off[i] = Math.max(1, this.off[i]);
      this.shift(i);
    }
    this.dyed = false;
  }
  /** Was more taken off than the crown needs? */
  get weak(): boolean {
    let n = 0;
    for (const v of this.off) if (v > WEAK.deep) n++;
    return n > WEAK.share * this.off.length;
  }

  sweep(x: number, z: number, dt: number): Touch {
    return { did: this.lay(this.scan, x, z, REACH.scan, 4.5 * dt) };
  }
  get scanned(): number {
    return this.share(this.scan);
  }
  /** The computer has what it needs: the net of the scan goes. */
  finishScanning(): void {
    this.scan.fill(0);
  }
  spread(x: number, z: number, dt: number): Touch {
    return { did: this.lay(this.lute, x, z, REACH.lute, 7 * dt) };
  }
  get spreaded(): number {
    return this.share(this.lute);
  }

  /** The crown is pressed down, if it is held over the stump. */
  press(x: number, z: number, dt: number): Touch {
    if (Math.hypot(x, z) > 0.75) return { did: 0 };
    const add = Math.min(1 - this.seated, dt / 1.5);
    this.seated += add;
    return { did: add };
  }
  /** It sits: the tooth has its old shape again, and cement has come out round the edge. */
  finishSeating(): void {
    this.crowned = true;
    this.seated = 1;
    this.scan.fill(0);
    this.lute.fill(0);
    this.moved.x.set(this.net.x);
    this.moved.z.set(this.net.z);
    // on the side of the cheek and of the tongue: beside the neighbours it cannot be reached here
    for (const side of [1, -1]) for (let n = 0; n < 5; n++) {
      const f = side * (Math.PI * (0.24 + 0.13 * n) + 0.08 * Math.sin(this.turn + n * 2.1));
      const far = rim(Math.cos(f), Math.sin(f), FIRST) + 0.1;
      this.beads.push({ x: far * Math.cos(f), y: SHOULDER + 0.12, z: far * Math.sin(f), r: 0.085 + 0.03 * Math.abs(Math.sin(this.turn * 3 + n)), left: 1 });
    }
    this.raise();
  }
  /** Flick the cement off. Returns what came off just now as well. */
  flick(x: number, z: number, dt: number): Touch & { gone: Bead[] } {
    let did = 0;
    const gone: Bead[] = [];
    for (const b of this.beads) {
      if (!b.left || Math.hypot(b.x - x, b.z - z) > REACH.wipe) continue;
      const add = Math.min(b.left, dt / 0.35);
      b.left -= add;
      did += add;
      if (b.left < 0.02) {
        b.left = 0;
        gone.push(b);
      }
    }
    return { did, gone };
  }
  get wiped(): number {
    return this.beads.length ? 1 - this.beads.reduce((n, b) => n + b.left, 0) / this.beads.length : 0;
  }

  override next(step: Way, x: number, z: number): [number, number] | null {
    if (step === 'seat') return [0, 0];
    if (step !== 'wipe') return super.next(step, x, z);
    const left = this.beads.filter((b) => b.left).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    return left.length ? [left[0].x, left[0].z] : null;
  }
  protected override needs(i: number, step: Way, level: number): boolean {
    if (step === 'shape') return this.off[i] < 0.9;
    if (step === 'scan') return this.scan[i] < 0.5;
    if (step === 'lute') return this.lute[i] < 0.5;
    return super.needs(i, step, level);
  }

  /** an old grey filling with a crack beside it, the dye, the ground tooth, the scan and the cement */
  override under(i: number, mix: (to: readonly number[], k: number) => void): number {
    if (this.crowned) return 0;
    const [x, z] = [this.net.x[i], this.net.z[i]];
    const [f, r] = [Math.atan2(z, x), Math.hypot(x, z)];
    const off = this.off[i];
    let rough = 0;
    mix(HUE.dentine, 0.75 * smooth(0.25, 1, off));
    mix(HUE.deep, 0.8 * smooth(1.08, 1.45, off));
    if (off > 0.05) rough += 0.25;
    const edge = 0.52 + 0.07 * Math.sin(3 * f + this.turn) + 0.04 * Math.sin(5 * f);
    mix(HUE.old, 0.9 * (1 - smooth(edge - 0.02, edge + 0.02, r)));
    // the crack runs from the filling out to the edge
    const away = Math.sin(f - this.turn - 0.18 * Math.sin(r * 13));
    if (Math.cos(f - this.turn) > 0) mix(HUE.crack, 0.85 * (1 - smooth(0.012, 0.034, Math.abs(away) * r)) * smooth(edge, edge + 0.05, r) * (1 - 0.6 * clamp(off, 0, 1)));
    if (this.dyed) mix(HUE.dye, 0.72 * (1 - smooth(0.7, 0.93, off)));
    if (this.scan[i]) {
      const line = (v: number): number => 1 - smooth(0.006, 0.016, Math.abs(((v * 10) % 1 + 1) % 1 - 0.5) / 10);
      const k = smooth(0.05, 0.6, this.scan[i]);
      mix(HUE.scan, 0.62 * k);
      mix(HUE.dark, 0.7 * k * Math.max(line(x), line(z)));
    }
    if (this.lute[i]) {
      mix(HUE.lute, 0.95 * smooth(0.05, 0.6, this.lute[i]));
      rough -= 0.3 * this.lute[i];
    }
    return rough;
  }
}
