// The dialysis station. The student joins the red and the blue line to the ports on the model arm (drag a
// connector to its port, or tap it), lifts a bottle of dialysis fluid into the holder (drag, or tap), turns the
// pump wheel by hand to send the blood through the tubing, throws the lever to change the direction of the
// fluid, and taps each lane of the magnified panel to see what can cross the membrane. Each hand action has a
// button that does the same.
// The model (body-dialysis.model.ts) holds the rules; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { BENCH_TOP, BOTTLE_Z, FLUID_SAYS, KIND_NAMES, LEVER_Z, LINE_Z, shown, type DialysisRig, type PanelView } from '../../../world/exhibits/body/body-dialysis';
import { DIALYSIS } from '../../data/body/body-dialysis';
import { fittedShot } from '../../arrows';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BLOOD, BOTTLES, DialysisModel, KINDS, LINES, bloodBack, passes, percentRemoved, verdict, type Bottle, type Flow, type Kind, type Line, type Verdict } from './body-dialysis.model';

interface Flight {
  p: THREE.Vector3;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  seconds: number;
  arc: number;
}

const LOOK: Record<Kind, string> = {
  urea: 'Urea is a small molecule. It passes through the partially permeable membrane.',
  glucose: 'Glucose is a small molecule, so it can pass through the membrane too. The fluid must hold as much glucose as healthy blood.',
  salts: 'Mineral salts are small. They pass through the membrane, so excess mineral salts can leave the blood.',
  protein: 'Protein molecules are too large to pass through the membrane. They stay in the blood.',
  cell: 'Red blood cells are far too large to pass through the membrane. They stay in the blood.',
};
const best = Math.round(percentRemoved(BLOOD.urea, bloodBack('B', 'opposite').urea));
const FOUND: Record<Verdict, string> = {
  harmful: 'Not safe. Urea diffused out of the blood, but so did glucose and mineral salts that the body needs. In a real machine water would also enter the blood by osmosis: this model leaves water out.',
  'no-urea': 'No use. The fluid holds as much urea as the blood, so there is no concentration gradient and no net movement of urea.',
  half: 'Safe: no glucose is lost. But only half the urea has gone. Flowing the same way, blood and fluid end with the same concentration of urea.',
  best: `Safe, and ${best} % of the urea has gone. Flowing the opposite way, the blood meets fresher fluid all along the tubing, so the concentration gradient is kept.`,
};
const BOARD_SAYS: Record<Verdict, string> = {
  harmful: 'NOT SAFE: glucose and mineral salts were lost',
  'no-urea': 'NO USE: no net movement of urea',
  half: 'SAFE, but only half the urea was removed',
  best: `SAFE: ${best} % of the urea was removed`,
};
const FLOW_SAYS: Record<Flow, string> = { same: 'the same way as the blood', opposite: 'the opposite way to the blood' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DialysisRig;
  const model = new DialysisModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const tags = Array.from({ length: 6 }, () => new THREE.Vector3());
  const normal = new THREE.Vector3(0, 0, 1);
  const linePlane = new THREE.Vector3(0, 0, LINE_Z);
  const leverPlane = new THREE.Vector3(0, 0, LEVER_Z);
  const bottlePlane = new THREE.Vector3(0, 0, BOTTLE_Z);
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const quick = ctx.reducedMotion;

  /* ---- where everything is ---- */
  const plugAt: Record<Line, THREE.Vector3> = { red: rig.pegAt('red', new THREE.Vector3()), blue: rig.pegAt('blue', new THREE.Vector3()) };
  const bottleAt: Record<Bottle, THREE.Vector3> = { A: rig.bottleHome('A', new THREE.Vector3()), B: rig.bottleHome('B', new THREE.Vector3()), C: rig.bottleHome('C', new THREE.Vector3()) };
  const flights: Flight[] = [];
  const busy = (p: THREE.Vector3): boolean => flights.some((f) => f.p === p);
  const fly = (p: THREE.Vector3, to: THREE.Vector3, seconds: number, arc = 0) => {
    for (let i = flights.length - 1; i >= 0; i--) if (flights[i].p === p) flights.splice(i, 1);
    flights.push({ p, from: p.clone(), to: to.clone(), t: 0, seconds: quick ? 0.1 : seconds, arc });
  };
  let held: Line | Bottle | 'lever' | 'wheel' | null = null;
  let dragged = false;
  let warned = false;
  let wheel = 0;
  /** seconds for which the blood still counts as moving after the last push of the wheel */
  let spin = 0;
  let auto = false;
  let lever = 1;
  /** seconds for which the lever's label still shows after it is thrown */
  let leverNote = 0;
  let selected: Kind | null = null;
  let nudge = '';
  let clock = 0;
  let drawn = -1;
  let dirty = true;
  let running = false;
  let wasSolved = false;

  const view = (): PanelView => {
    const v = model.bottle && model.passDone ? verdict(model.bottle, model.flow) : null;
    return {
      bottle: model.bottle,
      flow: model.flow,
      progress: model.progress,
      flowing: spin > 0 && model.linesJoined && model.bottle !== null,
      back: model.back,
      verdict: v ? BOARD_SAYS[v] : model.bottle && model.progress > 0 ? 'Blood is passing through the tubing…' : '',
      tone: v === 'best' || v === 'half' ? 'good' : v ? 'bad' : 'plain',
      looked: model.looked,
      selected,
    };
  };

  /* ---- the two lines ---- */
  const join = (line: Line) => {
    if (!running || !model.join(line)) return;
    fly(plugAt[line], rig.portAt(line, hit), 0.45, 0.2);
    ctx.sound('click');
    nudge = model.linesJoined ? 'Both lines are joined. Now lift a bottle of dialysis fluid into the holder.' : line === 'red' ? 'The red line takes blood from the arm to the machine. Now join the blue line, which brings it back.' : 'The blue line brings blood back to the arm. Now join the red line, which takes it to the machine.';
    dirty = true;
  };
  for (const line of LINES) {
    hands.add({
      object: rig.grips[line],
      hint: true,
      enabled: () => !model.joined[line] && !busy(plugAt[line]),
      onGrab() {
        held = line;
        dragged = false;
      },
      onDrag(ray) {
        if (held !== line) return;
        const p = onPlane(toLocal(ray), linePlane, normal, hit);
        if (!p) return;
        dragged = true;
        plugAt[line].set(THREE.MathUtils.clamp(p.x, -1.42, -0.55), THREE.MathUtils.clamp(p.y - 0.04, BENCH_TOP + 0.02, BENCH_TOP + 0.6), LINE_Z);
      },
      onRelease() {
        if (held !== line) return;
        held = null;
        if (!dragged) return;
        const port = rig.portNear(plugAt[line].x, plugAt[line].y);
        if (port === line) join(line);
        else {
          if (port) nudge = `That is the ${port} port. Join the ${line} line to the ${line} port.`;
          fly(plugAt[line], rig.pegAt(line, hit), 0.35, 0.08);
        }
      },
      onTap() {
        join(line);
      },
    });
  }

  /* ---- the bottles ---- */
  const hang = (bottle: Bottle) => {
    if (!running) return;
    const before = model.bottle;
    model.hang(bottle);
    if (before && before !== bottle) fly(bottleAt[before], rig.bottleHome(before, hit), 0.45, 0.25);
    fly(bottleAt[bottle], rig.holderAt(hit), 0.45, 0.25);
    if (before !== bottle) {
      ctx.sound('splash');
      nudge = `Bottle ${bottle}: ${FLUID_SAYS[bottle]}. ${model.linesJoined ? 'Turn the pump wheel.' : 'Join the lines to the arm before you pump.'}`;
    }
    dirty = true;
  };
  for (const bottle of BOTTLES) {
    hands.add({
      object: rig.grips[bottle],
      enabled: () => !busy(bottleAt[bottle]),
      onGrab() {
        held = bottle;
        dragged = false;
      },
      onDrag(ray) {
        if (held !== bottle) return;
        const p = onPlane(toLocal(ray), bottlePlane, normal, hit);
        if (!p) return;
        dragged = true;
        bottleAt[bottle].set(THREE.MathUtils.clamp(p.x, 0.82, 1.44), THREE.MathUtils.clamp(p.y - 0.13, BENCH_TOP + 0.03, BENCH_TOP + 0.5), BOTTLE_Z);
      },
      onRelease() {
        if (held !== bottle) return;
        held = null;
        if (!dragged) return;
        if (rig.holderNear(bottleAt[bottle].x, bottleAt[bottle].y) || model.bottle === bottle) hang(bottle);
        else fly(bottleAt[bottle], rig.bottleHome(bottle, hit), 0.35, 0.1);
      },
      onTap() {
        hang(bottle);
      },
    });
  }

  /* ---- the lever ---- */
  const setFlow = (flow: Flow) => {
    if (!running) return;
    if (model.flow !== flow) {
      model.setFlow(flow);
      leverNote = 3;
      ctx.sound('thud');
      nudge = `The dialysis fluid now flows ${FLOW_SAYS[flow]}. ${model.blocked ? '' : 'Turn the pump wheel.'}`;
    }
    dirty = true;
  };
  hands.add({
    object: rig.grips.lever,
    onGrab() {
      held = 'lever';
      dragged = false;
    },
    onDrag(ray) {
      if (held !== 'lever') return;
      const p = onPlane(toLocal(ray), leverPlane, normal, hit);
      if (!p) return;
      dragged = true;
      lever = rig.leverFor(p.x);
    },
    onRelease() {
      if (held !== 'lever') return;
      held = null;
      if (dragged) setFlow(lever >= 0 ? 'same' : 'opposite');
    },
    onTap() {
      setFlow(model.flow === 'same' ? 'opposite' : 'same');
    },
  });

  /* ---- the pump ---- */
  const BLOCKED = {
    lines: 'The pump turns, but no blood flows yet. Join both lines to the model arm first.',
    bottle: 'There is no dialysis fluid in the tank. Lift a bottle into the holder first.',
    done: '',
  } as const;
  const pump = (radians: number) => {
    wheel += radians;
    const why = model.blocked;
    if (why) {
      if (why !== 'done' && !warned) {
        nudge = BLOCKED[why];
        ctx.sound('wrong');
      }
      warned = true;
      auto = false;
      if (why === 'done') spin = 0.4;
      return;
    }
    spin = 0.4;
    const half = Math.floor(model.progress * DIALYSIS.passTurns * 2);
    const finished = model.turn(radians);
    if (Math.floor(model.progress * DIALYSIS.passTurns * 2) !== half) ctx.sound('tick');
    if (finished && model.bottle) {
      const v = verdict(model.bottle, model.flow);
      nudge = FOUND[v];
      ctx.sound(v === 'best' ? 'bell' : v === 'half' ? 'ping' : 'thud');
      auto = false;
      dirty = true;
    }
  };
  hands.add({
    object: rig.grips.wheel,
    hint: true,
    onGrab(ray) {
      held = 'wheel';
      auto = false;
      warned = false;
      turner.grab(ray);
    },
    onDrag(ray) {
      if (held === 'wheel') pump(turner.drag(ray));
    },
    onRelease() {
      held = null;
    },
  });

  /* ---- the magnified panel ---- */
  const look = (kind: Kind) => {
    if (!running) return;
    model.look(kind);
    selected = kind;
    nudge = LOOK[kind];
    ctx.sound(passes(kind) ? 'ping' : 'thud');
    dirty = true;
  };
  KINDS.forEach((kind, i) => hands.add({ object: rig.grips.lanes[i], onTap: () => look(kind), onGrab: () => (held = null) }));

  const nextBottle = (): Bottle => {
    const untried = BOTTLES.find((b) => !model.tried[b] && b !== model.bottle);
    if (untried) return untried;
    if (model.allTried && !model.bothFlows && model.bottle !== 'B') return 'B';
    return BOTTLES[(BOTTLES.indexOf(model.bottle ?? 'C') + 1) % BOTTLES.length];
  };
  const nextKind = (): Kind => KINDS.find((k) => !model.looked[k]) ?? KINDS[(KINDS.indexOf(selected ?? 'cell') + 1) % KINDS.length];

  const task = (): string => {
    switch (model.step) {
      case 0:
        return 'Join the red line and the blue line to the ports on the model arm.';
      case 1:
        if (!model.bottle) return 'Lift a bottle of dialysis fluid into the holder, then turn the pump wheel.';
        if (!model.passDone) return 'Turn the pump wheel to send the blood through the tubing.';
        return `Try the other bottles too (${BOTTLES.filter((b) => !model.tried[b]).join(' and ')}). Which fluid cleans the blood without taking what the body needs?`;
      case 2:
        if (model.bottle !== 'B') return 'Bottle B is the fluid to use. Lift it into the holder again.';
        if (!model.passDone) return 'Turn the pump wheel to send the blood through the tubing.';
        return 'Throw the lever to change the direction of the fluid, and pump again. Which way removes more urea?';
      case 3:
        return 'Tap each lane of the magnified panel. Which particles can pass through the membrane?';
      default:
        return `Bottle B, flowing the opposite way to the blood, removes ${best} % of the urea and loses no glucose.`;
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      dirty = true;
    },
    update(dt) {
      clock += dt;
      if (auto) pump(-dt * Math.PI * 2 * 1.1);
      spin = Math.max(0, spin - dt);
      leverNote = Math.max(0, leverNote - dt);
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        f.t = Math.min(1, f.t + dt / f.seconds);
        const s = THREE.MathUtils.smootherstep(f.t, 0, 1);
        f.p.lerpVectors(f.from, f.to, s);
        f.p.y += Math.sin(s * Math.PI) * f.arc;
        if (f.t >= 1) flights.splice(i, 1);
      }
      if (held !== 'lever') lever += ((model.flow === 'same' ? 1 : -1) - lever) * Math.min(1, dt * 12);
      for (const l of LINES) rig.setConnector(l, plugAt[l]);
      for (const b of BOTTLES) rig.setBottle(b, bottleAt[b]);
      rig.setWheel(wheel);
      rig.setLever(lever);
      rig.setFluidArrow(model.flow, model.bottle !== null);
      // the picture: at once when something changes, and about twelve times a second while the blood moves
      const frame = spin > 0 ? Math.floor(clock * 12) : -1;
      if (dirty || frame !== drawn || (spin <= 0 && drawn !== -1)) {
        drawn = frame;
        dirty = false;
        rig.draw(view(), clock);
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('right');
      }
      hands.update(dt);
    },
    get solved() {
      return wasSolved;
    },
    hint() {
      return nudge || 'Drag each line to its port on the model arm, lift a bottle into the holder, then turn the pump wheel by hand.';
    },
    readout(): SimReadout[] {
      const back = model.back;
      return [
        { label: 'Dialysis fluid', value: model.bottle ? `Bottle ${model.bottle}, flowing ${FLOW_SAYS[model.flow]}` : `No bottle yet. The lever sends it ${FLOW_SAYS[model.flow]}` },
        {
          label: 'Urea in the blood (model units)',
          value: back ? `${shown(BLOOD.urea)} from the arm, ${shown(back.urea)} back: ${Math.round(percentRemoved(BLOOD.urea, back.urea))} % removed` : `${shown(BLOOD.urea)} from the arm. Pump to see what goes back`,
        },
        { label: 'Your task', value: task(), tone: wasSolved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const line = LINES.find((l) => !model.joined[l]);
      const bottle = nextBottle();
      const kind = nextKind();
      const other: Flow = model.flow === 'same' ? 'opposite' : 'same';
      return [
        { id: 'lines', label: line ? `Join the ${line} line to the arm` : 'Both lines joined', disabled: !line, run: () => line && join(line) },
        { id: 'bottle', label: `Lift bottle ${bottle} into the holder`, disabled: busy(bottleAt[bottle]), run: () => hang(bottle) },
        { id: 'lever', label: `Lever: send the fluid ${other === 'same' ? 'the same way' : 'the opposite way'}`, run: () => setFlow(other) },
        {
          id: 'pump',
          label: model.blocked === 'done' ? 'The blood has been through' : 'Turn the pump wheel',
          disabled: model.blocked !== null || auto,
          run: () => {
            if (running && !model.blocked) auto = true;
          },
        },
        { id: 'look', label: `Look at the panel: ${KIND_NAMES[kind]}`, run: () => look(kind) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (held === 'lever' || leverNote > 0) {
        rig.leverAt(lever, tmp);
        tmp.y += 0.12;
        out.push({ id: 'lever', position: rig.toWorld(tmp, tags[3]), text: (held === 'lever' ? lever >= 0 : model.flow === 'same') ? 'Same way as the blood' : 'Opposite way to the blood' });
      }
      const line = LINES.find((l) => !model.joined[l]);
      if (line && !held) {
        tmp.copy(plugAt[line]);
        tmp.y += 0.22;
        out.push({ id: 'join', position: rig.toWorld(tmp, tags[4]), text: `Join me to the ${line} port` });
      } else if (!line && model.bottle && !model.blocked && !held && model.progress === 0) {
        rig.wheelAt(tmp);
        tmp.y += 0.24;
        out.push({ id: 'pump', position: rig.toWorld(tmp, tags[5]), text: 'Turn me', sub: `${DIALYSIS.passTurns} turns send the blood through` });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      held = null;
      auto = false;
      flights.length = 0;
      rig.setLive(false);
      rig.reset();
    },
  };
}
