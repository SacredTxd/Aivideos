// The crew's way in: a spacesuit on its stand, and a console with the launch button. Pressing it sends the student into space
// (world/rocket/space.ts). Built around its own origin, the visitor on the +z side.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place, tint } from '../../../core/geo';
import { TAU } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { BODY, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface GravityRig {
  root: THREE.Object3D;
  /** the red button */
  button: THREE.Object3D;
  /** 0 up, 1 pressed in */
  press(down: number): void;
}

const SUIT_X = -0.95;
const DESK = { x: 0.62, y: 1.02, z: 0.1, tilt: 0.42 } as const;
const [WHITE, GREY, DARK, RED] = [0xf4f4f0, 0xb9bfc7, 0x2f3640, 0xd8402c];
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();

/** a limb of the suit from one joint to the next */
function limb(b: ExhibitKit['paint'], a: [number, number, number], c: [number, number, number], r: number, colour: number): void {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...c)];
  const d = q.clone().sub(p);
  const g = new THREE.CapsuleGeometry(r, d.length(), 5, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  b.add(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), colour);
}

export function build(kit: ExhibitKit): Exhibit<GravityRig> {
  const object = new THREE.Group();
  const { paint, steel, glass } = kit;

  /* ---- the plinth and the suit ---- */
  kit.stone.cyl(0.72, 0.76, 0.14, SUIT_X, 0, 0, 0xcfcbc2, 36);
  steel.cyl(0.03, 0.03, 1.5, SUIT_X, 0.14, -0.3, 0x5a616b, 10);
  steel.beam([SUIT_X, 1.45, -0.3], [SUIT_X, 1.45, -0.1], 0.04, 0x5a616b);
  const x = SUIT_X;
  const y = 0.14;
  for (const s of [-1, 1]) {
    limb(paint, [x + s * 0.12, y + 0.2, 0], [x + s * 0.11, y + 0.52, 0.02], 0.085, WHITE);
    limb(paint, [x + s * 0.11, y + 0.54, 0.02], [x + s * 0.09, y + 0.86, 0], 0.1, WHITE);
    paint.add(place(new THREE.TorusGeometry(0.098, 0.014, 6, 20), x + s * 0.11, y + 0.52, 0.02, Math.PI / 2), GREY);
    paint.add(place(new THREE.BoxGeometry(0.15, 0.12, 0.29), x + s * 0.125, y + 0.06, 0.05), DARK);
    limb(paint, [x + s * 0.24, y + 1.36, 0], [x + s * 0.34, y + 1.1, 0.04], 0.075, WHITE);
    limb(paint, [x + s * 0.34, y + 1.08, 0.04], [x + s * 0.33, y + 0.86, 0.14], 0.068, WHITE);
    paint.add(place(new THREE.TorusGeometry(0.066, 0.016, 6, 18), x + s * 0.33, y + 0.8, 0.165, Math.PI / 2 - 0.4), ACCENT);
    paint.add(place(new THREE.SphereGeometry(0.066, 12, 8), x + s * 0.33, y + 0.73, 0.19), DARK);
  }
  paint.add(place(new THREE.CapsuleGeometry(0.2, 0.34, 6, 18), x, y + 1.17, 0, 0, 0, 0, [1.08, 1, 0.82]), WHITE);
  paint.add(place(new THREE.TorusGeometry(0.198, 0.022, 6, 26), x, y + 0.93, 0, Math.PI / 2, 0, 0, [1.05, 0.84, 1]), GREY);
  paint.add(place(new THREE.TorusGeometry(0.15, 0.024, 8, 28), x, y + 1.49, 0, Math.PI / 2), GREY);
  paint.box(0.36, 0.5, 0.16, x, y + 1.18, -0.22, 0xe6e9ea);
  paint.box(0.17, 0.14, 0.06, x, y + 1.14, 0.175, 0xe6e9ea);
  for (const [i, c] of [0x58d68d, 0xffc21a, RED].entries()) paint.box(0.03, 0.03, 0.02, x - 0.045 + i * 0.045, y + 1.165, 0.21, c);
  // the helmet: a white shell with a gold visor
  paint.add(place(new THREE.SphereGeometry(0.2, 22, 16), x, y + 1.66, 0), WHITE);
  steel.add(place(new THREE.SphereGeometry(0.206, 22, 10, Math.PI * 0.12, Math.PI * 0.76, 0.95, 1.05), x, y + 1.66, 0.004), 0xc99a2e);
  glass.add(place(new THREE.SphereGeometry(0.212, 18, 8, Math.PI * 0.12, Math.PI * 0.76, 0.95, 1.05), x, y + 1.66, 0.006), 0xffffff);

  /* ---- the console ---- */
  const D = DESK;
  paint.box(0.62, D.y - 0.1, 0.42, D.x, (D.y - 0.1) / 2, D.z - 0.08, WHITE);
  paint.box(0.7, 0.08, 0.5, D.x, 0.04, D.z - 0.08, DARK);
  const slope = new THREE.BoxGeometry(0.72, 0.09, 0.56);
  paint.add(place(slope, D.x, D.y, D.z, D.tilt), DARK);
  // stripes round the button
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    const g = new THREE.RingGeometry(0.105, 0.15, 4, 1, a, TAU / 24).rotateX(-Math.PI / 2).translate(0, 0.0475, 0);
    paint.add(place(g, D.x, D.y, D.z, D.tilt), 0xe2a51f);
  }
  kit.plates.add(1.5, 0.52, [D.x - 0.1, 1.98, -0.34], (g, w, h) => {
    g.fillStyle = '#c2512f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.34}px ${BODY}`;
    g.fillText('Crew launch', w / 2, h * 0.36);
    g.font = `600 ${h * 0.185}px ${BODY}`;
    g.fillText('400 km up, 9 minutes to orbit', w / 2, h * 0.72);
  }, { px: 420 });
  paint.box(1.56, 0.58, 0.04, D.x - 0.1, 1.98, -0.37, DARK);
  for (const s of [-1, 1]) steel.cyl(0.03, 0.03, 1.75, D.x - 0.1 + s * 0.6, 0, -0.37, 0x5a616b, 8);

  kit.colliders.push(cylinderCollider(SUIT_X, 0, 0.7, 2));
  kit.colliders.push(boxCollider(D.x, 0.6, D.z - 0.05, 0.75, 1.2, 0.6));

  /* ---- the button ---- */
  const holder = new THREE.Group();
  holder.position.set(D.x, D.y, D.z);
  holder.rotation.x = D.tilt;
  const button = new THREE.Mesh(
    merge([tint(place(new THREE.CylinderGeometry(0.085, 0.09, 0.05, 28), 0, 0.065, 0), RED), tint(place(new THREE.SphereGeometry(0.085, 24, 6, 0, TAU, 0, 0.9), 0, 0.045, 0, 0, 0, 0, [1.09, 0.7, 1.09]), RED)]),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0x7a130b, emissiveIntensity: 0.5 }),
  );
  button.name = 'launch-button';
  holder.add(button);
  object.add(holder);

  return {
    object,
    rig: { root: object, button, press: (down) => button.position.setY(-0.03 * down) },
    shot: { position: [0.35, 1.9, 4.3], target: [0, 1.55, 0], fov: 50 },
  };
}
