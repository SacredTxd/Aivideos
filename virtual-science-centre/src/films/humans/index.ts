// "The long walk", a documentary for the dome: from an ape of the African forests to the hand on a cave wall in Indonesia, and to
// the hand of whoever is watching. The shots are cut to the lines of the script (script.ts), so they follow when the recording is
// a little longer or shorter.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import { aim, ease, makeReel, mix, swell, type Shot } from '../kit/cutting';
import { onGlobe } from '../kit/globe';
import { lay } from '../kit/script';
import { credits as makeCredits, words } from '../kit/words';
import type { Film, FilmCtx, FilmView, Pose, Reel } from '../types';
import { makeAfrica, SEAT, type AfricaTimes } from './africa';
import { makeAsh, NEAR, type AshTimes } from './ash';
import { makeCave, makeFire, MARK, type CaveTimes } from './cave';
import { END, eyeAt, makeLine, START, type LineTimes } from './line';
import { makeCast } from './people';
import { SCRIPT } from './script';
import { makeStage, PLACE, TODAY, type StageTimes } from './stage';
import { VOICE } from './voice.data';
import { KL, makeLowSea, makeRoutes, onMap, SINGAPORE, type SeaTimes } from './world';

const T = lay(SCRIPT, VOICE);
/** when a subtitle of a line begins */
const part = (id: string, i: number): number => T.at(id) + (VOICE[id]?.starts[i] ?? 0);
const CUT = {
  forest: T.end('a5') + 0.8,
  ape: part('b1', 1) - 0.5,
  tree: T.at('b2') - 0.5,
  dry: T.end('b4') + 1.1,
  walkers: T.at('c2') - 0.6,
  ash: T.end('c2') + 0.9,
  feet: part('c3', 3) - 0.7,
  prints: T.end('c3') + 0.9,
  lucy: T.end('c4') + 0.9,
  height: T.at('d2') - 0.4,
  climb: part('d2', 1) - 0.2,
  third: T.at('d3') - 0.4,
  stones: T.end('d3') + 0.9,
  edge: T.at('e2') - 0.3,
  bone: part('e2', 1) - 0.2,
  erectus: T.end('e2') + 0.8,
  route: T.at('e4') - 0.4,
  fire: T.end('e4') + 0.8,
  line: T.end('e5') + 0.9,
  map: part('f2', 1) - 0.3,
  end: part('f2', 2) - 0.2,
  fly: T.at('f3') - 0.7,
  select: T.end('f3') + 0.6,
  brains: T.end('f5') + 1,
  people: T.end('f6') + 1,
  four: T.at('g2') - 0.4,
  sea: T.end('g2') + 0.7,
  meet: T.end('g4') + 0.6,
  alone: T.end('g5') + 0.7,
  wall: T.end('g6') + 1.2,
};
const TITLE = CUT.forest + 1.1;
const CREDITS = T.last + 3.6;
const SECONDS = Math.ceil(CREDITS + 13);

const cave: CaveTimes = { spray: [T.at('a2') - 0.4, T.end('a2') - 0.9], away: T.end('a2') - 0.7, again: CUT.wall, many: T.at('h2') - 0.2, face: T.at('a4'), yours: T.at('h3') - 0.4, lower: T.last + 0.9, to: SECONDS };
const africa: AfricaTimes = {
  ape: CUT.ape, dry: [T.at('c1') + 0.2, T.end('c1') + 0.2], walkers: CUT.walkers, lucy: CUT.lucy, climb: CUT.climb, stones: CUT.stones, edge: CUT.edge, bone: CUT.bone, erectus: CUT.erectus, people: CUT.people, meet: CUT.meet,
  ends: { ape: CUT.tree, drying: CUT.walkers, walkers: CUT.ash, lucy: CUT.height, climb: CUT.third, stones: CUT.erectus, erectus: CUT.route, people: CUT.four, meet: CUT.alone },
};
const stage: StageTimes = {
  tree: { from: CUT.tree, split: part('b2', 0) + 3.4, chimps: part('b2', 1) + 1.6, us: part('b2', 2), cousins: T.at('b3'), apes: T.at('b4'), to: CUT.dry },
  height: { from: CUT.height, line: part('d2', 0) + 1.7, to: CUT.climb },
  third: { from: CUT.third, to: CUT.stones },
  select: { from: CUT.select, grow: part('f4', 1) - 0.6, name: T.at('f5'), to: CUT.brains },
  brains: { from: CUT.brains, lucy: part('f6', 1), erectus: part('f6', 2), us: part('f6', 3), to: CUT.people },
  four: { from: CUT.four, neander: part('g2', 1), denisovan: part('g2', 1) + 1.9, flores: part('g2', 2) + 0.8, to: CUT.sea },
  alone: { from: CUT.alone, out: [T.at('g6') + 1.2, T.at('g6') + 2.2, T.at('g6') + 3.2], last: part('g6', 2), to: CUT.wall },
};
const ash: AshTimes = { from: CUT.ash, rain: part('c3', 2) - 0.4, walk: CUT.feet, prints: CUT.prints, toe: part('c4', 1) + 0.7, ape: part('c4', 2) - 0.2, to: CUT.lucy };
const line: LineTimes = { from: CUT.line, rise: T.at('f2') - 0.3, end: [CUT.end, CUT.fly], fly: [CUT.fly, CUT.select] };
const sea: SeaTimes = { from: CUT.sea, fall: [part('g3', 1) + 0.6, T.end('g3') + 0.5], singapore: T.at('g4') - 0.2, names: part('g4', 1) + 0.4, to: CUT.meet, line: [CUT.map, CUT.end] };

/** the way the audience looks when they have just sat down: a little above the way the film faces in the dome */
const LIFT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.17);
/** Point the camera at something; in the dome a little below it, so that it stands before the eyes of those who sit. */
function look(out: Pose, view: FilmView, from: THREE.Vector3Like, at: THREE.Vector3Like, fov: number, up?: THREE.Vector3): void {
  aim(out, from, at, fov, up);
  if (view === 'dome') out.quaternion.multiply(LIFT);
}

function open(ctx: FilmCtx): Reel {
  const low = ctx.quality.name === 'low';
  const cast = makeCast(low);
  const caveSet = makeCave(ctx, cast, cave);
  const africaSet = makeAfrica(ctx, cast, africa);
  const stageSet = makeStage(ctx, cast, stage);
  const ashSet = makeAsh(ctx, cast, ash);
  const route = makeRoutes(ctx, { from: CUT.route, java: T.end('e4') - 0.1, to: CUT.fire });
  const seaSet = makeLowSea(ctx, sea);
  const fire = makeFire(ctx, cast);
  const lineSet = makeLine(ctx, cast, line);

  /* ---- title and credits ---- */
  const title = words([{ text: 'The long walk', size: 170 }, { text: 'from ape to human', size: 74, font: 'body', weight: 600, gap: -12, colour: '#ffe3ad' }], 62, { px: 1400, glow: 2, shade: 0.34, depthTest: false });
  (title.mesh.material as THREE.MeshBasicMaterial).fog = false;
  title.mesh.position.set(2, 27, -78);
  africaSet.title.add(title.mesh);
  const credits = makeCredits(
    [
      { text: 'The long walk', size: 92 },
      { text: 'A film of the Dome theatre', size: 48, font: 'body', weight: 600 },
      { text: 'Every scene is a model, made by computer.', size: 42, font: 'body', weight: 600, gap: 24 },
      { text: 'Skin, hair and clothes leave no fossils from so long ago: here they are a guess.', size: 42, font: 'body', weight: 600 },
      { text: 'Facts: the Smithsonian Institution, the Natural History Museum in London,', size: 42, font: 'body', weight: 600, gap: 24 },
      { text: 'the Max Planck Institute for Evolutionary Anthropology, and studies in Nature', size: 42, font: 'body', weight: 600 },
      { text: 'Coastlines: Natural Earth. Narrated by a computer voice.', size: 42, font: 'body', weight: 600, gap: 24 },
    ],
    2.5,
    { px: 1700, glow: 1.6, shade: 0.12, depthTest: false },
  );
  (credits.mesh.material as THREE.MeshBasicMaterial).fog = false;
  credits.mesh.position.set(MARK.x, MARK.y + 0.07, -0.8);
  credits.mesh.rotation.y = Math.PI;
  credits.mesh.renderOrder = 50;
  // the picture grows dim behind the credits, all round, so that every line can be read
  const dim = new THREE.Mesh(new THREE.SphereGeometry(30, 16, 10), new THREE.MeshBasicMaterial({ color: 0x040302, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false }));
  dim.renderOrder = 40;
  caveSet.scene.add(credits.mesh, dim);
  const inCave = caveSet.act;
  caveSet.act = (t, view) => {
    inCave(t, view);
    credits.show(swell(CREDITS, CREDITS + 1.5, SECONDS - 3, SECONDS - 1.2, t));
    dim.material.opacity = 0.8 * smooth(CREDITS - 1.6, CREDITS + 0.6, t);
    dim.visible = dim.material.opacity > 0.002;
  };
  const inAfrica = africaSet.act;
  africaSet.act = (t, view) => {
    if (t < CUT.ape - 0.01) inAfrica(CUT.walkers - 1e-3 - 1e3, view);
    inAfrica(t, view);
    title.show(swell(TITLE, TITLE + 1.4, T.at('b1') - 1.3, T.at('b1') - 0.1, t));
  };

  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  /** from one place to another, in numbers */
  const go = (out: Pose, view: FilmView, x: number, y: number, z: number, ax: number, ay: number, az: number, fov: number): void => look(out, view, v.set(x, y, z), w.set(ax, ay, az), fov);
  /** in the open the dome's audience keeps its eyes nearly level, so that the horizon lies where it should */
  const land = (out: Pose, view: FilmView, x: number, y: number, z: number, ax: number, ay: number, az: number, fov: number): void => go(out, view, x, y, z, ax, view === 'dome' ? mix(ay, y, 0.6) : ay, az, fov);

  /** on the dark stage: the dome shows a wider view, so there the audience is taken nearer */
  const stand = (out: Pose, view: FilmView, x: number, y: number, z: number, ax: number, ay: number, az: number, fov: number): void => {
    const k = view === 'dome' ? Math.min(1, Math.tan((fov * Math.PI) / 360) / Math.tan((50 * Math.PI) / 360)) : 1;
    go(out, view, ax + (x - ax) * k, ay + (y - ay) * k, az + (z - az) * k, ax, ay, az, fov);
  };

  const shots: Shot[] = [
    { from: 0, to: CUT.forest, set: caveSet, fade: [3, 0.9], camera: (out, u, s, view) => {
      // the hand on the rock; the one it belongs to; what is left there; and a face that could be one of ours
      const side = smooth(T.at('a2') - 1.9, T.at('a2') + 0.7, s);
      const near = smooth(T.at('a3') - 0.9, T.at('a3') + 2.2, s);
      const face = smooth(T.at('a4') - 1.6, T.at('a4') + 1.2, s);
      const off = smooth(T.at('a5') - 0.6, CUT.forest + 0.6, s);
      const k = (a: number, b: number, c: number, d: number, e: number): number => mix(mix(mix(mix(a, b, side), c, near), d, face), e, off);
      go(out, view, k(0.44 - 0.012 * s, 1.16, 0.1, 0.42, 0.62), k(1.5, 1.52, 1.47, 1.5, 1.5), k(-0.5, -1.2, -0.7 + 0.008 * (s - 16), -0.26, -0.14), k(0.0, -0.17, 0, -0.5, -0.45), k(1.44, 1.44, 1.45, 1.44, 1.42), k(0, -0.34, 0, -0.78, -0.8), 46);
      void u;
    } },
    { from: CUT.forest, to: CUT.ape, set: africaSet, fade: [1.4, 0.4], camera: (out, u, _s, view) => {
      const e = ease(u);
      land(out, view, mix(-3, 1.5, e), mix(12.5, 14.5, e), mix(34, 27, e), mix(1, 2, e), mix(15.5, 16.5, e), -60, 54);
    } },
    { from: CUT.ape, to: CUT.tree, set: africaSet, fade: [0.4, 0.5], camera: (out, u, _s, view) => {
      const e = ease(u);
      go(out, view, SEAT.x + mix(1.5, 0.95, e), SEAT.y + mix(0.75, 0.68, e), mix(2.5, 1.75, e), SEAT.x + mix(0.1, 0.02, e), SEAT.y + mix(0.45, 0.56, e), 0, 40);
    } },
    { from: CUT.tree, to: CUT.dry, set: stageSet, fade: [0.5, 0.8], camera: (out, _u, s, view) => {
      const t = CUT.tree + s;
      const up = smooth(CUT.tree + 0.5, stage.tree.chimps, t);
      const out2 = smooth(T.at('b4') - 0.3, T.at('b4') + 2.8, t);
      const near = smooth(T.at('b3') - 0.6, T.at('b3') + 1.6, t) * (1 - out2);
      const y = mix(mix(2.1, 4.1, up), 4.55, near);
      stand(out, view, mix(mix(0, 0.1, near), -1.75, out2), mix(y, 4.0, out2) + 0.25, mix(mix(5.6, 4.7, near), 8.5, out2), mix(mix(-0.2, 0.0, near), -1.75, out2), mix(y, 4.05, out2), 0, 44);
    } },
    { from: CUT.dry, to: CUT.walkers, set: africaSet, fade: [0.8, 0.5], camera: (out, u, _s, view) => land(out, view, mix(-5, -2, u), mix(3.4, 2.7, ease(u)), mix(17, 14, u), mix(3, 4, u), mix(4.6, 3.4, u), -30, 56) },
    { from: CUT.walkers, to: CUT.ash, set: africaSet, fade: [0.5, 0.8], camera: (out, u, s, view) => {
      const x = 3.0 - s * 0.72;
      land(out, view, x - 1.6 + 0.5 * u, 1.0, 4.9 - 0.5 * u, x + 0.45, 0.78, 1.4, 40);
    } },
    { from: CUT.ash, to: CUT.feet, set: ashSet, fade: [0.8, 0.4], camera: (out, u, _s, view) => land(out, view, mix(3, 1, u), mix(2.0, 1.7, u), mix(9, 7.6, u), mix(-10, -13, u), mix(11, 9.5, u), -60, 52) },
    { from: CUT.feet, to: CUT.prints, set: ashSet, fade: [0.4, 0.4], camera: (out, u, _s, view) => land(out, view, mix(1.6, 2.1, u), mix(0.62, 0.72, u), mix(2.6, 2.4, u), mix(-1.1, 0.2, ease(u)), mix(0.62, 0.5, u), 0.1, 46) },
    { from: CUT.prints, to: CUT.lucy, set: ashSet, fade: [0.4, 0.8], camera: (out, _u, s, view) => {
      // the empty track, then down to one print, then to the ape's beside it
      const t = CUT.prints + s;
      const near = smooth(part('c4', 1) - 1.1, part('c4', 1) + 1.1, t);
      const side = smooth(ash.ape - 0.6, ash.ape + 1, t);
      go(out, view, mix(-2.6, NEAR.x - 0.3, near), mix(1.25, 0.6, near), mix(0.9, NEAR.z - 0.17 * side, near), mix(1.6, NEAR.x + 0.02, near), mix(0, 0.0, near), mix(0.1, NEAR.z - 0.17 * side, near), mix(46, mix(36, 46, side), near));
    } },
    { from: CUT.lucy, to: CUT.height, set: africaSet, fade: [0.8, 0.4], camera: (out, u, _s, view) => {
      const e = ease(u);
      land(out, view, mix(0.9, 0.55, e), mix(0.86, 0.9, e), mix(4.9, 3.75, e), mix(-0.25, 0, e), mix(0.6, 0.66, e), 1.5, 38);
    } },
    { from: CUT.height, to: CUT.climb, set: stageSet, fade: [0.4, 0.4], camera: (out, u, _s, view) => stand(out, view, PLACE.height + 0.12, 0.86, mix(3.4, 3.1, ease(u)), PLACE.height + 0.12, 0.78, 0, 32) },
    { from: CUT.climb, to: CUT.third, set: africaSet, fade: [0.4, 0.4], camera: (out, u, _s, view) => {
      const e = ease(u);
      go(out, view, SEAT.x + mix(-1.0, -0.7, e), SEAT.y + mix(0.25, 0.4, e), mix(2.5, 2.2, e), SEAT.x, SEAT.y + 0.36, 0, 40);
    } },
    { from: CUT.third, to: CUT.stones, set: stageSet, fade: [0.4, 0.8], camera: (out, u, _s, view) => stand(out, view, PLACE.brains, 1.55, mix(1.28, 1.16, ease(u)), PLACE.brains, 1.55, 0, 34) },
    { from: CUT.stones, to: CUT.edge, set: africaSet, fade: [0.8, 0.3], camera: (out, u, _s, view) => {
      const e = ease(u);
      go(out, view, 7 + mix(1.0, 0.45, e), mix(0.82, 0.66, e), 6 + mix(1.75, 1.15, e), 7 + 0.0, mix(0.5, 0.42, e), 6.36, mix(42, 38, e));
    } },
    { from: CUT.edge, to: CUT.bone, set: africaSet, fade: [0.3, 0.3], camera: (out, u, _s, view) => go(out, view, 7 - mix(0.05, 0.12, u), 0.66, 6 + mix(1.0, 0.92, u), 7 - 0.03, 0.5, 6.4, 34) },
    { from: CUT.bone, to: CUT.erectus, set: africaSet, fade: [0.3, 0.8], camera: (out, u, _s, view) => go(out, view, 7 + mix(-0.75, -0.6, u), 0.5, 6 + mix(1.35, 1.2, u), 7.0, 0.2, 6.46, 38) },
    { from: CUT.erectus, to: CUT.route, set: africaSet, fade: [0.8, 0.5], camera: (out, u, s, view) => {
      const x = 4.4 - s * 0.95;
      land(out, view, x - 0.7, 0.9, 5.2, x - 0.2 + 0.4 * u, 1.12, -0.6, 40);
    } },
    { from: CUT.route, to: CUT.fire, set: route, fade: [0.5, 0.8], camera: (out, u, _s, view) => {
      const e = ease(u);
      onGlobe(mix(6, 6, e), mix(34, 92, e), 1, w);
      look(out, view, v.copy(w).multiplyScalar(2.5).add(_up.set(0, 0.35, 0)), w.multiplyScalar(0.55), 44);
    } },
    { from: CUT.fire, to: CUT.line, set: fire, fade: [0.8, 0.9], camera: (out, u, _s, view) => {
      const e = ease(u);
      go(out, view, mix(1.25, 0.4, e), mix(1.0, 0.92, e), mix(3.0, 2.45, e), mix(-0.1, 0, e), mix(0.86, 0.84, e), -0.6, 48);
    } },
    { from: CUT.line, to: CUT.map, set: lineSet, fade: [0.9, 0.4], camera: (out, _u, s, view) => {
      const t = CUT.line + s;
      eyeAt(t, line, v);
      const pan = smooth(line.from + 2, line.rise, t);
      const up = smooth(line.rise - 0.4, line.end[0] - 6, t);
      w.set(mix(mix(START + 0.45, START + 1.4, pan), START + 9, up), mix(mix(1.0, 1.05, pan), 1.1, up), mix(0, -0.4, up));
      if (view === 'dome') w.y = mix(w.y, v.y, 0.4 * up);
      look(out, view, v, w, mix(mix(40, 46, pan), 50, up));
    } },
    { from: CUT.map, to: CUT.end, set: seaSet, fade: [0.4, 0.4], camera: (out, u, _s, view) => {
      onMap((SINGAPORE[0] + KL[0]) / 2, (SINGAPORE[1] + KL[1]) / 2, w, 0);
      const e = ease(u);
      look(out, view, v.set(w.x + mix(1.0, 0.4, e), mix(3.6, 3.1, e), w.z + mix(3.5, 3.0, e)), w, 44);
    } },
    { from: CUT.end, to: CUT.fly, set: lineSet, fade: [0.4, 0.4], camera: (out, u, s, view) => {
      eyeAt(CUT.end + s, line, v);
      look(out, view, v, w.set(END - 0.75, mix(0.72, 0.78, u), 0), 42);
    } },
    { from: CUT.fly, to: CUT.select, set: lineSet, fade: [0.4, 0.7], camera: (out, _u, s, view) => {
      eyeAt(CUT.fly + s, line, v);
      look(out, view, v, w.set(v.x + 2.0, view === 'dome' ? 1.2 : 1.12, 0), 50);
    } },
    { from: CUT.select, to: CUT.brains, set: stageSet, fade: [0.7, 0.7], camera: (out, u, s, view) => {
      const up = smooth(stage.select.grow, stage.select.name, CUT.select + s);
      stand(out, view, PLACE.select, mix(1.0, 2.75, up), mix(4.3, 7.3, up), PLACE.select, mix(0.75, 2.7, up), 0, 44);
      void u;
    } },
    { from: CUT.brains, to: CUT.people, set: stageSet, fade: [0.7, 0.9], camera: (out, u, _s, view) => stand(out, view, PLACE.brains, 1.6, mix(1.66, 1.52, ease(u)), PLACE.brains, 1.6, 0, 34) },
    { from: CUT.people, to: CUT.four, set: africaSet, fade: [0.9, 0.4], camera: (out, u, s, view) => land(out, view, mix(1.5, 0.9, u), 1.35, 5.2 + s * 0.5, 0.35, 1.15, -2.4 + s * 0.8, 42) },
    { from: CUT.four, to: CUT.sea, set: stageSet, fade: [0.4, 0.7], camera: (out, u, _s, view) => stand(out, view, PLACE.four + mix(-0.5, 0.3, ease(u)), 1.12, mix(4.9, 4.65, u), PLACE.four + mix(-0.2, 0.1, ease(u)), 1.05, 0, 36) },
    { from: CUT.sea, to: CUT.meet, set: seaSet, fade: [0.7, 0.8], camera: (out, _u, s, view) => {
      const t = CUT.sea + s;
      const near = smooth(CUT.sea, T.at('g4') + 1.5, t);
      const wide = smooth(part('g4', 1) - 0.5, part('g4', 1) + 3, t);
      onMap(mix(mix(107, 105.2, near), 107.6, wide), mix(mix(3.5, 1.6, near), -0.8, wide), w, 0);
      look(out, view, v.set(w.x + mix(2.6, 0.4, near), mix(mix(19, 9, near), 15.5, wide), w.z + mix(mix(13, 9, near), 12.5, wide)), w, 46);
    } },
    { from: CUT.meet, to: CUT.alone, set: africaSet, fade: [0.8, 0.7], camera: (out, u, _s, view) => {
      const e = ease(u);
      land(out, view, mix(0.5, 0.15, e), 1.32, mix(4.7, 3.7, e), 0, 1.1, 0.6, 40);
    } },
    { from: CUT.alone, to: CUT.wall, set: stageSet, fade: [0.7, 1], camera: (out, _u, s, view) => {
      const near = smooth(part('g6', 1), T.end('g6') + 0.6, CUT.alone + s);
      stand(out, view, PLACE.four + mix(0.2, -1.6, near), mix(1.12, 1.35, near), mix(4.7, 2.9, near), PLACE.four + mix(0.05, -1.95, near), mix(1.05, 1.2, near), 0, 36);
    } },
    { from: CUT.wall, to: SECONDS, set: caveSet, fade: [1, 1.2], camera: (out, _u, s, view) => {
      const t = CUT.wall + s;
      const wide = smooth(T.at('h2') - 0.8, T.at('h2') + 4.5, t);
      const near = smooth(T.at('h3') - 2.4, T.at('h3') + 0.4, t);
      const last = smooth(cave.lower + 0.7, CREDITS + 1.6, t);
      go(out, view, mix(mix(mix(0.12, -0.15, wide), -0.07, near), 0, last), mix(mix(mix(1.47, 1.56, wide), 1.5, near), 1.55, last), mix(mix(mix(-0.72, -3.0, wide), -0.84, near), view === 'dome' ? -2.4 : -3.1, last), mix(mix(0, 0.05, near), 0, last), mix(mix(1.45, 1.45, wide), 1.45, near), 0, 46);
    } },
  ];
  void TODAY;
  return makeReel(shots);
}
const _up = new THREE.Vector3();

export const film: Film = { id: 'humans', seconds: SECONDS, sound: 'humans.mp3', captions: T.captions, open };
/** the moments the music and the sounds follow (dev/films/humans_score.py) */
export const marks = { line: T, cut: CUT, stage, ash, cave, line2: line, seconds: SECONDS, title: TITLE, credits: CREDITS, sprayFrom: cave.spray[0], sprayTo: cave.spray[1], rain: ash.rain, walk: ash.walk, blows: africa.stones + 0.3, boneHit: africa.bone + 0.35 + 1.25 * 0.8, dryFrom: africa.dry[0], dryTo: africa.dry[1], split: stage.tree.split, apes: stage.tree.apes, flyFrom: line.fly[0], flyTo: line.fly[1], out1: stage.alone.out[0], out2: stage.alone.out[1], out3: stage.alone.out[2], many: cave.many, yours: cave.yours };
