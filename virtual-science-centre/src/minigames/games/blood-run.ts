// Blood run: a ride in a red blood cell, twice round the double circulation. The student works the pump on the
// platform, shoots out through the aorta, chooses an organ at the fork, and at every capillary moves the oxygen, the
// carbon dioxide, the food and the urea by hand to where they belong: into the cell, into the plasma beside it, or out
// to the tissue. The model (blood-run.model.ts) holds the vessels, the exchanges and the points; the ride
// (src/world/body/coaster/) carries the camera; this file joins the two and reads the hand.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../core/math';
import { glowTex } from '../../core/textures';
import { alongLine, Hands, type Handle } from '../../stations/hands';
import type { SimLabel } from '../../stations/sims/types';
import { COASTER_RIG, platformShot, type Coaster } from '../../world/body/coaster';
import { Minimap } from '../../world/body/coaster/minimap';
import type { Ride } from '../../world/body/coaster/ride';
import type { Mark } from '../../world/body/coaster/track';
import { HEART_RIG } from '../../world/body/index';
import { thump, type HeartBeat } from '../../world/body/play';
import type { MiniControl, MiniFactory, MiniHud } from '../types';
import './blood-run.css';
import { BloodRun, CARGO_NAMES, FULL, ORGAN_NAMES, ORGANS, STOPS, stopsOf, VESSELS, type Exchange, type Load, type Organ, type Place, type StopId } from './blood-run.model';

/** `board`: on the platform; `launch`: off into the dark; `travel`: on the way; `ventricle`: waiting for the pump */
type Phase = 'ready' | 'board' | 'launch' | 'travel' | 'fork' | 'stop' | 'ventricle' | 'home' | 'end' | 'over';

/** metres before the fork at which the cell waits for the choice */
const WAIT = 10.5;
/** seconds: the cell on its way out of the platform, the dark, and the last look at the platform */
const LAUNCH = 0.92;
const DARK = 0.28;
const END = 4.2;
/** the part of the plunger's way that counts as a stroke */
const STROKE = 0.86;

const WHY: Record<Organ, string> = { kidney: 'to have urea removed', intestine: 'to pick up digested food', leg: 'to deliver oxygen and glucose' };
const PLACES: Place[] = ['cell', 'plasma', 'tissue'];

interface Item {
  load: Load;
  mesh: THREE.Mesh;
  handle: Handle;
  home: THREE.Vector3;
  /** where it is drawn to: its home, or the hand */
  aim: THREE.Vector3;
  held: boolean;
  /** seconds since it was put in its right place, or −1 */
  gone: number;
  size: number;
  nth: number;
}

export const create: MiniFactory = (ctx) => {
  const coaster = ctx.world.rigs[COASTER_RIG] as Coaster;
  const heart = ctx.world.rigs[HEART_RIG] as HeartBeat;
  const aspect = (): number => ctx.camera.aspect;
  const shot = platformShot(aspect() < 0.9);
  const map = new Minimap();
  const run = new BloodRun();
  let phase: Phase = 'ready';
  /** seconds in this phase */
  let t = 0;
  let hands: Hands | null = null;
  let stopped = false;
  /** the marks still ahead in this round */
  let plan: Mark[] = [];
  let next: Mark | null = null;
  let items: Item[] = [];
  let picked: Item | null = null;
  let over: Place | null = null;
  /** seconds since the last particle was put away */
  let rest = 0;
  /** 0 up, 1 down: the plunger, and whether a button is pushing it */
  let plunge = 0;
  let pushing = false;
  let gripped = 0;
  let flash: MiniHud['flash'] = null;
  let flashFor = 0;
  let line = '';
  const voices = { heart: ctx.voice('sine', 52), flow: ctx.voice('noise', 420) };

  const ringMap = glowTex(128, [[0, 'rgba(255,236,170,0)'], [0.6, 'rgba(255,236,170,0)'], [0.74, 'rgba(255,226,120,0.95)'], [0.86, 'rgba(255,226,120,0.25)'], [1, 'rgba(255,226,120,0)']]);
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringMap, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false }));
  ring.renderOrder = 8;
  ring.visible = false;
  // what is pressed to choose a branch: nothing of it is drawn
  const ghost = new THREE.MeshBasicMaterial({ visible: false });
  const ball = new THREE.SphereGeometry(2.3, 8, 6);
  const mouths = new Map<Organ, THREE.Mesh>(ORGANS.map((o) => [o, new THREE.Mesh(ball, ghost)]));

  const ride = (): Ride => coaster.ride!;
  const say = (tone: 'right' | 'wrong', text: string, long: number): void => {
    flash = { tone, text };
    flashFor = long;
  };
  const go = (p: Phase): void => {
    phase = p;
    t = 0;
  };
  const isStop = (m: Mark | null): m is StopId => !!m && m in STOPS;

  /* ------------------------------------------------------------------------------------------ on the way */

  /** set off for the next mark of the round */
  const onward = (): void => {
    next = plan.shift() ?? 'pump-left';
    const r = ride();
    r.face(false);
    r.go(next === 'fork' ? r.mark('fork') - WAIT : r.mark(next));
    if (isStop(next)) r.stand(next);
    go('travel');
  };
  const choose = (o: Organ): void => {
    if (phase !== 'fork' || !run.choose(o)) return;
    ctx.sound('whoosh');
    ride().choose(o);
    plan = [...stopsOf(o).slice(0, -1), 'pump-right', 'lung', 'pump-left'];
    onward();
  };
  /** The mouths lie close together, and partly behind each other: the one whose middle is nearest to the pointer is meant. */
  const aimed = (ray: THREE.Ray): Organ => {
    const off = (o: Organ): number => {
      const to = mouths.get(o)!.position.clone().sub(ray.origin);
      return to.angleTo(ray.direction);
    };
    return ORGANS.filter((o) => run.open(o)).sort((a, b) => off(a) - off(b))[0];
  };
  /** The plunger is right down: the ventricles squeeze. */
  const pump = (): void => {
    pushing = false;
    ctx.sound('thud');
    heart.beat();
    if (phase === 'board') {
      coaster.depart();
      ctx.sound('whoosh');
      go('launch');
    } else if (phase === 'ventricle') {
      ctx.sound('whoosh');
      ride().squeeze();
      onward();
    }
  };
  const canPump = (): boolean => (phase === 'board' && t > 0.3) || (phase === 'ventricle' && t > 0.2);

  /* ------------------------------------------------------------------------------------------- at a stop */

  const spread = (i: number, n: number): number => (n > 1 ? ((i / (n - 1)) * 2 - 1) * (n > 2 ? 0.92 : 0.62) : 0);
  const lay = (id: StopId): void => {
    const x = run.arrive(id);
    const r = ride();
    const by = (p: Place): Load[] => x.loads.filter((l) => l.lot.from === p);
    for (const place of PLACES)
      by(place).forEach((load, i, all) => {
        const mesh = r.molecules.mesh(load.lot.kind);
        const nth = place === 'cell' ? run.oxygen - all.length + i : i;
        // on an upright phone the map covers the right of the tissue, so there they hang in rows of two beside it
        const rows = place === 'tissue' && aspect() < 0.8;
        const home = rows ? r.spot(id, place, i % 2 ? 0.05 : -0.85, undefined, all.length > 2 ? 0.6 - 1.25 * Math.floor(i / 2) : 0) : r.spot(id, place, place === 'cell' ? nth - 1 : spread(i, all.length));
        const item: Item = { load, mesh, home, aim: home.clone(), held: false, gone: -1, size: 0, nth, handle: { object: mesh } };
        item.handle = {
          object: mesh,
          enabled: () => phase === 'stop' && !load.done,
          onGrab: () => {
            picked = item;
            item.held = true;
            ctx.sound('click');
          },
          onDrag: (ray) => {
            over = r.under(id, ray, item.aim);
          },
          onRelease: () => {
            item.held = false;
            const to = over;
            over = null;
            item.aim.copy(item.home);
            if (to) put(item, to);
          },
        };
        mesh.position.copy(home);
        ctx.world.dynamic.add(mesh);
        hands!.add(item.handle);
        items.push(item);
      });
    pick();
  };
  /** the next particle for the buttons: the one that is lit */
  const pick = (): void => {
    if (picked && !picked.load.done) return;
    picked = items.find((i) => !i.load.done) ?? null;
  };
  const put = (item: Item, to: Place): void => {
    if (phase !== 'stop' || item.load.done) return;
    const drop = run.drop(item.load, to);
    if (!drop) return;
    if (!drop.right) return say('wrong', drop.text, 4.2);
    ctx.sound('pop');
    say('right', drop.text, 1.5);
    item.gone = 0;
    rest = 0;
    const id = run.exchange!.id;
    const r = ride();
    // it goes on into the tissue, drifts off in the plasma, or settles on the rim of the cell
    if (to === 'cell') r.spot(id, 'cell', run.oxygen - 2, item.aim);
    else if (to === 'tissue') r.spot(id, 'tissue', clamp((item.home.x - r.spot(id, 'tissue', 0).x) * 0.2, -0.5, 0.5), item.aim).lerp(r.spot(id, 'plasma', 0), -0.75);
    else r.spot(id, 'plasma', 1.9, item.aim);
    pick();
  };
  const clear = (): void => {
    for (const i of items) {
      hands?.remove(i.handle);
      i.mesh.removeFromParent();
    }
    items = [];
    picked = null;
    over = null;
  };

  /* ------------------------------------------------------------------------------------------ each step */

  const drawItems = (dt: number): void => {
    const r = ride();
    const still = ctx.reducedMotion;
    for (const i of items) {
      const arriving = smooth(0.35, 0.95, r.turn);
      if (i.gone >= 0) i.gone += dt;
      const put = i.gone >= 0;
      const speed = i.held ? 18 : put ? (i.load.at === 'plasma' ? 1.6 : 6) : 9;
      if (!i.held && !put) i.aim.copy(i.home).setY(i.home.y + (still || i.load.lot.from === 'cell' ? 0 : 0.05 * Math.sin(t * 1.7 + i.home.x * 3 + i.home.z)));
      i.mesh.position.lerp(i.aim, damp(speed, dt));
      const full = i.load.lot.from === 'cell' || (put && i.load.at === 'cell') ? 0.62 : aspect() < 0.8 ? 0.78 : 1;
      const fade = put ? (i.load.at === 'cell' ? 1 : 1 - smooth(i.load.at === 'plasma' ? 0.7 : 0.25, i.load.at === 'plasma' ? 1.9 : 0.75, i.gone)) : 1;
      i.size += ((i.held ? 1.12 : full) - i.size) * damp(10, dt);
      i.mesh.scale.setScalar(Math.max(0.001, i.size * fade * arriving));
      i.mesh.visible = arriving * fade > 0.01;
      i.mesh.quaternion.copy(ctx.camera.quaternion);
      if (!still) i.mesh.rotateZ(0.18 * Math.sin(t * 1.1 + i.home.z * 2));
    }
    // the oxygen that rides on the rim and is not in anybody's hands
    const loose = items.filter((i) => i.load.lot.kind === 'oxygen' && ((i.load.lot.from === 'cell' && !i.load.done) || (i.load.lot.to === 'cell' && i.load.done))).length;
    r.cockpit.setOxygen(run.oxygen - loose, r.molecules);
    r.cockpit.colour(run.oxygen / FULL, dt);
    ring.visible = phase === 'stop' && !!picked && !picked.held && picked.gone < 0;
    if (picked && ring.visible) {
      ring.position.copy(picked.mesh.position);
      ring.scale.setScalar((picked.load.lot.from === 'cell' ? 0.8 : 1.15) * (still ? 1 : 1 + 0.06 * Math.sin(t * 5)));
    }
    r.glow(phase === 'stop' ? over : null, run.exchange?.id ?? null, dt);
  };

  const drawPump = (dt: number): void => {
    const held = hands?.held && phase !== 'stop' && phase !== 'fork';
    if (pushing) plunge = Math.min(1, plunge + dt / 0.22);
    else if (!held) plunge += (0 - plunge) * damp(phase === 'board' || phase === 'ventricle' ? 7 : 3.4, dt);
    if (canPump() && plunge >= (pushing ? 1 : STROKE)) pump();
    coaster.setPump(plunge);
    const c = ride().cockpit;
    c.setPump(plunge);
    c.pump.visible = phase === 'ventricle' || (phase === 'travel' && t < 0.5 && plunge > 0.05);
  };

  const travel = (): void => {
    const r = ride();
    if (isStop(next)) {
      // the particles are there as the cell turns to face them, and the clock starts once it stands still
      const left = r.halt - r.s;
      if (left < 3.6) {
        r.face(true);
        if (!items.length) lay(next);
      }
      if (r.arrived && r.turn > 0.93) go('stop');
      return;
    }
    if (!r.arrived) return;
    if (next === 'fork') return go('fork');
    if (next === 'pump-right') return go('ventricle');
    // home in the left ventricle: another round, or back to the platform
    if (run.home()) {
      plan = ['fork'];
      go('ventricle');
    } else go('home');
  };

  const sounds = (): void => {
    const r = coaster.ride;
    if (!r || !coaster.riding) {
      voices.heart.set(0);
      voices.flow.set(0);
      return;
    }
    const kind = VESSELS[r.track.stretch(r.s).id].kind;
    const near = { chamber: 0.5, artery: 0.34, vein: 0.16, capillary: 0.1 }[kind];
    const since = (r.phase * 60) / 72;
    voices.heart.set(near * thump(since), since < 0.34 ? 50 : 62);
    voices.flow.set(clamp(r.v / 14, 0, 1) * 0.1, 260 + r.v * 40);
  };

  const follow = (): void => {
    const from = coaster.riding ? ride().shot : platformShot(aspect() < 0.9);
    shot.position.copy(from.position);
    shot.target.copy(from.target);
    shot.fov = from.fov;
  };

  const step = (dt: number): void => {
    t += dt;
    if ((flashFor -= dt) <= 0) flash = null;
    const r = ride();
    if (phase === 'launch') {
      coaster.dim(smooth(LAUNCH - DARK, LAUNCH, t));
      if (t > LAUNCH + 0.12 && !coaster.riding) {
        coaster.enter();
        r.place(5, 7);
        r.squeeze();
        plan = ['fork'];
        onward();
      }
    } else if (phase === 'travel') {
      coaster.dim(run.round === 1 && next === 'fork' ? 1 - smooth(0.35, 0.95, t) : 0);
      travel();
    } else if (phase === 'stop') {
      const x = run.exchange!;
      if (x.left) x.t += dt;
      else if ((rest += dt) > 1.1) {
        line = STOPS[x.id].done;
        run.leave();
        clear();
        onward();
      }
    } else if (phase === 'home') {
      coaster.dim(smooth(0.6, 1.1, t));
      if (t > 1.3) {
        coaster.exit();
        go('end');
      }
    } else if (phase === 'end') {
      coaster.dim(1 - smooth(0.25, 0.9, t));
      if (t > END) go('over');
    }
    if (phase === 'over') return;
    if (coaster.riding) {
      drawItems(dt);
      r.update(dt);
      const s = r.track.stretch(r.s);
      map.show(s.id, run.organ, clamp((r.track.wrap(r.s) - s.from) / (s.to - s.from), 0, 1), run.oxygen > FULL / 2 ? 'Oxygenated blood' : 'Deoxygenated blood');
      const x = run.exchange;
      map.fill(x ? STOPS[x.id].gauge.label : null, x?.gauge ?? 0);
    }
    drawPump(dt);
    sounds();
    follow();
    hands?.update(dt);
  };

  /* --------------------------------------------------------------------------------------- what is shown */

  const task = (): string => {
    const r = coaster.ride;
    switch (phase) {
      case 'ready':
      case 'board':
        return 'Push the pump right down. The left ventricle squeezes and sends your cell into the aorta.';
      case 'launch':
        return VESSELS.aorta.line;
      case 'fork':
        return run.round === 1 ? 'The aorta branches here. Choose an organ: no blood cell visits them all in one round.' : 'Choose another organ for this round.';
      case 'ventricle':
        return next === 'pump-right' ? 'The right ventricle is full. Pump again, and the blood goes to the lungs.' : 'Back in the left ventricle: the blood has passed through the heart twice. Pump for the second round.';
      case 'home':
        return 'Back in the left ventricle. In one full round the blood passed through the heart twice.';
      case 'end':
      case 'over':
        return 'You are back on the platform. At rest a real red blood cell takes about one minute for one round.';
      case 'stop':
        return STOPS[run.exchange!.id].task;
      case 'travel': {
        if (!r) return '';
        const here = r.track.stretch(r.s);
        if (isStop(next) && r.halt - r.s < 2.4) return STOPS[next].task;
        // the last stop is summed up until its capillary is left behind and there was time to read it
        if (line && (t < 3.4 || VESSELS[here.id].kind === 'capillary')) return line;
        line = '';
        return VESSELS[here.id].line;
      }
    }
  };

  const labels = (): SimLabel[] => {
    const out: SimLabel[] = [];
    const r = coaster.ride;
    if (!r || !coaster.riding) return out;
    if (phase === 'fork') for (const o of ORGANS) out.push({ id: `to-${o}`, position: r.mouth(o), text: ORGAN_NAMES[o], sub: run.open(o) ? WHY[o] : 'visited' });
    const x: Exchange | null = run.exchange;
    if (x && r.turn > 0.8) {
      out.push({ id: 'tissue', position: r.label(x.id, 'tissue'), text: STOPS[x.id].tissue });
      out.push({ id: 'plasma', position: r.label(x.id, 'plasma'), text: 'Plasma' });
      out.push({ id: 'cell', position: r.label(x.id, 'cell'), text: 'Your red blood cell' });
      const named = new Set<string>();
      for (const i of [...items].sort((a, b) => Number(b === picked) - Number(a === picked))) {
        const key = `${i.load.lot.kind}-${i.load.lot.from}`;
        if (i.gone >= 0 || named.has(key)) continue;
        named.add(key);
        out.push({ id: `p-${key}`, position: i.mesh.position.clone().setY(i.mesh.position.y + (i.load.lot.from === 'cell' ? 0.13 : 0.3)), text: CARGO_NAMES[i.load.lot.kind] });
      }
    }
    if (phase === 'travel' && r.turn < 0.05 && t > 1) {
      const n = r.named;
      if (n.white) out.push({ id: 'white', position: n.white, text: 'White blood cell', sub: 'helps to fight infection' });
      else if (n.valve) out.push({ id: 'valve', position: n.valve, text: 'Valve', sub: 'prevents backflow' });
      else if (n.platelet) out.push({ id: 'platelet', position: n.platelet, text: 'Platelet', sub: 'helps blood to clot' });
    }
    return out;
  };

  const controls = (): MiniControl[] => {
    if (phase === 'fork')
      return ORGANS.map((o, i) => ({ id: o, label: ORGAN_NAMES[o], disabled: !run.open(o), keys: [`Digit${i + 1}`, (['ArrowRight', 'ArrowUp', 'ArrowLeft'] as const)[i]], run: () => choose(o) }));
    if (phase === 'stop') {
      const off = !picked;
      const to = (p: Place) => () => picked && put(picked, p);
      return [
        { id: 'to-cell', label: 'To your cell', icon: 'down', disabled: off, keys: ['ArrowDown', 'Digit1'], run: to('cell') },
        { id: 'to-plasma', label: 'To the plasma', icon: 'right', disabled: off, keys: ['ArrowRight', 'Digit2'], run: to('plasma') },
        { id: 'to-tissue', label: `To the ${STOPS[run.exchange!.id].tissue.toLowerCase()}`, icon: 'up', disabled: off, keys: ['ArrowUp', 'Digit3'], run: to('tissue') },
      ];
    }
    if (phase === 'ready' || phase === 'board' || phase === 'launch' || phase === 'ventricle') return [{ id: 'pump', label: 'Pump', main: true, disabled: !canPump() || pushing, run: () => (pushing = canPump()) }];
    return [];
  };

  /** the tile that says how the blood flows, or what is lit for the buttons */
  const tile = (): { label: string; value: string } => {
    if (phase === 'stop') return { label: 'Picked up', value: picked ? CARGO_NAMES[picked.load.lot.kind] : 'All moved' };
    const r = coaster.ride;
    if (!r || !coaster.riding) return { label: 'Blood flow', value: phase === 'end' || phase === 'over' ? 'Back at the platform' : phase === 'launch' ? 'Off into the aorta' : 'Waiting for the pump' };
    if (phase === 'ventricle' || phase === 'fork') return { label: 'Blood flow', value: phase === 'fork' ? 'Choose a way' : 'Waiting for the pump' };
    return { label: 'Blood flow', value: { artery: 'Fast, in pulses', capillary: 'Slow, single file', vein: 'Smooth, low pressure', chamber: 'Through the heart' }[VESSELS[r.track.stretch(r.s).id].kind] };
  };

  coaster.board(ctx.world, aspect);
  follow();

  return {
    shot,
    start() {
      if (phase !== 'ready') return;
      go('board');
      hands = new Hands({ ...ctx, done: () => false }, ctx.world.dynamic);
      const grab = (top: () => THREE.Vector3, up: () => THREE.Vector3, stroke: number) => ({
        onGrab: (ray: THREE.Ray) => (gripped = alongLine(ray, top(), up()) / stroke + plunge),
        onDrag: (ray: THREE.Ray) => (plunge = clamp(gripped - alongLine(ray, top(), up()) / stroke, 0, 1)),
      });
      const up = new THREE.Vector3(0, 1, 0);
      const { top, stroke } = coaster.grip;
      hands.add({ object: coaster.plunger, enabled: () => phase === 'board' && !pushing, hint: true, ...grab(() => top, () => up, stroke) });
      const c = ride().cockpit;
      const at = new THREE.Vector3();
      hands.add({ object: c.plunger, enabled: () => phase === 'ventricle' && !pushing, hint: true, ...grab(() => c.pump.getWorldPosition(at), () => up, c.stroke) });
      for (const [o, mesh] of mouths) {
        ride().mouth(o, mesh.position);
        ctx.world.dynamic.add(mesh);
        hands.add({ object: mesh, enabled: () => phase === 'fork' && run.open(o), onGrab: (ray) => choose(aimed(ray)) });
      }
      hands.start();
      ctx.world.dynamic.add(ring);
    },
    update(dt) {
      if (phase === 'ready' || phase === 'over' || stopped) return;
      step(dt);
    },
    hud(): MiniHud {
      const r = coaster.ride;
      const riding = coaster.riding && !!r;
      const bright = !riding || run.oxygen === FULL;
      return {
        timeLeft: null,
        progress: phase === 'end' || phase === 'over' || phase === 'home' ? 1 : riding ? r.track.wrap(r.s) / r.track.length : 0,
        score: run.score,
        round: run.round,
        task: task(),
        readout: [
          { label: 'Oxygen on your cell', value: `${run.oxygen} of ${FULL}` },
          { label: 'Colour of your cell', value: bright ? 'Bright red' : run.oxygen === 0 ? 'Dark red' : run.exchange?.id === 'lung' ? 'Turning brighter' : run.exchange ? 'Turning darker' : 'Darker red' },
          tile(),
        ],
        controls: controls(),
        labels: labels(),
        flash,
      };
    },
    get over() {
      return phase === 'over';
    },
    get score() {
      return run.score;
    },
    get panel() {
      return coaster.riding ? map.el : null;
    },
    me: () => coaster.me(),
    stop() {
      if (stopped) return;
      stopped = true;
      clear();
      hands?.dispose();
      hands = null;
      voices.heart.stop();
      voices.flow.stop();
      ring.removeFromParent();
      ring.material.dispose();
      ringMap.dispose();
      for (const m of mouths.values()) m.removeFromParent();
      ball.dispose();
      ghost.dispose();
      coaster.leave();
      // the game eases its camera back from this view: from the platform, not from under the ground
      follow();
    },
  };
};
