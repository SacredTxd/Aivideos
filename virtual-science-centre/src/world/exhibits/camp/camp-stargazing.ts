// The telescope on the deck on top of the star hill: a pier, a fork that turns level, and a tube that tips up and
// down in it, with a hand wheel at its side that runs the sky on. The tube points where it is told, at the real sky.
// Everything that moves is one draw call.
import * as THREE from 'three';
import { cylinderCollider } from '../../../core/geo';
import type { CameraShot, Exhibit } from '../../../core/types';
import { lit, litParts, SIGN, signsAt } from '../../camp/glow';
import { ANCHORS } from '../../camp/layout';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** the tube turns about this point */
const PIVOT = new THREE.Vector3(0, 1.45, 0);
/** the hand wheel, in the tube's own space (the tube points along -z) */
const WHEEL = new THREE.Vector3(0.46, 0.09, -0.3);
const WHEEL_R = 0.105;
/** the eye sits here in the tube's own space, looking along it */
const EYE = new THREE.Vector3(0, 0.2, 0.75);

type Part = 'fork' | 'tube' | 'wheel';

export interface StargazingRig {
  root: THREE.Object3D;
  grips: { tube: THREE.Object3D; wheel: THREE.Object3D };
  /** the time in the centre, in minutes since midnight: the camp fills this in when the game has started */
  clock: () => number;
  /** point the tube: degrees from north through east, and degrees above the horizon */
  point(azimuth: number, altitude: number): void;
  /** the hand wheel, in turns, clockwise as the visitor sees it */
  setWheel(turns: number): void;
  /** the eye behind the tube and the way it looks, in the world */
  eye(): { position: THREE.Vector3; along: THREE.Vector3 };
  /** the middle and the axis of the wheel, and the way its zero points, in the world */
  wheel(): { centre: THREE.Vector3; axis: THREE.Vector3; zero: THREE.Vector3 };
}

/** the world direction for a place in the sky */
export const skyward = (azimuth: number, altitude: number, out = new THREE.Vector3()): THREE.Vector3 => {
  const [a, h] = [THREE.MathUtils.degToRad(azimuth), THREE.MathUtils.degToRad(altitude)];
  return out.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
};

export function build(kit: ExhibitKit): Exhibit<StargazingRig> {
  const { steel, paint, colliders } = kit;
  const A = ANCHORS['camp-stargazing'];
  const signs = signsAt(kit, A);
  paint.cyl(0.3, 0.34, 0.06, 0, 0, 0, 0x1b2230, 24);
  paint.cyl(0.085, 0.12, 1.02, 0, 0.06, 0, 0xc9ced8, 18);
  steel.cyl(0.13, 0.13, 0.04, 0, 1.07, 0, 0x8a7a55, 20);
  colliders.push(cylinderCollider(0, 0, 0.36, 1.7));

  /* ---- a low board at the side: what the ring and the numbers mean ---- */
  for (const x of [-0.42, 0.42]) paint.box(0.03, 0.62, 0.03, -1.15 + x * Math.cos(0.45), 0.31, 0.15 - x * Math.sin(0.45), 0x1b2230, 0.45);
  signs.add(1.0, 0.44, [-1.15, 0.78, 0.16], (c, w, h) => {
    c.fillStyle = SIGN.ground;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = SIGN.line;
    c.lineWidth = 4;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = SIGN.warm;
    c.font = `800 ${h * 0.19}px ${FONT}`;
    fitText(c, 'Measure the sky by hand', w / 2, h * 0.22, w * 0.9);
    c.fillStyle = SIGN.pale;
    c.font = `600 ${h * 0.145}px ${BODY}`;
    fitText(c, 'Horizon 0°, overhead 90°', w / 2, h * 0.5, w * 0.9);
    fitText(c, 'Your fist at arm’s length: about 10°', w / 2, h * 0.74, w * 0.9);
  }, { ry: 0.45, rx: -0.5, px: 480 });

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const aim = new THREE.Group();
  aim.position.copy(PIVOT);
  aim.rotation.order = 'YXZ';
  object.add(aim);
  const along = (g: THREE.BufferGeometry, z: number, y = 0, x = 0): THREE.BufferGeometry => g.rotateX(-Math.PI / 2).translate(x, y, z);
  const WHITE = 0xdfe4ec;
  const DARK = 0x2a3244;
  const parts = litParts<Part>('telescope-parts', {
    fork: lit([
      [new THREE.CylinderGeometry(0.1, 0.12, 0.08, 18).translate(0, 1.15, 0), DARK, 0.1],
      [new THREE.BoxGeometry(0.34, 0.05, 0.12).translate(0, 1.2, 0), DARK, 0.1],
      [new THREE.BoxGeometry(0.035, 0.34, 0.1).translate(-0.155, 1.36, 0), DARK, 0.1],
      [new THREE.BoxGeometry(0.035, 0.34, 0.1).translate(0.155, 1.36, 0), DARK, 0.1],
    ]),
    tube: lit([
      [along(new THREE.CylinderGeometry(0.1, 0.1, 1.25, 26, 1, true), -0.32), WHITE, 0.16],
      [along(new THREE.CylinderGeometry(0.122, 0.122, 0.2, 26, 1, true), -1.02), DARK, 0.25],
      [along(new THREE.TorusGeometry(0.122, 0.006, 6, 30).rotateX(Math.PI / 2), -1.12), 0xe0b45a, 0.6],
      [along(new THREE.CylinderGeometry(0.045, 0.1, 0.12, 20), 0.36).scale(1, 1, 1), DARK, 0.1],
      [along(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 14), 0.48), 0xb0b7c2, 0.1],
      [new THREE.CylinderGeometry(0.03, 0.03, 0.33, 14).rotateZ(Math.PI / 2), 0xe0b45a, 0.2],
      // the finder, a small second telescope on top
      [along(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12), -0.25, 0.135), DARK, 0.2],
      // the arm that carries the hand wheel
      [new THREE.BoxGeometry(WHEEL.x - 0.08, 0.02, 0.02).translate((WHEEL.x + 0.08) / 2, WHEEL.y - 0.02, WHEEL.z - 0.03), DARK, 0.2],
    ]),
    wheel: lit([
      [new THREE.TorusGeometry(WHEEL_R, 0.011, 6, 30), 0xe0b45a, 0.7],
      [new THREE.BoxGeometry(WHEEL_R * 2, 0.014, 0.01), 0xe0b45a, 0.5],
      [new THREE.BoxGeometry(0.014, WHEEL_R * 2, 0.01), 0xe0b45a, 0.5],
      [new THREE.CylinderGeometry(0.017, 0.015, 0.06, 12).rotateX(Math.PI / 2).translate(0, WHEEL_R, 0.035), 0xe2572f, 0.9],
    ]),
  }, [0, 1.4, 0], 1.6, { roughness: 0.4, side: THREE.DoubleSide });
  object.add(parts.mesh);

  const ghosts = new Ghosts();
  const grips = {
    // the front of the tube and the ring of sky above it
    tube: ghosts.make(0.8, 0.5, 0.05, aim, 0, 0.1, -1.0),
    wheel: ghosts.make(WHEEL_R * 2.5, WHEEL_R * 2.5, 0.06, aim, WHEEL.x, WHEEL.y, WHEEL.z),
  };
  const m = new THREE.Matrix4();
  let turns = 0;
  const pose = () => {
    aim.updateMatrix();
    parts.pose('fork', 0, 0, 0, 0, aim.rotation.y, 0);
    parts.put('tube', aim.matrix);
    parts.put('wheel', m.makeRotationZ(-turns * Math.PI * 2).setPosition(WHEEL).premultiply(aim.matrix));
  };
  const rig: StargazingRig = {
    root: object,
    grips,
    clock: () => 21 * 60,
    point(azimuth, altitude) {
      // the exhibit faces west (its own +z), so its -z is east
      aim.rotation.y = -THREE.MathUtils.degToRad(azimuth) - A.yaw;
      aim.rotation.x = THREE.MathUtils.degToRad(altitude);
      pose();
    },
    setWheel(t) {
      turns = t;
      pose();
    },
    eye() {
      aim.updateWorldMatrix(true, false);
      return { position: EYE.clone().applyMatrix4(aim.matrixWorld), along: new THREE.Vector3(0, 0, -1).transformDirection(aim.matrixWorld) };
    },
    wheel() {
      aim.updateWorldMatrix(true, false);
      const way = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(aim.matrixWorld);
      return { centre: WHEEL.clone().applyMatrix4(aim.matrixWorld), axis: way(0, 0, 1), zero: way(1, 0, 0) };
    },
  };
  rig.point(90, 38);

  // the first shot looks along the tube at rest: east, 38 degrees up
  const [c, s] = [Math.cos(THREE.MathUtils.degToRad(38)), Math.sin(THREE.MathUtils.degToRad(38))];
  const eye: [number, number, number] = [0, PIVOT.y + EYE.y * c - EYE.z * s, EYE.y * s + EYE.z * c];
  const shot: Omit<CameraShot, 'position' | 'target'> & { position: [number, number, number]; target: [number, number, number] } = { position: eye, target: [0, eye[1] + s * 10, eye[2] - c * 10], fov: 58 };
  return {
    object,
    rig,
    shot,
    update(_dt, _t, view) {
      parts.mesh.visible = Math.hypot(view.player.x - A.x, view.player.z - A.z) < 30;
    },
    dispose() {
      parts.dispose();
      ghosts.dispose();
    },
  };
}
