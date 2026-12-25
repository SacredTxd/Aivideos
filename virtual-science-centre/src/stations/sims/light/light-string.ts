// String station: the student plucks a steel string by hand, hangs iron discs on its end, lays the other string
// on, slides the bridge by its yellow knob, strikes a tuning fork and turns the knob of the strobe lamp.
// Everything is handled on the bench, and the buttons do the same. Two voices sound together, so the beats between string and fork
// are really heard. The strobe is drawn as the places where the flashes catch the string: the picture itself
// never flashes, so it is safe for people who cannot look at flashing lights.
// The model (light-string.model.ts) has the notes, the beats and what each flash catches.
import * as THREE from 'three';
import type { StringRig } from '../../../world/exhibits/light/light-string';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, onPlane, Turner, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BENCH, StringModel, atFlash, noteOf } from './light-string.model';

/** the time in which the string's and the fork's swing dies away to about a third, in s */
const RING = 6;
const FORK_RING = 9;
/** the loop is drawn this far either side when freshly plucked, in m: larger than life */
const SWING = 0.034;
const PULL = 0.045;
/** below this share of a full pluck the string can no longer be seen moving */
const FAINT = 0.12;
/** the strobe draws the latest flashes, as many as the eye runs together */
const SEEN = 9;
/** how long the string has to stand still, or the two notes sound in tune, before it counts, in s */
const HOLD = 0.7;
/** beats faster than this are heard as a rough sound, not counted, in beats each second */
const COUNTED = 15;

const hz = (f: number): string => `${f.toFixed(f < 100 || !Number.isInteger(Math.round(f * 10) / 10) ? 1 : 0)} Hz`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as StringRig;
  const model = new StringModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.12);
  const inv = new THREE.Matrix4();
  const along = new THREE.Vector3();
  const facing = new THREE.Vector3();
  const lineFrom = new THREE.Vector3();
  const plane = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const dialAt = new THREE.Vector3();
  const upward = new THREE.Vector3();
  const tags = Array.from({ length: 5 }, () => new THREE.Vector3());
  let turner: Turner | null = null;
  let running = false;
  let t = 0;
  let amp = 0;
  let forkAmp = 0;
  let sinceFork = 0;
  let pull = 0;
  let at = 0.5;
  let held = 0;
  let tuned = 0;
  let turned = 0;
  let said = '';
  let saidFor = 0;
  let stringVoice: ReturnType<SimContext['voice']> | null = null;
  let forkVoice: ReturnType<SimContext['voice']> | null = null;
  /** the disc in the student's hand: which one, and where */
  let disc: { k: number; at: [number, number, number]; off: [number, number]; moved: boolean } | null = null;
  let coil: { at: [number, number, number]; off: [number, number]; moved: boolean } | null = null;

  const say = (text: string): void => {
    said = text;
    saidFor = 9;
  };
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  /** the pointer on an upright plane through the exhibit, facing the visitor, in the exhibit's own space */
  const onUpright = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
    plane.set(0, 1, z).applyMatrix4(rig.root.matrixWorld);
    return onPlane(ray, plane, facing, hit)?.applyMatrix4(inv) ?? null;
  };
  const world = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => out.set(x, y, z).applyMatrix4(rig.root.matrixWorld);

  const pluck = (strength = 1): void => {
    amp = Math.max(0.35, Math.min(1, strength));
    t = 0;
    held = 0;
    stringVoice ??= ctx.voice('triangle', model.frequency);
    const what = model.pluck();
    if (!what) return;
    ctx.sound('ping');
    const [low, high] = model.found.get(what)!;
    const notes = `${hz(low)} and ${hz(high)}`;
    if (what === 'tension') say(`${notes}: with more discs the string is pulled tighter, and the note is higher.`);
    else if (what === 'thickness') say(`${notes}: the thick string gives the lower note. It has four times the mass for each metre, and moves more slowly.`);
    else say(`${notes}: the shorter string gives the higher note.`);
  };
  const strike = (): void => {
    forkAmp = 1;
    sinceFork = 0;
    tuned = 0;
    saidFor = 0;
    ctx.sound('tick');
    forkVoice ??= ctx.voice('sine', BENCH.fork);
  };
  const hang = (n: number): void => {
    if (n !== model.discs && n >= 1 && n <= BENCH.discs) ctx.sound('thud');
    saidFor = 0;
    model.hang(n);
  };
  /** the knob of the strobe gets its glowing ring when its turn comes: until then it would hide the meter */
  const pointAtDial = (): void => {
    if (dial.hint || model.strobe || model.found.size < 3 || model.frozen) return;
    hands.remove(dial);
    dial.hint = true;
    hands.add(dial);
  };
  const swap = (): void => {
    model.use(model.which === 'thin' ? 'thick' : 'thin');
    amp = 0;
    saidFor = 0;
    ctx.sound('click');
  };
  const flash = (rate: number, catchAt: number): void => {
    if (rate < BENCH.slowest * 0.97) model.strobe = 0;
    else model.flash(rate, catchAt);
    held = 0;
  };

  const string = hands.add({
    object: rig.grips.string,
    hint: true,
    onGrab(ray) {
      const p = onUpright(ray, rig.string.z);
      if (p) at = Math.max(0.06, Math.min(0.94, (p.x - rig.string.x) / (model.length / 1000)));
      amp = 0;
    },
    onDrag(ray) {
      const p = onUpright(ray, rig.string.z);
      if (p) pull = Math.max(-PULL, Math.min(PULL, p.y - rig.string.y));
    },
    onRelease() {
      if (Math.abs(pull) > 0.004) pluck(Math.abs(pull) / PULL);
      pull = 0;
    },
    onTap() {
      pluck();
    },
  });
  let slip = 0;
  hands.add({
    object: rig.grips.bridge,
    onGrab(ray) {
      slip = alongLine(ray, lineFrom, along) - model.length / 1000;
    },
    onDrag(ray) {
      model.slideTo(alongLine(ray, lineFrom, along) - slip);
    },
  });
  /** take hold of a disc: the last one on the hanger, or the top one of those that wait */
  const take = (k: number, ray: THREE.Ray, from: [number, number, number]): void => {
    const p = onUpright(ray, 0.1);
    disc = p ? { k, at: from, off: [from[0] - p.x, from[1] - p.y], moved: false } : null;
  };
  const carry = (ray: THREE.Ray): void => {
    const p = onUpright(ray, 0.1);
    if (!disc || !p) return;
    disc.moved = true;
    disc.at = [Math.max(-0.4, Math.min(1.05, p.x + disc.off[0])), Math.max(0.8, Math.min(1.35, p.y + disc.off[1])), 0.12];
  };
  const drop = (): void => {
    if (!disc) return;
    const near = Math.abs(disc.at[0] - rig.onHanger(0)[0]) < 0.13 && disc.at[1] < rig.string.y + 0.08;
    const { k, moved } = disc;
    disc = null;
    if (moved) hang(near ? Math.max(model.discs, k + 1) : Math.min(model.discs, k));
  };
  const spares = hands.add({
    object: rig.grips.spares,
    hint: true,
    enabled: () => model.discs < BENCH.discs,
    onGrab(ray) {
      take(model.discs, ray, rig.waiting(model.discs));
    },
    onDrag: carry,
    onRelease: drop,
    onTap() {
      hang(model.discs + 1);
    },
  });
  hands.add({
    object: rig.grips.hanger,
    enabled: () => model.discs > 1,
    onGrab(ray) {
      take(model.discs - 1, ray, rig.onHanger(model.discs - 1));
    },
    onDrag: carry,
    onRelease: drop,
    onTap() {
      hang(model.discs - 1);
    },
  });
  hands.add({
    object: rig.grips.coil,
    onGrab(ray) {
      const p = onUpright(ray, 0.2);
      coil = p ? { at: [...rig.coilHome], off: [rig.coilHome[0] - p.x, rig.coilHome[1] - p.y], moved: false } : null;
    },
    onDrag(ray) {
      const p = onUpright(ray, 0.2);
      if (!coil || !p) return;
      coil.moved = true;
      coil.at = [Math.max(-1.05, Math.min(0.2, p.x + coil.off[0])), Math.max(rig.coilHome[1], Math.min(1.35, p.y + coil.off[1])), 0.14];
    },
    onRelease() {
      if (coil?.moved && coil.at[1] > rig.string.y - 0.1) swap();
      coil = null;
    },
    onTap: swap,
  });
  hands.add({ object: rig.grips.fork, onRelease: (meant) => meant && strike() });
  const dial = hands.add({
    object: rig.grips.dial,
    onGrab(ray) {
      turner?.grab(ray);
    },
    onDrag(ray) {
      if (!turner) return;
      // clockwise is faster, one octave for each whole turn
      turned -= turner.drag(ray) / (2 * Math.PI);
      turned = Math.max(-0.05, Math.min(Math.log2(BENCH.fastest / BENCH.slowest), turned));
      flash(BENCH.slowest * 2 ** turned, 0.012);
    },
    onRelease() {
      if (model.strobe) turned = Math.log2(model.strobe / BENCH.slowest);
    },
  });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      along.set(1, 0, 0).transformDirection(rig.root.matrixWorld);
      facing.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
      upward.set(0, 1, 0);
      world(rig.string.x, rig.string.y - 0.05, 0.1, lineFrom);
      world(rig.dial.x, rig.dial.y, rig.dial.z + 0.02, dialAt);
      turner = new Turner(dialAt, facing, upward);
      hands.start();
    },
    update(dt) {
      t += dt;
      sinceFork += dt;
      saidFor = Math.max(0, saidFor - dt);
      amp *= Math.exp(-dt / RING);
      forkAmp *= Math.exp(-dt / FORK_RING);
      if (amp < 0.02) amp = 0;
      if (forkAmp < 0.02) forkAmp = 0;
      const f = model.frequency;
      const df = f - BENCH.fork;
      stringVoice?.set(amp * 0.3, f);
      forkVoice?.set(forkAmp * 0.3);
      // the two together: loud when they are in step, faint when they are not
      const loud = Math.sqrt(amp * amp + forkAmp * forkAmp + 2 * amp * forkAmp * Math.cos(2 * Math.PI * df * sinceFork)) / 2;
      const swings = amp > FAINT;
      held = swings && model.still ? held + dt : 0;
      if (held > HOLD && !model.frozen) {
        model.frozen = true;
        ctx.sound(model.solved ? 'right' : 'ping');
        say(`One string, standing still: ${hz(f)} flashes for ${hz(f)} swings. It moves in one loop, a node at each bridge and an antinode in the middle.`);
      }
      const both = amp > FAINT && forkAmp > FAINT;
      tuned = both && model.inTune ? tuned + dt : 0;
      if (tuned > HOLD && !model.matched) {
        model.matched = true;
        ctx.sound(model.solved ? 'right' : 'ping');
        say(`The beats have all but stopped: the string (${hz(f)}) and the fork (320 Hz) sound the same note.`);
      }
      const flashes: number[] = [];
      if (swings && model.strobe) for (let k = 0; k < SEEN; k++) flashes.push(atFlash(t, model.strobe, f, k));
      rig.setParts(model.length / 1000, -turned * 2 * Math.PI, model.which === 'thin' ? 'thick' : 'thin', coil?.moved ? coil.at : rig.coilHome);
      for (let k = 0; k < BENCH.discs; k++) rig.setDisc(k, disc?.moved && disc.k === k ? disc.at : k < model.discs ? rig.onHanger(k) : rig.waiting(k));
      rig.set({ which: model.which, length: model.length / 1000, pull, at, swing: amp * SWING, flashes, loud });
      rig.meter({ string: amp > 0 ? f : null, fork: forkAmp > 0, beats: both && Math.abs(df) <= COUNTED ? model.beats : null, strobe: model.strobe });
      pointAtDial();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (saidFor > 0 && said) return said;
      if (model.solved) return 'Tighter, thinner and shorter all make the note higher.';
      if (!model.heard.length) return 'Pluck the string: pull it up and let go.';
      const miss = (['tension', 'thickness', 'length'] as const).find((x) => !model.found.has(x));
      if (miss) {
        const last = model.heard[model.heard.length - 1];
        if (miss === 'tension') return last.discs === model.discs ? 'Hang one more disc on the hanger, change nothing else, and pluck again.' : 'Now pluck it again. Is the note higher or lower?';
        if (miss === 'thickness') return last.which === model.which ? 'Lay the other string on, change nothing else, and pluck again.' : 'Now pluck this string. Is the note higher or lower?';
        return last.length === model.length ? 'Slide the bridge to make the sounding part shorter, change nothing else, and pluck again.' : 'Now pluck it again. Is the note higher or lower?';
      }
      if (!model.frozen) {
        if (!model.strobe) return 'The string moves too fast to follow. Turn the yellow knob to switch on the strobe lamp, and look at the string in its flashes.';
        if (amp <= FAINT) return 'The string has gone quiet. Pluck it again and look at it in the flashes.';
        const ratio = model.frequency / model.strobe;
        if (Math.abs(ratio - 0.5) < 0.01) return 'You see the string in two places: the lamp flashes twice for each swing. Slow the flashes down.';
        if (Math.abs(ratio - 2) < 0.03 || Math.abs(ratio - 3) < 0.04) return `It stands still, but it swings ${Math.round(ratio)} times between flashes. Find the fastest flashes that still show one string.`;
        return `Turn the strobe's knob until you see just one string, standing still. Its flashes then keep step with the string's ${hz(model.frequency)}.`;
      }
      const df = model.beats;
      if (amp <= FAINT || forkAmp <= FAINT) return `Last, match the fork. Set the string near to 320 Hz, then strike the fork and pluck the string so that both sound together. The string is at ${hz(model.frequency)}.`;
      if (df > COUNTED) return `The two notes are far apart. The string is ${model.frequency < BENCH.fork ? 'too low: make it tighter or shorter' : 'too high: make it longer or less tight'}.`;
      return `You hear beats: the sound swells and fades ${df.toFixed(1)} times each second. Slide the bridge until the beats stop.`;
    },
    readout(): SimReadout[] {
      const n = (['tension', 'thickness', 'length'] as const).filter((x) => model.found.has(x));
      return [
        { label: 'The string', value: `${model.which === 'thin' ? 'Thin' : 'Thick'}, ${(model.length / 10).toFixed(1)} cm between the bridges, pulled by ${model.tension} N` },
        { label: 'Its note', value: `${hz(noteOf(model.setting))}, the fork is 320 Hz` },
        {
          label: 'Found',
          value: `${n.length ? `The note changes with ${n.join(', ')}` : 'Nothing yet that changes the note'}. ${model.frozen ? 'Seen standing still.' : 'Not seen standing still.'} ${model.matched ? 'Fork matched.' : 'Fork not matched.'}`,
          tone: model.solved ? ('ok' as const) : undefined,
        },
      ];
    },
    controls(): SimControl[] {
      const step = (by: number) => () => {
        const now = Math.round(model.length / 1000 / BENCH.step) * BENCH.step;
        model.slideTo(now + by);
      };
      const strobe = (by: number) => () => {
        used(dial);
        const next = (model.strobe || BENCH.slowest * 2 ** (1 - BENCH.strobeStep)) * 2 ** by;
        flash(next, 0.062);
        turned = model.strobe ? Math.log2(model.strobe / BENCH.slowest) : 0;
      };
      return [
        { id: 'pluck', label: 'Pluck the string', run: () => (used(string), pluck()) },
        { id: 'disc-on', label: 'Hang a disc on', disabled: model.discs >= BENCH.discs, run: () => (used(spares), hang(model.discs + 1)) },
        { id: 'disc-off', label: 'Take a disc off', disabled: model.discs <= 1, run: () => hang(model.discs - 1) },
        { id: 'swap', label: model.which === 'thin' ? 'Use the thick string' : 'Use the thin string', run: swap },
        { id: 'shorter', label: 'Shorter', disabled: model.length <= BENCH.shortest * 1000, run: step(-BENCH.step) },
        { id: 'longer', label: 'Longer', disabled: model.length >= BENCH.longest * 1000, run: step(BENCH.step) },
        { id: 'flash-slow', label: 'Slower flashes', disabled: !model.strobe, run: strobe(-BENCH.strobeStep) },
        { id: 'flash-fast', label: 'Faster flashes', disabled: model.strobe >= BENCH.fastest, run: strobe(BENCH.strobeStep) },
        { id: 'fork', label: 'Strike the fork', run: strike },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const x0 = rig.string.x;
      const l = model.length / 1000;
      if (model.still && amp > FAINT) {
        const y = rig.string.y + 0.05;
        out.push({ id: 'node-1', position: world(x0, y, 0, tags[0]), text: 'node' }, { id: 'antinode', position: world(x0 + l / 2, y + 0.01, 0, tags[1]), text: 'antinode' }, { id: 'node-2', position: world(x0 + l, y, 0, tags[2]), text: 'node' });
      } else out.push({ id: 'length', position: world(x0 + l, rig.string.y + 0.035, 0, tags[3]), text: `${(model.length / 10).toFixed(1)} cm` });
      out.push({ id: 'pull', position: world(rig.onHanger(0)[0] + 0.02, rig.string.y + 0.05, 0.02, tags[4]), text: `${model.tension} N` });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      stringVoice?.stop();
      forkVoice?.stop();
      stringVoice = forkVoice = null;
      rig.setParts(BENCH.longest, 0, 'thick', rig.coilHome);
      for (let k = 0; k < BENCH.discs; k++) rig.setDisc(k, k ? rig.waiting(k) : rig.onHanger(0));
      rig.set({ which: 'thin', length: BENCH.longest, pull: 0, at: 0.5, swing: 0, flashes: [], loud: 0 });
      rig.meter({ string: null, fork: false, beats: null, strobe: 0 });
    },
  };
}
