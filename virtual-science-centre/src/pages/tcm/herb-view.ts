// The herb pages: a cabinet with drawers that slide open, and a shelf of kitchen herbs. Two pages show it: the wall
// of drawers in the hall opens on the cabinet, and the herb book in the garden opens on the kitchen shelf.
import { fill, h } from '../../ui/dom';
import type { Page, PageApi } from '../types';
import { ADVICE, HERBS, KITCHEN, type Herb, type KitchenHerb } from './herbs';
import { herbCanvas } from './pictures';
import './herb-view.css';

/** this many drawers opened counts as having looked through the cabinet */
const ENOUGH = 5;
/** kept between visits to the page, until the game is closed */
const opened = new Set<string>();

type Tab = 'cabinet' | 'kitchen';

export function herbPage(title: string, start: Tab): Page {
  return { title, wide: true, render: (body, api) => render(body, api, start) };
}

const fact = (label: string, text: string, kind = ''): HTMLElement => h('div', { class: `th-fact ${kind}` }, h('h4', { text: label }), h('p', { text }));

function render(body: HTMLElement, api: PageApi, start: Tab): void {
  let tab: Tab = start;
  const tabs = (['cabinet', 'kitchen'] as const).map((id) =>
    h('button', { text: id === 'cabinet' ? 'Wall of drawers' : 'Kitchen herbs', attrs: { type: 'button', 'data-test': `herbs-${id}` }, on: { click: () => show(id) } }),
  );
  const count = h('p', { class: 'th-count vsc-muted', attrs: { 'aria-live': 'polite' } });
  const shelf = h('div', { class: 'th-shelf', attrs: { role: 'group' } });
  const card = h('article', { class: 'th-card', attrs: { 'aria-live': 'polite', tabindex: 0 } });
  const root = h('div', { class: 'th' }, h('div', { class: 'th-top' }, h('div', { class: 'vsc-seg', attrs: { role: 'group', 'aria-label': 'Which herbs' } }, ...tabs), count), h('div', { class: 'th-main' }, shelf, card));
  body.append(root);

  const buttons = new Map<string, HTMLButtonElement>();

  function picture(id: string): HTMLElement {
    const pic = herbCanvas(id, 380, 190);
    pic.className = 'th-pic';
    pic.setAttribute('role', 'img');
    return pic;
  }

  function press(id: string): void {
    for (const [k, b] of buttons) {
      const on = k === id && b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      b.style.removeProperty('--pull');
    }
    const b = buttons.get(id);
    const on = b?.getAttribute('aria-pressed') === 'true';
    api.sound(on ? 'open' : 'close');
    if (!on) return tab === 'cabinet' ? introCabinet() : introKitchen();
    if (tab === 'cabinet') {
      const before = opened.size;
      opened.add(id);
      b?.classList.add('was-open');
      if (b) roomFor(b);
      if (before < ENOUGH && opened.size >= ENOUGH) api.did('tcm-saw-drawers');
      counted();
      showHerb(HERBS.find((x) => x.id === id)!);
    } else showKitchen(KITCHEN.find((x) => x.id === id)!);
    card.scrollTop = 0;
  }

  /** scroll the cabinet so that an open drawer, which stands out below its own place, is seen whole */
  function roomFor(b: HTMLElement): void {
    const low = b.offsetTop + b.offsetHeight * 1.65 - (shelf.scrollTop + shelf.clientHeight);
    const high = b.offsetTop - 8 - shelf.scrollTop;
    if (high < 0) shelf.scrollTop += high;
    else if (low > 0) shelf.scrollTop += Math.min(low, high);
  }

  function counted(): void {
    count.textContent = tab === 'cabinet' ? `${opened.size} of ${HERBS.length} drawers opened` : `${KITCHEN.length} herbs from the kitchen`;
  }

  function showHerb(x: Herb): void {
    fill(
      card,
      h('div', { class: 'th-pic-box is-drawer' }, picture(x.id)),
      h('h3', { class: 'th-name vsc-display' }, h('span', { text: x.name }), h('span', { class: 'th-zh', text: x.zh, attrs: { lang: 'zh' } })),
      h('p', { class: 'th-latin' }, h('span', { text: x.pinyin }), ' · ', h('i', { text: x.latin, attrs: { lang: 'la' } }), ` · ${x.part}`),
      fact('In Chinese medicine', x.tradition, 'is-tradition'),
      fact('What science has found', x.science, 'is-science'),
      x.care ? fact('Take care', x.care, 'is-care') : null,
      h('p', { class: 'th-advice', text: ADVICE }),
      h('p', { class: 'th-source', text: `Source: ${x.source}.` }),
    );
  }

  function showKitchen(x: KitchenHerb): void {
    fill(
      card,
      h('div', { class: 'th-pic-box' }, picture(x.id)),
      h('h3', { class: 'th-name vsc-display' }, h('span', { text: x.name })),
      h('p', { class: 'th-latin' }, h('i', { text: x.latin, attrs: { lang: 'la' } })),
      fact('The part we eat', `${x.part[0].toUpperCase()}${x.part.slice(1)}.`),
      fact('In the kitchen', x.kitchen, 'is-tradition'),
      fact('Science', x.science, 'is-science'),
      h('p', { class: 'th-source', text: `Source: ${x.source}.` }),
    );
  }

  function introCabinet(): void {
    fill(
      card,
      h('h3', { class: 'th-name vsc-display', text: 'Slide a drawer open' }),
      h('p', { text: 'A medicine shop keeps hundreds of dried herbs in a wall of small drawers, and the people who work there know each one by heart. Here are sixteen well-known ones.' }),
      h('p', { text: 'Every card keeps two things apart: what the tradition says, and what tests have shown.' }),
      h('p', { class: 'th-advice', text: ADVICE }),
    );
  }

  function introKitchen(): void {
    fill(
      card,
      h('h3', { class: 'th-name vsc-display', text: 'Pick a herb' }),
      h('p', { text: 'These grow in pots and beds in the herb garden outside. Each one ends up in somebody\'s dinner, and each one has a piece of science in it.' }),
    );
  }

  /** the front of a drawer follows a mouse that pulls it; a finger only has to tap, so that the cabinet can still be scrolled */
  function pull(b: HTMLButtonElement, id: string): void {
    let from = 0;
    let moved = false;
    let held = false;
    b.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      held = true;
      moved = false;
      from = e.clientY;
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', (e) => {
      if (!held) return;
      const dy = e.clientY - from;
      if (Math.abs(dy) > 5) moved = true;
      if (!moved) return;
      const open = b.getAttribute('aria-pressed') === 'true' ? 1 : 0;
      b.classList.add('is-held');
      b.style.setProperty('--pull', String(Math.max(0, Math.min(1, open + dy / (b.offsetHeight * 0.55)))));
    });
    const end = (): void => {
      if (!held) return;
      held = false;
      b.classList.remove('is-held');
      if (!moved) return;
      const at = Number(b.style.getPropertyValue('--pull') || 0);
      const open = b.getAttribute('aria-pressed') === 'true';
      if (at > 0.4 !== open) press(id);
      b.style.removeProperty('--pull');
    };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('click', () => {
      // a pull has already done its work
      if (moved) moved = false;
      else press(id);
    });
  }

  function show(next: Tab): void {
    tab = next;
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (tab === 'cabinet'))));
    shelf.className = `th-shelf is-${tab}`;
    shelf.setAttribute('aria-label', tab === 'cabinet' ? 'The wall of drawers' : 'Kitchen herbs');
    buttons.clear();
    if (tab === 'cabinet') {
      fill(
        shelf,
        ...HERBS.map((x) => {
          const b = h(
            'button',
            { class: `th-drawer${opened.has(x.id) ? ' was-open' : ''}`, attrs: { type: 'button', 'aria-pressed': 'false', 'data-test': `drawer-${x.id}`, 'aria-label': `${x.name}, ${x.zh}` } },
            h('span', { class: 'th-well' }, herbCanvas(x.id, 170, 74)),
            h('span', { class: 'th-front' }, h('span', { class: 'th-label' }, h('b', { text: x.zh, attrs: { lang: 'zh' } }), h('span', { text: x.short ?? x.name })), h('i', { class: 'th-pull' })),
          );
          pull(b, x.id);
          buttons.set(x.id, b);
          return b;
        }),
      );
      introCabinet();
    } else {
      fill(
        shelf,
        ...KITCHEN.map((x) => {
          const b = h('button', { class: 'th-pot', attrs: { type: 'button', 'aria-pressed': 'false', 'data-test': `kitchen-${x.id}` }, on: { click: () => press(x.id) } }, herbCanvas(x.id, 150, 104), h('span', { text: x.name }));
          buttons.set(x.id, b);
          return b;
        }),
      );
      introKitchen();
    }
    shelf.scrollTop = 0;
    counted();
  }
  show(tab);
}
