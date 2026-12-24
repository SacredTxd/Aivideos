// The water of the tanks. Everything under water is drawn with one kind of material that works out, for each point,
// how much water the light crosses on its way to the glass (or to the camera, for someone inside the tunnel): the
// further through the water, the more the thing takes on the water's own colour. So a cloudy tank really is a
// volume of cloudy water, and clearing it is one number. The lamps over the tank light everything from above, with
// the ripple of the surface playing over it; the museum's own lamps and the sun do not reach in.
//
// The same material makes the animals swim, in the vertex shader: a fish bends from side to side, a whale up and
// down, a ray and a turtle beat their wings, a jellyfish pulses. The figures for each animal come with its instance.
import * as THREE from 'three';
import { clamp, rng } from '../../core/math';

export interface Water {
  uMin: { value: THREE.Vector3 };
  uMax: { value: THREE.Vector3 };
  /** colour of the water itself, near its floor and near its surface */
  uDeep: { value: THREE.Color };
  uShallow: { value: THREE.Color };
  /** how fast things fade into it, per metre */
  uDensity: { value: number };
  /** light from the lamps above, and the soft light from all round */
  uSun: { value: THREE.Color };
  uAmbient: { value: THREE.Color };
  /** strength of the ripples of light on whatever faces up */
  uRipple: { value: number };
  /** how fast the light fades with depth, per metre */
  uFade: { value: number };
}

const TIME = { value: 0 };
let net: THREE.DataTexture | null = null;

/** A net of bright lines that tiles: two of them sliding over each other make the light a rippling surface throws. */
function rippleTex(): THREE.DataTexture {
  if (net) return net;
  const N = 128;
  const r = rng(77);
  const pts = Array.from({ length: 34 }, () => [r(), r()]);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 9;
    let b = 9;
    for (const [px, py] of pts) {
      let dx = Math.abs(px - x / N);
      let dy = Math.abs(py - y / N);
      if (dx > 0.5) dx = 1 - dx;
      if (dy > 0.5) dy = 1 - dy;
      const d = Math.hypot(dx, dy);
      if (d < a) {
        b = a;
        a = d;
      } else if (d < b) b = d;
    }
    const k = 1 - clamp((b - a) / 0.07, 0, 1);
    data.fill(Math.round(k * k * 255), (y * N + x) * 4, (y * N + x) * 4 + 4);
  }
  net = new THREE.DataTexture(data, N, N);
  net.wrapS = net.wrapT = THREE.RepeatWrapping;
  net.magFilter = THREE.LinearFilter;
  net.minFilter = THREE.LinearMipmapLinearFilter;
  net.generateMipmaps = true;
  net.needsUpdate = true;
  return net;
}

export function makeWater(o: { min: [number, number, number]; max: [number, number, number]; deep: number; shallow: number; density: number; sun: number; ambient: number; sunStrength?: number; ambientStrength?: number; ripple?: number; fade?: number }): Water {
  return {
    uMin: { value: new THREE.Vector3(...o.min) },
    uMax: { value: new THREE.Vector3(...o.max) },
    uDeep: { value: new THREE.Color(o.deep) },
    uShallow: { value: new THREE.Color(o.shallow) },
    uDensity: { value: o.density },
    uSun: { value: new THREE.Color(o.sun).multiplyScalar(o.sunStrength ?? 1) },
    uAmbient: { value: new THREE.Color(o.ambient).multiplyScalar(o.ambientStrength ?? 1) },
    uRipple: { value: o.ripple ?? 1 },
    uFade: { value: o.fade ?? 0.05 },
  };
}

/** the clock every tank shares */
export const WATER_TIME = TIME;

/** Move the water of every tank on. */
export function tickWater(t: number): void {
  TIME.value = t;
}

/** how a body moves; the figures each needs are in `size`: [length, z of the nose, half the span] */
export type Swim = 'none' | 'fish' | 'whale' | 'wings' | 'flippers' | 'moray' | 'rooted' | 'jelly';

/** the vertex-shader line for each: moves `p`, turns `n`, reads `aSwim` and `uSize` */
export const SWIM: Record<Swim, string> = {
  none: '',
  // a wave runs down the body to the tail, growing as it goes; aSwim: phase, strength, turn, brightness
  fish: `
    float t = clamp((uSize.y - p.z) / uSize.x, 0.0, 1.0);
    float amp = uSize.x * aSwim.y * (0.012 + 0.10 * t * t);
    float w = aSwim.x - 5.2 * t;
    float turn = aSwim.z * uSize.x * t * t;
    p.x += amp * sin(w) + turn;
    float slope = (amp * 5.2 * cos(w) - uSize.x * aSwim.y * 0.2 * t * sin(w) - 2.0 * aSwim.z * uSize.x * t) / uSize.x;
    n = normalize(vec3(n.x, n.y, n.z - slope * n.x));`,
  whale: `
    float t = clamp((uSize.y - p.z) / uSize.x, 0.0, 1.0);
    float k = max(t - 0.32, 0.0) / 0.68;
    float w = aSwim.x - 2.4 * t;
    float amp = uSize.x * aSwim.y * (0.006 + 0.085 * k * k);
    p.y += amp * sin(w);
    p.x += aSwim.z * uSize.x * t * t;
    // the flippers trail gently
    float s = max(abs(p.x) - uSize.z, 0.0);
    p.y += 0.10 * s * sin(aSwim.x * 0.5 + 1.0) * step(t, 0.55);
    float slope = (amp * 2.4 * cos(w)) / uSize.x;
    n = normalize(vec3(n.x, n.y, n.z - slope * n.y));`,
  wings: `
    float s = clamp(abs(p.x) / uSize.z, 0.0, 1.0);
    float w = aSwim.x - 1.5 * s - 0.35 * (uSize.y - p.z);
    float lift = aSwim.y * uSize.z * 0.42 * pow(abs(s), 1.7);
    p.y += lift * sin(w) + 0.05 * uSize.z * s * s;
    float slope = aSwim.y * 0.6 * pow(abs(s), 0.7) * sin(w) * sign(p.x);
    n = normalize(vec3(n.x - slope * n.y, n.y, n.z));`,
  flippers: `
    float s = max(abs(p.x) - uSize.z, 0.0);
    float front = smoothstep(-0.05, 0.12, p.z / uSize.x);
    float beat = sin(aSwim.x - 0.8 * s / uSize.x);
    p.y += s * aSwim.y * (front * 0.75 * beat + (1.0 - front) * 0.16 * sin(aSwim.x * 0.5));
    p.z -= s * aSwim.y * front * 0.32 * cos(aSwim.x);`,
  // the head sways a little out of the hole, and the mouth opens and shuts as it breathes
  moray: `
    float t = clamp((uSize.y - p.z) / uSize.x, 0.0, 1.0);
    float free = pow(abs(1.0 - t), 1.6);
    p.x += free * uSize.x * 0.085 * sin(aSwim.x * 0.55);
    p.y += free * uSize.x * 0.03 * sin(aSwim.x * 0.4 + 1.0);
    float jaw = smoothstep(0.13, 0.0, t) * step(position.y, uSize.z);
    p.y -= jaw * uSize.x * (0.018 + 0.022 * sin(aSwim.x));`,
  // rooted in the sand: the higher, the more it sways
  rooted: `
    float s = clamp(p.y / uSize.x, 0.0, 1.0);
    p.x += uSize.x * aSwim.y * s * s * sin(aSwim.x + s * 1.6);
    p.z += uSize.x * aSwim.y * 0.7 * s * s * cos(aSwim.x * 0.8 + s);`,
  jelly: `
    float beat = sin(aSwim.x - 0.4);
    float under = smoothstep(0.25, -0.35, p.y / uSize.x);
    float squeeze = 1.0 - aSwim.y * (0.05 + 0.17 * under) * (0.5 + 0.5 * beat);
    p.xz *= squeeze;
    p.y += aSwim.y * uSize.x * 0.07 * beat * (1.0 - 2.0 * under);
    float hang = max(-p.y - 0.12 * uSize.x, 0.0);
    p.x += hang * 0.16 * sin(aSwim.x * 0.5 + p.y * 3.0 / uSize.x);
    p.z += hang * 0.16 * cos(aSwim.x * 0.43 + p.y * 2.6 / uSize.x);`,
};

export interface WaterMaterialOptions {
  map?: THREE.Texture;
  /** the geometry has vertex colours */
  colours?: boolean;
  swim?: Swim;
  size?: [number, number, number];
  /** sea fans and weed: sways by the `aSway` attribute */
  gloss?: number;
  side?: THREE.Side;
  /** share of the picture's own colour that shines by itself, whatever the light (lamps, glowing rims) */
  glow?: number;
}

const FOG = `
  uniform vec3 uMin; uniform vec3 uMax; uniform vec3 uDeep; uniform vec3 uShallow; uniform float uDensity;
  /** metres of water between the point and the glass, or the camera if it is in the water itself */
  float waterCrossed(vec3 at, vec3 toEye, float far) {
    vec3 d = toEye + vec3(equal(toEye, vec3(0.0))) * 1e-5;
    vec3 t = (mix(uMin, uMax, step(0.0, d)) - at) / d;
    return clamp(min(min(t.x, t.y), t.z), 0.0, far);
  }
  vec3 waterColour(vec3 at, vec3 toEye, float crossed) {
    // looking up through the water it is lighter, looking down darker
    float up = clamp((at.y - uMin.y) / (uMax.y - uMin.y) - toEye.y * 0.35 * min(1.0, crossed * uDensity), 0.0, 1.0);
    return mix(uDeep, uShallow, up * up * (3.0 - 2.0 * up));
  }`;

export function waterMaterial(w: Water, o: WaterMaterialOptions = {}): THREE.ShaderMaterial {
  const swim = o.swim ?? 'none';
  return new THREE.ShaderMaterial({
    uniforms: { ...w, uTime: TIME, uNet: { value: rippleTex() }, uMap: { value: o.map ?? null }, uSize: { value: new THREE.Vector3(...(o.size ?? [1, 0, 1])) }, uGloss: { value: o.gloss ?? 0.25 }, uGlow: { value: o.glow ?? 0 } },
    side: o.side ?? THREE.FrontSide,
    vertexShader: `
      ${o.colours ? 'attribute vec3 color; varying vec3 vCol;' : ''}
      ${swim !== 'none' ? 'attribute vec4 aSwim; varying float vBright;' : ''}
      varying vec3 vAt; varying vec3 vNor; varying vec2 vUv;
      uniform vec3 uSize; uniform float uTime;
      void main() {
        vec3 p = position; vec3 n = normal;
        ${SWIM[swim]}
        vec4 at = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at; n = mat3(instanceMatrix) * n;
        #endif
        at = modelMatrix * at;
        vAt = at.xyz; vNor = mat3(modelMatrix) * n; vUv = uv;
        ${o.colours ? 'vCol = color;' : ''}
        ${swim !== 'none' ? 'vBright = aSwim.w;' : ''}
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: `
      ${FOG}
      uniform vec3 uSun; uniform vec3 uAmbient; uniform float uRipple; uniform float uFade; uniform float uTime; uniform float uGloss; uniform float uGlow;
      uniform sampler2D uNet; uniform sampler2D uMap;
      ${o.colours ? 'varying vec3 vCol;' : ''}
      ${swim !== 'none' ? 'varying float vBright;' : ''}
      varying vec3 vAt; varying vec3 vNor; varying vec2 vUv;
      void main() {
        vec3 base = vec3(1.0);
        ${o.map ? 'vec4 tx = texture2D(uMap, vUv); if (tx.a < 0.4) discard; base *= tx.rgb;' : ''}
        ${o.colours ? 'base *= vCol;' : ''}
        ${swim !== 'none' ? 'base *= vBright;' : ''}
        vec3 n = normalize(vNor) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 v = cameraPosition - vAt;
        float far = length(v);
        v /= far;
        float depth = max(uMax.y - vAt.y, 0.0);
        float left = exp(-uFade * depth);
        float up = max(n.y, 0.0);
        vec2 q = vAt.xz * 0.23;
        float a = texture2D(uNet, q + uTime * vec2(0.021, 0.013)).r;
        float b = texture2D(uNet, q * 1.31 + vec2(0.31, 0.17) - uTime * vec2(0.017, 0.024)).r;
        float ripple = (min(a, b) * 2.6 + (a + b) * 0.25) * uRipple * left;
        vec3 light = uSun * left * (0.2 + 0.8 * up) * (1.0 + ripple * up) + uAmbient * (0.72 + 0.28 * n.y) + uAmbient * 0.75 * max(dot(n, v), 0.0);
        vec3 h = normalize(v + vec3(0.12, 1.0, 0.08));
        vec3 c = base * light + uSun * left * uGloss * pow(max(dot(n, h), 0.0), 26.0) * 0.5;
        c += base * uGlow;
        float crossed = waterCrossed(vAt, v, far);
        c = mix(waterColour(vAt, v, crossed), c, exp(-uDensity * crossed));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The surface seen from below: bright, broken up by ripples, fading into the haze with distance. */
export function surfaceMaterial(w: Water, bright = 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...w, uTime: TIME, uNet: { value: rippleTex() }, uBright: { value: bright } },
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vAt; void main(){ vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `
      ${FOG}
      uniform vec3 uSun; uniform float uTime; uniform float uBright; uniform sampler2D uNet; varying vec3 vAt;
      void main() {
        vec3 v = cameraPosition - vAt; float far = length(v); v /= far;
        vec2 q = vAt.xz * 0.09;
        float a = texture2D(uNet, q + uTime * vec2(0.012, 0.009)).r;
        float b = texture2D(uNet, q * 1.7 + 0.37 - uTime * vec2(0.010, 0.015)).r;
        // overhead the light of the sky or the lamps comes straight through; at a slant the surface is a mirror of the dark water
        float window = smoothstep(0.45, 0.95, -v.y);
        vec3 c = mix(uShallow * 1.15, uShallow * 1.4 + uSun * 0.55, window) * uBright * (0.75 + a * 0.5 + b * 0.35);
        float crossed = waterCrossed(vAt - vec3(0.0, 0.01, 0.0), v, far);
        c = mix(waterColour(vAt, v, crossed), c, exp(-uDensity * crossed * 0.8));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The surface seen from above, from the feeding platform: clear, with moving glints. */
export function topMaterial(w: Water): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...w, uTime: TIME, uNet: { value: rippleTex() }, uSplash: { value: new THREE.Vector3(0, 0, -99) } },
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec3 vAt; void main(){ vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `
      uniform vec3 uSun; uniform vec3 uShallow; uniform float uTime; uniform vec3 uSplash; uniform sampler2D uNet; varying vec3 vAt;
      void main() {
        vec3 v = normalize(cameraPosition - vAt);
        vec2 q = vAt.xz * 0.35;
        float a = texture2D(uNet, q + uTime * vec2(0.03, 0.02)).r;
        float b = texture2D(uNet, q * 1.6 - uTime * vec2(0.02, 0.034)).r;
        // rings run out from where the feed lands
        float r = distance(vAt.xz, uSplash.xy);
        float age = uTime - uSplash.z;
        float ring = sin((r - age * 0.9) * 13.0) * exp(-r * 1.4 - max(age, 0.0) * 0.55) * step(r, age * 0.9 + 0.1) * step(0.0, age);
        float slant = pow(abs(1.0 - max(v.y, 0.0)), 3.0);
        float glint = min(a, b) * 1.1 + max(ring, 0.0) * 1.4;
        gl_FragColor = vec4(uShallow * 0.7 + uSun * glint * 0.55 + vec3(0.25, 0.32, 0.36) * slant, clamp(0.12 + slant * 0.4 + glint * 0.5, 0.0, 0.85));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * Clear acrylic: a sheen at a slant, faint streaks of the room's lamps. With `w`, the pane also lays the water between
 * it and the glass over whatever shows through from beyond the tank (a far room, the inside of the tunnel): things
 * in the water have their own haze already, but the rooms do not know that they are being seen through a tank.
 */
export function glassMaterial(w: Water | null, o: { tint?: number; strength?: number; dry?: boolean } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...(w ?? {}), uTint: { value: new THREE.Color(o.tint ?? 0x9fd8ea) }, uStrength: { value: o.strength ?? 1 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vAt; varying vec3 vNor; void main(){ vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; vNor = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `
      ${w ? FOG : ''}
      uniform vec3 uTint; uniform float uStrength; varying vec3 vAt; varying vec3 vNor;
      void main() {
        vec3 v = cameraPosition - vAt; float far = length(v); v /= far;
        vec3 n = normalize(vNor);
        float f = pow(abs(1.0 - abs(dot(n, v))), 3.0);
        vec3 r = reflect(-v, n);
        float streak = smoothstep(0.985, 1.0, sin(r.y * 9.0 + r.x * 2.0 + 1.0)) * 0.10;
        float shine = (0.03 + 0.28 * f + streak) * uStrength;
        vec3 c = uTint * (0.35 + 0.5 * f);
        float haze = 0.0;
        ${w ? `vec3 at = clamp(vAt, uMin + 0.001, uMax - 0.001);
        float crossed = waterCrossed(at, v, far);
        ${/* seen from inside the tunnel there is no water before the glass */ o.dry ? 'if (dot(n, v) < 0.0) crossed = 0.0;' : ''}
        haze = 1.0 - exp(-uDensity * crossed);
        c = (c * shine + waterColour(at, v, crossed) * haze * (1.0 - shine)) / max(shine + haze * (1.0 - shine), 0.001);` : ''}
        gl_FragColor = vec4(c, shine + haze * (1.0 - shine));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Open water without an end, for a window onto the sea: what the eye would see far off, drawn on the window's own plane behind everything else. */
export function farWaterMaterial(w: Water): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...w, uTime: TIME },
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vAt; void main(){ vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `
      ${FOG}
      varying vec3 vAt;
      void main() {
        vec3 v = normalize(cameraPosition - vAt);
        vec3 p = vAt - v * 90.0;
        p.y = clamp(p.y, uMin.y, uMax.y);
        gl_FragColor = vec4(waterColour(p, v, 1000.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Shafts of light slanting down through the water: soft, added on top, no triangles to speak of. */
export function shaftMaterial(w: Water, strength: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...w, uTime: TIME, uStrength: { value: strength } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vAt; varying vec2 vUv; void main(){ vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `
      ${FOG}
      uniform vec3 uSun; uniform float uTime; uniform float uStrength; varying vec3 vAt; varying vec2 vUv;
      void main() {
        vec3 v = cameraPosition - vAt; float far = length(v); v /= far;
        float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
        float bands = 0.55 + 0.45 * sin(vUv.x * 19.0 + vAt.z * 0.7 + uTime * 0.35) * sin(vUv.x * 7.0 - uTime * 0.22 + vAt.x);
        float down = smoothstep(0.0, 0.85, vUv.y);
        float crossed = waterCrossed(vAt, v, far);
        gl_FragColor = vec4(uShallow * uSun * edge * edge * bands * down * uStrength * exp(-uDensity * crossed) * smoothstep(0.8, 3.0, far), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
