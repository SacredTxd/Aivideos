// End point, on the titration bench: three flasks of acid against the clock. The player turns the burette's tap by hand,
// drags the flask from side to side to swirl it, and presses End point at the first pale pink that stays. The model
// (end-point.model.ts) holds the flasks, the clock and the score; this file reads the hands, moves the station's bench,
// and lays a results sheet of its own over the bench's screen for as long as the game runs.
import * as THREE from 'three';
import type { CameraShot } from '../../core/types';
import { minigames } from '../../game/halls/chem';
import { fittedShot } from '../../stations/arrows';
import { Hands, Turner, onPlane } from '../../stations/hands';
import { BODY, FONT, HALL_COLOURS } from '../../world/campus/base/signs';
import type { TitrationRig } from '../../world/exhibits/chem/chem-titration';
import type { MiniFactory, MiniHud } from '../types';
import './end-point.css';
import { EndPointModel, RULES, flowOf, reading } from './end-point.model';

/** seconds a drop takes to fall into the flask */
const FALL = 0.2;
const STOPS = [0, 0.2, 0.55, 1];
const cm = (v: number): string => `${v.toFixed(2)} cm³`;

/** The sheet over the bench's screen: the volume run in, the colour of the flask, and a row for each flask. */
function buildSheet(on: THREE.Object3D) {
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 478;
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.957), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.position.z = 0.012;
  on.add(mesh);
  let shown = '';
  return {
    draw(m: EndPointModel) {
      const key = `${reading(m.added).toFixed(2)}|${m.pinkness.toFixed(2)}|${m.phase}|${m.results.length}|${m.unmixed > 0.05}`;
      if (key === shown) return;
      shown = key;
      const { width: w, height: h } = canvas;
      g.fillStyle = '#0f1724';
      g.fillRect(0, 0, w, h);
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      const text = (t: string, x: number, y: number, size: number, colour = '#ffffff', head = false, max = 900) => {
        g.font = `${head ? 800 : 700} ${size}px ${head ? FONT : BODY}`;
        g.fillStyle = colour;
        g.fillText(t, x, y, max);
      };
      /* what is run in, and the flask */
      text(`Flask ${m.flask + 1} of ${RULES.flasks}`, 30, 40, 34, '#c7d3df', true);
      text(reading(m.added).toFixed(2), 30, 128, 92, '#ffffff', true, 300);
      text('cm³ of NaOH run in', 30, 200, 28, '#c7d3df');
      const pink = m.pinkness;
      g.fillStyle = pink === 0 ? '#dbe9f1' : pink < 0.42 ? '#ffbcd9' : '#e6348f';
      g.beginPath();
      g.roundRect(30, 256, 300, 74, 12);
      g.fill();
      text(pink === 0 ? 'colourless' : pink < 0.42 ? 'pale pink' : 'pink', 52, 295, 38, '#14213a', true, 250);
      text(pink === 0 ? (m.unmixed > 0.05 ? 'Swirl. Does the pink stay?' : 'Run in more.') : 'The pink stays: End point', 30, 378, 28, pink ? '#ffd66b' : '#c7d3df', false, 330);
      /* the results */
      const x = 392;
      g.fillStyle = HALL_COLOURS.chem.main;
      g.fillRect(x, 24, w - x - 24, 46);
      ['Flask', 'You stopped at', 'End-point', 'Points'].forEach((t, i) => text(t, x + [16, 112, 336, 540][i], 48, 27));
      for (let i = 0; i < RULES.flasks; i++) {
        const y = 118 + i * 74;
        const r = m.results[i];
        const now = i === m.flask && m.playing;
        if (now) {
          g.fillStyle = '#22304a';
          g.fillRect(x, y - 34, w - x - 24, 68);
        }
        text(String(i + 1), x + 34, y, 38, '#ffffff', true);
        text(r ? cm(r.stopped) : now ? 'on the bench' : '…', x + 112, y, 33, r ? '#ffffff' : '#8fa3b8');
        text(r ? cm(r.end) : '?', x + 336, y, 33, r ? '#ffffff' : '#8fa3b8');
        text(r ? String(r.points) : '', x + 540, y, 38, r && r.points >= 200 ? '#8fe0a0' : '#ffd66b', true);
      }
      text('Time left', x + 16, 354, 30, '#c7d3df');
      text(m.bonus ? `${m.bonus}` : m.results.length === RULES.flasks ? '0' : `${RULES.perSecond} a second, if all three score`, x + 336 - (m.results.length === RULES.flasks ? -204 : 130), 354, m.results.length === RULES.flasks ? 38 : 28, m.bonus ? '#8fe0a0' : '#8fa3b8', m.results.length === RULES.flasks);
      text(`Total ${m.score}`, x + 16, 430, 44, '#ffffff', true);
      map.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      map.dispose();
    },
  };
}

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.rig as TitrationRig;
  const seconds = minigames.find((g) => g.id === 'end-point')?.seconds ?? 120;
  // closer than the station's own picture: the flask has to stand clear of the buttons, with the sheet beside it
  const bench = rig.screen.parent!;
  bench.updateWorldMatrix(true, false);
  const at = (x: number, y: number, z: number) => bench.localToWorld(new THREE.Vector3(x, y, z));
  const fitted = fittedShot({ position: at(0.42, 1.66, 2.85), target: at(0.42, 1.48, -0.9), fov: 40 }, ctx.camera, 1.6);
  // a phone held upright has no room for both: there the burette and the flask fill the picture, and the panel has the figures
  const upright: CameraShot = { position: at(-0.84, 1.8, 2.6), target: at(-0.84, 1.62, -0.8), fov: 50 };
  const [centre, axis, zero, point, normal, right, hit] = Array.from({ length: 7 }, () => new THREE.Vector3());
  let model: EndPointModel | null = null;
  let hands: Hands | null = null;
  let sheet: ReturnType<typeof buildSheet> | null = null;
  let running = false;
  let time = 0;
  /** which way the handle was turned to open the tap: +1 anticlockwise, -1 clockwise */
  let way = -1;
  let turner: Turner | null = null;
  let tapAtGrab = 0;
  let offset = 0;
  let lastX = 0;
  let held = false;
  let drops = 0;
  let falling = -1;
  let heard = 0;
  let flash: MiniHud['flash'] = null;
  let flashT = 0;

  const say = (tone: 'right' | 'wrong', text: string, s: number): void => {
    flash = { tone, text };
    flashT = s;
  };
  const press = (): void => {
    if (!model?.playing) return;
    const why = model.press();
    if (why !== null) {
      if (why) say('wrong', why, 1.6);
      ctx.sound('wrong');
      return;
    }
    const r = model.results[model.results.length - 1];
    const near = r.over <= RULES.close + 1e-9;
    ctx.sound(r.points >= 200 ? 'right' : 'thud');
    say(r.points > 0 ? 'right' : 'wrong', near ? `Within ${cm(RULES.close)} of the end-point. +${r.points} points` : `${cm(r.over)} past the end-point. ${r.points ? `+${r.points} points` : 'No points'}`, RULES.between);
  };
  /** the buttons open and shut the tap by stages */
  const nudge = (d: 1 | -1): void => {
    if (!model) return;
    const now = model.tap;
    model.setTap(d > 0 ? (STOPS.find((s) => s > now + 0.02) ?? 1) : ([...STOPS].reverse().find((s) => s < now - 0.02) ?? 0));
  };

  const pose = (dt: number): void => {
    const m = model;
    if (!m || !sheet) return;
    if (!held) offset += (Math.sin(time * 14) * 0.032 * (ctx.reducedMotion ? 0.4 : 1) * m.swirl - offset) * Math.min(1, dt * 10);
    rig.setTap(m.tap, way);
    rig.setLevel(m.added);
    rig.setFlask(offset, m.added, m.pinkness);
    rig.setFlow(flowOf(m.tap).stream > 0 ? 0.4 + flowOf(m.tap).stream / RULES.stream : 0, falling, Math.min(1, m.unmixed / 0.25));
    sheet.draw(m);
  };

  return {
    get shot() {
      return ctx.camera.aspect < 0.8 ? upright : fitted.get();
    },
    start() {
      if (running) return;
      running = true;
      rig.setHighlight(true);
      // the reading card belongs to the station: the game does not use it
      const card = rig.effects(true);
      if (card) card.visible = false;
      sheet = buildSheet(rig.screen);
      model = new EndPointModel(seed, seconds);
      model.start();
      hands = new Hands({ ...ctx, done: () => !!model && model.results.length > 0 }, ctx.world.dynamic);
      hands.add({
        object: rig.tap,
        hint: true,
        enabled: () => !!model?.playing,
        onGrab(ray) {
          rig.tapAxis(centre, axis, zero);
          turner = new Turner(centre, axis, zero);
          turner.grab(ray);
          tapAtGrab = model?.tap ?? 0;
        },
        onDrag(ray) {
          if (!turner || !model) return;
          turner.drag(ray);
          // a quarter turn either way takes the tap from shut to fully open, and turning it back shuts it
          if (tapAtGrab === 0 && model.tap === 0 && Math.abs(turner.total) > 0.03) way = Math.sign(turner.total);
          model.setTap(tapAtGrab + (way * turner.total) / (Math.PI / 2));
        },
        onTap() {
          if (!model) return;
          if (model.tap > 0) model.setTap(0);
          else model.oneDrop();
        },
      });
      hands.add({
        object: rig.flask,
        hint: true,
        enabled: () => !!model?.playing,
        onGrab(ray) {
          rig.flaskPlane(point, normal, right);
          held = true;
          lastX = onPlane(ray, point, normal, hit) ? hit.sub(point).dot(right) : 0;
        },
        onDrag(ray) {
          if (!onPlane(ray, point, normal, hit)) return;
          const x = hit.sub(point).dot(right);
          model?.shake(Math.abs(x - lastX));
          offset = Math.min(0.07, Math.max(-0.07, offset + (x - lastX)));
          lastX = x;
        },
        onRelease() {
          held = false;
        },
        onTap() {
          model?.swirlFor(0.9);
        },
      });
      hands.start();
      pose(0);
    },
    update(dt) {
      if (!running || !model) return;
      time += dt;
      const was = model.phase;
      model.step(dt);
      if (was === 'result' && model.playing) ctx.sound('splash');
      if (model.over && was !== 'over') ctx.sound('bell');
      if (model.drops !== drops) {
        drops = model.drops;
        falling = 0;
        if (time - heard > 0.12) ctx.sound('tick');
        heard = time;
      }
      if (falling >= 0) {
        falling += dt / FALL;
        if (falling > 1) falling = -1;
      }
      if (flashT > 0 && (flashT -= dt) <= 0) flash = null;
      pose(dt);
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      if (!m || m.phase === 'idle') return { timeLeft: seconds, score: 0, round: 1, task: '', readout: [], controls: [], labels: [], flash: null };
      return {
        timeLeft: m.timeLeft,
        score: m.score,
        round: m.flask + 1,
        task: 'Run in sodium hydroxide until the first pale pink that stays when you swirl. Then press End point.',
        readout: [
          { label: 'Sodium hydroxide run in', value: cm(reading(m.added)) },
          { label: 'Flask', value: m.pink ? (m.pinkness < 0.42 ? 'pale pink' : 'pink') : m.unmixed > 0.05 ? 'pink in one spot' : 'colourless' },
        ],
        controls: [
          { id: 'less', label: 'Close tap', icon: 'down', keys: ['ArrowDown', 'KeyS'], disabled: !m.playing || m.tap === 0, atPress: true, run: () => nudge(-1) },
          { id: 'more', label: 'Open tap', icon: 'up', keys: ['ArrowUp', 'KeyW'], disabled: !m.playing || m.tap >= 1, atPress: true, run: () => nudge(1) },
          { id: 'end', label: 'End point', main: true, atPress: true, disabled: !m.playing, run: press },
          { id: 'drop', label: 'One drop', keys: ['KeyE'], disabled: !m.playing || m.tap > 0, atPress: true, run: () => m.oneDrop() },
          { id: 'swirl', label: 'Swirl', repeat: true, keys: ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'], disabled: !m.playing, run: () => m.swirlFor(0.5) },
        ],
        labels: [],
        flash,
      };
    },
    get over() {
      return !!model?.over;
    },
    get score() {
      return model?.score ?? 0;
    },
    stop() {
      if (!running) return;
      running = false;
      hands?.dispose();
      hands = null;
      sheet?.dispose();
      sheet = null;
      // the bench goes back to how the station leaves it
      rig.effects(false);
      rig.setHighlight(false);
      rig.setTap(0);
      rig.setLevel(0);
      rig.setFlask(0, 0, 0);
    },
  };
};
