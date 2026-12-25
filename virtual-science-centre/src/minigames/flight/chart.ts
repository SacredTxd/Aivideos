// A graph that draws itself while something moves: one or more panes under one another that share the time axis, each
// with its own quantity and unit. Used live in the skydive and the balloon flight, and whole in the look back after them.
// Lines are told apart by colour, by dashes and by a name beside each; every number is written in the text's own ink.

export interface Line<M> {
  name: string;
  colour: string;
  dash?: number[];
  value(m: M): number;
}

export interface Pane<M> {
  /** quantity / unit, as it is written on an axis */
  label: string;
  lines: Line<M>[];
  /** the least the axis shows: it grows in steps to take in what was measured */
  least: [number, number];
  /** share of the height */
  share: number;
  /** how a value is written, beside the line's end or in the row above, e.g. "49.6 m/s" */
  tell(v: number): string;
  /** the longest value there can be, if it is longer than four figures */
  widest?: string;
}

export interface Band {
  label: string;
  from: number;
  to: number;
}

export interface View {
  from: number;
  to: number;
  /** named stretches of time, shaded in turn */
  bands?: Band[];
  /** the band that is being talked about */
  now?: string;
  /** a moment picked out by a line across all panes */
  cursor?: number;
  /** only the lines and their names: the values of the moment stand in a list beside the graph */
  plain?: boolean;
}

const INK = '#14213a';
const INK2 = '#44506a';
const GRID = 'rgba(20, 33, 58, 0.13)';
const AXIS = 'rgba(20, 33, 58, 0.55)';

/** The step between the numbers on an axis: 1, 2 or 5 times a power of ten, for at most `most` steps. */
export function stepFor(span: number, most: number): number {
  const raw = span / Math.max(1, most);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const k of [1, 2, 5, 10]) if (k * p >= raw - 1e-9) return k * p;
  return 10 * p;
}

/** The same between two ends, but never so wide that only one number falls between them: one alone gives no scale. */
export function stepOn(min: number, max: number, most: number): number {
  let s = stepFor(max - min, most);
  // (a step of half the range or less always has two)
  for (let n = most; s > (max - min) / 2 && Math.floor(max / s + 1e-6) <= Math.ceil(min / s - 1e-6); ) s = stepFor(max - min, ++n);
  return s;
}

/** The end of a live time axis: it steps on ahead of the graph, so the line always has room to grow. */
export function timeEnd(t: number, first = 20): number {
  let end = first;
  while (t > end * 0.94) end = end < 60 ? end + 20 : end + 30;
  return end;
}

/** From the least the axis shows, out to whole steps past what was measured. */
export function rangeFor(least: [number, number], low: number, high: number): [number, number] {
  const s = stepFor(Math.max(least[1], high) - Math.min(least[0], low), 5);
  return [low < least[0] ? Math.floor(low / s) * s : least[0], high > least[1] ? Math.ceil(high / s) * s : least[1]];
}

/** a number on an axis: a true minus sign, and a gap in numbers of five figures */
const tick = (v: number): string => {
  const n = Math.round(Math.abs(v) * 100) / 100;
  return `${v < -1e-9 ? '−' : ''}${n >= 10000 ? `${Math.floor(n / 1000)}\u00a0${String(n % 1000).padStart(3, '0')}` : n}`;
};

/** The places in a row moved apart until each is at least `gap` from the next, all of them between two ends, as near to where they were as that allows. */
export function apart(places: number[], gap: number, from: number, to: number): number[] {
  const out = [...places];
  for (let i = 0; i < out.length; i++) out[i] = Math.max(out[i], i ? out[i - 1] + gap : from);
  for (let i = out.length - 1; i >= 0; i--) out[i] = Math.min(out[i], i < out.length - 1 ? out[i + 1] - gap : to);
  return out;
}

export class Chart<M extends { t: number }> {
  readonly el = document.createElement('canvas');
  private left = 0;
  private right = 0;
  private view: View = { from: 0, to: 1 };
  private family = '';

  /** @param size the size of the writing, in CSS pixels, or left out for the page's own small text */
  constructor(private panes: Pane<M>[], private size?: () => number) {
    this.el.className = 'fl-chart';
  }

  /** The time under a point on the page. */
  timeAt(clientX: number): number {
    const r = this.el.getBoundingClientRect();
    const k = (clientX - r.left - this.left) / Math.max(1, r.width - this.left - this.right);
    return this.view.from + Math.min(1, Math.max(0, k)) * (this.view.to - this.view.from);
  }

  draw(samples: readonly M[], view: View): void {
    const { el } = this;
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (W < 40 || H < 40) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
    }
    this.view = view;
    this.family ||= getComputedStyle(el).fontFamily || 'sans-serif';
    const c = el.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const px = this.size?.() ?? Math.max(11, parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.74);
    const font = (weight = 400, k = 1): void => void (c.font = `${weight} ${px * k}px ${this.family}`);
    font();
    this.left = Math.ceil(c.measureText('−50\u00a0000').width * (this.wide(samples) ? 1 : 0.68)) + 8;
    this.right = 8;
    const [x0, x1] = [this.left, W - this.right];
    const X = (t: number): number => x0 + ((t - view.from) / (view.to - view.from)) * (x1 - x0);
    // the numbers under the time axis, clear of the marker's knob, and the axis label: on one line where there is room for both
    const under = view.cursor === undefined ? 4 : px * 0.85;
    const step = stepFor(view.to - view.from, Math.max(2, Math.floor((x1 - x0) / (px * 4.2))));
    const times: number[] = [];
    for (let t = Math.ceil(view.from / step) * step; t <= view.to + 1e-6; t += step) times.push(Math.round(t * 100) / 100);
    font(700);
    const label = c.measureText('time / s').width;
    const beside = !!view.plain && times.length > 0 && X(times[times.length - 1]) + px < x1 - label - px * 0.6;
    const foot = under + px * (beside ? 1.2 : 2.3);
    font();
    const bandHead = view.bands ? px * 1.6 : 0;
    const now = view.cursor === undefined ? (samples[samples.length - 1] ?? null) : between(samples, view.cursor);
    // a pane with several lines has their names and values above it, beside the axis label, or below that where the graph is narrow
    const heads = this.panes.map((p) => this.legend(c, p, now, W, px, font, !!view.plain));
    // room between the last number of one axis and the name of the next
    for (const [i, head] of heads.entries()) if (i) head.height += px * 0.55;
    // the letters of the bands stand right over the first pane
    if (heads[0]) heads[0].height += bandHead;
    const plot = H - foot - heads.reduce((sum, h) => sum + h.height, 0);
    const tops: [number, number][] = [];
    let y = 0;
    this.panes.forEach((p, i) => {
      const h = plot * p.share;
      const head = heads[i].height;
      tops.push([y + head, y + head + h]);
      y += head + h;
    });
    const bottom = tops[tops.length - 1][1];

    /* ---- the bands behind everything ---- */
    const bands = (view.bands ?? []).map((b, i) => ({ ...b, i, a: Math.max(x0, X(b.from)), z: Math.min(x1, X(b.to)) })).filter((b) => b.z > b.a);
    const letters = apart(bands.map((b) => (b.a + b.z) / 2), px * 1.5, x0 + px * 0.4, x1 - px * 0.4);
    bands.forEach((b, k) => {
      const on = b.label === view.now;
      c.fillStyle = on ? 'rgba(245, 184, 0, 0.26)' : b.i % 2 ? 'rgba(11, 143, 179, 0.10)' : 'rgba(11, 143, 179, 0.03)';
      for (const [top, foot] of tops) c.fillRect(b.a, top, b.z - b.a, foot - top);
      font(800, 1.05);
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      const [m, head] = [letters[k], tops[0][0] - bandHead];
      if (on) {
        c.fillStyle = '#f5b800';
        c.beginPath();
        c.roundRect(m - px * 0.68, head, px * 1.36, px * 1.36, 4);
        c.fill();
      }
      c.fillStyle = INK;
      c.fillText(b.label, m, head + px * 1.08);
    });

    /* ---- time axis ---- */
    font();
    c.textBaseline = 'top';
    for (const t of times) {
      const x = X(t);
      c.strokeStyle = GRID;
      c.lineWidth = 1;
      c.beginPath();
      for (const [a, b] of tops) {
        c.moveTo(Math.round(x) + 0.5, a);
        c.lineTo(Math.round(x) + 0.5, b);
      }
      c.stroke();
      c.fillStyle = INK2;
      c.textAlign = x > x1 - px ? 'right' : x < x0 + 2 ? 'left' : 'center';
      c.fillText(String(t), x, bottom + under);
    }
    c.fillStyle = INK;
    font(700);
    c.textAlign = 'right';
    c.fillText('time / s', x1, bottom + under + (beside ? 0 : px * 1.12));

    /* ---- the panes ---- */
    const inView = this.within(samples, view);
    this.panes.forEach((p, i) => {
      const [a, b] = tops[i];
      let [low, high] = [Infinity, -Infinity];
      for (const m of inView) for (const l of p.lines) {
        const v = l.value(m);
        if (v < low) low = v;
        if (v > high) high = v;
      }
      const [min, max] = rangeFor(p.least, Math.min(low, p.least[0]), Math.max(high, p.least[1]));
      const Y = (v: number): number => b - ((v - min) / (max - min)) * (b - a);
      const s = stepOn(min, max, Math.max(2, Math.floor((b - a) / (px * 1.75))));
      const [first, last] = [Math.ceil(min / s - 1e-6) * s, Math.floor(max / s + 1e-6) * s];
      // in a low pane, where the numbers would touch, only the first and the last line have theirs
      const close = (s / (max - min)) * (b - a) < px * 1.05;
      font();
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let v = first; v <= last + s * 1e-6; v += s) {
        const at = Y(v);
        const zero = Math.abs(v) < s * 1e-6;
        c.strokeStyle = zero ? AXIS : GRID;
        c.lineWidth = zero ? 1.5 : 1;
        c.beginPath();
        c.moveTo(x0, Math.round(at) + 0.5);
        c.lineTo(x1, Math.round(at) + 0.5);
        c.stroke();
        if (close && v > first && v < last - s * 1e-6) continue;
        c.fillStyle = INK2;
        c.fillText(tick(v), x0 - 5, at);
      }
      c.strokeStyle = AXIS;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x0, a - 2);
      c.lineTo(x0, b);
      c.stroke();
      font(700);
      c.fillStyle = INK;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      const line = a - heads[i].height + px * (i ? 1.7 : 1.15);
      c.fillText(p.label, 2, line);
      for (const it of heads[i].items) {
        const at = line + it.row * px * 1.32;
        c.strokeStyle = it.colour;
        c.lineWidth = 3;
        c.setLineDash(it.dash ? [5, 3] : []);
        c.beginPath();
        c.moveTo(it.x, at - px * 0.34);
        c.lineTo(it.x + px * 1.35, at - px * 0.34);
        c.stroke();
        c.setLineDash([]);
        c.fillText(it.text, it.x + px * 1.65, at);
      }

      /* the lines */
      c.save();
      c.beginPath();
      c.rect(x0, a - 3, x1 - x0 + 3, b - a + 6);
      c.clip();
      for (const l of p.lines) {
        c.strokeStyle = l.colour;
        c.lineWidth = l.dash ? 2 : 2.6;
        c.setLineDash(l.dash ?? []);
        c.lineJoin = 'round';
        c.beginPath();
        inView.forEach((m, k) => (k ? c.lineTo(X(m.t), Y(l.value(m))) : c.moveTo(X(m.t), Y(l.value(m)))));
        c.stroke();
      }
      c.setLineDash([]);
      c.restore();

      /* the names, and where the lines are now */
      const at = now;
      if (!at) return;
      const x = X(at.t);
      for (const l of p.lines) {
        const v = l.value(at);
        const yy = Y(v);
        c.fillStyle = l.colour;
        c.strokeStyle = '#fffdf6';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, yy, 4.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        if (p.lines.length > 1 || view.plain) continue;
        const text = p.tell(v);
        font(700, 1.08);
        const w = c.measureText(text).width;
        const tx = x + 9 + w < x1 ? x + 9 : Math.max(x0 + 4, x - 9 - w);
        // beside the point, and where it has to stand over the line itself, clear of all of the line that is behind it
        let ty = yy - px * 0.95;
        if (tx < x) {
          let [up, down] = [yy, yy];
          for (const m of inView) {
            if (m.t > at.t || X(m.t) < tx - 4) continue;
            const o = Y(l.value(m));
            up = Math.min(up, o);
            down = Math.max(down, o);
          }
          ty = up - px * 1.1 > a + px * 0.6 ? up - px * 1.1 : down + px * 1.1;
        }
        ty = Math.min(b - px * 0.7, Math.max(a + px * 0.6, ty));
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.lineWidth = 4;
        c.lineJoin = 'round';
        c.strokeStyle = 'rgba(255, 253, 246, 0.92)';
        c.strokeText(text, tx, ty);
        c.fillStyle = INK;
        c.fillText(text, tx, ty);
      }
    });

    /* ---- the moment picked out ---- */
    if (view.cursor !== undefined) {
      const x = X(Math.min(view.to, Math.max(view.from, view.cursor)));
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      for (const [top, foot] of tops) {
        c.moveTo(x, top);
        c.lineTo(x, foot);
      }
      c.stroke();
      c.fillStyle = '#f5b800';
      c.strokeStyle = INK;
      c.beginPath();
      c.arc(x, bottom + 1, px * 0.62, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }

  /** Names and present values of a pane's lines, set out in rows; a pane with one line needs none. `plain`: the names alone. */
  private legend(c: CanvasRenderingContext2D, p: Pane<M>, now: M | null, W: number, px: number, font: (weight?: number) => void, plain: boolean): { height: number; items: { text: string; colour: string; dash: boolean; x: number; row: number }[] } {
    const items: { text: string; colour: string; dash: boolean; x: number; row: number }[] = [];
    if (p.lines.length < 2 || !now) return { height: px * 2.05, items };
    font(700);
    // set out for the longest value, so that nothing moves while the numbers change
    const wide = p.lines.map((l) => c.measureText(plain ? l.name : `${l.name} ${p.widest ?? p.tell(8888)}`).width + px * 2.7);
    let row = 0;
    let x = c.measureText(p.label).width + px * 1.4;
    if (x + wide.reduce((a, b) => a + b, 0) > W) {
      row = 1;
      x = 2;
    }
    p.lines.forEach((l, i) => {
      if (x > 2 && x + wide[i] > W + px) {
        row++;
        x = 2;
      }
      items.push({ text: plain ? l.name : `${l.name} ${p.tell(l.value(now))}`, colour: l.colour, dash: !!l.dash, x, row });
      x += wide[i];
    });
    return { height: px * (2.05 + row * 1.32), items };
  }

  private wide(samples: readonly M[]): boolean {
    const last = samples[samples.length - 1];
    return this.panes.some((p) => p.least[1] >= 10000 || p.least[0] <= -1000 || (!!last && p.lines.some((l) => Math.abs(l.value(last)) >= 10000)));
  }

  /** The samples between the two ends, thinned to what the picture can show. */
  private within(samples: readonly M[], view: View): M[] {
    const out = samples.filter((m) => m.t >= view.from - 1 && m.t <= view.to + 1);
    const every = Math.max(1, Math.floor(out.length / 700));
    return every === 1 ? out : out.filter((_, i) => i % every === 0 || i === out.length - 1);
  }
}

function between<M extends { t: number }>(samples: readonly M[], t: number): M | null {
  if (!samples.length) return null;
  let i = samples.findIndex((m) => m.t >= t);
  if (i < 0) i = samples.length - 1;
  if (i === 0) return samples[0];
  const [a, b] = [samples[i - 1], samples[i]];
  const k = b.t > a.t ? Math.min(1, (t - a.t) / (b.t - a.t)) : 0;
  const out = { ...a } as Record<string, unknown>;
  for (const [key, from] of Object.entries(a)) {
    const to = (b as Record<string, unknown>)[key];
    if (typeof from === 'number' && typeof to === 'number') out[key] = from + (to - from) * k;
  }
  return out as M;
}
