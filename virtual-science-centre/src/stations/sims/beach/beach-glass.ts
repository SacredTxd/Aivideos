// The singing glass station: the student taps a glass and hears its note, looks for that frequency with a loudspeaker, damps
// the glass with a cloth, and turns the sound up until it breaks. Two sliders beside the bench set the sound.
import { h } from '../../../ui/dom';
import { type GlassRig, paintGraph, PLACE } from '../../../world/exhibits/beach/beach-glass';
import { fittedShot } from '../../arrows';
import type { SimContext, SimControl, StationSim } from '../types';
import { curveOf, FREQ, GlassModel, LIMIT, LOUD, naturalOf } from './beach-glass.model';
import './beach-glass.css';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as GlassRig;
  const m = new GlassModel();
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.8);
  let time = 0;
  let running = false;
  let told = 0;
  /** seconds of the ring of a tap that are left */
  let ring = 0;
  let sound: ReturnType<SimContext['voice']> | null = null;
  let note: ReturnType<SimContext['voice']> | null = null;
  /** the crash of the breaking glass: a hiss that dies away */
  let crash = 0;
  let noise: ReturnType<SimContext['voice']> | null = null;

  const slide = (name: string, min: number, max: number, step: number, label: string, test: string, set: (v: number) => void) => {
    const text = h('span', {}, name);
    const input = h('input', { attrs: { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label, 'data-test': test } });
    input.addEventListener('input', () => {
      if (!m.broken) set(Number(input.value));
      show();
    });
    return { row: h('label', { class: 'sgl-row' }, text, input), text, input };
  };
  const freq = slide('', FREQ.min, FREQ.max, FREQ.step, 'Frequency of the loudspeaker', 'glass-frequency', (v) => m.setF(v));
  const loud = slide('', LOUD.min, LOUD.max, LOUD.step, 'Loudness', 'glass-loudness', (v) => m.setLoud(v));
  const panel = h('div', { class: 'sgl' }, freq.row, loud.row);
  function show(): void {
    freq.text.textContent = `${m.s.f} Hz`;
    loud.text.textContent = `${m.s.loud} dB`;
    freq.input.value = String(m.s.f);
    loud.input.value = String(m.s.loud);
    freq.input.disabled = loud.input.disabled = m.broken;
  }
  const tap = (): void => {
    if (m.broken) return;
    m.tap();
    m.on = false;
    ring = 1.6;
    note ??= ctx.voice('sine', naturalOf(m.s));
  };

  const task = (): string => {
    if (m.solved) return m.broken ? 'It broke. The sound had the glass’s own frequency, and it was loud enough.' : 'A cloth damps the glass, and water lowers its note. Try both together.';
    if (m.broken) return 'It broke. Take a new glass.';
    if (!m.tapped) return 'Tap the glass and listen to its note.';
    if (!m.found) return 'Now move the frequency of the loudspeaker slowly. Where does the rim shake the most?';
    if (!m.damped) return 'Found it: 520 Hz, the note of the glass itself. Hang the cloth on the rim and look again.';
    return m.s.cloth ? 'With the cloth the peak is much lower. Take the cloth off, stay at the peak and turn the loudness up.' : 'Stay at 520 Hz and turn the loudness up until it breaks.';
  };
  const pose = (): void => {
    const shake = m.amp / LIMIT;
    rig.pose({ glasses: [{ x: PLACE.one, shake: shake + (ring > 0 ? 0.3 * (ring / 1.6) ** 2 : 0), broken: m.broken, water: m.s.water, cloth: m.s.cloth }], time, cone: m.on ? (m.s.loud - 70) / 35 : 0 });
    rig.draw(paintGraph({ marks: m.marks, f: m.s.f, amp: m.on ? m.amp : null, shake: m.broken ? 0 : shake, time, loud: m.s.loud }));
  };

  return {
    get shot() {
      return fitted.get();
    },
    panel,
    start() {
      running = true;
      rig.setLive(true);
      show();
      pose();
    },
    update(dt) {
      time += dt;
      if (m.step(dt)) {
        rig.smash(PLACE.one, m.s.water);
        ctx.sound('ping');
        crash = 0.5;
        noise ??= ctx.voice('noise', 7000);
        show();
      }
      const now = Number(m.found) + Number(m.damped) + Number(m.shattered);
      if (now > told) ctx.sound(m.solved ? 'right' : 'ping');
      told = now;
      ring = Math.max(0, ring - dt);
      note?.set(0.14 * (ring / 1.6) ** 2, naturalOf(m.s));
      if (m.on) sound ??= ctx.voice('sine', m.s.f);
      sound?.set(m.on ? 0.012 * 10 ** ((m.s.loud - 90) / 40) : 0, m.s.f);
      crash = Math.max(0, crash - dt);
      noise?.set(0.5 * (crash / 0.5) ** 3, 7000);
      rig.step(dt);
      pose();
    },
    get solved() {
      return m.solved;
    },
    hint: () => 'Move the two sliders. The yellow ball on the screen is the glass now.',
    readout: () => [
      { label: 'The rim shakes', value: m.broken ? 'broken' : `${m.amp.toFixed(2)} mm to each side` },
      { label: 'Your task', value: task(), tone: m.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls(): SimControl[] {
      if (m.broken)
        return [
          {
            id: 'new',
            label: 'Take a new glass',
            icon: 'none',
            main: true,
            run: () => {
              m.renew();
              rig.sweep();
              show();
            },
          },
        ];
      return [
        { id: 'tap', label: 'Tap the glass', icon: 'none', main: !m.tapped, run: tap },
        { id: 'cloth', label: m.s.cloth ? 'Take the cloth off' : 'Cloth on the rim', icon: 'none', main: m.found && !m.damped && !m.s.cloth, run: () => (m.s.cloth = !m.s.cloth) },
        { id: 'water', label: m.s.water ? 'Pour the water out' : 'Pour water in', icon: 'none', run: () => (m.s.water = !m.s.water) },
        { id: 'quiet', label: m.on ? 'Sound off' : 'Sound on', icon: 'none', run: () => (m.on = !m.on) },
      ];
    },
    labels: () => (running && !m.broken ? [{ id: 'glass', position: rig.above(PLACE.one), text: ring > 0 ? `${naturalOf(m.s)} Hz` : { free: 'The glass', cloth: 'With the cloth', water: 'With water', both: 'Water and cloth' }[curveOf(m.s)] }] : []),
    stop() {
      running = false;
      sound?.stop();
      note?.stop();
      noise?.stop();
      rig.setLive(false);
      rig.sweep();
      rig.pose({ glasses: [{ x: PLACE.one, shake: 0, broken: false, water: false, cloth: false }], time: 0, cone: 0 });
    },
  };
}
