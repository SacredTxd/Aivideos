// Points of light: the stars of the real sky, and streams of particles whose places follow from the film's clock alone.
import * as THREE from 'three';
import { rng, TAU } from '../../core/math';
import { STARS } from '../../world/stars.data';

/** Tell a point material how many pixels high the picture is, so that a point keeps its size on every screen. */
export function sized<T extends THREE.Points>(p: T): T {
  const size = new THREE.Vector2();
  p.onBeforeRender = (renderer) => {
    const rt = renderer.getRenderTarget();
    const h = rt ? rt.height : renderer.getDrawingBufferSize(size).y;
    ((p.material as THREE.ShaderMaterial).uniforms.px as THREE.IUniform).value = h;
  };
  p.frustumCulled = false;
  return p;
}

/** the colour of a star from its B-V index: blue-white to orange */
function starColour(bv: number, out: THREE.Color): THREE.Color {
  const k = Math.min(1, Math.max(0, (bv + 0.3) / 1.9));
  return out.setRGB(0.68 + 0.42 * k, 0.8 + 0.1 * Math.sin(k * 3) - 0.12 * k, 1.12 - 0.72 * k);
}

export interface SkyOptions {
  radius: number;
  /** the place on the Earth, in degrees north, and the sidereal time there in degrees; leave out for a sky seen from space */
  from?: { lat: number; sidereal: number };
  /** faint stars besides the real ones, spread evenly with a denser band like the Milky Way */
  faint?: number;
  bright?: number;
}

/** The stars. From a place on the Earth: x is east, y up and z south, as in the museum. Real positions to magnitude 4.75. */
export function stars(o: SkyOptions): THREE.Points {
  const pos: number[] = [];
  const col: number[] = [];
  const size: number[] = [];
  const c = new THREE.Color();
  const lat = ((o.from?.lat ?? 90) * Math.PI) / 180;
  const lst = ((o.from?.sidereal ?? 0) * Math.PI) / 180;
  const put = (ra: number, dec: number, mag: number, bv: number): void => {
    const H = lst - ra;
    const cd = Math.cos(dec);
    const east = -cd * Math.sin(H);
    const north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * cd * Math.cos(H);
    const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * cd * Math.cos(H);
    pos.push(east * o.radius, up * o.radius, -north * o.radius);
    const light = Math.pow(2.512, -mag);
    size.push(1.5 + 2.6 * Math.pow(light, 0.3));
    starColour(bv, c).multiplyScalar(Math.min(3.2, 0.32 + 1.5 * Math.pow(light, 0.55)));
    col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < STARS.length; i += 4) put((STARS[i] / 100) * (Math.PI / 180), (STARS[i + 1] / 100) * (Math.PI / 180), STARS[i + 2] / 100, STARS[i + 3] / 100);
  const r = rng(91);
  // the plane of the Milky Way has its pole at right ascension 192.9 degrees, declination 27.1 degrees
  const pole = new THREE.Vector3(Math.cos(0.473) * Math.cos(3.3667), Math.cos(0.473) * Math.sin(3.3667), Math.sin(0.473));
  const v = new THREE.Vector3();
  for (let i = 0; i < (o.faint ?? 2600); i++) {
    const a = r() * TAU;
    const z = r() * 2 - 1;
    v.set(Math.cos(a) * Math.sqrt(1 - z * z), Math.sin(a) * Math.sqrt(1 - z * z), z);
    // two in three are drawn towards the band
    const off = v.dot(pole);
    if (i % 3) v.addScaledVector(pole, -off * (0.55 + 0.4 * r())).normalize();
    put(Math.atan2(v.y, v.x), Math.asin(v.z), 5 + r() * 1.4, r() * 1.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { px: { value: 900 }, bright: { value: o.bright ?? 1 }, time: { value: 0 }, twinkle: { value: o.from ? 0.35 : 0 } },
    vertexShader: `attribute vec3 color; attribute float size; uniform float px; uniform float time; uniform float twinkle; uniform float bright; varying vec3 vC; varying float vS;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * p;
        float n = fract(sin(dot(position, vec3(1.7, 3.1, 2.3))) * 4375.85);
        float up = clamp(position.y / length(position), 0.0, 1.0);
        vC = color * bright * (1.0 - twinkle * (1.0 - 0.6 * up) * (0.5 + 0.5 * sin(time * (5.0 + 7.0 * n) + n * 60.0)));
        float s = size * px / 900.0;
        gl_PointSize = max(s, 1.6); vS = min(1.0, s / 1.6);
      }`,
    fragmentShader: `varying vec3 vC; varying float vS; void main(){ vec2 q = gl_PointCoord - 0.5; float d = 1.0 - smoothstep(0.1, 0.5, length(q)); gl_FragColor = vec4(vC * d * vS, 1.0); }`,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const p = sized(new THREE.Points(g, m));
  p.renderOrder = -10;
  p.name = 'stars';
  return p;
}

export interface DustOptions {
  count: number;
  seed?: number;
  /** GLSL that sets `vec3 p` (place), `float s` (size in the scene's units), `vec3 c` (colour) from `vec4 r` (four random numbers 0..1), `vec4 r2` and `float time` */
  move: string;
  /** more uniforms, and functions the code above needs */
  uniforms?: Record<string, THREE.IUniform>;
  head?: string;
  /** the least and the most a point may measure on the screen, in thousandths of its height */
  least?: number;
  most?: number;
  /** soft round spots that cover what is behind them, not light */
  solid?: boolean;
  /** the points that are large enough on the screen carry a + or a - sign, for charged particles */
  sign?: '+' | '-';
}

/** A stream of particles, moved on the graphics card. */
export function dust(o: DustOptions): THREE.Points {
  const r = rng(o.seed ?? 7);
  const a = new Float32Array(o.count * 4);
  const b = new Float32Array(o.count * 4);
  for (let i = 0; i < a.length; i++) {
    a[i] = r();
    b[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.count * 3), 3));
  g.setAttribute('ra', new THREE.BufferAttribute(a, 4));
  g.setAttribute('rb', new THREE.BufferAttribute(b, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: { px: { value: 900 }, time: { value: 0 }, bright: { value: 1 }, ...(o.uniforms ?? {}) },
    vertexShader: `attribute vec4 ra; attribute vec4 rb; uniform float px; uniform float time; uniform float bright; varying vec3 vC; varying float vS; varying float vP; ${o.head ?? ''}
      void main(){
        vec4 r = ra; vec4 r2 = rb; vec3 p = vec3(0.0); float s = 1.0; vec3 c = vec3(1.0);
        ${o.move}
        vec4 seen_ = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * seen_;
        float wide_ = s * px * projectionMatrix[1][1] * 0.5 / max(0.001, -seen_.z);
        float least_ = ${(o.least ?? 1.8).toFixed(2)} * px / 1000.0;
        gl_PointSize = min(max(wide_, least_), ${(o.most ?? 60).toFixed(1)} * px / 1000.0);
        vS = min(1.0, wide_ / least_); vC = c * bright; vP = gl_PointSize / px;
        if (s <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: o.solid
      ? `varying vec3 vC; varying float vS; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vC, vS * (1.0 - smoothstep(0.25, 0.5, d))); }`
      : o.sign
        ? // a small ball in a soft glow, with its sign cut out of it
          `varying vec3 vC; varying float vS; varying float vP; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); float k = 1.0 - smoothstep(0.0, 0.5, d); float ball = 1.0 - smoothstep(0.19, 0.24, d);
            float bar = (1.0 - smoothstep(0.022, 0.04, abs(q.y))) * (1.0 - smoothstep(0.11, 0.13, abs(q.x)))${o.sign === '+' ? '; bar = max(bar, (1.0 - smoothstep(0.022, 0.04, abs(q.x))) * (1.0 - smoothstep(0.11, 0.13, abs(q.y))))' : ''};
            float big = smoothstep(0.018, 0.034, vP); vec3 c = mix(vC * k * k, vC * (ball * 0.75 + k * k * 0.3) * (1.0 - 0.9 * bar), big); gl_FragColor = vec4(c * vS, 1.0); }`
        : `varying vec3 vC; varying float vS; void main(){ float d = length(gl_PointCoord - 0.5); float k = 1.0 - smoothstep(0.0, 0.5, d); gl_FragColor = vec4(vC * k * k * vS, 1.0); }`,
    blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const p = sized(new THREE.Points(g, m));
  p.name = 'dust';
  return p;
}
