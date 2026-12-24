// A page: something with a picture or a text of its own that opens over the 3D view, in a panel or on the whole
// screen. One page is one file, `src/pages/<name>.ts`, that exports `page`; the 3D world opens it with
// `host.open('<name>')`, or names it as the `page` of a mini-game. Use it for what cannot be handled in the world
// itself: a chart to press on, a two-dimensional activity, something in front of the camera, a text to read.
import type { Errand } from '../core/types';
import type { SoundName, Voice } from '../ui/sound';

export interface PageApi {
  /** close the page; the student is back where they were */
  close(): void;
  /** go to another page, or to a panel; `name#part` opens a page at one of its parts */
  open(page: string): void;
  /** the part the page was asked to open at, if any */
  readonly part: string | null;
  sound(name: SoundName): void;
  /** a steady tone of the page's own (see Host.voice); stop it when the page closes */
  voice(kind: OscillatorType | 'noise', freq: number): Voice;
  /** a short note at the top of the screen */
  note(title: string, text: string): void;
  /** tell the quests that something was done; list the id in the hall's `visits` (src/game/halls/<hall>.ts) */
  did(id: string): void;
  /** true once a station has its stamp */
  stamped(stationId: string): boolean;
  /** the end of a game: keeps the score if it is the best yet, gives the medals' XP and returns the best */
  score(gameId: string, score: number): number;
  best(gameId: string): number;
  /** put the student back at the start of the centre, and close the page */
  respawn(): void;
  /** somebody runs up to the student once the page has closed (see Host.fetch) */
  fetch(errand: Errand): void;
  readonly reducedMotion: boolean;
}

export interface Page {
  title: string;
  /** a wider frame */
  wide?: boolean;
  /** the whole screen, edge to edge */
  full?: boolean;
  /** Draw the page. May return a function to run when it closes: stop timers, sounds and the camera there. */
  render(body: HTMLElement, api: PageApi): void | (() => void);
}
