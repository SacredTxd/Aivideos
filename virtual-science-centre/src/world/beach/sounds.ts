// What one hears on the beach: small waves that break, run up with a hiss and slide back, and at night the crackle of the
// campfire. All of it is made from noise by the game's own voices, quiet, and louder nearer to where it comes from.
import type * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import type { Host } from '../../core/types';
import { FIRE_LEVEL } from './fire';
import { FIRE } from './layout';
import { shoreX } from './shore';

/** how high up the sand a wave stands, 0 to 1, over one of its rounds: quickly up and slowly back (as the water is drawn in ground.ts) */
const run = (u: number): number => (u < 0.34 ? Math.sin((u / 0.34) * (Math.PI / 2)) : 1 - smooth(0, 1, (u - 0.34) / 0.66));

export class BeachSounds {
  private voices: { surf: ReturnType<Host['voice']>; hiss: ReturnType<Host['voice']>; fire: ReturnType<Host['voice']> } | null = null;
  private age = 0;
  private pop = 0;

  /** `t` is the time the water is drawn at, so that a wave is heard when it is seen. */
  update(dt: number, t: number, host: Host, at: THREE.Vector3, near: boolean): void {
    if (!near || !host.exploring()) return this.stop();
    this.age += dt;
    // sound may only have been unlocked since the last try, so the voices are made afresh now and then
    if (this.voices && this.age > 25) this.stop();
    if (!this.voices) {
      this.voices = { surf: host.voice('noise', 340), hiss: host.voice('noise', 1900), fire: host.voice('noise', 900) };
      this.age = 0;
    }
    const z = clamp(at.z, 97, 151);
    const loud = smooth(46, 3, Math.max(0, at.x - shoreX(z)) + Math.max(0, 96 - at.z) * 1.4);
    const wave = (period: number, shift: number): number => run((((t / period + shift) % 1) + 1) % 1);
    const a = wave(6.8, 0.24 * Math.sin(z * 0.13) + 0.12 * Math.sin(z * 0.31 + 1));
    const b = wave(9.7, 0.31 * Math.sin(z * 0.09 + 2) + 0.1 * Math.sin(z * 0.27));
    const high = Math.max(a, b * 0.8);
    this.voices.surf.set(loud * (0.035 + 0.075 * high), 260 + 260 * high);
    this.voices.hiss.set(loud * loud * (0.006 + 0.034 * high * high), 1500 + 1300 * high);
    this.pop = Math.max(0, this.pop - dt * 7);
    if (Math.random() < dt * 5) this.pop = 0.3 + Math.random() * 0.7;
    const level = FIRE_LEVEL.value * smooth(16, 2, Math.hypot(at.x - FIRE.x, at.z - FIRE.z));
    this.voices.fire.set(level * (0.05 + 0.2 * this.pop), 700 + 2600 * this.pop);
  }

  stop(): void {
    if (!this.voices) return;
    for (const v of Object.values(this.voices)) v.stop();
    this.voices = null;
  }
}
