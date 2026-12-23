// The orrery station. The student turns the crank until the Earth has gone once round the Sun, turns the globe of the
// Earth through a day, carries the Earth from December to June and compares the length of the day in London and in
// Singapore, and turns Venus, whose ratchet gives way only backwards. Everything is handled on the orrery and the
// buttons do the same. The model (camp-planets.model.ts) holds the numbers.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import { Follow, halo } from '../../../world/camp/glow';
import type { PlanetsRig } from '../../../world/exhibits/camp/camp-planets';
import { localView } from '../../../world/fair/views';
import { Hands, onPlane, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { daylightHours, declination, FACTS, localTime, LONDON, longitudeOf, noonSun, OrreryModel, PER_TURN, PLANETS, rounds, SEASON_NAMES, SINGAPORE, type Planet, type Season } from './camp-planets.model';

/** seconds the close view of a solstice stays before the orrery is shown again */
const LOOK = 7;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PlanetsRig;
  const model = new OrreryModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const follow = new Follow(ctx.camera, ctx.shot, 1.62);
  rig.root.updateWorldMatrix(true, false);
  const inverse = rig.root.matrixWorld.clone().invert();
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const dir = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).transformDirection(rig.root.matrixWorld);
  const hit = new THREE.Vector3();
  const inPlane = (ray: THREE.Ray, at: THREE.Vector3, normal: THREE.Vector3): THREE.Vector3 | null => (onPlane(ray, toWorld(at), normal, hit) ? hit.applyMatrix4(inverse) : null);

  let running = false;
  let note = '';
  let noteFor = 0;
  const say = (text: string, seconds = 6) => {
    note = text;
    noteFor = seconds;
  };
  /** the globe looked at closely, or the whole table */
  let close: 'earth' | 'venus' | null = null;
  /** seconds the close view has been held at a solstice */
  let looking = 0;
  /** what a button is doing: days or turns still to go */
  let auto: { what: 'crank' | 'earth' | 'venus' | 'carry'; left: number } | null = null;
  let crank = 0;
  let glow: THREE.Sprite | null = null;
  let glowMap: THREE.Texture | null = null;
  /** the view waits this long after a step is done, so that its result can be read */
  let rest = 0;

  const turnCrank = (turns: number) => {
    const before = model.step;
    const quarter = Math.floor(model.days / PER_TURN);
    const was = model.days;
    model.run(turns * PER_TURN);
    crank += (model.days - was) / PER_TURN;
    if (Math.floor(model.days / PER_TURN) !== quarter) ctx.sound('tick');
    if (before === 'year' && model.step !== 'year') {
      ctx.sound('right');
      auto = null;
      rest = 3.5;
    }
  };
  const spin = (globe: 'earth' | 'venus', turns: number) => {
    const before = model.step;
    model.spin(globe, turns);
    if (model.against) say(globe === 'earth' ? 'The ratchet holds. The Earth turns the other way, from west to east.' : 'The ratchet holds. Venus does not turn the way the Earth does. Try the other way.', 5);
    else if (Math.abs(turns) > 1e-6) noteFor = 0;
    if (before !== model.step) {
      ctx.sound('right');
      looking = 0;
      auto = null;
      if (globe === 'earth') rest = 3;
    }
  };
  /** the solstice the Earth is to be carried to next */
  const next = (): Season => (model.seen.december ? 'june' : 'december');
  const settle = () => {
    const s = model.season;
    if (!s || model.step !== 'seasons' || model.seen[s]) return;
    // let go near the solstice: the arm clicks into place
    let d = model.until(s);
    if (d > FACTS.earth.year / 2) d -= FACTS.earth.year;
    model.run(d);
    ctx.sound('click');
    close = 'earth';
    looking = 0;
  };

  /* ---- the hands ---- */
  const wheel = new Turner(toWorld(rig.crank), dir(0, 0, 1), dir(1, 0, 0));
  hands.add({
    object: rig.grips.crank,
    hint: true,
    enabled: () => close === null && auto === null,
    onGrab: (ray) => wheel.grab(ray),
    // clockwise as the visitor sees it runs the orrery forwards
    onDrag: (ray) => turnCrank(-wheel.drag(ray) / (Math.PI * 2)),
    onRelease: settle,
  });
  let last = 0;
  const across = (ray: THREE.Ray, globe: 'earth' | 'venus'): number | null => inPlane(ray, rig.at(globe), dir(0, 0, 1))?.x ?? null;
  // close to it, the globe is turned; from further away it is carried round the Sun
  hands.add({
    object: rig.grips.earth,
    enabled: () => auto === null && close === 'earth' && model.step !== 'venus',
    onGrab: (ray) => (last = across(ray, 'earth') ?? 0),
    onDrag(ray) {
      const x = across(ray, 'earth');
      if (x === null) return;
      // the side of the globe that faces the visitor follows the hand: to the right is eastwards
      spin('earth', (x - last) / (Math.PI * 2 * 0.07));
      last = x;
    },
  });
  hands.add({
    object: rig.grips.earth,
    hint: true,
    enabled: () => auto === null && close === null && model.step === 'seasons' && rest <= 0,
    onDrag(ray) {
      const p = inPlane(ray, rig.middle, dir(0, 1, 0));
      if (!p) return;
      const gap = ((longitudeOf(p.x - rig.middle.x, p.z - rig.middle.z) - model.earth + 540) % 360) - 180;
      turnCrank(((gap / 360) * FACTS.earth.year) / PER_TURN);
    },
    onRelease: settle,
  });
  hands.add({
    object: rig.grips.venus,
    enabled: () => auto === null && close === 'venus' && !model.solved,
    onGrab: (ray) => (last = across(ray, 'venus') ?? 0),
    onDrag(ray) {
      const x = across(ray, 'venus');
      if (x === null) return;
      spin('venus', (x - last) / (Math.PI * 2 * 0.05));
      last = x;
    },
  });

  /* ---- the views ---- */
  const near = (globe: 'earth' | 'venus') => {
    const p = rig.at(globe);
    const back = globe === 'earth' ? 0.74 : 0.56;
    return localView(rig.root, { position: [p.x, p.y + back * 0.16, p.z + back], target: [p.x, p.y, p.z], fov: 29 });
  };
  const sunAt = () => declination(model.earth);
  const hours = (h: number): string => `About ${Math.round(h)} h`;
  const clock = (h: number): string => {
    const m = Math.floor(h * 60 + 1e-6) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor((m % 60) / 10) * 10).padStart(2, '0')}`;
  };

  return {
    get shot() {
      return follow.shot;
    },
    start() {
      running = true;
      glowMap = glowTex(128, [[0, 'rgba(255,214,120,0.9)'], [0.3, 'rgba(255,190,80,0.35)'], [1, 'rgba(255,170,60,0)']]);
      glow = halo(0xffffff, glowMap);
      glow.position.copy(rig.middle);
      glow.scale.setScalar(0.52);
      rig.root.add(glow);
      hands.start();
    },
    update(dt) {
      noteFor = Math.max(0, noteFor - dt);
      rest = Math.max(0, rest - dt);
      if (auto) {
        const rate = auto.what === 'crank' ? 0.8 : auto.what === 'carry' ? 0.75 : 0.42;
        const go = Math.sign(auto.left) * Math.min(Math.abs(auto.left), dt * rate);
        auto.left -= go;
        const { what, left } = auto;
        if (what === 'crank' || what === 'carry') turnCrank(go);
        else spin(what, go);
        if (Math.abs(left) < 1e-6) {
          auto = null;
          settle();
        }
      }
      /* which globe is looked at */
      const step = model.step;
      if (!hands.held && !auto && rest <= 0) {
        if (step === 'day') close = 'earth';
        else if (step === 'seasons') {
          const s = model.season;
          if (close === 'earth' && s) {
            looking += dt;
            if (looking > 1.5 && !model.seen[s]) {
              model.look(s);
              ctx.sound('find');
              if (model.step === 'venus') rest = LOOK - 1.5;
            } else if (looking > LOOK) close = null;
          } else if (close === 'earth') close = null;
        } else if (step === 'venus' || step === 'done') close = 'venus';
      }
      rig.setDays(model.days);
      rig.setCrank(crank);
      rig.setSpin('earth', model.turned.earth);
      rig.setSpin('venus', model.turned.venus);
      rig.clear(close);
      follow.update(close ? near(close) : ctx.shot, close ? 0.17 : 1.62, dt, ctx.reducedMotion, 3);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (noteFor > 0) return note;
      switch (model.step) {
        case 'year':
          return model.days === 0 ? 'Take the red handle and turn the crank clockwise. One turn is a quarter of a year.' : 'Go on until the Earth has been once round the Sun. Which planets are faster, and which are slower?';
        case 'day':
          return close ? 'Now turn the Earth itself: push the globe round and watch the red dot, Singapore, go through one day and night.' : 'One year has passed: the Earth is back where it began. Mercury has been round four times, and Saturn has hardly moved.';
        case 'seasons':
          if (close && model.season === 'december') return 'December: the north end of the axis leans away from the Sun. How much of the yellow circle of London is in daylight, and how much of the circle of Singapore?';
          if (close) return 'June: the north end of the axis leans towards the Sun.';
          return `Now take hold of the Earth and carry it round the Sun to ${SEASON_NAMES[next()]}. Its axis keeps pointing the same way.`;
        case 'venus':
          if (close === 'earth') return 'June: the north end leans towards the Sun, and London has long days. In Singapore the day has hardly changed.';
          return 'Venus is lit by the same Sun. Push the globe round once and follow the red pin.';
        default:
          return `Venus turns backwards, from east to west, and one turn takes it 243 days. That is longer than its year of 225 days.`;
      }
    },
    readout() {
      const step = model.step;
      if (close === 'venus')
        return [
          { label: 'One orbit of Venus', value: '225 days' },
          { label: 'One turn of Venus', value: model.solved ? '243 days, backwards' : `${Math.min(100, Math.abs(Math.round(model.turned.venus * 100)))} % so far`, tone: model.solved ? ('ok' as const) : undefined },
          { label: 'The Earth, to compare', value: 'Orbit 365 days, turn 1 day' },
        ];
      if (close === 'earth' && step !== 'day') {
        const s = sunAt();
        const line = (p: typeof LONDON | typeof SINGAPORE) => ({ label: p.name, value: `${hours(daylightHours(p.latitude, s))} of daylight, noon Sun at ${Math.round(noonSun(p.latitude, s))}°` });
        return [{ label: 'Time of year', value: model.season ? SEASON_NAMES[model.season] : 'On the way' }, line(LONDON), line(SINGAPORE)];
      }
      if (step === 'day') {
        const { sun } = rig.place(SINGAPORE.latitude, SINGAPORE.longitude);
        return [
          { label: 'One orbit of the Earth', value: 'One year, 365.25 days', tone: 'ok' as const },
          { label: 'One turn of the Earth', value: `${Math.min(100, Math.round(model.turned.earth * 100))} % so far` },
          { label: 'Singapore', value: `${clock(localTime(model.earth, rig.spin, SINGAPORE.longitude))}, ${sun > 0 ? 'day' : 'night'}` },
        ];
      }
      const r = (p: Planet): string => `${FACTS[p].name} ${rounds(p, model.days).toFixed(2)}`;
      return [
        { label: 'Time passed', value: `${Math.round(model.days)} days`, tone: step !== 'year' ? ('ok' as const) : undefined },
        { label: 'Orbits so far', value: `${r('mercury')}, ${r('venus')}, ${r('earth')}` },
        { label: 'Orbits so far', value: `${r('mars')}, ${r('jupiter')}, ${r('saturn')}` },
      ];
    },
    controls() {
      const busy = auto !== null || hands.held !== null || rest > 0;
      const step = model.step;
      const to = next();
      return [
        { id: 'one', label: 'Turn the crank', disabled: busy || step !== 'year', run: () => (auto = { what: 'crank', left: 1 }) },
        { id: 'two', label: 'Turn the Earth', disabled: busy || step !== 'day' || close !== 'earth', run: () => (auto = { what: 'earth', left: 1.0001 }) },
        {
          id: 'three',
          label: 'Carry the Earth',
          disabled: busy || step !== 'seasons' || !model.seen.december,
          run() {
            close = null;
            auto = { what: 'carry', left: model.until(to) / PER_TURN };
          },
        },
        { id: 'four', label: 'Turn Venus', disabled: busy || step !== 'venus' || close !== 'venus', run: () => (auto = { what: 'venus', left: -1.0001 }) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const up = (v: THREE.Vector3, h: number) => toWorld(v.clone().setY(v.y + h));
      if (close === 'venus') return [{ id: 'venus', position: up(rig.at('venus'), 0.07), text: 'Venus' }];
      if (close === 'earth') {
        const out: SimLabel[] = [];
        for (const p of [SINGAPORE, LONDON]) {
          const { at, sun } = rig.place(p.latitude, p.longitude);
          // only while the place is on the side that faces the visitor
          if (at.z < rig.at('earth').z + 0.012 || (p === LONDON && model.step === 'day')) continue;
          out.push({ id: p.name.toLowerCase(), position: toWorld(at), text: p.name, sub: model.step === 'day' ? `${clock(localTime(model.earth, rig.spin, p.longitude))}, ${sun > 0 ? 'day' : 'night'}` : sun > 0 ? 'in daylight' : 'in the dark' });
        }
        return out;
      }
      // the name of the Earth hangs below it: its neighbours are often close
      return PLANETS.map((p) => ({ id: p, position: up(rig.at(p), p === 'earth' ? -0.27 : 0.12), text: FACTS[p].name }));
    },
    stop() {
      running = false;
      hands.dispose();
      glow?.removeFromParent();
      glow?.material.dispose();
      glowMap?.dispose();
      glow = glowMap = null;
      rig.clear(null);
      rig.setSpin('earth', 0);
      rig.setSpin('venus', 0);
      rig.setDays(0);
      rig.setCrank(0);
    },
  };
}
