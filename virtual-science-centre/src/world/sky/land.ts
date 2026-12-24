// The land under a flight: one great plane with the painted country on it (country.ts), out to a horizon that the haze
// softens, the trees and houses that stand near the museum, and clouds. It is drawn only while the student is up, behind
// everything else, so it needs no place in the depth buffer.
import * as THREE from 'three';
import { rng, TAU } from '../../core/math';
import { canvasTex, fbm } from '../../core/textures';
import type { Ctx, Quality } from '../../core/types';
import type { Materials } from '../campus/base/materials';
import { meanOf } from '../far';
import { NIGHT } from '../night';
import { HOME, houses, paint, trees, type Tree } from './country';
import { takeShade, type Shade } from './shade';

/** how far the two pictures of the country reach from the museum, in metres */
const FINE = 2048;
const WIDE = 24000;
/** squares of wood farther off than this many metres have plainer crowns */
const PLAIN = 170;
/** the clouds: where their flat undersides are, and how wide the hole in them over the flying field is */
const CLOUD = { base: 820, tall: 210, clear: 330, from: { x: 141, z: -30 } };

export interface Land {
  object: THREE.Group;
  /** the work of painting and planting, in pieces of a few dozen milliseconds: call until it says it is done */
  prepare(): boolean;
  update(eye: THREE.Vector3): void;
  dispose(): void;
}

const srgb = (r: number, g: number, b: number): string => `#${new THREE.Color(r, g, b).getHexString()}`;

export function buildLand(ctx: Ctx, mats: Materials, sun: THREE.Vector3, quality: Quality, shade: Shade): Land {
  const object = new THREE.Group();
  object.name = 'land';
  const low = quality.name === 'low';
  const trash: { dispose(): void }[] = [];
  const tone = meanOf(mats.terrain.map!) ?? { r: 0.05, g: 0.14, b: 0.02 };
  const lawn = srgb(tone.r * 0.98, tone.g * 0.98, tone.b * 0.98);

  const picture = (half: number, px: number, fine: boolean): { colour: THREE.CanvasTexture; info: THREE.CanvasTexture } => {
    const make = (n: number): CanvasRenderingContext2D => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = n;
      return canvas.getContext('2d')!;
    };
    const [colour, info] = [make(px), make(px / 2)];
    paint({ colour, info, half, fine, lawn });
    const tex = (c: CanvasRenderingContext2D, space: THREE.ColorSpace): THREE.CanvasTexture => {
      const t = new THREE.CanvasTexture(c.canvas);
      t.flipY = false;
      t.colorSpace = space;
      t.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
      trash.push(t);
      return t;
    };
    return { colour: tex(colour, THREE.SRGBColorSpace), info: tex(info, THREE.NoColorSpace) };
  };

  let near: ReturnType<typeof picture>;
  let far: ReturnType<typeof picture>;
  const middle = new THREE.Vector2(HOME.x, HOME.z);
  let ground: THREE.Mesh | null = null;
  let clouds: Clouds | null = null;
  const woods = new THREE.Group();
  let full: THREE.BufferGeometry;
  let plain: THREE.BufferGeometry;

  const jobs: (() => void)[] = [
    () => (near = picture(FINE, low ? 1024 : 2048, true)),
    () => (far = picture(WIDE, low ? 1024 : 2048, false)),
    () => {
      const m = new THREE.MeshStandardMaterial({ roughness: 1, depthTest: false, depthWrite: false });
      const grey = 1 / (tone.r * 0.3 + tone.g * 0.6 + tone.b * 0.1);
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, {
          fineMap: { value: near.colour }, fineInfo: { value: near.info }, wideMap: { value: far.colour }, wideInfo: { value: far.info },
          blades: { value: mats.terrain.map }, cloud: { value: mats.cloudNoise }, middle: { value: middle }, night: NIGHT, grey: { value: grey },
        });
        takeShade(shader, shade, '(modelMatrix * vec4(position, 1.0)).xyz');
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vLand;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = (modelMatrix * vec4(position, 1.0)).xz;');
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec2 vLand; uniform sampler2D fineMap, fineInfo, wideMap, wideInfo, blades, cloud; uniform vec2 middle; uniform float night, grey;
            vec3 landInfo;`,
          )
          .replace(
            '#include <map_fragment>',
            `{
              vec2 p = vLand - middle;
              // edges are ragged, not ruled: the picture is looked up a few metres to one side or the other
              vec2 ragged = vec2(texture2D(cloud, vLand / 61.0).r, texture2D(cloud, vLand / 53.0 + 0.4).r) - 0.5;
              vec2 far = p / ${(WIDE * 2).toFixed(1)} + 0.5;
              vec2 near = (p + ragged * 4.0 * smoothstep(210.0, 260.0, max(abs(p.x), abs(p.y)))) / ${(FINE * 2).toFixed(1)} + 0.5;
              float k = 1.0 - smoothstep(${(FINE * 0.8).toFixed(1)}, ${(FINE * 0.97).toFixed(1)}, max(abs(p.x), abs(p.y)) + ragged.x * 260.0);
              diffuseColor.rgb = mix(texture2D(wideMap, far).rgb, texture2D(fineMap, near).rgb, k);
              landInfo = mix(texture2D(wideInfo, far).rgb, texture2D(fineInfo, near).rgb, k);
              float dry = 1.0 - landInfo.g;
              // from low down the blades of the museum's own lawn; higher up patches of lighter and darker ground
              float blade = dot(texture2D(blades, vLand / 5.0).rgb, vec3(0.3, 0.6, 0.1)) * grey;
              float patchy = texture2D(cloud, vLand / 830.0).r * 0.6 + texture2D(cloud, vLand / 3100.0).r * 0.4;
              diffuseColor.rgb *= mix(1.0, mix(1.0, blade, 0.62) * (0.72 + 0.56 * patchy), dry);
              diffuseColor.rgb *= 1.0 + landInfo.b * (texture2D(cloud, vLand / 23.0).r - 0.5) * 0.9;
            }`,
          )
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(1.0, 0.36, landInfo.g);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.38) * landInfo.r * night * 1.5;');
      };
      m.customProgramCacheKey = () => 'land';
      ground = new THREE.Mesh(new THREE.CircleGeometry(WIDE - 1500, 64).rotateX(-Math.PI / 2), m);
      ground.name = 'land-ground';
      ground.renderOrder = -8;
      ground.frustumCulled = false;
      trash.push(ground.geometry, m);
      object.add(ground);
    },
    () => {
      // crowns: a rough ball, a few dozen triangles each, in squares of the map, so that only those in the picture are sent
      const ball = (crown: THREE.BufferGeometry): THREE.BufferGeometry => {
        const p = crown.attributes.position;
        const n = crown.attributes.normal;
        const shades = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
          // the same bump and the same shade for every corner that shares this point
          const bump = Math.sin(x * 9.1 + z * 6.3) * Math.cos(z * 7.7 - y * 5.9);
          const b = 1 + 0.15 * bump;
          p.setXYZ(i, x * b, 0.94 + y * b, z * b);
          n.setXYZ(i, x, y + 0.25, z);
          // dark below, where the crowns stand close together, and uneven all over
          const shade = (0.42 + 0.58 * Math.min(1, Math.max(0, y * 0.75 + 0.55))) * (1 + 0.32 * bump);
          shades.set([shade, shade, shade * 0.94], i * 3);
        }
        crown.normalizeNormals();
        crown.setAttribute('color', new THREE.BufferAttribute(shades, 3));
        trash.push(crown);
        return crown;
      };
      // a plain one for the squares farther off, where a tree is a few points across
      plain = ball(new THREE.SphereGeometry(1, 6, 3).toNonIndexed());
      full = low ? plain : ball(new THREE.IcosahedronGeometry(1, 1));
      // clumps of leaves, light on dark, so that a crown close by is not a bare ball
      const leaves = canvasTex(
        256,
        256,
        (c, w) => {
          const R = rng(41);
          c.fillStyle = '#7d7d76';
          c.fillRect(0, 0, w, w);
          for (let i = 0; i < 620; i++) {
            const [x, y, r] = [R() * w, R() * w, 5 + R() * 9];
            const t = i / 620;
            const g = Math.round(96 + t * 120 + R() * 36);
            c.fillStyle = `rgba(${g},${g},${Math.round(g * 0.82)},0.55)`;
            // drawn again across the edges, so that the picture repeats without a seam
            for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) {
              c.beginPath();
              c.ellipse(x + dx, y + dy, r, r * 0.62, R() * 3, 0, TAU);
              c.fill();
            }
          }
        },
        { repeat: [3, 2] },
      );
      trash.push(leaves);
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: leaves });
      const squares = new Map<string, Tree[]>();
      for (const t of trees(low ? 620 : 980, low ? 18 : 13)) {
        const key = `${Math.floor(t.x / 330)},${Math.floor(t.z / 330)}`;
        squares.set(key, [...(squares.get(key) ?? []), t]);
      }
      const at = new THREE.Matrix4();
      const c = new THREE.Color();
      for (const list of squares.values()) {
        const mesh = new THREE.InstancedMesh(full, m, list.length);
        list.forEach((t, i) => {
          at.makeRotationY(t.tone * TAU).scale(new THREE.Vector3(t.size, t.size * (0.9 + t.tone * 0.35), t.size)).setPosition(t.x, 0, t.z);
          mesh.setMatrixAt(i, at);
          mesh.setColorAt(i, c.setHSL(0.255 + t.tone * 0.065, 0.5, 0.3 + ((t.tone * 7) % 1) * 0.13));
        });
        mesh.name = 'land-trees';
        mesh.computeBoundingSphere();
        trash.push(mesh);
        woods.add(mesh);
      }
      trash.push(m);
      object.add(woods);
    },
    () => {
      const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed();
      const roof = new THREE.BufferGeometry();
      const [a, b, c0, d, e, f] = [[-0.55, 1, -0.58], [0.55, 1, -0.58], [0.55, 1, 0.58], [-0.55, 1, 0.58], [-0.55, 1.62, 0], [0.55, 1.62, 0]];
      roof.setAttribute('position', new THREE.Float32BufferAttribute([d, c0, f, d, f, e, b, a, e, b, e, f, a, d, e, c0, b, f].flat(), 3));
      roof.computeVertexNormals();
      box.deleteAttribute('uv');
      const list = houses(true).filter((h) => Math.hypot(h.x - HOME.x, h.z - HOME.z) < 1700);
      const at = new THREE.Matrix4();
      for (const [g, name] of [[box, 'land-walls'], [roof, 'land-roofs']] as const) {
        const m = new THREE.MeshLambertMaterial();
        const mesh = new THREE.InstancedMesh(g, m, list.length);
        list.forEach((h, i) => {
          at.makeRotationY(-h.turn).scale(new THREE.Vector3(h.w, h.w > 17 ? 9 : 5, h.d)).setPosition(h.x, 0, h.z);
          mesh.setMatrixAt(i, at);
          mesh.setColorAt(i, new THREE.Color(name === 'land-walls' ? ['#e9e2d2', '#dcd6c8', '#efe9dc'][i % 3] : ['#b8583a', '#a84a33', '#8c4a3a', '#c06a45', '#7a7f88', '#bdb8ac'][h.roof]));
        });
        mesh.name = name;
        mesh.computeBoundingSphere();
        trash.push(mesh, g, m);
        object.add(mesh);
      }
    },
    () => {
      clouds = buildClouds(sun, low);
      trash.push(clouds);
      object.add(clouds.mesh);
    },
  ];

  return {
    object,
    prepare() {
      jobs.shift()?.();
      return !jobs.length;
    },
    update(eye) {
      ground?.position.set(eye.x, 0, eye.z);
      clouds?.update();
      // from high up the painted crowns are all that can be seen
      woods.visible = eye.y < 800;
      if (woods.visible)
        for (const w of woods.children as THREE.InstancedMesh[]) {
          const s = w.boundingSphere!;
          const away = Math.hypot(eye.x - s.center.x, eye.y - s.center.y, eye.z - s.center.z) - s.radius;
          w.geometry = away > PLAIN ? plain : full;
        }
    },
    dispose() {
      object.removeFromParent();
      for (const t of trash) t.dispose();
    },
  };
}

interface Clouds {
  mesh: THREE.Mesh;
  update(): void;
  dispose(): void;
}

/** Fair-weather clouds: heaps of soft puffs with a flat underside, lit from above. They all face the camera. */
function buildClouds(sun: THREE.Vector3, low: boolean): Clouds {
  const R = rng(88);
  const spots: number[] = [];
  const looks: number[] = [];
  const count = low ? 16 : 30;
  for (let i = 0; i < count; i++) {
    // the nearest ones stand in a ring round the field, the others farther and farther out
    const far = Math.pow(i / count, 1.7);
    const a = i * 2.399 + R() * 0.5;
    const size = 90 + R() * 130 + far * 260;
    const d = CLOUD.clear + size * 1.25 + far * 7600;
    const [cx, cz] = [CLOUD.from.x + Math.cos(a) * d, CLOUD.from.z + Math.sin(a) * d];
    const base = CLOUD.base + R() * 90;
    const puffs = low ? 9 : 16;
    for (let k = 0; k < puffs; k++) {
      const u = Math.sqrt(R());
      const b = R() * TAU;
      const rise = Math.pow(R(), 1.4) * (1 - u * 0.75);
      const r = size * (0.34 + 0.3 * (1 - u)) * (0.8 + R() * 0.4);
      spots.push(cx + Math.cos(b) * u * size, base + r * 0.42 + rise * CLOUD.tall * (size / 160), cz + Math.sin(b) * u * size * 0.8, r);
      // which way out of the cloud this puff faces, and how it is turned
      const out = new THREE.Vector3(Math.cos(b) * u, rise * 1.5 - 0.25, Math.sin(b) * u).normalize();
      looks.push(out.x, out.y, out.z, R() * TAU);
    }
  }
  const puff = canvasTex(128, 128, (c, w) => {
    const n = fbm(128, 77, { oct: 4, fx: 4, fy: 4 });
    const im = c.createImageData(w, w);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x / w - 0.5, y / w - 0.5) * 2;
        const v = Math.max(0, 1 - d * d) * 1.5 - (1 - n[y * w + x]) * 0.95;
        const k = Math.min(1, Math.max(0, v * 1.7));
        im.data.set([255, 255, 255, k * k * (3 - 2 * k) * 255], (y * w + x) * 4);
      }
    c.putImageData(im, 0, 0);
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots), 4));
  g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(looks), 4));
  g.instanceCount = spots.length / 4;
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { puff: { value: null }, night: { value: 0 }, high: { value: 1 }, sun: { value: sun } }]);
  uniforms.sun.value = sun;
  uniforms.puff.value = puff;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms,
    vertexShader: `
      attribute vec4 spot; attribute vec4 look; uniform vec3 sun; varying vec2 vUv; varying float vLit; varying float vNear;
      #include <fog_pars_vertex>
      void main(){
        vec2 q = mat2(cos(look.w), sin(look.w), -sin(look.w), cos(look.w)) * position.xy;
        vUv = q * 0.5 + 0.5;
        vec4 mvPosition = viewMatrix * vec4(spot.xyz, 1.0);
        vNear = smoothstep(spot.w * 0.5, spot.w * 1.7, -mvPosition.z);
        mvPosition.xy += position.xy * spot.w * vec2(1.25, 0.86);
        vec2 side = (viewMatrix * vec4(sun, 0.0)).xy;
        vLit = clamp(0.46 + dot(look.xyz, sun) * 0.42 + dot(position.xy, side) * 0.34, 0.0, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D puff; uniform float night; uniform float high; varying vec2 vUv; varying float vLit; varying float vNear;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        float a = texture2D(puff, vUv).a * vNear * 0.9;
        if (a < 0.01) discard;
        vec3 day = mix(vec3(0.47, 0.55, 0.69), vec3(1.16, 1.13, 1.07), vLit) * mix(0.55, 1.0, high);
        gl_FragColor = vec4(mix(day, mix(vec3(0.02, 0.028, 0.05), vec3(0.075, 0.09, 0.14), vLit), night), a);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'clouds';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    mesh,
    update() {
      m.uniforms.night.value = NIGHT.value;
      m.uniforms.high.value = Math.min(1, Math.max(0, sun.y * 3));
    },
    dispose() {
      g.dispose();
      m.dispose();
      puff.dispose();
    },
  };
}

