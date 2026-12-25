// The frame every part of the interface hangs from: four layers above the 3D view, one modal panel at a time,
// toasts, and the keys that open and close things. Parts register themselves here (see index.ts).
import type { Game } from '../app/game';
import type { Input } from '../core/input';
import { fill, h, icon } from './dom';
import { play, type SoundName } from './sound';
import { pressWithAnyFinger } from './touch';

export type PanelId = 'start' | 'menu' | 'passport' | 'settings' | 'map' | 'designer' | 'help' | 'account' | 'boards' | 'teacher' | 'clock' | 'page';

export interface Panel {
  readonly title: string;
  /** wider frame, for the passport and the map */
  readonly wide?: boolean;
  /** no title bar or close button; the panel draws everything itself and must offer its own way out (start screen) */
  bare?: boolean;
  /** a step that cannot be skipped: no close button, and Esc does nothing. The panel must offer its own way on */
  readonly locked?: boolean;
  /** the whole screen, edge to edge, for an activity with a picture of its own */
  readonly full?: boolean;
  /** leave the 3D view visible and sharp behind the panel (character designer) */
  seeThrough?: boolean;
  /** Draw the panel's content. Called each time it opens. May return a function to run when it closes. */
  render(body: HTMLElement, shell: UiShell): void | (() => void);
}

export interface Toast {
  title: string;
  text?: string;
  tone?: 'xp' | 'quest' | 'badge' | 'stamp' | 'note';
  /** seconds on screen; default 4 */
  seconds?: number;
  /** says something about the page that is open now, so it does not wait until the page is closed */
  here?: boolean;
}

/** Which pop-ups wait: none; those from before (a game is on, but what happens in it is told); all (a page or a card is open, or a station on a small screen). */
export type Hush = 'none' | 'old' | 'all';

export interface UiShell {
  /** always-on layer: quest tracker, XP chip, buttons, the interact prompt */
  readonly hud: HTMLElement;
  /** dialogue and station interface */
  readonly stage: HTMLElement;
  /** which modal panel is open, if any */
  readonly current: PanelId | null;
  register(id: PanelId, panel: Panel): void;
  /** Open a panel (closing any other). The game pauses while a panel is open. */
  open(id: PanelId): void;
  close(): void;
  toggle(id: PanelId): void;
  toast(t: Toast): void;
  /** a game's card covers the view, a game is on, or a station takes up a small screen: see Hush */
  hush(which: Hush): void;
  sound(name: SoundName): void;
  /** runs after a panel opens or closes */
  onChange(fn: (current: PanelId | null) => void): void;
}

const CLOSE = 'M6 6l12 12M18 6L6 18';

export function createShell(root: HTMLElement, game: Game, input: Input): UiShell {
  const hud = h('div', { class: 'vsc-layer vsc-hud' });
  const stage = h('div', { class: 'vsc-layer vsc-stage' });
  const modal = h('div', { class: 'vsc-layer vsc-modal', attrs: { hidden: true } });
  const toasts = h('div', { class: 'vsc-toasts', attrs: { role: 'status', 'aria-live': 'polite' } });
  root.append(hud, stage, modal, toasts);

  const panels = new Map<PanelId, Panel>();
  const listeners: ((c: PanelId | null) => void)[] = [];
  let current: PanelId | null = null;
  let cleanup: void | (() => void);
  let lastFocus: HTMLElement | null = null;

  // Space jumps and the letter keys walk, but a button that has just been clicked holds the focus and would take
  // Space for itself. So after a click (never after a key press) the focus goes back to the 3D view.
  let pointed = false;
  const view = (): HTMLElement | null => document.getElementById('view');
  addEventListener('pointerdown', () => (pointed = true), true);
  addEventListener('keydown', () => (pointed = false), true);
  root.addEventListener('click', () => {
    if (pointed && !current && game.mode === 'explore' && root.contains(document.activeElement)) view()?.focus({ preventScroll: true });
  });

  // someone who runs with one thumb can press a button with the other
  pressWithAnyFinger();

  /** a panel that Esc does not close: the start screen, and a step that cannot be skipped */
  const stuck = (id: PanelId): boolean => !!panels.get(id)?.bare || !!panels.get(id)?.locked;

  function close(): void {
    if (!current) return;
    cleanup?.();
    cleanup = undefined;
    current = null;
    modal.hidden = true;
    fill(modal);
    root.classList.remove('vsc-paused');
    game.covered = false;
    game.pause(false);
    settle();
    (pointed || !lastFocus?.isConnected ? view() : lastFocus)?.focus({ preventScroll: true });
    listeners.forEach((fn) => fn(null));
  }

  function open(id: PanelId): void {
    const panel = panels.get(id);
    if (!panel || current === id) return;
    // a panel can open while exploring, or replace another panel; not during a chat or a station
    if (!current && (game.mode !== 'explore' || game.asleep)) return;
    if (current) {
      cleanup?.();
      cleanup = undefined;
    } else lastFocus = document.activeElement as HTMLElement | null;
    current = id;
    settle();
    game.pause(true);
    // (the start screen and the character designer are looked through)
    game.covered = !panel.bare && !panel.seeThrough;
    const body = h('div', { class: 'vsc-panel-body' });
    const frame = h(
      'section',
      { class: `vsc-panel${panel.wide ? ' is-wide' : ''}${panel.bare ? ' is-bare' : ''}${panel.full ? ' is-full' : ''}`, attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': panel.title, tabindex: -1, 'data-panel': id } },
      !panel.bare && !panel.locked && h('header', { class: 'vsc-panel-head' }, h('h2', { text: panel.title }), h('button', { class: 'vsc-icon-btn', attrs: { 'aria-label': 'Close', 'data-test': 'panel-close' }, on: { click: close } }, icon(CLOSE))),
      body,
    );
    modal.className = `vsc-layer vsc-modal${panel.seeThrough ? ' is-clear' : ''}${panel.bare ? ' is-title' : ''}${panel.full ? ' is-whole' : ''}`;
    fill(modal, frame);
    modal.hidden = false;
    root.classList.add('vsc-paused');
    cleanup = panel.render(body, shell);
    (frame.querySelector<HTMLElement>('[autofocus]') ?? frame).focus({ preventScroll: true });
    listeners.forEach((fn) => fn(id));
  }

  // keep Tab inside the open panel
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = [...modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
    e.stopPropagation();
  });
  // Esc closes a panel even while a text field has the focus
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current && !stuck(current)) {
      e.stopPropagation();
      close();
    }
    // M closes the map it opened (Tab is left alone inside a panel: it moves the focus there)
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
    if (e.code === 'KeyM' && current === 'map' && !typing && !e.repeat) close();
  });

  /* ---- pop-ups: a few at a time and the others in turn, and none over the words of a page or of a game's card ---- */
  const up = new Map<HTMLElement, { t: Toast; since: number; timer: number }>();
  /** the next in turn, and those that wait until the page, the card or the game is gone */
  const next: Toast[] = [];
  const kept: Toast[] = [];
  let hushed: Hush = 'none';
  const all = (): boolean => !!current || hushed === 'all';

  /** a note that is on the screen, or in turn, already says it: an impatient finger brings no queue of the same words */
  const told = (t: Toast): boolean => (t.tone ?? 'note') === 'note' && [...[...up.values()].map((u) => u.t), ...next, ...kept].some((o) => o.title === t.title && o.text === t.text);

  function toast(t: Toast): void {
    if (told(t)) return;
    if (all() && !t.here) return void kept.push(t);
    next.push(t);
    take();
  }
  function take(): void {
    // (a phone has room for two)
    while (next.length && up.size < (innerWidth < 560 ? 2 : 3)) {
      const t = next.shift()!;
      const el = h('div', { class: `vsc-toast is-${t.tone ?? 'note'}` }, h('strong', { text: t.title }), t.text ? h('span', { text: t.text }) : null);
      toasts.append(el);
      const timer = window.setTimeout(() => {
        el.classList.add('is-leaving');
        window.setTimeout(() => {
          el.remove();
          up.delete(el);
          take();
        }, 400);
      }, (t.seconds ?? 4) * 1000);
      up.set(el, { t, since: performance.now(), timer });
    }
  }
  /** A page or a card has opened, or has gone. */
  function settle(): void {
    if (all()) {
      const back: Toast[] = [];
      for (const [el, u] of up) {
        if (u.t.here) continue;
        window.clearTimeout(u.timer);
        el.remove();
        up.delete(el);
        // one that has only just come up is shown again afterwards
        if (performance.now() - u.since < 1500) back.push(u.t);
      }
      kept.unshift(...back, ...next.splice(0));
    } else if (hushed === 'none') {
      next.push(...kept.splice(0));
      take();
    }
  }

  const shell: UiShell = {
    hud,
    stage,
    get current() {
      return current;
    },
    register: (id, panel) => void panels.set(id, panel),
    open,
    close,
    toggle: (id) => (current === id ? close() : open(id)),
    toast,
    hush(which) {
      if (which === hushed) return;
      hushed = which;
      settle();
    },
    sound: play,
    onChange: (fn) => void listeners.push(fn),
  };

  input.on('menu', () => {
    if (current) {
      if (!stuck(current)) close();
    } else if (game.mode === 'explore') open('menu');
    else game.toggleMenu(); // leaves a chat or a station
  });
  input.on('passport', () => shell.toggle('passport'));
  input.on('map', () => shell.toggle('map'));
  return shell;
}
