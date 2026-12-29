// The station interface, one view for each phase of a run:
// question (the why question over the scene) -> try (live figures and controls while the student works in the world)
// -> explain (a side panel with the explanation and diagram) -> check (one question at a time) -> stamp.
import type { Vector3 } from 'three';
import type { StationRun } from '../app/game';
import type { Reward } from '../game/rules';
import type { SimControl, SimLabel, SimReadout } from '../stations/sims/types';
import { Hands } from '../stations/hands';
import { notesFor, type NoteLink } from '../stations/notes';
import { optionOrder } from '../stations/order';
import { readNumber, type Check, type Station } from '../stations/types';
import { ButtonRow } from './button-row';
import { Closer, PRESS, type Room } from './closer';
import { spread, type Place } from './declutter';
import { fill, h, holdToStep, icon, isTouch } from './dom';
import { ICON } from './icons';
import { partOf, tintOf } from './places';
import type { UiShell } from './shell';
import './station.css';
import type { UiDeps } from './types';

const DIAGRAMS = import.meta.glob('../stations/diagrams/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const diagram = (file?: string): string | null => (file ? (Object.entries(DIAGRAMS).find(([path]) => path.endsWith('/' + file))?.[1] ?? null) : null);

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** width over height of the picture that every exhibit fits in */
const WIDE = 1.55;
/** how much of an upright phone's height the panel may take while the student works, before the buttons go into one sliding row and then the hint gives way */
const PANEL_MOST = 0.46;
/** on an upright phone: how near a side of the screen, in pixels, what the student takes hold of may be, and how far the picture shrinks at most to bring it in */
const SIDE = 26;
const LEAST = 0.55;

/** how long the tip on looking closer stays, in seconds */
const TIP = 7;

/** Keep each number on the same line as its unit, so a line never ends "300" with "N m" carried over. Only spaces change. */
const units = (text: string): string => text.replace(/(\d) (?=\p{L})/gu, '$1\u00a0').replace(/\bN m\b/g, 'N\u00a0m');

/** One of the owner's notes, opened beside the museum so that the visit is not lost. */
const noteLink = (n: NoteLink): HTMLElement =>
  h('li', {}, h('a', { attrs: { href: n.url, target: '_blank', rel: 'noopener' } }, h('strong', { text: n.title }), h('span', { text: n.kind })));

/** The stamp's ink drawing: a double ring with the centre's name round the edge and a tick in the middle. */
function stampArt(station: Station): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'st-ink-art');
  svg.setAttribute('aria-hidden', 'true');
  const subject = station.syllabus[0]?.subject.toUpperCase() ?? 'SCIENCE';
  svg.innerHTML = `
    <defs>
      <path id="st-arc-top" d="M 30 100 A 70 70 0 0 1 170 100"/>
      <path id="st-arc-bottom" d="M 22 100 A 78 78 0 0 0 178 100"/>
    </defs>
    <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="5"/>
    <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="52" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="2 5"/>
    <text font-size="17" font-weight="800" letter-spacing="3" fill="currentColor" text-anchor="middle"><textPath href="#st-arc-top" startOffset="50%">SCIENCE CENTRE</textPath></text>
    <text font-size="14" font-weight="700" letter-spacing="4" fill="currentColor" text-anchor="middle"><textPath href="#st-arc-bottom" startOffset="50%">${subject} · STATION</textPath></text>
    <path d="M72 102l20 20 38-44" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg;
}

export function mount(shell: UiShell, { game, input, store }: UiDeps): void {
  /* ---------------- the fixed pieces ---------------- */
  const eyebrow = h('span', { class: 'st-eyebrow' });
  const question = h('h2', { class: 'st-question vsc-display', attrs: { 'data-test': 'station-question' } });
  const caption = h('header', { class: 'st-cap' }, eyebrow, question);
  const leave = h('button', { class: 'st-leave vsc-glass', attrs: { type: 'button', 'data-test': 'station-leave', title: 'Leave the station (Esc)' }, on: { click: () => game.leaveStation() } }, icon(ICON.leave, 20), h('span', { text: 'Leave' }));
  // looking closer: the button, for whoever cannot pinch or turn a wheel, and once a word on how it is done with the fingers
  const closerText = h('span', { text: 'Look closer' });
  const closerIcon = h('i', {}, icon(ICON.closer, 22));
  const nearer = h('button', { class: 'st-closer vsc-glass', attrs: { type: 'button', hidden: true, 'data-test': 'station-closer' }, on: { click: () => press(), keydown: (e) => steer(e) } }, closerIcon, closerText);
  const tip = h('p', { class: 'st-tip vsc-glass', attrs: { hidden: true, 'data-test': 'station-tip' }, text: 'Pinch to look closer, then drag to look about' });
  const tags = h('div', { class: 'st-tags', attrs: { 'aria-hidden': 'true' } });
  const dock = h('div', { class: 'st-dock vsc-card', attrs: { tabindex: -1 } });
  const side = h('aside', { class: 'st-side vsc-card', attrs: { tabindex: -1 } });
  const stamp = h('div', { class: 'st-stamp' });
  const root = h('section', { class: 'st', attrs: { hidden: true, 'aria-label': 'Station', 'data-test': 'station' } }, tags, caption, leave, nearer, tip, dock, side, stamp);
  shell.stage.append(root);

  root.addEventListener('keydown', (e) => {
    // Esc while typing an answer (the game's own key handling stands aside for text fields)
    if (e.key === 'Escape' && e.target instanceof HTMLInputElement) game.leaveStation();
  });

  /* ---------------- state for the run on screen ---------------- */
  let runId = '';
  let key = '';
  let wasSolved = false;
  /** wrong options already tried, for each check */
  let tried: Set<number>[] = [];
  let lastNote: { index: number; text: string } | null = null;
  let tagEls = new Map<string, { el: HTMLElement; text: HTMLElement; sub: HTMLElement; x: number; y: number; w: number; h: number }>();
  // pieces of the try view that change while the student works
  let tiles: { value: HTMLElement; label: HTMLElement; box: HTMLElement; text: string; name: string; tone: string }[] = [];
  let controls: { button: HTMLButtonElement; id: string; label: string }[] = [];
  /** holds the figures and the task */
  let figures: HTMLElement | null = null;
  let hint: HTMLElement | null = null;
  let hintText = '';
  let go: HTMLButtonElement | null = null;
  let row: ButtonRow | null = null;
  /** holds what a station shows of its own above the buttons (StationSim.panel) */
  let own: HTMLElement | null = null;
  const at = { x: 0, y: 0 };
  /** where the figures and buttons begin when they stand beside the exhibit (a phone on its side), 0 when they lie below it */
  let beside = 0;
  /** the width the tags over the exhibit have: a longer one goes on to a second line */
  let room = 0;
  /** the panel's height when the view was last framed, and the wait before a panel that has shrunk moves the view back */
  let framed = 0;
  let later = 0;
  /** the size of the screen when the buttons went into one sliding row, for they stay so until it changes */
  let slidAt = { w: 0, h: 0 };
  /** the height the hint needs, kept from when it was last on the page */
  let hintNeeds = 0;
  /** on an upright phone: how far the picture is shrunk for what is to be taken hold of (1 not at all), and when that was last looked at */
  let drawnIn = 1;
  let looked = 0;
  /** how the picture lies when the whole exhibit is shown, how much closer the student looks, and the view of the exhibit when they began to */
  let rest = { x: 0, y: 0, zoom: 1 };
  const closer = new Closer();
  let looking: { position: Vector3; target: Vector3 } | null = null;
  let tipTimer = 0;
  /** the part of the screen the panels leave free: its middle and half its size */
  let free: Room = { x: 0, y: 0, w: 1, h: 1 };

  const button = (label: string, test: string, fn: () => void, cls = 'vsc-btn', path?: string, before = false) =>
    h('button', { class: cls, attrs: { type: 'button', 'data-test': test }, on: { click: fn } }, before && path ? icon(path, 18) : null, h('span', { text: label }), !before && path ? icon(path, 18) : null);

  /** Put the picture where it belongs now: gliding, or at once under a finger. */
  function lay(now = false): void {
    const at = closer.lie(rest, root.clientWidth, root.clientHeight);
    game.setViewShift(at.x, at.y, at.zoom, now);
    const on = closer.on;
    const shot = game.run?.sim?.shot;
    if (!on) looking = null;
    else if (!looking && shot) looking = { position: shot.position.clone(), target: shot.target.clone() };
    if (nearer.classList.contains('is-on') !== on || !nearer.title) {
      nearer.classList.toggle('is-on', on);
      fill(closerIcon, icon(on ? ICON.wider : ICON.closer, 22));
      closerText.textContent = on ? 'Whole exhibit' : 'Look closer';
      nearer.title = on ? 'Show the whole exhibit again' : 'Look closer: pinch, turn the wheel or press here, then drag to look about';
      nearer.setAttribute('aria-label', closerText.textContent);
    }
    if (on) known();
  }

  /** The student has found out how to look closer: the tip is not needed any more. */
  function known(): void {
    window.clearTimeout(tipTimer);
    tip.hidden = true;
    if (store.data.settings.knowsCloser) return;
    store.data.settings.knowsCloser = true;
    store.save();
  }

  function press(): void {
    if (closer.on) closer.back();
    else {
      closer.back();
      closer.grow(PRESS, free.x, free.y);
    }
    lay();
  }

  /** The same with the keys, while the button has the focus: the arrows look about, + and - go closer and back. */
  function steer(e: KeyboardEvent): void {
    const by = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (by) closer.slide(by[0], by[1]);
    else if (e.key === '+' || e.key === '=') closer.grow(1.3, free.x, free.y);
    else if (e.key === '-') closer.grow(1 / 1.3, free.x, free.y);
    else return;
    e.preventDefault();
    lay();
  }

  /** While the student works, the scene also answers to two fingers, the wheel and a drag beside the parts. */
  function offerCloser(on: boolean): void {
    nearer.hidden = !on;
    window.clearTimeout(tipTimer);
    tip.hidden = !(on && isTouch() && !store.data.settings.knowsCloser);
    if (!tip.hidden) tipTimer = window.setTimeout(known, TIP * 1000);
    input.view = on
      ? {
          begin: () => Hands.working?.letGo(),
          slide: (dx, dy) => {
            if (!closer.on) return;
            closer.slide(dx, dy);
            lay(true);
          },
          grow: (by, x, y) => {
            const r = root.getBoundingClientRect();
            closer.grow(by, x - r.left, y - r.top);
            lay(true);
          },
        }
      : null;
  }

  /** The exhibit shows itself from somewhere else now (a sub-station, a close-up of its own): the student sees the whole of that first. */
  function lookBack(): void {
    const shot = game.run?.sim?.shot;
    // (a seat on the exhibit carries the student along, as under the helicopter: the picture goes with them)
    if (!looking || !shot || game.run?.sim?.seat) return;
    if (looking.target.distanceTo(shot.target) < 0.35 && looking.position.distanceTo(shot.position) < 0.5) return;
    closer.back();
    lay();
  }

  /** Slide the 3D view so the experiment stays in the part of the screen the panels leave free. */
  function frameScene(): void {
    const W = root.clientWidth;
    const H = root.clientHeight;
    let dx = 0;
    let dy = 0;
    let zoom = 1;
    beside = 0;
    window.clearTimeout(later);
    const phase = root.dataset.phase;
    fitPanel();
    framed = dock.offsetHeight;
    if (phase === 'explain' || phase === 'check') {
      const r = side.getBoundingClientRect();
      if (r.width < W * 0.7) dx = (W - r.left) / 2;
      else dy = (H - r.top) / 2;
    } else if (phase === 'question' || phase === 'try') {
      const r = dock.getBoundingClientRect();
      beside = (r.left + r.right) / 2 > W * 0.6 ? r.left - root.getBoundingClientRect().left : 0;
      if (beside) {
        dx = (W - beside) / 2;
        // the exhibit's view was made for a wide picture: step back until its sides fit beside the panel
        zoom = Math.min(1, beside / H / WIDE);
      } else if (phase === 'try' && H > W) {
        // a screen held upright: the exhibit goes in the middle of what is free between the question and the panel, and
        // is seen from further back where that is too low for it (places at rest, not where they slide in from)
        const top = leave.offsetTop + caption.offsetHeight;
        const free = dock.offsetTop - top;
        dy = H / 2 - (top + free / 2);
        drawnIn = drawIn();
        looked = performance.now();
        zoom = Math.min(drawnIn, Math.max(0.6, (free * WIDE) / W));
      } else dy = (H - r.top) / 2;
    }
    rest = { x: dx, y: Math.min(dy, H * 0.3), zoom };
    // what the panels leave: beside the dock or above it, and below the question
    const top = leave.offsetTop + caption.offsetHeight;
    const foot = beside ? H : dock.offsetTop || H;
    const wide = beside || W;
    free = { x: wide / 2, y: (top + foot) / 2, w: wide / 2, h: Math.max(1, (foot - top) / 2) };
    closer.fit(free);
    lay();
  }

  /** How far the picture must shrink on an upright phone so that everything to take hold of is clear of its sides: 1 if it is so already. */
  function drawIn(): number {
    const W = root.clientWidth;
    const H = root.clientHeight;
    const shot = game.run?.sim?.shot;
    if (!shot || !Hands.working) return 1;
    const free = dock.offsetTop - leave.offsetTop - caption.offsetHeight;
    const span = Hands.working.span(shot, W / H, (1.1 * free) / H);
    return span ? Math.min(1, Math.max(LEAST, (1 - (2 * SIDE) / W) / span)) : 1;
  }

  /** Looked at now and then while the student works, for things to take hold of come and go: the picture shrinks at once, and grows again only for a good deal more. */
  function keepIn(): void {
    if (closer.on || root.clientHeight <= root.clientWidth || performance.now() - looked < 500) return;
    looked = performance.now();
    if (Hands.working?.held) return;
    const z = drawIn();
    if (z < drawnIn - 0.02 || z > drawnIn * 1.12) frameScene();
  }

  /** On an upright phone the panel must leave the exhibit its room: where it takes too much, the buttons go into one row that slides sideways, and where that is not enough, the hint goes. */
  function fitPanel(): void {
    const [W, H] = [root.clientWidth, root.clientHeight];
    const upright = root.dataset.phase === 'try' && H > W;
    const slide = (on: boolean): void => {
      dock.classList.toggle('is-sliding', on);
      if (row) row.sliding = on;
      slidAt = { w: W, h: H };
    };
    if (dock.classList.contains('is-sliding') && (!upright || W !== slidAt.w || H > slidAt.h * 1.2)) slide(false);
    if (upright && !dock.classList.contains('is-sliding') && dock.offsetHeight > H * PANEL_MOST) slide(true);
    const tight = dock.classList.contains('is-tight');
    if (hint && !tight && hint.offsetHeight) hintNeeds = hint.offsetHeight + 8;
    if (upright && !tight && dock.offsetHeight > H * PANEL_MOST) dock.classList.add('is-tight');
    else if (tight && (!upright || dock.offsetHeight + hintNeeds < H * (PANEL_MOST - 0.03))) dock.classList.remove('is-tight');
  }

  /* ---------------- question ---------------- */
  function drawQuestion(run: StationRun): void {
    fill(
      dock,
      h('div', { class: 'st-try' }, h('span', { class: 'vsc-eyebrow', text: 'Try it' }), h('p', { class: 'st-tryit', text: units(run.station.tryIt) })),
      h('div', { class: 'st-actions' }, button('Start', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next)),
    );
    dock.querySelector<HTMLElement>('.st-go')?.focus({ preventScroll: true });
  }

  /* ---------------- try ---------------- */
  function drawTry(run: StationRun): void {
    const sim = run.sim;
    if (!sim) return;
    figures = h('div', { class: 'st-tiles', attrs: { 'aria-live': 'polite', 'data-test': 'station-readout' } });
    drawTiles(sim.readout());
    row = new ButtonRow(() => game.reducedMotion);
    drawControls(sim.controls());
    own = h('div', { class: 'st-own' });
    fill(own, sim.panel);
    hintText = sim.hint();
    hint = h('p', { class: 'st-hint', attrs: { 'aria-live': 'polite', 'data-test': 'station-hint' }, text: hintText });
    go = button('Continue', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next);
    go.disabled = true;
    go.setAttribute('aria-label', 'Continue');
    fill(
      dock,
      figures,
      own,
      h('div', { class: 'st-actions' }, row.el, hint, h('div', { class: 'st-last' }, go)),
    );
    wasSolved = false;
    dock.classList.remove('is-tight', 'is-sliding');
    dock.focus({ preventScroll: true });
  }

  function drawTiles(list: SimReadout[]): void {
    tiles = list.map((r) => {
      const value = h('strong', { class: 'st-tile-value vsc-num', text: units(r.value) });
      const label = h('span', { class: 'st-tile-label', text: r.label });
      const box = h('div', { class: r.label === 'Your task' ? 'st-tile is-task' : 'st-tile' }, label, value);
      return { value, label, box, text: r.value, name: r.label, tone: '' };
    });
    if (figures) fill(figures, ...tiles.map((t) => t.box));
  }

  function drawControls(list: SimControl[]): void {
    controls = list.map((c, i) => {
      const arrow = c.icon ?? (c.main ? 'none' : i === 0 ? 'left' : 'right');
      const b = button(c.label, `sim-${c.id}`, () => {}, c.main ? 'vsc-btn is-primary st-ctl is-main' : 'vsc-btn st-ctl', arrow === 'none' ? undefined : ICON[arrow], arrow === 'left');
      b.classList.toggle('is-plain', !c.icon);
      holdToStep(b, () => game.run?.sim?.controls().find((o) => o.id === c.id && !o.disabled)?.run());
      return { button: b, id: c.id, label: c.label };
    });
    if (row) fill(row.buttons, ...controls.map((c) => c.button));
  }

  /** Runs every frame while the student works: only touches the page where something changed. */
  function patchTry(run: StationRun): void {
    const sim = run.sim;
    if (!sim) return;
    const shown = sim.readout();
    // a figure that comes in on the way gets a place of its own, so that the task below it is never pushed out
    if (shown.length !== tiles.length) drawTiles(shown);
    shown.forEach((r, i) => {
      const t = tiles[i];
      if (!t) return;
      if (t.text !== r.value) {
        t.text = r.value;
        t.value.textContent = units(r.value);
      }
      if (t.name !== r.label) {
        t.name = r.label;
        t.label.textContent = r.label;
      }
      const tone = r.tone ?? '';
      if (t.tone !== tone) {
        t.tone = tone;
        t.box.classList.toggle('is-ok', tone === 'ok');
      }
    });
    const now = sim.controls();
    const mine = sim.panel ?? null;
    // an experiment may change what there is to do, as when the student sits down on the seesaw or the grill comes after the burgers
    if ((own?.firstElementChild ?? null) !== mine || now.map((c) => c.id).join() !== controls.map((c) => c.id).join()) {
      const had = dock.contains(document.activeElement);
      drawControls(now);
      if (own) fill(own, mine);
      if (had) dock.focus({ preventScroll: true });
      frameScene();
    }
    let other = false;
    for (const c of controls) {
      const live = now.find((n) => n.id === c.id);
      const off = !live || !!live.disabled;
      if (c.button.disabled !== off) {
        c.button.disabled = off;
        other = true;
      }
      // a control may change what it says as the experiment moves on, e.g. "Let go" after "Pull back"
      if (live && live.label !== c.label) {
        c.label = live.label;
        const text = c.button.querySelector('span');
        if (text) text.textContent = live.label;
      }
    }
    if (other) row?.follow();
    // the help line follows the student's progress
    const help = sim.hint();
    if (hint && help !== hintText) {
      hintText = help;
      hint.textContent = help;
    }
    const solved = sim.solved;
    if (go && go.disabled === solved) go.disabled = !solved;
    if (solved !== wasSolved) {
      wasSolved = solved;
      dock.classList.toggle('is-solved', solved);
      if (solved) shell.sound('right');
    }
    placeTags(sim.labels?.() ?? []);
  }

  function placeTags(list: SimLabel[]): void {
    const seen = new Set<string>();
    // where the question sits, so a tag that would slide under it stops just below it instead
    const frame = list.length ? root.getBoundingClientRect() : null;
    const cap = frame ? caption.getBoundingClientRect() : null;
    const wide = Math.round(beside || (frame?.width ?? 0));
    if (frame && wide !== room) {
      room = wide;
      tags.style.setProperty('--room', `${room}px`);
      for (const t of tagEls.values()) t.w = 0;
    }
    const shown: Place[] = [];
    for (const l of list) {
      seen.add(l.id);
      let t = tagEls.get(l.id);
      if (!t) {
        const text = h('strong');
        const sub = h('span');
        const el = h('div', { class: `st-tag is-${l.id}` }, text, sub);
        tags.append(el);
        tagEls.set(l.id, (t = { el, text, sub, x: 0, y: 0, w: 0, h: 0 }));
      }
      if (t.text.textContent !== l.text || t.sub.textContent !== (l.sub ?? '')) {
        t.text.textContent = l.text;
        t.sub.textContent = l.sub ?? '';
        t.w = 0;
      }
      const ok = game.toScreen(l.position, at);
      t.el.hidden = !ok;
      if (!ok) continue;
      if (!t.w) {
        t.w = t.el.offsetWidth;
        t.h = t.el.offsetHeight;
      }
      let y = at.y - 10;
      if (frame && cap && cap.width) {
        const floor = cap.bottom - frame.top + 4;
        const under = at.x + t.w / 2 > cap.left - frame.left && at.x - t.w / 2 < cap.right - frame.left;
        if (under && y - t.h < floor) y = floor + t.h;
      }
      t.x = at.x;
      t.y = y;
      shown.push(t);
    }
    if (frame) spread(shown, room);
    for (const t of tagEls.values()) if (!t.el.hidden) t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) translate(-50%, -100%)`;
    for (const [id, t] of tagEls)
      if (!seen.has(id)) {
        t.el.remove();
        tagEls.delete(id);
      }
  }

  /* ---------------- explain ---------------- */
  function drawExplain(run: StationRun): void {
    const s = run.station;
    const art = diagram(s.diagram);
    const figure = art ? h('figure', { class: 'st-figure' }) : null;
    if (figure && art) figure.innerHTML = art; // our own drawing, bundled with the app
    const more = notesFor(s);
    const syl = s.syllabus.map((x) => `${x.subject}${x.code ? ` ${x.code}, topic ${x.topic}` : ''}${x.note ? `: ${x.note}` : ''}`).join('; ');
    fill(
      side,
      h(
        'div',
        { class: 'st-scroll' },
        h('span', { class: 'vsc-eyebrow', text: 'Why it works' }),
        h('h3', { class: 'st-side-title vsc-display', text: s.title }),
        h('ol', { class: 'st-explain', attrs: { 'data-test': 'station-explain' } }, ...s.explain.map((p) => h('li', { text: units(p) }))),
        figure,
        s.further ? h('section', { class: 'st-further', attrs: { 'data-test': 'station-further' } }, h('h4', { text: 'Going further, to A-Level' }), ...s.further.map((p) => h('p', { text: units(p) }))) : null,
        h('p', { class: 'st-syllabus vsc-muted', text: `Syllabus: ${syl}` }),
        more.length ? h('nav', { class: 'st-refer', attrs: { 'aria-label': 'Notes to read', 'data-test': 'station-more' } }, h('h4', { text: 'For more, refer to' }), h('ul', {}, ...more.map(noteLink))) : null,
      ),
      h('footer', { class: 'st-foot' }, button(run.right.every(Boolean) ? 'Back to the questions' : 'Check your understanding', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next)),
    );
    side.setAttribute('aria-label', 'Explanation');
    side.focus({ preventScroll: true });
  }

  /* ---------------- check ---------------- */
  function drawCheck(run: StationRun): void {
    const i = run.checkIndex;
    const check = run.station.checks[i];
    const total = run.station.checks.length;
    const lastOne = i + 1 >= total;
    const note = h('div', { class: 'st-note', attrs: { role: 'status', 'data-test': 'station-feedback' } });
    const next = button(lastOne ? 'Get your stamp' : 'Next question', 'station-check-next', () => game.checkNext(), 'vsc-btn is-primary st-go', ICON.next);
    const again = button('Read the explanation again', 'station-back', () => game.stationBack(), 'vsc-btn is-quiet is-small', ICON.back, true);

    // on a short screen the feedback can land below the fold: bring it into view inside the panel
    const reveal = () => {
      const box = note.parentElement;
      if (!box) return;
      const over = note.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 12;
      if (over > 0) box.scrollTop += over;
    };
    const showRight = () => {
      note.className = 'st-note is-ok';
      fill(note, h('strong', {}, icon(ICON.tick, 18), 'Correct'), h('p', { text: units(check.feedback) }));
      next.disabled = false;
      again.hidden = true;
      reveal();
    };
    const showWrong = (attempts: number) => {
      note.className = 'st-note is-warn';
      const text = attempts > 1 ? 'Not yet. The explanation has what you need.' : 'Not quite. Have another go.';
      fill(note, h('strong', { text }));
      lastNote = { index: i, text };
      // restart the nudge animation
      note.style.animation = 'none';
      void note.offsetWidth;
      note.style.animation = '';
      reveal();
    };
    const mark = (given: number | string): boolean | null => {
      const res = game.answerCheck(given);
      if (!res) return null;
      shell.sound(res.correct ? 'right' : 'wrong');
      if (res.correct) showRight();
      else showWrong(game.run?.attempts[i] ?? 1);
      return res.correct;
    };

    const body = check.kind === 'mcq' ? mcq(check, i, run, mark) : numeric(check, run, mark);
    next.disabled = !run.right[i];
    fill(
      side,
      h(
        'div',
        { class: 'st-scroll' },
        h('div', { class: 'st-check-head' }, h('span', { class: 'vsc-eyebrow', text: total > 1 ? `Check ${i + 1} of ${total}` : 'Check' }), h('span', { class: 'st-pips' }, ...run.station.checks.map((_, k) => h('i', { class: run.right[k] ? 'is-done' : k === i ? 'is-on' : '' })))),
        h('h3', { class: 'st-prompt', attrs: { 'data-test': 'station-check-prompt' }, text: units(check.prompt) }),
        body.el,
        note,
      ),
      h('footer', { class: 'st-foot' }, again, next),
    );
    side.setAttribute('aria-label', `Check ${i + 1} of ${total}`);
    if (run.right[i]) {
      showRight();
      next.focus({ preventScroll: true });
    } else {
      if (lastNote?.index === i) {
        note.className = 'st-note is-warn';
        fill(note, h('strong', { text: lastNote.text }));
      }
      body.focus();
    }
  }

  function mcq(check: Extract<Check, { kind: 'mcq' }>, index: number, run: StationRun, mark: (given: number) => boolean | null): { el: HTMLElement; focus(): void } {
    const done = run.right[index];
    // the options are shown in a fixed shuffled order (see stations/order.ts); each keeps its own number k
    const buttons = optionOrder(run.station.id, index, check.options.length).map((k, shown) => {
      const text = check.options[k];
      const b = h('button', { class: 'st-option', attrs: { type: 'button', 'data-test': `opt-${k}` } }, h('b', { text: LETTERS[shown] }), h('span', { text: units(text) }));
      if (done) {
        b.disabled = true;
        if (k === check.answer) b.classList.add('is-right');
      } else if (tried[index].has(k)) {
        b.disabled = true;
        b.classList.add('is-wrong');
      }
      b.addEventListener('click', () => {
        const ok = mark(k);
        if (ok === null) return;
        if (ok) {
          b.classList.add('is-right');
          for (const o of buttons) o.disabled = true;
          side.querySelector<HTMLElement>('.st-go')?.focus({ preventScroll: true });
        } else {
          tried[index].add(k);
          b.classList.add('is-wrong');
          b.disabled = true;
          buttons.find((o) => !o.disabled)?.focus({ preventScroll: true });
        }
      });
      return b;
    });
    return { el: h('div', { class: 'st-options', attrs: { role: 'group', 'aria-label': 'Answers' } }, ...buttons), focus: () => side.focus({ preventScroll: true }) };
  }

  function numeric(check: Extract<Check, { kind: 'number' }>, run: StationRun, mark: (given: string) => boolean | null): { el: HTMLElement; focus(): void } {
    const done = run.right[run.checkIndex];
    const input = h('input', { class: 'vsc-input st-answer', attrs: { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': check.unit ? `Your answer in ${check.unit}` : 'Your answer', 'data-test': 'answer', enterkeyhint: 'done' } });
    const submit = button('Check', 'mark', () => send(), 'vsc-btn');
    const warn = h('p', { class: 'st-answer-warn vsc-muted', attrs: { hidden: true }, text: 'Type your answer as a number.' });
    if (done) {
      input.value = String(check.answer);
      input.disabled = submit.disabled = true;
    }
    function send(): void {
      if (!readNumber(input.value).length) {
        warn.hidden = false;
        input.focus();
        return;
      }
      warn.hidden = true;
      const ok = mark(input.value);
      if (ok) {
        input.disabled = submit.disabled = true;
        side.querySelector<HTMLElement>('.st-go')?.focus({ preventScroll: true });
      } else if (ok === false) {
        input.focus();
        input.select();
      }
    }
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        send();
      }
    });
    return { el: h('div', { class: 'st-number' }, h('div', { class: 'st-number-row' }, input, h('span', { class: 'st-unit', text: check.unit }), submit), warn), focus: () => input.focus({ preventScroll: true }) };
  }

  /* ---------------- stamp ---------------- */
  function gains(rewards: Reward[]): HTMLElement[] {
    const out: HTMLElement[] = [];
    for (const r of rewards) {
      if (r.kind === 'xp') out.push(h('li', { class: 'is-xp' }, h('b', { class: 'vsc-num', text: `+${r.amount} XP` }), h('span', { text: r.reason })));
      else if (r.kind === 'badge') out.push(h('li', { class: 'is-badge' }, h('b', { text: 'Badge' }), h('span', { text: `${r.badge.title}: ${r.badge.text}` })));
      else if (r.kind === 'level') out.push(h('li', { class: 'is-level' }, h('b', { text: 'New level' }), h('span', { text: r.title })));
      else if (r.kind === 'quest-step') out.push(h('li', { class: 'is-quest' }, h('b', { text: 'Quest' }), h('span', { text: r.text })));
      else if (r.kind === 'quest-done') out.push(h('li', { class: 'is-quest' }, h('b', { text: 'Quest complete' }), h('span', { text: r.quest.title })));
    }
    return out;
  }

  function drawStamp(run: StationRun): void {
    const list = gains(run.rewards);
    const done = button('Keep exploring', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next);
    fill(
      stamp,
      h(
        'div',
        { class: 'st-stamp-card vsc-card', attrs: { role: 'group', 'aria-label': 'Station complete', 'data-test': 'station-stamp' } },
        // the ink is the colour of the part of the museum, as the stamp is in the passport
        tintOf(h('div', { class: `st-ink${run.repeat ? ' is-repeat' : ''}` }, stampArt(run.station)), partOf(run.station.hall)),
        h('h3', { class: 'vsc-display', text: run.repeat ? 'Station done again' : 'Stamp added to your passport' }),
        h('p', { class: 'vsc-muted', text: run.repeat ? 'Your stamp for this station is already in your passport.' : run.station.title }),
        list.length ? h('ul', { class: 'st-gains', attrs: { 'data-test': 'station-gains' } }, ...list) : null,
        done,
      ),
    );
    shell.sound('stamp');
    done.focus({ preventScroll: true });
  }

  /* ---------------- following the run ---------------- */
  function close(): void {
    root.hidden = true;
    runId = key = '';
    fill(dock);
    fill(side);
    fill(stamp);
    fill(tags);
    tagEls = new Map();
    tiles = [];
    controls = [];
    row = own = go = figures = null;
    lastNote = null;
    dock.classList.remove('is-solved', 'is-tight', 'is-sliding');
    offerCloser(false);
    closer.back();
    looking = null;
    shell.hush('none');
    game.setViewShift(0, 0);
  }

  game.events.on('station', (run) => {
    if (!run) {
      if (!root.hidden) close();
      return;
    }
    if (run.station.id !== runId) {
      runId = run.station.id;
      key = '';
      tried = run.station.checks.map(() => new Set<number>());
      lastNote = null;
      const s = run.station;
      // which part of the museum, the station's number there (as in the passport and on the map) and its subject
      fill(eyebrow, `${partOf(s.hall).name} · Station ${s.number}`, h('span', { class: 'st-eyebrow-extra', text: ` · ${s.syllabus[0]?.subject ?? 'Science'}` }));
      question.textContent = s.title;
      root.hidden = false;
    }
    const k = `${run.phase}:${run.checkIndex}`;
    if (k !== key) {
      key = k;
      root.dataset.phase = run.phase;
      // on a small screen a pop-up would lie over the exhibit or over the words: it waits until the station is left
      shell.hush(innerWidth < 560 || innerHeight < 481 ? 'all' : 'none');
      // only the current phase's pieces stay on the page
      if (run.phase !== 'try') {
        placeTags([]);
        dock.classList.remove('is-solved');
        tiles = [];
        controls = [];
        row = own = go = figures = null;
      }
      if (run.phase !== 'question' && run.phase !== 'try') fill(dock);
      if (run.phase !== 'explain' && run.phase !== 'check') fill(side);
      if (run.phase !== 'stamp') fill(stamp);
      if (run.phase === 'question') drawQuestion(run);
      else if (run.phase === 'try') drawTry(run);
      else if (run.phase === 'explain') drawExplain(run);
      else if (run.phase === 'check') drawCheck(run);
      else drawStamp(run);
      closer.back();
      offerCloser(run.phase === 'try');
      frameScene();
    }
    if (run.phase === 'try') patchTry(run);
  });
  // the tags follow the picture as drawn: placed again after every frame, so they keep up while the view slides
  game.events.on('frame', () => {
    const run = game.run;
    if (root.hidden || run?.phase !== 'try' || !run.sim) return;
    lookBack();
    keepIn();
    placeTags(run.sim.labels?.() ?? []);
  });
  // turning the device or opening a keyboard changes the room the panels leave: frame the experiment again
  const reframe = (): void => {
    if (!root.hidden) frameScene();
  };
  addEventListener('resize', reframe);
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(reframe).observe(root);
    // the panel grows and shrinks as its words change. One that has grown would hide something, so the view moves at once;
    // one that has shrunk may grow again with the next figure, so the view waits to see
    new ResizeObserver(() => {
      if (root.hidden || dock.offsetHeight === framed) return;
      if (dock.offsetHeight > framed) return frameScene();
      window.clearTimeout(later);
      later = window.setTimeout(reframe, 1200);
    }).observe(dock);
  }
}
