// The camp after dark: pools of light under the lamps, fireflies over the grass, the three lamps the world lends for
// the ground near the student, the crackle of the fire and the crickets.
import * as THREE from 'three';
import { clamp, rng, smooth, TAU } from '../../core/math';
import type { Host, Lamp } from '../../core/types';
import { NIGHT } from '../night';
import { FIRE_LEVEL } from './fire';
import { groundAt } from './land';
import { FIRE } from './layout';
import type { Pool } from './site';

/** Pools of light and fireflies: one mesh of soft cards that add their light to what lies behind them. */
export function buildNightLights(pools: Pool[], calm: boolean): { mesh: THREE.Mesh; update(dt: number): void; dispose(): void } {
  const at: number[] = [];
  const size: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  for (const p of pools) {
    at.push(p.x, p.y, p.z);
    size.push(p.r * 2, 0, 0);
    c.setHex(p.colour);
    col.push(c.r * p.strength, c.g * p.strength, c.b * p.strength);
  }
  const R = rng(808);
  for (let i = 0; i < 90; i++) {
    // over the grass by the wood, round the hill's foot and behind the tents, away from the fire
    const [x, z] = i < 34 ? [42 + R() * 68, 114.5 + R() * 5] : i < 66 ? [80 + R() * 31, 83 + R() * 36] : [41 + R() * 18, 85 + R() * 30];
    at.push(x, groundAt(x, z) + 0.35 + R() * 1.3, z);
    size.push(0.11, 2, R());
    const v = 1.5 + R() * 0.8;
    col.push(0.78 * v, 1.0 * v, 0.26 * v);
  }
  const card = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = card.index;
  g.setAttribute('position', card.attributes.position);
  g.setAttribute('uv', card.attributes.uv);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 3));
  g.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
  g.instanceCount = at.length / 3;
  const time = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: { time, night: NIGHT },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    vertexShader: `
      attribute vec3 aAt; attribute vec3 aSize; attribute vec3 aCol; // aSize: width, kind, seed
      uniform float time; uniform float night; varying vec2 vUv; varying vec3 vCol;
      void main(){
        vUv = uv - 0.5; vCol = aCol * night;
        if (aSize.y < 1.0) {
          // a pool of light, lying on the ground
          vec3 p = aAt + vec3(uv.x - 0.5, 0.0, 0.5 - uv.y) * aSize.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        } else {
          // a firefly: wanders about its place and blinks every few seconds
          float s = aSize.z * 40.0;
          vec3 p = aAt + vec3(sin(time * 0.31 + s) + sin(time * 0.17 + s * 2.0), 0.35 * sin(time * 0.43 + s * 3.0), cos(time * 0.27 + s) + sin(time * 0.21 + s * 1.7)) * 0.9;
          float blink = pow(max(0.0, sin(time * (0.9 + 0.5 * aSize.z) + s * 5.0)), 5.0);
          vCol *= blink;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          mv.xy += (uv - 0.5) * aSize.x * (blink > 0.01 ? 1.0 : 0.0);
          gl_Position = projectionMatrix * mv;
        }
      }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vCol; void main(){ float k = max(0.0, 1.0 - length(vUv) * 2.0); gl_FragColor = vec4(vCol * k * k, 1.0); }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'camp-night-lights';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    update(dt) {
      mesh.visible = NIGHT.value > 0.02;
      if (!calm) time.value += dt;
    },
    dispose() {
      g.dispose();
      material.dispose();
    },
  };
}

/** a lamp fades out across this many metres before another takes its place */
const EASE = 4;

/**
 * The three lamps for the ground near the student: the fire while they are anywhere near it, and the nearest of the
 * camp's other lamps. Each keeps its place among the three while it is one of them, so none jumps.
 */
export class CampLamps {
  private readonly slots: (Lamp | null)[] = [null, null, null];
  private readonly fire: Lamp = { position: [FIRE.x, 1.55, FIRE.z], colour: 0xff9c54, intensity: 0, distance: 26 };
  private readonly out: Lamp[] = [0, 1, 2].map(() => ({ position: [0, -50, 0], colour: 0xffffff, intensity: 0, distance: 10 }));
  private readonly by: { l: Lamp; d: number }[];

  constructor(lamps: Lamp[]) {
    this.by = [this.fire, ...lamps].map((l) => ({ l, d: 0 }));
  }

  near(p: THREE.Vector3, t: number, calm: boolean): Lamp[] {
    const night = NIGHT.value;
    if (night <= 0.01 && FIRE_LEVEL.value <= 0.01) return [];
    // the flames flicker, and the light with them
    const flicker = calm ? 1 : 1 + 0.16 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1) + 0.12 * Math.sin(t * 9.7 + 2);
    this.fire.intensity = 30 * FIRE_LEVEL.value * (0.12 + 0.88 * night) * flicker;
    for (const x of this.by) {
      const far = Math.hypot(x.l.position[0] - p.x, x.l.position[2] - p.z);
      // the fire counts as nearer than it is: its light reaches furthest
      x.d = x.l === this.fire ? (far > 32 ? 1e6 : far - 14) : far;
    }
    this.by.sort((a, b) => a.d - b.d);
    const next = this.by[3].d;
    const chosen = this.by.slice(0, 3);
    for (let i = 0; i < 3; i++) if (this.slots[i] && !chosen.some((c) => c.l === this.slots[i])) this.slots[i] = null;
    for (const c of chosen) if (!this.slots.includes(c.l)) this.slots[this.slots.indexOf(null)] = c.l;
    this.slots.forEach((l, i) => {
      const c = chosen.find((x) => x.l === l)!;
      const k = clamp((next - c.d) / EASE, 0, 1) * (l === this.fire ? smooth(32, 24, c.d + 14) : night * clamp((40 - c.d) / 10, 0, 1));
      Object.assign(this.out[i], { position: l!.position, colour: l!.colour, distance: l!.distance, intensity: l!.intensity * k });
    });
    return this.out;
  }
}

/** The fire's crackle and two crickets, quiet and only while the student walks about in the camp at night. */
export class NightSounds {
  private voices: { fire: ReturnType<Host['voice']>; crickets: ReturnType<Host['voice']>[] } | null = null;
  private age = 0;
  private t = 0;
  private pop = 0;
  private level = 0;

  update(dt: number, host: Host, at: THREE.Vector3, here: boolean): void {
    const on = here && host.exploring() && (NIGHT.value > 0.5 || FIRE_LEVEL.value > 0.3);
    if (!on) {
      if (this.voices) this.stop();
      return;
    }
    this.age += dt;
    // sound may only have been unlocked since the last try, so the voices are made afresh now and then
    if (this.voices && this.age > 25) this.stop();
    if (!this.voices) {
      this.voices = { fire: host.voice('noise', 900), crickets: [host.voice('sine', 4300), host.voice('sine', 4750)] };
      this.age = 0;
    }
    this.t += dt;
    const d = Math.hypot(at.x - FIRE.x, at.z - FIRE.z);
    this.pop = Math.max(0, this.pop - dt * 7);
    if (Math.random() < dt * 5) this.pop = 0.3 + Math.random() * 0.7;
    this.level = FIRE_LEVEL.value * smooth(16, 2, d);
    this.voices.fire.set(this.level * (0.05 + 0.2 * this.pop), 700 + 2600 * this.pop);
    const quiet = 0.45 + 0.55 * smooth(4, 20, d);
    this.voices.crickets.forEach((v, i) => {
      // a chirp of a tenth of a second, a little over once a second, in bouts with rests between
      const beat = (this.t * (1.35 + i * 0.22) + i * 0.4) % 1;
      const bout = Math.sin((this.t / (11 + i * 4)) * TAU + i * 2) > -0.35;
      v.set(NIGHT.value * quiet * (bout && beat < 0.14 ? 0.03 : 0));
    });
  }

  stop(): void {
    if (!this.voices) return;
    this.voices.fire.stop();
    for (const v of this.voices.crickets) v.stop();
    this.voices = null;
  }
}
