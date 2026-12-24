// The air sac station: the student stands in front of one alveolus, cut open. First an oxygen molecule is carried by hand
// from the air into a red blood cell, and a carbon dioxide molecule from the blood into the air. After that the lung no longer
// works by itself: the student turns a wheel to keep the blood flowing and pulls a handle to breathe, gets the
// exchange going, and then stops one of the two at a time to see the gradients disappear.
// The model (body-air-sacs.model.ts) holds the levels of the gases; this file reads the hand and moves the exhibit. The small
// molecules show the levels: about 1.7 of them for each kPa. They wander at random, and more cross down a gradient
// than up it.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import { GAS } from '../../data/body/body-air-sacs';
import { ARC, CELLS, LAYERS, type AirSacRig, type Bar } from '../../../world/exhibits/body/body-air-sacs';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, onPlane, Turner } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { AlveolusModel, kPa, STEADY } from './body-air-sacs.model';

type Gas = 'oxygen' | 'carbon';
type Place = 'off' | 'in' | 'air' | 'out' | 'cross' | 'blood' | 'bound';

/** one of the small molecules: where it is, about the middle of the alveolus */
interface Speck {
  place: Place;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** time in this place, and the way across the walls */
  t: number;
  from: [number, number];
  to: [number, number];
  into: 'air' | 'blood';
  size: number;
}

const LANE = (LAYERS.inner + LAYERS.blood) / 2;
/** molecules for each kPa: in the air, and dissolved in the blood */
const COUNT = { oxygen: { air: 1.7, blood: 0.8 }, carbon: { air: 1.7, blood: 1.7 } } as const;
/** crossings a second, for the usual rate, and those back up the gradient */
const NET = { oxygen: 1.5, carbon: 1.2 } as const;
const BACK = 0.5;
const ACROSS = 1.1;
/** how fast the blood runs, as the part of the capillary in a second */
const RUN = 0.15;
const START: Record<Gas, [number, number]> = { oxygen: [-0.12, 0.12], carbon: [0.16, -LANE + 0.02] };
const WALLS = 'It passes through two walls, each only one cell thick: the wall of the alveolus and the wall of the capillary.';
const NAMES: Record<Gas, string> = { oxygen: 'Oxygen', carbon: 'Carbon dioxide' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as AirSacRig;
  const model = new AlveolusModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const R = rng(77);
  const [p, q] = [new THREE.Vector3(), new THREE.Vector3()];
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const turn = new THREE.Quaternion();
  const size = new THREE.Vector3();
  let running = false;
  let nudge = '';
  let last = model.task;

  /* ---- the small molecules ---- */
  const specks: Record<Gas, Speck[]> = { oxygen: [], carbon: [] };
  const due: Record<Gas, { into: number; back: number; mend: number }> = { oxygen: { into: 0, back: 0, mend: 0 }, carbon: { into: 0, back: 0, mend: 0 } };
  const angleIn = (): number => ARC.from + 0.12 + (ARC.to - ARC.from - 0.24) * R();
  const polar = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
  const place = (s: Speck, where: Place, x: number, y: number): void => {
    s.place = where;
    s.x = x;
    s.y = y;
    s.t = 0;
    s.vx = s.vy = 0;
  };
  const count = (gas: Gas, where: Place): number => specks[gas].reduce((n, s) => n + (s.place === where ? 1 : 0), 0);
  const inArc = (x: number, y: number): boolean => {
    const a = Math.atan2(y, x);
    const b = a < 0 ? a + Math.PI * 2 : a;
    return b > ARC.from + 0.08 && b < ARC.to - 0.08;
  };
  /** send one across the two walls, the nearest to them first */
  const cross = (gas: Gas, into: 'air' | 'blood'): void => {
    let best: Speck | null = null;
    for (const s of specks[gas]) {
      if (s.place !== (into === 'blood' ? 'air' : 'blood') || s.t < 0.4) continue;
      if (into === 'air' ? inArc(s.x, s.y) && (!best || R() < 0.35) : !best || s.y < best.y) best = s;
    }
    if (!best) return;
    const a = into === 'blood' ? (inArc(best.x, best.y) ? THREE.MathUtils.clamp(Math.atan2(best.y, best.x) + Math.PI * 2, ARC.from + 0.1, ARC.to - 0.1) : angleIn()) : Math.atan2(best.y, best.x);
    best.place = 'cross';
    best.t = 0;
    best.into = into;
    best.from = [best.x, best.y];
    best.to = polar(a, into === 'blood' ? LANE : LAYERS.air - 0.09);
  };
  const add = (gas: Gas, where: 'in' | 'blood' | 'air'): void => {
    const s = specks[gas].find((k) => k.place === 'off');
    if (!s) return;
    if (where === 'in') place(s, 'in', (R() - 0.5) * 0.16, 0.74);
    else if (where === 'blood') place(s, 'blood', ...polar(ARC.from + 0.02, LAYERS.inner + 0.03 + (LAYERS.blood - LAYERS.inner - 0.06) * R()));
    else place(s, 'air', ...polar(R() * Math.PI * 2, Math.sqrt(R()) * (LAYERS.air - 0.05)));
    s.size = where === 'air' ? 1 : 0;
  };

  const flowSpeed = (): number => (model.finished < 2 ? 1 : model.flow.speed);
  const breathSpeed = (): number => (model.finished < 2 ? 1 : model.breath.speed);

  const moveSpecks = (gas: Gas, dt: number): void => {
    const mesh = rig[gas];
    if (!mesh) return;
    const level = gas === 'oxygen' ? model.air.oxygen : model.air.carbonDioxide;
    const inBlood = gas === 'oxygen' ? model.blood.oxygen : model.blood.carbonDioxide;
    const goes = gas === 'oxygen' ? 'blood' : 'air';
    const d = due[gas];
    d.back += BACK * dt;
    d.into += (BACK + NET[gas] * Math.max(0, gas === 'oxygen' ? model.rate : model.carbonRate)) * dt;
    if (d.into > 1) {
      d.into -= 1;
      cross(gas, goes);
    }
    if (d.back > 1) {
      d.back -= 1;
      cross(gas, goes === 'air' ? 'blood' : 'air');
    }
    // bring the numbers to what the levels say, by the ways the gas really takes
    d.mend += dt * 4;
    if (d.mend > 1) {
      d.mend -= 1;
      const air = count(gas, 'air') + count(gas, 'in') - Math.round(level * COUNT[gas].air);
      const breathing = breathSpeed() > 0.3;
      if (air < 0) {
        if (breathing && gas === 'oxygen') add(gas, 'in');
        else cross(gas, 'air');
      } else if (air > 0) {
        const s = breathing ? specks[gas].filter((k) => k.place === 'air').sort((a, b) => b.y - a.y)[0] : undefined;
        if (s) s.place = 'out';
        else cross(gas, 'blood');
      }
      const blood = count(gas, 'blood') - Math.round(inBlood * COUNT[gas].blood);
      if (blood < 0 && flowSpeed() > 0.2) add(gas, 'blood');
      // oxygen is taken up by the red blood cells
      else if (blood > 0) {
        const s = specks[gas].find((k) => k.place === 'blood' && k.t > 0.5);
        if (s) {
          s.place = 'bound';
          s.t = 0;
        }
      }
    }
    for (const [i, s] of specks[gas].entries()) {
      s.t += dt;
      const jig = (k: number): number => (R() - 0.5) * k * Math.sqrt(dt);
      if (s.place === 'air') {
        s.vx = s.vx * Math.exp(-1.6 * dt) + jig(1.5);
        s.vy = s.vy * Math.exp(-1.6 * dt) + jig(1.5);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const r = Math.hypot(s.x, s.y);
        const most = LAYERS.air - 0.035;
        if (r > most) {
          // back from the wall
          const [nx, ny] = [s.x / r, s.y / r];
          const out = Math.max(0, s.vx * nx + s.vy * ny);
          s.x = nx * most;
          s.y = ny * most;
          s.vx -= 2 * out * nx;
          s.vy -= 2 * out * ny;
        }
      } else if (s.place === 'in' || s.place === 'out') {
        // through the opening at the top
        const up = s.place === 'out';
        const open = Math.abs(s.x) < 0.08 || s.y < LAYERS.air - 0.12;
        const aimX = up && s.y < LAYERS.air ? 0 : s.x;
        const v = 0.55 * Math.max(0.3, breathSpeed());
        s.x += THREE.MathUtils.clamp(aimX - s.x, -v * dt, v * dt) + jig(0.05);
        s.x = s.y > LAYERS.air - 0.06 ? THREE.MathUtils.clamp(s.x, -0.09, 0.09) : s.x;
        if (up ? open : true) s.y += (up ? v : -v) * dt;
        if (up && s.y > 0.74) s.place = 'off';
        else if (!up && s.y < 0.3) {
          s.place = 'air';
          s.vy = -0.25;
          s.vx = (R() - 0.5) * 0.4;
        }
      } else if (s.place === 'cross') {
        const k = Math.min(1, s.t / ACROSS);
        const w = Math.sin(k * Math.PI) * 0.012 * Math.sin(k * 17 + i);
        s.x = s.from[0] + (s.to[0] - s.from[0]) * k + w;
        s.y = s.from[1] + (s.to[1] - s.from[1]) * k;
        if (k >= 1) {
          s.place = s.into;
          s.t = 0;
          s.vx = s.vy = 0;
          if (s.into === 'air') s.vy = 0.25;
        }
      } else if (s.place === 'blood' || s.place === 'bound') {
        const r = Math.hypot(s.x, s.y);
        const a = Math.atan2(s.y, s.x) + Math.PI * 2 + RUN * flowSpeed() * (ARC.to - ARC.from) * dt + jig(0.12);
        const wide = THREE.MathUtils.clamp(r + jig(0.09), LAYERS.inner + 0.018, LAYERS.blood - 0.018);
        [s.x, s.y] = polar(Math.max(a, ARC.from + 0.01), wide);
        if (a > ARC.to - 0.02 || (s.place === 'bound' && s.t > 0.35)) s.place = 'off';
      }
      const want = s.place === 'off' || s.place === 'bound' ? 0 : 1;
      s.size += THREE.MathUtils.clamp(want - s.size, -dt * 3.5, dt * 3.5);
      const k = s.place === 'off' ? 0 : s.size;
      rig.spot(Math.atan2(s.y, s.x), Math.hypot(s.x, s.y), p);
      p.z += ((i * 0.37) % 1) * 0.04 - 0.01;
      m.compose(p, turn.setFromEuler(e.set(0, 0.4 * Math.sin(i), i * 1.9 + s.t * (i % 2 ? 1.4 : -1.4))), size.setScalar(k));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  /* ---- the red blood cells ---- */
  const cells = Array.from({ length: CELLS }, (_, i) => ({ along: (i + 0.5) / CELLS, level: GAS.arriving.oxygen as number }));
  const moveCells = (dt: number): void => {
    for (const [i, c] of cells.entries()) {
      c.along += RUN * flowSpeed() * dt;
      c.level += (model.air.oxygen - c.level) * (1 - Math.exp(-0.9 * dt));
      if (c.along > 1) {
        c.along -= 1;
        c.level = GAS.arriving.oxygen;
      }
      rig.setCell(i, c.along, c.level);
    }
    rig.cellsDone();
  };

  /* ---- the two molecules carried by hand ---- */
  const token = { at: new THREE.Vector2(...START.oxygen), way: null as { t: number; line: [number, number][] } | null, held: false, leaving: 0 };
  let carrying: Gas | null = 'oxygen';
  const nearestCell = (x: number, y: number): [number, number] => {
    let best = polar(ARC.from + (ARC.to - ARC.from) * 0.5, LANE);
    let d = Infinity;
    for (const c of cells) {
      if (c.along < 0.06 || c.along > 0.94) continue;
      const at = polar(ARC.from + (ARC.to - ARC.from) * c.along, LANE);
      const far = Math.hypot(at[0] - x, at[1] - y);
      if (far < d) [best, d] = [at, far];
    }
    return best;
  };
  /** it has reached the other side: the task is done, and the molecule goes its own way */
  const arrived = (): void => {
    const gas = carrying;
    if (!gas || token.leaving > 0 || !model.carried(gas)) return;
    token.held = false;
    token.way = null;
    token.leaving = 0.0001;
    ctx.sound('ping');
  };
  const there = (gas: Gas): boolean => {
    const r = token.at.length();
    return gas === 'oxygen' ? r > LAYERS.inner + 0.03 : r < LAYERS.air - 0.06;
  };
  const addTokens = (): void => {
    for (const gas of ['oxygen', 'carbon'] as const)
      hands.add({
        object: rig.tokens![gas],
        hint: true,
        enabled: () => model.task === gas && carrying === gas && !token.way,
        onGrab: () => (token.held = true),
        onDrag(ray) {
          if (!token.held || carrying !== gas) return;
          rig.toWorld(p.set(rig.centre.x, rig.centre.y, rig.centre.z + 0.1));
          const hit = onPlane(ray, p, rig.front, q);
          if (!hit) return;
          rig.toLocal(hit).sub(p.set(rig.centre.x, rig.centre.y, 0));
          // outside the capillary the alveolus has nothing behind its wall but other alveoli: it stays inside
          let r = Math.hypot(hit.x, hit.y);
          const a = Math.atan2(hit.y, hit.x);
          r = Math.min(r, inArc(hit.x, hit.y) ? LAYERS.blood - 0.035 : LAYERS.air - 0.04);
          token.at.set(...polar(a, r));
          const wall = r > LAYERS.air - 0.02 && r < LAYERS.inner;
          nudge = wall ? WALLS : '';
          if (there(gas)) arrived();
        },
        onRelease: () => (token.held = false),
        onTap: () => send(gas),
      });
  };
  const send = (gas: Gas): void => {
    if (model.task !== gas || carrying !== gas || token.way) return;
    nudge = WALLS;
    ctx.sound('click');
    const here: [number, number] = [token.at.x, token.at.y];
    token.way = { t: 0, line: gas === 'oxygen' ? [here, polar(ARC.from + 0.9, LAYERS.air - 0.06), polar(ARC.from + 0.9, LANE)] : [here, polar(ARC.to - 0.95, LANE - 0.02), polar(ARC.to - 0.95, LAYERS.air - 0.12)] };
  };
  const showTokens = (dt: number): void => {
    if (!rig.tokens) return;
    if (token.way && carrying) {
      token.way.t += dt / 0.9;
      const [a, b, c] = token.way.line;
      const k = Math.min(2, token.way.t);
      const [f, g, u] = k < 1 ? [a, b, k] : [b, c, k - 1];
      token.at.set(f[0] + (g[0] - f[0]) * u, f[1] + (g[1] - f[1]) * u);
      if (k >= 2) arrived();
    }
    let scale = 1;
    if (token.leaving > 0) {
      token.leaving += dt;
      scale = Math.max(0, 1 - token.leaving / 1.1);
      if (carrying === 'oxygen') {
        const to = nearestCell(token.at.x, token.at.y);
        token.at.lerp(new THREE.Vector2(...to), 1 - Math.exp(-6 * dt));
      } else {
        // out with the breath
        token.at.x += -token.at.x * Math.min(1, dt * 3);
        token.at.y += dt * 0.75;
        scale = Math.min(1, scale * 3);
      }
      if (token.leaving > 1.1) {
        token.leaving = 0;
        carrying = carrying === 'oxygen' ? 'carbon' : null;
        if (carrying) token.at.set(...START[carrying]);
      }
    }
    for (const gas of ['oxygen', 'carbon'] as const) {
      const mesh = rig.tokens[gas];
      mesh.visible = carrying === gas;
      if (carrying !== gas) continue;
      rig.spot(Math.atan2(token.at.y, token.at.x), token.at.length(), mesh.position);
      mesh.position.z += 0.07;
      mesh.scale.setScalar(Math.max(0.001, scale));
      mesh.rotation.z = 0.4;
    }
  };

  /* ---- the breathing handle and the wheel ---- */
  const free = (): boolean => model.finished >= 2 && !model.solved;
  let pull = 0;
  let phase = 0;
  let pulling = false;
  let grabbedAt = 0;
  hands.add({
    object: rig.grips.handle,
    hint: true,
    enabled: free,
    onGrab(ray) {
      pulling = true;
      model.breath.auto = false;
      model.holding = false;
      rig.grips.handle.getWorldPosition(q);
      lineAt.copy(q);
      grabbedAt = alongLine(ray, lineAt, rig.up) + pull * rig.travel;
    },
    onDrag(ray) {
      if (!pulling) return;
      const to = THREE.MathUtils.clamp((grabbedAt - alongLine(ray, lineAt, rig.up)) / rig.travel, 0, 1);
      if (pull < 0.95 && to >= 0.95) ctx.sound('whoosh');
      model.breath.wind(Math.abs(to - pull) * 0.9);
      pull = to;
    },
    onRelease() {
      pulling = false;
      phase = Math.acos(1 - 2 * pull);
    },
  });
  const lineAt = new THREE.Vector3();
  let wheel = 0.5;
  let turner: Turner | null = null;
  let still = 0;
  hands.add({
    object: rig.grips.wheel,
    hint: true,
    enabled: free,
    onGrab(ray) {
      const [c, a, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      rig.wheelAxis(c, a, z);
      turner = new Turner(c, a, z);
      turner.grab(ray);
      model.flow.auto = false;
      still = 0;
    },
    onDrag(ray) {
      if (!turner) return;
      const by = turner.drag(ray);
      wheel += by;
      if (Math.abs(by) > 0.01) still = 0;
      model.braked = false;
      model.flow.wind(Math.abs(by) * 0.22);
    },
    onRelease() {
      turner = null;
      // let go of a wheel that was held still, and it stays still
      model.braked = still > 0.3;
    },
  });
  const moveControls = (dt: number): void => {
    if (turner) {
      still += dt;
      model.braked = still > 0.3;
    } else wheel -= flowSpeed() * dt * 2.6;
    if (!pulling) {
      const v = breathSpeed();
      if (v > 0.02) {
        phase += dt * v * 3.1;
        pull = (1 - Math.cos(phase)) / 2;
      } else {
        phase = 0;
        pull *= Math.exp(-4 * dt);
      }
    }
    rig.setHandle(pull);
    rig.setWheel(wheel);
  };

  const showBars = (): void => {
    rig.setBar('airOxygen', model.air.oxygen);
    rig.setBar('bloodOxygen', model.blood.oxygen);
    rig.setBar('airCarbon', model.air.carbonDioxide);
    rig.setBar('bloodCarbon', model.blood.carbonDioxide);
  };

  const task = (): string => {
    switch (model.task) {
      case 'oxygen':
        return 'Carry the large oxygen molecule from the air through both walls into the blood.';
      case 'carbon':
        return 'Now carry the carbon dioxide molecule from the blood into the air of the alveolus.';
      case 'both':
        return model.steady > 0.2 ? `Both are going. Keep them going: ${Math.max(1, Math.ceil(STEADY - model.steady))} s more.` : 'Now you run the lung. Turn the wheel for the blood and pull the red handle to breathe, until the exchange is back to usual.';
      case 'no-blood':
        return model.flow.speed > 0.05 ? 'Stop the blood: hold the wheel still. Keep breathing and watch the bars.' : model.breath.speed < 0.3 ? 'The blood has stopped. Keep breathing: work the red handle.' : 'The blood has stopped. Watch its two bars reach the level of the air.';
      case 'no-breath':
        return model.breath.speed > 0.05 ? 'Now the other way round: turn the wheel, and hold your breath.' : model.flow.speed < 0.3 ? 'You are holding your breath. Turn the wheel to keep the blood flowing.' : 'You are holding your breath. Watch the bars of the air reach the level of the blood that arrives.';
      default:
        return 'Without blood flow or without breathing the concentration gradients disappear, and the exchange stops.';
    }
  };
  const percent = (x: number): string => `${Math.max(0, Math.round(x * 100))}% of the usual rate`;

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      rig.effects(true);
      for (const gas of ['oxygen', 'carbon'] as const) {
        const n = rig[gas]!.count;
        specks[gas] = Array.from({ length: n }, () => ({ place: 'off' as Place, x: 0, y: 0, vx: 0, vy: 0, t: 1, from: [0, 0] as [number, number], to: [0, 0] as [number, number], into: 'air' as const, size: 0 }));
        const [air, blood] = gas === 'oxygen' ? [model.air.oxygen, model.blood.oxygen] : [model.air.carbonDioxide, model.blood.carbonDioxide];
        for (let i = 0; i < Math.round(air * COUNT[gas].air); i++) add(gas, 'air');
        for (let i = 0; i < Math.round(blood * COUNT[gas].blood); i++) {
          const s = specks[gas].find((k) => k.place === 'off')!;
          place(s, 'blood', ...polar(angleIn(), LANE + (R() - 0.5) * 0.08));
          s.size = 1;
        }
      }
      for (const c of cells) c.level = GAS.arriving.oxygen + (GAS.alveolus.oxygen - GAS.arriving.oxygen) * (1 - Math.exp((-0.9 * c.along) / RUN));
      addTokens();
      hands.start();
      showBars();
      moveCells(0);
      showTokens(0);
    },
    update(dt) {
      model.update(dt);
      if (model.task !== last) {
        nudge = '';
        if (last !== 'oxygen' && last !== 'carbon') ctx.sound(model.solved ? 'right' : 'ping');
        last = model.task;
        // the next task is about the other of the two: nothing is held still from the last one
        model.braked = model.holding = false;
      }
      moveControls(dt);
      moveCells(dt);
      moveSpecks('oxygen', dt);
      moveSpecks('carbon', dt);
      showTokens(dt);
      showBars();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (nudge) return nudge;
      if (model.finished < 2) return 'Drag the glowing molecule. Red pairs are oxygen. Dark with two red ones is carbon dioxide.';
      return 'Turn the wheel, and pull the red handle down and push it up. Each runs on for a few seconds when you let go. Hold the wheel to stop it.';
    },
    readout() {
      return [
        { label: 'Oxygen into the blood', value: percent(model.rate) },
        { label: 'Carbon dioxide into the air', value: percent(model.carbonRate) },
        { label: 'Your task', value: task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const { flow, breath } = model;
      return [
        { id: 'oxygen', label: 'Move oxygen', disabled: model.task !== 'oxygen' || carrying !== 'oxygen' || !!token.way, run: () => send('oxygen') },
        { id: 'carbon', label: 'Move carbon dioxide', disabled: model.task !== 'carbon' || carrying !== 'carbon' || !!token.way, run: () => send('carbon') },
        {
          id: 'blood',
          label: flow.auto ? 'Stop the blood' : 'Keep blood flowing',
          disabled: !free(),
          run: () => {
            flow.auto = !flow.auto;
            model.braked = !flow.auto;
            ctx.sound('click');
          },
        },
        {
          id: 'breathe',
          label: breath.auto ? 'Hold the breath' : 'Keep breathing',
          disabled: !free(),
          run: () => {
            breath.auto = !breath.auto;
            model.holding = !breath.auto;
            ctx.sound('click');
          },
        },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const level: Record<Bar, number> = { airOxygen: model.air.oxygen, bloodOxygen: model.blood.oxygen, airCarbon: model.air.carbonDioxide, bloodCarbon: model.blood.carbonDioxide };
      for (const [bar, v] of Object.entries(level) as [Bar, number][]) out.push({ id: bar, position: rig.barTop(bar, new THREE.Vector3()), text: kPa(v).replace(' kPa', '') });
      const at = (id: string, x: number, y: number, text: string, sub?: string): void => void out.push({ id, position: rig.toWorld(new THREE.Vector3(rig.centre.x + x, rig.centre.y + y, rig.centre.z + 0.05)), text, sub });
      if (model.finished < 2) {
        if (carrying && token.leaving === 0) at('token', token.at.x, token.at.y + 0.05, NAMES[carrying]);
        at('air', 0, 0.3, 'Air in the alveolus');
        at('capillary', 0, -LAYERS.outer - 0.11, 'Blood in the capillary');
      } else if (!model.solved) {
        for (const [id, grip, text] of [['breathing', rig.grips.handle, 'Breathing'], ['flow', rig.grips.wheel, 'Blood flow']] as const) out.push({ id, position: rig.toWorld(p.set(grip.position.x, id === 'flow' ? 1.55 : 1.58, grip.position.z)).clone(), text });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      rig.setLive(false);
    },
  };
}
