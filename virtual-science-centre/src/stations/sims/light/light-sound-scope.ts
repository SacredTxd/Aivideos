// Sound scope station: the student plucks the sonometer's string by pulling it up and letting go (a bigger
// pull gives a louder note and a taller trace), slides the bridge to change the vibrating length (a shorter
// string gives a higher note and more waves on the screen), slides the oscilloscope's marker to the end of
// one complete wave and presses the brass button to note the period. The note is heard as well as seen:
// voice() plays a tone at the string's frequency that dies away with the trace. Then a dashed mystery trace
// is to be matched, by the right length and the right size of pull.
// The model (light-sound-scope.model.ts) holds the working.
import * as THREE from 'three';
import type { ScopeLook, ScopeRig } from '../../../world/exhibits/light/light-sound-scope';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { MYSTERY, SCOPE, STRING, ScopeModel, heightOf, lengthFor, loudnessOf, working, type Loudness, type Plucked } from './light-sound-scope.model';

const NAMES: Record<Loudness, string> = { soft: 'a soft note', middle: 'a note of middle loudness', loud: 'a loud note' };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ScopeRig;
  const model = new ScopeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.8);
  const S = rig.string;
  const inv = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tags = { length: new THREE.Vector3(), pull: new THREE.Vector3() };
  let running = false;
  let voice: ReturnType<SimContext['voice']> | null = null;
  /** where along the vibrating length the hand holds the string, from 0 to 1 */
  let at = 0.5;
  let drawn = '';
  let board = '';
  /** a line that answers the last thing the student did, and how long it stays */
  let said = '';
  let saidFor = 0;

  const say = (text: string): void => {
    said = text;
    saidFor = 9;
  };
  /** a button has done a handle's job: its glowing ring is no longer needed */
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  const hush = (): void => {
    voice?.stop();
    voice = null;
  };

  /** the pointer's place on an upright plane that faces the visitor, z from the exhibit's middle, in the exhibit's own space */
  const onUpright = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
    point.set(0, 0, z).applyMatrix4(rig.root.matrixWorld);
    return onPlane(ray, point, normal, hit)?.applyMatrix4(inv) ?? null;
  };

  /** what a pluck did: start the sound, and say what it shows */
  const plucked = (how: Plucked): void => {
    if (how === 'none' || !model.note) return;
    hush();
    voice = ctx.voice('triangle', model.note.frequency);
    const high = heightOf(model.note.pull).toFixed(1);
    if (model.compare && model.found) {
      const c = model.compare;
      if (c === 'matched') {
        ctx.sound('right');
        said = '';
      } else if (c === 'higher') say('Your trace has more waves across the screen than the dashed one: your note is higher. A longer string gives a lower note.');
      else if (c === 'lower') say('Your trace has fewer waves across the screen than the dashed one: your note is lower. A shorter string gives a higher note.');
      else if (c === 'softer') say('The waves line up: the pitch is right. But your trace is not as tall as the dashed one: pluck harder.');
      else say('The waves line up: the pitch is right. But your trace is taller than the dashed one: pluck more gently.');
      return;
    }
    say(`You pulled ${model.note.pull.toFixed(0)} cm: ${NAMES[how]}, and a trace ${high} divisions high. It dies away as the string's vibration gets smaller.`);
  };
  const pluck = (pull: number): void => plucked(model.pluck(pull));
  const slide = (length: number): void => {
    const before = model.length;
    model.slide(length);
    if (model.length === before) return;
    hush();
    said = '';
    ctx.sound('tick');
  };
  const read = (): void => {
    const got = model.read();
    ctx.sound(got === 'right' ? 'ping' : 'click');
    if (got === 'right') {
      const r = model.readings[model.readings.length - 1];
      say(`Noted: one complete wave takes ${r.period.toFixed(1)} ms, so ${working(r)}.`);
    } else if (got === 'no-trace') say('There is no trace to measure. Pluck the string first.');
    else if (got === 'again') say('This length is already in the table. Slide the bridge to change the length, pluck the string and measure again.');
    else if (got === 'half') say('That is half a wave: one crest. A complete wave is a crest and a trough. Slide the marker on to where the trace next crosses the middle line on its way up.');
    else if (got === 'two') say('That is two complete waves. Bring the marker back to the end of the first one.');
    else say(`One complete wave ends where the trace next crosses the middle line on its way up. The marker is ${got === 'short' ? 'short of' : 'past'} that point.`);
  };

  let grab = 0;
  const stringHandle = hands.add({
    object: rig.grips.string,
    hint: true,
    onGrab(ray) {
      const p = onUpright(ray, S.z);
      if (!p) return;
      at = Math.max(0.15, Math.min(0.85, (p.x - S.x) / model.length));
      grab = p.y;
    },
    onDrag(ray) {
      const p = onUpright(ray, S.z);
      if (!p) return;
      // the string is pulled up from where it was taken hold of: touching it stops any note
      const pull = Math.max(0, (p.y - grab) * 100);
      if (pull >= STRING.least) hush();
      model.hold(pull);
    },
    onRelease() {
      plucked(model.release());
    },
    // a tap is a light pluck
    onTap() {
      pluck(STRING.soft);
    },
  });
  const bridgeHandle = hands.add({
    object: rig.grips.bridge,
    hint: true,
    onGrab(ray) {
      const p = onUpright(ray, S.z);
      grab = p ? p.x - (S.x + model.length) : 0;
    },
    onDrag(ray) {
      const p = onUpright(ray, S.z);
      if (p) slide(p.x - grab - S.x);
    },
  });
  const markerHandle = hands.add({
    object: rig.grips.marker,
    hint: true,
    onGrab(ray) {
      const p = onUpright(ray, rig.screen.z);
      grab = p ? p.x - (rig.screen.left + model.marker * rig.screen.division) : 0;
    },
    onDrag(ray) {
      const p = onUpright(ray, rig.screen.z);
      if (p) model.mark((p.x - grab - rig.screen.left) / rig.screen.division);
    },
  });
  const keyHandle = hands.add({ object: rig.grips.key, hint: true, onTap: read });

  const look = (): ScopeLook => {
    const note = model.note;
    const level = model.level;
    // the string swings far too fast to follow: it is shown slowed down, between the outline it really sweeps
    const slow = note ? 5 + note.frequency / 70 : 0;
    return {
      length: model.length,
      pull: model.pull,
      at,
      swing: note && !ctx.reducedMotion ? note.pull * level * Math.cos(2 * Math.PI * slow * note.age) : 0,
      reach: note ? note.pull * level : 0,
      marker: model.marker,
      live: note ? { frequency: note.frequency, height: heightOf(note.pull) * level } : null,
      held: note ? { frequency: note.frequency, height: heightOf(note.pull) } : null,
      mystery: model.found ? { frequency: MYSTERY.frequency, height: heightOf(MYSTERY.pull) } : null,
    };
  };

  const progress = (): string => {
    const parts = [model.compared ? 'Loud and soft compared' : model.soft ? 'Soft note heard, now a loud one' : model.loud ? 'Loud note heard, now a soft one' : 'Loud and soft not compared yet'];
    parts.push(`${Math.min(2, model.readings.length)} of 2 frequencies found`);
    if (model.found) parts.push(model.matched ? 'mystery note matched' : 'mystery note not matched yet');
    return parts.join(', ');
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      normal.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
      drawn = '';
      board = '';
      hands.start();
    },
    update(dt) {
      const sounding = model.level > 0;
      model.step(dt);
      if (voice) {
        // the note is heard at the string's frequency, and fades with the vibration
        const level = model.level;
        if (level > 0 && model.note) voice.set((0.06 + 0.3 * (model.note.pull / STRING.maxPull)) * level);
        else hush();
      }
      saidFor = Math.max(0, saidFor - dt);
      const now = `${model.length},${model.pull.toFixed(2)},${at.toFixed(2)},${model.marker},${model.note ? model.note.pull : ''},${model.found}`;
      if (sounding || now !== drawn) {
        drawn = now;
        rig.set(look());
      }
      const print = `${model.marker},${model.readings.length},${model.found},${model.matched}`;
      if (print !== board) {
        board = print;
        rig.draw({ marker: model.marker, readings: model.readings, mystery: model.found, matched: model.matched });
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'A bigger pull gave a larger amplitude: a louder note and a taller trace. A shorter string gave a higher frequency: a higher pitch and more waves on the screen.';
      if (saidFor > 0 && said) return said;
      if (!model.soft && !model.loud) return 'Take hold of the string, pull it up and let go. Listen to the note and watch the oscilloscope. Try a small pull, then a big one.';
      if (!model.compared) return `Now pluck ${model.soft ? 'hard: pull the string up 8 cm or more' : 'softly: pull the string up 4 cm or less'}. Compare the two traces: what changes, and what stays the same?`;
      if (model.readings.length === 0) return 'The louder note has the taller trace, but its waves are just as wide. Now measure a note: pluck, slide the marker to the end of the first complete wave, and press the brass button.';
      if (!model.found) return 'Slide the bridge to make the string shorter, pluck it and listen: the note is higher. Measure its period on the screen as well.';
      return `A dashed mystery trace is on the screen. Read its period, work out its frequency, and use your readings to find the length that gives it. Then pluck to match its height too.`;
    },
    readout(): SimReadout[] {
      const note = model.note;
      const string = model.pull >= STRING.least ? `held up ${model.pull.toFixed(0)} cm` : note ? `plucked from ${note.pull.toFixed(0)} cm: ${NAMES[loudnessOf(note.pull)]}` : 'not plucked yet';
      return [
        { label: 'String', value: `${model.length.toFixed(2)} m between the bridges, ${string}` },
        { label: 'Oscilloscope', value: `Marker at ${model.marker.toFixed(1)} divisions: ${model.markerMs.toFixed(1)} ms from the start of the sweep` },
        model.solved ? { label: 'Found', value: `All three done. The mystery note is ${MYSTERY.frequency} Hz, from ${lengthFor(MYSTERY.frequency).toFixed(2)} m of string`, tone: 'ok' as const } : { label: 'Found', value: progress() },
      ];
    },
    controls(): SimControl[] {
      const pull = (cm: number) => () => (used(stringHandle), pluck(cm));
      const move = (by: number) => () => (used(bridgeHandle), slide(model.length + by));
      const mark = (by: number) => () => (used(markerHandle), model.mark(model.marker + by));
      return [
        { id: 'soft', label: 'Soft pluck', run: pull(STRING.soft) },
        { id: 'middle', label: 'Medium pluck', run: pull(STRING.middle) },
        { id: 'loud', label: 'Hard pluck', run: pull(STRING.loud) },
        { id: 'shorter', label: 'String shorter', disabled: model.length <= STRING.shortest, run: move(-STRING.button) },
        { id: 'longer', label: 'String longer', disabled: model.length >= STRING.longest, run: move(STRING.button) },
        { id: 'left', label: 'Marker left', disabled: model.marker <= SCOPE.first, run: mark(-SCOPE.button) },
        { id: 'right', label: 'Marker right', disabled: model.marker >= SCOPE.last, run: mark(SCOPE.button) },
        { id: 'note', label: 'Note the period', run: () => (used(keyHandle), read()) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const world = rig.root.matrixWorld;
      const out: SimLabel[] = [{ id: 'length', position: tags.length.set(S.x + model.length / 2, S.y - 0.24, S.z + 0.13).applyMatrix4(world), text: `${model.length.toFixed(2)} m`, sub: 'vibrating length' }];
      if (model.pull >= STRING.least) out.push({ id: 'pull', position: tags.pull.set(S.x + at * model.length, S.y + model.pull / 100 + 0.09, S.z).applyMatrix4(world), text: `${model.pull.toFixed(0)} cm`, sub: 'pull' });
      return out;
    },
    stop() {
      running = false;
      hush();
      hands.dispose();
      rig.set({ length: STRING.length, pull: 0, at: 0.5, swing: 0, reach: 0, marker: SCOPE.start, live: null, held: null, mystery: null });
      rig.draw({ marker: SCOPE.start, readings: [], mystery: false, matched: false });
    },
  };
}
