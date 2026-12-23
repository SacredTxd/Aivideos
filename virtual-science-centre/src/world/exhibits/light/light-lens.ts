// The optical bench: a rail with a centimetre scale, a converging lens fixed at its middle, a lit arrow (the
// object) that slides on the left and a screen that slides on the right. An eye ring stands at the right-hand
// end, for looking back through the lens, and a monitor beside the bench shows the face of the screen, which the
// visitor sees nearly edge-on. Built around its own origin: the visitor stands on the +z side.
//
// The bench is drawn three times life size: one centimetre of its scale is 3 cm long (LENS.scale). The scale is
// on the front of the rail, and each carriage carries a red pointer over it.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { blur, LENS, onScreen } from '../../../stations/sims/light/light-lens.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the monitor and the screen show. */
export interface LensPicture {
  view: 'screen' | 'eye';
  /** height of the picture in cm above the principal axis: negative is upside down */
  height: number;
  /** radius of the blur, in cm */
  blur: number;
  /** eye view only: false when nothing clear is seen through the lens */
  clear: boolean;
}

export interface LensRig {
  /** the exhibit's own space */
  root: THREE.Object3D;
  /** height of the principal axis above the floor, and metres of bench for each centimetre of the scale */
  axisY: number;
  scale: number;
  /** the parts to take hold of */
  object: THREE.Object3D;
  screen: THREE.Object3D;
  eye: THREE.Object3D;
  /** slide the object or the screen: centimetres from the lens */
  setObject(u: number): void;
  setScreen(s: number): void;
  /** the screen is lifted off the rail while the student looks through the lens */
  showScreen(on: boolean): void;
  setEye(on: boolean): void;
  draw(picture: LensPicture): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.85;
const RAIL = 0.15;
const RAIL_TOP = TOP + RAIL;
const AXIS_Y = RAIL_TOP + 0.4;
const S = LENS.scale;
const STEEL = 0x8b929b;
const OCHRE = 0x96690a;
const ARROW = '#ff9a1f';
/** pixels of the picture for each centimetre on the screen, which is 24 cm square */
const SIZE = 256;
const PX = SIZE / (LENS.screenHalf * 2);

export function build(kit: ExhibitKit): Exhibit<LensRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the table, the rail and its scale, the lens in its holder, the monitor's frame ---- */
  kit.stone.box(2.8, TOP - 0.08, 0.75, 0, (TOP - 0.08) / 2, 0, 0xb9b4a8);
  kit.timber.box(3.0, 0.08, 0.9, 0, TOP - 0.04, 0, 0x8a6a45);
  kit.steel.box(LENS.max * S * 2 + 0.16, RAIL, 0.08, 0, TOP + RAIL / 2, 0, 0x565c66);
  kit.colliders.push(boxCollider(0, 0.7, 0, 3.1, 1.4, 1.0));
  // the lens: thickest at its middle, with the principal axis through its optical centre
  const lensR = LENS.aperture * S;
  kit.glass.add(place(new THREE.SphereGeometry(lensR, 22, 12), 0, AXIS_Y, 0, 0, 0, 0, [0.13, 1, 1]), 0xcfeeff);
  kit.steel.add(place(new THREE.TorusGeometry(lensR + 0.012, 0.012, 6, 28).rotateY(Math.PI / 2), 0, AXIS_Y, 0), STEEL);
  kit.steel.box(0.03, AXIS_Y - lensR - RAIL_TOP, 0.03, 0, (AXIS_Y - lensR + RAIL_TOP) / 2, 0, STEEL);
  kit.steel.box(0.1, 0.05, 0.1, 0, RAIL_TOP + 0.025, 0, STEEL);
  // the scale, on the front of the rail: centimetres from the lens, both ways
  kit.plates.add(LENS.max * S * 2 + 0.12, RAIL - 0.01, [0, TOP + RAIL / 2, 0.042], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${BODY}`;
    const per = (w - (0.12 / (LENS.max * S * 2 + 0.12)) * w) / (LENS.max * 2);
    for (let cm = -LENS.max; cm <= LENS.max; cm++) {
      const x = w / 2 + cm * per;
      const long = cm % 5 === 0;
      c.lineWidth = long ? 3 : 1.5;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h * (long ? 0.36 : 0.2));
      c.stroke();
      if (long) c.fillText(`${Math.abs(cm)}`, x, h * 0.66);
    }
    c.font = `700 ${h * 0.26}px ${BODY}`;
    c.textAlign = 'left';
    c.fillText('cm', w / 2 + per * 0.6, h * 0.84);
  });
  // the focal points F and the points 2F, twice as far from the lens, marked on both sides
  const tag = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#96690a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.7}px ${FONT}`;
    c.fillText(text, w / 2, h * 0.55);
  };
  for (const side of [-1, 1]) {
    for (const [cm, text] of [[LENS.f, 'F'], [LENS.f * 2, '2F']] as const) {
      const x = side * cm * S;
      kit.paint.box(0.016, RAIL + 0.06, 0.016, x, TOP + (RAIL + 0.06) / 2, -0.12, OCHRE);
      kit.plates.add(0.15, 0.11, [x, RAIL_TOP + 0.115, -0.12], tag(text));
    }
  }
  // the monitor, on its own stand at the right-hand end of the bench, level with the principal axis
  const MON = { x: 1.98, y: AXIS_Y, z: -0.1, size: 0.8 };
  kit.stone.box(0.7, 0.08, 0.5, MON.x, 0.04, MON.z, 0xb9b4a8);
  kit.steel.box(0.07, MON.y - MON.size / 2 - 0.08, 0.07, MON.x, (MON.y - MON.size / 2 + 0.08) / 2, MON.z - 0.02, STEEL);
  kit.paint.box(MON.size + 0.12, MON.size + 0.12, 0.06, MON.x, MON.y, MON.z, 0x23262d);
  kit.colliders.push(boxCollider(MON.x, 0.9, MON.z, 0.9, 1.8, 0.5));
  kit.plates.add(1.6, 0.3, [0, 0.42, 0.377], (c, w, h) => {
    c.fillStyle = '#5c3f02';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.42}px ${FONT}`;
    c.fillText('Optical bench', w / 2, h * 0.36);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#f5e3b3';
    c.fillText('Slide the object and the screen', w / 2, h * 0.76);
  });

  /* ---- the picture: what falls on the screen, or what the eye sees through the lens ---- */
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  const pictureMat = new THREE.MeshBasicMaterial({ map: picture, toneMapped: false });
  /** an arrow from the middle of the picture, `height` cm tall (downwards if negative) */
  const arrow = (cx: number, cy: number, height: number, alpha: number) => {
    const tall = height * PX;
    const wide = Math.max(2.5, Math.abs(tall) * 0.11);
    const head = Math.min(Math.abs(tall) * 0.42, wide * 3.2);
    const dir = Math.sign(tall) || 1;
    g.globalAlpha = alpha;
    g.fillStyle = ARROW;
    g.fillRect(cx - wide / 2, Math.min(cy, cy - tall + dir * head), wide, Math.abs(tall) - head);
    g.beginPath();
    g.moveTo(cx, cy - tall);
    g.lineTo(cx - wide * 1.7, cy - tall + dir * head);
    g.lineTo(cx + wide * 1.7, cy - tall + dir * head);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
  };
  const caption = (text: string) => {
    g.fillStyle = 'rgba(10,12,16,0.82)';
    g.fillRect(0, SIZE - 34, SIZE, 34);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 17px ${BODY}`;
    g.fillText(text, SIZE / 2, SIZE - 16);
  };
  const draw = (p: LensPicture) => {
    const mid = SIZE / 2;
    if (p.view === 'screen') {
      g.fillStyle = '#262c36';
      g.fillRect(0, 0, SIZE, SIZE);
      // a grid of 2 cm squares, to judge the size of the picture by
      g.strokeStyle = 'rgba(200,215,235,0.16)';
      g.lineWidth = 1;
      g.beginPath();
      for (let cm = -10; cm <= 10; cm += 2) {
        g.moveTo(mid + cm * PX, 0);
        g.lineTo(mid + cm * PX, SIZE);
        g.moveTo(0, mid + cm * PX);
        g.lineTo(SIZE, mid + cm * PX);
      }
      g.stroke();
      const r = p.blur * PX;
      if (r < 0.6) arrow(mid, mid, p.height, 1);
      else {
        // each point of the object lights a disc: the arrow is drawn many times over that disc
        const n = Math.min(44, Math.max(10, Math.round(r * 1.4)));
        for (let k = 0; k < n; k++) {
          const d = r * Math.sqrt((k + 0.5) / n);
          arrow(mid + Math.cos(k * 2.4) * d, mid + Math.sin(k * 2.4) * d, p.height, Math.min(0.5, 2.4 / n));
        }
      }
      caption('On the screen');
    } else {
      g.fillStyle = '#12151b';
      g.fillRect(0, 0, SIZE, SIZE);
      g.save();
      g.beginPath();
      g.arc(mid, 112, 104, 0, Math.PI * 2);
      g.fillStyle = '#3b4a5e';
      g.fill();
      g.clip();
      if (p.clear) arrow(mid, 150, p.height, 1);
      else {
        g.fillStyle = '#dfe7f1';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `700 16px ${BODY}`;
        g.fillText('A real image:', mid, 104);
        g.fillText('use the screen', mid, 124);
      }
      g.restore();
      g.strokeStyle = '#aeb8c4';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(mid, 112, 104, 0, Math.PI * 2);
      g.stroke();
      caption('Through the lens');
    }
    // the plain grey of the screen's stand and the red of its pointer, in corners that neither face shows
    g.fillStyle = '#8b929b';
    g.fillRect(0, 0, 10, 10);
    g.fillStyle = '#d92b2b';
    g.fillRect(SIZE - 10, 0, 10, 10);
    picture.needsUpdate = true;
  };
  const face = (size: number): THREE.PlaneGeometry => {
    const plane = new THREE.PlaneGeometry(size, size);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.05 + uv.getX(i) * 0.9, 0.05 + uv.getY(i) * 0.9);
    return plane;
  };
  const flat = <T extends THREE.BufferGeometry>(geo: T, u = 0.02): T => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u, 0.98);
    return geo;
  };
  const grey = flat;
  /** the pointer that hangs from a carriage over the scale on the front of the rail */
  const pointer = (): THREE.BoxGeometry => place(new THREE.BoxGeometry(0.01, 0.075, 0.008), 0, -0.03, 0.048);
  const monitor = new THREE.Mesh(place(face(MON.size), MON.x, MON.y, MON.z + 0.032), pictureMat);
  object.add(monitor);

  /* ---- the screen on its carriage: its face looks back along the rail at the lens ---- */
  const board = LENS.screenHalf * 2 * S;
  const up = AXIS_Y - RAIL_TOP;
  const screen = new THREE.Mesh(
    merge(
      [
        place(face(board).rotateY(-Math.PI / 2), 0, up, 0),
        grey(place(new THREE.BoxGeometry(0.014, board + 0.02, board + 0.02), 0.009, up, 0)),
        grey(place(new THREE.BoxGeometry(0.03, up - board / 2, 0.03), 0.02, (up - board / 2) / 2, 0)),
        grey(place(new THREE.BoxGeometry(0.1, 0.05, 0.1), 0.02, 0.025, 0)),
        flat(pointer(), 0.98),
      ].map((x) => (x.index ? x.toNonIndexed() : x)),
    ),
    pictureMat,
  );
  screen.position.set(LENS.startScreen * S, RAIL_TOP, 0);
  object.add(screen);

  /* ---- the object on its carriage: a lit arrow standing on the principal axis ---- */
  const tall = LENS.objectHeight * S;
  const objectMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const lit = new THREE.Mesh(
    merge(
      [
        tint(place(new THREE.CylinderGeometry(0.011, 0.011, tall * 0.62, 10), 0, up + tall * 0.31, 0), 0xff8a00),
        tint(place(new THREE.ConeGeometry(0.03, tall * 0.38, 14), 0, up + tall * 0.81, 0), 0xff8a00),
        tint(place(new THREE.BoxGeometry(0.03, up, 0.03), 0, up / 2, 0), 0x6b727c),
        tint(place(new THREE.BoxGeometry(0.1, 0.05, 0.1), 0, 0.025, 0), 0x6b727c),
        tint(place(new THREE.BoxGeometry(0.07, 0.012, 0.07), 0, up - 0.006, 0), 0x3a3f47),
        tint(pointer(), 0xd92b2b),
      ].map((x) => (x.index ? x.toNonIndexed() : x)),
    ),
    objectMat,
  );
  lit.position.set(-LENS.startObject * S, RAIL_TOP, 0);
  object.add(lit);

  /* ---- the eye ring at the end of the rail ---- */
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xc98f1c, roughness: 0.45, metalness: 0.3, emissive: 0x000000 });
  const eyeX = LENS.max * S + 0.2;
  const eye = new THREE.Mesh(
    merge(
      [
        place(new THREE.TorusGeometry(0.085, 0.016, 8, 24).rotateY(Math.PI / 2), 0, AXIS_Y - TOP, 0),
        place(new THREE.BoxGeometry(0.03, AXIS_Y - TOP - 0.085, 0.03), 0, (AXIS_Y - TOP - 0.085) / 2, 0),
        place(new THREE.BoxGeometry(0.12, 0.03, 0.16), 0, 0.015, 0),
      ].map((x) => (x.index ? x.toNonIndexed() : x)),
    ),
    eyeMat,
  );
  eye.position.set(eyeX, TOP, 0);
  object.add(eye);

  // as the bench stands when nobody is using it: the screen is not where the rays meet, so its picture is blurred
  draw({ view: 'screen', height: onScreen(LENS.startObject, LENS.startScreen), blur: blur(LENS.startObject, LENS.startScreen), clear: true });

  const rig: LensRig = {
    root: object,
    axisY: AXIS_Y,
    scale: S,
    object: lit,
    screen,
    eye,
    setObject(u) {
      lit.position.x = -u * S;
    },
    setScreen(s) {
      screen.position.x = s * S;
    },
    showScreen(on) {
      screen.visible = on;
    },
    setEye(on) {
      eyeMat.emissive.setHex(on ? 0x7a5200 : 0x000000);
    },
    draw,
    setHighlight(on) {
      eyeMat.color.setHex(on ? 0xe2a51f : 0xc98f1c);
    },
  };

  return {
    object,
    rig,
    // the game puts the target in the middle of the screen that the panel leaves free
    shot: { position: [0.55, 1.8, 3.7], target: [0.55, 1.36, 0], fov: 42 },
    dispose() {
      picture.dispose();
      pictureMat.dispose();
      objectMat.dispose();
      eyeMat.dispose();
      monitor.geometry.dispose();
      screen.geometry.dispose();
      lit.geometry.dispose();
      eye.geometry.dispose();
    },
  };
}
