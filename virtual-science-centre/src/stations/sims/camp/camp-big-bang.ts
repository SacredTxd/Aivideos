// The big bang station. The student pulls the elastic sheet wider and sees every galaxy recede from every other,
// chooses another galaxy to look from, pushes the sheet back together to the beginning, and then tunes the old radio
// to the glow that is left over and swings its horn about the sky. Everything is handled on the exhibit and the
// buttons do the same. The model (camp-big-bang.model.ts) works the numbers.
import * as THREE from 'three';
import { smooth } from '../../../core/math';
import { figures, Follow } from '../../../world/camp/glow';
import { HALF, type BigBangRig } from '../../../world/exhibits/camp/camp-big-bang';
import { localView } from '../../../world/fair/views';
import { alongLine, Hands, onPlane, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { between, BigBangModel, colourName, END, GALAXIES, glow, NAMED, placeOf, PEAK, speed, START, SWEEP, temperatureOf, TODAY, wavelength, type Named } from './camp-big-bang.model';

/** turns of the knob from one end of the dial to the other */
const KNOB_TURNS = 2;
const LIGHT: Record<string, number> = { violet: 0x7a3cff, blue: 0x2f6bff, green: 0x35d15a, yellow: 0xffe04a, orange: 0xff9a2e, red: 0xff3b24 };

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BigBangRig;
  const model = new BigBangModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const follow = new Follow(ctx.camera, ctx.shot, 1.55);
  rig.root.updateWorldMatrix(true, false);
  const inverse = rig.root.matrixWorld.clone().invert();
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const dir = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).transformDirection(rig.root.matrixWorld);
  const radio = localView(rig.root, { position: [rig.knob.x + 0.12, 1.4, 2.35], target: [rig.knob.x - 0.1, 1.12, 0.42], fov: 38 });

  let running = false;
  let auto: 'sheet' | 'tune' | 'horn' | null = null;
  /** 0 to 1: how far the arrows have grown */
  let arrows = 0;
  /** seconds since the last step was done */
  let since = 0;
  let step = model.step;
  let home = false;
  let hiss: ReturnType<SimContext['voice']> | null = null;
  const tint = new THREE.Color();

  const pull = (a: number) => model.stretch(a);

  /* ---- the hands ---- */
  let off = 0;
  const middle = toWorld(rig.middle);
  const right = dir(1, 0, 0);
  hands.add({
    object: rig.grips.pull,
    hint: true,
    enabled: () => auto === null && (model.step === 'stretch' || model.step === 'back'),
    onGrab: (ray) => (off = alongLine(ray, middle, right) - model.a * HALF.x),
    onDrag: (ray) => pull((alongLine(ray, middle, right) - off) / HALF.x),
  });
  const hit = new THREE.Vector3();
  hands.add({
    object: rig.grips.sheet,
    enabled: () => auto === null && model.step === 'home',
    onGrab(ray) {
      const p = onPlane(ray, middle, dir(0, 0, 1), hit)?.applyMatrix4(inverse);
      if (!p) return;
      let best = 0;
      let d = Infinity;
      GALAXIES.forEach((_, i) => {
        const far = rig.galaxy(i, model.a).distanceTo(p);
        if (far < d && i !== model.home) [best, d] = [i, far];
      });
      if (d < 0.12) look(best);
    },
  });
  const look = (galaxy: number) => {
    if (!model.lookFrom(galaxy)) return;
    arrows = 0;
    home = true;
  };
  const knob = new Turner(toWorld(rig.knob), dir(0, 0, 1), right);
  hands.add({
    object: rig.grips.knob,
    hint: true,
    enabled: () => auto === null && model.step === 'tune',
    onGrab: (ray) => knob.grab(ray),
    onDrag: (ray) => model.tune(model.dial - knob.drag(ray) / (Math.PI * 2 * KNOB_TURNS)),
    onRelease: () => model.lock(),
  });
  let last = 0;
  const across = (ray: THREE.Ray): number => alongLine(ray, toWorld(rig.horn), right);
  hands.add({
    object: rig.grips.horn,
    hint: true,
    enabled: () => auto === null && model.step === 'horn',
    onGrab: (ray) => (last = across(ray)),
    onDrag(ray) {
      const x = across(ray);
      model.swing(((x - last) / 0.14) * 57.3);
      last = x;
    },
  });

  const million = (d: number): string => `${Math.round(d)} million light years`;
  /** rounded to hundreds: the Hubble constant is not known better than that */
  const kms = (d: number): string => `${figures(Math.round(speed(d) / 100) * 100)}\u00a0km/s`;
  const named = Object.keys(NAMED).map(Number) as Named[];
  const billion = (y: number): string => `${y.toFixed(y < 0.95 ? 2 : 1)} billion years`;

  return {
    get shot() {
      return follow.shot;
    },
    start() {
      running = true;
      hiss = ctx.voice('noise', 900);
      hands.start();
    },
    update(dt) {
      since += dt;
      if (auto === 'sheet') {
        const back = model.step === 'back';
        pull(model.a + (back ? -1 : 1) * dt * (back ? 0.3 : 0.16));
      } else if (auto === 'tune') {
        const to = placeOf(PEAK);
        model.tune(model.dial + Math.sign(to - model.dial) * Math.min(Math.abs(to - model.dial), dt * 0.2));
        if (Math.abs(to - model.dial) < 1e-6) model.lock();
      } else if (auto === 'horn') model.swing(model.horn > -90 && model.swept < 90 ? -dt * 60 : dt * 60);
      if (model.step !== step) {
        ctx.sound(model.step === 'back' ? 'ping' : model.solved ? 'right' : 'find');
        step = model.step;
        since = 0;
        auto = null;
      }

      // after the sheet is stretched, each galaxy shows how fast it recedes; when it is pushed back the arrows go
      const show = model.step === 'home' || (model.step === 'back' && model.a > 0.985);
      arrows += ((show ? 1 : 0) - arrows) * (1 - Math.exp(-dt * (show ? 2.5 : 9)));
      const colour = colourName(wavelength(model.a));
      const wave = model.step === 'stretch' || model.step === 'home';
      rig.setSheet({ a: model.a, home: model.home, arrows, light: wave ? tint.setHex(LIGHT[colour]) : null });

      const listening = model.step === 'tune' || model.step === 'horn' || model.step === 'done';
      const level = listening ? glow(model.frequency) : 0;
      rig.setRadio(model.dial, level, model.horn);
      hiss?.set(listening ? 0.03 + 0.13 * level : 0, 500 + 900 * level);
      const atRadio = listening && (model.step !== 'tune' || since > 3.2);
      follow.update(atRadio ? radio : ctx.shot, atRadio ? 0.42 : 1.55, dt, ctx.reducedMotion, 3);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      switch (model.step) {
        case 'stretch':
          return model.a <= START + 0.001 ? 'The sheet is a piece of space with galaxies in it. Take the red handle and pull the sheet wider.' : 'The galaxies keep their size, but the space between them grows. Watch the wave of light at the bottom, too.';
        case 'home':
          return 'The arrows show how fast each galaxy recedes from ours, the yellow one. Are we the centre? Tap any other galaxy and look from there.';
        case 'back':
          if (model.a > 0.985) return 'From here, too, all the others recede, and the farthest are the fastest. No galaxy is the centre. Now push the sheet back together.';
          return model.a < 0.2 ? 'Everything was close together, and so hot that the gas glowed.' : 'Time runs backwards: the galaxies come closer and closer.';
        case 'tune':
          return since < 3.2 ? `All distances shrink to almost nothing about ${TODAY.toFixed(1)} billion years ago. That was the beginning. Is anything left of its heat?` : 'The glow of the hot beginning still fills space, stretched into microwaves. Turn the knob and find where it is strongest.';
        case 'horn':
          return `Strongest at ${Math.round(PEAK)} GHz. That is the glow of something at only ${temperatureOf(PEAK).toFixed(1)} K. Where does it come from? Swing the horn round the sky.`;
        default:
          return 'The glow is the same from every direction. It fills all of space, because the hot beginning was everywhere.';
      }
    },
    readout() {
      switch (model.step) {
        case 'stretch':
        case 'back':
          return [
            { label: 'Time since the beginning', value: model.a <= END + 0.001 ? 'Almost zero' : billion(model.age) },
            { label: 'From our galaxy to A, B, C', value: `${named.map((i) => Math.round(between(0, i) * model.a)).join(', ')} million light years` },
            model.step === 'stretch' ? { label: 'Light wave', value: `${Math.round(wavelength(model.a) / 10) * 10} nm, ${colourName(wavelength(model.a))}` } : { label: 'Distances compared with today', value: `${Math.round(model.a * 100)} %` },
          ];
        case 'home':
          return named.map((i) => ({ label: `Galaxy ${NAMED[i]}`, value: `${million(between(model.home, i))}, ${kms(between(model.home, i))}` }));
        default:
          return [
            { label: 'Age of the universe', value: `${TODAY.toFixed(1)} billion years`, tone: 'ok' as const },
            { label: 'Tuned to', value: `${Math.round(model.frequency)} GHz, strength ${Math.round(glow(model.frequency) * 100)} %`, tone: model.step !== 'tune' ? ('ok' as const) : undefined },
            { label: 'Horn swung over', value: model.step === 'tune' ? 'Not yet' : `${Math.round(Math.min(SWEEP, model.swept))}°, strength 100 %`, tone: model.solved ? ('ok' as const) : undefined },
          ];
      }
    },
    controls() {
      const busy = auto !== null || hands.held !== null;
      const s = model.step;
      return [
        { id: 'one', label: s === 'stretch' ? 'Stretch the sheet' : 'Push the sheet back', disabled: busy || (s !== 'stretch' && s !== 'back'), run: () => (auto = 'sheet') },
        { id: 'two', label: 'Look from galaxy B', disabled: busy || s !== 'home', run: () => look(2) },
        { id: 'three', label: 'Tune the radio', disabled: busy || s !== 'tune', run: () => (auto = 'tune') },
        { id: 'four', label: 'Swing the horn', disabled: busy || s !== 'horn', run: () => (auto = 'horn') },
      ];
    },
    labels(): SimLabel[] {
      if (!running || model.step === 'tune' || model.step === 'horn' || model.step === 'done' || model.a < 0.3) return [];
      const at = (i: number) => toWorld(rig.galaxy(i, model.a).add(new THREE.Vector3(0, 0.045, 0)));
      const out: SimLabel[] = named.map((i) => ({ id: NAMED[i], position: at(i), text: NAMED[i] }));
      if (!home) out.push({ id: 'us', position: at(0), text: 'Our galaxy' });
      else if (smooth(0, 1, arrows) > 0.1 && !(model.home in NAMED)) out.push({ id: 'us', position: at(model.home), text: 'You look from here' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      hiss?.stop();
      hiss = null;
      rig.setSheet({ a: START, home: 0, arrows: 0, light: null });
      rig.setRadio(0.14, 0, 0);
    },
  };
}
