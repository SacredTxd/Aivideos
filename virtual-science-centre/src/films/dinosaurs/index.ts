// "The last day of the dinosaurs", a documentary for the dome. The cut: a river plain on the last morning; the asteroid; the
// strike; the hour after it; the dark; the clay that tells the story; those that lived on; and a bird, this morning.
// The shots are cut to the lines of the script (script.ts), so they follow when the recording is a little longer or shorter.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import { aim, ease, makeReel, mix, ramp, swell, type FilmSet, type Shot } from '../kit/cutting';
import { onGlobe } from '../kit/globe';
import { lay } from '../kit/script';
import { credits as makeCredits, words } from '../kit/words';
import type { Film, FilmCtx, FilmView, Pose, Reel } from '../types';
import { beast, type Beast, type BeastPose } from './beast';
import { makeMorning, PERCH } from './morning';
import { ground, makePlain, WATER } from './plain';
import { CHICXULUB, LAYER, makeCliff, makeGrains, makeLava, makeToday } from './rocks';
import { SCRIPT } from './script';
import { blend, MOODS, type Mood } from './sky';
import { makeSpace, makeStrike, over, STRIKE_UP } from './space';
import * as cast from './species';
import { makeChain, makeWall, makeWave } from './stages';
import { VOICE } from './voice.data';

const T = lay(SCRIPT, VOICE);
/** when a subtitle of a line begins */
const part = (id: string, i: number): number => T.at(id) + (VOICE[id]?.starts[i] ?? 0);
const TITLE = T.end('a5') + 2;
const HIT = T.end('c1') + 1.1;
/** the cuts, most of them just before a line begins or just after one has ended */
const CUT = {
  leaves: T.at('a2') - 0.5,
  herd: T.at('a3') - 0.6,
  horns: T.at('a4') - 0.7,
  hunter: T.at('a5') - 0.7,
  title: T.end('a5') + 1.3,
  space: T.end('a6') + 1.5,
  ahead: T.at('b2') - 0.6,
  strike: T.end('b2') + 0.9,
  crater: T.at('c2') - 0.5,
  plume: T.at('c3') - 0.5,
  north: T.at('d1') - 1,
  quake: part('d1', 1) - 0.3,
  wave: T.end('d1') + 0.9,
  beads: T.end('d2') + 1.2,
  fires: T.at('d4') - 0.5,
  pall: T.end('d4') + 1.4,
  dark: T.end('e2') + 0.7,
  bare: T.at('e4') - 0.4,
  chain: T.end('e4') + 0.6,
  wall: T.end('e5') + 0.9,
  rocks: T.end('e6') + 1.4,
  grains: T.end('f3') + 0.4,
  today: T.end('f4') + 0.5,
  lava: T.end('f5') + 0.7,
  burrow: T.end('f6') + 1.4,
  bank: T.at('g3') - 0.5,
  ferns: T.end('g3') + 0.6,
  forest: part('g4', 1) - 0.4,
  bird: T.end('g4') + 1.4,
  flock: T.at('h2') - 0.4,
  crow: T.end('h2') + 0.5,
};
/** the rooster crows before the last line, and once more after it */
const CROW = [T.at('h3') - 1.9 + 0.1, T.last + 0.9];
const CREDITS = T.last + 4.6;
const SECONDS = Math.ceil(CREDITS + 13);

/** the way the audience looks when they have just sat down: a little above the way the film faces in the dome */
const LIFT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.17);
/** Point the camera at something; in the dome a little below it, so that it stands before the eyes of those who sit. */
function look(out: Pose, view: FilmView, from: THREE.Vector3Like, at: THREE.Vector3Like, fov: number, up?: THREE.Vector3): void {
  aim(out, from, at, fov, up);
  if (view === 'dome') out.quaternion.multiply(LIFT);
}

/** what light and air the plain has at a moment */
function moodAt(t: number): Mood {
  if (t < CUT.quake - 2) return blend(MOODS.dawn, MOODS.morning, smooth(CUT.hunter, CUT.title + 6, t));
  if (t < CUT.wave + 1) return MOODS.quake;
  if (t < CUT.pall + 1) return blend(MOODS.quake, MOODS.ember, 0.55 + 0.45 * smooth(CUT.beads, CUT.beads + 4, t));
  if (t < CUT.chain + 1) return blend(blend(MOODS.ember, MOODS.dark, 0.72), MOODS.dark, smooth(CUT.dark, CUT.dark + 2.2, t));
  if (t < CUT.ferns - 0.5) return MOODS.grey;
  if (t < CUT.forest) return blend(MOODS.grey, { ...MOODS.spring, dead: 1 }, 0.35 + 0.65 * smooth(CUT.ferns, CUT.forest, t));
  return MOODS.spring;
}

/** crumbs of earth on a smooth shape */
function rough(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 0.006 * (Math.sin(x * 61 + z * 23) * Math.sin(y * 57 + x * 19) + Math.sin(z * 83 + y * 41) * Math.sin(x * 101)) + 0.009 * Math.sin(x * 17 + 1) * Math.sin(z * 21 + y * 13);
    p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** metres walked by an animal that comes to a stop at `stop`, counted back from there: it slows down over the last seconds */
const back = (t: number, stop: number, speed: number): number => {
  const x = Math.max(0, stop - t);
  return speed * (x < 1.6 ? (x * x) / 3.2 : x - 0.8);
};
const pace = (t: number, stop: number): number => smooth(0, 1.4, stop - t);

function open(ctx: FilmCtx): Reel {
  const low = ctx.quality.name === 'low';
  const fine = low ? 0.55 : 0.8;
  const calm = ctx.reducedMotion;

  /* ---- the cast ---- */
  const rexModel = cast.tyrannosaurus(fine);
  const triModel = cast.triceratops(fine * 0.85);
  const edmoModel = cast.edmontosaurus(low ? 0.4 : 0.55);
  const ankyModel = cast.ankylosaurus(low ? 0.5 : 0.7);
  const mammalModel = cast.mammal(0.7);
  const crocModel = cast.crocodile(0.7);
  const plain = makePlain(ctx);
  const rex = beast(rexModel);
  const horned = [beast(triModel), beast(triModel)];
  const herd = Array.from({ length: low ? 4 : 6 }, () => beast(edmoModel));
  const anky = beast(ankyModel);
  const croc = beast(crocModel);
  const flyers = [0, 1, 2].map(() => cast.pterosaur());
  const turtle = new THREE.Mesh(cast.turtle(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  turtle.castShadow = true;
  // the small mammals are modelled ten times life size
  const furry = [0, 1, 2].map(() => {
    const b = beast(mammalModel);
    const g = new THREE.Group();
    g.scale.setScalar(0.1);
    g.add(b.mesh);
    plain.scene.add(g);
    return { b, g };
  });
  plain.scene.add(rex.mesh, anky.mesh, croc.mesh, turtle, ...horned.map((b) => b.mesh), ...herd.map((b) => b.mesh), ...flyers);
  plain.dry.push(rex.mesh, anky.mesh, turtle, ...horned.map((b) => b.mesh), ...furry.map((f) => f.g));
  /** stand an animal on the ground of the plain, or leave it out */
  const stand = (b: Beast, on: boolean, p?: Omit<BeastPose, 't'>, t = 0): void => {
    b.mesh.visible = on;
    if (on && p) b.pose({ y: ground(p.x, p.z), t, ...p });
  };
  // the burrow of the small mammal, in the near bank
  const HOLE = new THREE.Vector3(0.75, 0, 4.9);
  HOLE.y = ground(HOLE.x, HOLE.z);
  const burrow = new THREE.Group();
  const earth = new THREE.MeshStandardMaterial({ color: 0x6b5c4a, roughness: 1 });
  const mouth = new THREE.Mesh(rough(new THREE.TorusGeometry(0.085, 0.045, 18, 48)), earth);
  mouth.scale.set(1.1, 0.95, 1.4);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: 0x050403 }));
  inside.position.z = -0.012;
  const heap = new THREE.Mesh(rough(new THREE.SphereGeometry(0.3, 64, 36).scale(1.35, 0.5, 1.0)), earth);
  heap.position.set(0, -0.055, -0.235);
  burrow.add(mouth, inside, heap);
  burrow.position.copy(HOLE).add(new THREE.Vector3(0, 0.055, 0));
  burrow.traverse((o) => (o.castShadow = o.receiveShadow = true));
  plain.scene.add(burrow);

  /* ---- title and credits ---- */
  const title = words([{ text: 'The last day', size: 150 }, { text: 'of the dinosaurs', size: 150, gap: -34 }], 900, { px: 1500, glow: 2.1, shade: 0.24, depthTest: false });
  (title.mesh.material as THREE.MeshBasicMaterial).fog = false;
  title.mesh.position.set(0, 335, -1100);
  plain.scene.add(title.mesh);

  const HERD = [[-11, 0], [-3.5, 1.1], [3.5, -0.4], [11, 1.8], [18, 0.6], [26, 2.6]];
  const plainSet: FilmSet = {
    scene: plain.scene,
    glow: plain.glow,
    near: 0.08,
    far: 12000,
    warm: CUT.beads + 3,
    act(t, view) {
      const m = moodAt(t);
      const morning = t < CUT.space + 1;
      const quake = t > CUT.north && t < CUT.wave + 1;
      const fire = t > CUT.wave + 1 && t < CUT.pall + 1;
      const dark = t > CUT.pall + 1 && t < CUT.chain + 1;
      const after = t > CUT.burrow - 1 && t < CUT.bird + 1;
      const forest = after && t >= CUT.forest;
      const shiver = quake ? 0.05 * smooth(CUT.quake + 0.2, CUT.quake + 1.4, t) * (calm ? 0.3 : 1) : 0;

      const focus: [number, number] = morning ? (t < CUT.herd ? [-3, -4] : t < CUT.horns ? [4, -40] : t < CUT.hunter ? [8, -4] : t < CUT.title ? [-20, -2] : [0, -22]) : quake || fire ? [2, -14] : dark ? [4, -3] : t < CUT.bank ? [0, 4] : t < CUT.ferns ? [-3, -8] : [0, -2];
      const grow = after && !forest ? smooth(CUT.ferns - 1, CUT.forest - 0.3, t) : 1;
      plain.set(m, t, {
        focus,
        quake: quake ? smooth(CUT.quake + 0.2, CUT.quake + 1.6, t) : 0,
        beads: fire ? smooth(CUT.beads + 0.2, CUT.beads + 2.4, t) : 0,
        fire: fire ? 0.12 + 0.88 * smooth(CUT.fires - 1.5, CUT.fires + 2, t) : 0,
        flakes: dark ? 1 : fire ? 0.12 : 0,
        ferns: after && !forest ? 0.1 + 0.9 * grow : 1,
        herbs: after && !forest ? 0.92 * (1 - smooth(CUT.ferns - 1.2, CUT.ferns + 0.6, t)) : dark ? mix(0.35, 1, smooth(CUT.dark - 1, CUT.bare + 4.5, t)) : undefined,
        grow: after && !forest ? 0.42 + 0.58 * grow : 1,
        wind: fire ? 2 : quake ? 1.6 : 1,
      });

      // ---- the herd comes down from the forest to the water, and drinks
      const shade = focus[1] < -20;
      herd.forEach((b, i) => {
        b.mesh.castShadow = shade;
        const [x, dz] = HERD[i];
        const edge = -25 + 9 * Math.sin(x * 0.016 + 0.35) - 13.4;
        const stop = T.at('a3') + 3 + i * 0.55 + (i % 2) * 0.9;
        const far = back(t, stop, 1.35);
        const drink = smooth(stop + 0.4, stop + 2.2, t) * (i % 3 === 1 ? 0 : 1) * (t < CUT.space ? 1 : 0);
        const up = i % 3 === 1 ? 0.25 * smooth(T.at('a5'), T.at('a5') + 1, t) : 0;
        if (morning) stand(b, true, { x: x + far * 0.12 * (i - 2.5) * 0.3, z: edge - dz - 1.2 - far, yaw: -0.05 * (i - 2.5) + 0.1, gone: -far, walk: pace(t, stop), neck: -0.95 * drink + up, nod: 0.25 * drink, jaw: 0, pitch: -0.13 * drink, turn: (i % 3 === 1 ? -0.5 : 0) * smooth(T.at('a5'), T.at('a5') + 1.2, t) }, t);
        else if (quake) stand(b, true, { x, z: edge - dz - 1.6, yaw: 0.35 * (i % 2 ? 1 : -1), gone: 0, neck: 0.32, turn: 0.55 * Math.sin(t * 1.5 + i * 2), shake: shiver, crouch: 0.12 * smooth(CUT.quake, CUT.quake + 1.5, t) }, t);
        else if (fire) {
          // they run along the far bank, before the flames
          const run = (t - CUT.beads) * 4.4 - 62 + i * 9.5;
          stand(b, true, { x: run, z: -25 + 9 * Math.sin(run * 0.016 + 0.35) - 17.5 - (i % 3) * 2.2, yaw: Math.PI / 2, gone: run, walk: 1.25, neck: 0.15 }, t);
        } else stand(b, false);
      });
      // ---- Triceratops, on the near bank
      const chew = 0.09 * Math.max(0, Math.sin(t * 5.2));
      if (morning || quake) {
        const lift = quake ? smooth(CUT.quake, CUT.quake + 0.8, t) : swell(T.at('a5') - 0.4, T.at('a5') + 0.6, CUT.title + 4, CUT.title + 6, t);
        stand(horned[0], true, { x: 9.2, z: -1.6, yaw: -1.95, gone: 0, neck: mix(-0.42, 0.12, lift), turn: mix(0.12 * Math.sin(t * 0.7), 0.5, lift), jaw: chew * (1 - lift), shake: shiver }, t);
        stand(horned[1], true, { x: 17.5, z: -6.5, yaw: 2.5, gone: 0, neck: mix(-0.3, 0.1, lift), turn: 0.2 * Math.sin(t * 0.5 + 2), jaw: chew, shake: shiver }, t + 3);
      } else if (fire) {
        stand(horned[0], true, { x: 7.6, z: -4, yaw: 2.9, gone: 0, neck: 0.16, turn: 0.5 * Math.sin(t * 0.9), tail: 2 }, t);
        stand(horned[1], true, { x: 13.5, z: -6.5, yaw: -2.7, gone: 0, neck: 0.1, turn: 0.4 * Math.sin(t * 1.1 + 1), tail: 2 }, t + 3);
      } else if (dark) {
        const w = (t - CUT.dark) * 0.62;
        stand(horned[0], true, { x: 11.5 - w, z: -3.2 + w * 0.05, yaw: -1.52, gone: w, walk: 0.85, neck: -0.34, tail: 0.3 }, t);
        stand(horned[1], false);
      } else horned.forEach((b) => stand(b, false));
      // on the flat screen, what is not in the shot is not drawn
      if (view === 'flat' && ((t > CUT.leaves && t < CUT.horns) || (t > CUT.hunter && t < CUT.title))) horned.forEach((b) => (b.mesh.visible = false));
      if (view === 'flat' && t > CUT.leaves && t < CUT.herd) herd.forEach((b, i) => (b.mesh.visible = i < 3));
      // ---- Tyrannosaurus rex steps out of the trees
      const here = CUT.title + 0.4;
      if (morning && t > CUT.horns) {
        const far = back(t, here, 2.1);
        const roar = swell(here + 0.2, here + 0.9, here + 2.2, here + 3, t);
        stand(rex, true, { x: -16.5 - far * 0.98, z: 0.2 - far * 0.17, yaw: 1.4, gone: -far, walk: pace(t, here), neck: -0.06 + 0.2 * roar, turn: 0.45 * smooth(CUT.hunter + 2.2, CUT.hunter + 4, t) - 0.3 * smooth(here, here + 2, t), jaw: 0.05 + 0.5 * roar }, t);
      } else if (fire) {
        const roar = swell(CUT.beads + 2.6, CUT.beads + 3.4, CUT.beads + 5.4, CUT.beads + 6.4, t);
        stand(rex, true, { x: -9.5, z: -5.5, yaw: 2.1, gone: 0, neck: 0.12 + 0.3 * roar, turn: 0.35 * Math.sin(t * 0.6), jaw: 0.08 + 0.55 * roar, tail: 1.8 }, t);
      } else stand(rex, false);
      stand(anky, t < CUT.horns, { x: -14.5 + t * 0.5, z: -2.6 + t * 0.03, yaw: 1.5, gone: t * 0.5, walk: 1, neck: -0.15 }, t);
      // ---- flying reptiles over the morning river
      flyers.forEach((f, i) => {
        f.visible = morning;
        if (!f.visible) return;
        const a = t * 0.09 + i * 0.55;
        f.position.set(-60 + Math.sin(a) * (70 + i * 12) + 40, 34 + i * 6 + 3 * Math.sin(t * 0.4 + i), -95 - i * 14 + Math.cos(a) * 34);
        f.rotation.set(-0.05, a + Math.PI / 2, -0.28, 'YXZ');
        // a few beats, and then a glide
        (f.userData.beat as { value: number }).value = 0.15 + Math.sin(t * 4.2 + i * 2) * swell(-0.4, 0.3, 0.9, 1, Math.sin(t * 0.55 + i * 1.7));
      });
      // ---- those who lived on
      const dig = after && t < CUT.bank;
      const shore = after && t >= CUT.bank - 0.5 && t < CUT.ferns + 1;
      burrow.visible = dig || shore;
      furry.forEach(({ b, g }, i) => {
        g.visible = dig ? i === 0 : shore ? i === 0 : forest || (after && i === 0);
        if (!g.visible) return;
        if (dig) {
          // it looks out, comes out, and feeds on a seed
          const out = mix(-0.16, 0.05, smooth(CUT.burrow + 1.4, CUT.burrow + 2.6, t)) + 0.44 * smooth(T.at('g2') + 0.4, T.at('g2') + 2.2, t);
          const eat = smooth(T.at('g2') + 2.6, T.at('g2') + 3.4, t);
          const twitch = Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.7));
          g.position.set(HOLE.x - Math.max(0, out - 0.05) * 0.25, ground(HOLE.x, HOLE.z + out), HOLE.z + out);
          b.pose({ x: 0, z: 0, yaw: -0.35 * smooth(0.05, 0.4, out), gone: out * 10, walk: Math.min(1, 1.2 * swell(T.at('g2') + 0.3, T.at('g2') + 0.7, T.at('g2') + 1.9, T.at('g2') + 2.3, t) + swell(CUT.burrow + 1.3, CUT.burrow + 1.6, CUT.burrow + 2.4, CUT.burrow + 2.7, t)), t: t * 2.4, neck: 0.18 * (1 - eat) - 0.32 * eat + 0.03 * twitch, turn: 0.5 * Math.sin(t * 0.9) * (1 - eat), nod: 0.05 * twitch + eat * 0.12 * Math.sin(t * 13), tail: 1.5 });
          return;
        }
        if (shore) {
          const w = (t - CUT.bank) * 0.55;
          g.position.set(-0.4 - w, ground(-0.4 - w, -7.1), -7.1);
          b.pose({ x: 0, z: 0, yaw: -Math.PI / 2, gone: w * 10, walk: 1, t: t * 2.4, neck: 0.05 });
          return;
        }
        // later kinds grew larger; the largest here is about as big as a sheep
        const size = forest ? [0.36, 0.62, 0.14][i] : 0.1;
        const w = (t - (forest ? CUT.forest : CUT.ferns)) * (forest ? [0.55, 0.42, 0.25][i] : 0.3);
        const [x, z] = forest ? [[-1.6, 3.1], [4.6, 1.4], [0.9, 4.0]][i] : [3.6, 2.9];
        const way = forest ? [1, -1, 1][i] : -1;
        g.scale.setScalar(size);
        const px = x + w * way;
        g.position.set(px, ground(px, z), z);
        b.pose({ x: 0, z: 0, yaw: (way * Math.PI) / 2, gone: w / size, walk: 1, t: t * (forest ? 1.2 : 2.4), neck: -0.08 + 0.1 * Math.sin(t * 0.8 + i) });
      });
      if (!forest) furry[0].g.scale.setScalar(0.1);
      const slide = shore ? (t - CUT.bank) * 0.05 : 0;
      stand(croc, shore, { x: -1.9 - slide, z: -9.7, yaw: -1.75, gone: slide, walk: 0.6, tail: 1.2, neck: 0.05, turn: 0.25 }, t);
      turtle.visible = shore;
      turtle.position.set(-0.75, ground(-0.75, -7.75) - 0.02, -7.75);
      turtle.rotation.set(0, -2.1, 0.0);
      turtle.scale.setScalar(1.15);

      title.show(swell(TITLE, TITLE + 1.5, T.at('a6') - 1.8, T.at('a6') - 0.4, t));
    },
    dispose: () => plain.dispose(),
  };

  const space = makeSpace(ctx, { from: CUT.space, everest: [part('b1', 1), CUT.ahead + 0.2], speed: CUT.ahead, to: CUT.strike });
  const strike = makeStrike(ctx, { from: CUT.strike, hit: HIT, measure: [T.at('c2'), CUT.plume], north: [CUT.north, CUT.quake], pall: [CUT.pall, CUT.dark] });
  const wave = makeWave(ctx, { from: CUT.wave, to: CUT.beads });
  const chain = makeChain(ctx, { eater: triModel, hunter: rexModel }, { from: CUT.chain, out: [part('e5', 1), part('e5', 2), part('e5', 3)], to: CUT.wall });
  const posed = (b: Beast): THREE.Object3D => {
    b.pose({ x: 0, z: 0, yaw: 0, gone: 0.5, walk: 0.6, t: 1 });
    return b.mesh;
  };
  const wall = makeWall(
    ctx,
    { rex: posed(beast(rexModel)), tri: posed(beast(triModel)), edmo: posed(beast(edmoModel)), anky: posed(beast(ankyModel)), mammal: posed(beast(mammalModel)), croc: posed(beast(crocModel)), turtle: new THREE.Mesh(turtle.geometry), ptero: cast.pterosaur() },
    { from: CUT.wall, out: T.at('e6') + 0.3, to: CUT.rocks },
  );
  const cliff = makeCliff(ctx, { from: CUT.rocks, layer: [T.at('f2') + 0.4, part('f2', 1) + 0.2], bones: [part('f2', 1), part('f2', 2) - 0.2], above: [part('f2', 2), T.end('f2') + 0.5], iridium: [T.at('f3') + 0.2, CUT.grains], to: CUT.grains });
  const grains = makeGrains(ctx, { from: CUT.grains, quartz: T.at('f4') + 1.9, to: CUT.today });
  const today = makeToday(ctx, { from: CUT.today, to: CUT.lava });
  const lava = makeLava(ctx, { from: CUT.lava });
  const morning = makeMorning(ctx, cast.junglefowl(low ? 0.7 : 1), { from: CUT.bird, crow: CROW, to: SECONDS });
  const credits = makeCredits(
    [
      { text: 'The last day of the dinosaurs', size: 88 },
      { text: 'A film of the Dome theatre', size: 48, font: 'body', weight: 600 },
      { text: 'Every scene is a model, made by computer.', size: 42, font: 'body', weight: 600, gap: 24 },
      { text: 'Nobody knows the colours of these animals: they are a guess.', size: 42, font: 'body', weight: 600 },
      { text: 'Sizes and speeds are changed in places so that they can be seen.', size: 42, font: 'body', weight: 600 },
      { text: 'Facts: the Natural History Museum in London, the U.S. Geological Survey,', size: 42, font: 'body', weight: 600, gap: 24 },
      { text: 'and studies in Nature Geoscience, PNAS and AGU Advances', size: 42, font: 'body', weight: 600 },
      { text: 'Coastlines: Natural Earth. Narrated by a computer voice.', size: 42, font: 'body', weight: 600, gap: 24 },
    ],
    1180,
    { px: 1660, glow: 1.6, shade: 0.12, depthTest: false },
  );
  (credits.mesh.material as THREE.MeshBasicMaterial).fog = false;
  credits.mesh.position.set(0, 390, -1000);
  credits.mesh.rotation.x = 0.3;
  morning.sky.add(credits.mesh);
  // the picture grows dim behind the credits, all round, so that every line can be read
  const dim = new THREE.Mesh(new THREE.SphereGeometry(600, 16, 10), new THREE.MeshBasicMaterial({ color: 0x05070b, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false }));
  dim.renderOrder = 40;
  credits.mesh.renderOrder = 50;
  morning.sky.add(dim);
  const wake = morning.act;
  morning.act = (t, view) => {
    wake(t, view);
    credits.show(swell(CREDITS, CREDITS + 1.5, SECONDS - 3, SECONDS - 1.2, t));
    dim.material.opacity = 0.76 * smooth(CREDITS - 1.6, CREDITS + 0.6, t);
    dim.visible = dim.material.opacity > 0.002;
  };

  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  /** on the plain: from a place so high above the ground there, at another place so high above the level of the plain */
  const walkTo = (out: Pose, view: FilmView, x: number, up: number, z: number, ax: number, ay: number, az: number, fov: number): void => {
    v.set(x, Math.max(ground(x, z), WATER) + up, z);
    // the dome's audience keeps its eyes level, so that the horizon lies where it should
    look(out, view, v, w.set(ax, view === 'dome' ? mix(ay, v.y, 0.75) : ay, az), fov);
  };
  /** the ground shakes, and the camera with it */
  const rattle = (out: Pose, view: FilmView, t: number, k: number): void => {
    if (calm || view === 'dome') k *= calm ? 0 : 0.25;
    out.position.x += k * 0.05 * Math.sin(t * 43);
    out.position.y += k * 0.06 * Math.sin(t * 51 + 1);
    out.quaternion.multiply(_q.setFromEuler(_e.set(k * 0.006 * Math.sin(t * 47), k * 0.005 * Math.sin(t * 39 + 2), k * 0.004 * Math.sin(t * 29))));
  };

  const shots: Shot[] = [
    { from: 0, to: CUT.leaves, set: plainSet, fade: [3, 0.25], camera: (out, u, _s, view) => walkTo(out, view, mix(-1.5, 0.8, ease(u)), mix(2.3, 1.9, u), mix(8.6, 6.2, u), 2, 2.6, -40, 52) },
    { from: CUT.leaves, to: CUT.herd, set: plainSet, fade: [0.25, 0.25], camera: (out, u, _s, view) => walkTo(out, view, mix(-5.4, -4.4, u), mix(0.75, 1.05, u), mix(5.8, 5.2, u), mix(-10, -9, u), 1.15, -3, 44) },
    { from: CUT.herd, to: CUT.horns, set: plainSet, fade: [0.25, 0.25], camera: (out, u, _s, view) => walkTo(out, view, mix(-6, -2.5, u), mix(1.7, 2.1, u), mix(-9.5, -10.4, u), mix(3, 5, u), 1.5, -42, view === 'dome' ? 50 : mix(36, 31, ease(u))) },
    { from: CUT.horns, to: CUT.hunter, set: plainSet, fade: [0.25, 0.25], camera: (out, u, _s, view) => walkTo(out, view, mix(2.6, 3.4, u), mix(1.05, 1.35, u), mix(4.2, 2.6, u), mix(7.6, 6.9, u), mix(1.2, 1.35, u), -2.4, mix(44, 40, u)) },
    { from: CUT.hunter, to: CUT.title, set: plainSet, fade: [0.25, 0.25], camera: (out, u, _s, view) => walkTo(out, view, mix(-9.6, -8.6, u), mix(1.3, 1.5, u), mix(6.6, 6.2, u), mix(-25.5, -17, ease(u)), mix(2.4, 3.4, ease(u)), mix(-2, 0, u), 46) },
    {
      from: CUT.title,
      to: CUT.space,
      set: plainSet,
      fade: [0.4, 1.2],
      camera: (out, u, _s, view) => {
        // the camera rises above the river, and the title stands in the sky
        const e = ease(u);
        walkTo(out, view, mix(-1, 2, e), mix(3, view === 'dome' ? 7 : 12, e), mix(12, 7, e), mix(-2, 3, e), mix(11, 7, e), -60, mix(56, 60, e));
      },
    },
    { from: CUT.space, to: CUT.ahead, set: space, fade: [1.2, 0.4], camera: (out, u, s, view) => {
      const near = ease(ramp(0, 4.5, s));
      const side = ease(ramp(part('b1', 1) - CUT.space, part('b1', 1) - CUT.space + 2.4, s));
      look(out, view, v.set(mix(-13, 2, near) + side * 2.6, mix(5, 1.2, near), mix(42, 24, near) + side * 2.5), w.set(mix(-1.5, 0.5, near) + side * 5, mix(1, 0.4, near), 0), mix(46, 50, u));
    } },
    { from: CUT.ahead, to: CUT.strike, set: space, fade: [0.4, 1.0], camera: (out, u, _s, view) => {
      const e = ease(u);
      look(out, view, v.set(mix(9, 7, e), mix(6.5, 5.5, e), mix(19, 24, e)), w.set(mix(-5, -7, e), mix(1.2, 2.2, e), -40), mix(48, 44, e));
    } },
    { from: CUT.strike, to: CUT.crater, set: strike, fade: [0.9, 0.7], camera: (out, _u, s, view) => {
      const t = CUT.strike + s;
      const close = ease(ramp(0, HIT - CUT.strike, s));
      const up = ease(ramp(HIT + 1.2, HIT + 7, t));
      look(out, view, over(mix(0.06, 0.02, close), mix(-0.62, -0.48, close) + up * 0.05, mix(0.4, 0.27, close) + up * 0.04, v), over(0.015, 0.04, mix(0.0, 0.035, close) + up * 0.055, w), mix(48, 44, close), STRIKE_UP);
      if (view === 'flat') rattle(out, view, t, 0);
    } },
    { from: CUT.crater, to: CUT.plume, set: strike, camera: (out, u, _s, view) => look(out, view, over(0, mix(-0.045, -0.052, u), mix(0.085, 0.074, ease(u)), v), over(0, -0.0035, 0, w), 42, STRIKE_UP) },
    { from: CUT.plume, to: CUT.north, set: strike, fade: [0.6, 0.7], camera: (out, u, _s, view) => look(out, view, over(mix(0.14, 0.05, u), -0.74, mix(0.1, 0.16, u), v), over(0, 0.1, mix(0.1, 0.17, u), w), 52, STRIKE_UP) },
    { from: CUT.north, to: CUT.quake, set: strike, fade: [0.6, 0.35], camera: (out, u, _s, view) => look(out, view, over(mix(0.12, 0.05, u), mix(0.16, 0.2, u), mix(1.45, 1.25, ease(u)), v), over(0.03, 0.18, -0.35, w), 38) },
    { from: CUT.quake, to: CUT.wave, set: plainSet, fade: [0.35, 0.6], camera: (out, u, s, view) => {
      walkTo(out, view, mix(2.4, 3, u), 1.7, mix(5.4, 5, u), mix(6.5, 5.5, u), 1.4, -14, 54);
      rattle(out, view, CUT.quake + s, smooth(0.2, 1.3, s));
    } },
    { from: CUT.wave, to: CUT.beads, set: wave, fade: [0.6, 0.6], camera: (out, u, _s, view) => look(out, view, v.set(mix(-10, 14, u), mix(34, 52, ease(u)), mix(200, 176, u)), w.set(36, view === 'dome' ? mix(34, 58, ease(u)) : mix(58, 78, ease(u)), -420), 58) },
    { from: CUT.beads, to: CUT.fires, set: plainSet, fade: [0.6, 0.3], camera: (out, u, _s, view) => walkTo(out, view, mix(0.4, -0.6, u), 1.8, mix(9, 7.6, u), mix(-1.5, -2, u), mix(9.5, 12.5, ease(u)), -40, mix(62, 58, u)) },
    { from: CUT.fires, to: CUT.pall, set: plainSet, fade: [0.3, 1.1], camera: (out, u, _s, view) => walkTo(out, view, mix(-4, -1.5, u), mix(2.2, 2.6, u), mix(-8.6, -9.4, u), mix(6, 9, u), 4.2, -58, mix(46, 42, u)) },
    { from: CUT.pall, to: CUT.dark, set: strike, fade: [1.0, 0.8], camera: (out, u, _s, view) => {
      const a = mix(-0.35, 0.75, u);
      look(out, view, v.copy(STRIKE_UP).applyAxisAngle(_y, a).setY(0.42).normalize().multiplyScalar(mix(2.75, 3.15, ease(u))), w.set(0, 0, 0), 42);
    } },
    { from: CUT.dark, to: CUT.bare, set: plainSet, fade: [0.8, 0.4], camera: (out, u, _s, view) => walkTo(out, view, mix(1.4, 1.0, u), 1.7, mix(6.6, 5.9, u), 5.2, 1.6, -5, 48) },
    { from: CUT.bare, to: CUT.chain, set: plainSet, fade: [0.4, 0.8], camera: (out, u, _s, view) => walkTo(out, view, mix(-6.2, -5, u), mix(0.8, 1.7, ease(u)), mix(5.2, 6, u), mix(-12, -9, u), mix(0.7, 3.4, ease(u)), -14, mix(44, 54, u)) },
    { from: CUT.chain, to: CUT.wall, set: chain, fade: [0.5, 0.6], camera: (out, u, _s, view) => look(out, view, v.set(0.4, 3.4, mix(25.5, 23.6, u)), w.set(0.4, 2.15, 0), 42) },
    { from: CUT.wall, to: CUT.rocks, set: wall, fade: [0.2, 0.9], camera: (out, u, _s, view) => look(out, view, v.set(0, 0.15, mix(3.4, 2.3, ease(u))), w.set(0, 0.15, -10), 46) },
    {
      from: CUT.rocks,
      to: CUT.grains,
      set: cliff,
      fade: [1, 0.5],
      camera: (out, _u, s, view) => {
        const t = CUT.rocks + s;
        // from the whole cliff to the layer, down to the bones, up over it, and at last very near
        const near = ease(ramp(T.at('f1') + 1.4, T.at('f2') + 1.6, t));
        const low_ = swell(part('f2', 1) - 0.9, part('f2', 1) + 0.9, part('f2', 2) - 0.5, part('f2', 2) + 0.9, t);
        const high = swell(part('f2', 2) - 0.3, part('f2', 2) + 1, T.at('f3') - 1, T.at('f3') + 0.6, t);
        const tight = ease(ramp(T.at('f3') - 1.1, T.at('f3') + 1.8, t));
        v.set(mix(mix(4.6, -0.35, near), 0.01, tight), mix(mix(1.9, 1.68, near) - 0.3 * low_ + 0.25 * high, LAYER + 0.045, tight), mix(mix(13, 2.7, near) + 0.35 * low_ + 0.3 * high, 0.62, tight));
        look(out, view, v, w.set(mix(mix(-1.5, -0.3, near), 0.01, tight), mix(mix(3.6, LAYER + 0.05, near) - 0.48 * low_ + 0.45 * high, LAYER - 0.01, tight), -0.6), mix(50, 42, near));
      },
    },
    { from: CUT.grains, to: CUT.today, set: grains, fade: [0.5, 0.5], camera: (out, u, _s, view) => look(out, view, v.set(0, 0, mix(8.6, 7.8, u)), w.set(0, -0.25, 0), 42) },
    { from: CUT.today, to: CUT.lava, set: today, fade: [0.7, 0.7], camera: (out, u, _s, view) => {
      const e = ease(Math.min(1, u * 1.35));
      look(out, view, onGlobe(mix(10, 14, e), mix(-62, -86, e), mix(3.4, 1.62, e), v), onGlobe(mix(8, CHICXULUB.lat + 1.2, e), mix(-80, CHICXULUB.lon + 0.6, e), mix(0.3, 1, e), w), mix(40, 24, e));
    } },
    { from: CUT.lava, to: CUT.burrow, set: lava, fade: [0.7, 1.2], camera: (out, u, _s, view) => look(out, view, v.set(mix(-46, 34, u), mix(46, 58, u), mix(92, 40, u)), w.set(mix(10, 30, u), mix(36, 44, u), -300), 52) },
    { from: CUT.burrow, to: CUT.bank, set: plainSet, fade: [1.2, 0.5], camera: (out, u, _s, view) => {
      const e = ease(u);
      walkTo(out, view, mix(0.42, 0.3, e), mix(0.2, 0.17, e), mix(5.75, 5.98, e), mix(0.74, 0.66, e), HOLE.y + mix(0.1, 0.075, e), mix(4.95, 5.25, e), mix(38, 32, e));
    } },
    { from: CUT.bank, to: CUT.ferns, set: plainSet, fade: [0.5, 0.5], camera: (out, u, _s, view) => walkTo(out, view, mix(-0.3, -0.7, u), 0.62, mix(-5.4, -5.7, u), mix(-2.3, -2.7, u), 0.05, -9.2, 42) },
    { from: CUT.ferns, to: CUT.forest, set: plainSet, fade: [0.5, 0.4], camera: (out, u, _s, view) => walkTo(out, view, mix(3.6, 3.0, u), mix(0.55, 1.15, ease(u)), mix(4.6, 4.0, u), mix(0.5, 1.5, u), mix(0.9, 2.4, ease(u)), -16, 52) },
    { from: CUT.forest, to: CUT.bird, set: plainSet, fade: [0.4, 1.3], camera: (out, u, _s, view) => walkTo(out, view, mix(1.6, 2.2, u), mix(0.62, 1.5, ease(u)), mix(6.2, 6.8, u), mix(1.0, 1.6, u), mix(0.9, 3.4, ease(u)), -14, mix(46, 54, u)) },
    { from: CUT.bird, to: CUT.flock, set: morning, fade: [1.3, 0.5], camera: (out, u, _s, view) => {
      const e = ease(u);
      look(out, view, v.set(mix(0.3, 0.42, e), PERCH.y + mix(0.3, 0.36, e), PERCH.z + mix(0.62, 1.5, e)), w.set(PERCH.x + mix(0.02, 0.0, e), PERCH.y + mix(0.31, 0.33, e), PERCH.z), mix(33, 36, e));
    } },
    { from: CUT.flock, to: CUT.crow, set: morning, fade: [0.5, 0.4], camera: (out, u, _s, view) => look(out, view, v.set(0.3, mix(1.3, 1.5, u), mix(4.6, 5.2, u)), w.set(mix(0, 1.2, u), view === 'dome' ? 2.2 : mix(4.4, 5.6, ease(u)), -14), 58) },
    {
      from: CUT.crow,
      to: SECONDS + 1,
      set: morning,
      fade: [0.4, 0],
      camera: (out, _u, s, view) => {
        const t = CUT.crow + s;
        const away = ease(ramp(CREDITS - 2.6, CREDITS + 1.6, t));
        v.set(mix(0.62, 0.35, away), PERCH.y + mix(0.42, 0.95, away), PERCH.z + mix(1.45 - 0.02 * s, 4.3, away));
        look(out, view, v, w.set(mix(PERCH.x + 0.02, 0.2, away), mix(PERCH.y + 0.36, view === 'dome' ? 1.9 : 4.0, away), mix(PERCH.z, -9.5, away)), mix(38, 54, away));
      },
    },
  ];
  return makeReel(shots, {});
}
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _y = new THREE.Vector3(0, 1, 0);

export const film: Film = { id: 'dinosaurs', seconds: SECONDS, sound: 'dinosaurs.mp3', captions: T.captions, open };
/** the times of the lines and cuts, for the sound track (dev/films) and the tests */
export const marks = { line: T, cut: CUT, title: TITLE, hit: HIT, crow: CROW, credits: CREDITS, seconds: SECONDS };
export { moodAt };
