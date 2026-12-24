// The orrery: a round table with the Sun in the middle and the six planets known since ancient times on arms, geared to
// one crank at the front. The Earth is a small globe on its tilted axis, lit from the side of the Sun, and Venus
// carries a red pin, so that a turn of either can be followed. Two draw calls: the parts and the Earth.
import * as THREE from 'three';
import { cylinderCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { direction, earthBead, LONDON, longitudeAt, PLANETS, SINGAPORE, sunBall, TILT, type Planet } from '../../../stations/sims/camp/camp-planets.model';
import { ANCHORS, REST } from '../../camp/layout';
import { makeGlobe } from '../../camp/earth';
import { lit, litParts, SIGN, signsAt, type LitPiece } from '../../camp/glow';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** the middle of the table */
const MID = { x: 0, z: 0.05 };
const TOP = 0.8;
/** the planets go round at this height */
const LEVEL = 1.07;
const TABLE = 1.5;
const RAD = Math.PI / 180;
/** radius of each orbit and of each globe on the table, in metres: chosen to be seen, not to scale */
const ORBIT: Record<Planet, number> = { mercury: 0.3, venus: 0.46, earth: 0.66, mars: 0.86, jupiter: 1.1, saturn: 1.36 };
const GLOBE: Record<Planet, number> = { mercury: 0.028, venus: 0.05, earth: 0.07, mars: 0.036, jupiter: 0.105, saturn: 0.082 };
const CRANK = { x: 1.3, y: 1.0, z: 1.2, r: 0.17 };

/** the Sun ball is the one thing to scale: with the red lantern among the loungers as the place of the Earth, this is how wide it has to be */
const A = ANCHORS['camp-planets'];
export const TO_LANTERN = Math.hypot(A.x - REST.x, A.z - REST.z);
export const SUN_WIDTH = sunBall(TO_LANTERN);

type Part = 'sun' | 'crank' | Planet | `arm-${Planet}`;

export interface PlanetsRig {
  root: THREE.Object3D;
  grips: { crank: THREE.Object3D; earth: THREE.Object3D; venus: THREE.Object3D };
  /** the orrery after some days */
  setDays(days: number): void;
  /** the crank turned by this many turns, clockwise as the visitor sees it */
  setCrank(turns: number): void;
  /** the globes turned about their axes, in turns, eastwards */
  setSpin(globe: 'earth' | 'venus', turns: number): void;
  /** hide the planets that stand between the camera and the globe looked at; null shows all */
  clear(globe: 'earth' | 'venus' | null): void;
  /** where a planet stands now, in the exhibit's own space */
  at(p: Planet): THREE.Vector3;
  /** a place on the Earth's surface now, in the exhibit's own space, and how high the Sun stands there (the sine of its height) */
  place(latitude: number, longitude: number): { at: THREE.Vector3; sun: number };
  /** the angle the Earth has been turned to, in degrees */
  readonly spin: number;
  /** the axis of the crank and the middle of the table, in the exhibit's own space */
  crank: THREE.Vector3;
  middle: THREE.Vector3;
}

const ball = (r: number, w = 20, h = 14): THREE.BufferGeometry => new THREE.SphereGeometry(r, w, h);
/** a globe in bands from pole to pole: how far down each reaches (0 to 1) and its colour */
function banded(r: number, bands: [number, number][]): LitPiece[] {
  let from = 0;
  return bands.map(([to, colour]) => {
    const g = new THREE.SphereGeometry(r, 22, 3, 0, Math.PI * 2, from * Math.PI, (to - from) * Math.PI);
    from = to;
    return [g, colour, 1.0, true];
  });
}

export function build(kit: ExhibitKit): Exhibit<PlanetsRig> {
  const { steel, paint, colliders } = kit;
  const signs = signsAt(kit, A);

  /* ---- the table ---- */
  paint.cyl(0.42, 0.62, TOP - 0.05, MID.x, 0, MID.z, 0x1a2436, 28);
  paint.cyl(TABLE, TABLE - 0.04, 0.05, MID.x, TOP - 0.05, MID.z, 0x101a2c, 56);
  steel.add(new THREE.TorusGeometry(TABLE, 0.018, 6, 56).rotateX(Math.PI / 2).translate(MID.x, TOP - 0.012, MID.z), 0xb08d4a);
  steel.cyl(0.03, 0.04, LEVEL - TOP - SUN_WIDTH / 2 + 0.01, MID.x, TOP, MID.z, 0xb08d4a, 12);
  paint.cyl(0.045, 0.06, CRANK.y + 0.05, CRANK.x, 0, CRANK.z - 0.1, 0x1a2436, 12);
  paint.cyl(0.14, 0.17, 0.03, CRANK.x, 0, CRANK.z - 0.1, 0x1a2436, 18);
  colliders.push(cylinderCollider(CRANK.x, CRANK.z - 0.1, 0.12, 1.2));
  colliders.push(cylinderCollider(MID.x, MID.z, TABLE, 1.1));

  /* ---- the months, on the table inside the orbit of Mars ---- */
  for (const [name, x, z] of [['December', 1, 0], ['March', 0, -1], ['June', -1, 0], ['September', 0, 1]] as const) {
    const r = 0.755;
    signs.add(0.24, 0.056, [MID.x + x * r - (x ? x * -0.005 : 0), TOP + 0.004, MID.z + z * r], (c, w, h) => {
      c.fillStyle = SIGN.ground;
      c.fillRect(0, 0, w, h);
      c.fillStyle = SIGN.dim;
      c.font = `700 ${h * 0.86}px ${BODY}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitText(c, name, w / 2, h * 0.55, w * 0.96);
    }, { rx: -Math.PI / 2, ry: x ? (x > 0 ? Math.PI / 2 : -Math.PI / 2) : 0, px: 420 });
  }

  /* ---- what is to scale and what is not: on the front of the table ---- */
  const cm = Math.round(SUN_WIDTH * 100);
  const mm = (earthBead(SUN_WIDTH) * 1000).toFixed(1);
  paint.box(1.86, 0.4, 0.03, 0, 0.5, MID.z + TABLE + 0.01, 0x1a2436);
  signs.add(1.8, 0.35, [0, 0.5, MID.z + TABLE + 0.032], (c, w, h) => {
    c.fillStyle = SIGN.ground;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = SIGN.line;
    c.lineWidth = 4;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = SIGN.warm;
    c.font = `800 ${h * 0.25}px ${FONT}`;
    fitText(c, 'The planets and their orbits are not to scale', w / 2, h * 0.24, w * 0.94);
    c.fillStyle = SIGN.pale;
    c.font = `600 ${h * 0.19}px ${BODY}`;
    fitText(c, `If the Sun were this ball, ${cm} cm wide, the Earth would be`, w / 2, h * 0.54, w * 0.94);
    fitText(c, `a bead ${mm} mm wide at the red lantern, ${Math.round(TO_LANTERN)} m away.`, w / 2, h * 0.79, w * 0.94);
  }, { px: 520 });

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const sun = { value: new THREE.Vector3(MID.x, LEVEL, MID.z).applyMatrix4(new THREE.Matrix4().makeRotationY(A.yaw).setPosition(A.x, A.y, A.z)) };
  const arm = (p: Planet, i: number): THREE.BufferGeometry => {
    const y = TOP + 0.025 + (PLANETS.length - 1 - i) * 0.021;
    const list: LitPiece[] = [
      [new THREE.BoxGeometry(ORBIT[p], 0.009, 0.018).translate(ORBIT[p] / 2, y, 0), 0xc79c4e, 0.16],
      [new THREE.CylinderGeometry(0.005, 0.005, LEVEL - y, 6).translate(ORBIT[p], (LEVEL + y) / 2, 0), 0xc79c4e, 0.16],
    ];
    return lit(list);
  };
  const orbits = PLANETS.map((p): LitPiece => [new THREE.RingGeometry(ORBIT[p] - 0.004, ORBIT[p] + 0.004, 56).rotateX(-Math.PI / 2).translate(0, TOP + 0.004, 0), 0x6f93c4, 0.5]);
  // the ball of the Sun, with the engraved orbits: neither ever moves
  const shapes = {
    sun: lit([[ball(SUN_WIDTH / 2, 24, 16).translate(0, LEVEL, 0), 0xffc44d, 1.9], ...orbits]),
    crank: lit([
      [new THREE.CylinderGeometry(0.035, 0.035, 0.1, 14).rotateX(Math.PI / 2), 0xc79c4e, 0.2],
      [new THREE.TorusGeometry(CRANK.r, 0.014, 6, 30), 0xc79c4e, 0.3],
      [new THREE.BoxGeometry(CRANK.r * 2, 0.022, 0.014), 0xc79c4e, 0.25],
      [new THREE.BoxGeometry(0.022, CRANK.r * 2, 0.014), 0xc79c4e, 0.25],
      [new THREE.CylinderGeometry(0.024, 0.02, 0.1, 12).rotateX(Math.PI / 2).translate(0, CRANK.r, 0.06), 0xe2572f, 0.55],
    ]),
    mercury: lit(banded(GLOBE.mercury, [[1, 0xa89c90]])),
    // Venus wears a red pin at its equator, to follow its turning
    venus: lit([...banded(GLOBE.venus, [[0.3, 0xf3e6c0], [0.45, 0xe6d09a], [0.6, 0xf0deb0], [1, 0xe8d4a2]]), [new THREE.CylinderGeometry(0.0025, 0.0025, 0.03, 6).rotateZ(Math.PI / 2).translate(GLOBE.venus + 0.012, 0, 0), 0xffffff, 0.7], [ball(0.008, 10, 8).translate(GLOBE.venus + 0.028, 0, 0), 0xff3b24, 1.1]]),
    earth: lit([[new THREE.CylinderGeometry(0.0022, 0.0022, GLOBE.earth * 2 + 0.06, 6).rotateZ(-TILT * RAD), 0xffffff, 0.8]]),
    mars: lit(banded(GLOBE.mars, [[0.12, 0xf6ece2], [1, 0xd9653a]])),
    jupiter: lit(banded(GLOBE.jupiter, [[0.22, 0xc9a37c], [0.34, 0xf0dfc4], [0.43, 0xb8764c], [0.55, 0xf3e6d2], [0.64, 0xb5774f], [0.76, 0xead6b8], [1, 0xc09a76]])),
    saturn: lit([...banded(GLOBE.saturn, [[0.35, 0xd9bf8c], [0.5, 0xf0dcae], [0.65, 0xdcc08a], [1, 0xcfb27c]]), [new THREE.RingGeometry(GLOBE.saturn * 1.28, GLOBE.saturn * 2.05, 40).rotateX(-Math.PI / 2).rotateZ(0.42), 0xe6cf9f, 0.7], [new THREE.RingGeometry(GLOBE.saturn * 1.28, GLOBE.saturn * 2.05, 40).rotateX(Math.PI / 2).rotateZ(0.42), 0xe6cf9f, 0.7]]),
    ...(Object.fromEntries(PLANETS.map((p, i) => [`arm-${p}`, arm(p, i)])) as Record<`arm-${Planet}`, THREE.BufferGeometry>),
  };
  const parts = litParts<Part>('orrery-parts', shapes, [MID.x, 0.95, MID.z], 1.75, { sun });
  const globe = makeGlobe([SINGAPORE, LONDON]);
  globe.mesh.scale.setScalar(GLOBE.earth);
  globe.mesh.rotation.order = 'ZYX';
  globe.sun.copy(sun.value);
  object.add(parts.mesh, globe.mesh);

  const ghosts = new Ghosts();
  const grips = {
    crank: ghosts.make(CRANK.r * 2.5, CRANK.r * 2.5, 0.12, object, CRANK.x, CRANK.y, CRANK.z + 0.02),
    earth: ghosts.make(0.17, 0.17, 0.17, object),
    venus: ghosts.make(0.14, 0.12, 0.14, object),
  };

  const place = Object.fromEntries(PLANETS.map((p) => [p, new THREE.Vector3()])) as Record<Planet, THREE.Vector3>;
  let spin = 0;
  let venusSpin = 0;
  const placeVenus = () => parts.pose('venus', place.venus.x, LEVEL, place.venus.z, 0, venusSpin, 0);
  // Greenwich starts where Singapore has early morning on the first day: the pin stands on the side of the visitor
  const START = 218;

  const rig: PlanetsRig = {
    root: object,
    grips,
    setDays(days) {
      for (const p of PLANETS) {
        const L = longitudeAt(p, days);
        const [x, z] = direction(L);
        place[p].set(MID.x + x * ORBIT[p], LEVEL, MID.z + z * ORBIT[p]);
        const turn = (L - 90) * RAD;
        parts.pose(`arm-${p}`, MID.x, 0, MID.z, 0, turn, 0);
        if (p === 'venus') placeVenus();
        else parts.pose(p, place[p].x, LEVEL, place[p].z);
      }
      globe.mesh.position.copy(place.earth);
      grips.earth.position.copy(place.earth);
      grips.venus.position.copy(place.venus);
    },
    setCrank(turns) {
      parts.pose('crank', CRANK.x, CRANK.y, CRANK.z, 0, 0, -turns * Math.PI * 2);
    },
    setSpin(which, turns) {
      if (which === 'venus') {
        // the pin starts on the side of the visitor
        venusSpin = turns * Math.PI * 2 - Math.PI / 2;
        placeVenus();
        return;
      }
      spin = START + turns * 360;
      globe.mesh.rotation.set(0, spin * RAD, -TILT * RAD);
    },
    clear(which) {
      const g = which && place[which];
      for (const p of PLANETS) {
        const hidden = !!g && p !== which && place[p].z > g.z + 0.02 && Math.abs(place[p].x - g.x) < 0.34;
        parts.show(p, !hidden);
        parts.show(`arm-${p}`, !hidden);
      }
    },
    at: (p) => place[p].clone(),
    place(latitude, longitude) {
      globe.mesh.updateMatrix();
      const [a, b] = [latitude * RAD, longitude * RAD];
      const n = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b));
      const at = n.clone().applyMatrix4(globe.mesh.matrix);
      const up = at.clone().sub(globe.mesh.position).normalize();
      return { at, sun: up.dot(new THREE.Vector3(MID.x, LEVEL, MID.z).sub(globe.mesh.position).normalize()) };
    },
    get spin() {
      return spin;
    },
    crank: new THREE.Vector3(CRANK.x, CRANK.y, CRANK.z + 0.02),
    middle: new THREE.Vector3(MID.x, LEVEL, MID.z),
  };
  parts.pose('sun', MID.x, 0, MID.z);
  rig.setSpin('earth', 0);
  rig.setSpin('venus', 0);
  rig.setDays(0);
  rig.setCrank(0);

  return {
    object,
    rig,
    shot: { position: [0.1, 3.9, 4.75], target: [0.1, 0.98, 0.16], fov: 34.5 },
    update(_dt, _t, view) {
      // from across the hill only the lit parts are worth their triangles
      const d = Math.hypot(view.player.x - A.x, view.player.z - A.z);
      globe.mesh.visible = d < 16;
      parts.mesh.visible = d < 26;
    },
    dispose() {
      parts.dispose();
      globe.dispose();
      ghosts.dispose();
    },
  };
}
