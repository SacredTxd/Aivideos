// One alveolus, as big as a room for a molecule, cut open so that the student looks into it. A bronchiole opens into it at
// the top. A capillary, cut open too, runs round the lower half, with red blood cells in it. Blood comes in on the
// left (little oxygen) and leaves on the right (much oxygen). Between air and blood lie two layers of thin, flat cells:
// the wall of the alveolus and the wall of the capillary. A red handle on the left works the breathing, a wheel on
// the right keeps the blood flowing, and four bars show the levels of the two gases.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { GAS } from '../../../stations/data/body/body-air-sacs';
import { limb } from '../../body/mesher';
import { grip, Puppet, type Piece } from '../../body/puppet';
import { FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

const TOP = 0.88;
const BOARD = -0.98;
/** the middle of the alveolus, and the plane it is cut in */
const C = { x: 0, y: 1.73, z: -0.52 } as const;
/** radii: the inside of the alveolus, its wall, the wall of the capillary, its blood, and its outer wall */
export const LAYERS = { air: 0.44, wall: 0.47, gap: 0.482, inner: 0.512, blood: 0.662, outer: 0.69 } as const;
/** the part of the circle the capillary covers, as angles from the right, anticlockwise (it runs below) */
export const ARC = { from: (203 * Math.PI) / 180, to: (337 * Math.PI) / 180 } as const;
const LANE = (LAYERS.inner + LAYERS.blood) / 2;
const NECK = 0.12;
export const CELLS = 8;

const HANDLE = { x: -1.14, up: 1.5, down: 1.14, z: -0.28 } as const;
const WHEEL = { x: 1.14, y: 1.32, z: -0.26, r: 0.2 } as const;
/** the bars: where each stands, the height of its foot, and metres and kPa of a full one */
const BARS = { y: 1.9, height: 0.36, x: { airOxygen: -1.29, bloodOxygen: -1.03, airCarbon: 1.03, bloodCarbon: 1.29 }, full: { oxygen: 21, carbon: 7 } } as const;
export type Bar = keyof typeof BARS.x;

const DARK = new THREE.Color(0x7c1526);
const BRIGHT = new THREE.Color(0xf0362c);
const OXYGEN = 0xe23a2c;
const CARBON = 0x3b4148;

export interface AirSacRig {
  root: THREE.Object3D;
  grips: { handle: THREE.Object3D; wheel: THREE.Object3D };
  /** how far the red handle travels down, in metres */
  travel: number;
  centre: typeof C;
  /** the breathing handle, 0 up (breathed out) to 1 down (breathed in): the alveolus swells a little with it */
  setHandle(k: number): void;
  setWheel(angle: number): void;
  /** the wheel's axis in world space: its middle, the way it points and a zero direction */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  setBar(bar: Bar, kPa: number): void;
  /** where a bar ends at the top, in world space */
  barTop(bar: Bar, out: THREE.Vector3): THREE.Vector3;
  /** a red blood cell: how far along the capillary (0 to 1) and the oxygen level it is in balance with, in kPa */
  setCell(i: number, along: number, level: number): void;
  cellsDone(): void;
  /** a place in the plane of the cut: angle and radius (the exhibit's own space) */
  spot(angle: number, radius: number, out: THREE.Vector3): THREE.Vector3;
  /** the molecules, made for an experiment and freed after it */
  effects(on: boolean): void;
  oxygen: THREE.InstancedMesh | null;
  carbon: THREE.InstancedMesh | null;
  /** the two molecules to carry by hand */
  tokens: { oxygen: THREE.Object3D; carbon: THREE.Object3D } | null;
  setLive(on: boolean): void;
  toWorld(v: THREE.Vector3): THREE.Vector3;
  toLocal(v: THREE.Vector3): THREE.Vector3;
  up: THREE.Vector3;
  front: THREE.Vector3;
}

const bare = <T extends THREE.BufferGeometry>(g: T): T => {
  g.deleteAttribute('uv');
  return g;
};

/** a flat band of a ring in the plane of the cut, about the origin */
const band = (r0: number, r1: number, from: number, to: number, z: number, steps = 36): THREE.BufferGeometry => bare(new THREE.RingGeometry(r0, r1, steps, 1, from, to - from).translate(0, 0, z));

/** the far half of a tube bent round a circle: an open gutter to look into */
function gutter(R: number, r: number, from: number, to: number): THREE.BufferGeometry {
  const [n, m] = [30, 6];
  const pos: number[] = [];
  const nor: number[] = [];
  const at = (i: number, j: number): [THREE.Vector3, THREE.Vector3] => {
    const a = from + ((to - from) * i) / n;
    const b = Math.PI + (Math.PI * j) / m;
    const out = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
    return [new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0).addScaledVector(out, r), out.negate()];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const [v, k] = at(i + p, j + q);
        pos.push(v.x, v.y, v.z);
        nor.push(k.x, k.y, k.z);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** the borders and the nuclei of the thin, flat cells in a wall */
function flatCells(r0: number, r1: number, from: number, to: number, n: number, z: number): Piece[] {
  const out: Piece[] = [];
  const step = (to - from) / n;
  for (let i = 0; i <= n; i++) {
    const a = from + step * i;
    out.push([bare(new THREE.PlaneGeometry(r1 - r0, 0.006).translate((r0 + r1) / 2, 0, z).rotateZ(a)), 0x7a2f3a]);
    if (i < n) out.push([bare(new THREE.CircleGeometry(1, 10).scale(0.009, 0.026, 1).translate((r0 + r1) / 2, 0, z).rotateZ(a + step / 2)), 0x54204a]);
  }
  return out;
}

export function build(kit: ExhibitKit): Exhibit<AirSacRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, TOP - 0.04, 0.92, 0, (TOP - 0.04) / 2, -0.54, 0x8f2747);
  kit.steel.box(3.06, 0.04, 0.98, 0, TOP - 0.02, -0.54, 0x2a2f38);
  kit.colliders.push(boxCollider(0, 1.3, -0.55, 3.06, 2.6, 0.98));
  kit.paint.box(2.96, 2.58 - TOP, 0.03, 0, (2.58 + TOP) / 2, BOARD - 0.015, 0xc3d8de);
  // the bronchiole: the far half of a tube that opens into the top of the alveolus
  const mouth = C.y + LAYERS.air - 0.02;
  kit.paint.add(new THREE.CylinderGeometry(NECK + 0.03, NECK + 0.03, 2.5 - mouth, 16, 1, false, Math.PI / 2, Math.PI).translate(C.x, (2.5 + mouth) / 2, C.z), 0xe9a5a5);
  kit.paint.add(new THREE.CylinderGeometry(NECK, NECK, 2.5 - mouth, 16, 1, true, Math.PI / 2, Math.PI).scale(-1, 1, 1).translate(C.x, (2.5 + mouth) / 2, C.z + 0.004), 0xf7cfcb);
  // the small artery that brings the blood, and the small vein that takes it away
  const pipe = (line: [number, number, number, number][], along: number) => limb(line, along, 12);
  const [sx, sy] = [Math.cos(ARC.from) * LANE, C.y + Math.sin(ARC.from) * LANE];
  const R = (LAYERS.outer - LAYERS.gap) / 2;
  for (const s of [-1, 1])
    kit.paint.add(pipe([[s * 1.49, 1.54, -0.78, R], [s * 1.1, 1.56, -0.76, R], [s * 0.78, 1.585, -0.66, R], [-s * sx * 1.03, sy + 0.05, C.z - 0.02, R]].map(([x, y, z, r]) => [x, y, z, r] as [number, number, number, number]), 18), s < 0 ? 0x3f67b8 : 0xc8322f);
  // the stands of the handle and of the wheel
  kit.steel.box(0.035, 0.62, 0.03, HANDLE.x, TOP + 0.31, HANDLE.z - 0.05, 0x59626e);
  kit.steel.box(0.2, 0.03, 0.16, HANDLE.x, TOP + 0.015, HANDLE.z - 0.05, 0x3a3f48);
  kit.steel.box(0.05, WHEEL.y - TOP, 0.05, WHEEL.x, (WHEEL.y + TOP) / 2, WHEEL.z - 0.07, 0x59626e);
  kit.steel.box(0.24, 0.03, 0.18, WHEEL.x, TOP + 0.015, WHEEL.z - 0.07, 0x3a3f48);
  // the bars' channels and their names
  const word = (text: string, x: number, y: number, w: number, h: number, bold = true) =>
    kit.plates.add(w, h, [x, y, BOARD + 0.012], (c, W, H) => {
      c.fillStyle = '#c3d8de';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `${bold ? 800 : 700} ${H * 0.8}px ${FONT}`;
      c.fillText(text, W / 2, H * 0.54, W * 0.98);
    }, { px: 340 });
  word('Oxygen in kPa', -1.16, 1.775, 0.56, 0.075);
  word('Carbon dioxide in kPa', 1.14, 1.775, 0.68, 0.075);
  for (const [bar, x] of Object.entries(BARS.x) as [Bar, number][]) {
    kit.paint.box(0.13, BARS.height + 0.02, 0.02, x, BARS.y + BARS.height / 2, BOARD + 0.012, 0x2b3d4d);
    word(bar.startsWith('air') ? 'Air' : 'Blood', x, BARS.y - 0.045, 0.24, 0.07, false);
  }

  /* ---- what moves, in one mesh ---- */
  const L = LAYERS;
  const shell = bare(new THREE.SphereGeometry(L.wall - 0.004, 30, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.9));
  const gap = Math.asin(NECK / L.air);
  const [from, to] = [Math.PI / 2 + gap, Math.PI * 2.5 - gap];
  const sac: Piece[] = [
    [shell, 0xf6bcbb],
    // the film of moisture, the wall of the alveolus, and the wall of the capillary
    [band(L.air - 0.012, L.air + 0.001, from, to, 0.003, 60), 0x8fd4f2],
    [band(L.air, L.wall, from, to, 0.002, 60), 0xee8f96],
    ...flatCells(L.air, L.wall, from, to, 15, 0.005),
    [band(L.gap, L.inner, ARC.from, ARC.to, 0.002), 0xdb6a74],
    ...flatCells(L.gap, L.inner, ARC.from, ARC.to, 6, 0.005),
    [band(L.blood, L.outer, ARC.from, ARC.to, 0.002), 0xdb6a74],
    ...flatCells(L.blood, L.outer, ARC.from, ARC.to, 7, 0.005),
    [gutter(LANE, (L.blood - L.inner) / 2 + 0.01, ARC.from, ARC.to), 0xf3cfae],
  ];
  const spokes = [0, 1, 2].map((i): Piece => [bare(new THREE.BoxGeometry(WHEEL.r * 1.94, 0.022, 0.018).rotateZ((i * Math.PI) / 3)), 0x59626e]);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const works = new Puppet('body-air-sacs-works', {
    sac,
    handle: [
      [bare(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 14).rotateZ(Math.PI / 2).translate(0, 0, 0.05)), 0xd9483b],
      [bare(new THREE.BoxGeometry(0.075, 0.07, 0.06)), 0x3a3f48],
    ],
    wheel: [
      [bare(new THREE.TorusGeometry(WHEEL.r, 0.022, 10, 36)), 0xc8322f],
      ...spokes,
      [bare(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 14).rotateX(Math.PI / 2)), 0x3a3f48],
      [bare(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 12).rotateX(Math.PI / 2).translate(WHEEL.r, 0, 0.06)), 0xf4efe2],
    ],
    ...Object.fromEntries((Object.keys(BARS.x) as Bar[]).map((bar) => [bar, [[bare(new THREE.BoxGeometry(0.1, 1, 0.02).translate(0, 0.5, 0)), bar.endsWith('Oxygen') ? OXYGEN : 0x98a4ad]] as Piece[]])),
  }, material);
  object.add(works.mesh);

  /* ---- the red blood cells: discs hollowed on both sides ---- */
  const half: [number, number][] = [[0, 0.011], [0.022, 0.013], [0.04, 0.02], [0.053, 0.015], [0.057, 0]];
  const cellGeo = new THREE.LatheGeometry([...half.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), ...half.slice(0, -1).reverse().map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), -y))], 12);
  const cellMat = new THREE.MeshStandardMaterial({ roughness: 0.38, envMapIntensity: 0.9 });
  const cells = new THREE.InstancedMesh(cellGeo, cellMat, CELLS);
  cells.name = 'body-air-sacs-cells';
  cells.frustumCulled = false;
  object.add(cells);

  const grips = { handle: grip(0.3, 0.14, 0.16), wheel: grip(WHEEL.r * 2.2, WHEEL.r * 2.2, 0.16) };
  grips.wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  object.add(grips.handle, grips.wheel);

  const [m, q, e, at, size, colour] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1), new THREE.Color()];
  let swell = 1;
  let shown = -1;
  const tall: Record<Bar, number> = { airOxygen: 0, bloodOxygen: 0, airCarbon: 0, bloodCarbon: 0 };
  const rig: AirSacRig = {
    root: object,
    grips,
    travel: HANDLE.up - HANDLE.down,
    centre: C,
    setHandle(k) {
      if (Math.abs(k - shown) < 1e-4) return;
      shown = k;
      const y = HANDLE.up - rig.travel * k;
      works.at('handle', HANDLE.x, y, HANDLE.z);
      grips.handle.position.set(HANDLE.x, y, HANDLE.z);
      swell = 1 + 0.035 * k;
      works.at('sac', C.x, C.y, C.z, 0, 0, 0, swell);
    },
    setWheel(angle) {
      works.at('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, angle);
    },
    wheelAxis(centre, axis, zero) {
      rig.toWorld(centre.set(WHEEL.x, WHEEL.y, WHEEL.z));
      axis.copy(rig.front);
      zero.copy(rig.up);
    },
    setBar(bar, level) {
      const full = bar.endsWith('Oxygen') ? BARS.full.oxygen : BARS.full.carbon;
      tall[bar] = Math.max(0.004, (BARS.height * Math.min(level, full)) / full);
      works.at(bar, BARS.x[bar], BARS.y + 0.01, BOARD + 0.03, 0, 0, 0, 1, tall[bar], 1);
    },
    barTop: (bar, out) => rig.toWorld(out.set(BARS.x[bar], BARS.y + 0.01 + tall[bar], BOARD + 0.04)),
    setCell(i, along, level) {
      // they tumble a little on their way, and turn bright red as they take up oxygen
      const a = ARC.from + (ARC.to - ARC.from) * along;
      const end = Math.min(1, along / 0.05, (1 - along) / 0.05);
      m.compose(rig.spot(a, LANE + 0.012 * Math.sin(i * 2.4 + along * 5), at).setZ(C.z - 0.012), q.setFromEuler(e.set(1.15 + 0.3 * Math.sin(i * 1.7 + along * 9), 0.35 * Math.sin(i + along * 7), a)), size.setScalar(Math.max(0.001, end)));
      cells.setMatrixAt(i, m);
      cells.setColorAt(i, colour.copy(DARK).lerp(BRIGHT, THREE.MathUtils.smoothstep(level, GAS.arriving.oxygen, GAS.alveolus.oxygen)));
    },
    cellsDone() {
      cells.instanceMatrix.needsUpdate = true;
      if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
    },
    spot: (angle, radius, out) => out.set(C.x + Math.cos(angle) * radius * swell, C.y + Math.sin(angle) * radius * swell, C.z + 0.03),
    effects,
    oxygen: null,
    carbon: null,
    tokens: null,
    setLive(on) {
      material.emissive.setHex(on ? 0x140808 : 0x000000);
      object.updateWorldMatrix(true, false);
      rig.up.set(0, 1, 0).transformDirection(object.matrixWorld);
      rig.front.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    toWorld(v) {
      object.updateWorldMatrix(true, false);
      return v.applyMatrix4(object.matrixWorld);
    },
    toLocal(v) {
      object.updateWorldMatrix(true, false);
      return object.worldToLocal(v);
    },
    up: new THREE.Vector3(0, 1, 0),
    front: new THREE.Vector3(0, 0, 1),
  };

  /* ---- the molecules, only while the station runs. Oxygen: two red atoms, as everywhere in the museum. Carbon dioxide: a dark atom between two of oxygen. ---- */
  const molecule = (gas: 'oxygen' | 'carbon', r: number, fine: number): THREE.BufferGeometry => {
    const ball = (x: number, k: number, c: number) => tint(bare(new THREE.SphereGeometry(r * k, fine, Math.ceil(fine * 0.7))).translate(x, 0, 0).toNonIndexed(), c);
    const parts = gas === 'oxygen' ? [ball(-r * 0.62, 1, OXYGEN), ball(r * 0.62, 1, OXYGEN)] : [ball(-r * 1.15, 0.9, OXYGEN), ball(0, 1.05, CARBON), ball(r * 1.15, 0.9, OXYGEN)];
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color'] as const) {
      const all = parts.flatMap((p) => Array.from(p.attributes[name].array as Float32Array));
      g.setAttribute(name, new THREE.Float32BufferAttribute(all, 3));
    }
    for (const p of parts) p.dispose();
    return g;
  };
  let made: THREE.Object3D[] = [];
  function effects(on: boolean): void {
    if (on === made.length > 0) return;
    if (!on) {
      for (const o of made) {
        o.removeFromParent();
        const mesh = o as THREE.Mesh;
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      }
      made = [];
      rig.oxygen = rig.carbon = rig.tokens = null;
      return;
    }
    const look = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0x0a1420 });
    const many = (gas: 'oxygen' | 'carbon', n: number) => {
      const mesh = new THREE.InstancedMesh(molecule(gas, 0.0125, 7), look(), n);
      mesh.frustumCulled = false;
      for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
      return mesh;
    };
    rig.oxygen = many('oxygen', 64);
    rig.carbon = many('carbon', 40);
    rig.tokens = { oxygen: new THREE.Mesh(molecule('oxygen', 0.03, 16), look()), carbon: new THREE.Mesh(molecule('carbon', 0.03, 16), look()) };
    made = [rig.oxygen, rig.carbon, rig.tokens.oxygen, rig.tokens.carbon];
    object.add(...made);
  }

  rig.setHandle(0);
  rig.setWheel(0.5);
  rig.setBar('airOxygen', GAS.alveolus.oxygen);
  rig.setBar('bloodOxygen', (GAS.alveolus.oxygen + GAS.arriving.oxygen) / 2);
  rig.setBar('airCarbon', GAS.alveolus.carbonDioxide);
  rig.setBar('bloodCarbon', (GAS.alveolus.carbonDioxide + GAS.arriving.carbonDioxide) / 2);
  for (let i = 0; i < CELLS; i++) rig.setCell(i, (i + 0.5) / CELLS, GAS.arriving.oxygen + ((i + 0.5) / CELLS) * (GAS.alveolus.oxygen - GAS.arriving.oxygen));
  rig.cellsDone();

  return {
    object,
    rig,
    shot: { position: [0, 1.7, 2.35], target: [0, 1.7, -0.6], fov: 58 },
    dispose() {
      effects(false);
      works.dispose();
      cells.dispose();
      cellGeo.dispose();
      cellMat.dispose();
      for (const g of Object.values(grips)) {
        g.geometry.dispose();
        (g.material as THREE.Material).dispose();
      }
    },
  };
}
