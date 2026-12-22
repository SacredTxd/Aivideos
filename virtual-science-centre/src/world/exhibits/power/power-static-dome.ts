// The dome generator: a crank turns a roller, a rubber belt runs over it up into a metal dome, and a model head
// with hair sits on the dome. A foil ball on a thread and an earthed metal ball each slide along a rail towards
// the dome. Small blue bars stand for the extra electrons (a model: each bar is a great many electrons).
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface DomePose {
  /** charge on the dome, 0 to 100 */
  charge: number;
  /** hair: 0 lying flat, 1 standing straight out */
  lift: number;
  /** the foil ball's stand on its rail: 0 parked, 1 at the dome */
  ballAt: number;
  /** the foil ball: -1 touching the dome, 0 hanging straight, +1 pushed far away */
  swing: number;
  ballCharged: boolean;
  /** the earthed ball on its rail: 0 parked, 1 touching the dome */
  wandAt: number;
  /** which side of the belt is travelling up (-1 left, 1 right) or 0 while the crank is still, and how far its marks have moved (0..1, repeating) */
  beltSide: number;
  beltPhase: number;
  /** which answer card is marked */
  choice: 'stays' | 'away' | null;
}

export interface DomeRig {
  /** the crank's grip, the foil ball's stand, the earthed ball's handle and the two answer cards: what the hand takes hold of */
  crank: THREE.Object3D;
  ballKnob: THREE.Object3D;
  wandGrip: THREE.Object3D;
  cards: { stays: THREE.Object3D; away: THREE.Object3D };
  /** the middle of the crank's circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the line both stands slide along (a point on it and its direction, to the visitor's right), in world space */
  rail(origin: THREE.Vector3, dir: THREE.Vector3): void;
  /** metres along the rail of each handle, for its stand's place (0..1), and the other way round */
  ballX(at: number): number;
  ballAtX(x: number): number;
  wandX(at: number): number;
  wandAtX(x: number): number;
  setCrank(angle: number): void;
  pose(p: DomePose): void;
  /** the two ends of the gap between the earthed ball and the dome, in world space */
  sparkEnds(a: THREE.Vector3, b: THREE.Vector3): void;
  tags: { dome: THREE.Object3D; hair: THREE.Object3D; ball: THREE.Object3D; wand: THREE.Object3D; belt: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const DOME_AT = new THREE.Vector3(-0.2, 1.5, 0);
const DOME_R = 0.36;
const HEAD_AT = new THREE.Vector3(-0.2, 2.0, 0);
const HEAD_R = 0.16;
const ROLLER_Y = 0.66;
const TOP = 0.5;
const THREAD = 0.6;
const PIVOT_Y = 2.1;
/** how high on its post the foil ball's stand is held */
const KNOB_Y = 1.0;
const FOIL_R = 0.07;
const EARTH_R = 0.1;
/** the gap between the earthed ball and the dome when it is parked, in metres (the model's 40 cm) */
const PARKED_GAP = 0.4;
const STEEL = 0x8b929b;
const DARK = 0x2f353d;
const YELLOW = 0xe2a51f;
const ELECTRON = 0x2f6fd6;
const HAIRS = 40;
const DOME_MARKS = 22;

export function build(kit: ExhibitKit): Exhibit<DomeRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(3.0, TOP, 1.6, 0, TOP / 2, 0, 0xb9b4a8);
  kit.stone.box(3.12, 0.08, 1.72, 0, 0.04, 0, 0x8f8b85);
  // the slots the two stands slide in
  kit.paint.box(0.86, 0.012, 0.07, 0.99, TOP + 0.006, 0, DARK);
  kit.paint.box(0.62, 0.012, 0.07, -1.18, TOP + 0.006, 0, DARK);
  // the generator: a pale board behind the belt, the belt's two runs, two posts that carry the dome
  kit.paint.box(0.62, 0.72, 0.04, DOME_AT.x, TOP + 0.36, -0.2, 0xe9e4d8);
  for (const dx of [-0.1, 0.1]) kit.paint.box(0.016, 0.56, 0.22, DOME_AT.x + dx, ROLLER_Y + 0.28, 0, 0x30343a);
  for (const dx of [-0.24, 0.24]) kit.steel.cyl(0.024, 0.024, 0.7, DOME_AT.x + dx, TOP, -0.2, STEEL, 10);
  for (const dx of [-0.19, 0.19]) kit.paint.box(0.04, 0.26, 0.1, DOME_AT.x + dx, TOP + 0.13, -0.02, 0x3a4150);
  kit.steel.add(place(new THREE.SphereGeometry(DOME_R, 28, 18), DOME_AT.x, DOME_AT.y, DOME_AT.z), 0xd3d9de);
  // the model head: touching the dome, so charge can move onto it
  kit.paint.cyl(0.07, 0.085, 0.1, HEAD_AT.x, DOME_AT.y + DOME_R - 0.03, 0, 0xd8d0c2, 12);
  kit.paint.add(place(new THREE.SphereGeometry(HEAD_R, 20, 14), HEAD_AT.x, HEAD_AT.y, HEAD_AT.z, 0, 0, 0, [1, 1.1, 1]), 0xd8d0c2);
  for (const dx of [-0.055, 0.055]) kit.paint.add(place(new THREE.SphereGeometry(0.017, 8, 6), HEAD_AT.x + dx, HEAD_AT.y + 0.01, HEAD_R - 0.012), 0x2b2118);
  // the charge meter: a scale on a post, with a bead that climbs it
  const METER = { x: -1.02, z: -0.52, y0: 0.98, y1: 1.78, mid: 1.38 };
  kit.steel.cyl(0.02, 0.02, 0.4, METER.x, TOP, METER.z, STEEL, 8);
  kit.paint.box(0.36, 1.06, 0.04, METER.x, METER.mid, METER.z, 0x3a4150);
  kit.plates.add(0.32, 1.02, [METER.x, METER.mid, METER.z + 0.022], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.strokeStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${w * 0.115}px ${FONT}`;
    c.fillText('Charge on', w * 0.5, h * 0.035);
    c.fillText('the dome', w * 0.5, h * 0.075);
    // the scale runs from y0 to y1 in the exhibit: 0 at the bottom, 100 at the top
    const top = h * (1 - (METER.y1 - (METER.mid - 0.51)) / 1.02);
    const bottom = h * (1 - (METER.y0 - (METER.mid - 0.51)) / 1.02);
    c.lineWidth = Math.max(2, w * 0.012);
    c.beginPath();
    c.moveTo(w * 0.62, top);
    c.lineTo(w * 0.62, bottom);
    c.stroke();
    c.textAlign = 'right';
    c.font = `700 ${w * 0.11}px ${BODY}`;
    for (let i = 0; i <= 10; i++) {
      const y = bottom + ((top - bottom) * i) / 10;
      c.beginPath();
      c.moveTo(w * (i % 2 ? 0.55 : 0.48), y);
      c.lineTo(w * 0.62, y);
      c.stroke();
      if (i % 2 === 0) c.fillText(`${i * 10}`, w * 0.43, y);
    }
    c.textAlign = 'center';
    c.fillText('% of full', w * 0.5, h * 0.965);
  });
  // lettering on the front: the name, and the two answer cards
  kit.plates.add(1.2, 0.3, [-0.82, 0.27, 0.802], (c, w, h) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Dome generator', w / 2, h * 0.36);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bfe6f0';
    c.fillText('Turn the crank to charge the dome', w / 2, h * 0.76);
  });
  const card = (answer: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#fbf3d6';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8a6d1c';
    c.lineWidth = h * 0.05;
    c.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
    c.fillStyle = '#3d3210';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${h * 0.15}px ${BODY}`;
    c.fillText('After it touches the dome,', w / 2, h * 0.22);
    c.fillText('the foil ball will', w / 2, h * 0.4);
    c.font = `800 ${h * 0.2}px ${FONT}`;
    c.fillText(answer, w / 2, h * 0.7);
  };
  // the two answer cards stand on a low sloping desk at the front
  const CARDS = { stays: 0.5, away: 1.16 };
  const DESK = { y: 0.67, z: 0.6, tilt: -0.8 };
  for (const x of [CARDS.stays, CARDS.away]) {
    const back = new THREE.BoxGeometry(0.64, 0.36, 0.03);
    back.rotateX(DESK.tilt);
    kit.paint.add(back.translate(x, DESK.y - 0.014, DESK.z - 0.014), 0x3a4150);
    kit.steel.box(0.03, DESK.y - TOP, 0.03, x, (DESK.y + TOP) / 2, DESK.z - 0.08, STEEL);
  }
  kit.plates.add(0.6, 0.32, [CARDS.stays, DESK.y, DESK.z], card('cling to the dome'), { rx: DESK.tilt });
  kit.plates.add(0.6, 0.32, [CARDS.away, DESK.y, DESK.z], card('be pushed away'), { rx: DESK.tilt });
  // the earth sign beside the earthed ball's slot
  kit.plates.add(0.2, 0.2, [-1.18, TOP + 0.004, 0.22], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.lineWidth = h * 0.07;
    c.beginPath();
    c.moveTo(w * 0.5, h * 0.12);
    c.lineTo(w * 0.5, h * 0.48);
    for (const [half, y] of [[0.34, 0.48], [0.22, 0.64], [0.1, 0.8]] as const) {
      c.moveTo(w * (0.5 - half), h * y);
      c.lineTo(w * (0.5 + half), h * y);
    }
    c.stroke();
  }, { rx: -Math.PI / 2 });
  kit.colliders.push(boxCollider(0, 1.0, 0, 3.1, 2.0, 1.7));

  /* ---- the crank: roller, shaft, arm and grip, one mesh ---- */
  const crankParts: THREE.BufferGeometry[] = [];
  crankParts.push(tint(place(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 20), 0, 0, 0, Math.PI / 2), 0x6c737c));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    crankParts.push(tint(place(new THREE.BoxGeometry(0.03, 0.075, 0.012), Math.sin(a) * 0.052, Math.cos(a) * 0.052, 0.122, 0, 0, -a), 0xf1ede2));
  }
  crankParts.push(tint(place(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), 0, 0, 0.36, Math.PI / 2), STEEL));
  crankParts.push(tint(place(new THREE.BoxGeometry(0.05, 0.19, 0.03), 0, 0.075, 0.58), DARK));
  crankParts.push(tint(place(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 12), 0, 0.15, 0.67, Math.PI / 2), YELLOW));
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
  const crank = new THREE.Mesh(merge(crankParts), metal);
  crank.position.set(DOME_AT.x, ROLLER_Y, 0);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
  const crankGrip = proxy(0.13, 0.13, 0.2);
  crankGrip.position.set(0, 0.15, 0.67);
  crank.add(crankGrip);
  const axle = new THREE.Object3D();
  axle.position.set(DOME_AT.x, ROLLER_Y, 0.67);
  object.add(crank, axle);

  /* ---- the hair: every strand is one instance ---- */
  const strand = new THREE.BoxGeometry(0.011, 0.27, 0.011).translate(0, 0.135, 0);
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.8 });
  const hair = new THREE.InstancedMesh(strand, hairMat, HAIRS);
  hair.frustumCulled = false;
  const roots: { n: THREE.Vector3; flat: THREE.Vector3; vary: number }[] = [];
  for (let i = 0; i < HAIRS; i++) {
    // three rings round the crown; none over the face
    const ring = i % 3;
    const polar = [0.5, 0.95, 1.4][ring];
    const round = (Math.floor(i / 3) / Math.ceil(HAIRS / 3)) * Math.PI * 2 + ring * 0.4;
    const n = new THREE.Vector3(Math.sin(polar) * Math.sin(round), Math.cos(polar), Math.sin(polar) * Math.cos(round));
    if (n.z > 0.72 && ring === 2) n.set(Math.sin(polar) * Math.sin(round + 1.1), Math.cos(polar), Math.sin(polar) * Math.cos(round + 1.1));
    // lying flat, a strand runs down the head from its root
    const flat = new THREE.Vector3(Math.cos(polar) * (n.x / Math.sin(polar)), -Math.sin(polar), Math.cos(polar) * (n.z / Math.sin(polar)));
    roots.push({ n, flat, vary: 0.82 + ((i * 37) % 11) / 30 });
  }
  object.add(hair);

  /* ---- everything else that moves: balls, rods, knobs and the electron marks, as stretched spheres in one mesh ---- */
  const BITS = 11 + DOME_MARKS + 3 + 6;
  const bitMat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25 });
  const bits = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), bitMat, BITS);
  bits.frustumCulled = false;
  const colour = new THREE.Color();
  const paint = (i: number, hex: number) => bits.setColorAt(i, colour.setHex(hex));
  const FOIL = 0xd9dde2;
  [FOIL, 0xf1ede2, STEEL, STEEL, YELLOW, 0xc9ced4, STEEL, YELLOW, STEEL, 0xc0392b, 0x2e9c5a].forEach((hex, i) => paint(i, hex));
  for (let i = 11; i < BITS; i++) paint(i, ELECTRON);
  object.add(bits);
  // where the dome's marks go: spread over the half that faces the visitor
  const domeSpots: THREE.Vector3[] = [];
  for (let k = 0; domeSpots.length < DOME_MARKS && k < 200; k++) {
    const y = 1 - (2 * (k + 0.5)) / 60;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = k * 2.399963;
    const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (p.z > 0.12 && Math.abs(p.y) < 0.9) domeSpots.push(p.multiplyScalar(DOME_R + 0.012).add(DOME_AT));
  }

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const D = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const NOQ = new THREE.Quaternion();
  /** a sphere stretched to (sx, sy, sz) half-sizes at a point */
  const blob = (i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, q = NOQ) => bits.setMatrixAt(i, M.compose(P.set(x, y, z), q, S.set(sx, sy, sz)));
  /** a thin rod from one point to another */
  const rod = (i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) => {
    D.set(bx - ax, by - ay, bz - az);
    const len = D.length();
    Q.setFromUnitVectors(UP, D.normalize());
    bits.setMatrixAt(i, M.compose(P.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q, S.set(r, len / 2, r)));
  };

  // unseen blocks the hand takes hold of
  const ballKnob = proxy(0.2, 0.2, 0.2);
  const wandGrip = proxy(0.26, 0.16, 0.16);
  const stays = proxy(0.6, 0.26, 0.24);
  stays.position.set(CARDS.stays, DESK.y, DESK.z);
  const away = proxy(0.6, 0.26, 0.24);
  away.position.set(CARDS.away, DESK.y, DESK.z);
  object.add(ballKnob, wandGrip, stays, away);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = { dome: tag(0.24, 1.16, 0.3), hair: tag(HEAD_AT.x, 2.52, 0), ball: tag(1, 1.3, 0), wand: tag(-1.1, 1.76, 0), belt: tag(DOME_AT.x - 0.44, 0.92, 0.2) };

  const ballX = (at: number) => 1.0 - at * 0.64 + 0.3;
  const wandX = (at: number) => DOME_AT.x - DOME_R - EARTH_R - (1 - at) * PARKED_GAP - 0.32;
  let wandBall = wandX(0) + 0.32;
  let knobs = YELLOW;

  const pose = (p: DomePose) => {
    /* hair */
    for (let i = 0; i < HAIRS; i++) {
      const r = roots[i];
      const t = Math.max(0, Math.min(1, p.lift * r.vary));
      D.copy(r.flat).lerp(r.n, t).normalize();
      Q.setFromUnitVectors(UP, D);
      hair.setMatrixAt(i, M.compose(P.copy(r.n).multiplyScalar(HEAD_R).add(HEAD_AT), Q, S.set(1, 1, 1)));
    }
    hair.instanceMatrix.needsUpdate = true;

    /* the foil ball on its stand */
    const s = 1.0 - p.ballAt * 0.64;
    const touch = Math.asin(Math.max(-1, Math.min(1, (DOME_AT.x + DOME_R + FOIL_R - s) / THREAD)));
    const a = p.swing < 0 ? -p.swing * touch : p.swing * 0.52;
    const bx = s + Math.sin(a) * THREAD;
    const by = PIVOT_Y - Math.cos(a) * THREAD;
    blob(0, bx, by, 0, FOIL_R, FOIL_R, FOIL_R);
    rod(1, s, PIVOT_Y, 0, bx, by, 0, 0.004);
    rod(2, s + 0.3, TOP, 0, s + 0.3, PIVOT_Y + 0.03, 0, 0.018);
    rod(3, s + 0.3, PIVOT_Y, 0, s - 0.02, PIVOT_Y, 0, 0.012);
    blob(4, s + 0.3, KNOB_Y, 0, 0.075, 0.075, 0.075);
    ballKnob.position.set(s + 0.3, KNOB_Y, 0);
    tags.ball.position.set(bx + 0.02, by - 0.2, 0);

    /* the earthed ball on its stand */
    const gx = wandX(p.wandAt);
    wandBall = gx + 0.32;
    blob(5, wandBall, DOME_AT.y, 0, EARTH_R, EARTH_R, EARTH_R);
    rod(6, wandBall, DOME_AT.y, 0, gx - 0.1, DOME_AT.y, 0, 0.014);
    blob(7, gx, DOME_AT.y, 0, 0.11, 0.036, 0.036);
    rod(8, gx + 0.14, TOP, 0, gx + 0.14, DOME_AT.y, 0, 0.016);
    wandGrip.position.set(gx, DOME_AT.y, 0);
    tags.wand.position.set(wandBall - 0.1, DOME_AT.y + 0.26, 0);

    /* the meter's bead and the mark on the chosen card */
    blob(9, METER.x + 0.05, METER.y0 + (METER.y1 - METER.y0) * (p.charge / 100), METER.z + 0.05, 0.06, 0.018, 0.018);
    if (p.choice) blob(10, CARDS[p.choice], DESK.y + 0.2, DESK.z - 0.16, 0.045, 0.045, 0.03);
    else blob(10, 0, -5, 0, 0.001, 0.001, 0.001);

    /* the electron marks: on the dome in step with its charge, on the foil ball once it has touched, on the belt while it runs */
    let n = 11;
    const shown = Math.round((p.charge / 100) * DOME_MARKS);
    for (let k = 0; k < shown; k++) {
      const q = domeSpots[k];
      blob(n++, q.x, q.y, q.z, 0.034, 0.009, 0.012);
    }
    if (p.ballCharged) for (const dy of [-0.032, 0, 0.032]) blob(n++, bx, by + dy, FOIL_R + 0.006, 0.03, 0.008, 0.01);
    if (p.beltSide !== 0)
      for (let k = 0; k < 6; k++) {
        const f = (k / 6 + p.beltPhase) % 1;
        blob(n++, DOME_AT.x + p.beltSide * 0.135, ROLLER_Y + 0.04 + f * 0.42, 0.12, 0.026, 0.008, 0.01);
      }
    bits.count = n;
    bits.instanceMatrix.needsUpdate = true;
  };
  const rest: DomePose = { charge: 0, lift: 0, ballAt: 0, swing: 0, ballCharged: false, wandAt: 0, beltSide: 0, beltPhase: 0, choice: null };
  pose(rest);
  if (bits.instanceColor) bits.instanceColor.needsUpdate = true;

  const m = new THREE.Matrix4();
  const rig: DomeRig = {
    crank: crankGrip,
    ballKnob,
    wandGrip,
    cards: { stays, away },
    axis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      m.copy(axle.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 1).normalize();
    },
    rail(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(0, KNOB_Y, 0).applyMatrix4(object.matrixWorld);
      dir.setFromMatrixColumn(object.matrixWorld, 0).normalize();
    },
    ballX,
    ballAtX: (x) => Math.max(0, Math.min(1, (1.3 - x) / 0.64)),
    wandX,
    wandAtX: (x) => Math.max(0, Math.min(1, 1 - (DOME_AT.x - DOME_R - EARTH_R - 0.32 - x) / PARKED_GAP)),
    setCrank(angle) {
      crank.rotation.z = angle;
    },
    pose,
    sparkEnds(a, b) {
      object.updateWorldMatrix(true, false);
      a.set(wandBall + EARTH_R, DOME_AT.y, 0).applyMatrix4(object.matrixWorld);
      b.set(DOME_AT.x - DOME_R, DOME_AT.y, 0).applyMatrix4(object.matrixWorld);
    },
    tags,
    setHighlight(on) {
      const next = on ? 0xffc93a : YELLOW;
      if (next === knobs) return;
      knobs = next;
      paint(4, next);
      paint(7, next);
      if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
    },
  };

  return {
    object,
    rig,
    // the station's panel covers the lower part of the screen, so the camera aims low and the exhibit sits in the upper part
    shot: { position: [0.6, 1.7, 5.8], target: [-0.05, 0.68, 0], fov: 46 },
    dispose() {
      crank.geometry.dispose();
      strand.dispose();
      bits.geometry.dispose();
      metal.dispose();
      hairMat.dispose();
      bitMat.dispose();
      unseen.dispose();
      for (const o of [crankGrip, ballKnob, wandGrip, stays, away]) o.geometry.dispose();
    },
  };
}
