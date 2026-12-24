// The stopping track: a ramp with four height marks, a flat track with a red brake line and a tape measure
// along it, a 50 kg kart, a flag that slides along the tape, and a graph board that gains a point for every run.
// Built around its own origin: the visitor stands on the +z side, the ramp is on the left and the kart runs
// to the right.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { STOP } from '../../../stations/data/fair/fair-stopping-track';
import { BODY, FONT } from '../../campus/base/signs';
import { Pieces, grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

export interface StopRig {
  /** the exhibit's own frame: x to the visitor's right, y up */
  root: THREE.Object3D;
  grips: { kart: THREE.Object3D; flag: THREE.Object3D };
  /** the foot of the ramp on the track's centre line, and the unit vector up the ramp */
  foot: THREE.Vector3;
  upRamp: THREE.Vector3;
  /** a point on the flag's rail level with the brake line (the tape's zero) */
  tapeZero: THREE.Vector3;
  /** the kart, a distance along the track from the foot of the ramp: negative up the ramp */
  setKart(u: number): void;
  /** the flag, metres along the tape from the brake line */
  setFlag(distance: number): void;
  /** the points on the graph: speed in m/s and braking distance in m */
  setPoints(points: { speed: number; distance: number }[]): void;
  tags: { kart: THREE.Object3D; flag: THREE.Object3D; points: THREE.Object3D[] };
  busy: boolean;
}

const DECK = 0.3;
const WIDTH = 0.9;
const FOOT_X = -2.9;
const COS = Math.sqrt(1 - STOP.slope * STOP.slope);
const THETA = Math.asin(STOP.slope);
/** the ramp goes a little past the highest mark */
const RAMP = STOP.heights[STOP.heights.length - 1] / STOP.slope + 0.75;
const FLAT = 7.75;
const BRAKE_X = FOOT_X + STOP.runIn;
const RAIL_Z = 0.72;
const GRAPH = { x: 1.6, z: -1.15, w: 2.7, h: 2.0, y: 2.0, v0: -0.98, perSpeed: 0.36, d0: 1.36, perMetre: 0.19 };
const DARK = 0x2c3035;
const STEEL = 0x8d9499;
const PURPLE = 0x8c2a98;
const YELLOW = 0xf2b824;
const RED = 0xd9412f;
const TEAL = 0x1f8f95;

export function build(kit: ExhibitKit): Exhibit<StopRig> {
  const object = new THREE.Group();

  /* ---- the track: a ramp on the left, then the flat ---- */
  const side = new THREE.Shape();
  side.moveTo(FOOT_X - RAMP * COS, 0);
  side.lineTo(FOOT_X - RAMP * COS, DECK + RAMP * STOP.slope);
  side.lineTo(FOOT_X, DECK);
  side.lineTo(FOOT_X + FLAT, DECK);
  side.lineTo(FOOT_X + FLAT, 0);
  side.closePath();
  kit.paint.add(new THREE.ExtrudeGeometry(side, { depth: WIDTH, bevelEnabled: false }).translate(0, 0, -WIDTH / 2), 0x59606b);
  // two wheel tracks painted along it, and the buffer at the end
  for (const z of [-0.3, 0.3]) {
    kit.paint.box(FLAT, 0.01, 0.12, FOOT_X + FLAT / 2, DECK + 0.005, z, 0x3c424b);
    kit.paint.add(place(new THREE.BoxGeometry(RAMP, 0.01, 0.12), FOOT_X - (RAMP / 2) * COS, DECK + (RAMP / 2) * STOP.slope + 0.005, z, 0, 0, -THETA), 0x3c424b);
  }
  kit.paint.box(0.16, 0.5, WIDTH, FOOT_X + FLAT - 0.08, DECK + 0.25, 0, PURPLE);
  // the brake line, and its sign behind the track
  kit.paint.box(0.07, 0.012, WIDTH, BRAKE_X, DECK + 0.007, 0, RED);
  kit.steel.box(0.05, 2.0, 0.05, BRAKE_X, 1.0, -WIDTH / 2 - 0.06, DARK);
  kit.paint.box(1.5, 0.38, 0.04, BRAKE_X, 2.1, -WIDTH / 2 - 0.06, RED);
  kit.plates.add(1.44, 0.32, [BRAKE_X, 2.1, -WIDTH / 2 - 0.035], (c, w, h) => {
    c.fillStyle = '#d9412f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.font = `800 ${h * 0.5}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, 'BRAKES ON: 100 N', w / 2, h * 0.54, w * 0.92);
  }, { px: 200 });
  // the height marks: a post behind the ramp at each, with its height on a plate
  for (const h of STOP.heights) {
    const along = h / STOP.slope;
    const x = FOOT_X - along * COS;
    const y = DECK + h;
    kit.steel.box(0.04, y + 0.95, 0.04, x, (y + 0.95) / 2, -WIDTH / 2 - 0.05, DARK);
    kit.paint.box(0.5, 0.2, 0.03, x, y + 0.86, -WIDTH / 2 - 0.05, YELLOW);
    kit.paint.add(place(new THREE.BoxGeometry(0.05, 0.012, WIDTH), x, y + 0.007, 0, 0, 0, -THETA), YELLOW);
    kit.plates.add(0.46, 0.17, [x, y + 0.86, -WIDTH / 2 - 0.03], (c, w, hh) => {
      c.fillStyle = '#f2b824';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#14213a';
      c.font = `800 ${hh * 0.66}px ${BODY}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`${h.toFixed(2)} m`, w / 2, hh * 0.55);
    }, { px: 220 });
  }
  // the tape along the front of the track: zero at the brake line
  const TAPE = { from: -0.25, to: STOP.flagMax + 0.25, h: 0.24 };
  kit.plates.add(
    TAPE.to - TAPE.from,
    TAPE.h,
    [BRAKE_X + (TAPE.from + TAPE.to) / 2, DECK - TAPE.h / 2 - 0.02, WIDTH / 2 + 0.004],
    (c, w, h) => {
      const x = (metres: number) => ((metres - TAPE.from) / (TAPE.to - TAPE.from)) * w;
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#d9412f';
      c.fillRect(x(0) - 2, 0, 4, h);
      c.strokeStyle = '#14213a';
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.font = `800 ${h * 0.5}px ${BODY}`;
      for (let i = 0; i <= STOP.flagMax * 4; i++) {
        const metres = i / 4;
        const whole = i % 4 === 0;
        c.lineWidth = whole ? 3 : 1.5;
        c.beginPath();
        c.moveTo(x(metres), 0);
        c.lineTo(x(metres), h * (whole ? 0.42 : i % 2 === 0 ? 0.3 : 0.18));
        c.stroke();
        if (whole) c.fillText(`${metres} m`, x(metres), h * 0.94);
      }
    },
    { px: 240 },
  );
  // the rail the flag slides on
  kit.steel.box(STOP.flagMax + 0.3, 0.04, 0.05, BRAKE_X + STOP.flagMax / 2, 0.04, RAIL_Z, STEEL);
  kit.colliders.push(boxCollider(FOOT_X + (FLAT - RAMP * COS) / 2, 0.6, 0.1, FLAT + RAMP * COS, 1.2, WIDTH + 0.5));

  /* ---- the graph board, behind the flat track ---- */
  for (const x of [-1.1, 1.1]) kit.steel.box(0.07, GRAPH.y + GRAPH.h / 2, 0.07, GRAPH.x + x, (GRAPH.y + GRAPH.h / 2) / 2, GRAPH.z - 0.04, DARK);
  kit.paint.box(GRAPH.w + 0.1, GRAPH.h + 0.1, 0.045, GRAPH.x, GRAPH.y, GRAPH.z, 0x26303b);
  const gx = (speed: number) => GRAPH.v0 + speed * GRAPH.perSpeed;
  const gy = (metres: number) => GRAPH.d0 + metres * GRAPH.perMetre;
  kit.plates.add(
    GRAPH.w,
    GRAPH.h,
    [GRAPH.x, GRAPH.y, GRAPH.z + 0.026],
    (c, w, h) => {
      const px = w / GRAPH.w;
      const x = (metres: number) => w / 2 + metres * px;
      const y = (metres: number) => (GRAPH.y + GRAPH.h / 2 - metres) * px;
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#5a1c66';
      c.fillRect(0, 0, w, 0.24 * px);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${0.14 * px}px ${FONT}`;
      c.fillText('Braking distance against speed', w / 2, 0.13 * px);
      c.font = `700 ${0.085 * px}px ${BODY}`;
      for (let d = 0; d <= 7; d++) {
        c.strokeStyle = d === 0 ? '#14213a' : '#d3cdbd';
        c.lineWidth = d === 0 ? 3 : 1.5;
        c.beginPath();
        c.moveTo(x(gx(0)), y(gy(d)));
        c.lineTo(x(gx(6)), y(gy(d)));
        c.stroke();
        c.fillStyle = '#5b6577';
        c.textAlign = 'right';
        c.fillText(`${d}`, x(gx(0)) - 0.04 * px, y(gy(d)));
      }
      for (let v = 0; v <= 6; v++) {
        c.strokeStyle = v === 0 ? '#14213a' : '#d3cdbd';
        c.lineWidth = v === 0 ? 3 : 1.5;
        c.beginPath();
        c.moveTo(x(gx(v)), y(gy(0)));
        c.lineTo(x(gx(v)), y(gy(7)));
        c.stroke();
        c.fillStyle = '#5b6577';
        c.textAlign = 'center';
        c.fillText(`${v}`, x(gx(v)), y(gy(0)) + 0.075 * px);
      }
      c.fillStyle = '#14213a';
      c.fillText('speed at the brake line / m/s', x((gx(0) + gx(6)) / 2), y(gy(0)) + 0.19 * px);
      c.save();
      c.translate(x(gx(0)) - 0.2 * px, y((gy(0) + gy(7)) / 2));
      c.rotate(-Math.PI / 2);
      c.fillText('braking distance / m', 0, 0);
      c.restore();
    },
    { px: 230 },
  );
  kit.colliders.push(boxCollider(GRAPH.x, 1.2, GRAPH.z, GRAPH.w, 2.4, 0.3));

  /* ---- what moves: the kart; the flag and the points on the graph ---- */
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number) => parts.push(tint(g.index ? g.toNonIndexed() : g, colour));
  // the kart points to the right; its origin is on the track under its middle
  add(place(roundedBox(1.0, 0.12, 0.46, 0.04, 2), 0, 0.2, 0), TEAL);
  add(place(roundedBox(0.3, 0.16, 0.4, 0.05, 2), 0.36, 0.3, 0), TEAL);
  add(place(roundedBox(0.1, 0.36, 0.4, 0.04, 2), -0.3, 0.44, 0), DARK);
  add(place(roundedBox(0.34, 0.08, 0.38, 0.03, 2), -0.1, 0.3, 0), DARK);
  // the load that makes the mass up to 50 kg: a test dummy at the wheel
  add(place(roundedBox(0.22, 0.4, 0.3, 0.07, 2), -0.16, 0.54, 0), YELLOW);
  add(place(new THREE.SphereGeometry(0.11, 12, 8), -0.13, 0.86, 0), YELLOW);
  add(place(roundedBox(0.34, 0.07, 0.07, 0.03, 2), 0.04, 0.6, 0.12, 0, 0, -0.35), YELLOW);
  add(place(roundedBox(0.34, 0.07, 0.07, 0.03, 2), 0.04, 0.6, -0.12, 0, 0, -0.35), YELLOW);
  add(place(new THREE.TorusGeometry(0.1, 0.018, 6, 14), 0.2, 0.56, 0, 0, Math.PI / 2, 0), DARK);
  for (const x of [-0.34, 0.34]) for (const z of [-0.27, 0.27]) add(place(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 14), x, 0.12, z, Math.PI / 2), 0x1c1e21);
  // the pointer the tape and the height marks are read against: under the kart's middle, on the visitor's side
  add(place(new THREE.ConeGeometry(0.07, 0.16, 4), 0, 0.09, 0.3, Math.PI), 0xff6a1f);
  const kart = new THREE.Mesh(merge(parts), material);
  kart.castShadow = true;
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const kartGrip = grip(unseen, 1.2, 1.0, 0.7, 0, 0.5, 0);
  kart.add(kartGrip);
  const kartTag = new THREE.Object3D();
  kartTag.position.set(0, 1.12, 0);
  kart.add(kartTag);

  const plain = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 });
  const boxes = new Pieces(new THREE.BoxGeometry(1, 1, 1), plain, 2 + STOP.heights.length, [1, 1.6, 0], 5.6);
  const [POLE, PENNANT, DOT] = [0, 1, 2];
  boxes.colour(POLE, DARK);
  boxes.colour(PENNANT, YELLOW);
  for (let i = 0; i < STOP.heights.length; i++) boxes.colour(DOT + i, RED);
  const flagGrip = grip(unseen, 0.5, 1.2, 0.4);
  const flagTag = new THREE.Object3D();
  const pointTags = STOP.heights.map(() => {
    const o = new THREE.Object3D();
    object.add(o);
    return o;
  });
  object.add(kart, boxes.mesh, flagGrip, flagTag);

  const rig: StopRig = {
    root: object,
    grips: { kart: kartGrip, flag: flagGrip },
    foot: new THREE.Vector3(FOOT_X, DECK, 0),
    upRamp: new THREE.Vector3(-COS, STOP.slope, 0),
    tapeZero: new THREE.Vector3(BRAKE_X, 0.5, RAIL_Z),
    busy: false,
    setKart(u) {
      if (u >= 0) {
        kart.position.set(FOOT_X + u, DECK, 0);
        kart.rotation.z = 0;
      } else {
        kart.position.set(FOOT_X + u * COS, DECK - u * STOP.slope, 0);
        // the kart tips onto the ramp over its first half metre
        kart.rotation.z = -THETA * Math.min(1, -u / 0.5);
      }
    },
    setFlag(distance) {
      const x = BRAKE_X + distance;
      boxes.set(POLE, x, 0.6, RAIL_Z, 0.03, 1.1, 0.03);
      boxes.set(PENNANT, x + 0.16, 1.03, RAIL_Z, 0.32, 0.2, 0.015);
      flagGrip.position.set(x + 0.05, 0.62, RAIL_Z);
      flagTag.position.set(x + 0.1, 1.2, RAIL_Z);
    },
    setPoints(points) {
      for (let i = 0; i < STOP.heights.length; i++) {
        const p = points[i];
        if (!p) {
          boxes.hide(DOT + i);
          continue;
        }
        const x = GRAPH.x + gx(p.speed);
        const y = gy(p.distance);
        boxes.set(DOT + i, x, y, GRAPH.z + 0.045, 0.085, 0.085, 0.02, 0, 0, Math.PI / 4);
        pointTags[i].position.set(x, y + 0.07, GRAPH.z + 0.05);
      }
    },
    tags: { kart: kartTag, flag: flagTag, points: pointTags },
  };
  rig.setKart(0);
  rig.setFlag(0);
  rig.setPoints([]);

  return {
    object,
    rig,
    // The game puts the shot's target in the middle of the screen that the panel leaves free, which is under half
    // of its height: the tape at the bottom and the graph at the top both have to fit in that band.
    shot: { position: [0.2, 2.5, 10.6], target: [0.2, 1.7, 0], fov: 38 },
    dispose() {
      material.dispose();
      plain.dispose();
      unseen.dispose();
      kart.geometry.dispose();
      kartGrip.geometry.dispose();
      flagGrip.geometry.dispose();
      boxes.dispose();
    },
  };
}
