// "Which stall is rigged?": the three prize stalls of the carnival. The player spends tokens on their wheels, compares the
// counts and names the stall that wins too seldom. The model (rigged-stall.model.ts) holds the chances and the points; this
// file turns the wheels and reads the hand.
import * as THREE from 'three';
import { TAU } from '../../core/math';
import type { CameraShot } from '../../core/types';
import { Hands } from '../../stations/hands';
import type { SimLabel } from '../../stations/sims/types';
import { angleOf, spinning } from '../../world/fair/prizewheel';
import { PRIZE_WHEEL, SECTORS, STALL_NAMES, STALLS_RIG, type StallsRig, WINNING } from '../../world/fair/stalls';
import type { MiniControl, MiniFactory, MiniHud, Points } from '../types';
import { LETTERS, percent, ROUNDS, type Spin, StallsModel, TOKENS } from './rigged-stall.model';
import './rigged-stall.css';

const RAD = Math.PI / 180;
/** seconds for one spin */
const LONG = 0.75;
const KEYS = [['KeyA', 'Digit1', 'ArrowLeft'], ['KeyB', 'Digit2', 'ArrowUp', 'ArrowDown'], ['KeyC', 'Digit3', 'ArrowRight']];

interface Wheel {
  angle: number;
  spin: { from: number; to: number; t: number; result: Spin } | null;
  /** seconds since the last result, for the tag and the lamp */
  since: number;
  last: boolean | null;
}

export const create: MiniFactory = (ctx, seed) => {
  const rig = ctx.world.rigs[STALLS_RIG] as StallsRig;
  let model = new StallsModel(seed);
  let hands: Hands | null = null;
  let naming = false;
  let flash: MiniHud['flash'] = null;
  const wheels: Wheel[] = LETTERS.map((_, i) => ({ angle: 0.2 + i, spin: null, since: 9, last: null }));
  const shot: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 40 };
  const place = (i: number, y: number): THREE.Vector3 => rig.root.localToWorld(new THREE.Vector3(rig.x(i), y, 0.6));

  const aim = (): void => {
    const { aspect } = ctx.camera;
    const wide = aspect >= 1.25;
    // all three stalls beside each other. On a wide window the dock stands at the left and takes a third of it
    const half = wide ? 6.4 : 4.15;
    shot.fov = wide ? 40 : 60;
    const t = Math.tan((shot.fov / 2) * RAD);
    const far = Math.max(half / (t * aspect), 2.5 / t);
    const x = wide ? -far * t * aspect + half - 2.35 : 0;
    const y = wide ? 1.85 : 1.95 - far * t * 0.1;
    rig.root.updateWorldMatrix(true, false);
    rig.root.localToWorld(shot.position.set(x, y + 0.15, far + 0.8));
    rig.root.localToWorld(shot.target.set(x, y, 0.8));
  };

  const turnable = (i: number): boolean => model.canSpin && !naming && !wheels[i].spin;
  const spin = (i: number): void => {
    if (!turnable(i)) return;
    const result = model.spin(i);
    if (!result) return;
    const w = wheels[i];
    const goal = angleOf(result.sector, SECTORS) + (Math.random() - 0.5) * (TAU / SECTORS) * 0.7;
    const to = w.angle + ((((goal - w.angle) % TAU) + TAU) % TAU) + TAU;
    w.spin = { from: w.angle, to, t: 0, result };
    w.last = null;
    ctx.sound('tick');
  };
  const still = (): boolean => wheels.every((w) => !w.spin);
  const name = (i: number): void => {
    if (!naming || !still() || !model.name(i)) return;
    naming = false;
    const { cheat, right } = model;
    const c = LETTERS[cheat];
    flash = { tone: right ? 'right' : 'wrong', text: right ? `Right, stall ${c} is rigged! +${model.points[model.round]} points` : `Stall ${LETTERS[i]} is honest. The rigged one was ${c}.` };
    ctx.sound(right ? 'right' : 'wrong');
  };
  const tap = (i: number): void => (naming ? name(i) : spin(i));

  const draw = (): void => {
    const w = ROUNDS[Math.min(model.round, ROUNDS.length - 1)].winning;
    wheels.forEach((x, i) => {
      rig.setWheel(i, w, x.angle);
      const lamp = model.phase === 'shown' ? (i === model.cheat ? 'cheat' : i === model.named ? 'named' : 'off') : x.last && x.since < 0.7 ? 'win' : 'off';
      rig.setLamp(i, lamp);
    });
  };

  return {
    get shot() {
      aim();
      return shot;
    },
    start() {
      model = new StallsModel(seed);
      naming = false;
      flash = null;
      hands = new Hands({ ...ctx, done: () => model.tokens < TOKENS || model.round > 0 }, ctx.world.dynamic);
      rig.grips.forEach((object, i) => hands!.add({ object, hint: true, enabled: () => naming || turnable(i), onTap: () => tap(i), onRelease: (meant) => meant && !naming && spin(i) }));
      hands.start();
      draw();
    },
    update(dt) {
      wheels.forEach((w, i) => {
        w.since += dt;
        if (!w.spin) return;
        w.spin.t += dt;
        const k = w.spin.t / LONG;
        w.angle = spinning(w.spin.from, w.spin.to, k);
        if (k < 1) return;
        w.angle = w.spin.to % TAU;
        w.last = w.spin.result.win;
        w.since = 0;
        model.count(i, w.last);
        w.spin = null;
        ctx.sound(w.last ? 'ping' : 'thud');
      });
      draw();
      hands?.update(dt);
    },
    hud(): MiniHud {
      const m = model;
      const round = Math.min(m.round, ROUNDS.length - 1);
      const { says } = ROUNDS[round];
      const controls: MiniControl[] = [];
      const labels: SimLabel[] = [];
      let task: string;
      if (m.phase === 'shown') {
        const t = m.tally[m.cheat];
        task = `Stall ${LETTERS[m.cheat]} gave ${t.wins} win${t.wins === 1 ? '' : 's'} in ${t.spins}. An honest wheel does that badly, or worse, ${percent(m.luck(m.cheat))} of the time.`;
        controls.push({ id: 'next', label: round === ROUNDS.length - 1 ? 'Finish' : 'Next round', main: true, run: () => {
          m.next();
          flash = null;
          for (const w of wheels) w.last = null;
        } });
      } else if (naming) {
        task = 'Which stall is rigged? Tap it.';
        LETTERS.forEach((l, i) => controls.push({ id: `s${i}`, label: `Stall ${l}`, keys: KEYS[i], disabled: !still(), run: () => name(i) }));
        controls.push({ id: 'back', label: 'Test some more', disabled: m.tokens < 1, run: () => (naming = false) });
      } else {
        task = m.tokens === 0 ? 'No tokens left. Name the stall that wins too seldom.' : m.canName ? 'Test on, or name the rigged stall now and keep your tokens as points.' : `All three say that ${says} wins. One of them cheats. Tap a wheel to spin it.`;
        LETTERS.forEach((l, i) => controls.push({ id: `s${i}`, label: `Spin ${l}`, repeat: true, keys: KEYS[i], disabled: !m.canSpin, run: () => spin(i) }));
        controls.push({ id: 'name', label: 'Name the cheat', main: true, disabled: !m.canName || !still(), run: () => {
          naming = true;
          ctx.sound('click');
        } });
      }
      wheels.forEach((w, i) => {
        if (m.phase === 'shown') {
          if (i === m.cheat) labels.push({ id: `l${i}`, position: place(i, PRIZE_WHEEL.y + 0.25), text: 'Rigged' });
        } else if (w.last !== null && w.since < 1.2) labels.push({ id: `l${i}`, position: place(i, PRIZE_WHEEL.y + 0.25), text: w.last ? 'Win' : 'No prize' });
      });
      return {
        timeLeft: null,
        progress: m.over ? 1 : (round + (m.phase === 'shown' ? 1 : (TOKENS - m.tokens) / TOKENS / 1.2)) / ROUNDS.length,
        score: m.score,
        round: round + 1,
        task,
        readout: [...m.tally.map((t, i) => ({ label: `Stall ${LETTERS[i]}`, value: `${t.wins} of ${t.spins}`, tone: m.phase === 'shown' && i === m.cheat ? ('ok' as const) : ('plain' as const) })), { label: 'Tokens', value: String(m.tokens) }],
        controls,
        labels,
        flash,
      };
    },
    get over() {
      return model.over;
    },
    get score() {
      return model.score;
    },
    breakdown: (): Points[] => ROUNDS.map((r, i) => ({ label: `Round ${i + 1}, ${r.says} wins: stall ${LETTERS[model.cheats[i]]}, ${STALL_NAMES[model.cheats[i]]}`, points: model.points[i] })),
    stop() {
      hands?.dispose();
      hands = null;
      wheels.forEach((_, i) => {
        rig.setWheel(i, WINNING[2], 0.2 + i);
        rig.setLamp(i, 'off');
      });
    },
  };
};
