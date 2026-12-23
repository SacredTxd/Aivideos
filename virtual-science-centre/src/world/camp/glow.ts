// What the exhibits on the star hill share. There are no white lamps up there, so an exhibit has to shine a little by
// itself after dark: a material whose pieces each carry their own strength of glow, printed plates that are lit from
// behind, the light of a lamp that belongs to the exhibit (the Sun of the orrery), and soft dots for stars and gas.
import * as THREE from 'three';
import { merge, tint } from '../../core/geo';
import type { Anchor, CameraShot } from '../../core/types';
import { fitShot } from '../../stations/arrows';
import { Plates, type Batches, type ExhibitKit } from '../hall';
import { glowAtNight, NIGHT } from '../night';
import { Parts } from './parts';

/** a piece of an exhibit: its shape, its colour, how strongly it glows at night (0 to about 2), and whether that glow is only light from the exhibit's own Sun */
export type LitPiece = [shape: THREE.BufferGeometry, colour: THREE.ColorRepresentation, glow?: number, sunlit?: boolean];

/** One shape from tinted pieces, each with its glow, ready for `Parts` with a `litMaterial`. */
export function lit(pieces: LitPiece[]): THREE.BufferGeometry {
  const list = pieces.map(([g, c, glow = 0, sunlit = false]) => {
    const flat = tint(g.index ? g.toNonIndexed() : g, c);
    const uv = new Float32Array(flat.attributes.position.count * 2);
    for (let i = 0; i < uv.length; i += 2) {
      uv[i] = glow;
      uv[i + 1] = sunlit ? 1 : 0;
    }
    flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return flat;
  });
  const out = merge(list);
  for (const g of list) g.dispose();
  for (const [g] of pieces) g.dispose();
  return out;
}

/** Coloured parts, lit by the world's own lights by day and glowing at night as each piece says. `sun` is the place of the exhibit's own lamp, in the world. */
export function litMaterial(o: { roughness?: number; sun?: { value: THREE.Vector3 }; side?: THREE.Side } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.roughness ?? 0.55, metalness: 0, side: o.side ?? THREE.FrontSide });
  const sun = o.sun ?? { value: new THREE.Vector3(0, 1e4, 0) };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.campNight = NIGHT;
    shader.uniforms.campSun = sun;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 campSun; varying vec2 vLit; varying vec3 vToSun;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLit = uv; vToSun = (viewMatrix * vec4(campSun, 1.0)).xyz - mvPosition.xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float campNight; varying vec2 vLit; varying vec3 vToSun;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vLit.x * campNight * mix(1.0, 0.035 + max(0.0, dot(normal, normalize(vToSun))), vLit.y);');
  };
  m.customProgramCacheKey = () => 'camp-lit';
  // its glow would be lost in a part's far-off stand-in (see far.ts)
  m.userData.glows = true;
  return m;
}

/** `Parts` in the glowing material, with a known extent, so that they are not drawn while they are out of the picture. */
export function litParts<K extends string>(name: string, shapes: Record<K, THREE.BufferGeometry>, centre: [number, number, number], radius: number, o: Parameters<typeof litMaterial>[0] = {}): Parts<K> {
  const parts = new Parts<K>(name, shapes, litMaterial(o));
  parts.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...centre), radius);
  parts.mesh.boundingBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...centre), new THREE.Vector3(radius * 2, radius * 2, radius * 2));
  parts.mesh.frustumCulled = true;
  parts.mesh.receiveShadow = false;
  return parts;
}

/** the batches of the camp's exhibits, with the plates of the star hill beside them */
export interface HillBatches extends Batches {
  signs: Plates;
}
export const makeSigns = (): Plates => new Plates('camp-hill-signs', 1024);

/** The glowing plates, for an exhibit that stands at this anchor. (The hall only moves the batches it knows.) */
export function signsAt(kit: ExhibitKit, a: Anchor): Plates {
  const signs = (kit as ExhibitKit & HillBatches).signs;
  signs.xf = new THREE.Matrix4().makeRotationY(a.yaw).setPosition(a.x, a.y, a.z);
  return signs;
}

/** All the glowing plates as one mesh: they reflect the light like any other plate, and shine softly at night. */
export function buildSigns(signs: Plates): THREE.Mesh | null {
  const mesh = signs.build();
  if (!mesh) return null;
  const m = mesh.material as THREE.MeshStandardMaterial;
  m.emissive.setHex(0xffffff);
  m.emissiveMap = m.map;
  glowAtNight(m, 0, 0.62);
  return mesh;
}

/** the vertex and fragment shader of round soft dots: `size` in metres, colour and strength for each dot */
const DOT_VERTEX = `uniform float height; uniform float strength; attribute vec4 aDot; varying vec4 vDot;
  void main(){ vDot = vec4(color, aDot.x * strength); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
    gl_PointSize = aDot.x * strength <= 0.0 ? 0.0 : max(1.5, aDot.y * projectionMatrix[1][1] * height * 0.5 / -mv.z); }`;
const DOT_FRAGMENT = 'varying vec4 vDot; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float k = max(0.0, 1.0 - r); gl_FragColor = vec4(vDot.rgb * vDot.a * k * k, 1.0); }';

/** Soft glowing dots drawn in one call: stars of a galaxy, grains of a gas cloud. They add their light to what lies behind them. */
export class Dots {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly at: Float32Array;
  readonly colour: Float32Array;
  /** strength and size (metres) of each dot */
  readonly dot: Float32Array;

  constructor(name: string, readonly count: number, centre: [number, number, number], radius: number) {
    this.at = new Float32Array(count * 3);
    this.colour = new Float32Array(count * 3).fill(1);
    this.dot = new Float32Array(count * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.colour, 3));
    g.setAttribute('aDot', new THREE.BufferAttribute(this.dot, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...centre), radius);
    const material = new THREE.ShaderMaterial({ uniforms: { height: { value: 720 }, strength: { value: 1 } }, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexShader: DOT_VERTEX, fragmentShader: DOT_FRAGMENT });
    this.points = new THREE.Points(g, material);
    this.points.name = name;
    this.points.renderOrder = 3;
    const size = new THREE.Vector2();
    this.points.onBeforeRender = (r) => {
      material.uniforms.height.value = r.getDrawingBufferSize(size).y;
    };
  }

  set(i: number, x: number, y: number, z: number): void {
    this.at[i * 3] = x;
    this.at[i * 3 + 1] = y;
    this.at[i * 3 + 2] = z;
  }
  look(i: number, colour: THREE.Color, strength: number, size: number): void {
    colour.toArray(this.colour, i * 3);
    this.dot[i * 4] = strength;
    this.dot[i * 4 + 1] = size;
  }
  /** call after moving dots, and after changing how they look */
  moved(): void {
    this.points.geometry.attributes.position.needsUpdate = true;
  }
  changed(): void {
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.aDot.needsUpdate = true;
  }
  set strength(v: number) {
    this.points.material.uniforms.strength.value = v;
    this.points.visible = v > 0.004;
  }
  dispose(): void {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}

/** a soft round glow that always faces the camera, for a star or the place a hand has reached */
export function halo(colour: THREE.ColorRepresentation, map: THREE.Texture): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  s.renderOrder = 4;
  return s;
}

/** A station camera that follows something that moves: each frame it eases towards the shot asked for. */
export class Follow {
  /** the shot to hand to the game: always this same object */
  readonly shot: { position: THREE.Vector3; target: THREE.Vector3; fov: number };

  constructor(private readonly camera: THREE.PerspectiveCamera, first: CameraShot, halfWidth: number) {
    const f = fitShot(first, camera.aspect, halfWidth);
    this.shot = { position: f.position.clone(), target: f.target.clone(), fov: f.fov ?? 60 };
  }
  /** `halfWidth` metres either side of the target stay in view on a narrow screen; `cut` jumps there at once (for reduced motion) */
  update(want: CameraShot, halfWidth: number, dt: number, cut: boolean, rate = 4.5): void {
    const f = fitShot(want, this.camera.aspect, halfWidth);
    const k = cut ? 1 : 1 - Math.exp(-dt * rate);
    this.shot.position.lerp(f.position, k);
    this.shot.target.lerp(f.target, k);
    this.shot.fov += ((f.fov ?? 60) - this.shot.fov) * k;
  }
}

/** a whole number the way it is printed in school books: "3600", "12 000" (kept on one line) */
export const figures = (n: number): string => (Math.abs(n) < 10000 ? String(Math.round(n)) : Math.round(n).toLocaleString('en-GB').replace(/,/g, '\u00a0'));

/** the colours of the signs: a dark blue ground that shines hardly at all, warm and pale letters */
export const SIGN = { ground: '#0c1526', pale: '#dfe9f7', warm: '#ffd98a', dim: '#8fa6c4', line: '#4d6b94', blue: '#7fd0ff', red: '#ff8a70' } as const;
