// The rocket, its launch table, its flame and its smoke. The rocket really leaves the pad when the Lift-off
// station launches it. It is a reusable rocket: when the station lets go, it flies itself back down and lands
// on its table, engines burning, so the next visitor finds it ready. Nothing is swapped out of sight.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { clamp, lerp, smooth, TAU } from '../../core/math';
import { glowTex } from '../../core/textures';
import type { Host, Lamp, Quality, ViewInfo } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { HALL_COLOURS } from '../campus/base/signs';
import type { Batches, HallCtx } from '../hall';
import { ROCKET } from './layout';
import { inward } from './shapes';

/** What the Lift-off station drives. */
export interface Launcher {
  /** height of the rocket's base above its launch table, in metres */
  readonly height: number;
  /** true while the rocket stands on its table with the engines off, ready to launch */
  readonly home: boolean;
  /** The station flies the rocket: its height above the table and how hard the engines burn, from 0 to 1. */
  fly(height: number, throttle: number): void;
  /** The station lets go: the rocket flies itself back down to its table. */
  release(): void;
  /** World position of the point on the rocket's axis `up` metres above its base, as it is now. */
  point(up: number, out: THREE.Vector3): THREE.Vector3;
}

export interface Vehicle {
  object: THREE.Group;
  launcher: Launcher;
  /** a lamp for the glow of the flame, or null while the engines are off */
  lamp(): Lamp | null;
  attach(host: Host): void;
  update(dt: number, t: number, view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

const WHITE = 0xf1f0ea;
const DARK = 0x2c3038;
const GREY = 0xb9bfc7;
const LINING = 0xd9dee3;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
const R = ROCKET.radius;
/** heights above the rocket's base */
const CAP0 = ROCKET.capsuleFloor - ROCKET.baseY;
const CAP_H = 4;
const R_TOP = 1.25;
const HATCH_H = 2.15;
const HATCH_HALF = 0.26;
const WALL = 0.14;
/** the engine bells hang this far below the base */
const BELL = 1.3;
/** radius of the capsule's outer wall at a height above its floor */
const hullAt = (y: number) => R - ((R - R_TOP) * y) / CAP_H;
/** how far the capsule's wall leans in */
const LEAN = Math.atan2(R - R_TOP, CAP_H);

/** The launch table, the flame deflector under it and the pad's fittings: they never move. */
export function buildPad(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const { x, z, baseY, tableHalf: T, tableThick: th, holeRadius: hole } = ROCKET;
  const rim = T - hole;
  const y = baseY - th / 2;
  b.paint.box(T * 2, th, rim, x, y, z - T + rim / 2, 0x767b84);
  b.paint.box(T * 2, th, rim, x, y, z + T - rim / 2, 0x767b84);
  b.paint.box(rim, th, hole * 2, x - T + rim / 2, y, z, 0x767b84);
  b.paint.box(rim, th, hole * 2, x + T - rim / 2, y, z, 0x767b84);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      b.stone.box(1.3, baseY - th, 1.3, x + sx * (T - 0.75), (baseY - th) / 2, z + sz * (T - 0.75), 0xa7a39b);
      colliders.push(boxCollider(x + sx * (T - 0.75), (baseY - th) / 2, z + sz * (T - 0.75), 1.3, baseY - th, 1.3));
      // hold-down arms round the rocket's base
      b.paint.box(0.5, 0.7, 0.5, x + sx * 2.45, baseY + 0.35, z + sz * 2.45, ACCENT);
    }
  // yellow edge so the table reads against the rocket
  b.paint.box(T * 2 + 0.1, 0.16, T * 2 + 0.1, x, baseY - th - 0.08, z, 0xe2a51f);
  // the flame deflector: a blunt pyramid that turns the exhaust sideways
  b.stone.add(place(new THREE.CylinderGeometry(0.5, 2.7, 1.7, 4, 1), x, 0.85, z, 0, Math.PI / 4), 0x5d5b58);
  colliders.push(cylinderCollider(x, z, 2.1, 1.5));
  // a service mast on the table, with a pipe across to the rocket
  b.steel.box(0.5, 4.5, 0.5, x - T + 0.6, baseY + 2.25, z + 2.2, 0x8d949c);
  b.steel.beam([x - T + 0.6, baseY + 4.1, z + 2.2], [x - 2.3, baseY + 3.2, z + 1.6], 0.14, 0x4a4f57);
}

/** Static collision for the capsule at the top of the rocket: its floor, its wall with the hatch left open, its roof. */
export function capsuleColliders(colliders: THREE.BufferGeometry[]): void {
  const { x, z, capsuleFloor: f } = ROCKET;
  colliders.push(cylinderCollider(x, z, R - 0.1, 0.3, f - 0.3));
  // twelve slabs that lean in with the wall, so that neither the student nor the camera can pass its lining
  const mid = hullAt(CAP_H / 2) - WALL + 0.15;
  for (let k = 0; k < 12; k++) {
    if (k === 9) continue; // the hatch faces west
    const a = (k / 12) * TAU;
    colliders.push(new THREE.BoxGeometry(1.3, CAP_H / Math.cos(LEAN), 0.3).rotateX(-LEAN).translate(0, CAP_H / 2, mid).rotateY(a).translate(x, f, z));
  }
  colliders.push(boxCollider(x, f + CAP_H + 0.25, z, 3.4, 0.5, 3.4));
  // the three couches
  colliders.push(boxCollider(x + 1.0, f + 0.3, z, 1.5, 0.6, 2.6));
}

function rocketMesh(h: HallCtx): THREE.Mesh {
  const b = new Batch('rocket', h.mats.paint, { uvScale: 2.6 });
  const tube = (r0: number, r1: number, y0: number, y1: number, colour: number, seg = 28) => b.add(place(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true), 0, (y0 + y1) / 2, 0), colour);
  const disc = (r: number, y: number, up: boolean, colour: number, seg = 28) => b.add(place(new THREE.CircleGeometry(r, seg).rotateX(up ? -Math.PI / 2 : Math.PI / 2), 0, y, 0), colour);

  /* ---- the stages ---- */
  tube(R, R, 0, 1.6, DARK);
  tube(R, R, 1.6, 18.5, WHITE);
  tube(R, R, 18.5, 19.2, ACCENT);
  tube(R, R, 19.2, 20, WHITE);
  tube(R, R, 20, 21.5, DARK);
  tube(R, R, 21.5, 27.5, WHITE);
  tube(R, R, 27.5, CAP0, GREY);
  disc(R, 0, false, DARK);
  // four fins and five engine bells
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    b.add(new THREE.BoxGeometry(1.7, 3.4, 0.16).translate(R + 0.8, 1.8, 0).rotateY(a), DARK);
    b.add(new THREE.CylinderGeometry(0.42, 0.9, BELL, 14).translate(1.55, -BELL / 2, 0).rotateY(a + Math.PI / 4), 0x3b3f46);
  }
  b.add(new THREE.CylinderGeometry(0.42, 0.9, BELL, 14).translate(0, -BELL / 2, 0), 0x3b3f46);

  /* ---- the crew capsule: an outer wall and an inner one, with a hatch to the west ---- */
  const arc = [(3 * Math.PI) / 2 + HATCH_HALF, TAU - HATCH_HALF * 2] as const;
  const mid = hullAt(HATCH_H);
  b.add(place(new THREE.CylinderGeometry(mid, R, HATCH_H, 26, 1, true, ...arc), 0, CAP0 + HATCH_H / 2, 0), WHITE);
  b.add(place(new THREE.CylinderGeometry(R_TOP, mid, CAP_H - HATCH_H, 28, 1, true), 0, CAP0 + (CAP_H + HATCH_H) / 2, 0), WHITE);
  b.add(place(inward(new THREE.CylinderGeometry(mid - WALL, R - WALL, HATCH_H, 26, 1, true, ...arc)), 0, CAP0 + HATCH_H / 2, 0), LINING);
  b.add(place(inward(new THREE.CylinderGeometry(R_TOP - WALL, mid - WALL, CAP_H - HATCH_H, 28, 1, true)), 0, CAP0 + (CAP_H + HATCH_H) / 2, 0), LINING);
  // the hatch frame leans with the wall
  const frameR = (R + mid) / 2 - WALL / 2;
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(WALL + 0.1, HATCH_H / Math.cos(LEAN), 0.14).rotateZ(-LEAN).translate(-frameR * Math.cos(HATCH_HALF), CAP0 + HATCH_H / 2, s * frameR * Math.sin(HATCH_HALF)), 0x4a4f57);
  b.add(new THREE.BoxGeometry(WALL + 0.1, 0.14, mid * Math.sin(HATCH_HALF) * 2 + 0.3).translate(-(mid - WALL / 2) * Math.cos(HATCH_HALF), CAP0 + HATCH_H, 0), 0x4a4f57);
  disc(R - WALL, CAP0 + 0.012, true, 0x6f7782);
  disc(R_TOP - WALL, CAP0 + CAP_H - 0.012, false, LINING, 20);
  disc(0.5, CAP0 + CAP_H - 0.03, false, 0xfff6dc, 16);
  disc(R_TOP, CAP0 + CAP_H, true, WHITE, 20);
  // windows: dark glass outside, sky-lit inside
  for (const a of [Math.PI / 2 - 0.9, Math.PI / 2, Math.PI / 2 + 0.9, 0, Math.PI]) {
    const wy = 1.75;
    b.add(new THREE.CircleGeometry(0.3, 18).rotateX(-LEAN).translate(0, CAP0 + wy, hullAt(wy) + 0.015).rotateY(a), 0x1b2430);
    b.add(new THREE.CircleGeometry(0.27, 18).rotateY(Math.PI).rotateX(-LEAN).translate(0, CAP0 + wy, hullAt(wy) - WALL - 0.015).rotateY(a), 0xa8d6f0);
  }
  // three couches with their heads to the west, facing an instrument panel on the east wall; the floor
  // between the hatch and the couches is left clear to stand on
  for (const cz of [-0.95, 0, 0.95]) {
    b.box(1.5, 0.32, 0.62, 1.0, CAP0 + 0.16, cz, 0x3d4654);
    b.add(new THREE.BoxGeometry(1.45, 0.12, 0.56).rotateZ(-0.12).translate(1.0, CAP0 + 0.44, cz), 0x56657a);
    b.box(0.3, 0.1, 0.4, 0.43, CAP0 + 0.6, cz, ACCENT);
  }
  const panelX = hullAt(1.9) - WALL - 0.05;
  b.add(new THREE.BoxGeometry(0.08, 0.7, 2).rotateZ(LEAN).translate(panelX, CAP0 + 1.9, 0), 0x2f3640);
  for (let i = 0; i < 10; i++) {
    const row = i % 2;
    b.add(new THREE.BoxGeometry(0.03, 0.1, 0.14).rotateZ(LEAN).translate(panelX - 0.05 - row * 0.075, CAP0 + 1.8 + row * 0.19, -0.8 + Math.floor(i / 2) * 0.4), [0x58d68d, 0xe2a51f, ACCENT, 0x35c8ec][i % 4]);
  }

  /* ---- docking ring, escape tower and its motor ---- */
  tube(0.9, 0.9, CAP0 + CAP_H, CAP0 + CAP_H + 0.6, DARK, 18);
  disc(0.9, CAP0 + CAP_H + 0.6, true, DARK, 18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam([sx * 0.6, CAP0 + CAP_H + 0.6, sz * 0.6], [sx * 0.27, CAP0 + CAP_H + 2.6, sz * 0.27], 0.09, GREY);
  tube(0.36, 0.36, CAP0 + CAP_H + 2.6, CAP0 + CAP_H + 4.6, WHITE, 14);
  disc(0.36, CAP0 + CAP_H + 2.6, false, DARK, 14);
  b.add(place(new THREE.ConeGeometry(0.36, 0.8, 14), 0, CAP0 + CAP_H + 5, 0), ACCENT);

  const mesh = b.build()!;
  mesh.frustumCulled = false;
  return mesh;
}

/** The flame: two cones that fade to nothing at the tail, one unit long so it can be stretched. */
function flameMesh(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  const stops: [number, [number, number, number]][] = [
    [0, [1, 0.93, 0.72]],
    [0.3, [1, 0.56, 0.16]],
    [0.7, [0.55, 0.13, 0.03]],
    [1, [0, 0, 0]],
  ];
  const ramp = (v: number, gain: number, out: number[]) => {
    let i = 0;
    while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
    const k = clamp((v - stops[i][0]) / (stops[i + 1][0] - stops[i][0]), 0, 1);
    for (let j = 0; j < 3; j++) out.push(lerp(stops[i][1][j], stops[i + 1][1][j], k) * gain);
  };
  for (const [r0, r1, gain] of [[2.1, 0.8, 0.75], [1.2, 0.15, 1]] as const) {
    const g = new THREE.CylinderGeometry(r0, r1, 1, 18, 8, true).translate(0, -0.5, 0).toNonIndexed();
    const col: number[] = [];
    for (let i = 0; i < g.attributes.position.count; i++) ramp(-g.attributes.position.getY(i), gain, col);
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    parts.push(g);
  }
  const pos: number[] = [];
  const col: number[] = [];
  for (const g of parts) {
    pos.push(...(g.attributes.position.array as Float32Array));
    col.push(...(g.attributes.color.array as Float32Array));
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  mesh.name = 'rocket-flame';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  return mesh;
}

const MAX_PUFFS = 72;

/** height above the table, `tau` seconds before touchdown: the rocket slows all the way down and lands gently */
const descent = (tau: number) => 1.2 * tau * tau + 1.5 * tau;
const DESCENT_SECONDS = 20;

export function buildVehicle(h: HallCtx): Vehicle {
  const object = new THREE.Group();
  object.name = 'rocket-vehicle';
  const rocket = rocketMesh(h);
  rocket.position.set(ROCKET.x, ROCKET.baseY, ROCKET.z);
  const flame = flameMesh();
  flame.position.set(ROCKET.x, ROCKET.baseY - BELL, ROCKET.z);

  /* ---- smoke: soft puffs that face the camera ---- */
  const puffMap = glowTex(64, [[0, 'rgba(255,255,255,0.95)'], [0.45, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
  const puffMat = new THREE.MeshBasicMaterial({ map: puffMap, transparent: true, depthWrite: false, opacity: 0.42 });
  const puffGeo = new THREE.PlaneGeometry(1, 1);
  const smoke = new THREE.InstancedMesh(puffGeo, puffMat, MAX_PUFFS);
  smoke.name = 'rocket-smoke';
  smoke.frustumCulled = false;
  smoke.renderOrder = 2;
  smoke.visible = false;
  smoke.count = 0;
  const puffs = Array.from({ length: MAX_PUFFS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: 1, life: 0, s0: 1, s1: 1, shade: 1 }));
  let limit = Math.round(MAX_PUFFS * (0.35 + 0.65 * h.ctx.quality.density));
  let owed = 0;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  object.add(rocket, flame, smoke);

  let host: Host | null = null;
  let roar: { set(level: number, freq?: number): void; stop(): void } | null = null;
  let mode: 'home' | 'station' | 'return' | 'settle' = 'home';
  let height = 0;
  let throttle = 0;
  /** what the flame shows: follows the throttle a little late, like real engines */
  let burn = 0;
  let tau = 0;
  let dropFrom = 0;
  let settle = 0;
  const m = new THREE.Matrix4();
  const s = new THREE.Vector3();
  const c = new THREE.Color();

  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, shade: number) => {
    for (let i = 0; i < limit; i++) {
      const p = puffs[i];
      if (p.age < p.life) continue;
      p.p.set(x, y, z);
      p.v.set(vx, vy, vz);
      p.age = 0;
      p.life = life;
      p.s0 = s0;
      p.s1 = s1;
      p.shade = shade;
      return;
    }
  };

  const launcher: Launcher = {
    get height() {
      return height;
    },
    get home() {
      return mode === 'home';
    },
    fly(hh, th) {
      mode = 'station';
      height = Math.max(0, hh);
      throttle = clamp(th, 0, 1);
    },
    release() {
      if (mode !== 'station') return;
      if (height < 0.05) {
        height = 0;
        throttle = 0;
        mode = 'settle';
        settle = 1.2;
        return;
      }
      mode = 'return';
      dropFrom = height;
      tau = Math.min(DESCENT_SECONDS, (-1.5 + Math.sqrt(2.25 + 4.8 * height)) / 2.4);
    },
    point(up, out) {
      return out.set(ROCKET.x, ROCKET.baseY + height + up, ROCKET.z);
    },
  };

  return {
    object,
    launcher,
    lamp() {
      if (burn < 0.03 || height > 160) return null;
      return { position: [ROCKET.x + 1.5, Math.max(2.5, ROCKET.baseY + height - 4), ROCKET.z - 1.5], colour: 0xffa45c, intensity: 420 * burn, distance: 60 };
    },
    attach(next) {
      host = next;
    },
    update(dt, t, view) {
      if (mode === 'return') {
        const top = descent(DESCENT_SECONDS);
        if (dropFrom > top) {
          // too high to be seen: come down fast to where the landing burn starts
          dropFrom = Math.max(top, dropFrom - Math.max(400, dropFrom) * dt);
          height = dropFrom;
          throttle = 0;
        } else {
          tau -= dt;
          height = Math.max(0, descent(Math.max(0, tau)));
          throttle = tau < 11 ? lerp(0.5, 0.72, smooth(11, 2, tau)) : 0;
          if (tau <= 0) {
            height = 0;
            throttle = 0;
            mode = 'settle';
            settle = 1.6;
            host?.sound('thud');
          }
        }
      } else if (mode === 'settle') {
        settle -= dt;
        if (settle <= 0) mode = 'home';
      }
      burn += (throttle - burn) * (1 - Math.exp(-dt * 6));
      if (burn < 0.004) burn = 0;
      rocket.position.y = ROCKET.baseY + height;

      /* the flame: cut short where it meets the deflector */
      const exit = ROCKET.baseY + height - BELL;
      const room = exit - 1.5;
      const want = 5 + 23 * burn;
      const len = Math.min(want, room);
      const onGround = burn > 0.01 && room < want;
      flame.visible = burn > 0.01 && height < 900;
      if (flame.visible) {
        const flick = h.ctx.reducedMotion ? 1 : 1 + Math.sin(t * 61) * 0.035 + Math.sin(t * 37.3) * 0.03;
        const wide = (0.55 + 0.45 * burn) * flick;
        flame.position.y = exit;
        flame.scale.set(wide, len * (h.ctx.reducedMotion ? 1 : 1 + Math.sin(t * 43) * 0.03), wide);
      }

      /* smoke: rolling out sideways from the deflector, or left behind as a trail */
      owed += burn * dt * (onGround ? 20 : 9) * (limit / MAX_PUFFS);
      while (owed >= 1) {
        owed -= 1;
        if (onGround) {
          const a = rnd() * TAU;
          const sp = 4 + rnd() * 5;
          emit(ROCKET.x + Math.cos(a) * 2.6, 0.9 + rnd() * 0.8, ROCKET.z + Math.sin(a) * 2.6, Math.cos(a) * sp, 0.3 + rnd() * 1.2, Math.sin(a) * sp, 2.4 + rnd() * 1.4, 1.8, 4 + rnd() * 2.6, 0.78 + rnd() * 0.2);
        } else if (height < 700) {
          emit(ROCKET.x + (rnd() - 0.5) * 1.5, exit - len * 0.8, ROCKET.z + (rnd() - 0.5) * 1.5, (rnd() - 0.5) * 2, -2 - rnd() * 3, (rnd() - 0.5) * 2, 4.5 + rnd() * 2.5, 2.4, 6 + rnd() * 3, 0.8 + rnd() * 0.18);
        }
      }
      let alive = 0;
      const drag = Math.exp(-dt * 0.9);
      for (let i = 0; i < MAX_PUFFS; i++) {
        const p = puffs[i];
        if (p.age >= p.life) continue;
        p.age += dt;
        if (p.age >= p.life) continue;
        p.v.multiplyScalar(drag);
        p.v.y += 0.4 * dt;
        p.p.addScaledVector(p.v, dt);
        if (p.p.y < 0.6) p.p.y = 0.6;
        const k = p.age / p.life;
        const size = lerp(p.s0, p.s1, smooth(0, 0.6, k)) * (1 - smooth(0.62, 1, k));
        m.compose(p.p, view.camera.quaternion, s.set(size, size, 1));
        smoke.setMatrixAt(alive, m);
        // young smoke near the flame glows a little
        const glow = (1 - smooth(0, 0.25, k)) * 0.25;
        smoke.setColorAt(alive, c.setRGB(Math.min(1, p.shade + glow), p.shade + glow * 0.45, p.shade));
        alive++;
      }
      smoke.count = alive;
      smoke.visible = alive > 0;
      if (alive) {
        smoke.instanceMatrix.needsUpdate = true;
        if (smoke.instanceColor) smoke.instanceColor.needsUpdate = true;
      }

      /* the roar, quieter as the rocket climbs away */
      if (burn > 0.01 && host) {
        roar ??= host.voice('noise', 500);
        roar.set(Math.min(1, burn * 1.1) / (1 + height / 220), 320 + 700 * burn);
      } else if (roar) {
        roar.stop();
        roar = null;
      }
    },
    setQuality(q) {
      limit = Math.round(MAX_PUFFS * (0.35 + 0.65 * q.density));
    },
    dispose() {
      roar?.stop();
      roar = null;
      puffMap.dispose();
      puffMat.dispose();
      puffGeo.dispose();
      smoke.dispose();
      flame.geometry.dispose();
      (flame.material as THREE.Material).dispose();
    },
  };
}
