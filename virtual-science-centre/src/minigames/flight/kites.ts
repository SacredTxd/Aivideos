// The marker kites that the balloon is flown to: each on a long line from the ground, with a bright bell under it that rings
// when the basket comes close. A halo shows how close that is.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { damp, TAU } from '../../core/math';
import { glowTex } from '../../core/textures';

export interface KiteSpot {
  id: string;
  /** world position of the bell */
  x: number;
  y: number;
  z: number;
  colour: number;
}
export interface Kites {
  object: THREE.Group;
  /** the basket has reached it: it swings, and its halo goes out */
  ring(id: string): void;
  update(dt: number, t: number, wind: (h: number) => { x: number; z: number }, calm: boolean): void;
  dispose(): void;
}

const flat = (points: number[], colour: number): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  return tint(g, colour);
};
const solid = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
  g.deleteAttribute('uv');
  return tint(g.index ? g.toNonIndexed() : g, colour);
};

export function buildKites(spots: KiteSpot[], halo: number): Kites {
  const object = new THREE.Group();
  const made: { dispose(): void }[] = [];
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissiveIntensity: 0.18 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xf2b930, roughness: 0.3, metalness: 0.6 });
  const string = new THREE.LineBasicMaterial({ color: 0xf4efe2, transparent: true, opacity: 0.5 });
  const map = glowTex(128, [[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,0.03)'], [0.82, 'rgba(255,255,255,0.16)'], [0.93, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']]);
  const bell = new THREE.LatheGeometry([[0.02, 1.15], [0.35, 1.05], [0.55, 0.7], [0.66, 0.3], [0.95, 0]].map(([r, y]) => new THREE.Vector2(r, y - 1.2)), 20);
  made.push(cloth, brass, string, map, bell);
  const all = spots.map((s) => {
    const kite = new THREE.Group();
    kite.position.set(s.x, s.y, s.z);
    const light = new THREE.Color(s.colour).lerp(new THREE.Color(0xffffff), 0.55).getHex();
    // a diamond of four panels over crossed sticks, 7 m tall, and a tail of bows
    const sail = new THREE.Mesh(
      merge([
        flat([0, 4, 0, -2.7, 1.2, -0.5, 0, 1.2, 0.25], s.colour),
        flat([0, 4, 0, 0, 1.2, 0.25, 2.7, 1.2, -0.5], light),
        flat([-2.7, 1.2, -0.5, 0, -3.2, 0, 0, 1.2, 0.25], light),
        flat([2.7, 1.2, -0.5, 0, 1.2, 0.25, 0, -3.2, 0], s.colour),
        solid(place(new THREE.CylinderGeometry(0.05, 0.05, 7.3, 6), 0, 0.4, -0.06), 0x6d4a2c),
        ...[0, 1, 2, 3, 4, 5].map((i) => solid(place(new THREE.ConeGeometry(0.42, 0.8, 4), Math.sin(i * 1.3) * 0.45, -4.3 - i * 1.25, 0, 0, 0, i % 2 ? 1.2 : -1.2), i % 2 ? s.colour : 0xf4efe2)),
      ]),
      cloth,
    );
    sail.position.y = 6.5;
    const ding = new THREE.Mesh(bell, brass);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 6.6, 0, 0, 0, 0, 0, -1.2, 0, -9, -s.y, 0], 3)), string);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: light, transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity: 0.85 }));
    glow.scale.setScalar(halo * 2);
    kite.add(sail, ding, lines, glow);
    object.add(kite);
    made.push(sail.geometry, lines.geometry, glow.material);
    return { ...s, kite, sail, ding, glow, lines, rung: 0, gone: 0 };
  });
  return {
    object,
    ring(id) {
      const k = all.find((a) => a.id === id);
      if (k) k.rung = 3;
    },
    update(dt, t, wind, calm) {
      for (const k of all) {
        const w = wind(k.y);
        // it stands with its back to the wind and leans on it
        k.kite.rotation.y = Math.atan2(w.x, w.z) + (calm ? 0 : Math.sin(t * 0.7 + k.x) * 0.16);
        k.sail.rotation.x = 0.35 + (calm ? 0 : Math.sin(t * 1.3 + k.z) * 0.07);
        const swinging = k.rung > 0 && k.rung < 3 + 1e-6;
        if (k.rung > 0) k.rung = Math.max(0.001, k.rung - dt);
        k.ding.rotation.z = swinging ? Math.sin(t * 11) * 0.5 * Math.min(1, k.rung) : calm ? 0 : Math.sin(t * 1.9 + k.x) * 0.06;
        k.glow.material.opacity += ((k.rung > 0 ? 0 : 0.8) - k.glow.material.opacity) * damp(2, dt);
        k.glow.visible = k.glow.material.opacity > 0.02;
        // once it has been reached it is let go, and flies up and away with the wind
        if (k.rung > 0 && k.gone < 9) {
          k.gone += dt;
          const up = Math.max(0, k.gone - 0.4);
          k.kite.position.set(k.x + w.x * up * 0.9, k.y + up * up * 1.6, k.z + w.z * up * 0.9);
          k.lines.visible = false;
          k.kite.visible = k.gone < 9;
        }
      }
    },
    dispose() {
      object.removeFromParent();
      for (const m of made) m.dispose();
    },
  };
}

/** Shimmering air that leaves a balloon at the bottom while it is being heated: soft puffs that sink and spread. */
export function buildSpill(count = 44): { object: THREE.Points; update(dt: number, on: boolean): void; dispose(): void } {
  const p = new Float32Array(count * 3);
  const age = new Float32Array(count).fill(2);
  const way = Array.from({ length: count }, (_, i) => (i / count) * TAU + (i % 3) * 0.4);
  for (let i = 0; i < count; i++) p[i * 3 + 1] = -500;
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3));
  const map = glowTex(48, [[0, 'rgba(255,244,225,0.5)'], [0.35, 'rgba(255,240,215,0.26)'], [0.7, 'rgba(255,235,205,0.06)'], [1, 'rgba(255,230,200,0)']]);
  const m = new THREE.PointsMaterial({ size: 0.95, map, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending });
  const object = new THREE.Points(g, m);
  object.frustumCulled = false;
  let next = 0;
  let wait = 0;
  return {
    object,
    update(dt, on) {
      wait -= dt;
      if (on && wait <= 0) {
        wait = 0.05;
        age[next] = 0;
        next = (next + 7) % count;
      }
      for (let i = 0; i < count; i++) {
        age[i] += dt * 0.55;
        if (age[i] > 1) p[i * 3 + 1] = -500;
        else p.set([Math.cos(way[i]) * (1.55 + age[i] * 1.5), 4.75 - age[i] * 1.5, Math.sin(way[i]) * (1.55 + age[i] * 1.5)], i * 3);
      }
      g.attributes.position.needsUpdate = true;
    },
    dispose() {
      object.removeFromParent();
      g.dispose();
      m.dispose();
      map.dispose();
    },
  };
}
