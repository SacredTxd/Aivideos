// The wind turbine in the yard: a small real one, with blades 2 m long. Its head turns on the tower and is brought
// into the wind by a long tail pole, as old windmills were. A hand wheel sets the angle of the blades, a rack holds the sets of
// two, three and six blades, and a board shows the power.
// Built around its own origin, the foot of the tower: the visitor stands on the +z side. The wind blows from
// behind the turbine on the left towards the visitor's right, always the same way.
//
// Three things are drawn: the solid parts that move, the eleven blades (one instanced mesh) and the board's picture.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BETZ, COUNTS, RAD, TURBINE, TurbineModel, type Count } from '../../../stations/sims/power/power-wind-turbine.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { Grips, Movers, ball, bar, box, label, rod } from '../light/kit/movers';

type P3 = [number, number, number];

export interface TurbineRig {
  root: THREE.Object3D;
  /** the way the wind blows, as an angle about the upright axis from +z towards +x, in degrees */
  wind: number;
  hub: { y: number; ahead: number };
  /** the hand wheel's middle */
  wheel: P3;
  grips: { pole: THREE.Object3D; wheel: THREE.Object3D; sets: Record<Count, THREE.Object3D> };
  /** a station is running: it moves things from now on */
  taken: boolean;
  /** a set of blades in the student's arms: how far it has been carried from its place on the rack */
  carried: { count: Count; by: P3 } | null;
  set(model: TurbineModel, dt: number): void;
}

const WIND = 35;
const HUB = 3;
const AHEAD = 0.66;
const POLE = { out: 2.6, y: 1.45 };
const WHEEL: P3 = [-2.95, 1.32, 0.36];
const BOARD = { x: -3.25, y: 2.5, z: 0.2, w: 2.1, h: 1.5 };
const SET_X: Record<Count, number> = { 2: 3.02, 3: 3.52, 6: 4.22 };
const RACK_Z = 0.7;
/** the shelf that the blades stand on */
const RACK_Y = 0.8;
const PX = 768;
const PY = Math.round((PX * BOARD.h) / BOARD.w);
/** lamps on the board, and what each one takes */
const LAMPS = 8;
const LAMP = 190;

/** one blade: its foot at the origin, reaching up, flat side facing z, front edge towards -x */
function bladeGeometry(): THREE.BufferGeometry {
  const from = 0.12;
  const long = TURBINE.radius - from;
  const N = 9;
  const pos: number[] = [];
  const col: number[] = [];
  const white = new THREE.Color(0xf4f6f8);
  const red = new THREE.Color(0xc92a2a);
  const grey = new THREE.Color(0x8b929b);
  const ring = (k: number): number[][] => {
    const f = k / N;
    const c = f < 0.09 ? 0.06 : 0.24 - 0.15 * f;
    const t = f < 0.09 ? 0.05 : 0.036 * (1 - 0.75 * f);
    const y = from + f * long;
    // a wing's outline: round and thick near the front edge, thin at the back
    return [[-c * 0.3, y, 0], [-c * 0.12, y, t], [c * 0.7, y, 0.002], [-c * 0.12, y, -t * 0.55]];
  };
  const quad = (a: number[], b: number[], c: number[], d: number[], ink: THREE.Color): void => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) col.push(ink.r, ink.g, ink.b);
  };
  for (let k = 0; k < N; k++) {
    const p = ring(k);
    const q = ring(k + 1);
    const ink = k === 0 ? grey : k >= N - 2 ? red : white;
    for (let i = 0; i < 4; i++) quad(p[(i + 1) % 4], p[i], q[i], q[(i + 1) % 4], ink);
  }
  const e = ring(N);
  quad(e[3], e[0], e[1], e[2], red);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function build(kit: ExhibitKit): Exhibit<TurbineRig> {
  const object = new THREE.Group();

  /* ---- the tower, the posts of the board, the rack and the wind sock ---- */
  const dark = 0x3a404b;
  kit.stone.cyl(0.62, 0.68, 0.14, 0, 0, 0, 0x9a9a94, 28);
  kit.steel.cyl(0.24, 0.26, 0.04, 0, 0.14, 0, dark, 20);
  kit.steel.cyl(0.08, 0.13, HUB - 0.4, 0, 0.16, 0, 0xc4cbd3, 18);
  kit.steel.cyl(0.13, 0.13, 0.07, 0, HUB - 0.25, 0, dark, 18);
  kit.colliders.push(cylinderCollider(0, 0, 0.66, 3));
  // the circle on the ground that the pole swings over
  const ring = new THREE.RingGeometry(2.86, 2.94, 72);
  ring.rotateX(-Math.PI / 2);
  kit.paint.add(place(ring, 0, 0.014, 0), 0xe2b53a);

  for (const x of [BOARD.x - 0.95, BOARD.x + 0.95]) {
    kit.steel.box(0.08, 3.25, 0.08, x, 1.625, 0.12, dark);
    kit.stone.cyl(0.16, 0.18, 0.08, x, 0, 0.12, 0x9a9a94, 14);
  }
  kit.paint.box(BOARD.w + 0.1, BOARD.h + 0.1, 0.07, BOARD.x, BOARD.y, 0.16, 0x23262d);
  kit.steel.box(1.9, 0.07, 0.07, BOARD.x, WHEEL[1], 0.12, dark);
  kit.paint.box(0.3, 0.3, 0.12, WHEEL[0], WHEEL[1], 0.2, 0x2a2f38);
  kit.steel.add(place(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 10), WHEEL[0], WHEEL[1], 0.3, Math.PI / 2, 0, 0), 0x8b929b);
  kit.plates.add(0.62, 0.15, [WHEEL[0] - 0.72, WHEEL[1] + 0.02, 0.17], label('Blade angle', '', { font: BODY }), { px: 300 });
  kit.colliders.push(boxCollider(BOARD.x, 1.5, 0.2, BOARD.w + 0.2, 3, 0.7));

  // the wind sock on the board's right-hand post, blown out the way the wind goes
  const sockAt: P3 = [BOARD.x + 0.95, 3.62, 0.12];
  kit.steel.box(0.04, 0.45, 0.04, sockAt[0], 3.42, sockAt[2], dark);
  for (let k = 0; k < 4; k++) {
    const g = new THREE.CylinderGeometry(0.115 - k * 0.018, 0.133 - k * 0.018, 0.17, 14, 1, true);
    g.rotateX(Math.PI / 2);
    g.rotateX(0.1);
    g.translate(0, -0.02 * k, 0.12 + k * 0.17);
    kit.paint.add(place(g, ...sockAt, 0, WIND * RAD, 0), k % 2 ? 0xf4f1e8 : 0xe2661f);
  }

  // the rack: a trough and a rail that the blades lean on
  const rackX = 3.75;
  kit.timber.box(2.14, 0.2, 0.36, rackX, RACK_Y - 0.1, RACK_Z, 0x7a5a3c);
  for (const s of [-1, 1]) {
    kit.timber.beam([rackX + s * 1.09, 0, RACK_Z + 0.42], [rackX + s * 1.09, RACK_Y + 1.5, RACK_Z - 0.26], 0.08, 0x7a5a3c);
    kit.timber.beam([rackX + s * 1.09, 0, RACK_Z - 0.75], [rackX + s * 1.09, RACK_Y + 1.42, RACK_Z - 0.26], 0.07, 0x7a5a3c);
  }
  kit.timber.box(2.2, 0.07, 0.05, rackX, RACK_Y + 1.4, RACK_Z - 0.29, 0x7a5a3c);
  kit.colliders.push(boxCollider(rackX, 1.1, RACK_Z - 0.15, 2.3, 2.2, 1.2));
  for (const n of COUNTS) kit.plates.add(n === 6 ? 0.7 : 0.44, 0.18, [SET_X[n], RACK_Y - 0.1, RACK_Z + 0.186], label(`${n} blades`, '', { font: FONT }), { px: 330 });

  /* ---- the solid parts that move ---- */
  const drop = POLE.y - HUB;
  const movers = new Movers(
    [
      // 0: the head with its generator, its hub and the tail pole; its own +z is the way the pole points
      [
        rod(0.17, 0.95, 0, 0, 0, 0xe6eaee, Math.PI / 2, 0, 20),
        tint(place(new THREE.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0.47, Math.PI / 2, 0, 0), 0xe6eaee),
        rod(0.12, 0.16, 0, 0, -0.54, dark, Math.PI / 2, 0, 18),
        rod(0.13, 0.14, 0, 0, -AHEAD, 0xc92a2a, Math.PI / 2, 0, 18),
        tint(place(new THREE.ConeGeometry(0.13, 0.22, 18), 0, 0, -AHEAD - 0.18, -Math.PI / 2, 0, 0), 0xc92a2a),
        bar([0, -0.06, 0.3], [0, drop, POLE.out], 0.075, 0x8a6a48),
        bar([0, -0.22, 0.02], [0, drop * 0.46 - 0.06, POLE.out * 0.5], 0.03, 0x8b929b),
        box(0.62, 0.05, 0.05, 0, drop, POLE.out, 0xe2a51f),
        ball(0.11, 0, drop, POLE.out + 0.03, 0xe2a51f),
      ],
      // 1: the hand wheel that sets the blades' angle
      [
        tint(new THREE.TorusGeometry(0.25, 0.024, 8, 32), 0xe2a51f),
        ...[0, 1, 2].map((k) => box(0.48, 0.03, 0.022, 0, 0, 0, 0x8b929b, 0, 0, (k * Math.PI) / 3)),
        rod(0.05, 0.05, 0, 0, 0.01, 0x8b929b, Math.PI / 2, 0, 14),
        rod(0.022, 0.1, 0, 0.25, 0.06, 0x23262d, Math.PI / 2, 0, 10),
      ],
    ],
    { at: [0, 2, 0], radius: 4.4 },
    { roughness: 0.42 },
  );
  object.add(movers.mesh);

  /* ---- the blades ---- */
  const bladeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02, side: THREE.DoubleSide });
  const blades = new THREE.InstancedMesh(merge([bladeGeometry()]), bladeMat, 11);
  blades.boundingSphere = new THREE.Sphere(new THREE.Vector3(1.5, 2.4, 0), 5);
  object.add(blades);
  const first: Record<Count, number> = { 2: 0, 3: 2, 6: 5 };
  /** how far each set is on its way from the rack (0) to the hub (1) */
  const place01: Record<Count, number> = { 2: 0, 3: 1, 6: 0 };

  /* ---- the board ---- */
  const canvas = document.createElement('canvas');
  canvas.width = PX;
  canvas.height = PY;
  const c2d = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const boardMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const boardGeo = new THREE.PlaneGeometry(BOARD.w, BOARD.h);
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(BOARD.x, BOARD.y, BOARD.z);
  object.add(board);
  let shown = '';
  const drawBoard = (m: TurbineModel): void => {
    const all = Math.round(m.inWind / 10) * 10;
    const most = Math.round((m.inWind * BETZ) / 10) * 10;
    const got = Math.round(m.caught / 10) * 10;
    const lit = Math.min(LAMPS, Math.floor((m.caught + 1) / LAMP));
    const key = `${all},${got},${lit},${m.wind.toFixed(1)}`;
    if (key === shown) return;
    shown = key;
    const full = 3860;
    c2d.fillStyle = '#0c1626';
    c2d.fillRect(0, 0, PX, PY);
    c2d.textBaseline = 'middle';
    c2d.textAlign = 'left';
    c2d.fillStyle = '#ffffff';
    c2d.font = `800 ${PY * 0.1}px ${FONT}`;
    c2d.fillText('Wind turbine', PX * 0.04, PY * 0.085);
    c2d.textAlign = 'right';
    c2d.fillStyle = '#a9d8ff';
    c2d.fillText(`${m.wind.toFixed(1)} m/s`, PX * 0.96, PY * 0.085);
    const rows: [string, number, string][] = [
      ['In the wind', all, '#5fb2ff'],
      ['Most a turbine can catch', most, '#ffd86b'],
      ['Caught', got, '#4fe08a'],
    ];
    rows.forEach(([name, watts, ink], i) => {
      const y = PY * (0.2 + i * 0.195);
      c2d.textAlign = 'left';
      c2d.fillStyle = '#dfe8f2';
      c2d.font = `600 ${PY * 0.072}px ${BODY}`;
      c2d.fillText(name, PX * 0.04, y);
      c2d.textAlign = 'right';
      c2d.font = `700 ${PY * 0.08}px ${BODY}`;
      c2d.fillText(`${watts} W`, PX * 0.96, y);
      c2d.fillStyle = '#1e3048';
      c2d.fillRect(PX * 0.04, y + PY * 0.045, PX * 0.92, PY * 0.062);
      c2d.fillStyle = ink;
      c2d.fillRect(PX * 0.04, y + PY * 0.045, PX * 0.92 * Math.min(1, watts / full), PY * 0.062);
    });
    c2d.textAlign = 'left';
    c2d.fillStyle = '#dfe8f2';
    c2d.font = `600 ${PY * 0.066}px ${BODY}`;
    c2d.fillText(`Lamps of ${LAMP} W`, PX * 0.04, PY * 0.89);
    for (let k = 0; k < LAMPS; k++) {
      c2d.beginPath();
      c2d.arc(PX * (0.47 + k * 0.066), PY * 0.89, PY * 0.04, 0, Math.PI * 2);
      c2d.fillStyle = k < lit ? '#ffe28a' : '#26364c';
      c2d.fill();
      c2d.lineWidth = 3;
      c2d.strokeStyle = k < lit ? '#fff7d8' : '#4a5d78';
      c2d.stroke();
    }
    tex.needsUpdate = true;
  };

  /* ---- what the hand finds ---- */
  const g = new Grips(object);
  const grips: TurbineRig['grips'] = {
    pole: g.add(0.5, 0.4, 0.5),
    wheel: g.add(0.56, 0.56, 0.2, ...WHEEL),
    sets: {
      2: g.add(0.34, 1.9, 0.3, SET_X[2], RACK_Y + 0.95, RACK_Z - 0.1),
      3: g.add(0.48, 1.9, 0.3, SET_X[3], RACK_Y + 0.95, RACK_Z - 0.1),
      6: g.add(0.9, 1.9, 0.3, SET_X[6], RACK_Y + 0.95, RACK_Z - 0.1),
    },
  };

  let spin = 0.5;
  const M = new THREE.Matrix4();
  const N = new THREE.Matrix4();
  const P = [new THREE.Vector3(), new THREE.Vector3()];
  const Q = [new THREE.Quaternion(), new THREE.Quaternion()];
  const S = new THREE.Vector3(1, 1, 1);
  const E = new THREE.Euler();
  const rig: TurbineRig = {
    root: object,
    wind: WIND,
    hub: { y: HUB, ahead: AHEAD },
    wheel: WHEEL,
    grips,
    taken: false,
    carried: null,
    set(model, dt) {
      const yaw = (WIND + model.head) * RAD;
      spin += model.fitting > 0 ? 0 : model.spin * dt;
      movers.set(0, { y: HUB, ry: yaw });
      // one turn of the wheel is 30° of the blades
      movers.set(1, { x: WHEEL[0], y: WHEEL[1], z: WHEEL[2], rz: -(model.blades / 30) * 2 * Math.PI });
      grips.pole.position.set(Math.sin(yaw) * POLE.out, POLE.y, Math.cos(yaw) * POLE.out);
      for (const n of COUNTS) {
        const goal = model.count === n ? 1 : 0;
        place01[n] = dt === 0 ? goal : place01[n] + Math.sign(goal - place01[n]) * Math.min(Math.abs(goal - place01[n]), dt / 0.75);
        const k = place01[n] * place01[n] * (3 - 2 * place01[n]);
        const by = rig.carried?.count === n ? rig.carried.by : null;
        for (let i = 0; i < n; i++) {
          // on the rack: upright side by side, leaning back a little
          E.set(-0.13, 0.95, 0);
          P[0].set(SET_X[n] + (i - (n - 1) / 2) * 0.14 + (by?.[0] ?? 0), RACK_Y - 0.08 + (by?.[1] ?? 0), RACK_Z - 0.02 + (by?.[2] ?? 0));
          Q[0].setFromEuler(E);
          // on the hub: round the axis, then turned about its own length so that its front edge points into the wind
          M.makeRotationY(yaw).setPosition(0, HUB, 0);
          M.multiply(N.makeTranslation(0, 0, -AHEAD)).multiply(N.makeRotationZ(spin + (i * 2 * Math.PI) / n)).multiply(N.makeRotationY(-model.blades * RAD));
          M.decompose(P[1], Q[1], S);
          P[0].lerp(P[1], k);
          Q[0].slerp(Q[1], k);
          blades.setMatrixAt(first[n] + i, M.compose(P[0], Q[0], S.set(1, 1, 1)));
        }
      }
      blades.instanceMatrix.needsUpdate = true;
      drawBoard(model);
    },
  };
  const idle = new TurbineModel();
  rig.set(idle, 0);

  return {
    object,
    rig,
    shot: { position: [0.2, 2.4, 9], target: [0.2, 3.05, 0], fov: 48 },
    update(dt) {
      if (rig.taken) return;
      idle.step(dt);
      rig.set(idle, dt);
    },
    dispose() {
      movers.dispose();
      g.dispose();
      blades.geometry.dispose();
      blades.dispose();
      bladeMat.dispose();
      boardGeo.dispose();
      boardMat.dispose();
      tex.dispose();
    },
  };
}
