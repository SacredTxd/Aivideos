// The interface: a shell with layers and panels, and the parts that hang from it.
import * as dialogue from './dialogue';
import * as hud from './hud';
import * as labels from './labels';
import * as designer from './panels/designer';
import * as map from './panels/map';
import * as menu from './panels/menu';
import * as passport from './panels/passport';
import * as settings from './panels/settings';
import * as start from './panels/start';
import * as perf from './perf';
import { createShell } from './shell';
import { setVolume } from './sound';
import * as station from './station';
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

  for (const part of [hud, dialogue, station, labels, perf]) part.mount(shell, deps);
  for (const panel of [start, menu, passport, settings, map, designer]) panel.register(shell, deps);

  if (!deps.skipIntro) shell.open('start');
}
