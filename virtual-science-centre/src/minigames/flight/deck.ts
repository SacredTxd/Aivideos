// What the two flights share on the screen: buttons that act while they are held, the keys that do the same, the height
// gauge, the "Game over" screen and the look back at the flight, with a marker to drag along its graph.
import { fill, h, icon } from '../../ui/dom';
import { ICON } from '../../ui/icons';
import type { Band, Chart } from './chart';
import './flight.css';

/** the colours of the forces on paper, for lines and drawn arrows; the arrows in the air have their own, brighter ones */
export const INK = { velocity: '#0b6f8c', weight: '#b98600', drag: '#c8402b', lift: '#1b8a5a', plain: '#14213a' } as const;

/** 1234 → "1230 N": forces are written to three figures, as they are read off a meter */
export const newtons = (n: number): string => {
  const v = Math.abs(n);
  const r = v < 1000 ? Math.round(v) : v < 10000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
  return `${r >= 10000 ? r.toLocaleString('en-GB').replace(',', '\u00a0') : r}\u00a0N`;
};
export const speed = (v: number): string => `${Math.abs(v).toFixed(1)}\u00a0m/s`;
/** with its sign, for a graph on which up is positive */
export const velocity = (v: number): string => `${v < -0.05 ? '−' : ''}${Math.abs(v).toFixed(1)}\u00a0m/s`;
export const metres = (m: number): string => `${Math.max(0, Math.round(m))}\u00a0m`;

/* ------------------------------------------------------------------------------------------------ the buttons */

export interface Key {
  id: string;
  label: string;
  /** keys on the keyboard, by KeyboardEvent.code */
  keys: string[];
  /** a short name of the key, shown on the button where there is a keyboard */
  cap: string;
  icon?: keyof typeof ICON;
  main?: boolean;
  /** acts once when pressed */
  press?(): void;
  /** acts for as long as it is held */
  hold?(on: boolean): void;
}

/** A row of buttons. Each can be pressed or held with a mouse, a finger or its key. */
export class Keys {
  readonly el = h('div', { class: 'fl-keys' });
  private list = new Map<string, { key: Key; button: HTMLButtonElement; on: boolean; off: boolean }>();
  private listening = false;

  constructor(private busy: () => boolean) {}

  /** Show these buttons, in this order. */
  show(keys: Key[]): void {
    const before = this.list;
    this.list = new Map();
    for (const key of keys) {
      // a button that stays keeps its place in the page: whoever is holding it down goes on holding it
      const stays = before.get(key.id);
      if (stays) {
        before.delete(key.id);
        stays.key = key;
        stays.off = stays.button.disabled = false;
        this.list.set(key.id, stays);
        this.label(key.id, key.label);
        continue;
      }
      const button = h(
        'button',
        { class: `vsc-btn fl-key${key.main ? ' is-primary' : ''}`, attrs: { type: 'button', 'data-test': `fly-${key.id}` } },
        key.icon ? icon(ICON[key.icon], 18) : null,
        h('span', { text: key.label }),
        h('kbd', { text: key.cap, attrs: { 'aria-hidden': 'true' } }),
      );
      const entry = { key, button, on: false, off: false };
      if (key.hold) {
        button.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          button.setPointerCapture?.(e.pointerId);
          this.set(entry, true);
        });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'] as const) button.addEventListener(ev, () => this.set(entry, false));
        button.addEventListener('contextmenu', (e) => e.preventDefault());
        // a key pressed on the focused button holds it too
        button.addEventListener('keydown', (e) => (e.code === 'Space' || e.code === 'Enter') && (e.preventDefault(), e.stopPropagation(), this.set(entry, true)));
        button.addEventListener('keyup', (e) => (e.code === 'Space' || e.code === 'Enter') && (e.preventDefault(), this.set(entry, false)));
      } else {
        button.addEventListener('click', () => {
          if (!entry.off) entry.key.press?.();
          button.blur();
        });
      }
      this.list.set(key.id, entry);
    }
    for (const gone of before.values()) {
      this.set(gone, false);
      gone.button.remove();
    }
    let at = this.el.firstChild;
    for (const { button } of this.list.values()) {
      if (button === at) at = at.nextSibling;
      else this.el.insertBefore(button, at);
    }
    this.el.hidden = !keys.length;
  }

  /** A button that cannot be used now is greyed out. */
  allow(id: string, yes: boolean): void {
    const k = this.list.get(id);
    if (!k || k.off === !yes) return;
    k.off = !yes;
    k.button.disabled = !yes;
    if (!yes) this.set(k, false);
  }
  label(id: string, text: string): void {
    const span = this.list.get(id)?.button.querySelector('span');
    if (span && span.textContent !== text) span.textContent = text;
  }
  mark(id: string, on: boolean): void {
    this.list.get(id)?.button.classList.toggle('is-held', on);
  }

  private set(k: { key: Key; button: HTMLButtonElement; on: boolean; off: boolean }, on: boolean): void {
    if (on && k.off) return;
    if (k.on === on) return;
    k.on = on;
    k.button.classList.toggle('is-held', on);
    k.key.hold?.(on);
  }
  letGo(): void {
    for (const k of this.list.values()) this.set(k, false);
  }

  private down = (e: KeyboardEvent): void => {
    if (this.busy() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
    // Space and Enter on a button reached with Tab press that button
    if ((e.code === 'Space' || e.code === 'Enter') && e.target instanceof HTMLElement && e.target.closest('button')) return;
    for (const k of this.list.values()) {
      if (!k.key.keys.includes(e.code) || k.off) continue;
      e.preventDefault();
      if (k.key.hold) this.set(k, true);
      else if (!e.repeat) k.key.press?.();
      return;
    }
  };
  private up = (e: KeyboardEvent): void => {
    for (const k of this.list.values()) if (k.key.keys.includes(e.code)) this.set(k, false);
  };
  private lost = (): void => this.letGo();

  start(): void {
    if (this.listening) return;
    this.listening = true;
    addEventListener('keydown', this.down);
    addEventListener('keyup', this.up);
    addEventListener('blur', this.lost);
  }
  stop(): void {
    this.letGo();
    this.listening = false;
    removeEventListener('keydown', this.down);
    removeEventListener('keyup', this.up);
    removeEventListener('blur', this.lost);
  }
}

/* ------------------------------------------------------------------------------------------- the height gauge */

export interface Mark {
  at: number;
  label: string;
  /** a red line rather than a white one */
  warn?: boolean;
}

export interface GaugeLook {
  title?: string;
  /** the foot of the scale, if it is not 0 */
  low?: number;
  /** how the value is written */
  tell?(v: number): string;
  /** a class of its own, for its place on the screen */
  class?: string;
  test?: string;
}

/** An upright scale with a pointer, as on a wall chart: how high up the student is, or how hot it is, and the values that matter. */
export class Gauge {
  readonly el: HTMLElement;
  private readonly now = h('strong', { class: 'vsc-num' });
  private readonly pointer = h('i', { class: 'fl-gauge-pointer' });
  private readonly level = h('i', { class: 'fl-gauge-fill' });
  private readonly marks = h('div', { class: 'fl-gauge-marks' });
  private shown = '';
  private marked = '';
  private low: number;
  private tell: (v: number) => string;

  constructor(private top: number, marks: Mark[], step: number, look: GaugeLook = {}) {
    this.low = look.low ?? 0;
    this.tell = look.tell ?? metres;
    const scale = h('div', { class: 'fl-gauge-scale', attrs: { 'aria-hidden': 'true' } }, this.level, this.marks, this.pointer);
    for (let v = this.low; v <= top; v += step) this.marks.append(h('span', { class: 'fl-gauge-tick', attrs: { style: `bottom:${this.share(v)}%` }, text: String(v) }));
    this.el = h('div', { class: `fl-gauge vsc-glass ${look.class ?? ''}`, attrs: { 'data-test': look.test ?? 'fly-height' } }, h('span', { class: 'fl-gauge-title', text: look.title ?? 'Height' }), this.now, scale);
    this.setMarks(marks);
  }

  private share(v: number): number {
    return Math.min(1, Math.max(0, (v - this.low) / (this.top - this.low))) * 100;
  }

  setMarks(marks: Mark[]): void {
    const key = JSON.stringify(marks);
    if (key === this.marked) return;
    this.marked = key;
    for (const old of this.marks.querySelectorAll('.fl-gauge-mark')) old.remove();
    for (const m of marks) this.marks.append(h('span', { class: `fl-gauge-mark${m.warn ? ' is-warn' : ''}`, attrs: { style: `bottom:${this.share(m.at)}%` }, text: m.label }));
  }
  /** Something of a flight's own on the scale, at a height. */
  pin(el: HTMLElement, at: number): void {
    el.style.bottom = `${this.share(at)}%`;
    this.marks.append(el);
  }

  set(value: number, warn = false): void {
    const text = this.tell(value);
    if (text !== this.shown) this.now.textContent = this.shown = text;
    const k = this.share(value);
    this.pointer.style.bottom = `${k}%`;
    this.level.style.height = `${k}%`;
    this.el.classList.toggle('is-warn', warn);
  }
}

/* ------------------------------------------------------------------------------------------------- game over */

/** The screen goes dark, as in the submarine dive: what happened, why, and the way back to the entrance. */
export function gameOver(lines: string[], again: () => void): HTMLElement {
  const button = h('button', { class: 'vsc-btn is-primary', attrs: { type: 'button', 'data-test': 'fly-again' }, text: 'Start again at the entrance', on: { click: again } });
  const el = h('div', { class: 'fl-over', attrs: { role: 'alertdialog', 'aria-label': 'Game over', 'data-test': 'fly-over' } }, h('h2', { text: 'Game over' }), ...lines.map((text) => h('p', { text })), button);
  setTimeout(() => button.focus({ preventScroll: true }), 900);
  return el;
}

/* ---------------------------------------------------------------------------------------------- the look back */

export interface Row {
  label: string;
  value: string;
  /** an arrow's colour beside it */
  colour?: string;
}

export interface Back<M extends { t: number }> {
  title: string;
  chart: Chart<M>;
  samples: readonly M[];
  bands: Band[];
  /** the moment the marker stands at first */
  at: number;
  /** a shorter stretch to look at closely, with the words on its button */
  close?: { from: number; to: number; label: string };
  whole: string;
  /** draw the student at this moment, with the forces as arrows */
  figure(c: CanvasRenderingContext2D, w: number, h: number, m: M): void;
  /** the numbers of this moment: they stand nowhere else on the page */
  rows(m: M): Row[];
  /** the sentence for this part of the graph */
  words(m: M): { title: string; text: string };
  moment(t: number): M;
  note?: string;
  done(): void;
}

/** the size of the writing in a graph that is there to be read, not only glanced at */
export const READING = (): number => Math.max(12, parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.8);

/** The whole flight again, as a graph with a marker to drag. Everything beside it shows that moment. */
export function lookBack<M extends { t: number }>(b: Back<M>): { el: HTMLElement; draw(): void; dispose(): void } {
  const first = b.samples[0].t;
  const last = b.samples[b.samples.length - 1].t;
  let t = Math.min(last, Math.max(first, Math.round(b.at * 10) / 10));
  let near = false;
  let stale = true;
  const figure = h('canvas', { class: 'fl-figure', attrs: { 'aria-hidden': 'true' } });
  const rows = h('dl', { class: 'fl-rows' });
  const letter = h('b', { class: 'fl-letter' });
  const title = h('span');
  const words = h('p', { attrs: { 'data-test': 'fly-words' } });
  const slider = h('div', { class: 'fl-back-chart', attrs: { role: 'slider', tabindex: 0, 'aria-label': 'Moment on the graph', 'data-test': 'fly-marker', 'aria-valuemin': Math.round(first), 'aria-valuemax': Math.round(last) } }, b.chart.el);
  const go = (to: number): void => {
    const [from, end] = near && b.close ? [b.close.from, b.close.to] : [first, last];
    // the clock beside it shows tenths of a second, so the marker keeps to them: the velocity is then the one of the time that is read
    t = Math.min(end, Math.max(from, Math.round(to * 10) / 10));
    stale = true;
  };
  let held = false;
  slider.addEventListener('pointerdown', (e) => {
    held = true;
    slider.setPointerCapture?.(e.pointerId);
    go(b.chart.timeAt(e.clientX));
  });
  slider.addEventListener('pointermove', (e) => held && go(b.chart.timeAt(e.clientX)));
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) slider.addEventListener(ev, () => (held = false));
  slider.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 5 : 0.5;
    const to = { ArrowLeft: t - step, ArrowRight: t + step, ArrowDown: t - step, ArrowUp: t + step, Home: first, End: last }[e.code];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    go(to);
  });
  /** which part of the graph the marker stands in */
  const part = (): number => Math.max(0, b.bands.filter((x) => t >= x.from - 1e-6).length - 1);
  /** to the middle of the part before or after */
  const turn = (by: number): void => {
    const x = b.bands[part() + by];
    if (!x) return;
    near = near && !!b.close && x.from < b.close.to;
    go((x.from + Math.min(x.to, near ? b.close!.to : Infinity)) / 2);
  };
  const leaf = (by: number, path: string, name: string, test: string) => h('button', { class: 'fl-turn', attrs: { type: 'button', title: name, 'aria-label': name, 'data-test': test }, on: { click: () => turn(by) } }, icon(path, 20));
  const before = leaf(-1, ICON.left, 'The part before', 'fly-before');
  const after = leaf(1, ICON.right, 'The next part', 'fly-after');
  const zoom = b.close ? h('button', { class: 'fl-zoom', attrs: { type: 'button', 'aria-pressed': 'false', 'data-test': 'fly-zoom' }, text: b.close.label, on: { click: () => ((near = !near), go(t)) } }) : null;
  const finish = h('button', { class: 'vsc-btn is-primary', attrs: { type: 'button', 'data-test': 'fly-finish' }, on: { click: b.done } }, h('span', { text: 'See your score' }), icon(ICON.next, 18));
  const el = h(
    'div',
    { class: 'fl-back', attrs: { role: 'dialog', 'aria-label': b.title, 'data-test': 'fly-back' } },
    h(
      'div',
      { class: 'fl-back-card vsc-card' },
      h('header', { class: 'fl-back-head' }, h('h2', { class: 'vsc-display', text: b.title }), h('p', { text: 'Drag the marker along the graph.' }), zoom),
      slider,
      h('div', { class: 'fl-back-side' }, h('div', { class: 'fl-moment' }, figure, rows), h('div', { class: 'fl-words' }, h('h3', {}, b.bands.length ? letter : null, title), b.bands.length ? h('div', { class: 'fl-turns' }, before, after) : null, words)),
      h('footer', { class: 'fl-back-foot' }, b.note ? h('p', { class: 'fl-note', text: b.note }) : null, finish),
    ),
  );
  // the arrow keys move the marker at once (and a key still held from the landing presses nothing)
  setTimeout(() => el.isConnected && slider.focus({ preventScroll: true }), 0);
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => (stale = true)) : null;
  watch?.observe(slider);
  watch?.observe(figure);
  let shown = '';
  return {
    el,
    draw() {
      if (!stale || !el.isConnected) return;
      stale = false;
      const m = b.moment(t);
      const at = part();
      const band = b.bands[at]?.label ?? '';
      const view = near && b.close ? { from: b.close.from, to: b.close.to } : { from: first, to: last };
      b.chart.draw(b.samples, { ...view, bands: b.bands.length ? b.bands : undefined, now: band, cursor: t, plain: true });
      fill(rows, ...b.rows(m).map((r) => h('div', {}, h('dt', {}, r.colour ? h('i', { attrs: { style: `background:${r.colour}` } }) : null, h('span', { text: r.label })), h('dd', { class: 'vsc-num', text: r.value }))));
      const say = b.words(m);
      if (say.text + say.title !== shown) {
        shown = say.text + say.title;
        title.textContent = say.title;
        words.textContent = say.text;
      }
      letter.textContent = band;
      before.disabled = at === 0;
      after.disabled = at >= b.bands.length - 1;
      // drawn last: the numbers and the words decide how much room is left for it
      const [w, hh] = [figure.clientWidth, figure.clientHeight];
      if (w > 10 && hh > 10) {
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        figure.width = Math.round(w * dpr);
        figure.height = Math.round(hh * dpr);
        const c = figure.getContext('2d')!;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, hh);
        c.font = `700 ${Math.max(12, Math.min(14, w * 0.075))}px ${getComputedStyle(figure).fontFamily}`;
        b.figure(c, w, hh, m);
      }
      zoom?.setAttribute('aria-pressed', String(near));
      if (zoom) zoom.textContent = near ? b.whole : b.close!.label;
      slider.setAttribute('aria-valuenow', String(Math.round(t * 10) / 10));
      slider.setAttribute('aria-valuetext', `${t.toFixed(1)} s${band ? `, part ${band}` : ''}. ${say.title}`);
    },
    dispose() {
      watch?.disconnect();
      el.remove();
    },
  };
}

/* ------------------------------------------------------------------------------------------- arrows on paper */

/** A force arrow on a canvas, from a point upwards (negative length) or downwards, with its name beside it. */
export function paperArrow(c: CanvasRenderingContext2D, x: number, y: number, length: number, colour: string, wide = 7): void {
  if (Math.abs(length) < 1.5) return;
  const s = Math.sign(length);
  const head = Math.min(Math.abs(length) * 0.6, wide * 2);
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(x - wide / 2, y);
  c.lineTo(x + wide / 2, y);
  c.lineTo(x + wide / 2, y + length - s * head);
  c.lineTo(x + wide * 1.25, y + length - s * head);
  c.lineTo(x, y + length);
  c.lineTo(x - wide * 1.25, y + length - s * head);
  c.lineTo(x - wide / 2, y + length - s * head);
  c.closePath();
  c.fill();
}

/* ------------------------------------------------------------------------------------------- room for the picture */

/**
 * The middle of what the cards of a flight leave free of the picture (see MiniGameSim.foot.middle): below the graph on an upright
 * phone, else between the gauges on the left and the graph on the right.
 */
export function roomBeside(card: HTMLElement, gauges: HTMLElement[], foot: HTMLElement, upright = 0.8, short = 0.85): { x: number; y: number; zoom?: number } | null {
  const c = card.getBoundingClientRect();
  if (c.width < 10) return null;
  const f = foot.getBoundingClientRect();
  const edge = Math.max(0, ...gauges.map((g) => g.getBoundingClientRect().right));
  if (c.width > innerWidth * 0.7) return { x: (edge + innerWidth) / 2, y: (c.bottom + f.top) / 2, zoom: upright };
  return { x: (edge + c.left) / 2, y: innerHeight / 2, zoom: innerHeight < 480 ? short : 1 };
}
