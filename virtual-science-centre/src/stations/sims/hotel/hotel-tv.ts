// The television of the lounge. The student presses the remote and sees its infrared lamp flash on a phone's screen,
// drags the strong lens over the lit picture to find the red, green and blue lamps in it, and turns the three knobs of
// the set until the screen is the same colour as the card that hangs on it: then the card can no longer be told apart.
// Buttons and keys do the same. The colours and the rules are in hotel-tv.model.ts.
import * as THREE from 'three';
import { clamp } from '../../../core/math';
import { KNOB, LENS, SCREEN, VIEWS, type TvRig } from '../../../world/exhibits/hotel/hotel-tv';
import { Frames } from '../../../world/exhibits/hotel/kit/frames';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { CARDS, FULL, LAMPS, PICTURE, TvModel, lit, type Lamp, type Mix, type Place } from './hotel-tv.model';

/** where the buttons hold the lens, in metres from the middle of the screen */
const SPOTS: Partial<Record<Place, { x: number; y: number }>> = { sun: { x: -0.422, y: 0.184 }, cloud: { x: 0.16, y: 0.2 }, sand: { x: 0.15, y: -0.375 } };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** "Red and green on, blue off" */
function lampsIn(m: Mix): string {
  const on = lit(m);
  if (!on.length) return 'All three off';
  if (on.length === 3) return 'Red, green and blue on';
  const off = LAMPS.filter((l) => !on.includes(l));
  return `${cap(on.join(' and '))} on, ${off.join(' and ')} off`;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TvRig;
  const model = new TvModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const frames = new Frames(ctx.camera, rig.root, VIEWS, frameNow());
  let running = false;
  /** seconds since the remote was pressed */
  let since = 0;
  let power = 0;
  /** where the lens is over the screen, and where a button sends it; null while it hangs on its hook */
  let lens: { x: number; y: number } | null = null;
  let lensTo: { x: number; y: number } | null = null;
  const grab = { x: 0, y: 0 };
  /** the knobs as they are drawn: they follow the figures */
  const dial: Mix = [0, 0, 0];
  let turning: number | null = null;
  let drop = 0;
  let hung = -1;

  function frameNow(): keyof typeof VIEWS {
    const tall = ctx.camera.aspect < 1;
    if (model.phase === 'off' || (model.phase === 'lens' && since < 1.5)) return 'remote';
    if (model.phase === 'lens') return model.sunSeen && !tall ? 'all' : 'screen';
    return tall ? 'knobs' : 'all';
  }

  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const eye = new THREE.Vector3();
  const local = (world: THREE.Ray) => ray.copy(world).applyMatrix4(inverse);
  /** where the pointer points at the screen, in metres from its middle */
  const onScreen = (world: THREE.Ray) => {
    const p = onPlane(local(world), new THREE.Vector3(SCREEN.x, SCREEN.y, SCREEN.z), new THREE.Vector3(0, 0, 1), new THREE.Vector3());
    return p && { x: p.x - SCREEN.x, y: p.y - SCREEN.y };
  };

  const press = () => {
    if (!model.press()) return;
    since = 0;
    ctx.sound('click');
  };
  hands.add({ object: rig.grips.remote, hint: true, enabled: () => model.phase === 'off', onRelease: (meant) => meant && press() });
  hands.add({
    object: rig.grips.lens,
    hint: true,
    enabled: () => (model.phase === 'lens' && since > 1.4) || model.phase === 'mix',
    onGrab(world) {
      const p = onScreen(world);
      grab.x = grab.y = 0;
      if (p && lens) [grab.x, grab.y] = [lens.x - p.x, lens.y - p.y];
      lensTo = null;
    },
    onDrag(world) {
      const p = onScreen(world);
      if (p) lens = { x: clamp(p.x + grab.x, -SCREEN.w / 2 - 0.3, SCREEN.w / 2 + 0.05), y: clamp(p.y + grab.y, -SCREEN.h / 2 - 0.05, SCREEN.h / 2 + 0.05) };
    },
    onRelease() {
      // let go beside the screen, it goes back to its hook
      if (lens && lens.x < -SCREEN.w / 2 - 0.05) lens = null;
    },
  });
  const turners = KNOB.x.map((x) => ({ at: new THREE.Vector3(x, KNOB.y, KNOB.z + 0.04), turner: null as Turner | null, raw: 0 }));
  LAMPS.forEach((lamp, i) => {
    const t = turners[i];
    hands.add({
      object: rig.grips.knobs[i],
      hint: true,
      enabled: () => model.knobsFree,
      onGrab(world) {
        turning = i;
        t.raw = model.mix[i];
        t.turner = new Turner(t.at, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
        t.turner.grab(local(world));
        if (model.open()) ctx.sound('open');
      },
      onDrag(world) {
        // clockwise turns the lamp up, as on any knob
        t.raw = clamp(t.raw - (t.turner!.drag(local(world)) / (2 * KNOB.sweep)) * FULL, 0, FULL);
        if (model.turn(lamp, t.raw)) ctx.sound('tick');
      },
      onRelease() {
        turning = null;
      },
    });
  });

  const go = (place: Place) => {
    const to = SPOTS[place]!;
    lens ??= { x: -SCREEN.w / 2 - 0.2, y: 0 };
    lensTo = to;
  };
  const step = (lamp: Lamp) => {
    if (model.turn(lamp, model.next(lamp))) ctx.sound('tick');
  };
  // always the same four buttons (the page makes them once), whose words change with the work
  const controls = (): SimControl[] => {
    const early = since < 1.4;
    if (model.phase === 'off' || model.phase === 'lens') {
      const off = model.phase === 'off';
      return [
        { id: 'one', label: off ? 'Press the remote' : 'Lens to the sun', disabled: !off && early, run: off ? press : () => go('sun') },
        { id: 'two', label: 'To the cloud', disabled: early, run: () => go('cloud') },
        { id: 'three', label: 'To the beach', disabled: early, run: () => go('sand') },
        { id: 'four', label: 'Use the knobs', disabled: !model.sunSeen, run: () => void (model.open() && ctx.sound('open')) },
      ];
    }
    const wait = model.solved || model.matches();
    return [
      ...LAMPS.map((l, i) => ({ id: ['one', 'two', 'three'][i], label: `${cap(l)} to ${model.next(l)}`, disabled: wait, run: () => step(l) })),
      { id: 'four', label: 'All to 0', disabled: wait || model.mix.every((v) => v === 0), run: () => LAMPS.forEach((l) => model.turn(l, 0)) },
    ];
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const c = controls()[['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code)];
    if (!c) return;
    if (!c.disabled) c.run();
    e.preventDefault();
  };
  const labelAt = { a: new THREE.Vector3(), b: new THREE.Vector3() };
  const tag = (v: THREE.Vector3, x: number, y: number, z: number) => rig.root.localToWorld(v.set(x, y, z));
  /** the settings of the lamps under the lens, or null while it hangs on its hook */
  const underLens = (): Mix | null => (model.phase === 'lens' ? (model.under ? PICTURE[model.under].mix : null) : lens && Math.abs(lens.x) < SCREEN.w / 2 ? model.mix : null);

  return {
    get shot() {
      return frames.shot;
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inverse.copy(rig.root.matrixWorld).invert();
      rig.begin();
      rig.setPower(0);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      const slow = ctx.reducedMotion;
      if (model.phase !== 'off') {
        since += dt;
        // the lamp of the remote goes on and off much faster than this: slowed down here, so that it can be seen
        rig.setFlash(since < 1.3 && since % 0.5 < 0.28);
        if (since > 0.6) power += (1 - power) * (1 - Math.exp(-dt * 5));
        rig.setPower(power);
      }
      if (lensTo && lens) {
        const k = slow ? 1 : 1 - Math.exp(-dt * 5);
        lens.x += (lensTo.x - lens.x) * k;
        lens.y += (lensTo.y - lens.y) * k;
      }
      eye.copy(ctx.camera.position).applyMatrix4(inverse);
      rig.setLens(lens, eye);
      const seen = model.sunSeen;
      if (model.phase === 'lens') model.lens(lens && since > 1.4 ? rig.placeAt(lens.x, lens.y) : null, dt);
      if (model.sunSeen && !seen) ctx.sound('ping');
      if (model.phase === 'mix' || model.phase === 'done') {
        if (hung < 0) {
          lens = lensTo = null;
          hung = 0;
        }
        if (model.settle(dt, turning !== null)) ctx.sound(model.solved ? 'right' : 'ping');
        const card = Math.min(model.card, CARDS.length - 1);
        if (card !== hung) {
          hung = card;
          drop = 0;
        }
        drop = Math.min(1, drop + dt / (slow ? 0.01 : 0.5));
        rig.setCard(card, drop * drop * (3 - 2 * drop));
        rig.showMix(model.mix);
      }
      for (let i = 0; i < 3; i++) {
        dial[i] = turning === i ? turners[i].raw : dial[i] + (model.mix[i] - dial[i]) * (slow ? 1 : 1 - Math.exp(-dt * 12));
        rig.setKnob(i, dial[i]);
      }
      frames.view = frameNow();
      frames.update(dt, slow);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Four colours, and only three lamps. Yellow needs no blue, and orange is red at 10 with green at 5.';
      if (model.phase === 'off') return 'Press the remote and watch the phone. Its camera looks at the lamp at the front of the remote.';
      if (model.phase === 'lens') {
        if (since < 1.5) return 'Your eye saw nothing, but the phone saw the lamp flash. It gives out infrared.';
        if (model.sunSeen) return 'There is no yellow lamp: only red and green are lit. Look at the beach too, then turn the knobs.';
        return 'Drag the lens over the yellow sun. Which lamps are lit there?';
      }
      const { name } = CARDS[model.card];
      if (model.matches()) return `The ${name} card has vanished into the screen. That is a match.`;
      return `Turn the knobs until the ${name} card cannot be told from the screen.`;
    },
    readout() {
      const u = underLens();
      const under: SimReadout = { label: 'Under the lens', value: u ? lampsIn(u) : 'Nothing yet' };
      if (model.phase === 'off') return [{ label: 'Television', value: 'On standby' }, { label: 'The remote, seen by eye', value: 'No light' }];
      if (model.phase === 'lens') {
        if (since < 1.5) return [{ label: 'The remote, seen by eye', value: 'No light' }, { label: 'Seen by the phone', value: 'A flashing lamp' }];
        return [{ label: 'Colour seen from your seat', value: model.under ? cap(PICTURE[model.under].colour) : '–' }, under];
      }
      const [r, g, b] = model.mix;
      return [
        { label: 'Knobs', value: `Red ${r}, green ${g}, blue ${b}` },
        model.solved ? { label: 'Colour cards', value: `All ${CARDS.length} matched`, tone: 'ok' } : { label: `Colour card ${model.card + 1} of ${CARDS.length}`, value: cap(CARDS[model.card].name) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      if (model.phase === 'off') return [{ id: 'phone', position: tag(labelAt.a, -0.62, 1.03, -0.74), text: 'Phone camera', sub: 'looks at the front of the remote' }];
      if (model.phase === 'lens') {
        if (since < 1.5) return [{ id: 'phone', position: tag(labelAt.a, -0.62, 1.03, -0.74), text: 'Infrared lamp', sub: 'seen by the camera, not by the eye' }];
        const u = underLens();
        if (!lens || !u) return [];
        return [{ id: 'lens', position: tag(labelAt.a, SCREEN.x + lens.x, SCREEN.y + lens.y + LENS.r + 0.03, SCREEN.z + LENS.ahead), text: lampsIn(u) }];
      }
      return [{ id: 'card', position: tag(labelAt.a, 0.13, SCREEN.y + 0.3, SCREEN.z), text: model.matches() ? 'It matches' : `Card: ${CARDS[Math.min(model.card, CARDS.length - 1)].name}` }];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      rig.end();
    },
  };
}
