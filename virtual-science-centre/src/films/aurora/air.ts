// More than a hundred kilometres up, very close to: electrons rush down past atoms and molecules of the air. One that hits an
// atom gives it some of its energy; the atom holds it for a moment, and then gives it away as a flash of light.
// A model: atoms are far smaller than they are drawn beside the gaps between them, and carry letters so that they can be told apart.
// Most of the air this high up is nitrogen molecules (N with N) and single atoms of oxygen (O).
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { chance, swell, type FilmSet } from '../kit/cutting';
import { dust } from '../kit/points';
import { Wires } from '../kit/wires';
import { DISPLAY, words, type Words } from '../kit/words';
import type { FilmCtx } from '../types';

export interface AirTimes {
  from: number;
  /** the hero atom is hit, gives its light away, and the crowd of flashes begins */
  hit: number;
  flash: number;
  crowd: number;
  to: number;
}

const GREEN = new THREE.Color(0.14, 1, 0.38);
const VIOLET = new THREE.Color(0.42, 0.3, 1);
/** an atom that holds energy but has not yet given it away: pale gold, not yet the colour of its light */
const HIGH = new THREE.Color(1, 0.86, 0.55);

/** the way the electrons come: down along the magnetic field */
const DOWN = new THREE.Vector3(0.2, -1, 0.06).normalize();

/** would it stand before or behind the hero atom or its labels, as the audience sees them? */
const behindHero = (at: THREE.Vector3): boolean => {
  const k = CAMERA.z / Math.max(0.5, CAMERA.z - at.z);
  return at.z < CAMERA.z && Math.abs(at.x * k) < 1.75 && Math.abs((at.y - CAMERA.y) * k + CAMERA.y) < 1.75;
};

export function makeAir(ctx: FilmCtx, T: AirTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const r = rng(2024);
  /* one entry for each ball; the two balls of a nitrogen molecule share a molecule */
  interface Bit { at: THREE.Vector3; n2: boolean; phase: number; turn: THREE.Vector3; hits: number; every: number; drift: THREE.Vector3 }
  const bits: Bit[] = [{ at: new THREE.Vector3(0, 0, 0), n2: false, phase: 0, turn: new THREE.Vector3(0, 1, 0), hits: 0, every: 0, drift: new THREE.Vector3() }];
  const many = low ? 60 : 130;
  while (bits.length < many) {
    const a = r() * TAU;
    const d = 2.4 + 15 * Math.pow(r(), 0.7);
    const at = new THREE.Vector3(Math.cos(a) * d, (r() - 0.45) * 13, Math.sin(a) * d - 3);
    // none on top of another, none in the line from the camera to the hero
    if (bits.some((b) => b.at.distanceTo(at) < 1.9) || behindHero(at) || at.distanceTo(CAMERA) < 2.4) continue;
    bits.push({ at, n2: r() < 0.55, phase: r() * TAU, turn: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), hits: r() * 6, every: 4.5 + r() * 5, drift: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5) });
  }
  const balls = bits.reduce((a, b) => a + (b.n2 ? 2 : 1), 0);
  const ball = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, low ? 18 : 28, low ? 12 : 20),
    new THREE.ShaderMaterial({
      vertexShader: 'attribute vec4 skin; varying vec3 vN; varying vec3 vE; varying vec4 vS; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(instanceMatrix) * normal); vE = normalize(cameraPosition - w.xyz); vS = skin; gl_Position = projectionMatrix * viewMatrix * w; }',
      // skin: the ball's own colour, and how excited it is
      fragmentShader: `varying vec3 vN; varying vec3 vE; varying vec4 vS; void main(){ vec3 n = normalize(vN), e = normalize(vE); float mu = max(0.0, dot(n, e)); float l = 0.25 + 0.75 * max(0.0, dot(n, normalize(vec3(-0.4, 0.8, 0.45))));
        vec3 c = vS.rgb * l * 0.6 + vec3(0.25, 0.4, 0.6) * pow(abs(1.0 - mu), 2.6) * 0.7 + pow(max(0.0, dot(reflect(-normalize(vec3(-0.4, 0.8, 0.45)), n), e)), 24.0) * 0.35;
        c += vS.rgb * vS.a * (0.55 + 1.3 * pow(abs(1.0 - mu), 1.6)); gl_FragColor = vec4(c, 1.0); }`,
    }),
    balls,
  );
  const skin = new THREE.InstancedBufferAttribute(new Float32Array(balls * 4), 4).setUsage(THREE.DynamicDrawUsage);
  ball.geometry.setAttribute('skin', skin);
  ball.frustumCulled = false;
  scene.add(ball);

  // the letters, always turned to the audience
  const letterMap = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d')!;
    x.font = `800 104px ${DISPLAY}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    x.fillText('O', 64, 70);
    x.fillText('N', 192, 70);
    return new THREE.CanvasTexture(c);
  })();
  const face = (count: number, frag: string, uniforms: Record<string, THREE.IUniform>, more: Partial<THREE.ShaderMaterialParameters>): { mesh: THREE.InstancedMesh; tone: THREE.InstancedBufferAttribute } => {
    const g = new THREE.PlaneGeometry(1, 1);
    const tone = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('tone', tone);
    const mesh = new THREE.InstancedMesh(
      g,
      new THREE.ShaderMaterial({
        uniforms,
        // the middle of each card is where its matrix says; its size is the matrix's first number, and its fourth pushes it towards the audience
        vertexShader: 'attribute vec4 tone; varying vec4 vT; varying vec2 vUv; void main(){ vUv = uv; vT = tone; vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float s = instanceMatrix[0][0]; vec3 to = normalize(-c.xyz), side = normalize(cross(vec3(0.0, 1.0, 0.0), to)); c.xyz += to * instanceMatrix[1][1] + (side * position.x + cross(to, side) * position.y) * s; gl_Position = projectionMatrix * c; }',
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        ...more,
      }),
      count,
    );
    mesh.frustumCulled = false;
    return { mesh, tone };
  };
  const letters = face(balls, 'uniform sampler2D map; varying vec4 vT; varying vec2 vUv; void main(){ float a = texture2D(map, vec2((vUv.x + vT.x) * 0.5, vUv.y)).r; gl_FragColor = vec4(vec3(0.02, 0.04, 0.08), a * vT.y); }', { map: { value: letterMap } }, {});
  letters.mesh.renderOrder = 3;
  // the flash: a soft burst and a ring of light that runs out from it
  const halos = face(bits.length, 'varying vec4 vT; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float t = vT.a; float ring = exp(-pow(abs((d - t * 0.95) * 13.0), 2.0)) * (1.0 - t); float core = exp(-d * 7.0) * (1.0 - t) * 2.4; gl_FragColor = vec4(vT.rgb * (ring * 0.75 + core) * smoothstep(1.0, 0.8, d), 1.0); }', {}, { blending: THREE.AdditiveBlending });
  halos.mesh.renderOrder = 4;
  scene.add(letters.mesh, halos.mesh);

  // the electrons that hit something: a bright streak that arrives, and one that leaves another way
  const streaks = new Wires(bits.length, 10, 5.5);
  scene.add(streaks.mesh);
  const blue = new THREE.Color(0.45, 0.85, 1.6);
  // and all those that rush past
  const rain = dust({
    count: low ? 700 : 1700,
    seed: 40,
    uniforms: { calm: { value: ctx.reducedMotion ? 0.25 : 1 } },
    head: 'uniform float calm;',
    move: `vec3 d = vec3(${DOWN.x.toFixed(4)}, ${DOWN.y.toFixed(4)}, ${DOWN.z.toFixed(4)}); float w = mod(r.x * 40.0 + time * calm * (15.0 + 8.0 * r2.x), 40.0) - 20.0;
      float a = r.y * 6.28318, q = 1.4 + 19.0 * sqrt(r.z); float g = time * 9.0 * calm + r2.y * 6.28;
      p = d * w + vec3(cos(a) * q + 0.07 * cos(g), 0.0, sin(a) * q + 0.07 * sin(g)); s = 0.2; c = vec3(0.45, 0.95, 1.8) * (0.6 + 0.8 * r2.w) * smoothstep(20.0, 13.0, abs(w));`,
    least: 3,
    most: 40,
    sign: '-',
  });
  // the crowd: thousands of tiny flashes, further and further off, until they run together into a curtain
  const crowd = dust({
    count: low ? 5000 : 15000,
    seed: 41,
    uniforms: { many: { value: 0 } },
    head: 'uniform float many;',
    move: `float x = (r.x - 0.5) * 240.0; float h = -34.0 + 120.0 * pow(abs(r.y), 1.7); float z = -58.0 + 13.0 * sin(x * 0.045 + 1.0) + 6.0 * sin(x * 0.11 + h * 0.02) + (r.z - 0.5) * 9.0;
      p = vec3(x + h * 0.12, h, z); float beat = fract(time * (0.35 + 0.5 * r2.x) + r2.y); float on = smoothstep(0.0, 0.04, beat) * exp(-beat * 7.0);
      s = 1.5 + 2.4 * many; float seen = step(r.w, many); vec3 g = mix(vec3(0.14, 1.0, 0.38), vec3(0.9, 0.12, 0.22), smoothstep(26.0, 66.0, h + 14.0 * r2.z)); g = mix(vec3(0.5, 0.25, 1.0), g, smoothstep(-31.0, -25.0, h));
      c = g * (on * 1.5 * (1.0 - 0.5 * many) + 0.2 * many) * seen;`,
    least: 2.6,
    most: 40,
  });
  scene.add(rain, crowd);

  const label = (text: string, colour: string, width: number): Words => {
    const l = words([{ text, size: 92, font: 'body', weight: 700, colour }], width, { turn: true, steady: 5.4, plate: true, px: 860, glow: 1.05, depthTest: false });
    scene.add(l.mesh);
    return l;
  };
  const tags = { atom: label('Oxygen atom', '#ffffff', 1.9), high: label('Excited', '#ffe3a6', 1.5), n2: label('Nitrogen molecule', '#ffffff', 2.3), e: label('Electrons', '#bfe6ff', 1.9) };
  tags.e.mesh.position.set(-4.6, 4.4, -0.4);
  // the nitrogen molecule that carries the label: on the right, about as far from the camera as the hero atom
  const wrong = (at: THREE.Vector3): number => Math.abs(at.x - 3) + Math.abs(at.y) + Math.abs(at.z) * 0.7;
  const named = bits.filter((b) => b.n2 && b.at.x > 2 && b.at.z < 1.6).sort((a, b) => wrong(a.at) - wrong(b.at))[0];

  const glow = new THREE.Color();
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const c = new THREE.Color();
  const oxygen = new THREE.Color(0.62, 0.8, 0.86);
  const nitrogen = new THREE.Color(0.52, 0.56, 0.9);
  const slow = ctx.reducedMotion ? 0.5 : 1;
  return {
    scene,
    near: 0.05,
    far: 600,
    glow,
    warm: T.crowd + 4,
    act(t) {
      let n = 0;
      let light = 0;
      const fade = 1 - smooth(T.crowd + 1.5, T.crowd + 5, t);
      bits.forEach((b, i) => {
        // when was it hit, and how long does it hold the energy?
        let since: number;
        let hold: number;
        if (i === 0) {
          since = t - T.hit;
          hold = T.flash - T.hit;
        } else {
          const k = Math.floor((t - b.hits) / b.every);
          since = t - (k * b.every + b.hits);
          hold = 0.7 + 0.8 * chance(i * 7 + k);
          // the hero has the stage to itself while it is excited
          if (t > T.hit - 1 && t < T.flash + 0.8) since = -9;
        }
        const high = since > 0 && since < hold ? smooth(0, 0.1, since) : 0;
        const flash = since >= hold ? Math.min(1, (since - hold) / 1.1) : 1;
        const knock = since > 0 ? Math.exp(-since * 2.5) * Math.sin(since * 11) * 0.05 : 0;
        p.copy(b.at).addScaledVector(b.drift, Math.sin(t * 0.3 * slow + b.phase) * (i ? 0.35 : 0)).addScaledVector(DOWN, knock);
        const wobble = 1 + high * (0.07 + 0.05 * Math.sin(t * 16 * slow));
        const skinOf = b.n2 ? nitrogen : oxygen;
        const mine = b.n2 ? VIOLET : GREEN;
        c.copy(skinOf).lerp(HIGH, high * 0.7).lerp(mine, since >= hold ? (1 - flash) ** 2 * 0.8 : 0);
        const put = (): void => {
          const s = (b.n2 ? 0.36 : i ? 0.42 : 0.5) * wobble * fade;
          m.makeScale(s, s, s).setPosition(q);
          ball.setMatrixAt(n, m);
          skin.setXYZW(n, c.r, c.g, c.b, high * 0.55 + (since >= hold ? (1 - flash) ** 2 : 0));
          m.makeScale(s * 1.25, s * 1.02, 1).setPosition(q);
          letters.mesh.setMatrixAt(n, m);
          letters.tone.setXYZW(n, b.n2 ? 1 : 0, 0.9 * fade, 0, 0);
          n++;
        };
        if (b.n2) {
          const a = t * 0.5 * slow + b.phase;
          const d = _d.set(Math.cos(a), Math.sin(a * 0.7), Math.sin(a) * 0.6).normalize().multiplyScalar(0.29);
          q.copy(p).add(d);
          put();
          q.copy(p).sub(d);
          put();
        } else {
          q.copy(p);
          put();
        }
        const f = since >= hold && flash < 1;
        const size = f ? (i ? 5 : 9) : high > 0 ? 2.4 + 0.3 * Math.sin(t * 16 * slow) : 0;
        m.makeScale(size, 0.6, 1).setPosition(p);
        halos.mesh.setMatrixAt(i, m);
        const kf = (f ? (i ? 1.1 : 1.6) : high * 0.16) * (ctx.reducedMotion && f ? 0.5 : 1);
        const halo = f ? mine : HIGH;
        halos.tone.setXYZW(i, halo.r * kf, halo.g * kf, halo.b * kf, f ? flash : 0.0);
        if (f) light = Math.max(light, (1 - flash) * (i ? 0.35 : 1));
        // the electron: in along the field, out another way and slower
        if (since > -0.7 && since < 0.7) {
          const speed = 15;
          const out2 = _o.copy(DOWN).addScaledVector(b.turn, 0.85).normalize();
          streaks.set(
            i,
            (u, o) => {
              const s = since - (1 - u) * 0.085;
              o.copy(p).addScaledVector(s < 0 ? DOWN : out2, s < 0 ? s * speed : s * speed * 0.62);
            },
            blue,
            (u) => u * u * (1.4 - Math.abs(since)) * fade,
          );
        } else streaks.hide(i);
      });
      ball.instanceMatrix.needsUpdate = skin.needsUpdate = letters.mesh.instanceMatrix.needsUpdate = letters.tone.needsUpdate = halos.mesh.instanceMatrix.needsUpdate = halos.tone.needsUpdate = true;
      ball.visible = letters.mesh.visible = halos.mesh.visible = fade > 0.01;
      const ru = (rain.material as THREE.ShaderMaterial).uniforms;
      ru.time.value = t;
      ru.bright.value = (0.3 + 0.7 * (1 - swell(T.hit - 0.5, T.hit + 0.3, T.flash, T.flash + 1, t))) * (0.25 + 0.75 * fade);
      const cu = (crowd.material as THREE.ShaderMaterial).uniforms;
      cu.time.value = t;
      cu.many.value = Math.pow(smooth(T.crowd, T.to - 0.5, t), 1.6);
      crowd.visible = t > T.crowd;
      tags.atom.mesh.position.set(0, -0.95, 0.3);
      tags.high.mesh.position.set(0, 0.98, 0.3);
      if (named) tags.n2.mesh.position.copy(named.at).add(_d.set(0, -0.95, 0.2));
      tags.e.show(swell(T.from + 1, T.from + 1.8, T.hit - 3.4, T.hit - 2.6, t));
      tags.atom.show(swell(T.hit - 5, T.hit - 4.2, T.flash + 1.5, T.flash + 2.3, t));
      tags.n2.show(swell(T.hit - 5, T.hit - 4.2, T.hit - 0.8, T.hit, t));
      tags.high.show(swell(T.hit + 0.2, T.hit + 0.7, T.flash - 0.2, T.flash + 0.1, t));
      glow.setRGB(0.16, 0.5, 0.36).multiplyScalar(0.35 + light * 0.8 + cu.many.value * 0.7);
    },
    dispose: () => letterMap.dispose(),
  };
}
/** where the camera stands for the hero atom */
export const CAMERA = new THREE.Vector3(0, 0.15, 5.4);
const _d = new THREE.Vector3();
const _o = new THREE.Vector3();
