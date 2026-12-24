// The big lit sign over the hall of honours: "Brought to you by chermistry.com", with the owner's logo in a white disc
// at its head and a ring of theatre bulbs whose light runs round and round.
import * as THREE from 'three';
import { fitText } from '../../core/lettering';
import { TAU } from '../../core/math';
import { Painted } from '../../core/painted';
import { glowTex } from '../../core/textures';
import { FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import logoUrl from './brand/chermistry.webp';
import { BRASS } from './front';
import { SIGN } from './layout';

type C = CanvasRenderingContext2D;

/** how far in from the sign's edge its parts lie, in metres: the bulbs run between two brass rails */
const RAIL = 0.05;
const BULBS = 0.185;
const FACE = 0.33;
/** how far the parts stand out from the wall */
const OUT = { box: 0.15, rail: 0.21, face: 0.155 } as const;
const PX = 205;

/** a lozenge with round ends, `inset` metres inside the sign's edge, about its own middle */
function pill(inset: number): THREE.Shape {
  const r = SIGN.height / 2 - inset;
  const half = SIGN.width / 2 - inset - r;
  const s = new THREE.Shape();
  s.moveTo(-half, -r);
  s.lineTo(half, -r);
  s.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-half, r);
  s.absarc(-half, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
  return s;
}

/** Where the bulbs sit, one after the other round the sign, as [across, up] from its middle. Their number is a multiple of four, so the running light has no seam. */
export function bulbs(): [number, number][] {
  const r = SIGN.height / 2 - BULBS;
  const half = SIGN.width / 2 - BULBS - r;
  const [side, end] = [half * 2, Math.PI * r];
  const round = 2 * (side + end);
  const n = Math.round(round / 0.245 / 4) * 4;
  return Array.from({ length: n }, (_, i): [number, number] => {
    let d = (i * round) / n;
    if (d < side) return [-half + d, r];
    d -= side;
    if (d < end) return [half + Math.sin(d / r) * r, Math.cos(d / r) * r];
    d -= end;
    if (d < side) return [half - d, -r];
    d -= side;
    return [-half - Math.sin(d / r) * r, -Math.cos(d / r) * r];
  });
}

/** How long one bulb takes from bright to bright, in seconds. Longer than a third of a second, so the lights never flash fast enough to do harm. */
export const BLINK = 0.64;
/** How bright bulb i is at time t, 0 to 1. Every fourth bulb is alike, and the bright ones move on by one place at a time. */
export const bright = (i: number, t: number): number => (0.5 + 0.5 * Math.cos(TAU * (i / 4 - t / BLINK))) ** 1.6;

function paintFace(c: C, w: number, h: number, logo: HTMLImageElement | null): void {
  const m = w / (SIGN.width - FACE * 2);
  const g = c.createRadialGradient(w * 0.6, h * 0.45, 0, w * 0.6, h * 0.45, w * 0.55);
  g.addColorStop(0, '#1d2531');
  g.addColorStop(1, '#0b0e13');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);

  // the logo, printed on white, lies in a disc of its own
  const r = h / 2 - 0.07 * m;
  const x = h / 2;
  c.beginPath();
  c.arc(x, h / 2, r, 0, TAU);
  c.fillStyle = '#ffffff';
  c.fill();
  if (logo) {
    const s = r * 1.44;
    c.save();
    c.clip();
    c.imageSmoothingQuality = 'high';
    c.drawImage(logo, x - s / 2, h / 2 - s * 0.51, s, s);
    c.restore();
  }
  c.strokeStyle = '#d9a441';
  c.lineWidth = 0.045 * m;
  c.stroke();

  const from = h + 0.2 * m;
  const wide = w - from - 0.5 * m;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.shadowColor = 'rgba(255, 190, 90, 0.55)';
  c.shadowBlur = 0.1 * m;
  c.fillStyle = '#efe3c8';
  c.font = `700 ${0.47 * m}px ${FONT}`;
  fitText(c, 'Brought to you by', from, h * 0.37, wide);
  // the address, in the colours it has on its own page
  const parts: [string, string][] = [['cher', '#f0b53f'], ['mistry', '#fff6df'], ['.com', '#d9a441']];
  const size = 100;
  c.font = `800 ${size}px ${FONT}`;
  const whole = parts.reduce((s, [text]) => s + c.measureText(text).width, 0);
  c.font = `800 ${Math.min(1.12 * m, (size * wide) / whole)}px ${FONT}`;
  let at = from;
  for (const [text, colour] of parts) {
    c.fillStyle = colour;
    c.fillText(text, at, h * 0.82);
    at += c.measureText(text).width;
  }
}

/** The sign's fixed parts: its box and its two brass rails. */
export function buildMarquee(k: Batches): void {
  const here = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(SIGN.x, SIGN.y, SIGN.z);
  const solid = (inset: number, hole: number | null, depth: number): THREE.BufferGeometry => {
    const s = pill(inset);
    if (hole !== null) s.holes.push(new THREE.Path(pill(hole).getPoints(20)));
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 });
  };
  for (const b of [k.paint, k.steel]) b.xf = here;
  k.paint.add(solid(RAIL / 2, null, OUT.box), 0x6d1c26);
  k.steel.add(solid(0, RAIL, OUT.rail), BRASS);
  k.steel.add(solid(FACE - RAIL, FACE, OUT.rail), BRASS);
  for (const b of [k.paint, k.steel]) b.xf = null;
}

export interface Marquee {
  object: THREE.Group;
  /** `still` for students who asked for less movement: every bulb shines steadily */
  update(t: number, still: boolean): void;
  dispose(): void;
}

/** What shines: the face with the words, the bulbs, and the light they throw on the wall. */
export function makeMarquee(): Marquee {
  const object = new THREE.Group();
  object.name = 'main-marquee';
  object.position.set(SIGN.x, SIGN.y, SIGN.z);
  object.rotation.y = Math.PI / 2;

  /* ---- the face ---- */
  const [w, h] = [SIGN.width - FACE * 2, SIGN.height - FACE * 2];
  let logo: HTMLImageElement | null = null;
  const print = new Painted('marquee', Math.round(w * PX), Math.round(h * PX), [(c) => paintFace(c, c.canvas.width, c.canvas.height, logo)]);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(pill(FACE), 24), new THREE.MeshBasicMaterial({ map: print.texture, color: new THREE.Color(1.35, 1.35, 1.35) }));
  const uv = face.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  face.name = 'main-marquee-face';
  face.position.z = OUT.face;
  print.on(face);
  const image = new Image();
  image.onload = () => {
    logo = image;
    print.texture.needsUpdate = true;
  };
  image.src = logoUrl;

  /* ---- the bulbs, each with a glow of its own ---- */
  const at = bulbs();
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.066, 9, 4, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial(), at.length);
  const soft = glowTex(64, [[0, 'rgba(255,255,255,0.9)'], [0.25, 'rgba(255,255,255,0.34)'], [0.6, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']]);
  const shine = new THREE.MeshBasicMaterial({ map: soft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.62), shine, at.length);
  const m = new THREE.Matrix4();
  at.forEach(([x, y], i) => {
    bulb.setMatrixAt(i, m.makeTranslation(x, y, OUT.box));
    halo.setMatrixAt(i, m.makeTranslation(x, y, OUT.box + 0.075));
  });
  const colours = [bulb, halo].map((mesh) => (mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(at.length * 3), 3)).setUsage(THREE.DynamicDrawUsage));
  bulb.name = 'main-marquee-bulbs';
  halo.name = 'main-marquee-glow';

  /* ---- their light on the wall round the sign ---- */
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.width + 2.6, SIGN.height + 2.4), new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(0.5, 0.32, 0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  wash.name = 'main-marquee-wash';
  wash.position.z = 0.04;
  object.add(wash, face, bulb, halo);

  const set = (i: number, k: number): void => {
    colours[0].setXYZ(i, 0.34 + 2.1 * k, 0.19 + 1.55 * k, 0.06 + 0.82 * k);
    colours[1].setXYZ(i, 0.06 + 0.62 * k, 0.03 + 0.4 * k, 0.01 + 0.15 * k);
  };
  return {
    object,
    update(t, still) {
      for (let i = 0; i < at.length; i++) set(i, still ? 0.7 : bright(i, t));
      for (const c of colours) c.needsUpdate = true;
    },
    dispose() {
      for (const x of [wash, face, bulb, halo]) {
        x.geometry.dispose();
        (x.material as THREE.Material).dispose();
      }
      bulb.dispose();
      halo.dispose();
      soft.dispose();
      print.forget();
    },
  };
}
