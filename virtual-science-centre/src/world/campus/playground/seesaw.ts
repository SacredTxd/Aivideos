// The seesaw the moments station uses: a timber beam on a steel A-frame, with a painted scale on both faces
// and two crates that slide along the top. Built to the SeesawRig contract in core/types.ts.
// The weights printed on the crates and the spacing of the marks come from the station data; nothing here
// decides any science.
import * as THREE from 'three';
import { fitText } from '../../../core/lettering';
import { clamp, rng } from '../../../core/math';
import { shownOn } from '../../../core/painted';
import { canvasTex } from '../../../core/textures';
import type { SeesawRig } from '../../../core/types';
import { SEESAW } from '../../../stations/data/campus';
import { bar, solid } from '../garden/kit';
import { buildRide } from './seesawRide';

/** sizes in metres */
const BEAM = { half: 2.65, usable: 2.5, h: 0.28, d: 0.2 };
const PIVOT = 0.72;
const PAD_TOP = 0.05;
/** rubber buffer under each end of the beam */
const BUFFER = { inset: 0.02, drop: 0.04 };
const FONT = '"Bricolage Grotesque", "Atkinson Hyperlegible Next", "Arial Narrow", system-ui, sans-serif';

const CRATES = {
  heavy: { w: 0.64, h: 0.56, d: 0.5, text: `${SEESAW.heavyN} N`, cap: 0.115, paint: '#c0562c', frame: '#8f3c1f', ink: '#f6ecd4', seed: 11 },
  light: { w: 0.46, h: 0.42, d: 0.4, text: `${SEESAW.lightN} N`, cap: 0.088, paint: '#2f6f9a', frame: '#1f4c6c', ink: '#f6ecd4', seed: 23 },
} as const;
/** the crate sits on a sliding plate this thick */
const PLATE = 0.02;
/** share of the crate texture's width used by the plain face (the rest is the label face and two swatches) */
const PLAIN = 480 / 1024;

export interface SeesawBuild {
  rig: SeesawRig;
  /** the fixed frame and the bump pads, in the rig's own space, painted for the solid material */
  frame: THREE.BufferGeometry[];
  /** size of the box that holds the whole seesaw, for its collider: width, height, depth */
  bounds: [number, number, number];
  /** pulse the highlight; call every frame */
  animate(t: number, still: boolean): void;
}

/** The scale face on the top half of the canvas, timber for the other faces below it. */
function beamTexture(): THREE.CanvasTexture {
  const W = 4096;
  const H = 512;
  const F = 256;
  return canvasTex(W, H, (c) => {
    const r = rng(1203);
    const perM = W / (BEAM.half * 2);
    const mid = W / 2;
    const up = (m: number) => (m / BEAM.h) * F;
    // enamel
    c.fillStyle = '#ebe6d8';
    c.fillRect(0, 0, W, F);
    // painted end stops beyond the last mark
    const end = (BEAM.half - BEAM.usable - 0.04) * perM;
    c.fillStyle = '#a5432d';
    c.fillRect(0, 0, end, F);
    c.fillRect(W - end, 0, end, F);
    // scuffs
    for (let i = 0; i < 520; i++) {
      c.fillStyle = `rgba(${r() < 0.55 ? '70,56,40' : '255,255,255'},${0.03 + r() * 0.05})`;
      c.fillRect(r() * W, r() * F, 20 + r() * 180, 1 + r() * 2);
    }
    // marks: one every step, a longer one every half metre
    c.fillStyle = '#1b1f24';
    const steps = Math.round(BEAM.usable / SEESAW.step);
    for (let k = -steps; k <= steps; k++) {
      const m = Math.abs(k) * SEESAW.step;
      const long = Math.abs(m * 2 - Math.round(m * 2)) < 1e-6;
      const w = long ? 13 : 7;
      c.fillRect(mid + k * SEESAW.step * perM - w / 2, 0, w, up(long ? 0.1 : 0.056));
    }
    // numerals under the half-metre marks, on both sides of the pivot
    const base = F - up(0.032);
    for (const side of [-1, 1])
      for (const d of [0.5, 1.0, 1.5, 2.0]) {
        const x = mid + side * d * perM;
        const label = d.toFixed(1);
        c.font = `800 ${Math.round(up(0.118) / 0.72)}px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillText(label, x, base);
        const w = c.measureText(label).width;
        c.font = `700 ${Math.round(up(0.07) / 0.72)}px ${FONT}`;
        c.textAlign = 'left';
        c.fillText('m', x + w / 2 + 12, base);
      }
    c.fillStyle = 'rgba(40,36,30,0.5)';
    c.fillRect(0, F - 4, W, 4);

    // glued, laminated timber for the top, bottom and ends
    c.fillStyle = '#b08a58';
    c.fillRect(0, F, W, H - F);
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? '74,48,22' : '238,208,160'},${0.05 + r() * 0.1})`;
      c.fillRect(r() * W, F + r() * (H - F), 200 + r() * 900, 1 + r() * 2.5);
    }
    for (let k = 1; k < 4; k++) {
      c.fillStyle = 'rgba(58,38,20,0.4)';
      c.fillRect(0, F + (k * (H - F - 16)) / 4, W, 2);
    }
    // a strip of dark steel for the straps and buffers
    c.fillStyle = '#2f353c';
    c.fillRect(0, H - 16, W, 16);
  });
}

function beamGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const beam = new THREE.BoxGeometry(BEAM.half * 2, BEAM.h, BEAM.d);
  const uv = beam.attributes.uv as THREE.BufferAttribute;
  // box faces come in the order +x, -x, +y, -y, +z, -z, four vertices each
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (f < 2) uv.setXY(i, 0.3 + u * 0.03, 0.08 + v * 0.38);
      else if (f < 4) uv.setXY(i, u, 0.07 + v * 0.4);
      else uv.setXY(i, u, 0.502 + v * 0.496);
    }
  parts.push(beam);
  const steel = (g: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const a = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setXY(i, 0.5, 0.012);
    g.translate(x, y, z);
    parts.push(g);
  };
  // pivot plates on both faces, a strap over the top, and a rubber buffer under each end
  for (const s of [-1, 1]) steel(new THREE.BoxGeometry(0.22, 0.22, 0.012), 0, 0, s * (BEAM.d / 2 + 0.006));
  steel(new THREE.BoxGeometry(0.22, 0.012, BEAM.d + 0.024), 0, BEAM.h / 2 + 0.006, 0);
  for (const s of [-1, 1]) {
    steel(new THREE.BoxGeometry(0.2, BUFFER.drop, BEAM.d - 0.02), s * (BEAM.half - BUFFER.inset - 0.1), -BEAM.h / 2 - BUFFER.drop / 2, 0);
    steel(new THREE.BoxGeometry(0.012, BEAM.h + 0.012, BEAM.d + 0.012), s * (BEAM.half + 0.006), 0, 0);
  }
  const g = mergeIndexed(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** Join indexed geometries that share position, normal and uv. */
function mergeIndexed(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let nv = 0;
  let ni = 0;
  for (const g of list) {
    nv += g.attributes.position.count;
    ni += g.index!.count;
  }
  const p = new Float32Array(nv * 3);
  const n = new Float32Array(nv * 3);
  const uv = new Float32Array(nv * 2);
  const idx = new Uint16Array(ni);
  let v0 = 0;
  let i0 = 0;
  for (const g of list) {
    p.set(g.attributes.position.array as Float32Array, v0 * 3);
    n.set(g.attributes.normal.array as Float32Array, v0 * 3);
    uv.set(g.attributes.uv.array as Float32Array, v0 * 2);
    const src = g.index!.array;
    for (let i = 0; i < src.length; i++) idx[i0 + i] = src[i] + v0;
    v0 += g.attributes.position.count;
    i0 += src.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(p, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

type CrateSpec = (typeof CRATES)[keyof typeof CRATES];

/** side of the crate texture's square faces, in pixels */
const CRATE_PX = 512;

/**
 * Left half: the face with the weight printed on it. Right half: a plain face, then two small swatches.
 * Painting it again with another text changes only the stencilled weight: the boards come from the crate's own seed.
 */
function paintCrate(c: CanvasRenderingContext2D, s: CrateSpec, text: string): void {
  const S = CRATE_PX;
  const r = rng(s.seed);
  const face = (x0: number, wPx: number, wM: number, label: boolean) => {
    c.fillStyle = s.paint;
    c.fillRect(x0, 0, wPx, S);
    const boards = 5;
    for (let i = 0; i < boards; i++) {
      const y = (i * S) / boards;
      c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.07})`;
      c.fillRect(x0, y, wPx, S / boards);
      c.fillStyle = 'rgba(0,0,0,0.42)';
      c.fillRect(x0, y - 1, wPx, 3);
    }
    for (let i = 0; i < 240; i++) {
      c.fillStyle = `rgba(${r() < 0.6 ? '30,20,10' : '255,240,220'},${0.04 + r() * 0.07})`;
      c.fillRect(x0 + r() * wPx * 0.85, r() * S, 16 + r() * wPx * 0.15, 1 + r() * 2);
    }
    // battens round the edge
    const fx = (0.065 / wM) * wPx;
    const fy = (0.065 / s.h) * S;
    c.fillStyle = s.frame;
    c.fillRect(x0, 0, wPx, fy);
    c.fillRect(x0, S - fy, wPx, fy);
    c.fillRect(x0, 0, fx, S);
    c.fillRect(x0 + wPx - fx, 0, fx, S);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x0 + fx, fy, wPx - fx * 2, 4);
    c.fillRect(x0 + fx, fy, 4, S - fy * 2);
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.fillRect(x0 + fx, S - fy - 3, wPx - fx * 2, 3);
    if (!label) return;
    // the weight, stencilled in the upper half so the station's arrow does not cover it
    const cap = (s.cap / s.h) * S;
    c.fillStyle = s.ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${Math.round(cap / 0.72)}px ${FONT}`;
    fitText(c, text, x0 + wPx / 2, fy + (S / 2 - fy) * 0.56, wPx - fx * 2 - 22);
  };
  face(0, S, s.w, true);
  face(S, S * 2 * PLAIN, s.d, false);
  c.fillStyle = '#f4f1e6';
  c.fillRect(S * 2 - 32, 0, 32, S / 2);
  c.fillStyle = '#2f353c';
  c.fillRect(S * 2 - 32, S / 2, 32, S / 2);
}

/** `text` gives the words on the crate now: the texture is painted anew when they change. */
function crateTexture(s: CrateSpec, text: () => string): THREE.CanvasTexture {
  return canvasTex(CRATE_PX * 2, CRATE_PX, (c) => paintCrate(c, s, text()));
}

function crateGeometry(s: CrateSpec): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const { w, h, d } = s;
  const y0 = PLATE;
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number) => {
    g.translate(x, y, z);
    parts.push(g);
  };
  add(new THREE.BoxGeometry(w, h, d), 0, y0 + h / 2, 0);
  // raised battens: a band round the top and the bottom, and a post at each corner
  const t = 0.014;
  for (const y of [0.0325, h - 0.0325]) add(new THREE.BoxGeometry(w + t * 2, 0.065, d + t * 2), 0, y0 + y, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.065 + t, h - 0.13, 0.065 + t), sx * (w / 2 - 0.0325 + t / 2), y0 + h / 2, sz * (d / 2 - 0.0325 + t / 2));
  for (const g of parts) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = clamp(p.getX(i) / w, -0.5, 0.5);
      const y = clamp((p.getY(i) - y0) / h, 0, 1);
      const z = clamp(p.getZ(i) / d, -0.5, 0.5);
      const nx = n.getX(i);
      const ny = n.getY(i);
      const nz = n.getZ(i);
      if (Math.abs(nz) > 0.5) uv.setXY(i, 0.002 + 0.496 * (0.5 + x * Math.sign(nz)), y);
      else if (ny > 0.5) uv.setXY(i, 0.002 + 0.496 * (0.5 + x), 0.5 - z);
      else if (ny < -0.5) uv.setXY(i, 0.502 + (PLAIN - 0.004) * (0.5 + x), 0.5 + z);
      else uv.setXY(i, 0.502 + (PLAIN - 0.004) * (0.5 - z * Math.sign(nx)), y);
    }
  }
  // the sliding plate under the crate, lips that hold it on the beam, and a white pointer over the scale
  const swatch = (g: THREE.BufferGeometry, white: boolean) => {
    const a = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setXY(i, 0.985, white ? 0.75 : 0.25);
    return g;
  };
  add(swatch(new THREE.BoxGeometry(w + 0.05, PLATE, BEAM.d + 0.07), false), 0, PLATE / 2, 0);
  for (const sz of [-1, 1]) {
    add(swatch(new THREE.BoxGeometry(w * 0.6, 0.05, 0.012), false), 0, -0.015, sz * (BEAM.d / 2 + 0.008));
    const pointer = swatch(new THREE.BoxGeometry(0.05, 0.05, 0.008), true);
    pointer.rotateZ(Math.PI / 4);
    add(pointer, 0, -0.045, sz * (BEAM.d / 2 + 0.019));
  }
  const g = mergeIndexed(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** The angle at which the buffer under a beam end meets its pad. */
function restAngle(): number {
  const x = BEAM.half - BUFFER.inset;
  const y = BEAM.h / 2 + BUFFER.drop;
  let lo = 0;
  let hi = 0.6;
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (PIVOT - x * Math.sin(a) - y * Math.cos(a) > PAD_TOP) lo = a;
    else hi = a;
  }
  return lo;
}

function frameGeometry(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const paint = 0x39434e;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const z of [-0.168, 0.168]) {
    for (const sx of [-1, 1]) out.push(solid(bar(v(sx * 0.44, 0.04, z), v(0, PIVOT, z), 0.03, 10), paint, 0.45));
    const rail = new THREE.BoxGeometry(1.04, 0.05, 0.08);
    rail.translate(0, 0.025, z);
    out.push(solid(rail, paint, 0.45));
    const housing = new THREE.CylinderGeometry(0.088, 0.088, 0.06, 20);
    housing.rotateX(Math.PI / 2);
    housing.translate(0, PIVOT, z);
    out.push(solid(housing, 0x8d9499, 0.38, true));
    const cap = new THREE.CylinderGeometry(0.036, 0.036, 0.08, 6);
    cap.rotateX(Math.PI / 2);
    cap.translate(0, PIVOT, z);
    out.push(solid(cap, 0x5a6066, 0.4, true));
  }
  for (const sx of [-1, 1]) {
    const tie = new THREE.BoxGeometry(0.08, 0.05, 0.42);
    tie.translate(sx * 0.46, 0.025, 0);
    out.push(solid(tie, paint, 0.45));
    // bump pad where the beam end comes down
    const pad = new THREE.BoxGeometry(0.4, PAD_TOP, 0.34);
    pad.translate(sx * (BEAM.half - 0.1), PAD_TOP / 2, 0);
    out.push(solid(pad, 0x232527, 0.92));
  }
  out.push(solid(bar(v(0, PIVOT, -0.2), v(0, PIVOT, 0.2), 0.024, 10), 0x8d9499, 0.35, true));
  return out;
}

export function buildSeesaw(): SeesawBuild {
  const root = new THREE.Group();
  root.name = 'seesaw';
  const beam = new THREE.Group();
  beam.position.y = PIVOT;
  root.add(beam);

  const scale = beamTexture();
  const beamMesh = new THREE.Mesh(beamGeometry(), new THREE.MeshStandardMaterial({ map: scale, roughness: 0.62 }));
  shownOn(scale, beamMesh);
  beamMesh.castShadow = beamMesh.receiveShadow = true;
  beamMesh.name = 'beam';
  beam.add(beamMesh);

  const makeCrate = (key: 'heavy' | 'light') => {
    const s = CRATES[key];
    // the glow of a crate that can be pushed keeps the crate's own hue: amber on the red crate, blue on the blue one
    const crate = { label: s.text as string };
    const material = new THREE.MeshStandardMaterial({ map: crateTexture(s, () => crate.label), roughness: 0.74, emissive: key === 'heavy' ? 0xffa42a : 0x3f9fe0, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(crateGeometry(s), material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = `crate-${key}`;
    mesh.position.y = BEAM.h / 2;
    beam.add(mesh);
    return Object.assign(crate, { mesh, material });
  };
  const heavy = makeCrate('heavy');
  const light = makeCrate('light');
  heavy.mesh.position.x = -SEESAW.heavyStart;
  light.mesh.position.x = SEESAW.lightDistance;

  // a bright outline behind the crate that can be pushed
  const shell = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.22), side: THREE.BackSide }));
  shell.name = 'crate-outline';
  shell.visible = false;
  heavy.mesh.add(shell);

  let lit: 'heavy' | 'light' | null = null;
  const maxTilt = restAngle();

  const rig: SeesawRig = {
    root,
    pivotHeight: PIVOT,
    beamHalfLength: BEAM.usable,
    maxTilt,
    setTilt(angle) {
      beam.rotation.z = -clamp(angle, -maxTilt, maxTilt);
    },
    setCrate(which, distance) {
      const d = clamp(distance, 0, BEAM.usable);
      if (which === 'heavy') heavy.mesh.position.x = -d;
      else light.mesh.position.x = d;
    },
    crates: { heavy: heavy.mesh, light: light.mesh },
    setHighlight(which) {
      lit = which;
      heavy.material.emissiveIntensity = 0;
      light.material.emissiveIntensity = 0;
      shell.visible = which !== null;
      if (!which) return;
      const s = CRATES[which];
      (which === 'heavy' ? heavy : light).mesh.add(shell);
      shell.scale.set(s.w + 0.085, s.h + 0.07, s.d + 0.085);
      shell.position.set(0, PLATE + s.h / 2, 0);
      (which === 'heavy' ? heavy : light).material.emissiveIntensity = 0.2;
    },
    setLabel(which, text) {
      const crate = which === 'heavy' ? heavy : light;
      const want = text ?? CRATES[which].text;
      if (crate.label === want) return;
      crate.label = want;
      // the same texture is painted again, so there is nothing new to dispose
      crate.material.map!.needsUpdate = true;
    },
    openRide: () => buildRide({ root, beam, crates: rig.crates, top: BEAM.h / 2, depth: BEAM.d, usable: BEAM.usable }),
  };

  return {
    rig,
    frame: frameGeometry(),
    bounds: [BEAM.half * 2 + 0.1, 1.3, 0.7],
    animate(t, still) {
      if (!lit) return;
      const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.4);
      (lit === 'heavy' ? heavy : light).material.emissiveIntensity = 0.12 + 0.2 * k;
      (shell.material as THREE.MeshBasicMaterial).color.setRGB(1.5 + 0.7 * k, 0.9 + 0.42 * k, 0.2);
    },
  };
}
