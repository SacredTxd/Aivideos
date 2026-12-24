// The cutting table: a film's shots in order, each filmed in one of its sets, and the reel that plays them.
// A set is a scene with everything in it that moves by the film's clock; a shot says where the camera goes in it.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import type { FilmView, Pose, Reel } from '../types';

export interface FilmSet {
  scene: THREE.Scene;
  near: number;
  far: number;
  /** what colour the picture throws on the seats, and how strongly (0..1), worked out by `act` */
  glow: THREE.Color;
  /** put everything in the set where it is `t` seconds into the film */
  act(t: number, view: FilmView): void;
  /** a moment of the film at which everything in the set is on show, to make its shaders ready */
  warm?: number;
  dispose?(): void;
}

export interface Shot {
  from: number;
  to: number;
  set: FilmSet;
  /** Where the camera is: `u` runs from 0 to 1 through the shot, `s` is the seconds since it began. */
  camera(out: Pose, u: number, s: number, view: FilmView): void;
  /** seconds of fading up from black at its start and down at its end; 0.7 each if left out */
  fade?: [number, number];
}

const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();

/** Point the camera from one place at another. */
export function aim(out: Pose, from: THREE.Vector3Like, at: THREE.Vector3Like, fov: number, up: THREE.Vector3 = UP): void {
  out.position.set(from.x, from.y, from.z);
  out.quaternion.setFromRotationMatrix(_m.lookAt(out.position, at as THREE.Vector3, up));
  out.fov = fov;
}

/** Ease in and out from 0 to 1. */
export const ease = (u: number): number => smooth(0, 1, u);
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** 0 before `a`, 1 after `b`, and an even slope between */
export const ramp = (a: number, b: number, t: number): number => clamp((t - a) / (b - a), 0, 1);
/** rises from 0 to 1 between a and b, and falls back between c and d */
export const swell = (a: number, b: number, c: number, d: number, t: number): number => smooth(a, b, t) * (1 - smooth(c, d, t));
/** the same "random" number for the same n, every time the film runs */
export const chance = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function makeReel(shots: Shot[], extra: { dispose?: () => void; setQuality?: Reel['setQuality'] } = {}): Reel {
  const sets = [...new Set(shots.map((s) => s.set))];
  const pose: Pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 50 };
  let now = shots[0];
  let light = 0;
  return {
    pose,
    get scene() {
      return now.set.scene;
    },
    get light() {
      return light;
    },
    get glow() {
      return now.set.glow;
    },
    get near() {
      return now.set.near;
    },
    get far() {
      return now.set.far;
    },
    scenes: sets.map((s) => ({ scene: s.scene, warm: s.warm ?? shots.find((x) => x.set === s)!.from + 1 })),
    at(t, view) {
      now = shots.find((s) => t < s.to) ?? shots[shots.length - 1];
      const s = clamp(t - now.from, 0, now.to - now.from);
      const [up, down] = now.fade ?? [0.7, 0.7];
      light = Math.min(up ? smooth(0, up, s) : 1, down ? 1 - smooth(now.to - down, now.to, t) : 1);
      now.set.act(t, view);
      now.camera(pose, s / (now.to - now.from), s, view);
    },
    setQuality: extra.setQuality,
    dispose() {
      for (const s of sets) {
        s.dispose?.();
        clear(s.scene);
      }
      extra.dispose?.();
    },
  };
}

/** Give back everything a scene holds on the graphics card. */
export function clear(scene: THREE.Scene): void {
  const seen = new Set<unknown>();
  const drop = (x: unknown): void => {
    if (!x || seen.has(x)) return;
    seen.add(x);
    (x as { dispose(): void }).dispose();
  };
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    // (a light holds its shadow map)
    if ((o as THREE.Light).isLight) drop(o);
    if (m.geometry) drop(m.geometry);
    if ((o as THREE.InstancedMesh).isInstancedMesh) drop(o);
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat) continue;
      for (const v of Object.values(mat)) if ((v as THREE.Texture | null)?.isTexture) drop(v);
      const u = (mat as THREE.ShaderMaterial).uniforms as Record<string, THREE.IUniform> | undefined;
      if (u) for (const v of Object.values(u)) if ((v?.value as THREE.Texture | null)?.isTexture) drop(v.value);
      drop(mat);
    }
  });
  scene.clear();
}
