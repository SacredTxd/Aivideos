// The food web board: a timber board at the edge of the boardwalk with a picture plaque for each of eight
// organisms of the mangrove. Rope arrows are hung from plaque to plaque, an arrow beside the heron is turned
// for a prediction, and the crabs' plaque lifts off and hangs on a hook at the side. A bar on each plaque
// shows its population against a "start" mark.
// Built around its own origin: the visitor stands on the +z side; the mud flat is behind, at -z.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { LINKS, NAMES, ORGANISMS, type Organism } from '../../../stations/sims/mangrove/mangrove-food-web.model';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, freeMesh, partMaterial, partsMesh } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';

/** Where things are on the board, in the exhibit's own space (metres). The ropes hang in the plane z = `z`. */
export const BOARD = {
  z: -0.6,
  /** a plaque's width and height */
  pw: 0.46,
  ph: 0.34,
  /** the middle of each plaque: producers at the bottom, the two birds at the top */
  at: {
    tree: [-1.28, 0.98],
    algae: [0.5, 0.98],
    crab: [-1.28, 1.5],
    fish: [-0.5, 1.46],
    prawn: [0.22, 1.46],
    mudskipper: [1.0, 1.5],
    kingfisher: [-0.88, 2.02],
    heron: [0.5, 2.02],
  } as Record<Organism, [number, number]>,
  /** the prediction arrow beside the heron */
  dial: { x: 1.22, y: 1.98 },
  /** where the crabs' plaque hangs once it is off the board */
  out: { x: 1.3, y: 0.98 },
  /** a bar is this tall when its population is `full` times what it was at the start */
  bar: { h: 0.24, full: 1.6, dx: 0.185, w: 0.045, y0: -0.115 },
} as const;

/** the most ropes shown at once: every link, and one in the hand */
const ROPES = LINKS.length + 1;
const BARRED: Organism[] = ORGANISMS.filter((o) => o !== 'crab');

export interface WebRig {
  /** the exhibit itself: every position below is in its space */
  root: THREE.Object3D;
  /** what to take hold of: an unseen box over each plaque, and the prediction arrow */
  plaques: Record<Organism, THREE.Object3D>;
  dial: THREE.Object3D;
  /** make the ropes for an experiment, or free them when it ends */
  setLive(on: boolean): void;
  /** rope i from one point on the board to another, with its arrowhead at the second; `on` false hides it */
  setRope(i: number, on: boolean, ax?: number, ay?: number, bx?: number, by?: number, colour?: number): void;
  /** the crabs' plaque, by its middle */
  moveCrab(x: number, y: number, z: number): void;
  /** the prediction arrow's angle: 0 points right, a quarter turn anticlockwise points up */
  setDial(angle: number): void;
  /** a plaque's bar: 1 is the population at the start */
  setBar(o: Organism, level: number): void;
}

/** A small picture of an organism, in a box `s` pixels wide centred on (x, y). */
function picture(c: CanvasRenderingContext2D, o: Organism, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, turn = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, turn, 0, Math.PI * 2);
    c.fill();
  };
  const line = (pts: number[], colour: string, w: number) => {
    c.strokeStyle = colour;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  };
  if (o === 'tree') {
    line([-40, 28, 0, 6, 38, -6], '#7a5a3c', 6);
    line([0, 6, 8, -24], '#7a5a3c', 4);
    for (const [lx, ly, a] of [[-22, -2, -0.9], [10, -30, -1.3], [30, -24, -0.4], [26, 10, 0.5], [-10, 24, 0.7]]) oval(lx, ly, 17, 8, '#3f8f3c', a);
    for (const [lx, ly, a] of [[-22, -2, -0.9], [10, -30, -1.3], [30, -24, -0.4]]) oval(lx - 2, ly - 2, 9, 3, '#63b356', a);
  } else if (o === 'algae') {
    oval(0, 18, 44, 12, '#8a7a5c');
    for (const [ax, ay, r] of [[-26, 10, 13], [-4, 6, 16], [20, 10, 14], [34, 16, 8], [-38, 16, 7]]) oval(ax, ay, r, r * 0.55, '#4f9d3a');
    for (const [ax, ay, r] of [[-22, 6, 7], [0, 2, 9], [22, 6, 7]]) oval(ax, ay, r, r * 0.5, '#7cc257');
  } else if (o === 'crab') {
    for (const k of [-1, 1]) {
      for (const j of [0, 1, 2]) line([k * 22, 6 + j * 5, k * (40 + j * 2), 16 + j * 8], '#6b4a3a', 4);
      line([k * 20, -6, k * 32, -22], '#6b4a3a', 5);
      oval(k * 34, -26, 10, 7, '#c8553a', k * 0.5);
    }
    oval(0, 4, 28, 19, '#5b4a66');
    oval(0, 0, 18, 9, '#75618a');
    for (const k of [-1, 1]) {
      line([k * 9, -10, k * 10, -22], '#3a2f3f', 3);
      oval(k * 10, -24, 3.5, 3.5, '#1d1a20');
    }
  } else if (o === 'prawn') {
    c.strokeStyle = '#d9a48a';
    c.lineWidth = 17;
    c.beginPath();
    c.arc(0, 8, 26, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
    for (let i = 0; i < 5; i++) line([-22 + i * 11, -8 - Math.sin((i / 4) * Math.PI) * 12, -24 + i * 11, 8 - Math.sin((i / 4) * Math.PI) * 10], '#b97d66', 2);
    line([24, 2, 38, 16, 30, 22], '#d9a48a', 7);
    line([-24, 0, -44, -22], '#b97d66', 2);
    line([-24, 2, -46, -8], '#b97d66', 2);
    oval(-20, -2, 3.5, 3.5, '#1d1a20');
  } else if (o === 'mudskipper') {
    c.fillStyle = '#8b7d63';
    c.beginPath();
    c.moveTo(-34, 2);
    c.quadraticCurveTo(-30, -18, -8, -12);
    c.quadraticCurveTo(26, -6, 44, 4);
    c.quadraticCurveTo(20, 14, -20, 16);
    c.quadraticCurveTo(-36, 14, -34, 2);
    c.fill();
    c.fillStyle = '#5f7592';
    c.beginPath();
    c.moveTo(-6, -12);
    c.lineTo(4, -30);
    c.lineTo(18, -8);
    c.fill();
    oval(-22, -16, 7, 7, '#a4977c');
    oval(-22, -17, 3.5, 3.5, '#1d1a20');
    line([-14, 14, -4, 24], '#6f6450', 5);
    for (const [sx, sy] of [[-4, 0], [8, 2], [20, 3], [0, 8]]) oval(sx, sy, 2, 2, '#c9d6e8');
  } else if (o === 'fish') {
    c.fillStyle = '#9fb3c2';
    c.beginPath();
    c.moveTo(26, 0);
    c.lineTo(44, -16);
    c.lineTo(44, 16);
    c.fill();
    oval(-4, 0, 34, 16, '#b9cbd8');
    oval(-6, 5, 26, 8, '#e6eef2');
    oval(-24, -3, 4, 4, '#1d1a20');
    line([-2, -15, 10, -24, 16, -13], '#8ea3b3', 4);
  } else if (o === 'kingfisher') {
    line([-36, 30, 36, 26], '#7a5a3c', 5);
    oval(2, 6, 17, 23, '#2a9fc0', 0.25);
    oval(-2, 10, 10, 15, '#f3f3ee', 0.25);
    oval(-6, -18, 13, 12, '#2a9fc0');
    oval(-8, -10, 11, 5, '#f3f3ee');
    c.fillStyle = '#23262a';
    c.beginPath();
    c.moveTo(-16, -22);
    c.lineTo(-44, -14);
    c.lineTo(-16, -13);
    c.fill();
    oval(-10, -21, 2.6, 2.6, '#101214');
    line([14, 22, 24, 38], '#1f7fa0', 6);
  } else {
    line([-4, 14, -8, 40], '#b59a48', 3);
    line([6, 14, 8, 40], '#b59a48', 3);
    oval(4, 4, 24, 14, '#9aa5ae', -0.2);
    oval(14, 6, 15, 7, '#5d6a73', -0.1);
    c.strokeStyle = '#e9ecec';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(-12, -2);
    c.bezierCurveTo(-28, -10, -4, -22, -16, -32);
    c.stroke();
    oval(-18, -35, 7, 6, '#e9ecec');
    line([-14, -38, -4, -40], '#3f4a52', 3);
    c.fillStyle = '#d9a531';
    c.beginPath();
    c.moveTo(-23, -38);
    c.lineTo(-46, -31);
    c.lineTo(-23, -32);
    c.fill();
    oval(-19, -36, 1.8, 1.8, '#101214');
  }
  c.restore();
}

/** A plaque's face: the picture, the name and (unless `bar` is false) the slot its bar runs in, with the start mark. */
function face(o: Organism, bar: boolean) {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = '#5b4a35';
    c.fillRect(0, 0, w, h);
    c.fillStyle = o === 'tree' || o === 'algae' ? '#e4efd4' : '#f4efdf';
    c.beginPath();
    c.roundRect(w * 0.02, h * 0.03, w * 0.96, h * 0.94, h * 0.08);
    c.fill();
    picture(c, o, w * (bar ? 0.4 : 0.5), h * 0.38, h * 0.58);
    c.fillStyle = '#1f2a1c';
    c.font = `800 ${Math.round(h * 0.17)}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(NAMES[o], w * (bar ? 0.41 : 0.5), h * 0.84, w * (bar ? 0.76 : 0.92));
    if (!bar) return;
    const B = BOARD.bar;
    const x = w * (0.5 + (B.dx - B.w / 2 - 0.006) / BOARD.pw);
    const bw = (w * (B.w + 0.012)) / BOARD.pw;
    const bottom = h * (0.5 - B.y0 / BOARD.ph);
    const top = bottom - (h * B.h) / BOARD.ph;
    c.fillStyle = '#d6d0bc';
    c.fillRect(x, top - h * 0.015, bw, bottom - top + h * 0.03);
    // the start mark
    const mark = bottom - (bottom - top) / B.full;
    c.fillStyle = '#1f2a1c';
    c.fillRect(x - w * 0.02, mark - 1.5, bw + w * 0.04, 3);
  };
}

export function build(kit: ExhibitKit): Exhibit<WebRig> {
  const object = new THREE.Group();
  const B = BOARD;
  const back = B.z - 0.05;

  /* ---- what never moves: the board on its posts, the plaques' backs, the hooks ---- */
  for (const x of [-1.66, 1.66]) kit.timber.box(0.12, 2.46, 0.12, x, 1.23, back - 0.04, 0x7b674b);
  kit.timber.box(3.44, 0.14, 0.16, 0, 2.42, back - 0.04, 0x6b583f);
  kit.paint.box(3.2, 1.76, 0.06, 0, 1.47, back - 0.03, 0x30463a);
  kit.timber.box(3.26, 0.06, 0.1, 0, 0.56, back - 0.02, 0x6b583f);
  kit.colliders.push(boxCollider(0, 1.25, back - 0.04, 3.5, 2.5, 0.3));
  for (const o of BARRED) kit.timber.box(B.pw + 0.03, B.ph + 0.03, 0.02, B.at[o][0], B.at[o][1], back + 0.01, 0x5b4a35);
  // the peg the crabs' plaque hangs on, and the hook at the side where it goes when it is taken off
  kit.steel.cyl(0.012, 0.012, 0.05, B.at.crab[0], B.at.crab[1] + B.ph / 2 - 0.02, back + 0.02, 0xbfc5c9, 8);
  kit.steel.box(0.03, 0.03, 0.06, B.out.x, B.out.y + B.ph / 2 + 0.03, back + 0.03, 0xbfc5c9);
  // a coil of spare rope on a hook
  kit.steel.box(0.03, 0.03, 0.07, -0.4, 1.06, back + 0.035, 0xbfc5c9);
  kit.timber.add(place(new THREE.TorusGeometry(0.085, 0.02, 6, 16), -0.4, 0.98, back + 0.05), 0xcdb27a);
  kit.timber.add(place(new THREE.TorusGeometry(0.07, 0.02, 6, 16), -0.39, 0.97, back + 0.075), 0xbfa46c);

  /* ---- printed plates ---- */
  const zp = back + 0.022;
  for (const o of BARRED) kit.plates.add(B.pw, B.ph, [B.at[o][0], B.at[o][1], zp], face(o, true), { px: 560 });
  kit.plates.add(
    3.1,
    0.15,
    [0, 0.7, back + 0.002],
    (c, w, h) => {
      c.fillStyle = '#f4efdf';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `800 ${Math.round(h * 0.6)}px ${FONT}`;
      c.fillText('A MANGROVE FOOD WEB (simplified)', w * 0.012, h * 0.5);
      c.textAlign = 'right';
      c.font = `600 ${Math.round(h * 0.46)}px ${BODY}`;
      c.fillStyle = '#ffd66b';
      c.fillText('Each arrow: from the organism eaten to the organism that eats it', w * 0.99, h * 0.52);
    },
    { px: 420 },
  );
  kit.plates.add(
    0.58,
    0.62,
    [B.dial.x + 0.08, B.dial.y, back + 0.002],
    (c, w, h) => {
      const cx = w * (0.5 - 0.08 / 0.58);
      const cy = h * 0.56;
      const r = w * 0.17;
      c.fillStyle = '#f4efdf';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${Math.round(w * 0.092)}px ${FONT}`;
      c.fillText('With no crabs, the', w / 2, h * 0.05);
      c.fillText('herons will be…', w / 2, h * 0.14);
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#30463a';
      c.beginPath();
      c.arc(cx, cy, r * 0.12, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffd66b';
      c.font = `700 ${Math.round(w * 0.08)}px ${BODY}`;
      c.fillText('more', cx, cy - r - w * 0.075);
      c.textAlign = 'left';
      c.fillText('about', cx + r + w * 0.025, cy - w * 0.045);
      c.fillText('the same', cx + r + w * 0.025, cy + w * 0.05);
      c.fillText('slightly', cx + r * 0.78 + w * 0.02, cy + r * 0.78 + w * 0.07);
      c.fillText('fewer', cx + r * 0.78 + w * 0.02, cy + r * 0.78 + w * 0.165);
      c.textAlign = 'center';
      c.fillText('none left', cx - w * 0.12, cy + r + w * 0.09);
    },
    { px: 560 },
  );
  kit.plates.add(0.56, 0.1, [B.out.x, B.out.y + B.ph / 2 + 0.12, back + 0.002], (c, w, h) => {
    c.fillStyle = '#ffd66b';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${Math.round(h * 0.6)}px ${BODY}`;
    c.fillText('Taken out of the web', w / 2, h / 2, w * 0.96);
  });

  /* ---- what moves ---- */
  const ghosts = new Ghosts();
  const plaques = {} as Record<Organism, THREE.Object3D>;
  for (const o of BARRED) plaques[o] = ghosts.make(B.pw, B.ph, 0.05, object, B.at[o][0], B.at[o][1], back + 0.03);

  // the crabs' plaque: its own board with its own picture, because it comes off
  const canvas = document.createElement('canvas');
  canvas.width = 368;
  canvas.height = 272;
  face('crab', false)(canvas.getContext('2d')!, 368, 272);
  const crabMap = new THREE.CanvasTexture(canvas);
  crabMap.colorSpace = THREE.SRGBColorSpace;
  crabMap.anisotropy = 4;
  const crabMat = new THREE.MeshStandardMaterial({ map: crabMap, roughness: 0.7 });
  const crab = new THREE.Mesh(new THREE.BoxGeometry(B.pw, B.ph, 0.022), crabMat);
  crab.position.set(B.at.crab[0], B.at.crab[1], back + 0.022);
  crab.receiveShadow = true;
  object.add(crab);
  plaques.crab = ghosts.make(B.pw, B.ph, 0.05, crab);

  // the bars: one instanced mesh
  const barMat = new THREE.MeshBasicMaterial({ color: 0x2f9e55, toneMapped: false });
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(B.bar.w, 1, 0.008).translate(0, 0.5, 0), barMat, BARRED.length);
  bars.frustumCulled = false;
  object.add(bars);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const setBar = (o: Organism, level: number) => {
    const i = BARRED.indexOf(o);
    if (i < 0) return;
    const hgt = Math.max(0.004, (B.bar.h * Math.min(level, B.bar.full)) / B.bar.full);
    bars.setMatrixAt(i, m.compose(v.set(B.at[o][0] + B.bar.dx, B.at[o][1] + B.bar.y0, zp + 0.006), q.identity(), s.set(1, hgt, 1)));
    bars.instanceMatrix.needsUpdate = true;
  };
  for (const o of BARRED) setBar(o, 1);

  // the prediction arrow
  const partMat = partMaterial(0.5);
  const dial = partsMesh(
    [
      [place(new THREE.BoxGeometry(0.085, 0.03, 0.012), 0.03, 0, 0), 0xd9412b],
      [place(new THREE.ConeGeometry(0.035, 0.06, 3), 0.095, 0, 0, 0, 0, -Math.PI / 2), 0xd9412b],
      [place(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), 0, 0, 0, Math.PI / 2, 0, 0), 0x30363d],
    ],
    partMat,
    false,
  );
  dial.position.set(B.dial.x, B.dial.y - 0.62 * 0.06, back + 0.02);
  dial.rotation.z = Math.PI;
  object.add(dial);

  // the ropes: made for an experiment, freed after it
  let shafts: THREE.InstancedMesh | null = null;
  let heads: THREE.InstancedMesh | null = null;
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const colour = new THREE.Color();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);

  return {
    object,
    rig: {
      root: object,
      plaques,
      dial,
      setLive(on) {
        if (on && !shafts) {
          shafts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.024, 0.014), ropeMat, ROPES);
          heads = new THREE.InstancedMesh(new THREE.ConeGeometry(0.04, 0.09, 8).rotateZ(-Math.PI / 2), ropeMat, ROPES);
          for (const mesh of [shafts, heads]) {
            mesh.frustumCulled = false;
            for (let i = 0; i < ROPES; i++) {
              mesh.setMatrixAt(i, hide);
              mesh.setColorAt(i, colour.set(0xcdb27a));
            }
            object.add(mesh);
          }
        } else if (!on && shafts) {
          freeMesh(shafts);
          freeMesh(heads);
          shafts = heads = null;
        }
      },
      setRope(i, on, ax = 0, ay = 0, bx = 0, by = 0, col = 0xcdb27a) {
        if (!shafts || !heads) return;
        const len = Math.hypot(bx - ax, by - ay);
        if (!on || len < 0.06) {
          shafts.setMatrixAt(i, hide);
          heads.setMatrixAt(i, hide);
        } else {
          const a = Math.atan2(by - ay, bx - ax);
          const head = 0.09;
          q.setFromEuler(e.set(0, 0, a));
          shafts.setMatrixAt(i, m.compose(v.set(ax + (Math.cos(a) * (len - head)) / 2, ay + (Math.sin(a) * (len - head)) / 2, B.z), q, s.set(len - head, 1, 1)));
          heads.setMatrixAt(i, m.compose(v.set(bx - Math.cos(a) * head * 0.5, by - Math.sin(a) * head * 0.5, B.z), q, s.set(1, 1, 1)));
          shafts.setColorAt(i, colour.set(col));
          heads.setColorAt(i, colour.set(col));
          if (shafts.instanceColor) shafts.instanceColor.needsUpdate = true;
          if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
        }
        shafts.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
      },
      moveCrab(x, y, z) {
        crab.position.set(x, y, z);
      },
      setDial(angle) {
        dial.rotation.z = angle;
      },
      setBar,
    },
    shot: { position: [0, 1.72, 3.4], target: [0, 1.66, B.z], fov: 52 },
    dispose() {
      ghosts.dispose();
      freeMesh(shafts);
      freeMesh(heads);
      ropeMat.dispose();
      barMat.dispose();
      partMat.dispose();
      crabMap.dispose();
      crabMat.dispose();
    },
  };
}
