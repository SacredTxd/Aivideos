// The stars, each in its true place and with its own brightness and colour, on the inside of the sky. They turn with
// the sky through the night. The list is cut from the Hipparcos catalogue by tools/stars.py.
import * as THREE from 'three';
import { celestial } from './daylight';
import { STARS } from './stars.data';

/** just inside the sky's own dome, and beyond the hills */
const FAR = 505;

/** A star's colour from its B-V colour index: blue-white for the hottest (about -0.3), orange for the coolest (about 1.6). */
export function starColour(bv: number, out = new THREE.Color()): THREE.Color {
  const t = Math.min(1, Math.max(0, (bv + 0.3) / 1.9));
  return out.setRGB(0.68 + 0.32 * Math.min(1, t * 2.2), 0.8 + 0.2 * (1 - Math.abs(t - 0.38) * 1.7), 1 - 0.55 * Math.max(0, t - 0.3) * 1.43);
}

export interface Stars {
  object: THREE.Points;
  /** how the sky is turned, and how dark it is (0 to 1) */
  set(turn: THREE.Matrix4, night: number): void;
  setSize(scale: number): void;
}

export function buildStars(): Stars {
  const n = STARS.length / 4;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [ra, dec, mag, bv] = [STARS[i * 4] / 100, STARS[i * 4 + 1] / 100, STARS[i * 4 + 2] / 100, STARS[i * 4 + 3] / 100];
    celestial(ra, dec, v).toArray(pos, i * 3);
    // five magnitudes fainter is a hundred times less light; the eye (and this) squeezes that range
    const light = Math.pow(10, -0.4 * mag * 0.55);
    starColour(bv, c).multiplyScalar(0.55 + 1.5 * Math.min(1.6, light)).toArray(col, i * 3);
    size[i] = 1.5 + 3.4 * Math.min(1.5, light);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const uniforms = { turn: { value: new THREE.Matrix4() }, night: { value: 0 }, scale: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms,
    vertexShader: `
      uniform mat4 turn; uniform float night; uniform float scale; attribute float size; attribute vec3 color; varying vec3 vCol;
      void main(){
        vec3 d = (turn * vec4(position, 0.0)).xyz;
        // the thick air near the horizon dims them
        vCol = color * night * night * smoothstep(0.0, 0.22, d.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(d * ${FAR.toFixed(1)}, 1.0);
        gl_PointSize = d.y < 0.0 ? 0.0 : size * scale;
      }`,
    fragmentShader: 'varying vec3 vCol; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * smoothstep(1.0, 0.25, r), 1.0); }',
  });
  const object = new THREE.Points(g, m);
  object.name = 'stars';
  object.frustumCulled = false;
  object.renderOrder = -9.5;
  object.visible = false;
  return {
    object,
    set(turn, night) {
      uniforms.turn.value.copy(turn);
      uniforms.night.value = night;
    },
    setSize(scale) {
      uniforms.scale.value = scale;
    },
  };
}
