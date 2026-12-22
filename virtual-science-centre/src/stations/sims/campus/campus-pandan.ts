// Pandan station: the student picks a leaf from the plant, crushes it by rubbing the stone roller over it,
// and puts a piece in the cup of each glass tube. Scent particles leave each piece and wander at random
// through the air towards a nose two metres away; the tube on the warm plate gets there first.
// The model (campus-pandan.model.ts) holds the particle motion; this file reads the hands, moves the leaf
// and the roller and shows the particles. The temperature is set by what each tube rests on, a warm plate
// or a chilled stone, so there is no slider. Each hand action also has a button.
import * as THREE from 'three';
import { clamp, damp, lerp } from '../../../core/math';
import { TUBES, type ScentRig, type TubeName } from '../../../world/exhibits/campus/campus-pandan';
import { fittedShot } from '../../arrows';
import { SCENT } from '../../data/campus/campus-pandan';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { STEP, ScentModel, Walkers } from './campus-pandan.model';

const X = new THREE.Vector3(1, 0, 0);
const Zn = new THREE.Vector3(0, 0, 1);
const BOTH: TubeName[] = ['warm', 'cool'];

interface Piece {
  /** on the board, held, on its way to a cup, going back to the board, or in a cup */
  state: 'board' | 'held' | 'fly' | 'back' | 'cup';
  at: THREE.Vector3;
  from: THREE.Vector3;
  t: number;
  tube: TubeName | null;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ScentRig;
  const model = new ScentModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.85);
  const B = TUBES.board;
  const P = TUBES.plant;
  let running = false;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };

  /* ---------- the air in the tubes: there from the start, moving at random ---------- */
  const air: Record<TubeName, Walkers> = { warm: new Walkers(SCENT.warm, 301, SCENT.air).spread(), cool: new Walkers(SCENT.cool, 302, SCENT.air).spread() };
  let airCarry = 0;

  /* ---------- the leaf: on the plant, flying to the board, then lying on it ---------- */
  const plantAt = new THREE.Vector3(P.x, P.y, P.z + 0.1);
  const boardAt = new THREE.Vector3(B.x - 0.23, rig.boardTop + 0.008, B.z);
  const leafAt = plantAt.clone();
  let leafFlat = 0;
  let leafFlight = -1;
  let leafHeld = false;
  let crushShown = 0;
  const carryPlane = new THREE.Vector3(0, 0, B.z);
  const pickLeaf = (): boolean => {
    if (!model.pick()) return false;
    leafFlight = 0;
    leafHeld = false;
    ctx.sound('pop');
    return true;
  };
  hands.add({
    object: rig.leaf,
    hint: true,
    enabled: () => !model.picked,
    onDrag(ray) {
      const p = onPlane(toLocal(ray), carryPlane, Zn, hit);
      if (!p) return;
      leafHeld = true;
      leafAt.set(clamp(p.x, -1.6, 0.4), clamp(p.y, rig.boardTop + 0.02, 1.9), B.z);
    },
    onRelease() {
      if (!leafHeld) return;
      // let go and it drops on to the board
      pickLeaf();
    },
    onTap: () => void pickLeaf(),
  });

  /* ---------- the roller ---------- */
  const rollerLine = new THREE.Vector3(0, rig.boardTop + 0.05, B.z);
  const rest = B.x + B.reach + 0.07;
  let rollerX = rest;
  let rollerTurn = 0;
  let rollerHeld = false;
  let rollerWant = rest;
  /** strokes still to play for the button, and how far along the one now playing is */
  let strokes = 0;
  let strokeT = 0;
  let tickAt = 0;
  const canRub = () => model.picked && leafFlight < 0 && model.crushed < 1;
  const rub = (metres: number) => {
    if (!canRub() || !model.rub(metres)) return;
    tickAt += Math.abs(metres);
    if (tickAt > 0.22) {
      tickAt = 0;
      ctx.sound('tick');
    }
    if (model.crushed >= 1) split();
  };
  hands.add({
    object: rig.roller,
    hint: true,
    enabled: canRub,
    onGrab() {
      rollerHeld = true;
      rollerWant = rollerX;
      strokes = 0;
    },
    onDrag(ray) {
      rollerWant = clamp(alongLine(toLocal(ray), rollerLine, X), B.x - B.reach - 0.07, rest);
    },
    onRelease() {
      rollerHeld = false;
    },
    onTap() {
      if (canRub()) strokes += 1;
    },
  });

  /* ---------- the two pieces of crushed leaf ---------- */
  const pieceHome = [new THREE.Vector3(B.x - 0.125, rig.boardTop + 0.012, B.z), new THREE.Vector3(B.x + 0.125, rig.boardTop + 0.012, B.z)];
  const pieces: Piece[] = pieceHome.map((h) => ({ state: 'board', at: h.clone(), from: h.clone(), t: 0, tube: null }));
  let inPieces = false;
  function split(): void {
    inPieces = true;
    pieces.forEach((p, i) => {
      p.state = 'board';
      p.at.copy(pieceHome[i]);
      p.tube = null;
    });
    ctx.sound('pop');
  }
  const freeTube = (): TubeName | null => BOTH.find((w) => !model.tubes[w].loaded && !pieces.some((p) => p.tube === w)) ?? null;
  const send = (i: number, which: TubeName | null): boolean => {
    const p = pieces[i];
    if (!inPieces || !which || (p.state !== 'board' && p.state !== 'held') || pieces.some((q) => q.tube === which)) return false;
    p.from.copy(p.at);
    p.state = 'fly';
    p.t = 0;
    p.tube = which;
    return true;
  };
  const loadAll = () => {
    pieces.forEach((p, i) => {
      if (p.state === 'board') send(i, freeTube());
    });
    // both go in at the same moment, so the race is fair
    for (const p of pieces) if (p.state === 'fly') p.t = Math.max(p.t, 0);
  };
  pieces.forEach((p, i) =>
    hands.add({
      object: rig.pieces[i],
      hint: i === 0,
      enabled: () => inPieces && (p.state === 'board' || p.state === 'held'),
      onDrag(ray) {
        const q = onPlane(toLocal(ray), carryPlane, Zn, hit);
        if (!q) return;
        p.state = 'held';
        p.at.set(clamp(q.x, -1.6, 0.6), clamp(q.y, rig.boardTop + 0.012, 1.95), B.z);
      },
      onRelease() {
        if (p.state !== 'held') return;
        // let go near a cup and it drops in; anywhere else it goes back to the board
        const near = BOTH.find((w) => Math.hypot(p.at.x - rig.cup[w].x, p.at.y - (rig.cup[w].y + 0.12)) < 0.3 && !model.tubes[w].loaded);
        if (near && send(i, near)) return;
        p.from.copy(p.at);
        p.state = 'back';
        p.t = 0;
      },
      onTap: () => void send(i, freeTube()),
    }),
  );

  const again = () => {
    model.reset();
    inPieces = false;
    leafAt.copy(plantAt);
    leafFlat = 0;
    leafFlight = -1;
    leafHeld = false;
    crushShown = 0;
    strokes = 0;
    pieces.forEach((p, i) => {
      p.state = 'board';
      p.at.copy(pieceHome[i]);
      p.tube = null;
    });
    for (const w of BOTH) {
      rig.setLamp(w, false);
      rig.setScent(w, model.tubes[w].x, model.tubes[w].y, 0);
    }
    ctx.sound('click');
  };

  const to = new THREE.Vector3();
  const draw = (dt: number) => {
    const k = ctx.reducedMotion ? 1 : damp(14, dt);

    /* the leaf */
    if (leafFlight >= 0) {
      leafFlight = Math.min(1, leafFlight + dt / 0.5);
      const e = leafFlight * leafFlight * (3 - 2 * leafFlight);
      leafAt.lerp(boardAt, e);
      leafFlat = Math.max(leafFlat, e);
      if (leafFlight >= 1) {
        leafFlight = -1;
        leafAt.copy(boardAt);
        leafFlat = 1;
      }
    }
    crushShown += (model.crushed - crushShown) * k;
    rig.moveLeaf(leafAt.x, leafAt.y, leafAt.z, leafHeld && !model.picked ? 0.35 : leafFlat, crushShown, !inPieces);

    /* the roller: by hand, or a stroke there and back for each press of the button */
    const before = rollerX;
    if (rollerHeld) {
      rollerX += (rollerWant - rollerX) * (ctx.reducedMotion ? 1 : damp(22, dt));
      // only the part of a pass that is over the leaf crushes it
      if (Math.abs(rollerX - B.x) < B.reach + 0.03) rub(rollerX - before);
    } else if (strokes > 0 && canRub()) {
      const was = strokeT;
      strokeT = Math.min(1, strokeT + dt / 0.36);
      rub(SCENT.stroke * (strokeT - was));
      rollerX = rest - Math.sin(Math.PI * strokeT) * (B.reach * 2 + 0.05);
      if (strokeT >= 1) {
        strokeT = 0;
        strokes -= 1;
      }
    } else {
      strokes = 0;
      strokeT = 0;
      rollerX += (rest - rollerX) * k;
    }
    rollerTurn += (rollerX - before) / 0.05;
    rig.moveRoller(rollerX, rollerTurn);

    /* the pieces */
    pieces.forEach((p, i) => {
      if (p.state === 'fly' || p.state === 'back') {
        p.t = Math.min(1, p.t + dt / (p.state === 'fly' ? 0.55 : 0.3));
        const e = p.t * p.t * (3 - 2 * p.t);
        if (p.state === 'fly' && p.tube) to.copy(rig.cup[p.tube]);
        else to.copy(pieceHome[i]);
        p.at.set(lerp(p.from.x, to.x, e), lerp(p.from.y, to.y, e) + (p.state === 'fly' ? Math.sin(Math.PI * p.t) * 0.3 : 0), lerp(p.from.z, to.z, e));
        if (p.t >= 1) {
          if (p.state === 'fly' && p.tube) {
            p.state = 'cup';
            model.load(p.tube);
            ctx.sound('thud');
          } else p.state = 'board';
        }
      }
      const small = p.state === 'cup' ? 0.4 : p.state === 'fly' ? 1 - 0.6 * p.t : 1;
      rig.movePiece(i, p.at.x, p.at.y, p.at.z, small, inPieces);
    });

    /* the particles */
    airCarry = Math.min(airCarry + dt, 0.25);
    while (airCarry >= STEP) {
      airCarry -= STEP;
      air.warm.step();
      air.cool.step();
    }
    for (const w of BOTH) {
      const t = model.tubes[w];
      rig.setAir(w, air[w].x, air[w].y, air[w].count);
      rig.setScent(w, t.x, t.y, t.count);
    }
  };

  const noticed: Record<TubeName, boolean> = { warm: false, cool: false };
  const tagAt = { warm: new THREE.Vector3(), cool: new THREE.Vector3() };
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyP') pickLeaf();
    else if (e.code === 'KeyR') {
      if (canRub()) strokes += 1;
    } else if (e.code === 'KeyT') loadAll();
    else return;
    e.preventDefault();
  };
  const seconds = (n: number) => `${n.toFixed(1)} s`;
  const tubeLine = (w: TubeName): { value: string; tone?: 'ok' } => {
    const t = model.tubes[w];
    if (t.arrival !== null) return { value: `Scent reached the nose after ${seconds(t.arrival)}`, tone: 'ok' };
    if (t.loaded) return { value: `Scent spreading: ${seconds(t.time)}` };
    return { value: 'Waiting for a piece of leaf' };
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      addEventListener('keydown', onKey);
      draw(0);
    },
    update(dt) {
      model.step(dt);
      draw(dt);
      for (const w of BOTH) {
        const now = model.tubes[w].arrival !== null;
        if (now && !noticed[w]) ctx.sound('ping');
        noticed[w] = now;
        rig.setLamp(w, now);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      // the interface shows this line once, so it covers the whole experiment
      return 'Tap or drag the leaf on the plant, rub the stone roller to and fro over it, then tap each piece or drag it to a cup. Each green dot moves at random.';
    },
    readout() {
      const first = model.first();
      const leaf = !model.picked
        ? 'On the plant'
        : model.crushed < 1
          ? `Crushed: ${Math.round(model.crushed * 100)}%`
          : first
            ? `The scent reached the nose of the ${first} tube first`
            : BOTH.every((w) => model.tubes[w].loaded)
              ? 'A piece is in each tube'
              : 'Crushed. Put a piece in each tube';
      return [
        { label: 'Pandan leaf', value: leaf, tone: first ? ('ok' as const) : ('plain' as const) },
        { label: `Warm tube, air at ${SCENT.warm} °C`, ...tubeLine('warm') },
        { label: `Cool tube, air at ${SCENT.cool} °C`, ...tubeLine('cool') },
      ];
    },
    controls() {
      return [
        { id: 'pick', label: 'Pick a leaf', disabled: model.picked, run: () => void pickLeaf() },
        { id: 'rub', label: 'Rub the leaf', disabled: !canRub(), run: () => void (canRub() && (strokes += 1)) },
        { id: 'load', label: 'Put the pieces in the tubes', disabled: !inPieces || !pieces.some((p) => p.state === 'board'), run: loadAll },
        { id: 'again', label: 'Start again', disabled: !model.picked, run: again },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      for (const w of BOTH) {
        const t = model.tubes[w];
        if (!t.loaded) continue;
        out.push({ id: `nose-${w}`, position: rig.tags[w].getWorldPosition(tagAt[w]), text: seconds(t.arrival ?? t.time), sub: t.arrival !== null ? 'scent reached the nose' : 'spreading' });
      }
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      rig.setLive(false);
    },
  };
}
