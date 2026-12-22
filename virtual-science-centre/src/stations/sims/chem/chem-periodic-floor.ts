// The alkali metals station: the student lifts a piece of lithium, sodium and potassium out of its jar of oil
// with the tongs (drag it from the jar into the trough in front, or touch the jar), watches each react with
// water, then takes electrons from the ledge under the board and places them on each atom's shells, and last
// drops the card with the right prediction for rubidium on the board. The model (chem-periodic-floor.model.ts)
// holds the rules; this file reads the hands, moves the exhibit and reports. Every hand action has a button.
//
// The camera has two views: the troughs for the tests, then the board for the electrons and the prediction.
import * as THREE from 'three';
import type { CameraShot } from '../../../core/types';
import type { GroupRig } from '../../../world/exhibits/chem/chem-periodic-floor';
import { fitShot } from '../../arrows';
import { METALS } from '../../data/chem/chem-periodic-floor';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { GroupModel, written } from './chem-periodic-floor.model';

/** seconds the tongs take to carry a piece from its jar to its trough when the jar is touched or the button pressed */
const CARRY = 0.9;
const ELECTRONS = [1, 2, 8];
const cap = (word: string): string => word[0].toUpperCase() + word.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as GroupRig;
  const model = new GroupModel();
  const hands = new Hands(ctx, ctx.world.dynamic);

  /* the two views, and the one shot the camera follows as it glides between them */
  const troughs = ctx.shot;
  const board: CameraShot = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 40 };
  board.fov = rig.boardShot(board.position, board.target);
  const live: CameraShot = { position: troughs.position.clone(), target: troughs.target.clone(), fov: troughs.fov };
  let aspect = 0;
  let a = troughs;
  let b = board;
  let mix = 0;
  const aim = () => {
    if (aspect !== ctx.camera.aspect) {
      aspect = ctx.camera.aspect;
      a = fitShot(troughs, aspect, 1.65);
      b = fitShot(board, aspect, 1.75);
    }
    const s = mix * mix * (3 - 2 * mix);
    live.position.lerpVectors(a.position, b.position, s);
    live.target.lerpVectors(a.target, b.target, s);
    live.fov = (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * s;
  };

  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const held = new THREE.Vector3();
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  /** the metal in the tongs: carried by hand, or by itself after a touch or a button */
  let inHand = -1;
  let auto: { i: number; t: number } | null = null;
  /** electrons or a card in the hand: which pile or card, and whether it has been moved */
  let token: { kind: 'electrons' | 'card'; k: number; moved: boolean } | null = null;
  let shown = '';
  let refused = 0;
  let sinceTests = 0;
  let wasSolved = false;

  const redraw = () => {
    const key = `${model.tested}|${model.built.map(written)}|${model.atom}|${model.phase}|${model.message}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ tested: model.tested, built: model.built, atom: model.atom, phase: model.phase, message: model.message });
  };
  const drop = (i: number) => {
    if (!model.drop(i)) return;
    ctx.sound('splash');
    ctx.sound(i === 2 ? 'whoosh' : 'hiss');
  };
  const place = (n: number) => {
    const before = model.atom;
    if (!model.place(n)) return;
    ctx.sound(model.atom !== before ? 'right' : 'tick');
  };
  const predict = (k: number) => {
    if (model.predict(k)) ctx.sound('right');
  };
  const free = (i: number) => model.phase === 'test' && model.canDrop(i) && inHand < 0 && !auto;

  rig.jars.forEach((object, i) =>
    hands.add({
      object,
      hint: true,
      enabled: () => free(i) || inHand === i,
      onGrab() {
        inHand = i;
        rig.carryPlane(i, point, normal);
        rig.jarMouth(i, held);
      },
      onDrag(ray) {
        if (inHand === i && onPlane(ray, point, normal, hit)) held.copy(hit);
      },
      onRelease() {
        if (inHand !== i) return;
        inHand = -1;
        const over = rig.troughUnder(held);
        if (over === i) drop(i);
        else if (over >= 0) model.message = `Each metal has its own trough: ${METALS[i].name} goes in the one in front of its jar.`;
        rig.carry(-1, null);
      },
      onTap() {
        if (free(i)) auto = { i, t: 0 };
      },
    }),
  );
  rig.trays.forEach((object, k) =>
    hands.add({
      object,
      hint: true,
      enabled: () => model.phase === 'shells',
      onGrab() {
        token = { kind: 'electrons', k, moved: false };
        rig.boardPlane(point, normal);
        rig.trayAt(k, held);
      },
      onDrag(ray) {
        if (!token || !onPlane(ray, point, normal, hit)) return;
        token.moved = true;
        held.copy(hit);
      },
      onRelease() {
        if (token?.moved && rig.onBoard(held)) place(ELECTRONS[k]);
        token = null;
        rig.setElectrons(0, null);
      },
      onTap: () => place(ELECTRONS[k]),
    }),
  );
  rig.cards.forEach((object, k) =>
    hands.add({
      object,
      hint: true,
      enabled: () => model.phase === 'predict',
      onGrab() {
        token = { kind: 'card', k, moved: false };
        rig.boardPlane(point, normal);
        rig.cardAt(k, held);
      },
      onDrag(ray) {
        if (!token || !onPlane(ray, point, normal, hit)) return;
        token.moved = true;
        held.copy(hit);
      },
      onRelease() {
        if (token?.moved && rig.onBoard(held)) predict(k);
        token = null;
        rig.setCard(null);
      },
      onTap: () => predict(k),
    }),
  );

  // The panel keeps the buttons it is given at the start, so there are always three: what they do follows the stage.
  const controls = (): SimControl[] =>
    ['a', 'b', 'c'].map((id, k) => {
      if (model.phase === 'test')
        return {
          id,
          label: model.tested[k] ? `${cap(METALS[k].name)}: tested` : `Drop ${METALS[k].name} in water`,
          disabled: !free(k),
          run: () => {
            if (free(k)) auto = { i: k, t: 0 };
          },
        };
      if (model.phase === 'shells') return { id, label: `Place ${ELECTRONS[k]} electron${ELECTRONS[k] > 1 ? 's' : ''}`, run: () => place(ELECTRONS[k]) };
      return { id, label: `Choose card ${'ABC'[k]}`, disabled: model.solved, run: () => predict(k) };
    });

  return {
    get shot() {
      aim();
      return live;
    },
    start() {
      rig.effects(true);
      hands.start();
      redraw();
    },
    update(dt) {
      // a piece carried by itself: up out of the jar, across and down into the trough
      if (auto) {
        auto.t += dt / CARRY;
        const s = Math.min(1, auto.t);
        rig.jarMouth(auto.i, from);
        rig.troughAt(auto.i, to);
        held.lerpVectors(from, to, s * s * (3 - 2 * s));
        held.y += Math.sin(s * Math.PI) * 0.12;
        rig.carry(auto.i, held);
        if (s >= 1) {
          drop(auto.i);
          auto = null;
          rig.carry(-1, null);
        }
      } else if (inHand >= 0) rig.carry(inHand, held);

      const was = model.reacting;
      model.update(dt);
      if (model.reacting >= 0) rig.react(model.reacting, model.progress[model.reacting], dt, ctx.reducedMotion);
      else if (was >= 0) {
        rig.clearPiece();
        ctx.sound(was === 2 ? 'pop' : 'ping');
      }
      METALS.forEach((_, i) => rig.setWater(i, model.progress[i]));

      if (token?.kind === 'electrons') rig.setElectrons(token.moved ? ELECTRONS[token.k] : 0, held);
      if (token?.kind === 'card') rig.setCard(token.moved ? held : null);
      if (model.refused !== refused) {
        refused = model.refused;
        ctx.sound('wrong');
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('bell');
      }

      // once the three tests are done, the camera rises to the board
      if (model.phase !== 'test') sinceTests += dt;
      mix = Math.min(1, Math.max(0, mix + (sinceTests > 2 ? dt : -dt) * 0.9));
      aim();
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'One valence electron each: that is why the whole of Group 1 reacts in the same way.';
      if (model.phase === 'test')
        return model.reacting >= 0 || auto || inHand >= 0
          ? 'Watch the metal, and the colour of the water round it.'
          : 'Drag a piece of metal from its jar of oil into the trough in front of it, or touch the jar. Compare how the three react.';
      if (model.phase === 'shells')
        return `Drag 1, 2 or 8 electrons from the ledge onto the board (or touch a pile) to build ${METALS[model.atom].name}, which has ${METALS[model.atom].protons} electrons. The innermost shell fills first.`;
      return 'Drag card A, B or C onto the board (or touch it) to predict how rubidium behaves.';
    },
    readout() {
      if (model.phase === 'test') {
        const done = METALS.filter((_, i) => model.tested[i]).map((m) => m.name);
        return [
          { label: 'Tested in water', value: done.length ? done.join(', ') : 'none yet' },
          { label: 'What you saw', value: model.message || 'Nothing yet: the three metals are still under oil in their jars.' },
          { label: 'Your task', value: 'Drop a piece of each metal into its own trough and compare the three.' },
        ];
      }
      return [
        { label: 'Electronic structures', value: METALS.map((m, i) => `${m.symbol} ${model.built[i].length ? written(model.built[i]) : '?'}`).join('   ') },
        { label: 'On the board', value: model.message },
        {
          label: 'Your task',
          value: model.solved
            ? 'Done: three metals tested, three structures built, rubidium predicted.'
            : model.phase === 'shells'
              ? 'Place every electron of each atom, filling the shells from the inside outwards.'
              : 'Predict rubidium, the next alkali metal down Group 1.',
          tone: model.solved ? ('ok' as const) : ('plain' as const),
        },
      ];
    },
    controls,
    stop() {
      hands.dispose();
      rig.effects(false);
      // set the bench back for the next visitor
      METALS.forEach((_, i) => rig.setWater(i, 0));
      rig.draw({ tested: [false, false, false], built: [[], [], []], atom: 0, phase: 'test', message: '' });
    },
  };
}
