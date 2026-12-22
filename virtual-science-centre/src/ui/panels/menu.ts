// Menu (Esc): the way to every other panel. It also registers the How to play panel and gives panels their sounds.
import { h, isTouch } from '../dom';
import type { PanelId, UiShell } from '../shell';
import { play } from '../sound';
import type { UiDeps } from '../types';
import { helpPanel } from './help';
import './panels.css';
import { ICON, button } from './parts';

export function register(shell: UiShell, _deps: UiDeps): void {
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
      body.append(
        h(
          'nav',
          { class: 'vsc-menu', attrs: { 'aria-label': 'Menu' } },
          button('Resume', { kind: 'primary', icon: ICON.play, autofocus: true, test: 'menu-resume', hint: keys ? 'Esc' : undefined, on: () => shell.close() }),
          button('Passport', { icon: ICON.passport, test: 'menu-passport', hint: keys ? 'Tab' : undefined, on: to('passport') }),
          button('Map', { icon: ICON.map, test: 'menu-map', hint: keys ? 'M' : undefined, on: to('map') }),
          button('Design your character', { icon: ICON.person, test: 'menu-designer', on: to('designer') }),
          button('Settings', { icon: ICON.sliders, test: 'menu-settings', on: to('settings') }),
          button('How to play', { icon: ICON.help, test: 'menu-help', on: to('help') }),
        ),
      );
    },
  });
}
