// Building pieces the hotel is put together from: walls with openings in them, arches, shutters and painted windows.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import { rng } from '../../core/math';
import { fbm, fieldTex, normalTex } from '../../core/textures';
import type { Batch, Colour } from '../campus/base/kit';
import { glowAtNight } from '../night';

export const CREAM = 0xf3ead8;
export const WHITE = 0xfbf8f0;
export const PLUM = 0x5a3f70;
export const DARK_WOOD = 0x5a3322;
export const WOOD = 0x8a5532;
export const BRASS = 0xd2a245;
export const TERRACOTTA = 0xb8623c;

/** Smooth lime plaster, painted: pale, with only a trace of the trowel. The hotel's walls, joinery and linen all use it. */
export function plaster(): THREE.MeshStandardMaterial {
  const N = 256;
  const f = fbm(N, 77, { oct: 5, fx: 4, fy: 4 });
  const map = fieldTex(f, N, (v) => {
    const c = 240 + v * 15;
    return [c, c * 0.995, c * 0.985];
  });
  const m = new THREE.MeshStandardMaterial({ map, normalMap: normalTex(f, N, 0.5), normalScale: new THREE.Vector2(0.35, 0.35), vertexColors: true, roughness: 0.72, metalness: 0 });
  m.name = 'hotel-plaster';
  return m;
}

/** How bright the rooms are for somebody who looks in from outside, where no lamp of theirs is lit: 0 by day and indoors. */
export const LOOK_IN = { value: 0 };
/** A material of the rooms that seems lit by warm lamps when it is seen from the dark court. */
export function warmFromOutside(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLookIn = LOOK_IN;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLookIn;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.72, 0.42 ) * uLookIn;');
  };
  m.customProgramCacheKey = () => 'hotel-look-in';
  return m;
}

/** An opening in a wall: from one end to the other along it, and the heights of its sill and its head. */
export interface Opening {
  from: number;
  to: number;
  sill?: number;
  head: number;
}

/**
 * A straight wall, `along` x or z from `a` to `b`, with its middle line at `at`, from y0 to y1. The parts beside, over
 * and under each opening are boxes; each is solid to walk into, and a window (an opening with a sill) is too.
 */
export function wall(batch: Batch, colliders: THREE.BufferGeometry[] | null, along: 'x' | 'z', at: number, a: number, b: number, y0: number, y1: number, thick: number, colour: Colour, openings: Opening[] = []): void {
  const put = (from: number, to: number, lo: number, hi: number, seen = true) => {
    if (to - from < 0.01 || hi - lo < 0.01) return;
    const mid = (from + to) / 2;
    const y = (lo + hi) / 2;
    const box: [number, number, number] = along === 'x' ? [to - from, hi - lo, thick] : [thick, hi - lo, to - from];
    const [x, z] = along === 'x' ? [mid, at] : [at, mid];
    if (seen) batch.box(...box, x, y, z, colour);
    colliders?.push(boxCollider(x, y, z, ...box));
  };
  let from = a;
  for (const o of [...openings].sort((p, q) => p.from - q.from)) {
    put(from, o.from, y0, y1);
    put(o.from, o.to, o.head, y1);
    if (o.sill !== undefined) {
      put(o.from, o.to, y0, o.sill);
      put(o.from, o.to, o.sill, o.head, false);
    }
    from = o.to;
  }
  put(from, b, y0, y1);
}

/** The stretches of a run from a to b that no opening takes. */
export function between(a: number, b: number, openings: { from: number; to: number }[]): [number, number][] {
  const out: [number, number][] = [];
  let from = a;
  for (const o of [...openings].sort((p, q) => p.from - q.from)) {
    if (o.from - from > 0.02) out.push([from, o.from]);
    from = Math.max(from, o.to);
  }
  if (b - from > 0.02) out.push([from, b]);
  return out;
}

/** The outline of a wall from u0 to u1 and up to `top`, with round-headed arches standing on the ground. */
function arcadeShape(u0: number, u1: number, top: number, arches: { from: number; to: number; spring: number }[]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(u0, 0);
  s.lineTo(u0, top);
  s.lineTo(u1, top);
  s.lineTo(u1, 0);
  for (const a of [...arches].sort((p, q) => q.from - p.from)) {
    const r = (a.to - a.from) / 2;
    s.lineTo(a.to, 0);
    s.lineTo(a.to, a.spring);
    s.absarc(a.from + r, a.spring, r, 0, Math.PI, false);
    s.lineTo(a.from, 0);
  }
  s.closePath();
  return s;
}

/** A wall with arches along z, its outer face at x and `deep` metres thick towards +x. */
export function arcade(batch: Batch, colliders: THREE.BufferGeometry[], x: number, deep: number, z0: number, z1: number, top: number, arches: { from: number; to: number; spring: number }[], colour: Colour): void {
  const g = new THREE.ExtrudeGeometry(arcadeShape(z0, z1, top, arches), { depth: deep, bevelEnabled: false, curveSegments: 10 });
  // the outline's own x runs along z, and it is given its depth back towards the court
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(x + deep, 0, 0));
  batch.add(g, colour);
  for (const [a, b] of between(z0, z1, arches)) colliders.push(boxCollider(x + deep / 2, top / 2, (a + b) / 2, deep, top, b - a));
  for (const a of arches) {
    const y = a.spring + (a.to - a.from) * 0.35;
    colliders.push(boxCollider(x + deep / 2, (y + top) / 2, (a.from + a.to) / 2, deep, top - y, a.to - a.from));
  }
}

/* ------------------------------------------------------------------ painted windows */

const COLS = 4;
const ROWS = 2;
/** the first six cells are windows, some lit at night and some dark; then a louvred shutter and a plain lit pane */
const SHUTTER = 6;
const CELL = { w: 128, h: 256 };

/** All the hotel's upper windows and its shutters: one mesh, whose lit panes come on at night. */
export class PaintedWindows {
  private pos: number[] = [];
  private nor: number[] = [];
  private uvs: number[] = [];
  private next = rng(4711);

  private quad(w: number, h: number, x: number, y: number, z: number, yaw: number, cell: number): void {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
    g.rotateY(yaw);
    g.translate(x, y, z);
    const col = cell % COLS;
    const row = Math.floor(cell / COLS);
    const e = 0.004;
    for (let i = 0; i < g.attributes.position.count; i++) {
      this.pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
      this.nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      this.uvs.push((col + e + g.attributes.uv.getX(i) * (1 - 2 * e)) / COLS, 1 - (row + 1 - e - g.attributes.uv.getY(i) * (1 - 2 * e)) / ROWS);
    }
    g.dispose();
  }

  /** A window, or a glazed door, whose foot is at y; yaw is the way it faces. */
  window(w: number, h: number, x: number, y: number, z: number, yaw: number): void {
    this.quad(w, h, x, y + h / 2, z, yaw, Math.floor(this.next() * SHUTTER));
  }

  /** A pair of shutters folded back against the wall either side of an opening w wide. */
  shutters(w: number, h: number, x: number, y: number, z: number, yaw: number, leaf = w / 2): void {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    for (const side of [-1, 1]) {
      const d = side * (w / 2 + leaf / 2 + 0.05);
      this.quad(leaf, h, x + d * c, y + h / 2, z - d * s, yaw, SHUTTER);
    }
  }

  build(name: string): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    const sheet = (paint: (c: CanvasRenderingContext2D, cell: number, w: number, h: number) => void): THREE.CanvasTexture => {
      const canvas = document.createElement('canvas');
      canvas.width = COLS * CELL.w;
      canvas.height = ROWS * CELL.h;
      const c = canvas.getContext('2d')!;
      for (let i = 0; i < COLS * ROWS; i++) {
        c.save();
        c.translate((i % COLS) * CELL.w, Math.floor(i / COLS) * CELL.h);
        c.beginPath();
        c.rect(0, 0, CELL.w, CELL.h);
        c.clip();
        paint(c, i, CELL.w, CELL.h);
        c.restore();
      }
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const bars = (c: CanvasRenderingContext2D, w: number, h: number, colour: string) => {
      c.fillStyle = colour;
      c.fillRect(0, 0, 8, h);
      c.fillRect(w - 8, 0, 8, h);
      c.fillRect(0, 0, w, 9);
      c.fillRect(0, h - 9, w, 9);
      c.fillRect(w / 2 - 5, 0, 10, h);
      for (const y of [0.24, 0.5, 0.75]) c.fillRect(0, h * y - 3, w, 6);
    };
    const curtains = (c: CanvasRenderingContext2D, cell: number, w: number, h: number, colour: string) => {
      const open = [0.2, 0.34, 0.12, 0.28, 0.46, 0.24][cell] * w;
      c.fillStyle = colour;
      for (const right of [0, 1]) {
        c.beginPath();
        c.moveTo(right * w, 0);
        c.lineTo(right ? w - open * 1.15 : open * 1.15, 0);
        c.quadraticCurveTo(right ? w - open * 0.95 : open * 0.95, h * 0.5, right ? w - open * 0.7 : open * 0.7, h);
        c.lineTo(right * w, h);
        c.fill();
      }
    };
    const map = sheet((c, i, w, h) => {
      if (i === SHUTTER) {
        c.fillStyle = '#5a3f70';
        c.fillRect(0, 0, w, h);
        for (const [y0, y1] of [[0.05, 0.47], [0.53, 0.95]])
          for (let y = y0 * h; y < y1 * h; y += 9) {
            c.fillStyle = '#3c284d';
            c.fillRect(16, y, w - 32, 3.4);
            c.fillStyle = '#7c5f96';
            c.fillRect(16, y + 3.4, w - 32, 2);
          }
        return;
      }
      const sky = c.createLinearGradient(0, 0, w * 0.4, h);
      sky.addColorStop(0, '#8fb0c8');
      sky.addColorStop(0.45, '#5f7f98');
      sky.addColorStop(1, '#344656');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      if (i < SHUTTER) curtains(c, i, w, h, 'rgba(236, 226, 205, 0.75)');
      bars(c, w, h, '#f4efe2');
    });
    const lit = [1, 0.85, 0, 1, 0.55, 0.12];
    const glow = sheet((c, i, w, h) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
      if (i === SHUTTER) return;
      const k = lit[i] ?? 1;
      if (!k) return;
      const g = c.createRadialGradient(w / 2, h * 0.3, 4, w / 2, h * 0.42, h * 0.75);
      g.addColorStop(0, `rgba(255, 222, 158, ${k})`);
      g.addColorStop(1, `rgba(214, 128, 58, ${k * 0.8})`);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      if (i < SHUTTER) curtains(c, i, w, h, `rgba(150, 84, 44, ${0.55 * k})`);
      bars(c, w, h, '#1c120c');
    });
    const material = glowAtNight(new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: glow, roughness: 0.32, metalness: 0.1 }), 0, 1.15);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    this.pos = this.nor = this.uvs = [];
    return mesh;
  }
}
