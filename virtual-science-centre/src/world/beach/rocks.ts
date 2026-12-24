// The granite boulders at both ends of the beach: the groyne that keeps the sand off the oceanarium, and the low headland to
// the south. One boulder shape, placed many times, turned and stretched; its surface is mapped by where it is in the world,
// so that no two look alike, and it is dark and green where the sea wets it.
import * as THREE from 'three';
import { cylinderCollider } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import type { Quality } from '../../core/types';
import { instanced, type Inst } from '../campus/base/kit';
import type { HallCtx } from '../hall';
import { shoreX } from './shore';
import { groundY, noise } from './terrain';

/** A rounded, slightly blocky boulder about 2 m across. */
function boulder(detail: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  const at = (d: THREE.Vector3): number => {
    // flattened towards a few planes, as granite breaks and weathers
    let r = 1.08;
    for (const [x, y, z, k] of [[0.3, 0.92, 0.25, 0.82], [-0.86, 0.2, 0.47, 0.86], [0.75, 0.1, -0.65, 0.84], [0.1, -0.3, 0.95, 0.9], [-0.35, 0.5, -0.79, 0.88], [0.9, 0.35, 0.3, 0.92]]) {
      const c = d.x * x + d.y * y + d.z * z;
      if (c > 0.05) r = Math.min(r, k / c);
    }
    return r * (0.95 + noise(d.x * 2.1 + 9, d.y * 2.3 + d.z * 1.9 + 4, 2) * 0.12);
  };
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  const [ta, tb] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const r = at(v);
    // smooth normals from the shape itself, so that the triangles do not show
    ta.set(Math.abs(v.x) < 0.6 ? 1 : 0, Math.abs(v.x) < 0.6 ? 0 : 1, 0).cross(v).normalize();
    tb.crossVectors(v, ta);
    a.copy(v).addScaledVector(ta, 0.08).normalize();
    b.copy(v).addScaledVector(tb, 0.08).normalize();
    a.multiplyScalar(at(a)).addScaledVector(v, -r);
    b.multiplyScalar(at(b)).addScaledVector(v, -r);
    a.cross(b).normalize();
    if (a.dot(v) < 0) a.negate();
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
    n.setXYZ(i, a.x, a.y, a.z);
  }
  g.deleteAttribute('uv');
  return g;
}

export interface Rocks {
  mesh: THREE.InstancedMesh;
  setQuality(q: Quality): void;
  /** from far off, a plainer boulder */
  setFar(far: boolean): void;
  dispose(): void;
}

export function buildRocks(h: HallCtx, colliders: THREE.BufferGeometry[]): Rocks {
  const R = rng(7712);
  const list: Inst[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const put = (x: number, z: number, r: number, y = groundY(x, z) + r * 0.2, block = false): void => {
    const s = new THREE.Vector3(r * (0.9 + R() * 0.35), r * (0.7 + R() * 0.25), r * (0.85 + R() * 0.3));
    const t = 0.78 + R() * 0.32;
    list.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set((R() - 0.5) * 0.7, R() * TAU, (R() - 0.5) * 0.7)), s), c: new THREE.Color(t * 1.02, t * 0.97, t * 0.9) });
    if (block) colliders.push(cylinderCollider(x, z, r * 0.92, 4, y - r));
  };

  /* ---- the groyne: two rows of large boulders with smaller ones on top and at their foot ---- */
  for (let x = -56.4; x > -87; x -= 1.75) {
    const sink = Math.max(0, -57 - x) * 0.012;
    put(x + R() * 0.5, 94.9 + R() * 0.5, 1.25 + R() * 0.35, -0.75 - sink);
    put(x + R() * 0.8, 92.9 + R() * 0.6, 1.3 + R() * 0.4, -1.0 - sink);
    if (R() < 0.8) put(x - 0.6 + R(), 93.9 + R() * 0.7, 0.85 + R() * 0.35, 0.25 + R() * 0.25 - sink * 2);
    if (R() < 0.75) put(x + R() * 1.4, 96.3 + R() * 0.35, 0.45 + R() * 0.3, Math.max(-1.15, groundY(x, 97)) + 0.12);
  }
  for (const [x, z, r] of [[-57.6, 91.6, 1.2], [-56.6, 90.8, 0.8], [-87.6, 94.6, 1.6], [-88.8, 93.2, 1.3], [-56.2, 96.2, 0.55], [-55.2, 95.6, 0.4]] as const) put(x, z, r, -0.55 + (r < 0.9 ? 0.6 : 0));

  /* ---- the headland: large boulders along the foot of the slope, running out into the sea ---- */
  for (let i = 0; i < 24; i++) {
    const k = i / 23;
    const x = -56 - 44 * k;
    const z = 153.4 + 4.2 * k + (R() - 0.5) * 1.4;
    const r = 1.35 + R() * 1.0 + (k > 0.75 ? 0.5 : 0);
    put(x, z, r, -0.65 + (1 - k) * 0.25 + R() * 0.35);
    if (R() < 0.75) put(x + (R() - 0.5) * 2, z + 1.9 + R(), r * 0.85, 0.35 + R() * 0.7);
    if (R() < 0.6) put(x + (R() - 0.5) * 2.4, z - 1.5 - R() * 0.5, 0.5 + R() * 0.45, -0.95 + R() * 0.15);
  }
  // a few on the sand, in front of the foot of the slope, that one can walk round
  for (const [x, z, r] of [[-61.4, 150.6, 1.25], [-64.2, 151.4, 0.95], [-59.2, 151.4, 0.7], [-68.6, 149.8, 1.1], [-72.4, 150.6, 1.35], [-63.4, 148.6, 0.5]] as const) put(x, z, r, groundY(x, z) + r * 0.28, true);
  // and further round the point
  for (let i = 0; i < 16; i++) {
    const z = 160 + i * 2.6 + R();
    put(shoreX(z) - 1.5 + R() * 5, z, 1.3 + R() * 1.1, -0.7 + R() * 0.8);
  }

  const material = h.mats.stone.clone();
  material.roughness = 0.88;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRockP; varying vec3 vRockN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRockP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; vRockN = normalize(mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz))));');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRockP; varying vec3 vRockN; float rockWet;')
      .replace('#include <map_fragment>', `
        vec3 w = pow(abs(normalize(vRockN)), vec3(4.0)); w /= w.x + w.y + w.z;
        vec3 fine = texture2D(map, vRockP.zy * 0.9).rgb * w.x + texture2D(map, vRockP.xz * 0.9).rgb * w.y + texture2D(map, vRockP.xy * 0.9).rgb * w.z;
        vec3 broad = texture2D(map, vRockP.zy * 0.13 + 0.3).rgb * w.x + texture2D(map, vRockP.xz * 0.13).rgb * w.y + texture2D(map, vRockP.xy * 0.13 + 0.6).rgb * w.z;
        float grain = dot(fine, vec3(0.333)); float blot = dot(broad, vec3(0.333));
        // pinkish grey granite with dark flecks and pale streaks
        vec3 rock = mix(vec3(0.30, 0.255, 0.22), vec3(0.56, 0.49, 0.42), smoothstep(0.55, 0.78, blot));
        rock *= 0.35 + 1.0 * smoothstep(0.42, 0.86, grain);
        // cracks
        float crack = smoothstep(0.02, 0.0, abs(blot - 0.655 + (grain - 0.6) * 0.12)) * 0.3;
        rock *= 1.0 - crack;
        float level = vRockP.y + (blot - 0.65) * 1.2;
        rockWet = 1.0 - smoothstep(-0.62, -0.38, level);
        vec3 weed = vec3(0.075, 0.095, 0.035);
        rock = mix(rock, rock * 0.42, rockWet);
        rock = mix(rock, weed * (0.5 + grain), rockWet * smoothstep(-0.55, -0.85, level) * 0.75);
        // barnacles in a pale band above the weed
        rock = mix(rock, vec3(0.55, 0.53, 0.47), smoothstep(0.12, 0.0, abs(level + 0.45)) * smoothstep(0.7, 0.8, grain) * 0.6);
        diffuseColor.rgb *= rock;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.32, rockWet);')
      .replace('#include <normal_fragment_maps>', '');
  };
  material.normalMap = null;
  material.vertexColors = false;
  material.customProgramCacheKey = () => 'beach-rock';
  const [fine, plain] = [boulder(2), boulder(1)];
  const mesh = instanced('beach-rocks', fine, material, list, R, { cast: true });
  mesh.computeBoundingSphere();
  mesh.frustumCulled = true;
  let low = false;
  let distant = false;
  return {
    mesh,
    setQuality(quality) {
      low = quality.name === 'low';
      mesh.castShadow = !low;
      mesh.geometry = low || distant ? plain : fine;
    },
    setFar(far) {
      distant = far;
      mesh.geometry = low || distant ? plain : fine;
    },
    dispose() {
      fine.dispose();
      plain.dispose();
      material.dispose();
    },
  };
}
