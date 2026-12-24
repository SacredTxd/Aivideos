// The seat and the two sandbags that let the student be one of the loads on the seesaw (SeesawRide in core/types.ts).
// They are built when the station's experiment starts and thrown away when it ends, so the playground carries
// nothing extra the rest of the time. The weight printed on the bags comes from the station data.
import * as THREE from 'three';
import { merge, place as put, roundedBox, tint } from '../../../core/geo';
import { fitText } from '../../../core/lettering';
import { clamp, rng } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import type { SeesawRide, SeesawRig } from '../../../core/types';
import { SEESAW_RIDE } from '../../../stations/data/campus';
import { weight } from '../../../stations/physics';

export interface RideHome {
  root: THREE.Object3D;
  beam: THREE.Object3D;
  crates: SeesawRig['crates'];
  /** height of the beam's top above the pivot, its depth, and its usable length each side */
  top: number;
  depth: number;
  usable: number;
}

/** Height of the seat's top above the beam's. A character's seat is 0.40 m above the origin it is given (Host.player.seat). */
const SEAT_TOP = 0.09;
const SEATED = 0.4;
/** where a character sitting astride has their feet: metres ahead of the seat's middle and to each side (see `astride` in the avatar) */
const FOOT = { ahead: 0.335, side: 0.262 };
/** the hands rest here: metres ahead of the seat's middle and above its top */
const HANDS = { ahead: 0.42, up: 0.2 };
/** one sandbag lying flat: length along the beam, height, depth */
const BAG = { w: 0.56, h: 0.16, d: 0.36 };
const TRAY = 0.02;
/** on the ground in front of the beam: x and z in the seesaw's own space */
const WAIT = { chair: [-0.8, 1.15], bags: [1.25, 1.05] } as const;
/** where the crates stand while the student has the beam: past its ends, out of the way */
const ASIDE = { heavy: [-3.15, -0.5, 0.2], light: [3.1, -0.5, -0.25] } as const;
const GROUND = 0.026;

const STEEL = 0x2f353c;
const PAD = 0xe3a51f;
const FONT = '"Bricolage Grotesque", "Atkinson Hyperlegible Next", "Arial Narrow", system-ui, sans-serif';

/** The seat, standing on the beam's top at y = 0 and facing +x, the way to the pivot. */
function chairGeometry(depth: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number) => void parts.push(tint(g, colour));
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number, rz = 0) => add(put(new THREE.BoxGeometry(w, h, d), x, y, z, 0, 0, rz), colour);
  const half = depth / 2;
  // a sliding plate with lips that hold it on the beam, as under the crates, and a rail forward to the handle
  box(0.4, 0.02, depth + 0.07, 0, 0.01, 0, STEEL);
  box(HANDS.ahead, 0.02, 0.07, HANDS.ahead / 2, 0.01, 0, STEEL);
  for (const s of [-1, 1]) {
    box(0.28, 0.05, 0.012, 0, -0.015, s * (half + 0.008), STEEL);
    // a white pointer over the scale, under the middle of the seat
    box(0.05, 0.05, 0.008, 0, -0.045, s * (half + 0.019), 0xf4f1e6, Math.PI / 4);
  }
  // the pad, narrower in front where the legs part, and a low back
  add(put(roundedBox(0.3, SEAT_TOP - 0.02, 0.3, 0.03, 3), -0.03, (SEAT_TOP + 0.02) / 2, 0), PAD);
  add(put(roundedBox(0.14, SEAT_TOP - 0.03, 0.15, 0.028, 3), 0.16, (SEAT_TOP + 0.01) / 2, 0), PAD);
  add(put(roundedBox(0.05, 0.17, 0.28, 0.024, 3), -0.185, 0.1, 0, 0, 0, 0.14), PAD);
  // the handle
  const bar = SEAT_TOP + HANDS.up;
  add(put(new THREE.CylinderGeometry(0.016, 0.02, bar, 10), HANDS.ahead, bar / 2, 0), STEEL);
  add(put(new THREE.CylinderGeometry(0.013, 0.013, 0.46, 10), HANDS.ahead, bar, 0, Math.PI / 2), 0xb9c0c6);
  for (const s of [-1, 1]) add(put(new THREE.CylinderGeometry(0.019, 0.019, 0.1, 10), HANDS.ahead, bar, s * 0.19, Math.PI / 2), 0x1d2024);
  // footrests: the rider's feet never touch the ground, so the beam carries all of their weight
  const sole = SEAT_TOP - SEATED;
  const from = { x: 0.13, y: 0.01 };
  const to = { x: FOOT.ahead, y: sole - 0.012 };
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const lean = Math.atan2(to.y - from.y, to.x - from.x);
  const side = FOOT.side - 0.045;
  box(0.05, 0.02, side * 2 + 0.014, from.x, from.y, 0, STEEL);
  for (const s of [-1, 1]) {
    box(len, 0.03, 0.012, (from.x + to.x) / 2, (from.y + to.y) / 2, s * side, STEEL, lean);
    box(0.17, 0.016, 0.115, FOOT.ahead + 0.035, sole - 0.012, s * (FOOT.side + 0.005), PAD);
  }
  const g = merge(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** Woven cloth with the weight printed on it: the front of the bag on the top half, plain cloth below. */
function bagTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  return canvasTex(W, H, (c) => {
    const r = rng(2504);
    c.fillStyle = '#d8ccad';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${r() < 0.55 ? '86,66,38' : '255,250,232'},${0.05 + r() * 0.1})`;
      if (r() < 0.6) c.fillRect(r() * W, r() * H, 10 + r() * 46, 1);
      else c.fillRect(r() * W, r() * H, 1, 6 + r() * 26);
    }
    // the print stands left of the middle, where the station's arrow does not cover it
    c.fillStyle = '#1f4c6c';
    c.fillRect(W * 0.6, 26, W * 0.045, 76);
    c.fillRect(W * 0.67, 26, W * 0.018, 76);
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `800 84px ${FONT}`;
    fitText(c, `${weight(SEESAW_RIDE.bagKg)} N`, W * 0.13, 66, W * 0.4);
  });
}

/** A filled bag lying flat on y = 0: full in the middle, flat towards its sewn ends. */
function bagGeometry(): THREE.BufferGeometry {
  const { w, h, d } = BAG;
  const seg = 10;
  const g = roundedBox(w, h, d, 0.07, seg);
  const p = g.attributes.position;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2);
    const v = p.getZ(i) / (d / 2);
    const full = 1 - 0.3 * Math.abs(u) ** 5;
    const y = p.getY(i) / h + 0.5;
    // box faces come in the order +x, -x, +y, -y, +z, -z
    const face = Math.floor(i / (seg + 1) ** 2);
    if (face > 3) uv.setXY(i, 0.5 + (u / 2) * (face === 4 ? 1 : -1), 0.52 + 0.47 * y);
    else uv.setXY(i, 0.5 + u / 2, 0.02 + 0.46 * (0.5 + v / 2));
    // it slumps: the underside stays flat
    p.setXYZ(i, p.getX(i), y * h * full, p.getZ(i) * (1 - 0.1 * Math.abs(u) ** 4));
  }
  g.computeVertexNormals();
  return g;
}

export function buildRide(home: RideHome): SeesawRide {
  const { root, beam, crates, top } = home;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  const cloth = new THREE.MeshStandardMaterial({ map: bagTexture(), roughness: 0.95 });
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const chairGeo = chairGeometry(home.depth);
  const bagGeo = bagGeometry();
  const trayGeo = tint(put(new THREE.BoxGeometry(BAG.w - 0.06, TRAY, home.depth + 0.08), 0, TRAY / 2, 0), STEEL);
  const pointers = [-1, 1].map((s) => tint(put(new THREE.BoxGeometry(0.05, 0.05, 0.008), 0, -0.045, s * (home.depth / 2 + 0.019), 0, 0, Math.PI / 4), 0xf4f1e6));
  const trayAll = merge([trayGeo, ...pointers]);
  const gripGeo = new THREE.BoxGeometry(0.56, 0.98, 0.5);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    o.name = name;
    return o;
  };

  const chair = new THREE.Group();
  chair.name = 'seat';
  const frame = mesh(chairGeo, paint, 'seat-frame');
  /** the space a seated character fills: nothing to see, only to take hold of */
  const rider = new THREE.Mesh(gripGeo, unseen);
  rider.name = 'rider';
  rider.position.set(0.05, SEAT_TOP + 0.38, 0);
  const place = new THREE.Object3D();
  place.position.set(0, SEAT_TOP - SEATED, 0);
  // the character faces its own +z: turn that to +x, towards the pivot
  place.rotation.y = Math.PI / 2;
  chair.add(frame, place);

  const stack = new THREE.Group();
  stack.name = 'sandbags';
  const tray = mesh(trayAll, paint, 'tray');
  const bags = Array.from({ length: SEESAW_RIDE.bags }, (_, i) => mesh(bagGeo, cloth, `sandbag-${i + 1}`));

  let seated = false;
  let count = 1;
  let inHand: THREE.Vector3 | null = null;
  const spare = bags[bags.length - 1];

  /** Every bag to its place: on the tray, on the ground, or in the student's hand. */
  const lay = () => {
    bags.forEach((bag, i) => {
      const up = seated && i < count;
      if (up) {
        stack.add(bag);
        // the second bag lies on the first, a little askew
        bag.position.set(i * 0.012, TRAY + i * (BAG.h - 0.018), 0);
        bag.rotation.set(0, i * 0.07, 0);
      } else {
        root.add(bag);
        const [x, z] = WAIT.bags;
        bag.position.set(x + (seated ? 0 : i * 0.03), GROUND + (seated ? 0 : i * (BAG.h - 0.018)), z);
        bag.rotation.set(0, 0.12 - i * 0.2, 0);
        if (inHand && bag === spare) {
          bag.position.copy(inHand).setY(inHand.y - BAG.h / 2);
          bag.rotation.set(0, 0, 0);
        }
      }
    });
  };

  const setSeated = (on: boolean) => {
    seated = on;
    inHand = null;
    if (on) {
      beam.add(chair, stack);
      chair.add(rider);
      chair.rotation.y = 0;
      chair.position.set(chair.position.x, top, 0);
      stack.position.set(stack.position.x, top, 0);
    } else {
      stack.removeFromParent();
      rider.removeFromParent();
      root.add(chair);
      const [x, z] = WAIT.chair;
      // it stands on its footrests, turned a little to the visitor
      chair.position.set(x, GROUND + SEATED - SEAT_TOP + 0.02, z);
      chair.rotation.y = -0.45;
    }
    for (const k of ['heavy', 'light'] as const) {
      const crate = crates[k];
      const [x, z, yaw] = ASIDE[k];
      const parent = on ? root : beam;
      if (crate.parent !== parent) {
        if (on) crate.userData.along = crate.position.x;
        parent.add(crate);
        crate.position.set(on ? x : (crate.userData.along as number), on ? GROUND : top, on ? z : 0);
        crate.rotation.y = on ? yaw : 0;
      }
    }
    lay();
  };

  stack.add(tray);
  setSeated(false);

  return {
    place,
    grips: { chair: frame, rider, stack, spare },
    setSeated,
    setSeat(distance) {
      if (seated) chair.position.x = -clamp(distance, 0, home.usable);
    },
    setBags(n, distance) {
      stack.position.x = clamp(distance, 0, home.usable);
      if (n === count) return;
      count = n;
      lay();
    },
    carry(at) {
      inHand = at;
      lay();
    },
    close() {
      setSeated(false);
      chair.removeFromParent();
      for (const o of bags) o.removeFromParent();
      for (const g of [chairGeo, bagGeo, trayGeo, trayAll, gripGeo, ...pointers]) g.dispose();
      cloth.map?.dispose();
      for (const m of [paint, cloth, unseen]) m.dispose();
    },
  };
}
