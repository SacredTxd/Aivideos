// The welcome to a part of the museum: its name across the screen in its own colour, and a tick for having found it.
// The first time a student comes to a part the tick is drawn in front of them and its place in the row of parts
// lights up; when they come back, the tick is already there and the welcome is shorter.
import type { Arrival } from '../app/game';
import './arrival.css';
import { fill, h } from './dom';
import { partOf, tintOf } from './places';

/** seconds on screen: the first time, and on coming back */
const FIRST = 5;
const AGAIN = 2.8;

const NS = 'http://www.w3.org/2000/svg';
function shape(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** A gold medal with a tick in it. The rays and the tick are single strokes, so they can be drawn along their length. */
function medal(): SVGElement {
  const svg = shape('svg', { viewBox: '0 0 120 120', class: 'arr-medal', 'aria-hidden': 'true' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    svg.append(shape('line', { class: 'arr-ray', x1: 60 + c * 41, y1: 60 + s * 41, x2: 60 + c * (i % 2 ? 50 : 57), y2: 60 + s * (i % 2 ? 50 : 57), pathLength: 1 }));
  }
  svg.append(shape('circle', { class: 'arr-disc', cx: 60, cy: 60, r: 34 }), shape('circle', { class: 'arr-rim', cx: 60, cy: 60, r: 28 }), shape('path', { class: 'arr-tick', d: 'M45 61.5l10.5 10.5L76 49', pathLength: 1 }));
  return svg;
}

/** The name in letters that can move one by one, kept whole for a screen reader and never broken inside a word. */
function lettered(name: string): HTMLElement {
  let i = 0;
  const words = name.split(' ').map((w) => {
    const word = h('span', { class: 'arr-word' });
    for (const letter of w) {
      const el = h('span', { class: 'arr-letter', text: letter });
      el.style.setProperty('--i', String(i++));
      word.append(el);
    }
    return word;
  });
  return h('strong', { class: 'arr-name vsc-display' }, h('span', { class: 'arr-said', text: name }), h('span', { class: 'arr-shown', attrs: { 'aria-hidden': 'true' } }, ...words.flatMap((w, j) => (j ? [' ', w] : [w]))));
}

export function buildArrival(): { el: HTMLElement; show(a: Arrival, calm: boolean): number; hide(): void; reach(): number } {
  const el = h('div', { class: 'hud-arrive', attrs: { hidden: true, role: 'status', 'data-test': 'hud-arrive' } });
  let leaving = 0;

  return {
    el,
    /** Shows the welcome and returns how long it lasts, in seconds. */
    show(a, calm) {
      const seen = a.places.filter((id) => a.seen.includes(id)).length;
      const pips = h(
        'span',
        { class: 'arr-pips', attrs: { 'aria-hidden': 'true' } },
        ...a.places.map((id) => tintOf(h('i', { class: a.seen.includes(id) ? (id === a.id ? 'is-seen is-here' : 'is-seen') : '' }), partOf(id))),
      );
      const text = a.first && a.stations ? `${a.stations} ${a.stations === 1 ? 'experiment' : 'experiments'} to try. Look for the glowing rings.` : '';
      tintOf(el, partOf(a.id));
      el.className = `hud-arrive ${a.first ? 'is-first' : 'is-again'}`;
      fill(
        el,
        h('span', { class: 'arr-band', attrs: { 'aria-hidden': 'true' } }),
        medal(),
        h('span', { class: 'arr-eyebrow', text: a.first ? 'Welcome to the' : 'Back at the' }),
        lettered(a.name),
        text ? h('span', { class: 'arr-text', text }) : null,
        h('span', { class: 'arr-count' }, pips, h('span', { class: 'vsc-num', text: `${seen} of ${a.places.length} places found` })),
      );
      el.hidden = false;
      const seconds = a.first ? FIRST : AGAIN;
      window.clearTimeout(leaving);
      leaving = window.setTimeout(() => el.classList.add('is-leaving'), (seconds - (calm ? 0.05 : 0.5)) * 1000);
      return seconds;
    },
    hide() {
      window.clearTimeout(leaving);
      el.hidden = true;
    },
    /** How wide its words are, in pixels: on a wide screen the band behind them is clear towards the sides. */
    reach() {
      return Math.max(0, ...[...el.children].map((c) => (c instanceof HTMLElement && !c.classList.contains('arr-band') ? c.offsetWidth : 0)));
    },
  };
}
