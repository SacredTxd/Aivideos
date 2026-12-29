// The ammonia station: one factor at a time. The student puts the iron in, turns the wheel of the pressure and then that
// of the temperature, and runs the converter after each change. The model (chem-ammonia.model.ts) holds the numbers; this
// file reads the hands, moves the molecules and keeps the screen.
import * as THREE from 'three';
import { BASKET, type DeskRig, type DeskView, type Dot, GLASS_TUBE, paintDesk, WHEELS } from '../../../world/exhibits/chem/chem-ammonia';
import { fittedShot } from '../../arrows';
import { Carried, wheel } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { AmmoniaModel, HEAT, levelOf, NITROGEN, PRESSURE, reactedFor, type Run, RUN } from './chem-ammonia.model';

const percent = (v: number): string => `${(v * 100).toFixed(v < 0.0995 ? 1 : 0)}%`;
/** how far a wheel turns for one step, in radians */
const NOTCH = 0.55;

/** The molecules in the window: 0 to 7 are nitrogen, and each has three of hydrogen after it. */
class Swarm {
  readonly dots: (Dot & { vx: number; vy: number; spin: number })[] = [];
  private readonly made = Array.from({ length: NITROGEN }, () => false);
  private wait = 0;
  constructor() {
    for (let i = 0; i < NITROGEN * 4; i++) {
      const a = Math.random() * 6.28;
      const v = (i < NITROGEN ? 0.16 : 0.4) * (0.7 + Math.random() * 0.6);
      this.dots.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, kind: i < NITROGEN ? 'n2' : 'h2', flash: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: (Math.random() - 0.5) * 5 });
    }
  }
  private flip(k: number): void {
    const on = (this.made[k] = !this.made[k]);
    const d = this.dots;
    const h = NITROGEN + k * 3;
    const kinds: Dot['kind'][] = on ? ['nh3', 'nh3', 'gone', 'gone'] : ['n2', 'h2', 'h2', 'h2'];
    [k, h, h + 1, h + 2].forEach((i, j) => {
      const m = d[i];
      // what comes out begins where the reaction was
      if (j) Object.assign(m, { x: d[k].x, y: d[k].y });
      m.kind = kinds[j];
      m.flash = 1;
    });
  }
  /** `share`: of ammonia in the gas now. `quick`: the temperature's effect on how fast they move. */
  update(dt: number, share: number, quick: number, busy: boolean): void {
    for (const m of this.dots) {
      m.x += m.vx * dt * quick;
      m.y += m.vy * dt * quick;
      m.a += m.spin * dt;
      m.flash = Math.max(0, m.flash - dt * 2.2);
      if (m.x < 0 || m.x > 1) m.vx = Math.abs(m.vx) * (m.x < 0 ? 1 : -1);
      if (m.y < 0 || m.y > 1) m.vy = Math.abs(m.vy) * (m.y < 0 ? 1 : -1);
      m.x = Math.min(1, Math.max(0, m.x));
      m.y = Math.min(1, Math.max(0, m.y));
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    const goal = Math.round(reactedFor(share));
    const now = this.made.filter(Boolean).length;
    const pick = (v: boolean): number => {
      const l = this.made.flatMap((m, i) => (m === v ? [i] : []));
      return l.length ? l[Math.floor(Math.random() * l.length)] : -1;
    };
    if (now !== goal) {
      this.flip(pick(now > goal));
      this.wait = 0.25;
    } else if (busy && now > 0 && now < NITROGEN) {
      // equilibrium: one is made and another splits up, all the time
      const [a, b] = [pick(false), pick(true)];
      this.flip(a);
      this.flip(b);
      this.wait = 1.3;
    }
  }
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DeskRig;
  const model = new AmmoniaModel();
  const swarm = new Swarm();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.94);
  let press = 0;
  let heat = 0;
  let go = 0;
  let since = 1;
  /** what a wheel was turned since its last step */
  const turned = { press: 0, heat: 0 };

  const step = (which: 'press' | 'heat', d: -1 | 1): boolean => {
    const done = which === 'press' ? model.press(d) : model.heat(d);
    if (done) ctx.sound('tick');
    return done;
  };
  const by = (which: 'press' | 'heat', a: number): void => {
    turned[which] += a;
    if (which === 'press') press += a;
    else heat += a;
    while (Math.abs(turned[which]) >= NOTCH) {
      const d = Math.sign(turned[which]) as -1 | 1;
      turned[which] -= d * NOTCH;
      step(which, d);
    }
  };
  const nudge = (which: 'press' | 'heat', d: -1 | 1): void => {
    if (!step(which, d)) return;
    if (which === 'press') press += d * NOTCH;
    else heat += d * NOTCH;
  };
  const run = (): void => {
    if (!model.run()) return;
    go = 1;
    ctx.sound('hiss');
  };
  wheel(rig, hands, { grip: 'pressure', enabled: () => model.canPressure, turned: (a) => by('press', a) });
  wheel(rig, hands, { grip: 'heat', enabled: () => model.canHeat, turned: (a) => by('heat', a) });
  hands.add({ object: rig.grips.go, enabled: () => model.canRun, onTap: run });
  const basket = new Carried(rig, hands, {
    grip: 'basket',
    rest: [...BASKET.rest],
    goal: [...BASKET.goal],
    enabled: () => model.canIron && !model.iron,
    done() {
      model.setIron(true);
      basket.stay(1e9);
      ctx.sound('thud');
    },
  });
  const out = (): void => {
    model.setIron(false);
    basket.stay(0);
  };

  const nameOf = (r: Run): string => (model.compares === 'iron' ? (r.iron ? 'with iron' : 'no iron') : model.compares === 'pressure' ? `${r.atm} atm` : `${r.celsius} °C`);
  const view = (): DeskView => {
    const runs = model.kept.map((r) => ({ run: r, name: nameOf(r), until: RUN.seconds as number }));
    if (model.running && model.now) runs.push({ run: model.now, name: nameOf(model.now), until: model.t! });
    return { atm: model.atm, celsius: model.celsius, iron: model.iron, runs: runs.slice(-3), dots: model.dots, molecules: swarm.dots };
  };

  const task = (): string => {
    const m = model;
    const l = m.last;
    if (m.running) return 'Watch the line, and the molecules under it.';
    if (m.step === 'iron') return !m.kept.length ? 'One part nitrogen and three parts hydrogen are in the converter at 200 atm and 450 °C. Press Run.' : m.iron ? 'The iron is in. Run it again.' : 'Two minutes, and hardly any ammonia. Put the basket of iron into the converter.';
    if (m.step === 'pressure') return m.fresh ? 'Now press Run, and compare the two lines.' : 'With iron the line climbs fast, then stays level: the dashed line is equilibrium. Now change only the pressure.';
    if (m.step === 'temperature' && l) {
      const up = l.now.atm > l.before.atm;
      return m.fresh ? 'Now press Run, and compare the two lines.' : `${up ? 'Higher' : 'Lower'} pressure: the line climbs ${up ? 'faster and ends higher' : 'more slowly and ends lower'}. Now change only the temperature.`;
    }
    if (m.finding === 'temperature' && l && m.dots.length < 4 && !m.fresh) {
      const up = l.now.celsius > l.before.celsius;
      return `${up ? 'Hotter' : 'Cooler'}: the line climbs ${up ? 'faster, but ends lower' : 'more slowly, but ends higher'}. So plants choose a middle way, about 450 °C and 250 atm. Go on and try others.`;
    }
    return m.fresh ? 'Press Run.' : 'Change something, and guess the new line before you run it.';
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      rig.setLive(true);
      hands.start();
      rig.draw(paintDesk(view()));
    },
    update(dt) {
      if (model.update(dt)) ctx.sound(model.solved && model.finding === 'temperature' && model.dots.length < 4 ? 'right' : 'ping');
      go = Math.max(0, go - dt * 3);
      basket.update(dt);
      swarm.update(ctx.reducedMotion ? dt * 0.4 : dt, model.running || (model.now && !model.fresh) ? model.share : 0, Math.sqrt((model.celsius + 273) / 723), model.iron);
      rig.pose({ atm: model.atm, celsius: model.celsius, iron: basket.at, press, heat, go });
      since += dt;
      // (twenty pictures a second are enough for the screen)
      if (since > 0.05) {
        since = 0;
        rig.draw(paintDesk(view()));
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint: () => (model.canIron && !model.iron ? 'Drag the basket of iron into the glass converter.' : model.canPressure ? 'Turn the blue wheel, or use the buttons.' : model.canHeat ? 'Turn the red wheel, or use the buttons.' : 'Press the green button.'),
    readout: () => [
      { label: 'Converter', value: `${model.atm} atm, ${model.celsius} °C, ${model.iron ? 'iron' : 'no iron'}` },
      { label: 'Ammonia in the gas', value: model.now && (model.running || !model.fresh) ? `${percent(model.share)}${!model.running && model.now.iron ? ` (level ${percent(levelOf(model.now))})` : ''}` : 'not run yet' },
      { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls(): SimControl[] {
      const f = model.compares;
      const off = model.running;
      const start: SimControl = { id: 'run', label: 'Run', icon: 'none', main: model.canRun, disabled: !model.canRun, run };
      const list: SimControl[] =
        f === 'iron'
          ? [model.iron ? { id: 'iron-out', label: 'Take the iron out', icon: 'none', disabled: !model.canIron || model.step === 'iron', run: out } : { id: 'iron-in', label: 'Put the iron in', icon: 'none', disabled: !model.canIron || basket.busy, main: model.canIron && !model.canRun, run: () => basket.send() }, start]
          : f === 'pressure'
            ? [
                { id: 'low', label: 'Lower pressure', icon: 'down', disabled: off || model.atm <= PRESSURE.min, run: () => nudge('press', -1) },
                start,
                { id: 'high', label: 'Higher pressure', icon: 'up', disabled: off || model.atm >= PRESSURE.max, run: () => nudge('press', 1) },
              ]
            : [
                { id: 'cool', label: 'Cooler', icon: 'down', disabled: off || model.celsius <= HEAT.min, run: () => nudge('heat', -1) },
                start,
                { id: 'hot', label: 'Hotter', icon: 'up', disabled: off || model.celsius >= HEAT.max, run: () => nudge('heat', 1) },
              ];
      if (model.step === 'free') list.push({ id: 'other', label: f === 'pressure' ? 'Change the temperature' : f === 'temperature' ? 'Change the iron' : 'Change the pressure', icon: 'none', disabled: off, run: () => model.other() });
      return list;
    },
    labels: () => (model.step === 'iron' && model.kept.length && !model.iron && !basket.busy ? [{ id: 'iron', position: rig.toWorld(new THREE.Vector3(BASKET.rest[0], BASKET.rest[1] + 0.16, BASKET.rest[2])), text: 'Iron' }] : model.running ? [{ id: 'tube', position: rig.toWorld(new THREE.Vector3(GLASS_TUBE.x, WHEELS.y + 0.36, GLASS_TUBE.z)), text: `${Math.round(model.t! / 5) * 5} s` }] : []),
    stop() {
      hands.dispose();
      rig.setLive(false);
      rig.pose({ atm: 200, celsius: 450, iron: new THREE.Vector3(...BASKET.rest), press: 0, heat: 0, go: 0 });
    },
  };
}

