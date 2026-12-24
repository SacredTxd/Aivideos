// The mini helicopter: a small cabin with a glass nose, an open door on the south side, a tail and two rotors. It stands
// on the pad until the skydive or the drag station takes it up. Whoever flies it moves `object`, and gives it back with
// `home()`.
//
// Its own space: the origin is on the ground under the middle of the cabin, the nose points to -x and the open door is
// on the +z side, where the visitor stands.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { damp, TAU } from '../../core/math';
import { canvasTex } from '../../core/textures';
import { Batch } from '../campus/base/kit';
import type { HallCtx } from '../hall';
import { NIGHT } from '../night';
import { HELI } from './layout';

type P3 = [number, number, number];

export const LIVERY = { white: 0xf3f1ea, blue: 0x2b6fd1, navy: 0x17305e, yellow: 0xf2b21b, red: 0xd8392b, dark: 0x23272e, grey: 0x7d858f, seat: 0x3a4250 };

/** the cabin's floor, and the opening in its side */
export const FLOOR = 0.52;
const DOOR = { x0: -0.55, x1: 0.8, y0: 0.55, y1: 1.92 };
const HUB = { x: 0.1, y: 2.72 };
const BLADE = 4.3;

/** The cabin's cross-sections from the nose to the tail: where, the height of the middle, half the height, half the width. */
const RIBS: [number, number, number, number][] = [
  [-1.95, 0.96, 0.02, 0.02],
  [-1.88, 0.97, 0.2, 0.2],
  [-1.68, 1.02, 0.4, 0.42],
  [-1.36, 1.12, 0.59, 0.62],
  [-1.0, 1.21, 0.73, 0.79],
  [DOOR.x0 - 0.05, 1.27, 0.82, 0.88],
  [DOOR.x0, 1.27, 0.82, 0.885],
  [DOOR.x1, 1.27, 0.82, 0.885],
  [DOOR.x1 + 0.05, 1.27, 0.82, 0.88],
  [1.2, 1.34, 0.73, 0.78],
  [1.6, 1.47, 0.52, 0.52],
  [2.0, 1.58, 0.32, 0.28],
  [2.3, 1.62, 0.21, 0.18],
];

/** A smooth skin over the ribs. `keep` says of each patch (by its middle) which surface it belongs to, or null for a hole. */
function loft(sort: (x: number, y: number, z: number) => string | null, inside: boolean, out: Map<string, number[]>): void {
  const around = 40;
  const at = (rib: (typeof RIBS)[number], j: number): P3 => {
    const a = (j / around) * TAU;
    // a rounded box rather than an ellipse, so the sides are nearly flat where the door is
    const e = 2 / 2.7;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const k = inside ? 0.94 : 1;
    return [rib[0], rib[1] + rib[2] * k * Math.sign(s) * Math.pow(Math.abs(s), e), rib[3] * k * Math.sign(c) * Math.pow(Math.abs(c), e)];
  };
  for (let i = 0; i + 1 < RIBS.length; i++)
    for (let j = 0; j < around; j++) {
      const [a, b, c, d] = [at(RIBS[i], j), at(RIBS[i + 1], j), at(RIBS[i + 1], j + 1), at(RIBS[i], j + 1)];
      const kind = sort((a[0] + b[0]) / 2, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4);
      if (!kind) continue;
      let list = out.get(kind);
      if (!list) out.set(kind, (list = []));
      if (inside) list.push(...a, ...c, ...b, ...a, ...d, ...c);
      else list.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
}

function geometry(points: number[], smoothed = true): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  if (!smoothed) return g;
  // one normal for all the corners that share a point: the skin reads as curved
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const sums = new Map<string, THREE.Vector3>();
  const key = (i: number): string => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    let s = sums.get(k);
    if (!s) sums.set(k, (s = new THREE.Vector3()));
    s.add(new THREE.Vector3().fromBufferAttribute(n, i));
  }
  for (let i = 0; i < p.count; i++) {
    const s = sums.get(key(i))!;
    const l = s.length() || 1;
    n.setXYZ(i, s.x / l, s.y / l, s.z / l);
  }
  return g;
}

export interface Heli {
  /** moved and tilted by whoever flies it; see `home` */
  readonly object: THREE.Group;
  /** the place at the open door: the student sits on the edge of the floor and their feet rest on the skid */
  readonly seat: THREE.Object3D;
  /** the take-off lever beside that place, and the part of it to take hold of */
  readonly lever: THREE.Object3D;
  readonly grip: THREE.Object3D;
  /** 0 = down, 1 = pulled up */
  setLever(k: number): void;
  /** the light at the door: red until it is time to jump */
  setGreen(on: boolean): void;
  /** how fast the rotors turn: 0 still, 1 in flight */
  spin: number;
  /** true while somebody flies it: the field leaves it alone */
  flying: boolean;
  /** where it stands on the pad */
  readonly home0: THREE.Vector3;
  /** back on the pad, rotors stopped */
  home(): void;
  update(dt: number, reducedMotion: boolean): void;
  dispose(): void;
}

export function buildHeli(h: HallCtx): Heli {
  const object = new THREE.Group();
  object.name = 'heli';
  const paint = new Batch('heli-paint', h.mats.paint, { uvScale: 2.6 });
  const steel = new Batch('heli-steel', h.mats.steel, { uvScale: 2 });
  const glass = new Batch('heli-glass', h.mats.glass, { cast: false });
  const lamp = new Batch('heli-lamp', h.mats.lamp, { cast: false });

  /* ---- the cabin's skin ---- */
  const skins = new Map<string, number[]>();
  const nose = -0.72;
  loft((x, y, z) => {
    if (x > DOOR.x0 && x < DOOR.x1 && y > DOOR.y0 && y < DOOR.y1 && z > 0) return null;
    if (x < nose && y > 0.92 && x > -1.9) return 'glass';
    // a window behind the closed side's front half
    if (z < 0 && x > DOOR.x0 && x < DOOR.x1 && y > 1.15 && y < 1.85) return 'glass';
    return y < 0.86 ? 'blue' : 'white';
  }, false, skins);
  loft((x, y, z) => {
    if (x > DOOR.x0 && x < DOOR.x1 && y > DOOR.y0 && y < DOOR.y1 && z > 0) return null;
    if (x < nose && y > 0.92) return null;
    if (z < 0 && x > DOOR.x0 && x < DOOR.x1 && y > 1.15 && y < 1.85) return null;
    return x > 1.7 ? null : 'lining';
  }, true, skins);
  paint.add(geometry(skins.get('white')!), LIVERY.white);
  paint.add(geometry(skins.get('blue')!), LIVERY.blue);
  paint.add(geometry(skins.get('lining')!), 0x9aa3ad);
  glass.add(geometry(skins.get('glass')!), 0xbfe0ee);
  // the frame of the door and of the glass nose
  const rim = (a: P3, b: P3, t = 0.055, c = LIVERY.navy): void => void paint.beam(a, b, t, c);
  const [x0, x1, y0, y1] = [DOOR.x0, DOOR.x1, FLOOR, DOOR.y1 + 0.02];
  rim([x0, y0, 0.875], [x0, 1.45, 0.885]);
  rim([x0, 1.45, 0.885], [x0, y1, 0.66]);
  rim([x1, y0, 0.875], [x1, 1.45, 0.885]);
  rim([x1, 1.45, 0.885], [x1, y1, 0.66]);
  rim([x0, y1, 0.66], [x1, y1, 0.66]);
  rim([x0, y0, 0.875], [x1, y0, 0.875], 0.07, LIVERY.yellow);
  // a yellow line along the sides, and the tail's stripes
  for (const s of [-1, 1]) paint.box(0.74, 0.05, 0.012, 1.18, 0.98, s * 0.79, LIVERY.yellow, s * 0.13);
  // the floor and the back wall
  paint.box(2.0, 0.05, 1.56, 0.12, FLOOR - 0.025, 0, 0x4a525c);
  paint.box(0.05, 1.35, 1.4, DOOR.x1 + 0.12, 1.18, 0, 0x838d98);

  /* ---- the pilot in the glass nose, seen from behind and from the side: a figure in a flying suit and a white helmet ---- */
  const seatAt = (x: number, z: number): void => {
    paint.box(0.46, 0.1, 0.46, x, FLOOR + 0.3, z, LIVERY.seat);
    paint.add(place(new THREE.BoxGeometry(0.1, 0.72, 0.44), x + 0.24, FLOOR + 0.66, z, 0, 0, -0.14), LIVERY.seat);
  };
  seatAt(-0.86, -0.3);
  const suit = 0x3d5a80;
  const p = { x: -0.88, z: -0.3 };
  paint.add(place(new THREE.CapsuleGeometry(0.17, 0.34, 4, 10), p.x + 0.04, FLOOR + 0.68, p.z, 0, 0, -0.08), suit);
  for (const s of [-1, 1]) {
    paint.beam([p.x + 0.02, FLOOR + 0.42, p.z + s * 0.1], [p.x - 0.42, FLOOR + 0.42, p.z + s * 0.11], 0.13, suit);
    paint.beam([p.x - 0.42, FLOOR + 0.42, p.z + s * 0.11], [p.x - 0.52, FLOOR + 0.06, p.z + s * 0.11], 0.11, suit);
    paint.beam([p.x + 0.03, FLOOR + 0.86, p.z + s * 0.19], [p.x - 0.2, FLOOR + 0.62, p.z + s * 0.22], 0.085, suit);
    paint.beam([p.x - 0.2, FLOOR + 0.62, p.z + s * 0.22], [p.x - 0.42, FLOOR + 0.66, p.z + s * 0.1], 0.075, suit);
  }
  paint.add(place(new THREE.SphereGeometry(0.1, 12, 10), p.x - 0.02, FLOOR + 1.0, p.z), 0xb07a55);
  paint.add(place(new THREE.SphereGeometry(0.155, 16, 12, 0, TAU, 0, 1.9), p.x + 0.0, FLOOR + 1.04, p.z, 0, 0, -0.25), 0xf4f4f0);
  paint.add(place(new THREE.SphereGeometry(0.158, 14, 6, Math.PI / 2 + 1.0, 1.15, 1.1, 0.55), p.x - 0.004, FLOOR + 1.04, p.z, 0, -Math.PI / 2 - 1.57, 0), 0x20262e);
  // the stick between the knees and the panel of dials
  steel.beam([p.x - 0.36, FLOOR, p.z], [p.x - 0.42, FLOOR + 0.62, p.z], 0.03, LIVERY.dark);
  paint.add(place(new THREE.BoxGeometry(0.16, 0.36, 1.0), -1.46, 0.98, 0, 0, 0, 0.35), LIVERY.dark);
  for (const [z, y] of [[-0.3, 1.04], [-0.12, 1.04], [0.06, 1.04], [-0.21, 0.9], [-0.03, 0.9]]) paint.add(place(new THREE.CylinderGeometry(0.066, 0.066, 0.02, 14), -1.385 + (1.04 - y) * 0.35, y, z, 0, 0, Math.PI / 2 + 0.35), 0xeceff2);

  /* ---- tail ---- */
  steel.add(place(new THREE.CylinderGeometry(0.085, 0.2, 3.5, 14), 3.95, 1.74, 0, 0, 0, -Math.PI / 2 + 0.07), LIVERY.white);
  paint.add(place(new THREE.CylinderGeometry(0.165, 0.18, 0.4, 14, 1, true), 2.9, 1.668, 0, 0, 0, -Math.PI / 2 + 0.07), LIVERY.blue);
  paint.add(place(new THREE.CylinderGeometry(0.15, 0.158, 0.16, 14, 1, true), 3.3, 1.697, 0, 0, 0, -Math.PI / 2 + 0.07), LIVERY.yellow);
  // fins: one up, one down, and a small wing
  const fin = (corners: [number, number][], thick: number, colour: number, lay = false): void => {
    const s = new THREE.Shape();
    corners.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
    if (lay) g.rotateX(-Math.PI / 2).translate(0, 1.76, 0);
    paint.add(g, colour);
  };
  fin([[5.1, 1.86], [5.72, 2.74], [6.05, 2.74], [5.78, 1.86]], 0.05, LIVERY.blue);
  fin([[5.2, 1.78], [5.5, 1.1], [5.78, 1.1], [5.72, 1.78]], 0.045, LIVERY.navy);
  fin([[4.55, -0.72], [4.95, -0.72], [5.0, 0.72], [4.55, 0.72]], 0.035, LIVERY.white, true);

  /* ---- engine housing, mast ---- */
  paint.add(place(new THREE.CapsuleGeometry(0.3, 0.95, 4, 14), 0.55, 2.1, 0, 0, 0, Math.PI / 2, [0.62, 1, 1]), LIVERY.navy);
  steel.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 10), 1.28, 2.1, -0.18, 0, 0, Math.PI / 2 - 0.2), 0x5c636b);
  steel.cyl(0.055, 0.07, 0.62, HUB.x, 2.1, 0, LIVERY.grey, 10);

  /* ---- skids ---- */
  for (const s of [-1, 1]) {
    const z = s * 1.02;
    steel.add(place(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 10), 0.05, 0.075, z, 0, 0, Math.PI / 2), LIVERY.dark);
    steel.beam([-1.4, 0.075, z], [-1.68, 0.26, z], 0.08, LIVERY.dark);
    for (const x of [-0.75, 0.95]) steel.beam([x, 0.1, z], [x, 0.56, s * 0.5], 0.06, LIVERY.grey);
    // a flat step on the door's side
    if (s > 0) steel.box(1.2, 0.03, 0.2, 0.12, 0.125, z + 0.02, 0x4f565f);
  }

  /* ---- lights: red to port, green to starboard, white at the tail ---- */
  lamp.add(place(new THREE.SphereGeometry(0.05, 8, 6), -0.62, 0.74, 0.88), 0xff5a4a);
  lamp.add(place(new THREE.SphereGeometry(0.05, 8, 6), -0.62, 0.74, -0.88), 0x58e07a);
  lamp.add(place(new THREE.SphereGeometry(0.04, 8, 6), 6.06, 2.74, 0), 0xffffff);

  // the box that the take-off lever stands in
  steel.box(0.16, 0.08, 0.2, -0.05, FLOOR + 0.03, 0.7, 0x343a42);

  for (const b of [paint, steel, glass, lamp]) {
    const mesh = b.build();
    if (mesh) object.add(mesh);
  }

  /* ---- moving parts ---- */
  const metal = new THREE.MeshStandardMaterial({ color: 0x343a42, roughness: 0.5, metalness: 0.4 });
  const rotor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 });
  const solid = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
    g.deleteAttribute('uv');
    return tint(g.toNonIndexed(), colour);
  };
  const blades = new THREE.Group();
  blades.position.set(HUB.x, HUB.y, 0);
  const turned = (i: number): number => (i / 3) * TAU + 0.5;
  const wings = new THREE.Mesh(
    merge([
      solid(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 12), 0x343a42),
      ...[0, 1, 2].flatMap((i) => [
        solid(new THREE.BoxGeometry(BLADE - 0.25, 0.028, 0.2).translate(BLADE / 2 + 0.12, 0, 0).rotateY(turned(i)), 0x343a42),
        solid(new THREE.BoxGeometry(0.28, 0.03, 0.205).translate(BLADE - 0.14, 0, 0).rotateY(turned(i)), LIVERY.yellow),
      ]),
    ]),
    rotor,
  );
  wings.castShadow = true;
  blades.add(wings);
  const tail = new THREE.Group();
  tail.position.set(5.62, 1.95, 0.14);
  tail.add(new THREE.Mesh(merge([solid(new THREE.BoxGeometry(1.2, 0.09, 0.02), 0x343a42), solid(new THREE.BoxGeometry(0.09, 1.2, 0.02), 0x343a42)]), rotor));
  // turning fast, the blades are a faint disc
  const blur = canvasTex(256, 256, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, w * 0.05, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(60,66,74,0.5)');
    g.addColorStop(0.86, 'rgba(70,76,84,0.26)');
    g.addColorStop(0.9, 'rgba(240,190,60,0.4)');
    g.addColorStop(0.985, 'rgba(240,190,60,0.3)');
    g.addColorStop(1, 'rgba(240,190,60,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2, 0, TAU);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 3; i++) {
      const s = c.createConicGradient((i / 3) * TAU, w / 2, w / 2);
      s.addColorStop(0, 'rgba(0,0,0,0.55)');
      s.addColorStop(0.2, 'rgba(0,0,0,0)');
      s.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = s;
      c.fillRect(0, 0, w, w);
    }
  });
  const discMat = new THREE.MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(BLADE, 48).rotateX(-Math.PI / 2), discMat);
  disc.position.set(HUB.x, HUB.y + 0.02, 0);
  const tailDisc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), discMat);
  tailDisc.position.copy(tail.position);
  object.add(blades, tail, disc, tailDisc);

  /* ---- the lever: a hand lever beside the place at the door ---- */
  const lever = new THREE.Group();
  lever.position.set(-0.05, FLOOR + 0.04, 0.7);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.5, 8).translate(0, 0.25, 0), metal);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.15, 4, 10).translate(0, 0.53, 0), new THREE.MeshStandardMaterial({ color: LIVERY.red, roughness: 0.45, emissive: 0x5a0f08, emissiveIntensity: 0.6 }));
  lever.add(rod, grip);
  object.add(lever);

  /* ---- the light by the door ---- */
  const doorLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4a3a, toneMapped: false }));
  doorLamp.position.set(DOOR.x1 - 0.09, DOOR.y1 - 0.12, 0.72);
  object.add(doorLamp);

  const seat = new THREE.Object3D();
  seat.position.set(0.36, FLOOR - 0.385, 0.6);
  object.add(seat);

  let turn = 0;
  let shown = 0;
  const heli: Heli = {
    object,
    seat,
    lever,
    grip,
    spin: 0,
    flying: false,
    home0: new THREE.Vector3(HELI.x, 0, HELI.z),
    setLever(k) {
      // down it lies along the floor towards the nose, pulled up it stands nearly upright
      lever.rotation.z = 1.25 - 1.05 * k;
    },
    setGreen(on) {
      (doorLamp.material as THREE.MeshBasicMaterial).color.setHex(on ? 0x46e06a : 0xff4a3a);
    },
    home() {
      heli.flying = false;
      heli.spin = 0;
      object.position.copy(heli.home0);
      object.rotation.set(0, 0, 0);
      heli.setLever(0);
      heli.setGreen(false);
    },
    update(dt, reducedMotion) {
      shown += (heli.spin - shown) * damp(1.6, dt);
      if (heli.spin === 0 && shown < 0.004) shown = 0;
      turn += dt * shown * (reducedMotion ? 7 : 26);
      blades.rotation.y = turn;
      tail.rotation.z = turn * 2.3;
      const fast = THREE.MathUtils.smoothstep(shown, 0.35, 0.9);
      discMat.opacity = fast;
      // the painted tips do not shine in the dark
      discMat.color.setScalar(1 - 0.72 * NIGHT.value);
      disc.visible = tailDisc.visible = fast > 0.01;
      // the blades themselves fade out of sight as they become a blur
      blades.visible = tail.visible = fast < 0.96;
      disc.rotation.y = turn * 0.13;
    },
    dispose() {
      blur.dispose();
    },
  };
  heli.home();
  return heli;
}
