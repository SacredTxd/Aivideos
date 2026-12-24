// Digestive defender: a ride down the alimentary canal in a car with a sprayer. In the mouth, the stomach and the
// small intestine food comes towards the car in five lanes; the student loads the enzyme that fits and sprays it down
// a lane, and the first food there takes it. The model (digestive-defender.model.ts) holds the meal, what digests
// what and the points; the ride (src/world/body/gut/) carries the camera and draws it all; this file joins the two
// and reads the hand.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import { Hands } from '../../stations/hands';
import type { SimLabel } from '../../stations/sims/types';
import { GUT_RIG, mouthShot, type GutCoaster } from '../../world/body/gut';
import { GutMap, ScoreCard, type CardRow } from '../../world/body/gut/map';
import { GutRide } from '../../world/body/gut/ride';
import { DROP, END, FLAP, GATE, organAt, ORGANS, PLAY, START } from '../../world/body/gut/track';
import type { MiniControl, MiniFactory, MiniHud } from '../types';
import './digestive-defender.css';
import { BONUS, Defender, FOODS, KIND_NAMES, LANES, lengthOf, LINES, RICH, outOfUse, RUN, secondsOf, SPRAY, STAGES, tankName, wentOn, type Happening, type Kind, type Piece, type Stage, type Tank } from './digestive-defender.model';

/** `board`: into the car; `launch`: over the tongue; `roll`: between two stages; `home`: into the dark; `end`: back on the plaza */
type Phase = 'ready' | 'board' | 'launch' | 'roll' | 'stage' | 'home' | 'end' | 'over';

/** seconds: getting in, the way into the mouth, the dark at its end, and the last look at the plaza */
const BOARD = 1.15;
const LAUNCH = 2.25;
const DARK = 0.45;
const HOME = 1.0;
const LAST = 5.2;
/** seconds that the card of a stage stays, and that the name of a new food does */
const CARD = 5;
const NAMED = 3.4;

const KEYS: Record<Tank, string> = { amylase: 'KeyA', maltase: 'KeyM', protease: 'KeyP', lipase: 'KeyL', bile: 'KeyB' };

export const create: MiniFactory = (ctx, seed) => {
  const gut = ctx.world.rigs[GUT_RIG] as GutCoaster;
  const aspect = (): number => ctx.camera.aspect;
  const shot = mouthShot(aspect() < 0.9);
  const game = new Defender(seed);
  const map = new GutMap();
  const card = new ScoreCard();
  const panel = document.createElement('div');
  panel.className = 'dd-panel';
  panel.append(map.el, card.el);
  let phase: Phase = 'ready';
  /** seconds in this phase, and in the whole ride */
  let t = 0;
  let hands: Hands | null = null;
  let stopped = false;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  let cardFor = 0;
  /** the stage that comes next, or that is being played */
  let nth = 0;
  let held = false;
  /** names that are shown for a while: what was named already, and until when */
  const named = new Map<string, number>();
  /** a tank that was pressed though it is not in use here */
  let refused: { tank: Tank; until: number } | null = null;
  /** points that float up from a food */
  let floats: { id: number; at: THREE.Vector3; text: string; t: number }[] = [];
  let count = 0;
  let clock = 0;
  let told = false;
  const voices = { rush: ctx.voice('noise', 300), belly: ctx.voice('sine', 48) };

  // What is pressed to aim: the whole picture, except where a tank is. Nothing of it is drawn. It is in three parts,
  // because a press is looked up by the box round a part, and one box round all of it would reach behind the camera
  const ghost = new THREE.MeshBasicMaterial({ visible: false });
  const sheet = new THREE.PlaneGeometry(1, 1);
  const screens = [-1, 0, 1].map((side) => {
    const m = new THREE.Mesh(sheet, ghost);
    m.userData.side = side;
    return m;
  });

  const ride = (): GutRide => gut.ride!;
  const say = (tone: 'right' | 'wrong', text: string, long: number): void => {
    flash = { tone, text };
    flashFor = long;
  };
  const go = (p: Phase): void => {
    phase = p;
    t = 0;
  };
  const stage = (): Stage => STAGES[clamp(nth, 0, STAGES.length - 1)];

  /* ------------------------------------------------------------------------------------- aim, load, spray */

  const aim = (lane: number): void => {
    if (lane === game.lane) return;
    game.aim(lane);
  };
  const load = (tank: Tank): void => {
    if (phase !== 'stage') return;
    if (!game.load(tank)) {
      refused = { tank, until: clock + 3 };
      return;
    }
    ctx.sound('click');
  };
  const spray = (): void => {
    if (phase === 'stage') game.spray();
  };
  /** The lane under the pointer: that of the food it points at, or of the floor. */
  const laneUnder = (ray: THREE.Ray): number | null => {
    const r = ride();
    const at = new THREE.Vector3();
    let best: Piece | null = null;
    let near = 0.95;
    for (const p of game.pieces) {
      if (p.at !== 'ahead' || !r.seen(p) || p.d > SPRAY.reach + 4) continue;
      r.spot(p, at);
      // what is further off is smaller on the screen: a little more room round it
      const off = ray.distanceToPoint(at) / (1 + p.d * 0.03);
      if (off < near) [best, near] = [p, off];
    }
    return best ? best.lane : r.laneAt(ray);
  };
  const onHover = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || held || phase !== 'stage' || !hands) return;
    const lane = laneUnder(hands.ray(e.clientX, e.clientY));
    if (lane !== null) aim(lane);
  };

  /* ------------------------------------------------------------------------------------------ what came of it */

  const happened = (h: Happening): void => {
    const r = ride();
    switch (h.type) {
      case 'spray':
        ctx.sound('hiss');
        r.spray(h.tank, h.lane);
        return;
      case 'digest': {
        r.land(h.piece.lane, h.piece.d);
        r.digest(h.piece, h.from, stage().id);
        say('right', h.step.points ? `${h.step.text} +${h.step.points}` : h.step.text, 1.7);
        if (h.step.points) floats.push({ id: ++count, at: r.spot(h.piece), text: `+${h.step.points}`, t: 0 });
        ctx.sound('pop');
        return;
      }
      case 'soften':
        r.land(h.piece.lane, h.piece.d);
        r.digest(h.piece, 'fat', stage().id);
        ctx.sound('pop');
        say('right', LINES.slow, 2.2);
        return;
      case 'nothing':
        r.land(h.piece.lane, h.piece.d);
        r.refuse(h.piece);
        say('wrong', h.text, 2.4);
        return;
      case 'empty':
        say('wrong', LINES.empty, 1.6);
        return;
      case 'run':
        say('right', LINES.run, 2);
        ctx.sound('ping');
        floats.push({ id: ++count, at: r.named('front'), text: `+${h.points}`, t: 0 });
        return;
      case 'stir':
        ctx.sound('whoosh');
        r.stir(game.pieces.filter((p) => p.at === 'ahead' && p.d < 24));
        return;
      case 'past':
        return;
      case 'end': {
        const s = stage();
        const y = game.tally[s.id];
        card.show(s.name, [{ label: 'Points', value: String(y.points) }], wentOn(s.id, game.left()));
        cardFor = CARD;
        flash = null;
        nth++;
        go('roll');
      }
    }
  };

  const total = (): void => {
    const rows: CardRow[] = STAGES.map((s) => ({ label: s.name, value: String(game.tally[s.id].points) }));
    card.show('Your points', [...rows, { label: 'Total', value: String(game.score), total: true }], wentOn('intestine', game.left()), true);
  };

  /* ------------------------------------------------------------------------------------------ each step */

  /** between two stages, up to the first metre of the next one */
  const roll = (dt: number): void => {
    const r = ride();
    const last = nth >= STAGES.length;
    const to = last ? END - 12 : PLAY[stage().id].from;
    // the food of the next stage lies in its lanes before the car is there
    if (!last && game.stage < nth && r.s > to - (nth ? 14 : 99)) {
      game.next();
      game.running = false;
      r.lay();
      r.cockpit.fill(stage().tanks, stage().id);
    }
    if (last || (game.stage < nth && r.s > PLAY[STAGES[nth - 1]?.id ?? 'mouth'].to + 4)) r.cockpit.fill([]);
    r.swallow(r.s > FLAP - 10.5 && r.s < DROP.from + 20);
    r.gate(r.s > GATE - 13.5 && r.s < GATE + 30 ? 0 : 1);
    if (!told && r.s > FLAP - 9.8 && r.s < FLAP + 2) {
      told = true;
      ctx.sound('thud');
    }
    const before = r.s;
    r.roll(dt, to);
    if (before < DROP.to - 4 && r.s >= DROP.to - 4) ctx.sound('splash');
    if (before < GATE - 13.5 && r.s >= GATE - 13.5) ctx.sound('whoosh');
    if (last ? r.s >= to - 6 : r.s >= to - 0.01) {
      if (last) {
        total();
        cardFor = 99;
        go('home');
      } else {
        game.running = true;
        go('stage');
      }
    }
  };

  const follow = (): void => {
    const from = gut.riding ? ride().shot : mouthShot(aspect() < 0.9);
    shot.position.copy(from.position);
    shot.target.copy(from.target);
    shot.fov = from.fov;
  };

  const sounds = (): void => {
    const r = gut.ride;
    if (!r || !gut.riding) {
      voices.rush.set(0);
      voices.belly.set(0);
      return;
    }
    const organ = organAt(r.s);
    voices.rush.set(clamp((r.v - 2) / 15, 0, 1) * 0.2, 240 + r.v * 45);
    // the stomach rumbles
    const rumble = organ === 'stomach' ? 0.16 * Math.max(0, Math.sin(clock * 0.9)) * (0.6 + 0.4 * Math.sin(clock * 13)) : 0;
    voices.belly.set(rumble, 44 + 8 * Math.sin(clock * 2.3));
  };

  const step = (dt: number): void => {
    t += dt;
    clock += dt;
    if ((flashFor -= dt) <= 0) flash = null;
    if (cardFor > 0 && (cardFor -= dt) <= 0) card.hide();
    if (phase === 'board' && t > BOARD) {
      gut.depart();
      ctx.sound('whoosh');
      go('launch');
    } else if (phase === 'launch') {
      gut.dim(smooth(LAUNCH - DARK, LAUNCH, t));
      if (t > LAUNCH + 0.1) {
        gut.enter();
        const r = ride();
        r.serve(game);
        r.place(START, 4);
        go('roll');
      }
    } else if (phase === 'roll') {
      if (nth === 0) gut.dim(1 - smooth(0.15, 0.8, t));
      roll(dt);
    } else if (phase === 'stage') {
      const s = stage();
      for (const h of game.update(dt)) happened(h);
      ride().carry(GutRide.at(s.id, Math.min(game.gone, lengthOf(s))), dt);
    } else if (phase === 'home') {
      ride().roll(dt, END - 6);
      gut.dim(smooth(0.35, HOME, t));
      if (t > HOME + 0.15) {
        gut.exit();
        map.el.hidden = true;
        go('end');
      }
    } else if (phase === 'end') {
      gut.dim(1 - smooth(0.2, 0.9, t));
      if (t > LAST) go('over');
    }
    if (phase === 'over') return;
    if (gut.riding) {
      const r = ride();
      const s = stage();
      const live = phase === 'stage';
      const first = game.first(game.lane);
      r.food(dt, game.now.id, s.speed);
      r.mark(game.lane, live ? first : null, SPRAY.reach, game.tank, live, dt);
      r.update(dt, live ? game.tank : null);
      const organ = organAt(r.s);
      const o = ORGANS.find((x) => x.id === organ)!;
      map.show(organ, (r.s - o.from) / (o.to - o.from));
      map.row(game.run % RUN, RUN, BONUS);
      // the pressed surface stands across the picture, just in front of everything that can be aimed at
      const half = Math.tan((shot.fov! * Math.PI) / 360);
      for (const m of screens) {
        const wide = (24 * half * aspect()) / 3;
        m.position.set(m.userData.side * wide, 0, -12);
        m.scale.set(wide, 24 * half, 1);
      }
      for (const x of floats) {
        x.t += dt;
        x.at.y += dt * 1.1;
      }
      floats = floats.filter((x) => x.t < 1);
      if (live) greet();
    }
    sounds();
    follow();
    hands?.update(dt);
  };

  /* --------------------------------------------------------------------------------------- what is shown */

  const keyOf = (p: Piece): string => (p.kind === p.base ? `${p.base}-${p.look}` : p.kind);
  const nameOf = (p: Piece): { text: string; sub: string } => (p.kind === p.base ? { text: FOODS[p.base][p.look], sub: RICH[p.base] } : { text: KIND_NAMES[p.kind], sub: LINES.made[p.kind as Exclude<Kind, 'starch' | 'protein' | 'fat' | 'fibre'>] });
  /** A food that is new to the student is named for a few seconds as it comes near, one after the other. */
  const greet = (): void => {
    const most = aspect() < 0.8 ? 2 : 3;
    let now = [...named.values()].filter((until) => until > clock).length;
    for (let lane = 0; lane < LANES && now < most; lane++) {
      const p = game.first(lane);
      if (!p || p.d > 17 || p.d < 3 || named.has(keyOf(p))) continue;
      named.set(keyOf(p), clock + NAMED);
      now++;
    }
  };

  const labels = (): SimLabel[] => {
    const out: SimLabel[] = [];
    const r = gut.ride;
    if (!r || !gut.riding) return out;
    if (phase === 'stage') {
      const over = (p: Piece): THREE.Vector3 => r.spot(p).add(new THREE.Vector3(0, 0.62, 0));
      const target = game.first(game.lane);
      const near = target && target.d < SPRAY.reach && r.seen(target) ? target : null;
      if (near) {
        // the food that is aimed at always has its name
        const fresh = (named.get(keyOf(near)) ?? 0) > clock || near.kind !== near.base;
        out.push(fresh ? { id: 'aimed', position: over(near), ...nameOf(near) } : { id: 'aimed', position: over(near), text: KIND_NAMES[near.kind], sub: FOODS[near.base][near.look].toLowerCase() });
      }
      const shown = new Set<string>(near ? [keyOf(near)] : []);
      for (const p of [...game.pieces].sort((a, b) => a.d - b.d)) {
        const key = keyOf(p);
        if (p.at !== 'ahead' || p === near || p.d < 1.5 || shown.has(key) || (named.get(key) ?? 0) <= clock) continue;
        shown.add(key);
        out.push({ id: `n-${key}`, position: over(p), ...nameOf(p) });
      }
      if (refused && refused.until > clock) {
        const jar = r.cockpit.jars.find((j) => j.tank === refused!.tank)!;
        out.push({ id: 'refused', position: jar.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.2, 0)), text: tankName(refused.tank, stage().id), sub: outOfUse(refused.tank, stage().id) });
      } else if (stage().id === 'stomach' && t > 0.6 && t < 6) {
        const jar = r.cockpit.jars.find((j) => j.tank === 'amylase')!;
        out.push({ id: 'refused', position: jar.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.2, 0)), text: tankName('amylase', 'stomach'), sub: outOfUse('amylase', 'stomach') });
      }
    }
    for (const x of floats) out.push({ id: `plus-${x.id}`, position: x.at, text: x.text });
    if (phase === 'roll') {
      if (r.s > FLAP - 17 && r.s < FLAP - 1) out.push({ id: 'epiglottis', position: r.named('epiglottis'), text: 'Epiglottis', sub: 'covers the windpipe' });
      if (r.s > GATE - 22 && r.s < GATE - 6) out.push({ id: 'sphincter', position: r.named('sphincter'), text: 'Pyloric sphincter', sub: 'a ring of muscle' });
    }
    return out;
  };

  const task = (): string => {
    const r = gut.ride;
    switch (phase) {
      case 'ready':
      case 'board':
      case 'launch':
        return LINES.start;
      case 'stage': {
        // each line has its share of the stage, and the last one a little more
        const lines = LINES[stage().id];
        const long = (0.96 * secondsOf(stage())) / lines.length;
        return lines[Math.min(lines.length - 1, Math.floor(t / long))];
      }
      case 'roll':
        if (!r || r.s < PLAY.mouth.from) return LINES.mouth[0];
        if (r.s < FLAP + 2) return LINES.swallow;
        if (r.s < DROP.to - 4) return LINES.drop;
        if (r.s < PLAY.stomach.from) return LINES.stomach[0];
        if (r.s < GATE + 2) return LINES.gate;
        if (r.s < PLAY.intestine.from) return LINES.intestine[0];
        return LINES.fibre;
      default:
        return LINES.fibre;
    }
  };

  const controls = (): MiniControl[] => {
    if (phase !== 'stage') return [];
    const tanks = stage().tanks;
    const choose: MiniControl[] = tanks.length > 1 ? tanks.map((tank, i) => ({ id: tank, label: tankName(tank, stage().id), on: game.tank === tank, atPress: true, keys: [`Digit${i + 1}`, KEYS[tank]], run: () => load(tank) })) : [];
    return [
      ...choose,
      { id: 'left', label: 'Left', icon: 'left', repeat: true, disabled: game.lane === 0, keys: ['ArrowLeft'], run: () => aim(game.lane - 1) },
      { id: 'spray', label: 'Spray', main: true, atPress: true, keys: ['ArrowUp'], run: spray },
      { id: 'right', label: 'Right', icon: 'right', repeat: true, disabled: game.lane === LANES - 1, keys: ['ArrowRight'], run: () => aim(game.lane + 1) },
    ];
  };

  gut.board(ctx.world, aspect, () => ctx.canvas.clientHeight);
  follow();

  return {
    shot,
    start() {
      if (phase !== 'ready') return;
      go('board');
      hands = new Hands({ ...ctx, done: () => false }, ctx.world.dynamic);
      const r = ride();
      r.cockpit.object.add(...screens);
      const follows = (ray: THREE.Ray): void => {
        const lane = laneUnder(ray);
        if (lane !== null) aim(lane);
      };
      for (const object of screens)
        hands.add({
          object,
          enabled: () => phase === 'stage',
          onGrab: (ray) => {
            held = true;
            follows(ray);
          },
          onDrag: follows,
          onRelease: () => {
            held = false;
            spray();
          },
        });
      for (const jar of r.cockpit.jars) hands.add({ object: jar.press, enabled: () => phase === 'stage', onGrab: () => load(jar.tank) });
      hands.start();
      ctx.canvas.addEventListener('pointermove', onHover);
    },
    update(dt) {
      if (phase === 'ready' || phase === 'over' || stopped) return;
      step(dt);
    },
    hud(): MiniHud {
      const r = gut.ride;
      const done = phase === 'home' || phase === 'end' || phase === 'over';
      return {
        timeLeft: null,
        progress: done ? 1 : r && gut.riding ? clamp((r.s - START) / (END - 12 - START), 0, 1) : 0,
        score: game.score,
        round: Math.min(STAGES.length, nth + (phase === 'roll' && nth && r && r.s < PLAY[stage().id].from - 14 ? 0 : 1)),
        task: task(),
        readout: [],
        controls: controls(),
        labels: labels(),
        flash,
      };
    },
    get over() {
      return phase === 'over';
    },
    get score() {
      return game.score;
    },
    get panel() {
      return phase === 'ready' || phase === 'board' || phase === 'launch' ? null : panel;
    },
    me: () => gut.me(),
    stop() {
      if (stopped) return;
      stopped = true;
      ctx.canvas.removeEventListener('pointermove', onHover);
      hands?.dispose();
      hands = null;
      voices.rush.stop();
      voices.belly.stop();
      for (const m of screens) m.removeFromParent();
      sheet.dispose();
      ghost.dispose();
      gut.leave();
      // the game eases its camera back from this view: from the plaza, not from under the ground
      follow();
    },
  };
};
