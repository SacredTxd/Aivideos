// The interface: a shell with layers and panels, and the parts that hang from it.
import * as dialogue from './dialogue';
import * as film from './film';
import * as hud from './hud';
import * as labels from './labels';
import * as minigame from './minigame';
import * as night from './night';
import * as pages from './pages';
import * as account from './panels/account';
import * as boards from './panels/boards';
import * as designer from './panels/designer';
import * as map from './panels/map';
import * as menu from './panels/menu';
import * as passport from './panels/passport';
import * as settings from './panels/settings';
import * as start from './panels/start';
import * as teacher from './panels/teacher';
import * as perf from './perf';
import { createShell } from './shell';
import { setVolume, type SoundName } from './sound';
import * as station from './station';
import { comingBack } from '../core/comeBack';
import type { UiDeps } from './types';

export function mountUi(deps: UiDeps): void {
  const { game, store, input, root } = deps;
  const shell = createShell(root, game, input);

  // settings that change the page itself
  const apply = () => {
    const s = store.data.settings;
    document.documentElement.classList.toggle('vsc-large', s.largeText);
    document.documentElement.classList.toggle('vsc-calm', game.reducedMotion);
    setVolume(s.volume, s.muted);
  };
  store.subscribe(apply);
  apply();

  for (const part of [hud, night, dialogue, station, minigame, film, labels, perf]) part.mount(shell, deps);
  for (const panel of [start, menu, passport, settings, map, designer, account, boards, teacher, pages]) panel.register(shell, deps);

  // short sounds asked for by a hall or an experiment
  game.events.on('sound', (name) => shell.sound(name as SoundName));

  // the service can end a sign-in (the teacher reset the PIN or removed the player, or it ran out): say so
  let signedIn = !!deps.account.state.player;
  deps.account.subscribe((s) => {
    if (signedIn && !s.player && s.ended) shell.toast({ title: 'Signed out of your class', text: 'Sign in again to keep saving to your class. Nothing you did here is lost.', tone: 'note', seconds: 9, here: true });
    signedIn = !!s.player;
  });

  // whoever has no character yet makes one before they go in, whichever way they came: as a guest or signed in
  if (!deps.skipIntro)
    shell.onChange((current) => {
      if (current === null) queueMicrotask(() => !shell.current && !store.data.look && game.mode === 'explore' && shell.open('designer'));
    });

  const back = comingBack();
  if (deps.teacherFirst) {
    shell.open('teacher');
    // closing the teacher page leads to the start screen, as for anyone else
    let led = false;
    shell.onChange((current) => {
      if (current !== null || led) return;
      led = true;
      if (!deps.skipIntro) queueMicrotask(() => shell.open('start'));
    });
  } else if (back) {
    // the page was loaded again because the student allowed the camera: straight back to where they wanted it
    queueMicrotask(() => (back === 'class' ? game.returnToMini('baduanjin') : game.returnToMini('tongue-check', 'mirror')));
  } else if (!deps.skipIntro) shell.open('start');
}
