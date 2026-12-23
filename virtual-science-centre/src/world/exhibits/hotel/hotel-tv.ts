// The television of the lounge: a large set on a cabinet, a remote control with a phone that watches it, a strong lens
// that hangs beside the screen, and a box of three knobs wired to the set's red, green and blue lamps.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { FONT } from '../../campus/base/signs';
import { ANCHORS } from '../../hotel/layout';
import type { ExhibitKit } from '../../hall';
import { CARDS, FULL, LAMPS, PICTURE, css, light, type Mix, type Place } from '../../../stations/sims/hotel/hotel-tv.model';
import { frameShot, type Frame } from './kit/frames';
import { Resting, seenInTheLounge } from './kit/resting';

/** the glass of the screen: its middle, its size and its plane */
export const SCREEN = { x: -0.3, y: 1.44, w: 1.5, h: 0.844, z: -0.84 };
/** radius of the lens, and how far in front of the screen it is held */
export const LENS = { r: 0.17, ahead: 0.07 };
/** the knobs: where they are, and how far they turn each side of the top, in radians */
export const KNOB = { x: [0.74, 0.99, 1.24], y: 1.24, z: -0.8, r: 0.074, sweep: 2.36 };
const HOME = { x: -1.32, y: 1.5, z: -1.06 };
const WALL = -1.17;
const CABINET = { x0: -1.2, x1: 1.44, top: 0.74, front: -0.42 };
const CARD = { x: 0.13, y: 1.44, w: 0.36, h: 0.52 };
const HUES = [0xff2a1f, 0x18e03a, 0x2a55ff];
/** in the lens: how wide one pixel of the screen looks, and how many times it is enlarged */
const PIXEL = 0.085;
const TIMES = 11;

export const VIEWS: Record<'all' | 'remote' | 'screen' | 'knobs', Frame> = {
  all: { x: [-1.5, 1.45], y: [0.74, 1.9], z: SCREEN.z },
  remote: { x: [-1.0, -0.24], y: [0.68, 1.06], z: -0.6 },
  screen: { x: [-1.5, 0.5], y: [0.95, 1.9], z: SCREEN.z },
  knobs: { x: [-0.12, 1.42], y: [0.98, 1.88], z: SCREEN.z },
};

export interface TvRig {
  root: THREE.Group;
  begin(): void;
  end(): void;
  /** how bright the screen is, 0 for a set on standby */
  setPower(on: number): void;
  /** the television's own picture, or one flat colour mixed with the knobs */
  showPicture(): void;
  showMix(m: Mix): void;
  /** the lens over a point of the screen (metres from its middle), or null to hang it up; `eye` is the camera in the exhibit's space */
  setLens(at: { x: number; y: number } | null, eye: THREE.Vector3): void;
  /** what is painted at a point of the screen */
  placeAt(x: number, y: number): Place | null;
  setKnob(i: number, v: number): void;
  /** hang a card on the screen; `drop` 1 is in place, 0 above the picture */
  setCard(i: number | null, drop: number): void;
  /** the lamp at the front of the remote, as the phone's camera shows it, 0 to 1 */
  setFlash(on: boolean): void;
  grips: { remote: THREE.Object3D; lens: THREE.Object3D; knobs: THREE.Object3D[] };
}

/* ------------------------------------------------------------------ the television's picture: flat colours, like a poster */

const PW = 768;
const PH = 432;
function paintPicture(c: CanvasRenderingContext2D): void {
  const fill = (p: Place) => (c.fillStyle = css(PICTURE[p].mix));
  const disc = (x: number, y: number, r: number) => {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  fill('sky');
  c.fillRect(0, 0, PW, PH);
  fill('sun');
  disc(168, 122, 70);
  fill('cloud');
  for (const [x, y, r] of [[408, 112, 40], [456, 92, 52], [510, 108, 44], [470, 122, 38]]) disc(x, y, r);
  c.fillRect(384, 112, 160, 40);
  disc(388, 132, 20);
  disc(542, 131, 21);
  fill('sea');
  c.fillRect(0, 262, PW, PH);
  // the boat
  fill('hull');
  c.beginPath();
  c.moveTo(248, 282);
  c.lineTo(432, 282);
  c.quadraticCurveTo(412, 330, 380, 330);
  c.lineTo(290, 330);
  c.quadraticCurveTo(262, 330, 248, 282);
  c.fill();
  fill('sail');
  c.beginPath();
  c.moveTo(336, 152);
  c.lineTo(336, 272);
  c.lineTo(424, 272);
  c.quadraticCurveTo(410, 200, 336, 152);
  c.fill();
  c.beginPath();
  c.moveTo(326, 176);
  c.lineTo(326, 272);
  c.lineTo(264, 272);
  c.quadraticCurveTo(300, 236, 326, 176);
  c.fill();
  fill('sand');
  c.beginPath();
  c.moveTo(0, PH);
  c.lineTo(0, 396);
  c.quadraticCurveTo(260, 352, 470, 372);
  c.quadraticCurveTo(640, 336, PW, 306);
  c.lineTo(PW, PH);
  c.fill();
  // a palm tree
  fill('palm');
  c.beginPath();
  c.moveTo(640, 372);
  c.quadraticCurveTo(662, 250, 644, 156);
  c.lineTo(666, 150);
  c.quadraticCurveTo(690, 250, 676, 366);
  c.fill();
  for (const [dx, dy, bend] of [[-112, 22, -46], [-84, -44, -52], [-10, -88, -30], [74, -50, -46], [100, 26, -44], [-58, 74, -8], [58, 80, -6]]) {
    c.beginPath();
    c.moveTo(655, 152);
    c.quadraticCurveTo(655 + dx * 0.45, 152 + dy * 0.45 + bend, 655 + dx, 152 + dy);
    c.quadraticCurveTo(655 + dx * 0.5, 152 + dy * 0.45 + bend + 46, 655, 166);
    c.fill();
  }
}

/* ------------------------------------------------------------------ what the lens shows */

const LENS_VS = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** The screen enlarged: a grid of pixels, each three upright lamps, and each lamp as bright as the picture asks for. */
const LENS_FS = `
uniform sampler2D map; uniform vec2 at; uniform vec2 size; uniform float cell; uniform float pixel; uniform float on; uniform float radius;
varying vec2 vP;
void main(){
  vec2 g = at / cell + vP / pixel;
  vec2 f = fract(g);
  vec2 uv = (floor(g) + 0.5) * cell / size;
  vec3 c = texture2D(map, uv).rgb * on;
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float n = floor(f.x * 3.0);
  float u = fract(f.x * 3.0);
  vec2 soft = fwidth(vP / pixel) * vec2(3.0, 1.0);
  float bar = smoothstep(0.09, 0.09 + soft.x, u) * smoothstep(0.09, 0.09 + soft.x, 1.0 - u) * smoothstep(0.06, 0.06 + soft.y, f.y) * smoothstep(0.06, 0.06 + soft.y, 1.0 - f.y);
  vec3 lamp = n < 0.5 ? vec3(1.0, 0.03, 0.02) : n < 1.5 ? vec3(0.02, 0.9, 0.06) : vec3(0.03, 0.1, 1.0);
  float level = n < 0.5 ? c.r : n < 1.5 ? c.g : c.b;
  float d = length(vP) / radius;
  vec3 col = lamp * (0.03 + 1.1 * level) * bar * inside + vec3(0.006, 0.007, 0.01);
  col *= 1.0 - 0.45 * smoothstep(0.8, 1.0, d);
  col += vec3(0.05) * smoothstep(0.55, 0.9, d) * smoothstep(0.2, 1.0, dot(normalize(vP + 1e-5), vec2(-0.6, 0.8)));
  gl_FragColor = vec4(col, 1.0);
}`;

export function build(k: ExhibitKit): Exhibit<TvRig> {
  const root = new THREE.Group();
  const own: { dispose(): void }[] = [];
  still(k);

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = PW;
  canvas.height = PH;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  paintPicture(c);
  // where each colour is, on a coarse grid
  const small = document.createElement('canvas');
  small.width = 192;
  small.height = 108;
  const s2 = small.getContext('2d')!;
  s2.imageSmoothingEnabled = false;
  s2.drawImage(canvas, 0, 0, 192, 108);
  const pixels = s2.getImageData(0, 0, 192, 108).data;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const screenGeo = place(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), SCREEN.x, SCREEN.y, SCREEN.z + 0.004);
  const screenMat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  root.add(screen);
  own.push(map, screenGeo, screenMat);

  /* ---- the parts that are moved by hand ---- */
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
  own.push(mat);
  const part = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, mat);
    root.add(m);
    own.push(g);
    return m;
  };
  const R = LENS.r;
  const lens = part(
    merge([
      tint(new THREE.TorusGeometry(R + 0.008, 0.016, 10, 48).toNonIndexed(), 0xd2a245),
      tint(place(new THREE.CylinderGeometry(0.013, 0.015, 0.05, 12), 0, -R - 0.045, 0).toNonIndexed(), 0xd2a245),
      tint(place(new THREE.CylinderGeometry(0.021, 0.026, 0.2, 14), 0, -R - 0.165, 0).toNonIndexed(), 0x3b2433),
      tint(place(new THREE.SphereGeometry(0.026, 12, 8), 0, -R - 0.265, 0).toNonIndexed(), 0xd2a245),
    ]),
  );
  const knobs = KNOB.x.map((x, i) => {
    const m = part(
      merge([
        tint(place(new THREE.CylinderGeometry(KNOB.r * 0.92, KNOB.r, 0.045, 36).rotateX(Math.PI / 2), 0, 0, 0.022).toNonIndexed(), 0x2a2633),
        tint(place(new THREE.TorusGeometry(KNOB.r * 0.93, 0.007, 8, 36), 0, 0, 0.042).toNonIndexed(), HUES[i]),
        tint(place(roundedBox(0.014, KNOB.r * 0.8, 0.012, 0.004, 2), 0, KNOB.r * 0.5, 0.047).toNonIndexed(), 0xffffff),
        ...Array.from({ length: 12 }, (_, j) => tint(place(new THREE.BoxGeometry(0.01, 0.01, 0.036), Math.cos((j / 12) * TAU) * KNOB.r, Math.sin((j / 12) * TAU) * KNOB.r, 0.02, 0, 0, (j / 12) * TAU).toNonIndexed(), 0x3c3748)),
      ]),
    );
    m.position.set(x, KNOB.y, KNOB.z);
    return m;
  });
  const resting = new Resting(root, [lens, ...knobs], mat);

  /* ---- things that are there only while the station runs ---- */
  const busy = new THREE.Group();
  root.add(busy);
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const uniforms = { map: { value: map }, at: { value: new THREE.Vector2() }, size: { value: new THREE.Vector2(SCREEN.w, SCREEN.h) }, cell: { value: PIXEL / TIMES }, pixel: { value: PIXEL }, on: { value: 1 }, radius: { value: R } };
  const glassMat = new THREE.ShaderMaterial({ vertexShader: LENS_VS, fragmentShader: LENS_FS, uniforms });
  const glassGeo = new THREE.CircleGeometry(R, 48);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.z = 0.002;
  lens.add(glass);
  glass.visible = false;
  // the lamp over each knob
  const lampGeo = tint(new THREE.CircleGeometry(0.068, 32), 0xffffff);
  const lamps = new THREE.InstancedMesh(lampGeo, flat, 3);
  const m4 = new THREE.Matrix4();
  KNOB.x.forEach((x, i) => lamps.setMatrixAt(i, m4.makeTranslation(x, 1.62, KNOB.z + 0.009)));
  lamps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(9), 3);
  lamps.boundingSphere = new THREE.Sphere(new THREE.Vector3(KNOB.x[1], 1.62, KNOB.z), 0.5);
  busy.add(lamps);
  // the card, with the clip it hangs from
  const cardMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const cardGeo = new THREE.PlaneGeometry(CARD.w, CARD.h);
  const card = new THREE.Mesh(cardGeo, cardMat);
  const clipGeo = tint(place(roundedBox(0.09, 0.04, 0.02, 0.006, 2), 0, CARD.h / 2 + 0.008, 0.008).toNonIndexed(), 0xd2a245);
  card.add(new THREE.Mesh(clipGeo, flat));
  busy.add(card);
  // the phone's picture of the front of the remote
  const pc = document.createElement('canvas');
  pc.width = 320;
  pc.height = 176;
  const phoneMap = new THREE.CanvasTexture(pc);
  phoneMap.colorSpace = THREE.SRGBColorSpace;
  const phoneMat = new THREE.MeshBasicMaterial({ map: phoneMap, toneMapped: false });
  const phoneGeo = new THREE.PlaneGeometry(PHONE.w - 0.02, PHONE.h - 0.02);
  const phone = new THREE.Mesh(phoneGeo, phoneMat);
  phone.position.set(PHONE.x, PHONE.y + 0.002, PHONE.z + 0.0135);
  phone.rotation.x = -PHONE.lean;
  busy.add(phone);
  own.push(flat, glassMat, glassGeo, lampGeo, lamps, cardMat, cardGeo, clipGeo, phoneMap, phoneMat, phoneGeo);

  /* ---- boxes to take hold of ---- */
  const none = new THREE.MeshBasicMaterial({ visible: false });
  own.push(none);
  const grip = (w: number, h: number, d: number, to: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, none);
    m.position.set(x, y, z);
    to.add(m);
    own.push(g);
    return m;
  };
  const remoteGrip = grip(0.1, 0.07, 0.24, busy, REMOTE.x, REMOTE.y + 0.01, REMOTE.z);
  const lensGrip = grip(R * 1.9, R * 1.9, 0.03, lens, 0, 0, 0);
  const knobGrips = KNOB.x.map((x) => grip(KNOB.r * 2.1, KNOB.r * 2.1, 0.05, busy, x, KNOB.y, KNOB.z + 0.02));

  let flash = true;
  const setFlash = (on: boolean) => {
    if (on === flash) return;
    flash = on;
    paintPhone(pc.getContext('2d')!, on);
    phoneMap.needsUpdate = true;
  };
  setFlash(false);
  let shown = 'picture';
  const showPicture = () => {
    if (shown === 'picture') return;
    shown = 'picture';
    paintPicture(c);
    map.needsUpdate = true;
  };
  const colour = new THREE.Color();
  const levels: Mix = [-1, -1, -1];
  const setKnob = (i: number, v: number) => {
    knobs[i].rotation.z = -((v / FULL) * 2 - 1) * KNOB.sweep;
    const level = Math.round(v);
    if (levels[i] === level) return;
    levels[i] = level;
    colour.set(HUES[i]).multiplyScalar(0.05 + 1.05 * light(level));
    lamps.instanceColor!.setXYZ(i, colour.r, colour.g, colour.b);
    lamps.instanceColor!.needsUpdate = true;
  };
  const ray = new THREE.Vector3();
  const setLens: TvRig['setLens'] = (at, eye) => {
    glass.visible = at !== null && busy.visible;
    if (!at) {
      lens.position.set(HOME.x, HOME.y, HOME.z);
      return;
    }
    // the lens is a little in front of the screen, on the line from the eye to the spot it is held over
    ray.set(SCREEN.x + at.x, SCREEN.y + at.y, SCREEN.z);
    const t = LENS.ahead / Math.max(0.2, eye.z - SCREEN.z);
    lens.position.copy(ray).lerp(eye, t);
    uniforms.at.value.set(at.x + SCREEN.w / 2, at.y + SCREEN.h / 2);
  };
  const setPower = (on: number) => {
    screenMat.color.setScalar(0.012 + 0.988 * on);
    uniforms.on.value = on;
  };
  const setCard = (i: number | null, drop: number) => {
    card.visible = i !== null && drop > 0.01;
    if (i === null) return;
    cardMat.color.set(css(CARDS[i].mix));
    card.position.set(CARD.x, CARD.y + (1 - drop) * 0.5, SCREEN.z + 0.02);
  };

  const idle = () => {
    showPicture();
    setPower(1);
    setLens(null, ray);
    KNOB.x.forEach((_, i) => setKnob(i, 0));
    setFlash(false);
    busy.visible = false;
    resting.rest();
  };
  idle();
  const eyeOf = new THREE.Vector3();
  const A = ANCHORS['hotel-tv'];

  return {
    object: root,
    rig: {
      root,
      begin() {
        resting.wake();
        busy.visible = true;
        setCard(null, 0);
      },
      end: idle,
      setPower,
      showPicture,
      showMix(m) {
        const key = m.join();
        if (shown === key) return;
        shown = key;
        c.fillStyle = css(m);
        c.fillRect(0, 0, PW, PH);
        map.needsUpdate = true;
      },
      setLens,
      placeAt(x, y) {
        const u = Math.floor((x / SCREEN.w + 0.5) * 192);
        const v = Math.floor((0.5 - y / SCREEN.h) * 108);
        if (u < 0 || v < 0 || u >= 192 || v >= 108) return null;
        const j = (v * 192 + u) * 4;
        let best: Place = 'sky';
        let near = Infinity;
        for (const p of Object.keys(PICTURE) as Place[]) {
          const d = PICTURE[p].mix.reduce((a, q, i) => a + Math.abs((q / FULL) * 255 - pixels[j + i]), 0);
          if (d < near) [best, near] = [p, d];
        }
        return best;
      },
      setKnob,
      setCard,
      setFlash,
      grips: { remote: remoteGrip, lens: lensGrip, knobs: knobGrips },
    },
    shot: frameShot(VIEWS.all, 16 / 9),
    update(_dt, _t, view) {
      root.visible = busy.visible || seenInTheLounge(eyeOf.copy(view.camera.position), A.x, A.z);
    },
    dispose() {
      resting.wake();
      for (const o of own) o.dispose();
    },
  };
}

/* ------------------------------------------------------------------ what stands still */

const REMOTE = { x: -0.62, y: 0.785, z: -0.53 };
const PHONE = { x: -0.62, y: 0.905, z: -0.76, w: 0.29, h: 0.165, lean: 0.16 };

/** The phone's view of the remote from in front: its rounded end with a small round lamp, which glows violet on the phone. */
function paintPhone(c: CanvasRenderingContext2D, on: boolean): void {
  const [w, h] = [320, 176];
  c.fillStyle = '#6d5a4c';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#4b3a30';
  c.fillRect(0, h * 0.72, w, h);
  c.fillStyle = '#23202b';
  c.beginPath();
  c.roundRect(w * 0.24, h * 0.3, w * 0.52, h * 0.5, 22);
  c.fill();
  c.fillStyle = '#3a3545';
  c.beginPath();
  c.roundRect(w * 0.24, h * 0.3, w * 0.52, h * 0.12, 14);
  c.fill();
  const [x, y] = [w / 2, h * 0.6];
  c.fillStyle = '#15131b';
  c.beginPath();
  c.arc(x, y, 21, 0, TAU);
  c.fill();
  if (on) {
    const g = c.createRadialGradient(x, y, 4, x, y, 96);
    g.addColorStop(0, 'rgba(255, 250, 255, 1)');
    g.addColorStop(0.2, 'rgba(226, 190, 255, 0.95)');
    g.addColorStop(0.5, 'rgba(178, 110, 255, 0.4)');
    g.addColorStop(1, 'rgba(178, 110, 255, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  } else {
    c.fillStyle = '#4a4656';
    c.beginPath();
    c.arc(x, y, 14, 0, TAU);
    c.fill();
  }
}

function still(k: ExhibitKit): void {
  const WOOD = 0x8a5532;
  const DARK = 0x5a3322;
  const BRASS = 0xd2a245;
  const { x0, x1, top, front } = CABINET;
  const mid = (x0 + x1) / 2;
  const deep = front - WALL;
  // the cabinet, with four doors
  k.timber.box(x1 - x0, top - 0.14, deep - 0.03, mid, 0.1 + (top - 0.14) / 2, WALL + deep / 2 - 0.01, WOOD);
  k.timber.box(x1 - x0 + 0.05, 0.04, deep + 0.02, mid, top - 0.02, WALL + deep / 2, DARK);
  for (const x of [x0 + 0.08, mid, x1 - 0.08]) for (const z of [WALL + 0.1, front - 0.1]) k.timber.box(0.06, 0.1, 0.06, x, 0.05, z, DARK);
  for (let i = 0; i < 4; i++) {
    const w = (x1 - x0) / 4;
    const x = x0 + (i + 0.5) * w;
    k.timber.box(w - 0.05, top - 0.24, 0.02, x, 0.1 + (top - 0.14) / 2, front - 0.018, 0x9a6540);
    k.steel.add(place(new THREE.SphereGeometry(0.016, 10, 7), x + (i % 2 ? -1 : 1) * (w / 2 - 0.09), 0.44, front + 0.004), BRASS);
  }
  // the set: a slim case, a foot, and the red light of standby
  const S = SCREEN;
  k.paint.add(place(roundedBox(S.w + 0.05, S.h + 0.06, 0.05, 0.012, 2), S.x, S.y - 0.005, S.z - 0.026), 0x17181f);
  k.steel.box(0.16, 0.26, 0.04, S.x, 0.86, S.z - 0.06, 0x2a2c35);
  k.steel.box(0.7, 0.02, 0.26, S.x, top + 0.01, S.z - 0.05, 0x2a2c35);
  k.paint.box(0.018, 0.006, 0.004, S.x, S.y - S.h / 2 - 0.017, S.z + 0.001, 0xff3020);
  // the box of knobs, wired to the set
  const [bx, bw, bh] = [0.99, 0.82, 0.92];
  const face = KNOB.z;
  k.paint.add(place(roundedBox(bw, bh, 0.12, 0.02, 2), bx, S.y - 0.005, face - 0.062), 0x3b2a50);
  k.steel.box(0.5, 0.05, 0.2, bx, top + 0.025, face - 0.06, 0x2a2c35);
  k.steel.box(0.1, 0.24, 0.05, bx, 0.86, face - 0.07, 0x2a2c35);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.steel.add(place(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 12).rotateX(Math.PI / 2), bx + sx * (bw / 2 - 0.035), S.y - 0.005 + sy * (bh / 2 - 0.035), face), BRASS);
  HUES.forEach((hue, i) => {
    const y = 1.3 + i * 0.05;
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(S.x + S.w / 2 - 0.02, y, S.z - 0.04), new THREE.Vector3(S.x + S.w / 2 + 0.055, y - 0.03, S.z - 0.01 + i * 0.012), new THREE.Vector3(bx - bw / 2 + 0.01, y, face - 0.06)]);
    k.paint.add(new THREE.TubeGeometry(curve, 10, 0.009, 7), hue);
  });
  k.plates.add(bw - 0.03, bh - 0.03, [bx, S.y - 0.005, face + 0.0005], (c, w, h) => {
    const s = w / (bw - 0.03);
    const X = (x: number) => w / 2 + (x - bx) * s;
    const Y = (y: number) => h / 2 - (y - (S.y - 0.005)) * s;
    c.fillStyle = '#3b2a50';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    KNOB.x.forEach((x, i) => {
      const col = ['#ff6a5c', '#4be36a', '#7f9dff'][i];
      c.fillStyle = '#17121f';
      c.beginPath();
      c.arc(X(x), Y(1.62), 0.08 * s, 0, TAU);
      c.fill();
      c.strokeStyle = '#d2a245';
      c.lineWidth = 0.007 * s;
      c.stroke();
      c.fillStyle = col;
      c.font = `800 ${0.05 * s}px ${FONT}`;
      c.fillText(LAMPS[i].toUpperCase(), X(x), Y(1.485));
      c.fillStyle = c.strokeStyle = '#fff3d8';
      for (let n = 0; n <= FULL; n++) {
        const a = -((n / FULL) * 2 - 1) * KNOB.sweep + Math.PI / 2;
        const long = n % 5 === 0;
        c.lineWidth = (long ? 0.007 : 0.004) * s;
        const p = (r: number): [number, number] => [X(x) + Math.cos(a) * r * s, Y(KNOB.y) - Math.sin(a) * r * s];
        c.beginPath();
        c.moveTo(...p(KNOB.r + 0.012));
        c.lineTo(...p(KNOB.r + (long ? 0.03 : 0.024)));
        c.stroke();
        if (!long) continue;
        c.font = `800 ${0.042 * s}px ${FONT}`;
        const [tx, ty] = p(KNOB.r + (n === 5 ? 0.056 : 0.058));
        c.fillText(String(n), tx, ty);
      }
    });
  }, { px: 700 });
  // the hook for the lens
  k.timber.box(0.12, 0.2, 0.02, HOME.x, HOME.y + 0.24, WALL + 0.01, DARK);
  k.steel.beam([HOME.x, HOME.y + LENS.r - 0.016, WALL], [HOME.x, HOME.y + LENS.r - 0.016, HOME.z + 0.03], 0.012, BRASS);
  k.steel.beam([HOME.x, HOME.y + LENS.r - 0.02, HOME.z + 0.028], [HOME.x, HOME.y + LENS.r + 0.03, HOME.z + 0.028], 0.012, BRASS);
  // the remote on its rest, its lamp towards the phone and the set, and the phone on a small stand
  const R = REMOTE;
  k.timber.box(0.12, 0.03, 0.12, R.x, top + 0.015, R.z + 0.02, DARK);
  k.paint.add(place(roundedBox(0.062, 0.024, 0.22, 0.01, 3), R.x, R.y, R.z, 0.1), 0x23202b);
  k.paint.add(place(new THREE.SphereGeometry(0.006, 8, 6), R.x, R.y + 0.012, R.z - 0.11), 0x4a4656);
  k.paint.add(place(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 16), R.x, R.y + 0.021, R.z - 0.07, 0.1), 0xe23a2e);
  for (let i = 0; i < 9; i++) k.paint.add(place(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 10), R.x - 0.018 + (i % 3) * 0.018, R.y + 0.0135 - (Math.floor(i / 3) * 0.024 - 0.035) * -0.1, R.z - 0.03 + Math.floor(i / 3) * 0.024, 0.1), 0xe9e4f0);
  const P = PHONE;
  k.paint.add(place(roundedBox(P.w, P.h, 0.014, 0.006, 3), P.x, P.y, P.z, -P.lean), 0x1b1d26);
  k.timber.box(0.2, 0.09, 0.07, P.x, top + 0.045, P.z + 0.005, WOOD);
  k.plates.add(P.w - 0.02, P.h - 0.02, [P.x, P.y + 0.001, P.z + 0.0075], (c, w, h) => {
    c.fillStyle = '#0c0e14';
    c.fillRect(0, 0, w, h);
  }, { rx: -P.lean, px: 60 });
  k.colliders.push(boxCollider(mid, 0.95, WALL + deep / 2, x1 - x0 + 0.05, 1.9, deep), boxCollider(-1.32, 1.4, -1.05, 0.36, 0.8, 0.24));
}
