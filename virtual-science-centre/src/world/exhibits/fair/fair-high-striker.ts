// The high striker: a 6 m tower with a rail, a scale and a bell 5.0 m above the puck; a pad and a pivoted
// mallet to swing down onto it; a rack of three pucks; and a board of cards for the prediction.
// Built around its own origin: the visitor stands on the +z side, the tower in the middle, the mallet to its right.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { STRIKER } from '../../../stations/data/fair/fair-high-striker';
import { BODY, FONT } from '../../campus/base/signs';
import { Pieces, grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';

export interface StrikerRig {
  /** the exhibit's own frame: x to the visitor's right, y up */
  root: THREE.Object3D;
  grips: { mallet: THREE.Object3D; pucks: THREE.Object3D[]; cards: THREE.Object3D[] };
  /** the mallet's pivot */
  pivot: THREE.Vector3;
  /** the mallet, radians above the pad */
  setMallet(angle: number): void;
  /** which puck is on the rail (by its place in the list of pucks) and how high it is above its rest */
  setPuck(fitted: number, height: number): void;
  /** the marker left where the last puck turned back, and the one that shows where the 2.0 kg puck would have reached; null hides */
  setMarks(reached: number | null, standard: number | null): void;
  /** which card is marked, or null */
  setCard(index: number | null): void;
  /** a closer look at the mallet, the pad, the rack and the cards, in the exhibit's own frame */
  nearView: { position: [number, number, number]; target: [number, number, number]; fov: number };
  tags: { puck: THREE.Object3D; pad: THREE.Object3D; reached: THREE.Object3D; cards: THREE.Object3D };
  busy: boolean;
}

/** height of the puck's middle at rest: heights on the scale are measured from here */
export const REST = 0.62;
/** where the rail stands, and the pivot of the mallet, in the exhibit's own frame */
export const RAIL_X = 0.24;
export const RAIL_Z = 0.06;
export const PIVOT = { x: 2.1, y: 0.66, z: 0.06 };
const RACK = { x: -1.3, y: 0.92, z: 0.06, gap: 0.3 };
const BOARD = { x: 3.4, z: 0.05, ry: -0.42, w: 2.0, h: 1.5, y: 1.45 };
const CARD = { w: 0.56, h: 0.3, y: 1.0, gap: 0.63 };
export const GUESSES = ['half', 'same', 'twice'] as const;
const CARD_TEXT = ['Half as high', 'Just as high', 'Twice as high'];
/** the pucks' sizes: across and tall, in metres. The volume doubles with the mass. */
const SIZE: [number, number][] = [[0.16, 0.07], [0.2, 0.09], [0.25, 0.115]];
const PUCK_COLOUR = [0x1f8f95, 0xd9412f, 0xf2b824];
const DARK = 0x2c3035;
const STEEL = 0x8d9499;
const PURPLE = 0x8c2a98;
const YELLOW = 0xf2b824;
const RED = 0xd9412f;

export function build(kit: ExhibitKit): Exhibit<StrikerRig> {
  const object = new THREE.Group();
  const top = REST + STRIKER.bell;

  /* ---- the tower: a tall board with the rail and the scale, the bell at the top, and the base with its pad ---- */
  kit.paint.box(1.7, 0.5, 0.74, 0.42, 0.25, 0.04, DARK);
  kit.paint.box(1.0, top + 0.5 - 0.5, 0.07, 0, 0.5 + (top + 0.5 - 0.5) / 2, -0.07, PURPLE);
  kit.paint.box(1.1, 0.12, 0.12, 0, top + 0.56, -0.07, YELLOW);
  kit.steel.box(0.045, top - 0.5 + 0.1, 0.035, RAIL_X, 0.5 + (top - 0.5 + 0.1) / 2, RAIL_Z - 0.06, STEEL);
  // the bell: a dome over the top of the rail
  kit.paint.add(place(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), RAIL_X, top + 0.07, RAIL_Z), 0xe2b33a);
  kit.steel.box(0.05, 0.14, 0.05, RAIL_X, top + 0.33, RAIL_Z, DARK);
  // the pad the mallet comes down on
  kit.paint.box(0.4, 0.1, 0.42, PIVOT.x - STRIKER.handle, 0.55, PIVOT.z, RED);
  const SCALE = { w: 0.46, from: -0.2, to: STRIKER.bell + 0.2, x: -0.22 };
  kit.plates.add(
    SCALE.w,
    SCALE.to - SCALE.from,
    [SCALE.x, REST + (SCALE.from + SCALE.to) / 2, -0.03],
    (c, w, h) => {
      const y = (metres: number) => h - ((metres - SCALE.from) / (SCALE.to - SCALE.from)) * h;
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.textBaseline = 'middle';
      for (let i = 0; i <= STRIKER.bell * 2; i++) {
        const metres = i / 2;
        const whole = i % 2 === 0;
        c.strokeStyle = '#14213a';
        c.lineWidth = whole ? 3 : 1.5;
        c.beginPath();
        c.moveTo(w, y(metres));
        c.lineTo(w * (whole ? 0.55 : 0.75), y(metres));
        c.stroke();
        if (whole && metres < STRIKER.bell) {
          c.fillStyle = '#14213a';
          c.font = `800 ${w * 0.32}px ${BODY}`;
          c.textAlign = 'left';
          c.fillText(`${metres} m`, w * 0.06, y(metres));
        }
      }
      c.fillStyle = '#e2b33a';
      c.fillRect(0, y(STRIKER.bell) - w * 0.2, w, w * 0.4);
      c.fillStyle = '#14213a';
      c.font = `800 ${w * 0.3}px ${BODY}`;
      c.textAlign = 'center';
      c.fillText(`${STRIKER.bell.toFixed(1)} m`, w / 2, y(STRIKER.bell) + 1);
    },
    { px: 95 },
  );
  kit.colliders.push(boxCollider(0.4, 1.5, 0, 1.8, 3, 0.9));

  /* ---- the mallet's stand ---- */
  kit.steel.box(0.1, PIVOT.y + 0.06, 0.08, PIVOT.x, (PIVOT.y + 0.06) / 2, PIVOT.z - 0.12, DARK);
  kit.paint.box(0.4, 0.05, 0.4, PIVOT.x, 0.025, PIVOT.z - 0.08, DARK);
  kit.colliders.push(boxCollider(PIVOT.x - 0.1, 0.5, PIVOT.z, 0.7, 1, 0.5));

  /* ---- the rack of pucks ---- */
  kit.timber.box(1.0, 0.05, 0.34, RACK.x, RACK.y - 0.025, RACK.z, 0xb98a5a, 0, 'turn');
  for (const s of [-1, 1]) kit.steel.box(0.05, RACK.y - 0.05, 0.05, RACK.x + s * 0.42, (RACK.y - 0.05) / 2, RACK.z, DARK);
  kit.colliders.push(boxCollider(RACK.x, 0.5, RACK.z, 1.0, 1, 0.4));

  /* ---- the board of cards, turned towards the visitor ---- */
  const board = new THREE.Group();
  board.position.set(BOARD.x, 0, BOARD.z);
  board.rotation.y = BOARD.ry;
  board.updateMatrix();
  const B = board.matrix;
  for (const x of [-0.8, 0.8]) kit.steel.add(place(new THREE.BoxGeometry(0.07, BOARD.y + BOARD.h / 2, 0.07), x, (BOARD.y + BOARD.h / 2) / 2, -0.04).applyMatrix4(B), DARK);
  kit.paint.add(place(new THREE.BoxGeometry(BOARD.w + 0.1, BOARD.h + 0.1, 0.045), 0, BOARD.y, 0).applyMatrix4(B), 0x26303b);
  const cardX = (i: number) => (i - 1) * CARD.gap;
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
      c.fillText('High striker', w / 2, 0.14 * px);
      c.fillStyle = '#14213a';
      c.font = `600 ${0.092 * px}px ${BODY}`;
      c.fillText('The bell is 5.0 m above the puck.', w / 2, y(1.8));
      c.fillText('Fit another puck. With the same hit, how high', w / 2, y(1.6));
      c.fillText('will it go, compared with the 2.0 kg puck?', w / 2, y(1.47));
      CARD_TEXT.forEach((text, i) => {
        c.fillStyle = '#ffffff';
        c.strokeStyle = '#8c2a98';
        c.lineWidth = 0.02 * px;
        c.beginPath();
        c.roundRect(x(cardX(i) - CARD.w / 2), y(CARD.y + CARD.h / 2), CARD.w * px, CARD.h * px, 0.04 * px);
        c.fill();
        c.stroke();
        c.fillStyle = '#14213a';
        c.font = `800 ${0.085 * px}px ${BODY}`;
        c.fillText(text, x(cardX(i)), y(CARD.y));
      });
    },
    { ry: BOARD.ry, px: 230 },
  );
  kit.colliders.push(boxCollider(BOARD.x, 1.1, BOARD.z, BOARD.w + 0.1, 2.2, 0.3, BOARD.ry));

  /* ---- what moves: the mallet; the pucks and the markers ---- */
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number) => parts.push(tint(g.index ? g.toNonIndexed() : g, colour));
  // the mallet lies along -x from its pivot, with the head at the far end
  add(place(new THREE.CylinderGeometry(0.026, 0.03, STRIKER.handle, 8), -STRIKER.handle / 2, 0, 0, 0, 0, Math.PI / 2), 0xb98a5a);
  add(place(roundedBox(0.22, 0.3, 0.22, 0.05, 2), -STRIKER.handle, 0, 0), DARK);
  add(place(new THREE.BoxGeometry(0.235, 0.05, 0.235), -STRIKER.handle, 0.09, 0), YELLOW);
  add(place(new THREE.BoxGeometry(0.235, 0.05, 0.235), -STRIKER.handle, -0.09, 0), YELLOW);
  add(place(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), 0, 0, -0.03, Math.PI / 2), STEEL);
  const mallet = new THREE.Mesh(merge(parts), material);
  mallet.castShadow = true;
  mallet.position.set(PIVOT.x, PIVOT.y, PIVOT.z);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const malletGrip = grip(unseen, 0.7, 0.6, 0.45, -STRIKER.handle + 0.12, 0, 0);
  mallet.add(malletGrip);

  const plain = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.15 });
  const discs = new Pieces(new THREE.CylinderGeometry(0.5, 0.5, 1, 18), plain, 6, [0.6, 3.1, 0], 4.6);
  const [REACHED, STANDARD, MARK] = [3, 4, 5];
  PUCK_COLOUR.forEach((colour, i) => discs.colour(i, colour));
  discs.colour(REACHED, 0xff6a1f);
  discs.colour(STANDARD, 0xffffff);
  discs.colour(MARK, YELLOW);
  const puckGrips = STRIKER.pucks.map(() => grip(unseen, 0.34, 0.3, 0.34));
  const cards = GUESSES.map((_, i) => {
    const g = grip(unseen, CARD.w, CARD.h, 0.08, cardX(i), CARD.y, 0.04);
    board.add(g);
    return g;
  });
  const tag = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const tags = { puck: tag(object, RAIL_X + 0.42, REST, RAIL_Z), pad: tag(object, PIVOT.x - STRIKER.handle + 0.1, 0.2, PIVOT.z + 0.3), reached: tag(object, SCALE.x - 0.45, REST, 0), cards: tag(board, 0, CARD.y - CARD.h / 2 - 0.38, 0.05) };
  object.add(mallet, discs.mesh, board, ...puckGrips);

  const rig: StrikerRig = {
    root: object,
    grips: { mallet: malletGrip, pucks: puckGrips, cards },
    pivot: new THREE.Vector3(PIVOT.x, PIVOT.y, PIVOT.z),
    nearView: { position: [1.3, 1.9, 7.6], target: [1.3, 1.56, 0], fov: 42 },
    busy: false,
    setMallet(angle) {
      mallet.rotation.z = -angle;
    },
    setPuck(fitted, height) {
      STRIKER.pucks.forEach((_, i) => {
        const [across, tall] = SIZE[i];
        const x = i === fitted ? RAIL_X : RACK.x + (i - 1) * RACK.gap;
        const y = i === fitted ? REST + height : RACK.y + tall / 2;
        const z = i === fitted ? RAIL_Z : RACK.z;
        discs.set(i, x, y, z, across, tall, across);
        puckGrips[i].position.set(x, y, z);
      });
      tags.puck.position.y = REST + height + 0.12;
    },
    setMarks(reached, standard) {
      // each marker is a thin bar across the scale
      if (reached === null) discs.hide(REACHED);
      else discs.set(REACHED, SCALE.x, REST + reached, 0, 0.022, SCALE.w + 0.08, 0.022, 0, 0, Math.PI / 2);
      if (standard === null) discs.hide(STANDARD);
      else discs.set(STANDARD, SCALE.x, REST + standard, 0.012, 0.016, SCALE.w + 0.08, 0.016, 0, 0, Math.PI / 2);
      tags.reached.position.y = REST + (reached ?? 0) + 0.02;
    },
    setCard(index) {
      if (index === null) discs.hide(MARK);
      else {
        const at = new THREE.Vector3(cardX(index), CARD.y - CARD.h / 2 - 0.05, 0.04).applyMatrix4(B);
        discs.set(MARK, at.x, at.y, at.z, 0.04, CARD.w, 0.04, 0, BOARD.ry, Math.PI / 2);
      }
    },
    tags,
  };
  rig.setMallet(0);
  rig.setPuck(STRIKER.pucks.indexOf(STRIKER.standard), 0);
  rig.setMarks(null, null);
  rig.setCard(null);

  return {
    object,
    rig,
    // The game puts the shot's target in the middle of the screen that the panel leaves free, which is under half
    // of its height: the whole tower, from the grass to the bell, has to fit in that band.
    shot: { position: [1.1, 3.4, 11.8], target: [1.1, 3.78, 0], fov: 62 },
    dispose() {
      material.dispose();
      plain.dispose();
      unseen.dispose();
      mallet.geometry.dispose();
      malletGrip.geometry.dispose();
      discs.dispose();
      for (const g of [...puckGrips, ...cards]) g.geometry.dispose();
    },
  };
}
