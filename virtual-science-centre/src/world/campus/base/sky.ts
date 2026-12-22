// Sky, sun and haze: a shader dome with drifting clouds, one shadow-casting sun, a soft fill and distant hills.
import * as THREE from 'three';
import { fbm } from '../../../core/textures';
import type { Atmosphere, Ctx, Quality } from '../../../core/types';
import type { Materials } from './materials';

/** Direction towards the sun: late morning, from the south-east. */
export const SUN_DIR = new THREE.Vector3(0.5, 0.78, 0.4).normalize();

/** Light and air outdoors on the campus. Halls change parts of it while the student is inside. */
export const OUTDOORS: Atmosphere = {
  fog: new THREE.Color().setRGB(0.74, 0.83, 0.93).getHex(),
  fogDensity: 0.0042,
  exposure: 1,
  sun: 3.4,
  fill: 0.55,
  fillSky: 0xc4dcff,
  fillGround: 0x7a8660,
  sky: true,
  background: new THREE.Color().setRGB(0.62, 0.74, 0.9).getHex(),
  lamps: [],
};

/** Half the width of the square of ground the sun's shadow map covers; it follows the student. */
const SHADOW_HALF = 47;

export interface Sky {
  setQuality(q: Quality): void;
  /** keep the shadow map centred on the student */
  follow(at: THREE.Vector3): void;
  /** set the light and air; the world calls this every frame with a blend */
  apply(a: Atmosphere): void;
}

export function buildSky(ctx: Ctx, scene: THREE.Scene, parent: THREE.Object3D, mats: Materials): Sky {
  const background = new THREE.Color(OUTDOORS.background);
  scene.background = background;
  const fog = new THREE.FogExp2(OUTDOORS.fog, OUTDOORS.fogDensity);
  scene.fog = fog;

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { sunDir: { value: SUN_DIR }, noise: { value: mats.cloudNoise }, time: ctx.time },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 sunDir; uniform sampler2D noise; uniform float time; varying vec3 vDir;
      float cloud(vec2 uv){ return texture2D(noise, uv).r * 0.62 + texture2D(noise, uv * 2.7 + 0.31).r * 0.38; }
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(vec3(0.55, 0.74, 0.98), vec3(0.12, 0.32, 0.82), pow(h, 0.42));
        float s = max(dot(d, sunDir), 0.0);
        c += vec3(1.0, 0.86, 0.62) * pow(s, 7.0) * 0.16;
        // soft cumulus, lit on the sunward side
        vec2 uv = d.xz / (d.y + 0.14) * 0.085 + vec2(time * 0.0012, time * 0.0005);
        float n = cloud(uv);
        float dens = smoothstep(0.5, 0.68, n) * smoothstep(0.03, 0.2, d.y);
        float lit = clamp((n - cloud(uv + sunDir.xz * 0.03)) * 5.0 + 0.55, 0.0, 1.0);
        c = mix(c, mix(vec3(0.58, 0.65, 0.78), vec3(1.04, 1.02, 0.98), lit), dens * 0.92);
        // haze low down, the sun and its glow
        c = mix(c, vec3(0.76, 0.85, 0.96), exp(-h * 10.0) * 0.72);
        c += vec3(1.0, 0.93, 0.78) * (pow(s, 70.0) * 0.35 + pow(s, 1600.0) * 22.0) * (1.0 - dens * 0.7);
        c = mix(c, vec3(0.6, 0.68, 0.72), smoothstep(0.0, -0.06, d.y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 18), skyMat);
  sky.name = 'sky';
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  parent.add(sky);

  // distant hills, washed out by the haze
  const hg = new THREE.CylinderGeometry(470, 470, 1, 160, 1, true);
  const hp = hg.attributes.position;
  const hn = fbm(256, 9, { fx: 5, fy: 1, oct: 4 });
  for (let i = 0; i < hp.count; i++) {
    const a = Math.atan2(hp.getZ(i), hp.getX(i)) / (Math.PI * 2) + 0.5;
    hp.setY(i, hp.getY(i) > 0 ? 7 + hn[Math.floor(a * 255.99)] * 44 : -6);
  }
  const hills = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.5, 0.62, 0.74), side: THREE.BackSide, fog: false }));
  hills.name = 'hills';
  hills.renderOrder = -9;
  parent.add(hills);

  const sun = new THREE.DirectionalLight(0xfff0d8, OUTDOORS.sun);
  const target = new THREE.Vector3(0, 0, 6);
  sun.position.copy(target).addScaledVector(SUN_DIR, 120);
  sun.target.position.copy(target);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -SHADOW_HALF, right: SHADOW_HALF, top: SHADOW_HALF, bottom: -SHADOW_HALF, near: 30, far: 220 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  const fill = new THREE.HemisphereLight(OUTDOORS.fillSky, OUTDOORS.fillGround, OUTDOORS.fill);
  parent.add(sun, sun.target, fill);

  // three lamps for the halls. They stay in the scene with no strength, so shaders are built once.
  const lamps = [0, 1, 2].map(() => {
    const l = new THREE.PointLight(0xffffff, 0, 30, 1.6);
    l.position.set(0, -50, 0);
    parent.add(l);
    return l;
  });

  // the shadow map moves with the student in whole texels, so shadow edges do not crawl
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize();
  const up = new THREE.Vector3().crossVectors(SUN_DIR, right).normalize();
  let shadows = true;

  return {
    setQuality(q: Quality) {
      shadows = q.shadows;
      sun.castShadow = q.shadows;
      if (sun.shadow.mapSize.x !== q.shadowSize) {
        sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      ctx.renderer.shadowMap.needsUpdate = true;
    },
    follow(at: THREE.Vector3) {
      const texel = (SHADOW_HALF * 2) / sun.shadow.mapSize.x;
      const x = at.dot(right);
      const y = at.dot(up);
      target.copy(at).addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y);
      sun.target.position.copy(target);
      sun.position.copy(target).addScaledVector(SUN_DIR, 120);
      sun.target.updateMatrixWorld();
    },
    apply(a: Atmosphere) {
      fog.color.setHex(a.fog);
      fog.density = a.fogDensity;
      background.setHex(a.background);
      sun.intensity = a.sun;
      // without shadows the fill carries a little more of the light
      fill.intensity = a.fill * (shadows ? 1 : 1.36);
      fill.color.setHex(a.fillSky);
      fill.groundColor.setHex(a.fillGround);
      sky.visible = hills.visible = a.sky;
      lamps.forEach((l, i) => {
        const d = a.lamps[i];
        if (!d) {
          l.intensity = 0;
          return;
        }
        l.position.set(...d.position);
        l.color.setHex(d.colour);
        l.intensity = d.intensity;
        l.distance = d.distance;
      });
    },
  };
}
