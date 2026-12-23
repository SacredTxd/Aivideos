// Breathing roots: the student plants each of four sets of roots under a model tree in a tank of mud, watches the
// oxygen in the air inside them settle, pushes the tree over against a scale of degrees, and covers the roots' pores
// with wax or with the tide. Then they plant the roots that do both jobs best.
// The model (mangrove-breathing-roots.model.ts) holds the oxygen and the readings; this file reads the hands. The
// roots, the brush, the gate and the trunk are all taken hold of, so there is no slider. Each has a button too.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { AIRY, IDLE_TANK, pegAt, type AiryRig } from '../../../world/exhibits/mangrove/mangrove-breathing-roots';
import { LocalRay, unhint } from '../../../world/mangrove/benchwork';
import { fittedShot, ForceArrow } from '../../arrows';
import { Hands, type Handle } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { AERIAL, LEAN, NAME, ROOTS, RootsModel, TANK, type Root } from './mangrove-breathing-roots.model';

const SHORT: Record<Root, string> = { plain: 'ordinary', pencil: 'pencil', knee: 'knee', prop: 'prop' };
/** how far the hand moves for the full steady push, in metres */
const PULL = 0.16;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AiryRig;
  const model = new RootsModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8);
  const local = new LocalRay(rig.root);
  const A = AIRY;
  const K = A.tank;
  const home = new THREE.Vector3(K.x, K.mud, A.z);
  let running = false;
  let arrow: ForceArrow | null = null;

  /* ---- the four sets of roots: each is on its peg, in the hand, or on its way ---- */
  const sets = ROOTS.map((r) => ({ r, at: new THREE.Vector3(...pegAt(r)), size: A.small as number, held: false, dx: 0, dy: 0 }));
  let first: Handle | null = null;
  const plant = (r: Root): void => {
    if (!model.plant(r)) return;
    if (first) first = unhint(hands, first);
    lean = 0;
    push = 0;
    ctx.sound('thud');
  };

  /* ---- the push: how hard, from -1 to 1 of the steady push ---- */
  let push = 0;
  let pushing = false;
  let grabX = 0;
  let held = 0;
  /** a push given by the button runs by itself for this long */
  let auto = 0;
  let lean = -14;

  /* ---- the gate and the brush ---- */
  let gateGoal = 0;
  let gate = 0;
  let water = 0;
  let brushAt: THREE.Vector3 | null = null;
  let gateGrab = 0;
  /** a stroke of the brush given by the button */
  let stroke = 0;

  const wax = (on: boolean): void => {
    if (model.wax(on)) ctx.sound(on ? 'pop' : 'whoosh');
  };

  for (const s of sets) {
    const handle = hands.add({
      object: rig.grips[s.r],
      hint: s.r === 'plain',
      // the set under the tree stays there until another takes its place
      enabled: () => model.planted !== s.r,
      onGrab(ray) {
        const p = local.onZ(ray, A.carryZ);
        if (p) {
          s.dx = s.at.x - p.x;
          s.dy = s.at.y - p.y;
        }
      },
      onDrag(ray) {
        const p = local.onZ(ray, A.carryZ);
        if (!p) return;
        s.held = true;
        s.at.set(p.x + s.dx * 0.5, Math.max(A.top + 0.1, p.y + s.dy * 0.5), A.carryZ);
      },
      onRelease() {
        if (!s.held) return;
        s.held = false;
        const over = Math.abs(s.at.x - K.x) < K.half + 0.12;
        if (over) plant(s.r);
        else ctx.sound('click');
      },
      onTap: () => plant(s.r),
    });
    first ??= handle;
  }
  hands.add({
    object: rig.trunk,
    enabled: () => !!model.planted,
    onGrab(ray) {
      const p = local.onZ(ray, A.z);
      grabX = p ? p.x : K.x;
      pushing = true;
      auto = 0;
    },
    onDrag(ray) {
      const p = local.onZ(ray, A.z);
      if (p) push = clamp((p.x - grabX) / PULL, -1, 1);
    },
    onRelease() {
      pushing = false;
      push = 0;
    },
    onTap: () => (auto = 1.5),
  });
  hands.add({
    object: rig.gate,
    onGrab(ray) {
      const p = local.onZ(ray, A.z);
      gateGrab = (p ? p.y : 0) - gate * A.gate.travel;
    },
    onDrag(ray) {
      const p = local.onZ(ray, A.z);
      if (p) gate = gateGoal = clamp((p.y - gateGrab) / A.gate.travel, 0, 1);
    },
    onTap: () => (gateGoal = gateGoal > 0.5 ? 0 : 1),
  });
  hands.add({
    object: rig.brush,
    enabled: () => !!model.planted && AERIAL[model.planted],
    onDrag(ray) {
      const p = local.onZ(ray, A.carryZ + 0.04);
      if (!p) return;
      brushAt = new THREE.Vector3(p.x, Math.max(A.top + 0.05, p.y), A.carryZ + 0.04);
      if (Math.abs(p.x - K.x) < K.half && p.y > K.mud - 0.06 && p.y < K.mud + 0.36) wax(true);
    },
    onRelease: () => (brushAt = null),
    onTap: () => (stroke = 1),
  });

  /* ---- what is shown ---- */
  const target = new THREE.Vector3();
  let stamp = '';
  const show = (dt: number): void => {
    const still = ctx.reducedMotion;
    const k = still ? 1 : damp(11, dt);
    for (const s of sets) {
      if (!s.held) {
        const inMud = model.planted === s.r;
        if (inMud) target.copy(home);
        else target.set(...pegAt(s.r));
        s.at.lerp(target, dt ? k : 1);
        s.size += ((inMud ? 1 : A.small) - s.size) * (dt ? k : 1);
      } else s.size += (0.7 - s.size) * k;
      rig.setRoot(s.r, s.at.x, s.at.y, s.at.z, s.size);
    }
    rig.setWax(model.waxed ? model.planted : null);
    // the trunk: with no roots it has fallen against the glass
    const goal = model.planted ? push * LEAN[model.planted] : -14;
    lean += (goal - lean) * (still || !dt ? 1 : damp(9, dt));
    rig.setTrunk(lean);
    gate += (gateGoal - gate) * k;
    water += (gate - water) * (still || !dt ? 1 : damp(2.4, dt));
    rig.setGate(gate);
    rig.setWater(water);
    if (stroke > 0) {
      const f = 1 - stroke;
      rig.setBrush([K.x + 0.5 * Math.cos(f * Math.PI * 2.2), K.mud + 0.12 + 0.05 * Math.sin(f * 20), A.carryZ + 0.04]);
    } else rig.setBrush(brushAt ? [brushAt.x, brushAt.y, brushAt.z] : null);
    if (arrow) {
      const force = Math.abs(push) * TANK.push;
      if (force > 0.2) {
        const side = Math.sign(push);
        // it points the way the hand pushes, with its tip at the trunk
        const len = 0.09 + 0.05 * force;
        rig.root.updateWorldMatrix(true, false);
        const tip = target.set(K.x + Math.sin((lean * Math.PI) / 180) * 0.24 - side * 0.03, K.mud + 0.24, A.z + 0.05);
        const from = tip.clone().setX(tip.x - side * len).applyMatrix4(rig.root.matrixWorld);
        const dir = new THREE.Vector3(side, 0, 0).transformDirection(rig.root.matrixWorld);
        arrow.set(from, dir, len);
      } else arrow.object.visible = false;
    }
    const now = `${model.planted}${model.oxygen.toFixed(1)}${model.cover}${model.trace.length}${Object.keys(model.air).length}${Object.keys(model.lean).length}`;
    if (now !== stamp) {
      stamp = now;
      rig.draw({ planted: model.planted, oxygen: model.oxygen, cover: model.cover, open: model.open, trace: model.trace, air: model.air, lean: model.lean });
    }
  };

  const tagAt = new THREE.Vector3();
  const next = (list: Partial<Record<Root, number>>): Root[] => ROOTS.filter((r) => list[r] === undefined);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      arrow = new ForceArrow(0xf26b21, 0.012);
      ctx.world.dynamic.add(arrow.object);
      hands.start();
      show(0);
    },
    update(dt) {
      if (auto > 0) {
        auto = Math.max(0, auto - dt);
        push = auto > 0 ? smooth(1.5, 1.1, auto) * smooth(0, 0.25, auto) : 0;
      }
      if (stroke > 0) {
        stroke = Math.max(0, stroke - dt / 0.8);
        if (stroke < 0.6) wax(true);
      }
      model.setTide(water);
      held = Math.abs(push) > 0.97 ? held + dt : 0;
      if (held > 0.25 && model.pushed()) ctx.sound(model.solved ? 'bell' : 'ping');
      const before = model.solved;
      if (model.tick(dt)) ctx.sound('ping');
      if (model.solved && !before) ctx.sound('bell');
      show(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const p = model.planted;
      if (!p) return 'The tree has no roots and has fallen over. Drag a set of roots from the board into the mud, or tap it.';
      if (model.solved) return 'Prop roots have pores in the air above the mud, and they stand in a wide ring that holds the trunk. In the model they do both jobs best.';
      if (pushing || auto > 0) return `Push until the arrow shows the full ${TANK.push} N, and read the lean on the scale.`;
      if (model.cover && (!model.ranOut || model.oxygen > 2.5)) return 'No air can get in through the pores now. The root cells go on using oxygen, so watch the reading fall.';
      if (model.cover && !model.allMeasured) return `The oxygen is almost gone after two days. ${model.waxed ? 'Tap the wax button to wipe the pores clean, or plant another set.' : 'Close the gate to let the tide out.'}`;
      if (model.air[p] === undefined && model.days < TANK.settleDays && !model.cover) return AERIAL[p] ? 'The pale spots are pores. Wait two days for the oxygen in the roots to settle.' : 'These roots have no part above the mud. Wait two days and read the oxygen inside them.';
      if (model.lean[p] === undefined) return `Now push the trunk sideways by hand and read how far it leans for ${TANK.push} N.`;
      if (AERIAL[p] && !model.ranOut) return 'Cover the pores: brush wax on the roots, or lift the gate and let the tide in. What happens to the oxygen?';
      const todo = next(model.air);
      if (todo.length) return `Plant the ${SHORT[todo[0]]} roots next and compare.`;
      const push4 = next(model.lean);
      if (push4.length) return `Plant the ${SHORT[push4[0]]} roots and push the trunk, to complete the table.`;
      if (!model.ranOut) return 'Plant roots that have pores, and cover the pores.';
      return 'The table is complete. Waves push at the tree and the mud has no air. Plant the roots that suit this shore best.';
    },
    readout() {
      const p = model.planted;
      const n = ROOTS.filter((r) => model.air[r] !== undefined && model.lean[r] !== undefined).length;
      return [
        { label: 'In the mud', value: p ? `${NAME[p]}, day ${model.days.toFixed(1)}` : 'No roots yet' },
        { label: 'Oxygen inside the roots', value: p ? `${model.oxygen.toFixed(1)}%${model.cover ? ', pores covered' : model.open ? ', pores open' : ', no pores in the air'}` : 'No reading' },
        { label: model.ranOut ? 'Kinds tested, pores covered' : 'Kinds tested, pores not covered yet', value: `${n} of ${ROOTS.length}`, tone: model.known ? 'ok' : 'plain' },
      ];
    },
    controls() {
      const p = model.planted;
      const aerial = !!p && AERIAL[p];
      return [
        ...ROOTS.map((r) => ({ id: r, label: `Plant ${SHORT[r]} roots`, disabled: p === r, run: () => plant(r) })),
        { id: 'push', label: `Push the trunk, ${TANK.push} N`, disabled: !p || auto > 0, run: () => void (auto = 1.5) },
        { id: 'wax', label: model.waxed ? 'Wipe the wax off' : 'Wax the pores', disabled: !aerial || stroke > 0, run: () => (model.waxed ? wax(false) : void (stroke = 1)) },
        { id: 'tide', label: gateGoal > 0.5 ? 'Let the tide out' : 'Let the tide in', run: () => void (gateGoal = gateGoal > 0.5 ? 0 : 1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running || Math.abs(push) < 0.05 || !model.planted) return [];
      rig.root.updateWorldMatrix(true, false);
      return [{ id: 'roots-push', position: tagAt.set(K.x - Math.sign(push) * 0.3, K.mud + 0.3, A.z).applyMatrix4(rig.root.matrixWorld), text: `${(Math.abs(push) * TANK.push).toFixed(1)} N`, sub: `leans ${Math.abs(lean).toFixed(0)}°` }];
    },
    stop() {
      running = false;
      hands.dispose();
      arrow?.dispose();
      arrow = null;
      for (const r of ROOTS) rig.setRoot(r, ...pegAt(r), A.small);
      rig.setWax(null);
      rig.setTrunk(-14);
      rig.setGate(0);
      rig.setWater(0);
      rig.setBrush(null);
      rig.draw(IDLE_TANK);
    },
  };
}
