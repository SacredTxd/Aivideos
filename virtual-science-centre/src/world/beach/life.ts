// The small things that move on the beach: the buoys that ride the waves, ghost crabs that run off sideways when someone comes near
// and hide in their burrows, and the campfire's smoke, which drifts the way the breeze blows.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { clamp, damp, rng, smooth, TAU } from '../../core/math';
import type { Ctx } from '../../core/types';
import type { Batches } from '../hall';
import { NIGHT } from '../night';
import { BREEZE } from './breeze';
import { FIRE_LEVEL } from './fire';
import { AREA, BUOYS, FIRE, SEA } from './layout';
import { shoreX } from './shore';
import { groundY } from './terrain';

/* ------------------------------------------------------------------ buoys */

/** The line of orange buoys where wading ends, with the rope that joins them. */
export function buildBuoys(ctx: Ctx, near: Batches): { mesh: THREE.InstancedMesh; update(t: number): void; dispose(): void } {
  const g = merge([
    tint(new THREE.SphereGeometry(0.27, 10, 6), 0xf06a1c),
    tint(new THREE.CylinderGeometry(0.275, 0.275, 0.07, 10, 1, true), 0xf6efe0),
    tint(place(new THREE.TorusGeometry(0.06, 0.02, 4, 7), 0, 0.29, 0), 0x2c3035),
  ]);
  const at: [number, number][] = [];
  for (let z = AREA.minZ + 1.6; z < AREA.maxZ - 0.5; z += 3.1) at.push([BUOYS + 0.12, z]);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), at.length);
  mesh.name = 'beach-buoys';
  const [m, q, e, p, s] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  const bob = (z: number, t: number): number => 0.05 * Math.sin(t * 1.1 + z * 0.4) + 0.025 * Math.sin(t * 1.9 + z);
  const set = (t: number): void => {
    at.forEach(([x, z], i) => {
      p.set(x + 0.06 * Math.sin(t * 0.7 + z), SEA + 0.06 + bob(z, t), z);
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(0.2 * Math.sin(t * 0.9 + z), 0, 0.22 * Math.sin(t * 1.3 + z * 2))), s));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  set(0);
  mesh.computeBoundingSphere();
  // the rope lies in the water between them
  for (let i = 0; i < at.length - 1; i++) {
    const [x, z] = at[i];
    const mid: [number, number, number] = [x + 0.1, SEA - 0.05, z + 1.55];
    near.paint.beam([x, SEA + 0.02, z + 0.25], mid, 0.035, 0xf2e6c8);
    near.paint.beam(mid, [x, SEA + 0.02, z + 2.85], 0.035, 0xf2e6c8);
  }
  const calm = ctx.reducedMotion ? 0.12 : 1;
  return {
    mesh,
    update: (t) => set(t * calm),
    dispose() {
      g.dispose();
      (mesh.material as THREE.Material).dispose();
    },
  };
}

/* ------------------------------------------------------------------ crabs */

/** A ghost crab, 9 cm across: a pale box of a body, eyes on stalks, two claws and eight legs. It faces +z and runs along x. */
function crabShape(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, c: number): void => void parts.push(tint(g, c));
  const SAND = 0xd9bf94;
  const DARK = 0xb08d62;
  const body = new THREE.SphereGeometry(1, 10, 6);
  add(place(body, 0, 0.048, 0, 0, 0, 0, [0.046, 0.02, 0.036]), SAND);
  for (const s of [-1, 1]) {
    add(place(new THREE.CylinderGeometry(0.0035, 0.0045, 0.03, 5, 1, true), s * 0.018, 0.075, 0.026, 0.1, 0, -s * 0.12), SAND);
    add(place(new THREE.SphereGeometry(0.0085, 6, 5), s * 0.02, 0.094, 0.028), 0x1d1a17);
    // the claws, one larger than the other
    const k = s > 0 ? 1.25 : 0.9;
    add(place(new THREE.CylinderGeometry(0.006, 0.007, 0.036, 5), s * 0.047, 0.042, 0.036, 0.9, s * 0.5, 0), DARK);
    add(place(new THREE.SphereGeometry(1, 7, 5), s * 0.046, 0.04, 0.062, 0, s * -0.4, 0, [0.011 * k, 0.012 * k, 0.024 * k]), 0xf0e2c4);
    for (let i = 0; i < 4; i++) {
      const z = 0.02 - i * 0.017;
      const out = 0.095 - Math.abs(i - 1.5) * 0.008;
      const knee = new THREE.Vector3(s * 0.078, 0.075, z * 1.7);
      for (const [a, b] of [[new THREE.Vector3(s * 0.036, 0.045, z), knee], [knee, new THREE.Vector3(s * (out + 0.022), 0, z * 2.3)]]) {
        const d = b.clone().sub(a);
        const leg = new THREE.CylinderGeometry(0.003, 0.0055, d.length(), 4, 1, true);
        leg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
        add(leg.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), DARK);
      }
    }
  }
  return merge(parts);
}

/** how near someone may come before a crab runs, and how far off they must be before it comes out again */
const SCARED = 3.4;
const SAFE = 6;

export function buildCrabs(ctx: Ctx, near: Batches): { mesh: THREE.InstancedMesh; update(dt: number, t: number, at: THREE.Vector3): void; dispose(): void } {
  const R = rng(99);
  const HOLES: [number, number][] = [[-59.6, 103.4], [-60.6, 112.4], [-59.0, 116.6], [-61.6, 118.8], [-60.2, 124.2], [-62.0, 129.4], [-63.0, 138.0], [-62.2, 144.6], [-59.0, 139.8]];
  const crabs = HOLES.map(([x, z]) => ({ hx: x, hz: z, x: x + (R() - 0.5) * 2, z: z + (R() - 0.5) * 2, yaw: R() * TAU, tx: x, tz: z, wait: R() * 5, deep: 0, hide: false, leg: R() * 9 }));
  const g = crabShape();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), crabs.length);
  mesh.name = 'beach-crabs';
  mesh.frustumCulled = false;
  // each burrow: a dark hole with the sand dug out of it thrown to one side
  for (const [x, z] of HOLES) {
    const y = groundY(x, z);
    near.stone.add(place(new THREE.SphereGeometry(1, 9, 3, 0, TAU, 0, Math.PI / 2), x + 0.13, y - 0.012, z + 0.05, 0, R() * TAU, 0, [0.15, 0.05, 0.12]), 0xb8955f);
    near.stone.add(place(new THREE.CircleGeometry(0.045, 12).rotateX(-Math.PI / 2), x, y + 0.007, z), 0x2a2017);
    near.stone.add(place(new THREE.TorusGeometry(0.05, 0.012, 3, 10).rotateX(-Math.PI / 2), x, y + 0.002, z), 0xb8955f);
  }
  const [m, q, e, p, s] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];
  const calm = ctx.reducedMotion;
  const update = (dt: number, t: number, at: THREE.Vector3): void => {
    let n = 0;
    crabs.forEach((c, i) => {
      const d = Math.hypot(at.x - c.x, at.z - c.z);
      if (d < SCARED) c.hide = true;
      else if (c.hide && Math.hypot(at.x - c.hx, at.z - c.hz) > SAFE) c.hide = false;
      let speed = 0;
      if (c.hide) {
        c.tx = c.hx;
        c.tz = c.hz;
        speed = 2.1;
      } else if ((c.wait -= dt) < 0) {
        const a = R() * TAU;
        const r = 0.3 + R() * 1.1;
        c.tx = c.hx + Math.cos(a) * r;
        c.tz = c.hz + Math.sin(a) * r;
        c.wait = 2 + R() * 6;
      } else speed = 0.35;
      const [dx, dz] = [c.tx - c.x, c.tz - c.z];
      const left = Math.hypot(dx, dz);
      const go = left > 0.02 ? Math.min(speed * dt, left) : 0;
      if (go > 0) {
        c.x += (dx / left) * go;
        c.z += (dz / left) * go;
        // it runs sideways: its right or its left side leads, whichever is nearer
        let want = Math.atan2(-dz, dx);
        const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(turn(want - c.yaw)) > Math.PI / 2) want += Math.PI;
        c.yaw += turn(want - c.yaw) * damp(12, dt);
        c.leg += go * 40;
      }
      // (nobody can make one out from further off than this)
      if (d > 16) return;
      const home = c.hide && left < 0.05;
      c.deep += ((home ? 1 : 0) - c.deep) * damp(home ? 9 : 2, dt);
      const step = calm ? 0 : Math.sin(c.leg) * 0.006;
      p.set(c.x, groundY(c.x, c.z) + Math.abs(step) - c.deep * 0.13, c.z);
      s.setScalar(1.35 * (1 - 0.9 * smooth(0.4, 1, c.deep)));
      mesh.setMatrixAt(n++, m.compose(p, q.setFromEuler(e.set(0, c.yaw, step * 9 + 0.02 * Math.sin(t + i))), s));
    });
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0.01, 0, new THREE.Vector3(0, 0, 0));
  return {
    mesh,
    update,
    dispose() {
      g.dispose();
      (mesh.material as THREE.Material).dispose();
    },
  };
}

/* ------------------------------------------------------------------ smoke */

/** The campfire's smoke: soft puffs that rise, spread and drift with the breeze, lit from below by the flames. */
export function buildSmoke(ctx: Ctx, noise: THREE.Texture): { mesh: THREE.Mesh; update(): void; dispose(): void } {
  const N = 26;
  const card = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = card.index;
  g.setAttribute('position', card.attributes.position);
  g.setAttribute('uv', card.attributes.uv);
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N * 2 }, (_, i) => (i % 2 ? ((i * 0.618) % 1) : (i >> 1) / N))), 2));
  g.instanceCount = N;
  const calm = ctx.reducedMotion ? 0.15 : 1;
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: ctx.time, uBreeze: BREEZE, uLevel: FIRE_LEVEL, uNight: NIGHT, noise: { value: noise } },
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: `
      attribute vec2 aSeed; uniform float uTime; uniform float uBreeze;
      varying vec2 vUv; varying float vAge; varying float vSeed;
      void main(){
        float t = fract(uTime * ${(0.075 * calm).toFixed(4)} + aSeed.x);
        vAge = t; vSeed = aSeed.y; vUv = uv;
        // it rises fast from the fire, more slowly as it cools, and is carried off faster the higher it is
        float hard = abs(uBreeze);
        float up = 0.9 + (7.6 - 3.4 * hard) * (1.0 - pow(abs(1.0 - t), 1.7));
        vec3 at = vec3(uBreeze * 9.5 * t * t + uBreeze * 1.2 * t, up, 0.0);
        at.x += sin(t * 7.0 + aSeed.y * 30.0) * 0.28 * t; at.z += cos(t * 6.0 + aSeed.y * 47.0) * 0.45 * t;
        float size = 0.55 + 3.1 * t;
        vec4 mv = modelViewMatrix * vec4(at, 1.0);
        float turn = aSeed.y * 6.283 + t * 1.4;
        mv.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (uv - 0.5) * size;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D noise; uniform float uLevel; uniform float uNight;
      varying vec2 vUv; varying float vAge; varying float vSeed;
      void main(){
        float r = length(vUv - 0.5) * 2.0;
        float n = texture2D(noise, vUv * 0.55 + vSeed).r;
        float a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9) * smoothstep(0.0, 0.12, vAge) * pow(abs(1.0 - vAge), 1.4) * 0.2 * uLevel;
        vec3 grey = mix(vec3(0.62, 0.62, 0.64), vec3(0.075, 0.08, 0.10), uNight);
        vec3 lit = vec3(0.95, 0.42, 0.14) * pow(abs(1.0 - vAge), 7.0) * 0.55;
        gl_FragColor = vec4(grey + lit, a);
      }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'beach-smoke';
  mesh.position.set(FIRE.x, 0.1, FIRE.z);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    mesh,
    update() {
      mesh.visible = FIRE_LEVEL.value > 0.02;
    },
    dispose() {
      g.dispose();
      material.dispose();
    },
  };
}

/** how deep the water is where someone stands, in metres (0 on the sand) */
export const depthAt = (x: number, z: number): number => (x > shoreX(z) + 1 || z < AREA.minZ || z > AREA.maxZ ? 0 : clamp(SEA - groundY(x, z), 0, 3));
