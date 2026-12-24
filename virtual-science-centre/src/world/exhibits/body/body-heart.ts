// The hand pumps in the right ventricle of the walk-in heart: a board with a working model of the double circulation and
// a rubber bulb on a post at either side of it. One bulb squeezes the two atria, the other the two ventricles.
// Beads of blood stand in the chambers, the lungs and the body, and move on when the simulation says so;
// four valves open and shut. The heart on the board is drawn as seen from the front: its right side is
// on the visitor's left, as in the walk-in heart round it.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import { fitText } from '../../../core/lettering';
import type { Exhibit } from '../../../core/types';
import type { Place, Pump } from '../../../stations/sims/body/body-heart.model';
import { HEARTPUMP } from '../../../stations/data/body/body-heart';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** The board: its size, the height of its lower edge and where its face is. */
export const BOARD = { w: 2.1, h: 1.57, bottom: 0.93, face: -0.6 } as const;
const TOP = BOARD.bottom + BOARD.h;
/** Where a lot of blood rests in each place, on the board (x across, y up). */
export const HOME: Record<Place, [number, number]> = {
  RA: [-0.34, 1.8],
  RV: [-0.3, 1.5],
  lungs: [0, 2.3],
  LA: [0.34, 1.8],
  LV: [0.26, 1.51],
  body: [0, 1.12],
};
/** The way from each place to the next: points on the board, and how far the blood stands off it there (the aorta bridges the pulmonary veins). */
export const ROUTE: Record<Place, [number, number, number][]> = {
  RA: [[-0.34, 1.8, 0], [-0.34, 1.66, 0], [-0.3, 1.5, 0]],
  RV: [[-0.3, 1.5, 0], [-0.065, 1.56, 0], [-0.065, 2.1, 0], [-0.55, 2.1, 0], [-0.55, 2.3, 0], [0, 2.3, 0]],
  lungs: [[0, 2.3, 0], [0.72, 2.3, 0], [0.72, 1.82, 0], [0.34, 1.8, 0]],
  LA: [[0.34, 1.8, 0], [0.34, 1.66, 0], [0.26, 1.51, 0]],
  LV: [[0.26, 1.51, 0], [0.065, 1.56, 0], [0.065, 2.1, 0], [0.56, 2.1, 0], [0.72, 2.1, 0.07], [0.88, 2.1, 0], [0.9, 2.1, 0], [0.9, 1.12, 0], [0, 1.12, 0]],
  body: [[0, 1.12, 0], [-0.9, 1.12, 0], [-0.9, 1.82, 0], [-0.34, 1.8, 0]],
};
/** where the beads of a lot sit round its resting place */
export const NEST: [number, number][] = [[0, 0], [0.085, 0.01], [-0.08, -0.015], [0.01, -0.07], [0.04, 0.065], [-0.045, 0.06]];
/** where the four lots of blood stand when a visitor walks up; the first holds the marked cell */
const AT_REST: Place[] = ['RA', 'lungs', 'LA', 'body'];
/** how much bigger the marked cell is than the other beads */
export const MARKED = 1.7;
/** how far in front of the board's face the beads run */
const STAND_OFF = 0.05;
const BLUE = new THREE.Color(0x3f78d8);
const RED = new THREE.Color(0xd9483b);
/** the two bulbs: where each stands, the height of its post, its radius and how far it is pressed */
const BULB = { atria: -1.3, ventricles: 1.3, z: -0.35, post: 1.55, r: 0.15, travel: 0.14 } as const;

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

  /* ---- what never moves: the plinth, the board, the two posts and the bridge where the aorta crosses the pulmonary veins ---- */
  kit.paint.box(2.3, BOARD.bottom - 0.04, 0.5, 0, (BOARD.bottom - 0.04) / 2, F - 0.2, 0x8f2747);
  kit.steel.box(2.36, 0.04, 0.56, 0, BOARD.bottom - 0.02, F - 0.2, 0x2a2f38);
  kit.paint.box(BOARD.w + 0.1, BOARD.h + 0.08, 0.08, 0, BOARD.bottom + BOARD.h / 2, F - 0.045, 0x2a2f38);
  kit.colliders.push(boxCollider(0, 1.3, -0.5, 3.1, 2.6, 0.7));
  kit.paint.box(0.3, 0.095, 0.03, 0.72, 2.1, F + 0.034, 0xef9c8f);
  for (const x of [BULB.atria, BULB.ventricles]) {
    kit.paint.box(0.46, BULB.post, 0.3, x, BULB.post / 2, BULB.z, 0x8f2747);
    kit.steel.cyl(0.18, 0.19, 0.03, x, BULB.post, BULB.z, 0x59626e, 20);
    // a hose from each bulb to the board
    const inner = x < 0 ? x + 0.23 : x - 0.23;
    kit.paint.beam([inner, 1.5, BULB.z - 0.1], [Math.sign(x) * (BOARD.w / 2 + 0.03), 1.5, F - 0.03], 0.05, 0x3a3f48);
  }

  /* ---- the printed board ---- */
  kit.plates.add(BOARD.w, BOARD.h, [0, BOARD.bottom + BOARD.h / 2, F + 0.002], (c, W, H) => {
    const X = (x: number) => ((x + BOARD.w / 2) / BOARD.w) * W;
    const Y = (y: number) => ((TOP - y) / BOARD.h) * H;
    const S = (m: number) => (m / BOARD.w) * W;
    const DEOXY = '#8fb2ee';
    const OXY = '#ef9c8f';
    const INK = '#14213a';
    c.fillStyle = '#fffdf8';
    c.fillRect(0, 0, W, H);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const run = (pts: number[][], colour: string | CanvasGradient, width = 0.09) => {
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
    const text = (t: string, x: number, y: number, size: number, colour = INK, weight = 700, align: CanvasTextAlign = 'center', font = BODY) => {
      c.fillStyle = colour;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.font = `${weight} ${S(size)}px ${font}`;
      c.fillText(t, X(x), Y(y));
    };
    /* the lungs and the body, behind their vessels */
    for (const side of [-1, 1]) {
      c.fillStyle = '#fae0e4';
      c.beginPath();
      c.ellipse(X(side * 0.2), Y(2.3), S(0.19), S(0.11), 0, 0, Math.PI * 2);
      c.fill();
    }
    box(-0.42, 1.03, 0.42, 1.21, 0.07, '#efe5d6');
    /* vessels: blue for deoxygenated blood, red for oxygenated; the colour changes in the lungs and in the body */
    const across = (from: string, to: string) => {
      const g = c.createLinearGradient(X(-0.3), 0, X(0.3), 0);
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      return g;
    };
    run([...ROUTE.body.slice(0, 3), [-0.55, 1.82]], DEOXY);
    run(ROUTE.RV.slice(1, 5), DEOXY);
    run([...ROUTE.lungs.slice(0, 3), [0.55, 1.82]], OXY);
    run(ROUTE.LV.slice(1), OXY);
    run([[-0.55, 2.3], [-0.3, 2.3]], DEOXY);
    run([[-0.3, 2.3], [0.3, 2.3]], across(DEOXY, OXY));
    run([[-0.3, 1.12], [0.3, 1.12]], across(DEOXY, OXY));
    /* the heart: its muscle, then the four chambers and the two arteries that leave between the atria */
    box(-0.6, 1.31, 0.62, 2.04, 0.1, '#c9544c');
    box(-0.55, 1.7, -0.13, 1.94, 0.04, '#cfe0fa');
    box(-0.55, 1.36, -0.03, 1.6, 0.04, '#cfe0fa');
    box(0.13, 1.7, 0.55, 1.94, 0.04, '#fbd5cf');
    box(0.03, 1.37, 0.49, 1.6, 0.04, '#fbd5cf');
    box(-0.44, 1.58, -0.24, 1.72, 0.005, '#cfe0fa');
    box(0.24, 1.58, 0.44, 1.72, 0.005, '#fbd5cf');
    c.lineCap = 'butt';
    run([[-0.065, 1.56], [-0.065, 2.1]], '#cfe0fa');
    run([[0.065, 1.56], [0.065, 2.1]], '#fbd5cf');
    // where the veins come in through the wall of each atrium
    run([[-0.64, 1.82], [-0.5, 1.82]], '#cfe0fa');
    run([[0.66, 1.82], [0.5, 1.82]], '#fbd5cf');
    c.lineCap = 'round';
    /* which way the blood goes */
    const head = (x: number, y: number, dx: number, dy: number, colour: string) => {
      const s = S(0.036);
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(X(x) + dx * s, Y(y) - dy * s);
      c.lineTo(X(x) - dx * s * 0.6 - dy * s, Y(y) + dy * s * 0.6 - dx * s);
      c.lineTo(X(x) - dx * s * 0.6 + dy * s, Y(y) + dy * s * 0.6 + dx * s);
      c.closePath();
      c.fill();
    };
    const B = '#2450a8';
    const R = '#a8362b';
    head(-0.3, 2.1, -1, 0, B);
    head(-0.55, 2.2, 0, 1, B);
    head(-0.66, 1.12, -1, 0, B);
    head(-0.9, 1.5, 0, 1, B);
    head(-0.74, 1.82, 1, 0, B);
    head(0.56, 2.3, 1, 0, R);
    head(0.72, 2.0, 0, -1, R);
    head(0.36, 2.1, 1, 0, R);
    head(0.9, 1.6, 0, -1, R);
    head(0.66, 1.12, -1, 0, R);
    /* names */
    text('right atrium', -0.34, 1.905, 0.05);
    text('left atrium', 0.34, 1.905, 0.05);
    text('right ventricle', -0.3, 1.392, 0.05);
    text('left ventricle', 0.26, 1.4, 0.05);
    text('RIGHT SIDE', -0.36, 1.992, 0.05, '#ffffff', 800, 'center', FONT);
    text('LEFT SIDE', 0.38, 1.992, 0.05, '#ffffff', 800, 'center', FONT);
    text('LUNGS', 0, 2.452, 0.056, '#8a3a4a', 800, 'center', FONT);
    text('REST OF THE BODY', 0, 0.98, 0.052, '#6a5a3a', 800, 'center', FONT);
    text('pulmonary artery', -0.62, 2.2, 0.047, '#2f5fb5', 700, 'right');
    text('pulmonary veins', 0.63, 2.39, 0.047, '#b5382d', 700);
    text('aorta', 0.66, 1.215, 0.05, '#b5382d', 700);
    text('venae cavae', -0.66, 1.215, 0.047, '#2f5fb5', 700);
    text('septum', 0, 1.262, 0.042, '#7a2f2a', 700);
    c.strokeStyle = '#7a2f2a';
    c.lineWidth = S(0.007);
    c.beginPath();
    c.moveTo(X(0), Y(1.287));
    c.lineTo(X(0), Y(1.34));
    c.stroke();
    text('Seen from the front:', -1.03, 2.462, 0.042, INK, 700, 'left');
    text('the heart\u2019s right side', -1.03, 2.412, 0.042, INK, 700, 'left');
    text('is on your left.', -1.03, 2.362, 0.042, INK, 700, 'left');
    /* the key */
    c.fillStyle = '#3f78d8';
    c.beginPath();
    c.arc(X(-1.0), Y(0.98), S(0.024), 0, Math.PI * 2);
    c.fill();
    text('deoxygenated', -0.96, 0.98, 0.042, INK, 600, 'left');
    c.fillStyle = '#d9483b';
    c.beginPath();
    c.arc(X(0.66), Y(0.98), S(0.024), 0, Math.PI * 2);
    c.fill();
    text('oxygenated', 0.7, 0.98, 0.042, INK, 600, 'left');
  }, { px: 300 });
  /* the name on each post */
  const label = (x: number, title: string, sub: string) =>
    kit.plates.add(0.44, 0.24, [x, 1.3, BULB.z + 0.152], (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.34}px ${FONT}`;
      // (narrower than the post, so that a phone held upright shows the whole word)
      fitText(c, title, w / 2, h * 0.3, w * 0.8);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#ffd9e2';
      fitText(c, sub, w / 2, h * 0.74, w * 0.8);
    }, { px: 300 });
  label(BULB.atria, 'ATRIA', 'press to squeeze');
  label(BULB.ventricles, 'VENTRICLES', 'press to squeeze');

  /* ---- the beads of blood: one mesh ---- */
  const count = HEARTPUMP.beads * 4;
  const beadGeo = new THREE.SphereGeometry(0.027, 14, 10);
  const beadMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.05 });
  // one more than the beads: a dark disc behind the marked cell, which shows as a ring round it
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, count + 1);
  const RIM = new THREE.Color(0x14213a);
  beads.frustumCulled = false;
  object.add(beads);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();

  /* ---- the valves: eight flaps in one mesh, each turning about its hinge ---- */
  const flapGeo = new THREE.BoxGeometry(1, 0.022, 0.03).translate(0.5, 0, 0);
  const flapMat = new THREE.MeshStandardMaterial({ color: 0x6d2a2a, roughness: 0.6 });
  const flaps = new THREE.InstancedMesh(flapGeo, flapMat, 8);
  flaps.frustumCulled = false;
  object.add(flaps);
  const OPEN = 1.22;
  /** each flap: hinge x and y, length, the angle it lies at when shut, and which way it swings open */
  const FLAPS: { x: number; y: number; len: number; shut: number; swing: number; arterial: boolean }[] = [];
  for (const cx of [-0.34, 0.34]) {
    // pushed open downwards, into the ventricle
    FLAPS.push({ x: cx - 0.1, y: 1.66, len: 0.1, shut: 0, swing: -OPEN, arterial: false });
    FLAPS.push({ x: cx + 0.1, y: 1.66, len: 0.1, shut: Math.PI, swing: OPEN, arterial: false });
  }
  for (const cx of [-0.065, 0.065]) {
    // pushed open upwards, into the artery
    FLAPS.push({ x: cx - 0.045, y: 1.66, len: 0.045, shut: 0, swing: OPEN, arterial: true });
    FLAPS.push({ x: cx + 0.045, y: 1.66, len: 0.045, shut: Math.PI, swing: -OPEN, arterial: true });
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
    mesh.position.set(x, BULB.post + 0.03 + BULB.r, BULB.z);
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
      b.position.y = BULB.post + 0.03 + BULB.r * b.scale.y;
    },
    bulbLine(which, origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(BULB[which], BULB.post + 0.03 + BULB.r * 2, BULB.z).applyMatrix4(object.matrixWorld);
      dir.set(0, -1, 0).transformDirection(object.matrixWorld);
    },
    bulbTravel: BULB.travel,
    beads: count,
    setBead(i, x, y, lift, scale, oxygen) {
      size.setScalar(scale);
      beads.setMatrixAt(i, m.compose(at.set(x, y, F + STAND_OFF + lift), q.identity(), size));
      beads.setColorAt(i, colour.copy(BLUE).lerp(RED, THREE.MathUtils.clamp(oxygen, 0, 1)));
      if (scale > 1) {
        size.set(scale * 1.36, scale * 1.36, 0.2);
        beads.setMatrixAt(count, m.compose(at.set(x, y, F + STAND_OFF + lift - 0.014), q.identity(), size));
        beads.setColorAt(count, RIM);
      }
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
    // the game slides the picture up so that the target sits in the middle of the space above the panel:
    // aimed a little above the middle of the board, to leave room for the title over its top
    shot: { position: [0, 1.76, 2.5], target: [0, 1.76, F], fov: 58 },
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
