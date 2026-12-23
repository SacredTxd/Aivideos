// The acupuncture chart: the whole figure with its fourteen channels, close pictures of its parts, and twenty-four
// points to press on. Each point opens a card with its name, its place, what tradition uses it for and what fair
// trials have shown. A search box and a list lead to the same cards from the keyboard. The words are in
// tcm/points.ts and the drawings in tcm/figure.ts.
import { fill, h, icon } from '../ui/dom';
import { ICON } from '../ui/icons';
import { DOORS, paintView, placeIn, regionName, VIEWS } from './tcm/figure';
import { CHANNELS, findPoints, HANDS, NOT_CERTAIN, POINTS, REGIONS, type ChartPoint, type RegionId } from './tcm/points';
import type { Page } from './types';
import './tcm-chart.css';

/** this many points looked at counts as having read the chart */
const ENOUGH = 5;
const seen = new Set<string>();

export const page: Page = {
  title: 'Acupuncture chart',
  wide: true,
  render(body, api) {
    let view: 'whole' | RegionId = 'whole';
    let chosen: ChartPoint | null = null;

    const views: ['whole' | RegionId, string][] = [['whole', 'Whole body'], ...REGIONS.map((r): [RegionId, string] => [r.id, r.short])];
    const tabs = views.map(([id, name]) =>
      h('button', { text: name, attrs: { type: 'button', 'data-test': `chart-${id}`, 'aria-label': id === 'whole' ? name : regionName(id) }, on: { click: () => look(id) } }),
    );
    const canvas = h('canvas', { class: 'tac-canvas', attrs: { 'aria-hidden': 'true' } });
    const over = h('div', { class: 'tac-over' });
    const sheet = h('div', { class: 'tac-sheet' }, canvas, over);
    const chart = h('div', { class: 'tac-chart' }, sheet);
    const search = h('input', { class: 'vsc-input tac-search', attrs: { type: 'search', placeholder: 'Find a point: PC6, Hegu, 合谷', 'aria-label': 'Find a point by its code or name', 'data-test': 'chart-search', autocomplete: 'off', spellcheck: 'false' }, on: { input: () => list() } });
    const side = h('div', { class: 'tac-side-body', attrs: { 'aria-live': 'polite' } });
    const root = h(
      'div',
      { class: 'tac' },
      h('div', { class: 'tac-left' }, h('div', { class: 'vsc-seg tac-tabs', attrs: { role: 'group', 'aria-label': 'Which part of the body' } }, ...tabs), chart),
      h('div', { class: 'tac-side' }, search, side),
    );
    body.append(root);

    /* ---- the picture ---- */
    function draw(): void {
      const V = VIEWS[view];
      const pad = getComputedStyle(chart);
      const k = Math.min((chart.clientWidth - 2 * parseFloat(pad.paddingLeft)) / V.w, (chart.clientHeight - 2 * parseFloat(pad.paddingTop)) / V.h);
      if (!(k > 0)) return;
      const w = V.w * k;
      const hh = V.h * k;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      sheet.style.width = `${w}px`;
      sheet.style.height = `${hh}px`;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hh * dpr);
      const c = canvas.getContext('2d');
      if (c) {
        c.scale(k * dpr, k * dpr);
        paintView(c, view);
      }
      const place = (el: HTMLElement, x: number, y: number): void => {
        el.style.left = `${((x / V.w) * 100).toFixed(3)}%`;
        el.style.top = `${((y / V.h) * 100).toFixed(3)}%`;
      };
      const marks: HTMLElement[] = [];
      if (view === 'whole') {
        // the points are too close together here, so a press opens the part they are on
        for (const d of DOORS) {
          const a = placeIn('whole', { on: d.on, x: d.x, y: Math.max(d.y, -1.2) });
          if (!a) continue;
          const el = h('button', { class: 'tac-door', attrs: { type: 'button', 'aria-label': `Look closer: ${regionName(d.region)}`, title: regionName(d.region), 'data-test': `door-${d.region}-${d.on}` }, on: { click: () => look(d.region) } });
          place(el, a.x, a.y);
          el.style.width = `${(d.w / V.w) * 100}%`;
          el.style.height = `${(d.h / V.h) * 100}%`;
          marks.push(el);
        }
      } else {
        for (const s of V.shown) {
          if (!s.caption) continue;
          const el = h('span', { class: 'tac-caption', text: s.caption });
          place(el, s.x + s.size[0] / 2, V.h);
          marks.push(el);
        }
        for (const p of POINTS) {
          if (p.region !== view) continue;
          const a = placeIn(view, p.at);
          if (!a) continue;
          const on = chosen?.code === p.code;
          const el = h(
            'button',
            { class: `tac-dot is-${p.label}${seen.has(p.code) ? ' was-seen' : ''}`, attrs: { type: 'button', 'aria-pressed': String(on), 'aria-label': `${p.code} ${p.name}`, 'data-test': `dot-${p.code}` }, on: { click: () => choose(p) } },
            h('i'),
            h('b', { text: p.code }),
          );
          el.style.setProperty('--line', CHANNELS[p.channel].colour);
          place(el, a.x, a.y);
          marks.push(el);
        }
      }
      fill(over, ...marks);
    }

    function look(id: 'whole' | RegionId): void {
      if (id !== view) api.sound('click');
      view = id;
      if (chosen && chosen.region !== id) chosen = null;
      tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(views[i][0] === id)));
      tabs[views.findIndex((v) => v[0] === id)].scrollIntoView({ block: 'nearest', inline: 'center' });
      draw();
      if (chosen) card(chosen);
      else list();
    }

    /* ---- the words beside it ---- */
    function choose(p: ChartPoint): void {
      const before = seen.size;
      seen.add(p.code);
      if (before < ENOUGH && seen.size >= ENOUGH) api.did('tcm-saw-chart');
      chosen = p;
      api.sound('ping');
      // the parts of the body have a picture each: go to the one this point is on
      view = p.region;
      tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(views[i][0] === view)));
      tabs[views.findIndex((v) => v[0] === view)].scrollIntoView({ block: 'nearest', inline: 'center' });
      draw();
      card(p);
    }

    const part = (label: string, text: string, kind: string): HTMLElement => h('div', { class: `tac-fact ${kind}` }, h('h4', { text: label }), h('p', { text }));

    function card(p: ChartPoint): void {
      const back = h('button', { class: 'vsc-btn is-small tac-back', attrs: { type: 'button', 'data-test': 'chart-back' }, on: { click: () => {
        chosen = null;
        draw();
        list();
        side.querySelector<HTMLElement>(`[data-code="${p.code}"]`)?.focus();
      } } }, icon(ICON.left, 16), 'Back to the list');
      fill(
        side,
        h('article', { class: 'tac-card' },
          back,
          h('h3', { class: 'vsc-display tac-name' }, h('span', { class: 'tac-code', text: p.code }), h('span', { class: 'tac-zh', text: p.zh, attrs: { lang: 'zh' } }), h('span', { text: p.pinyin })),
          h('p', { class: 'tac-channel' }, h('i', { attrs: { style: `background:${CHANNELS[p.channel].colour}` } }), `${CHANNELS[p.channel].name}${p.channel === 'GV' || p.channel === 'CV' ? '' : ' channel'}`),
          part('Where it is', p.where, ''),
          part('Used in Chinese medicine for', p.use, 'is-tradition'),
          part('What fair trials show', p.trials ?? NOT_CERTAIN, 'is-trials'),
          h('p', { class: 'tac-hands', text: HANDS }),
          h('p', { class: 'tac-source', text: `Place: World Health Organization standard, 2008.${p.source ? ` ${p.source}.` : ''}` }),
        ),
      );
      side.scrollTop = 0;
    }

    function list(): void {
      const found = findPoints(search.value).filter((p) => view === 'whole' || search.value || p.region === view);
      const intro = search.value
        ? found.length ? `${found.length} of ${POINTS.length} points` : 'No point on this chart has that name.'
        : view === 'whole'
          ? 'Fine lines show the fourteen channels, or meridians, along which tradition says that qi flows. Scientists have not found such channels in the body, but the points are still named after them. Press a part of the figure to look closer.'
          : `Press a point on the picture: ${regionName(view).toLowerCase()}.`;
      fill(
        side,
        h('p', { class: 'tac-intro', text: intro }),
        h('div', { class: 'tac-list' }, ...found.map((p) =>
          h('button', { class: `tac-item${seen.has(p.code) ? ' was-seen' : ''}`, attrs: { type: 'button', 'data-code': p.code, 'data-test': `point-${p.code}` }, on: { click: () => choose(p) } },
            h('i', { attrs: { style: `background:${CHANNELS[p.channel].colour}` } }), h('b', { text: p.code }), h('span', { text: p.name }), h('span', { class: 'tac-zh', text: p.zh, attrs: { lang: 'zh' } })),
        )),
        h('p', { class: 'tac-source', text: `${POINTS.length} of the 361 points in the World Health Organization's standard of 2008. The figure and its lines are simplified.` }),
      );
      side.scrollTop = 0;
    }
    search.addEventListener('focus', () => {
      if (chosen) search.select();
    });

    const watch = new ResizeObserver(() => draw());
    watch.observe(chart);
    look('whole');
    return () => watch.disconnect();
  },
};
