// The string bench: a steel string stretched along a wooden box, over a fixed bridge and a sliding one, over a
// pulley and down to a hanger with iron discs. To the right: the spare discs, a tuning fork on its box and a
// panel with a frequency meter and the knob of the strobe lamp. The lamp hangs along the top of the dark board behind the string.
// Built around its own origin: the visitor stands on the +z side. The string runs along x.
//
// Three things are drawn: the solid parts that move, the string with its light, and the meter's screen.
import * as THREE from 'three';
import { boxCollider, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BENCH, type Which } from '../../../stations/sims/light/light-string.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { Grips, Movers, ball, box, label, rod } from './kit/movers';
import { Strips } from './kit/strips';

/** what the string is doing */
export interface StringLook {
  which: Which;
  /** the length that sounds, in m */
  length: number;
  /** held up (or down) by a finger: how far, in m, and how far along the sounding part, 0 to 1 */
  pull: number;
  at: number;
  /** how far the middle of the loop swings either side, in m; 0 when it is quiet */
  swing: number;
  /** where the string was at the latest flashes, 1 up and -1 down, newest first; empty while the strobe lamp is off */
  flashes: readonly number[];
  /** the sound of string and fork together, 0 to 1 */
  loud: number;
}

export interface Meter {
  /** in Hz, or null when nothing sounds */
  string: number | null;
  fork: boolean;
  /** beats each second, when both sound and the beats are slow enough to hear */
  beats: number | null;
  /** flashes each second, or 0 when the lamp is off */
  strobe: number;
}

export interface StringRig {
  root: THREE.Object3D;
  /** the fixed bridge, the height of the string, and its distance towards the visitor */
  string: { x: number; y: number; z: number };
  dial: { x: number; y: number; z: number };
  grips: { string: THREE.Object3D; bridge: THREE.Object3D; hanger: THREE.Object3D; spares: THREE.Object3D; coil: THREE.Object3D; fork: THREE.Object3D; dial: THREE.Object3D };
  /** where a disc is on the hanger, and where it waits: its middle, for the disc counted from 0 */
  onHanger(k: number): [number, number, number];
  waiting(k: number): [number, number, number];
  coilHome: [number, number, number];
  /** place the bridge, the dial (turned by `angle`) and the coil of the other string */
  setParts(length: number, angle: number, spare: Which, coil: readonly [number, number, number]): void;
  setDisc(k: number, at: readonly [number, number, number]): void;
  set(look: StringLook): void;
  meter(m: Meter): void;
}

const TOP = 0.9;
const X0 = -0.98;
const Y = 1.13;
const PULLEY = { x: -0.03, r: 0.035 };
const HANG_X = PULLEY.x + PULLEY.r;
const DISC = { r: 0.055, h: 0.036 };
const HANGER_FOOT = 0.79;
const DIAL = { x: 0.92, y: 0.975, z: 0.062 };
const SCREEN = { x: 0.92, y: 1.13, z: 0.056, w: 0.27, h: 0.17 };
const COIL: [number, number, number] = [-0.62, TOP + 0.012, 0.2];
const PX = 512;
const PY = Math.round((PX * SCREEN.h) / SCREEN.w);
const STEEL = new THREE.Color(0xe9eef4);
const GOLD = new THREE.Color(0xffe9b8);
const LAMP = new THREE.Color(0xdfeaff);
const LOUD = new THREE.Color(0x35d0ff);

export function build(kit: ExhibitKit): Exhibit<StringRig> {
  const object = new THREE.Group();

  /* ---- the bench: a slab with a notch for the hanger, and a dark board behind ---- */
  const wood = 0x7a5a3c;
  kit.timber.box(2.36, 0.05, 0.24, 0, TOP - 0.025, -0.24, wood);
  kit.timber.box(1.09, 0.05, 0.46, -0.635, TOP - 0.025, 0.11, wood);
  kit.timber.box(1.0, 0.05, 0.46, 0.68, TOP - 0.025, 0.11, wood);
  kit.stone.box(0.98, TOP - 0.05, 0.56, -0.635, (TOP - 0.05) / 2, 0, 0x3b3e46);
  kit.stone.box(0.9, TOP - 0.05, 0.56, 0.68, (TOP - 0.05) / 2, 0, 0x3b3e46);
  kit.stone.box(0.5, TOP - 0.05, 0.1, 0.05, (TOP - 0.05) / 2, -0.24, 0x3b3e46);
  kit.colliders.push(boxCollider(0, 0.75, 0, 2.45, 1.5, 0.78));
  kit.paint.box(1.32, 0.46, 0.03, -0.46, TOP + 0.23, -0.3, 0x16181e);
  // the strobe lamp along the top of the board
  kit.steel.box(1.0, 0.035, 0.07, -0.55, TOP + 0.445, -0.255, 0x8b929b);
  kit.plates.add(0.94, 0.02, [-0.55, TOP + 0.422, -0.215], (c, w, h) => {
    c.fillStyle = '#dfe8f5';
    c.fillRect(0, 0, w, h);
  });

  /* ---- the wooden box, the fixed bridge, the ruler and the pulley ---- */
  kit.timber.box(1.0, 0.15, 0.13, -0.56, TOP + 0.08, 0, 0xb07a45);
  kit.timber.box(1.02, 0.012, 0.15, -0.56, TOP + 0.158, 0, 0x8d5f33);
  for (const x of [-0.8, -0.32]) kit.paint.add(place(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 20), x, TOP + 0.085, 0.066, Math.PI / 2, 0, 0), 0x2b1d10);
  const bridge = (): THREE.BufferGeometry => {
    const g = new THREE.CylinderGeometry(0.004, 0.022, Y - TOP - 0.164, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(0.72, 1, 3.2);
    return g;
  };
  kit.timber.add(place(bridge(), X0, (Y + TOP + 0.164) / 2 - 0.002, 0), 0x2e2016);
  kit.steel.cyl(0.006, 0.006, 0.05, X0 - 0.055, TOP + 0.16, 0, 0xc9d0d8, 8);
  kit.plates.add(0.86, 0.05, [X0 + 0.4, TOP + 0.181, 0.066], (c, w, h) => {
    c.fillStyle = '#f4e9c8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1a1a1a';
    c.font = `700 ${h * 0.5}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const k = w / 0.86;
    for (let mm = 0; mm <= 800; mm += 10) {
      const x = (0.03 + mm / 1000) * k;
      const big = mm % 100 === 0;
      c.fillRect(x - (big ? 1.5 : 0.6), 0, big ? 3 : 1.2, h * (big ? 0.34 : mm % 50 === 0 ? 0.26 : 0.16));
      if (big) c.fillText(mm === 0 ? '0' : mm === 800 ? '80 cm' : String(mm / 10), x - (mm === 800 ? h * 0.35 : 0), h * 0.68);
    }
  }, { rx: -0.45, px: 1100 });
  kit.steel.box(0.012, 0.07, 0.05, PULLEY.x - 0.005, TOP + 0.13, 0, 0x59616b);
  kit.steel.add(place(new THREE.CylinderGeometry(PULLEY.r, PULLEY.r, 0.014, 24), PULLEY.x, Y - PULLEY.r, 0, Math.PI / 2, 0, 0), 0xc9d0d8);
  kit.steel.add(place(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 10), PULLEY.x, Y - PULLEY.r, 0, Math.PI / 2, 0, 0), 0x3a404b);

  /* ---- the tuning fork on its box ---- */
  const FX = 0.6;
  kit.timber.box(0.17, 0.07, 0.1, FX, TOP + 0.04, 0.05, 0xb07a45);
  kit.paint.box(0.004, 0.05, 0.08, FX - 0.086, TOP + 0.04, 0.05, 0x2b1d10);
  kit.steel.cyl(0.006, 0.006, 0.045, FX, TOP + 0.07, 0.05, 0xc9d0d8, 10);
  kit.steel.add(place(new THREE.TorusGeometry(0.015, 0.005, 8, 14, Math.PI), FX, TOP + 0.13, 0.05, Math.PI, 0, 0), 0xc9d0d8);
  for (const s of [-1, 1]) kit.steel.box(0.009, 0.15, 0.011, FX + s * 0.015, TOP + 0.205, 0.05, 0xdfe5ec);

  /* ---- the panel with the meter and the strobe's knob, and the printed words ---- */
  kit.paint.box(0.32, 0.33, 0.1, SCREEN.x, TOP + 0.165, 0, 0x2a2f38);
  kit.steel.box(0.33, 0.012, 0.11, SCREEN.x, TOP + 0.336, 0, 0x8b929b);
  kit.plates.add(0.11, 0.036, [SCREEN.x - 0.095, DIAL.y, 0.0515], label('Strobe', '', { dark: '#2a2f38', font: BODY }), { px: 900 });
  const cap = (text: string, w: number, x: number, z: number): void => {
    kit.plates.add(w, 0.042, [x, TOP + 0.002, z], label(text, '', { dark: '#5e4329', ink: '#fff6e4', font: BODY }), { rx: -Math.PI / 2, px: 700 });
  };
  cap('Discs, 2.0 kg each', 0.3, 0.33, 0.27);
  cap('Tuning fork, 320 Hz', 0.32, 0.67, 0.27);
  cap('The other string', 0.27, COIL[0], 0.29);
  kit.plates.add(1.7, 0.3, [0, 0.46, 0.284], label('String', 'Tighter, thicker, shorter: what happens to the note?', { font: FONT, body: BODY }), { px: 240 });

  /* ---- the solid parts that move ---- */
  const coil = (tube: number, turns: number): THREE.BufferGeometry[] =>
    Array.from({ length: turns }, (_, i) => tint(place(new THREE.TorusGeometry(0.052 - i * tube * 0.6, tube, 6, 28), 0, i * tube * 1.6, 0, Math.PI / 2, 0, 0), 0xd5dbe2));
  const movers = new Movers(
    [
      // 0: the sliding bridge with a yellow knob in front
      [box(0.03, 0.012, 0.16, 0, 0.004, 0, 0x565c66), tint(place(bridge(), 0, (Y - TOP - 0.164) / 2 - 0.002, 0), 0x2e2016), rod(0.016, 0.03, 0, 0.012, 0.098, 0xe2a51f, Math.PI / 2, 0), ball(0.019, 0, 0.012, 0.114, 0xe2a51f)],
      // 1 to 4: the discs, each with the slot that lets it slide on to the hanger
      ...Array.from({ length: BENCH.discs }, () => [rod(DISC.r, DISC.h - 0.003, 0, 0, 0, 0x4a525d, 0, 0, 24), rod(DISC.r * 0.72, DISC.h - 0.001, 0, 0, 0, 0x68717d, 0, 0, 24), box(0.007, DISC.h, DISC.r, 0, 0.0008, DISC.r / 2, 0x15171c)]),
      // 5 and 6: a coil of the thin string and of the thick one
      coil(0.0032, 3),
      coil(0.0068, 3),
      // 7: the strobe's knob
      [rod(0.036, 0.024, 0, 0, 0.012, 0xe2a51f, Math.PI / 2, 0, 24), box(0.007, 0.03, 0.004, 0, 0.018, 0.025, 0x23262d)],
      // 8: the hanger, always there
      [rod(0.004, 0.27, HANG_X, HANGER_FOOT + 0.135, 0, 0xc9d0d8, 0, 0, 8), rod(0.04, 0.008, HANG_X, HANGER_FOOT, 0, 0xc9d0d8, 0, 0, 20)],
    ],
    { at: [0, 1.05, 0], radius: 1.4 },
  );
  object.add(movers.mesh);

  /* ---- the string, its loop and its flashes ---- */
  const strips = new Strips(900, { at: [-0.4, 1.1, 0], radius: 1.5 }, 5);
  object.add(strips.mesh);

  /* ---- the meter's screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = PX;
  canvas.height = PY;
  const c2d = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const screenGeo = new THREE.PlaneGeometry(SCREEN.w, SCREEN.h);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  object.add(screen);

  const grips = new Grips(object);
  const gString = grips.add(0.7, 0.09, 0.05, X0 + 0.4, Y, 0);
  const gBridge = grips.add(0.06, 0.1, 0.08, 0, TOP + 0.18, 0.1);
  const gHanger = grips.add(0.15, 0.26, 0.15, HANG_X, HANGER_FOOT + 0.1, 0);
  const gSpares = grips.add(0.16, 0.16, 0.16, 0.33, TOP + 0.07, 0.12);
  const gCoil = grips.add(0.15, 0.06, 0.15, ...COIL);
  const gFork = grips.add(0.1, 0.26, 0.1, FX, TOP + 0.16, 0.05);
  const gDial = grips.add(0.1, 0.1, 0.06, DIAL.x, DIAL.y, DIAL.z + 0.01);

  let shownMeter = '';
  const rig: StringRig = {
    root: object,
    string: { x: X0, y: Y, z: 0 },
    dial: DIAL,
    grips: { string: gString, bridge: gBridge, hanger: gHanger, spares: gSpares, coil: gCoil, fork: gFork, dial: gDial },
    onHanger: (k) => [HANG_X, HANGER_FOOT + 0.006 + DISC.h * (k + 0.5), 0],
    waiting: (k) => [0.33, TOP + DISC.h * (BENCH.discs - k - 0.5) + 0.001, 0.12],
    coilHome: COIL,
    setParts(length, angle, spare, coilAt) {
      const x = X0 + length;
      movers.set(0, { x, y: TOP + 0.164 });
      gBridge.position.x = x;
      gString.scale.x = Math.max(0.1, length - 0.05);
      gString.position.x = X0 + length / 2 - 0.01;
      movers.set(5, { x: coilAt[0], y: coilAt[1], z: coilAt[2], scale: spare === 'thin' ? 1 : 0 });
      movers.set(6, { x: coilAt[0], y: coilAt[1], z: coilAt[2], scale: spare === 'thick' ? 1 : 0 });
      gCoil.position.set(...(coilAt as [number, number, number]));
      movers.set(7, { x: DIAL.x, y: DIAL.y, z: DIAL.z - 0.01, rz: angle });
    },
    setDisc(k, at) {
      movers.set(1 + k, { x: at[0], y: at[1], z: at[2] });
    },
    set(look) {
      strips.begin();
      const thick = look.which === 'thick' ? 0.0062 : 0.0034;
      const ink = look.which === 'thick' ? GOLD : STEEL;
      const end = X0 + look.length;
      const line = (x0: number, y0: number, x1: number, y1: number, w: number, level: number, cover: number, colour = ink): void => {
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        const nx = (-(y1 - y0) / l) * (w / 2);
        const ny = ((x1 - x0) / l) * (w / 2);
        strips.quad([x0 + nx, y0 + ny, 0], [x0 - nx, y0 - ny, 0], [x1 - nx, y1 - ny, 0], [x1 + nx, y1 + ny, 0], colour, colour, level, cover);
      };
      // the parts that never sound: the tail behind the fixed bridge, the stretch to the pulley, and down to the hanger
      line(X0 - 0.055, TOP + 0.205, X0, Y, thick, 0.8, 1);
      line(end, Y, PULLEY.x, Y, thick, 0.8, 1);
      line(HANG_X, Y - PULLEY.r, HANG_X, HANGER_FOOT + 0.26, thick, 0.8, 1);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * (Math.PI / 2);
        const b = ((i + 1) / 4) * (Math.PI / 2);
        line(PULLEY.x + PULLEY.r * Math.sin(a), Y - PULLEY.r + PULLEY.r * Math.cos(a), PULLEY.x + PULLEY.r * Math.sin(b), Y - PULLEY.r + PULLEY.r * Math.cos(b), thick, 0.8, 1);
      }
      const N = 26;
      const loop = (k: number, w: number, level: number, cover: number): void => {
        for (let i = 0; i < N; i++) line(X0 + (look.length * i) / N, Y + k * Math.sin((Math.PI * i) / N), X0 + (look.length * (i + 1)) / N, Y + k * Math.sin((Math.PI * (i + 1)) / N), w, level, cover);
      };
      if (Math.abs(look.pull) > 0.0005) {
        const x = X0 + look.length * look.at;
        line(X0, Y, x, Y + look.pull, thick, 1, 1);
        line(x, Y + look.pull, end, Y, thick, 1, 1);
      } else if (look.swing < 0.0007) loop(0, thick, 1, 1);
      else if (look.flashes.length) {
        // each flash leaves a faint string; where many fall in the same place it looks solid
        const each = 0.3;
        for (const f of look.flashes) loop(look.swing * f, thick, each, each);
      } else {
        // too fast to follow: a blur, thicker towards the two ends of the swing, where the string is slowest
        for (let i = 0; i < N; i++) {
          const x0 = X0 + (look.length * i) / N;
          const x1 = X0 + (look.length * (i + 1)) / N;
          const h0 = look.swing * Math.sin((Math.PI * i) / N);
          const h1 = look.swing * Math.sin((Math.PI * (i + 1)) / N);
          strips.quad([x0, Y - h0, 0], [x0, Y + h0, 0], [x1, Y + h1, 0], [x1, Y - h1, 0], ink, ink, 0.2, 0.2);
        }
        loop(look.swing, thick * 0.8, 0.5, 0.5);
        loop(-look.swing, thick * 0.8, 0.5, 0.5);
      }
      if (look.flashes.length) strips.quad([X0 - 0.03, TOP + 0.429, -0.21], [X0 - 0.03, TOP + 0.415, -0.21], [-0.09, TOP + 0.415, -0.21], [-0.09, TOP + 0.429, -0.21], LAMP, LAMP, 1.4, 0.2);
      // how loud the two are together: a bar along the foot of the meter's screen
      if (look.loud > 0.01) {
        const x0 = SCREEN.x - SCREEN.w / 2 + 0.014;
        const x1 = x0 + (SCREEN.w - 0.028) * Math.min(1, look.loud);
        const y0 = SCREEN.y - SCREEN.h / 2 + 0.014;
        strips.quad([x0, y0, SCREEN.z + 0.002], [x0, y0 + 0.02, SCREEN.z + 0.002], [x1, y0 + 0.02, SCREEN.z + 0.002], [x1, y0, SCREEN.z + 0.002], LOUD, LOUD, 0.9, 1);
      }
      strips.end();
    },
    meter(m) {
      const rows: [string, string, string][] = [
        ['String', m.string === null ? 'quiet' : `${m.string.toFixed(1)} Hz`, '#ffffff'],
        ['Fork', m.fork ? '320.0 Hz' : 'quiet', '#ffffff'],
        ['Beats', m.beats === null ? 'none to hear' : m.beats < 0.05 ? 'none: in tune' : `${m.beats.toFixed(1)} each second`, '#ffd86b'],
        ['Strobe', m.strobe ? `${m.strobe.toFixed(1)} Hz` : 'off', '#a9d8ff'],
      ];
      const key = rows.map((r) => r[1]).join('|');
      if (key === shownMeter) return;
      shownMeter = key;
      c2d.fillStyle = '#0b1420';
      c2d.fillRect(0, 0, PX, PY);
      c2d.textBaseline = 'middle';
      rows.forEach(([name, value, ink], i) => {
        const y = PY * (0.12 + i * 0.185);
        c2d.textAlign = 'left';
        c2d.fillStyle = '#9fb0c4';
        c2d.font = `600 ${PY * 0.115}px ${BODY}`;
        c2d.fillText(name, PX * 0.05, y);
        c2d.textAlign = 'right';
        c2d.fillStyle = ink;
        c2d.font = `700 ${PY * 0.14}px ${BODY}`;
        c2d.fillText(value, PX * 0.95, y, PX * 0.68);
      });
      c2d.fillStyle = '#1b2a3c';
      c2d.fillRect((PX * 0.014) / SCREEN.w, PY * (1 - 0.034 / SCREEN.h), PX * (1 - 0.028 / SCREEN.w), (PY * 0.02) / SCREEN.h);
      tex.needsUpdate = true;
    },
  };
  movers.set(8, {});
  rig.setParts(BENCH.longest, 0, 'thick', COIL);
  rig.setDisc(0, rig.onHanger(0));
  for (let k = 1; k < BENCH.discs; k++) rig.setDisc(k, rig.waiting(k));
  rig.set({ which: 'thin', length: BENCH.longest, pull: 0, at: 0.5, swing: 0, flashes: [], loud: 0 });
  rig.meter({ string: null, fork: false, beats: null, strobe: 0 });

  return {
    object,
    rig,
    shot: { position: [0, 1.95, 2.5], target: [0, 1.06, 0], fov: 34 },
    dispose() {
      movers.dispose();
      strips.dispose();
      grips.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      tex.dispose();
    },
  };
}
