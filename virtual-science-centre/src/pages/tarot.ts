// The tarot table at the campfire. The student shuffles, turns three of 22 cards, reads what they say and marks how well
// it fits. Then, for whoever wants to know, the table shows how the trick works. Nothing of it is kept or sent.
import './tarot.css';
import { fill, h } from '../ui/dom';
import { BACK, face } from './fireside/tarot.art';
import { DECK, marked, PLACES, Reading, WHY } from './fireside/tarot.model';
import type { Page, PageApi } from './types';

export const page: Page = {
  title: 'The tarot table',
  wide: true,
  render(body, api) {
    const root = h('div', { class: 'ta' });
    fill(body, root);
    deck(root, api);
  },
};

const button = (text: string, main: boolean, test: string, click: () => void): HTMLButtonElement => h('button', { class: `vsc-btn${main ? ' is-primary' : ''}`, text, attrs: { type: 'button', 'data-test': test }, on: { click } });
/** one side of a card. The pictures are written in this code (fireside/tarot.art.ts), so they may go in as they are. */
function side(inner: string, kind: string): HTMLElement {
  const s = h('span', { class: `ta-side ${kind}`, attrs: { 'aria-hidden': 'true' } });
  s.innerHTML = `<svg viewBox="0 0 100 140">${inner}</svg>`;
  return s;
}

function deck(root: HTMLElement, api: PageApi): void {
  fill(
    root,
    h('div', { class: 'ta-start' }, h('div', { class: 'ta-stack' }, ...[0, 1, 2, 3].map(() => side(BACK, 'is-back'))), h('div', { class: 'ta-words' }, h('p', { class: 'ta-lead', text: `${DECK.length} cards lie on the cloth, each with its own picture. Three of them will tell you something about yourself.` }), h('p', { class: 'vsc-muted', text: 'It is a game, and nobody can see the future. Still, wait and see how well it fits.' }), button('Shuffle the cards', true, 'tarot-shuffle', () => table(root, api)))),
  );
}

function table(root: HTMLElement, api: PageApi): void {
  api.sound('whoosh');
  const g = new Reading(Math.floor(Math.random() * 2 ** 31));
  const say = h('p', { class: 'ta-ask', attrs: { role: 'status', 'aria-live': 'polite' } });
  const ask = (): void => void (say.textContent = g.full ? 'Three cards. Read them.' : `Choose ${['a first', 'a second', 'a third'][g.drawn.length]} card: ${PLACES[g.drawn.length].toLowerCase()}.`);
  const spread = h(
    'div',
    { class: `ta-spread${api.reducedMotion ? '' : ' is-dealt'}`, attrs: { role: 'group', 'aria-label': `${DECK.length} cards, face down` } },
    ...g.cards.map((c, i) => {
      const b: HTMLButtonElement = h(
        'button',
        {
          class: 'ta-card',
          attrs: { type: 'button', 'aria-label': `Card ${i + 1}, face down`, 'data-test': `tarot-card-${i}` },
          on: {
            click: () => {
              if (!g.draw(i)) return;
              api.sound('pop');
              b.classList.add('is-turned');
              b.setAttribute('aria-label', `${c.name}, card for ${PLACES[g.drawn.length - 1].toLowerCase()}`);
              b.append(h('span', { class: 'ta-badge vsc-num', text: String(g.drawn.length) }));
              ask();
              if (!g.full) return;
              for (const x of spread.querySelectorAll('button')) x.disabled = true;
              read.hidden = false;
              read.focus();
            },
          },
        },
        side(BACK, 'is-back'),
        side(face(c.id), 'is-face'),
      );
      b.style.setProperty('--i', String(i));
      return b;
    }),
  );
  const read = button('Read the three cards', true, 'tarot-read', () => reading(root, api, g));
  read.hidden = true;
  ask();
  fill(root, h('div', { class: 'ta-table' }, say, spread, h('div', { class: 'ta-foot' }, read)));
}

/** The three cards with their lines; `why` marks the words that make them fit anybody. */
function cards(g: Reading, why: boolean): HTMLElement {
  return h(
    'div',
    { class: 'ta-three' },
    ...g.lines.map(({ card, place, text }) => h('article', { class: 'ta-read' }, side(face(card.id), 'is-face'), h('div', {}, h('small', { text: place }), h('h3', { text: card.name }), h('p', { class: 'ta-word', text: card.word }), h('p', { class: 'ta-line' }, ...(why ? marked(text).map((m) => (m.mark ? h('mark', { text: m.text }) : m.text)) : [text]))))),
  );
}

function reading(root: HTMLElement, api: PageApi, g: Reading): void {
  api.sound('open');
  api.did('beach-tarot');
  const next = h('div', { class: 'ta-foot' }, button('Why did that fit?', true, 'tarot-why', () => why(root, api, g)), button('Draw again', false, 'tarot-again', () => table(root, api)));
  next.hidden = true;
  const marks = h(
    'div',
    { class: 'ta-marks', attrs: { role: 'group', 'aria-label': 'How well does it fit, from 0 to 5' } },
    ...[0, 1, 2, 3, 4, 5].map((n) =>
      h('button', {
        class: 'vsc-num',
        text: String(n),
        attrs: { type: 'button', 'aria-pressed': 'false', 'data-test': `tarot-fit-${n}` },
        on: {
          click: (e) => {
            api.sound('click');
            g.fits = n;
            for (const b of marks.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === e.currentTarget));
            next.hidden = false;
            next.scrollIntoView({ block: 'nearest', behavior: api.reducedMotion ? 'auto' : 'smooth' });
          },
        },
      }),
    ),
  );
  fill(root, h('div', { class: 'ta-table' }, cards(g, false), h('div', { class: 'ta-rate' }, h('p', { class: 'ta-ask', text: 'How well does that fit you?' }), marks, h('p', { class: 'ta-ends vsc-muted' }, h('span', { text: '0: not at all' }), h('span', { text: '5: very well' }))), next));
  root.querySelector<HTMLElement>('.ta-read h3')?.scrollIntoView({ block: 'nearest' });
}

function why(root: HTMLElement, api: PageApi, g: Reading): void {
  api.sound('find');
  api.did('beach-tarot-why');
  fill(
    root,
    h(
      'div',
      { class: 'ta-table' },
      h('div', { class: 'ta-why' }, h('h3', { text: WHY.title }), h('p', { class: 'ta-yours', text: `You gave your cards ${g.fits} out of 5.` }), h('p', { text: WHY.chance }), h('p', { text: WHY.words }), h('p', {}, h('b', { text: 'You are not the only one. ' }), WHY.study), h('p', { class: 'ta-test', text: WHY.test }), h('p', { class: 'vsc-muted', text: WHY.past })),
      cards(g, true),
      h('div', { class: 'ta-foot' }, button('Draw again', true, 'tarot-again', () => table(root, api)), button('Leave the table', false, 'tarot-leave', () => api.close())),
    ),
  );
}
