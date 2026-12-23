// The posters in the oceanarium's entrance hall, to read at leisure: the same words, figures, sources and pictures as
// on the wall (src/world/aqua/posters.ts), as text that can be made larger, selected and read aloud.
import './aqua-posters.css';
import { fill, h } from '../ui/dom';
import { joined } from '../world/aqua/signs';
import { look } from '../world/aqua/look';
import { drawArt, posterOf, POSTERS, WEB_LINKS, WEB_NODES, type PosterId } from '../world/aqua/posters';
import type { Page } from './types';

const TABS: Record<PosterId, string> = { fin: 'Shark fin soup', web: 'Who eats whom', threats: 'The sea in trouble', class: 'What a class can do' };
/** the picture's width to its height */
const SHAPE: Record<PosterId, number> = { fin: 1.5, web: 0.95, threats: 2.4, class: 2 };
const ALT: Record<PosterId, string> = {
  fin: 'A whole shark swims above a bowl of soup.',
  web: 'A food web. Its arrows are listed in words under the picture.',
  threats: 'Three pictures: a net full of fish, a white coral, and plastic in the water.',
  class: 'A row of students on a beach.',
};

export const page: Page = {
  title: 'Posters',
  wide: true,
  render(body, api) {
    let watch: ResizeObserver | null = null;
    const show = (id: PosterId): void => {
      watch?.disconnect();
      look.poster = id;
      // a poster read here counts as read, as it does at the wall
      api.did(`aqua-poster-${id}`);
      const p = posterOf(id);
      const art = h('canvas', { attrs: { role: 'img', 'aria-label': ALT[id] } });
      const sheet = h(
        'article',
        { class: `ap-sheet is-${id}` },
        h('header', {}, h('h3', { text: p.title }), h('p', { text: p.lead })),
        h('figure', { class: 'ap-art' }, art),
        h(
          'div',
          { class: 'ap-text' },
          ...p.blocks.map((b, i) => h('section', {}, h('h4', { text: id === 'class' ? `${i + 1}. ${b.head}` : b.head }), h('p', { text: joined(b.text) }), b.help ? h('p', { class: 'ap-help', text: joined(`What helps: ${b.help}`) }) : null)),
          id === 'web' ? h('section', {}, h('h4', { text: 'The arrows in words' }), h('ul', { class: 'ap-list' }, ...eaters().map(([who, by]) => h('li', { text: `${who} → ${by}` })))) : null,
        ),
        h('ul', { class: 'ap-src' }, ...p.sources.map((s) => h('li', { text: s }))),
      );
      sheet.style.background = p.paper;
      sheet.style.color = p.ink;
      for (const e of sheet.querySelectorAll<HTMLElement>('h4')) e.style.color = p.accent;
      for (const e of sheet.querySelectorAll<HTMLElement>('.ap-help')) e.style.color = '#a8f0c0';
      fill(
        body,
        h(
          'div',
          { class: 'ap' },
          h('div', { class: 'vsc-seg ap-tabs', attrs: { role: 'group', 'aria-label': 'Posters' } }, ...POSTERS.map((x) => h('button', { text: TABS[x.id], attrs: { type: 'button', 'aria-pressed': String(x.id === id) }, on: { click: () => x.id !== id && show(x.id) } }))),
          sheet,
        ),
      );
      const paint = (): void => {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        const w = art.clientWidth;
        if (!w) return;
        const [cw, ch] = [Math.round(w * ratio), Math.round((w * ratio) / SHAPE[id])];
        if (art.width === cw && art.height === ch) return;
        art.width = cw;
        art.height = ch;
        const c = art.getContext('2d')!;
        c.scale(ratio, ratio);
        drawArt(id, c, w, w / SHAPE[id]);
      };
      art.style.aspectRatio = String(SHAPE[id]);
      paint();
      watch = new ResizeObserver(paint);
      watch.observe(art);
    };
    show(look.poster);
    return () => watch?.disconnect();
  },
};

/** each thing that is eaten, with everything that eats it, in the order of the web from the bottom up */
function eaters(): [string, string][] {
  const label = (id: string): string => WEB_NODES.find((n) => n.id === id)!.label;
  return WEB_NODES.filter((n) => WEB_LINKS.some(([a]) => a === n.id))
    .sort((a, b) => a.level - b.level)
    .map((n) => [n.label, WEB_LINKS.filter(([a]) => a === n.id).map(([, b]) => label(b).toLowerCase()).join(', ')]);
}
