// The map of the ride: a figure seen from the front with the organs the blood visits, the vessels between them in red
// (oxygenated) and blue (deoxygenated), as they are drawn in diagrams, and a dot for the student's cell. The body's own
// left is on the right of the picture. The ways are plain numbers, so the tests can follow them.
import { fill, h } from '../../../ui/dom';
import { ORGANS, routeOf, VESSELS, type Organ, type VesselId } from '../../../minigames/games/blood-run.model';

type XY = [x: number, y: number];

/** The way of each vessel on the map, from where the blood enters it to where it leaves. */
export const WAYS: Record<VesselId, XY[]> = {
  'left-ventricle': [[57, 43.5], [58, 48.5], [55.5, 45]],
  aorta: [[55.5, 45], [53.5, 38], [54, 33.5], [57, 31.5], [60, 34], [59.5, 42], [56.5, 54], [54, 64]],
  'renal-artery': [[54, 64], [58, 65.5], [61.5, 66.5]],
  'kidney-capillary': [[61.5, 66.5], [65, 67.5], [64.5, 71], [61, 71]],
  'renal-vein': [[61, 71], [54, 73], [47, 73]],
  'mesenteric-artery': [[54, 64], [55.5, 72], [55, 79]],
  'villus-capillary': [[55, 79], [53, 85], [47.5, 85.5], [44, 81.5]],
  'portal-vein': [[44, 81.5], [41, 73], [38, 65.5]],
  'liver-capillary': [[38, 65.5], [34.5, 61], [36.5, 57], [41, 56]],
  'hepatic-vein': [[41, 56], [44.5, 54.5], [46.8, 53]],
  'femoral-artery': [[54, 64], [55, 80], [59.5, 92], [62.5, 108]],
  'muscle-capillary': [[62.5, 108], [64.5, 115], [61.5, 119], [59, 113]],
  'femoral-vein': [[59, 113], [56, 98], [50, 86], [47, 73]],
  'vena-cava': [[47, 73], [47, 62], [46.8, 53], [48.5, 43.5]],
  'right-atrium': [[48.5, 43.5], [50.5, 45]],
  'right-ventricle': [[50.5, 45], [53, 50], [53, 45.5]],
  'pulmonary-artery': [[53, 45.5], [54.5, 39.5], [60, 36.5], [67, 36]],
  'lung-capillary': [[67, 36], [72.5, 38.5], [72, 44], [67.5, 46]],
  'pulmonary-vein': [[67.5, 46], [62, 44], [57.5, 40.5]],
  'left-atrium': [[57.5, 40.5], [57, 43.5]],
};
/** the vena cava is joined higher up by the blood from the liver */
const LIVER_JOINS = 2;

/** The points of a vessel on one of the ways round. */
export const wayOf = (id: VesselId, organ: Organ | null): XY[] => (id === 'vena-cava' && organ === 'intestine' ? WAYS[id].slice(LIVER_JOINS) : WAYS[id]);

/** A smooth line through points (centripetal enough for a map), as short straight steps. */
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

/** Where the dot is, `k` of the way (0 to 1) through a vessel. */
export function dotAt(id: VesselId, organ: Organ | null, k: number): XY {
  const line = smoothLine(wayOf(id, organ));
  const lens = line.map((p, i) => (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0));
  let left = Math.min(1, Math.max(0, k)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 1; i < line.length; i++) {
    if (left <= lens[i]) {
      const t = lens[i] ? left / lens[i] : 0;
      return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
    }
    left -= lens[i];
  }
  return line[line.length - 1];
}

const NS = 'http://www.w3.org/2000/svg';
const path = (d: string, cls: string): SVGPathElement => {
  const e = document.createElementNS(NS, 'path');
  e.setAttribute('d', d);
  e.setAttribute('class', cls);
  return e;
};
const line = (p: XY[]): string => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

/** the outline of the figure, and the organs, from the back to the front */
const FIGURE = 'M50 3C56 3 59 7.5 59 13C59 17 57.5 20 55 22L55.5 25.5C62 27 71 28 76 31C80 34 81.5 42 83 52C84.5 62 86 70 86 78C86 82 81.5 82 81 78.5C79 69 77 58 74.5 48C74 58 73.5 68 74 78C75 90 73.5 104 72.5 116C72 126 71 134 70.5 141C70 145.5 60 145.5 59 141C57.5 130 56.5 118 55 106C54 99 52 94 50 93C48 94 46 99 45 106C43.5 118 42.5 130 41 141C40 145.5 30 145.5 29.5 141C29 134 28 126 27.5 116C26.5 104 25 90 26 78C26.5 68 26 58 25.5 48C23 58 21 69 19 78.5C18.5 82 14 82 14 78C14 70 15.5 62 17 52C18.5 42 20 34 24 31C29 28 38 27 44.5 25.5L45 22C42.5 20 41 17 41 13C41 7.5 44 3 50 3Z';
const ORGAN_SHAPES: [string, string][] = [
  ['lung', 'M45 33C39 31 31 35 29.5 44C28.5 51 29.5 54 32 54C37 53 43 53 45.5 50C46.5 44 47 36 45 33Z'],
  ['lung', 'M56 33C62 31 70 35 72 44C73 51 72 54 69.5 54C66 53 62 52.5 61 49C62 44 55 38 56 33Z'],
  ['liver', 'M29.5 58C36 53 48 54 56 57C54 62 46 63 42 67C37 71 30 69 29 65Z'],
  ['kidney', 'M63 62C67 62 68.5 66 68 70C67.5 74 63.5 75 62.5 72C62 70 64 68 63 66C62 64 61.5 62 63 62Z'],
  ['kidney', 'M37 64C33 64 31.5 68 32 72C32.5 76 36.5 77 37.5 74C38 72 36 70 37 68C38 66 38.5 64 37 64Z'],
  ['gut', 'M41 78C44 74 57 74 60 78C62.5 82 61 90 56 91.5C52 93 47 93 44 91.5C39 90 38.5 82 41 78Z'],
  ['muscle', 'M57.5 100C62 97 68.5 98 70 104C71 112 69 121 65.5 125C61.5 124 58.5 112 57.5 100Z'],
  ['heart', 'M47.5 41C50 37.5 56 36.5 59.5 39.5C63 43 61.5 49.5 57.5 54C53 53 47.5 49.5 46.5 45Z'],
];
const COILS = 'M43.5 80.5C48 77 53 83 57.5 79.5M43 85C48 81.5 53 87.5 58.5 84M45 89C49 86 53 91.5 57 88.5';

/** The panel beside the scene. */
export class Minimap {
  readonly el: HTMLElement;
  private readonly dot: SVGCircleElement;
  private readonly name = h('strong', { attrs: { 'data-test': 'br-vessel' } });
  private readonly blood = h('span');
  private readonly gauge: HTMLElement;
  private readonly what = h('span');
  private readonly fillBar = h('i');
  private readonly parts = new Map<VesselId, SVGPathElement[]>();
  private now: VesselId | null = null;
  private way: Organ | null | undefined;

  constructor() {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '12 0 76 131');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Map of the body with your red blood cell');
    svg.append(path(FIGURE, 'br-body'));
    for (const [cls, d] of ORGAN_SHAPES) svg.append(path(d, `br-organ is-${cls}`));
    svg.append(path(COILS, 'br-coils'));
    // the ways that are not taken lie under the others
    const ids = [...new Set(ORGANS.flatMap((o) => routeOf(o)))];
    for (const id of ids) {
      const p = smoothLine(WAYS[id]);
      const half = Math.floor(p.length / 2);
      const blood = VESSELS[id].blood;
      const list = blood === 'changing' ? [path(line(p.slice(0, half + 1)), `br-vessel ${id === 'lung-capillary' ? 'is-blue' : 'is-red'}`), path(line(p.slice(half)), `br-vessel ${id === 'lung-capillary' ? 'is-red' : 'is-blue'}`)] : [path(line(p), `br-vessel ${blood === 'oxygenated' ? 'is-red' : 'is-blue'}`)];
      svg.append(...list);
      this.parts.set(id, list);
    }
    this.dot = document.createElementNS(NS, 'circle');
    this.dot.setAttribute('r', '2.6');
    this.dot.setAttribute('class', 'br-dot');
    svg.append(this.dot);
    this.gauge = h('div', { class: 'br-gauge', attrs: { hidden: true } }, this.what, h('div', { class: 'br-bar' }, this.fillBar));
    this.el = h('figure', { class: 'br-map' }, h('div', { class: 'br-picture' }), h('figcaption', { attrs: { 'aria-live': 'polite' } }, this.name, this.blood), this.gauge);
    fill(this.el.firstElementChild!, svg);
  }

  /** `k` of the way through a vessel, on the way to an organ (null before one is chosen) */
  show(id: VesselId, organ: Organ | null, k: number, blood: string): void {
    const [x, y] = dotAt(id, organ, k);
    this.dot.setAttribute('cx', x.toFixed(2));
    this.dot.setAttribute('cy', y.toFixed(2));
    if (id !== this.now) {
      this.parts.get(this.now ?? id)?.forEach((p) => p.classList.remove('is-now'));
      this.parts.get(id)?.forEach((p) => p.classList.add('is-now'));
      this.now = id;
      this.name.textContent = VESSELS[id].name;
    }
    if (this.blood.textContent !== blood) this.blood.textContent = blood;
    this.el.classList.toggle('is-bright', blood.startsWith('Oxygenated'));
    if (organ !== this.way) {
      this.way = organ;
      const on = organ ? new Set(routeOf(organ)) : null;
      for (const [v, list] of this.parts) for (const p of list) p.classList.toggle('is-off', !!on && !on.has(v));
    }
  }

  /** the gauge of the tissue at a stop, 0 to 1; null hides it */
  fill(label: string | null, k = 0): void {
    this.gauge.hidden = !label;
    if (!label) return;
    if (this.what.textContent !== label) this.what.textContent = label;
    this.fillBar.style.transform = `scaleX(${Math.max(0.02, k).toFixed(3)})`;
  }
}
