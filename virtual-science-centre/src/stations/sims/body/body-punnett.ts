// The Punnett station: the student lifts each parent's two allele tokens into that parent's two gametes
// (drag a token to a gamete ring and let go, or tap it), says how many of the four boxes will hold a short
// plant, then carries copies of the gametes into the boxes of their own column or row (drag from a gamete to
// a box, or tap the gamete). Then they turn the drum's handle: each quarter turn draws one gamete from each
// parent at random and plants a seedling, forty in all. Last, the test cross: a mystery tall plant with a
// short one, twenty seedlings, and the student says the mystery plant's genotype.
// The questions are answered by tapping a chip printed on the board (or the matching button). They are words
// to choose between, not things to handle, so they are the only part of the station that is not an object.
// The panel keeps the buttons it is given at the start and only changes what they say.
// The model (body-punnett.model.ts) holds the rules; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { BoardView, PunnettRig, TokenAt } from '../../../world/exhibits/body/body-punnett';
import { CROSS } from '../../data/body/body-punnett';
import { fittedShot } from '../../arrows';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { PREDICTIONS, PunnettModel, VERDICTS, tally, verdictReason, type Allele } from './body-punnett.model';

/** how fast a token closes on the place it is going to */
const EASE = 14;
const STEP = (Math.PI * 2) / CROSS.perTurn;

interface Copy {
  allele: Allele;
  x: number;
  y: number;
  tx: number;
  ty: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PunnettRig;
  const model = new PunnettModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  /** the four loose alleles: parent 1's T and t, then parent 2's. Where each is and where it is going */
  const loose = [0, 1, 2, 3].map((k) => {
    const [x, y] = rig.home(k >> 1, k % 2);
    return { allele: model.alleles((k >> 1) as 0 | 1)[k % 2], x, y, tx: x, ty: y };
  });
  const copies: Copy[] = [];
  let held: { k: number; x: number; y: number; moved: boolean } | null = null;
  let running = false;
  let nudge = '';
  let dirty = true;
  let wasSolved = false;
  let crankAngle = 0;
  /** radians the handle has still to spin after a press of the button */
  let spin = 0;
  /** radians turned by hand since the last seedling */
  let wound = 0;
  let turner: Turner | null = null;
  const list: TokenAt[] = [];

  const parentOf = (k: number): 0 | 1 => (k >> 1) as 0 | 1;
  const alleleOf = (k: number): 0 | 1 => (k % 2) as 0 | 1;
  const name = (p: number): string => `parent ${p + 1}`;

  /** Lift a loose allele into a gamete. */
  const place = (k: number, toParent: 0 | 1, slot: 0 | 1) => {
    const result = model.place(parentOf(k), alleleOf(k), toParent, slot);
    if (result === 'ok') {
      [loose[k].tx, loose[k].ty] = rig.slot(toParent, slot);
      nudge = '';
      ctx.sound('pop');
    } else {
      [loose[k].tx, loose[k].ty] = rig.home(parentOf(k), alleleOf(k));
      if (result === 'other') nudge = `That gamete belongs to ${name(toParent)}. This allele is ${name(parentOf(k))}’s: it goes into one of ${name(parentOf(k))}’s own gametes.`;
      else if (result === 'taken') nudge = 'That gamete already has its allele. A gamete carries only one allele of the pair: put this one in the other gamete.';
      if (result !== 'no') ctx.sound('wrong');
    }
    dirty = true;
  };
  /** Carry a copy of gamete k's allele into a box, starting from (x, y). */
  const drop = (k: number, box: number, x: number, y: number) => {
    const p = parentOf(k);
    const slot = model.where[p][alleleOf(k)] as 0 | 1;
    const result = model.drop(p, slot, box);
    if (result === 'ok') {
      const [tx, ty] = rig.spot(box, p);
      copies.push({ allele: loose[k].allele, x, y, tx, ty });
      nudge = '';
      ctx.sound(model.genotypeIn(box) ? 'pop' : 'click');
    } else if (result === 'line') {
      nudge = p === 0 ? 'Parent 1’s gametes head the columns: a copy of this gamete goes into a box in its own column.' : 'Parent 2’s gametes head the rows: a copy of this gamete goes into a box in its own row.';
      ctx.sound('wrong');
    } else if (result === 'taken') nudge = `That box already has its allele from ${name(p)}. Each box gets one gamete from each parent.`;
    dirty = true;
  };
  const answer = (i: number) => {
    if (!running) return;
    if (model.phase === 'predict') {
      model.predict(PREDICTIONS[i]);
      ctx.sound('click');
    } else if (model.phase === 'ready') {
      model.startTest();
      ctx.sound('whoosh');
    } else if (model.phase === 'verdict') {
      const g = VERDICTS[i];
      if (model.say(g)) nudge = '';
      else {
        nudge = verdictReason(g, model.counts);
        ctx.sound('wrong');
      }
    } else return;
    dirty = true;
  };
  /** One more seedling from the drum, or several. */
  const plant = (n: number) => {
    const added = model.plant(n);
    if (!added) return;
    ctx.sound(model.phase === 'ready' || model.phase === 'verdict' ? 'bell' : 'tick');
    nudge = '';
    dirty = true;
  };
  /** The button that does the next piece of handling. */
  const next = () => {
    if (!running) return;
    if (model.phase === 'gametes') {
      const n = model.nextLoose;
      if (n) place(n[0] * 2 + n[1], n[0], n[2]);
    } else if (model.phase === 'boxes') {
      const n = model.nextCopy;
      if (!n) return;
      const k = n[0] * 2 + model.where[n[0]].indexOf(n[1]);
      drop(k, n[2], loose[k].x, loose[k].y);
    } else if (model.phase === 'ready') answer(0);
  };

  for (let k = 0; k < 4; k++) {
    hands.add({
      object: rig.grips[k],
      hint: true,
      enabled: () => (model.phase === 'gametes' ? model.where[parentOf(k)][alleleOf(k)] < 0 : model.phase === 'boxes'),
      onGrab() {
        held = { k, x: loose[k].x, y: loose[k].y, moved: false };
      },
      onDrag(ray) {
        if (!held) return;
        const p = onPlane(toLocal(ray), rig.carry.point, rig.carry.normal, hit);
        if (!p) return;
        held.moved = true;
        held.x = THREE.MathUtils.clamp(p.x, rig.carry.minX, rig.carry.maxX);
        held.y = THREE.MathUtils.clamp(p.y, rig.carry.minY, rig.carry.maxY);
      },
      onRelease() {
        const h = held;
        held = null;
        if (!h || !h.moved) return;
        if (model.phase === 'gametes') {
          // the token itself was carried: it goes into the gamete it was let go over, or back to its parent
          loose[k].x = h.x;
          loose[k].y = h.y;
          const s = rig.slotAt(h.x, h.y);
          if (s) place(k, s[0], s[1]);
          else [loose[k].tx, loose[k].ty] = rig.home(parentOf(k), alleleOf(k));
        } else if (model.phase === 'boxes') {
          const box = rig.boxAt(h.x, h.y);
          if (box >= 0) drop(k, box, h.x, h.y);
        }
      },
      onTap() {
        if (model.phase === 'gametes') {
          const p = parentOf(k);
          place(k, p, model.gametes[p][0] === null ? 0 : 1);
        } else if (model.phase === 'boxes') {
          const p = parentOf(k);
          const box = model.nextBoxFor(p, model.where[p][alleleOf(k)] as 0 | 1);
          if (box >= 0) drop(k, box, loose[k].x, loose[k].y);
        }
      },
    });
  }
  rig.chips.forEach((chip, i) => {
    hands.add({
      object: chip,
      enabled: () => model.phase === 'predict' || model.phase === 'verdict' || model.phase === 'ready',
      onTap: () => answer(i),
    });
  });
  hands.add({
    object: rig.crank,
    hint: true,
    enabled: () => model.phase === 'drum' || model.phase === 'test',
    onGrab(ray) {
      const f = rig.crankFrame();
      turner = new Turner(f.centre.clone(), f.axis.clone(), f.zero.clone());
      turner.grab(ray);
    },
    onDrag(ray) {
      if (!turner) return;
      const d = turner.drag(ray);
      crankAngle += d;
      // either way round counts: each quarter turn draws a gamete from each parent and plants a seedling
      wound += Math.abs(d);
      while (wound >= STEP) {
        wound -= STEP;
        plant(1);
      }
    },
    onRelease() {
      turner = null;
    },
  });

  const chipWords = (): string[] => {
    if (model.phase === 'predict') return PREDICTIONS.map((n) => `${n} of 4`);
    if (model.phase === 'ready') return ['Start the test cross'];
    if (model.phase === 'verdict' || model.phase === 'done') return VERDICTS.map((g) => g);
    return [];
  };
  const view = (): BoardView => {
    const n = model.counts;
    const drumOn = model.phase === 'drum' || model.phase === 'ready' || model.testing;
    const of = model.seedlings.length;
    const share = model.testing ? 0.5 : 0.25;
    const total = model.sequence.length;
    const full = model.offspring.length === 4;
    const sq = tally(model.offspring);
    return {
      testing: model.testing,
      filled: model.gametes.map((g) => g.map((a) => a !== null)),
      boxes: [0, 1, 2, 3].map((i) => model.genotypeIn(i)),
      ratio: !model.testing && full ? `${sq.tall} tall : ${sq.short} short` : model.solved ? '1 tall : 1 short' : '',
      question:
        model.phase === 'predict' ? 'Short plants in the 4 boxes?' : model.phase === 'verdict' ? 'The mystery plant is…' : model.solved ? 'The mystery plant is Tt' : '',
      chips: chipWords(),
      picked: model.solved ? VERDICTS.indexOf(CROSS.mystery) : -1,
      tally: drumOn ? { tall: n.tall, short: n.short, of, expected: of === total && (!model.testing || model.solved) ? `expected: about ${total * (1 - share)} and ${total * share}` : `${of} of ${total} planted` } : null,
      known: model.solved,
    };
  };

  const paint = () => {
    list.length = 0;
    if (!model.testing) {
      for (let k = 0; k < 4; k++) {
        const t = loose[k];
        // while a loose allele is carried it follows the hand; a gamete stays put while a copy of it is carried
        if (held?.k === k && held.moved && model.phase === 'gametes') list.push({ allele: t.allele, x: held.x, y: held.y });
        else list.push({ allele: t.allele, x: t.x, y: t.y });
        rig.setGrip(k, t.x, t.y);
      }
      for (const c of copies) list.push({ allele: c.allele, x: c.x, y: c.y });
      if (held?.moved && model.phase === 'boxes') list.push({ allele: loose[held.k].allele, x: held.x, y: held.y });
    }
    rig.tokens(list);
  };

  const task = (): string => {
    const n = model.counts;
    switch (model.phase) {
      case 'gametes':
        return 'Lift each allele into a gamete: one of the pair in each.';
      case 'predict':
        return 'Say first: how many of the 4 boxes will hold a short plant?';
      case 'boxes':
        return `You said ${model.prediction} of 4. Fill the boxes: one gamete from each parent.`;
      case 'drum':
        return `${model.predictionRight ? 'As you said' : 'Not as you said'}: 1 box in 4 is short (tt). Now turn the drum: ${CROSS.seedlings} seedlings.`;
      case 'ready':
        return `${n.tall} tall, ${n.short} short: close to 3 : 1, not exactly. It is chance. Now start the test cross.`;
      case 'test':
        return `Turn the drum: ${CROSS.testSeedlings} seedlings of mystery tall plant × short plant.`;
      case 'verdict':
        return `${n.tall} tall, ${n.short} short. What is the mystery plant’s genotype?`;
      default:
        return `It is Tt: about half of its offspring are short (${n.short} of ${CROSS.testSeedlings} here).`;
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      hands.start();
      dirty = true;
    },
    update(dt) {
      const ease = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * EASE);
      for (const t of [...loose, ...copies]) {
        t.x += (t.tx - t.x) * ease;
        t.y += (t.ty - t.y) * ease;
      }
      if (spin > 0) {
        const d = Math.min(spin, dt * 9);
        spin -= d;
        crankAngle -= d;
      }
      rig.turnCrank(crankAngle);
      if (dirty) {
        dirty = false;
        rig.draw(view());
        rig.seedlings(model.seedlings);
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('right');
      }
      paint();
      hands.update(dt);
    },
    get solved() {
      return wasSolved;
    },
    hint() {
      if (nudge) return nudge;
      switch (model.phase) {
        case 'gametes':
          return 'Drag an allele token to one of its parent’s two gamete rings and let go, or tap the token. T is the large purple token and t the small yellow one.';
        case 'predict':
        case 'verdict':
          return 'Tap one of the blue chips on the board to answer, or use the buttons.';
        case 'boxes':
          return 'Drag from a gamete to a box in its own column or row and let go, or tap the gamete. Each box needs one gamete from each parent.';
        case 'ready':
          return 'Tap the blue card on the board, or use the button, to put the mystery tall plant and a short plant on the drum.';
        case 'done':
          return 'A test cross with a short plant (tt) shows which alleles a tall plant carries.';
        default:
          return 'Drag the red handle of the drum round and round: each quarter turn draws one gamete from each parent at random and plants a seedling. This board’s draws are a fixed sequence; a real cross would vary.';
      }
    },
    readout() {
      const n = model.counts;
      const sq = tally(model.offspring);
      const planted = model.seedlings.length;
      let offspring = 'None yet';
      if (model.phase === 'boxes') offspring = `${model.offspring.length} of 4 boxes filled`;
      else if (model.phase === 'drum' || model.phase === 'ready') offspring = `Square: ${sq.TT} TT : ${sq.Tt} Tt : ${sq.tt} tt. Drum: ${n.tall} tall, ${n.short} short of ${planted}`;
      else if (model.testing) offspring = `${n.tall} tall, ${n.short} short of ${planted} seedlings`;
      return [
        { label: 'Cross', value: model.testing ? 'Mystery tall × short (tt)' : 'Tall (Tt) × tall (Tt)' },
        { label: 'Offspring', value: offspring },
        { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const asking = model.phase === 'predict' || model.phase === 'verdict';
      const early = model.phase === 'gametes' || model.phase === 'predict' || model.phase === 'boxes';
      const says = early ? PREDICTIONS.map((n) => `${n} of 4`) : VERDICTS.map((g) => `It is ${g}`);
      return [
        {
          id: 'next',
          label: model.phase === 'gametes' ? 'Next allele' : model.phase === 'ready' ? 'Start test cross' : 'Next gamete',
          disabled: !(model.phase === 'gametes' || model.phase === 'boxes' || model.phase === 'ready'),
          run: next,
        },
        {
          id: 'crank',
          label: 'Turn the drum',
          disabled: !(model.phase === 'drum' || model.phase === 'test'),
          run: () => {
            if (!running) return;
            spin += Math.PI * 2;
            plant(CROSS.perPress);
          },
        },
        ...[0, 1, 2].map((i) => ({ id: `say-${i}`, label: says[i], disabled: !asking, run: () => answer(i) })),
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      held = null;
      turner = null;
      copies.length = 0;
      // the board goes back to how it stands when nobody is using it
      const fresh = new PunnettModel();
      rig.draw({ testing: false, filled: fresh.gametes.map((g) => g.map((a) => a !== null)), boxes: [null, null, null, null], ratio: '', question: '', chips: [], picked: -1, tally: null, known: false });
      rig.seedlings([]);
      rig.tokens([0, 1, 2, 3].map((k) => ({ allele: loose[k].allele, x: rig.home(k >> 1, k % 2)[0], y: rig.home(k >> 1, k % 2)[1] })));
      for (let k = 0; k < 4; k++) rig.setGrip(k, ...rig.home(k >> 1, k % 2));
      rig.turnCrank(0);
    },
  };
}
