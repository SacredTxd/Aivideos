// The drag station's gear on the helicopter: a spring arm at the front edge of the open door that holds a shape out in the
// wind, the newton meter above it, a rack with the four shapes behind the door, and the flying stick beside the student's
// place. It is built in the helicopter's own space (nose towards -x, open door towards +z) and `mount` is hung on the
// helicopter by the field, so it flies with it. Nothing of it stands on the ground.
import * as THREE from 'three';
import { merge, place, tint } from '../../../core/geo';
import { clamp, TAU } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { DRAG as D, type ShapeId } from '../../../stations/data/sky/sky-drag';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface DragRig {
  /** everything, in the helicopter's space */
  mount: THREE.Group;
  shapes: Record<ShapeId, THREE.Object3D>;
  /** where each shape hangs on the rack, and how it is turned there */
  hooks: Record<ShapeId, { at: THREE.Vector3; turn: number }>;
  /** the arm's end, in the helicopter's space, for the force it feels now: the shape's own ring is hung here */
  clip(out: THREE.Vector3): THREE.Vector3;
  /** the arm swings back and the pointer turns, for a force in newtons */
  setForce(newtons: number): void;
  /** the flying stick: 0 = back (slow), 1 = pushed towards the nose (fast) */
  setStick(k: number): void;
  readonly stick: THREE.Object3D;
  readonly grip: THREE.Object3D;
  /** how far below its ring the middle of a shape is */
  readonly drop: number;
}

const PIVOT = new THREE.Vector3(-0.68, 1.42, 1.5);
const ARM = 0.6;
const DROP = 0.25;
/** the arm swings back by this angle at the meter's full scale */
const SWING = 1.12;
const DIAL = { x: -0.68, y: 1.74, z: 1.5, r: 0.235, from: -2.2, to: 2.2, turn: -0.45 };
const STICK = new THREE.Vector3(-0.34, 0.52, 0.76);

const part = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
  g.deleteAttribute('uv');
  return tint(g.index ? g.toNonIndexed() : g, colour);
};
const beam = (a: [number, number, number], b: [number, number, number], r: number, colour: number): THREE.BufferGeometry => {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
  const m = p.add(q).multiplyScalar(0.5);
  return part(g.translate(m.x, m.y, m.z), colour);
};

export function build(_kit: ExhibitKit): Exhibit<DragRig> {
  const mount = new THREE.Group();
  mount.name = 'drag-gear';
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.08 });
  const dark = 0x2a3038;
  const grey = 0xaab2bb;

  /* ---- what never moves on it: the bracket, the rack ---- */
  const R = { x0: 0.98, x1: 2.34, y: 1.5, low: 0.98, z: 1.0 };
  const fixed = new THREE.Mesh(
    merge([
      // the bracket: out from the door's front edge to the pivot, braced to the floor's edge, and the post of the dial
      beam([-0.58, 1.42, 0.86], [PIVOT.x, PIVOT.y, PIVOT.z], 0.028, dark),
      beam([-0.58, 0.62, 0.86], [PIVOT.x, PIVOT.y - 0.03, PIVOT.z - 0.1], 0.02, dark),
      beam([PIVOT.x, PIVOT.y, PIVOT.z - 0.03], [PIVOT.x, DIAL.y, PIVOT.z - 0.05], 0.022, dark),
      part(place(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 16), PIVOT.x, PIVOT.y, PIVOT.z, Math.PI / 2), 0xf2b21b),
      // the rack: two rails on three posts from the cabin's side
      beam([R.x0, R.y, R.z], [R.x1, R.y, R.z], 0.02, dark),
      beam([R.x0, R.low, R.z], [R.x1, R.low, R.z], 0.02, dark),
      // the box of the flying stick, and the drum of the newton meter
      part(place(new THREE.BoxGeometry(0.34, 0.05, 0.16), STICK.x, STICK.y + 0.025, STICK.z), dark),
      part(place(new THREE.BoxGeometry(0.28, 0.012, 0.05), STICK.x, STICK.y + 0.054, STICK.z), 0x0b0e13),
      part(new THREE.CylinderGeometry(DIAL.r + 0.012, DIAL.r + 0.012, 0.06, 32).rotateX(Math.PI / 2).rotateY(DIAL.turn).translate(DIAL.x, DIAL.y, DIAL.z), dark),
      ...[R.x0, R.x1].flatMap((x) => [beam([x, R.low, R.z], [x, R.y, R.z], 0.02, dark), beam([x, R.y, R.z], [x, R.y + 0.02, 0.45], 0.018, dark), beam([x, R.low, R.z], [x, R.low + 0.05, 0.45], 0.018, dark)]),
    ]),
    painted,
  );
  fixed.castShadow = true;
  mount.add(fixed);

  /* ---- the newton meter ---- */
  const face = canvasTex(384, 384, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#fffdf6';
    c.beginPath();
    c.arc(m, m, m, 0, TAU);
    c.fill();
    c.lineWidth = w * 0.03;
    c.strokeStyle = '#14213a';
    c.beginPath();
    c.arc(m, m, m - w * 0.016, 0, TAU);
    c.stroke();
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let v = 0; v <= D.full; v += 5) {
      const a = DIAL.from + (v / D.full) * (DIAL.to - DIAL.from);
      const long = v % 20 === 0;
      const [s, k] = [Math.sin(a), -Math.cos(a)];
      c.lineWidth = w * (long ? 0.014 : 0.007);
      c.beginPath();
      c.moveTo(m + s * m * 0.9, m + k * m * 0.9);
      c.lineTo(m + s * m * (long ? 0.76 : v % 10 ? 0.84 : 0.8), m + k * m * (long ? 0.76 : v % 10 ? 0.84 : 0.8));
      c.stroke();
      if (!long) continue;
      c.font = `700 ${w * 0.088}px ${BODY}`;
      c.fillText(String(v), m + s * m * 0.59, m + k * m * 0.59);
    }
    c.font = `800 ${w * 0.1}px ${FONT}`;
    c.fillText('N', m, m + m * 0.44);
    c.font = `700 ${w * 0.062}px ${BODY}`;
    c.fillText('drag', m, m + m * 0.64);
  });
  const dial = new THREE.Group();
  dial.position.set(DIAL.x, DIAL.y, DIAL.z);
  // turned a little towards whoever looks from the front
  dial.rotation.y = DIAL.turn;
  const plate = new THREE.Mesh(new THREE.CircleGeometry(DIAL.r, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }));
  plate.position.z = 0.032;
  const pointer = new THREE.Mesh(merge([part(new THREE.BoxGeometry(0.014, DIAL.r * 0.86, 0.008).translate(0, DIAL.r * 0.3, 0), 0xd8392b), part(place(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 14), 0, 0, 0, Math.PI / 2), dark)]), painted);
  pointer.position.z = 0.046;
  dial.add(plate, pointer);
  mount.add(dial);

  /* ---- the arm: two rods side by side, so that what hangs on it stays upright and faces the wind ---- */
  const rods = [-0.035, 0.035].map((x) => {
    const rod = new THREE.Mesh(part(new THREE.CylinderGeometry(0.011, 0.011, ARM, 8).translate(0, -ARM / 2, 0), grey), painted);
    rod.position.set(PIVOT.x + x, PIVOT.y, PIVOT.z + 0.02);
    mount.add(rod);
    return rod;
  });
  const foot = new THREE.Mesh(merge([part(new THREE.BoxGeometry(0.12, 0.045, 0.05), 0xf2b21b), part(place(new THREE.TorusGeometry(0.03, 0.008, 6, 14), 0, -0.04, 0, 0, Math.PI / 2), dark)]), painted);
  mount.add(foot);

  /* ---- the shapes, as they stand in the wind: it comes from -x ---- */
  const size = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${w * 0.2}px ${FONT}`;
    c.fillText('0.10 m²', w / 2, w / 2);
  });
  const twice = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${w * 0.2}px ${FONT}`;
    c.fillText('0.20 m²', w / 2, w / 2);
  });
  const made: { dispose(): void }[] = [face, size, twice, painted, plate.geometry, plate.material];
  const ring = (top: number): THREE.BufferGeometry[] => [part(place(new THREE.TorusGeometry(0.022, 0.007, 6, 14), 0, -0.012, 0), dark), beam([0, -0.03, 0], [0, top, 0], 0.008, dark)];
  const square = (area: number, colour: number, map: THREE.Texture): THREE.Object3D => {
    const a = Math.sqrt(area);
    // one mesh: the print is only on the back face, every other face and the stem take the white corner of its picture
    const board = new THREE.BoxGeometry(0.022, a, a).translate(0, -DROP, 0).toNonIndexed();
    const uv = board.attributes.uv;
    for (let i = 0; i < uv.count; i++) if (i < 6 || i > 11) uv.setXY(i, 0.02, 0.02);
    const stem = merge(ring(-DROP + a / 2));
    stem.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(stem.attributes.position.count * 2).fill(0.02), 2));
    const print = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.55 });
    const o = new THREE.Mesh(merge([stem, tint(board, colour)]), print);
    o.castShadow = true;
    made.push(print);
    return o;
  };
  const r = Math.sqrt(0.1 / Math.PI);
  const ball = new THREE.Mesh(merge([...ring(-DROP + r), part(new THREE.SphereGeometry(r, 28, 18).translate(0, -DROP, 0), 0xd8392b)]), painted);
  // the teardrop: round in front, drawn out to a point behind, 0.36 m across and about 1 m long
  const outline: THREE.Vector2[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    // the section of a streamlined strut: full at a third of its length
    const y = 2.97 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
    outline.push(new THREE.Vector2(Math.max(0, y * 2 * r * 1.12), u * 0.98));
  }
  const widest = Math.max(...outline.map((p) => p.x));
  for (const p of outline) p.x *= r / widest;
  const tear = new THREE.LatheGeometry(outline, 28).rotateZ(-Math.PI / 2).translate(-0.3, -DROP, 0);
  const drop = new THREE.Mesh(merge([...ring(-DROP + r), part(tear, 0x2b6fd1)]), painted);
  ball.castShadow = drop.castShadow = true;
  const shapes: Record<ShapeId, THREE.Object3D> = { plate: square(0.1, 0xffcf4a, size), ball, drop, large: square(0.2, 0xff9a5c, twice) };
  const hooks: DragRig['hooks'] = {
    plate: { at: new THREE.Vector3(1.2, R.y - 0.02, R.z + 0.03), turn: Math.PI / 2 },
    ball: { at: new THREE.Vector3(1.6, R.y - 0.02, R.z + 0.03), turn: 0 },
    large: { at: new THREE.Vector3(2.06, R.y - 0.02, R.z + 0.03), turn: Math.PI / 2 },
    drop: { at: new THREE.Vector3(1.5, R.low - 0.02, R.z + 0.03), turn: 0 },
  };
  for (const id of D.order) {
    shapes[id].position.copy(hooks[id].at);
    shapes[id].rotation.y = hooks[id].turn;
    mount.add(shapes[id]);
  }

  /* ---- the flying stick beside the student's place ---- */
  const stick = new THREE.Group();
  stick.position.set(STICK.x, STICK.y + 0.04, STICK.z);
  const grip = new THREE.Mesh(merge([part(new THREE.CapsuleGeometry(0.036, 0.12, 4, 12).translate(0, 0.46, 0), 0x35c8ec), part(new THREE.SphereGeometry(0.02, 10, 8).translate(0, 0.565, 0), 0xf4f4f0), part(new THREE.CylinderGeometry(0.014, 0.018, 0.42, 10).translate(0, 0.21, 0), grey)]), painted);
  stick.add(grip);
  mount.add(stick);

  let swing = 0;
  const rig: DragRig = {
    mount,
    shapes,
    hooks,
    stick,
    grip,
    drop: DROP,
    clip: (out) => out.set(PIVOT.x + Math.sin(swing) * ARM, PIVOT.y - Math.cos(swing) * ARM - 0.06, PIVOT.z + 0.02),
    setForce(n) {
      const k = clamp(n / D.full, 0, 1);
      swing = k * SWING;
      for (const rod of rods) rod.rotation.z = swing;
      foot.position.set(PIVOT.x + Math.sin(swing) * ARM, PIVOT.y - Math.cos(swing) * ARM, PIVOT.z + 0.02);
      pointer.rotation.z = -(DIAL.from + k * (DIAL.to - DIAL.from));
    },
    setStick(k) {
      stick.rotation.z = -0.42 + 0.9 * clamp(k, 0, 1);
    },
  };
  rig.setForce(0);
  rig.setStick(0);

  return {
    object: new THREE.Group(),
    rig,
    // the helicopter's cabin stands 1.6 m east and 1 m north of the anchor
    shot: { position: [-2.1, 1.78, 4.65], target: [1.35, 1.12, 0.1], fov: 44 },
    dispose() {
      mount.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      for (const m of made) m.dispose();
    },
  };
}
