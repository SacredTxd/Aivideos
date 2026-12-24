// The camp after dark: fireflies over the grass, and the crickets.
import type * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import type { Host } from '../../core/types';
import { NIGHT } from '../night';
import { groundAt } from './land';
import { REST } from './layout';

/** Fireflies over the grass by the wood, round the hill's foot and behind the tents: x, y, z and a number of its own each. */
export function fireflies(): [number, number, number, number][] {
  const R = rng(808);
  return Array.from({ length: 90 }, (_, i) => {
    const [x, z] = i < 34 ? [42 + R() * 68, 114.5 + R() * 5] : i < 66 ? [80 + R() * 31, 83 + R() * 36] : [41 + R() * 18, 85 + R() * 30];
    return [x, groundAt(x, z) + 0.35 + R() * 1.3, z, R()];
  });
}

/** Two crickets, quiet and only while the student walks about in the camp at night. */
export class NightSounds {
  private voices: ReturnType<Host['voice']>[] | null = null;
  private age = 0;
  private t = 0;

  update(dt: number, host: Host, at: THREE.Vector3, here: boolean): void {
    if (!here || !host.exploring() || NIGHT.value <= 0.5) return this.stop();
    this.age += dt;
    // sound may only have been unlocked since the last try, so the voices are made afresh now and then
    if (this.voices && this.age > 25) this.stop();
    if (!this.voices) {
      this.voices = [host.voice('sine', 4300), host.voice('sine', 4750)];
      this.age = 0;
    }
    this.t += dt;
    // a little quieter where people lie and look up at the stars
    const quiet = 0.55 + 0.45 * smooth(4, 16, Math.hypot(at.x - REST.x, at.z - REST.z));
    this.voices.forEach((v, i) => {
      // a chirp of a tenth of a second, a little over once a second, in bouts with rests between
      const beat = (this.t * (1.35 + i * 0.22) + i * 0.4) % 1;
      const bout = Math.sin((this.t / (11 + i * 4)) * TAU + i * 2) > -0.35;
      v.set(NIGHT.value * quiet * (bout && beat < 0.14 ? 0.03 : 0));
    });
  }

  stop(): void {
    this.voices?.forEach((v) => v.stop());
    this.voices = null;
  }
}
