// Half-life station: the student marks five coins as "next to decay", takes hold of the tray and shakes it from
// side to side, then draws the magnetic bar over the tray to lift out every coin that landed heads up (its heads
// side is steel) and drop them in the box. What is left goes on the graph as a point. Then the dice go in from
// their cup, and the brass pointer is slid along the graph to read their half-life.
// Everything is handled on the exhibit; the buttons do the same for anyone who cannot drag.
// The model (power-half-life.model.ts) holds the chances and the counting. Its seed is new on every visit, so
// the student's coins really are unforeseen; the unit tests give it seeds of their own.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import type { HalfLifeRig } from '../../../world/exhibits/power/power-half-life';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, onPlane } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { HL, HalfLifeModel, expected, leftAt, type Kind } from './power-half-life.model';

/** metres of to-and-fro that make one shake, and how far the tray can be pushed either way */
const SHAKE_PATH = 0.7;
const REACH = 0.13;
const OTHER: Record<Kind, Kind> = { coins: 'dice', dice: 'coins' };

interface Piece {
  at: THREE.Vector3;
  turn: THREE.Quaternion;
  from: THREE.Vector3;
  to: THREE.Vector3;
  /** the turn it ends with, and how it spins on the way there */
  end: THREE.Quaternion;
  axis: THREE.Vector3;
  spin: number;
  high: number;
  wait: number;
  time: number;
  /** seconds into its flight; past `time` it lies still */
  t: number;
  /** hanging from the bar: how far from the bar's middle */
  hung: number | null;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as HalfLifeRig;
  const { tray, box, cup, barFrom, barTo } = rig.spots;
  const seed = Math.floor(Math.random() * 1e9);
  let model = new HalfLifeModel(seed);
  const random = rng(seed + 1);
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);

  const pieces: Piece[] = Array.from({ length: HL.n0 }, () => ({ at: new THREE.Vector3(), turn: new THREE.Quaternion(), from: new THREE.Vector3(), to: new THREE.Vector3(), end: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), spin: 0, high: 0, wait: 0, time: 0, t: 1, hung: null }));
  let clock = 0;
  let dirty = true;
  // the tray: how far it is pushed to the side, how far it has travelled in this shake, and the button's own shaking
  let trayX = 0;
  let path = 0;
  let trayHeld = false;
  let grabAt = 0;
  let autoShake = 0;
  let rattle = 0;
  let lastTick = 0;
  // the bar: where it is, and where it is going by itself (null: the hand has it or it rests)
  let barX = barFrom;
  let barHeld = false;
  let barGoal: number | null = null;
  let carrying = 0;
  let pile = 0;
  let pointerHeld = false;
  let lastShake: { decayed: number; of: number } | null = null;
  let curves = { coins: false, dice: false };

  const origin = new THREE.Vector3();
  const dirX = new THREE.Vector3();
  const normal = new THREE.Vector3(0, 1, 0);
  const hit = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const local = new THREE.Vector3();
  /** where along the exhibit's x the pointer is, on a line at height y and depth z */
  const xAt = (ray: THREE.Ray, y: number, z: number) => {
    origin.set(0, y, z);
    rig.root.localToWorld(origin);
    dirX.set(1, 0, 0).transformDirection(rig.root.matrixWorld);
    return alongLine(ray, origin, dirX);
  };

  const flying = () => pieces.some((p) => p.t < p.time + p.wait);
  const still = () => !flying() && carrying === 0 && barX <= barFrom + 0.02;
  const canShake = () => model.canShake && still() && autoShake === 0;
  const canSweep = () => model.phase === 'thrown' && !flying() && barGoal === null;
  const canFill = () => model.phase === 'ready' && still() && !trayHeld && autoShake === 0;
  const canPoint = () => model.kind === 'dice' && model.ready('dice') && still();

  /** Send a piece through the air to a place, landing with a given face up. */
  const toss = (i: number, x: number, y: number, z: number, side: number, high: number, time: number, wait = 0) => {
    const p = pieces[i];
    p.from.copy(p.at);
    p.to.set(x, y, z);
    rig.face(model.kind, side, random() * Math.PI * 2, p.end);
    const a = random() * Math.PI * 2;
    p.axis.set(Math.cos(a), 0, Math.sin(a));
    p.spin = Math.PI * 2 * (1 + Math.floor(random() * 3));
    p.high = high;
    p.time = time;
    p.wait = wait;
    p.t = 0;
    p.hung = null;
    dirty = true;
  };
  /** a face that is not the decayed one */
  const other = () => (model.kind === 'coins' ? 1 : 1 + Math.floor(random() * 5));
  /** Spread everything that is left over the tray, in places drawn afresh each time. */
  const scatter = (high: number, time: number, stagger = 0) => {
    const cells = Array.from({ length: HL.n0 }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    for (let i = 0; i < HL.n0; i++) {
      if (!model.present[i]) continue;
      const cell = cells[i];
      const x = tray.x + (((cell % 20) + 0.5) / 20 - 0.5) * tray.w + (random() - 0.5) * 0.012;
      const z = tray.z + ((Math.floor(cell / 20) + 0.5) / 10 - 0.5) * tray.d + (random() - 0.5) * 0.008;
      toss(i, x, tray.y, z, model.decayed[i] ? 0 : other(), high * (0.6 + random() * 0.6), time * (0.8 + random() * 0.35), (stagger * i) / HL.n0);
    }
  };

  const paint = () => {
    const pts = model.points;
    const show = model.kind === 'dice' && model.ready('dice');
    rig.paint({
      coins: pts.coins,
      dice: pts.dice,
      curveCoins: curves.coins ? (n) => expected('coins', n) : null,
      curveDice: curves.dice ? (n) => expected('dice', n) : null,
      cursor: show ? model.cursor : null,
      cursorAt: show ? leftAt(pts.dice, model.cursor) : null,
    });
  };

  const throwNow = () => {
    const of = model.left;
    const n = model.shake();
    lastShake = { decayed: n, of };
    path = 0;
    ctx.sound('thud');
    scatter(0.24, 0.8);
    if (model.phase === 'ready') plotted();
  };
  /** the count has gone on the graph */
  const plotted = () => {
    model.note();
    if (model.ready('coins') && model.kind === 'coins') curves.coins = true;
    if (model.ready('dice') && model.kind === 'dice') curves.dice = true;
    ctx.sound('ping');
    paint();
  };
  const fill = (kind: Kind) => {
    if (!canFill()) return;
    for (const i of model.marks) rig.setMarked(i, false);
    model.fill(kind);
    if (kind === 'coins') curves.coins = false;
    else {
      curves.dice = false;
      model.cursor = 1;
      rig.setPointer(1);
    }
    lastShake = null;
    pile = 0;
    rig.show(kind, true);
    const [x, y, z] = cup[kind];
    for (const p of pieces) p.at.set(x + (random() - 0.5) * 0.06, y + 0.2, z + (random() - 0.5) * 0.06);
    scatter(0.35, 0.7, 0.8);
    ctx.sound('whoosh');
    paint();
  };
  const mark = (i: number) => {
    const had = model.marks.has(i);
    if (!model.mark(i)) return;
    rig.setMarked(i, !had);
    ctx.sound('click');
  };

  /** The bar goes from one place to another: it lifts every decayed one it passes, and lets go over the box. */
  const moveBar = (to: number) => {
    const a = Math.min(barX, to) - 0.03;
    const b = Math.max(barX, to) + 0.03;
    barX = to;
    if (model.phase === 'thrown' && !flying())
      for (let i = 0; i < HL.n0; i++) {
        if (!model.decayed[i]) continue;
        const p = pieces[i];
        if (p.at.x < a || p.at.x > b) continue;
        model.take(i);
        p.hung = (random() - 0.5) * 0.05;
        p.at.y = tray.y + 0.07;
        carrying++;
        if (clock - lastTick > 0.05) {
          lastTick = clock;
          ctx.sound('tick');
        }
        if ((model.phase as string) === 'ready') plotted();
      }
    if (carrying) {
      dirty = true;
      const drop = barX > box.x - 0.16;
      for (let i = 0; i < HL.n0; i++) {
        const p = pieces[i];
        if (p.hung === null) continue;
        p.at.x = barX + p.hung;
        if (drop) {
          const layer = Math.floor(pile / 60);
          toss(i, box.x + (random() - 0.5) * (box.w - 0.07), box.y + layer * 0.012, box.z + (random() - 0.5) * (box.d - 0.07), 0, 0.02, 0.28);
          pile++;
        }
      }
      if (drop) {
        carrying = 0;
        ctx.sound('thud');
      }
    }
    rig.setBar(barX);
  };
  const letPointerGo = () => {
    const before = model.read;
    if (model.tryRead() && before === null) ctx.sound('right');
    else ctx.sound('click');
    paint();
  };
  const setCursor = (t: number) => {
    model.moveCursor(t);
    rig.setPointer(model.cursor);
    paint();
  };

  hands.add({
    object: rig.trayGrip,
    hint: true,
    enabled: canShake,
    onGrab(ray) {
      trayHeld = true;
      path = 0;
      grabAt = xAt(ray, tray.y, tray.z + tray.d / 2) - trayX;
    },
    onDrag(ray) {
      if (!trayHeld) return;
      const x = Math.max(-REACH, Math.min(REACH, xAt(ray, tray.y, tray.z + tray.d / 2) - grabAt));
      path += Math.abs(x - trayX);
      trayX = x;
      rattle = 1;
      if (path >= SHAKE_PATH && model.canShake) {
        trayHeld = false;
        throwNow();
      }
    },
    onRelease() {
      trayHeld = false;
    },
  });
  hands.add({
    object: rig.floor,
    enabled: () => model.kind === 'coins' && model.shakes === 0 && !model.verdict && still() && model.phase === 'ready',
    onGrab(ray) {
      origin.set(0, tray.y, 0);
      rig.root.localToWorld(origin);
      if (onPlane(ray, origin, normal, hit)) local.copy(hit);
      rig.root.worldToLocal(local);
    },
    onTap() {
      let best = -1;
      let near = 0.05;
      for (let i = 0; i < HL.n0; i++) {
        const d = Math.hypot(pieces[i].at.x - local.x, pieces[i].at.z - local.z);
        if (model.present[i] && d < near) {
          near = d;
          best = i;
        }
      }
      if (best >= 0) mark(best);
    },
  });
  hands.add({
    object: rig.barGrip,
    hint: true,
    enabled: () => (model.phase === 'thrown' || carrying > 0) && !flying() && barGoal === null,
    onGrab(ray) {
      barHeld = true;
      grabAt = xAt(ray, tray.y + 0.15, tray.z) - barX;
    },
    onDrag(ray) {
      if (barHeld) moveBar(Math.max(barFrom, Math.min(barTo, xAt(ray, tray.y + 0.15, tray.z) - grabAt)));
    },
    onRelease() {
      barHeld = false;
    },
  });
  for (const kind of ['coins', 'dice'] as const) hands.add({ object: rig.cups[kind], enabled: () => canFill() && (kind === 'dice' ? model.coinsDone : true) && (kind !== model.kind || model.shakes > 0), onTap: () => fill(kind) });
  hands.add({
    object: rig.pointer,
    hint: true,
    enabled: canPoint,
    onGrab(ray) {
      pointerHeld = true;
      grabAt = xAt(ray, rig.pointerY, rig.pointerZ) - rig.xOfShakes(model.cursor);
    },
    onDrag(ray) {
      setCursor(rig.shakesAt(xAt(ray, rig.pointerY, rig.pointerZ) - grabAt));
    },
    onRelease() {
      pointerHeld = false;
      letPointerGo();
    },
  });

  const percent = (n: number, of: number) => `${n} of ${of} (${Math.round((n / of) * 100)} %)`;

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      model = new HalfLifeModel(seed);
      curves = { coins: false, dice: false };
      rig.show('coins', true);
      for (let i = 0; i < HL.n0; i++) rig.setMarked(i, false);
      const [x, y, z] = cup.coins;
      for (const p of pieces) p.at.set(x, y + 0.2, z);
      scatter(0.3, 0.6, 0.7);
      rig.setPointer(1);
      paint();
      hands.start();
    },
    update(dt) {
      clock += dt;
      /* the tray */
      if (autoShake > 0) {
        autoShake = Math.max(0, autoShake - dt);
        trayX = Math.sin(autoShake * 26) * REACH * 0.8;
        rattle = 1;
        if (autoShake === 0) throwNow();
      } else if (!trayHeld) trayX += (0 - trayX) * Math.min(1, dt * 12);
      if (Math.abs(trayX) < 0.0005 && !trayHeld) trayX = 0;
      rig.setTray(trayX);
      if (rattle > 0 && clock - lastTick > 0.07 && (trayHeld || autoShake > 0)) {
        lastTick = clock;
        ctx.sound('tick');
      }
      /* the bar on its own */
      if (barGoal !== null) {
        const step = dt * (barGoal > barX ? 1.7 : 3.2);
        const next = Math.abs(barGoal - barX) <= step ? barGoal : barX + Math.sign(barGoal - barX) * step;
        moveBar(next);
        if (barX === barGoal) barGoal = barGoal > barFrom && model.phase === 'ready' ? barFrom : null;
      } else if (!barHeld && model.phase === 'ready') {
        if (carrying) barGoal = barTo;
        else if (barX > barFrom) barGoal = barFrom;
      }
      /* the coins and dice */
      const moving = trayX !== 0 || rattle > 0;
      if (dirty || moving) {
        dirty = false;
        for (let i = 0; i < HL.n0; i++) {
          const p = pieces[i];
          if (p.t < p.time + p.wait) {
            dirty = true;
            p.t += dt;
            const k = Math.max(0, Math.min(1, (p.t - p.wait) / p.time));
            p.at.lerpVectors(p.from, p.to, k);
            p.at.y += 4 * p.high * k * (1 - k);
            p.turn.copy(p.end).premultiply(q.setFromAxisAngle(p.axis, (1 - k) * p.spin));
          }
          local.copy(p.at);
          if (p.hung === null && model.present[i]) {
            local.x += trayX;
            if (rattle > 0 && !ctx.reducedMotion) {
              local.x += Math.sin(clock * 61 + i * 1.7) * 0.006 * rattle;
              local.z += Math.cos(clock * 53 + i * 2.3) * 0.006 * rattle;
              local.y += Math.abs(Math.sin(clock * 47 + i)) * 0.012 * rattle;
            }
          }
          rig.setPiece(i, local, p.turn);
        }
        rig.piecesMoved();
        if (rattle > 0) {
          rattle = Math.max(0, rattle - dt * 5);
          dirty = true;
        }
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const n = lastShake;
      if (flying() && !n) return model.kind === 'coins' ? '200 coins go into the tray. Each one stands for an unstable nucleus.' : '200 dice go into the tray. A die decays when it lands six up: a chance of 1 in 6.';
      if (model.wantsMarks) {
        const k = HL.guesses - model.marks.size;
        return `A coin that lands heads up has decayed. Which ones will go first? Press ${k === HL.guesses ? 'five coins' : k === 1 ? 'one more coin' : `${k} more coins`} to mark ${k === 1 ? 'it' : 'them'} red.`;
      }
      if (model.phase === 'thrown') return model.kind === 'coins' ? 'The coins showing heads (gold) have decayed. Draw the magnetic bar across the tray to lift them out: only the heads side is steel.' : 'The dice showing six (gold) have decayed. Draw the magnetic bar across the tray to lift them out.';
      if (model.kind === 'coins') {
        const guess = model.verdict;
        if (model.shakes === 0) return 'Take hold of the yellow grip on the tray and shake it from side to side.';
        if (model.shakes === 1 && guess) return `Of your five marked coins, ${guess.right === 0 ? 'none' : guess.right} decayed: ${guess.right === 2 || guess.right === 3 ? 'about what luck gives' : 'that is luck, not skill'}. Yet of all 200, close to half went. Shake again.`;
        if (!model.ready('coins')) return `About half of the coins that were left went, and seldom exactly half. Shake again: ${HL.need.coins - model.shakes === 1 ? 'one more point' : `${HL.need.coins - model.shakes} more points`} to plot.`;
        return 'About half went at every shake, so the half-life of the coins is one shake. The thick line is the average. Now press the cup of dice: each die has a chance of only 1 in 6.';
      }
      if (!model.coinsDone) return 'Finish the coins first: press their cup to put them back.';
      if (!model.ready('dice')) {
        if (model.shakes === 0) return 'Before you shake: with a chance of 1 in 6, will half of the dice take more shakes to go than half of the coins did, or fewer?';
        return model.shakes < HL.need.dice ? `Shake again: ${HL.need.dice - model.shakes === 1 ? 'one more point' : `${HL.need.dice - model.shakes} more points`} to plot.` : 'More than half are still left. Shake again.';
      }
      if (model.read === null) return 'Slide the brass pointer under the graph to the place where the line of dice comes down to half of 200. That is their half-life.';
      return `Your dice took ${model.read.toFixed(1)} shakes to fall to half. The average for very many dice is 3.8 shakes. No one could say which die would go next, but the half-life could be predicted.`;
    },
    readout() {
      const reading = model.kind === 'dice' && model.ready('dice');
      return [
        { label: model.kind === 'coins' ? 'Coins left' : 'Dice left', value: String(model.present.reduce((n, x) => n + (x ? 1 : 0), 0)) },
        { label: 'Decayed in the last shake', value: lastShake ? percent(lastShake.decayed, lastShake.of) : 'none yet' },
        reading
          ? { label: model.read === null ? 'At the pointer' : 'Half-life of your dice', value: model.read === null ? `${Math.round(leftAt(model.points.dice, model.cursor))} left at ${model.cursor.toFixed(1)} shakes` : `${model.read.toFixed(1)} shakes`, tone: model.read === null ? 'plain' : 'ok' }
          : { label: 'Your marked coins', value: model.verdict ? `${model.verdict.right} of ${model.verdict.marked} went in shake 1` : `${model.marks.size} of ${HL.guesses} marked` },
      ];
    },
    controls() {
      const point = (by: number) => () => {
        setCursor(Math.round((model.cursor + by) * 4) / 4);
        letPointerGo();
      };
      return [
        {
          id: 'mark',
          label: 'Mark a coin',
          disabled: !model.wantsMarks || !still(),
          run: () => {
            let i = Math.floor(random() * HL.n0);
            while (model.marks.has(i)) i = (i + 1) % HL.n0;
            mark(i);
          },
        },
        { id: 'shake', label: 'Shake the tray', disabled: !canShake(), run: () => (autoShake = 0.6) },
        { id: 'sweep', label: 'Draw the bar across', disabled: !canSweep(), run: () => (barGoal = barTo) },
        { id: 'swap', label: model.kind === 'coins' ? 'Put in the dice' : 'Put in the coins', disabled: !canFill() || (model.kind === 'coins' && !model.coinsDone), run: () => fill(OTHER[model.kind]) },
        { id: 'earlier', label: 'Pointer left', disabled: !canPoint() || pointerHeld, run: point(-0.25) },
        { id: 'later', label: 'Pointer right', disabled: !canPoint() || pointerHeld, run: point(0.25) },
      ];
    },
    stop() {
      hands.dispose();
      // leave the table as it was: a tray of coins, tails up, and an empty graph
      for (let i = 0; i < HL.n0; i++) rig.setMarked(i, false);
      rig.show('coins', false);
      for (let i = 0; i < HL.n0; i++) {
        local.set(tray.x + (((i % 20) + 0.5) / 20 - 0.5) * tray.w, tray.y, tray.z + ((Math.floor(i / 20) + 0.5) / 10 - 0.5) * tray.d);
        rig.setPiece(i, local, rig.face('coins', 1, i * 2.4, q));
      }
      rig.piecesMoved();
      rig.setTray(0);
      rig.setBar(barFrom);
      rig.setPointer(0);
      rig.paint({ coins: [HL.n0], dice: [HL.n0], curveCoins: null, curveDice: null, cursor: null, cursorAt: null });
    },
  };
}
