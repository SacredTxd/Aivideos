// The inside of the Light and sound hall: the floors, the inner walls and the things that furnish its three
// rooms. The gallery of light has a wall of mirrors, a prism that spreads a beam into its colours across the
// floor, a big lens and a ripple tank. The laser room is black, with fixed beams criss-crossing overhead. The
// sound gallery has a rack of strings, a row of chime tubes and an oscilloscope screen on the wall.
//
// The prism's band of colours is a display: it is drawn far wider than one glass prism spreads white light.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { HALL as H, PRISM, ROOMS } from './layout';
import { fitText } from '../../core/lettering';

const BLACK = 0x0b0c10;
const WHITE = 0xf1eee6;
const WARM = 0xe6dcc6;
const SLAT = 0xb08a5c;
const STEEL = 0x8b929b;
const PLINTH = 0xcfc9bb;

/** The extra batches the rooms need, each with a material of the hall's own. */
export interface Extras {
  /** lamps and guide strips: unlit, so they glow */
  glow: Batch;
  /** mirror glass */
  mirror: Batch;
  /** clear glass: the prism, the big lens, the water of the ripple tank */
  clear: Batch;
  /** beams of light: added to whatever is behind them */
  beams: Batch;
}

const _c = new THREE.Color();
/** A colour of the spectrum: 0 is the violet end, 1 the red end. */
const spectrum = (f: number, c: THREE.Color, level: number): THREE.Color => c.setHSL(0.76 * (1 - Math.max(0, Math.min(1, f))), 1, 0.5).multiplyScalar(level);

export function buildInside(b: Batches, x: Extras, detail: boolean): { colliders: THREE.BufferGeometry[] } {
  const colliders: THREE.BufferGeometry[] = [];
  const C = H.ceiling;
  const G = ROOMS.gallery;
  const L = ROOMS.laser;
  const S = ROOMS.sound;
  const flat = (w: number, d: number, cx: number, cz: number, y: number) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), cx, y, cz);
  /** a bright core with a faint wide glow round it */
  const ray = (from: [number, number, number], to: [number, number, number], colour: number, core = 0.016) => {
    x.beams.beam(from, to, core, _c.set(colour).getHex());
    x.beams.beam(from, to, core * 6, _c.set(colour).multiplyScalar(0.1).getHex());
  };
  const text = (label: string, sub = '', dark = false) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = dark ? '#101116' : HALL_COLOURS.light.dark;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * (sub ? 0.42 : 0.6)}px ${FONT}`;
    fitText(c, label, w / 2, h * (sub ? 0.36 : 0.54), w * 0.92);
    if (sub) {
      c.font = `600 ${h * 0.24}px ${BODY}`;
      c.fillStyle = HALL_COLOURS.light.light;
      fitText(c, sub, w / 2, h * 0.76, w * 0.92);
    }
  };

  /* ---------------- floors ---------------- */
  const south = H.maxZ + H.wall / 2;
  b.stone.add(flat(G.maxX - G.minX, south - H.divide, (G.minX + G.maxX) / 2, (south + H.divide) / 2, 0.03), 0xb4ada0);
  b.timber.add(flat(S.maxX - H.split, H.divide - S.minZ, (S.maxX + H.split) / 2, (H.divide + S.minZ) / 2, 0.03), 0xb89a72, 'turn');
  b.paint.add(flat(H.split - L.minX, H.divide - L.minZ, (H.split + L.minX) / 2, (H.divide + L.minZ) / 2, 0.03), 0x17181d);

  /* ---------------- the dividing wall, with the light-lock's doorway and the arch ---------------- */
  const T = H.wall;
  const piece = (from: number, to: number, colour: number, y0 = 0) => {
    b.paint.box(to - from, C - y0, T, (from + to) / 2, (C + y0) / 2, H.divide, colour);
    colliders.push(boxCollider((from + to) / 2, (C + y0) / 2, H.divide, to - from, C - y0, T));
  };
  piece(G.minX, H.lock.from, BLACK);
  piece(H.lock.from, H.lock.to, BLACK, H.lock.height);
  piece(H.lock.to, H.arch.from, WHITE);
  piece(H.arch.from, H.arch.to, WHITE, H.arch.height);
  piece(H.arch.to, G.maxX, WHITE);
  // the doorway's other jamb, and the back of the wall: black towards the laser room, warm towards the sound gallery
  b.paint.box(0.05, H.lock.height, T + 0.02, H.lock.to - 0.02, H.lock.height / 2, H.divide, BLACK);
  b.paint.box(H.split - H.lock.to, C, 0.04, (H.split + H.lock.to) / 2, C / 2, H.divide - T / 2 - 0.02, BLACK);
  b.paint.box(H.arch.from - H.split - 0.2, C, 0.04, (H.arch.from + H.split + 0.2) / 2, C / 2, H.divide - T / 2 - 0.02, WARM);
  b.paint.box(S.maxX - H.arch.to, C, 0.04, (S.maxX + H.arch.to) / 2, C / 2, H.divide - T / 2 - 0.02, WARM);
  b.paint.box(H.arch.to - H.arch.from, C - H.arch.height, 0.04, (H.arch.to + H.arch.from) / 2, (C + H.arch.height) / 2, H.divide - T / 2 - 0.02, WARM);
  const face = H.divide + T / 2 + 0.012;
  b.plates.add(2.3, 0.5, [(H.lock.from + H.lock.to) / 2, H.lock.height + 0.5, face], text('Laser room', 'Dark inside: walk round the screen', true), { px: 300 });
  b.plates.add(3.4, 0.56, [(H.arch.from + H.arch.to) / 2, H.arch.height + 0.6, face], text('Sound gallery'), { px: 260 });
  b.plates.add(4.6, 0.7, [(H.lock.to + H.arch.from) / 2, 3.7, face], text('Gallery of light'), { px: 240 });

  /* ---------------- the wall between the laser room and the sound gallery ---------------- */
  const backLen = H.divide - T / 2 - L.minZ;
  const backZ = (H.divide - T / 2 + L.minZ) / 2;
  b.paint.box(0.2, C, backLen, H.split - 0.1, C / 2, backZ, BLACK);
  b.paint.box(0.2, C, backLen, H.split + 0.1, C / 2, backZ, WARM);
  colliders.push(boxCollider(H.split, C / 2, backZ, T, C, backLen));

  /* ---------------- laser room: black walls and ceiling, the screen wall, guide strips, fixed beams ---------------- */
  const sc = H.screen;
  b.paint.box(sc.toX - L.minX, C, sc.thick, (sc.toX + L.minX) / 2, C / 2, sc.z, BLACK);
  colliders.push(boxCollider((sc.toX + L.minX) / 2, C / 2, sc.z, sc.toX - L.minX, C, sc.thick));
  b.paint.box(0.04, C, backLen, L.minX + 0.02, C / 2, backZ, BLACK);
  b.paint.box(L.maxX - L.minX, C, 0.04, (L.minX + L.maxX) / 2, C / 2, L.minZ + 0.02, BLACK);
  b.paint.box(H.split - L.minX, 0.04, backLen, (H.split + L.minX) / 2, C - 0.03, backZ, BLACK);
  // strips of dim light at the foot of the walls show the way through the passage and the edge of the room
  const CYAN = _c.setRGB(0.06, 0.34, 0.46).getHex();
  const RED = _c.setRGB(0.4, 0.05, 0.04).getHex();
  x.glow.box(sc.toX - L.minX, 0.04, 0.04, (sc.toX + L.minX) / 2, 0.07, sc.z + sc.thick / 2 + 0.02, CYAN);
  x.glow.box(L.maxX - H.lock.to, 0.04, 0.04, (L.maxX + H.lock.to) / 2, 0.07, H.divide - T / 2 - 0.06, CYAN);
  x.glow.box(0.04, 2.2, 0.04, sc.toX + 0.02, 1.1, sc.z, CYAN);
  x.glow.box(0.04, 0.04, L.maxZ - L.minZ, L.minX + 0.06, 0.07, (L.maxZ + L.minZ) / 2, RED);
  x.glow.box(0.04, 0.04, L.maxZ - L.minZ, L.maxX - 0.06, 0.07, (L.maxZ + L.minZ) / 2, RED);
  x.glow.box(L.maxX - L.minX, 0.04, 0.04, (L.minX + L.maxX) / 2, 0.07, L.minZ + 0.06, RED);
  // Two fixed beams overhead, each bounced from wall to wall by small flat mirrors. At every mirror the beam
  // leaves at the angle it arrived at: the walls run north to south, so only its east-west direction is reversed.
  const zig = (from: [number, number], dir: [number, number], y: number, colour: number) => {
    let [px, pz] = from;
    let dx = dir[0];
    const dz = dir[1];
    b.paint.box(0.3, 0.2, 0.2, px + (dx > 0 ? 0.12 : -0.12), y, pz, 0x2a2d35);
    for (let i = 0; i < 8; i++) {
      const wallX = dx > 0 ? L.maxX - 0.03 : L.minX + 0.07;
      const endZ = dz > 0 ? L.maxZ - 0.02 : L.minZ + 0.06;
      const tx = (wallX - px) / dx;
      const tz = (endZ - pz) / dz;
      const t = Math.min(tx, tz);
      const nx = px + dx * t;
      const nz = pz + dz * t;
      ray([px, y, pz], [nx, y, nz], colour);
      if (tz <= tx) {
        // the beam ends on a black block at the end wall
        b.paint.box(0.3, 0.3, 0.12, nx, y, nz, 0x2a2d35);
        break;
      }
      x.mirror.box(0.03, 0.3, 0.36, nx + (dx > 0 ? 0.02 : -0.02), y, nz);
      px = nx;
      pz = nz;
      dx = -dx;
    }
  };
  zig([L.minX + 0.2, L.minZ + 1.2], [12.4, 4.6], 3.9, 0x38ff70);
  zig([L.maxX - 0.2, L.maxZ - 1.0], [-12.4, -2.9], 4.3, 0xff3a30);

  /* ---------------- gallery of light ---------------- */
  // white walls and ceiling, with a skirting and a rail in the hall's colour below the band of high windows
  const OCHRE = 0x96690a;
  const wallTop = 3.3;
  const north = H.divide + T / 2;
  const run = G.maxZ - north;
  for (const [wx, out] of [[G.minX, 1], [G.maxX, -1]] as const) {
    b.paint.box(0.02, wallTop, run, wx + out * 0.01, wallTop / 2, (G.maxZ + north) / 2, WHITE);
    b.paint.box(0.03, 0.2, run, wx + out * 0.035, 0.13, (G.maxZ + north) / 2, OCHRE);
    b.paint.box(0.03, 0.08, run, wx + out * 0.035, wallTop, (G.maxZ + north) / 2, OCHRE);
  }
  for (const [from, to] of [[G.minX, H.door.from - 0.3], [H.door.to + 0.3, G.maxX]] as const) {
    b.paint.box(to - from, wallTop, 0.02, (from + to) / 2, wallTop / 2, G.maxZ - 0.01, WHITE);
    b.paint.box(to - from, 0.2, 0.03, (from + to) / 2, 0.13, G.maxZ - 0.035, OCHRE);
    b.paint.box(to - from, 0.08, 0.03, (from + to) / 2, wallTop, G.maxZ - 0.035, OCHRE);
  }
  for (const [from, to] of [[H.lock.to + 0.05, H.arch.from], [H.arch.to, G.maxX]] as const) b.paint.box(to - from, 0.2, 0.03, (from + to) / 2, 0.13, north + 0.015, OCHRE);
  b.paint.box(G.maxX - G.minX, 0.02, run, (G.minX + G.maxX) / 2, C - 0.01, (G.maxZ + north) / 2, 0xf4f1ea);
  // lamps in the ceiling and the band of high windows, seen from inside
  for (const cx of [41.5, 49, 56.5]) for (const cz of [-52, -61]) x.glow.box(4.2, 0.05, 1.2, cx, C - 0.03, cz, 0xffffff);
  const sky = 0xe4f0ff;
  for (const cx of [(H.door.from - 0.6 + G.minX + 0.8) / 2, (H.door.to + 0.6 + G.maxX - 0.8) / 2]) x.glow.box(H.door.from - G.minX - 2.4, 1.1, 0.04, cx, 3.9, G.maxZ - 0.02, sky);
  for (const wx of [G.minX + 0.02, G.maxX - 0.02]) x.glow.box(0.04, 1.1, 14, wx, 3.9, (H.divide + H.maxZ) / 2, sky);

  // the wall of mirrors, on the east wall: three flat, one curved outwards and one curved inwards
  const mx = G.maxX - 0.05;
  const mirrorY = 1.8;
  const mirrorH = 2.7;
  for (const z of [-63.6, -61.6, -59.6]) {
    x.mirror.box(0.03, mirrorH, 1.6, mx, mirrorY, z);
    b.timber.box(0.08, 0.1, 1.76, mx, mirrorY + mirrorH / 2 + 0.05, z, SLAT);
    b.timber.box(0.08, 0.1, 1.76, mx, mirrorY - mirrorH / 2 - 0.05, z, SLAT);
  }
  const R = 1.4;
  const half = Math.asin(0.8 / R);
  // curved outwards (convex): the middle of the mirror stands out from the wall
  x.mirror.add(place(new THREE.CylinderGeometry(R, R, mirrorH, 18, 1, true, Math.PI * 1.5 - half, half * 2), mx + R * Math.cos(half), mirrorY, -57.1), 0xffffff);
  // curved inwards (concave): its edges stand out and its middle is nearer the wall
  x.mirror.add(place(new THREE.CylinderGeometry(R, R, mirrorH, 18, 1, true, Math.PI * 0.5 - half, half * 2), mx - 0.02 - R, mirrorY, -54.4), 0xffffff);
  b.plates.add(1.5, 0.22, [mx - 0.32, 0.22, -57.1], text('Curved outwards'), { ry: -Math.PI / 2, px: 300 });
  b.plates.add(1.5, 0.22, [mx - 0.32, 0.22, -54.4], text('Curved inwards'), { ry: -Math.PI / 2, px: 300 });
  b.stone.box(0.3, 0.4, 4.6, mx - 0.16, 0.2, -55.75, PLINTH);

  // the prism: a lamp sends a narrow beam of white light into it, and the colours fan out across the floor
  const P = PRISM;
  const out = new THREE.Vector2(P.band.x - P.prism.x, P.band.z - P.prism.z).normalize();
  const across = new THREE.Vector2(out.y, -out.x); // towards the red end of the band
  const end = (f: number): [number, number, number] => [P.band.x + across.x * (f - 0.5) * P.band.length, 0.05, P.band.z + across.y * (f - 0.5) * P.band.length];
  const into = new THREE.Vector2(P.prism.x - P.lamp.x, P.prism.z - P.lamp.z).normalize();
  b.stone.box(0.55, P.y - 0.2, 0.55, P.lamp.x, (P.y - 0.2) / 2, P.lamp.z, PLINTH);
  b.paint.box(0.62, 0.28, 0.32, P.lamp.x, P.y, P.lamp.z, 0x2a2d35, -Math.atan2(into.y, into.x));
  b.stone.box(0.6, P.y - 0.2, 0.6, P.prism.x, (P.y - 0.2) / 2, P.prism.z, PLINTH);
  colliders.push(boxCollider(P.lamp.x, 0.7, P.lamp.z, 0.7, 1.4, 0.7), boxCollider(P.prism.x, 0.7, P.prism.z, 0.7, 1.4, 0.7));
  // the beam turns towards the prism's base, so its apex points the other way
  const turn = new THREE.Vector2(out.x - into.x, out.y - into.y).normalize();
  x.clear.add(place(new THREE.CylinderGeometry(0.21, 0.21, 0.36, 3), P.prism.x, P.y, P.prism.z, 0, Math.atan2(-turn.x, -turn.y)), 0xe6f6ff);
  ray([P.lamp.x + into.x * 0.3, P.y, P.lamp.z + into.y * 0.3], [P.prism.x, P.y, P.prism.z], 0xffffff, 0.02);
  // red is turned least and violet most: the red end of the band lies nearest the line the white beam came along
  const fan: number[] = [];
  const slices = 14;
  for (let i = 0; i < slices; i++) fan.push(P.prism.x, P.y, P.prism.z, ...end(i / slices), ...end((i + 1) / slices));
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(fan, 3));
  fanGeo.computeVertexNormals();
  const along = (p: THREE.Vector3) => ((p.x - P.band.x) * across.x + (p.z - P.band.z) * across.y) / P.band.length + 0.5;
  x.beams.add(fanGeo, 0xffffff, 'box', (p, c) => {
    if (p.y > 1) c.setScalar(0.16);
    else spectrum(along(p), c, 0.2);
  });
  const band = new THREE.PlaneGeometry(P.band.length, 0.5, slices, 1).rotateX(-Math.PI / 2).rotateY(-Math.atan2(across.y, across.x));
  x.beams.add(place(band, P.band.x, 0.05, P.band.z), 0xffffff, 'box', (p, c) => spectrum(along(p), c, 0.85));
  // a dark strip let into the floor, so the colours show
  b.paint.add(place(new THREE.PlaneGeometry(P.band.length + 0.7, 1.0).rotateX(-Math.PI / 2).rotateY(-Math.atan2(across.y, across.x)), P.band.x, 0.04, P.band.z), 0x24262b);
  b.plates.add(0.5, 0.3, [P.prism.x, 0.72, P.prism.z + 0.305], text('Prism', 'white light into colours'), { px: 360 });

  // a big lens on a stand, and a ripple tank in the middle of the room
  const lens = { x: 43.2, z: -62.6 };
  b.stone.box(0.7, 0.9, 0.7, lens.x, 0.45, lens.z, PLINTH);
  b.steel.add(place(new THREE.TorusGeometry(0.52, 0.035, 6, detail ? 28 : 16), lens.x, 1.5, lens.z), STEEL);
  b.steel.box(0.08, 0.12, 0.08, lens.x, 0.95, lens.z, STEEL);
  x.clear.add(place(new THREE.SphereGeometry(0.5, detail ? 24 : 14, detail ? 12 : 8), lens.x, 1.5, lens.z, 0, 0, 0, [1, 1, 0.16]), 0xe6f6ff);
  b.plates.add(0.6, 0.26, [lens.x, 0.6, lens.z + 0.355], text('Converging lens'), { px: 360 });
  colliders.push(boxCollider(lens.x, 1.0, lens.z, 0.8, 2.0, 0.8));
  const tank = { x: 49, z: -59.2, r: 0.95 };
  b.stone.cyl(tank.r, tank.r * 0.8, 0.78, tank.x, 0, tank.z, PLINTH, detail ? 24 : 14);
  b.steel.add(place(new THREE.TorusGeometry(tank.r, 0.04, 6, detail ? 30 : 16).rotateX(Math.PI / 2), tank.x, 0.8, tank.z), STEEL);
  b.paint.cyl(tank.r - 0.03, tank.r - 0.03, 0.02, tank.x, 0.77, tank.z, 0x1d4a66, detail ? 24 : 14);
  x.clear.add(place(new THREE.CylinderGeometry(tank.r - 0.03, tank.r - 0.03, 0.03, detail ? 24 : 14), tank.x, 0.815, tank.z), 0xcfeeff);
  // circular ripples spreading from the dipper: the crests are the same distance apart all the way out
  for (let i = 1; i <= 5; i++) b.paint.add(place(new THREE.TorusGeometry(i * 0.16, 0.011, 4, detail ? 26 : 14).rotateX(Math.PI / 2), tank.x, 0.835, tank.z), 0xeaf6ff);
  b.steel.cyl(0.02, 0.02, 0.5, tank.x, 0.83, tank.z, STEEL, 6);
  colliders.push(cylinderCollider(tank.x, tank.z, tank.r + 0.05, 1.3));

  /* ---------------- sound gallery ---------------- */
  for (const cx of [52.8, 58.2]) x.glow.box(1.2, 0.05, 6, cx, C - 0.03, -77.5, 0xfff6e2);
  // timber on the lower walls
  b.timber.box(S.maxX - S.minX, 2.4, 0.05, (S.minX + S.maxX) / 2, 1.2, S.minZ + 0.025, SLAT);
  b.timber.box(0.05, 2.4, S.maxZ - S.minZ, S.maxX - 0.025, 1.2, (S.minZ + S.maxZ) / 2, SLAT, 0, 'turn');
  // the oscilloscope screen on the north wall, over where the strings are measured
  const scope = { x: 55.5, y: 3.55, w: 3.3, h: 1.5 };
  b.paint.box(scope.w + 0.24, scope.h + 0.24, 0.08, scope.x, scope.y, S.minZ + 0.07, 0x23262d);
  b.plates.add(scope.w, scope.h, [scope.x, scope.y, S.minZ + 0.118], (c, w, h) => {
    c.fillStyle = '#0c1a14';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(140,220,170,0.25)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 1; i < 10; i++) {
      c.moveTo((i / 10) * w, 0);
      c.lineTo((i / 10) * w, h);
    }
    for (let i = 1; i < 6; i++) {
      c.moveTo(0, (i / 6) * h);
      c.lineTo(w, (i / 6) * h);
    }
    c.stroke();
    c.strokeStyle = '#7dffb0';
    c.lineWidth = Math.max(3, h * 0.018);
    c.beginPath();
    for (let i = 0; i <= 200; i++) {
      const px = (i / 200) * w;
      const py = h / 2 - Math.sin((i / 200) * Math.PI * 6) * h * 0.3;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }, { px: 150 });
  // a rack of strings of different lengths
  const rack = { x: 51.75, z: S.minZ + 0.45 };
  b.timber.box(2.7, 0.22, 0.4, rack.x, 0.55, rack.z, SLAT);
  for (const dx of [-1.2, 1.2]) b.timber.box(0.14, 0.44, 0.4, rack.x + dx, 0.22, rack.z, SLAT);
  b.timber.box(0.12, 2.3, 0.12, rack.x - 1.29, 1.8, rack.z, SLAT);
  for (let i = 0; i < 6; i++) {
    const sx = rack.x - 0.95 + i * 0.4;
    const len = 2.1 - i * 0.26;
    b.steel.box(0.012, len, 0.012, sx, 0.66 + len / 2, rack.z + 0.08, 0xd9dde2);
    b.timber.box(0.16, 0.06, 0.2, sx, 0.66 + len + 0.03, rack.z + 0.02, 0x6f5536);
    b.timber.box(0.03, len + 0.1, 0.06, sx, 0.66 + (len + 0.1) / 2, rack.z - 0.08, 0x6f5536);
  }
  colliders.push(boxCollider(rack.x, 1.5, rack.z, 2.9, 3.0, 0.6));
  // a row of chime tubes, long to short
  const chimes = { x: 59.4, z: S.minZ + 0.5 };
  b.timber.box(3.2, 0.12, 0.12, chimes.x, 3.0, chimes.z, SLAT);
  for (const dx of [-1.5, 1.5]) b.timber.box(0.12, 3.0, 0.12, chimes.x + dx, 1.5, chimes.z, SLAT);
  for (let i = 0; i < 7; i++) {
    const len = 2.0 - i * 0.18;
    b.steel.cyl(0.035, 0.035, len, chimes.x - 1.2 + i * 0.4, 2.8 - len, chimes.z, 0xc9ced4, detail ? 10 : 6);
    b.steel.box(0.008, 0.16, 0.008, chimes.x - 1.2 + i * 0.4, 2.88, chimes.z, 0x555b63);
  }
  colliders.push(boxCollider(chimes.x, 1.6, chimes.z, 3.3, 3.2, 0.5));
  // on the east wall: a sound wave as it is in the air, with its compressions and rarefactions
  b.plates.add(7.6, 1.7, [S.maxX - 0.06, 3.45, -77], (c, w, h) => {
    c.fillStyle = '#f6f1e4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a2a08';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.13}px ${FONT}`;
    c.fillText('Sound is a longitudinal wave', w / 2, h * 0.13);
    // layers of air: drawn closest together at each compression (C) and furthest apart at each rarefaction (R)
    const waves = 4;
    const lines = 150;
    c.strokeStyle = '#5c3f02';
    c.lineWidth = Math.max(1.5, w * 0.0022);
    c.beginPath();
    for (let i = 0; i <= lines; i++) {
      const u = i / lines;
      const px = (0.04 + 0.92 * (u + (0.36 / (waves * Math.PI * 2)) * Math.sin(u * waves * Math.PI * 2))) * w;
      c.moveTo(px, h * 0.27);
      c.lineTo(px, h * 0.74);
    }
    c.stroke();
    c.font = `700 ${h * 0.1}px ${BODY}`;
    for (let k = 0; k < waves; k++) {
      // the lines bunch where u + a sin(...) changes most slowly, half a wavelength along each cycle
      c.fillText('C', (0.04 + 0.92 * ((k + 0.5) / waves)) * w, h * 0.87);
      c.fillText('R', (0.04 + 0.92 * (k / waves)) * w + (k === 0 ? w * 0.012 : 0), h * 0.87);
    }
  }, { ry: -Math.PI / 2, px: 130 });
  // the wall behind the wave machine: timber below, and a long plate above with a transverse wave drawn across it
  b.timber.box(0.05, 2.4, S.maxZ - S.minZ, S.minX + 0.025, 1.2, (S.minZ + S.maxZ) / 2, SLAT, 0, 'turn');
  b.plates.add(4.6, 1.1, [S.minX + 0.012, 3.3, -76.5], (c, w, h) => {
    c.fillStyle = '#f6f1e4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a2a08';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.15}px ${FONT}`;
    c.fillText('A wave transfers energy without transferring matter', w / 2, h * 0.17);
    c.strokeStyle = '#96690a';
    c.lineWidth = Math.max(2, h * 0.03);
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = i / 160;
      const px = (0.05 + 0.9 * u) * w;
      const py = h * (0.56 - 0.2 * Math.sin(u * 5 * Math.PI * 2));
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
    c.font = `600 ${h * 0.1}px ${BODY}`;
    c.fillText('Each coil of the spring only vibrates about its own place', w / 2, h * 0.9);
  }, { ry: Math.PI / 2, px: 120 });

  return { colliders };
}
