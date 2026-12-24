// The tongue reader: a picture book of what Chinese medicine looks for in a tongue, a matching game with drawn
// tongues (the points and medals are all here, so they never depend on anybody's body), and an optional camera mirror
// that measures colour on this device. The rules are in tongue-check/match.model.ts, the drawings in draw.ts, the
// arithmetic of the mirror in model.ts and its views in mirror.ts. No server and no key are needed for any of it.
import './tongue-check.css';
import { forget } from '../core/comeBack';
import { MINIGAMES } from '../game/data';
import { fill, h, icon } from '../ui/dom';
import { drawTongue } from './tongue-check/draw';
import { MatchGame, MOST, RULES, type Card } from './tongue-check/match.model';
import { mirror, strip } from './tongue-check/mirror';
import { ASK, GROUPS, HEALTHY, NAMES, tradition, type Feature, type Look } from './tongue-check/names';
import { Kept } from './tongue-check/result';
import type { Page, PageApi } from './types';

type Part = 'learn' | 'match' | 'mirror';
const PARTS: [Part, string][] = [['learn', 'Learn'], ['match', 'Match'], ['mirror', 'Mirror']];
const ID = 'tongue-check';
const TICK = 'M5 12.5l4.5 4.5L19 7.5';

const picture = (look: Look, extra: Parameters<typeof drawTongue>[2], label: string): HTMLCanvasElement => {
  const c = h('canvas', { attrs: { width: 400, height: 488, role: 'img', 'aria-label': label } });
  drawTongue(c, look, extra);
  return c;
};
/** a tongue that shows one feature, with everything else as in a healthy one */
const showing = (f: Feature): Look => {
  const group = GROUPS.find((g) => (g.list as readonly string[]).includes(f))!;
  return { ...HEALTHY, [group.id]: f } as Look;
};

export const page: Page = {
  title: 'Tongue diagnosis',
  wide: true,
  render(body, api) {
    const main = h('div', { class: 'tc-main' });
    // what the mirror saw last: on its own tab in full, and on the other two in one line above them
    const kept = new Kept();
    const line = h('div', { class: 'tc-line-up' });
    let at: Part = 'learn';
    // the page was loaded again when the camera was allowed: straight to the mirror, which says so
    let again = api.part === 'mirror';
    const tabs = PARTS.map(([id, text]) => h('button', { text, attrs: { type: 'button', 'aria-pressed': 'false' }, on: { click: () => open(id) } }));
    let leave: (() => void) | void;
    const open = (part: Part) => {
      leave?.();
      at = part;
      fill(line, kept.taken && part !== 'mirror' ? strip(kept.taken, () => open('mirror')) : null);
      frame.classList.toggle('has-look', !!line.firstChild);
      tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(PARTS[i][0] === part)));
      main.className = `tc-main is-${part}`;
      main.replaceChildren();
      main.scrollTop = 0;
      leave = part === 'learn' ? learn(main, () => open('match')) : part === 'match' ? match(main, api, () => open('mirror')) : mirror(main, api, kept, () => open('match'), again);
    };
    const frame = h('div', { class: 'tc' }, h('div', { class: 'vsc-seg tc-tabs', attrs: { role: 'group', 'aria-label': 'Parts of tongue diagnosis' } }, ...tabs), line, main);
    fill(body, frame);
    open(again ? 'mirror' : 'learn');
    again = false;
    // gone for good when the page is closed, and when the browser goes to another address
    const wipe = () => {
      kept.forget();
      line.replaceChildren();
      frame.classList.remove('has-look');
      if (at === 'mirror') open('mirror');
    };
    addEventListener('pagehide', wipe);
    return () => {
      removeEventListener('pagehide', wipe);
      forget();
      leave?.();
      kept.forget();
      line.replaceChildren();
    };
  },
};

/* ================================================================ the picture book */
function learn(root: HTMLElement, toGame: () => void): void {
  const row = h('div', { class: 'tc-cards' });
  const note = h('p', { class: 'tc-note' });
  const chips = GROUPS.map((g) => h('button', { class: 'vsc-chip', text: g.tab, attrs: { type: 'button', 'aria-pressed': 'false' }, on: { click: () => show(g.id) } }));
  const show = (id: (typeof GROUPS)[number]['id']) => {
    const g = GROUPS.find((x) => x.id === id)!;
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(GROUPS[i].id === id)));
    fill(
      row,
      ...g.list.map((f, i) =>
        h(
          'figure',
          { class: 'tc-page' },
          picture(showing(f), { seed: 20 + i }, `A drawn tongue: ${NAMES[f].name}`),
          h('figcaption', {}, h('b', { text: NAMES[f].name }), h('span', { text: NAMES[f].see }), h('span', { class: 'tc-reads', text: tradition(f) })),
        ),
      ),
    );
    note.textContent = g.note;
  };
  fill(
    root,
    h('p', { class: 'tc-lead', text: 'Looking is the first of the four ways of examining in Chinese medicine, and the tongue is a large part of it. Physicians look at three things.' }),
    h('div', { class: 'tc-chips' }, ...chips, h('button', { class: 'vsc-btn is-primary is-small', attrs: { type: 'button' }, on: { click: toGame } }, h('span', {}, 'Play', h('span', { class: 'tc-long', text: ' the matching game' })))),
    row,
    note,
  );
  show('body');
}

/* ================================================================ the matching game */
function match(root: HTMLElement, api: PageApi, toMirror: () => void): () => void {
  const def = MINIGAMES.find((g) => g.id === ID)!;
  const clock = (): number => performance.now() / 1000;
  let game: MatchGame | null = null;
  let picked: number | null = null;
  let drag: { card: number; el: HTMLElement; x: number; y: number; moved: boolean } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const intro = () => {
    const best = api.best(ID);
    fill(
      root,
      h(
        'div',
        { class: 'tc-start' },
        h('div', { class: 'tc-pair', attrs: { 'aria-hidden': 'true' } }, ...(['red', 'yellow', 'marks'] as Feature[]).map((f, i) => picture(showing(f), { seed: 40 + i }, ''))),
        h(
          'div',
          {},
          h('h3', { text: 'Match the tongues' }),
          h('ul', {}, ...def.rules.map((r) => h('li', { text: r }))),
          h('p', { class: 'vsc-num vsc-muted', text: `Bronze at ${def.medals.bronze} points, silver at ${def.medals.silver}, gold at ${def.medals.gold}.${best ? ` Your best is ${best}.` : ''}` }),
          h('div', { class: 'tc-row' }, h('button', { class: 'vsc-btn is-primary', text: 'Start', attrs: { type: 'button' }, on: { click: begin } })),
        ),
      ),
    );
  };
  const begin = () => {
    game = new MatchGame(Math.floor(Math.random() * 2 ** 31), clock());
    round();
  };

  const round = () => {
    const g = game!;
    const r = g.round;
    picked = null;
    const say = h('p', { class: 'tc-say', attrs: { role: 'status', 'aria-live': 'polite' } });
    const score = h('b', { class: 'vsc-num', text: String(g.score) });
    const next = h('button', { class: 'vsc-btn is-primary', text: g.at === g.rounds.length - 1 ? 'See your score' : 'Next round', attrs: { type: 'button' } });
    next.hidden = true;
    const cards = new Map<number, HTMLElement>();
    const trays = new Map<number, HTMLElement>();

    const pick = (id: number | null) => {
      picked = id;
      for (const [k, el] of cards) el.setAttribute('aria-pressed', String(k === id));
      root.classList.toggle('is-picking', id !== null);
    };
    const put = (card: number, tray: number) => {
      const got = g.place(card, tray, clock());
      pick(null);
      if (!got) return;
      const el = cards.get(card)!;
      const to = trays.get(tray)!;
      say.className = `tc-say ${got.right ? 'is-right' : 'is-wrong'}`;
      say.textContent = got.say;
      if (!got.right) {
        api.sound('wrong');
        el.classList.add('is-no');
        clearTimeout(timer);
        timer = setTimeout(() => el.classList.remove('is-no'), 420);
        return;
      }
      api.sound(g.roundOver ? 'right' : 'find');
      el.classList.add('is-done');
      el.setAttribute('disabled', '');
      el.append(h('span', { class: 'tc-tag' }, icon(TICK, 16), r.trays.find((t) => t.card === tray)!.name));
      to.classList.add('is-done');
      to.setAttribute('disabled', '');
      to.append(h('small', { class: 'vsc-num', text: `+${got.points}` }));
      score.textContent = String(g.score);
      if (!g.roundOver) return;
      if (g.bonus) say.append(h('b', { class: 'vsc-num', text: ` No mistakes: ${g.bonus} more for speed.` }));
      next.hidden = false;
      next.focus({ preventScroll: true });
    };

    /** the name under the pointer, or close to it */
    const under = (x: number, y: number): number | null => {
      let best: number | null = null;
      let near = 26;
      for (const [id, el] of trays) {
        if (g.done.has(id)) continue;
        const b = el.getBoundingClientRect();
        const d = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
        if (d < near) [near, best] = [d, id];
      }
      return best;
    };
    const drop = (el: HTMLElement) => {
      el.style.transform = '';
      el.classList.remove('is-held');
      for (const t of trays.values()) t.classList.remove('is-over');
      drag = null;
    };
    const cardOf = (c: Card, i: number): HTMLElement => {
      const el: HTMLElement = h(
        'button',
        {
          class: 'tc-card',
          attrs: { type: 'button', 'aria-pressed': 'false', 'aria-label': `Tongue ${i + 1}` },
          on: {
            pointerdown: (e) => {
              if (e.button || g.done.has(c.id) || drag) return;
              drag = { card: c.id, el, x: e.clientX, y: e.clientY, moved: false };
              el.setPointerCapture(e.pointerId);
            },
            pointermove: (e) => {
              if (!drag || drag.card !== c.id) return;
              const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
              if (!drag.moved && Math.hypot(dx, dy) < 7) return;
              if (!drag.moved) pick(null);
              drag.moved = true;
              el.classList.add('is-held');
              el.style.transform = `translate(${dx}px, ${dy}px) scale(0.72)`;
              const over = under(e.clientX, e.clientY);
              for (const [id, t] of trays) t.classList.toggle('is-over', id === over);
            },
            pointerup: (e) => {
              if (!drag || drag.card !== c.id) return;
              const { moved } = drag;
              const to = moved ? under(e.clientX, e.clientY) : null;
              drop(el);
              if (to !== null) put(c.id, to);
              // the click that follows a drag is not a pick
              if (moved) el.dataset.dragged = '1';
            },
            pointercancel: () => drop(el),
            click: () => {
              if (el.dataset.dragged) return void delete el.dataset.dragged;
              if (g.done.has(c.id)) return;
              pick(picked === c.id ? null : c.id);
              if (picked !== null) api.sound('click');
            },
          },
        },
        picture(c.look, { light: c.light, paper: r.paper, seed: c.seed }, ''),
      );
      cards.set(c.id, el);
      return el;
    };
    const row = h('div', { class: 'tc-cards is-game' }, ...r.cards.map(cardOf));
    const names = h(
      'div',
      { class: 'tc-trays' },
      ...r.trays.map((t) => {
        const el = h('button', { class: 'tc-tray', attrs: { type: 'button' }, on: { click: () => (picked === null ? ((say.className = 'tc-say'), (say.textContent = 'Choose a tongue first, then its name.')) : put(picked, t.card)) } }, h('span', { text: t.name }));
        trays.set(t.card, el);
        return el;
      }),
    );
    next.addEventListener('click', () => {
      api.sound('click');
      g.next(clock());
      if (g.over) end();
      else round();
      // the button that had the keyboard is gone
      root.querySelector<HTMLElement>('.tc-card, .tc-end .is-primary')?.focus({ preventScroll: true });
    });
    say.textContent = r.ask;
    fill(
      root,
      h('div', { class: 'tc-bar' }, h('h3', { text: r.title }), h('span', { class: 'vsc-num vsc-muted', text: `Round ${g.at + 1} of ${RULES.rounds}` }), h('span', { class: 'tc-score' }, 'Score ', score)),
      row,
      h('p', { class: 'tc-do', text: 'Drag each tongue to its name. Or choose a tongue, then a name.' }),
      names,
      h('div', { class: 'tc-foot' }, say, next),
    );
  };

  const end = () => {
    const g = game!;
    const before = api.best(ID);
    const best = api.score(ID, g.score);
    const medal = (['gold', 'silver', 'bronze'] as const).find((m) => g.score >= def.medals[m]);
    api.sound(medal ? 'bell' : 'close');
    fill(
      root,
      h(
        'div',
        { class: 'tc-end' },
        h('p', { class: 'vsc-muted', text: 'All six rounds are done.' }),
        h('p', { class: 'tc-total vsc-num' }, h('b', { text: String(g.score) }), ` of ${MOST} points`),
        h('p', { text: medal ? `That is a ${medal} medal.` : `A bronze medal starts at ${def.medals.bronze} points.` }),
        h('p', { class: 'vsc-num', text: `${g.clean} of 24 tongues were right at the first try. ${g.score > before ? 'This is your best score so far.' : `Your best is ${best}.`}` }),
        h('p', { class: 'tc-note', text: 'Real tongues are harder. In a study from 2008, 30 practitioners answered the same questions about ten pictures of tongues. Only on about one question in five did at least 80% of them agree.' }),
        h('div', { class: 'tc-row' }, h('button', { class: 'vsc-btn is-primary', text: 'Play again', attrs: { type: 'button' }, on: { click: begin } }), h('button', { class: 'vsc-btn', text: 'Try the mirror', attrs: { type: 'button' }, on: { click: toMirror } })),
        h('p', { class: 'tc-ask', text: ASK }),
      ),
    );
    game = null;
  };

  intro();
  return () => {
    clearTimeout(timer);
    game = null;
    root.classList.remove('is-picking');
  };
}
