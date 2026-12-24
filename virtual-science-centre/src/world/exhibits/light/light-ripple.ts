// The ripple tank: a glass-bottomed tank close above a white screen, with a lamp high over it. A paddle at the left end
// is driven by a crank with a heavy wheel. Round the tank lie the things to put in it: two glass plates, one with a
// straight edge and one with a slanted edge, a bar and a ruler. A lever switches the lamp to flashes.
// Built around its own origin: the visitor stands on the +z side and the waves run from left to right.
// The model measures in cm from the middle of the tank, with y away from the visitor.
//
// Two things are drawn: the solid parts that move, and the water with the bright bands on the screen under it.
// The water's shader does the same sum as passes() in the model for each point, with the paddle's past in a small texture.
import * as THREE from 'three';
import { boxCollider, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { KEEP, RATE, RippleModel, TANK, overPlate, plateNormal, type Plate, type V2 } from '../../../stations/sims/light/light-ripple.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { Grips, Movers, ball, bar, box, label, rod } from './kit/movers';

type P3 = [number, number, number];
export type Thing = 'straight' | 'slanted' | 'bar' | 'ruler';

export interface RippleRig {
  root: THREE.Object3D;
  /** the middle of the tank, at the height of the water */
  tank: { x: number; y: number; z: number };
  /** the crank's middle, and how far out its knob is */
  crank: { x: number; y: number; z: number; r: number };
  grips: Record<Thing, THREE.Object3D> & { crank: THREE.Object3D; barEnd: THREE.Object3D; strobe: THREE.Object3D };
  /** where each thing lies when it is out of the water: the place of its own origin */
  home: Record<Thing, P3>;
  /** a point of the tank in the exhibit's own space */
  at(p: V2, up?: number): P3;
  /** a station is running: it moves things from now on */
  taken: boolean;
  /** put a thing somewhere, turned by `angle` radians about the upright axis, anticlockwise from above */
  put(thing: Thing, at: P3, angle: number): void;
  /** show the water, the paddle, the crank's angle and the strobe's lever */
  set(model: RippleModel, crank: number): void;
}

const TOP = 0.92;
const T = { x: -0.17, z: 0 };
const WATER = 0.968;
const CRANK = { x: -0.83, y: 1.0, z: -0.02, r: 0.1 };
const LEVER = { x: -0.83, z: 0.27 };
const SHELF_X = 0.645;
const HOME: Record<Thing, P3> = {
  // the plates' own origin is where the middle of the tank would be: the slanted one lies on the straight one
  straight: [SHELF_X - 0.235, TOP + 0.012, -0.045],
  slanted: [SHELF_X - 0.235, TOP + 0.024, 0.045],
  bar: [-0.44, TOP + 0.012, 0.31],
  ruler: [-0.12, TOP + 0.012, 0.325],
};

const num = (x: number): string => x.toFixed(6);
const slanted = overPlate('slanted');
const slantedEdge = plateNormal('slanted');
const SHADER = `
  precision highp float;
  uniform sampler2D past;
  uniform int plate;
  uniform float bar;
  uniform float rate;
  uniform vec3 eye;
  varying vec2 vP;
  varying vec3 vW;
  const float START = ${num(-TANK.paddle / TANK.deep)};
  vec2 pastAt(float after) {
    float a = clamp(after * ${num(RATE)}, 0.0, ${num(KEEP - 2)});
    int i = int(a);
    return mix(texelFetch(past, ivec2(i, 0), 0).rg, texelFetch(past, ivec2(i + 1, 0), 0).rg, a - float(i));
  }
  void wave(float after, vec2 way, float strength, float speed, inout float h, inout vec2 slope) {
    vec2 s = pastAt(after);
    float phase = 6.2831853 * s.x;
    float a = strength * s.y;
    h += a * cos(phase);
    slope += way * (a * sin(phase) * 6.2831853 * rate / speed);
  }
  float spreadOf(float way, float lambda) { return 0.5 + 0.55 * sqrt(max(0.0, way) * lambda); }
  void main() {
    float h = 0.0;
    vec2 slope = vec2(0.0);
    vec2 m = plate == 2 ? vec2(${num(slantedEdge.x)}, ${num(slantedEdge.y)}) : vec2(1.0, 0.0);
    float over = plate == 0 ? -1.0 : dot(vP, m);
    if (over > 0.0) {
      vec2 way = plate == 2 ? vec2(${num(slanted.x)}, ${num(slanted.y)}) : vec2(1.0, 0.0);
      vec2 e = vec2(-m.y, m.x);
      float s = over / dot(way, m);
      float foot = (dot(vP, e) - s * dot(way, e)) * m.x;
      float w = spreadOf(s, ${num(TANK.shallow)} / rate);
      wave(START + dot(vP, way) / ${num(TANK.shallow)}, way, 1.0 - smoothstep(${num(TANK.halfD)} - w, ${num(TANK.halfD)} + w, abs(foot)), ${num(TANK.shallow)}, h, slope);
    } else {
      float direct = 1.0;
      if (bar >= 0.0) {
        vec2 n = vec2(-cos(bar), sin(bar));
        vec2 e = vec2(sin(bar), cos(bar));
        float d = dot(vP, n);
        float s = abs(d) / cos(bar);
        float foot = dot(vP, e) - s * sin(bar);
        float w = spreadOf(s, ${num(TANK.deep)} / rate);
        float inside = 1.0 - smoothstep(${num(TANK.bar)} - w, ${num(TANK.bar)} + w, abs(foot));
        if (d < 0.0) direct = 1.0 - inside;
        else {
          vec2 back = vec2(-cos(2.0 * bar), sin(2.0 * bar));
          wave(START + dot(vP, back) / ${num(TANK.deep)}, back, inside, ${num(TANK.deep)}, h, slope);
        }
      }
      wave(START + vP.x / ${num(TANK.deep)}, vec2(1.0, 0.0), direct, ${num(TANK.deep)}, h, slope);
    }
    // crests act as lenses: each one gathers the lamp's light into a bright band on the screen below
    float still = pastAt(START + vP.x / ${num(TANK.deep)}).y;
    float band = mix(0.36, exp(1.7 * (h - 1.0)), clamp(still, 0.0, 1.0));
    vec3 dark = over > 0.0 ? vec3(0.055, 0.22, 0.235) : vec3(0.03, 0.125, 0.19);
    vec3 lit = over > 0.0 ? vec3(0.8, 0.95, 0.88) : vec3(0.78, 0.9, 0.96);
    vec3 col = mix(dark, lit, clamp(band, 0.0, 1.15));
    // the edge of the glass plate
    if (plate > 0) col = mix(col, vec3(0.02, 0.2, 0.17), (1.0 - smoothstep(0.12, 0.3, abs(over - 0.15))) * 0.85);
    // the surface itself: the lamp and the bright ceiling in the ripples
    vec3 normal = normalize(vec3(-slope.x * 0.16, 1.0, slope.y * 0.16));
    vec3 view = normalize(eye - vW);
    vec3 mirror = reflect(-view, normal);
    float glint = pow(max(dot(mirror, normalize(vec3(0.12, 1.0, -0.62))), 0.0), 40.0);
    float edge = pow(abs(1.0 - max(dot(view, normal), 0.0)), 4.0);
    col += vec3(0.95, 0.98, 1.0) * (glint * 0.2 + edge * 0.35);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function build(kit: ExhibitKit): Exhibit<RippleRig> {
  const object = new THREE.Group();
  const W = TANK.halfW / 100;
  const D = TANK.halfD / 100;

  /* ---- the table, the tank and the lamp ---- */
  kit.timber.box(2.1, 0.05, 0.86, 0, TOP - 0.025, 0, 0x8a6a48);
  for (const x of [-0.95, 0.95]) for (const z of [-0.35, 0.35]) kit.steel.box(0.06, TOP - 0.05, 0.06, x, (TOP - 0.05) / 2, z, 0x3a404b);
  kit.stone.box(1.8, 0.5, 0.05, 0, 0.62, -0.32, 0x3b3e46);
  kit.colliders.push(boxCollider(0, 0.7, 0, 2.15, 1.4, 0.95));
  // the walls of the tank stand a little higher than the water; soft foam inside them takes the waves up
  const wall = 0xaebcc6;
  for (const s of [-1, 1]) {
    kit.steel.box(W * 2 + 0.05, 0.075, 0.014, T.x, TOP + 0.038, T.z + s * (D + 0.018), wall);
    kit.paint.box(W * 2, 0.06, 0.011, T.x, TOP + 0.036, T.z + s * (D + 0.0055), 0x59616b);
    kit.steel.box(0.014, 0.075, D * 2 + 0.05, T.x + s * (W + 0.018), TOP + 0.038, T.z, wall);
    kit.paint.box(0.011, 0.06, D * 2, T.x + s * (W + 0.0055), TOP + 0.036, T.z, 0x59616b);
  }
  // the lamp on its post behind the table
  kit.steel.cyl(0.02, 0.02, 2.05, T.x, 0, -0.5, 0x59616b, 10);
  kit.steel.cyl(0.14, 0.16, 0.03, T.x, 0, -0.5, 0x3a404b, 20);
  kit.steel.box(0.03, 0.03, 0.5, T.x, 2.04, -0.26, 0x59616b);
  kit.paint.add(place(new THREE.CylinderGeometry(0.05, 0.12, 0.13, 20, 1, true), T.x, 1.98, 0), 0x23262d);
  kit.lamp.add(place(new THREE.SphereGeometry(0.045, 14, 10), T.x, 1.96, 0), 0xfff4d8);

  /* ---- the crank's box, the lever's plate and the printed words ---- */
  kit.paint.box(0.2, 0.05, 0.2, CRANK.x, TOP + 0.025, CRANK.z, 0x2a2f38);
  kit.steel.box(0.16, 0.02, 0.03, CRANK.x + 0.13, TOP + 0.06, CRANK.z, 0x8b929b);
  kit.paint.box(0.13, 0.02, 0.09, LEVER.x, TOP + 0.01, LEVER.z, 0x2a2f38);
  const cap = (text: string, w: number, x: number, z: number): void => {
    kit.plates.add(w, 0.034, [x, TOP + 0.002, z], label(text, '', { dark: '#6b5136', ink: '#fff6e4', font: BODY }), { rx: -Math.PI / 2, px: 900 });
  };
  cap('Crank', 0.1, CRANK.x, 0.13);
  cap('Strobe', 0.1, LEVER.x, 0.345);
  cap('Bar', 0.07, HOME.bar[0], 0.365);
  cap('Ruler', 0.09, HOME.ruler[0] + 0.1, 0.365);
  cap('Glass plates', 0.17, SHELF_X, 0.345);
  kit.plates.add(1.7, 0.24, [0, 0.74, -0.29], label('Ripple tank', 'What does shallow water do to waves?', { font: FONT, body: BODY }), { px: 240 });

  /* ---- the solid parts that move ---- */
  const slab = (plate: Plate): THREE.BufferGeometry => {
    const m = plateNormal(plate);
    const at = (y: number): number => (-m.y * y) / m.x / 100;
    const d = TANK.halfD - 0.4;
    const s = new THREE.Shape();
    s.moveTo(at(-d), d / 100);
    s.lineTo(W - 0.012, d / 100);
    s.lineTo(W - 0.012, -d / 100);
    s.lineTo(at(d), -d / 100);
    s.closePath();
    // the shape's y becomes the exhibit's z: towards the visitor
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
    g.deleteAttribute('uv');
    g.rotateX(Math.PI / 2);
    return tint(g, plate === 'slanted' ? 0xbfe6da : 0xa9d6cc);
  };
  const tab = (z: number): THREE.BufferGeometry[] => [box(0.05, 0.05, 0.09, W - 0.03, 0.025, z, 0xe2a51f), box(0.052, 0.012, 0.092, W - 0.03, 0.05, z, 0xf0b93c)];
  const ticks: THREE.BufferGeometry[] = [box(TANK.ruler / 100 + 0.012, 0.004, 0.03, TANK.ruler / 200, 0.002, 0, 0xf6e7b4)];
  for (let i = 0; i <= TANK.ruler; i++) ticks.push(box(i % 5 ? 0.0011 : 0.002, 0.0015, i % 5 ? 0.008 : i % 10 ? 0.013 : 0.019, i / 100, 0.0045, -0.0145 + (i % 5 ? 0.004 : i % 10 ? 0.0065 : 0.0095), 0x15171c));
  const movers = new Movers(
    [
      // 0: the paddle on its two arms, its own origin at the water line
      [box(0.012, 0.03, D * 2 - 0.02, 0, 0.004, 0, 0xc9d0d8), ...[-0.12, 0.12].map((z) => bar([0, 0.02, z], [-0.1, 0.035, z * 0.2], 0.009, 0x8b929b))],
      // 1: the crank: a heavy wheel lying flat, with spokes and a yellow knob
      [
        tint(place(new THREE.TorusGeometry(CRANK.r, 0.013, 8, 36), 0, 0, 0, Math.PI / 2, 0, 0), 0x4a525d),
        ...[0, 1, 2].map((k) => box(CRANK.r * 2, 0.01, 0.014, 0, 0, 0, 0x68717d, 0, (k * Math.PI) / 3)),
        rod(0.022, 0.05, 0, 0, 0, 0x8b929b),
        rod(0.012, 0.05, CRANK.r, 0.035, 0, 0xc9d0d8),
        ball(0.021, CRANK.r, 0.068, 0, 0xe2a51f),
      ],
      // 2: the strobe's lever
      [box(0.012, 0.075, 0.014, 0, 0.036, 0, 0xc9d0d8), ball(0.017, 0, 0.078, 0, 0xe2a51f)],
      // 3 and 4: the glass plates
      [slab('straight'), ...tab(-0.1)],
      [slab('slanted'), ...tab(0.1)],
      // 5: the bar, with a post to lift it by and a knob at one end to turn it
      [box((TANK.bar * 2) / 100, 0.045, 0.012, 0, 0.015, 0, 0x3a404b), rod(0.01, 0.05, 0, 0.055, 0, 0xc9d0d8), ball(0.017, 0, 0.082, 0, 0xe2a51f), ball(0.016, TANK.bar / 100, 0.045, 0, 0xe2a51f)],
      // 6: the ruler
      ticks,
    ],
    { at: [0, 1, 0], radius: 1.35 },
    { metalness: 0.05 },
  );
  object.add(movers.mesh);

  /* ---- the water ---- */
  const data = new Float32Array(KEEP * 2);
  const past = new THREE.DataTexture(data, KEEP, 1, THREE.RGFormat, THREE.FloatType);
  past.needsUpdate = true;
  const uniforms = { past: { value: past }, plate: { value: 0 }, bar: { value: -1 }, rate: { value: 5 }, eye: { value: new THREE.Vector3() } };
  const waterMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vP;
      varying vec3 vW;
      void main() {
        vP = vec2(position.x, -position.z) * 100.0;
        // in the exhibit's own space, as the eye is
        vW = position + vec3(${num(T.x)}, ${num(WATER)}, ${num(T.z)});
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: SHADER,
  });
  const waterGeo = new THREE.PlaneGeometry(W * 2, D * 2);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(T.x, WATER, T.z);
  object.add(water);

  /* ---- what the hand finds ---- */
  const g = new Grips(object);
  const grips: RippleRig['grips'] = {
    crank: g.add(0.07, 0.09, 0.07),
    strobe: g.add(0.09, 0.12, 0.09, LEVER.x, TOP + 0.06, LEVER.z),
    straight: g.add(0.09, 0.08, 0.13),
    slanted: g.add(0.09, 0.08, 0.13),
    bar: g.add(0.07, 0.1, 0.07),
    barEnd: g.add(0.05, 0.05, 0.05),
    ruler: g.add(0.2, 0.03, 0.05),
  };
  const PART: Record<Thing, number> = { straight: 3, slanted: 4, bar: 5, ruler: 6 };
  const inv = new THREE.Matrix4();

  const rig: RippleRig = {
    root: object,
    tank: { x: T.x, y: WATER, z: T.z },
    crank: CRANK,
    grips,
    home: HOME,
    at: (p, up = 0) => [T.x + p.x / 100, WATER + up, T.z - p.y / 100],
    taken: false,
    put(thing, at, angle) {
      movers.set(PART[thing], { x: at[0], y: at[1], z: at[2], ry: angle });
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      if (thing === 'bar') {
        grips.bar.position.set(at[0], at[1] + 0.06, at[2]);
        grips.barEnd.position.set(at[0] + (TANK.bar / 100) * c, at[1] + 0.045, at[2] - (TANK.bar / 100) * s);
      } else if (thing === 'ruler') {
        grips.ruler.position.set(at[0] + 0.1 * c, at[1], at[2] - 0.1 * s);
        grips.ruler.rotation.y = angle;
      } else grips[thing].position.set(at[0] + W - 0.03, at[1] + 0.03, at[2] + (thing === 'straight' ? -0.1 : 0.1));
    },
    set(model, crank) {
      movers.set(0, { x: T.x + TANK.paddle / 100, y: WATER + 0.006 * (model.frequency > 0 ? model.strength[0] * Math.cos(2 * Math.PI * model.dips) : 0), z: T.z });
      movers.set(1, { x: CRANK.x, y: CRANK.y, z: CRANK.z, ry: crank });
      movers.set(2, { x: LEVER.x, y: TOP + 0.015, z: LEVER.z, rz: model.strobe ? -0.6 : 0.6 });
      grips.crank.position.set(CRANK.x + CRANK.r * Math.cos(crank), CRANK.y + 0.05, CRANK.z - CRANK.r * Math.sin(crank));
      const lit = Math.floor(model.sample(0).dips);
      for (let i = 0; i < KEEP; i++) {
        const s = model.sample(i / RATE);
        // counted from the newest dip, so that the numbers stay small enough for the picture
        data[i * 2] = s.dips - lit;
        data[i * 2 + 1] = s.strength;
      }
      past.needsUpdate = true;
      uniforms.plate.value = model.setup.plate === 'none' ? 0 : model.setup.plate === 'straight' ? 1 : 2;
      uniforms.bar.value = model.setup.bar === null ? -1 : (model.setup.bar * Math.PI) / 180;
      uniforms.rate.value = Math.max(1, model.frequency || model.wanted || 5);
    },
  };

  // as the visitor finds it: a steady rhythm in open water
  const idle = new RippleModel();
  let crank = 0.8;
  const reset = (): void => {
    for (const k of ['straight', 'slanted', 'bar', 'ruler'] as const) rig.put(k, HOME[k], 0);
  };
  reset();
  idle.crank(4);
  for (let i = 0; i < 120; i++) idle.step(0.05);
  rig.set(idle, crank);

  return {
    object,
    rig,
    shot: { position: [0, 2.35, 1.15], target: [0, 0.98, 0.02], fov: 38 },
    update(dt, _t, view) {
      uniforms.eye.value.copy(view.camera.position).applyMatrix4(inv.copy(object.matrixWorld).invert());
      if (rig.taken) return;
      idle.step(dt);
      crank -= (dt * 2 * Math.PI * idle.frequency) / TANK.gear;
      rig.set(idle, crank);
    },
    dispose() {
      movers.dispose();
      g.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      past.dispose();
    },
  };
}
