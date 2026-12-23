// Distillation set: the student slides the thermometer in the flask's neck, pushes the two hoses onto the ends
// of the condenser's jacket and turns the gas tap to light the burner. A wrong choice is shown, not refused:
// with the bulb in the liquid the thermometer reads the boiling seawater, and with the cold water going in at
// the upper end the jacket only part fills and steam leaves the end of the condenser. Then they dip the salt
// probe in the distillate and in the flask, and put a drop of seawater and a drop of distillate on the warm plate.
// The model (mangrove-still.model.ts) holds the figures; this file reads the hands and moves the thermometer,
// the hoses, the tap, the probe, the droppers, the water and the steam. Everything is handled directly, so
// there is no slider. Each hand action also has a button that does what a tap on the thing does.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { CYL, IDLE_VIEW, PUFF, RIG, type StillRig, type StillView } from '../../../world/exhibits/mangrove/mangrove-still';
import { fittedShot } from '../../arrows';
import { STILL } from '../../data/mangrove/mangrove-still';
import { Hands, alongLine, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { DROPS, DRY_SECONDS, HOSES, HOSE_NAME, StillModel, degrees, saltMass, type Drop, type Hose, type Liquid, type Port } from './mangrove-still.model';

const Zn = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const SEA = new THREE.Color(0x7cc3dc);
const STRONG = new THREE.Color(0x3f93b3);
const PURE = 0xbfe4f2;
const PORTS: Port[] = ['lower', 'upper'];
const DROP_NAME: Record<Drop, string> = { sea: 'seawater', distillate: 'distillate' };
const CUT_OUT = `The bench has shut off the gas with ${STILL.cutOut} cm³ left: a flask is never boiled dry, because it can crack. All ${saltMass()} g of salt is still in the flask.`;

/** something that is carried from place to place: where it is, and the hop it is on */
interface Mover {
  at: THREE.Vector3;
  from: THREE.Vector3;
  t: number;
  held: boolean;
}
const mover = ([x, y]: readonly [number, number]): Mover => ({ at: new THREE.Vector3(x, y, 0), from: new THREE.Vector3(x, y, 0), t: 1, held: false });

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as StillRig;
  const model = new StillModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const R = RIG;
  const S = R.stage;
  const B = R.beaker;
  const F = R.flask;
  const [EX, EY] = R.condenser.end;
  const lean = R.condenser.slope - Math.PI / 2;
  let running = false;
  let time = 0;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3(0, 0, R.z);
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  /** where the pointer is in the plane the set stands in */
  const onBench = (ray: THREE.Ray): THREE.Vector3 | null => onPlane(toLocal(ray), plane, Zn, hit);

  /* ---------- what the bench says for a moment ---------- */
  let note = '';
  let noteT = 0;
  const say = (text: string, seconds = 5) => {
    note = text;
    noteT = seconds;
  };
  const refuse = (why: string): false => {
    if (why) say(why);
    ctx.sound('wrong');
    return false;
  };

  /* ---------- the things that move ---------- */
  let thermoY: number = R.bulb[model.bulb];
  let thermoHeld = false;
  let thermoOff = 0;
  const hoses: Record<Hose, Mover> = { in: mover(R.hoses.in.rest), out: mover(R.hoses.out.rest) };
  const aim: Record<Hose, THREE.Vector2> = { in: new THREE.Vector2(0, -1), out: new THREE.Vector2(0, -1) };
  let gasAngle = Math.PI / 2;
  let gasHeld = false;
  const probe = mover([R.probe.x, R.probe.y]);
  let probeTilt = 0;
  const droppers: Record<Drop, Mover> = { sea: mover(R.droppers.sea), distillate: mover(R.droppers.distillate) };
  /** seconds since each dropper was sent to the plate, or -1 */
  const squeeze: Record<Drop, number> = { sea: -1, distillate: -1 };
  let lastDrop: Drop = 'distillate';
  const send = (m: Mover) => {
    m.from.copy(m.at);
    m.t = 0;
  };

  /* ---------- the steps ---------- */
  const slide = (): boolean => {
    model.slide();
    ctx.sound('click');
    return true;
  };
  const moveHose = (h: Hose, port: Port = model.nextPort(h)): boolean => {
    if (model.gas) return refuse('Turn the gas off before you move a hose.');
    if (!model.connect(h, port)) return false;
    ctx.sound('click');
    return true;
  };
  const turnGas = (): boolean => {
    if (!model.turnGas()) return refuse(model.whyNoGas());
    ctx.sound(model.gas ? 'whoosh' : 'click');
    return true;
  };
  const dip = (l: Liquid): boolean => {
    if (!model.probe(l)) return refuse(model.whyNoProbe(l));
    ctx.sound('ping');
    return true;
  };
  const nextLiquid = (): Liquid => {
    if (model.probeAt) return model.probeAt === 'flask' ? 'distillate' : 'flask';
    return model.probed.distillate === null || model.flaskRose ? 'distillate' : 'flask';
  };
  const drop = (d: Drop): boolean => {
    if (!model.drop(d)) return refuse(d === 'distillate' && model.distillate < STILL.sample ? 'There is not yet enough distillate in the beaker to test.' : '');
    squeeze[d] = 0;
    lastDrop = d;
    ctx.sound('pop');
    return true;
  };
  const nextDrop = (): Drop => (model.dropT.sea === null ? 'sea' : model.dropT.distillate === null ? 'distillate' : lastDrop === 'sea' ? 'distillate' : 'sea');

  /* ---------- the hands ---------- */
  const neck = new THREE.Vector3(F.x, 0, R.z);
  hands.add({
    object: rig.grips.thermo,
    hint: true,
    onGrab(ray) {
      thermoOff = thermoY - alongLine(toLocal(ray), neck, UP);
    },
    onDrag(ray) {
      thermoHeld = true;
      thermoY = clamp(alongLine(toLocal(ray), neck, UP) + thermoOff, R.bulb.liquid, R.bulb.arm);
    },
    onRelease() {
      if (!thermoHeld) return;
      thermoHeld = false;
      // let go in the upper half and the bulb stays level with the side arm; in the lower half it goes into the liquid
      if (model.setBulb(thermoY > (R.bulb.arm + R.bulb.liquid) / 2 ? 'arm' : 'liquid')) ctx.sound('click');
    },
    onTap: () => void slide(),
  });
  const nearPort = (p: THREE.Vector3): Port | null => {
    let best: Port | null = null;
    let d = 0.17;
    for (const port of PORTS) {
      const [x, y] = R.ports[port];
      const now = Math.hypot(p.x - x, p.y - y);
      if (now < d) {
        d = now;
        best = port;
      }
    }
    return best;
  };
  let warned = false;
  for (const h of HOSES)
    hands.add({
      object: rig.grips.hoses[h],
      onDrag(ray) {
        if (model.gas) {
          if (!warned) refuse('Turn the gas off before you move a hose.');
          warned = true;
          return;
        }
        const p = onBench(ray);
        if (!p) return;
        hoses[h].held = true;
        hoses[h].at.set(p.x, Math.max(S + 0.03, p.y), 0);
      },
      onRelease() {
        warned = false;
        const m = hoses[h];
        if (!m.held) return;
        m.held = false;
        // let go at an end of the jacket and the hose is pushed on; anywhere else and it goes back where it was
        const port = nearPort(m.at);
        if (port) moveHose(h, port);
        send(m);
      },
      onTap: () => void moveHose(h),
    });
  hands.add({
    object: rig.grips.gas,
    onDrag(ray) {
      const p = onBench(ray);
      if (!p) return;
      gasHeld = true;
      gasAngle = clamp(Math.atan2(p.y - R.gas.y, p.x - R.gas.x), 0, Math.PI / 2);
    },
    onRelease() {
      if (!gasHeld) return;
      gasHeld = false;
      // in line with the pipe the tap is open
      if (gasAngle < Math.PI / 4 !== model.gas) turnGas();
    },
    onTap: () => void turnGas(),
  });
  const carry = (m: Mover) => (ray: THREE.Ray) => {
    const p = onBench(ray);
    if (!p) return;
    m.held = true;
    m.at.set(p.x, Math.max(S + 0.03, p.y), 0);
  };
  hands.add({
    object: rig.grips.probe,
    onDrag: carry(probe),
    onRelease() {
      if (!probe.held) return;
      probe.held = false;
      // let go over the beaker or the flask and it is dipped there; anywhere else and it goes back on its stand
      const over: Liquid | null = Math.abs(probe.at.x - B.x) < 0.2 ? 'distillate' : Math.abs(probe.at.x - F.x) < 0.25 ? 'flask' : null;
      if (!over) model.lift();
      else if (over !== model.probeAt) dip(over);
      send(probe);
    },
    onTap: () => void dip(nextLiquid()),
  });
  const plateX = (R.plate.sea + R.plate.distillate) / 2;
  for (const d of DROPS)
    hands.add({
      object: rig.grips.droppers[d],
      enabled: () => squeeze[d] < 0,
      onDrag: carry(droppers[d]),
      onRelease() {
        const m = droppers[d];
        if (!m.held) return;
        m.held = false;
        if (Math.abs(m.at.x - plateX) < 0.24) drop(d);
        send(m);
      },
      onTap: () => void drop(d),
    });

  /* ---------- what is shown ---------- */
  const to = new THREE.Vector3();
  /** move something along its hop to `to` */
  const hop = (m: Mover, dt: number, height: number) => {
    if (m.held) return;
    if (m.t >= 1 && m.at.distanceTo(to) > 0.004) send(m);
    if (m.t < 1) {
      m.t = ctx.reducedMotion ? 1 : Math.min(1, m.t + dt / 0.55);
      const e = smooth(0, 1, m.t);
      m.at.lerpVectors(m.from, to, e);
      m.at.y += Math.sin(Math.PI * e) * height;
    } else m.at.copy(to);
  };
  const tint = new THREE.Color();
  const view = (): StillView => ({
    reading: degrees(model.reading),
    where: model.bulb === 'arm' ? 'bulb at the side arm' : 'bulb in the liquid',
    what: model.bulb === 'arm' ? 'the vapour' : 'the seawater',
    distillate: model.probed.distillate,
    flask: model.probed.flask,
    left: Math.round(model.left),
    collected: Math.round(model.distillate),
    steam: Math.round(model.steam),
  });
  let stamp = '';
  let wait = 0;
  let wasRight = false;
  let wasSolved = false;
  const draw = (dt: number) => {
    const shut = model.run(dt);
    time += dt;
    wait -= dt;
    if (noteT > 0) noteT -= dt;
    if (shut) {
      ctx.sound('click');
      say(CUT_OUT, 9);
    }
    if (model.setRight && !wasRight) {
      wasRight = true;
      ctx.sound('right');
    }
    if (model.solved && !wasSolved) {
      wasSolved = true;
      ctx.sound('bell');
    }
    const boiling = model.boiling;
    const flow = model.flow;
    const k = ctx.reducedMotion ? 1 : damp(12, dt);

    // the thermometer slides in the bung
    if (!thermoHeld) thermoY += (R.bulb[model.bulb] - thermoY) * k;
    rig.setThermo(thermoY, model.reading);

    // the hoses
    for (const h of HOSES) {
      const m = hoses[h];
      const port = model.hoses[h];
      const [tx, ty] = port ? R.ports[port] : R.hoses[h].rest;
      to.set(tx, ty, 0);
      hop(m, dt, 0.08);
      const near = m.held ? nearPort(m.at) : null;
      const [dx, dy] = m.held ? (near ? R.push[near] : [0, 1]) : port ? R.push[port] : [0, -1];
      aim[h].x += (dx - aim[h].x) * k;
      aim[h].y += (dy - aim[h].y) * k;
      const l = Math.hypot(aim[h].x, aim[h].y) || 1;
      rig.setHose(h, m.at.x, m.at.y, aim[h].x / l, aim[h].y / l);
    }

    // the gas tap, the flame and the bubbles
    if (!gasHeld) gasAngle += ((model.gas ? 0 : Math.PI / 2) - gasAngle) * k;
    rig.setGas(gasAngle);
    const flicker = ctx.reducedMotion ? 0 : Math.sin(time * 31) * 0.003;
    rig.setPuff(PUFF.flame, model.gas, F.x, S + 0.165 + flicker, 0.02 + flicker, 0.036 + flicker * 2, 0x5aa0ff);
    const level = F.full * (0.2 + (0.8 * model.left) / STILL.volume);
    for (let i = 0; i < PUFF.bubbleCount; i++) {
      const p = (time * 1.4 + i * 0.27) % 1;
      rig.setPuff(PUFF.bubbles + i, boiling, F.x + (i - 1.5) * 0.034, F.bottom + 0.012 + p * (level - 0.02), 0.005 + 0.004 * p, 0.005 + 0.004 * p, 0xffffff, 0.03);
    }

    // the seawater in the flask, as slices of a ball; darker as the salt gets more concentrated
    tint.copy(SEA).lerp(STRONG, clamp((model.conc - STILL.salt) / 140, 0, 1));
    const slice = level / CYL.slices;
    for (let i = 0; i < CYL.slices; i++) {
      const y = (i + 0.5) * slice;
      rig.setCyl(CYL.flask + i, true, F.x, F.bottom + i * slice, Math.sqrt(Math.max(0, y * (2 * F.r - y))) * 0.97, slice, tint);
    }

    // the cooling water: a full jacket, or a trickle along its floor
    const J = R.condenser.jacket;
    const [ux, uy] = R.condenser.up;
    if (flow === 'right') rig.setCyl(CYL.jacket, true, J.from[0], J.from[1], J.r - 0.006, J.length, 0x2f86d8, lean);
    else if (flow === 'reversed') rig.setCyl(CYL.jacket, true, J.from[0] - ux * 0.027, J.from[1] - uy * 0.027, 0.013, J.length, 0x2f86d8, lean);
    else rig.setCyl(CYL.jacket, false);

    // the distillate drips into the beaker; steam leaves the end if the vapour is not all condensed
    const period = flow === 'right' ? 0.45 : 0.8;
    const fall = (time % period) / period;
    const surface = S + 0.004 + (B.full * model.distillate) / (STILL.volume - STILL.cutOut);
    rig.setCyl(CYL.drip, boiling && flow !== 'none', EX + 0.014, EY - 0.03 - fall * (EY - 0.05 - surface), 0.006, 0.022, PURE);
    rig.setCyl(CYL.distillate, model.distillate > 0.2, B.x, S + 0.004, B.r - 0.005, surface - S - 0.004, PURE);
    for (let i = 0; i < PUFF.steamCount; i++) {
      const p = (time * 0.6 + i / PUFF.steamCount) % 1;
      const size = (0.014 + 0.034 * p) * (1 - smooth(0.75, 1, p));
      rig.setPuff(PUFF.steam + i, boiling && flow === 'reversed', EX + 0.03 + p * 0.1 + Math.sin(i * 2.1 + time * 2) * 0.012, EY + 0.01 + p * 0.3, size, size, 0xffffff, 0.02);
    }

    // the salt probe
    const where = model.probeAt;
    if (where === 'distillate') to.set(B.x - 0.03, S + 0.03, 0);
    else if (where === 'flask') to.set(R.sideNeck.x, R.sideNeck.y, 0);
    else to.set(R.probe.x, R.probe.y, 0);
    hop(probe, dt, probe.from.x < -0.3 || to.x < -0.3 ? 0.5 : 0.25);
    probeTilt += ((probe.held ? 0 : where === 'distillate' ? -0.3 : where === 'flask' ? R.sideNeck.tilt * smooth(0.6, 1, probe.t) : 0) - probeTilt) * k;
    rig.setProbe(probe.at.x, probe.at.y, probeTilt);

    // the droppers and the drops on the warm plate
    for (const d of DROPS) {
      const m = droppers[d];
      if (squeeze[d] >= 0) squeeze[d] += dt;
      if (squeeze[d] >= 1.4) squeeze[d] = -1;
      if (squeeze[d] >= 0) to.set(R.plate[d], R.plate.y + 0.07, 0);
      else to.set(R.droppers[d][0], R.droppers[d][1], 0);
      hop(m, dt, 0.16);
      rig.setDropper(d, m.at.x, m.at.y);
      const t = model.dropT[d];
      const wet = t !== null && t > 0.7 && t < DRY_SECONDS;
      rig.setCyl(d === 'sea' ? CYL.dropSea : CYL.dropPure, wet, R.plate[d], R.plate.y, 0.026 * (1 - smooth(0.9, DRY_SECONDS, t ?? 0)), 0.005, d === 'sea' ? SEA : PURE);
    }
    // the seawater's drop leaves white crystals of salt
    const grown = model.dropT.sea === null ? 0 : smooth(1.1, DRY_SECONDS, model.dropT.sea);
    for (let i = 0; i < PUFF.crystalCount; i++) {
      const a = i * 2.4;
      const r = 0.006 + (i % 3) * 0.006;
      rig.setPuff(PUFF.crystals + i, grown > 0, R.plate.sea + Math.cos(a) * r, R.plate.y + 0.003, (0.0045 + (i % 2) * 0.002) * grown, 0.003 * grown, 0xffffff, Math.sin(a) * r);
    }

    const now = `${degrees(model.reading)}|${model.bulb}|${model.probed.distillate}|${model.probed.flask}|${Math.round(model.left)}|${Math.round(model.distillate)}|${Math.round(model.steam)}`;
    if (now !== stamp && wait <= 0) {
      stamp = now;
      wait = 0.12;
      rig.draw(view());
    }
  };

  const flowWords = (): string => {
    const flow = model.flow;
    if (flow === 'right') return 'In at the lower end: the jacket is full';
    if (flow === 'reversed') return 'In at the upper end: the jacket is only part full';
    return model.hoses.in === null && model.hoses.out === null ? 'Hoses not connected' : 'Only one hose connected';
  };
  const probeWords = (v: number | null): string => (v === null ? 'not read' : `${v} g/dm³`);
  const at = { thermo: new THREE.Vector3(), steam: new THREE.Vector3(), beaker: new THREE.Vector3(), sea: new THREE.Vector3(), pure: new THREE.Vector3() };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      draw(0);
    },
    update(dt) {
      draw(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (noteT > 0) return note;
      if (model.boiling) {
        if (model.flow === 'reversed') return 'Steam is leaving the end of the condenser and little distillate collects. The cold water goes in at the upper end and runs straight out, so the jacket only part fills and some vapour is not condensed. Turn the gas off and change the hoses over.';
        if (model.bulb === 'liquid') return `The bulb is in the boiling seawater, which reads ${degrees(model.reading)}: above 100 °C, and rising as the salt gets more concentrated. That is not the temperature of the vapour that distils over. Slide the bulb up level with the side arm.`;
        return 'The water boils, its vapour condenses in the cold inner tube and drips into the beaker as the distillate. The vapour at the side arm stays at 100 °C, the boiling point of pure water.';
      }
      if (model.gas) return 'The seawater is heating up. Watch the thermometer.';
      if (model.flow === 'none') return 'Slide the thermometer, then push the two hoses onto the ends of the condenser. The blue hose brings cold water from the tap and the grey hose takes it to the sink. Which end should the cold water go in?';
      if (!model.setRight) {
        if (model.sawSteam && model.flow === 'reversed') return 'Change the hoses over so that the cold water goes in at the lower end of the jacket, then light the burner again.';
        if (model.sawLiquid && model.bulb === 'liquid') return 'Slide the thermometer up until its bulb is level with the side arm, then light the burner again.';
        return 'Turn the gas tap to light the burner, then watch the thermometer and the end of the condenser.';
      }
      if (model.probed.distillate === null) return 'Pure water has distilled over at 100 °C. Dip the salt probe in the distillate: is there any salt in it?';
      if (model.probed.flask === null) return `The distillate holds no salt. Now dip the probe in the flask: all ${saltMass()} g of salt is still there, in less water.`;
      if (!model.flaskRose) return `The flask reads ${STILL.salt} g/dm³, the same as the seawater at the start, because it has just been refilled. Boil some water away, turn the gas off and dip the probe again.`;
      if (!model.dried('sea')) return 'Put a drop of seawater on the warm plate with its dropper and watch it dry.';
      if (!model.dried('distillate')) return 'Now put a drop of the distillate on the warm plate.';
      return `The distillate reads 0 g/dm³ and its drop left nothing: it is pure water. The flask reads ${model.probed.flask} g/dm³, because the same ${saltMass()} g of salt is in less water. Distillation has separated the water from the salt.`;
    },
    readout() {
      return [
        { label: 'Thermometer', value: `${degrees(model.reading)}, bulb ${model.bulb === 'arm' ? 'at the side arm' : 'in the liquid'}`, tone: model.setRight ? ('ok' as const) : ('plain' as const) },
        { label: 'Cooling water', value: flowWords(), tone: model.flow === 'right' ? ('ok' as const) : ('plain' as const) },
        { label: 'Salt probe', value: `Distillate ${probeWords(model.probed.distillate)}, flask ${probeWords(model.probed.flask)}`, tone: model.probed.distillate !== null && model.flaskRose ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      return [
        { id: 'thermo', label: model.bulb === 'arm' ? 'Thermometer down' : 'Thermometer up', run: () => void slide() },
        ...HOSES.map((h) => ({ id: `hose-${h}`, label: `${HOSE_NAME[h]} to ${model.nextPort(h)} end`, disabled: model.gas, run: () => void moveHose(h) })),
        { id: 'gas', label: model.gas ? 'Turn gas off' : model.spent ? 'Refill and light the burner' : 'Light the burner', run: () => void turnGas() },
        { id: 'probe', label: `Probe the ${nextLiquid()}`, run: () => void dip(nextLiquid()) },
        { id: 'drop', label: `Drop of ${DROP_NAME[nextDrop()]}`, disabled: squeeze.sea >= 0 || squeeze.distillate >= 0, run: () => void drop(nextDrop()) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      rig.root.updateWorldMatrix(true, false);
      const w = rig.root.matrixWorld;
      const out: SimLabel[] = [{ id: 'still-thermo', position: at.thermo.set(F.x - 0.3, 1.66, R.z).applyMatrix4(w), text: degrees(model.reading), sub: model.bulb === 'arm' ? 'vapour at the side arm' : 'in the liquid' }];
      if (model.boiling && model.flow === 'reversed') out.push({ id: 'still-steam', position: at.steam.set(EX - 0.3, EY + 0.2, R.z).applyMatrix4(w), text: 'Steam escaping', sub: 'vapour not condensed' });
      if (model.distillate >= 1) out.push({ id: 'still-distillate', position: at.beaker.set(B.x + 0.2, S + 0.2, R.z).applyMatrix4(w), text: 'Distillate', sub: `${Math.round(model.distillate)} cm³` });
      if (model.dried('sea')) out.push({ id: 'still-sea', position: at.sea.set(R.plate.sea - 0.04, S + 0.09, R.z).applyMatrix4(w), text: 'Salt crystals', sub: 'from the seawater' });
      if (model.dried('distillate')) out.push({ id: 'still-pure', position: at.pure.set(R.plate.distillate + 0.1, S + 0.3, R.z).applyMatrix4(w), text: 'Nothing left', sub: 'from the distillate' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      rig.setThermo(R.bulb.liquid, STILL.room);
      for (const h of HOSES) rig.setHose(h, R.hoses[h].rest[0], R.hoses[h].rest[1], 0, -1);
      rig.setGas(Math.PI / 2);
      rig.setProbe(R.probe.x, R.probe.y);
      for (const d of DROPS) rig.setDropper(d, R.droppers[d][0], R.droppers[d][1]);
      rig.draw(IDLE_VIEW);
    },
  };
}
