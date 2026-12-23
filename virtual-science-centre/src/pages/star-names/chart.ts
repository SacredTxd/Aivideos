// A chart of the sky on a canvas, on which stars can be joined by hand: drag from star to star, or tap one star and
// then another, or use the arrow keys and Space.
import { h } from '../../ui/dom';
import { keyOf, type ChartStar, type Line } from './sky.model';

export interface ChartOptions {
  stars: ChartStar[];
  label: string;
  /** stars that can be joined; leave out for a chart that is only looked at */
  pick?: (s: ChartStar) => boolean;
  /** true if a line may be drawn already when the hand passes over the second star, without letting go there */
  onPass?(a: number, b: number): boolean;
  /** two stars were joined by the student: say whether the line stays */
  onJoin?(a: number, b: number): boolean;
}
export interface Chart2D {
  canvas: HTMLCanvasElement;
  lines: Line[];
  /** words under the figure */
  title: string;
  /** colour of the lines */
  ink: string;
  draw(): void;
  dispose(): void;
}

const tone = (bv: number): string => (bv < 0 ? '#bcd2ff' : bv < 0.4 ? '#eef3ff' : bv < 0.8 ? '#fff6e0' : bv < 1.3 ? '#ffdfae' : '#ffbd85');

/** the drawing of a figure alone: its lines and stars, without the sky round it */
export function sketch(stars: ChartStar[], lines: readonly Line[], label: string): HTMLCanvasElement {
  const c = h('canvas', { class: 'sn-sketch', attrs: { width: 320, height: 320, role: 'img', 'aria-label': label } });
  const g = c.getContext('2d')!;
  const at = new Map(stars.map((s) => [s.id, s]));
  // as large as the paper allows
  const all = lines.flat().map((id) => at.get(id)!);
  const [x0, x1, y0, y1] = [Math.min(...all.map((s) => s.x)), Math.max(...all.map((s) => s.x)), Math.min(...all.map((s) => s.y)), Math.max(...all.map((s) => s.y))];
  const k = 244 / Math.max(x1 - x0, y1 - y0);
  const P = (id: number): [number, number] => [160 + (at.get(id)!.x - (x0 + x1) / 2) * k, 160 + (at.get(id)!.y - (y0 + y1) / 2) * k];
  g.fillStyle = '#fbf4e2';
  g.fillRect(0, 0, 320, 320);
  g.strokeStyle = '#33467f';
  g.lineWidth = 5;
  g.lineCap = 'round';
  for (const [a, b] of lines) {
    g.beginPath();
    g.moveTo(...P(a));
    g.lineTo(...P(b));
    g.stroke();
  }
  g.fillStyle = '#14213a';
  for (const id of new Set(lines.flat())) {
    g.beginPath();
    g.arc(...P(id), Math.max(6, 14 - at.get(id)!.mag * 2.2), 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

export function makeChart(o: ChartOptions): Chart2D {
  const canvas = h('canvas', { class: 'sn-chart', attrs: { role: o.pick ? 'application' : 'img', 'aria-label': o.label, tabindex: o.pick ? 0 : undefined } });
  const c = canvas.getContext('2d')!;
  const at = new Map(o.stars.map((s) => [s.id, s]));
  const can = o.pick ? o.stars.filter(o.pick) : [];
  let w = 0;
  let hgt = 0;
  let unit = 1;
  /** the star a line starts from, the star under the pointer or the keyboard, and the pointer */
  let from: number | null = null;
  let over: number | null = null;
  let pointer: { x: number; y: number } | null = null;
  let dragging = false;
  let moved = false;
  let keys = false;
  let wrong: { line: Line; until: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const X = (s: { x: number }): number => w / 2 + s.x * unit;
  const Y = (s: { y: number }): number => hgt / 2 + s.y * unit;

  const chart: Chart2D = {
    canvas,
    lines: [],
    title: '',
    ink: '#8fc7ff',
    draw,
    dispose() {
      watch.disconnect();
      clearTimeout(timer);
    },
  };

  function line(a: number, b: number, colour: string, width: number): void {
    const [p, q] = [at.get(a), at.get(b)];
    if (!p || !q) return;
    // the line leaves a little room round each star
    const [x1, y1, x2, y2] = [X(p), Y(p), X(q), Y(q)];
    const d = Math.hypot(x2 - x1, y2 - y1) || 1;
    const gap = Math.min(7, d / 4);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x1 + ((x2 - x1) * gap) / d, y1 + ((y2 - y1) * gap) / d);
    c.lineTo(x2 - ((x2 - x1) * gap) / d, y2 - ((y2 - y1) * gap) / d);
    c.stroke();
  }
  function draw(): void {
    if (!w) return;
    const px = Math.min(2, devicePixelRatio || 1);
    c.setTransform(px, 0, 0, px, 0, 0);
    const sky = c.createLinearGradient(0, 0, 0, hgt);
    sky.addColorStop(0, '#060d1d');
    sky.addColorStop(1, '#11204a');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, hgt);
    c.lineCap = 'round';
    for (const [a, b] of chart.lines) line(a, b, chart.ink, 2.5);
    if (wrong) line(...wrong.line, '#ff6a55', 3);
    if (from !== null && pointer && at.has(from)) {
      const p = at.get(from)!;
      c.strokeStyle = '#ffd24a';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(X(p), Y(p));
      c.lineTo(pointer.x, pointer.y);
      c.stroke();
    }
    for (const s of o.stars) {
      const r = Math.max(1.2, 4.6 - s.mag * 0.8) * Math.min(1.25, unit / 230);
      const [x, y] = [X(s), Y(s)];
      if (s.mag < 2.6) {
        const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
        g.addColorStop(0, `${tone(s.tint)}88`);
        g.addColorStop(1, `${tone(s.tint)}00`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r * 4, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = Math.min(1, 1.35 - s.mag * 0.13);
      c.fillStyle = tone(s.tint);
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    }
    for (const [id, colour] of [[over, '#ffffff'], [from, '#ffd24a']] as const) {
      const s = id === null ? undefined : at.get(id);
      if (!s) continue;
      c.strokeStyle = colour;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(X(s), Y(s), 12, 0, Math.PI * 2);
      c.stroke();
    }
    if (chart.title) {
      c.font = '800 24px "Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.lineWidth = 6;
      c.strokeStyle = '#0b1530';
      c.strokeText(chart.title, w / 2, hgt - 18, w - 20);
      c.fillStyle = '#ffd98a';
      c.fillText(chart.title, w / 2, hgt - 18, w - 20);
    }
  }

  const watch = new ResizeObserver(() => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    [w, hgt] = [b.width, b.height];
    unit = Math.min(w, hgt) / 2;
    const px = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * px);
    canvas.height = Math.round(hgt * px);
    draw();
  });
  watch.observe(canvas);

  if (!o.pick) return chart;

  /** the star at the pointer: bright ones are a little easier to catch */
  const near = (x: number, y: number, room = 26): number | null => {
    let best: number | null = null;
    let d = room;
    for (const s of can) {
      const far = Math.hypot(X(s) - x, Y(s) - y) + s.mag * 1.1;
      if (far < d) [d, best] = [far, s.id];
    }
    return best;
  };
  const place = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  /** join the star a line started from with another; the line then goes on from there if `on` */
  const join = (b: number): boolean => {
    const a = from!;
    const stays = o.onJoin!(a, b);
    if (stays && !chart.lines.some((l) => keyOf(l[0], l[1]) === keyOf(a, b))) chart.lines = [...chart.lines, [a, b]];
    if (!stays) {
      wrong = { line: [a, b], until: 0 };
      clearTimeout(timer);
      timer = setTimeout(() => {
        wrong = null;
        draw();
      }, 700);
    }
    return stays;
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    keys = false;
    pointer = place(e);
    const s = near(pointer.x, pointer.y);
    moved = false;
    dragging = s !== null;
    if (s !== null) {
      canvas.setPointerCapture(e.pointerId);
      if (from !== null && from !== s) {
        join(s);
        from = null;
        dragging = false;
      } else if (from === s) {
        from = null;
        dragging = false;
      } else from = s;
    } else from = null;
    over = s;
    draw();
  });
  canvas.addEventListener('pointermove', (e) => {
    pointer = place(e);
    const s = near(pointer.x, pointer.y);
    over = s;
    const passed = dragging && from !== null ? near(pointer.x, pointer.y, 15) : null;
    if (passed !== null && passed !== from && o.onPass?.(from!, passed)) {
      // so a whole figure can be drawn in one go; other stars on the way are passed by
      moved = true;
      join(passed);
      from = passed;
    } else if (dragging && from !== null && Math.hypot(pointer.x - X(at.get(from)!), pointer.y - Y(at.get(from)!)) > 30) moved = true;
    draw();
  });
  const up = () => {
    // after a tap the star stays chosen and waits for the second one
    if (dragging && moved) {
      if (from !== null && over !== null && over !== from) join(over);
      from = null;
    }
    dragging = false;
    if (from === null) pointer = null;
    draw();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', () => {
    from = over = null;
    up();
  });
  canvas.addEventListener('pointerleave', () => {
    if (dragging) return;
    over = pointer = null;
    draw();
  });
  canvas.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way && e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Escape') return;
    if (e.key === 'Escape' && from === null) return;
    e.preventDefault();
    e.stopPropagation();
    if (!keys || over === null) {
      keys = true;
      over ??= [...can].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]?.id ?? null;
    }
    const here = over === null ? null : at.get(over)!;
    if (!here) return;
    if (e.key === 'Escape') from = null;
    else if (way) {
      // the nearest star within about 50 degrees of the way asked for
      let best: number | null = null;
      let d = Infinity;
      for (const s of can) {
        const [dx, dy] = [s.x - here.x, s.y - here.y];
        const along = dx * way[0] + dy * way[1];
        const off = Math.abs(dx * way[1] + dy * way[0]);
        if (along <= 1e-6 || off > along * 1.2 || Math.abs(X(s) - w / 2) > w / 2 - 8 || Math.abs(Y(s) - hgt / 2) > hgt / 2 - 8) continue;
        const far = along + off * 1.4;
        if (far < d) [d, best] = [far, s.id];
      }
      if (best !== null) over = best;
    } else if (from === null) from = over;
    else if (from === over) from = null;
    else from = join(over!) ? over : null;
    pointer = from === null || over === null ? null : { x: X(at.get(over)!), y: Y(at.get(over)!) };
    draw();
  });
  return chart;
}
