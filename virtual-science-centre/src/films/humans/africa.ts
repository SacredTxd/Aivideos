// The scenes in the open air of Africa: the ape on its limb, the forest that turns into grassland, the first walkers, Lucy, the
// maker of stone tools, Homo erectus in the evening, people of our own kind, and the meeting with a Neanderthal in the north.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { blend } from '../dinosaurs/sky';
import { chance, mix, swell, type FilmSet } from '../kit/cutting';
import type { FilmCtx } from '../types';
import { figure, type Figure, type FigurePose } from './figure';
import type { Cast } from './people';
import { AIR, level, makeSavanna } from './savanna';

export interface AfricaTimes {
  /** the ape on the limb */
  ape: number;
  /** the years of drying: from, to */
  dry: [number, number];
  walkers: number;
  lucy: number;
  climb: number;
  stones: number;
  /** the edge is shown, and the bone is broken */
  edge: number;
  bone: number;
  erectus: number;
  people: number;
  meet: number;
  /** each scene ends when the film leaves for another set */
  ends: Record<'ape' | 'drying' | 'walkers' | 'lucy' | 'climb' | 'stones' | 'erectus' | 'people' | 'meet', number>;
}
/** the seat on the limb: on its upper side */
export const SEAT = new THREE.Vector3(0.1, 6.03, 0.02);

const noise = makeNoise(5);
/** a stone: a ball knocked out of shape */
export function stone(r: number, seed: number, squash: [number, number, number] = [1, 0.8, 0.9], tone = 0x8a8378, sharp = 0.35): THREE.Mesh {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, r > 0.04 ? 9 : 4).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const flats = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(chance(seed + i * 3) - 0.5, chance(seed + i * 3 + 1) - 0.5, chance(seed + i * 3 + 2) - 0.5).normalize());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(r);
    let k = 0.94 + 0.14 * noise(v.x * 1.7 + seed, v.y * 1.7 + v.z * 1.3, 3);
    // faces struck off
    flats.forEach((f, j) => (k = Math.min(k, mix(1.2, 0.72 + 0.16 * chance(seed + j * 7), sharp * 2) / Math.max(0.05, v.dot(f)))));
    v.multiplyScalar(k * r);
    p.setXYZ(i, v.x * squash[0], v.y * squash[1], v.z * squash[2]);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: tone, roughness: 0.78, flatShading: false }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function makeAfrica(ctx: FilmCtx, cast: Cast, at: AfricaTimes): FilmSet & { title: THREE.Group } {
  const calm = ctx.reducedMotion;
  const land = makeSavanna(ctx, { open: [[0, 0, 11], [0, 14, 10], [9, 5, 7], [-9, 3, 7], [0, 28, 9], [16, 2, 6], [-17, 4, 6], [3, -10, 6]], bare: [[7, 6, 1.5]] });
  const { scene } = land;
  const make = (m: Cast[keyof Cast], o = {}): Figure => {
    const f = figure(m, o);
    scene.add(f.object);
    return f;
  };
  const f = {
    ape: make(cast.ape),
    walkers: [make(cast.walker), make(cast.walker)],
    lucy: make(cast.lucy),
    maker: make(cast.maker),
    erectus: [make(cast.erectus), make(cast.erecta)],
    people: [make(cast.villager), make(cast.sapiensF), make(cast.elder), make(cast.young)],
    neander: make(cast.neander),
  };
  const all = [f.ape, ...f.walkers, f.lucy, f.maker, ...f.erectus, ...f.people, f.neander];
  const put = (who: Figure, p: FigurePose, t: number): void => {
    who.object.visible = true;
    who.pose({ t, ...p, y: p.y ?? level(p.x ?? 0, p.z ?? 0) });
  };

  /* ---- things in hands ---- */
  const fruit = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(i ? 0.032 : 0.027, 20, 14), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xb4571e : 0x9a3518, roughness: 0.45 }));
    m.castShadow = true;
    fruit.add(m);
  }
  const heap = [[0, 0, 0], [0.055, 0.004, 0.01], [-0.055, 0, 0.012], [0.028, 0.045, 0.006], [-0.03, 0.044, 0], [0, 0.012, 0.05]];
  const core = stone(0.062, 4, [1.05, 0.85, 0.95], 0x5d564c, 0.42);
  const hammer = stone(0.045, 11, [1, 0.9, 1], 0x9b8f7e, 0.12);
  const flake = stone(0.034, 23, [1.15, 0.2, 0.75], 0x6b6358, 0.42);
  const flakes = Array.from({ length: 16 }, (_, i) => {
    const m = stone(0.012 + 0.016 * chance(i + 80), 40 + i, [1.2, 0.22, 0.8], 0x6b6358, 0.42);
    m.position.set(7 + (chance(i) - 0.5) * 0.75, 0, 6.5 + (chance(i + 9) - 0.5) * 0.5);
    m.position.y = level(m.position.x, m.position.z) + 0.006;
    m.rotation.set(chance(i + 3) * 0.5, chance(i + 5) * 6, 0);
    return m;
  });
  const anvil = stone(0.16, 31, [1.25, 0.5, 1], 0x857a6b, 0.2);
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 0.6 });
  const halves = [1, -1].map((s) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.019, 0.17, 20, 8, false).rotateZ(Math.PI / 2).translate(s * 0.085, 0, 0), boneMat);
    const knob = [-1, 1].map((k) => new THREE.Mesh(new THREE.SphereGeometry(0.028, 18, 12).translate(s * 0.178, 0, k * 0.017), boneMat));
    // the marrow inside
    const marrow = new THREE.Mesh(new THREE.CircleGeometry(0.0115, 18).rotateY((-s * Math.PI) / 2).translate(-s * 0.0005, 0, 0), new THREE.MeshStandardMaterial({ color: 0xb8604a, roughness: 0.5, side: THREE.DoubleSide }));
    g.add(shaft, ...knob, marrow);
    g.traverse((o) => (o.castShadow = true));
    return g;
  });
  const things = [fruit, core, hammer, flake, anvil, ...flakes, ...halves];
  scene.add(...things);
  const title = new THREE.Group();
  scene.add(title);

  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const STRIKE = 1.25;
  /** the arm that strikes: 0 on the stone, 1 raised */
  const swing = (t: number, from: number): number => {
    const u = (((t - from) / STRIKE) % 1 + 1) % 1;
    return u < 0.62 ? smooth(0, 0.62, u) : 1 - smooth(0.62, 0.8, u) ** 0.7;
  };

  return {
    scene,
    title,
    glow: land.glow,
    near: 0.05,
    far: 12000,
    warm: at.stones + 1,
    act(t) {
      for (const a of all) a.object.visible = false;
      for (const x of things) x.visible = false;
      const { ends } = at;
      land.perch.visible = (t > at.ape - 1 && t < ends.ape) || (t > at.climb - 0.2 && t < ends.climb);

      if (t < ends.ape) {
        // ---- seven million years ago: an ape on a limb, with a fruit
        land.set(AIR.forest, t, { dry: 0, grass: 0, focus: [0, 0], reach: 24, wind: calm ? 0.3 : 0.8 });
        const s = t - at.ape;
        const eat = swell(2.6, 3.6, 5.4, 6.6, s);
        const look = smooth(6, 7.6, s);
        put(f.ape, {
          x: SEAT.x, y: SEAT.y, z: SEAT.z - 0.04, yaw: 0.28, sink: 0.72, shift: -0.07, tip: 0.28, bend: 0.12, open: 0.55,
          feet: { left: [0.15, -0.035, 0.07, 0.12], right: [-0.14, -0.03, 0.06, 0.12] },
          left: { at: { x: 0.33, y: 1.02 + 0.01 * Math.sin(t), z: 0.12 }, elbow: { x: 1, y: -0.4, z: 0.2 }, fingers: { x: -0.1, y: 1, z: 0.15 }, palm: { x: -0.9, y: 0, z: 0.3 } },
          right: { at: { x: mix(-0.16, -0.075, eat), y: mix(0.4, 0.665, eat), z: mix(0.4, 0.33, eat) }, elbow: { x: -1, y: -0.7, z: -0.1 }, fingers: { x: 0.75, y: 0.55, z: 0.15 }, palm: { x: 0.2, y: mix(0.7, 0.2, eat), z: -0.75 } },
          turn: mix(0.32 * Math.sin(t * 0.5), 0.12, Math.max(eat, look)), nod: mix(0.1, -0.02, look) + 0.12 * (1 - eat) * (1 - look), jaw: eat * (0.05 + 0.05 * Math.sin(t * 9)),
        }, t);
        const show = fruit.children[0];
        fruit.visible = true;
        fruit.children.forEach((c, i) => (c.visible = i === 0));
        fruit.position.set(0, 0, 0);
        f.ape.palm('R', show.position, 0.042, 0.075);
        return;
      }
      if (t < ends.drying) {
        // ---- hundreds of thousands of years in a few seconds
        const d = smooth(at.dry[0], at.dry[1], t);
        land.set(blend(AIR.forest, AIR.day, smooth(0.05, 0.75, d)), t, { dry: d, grass: 0.62 * smooth(0.45, 1, d), focus: [2, -10], reach: 46, wind: calm ? 0.4 : 1.3, rush: calm ? 0 : (t - at.dry[0]) * 26 });
        return;
      }
      if (t < ends.walkers) {
        // ---- two of them cross an opening, and carry fruit home
        land.set(blend(AIR.day, AIR.gold, 0.35), t, { dry: 0.72, grass: 0.34, focus: [0, 1], reach: 13, wind: calm ? 0.3 : 0.9 });
        f.walkers.forEach((w, i) => {
          const go = (t - at.walkers) * 0.72 + i * -1.25;
          const x = 3.4 - go;
          put(w, { x, z: 1.2 + i * 0.85, yaw: -Math.PI / 2 + 0.08, gone: go * (i ? 0.97 : 1) + i * 0.4, walk: 0.85, bend: 0.06, turn: i ? 0.25 : 0.12 * Math.sin(t * 0.8), left: i ? undefined : [0.55, 0.16, 1.55], right: i ? undefined : [0.55, 0.16, 1.5] }, t);
        });
        const a = f.walkers[0];
        fruit.visible = true;
        a.palm('L', p, 0.035);
        a.palm('R', q, 0.035);
        p.lerp(q, 0.5);
        fruit.position.set(0, 0, 0);
        fruit.children.forEach((c, i) => {
          c.visible = i > 0;
          if (i) c.position.set(p.x + heap[i - 1][2] - 0.02, p.y + 0.02 + heap[i - 1][1], p.z + heap[i - 1][0]);
        });
        return;
      }
      if (t < ends.lucy) {
        // ---- Lucy
        land.set({ ...AIR.gold, az: 226, el: 19 }, t, { dry: 0.92, grass: 0.38, focus: [0, 1], reach: 9, fill: 1.2, wind: calm ? 0.3 : 1 });
        const stop = at.lucy + 2.7;
        const left = Math.max(0, stop - t);
        const go = left > 0.9 ? left - 0.45 : (left * left) / 1.8;
        put(f.lucy, { x: -0.62 * go, z: 1.5, yaw: mix(Math.PI / 2, 0.75, smooth(stop - 0.8, stop + 0.9, t)), gone: -0.62 * go, walk: 0.9 * smooth(0, 0.9, stop - t), turn: mix(0, -0.55, swell(stop + 0.4, stop + 1.4, stop + 3, stop + 4.2, t)) + 0.1, nod: -0.03 }, t);
        return;
      }
      if (t < ends.climb) {
        // ---- and up in a tree again
        land.set({ ...blend(AIR.gold, AIR.day, 0.3), az: 232, el: 30 }, t, { dry: 0.3, grass: 0.1, focus: [0, 0], reach: 20, fill: 1.8, wind: calm ? 0.3 : 0.9 });
        put(f.lucy, {
          x: SEAT.x, y: SEAT.y, z: SEAT.z + 0.02, yaw: 0.3, sink: 0.76, tip: 0.05, bend: 0.12, open: 0.1,
          feet: { left: [0.09, -0.24 + 0.012 * Math.sin(t * 1.3), 0.3, 0.45], right: [-0.08, -0.26, 0.27, 0.5] },
          left: { at: { x: 0.36, y: 0.72, z: 0.05 }, elbow: { x: 0.8, y: -0.5, z: -0.3 }, fingers: { x: 0.1, y: 1, z: 0.1 }, palm: { x: -0.8, y: 0, z: 0.4 } },
          right: { at: { x: -0.2, y: 0.17, z: 0.02 }, elbow: { x: -0.6, y: 0.2, z: -0.8 }, fingers: { x: -0.4, y: -0.1, z: 0.8 }, palm: { x: 0, y: -1, z: 0 } },
          turn: -0.35 + 0.5 * smooth(at.climb + 1, at.climb + 3, t), nod: 0.05,
        }, t);
        return;
      }
      if (t < ends.stones) {
        // ---- one stone against another
        land.set(blend(AIR.day, AIR.gold, 0.4), t, { dry: 0.95, grass: 0.45, focus: [7, 6], reach: 5, wind: calm ? 0.3 : 0.8 });
        const X = 7;
        const Z = 6;
        const show = t >= at.edge && t < at.bone;
        const smash = t >= at.bone;
        const up = show ? 0 : swing(t, smash ? at.bone + 0.35 : at.stones + 0.3);
        const HIT = smash ? at.bone + 0.35 + STRIKE * 0.8 : 0;
        const low = smash ? 0.27 : 0.4;
        put(f.maker, {
          x: X, z: Z, yaw: 0, sink: 0.87, tip: 0.1, bend: smash ? 0.6 : 0.42, open: 0.62, nod: show ? 0.3 : 0.42,
          feet: { left: [0.3, 0, 0.42, 0.05], right: [-0.3, 0, 0.4, 0.05] },
          left: smash
            ? { at: { x: 0.26, y: 0.17, z: 0.47 }, elbow: { x: 1, y: 0.1, z: -0.4 }, fingers: { x: -0.7, y: -0.35, z: 0.5 }, palm: { x: -0.3, y: -0.9, z: 0 } }
            : { at: { x: 0.125, y: 0.36 + (show ? 0.06 : 0), z: 0.4 }, elbow: { x: 1, y: -0.35, z: -0.3 }, fingers: { x: -0.85, y: 0.05, z: 0.5 }, palm: { x: -0.05, y: 0.95, z: 0.1 } },
          right: show
            ? { at: { x: -0.1, y: 0.42, z: 0.38 }, elbow: { x: -1, y: -0.4, z: -0.3 }, fingers: { x: 0.45, y: 0.55, z: 0.45 }, palm: { x: 0.8, y: -0.3, z: 0.1 } }
            : { at: { x: mix(smash ? -0.05 : -0.055, -0.2, up), y: low + 0.16 + 0.24 * up, z: mix(0.42, 0.34, up) }, elbow: { x: -1, y: -0.2, z: -0.5 }, fingers: { x: 0.45, y: -0.55, z: 0.6 }, palm: { x: 0.55, y: -0.8, z: 0.1 } },
        }, t);
        const held = !show && !smash;
        core.visible = !smash;
        if (!smash) {
          f.maker.palm('L', core.position, 0.05, 0.085);
          core.rotation.set(0.3, Math.floor((t - at.stones) / STRIKE) * 0.7, 0.2);
        }
        hammer.visible = held;
        if (held) f.maker.palm('R', hammer.position, 0.035, 0.085);
        // flakes fly off at each blow
        const blow = Math.floor((t - at.stones - 0.3) / STRIKE - 0.8);
        const since = ((((t - at.stones - 0.3) / STRIKE - 0.8) % 1) + 1) % 1;
        flakes.forEach((m, i) => {
          m.visible = i < 6 + blow || show || smash;
        });
        flake.visible = (held && blow >= 0 && since < 0.35) || show;
        if (show) {
          f.maker.palm('R', flake.position, 0.012, 0.155);
          flake.rotation.set(1.25, 0.55 + 0.35 * Math.sin((t - at.edge) * 1.1), 0.7);
          flake.scale.setScalar(1.25);
        } else if (flake.visible) {
          const s = since * STRIKE;
          core.getWorldPosition(flake.position);
          flake.position.add(q.set(-0.03 - 0.5 * s, 0.01 + 0.4 * s - 5 * s * s, 0.06 + 0.75 * s));
          flake.rotation.set(s * 21, s * 13, 0);
          flake.scale.setScalar(1);
        }
        anvil.visible = smash;
        halves.forEach((h) => (h.visible = smash));
        if (smash) {
          const y = level(X, Z + 0.5);
          anvil.position.set(X - 0.02, y + 0.05, Z + 0.5);
          const broken = smooth(0, 0.16, t - HIT);
          halves.forEach((h, i) => {
            const s = i ? -1 : 1;
            h.position.set(X - 0.02 + s * 0.035 * broken, y + 0.147 - 0.012 * broken, Z + 0.5);
            h.rotation.set(0, 0.12 + s * 0.45 * broken, -s * 0.12 * broken);
          });
          hammer.visible = false;
          core.visible = true;
          f.maker.palm('R', core.position, 0.055, 0.085);
          core.rotation.set(1, 0.4, 0);
        }
        return;
      }
      if (t < ends.erectus) {
        // ---- Homo erectus, at the end of a day
        land.set(AIR.dusk, t, { dry: 1, grass: 0.5, focus: [0, 0], reach: 13, wind: calm ? 0.4 : 1.2 });
        f.erectus.forEach((w, i) => {
          const go = (t - at.erectus) * 1.12 - i * 1.5;
          put(w, { x: 4.6 - go, z: -0.6 - i * 0.7, yaw: -Math.PI / 2 - 0.05, gone: go + i * 0.5, walk: 1, turn: i ? 0.25 : 0.05, bend: 0.03, right: i ? undefined : [0.35, 0.12, 1.0] }, t);
        });
        return;
      }
      if (t < ends.people) {
        // ---- our own kind, in the morning
        land.set({ ...blend(AIR.day, AIR.gold, 0.45), az: 218, el: 26 }, t, { dry: 0.86, grass: 0.42, focus: [0, 0], reach: 11, fill: 1.2, wind: calm ? 0.3 : 0.9 });
        const spots: [number, number, number][] = [[-0.55, 0.5, 0.15], [0.45, 0.85, -0.3], [1.35, 0.1, -0.2], [0.0, 1.2, 0]];
        f.people.forEach((w, i) => {
          const [x, z, turn] = spots[i];
          const go = (t - at.people) * 0.82;
          put(w, { x: x + 0.1 * Math.sin(i * 9), z: z - 3.4 + go, yaw: 0.05 * (i - 1.5), gone: go * (i === 3 ? 1.55 : 1) + i * 0.33, walk: i === 3 ? 0.9 : 0.8, turn: turn + 0.2 * Math.sin(t * 0.7 + i * 2), nod: i === 3 ? -0.2 : 0 }, t);
        });
        return;
      }
      if (t < ends.meet) {
        // ---- two kinds of humans meet
        land.set(AIR.steppe, t, { dry: 0.9, grass: 0.4, focus: [0, 0], reach: 9, trees: false, fill: 0.8, wind: calm ? 0.4 : 1.7 });
        const near = smooth(at.meet, at.meet + 2.6, t);
        const give = smooth(at.meet + 2.2, at.meet + 3.8, t);
        const walk = swell(at.meet - 1, at.meet, at.meet + 1.5, at.meet + 2.7, t);
        const x = mix(1.9, 0.52, near);
        put(f.people[1], { x: -x, z: 0.6, yaw: Math.PI / 2 - 0.25, gone: near * 1.38, walk: walk * 0.9, turn: -0.05, right: give > 0 ? [mix(0.05, 0.95, give), 0.1, mix(0.2, 0.75, give)] : undefined }, t);
        put(f.neander, { x, z: 0.6, yaw: -Math.PI / 2 + 0.25, gone: near * 1.38 + 0.4, walk: walk * 0.9, turn: 0.05, nod: 0.05, left: give > 0 ? [mix(0.05, 0.95, give), 0.1, mix(0.2, 0.75, give)] : undefined }, t);
      }
    },
    dispose: () => land.dispose(),
  };
}
