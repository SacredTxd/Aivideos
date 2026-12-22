// The sea outside the bow window, from the surface down to the vent field. It is drawn only while the cabin is
// under water. The whole of it hangs in one group that slides upwards as the submarine goes down, so the cabin
// never has to move. Heights are in metres of scenery below the surface (see sceneryOf in dive.ts): the top
// 30 m are full size, the deep water is squeezed.
//
// From the top: the underside of the surface, a reef wall with a shelf of corals level with the 15 m stop,
// bare rock with sea fans and jellyfish in the twilight zone, glowing specks in the dark, and at the bottom
// a field of vent chimneys with tube worms, 6 to 10 m ahead of the window.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { clamp, rng, smooth } from '../../core/math';
import { canvasTex, glowTex } from '../../core/textures';
import { makeNoise } from '../campus/base/kit';
import { SCENERY_DEPTH } from './dive';
import { floodLit } from './floodlight';
import { SUB, WINDOW } from './layout';

/** height of the middle of the bow window */
export const EYE = (WINDOW.minY + WINDOW.maxY) / 2;
/** the seabed lies this far below the middle of the window when the submarine is at the vent field */
const BED = SCENERY_DEPTH + 3.6;

export interface Sea {
  object: THREE.Group;
  /**
   * scenery: metres of drawn sea above the cabin. light: how much sunlight is left, 0..1. lamp: the
   * floodlights are on.
   */
  update(scenery: number, t: number, dt: number, light: number, lamp: boolean): void;
  dispose(): void;
}

const noise = makeNoise(4711);

/** how far the coral shelf juts out from the wall towards the window */
const SHELF = 6.4;

/** How far west of the window the rock wall stands at a depth. The shelf at 16 to 17 m holds the coral garden. */
function wallDistance(s: number): number {
  if (s < 16) return 11;
  if (s < 17) return 11 - SHELF * (s - 16);
  if (s < 24) return 11 - SHELF + ((SHELF - 2) * (s - 17)) / 7;
  if (s < 60) return 9 + (4 * (s - 24)) / 36;
  return 13 + 12 * smooth(96, 118, s);
}

function wallX(z: number, s: number): number {
  const calm = 1 - 0.75 * smooth(14.6, 15.6, s) * (1 - smooth(17.2, 18.4, s));
  const bump = (noise(z * 0.2 + 3, s * 0.2, 3) - 0.5) * 2.6 + (noise(z * 0.85, s * 0.85 + 9, 2) - 0.5) * 0.7;
  return WINDOW.x - wallDistance(s) - bump * calm;
}

/** height of the top of the shelf, in metres of scenery, under a point on it */
const shelfTop = (x: number): number => 16 + clamp((11 - (WINDOW.x - x)) / SHELF, 0, 1);

const _c = new THREE.Color();
const _d = new THREE.Color();
function rockColour(s: number, z: number, out: number[]): void {
  const n = noise(z * 0.31 + 20, s * 0.31, 2);
  if (s < 32) _c.set(0x8f8a76).lerp(_d.set(n > 0.62 ? 0xb07a86 : 0x6f8068), clamp((n - 0.35) * 2.2, 0, 1) * 0.7);
  else if (s < 92) _c.set(0x6a6964).lerp(_d.set(0x47494f), smooth(32, 92, s)).multiplyScalar(0.85 + n * 0.3);
  else _c.set(0x3b3c41).lerp(_d.set(0x6a4a2c), clamp((n - 0.55) * 3, 0, 1) * smooth(100, 118, s)).multiplyScalar(0.85 + n * 0.3);
  out.push(_c.r, _c.g, _c.b);
}

/** One strip of the rock wall between two rows of depths, as its own mesh so strips out of view are not drawn. */
function wallStrip(rows: number[], zs: number[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const corner = (z: number, s: number) => {
    pos.push(wallX(z, s), -s, z);
    rockColour(s, z, col);
  };
  for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k + 1 < zs.length; k++) {
    const [s0, s1, z0, z1] = [rows[r], rows[r + 1], zs[k], zs[k + 1]];
    // wound so the faces look east, towards the window
    corner(z0, s0);
    corner(z1, s1);
    corner(z0, s1);
    corner(z0, s0);
    corner(z1, s0);
    corner(z1, s1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function bedHeight(x: number, z: number): number {
  return -BED + (noise(x * 0.18, z * 0.18 + 40, 3) - 0.5) * 0.9;
}

function seabed(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const corner = (x: number, z: number) => {
    pos.push(x, bedHeight(x, z), z);
    const n = noise(x * 0.4 + 8, z * 0.4, 2);
    _c.set(0x34363b).lerp(_d.set(n > 0.6 ? 0x6e5a2e : 0x4a3a30), clamp((n - 0.42) * 2.4, 0, 1) * 0.8);
    col.push(_c.r, _c.g, _c.b);
  };
  const x0 = WINDOW.x + 1;
  for (let i = 0; i < 16; i++) for (let k = 0; k < 28; k++) {
    const [xa, xb, za, zb] = [x0 - i * 1.8, x0 - (i + 1) * 1.8, -26 + k * 2, -24 + k * 2];
    corner(xa, za);
    corner(xb, zb);
    corner(xa, zb);
    corner(xa, za);
    corner(xb, za);
    corner(xb, zb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** strip a primitive down to what the reef material needs, and paint it */
export function part(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', src.attributes.position);
  out.setAttribute('normal', src.attributes.normal);
  return tint(out, colour);
}

export const CORAL = [0xc8372d, 0xe07b2e, 0xe86a9a, 0x8456b8, 0xe5c33a, 0x5fae6a, 0xd8e6ea, 0xb5553c];
const PALE = [0xd8e0e2, 0xc9c2b0, 0xe6d9c0, 0xb9c8d4];

/** One coral or sponge, standing on the origin and growing up the y axis. */
export function coral(kind: number, size: number, colour: number, rnd: () => number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  if (kind === 0) {
    // branching coral
    const n = 6 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const len = size * (0.45 + rnd() * 0.5);
      out.push(part(place(place(new THREE.ConeGeometry(0.055 * size, len, 5, 1, true), 0, len / 2, 0), 0, 0, 0, (rnd() - 0.5) * 1.3, rnd() * 6.28, (rnd() - 0.5) * 1.3), colour));
    }
  } else if (kind === 1) {
    // boulder coral
    out.push(part(place(new THREE.IcosahedronGeometry(size * 0.42, 1), 0, size * 0.2, 0, 0, rnd() * 6.28, 0, [1, 0.7, 1]), colour));
  } else if (kind === 2) {
    // table coral
    const hgt = size * (0.3 + rnd() * 0.3);
    out.push(part(place(new THREE.CylinderGeometry(0.07 * size, 0.12 * size, hgt, 5), 0, hgt / 2, 0), 0x9a8f7c));
    out.push(part(place(new THREE.CylinderGeometry(size * 0.62, size * 0.5, 0.07, 9), 0, hgt, 0, (rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25), colour));
  } else if (kind === 3) {
    // tube sponges
    const n = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const hgt = size * (0.4 + rnd() * 0.6);
      out.push(part(place(place(new THREE.CylinderGeometry(0.1 * size, 0.065 * size, hgt, 6, 1, true), 0, hgt / 2, 0), (rnd() - 0.5) * 0.3 * size, 0, (rnd() - 0.5) * 0.3 * size, (rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4), colour));
    }
  } else {
    // sea fan
    out.push(part(place(new THREE.CircleGeometry(size * 0.75, 7, 0.45, 2.24), 0, 0, 0, 0, rnd() * 6.28, 0), colour));
    out.push(part(place(new THREE.CylinderGeometry(0.02 * size, 0.035 * size, size * 0.3, 4), 0, size * 0.12, 0), 0x5a3a30));
  }
  return out;
}

function corals(): { reef: THREE.BufferGeometry; deep: THREE.BufferGeometry } {
  const rnd = rng(77);
  const reef: THREE.BufferGeometry[] = [];
  const deep: THREE.BufferGeometry[] = [];
  const put = (into: THREE.BufferGeometry[], pieces: THREE.BufferGeometry[], x: number, y: number, z: number, lean: number) => {
    for (const g of pieces) into.push(place(g, x, y, z, 0, 0, lean));
  };
  // the garden on the shelf, level with the reef stop
  for (let i = 0; i < 230; i++) {
    const d = 11 - SHELF + 0.35 + rnd() * (SHELF - 0.6);
    const z = -15 + rnd() * 32;
    const x = WINDOW.x - d;
    const kind = Math.floor(rnd() * 5);
    put(reef, coral(kind, 0.35 + rnd() * rnd() * 0.85, CORAL[Math.floor(rnd() * CORAL.length)], rnd), x, -shelfTop(x) - 0.1, z, 0);
  }
  // growing out of the cliff above and below the shelf
  for (let i = 0; i < 95; i++) {
    const s = i < 60 ? 2.5 + rnd() * 12.5 : 18.5 + rnd() * 12;
    const z = -16 + rnd() * 34;
    const kind = [4, 3, 1, 4, 0][Math.floor(rnd() * 5)];
    put(reef, coral(kind, 0.5 + rnd() * 0.8, CORAL[Math.floor(rnd() * CORAL.length)], rnd), wallX(z, s) + 0.05, -s, z, -0.9 - rnd() * 0.4);
  }
  // pale sponges and fans in the twilight zone, fewer the deeper it goes
  for (let i = 0; i < 46; i++) {
    const s = 31 + rnd() * rnd() * 62;
    const z = -14 + rnd() * 30;
    put(deep, coral(rnd() < 0.5 ? 4 : 3, 0.6 + rnd() * 0.8, PALE[Math.floor(rnd() * PALE.length)], rnd), wallX(z, s) + 0.05, -s, z, -0.9 - rnd() * 0.4);
  }
  return { reef: merge(reef), deep: merge(deep) };
}

/** where the vent chimneys stand: x, z, height, girth. The window's south half looks straight at the tallest. */
const CHIMNEYS: [number, number, number, number][] = [
  [-116.2, 3.4, 4.4, 0.62],
  [-117.6, 5.6, 2.7, 0.5],
  [-114.9, 5.9, 1.7, 0.4],
  [-118.6, 0.6, 3.3, 0.55],
  [-120.4, 7.4, 5.2, 0.7],
  [-115.6, -2.6, 1.4, 0.42],
  [-121.5, -4.5, 3.8, 0.6],
];

function vents(): THREE.BufferGeometry {
  const rnd = rng(2000);
  const out: THREE.BufferGeometry[] = [];
  for (const [x, z, hgt, r] of CHIMNEYS) {
    const y0 = bedHeight(x, z) - 0.2;
    out.push(part(place(new THREE.ConeGeometry(r * 2.6, 0.9, 9), x, y0 + 0.45, z, 0, rnd() * 6, 0), 0x2f2b2a));
    const n = Math.max(3, Math.round(hgt / 0.7));
    let px = x;
    let pz = z;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const seg = hgt / n;
      const r0 = r * (1 - 0.55 * t) * (0.85 + rnd() * 0.35);
      const r1 = r * (1 - 0.55 * (t + 1 / n)) * (0.8 + rnd() * 0.3);
      _c.set(0x2f2b2a).lerp(_d.set(rnd() < 0.5 ? 0x8c6b2f : 0xa8923a), clamp(t * 1.2 - 0.2 + rnd() * 0.3, 0, 1) * 0.8);
      out.push(part(place(new THREE.CylinderGeometry(r1, r0, seg * 1.08, 8, 1, i < n - 1), px, y0 + 0.2 + seg * (i + 0.5), pz, (rnd() - 0.5) * 0.14, rnd() * 6, (rnd() - 0.5) * 0.14), _c.getHex()));
      px += (rnd() - 0.5) * 0.12;
      pz += (rnd() - 0.5) * 0.12;
    }
    // tube worms round the foot of the chimney: white tubes with red plumes
    const worms = hgt > 2.5 ? 24 : 14;
    for (let i = 0; i < worms; i++) {
      const a = rnd() * 6.28;
      const d = r * 1.5 + rnd() * 1.1;
      const wx = x + Math.cos(a) * d;
      const wz = z + Math.sin(a) * d;
      const len = 0.35 + rnd() * 0.7;
      const wy = bedHeight(wx, wz) - 0.05;
      const tilt = (rnd() - 0.5) * 0.5;
      out.push(part(place(place(new THREE.CylinderGeometry(0.028, 0.036, len, 5, 1, true), 0, len / 2, 0), wx, wy, wz, tilt, 0, tilt * 0.6), 0xe9e4d8));
      out.push(part(place(new THREE.IcosahedronGeometry(0.05, 0), wx - Math.sin(tilt * 0.6) * len, wy + len * Math.cos(tilt), wz + Math.sin(tilt) * len), 0xb3202a));
    }
  }
  // beds of mussels between the chimneys
  for (let i = 0; i < 70; i++) {
    const x = -113.5 - rnd() * 8;
    const z = -6 + rnd() * 15;
    out.push(part(place(new THREE.IcosahedronGeometry(0.09 + rnd() * 0.06, 0), x, bedHeight(x, z) + 0.03, z, 0, rnd() * 6, 0, [1.5, 0.7, 1]), rnd() < 0.5 ? 0x6e5a2e : 0x3c3a40));
  }
  return merge(out);
}

/** Dark water billowing up from the three tallest chimneys: tapered sleeves with a puff pattern that slides upwards. */
function plumes(): THREE.BufferGeometry {
  const out: THREE.BufferGeometry[] = [];
  for (const [x, z, hgt, r] of CHIMNEYS) {
    if (hgt < 3) continue;
    const len = 7.5;
    const g = new THREE.CylinderGeometry(r * 2.6, r * 0.42, len, 10, 6, true).toNonIndexed();
    const p = g.attributes.position;
    const rgba = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / len + 0.5;
      rgba.set([0.05, 0.05, 0.06, 0.92 * (1 - smooth(0.25, 1, t)) * smooth(0, 0.06, t)], i * 4);
      // lean with a slow current
      p.setZ(i, p.getZ(i) - t * t * 1.6);
    }
    g.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
    out.push(place(g, x, bedHeight(x, z) + hgt + len / 2 - 0.1, z));
  }
  return merge(out);
}

export function fishShape(): THREE.BufferGeometry {
  const body = place(new THREE.SphereGeometry(0.5, 6, 4), 0, 0, 0, 0, 0, 0, [1, 0.5, 0.26]);
  const tail = place(new THREE.ConeGeometry(0.28, 0.42, 3), -0.62, 0, 0, 0, 0, -Math.PI / 2, [1, 1, 0.12]);
  return merge([part(body, 0xffffff), part(tail, 0xd8d8d8)]);
}

function jellyShape(): THREE.BufferGeometry {
  const out = [part(new THREE.SphereGeometry(0.3, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    out.push(part(place(new THREE.BoxGeometry(0.02, 0.75, 0.02), Math.cos(a) * 0.17, -0.36, Math.sin(a) * 0.17), 0xdfeaff));
  }
  return merge(out);
}

interface School {
  from: number;
  n: number;
  cx: number;
  s: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  size: number;
}

export function buildSea(): Sea {
  const object = new THREE.Group();
  object.name = 'ocean-sea';
  const scroll = new THREE.Group();
  object.add(scroll);
  const owned: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => {
    owned.push(x);
    return x;
  };
  /** things with a depth range: drawn only while the cabin is near them */
  const ranged: { o: THREE.Object3D; top: number; bottom: number }[] = [];
  const add = (o: THREE.Object3D, top: number, bottom: number) => {
    scroll.add(o);
    ranged.push({ o, top, bottom });
  };

  // lit only by what is left of the sunlight and by the floodlights: no reflections of the sky down here
  const rock = keep(floodLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0, flatShading: true })));
  const life = keep(floodLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0, flatShading: true, side: THREE.DoubleSide })));

  /* ---- the underside of the surface ---- */
  const ripples = keep(
    canvasTex(
      256,
      256,
      (c, w, hh) => {
        c.fillStyle = '#58b9d6';
        c.fillRect(0, 0, w, hh);
        const r = rng(5);
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 90; i++) {
          const x = r() * w;
          const y = r() * hh;
          const rad = 10 + r() * 26;
          for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, hh], [0, -hh]]) {
            const g = c.createRadialGradient(x + ox, y + oy, rad * 0.55, x + ox, y + oy, rad);
            g.addColorStop(0, 'rgba(255,255,255,0)');
            g.addColorStop(0.8, 'rgba(220,250,255,0.2)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g;
            c.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
          }
        }
      },
      { repeat: [16, 16] },
    ),
  );
  const top = new THREE.PlaneGeometry(150, 150);
  top.rotateX(Math.PI / 2);
  const surfaceMat = keep(new THREE.MeshBasicMaterial({ map: ripples, color: 0xd9f6ff, fog: true }));
  const surface = new THREE.Mesh(keep(place(top, WINDOW.x - 62, 0, SUB.z)), surfaceMat);
  surface.name = 'ocean-surface-below';
  add(surface, 0, 0);

  /* ---- the rock wall, in strips ---- */
  const rows: number[] = [];
  for (let s = -3; s < BED + 1.5; s += s >= 15.5 && s < 17.5 ? 0.25 : s >= 12 && s < 22 ? 0.5 : 1.25) rows.push(s);
  const zs: number[] = [];
  for (let z = -27; z <= 29.01; z += 2) zs.push(z);
  for (let i = 0; i + 1 < rows.length; i += 14) {
    const band = rows.slice(i, i + 15);
    const mesh = new THREE.Mesh(keep(wallStrip(band, zs)), rock);
    mesh.name = 'ocean-wall';
    add(mesh, band[0], band[band.length - 1]);
  }

  /* ---- corals, sponges and sea fans ---- */
  const grown = corals();
  const reefMesh = new THREE.Mesh(keep(grown.reef), life);
  reefMesh.name = 'ocean-reef';
  add(reefMesh, 2, 31);
  const deepMesh = new THREE.Mesh(keep(grown.deep), life);
  deepMesh.name = 'ocean-deep-life';
  add(deepMesh, 31, 93);

  /* ---- the seabed and the vent field ---- */
  const bed = new THREE.Mesh(keep(seabed()), rock);
  bed.name = 'ocean-seabed';
  add(bed, BED - 4, BED);
  const ventMesh = new THREE.Mesh(keep(vents()), rock);
  ventMesh.name = 'ocean-vents';
  add(ventMesh, BED - 6, BED);
  const puff = keep(
    canvasTex(
      128,
      256,
      (c, w, hh) => {
        c.clearRect(0, 0, w, hh);
        const r = rng(31);
        for (let i = 0; i < 46; i++) {
          const x = r() * w;
          const y = r() * hh;
          const rad = 14 + r() * 22;
          for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, hh], [0, -hh]]) {
            const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
            g.addColorStop(0, 'rgba(255,255,255,0.75)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g;
            c.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
          }
        }
      },
      { repeat: [2, 2] },
    ),
  );
  const smokeMat = keep(new THREE.MeshBasicMaterial({ map: puff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }));
  const smoke = new THREE.Mesh(keep(plumes()), smokeMat);
  smoke.name = 'ocean-vent-plumes';
  smoke.renderOrder = 1;
  add(smoke, BED - 14, BED);

  /* ---- fish: three schools over the reef and a few silver fish in the twilight zone ---- */
  const schools: School[] = [
    { from: 0, n: 26, cx: -116.5, s: 13.2, cz: 3.5, rx: 3.2, rz: 6.5, speed: 0.22, size: 0.34 },
    { from: 26, n: 22, cx: -115, s: 15.4, cz: -3, rx: 2.2, rz: 4, speed: -0.3, size: 0.26 },
    { from: 48, n: 18, cx: -117.5, s: 10, cz: 8, rx: 2.6, rz: 3.4, speed: 0.36, size: 0.42 },
    { from: 66, n: 12, cx: -116, s: 59, cz: 1, rx: 3.5, rz: 8, speed: 0.12, size: 0.3 },
  ];
  const FISH = 78;
  const fishMat = keep(floodLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, envMapIntensity: 0 })));
  const fish = new THREE.InstancedMesh(keep(fishShape()), fishMat, FISH);
  fish.name = 'ocean-fish';
  fish.frustumCulled = false;
  const fr = rng(12);
  const fishSeed: { a: number; j: number; k: number; y: number }[] = [];
  const schoolColours = [0xf28a2e, 0xf2d43a, 0x7db8e8, 0xc9d3da];
  schools.forEach((sc, si) => {
    for (let i = 0; i < sc.n; i++) {
      fishSeed.push({ a: fr() * 6.28, j: 0.7 + fr() * 0.6, k: 0.8 + fr() * 0.5, y: (fr() - 0.5) * 2.2 });
      fish.setColorAt(sc.from + i, _c.set(schoolColours[si]).multiplyScalar(0.85 + fr() * 0.3));
    }
  });
  scroll.add(fish);

  /* ---- jellyfish drifting through the twilight zone and below ---- */
  const JELLIES = 16;
  const jellyMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: true }));
  const jelly = new THREE.InstancedMesh(keep(jellyShape()), jellyMat, JELLIES);
  jelly.name = 'ocean-jellyfish';
  jelly.frustumCulled = false;
  jelly.renderOrder = 1;
  const jr = rng(909);
  const jellySeed: { x: number; s: number; z: number; ph: number; size: number }[] = [];
  for (let i = 0; i < JELLIES; i++) {
    jellySeed.push({ x: WINDOW.x - 3 - jr() * 8, s: 38 + jr() * 66, z: -8 + jr() * 18, ph: jr() * 6.28, size: 0.6 + jr() * 1.1 });
    jelly.setColorAt(i, _c.set([0x9fd8ff, 0xd6b8ff, 0x8ff0e0, 0xffc8e0][i % 4]));
  }
  scroll.add(jelly);

  /* ---- living lights in the dark, and marine snow sinking past the window ---- */
  const dot = keep(glowTex(64));
  const gr = rng(404);
  const glowPos: number[] = [];
  for (let i = 0; i < 260; i++) glowPos.push(WINDOW.x - 1.5 - gr() * 12, -(62 + gr() * 53), -13 + gr() * 28);
  const glowGeo = keep(new THREE.BufferGeometry());
  glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3));
  const glowMat = keep(new THREE.PointsMaterial({ size: 0.14, map: dot, color: 0x7fe9ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
  const glow = new THREE.Points(glowGeo, glowMat);
  glow.name = 'ocean-living-lights';
  add(glow, 62, 115);

  const SNOW_H = 14;
  const sr = rng(606);
  const snowPos: number[] = [];
  for (let i = 0; i < 520; i++) snowPos.push(WINDOW.x - 0.7 - sr() * 9, sr() * SNOW_H, -5.5 + sr() * 13);
  const snowGeo = keep(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(snowPos, 3));
  const snowMat = keep(new THREE.PointsMaterial({ size: 0.05, map: dot, color: 0xe6eef2, transparent: true, opacity: 0.5, depthWrite: false, fog: true }));
  const snow = [new THREE.Points(snowGeo, snowMat), new THREE.Points(snowGeo, snowMat)];
  for (const p of snow) {
    p.name = 'ocean-marine-snow';
    p.frustumCulled = false;
    object.add(p);
  }

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();

  return {
    object,
    update(scenery, t, dt, light, lamp) {
      scroll.position.y = EYE + scenery;
      for (const r of ranged) r.o.visible = scenery > r.top - 36 && scenery < r.bottom + 30;
      ripples.offset.set(t * 0.012, t * 0.02);
      puff.offset.y -= dt * 0.28;

      // fish swim round their school's loop
      fish.visible = scenery < 52 || (scenery > 40 && scenery < 80);
      if (fish.visible) {
        schools.forEach((sc) => {
          for (let i = 0; i < sc.n; i++) {
            const f = fishSeed[sc.from + i];
            const a = f.a + t * sc.speed * f.k;
            const dir = Math.sign(sc.speed);
            pos.set(sc.cx + Math.cos(a) * sc.rx * f.j, -sc.s + f.y + Math.sin(a * 2.3 + f.a) * 0.25, sc.cz + Math.sin(a) * sc.rz * f.j);
            const hx = -Math.sin(a) * sc.rx * dir;
            const hz = Math.cos(a) * sc.rz * dir;
            q.setFromAxisAngle(up, Math.atan2(-hz, hx));
            const size = sc.size * (0.8 + 0.4 * f.k);
            m.compose(pos, q, scl.set(size, size, size));
            fish.setMatrixAt(sc.from + i, m);
          }
        });
        fish.instanceMatrix.needsUpdate = true;
      }

      jelly.visible = scenery > 14 && scenery < 126;
      if (jelly.visible) {
        q.identity();
        for (let i = 0; i < JELLIES; i++) {
          const j = jellySeed[i];
          const beat = Math.sin(t * 1.3 + j.ph);
          pos.set(j.x + Math.sin(t * 0.11 + j.ph) * 0.8, -j.s + Math.sin(t * 0.23 + j.ph * 2) * 1.2 + beat * 0.06, j.z + Math.cos(t * 0.09 + j.ph) * 0.8);
          m.compose(pos, q, scl.set(j.size * (1 + beat * 0.1), j.size * (1 - beat * 0.12), j.size * (1 + beat * 0.1)));
          jelly.setMatrixAt(i, m);
        }
        jelly.instanceMatrix.needsUpdate = true;
      }

      // the snow sinks slowly, and slides past as the submarine moves
      const off = (((scenery - t * 0.22) % SNOW_H) + SNOW_H) % SNOW_H;
      snow[0].position.y = EYE - SNOW_H / 2 + off;
      snow[1].position.y = EYE - SNOW_H / 2 + off - SNOW_H;
      snowMat.opacity = 0.1 + 0.45 * Math.max(Math.sqrt(light), lamp ? 0.85 : 0);
      glowMat.opacity = 0.65 + 0.3 * Math.sin(t * 2.1);
    },
    dispose() {
      for (const x of owned) x.dispose();
      fish.dispose();
      jelly.dispose();
    },
  };
}
