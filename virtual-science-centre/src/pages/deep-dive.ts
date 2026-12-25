// The deep dive: down into the sea in a one-person submarine, seen from the side. The student steers with the keys,
// by dragging, or with arrows on the screen, and sweeps the lamp to find the animals of the deep. The rules and
// every figure are in deep-dive/model.ts, the picture in deep-dive/scene.ts. Going too deep bends the hull and
// then crushes it; a deep-sea fish caught on the way comes up with the submarine, and Dr Kavitha explains.
import './deep-dive.css';
import { clamp } from '../core/math';
import { fill, h, icon, isTouch } from '../ui/dom';
import type { Voice } from '../ui/sound';
import { portrait } from './deep-dive/animals';
import { along, ANIMALS, crushText, DiveModel, flexAt, HULL, inMPa, KAVITHA, strainAt, temperature, waterPressure, zoneAt, ZONES, type Animal, type AnimalId, type DiveEvent, type Steer } from './deep-dive/model';
import { DiveScene } from './deep-dive/scene';
import type { Page, PageApi } from './types';

/** the logbook goes on from one dive to the next, until the game is closed */
const LOGBOOK = new Set<AnimalId>();

const ARROWS = { up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7', left: 'M19 12H5M12 5l-7 7 7 7', right: 'M5 12h14M12 5l7 7-7 7' } as const;
type Way = keyof typeof ARROWS;
const WAYS = Object.keys(ARROWS) as Way[];
const KEYS: Record<string, Way> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const BOOK = 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 0 2 0h13M9 7h6M9 11h6';

/** marks on the depth gauge: the scale is squeezed towards the bottom, as the picture is */
const GAUGE: [number, number][] = [[0, 0], [200, 0.17], [1000, 0.44], [2000, 0.72], [HULL.buckle, 0.82], [HULL.gauge, 1]];
const onGauge = (depth: number): string => `${(along(GAUGE, depth) * 100).toFixed(2)}%`;

const NOISES = ['creak', 'groan', 'creeeak', 'crack', 'grrrind'];
const ZONE_LINES: Record<string, string> = {
  sunlit: 'Daylight reaches down here.',
  twilight: 'The daylight fades. Sweep your lamp to find what lives here.',
  midnight: 'No daylight reaches here. Only your lamp and some of the animals make light.',
  abyss: '',
};

/** how the picture differs from a real dive: said at the start, and again in the logbook */
const SCALE = 'The dive is speeded up, and the animals are not drawn to one scale. The depth gauge is right.';

export const page: Page = {
  title: 'The deep dive',
  full: true,
  render(body, api) {
    const model = new DiveModel(LOGBOOK);
    const canvas = h('canvas', { class: 'dive-view', attrs: { role: 'img', 'aria-label': 'The sea from the side, with your small submarine in it' } });
    const touch = isTouch();

    // the instruments
    const depth = h('strong', { text: '0 m' });
    const pressure = h('strong', { text: inMPa(0) });
    const warmth = h('strong', { text: '' });
    const dials = h(
      'div',
      { class: 'dive-dials' },
      h('div', {}, h('span', { text: 'Depth' }), depth),
      h('div', {}, h('span', { text: 'Water pressure' }), pressure),
      h('div', {}, h('span', { text: 'Temperature' }), warmth),
    );
    const needle = h('i', { class: 'dive-needle' });
    const mark = (at: number, text: string, cls = '') => {
      const el = h('span', { class: `dive-tick ${cls}`, text });
      el.style.top = onGauge(at);
      return el;
    };
    const band = (from: number, to: number, cls: string) => {
      const el = h('b', { class: cls });
      el.style.top = onGauge(from);
      el.style.height = `calc(${onGauge(to)} - ${onGauge(from)})`;
      return el;
    };
    const gauge = h(
      'div',
      { class: 'dive-gauge', attrs: { 'aria-hidden': 'true' } },
      h('div', { class: 'dive-bar' }, band(0, HULL.design, 'is-green'), band(HULL.design, HULL.buckle, 'is-amber'), band(HULL.buckle, HULL.gauge, 'is-red'), needle),
      mark(0, '0 m'),
      mark(85, 'Sunlit zone', 'is-zone'),
      mark(200, '200 m'),
      mark(560, 'Twilight zone', 'is-zone'),
      mark(1000, '1000 m'),
      mark(1460, 'Midnight zone', 'is-zone'),
      mark(HULL.design, `${HULL.design}\u00a0m, the hull’s limit`, 'is-limit'),
      mark(HULL.gauge, 'The abyss begins at 4000\u00a0m', 'is-zone is-last'),
    );

    // words that come and go
    const warn = h('div', { class: 'dive-warn', attrs: { role: 'status', 'aria-live': 'assertive' } });
    const zone = h('div', { class: 'dive-zone', attrs: { role: 'status', 'aria-live': 'polite' } });
    const help = h(
      'div',
      { class: 'dive-help' },
      h('p', { text: touch ? 'Drag anywhere to steer, or hold the arrows. The lamp points where you drag.' : 'Steer with the arrow keys or W A S D, or hold the mouse button and drag. The lamp follows the mouse.' }),
      h('p', { text: 'Keep an animal in the light for one second to write it in your logbook.' }),
      h('p', { class: 'dive-small', text: SCALE }),
    );

    // the logbook: a strip with the last find, and the whole book behind its button
    const count = h('span', {});
    const bookButton = h('button', { class: 'vsc-btn dive-book-btn', attrs: { type: 'button', 'data-test': 'dive-logbook' }, on: { click: () => openBook(true) } }, icon(BOOK, 22), count);
    const card = h('div', { class: 'dive-card', attrs: { role: 'status', 'aria-live': 'polite', hidden: true } });
    const strip = h('div', { class: 'dive-strip' }, bookButton, card);
    const book = h('div', { class: 'dive-book', attrs: { hidden: true, role: 'dialog', 'aria-label': 'Logbook' } });
    const out = h('button', { class: 'vsc-btn is-primary dive-out', text: 'Climb out', attrs: { type: 'button', 'data-test': 'dive-out' }, on: { click: () => climbOut() } });

    // arrows to hold, for touch
    const held = new Set<string>();
    const pad = h('div', { class: 'dive-pad', attrs: { hidden: !touch } });
    for (const w of WAYS) {
      const b = h('button', { class: `dive-arrow is-${w}`, attrs: { type: 'button', 'aria-label': `Go ${w}`, 'data-test': `dive-${w}` } }, icon(ARROWS[w], 26));
      const down = (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        b.setPointerCapture(e.pointerId);
        held.add(`pad ${w}`);
      };
      const up = () => held.delete(`pad ${w}`);
      b.addEventListener('pointerdown', down);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(type, up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      pad.append(b);
    }

    const root = h('div', { class: 'dive' }, canvas, gauge, h('div', { class: 'dive-top' }, dials, warn, zone), help, out, pad, strip, book);
    // so that a test in the browser can look at the dive and set it going from any depth
    Object.assign(root, { dive: model });
    fill(body, root);

    const scene = new DiveScene(canvas, model, api.reducedMotion);
    const fit = () => scene.resize(root.clientWidth, root.clientHeight);
    const watcher = new ResizeObserver(fit);
    watcher.observe(root);
    fit();

    /* ---------------------------------------------------------------- steering */

    const pointer = { x: 0, y: 0, down: false, id: -1, moved: -10, mouse: false };
    let clock = 0;
    const at = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
      pointer.moved = clock;
      pointer.mouse = e.pointerType === 'mouse';
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (pointer.down) return;
      at(e);
      pointer.down = true;
      pointer.id = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      if (e.pointerType !== 'mouse') pad.hidden = false;
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointer.down || e.pointerId === pointer.id) at(e);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, (e) => {
      if (e.pointerId === pointer.id) [pointer.down, pointer.id] = [false, -1];
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    const onKey = (e: KeyboardEvent) => {
      const way = KEYS[e.code];
      if (e.type === 'keyup') return void held.delete(e.code);
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!book.hidden) {
        if (e.code === 'KeyL') openBook(false);
        return;
      }
      if (way) {
        held.add(e.code);
        e.preventDefault();
        e.stopPropagation();
      } else if (e.code === 'KeyL' && !e.repeat) openBook(true);
      else if (e.code === 'KeyE' && !e.repeat && !out.hidden) climbOut();
    };
    const let_go = () => {
      held.clear();
      pointer.down = false;
    };
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', onKey, true);
    addEventListener('blur', let_go);

    const steer: Steer = { x: 0, y: 0, aim: null };
    const readSteer = (): Steer => {
      const on = (w: Way) => (held.has(`pad ${w}`) || Object.keys(KEYS).some((k) => KEYS[k] === w && held.has(k)) ? 1 : 0);
      steer.x = on('right') - on('left');
      steer.y = on('down') - on('up');
      steer.aim = null;
      const [wx, wy] = scene.toWorld(pointer.x, pointer.y);
      const dx = wx - model.x;
      const dy = wy - model.y;
      const far = Math.hypot(dx, dy);
      if (pointer.down && !steer.x && !steer.y && far > 12) {
        const pull = clamp((far - 12) / 110, 0, 1);
        steer.x = (dx / far) * pull;
        steer.y = (dy / far) * pull;
      }
      // the lamp turns to the pointer while it is in use, and to the way ahead when only the keys are
      const steering = held.size > 0;
      if (far > 34 && (pointer.down || (pointer.mouse && clock - pointer.moved < (steering ? 1.2 : 30)))) steer.aim = Math.atan2(wy - model.lampY, wx - model.x);
      return steer;
    };

    /* ---------------------------------------------------------------- noises */

    let voices: { hum: Voice; groan: Voice; rush: Voice } | null = null;
    let groaning = 0;
    const listen = (dt: number) => {
      if (model.phase !== 'dive' || !book.hidden) return hush();
      voices ??= { hum: api.voice('sine', 58), groan: api.voice('sawtooth', 70), rush: api.voice('noise', 260) };
      groaning = Math.max(0, groaning - dt * 1.7);
      const bend = flexAt(model.depth);
      const speed = Math.hypot(model.vx, model.vy) / 260;
      voices.hum.set(0.05 + 0.09 * speed, 54 + 26 * speed);
      voices.groan.set(groaning * (0.05 + 0.24 * bend) * (0.6 + 0.4 * Math.sin(clock * 47)), 58 + 46 * bend + 30 * groaning * Math.sin(clock * 9));
      voices.rush.set(0.03 * speed + 0.16 * bend, 220 + 500 * bend);
    };
    const hush = () => {
      if (!voices) return;
      voices.hum.stop();
      voices.groan.stop();
      voices.rush.stop();
      voices = null;
    };

    /* ---------------------------------------------------------------- what happens */

    let warnFor = 0;
    let zoneFor = 0;
    let cardFor = 0;
    let noise = 0;
    let gone = false;
    const tell = (text: string, tone: 'amber' | 'red' | 'calm', seconds = Infinity) => {
      warn.textContent = text;
      warn.dataset.tone = tone;
      warnFor = seconds;
    };
    const happens: Partial<Record<DiveEvent, () => void>> = {
      zone() {
        const z = zoneAt(model.depth);
        fill(zone, h('strong', { text: `${z.name}, ${z.from} to ${z.to} m` }), h('span', { text: ZONE_LINES[z.id] }));
        zoneFor = 6;
        api.sound('whoosh');
      },
      near() {
        tell(`This submarine is built for ${HULL.design} m. You are close to that.`, 'amber', 6);
        api.sound('ping');
      },
      limit() {
        tell(`Deeper than ${HULL.design} m. The water is bending the hull inwards. Go up.`, 'amber');
        api.sound('wrong');
        scene.jolt(0.6);
      },
      buckle() {
        tell('The hull is buckling. Go up now.', 'red');
        api.sound('wrong');
        scene.jolt(1);
      },
      eased() {
        if (model.depth >= HULL.design) tell(`Still deeper than ${HULL.design} m. Go up.`, 'amber');
        else if (warnFor === Infinity) tell('The hull holds again. The dents stay.', 'calm', 5);
      },
      creak() {
        groaning = 1;
        scene.word(NOISES[noise++ % NOISES.length]);
        scene.jolt(0.35 + flexAt(model.depth) * 0.6);
      },
      rivet() {
        scene.rivet(model.x + (noise % 2 ? -22 : 14), model.y - 14);
        api.sound('tick');
        scene.word('ping');
      },
      caught() {
        api.sound('thud');
        scene.jolt(0.8);
        tell('A fish is caught in the bent rail. The hull is bending. Go up.', model.depth >= HULL.buckle ? 'red' : 'amber');
      },
      burst() {
        api.sound('pop');
        scene.pop(model.x - 14 * model.face, model.y - 40);
        tell('The fish’s swim bladder has burst.', 'calm', 30);
      },
      surface() {
        api.sound('splash');
        scene.puff(model.x, 14, 20, 50, 0.6);
      },
      found() {
        const a = model.last!;
        LOGBOOK.add(a.id);
        api.sound('find');
        show(a);
      },
      full() {
        api.did('dive-logbook');
      },
      crush() {
        hush();
        api.did('dive-imploded');
        api.sound('thud');
        scene.jolt(1.6);
        warn.textContent = '';
        help.hidden = true;
        root.classList.add('is-crushed');
      },
      over() {
        gameOver();
      },
    };

    const picture = (id: AnimalId, w: number, hgt: number): HTMLCanvasElement => {
      const el = h('canvas', { attrs: { 'aria-hidden': 'true' } });
      const k = Math.min(2, devicePixelRatio || 1);
      el.width = w * k;
      el.height = hgt * k;
      el.style.width = `${w}px`;
      el.style.height = `${hgt}px`;
      const c = el.getContext('2d')!;
      c.scale(k, k);
      portrait(c, id, w, hgt);
      return el;
    };
    const lived = (a: Animal): string => `Found at about ${a.depth} m`;
    const show = (a: Animal) => {
      fill(card, picture(a.id, 112, 64), h('div', {}, h('strong', { text: a.name }), h('span', { class: 'dive-at', text: lived(a) }), h('p', { text: a.line })));
      card.hidden = false;
      cardFor = 11;
      tally();
    };
    const tally = () => {
      count.textContent = `Logbook ${model.found.size} of ${ANIMALS.length}`;
      bookButton.setAttribute('aria-label', `Open the logbook. ${model.found.size} of ${ANIMALS.length} animals found.`);
    };

    function openBook(open: boolean): void {
      if (model.phase !== 'dive') return;
      let_go();
      book.hidden = !open;
      if (!open) {
        bookButton.focus({ preventScroll: true });
        return;
      }
      hush();
      api.sound('open');
      const shut = h('button', { class: 'vsc-btn is-primary', text: 'Back to the dive', attrs: { type: 'button', 'data-test': 'dive-book-close' }, on: { click: () => openBook(false) } });
      fill(
        book,
        h('div', { class: 'dive-book-head' }, h('h3', { text: `Logbook: ${model.found.size} of ${ANIMALS.length} animals` }), shut),
        h(
          'ol',
          {},
          ...ANIMALS.map((a) => {
            if (model.found.has(a.id)) return h('li', {}, picture(a.id, 132, 76), h('div', {}, h('strong', { text: a.name }), h('span', { class: 'dive-at', text: `${lived(a)}, ${a.size}` }), h('p', { text: a.line })));
            const z = ZONES.find((q) => a.depth < q.to)!;
            return h('li', { class: 'is-blank' }, h('div', { class: 'dive-blank', text: '?' }), h('div', {}, h('strong', { text: 'Not found yet' }), h('span', { class: 'dive-at', text: a.onBed ? `${z.name}, on the seabed` : z.name })));
          }),
        ),
        h('p', { class: 'dive-scale', text: SCALE }),
      );
      shut.focus({ preventScroll: true });
    }

    function climbOut(): void {
      if (gone || !model.atSurface) return;
      gone = true;
      if (model.deepest >= 200) api.did('dive-surfaced');
      api.close();
    }

    /** With a burst fish in the rail, Dr Kavitha comes running once the page has closed. */
    function explain(): void {
      api.did('dive-trapped-fish');
      api.fetch({ npc: KAVITHA.npc, path: KAVITHA.path, lines: KAVITHA.lines, done: () => api.open('deep-dive-why') });
    }

    function gameOver(): void {
      const again = h('button', { class: 'vsc-btn is-primary', text: 'Start again at the gate', attrs: { type: 'button', 'data-test': 'dive-again' }, on: { click: restart } });
      root.append(h('div', { class: 'dive-over', attrs: { role: 'alertdialog', 'aria-label': 'Game over' } }, h('h2', { text: 'Game over' }), h('p', { text: crushText() }), again));
      again.focus({ preventScroll: true });
    }
    function restart(): void {
      if (gone) return;
      gone = true;
      api.respawn();
    }

    /* ---------------------------------------------------------------- the loop */

    let frame = 0;
    let last = performance.now();
    let told = '';
    tally();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (!book.hidden) return;
      clock += dt;
      model.update(dt, readSteer());
      for (const e of model.events) happens[e]?.();
      listen(dt);
      scene.draw(dt);

      const d = model.phase === 'dive' ? model.depth : HULL.crush;
      const text = `${Math.round(d)}`;
      if (text !== told) {
        told = text;
        depth.textContent = `${text} m`;
        pressure.textContent = inMPa(waterPressure(Math.round(d)));
        warmth.textContent = `about ${Math.round(temperature(d))} °C`;
        needle.style.top = onGauge(Math.min(d, HULL.gauge));
        root.dataset.strain = strainAt(d);
      }
      warn.classList.toggle('is-on', !!warn.textContent && (warnFor -= dt) > 0);
      zone.classList.toggle('is-on', (zoneFor -= dt) > 0 && !warn.classList.contains('is-on'));
      if (!card.hidden && (cardFor -= dt) <= 0) card.hidden = true;
      help.classList.toggle('is-off', model.deepest > 25 || !card.hidden);
      const free = model.atSurface && (model.fish !== 'burst' || model.fishClock > 1.4);
      if (out.hidden === free) out.hidden = !free;
    };
    out.hidden = false;
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      hush();
      watcher.disconnect();
      removeEventListener('keydown', onKey, true);
      removeEventListener('keyup', onKey, true);
      removeEventListener('blur', let_go);
      // closed with the cross instead of a button: the dive still ends the way it ended
      if (model.phase !== 'dive' && !gone) setTimeout(() => api.respawn(), 0);
      else if (model.phase === 'dive' && model.fish === 'burst') explain();
    };
  },
} satisfies Page & { render(body: HTMLElement, api: PageApi): () => void };
