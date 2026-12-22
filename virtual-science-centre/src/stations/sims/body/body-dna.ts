// The DNA station: the student lifts nucleotide blocks from the rack and slots them into the gaps under the
// top strand (drag a block with the mouse or a finger to a gap and let go, or tap a block to try it in the
// next gap). A block goes in only opposite its partner: its shape fits no other base, and a block that does
// not fit goes back to the rack. Half-way along the student says, by tapping a block on the rack, which base
// the finished stretch will have exactly as many of as it has A; at the end the counter shows as many A as T
// and as many C as G.
// The panel keeps the buttons it is given at the start and only changes what they say, so the four block
// buttons read "Try …" while building and "Say …" while the question is asked.
// The model (body-dna.model.ts) holds the rule; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import type { DnaRig, LooseBlock } from '../../../world/exhibits/body/body-dna';
import type { Base } from '../../../world/body/layout';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { BASES, BASE_NAMES, DnaModel, GUESSES, TEMPLATE, countBases, type Guess } from './body-dna.model';

/** seconds a block takes from the rack to a gap */
const FLIGHT = 0.45;
/** seconds after the question appears before an answer counts, so that a hurried second tap is not taken for one */
const PAUSE = 0.7;
const isGuess = (b: Base): b is Guess => (GUESSES as readonly Base[]).includes(b);

interface Flight {
  base: Base;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  /** what happens when it arrives: it stays in its gap, it is turned away, or it is back on the rack */
  then: 'fit' | 'refuse' | 'home';
  slot: number;
  /** seconds it has spent rattling at a gap it does not fit */
  rattle: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DnaRig;
  const model = new DnaModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const tag = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  /** the gaps whose blocks have landed */
  const landed = TEMPLATE.map(() => false);
  const flights: Flight[] = [];
  const blocks: LooseBlock[] = [];
  let held: { base: Base; at: THREE.Vector3; moved: boolean } | null = null;
  let running = false;
  let nudge = '';
  let wasSolved = false;
  /** seconds for which the question has been asked */
  let asked = 0;
  const travel = ctx.reducedMotion ? 0.12 : FLIGHT;

  const home = (base: Base, from: THREE.Vector3) => {
    flights.push({ base, from: from.clone(), to: rig.rackAt(base, new THREE.Vector3()), t: 0, then: 'home', slot: -1, rattle: 0 });
  };
  /** Try a block in a gap, starting from where the block is now. */
  const tryIn = (slot: number, base: Base, from: THREE.Vector3) => {
    const result = model.offer(slot, base);
    if (result === 'fits') {
      nudge = '';
      flights.push({ base, from: from.clone(), to: rig.slotAt(slot, new THREE.Vector3()), t: 0, then: 'fit', slot, rattle: 0 });
    } else if (result === 'wrong') {
      const above = TEMPLATE[slot];
      nudge = `${base} will not go in opposite ${above}: the shapes do not fit. Which block fits ${BASE_NAMES[above]} (${above})?`;
      const to = rig.slotAt(slot, new THREE.Vector3());
      to.y -= 0.11;
      to.z += 0.1;
      flights.push({ base, from: from.clone(), to, t: 0, then: 'refuse', slot, rattle: 0 });
    } else {
      home(base, from);
    }
  };
  /** While the question is asked, picking a block is the answer. */
  const say = (base: Base) => {
    if (asked < PAUSE) return;
    if (!isGuess(base)) {
      nudge = 'Pick one of the other three: T, C or G.';
      return;
    }
    model.answer(base);
    nudge = '';
    ctx.sound('click');
  };
  /** A tap or a button: the block goes from the rack to the next gap, or is the answer to the question. */
  const pick = (base: Base) => {
    if (!running || model.complete) return;
    if (model.asking) say(base);
    else {
      ctx.sound('click');
      tryIn(model.nextEmpty, base, rig.rackAt(base, hit));
    }
  };

  for (const base of BASES) {
    hands.add({
      object: rig.rack[base],
      // all four glow until they have been handled: a ring on one of them alone would give the first pair away
      hint: true,
      enabled: () => !model.complete,
      onGrab() {
        // while the question is asked the blocks stay on the rack: a tap on one is the answer
        held = model.asking ? null : { base, at: rig.rackAt(base, new THREE.Vector3()), moved: false };
      },
      onDrag(ray) {
        if (!held) return;
        const p = onPlane(toLocal(ray), rig.carry.point, rig.carry.normal, hit);
        if (!p) return;
        held.moved = true;
        // carried by the middle of the block, a little below its shaped edge
        held.at.set(THREE.MathUtils.clamp(p.x, rig.carry.minX, rig.carry.maxX), THREE.MathUtils.clamp(p.y + 0.1, rig.carry.minY, rig.carry.maxY), rig.carry.point.z);
      },
      onRelease() {
        if (!held) return;
        const h = held;
        held = null;
        if (!h.moved) return;
        // let go under a gap and it is tried there; anywhere else it goes back to the rack
        const slot = rig.slotNear(h.at.x, h.at.y);
        if (slot >= 0 && model.built[slot] === null) tryIn(slot, h.base, h.at);
        else home(h.base, h.at);
      },
      onTap() {
        pick(base);
      },
    });
  }

  const paint = () => {
    blocks.length = 0;
    model.built.forEach((b, i) => {
      if (!b || !landed[i]) return;
      rig.slotAt(i, hit);
      blocks.push({ base: b, x: hit.x, y: hit.y, z: hit.z });
    });
    for (const f of flights) {
      const s = THREE.MathUtils.smootherstep(f.t, 0, 1);
      hit.lerpVectors(f.from, f.to, s);
      // a block that does not fit rattles against the base above it
      const tilt = f.then === 'refuse' && f.t >= 1 ? Math.sin(f.rattle * 38) * 0.16 : 0;
      blocks.push({ base: f.base, x: hit.x, y: hit.y + Math.sin(s * Math.PI) * 0.05, z: hit.z, tilt });
    }
    if (held?.moved) blocks.push({ base: held.base, x: held.at.x, y: held.at.y, z: held.at.z });
    rig.show(blocks);
  };

  const task = (): string => {
    if (model.solved) {
      const n = model.counts;
      return `${model.guessRight ? 'As you said' : 'Not as you said'}: A = T (${n.A} each) and C = G (${n.C} each). A pairs only with T, and C only with G.`;
    }
    if (model.asking) return 'Say first: the finished stretch will have exactly as many A as which base? Tap its block.';
    if (model.guess) return `You said as many A as ${model.guess}. Finish the strand and read the counter.`;
    return 'Build the second strand: slot a block into each gap. Only one kind fits each base.';
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      rig.draw(model.counts, false);
      paint();
    },
    update(dt) {
      asked = model.asking ? asked + dt : 0;
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        if (f.t < 1) {
          f.t = Math.min(1, f.t + dt / travel);
          if (f.t < 1) continue;
          if (f.then === 'fit') {
            landed[f.slot] = true;
            flights.splice(i, 1);
            ctx.sound('pop');
            rig.draw(model.counts, model.complete);
          } else if (f.then === 'refuse') ctx.sound('wrong');
          else flights.splice(i, 1);
        } else if (f.then === 'refuse') {
          f.rattle += dt;
          if (f.rattle > (ctx.reducedMotion ? 0.2 : 0.55)) {
            flights.splice(i, 1);
            home(f.base, f.to);
          }
        }
      }
      if (model.solved && !wasSolved && flights.length === 0) {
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
      if (model.asking) return 'Tap the T, C or G block on the rack to give your answer. Then go on building to find out.';
      return 'Drag a block from the rack up to a gap and let go, or tap a block to try it in the next gap. A block that does not fit goes back to the rack.';
    },
    readout() {
      const n = model.counts;
      // three tiles, so that the panel stays one row high and the bench stays in view
      return [
        { label: model.complete ? 'Bases on the finished stretch' : 'Bases on the stretch so far', value: `A ${n.A} · T ${n.T} · C ${n.C} · G ${n.G}` },
        { label: 'Pairs made', value: `${model.placed} of ${TEMPLATE.length}${model.refused ? ` · ${model.refused} would not fit` : ''}` },
        { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const asking = model.asking;
      return BASES.map((b) => ({
        id: `block-${b}`,
        label: asking ? `Say ${b}` : `Try ${b}`,
        disabled: model.complete || (asking && (asked < PAUSE || !isGuess(b))),
        run: () => pick(b),
      }));
    },
    labels(): SimLabel[] {
      if (!running || model.complete || model.asking) return [];
      const next = model.nextEmpty;
      rig.slotAt(next, hit);
      hit.y -= 0.34;
      return [{ id: 'next', position: rig.toWorld(hit, tag), text: 'Next gap', sub: `opposite ${TEMPLATE[next]}` }];
    },
    stop() {
      running = false;
      hands.dispose();
      held = null;
      flights.length = 0;
      rig.setLive(false);
      rig.show([]);
      rig.draw(countBases([...TEMPLATE]), false);
    },
  };
}
