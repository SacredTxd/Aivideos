// The camera mirror of the tongue reader: a notice, a live picture with an outline for the tongue and a box for a
// corner of white paper, a still that is read on this page (model.ts), and careful words, with the meaning beside each
// finding (result.ts). Entirely optional. Nothing is stored, scored or sent. The last look stays while the page is
// open, so that another tab does not lose it. Every view ends with the same line: whom to ask.
import { forget, remember } from '../../core/comeBack';
import { sparePaintings } from '../../core/painted';
import { fill, h, icon } from '../../ui/dom';
import type { PageApi } from '../types';
import { MirrorCamera, TROUBLE, cameraOffered, type Trouble } from './camera';
import { drawTongue } from './draw';
import { OUTLINE, PAPER, SIZE, halfWidth, readPaper, readTongue, toLinear, toSrgb, type Fault, type Paper, type Pixels, type Reading } from './model';
import { ASK, NAMES, type Look } from './names';
import { findings, inShort, type Finding, type Kept, type Taken } from './result';

/** the live picture is square; on it lie the zone of the tongue and the box for the paper, as parts of its side */
const STAGE = 480;
export const ZONE = { x: 0.2, y: 0.17, w: 0.5, h: 0.625 } as const;
export const BOX = { x: 0.765, y: 0.5, w: 0.15, h: 0.15 } as const;

const FAULTS: Record<Fault, { short: string; help: string }> = {
  dark: { short: 'Too dark', help: 'There is too little light. Face a window or a lamp.' },
  missing: { short: 'No white paper yet', help: 'Hold a corner of plain white paper so that it fills the small box.' },
  tongue: { short: 'No tongue yet', help: 'Come closer, put your tongue out and fill the outline with it.' },
};

export function mirror(root: HTMLElement, api: PageApi, kept: Kept, toGame: () => void, again = false): () => void {
  let camera: MirrorCamera | null = null;
  let frame = 0;
  let count: ReturnType<typeof setTimeout> | undefined;
  let gone = false;

  const off = () => {
    cancelAnimationFrame(frame);
    clearTimeout(count);
    camera?.close();
    camera = null;
    sparePaintings(false);
  };
  const show = (...parts: (Node | string | null)[]) => {
    fill(root, h('div', { class: 'tc-mirror' }, ...parts), h('p', { class: 'tc-ask', text: ASK }));
    root.scrollTop = 0;
  };
  const button = (text: string, click: () => void, main = false) => h('button', { class: `vsc-btn${main ? ' is-primary' : ''}`, text, attrs: { type: 'button' }, on: { click } });

  /* ---------------- before the camera ---------------- */
  /** The camera is off: the last look if there is one, or what the mirror does. */
  const rest = (message?: string) => {
    off();
    if (kept.taken) result(kept.taken, message);
    else notice(message);
  };
  const notice = (message?: string) => {
    show(
      h(
        'div',
        { class: 'tc-notice' },
        h('h3', { text: 'A mirror that measures colour' }),
        message ? h('p', { class: 'tc-note is-warn', text: message, attrs: { role: 'status' } }) : null,
        h('p', { text: 'This part is optional. It compares the colour of your own tongue with the drawings, and it shows how much a lamp can change a colour.' }),
        h(
          'ul',
          {},
          h('li', { text: 'The picture stays on this device. It is not saved and not sent anywhere.' }),
          h('li', { text: 'It gives no points, and nobody else sees a result.' }),
          h('li', { text: 'It is a game with colours, not a medical test.' }),
        ),
        h('p', { text: 'You need daylight or a good lamp, and a corner of plain white paper.' }),
        h('div', { class: 'tc-row' }, button('Turn the camera on', () => void begin(), true), button('Back to the game', toGame)),
      ),
    );
    if (!cameraOffered()) root.querySelector<HTMLButtonElement>('.is-primary')!.disabled = true;
  };

  /* ---------------- the live picture ---------------- */
  const begin = async () => {
    off();
    const cam = new MirrorCamera();
    camera = cam;
    // the page may be loaded again as the camera is allowed, and a phone short of memory may do so while it is on
    remember('mirror');
    sparePaintings(true);
    show(h('p', { class: 'tc-wait', text: 'Your browser now asks whether this page may use the camera.', attrs: { role: 'status' } }));
    const trouble: Trouble | null = await cam.open();
    if (gone || camera !== cam) return cam.close();
    if (trouble && trouble !== 'blocked') forget();
    if (trouble) return rest(TROUBLE[trouble]);
    live(cam);
  };

  const live = (cam: MirrorCamera) => {
    const canvas = h('canvas', { class: 'tc-live', attrs: { width: STAGE, height: STAGE, role: 'img', 'aria-label': 'The picture of your camera, as a mirror' } });
    const paint = canvas.getContext('2d')!;
    const paperSays = h('b');
    const tongueSays = h('b');
    const help = h('p', { class: 'tc-help', attrs: { role: 'status', 'aria-live': 'polite' } });
    const number = h('span', { class: 'tc-count', attrs: { 'aria-live': 'assertive' } });
    const take = button('Take the picture', () => start(), true);
    take.disabled = true;
    const guide = overlay();
    show(
      h(
        'div',
        { class: 'tc-look' },
        h('div', { class: 'tc-frame' }, canvas, guide.svg, number),
        h(
          'div',
          { class: 'tc-side' },
          h('p', { class: 'tc-check' }, h('span', { text: 'White paper' }), paperSays),
          h('p', { class: 'tc-check' }, h('span', { text: 'Tongue' }), tongueSays),
          help,
          h('div', { class: 'tc-row' }, take, button('Turn the camera off', () => {
            forget();
            rest();
          })),
        ),
      ),
    );
    let next = 0;
    let counting = false;
    const look = (): { paper: Paper; got: Reading | { fault: Fault }; zone: Pixels } => {
      const paper = readPaper(cut(canvas, BOX, 24, 24));
      const zone = cut(canvas, ZONE, SIZE.w, SIZE.h);
      return { paper, got: readTongue(zone, paper), zone };
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!cam.fresh) return;
      cam.drawTo(paint);
      if (now < next || counting) return;
      next = now + 350;
      const { paper, got } = look();
      const fault = 'fault' in got ? got.fault : null;
      const papers = !paper.fault && fault !== 'missing';
      mark(paperSays, papers, paper.fault || !papers ? FAULTS[paper.fault ?? 'missing'].short : paper.bleached ? 'Found, but very bright' : 'Found');
      mark(tongueSays, papers && !fault, !papers ? 'Paper first' : fault ? FAULTS[fault].short : 'Found');
      guide.set(papers, papers && !fault);
      const text = fault ? FAULTS[fault].help : paper.bleached ? 'The paper is so bright that its colour is lost. Tilt it, or turn away from the lamp a little.' : 'Hold still, and take the picture.';
      if (help.textContent !== text) help.textContent = text;
      take.disabled = !!fault;
    };
    frame = requestAnimationFrame(tick);

    const start = () => {
      if (counting) return;
      counting = true;
      take.disabled = true;
      let left = 3;
      const beat = () => {
        if (left === 0) {
          number.textContent = '';
          if (cam.ready) cam.drawTo(paint);
          const { paper, got, zone } = look();
          if ('fault' in got) {
            counting = false;
            help.textContent = FAULTS[got.fault].help;
            next = performance.now() + 2500;
            return;
          }
          api.sound('pop');
          // the still is all that is needed: the camera goes off at once
          off();
          forget();
          kept.take({ got, zone, paper });
          result(kept.taken!);
          root.querySelector<HTMLElement>('.tc-result')?.focus({ preventScroll: true });
          return;
        }
        number.textContent = String(left--);
        api.sound('tick');
        count = setTimeout(beat, 800);
      };
      beat();
    };
  };

  /* ---------------- the words ---------------- */
  const result = ({ got, zone, paper }: Taken, message?: string) => {
    const drawn = h('canvas', { attrs: { width: 240, height: 300, 'aria-hidden': 'true' } });
    drawTongue(drawn, nearest(got), { seed: 4 });
    const again = button('Look again', () => void begin(), true);
    again.disabled = !cameraOffered();
    show(
      message ? h('p', { class: 'tc-note is-warn', text: message, attrs: { role: 'status' } }) : null,
      h(
        'div',
        { class: 'tc-result', attrs: { tabindex: -1 } },
        h(
          'div',
          { class: 'tc-pics' },
          h('figure', {}, still(zone, null), h('figcaption', { text: 'As the camera saw it' })),
          h('figure', {}, still(zone, paper), h('figcaption', { text: 'With the lamp’s colour taken out' })),
          h('figure', {}, drawn, h('figcaption', { text: 'The nearest drawing' })),
        ),
        h('div', { class: 'tc-words' }, h('div', { class: 'tc-heads', attrs: { 'aria-hidden': 'true' } }, h('span', { text: 'What the mirror saw' }), h('span', { text: 'What it means' })), ...findings(got).map(said)),
        h('div', { class: 'tc-acts' }, h('p', { class: 'tc-off', text: 'The camera is off. These pictures stay while you look at the other tabs. They are gone when you close this page.' }), h('div', { class: 'tc-row' }, again, button('Back to the game', toGame))),
        h(
          'div',
          { class: 'tc-note' },
          h('p', {}, h('b', { text: 'The mirror does not diagnose you. ' }), 'It gives the nearest name in a picture book, not a finding about your health. Light, sweets and coffee change the colour, and physicians who look at the same tongue often disagree.'),
          h('p', { text: 'Doctors look at tongues too. A very pale one can go with anaemia, which a blood test shows. A white patch that does not wipe off is something to show a dentist or a doctor.' }),
        ),
      ),
    );
  };
  /** One finding, with its meaning beside it (below it on a phone). */
  const said = (f: Finding): HTMLElement =>
    h(
      'section',
      { class: 'tc-says' },
      h('div', {}, h('h4', {}, h('span', { text: f.part }), f.name), ...f.saw.map((text) => h('p', { text }))),
      h(
        'div',
        {},
        ...f.means.flatMap((m) => [h('p', { class: 'tc-reads', text: `${f.means.length > 1 ? `${NAMES[m.feature].name}. ` : ''}${m.tradition}` }), m.words.length ? h('p', { text: m.words.join(' ') }) : null]),
        f.also.length ? h('p', { text: f.also.join(' ') }) : null,
      ),
    );

  /* ---------------- the camera never runs unseen ---------------- */
  const hidden = () => {
    if (document.visibilityState === 'hidden' && camera) rest('The camera went off because this page was hidden.');
  };
  document.addEventListener('visibilitychange', hidden);
  addEventListener('pagehide', off);
  rest(again ? 'The page was loaded again to let the camera in. Turn the camera on now, and the mirror starts.' : undefined);
  return () => {
    gone = true;
    off();
    document.removeEventListener('visibilitychange', hidden);
    removeEventListener('pagehide', off);
    root.replaceChildren();
  };
}

const mark = (el: HTMLElement, ok: boolean, text: string): void => {
  if (el.textContent !== text) el.textContent = text;
  el.className = ok ? 'is-ok' : '';
};

/** A part of the live picture, made smaller, as pixels. */
function cut(from: HTMLCanvasElement, part: { x: number; y: number; w: number; h: number }, w: number, h2: number): Pixels {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h2;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(from, part.x * from.width, part.y * from.height, part.w * from.width, part.h * from.height, 0, 0, w, h2);
  return g.getImageData(0, 0, w, h2);
}

/** The drawing in the picture book that comes nearest. */
const nearest = (got: Reading): Look => ({ body: got.body.best, coat: got.coat.best, shape: got.cracks === 'yes' ? 'cracks' : got.marks === 'yes' ? 'marks' : 'plain' });

/** A look in one line, for the other tabs: the still, and each finding with what tradition reads from it. */
export function strip({ got, zone, paper }: Taken, open: () => void): HTMLElement {
  return h(
    'button',
    { class: 'tc-kept', attrs: { type: 'button' }, on: { click: open } },
    still(zone, paper),
    h('span', { class: 'tc-kept-title', text: 'Your look in the mirror' }),
    ...inShort(got).map((f) => h('span', { class: 'tc-kept-one' }, h('b', { text: f.name }), h('span', { text: f.reads }))),
    icon('M9 5l7 7-7 7', 18),
  );
}

/** The still, as it came or with the colour of the light divided out. */
function still(zone: Pixels, paper: Paper | null): HTMLCanvasElement {
  const c = h('canvas', { attrs: { width: zone.width, height: zone.height, 'aria-hidden': 'true' } });
  const image = c.getContext('2d')!.createImageData(zone.width, zone.height);
  const gain = paper ? paper.light.map((l) => PAPER / Math.max(l, 1e-4)) : [1, 1, 1];
  for (let i = 0; i < zone.data.length; i += 4) {
    for (let k = 0; k < 3; k++) image.data[i + k] = paper ? toSrgb(Math.min(1, toLinear(zone.data[i + k]) * gain[k])) : zone.data[i + k];
    image.data[i + 3] = 255;
  }
  c.getContext('2d')!.putImageData(image, 0, 0);
  return c;
}

/** The outline and the box, over the live picture. */
function overlay(): { svg: SVGSVGElement; set(paper: boolean, tongue: boolean): void } {
  const ns = 'http://www.w3.org/2000/svg';
  const make = (name: string, attrs: Record<string, string>, text?: string): SVGElement => {
    const el = document.createElementNS(ns, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text) el.textContent = text;
    return el;
  };
  const svg = make('svg', { viewBox: '0 0 100 100', class: 'tc-overlay', 'aria-hidden': 'true' }) as SVGSVGElement;
  const pts: string[] = [];
  const point = (v: number, side: number) => pts.push(`${((ZONE.x + ZONE.w * (0.5 + side * halfWidth(v))) * 100).toFixed(2)} ${((ZONE.y + ZONE.h * v) * 100).toFixed(2)}`);
  const n = 40;
  // more points towards the tip, where the outline turns
  const at = (i: number) => OUTLINE.top + (OUTLINE.tip - OUTLINE.top) * (1 - (1 - i / n) ** 2);
  for (let i = 0; i <= n; i++) point(at(i), -1);
  for (let i = n; i >= 0; i--) point(at(i), 1);
  const d = `M${pts.join('L')}Z`;
  const box = { x: BOX.x * 100, y: BOX.y * 100, w: BOX.w * 100, h: BOX.h * 100 };
  const shade = make('path', { d: `M0 0H100V100H0Z${d}M${box.x} ${box.y}h${box.w}v${box.h}h${-box.w}Z`, fill: 'rgba(8,16,30,0.42)', 'fill-rule': 'evenodd' });
  const tongue = make('path', { d, class: 'tc-line' });
  const paper = make('rect', { x: String(box.x), y: String(box.y), width: String(box.w), height: String(box.h), rx: '1.2', class: 'tc-line' });
  svg.append(
    shade,
    tongue,
    paper,
    make('text', { x: String((ZONE.x + ZONE.w / 2) * 100), y: String(ZONE.y * 100 - 2.5), 'text-anchor': 'middle' }, 'tongue'),
    make('text', { x: String(box.x + box.w / 2), y: String(box.y - 2.5), 'text-anchor': 'middle' }, 'paper'),
  );
  return {
    svg,
    set(p, t) {
      paper.classList.toggle('is-ok', p);
      tongue.classList.toggle('is-ok', t);
    },
  };
}
