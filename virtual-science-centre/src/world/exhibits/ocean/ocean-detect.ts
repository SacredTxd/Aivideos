// The sonar detection console: a sloping desk at the platform's west rail with a round screen in a brass compass ring.
// The brass wheel on the right turns the sonar head, which hangs in the water from a pole over the rail; the blue wheel
// on the left sets the range ring; the round key pings, and three lit keys along the front edge log what was found.
// The screen, the two small windows and the faces of the log keys are painted on one canvas, so that they are one texture.
// Built around its own origin: the visitor stands on the +z side and looks out over the sea, at -z. The console stands
// so that -z is west: the top of the compass ring is 270°, and what lies ahead is at the top of the screen.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import { breakLines, fitText } from '../../../core/lettering';
import type { Exhibit } from '../../../core/types';
import { DETECT, type ContactId } from '../../../stations/data/ocean/ocean-detect';
import { IDS, bearingText, timeText, type Echo, type Logged } from '../../../stations/sims/ocean/ocean-detect.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { DECK, SEA } from '../../ocean/layout';

/** What the screen, the windows and the log keys show. */
export interface DetectView {
  /** degrees; metres */
  head: number;
  ring: number;
  pings: number;
  /** how far out the pulse has got, as echoes arrive, in metres; negative when none is out */
  reach: number;
  echoes: readonly Echo[];
  last: Echo | null;
  log: readonly Logged[];
  /** seconds, for the flicker of a shoal's echo */
  clock: number;
}

export interface DetectRig {
  /** the wheel that turns the head, the wheel of the range ring and the ping key: what the hand takes hold of */
  headWheel: THREE.Object3D;
  ringWheel: THREE.Object3D;
  key: THREE.Object3D;
  /** the knob on each wheel, where the hint shows what to take hold of */
  headKnob: THREE.Object3D;
  ringKnob: THREE.Object3D;
  /** the three log keys together, and which of them is nearest to a point in world space */
  pad: THREE.Object3D;
  nearestKey(point: THREE.Vector3): ContactId;
  /** the middle of a wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(wheel: 'head' | 'ring', centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the console's sloping face: a point on it and the way it faces, in world space */
  face(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** turn a wheel; radians, anticlockwise seen from the front */
  setWheel(wheel: 'head' | 'ring', angle: number): void;
  /** point the sonar head, the arrow on its pole and the pointer on the compass ring; degrees from north */
  setHead(bearing: number): void;
  /** how far each key is pushed in, 0 to 1 */
  setKey(pushed: number): void;
  setLogKey(id: ContactId, pushed: number): void;
  /** the beam drawn on the sea: 0 not shown, 1 at its brightest */
  setBeam(level: number): void;
  draw(view: DetectView): void;
  setHighlight(on: boolean): void;
}

const NAVY = 0x17344f;
const DARK = 0x1d2530;
const BRASS = 0xc79a45;
const BLUE = 0x2f7fe0;
const RED = 0xd8442f;
const YELLOW = 0xf0b323;

/* ---- the sloping face: u runs to the right, v up the slope, out is away from it ---- */
const TILT = 0.66;
const MID = { y: 1.02, z: -0.36 };
const HALF = { u: 0.83, v: 0.57 };
const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);
const at = (u: number, v: number, out = 0): [number, number, number] => [u, MID.y + v * COS + out * SIN, MID.z - v * SIN + out * COS];
/** lay a geometry made facing +z on the face */
const onFace = <T extends THREE.BufferGeometry>(g: T, u: number, v: number, out = 0): T => place(g, ...at(u, v, out), -TILT);

/** the round screen and the brass ring round it */
const SCREEN = { u: 0, v: 0.1, r: 0.365, ring: 0.45 };
const WHEEL = { u: 0.64, v: 0.19, r: 0.135, out: 0.09 };
const WINDOW = { v: -0.065, w: 0.27, h: 0.09 };
const PING = { u: 0.64, v: -0.265, r: 0.08 };
const KEYS = { v: -0.465, w: 0.27, h: 0.115, gap: 0.3 };
/** where the pole stands, just outside the rail, and the vane on top of it */
const POLE = { z: -1.3, vane: 1.37 };

/** the canvas: the screen is the square on the left; the windows and the keys lie one above the other on the right */
const ART = { w: 768, h: 512, s: 512, x: 516, cw: 248, win: 84, key: 106 };
type Box = [x: number, y: number, w: number, h: number];
const RING_WINDOW: Box = [ART.x, 2, ART.cw, ART.win];
const HEAD_WINDOW: Box = [ART.x, 4 + ART.win, ART.cw, ART.win];
const keyBox = (i: number): Box => [ART.x, 8 + 2 * ART.win + i * (ART.key + 4), ART.cw, ART.key];
/** the part of the canvas that is always dark: the sides of the keys */
const PLAIN: Box = [2, 2, 6, 6];

/** Spread a flat geometry's own picture coordinates (0 to 1) over a box of the canvas. */
function onArt(g: THREE.BufferGeometry, [x, y, w, h]: Box, from = 0, count = g.attributes.uv.count): THREE.BufferGeometry {
  const uv = g.attributes.uv;
  for (let i = from; i < from + count; i++) uv.setXY(i, (x + uv.getX(i) * w) / ART.w, 1 - (y + (1 - uv.getY(i)) * h) / ART.h);
  return g;
}

const KEY_WORDS: Record<ContactId, string> = { wreck: 'WRECK', shoal: 'SHOAL', whale: 'WHALE' };
const NIGHT = '#06171f';
const LINE = 'rgba(96,190,205,0.55)';
const PALE = '#bfe6ee';
const GOLD = '#ffcf4a';

export function build(kit: ExhibitKit): Exhibit<DetectRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the desk, the brass ring, the pole over the rail ---- */
  // the desk's side view, drawn from its front (left) to its back (right), then pushed out to its width
  const [, topY, topZ] = at(0, HALF.v);
  const [, lipY, lipZ] = at(0, -HALF.v);
  const side = new THREE.Shape([
    [-lipZ + 0.1, 0],
    [-lipZ + 0.02, 0.1],
    [-lipZ, lipY - 0.05],
    [-lipZ, lipY],
    [-topZ, topY],
    [-topZ + 0.1, topY - 0.03],
    [-topZ + 0.1, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  const desk = new THREE.ExtrudeGeometry(side, { depth: HALF.u * 2, bevelEnabled: false });
  // the shape's x is the way back (-z) and its thickness runs along -x
  desk.rotateY(Math.PI / 2);
  desk.translate(-HALF.u, 0, 0);
  kit.paint.add(desk, NAVY);
  kit.steel.box(HALF.u * 2 - 0.1, 0.1, 0.6, 0, 0.05, -0.42, DARK);
  // brass strips along the edges of the face
  for (const s of [-1, 1]) kit.steel.add(onFace(new THREE.BoxGeometry(0.025, HALF.v * 2, 0.02), s * (HALF.u - 0.0125), 0, 0.01), BRASS);
  for (const s of [-1, 1]) kit.steel.add(onFace(new THREE.BoxGeometry(HALF.u * 2, 0.025, 0.02), 0, s * (HALF.v - 0.0125), 0.01), BRASS);
  kit.colliders.push(boxCollider(0, 0.75, -0.42, HALF.u * 2, 1.5, 0.84));

  // the compass ring: a brass band with a rounded lip on each side
  const band = new THREE.LatheGeometry([[SCREEN.r - 0.012, 0], [SCREEN.r - 0.006, 0.026], [SCREEN.r + 0.006, 0.026], [SCREEN.r + 0.012, 0.018], [SCREEN.ring - 0.012, 0.018], [SCREEN.ring - 0.006, 0.026], [SCREEN.ring + 0.002, 0.022], [SCREEN.ring + 0.006, 0]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 56);
  band.rotateX(Math.PI / 2);
  kit.steel.add(onFace(band, SCREEN.u, SCREEN.v), BRASS);
  // the frames of the two windows, the foot of each wheel, the collar of the ping key and the tray of the log keys
  for (const s of [-1, 1]) {
    kit.steel.add(onFace(new THREE.BoxGeometry(WINDOW.w + 0.03, WINDOW.h + 0.03, 0.016), s * WHEEL.u, WINDOW.v, 0.004), BRASS);
    kit.steel.add(onFace(new THREE.CylinderGeometry(0.03, 0.045, WHEEL.out, 14).rotateX(Math.PI / 2), s * WHEEL.u, WHEEL.v, WHEEL.out / 2), DARK);
  }
  kit.steel.add(onFace(new THREE.CylinderGeometry(PING.r + 0.022, PING.r + 0.03, 0.03, 28).rotateX(Math.PI / 2), PING.u, PING.v, 0.012), BRASS);
  kit.steel.add(onFace(new THREE.BoxGeometry(KEYS.gap * 2 + KEYS.w + 0.03, KEYS.h + 0.026, 0.012), 0, KEYS.v, 0.004), DARK);
  // the loudspeaker that plays the ping, opposite the key
  kit.steel.add(onFace(new THREE.CylinderGeometry(0.075, 0.08, 0.014, 24).rotateX(Math.PI / 2), -PING.u, PING.v, 0.006), DARK);

  // the pole: bracketed to the rail, down into the water, with the drive from the desk
  kit.steel.beam([0, 0.98, -0.8], [0, 0.98, POLE.z], 0.05, DARK);
  kit.paint.box(0.2, 0.2, 0.2, 0, 0.98, POLE.z, YELLOW);
  for (const y of [0.42, 0.98]) kit.steel.box(0.34, 0.06, 0.08, 0, y, POLE.z + 0.16, DARK);
  kit.steel.cyl(0.05, 0.05, 2.9, 0, SEA - DECK - 0.75, POLE.z, 0xaab2ba, 14);

  /* ---- printed plates ---- */
  const flat = { rx: -TILT, px: 640 };
  /** an engraved label: white letters on a dark plate, on one line or two */
  const label = (...lines: string[]) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#0c1f38';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = lines.length > 1 ? `700 ${h * 0.38}px ${BODY}` : `800 ${h * 0.68}px ${FONT}`;
    lines.forEach((t, i) => fitText(c, t, w / 2, h * ((i + 0.54) / lines.length), w * 0.92));
  };
  kit.plates.add(0.31, 0.066, at(-WHEEL.u, 0.44, 0.001), label('RANGE RING'), flat);
  kit.plates.add(0.31, 0.066, at(WHEEL.u, 0.44, 0.001), label('SONAR HEAD'), flat);
  kit.plates.add(0.2, 0.066, at(PING.u, PING.v - 0.15, 0.001), label('PING'), flat);
  kit.plates.add(0.31, 0.1, at(-PING.u, PING.v - 0.158, 0.001), label('Plays a ping', 'you can hear'), flat);
  // the loudspeaker's slots
  kit.plates.add(0.12, 0.12, at(-PING.u, PING.v, 0.0145), (c, w, h) => {
    c.fillStyle = '#8f9aa6';
    for (let i = -2; i <= 2; i++) {
      const half = Math.sqrt(1 - (i / 3) ** 2) * w * 0.42;
      c.fillRect(w / 2 - half, h / 2 + (i * h) / 6 - h * 0.025, half * 2, h * 0.05);
    }
  }, flat);
  // the compass ring's scale: every 10°, with figures every 30°. West is at the top.
  const across = SCREEN.ring * 2;
  kit.plates.add(across, across, at(SCREEN.u, SCREEN.v, 0.0192), (c, w, h) => {
    const m = w / across;
    c.fillStyle = '#d9b566';
    c.beginPath();
    c.arc(w / 2, h / 2, (SCREEN.ring - 0.006) * m, 0, Math.PI * 2);
    c.arc(w / 2, h / 2, (SCREEN.r + 0.006) * m, 0, Math.PI * 2, true);
    c.fill();
    c.fillStyle = '#1a1206';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let b = 0; b < 360; b += 10) {
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate(((b - 270) * Math.PI) / 180);
      if (b % 30) c.fillRect(-1.5, -(SCREEN.ring - 0.03) * m, 3, 0.028 * m);
      else {
        const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[b];
        c.font = `800 ${(name ? 0.041 : 0.048) * m}px ${FONT}`;
        c.fillText(name ? `${name} ${String(b).padStart(3, '0')}` : String(b).padStart(3, '0'), 0, -((SCREEN.r + SCREEN.ring) / 2) * m);
      }
      c.restore();
    }
  }, flat);
  // the name board on the front of the desk
  kit.plates.add(1.3, 0.28, [0, 0.25, lipZ + 0.012], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.34}px ${FONT}`;
    fitText(c, 'Sonar detection', w / 2, h * 0.31, w * 0.92);
    c.font = `600 ${h * 0.155}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    breakLines(c, 'Which way, how far, and what might it be?', w * 0.92).forEach((t, i) => c.fillText(t, w / 2, h * (0.72 + i * 0.18)));
  });

  /* ---- the canvas ---- */
  const canvas = document.createElement('canvas');
  canvas.width = ART.w;
  canvas.height = ART.h;
  const g = canvas.getContext('2d')!;
  const art = new THREE.CanvasTexture(canvas);
  art.colorSpace = THREE.SRGBColorSpace;
  art.anisotropy = 8;
  const artMat = new THREE.MeshBasicMaterial({ map: art, toneMapped: false });
  const flatGeo = merge([
    onFace(onArt(new THREE.CircleGeometry(SCREEN.r, 48), [0, 0, ART.s, ART.s]), SCREEN.u, SCREEN.v, 0.004),
    onFace(onArt(new THREE.PlaneGeometry(WINDOW.w, WINDOW.h), RING_WINDOW), -WHEEL.u, WINDOW.v, 0.0135),
    onFace(onArt(new THREE.PlaneGeometry(WINDOW.w, WINDOW.h), HEAD_WINDOW), WHEEL.u, WINDOW.v, 0.0135),
  ]);
  const screen = new THREE.Mesh(flatGeo, artMat);
  object.add(screen);

  /* ---- the moving parts ---- */
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.55, emissive: 0x000000 });
  /** something that turns or slides on the sloping face, with its own +z away from the face */
  const onSlope = (o: THREE.Object3D, u: number, v: number, out: number) => {
    o.position.set(...at(u, v, out));
    o.rotation.x = -TILT;
    object.add(o);
    return o;
  };
  const wheelGeo = (rim: number, knob: number) => {
    const parts: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(WHEEL.r, 0.017, 10, 36), rim), tint(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 18).rotateX(Math.PI / 2), 0x59616b), tint(place(new THREE.CylinderGeometry(0.021, 0.025, 0.07, 14).rotateX(Math.PI / 2), 0, WHEEL.r, 0.045), knob)];
    for (let i = 0; i < 4; i++) parts.push(tint(place(new THREE.BoxGeometry(0.018, WHEEL.r, 0.012), 0, WHEEL.r / 2, 0).rotateZ((i * Math.PI) / 2), rim));
    return merge(parts);
  };
  const headGeo = wheelGeo(0xd9ab52, RED);
  const ringGeo = wheelGeo(BLUE, 0xf4f1e8);
  const wheels = { head: new THREE.Mesh(headGeo, metal), ring: new THREE.Mesh(ringGeo, metal) };
  onSlope(wheels.head, WHEEL.u, WHEEL.v, WHEEL.out);
  onSlope(wheels.ring, -WHEEL.u, WHEEL.v, WHEEL.out);

  // unseen markers round the knobs, for the hint rings
  const knobGeo = new THREE.SphereGeometry(0.045, 6, 4);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const knob = (wheel: THREE.Object3D) => {
    const k = new THREE.Mesh(knobGeo, unseen);
    k.position.set(0, WHEEL.r, 0.045);
    wheel.add(k);
    return k;
  };
  const knobs = { head: knob(wheels.head), ring: knob(wheels.ring) };

  const pingGeo = merge([tint(new THREE.CylinderGeometry(PING.r - 0.012, PING.r, 0.05, 28).rotateX(Math.PI / 2), RED), tint(place(new THREE.TorusGeometry(PING.r * 0.55, 0.006, 8, 24), 0, 0, 0.025), 0xf4f1e8)]);
  const ping = new THREE.Mesh(pingGeo, metal);
  onSlope(ping, PING.u, PING.v, 0.04);

  // the pointer on the compass ring: its tip stands on the figures' inner edge
  const pointerGeo = merge([tint(place(new THREE.ConeGeometry(0.022, 0.07, 3), 0, SCREEN.r - 0.02, 0.03, 0, 0, 0, [1, 1, 0.35]), RED)]);
  const pointer = new THREE.Mesh(pointerGeo, metal);
  onSlope(pointer, SCREEN.u, SCREEN.v, 0);

  const pad = new THREE.Group();
  onSlope(pad, 0, KEYS.v, 0);
  const logKeys = IDS.map((_, i) => {
    const geo = new THREE.BoxGeometry(KEYS.w, KEYS.h, 0.03);
    // a box's faces come in the order +x -x +y -y +z -z, four corners each: the words go on the one towards the student
    onArt(geo, PLAIN, 0, 16);
    onArt(geo, keyBox(i), 16, 4);
    onArt(geo, PLAIN, 20, 4);
    const key = new THREE.Mesh(geo, artMat);
    key.position.set((i - 1) * KEYS.gap, 0, 0.026);
    pad.add(key);
    return key;
  });

  // the arrow on top of the pole turns with the head in the water below it; at rest it points to -z, which is west
  const vaneGeo = merge([
    tint(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 12).translate(0, -0.18, 0), 0xd9ab52),
    tint(place(new THREE.BoxGeometry(0.035, 0.035, 0.5), 0, 0, -0.02), 0xd9ab52),
    tint(place(new THREE.ConeGeometry(0.08, 0.2, 14), 0, 0, -0.34, -Math.PI / 2), RED),
    tint(place(new THREE.BoxGeometry(0.02, 0.15, 0.16), 0, 0, 0.24), RED),
  ]);
  const vane = new THREE.Mesh(vaneGeo, metal);
  vane.position.set(0, POLE.vane, POLE.z);
  vane.castShadow = true;
  object.add(vane);

  // the beam, drawn as a glow on the sea in the direction of the head; it fades out with distance
  const REACH = 34;
  const half = (DETECT.halfBeam * Math.PI) / 180;
  const beamPos: number[] = [];
  const beamCol: number[] = [];
  const BANDS = 8;
  const FANS = 4;
  const corner = (i: number, j: number) => {
    const r = 0.5 + (REACH * i) / BANDS;
    const a = ((j / FANS) * 2 - 1) * half;
    beamPos.push(Math.sin(a) * r, 0, -Math.cos(a) * r);
    const glow = (1 - i / BANDS) ** 1.5 * (1 - Math.abs((j / FANS) * 2 - 1) * 0.6);
    beamCol.push(0.35 * glow, 1.0 * glow, 0.95 * glow);
  };
  for (let i = 0; i < BANDS; i++)
    for (let j = 0; j < FANS; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) corner(i + a, j + b);
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPos, 3));
  beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(beamCol, 3));
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0, SEA - DECK + 0.12, POLE.z);
  beam.visible = false;
  object.add(beam);

  /* ---- drawing the screen ---- */
  const C = ART.s / 2;
  const R = C - 2;
  const px = R / DETECT.farthest;
  /** a bearing as an angle on the canvas: west is up, north to the right */
  const angle = (bearing: number) => ((bearing - 270 - 90) * Math.PI) / 180;
  const spot = (bearing: number, range: number): [number, number] => [C + Math.cos(angle(bearing)) * range * px, C + Math.sin(angle(bearing)) * range * px];
  const arc = (range: number, from: number, to: number) => {
    g.beginPath();
    g.arc(C, C, Math.max(0, range * px), angle(from), angle(to));
    g.stroke();
  };
  /** an echo on the screen: at the bearing the head had and the range its time stands for */
  const blip = (e: Echo, now: boolean, clock: number) => {
    const bright = now ? e.level : 0.3;
    if (e.id === 'shoal') {
      // many weak specks that come and go
      for (let i = 0; i < 34; i++) {
        const a = Math.sin(i * 12.9898) * 43758.5453;
        const b = Math.sin(i * 78.233) * 12543.123;
        const [x, y] = spot(e.bearing + ((a - Math.floor(a)) * 2 - 1) * DETECT.halfBeam, e.range + ((b - Math.floor(b)) * 2 - 1) * 48);
        const flicker = now ? 0.35 + 0.65 * Math.abs(Math.sin(clock * (3 + (i % 5)) + i)) : 0.8;
        g.fillStyle = `rgba(255,226,150,${(bright * 0.8 * flicker).toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, 3.8, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    const strong = e.id === 'wreck';
    g.lineCap = 'round';
    g.strokeStyle = strong ? `rgba(255,246,214,${bright.toFixed(3)})` : `rgba(255,214,120,${(bright * 0.85).toFixed(3)})`;
    g.lineWidth = strong ? 15 : 11;
    const wide = strong ? DETECT.halfBeam - 1 : 2.4;
    arc(e.range, e.bearing - wide, e.bearing + wide);
    g.lineCap = 'butt';
  };
  const tagged = (text: string, x: number, y: number, align: CanvasTextAlign, colour: string) => {
    g.textAlign = align;
    g.font = `800 21px ${FONT}`;
    const w = g.measureText(text).width;
    const left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    g.fillStyle = 'rgba(6,23,31,0.82)';
    g.fillRect(left - 5, y - 13, w + 10, 26);
    g.fillStyle = colour;
    g.fillText(text, x, y + 1);
  };
  const windowText = ([x, y, w, h]: Box, text: string, colour: string) => {
    g.fillStyle = NIGHT;
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = colour;
    g.textAlign = 'center';
    g.font = `800 60px ${FONT}`;
    fitText(g, text, x + w / 2, y + h * 0.54, w - 16);
  };
  const draw = (v: DetectView) => {
    const { from, to } = DETECT.head;
    g.textBaseline = 'middle';
    g.fillStyle = NIGHT;
    g.fillRect(0, 0, ART.s + 2, ART.s);
    // the part of the sea the head can look at
    g.fillStyle = '#0a2a35';
    g.beginPath();
    g.moveTo(C, C);
    g.arc(C, C, R, angle(from - DETECT.halfBeam), angle(to + DETECT.halfBeam));
    g.fill();
    // where the head points now
    const glow = g.createRadialGradient(C, C, 0, C, C, R);
    glow.addColorStop(0, 'rgba(70,225,235,0.5)');
    glow.addColorStop(1, 'rgba(70,225,235,0.2)');
    g.fillStyle = glow;
    g.beginPath();
    g.moveTo(C, C);
    g.arc(C, C, R, angle(v.head - DETECT.halfBeam), angle(v.head + DETECT.halfBeam));
    g.fill();
    // the rings are marked in seconds: the working is the student's
    g.lineWidth = 2;
    for (const t of [0.5, 1, 1.5]) {
      const r = (t * DETECT.speed) / 2;
      g.strokeStyle = LINE;
      arc(r, from - DETECT.halfBeam, to + DETECT.halfBeam);
      const [x, y] = spot(from - 17, r - 180);
      g.fillStyle = PALE;
      g.textAlign = 'center';
      g.font = `700 25px ${BODY}`;
      g.fillText(`${t.toFixed(1)} s`, x, y);
    }
    // echoes: the old ones dim, the latest on top
    for (const e of v.echoes) if (e !== v.last) blip(e, false, v.clock);
    if (v.last) blip(v.last, true, v.clock);
    // the range ring
    if (v.ring > 0) {
      g.strokeStyle = GOLD;
      g.lineWidth = 2.5;
      g.setLineDash([9, 6]);
      arc(v.ring, from - DETECT.halfBeam, to + DETECT.halfBeam);
      g.setLineDash([]);
    }
    // the trace runs outwards as the console listens
    if (v.reach >= 0) {
      g.strokeStyle = 'rgba(190,255,255,0.95)';
      g.lineWidth = 5;
      arc(Math.min(v.reach, DETECT.farthest), v.head - DETECT.halfBeam, v.head + DETECT.halfBeam);
    }
    for (const l of v.log) {
      const [x, y] = spot(l.bearing, l.range);
      if (l.id === 'shoal') tagged(KEY_WORDS[l.id], x + 4, y + 36, 'left', GOLD);
      else tagged(KEY_WORDS[l.id], x, y + 32, 'center', GOLD);
    }
    // the middle: where the student stands
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(C, C, 6, 0, Math.PI * 2);
    g.fill();
    /* the figures, in the half of the screen that looks at the shore */
    g.textAlign = 'center';
    g.fillStyle = PALE;
    g.font = `700 24px ${BODY}`;
    g.fillText('Echo time', C, C + 62);
    g.fillStyle = v.last ? '#ffffff' : v.reach >= 0 ? PALE : '#7fa3ad';
    g.font = `800 ${v.last ? 66 : 38}px ${FONT}`;
    g.fillText(v.last ? timeText(v.last.time) : v.reach >= 0 ? 'listening' : v.pings ? 'no echo' : 'ping first', C, C + 113);
    g.fillStyle = PALE;
    g.font = `700 24px ${BODY}`;
    if (v.pings) g.fillText(`Ping ${v.pings}`, C, C + 168);
    g.font = `600 20px ${BODY}`;
    g.fillText('one ping a minute', C, C + 196);
    /* the windows and the keys */
    windowText(RING_WINDOW, `${v.ring} m`, GOLD);
    windowText(HEAD_WINDOW, bearingText(v.head), '#8ff0f5');
    IDS.forEach((id, i) => {
      const [x, y, w, h] = keyBox(i);
      const done = v.log.some((l) => l.id === id);
      g.fillStyle = done ? '#1f7a4d' : '#e9dfc6';
      g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle = done ? '#ffffff' : '#14213a';
      g.font = `800 52px ${FONT}`;
      if (done) {
        fitText(g, KEY_WORDS[id], x + w / 2 - 20, y + h * 0.54, w - 70);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(x + w - 46, y + h * 0.52);
        g.lineTo(x + w - 34, y + h * 0.66);
        g.lineTo(x + w - 14, y + h * 0.34);
        g.stroke();
      } else fitText(g, KEY_WORDS[id], x + w / 2, y + h * 0.54, w - 16);
    });
    art.needsUpdate = true;
  };
  draw({ head: DETECT.head.start, ring: 0, pings: 0, reach: -1, echoes: [], last: null, log: [], clock: 0 });

  const _p = new THREE.Vector3();
  const slope = new THREE.Object3D();
  onSlope(slope, 0, KEYS.v, 0.04);
  const rig: DetectRig = {
    headWheel: wheels.head,
    ringWheel: wheels.ring,
    key: ping,
    headKnob: knobs.head,
    ringKnob: knobs.ring,
    pad,
    nearestKey(point) {
      pad.updateWorldMatrix(true, false);
      const i = Math.round(pad.worldToLocal(_p.copy(point)).x / KEYS.gap) + 1;
      return IDS[Math.min(IDS.length - 1, Math.max(0, i))];
    },
    axis(wheel, centre, axis, zero) {
      // the wheel itself turns, so its axis and zero are taken from the slope it stands on
      object.updateWorldMatrix(true, true);
      wheels[wheel].getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(slope.matrixWorld);
      zero.set(0, 1, 0).transformDirection(slope.matrixWorld);
    },
    face(point, normal) {
      object.updateWorldMatrix(true, true);
      slope.getWorldPosition(point);
      normal.set(0, 0, 1).transformDirection(slope.matrixWorld);
    },
    setWheel(wheel, turn) {
      wheels[wheel].rotation.z = turn;
    },
    setHead(bearing) {
      const a = ((bearing - DETECT.head.start) * Math.PI) / 180;
      pointer.rotation.z = -a;
      vane.rotation.y = -a;
      beam.rotation.y = -a;
    },
    setKey(pushed) {
      ping.position.set(...at(PING.u, PING.v, 0.04 - pushed * 0.016));
    },
    setLogKey(id, pushed) {
      logKeys[IDS.indexOf(id)].position.z = 0.026 - pushed * 0.012;
    },
    setBeam(level) {
      beam.visible = level > 0.01;
      beamMat.opacity = level;
    },
    draw,
    setHighlight(on) {
      metal.emissive.setHex(on ? 0x1c1500 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0, 2.5, 2.05], target: [0, 1.12, -0.42], fov: 45 },
    dispose() {
      for (const x of [flatGeo, headGeo, ringGeo, pingGeo, pointerGeo, vaneGeo, beamGeo, knobGeo, ...logKeys.map((k) => k.geometry)]) x.dispose();
      for (const x of [metal, artMat, beamMat, unseen]) x.dispose();
      art.dispose();
    },
  };
}
