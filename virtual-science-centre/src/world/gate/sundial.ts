// The sundial in the middle of the plaza. Its stone and metal are part of the plaza's batches; the hour scale and
// the rod's shadow are its own. The shadow is drawn from the way to the Sun that the sky itself is lit by
// (see sundial.model.ts), because the sun's shadow map is too coarse for a rod 5 cm thick.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { breakLines } from '../../core/lettering';
import { smooth } from '../../core/math';
import { BODY, FONT } from '../campus/base/signs';
import { LATITUDE, sunAt } from '../daylight';
import type { Batches } from '../hall';
import { SUNDIAL } from './layout';
import { hourMark, HOURS, READABLE, shadowAngle } from './sundial.model';

const BRASS = 0xb98a35;
const BRONZE = 0x6d5635;
/** the band: its radius, half its width along the rod, its thickness */
const R = 1.7;
const HALF = 0.36;
const THICK = 0.07;
/** the middle of the dial above the ground */
const Y = 2.62;
/** the rod's radius: thick enough that its shadow can be read from the edge of the paving */
const ROD = 0.028;
const RAD = Math.PI / 180;

export interface Sundial {
  object: THREE.Group;
  /** move the shadow to a time on the clock, in minutes since midnight */
  setTime(minutes: number): void;
  dispose(): void;
}

/** A strip of the band between two angles from its lowest point (east positive), at radius r, facing the rod. */
function strip(r: number, from: number, to: number, half: number, steps: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const q = from + ((to - from) * i) / steps;
    const [s, c] = [Math.sin(q), Math.cos(q)];
    for (const side of [1, -1]) {
      // the top of the picture is the north edge, so it reads the right way up from the south
      pos.push(r * s, -r * c, side * half);
      nor.push(-s, c, 0);
      uv.push(i / steps, side < 0 ? 1 : 0);
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** The hour scale, painted along the inside of the band. */
function scale(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const w = (canvas.width = 2048);
  const h = (canvas.height = 276);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#efe3c4';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#7a5c22';
  c.lineWidth = 5;
  for (const y of [8, h - 8]) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  const x = (minutes: number) => ((hourMark(minutes) + 90) / 180) * w;
  c.fillStyle = '#4a3714';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let m = 7 * 60; m <= 19 * 60; m += 10) {
    const at = x(m);
    if (at < 2 || at > w - 2) continue;
    const hour = m % 60 === 0;
    const half = m % 30 === 0;
    c.fillRect(at - (hour ? 3 : 1.5), 8, hour ? 6 : 3, hour ? 74 : half ? 52 : 28);
    c.fillRect(at - (hour ? 3 : 1.5), h - 8 - (hour ? 40 : half ? 30 : 18), hour ? 6 : 3, hour ? 40 : half ? 30 : 18);
  }
  for (const hr of HOURS) {
    // the first and last hours lie at the band's very ends: their numbers stand a little further in
    const at = Math.min(w - 44, Math.max(40, x(hr * 60)));
    c.font = `800 104px ${FONT}`;
    c.fillText(String(hr % 12 || 12), at, 138);
    c.font = `700 40px ${BODY}`;
    c.fillText(hr < 12 ? 'am' : 'pm', at, 208);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildSundial(b: Batches, colliders: THREE.BufferGeometry[]): Sundial {
  const S = SUNDIAL;
  /* ---- plinth ---- */
  b.stone.cyl(1.55, 1.6, 0.16, S.x, 0, S.z, 0xbab5aa, 40);
  b.stone.cyl(1.2, 1.25, 0.16, S.x, 0.16, S.z, 0xd6d1c6, 40);
  b.stone.cyl(0.34, 0.52, 0.42, S.x, 0.32, S.z, 0xcac5ba, 24);
  colliders.push(cylinderCollider(S.x, S.z, 1.62, 1.6));

  /* ---- the dial, tilted so that the north end of its rod stands 1.35° high: along the Earth's axis ---- */
  const m = new THREE.Matrix4().makeRotationX(LATITUDE * RAD).setPosition(S.x, Y, S.z);
  b.steel.xf = b.paint.xf = m;
  // the band's back and edges
  const back = strip(R + THICK, -Math.PI / 2, Math.PI / 2, HALF, 48);
  back.index!.array.reverse();
  back.attributes.normal.applyMatrix4(new THREE.Matrix4().makeScale(-1, -1, 1));
  b.steel.add(back, BRASS);
  for (const s of [-1, 1]) {
    const rim = new THREE.RingGeometry(R, R + THICK, 48, 1, Math.PI, Math.PI);
    if (s < 0) rim.rotateY(Math.PI);
    b.steel.add(rim.translate(0, 0, s * HALF), BRASS);
    b.steel.box(THICK, 0.02, HALF * 2, s * (R + THICK / 2), 0.01, 0, BRASS);
  }
  // the bow that holds the rod: half a ring from north to south, passing under the band
  const bow = new THREE.TorusGeometry(R + THICK + 0.1, 0.055, 10, 40, Math.PI);
  b.steel.add(bow.rotateZ(Math.PI).rotateY(Math.PI / 2), BRONZE);
  // the rod, with an arrowhead at its north end. (It casts no shadow of its own in the sun's shadow map: see above.)
  const long = R + THICK + 0.1;
  for (const s of [-1, 1]) b.steel.add(new THREE.SphereGeometry(0.1, 14, 10).translate(0, 0, s * long), BRASS);
  b.steel.add(new THREE.ConeGeometry(0.11, 0.34, 16).rotateX(-Math.PI / 2).translate(0, 0, -long - 0.24), BRASS);
  b.steel.xf = b.paint.xf = null;

  const object = new THREE.Group();
  object.name = 'sundial';
  object.position.set(S.x, Y, S.z);
  object.rotation.x = LATITUDE * RAD;
  const map = scale();
  const dialMat = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.1 });
  const dial = new THREE.Mesh(strip(R, -Math.PI / 2, Math.PI / 2, HALF, 48), dialMat);
  dial.name = 'sundial-scale';
  dial.receiveShadow = true;
  const rodMat = new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.4, metalness: 0.8 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(ROD, ROD, long * 2, 12).rotateX(Math.PI / 2), rodMat);
  rod.name = 'sundial-rod';

  // the shadow: dark in the middle, soft at the edges by the width of the Sun's disc (half a degree)
  const soft = R * Math.tan(0.27 * RAD);
  const core = (ROD - soft) / R;
  const rim = (ROD + soft) / R;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  [-rim, -core, core, rim].forEach((q, i) => {
    for (const side of [1, -1]) {
      pos.push((R - 0.004) * Math.sin(q), -(R - 0.004) * Math.cos(q), side * HALF);
      col.push(0, 0, 0, i === 0 || i === 3 ? 0 : 1);
    }
  });
  for (let i = 0; i < 3; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  sg.setIndex(idx);
  const shadeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const shade = new THREE.Mesh(sg, shadeMat);
  shade.name = 'sundial-shadow';
  object.add(dial, rod, shade);

  /* ---- the plaque, on a low lectern to the south, where the scale reads the right way up ---- */
  const px = S.x;
  const pz = S.z + 2.5;
  b.steel.cyl(0.05, 0.07, 0.86, px, 0, pz, 0x262a30, 10);
  b.paint.add(place(new THREE.BoxGeometry(1.12, 0.05, 0.64), px, 0.98, pz, 0.62), 0x17384a);
  b.plates.add(
    1.04, 0.56, [px, 1.004, pz + 0.018],
    (c, w, h) => {
      c.fillStyle = '#f6f1e4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#17384a';
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.font = `800 ${h * 0.17}px ${FONT}`;
      c.fillText('Sundial', w * 0.05, h * 0.2);
      c.fillStyle = '#14213a';
      const says = ['The rod is parallel to the Earth’s axis. The Earth turns 15° in an hour, so the shadow moves 15° along the scale in an hour.', 'The Sun is highest at about 1 pm, not at noon: Singapore’s clocks are set by the Sun at 120° E, and Singapore is at 104° E.', 'The scale is set for late December.'];
      // the largest letters at which all of it stands on the plaque
      let size = h * 0.088;
      const broken = (): string[] => {
        c.font = `600 ${size}px ${BODY}`;
        return says.flatMap((t) => breakLines(c, t, w * 0.9));
      };
      while (broken().length * size * 1.16 > h * 0.7 && size > 6) size *= 0.98;
      const lines = broken();
      lines.forEach((t, i) => c.fillText(t, w * 0.05, h * 0.325 + i * size * 1.16));
    },
    { rx: -Math.PI / 2 + 0.62, px: 560 },
  );
  colliders.push(boxCollider(px, 0.6, pz, 0.9, 1.2, 0.4));

  const sun = new THREE.Vector3();
  let last = -1;
  return {
    object,
    setTime(minutes) {
      if (minutes === last) return;
      last = minutes;
      sunAt(minutes, sun);
      const strength = smooth(READABLE, 0.2, sun.y);
      shade.visible = strength > 0.01;
      shadeMat.opacity = 0.8 * strength;
      shade.rotation.z = shadowAngle(sun, LATITUDE) * RAD;
    },
    dispose() {
      map.dispose();
      for (const x of [dialMat, rodMat, shadeMat]) x.dispose();
      for (const x of [dial, rod, shade]) x.geometry.dispose();
    },
  };
}
