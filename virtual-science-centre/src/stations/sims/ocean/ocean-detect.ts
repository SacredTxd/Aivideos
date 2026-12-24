// Sonar detection station: the student drags the brass wheel round to point the sonar head and strikes the ping key.
// The trace runs out across the screen in real time and an echo lights up where it returns: later for things that are
// further away. The student pings again to see whether the thing has moved, drags the blue wheel round to set the range
// ring to the range worked out from the time, and logs what it might be with one of the three lit keys.
// The model (ocean-detect.model.ts) holds the numbers; this file reads the hand, plays the sounds and reports the figures.
import * as THREE from 'three';
import type { DetectRig } from '../../../world/exhibits/ocean/ocean-detect';
import { fittedShot } from '../../arrows';
import { DETECT, type ContactId } from '../../data/ocean/ocean-detect';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, StationSim } from '../types';
import { DetectModel, IDS, bearingText, timeText, type Echo } from './ocean-detect.model';

const TURN = Math.PI * 2;
/** the ping that people can hear, in hertz: the same note as the console's own ping sound */
const NOTE = 1480;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DetectRig;
  const model = new DetectModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.9);
  const turner = (wheel: 'head' | 'ring') => {
    const centre = new THREE.Vector3();
    const axis = new THREE.Vector3();
    const zero = new THREE.Vector3();
    rig.axis(wheel, centre, axis, zero);
    return new Turner(centre, axis, zero);
  };
  const facePoint = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();
  rig.face(facePoint, faceNormal);
  const _hit = new THREE.Vector3();

  let clock = 0;
  let drawClock = 0;
  let dirty = true;
  let headShown: number = model.head;
  let ringShown = 0;
  let keyShown = 0;
  let beamShown = 0;
  const logShown: Record<ContactId, number> = { wreck: 0, shoal: 0, whale: 0 };
  /** the echo that sounds now and for how long it has */
  let sounding: { echo: Echo; age: number } | null = null;
  let voice: ReturnType<SimContext['voice']> | null = null;
  const last = { ping: -1, log: -1 };
  /** A button that is held down repeats: each of these acts once. */
  const once = (what: keyof typeof last): boolean => {
    if (clock - last[what] < 0.3) return false;
    last[what] = clock;
    return true;
  };

  const ping = () => {
    if (!once('ping') || model.ping() === 'busy') return;
    keyShown = 1;
    ctx.sound('ping');
    dirty = true;
  };
  const turn = (degrees: number) => {
    const before = model.head;
    model.turn(degrees);
    if (model.head !== before) ctx.sound('tick');
    dirty = true;
  };
  const setRing = (metres: number) => {
    const before = model.ring;
    model.setRing(metres);
    if (model.ring !== before) ctx.sound('tick');
    dirty = true;
  };
  const record = (as: ContactId) => {
    if (!once('log')) return;
    logShown[as] = 1;
    const result = model.record(as);
    if (result === 'done' || result === 'busy') return;
    ctx.sound(result === 'ok' ? 'right' : 'wrong');
    dirty = true;
  };

  /** A wheel under the hand: clockwise, seen from the front, turns the head to the right and moves the ring out. */
  const wheel = (which: 'head' | 'ring', object: THREE.Object3D, knob: THREE.Object3D, perTurn: number, step: number, act: (amount: number) => void) => {
    const t = turner(which);
    let owed = 0;
    hands.add({
      object,
      hint: knob,
      onGrab(ray) {
        t.grab(ray);
        owed = 0;
      },
      onDrag(ray) {
        owed += (-t.drag(ray) / TURN) * perTurn;
        // it clicks over a little past half way, so that it lands on the nearest mark and does not chatter there
        const clicks = Math.trunc(owed / step + Math.sign(owed) * 0.4);
        if (!clicks) return;
        owed -= clicks * step;
        act(clicks * step);
      },
    });
  };
  wheel('head', rig.headWheel, rig.headKnob, DETECT.head.perTurn, 1, turn);
  wheel('ring', rig.ringWheel, rig.ringKnob, DETECT.ring.perTurn, DETECT.ring.step, setRing);
  hands.add({ object: rig.key, hint: true, onTap: ping });
  let pressed: ContactId = 'wreck';
  hands.add({
    object: rig.pad,
    onGrab(ray) {
      // one handle for the three keys, so that a finger between two of them presses the nearer one
      const hit = onPlane(ray, facePoint, faceNormal, _hit);
      if (hit) pressed = rig.nearestKey(hit);
    },
    onTap: () => record(pressed),
  });

  /* ---- the three figures in one line, so that the console stays in view on a phone ---- */
  const strip = document.createElement('div');
  strip.className = 'sd-strip';
  const cell = (name: string) => {
    const box = document.createElement('div');
    const label = document.createElement('span');
    const value = document.createElement('strong');
    label.className = 'st-tile-label';
    value.className = 'vsc-num';
    label.textContent = name;
    box.append(label, value);
    strip.append(box);
    return (text: string) => {
      if (value.textContent !== text) value.textContent = text;
    };
  };
  const show = { bearing: cell('Sonar head'), echo: cell('Echo time'), ring: cell('Range ring') };
  const figures = () => {
    show.bearing(bearingText(model.head));
    show.echo(model.last ? timeText(model.last.time) : model.listening ? 'listening' : model.pings ? 'no echo' : '–');
    show.ring(`${model.ring}\u00a0m`);
  };
  figures();

  const view = () => ({ head: model.head, ring: model.ring, pings: model.pings, reach: model.reach, echoes: model.echoes, last: model.last, log: model.log, clock: ctx.reducedMotion ? 0 : clock });

  return {
    get shot() {
      return fitted.get();
    },
    panel: strip,
    start() {
      rig.setHighlight(true);
      rig.setHead(model.head);
      voice = ctx.voice('sine', NOTE);
      hands.start();
      rig.draw(view());
    },
    update(dt) {
      clock += dt;
      const listening = model.listening;
      const echo = model.update(dt);
      if (echo) sounding = { echo, age: 0 };
      if (echo || listening !== model.listening) dirty = true;
      if (sounding) {
        // strong and short from steel, soft and fluttering from a shoal; never louder than the ping itself
        sounding.age += dt;
        const { id, level } = sounding.echo;
        const a = sounding.age;
        const loud = id === 'wreck' ? 0.2 * Math.exp(-a / 0.13) : id === 'whale' ? 0.12 * Math.exp(-a / 0.13) : 0.07 * (0.35 + 0.65 * Math.abs(Math.sin(a * 41) * Math.sin(a * 17 + 1))) * Math.exp(-a / 0.3);
        voice?.set(a > 0.9 ? 0 : loud * level, NOTE);
        if (a > 0.9) sounding = null;
      }
      const ease = 1 - Math.exp(-14 * dt);
      headShown += (model.head - headShown) * ease;
      ringShown += (model.ring - ringShown) * ease;
      keyShown -= keyShown * ease;
      beamShown += ((model.listening ? 0.85 : 0.4) - beamShown) * (1 - Math.exp(-6 * dt));
      rig.setHead(headShown);
      rig.setWheel('head', (-(headShown - DETECT.head.start) / DETECT.head.perTurn) * TURN);
      rig.setWheel('ring', (-ringShown / DETECT.ring.perTurn) * TURN);
      rig.setKey(keyShown);
      rig.setBeam(beamShown);
      for (const id of IDS) {
        logShown[id] -= logShown[id] * ease;
        rig.setLogKey(id, logShown[id]);
      }
      // the screen: often while a pulse is out or a shoal's echo flickers, otherwise only when something has changed
      const busy = model.listening || (model.last?.id === 'shoal' && !ctx.reducedMotion);
      drawClock += dt;
      if (drawClock >= (model.listening ? 0.033 : 0.08) && (busy || dirty)) {
        drawClock = 0;
        dirty = false;
        rig.draw(view());
      }
      figures();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag the two wheels round, tap the red key to ping, and log with a lit key. Or use the buttons.';
    },
    readout() {
      const start = 'Turn the brass wheel to point the sonar head, then tap the red key to ping.';
      const text = model.message || start;
      return [{ label: 'Your task', value: model.solved ? text : `${model.log.length} of 3 logged. ${text}`, tone: model.solved ? ('ok' as const) : ('plain' as const) }];
    },
    controls() {
      const log = (id: ContactId) => ({ id: `log-${id}`, label: `Log ${id}`, icon: 'none' as const, disabled: model.listening || !model.last || model.has(id), run: () => record(id) });
      return [
        { id: 'left', label: `Head ${DETECT.head.step}°`, icon: 'left' as const, disabled: model.head <= DETECT.head.from, run: () => turn(-DETECT.head.step) },
        { id: 'ping', label: 'Ping', icon: 'none' as const, disabled: model.listening, run: ping },
        { id: 'right', label: `Head ${DETECT.head.step}°`, icon: 'right' as const, disabled: model.head >= DETECT.head.to, run: () => turn(DETECT.head.step) },
        { id: 'ring-back', label: 'Ring − 100', icon: 'none' as const, disabled: model.ring <= 0, run: () => setRing(-100) },
        { id: 'ring-10', label: 'Ring + 10', icon: 'none' as const, disabled: model.ring >= DETECT.ring.max, run: () => setRing(DETECT.ring.step) },
        { id: 'ring-100', label: 'Ring + 100', icon: 'none' as const, disabled: model.ring >= DETECT.ring.max, run: () => setRing(100) },
        ...IDS.map(log),
      ];
    },
    stop() {
      hands.dispose();
      voice?.set(0);
      voice?.stop();
      rig.setHighlight(false);
      rig.setBeam(0);
      rig.setKey(0);
      for (const id of IDS) rig.setLogKey(id, 0);
      rig.setWheel('head', 0);
      rig.setWheel('ring', 0);
      rig.setHead(DETECT.head.start);
      rig.draw({ head: DETECT.head.start, ring: 0, pings: 0, reach: -1, echoes: [], last: null, log: [], clock: 0 });
    },
  };
}
