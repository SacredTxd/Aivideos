// The jellyfish: a clear bell, a fringe, and arms below. Drawn as light, not as a solid: the bell is almost clear and
// shows up where the lamps catch its edge, so its colour is the lamp's. The crystal jelly's own light is a ring of
// green points round the rim. Each is one unit across the bell.
import * as THREE from 'three';
import { rng } from '../../core/math';
import { merged } from './shape';
import { SWIM, WATER_TIME } from './water';

const TAU = Math.PI * 2;

/** a bell seen from above on the left half of the picture; the fringe, hanging down, on the right half */
function picture(draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d')!;
  draw(c);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The bell: a lathe with the picture laid flat on it from above. */
function bell(profile: [number, number][], segments: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  // how far along the profile, so that the underside does not smear the picture
  for (let i = 0; i < p.count; i++) {
    const r = Math.min(0.5, Math.hypot(p.getX(i), p.getZ(i)));
    const a = Math.atan2(p.getZ(i), p.getX(i));
    uv.setXY(i, 0.25 + Math.cos(a) * r * 0.49, 0.5 + Math.sin(a) * r * 0.98);
  }
  return g;
}

/** Hanging ribbons in a ring: the fringe or the arms. */
function ribbons(o: { count: number; radius: number; top: number; length: number; width: number; band: [number, number]; seed: number; steps?: number; curl?: number }): THREE.BufferGeometry {
  const r = rng(o.seed);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const steps = o.steps ?? 5;
  for (let i = 0; i < o.count; i++) {
    const a = ((i + r() * 0.3) / o.count) * TAU;
    const len = o.length * (0.75 + 0.5 * r());
    const base = pos.length / 3;
    const u0 = o.band[0] + (o.band[1] - o.band[0]) * r() * 0.6;
    const u1 = u0 + (o.band[1] - o.band[0]) * 0.4;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const rad = o.radius * (1 - 0.18 * t) + (o.curl ?? 0) * Math.sin(t * 7 + i);
      const w = (o.width / 2) * (1 - 0.5 * t);
      for (const s of [-1, 1]) {
        pos.push(Math.cos(a) * rad - Math.sin(a) * w * s, o.top - len * t, Math.sin(a) * rad + Math.cos(a) * w * s);
        nor.push(Math.cos(a), 0, Math.sin(a));
        uv.push(s < 0 ? u0 : u1, 0.98 - 0.96 * t);
      }
      if (k < steps) idx.push(base + k * 2, base + k * 2 + 1, base + k * 2 + 2, base + k * 2 + 1, base + k * 2 + 3, base + k * 2 + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export interface Jelly {
  geometry: THREE.BufferGeometry;
  map: THREE.CanvasTexture;
}

/** Moon jelly: a saucer of a bell with four horseshoe rings showing through it, a fine short fringe, four frilly arms. */
export function moonJelly(): Jelly {
  const map = picture((c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 512);
    const g = c.createRadialGradient(256, 256, 20, 256, 256, 250);
    g.addColorStop(0, '#2c2c2c');
    g.addColorStop(0.55, '#262626');
    g.addColorStop(0.86, '#3c3c3c');
    g.addColorStop(0.96, '#9a9a9a');
    g.addColorStop(1, '#d8d8d8');
    c.fillStyle = g;
    c.beginPath();
    c.arc(256, 256, 252, 0, 7);
    c.fill();
    // fine branching canals
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = 2;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      c.beginPath();
      c.moveTo(256 + Math.cos(a) * 130, 256 + Math.sin(a) * 130);
      c.lineTo(256 + Math.cos(a + 0.05 * (i % 2 ? 1 : -1)) * 240, 256 + Math.sin(a + 0.05 * (i % 2 ? 1 : -1)) * 240);
      c.stroke();
    }
    // four horseshoes, open towards the middle's rim
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      const [x, y] = [256 + Math.cos(a) * 82, 256 + Math.sin(a) * 82];
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 15;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(x, y, 44, a + Math.PI + 0.7, a + Math.PI - 0.7 + TAU);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath();
      c.arc(x, y, 40, 0, 7);
      c.fill();
    }
    // the fringe: many fine lines (left part of the right half); the arms: a frilly band (right part)
    for (let i = 0; i < 40; i++) {
      const f = c.createLinearGradient(0, 0, 0, 512);
      f.addColorStop(0, 'rgba(255,255,255,0.75)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      c.strokeStyle = f;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(520 + i * 6, 0);
      c.quadraticCurveTo(526 + i * 6, 250, 518 + i * 6, 500);
      c.stroke();
    }
    const f = c.createLinearGradient(0, 0, 0, 512);
    f.addColorStop(0, 'rgba(255,255,255,0.6)');
    f.addColorStop(0.7, 'rgba(255,255,255,0.4)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = f;
    c.beginPath();
    c.moveTo(800, 0);
    for (let y = 0; y <= 512; y += 8) c.lineTo(810 + Math.sin(y * 0.16) * 12 + Math.sin(y * 0.37) * 6, y);
    for (let y = 512; y >= 0; y -= 8) c.lineTo(990 + Math.sin(y * 0.19) * 14 + Math.sin(y * 0.41) * 7, y);
    c.fill();
  });
  const geometry = merged([
    bell([[0.001, 0.2], [0.12, 0.195], [0.26, 0.165], [0.38, 0.1], [0.46, 0.02], [0.498, -0.075], [0.485, -0.09], [0.4, -0.02], [0.2, 0.05], [0.001, 0.06]], 28),
    ribbons({ count: 26, radius: 0.485, top: -0.08, length: 0.16, width: 0.12, band: [0.51, 0.74], seed: 4, steps: 2 }),
    ribbons({ count: 4, radius: 0.07, top: 0.03, length: 0.52, width: 0.12, band: [0.785, 0.97], seed: 6, steps: 7, curl: 0.03 }),
  ]);
  return { geometry, map };
}

/** Crystal jelly: a clear saucer with many thin canals like spokes, and green points of light at the rim. The red part of the picture is lamplight, the green part its own light. */
export function crystalJelly(): Jelly {
  const map = picture((c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = 'rgba(120,0,0,1)';
    c.lineWidth = 3;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU;
      c.beginPath();
      c.moveTo(256 + Math.cos(a) * 70, 256 + Math.sin(a) * 70);
      c.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244);
      c.stroke();
    }
    c.fillStyle = 'rgba(90,0,0,0.6)';
    c.beginPath();
    c.arc(256, 256, 70, 0, 7);
    c.fill();
    c.strokeStyle = 'rgba(160,30,0,1)';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(256, 256, 247, 0, 7);
    c.stroke();
    const r = rng(12);
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU + r() * 0.02;
      const g = c.createRadialGradient(256 + Math.cos(a) * 243, 256 + Math.sin(a) * 243, 0, 256 + Math.cos(a) * 243, 256 + Math.sin(a) * 243, 9);
      g.addColorStop(0, 'rgba(120,255,0,1)');
      g.addColorStop(1, 'rgba(0,60,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    }
    for (let i = 0; i < 40; i++) {
      const f = c.createLinearGradient(0, 0, 0, 512);
      f.addColorStop(0, 'rgba(130,60,0,0.9)');
      f.addColorStop(1, 'rgba(90,0,0,0)');
      c.strokeStyle = f;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(520 + i * 12, 0);
      c.quadraticCurveTo(528 + i * 12, 250, 517 + i * 12, 500);
      c.stroke();
    }
  });
  const geometry = merged([
    bell([[0.001, 0.13], [0.15, 0.125], [0.3, 0.095], [0.42, 0.035], [0.495, -0.05], [0.47, -0.06], [0.36, 0.0], [0.15, 0.03], [0.001, 0.02]], 28),
    ribbons({ count: 22, radius: 0.485, top: -0.05, length: 0.75, width: 0.1, band: [0.51, 0.97], seed: 9, steps: 5 }),
  ]);
  return { geometry, map };
}

/** Light caught in a clear body: strongest where the skin turns edge-on. `lamp` colours the lamplight (red of the picture), `own` the animal's own light (green). */
export function jellyMaterial(map: THREE.Texture, lamp: { value: THREE.Color }, own: { value: THREE.Color }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uLamp: lamp, uOwn: own, uSize: { value: new THREE.Vector3(1, 0, 1) }, uTime: WATER_TIME },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 aSwim; uniform vec3 uSize; varying vec3 vAt; varying vec3 vNor; varying vec2 vUv; varying float vBright;
      void main() {
        vec3 p = position; vec3 n = normal;
        ${SWIM.jelly}
        vec4 at = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at; n = mat3(instanceMatrix) * n;
        #endif
        at = modelMatrix * at;
        vAt = at.xyz; vNor = mat3(modelMatrix) * n; vUv = uv; vBright = aSwim.w;
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uLamp; uniform vec3 uOwn; varying vec3 vAt; varying vec3 vNor; varying vec2 vUv; varying float vBright;
      void main() {
        vec3 t = texture2D(uMap, vUv).rgb;
        vec3 v = normalize(cameraPosition - vAt);
        float rim = pow(1.0 - abs(dot(normalize(vNor), v)), 2.0);
        float isBell = step(vUv.x, 0.5);
        vec3 c = uLamp * (t.r * 0.75 + isBell * rim * 0.4) + uOwn * max(t.g - t.r * step(0.001, uOwn.g), 0.0) * 2.2;
        gl_FragColor = vec4(c * vBright, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
