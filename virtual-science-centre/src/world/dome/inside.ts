// Inside the dome theatre: the round floor, seven rows of seats on each side of the way in, the steps beside it, and the
// screen: one white skin of a hundred panels round and overhead. Between two shows the screen is lit softly and announces the
// next film. While a film runs the skin is not drawn at all: the film itself lies behind everything (see films/projector.ts).
import * as THREE from 'three';
import { boxCollider, collisionOnly, merge, place, roundedBox } from '../../core/geo';
import { TAU } from '../../core/math';
import { canvasTex } from '../../core/textures';
import type { Quality } from '../../core/types';
import { drawScene, wrapText } from '../../films/posters';
import { showing, type Ticket } from '../../films/programme';
import { clockText } from '../../game/clock';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { DOME, DOOR, DOOR_ANGLE, ROWS, STEPS, rowHeight, rowReach, seats, type Seat } from './layout';

const PLUM = 0x2b1a22;
const CARPET = 0x5a1f2b;
const DARK = 0x1c1418;
const BRASS = 0xd2a245;
/** panels round the screen, and from its edge to the top */
const ROUND = 100;
const UP = 22;

/** The skin of the screen, without the panels over the doorway. Its faces look inwards. */
function screenSkin(radius: number, base: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const step = Math.PI / 2 / UP;
  const point = (i: number, j: number): [number, number, number] => {
    const a = Math.PI + (i / ROUND) * TAU;
    const e = j * step;
    return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
  };
  for (let j = 0; j < UP; j++)
    for (let i = 0; i < ROUND; i++) {
      // the doorway: two panels to each side of due west, two up from the edge
      if (j < 2 && (i < 2 || i >= ROUND - 2)) continue;
      const q = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
      const t = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const k of j === UP - 1 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) {
        const v = q[k];
        pos.push(DOME.x + v[0] * radius, base + v[1] * radius, DOME.z + v[2] * radius);
        nor.push(-v[0], -v[1], -v[2]);
        uv.push(t[k][0], t[k][1]);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A part of the round wall under the screen as flat pieces, leaving the doorway out. */
function rimWall(b: Batches): void {
  const r = DOME.screen + 0.06;
  const n = 96;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + ((i + 0.5) / n) * TAU;
    const off = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)));
    if (off < DOOR_ANGLE) continue;
    const x = DOME.x + Math.cos(a) * r;
    const z = DOME.z + Math.sin(a) * r;
    b.paint.box(0.14, DOME.rim + 0.02, (r * TAU) / n + 0.02, x, DOME.rim / 2, z, PLUM, -a);
    b.steel.box(0.16, 0.05, (r * TAU) / n + 0.02, x, DOME.rim, z, BRASS, -a);
  }
  // the edge of the doorway, up to the panels above it
  for (const s of [-1, 1]) b.paint.box(0.5, DOOR.height, 0.24, 127.75, DOOR.height / 2, DOME.z + s * (DOOR.half + 0.1), PLUM);
  b.paint.box(0.5, 0.24, DOOR.half * 2 + 0.4, 127.75, DOOR.height + 0.1, DOME.z, PLUM);
}

/** A tier of seats is a slab cut to the round of the wall. */
function tier(row: number, side: number): THREE.BufferGeometry {
  const x1 = ROWS.front - ROWS.deep * row;
  const x0 = row === ROWS.count - 1 ? 127.95 : x1 - ROWS.deep;
  const r = DOME.screen;
  const from = STEPS.from;
  const shape = new THREE.Shape();
  // drawn on the map: x along the shape's x, metres out from the middle along its y
  const out = (x: number): number => Math.sqrt(Math.max(0.1, r * r - (DOME.x - x) ** 2));
  shape.moveTo(x0, from);
  shape.lineTo(x1, from);
  for (let i = 0; i <= 6; i++) {
    const x = x1 + ((x0 - x1) * i) / 6;
    shape.lineTo(x, Math.max(from, out(x)));
  }
  const h = rowHeight(row);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  // the shape lies on the map and the slab goes up
  g.rotateX(side > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.translate(0, side > 0 ? h : 0, DOME.z);
  return g;
}

export interface Hall {
  meshes: THREE.Object3D[];
  screen: THREE.Mesh;
  /** the leaves of the doors, shut while a film runs */
  leaves: THREE.Object3D;
  /** say on the screen which show is next, and whether its doors are open */
  announce(next: Ticket | null): void;
  /** nearest seat to a place on the floor */
  nearest(p: THREE.Vector3): Seat;
  setQuality(q: Quality): void;
  dispose(): void;
}

export function buildHall(b: Batches, colliders: THREE.BufferGeometry[], reducedMotion: boolean): Hall {
  void reducedMotion;
  const Z = DOME.z;
  // the floor
  b.paint.add(place(new THREE.CircleGeometry(DOME.screen + 0.1, 72), DOME.x, 0.045, Z, -Math.PI / 2), CARPET);
  // three brass rings let into the open floor, right under the top of the dome
  for (const r of [1.1, 2.1, 3.1]) b.steel.add(place(new THREE.RingGeometry(r - 0.03, r + 0.03, 64), 145.4, 0.052, Z, -Math.PI / 2), BRASS);
  rimWall(b);

  for (let row = 0; row < ROWS.count; row++)
    for (const side of [-1, 1]) {
      const x1 = ROWS.front - ROWS.deep * row;
      const x0 = row === ROWS.count - 1 ? 127.95 : x1 - ROWS.deep;
      const h = rowHeight(row);
      const below = row ? rowHeight(row - 1) : 0;
      b.paint.add(tier(row, side), PLUM, 'box', (v, c) => {
        if (v.y > h - 0.01) c.set(CARPET);
      });
      // the floor to stand on, from the steps outwards, in two pieces so that it keeps inside the round wall
      const reach = rowReach(row) + 0.2;
      colliders.push(boxCollider((x0 + x1) / 2, h / 2, Z + side * ((STEPS.to + reach) / 2), x1 - x0, h, reach - STEPS.to));
      // two steps up to each row, then a landing level with it; to the feet the steps are a slope
      const mid = (STEPS.from + STEPS.to) / 2;
      const wide = STEPS.to - STEPS.from;
      b.paint.box(ROWS.deep - 0.3, below + (h - below) / 2, wide - 0.02, x1 - 0.3 - (ROWS.deep - 0.3) / 2 + 0.3, (below + (h - below) / 2) / 2 + 0.004, Z + side * mid, 0x47202b);
      b.lamp.box(0.03, 0.03, wide - 0.2, x1 + 0.005, h - 0.04, Z + side * mid, 0xffd79a);
      b.lamp.box(0.03, 0.03, wide - 0.2, x1 + 0.31, below + (h - below) / 2 - 0.02, Z + side * mid, 0xffd79a);
      colliders.push(boxCollider((x0 + x1 - 0) / 2, h / 2, Z + side * mid, x1 - x0, h, wide));
      const slope = new THREE.BufferGeometry();
      const [za, zb] = [Z + side * STEPS.from, Z + side * STEPS.to];
      const run = 0.72;
      slope.setAttribute('position', new THREE.Float32BufferAttribute([x1 + run, below, za, x1, h, za, x1, h, zb, x1 + run, below, za, x1, h, zb, x1 + run, below, zb], 3));
      colliders.push(collisionOnly(slope));
      // a rail along the way in
      b.steel.box(x1 - x0 + 0.02, 0.05, 0.05, (x0 + x1) / 2, h + 0.95, Z + side * (STEPS.from + 0.06), BRASS);
      b.steel.box(0.04, 0.95, 0.04, x0 + 0.05, h + 0.475, Z + side * (STEPS.from + 0.06), BRASS);
      colliders.push(boxCollider((x0 + x1) / 2, h + 0.5, Z + side * (STEPS.from + 0.06), x1 - x0, 1, 0.06));
    }

  /* ---- the seats ---- */
  const places = seats();
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const paint = (g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry => {
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
    g.deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  };
  // facing +x: a cushion, a tall back that leans, and two arms
  const model = (fine: boolean): THREE.BufferGeometry => {
    const soft = (w: number, h: number, d: number): THREE.BufferGeometry => (fine ? roundedBox(w, h, d, 0.05, 2) : new THREE.BoxGeometry(w, h, d));
    return merge([
      paint(place(soft(0.5, 0.15, 0.52), 0.06, 0.35, 0), 0xa03143),
      paint(place(soft(0.14, 0.78, 0.54), -0.26, 0.72, 0, 0, 0, 0.16), 0x8c2636),
      paint(place(soft(0.1, 0.2, 0.4), -0.31, 1.13, 0, 0, 0, 0.16), 0xa03143),
      ...[-1, 1].map((s) => paint(place(new THREE.BoxGeometry(0.44, 0.05, 0.06), 0.02, 0.58, s * 0.31), DARK)),
      ...[-1, 1].map((s) => paint(place(new THREE.BoxGeometry(0.3, 0.55, 0.045), -0.04, 0.29, s * 0.31), DARK)),
    ]);
  };
  const make = (fine: boolean): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(model(fine), cloth, places.length);
    const at = new THREE.Matrix4();
    places.forEach((s, i) => m.setMatrixAt(i, at.makeTranslation(s.x, s.y, s.z)));
    m.name = 'dome-seats';
    m.computeBoundingSphere();
    return m;
  };
  const fine = make(true);
  const plain = make(false);
  for (let row = 0; row < ROWS.count; row++) {
    const of = places.filter((s) => s.row === row && s.z > Z);
    const [a, z] = [of[0].z - 0.34, of[of.length - 1].z + 0.34];
    for (const side of [-1, 1]) colliders.push(boxCollider(of[0].x - 0.14, rowHeight(row) + 0.55, Z + side * ((a + z) / 2 - Z), 0.4, 1.1, z - a));
  }

  /* ---- the screen ---- */
  const panel = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#f2f0ea';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(40,40,50,0.16)';
    for (let y = 5; y < h; y += 9) for (let x = 5; x < w; x += 9) c.fillRect(x, y, 2, 2);
    c.strokeStyle = 'rgba(40,40,50,0.5)';
    c.lineWidth = 3;
    c.strokeRect(0, 0, w, h);
  });
  const skin = new THREE.MeshStandardMaterial({ map: panel, roughness: 0.9, color: 0xffffff, emissive: 0x8fa3c8, emissiveIntensity: 0.05, side: THREE.DoubleSide });
  const screen = new THREE.Mesh(screenSkin(DOME.screen, DOME.rim), skin);
  screen.name = 'dome-screen';

  // the slide that announces the next film: a patch of the screen in front of the seats
  const slideCanvas = document.createElement('canvas');
  slideCanvas.width = 1024;
  slideCanvas.height = 512;
  const slideMap = new THREE.CanvasTexture(slideCanvas);
  slideMap.colorSpace = THREE.SRGBColorSpace;
  slideMap.anisotropy = 4;
  const wide = 1.05;
  const patch = new THREE.SphereGeometry(DOME.screen - 0.06, 32, 16, -wide / 2 + Math.PI, wide, Math.PI / 2 - 0.62, 0.52);
  // (a sphere's own seam lies to the west; seen from inside, left and right change places)
  const u = patch.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i));
  const slide = new THREE.Mesh(patch, new THREE.MeshBasicMaterial({ map: slideMap, side: THREE.BackSide, color: 0xd8d8d8 }));
  slide.position.set(DOME.x, DOME.rim, Z);
  screen.add(slide);
  let told = '';
  const announce = (next: Ticket | null): void => {
    const key = next ? `${next.film}|${next.time}` : 'none';
    if (key === told) return;
    told = key;
    const c = slideCanvas.getContext('2d')!;
    const [w, h] = [slideCanvas.width, slideCanvas.height];
    c.save();
    c.fillStyle = '#0a0d18';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    if (next) {
      const s = showing(next.film);
      drawScene(next.film, c, w, h);
      const shade = c.createLinearGradient(0, 0, w * 0.75, 0);
      shade.addColorStop(0, 'rgba(4,8,18,0.86)');
      shade.addColorStop(1, 'rgba(4,8,18,0)');
      c.fillStyle = shade;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffd98a';
      c.font = `700 40px ${BODY}`;
      c.fillText('Next show', 56, 92);
      c.fillStyle = '#fffdf6';
      c.font = `800 128px ${FONT}`;
      c.fillText(clockText(next.time), 50, 222);
      c.font = `700 58px ${FONT}`;
      wrapText(c, s.title, 560).forEach((l, i) => c.fillText(l, 56, 316 + i * 62));
      c.font = `500 32px ${BODY}`;
      c.fillStyle = '#e6e4dc';
      c.fillText('Tickets at the machine outside', 56, 462);
    } else {
      c.fillStyle = '#fffdf6';
      c.font = `800 74px ${FONT}`;
      c.fillText('No more shows today', 56, 250);
      c.font = `500 36px ${BODY}`;
      c.fillText('The first film tomorrow is at 10:30 am.', 58, 320);
    }
    c.restore();
    slideMap.needsUpdate = true;
  };
  announce(null);

  // the doors, shut while a film runs
  const leaves = new THREE.Group();
  const leaf = new THREE.MeshStandardMaterial({ color: 0x150d11, roughness: 0.9 });
  const doors = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.half * 2 + 0.3, DOOR.height).rotateY(Math.PI / 2).translate(128.05, DOOR.height / 2, Z), leaf);
  const exit = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.24).rotateY(Math.PI / 2).translate(128.12, DOOR.height - 0.24, Z),
    new THREE.MeshBasicMaterial({
      map: canvasTex(256, 96, (c, w, h) => {
        c.fillStyle = '#0b5a34';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#d9ffe9';
        c.font = `800 66px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('EXIT', w / 2, h / 2 + 4);
      }),
    }),
  );
  leaves.add(doors, exit);
  leaves.visible = false;

  // nobody walks through the wall, and the camera stays under the screen
  for (let i = 0; i < 48; i++) {
    const a = Math.PI + ((i + 0.5) / 48) * TAU;
    const off = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)));
    if (off < DOOR_ANGLE + 0.02) continue;
    const r = DOME.screen + 0.5;
    colliders.push(boxCollider(DOME.x + Math.cos(a) * r, 1.5, Z + Math.sin(a) * r, 0.9, 3, (r * TAU) / 48 + 0.1, -a));
  }
  colliders.push(collisionOnly(screenSkin(DOME.screen - 0.1, DOME.rim)));

  return {
    meshes: [fine, plain],
    screen,
    leaves,
    announce,
    nearest: (p) => places.reduce((best, s) => ((s.x - p.x) ** 2 + (s.z - p.z) ** 2 + 4 * (s.y - p.y) ** 2 < (best.x - p.x) ** 2 + (best.z - p.z) ** 2 + 4 * (best.y - p.y) ** 2 ? s : best)),
    setQuality(q) {
      fine.visible = q.name !== 'low';
      plain.visible = q.name === 'low';
    },
    dispose() {
      cloth.dispose();
    },
  };
}
