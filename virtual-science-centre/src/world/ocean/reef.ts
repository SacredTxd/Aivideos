// The sunlit reef under and beside the dock, where the diver swims. It is drawn only while the camera is under
// water: from the pier the sea's surface hides it, so it costs nothing there.
//
// The sand lies about 6 m down under the pier and the platform, slopes down to the north and levels out at about
// 18 m, where a buoy line marks the edge: beyond it the sea bed falls away, and that water is for the submarine.
// Everything is lit by the sunlight that is left at its own depth (the Fading light station's figures), so a
// red coral near the surface is red and the same red at 18 m is dull and brown.
import * as THREE from 'three';
import { merge, place } from '../../core/geo';
import { clamp, rng } from '../../core/math';
import { canvasTex, glowTex } from '../../core/textures';
import type { Quality } from '../../core/types';
import { lightRGB } from '../../stations/sims/ocean/ocean-fading-light.model';
import { BODY, FONT } from '../campus/base/signs';
import type { HallCtx } from '../hall';
import { BAY_N, BAY_S, PIER, PLATFORM, SEA, SHIP } from './layout';
import { CORAL, coral, fishShape, part } from './sea';
import { FINDS, HEADS, LADDER, SWIM, floorDepth, floorY, headY, piles } from './swim.model';

export interface Reef {
  object: THREE.Group;
  /** where the turtle and the ray are just now */
  turtle: THREE.Vector3;
  ray: THREE.Vector3;
  /** gain: how much brighter than the light really is the picture is drawn (the eye adapts to the camera's depth) */
  update(dt: number, t: number, camera: THREE.Camera, gain: number): void;
  /** one breath of bubbles from a point */
  breathe(at: THREE.Vector3): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

/** the deepest water the light ramp covers, in metres */
const RAMP_DEPTH = 32;
/** brightness of full sunlight on a surface that faces up (the same figure the submarine's sea uses) */
const SUN = 2.6;

const SHARED = {
  gain: { value: 1 },
  surface: { value: SEA },
  ramp: { value: null as THREE.Texture | null },
  caustic: { value: null as THREE.Texture | null },
  time: { value: 0 },
};

/**
 * Light a standard material the way the reef is lit: no sun, no sky, only the sunlight left at the depth of
 * each point, with the ripple of the surface playing over whatever faces up. `sway` lets weed and sea fans
 * move with the water: the geometry then needs an `aSway` attribute, 0 at the root.
 */
function reefLit<T extends THREE.MeshStandardMaterial>(material: T, sway: boolean): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uReefGain = SHARED.gain;
    shader.uniforms.uReefSurface = SHARED.surface;
    shader.uniforms.uReefRamp = SHARED.ramp;
    shader.uniforms.uReefCaustic = SHARED.caustic;
    shader.uniforms.uReefTime = SHARED.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vReefWorld;\nuniform float uReefTime;${sway ? '\nattribute float aSway;' : ''}`)
      .replace(
        '#include <project_vertex>',
        `${sway ? 'transformed.x += aSway * sin(uReefTime * 1.5 + position.x * 1.3 + position.z * 0.9) * 0.16;\n        transformed.z += aSway * cos(uReefTime * 1.1 + position.x * 0.8) * 0.1;' : ''}
        #include <project_vertex>
        vec4 reefWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          reefWorld = instanceMatrix * reefWorld;
        #endif
        vReefWorld = (modelMatrix * reefWorld).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <common>', '#include <common>\nvarying vec3 vReefWorld;\nuniform float uReefGain;\nuniform float uReefSurface;\nuniform float uReefTime;\nuniform sampler2D uReefRamp;\nuniform sampler2D uReefCaustic;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          float reefDepth = max(uReefSurface - vReefWorld.y, 0.0);
          // the sunlight left at this depth, colour by colour
          vec3 reefSun = texture2D(uReefRamp, vec2(clamp(reefDepth / ${RAMP_DEPTH.toFixed(1)}, 0.01, 0.99), 0.5)).rgb * uReefGain;
          vec3 reefUp = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
          float reefFacing = dot(normal, reefUp);
          // ripples of light from the surface, fading with depth
          vec2 reefUv = vReefWorld.xz * 0.16;
          float reefA = texture2D(uReefCaustic, reefUv + uReefTime * vec2(0.021, 0.013)).r;
          float reefB = texture2D(uReefCaustic, reefUv * 1.37 + vec2(0.31, 0.17) - uReefTime * vec2(0.017, 0.024)).r;
          float reefRipple = (min(reefA, reefB) * 1.5 + (reefA + reefB) * 0.2 - 0.13) * max(reefFacing, 0.0) * (1.0 - smoothstep(2.0, 20.0, reefDepth));
          reflectedLight.directDiffuse = vec3(0.0);
          reflectedLight.directSpecular = vec3(0.0);
          reflectedLight.indirectSpecular = vec3(0.0);
          reflectedLight.indirectDiffuse = reefSun * (0.6 + 0.4 * reefFacing) * (1.0 + reefRipple) * diffuseColor.rgb * RECIPROCAL_PI;
        }`,
      );
  };
  material.customProgramCacheKey = () => (sway ? 'ocean-reef-sway' : 'ocean-reef');
  return material;
}

/** The light left at each depth, as a strip the shader reads: the model's own figures, so the two cannot drift apart. */
function lightRamp(): THREE.DataTexture {
  const N = 96;
  const data = new Uint16Array(N * 4);
  for (let i = 0; i < N; i++) {
    const [r, g, b] = lightRGB((i / (N - 1)) * RAMP_DEPTH);
    data.set([THREE.DataUtils.toHalfFloat(r * SUN), THREE.DataUtils.toHalfFloat(g * SUN), THREE.DataUtils.toHalfFloat(b * SUN), THREE.DataUtils.toHalfFloat(1)], i * 4);
  }
  const t = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * A net of lines that tiles in both directions: the edges between scattered cells, bright on dark. Two of them
 * sliding over each other make the light a rippling surface throws on the sand; one, drawn softly, is the
 * surface itself seen from below.
 */
function netTex(size: number, cells: number, seed: number, width: number, base: [number, number, number], line: [number, number, number], o: { data?: boolean; repeat?: [number, number] }): THREE.CanvasTexture {
  const r = rng(seed);
  const pts: [number, number][] = [];
  for (let i = 0; i < cells; i++) pts.push([r(), r()]);
  return canvasTex(
    size,
    size,
    (c) => {
      const img = c.createImageData(size, size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        // distance to the nearest cell centre and to the next nearest, across the edges of the tile as well
        let d1 = 9;
        let d2 = 9;
        for (const [px, py] of pts) {
          let dx = Math.abs(px - u);
          let dy = Math.abs(py - v);
          if (dx > 0.5) dx = 1 - dx;
          if (dy > 0.5) dy = 1 - dy;
          const d = Math.hypot(dx, dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) d2 = d;
        }
        const k = 1 - clamp((d2 - d1) / width, 0, 1);
        const e = k * k * (3 - 2 * k);
        const i = (y * size + x) * 4;
        img.data[i] = base[0] + (line[0] - base[0]) * e;
        img.data[i + 1] = base[1] + (line[1] - base[1]) * e;
        img.data[i + 2] = base[2] + (line[2] - base[2]) * e;
        img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    },
    o,
  );
}

const _c = new THREE.Color();
const _d = new THREE.Color();
const wobble = (x: number, y: number, z: number): number => Math.sin(x * 2.1 + y * 1.7) * Math.cos(z * 1.9 - y * 0.6) * 0.5 + Math.sin(x * 4.3 + z * 3.7 + y * 2.9) * 0.25;

/** add the `aSway` attribute: `amount` at the top of the piece (height metres above its own origin), none at its root */
function swaying(g: THREE.BufferGeometry, amount: number, height: number): THREE.BufferGeometry {
  const p = g.attributes.position;
  const a = new Float32Array(p.count);
  if (amount > 0) for (let i = 0; i < p.count; i++) a[i] = amount * clamp(p.getY(i) / Math.max(0.01, height), 0, 1);
  g.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
  return g;
}

/** A lump of rock or a massive coral: a ball with a rough skin, flat-shaded, coloured by `paint`. */
function lump(r: number, detail: number, squash: number, rough: number, paint: (x: number, y: number, z: number, out: THREE.Color) => void): THREE.BufferGeometry {
  const src = new THREE.IcosahedronGeometry(r, detail);
  const g = src.index ? src.toNonIndexed() : src;
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + rough * wobble(x / r, y / r, z / r);
    p.setXYZ(i, x * k, y * k * squash, z * k);
    paint(x / r, y / r, z / r, _c);
    col.set([_c.r, _c.g, _c.b], i * 3);
  }
  // rounded, not faceted: each normal points out from the middle, as on the ball the lump was made from
  const nor = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i) / (squash * squash), p.getZ(i)];
    const l = Math.hypot(x, y, z) || 1;
    nor.set([x / l, y / l, z / l], i * 3);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', p);
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

/** the sand: one sheet over the whole reef and out into the haze on every side */
function sand(step: number): THREE.BufferGeometry {
  const [x0, x1, z0, z1] = [-138, -56.6, -54, 44];
  const nx = Math.round((x1 - x0) / step);
  const nz = Math.round((z1 - z0) / step);
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    const z = z0 + ((z1 - z0) * j) / nz;
    const d = floorDepth(x, z);
    pos.push(x, SEA - d, z);
    // pale sand, with rubble on the slope and darker ground where it falls away
    const n = 0.5 + 0.5 * wobble(x * 0.21, 0.3, z * 0.23);
    const slope = clamp(1 - Math.abs((z - (SWIM.slopeFrom + SWIM.slopeTo) / 2) / ((SWIM.slopeFrom - SWIM.slopeTo) / 2)), 0, 1);
    _c.set(0xe2d8b6).lerp(_d.set(0x9d9682), clamp(slope * (0.35 + n * 0.75), 0, 0.85)).multiplyScalar(0.9 + n * 0.16);
    if (d > SWIM.deep + 2) _c.lerp(_d.set(0x6f7a80), clamp((d - SWIM.deep - 2) / 10, 0, 0.8));
    col.push(_c.r, _c.g, _c.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i;
    idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

/** a giant clam: two fluted valves a little open, with a blue mantle between them */
function clam(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const valve = new THREE.SphereGeometry(0.5, 12, 5, 0, Math.PI, 0, Math.PI).toNonIndexed();
    const p = valve.attributes.position;
    // flutes along the lip
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.09 * Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 9);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * 0.55);
    }
    valve.computeVertexNormals();
    out.push(part(place(valve, 0, 0.3, side * 0.1, side * 0.32, side > 0 ? 0 : Math.PI, 0, [1, 0.75, 1]), 0xcfc8b4));
  }
  out.push(part(place(new THREE.SphereGeometry(0.4, 10, 5), 0, 0.42, 0, 0, 0, 0, [1.05, 0.32, 0.32]), 0x2f58c8));
  out.push(part(place(new THREE.SphereGeometry(0.32, 8, 4), 0, 0.48, 0, 0, 0, 0, [1.05, 0.2, 0.2]), 0x46c0b0));
  return out;
}

/** a sea fan: a flat lattice of ribs and side branches, standing up from a short stem. `size` is its height in metres. */
function fan(size: number, colour: number, rnd: () => number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const stem = size * 0.16;
  const rib = (len: number, lean: number, x: number, y: number): void => {
    out.push(part(place(place(new THREE.BoxGeometry(0.013 * size, len, 0.008 * size), 0, len / 2, 0), x, y, 0, 0, 0, lean), colour));
  };
  out.push(part(place(new THREE.CylinderGeometry(0.02 * size, 0.035 * size, stem, 5), 0, stem / 2, 0), colour));
  const n = 11;
  for (let i = 0; i < n; i++) {
    const lean = ((i / (n - 1)) * 2 - 1) * 1.15 + (rnd() - 0.5) * 0.1;
    const len = size * (0.84 - 0.3 * Math.abs(lean) / 1.15) * (0.9 + rnd() * 0.15);
    rib(len, lean, 0, stem * 0.9);
    // two side branches off each rib
    for (const [at, side] of [[0.3, -1], [0.45, 1], [0.62, -1], [0.76, 1]] as const) {
      const px = -Math.sin(lean) * len * at;
      const py = stem * 0.9 + Math.cos(lean) * len * at;
      rib(len * (0.5 - at * 0.34), lean + side * 0.4, px, py);
    }
  }
  return out;
}

/** a tuft of seagrass: narrow blades that lean every way */
function grassTuft(rnd: () => number, blades: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < blades; i++) {
    const h = 0.45 + rnd() * 0.6;
    const blade = new THREE.PlaneGeometry(0.045, h, 1, 3).toNonIndexed();
    blade.translate(0, h / 2, 0);
    const g = swaying(part(blade, rnd() < 0.5 ? 0x4f9a4c : 0x6aa84a), 1, h);
    out.push(place(g, (rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.5));
  }
  return out;
}

/** an old anchor and its chain, lying on the sand */
function anchor(x: number, z: number, ry: number): THREE.BufferGeometry[] {
  const iron = 0x5f5a52;
  const out: THREE.BufferGeometry[] = [];
  const local: THREE.BufferGeometry[] = [];
  local.push(part(place(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), 0, 0.12, 0, 0, 0, Math.PI / 2), iron));
  local.push(part(place(new THREE.TorusGeometry(0.62, 0.07, 5, 10, Math.PI), -0.8, 0.12, 0, Math.PI / 2, 0, -Math.PI / 2), iron));
  local.push(part(place(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 5), 0.7, 0.12, 0, Math.PI / 2, 0, 0), iron));
  local.push(part(place(new THREE.TorusGeometry(0.13, 0.03, 4, 8), 0.86, 0.12, 0, Math.PI / 2, 0, 0), iron));
  // the chain snakes away over the sand
  let cx = 1.05;
  let cz = 0;
  for (let i = 0; i < 24; i++) {
    const turn = Math.sin(i * 0.42) * 0.5;
    local.push(part(place(new THREE.TorusGeometry(0.1, 0.028, 4, 7), cx, 0.06, cz, i % 2 ? Math.PI / 2 : 0.25, turn, 0, [1.35, 1, 1]), i % 5 === 0 ? 0x6f6a5a : iron));
    cx += Math.cos(turn) * 0.24;
    cz += Math.sin(turn) * 0.24;
  }
  const m = new THREE.Matrix4().makeRotationY(ry);
  for (const g of local) {
    g.applyMatrix4(m);
    // lay each piece on the sand where it comes to rest
    g.computeBoundingBox();
    const b = g.boundingBox!;
    const px = x + (b.min.x + b.max.x) / 2;
    const pz = z + (b.min.z + b.max.z) / 2;
    out.push(g.translate(x, floorY(px, pz), z));
  }
  return out;
}

/** the buoy line along the deep edges: floats on short ropes, with a line strung between them */
function buoyLine(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const A = SWIM.area;
  const pts: [number, number][] = [];
  for (let x = A.maxX - 2; x > A.minX + 0.5; x -= 7.2) pts.push([x, A.minZ + 0.25]);
  for (let z = A.minZ + 0.25; z < A.maxZ - 1; z += 7.2) pts.push([A.minX + 0.25, z]);
  let last: THREE.Vector3 | null = null;
  pts.forEach(([x, z], i) => {
    const y0 = floorY(x, z);
    const top = new THREE.Vector3(x, y0 + 2.1, z);
    out.push(part(place(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 7), x, y0 + 0.1, z), 0x6a6a66));
    out.push(part(place(new THREE.CylinderGeometry(0.018, 0.018, 2, 4), x, y0 + 1.05, z), 0xd8d2bc));
    out.push(part(place(new THREE.SphereGeometry(0.2, 8, 6), x, top.y + 0.08, z), i % 2 ? 0xf2c62e : 0xf08a2a));
    if (last) {
      // the line sags a little between two floats
      const mid = last.clone().lerp(top, 0.5);
      mid.y -= 0.35;
      for (const [a, b] of [[last, mid], [mid, top]] as const) {
        const d = b.clone().sub(a);
        const g = new THREE.CylinderGeometry(0.016, 0.016, d.length(), 4);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
        g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        out.push(part(g, 0xe8e0c8));
      }
    }
    last = top;
  });
  return out;
}

/** where the two notice boards stand, and which way each faces (radians about y, 0 = south) */
const BOARDS: [number, number, number][] = [
  [-97.2, SWIM.area.minZ + 1.1, 0],
  [SWIM.area.minX + 1.1, -13.5, Math.PI / 2],
];

function turtleShape(): THREE.BufferGeometry {
  const shell = 0x6a6b3c;
  const skin = 0x8d8f5a;
  const out = [
    part(place(new THREE.SphereGeometry(0.5, 10, 6), 0, 0, 0, 0, 0, 0, [1, 0.36, 0.8]), shell),
    part(place(new THREE.SphereGeometry(0.47, 8, 4), 0, -0.05, 0, 0, 0, 0, [0.95, 0.2, 0.74]), 0xc9c08a),
    part(place(new THREE.SphereGeometry(0.14, 7, 5), 0.6, 0.02, 0, 0, 0, 0, [1.25, 0.9, 0.9]), skin),
  ];
  for (const side of [-1, 1]) {
    out.push(part(place(new THREE.SphereGeometry(0.5, 7, 4), 0.26, -0.03, side * 0.56, 0, side * -0.55, side * 0.12, [0.26, 0.05, 1.05]), skin));
    out.push(part(place(new THREE.SphereGeometry(0.3, 6, 4), -0.46, -0.03, side * 0.3, 0, side * 0.7, 0, [0.3, 0.05, 0.85]), skin));
  }
  return merge(out);
}

function rayShape(): THREE.BufferGeometry {
  const back = 0x8b8470;
  const out = [
    part(place(new THREE.SphereGeometry(0.5, 10, 5), 0, 0, 0, 0, Math.PI / 4, 0, [1.25, 0.11, 1.25]), back),
    part(place(new THREE.SphereGeometry(0.2, 7, 4), 0.1, 0.04, 0, 0, 0, 0, [1.9, 0.5, 0.9]), 0x9a937d),
    part(place(new THREE.ConeGeometry(0.035, 1.1, 5), -1.05, 0.02, 0, 0, 0, Math.PI / 2), 0x6f6958),
  ];
  return merge(out);
}

export function buildReef(h: HallCtx): Reef {
  void h;
  const object = new THREE.Group();
  object.name = 'ocean-reef-swim';
  object.visible = false;
  const owned: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => {
    owned.push(x);
    return x;
  };

  SHARED.ramp.value = keep(lightRamp());
  SHARED.caustic.value = keep(netTex(256, 34, 88, 0.075, [0, 0, 0], [255, 255, 255], { data: true, repeat: [1, 1] }));
  const ground = keep(reefLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0 }), false));
  const life = keep(reefLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 0, flatShading: true, side: THREE.DoubleSide }), true));
  const creature = keep(reefLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, envMapIntensity: 0 }), false));

  /* ---- the sand, the rocks and coral heads, the piles, the buoy line, the anchor ---- */
  const still: THREE.BufferGeometry[] = [sand(1.5)];
  const grown: THREE.BufferGeometry[] = [];
  const rnd = rng(1806);
  const growOn = (pieces: THREE.BufferGeometry[], amount: number, height: number, x: number, y: number, z: number, lean = 0, turn = 0) => {
    for (const g of pieces) grown.push(place(swaying(g, amount, height), x, y, z, lean, turn, 0));
  };
  const SWAY = [0, 0, 0.1, 0.25, 0.7];
  for (const head of HEADS) {
    const y = headY(head);
    if (head.kind === 'brain') {
      // a brain coral: a great tan dome, furrowed
      still.push(place(lump(head.r, 3, 0.8, 0.05, (x, yy, z, out) => out.set(0xc9b178).multiplyScalar(0.62 + 0.42 * Math.abs(Math.sin(x * 9 + Math.sin(z * 7) * 2.2 + yy * 5)))), head.x, y, head.z));
      continue;
    }
    if (head.kind === 'boulder') {
      const hue = [0x8fa25c, 0xb98a4a, 0x9a7fb0][Math.floor(rnd() * 3)];
      still.push(place(lump(head.r, 2, 0.78, 0.08, (x, yy, z, out) => out.set(hue).multiplyScalar(0.8 + 0.3 * (0.5 + 0.5 * wobble(x * 3, yy * 3, z * 3)))), head.x, y, head.z, 0, rnd() * 6));
    } else {
      still.push(place(lump(head.r, 2, 0.72, 0.2, (x, yy, z, out) => out.set(0x8c8876).lerp(_d.set(yy > 0.2 ? 0xa98a92 : 0x6f7f6a), clamp(0.5 + wobble(x * 2, yy * 2, z * 2), 0, 1) * 0.6)), head.x, y, head.z, 0, rnd() * 6));
    }
    // small corals crowd the top of every rock
    const n = head.kind === 'rock' ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const up = 0.35 + rnd() * 0.6;
      const rr = head.r * Math.sqrt(1 - up * up) * 0.95;
      const kind = [0, 2, 3, 4, 1][Math.floor(rnd() * 5)];
      const size = 0.35 + rnd() * 0.55;
      const hue = CORAL[Math.floor(rnd() * CORAL.length)];
      growOn(kind === 4 ? fan(size * 1.5, hue, rnd) : coral(kind, size, hue, rnd), SWAY[kind], size, head.x + Math.cos(a) * rr, y + head.r * up * 0.74 - 0.06, head.z + Math.sin(a) * rr);
    }
  }
  for (const p of piles()) {
    const y0 = floorY(p.x, p.z) - 0.3;
    const top = SEA - 0.02;
    // each pile of the dock, carried on down to the sand: the same concrete, with weed and barnacles on it.
    // It starts at the surface and is a little thicker, so that the whole wet length is lit as the reef is.
    const pile = part(place(new THREE.CylinderGeometry(0.275, 0.3, top - y0, 8, 6), p.x, (top + y0) / 2, p.z), 0x8f8a80);
    const col = pile.attributes.color as THREE.BufferAttribute;
    const pos = pile.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = clamp(0.5 + 0.5 * wobble(pos.getX(i) * 3, pos.getY(i) * 1.3, pos.getZ(i) * 3), 0, 1);
      _c.set(0x8f8a80).lerp(_d.set(0x66745a), k * 0.7);
      col.setXYZ(i, _c.r, _c.g, _c.b);
    }
    still.push(pile);
  }
  // the dock seen from below: its decks are dark shapes on the bright surface, and the ship's hull sits in the water
  for (const a of [PIER, BAY_N, BAY_S, PLATFORM.east, PLATFORM.north, PLATFORM.south]) {
    const under = new THREE.PlaneGeometry(a.maxX - a.minX, a.maxZ - a.minZ);
    // (a face that looks down gets only a fifth of the light, so this pale colour comes out as deep shade)
    still.push(part(place(under, (a.minX + a.maxX) / 2, SEA - 0.06, (a.minZ + a.maxZ) / 2, Math.PI / 2), 0x95edff));
  }
  still.push(part(place(new THREE.CylinderGeometry(1, 1, 0.5, 12), (SHIP.minX + SHIP.maxX) / 2, SEA - 0.25, (SHIP.minZ + SHIP.maxZ) / 2, 0, 0, 0, [(SHIP.maxX - SHIP.minX) / 2, 1, (SHIP.maxZ - SHIP.minZ) / 2]), 0x5a302a));
  // the divers' ladder, from the surface down
  for (const sx of [-1, 1]) still.push(part(place(new THREE.CylinderGeometry(0.028, 0.028, LADDER.reach, 6), LADDER.x + sx * 0.26, SEA - LADDER.reach / 2, LADDER.z - 0.12), 0x9aa3a6));
  for (let y = SEA - 0.2; y > SEA - LADDER.reach; y -= 0.3) still.push(part(place(new THREE.BoxGeometry(0.52, 0.035, 0.035), LADDER.x, y, LADDER.z - 0.12), 0x9aa3a6));
  still.push(...buoyLine());
  still.push(...anchor(-78.5, -24.2, 0.5));
  for (const [x, z, ry] of BOARDS) {
    const y0 = floorY(x, z);
    still.push(part(place(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), x, y0 + 1.15, z), 0x7d7a70));
    still.push(part(place(new THREE.BoxGeometry(1.94, 1.0, 0.05), x, y0 + 2.05, z, 0, ry, 0), 0x3a4a52));
  }
  const groundMesh = new THREE.Mesh(keep(merge(still)), ground);
  groundMesh.name = 'ocean-reef-ground';
  object.add(groundMesh);

  /* ---- corals, sponges and sea fans over the slope; seagrass on the shallow sand ---- */
  const A = SWIM.area;
  const pileList = piles();
  const free = (x: number, z: number, room: number) => HEADS.every((hd) => Math.hypot(hd.x - x, hd.z - z) > hd.r + room) && pileList.every((p) => Math.hypot(p.x - x, p.z - z) > 0.6 + room);
  for (let i = 0; i < 170; i++) {
    const x = A.minX + 1 + rnd() * (A.maxX - A.minX - 4);
    // most of them on the slope and its foot
    const z = rnd() < 0.82 ? SWIM.slopeTo - 5 + rnd() * (SWIM.slopeFrom - SWIM.slopeTo + 6.5) : A.minZ + 1 + rnd() * (A.maxZ - A.minZ - 2);
    const size = 0.3 + rnd() * rnd() * 1.0;
    const kind = Math.floor(rnd() * 5);
    const colour = CORAL[Math.floor(rnd() * CORAL.length)];
    if (!free(x, z, 0.4) || Math.hypot(x - FINDS[0].x, z - FINDS[0].z) < 1.3) continue;
    growOn(kind === 4 ? fan(size * 1.6, colour, rnd) : coral(kind, size, colour, rnd), SWAY[kind], size, x, floorY(x, z) - 0.06, z, 0, rnd() * Math.PI);
  }
  // the big sea fan a diver can look for, on its own small rock
  const big = FINDS[1];
  growOn(fan(2.3, 0x9a5cc8, rng(4)), 0.5, 2.3, big.x, floorY(big.x, big.z) + 0.25, big.z, 0, 0.6);
  growOn([part(place(new THREE.IcosahedronGeometry(0.55, 1), 0, 0, 0, 0, 0.4, 0, [1.2, 0.6, 1]), 0x86826f)], 0, 1, big.x, floorY(big.x, big.z), big.z);
  growOn(clam(), 0, 1, FINDS[0].x, floorY(FINDS[0].x, FINDS[0].z) - 0.05, FINDS[0].z, 0, 0.9);
  for (let i = 0; i < 46; i++) {
    const x = A.minX + 3 + rnd() * (A.maxX - A.minX - 6);
    const z = SWIM.slopeFrom + 0.5 + rnd() * (A.maxZ - SWIM.slopeFrom - 1);
    if (!free(x, z, 0.3)) continue;
    for (const g of grassTuft(rnd, 11)) grown.push(place(g, x, floorY(x, z) - 0.03, z));
  }
  const lifeMesh = new THREE.Mesh(keep(merge(grown)), life);
  lifeMesh.name = 'ocean-reef-life';
  object.add(lifeMesh);

  /* ---- the two notice boards at the buoy line ---- */
  const notice = keep(
    canvasTex(512, 256, (c, w, hh) => {
      // pale board, dark letters: that contrast is still there when the colours are not
      c.fillStyle = '#f6f2e4';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#14222a';
      c.fillRect(0, 0, w, 92);
      c.fillStyle = '#f6f2e4';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 62px ${FONT}`;
      c.fillText('DEEP WATER', w / 2, 49);
      c.fillStyle = '#14222a';
      c.font = `700 34px ${BODY}`;
      c.fillText('Divers: turn back here.', w / 2, 142);
      c.fillText('The deep is for the submarine.', w / 2, 198);
    }),
  );
  const boards: THREE.BufferGeometry[] = [];
  for (const [x, z, ry] of BOARDS) {
    const g = new THREE.PlaneGeometry(1.8, 0.9);
    boards.push(place(g, x + Math.sin(ry) * 0.03, floorY(x, z) + 2.05, z + Math.cos(ry) * 0.03, 0, ry, 0));
  }
  // lit like everything else down here, so its yellow is a dull green at 18 m; the letters stay pale on dark
  const noticeMesh = new THREE.Mesh(keep(merge(boards)), keep(reefLit(new THREE.MeshStandardMaterial({ map: notice, roughness: 1, metalness: 0, envMapIntensity: 0 }), false)));
  noticeMesh.name = 'ocean-reef-notice';
  object.add(noticeMesh);

  /* ---- the surface, seen from below ---- */
  const ripples = keep(netTex(256, 40, 15, 0.13, [66, 166, 212], [200, 240, 252], { repeat: [44, 44] }));
  const top = new THREE.PlaneGeometry(260, 260);
  top.rotateX(Math.PI / 2);
  const surfaceMat = keep(new THREE.MeshBasicMaterial({ map: ripples, color: new THREE.Color(1.05, 1.1, 1.12), fog: true }));
  const surface = new THREE.Mesh(keep(place(top, -86, SEA, -10)), surfaceMat);
  surface.name = 'ocean-reef-surface';
  object.add(surface);

  /* ---- shafts of sunlight slanting down from the surface ---- */
  const shaftGeo: THREE.BufferGeometry[] = [];
  const sr = rng(52);
  const SHAFTS = 16;
  for (let i = 0; i < SHAFTS; i++) {
    const x = A.minX + 3 + sr() * (A.maxX - A.minX - 6);
    const z = A.minZ + 2 + sr() * (A.maxZ - A.minZ - 6);
    const len = 7 + sr() * 7;
    const wide = 0.7 + sr() * 1.3;
    const seed = sr();
    for (const turn of [0.3, 0.3 + Math.PI / 2]) {
      const g = new THREE.PlaneGeometry(wide, len).toNonIndexed();
      g.translate(0, -len / 2, 0);
      g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(seed), 1));
      // the sun stands a little to the south-east: the shafts lean away from it
      shaftGeo.push(place(g, x, SEA - 0.05, z, 0.16, turn, 0.2));
    }
  }
  const shaftMat = keep(
    new THREE.ShaderMaterial({
      uniforms: { uTime: SHARED.time, uGain: { value: 1 } },
      vertexShader: `attribute float aSeed; varying vec2 vUv; varying float vSeed; varying float vFar;
        void main() { vUv = uv; vSeed = aSeed; vec4 mv = modelViewMatrix * vec4(position, 1.0); vFar = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; uniform float uGain; varying vec2 vUv; varying float vSeed; varying float vFar;
        void main() {
          float across = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
          float down = pow(abs(vUv.y), 1.6);
          float flicker = 0.55 + 0.45 * sin(uTime * (0.5 + vSeed) + vSeed * 40.0);
          float a = across * down * flicker * exp(-vFar * 0.05) * smoothstep(0.6, 2.5, vFar);
          gl_FragColor = vec4(vec3(0.62, 0.95, 1.0) * a * 0.16 * uGain, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const shafts = new THREE.Mesh(keep(merge(shaftGeo)), shaftMat);
  shafts.name = 'ocean-reef-shafts';
  shafts.renderOrder = 2;
  object.add(shafts);

  /* ---- shoals of small fish ---- */
  const schools = [
    { n: 20, cx: -92, depth: 4.2, cz: -13.5, rx: 5.5, rz: 4, speed: 0.2, size: 0.3, colour: 0xf2d43a },
    { n: 16, cx: -78, depth: 9, cz: -17, rx: 4.5, rz: 3, speed: -0.26, size: 0.26, colour: 0x8fc4ee },
    { n: 14, cx: -102, depth: 13.5, cz: -21.5, rx: 3.6, rz: 2.6, speed: 0.3, size: 0.36, colour: 0xf28a2e },
    { n: 14, cx: -72, depth: 3.4, cz: 1, rx: 7, rz: 1.7, speed: -0.17, size: 0.24, colour: 0xd3dde2 },
  ];
  const FISH = schools.reduce((s, sc) => s + sc.n, 0);
  const fish = new THREE.InstancedMesh(keep(fishShape()), creature, FISH);
  fish.name = 'ocean-reef-fish';
  fish.frustumCulled = false;
  const fr = rng(21);
  const fishSeed: { a: number; j: number; k: number; y: number }[] = [];
  let from = 0;
  const starts: number[] = [];
  for (const sc of schools) {
    starts.push(from);
    for (let i = 0; i < sc.n; i++) {
      fishSeed.push({ a: fr() * 6.28, j: 0.6 + fr() * 0.7, k: 0.8 + fr() * 0.5, y: (fr() - 0.5) * 1.8 });
      fish.setColorAt(from + i, _c.set(sc.colour).multiplyScalar(0.85 + fr() * 0.3));
    }
    from += sc.n;
  }
  object.add(fish);

  /* ---- a turtle that glides round the reef, and a ray over the sand at its foot ---- */
  const turtleMesh = new THREE.Mesh(keep(turtleShape()), creature);
  turtleMesh.name = 'ocean-reef-turtle';
  const rayMesh = new THREE.Mesh(keep(rayShape()), creature);
  rayMesh.name = 'ocean-reef-ray';
  object.add(turtleMesh, rayMesh);
  const turtle = new THREE.Vector3(FINDS[4].x, SEA - 6, FINDS[4].z);
  const ray = new THREE.Vector3(FINDS[3].x, floorY(FINDS[3].x, FINDS[3].z) + 0.3, FINDS[3].z);

  /* ---- specks drifting in the water, and the diver's bubbles ---- */
  const dot = keep(glowTex(64));
  const SPECKS = 240;
  const BOX = 22;
  const speckBase = new Float32Array(SPECKS * 3);
  const pr = rng(303);
  for (let i = 0; i < SPECKS * 3; i++) speckBase[i] = pr() * BOX;
  const speckGeo = keep(new THREE.BufferGeometry());
  speckGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPECKS * 3), 3));
  const speckMat = keep(new THREE.PointsMaterial({ size: 0.045, map: dot, color: 0xdff4f6, transparent: true, opacity: 0.55, depthWrite: false, fog: true }));
  const specks = new THREE.Points(speckGeo, speckMat);
  specks.name = 'ocean-reef-specks';
  specks.frustumCulled = false;
  object.add(specks);

  const BUBBLES = 28;
  const bubble = Array.from({ length: BUBBLES }, () => ({ x: 0, y: 0, z: 0, life: 0, seed: 0 }));
  const bubbleGeo = keep(new THREE.BufferGeometry());
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BUBBLES * 3), 3));
  const ring = keep(glowTex(64, [[0, 'rgba(255,255,255,0.25)'], [0.55, 'rgba(255,255,255,0.3)'], [0.8, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]));
  const bubbleMat = keep(new THREE.PointsMaterial({ size: 0.11, map: ring, color: 0xe8fbff, transparent: true, opacity: 0.85, depthWrite: false, fog: true }));
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  bubbles.name = 'ocean-reef-bubbles';
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 3;
  object.add(bubbles);
  let nextBubble = 0;
  const br = rng(9);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const cam = new THREE.Vector3();

  return {
    object,
    turtle,
    ray,
    update(dt, t, camera, gain) {
      SHARED.time.value = t;
      SHARED.gain.value = gain;
      shaftMat.uniforms.uGain.value = gain;
      ripples.offset.set(t * 0.012, t * 0.02);
      camera.getWorldPosition(cam);

      // fish swim round their shoal's loop
      schools.forEach((sc, si) => {
        const dir = Math.sign(sc.speed);
        for (let i = 0; i < sc.n; i++) {
          const f = fishSeed[starts[si] + i];
          const a = f.a + t * sc.speed * f.k;
          pos.set(sc.cx + Math.cos(a) * sc.rx * f.j, SEA - sc.depth + f.y + Math.sin(a * 2.3 + f.a) * 0.25, sc.cz + Math.sin(a) * sc.rz * f.j);
          const hx = -Math.sin(a) * sc.rx * dir;
          const hz = Math.cos(a) * sc.rz * dir;
          q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(-hz, hx));
          const size = sc.size * (0.8 + 0.4 * f.k);
          m.compose(pos, q, scl.set(size, size, size));
          fish.setMatrixAt(starts[si] + i, m);
        }
      });
      fish.instanceMatrix.needsUpdate = true;

      // the turtle: a wide loop over the slope, dipping and climbing as it goes
      const ta = t * 0.07;
      turtle.set(-86 + Math.cos(ta) * 15, SEA - 6.2 - 2.2 * Math.sin(ta * 2 + 0.6), -15.5 + Math.sin(ta) * 6);
      turtleMesh.position.copy(turtle);
      // nose up as it climbs, down as it dips: the slope of its own path
      const climb = Math.atan2(-2.2 * 2 * Math.cos(ta * 2 + 0.6), Math.hypot(Math.sin(ta) * 15, Math.cos(ta) * 6));
      e.set(Math.sin(t * 1.4) * 0.1, Math.atan2(-Math.cos(ta) * 6, -Math.sin(ta) * 15), climb, 'YZX');
      turtleMesh.quaternion.setFromEuler(e);
      turtleMesh.scale.setScalar(1.15);

      // the ray keeps close to the sand at the foot of the reef
      const ra = t * 0.03 + 1;
      const rx = -86 + Math.cos(ra) * 15;
      const rz = -27.3 + Math.sin(ra) * 1;
      ray.set(rx, floorY(rx, rz) + 0.32 + Math.sin(t * 0.8) * 0.05, rz);
      rayMesh.position.copy(ray);
      rayMesh.rotation.set(0, Math.atan2(-Math.cos(ra) * 1, -Math.sin(ra) * 15), 0);
      rayMesh.scale.set(1.3, 1 + Math.sin(t * 1.7) * 0.25, 1.3 + Math.sin(t * 1.7) * 0.04);

      // specks hang in the water all round the camera
      const sp = speckGeo.attributes.position as THREE.BufferAttribute;
      const wrap = (v: number, c: number) => c + ((((v - c) % BOX) + BOX * 1.5) % BOX) - BOX / 2;
      for (let i = 0; i < SPECKS; i++) {
        const y = wrap(speckBase[i * 3 + 1] + Math.sin(t * 0.2 + i) * 0.3, cam.y);
        sp.setXYZ(i, wrap(speckBase[i * 3] + t * 0.05, cam.x), Math.min(y, SEA - 0.1), wrap(speckBase[i * 3 + 2] + t * 0.03, cam.z));
      }
      sp.needsUpdate = true;

      // bubbles rise, wobble and are gone at the surface
      const bp = bubbleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < BUBBLES; i++) {
        const b = bubble[i];
        if (b.life > 0) {
          b.life -= dt;
          b.y += dt * (0.55 + b.seed * 0.35);
          if (b.y > SEA - 0.05) b.life = 0;
        }
        if (b.life > 0) bp.setXYZ(i, b.x + Math.sin(t * 3 + b.seed * 20) * 0.06, b.y, b.z + Math.cos(t * 2.6 + b.seed * 31) * 0.06);
        else bp.setXYZ(i, 0, -500, 0);
      }
      bp.needsUpdate = true;
    },
    breathe(at) {
      for (let k = 0; k < 6; k++) {
        const b = bubble[nextBubble];
        nextBubble = (nextBubble + 1) % BUBBLES;
        b.seed = br();
        b.x = at.x + (br() - 0.5) * 0.14;
        b.y = at.y + br() * 0.22;
        b.z = at.z + (br() - 0.5) * 0.14;
        b.life = 14;
      }
    },
    setQuality(next) {
      specks.visible = next.name !== 'low';
    },
    dispose() {
      for (const x of owned) x.dispose();
      fish.dispose();
      SHARED.ramp.value = null;
      SHARED.caustic.value = null;
    },
  };
}
