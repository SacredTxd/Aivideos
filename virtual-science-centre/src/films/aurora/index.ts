// "Aurora borealis", a documentary for the dome. The cut: a fjord in northern Norway; the Sun; a ride with the solar
// wind; the Earth's magnetic shield; atoms of the air; a climb beside the curtain; the ring from space; and the fjord again.
// The shots are cut to the lines of the script (script.ts), so they follow when the recording is a little longer or shorter.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import { aim, ease, makeReel, mix, ramp, swell, type Shot } from '../kit/cutting';
import { onGlobe } from '../kit/globe';
import { lay } from '../kit/script';
import { credits as makeCredits, words } from '../kit/words';
import type { Film, FilmCtx, FilmView, Pose, Reel } from '../types';
import { CAMERA, makeAir } from './air';
import { makeClimb } from './climb';
import { makeOval, NORTH } from './oval';
import { SCRIPT } from './script';
import { makeShield } from './shield';
import { makeSun, SUN_R } from './sun';
import { makeValley, type Mood } from './valley';
import { VOICE } from './voice.data';
import { makeWind } from './wind';

const T = lay(SCRIPT, VOICE);
/** the cuts, each just after a line has ended */
const CUT = {
  sun: T.end('a4') + 1.4,
  burst: T.end('b4') + 0.7,
  wind: T.end('b5') + 1.9,
  shield: T.end('c2') + 1.5,
  dive: T.end('d5') + 0.6,
  air: T.end('d6') + 1.6,
  climb: T.end('e5') + 1.4,
  oval: T.end('f4') + 1.6,
  shore: T.end('g2') + 1,
  south: T.end('g3') + 1.1,
  storm: T.end('g4') + 0.8,
  last: T.end('g5') + 1.6,
};
const TITLE = T.end('a3') + 1.2;
/** the storm over the fjord, with music only, and the credits */
const STORM = T.last + 1;
const CREDITS = T.last + 7;
const SECONDS = Math.ceil(CREDITS + 13);

/** the way the audience looks when they have just sat down: 0.2 radians above the way the film faces in the dome */
const LIFT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.17);
/** Point the camera at something; in the dome a little below it, so that it stands before the eyes of those who sit. */
function look(out: Pose, view: FilmView, from: THREE.Vector3Like, at: THREE.Vector3Like, fov: number, up?: THREE.Vector3): void {
  aim(out, from, at, fov, up);
  if (view === 'dome') out.quaternion.multiply(LIFT);
}

/** the clock of the curtains: it runs slowly, and faster from `t0` on */
const hurry = (t: number, t0: number, slow: number, fast: number, over: number): number => {
  const x = Math.max(0, t - t0);
  return slow * t + (fast - slow) * (x < over ? (x * x) / (2 * over) : x - over / 2);
};

export function mood(t: number): Mood {
  if (t < CUT.sun + 1) {
    const go = smooth(T.at('a3') + 0.8, TITLE + 2.5, t);
    return { arc: 0.25 + 0.6 * smooth(2, T.at('a2') + 2, t) - 0.35 * go, dance: go * 1.05, crown: go * 0.16, fold: 0.06 + go * 0.75, edge: go * 0.42, red: 0.25 + 0.2 * go, clock: hurry(t, T.at('a3') + 0.5, 0.55, 1.7, 3) };
  }
  if (t < CUT.south + 1) return { arc: 0.75, dance: 0.42, crown: 0, fold: 0.35, edge: 0.15, red: 0.3, clock: 200 + t * 0.8 };
  const go = smooth(CUT.last + 3, STORM + 1.5, t);
  // the lights calm down under the credits, so that they can be read
  const quiet = 0.75 * smooth(CREDITS - 1.5, CREDITS + 1.5, t) + 0.25 * smooth(CREDITS + 8, SECONDS - 1, t);
  return { arc: 0.55 - 0.2 * go, dance: 0.55 + 0.35 * go - 0.4 * quiet, crown: 0.2 + 0.62 * go - 0.35 * quiet, fold: 0.5 + 0.4 * go, edge: 0.25 + 0.4 * go - 0.35 * quiet, red: 0.35 + 0.45 * go, clock: hurry(t, CUT.last + 3, 0.9, 1.75, 6) };
}

function open(ctx: FilmCtx): Reel {
  const valley = makeValley(ctx, mood);
  const sun = makeSun(ctx, CUT.burst + 1.1);
  const wind = makeWind(ctx, CUT.wind, CUT.shield);
  const shield = makeShield(ctx, {
    core: [CUT.shield + 1, T.end('d1') + 0.4],
    lines: T.end('d1') - 2.6,
    wind: T.at('d2') + 1.2,
    squeeze: [T.at('d3'), T.end('d3') + 0.4],
    load: [T.at('d4') - 0.2, T.end('d4') + 0.8],
    snap: T.at('d5') + 0.75,
    end: CUT.air,
  });
  const air = makeAir(ctx, { from: CUT.air, hit: T.at('e3') + 1.5, flash: T.end('e4') - 1.3, crowd: T.at('e5') + 1.6, to: CUT.climb });
  const climb = makeClimb(ctx, { green: [T.at('f2'), T.end('f2') + 0.6], red: [T.at('f3'), T.end('f3')], blue: [T.at('f4'), CUT.oval] });
  const oval = makeOval(ctx, { from: CUT.oval, names: [T.at('g2') + 0.9, CUT.shore + 0.6], south: CUT.south, storm: CUT.storm, to: CUT.last });

  /* ---- the title across the sky, and the credits ---- */
  const title = words([{ text: 'Aurora borealis', size: 150 }, { text: 'The northern lights', size: 58, font: 'body', weight: 500, gap: 6 }], 620, { px: 1400, glow: 1.5, depthTest: false });
  title.mesh.position.set(0, 330, -900);
  title.mesh.rotation.x = 0.3;
  const credits = makeCredits(
    [
      { text: 'Aurora borealis', size: 100 },
      { text: 'A film of the Dome theatre', size: 50, font: 'body', weight: 600 },
      { text: 'Every scene is a model, made by computer.', size: 44, font: 'body', weight: 600, gap: 30 },
      { text: 'Sizes and speeds are changed so that they can be seen.', size: 44, font: 'body', weight: 600 },
      { text: 'Facts: NASA, NOAA’s Space Weather Prediction Center,', size: 44, font: 'body', weight: 600, gap: 30 },
      { text: 'the University of Alaska Fairbanks and the University of Iowa', size: 44, font: 'body', weight: 600 },
      { text: 'Coastlines: Natural Earth. Stars: the Hipparcos catalogue.', size: 44, font: 'body', weight: 600, gap: 30 },
      { text: 'Narrated by a computer voice', size: 44, font: 'body', weight: 600 },
    ],
    1090,
    { px: 1560, glow: 1.7, shade: 0.66, depthTest: false },
  );
  credits.mesh.position.set(0, 400, -900);
  credits.mesh.rotation.x = 0.33;
  valley.title.add(title.mesh, credits.mesh);
  const act = valley.act;
  valley.act = (t, view) => {
    act(t, view);
    title.show(swell(TITLE, TITLE + 1.6, T.at('a4') - 2, T.at('a4') - 0.5, t));
    credits.show(swell(CREDITS, CREDITS + 1.5, SECONDS - 3, SECONDS - 1.2, t));
  };

  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  /** on the shore: the dome's audience looks out level over the water, the flat camera tilts up as the lights rise */
  const shore = (out: Pose, view: FilmView, x: number, y: number, z: number, tilt: number, fov: number, yaw = 0): void => {
    v.set(x, y, z);
    if (view === 'dome') return aim(out, v, w.set(x + Math.sin(yaw) * 0.4, y, z - 1), fov);
    aim(out, v, w.set(x + Math.sin(yaw), y + Math.tan(tilt), z - Math.cos(yaw)), fov);
  };

  const shots: Shot[] = [
    {
      from: 0,
      to: CUT.sun,
      set: valley,
      fade: [3, 1.1],
      camera: (out, u, s, view) => shore(out, view, mix(-1.5, 1.2, ease(u)), 3.1 + u * 0.5, 6.4 - u * 1.4, mix(0.13, 0.34, smooth(T.at('a3'), TITLE + 1.5, s)), mix(56, 64, ease(u)), mix(-0.12, 0.02, ease(u))),
    },
    {
      from: CUT.sun,
      to: CUT.burst,
      set: sun,
      fade: [1.2, 0.5],
      camera: (out, u, _s, view) => {
        const e = ease(Math.min(1, u * 1.15));
        const far = mix(64, 25, e) + 20 * smooth(T.at('b4') - 0.5, CUT.burst, CUT.sun + u * (CUT.burst - CUT.sun));
        const a = mix(-0.5, 0.25, u);
        look(out, view, v.set(Math.sin(a) * far, 2 + 3 * u, Math.cos(a) * far), w.set(-SUN_R * 0.25 * e, 0, 0), 46);
      },
    },
    {
      from: CUT.burst,
      to: CUT.wind,
      set: sun,
      fade: [0.5, 1],
      // the cloud leaves the Sun's edge up and to the right, and passes over the audience's right shoulder
      camera: (out, u, _s, view) => look(out, view, v.set(9 + u * 3, 5 + u, 33 + u * 5), w.set(8 + u * 3, 4.5 + u * 2.5, 0), 56),
    },
    {
      from: CUT.wind,
      to: CUT.shield,
      set: wind,
      fade: [0.8, 0.9],
      camera: (out, u, s, view) => {
        look(out, view, v.set(0, 0, 0), w.set(0, 0, -1), mix(58, 46, ease(u)), w.clone().set(Math.sin(s * 0.03) * 0.2, 1, 0));
      },
    },
    {
      from: CUT.shield,
      to: CUT.dive,
      set: shield,
      camera: (out, u, s, view) => {
        const t = CUT.shield + s;
        // close to the Earth for the core, out to the side for the whole shield, then along the tail
        const away = ease(ramp(T.end('d1') - 2.2, T.at('d2') + 2.5, t));
        const tail = ease(ramp(T.at('d3') + 4.5, T.end('d4') + 0.5, t));
        const d = mix(5.2 - 0.6 * ramp(0, 6, s), 40, away);
        const a = mix(-0.5, 0.1, away) + tail * 0.12;
        v.set(Math.sin(a) * d + tail * 14, mix(1.1, 9.5, away) - tail * 1.5, Math.cos(a) * d + tail * 2);
        look(out, view, v, w.set(mix(0, 5, away) + tail * 11, mix(-0.05, 0, away), 0), mix(42, 50, away));
        void u;
      },
    },
    {
      from: CUT.dive,
      to: CUT.air,
      set: shield,
      fade: [0.4, 1],
      camera: (out, u, _s, view) => {
        // with the electrons, down to the ring round the northern magnetic pole
        const e = ease(u);
        v.set(mix(15, 2.1, e), mix(6.5, 3.0, e), mix(13, 2.3, e));
        look(out, view, v, w.set(mix(5, 0.1, e), mix(0.5, 0.62, e), 0), mix(50, 40, e));
      },
    },
    {
      from: CUT.air,
      to: CUT.climb,
      set: air,
      fade: [0.8, 1.1],
      camera: (out, _u, s, view) => {
        const t = CUT.air + s;
        const close = ease(ramp(T.at('e2'), T.at('e3') + 1, t));
        const back = ease(ramp(T.at('e5'), CUT.climb, t));
        v.copy(CAMERA).add(w.set(mix(1.6, 0, close), mix(3.6, 0, close) + back * 4, mix(8.5, 0, close) + back * 17));
        look(out, view, v, w.set(0, mix(0.6, 0, close) + back * 5, 0), mix(52, 40, close) + back * 14);
      },
    },
    {
      from: CUT.climb,
      to: CUT.oval,
      set: climb,
      fade: [1.1, 1],
      camera: (out, _u, s, view) => {
        const t = CUT.climb + s;
        const up = ease(ramp(T.at('f3') - 1.2, T.at('f3') + 3.5, t)) - ease(ramp(T.at('f4') - 1.2, T.at('f4') + 2.8, t));
        const down = ease(ramp(T.at('f4') - 1, T.at('f4') + 3, t));
        const y = 118 + 14 * smooth(0, 8, s) + up * 122 - down * 28;
        v.set(-26 + 20 * Math.sin(s * 0.03), y, 190 - 16 * down - 0.4 * s);
        look(out, view, v, w.set(-4, y + 6 - 16 * up, -40), 48);
      },
    },
    {
      from: CUT.oval,
      to: CUT.shore,
      set: oval,
      fade: [1, 0.7],
      camera: (out, u, _s, view) => {
        const lon = mix(-84, -62, u);
        look(out, view, onGlobe(mix(64, 71, u), lon, mix(3.5, 2.75, ease(u)), v), onGlobe(NORTH.lat - 6, NORTH.lon + 12, 0.5, w), 40, UP);
      },
    },
    {
      from: CUT.shore,
      to: CUT.south,
      set: valley,
      fade: [0.8, 0.8],
      camera: (out, u, _s, view) => shore(out, view, mix(-7.5, -5.5, u), 2.9, mix(10.5, 9.5, u), mix(0.2, 0.26, u), 58, mix(-0.42, -0.26, ease(u))),
    },
    {
      from: CUT.south,
      to: CUT.storm,
      set: oval,
      fade: [0.8, 0.5],
      camera: (out, u, _s, view) => look(out, view, onGlobe(-60, mix(134, 154, u), mix(3.2, 2.9, u), v), onGlobe(-62, 148, 0.55, w), 42, UP),
    },
    {
      from: CUT.storm,
      to: CUT.last,
      set: oval,
      fade: [0.5, 1.2],
      camera: (out, u, _s, view) => look(out, view, onGlobe(mix(52, 46, u), mix(-82, -64, u), mix(3.0, 3.3, u), v), onGlobe(56, -68, 0.5, w), 42, UP),
    },
    {
      from: CUT.last,
      to: SECONDS + 1,
      set: valley,
      fade: [1.6, 0],
      camera: (out, _u, s, view) => {
        const t = CUT.last + s;
        const up = smooth(T.at('h2') - 1, STORM + 3, t) * (1 - 0.62 * smooth(CREDITS - 2.5, CREDITS + 1.5, t));
        shore(out, view, 1.2 - s * 0.06, 3.4, 5.5, 0.26 + up * 0.66, mix(62, 74, up) - 18 * smooth(CREDITS - 2.5, CREDITS + 1.5, t), 0.02);
      },
    },
  ];
  return makeReel(shots, {});
}

export const film: Film = { id: 'aurora', seconds: SECONDS, sound: 'aurora.mp3', captions: T.captions, open };
/** the times of the lines and cuts, for the sound track (dev/films) and the tests */
export const marks = { line: T, cut: CUT, title: TITLE, storm: STORM, credits: CREDITS, seconds: SECONDS };
