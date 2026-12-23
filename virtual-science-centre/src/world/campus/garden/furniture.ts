// Built things for the herb garden and the playground fence: beds, fences, gates, pergola, benches and tools.
// Each function adds geometry to the timber and solid lists (see kit.ts) and its collision shapes.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, roundedBox } from '../../../core/geo';
import { rng } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import { bar, board, moved, post, solid } from './kit';

export interface Parts {
  timber: THREE.BufferGeometry[];
  solid: THREE.BufferGeometry[];
  colliders: THREE.BufferGeometry[];
}

export const newParts = (): Parts => ({ timber: [], solid: [], colliders: [] });

const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0): THREE.BufferGeometry => {
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};

export const WOOD = { bed: 0x9a7850, fence: 0xab9068, rail: 0x9c8460, dark: 0x7a5d40, bench: 0xb08c5c, work: 0x937650, stake: 0xb9a078 } as const;

/** A raised bed of timber boards, with lumpy soil and a blank label stake at one corner. */
export function raisedBed(parts: Parts, cx: number, cz: number, len: number, wid: number, ry: number, r: () => number): void {
  const t: THREE.BufferGeometry[] = [];
  const s: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const y = 0.075 + i * 0.15;
    for (const sg of [-1, 1]) {
      t.push(at(board(len, 0.146, 0.045, WOOD.bed, r), 0, y, sg * (wid / 2 - 0.0225)));
      t.push(at(board(wid - 0.09, 0.146, 0.045, WOOD.bed, r), sg * (len / 2 - 0.0225), y, 0, Math.PI / 2));
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.push(at(post(0.47, 0.09, 0.09, WOOD.dark, r), sx * (len / 2 - 0.02), 0, sz * (wid / 2 - 0.02)));
  for (const sg of [-1, 1]) {
    t.push(at(board(len + 0.05, 0.03, 0.12, WOOD.bench, r), 0, 0.465, sg * (wid / 2 - 0.035)));
    t.push(at(board(wid - 0.19, 0.03, 0.12, WOOD.bench, r), sg * (len / 2 - 0.035), 0.465, 0, Math.PI / 2));
  }
  // soil: a lumpy sheet just below the rim
  const soil = new THREE.PlaneGeometry(len - 0.09, wid - 0.09, 12, 6);
  soil.rotateX(-Math.PI / 2);
  const p = soil.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.405 + (r() - 0.5) * 0.03);
  soil.computeVertexNormals();
  solid(soil, 0x4d3a2b, 1);
  const c = soil.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < c.count; i++) {
    const k = 0.75 + r() * 0.5;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  s.push(soil);
  // label stake: the slate is blank, the labels have gone missing
  t.push(at(post(0.34, 0.03, 0.02, WOOD.stake, r), len / 2 - 0.36, 0, wid / 2 + 0.11));
  const slate = solid(new THREE.BoxGeometry(0.18, 0.115, 0.008), 0x33373c, 0.5);
  slate.rotateX(-0.3);
  s.push(at(slate, len / 2 - 0.36, 0.37, wid / 2 + 0.128));
  parts.timber.push(...moved(t, cx, cz, ry));
  parts.solid.push(...moved(s, cx, cz, ry));
  parts.colliders.push(boxCollider(cx, 0.4, cz, len, 0.8, wid, ry));
}

/** The turn about y that lays local +x along the line from (x0, z0) to (x1, z1). */
const heading = (x0: number, z0: number, x1: number, z1: number): number => Math.atan2(-(z1 - z0), x1 - x0);

/**
 * A straight run of low fence. 'picket' is the garden's upright pickets, 'rail' the playground's three level boards.
 * `out` (+1 or -1) says which side of the run the boards sit on, looking along it.
 */
export function fenceRun(parts: Parts, x0: number, z0: number, x1: number, z1: number, style: 'picket' | 'rail', out: number, r: () => number): void {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const t: THREE.BufferGeometry[] = [];
  const spans = Math.max(1, Math.round(L / 2.3));
  const step = L / spans;
  const height = style === 'picket' ? 1.0 : 0.88;
  for (let i = 0; i <= spans; i++) {
    t.push(at(post(height, 0.085, 0.085, WOOD.dark, r), i * step, 0, 0));
    t.push(at(board(0.11, 0.022, 0.11, WOOD.rail, r), i * step, height + 0.011, 0));
  }
  if (style === 'picket') {
    for (let i = 0; i < spans; i++) for (const y of [0.27, 0.72]) t.push(at(board(step, 0.07, 0.035, WOOD.rail, r), (i + 0.5) * step, y, out * 0.03));
    const n = Math.floor(L / 0.155);
    const pitch = L / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      if (Math.abs(x / step - Math.round(x / step)) * step < 0.06) continue; // a post stands here
      t.push(at(post(0.82 + (r() - 0.5) * 0.012, 0.072, 0.018, WOOD.fence, r), x, 0.07, out * 0.058));
    }
  } else {
    for (let i = 0; i < spans; i++) for (const y of [0.2, 0.47, 0.74]) t.push(at(board(step - 0.004, 0.1, 0.022, WOOD.fence, r), (i + 0.5) * step, y, out * 0.054));
  }
  const ry = heading(x0, z0, x1, z1);
  parts.timber.push(...moved(t, x0, z0, ry));
  parts.colliders.push(boxCollider((x0 + x1) / 2, 0.6, (z0 + z1) / 2, L, 1.2, 0.16, ry));
}

/**
 * A gateway in a fence that runs along z at x: a capped post either side of the gap, and the place's name on a
 * board that stands on two posts beside the gateway, just outside the fence. Nothing crosses overhead, so the
 * camera that follows a visitor through never has a beam or a board between it and them.
 * `out` (+1 or -1) is the side of the fence visitors arrive from; `side` (+1 or -1) puts the sign south or
 * north of the gap. Returns where the two faces of the board go, for the painted sign.
 */
export function gateway(parts: Parts, x: number, zA: number, zB: number, out: number, side: number, r: () => number): { x: number; y: number; z: number; w: number; h: number } {
  const t = parts.timber;
  const tall = 1.62;
  for (const z of [zA, zB]) {
    t.push(at(post(tall, 0.14, 0.14, WOOD.dark, r), x, 0, z));
    t.push(at(board(0.2, 0.04, 0.2, WOOD.rail, r), x, tall + 0.02, z));
    t.push(at(board(0.11, 0.05, 0.11, WOOD.dark, r), x, tall + 0.065, z));
    parts.colliders.push(cylinderCollider(x, z, 0.1, tall));
  }
  // the name board: clear of the gap by more than a stride, and a hand's width out from the fence
  const w = 1.8;
  const h = 0.44;
  const sx = x + out * 0.34;
  const sz = (side > 0 ? zB : zA) + side * (w / 2 + 0.62);
  const y = 1.52;
  const top = y + h / 2 + 0.16;
  for (const e of [-1, 1]) {
    t.push(at(post(top, 0.085, 0.085, WOOD.dark, r), sx, 0, sz + e * (w / 2 + 0.0425)));
    t.push(at(board(0.12, 0.03, 0.12, WOOD.rail, r), sx, top + 0.015, sz + e * (w / 2 + 0.0425)));
  }
  t.push(at(board(w, h, 0.04, WOOD.dark, r), sx, y, sz, Math.PI / 2));
  t.push(at(board(w, 0.06, 0.07, WOOD.rail, r), sx, y + h / 2 + 0.03, sz, Math.PI / 2));
  parts.colliders.push(boxCollider(sx, top / 2, sz, 0.14, top, w + 0.2));
  return { x: sx, y, z: sz, w: w - 0.06, h: h - 0.06 };
}

/** A small printed plant label: what it says, and where the middle of its face is (it is drawn facing +z before that). */
export interface PlantLabel {
  text: string;
  at: THREE.Matrix4;
}
export const LABEL = { w: 0.3, h: 0.1 } as const;

/** Two painted faces for a name board that stands in a plane of constant x. One mesh, no shadow. */
export function signFaces(text: string, where: { x: number; y: number; z: number; w: number; h: number }, paint: string, ink: string, labels: PlantLabel[] = []): THREE.Mesh {
  const W = 1024;
  const H = Math.round((W * where.h) / where.w);
  // small labels share the board's picture, four to a row under it, so that they cost no draw call of their own
  const LW = W / 4;
  const LH = Math.round(LW * LABEL.h / LABEL.w);
  const rows = Math.ceil(labels.length / 4);
  const all = H + rows * LH;
  const map = canvasTex(W, all, (c) => {
    c.fillStyle = paint;
    c.fillRect(0, 0, W, H);
    // brush marks and a thin border
    const r = rng(text.length * 97 + 5);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},0.035)`;
      c.fillRect(0, r() * H, W, 1 + r() * 3);
    }
    c.strokeStyle = ink;
    c.globalAlpha = 0.7;
    c.lineWidth = 5;
    c.strokeRect(14, 14, W - 28, H - 28);
    c.globalAlpha = 1;
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${Math.round(H * 0.56)}px "Bricolage Grotesque", "Atkinson Hyperlegible Next", system-ui, sans-serif`;
    c.fillText(text, W / 2, H / 2 + H * 0.03, W - 90);
    labels.forEach((l, i) => {
      const x = (i % 4) * LW;
      const y = H + Math.floor(i / 4) * LH;
      c.fillStyle = '#2b3036';
      c.fillRect(x, y, LW, LH);
      c.fillStyle = '#f4f1e6';
      c.font = `700 ${Math.round(LH * 0.46)}px "Atkinson Hyperlegible Next", system-ui, sans-serif`;
      c.fillText(l.text, x + LW / 2, y + LH * 0.53, LW - 26);
    });
  });
  const faces: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(where.w, where.h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - ((1 - uv.getY(i)) * H) / all);
    g.rotateY((s * Math.PI) / 2);
    g.translate(where.x + s * 0.0215, where.y, where.z);
    faces.push(g);
  }
  labels.forEach((l, i) => {
    const g = new THREE.PlaneGeometry(LABEL.w, LABEL.h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const top = H + Math.floor(i / 4) * LH;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 4) + 0.01 + uv.getX(k) * 0.98) / 4, 1 - (top + (1 - uv.getY(k)) * LH) / all);
    g.applyMatrix4(l.at);
    faces.push(g);
  });
  // every face in one geometry
  const merged = merge(faces);
  faces.forEach((f) => f.dispose());
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ map, roughness: 0.7 }));
  mesh.receiveShadow = true;
  mesh.name = 'sign';
  return mesh;
}

/** One leaf of a picket gate, hinged at (x, z) and swung open by `angle`. */
export function gateLeaf(parts: Parts, x: number, z: number, width: number, angle: number, r: () => number): void {
  const t: THREE.BufferGeometry[] = [];
  for (const y of [0.25, 0.74]) t.push(at(board(width, 0.07, 0.035, WOOD.rail, r), width / 2, y, 0));
  const brace = board(Math.hypot(width, 0.49) - 0.06, 0.06, 0.03, WOOD.rail, r);
  brace.rotateZ(Math.atan2(0.49, width));
  t.push(at(brace, width / 2, 0.495, 0));
  const n = Math.floor(width / 0.155);
  for (let i = 0; i < n; i++) t.push(at(post(0.84, 0.072, 0.018, WOOD.fence, r), (i + 0.5) * (width / n), 0.08, 0.027));
  parts.timber.push(...moved(t, x, z, angle));
  const cx = x + (Math.cos(angle) * width) / 2;
  const cz = z - (Math.sin(angle) * width) / 2;
  parts.colliders.push(boxCollider(cx, 0.6, cz, width, 1.2, 0.12, angle));
}

/** Pergola with a slatted bench under it. (x0..x1, z0..z1) are the outer faces of its four posts. */
export function pergola(parts: Parts, x0: number, x1: number, z0: number, z1: number, r: () => number): number {
  const t = parts.timber;
  const top = 2.46;
  for (const x of [x0, x1]) for (const z of [z0, z1]) {
    t.push(at(post(top, 0.12, 0.12, WOOD.dark, r), x, 0, z));
    parts.colliders.push(cylinderCollider(x, z, 0.09, top));
  }
  for (const z of [z0, z1]) t.push(at(board(x1 - x0 + 0.7, 0.16, 0.055, WOOD.dark, r), (x0 + x1) / 2, top + 0.08, z));
  const n = 9;
  for (let i = 0; i < n; i++) t.push(at(board(z1 - z0 + 0.6, 0.11, 0.045, WOOD.rail, r), x0 - 0.2 + ((x1 - x0 + 0.4) * i) / (n - 1), top + 0.215, (z0 + z1) / 2, Math.PI / 2));
  // bench facing south, its back to the fence
  const bx = (x0 + x1) / 2;
  const bz = z0 + 0.42;
  const bw = 1.6;
  for (let i = 0; i < 4; i++) t.push(at(board(bw, 0.028, 0.095, WOOD.bench, r), bx, 0.45, bz - 0.16 + i * 0.108));
  for (const sx of [-1, 1]) {
    for (const dz of [-0.17, 0.17]) t.push(at(post(dz < 0 ? 0.92 : 0.436, 0.055, 0.055, WOOD.dark, r), bx + sx * (bw / 2 - 0.08), 0, bz + dz));
    t.push(at(board(0.4, 0.05, 0.04, WOOD.dark, r), bx + sx * (bw / 2 - 0.08), 0.41, bz, Math.PI / 2));
  }
  for (let i = 0; i < 3; i++) t.push(at(board(bw, 0.09, 0.024, WOOD.bench, r), bx, 0.6 + i * 0.125, bz - 0.2));
  parts.colliders.push(boxCollider(bx, 0.45, bz, bw, 0.9, 0.5));
  return top + 0.27;
}

/** A plain, sturdy workbench with a lower shelf. A later station will use it. */
export function workbench(parts: Parts, cx: number, cz: number, ry: number, r: () => number): void {
  const t: THREE.BufferGeometry[] = [];
  const len = 1.8;
  const wid = 0.76;
  for (let i = 0; i < 4; i++) t.push(at(board(len, 0.05, wid / 4 - 0.004, WOOD.work, r), 0, 0.9, -wid / 2 + (i + 0.5) * (wid / 4)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.push(at(post(0.875, 0.09, 0.09, WOOD.dark, r), sx * (len / 2 - 0.12), 0, sz * (wid / 2 - 0.08)));
  for (const sz of [-1, 1]) t.push(at(board(len - 0.24, 0.11, 0.03, WOOD.dark, r), 0, 0.81, sz * (wid / 2 - 0.05)));
  for (const sx of [-1, 1]) t.push(at(board(wid - 0.16, 0.11, 0.03, WOOD.dark, r), sx * (len / 2 - 0.09), 0.81, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) t.push(at(board(len - 0.2, 0.03, 0.17, WOOD.work, r), 0, 0.26, -0.19 + i * 0.19));
  for (const sx of [-1, 1]) t.push(at(board(wid - 0.16, 0.06, 0.03, WOOD.dark, r), sx * (len / 2 - 0.12), 0.22, 0, Math.PI / 2));
  parts.timber.push(...moved(t, cx, cz, ry));
  parts.colliders.push(boxCollider(cx, 0.47, cz, len, 0.94, wid, ry));
}

/** A terracotta pot standing on y = 0, with soil; returns its geometry list in local space. */
export function pot(radius: number, height: number, colour = 0xb5653f): THREE.BufferGeometry[] {
  const k = radius / 0.14;
  const pts = [
    [0.001, 0],
    [0.09, 0],
    [0.128, height * 0.84],
    [0.142, height * 0.84],
    [0.142, height],
    [0.122, height],
    [0.118, height * 0.9],
  ].map(([x, y]) => new THREE.Vector2(x * (x > 0.01 ? k : 1), y));
  const body = solid(new THREE.LatheGeometry(pts, 14), colour, 0.9);
  const soil = new THREE.CircleGeometry(0.12 * k, 14);
  soil.rotateX(-Math.PI / 2);
  soil.translate(0, height * 0.9, 0);
  return [body, solid(soil, 0x35271d, 1)];
}

/** Potting bench against a fence to its north, with pots, a seed tray, a trowel and a bag of compost. */
export function pottingBench(parts: Parts, cx: number, cz: number, r: () => number): THREE.Vector3[] {
  const t: THREE.BufferGeometry[] = [];
  const s: THREE.BufferGeometry[] = [];
  const len = 1.5;
  const wid = 0.56;
  for (let i = 0; i < 3; i++) t.push(at(board(len, 0.04, wid / 3 - 0.004, WOOD.bench, r), 0, 0.86, -wid / 2 + (i + 0.5) * (wid / 3)));
  for (const sx of [-1, 1]) {
    t.push(at(post(0.84, 0.07, 0.07, WOOD.dark, r), sx * (len / 2 - 0.06), 0, wid / 2 - 0.06));
    t.push(at(post(1.5, 0.07, 0.07, WOOD.dark, r), sx * (len / 2 - 0.06), 0, -wid / 2 + 0.05));
  }
  t.push(at(board(len - 0.1, 0.09, 0.025, WOOD.dark, r), 0, 0.79, wid / 2 - 0.05));
  t.push(at(board(len, 0.03, 0.2, WOOD.bench, r), 0, 1.3, -wid / 2 + 0.12));
  for (let i = 0; i < 3; i++) t.push(at(board(len - 0.14, 0.1, 0.02, WOOD.rail, r), 0, 1.0 + i * 0.17, -wid / 2 + 0.04));
  for (let i = 0; i < 2; i++) t.push(at(board(len - 0.14, 0.03, 0.2, WOOD.bench, r), 0, 0.22, -0.11 + i * 0.22));
  // things on and under the bench
  const seedlings: THREE.Vector3[] = [];
  const put = (list: THREE.BufferGeometry[], x: number, y: number, z: number, tilt = 0) => {
    for (const g of list) {
      if (tilt) g.rotateZ(tilt);
      s.push(at(g, x, y, z));
    }
  };
  put(pot(0.1, 0.17), -0.5, 0.88, 0.02);
  seedlings.push(new THREE.Vector3(-0.5, 0.88 + 0.15, 0.02));
  put(pot(0.085, 0.15), -0.27, 0.88, 0.12);
  seedlings.push(new THREE.Vector3(-0.27, 0.88 + 0.135, 0.12));
  put(pot(0.075, 0.13), -0.12, 0.88, -0.08);
  put(pot(0.09, 0.15), 0.45, 1.315, -0.16);
  seedlings.push(new THREE.Vector3(0.45, 1.315 + 0.135, -0.16));
  put(pot(0.07, 0.12), -0.4, 1.315, -0.16);
  put(pot(0.11, 0.19), 0.5, 0.235, 0.0);
  put(pot(0.11, 0.19), 0.5, 0.3, 0.0);
  put(pot(0.1, 0.17), 0.22, 0.31, 0.02, Math.PI / 2);
  s.push(at(solid(new THREE.BoxGeometry(0.38, 0.05, 0.25), 0x26282a, 0.6), 0.3, 0.905, 0.04));
  const soilTop = solid(new THREE.BoxGeometry(0.35, 0.012, 0.22), 0x35271d, 1);
  s.push(at(soilTop, 0.3, 0.93, 0.04));
  for (let i = 0; i < 8; i++) seedlings.push(new THREE.Vector3(0.3 - 0.13 + (i % 4) * 0.087, 0.936, 0.04 - 0.055 + Math.floor(i / 4) * 0.11));
  s.push(at(solid(roundedBox(0.5, 0.2, 0.32, 0.07, 3), 0xc7b28a, 0.85), -0.32, 0.335, 0.0));
  // trowel
  s.push(solid(bar(new THREE.Vector3(0.02, 0.895, 0.2), new THREE.Vector3(0.12, 0.895, 0.17), 0.014, 6), 0xa65a2e, 0.6));
  const blade = solid(new THREE.BoxGeometry(0.15, 0.006, 0.06), 0x9aa0a4, 0.35, true);
  blade.rotateY(0.29);
  s.push(at(blade, 0.2, 0.889, 0.147));
  parts.timber.push(...moved(t, cx, cz, 0));
  parts.solid.push(...moved(s, cx, cz, 0));
  parts.colliders.push(boxCollider(cx, 0.75, cz, len, 1.5, wid));
  return seedlings.map((p) => p.add(new THREE.Vector3(cx, 0, cz)));
}

/** Rain barrel on two sleepers, with a lid and a brass tap. */
export function waterButt(parts: Parts, cx: number, cz: number, r: () => number): void {
  const s: THREE.BufferGeometry[] = [];
  const t: THREE.BufferGeometry[] = [];
  for (const dz of [-0.14, 0.14]) t.push(at(board(0.72, 0.12, 0.12, WOOD.dark, r), 0, 0.06, dz));
  const pts = [
    [0.001, 0],
    [0.25, 0],
    [0.3, 0.1],
    [0.325, 0.45],
    [0.3, 0.82],
    [0.275, 0.9],
    [0.275, 0.93],
    [0.001, 0.93],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  s.push(at(solid(new THREE.LatheGeometry(pts, 18), 0x2b4a3b, 0.45), 0, 0.12, 0));
  for (const y of [0.3, 0.72]) s.push(at(solid(new THREE.CylinderGeometry(0.325, 0.325, 0.03, 18, 1, true), 0x1f3329, 0.5), 0, 0.12 + y, 0));
  s.push(at(solid(new THREE.CylinderGeometry(0.29, 0.29, 0.025, 18), 0x223a2f, 0.5), 0, 1.06, 0));
  s.push(at(solid(new THREE.CylinderGeometry(0.03, 0.04, 0.03, 8), 0x223a2f, 0.5), 0, 1.085, 0));
  s.push(solid(bar(new THREE.Vector3(0, 0.3, 0.29), new THREE.Vector3(0, 0.3, 0.38), 0.016, 6), 0xb08d3c, 0.35, true));
  s.push(solid(bar(new THREE.Vector3(0, 0.3, 0.37), new THREE.Vector3(0, 0.25, 0.37), 0.013, 6), 0xb08d3c, 0.35, true));
  s.push(solid(bar(new THREE.Vector3(-0.03, 0.325, 0.34), new THREE.Vector3(0.03, 0.325, 0.34), 0.006, 5), 0xb08d3c, 0.35, true));
  parts.timber.push(...moved(t, cx, cz, 0));
  parts.solid.push(...moved(s, cx, cz, 0));
  parts.colliders.push(cylinderCollider(cx, cz, 0.36, 1.1));
}

/** Galvanised watering can on the ground. */
export function wateringCan(parts: Parts, cx: number, cz: number, ry: number): void {
  const s: THREE.BufferGeometry[] = [];
  const zinc = 0xa3a9ab;
  s.push(at(solid(new THREE.CylinderGeometry(0.11, 0.115, 0.23, 14), zinc, 0.42, true), 0, 0.115, 0));
  s.push(solid(bar(new THREE.Vector3(0.09, 0.05, 0), new THREE.Vector3(0.36, 0.27, 0), 0.017, 7), zinc, 0.42, true));
  s.push(solid(bar(new THREE.Vector3(0.345, 0.258, 0), new THREE.Vector3(0.39, 0.295, 0), 0.036, 8), zinc, 0.42, true));
  const top = new THREE.TorusGeometry(0.085, 0.009, 5, 10, Math.PI);
  s.push(at(solid(top, zinc, 0.42, true), 0, 0.225, 0));
  const back = new THREE.TorusGeometry(0.08, 0.009, 5, 10, Math.PI);
  back.rotateZ(Math.PI / 2);
  s.push(at(solid(back, zinc, 0.42, true), -0.105, 0.125, 0));
  parts.solid.push(...moved(s, cx, cz, ry));
  parts.colliders.push(cylinderCollider(cx, cz, 0.16, 0.3));
}

/** Wheelbarrow half full of soil. */
export function wheelbarrow(parts: Parts, cx: number, cz: number, ry: number): void {
  const s: THREE.BufferGeometry[] = [];
  const tray = new THREE.BoxGeometry(0.9, 0.27, 0.62);
  const p = tray.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) < 0) {
      p.setX(i, p.getX(i) * 0.58 - 0.04);
      p.setZ(i, p.getZ(i) * 0.66);
    }
  tray.computeVertexNormals();
  tray.rotateZ(-0.06);
  s.push(at(solid(tray, 0x3f6b4c, 0.5), 0, 0.46, 0));
  const soil = new THREE.BoxGeometry(0.8, 0.05, 0.54);
  soil.rotateZ(-0.06);
  s.push(at(solid(soil, 0x35271d, 1), 0, 0.565, 0));
  const wheel = new THREE.CylinderGeometry(0.19, 0.19, 0.075, 16);
  wheel.rotateX(Math.PI / 2);
  s.push(at(solid(wheel, 0x1d1e20, 0.85), 0.62, 0.19, 0));
  const hub = new THREE.CylinderGeometry(0.07, 0.07, 0.085, 10);
  hub.rotateX(Math.PI / 2);
  s.push(at(solid(hub, 0xb9b24a, 0.5), 0.62, 0.19, 0));
  const steel = 0x8a8f92;
  for (const sz of [-1, 1]) {
    s.push(solid(bar(new THREE.Vector3(0.62, 0.19, sz * 0.06), new THREE.Vector3(-0.2, 0.34, sz * 0.24), 0.017, 6), steel, 0.45, true));
    s.push(solid(bar(new THREE.Vector3(-0.2, 0.34, sz * 0.24), new THREE.Vector3(-1.0, 0.56, sz * 0.3), 0.017, 6), steel, 0.45, true));
    s.push(solid(bar(new THREE.Vector3(-1.0, 0.56, sz * 0.3), new THREE.Vector3(-1.14, 0.585, sz * 0.3), 0.022, 6), 0x1d1e20, 0.8));
    s.push(solid(bar(new THREE.Vector3(-0.3, 0.37, sz * 0.25), new THREE.Vector3(-0.36, 0, sz * 0.27), 0.015, 6), steel, 0.45, true));
  }
  parts.solid.push(...moved(s, cx, cz, ry));
  parts.colliders.push(boxCollider(cx - Math.cos(ry) * 0.2, 0.35, cz + Math.sin(ry) * 0.2, 1.7, 0.7, 0.7, ry));
}

/** Slatted compost bin with compost inside. */
export function compostBin(parts: Parts, cx: number, cz: number, r: () => number): void {
  const t: THREE.BufferGeometry[] = [];
  const w = 1.1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.push(at(post(0.92, 0.08, 0.08, WOOD.dark, r), sx * (w / 2 - 0.04), 0, sz * (w / 2 - 0.04)));
  for (let i = 0; i < 4; i++) {
    const y = 0.13 + i * 0.21;
    for (const sg of [-1, 1]) {
      t.push(at(board(w, 0.15, 0.022, WOOD.rail, r), 0, y, sg * (w / 2 + 0.005)));
      t.push(at(board(w, 0.15, 0.022, WOOD.rail, r), sg * (w / 2 + 0.005), y, 0, Math.PI / 2));
    }
  }
  const heap = new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  heap.scale(0.82, 0.55, 0.82);
  parts.solid.push(...moved([at(solid(heap, 0x30251c, 1), 0, 0.42, 0), at(solid(new THREE.BoxGeometry(w - 0.1, 0.44, w - 0.1), 0x2b211a, 1), 0, 0.22, 0)], cx, cz, 0));
  parts.timber.push(...moved(t, cx, cz, 0));
  parts.colliders.push(boxCollider(cx, 0.5, cz, w + 0.1, 1.0, w + 0.1));
}

/** A flat stepping stone. */
export function steppingStone(parts: Parts, x: number, z: number, r: () => number): void {
  const rad = 0.24 + r() * 0.07;
  const g = new THREE.CylinderGeometry(rad * 0.93, rad, 0.045, 7);
  g.scale(0.85 + r() * 0.4, 1, 0.8 + r() * 0.3);
  g.rotateY(r() * 6);
  const grey = new THREE.Color(0x9c978d).multiplyScalar(0.85 + r() * 0.3);
  parts.solid.push(at(solid(g, grey, 0.95), x, 0.036, z));
}

/** A trellis of bamboo canes standing along z at x, from zA to zB, with green stems twining up some canes. */
export function trellis(parts: Parts, x: number, zA: number, zB: number, y0: number, y1: number, r: () => number): void {
  const s = parts.solid;
  const cane = 0xc9b26c;
  const n = Math.round((zB - zA) / 0.36);
  for (let i = 0; i <= n; i++) {
    const z = zA + ((zB - zA) * i) / n;
    s.push(solid(bar(new THREE.Vector3(x + (r() - 0.5) * 0.03, y0 - 0.1, z), new THREE.Vector3(x + (r() - 0.5) * 0.03, y1 + r() * 0.12, z), 0.013, 6), cane, 0.55));
    if (i % 2 === 0) {
      // a twining stem
      let prev = new THREE.Vector3(x + 0.03, y0, z);
      for (let k = 1; k <= 12; k++) {
        const a = k * 1.25;
        const next = new THREE.Vector3(x + Math.cos(a) * 0.03, y0 + ((y1 - y0) * k) / 12, z + Math.sin(a) * 0.03);
        s.push(solid(bar(prev, next, 0.0055, 4), 0x5c8a42, 0.7));
        prev = next;
      }
    }
  }
  for (const f of [0.28, 0.62, 0.96]) s.push(solid(bar(new THREE.Vector3(x + 0.015, y0 + (y1 - y0) * f, zA - 0.12), new THREE.Vector3(x + 0.015, y0 + (y1 - y0) * f, zB + 0.12), 0.012, 6), cane, 0.55));
  for (const z of [zA - 0.06, zB + 0.06]) parts.timber.push(at(post(y1 - y0 + 0.12, 0.045, 0.045, WOOD.dark, r), x - 0.03, y0 - 0.08, z));
}
