// Hilbert's hotel: the corridor with a door for every whole number, its guests, and the console with the bell and the
// lever at its mouth.
//
// The corridor is built in false perspective. Each stretch, with its door, lamp and beam, is the one before it made
// SHRINK times as large about one point at the far end, so all of it fits into eleven metres, and there is always one
// more door. Its floor climbs and its ceiling comes down towards that point.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import { TAU, smooth } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { Batch } from '../../campus/base/kit';
import { FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { plaster } from '../../hotel/parts';

/** each stretch of the corridor is this many times as large as the one before it */
export const SHRINK = 0.88;
/** doors that are built, and guests that are drawn: past these they are too small to see */
export const DOORS = 34;
export const GUESTS = 64;

/** the far point, and the foot of the door wall at the corridor's mouth */
const VP = new THREE.Vector3(0, 1.25, -11);
const HALF = 2.2;
const MOUTH = -0.3;
const CEILING = 4.2;
const RUN = MOUTH - VP.z;
const LONG = Math.hypot(HALF, RUN);
/** along the door wall, into the distance, and out of it into the corridor */
const ALONG = new THREE.Vector3(HALF / LONG, 0, -RUN / LONG);
const OUT = new THREE.Vector3(RUN / LONG, 0, HALF / LONG);
const BAY = LONG * (1 - SHRINK);
/** the middle of the first door along the wall, and half its width and its height */
const DOOR = { at: BAY / 2, half: 0.4, high: 2.12, deep: 0.22 };
/** how far from the wall a guest stands who is in, and who is walking past the doors */
const IN = -0.02;
const LANE = 0.66;
export const GUEST_HIGH = 1.42;

/** Where the queue stands in the lobby. */
const QUEUE = { x: -1.8, z: 1.66, step: 0.4, ratio: 0.8 };
const CONSOLE = { x: -2.0, z: 0.62, w: 0.95, d: 0.5, h: 0.96 };
const PIVOT = new THREE.Vector3(CONSOLE.x + CONSOLE.d / 2 + 0.05, 0.6, 0.8);
/** the lever's lean from upright, up and pulled down, in radians; positive leans towards the corridor */
export const LEVER = { up: -0.6, down: 0.95 };
const BELL = new THREE.Vector3(CONSOLE.x + 0.04, CONSOLE.h, 0.42);

const TAKEN = new THREE.Color(0xffb347);
const FREE = new THREE.Color(0x46e08a);
const PLUM = 0x5a3f70;
const GOLD = 0xd2a245;
const CREAM = 0xf3ead8;
const WHITE = 0xfbf8f0;

/** holds the corridor and the queue: the crowd moves about in here, so its bounds are never worked out anew */
const EVERYWHERE = new THREE.Sphere(new THREE.Vector3(0, 1.3, -3.9), 8.2);

/** One person of the crowd, as the simulation asks for them. */
export interface Figure {
  x: number;
  y: number;
  z: number;
  size: number;
  /** the way they face, in the exhibit's frame: 0 looks along +z */
  yaw: number;
  /** a number that picks their clothes, skin and hair for good */
  who: number;
  /** the number on their badge, or 0 for none */
  badge: number;
  /** tilt to the side as they walk, in radians */
  sway: number;
}

export interface HilbertRig {
  root: THREE.Group;
  /** true while the experiment runs: the near wall is left out so the camera can look in */
  busy: boolean;
  /** Draw these people: the array may be longer than the crowd, and the rest are left out. */
  setCrowd(list: Figure[]): void;
  /** Light the numbers over the doors: green for a free room, amber for one that is taken. */
  setFree(free: (room: number) => boolean): void;
  /** 0 up, 1 pulled right down */
  setLever(t: number): void;
  /** the lit sign on the console */
  setSign(vacancy: boolean): void;
  /** a stroke of the bell: its button dips and comes up again */
  ding(): void;
  /** Where a guest stands who is `u` rooms along (whole numbers are doors) and `out` of the doorway, 0 to 1. */
  spot(u: number, out: number, to: THREE.Vector3): number;
  /** Which door a ray that points at the walking guests is nearest to, as a room number with a fraction. */
  doorAt(ray: THREE.Ray): number;
  /** place j of the queue in the lobby, from 0; the endless queue gets smaller and smaller. Gives back the size. */
  queue(j: number, endless: boolean, to: THREE.Vector3): number;
  /** boxes to take hold of: the guests of rooms 1 to 4, the lever and the bell */
  grips: { guests: THREE.Object3D[]; lever: THREE.Object3D; bell: THREE.Object3D };
  /** the lever's pivot, in the exhibit's frame */
  pivot: THREE.Vector3;
  /** a closer look at the first doors and the lobby, for a tall narrow screen */
  nearView: { position: [number, number, number]; target: [number, number, number]; fov: number };
}

type P3 = [number, number, number];

/** A point on or before the door wall at the corridor's mouth: `a` along it, `y` up, `o` out of it. */
const onWall = (a: number, y: number, o: number): THREE.Vector3 => new THREE.Vector3(-HALF, y, MOUTH).addScaledVector(ALONG, a).addScaledVector(OUT, o);
/** the same for the wall across from it */
const across = (a: number, y: number, o: number): THREE.Vector3 => {
  const p = onWall(a, y, o);
  p.x = -p.x;
  return p;
};
const floorAt = (a: number): number => (VP.y * a) / LONG;
const ceilingAt = (a: number): number => CEILING - ((CEILING - VP.y) * a) / LONG;
/** a moulding that is y high at the mouth and runs to the far point with the floor and the ceiling */
const level = (y: number) => (a: number): number => y + ((VP.y - y) * a) / LONG;

/** Flat four-sided pieces, each turned to face away from a point behind it. */
class Quads {
  private pos: number[] = [];
  add(p: THREE.Vector3[], facing: THREE.Vector3): this {
    const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    const o = n.dot(facing) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of o) this.pos.push(p[i].x, p[i].y, p[i].z);
    return this;
  }
  /** a box with skewed ends given by its eight corners: near four, then far four, each going round */
  block(c: THREE.Vector3[]): this {
    const mid = c.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / 8);
    for (const f of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
      const p = f.map((i) => c[i]);
      const m = p.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / 4);
      this.add(p, m.sub(mid));
    }
    return this;
  }
  /** the pieces, made s times as large about the far point */
  at(s: number): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(this.pos.length);
    for (let i = 0; i < a.length; i += 3) {
      a[i] = VP.x + (this.pos[i] - VP.x) * s;
      a[i + 1] = VP.y + (this.pos[i + 1] - VP.y) * s;
      a[i + 2] = VP.z + (this.pos[i + 2] - VP.z) * s;
    }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }
}
type Where = (a: number, y: number, o: number) => THREE.Vector3;
/** a block against a wall: from a0 to a1 along it, y0 to y1 up, o0 to o1 out of it */
const slab = (q: Quads, w: Where, a0: number, a1: number, y0: number, y1: number, o0: number, o1: number): Quads => q.block([w(a0, y0, o0), w(a1, y0, o0), w(a1, y1, o0), w(a0, y1, o0), w(a0, y0, o1), w(a1, y0, o1), w(a1, y1, o1), w(a0, y1, o1)]);
/** a flat piece of wall, whose foot and head may follow the floor and the ceiling */
const panel = (q: Quads, w: Where, a0: number, a1: number, lo: (a: number) => number, hi: (a: number) => number, o: number, facing: THREE.Vector3): Quads => q.add([w(a0, lo(a0), o), w(a1, lo(a1), o), w(a1, hi(a1), o), w(a0, hi(a0), o)], facing);

export function build(k: ExhibitKit): Exhibit<HilbertRig> {
  const root = new THREE.Group();
  const cut = corridor(k, root);
  const own: { dispose(): void }[] = [...cut.own];

  /* ---- the numbers over the doors, and the sign on the console ---- */
  const COLS = 8;
  const CW = 160;
  const CH = 96;
  const ROWS = 6;
  const canvas = document.createElement('canvas');
  canvas.width = COLS * CW;
  canvas.height = ROWS * CH;
  const c = canvas.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#17101f';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#ffffff';
  for (let n = 1; n <= 40; n++) {
    c.font = `800 ${CH * 0.92}px ${FONT}`;
    c.fillText(String(n), ((n - 1) % COLS) * CW + CW / 2, Math.floor((n - 1) / COLS) * CH + CH * 0.54);
  }
  c.font = `800 ${CH * 0.5}px ${FONT}`;
  for (const [text, i] of [['HOTEL FULL', 0], ['ROOMS FREE', 1]] as const) c.fillText(text, i * CW * 3 + CW * 1.5, 5 * CH + CH * 0.54, CW * 2.8);
  const numbers = new THREE.CanvasTexture(canvas);
  numbers.colorSpace = THREE.SRGBColorSpace;
  numbers.anisotropy = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const quad = (p: THREE.Vector3[], u0: number, v0: number, u1: number, v1: number) => {
    // foot left, foot right, head right, head left
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(p[i].x, p[i].y, p[i].z);
      uv.push(i === 1 || i === 2 ? u1 : u0, i > 1 ? v1 : v0);
    }
  };
  const PLATE = { half: 0.34, lo: 2.36, hi: 2.77, out: 0.085 };
  const sized = (v: THREE.Vector3, s: number) => v.sub(VP).multiplyScalar(s).add(VP);
  for (let n = 1; n <= DOORS; n++) {
    const s = SHRINK ** (n - 1);
    const col = (n - 1) % COLS;
    const row = Math.floor((n - 1) / COLS);
    const y = (h: number) => h + floorAt(DOOR.at);
    quad(
      [onWall(DOOR.at - PLATE.half, y(PLATE.lo), PLATE.out), onWall(DOOR.at + PLATE.half, y(PLATE.lo), PLATE.out), onWall(DOOR.at + PLATE.half, y(PLATE.hi), PLATE.out), onWall(DOOR.at - PLATE.half, y(PLATE.hi), PLATE.out)].map((v) => sized(v, s)),
      col / COLS,
      1 - (row + 1) / ROWS,
      (col + 1) / COLS,
      1 - row / ROWS,
    );
  }
  // the sign stands on the console, turned half way between the lobby and the corridor's open side
  const signAt = new THREE.Vector3(CONSOLE.x - 0.02, 1.62, CONSOLE.z);
  const sx = new THREE.Vector3(Math.cos(0.8), 0, -Math.sin(0.8));
  const sn = new THREE.Vector3(Math.sin(0.8), 0, Math.cos(0.8));
  const corner = (a: number, b: number) => signAt.clone().addScaledVector(sx, a).add(new THREE.Vector3(0, b, 0)).addScaledVector(sn, 0.045);
  quad([corner(-0.5, -0.16), corner(0.5, -0.16), corner(0.5, 0.16), corner(-0.5, 0.16)], 0, 0, 3 / COLS, 1 / ROWS);
  const numGeo = new THREE.BufferGeometry();
  numGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  numGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const tones = new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3);
  numGeo.setAttribute('color', tones);
  const numMat = new THREE.MeshBasicMaterial({ map: numbers, vertexColors: true, toneMapped: false });
  const numMesh = new THREE.Mesh(numGeo, numMat);
  /** what is drawn only while the camera can look into the corridor */
  const deep = new THREE.Group();
  root.add(deep);
  deep.add(numMesh);
  own.push(numbers, numGeo, numMat);
  const paint = (i: number, tone: THREE.Color) => {
    for (let v = i * 6; v < i * 6 + 6; v++) tones.setXYZ(v, tone.r, tone.g, tone.b);
  };
  const lit = new Int8Array(DOORS + 1).fill(-1);
  const setFree = (free: (room: number) => boolean) => {
    for (let n = 1; n <= DOORS; n++) {
      const f = free(n) ? 1 : 0;
      if (lit[n] === f) continue;
      lit[n] = f;
      paint(n - 1, f ? FREE : TAKEN);
      tones.needsUpdate = true;
    }
  };
  let vacancy: boolean | null = null;
  const setSign = (v: boolean) => {
    if (v === vacancy) return;
    vacancy = v;
    paint(DOORS, v ? FREE : new THREE.Color(0xff6a5a));
    const a = numGeo.attributes.uv as THREE.BufferAttribute;
    const u0 = v ? 3 / COLS : 0;
    [0, 1, 1, 0, 1, 0].forEach((r, i) => a.setX(DOORS * 6 + i, u0 + (r * 3) / COLS));
    a.needsUpdate = true;
    tones.needsUpdate = true;
  };

  /* ---- the crowd: dolls turned from wood, their clothes and skin tinted one by one ---- */
  const body = bodyShape();
  const head = headShape();
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const bodies = new THREE.InstancedMesh(body, wood, GUESTS);
  const heads = new THREE.InstancedMesh(head, wood, GUESTS);
  for (const m of [bodies, heads]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, TAKEN);
    m.boundingSphere = EVERYWHERE.clone();
    deep.add(m);
  }
  const badgeGeo = new THREE.BufferGeometry();
  const bPos = new THREE.Float32BufferAttribute(new Float32Array(GUESTS * 18), 3);
  const bUv = new THREE.Float32BufferAttribute(new Float32Array(GUESTS * 12), 2);
  badgeGeo.setAttribute('position', bPos);
  badgeGeo.setAttribute('uv', bUv);
  const badgeMat = new THREE.MeshBasicMaterial({ map: numbers });
  // a badge is the number's cell the other way round: dark figures on a pale card
  badgeMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 cell = texture2D( map, vMapUv );\ndiffuseColor.rgb = mix( vec3( 0.93, 0.9, 0.82 ), vec3( 0.03, 0.02, 0.05 ), smoothstep( 0.15, 0.7, cell.g ) );');
  };
  const badges = new THREE.Mesh(badgeGeo, badgeMat);
  badgeGeo.boundingSphere = EVERYWHERE.clone();
  deep.add(badges);
  own.push(body, head, wood, badgeGeo, badgeMat, bodies, heads);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const tone = new THREE.Color();
  const setCrowd = (list: Figure[]) => {
    const n = Math.min(GUESTS, list.length);
    let b = 0;
    for (let i = 0; i < n; i++) {
      const f = list[i];
      m4.compose(v.set(f.x, f.y, f.z), q.setFromEuler(e.set(0, f.yaw, f.sway)), sc.setScalar(f.size));
      bodies.setMatrixAt(i, m4);
      heads.setMatrixAt(i, m4);
      bodies.setColorAt(i, tone.set(CLOTHES[f.who % CLOTHES.length]));
      heads.setColorAt(i, tone.set(SKIN[(f.who * 7 + (f.who >> 3)) % SKIN.length]));
      if (!f.badge || f.badge > 40) continue;
      const col = (f.badge - 1) % COLS;
      const row = Math.floor((f.badge - 1) / COLS);
      const corners: P3[] = [[-0.17, 0.62, 0.196], [0.17, 0.62, 0.196], [0.17, 0.83, 0.172], [-0.17, 0.83, 0.172]];
      [0, 1, 2, 0, 2, 3].forEach((j, t) => {
        v.set(...corners[j]).applyMatrix4(m4);
        bPos.setXYZ(b * 6 + t, v.x, v.y, v.z);
        bUv.setXY(b * 6 + t, (col + (j === 1 || j === 2 ? 0.98 : 0.02)) / COLS, 1 - (row + (j > 1 ? 0.03 : 0.97)) / ROWS);
      });
      b++;
    }
    bodies.count = heads.count = n;
    badgeGeo.setDrawRange(0, b * 6);
    for (const a of [bodies.instanceMatrix, heads.instanceMatrix, bodies.instanceColor!, heads.instanceColor!, bPos, bUv]) a.needsUpdate = true;
  };

  /* ---- where people stand ---- */
  const spot = (u: number, out: number, to: THREE.Vector3): number => {
    const s = SHRINK ** (u - 1);
    to.set(-HALF, floorAt(DOOR.at), MOUTH).addScaledVector(ALONG, DOOR.at).addScaledVector(OUT, IN + (LANE - IN) * out);
    to.sub(VP).multiplyScalar(s).add(VP);
    return s;
  };
  const laneFoot = new THREE.Vector3();
  spot(1, 0.5, laneFoot);
  laneFoot.y += 0.7;
  const laneDir = laneFoot.clone().sub(VP);
  const laneLong = laneDir.length();
  laneDir.normalize();
  const local = new THREE.Ray();
  const inv = new THREE.Matrix4();
  const doorAt = (ray: THREE.Ray): number => {
    root.updateWorldMatrix(true, false);
    local.copy(ray).applyMatrix4(inv.copy(root.matrixWorld).invert());
    // the point of the guests' line nearest to the pointer's ray
    const w = local.origin.clone().sub(VP);
    const b = local.direction.dot(laneDir);
    const far = (laneDir.dot(w) - b * local.direction.dot(w)) / (1 - b * b);
    return 1 + Math.log(Math.max(far, 0.02) / laneLong) / Math.log(SHRINK);
  };
  const queue = (j: number, endless: boolean, to: THREE.Vector3): number => {
    if (!endless) {
      to.set(QUEUE.x + (j % 2) * 0.36, 0.03, QUEUE.z + j * 0.3);
      return 1;
    }
    // each one waits a step behind the one before, and is drawn RATIO times as large, about a point at eye height
    const s = QUEUE.ratio ** j;
    const end = QUEUE.z + QUEUE.step / (1 - QUEUE.ratio);
    to.set(QUEUE.x, 1.0 + (0.03 - 1.0) * s, end + (QUEUE.z - end) * s);
    return s;
  };

  /* ---- the console: bell and lever ---- */
  consoleShape(k, signAt, sx);
  const arm: THREE.BufferGeometry[] = [];
  arm.push(tint(place(new THREE.CylinderGeometry(0.019, 0.024, 0.66, 8).toNonIndexed(), 0, 0.33, 0), 0xc9ccd2));
  arm.push(tint(place(new THREE.SphereGeometry(0.075, 14, 10).toNonIndexed(), 0, 0.7, 0), 0xc0392b));
  arm.push(tint(place(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14).rotateZ(Math.PI / 2).toNonIndexed(), 0, 0, 0), 0x3b3f46));
  const armGeo = merge(arm);
  const armMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35 });
  const lever = new THREE.Mesh(armGeo, armMat);
  lever.position.copy(PIVOT);
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10), armMat);
  tint(plunger.geometry, 0xc9ccd2);
  plunger.position.set(BELL.x, BELL.y + 0.15, BELL.z);
  root.add(lever, plunger);
  own.push(armGeo, armMat, plunger.geometry);
  // the lever leans in the plane of the corridor, about an axis that points out of the console
  const setLever = (t: number) => {
    lever.rotation.x = -(LEVER.up + (LEVER.down - LEVER.up) * t);
  };

  /* ---- boxes to take hold of ---- */
  const none = new THREE.MeshBasicMaterial({ visible: false });
  own.push(none);
  const grip = (w: number, h: number, d: number): THREE.Mesh => {
    const g = new THREE.BoxGeometry(w, h, d);
    own.push(g);
    const m = new THREE.Mesh(g, none);
    root.add(m);
    return m;
  };
  const guests = [0, 1, 2, 3].map(() => grip(0.5, 1.4, 0.5));
  const bellGrip = grip(0.26, 0.24, 0.26);
  bellGrip.position.set(BELL.x, BELL.y + 0.1, BELL.z);

  /* ---- at rest: a guest at every door ---- */
  const idle = () => {
    const list: Figure[] = [];
    for (let n = 1; n <= 18; n++) {
      const s = spot(n, 0, v);
      list.push({ x: v.x, y: v.y, z: v.z, size: s, yaw: FACING, who: n, badge: n, sway: 0 });
    }
    setCrowd(list);
    setFree(() => false);
    setSign(false);
    setLever(0);
  };
  idle();
  let press = 0;
  const rig: HilbertRig = {
    root,
    busy: false,
    setCrowd,
    setFree,
    setLever,
    setSign,
    ding: () => (press = 1),
    spot,
    doorAt,
    queue,
    grips: { guests, lever, bell: bellGrip },
    pivot: PIVOT,
    nearView: { position: [6.4, 2.5, -3.0], target: [-1.6, 1.3, -1.7], fov: 58 },
  };
  let wasBusy = false;
  return {
    object: root,
    rig,
    shot: { position: [7.3, 2.75, -3.3], target: [-1.2, 1.5, -4.05], fov: 44 },
    update(dt, _t, view) {
      if (wasBusy && !rig.busy) idle();
      wasBusy = rig.busy;
      // the station's camera stands south of the near wall and looks north through it, also while the student reads
      const looksIn = !!view.fixed && view.camera.position.z > root.position.z + 2.8 && view.camera.matrixWorld.elements[10] > 0.5;
      cut.mesh.visible = !rig.busy && !looksIn;
      // somebody in the lobby who looks towards the front has the corridor behind them
      deep.visible = rig.busy || view.camera.position.x > root.position.x + 3.2 || view.camera.matrixWorld.elements[8] < 0.5;
      press = Math.max(0, press - dt * 5);
      plunger.position.y = BELL.y + 0.15 - 0.022 * smooth(0, 1, press);
    },
    dispose() {
      for (const o of own) o.dispose();
    },
  };
}

/** the way a guest in a doorway looks: straight out of it */
export const FACING = Math.atan2(OUT.x, OUT.z);

const CLOTHES = [0xc0392b, 0x2f7f8f, 0xe0a030, 0x5a7fc0, 0x6f9c5a, 0xd0688a, 0x7d5ba6, 0xd9773a, 0x3f8f72, 0x9a4f3a, 0xbfae7a, 0x4b5f9a];
const SKIN = [0xf0c8a0, 0xd9a273, 0xb87a4b, 0x8a5633, 0xe6b48a, 0x6b4226];

/** a doll's body: a long coat, two arms and two shoes (the coat takes the doll's own colour) */
function bodyShape(): THREE.BufferGeometry {
  const coat = new THREE.LatheGeometry([[0, 0.12], [0.2, 0.12], [0.215, 0.3], [0.165, 0.72], [0.155, 0.92], [0.11, 1.0], [0, 1.01]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const list = [tint(coat.toNonIndexed(), 0xffffff)];
  for (const s of [-1, 1]) {
    list.push(tint(place(new THREE.CylinderGeometry(0.045, 0.05, 0.42, 6).toNonIndexed(), s * 0.2, 0.74, 0.02, 0, 0, s * 0.16), 0xe4e4e4));
    list.push(tint(place(new THREE.BoxGeometry(0.11, 0.13, 0.2).toNonIndexed(), s * 0.085, 0.065, 0.03), 0x3a3a3a));
  }
  return bare(merge(list));
}
/** its head, with a cap of hair, two hands and two eyes (the skin takes the tint, the hair darkens it) */
function headShape(): THREE.BufferGeometry {
  const list = [tint(place(new THREE.SphereGeometry(0.17, 12, 9).toNonIndexed(), 0, 1.18, 0), 0xffffff)];
  list.push(tint(place(new THREE.SphereGeometry(0.182, 12, 6, 0, TAU, 0, Math.PI * 0.52).toNonIndexed(), 0, 1.195, -0.012, -0.42), 0x3d302a));
  for (const s of [-1, 1]) {
    list.push(tint(place(new THREE.SphereGeometry(0.05, 6, 5).toNonIndexed(), s * 0.236, 0.51, 0.02), 0xffffff));
    list.push(tint(place(new THREE.SphereGeometry(0.02, 5, 4).toNonIndexed(), s * 0.062, 1.19, 0.158), 0x141010));
  }
  return bare(merge(list));
}
const bare = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.deleteAttribute('uv');

/* ------------------------------------------------------------------ what stands still */

/** The corridor. What stands between the camera of the station and the door wall goes into one mesh of its own, which can be left out. */
function corridor(k: ExhibitKit, root: THREE.Group): { mesh: THREE.Object3D; own: { dispose(): void }[] } {
  const lime = plaster();
  const near = new Batch('hotel-corridor-near', lime, { uvScale: 2.6, cast: false });
  const glow: THREE.BufferGeometry[] = [];
  const UP = new THREE.Vector3(0, 1, 0);
  const DOWN = new THREE.Vector3(0, -1, 0);
  const SOUTH = OUT.clone();
  const NORTH = new THREE.Vector3(-OUT.x, 0, OUT.z);
  const D = DOOR;
  const [d0, d1] = [D.at - D.half, D.at + D.half];
  const doorFoot = floorAt(d0) - 0.02;
  const doorHead = floorAt(D.at) + D.high;
  const DADO = 1.0;

  /* one stretch, as it is at the mouth */
  const plain = new Quads();
  const door = new Quads();
  const dado = new Quads();
  const trim = new Quads();
  const gold = new Quads();
  const warm = new Quads();
  const lamps = new Quads();
  for (const [a0, a1] of [[0, d0], [d1, BAY]] as const) {
    panel(plain, onWall, a0, a1, floorAt, ceilingAt, 0, SOUTH);
    // (a finger's breadth past the end, so that no light shows between one stretch and the next)
    const a2 = a1 === BAY ? BAY + 0.02 : a1;
    panel(dado, onWall, a0, a2, floorAt, level(DADO), 0.02, SOUTH);
    panel(trim, onWall, a0, a2, level(DADO), level(DADO + 0.07), 0.035, SOUTH);
  }
  panel(plain, onWall, d0, d1, () => doorHead, ceilingAt, 0, SOUTH);
  // the doorway: warm light at the back of it, its two sides, and a frame
  panel(warm, onWall, d0, d1, () => doorFoot, () => doorHead, -D.deep, SOUTH);
  door.add([onWall(d0, doorFoot, 0), onWall(d0, doorFoot, -D.deep), onWall(d0, doorHead, -D.deep), onWall(d0, doorHead, 0)], ALONG);
  door.add([onWall(d1, doorFoot, 0), onWall(d1, doorFoot, -D.deep), onWall(d1, doorHead, -D.deep), onWall(d1, doorHead, 0)], ALONG.clone().negate());
  door.add([onWall(d0, doorHead, 0), onWall(d1, doorHead, 0), onWall(d1, doorHead, -D.deep), onWall(d0, doorHead, -D.deep)], DOWN);
  slab(door, onWall, d0 - 0.09, d0, doorFoot, doorHead + 0.09, 0, 0.05);
  slab(door, onWall, d1, d1 + 0.09, doorFoot, doorHead + 0.09, 0, 0.05);
  slab(door, onWall, d0, d1, doorHead, doorHead + 0.09, 0, 0.05);
  slab(gold, onWall, D.at - 0.38, D.at + 0.38, 2.32 + floorAt(D.at), 2.81 + floorAt(D.at), 0, 0.075);
  // a lamp on the wall between this door and the next, and a beam over it
  slab(lamps, onWall, BAY - 0.07, BAY + 0.07, 1.86 + floorAt(BAY), 2.1 + floorAt(BAY), 0.03, 0.16);
  const line = (q: Quads, w: Where, facing: THREE.Vector3) => panel(q, w, 0, BAY, level(CEILING - 0.12), ceilingAt, 0.05, facing);
  line(trim, onWall, SOUTH);
  /* the floor: a carpet between two strips of boards, in stripes that keep their width */
  const boards = new Quads();
  const carpet = new Quads();
  const edge = new Quads();
  const across1 = (q: Quads, x0: number, x1: number, y: number) => {
    // straight across the corridor from share x0 to share x1 of its half width
    const p = (share: number, a: number) => {
      const v = onWall(a, floorAt(a) + y, 0);
      v.x *= -share;
      return v;
    };
    q.add([p(x0, 0), p(x1, 0), p(x1, BAY), p(x0, BAY)], UP);
  };
  across1(boards, -1, 1, 0);
  across1(carpet, -0.5, 0.5, 0.012);
  for (const s of [-1, 1]) across1(edge, s * 0.46 - 0.012, s * 0.46 + 0.012, 0.02);
  /* the near side: the wall across from the doors, with panels and lamps, and the ceiling */
  const farWall = new Quads();
  const farDado = new Quads();
  const farTrim = new Quads();
  panel(farWall, across, 0, BAY, floorAt, ceilingAt, 0, NORTH);
  panel(farDado, across, 0, BAY + 0.02, floorAt, level(DADO), 0.02, NORTH);
  panel(farTrim, across, 0, BAY + 0.02, level(DADO), level(DADO + 0.07), 0.035, NORTH);
  line(farTrim, across, NORTH);
  panel(farTrim, across, 0.18, BAY - 0.18, level(1.39), level(2.86), 0.025, NORTH);
  panel(farDado, across, 0.24, BAY - 0.24, level(1.45), level(2.8), 0.03, NORTH);
  const ceil = new Quads();
  const beam = new Quads();
  const top = (a: number, side: 1 | -1, drop: number) => {
    const v = onWall(a, ceilingAt(a) - drop, 0);
    v.x *= -side;
    return v;
  };
  ceil.add([top(0, -1, 0), top(0, 1, 0), top(BAY, 1, 0), top(BAY, -1, 0)], DOWN);
  beam.block([top(0, -1, 0.16), top(0, 1, 0.16), top(0, 1, 0), top(0, -1, 0), top(0.16, -1, 0.16), top(0.16, 1, 0.16), top(0.16, 1, 0), top(0.16, -1, 0)]);

  for (let n = 1; n <= DOORS; n++) {
    const s = SHRINK ** (n - 1);
    const { paint, timber } = k;
    paint.add(plain.at(s), CREAM);
    paint.add(dado.at(s), PLUM);
    paint.add(trim.at(s), WHITE);
    paint.add(door.at(s), 0x4a3160);
    timber.add(boards.at(s), n % 2 ? 0x8a5a38 : 0x7a4c2e);
    paint.add(carpet.at(s), n % 2 ? 0x6f4b8b : 0x5a3a74);
    paint.add(edge.at(s), GOLD);
    glow.push(tint(warm.at(s), 0xffc477), tint(lamps.at(s), 0xfff0cf));
    near.add(farWall.at(s), CREAM);
    near.add(farDado.at(s), PLUM);
    near.add(farTrim.at(s), WHITE);
    near.add(ceil.at(s), WHITE);
    if (n < 24) {
      k.steel.add(gold.at(s), GOLD);
      near.add(beam.at(s), WHITE);
    }
  }
  // the light at the far point
  glow.push(tint(bare(place(new THREE.SphereGeometry(0.05, 10, 8).toNonIndexed(), VP.x, VP.y, VP.z)).deleteAttribute('normal'), 0xfff4dc));
  const glowGeo = merge(glow.map((g) => g.deleteAttribute('normal')));
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  root.add(glowMesh);

  /* the mouth: a sill in the wall's thickness, and the two narrow returns to the first door and the wall across */
  k.slabs.add(place(new THREE.PlaneGeometry(4.8, -MOUTH + 0.02).rotateX(-Math.PI / 2), 0, 0.031, MOUTH / 2), 0xc9bfb0);
  k.paint.box(2.4 - HALF, CEILING, 0.04, -(2.4 + HALF) / 2, CEILING / 2, MOUTH - 0.0, CREAM);
  near.box(2.4 - HALF, CEILING, 0.04, (2.4 + HALF) / 2, CEILING / 2, MOUTH - 0.0, CREAM);
  /* behind the door wall, where the station's camera can see over it: a dark blind */
  k.paint.box(0.04, 4.6, 10.9, -2.46, 2.3, -5.75, 0x2c1f3a);
  /* the wall between the corridor and the mattress room, seen from the mattress room */
  near.box(0.24, 4.6, 10.9, 2.68, 2.3, -5.75, CREAM);
  near.box(0.03, 1.02, 10.9, 2.815, 0.51, -5.75, 0x44618a);
  near.box(0.06, 0.07, 10.9, 2.83, 1.02, -5.75, WHITE);
  near.box(0.055, 0.16, 10.9, 2.827, 0.08, -5.75, WHITE);
  const mesh = near.build()!;
  root.add(mesh);

  /* ---- what is solid ---- */
  const c = k.colliders;
  /** the student can walk in this far; from here on the doors are too small for anyone */
  const stop = VP.z + RUN * 0.47;
  const deep = MOUTH - stop;
  const slope = Math.atan2(VP.y, RUN);
  c.push(place(new THREE.BoxGeometry(5, 0.2, deep / Math.cos(slope) + 0.3), 0, (deep / 2) * Math.tan(slope) - 0.1 / Math.cos(slope), (MOUTH + stop) / 2, slope));
  c.push(boxCollider(0, 1.6, stop - 0.15, 4, 3.2, 0.3));
  const wall = Math.atan2(HALF, RUN);
  for (const s of [-1, 1]) c.push(boxCollider(s * (HALF * 0.735 + 0.1), 2.2, (MOUTH + stop) / 2, 0.2, 4.6, deep / Math.cos(wall) + 0.2, s * wall));
  const fall = Math.atan2(CEILING - VP.y, RUN);
  c.push(place(new THREE.BoxGeometry(5, 0.2, deep / Math.cos(fall) + 0.2), 0, CEILING - (deep / 2) * Math.tan(fall) + 0.1, (MOUTH + stop) / 2, -fall));
  c.push(boxCollider(2.68, 2.3, -5.75, 0.24, 4.6, 10.9));
  c.push(boxCollider(CONSOLE.x, 0.7, CONSOLE.z, CONSOLE.d + 0.1, 1.4, CONSOLE.w + 0.1));
  return { mesh, own: [lime.map!, lime.normalMap!, lime, mesh.geometry, glowGeo, glowMat] };
}

/** The console at the corridor's mouth: a cabinet with a brass bell on it, a dial for the lever, and a post for the sign. */
function consoleShape(k: ExhibitKit, sign: THREE.Vector3, along: THREE.Vector3): void {
  const C = CONSOLE;
  k.timber.box(C.d, C.h - 0.05, C.w, C.x, (C.h - 0.05) / 2, C.z, 0x7a4a2c, 0, 'turn');
  k.timber.box(C.d + 0.07, 0.05, C.w + 0.07, C.x, C.h - 0.025, C.z, 0x5a3322, 0, 'turn');
  // the dial the lever moves over, on the side that faces the corridor
  const face = C.x + C.d / 2;
  k.paint.add(place(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 28).rotateZ(Math.PI / 2), face + 0.01, PIVOT.y, PIVOT.z), PLUM);
  k.steel.add(place(new THREE.TorusGeometry(0.27, 0.013, 6, 32).rotateY(Math.PI / 2), face + 0.02, PIVOT.y, PIVOT.z), GOLD);
  // the bell
  k.steel.add(place(new THREE.CylinderGeometry(0.105, 0.115, 0.03, 20), BELL.x, BELL.y + 0.015, BELL.z), 0x3b3f46);
  k.steel.add(place(new THREE.SphereGeometry(0.095, 20, 8, 0, TAU, 0, Math.PI / 2), BELL.x, BELL.y + 0.035, BELL.z), GOLD);
  // the sign: a dark box on a post
  k.steel.cyl(0.016, 0.02, sign.y - C.h, sign.x, C.h, sign.z, GOLD, 8);
  const ry = Math.atan2(-along.z, along.x);
  k.paint.add(place(new THREE.BoxGeometry(1.08, 0.4, 0.07), sign.x, sign.y, sign.z, 0, ry, 0), 0x2c1f3a);
}
