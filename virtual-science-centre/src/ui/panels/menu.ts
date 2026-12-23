// Menu (Esc): the way to every other panel. It also registers the How to play panel and gives panels their sounds.
import { h, isTouch } from '../dom';
import type { PanelId, UiShell } from '../shell';
import { play } from '../sound';
import type { UiDeps } from '../types';
import { ACCT_ICON } from './account';
import './account.css';
import { helpPanel } from './help';
import './panels.css';
import { ICON, button } from './parts';
import { VERSION } from '../../version';

export function register(shell: UiShell, { account }: UiDeps): void {
  shell.register('help', helpPanel());

  let wasOpen = false;
  shell.onChange((current) => {
    if (current && !wasOpen) play('open');
    else if (!current && wasOpen) play('close');
    wasOpen = !!current;
  });

  shell.register('menu', {
    title: 'Menu',
    render(body) {
      const keys = !isTouch();
      const to = (id: PanelId) => () => shell.open(id);
      const player = account.state.player;
      let leaving = false;
      body.append(
        h(
          'nav',
          { class: 'vsc-menu', attrs: { 'aria-label': 'Menu' } },
          button('Resume', { kind: 'primary', icon: ICON.play, autofocus: true, test: 'menu-resume', hint: keys ? 'Esc' : undefined, on: () => shell.close() }),
          button('Passport', { icon: ICON.passport, test: 'menu-passport', hint: keys ? 'Tab' : undefined, on: to('passport') }),
          button('Map', { icon: ICON.map, test: 'menu-map', hint: keys ? 'M' : undefined, on: to('map') }),
          button('Leaderboards', { icon: ACCT_ICON.podium, test: 'menu-boards', on: to('boards') }),
          button('Design your character', { icon: ICON.person, test: 'menu-designer', on: to('designer') }),
          button('Settings', { icon: ICON.sliders, test: 'menu-settings', on: to('settings') }),
          button('How to play', { icon: ICON.help, test: 'menu-help', on: to('help') }),
          player
            ? button(`Sign out (${player.nickname})`, {
                icon: ACCT_ICON.signout,
                test: 'menu-signout',
                on: () => {
                  // back to the start screen as a guest, once the last save has gone
                  if (leaving) return;
                  leaving = true;
                  void account.signOut().then(() => shell.current === 'menu' && shell.open('start'));
                },
              })
            : button('Sign in with a class code', { icon: ACCT_ICON.signin, test: 'menu-signin', on: to('account') }),
        ),
        h('p', { class: 'vsc-menu-version vsc-muted vsc-num', attrs: { 'data-test': 'menu-version' }, text: `Version ${VERSION}` }),
      );
    },
  });
}
