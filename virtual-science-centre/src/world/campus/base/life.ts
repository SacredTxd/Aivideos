// A little life: birds circling high over the campus and butterflies round the flowers.
import * as THREE from 'three';
import { TAU } from '../../../core/math';
import type { Ctx } from '../../../core/types';

interface Critter {
  bird: boolean;
  home: THREE.Vector3;
  radius: number;
  speed: number;
  phase: number;
  size: number;
}

export function buildLife(ctx: Ctx, rnd: () => number, parent: THREE.Object3D, flowerSpots: [number, number, number][]) {
  // two wings that fold about the body line; the shader flaps them
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, -1, 0, -0.1, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 1, 0, -0.1, -1, 0, -0.1, -0.55, 0, 0.75, 0, 0, 0.5, 1, 0, -0.1, 0, 0, 0.5, 0.55, 0, 0.75], 3));
  const list: Critter[] = [];
  const colours: THREE.Color[] = [];
  for (let i = 0; i < 6; i++) {
    list.push({ bird: true, home: new THREE.Vector3((rnd() - 0.5) * 50, 34 + rnd() * 26, 4 + (rnd() - 0.5) * 50), radius: 22 + rnd() * 30, speed: (0.1 + rnd() * 0.07) * (rnd() < 0.5 ? -1 : 1), phase: rnd() * TAU, size: 0.9 + rnd() * 0.4 });
    colours.push(new THREE.Color(0.05, 0.055, 0.07));
  }
  const WING = [0xf6c341, 0xf4f1e8, 0xe98a3c, 0x6fa8dc, 0xf6c341, 0xf4f1e8];
  flowerSpots.forEach(([x, y, z], i) => {
    list.push({ bird: false, home: new THREE.Vector3(x, y, z), radius: 0.6 + rnd() * 0.9, speed: 0.5 + rnd() * 0.5, phase: rnd() * TAU, size: 0.075 + rnd() * 0.03 });
    colours.push(new THREE.Color(WING[i % WING.length]).multiplyScalar(1.1));
  });
  const flap = new Float32Array(list.length * 2);
  list.forEach((c, i) => {
    flap[i * 2] = c.bird ? 5 + rnd() * 2 : 16 + rnd() * 8;
    flap[i * 2 + 1] = c.bird ? 0.55 : 1.15;
  });
  g.setAttribute('aFlap', new THREE.InstancedBufferAttribute(flap, 2));
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const calm = { value: ctx.reducedMotion ? 0 : 1 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = ctx.time;
    shader.uniforms.uCalm = calm;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFlap;\nuniform float uTime;\nuniform float uCalm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wingA = sin(uTime * aFlap.x + float(gl_InstanceID)) * aFlap.y * uCalm + 0.15;\ntransformed.y += abs(position.x) * sin(wingA);\ntransformed.x *= cos(wingA);');
  };
  const mesh = new THREE.InstancedMesh(g, mat, list.length);
  mesh.name = 'life';
  mesh.frustumCulled = false;
  colours.forEach((c, i) => mesh.setColorAt(i, c));
  parent.add(mesh);

  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  let clock = 0;
  const pose = () => {
    list.forEach((c, i) => {
      const a = clock * c.speed + c.phase;
      if (c.bird) {
        p.set(c.home.x + Math.cos(a) * c.radius, c.home.y + Math.sin(a * 0.7) * 2, c.home.z + Math.sin(a) * c.radius);
        e.set(0, -a + (c.speed > 0 ? Math.PI : 0), c.speed > 0 ? 0.25 : -0.25, 'YXZ');
      } else {
        const wob = Math.sin(a * 2.3 + c.phase);
        p.set(c.home.x + Math.cos(a) * c.radius + wob * 0.3, c.home.y + 0.25 + Math.sin(a * 3.1) * 0.22, c.home.z + Math.sin(a * 1.3) * c.radius);
        e.set(0.5, -a * 1.3 + wob, 0, 'YXZ');
      }
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.setScalar(c.size)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  pose();

  return {
    mesh,
    update(dt: number) {
      calm.value = ctx.reducedMotion ? 0 : 1;
      // with reduced motion the birds glide very slowly and the butterflies rest
      clock += dt * (ctx.reducedMotion ? 0.12 : 1);
      pose();
    },
    /** fewer butterflies on low settings (the birds come first in the list) */
    setDensity(d: number) {
      mesh.count = Math.min(list.length, 6 + Math.round((list.length - 6) * d));
    },
  };
}
