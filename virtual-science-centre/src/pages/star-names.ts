// Name that constellation: eight rounds on charts of the real sky. In some the student joins the stars of a figure by
// hand, in others chooses its name among four. After that, or straight away, a constellation of one's own: joined by
// hand over real stars and named with words from two lists. It is never kept or sent anywhere. The charts and the
// rules are in star-names/sky.model.ts, the canvas is in star-names/chart.ts.
import './star-names.css';
import { MINIGAMES } from '../game/data';
import { fill, h } from '../ui/dom';
import { makeChart, sketch, type Chart2D } from './star-names/chart';
import { brightest, chartAt, chartOf, FIRST, keyOf, MOST, NAMES, PATCHES, PATCH_REACH, PLAN, SECOND, StarGame } from './star-names/sky.model';
import type { Page, PageApi } from './types';

const ID = 'star-names';

export const page: Page = {
  title: 'Name that constellation',
  wide: true,
  render(body, api) {
    const root = h('div', { class: 'sn' });
    fill(body, root);
    let chart: Chart2D | null = null;
    const show = (c: Chart2D | null): HTMLCanvasElement | null => {
      chart?.dispose();
      chart = c;
      return c?.canvas ?? null;
    };
    intro(root, api, show);
    return () => void show(null);
  },
};

type Show = (c: Chart2D | null) => HTMLCanvasElement | null;
const button = (text: string, main: boolean, click: () => void): HTMLButtonElement => h('button', { class: `vsc-btn${main ? ' is-primary' : ''}`, text, attrs: { type: 'button' }, on: { click } });

function intro(root: HTMLElement, api: PageApi, show: Show): void {
  const def = MINIGAMES.find((g) => g.id === ID)!;
  const best = api.best(ID);
  const orion = chartOf('Ori');
  const c = makeChart({ stars: orion.stars, label: 'The stars of Orion, joined by lines' });
  c.lines = orion.lines;
  fill(
    root,
    h(
      'div',
      { class: 'sn-start' },
      show(c),
      h(
        'div',
        { class: 'sn-side' },
        h('ul', {}, ...def.rules.map((r) => h('li', { text: r }))),
        h('p', { class: 'vsc-num vsc-muted', text: `Bronze at ${def.medals.bronze} points, silver at ${def.medals.silver}, gold at ${def.medals.gold}.${best ? ` Your best is ${best}.` : ''}` }),
        h('div', { class: 'sn-row' }, button('Start', true, () => play(root, api, show)), button('Make your own', false, () => own(root, api, show))),
      ),
    ),
  );
}

function play(root: HTMLElement, api: PageApi, show: Show): void {
  const g = new StarGame(Math.floor(Math.random() * 2 ** 31));

  const round = () => {
    const r = g.round;
    const { stars, lines } = chartOf(r.abbr, r.turn);
    const [name, meaning] = NAMES[r.abbr];
    const say = h('p', { class: 'sn-say', attrs: { role: 'status', 'aria-live': 'polite' } });
    const score = h('b', { class: 'vsc-num', text: String(g.score) });
    const next = button(g.at === g.rounds.length - 1 ? 'See your score' : 'Next round', true, () => {
      api.sound('click');
      g.next();
      if (g.over) end();
      else round();
    });
    next.hidden = true;
    const star = brightest(r.abbr);
    const about = `${name}, ${meaning}.${star ? ` Its brightest star is ${star}.` : ''}`;
    const done = (points: number) => {
      score.textContent = String(g.score);
      say.append(h('b', { class: 'vsc-num', text: ` ${points ? `+${points}` : 'No points'}` }));
      c.title = name;
      c.ink = points ? '#8ff0b4' : '#8fc7ff';
      c.draw();
      next.hidden = false;
      next.focus({ preventScroll: true });
    };
    const tell = (kind: '' | 'is-right' | 'is-wrong', text: string) => {
      say.className = `sn-say ${kind}`;
      say.textContent = text;
    };

    let c: Chart2D;
    let tools: HTMLElement;
    let ask: string;
    if (r.kind === 'join') {
      const faintest = Math.max(...stars.filter((s) => lines.some((l) => l.includes(s.id))).map((s) => s.mag));
      c = makeChart({
        stars,
        label: `A piece of the sky. Join the stars of ${name}. Arrow keys move from star to star, Space starts a line and joins the next star.`,
        pick: (s) => s.mag <= faintest + 0.15,
        onPass: (a, b) => !g.joined.has(keyOf(a, b)) && lines.some((l) => keyOf(l[0], l[1]) === keyOf(a, b)),
        onJoin(a, b) {
          const got = g.join(a, b);
          if (got.result === 'wrong') {
            api.sound('wrong');
            tell('is-wrong', 'That line is not part of the figure. Compare with the drawing.');
            return false;
          }
          if (got.result === 'again') return g.joined.has(keyOf(a, b));
          api.sound(got.points === undefined ? 'find' : 'right');
          tell(got.points === undefined ? '' : 'is-right', got.points === undefined ? `${g.joined.size} of ${lines.length} lines` : about);
          // the chart adds the last line after this
          if (got.points !== undefined) queueMicrotask(() => done(got.points!));
          return true;
        },
      });
      ask = `Find ${name} among the stars and join them: ${lines.length} lines.${Math.abs(r.turn) > 12 ? ' On this chart it is turned.' : ''}`;
      tools = h('div', { class: 'sn-tools is-join' }, sketch(chartOf(r.abbr).stars, lines, `Drawing of ${name}`), h('p', { class: 'vsc-muted', text: 'Drag from star to star, or tap one star and then the next.' }));
    } else {
      c = makeChart({ stars, label: 'A piece of the sky with one constellation in the middle' });
      const help = button('Show the lines (half points)', false, () => {
        g.help();
        c.lines = lines;
        c.draw();
        help.disabled = true;
        api.sound('click');
      });
      const names = r.choices.map((abbr) => {
        const b: HTMLButtonElement = h('button', {
          class: 'sn-name',
          attrs: { type: 'button' },
          on: {
            click: () => {
              const points = g.name(abbr);
              if (points === null) return;
              names.forEach((el, i) => {
                el.disabled = true;
                el.classList.toggle('is-right', r.choices[i] === r.abbr);
              });
              b.classList.toggle('is-wrong', !points);
              help.disabled = true;
              api.sound(points ? 'right' : 'wrong');
              tell(points ? 'is-right' : 'is-wrong', points ? about : `This is ${about}`);
              c.lines = lines;
              done(points);
            },
          },
        }, h('b', { text: NAMES[abbr][0] }), h('span', { text: NAMES[abbr][1] }));
        return b;
      });
      ask = 'Which constellation stands in the middle?';
      tools = h('div', { class: 'sn-tools is-name' }, ...names, help);
    }
    fill(
      root,
      h('div', { class: 'sn-bar' }, h('span', { class: 'vsc-num vsc-muted', text: `Round ${g.at + 1} of ${PLAN.length}` }), h('span', { class: 'sn-score' }, 'Score ', score)),
      h('div', { class: 'sn-play' }, show(c), h('div', { class: 'sn-side' }, h('p', { class: 'sn-ask', text: ask }), tools, h('div', { class: 'sn-foot' }, say, next))),
    );
    // whoever plays with the keyboard goes on from here
    (r.kind === 'join' ? c.canvas : root.querySelector<HTMLElement>('.sn-name'))?.focus({ preventScroll: true });
  };

  const end = () => {
    show(null);
    const def = MINIGAMES.find((m) => m.id === ID)!;
    const before = api.best(ID);
    const best = api.score(ID, g.score);
    const medal = (['gold', 'silver', 'bronze'] as const).find((m) => g.score >= def.medals[m]);
    api.sound(medal ? 'bell' : 'close');
    fill(
      root,
      h(
        'div',
        { class: 'sn-end' },
        h('p', { class: 'sn-total vsc-num' }, h('b', { text: String(g.score) }), ` of ${MOST} points`),
        h('p', { text: medal ? `That is a ${medal} medal.` : `A bronze medal starts at ${def.medals.bronze} points.` }),
        h('p', { class: 'vsc-num', text: `${g.clean} of ${PLAN.length} rounds without a mistake or help. ${g.score > before ? 'This is your best score so far.' : `Your best is ${best}.`}` }),
        h('p', { class: 'sn-note', text: 'All of these can be seen from Singapore in the course of a year. The sky has 88 constellations with official names. Astronomers agreed on the list in 1922, but people have drawn pictures in the stars for thousands of years. Now draw your own.' }),
        h('div', { class: 'sn-row' }, button('Make your own', true, () => own(root, api, show)), button('Play again', false, () => play(root, api, show))),
      ),
    );
    root.querySelector<HTMLElement>('.is-primary')?.focus({ preventScroll: true });
  };
  round();
}

function own(root: HTMLElement, api: PageApi, show: Show): void {
  let patch = Math.floor(Math.random() * PATCHES.length);
  const list = (id: string, label: string, words: readonly string[]) => {
    const s = h('select', { attrs: { id: `sn-${id}`, 'aria-label': label }, on: { change: () => name() } }, ...words.map((w) => h('option', { text: w, attrs: { value: w } })));
    s.selectedIndex = Math.floor(Math.random() * words.length);
    return s;
  };
  const [first, second] = [list('first', 'First word of the name', FIRST), list('second', 'Second word of the name', SECOND)];
  let c: Chart2D;
  const holder = h('div', { class: 'sn-holder' });
  const undo = button('Undo', false, () => {
    c.lines = c.lines.slice(0, -1);
    name();
    api.sound('click');
  });
  const name = () => {
    undo.disabled = c.lines.length === 0;
    // a figure begins with its second line
    c.title = c.lines.length > 1 ? `The ${first.value} ${second.value}` : '';
    c.draw();
  };
  const sky = () => {
    c = makeChart({
      stars: chartAt(...PATCHES[patch], PATCH_REACH),
      label: 'A piece of the sky for your own constellation. Arrow keys move from star to star, Space starts a line and joins the next star.',
      pick: () => true,
      onJoin() {
        api.sound('find');
        queueMicrotask(name);
        return true;
      },
    });
    c.ink = '#ffd98a';
    const el = show(c)!;
    fill(holder, el);
    name();
  };
  fill(
    root,
    h('div', { class: 'sn-bar' }, h('span', { class: 'vsc-muted', text: 'These are real stars. What do you see in them?' })),
    h(
      'div',
      { class: 'sn-play' },
      holder,
      h(
        'div',
        { class: 'sn-side' },
        h('p', { text: 'Join the stars any way you like, by dragging or by tapping. Then choose a name.' }),
        h('div', { class: 'sn-words' }, h('span', { text: 'The' }), first, second),
        h('div', { class: 'sn-row' }, undo, button('Another piece of sky', false, () => {
          patch = (patch + 1) % PATCHES.length;
          api.sound('whoosh');
          sky();
        })),
        h('p', { class: 'vsc-muted', text: 'Your constellation is not saved. Take a screenshot if you want to keep it.' }),
        h('div', { class: 'sn-row' }, button('Play the game', true, () => play(root, api, show))),
      ),
    ),
  );
  sky();
}
