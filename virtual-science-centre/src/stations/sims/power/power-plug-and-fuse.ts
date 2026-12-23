// Plug and fuse station. Everything is handled on the board and the bench: the student drags the bare end of
// each wire to a terminal of the open plug (a terminal that is not the wire's own refuses it and says why),
// drags a fuse from the rack into the holder beside the live terminal, flips the switch at the socket, and
// pushes the fault lever over so that the live wire touches the kettle's metal case. A tap undoes a wire or
// sends a fuse across. Wires and fuses can be changed only with the switch off, as a real plug should be
// handled. A melted fuse that goes back to the rack is swapped for a new one of the same rating.
// There is no slider. The buttons do the same as the hands for anyone who cannot drag.
// The model (power-plug-and-fuse.model.ts) holds every figure.
import * as THREE from 'three';
import type { PlugRig } from '../../../world/exhibits/power/power-plug-and-fuse';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { FAULT_AMPS, KETTLE_AMPS, PLUG, PlugModel, RIGHT_FUSE, TERMINALS, WIRES, WIRE_COLOUR, melts, type Rating, type Terminal, type Wire } from './power-plug-and-fuse.model';

type XY = [number, number];

const approach = (from: number, to: number, step: number): number => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);
const Zn = new THREE.Vector3(0, 0, 1);
const SPEED = 3;
const one = (v: number): string => v.toFixed(1);
const KETTLE = one(KETTLE_AMPS);
const SUM = `I = P ÷ V = ${PLUG.kettleWatts} ÷ ${PLUG.volts} = ${KETTLE} A`;
const SWITCH_OFF = 'Switch off at the socket first. A real plug must also be pulled out of the socket before it is opened.';
/** short names for the buttons, which have to fit in two rows */
const CAP: Record<Wire, string> = { live: 'Brown', neutral: 'Blue', earth: 'Green-yellow' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PlugRig;
  const model = new PlugModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.05);
  const S = rig.spots;

  let running = false;
  let clock = 0;
  let notice: { text: string; until: number } | null = null;
  const wires = Object.fromEntries(
    WIRES.map((w) => [w, { at: null as Terminal | null, going: null as Terminal | null, x: S.free[w][0], y: S.free[w][1], held: false, hx: 0, hy: 0, seated: false, next: 0, was: null as Terminal | null }]),
  ) as Record<Wire, { at: Terminal | null; going: Terminal | null; x: number; y: number; held: boolean; hx: number; hy: number; seated: boolean; next: number; was: Terminal | null }>;
  const fuses = PLUG.fuses.map((rating, i) => ({ rating, home: S.rack[i], inHolder: false, x: S.rack[i][0], y: S.rack[i][1], lift: 0, held: false, hx: 0, hy: 0, seated: false, blown: false as false | 'overload' | 'fault' }));
  const lever = { p: 0, to: 0, held: false, from: 0, grabX: 0 };
  let rocker = 0;
  let flash = 0;
  let element = 0;
  /** how long ago the fault current flowed to earth, for the tag that says so */
  let surge = -100;
  const grab = { dx: 0, dy: 0 };
  const tagAt = Array.from({ length: 7 }, () => new THREE.Vector3());

  /* ---------- the pointer on the board, in the board's own x and y ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const carry = new THREE.Vector3(0, 0, rig.carryZ);
  const swing = new THREE.Vector3(0, 0, rig.leverZ);
  const onBoard = (ray: THREE.Ray, plane = carry): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), plane, Zn, hit);
  };
  const clampX = (x: number) => Math.max(S.bounds.minX, Math.min(S.bounds.maxX, x));
  const clampY = (y: number) => Math.max(S.bounds.minY, Math.min(S.bounds.maxY, y));
  const say = (text: string, wrong = true) => {
    notice = { text, until: clock + 9 };
    if (wrong) ctx.sound('wrong');
  };
  const nearestTerminal = (x: number, y: number): { key: Terminal; d: number } => {
    let best: { key: Terminal; d: number } = { key: 'top', d: Infinity };
    for (const t of TERMINALS) {
      const d = Math.hypot(S.terminals[t][0] - x, S.terminals[t][1] - y);
      if (d < best.d) best = { key: t, d };
    }
    return best;
  };
  const inHolder = () => fuses.find((f) => f.inHolder) ?? null;
  /** Put a fuse in the holder. The one that was there goes back to the rack. */
  const fit = (f: (typeof fuses)[number] | null) => {
    for (const o of fuses) if (o !== f) o.inHolder = false;
    if (f) f.inHolder = true;
    notice = null;
  };
  /** the fuse the button fits next: the next rating up, or a new one of the same rating if a fault melted the one in the holder */
  const nextFuse = (): { fuse: (typeof fuses)[number]; fresh: boolean } => {
    const now = inHolder();
    if (now?.blown === 'fault') return { fuse: now, fresh: true };
    return { fuse: fuses[now ? (fuses.indexOf(now) + 1) % fuses.length : 0], fresh: false };
  };
  const pressFuse = () => {
    if (model.on) {
      say(SWITCH_OFF);
      return;
    }
    const { fuse, fresh } = nextFuse();
    if (fresh) {
      // out with the melted fuse and in with a new one
      fuse.blown = false;
      fuse.seated = false;
      fuse.lift = 1;
      notice = null;
    } else fit(fuse);
  };
  const pressWire = (w: Wire) => {
    const wire = wires[w];
    if (model.on) {
      say(SWITCH_OFF);
      return;
    }
    if (wire.at || wire.going) {
      wire.at = wire.going = null;
      return;
    }
    wire.going = TERMINALS[wire.next];
    wire.next = (wire.next + 1) % TERMINALS.length;
    notice = null;
  };
  const flip = () => {
    model.on = !model.on;
    notice = null;
    ctx.sound('click');
  };
  const pushLever = (to: number) => {
    lever.to = to;
    notice = null;
  };

  for (const w of WIRES) {
    const wire = wires[w];
    hands.add({
      object: rig.tips[w],
      hint: true,
      onGrab(ray) {
        wire.was = wire.at;
        if (model.on) {
          say(SWITCH_OFF);
          return;
        }
        const p = onBoard(ray);
        grab.dx = p ? wire.x - p.x : 0;
        grab.dy = p ? wire.y - p.y : 0;
        wire.hx = wire.x;
        wire.hy = wire.y;
        wire.held = true;
        // lifting the end out of its terminal disconnects the wire
        wire.at = wire.going = null;
      },
      onDrag(ray) {
        const p = onBoard(ray);
        if (!p || !wire.held) return;
        wire.hx = clampX(p.x + grab.dx);
        wire.hy = clampY(p.y + grab.dy);
      },
      onRelease() {
        if (!wire.held) return;
        wire.held = false;
        const t = nearestTerminal(wire.hx, wire.hy);
        if (t.d < 0.22) wire.going = t.key;
      },
      onTap() {
        if (model.on) return;
        // a tap undoes a wire that was clamped in its terminal
        if (wire.was) wire.at = wire.going = null;
        else say(`Drag the ${WIRE_COLOUR[w]} wire’s bare end to the terminal it belongs in.`, false);
      },
    });
  }
  fuses.forEach((f, i) =>
    hands.add({
      object: rig.fuses[i],
      hint: true,
      onGrab(ray) {
        if (model.on) {
          say(SWITCH_OFF);
          return;
        }
        const p = onBoard(ray);
        grab.dx = p ? f.x - p.x : 0;
        grab.dy = p ? f.y - p.y : 0;
        f.hx = f.x;
        f.hy = f.y;
        f.held = true;
      },
      onDrag(ray) {
        const p = onBoard(ray);
        if (!p || !f.held) return;
        f.hx = clampX(p.x + grab.dx);
        f.hy = clampY(p.y + grab.dy);
      },
      onRelease() {
        if (!f.held) return;
        f.held = false;
        const toHolder = Math.hypot(S.holder[0] - f.hx, S.holder[1] - f.hy) < 0.3;
        if (toHolder) fit(f);
        else f.inHolder = false;
      },
      onTap() {
        if (model.on) return;
        if (f.inHolder) f.inHolder = false;
        else fit(f);
      },
    }),
  );
  hands.add({ object: rig.rocker, hint: true, onTap: flip });
  hands.add({
    object: rig.lever,
    hint: true,
    onGrab(ray) {
      const p = onBoard(ray, swing);
      lever.grabX = p ? p.x : 0;
      lever.from = lever.p;
      lever.held = true;
    },
    onDrag(ray) {
      const p = onBoard(ray, swing);
      // the knob is pushed to the visitor's left
      if (p) lever.p = Math.max(0, Math.min(1, lever.from + (lever.grabX - p.x) / S.leverTravel));
    },
    onRelease() {
      lever.held = false;
      lever.to = lever.p > 0.5 ? 1 : 0;
    },
    onTap() {
      pushLever(lever.from > 0.5 ? 0 : 1);
    },
  });

  /** Move a point towards a target; true once it is there. */
  const glide = (at: { x: number; y: number }, tx: number, ty: number, step: number): boolean => {
    const d = Math.hypot(tx - at.x, ty - at.y);
    if (d <= step) {
      at.x = tx;
      at.y = ty;
      return true;
    }
    at.x += ((tx - at.x) / d) * step;
    at.y += ((ty - at.y) / d) * step;
    return false;
  };

  const tips = {} as Record<Wire, XY>;

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      clock += dt;
      const step = SPEED * dt;

      /* the three wires: in the hand, on the way to a terminal, clamped in one, or hanging free */
      for (const w of WIRES) {
        const wire = wires[w];
        const to: Terminal | null = wire.going ?? wire.at;
        const [tx, ty] = wire.held ? [wire.hx, wire.hy] : to ? S.terminals[to] : S.free[w];
        const there = glide(wire, tx, ty, wire.held ? step * 3 : step);
        if (!wire.held && there && wire.going) {
          // the terminal takes the wire only if it is the wire's own
          const answer = model.connect(w, wire.going);
          if (answer.ok) {
            wire.at = wire.going;
            notice = null;
            ctx.sound('click');
          } else say(answer.why);
          wire.going = null;
        }
        wire.seated = !wire.held && wire.at !== null && wire.going === null && there;
        model.wires[w] = wire.seated ? wire.at : null;
        tips[w] = [wire.x, wire.y];
      }

      /* the fuses: in the hand, in the holder or on the rack */
      let seatedFuse: (typeof fuses)[number] | null = null;
      for (const f of fuses) {
        const [tx, ty] = f.held ? [f.hx, f.hy] : f.inHolder ? S.holder : f.home;
        const there = glide(f, tx, ty, f.held ? step * 3 : step);
        f.lift = approach(f.lift, f.held || !there ? 1 : 0, 7 * dt);
        const seated = !f.held && there && f.lift === 0;
        if (seated && !f.seated) ctx.sound('click');
        f.seated = seated;
        // a melted fuse that goes back to the rack is swapped for a new one
        if (seated && !f.inHolder) f.blown = false;
        if (seated && f.inHolder) seatedFuse = f;
      }
      const rating: Rating | null = seatedFuse ? seatedFuse.rating : null;
      if (rating !== model.fuse || (seatedFuse !== null && seatedFuse.blown !== model.blown)) {
        model.fit(rating);
        if (seatedFuse) model.blown = seatedFuse.blown;
      }

      /* the switch and the lever */
      rocker = approach(rocker, model.on ? 1 : 0, 9 * dt);
      if (!lever.held) lever.p = approach(lever.p, lever.to, 4 * dt);
      const fault = lever.p > 0.85;
      if (fault !== model.fault) {
        model.fault = fault;
        if (fault) ctx.sound('thud');
      }

      for (const e of model.step(dt)) {
        if (e === 'overload' || e === 'earth-fault') {
          if (seatedFuse) seatedFuse.blown = model.blown;
          flash = 1;
          if (e === 'earth-fault') surge = clock;
          ctx.sound('pop');
        } else if (e === 'case-live') ctx.sound('bell');
        else ctx.sound(e === 'running' && model.fuse !== RIGHT_FUSE ? 'click' : 'ping');
      }

      /* what glows */
      flash = Math.max(0, flash - dt * 2.2);
      element += ((model.kettleRuns ? 1 : 0) - element) * (1 - Math.exp(-dt * 2.5));
      const live = model.caseLive;
      const blink = ctx.reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(clock * 9);
      rig.pose({ tips, fuses, rocker, lever: lever.p, element, beacon: live ? blink : 0, hand: live ? 1 : 0, flash });
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (notice && clock < notice.until) return notice.text;
      const fuse = model.fuse;
      if (!model.wiredOnce) {
        const left = WIRES.filter((w) => !wires[w].at).length;
        if (left === 3) return 'The plug is open, seen from the back. Drag each wire’s bare end to a terminal: brown is live, blue is neutral, green-and-yellow is earth.';
        return `${left === 1 ? 'One wire' : 'Two wires'} to go. The earth terminal is at the top, and the fuse is joined to the live terminal.`;
      }
      /** changes to the plug are made with the switch off */
      const off = (then: string): string => (model.on ? `Switch off, then ${then}` : then.charAt(0).toUpperCase() + then.slice(1));
      if (!model.fuseDone) {
        if (!model.wired) return off('put the wires back in their terminals.');
        if (model.fault) return 'Pull the red fault lever back for now: find the right fuse for the kettle first.';
        if (fuse === null) return `The kettle is rated ${PLUG.kettleWatts} W at ${PLUG.volts} V. Work out its current, I = P ÷ V, then drag the fuse rated a little above that into the holder beside the live terminal.`;
        if (model.blown === 'overload') return `The ${fuse} A fuse melted as soon as the kettle was switched on: the kettle needs ${SUM}, and that is more than ${fuse} A. ${off(`fit a fuse rated a little above ${KETTLE} A.`)}`;
        if (model.blown) return off('fit a new fuse.');
        if (!model.on) return 'Now switch on at the socket.';
        if (melts(fuse, KETTLE_AMPS)) return `The kettle needs ${SUM}.`;
        if (fuse !== RIGHT_FUSE) return `The kettle works on the ${fuse} A fuse, but ${fuse} A is well above the ${KETTLE} A it needs, so a fault would need a larger current to melt this fuse. Switch off and fit the fuse rated just above ${KETTLE} A.`;
        return `The kettle is heating: ${SUM}, and the ${fuse} A fuse carries it.`;
      }
      const setUp = (): string | null => {
        if (fuse === null || model.blown) return off('fit a new fuse in the holder.');
        if (wires.live.at === null || wires.neutral.at === null) return off('put the brown and blue wires back in their terminals.');
        return null;
      };
      if (!model.earthedSeen) {
        const todo = setUp();
        if (todo) return todo;
        if (!model.earthed) return off('connect the green-and-yellow earth wire for this test.');
        if (!model.on) return 'Switch on, then push the red fault lever over.';
        if (!model.fault) return `${SUM}, so the ${RIGHT_FUSE} A fuse is the one: just above the normal current. Now try a fault: push the red lever on the bench over to the left. It presses the live wire against the kettle’s metal case.`;
        return 'The live wire is touching the metal case.';
      }
      if (!model.unearthedSeen) {
        if (model.earthed) {
          const steps = [model.on ? 'switch off' : '', 'undo the green-and-yellow wire (tap its end)', fuse === null || model.blown ? 'fit a new fuse' : ''].filter((t) => t !== '');
          const next = steps.length > 1 ? `${steps.slice(0, -1).join(', ')} and ${steps[steps.length - 1]}` : steps[0];
          return `The earth wire carried a large current (${PLUG.volts} V ÷ ${one(PLUG.faultOhms)} Ω = ${FAULT_AMPS.toFixed(0)} A in this model), which melted the fuse and cut the kettle off from the live wire: the case is safe. Now without the earth wire: ${next}.`;
        }
        const todo = setUp();
        if (todo) return todo;
        if (!model.fault) return model.on ? 'Push the red fault lever over to the left.' : 'Switch on, then push the red fault lever over.';
        if (!model.on) return 'The earth wire is undone and the live wire is touching the case. Switch on.';
        return 'The case is live, and the fuse has not melted.';
      }
      return `Without the earth wire no large current flows, so the fuse does not melt and the metal case stays at ${PLUG.volts} V: the model hand’s lamp is lit. A person touching the case would get an electric shock. The earth wire and the fuse protect together.`;
    },
    readout() {
      const fuse = model.fuse;
      const amps = model.amps;
      const flow = model.faultToEarth
        ? `${amps.toFixed(0)} A, through the case and the earth wire`
        : model.kettleRuns
          ? `${one(amps)} A: the kettle is heating`
          : !model.on
            ? '0 A: switched off'
            : fuse === null
              ? '0 A: no fuse in the holder'
              : model.blown
                ? '0 A: the fuse has melted'
                : '0 A: no complete circuit';
      const state =
        fuse === null
          ? 'None in the holder'
          : model.blown === 'overload'
            ? `${fuse} A: melted, as ${KETTLE} A is more than ${fuse} A`
            : model.blown === 'fault'
              ? `${fuse} A: melted by the fault current`
              : model.kettleRuns
                ? `${fuse} A, carrying ${one(amps)} A`
                : `${fuse} A`;
      return [
        { label: 'Current in the live wire', value: flow },
        { label: 'Fuse', value: state, tone: model.fuseDone && fuse === RIGHT_FUSE && !model.blown ? ('ok' as const) : undefined },
        { label: 'Kettle’s metal case', value: model.caseLive ? `${model.caseVolts} V: live` : model.faultToEarth ? 'A large current flows to earth' : model.blown === 'fault' ? '0 V: cut off from the live wire' : '0 V' },
      ];
    },
    controls() {
      const next = nextFuse();
      return [
        ...WIRES.map((w) => {
          const wire = wires[w];
          const label = wire.at || wire.going ? `Undo ${CAP[w].toLowerCase()} wire` : `${CAP[w]} wire to ${TERMINALS[wire.next]}`;
          return { id: `wire-${w}`, label, disabled: wire.held, run: () => pressWire(w) };
        }),
        { id: 'fuse', label: next.fresh ? `Fit a new ${next.fuse.rating} A fuse` : `Fit the ${next.fuse.rating} A fuse`, run: pressFuse },
        { id: 'switch', label: model.on ? 'Switch off' : 'Switch on', run: flip },
        { id: 'fault', label: lever.to > 0.5 ? 'Pull the fault lever back' : 'Push the fault lever', disabled: lever.held, run: () => pushLever(lever.to > 0.5 ? 0 : 1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const fuse = model.fuse;
      const surged = clock - surge < 6;
      const out: SimLabel[] = [
        { id: 'ammeter', position: rig.tags.ammeter.getWorldPosition(tagAt[0]), text: model.faultToEarth ? `${model.amps.toFixed(0)} A` : `${one(model.amps)} A`, sub: surged && !model.faultToEarth ? `was ${FAULT_AMPS.toFixed(0)} A` : undefined },
        { id: 'case', position: rig.tags.caseMeter.getWorldPosition(tagAt[1]), text: `${model.caseVolts} V` },
        { id: 'lever', position: rig.tags.lever.getWorldPosition(tagAt[2]), text: 'Fault lever', sub: model.fault ? 'live wire on the case' : undefined },
      ];
      if (fuse !== null) out.push({ id: 'fuse', position: rig.tags.fuse.getWorldPosition(tagAt[3]), text: `${fuse} A fuse`, sub: model.blown ? 'melted' : undefined });
      // the lever's tag makes way for the hand's when the case is live
      if (model.caseLive) out[2] = { id: 'hand', position: rig.tags.hand.getWorldPosition(tagAt[4]), text: 'Model hand', sub: 'its lamp lights: the case is live' };
      else if (model.kettleRuns) out.push({ id: 'kettle', position: rig.tags.kettle.getWorldPosition(tagAt[5]), text: 'Heating', sub: `${PLUG.kettleWatts} W` });
      if (surged) out.push({ id: 'earth', position: rig.tags.earth.getWorldPosition(tagAt[6]), text: 'Earth wire', sub: 'carried the fault current' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      rig.reset();
    },
  };
}
