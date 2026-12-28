// Look closer: one animal of the oceanarium, opened at its sign or by a tap on the animal. It turns under the student's
// finger, stands beside something of a known size, and says what it is, what it eats, how it breathes and how it is
// doing in the wild. The facts are in src/world/aqua/species.ts, the portrait in src/world/aqua/look.ts.
import './aqua-animals.css';
import { clamp } from '../core/math';
import { fill, h, icon } from '../ui/dom';
import { look, outline, portrait, type Portrait } from '../world/aqua/look';
import { bySpecies, SPECIES, STATUS, type Place, type Species, type SpeciesId, type Status } from '../world/aqua/species';
import { joined } from '../world/aqua/signs';
import type { Page, PageApi } from './types';

const PLACES: Record<Place, string> = { reef: 'In the reef tank', seahorses: 'In the small tank beside the reef', ocean: 'In the ocean tank', whales: 'Outside the whale hall', night: 'In the dark corner', danger: 'Behind yellow lights in the dark corner' };
/** the IUCN's words from safest to most at risk; those between that no animal here has are left out, except the second */
const SCALE: [Status | 'NT', string][] = [['LC', STATUS.LC], ['NT', 'Near threatened'], ['VU', STATUS.VU], ['EN', STATUS.EN], ['CR', STATUS.CR]];
/** what an animal is compared with: a student, or for a small one a ruler */
const STUDENT = 1.7;
const RULER = 0.15;
const SMALL = 0.5;

export const page: Page = {
  title: 'Look closer',
  wide: true,
  render(body, api) {
    look.seen.add(look.animal);
    let leave = (): void => {};
    const go = (id: SpeciesId): void => {
      leave();
      look.animal = id;
      leave = show(body, api, id, go);
    };
    go(look.animal);
    return () => leave();
  },
};

function show(body: HTMLElement, api: PageApi, id: SpeciesId, go: (id: SpeciesId) => void): () => void {
  const s = bySpecies(id);
  const view = turntable(id, api.reducedMotion);
  const size = h('canvas', { attrs: { role: 'img', 'aria-label': sizeLine(s) } });
  const found = SPECIES.filter((x) => look.seen.has(x.id));
  fill(
    body,
    h(
      'div',
      { class: 'aa' },
      h('div', { class: 'aa-left' }, view.element, h('figure', { class: 'aa-size' }, size, h('figcaption', { text: joined(sizeLine(s)) }))),
      h(
        'div',
        { class: 'aa-right' },
        h('div', {}, h('h3', { text: s.name, attrs: { tabindex: -1 } }), h('p', { class: 'aa-latin', text: s.latin })),
        h('p', { class: 'aa-look' }, h('b', { text: 'Look for this' }), s.look),
        h('dl', { class: 'aa-facts' }, ...facts([['Size', s.size], ['Food', s.food], ['How it breathes', s.breathes]])),
        warning(s),
        status(s),
      ),
      h(
        'div',
        { class: 'aa-list' },
        h('h4', { text: `Animals you have looked at: ${found.length} of ${SPECIES.length}` }),
        h(
          'div',
          { class: 'aa-chips' },
          ...found.map((x) => h('button', { class: 'vsc-chip', text: x.name, attrs: { type: 'button', 'aria-current': x.id === id ? 'true' : undefined }, on: { click: () => {
            if (x.id === id) return;
            go(x.id);
            // the buttons were drawn afresh: the reader goes on from the new animal's name
            body.querySelector<HTMLElement>('.aa h3')?.focus();
          } } })),
          ...waiting().map(([place, n]) => h('span', { class: 'vsc-chip', text: `${place}: ${n} more` })),
        ),
      ),
    ),
  );
  const paint = (): void => drawSize(size, s);
  paint();
  const watch = new ResizeObserver(paint);
  watch.observe(size);
  return () => {
    watch.disconnect();
    view.stop();
  };
}

const facts = (rows: [string, string][]): HTMLElement[] => rows.flatMap(([a, b]) => [h('dt', { text: a }), h('dd', { text: joined(b) })]);

/** where animals that have not been looked at yet are to be found, and how many */
function waiting(): [string, number][] {
  const out = new Map<string, number>();
  for (const s of SPECIES) if (!look.seen.has(s.id)) out.set(PLACES[s.place], (out.get(PLACES[s.place]) ?? 0) + 1);
  return [...out];
}

/** what a dangerous animal does, how to stay safe, and where it has been met in Singapore */
function warning(s: Species): HTMLElement | null {
  if (!s.danger) return null;
  return h('div', { class: 'aa-danger' }, h('b', { text: 'Look, do not touch' }), h('dl', { class: 'aa-facts' }, ...facts([['Danger', s.danger], ['Stay safe', s.safe!], ['In Singapore', s.here!]])));
}

function status(s: Species): HTMLElement {
  if (s.status === 'NE') return h('div', { class: 'aa-status' }, h('b', { text: 'How is it doing in the wild?' }), h('small', { text: 'The IUCN Red List has not assessed this animal.' }));
  return h(
    'div',
    { class: 'aa-status' },
    h('b', { text: `How is it doing in the wild? ${STATUS[s.status]}` }),
    h('ol', { class: 'aa-scale', attrs: { 'aria-label': 'From least concern to critically endangered' } }, ...SCALE.map(([k, text]) => h('li', { class: `is-${k}`, text: k, attrs: { title: text, 'aria-label': text, 'aria-current': k === s.status ? 'true' : undefined } }))),
    h('small', { text: `From LC, least concern, to CR, critically endangered. IUCN Red List, ${s.year}.` }),
  );
}

/* ---------------------------------------------------------------- the size picture */

const length = (m: number): string => (m < 1 ? `${Math.round(m * 100)} cm` : `${+m.toFixed(1)} m`);
const sizeLine = (s: Species): string => (s.metres < SMALL ? `Drawn ${length(s.metres)} ${measured(s)}, beside a 15 cm ruler.` : `Drawn ${length(s.metres)} ${measured(s)}, beside a student 1.7 m tall.`);
/** what the figure in `metres` measures */
function measured(s: Species): string {
  if (s.id === 'manta') return 'from wing tip to wing tip';
  if (s.id === 'turtle') return 'along the shell';
  if (s.id === 'seahorse') return 'tall';
  if (s.id === 'box-jelly') return 'tall, without the tentacles';
  if (s.id === 'moon-jelly' || s.id === 'crystal-jelly') return 'across';
  return 'long';
}

function drawSize(canvas: HTMLCanvasElement, s: Species): void {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const [w, hh] = [canvas.clientWidth, canvas.clientHeight];
  if (!w || !hh) return;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(hh * ratio);
  const c = canvas.getContext('2d')!;
  c.scale(ratio, ratio);
  const o = outline(s.id);
  const [aw, ah] = [(o.maxX - o.minX) * s.metres, (o.maxY - o.minY) * s.metres];
  const small = s.metres < SMALL;
  const [rw, rh] = small ? [RULER, RULER * 0.16] : [STUDENT * 0.3, STUDENT];
  const gap = (aw + rw) * 0.07;
  const k = Math.min((w - 12) / (aw + rw + gap), (hh - 10) / Math.max(ah, rh));
  const left = (w - (aw + rw + gap) * k) / 2;
  const floor = hh - 5;
  // the ruler, or the student
  c.fillStyle = small ? '#f5b800' : '#e4572e';
  if (small) {
    c.fillRect(left, floor - rh * k, rw * k, rh * k);
    c.fillStyle = '#5c4300';
    for (let i = 0; i <= 15; i++) c.fillRect(left + (i / 15) * rw * k - (i === 15 ? 1 : 0), floor - rh * k, 1, rh * k * (i % 5 ? 0.35 : 0.7));
  } else person(c, left + (rw * k) / 2, floor, rh * k);
  // the animal: small ones stand on the same line, large ones float at the student's height or fill the picture
  const lift = small || ah > rh ? 0 : Math.min((rh - ah) / 2, rh * 0.3) * k;
  c.save();
  c.translate(left + (rw + gap) * k, floor - lift);
  c.scale(k * s.metres, k * s.metres);
  c.translate(-o.minX, -o.maxY);
  c.fillStyle = '#0b6f8f';
  c.fill(o.path);
  c.restore();
}

/** a standing figure, h high, its feet at (x, y) */
function person(c: CanvasRenderingContext2D, x: number, y: number, hh: number): void {
  const u = hh / 17;
  c.beginPath();
  c.arc(x, y - 15.8 * u, 1.2 * u, 0, 7);
  c.fill();
  c.beginPath();
  c.roundRect(x - 1.7 * u, y - 14.2 * u, 3.4 * u, 6.4 * u, 1.1 * u);
  c.roundRect(x - 1.5 * u, y - 8.4 * u, 1.35 * u, 8.4 * u, 0.6 * u);
  c.roundRect(x + 0.15 * u, y - 8.4 * u, 1.35 * u, 8.4 * u, 0.6 * u);
  c.roundRect(x - 2.6 * u, y - 13.9 * u, 0.95 * u, 6 * u, 0.45 * u);
  c.roundRect(x + 1.65 * u, y - 13.9 * u, 0.95 * u, 6 * u, 0.45 * u);
  c.fill();
}

/* ---------------------------------------------------------------- the animal, to turn round */

const [W, H] = [560, 330];

function turntable(id: SpeciesId, still: boolean): { element: HTMLElement; stop(): void } {
  const canvas = h('canvas', { attrs: { width: W, height: H } });
  let [yaw, tilt] = [id === 'manta' ? 0.7 : -Math.PI / 2 + 0.35, id === 'manta' ? 0.7 : 0.14];
  const turn = (by: number): void => {
    yaw += by;
    fresh = true;
  };
  const button = (label: string, path: string, by: number): HTMLElement => h('button', { attrs: { type: 'button', 'aria-label': label }, on: { click: () => turn(by) } }, icon(path, 22));
  const element = h(
    'div',
    { class: 'aa-view', attrs: { tabindex: 0, role: 'group', 'aria-label': `${bySpecies(id).name}. Turn it with the arrow keys, by dragging, or with the two buttons.` } },
    canvas,
    h('div', { class: 'aa-turn' }, button('Turn left', 'M15 5l-7 7 7 7', -0.5), h('span', { text: 'Drag to turn' }), button('Turn right', 'M9 5l7 7-7 7', 0.5)),
  );
  let fresh = true;
  let held: { x: number; y: number; yaw: number; tilt: number } | null = null;
  element.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button')) return;
    held = { x: e.clientX, y: e.clientY, yaw, tilt };
    element.setPointerCapture(e.pointerId);
  });
  element.addEventListener('pointermove', (e) => {
    if (!held) return;
    yaw = held.yaw - (e.clientX - held.x) * 0.011;
    tilt = clamp(held.tilt + (e.clientY - held.y) * 0.007, -1.2, 1.35);
    fresh = true;
  });
  const drop = (): void => void (held = null);
  element.addEventListener('pointerup', drop);
  element.addEventListener('pointercancel', drop);
  element.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key];
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    tilt = clamp(tilt + by[1], -1.2, 1.35);
    turn(by[0]);
  });

  const p: Portrait | null = portrait(id, W, H);
  if (!p) flat(canvas, id);
  let frame = 0;
  let last = -1e9;
  let every = 45;
  const start = performance.now();
  const step = (now: number): void => {
    frame = requestAnimationFrame(step);
    if (!p) return;
    // it swims on its own, at a rate the device can keep up with, and answers a turn at once
    if (!fresh && (still || now - last < every)) return;
    const t0 = performance.now();
    p.draw(canvas, yaw, tilt, still ? 0.6 : (now - start) / 1000);
    const cost = performance.now() - t0;
    if (!fresh) every = Math.max(45, cost * 6);
    fresh = false;
    last = now;
  };
  frame = requestAnimationFrame(step);
  return {
    element,
    stop() {
      cancelAnimationFrame(frame);
      p?.dispose();
    },
  };
}

/** without the museum's renderer (it is not there in some tests) the outline stands in */
function flat(canvas: HTMLCanvasElement, id: SpeciesId): void {
  const c = canvas.getContext('2d')!;
  const o = outline(id);
  const k = Math.min((W * 0.8) / (o.maxX - o.minX), (H * 0.7) / (o.maxY - o.minY));
  c.fillStyle = '#0d5874';
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, H / 2);
  c.scale(k, k);
  c.translate(-(o.minX + o.maxX) / 2, -(o.minY + o.maxY) / 2);
  c.fillStyle = '#bfe9f4';
  c.fill(o.path);
}
