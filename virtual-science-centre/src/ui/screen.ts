// Two things a phone or tablet does that a laptop does not: an on-screen keyboard covers part of the page, and
// the 3D picture can be taken away while the page sits in the background. This keeps the interface on the part
// of the screen that can be seen, and shows a plain card if the picture is lost.
import type { Game } from '../app/game';
import type { ProgressStore } from '../progress/store';
import { fill, h, isTouch } from './dom';

/**
 * Size the app to the part of the page that can be seen. On a phone that is the area above the on-screen
 * keyboard, so an answer box and its feedback stay in view while the student types. Laptops are left alone.
 */
export function fitToScreen(): void {
  const vv = window.visualViewport;
  if (!vv || !isTouch()) return;
  const html = document.documentElement;
  const fit = (): void => {
    // while the page is zoomed in, the visible part is a window on the page, not the page: keep the last fit
    if (Math.abs(vv.scale - 1) > 0.01) return;
    html.style.setProperty('--app-h', `${Math.round(vv.height)}px`);
    html.style.setProperty('--app-top', `${Math.round(vv.offsetTop)}px`);
  };
  fit();
  html.classList.add('vsc-fit');
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
  addEventListener('resize', fit);
  addEventListener('orientationchange', fit);
}

/**
 * If the browser takes the 3D picture away (phones do this to pages left in the background), say so and offer
 * a way on, instead of leaving a frozen or empty view. The picture usually comes back by itself; its
 * reflections are only rebuilt by a reload.
 */
export function watchPicture(root: HTMLElement, game: Game, store: ProgressStore): void {
  const canvas = document.getElementById('view');
  if (!canvas) return;
  let layer: HTMLElement | null = null;
  let paused = false;

  const reload = (): void => location.reload();
  const close = (): void => {
    layer?.remove();
    layer = null;
    if (paused) game.pause(false);
    paused = false;
    canvas.focus({ preventScroll: true });
  };
  const button = (label: string, test: string, fn: () => void, primary: boolean): HTMLButtonElement =>
    h('button', { class: `vsc-btn${primary ? ' is-primary' : ''}`, text: label, attrs: { type: 'button', 'data-test': test }, on: { click: fn } });

  function show(back: boolean): void {
    if (!layer) {
      layer = h('div', { class: 'vsc-lost', attrs: { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'The 3D picture has stopped', 'data-test': 'picture-lost' } });
      root.append(layer);
      if (game.mode === 'explore') {
        game.pause(true);
        paused = true;
      }
    }
    const saved = store.persistent;
    const actions = back
      ? [button('Carry on', 'picture-carry-on', close, true), button('Reload the page', 'picture-reload', reload, false)]
      : [button('Reload the page', 'picture-reload', reload, saved)];
    fill(
      layer,
      h(
        'div',
        { class: 'vsc-card vsc-lost-card' },
        h('h2', { text: back ? 'The picture is back' : 'The 3D picture has stopped' }),
        h('p', {
          text: back
            ? 'Carry on where you were. If the colours look flat, reload the page to put them right.'
            : 'A phone or tablet can do this when the page has been in the background for a while.',
        }),
        back ? null : h('p', { class: 'vsc-muted', text: saved ? 'Your progress is saved, so it is safe to reload.' : 'This window cannot save progress: wait a moment to see whether the picture comes back before you reload.' }),
        h('div', { class: 'vsc-lost-actions' }, ...actions),
      ),
    );
    layer.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  canvas.addEventListener('webglcontextlost', () => show(false));
  canvas.addEventListener('webglcontextrestored', () => show(true));
}
