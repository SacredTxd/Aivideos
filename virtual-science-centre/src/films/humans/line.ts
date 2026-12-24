// The line of mothers: a student of today holds her mother's hand, she holds hers, and so on, back to an ape of the forest.
// With one metre for each and about 25 years between a mother and her daughter, seven million years are 280 000 mothers and
// 280 km. The set shows 64 of them, evenly spread over the whole time, so that neighbours are alike and the ends are not.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth } from '../../core/math';
import { blend } from '../dinosaurs/sky';
import { chance, mix, type FilmSet } from '../kit/cutting';
import { words, type Words } from '../kit/words';
import type { FilmCtx } from '../types';
import { figure, joints, model, still, type Figure, type FigurePose, type Kind } from './figure';
import { mothers, MOTHER, STUDENT } from './kinds';
import type { Cast } from './people';
import { AIR, level, makeSavanna } from './savanna';

export const YEARS = 7e6;
export const GENERATION = 25;
/** how many mothers there are in the line, and how long it is in kilometres with one metre for each */
export const MOTHERS = YEARS / GENERATION;
export const LENGTH_KM = MOTHERS / 1000;

const MANY = 64;
const HALF = MANY / 2;
export const START = -HALF;
export const END = HALF - 1;
/** how far back in time the place x of the line stands, 0 today to 1 */
export const back = (x: number): number => (x - START) / (END - START);

/** arms out to both sides, a hand in each neighbour's */
function holding(k: Kind, o: { left?: boolean; right?: boolean; t?: number } = {}): FigurePose {
  const j = joints(k);
  const sh = j.hipY + k.torso * 0.87;
  const x = 0.5 - 0.055 * (k.hand / 0.18);
  const long = (k.upper + k.fore) * 0.95;
  const y = sh - Math.sqrt(Math.max(0.02, long * long - (x - k.shoulder) ** 2)) - k.stoop * 0.07;
  const at = (s: number): NonNullable<FigurePose['left']> => ({ at: { x: s * x, y, z: s * 0.02 + 0.03 + k.stoop * 0.1 }, elbow: { x: s * 0.3, y: -0.4, z: -1 }, fingers: { x: s * 0.42, y: -0.9, z: 0 }, palm: { x: 0, y: 0, z: -s } });
  return { left: o.left === false ? undefined : at(1), right: o.right === false ? undefined : at(-1) };
}

/** a body of a few simple forms, for those far away and for the shadows */
function crude(k: Kind): THREE.BufferGeometry {
  const j = joints(k);
  const list: THREE.BufferGeometry[] = [];
  const furry = k.hairy > 0.4;
  // the fine figures catch the light with every hair: these are painted a little brighter instead
  const body = new THREE.Color(k.cloth ? k.cloth.top : furry ? k.hair : k.skin).multiplyScalar(k.cloth ? 1 : 1.9);
  const legs = new THREE.Color(k.cloth?.kind === 'today' ? k.cloth.low : furry ? k.hair : k.skin).multiplyScalar(furry ? 1.8 : 1.2);
  const arms = new THREE.Color(furry ? k.hair : k.skin).multiplyScalar(furry ? 1.8 : 1.2);
  const face = new THREE.Color(k.bare).multiplyScalar(1.15);
  const add = (g: THREE.BufferGeometry, c: THREE.Color): void => {
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3));
    list.push(g.index ? g.toNonIndexed() : g);
  };
  const bar = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, c: THREE.Color): void => {
    const d = b.clone().sub(a);
    add(new THREE.CylinderGeometry(r0, r1, d.length(), 7, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c);
  };
  const v = (x: number, y: number, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const ball = (x: number, y: number, z: number, a: number, b: number, c: number, tone: THREE.Color): void => add(new THREE.SphereGeometry(1, 10, 7).scale(a, b, c).translate(x, y, z), tone);
  const lean = k.stoop * 0.16;
  const top = j.hipY + k.torso;
  ball(0, j.hipY + k.torso * 0.66, lean * 0.6, k.ribs * 1.12, k.torso * 0.42, k.deep * 1.1, body);
  ball(0, j.hipY + k.torso * 0.16, lean * 0.1, k.hip + 0.075 * k.bulk, k.torso * 0.33, k.belly * 1.15, body);
  bar(v(-k.shoulder, top - k.torso * 0.12, lean), v(k.shoulder, top - k.torso * 0.12, lean), 0.05 * k.bulk, 0.05 * k.bulk, body);
  const head = j.rest[4].y - k.stoop * 0.03;
  bar(v(0, top - 0.04, lean), v(0, head + 0.02, lean * 1.3), 0.05 * k.bulk, 0.045 * k.bulk, arms);
  ball(0, head + k.crown * 0.8, lean * 1.5, k.brain[0] * 1.1, k.brain[1] * 1.25, k.brain[2] * 1.05, new THREE.Color(k.hair).multiplyScalar(1.4));
  ball(0, head + k.crown * 0.2, lean * 1.5 + 0.045, 0.055 * k.face, 0.075 * k.face, 0.06 + 0.05 * k.snout, face);
  if (k.cloth?.kind === 'tunic') bar(v(0, j.hipY + 0.05), v(0, j.hipY - k.thigh * 0.62), k.hip + 0.07, k.hip + 0.1, body);
  for (const s of [1, -1]) {
    const knee = v(s * k.hip, j.hipY - k.thigh, k.stoop * 0.07);
    bar(v(s * k.hip, j.hipY + 0.02), knee, 0.075 * k.bulk, 0.05 * k.bulk, legs);
    bar(knee, v(s * k.hip, 0.03), 0.05 * k.bulk, 0.032 * k.bulk, legs);
    ball(s * k.hip, 0.03, 0.06, 0.036, 0.03, k.foot * 0.45, legs);
    const [sh, hand] = [v(s * k.shoulder, top - k.torso * 0.13, lean), v(s * 0.5, j.hipY * 0.92, 0.03)];
    const elbow = sh.clone().lerp(hand, 0.52).add(v(s * 0.015, -0.03, -0.03));
    bar(sh, elbow, 0.046 * k.bulk, 0.036 * k.bulk, k.cloth?.kind === 'today' ? body : arms);
    bar(elbow, hand, 0.036 * k.bulk, 0.03 * k.bulk, arms);
  }
  const g = mergeGeometries(list)!;
  list.forEach((x) => x.dispose());
  return g;
}

export interface LineTimes {
  from: number;
  /** the camera goes up */
  rise: number;
  /** the ape at the far end */
  end: [number, number];
  /** along the line: from, to */
  fly: [number, number];
}

export function makeLine(ctx: FilmCtx, cast: Cast, at: LineTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const calm = ctx.reducedMotion;
  const land = makeSavanna(ctx, { strip: true, open: Array.from({ length: 16 }, (_, i) => [i * 6 - 45, 4, 9] as [number, number, number]) });
  const { scene } = land;

  /* ---- the first three and the last, as figures that breathe ---- */
  const grandma: Kind = { ...MOTHER, hair: 0x9a958e, locks: 0.07, cloth: { kind: 'today', top: 0x5b6fa8, low: 0x3f4038 } };
  const grip = { left: { curl: 0.55 }, right: { curl: 0.55 } };
  const fine = low ? 0.5 : 0.64;
  const near: { f: Figure; x: number; k: Kind }[] = [
    { f: figure(model(STUDENT, fine, grip)), x: START, k: STUDENT },
    { f: figure(model(MOTHER, fine, grip)), x: START + 1, k: MOTHER },
    { f: figure(model(grandma, fine, grip)), x: START + 2, k: grandma },
    { f: figure(cast.ape), x: END, k: cast.ape.kind },
  ];
  for (const n of near) {
    n.f.object.traverse((o) => void (o.castShadow = false));
    scene.add(n.f.object);
  }
  // simple bodies throw the shadows of all: they are not seen themselves
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const shades = near.map((n) => {
    const m = new THREE.Mesh(crude(n.k), ghost);
    m.castShadow = true;
    m.position.set(n.x, level(n.x, 0, true), 0);
    scene.add(m);
    return m;
  });

  /* ---- all the others ---- */
  const KINDS = low ? 13 : 20;
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
  skin.onBeforeCompile = (s) => void (s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'));
  const groups: { close: THREE.InstancedMesh; far: THREE.InstancedMesh; shade: THREE.InstancedMesh; x: number }[] = [];
  const m4 = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < KINDS; i++) {
    const mine: number[] = [];
    for (let x = START + 3; x < END; x++) if (Math.min(KINDS - 1, Math.floor(back(x) * KINDS)) === i) mine.push(x);
    if (!mine.length) continue;
    const u = back(mine.reduce((a, b) => a + b, 0) / mine.length);
    const k = mothers(u);
    const m = model(k, low ? 0.34 : 0.42, { seed: i + 3 });
    const f = figure(m);
    f.pose({ ...holding(k), t: i });
    const body = still(f);
    m.skin.dispose();
    m.hair?.dispose();
    const simple = crude(k);
    const make = (g: THREE.BufferGeometry, cast: boolean, stuff: THREE.Material = skin): THREE.InstancedMesh => {
      const mesh = new THREE.InstancedMesh(g, stuff, mine.length);
      mine.forEach((x, n) => {
        // nobody is quite like her mother: a little taller, a little darker
        const s = 1 + 0.035 * (chance(x * 7 + 1) - 0.5);
        mesh.setMatrixAt(n, m4.compose(new THREE.Vector3(x, level(x, 0, true) - 0.01, 0), turn.setFromAxisAngle(Y, 0.1 * (chance(x + 40) - 0.5)), new THREE.Vector3(1, s, 1)));
        mesh.setColorAt(n, new THREE.Color().setScalar(0.86 + 0.28 * chance(x * 3 + 9)));
      });
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      scene.add(mesh);
      return mesh;
    };
    groups.push({ close: make(body, false), far: make(simple, false), shade: make(simple, true, ghost), x: mine.reduce((a, b) => a + b, 0) / mine.length });
  }
  // for the view from above: the line goes on and on
  const post = mergeGeometries([new THREE.CapsuleGeometry(0.17, 0.42, 1, 6).translate(0, 0.78, 0), new THREE.CylinderGeometry(0.15, 0.1, 0.62, 5, 1, true).translate(0, 0.31, 0), new THREE.IcosahedronGeometry(0.1, 0).translate(0, 1.2, 0.02), new THREE.CylinderGeometry(0.03, 0.03, 0.98, 3, 1, true).rotateZ(Math.PI / 2).translate(0, 0.72, 0)].map((g) => (g.index ? g.toNonIndexed() : g)))!;
  const more = new THREE.InstancedMesh(post, new THREE.MeshLambertMaterial({ color: 0x3a281c }), low ? 260 : 620);
  for (let i = 0; i < more.count; i++) more.setMatrixAt(i, m4.makeTranslation(END + 1 + i, level(END + 1 + i, 0, true), 0));
  more.frustumCulled = false;
  scene.add(more);

  /* ---- signs of time above the heads ---- */
  const signs: { w: Words; x: number }[] = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
    const w = words([{ text: n ? `${n} million years ago` : 'Today', size: 84 }], n ? 2.1 : 1.2, { px: n ? 900 : 520, glow: 1.3, shade: 0.62 });
    const x = mix(START, END, n / 7);
    w.mesh.position.set(x, 2.12, 0.1);
    scene.add(w.mesh);
    return { w, x };
  });
  return {
    scene,
    glow: land.glow,
    near: 0.04,
    far: 12000,
    warm: at.fly[0] + 1,
    act(t) {
      const flying = t >= at.fly[0] - 0.5;
      const ending = t >= at.end[0] - 0.5 && t < at.end[1] + 0.3;
      const eye = eyeAt(t, at, _eye);
      const x = flying ? eye.x + 1.5 : ending ? END - 2 : START + 1;
      land.set(blend(AIR.day, AIR.gold, 0.45), t, { dry: 0.9, grass: 0.3, focus: [x, 0], reach: 9, wind: calm ? 0.3 : 0.9 });
      for (const [n, { f, x: px, k }] of near.entries()) {
        f.object.visible = Math.abs(px - eye.x) < 14;
        shades[n].visible = f.object.visible;
        if (!f.object.visible) continue;
        const i = px - START;
        f.pose({ x: px, y: level(px, 0, true), z: 0, t: t + i * 1.7, ...holding(k, { right: px !== START, left: px !== END }), turn: i === 0 ? 0.5 * smooth(at.from + 1, at.from + 2.4, t) : i === 1 ? -0.4 * smooth(at.from + 1.4, at.from + 2.8, t) + 0.8 * smooth(at.from + 3.4, at.from + 4.8, t) : px === END ? 0.2 * Math.sin(t * 0.7) : -0.25, tilt: i === 0 ? 0.05 : 0 });
      }
      for (const g of groups) {
        const d = Math.abs(g.x - eye.x);
        g.close.visible = d < (low ? 6 : 8.5);
        g.far.visible = !g.close.visible;
        g.shade.visible = d < 16;
      }
      more.visible = !flying && !ending && t > at.rise - 1.5;
      for (const s of signs) s.w.show(flying || ending ? 1 - smooth(9, 16, Math.abs(s.x - eye.x)) : 0);
    },
    dispose() {
      land.dispose();
    },
  };
}
const _eye = new THREE.Vector3();
/** where the camera of the line is: used by the set, to draw those near it in full */
export function eyeAt(t: number, at: LineTimes, out: THREE.Vector3): THREE.Vector3 {
  if (t >= at.fly[0] - 0.5) {
    const u = smooth(at.fly[0] - 0.8, at.fly[1] + 1.6, t);
    return out.set(mix(START + 0.6, END - 1.6, u), 1.35 - 0.3 * u, 3.3);
  }
  if (t >= at.end[0] - 0.5) return out.set(END - 0.4, 1.05, mix(2.9, 2.5, smooth(at.end[0], at.end[1], t)));
  const s = smooth(at.from + 2, at.rise, t);
  const up = smooth(at.rise - 0.4, at.end[0] - 6, t);
  return out.set(mix(START + 0.45, START - 1.4, up) + 0.75 * s * (1 - up), mix(1.32, 3.1, up), mix(1.7, 2.3, s) + 0.9 * up);
}
