// The drop timer: a 6 m mast with a carriage that slides on it and holds two balls in claws over a pair of
// landing plates; a lever that opens the claws; a tall clear tube with a coin and a feather, a hand pump and
// a valve; and a board of time cards for the prediction.
// Built around its own origin: the visitor stands on the +z side, the mast is on the left and the tube on the right.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { DROP } from '../../../stations/data/fair/fair-drop-timer';
import { BODY, FONT } from '../../campus/base/signs';
import { Pieces, grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';

export interface DropRig {
  /** the exhibit's own frame: x to the visitor's right, y up */
  root: THREE.Object3D;
  /** what the hand takes hold of */
  grips: { carriage: THREE.Object3D; steel: THREE.Object3D; wood: THREE.Object3D; lever: THREE.Object3D; pump: THREE.Object3D; valve: THREE.Object3D; catch: THREE.Object3D; cards: THREE.Object3D[] };
  /** a point on the mast's line at the level of the landing plates: heights are measured up from here */
  mastFoot: THREE.Vector3;
  /** the pump handle's line: its top, and how far it travels down, in metres */
  pumpTop: THREE.Vector3;
  pumpTravel: number;
  /** the carriage at a drop height (metres above the plates), with its claws shut or open */
  setCarriage(height: number, open: boolean): void;
  /** a ball with its lowest point this far above its landing plate */
  setBall(ball: 'steel' | 'wood', height: number): void;
  /** the lever: 0 up, 1 pulled right down */
  setLever(pulled: number): void;
  /** the pump handle: 0 up, 1 pushed right down */
  setPump(down: number): void;
  /** how far the coin and the feather have fallen in the tube, and how much the feather rocks (0 to 1) */
  setTube(coin: number, feather: number, rock: number): void;
  /** which time card is marked, or null */
  setCard(index: number | null): void;
  /** a closer look at the tube and its pump, in the exhibit's own frame */
  tubeView: { position: [number, number, number]; target: [number, number, number]; fov: number };
  /** places for name tags */
  tags: { carriage: THREE.Object3D; plates: THREE.Object3D; tube: THREE.Object3D; cards: THREE.Object3D };
  busy: boolean;
}

const MAST_X = -1.7;
/** the balls hang in front of the mast, over the plates */
const ARM_Z = 0.36;
const PLATE_TOP = 0.22;
/** the balls are drawn large, so that they can be seen from where the whole mast is in view */
const R = 0.085;
const BALL_X = { steel: MAST_X - 0.24, wood: MAST_X + 0.24 };
const LEVER = { x: -0.72, y: 0.98, z: ARM_Z, length: 0.42 };
const TUBE = { x: 0.95, z: 0.3, floor: 0.46, radius: 0.15 };
const PUMP = { x: 1.8, z: 0.5, top: 1.22, travel: 0.42 };
const BOARD = { x: 3.3, z: 0.05, ry: -0.42, w: 2.0, h: 1.5, y: 1.45 };
const CARD = { w: 0.32, h: 0.3, y: 1.05, gap: 0.37 };
const DARK = 0x2c3035;
const STEEL = 0x8d9499;
const PURPLE = 0x8c2a98;
const YELLOW = 0xf2b824;
const RED = 0xd9412f;

export function build(kit: ExhibitKit): Exhibit<DropRig> {
  const object = new THREE.Group();
  const top = DROP.heights[DROP.heights.length - 1];

  /* ---- the mast, the landing plates and the ruler ---- */
  kit.paint.box(1.2, 0.2, 0.84, MAST_X, 0.1, ARM_Z - 0.06, DARK);
  for (const x of [BALL_X.steel, BALL_X.wood]) kit.paint.box(0.3, 0.02, 0.3, x, PLATE_TOP - 0.01, ARM_Z, YELLOW);
  kit.steel.box(0.14, PLATE_TOP + top + 0.75, 0.14, MAST_X, (PLATE_TOP + top + 0.75) / 2, 0, STEEL);
  kit.paint.box(0.3, 0.1, 0.3, MAST_X, PLATE_TOP + top + 0.8, 0, PURPLE);
  const RULER = { w: 0.5, h: top + 0.5, x: MAST_X - 0.72 };
  kit.paint.box(RULER.w + 0.06, RULER.h + 0.06, 0.04, RULER.x, PLATE_TOP + RULER.h / 2 - 0.1, 0, 0xf4f1e8);
  kit.steel.box(0.06, 0.3, 0.06, RULER.x, 0.15, -0.02, DARK);
  kit.plates.add(
    RULER.w,
    RULER.h,
    [RULER.x, PLATE_TOP + RULER.h / 2 - 0.1, 0.022],
    (c, w, h) => {
      const y = (metres: number) => h - ((metres + 0.1) / RULER.h) * h;
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.textBaseline = 'middle';
      for (let i = 0; i <= top * 4; i++) {
        const metres = i / 4;
        const whole = i % 4 === 0;
        c.strokeStyle = '#14213a';
        c.lineWidth = whole ? 3 : 1.5;
        c.beginPath();
        c.moveTo(w, y(metres));
        c.lineTo(w * (whole ? 0.55 : 0.78), y(metres));
        c.stroke();
        if (whole && !DROP.heights.includes(metres as 5)) {
          c.fillStyle = '#5b6577';
          c.font = `700 ${w * 0.3}px ${BODY}`;
          c.textAlign = 'left';
          c.fillText(`${metres}`, w * 0.08, y(metres));
        }
      }
      // the three marks the carriage stops at
      for (const metres of DROP.heights) {
        c.fillStyle = '#8c2a98';
        c.fillRect(0, y(metres) - w * 0.2, w, w * 0.4);
        c.fillStyle = '#ffffff';
        c.font = `800 ${w * 0.3}px ${BODY}`;
        c.textAlign = 'center';
        c.fillText(`${Number.isInteger(metres) ? metres.toFixed(1) : metres} m`, w / 2, y(metres) + 1);
      }
    },
    { px: 95 },
  );
  kit.colliders.push(boxCollider(MAST_X - 0.25, 1.5, 0.15, 1.7, 3, 0.95));

  /* ---- the lever's post ---- */
  kit.steel.box(0.09, LEVER.y, 0.09, LEVER.x, LEVER.y / 2, LEVER.z, DARK);
  kit.paint.box(0.3, 0.04, 0.3, LEVER.x, 0.02, LEVER.z, DARK);
  kit.colliders.push(boxCollider(LEVER.x, 0.7, LEVER.z, 0.3, 1.4, 0.3));

  /* ---- the tube: clear, with a cap at each end, on a post; a catch to pull and a valve to open ---- */
  const tubeTop = TUBE.floor + DROP.tube + 0.3;
  kit.glass.add(place(new THREE.CylinderGeometry(TUBE.radius, TUBE.radius, tubeTop - TUBE.floor, 18, 1, true), TUBE.x, (tubeTop + TUBE.floor) / 2, TUBE.z), 0xffffff);
  kit.steel.cyl(TUBE.radius + 0.03, TUBE.radius + 0.05, TUBE.floor - 0.3, TUBE.x, 0.3, TUBE.z, DARK, 16);
  kit.steel.cyl(TUBE.radius + 0.03, TUBE.radius + 0.03, 0.1, TUBE.x, tubeTop, TUBE.z, DARK, 16);
  kit.steel.box(0.07, tubeTop + 0.1, 0.07, TUBE.x, (tubeTop + 0.1) / 2, TUBE.z - TUBE.radius - 0.08, STEEL);
  kit.paint.box(0.6, 0.3, 0.5, TUBE.x, 0.15, TUBE.z - 0.05, DARK);
  // the catch: a pull knob on an arm at hand height, linked to the top by a rod
  const CATCH = { x: TUBE.x + 0.36, y: 1.25, z: TUBE.z + 0.02 };
  kit.steel.box(0.03, tubeTop - CATCH.y, 0.03, CATCH.x, (tubeTop + CATCH.y) / 2, CATCH.z - 0.12, STEEL);
  kit.steel.box(0.36, 0.03, 0.03, TUBE.x + 0.2, tubeTop + 0.03, CATCH.z - 0.12, STEEL);
  kit.paint.add(place(new THREE.SphereGeometry(0.07, 12, 8), CATCH.x, CATCH.y - 0.05, CATCH.z - 0.1), RED);
  // the valve: a small wheel on the foot of the tube
  const VALVE = { x: TUBE.x - 0.3, y: 0.38, z: TUBE.z + 0.12 };
  kit.paint.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 12), VALVE.x, VALVE.y, VALVE.z, Math.PI / 2), YELLOW);
  kit.steel.box(0.2, 0.04, 0.04, VALVE.x + 0.1, VALVE.y, VALVE.z - 0.06, STEEL);
  kit.colliders.push(boxCollider(TUBE.x, 1.3, TUBE.z, 0.8, 2.6, 0.7));

  /* ---- the hand pump and its hose ---- */
  kit.paint.cyl(0.055, 0.055, 0.7, PUMP.x, 0.04, PUMP.z, PURPLE, 10);
  kit.paint.box(0.34, 0.04, 0.16, PUMP.x, 0.02, PUMP.z, DARK);
  kit.paint.beam([PUMP.x, 0.12, PUMP.z], [TUBE.x + 0.15, 0.36, TUBE.z + 0.05], 0.03, DARK);
  kit.colliders.push(boxCollider(PUMP.x, 0.6, PUMP.z, 0.4, 1.2, 0.3));

  /* ---- the board of time cards, turned towards the visitor ---- */
  const board = new THREE.Group();
  board.position.set(BOARD.x, 0, BOARD.z);
  board.rotation.y = BOARD.ry;
  board.updateMatrix();
  const B = board.matrix;
  for (const x of [-0.8, 0.8]) kit.steel.add(place(new THREE.BoxGeometry(0.07, BOARD.y + BOARD.h / 2, 0.07), x, (BOARD.y + BOARD.h / 2) / 2, -0.04).applyMatrix4(B), DARK);
  kit.paint.add(place(new THREE.BoxGeometry(BOARD.w + 0.1, BOARD.h + 0.1, 0.045), 0, BOARD.y, 0).applyMatrix4(B), 0x26303b);
  const cardX = (i: number) => (i - (DROP.cards.length - 1) / 2) * CARD.gap;
  kit.plates.add(
    BOARD.w,
    BOARD.h,
    new THREE.Vector3(0, BOARD.y, 0.026).applyMatrix4(B).toArray(),
    (c, w, h) => {
      const px = w / BOARD.w;
      const x = (metres: number) => w / 2 + metres * px;
      const y = (metres: number) => (BOARD.y + BOARD.h / 2 - metres) * px;
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#5a1c66';
      c.fillRect(0, 0, w, 0.26 * px);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${0.16 * px}px ${FONT}`;
      c.fillText('Drop timer', w / 2, 0.14 * px);
      c.fillStyle = '#14213a';
      c.font = `600 ${0.092 * px}px ${BODY}`;
      c.fillText('Steel ball 2.0 kg. Wooden ball 0.2 kg.', w / 2, y(1.79), w * 0.94);
      c.fillText('Time them from two heights. Then predict', w / 2, y(1.61), w * 0.94);
      c.fillText('the time from the third: pick a card.', w / 2, y(1.48), w * 0.94);
      DROP.cards.forEach((seconds, i) => {
        c.fillStyle = '#ffffff';
        c.strokeStyle = '#8c2a98';
        c.lineWidth = 0.02 * px;
        c.beginPath();
        c.roundRect(x(cardX(i) - CARD.w / 2), y(CARD.y + CARD.h / 2), CARD.w * px, CARD.h * px, 0.04 * px);
        c.fill();
        c.stroke();
        c.fillStyle = '#14213a';
        c.font = `800 ${0.088 * px}px ${BODY}`;
        c.fillText(`${seconds.toFixed(2)} s`, x(cardX(i)), y(CARD.y));
      });
    },
    { ry: BOARD.ry, px: 230 },
  );
  kit.colliders.push(boxCollider(BOARD.x, 1.1, BOARD.z, BOARD.w + 0.1, 2.2, 0.3, BOARD.ry));

  /* ---- what moves: the carriage and its claws, the lever, the pump handle, the card marker; the balls, the coin and the feather ---- */
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.15 });
  const boxes = new Pieces(new THREE.BoxGeometry(1, 1, 1), material, 10, [0.6, 2.9, 0.3], 4.6);
  const balls = new Pieces(new THREE.SphereGeometry(1, 12, 8), material, 5, [0.6, 2.9, 0.3], 4.6);
  const [SLEEVE, ARM, F0, , , , LEVER_BAR, ROD, BAR, MARK] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const [STEEL_BALL, WOOD_BALL, COIN, FEATHER, KNOB] = [0, 1, 2, 3, 4];
  boxes.colour(SLEEVE, PURPLE);
  boxes.colour(ARM, PURPLE);
  for (let i = 0; i < 4; i++) boxes.colour(F0 + i, DARK);
  boxes.colour(LEVER_BAR, STEEL);
  boxes.colour(ROD, STEEL);
  boxes.colour(BAR, RED);
  boxes.colour(MARK, YELLOW);
  balls.colour(STEEL_BALL, 0xaab3bd);
  balls.colour(WOOD_BALL, 0xc68f4f);
  balls.colour(COIN, 0xe2b33a);
  balls.colour(FEATHER, 0xffffff);
  balls.colour(KNOB, RED);

  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grips = {
    carriage: grip(unseen, 1.1, 0.5, 0.5),
    steel: grip(unseen, 0.3, 0.3, 0.3),
    wood: grip(unseen, 0.3, 0.3, 0.3),
    lever: grip(unseen, 0.5, 0.6, 0.3, LEVER.x + 0.12, LEVER.y + 0.12, LEVER.z),
    pump: grip(unseen, 0.44, 0.3, 0.3),
    valve: grip(unseen, 0.26, 0.26, 0.2, VALVE.x, VALVE.y, VALVE.z),
    catch: grip(unseen, 0.26, 0.3, 0.26, CATCH.x, CATCH.y - 0.05, CATCH.z - 0.1),
    cards: DROP.cards.map((_, i) => {
      const g = grip(unseen, CARD.w, CARD.h, 0.08, cardX(i), CARD.y, 0.04);
      board.add(g);
      return g;
    }),
  };
  const tag = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const tags = { carriage: tag(object, MAST_X + 0.75, 0, ARM_Z), plates: tag(object, MAST_X, PLATE_TOP + 0.5, ARM_Z + 0.3), tube: tag(object, TUBE.x, tubeTop + 0.25, TUBE.z), cards: tag(board, 0, CARD.y - CARD.h / 2 - 0.38, 0.05) };
  object.add(boxes.mesh, balls.mesh, board, grips.carriage, grips.steel, grips.wood, grips.lever, grips.pump, grips.valve, grips.catch);

  const rig: DropRig = {
    root: object,
    grips,
    mastFoot: new THREE.Vector3(MAST_X, PLATE_TOP, ARM_Z),
    pumpTop: new THREE.Vector3(PUMP.x, PUMP.top, PUMP.z),
    pumpTravel: PUMP.travel,
    tubeView: { position: [1.3, 2.0, 7.9], target: [1.3, 1.8, 0.3], fov: 40 },
    busy: false,
    setCarriage(height, open) {
      // the claws grip the ball's middle: the sleeve and the arm sit just above it
      const y = PLATE_TOP + height + R * 2 + 0.08;
      boxes.set(SLEEVE, MAST_X, y, 0, 0.26, 0.3, 0.26);
      boxes.set(ARM, MAST_X, y, ARM_Z / 2 + 0.06, 0.74, 0.07, ARM_Z + 0.1);
      const spread = open ? R + 0.07 : R + 0.012;
      [BALL_X.steel, BALL_X.wood].forEach((x, k) => {
        for (const side of [-1, 1]) boxes.set(F0 + k * 2 + (side + 1) / 2, x + side * spread, y - 0.1, ARM_Z, 0.022, 0.2, 0.05, 0, 0, open ? side * 0.5 : 0);
      });
      grips.carriage.position.set(MAST_X, y - 0.05, ARM_Z / 2);
      tags.carriage.position.y = y + 0.1;
    },
    setBall(ball, height) {
      const x = BALL_X[ball];
      balls.set(ball === 'steel' ? STEEL_BALL : WOOD_BALL, x, PLATE_TOP + height + R, ARM_Z, R, R, R);
      grips[ball].position.set(x, PLATE_TOP + height + R, ARM_Z);
    },
    setLever(pulled) {
      // the lever stands up and to the right, and comes down to the right when it is pulled
      const a = 0.5 + pulled * 1.25;
      const dx = Math.sin(a) * LEVER.length;
      const dy = Math.cos(a) * LEVER.length;
      boxes.set(LEVER_BAR, LEVER.x + dx / 2, LEVER.y + dy / 2, LEVER.z, 0.04, LEVER.length, 0.04, 0, 0, -a);
      balls.set(KNOB, LEVER.x + dx, LEVER.y + dy, LEVER.z, 0.062, 0.062, 0.062);
    },
    setPump(down) {
      const y = PUMP.top - down * PUMP.travel;
      boxes.set(ROD, PUMP.x, y - 0.26, PUMP.z, 0.025, 0.5, 0.025);
      boxes.set(BAR, PUMP.x, y, PUMP.z, 0.32, 0.05, 0.05);
      grips.pump.position.set(PUMP.x, y, PUMP.z);
    },
    setTube(coin, feather, rock) {
      const from = TUBE.floor + DROP.tube;
      // the coin falls flat; the feather hangs upright and rocks as the air holds it up
      balls.set(COIN, TUBE.x - 0.06, from - coin + 0.016, TUBE.z, 0.075, 0.016, 0.075);
      balls.set(FEATHER, TUBE.x + 0.06, from - feather + 0.04, TUBE.z, 0.15, 0.04, 0.016, 0, 0, rock * 0.5);
    },
    setCard(index) {
      if (index === null) boxes.hide(MARK);
      else {
        const at = new THREE.Vector3(cardX(index), CARD.y - CARD.h / 2 - 0.05, 0.04).applyMatrix4(B);
        boxes.set(MARK, at.x, at.y, at.z, CARD.w, 0.05, 0.03, 0, BOARD.ry, 0);
      }
    },
    tags,
  };
  const rest = () => {
    rig.setCarriage(DROP.heights[0], true);
    rig.setBall('steel', 0);
    rig.setBall('wood', 0);
    rig.setLever(0);
    rig.setPump(0);
    rig.setTube(0, 0, 0);
    rig.setCard(null);
  };
  rest();

  return {
    object,
    rig,
    // The game puts the shot's target in the middle of the screen that the panel leaves free, which is under half
    // of its height: the whole mast, from the plates and the balls on the grass to the 5.0 m mark, has to fit in that band.
    shot: { position: [0.8, 3.2, 11.4], target: [0.8, 3.1, 0], fov: 62 },
    dispose() {
      material.dispose();
      unseen.dispose();
      boxes.dispose();
      balls.dispose();
      for (const g of [grips.carriage, grips.steel, grips.wood, grips.lever, grips.pump, grips.valve, grips.catch, ...grips.cards]) (g as THREE.Mesh).geometry.dispose();
    },
  };
}
