// Start screen: the title over the live campus, and the way in. Nothing personal is asked for.
import { levelFor } from '../../game/xp';
import { h } from '../dom';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import './panels.css';
import { ICON, button, svg } from './parts';

/** The centre's mark: a station ring with a tick, as painted on the ground at every station. */
function ringMark(): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 64 64', width: 64, height: 64, 'aria-hidden': 'true', class: 'vsc-start-mark' },
    svg('circle', { cx: 32, cy: 32, r: 26, fill: 'none', stroke: 'currentColor', 'stroke-width': 5 }),
    svg('circle', { cx: 32, cy: 32, r: 17, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, opacity: 0.55 }),
    svg('path', { d: 'M22 33l7 7 14-15', fill: 'none', stroke: 'currentColor', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  );
}

export function register(shell: UiShell, { store }: UiDeps): void {
  // a panel opened from the start screen comes back to it when it closes
  let comeBack = false;
  shell.onChange((current) => {
    if (current === 'start') comeBack = false;
    else if (current === null && comeBack) {
      comeBack = false;
      queueMicrotask(() => shell.open('start'));
    }
  });
  const go = (id: 'designer' | 'settings') => {
    comeBack = true;
    shell.open(id);
  };

  shell.register('start', {
    title: 'Virtual science centre',
    bare: true,
    render(body) {
      const d = store.data;
      const returning = d.xp > 0 || Object.keys(d.stamps).length > 0 || Object.keys(d.quests).length > 0;
      const level = levelFor(d.xp);
      body.append(
        h(
          'div',
          { class: 'vsc-start' },
          ringMark(),
          h('p', { class: 'vsc-start-eyebrow', text: returning ? 'Welcome back to the' : 'Welcome to the' }),
          h('h1', { class: 'vsc-display vsc-start-title' }, 'Virtual ', h('em', { text: 'science' }), ' centre'),
          h('p', { class: 'vsc-start-line', text: 'Explore the campus, try the experiments for yourself and fill your passport with stamps.' }),
          returning ? h('p', { class: 'vsc-start-progress vsc-num', attrs: { 'data-test': 'start-progress' }, text: `${level.title} · ${d.xp} XP · ${Object.keys(d.stamps).length} ${Object.keys(d.stamps).length === 1 ? 'stamp' : 'stamps'}` }) : null,
          h(
            'div',
            { class: 'vsc-start-actions' },
            button(returning ? 'Carry on exploring' : 'Start exploring', { kind: 'primary', icon: ICON.play, autofocus: true, test: 'start-go', class: 'vsc-start-go', on: () => shell.close() }),
            h('div', { class: 'vsc-start-more' }, button('Design your character', { icon: ICON.person, test: 'start-designer', on: () => go('designer') }), button('Settings', { icon: ICON.sliders, test: 'start-settings', on: () => go('settings') })),
          ),
          h('p', {
            class: 'vsc-start-note',
            text: `${store.persistent ? 'Your progress is saved on this device.' : 'This window cannot save progress, so it lasts until you close the page.'} You do not need a name or an account. Class login comes in a later build.`,
          }),
        ),
      );
    },
  });
}
