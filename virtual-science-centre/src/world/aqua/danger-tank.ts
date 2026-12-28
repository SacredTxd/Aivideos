// The tank of dangerous animals in the night corner: three cells side by side behind one front. From north to south a
// box jellyfish in dark water, a blue-ringed octopus that lights its rings when somebody comes close, and a stonefish
// that lies among stones and does not move, so that the student has to find it.
import * as THREE from 'three';
import { clamp, damp, lerp, rng, smooth, TAU } from '../../core/math';
import { Batch } from '../campus/base/kit';
import { dome, leafy, liner, sand } from './coral';
import { blueRinged, boxJelly, octopusMaterial, stonefish } from './danger';
import { jellyMaterial } from './jelly';
import { DANGER, DANGER_CELLS } from './layout';
import { DRAWN } from './species';
import { hitKind, Kind } from './swimmers';
import { mergePlain, mesh, nearest, pane, type Tank } from './tanks';
import { glassMaterial, makeWater, surfaceMaterial, waterMaterial, type Water } from './water';

/** metres from the glass at which the octopus starts to show its rings, and at which all are lit */
export const WARNS = { from: 2.3, all: 1.2 } as const;
/** how alarmed the octopus is by somebody this far off, 0..1 */
export const alarm = (metres: number): number => smooth(WARNS.from, WARNS.all, metres);

/** where the octopus sits and the stonefish lies, and the way each faces */
const OCTOPUS = { x: DANGER.minX + 0.2, z: (DANGER_CELLS[1].from + DANGER_CELLS[1].to) / 2 + 0.04, yaw: -Math.PI / 2 + 0.5 } as const;
const STONEFISH = { x: DANGER.minX + 0.3, z: (DANGER_CELLS[2].from + DANGER_CELLS[2].to) / 2 - 0.05, yaw: Math.PI + 0.35 } as const;

export function buildDanger(): Tank {
  const T = DANGER;
  const object = new THREE.Group();
  object.name = 'aqua-danger';
  const [jellies, octo, stone] = DANGER_CELLS;
  const water = makeWater({ min: [T.minX, T.bottom, octo.from], max: [T.maxX, T.top, stone.to], deep: 0x0c4458, shallow: 0x4fb0bc, density: 0.12, sun: 0xfff3dc, sunStrength: 1.9, ambient: 0xa4ccd4, ambientStrength: 0.75, ripple: 0.6, fade: 0.1 });
  const floor = T.bottom + 0.07;
  const b = new Batch('aqua-danger-bed', waterMaterial(water, { colours: true, gloss: 0.08 }), { cast: false, receive: false });
  sand(b, T.minX, T.maxX, octo.from, octo.to, floor, 0.12, 0xa89a78, 0.015, 'w', 0.1);
  sand(b, T.minX, T.maxX, stone.from, stone.to, floor, 0.12, 0x8d8068, 0.02, 'w', 0.1);
  for (const c of [octo, stone]) {
    const [lo, hi] = [0x46503f, 0x2a7f8c];
    liner(b, [[c.from, c.to, T.bottom, T.top]], (u, y) => [T.maxX, y, u], [-1, 0, 0], lo, hi, T.bottom, T.top, 0.3);
    liner(b, [[T.minX, T.maxX, T.bottom, T.top]], (u, y) => [u, y, c.from], [0, 0, 1], lo, hi, T.bottom, T.top, 0.3);
    liner(b, [[T.minX, T.maxX, T.bottom, T.top]], (u, y) => [u, y, c.to], [0, 0, -1], lo, hi, T.bottom, T.top, 0.3);
  }
  const rock = { detail: 12, rough: 0.16, dark: 0x4a4238, light: 0x8c8068, crust: 0x8a6266 };
  // the octopus sits on a flat stone close to the glass
  dome(b, OCTOPUS.x + 0.05, floor - 0.06, OCTOPUS.z, 0.22, 0.27, { ...rock, rough: 0.1 });
  dome(b, T.maxX - 0.24, floor - 0.02, octo.from + 0.35, 0.25, 0.5, rock);
  dome(b, T.maxX - 0.2, floor - 0.02, octo.to - 0.28, 0.21, 0.34, rock);
  leafy(b, T.maxX - 0.24, floor + 0.37, octo.from + 0.35, 0.16, 0x8a4a2a, 0xf0a868, 14);
  // stones of the stonefish's own size and colour all round it
  const stones = { detail: 10, rough: 0.3, dark: 0x453c32, light: 0x8a7c66, crust: 0x7d5c54 };
  for (const [x, z, r, h] of [[0.16, -0.42, 0.13, 0.12], [0.62, -0.36, 0.19, 0.22], [0.66, 0.08, 0.15, 0.14], [0.2, 0.46, 0.12, 0.11], [0.56, 0.45, 0.2, 0.25], [0.1, -0.16, 0.05, 0.045], [0.42, 0.25, 0.07, 0.06]]) dome(b, T.minX + x, floor - 0.02, STONEFISH.z + z, r, h, stones);
  const r = rng(44);
  for (let i = 0; i < 46; i++) {
    const [x, z, s] = [0.06 + 0.84 * r(), (r() - 0.5) * 1.3, 0.018 + 0.032 * r()];
    if (Math.hypot((x - 0.3) / 0.12, (z - 0.02) / 0.19) > 1) dome(b, T.minX + x, floor - 0.006, STONEFISH.z + z, s, s * 0.8, { ...stones, detail: 5 });
  }
  const bed = b.build()!;
  object.add(bed);
  /** how high the bed is at a place: the highest of its points close by */
  const top = (x: number, z: number, within: number): number => {
    const q = bed.geometry.attributes.position;
    let y = floor;
    for (let i = 0; i < q.count; i++) if (q.getY(i) < floor + 0.4 && Math.hypot(q.getX(i) - x, q.getZ(i) - z) < within) y = Math.max(y, q.getY(i));
    return y;
  };
  const [seat, lair] = [top(OCTOPUS.x, OCTOPUS.z, 0.05) - 0.002, top(STONEFISH.x, STONEFISH.z, 0.06) + 0.024];

  // the jellyfish's cell is dark, like the crystal jellies' tank, so that clear bodies show
  const box = new THREE.BoxGeometry(T.maxX - T.minX, T.top - T.bottom, jellies.to - jellies.from, 1, 8, 1).translate((T.minX + T.maxX) / 2 + 0.006, (T.top + T.bottom) / 2, (jellies.from + jellies.to) / 2);
  const p = box.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = 0.45 + 1.9 * Math.pow(smooth(T.bottom, T.top, p.getY(i)), 2);
    col.set([0.008 * k, 0.045 * k, 0.1 * k], i * 3);
  }
  box.setAttribute('color', new THREE.BufferAttribute(col, 3));
  object.add(mesh('danger-dark', box, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));

  const ringed = blueRinged();
  const warn = { value: 0 };
  const coat = octopusMaterial(water, ringed, warn);
  const octopus = new Kind('blue-ringed', ringed, water, 1, coat.material);
  const fish = new Kind('stonefish', stonefish(), water, 1);
  const bj = boxJelly();
  const lamp = { value: new THREE.Color(0.75, 0.95, 1.25) };
  const jelly = new Kind('box-jelly', { geometry: bj.geometry, map: bj.map, swim: 'jelly', size: [1, 0, 1] }, null as unknown as Water, 3, jellyMaterial(bj.map, lamp, { value: new THREE.Color(0, 0, 0) }));
  jelly.mesh.renderOrder = 3;
  const above = mesh('danger-surface', new THREE.PlaneGeometry(T.maxX - T.minX, stone.to - octo.from).rotateX(-Math.PI / 2).translate((T.minX + T.maxX) / 2, T.top, (octo.from + stone.to) / 2), surfaceMaterial(water, 1.2));
  const glass = mesh('danger-glass', mergePlain([octo, stone].map((c) => pane(T.minX - 0.004, c.from, T.minX - 0.004, c.to, T.bottom, T.top))), glassMaterial(water), 4);
  const dark = mesh('danger-dark-glass', pane(T.minX - 0.004, jellies.from, T.minX - 0.004, jellies.to, T.bottom, T.top), glassMaterial(null, { tint: 0x86b8ff, strength: 0.9 }), 5);
  object.add(fish.mesh, octopus.mesh, jelly.mesh, above, glass, dark);

  const [v, d] = [new THREE.Vector3(), new THREE.Vector3()];
  fish.place(0, v.set(STONEFISH.x, lair, STONEFISH.z), d.set(Math.sin(STONEFISH.yaw), 0, Math.cos(STONEFISH.yaw)), DRAWN.stonefish);
  fish.beat(0, 0, 0, 0, 1);
  fish.sent();
  // each jellyfish swims to and fro through its own third of the cell's depth, its bell leading
  const ways = [0, 1, 2].map((i) => ({ x: T.minX + 0.24 + 0.24 * i, y: T.bottom + 0.66 + 0.13 * ((i * 2) % 3), rate: 0.13 + 0.02 * i, ph: i * 2.3, size: 1 - 0.09 * i }));
  const reach = (jellies.to - jellies.from) / 2 - 0.2;
  const mid = (jellies.from + jellies.to) / 2;
  return {
    object,
    step(dt, t, player) {
      // the nearer the student, the brighter the rings, which pulse a little while they are lit
      const near = alarm(Math.hypot(player.x - OCTOPUS.x, player.z - OCTOPUS.z));
      warn.value += (near - warn.value) * damp(near > warn.value ? 5 : 1.2, dt);
      const pulse = warn.value * (0.9 + 0.1 * Math.sin(t * 5));
      octopus.place(0, v.set(OCTOPUS.x, seat, OCTOPUS.z), d.set(Math.sin(OCTOPUS.yaw + 0.05 * Math.sin(t * 0.3)), 0, Math.cos(OCTOPUS.yaw + 0.05 * Math.sin(t * 0.3))), DRAWN['blue-ringed']);
      octopus.beat(0, t * 1.3, 0.06, 0, 0.98 + 0.12 * pulse);
      octopus.sent();
      ways.forEach((w, i) => {
        const a = t * w.rate + w.ph;
        const go = Math.cos(a);
        const beat = t * TAU * 0.75 + w.ph;
        const lean = clamp(go * 1.5, -1, 1) * 0.85;
        v.set(w.x + 0.03 * Math.sin(t * 0.2 + w.ph), w.y + 0.05 * Math.sin(t * 0.31 + w.ph) + 0.008 * Math.sin(beat), mid + reach * Math.sin(a));
        // (the nose of the model points at right angles to the way its bell leads)
        d.set(lerp(0.25, 0, Math.abs(lean)), -Math.sin(lean), Math.cos(lean));
        jelly.place(i, v, d, DRAWN['box-jelly'] * w.size, 0.08 * Math.sin(t * 0.4 + w.ph));
        jelly.beat(i, beat, 0.8, 0, 1);
      });
      jelly.sent();
    },
    pick: (q) => nearest([['box-jelly', hitKind(jelly, q, 7)], ['blue-ringed', hitKind(octopus, q, 7)], ['stonefish', hitKind(fish, q, 7)]]),
    setQuality() {},
    dispose() {
      for (const k of [octopus, fish, jelly]) k.dispose();
      coat.calm.dispose();
    },
  };
}
