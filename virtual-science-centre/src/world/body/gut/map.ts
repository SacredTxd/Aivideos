// The map beside the ride: a figure seen from the front with the alimentary canal in it, the part the car is in lit
// up, and a dot for the car. The body's own left is on the right of the picture, so that is where the stomach lies.
// Under it, or on its own between two stages, the card with the points.
import { fill, h } from '../../../ui/dom';
import type { Organ } from './track';

type XY = [x: number, y: number];

/** The way through each part on the map. */
export const WAYS: Record<Organ, XY[]> = {
  mouth: [[50, 17.5], [50, 20.5]],
  throat: [[50, 20.5], [50, 26]],
  oesophagus: [[50, 26], [50, 36], [51, 48], [53, 52]],
  stomach: [[53, 52], [58, 54], [61, 59], [59, 65], [53, 67], [48.5, 65]],
  pylorus: [[48.5, 65], [46, 64]],
  intestine: [[46, 64], [43, 67], [44, 72], [51, 73], [57, 76], [54, 80], [46, 79], [44, 83.5], [51, 85.5], [57, 87], [52, 91], [45, 90.5], [40.5, 89.5]],
  colon: [[40.5, 89.5], [37.5, 84], [37.5, 74], [50, 70.5]],
};
export const ORGAN_NAMES: Record<Organ, string> = { mouth: 'Mouth', throat: 'Throat', oesophagus: 'Oesophagus', stomach: 'Stomach', pylorus: 'End of the stomach', intestine: 'Small intestine', colon: 'Large intestine' };

/** A smooth line through points as short straight steps. */
function smoothLine(p: XY[], steps = 8): XY[] {
  const out: XY[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const f = (n: 0 | 1): number => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

const NS = 'http://www.w3.org/2000/svg';
const path = (d: string, cls: string): SVGPathElement => {
  const e = document.createElementNS(NS, 'path');
  e.setAttribute('d', d);
  e.setAttribute('class', cls);
  return e;
};
const line = (p: XY[]): string => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

/** head, neck and trunk */
const FIGURE = 'M50 2C57 2 61 7 61 14.5C61 20 58.5 24 55.5 26L56 31C63 33 73 34 78 38C82 42 83.5 50 84.5 60C85.5 70 87 78 87 88L80.5 88C79.5 77 77 65 74.5 56C74 68 73 80 74.5 100L25.5 100C27 80 26 68 25.5 56C23 65 20.5 77 19.5 88L13 88C13 78 14.5 70 15.5 60C16.5 50 18 42 22 38C27 34 37 33 44 31L44.5 26C41.5 24 39 20 39 14.5C39 7 43 2 50 2Z';
const LIPS = 'M45.5 17C47.5 15.6 49 16.4 50 16.4C51 16.4 52.5 15.6 54.5 17C52.8 19.4 47.2 19.4 45.5 17Z';
const LARGE = 'M40 91.5C36.5 91.5 35.5 88 35.7 84L35.7 73C35.7 69.5 38 68.8 41 69.4C47 71.2 54 71.2 60 69.4C63 68.6 65 70 65 73L65 85C65 90 62 92.5 57 93.5C53 94.3 51 95.5 50.5 99.5';

export class GutMap {
  readonly el: HTMLElement;
  private readonly dot: SVGCircleElement;
  private readonly name = h('strong', { attrs: { 'data-test': 'dd-organ' } });
  private readonly parts = new Map<Organ, SVGPathElement>();
  private readonly lines = new Map<Organ, XY[]>();
  private now: Organ | null = null;
  private readonly pips = h('span', { class: 'dd-pips', attrs: { 'aria-hidden': 'true' } });
  private readonly words = h('span', { class: 'dd-words' });
  private shown = '';

  constructor() {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '11 0 78 101');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Map of the alimentary canal with your car');
    svg.append(path(FIGURE, 'dd-body'), path(LARGE, 'dd-large-edge'), path(LARGE, 'dd-large'), path(LIPS, 'dd-lips'));
    for (const id of ['oesophagus', 'throat', 'stomach', 'pylorus', 'intestine', 'mouth', 'colon'] as Organ[]) {
      const p = smoothLine(WAYS[id]);
      this.lines.set(id, p);
      if (id === 'colon') continue;
      svg.append(path(line(p), `dd-edge is-${id}`));
      const e = path(line(p), `dd-way is-${id}`);
      svg.append(e);
      this.parts.set(id, e);
    }
    this.dot = document.createElementNS(NS, 'circle');
    this.dot.setAttribute('r', '3');
    this.dot.setAttribute('class', 'dd-dot');
    svg.append(this.dot);
    this.el = h('figure', { class: 'dd-map' }, h('div', { class: 'dd-picture' }), h('figcaption', { attrs: { 'aria-live': 'polite' } }, this.name), h('div', { class: 'dd-run', attrs: { 'data-test': 'dd-run' } }, this.words, this.pips));
    fill(this.el.firstElementChild!, svg);
  }

  /** `k` of the way through a part */
  show(id: Organ, k: number): void {
    const p = this.lines.get(id)!;
    const x = Math.min(1, Math.max(0, k)) * (p.length - 1);
    const i = Math.min(p.length - 2, Math.floor(x));
    const t = x - i;
    this.dot.setAttribute('cx', (p[i][0] + (p[i + 1][0] - p[i][0]) * t).toFixed(2));
    this.dot.setAttribute('cy', (p[i][1] + (p[i + 1][1] - p[i][1]) * t).toFixed(2));
    if (id === this.now) return;
    if (this.now) this.parts.get(this.now)?.classList.remove('is-now');
    this.parts.get(id)?.classList.add('is-now');
    this.now = id;
    this.name.textContent = ORGAN_NAMES[id];
  }

  /** how many were digested one after the other, out of so many for the bonus */
  row(n: number, of: number, bonus: number): void {
    const text = `In a row: ${n} of ${of}, +${bonus}`;
    if (text === this.shown) return;
    this.shown = text;
    this.words.textContent = `${of} in a row: +${bonus}`;
    this.pips.parentElement!.setAttribute('aria-label', text);
    fill(this.pips, ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'is-on' : '' })));
  }
}

export interface CardRow {
  label: string;
  value: string;
  total?: boolean;
}
/** The card with the points of a stage, or of the whole ride. */
export class ScoreCard {
  readonly el = h('div', { class: 'dd-card', attrs: { role: 'status', 'data-test': 'dd-card', hidden: true } });
  show(title: string, rows: CardRow[], line: string, final = false): void {
    this.el.classList.toggle('is-final', final);
    fill(
      this.el,
      h('strong', { class: 'dd-title', text: title }),
      h('dl', { class: 'dd-rows' }, ...rows.map((r) => h('div', { class: r.total ? 'is-total' : '' }, h('dt', { text: r.label }), h('dd', { class: 'vsc-num', text: r.value })))),
      line ? h('p', { text: line }) : null,
    );
    this.el.hidden = false;
  }
  hide(): void {
    this.el.hidden = true;
  }
}
