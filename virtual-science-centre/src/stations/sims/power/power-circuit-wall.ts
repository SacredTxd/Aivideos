// Circuit wall station. Everything is handled on the board: the student lifts a lamp or a wire link off its
// pegs and hangs it in a gap of the loop (drag it; dropping it on a gap that is taken sends the other part back
// to its pegs), moves the ammeter's plug from socket to socket, drags the voltmeter's pair of clips across a
// part or across the battery, and taps a card to predict what three lamps in series will do. A meter put in
// the wrong way is refused and the reason is given: the ammeter's plug across a lamp, or the voltmeter's clips
// in a gap or a socket. There is no slider. The buttons do the same as the hands for anyone who cannot drag.
// The model (power-circuit-wall.model.ts) holds every figure.
import * as THREE from 'three';
import type { WallRig } from '../../../world/exhibits/power/power-circuit-wall';
import { ARROW, fittedShot, ForceArrow } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { CARDS, GAPS, SOCKETS, WALL, WallModel, brightness, kindOf, powerOf, reading, solve, type Across, type Gap, type Kind, type Layout, type Part, type Socket } from './power-circuit-wall.model';

type XY = [number, number];
type Goal = 'one' | 'series' | 'parallel' | 'three';

interface Item {
  kind: Part;
  park: XY;
  /** the gap it hangs in, or is on its way to; null for its own pegs */
  at: Gap | null;
  x: number;
  y: number;
  lift: number;
  held: boolean;
  /** where the hand has it */
  hx: number;
  hy: number;
  /** hanging in its gap and part of the circuit */
  seated: boolean;
  glow: number;
}

const approach = (from: number, to: number, step: number): number => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);
const Zn = new THREE.Vector3(0, 0, 1);
const SPEED = 3.4;
const GOALS: Goal[] = ['one', 'series', 'parallel', 'three'];
const GOAL_NAME: Record<Goal, string> = { one: 'one lamp', series: 'two in series', parallel: 'two in parallel', three: 'three in series' };
/** which gap each part goes to for each circuit: the three lamps, then the two links */
const PLAN: Record<Goal, (Gap | null)[]> = {
  one: ['s1', null, null, 's2', 's3'],
  series: ['s1', 's2', null, null, 's3'],
  parallel: ['s1', 'p', null, 's2', 's3'],
  three: ['s1', 's2', 's3', null, null],
};
const SOCKET_NAME: Record<Socket, string> = { main: 'beside the battery’s + terminal', branch1: 'in the top lamp’s branch', branchP: 'in the lower branch', return: 'on the way back to the − terminal' };
const SOCKET_SHORT: Record<Socket, string> = { main: 'beside the battery', branch1: 'the top branch', branchP: 'the lower branch', return: 'the way back' };
const GAP_NAME: Record<Gap, string> = { s1: 'the first gap', p: 'the branch', s2: 'the second gap', s3: 'the third gap' };
const AMMETER_ACROSS = 'Refused: an ammeter is connected in series, so that the current passes through it. Its resistance is very low, so across a part it would let the current bypass that part. Put its plug into a socket marked A.';
const AMMETER_GAP = 'The ammeter’s plug fits only the four sockets marked A. Each socket is a break in a wire, so the ammeter is in series there.';
const VOLTMETER_SERIES = 'Refused: a voltmeter is connected in parallel, across a part. Its resistance is very high, so in series (in a gap or a socket) it would stop almost all the current. Clip it across a lamp, a link or the battery.';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as WallRig;
  const model = new WallModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.15);
  const S = rig.spots;
  const H = S.halfGap;
  const batteryMid: XY = [S.battery.plus[0], (S.battery.plus[1] + S.battery.minus[1]) / 2];

  let running = false;
  let clock = 0;
  let notice: { text: string; until: number } | null = null;
  const part = (kind: Part, park: XY, at: Gap | null): Item => {
    const [x, y] = at ? S.gaps[at] : park;
    return { kind, park, at, x, y, lift: 0, held: false, hx: x, hy: y, seated: at !== null, glow: 0 };
  };
  const lamps = S.lampParks.map((park) => part('lamp', park, null));
  const links = [part('link', S.linkParks[0], 's2'), part('link', S.linkParks[1], 's3')];
  const items = [...lamps, ...links];
  const plug = { at: 'main' as Socket, x: S.sockets.main[0], y: S.sockets.main[1], lift: 0, held: false, hx: 0, hy: 0, seated: true };
  const probe = {
    at: null as Across | null,
    red: [S.probePark[0] - H, S.probePark[1]] as XY,
    black: [S.probePark[0] + H, S.probePark[1]] as XY,
    lift: 0,
    held: false,
    hx: S.probePark[0],
    hy: S.probePark[1],
    seated: false,
  };
  let needleA = 0;
  let needleV = 0;
  let tone: 0 | 1 | 2 = 0;
  const grab = { dx: 0, dy: 0 };

  const arrows: { down: ForceArrow | null; up: ForceArrow | null } = { down: null, up: null };
  const tagAt = Array.from({ length: 4 }, () => new THREE.Vector3());
  const up = new THREE.Vector3();
  const down = new THREE.Vector3();
  const tail = new THREE.Vector3();

  /* ---------- the pointer on the board, in the board's own x and y ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const carry = new THREE.Vector3(0, 0, rig.carryZ);
  const onBoard = (ray: THREE.Ray): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), carry, Zn, hit);
  };
  const clampX = (x: number) => Math.max(S.bounds.minX, Math.min(S.bounds.maxX, x));
  const clampY = (y: number) => Math.max(S.bounds.minY, Math.min(S.bounds.maxY, y));

  /** what hangs in each gap, or is on its way there */
  const planned = (): Layout => {
    const out: Layout = { s1: null, p: null, s2: null, s3: null };
    for (const it of items) if (it.at) out[it.at] = it.kind;
    return out;
  };
  const near = <K extends string>(spots: Record<K, XY>, x: number, y: number): { key: K; d: number } | null => {
    let best: { key: K; d: number } | null = null;
    for (const key of Object.keys(spots) as K[]) {
      const d = Math.hypot(spots[key][0] - x, spots[key][1] - y);
      if (!best || d < best.d) best = { key, d };
    }
    return best;
  };
  const refuse = (text: string) => {
    notice = { text, until: clock + 9 };
    ctx.sound('wrong');
  };

  /** Hang a part in a gap. Whatever was there goes back to its own pegs. */
  const hang = (it: Item, gap: Gap | null) => {
    if (gap) for (const o of items) if (o !== it && o.at === gap) o.at = null;
    it.at = gap;
    notice = null;
  };
  /** A tap sends a part across: from its pegs to the first gap it can use, or back again. */
  const toggle = (it: Item) => {
    if (it.at) {
      hang(it, null);
      return;
    }
    const now = planned();
    const order: Gap[] = it.kind === 'lamp' ? ['s1', 's2', 's3', 'p'] : ['s2', 's3', 's1', 'p'];
    hang(it, order.find((g) => (it.kind === 'lamp' ? now[g] !== 'lamp' : now[g] === null)) ?? null);
  };
  const lampFree = (i: number) => i < 2 || model.prediction !== null;
  const canPredict = () => model.oneDone && model.seriesDone && model.parallelDone && model.prediction === null;
  const predict = (card: number) => {
    if (!canPredict()) return;
    model.predict(card);
    notice = null;
    ctx.sound('ping');
  };
  const done = (g: Goal): boolean => (g === 'one' ? model.oneDone : g === 'series' ? model.seriesDone : g === 'parallel' ? model.parallelDone : model.threeDone);
  /** the circuit the build button makes next: the first one still to be read, else the next in turn */
  const nextBuild = (): Goal => {
    const now: Kind = kindOf(planned());
    const allowed = GOALS.filter((g) => g !== 'three' || model.prediction !== null);
    return allowed.find((g) => !done(g) && g !== now) ?? allowed[(allowed.indexOf(now as Goal) + 1) % allowed.length];
  };
  const build = (g: Goal) => {
    PLAN[g].forEach((gap, i) => (items[i].at = gap));
    notice = null;
  };
  const nextSocket = (): Socket => SOCKETS[(SOCKETS.indexOf(plug.at) + 1) % SOCKETS.length];
  /** where the voltmeter's clips go next: across each part in turn, then the battery, then back to their pegs */
  const nextAcross = (): Across | null => {
    const now = planned();
    const stops: (Across | null)[] = [...GAPS.filter((g) => now[g] !== null), 'battery', null];
    return stops[(stops.indexOf(probe.at) + 1) % stops.length];
  };

  items.forEach((it, i) =>
    hands.add({
      object: it.kind === 'lamp' ? rig.lamps[i] : rig.links[i - lamps.length],
      hint: true,
      enabled: () => it.kind === 'link' || lampFree(i),
      onGrab(ray) {
        const p = onBoard(ray);
        grab.dx = p ? it.x - p.x : 0;
        grab.dy = p ? it.y - p.y : 0;
        it.hx = it.x;
        it.hy = it.y;
        it.held = true;
        // lifting a part off its pegs opens the circuit there
        it.at = null;
      },
      onDrag(ray) {
        const p = onBoard(ray);
        if (!p) return;
        it.hx = clampX(p.x + grab.dx);
        it.hy = clampY(p.y + grab.dy);
      },
      onRelease() {
        it.held = false;
        const gap = near(S.gaps, it.hx, it.hy);
        hang(it, gap && gap.d < 0.32 ? gap.key : null);
      },
      onTap() {
        toggle(it);
      },
    }),
  );
  hands.add({
    object: rig.plug,
    hint: true,
    onGrab(ray) {
      const p = onBoard(ray);
      grab.dx = p ? plug.x - p.x : 0;
      grab.dy = p ? plug.y - p.y : 0;
      plug.hx = plug.x;
      plug.hy = plug.y;
      plug.held = true;
    },
    onDrag(ray) {
      const p = onBoard(ray);
      if (!p) return;
      plug.hx = clampX(p.x + grab.dx);
      plug.hy = clampY(p.y + grab.dy);
    },
    onRelease() {
      plug.held = false;
      const socket = near(S.sockets, plug.hx, plug.hy);
      const gap = near(S.gaps, plug.hx, plug.hy);
      const battery = Math.hypot(batteryMid[0] - plug.hx, batteryMid[1] - plug.hy);
      if (socket && socket.d < 0.3 && (!gap || socket.d <= gap.d)) {
        plug.at = socket.key;
        notice = null;
      } else if (battery < 0.34) refuse(AMMETER_ACROSS);
      else if (gap && gap.d < 0.3) refuse(planned()[gap.key] ? AMMETER_ACROSS : AMMETER_GAP);
      // anywhere else it goes back to the socket it came from
    },
    onTap() {
      plug.at = nextSocket();
    },
  });
  hands.add({
    object: rig.probe,
    hint: true,
    onGrab(ray) {
      const p = onBoard(ray);
      const cx = (probe.red[0] + probe.black[0]) / 2;
      const cy = (probe.red[1] + probe.black[1]) / 2;
      grab.dx = p ? cx - p.x : 0;
      grab.dy = p ? cy - p.y : 0;
      probe.hx = cx;
      probe.hy = cy;
      probe.held = true;
    },
    onDrag(ray) {
      const p = onBoard(ray);
      if (!p) return;
      probe.hx = clampX(p.x + grab.dx);
      probe.hy = clampY(p.y + grab.dy);
    },
    onRelease() {
      probe.held = false;
      const gap = near(S.gaps, probe.hx, probe.hy);
      const socket = near(S.sockets, probe.hx, probe.hy);
      const battery = Math.hypot(batteryMid[0] - probe.hx, batteryMid[1] - probe.hy);
      if (battery < 0.36) {
        probe.at = 'battery';
        notice = null;
      } else if (gap && gap.d < 0.3 && (!socket || gap.d <= socket.d)) {
        if (planned()[gap.key]) {
          probe.at = gap.key;
          notice = null;
        } else {
          probe.at = null;
          refuse(VOLTMETER_SERIES);
        }
      } else if (socket && socket.d < 0.26) {
        probe.at = null;
        refuse(VOLTMETER_SERIES);
      } else probe.at = null;
    },
    onTap() {
      probe.at = nextAcross();
    },
  });
  rig.cards.forEach((card, i) => hands.add({ object: card, hint: true, enabled: canPredict, onTap: () => predict(i) }));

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
  const clip = { x: 0, y: 0 };
  const glideClip = (c: XY, tx: number, ty: number, step: number): boolean => {
    clip.x = c[0];
    clip.y = c[1];
    const there = glide(clip, tx, ty, step);
    c[0] = clip.x;
    c[1] = clip.y;
    return there;
  };

  const working = (): string => {
    const s = model.solution;
    const R = reading(WALL.lampOhms);
    const E = reading(WALL.emf);
    const sum = `${E} ÷ ${reading(s.ohms)} = ${reading(s.amps)} A`;
    switch (model.kind) {
      case 'one':
        return `One lamp: I = V ÷ R = ${sum}`;
      case 'series':
        return `Two in series: R = ${R} + ${R} = ${reading(s.ohms)} Ω, so I = ${sum}`;
      case 'parallel':
        return `Two in parallel: 1/R = 1/${R} + 1/${R}, so R = ${reading(s.ohms)} Ω and I = ${sum}`;
      case 'three':
        return `Three in series: R = ${R} + ${R} + ${R} = ${reading(s.ohms)} Ω, so I = ${sum}`;
      case 'mixed':
        return `Two in parallel, in series with a third: R = ${reading(s.ohms - WALL.lampOhms)} + ${R} = ${reading(s.ohms)} Ω, so I = ${sum}`;
      default:
        return 'No complete circuit, so no current';
    }
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      arrows.down = new ForceArrow(ARROW.weight, 0.02);
      arrows.up = new ForceArrow(ARROW.push, 0.014);
      ctx.world.dynamic.add(arrows.down.object, arrows.up.object);
      hands.start();
    },
    update(dt) {
      clock += dt;
      const step = SPEED * dt;

      /* the lamps and links: carried in the hand, or on their way to a gap or back to their pegs */
      model.layout.s1 = model.layout.p = model.layout.s2 = model.layout.s3 = null;
      for (const it of items) {
        const [tx, ty] = it.held ? [it.hx, it.hy] : it.at ? S.gaps[it.at] : it.park;
        const there = glide(it, tx, ty, it.held ? step * 3 : step);
        it.lift = approach(it.lift, it.held || !there ? 1 : 0, 9 * dt);
        const seated = !it.held && there && it.at !== null && it.lift === 0;
        if (seated && !it.seated) ctx.sound('click');
        it.seated = seated;
        if (seated && it.at) model.layout[it.at] = it.kind;
      }

      /* the ammeter's plug */
      {
        const [tx, ty] = plug.held ? [plug.hx, plug.hy] : S.sockets[plug.at];
        const there = glide(plug, tx, ty, plug.held ? step * 3 : step);
        plug.lift = approach(plug.lift, plug.held || !there ? 1 : 0, 9 * dt);
        const seated = !plug.held && there && plug.lift === 0;
        if (seated && !plug.seated) ctx.sound('click');
        plug.seated = seated;
        model.socket = seated ? plug.at : null;
      }

      /* the voltmeter's clips: they let go if the part they were across is taken away */
      {
        if (!probe.held && probe.at && probe.at !== 'battery' && !items.some((it) => it.at === probe.at)) probe.at = null;
        let red: XY;
        let black: XY;
        if (probe.held) {
          red = [probe.hx - H, probe.hy];
          black = [probe.hx + H, probe.hy];
        } else if (probe.at === 'battery') {
          red = S.battery.plus;
          black = S.battery.minus;
        } else {
          const [gx, gy] = probe.at ? S.gaps[probe.at] : S.probePark;
          // on a part the clips grip the pegs from below, clear of the part itself
          const dy = probe.at ? -0.09 : 0;
          red = [gx - H, gy + dy];
          black = [gx + H, gy + dy];
        }
        const a = glideClip(probe.red, red[0], red[1], probe.held ? step * 3 : step);
        const b = glideClip(probe.black, black[0], black[1], probe.held ? step * 3 : step);
        probe.lift = approach(probe.lift, probe.held || !(a && b) ? 1 : 0, 9 * dt);
        const seated = !probe.held && a && b && probe.at !== null && probe.lift === 0;
        if (seated && !probe.seated) ctx.sound('click');
        probe.seated = seated;
        model.across = seated ? probe.at : null;
      }

      for (const e of model.step(dt)) {
        if (e === 'three') {
          tone = model.predictionRight ? 1 : 2;
          ctx.sound(model.predictionRight ? 'right' : 'wrong');
        } else ctx.sound('ping');
      }

      /* what the lamps and the needles show */
      const s = model.solution;
      const ease = 1 - Math.exp(-dt * 9);
      for (const it of lamps) {
        const watts = it.seated && it.at ? powerOf(s.gap[it.at].amps, WALL.lampOhms) : 0;
        it.glow += (brightness(watts) - it.glow) * ease;
      }
      needleA += (model.amps - needleA) * ease;
      needleV += (model.volts - needleV) * ease;
      rig.pose({ lamps, links, plug, probe, amps: needleA, volts: needleV, choice: model.prediction ?? -1, tone });

      /* conventional current runs down the right-hand side of the loop; the electrons move the other way */
      if (arrows.down && arrows.up) {
        const on = s.state === 'on';
        up.setFromMatrixColumn(rig.root.matrixWorld, 1).normalize();
        down.copy(up).negate();
        arrows.down.set(rig.tags.flowDown.getWorldPosition(tail), down, on ? 0.45 : 0);
        arrows.up.set(rig.tags.flowUp.getWorldPosition(tail), up, on ? 0.45 : 0);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (notice && clock < notice.until) return notice.text;
      const kind = model.kind;
      const plugIn = 'Put the ammeter’s plug into one of the sockets marked A.';
      if (!model.oneDone) {
        const plan = kindOf(planned());
        if (plan === 'open') return 'Lift a lamp off its pegs at the bottom of the board and hang it in the empty gap at the top of the loop.';
        if (plan !== 'one') return 'Start with one lamp alone in the loop, and a wire link in each of the other two gaps along the top.';
        return model.socket || plug.held ? 'The lamp lights. Read the ammeter.' : plugIn;
      }
      if (!model.seriesDone) {
        if (kind !== 'series') return `One lamp: ${reading(model.oneAmps!)} A. Now take the wire link out of the next gap along the top and hang a second lamp there, so the two lamps are in series.`;
        if (model.seriesPlaces.size === 0) return 'Both lamps are dimmer than the single lamp was. Read the ammeter.';
        if (model.seriesPlaces.size < 2) return 'Now move the ammeter’s plug to another socket marked A. Is the current the same there?';
        return 'The current is the same at both places. Now drag the voltmeter’s clips across one of the lamps.';
      }
      if (!model.parallelDone) {
        if (kind !== 'parallel') return 'Now hang the second lamp in the branch below the first lamp, and put the wire link back in its gap. The two lamps are then in parallel.';
        if (model.parallelVolts === null) return 'Each lamp is as bright as the single lamp was. Clip the voltmeter across one of the lamps.';
        if (model.parallelBranch === null) return 'Put the ammeter’s plug into the socket in one of the two branches.';
        return 'Now read the current from the battery: move the plug to the socket beside the battery, or the one on the way back.';
      }
      if (model.prediction === null) return 'Three lamps in series: what will the meters read? Tap one of the three cards on the board.';
      const three = solve({ s1: 'lamp', p: null, s2: 'lamp', s3: 'lamp' });
      if (!model.threeDone) return kind === 'three' ? (model.socket ? 'Read the ammeter.' : plugIn) : 'Now test it: the third lamp is free. Hang a lamp in each of the three gaps along the top.';
      const sum = `Three lamps in series: ${reading(three.ohms)} Ω, so ${reading(WALL.emf)} ÷ ${reading(three.ohms)} = ${reading(three.amps)} A, and ${reading(three.amps)} A × ${reading(WALL.lampOhms)} Ω = ${reading(three.gap.s1.volts)} V across each.`;
      return `${sum} ${model.predictionRight ? 'Your prediction was right.' : 'That was not the card you chose: each lamp added in series adds resistance, so the current falls.'}`;
    },
    readout() {
      const kind = model.kind;
      const across = model.across;
      const ready = kind === 'one' ? model.oneDone : kind === 'series' ? model.seriesDone : kind === 'parallel' ? model.parallelDone : kind === 'three' ? model.threeDone : false;
      return [
        { label: 'Ammeter', value: model.socket ? `${reading(model.amps)} A ${SOCKET_NAME[model.socket]}` : 'Its plug is out of the sockets' },
        {
          label: 'Voltmeter',
          value: across === null ? 'Its clips are not on a part' : across === 'battery' ? `${reading(model.volts)} V across the battery` : `${reading(model.volts)} V across the ${model.layout[across] === 'link' ? 'wire link' : 'lamp'} in ${GAP_NAME[across]}`,
        },
        { label: 'This circuit', value: working(), tone: ready ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      const next = nextBuild();
      const to = nextAcross();
      const off = !canPredict();
      return [
        { id: 'build', label: `Build: ${GOAL_NAME[next]}`, run: () => build(next) },
        { id: 'ammeter', label: `Ammeter to ${SOCKET_SHORT[nextSocket()]}`, disabled: plug.held, run: () => (plug.at = nextSocket()) },
        { id: 'voltmeter', label: to === null ? 'Take the voltmeter off' : to === 'battery' ? 'Voltmeter across the battery' : `Voltmeter across ${GAP_NAME[to]}`, disabled: probe.held, run: () => (probe.at = to) },
        ...CARDS.map((c, i) => ({ id: `predict-${i}`, label: `Predict ${reading(c.amps)} A, ${reading(c.volts)} V each`, disabled: off, run: () => predict(i) })),
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [
        { id: 'ammeter', position: rig.tags.ammeter.getWorldPosition(tagAt[0]), text: `${reading(needleA < 0.005 ? 0 : model.amps)} A` },
        { id: 'voltmeter', position: rig.tags.voltmeter.getWorldPosition(tagAt[1]), text: `${reading(needleV < 0.005 ? 0 : model.volts)} V` },
      ];
      if (model.solution.state === 'on') {
        out.push({ id: 'conventional', position: rig.tags.conventional.getWorldPosition(tagAt[2]), text: 'Conventional', sub: 'current: + to −' });
        out.push({ id: 'electrons', position: rig.tags.electrons.getWorldPosition(tagAt[3]), text: 'Electron flow', sub: '− to +' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      arrows.down?.dispose();
      arrows.up?.dispose();
      arrows.down = arrows.up = null;
      rig.setHighlight(false);
      rig.reset();
    },
  };
}
