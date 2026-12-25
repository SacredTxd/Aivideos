// Transformer bench and model power line. Everything is handled on the table: the student lifts a loose coil
// (100, 200 or 400 turns) along the bench and lowers it on to the core's open limb (drag it, or tap it), flicks
// the supply's switch between a.c. and steady d.c., and throws the knife switch at each end of the model line
// over to DIRECT or to that end's transformer (drag the yellow handle round, or tap it). There is no slider:
// the buttons do the same as the hands for anyone who cannot drag.
// The model (power-transformer.model.ts) holds every figure.
import * as THREE from 'three';
import type { TransformerRig } from '../../../world/exhibits/power/power-transformer';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { BENCH, GRID, TransformerModel, type Throw } from './power-transformer.model';

const approach = (from: number, to: number, step: number): number => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TransformerRig;
  const model = new TransformerModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 3.7);
  const railAt = new THREE.Vector3();
  const railDir = new THREE.Vector3();
  rig.rail(railAt, railDir);
  const LIMB = rig.spots.limb;
  const T = rig.throwAngle;

  let running = false;
  let focus: 'bench' | 'line' = 'bench';
  const coils = BENCH.coils.map((turns, i) => ({ turns, home: rig.spots.pegs[i], x: rig.spots.pegs[i], wantX: rig.spots.pegs[i], lift: 0, to: 'home' as 'home' | 'limb', held: false, seated: false }));
  let grabOffset = 0;
  let yoke = 0;
  let needle = 0;
  let bulb = 0;
  let lever = 0;
  let town = 0;
  let heat = 0;
  // the knife switches: station end, then town end. Positive angles lean to DIRECT, negative to the transformer.
  const knives = [0, 1].map((k) => {
    const centre = new THREE.Vector3();
    const axis = new THREE.Vector3();
    const zero = new THREE.Vector3();
    rig.pivot(k as 0 | 1, centre, axis, zero);
    return { angle: 0, to: 0, held: false, turner: new Turner(centre, axis, zero), closed: 'open' as Throw };
  });
  const tagAt = Array.from({ length: 9 }, () => new THREE.Vector3());

  /** Send a coil to the core's open limb, or back to its peg. Only one coil fits on the limb. */
  const send = (i: number, where: 'home' | 'limb') => {
    focus = 'bench';
    if (where === 'limb') for (const c of coils) c.to = 'home';
    coils[i].to = where;
  };
  const flick = () => {
    focus = 'bench';
    model.supply = model.supply === 'ac' ? 'dc' : 'ac';
    ctx.sound('click');
  };
  /** Throw a knife switch over: from open it goes to DIRECT first. */
  const throwOver = (k: number) => {
    focus = 'line';
    knives[k].to = knives[k].to > 0 ? -T : T;
  };

  coils.forEach((c, i) =>
    hands.add({
      object: rig.coils[i],
      hint: true,
      onGrab(ray) {
        c.held = true;
        c.wantX = c.x;
        grabOffset = alongLine(ray, railAt, railDir) - c.x;
      },
      onDrag(ray) {
        c.wantX = Math.max(LIMB - 0.1, Math.min(0.1, alongLine(ray, railAt, railDir) - grabOffset));
      },
      onRelease() {
        c.held = false;
        send(i, Math.abs(c.wantX - LIMB) < 0.36 ? 'limb' : 'home');
      },
      onTap() {
        // a tap sends it across: on to the core from its peg, or back again
        send(i, Math.abs(c.x - LIMB) < 0.05 ? 'home' : 'limb');
      },
    }),
  );
  hands.add({ object: rig.supply, hint: true, onRelease: (meant) => meant && flick() });
  knives.forEach((s, k) =>
    hands.add({
      object: rig.knives[k],
      hint: true,
      onGrab(ray) {
        s.held = true;
        focus = 'line';
        s.turner.grab(ray);
      },
      onDrag(ray) {
        s.angle = Math.max(-T, Math.min(T, s.angle + s.turner.drag(ray)));
      },
      onRelease() {
        s.held = false;
        s.to = s.angle > 0.4 ? T : s.angle < -0.4 ? -T : 0;
      },
      onTap() {
        throwOver(k);
      },
    }),
  );

  const nextCoils = (): string => {
    const left = BENCH.coils.filter((t) => !model.readings.has(t));
    return left.length === 1 ? `Now try the ${left[0]}-turn coil.` : `Now try the other coils (${left.join(' and ')} turns).`;
  };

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
      /* the loose coils: lifted clear of the core, carried along the bench, lowered */
      let open = false;
      let onCore: (typeof coils)[number] | null = null;
      for (const c of coils) {
        const target = c.to === 'limb' ? LIMB : c.home;
        // a coil on its way to the limb waits high above while another is still leaving it
        const waiting = c.to === 'limb' && !c.held && coils.some((o) => o !== c && Math.abs(o.x - LIMB) < 0.45);
        const goal = c.held ? c.wantX : target;
        const arrived = Math.abs(c.x - goal) < 0.002;
        const want = c.held ? 1 : waiting ? 2 : arrived ? 0 : 1;
        const near = Math.abs(c.x - LIMB) < 0.3;
        if (near && (c.lift > 0.01 || want > 0)) open = true;
        if (c.lift !== want && !(c.held && c.lift >= 1)) {
          // below the top of the limb, a coil moves only once the top of the core has swung clear
          if (!(near && yoke < 0.95 && Math.min(c.lift, want) < 1)) c.lift = approach(c.lift, want, 5 * dt);
        } else if (!arrived) c.x = approach(c.x, goal, (c.held ? 5 : 2.2) * dt);
        const seated = c.to === 'limb' && !c.held && Math.abs(c.x - LIMB) < 0.002 && c.lift === 0;
        if (seated && !c.seated) ctx.sound('thud');
        c.seated = seated;
        if (seated) onCore = c;
      }
      yoke = approach(yoke, open ? 1 : 0, 5 * dt);
      model.coil = onCore && yoke < 0.02 ? onCore.turns : null;

      /* the knife switches */
      knives.forEach((s, k) => {
        if (!s.held) s.angle = approach(s.angle, s.to, 5 * dt);
        const closed: Throw = s.held ? 'open' : s.angle >= T - 0.01 ? 'direct' : s.angle <= -T + 0.01 ? 'transformer' : 'open';
        if (closed !== s.closed) {
          s.closed = closed;
          if (closed !== 'open') ctx.sound('thud');
        }
        if (k === 0) model.station = closed;
        else model.town = closed;
      });

      for (const e of model.step(dt)) ctx.sound(e === 'reading' || e === 'stepped' ? 'ping' : 'tick');

      /* what the meter, the lamps and the line show */
      const ease = 1 - Math.exp(-dt * 8);
      needle += (model.volts - needle) * ease;
      bulb += (Math.min(1, model.volts / 24) - bulb) * ease;
      lever = approach(lever, model.supply === 'dc' ? 1 : 0, 6 * dt);
      const line = model.line;
      // the picture only: dim lamps still have to be seen to be lit
      town += ((line.share > 0 ? 0.1 + 0.9 * line.share * line.share : 0) - town) * ease;
      heat += (Math.min(1, line.lost / 1000) - heat) * ease;
      rig.pose({ coils, yoke, volts: needle, dc: lever, bulb, switches: [knives[0].angle, knives[1].angle], town, heat });
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const line = model.line;
      if (!model.benchDone) {
        if (model.readings.size === 0 && model.coil === null) return 'Lift one of the three loose coils on to the open limb of the iron core, and read the voltmeter.';
        if (model.supply === 'dc' && model.readings.size < BENCH.coils.length) return 'The supply is on steady d.c. Flick its switch back to a.c. to take the other readings.';
        if (model.readings.size < BENCH.coils.length) return `${nextCoils()} Compare each reading with the number of turns.`;
        if (model.coil === null) return 'Put any coil on the core, then flick the supply’s switch to steady d.c. and watch the voltmeter.';
        return 'Now flick the supply’s switch to steady d.c. and watch the voltmeter.';
      }
      if (line.state === 'too-high' || line.state === 'too-low') return 'The two ends do not match, so the town’s circuit breaker has opened. Throw both knife switches the same way.';
      if (!model.directSeen) return 'Now the model power line. Throw both knife switches to DIRECT and read the current in the line.';
      if (!model.steppedSeen) return 'Half the power is lost as heat in the line. Throw both knife switches over to the transformers and read it again.';
      return 'Ten times the voltage, a tenth of the current: the power lost as heat (I²R) is a hundred times smaller.';
    },
    readout() {
      const line = model.line;
      const wire =
        line.state === 'open'
          ? 'Not connected: close both knife switches'
          : line.state === 'too-high'
            ? 'Step-up only: about 2000 V would reach the town’s 200 V lamps, so its breaker stays open'
            : line.state === 'too-low'
              ? 'Step-down only: 20 V at most would reach the town’s 200 V lamps, so its breaker stays open'
              : `${line.lineVolts.toFixed(0)} V, ${line.lineAmps.toFixed(1)} A. Lost as heat: ${line.lost.toFixed(0)} W`;
      const taken = BENCH.coils.map((t) => `${t} turns: ${model.readings.has(t) ? `${model.readings.get(t)!.toFixed(0)} V` : '?'}`);
      const bench = { label: 'Readings on a.c.', value: `${taken.join(', ')}. Steady d.c.: ${model.dcTried ? '0 V' : '?'}`, tone: model.benchDone ? ('ok' as const) : undefined };
      // the panel follows the half of the table the student touched last
      if (focus === 'line') {
        const lamps = line.delivered > 0 ? `Receives ${line.delivered.toFixed(0)} W of ${GRID.power} W, at ${line.townVolts.toFixed(0)} V: lamps ${line.state === 'stepped' ? 'bright' : 'dim'}` : 'Dark';
        const seen = [`Direct: ${model.directSeen ? '1000 W lost' : '?'}`, `Through the transformers: ${model.steppedSeen ? '10 W lost' : '?'}`];
        return [
          { label: 'Power line', value: wire },
          { label: 'Town', value: lamps, tone: line.state === 'stepped' ? ('ok' as const) : undefined },
          { label: 'Both ways', value: seen.join('. '), tone: model.gridDone ? ('ok' as const) : undefined },
        ];
      }
      const meter =
        model.coil === null
          ? 'No coil on the core: 0 V'
          : model.supply === 'dc'
            ? `0 V with the ${model.coil}-turn coil on steady d.c.`
            : `${model.volts.toFixed(0)} V with the ${model.coil}-turn coil (${BENCH.supplyVolts} V × ${model.coil} ÷ ${BENCH.primaryTurns})`;
      return [{ label: 'Voltmeter', value: meter }, bench, { label: 'Power line', value: line.state === 'open' ? 'Not connected yet' : wire, tone: model.gridDone ? ('ok' as const) : undefined }];
    },
    controls() {
      const on = coils.find((c) => c.to === 'limb');
      const next = on ? (coils.indexOf(on) + 1) % coils.length : 0;
      return [
        { id: 'coil', label: `Put on ${coils[next].turns} turns`, run: () => send(next, 'limb') },
        { id: 'supply', label: model.supply === 'ac' ? 'Switch to d.c.' : 'Switch to a.c.', run: flick },
        { id: 'station-switch', label: knives[0].to > 0 ? 'Station: step up' : 'Station: direct', run: () => throwOver(0) },
        { id: 'town-switch', label: knives[1].to > 0 ? 'Town: step down' : 'Town: direct', run: () => throwOver(1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const line = model.line;
      const out: SimLabel[] = coils.map((c, i) => ({
        id: `coil-${c.turns}`,
        position: rig.tags.coils[i].getWorldPosition(tagAt[i]),
        text: c.seated ? `Secondary: ${c.turns} turns` : `${c.turns} turns`,
      }));
      out.push({ id: 'primary', position: rig.tags.primary.getWorldPosition(tagAt[3]), text: `Primary: ${BENCH.primaryTurns} turns`, sub: `on ${BENCH.supplyVolts} V ${model.supply === 'ac' ? 'a.c.' : 'steady d.c.'}` });
      out.push({ id: 'meter', position: rig.tags.meter.getWorldPosition(tagAt[4]), text: `${model.volts.toFixed(1)} V` });
      if (line.lineVolts > 0)
        out.push({
          id: 'line',
          position: rig.tags.line.getWorldPosition(tagAt[5]),
          text: line.lineAmps > 0 ? `${line.lineVolts.toFixed(0)} V, ${line.lineAmps.toFixed(1)} A` : `${line.lineVolts.toFixed(0)} V, no current`,
          sub: line.lineAmps > 0 ? `${line.lost.toFixed(0)} W lost as heat` : undefined,
        });
      if (line.delivered > 0) out.push({ id: 'town', position: rig.tags.town.getWorldPosition(tagAt[6]), text: `Town: ${line.delivered.toFixed(0)} W`, sub: `${line.townVolts.toFixed(0)} V at the lamps` });
      if (model.station === 'transformer') out.push({ id: 'step-up', position: rig.tags.stepUp.getWorldPosition(tagAt[7]), text: 'Step-up 1 : 10' });
      if (model.town === 'transformer') out.push({ id: 'step-down', position: rig.tags.stepDown.getWorldPosition(tagAt[8]), text: 'Step-down 10 : 1' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setHighlight(false);
      rig.pose({ coils: coils.map((c) => ({ x: c.home, lift: 0 })), yoke: 0, volts: 0, dc: 0, bulb: 0, switches: [0, 0], town: 0, heat: 0 });
    },
  };
}
