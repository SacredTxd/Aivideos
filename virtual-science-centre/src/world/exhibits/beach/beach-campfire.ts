// The campfire: a ring of stones with a bed of embers raked out to one side, a pot on a tripod, a steel poker and a
// wooden stick with beads stuck on with wax, a paper spiral on a swinging arm, three stands for cards beside the fire,
// each with a thermometer, and four wooden tags. The flames themselves belong to the beach (world/beach/fire.ts).
// Everything that moves is two draw calls: the parts, and the tags with their printed words.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../../core/geo';
import { rng, TAU } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { BEADS, CARDS, TAGS, type Card, type Evidence, type Rod, type Tag } from '../../../stations/sims/beach/beach-campfire.model';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import { Parts, shape, type Piece } from '../../camp/parts';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

const IRON = 0x30343a;
const LOG = 0x8a6a48;
const CHAR = 0x2a211b;

/* the rods: a point at the edge of the embers, and the way out along the rod, up to the handle */
const EDGE = new THREE.Vector3(0.92, 0.15, 0);
const TILT = 0.297;
const ALONG = new THREE.Vector3(Math.cos(TILT), Math.sin(TILT), 0);
const ROD_Z: Record<Rod, number> = { steel: 0.3, wood: -0.12 };
/** how much of a rod lies in the embers when it is pushed in, its whole length, and how far it can be pulled back */
const BURIED = 0.12;
const LENGTH = 1.0;
export const PULL = 0.26;

/* the arm the spiral hangs from */
const POST = { x: 1.62, z: -0.95, y: 1.98, arm: 1.93 };
export const ARM = { rest: Math.atan2(1.72, 0.88), over: Math.atan2(1.05, -1.62) };

/* the card stands: all 1.6 m from the middle of the fire */
const STANDS = [176, 152, 128].map((d) => {
  const a = (d * Math.PI) / 180;
  return { x: Math.cos(a) * 1.6, z: -Math.sin(a) * 1.6, yaw: Math.atan2(-Math.cos(a), Math.sin(a)) };
});
const CARD_Y = 0.72;
const DIAL_Y = 1.08;
const DIAL = { min: 20, max: 60, sweep: 1.5 * Math.PI };

const BOARDS: Record<Evidence, { x: number; y: number; z: number; text: string }> = {
  beads: { x: 1.55, y: 1.02, z: -0.55, text: 'Falling beads' },
  spiral: { x: 1.62, y: 1.8, z: -0.9, text: 'Turning spiral' },
  cards: { x: -1.62, y: 1.78, z: -0.62, text: 'Warming cards' },
};
const RACK = { x: -2.62, z: -0.1, top: 1.72, step: 0.21 };
const WORDS: Record<Tag, string> = { conduction: 'Conduction', convection: 'Convection', radiation: 'Radiation', face: 'Your face' };
const TAG_W = 0.6;
const TAG_H = 0.165;

type Part = Rod | `${Rod}${number}` | 'arm' | 'spiral' | Card | `needle${number}`;

export interface CampfireRig {
  root: THREE.Object3D;
  /** unseen boxes to take hold of */
  /** `both`: round the two rods' handles, which lie close together when seen from the benches */
  grips: { rods: Record<Rod, THREE.Object3D>; both: THREE.Object3D; spiral: THREE.Object3D; cards: Record<Card, THREE.Object3D>; tags: Record<Tag, THREE.Object3D> };
  /** how far a rod is pulled back from the embers, in metres (0: its end is in them) */
  setRod(rod: Rod, back: number): void;
  /** for each bead, how many seconds ago its wax melted, or null while it is held */
  setBeads(rod: Rod, fell: (number | null)[]): void;
  /** the angle of the arm (between ARM.over and ARM.rest) and of the spiral, in radians */
  setArm(angle: number, turn: number): void;
  /** Put a card in the exhibit's own space; `yaw` as an exhibit's. */
  setCard(card: Card, x: number, y: number, z: number, yaw: number): void;
  /** what the thermometer of a stand reads, in °C */
  setDial(stand: number, celsius: number): void;
  setTag(tag: Tag, x: number, y: number, z: number): void;
  /** places in the exhibit's own space */
  places: {
    /** where the rods' line starts (at z of the rod) and the way it runs, up to the handle */
    rod(rod: Rod): { from: THREE.Vector3; along: THREE.Vector3 };
    bead(rod: Rod, i: number): THREE.Vector3;
    post: THREE.Vector3;
    spiral(angle: number): THREE.Vector3;
    stand(i: number): { at: THREE.Vector3; yaw: number; dial: THREE.Vector3 };
    /** where a card waits before it is hung up */
    crate(card: Card): { at: THREE.Vector3; yaw: number };
    rack(tag: Tag): THREE.Vector3;
    board(e: Evidence): THREE.Vector3;
    hook(tag: Tag, e: Evidence): THREE.Vector3;
  };
  /** a closer look at the two rods */
  close: { position: [number, number, number]; target: [number, number, number]; fov: number };
}

/** A paper spiral hanging from its middle: a strip that winds outwards and downwards, striped so that its turning shows. */
function spiralShape(): THREE.BufferGeometry {
  const N = 84;
  const TURNS = 3;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const at = (i: number, out: number): number[] => {
    const k = i / N;
    const a = k * TURNS * TAU;
    const r = 0.03 + 0.17 * k + out;
    return [Math.cos(a) * r, -0.42 * k - out * 0.35, Math.sin(a) * r];
  };
  for (let i = 0; i < N; i++) {
    const [a, b, p, q] = [at(i, 0), at(i, 0.045), at(i + 1, 0), at(i + 1, 0.045)];
    c.setHex(Math.floor((i / N) * TURNS * 4) % 2 ? 0xe2572f : 0xf6e7c4);
    for (const v of [a, p, b, b, p, q]) {
      pos.push(...v);
      nor.push(0, 1, 0);
      uv.push(0, 0);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** A card 0.34 m x 0.42 m, facing +z, on a wooden back board. Foil is crinkled: many small faces, some bright and some dark. */
function cardShape(card: Card): THREE.BufferGeometry {
  const back: Piece = [new THREE.BoxGeometry(0.36, 0.44, 0.012).translate(0, 0, -0.009), 0x8d6f4c];
  if (card !== 'foil') return shape([back, [new THREE.BoxGeometry(0.34, 0.42, 0.006), card === 'black' ? 0x0c0c0d : 0xf2f0ea]]);
  const R = rng(12);
  const g = new THREE.PlaneGeometry(0.34, 0.42, 7, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const edge = Math.abs(p.getX(i)) > 0.169 || Math.abs(p.getY(i)) > 0.209;
    p.setXYZ(i, p.getX(i) + (edge ? 0 : (R() - 0.5) * 0.03), p.getY(i) + (edge ? 0 : (R() - 0.5) * 0.03), 0.004 + R() * 0.012);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  const foil = shape([[flat, 0xffffff]]);
  const col = foil.attributes.color;
  for (let i = 0; i < col.count; i += 3) {
    const v = [0.42, 0.62, 0.8, 1.0][Math.floor(R() * 4)];
    for (let j = 0; j < 3; j++) col.setXYZ(i + j, v * 0.93, v * 0.98, v);
  }
  const plate = shape([back]);
  const both = shapeJoin(plate, foil);
  return both;
}
/** two finished shapes as one, their colours kept */
function shapeJoin(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const [p, q] = [a.attributes[name], b.attributes[name]];
    const array = new Float32Array(p.array.length + q.array.length);
    array.set(p.array);
    array.set(q.array, p.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(array, p.itemSize));
  }
  a.dispose();
  b.dispose();
  return out;
}

/** The four tags' words, one under the other, and a strip of plain wood. */
function tagTexture(): THREE.CanvasTexture {
  return canvasTex(512, 640, (c, w, h) => {
    const row = h / 5;
    c.fillStyle = '#b98d5a';
    c.fillRect(0, 0, w, h);
    const R = rng(3);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(70,40,15,${0.04 + R() * 0.08})`;
      c.fillRect(0, R() * h, w, 1 + R() * 2);
    }
    TAGS.forEach((t, i) => {
      c.fillStyle = t === 'face' ? '#7a2f1c' : '#2a1c10';
      c.font = `800 ${row * 0.62}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitText(c, WORDS[t], w / 2, row * (i + 0.54), w * 0.92);
    });
  });
}
function tagShape(i: number): THREE.BufferGeometry {
  const front = new THREE.PlaneGeometry(TAG_W, TAG_H).translate(0, 0, 0.0125);
  const uv = front.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 5);
  const body = roundedBox(TAG_W + 0.02, TAG_H + 0.02, 0.022, 0.008, 1);
  const wood = body.attributes.uv;
  for (let k = 0; k < wood.count; k++) wood.setXY(k, 0.1 + wood.getX(k) * 0.8, 0.03 + wood.getY(k) * 0.14);
  const cord: Piece[] = [-1, 1].map((s) => [place(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 5), s * 0.2, TAG_H / 2 + 0.05, 0, 0, 0, 0), 0xe8dcc0]);
  return shape([[front, 0xffffff], [body, 0xffffff], ...cord]);
}

export function build(kit: ExhibitKit): Exhibit<CampfireRig> {
  const R = rng(2207);
  const { stone, timber, steel, paint, plates } = kit;

  /* ---- the hearth: a ring of stones, open towards the bed of embers on the right; ash and charred logs in it ---- */
  const rock = (x: number, z: number, s: number) => {
    const g = new THREE.DodecahedronGeometry(s, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.88 + 0.24 * Math.abs(Math.sin(p.getX(i) * 31 + p.getY(i) * 47 + p.getZ(i) * 39 + x * 9));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    stone.add(place(g, x, s * 0.42, z, 0, R() * TAU, 0), new THREE.Color(0x8d8a85).multiplyScalar(0.72 + R() * 0.4));
  };
  for (let i = 0; i < 13; i++) {
    const a = 0.72 + (i / 12) * (TAU - 1.44);
    rock(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.125 + R() * 0.04);
  }
  for (const s of [-1, 1]) for (const x of [0.86, 1.08]) rock(x, s * 0.52, 0.085 + R() * 0.02);
  stone.add(place(new THREE.CircleGeometry(0.74, 28).rotateX(-Math.PI / 2), 0, 0.045, 0), 0x35322f);
  stone.add(place(new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), 0, 0.05, 0.02), 0x5c5853);
  stone.box(0.62, 0.09, 0.92, 0.78, 0.062, 0, 0x2e2b29);
  // small lumps of charcoal in the bed
  for (let i = 0; i < 26; i++) stone.add(place(new THREE.DodecahedronGeometry(0.028 + R() * 0.024, 0), 0.52 + R() * 0.5, 0.108, (R() - 0.5) * 0.74, R() * 3, R() * 3, 0), R() < 0.3 ? 0x5c5853 : 0x1f1d1b);
  const logAt = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, colour: number) => {
    const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
    const g = new THREE.CylinderGeometry(r * 0.92, r, d.length(), 9);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    timber.add(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), colour);
  };
  // the wood is stacked in crossed pairs
  for (const [y, turn] of [[0.12, 0.25], [0.24, 0.25 + Math.PI / 2], [0.35, 0.2]] as const) {
    const [ux, uz] = [Math.cos(turn), Math.sin(turn)];
    for (const s of [-1, 1]) {
      const [ox, oz] = [-uz * 0.19 * s, ux * 0.19 * s];
      const h = 0.4 - y * 0.25;
      logAt(ox - ux * h, y, oz - uz * h, ox + ux * h, y, oz + uz * h, 0.06, R() < 0.5 ? CHAR : 0x35281e);
    }
  }
  kit.colliders.push(cylinderCollider(0, 0, 0.95, 0.9), boxCollider(1.4, 0.4, 0.09, 0.9, 0.8, 1.05));

  /* ---- the pot on its tripod, over the back of the fire ---- */
  const top = new THREE.Vector3(0.02, 1.86, -0.56);
  for (const [x, z] of [[-0.98, -0.5], [0.98, -0.62], [0.02, -1.5]]) logAt(x, 0, z, top.x + (top.x - x) * 0.06, top.y + 0.1, top.z + (top.z - z) * 0.06, 0.03, LOG);
  steel.cyl(0.05, 0.05, 0.09, top.x, top.y - 0.03, top.z, 0xb9a57c, 10);
  steel.cyl(0.008, 0.008, 0.54, top.x, 1.32, top.z, IRON, 6);
  const pot: [number, number][] = [[0.001, 0.86], [0.13, 0.865], [0.2, 0.92], [0.21, 1.0], [0.195, 1.1], [0.212, 1.125], [0.2, 1.13], [0.18, 1.1]];
  steel.add(new THREE.LatheGeometry(pot.map(([r, y]) => new THREE.Vector2(r, y)), 22).translate(top.x, 0, top.z), 0x25282d);
  steel.add(place(new THREE.TorusGeometry(0.205, 0.008, 6, 20, Math.PI), top.x, 1.12, top.z), IRON);
  steel.cyl(0.18, 0.18, 0.006, top.x, 1.07, top.z, 0x9fb6c0, 18);

  /* ---- forked rests for the two rods ---- */
  for (const z of [ROD_Z.steel, ROD_Z.wood]) {
    const at = EDGE.clone().addScaledVector(ALONG, 0.72);
    steel.cyl(0.011, 0.011, at.y - 0.05, at.x, 0, z, IRON, 7);
    for (const s of [-1, 1]) steel.beam([at.x, at.y - 0.055, z], [at.x, at.y + 0.035, z + s * 0.04], 0.012, IRON);
  }

  /* ---- the post and the arm's bearing ---- */
  steel.cyl(0.028, 0.034, POST.y, POST.x, 0, POST.z, IRON, 10);
  steel.cyl(0.1, 0.12, 0.04, POST.x, 0, POST.z, IRON, 12);
  steel.cyl(0.045, 0.045, 0.07, POST.x, POST.y - 0.03, POST.z, IRON, 10);
  kit.colliders.push(cylinderCollider(POST.x, POST.z, 0.1, 2.2));

  /* ---- the three card stands with their thermometers ---- */
  const toEye = (x: number, z: number): number => Math.atan2(0.1 - x, 5.1 - z);
  STANDS.forEach((s) => {
    const back = [s.x - Math.sin(s.yaw) * 0.07, s.z - Math.cos(s.yaw) * 0.07];
    steel.cyl(0.014, 0.016, DIAL_Y, back[0], 0, back[1], IRON, 8);
    steel.cyl(0.12, 0.13, 0.025, back[0], 0, back[1], IRON, 14);
    steel.beam([back[0], CARD_Y + 0.2, back[1]], [s.x, CARD_Y + 0.2, s.z], 0.014, IRON);
    const yaw = toEye(s.x, s.z);
    const [nx, nz] = [Math.sin(yaw), Math.cos(yaw)];
    steel.add(place(new THREE.CylinderGeometry(0.155, 0.155, 0.04, 26).rotateX(Math.PI / 2), back[0], DIAL_Y, back[1], 0, yaw, 0), 0xb9bfc4);
    plates.add(0.29, 0.29, [back[0] + nx * 0.022, DIAL_Y, back[1] + nz * 0.022], (c, w, h) => {
      c.beginPath();
      c.arc(w / 2, h / 2, w * 0.49, 0, TAU);
      c.fillStyle = '#fbfaf4';
      c.fill();
      c.translate(w / 2, h / 2);
      c.lineCap = 'round';
      for (let t = DIAL.min; t <= DIAL.max; t += 2) {
        const a = dialAngle(t);
        const big = t % 10 === 0;
        c.strokeStyle = '#1c2733';
        c.lineWidth = w * (big ? 0.018 : 0.008);
        c.beginPath();
        c.moveTo(Math.sin(a) * w * 0.45, -Math.cos(a) * w * 0.45);
        c.lineTo(Math.sin(a) * w * (big ? 0.37 : 0.41), -Math.cos(a) * w * (big ? 0.37 : 0.41));
        c.stroke();
        if (!big) continue;
        c.fillStyle = '#1c2733';
        c.font = `700 ${w * 0.13}px ${BODY}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(t), Math.sin(a) * w * 0.27, -Math.cos(a) * w * 0.27);
      }
      c.font = `600 ${w * 0.11}px ${BODY}`;
      c.fillText('°C', 0, w * 0.3);
    }, { ry: yaw, px: 700 });
    kit.colliders.push(cylinderCollider(s.x, s.z, 0.2, 1.3));
  });
  // the crate the cards wait on
  timber.add(place(roundedBox(0.56, 0.3, 0.4, 0.01, 1), -2.5, 0.15, 0.42, 0, 0.25, 0), 0x9b7a52);
  for (const y of [0.08, 0.2]) timber.add(place(new THREE.BoxGeometry(0.58, 0.02, 0.42), -2.5, y, 0.42, 0, 0.25, 0), 0x6b5236);
  kit.colliders.push(boxCollider(-2.5, 0.3, 0.42, 0.6, 0.6, 0.45, 0.25));

  /* ---- a board at each piece of evidence, with a hook under it, and the rack of tags ---- */
  for (const [key, b] of Object.entries(BOARDS)) {
    const yaw = toEye(b.x, b.z);
    const w = 0.74;
    if (key !== 'spiral') steel.cyl(0.014, 0.016, b.y, b.x - Math.sin(yaw) * 0.03, 0, b.z - Math.cos(yaw) * 0.03, IRON, 8);
    paint.add(place(roundedBox(w, 0.2, 0.03, 0.01, 1), b.x, b.y, b.z, 0, yaw, 0), 0x20354a);
    plates.add(w - 0.04, 0.17, [b.x + Math.sin(yaw) * 0.017, b.y, b.z + Math.cos(yaw) * 0.017], (c, pw, ph) => {
      c.fillStyle = '#20354a';
      c.fillRect(0, 0, pw, ph);
      c.fillStyle = '#ffe39a';
      c.font = `800 ${ph * 0.62}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitText(c, b.text, pw / 2, ph * 0.54, pw * 0.96);
    }, { ry: yaw, px: 400 });
  }
  timber.cyl(0.035, 0.042, RACK.top + 0.2, RACK.x, 0, RACK.z - 0.05, LOG, 8);
  TAGS.forEach((_, i) => {
    const y = RACK.top - i * RACK.step + TAG_H / 2 + 0.05;
    timber.box(0.5, 0.022, 0.03, RACK.x, y, RACK.z - 0.02, 0x6b5236);
  });
  kit.colliders.push(cylinderCollider(RACK.x, RACK.z, 0.12, 2));

  // marshmallows on sticks, leaning on the crate
  for (const [x, z, lean] of [[-2.34, 0.7, 0.32], [-2.22, 0.66, 0.38]] as const) {
    timber.beam([x, 0.01, z], [x + 0.06, 0.62, z - lean], 0.008, 0xc9a06a);
    paint.add(place(new THREE.CylinderGeometry(0.019, 0.019, 0.036, 10), x + 0.063, 0.64, z - lean - 0.01, -0.45, 0, 0), 0xfaf3ea);
  }

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const rodPieces = (rod: Rod): Piece[] => {
    const bar = (r: number, a: number, b: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, b - a, 12).rotateZ(-Math.PI / 2).translate((a + b) / 2, 0, 0);
    const list: Piece[] = [
      [bar(0.008, -BURIED, LENGTH - BURIED), rod === 'steel' ? 0x6d757d : 0xcaa06a],
      [bar(0.014, LENGTH - BURIED - 0.16, LENGTH - BURIED), rod === 'steel' ? 0x8e2f22 : 0x2f6a4b],
    ];
    // the wax: a small white blob that stays on the rod where each bead hung
    for (const x of BEADS) list.push([new THREE.SphereGeometry(0.0085, 8, 6).translate(x, -0.008, 0), 0xf5f1e4]);
    return list;
  };
  const bead = shape([[new THREE.SphereGeometry(0.0165, 12, 9), 0xffcf33]]);
  const needle = shape([[new THREE.BoxGeometry(0.009, 0.115, 0.004).translate(0, 0.045, 0), 0xc4321f], [new THREE.CylinderGeometry(0.013, 0.013, 0.008, 10).rotateX(Math.PI / 2), 0x1c2733]]);
  const shapes = {
    steel: shape(rodPieces('steel')),
    wood: shape(rodPieces('wood')),
    arm: shape([
      [new THREE.CylinderGeometry(0.014, 0.018, POST.arm, 8).rotateZ(-Math.PI / 2).translate(POST.arm / 2, 0, 0), IRON],
      [new THREE.CylinderGeometry(0.003, 0.003, 0.2, 5).translate(POST.arm - 0.02, -0.1, 0), 0xe8dcc0],
    ]),
    spiral: spiralShape(),
    black: cardShape('black'),
    white: cardShape('white'),
    foil: cardShape('foil'),
  } as Record<Part, THREE.BufferGeometry>;
  for (const rod of ['steel', 'wood'] as const) BEADS.forEach((_, i) => (shapes[`${rod}${i}`] = bead));
  STANDS.forEach((_, i) => (shapes[`needle${i}`] = needle));
  const parts = new Parts<Part>('campfire-parts', shapes, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  const words = tagTexture();
  const tags = new Parts<Tag>('campfire-tags', Object.fromEntries(TAGS.map((t, i) => [t, tagShape(i)])) as Record<Tag, THREE.BufferGeometry>, new THREE.MeshStandardMaterial({ map: words, vertexColors: true, roughness: 0.75 }));
  object.add(parts.mesh, tags.mesh);

  const ghosts = new Ghosts();
  const grips: CampfireRig['grips'] = {
    rods: { steel: ghosts.make(0.34, 0.1, 0.09, object), wood: ghosts.make(0.34, 0.1, 0.09, object) },
    both: ghosts.make(0.42, 0.2, ROD_Z.steel - ROD_Z.wood + 0.1, object),
    spiral: ghosts.make(0.46, 0.5, 0.46, object),
    cards: { black: ghosts.make(0.3, 0.42, 0.2, object), white: ghosts.make(0.3, 0.42, 0.2, object), foil: ghosts.make(0.3, 0.42, 0.2, object) },
    tags: { conduction: ghosts.make(TAG_W, TAG_H, 0.04, object), convection: ghosts.make(TAG_W, TAG_H, 0.04, object), radiation: ghosts.make(TAG_W, TAG_H, 0.04, object), face: ghosts.make(TAG_W, TAG_H, 0.04, object) },
  };

  const back: Record<Rod, number> = { steel: PULL, wood: PULL };
  const at = (rod: Rod, s: number, out = new THREE.Vector3()): THREE.Vector3 => out.copy(EDGE).setZ(ROD_Z[rod]).addScaledVector(ALONG, s + back[rod]);
  const p = new THREE.Vector3();
  const places: CampfireRig['places'] = {
    rod: (rod) => ({ from: new THREE.Vector3(EDGE.x, EDGE.y, ROD_Z[rod]), along: ALONG }),
    bead: (rod, i) => at(rod, BEADS[i]),
    post: new THREE.Vector3(POST.x, POST.y, POST.z),
    spiral: (a) => new THREE.Vector3(POST.x + Math.cos(a) * (POST.arm - 0.02), POST.y - 0.4, POST.z + Math.sin(a) * (POST.arm - 0.02)),
    stand: (i) => ({ at: new THREE.Vector3(STANDS[i].x, CARD_Y, STANDS[i].z), yaw: STANDS[i].yaw, dial: new THREE.Vector3(STANDS[i].x, DIAL_Y + 0.17, STANDS[i].z) }),
    crate: (card) => {
      const i = CARDS.indexOf(card);
      return { at: new THREE.Vector3(-2.66 + i * 0.2, 0.53 + i * 0.002, 0.3 + i * 0.1), yaw: 0.32 };
    },
    rack: (tag) => new THREE.Vector3(RACK.x, RACK.top - TAGS.indexOf(tag) * RACK.step, RACK.z),
    board: (e) => new THREE.Vector3(BOARDS[e].x, BOARDS[e].y, BOARDS[e].z),
    hook: (tag, e) => new THREE.Vector3(BOARDS[e].x, BOARDS[e].y - 0.21 - (tag === 'face' ? 0.2 : 0), BOARDS[e].z + 0.02),
  };

  const rig: CampfireRig = {
    root: object,
    grips,
    setRod(rod, b) {
      back[rod] = b;
      at(rod, 0, p);
      parts.pose(rod, p.x, p.y, p.z, 0, 0, TILT);
      at(rod, LENGTH - BURIED - 0.16, p);
      grips.rods[rod].position.copy(p);
      grips.rods[rod].rotation.z = TILT;
      grips.both.position.addVectors(grips.rods.steel.position, grips.rods.wood.position).multiplyScalar(0.5);
    },
    setBeads(rod, fell) {
      fell.forEach((t, i) => {
        at(rod, BEADS[i], p);
        // held under the rod, or falling with g = 10 N/kg and rolling a little way on the ground
        const y0 = p.y - 0.025;
        const drop = t === null ? 0 : Math.min(y0 - 0.03, 5 * t * t);
        const roll = t === null ? 0 : Math.min(1, Math.max(0, t - Math.sqrt((y0 - 0.03) / 5)) * 2.4);
        const ease = roll * (2 - roll);
        parts.pose(`${rod}${i}`, p.x + ease * (0.02 + (i % 2) * 0.05), y0 - drop, p.z + ease * (0.05 + ((i * 3) % 5) * 0.012));
      });
    },
    setArm(angle, turn) {
      parts.pose('arm', POST.x, POST.y, POST.z, 0, -angle, 0);
      p.copy(places.spiral(angle));
      parts.pose('spiral', p.x, p.y + 0.2, p.z, 0, turn, 0);
      grips.spiral.position.copy(p);
    },
    setCard(card, x, y, z, yaw) {
      parts.pose(card, x, y, z, 0, yaw, 0);
      grips.cards[card].position.set(x, y, z);
      grips.cards[card].rotation.y = yaw;
    },
    setDial(i, celsius) {
      const s = STANDS[i];
      const yaw = toEye(s.x, s.z);
      const [bx, bz] = [s.x - Math.sin(s.yaw) * 0.07, s.z - Math.cos(s.yaw) * 0.07];
      parts.put(`needle${i}`, new THREE.Matrix4().makeRotationY(yaw).setPosition(bx + Math.sin(yaw) * 0.03, DIAL_Y, bz + Math.cos(yaw) * 0.03).multiply(new THREE.Matrix4().makeRotationZ(-dialAngle(celsius))));
    },
    setTag(tag, x, y, z) {
      tags.pose(tag, x, y, z, 0, toEye(x, z), 0);
      grips.tags[tag].position.set(x, y, z);
    },
    places,
    close: { position: [1.32, 1.45, 1.95], target: [1.32, 0.2, 0.08], fov: 40 },
  };

  for (const rod of ['steel', 'wood'] as const) {
    rig.setRod(rod, PULL);
    rig.setBeads(rod, BEADS.map(() => null));
  }
  rig.setArm(ARM.rest, 0);
  for (const c of CARDS) {
    const w = places.crate(c);
    rig.setCard(c, w.at.x, w.at.y, w.at.z, w.yaw);
  }
  STANDS.forEach((_, i) => rig.setDial(i, 28));
  for (const t of TAGS) {
    const w = places.rack(t);
    rig.setTag(t, w.x, w.y, w.z);
  }

  return {
    object,
    rig,
    shot: { position: [-0.05, 2.63, 6.95], target: [-0.05, 0.88, -0.1], fov: 37.9 },
    dispose() {
      parts.dispose();
      tags.dispose();
      words.dispose();
      ghosts.dispose();
    },
  };
}

/** Where a dial's hand points for a temperature: clockwise from straight up, in radians. */
function dialAngle(celsius: number): number {
  const k = Math.max(0, Math.min(1, (celsius - DIAL.min) / (DIAL.max - DIAL.min)));
  return (k - 0.5) * DIAL.sweep;
}
