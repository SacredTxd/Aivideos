// The dark stage, where the film explains: the family tree of the great apes, Lucy beside a child, the brains, how a kind
// changes from generation to generation, and the four kinds of humans who once lived at the same time.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, smooth } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { mix, swell, type FilmSet } from '../kit/cutting';
import { Wires } from '../kit/wires';
import { words, type Words } from '../kit/words';
import type { FilmCtx } from '../types';
import { figure, model, type Figure, type FigurePose, type Model } from './figure';
import * as K from './kinds';
import type { Cast } from './people';

export interface StageTimes {
  /** the tree: it grows, splits; the chimpanzees' line and ours reach today */
  tree: { from: number; split: number; chimps: number; us: number; cousins: number; apes: number; to: number };
  /** Lucy and the child */
  height: { from: number; line: number; to: number };
  /** Lucy's brain beside ours */
  third: { from: number; to: number };
  select: { from: number; grow: number; name: number; to: number };
  brains: { from: number; lucy: number; erectus: number; us: number; to: number };
  four: { from: number; neander: number; denisovan: number; flores: number; to: number };
  /** the others' lights go out */
  alone: { from: number; out: [number, number, number]; last: number; to: number };
}
/** where each scene of the stage stands: metres along x */
export const PLACE = { tree: 0, height: 40, brains: 60, select: 90, four: 130 } as const;

/** millions of years ago to metres above the floor: today is at 4.2 m */
export const TODAY = 4.2;
export const aloft = (my: number): number => TODAY - my * 0.285;
/** the tips of the tree, from left to right */
export const TIPS = { orang: -4.9, gorilla: -3.15, chimp: -1.5, bonobo: -0.45, us: 1.35 } as const;
/** when the lines parted, in millions of years: 7 is the film's own figure; the others are rounded from DNA and fossils */
export const PARTED = { orang: 14, gorilla: 9, us: 7, bonobo: 1.8 } as const;

/** the surface of a brain: folds, and the cleft between its halves. Its volume is exactly `cm3`. */
export function brain(shape: [number, number, number], cm3: number, fine = 5): THREE.BufferGeometry {
  const noise = makeNoise(314);
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, fine * 5).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let [x, y] = [p.getX(i), p.getY(i)];
    const z = p.getZ(i);
    const a = noise(x * 3.1 + 7, y * 3.1 + z * 2.7 + 9, 2);
    const b = noise(z * 3.3 + 21, x * 2.9 - y * 3.1 + 14, 2);
    // winding folds: the lines where a smooth number passes through round values
    const fold = Math.abs(Math.sin((a * 1.3 + b) * 19));
    const cleft = Math.exp(-((x / 0.05) ** 2)) * smooth(-0.35, 0.2, y);
    const r = 1 - 0.075 * Math.pow(1 - fold, 2.2) - 0.16 * cleft;
    // flat below, narrower in front
    if (y < 0) y *= 0.62;
    x *= 1 - 0.13 * z;
    p.setXYZ(i, x * r * shape[0], y * r * shape[1], z * r * shape[2]);
  }
  const k = Math.cbrt((cm3 * 1e-6) / volume(g));
  g.scale(k, k, k);
  g.computeVertexNormals();
  return g;
}
export function volume(g: THREE.BufferGeometry): number {
  const p = g.attributes.position;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const n = g.index ? g.index.count : p.count;
  const at = (i: number): number => (g.index ? g.index.getX(i) : i);
  let v = 0;
  for (let i = 0; i < n; i += 3) v += a.fromBufferAttribute(p, at(i)).dot(b.fromBufferAttribute(p, at(i + 1)).cross(c.fromBufferAttribute(p, at(i + 2)))) / 6;
  return Math.abs(v);
}

/** One population through the generations. Each has a trait from 0 to 1; those with more of it leave more children. */
export function descend(rows: number, many: number, seed: number): { trait: number[][]; parent: number[][] } {
  const r = rng(seed);
  const bell = (): number => (r() + r() + r() + r() - 2) / 1.15;
  const trait = [Array.from({ length: many }, () => Math.min(1, Math.max(0, 0.2 + 0.16 * bell())))];
  const parent: number[][] = [[]];
  for (let g = 1; g < rows; g++) {
    const last = trait[g - 1];
    const weight = last.map((x) => Math.exp(3.1 * x));
    const all = weight.reduce((a, b) => a + b, 0);
    const from = Array.from({ length: many }, () => {
      let pick = r() * all;
      let i = 0;
      while (i < many - 1 && (pick -= weight[i]) > 0) i++;
      return i;
    }).sort((a, b) => a - b);
    parent.push(from);
    // a child is like its parent, but never quite the same
    trait.push(from.map((i) => Math.min(1, Math.max(0, last[i] + 0.1 * bell()))));
  }
  return { trait, parent };
}
const COOL = new THREE.Color(0.03, 0.22, 0.9);
const WARM = new THREE.Color(1, 0.36, 0.02);

export function makeStage(ctx: FilmCtx, cast: Cast, at: StageTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  // a dark room with a glow behind those who stand in it, so that dark fur stands out from it
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vD; void main(){ vec3 d = normalize(vD); float k = exp(-pow(abs((d.y - 0.06) / 0.34), 2.0)) * (0.35 + 0.65 * smoothstep(0.1, -0.9, d.z)); gl_FragColor = vec4(mix(vec3(0.002, 0.003, 0.007), vec3(0.022, 0.044, 0.088), k), 1.0); }',
    }),
  );
  room.name = 'room';
  scene.add(room);
  const fine = low ? 0.62 : 0.72;
  const kin = { orang: model(K.ORANG, fine), gorilla: model(K.GORILLA, fine), chimp: model(K.CHIMP, fine), bonobo: model(K.BONOBO, fine) };

  /* ---- floor and light ---- */
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 60).rotateX(-Math.PI / 2).translate(65, 0, 0),
    new THREE.ShaderMaterial({
      uniforms: { spots: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec4 spots[6]; varying vec3 vP; void main(){ float k = 0.0; for (int i = 0; i < 6; i++) { float d = length(vP.xz - spots[i].xy) / max(0.01, spots[i].z); k += spots[i].w * exp(-d * d * 2.2); } float far_ = smoothstep(8.0, 30.0, abs(vP.z)); gl_FragColor = vec4(vec3(0.07, 0.095, 0.15) * k + mix(vec3(0.004, 0.007, 0.013), vec3(0.016, 0.031, 0.062), far_), 1.0); }',
    }),
  );
  scene.add(floor);
  const pools = (floor.material as THREE.ShaderMaterial).uniforms.spots.value as THREE.Vector4[];
  scene.add(new THREE.HemisphereLight(0xb4c8ea, 0x4a3a2c, 1.7));
  const key = new THREE.DirectionalLight(0xffe6c8, 4.6);
  key.position.set(-3.2, 5, 6);
  const rim = new THREE.DirectionalLight(0x8fbaff, 6.5);
  rim.position.set(4, 4, -6);
  scene.add(key, rim);

  const people: Figure[] = [];
  const make = (m: Model): Figure => {
    const f = figure(m, { shadow: false });
    f.object.visible = false;
    scene.add(f.object);
    people.push(f);
    return f;
  };
  /** put a figure on the stage, lit so much */
  const put = (f: Figure, light: number, p: FigurePose, t: number, size = 1): void => {
    f.object.visible = light > 0.004;
    if (!f.object.visible) return;
    f.object.scale.setScalar(size);
    for (const m of f.materials) m.color.setScalar(light);
    f.pose({ t, ...p });
  };
  const label = (text: string, width: number, x: number, y: number, z = 0, small?: string, colour = '#ffffff'): Words => {
    const w = words([{ text, size: 64, colour }, ...(small ? [{ text: small, size: 46, font: 'body' as const, weight: 600, colour: '#c9d6ea' }] : [])], width, { px: 700, glow: 1.5, depthTest: false });
    w.mesh.position.set(x, y, z);
    scene.add(w.mesh);
    return w;
  };

  /* ---- the tree of the great apes ---- */
  const tree = new Wires(6, 60, 5.5);
  scene.add(tree.mesh);
  const tips = { orang: make(kin.orang), gorilla: make(kin.gorilla), chimp: make(kin.chimp), bonobo: make(kin.bonobo), us: make(cast.student), first: make(cast.ape) };
  const names = {
    orang: label('Orang-utans', 1.7, TIPS.orang, TODAY - 0.22, 0.4),
    gorilla: label('Gorillas', 1.7, TIPS.gorilla, TODAY - 0.22, 0.4),
    chimp: label('Chimpanzees', 1.5, TIPS.chimp - 0.1, TODAY - 0.22, 0.4),
    bonobo: label('Bonobos', 1.5, TIPS.bonobo + 0.05, TODAY - 0.22, 0.4),
    us: label('Humans', 1.7, TIPS.us, TODAY - 0.22, 0.4, undefined, '#ffd98a'),
  };
  const parting = label('7 million years ago', 2.4, 1.35, aloft(7) - 0.02, 0.2);
  const family = label('The great apes', 3.4, -1.7, TODAY + 2.35, 0, undefined, '#ffd98a');
  const node = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.1) }));
  scene.add(node);
  const TRUNK = -0.35;
  /** a line of descent: it leaves its parent's line at `from` and reaches x at `to`, in millions of years ago */
  const line = (i: number, x0: number, x1: number, from: number, to: number, grown: number, c: THREE.Color, k: number): void => {
    if (grown <= 0 || k <= 0) return tree.hide(i);
    tree.set(
      i,
      (u, out) => {
        const v = u * grown;
        out.set(mix(x0, x1, smooth(0, 0.75, v)), mix(aloft(from), aloft(to) - (to > 0 ? 0 : 0.36), v), 0);
      },
      c,
      (u) => k * (0.65 + 0.9 * smooth(0.93, 1, u) * (grown < 1 ? 1 : 0)),
    );
  };
  const OURS = new THREE.Color(1, 0.62, 0.2);
  const THEIRS = new THREE.Color(0.28, 0.6, 1);

  /* ---- Lucy and the child ---- */
  const lucy = make(cast.lucy);
  const child = make(cast.child);
  const rule = new Wires(9, 2, 2.6);
  scene.add(rule.mesh);
  const metre = label('1.05 m', 0.62, PLACE.height + 1.02, 1.05);
  const called = [label('Lucy', 0.62, PLACE.height - 0.42, 1.27, 0, 'fully grown'), label('A child of today', 0.62, PLACE.height + 0.42, 1.27, 0, 'in kindergarten')];

  /* ---- heads with their brains ---- */
  const heads = [make(cast.lucy), make(cast.erectus), make(cast.student)];
  const sizes = [450, 900, 1350];
  const skulls = [K.LUCY, K.ERECTUS, K.STUDENT];
  const lit = sizes.map((v, i) => {
    const s = skulls[i];
    const g = brain(s.brain, v, low ? 4 : 7);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { k: { value: 0 }, time: { value: 0 } },
        vertexShader: 'varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = position; vN = normalize(mat3(modelMatrix) * normal); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float k, time; varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vec3 n = normalize(vN); float f = max(0.0, dot(n, normalize(vE))); float l = 0.35 + 0.65 * max(0.0, dot(n, normalize(vec3(-0.45, 0.7, 0.55)))); vec3 c = mix(vec3(0.2, 0.035, 0.015), vec3(0.95, 0.4, 0.2), l * l * l) * (0.3 + 0.8 * f) + vec3(1.0, 0.45, 0.16) * pow(abs(1.0 - f), 3.0) * 0.45; c *= 0.92 + 0.08 * sin(time * 2.0 + vP.z * 60.0); gl_FragColor = vec4(c, k); }',
        transparent: true,
        depthTest: true,
      }),
    );
    // drawn after the head, through it
    m.renderOrder = 5;
    m.position.set(0, s.crown + 0.002, -s.back);
    m.onBeforeRender = (r) => r.clearDepth();
    heads[i].head.add(m);
    return m;
  });
  const amounts = [label('about 450 cm³', 0.36, 0, 0, 0, 'Lucy'), label('about 900 cm³', 0.36, 0, 0, 0, 'Homo erectus'), label('about 1350 cm³', 0.36, 0, 0, 0, 'You')];

  /* ---- natural selection ---- */
  const ROWS = 13;
  const MANY = 15;
  const { trait, parent } = descend(ROWS, MANY, 41);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, low ? 12 : 20, low ? 8 : 14), new THREE.MeshLambertMaterial(), ROWS * MANY);
  dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dots.frustumCulled = false;
  scene.add(dots);
  const links = new Wires((ROWS - 1) * MANY, 9, 2.2);
  scene.add(links.mesh);
  const spot = (g: number, i: number, out: THREE.Vector3): THREE.Vector3 => out.set(PLACE.select + (i - (MANY - 1) / 2) * 0.44, 0.55 + g * 0.34, 0);
  const shade = (x: number, c: THREE.Color): THREE.Color => c.copy(COOL).lerp(WARM, smooth(0.05, 0.95, x));
  const key1 = label('Each dot is one of them. Its colour stands for a difference.', 5.4, PLACE.select, 0.12);
  const key2 = label('Natural selection', 3.6, PLACE.select, 5.25, 0, undefined, '#ffd98a');

  /* ---- four kinds of humans ---- */
  const four = [make(cast.villager), make(cast.neander), make(cast.denisovan), make(cast.flores)];
  const FOUR: [number, string, string][] = [[-1.95, 'Homo sapiens', 'our own kind'], [-0.65, 'Neanderthals', 'Europe and western Asia'], [0.65, 'Denisovans', 'Asia'], [1.95, 'Homo floresiensis', 'the island of Flores']];
  const plates = FOUR.map(([x, a, b]) => label(a, 1.24, PLACE.four + x, 1.93, 0, b));

  const c = new THREE.Color();
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const flat = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const glow = new THREE.Color(0.02, 0.03, 0.05);
  const pool = (i: number, x: number, z: number, r: number, k: number): void => void pools[i].set(x, z, r, k);

  return {
    scene,
    glow,
    near: 0.05,
    far: 400,
    warm: at.tree.apes + 1.5,
    act(t) {
      for (const f of people) f.object.visible = false;
      pools.forEach((_, i) => pool(i, 0, 0, 1, 0));

      /* the tree */
      const T = at.tree;
      const treeOn = t > T.from - 1 && t < T.to;
      tree.mesh.visible = node.visible = treeOn;
      for (const w of [...Object.values(names), parting, family]) w.show(0);
      if (treeOn) {
        const more = smooth(T.apes - 0.4, T.apes + 2.4, t);
        const up = smooth(T.from + 0.2, T.split, t);
        const chimps = smooth(T.split + 0.2, T.chimps + 1.2, t);
        const us = smooth(T.us - 0.5, T.us + 1.4, t);
        line(0, TRUNK, TRUNK, mix(9, 16, more), 7, up, c.copy(THEIRS).lerp(OURS, 0.35), 1);
        // the line of the chimpanzees, which parts once more near its end
        line(1, TRUNK, TIPS.chimp, 7, 0, chimps, THEIRS, 1);
        const twig = smooth(0.78, 1, chimps);
        const x15 = mix(TRUNK, TIPS.chimp, smooth(0, 0.75, 1 - PARTED.bonobo / 7));
        line(2, x15, TIPS.bonobo, PARTED.bonobo, 0, twig, THEIRS, 1);
        line(3, TRUNK, TIPS.us, 7, 0, us, OURS, 1.35);
        line(4, TRUNK, TIPS.gorilla, PARTED.gorilla, 0, more, THEIRS, 1);
        line(5, TRUNK, TIPS.orang, PARTED.orang, 0, more, THEIRS, 1);
        node.position.set(TRUNK, aloft(7), 0);
        node.visible = up > 0.98;
        // dark fur gets more light than a bright shirt
        const tip = (f: Figure, x: number, k: number, yaw: number, o: FigurePose = {}): void => put(f, k * (f === tips.us ? 0.85 : 1.9), { x, y: TODAY, z: 0, yaw, ...o }, t);
        put(tips.first, 1.8 * swell(T.from, T.from + 0.8, T.us + 1, T.us + 2.5, t), { x: TRUNK - 0.95, y: aloft(7) - 0.55, z: 0, yaw: 0.6, turn: 0.2 * Math.sin(t * 0.7) }, t);
        tip(tips.chimp, TIPS.chimp, smooth(0.94, 1, chimps), 0.35, { turn: 0.25 * Math.sin(t * 0.6) });
        tip(tips.bonobo, TIPS.bonobo, smooth(0.94, 1, twig), 0.1, { turn: -0.2 * Math.sin(t * 0.5 + 1) });
        tip(tips.us, TIPS.us, smooth(0.9, 1, us), -0.35, { turn: 0.15 * Math.sin(t * 0.45 + 2) });
        tip(tips.gorilla, TIPS.gorilla, smooth(0.9, 1, more), 0.35, { turn: 0.2 * Math.sin(t * 0.4 + 3) });
        tip(tips.orang, TIPS.orang, smooth(0.9, 1, more), 0.45, { turn: 0.2 * Math.sin(t * 0.5 + 4) });
        names.chimp.show(smooth(0.97, 1, chimps));
        names.bonobo.show(smooth(0.97, 1, twig));
        names.us.show(smooth(0.95, 1, us));
        names.gorilla.show(smooth(0.95, 1, more));
        names.orang.show(smooth(0.95, 1, more));
        parting.show(smooth(T.split - 0.2, T.split + 0.8, t));
        family.show(smooth(T.apes + 2.2, T.apes + 3.4, t));
      }

      /* Lucy and the child, and the two brains */
      const H = at.height;
      const tall = t > H.from - 1 && t < H.to;
      rule.mesh.visible = tall;
      metre.show(0);
      called.forEach((w) => w.show(0));
      if (tall) {
        pool(0, PLACE.height, 0, 1.6, 1);
        const k = smooth(H.from, H.from + 0.8, t);
        put(lucy, k * 1.7, { x: PLACE.height - 0.42, z: 0, yaw: 0.22, turn: 0.35 * smooth(H.line, H.line + 1.5, t) }, t, 1.05 / lucy.height);
        put(child, 0.85 * smooth(H.line - 1.4, H.line - 0.5, t), { x: PLACE.height + 0.42, z: 0, yaw: -0.22, turn: -0.35 * smooth(H.line, H.line + 1.5, t), nod: -0.03 }, t, 1.05 / child.height);
        const g = smooth(H.line, H.line + 1.2, t);
        c.setRGB(1, 0.72, 0.3);
        rule.set(0, (u, out) => out.set(PLACE.height + mix(-0.85, 0.85, u * g), 1.05, 0.12), c, () => (g > 0 ? 0.9 : 0));
        rule.set(1, (u, out) => out.set(PLACE.height + 0.85, 1.05 * u, 0.12), c, () => 0.8 * g);
        for (let i = 0; i < 6; i++) rule.set(2 + i, (u, out) => out.set(PLACE.height + 0.85 - 0.05 * u, i * 0.2, 0.12), c, () => 0.8 * g);
        rule.hide(8);
        metre.show(g);
        called[0].show(k);
        called[1].show(smooth(H.line - 1, H.line - 0.2, t));
      }

      /* the brains */
      const B = at.brains;
      const D = at.third;
      const two = t > D.from - 0.5 && t < D.to;
      const three = t > B.from - 0.5 && t < B.to;
      amounts.forEach((w) => w.show(0));
      if (two || three) {
        const xs = two ? [-0.19, 0, 0.19] : [-0.36, 0, 0.36];
        heads.forEach((f, i) => {
          const from = two ? [D.from, Infinity, D.from][i] : [B.from, B.from, B.from][i];
          const show = two ? smooth(D.from + 0.3, D.from + 1.2, t) : smooth([B.lucy, B.erectus, B.us][i] - 0.2, [B.lucy, B.erectus, B.us][i] + 0.9, t);
          const k = smooth(from, from + 0.8, t);
          put(f, k * mix(1, 0.34, show) * (i < 2 ? 1.7 : 0.8), { x: PLACE.brains + xs[i], y: 1.5 - f.j.rest[4].y, z: 0, yaw: -Math.PI / 2 + 0.12, blink: show > 0.4 ? 1 : 0, left: [0, 0.1, 0.1], right: [0, 0.1, 0.1] }, t);
          const u = (lit[i].material as THREE.ShaderMaterial).uniforms;
          u.k.value = show * k;
          u.time.value = t;
          lit[i].visible = show * k > 0.004;
          if (three) {
            amounts[i].mesh.position.set(PLACE.brains + xs[i], 1.775, 0);
            amounts[i].show(show);
          }
        });
        if (two) {
          called[0].show(0);
          amounts[0].mesh.position.set(PLACE.brains + xs[0], 1.8, 0);
          amounts[2].mesh.position.set(PLACE.brains + xs[2], 1.8, 0);
        }
      }

      /* from one generation to the next */
      const S = at.select;
      const sel = t > S.from - 0.5 && t < S.to;
      dots.visible = links.mesh.visible = sel;
      key1.show(0);
      key2.show(0);
      if (sel) {
        const row = mix(0, ROWS - 1, Math.min(1, Math.max(0, (t - S.grow) / (S.name + 0.6 - S.grow))));
        for (let g = 0; g < ROWS; g++) {
          const there = g ? smooth(g - 0.75, g, row) : smooth(S.from, S.from + 1, t);
          for (let i = 0; i < MANY; i++) {
            const id = g * MANY + i;
            const heirs = g < ROWS - 1 && !parent[g + 1].includes(i);
            // a line that ends grows pale once the next generation is there
            const pale = heirs ? 1 - 0.72 * smooth(g + 0.6, g + 1.2, row) : 1;
            spot(g, i, p);
            const s = there * (heirs ? mix(0.72, 1, pale) : 1);
            dots.setMatrixAt(id, m4.compose(p, flat, size.setScalar(Math.max(1e-4, s))));
            dots.setColorAt(id, shade(trait[g][i], c).multiplyScalar(pale * 1.4));
            if (g) {
              const l = (g - 1) * MANY + i;
              if (there <= 0) links.hide(l);
              else {
                spot(g - 1, parent[g][i], q);
                links.set(l, (u, out) => out.set(mix(q.x, p.x, smooth(0, 1, u * there)), mix(q.y, p.y, u * there), -0.02), c, () => 0.4);
              }
            }
          }
        }
        dots.instanceMatrix.needsUpdate = true;
        if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
        key1.show(swell(S.from + 0.5, S.from + 1.5, S.to - 0.8, S.to, t));
        key2.show(smooth(S.name, S.name + 0.8, t));
      }

      /* four kinds of humans */
      const F = at.four;
      const A = at.alone;
      const early = t > F.from - 0.5 && t < F.to;
      const late = t > A.from - 0.5 && t < A.to;
      plates.forEach((w) => w.show(0));
      if (early || late) {
        const [x0, k0] = [PLACE.four, mix(0.2, 1, late ? 1 : smooth(F.from, F.from + 1, t))];
        four.forEach((f, i) => {
          const on = early ? [F.from, F.neander, F.denisovan, F.flores][i] : 0;
          const light = early ? smooth(on - 0.2, on + 0.9, t) : i ? 1 - smooth(A.out[[0, 1, 2, 0][i]], A.out[[0, 1, 2, 0][i]] + 1.3, t) : 1;
          const x = x0 + FOUR[i][0];
          put(f, light * k0 * [1.5, 1, 1.5, 1.4][i], { x, z: 0, yaw: [0.3, 0.12, -0.12, -0.3][i], turn: late && !i ? 0.6 * smooth(A.out[2], A.out[2] + 2, t) - 0.5 * smooth(A.last, A.last + 1.6, t) : 0.18 * Math.sin(t * 0.5 + i * 2), left: i === 0 ? [0.03, 0.12, 0.2] : undefined }, t, i === 3 ? 1.06 / f.height : 1);
          pool(i, x, 0, 0.75, 0.9 * light);
          plates[i].show(early ? light : light * (i ? 1 : 1 - 0.0 * t));
        });
      }
    },
  };
}
