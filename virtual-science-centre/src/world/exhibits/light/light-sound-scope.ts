// The sound scope: a sonometer, a microphone and a big oscilloscope on one bench, seen from the front.
// On the left the sonometer: one string over a fixed bridge and a sliding bridge, held at a steady tension by a
// mass hanging over a pulley, in front of a board that carries the length scale, a scale for the size of the
// pull and the table of readings. A microphone listens beside it. On the right the oscilloscope: a screen
// 10 divisions across with a marker that slides along its lower edge, and a brass button to note a period.
// Built around its own origin: the visitor stands on the +z side.
//
// What moves is one mesh of flat strips (the string, the outline it sweeps as it vibrates, the sliding
// bridge, the marker and the three traces), redrawn by the station; the printed things are one picture.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { MYSTERY, SCOPE, STRING, divisionsOf, traceAt, working, type Reading } from '../../../stations/sims/light/light-sound-scope.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { pictureQuad } from './light-refraction';

/** A trace on the screen: a note's frequency in Hz and how high its trace reaches, in divisions. */
export interface TraceLook {
  frequency: number;
  height: number;
}

/** What the moving parts show. */
export interface ScopeLook {
  /** the vibrating length, in m */
  length: number;
  /** the hand: how far the string is held up, in cm, and how far along the vibrating length (0 to 1) */
  pull: number;
  at: number;
  /** a sounding string: where its middle is now, and the furthest it swings, in cm */
  swing: number;
  reach: number;
  /** the marker, in divisions from the left of the screen */
  marker: number;
  live: TraceLook | null;
  held: TraceLook | null;
  mystery: TraceLook | null;
}

/** What the printed picture shows. */
export interface ScopeBoard {
  marker: number;
  readings: readonly Reading[];
  /** the mystery note is on the screen; and it has been matched */
  mystery: boolean;
  matched: boolean;
}

export interface ScopeRig {
  /** the exhibit's own space */
  root: THREE.Object3D;
  /** the string: where the fixed bridge is, and its height and distance from the board */
  string: { x: number; y: number; z: number };
  /** the screen: its left edge, its middle line, how wide one division is, and where its glass is */
  screen: { left: number; middle: number; division: number; z: number };
  /** the parts to take hold of or press */
  grips: { string: THREE.Object3D; bridge: THREE.Object3D; marker: THREE.Object3D; key: THREE.Object3D };
  set(look: ScopeLook): void;
  draw(board: ScopeBoard): void;
}

const TOP = 0.9;
/** the string */
const X0 = -1.55;
const STRING_Y = 1.28;
const STRING_Z = -0.2;
const BASE_TOP = 1.1;
const PULLEY_X = -0.3;
/** the board behind the string: its picture is BOARD_W x BOARD_H pixels */
const BOARD = { x: -0.97, y: 1.525, z: -0.3, w: 1.3, h: 0.85 };
const BOARD_W = 572;
const BOARD_H = 374;
/** the face of the oscilloscope, and the screen in it */
const FACE = { x: 0.88, y: 1.455, z: -0.4, w: 1.6, h: 0.95 };
const FACE_W = 800;
const FACE_H = 475;
const DIV = 0.135;
const SCREEN = { left: 0.12, bottom: 1.08, w: DIV * SCOPE.divisions, h: DIV * SCOPE.rows };
const MIDDLE = SCREEN.bottom + SCREEN.h / 2;
const KEY = { x: 1.58, y: 1.2 };
const KNOB_Y = 1.03;
/** how finely the strips are cut */
const STRING_PARTS = 32;
const TRACE_PARTS = 150;
const QUADS = 2 + STRING_PARTS * 3 + 4 + TRACE_PARTS * 2 + TRACE_PARTS / 2 + 8;

const STRING_COLOUR = new THREE.Color(0x1c2430);
const SWEEP_COLOUR = new THREE.Color(0x9aa0aa);
const BRIDGE_COLOUR = new THREE.Color(0x7a4a1e);
const MARKER_COLOUR = new THREE.Color(0xffd166);
const LIVE_COLOUR = new THREE.Color(0x8dffbf);
const HELD_COLOUR = new THREE.Color(0x2c8a5c);
const MYSTERY_COLOUR = new THREE.Color(0xffb347);

export function build(kit: ExhibitKit): Exhibit<ScopeRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(3.3, TOP - 0.08, 0.85, 0, (TOP - 0.08) / 2, -0.36, 0xb9b4a8);
  kit.paint.box(3.4, 0.08, 0.95, 0, TOP - 0.04, -0.36, 0x2f3a46);
  kit.colliders.push(boxCollider(0, 1.0, -0.4, 3.5, 2.0, 1.1));
  // the sonometer: two blocks, a long sounding box, the fixed bridge, the peg, the pulley and its mass
  for (const x of [X0 + 0.1, PULLEY_X - 0.2]) kit.timber.box(0.16, 0.1, 0.26, x, TOP + 0.05, STRING_Z, 0x6f4a25);
  kit.timber.box(1.32, BASE_TOP - TOP - 0.1, 0.24, -0.97, (TOP + 0.1 + BASE_TOP) / 2, STRING_Z, 0xb07a3f);
  kit.timber.box(BOARD.w + 0.06, BOARD.h + 0.04, 0.04, BOARD.x, BOARD.y, BOARD.z - 0.022, 0x6f4a25);
  const wedge = (x: number): THREE.BufferGeometry => {
    const g = new THREE.CylinderGeometry(0.05, 0.05, 0.1, 3, 1).toNonIndexed();
    // a three-sided bar on its side, one edge up, under the string
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.PI);
    g.scale(0.7, (STRING_Y - BASE_TOP) / 0.075, 1);
    g.translate(x, BASE_TOP + (STRING_Y - BASE_TOP) / 3, STRING_Z);
    return g;
  };
  kit.timber.add(wedge(X0), 0x4a2f14);
  kit.steel.cyl(0.012, 0.012, STRING_Y - BASE_TOP - 0.02, X0 - 0.06, BASE_TOP, STRING_Z, 0x8b929b, 8);
  kit.steel.add(place(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16), PULLEY_X, STRING_Y - 0.045, STRING_Z, Math.PI / 2), 0x8b929b);
  kit.steel.box(0.02, STRING_Y - BASE_TOP - 0.03, 0.05, PULLEY_X - 0.01, (BASE_TOP + STRING_Y - 0.03) / 2, STRING_Z - 0.03, 0x596069);
  kit.steel.box(0.008, 0.19, 0.008, PULLEY_X + 0.045, STRING_Y - 0.14, STRING_Z, 0x1c2430);
  kit.steel.cyl(0.05, 0.05, 0.1, PULLEY_X + 0.045, STRING_Y - 0.33, STRING_Z, 0x5d6570, 14);
  // the microphone on its stand, and its lead to the oscilloscope
  const MIC = { x: -0.02, z: STRING_Z + 0.1 };
  kit.steel.cyl(0.06, 0.07, 0.02, MIC.x, TOP, MIC.z, 0x3a3f47, 14);
  kit.steel.cyl(0.011, 0.011, STRING_Y - TOP - 0.02, MIC.x, TOP + 0.02, MIC.z, 0x8b929b, 8);
  kit.steel.add(place(new THREE.CylinderGeometry(0.03, 0.022, 0.16, 12), MIC.x - 0.04, STRING_Y, MIC.z, 0, 0, Math.PI / 2), 0x2a2d33);
  kit.steel.add(place(new THREE.SphereGeometry(0.04, 12, 8), MIC.x - 0.13, STRING_Y, MIC.z), 0x9aa1ab);
  kit.paint.beam([MIC.x + 0.04, STRING_Y, MIC.z], [MIC.x + 0.06, TOP + 0.02, FACE.z + 0.1], 0.012, 0x16181c);
  kit.paint.beam([MIC.x + 0.06, TOP + 0.02, FACE.z + 0.1], [0.12, TOP + 0.05, FACE.z + 0.01], 0.012, 0x16181c);
  // the oscilloscope's case, its feet, and the rail the marker's knob runs on
  kit.paint.box(FACE.w + 0.06, FACE.h + 0.11, 0.34, FACE.x, FACE.y - 0.025, FACE.z - 0.175, 0x30343c);
  kit.steel.box(SCREEN.w + 0.02, 0.012, 0.012, SCREEN.left + SCREEN.w / 2, KNOB_Y, FACE.z + 0.012, 0x8b929b);
  kit.steel.add(place(new THREE.CylinderGeometry(0.05, 0.055, 0.03, 18), KEY.x, KEY.y, FACE.z + 0.015, Math.PI / 2), 0xe2a51f);

  /* ---- a printed plate on the front of the bench ---- */
  kit.plates.add(1.7, 0.3, [0, 0.45, 0.07], (c, w, h) => {
    c.fillStyle = '#101116';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Sound scope', w / 2, h * 0.36);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#f5e3b3';
    c.fillText('Pluck the string and see its note', w / 2, h * 0.76);
  }, { px: 260 });

  /* ---- the picture: the face of the oscilloscope on the left, the sonometer's board on the right ---- */
  const canvas = document.createElement('canvas');
  canvas.width = FACE_W + 4 + BOARD_W;
  canvas.height = FACE_H;
  const c = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const pictureMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const whole: [number, number] = [canvas.width, canvas.height];
  const pictureGeo = merge([
    place(pictureQuad(FACE.w, FACE.h, [0, 0, FACE_W, FACE_H], whole), FACE.x, FACE.y, FACE.z + 0.002),
    place(pictureQuad(BOARD.w, BOARD.h, [FACE_W + 4, 0, BOARD_W, BOARD_H], whole), BOARD.x, BOARD.y, BOARD.z),
  ]);
  const picture = new THREE.Mesh(pictureGeo, pictureMat);
  object.add(picture);

  // a place on the oscilloscope's face, in metres, as a point of its picture
  const fx = (x: number): number => ((x - (FACE.x - FACE.w / 2)) / FACE.w) * FACE_W;
  const fy = (y: number): number => ((FACE.y + FACE.h / 2 - y) / FACE.h) * FACE_H;
  // ...and a place on the sonometer's board
  const bx = (x: number): number => FACE_W + 4 + ((x - (BOARD.x - BOARD.w / 2)) / BOARD.w) * BOARD_W;
  const by = (y: number): number => ((BOARD.y + BOARD.h / 2 - y) / BOARD.h) * BOARD_H;

  const drawFace = (b: ScopeBoard): void => {
    c.save();
    c.fillStyle = '#30343c';
    c.fillRect(0, 0, FACE_W, FACE_H);
    // the screen and its grid: 10 divisions across, 1.0 ms each
    const x0 = fx(SCREEN.left);
    const x1 = fx(SCREEN.left + SCREEN.w);
    const y0 = fy(SCREEN.bottom + SCREEN.h);
    const y1 = fy(SCREEN.bottom);
    c.fillStyle = '#06150f';
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.strokeStyle = 'rgba(125,255,176,0.3)';
    c.lineWidth = 1.5;
    for (let i = 0; i <= SCOPE.divisions; i++) {
      const x = x0 + ((x1 - x0) * i) / SCOPE.divisions;
      c.beginPath();
      c.moveTo(x, y0);
      c.lineTo(x, y1);
      c.stroke();
    }
    for (let j = 0; j <= SCOPE.rows; j++) {
      const y = y0 + ((y1 - y0) * j) / SCOPE.rows;
      c.lineWidth = j === SCOPE.rows / 2 ? 3 : 1.5;
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x1, y);
      c.stroke();
    }
    c.fillStyle = 'rgba(190,255,214,0.9)';
    c.font = `700 23px ${BODY}`;
    c.textBaseline = 'top';
    c.textAlign = 'left';
    c.fillText(`1 division across = ${SCOPE.msPerDivision.toFixed(1)} ms`, x0 + 8, y0 + 6);
    c.textAlign = 'right';
    c.fillStyle = '#ffd166';
    c.fillText(`marker: ${b.marker.toFixed(1)} divisions`, x1 - 8, y0 + 6);
    if (b.mystery) {
      c.fillStyle = b.matched ? '#8dffbf' : '#ffb347';
      c.textAlign = 'left';
      c.fillText(b.matched ? 'mystery note: matched' : 'dashed: the mystery note', x0 + 8, y0 + 36);
    }
    // the divisions numbered along the lower edge of the screen
    c.fillStyle = 'rgba(190,255,214,0.6)';
    c.font = `700 18px ${BODY}`;
    c.textBaseline = 'bottom';
    c.textAlign = 'left';
    for (let i = 1; i < SCOPE.divisions; i++) c.fillText(`${i}`, x0 + ((x1 - x0) * i) / SCOPE.divisions + 4, y1 - 3);
    // the button's label, and the marker's
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = `800 22px ${FONT}`;
    c.fillStyle = '#ffffff';
    const kx = fx(KEY.x) - 2;
    c.fillText('Note the', kx, fy(KEY.y + 0.2));
    c.fillText('period', kx, fy(KEY.y + 0.14));
    c.font = `700 19px ${BODY}`;
    c.fillStyle = '#ffd166';
    c.fillText('slide the', kx, fy(KNOB_Y + 0.025));
    c.fillText('marker', kx, fy(KNOB_Y - 0.03));
    c.restore();
  };

  const drawBoard = (b: ScopeBoard): void => {
    const left = FACE_W + 4;
    c.save();
    c.fillStyle = '#f3ecd8';
    c.fillRect(left, 0, BOARD_W, BOARD_H);
    const INK = '#14213a';
    // the length scale under the string: 0 at the fixed bridge, a mark every 2 cm
    c.strokeStyle = INK;
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const top = by(STRING_Y - 0.03);
    for (let cm = 0; cm <= 100; cm += 2) {
      const x = bx(X0 + cm / 100);
      const long = cm % 10 === 0;
      c.lineWidth = long ? 3 : 1.4;
      c.beginPath();
      c.moveTo(x, top);
      c.lineTo(x, top + (long ? 20 : 10));
      c.stroke();
      if (long) {
        c.font = `800 21px ${BODY}`;
        c.fillText((cm / 100).toFixed(1), x, top + 36);
      }
    }
    c.font = `700 17px ${BODY}`;
    c.textAlign = 'right';
    c.fillText('length in m', left + BOARD_W - 8, top + 58);
    // the size of the pull: a faint line every 4 cm above the string at rest
    c.textAlign = 'left';
    c.font = `700 18px ${BODY}`;
    for (let cm = 4; cm <= STRING.maxPull; cm += 4) {
      const y = by(STRING_Y + cm / 100);
      c.strokeStyle = 'rgba(20,33,58,0.35)';
      c.lineWidth = 1.5;
      c.setLineDash([6, 5]);
      c.beginPath();
      c.moveTo(bx(X0 + 0.02), y);
      c.lineTo(left + BOARD_W - 62, y);
      c.stroke();
      c.setLineDash([]);
      c.fillText(`${cm} cm`, left + BOARD_W - 56, y);
    }
    // the readings: the period read from the screen, and the frequency worked out from it
    c.fillStyle = INK;
    c.font = `800 26px ${FONT}`;
    c.fillText('Readings', left + 12, 24);
    c.font = `700 18px ${BODY}`;
    c.fillText('length', left + 12, 56);
    c.fillText('period T', left + 104, 56);
    c.fillText('frequency f = 1 ÷ T', left + 206, 56);
    c.font = `600 21px ${BODY}`;
    for (let n = 0; n < 2; n++) {
      const r = b.readings[n];
      const y = 88 + n * 31;
      c.fillStyle = r ? INK : 'rgba(20,33,58,0.4)';
      if (!r) {
        c.fillText('not noted yet', left + 12, y);
        continue;
      }
      c.fillText(`${r.length.toFixed(2)} m`, left + 12, y);
      c.fillText(`${r.period.toFixed(1)} ms`, left + 104, y);
      c.fillText(working(r).replace('f = 1 ÷ T = ', ''), left + 206, y);
    }
    if (b.mystery) {
      const y = 88 + 2 * 31 + 4;
      c.fillStyle = b.matched ? '#1d6b3e' : '#a2540a';
      const T = divisionsOf(MYSTERY.frequency) * SCOPE.msPerDivision;
      c.fillText(b.matched ? `Mystery note matched: ${T.toFixed(1)} ms, ${MYSTERY.frequency} Hz` : 'Mystery note: which length gives it?', left + 12, y);
    }
    c.restore();
  };
  const draw = (b: ScopeBoard): void => {
    drawFace(b);
    drawBoard(b);
    tex.needsUpdate = true;
  };

  /* ---- what moves: one mesh of flat strips, all facing the visitor ---- */
  const positions = new Float32Array(QUADS * 18);
  const colours = new Float32Array(QUADS * 18);
  const stripsGeo = new THREE.BufferGeometry();
  stripsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  stripsGeo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const stripsMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  const strips = new THREE.Mesh(stripsGeo, stripsMat);
  strips.frustumCulled = false;
  object.add(strips);
  let n = 0;
  /** a four-sided flat piece at depth z, from its corners in order round it */
  const quad = (z: number, colour: THREE.Color, ax: number, ay: number, bx2: number, by2: number, cx: number, cy: number, dx: number, dy: number): void => {
    if (n >= QUADS * 18) return;
    const v = [ax, ay, bx2, by2, cx, cy, ax, ay, cx, cy, dx, dy];
    for (let k = 0; k < 6; k++) {
      positions[n] = v[k * 2];
      positions[n + 1] = v[k * 2 + 1];
      positions[n + 2] = z;
      colours[n] = colour.r;
      colours[n + 1] = colour.g;
      colours[n + 2] = colour.b;
      n += 3;
    }
  };
  /** a strip of even width from one point to another */
  const strip = (z: number, colour: THREE.Color, x0: number, y0: number, x1: number, y1: number, width: number): void => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const ox = (-(y1 - y0) / len) * (width / 2);
    const oy = ((x1 - x0) / len) * (width / 2);
    quad(z, colour, x0 - ox, y0 - oy, x1 - ox, y1 - oy, x1 + ox, y1 + oy, x0 + ox, y0 + oy);
  };
  /** a trace across the screen; `dashed` leaves out every other piece */
  const trace = (t: TraceLook, colour: THREE.Color, z: number, dashed: boolean): void => {
    const at = (k: number): [number, number] => {
      const ms = (k / TRACE_PARTS) * SCOPE.divisions * SCOPE.msPerDivision;
      return [SCREEN.left + (k / TRACE_PARTS) * SCREEN.w, MIDDLE + traceAt(t.frequency, t.height, ms) * DIV];
    };
    let a = at(0);
    for (let k = 1; k <= TRACE_PARTS; k++) {
      const b = at(k);
      if (!dashed || Math.floor((k - 1) / 2) % 2 === 0) strip(z, colour, a[0], a[1], b[0], b[1], dashed ? 0.011 : 0.013);
      a = b;
    }
  };

  /* ---- things to take hold of: unseen boxes the hand can find ---- */
  const unseen = new THREE.MeshBasicMaterial();
  const proxyGeo = new THREE.BoxGeometry(1, 1, 1);
  const proxy = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(proxyGeo, unseen);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    // layer 1 is never drawn: the camera looks at layer 0 only
    mesh.layers.set(1);
    object.add(mesh);
    return mesh;
  };
  const grips = {
    string: proxy(0.5, 0.1, 0.04, X0 + STRING.length / 2, STRING_Y, STRING_Z),
    bridge: proxy(0.1, 0.2, 0.1, X0 + STRING.length, STRING_Y - 0.1, STRING_Z),
    marker: proxy(0.1, 0.1, 0.04, SCREEN.left + SCOPE.start * DIV, KNOB_Y, FACE.z + 0.02),
    key: proxy(0.13, 0.13, 0.05, KEY.x, KEY.y, FACE.z + 0.02),
  };

  const set = (look: ScopeLook): void => {
    n = 0;
    const end = X0 + look.length;
    /* the string: from its peg over the fixed bridge, along the vibrating length, over the sliding bridge to the pulley */
    strip(STRING_Z, STRING_COLOUR, X0 - 0.06, STRING_Y - 0.03, X0, STRING_Y, 0.01);
    strip(STRING_Z, STRING_COLOUR, end, STRING_Y, PULLEY_X, STRING_Y, 0.01);
    // held aside it is two straight lengths that meet at the hand; sounding, it swings in one loop
    const held = look.pull > 0;
    const lift = (u: number, size: number): number => (held ? (u <= look.at ? u / look.at : (1 - u) / (1 - look.at)) * size : Math.sin(Math.PI * u) * size) / 100;
    const line = (size: number, colour: THREE.Color, width: number): void => {
      let ax = X0;
      let ay = STRING_Y;
      for (let k = 1; k <= STRING_PARTS; k++) {
        const u = k / STRING_PARTS;
        const x = X0 + u * look.length;
        const y = STRING_Y + lift(u, size);
        strip(STRING_Z, colour, ax, ay, x, y, width);
        ax = x;
        ay = y;
      }
    };
    if (!held && look.reach > 0.05) {
      // the outline the vibrating string sweeps, faint behind the string itself
      line(look.reach, SWEEP_COLOUR, 0.005);
      line(-look.reach, SWEEP_COLOUR, 0.005);
    }
    line(held ? look.pull : look.swing, STRING_COLOUR, 0.01);
    /* the sliding bridge: a wedge under the string */
    quad(STRING_Z + 0.03, BRIDGE_COLOUR, end, STRING_Y, end + 0.045, BASE_TOP, end - 0.045, BASE_TOP, end, STRING_Y);
    quad(STRING_Z + 0.03, BRIDGE_COLOUR, end - 0.06, BASE_TOP, end + 0.06, BASE_TOP, end + 0.06, BASE_TOP - 0.02, end - 0.06, BASE_TOP - 0.02);
    /* the oscilloscope: the traces, and the marker with its knob */
    if (look.mystery) trace(look.mystery, MYSTERY_COLOUR, FACE.z + 0.004, true);
    if (look.held) trace(look.held, HELD_COLOUR, FACE.z + 0.005, false);
    if (look.live && look.live.height > 0.01) trace(look.live, LIVE_COLOUR, FACE.z + 0.006, false);
    const mx = SCREEN.left + look.marker * DIV;
    strip(FACE.z + 0.007, MARKER_COLOUR, mx, SCREEN.bottom, mx, SCREEN.bottom + SCREEN.h, 0.007);
    quad(FACE.z + 0.03, MARKER_COLOUR, mx, KNOB_Y + 0.05, mx + 0.04, KNOB_Y, mx, KNOB_Y - 0.05, mx - 0.04, KNOB_Y);
    stripsGeo.setDrawRange(0, n / 3);
    stripsGeo.attributes.position.needsUpdate = true;
    stripsGeo.attributes.color.needsUpdate = true;
    // the hand finds the string along its vibrating length, the bridge under its end, and the marker's knob
    grips.string.scale.x = Math.max(0.1, look.length - 0.12);
    grips.string.position.x = X0 + look.length / 2;
    grips.bridge.position.x = end;
    grips.marker.position.x = mx;
  };

  const rest: ScopeLook = { length: STRING.length, pull: 0, at: 0.5, swing: 0, reach: 0, marker: SCOPE.start, live: null, held: null, mystery: null };
  set(rest);
  draw({ marker: SCOPE.start, readings: [], mystery: false, matched: false });

  const rig: ScopeRig = {
    root: object,
    string: { x: X0, y: STRING_Y, z: STRING_Z },
    screen: { left: SCREEN.left, middle: MIDDLE, division: DIV, z: FACE.z },
    grips,
    set,
    draw,
  };

  return {
    object,
    rig,
    // seen from the front, a little above the string: the game puts the target in the middle of the screen that the panel leaves free
    shot: { position: [0, 1.7, 2.3], target: [0, 1.53, -0.3], fov: 44 },
    dispose() {
      pictureGeo.dispose();
      pictureMat.dispose();
      tex.dispose();
      stripsGeo.dispose();
      stripsMat.dispose();
      proxyGeo.dispose();
      unseen.dispose();
    },
  };
}
