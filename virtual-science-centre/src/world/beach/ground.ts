// The sand and the shallows: one sheet that is grass at the back and sand towards the sea, dry, then wet, then rippled
// under the water; and the water of the bay over it, clear at the edge and deeper green further out, with small waves that
// break, run up the sand as a thin sheet of foam and slide back. Both are drawn with the campus, since the sea and
// the lawn run on into them on every side.
import * as THREE from 'three';
import { boxCollider, collisionOnly } from '../../core/geo';
import { fbm, fieldTex, normalTex } from '../../core/textures';
import type { Ctx } from '../../core/types';
import type { Materials } from '../campus/base/materials';
import { FIRE } from './layout';
import { bareSand, LAP, sandAt, shoreX, SHAPED, SHEET } from './shore';

type Noise = (x: number, z: number, oct?: number) => number;
const SEA_Y = -0.9;
const even = (a: number, b: number, step: number): number[] => {
  const n = Math.round((b - a) / step);
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};

/**
 * How far up the sand the water reaches just now, in metres inland of the mean water's edge: two trains of small waves,
 * each running up quickly and sliding back slowly, a little earlier or later along the beach.
 */
const SWASH = `
  uniform float uSea;
  float run(float u){ return u < 0.34 ? sin(u / 0.34 * 1.5708) : 1.0 - smoothstep(0.0, 1.0, (u - 0.34) / 0.66); }
  vec2 swash(float z){
    float a = uSea / 6.8 + 0.24 * sin(z * 0.13) + 0.12 * sin(z * 0.31 + 1.0);
    float b = uSea / 9.7 + 0.31 * sin(z * 0.09 + 2.0) + 0.1 * sin(z * 0.27);
    float edge = 0.18 * sin(z * 1.7) + 0.1 * sin(z * 3.9 + 1.0);
    float fa = 2.7 * (0.82 + 0.18 * sin(z * 0.21 + 0.6)) * run(fract(a));
    float fb = 2.1 * (0.8 + 0.2 * sin(z * 0.17 + 4.0)) * run(fract(b));
    float up = max(fa, fb);
    return vec2(-0.35 + up + edge * smoothstep(0.1, 1.2, up), fa > fb ? fract(a) : fract(b));
  }`;

/** the ground round the campfire, dark with ash: x, z and how far it reaches */
const ASH = new THREE.Vector3(FIRE.x, FIRE.z, 2.5);
/** where the student wades (x, z) and how much they stir up the water, 0 to 1 */
export const WADER = { value: new THREE.Vector3(0, 0, 0) };

/** 1 while the Sun is low, 0 by day and at night: the glow on the sand */
export const DUSK = { value: 0 };
/** what that glow makes of the colour of sand */
export const GLOW = [1.36, 1.04, 0.76] as const;
/** the two sheets, for the beach to put away while buildings and banks stand before them */
export const SHEETS: THREE.Object3D[] = [];

export interface Shore {
  sand: THREE.Mesh;
  sea: THREE.Mesh;
  colliders: THREE.BufferGeometry[];
}

/** the lawn's own tint at a point, so that the sheet's grass and the campus's are one */
type Tint = (x: number, z: number, out: THREE.Color) => THREE.Color;

export function buildShore(ctx: Ctx, mats: Materials, noise: Noise, heightAt: (x: number, z: number) => number, tint: Tint): Shore {
  // someone who has asked for less motion sees the waves move very slowly
  const sea = { get value() { return ctx.time.value * (ctx.reducedMotion ? 0.12 : 1); } };
  const S = SHAPED;

  /* ---- where the sand gives way to grass, as a picture of the ground from above: finer than the sheet's own mesh ---- */
  const M = 256;
  const bare = new Uint8Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) bare[j * M + i] = 255 * bareSand(S.minX + ((i + 0.5) / M) * (S.maxX - S.minX), S.minZ + ((j + 0.5) / M) * (S.maxZ - S.minZ), noise);
  const bareMap = new THREE.DataTexture(bare, M, M, THREE.RedFormat);
  bareMap.minFilter = bareMap.magFilter = THREE.LinearFilter;
  bareMap.needsUpdate = true;
  const place = new THREE.Vector4(S.minX, S.minZ, 1 / (S.maxX - S.minX), 1 / (S.maxZ - S.minZ));

  /* ---- the sheet ---- */
  // (in its last few centimetres on land it dips under the terrain, so that nobody sees through between the two)
  const xs = [...even(S.minX, -76, 3.2), ...even(-76, -55, 1.05).slice(1), ...even(-55, S.maxX - LAP, 2).slice(1), S.maxX];
  const zs = [S.minZ, ...even(S.minZ + LAP, S.maxZ - LAP, 1.9), S.maxZ];
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const shore: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  for (const z of zs)
    for (const x of xs) {
      pos.push(x, heightAt(x, z) + (x === S.maxX || z === S.minZ || z === S.maxZ ? -0.03 : SHEET), z);
      uv.push(x / 5, z / 5);
      tint(x, z, c);
      col.push(c.r, c.g, c.b);
      shore.push(x - shoreX(z));
    }
  const NX = xs.length;
  for (let j = 0; j < zs.length - 1; j++)
    for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i;
      idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aShore', new THREE.Float32BufferAttribute(shore, 1));
  g.setIndex(idx);
  g.computeVertexNormals();

  const N = 256;
  const grain = fbm(N, 401, { oct: 3, fx: 80, fy: 80, gain: 0.7 });
  const mottle = fbm(N, 402, { oct: 4, fx: 6, fy: 6 });
  // red: fine grains, green: soft mottling, blue: bits of shell and weed
  const flecks = fbm(N, 403, { oct: 2, fx: 64, fy: 64, gain: 0.5 });
  const sandMap = fieldTex(grain, N, (v, x, y) => [v * 255, mottle[y * N + x] * 255, flecks[y * N + x] * 255], { data: true });
  // ripples: long crests that wander and fork, ten to a tile of 2 m; and the pocks and heaps of dry, trodden sand
  const warp = fbm(N, 404, { oct: 3, fx: 3, fy: 4 });
  const ripple = new Float32Array(N * N);
  const trodden = new Float32Array(N * N);
  const heaps = fbm(N, 405, { oct: 3, fx: 14, fy: 14, gain: 0.55 });
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const p = Math.sin((x / N) * Math.PI * 2 * 10 + (warp[i] - 0.5) * 16);
      ripple[i] = Math.pow(p * 0.5 + 0.5, 1.4) * 0.75 + grain[i] * 0.12;
      trodden[i] = heaps[i] * 1.5 + grain[i] * 0.16;
    }
  const rippleMap = normalTex(ripple, N, 1.5);
  const troddenMap = normalTex(trodden, N, 1.7);
  for (const t of [sandMap, rippleMap, troddenMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;

  const lawn = mats.terrain;
  const material = new THREE.MeshStandardMaterial({ map: lawn.map, normalMap: lawn.normalMap, roughness: lawn.roughness, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSea: sea, sandMap: { value: sandMap }, rippleMap: { value: rippleMap }, troddenMap: { value: troddenMap }, uAsh: { value: ASH }, uGlow: DUSK, bareMap: { value: bareMap }, uBare: { value: place } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShore; varying float vShore; varying vec2 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = aShore; vPlace = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vShore; varying vec2 vPlace; uniform sampler2D bareMap; uniform vec4 uBare; uniform sampler2D sandMap; uniform sampler2D rippleMap; uniform sampler2D troddenMap; uniform vec3 uAsh; uniform float uGlow;
        ${SWASH}
        float sandBare; float sandWet; float sandFilm;`)
      .replace('#include <map_fragment>', `
        vec4 lawnTexel = texture2D(map, vMapUv);
        vec3 fine = texture2D(sandMap, vPlace / 1.3).rgb;
        vec3 broad = texture2D(sandMap, vPlace / 11.0 + 0.37).rgb;
        float bareAt = texture2D(bareMap, (vPlace - uBare.xy) * uBare.zw).r;
        vec3 clump = texture2D(sandMap, vPlace / 3.7 + 0.11).rgb;
        sandBare = smoothstep(0.38, 0.6, bareAt + (clump.g - 0.5) * 0.6 + (fine.g - 0.5) * 0.45 + (fine.r - 0.5) * 0.3);
        float s = vShore + (broad.g - 0.5) * 1.5 + 0.25 * sin(vPlace.y * 0.9);
        sandWet = 1.0 - smoothstep(2.5, 3.9, s);
        // the last wave leaves the sand darker for a while, and shining
        vec2 w = swash(vPlace.y);
        sandFilm = smoothstep(w.x + 0.9, w.x - 0.4, vShore) * step(-0.5, vShore);
        vec3 dry = mix(vec3(0.505, 0.368, 0.205), vec3(0.680, 0.532, 0.330), broad.g * 0.75 + fine.r * 0.35 - 0.05);
        // (the hollows of the trodden sand lie darker, whatever the light)
        dry *= (0.86 + 0.28 * fine.r) * (0.80 + 0.40 * clump.g) * (0.90 + 0.2 * fine.g);
        // a few bits of shell, in some places more than in others
        dry = mix(dry, vec3(0.80, 0.70, 0.55), smoothstep(0.76, 0.84, fine.b) * smoothstep(0.42, 0.66, clump.b) * 0.5);
        // a line of weed and shell grit where the last high water stood
        float line = smoothstep(0.5, 0.0, abs(s - 4.25 - 0.5 * sin(vPlace.y * 0.37))) * smoothstep(0.5, 0.62, fine.g * 0.6 + fine.b * 0.5);
        dry = mix(dry, vec3(0.17, 0.12, 0.065), line * 0.6);
        // ash and charred sand round the campfire
        float ash = smoothstep(uAsh.z, uAsh.z * 0.35, distance(vPlace, uAsh.xy) + (fine.g - 0.5) * 1.6 + (broad.g - 0.5) * 1.2);
        dry = mix(dry, vec3(0.075, 0.066, 0.058) * (0.7 + 0.9 * fine.r), ash * 0.9);
        vec3 damp = dry * vec3(0.56, 0.52, 0.48);
        vec3 sandy = mix(dry, damp, sandWet);
        sandy *= 1.0 - 0.16 * sandFilm;
        // pale sand takes on the colour of the evening sky, more than the sky's soft light alone would show
        sandy *= mix(vec3(1.0), vec3(${GLOW.map((v) => v.toFixed(2)).join(', ')}), uGlow);
        vec3 grassy = lawnTexel.rgb * vColor.rgb;
        diffuseColor.rgb *= mix(grassy, sandy, sandBare);`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, mix(0.96, mix(0.5, 0.16, sandFilm), sandWet), sandBare);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
        vec3 troddenN = texture2D(troddenMap, vPlace / 2.3).xyz * 2.0 - 1.0;
        vec3 windN = texture2D(rippleMap, vPlace.yx / vec2(1.9, 1.5) + 0.2).xyz * 2.0 - 1.0;
        vec3 seaN = texture2D(rippleMap, vPlace / vec2(2.6, 2.9)).xyz * 2.0 - 1.0;
        float blown = smoothstep(0.5, 0.66, broad.g) * smoothstep(5.0, 8.0, vShore);
        float ribbed = smoothstep(1.4, -0.6, s) + 0.45 * smoothstep(0.52, 0.66, broad.g) * smoothstep(3.2, 2.0, s);
        vec2 sn = mix(troddenN.xy * 0.75, windN.yx * 0.5, blown) * (1.0 - sandWet) + seaN.xy * 0.9 * min(1.0, ribbed);
        mapN.xy = mix(mapN.xy, sn, sandBare);
        normal = normalize(tbn * vec3(mapN.xy, mapN.z));`);
  };
  material.customProgramCacheKey = () => 'beach-sand';
  const sand = new THREE.Mesh(g, material);
  sand.name = 'beach-sand';
  sand.receiveShadow = true;
  sand.userData.live = true;

  /* ---- the water of the bay ---- */
  const wx = [...even(S.minX, -76, 2.7), ...even(-76, -58, 0.75).slice(1)];
  const wz = even(S.minZ + 0.3, S.maxZ - 1, 1.55);
  const wpos: number[] = [];
  const wuv: number[] = [];
  const wa: number[] = [];
  const wi: number[] = [];
  for (const z of wz)
    for (const x0 of wx) {
      // (the lines of the mesh follow the water's edge, so that the foam runs along them)
      const x = x0 + (shoreX(z) + 67) * THREE.MathUtils.smoothstep(x0, -86, -74);
      const bed = sandAt(x, z, noise) + SHEET;
      wpos.push(x, Math.max(SEA_Y, bed + 0.018), z);
      wuv.push(x / 3, z / 3);
      wa.push(x - shoreX(z), bed);
    }
  const WX = wx.length;
  for (let j = 0; j < wz.length - 1; j++)
    for (let i = 0; i < WX - 1; i++) {
      const a = j * WX + i;
      wi.push(a, a + WX, a + 1, a + 1, a + WX, a + WX + 1);
    }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2));
  wg.setAttribute('aShore', new THREE.Float32BufferAttribute(wa, 2));
  wg.setIndex(wi);
  wg.computeVertexNormals();
  const lace = fieldTex(fbm(N, 406, { oct: 4, fx: 9, fy: 9, gain: 0.62 }), N, (v, x, y) => {
    // cells with bright rims, like foam that has begun to break up
    const cell = Math.abs(v - 0.5) * 2;
    return [Math.max(0, 1 - cell * 4.2) * 255, grain[y * N + x] * 255, mottle[y * N + x] * 255];
  }, { data: true });
  lace.wrapS = lace.wrapT = THREE.RepeatWrapping;
  const water = mats.water;
  const wet = new THREE.MeshStandardMaterial({ color: 0x2f6474, roughness: water.roughness, metalness: water.metalness, normalMap: water.normalMap, normalScale: water.normalScale, envMapIntensity: water.envMapIntensity, transparent: true, depthWrite: false });
  wet.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSea: sea, lace: { value: lace }, uWader: WADER });
    const crest = `
      // small waves come in one after another, rise as the water gets shallower and break into foam
      float crest(float s, float z, out float near){
        float k = uSea / 6.8 + 0.24 * sin(z * 0.13) + 0.12 * sin(z * 0.31 + 1.0);
        float way = smoothstep(-15.0, -0.5, s);
        float p = fract(k - 0.02 + (1.0 - way) * 1.9);
        near = smoothstep(-13.0, -3.0, s) * (1.0 - smoothstep(-1.2, 0.3, s));
        return pow(abs(1.0 - min(1.0, min(p, 1.0 - p) * 6.5)), 2.0) * near;
      }`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 aShore; varying vec2 vShore; varying vec3 vPlace;\n${SWASH}\n${crest}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vShore = aShore;
        { float n; float up = crest(aShore.x, position.z, n); transformed.y += up * 0.13; }
        vPlace = transformed;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vShore; varying vec3 vPlace; uniform sampler2D lace; uniform vec3 uWader;\n${SWASH}\n${crest}\nfloat foam;`)
      .replace('#include <color_fragment>', `
        vec2 w = swash(vPlace.z);
        float s = vShore.x;
        if (s > w.x + 0.02) discard;
        float deep = max(0.0, ${SEA_Y.toFixed(2)} - vShore.y);
        vec3 lines = texture2D(lace, vPlace.xz / 2.1 + vec2(-0.02 * w.x, 0.0)).rgb;
        vec3 broad = texture2D(lace, vPlace.xz / 7.3 + uSea * 0.004).rgb;
        float n; float up = crest(s, vPlace.z, n);
        // the front of the sheet, the lace it leaves behind, and the breaking crests
        float back = w.x - s;
        foam = smoothstep(0.34, 0.03, back + (lines.b - 0.5) * 0.5) * smoothstep(-0.35, 0.3, w.x + 0.2);
        foam = max(foam, lines.r * smoothstep(3.4, 0.2, back) * smoothstep(0.35, 0.55, broad.b) * 0.85);
        foam = max(foam, smoothstep(0.42, 0.8, up + (lines.b - 0.5) * 0.5 + (lines.g - 0.5) * 0.25));
        foam = max(foam, lines.r * smoothstep(0.05, 0.5, up) * 0.7);
        // rings run out from the legs of whoever wades
        float r = distance(vPlace.xz, uWader.xy);
        float ring = pow(abs(0.5 + 0.5 * sin(r * 11.0 - uSea * 7.0)), 3.0) * smoothstep(1.5, 0.3, r);
        foam = max(foam, uWader.z * (ring * 0.35 + smoothstep(0.42, 0.24, r) * 0.5 * smoothstep(0.35, 0.6, lines.b)));
        foam *= 0.94;
        vec3 clear = mix(vec3(0.33, 0.62, 0.58), vec3(0.08, 0.32, 0.36), smoothstep(0.05, 0.75, deep));
        clear = mix(clear, diffuse, smoothstep(0.6, 1.05, deep));
        diffuseColor.rgb = mix(clear, vec3(0.95, 0.97, 0.97), foam);
        float body = 0.16 + 0.84 * (1.0 - exp(-deep * 2.3));
        body = mix(body, 1.0, smoothstep(0.75, 1.05, deep));
        diffuseColor.a = max(body, foam);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.9, foam);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * (1.0 - foam) * smoothstep(-0.1, 0.7, deep + 0.15);');
  };
  wet.customProgramCacheKey = () => 'beach-sea';
  const seaMesh = new THREE.Mesh(wg, wet);
  seaMesh.name = 'beach-sea';
  seaMesh.renderOrder = 1;
  seaMesh.userData.live = true;

  /* ---- what the student walks on: the sheet itself, with solid ground under it ---- */
  const colliders = [
    collisionOnly(g.toNonIndexed()),
    boxCollider((-57.4 + S.maxX) / 2, -0.7, (124 + S.maxZ) / 2, S.maxX + 57.4, 1, S.maxZ - 124),
    boxCollider((S.minX - 57.4) / 2, -3.4, (S.minZ + S.maxZ) / 2, -57.4 - S.minX, 1.6, S.maxZ - S.minZ),
  ];
  SHEETS.splice(0, SHEETS.length, sand, seaMesh);
  return { sand, sea: seaMesh, colliders };
}
