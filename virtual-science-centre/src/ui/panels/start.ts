// Start screen: the title over the live campus, and the ways in: as a guest, or signed in with a class code.
// Nothing personal is asked for either way.
import { levelFor } from '../../game/xp';
import { fill, h, icon } from '../dom';
import type { UiShell } from '../shell';
import type { UiDeps } from '../types';
import { ACCT_ICON } from './account';
import './account.css';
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

export function register(shell: UiShell, { store, account }: UiDeps): void {
  // a panel opened from the start screen comes back to it when it closes, unless the player signed in there:
  // then they go straight into the centre
  let comeBack = false;
  let signedInBefore = false;
  shell.onChange((current) => {
    if (current === 'start') comeBack = false;
    else if (current === null && comeBack) {
      comeBack = false;
      if (account.state.player && !signedInBefore) return;
      queueMicrotask(() => shell.open('start'));
    }
  });
  const go = (id: 'designer' | 'settings' | 'account' | 'teacher') => {
    comeBack = true;
    signedInBefore = !!account.state.player;
    shell.open(id);
  };

  shell.register('start', {
    title: 'Virtual science centre',
    bare: true,
    render(body) {
      const draw = (): void => {
        const d = store.data;
        const { player, mode, ready, keeps } = account.state;
        const returning = d.xp > 0 || Object.keys(d.stamps).length > 0 || Object.keys(d.quests).length > 0;
        const level = levelFor(d.xp);
        const stamps = Object.keys(d.stamps).length;
        const off = ready && mode === 'off';
        const hadFocus = body.contains(document.activeElement);

        // the ways in: carry on as the signed-in player, or play as a guest or sign in
        const ways = h('div', { class: 'vsc-start-ways' });
        if (player) {
          ways.append(button(`Carry on as ${player.nickname}`, { kind: 'primary', icon: ICON.play, autofocus: true, test: 'start-go', class: 'vsc-start-go', on: () => shell.close() }));
        } else {
          const signin = button('Sign in with a class code', { icon: ACCT_ICON.signin, test: 'start-signin', on: () => go('account') });
          signin.disabled = !ready || off;
          ways.append(button(returning ? 'Carry on as a guest' : 'Play as a guest', { kind: 'primary', icon: ICON.play, autofocus: true, test: 'start-go', class: 'vsc-start-go', on: () => shell.close() }), signin);
        }

        // what happens to progress, in one or two plain sentences
        const note = h('p', { class: `vsc-start-note${off && !player ? ' is-off' : ''}`, attrs: { 'data-test': 'start-note' } });
        if (player) {
          note.textContent =
            mode === 'cloud'
              ? 'Your progress is saved with your class code and nickname, so it follows you to any device.'
              : mode === 'device'
                ? keeps
                  ? 'Your class is kept on this device only. Sign in on this same device next time.'
                  : 'This window cannot keep anything, so your class lasts until you close the page.'
                : 'The class service cannot be reached. Your progress is kept on this device and sent when it is back.';
        } else if (off) {
          note.append(
            'The class service cannot be reached just now. Play as a guest and sign in later: your progress comes with you.',
            h('button', { class: 'vsc-start-retry', text: 'Try again', attrs: { type: 'button', 'data-test': 'start-retry' }, on: { click: () => void account.retry() } }),
          );
        } else {
          const guest = store.persistent ? 'A guest’s progress is saved on this device.' : 'This window cannot save progress, so it lasts until you close the page.';
          const cls = !ready
            ? 'Looking for the class service…'
            : mode === 'cloud'
              ? 'Sign in with a class code and it follows you to any device. No name or email address is ever needed.'
              : keeps
                ? 'On this copy of the centre, classes are kept on this device only. No name or email address is ever needed.'
                : 'Classes here also last only until the page closes. No name or email address is ever needed.';
          note.textContent = `${guest} ${cls}`;
        }

        fill(
          body,
          h(
            'div',
            { class: 'vsc-start' },
            ringMark(),
            h('p', { class: 'vsc-start-eyebrow', text: returning ? 'Welcome back to the' : 'Welcome to the' }),
            h('h1', { class: 'vsc-display vsc-start-title' }, 'Virtual ', h('em', { text: 'science' }), ' centre'),
            h('p', { class: 'vsc-start-line', text: 'Explore the campus, try the experiments for yourself and fill your passport with stamps.' }),
            player || returning
              ? h(
                  'div',
                  { class: 'vsc-start-chips' },
                  player ? h('p', { class: 'vsc-start-player vsc-num', attrs: { 'data-test': 'start-player' } }, icon(ICON.person, 18), h('span', { text: `${player.nickname} · class ${player.classCode}` })) : null,
                  returning ? h('p', { class: 'vsc-start-progress vsc-num', attrs: { 'data-test': 'start-progress' }, text: `${level.title} · ${d.xp} XP · ${stamps} ${stamps === 1 ? 'stamp' : 'stamps'}` }) : null,
                )
              : null,
            h(
              'div',
              { class: 'vsc-start-actions' },
              ways,
              h(
                'div',
                { class: 'vsc-start-more' },
                button('Design your character', { icon: ICON.person, test: 'start-designer', on: () => go('designer') }),
                button('Settings', { icon: ICON.sliders, test: 'start-settings', on: () => go('settings') }),
                player ? button('Sign out', { icon: ACCT_ICON.signout, test: 'start-signout', on: () => void account.signOut() }) : null,
              ),
            ),
            note,
            h('button', { class: 'vsc-start-teacher', text: 'For teachers', attrs: { type: 'button', 'data-test': 'start-teacher' }, on: { click: () => go('teacher') } }),
          ),
        );
        if (hadFocus) body.querySelector<HTMLElement>('[data-test=start-go]')?.focus({ preventScroll: true });
      };
      draw();
      // a sign-in, a sign-out or the class service coming back changes what the screen offers
      const offAccount = account.subscribe(draw);
      const offStore = store.subscribe(draw);
      return () => {
        offAccount();
        offStore();
      };
    },
  });
}
