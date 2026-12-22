// The indicator bench: a potted butterfly pea vine to pick flowers from, a jug of hot water to brew them in,
// four glasses, a lime to squeeze, a bottle of sodium carbonate solution and a pH meter with a probe.
// Built around its own origin: the visitor stands on the +z side.
// The glassware is drawn a little larger than life so it can be read from where the visitor stands.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, clearGlass, freeMesh, makeScreen, partMaterial, partsMesh, type Screen } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';

/** Where things stand on the bench, in the exhibit's own space (metres). */
export const BENCH = {
  /** height of the bench top */
  top: 0.92,
  jug: { x: -0.5, z: 0.12, r: 0.1, h: 0.26 },
  /** how full the jug starts, 0 to 1 */
  jugFull: 0.84,
  glassX: [-0.14, 0.14, 0.42, 0.7],
  glassZ: 0.12,
  glassR: 0.06,
  glassH: 0.17,
  lime: { x: 1.0, z: 0.2 },
  bottle: { x: 1.36, z: 0.1 },
  meter: { x: 1.0, z: -0.2 },
  /** how far left of a glass the jug stands to pour into it */
  pourOffset: 0.19,
  /** flowers on the vine: x and y, all at z = vineZ */
  flowers: [
    [-1.3, 1.46],
    [-1.12, 1.72],
    [-0.96, 1.33],
    [-0.8, 1.6],
    [-0.66, 1.78],
    [-1.24, 1.22],
    [-0.6, 1.4],
    [-1.02, 1.54],
  ],
  vineZ: -0.16,
} as const;

type Rgb = readonly [number, number, number];

export interface TeaRig {
  /** the exhibit itself: every position below is in its space */
  root: THREE.Object3D;
  /** things to take hold of */
  flowers: THREE.Object3D[];
  glasses: THREE.Object3D[];
  jug: THREE.Object3D;
  lime: THREE.Object3D;
  bottle: THREE.Object3D;
  /** true: the tools become separate pieces that can move. false: the bench as the visitor found it. */
  setLive(on: boolean): void;
  /** put a flower somewhere; lie = 0 facing out on the vine, 1 lying flat on the tea */
  setFlower(i: number, x: number, y: number, z: number, lie: number): void;
  /** 0 is the jug, 1 to 4 the glasses; level from 0 (empty) to 1 (full) */
  setLiquid(i: number, level: number, rgb: Rgb): void;
  /** the jug's place along the bench, how far it is lifted and how far it is tipped towards its spout (radians) */
  moveJug(x: number, lift: number, tilt: number): void;
  /** a point given in the jug's own space (from the middle of its base), as it is now */
  jugPoint(dx: number, dy: number, dz: number, out: THREE.Vector3): THREE.Vector3;
  moveLime(x: number, y: number, z: number, squash: number): void;
  /** the bottle by its base; tilt tips its nozzle over towards +x */
  moveBottle(x: number, y: number, z: number, tilt: number): void;
  /** the probe by its tip; lean is its slope from upright */
  moveProbe(x: number, y: number, z: number, lean: number): void;
  /** a falling drop or a thin stream between two heights; null hides it */
  drop(at: { x: number; y: number; z: number; length: number; width: number; rgb: Rgb } | null): void;
  drawMeter(reading: string, name: string, rgb: Rgb | null): void;
  /** a place for the tag over each glass */
  tags: THREE.Object3D[];
  home: { lime: THREE.Vector3; bottle: THREE.Vector3; probe: THREE.Vector3 };
}

export const WATER: Rgb = [0.72, 0.86, 0.93];

export function build(kit: ExhibitKit): Exhibit<TeaRig> {
  const object = new THREE.Group();
  const T = BENCH.top;

  /* ---------- the bench ---------- */
  const W = 3.0;
  const D = 0.86;
  for (let i = 0; i < 5; i++) kit.timber.box(W, 0.05, D / 5 - 0.006, 0, T - 0.025, -D / 2 + (i + 0.5) * (D / 5), 0x9a7c54, 0, 'turn');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.timber.box(0.1, T - 0.05, 0.1, sx * (W / 2 - 0.14), (T - 0.05) / 2, sz * (D / 2 - 0.1), 0x7a5d40);
  for (const sz of [-1, 1]) kit.timber.box(W - 0.3, 0.12, 0.035, 0, T - 0.12, sz * (D / 2 - 0.07), 0x7a5d40, 0, 'turn');
  for (const sx of [-1, 1]) kit.timber.box(0.035, 0.12, D - 0.22, sx * (W / 2 - 0.12), T - 0.12, 0, 0x7a5d40);
  for (let i = 0; i < 3; i++) kit.timber.box(W - 0.3, 0.03, 0.2, 0, 0.26, -0.22 + i * 0.22, 0x937650, 0, 'turn');
  // the name board on the front
  kit.timber.box(1.72, 0.34, 0.03, 0, 0.58, D / 2 - 0.03, 0x2f4a3a);
  kit.colliders.push(boxCollider(0, 1.0, -0.02, W + 0.1, 2.0, D + 0.08));

  /* ---------- the vine: a trough of soil, a fan of canes, leaves ---------- */
  kit.paint.box(1.06, 0.2, 0.26, -0.96, T + 0.1, -0.26, 0xa9623f);
  kit.paint.box(0.98, 0.02, 0.2, -0.96, T + 0.195, -0.26, 0x33261c);
  const caneTop = 1.88;
  for (const [x0, x1] of [[-1.3, -1.42], [-1.12, -1.18], [-0.96, -0.96], [-0.8, -0.74], [-0.62, -0.5]] as const) kit.timber.beam([x0, T + 0.2, -0.26], [x1, caneTop, -0.24], 0.018, 0xc9b27a);
  for (const y of [1.26, 1.52, 1.78]) kit.timber.beam([-1.44, y, -0.235], [-0.48, y, -0.235], 0.014, 0xc9b27a);
  // stems that wind up the canes, and leaves
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let s = 0; s < 4; s++) {
    let px = -1.26 + s * 0.2;
    let py = T + 0.2;
    for (let k = 0; k < 7; k++) {
      const nx = px + (-1.36 + rnd() * 0.82 - px) * 0.35;
      const ny = py + 0.1 + rnd() * 0.1;
      kit.paint.beam([px, py, -0.215], [nx, ny, -0.215], 0.008, 0x4f7a3a);
      px = nx;
      py = ny;
    }
  }
  for (let i = 0; i < 64; i++) {
    const x = -1.42 + rnd() * 0.92;
    const y = T + 0.26 + rnd() * (caneTop - T - 0.3);
    const leaf = new THREE.OctahedronGeometry(0.05);
    place(leaf, x, y, -0.2 + rnd() * 0.05, (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.9, rnd() * 6.3, [1, 1.35, 0.16]);
    kit.paint.add(leaf, [0x4d8a3c, 0x3f7a34, 0x5c9a46][i % 3]);
  }

  /* ---------- what stands on the bench and never moves ---------- */
  kit.timber.cyl(0.14, 0.14, 0.012, BENCH.jug.x, T, BENCH.jug.z, 0xb9935f, 18);
  for (const x of BENCH.glassX) kit.timber.cyl(0.075, 0.075, 0.008, x, T, BENCH.glassZ, 0xc7a877, 16);
  // dish of lime halves
  kit.stone.cyl(0.15, 0.11, 0.035, BENCH.lime.x, T, BENCH.lime.z, 0xf0ebdd, 18);
  for (const [dx, dz, ry] of [[-0.075, -0.03, 0.4], [0.07, -0.05, 2.1]] as const) {
    kit.paint.add(place(new THREE.SphereGeometry(0.045, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), BENCH.lime.x + dx, T + 0.03, BENCH.lime.z + dz, Math.PI, ry, 0), 0x6fa436);
    kit.paint.add(place(new THREE.CircleGeometry(0.043, 10), BENCH.lime.x + dx, T + 0.031, BENCH.lime.z + dz, -Math.PI / 2, 0, 0), 0xd9e6a0);
  }
  // the pH meter: a box with a dark window on a foot
  const M = BENCH.meter;
  kit.paint.box(0.42, 0.26, 0.07, M.x, T + 0.17, M.z, 0xe9e4d8);
  kit.paint.box(0.3, 0.04, 0.16, M.x, T + 0.02, M.z, 0xcfc9bb);
  kit.paint.box(0.36, 0.16, 0.01, M.x, T + 0.2, M.z + 0.036, 0x10202a);

  /* ---------- printed plates ---------- */
  const words = (c: CanvasRenderingContext2D, w: number, h: number, bg: string | null, lines: [string, number, string, string][]) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [t, y, font, colour] of lines) {
      c.font = font;
      c.fillStyle = colour;
      c.fillText(t, w / 2, h * y);
    }
  };
  kit.plates.add(1.6, 0.26, [0, 0.58, D / 2 - 0.012], (c, w, h) =>
    words(c, w, h, '#2f4a3a', [
      ['Indicator bench', 0.36, `800 ${h * 0.42}px ${FONT}`, '#f2ead2'],
      ['Butterfly pea tea changes colour with pH', 0.76, `600 ${h * 0.2}px ${BODY}`, '#cfe3c8'],
    ]),
  );
  BENCH.glassX.forEach((x, i) => kit.plates.add(0.1, 0.1, [x, T + 0.004, BENCH.glassZ + 0.17], (c, w, h) => words(c, w, h, null, [[String(i + 1), 0.55, `800 ${h * 0.8}px ${FONT}`, '#3a2f22']]), { rx: -Math.PI / 2 }));
  const card = (lines: string[], x: number, z: number, width: number) => {
    const high = 0.07 * lines.length;
    kit.paint.box(width + 0.02, high + 0.015, 0.012, x, T + (high + 0.015) / 2 + 0.002, z, 0xf4f1e8);
    kit.plates.add(width, high, [x, T + (high + 0.015) / 2 + 0.002, z + 0.0075], (c, w, h) => words(c, w, h, '#f4f1e8', lines.map((t, i): [string, number, string, string] => [t, (i + 0.56) / lines.length, `700 ${(h / lines.length) * 0.56}px ${BODY}`, '#14213a'])), { px: 700 });
  };
  card(['Lime juice'], BENCH.lime.x, BENCH.lime.z + 0.19, 0.26);
  card(['Sodium carbonate', 'solution'], BENCH.bottle.x - 0.05, BENCH.bottle.z + 0.26, 0.38);
  card(['Hot water'], BENCH.jug.x, BENCH.jug.z + 0.22, 0.26);

  /* ---------- moving parts ---------- */
  const part = partMaterial(0.55);
  const glass = clearGlass();
  const ghosts = new Ghosts();

  // flowers: one instanced mesh; a broad blue petal with a pale centre
  const petal = new THREE.CircleGeometry(0.075, 12);
  petal.scale(1, 0.9, 1);
  const eye = new THREE.CircleGeometry(0.03, 8);
  eye.translate(0, -0.012, 0.004);
  const flowerShape = partsMesh([[petal, 0x3a3fc9], [eye, 0xf1edc0]], part, false);
  const flowerMesh = new THREE.InstancedMesh(flowerShape.geometry, part, BENCH.flowers.length);
  flowerMesh.frustumCulled = false;
  // too small for its shadow to be worth a draw call
  flowerMesh.castShadow = false;
  object.add(flowerMesh);
  const fm = new THREE.Matrix4();
  const fq = new THREE.Quaternion();
  const fe = new THREE.Euler();
  const fs = new THREE.Vector3(1, 1, 1);
  const fp = new THREE.Vector3();
  const flowers = BENCH.flowers.map(([x, y]) => ghosts.make(0.17, 0.17, 0.08, object, x, y, BENCH.vineZ));
  const setFlower = (i: number, x: number, y: number, z: number, lie: number) => {
    fe.set(-lie * Math.PI * 0.5, 0, (i % 3) * 0.5 - 0.4);
    fm.compose(fp.set(x, y, z), fq.setFromEuler(fe), fs.setScalar(1 - lie * 0.5));
    flowerMesh.setMatrixAt(i, fm);
    flowerMesh.instanceMatrix.needsUpdate = true;
    flowers[i].position.set(x, y, z);
  };

  // liquids: the jug and the four glasses share one instanced cylinder
  const liquidMat = new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0 });
  const liquid = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.92, 1, 18).translate(0, 0.5, 0), liquidMat, 5);
  liquid.frustumCulled = false;
  object.add(liquid);
  const lc = new THREE.Color();
  const lm = new THREE.Matrix4();
  const lq = new THREE.Quaternion();
  const lp = new THREE.Vector3();
  const ls = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const spots = [{ x: BENCH.jug.x, z: BENCH.jug.z, r: BENCH.jug.r - 0.01, h: BENCH.jug.h - 0.03 }, ...BENCH.glassX.map((x) => ({ x, z: BENCH.glassZ, r: BENCH.glassR - 0.007, h: BENCH.glassH - 0.02 }))];
  const jugAt = { x: BENCH.jug.x as number, lift: 0, tilt: 0 };
  const jugBase = 0.012;
  const setLiquid = (i: number, level: number, rgb: Rgb) => {
    const s = spots[i];
    ls.set(s.r, Math.max(0.0001, s.h * level), s.r);
    if (level <= 0) ls.set(0, 0, 0);
    if (i === 0) {
      // the tea tips with the jug
      lq.setFromAxisAngle(zAxis, -jugAt.tilt);
      lp.set(0, 0.006, 0).applyQuaternion(lq);
      lm.compose(lp.set(jugAt.x + lp.x, T + jugBase + jugAt.lift + lp.y, s.z), lq, ls);
    } else lm.compose(lp.set(s.x, T + 0.014, s.z), lq.identity(), ls);
    liquid.setMatrixAt(i, lm);
    liquid.setColorAt(i, lc.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace));
    liquid.instanceMatrix.needsUpdate = true;
    if (liquid.instanceColor) liquid.instanceColor.needsUpdate = true;
  };

  // glassware
  const cup = (r: number, h: number): THREE.BufferGeometry[] => {
    const wall = new THREE.CylinderGeometry(r, r * 0.92, h, 18, 1, true);
    wall.translate(0, h / 2, 0);
    const base = new THREE.CircleGeometry(r * 0.92, 18);
    base.rotateX(-Math.PI / 2);
    base.translate(0, 0.004, 0);
    return [wall, base];
  };
  const jugShape = (): THREE.BufferGeometry[] => {
    const handle = new THREE.TorusGeometry(0.075, 0.012, 6, 12, Math.PI);
    handle.rotateZ(Math.PI / 2);
    handle.translate(-BENCH.jug.r - 0.004, BENCH.jug.h * 0.52, 0);
    const spout = new THREE.ConeGeometry(0.03, 0.06, 8, 1, true);
    spout.rotateZ(-Math.PI / 2 - 0.5);
    spout.translate(BENCH.jug.r + 0.01, BENCH.jug.h - 0.018, 0);
    return [...cup(BENCH.jug.r, BENCH.jug.h), handle, spout];
  };
  const white = (list: THREE.BufferGeometry[]): [THREE.BufferGeometry, number][] => list.map((g) => [g, 0xffffff]);
  const glassesShape = () => BENCH.glassX.flatMap((x) => white(cup(BENCH.glassR, BENCH.glassH).map((g) => g.translate(x, T + 0.008, BENCH.glassZ))));

  // tools: lime, bottle, probe
  const limeShape = (): [THREE.BufferGeometry, number][] => [
    [new THREE.SphereGeometry(0.05, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x6fa436],
    [new THREE.CircleGeometry(0.048, 12).rotateX(Math.PI / 2).translate(0, -0.001, 0), 0xd9e6a0],
  ];
  const bottleShape = (): [THREE.BufferGeometry, number][] => [
    [new THREE.CylinderGeometry(0.05, 0.05, 0.15, 14).translate(0, 0.075, 0), 0xf3f5f7],
    [new THREE.CylinderGeometry(0.02, 0.05, 0.04, 14).translate(0, 0.17, 0), 0xf3f5f7],
    [new THREE.CylinderGeometry(0.006, 0.014, 0.07, 8).translate(0, 0.225, 0), 0x2b62b8],
    [new THREE.CylinderGeometry(0.0515, 0.0515, 0.06, 14, 1, true).translate(0, 0.08, 0), 0x2b62b8],
  ];
  const probeShape = (): [THREE.BufferGeometry, number][] => [
    [new THREE.CylinderGeometry(0.009, 0.009, 0.3, 8).translate(0, 0.15, 0), 0x3a4048],
    [new THREE.SphereGeometry(0.014, 8, 6).translate(0, 0.004, 0), 0xcfd6dc],
    [new THREE.CylinderGeometry(0.016, 0.016, 0.07, 8).translate(0, 0.3, 0), 0x23272d],
  ];
  const home = {
    lime: new THREE.Vector3(BENCH.lime.x, T + 0.036, BENCH.lime.z + 0.03),
    bottle: new THREE.Vector3(BENCH.bottle.x, T + 0.006, BENCH.bottle.z),
    probe: new THREE.Vector3(M.x + 0.26, T + 0.03, M.z + 0.08),
  };
  const PROBE_REST = 1.35;
  const moved = (list: [THREE.BufferGeometry, number][], p: THREE.Vector3, rz = 0): [THREE.BufferGeometry, number][] => list.map(([g, c]) => [g.rotateZ(rz).translate(p.x, p.y, p.z), c]);

  // While nobody is at the bench everything that can move is two meshes: the glassware and the tools.
  const idleGlass = partsMesh([...glassesShape(), ...white(jugShape().map((g) => g.translate(BENCH.jug.x, T + jugBase, BENCH.jug.z)))], glass, false);
  idleGlass.renderOrder = 2;
  const idleTools = partsMesh([...moved(limeShape(), home.lime), ...moved(bottleShape(), home.bottle), ...moved(probeShape(), home.probe, -PROBE_REST)], part);
  object.add(idleGlass, idleTools);

  interface Live {
    glasses: THREE.Mesh;
    jug: THREE.Mesh;
    lime: THREE.Mesh;
    bottle: THREE.Mesh;
    probe: THREE.Mesh;
    drop: THREE.Mesh;
    dropMat: THREE.MeshBasicMaterial;
    screen: Screen;
  }
  let live: Live | null = null;

  const jug = ghosts.make(BENCH.jug.r * 2 + 0.1, BENCH.jug.h, BENCH.jug.r * 2, object, BENCH.jug.x, T + BENCH.jug.h / 2, BENCH.jug.z);
  const lime = ghosts.make(0.13, 0.1, 0.13, object, home.lime.x, home.lime.y + 0.02, home.lime.z);
  const bottle = ghosts.make(0.13, 0.26, 0.13, object, home.bottle.x, home.bottle.y + 0.13, home.bottle.z);
  const glasses = BENCH.glassX.map((x) => ghosts.make(BENCH.glassR * 2, BENCH.glassH, BENCH.glassR * 2, object, x, T + BENCH.glassH / 2, BENCH.glassZ));
  const tags = BENCH.glassX.map((x) => {
    const o = new THREE.Object3D();
    o.position.set(x, T + BENCH.glassH + 0.2, BENCH.glassZ);
    object.add(o);
    return o;
  });

  const rest = () => {
    BENCH.flowers.forEach(([x, y], i) => setFlower(i, x, y, BENCH.vineZ, 0));
    jugAt.x = BENCH.jug.x;
    jugAt.lift = 0;
    jugAt.tilt = 0;
    jug.position.set(BENCH.jug.x, T + BENCH.jug.h / 2, BENCH.jug.z);
    lime.position.set(home.lime.x, home.lime.y + 0.02, home.lime.z);
    bottle.position.set(home.bottle.x, home.bottle.y + 0.13, home.bottle.z);
    setLiquid(0, BENCH.jugFull, WATER);
    for (let i = 1; i <= 4; i++) setLiquid(i, 0, WATER);
  };
  rest();

  const rig: TeaRig = {
    root: object,
    flowers,
    glasses,
    jug,
    lime,
    bottle,
    tags,
    home,
    setLive(on) {
      if (on === !!live) return;
      idleGlass.visible = !on;
      idleTools.visible = !on;
      if (on) {
        const dropMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
        const screen = makeScreen(288, 128, 0.36, 0.16);
        live = {
          glasses: partsMesh(glassesShape(), glass, false),
          jug: partsMesh(white(jugShape()), glass, false),
          lime: partsMesh(limeShape(), part),
          bottle: partsMesh(bottleShape(), part),
          probe: partsMesh(probeShape(), part),
          drop: new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, -0.5, 0), dropMat),
          dropMat,
          screen,
        };
        live.glasses.renderOrder = 2;
        live.jug.renderOrder = 2;
        live.jug.position.set(BENCH.jug.x, T + jugBase, BENCH.jug.z);
        live.lime.position.copy(home.lime);
        live.bottle.position.copy(home.bottle);
        live.probe.position.copy(home.probe);
        live.probe.rotation.z = -PROBE_REST;
        live.drop.visible = false;
        screen.mesh.position.set(M.x, T + 0.2, M.z + 0.043);
        object.add(live.glasses, live.jug, live.lime, live.bottle, live.probe, live.drop, screen.mesh);
      } else if (live) {
        freeMesh(live.glasses);
        freeMesh(live.jug);
        freeMesh(live.lime);
        freeMesh(live.bottle);
        freeMesh(live.probe);
        freeMesh(live.drop, true);
        live.screen.dispose();
        live = null;
        rest();
      }
    },
    setFlower,
    setLiquid,
    moveJug(x, lift, tilt) {
      jugAt.x = x;
      jugAt.lift = lift;
      jugAt.tilt = tilt;
      if (live) {
        live.jug.position.set(x, T + jugBase + lift, BENCH.jug.z);
        live.jug.rotation.z = -tilt;
      }
      jug.position.set(x, T + BENCH.jug.h / 2 + lift, BENCH.jug.z);
    },
    jugPoint(dx, dy, dz, out) {
      return out
        .set(dx, dy, dz)
        .applyAxisAngle(zAxis, -jugAt.tilt)
        .add(lp.set(jugAt.x, T + jugBase + jugAt.lift, BENCH.jug.z));
    },
    moveLime(x, y, z, squash) {
      if (!live) return;
      live.lime.position.set(x, y, z);
      live.lime.scale.set(1 + squash * 0.2, 1 - squash * 0.4, 1 + squash * 0.2);
      lime.position.set(x, y + 0.02, z);
    },
    moveBottle(x, y, z, tilt) {
      if (!live) return;
      live.bottle.position.set(x, y, z);
      live.bottle.rotation.z = -tilt;
      bottle.position.set(x + 0.13 * Math.sin(tilt), y + 0.13 * Math.cos(tilt), z);
    },
    moveProbe(x, y, z, lean) {
      if (!live) return;
      live.probe.position.set(x, y, z);
      live.probe.rotation.z = -lean;
    },
    drop(at) {
      if (!live) return;
      live.drop.visible = !!at;
      if (!at) return;
      live.drop.position.set(at.x, at.y, at.z);
      live.drop.scale.set(at.width, at.length, at.width);
      live.dropMat.color.setRGB(at.rgb[0], at.rgb[1], at.rgb[2], THREE.SRGBColorSpace);
    },
    drawMeter(reading, name, rgb) {
      if (!live) return;
      const { c, w, h } = live.screen;
      c.fillStyle = '#0e1c25';
      c.fillRect(0, 0, w, h);
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = '#9fd0e0';
      c.font = `700 ${h * 0.24}px ${BODY}`;
      c.fillText('pH', w * 0.07, h * 0.22);
      c.fillStyle = '#eafcff';
      c.font = `800 ${h * 0.6}px ${FONT}`;
      c.fillText(reading, w * 0.07, h * 0.66);
      if (rgb) {
        c.fillStyle = `rgb(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)})`;
        c.beginPath();
        c.roundRect(w * 0.5, h * 0.14, w * 0.43, h * 0.42, h * 0.08);
        c.fill();
      }
      c.fillStyle = '#eafcff';
      c.textAlign = 'center';
      c.font = `700 ${h * 0.22}px ${BODY}`;
      c.fillText(name, w * 0.715, h * 0.79);
      live.screen.changed();
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.25, 2.1, 3.5], target: [-0.05, 1.36, 0], fov: 36 },
    dispose() {
      rig.setLive(false);
      flowerShape.geometry.dispose();
      flowerMesh.dispose();
      liquid.geometry.dispose();
      liquid.dispose();
      liquidMat.dispose();
      idleGlass.geometry.dispose();
      idleTools.geometry.dispose();
      part.dispose();
      glass.dispose();
      ghosts.dispose();
    },
  };
}
