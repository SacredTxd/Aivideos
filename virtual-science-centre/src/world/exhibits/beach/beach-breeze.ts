// The breeze tank: a glass tank with a small beach in it, the same way round as the real one (the sea to the west), and a
// hoop that stands round it like the sky. A lamp for the Sun runs on the hoop: over the tank is day and under the table is
// night, and one turn is 24 hours. A thermometer stands in the sand and one in the water. A smoke stick, bent over the rim of
// the glass, shows how the air moves, and four wooden arrows go on two pictures of the beach, by day and by night. While
// nobody works it, the lamp stands at the hour of the day, and the toy boat and the flag at the wind of the real beach.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../../core/geo';
import { fitText } from '../../../core/lettering';
import { clamp, smooth, TAU } from '../../../core/math';
import { shownOn } from '../../../core/painted';
import { canvasTex, glowTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { AIR_BOX, ARROWS, breeze, sandTemp, seaTemp, SUNRISE, SUNSET, sunshine, type Arrow, type Hook } from '../../../stations/sims/beach/beach-breeze.model';
import { Parts, shape, type Piece } from '../../camp/parts';
import { BODY, FONT } from '../../campus/base/signs';
import { clearGlass, Ghosts } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { glowAtNight, NIGHT } from '../../night';

const WOOD = 0x9a7450;
const DARK_WOOD = 0x5f4630;
const BRASS = 0xc09a52;

/** the hoop: the height of its middle and the radius on which the lamp runs */
const HOOP = { y: 1.46, r: 1.34, width: 0.18 } as const;
const LAMP_Z = 0.13;
/** the glass: half its width, half its depth, the ground of the small beach, and the lid */
const T = { w: AIR_BOX.half + 0.03, d: 0.3, floor: 1.12, ground: 1.24, lid: 2.0 } as const;
/** the thermometers: from the lowest mark to the highest */
const GAUGE = { min: 20, max: 55, y: 1.34, h: 0.5, z: -0.2, sea: -0.62, sand: 0.6 } as const;
/** the smoke stick: how far its end hangs below the bend that goes over the glass, and where its handle is */
const STICK = { z: 0.13, front: 0.42, drop: 0.78, grip: 0.12 } as const;
/** the two pictures on the board under the tank */
const BOARD = { y: 0.81, z: 0.345, h: 0.5, w: 0.66, x: 0.53 } as const;
const WIND = { w: 0.31, h: 0.13 } as const;
const RISE = { w: 0.13, h: 0.29 } as const;

/** where the lamp stands on the hoop at a time: it rises at the right, over the land, and sets at the left, over the sea */
export const lampAngle = (minutes: number): number => ((minutes - SUNRISE) / (24 * 60)) * TAU;
const level = (celsius: number): number => clamp((celsius - GAUGE.min) / (GAUGE.max - GAUGE.min), 0, 1);

interface Look {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface BreezeRig {
  root: THREE.Object3D;
  /** the time on the real beach, in minutes since midnight: the beach fills this in when the game has started */
  clock: () => number;
  /** true while the student works the tank: the clock then leaves it alone */
  busy: boolean;
  grips: { lamp: THREE.Object3D; stick: THREE.Object3D; arrows: Record<Arrow, THREE.Object3D>; /** the head of each arrow, for the ring that points it out */ heads: Record<Arrow, THREE.Object3D> };
  /** the lamp, the light on the small beach, its sky and the two thermometers, for a time of day */
  setTime(minutes: number): void;
  /** what the breeze does to the boat, the flag and the palm: its strength (-1 to 1) and a running time for the flutter */
  setWind(w: number, t: number): void;
  /** where the end of the smoke stick is, in the exhibit's own space, and whether it glows */
  setStick(x: number, y: number, glows: boolean): void;
  setArrow(a: Arrow, x: number, y: number, z: number): void;
  places: {
    /** the middle of the hoop */
    hoop: THREE.Vector3;
    lamp(minutes: number): THREE.Vector3;
    /** where the end of the smoke stick may go, and how the handle lies from it */
    stick: { minX: number; maxX: number; minY: number; maxY: number; z: number; grip: THREE.Vector3; rest: THREE.Vector3 };
    /** the air in the tank: the middle of its ground, half its width and its height */
    air: { x: number; y: number; z: number };
    rack(a: Arrow): THREE.Vector3;
    hook(h: Hook): THREE.Vector3;
    /** the top of each thermometer */
    gauge: { sand: THREE.Vector3; sea: THREE.Vector3 };
  };
  /** a closer look at the board; and the whole hoop from nearer by, for a phone held sideways, where the panel stands beside it */
  board: Look;
  beside: Look;
}

/* ------------------------------------------------------------------ what is printed */

const HOURS: [number, string][] = [[6, '6 am'], [9, '9 am'], [12, 'noon'], [15, '3 pm'], [18, '6 pm'], [21, '9 pm'], [24, 'midnight'], [3, '3 am']];

/** The face of the hoop: a pale half for the day and a dark one for the night, with a mark for every hour and a name at every third. */
function hoopFace(): { mesh: THREE.Mesh; dispose(): void } {
  const W = 2048;
  const STRIP = 96;
  const ROW = 104;
  const map = canvasTex(W, 512, (c) => {
    const at = (h: number): number => ((((h * 60 - SUNRISE) / (24 * 60)) % 1) + 1) % 1;
    const day = (SUNSET - SUNRISE) / (24 * 60);
    c.fillStyle = '#f2dfa6';
    c.fillRect(0, 0, W * day, STRIP);
    c.fillStyle = '#1b2c52';
    c.fillRect(W * day, 0, W * (1 - day), STRIP);
    for (const [x, a, b] of [[0, '#e88a45', '#f2dfa6'], [W * day, '#f2dfa6', '#e88a45']] as const) {
      const g = c.createLinearGradient(x === 0 ? 0 : x - 60, 0, x === 0 ? 60 : x, 0);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      c.fillStyle = g;
      c.fillRect(x === 0 ? 0 : x - 60, 0, 60, STRIP);
    }
    for (let h = 0; h < 24; h++) {
      const big = h % 3 === 0;
      c.fillStyle = at(h) <= day ? '#3a2a18' : '#dfe8ff';
      c.fillRect(at(h) * W - (big ? 2.5 : 1.5), 0, big ? 5 : 3, STRIP * (big ? 0.24 : 0.16));
      c.fillRect(at(h) * W - (big ? 2.5 : 1.5), STRIP * (big ? 0.76 : 0.84), big ? 5 : 3, STRIP * (big ? 0.24 : 0.16));
    }
    HOURS.forEach(([h, text], i) => {
      const light = at(h) <= day;
      const [x, y] = [(i % 4) * 512, 128 + Math.floor(i / 4) * ROW * 1.5];
      c.fillStyle = light ? '#f2dfa6' : '#1b2c52';
      c.fillRect(x, y, 512, ROW);
      c.fillStyle = light ? '#3a2a18' : '#f0f4ff';
      c.font = `800 ${ROW * 0.72}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x + 256, y + ROW * 0.54);
    });
  });
  map.anisotropy = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU;
    for (const s of [0, 1]) {
      const r = HOOP.r + (s - 0.5) * HOOP.width;
      pos.push(Math.cos(a) * r, HOOP.y + Math.sin(a) * r, 0);
      uv.push(i / N, 1 - (s ? 1 : STRIP - 1) / 512);
    }
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  HOURS.forEach(([h, text], i) => {
    // the names stand upright, whatever way the hoop runs there
    const a = lampAngle(h * 60);
    const w = text === 'midnight' ? 0.42 : 0.36;
    const hh = 0.105;
    const n = pos.length / 3;
    const [u, v] = [((i % 4) * 512) / W, 1 - (128 + Math.floor(i / 4) * ROW * 1.5) / 512];
    // only the middle of the printed row is used, so that short names keep to the hoop
    const use = text === 'midnight' ? 0.86 : 0.56;
    // beside the table the name moves out to the rim
    const r = text === '9 pm' ? HOOP.r + 0.12 : HOOP.r;
    const wide = (w / 0.36) * (use / 0.56) * 0.24;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(Math.cos(a) * r + (sx * wide) / 2, HOOP.y + Math.sin(a) * r + (sy * hh) / 2, 0.003);
      uv.push(u + ((sx * use) / 2 + 0.5) * 0.25, v - ((1 - (sy + 1) / 2) * ROW) / 512);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // it glows a little after dark, so that the hours can be read
  const material = glowAtNight(new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map }), 0, 0.32);
  const mesh = new THREE.Mesh(g, material);
  shownOn(map, mesh);
  mesh.position.z = 0.032;
  mesh.name = 'breeze-hours';
  return {
    mesh,
    dispose() {
      g.dispose();
      material.dispose();
      map.dispose();
    },
  };
}

/** The words on the arrows, one row each, and a white row for the bare wood. */
const ROWS = 4;
const BLUE = '#1f6fb5';
const RED = '#c8452a';
function arrowTexture(): THREE.CanvasTexture {
  return canvasTex(512, 512, (c, w, h) => {
    const row = h / ROWS;
    [['Sea breeze', BLUE], ['Land breeze', BLUE], ['Rising air', RED], ['', '#ffffff']].forEach(([text, colour], i) => {
      c.fillStyle = colour;
      c.fillRect(0, i * row, w, row + 1);
      c.fillStyle = '#ffffff';
      c.font = `800 ${row * 0.6}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (text) fitText(c, text, w / 2, row * (i + 0.54), w * 0.94);
    });
  });
}
/** An arrow cut from a board, `len` long, pointing to +x, `tall` across its head; the words on its shaft. */
function arrowShape(len: number, tall: number, row: number, turn: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const [l, h, neck, shaft] = [len / 2, tall / 2, len / 2 - tall * 0.52, tall * 0.31];
  const pts: [number, number][] = [[-l, -shaft], [neck, -shaft], [neck, -h], [l, 0], [neck, h], [neck, shaft], [-l, shaft]];
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
  const wood = body.attributes.uv;
  for (let i = 0; i < wood.count; i++) wood.setXY(i, 0.5, 0.5 / ROWS);
  const span = neck + l - 0.014;
  const front = new THREE.PlaneGeometry(span, shaft * 1.9);
  // the arrow that points left is turned by half a turn, and its words are not
  if (Math.abs(turn - Math.PI) < 0.01) front.rotateZ(Math.PI);
  front.translate(-l + 0.007 + span / 2, 0, 0.0195);
  const uv = front.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / ROWS);
  const out = shape([[front, 0xffffff], [body, row === 2 ? RED : BLUE]]);
  body.dispose();
  return out.rotateZ(turn);
}

/** The picture of the beach by day or by night, with an empty place for each arrow. */
function picture(c: CanvasRenderingContext2D, w: number, h: number, night: boolean): void {
  const m = w / BOARD.w; // pixels to a metre
  const [cx, cy] = [w / 2, h / 2];
  const sky = c.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, night ? '#0d1838' : '#8ec5ea');
  sky.addColorStop(1, night ? '#263a68' : '#dff0fa');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const ground = cy + 0.135 * m;
  c.fillStyle = night ? '#173a58' : '#2f86a8';
  c.fillRect(0, ground, cx + 0.03 * m, h);
  c.strokeStyle = night ? '#4d7899' : '#a8dbea';
  c.lineWidth = 0.005 * m;
  for (const [x, y] of [[0.05, 0.03], [0.15, 0.055], [0.24, 0.03], [0.3, 0.06], [0.08, 0.075]]) {
    c.beginPath();
    c.arc(x * m, ground + (y + 0.012) * m, 0.016 * m, Math.PI * 1.15, Math.PI * 1.85);
    c.stroke();
  }
  c.fillStyle = night ? '#6d6047' : '#ecd29c';
  c.beginPath();
  c.moveTo(cx - 0.03 * m, h);
  c.quadraticCurveTo(cx + 0.02 * m, ground + 0.012 * m, cx + 0.12 * m, ground - 0.012 * m);
  c.lineTo(w, ground - 0.02 * m);
  c.lineTo(w, h);
  c.fill();
  // a small boat and a palm, so that both sides are plain at a glance
  c.fillStyle = night ? '#b9a27c' : '#8a4b2a';
  c.beginPath();
  c.moveTo(0.02 * m, ground - 0.012 * m);
  c.lineTo(0.1 * m, ground - 0.012 * m);
  c.lineTo(0.086 * m, ground + 0.01 * m);
  c.lineTo(0.034 * m, ground + 0.01 * m);
  c.fill();
  c.fillStyle = night ? '#d9dfee' : '#ffffff';
  c.beginPath();
  c.moveTo(0.058 * m, ground - 0.09 * m);
  c.lineTo(0.058 * m, ground - 0.018 * m);
  c.lineTo(0.02 * m, ground - 0.018 * m);
  c.fill();
  const px = w - 0.036 * m;
  c.strokeStyle = night ? '#3c3022' : '#7a5636';
  c.lineWidth = 0.01 * m;
  c.beginPath();
  c.moveTo(px, ground - 0.016 * m);
  c.quadraticCurveTo(px - 0.012 * m, ground - 0.06 * m, px - 0.004 * m, ground - 0.1 * m);
  c.stroke();
  c.strokeStyle = night ? '#24472f' : '#2f8a45';
  c.lineWidth = 0.008 * m;
  for (const a of [-2.9, -2.3, -1.57, -0.85, -0.25]) {
    c.beginPath();
    c.moveTo(px - 0.004 * m, ground - 0.1 * m);
    c.quadraticCurveTo(px + Math.cos(a) * 0.024 * m, ground - 0.1 * m + Math.sin(a) * 0.03 * m, px + Math.cos(a) * 0.036 * m, ground - 0.1 * m + Math.sin(a) * 0.012 * m + 0.008 * m);
    c.stroke();
  }
  // the places for the arrows
  c.setLineDash([0.012 * m, 0.009 * m]);
  c.lineWidth = 0.0045 * m;
  c.strokeStyle = night ? '#a9bce6' : '#2c4f77';
  c.fillStyle = night ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.4)';
  for (const hook of ['wind', 'sea', 'land'] as const) {
    const [x, y] = SPOT[hook];
    const [sw, sh] = hook === 'wind' ? [WIND.w, WIND.h] : [RISE.w, RISE.h];
    c.beginPath();
    c.rect(cx + (x - sw / 2) * m, cy - (y + sh / 2) * m, sw * m, sh * m);
    c.fill();
    c.stroke();
  }
  c.setLineDash([]);
  c.fillStyle = night ? '#ffffff' : '#14213a';
  c.font = `800 ${0.072 * m}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(night ? 'By night' : 'By day', cx, cy - 0.15 * m);
}
/** the hooks in a picture, from its middle: near the ground, over the sea and over the land */
const SPOT = { wind: [0, -0.045], sea: [-0.248, 0.055], land: [0.248, 0.055] } as const;

/* ------------------------------------------------------------------ the exhibit */

type Part = 'lamp' | 'sand' | 'water' | 'boat' | 'flag' | 'palm' | 'red1' | 'red2' | 'stick' | 'ember';

export function build(kit: ExhibitKit): Exhibit<BreezeRig> {
  const { timber, steel, paint, plates, stone } = kit;

  /* ---- a low round slab, and the table ---- */
  stone.cyl(1.98, 2.04, 0.13, 0, -0.105, 0, 0xcfc4b0, 44);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) timber.box(0.085, T.floor - 0.06, 0.085, sx * 0.97, (T.floor - 0.06) / 2, sz * 0.31, DARK_WOOD);
  for (const sz of [-1, 1]) timber.box(1.95, 0.07, 0.05, 0, 0.1 + (T.floor - 0.2), sz * 0.31, DARK_WOOD);
  for (const sx of [-1, 1]) timber.box(0.05, 0.07, 0.55, sx * 0.97, 0.3, 0, DARK_WOOD);
  timber.add(place(roundedBox(2 * T.w + 0.1, 0.06, 2 * T.d + 0.12, 0.015, 2), 0, T.floor - 0.03, 0), WOOD);
  kit.colliders.push(boxCollider(0, 1.05, 0, 2 * T.w + 0.06, 2.1, 0.74), cylinderCollider(-HOOP.r, 0, 0.14, 2.6), cylinderCollider(HOOP.r, 0, 0.14, 2.6));

  /* ---- the frame of the tank: posts at the corners, a rim round the top, a board at the back ---- */
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) timber.box(0.036, T.lid - T.floor, 0.036, sx * T.w, (T.lid + T.floor) / 2, sz * T.d, DARK_WOOD);
  for (const sz of [-1, 1]) timber.box(2 * T.w + 0.036, 0.034, 0.036, 0, T.lid, sz * T.d, DARK_WOOD);
  for (const sx of [-1, 1]) timber.box(0.036, 0.034, 2 * T.d, sx * T.w, T.lid, 0, DARK_WOOD);
  timber.box(2 * T.w, T.lid - T.floor, 0.02, 0, (T.lid + T.floor) / 2, -T.d - 0.012, WOOD);
  plates.add(1.5, 0.3, [0, 1.62, -T.d - 0.024], (c, w, h) => {
    c.fillStyle = '#5a4128';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe9bd';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.5}px ${FONT}`;
    fitText(c, 'The breeze tank', w / 2, h * 0.36, w * 0.9);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    fitText(c, 'One turn of the lamp is one day', w / 2, h * 0.76, w * 0.9);
  }, { ry: Math.PI, px: 300 });

  /* ---- the hoop ---- */
  const ring = new THREE.Shape();
  ring.absarc(0, 0, HOOP.r + HOOP.width / 2 + 0.012, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, HOOP.r - HOOP.width / 2 - 0.012, 0, TAU, true);
  ring.holes.push(hole);
  const hoop = new THREE.ExtrudeGeometry(ring, { depth: 0.06, bevelEnabled: false, curveSegments: 56 });
  paint.add(hoop.translate(0, HOOP.y, -0.03), 0x7a5a3a);
  for (const s of [-1, 1]) {
    // two shoes hold it at the foot, behind the way of the lamp, and struts from the table at both sides
    timber.box(0.26, 0.2, 0.16, s * 0.5, 0.09, -0.12, DARK_WOOD);
    steel.beam([s * T.w, 1.46, -T.d], [s * (HOOP.r - 0.02), 1.46, -0.04], 0.026, 0x3a3f45);
  }
  const face = hoopFace();

  /* ---- the board with the two pictures, under the front of the table ---- */
  timber.box(2.08, BOARD.h + 0.04, 0.03, 0, BOARD.y, BOARD.z - 0.018, WOOD);
  for (const night of [false, true]) plates.add(BOARD.w, BOARD.h - 0.03, [(night ? 1 : -1) * BOARD.x, BOARD.y, BOARD.z], (c, w, h) => picture(c, w, h, night), { px: 780 });

  /* ---- the thermometers: a white board in the sand and one in the water, each with a tube ---- */
  for (const x of [GAUGE.sea, GAUGE.sand]) {
    const [w, h] = [0.2, GAUGE.h + 0.14];
    const y = GAUGE.y + GAUGE.h / 2;
    paint.add(place(roundedBox(w + 0.02, h + 0.02, 0.016, 0.007, 1), x, y, GAUGE.z - 0.01), 0x6b7480);
    paint.box(0.03, 0.12, 0.012, x, GAUGE.y - 0.12, GAUGE.z - 0.01, 0x6b7480);
    plates.add(w, h, [x, y, GAUGE.z], (c, pw, ph) => {
      c.fillStyle = '#fbfaf4';
      c.fillRect(0, 0, pw, ph);
      const m = ph / h;
      const at = (t: number): number => ph / 2 - (level(t) - 0.5) * GAUGE.h * m;
      c.fillStyle = '#d5dade';
      c.fillRect(pw * 0.2, at(GAUGE.max) - 0.03 * m, pw * 0.16, (GAUGE.h + 0.06) * m);
      c.fillStyle = '#1c2733';
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let t = GAUGE.min; t <= GAUGE.max; t += 1) {
        const [five, ten] = [t % 5 === 0, t % 10 === 0];
        c.fillRect(pw * 0.38, at(t) - (five ? 1.2 : 0.7) * (m / 780), pw * (ten ? 0.14 : five ? 0.1 : 0.06), (five ? 2.6 : 1.4) * (m / 780));
        if (!ten) continue;
        c.font = `800 ${0.062 * m}px ${BODY}`;
        c.fillText(String(t), pw * 0.94, at(t));
      }
      c.font = `700 ${0.04 * m}px ${BODY}`;
      c.fillText('°C', pw * 0.94, ph - 0.03 * m);
    }, { px: 780 });
  }

  /* ---- the small beach that does not move: a pole for the flag, a tiny parasol, shells ---- */
  timber.cyl(0.006, 0.007, 0.4, 0.22, T.ground - 0.02, 0.02, 0xe6ddc8, 6);
  paint.add(place(new THREE.ConeGeometry(0.1, 0.045, 8, 1, true), 0.38, T.ground + 0.165, -0.06, 0.16, 0, 0.1), 0xe5533a);
  paint.cyl(0.004, 0.004, 0.17, 0.38, T.ground, -0.06, 0xe6ddc8, 5);

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  object.add(face.mesh);

  // the sky of the small beach, on the board at the back: it brightens and darkens with the lamp
  const skyUniforms = { uDay: { value: 1 }, uDusk: { value: 0 }, uWorld: NIGHT };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * T.w - 0.03, T.lid - T.ground + 0.1).translate(0, (T.lid + T.ground - 0.1) / 2, -T.d + 0.004),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uDay; uniform float uDusk; uniform float uWorld; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec3 day = mix(vec3(0.27, 0.52, 0.72), vec3(0.055, 0.20, 0.46), smoothstep(0.0, 0.95, vUv.y));
          vec3 night = mix(vec3(0.030, 0.052, 0.13), vec3(0.008, 0.014, 0.05), vUv.y);
          vec2 cell = floor(vUv * vec2(74.0, 27.0)); vec2 f = fract(vUv * vec2(74.0, 27.0)) - 0.5;
          float star = step(0.965, hash(cell)) * smoothstep(0.26, 0.05, length(f - (vec2(hash(cell + 3.0), hash(cell + 9.0)) - 0.5) * 0.5)) * smoothstep(0.2, 0.5, vUv.y);
          vec3 c = mix(night + star * 0.5, day, uDay);
          c = mix(c, vec3(0.85, 0.36, 0.13), uDusk * smoothstep(0.75, 0.0, vUv.y) * 0.75);
          gl_FragColor = vec4(c * mix(1.0, 0.62, uWorld), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.name = 'breeze-sky';
  object.add(sky);

  const sandPieces = (): Piece[] => {
    // the surface runs from under the water up to a low dune at the right
    const g = new THREE.PlaneGeometry(1.24, 2 * T.d - 0.03, 22, 6).rotateX(-Math.PI / 2).translate(T.w - 0.63, 0, 0);
    const p = g.attributes.position;
    const h = (x: number, z: number): number => -0.055 + 0.055 * smooth(-0.2, 0.14, x) + 0.03 * smooth(0.55, 0.95, x) + 0.006 * Math.sin(x * 21 + z * 9) + 0.004 * Math.sin(z * 31 - x * 7);
    for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    // its cut face behind the glass
    const cut = new THREE.PlaneGeometry(1.24, 1, 22, 1).translate(T.w - 0.63, 0, T.d - 0.017);
    const q = cut.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) > 0 ? h(q.getX(i), T.d - 0.017) : T.floor - T.ground + 0.001);
    return [[g, 0xe9cf9c], [cut, 0xcfb07a]];
  };
  const hull = new THREE.LatheGeometry([[0.001, -0.03], [0.02, -0.027], [0.034, -0.012], [0.038, 0.008], [0.034, 0.008], [0.03, -0.004], [0.001, -0.012]].map(([r, y]) => new THREE.Vector2(r, y)), 14).scale(2.9, 1, 1);
  const sail = (pts: [number, number][], belly: number): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    const [a, b, c] = pts;
    const N = 6;
    const v: number[] = [];
    const at = (i: number, j: number): [number, number, number] => {
      const [u, w] = [i / N, j / N];
      return [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w, belly * 4 * (u + w) * (1 - u - w + 0.02) * (0.3 + w)];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
      v.push(...at(i, j), ...at(i + 1, j), ...at(i, j + 1));
      if (i + j < N - 1) v.push(...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j + 1));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  };
  // the boat heads to the right; its sails belly out across it, and it is turned round for the land breeze
  const boat: Piece[] = [
    [hull, 0xb5472f],
    [new THREE.CylinderGeometry(0.0035, 0.0045, 0.3, 6).translate(0.012, 0.15, 0), 0xe9dcc0],
    [new THREE.CylinderGeometry(0.003, 0.003, 0.125, 5).rotateZ(Math.PI / 2).translate(-0.05, 0.035, 0.004), 0xe9dcc0],
    [sail([[0.008, 0.045], [-0.108, 0.045], [0.008, 0.29]], 0.024), 0xfffdf4],
    [sail([[0.018, 0.04], [0.098, 0.03], [0.014, 0.25]], 0.018), 0xf6d9a0],
  ];
  const flag = new THREE.PlaneGeometry(0.17, 0.095, 8, 2).translate(0.085, -0.0475, 0);
  {
    const p = flag.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / 0.17;
      p.setXYZ(i, p.getX(i), -0.0475 + (p.getY(i) + 0.0475) * (1 - 0.6 * u), 0.012 * Math.sin(u * 7) * u);
    }
    flag.computeVertexNormals();
  }
  const palm: Piece[] = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.PlaneGeometry(0.19, 0.05, 6, 2).translate(0.095, 0, 0).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / 0.19;
      const side = Math.abs(p.getZ(k)) / 0.025;
      p.setXYZ(k, p.getX(k), 0.045 * Math.sin(u * 2.4) - 0.075 * u * u - side * 0.012, p.getZ(k) * (1 - 0.75 * u * u));
    }
    g.computeVertexNormals();
    palm.push([g.rotateY((i / 9) * TAU + 0.2), i % 2 ? 0x3f8f45 : 0x57a552]);
  }
  for (let i = 0; i < 4; i++) palm.push([new THREE.SphereGeometry(0.013, 6, 5).translate(Math.cos(i * 1.6) * 0.017, -0.008, Math.sin(i * 1.6) * 0.017), 0x9c7a3e]);
  const lampPieces: Piece[] = [
    // in the lamp's own space the tank is towards -y
    [new THREE.SphereGeometry(0.125, 22, 9, 0, TAU, 0, Math.PI * 0.42).translate(0, -0.012, 0), BRASS],
    [new THREE.CylinderGeometry(0.03, 0.036, 0.05, 12).translate(0, 0.125, 0), DARK_WOOD],
    [new THREE.TorusGeometry(0.118, 0.007, 6, 26).rotateX(Math.PI / 2).translate(0, 0.02, 0), BRASS],
    // the clamp on the hoop behind it
    [new THREE.BoxGeometry(0.06, HOOP.width + 0.06, 0.03).translate(0, 0, -0.082), 0x3a3f45],
    [new THREE.CylinderGeometry(0.018, 0.018, 0.07, 10).rotateX(Math.PI / 2).translate(0, 0.075, -0.055), 0x3a3f45],
  ];
  const [front, back] = [STICK.front - STICK.z, 0];
  const rod = (y0: number, y1: number, z: number): THREE.BufferGeometry => new THREE.CylinderGeometry(0.006, 0.006, y1 - y0, 7).translate(0, (y0 + y1) / 2, z);
  // the origin of the stick is its glowing end
  const stick: Piece[] = [
    [rod(0, STICK.drop, back), BRASS],
    [new THREE.CylinderGeometry(0.006, 0.006, front, 7).rotateX(Math.PI / 2).translate(0, STICK.drop, front / 2), BRASS],
    [rod(-STICK.grip + 0.08, STICK.drop, front), BRASS],
    [new THREE.CylinderGeometry(0.02, 0.023, 0.2, 14).translate(0, -STICK.grip, front), 0xb5472f],
    [new THREE.SphereGeometry(0.023, 12, 8).translate(0, -STICK.grip - 0.1, front), 0xb5472f],
    [new THREE.CylinderGeometry(0.0085, 0.0085, 0.07, 8).translate(0, 0.02, 0), 0x4a4038],
  ];
  const column = shape([[new THREE.BoxGeometry(0.024, 1, 0.008).translate(0, 0.5, 0), 0xd43a26]]);
  const parts = new Parts<Part>('breeze-parts', {
    lamp: shape(lampPieces),
    sand: shape(sandPieces()),
    water: shape([[new THREE.BoxGeometry(1.15, T.ground - T.floor - 0.022, 2 * T.d - 0.032).translate(-T.w + 0.59, (T.floor - T.ground - 0.022) / 2, 0), 0x2f93ab]]),
    boat: shape(boat),
    flag: shape([[flag, 0xe5772e]]),
    palm: shape(palm),
    red1: column,
    red2: column,
    stick: shape(stick),
    ember: shape([[new THREE.SphereGeometry(0.0105, 8, 6), 0xffffff]]),
  }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
  // the palm's trunk stands still
  timber.beam([0.88, T.ground - 0.02, 0.05], [0.845, T.ground + 0.3, 0.05], 0.016, 0xb09a80);

  // the globe of the lamp and its glow
  const glow = glowTex(64, [[0, 'rgba(255,240,190,1)'], [0.25, 'rgba(255,214,120,0.55)'], [1, 'rgba(255,190,80,0)']]);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), new THREE.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  halo.scale.setScalar(0.62);
  globe.add(halo);
  object.add(parts.mesh, globe);

  /* ---- glass: the front, the two sides and the back half of the lid ---- */
  const pane = (w: number, h: number): THREE.PlaneGeometry => new THREE.PlaneGeometry(w, h);
  const glass = clearGlass(0.1);
  const panes = shape([
    [pane(2 * T.w, T.lid - T.floor).translate(0, (T.lid + T.floor) / 2, T.d), 0xffffff],
    [pane(2 * T.d, T.lid - T.floor).rotateY(Math.PI / 2).translate(T.w, (T.lid + T.floor) / 2, 0), 0xffffff],
    [pane(2 * T.d, T.lid - T.floor).rotateY(Math.PI / 2).translate(-T.w, (T.lid + T.floor) / 2, 0), 0xffffff],
    [pane(2 * T.w, T.d).rotateX(-Math.PI / 2).translate(0, T.lid, -T.d / 2), 0xffffff],
  ]);
  const glassMesh = new THREE.Mesh(panes, glass);
  glassMesh.renderOrder = 5;
  object.add(glassMesh);

  /* ---- the arrows ---- */
  const words = arrowTexture();
  const rise = arrowShape(RISE.h - 0.02, RISE.w - 0.02, 2, Math.PI / 2);
  const arrows = new Parts<Arrow>('breeze-arrows', { sea: arrowShape(WIND.w - 0.02, WIND.h - 0.012, 0, 0), land: arrowShape(WIND.w - 0.02, WIND.h - 0.012, 1, Math.PI), rise1: rise, rise2: rise }, new THREE.MeshStandardMaterial({ map: words, vertexColors: true, roughness: 0.6 }));
  object.add(arrows.mesh);

  const ghosts = new Ghosts();
  const arrowGrips = { sea: ghosts.make(WIND.w, WIND.h, 0.04, object), land: ghosts.make(WIND.w, WIND.h, 0.04, object), rise1: ghosts.make(RISE.w, RISE.h, 0.04, object), rise2: ghosts.make(RISE.w, RISE.h, 0.04, object) };
  const head = (a: Arrow, x: number, y: number): THREE.Object3D => {
    const o = ghosts.make(0.05, 0.05, 0.02, arrowGrips[a]);
    o.position.set(x, y, 0);
    return o;
  };
  const grips: BreezeRig['grips'] = {
    lamp: ghosts.make(0.25, 0.25, 0.2, object),
    stick: ghosts.make(0.09, 0.24, 0.09, object),
    arrows: arrowGrips,
    heads: { sea: head('sea', 0.13, 0), land: head('land', -0.13, 0), rise1: head('rise1', 0, 0.12), rise2: head('rise2', 0, 0.12) },
  };

  const places: BreezeRig['places'] = {
    hoop: new THREE.Vector3(0, HOOP.y, LAMP_Z),
    lamp: (m) => new THREE.Vector3(Math.cos(lampAngle(m)) * HOOP.r, HOOP.y + Math.sin(lampAngle(m)) * HOOP.r, LAMP_Z),
    stick: { minX: -0.94, maxX: 0.94, minY: T.ground + 0.05, maxY: T.lid - 0.07, z: STICK.z, grip: new THREE.Vector3(0, -STICK.grip, STICK.front - STICK.z), rest: new THREE.Vector3(0, T.ground + 0.2, STICK.z) },
    air: { x: 0, y: T.ground, z: STICK.z },
    rack: (a) => new THREE.Vector3(a === 'rise1' ? -0.955 : a === 'rise2' ? 0.955 : 0, BOARD.y + (a === 'sea' ? 0.1 : a === 'land' ? -0.1 : 0), BOARD.z + 0.012),
    hook(h) {
      const [when, where] = h.split('-') as ['day' | 'night', 'wind' | 'sea' | 'land'];
      const [x, y] = SPOT[where];
      return new THREE.Vector3((when === 'night' ? 1 : -1) * BOARD.x + x, BOARD.y + y, BOARD.z + 0.012);
    },
    gauge: { sand: new THREE.Vector3(GAUGE.sand, GAUGE.y + GAUGE.h + 0.1, GAUGE.z), sea: new THREE.Vector3(GAUGE.sea, GAUGE.y + GAUGE.h + 0.1, GAUGE.z) },
  };

  const [tone, warm] = [new THREE.Color(), new THREE.Color()];
  let boatX = -0.38;
  let heading = 0;
  const rig: BreezeRig = {
    root: object,
    clock: () => 14 * 60,
    busy: false,
    grips,
    setTime(minutes) {
      const p = places.lamp(minutes);
      parts.pose('lamp', p.x, p.y, p.z, 0, 0, lampAngle(minutes) - Math.PI / 2);
      globe.position.copy(p);
      grips.lamp.position.copy(p);
      // how high the lamp stands over the ground of the small beach, and how low towards either edge
      const sun = sunshine(minutes) / 640;
      const up = smooth(0, 0.35, sun);
      const dusk = smooth(0.3, 0.04, sun) * smooth(-0.32, -0.02, (p.y - HOOP.y) / HOOP.r);
      skyUniforms.uDay.value = up;
      skyUniforms.uDusk.value = dusk;
      const k = 0.4 + 0.62 * up;
      parts.colour('sand', tone.setRGB(k, k, k).lerp(warm.setRGB(1.0, 0.62, 0.36), dusk * 0.4));
      parts.colour('water', tone.setRGB(k * 0.9, k, k).lerp(warm.setRGB(1.0, 0.62, 0.4), dusk * 0.35));
      for (const [part, x, t] of [['red1', GAUGE.sea, seaTemp(minutes)], ['red2', GAUGE.sand, sandTemp(minutes)]] as const) parts.pose(part, x - 0.044, GAUGE.y - 0.03, GAUGE.z + 0.004, 0, 0, 0, [1, 0.03 + level(t) * GAUGE.h, 1]);
    },
    setWind(w, t) {
      const hard = Math.abs(w);
      const blow = smooth(0.05, 0.5, hard);
      const side = w < 0 ? Math.PI : 0;
      const flutter = Math.sin(t * 9) * 0.1 * blow;
      // the flag hangs from its top corner when the wind drops
      parts.pose('flag', 0.22, T.ground + 0.375, 0.02, 0, side + flutter, -1.45 * (1 - blow) + Math.sin(t * 6.5) * 0.05 * blow);
      parts.pose('palm', 0.845, T.ground + 0.305, 0.05, 0, Math.sin(t * 2.1) * 0.05 * blow, -w * 0.42 + Math.sin(t * 3.3) * 0.04 * blow);
      // the boat runs before the wind, slowly, between the open water and the beach
      boatX += (clamp(-0.38 + w * 0.2 + (w < 0 ? w * 0.12 : 0), -0.6, -0.19) - boatX) * 0.02;
      heading += (side - heading) * 0.03;
      parts.pose('boat', boatX, T.ground - 0.022 + 0.006 + Math.sin(t * 1.7) * 0.003, 0.14, 0.12 * blow, heading + 0.35, Math.sin(t * 1.3) * 0.03);
    },
    setStick(x, y, glows) {
      parts.pose('stick', x, y, STICK.z);
      parts.pose('ember', x, y - 0.012, STICK.z);
      parts.colour('ember', glows ? 0xff5a1c : 0x4a4038);
      grips.stick.position.set(x, y - STICK.grip, STICK.front);
    },
    setArrow(a, x, y, z) {
      arrows.pose(a, x, y, z);
      grips.arrows[a].position.set(x, y, z);
    },
    places,
    board: { position: [0, 1.12, 3.1], target: [0, 0.89, 0.3], fov: 34 },
    beside: { position: [0, 1.85, 4.7], target: [0, 1.56, 0], fov: 34 },
  };
  rig.setStick(places.stick.rest.x, places.stick.rest.y, false);
  for (const a of ARROWS) {
    const p = places.rack(a);
    rig.setArrow(a, p.x, p.y, p.z);
  }
  for (const p of ['sand', 'water'] as const) parts.pose(p, 0, T.ground, 0);
  rig.setTime(rig.clock());
  rig.setWind(breeze(rig.clock()), 0);

  return {
    object,
    rig,
    // (the game centres the target over the station's panel; the hoop stands a little lower, clear of the title at the top)
    shot: { position: [0, 2.25, 8.6], target: [0, 1.68, 0], fov: 34 },
    update(_dt, t) {
      if (rig.busy) return;
      const m = rig.clock();
      rig.setTime(m);
      rig.setWind(breeze(m), t);
    },
    dispose() {
      face.dispose();
      parts.dispose();
      arrows.dispose();
      words.dispose();
      ghosts.dispose();
      glass.dispose();
      panes.dispose();
      sky.geometry.dispose();
      (sky.material as THREE.Material).dispose();
      globe.geometry.dispose();
      (globe.material as THREE.Material).dispose();
      halo.material.dispose();
      glow.dispose();
    },
  };
}
