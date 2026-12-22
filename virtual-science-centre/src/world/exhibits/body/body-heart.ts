// The hand pumps at the foot of the giant heart: a board with a working model of the double circulation and
// two rubber bulbs on the bench in front of it. One bulb squeezes the two atria, the other the two ventricles.
// Beads of blood stand in the chambers, the lungs and the body, and move on when the simulation says so;
// four valves open and shut. The heart on the board is drawn as seen from the front, like the giant heart
// behind it: its right side is on the visitor's left.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import type { Place, Pump } from '../../../stations/sims/body/body-heart.model';
import { HEARTPUMP } from '../../../stations/data/body/body-heart';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** The board: its size, the height of its lower edge and where its face is. */
export const BOARD = { w: 2.8, h: 1.9, bottom: 0.84, face: -0.62 } as const;
const TOP = BOARD.bottom + BOARD.h;
/** Where a lot of blood rests in each place, on the board (x across, y up). */
export const HOME: Record<Place, [number, number]> = {
  RA: [-0.36, 2.02],
  RV: [-0.3, 1.55],
  lungs: [0, 2.5],
  LA: [0.36, 2.02],
  LV: [0.27, 1.55],
  body: [0, 1.08],
};
/** The way from each place to the next: points on the board, and how far the blood stands off it there (the aorta bridges the pulmonary veins). */
export const ROUTE: Record<Place, [number, number, number][]> = {
  RA: [[-0.36, 2.02, 0], [-0.36, 1.8, 0], [-0.3, 1.55, 0]],
  RV: [[-0.3, 1.55, 0], [-0.075, 1.66, 0], [-0.075, 2.3, 0], [-0.4, 2.3, 0], [-0.4, 2.5, 0], [0, 2.5, 0]],
  lungs: [[0, 2.5, 0], [0.8, 2.5, 0], [0.8, 2.02, 0], [0.36, 2.02, 0]],
  LA: [[0.36, 2.02, 0], [0.36, 1.8, 0], [0.27, 1.55, 0]],
  LV: [[0.27, 1.55, 0], [0.075, 1.66, 0], [0.075, 2.3, 0], [0.6, 2.3, 0], [0.8, 2.3, 0.07], [1.0, 2.3, 0], [1.08, 2.3, 0], [1.08, 1.08, 0], [0, 1.08, 0]],
  body: [[0, 1.08, 0], [-1.08, 1.08, 0], [-1.08, 2.02, 0], [-0.36, 2.02, 0]],
};
/** where the beads of a lot sit round its resting place */
export const NEST: [number, number][] = [[0, 0], [0.085, 0.01], [-0.08, -0.015], [0.01, -0.07], [0.04, 0.065], [-0.045, 0.06]];
/** where the four lots of blood stand when a visitor walks up; the first holds the marked cell */
const AT_REST: Place[] = ['RA', 'lungs', 'LA', 'body'];
/** how much bigger the marked cell is than the other beads */
export const MARKED = 1.75;
/** how far in front of the board's face the beads run */
const STAND_OFF = 0.05;
const BLUE = new THREE.Color(0x3f78d8);
const RED = new THREE.Color(0xd9483b);
const BENCH = 0.82;
const BULB = { atria: -0.55, ventricles: 0.55, z: 0.02, r: 0.16, travel: 0.15 } as const;

export interface HeartRig {
  root: THREE.Object3D;
  /** the two bulbs: the parts to take hold of */
  bulbs: Record<Pump, THREE.Object3D>;
  /** 0 at rest, 1 pressed right down */
  setBulb(which: Pump, squeeze: number): void;
  /** the top of a bulb at rest and the way it is pressed (down), in world space; it travels `bulbTravel` metres */
  bulbLine(which: Pump, origin: THREE.Vector3, dir: THREE.Vector3): void;
  bulbTravel: number;
  /** how many beads there are: four lots of `HEARTPUMP.beads` */
  beads: number;
  /** put bead i at a point on the board, `lift` off it, at a size (1 is plain) and a colour from deoxygenated (0) to oxygenated (1) */
  setBead(i: number, x: number, y: number, lift: number, size: number, oxygen: number): void;
  /** call once after the beads have been set for the frame */
  commit(): void;
  /** put every bead back where a visitor finds it */
  rest(): void;
  /** how far open the valves are, 0 to 1: the two between the atria and the ventricles, and the two at the arteries */
  setValves(atrioventricular: number, arterial: number): void;
  /** a point on the board, in world space */
  toWorld(out: THREE.Vector3, x: number, y: number, lift?: number): THREE.Vector3;
  setLive(on: boolean): void;
}

export function build(kit: ExhibitKit): Exhibit<HeartRig> {
  const object = new THREE.Group();
  const F = BOARD.face;

  /* ---- what never moves: the bench, the board and the bridge where the aorta crosses the pulmonary veins ---- */
  kit.paint.box(3.0, BENCH, 0.95, 0, BENCH / 2, -0.2, 0x8f2747);
  kit.steel.box(3.06, 0.04, 1.0, 0, BENCH + 0.02, -0.2, 0x2a2f38);
  kit.paint.box(BOARD.w + 0.1, BOARD.h + 0.1, 0.08, 0, BOARD.bottom + BOARD.h / 2, F - 0.045, 0x2a2f38);
  kit.colliders.push(boxCollider(0, 1.4, -0.2, 3.06, 2.8, 1.0));
  kit.paint.box(0.36, 0.115, 0.03, 0.8, 2.3, F + 0.034, 0xe2867b);
  for (const x of [BULB.atria, BULB.ventricles]) {
    kit.steel.cyl(0.19, 0.2, 0.035, x, BENCH + 0.03, BULB.z, 0x59626e, 20);
    // a hose from each bulb to the board
    kit.paint.beam([x, BENCH + 0.07, BULB.z - 0.18], [x, BENCH + 0.07, F + 0.02], 0.05, 0x3a3f48);
    kit.paint.beam([x, BENCH + 0.07, F + 0.03], [x, BOARD.bottom + 0.2, F + 0.03], 0.05, 0x3a3f48);
  }

  /* ---- the printed board ---- */
  const px = 280;
  kit.plates.add(BOARD.w, BOARD.h, [0, BOARD.bottom + BOARD.h / 2, F + 0.002], (c, W, H) => {
    const X = (x: number) => ((x + BOARD.w / 2) / BOARD.w) * W;
    const Y = (y: number) => ((TOP - y) / BOARD.h) * H;
    const S = (m: number) => (m / BOARD.w) * W;
    const DEOXY = '#b9cff3';
    const OXY = '#f6c3ba';
    c.fillStyle = '#fbf7f0';
    c.fillRect(0, 0, W, H);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const run = (pts: [number, number, number][], colour: string | CanvasGradient, width = 0.1) => {
      c.strokeStyle = colour;
      c.lineWidth = S(width);
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
      c.stroke();
    };
    const box = (x0: number, y0: number, x1: number, y1: number, r: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(X(x0), Y(y1), S(x1 - x0), S(y1 - y0), S(r));
      c.fill();
    };
    const text = (t: string, x: number, y: number, size: number, colour = '#14213a', weight = 600, align: CanvasTextAlign = 'center', font = BODY) => {
      c.fillStyle = colour;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.font = `${weight} ${S(size)}px ${font}`;
      c.fillText(t, X(x), Y(y));
    };
    /* the lungs and the body, behind their vessels */
    for (const side of [-1, 1]) {
      c.fillStyle = '#fae3e6';
      c.beginPath();
      c.ellipse(X(side * 0.21), Y(2.5), S(0.2), S(0.16), 0, 0, Math.PI * 2);
      c.fill();
    }
    box(-0.46, 0.93, 0.46, 1.2, 0.08, '#efe5d6');
    /* vessels: blue for deoxygenated blood, red for oxygenated; the colour changes in the lungs and in the body */
    const across = (x0: number, x1: number, from: string, to: string) => {
      const g = c.createLinearGradient(X(x0), 0, X(x1), 0);
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      return g;
    };
    run([...ROUTE.body.slice(0), [-0.36, 2.02, 0]], DEOXY);
    run(ROUTE.RV.slice(1, 5), DEOXY);
    run(ROUTE.lungs, OXY);
    run(ROUTE.LV.slice(1), OXY);
    run([[-0.4, 2.5, 0], [0.4, 2.5, 0]], across(-0.3, 0.3, DEOXY, OXY));
    run([[-0.4, 1.08, 0], [0.4, 1.08, 0]], across(-0.3, 0.3, DEOXY, OXY));
    /* the heart: its muscle, then the four chambers and the two arteries that leave between the atria */
    box(-0.62, 1.28, 0.66, 2.24, 0.12, '#d87a70');
    box(-0.56, 1.86, -0.16, 2.18, 0.05, '#cfe0fa');
    box(-0.56, 1.36, -0.03, 1.74, 0.05, '#cfe0fa');
    box(0.16, 1.86, 0.56, 2.18, 0.05, '#fbd5cf');
    box(0.03, 1.4, 0.5, 1.74, 0.05, '#fbd5cf');
    box(-0.46, 1.72, -0.26, 1.88, 0.01, '#cfe0fa');
    box(0.26, 1.72, 0.46, 1.88, 0.01, '#fbd5cf');
    run([[-0.075, 1.7, 0], [-0.075, 2.3, 0]], '#cfe0fa');
    // where the veins come in through the wall of each atrium
    run([[-0.68, 2.02, 0], [-0.5, 2.02, 0]], '#cfe0fa');
    run([[0.72, 2.02, 0], [0.5, 2.02, 0]], '#fbd5cf');
    run([[0.075, 1.7, 0], [0.075, 2.3, 0]], '#fbd5cf');
    /* which way the blood goes */
    const head = (x: number, y: number, dx: number, dy: number, colour: string) => {
      const s = S(0.034);
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(X(x) + dx * s, Y(y) - dy * s);
      c.lineTo(X(x) - dx * s * 0.6 - dy * s, Y(y) + dy * s * 0.6 - dx * s);
      c.lineTo(X(x) - dx * s * 0.6 + dy * s, Y(y) + dy * s * 0.6 + dx * s);
      c.closePath();
      c.fill();
    };
    const B = '#4f76c4';
    const R = '#c4574b';
    head(-0.075, 2.04, 0, 1, B);
    head(-0.4, 2.39, 0, 1, B);
    head(-0.7, 1.08, -1, 0, B);
    head(-1.08, 1.55, 0, 1, B);
    head(-0.75, 2.02, 1, 0, B);
    head(0.6, 2.5, 1, 0, R);
    head(0.8, 2.14, 0, -1, R);
    head(0.075, 2.04, 0, 1, R);
    head(0.36, 2.3, 1, 0, R);
    head(1.08, 1.7, 0, -1, R);
    head(0.7, 1.08, -1, 0, R);
    /* names */
    text('right atrium', -0.36, 2.135, 0.044);
    text('right ventricle', -0.3, 1.415, 0.044);
    text('left atrium', 0.36, 2.135, 0.044);
    text('left ventricle', 0.265, 1.445, 0.044);
    text('LUNGS', 0, 2.397, 0.046, '#8a3a4a', 800, 'center', FONT);
    text('REST OF THE BODY', 0, 0.975, 0.046, '#6a5a3a', 800, 'center', FONT);
    text('pulmonary artery', -0.47, 2.4, 0.044, '#2f5fb5', 700, 'right');
    text('pulmonary veins', 0.6, 2.585, 0.044, '#b5382d', 700);
    text('aorta', 1.24, 1.7, 0.046, '#b5382d', 700);
    text('venae cavae', -0.74, 0.985, 0.044, '#2f5fb5', 700);
    text('septum', 0, 1.225, 0.04, '#7a2f2a', 700);
    c.strokeStyle = '#7a2f2a';
    c.lineWidth = S(0.006);
    c.beginPath();
    c.moveTo(X(0), Y(1.25));
    c.lineTo(X(0), Y(1.36));
    c.stroke();
    text('RIGHT SIDE', -0.85, 1.66, 0.052, '#2f5fb5', 800, 'center', FONT);
    text('pumps blood', -0.85, 1.595, 0.04, '#2f5fb5');
    text('to the lungs', -0.85, 1.545, 0.04, '#2f5fb5');
    text('LEFT SIDE', 0.87, 1.66, 0.052, '#b5382d', 800, 'center', FONT);
    text('pumps blood', 0.87, 1.595, 0.04, '#b5382d');
    text('to the body', 0.87, 1.545, 0.04, '#b5382d');
    text('The heart seen from the front: its right side is on your left.', 0, 2.695, 0.046, '#14213a', 700);
    /* the key, and what kind of model this is */
    c.fillStyle = '#3f78d8';
    c.beginPath();
    c.arc(X(-1.33), Y(2.6), S(0.022), 0, Math.PI * 2);
    c.fill();
    text('deoxygenated blood', -1.29, 2.6, 0.04, '#14213a', 600, 'left');
    c.fillStyle = '#d9483b';
    c.beginPath();
    c.arc(X(-1.33), Y(2.535), S(0.022), 0, Math.PI * 2);
    c.fill();
    text('oxygenated blood', -1.29, 2.535, 0.04, '#14213a', 600, 'left');
    text('A model: the blood moves on', 1.36, 0.935, 0.038, '#5b6577', 600, 'right');
    text('only when you squeeze a bulb.', 1.36, 0.888, 0.038, '#5b6577', 600, 'right');
  }, { px });
  /* the bench's own labels */
  const label = (x: number, title: string) =>
    kit.plates.add(0.86, 0.2, [x, BENCH - 0.16, 0.277], (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.42}px ${FONT}`;
      c.fillText(title, w / 2, h * 0.3);
      c.font = `600 ${h * 0.26}px ${BODY}`;
      c.fillStyle = '#ffd9e2';
      c.fillText('press the bulb down to squeeze', w / 2, h * 0.76);
    });
  label(BULB.atria, 'THE TWO ATRIA');
  label(BULB.ventricles, 'THE TWO VENTRICLES');

  /* ---- the beads of blood: one mesh ---- */
  const count = HEARTPUMP.beads * 4;
  const beadGeo = new THREE.SphereGeometry(0.03, 14, 10);
  const beadMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.05 });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, count);
  beads.frustumCulled = false;
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  object.add(beads);

  /* ---- the valves: eight flaps in one mesh, each turning about its hinge ---- */
  const flapGeo = new THREE.BoxGeometry(1, 0.02, 0.03).translate(0.5, 0, 0);
  const flapMat = new THREE.MeshStandardMaterial({ color: 0x6d2a2a, roughness: 0.6 });
  const flaps = new THREE.InstancedMesh(flapGeo, flapMat, 8);
  flaps.frustumCulled = false;
  object.add(flaps);
  const OPEN = 1.22;
  /** each flap: hinge x and y, length, the angle it lies at when shut, and which way it swings open */
  const FLAPS: { x: number; y: number; len: number; shut: number; swing: number; arterial: boolean }[] = [];
  for (const cx of [-0.36, 0.36]) {
    FLAPS.push({ x: cx - 0.1, y: 1.8, len: 0.1, shut: 0, swing: -OPEN, arterial: false });
    FLAPS.push({ x: cx + 0.1, y: 1.8, len: 0.1, shut: Math.PI, swing: OPEN, arterial: false });
  }
  for (const cx of [-0.075, 0.075]) {
    FLAPS.push({ x: cx - 0.05, y: 1.8, len: 0.05, shut: 0, swing: OPEN, arterial: true });
    FLAPS.push({ x: cx + 0.05, y: 1.8, len: 0.05, shut: Math.PI, swing: -OPEN, arterial: true });
  }
  const q = new THREE.Quaternion();
  const Z = new THREE.Vector3(0, 0, 1);
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const setValves = (av: number, arterial: number) => {
    FLAPS.forEach((f, i) => {
      const open = THREE.MathUtils.clamp(f.arterial ? arterial : av, 0, 1);
      q.setFromAxisAngle(Z, f.shut + f.swing * open);
      flaps.setMatrixAt(i, m.compose(at.set(f.x, f.y, F + 0.04), q, size.set(f.len, 1, 1)));
    });
    flaps.instanceMatrix.needsUpdate = true;
  };
  setValves(0, 0);

  /* ---- the two bulbs ---- */
  const bulbGeo = new THREE.SphereGeometry(BULB.r, 22, 16);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xd2456e, roughness: 0.5, emissive: 0x000000 });
  const bulb = (x: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(bulbGeo, bulbMat);
    mesh.position.set(x, BENCH + 0.03 + BULB.r, BULB.z);
    object.add(mesh);
    return mesh;
  };
  const bulbs: Record<Pump, THREE.Mesh> = { atria: bulb(BULB.atria), ventricles: bulb(BULB.ventricles) };

  const rig: HeartRig = {
    root: object,
    bulbs,
    setBulb(which, squeeze) {
      const s = THREE.MathUtils.clamp(squeeze, 0, 1);
      const b = bulbs[which];
      b.scale.set(1 + 0.22 * s, 1 - 0.5 * s, 1 + 0.22 * s);
      b.position.y = BENCH + 0.03 + BULB.r * b.scale.y;
    },
    bulbLine(which, origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(BULB[which], BENCH + 0.03 + BULB.r * 2, BULB.z).applyMatrix4(object.matrixWorld);
      dir.set(0, -1, 0).transformDirection(object.matrixWorld);
    },
    bulbTravel: BULB.travel,
    beads: count,
    setBead(i, x, y, lift, scale, oxygen) {
      size.setScalar(scale);
      beads.setMatrixAt(i, m.compose(at.set(x, y, F + STAND_OFF + lift), q.identity(), size));
      beads.setColorAt(i, colour.copy(BLUE).lerp(RED, THREE.MathUtils.clamp(oxygen, 0, 1)));
    },
    commit() {
      beads.instanceMatrix.needsUpdate = true;
      if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    },
    rest() {
      AT_REST.forEach((p, lot) => {
        for (let k = 0; k < HEARTPUMP.beads; k++) {
          const marked = lot === 0 && k === 0;
          rig.setBead(lot * HEARTPUMP.beads + k, HOME[p][0] + NEST[k % NEST.length][0], HOME[p][1] + NEST[k % NEST.length][1], marked ? 0.012 : 0, marked ? MARKED : 1, p === 'lungs' || p === 'LA' ? 1 : 0);
        }
      });
      rig.commit();
    },
    setValves,
    toWorld(out, x, y, lift = 0) {
      object.updateWorldMatrix(true, false);
      return out.set(x, y, F + STAND_OFF + lift).applyMatrix4(object.matrixWorld);
    },
    setLive(on) {
      bulbMat.emissive.setHex(on ? 0x3a0816 : 0x000000);
    },
  };

  rig.rest();

  return {
    object,
    rig,
    shot: { position: [0, 1.95, 2.3], target: [0, 1.72, F], fov: 58 },
    dispose() {
      beadGeo.dispose();
      beadMat.dispose();
      beads.dispose();
      flapGeo.dispose();
      flapMat.dispose();
      flaps.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
    },
  };
}
