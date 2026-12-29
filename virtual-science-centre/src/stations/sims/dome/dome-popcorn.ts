// The popcorn box: the student chooses how large the squares are that are cut from the corners of a card, folds the box and sees
// how much popcorn it holds. There are only a few sheets, so the plot of the earlier boxes has to be used.
import { h } from '../../../ui/dom';
import { type BoxView, type PopcornRig, SCALE } from '../../../world/exhibits/dome/dome-popcorn';
import { fittedShot } from '../../arrows';
import { towards } from '../../bench';
import type { SimContext, SimControl, StationSim } from '../types';
import { ORDERS, PopcornModel, SHEETS, size } from './dome-popcorn.model';
import './dome-popcorn.css';

const cm = (v: number): string => String(Math.round(v * 10) / 10);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PopcornRig;
  const m = new PopcornModel();
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.9);
  let fold = 0;
  let full = 0;
  let running = false;
  let told = true;

  const text = h('span', {});
  const input = h('input', { attrs: { type: 'range', 'aria-label': 'x, in centimetres', 'data-test': 'popcorn-x' } });
  const panel = h('div', { class: 'spc' }, h('label', { class: 'spc-row' }, text, input));
  const show = (): void => {
    const o = m.now;
    Object.assign(input, { min: String(o.min), max: String(o.max), step: String(o.step) });
    input.value = String(m.x);
    text.textContent = `x = ${cm(m.x)} cm`;
  };
  const set = (v: number): void => {
    const was = m.x;
    m.set(v);
    if (m.x !== was) ctx.sound('tick');
    show();
  };
  input.addEventListener('input', () => set(Number(input.value)));

  const view = (): BoxView => ({ order: m.now, x: m.x, fold, full, made: full >= 1 || !m.box ? m.made[m.order] : m.made[m.order].filter((q) => q.x !== m.x), done: m.done[m.order] && (full >= 1 || !m.box) });
  const filled = (): boolean => !!m.box && full >= 1;
  const task = (): string => {
    const o = m.now;
    const n = m.made[m.order].length;
    if (m.box && !filled()) return 'Fold, and fill it up.';
    if (m.done[m.order]) {
      if (o.id === 'square') return 'The most a box from this card can hold is 2000 cm³, with x = 5 cm. On both sides of it the curve goes down.';
      if (o.id === 'long') return 'The most is 3888 cm³, with x = 6 cm. At the top the curve is level: its gradient is 0.';
      return 'The least card is 1200 cm², with a base of 20 cm by 20 cm and walls 10 cm high.';
    }
    if (filled()) {
      const list = m.made[m.order];
      const last = m.box!;
      const before = list.length > 1 ? list[list.length - 2] : null;
      const better = before && (o.card ? last.v > before.v : last.v < before.v);
      return `${o.card ? `It holds ${Math.round(last.v)} cm³.` : `It needs ${Math.round(last.v)} cm² of card.`} ${!before ? 'Can you do better? Change x and try again.' : better ? 'Better than the one before.' : 'Not as good as the one before.'}`;
    }
    if (o.id === 'least') return n ? 'Change x and cut the next box.' : 'Now the other way round. The box must hold 4000 cm³. Which base needs the least card?';
    return n ? 'Move the slider to change x, then fold the next box.' : 'Squares of side x are cut from the corners, and the sides are folded up. Which x makes the box that holds the most?';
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
      rig.pose(view());
    },
    update(dt) {
      const up = m.box ? 1 : 0;
      fold = towards(fold, up, dt / 0.7);
      full = up && fold >= 1 ? towards(full, 1, dt / 1.1) : up ? full : 0;
      if (filled() && !told) {
        told = true;
        ctx.sound(m.x === m.now.best ? 'right' : 'pop');
      }
      rig.pose(view());
    },
    get solved() {
      return m.solved;
    },
    hint: () => 'Move the slider. The plan of the card is on the left of the screen.',
    readout: () => {
      const [w, d, high] = size(m.now, m.x);
      const best = filled() || !m.box ? m.best : null;
      return [
        { label: 'The box', value: `${cm(w)} × ${cm(d)} × ${cm(high)} cm` },
        { label: 'Best so far', value: best ? `${Math.round(best.v)} ${m.now.card ? 'cm³' : 'cm²'} at x = ${cm(best.x)}` : 'none yet' },
        { label: 'Your task', value: task(), tone: m.done[m.order] ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const list: SimControl[] = [
        {
          id: 'make',
          label: `Fold and fill (${m.sheets ? `${m.sheets} of ${SHEETS} sheets` : 'new pack'})`,
          icon: 'none',
          main: !m.done[m.order],
          disabled: !!m.box,
          run: () => {
            if (m.make()) {
              told = false;
              ctx.sound('whoosh');
            }
          },
        },
      ];
      if (m.done[m.order] && filled()) {
        const next = (m.order + 1) % ORDERS.length;
        list.push({
          id: 'next',
          label: ['The square card again', 'Next order: a long card', 'An A-Level order'][next],
          icon: 'none',
          main: true,
          run: () => {
            m.begin(next);
            fold = full = 0;
            show();
          },
        });
      }
      return list;
    },
    labels: () => (running && filled() ? [{ id: 'box', position: rig.above(size(m.now, m.x)[2] * SCALE), text: m.now.card ? `${Math.round(m.box!.v)} cm³` : `${Math.round(m.box!.v)} cm² of card` }] : []),
    stop() {
      running = false;
      rig.setLive(false);
      rig.pose({ order: ORDERS[0], x: ORDERS[0].from, fold: 0, full: 0, made: [], done: false });
    },
  };
}
