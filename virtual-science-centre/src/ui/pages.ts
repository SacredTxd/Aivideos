// Pages: the panels and full-screen activities that things in the world open (see src/pages/types.ts).
import type { PanelId, UiShell } from './shell';
import type { Page } from '../pages/types';
import { voice } from './sound';
import type { UiDeps } from './types';

const FILES = import.meta.glob('../pages/*.ts', { eager: true }) as Record<string, { page?: Page }>;
const PAGES = new Map(Object.entries(FILES).flatMap(([path, m]): [string, Page][] => (m.page ? [[path.replace(/^.*\/|\.ts$/g, ''), m.page]] : [])));
/** panels that a thing in the world may open */
const PANELS: PanelId[] = ['boards', 'designer', 'map', 'clock', 'passport'];

export function register(shell: UiShell, { game, store }: UiDeps): void {
  let page: Page | null = null;
  let part: string | null = null;
  shell.register('page', {
    get title() {
      return page?.title ?? '';
    },
    get wide() {
      return page?.wide;
    },
    get full() {
      return page?.full;
    },
    render: (body) =>
      page?.render(body, {
        close: () => shell.close(),
        open: show,
        part,
        sound: (name) => shell.sound(name),
        voice,
        note: (title, text) => shell.toast({ tone: 'note', title, text, here: true }),
        did: (id) => game.didOnPage(id),
        stamped: (id) => !!store.data.stamps[id],
        score: (id, score) => game.scorePage(id, score).best,
        best: (id) => store.data.scores[id] ?? 0,
        respawn: () => {
          shell.close();
          game.respawn();
        },
        fetch: (errand) => game.fetch(errand),
        reducedMotion: game.reducedMotion,
      }),
  });

  function show(what: string): void {
    if ((PANELS as string[]).includes(what)) return shell.open(what as PanelId);
    const [name, at = null] = what.split('#');
    const next = PAGES.get(name);
    if (!next) return console.warn(`There is no page called ${what}`);
    // one page may lead to another: the first has to close before the panel can open again
    if (shell.current === 'page') shell.close();
    page = next;
    part = at;
    shell.open('page');
  }

  // things in the world open a page or a panel, e.g. the leaderboard screen on the centre square
  game.events.on('use', show);
  // and close it when the student is taken somewhere else
  game.events.on('taken', () => shell.current && shell.close());
}
