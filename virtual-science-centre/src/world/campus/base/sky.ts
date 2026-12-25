// Sky, sun and haze: a shader dome with drifting clouds, one shadow-casting light (the Sun by day, the Moon by night),
// a soft fill, distant hills, and the stars in their places. The time of day moves all of it (see world/daylight.ts).
import * as THREE from 'three';
import { fbm } from '../../../core/textures';
import type { Atmosphere, Ctx, Quality } from '../../../core/types';
import { daylight, makeDaylight, skyTurn, type Daylight } from '../../daylight';
import { setNight } from '../../night';
import { buildStars } from '../../stars';
import type { Materials } from './materials';

/** the time the picture of the surroundings for reflections is taken: late morning */
const MORNING = 11 * 60;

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
  door: null,
  background: new THREE.Color().setRGB(0.62, 0.74, 0.9).getHex(),
  lamps: [],
  env: 1,
};

/** Half the width of the square of ground the sun's shadow map covers; it follows the student. */
const SHADOW_HALF = 47;

export interface Sky {
  setQuality(q: Quality): void;
  /** keep the shadow map centred on the student */
  follow(at: THREE.Vector3): void;
  /** set the light and air; the world calls this every frame with a blend */
  apply(a: Atmosphere): void;
  /** set the time of day, in minutes since midnight */
  setTime(minutes: number): void;
  /** seen from the air: the sky and the hills move with the camera and stand this many times farther off (1 = as from the ground) */
  aloft(eye: THREE.Vector3 | null, times: number): void;
  /** the light as it is now */
  readonly light: Daylight;
}

/**
 * For the fragments of the sky and the hills: with a door set (`door`: from x, to x, the height of its lintel, the z of
 * its wall; a lintel at 0 is none) only what the camera sees through that door is drawn. A hall that is dark inside
 * so keeps its own dark wherever nothing is drawn, and the sky still stands over what shows through its door.
 */
const THROUGH_DOOR = `
  uniform vec4 door; varying vec3 vAt;
  void throughDoor(){
    if (door.z <= 0.0) return;
    vec3 way = vAt - cameraPosition;
    float s = (door.w - cameraPosition.z) / way.z;
    vec3 at = cameraPosition + way * s;
    if (!(s > 0.0 && at.x > door.x && at.x < door.y && at.y < door.z)) discard;
  }`;

export function buildSky(ctx: Ctx, scene: THREE.Scene, parent: THREE.Object3D, mats: Materials): Sky {
  const background = new THREE.Color(OUTDOORS.background);
  scene.background = background;
  const fog = new THREE.FogExp2(OUTDOORS.fog, OUTDOORS.fogDensity);
  scene.fog = fog;

  const light = daylight(MORNING, makeDaylight());
  const door = { value: new THREE.Vector4() };
  const uniforms = { sunDir: { value: light.sun }, moonDir: { value: light.moon }, night: { value: 0 }, dusk: { value: 0 }, noise: { value: mats.cloudNoise }, time: ctx.time, door };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: 'varying vec3 vDir; varying vec3 vAt; void main(){ vDir = position; vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${THROUGH_DOOR}
      uniform vec3 sunDir; uniform vec3 moonDir; uniform float night; uniform float dusk; uniform sampler2D noise; uniform float time; varying vec3 vDir;
      float cloud(vec2 uv){ return texture2D(noise, uv).r * 0.62 + texture2D(noise, uv * 2.7 + 0.31).r * 0.38; }
      void main(){
        throughDoor();
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(vec3(0.55, 0.74, 0.98), vec3(0.12, 0.32, 0.82), pow(abs(h), 0.42));
        float s = max(dot(d, sunDir), 0.0);
        c += vec3(1.0, 0.86, 0.62) * pow(abs(s), 7.0) * 0.16;
        // soft cumulus, lit on the sunward side
        vec2 uv = d.xz / (d.y + 0.14) * 0.085 + vec2(time * 0.0012, time * 0.0005);
        float n = cloud(uv);
        float dens = smoothstep(0.5, 0.68, n) * smoothstep(0.03, 0.2, d.y);
        float lit = clamp((n - cloud(uv + sunDir.xz * 0.03)) * 5.0 + 0.55, 0.0, 1.0);
        c = mix(c, mix(vec3(0.58, 0.65, 0.78), vec3(1.04, 1.02, 0.98), lit), dens * 0.92);
        // haze low down, the sun and its glow
        c = mix(c, vec3(0.76, 0.85, 0.96), exp(-h * 10.0) * 0.72);
        c += vec3(1.0, 0.93, 0.78) * (pow(abs(s), 70.0) * 0.35 + pow(abs(s), 1600.0) * 22.0) * (1.0 - dens * 0.7);
        c = mix(c, vec3(0.6, 0.68, 0.72), smoothstep(0.0, -0.06, d.y));
        if (dusk > 0.0) {
          // sunset: the sky deepens, and the low sky glows on the side where the Sun is
          float side = pow(max(dot(normalize(d.xz + 1e-5), normalize(sunDir.xz + 1e-5)) * 0.5 + 0.5, 0.0), 1.6);
          vec3 glow = mix(vec3(0.62, 0.46, 0.58), vec3(1.25, 0.52, 0.2), side);
          vec3 low = mix(vec3(0.16, 0.24, 0.5), glow, exp(-h * mix(5.0, 2.6, side)));
          low = mix(low, mix(vec3(0.42, 0.33, 0.45), vec3(1.3, 0.62, 0.42), side * lit), dens * 0.7);
          low += vec3(1.0, 0.7, 0.4) * (pow(abs(s), 70.0) * 0.35 + pow(abs(s), 1600.0) * 14.0) * (1.0 - dens * 0.6);
          c = mix(c, low, dusk * 0.92);
        }
        if (night > 0.0) {
          vec3 dark = mix(vec3(0.030, 0.048, 0.105), vec3(0.006, 0.011, 0.036), pow(abs(h), 0.5));
          float m = dot(d, moonDir);
          dark += vec3(0.5, 0.62, 0.9) * (pow(max(m, 0.0), 24.0) * 0.05 + pow(max(m, 0.0), 260.0) * 0.12);
          float veil = dens * 0.55;
          dark = mix(dark, vec3(0.035, 0.048, 0.085) * (0.6 + lit) + vec3(0.3, 0.36, 0.5) * pow(max(m, 0.0), 12.0) * 0.18, veil);
          // the full Moon: a pale disc with its darker seas
          float edge = smoothstep(0.99968, 0.99974, m);
          if (edge > 0.0) {
            vec3 a = normalize(cross(vec3(0.0, 0.0, 1.0), moonDir));
            vec3 b = cross(moonDir, a);
            vec2 q = vec2(dot(d, a), dot(d, b)) * 11.0;
            float seas = smoothstep(0.42, 0.62, texture2D(noise, q + vec2(0.13, 0.71)).r);
            dark = mix(dark, vec3(1.5, 1.45, 1.32) * mix(1.0, 0.62, seas), edge * (1.0 - veil * 0.8));
          }
          c = mix(c, dark, night);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 18), skyMat);
  sky.name = 'sky';
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  parent.add(sky);

  const stars = buildStars();
  parent.add(stars.object);

  // distant hills, washed out by the haze
  const hg = new THREE.CylinderGeometry(470, 470, 1, 160, 1, true);
  const hp = hg.attributes.position;
  const hn = fbm(256, 9, { fx: 5, fy: 1, oct: 4 });
  for (let i = 0; i < hp.count; i++) {
    const a = Math.atan2(hp.getZ(i), hp.getX(i)) / (Math.PI * 2) + 0.5;
    hp.setY(i, hp.getY(i) > 0 ? 7 + hn[Math.floor(a * 255.99)] * 44 : -6);
  }
  const hillMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.5, 0.62, 0.74), side: THREE.BackSide, fog: false });
  hillMat.onBeforeCompile = (s) => {
    s.uniforms.door = door;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${THROUGH_DOOR}`).replace('void main() {', 'void main() {\nthroughDoor();');
  };
  hillMat.customProgramCacheKey = () => 'hills';
  const HILLS = [new THREE.Color().setRGB(0.5, 0.62, 0.74), new THREE.Color().setRGB(0.42, 0.33, 0.4), new THREE.Color().setRGB(0.013, 0.02, 0.042)];
  const hills = new THREE.Mesh(hg, hillMat);
  hills.name = 'hills';
  hills.renderOrder = -9;
  parent.add(hills);

  const sun = new THREE.DirectionalLight(0xfff0d8, OUTDOORS.sun);
  const target = new THREE.Vector3(0, 0, 6);
  sun.position.copy(target).addScaledVector(light.lit, 120);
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
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const face = () => {
    right.set(0, 1, 0).cross(light.lit).normalize();
    up.crossVectors(light.lit, right).normalize();
  };
  face();
  let shadows = true;
  const hillTone = HILLS[0].clone();
  /** 0 to 1: how much of the hills the haze has taken */
  let far = 0;

  return {
    light,
    setTime(minutes) {
      daylight(minutes, light);
      face();
      uniforms.night.value = light.night;
      uniforms.dusk.value = light.dusk;
      sun.color.copy(light.tint);
      hillTone.copy(HILLS[0]).lerp(HILLS[1], light.dusk).lerp(HILLS[2], light.night);
      stars.set(skyTurn(minutes), light.night);
      setNight(light.night);
    },
    setQuality(q: Quality) {
      stars.setSize(ctx.renderer.getPixelRatio() * (q.name === 'low' ? 0.8 : 1));
      shadows = q.shadows;
      sun.castShadow = q.shadows;
      if (sun.shadow.mapSize.x !== q.shadowSize) {
        sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      ctx.renderer.shadowMap.needsUpdate = true;
    },
    aloft(eye, times) {
      for (const o of [sky, hills, stars.object]) {
        o.scale.setScalar(times);
        if (eye) o.position.copy(eye);
        else o.position.set(0, 0, 0);
      }
      // the hills reach up to the horizon from any height, so no gap shows beyond the edge of the land
      if (eye) hills.position.y = eye.y * 0.72;
      // …and so far off they are hardly more than a shade in the haze
      far = eye ? 0.72 : 0;
    },
    follow(at: THREE.Vector3) {
      const texel = (SHADOW_HALF * 2) / sun.shadow.mapSize.x;
      const x = at.dot(right);
      const y = at.dot(up);
      target.copy(at).addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y);
      sun.target.position.copy(target);
      sun.position.copy(target).addScaledVector(light.lit, 120);
      sun.target.updateMatrixWorld();
    },
    apply(a: Atmosphere) {
      fog.color.setHex(a.fog);
      fog.density = a.fogDensity;
      background.setHex(a.background);
      hillMat.color.copy(hillTone).lerp(fog.color, far);
      sun.intensity = a.sun;
      // without shadows the fill carries a little more of the light
      fill.intensity = a.fill * (shadows ? 1 : 1.36);
      fill.color.setHex(a.fillSky);
      fill.groundColor.setHex(a.fillGround);
      const D = a.sky ? null : a.door;
      door.value.set(D?.west ?? 0, D?.east ?? 0, D?.top ?? 0, D?.z ?? 0);
      sky.visible = hills.visible = a.sky || !!D;
      stars.object.visible = a.sky && light.night > 0.02;
      scene.environmentIntensity = a.env;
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
