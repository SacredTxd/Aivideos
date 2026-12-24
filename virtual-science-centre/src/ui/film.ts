// The interface while a film is on in the dome: the subtitles, and a small row of controls that goes away by itself and
// comes back when the student moves the pointer, touches the screen or presses a key.
// Keys: Space or K pauses, J goes back ten seconds, L goes on ten, V changes between the dome and the flat view, C turns the subtitles off and on, Esc leaves.
import type { FilmRun } from '../app/game';
import { showing } from '../films/programme';
import { fill, h, icon, isTouch } from './dom';
import './film.css';
import { ICON } from './icons';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

const PAUSE = 'M8 5v14M16 5v14';
const PLAY = 'M7 5l12 7-12 7z';
const BACK = 'M11 7L6 12l5 5M18 7l-5 5 5 5';
const ON = 'M13 7l5 5-5 5M6 7l5 5-5 5';
const DOME = 'M3 18a9 9 0 0 1 18 0zM12 9v9M7.5 11.5L9 18M16.5 11.5L15 18';
const FLAT = 'M3 6h18v11H3zM9 20h6';
const WORDS = 'M4 5h16v13H4zM7.5 14.5h5M15 14.5h1.5M7.5 11h2M12 11h4.5';
/** the controls stay this long after the last movement, in seconds */
const STAY = 3.4;
/** some browsers start a sound only for a press of their own */
const WAITS = 'Press Play to start the film';

export function mount(shell: UiShell, { game }: UiDeps): void {
  let subtitles = true;
  let run: FilmRun | null = null;
  let idle = 0;
  let look = '';

  const words = h('p', { class: 'vf-words', attrs: { 'data-test': 'film-words' } });
  const button = (test: string, label: string, path: string, key: string, click: () => void) => {
    const text = h('span', { text: label });
    const mark = h('i', {}, icon(path, 22));
    const el = h('button', { class: 'vf-btn', attrs: { type: 'button', 'data-test': test, 'aria-label': label, title: `${label} (${key})` }, on: { click: () => (wake(), click()) } }, mark, text);
    return { el, set(l: string, p: string) { text.textContent = l; el.setAttribute('aria-label', l); el.title = `${l} (${key})`; fill(mark, icon(p, 22)); } };
  };
  const pause = button('film-pause', 'Pause', PAUSE, 'Space', () => run && game.pauseFilm(run.playing));
  const back = button('film-back', 'Back 10 s', BACK, 'J', () => game.windFilm(-10));
  const on = button('film-on', 'On 10 s', ON, 'L', () => game.windFilm(10));
  const view = button('film-view', 'Flat view', FLAT, 'V', () => run && game.setFilmView(run.view === 'dome' ? 'flat' : 'dome'));
  const subs = button('film-subtitles', 'Subtitles off', WORDS, 'C', () => {
    subtitles = !subtitles;
    subs.set(subtitles ? 'Subtitles off' : 'Subtitles on', WORDS);
    if (run) draw(run);
  });
  const leave = button('film-leave', 'Leave', ICON.leave, 'Esc', () => game.leaveFilm());
  const line = h('div', { class: 'vf-line', attrs: { 'aria-hidden': 'true' } });
  const bar = h('div', { class: 'vf-bar', attrs: { role: 'toolbar', 'aria-label': 'Film controls' } }, pause.el, back.el, on.el, view.el, subs.el, leave.el, line);
  const hint = h('p', { class: 'vf-hint' });
  const root = h('div', { class: 'vf', attrs: { hidden: true, 'data-test': 'film' } }, hint, words, bar);
  shell.stage.append(root);

  function wake(): void {
    idle = performance.now();
    root.classList.add('is-awake');
  }
  function draw(f: FilmRun): void {
    const text = subtitles ? f.caption : '';
    if (words.textContent !== text) words.textContent = text;
    words.hidden = !text;
    line.style.setProperty('--at', String(Math.min(1, f.time / f.seconds)));
    if (f.playing && performance.now() - idle > STAY * 1000) root.classList.remove('is-awake');
    if (!f.playing) root.classList.add('is-awake');
    if (hint.textContent !== (f.waits ? WAITS : look)) hint.textContent = f.waits ? WAITS : look;
    hint.classList.toggle('is-on', f.waits || (f.view === 'dome' && f.time > 0.6 && f.time < 7));
  }

  let playing: boolean | null = null;
  let shown = '';
  game.events.on('film', (f) => {
    if (!f) {
      run = null;
      root.hidden = true;
      return;
    }
    if (!run) {
      root.hidden = false;
      root.setAttribute('aria-label', showing(f.id).title);
      look = isTouch() ? 'Drag to look around the dome' : 'Drag to look around the dome. Scroll to zoom.';
      playing = null;
      shown = '';
      wake();
      document.getElementById('view')?.focus({ preventScroll: true });
    }
    run = f;
    if (playing !== f.playing) {
      playing = f.playing;
      if (playing) pause.set('Pause', PAUSE);
      else pause.set('Play', PLAY);
    }
    if (shown !== f.view) {
      shown = f.view;
      if (f.view === 'dome') view.set('Flat view', FLAT);
      else view.set('Dome view', DOME);
      root.dataset.view = f.view;
    }
    draw(f);
  });

  for (const kind of ['pointermove', 'pointerdown'] as const) addEventListener(kind, () => run && wake(), { passive: true });
  addEventListener(
    'keydown',
    (e) => {
      if (!run || e.ctrlKey || e.metaKey || e.altKey) return;
      wake();
      // Space on a control that holds the focus presses that control
      const onButton = (document.activeElement as HTMLElement | null)?.closest('.vf-bar');
      const act: Record<string, () => void> = {
        Space: () => pause.el.click(),
        KeyK: () => pause.el.click(),
        KeyJ: () => back.el.click(),
        KeyL: () => on.el.click(),
        KeyV: () => view.el.click(),
        KeyC: () => subs.el.click(),
      };
      if (!act[e.code] || (e.code === 'Space' && onButton)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) act[e.code]();
    },
    true,
  );
}
