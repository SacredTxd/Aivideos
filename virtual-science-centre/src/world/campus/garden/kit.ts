// Shared materials and small geometry helpers for the herb garden and the playground.
// Two materials carry almost everything: `timber` (wood grain, tinted by vertex colour) and `solid`
// (plain vertex colour, with roughness and metalness packed into the colour's alpha), so each area
// draws its static parts in two calls.
import * as THREE from 'three';
import { tint } from '../../../core/geo';
import { clamp } from '../../../core/math';
import { fbm, fieldTex, normalTex } from '../../../core/textures';
import type { Ctx } from '../../../core/types';

export interface Kit {
  /** wood grain; geometry needs uv and a 3-part colour (use board, post or log) */
  timber: THREE.MeshStandardMaterial;
  /** plain colour; geometry needs a 4-part colour made by solid() and no uv */
  solid: THREE.MeshStandardMaterial;
}

const kits = new WeakMap<Ctx, Kit>();

/** One kit per app, shared by both areas. */
export function kitFor(ctx: Ctx): Kit {
  let kit = kits.get(ctx);
  if (!kit) {
    kit = { timber: timberMaterial(), solid: solidMaterial() };
    kits.set(ctx, kit);
  }
  return kit;
}

/** metres of board one tile of the wood texture covers, along and across the grain */
const GRAIN_U = 1.2;
const GRAIN_V = 0.3;

function timberMaterial(): THREE.MeshStandardMaterial {
  const N = 512;
  const grain = fbm(N, 7, { oct: 4, fx: 2, fy: 36, gain: 0.55 });
  const blot = fbm(N, 19, { oct: 3, fx: 3, fy: 3 });
  const map = fieldTex(
    grain,
    N,
    (v, x, y) => {
      const s = 0.66 + v * 0.4 + (blot[y * N + x] - 0.5) * 0.16;
      return [Math.min(255, s * 252), Math.min(255, s * 246), Math.min(255, s * 234)];
    },
    { repeat: [1, 1] },
  );
  return new THREE.MeshStandardMaterial({ map, normalMap: normalTex(grain, N, 2.6, [1, 1]), vertexColors: true, roughness: 0.84, metalness: 0 });
}

function solidMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      #ifdef USE_COLOR_ALPHA
        metalnessFactor = step(0.5, vColor.a);
        roughnessFactor = clamp((vColor.a - 0.5 * metalnessFactor) / 0.49, 0.04, 1.0);
      #endif`,
    );
  };
  m.customProgramCacheKey = () => 'campus-solid';
  return m;
}

/** Paint a geometry for the solid material: colour, roughness 0..1, and whether it is bare metal. */
export function solid<T extends THREE.BufferGeometry>(g: T, colour: THREE.ColorRepresentation, rough = 0.7, metal = false): T {
  const c = new THREE.Color(colour);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 4);
  const packed = (metal ? 0.5 : 0) + clamp(rough, 0.04, 1) * 0.49;
  for (let i = 0; i < n; i++) {
    a[i * 4] = c.r;
    a[i * 4 + 1] = c.g;
    a[i * 4 + 2] = c.b;
    a[i * 4 + 3] = packed;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 4));
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/** A sawn board for the timber material: a box lying along x, with the grain running along its length. */
export function board(len: number, h: number, d: number, colour: THREE.ColorRepresentation, r: () => number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(len, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const ou = r() * 7;
  const ov = r() * 7;
  // box faces come in the order +x, -x, +y, -y, +z, -z, four vertices each
  const size: [number, number][] = [[d, h], [d, h], [len, d], [len, d], [len, h], [len, h]];
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, ou + (uv.getX(i) * size[f][0]) / GRAIN_U, ov + (uv.getY(i) * size[f][1]) / GRAIN_V);
    }
  return tint(g, new THREE.Color(colour).multiplyScalar(0.9 + r() * 0.2));
}

/** An upright post for the timber material, standing on y = 0: w wide (x), d deep (z). */
export function post(height: number, w: number, d: number, colour: THREE.ColorRepresentation, r: () => number): THREE.BufferGeometry {
  const g = board(height, w, d, colour, r);
  g.rotateZ(Math.PI / 2);
  g.translate(0, height / 2, 0);
  return g;
}

/** A round log for the timber material, standing on y = 0, with the grain running up it. */
export function log(radius: number, height: number, colour: THREE.ColorRepresentation, r: () => number, sides = 12): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(radius * 0.96, radius, height, sides, 1);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const ou = r() * 7;
  const ov = r() * 7;
  const girth = Math.PI * 2 * radius;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    // swap so the grain (which runs along u) runs up the log
    uv.setXY(i, ou + (v * height) / GRAIN_U, ov + (u * girth) / GRAIN_V);
  }
  g.translate(0, height / 2, 0);
  return tint(g, new THREE.Color(colour).multiplyScalar(0.9 + r() * 0.2));
}

/** A round bar between two points, for the solid material once painted with solid(). */
export function bar(a: THREE.Vector3, b: THREE.Vector3, radius: number, sides = 8): THREE.BufferGeometry {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const g = new THREE.CylinderGeometry(radius, radius, len, sides, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}

/** Move a list of geometries from local space to the world: turn about y, then shift. */
export function moved(list: THREE.BufferGeometry[], x: number, z: number, ry = 0, y = 0): THREE.BufferGeometry[] {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  for (const g of list) g.applyMatrix4(m);
  return list;
}

/** Darken vertex colours close to the ground, as damp and dirt do. Run on a merged geometry. */
export function weather<T extends THREE.BufferGeometry>(g: T, height = 0.35, k = 0.7): T {
  const p = g.attributes.position;
  const c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const f = k + (1 - k) * clamp(p.getY(i) / height, 0, 1);
    c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
  }
  return g;
}

/** A flat rectangle on the ground with uvs in metres divided by the tile size, facing up. */
export function groundRect(minX: number, maxX: number, minZ: number, maxZ: number, y: number, tile: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
  g.rotateX(-Math.PI / 2);
  g.translate((minX + maxX) / 2, y, (minZ + maxZ) / 2);
  return worldUv(g, tile);
}

/** Give a flat ground geometry uvs from its world position, so neighbouring pieces share one pattern. */
export function worldUv<T extends THREE.BufferGeometry>(g: T, tile: number): T {
  const p = g.attributes.position;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
  return g;
}

/** A flat disc or ring on the ground (inner = 0 for a disc), with world uvs. */
export function groundDisc(cx: number, cz: number, outer: number, y: number, tile: number, inner = 0, sides = 56): THREE.BufferGeometry {
  const g = inner > 0 ? new THREE.RingGeometry(inner, outer, sides, 1) : new THREE.CircleGeometry(outer, sides);
  g.rotateX(-Math.PI / 2);
  g.translate(cx, y, cz);
  return worldUv(g, tile);
}
