// The interface for a mini-game: a start card with the rules, the clock, score and controls while the game
// runs in the world, and a result card with the score, medals and the way to the leaderboard.
import type { MiniRun } from '../app/game';
import { MEDAL_XP, type Medal, type MiniGame } from '../game/data';
import type { Reward } from '../game/rules';
import type { MiniControl } from '../minigames/types';
import { cameraOffered } from '../pose/camera';
import type { SimLabel } from '../stations/sims/types';
import { spread } from './declutter';
import { fill, h, icon, isTouch } from './dom';
import { ICON } from './icons';
import './minigame.css';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

const STOPWATCH = 'M12 8a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M12 11v3.5l2.2 1.4M10 3h4M12 3v5M18.5 7.5l1.5-1.5';
const MEDALS: Medal[] = ['bronze', 'silver', 'gold'];
const NAME: Record<Medal, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };
/** from this many seconds left the clock is marked as nearly out */
const LAST = 10;

/** Keep each number on the same line as its unit. Only spaces change. */
const units = (text: string): string => text.replace(/(\d) (?=\p{L})/gu, '$1\u00a0');
const points = (n: number): string => `${n}\u00a0${n === 1 ? 'point' : 'points'}`;
const clockText = (seconds: number): string => {
  const s = Math.max(0, Math.ceil(seconds - 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const earned = (game: MiniGame, score: number): Medal[] => MEDALS.filter((m) => score >= game.medals[m]);

/** A tag over something in the scene: where it points on the screen, and its size as last measured. */
interface Tag {
  el: HTMLElement;
  text: HTMLElement;
  sub: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
  on: boolean;
  stale: boolean;
}

/** A medal: the disc carries the first letter, so it reads without its colour. */
function medal(kind: Medal, got = true): HTMLElement {
  return h('i', { class: `mg-medal is-${kind}${got ? '' : ' is-open'}`, attrs: { 'aria-hidden': 'true' }, text: NAME[kind][0] });
}

export function mount(shell: UiShell, { game }: UiDeps): void {
  /* ---------------- the fixed pieces ---------------- */
  const tags = h('div', { class: 'mg-tags', attrs: { 'aria-hidden': 'true' } });
  const time = h('strong', { class: 'mg-time vsc-num', attrs: { 'data-test': 'mini-time' } });
  const lastNote = h('span', { class: 'mg-last', text: 'Last seconds' });
  const clock = h('div', { class: 'mg-clock', attrs: { role: 'timer', 'aria-label': 'Time left' } }, icon(STOPWATCH, 22), time, lastNote);
  const score = h('strong', { class: 'vsc-num', attrs: { 'data-test': 'mini-score' } });
  const round = h('strong', { class: 'vsc-num', attrs: { 'data-test': 'mini-round' } });
  const roundWord = h('span', { text: 'Round' });
  const left = h('i', { class: 'mg-left', attrs: { 'aria-hidden': 'true' } });
  const bar = h('header', { class: 'mg-bar vsc-glass' }, clock, h('div', { class: 'mg-stat' }, h('span', { text: 'Score' }), score), h('div', { class: 'mg-stat' }, roundWord, round), left);
  const task = h('p', { class: 'mg-task vsc-glass', attrs: { 'data-test': 'mini-task' } });
  const quit = h('button', { class: 'mg-quit vsc-glass', attrs: { type: 'button', 'data-test': 'mini-quit', title: 'Leave the game (Esc)' }, on: { click: () => game.leaveMini() } }, icon(ICON.leave, 20), h('span', { text: 'Leave' }));
  const flash = h('div', { class: 'mg-flash', attrs: { role: 'status', 'aria-live': 'polite', 'data-test': 'mini-flash', hidden: true } });
  const tiles = h('div', { class: 'mg-tiles', attrs: { 'data-test': 'mini-readout' } });
  const ctls = h('div', { class: 'mg-ctls' });
  const hint = h('p', { class: 'mg-hint' });
  /** something of the game's own, such as the exercise class's mirror */
  const own = h('div', { class: 'mg-own' });
  const dock = h('div', { class: 'mg-dock vsc-card', attrs: { tabindex: -1 } }, tiles, ctls, hint);
  const cover = h('div', { class: 'mg-cover' });
  const top = h('div', { class: 'mg-top' }, bar, task, quit);
  const root = h('section', { class: 'mg', attrs: { hidden: true, 'aria-label': 'Mini-game', 'data-test': 'minigame' } }, tags, own, top, flash, dock, cover);
  shell.stage.append(root);

  /* ---------------- state for the game on screen ---------------- */
  let phase = '';
  let sim: MiniRun['sim'] | null = null;
  let tileEls: { box: HTMLElement; label: HTMLElement; value: HTMLElement; l: string; v: string }[] = [];
  let ctlEls = new Map<string, HTMLButtonElement>();
  let ctlIds = '';
  let panel: HTMLElement | null = null;
  let tagEls = new Map<string, Tag>();
  let shownFlash: object | null = null;
  const text = { time: '', score: '', round: '', task: '' };
  let nearlyOut = false;
  const at = { x: 0, y: 0 };

  const button = (label: string, test: string, fn: () => void, cls = 'vsc-btn', path?: string, before = false) =>
    h('button', { class: cls, attrs: { type: 'button', 'data-test': test }, on: { click: fn } }, before && path ? icon(path, 18) : null, h('span', { text: label }), !before && path ? icon(path, 18) : null);

  const run = (id: string): void => {
    if (phase !== 'play') return;
    game.mini?.sim
      .hud()
      .controls.find((c) => c.id === id && !c.disabled)
      ?.run();
  };

  /** After a click with a mouse or a finger the keys go back to the game, so Space still works the big button. A button reached with Tab keeps the focus. */
  const unfocus = (e: MouseEvent): void => {
    if (e.detail > 0) dock.focus({ preventScroll: true });
  };

  /** A step button steps once on a click and keeps stepping while it is held down. */
  function hold(b: HTMLButtonElement, id: string): void {
    let wait = 0;
    let repeat = 0;
    const stop = () => {
      window.clearTimeout(wait);
      window.clearInterval(repeat);
    };
    b.addEventListener('click', (e) => {
      run(id);
      unfocus(e);
    });
    b.addEventListener('pointerdown', () => {
      stop();
      wait = window.setTimeout(() => (repeat = window.setInterval(() => run(id), 140)), 420);
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur'] as const) b.addEventListener(ev, stop);
  }

  /** Slide the 3D view so the exhibit sits in the part of the screen between the top line and the dock. */
  let framed = '';
  function frameScene(): void {
    if (phase !== 'play' || sim?.foot) {
      const m = phase === 'play' ? sim?.foot?.middle?.() : null;
      framed = m ? `${Math.round(m.x)} ${Math.round(m.y)} ${m.zoom}` : '';
      if (m) game.setViewShift(root.clientWidth / 2 - m.x, root.clientHeight / 2 - m.y, m.zoom);
      else game.setViewShift(0, 0);
      return;
    }
    const H = root.clientHeight;
    const r = root.getBoundingClientRect();
    const head = top.getBoundingClientRect().bottom - r.top;
    const d = dock.getBoundingClientRect();
    // a dock at the side leaves the full height free: the exhibit then goes to the middle of what is left beside it
    const side = d.right - r.left < r.width / 2;
    const foot = side ? H : d.top - r.top;
    // the line that says how a try went sits just under the top row
    root.style.setProperty('--mg-head', `${Math.round(head)}px`);
    // what is played with and its tags stand above the point the camera looks at, so that point goes a little below the middle
    const middle = head + (foot - head) * 0.58;
    game.setViewShift(side ? -(d.right - r.left) / 2 : 0, Math.max(-H * 0.3, Math.min(H * 0.3, H / 2 - middle)));
  }

  /* ---------------- start card ---------------- */
  function medalRow(g: MiniGame, best: number): HTMLElement {
    const have = earned(g, best);
    return h(
      'ul',
      { class: 'mg-medals', attrs: { 'aria-label': 'Medals' } },
      ...MEDALS.map((m) =>
        h('li', { class: have.includes(m) ? 'is-got' : '' }, medal(m, have.includes(m)), h('span', {}, h('b', { text: NAME[m] }), h('small', { class: 'vsc-num', text: points(g.medals[m]) }), h('small', { class: 'vsc-num', text: have.includes(m) ? 'Earned' : `+${MEDAL_XP[m]}\u00a0XP` }))),
      ),
    );
  }

  function drawIntro(r: MiniRun): void {
    const g = r.game;
    // a game that can be played in front of the camera asks which way, and says what the camera is for before it is asked for
    const lens = !!g.camera && cameraOffered();
    const start = g.camera
      ? button(lens ? 'Use my camera' : 'Join by hand', 'mini-start', () => game.miniStart(lens ? 'camera' : 'hand'), 'vsc-btn is-primary mg-go', lens ? ICON.camera : ICON.next, lens)
      : button('Start', 'mini-start', () => game.miniStart(), 'vsc-btn is-primary mg-go', ICON.next);
    const byHand = lens ? button('Join by hand', 'mini-start-hand', () => game.miniStart('hand')) : null;
    fill(
      cover,
      h(
        'div',
        { class: 'mg-card vsc-card', attrs: { role: 'group', 'aria-label': g.title, 'data-test': 'mini-intro' } },
        h(
          'div',
          { class: 'mg-card-body' },
          h(
            'div',
            { class: 'mg-main' },
            h('span', { class: 'vsc-eyebrow mg-kicker' }, icon(STOPWATCH, 16), `Mini-game · ${g.length}`),
            h('h2', { class: 'vsc-display mg-title', text: g.title }),
            h('p', { class: 'mg-blurb', text: g.blurb }),
            h('ol', { class: 'mg-rules' }, ...g.rules.map((line) => h('li', { text: units(line) }))),
          ),
          h(
            'div',
            { class: 'mg-aside' },
            g.camera ? h('p', { class: 'mg-promise', attrs: { 'data-test': 'mini-promise' } }, lens ? icon(ICON.lock, 18) : null, h('span', { text: lens ? `${g.camera.promise} ${g.camera.byHand}` : g.camera.byHand })) : null,
            medalRow(g, r.before),
            h('p', { class: 'mg-best vsc-muted vsc-num', attrs: { 'data-test': 'mini-best' }, text: r.before > 0 ? `Your best: ${points(r.before)}` : 'No score yet. Your best score is kept.' }),
          ),
        ),
        h('footer', { class: 'mg-card-foot' }, button('Not now', 'mini-leave', () => game.leaveMini(), 'vsc-btn is-quiet'), byHand, start),
      ),
    );
    shell.sound('open');
    start.focus({ preventScroll: true });
  }

  /* ---------------- play ---------------- */
  function drawControls(list: MiniControl[]): void {
    ctlIds = list.map((c) => c.id).join();
    ctlEls = new Map();
    for (const c of list) {
      const mark = c.icon ? icon(ICON[c.icon], 18) : null;
      const b = h('button', { class: `vsc-btn mg-ctl${c.main ? ' is-primary mg-release' : ''}${c.picture ? ' has-picture' : ''}`, attrs: { type: 'button', 'data-test': `mini-${c.id}` } }, c.picture ? h('img', { attrs: { src: c.picture, alt: '', draggable: 'false' } }) : null, c.icon === 'right' ? null : mark, h('span', { text: c.label }), c.icon === 'right' ? mark : null);
      if (c.repeat) hold(b, c.id);
      else {
        // where quickness counts the press itself acts; the click that follows it does nothing more
        if (c.atPress) b.addEventListener('pointerdown', () => run(c.id));
        b.addEventListener('click', (e) => {
          if (!c.atPress || e.detail === 0) run(c.id);
          unfocus(e);
        });
      }
      ctlEls.set(c.id, b);
    }
    ctls.classList.toggle('is-one', ctlEls.size === 1);
    ctls.classList.toggle('is-four', ctlEls.size === 4);
    ctls.hidden = !ctlEls.size;
    fill(ctls, ...ctlEls.values());
  }

  /** The game's own piece comes and goes with the game: the mirror opens with the camera and shuts with it. */
  function drawOwn(el: HTMLElement | null): void {
    panel = el;
    fill(own, el);
    root.classList.toggle('has-own', !!el);
    frameScene();
  }

  function drawPlay(r: MiniRun): void {
    fill(cover);
    const hud = r.sim.hud();
    tileEls = hud.readout.map(() => {
      const label = h('span', { class: 'mg-tile-label' });
      const value = h('strong', { class: 'mg-tile-value vsc-num' });
      return { box: h('div', { class: 'mg-tile' }, label, value), label, value, l: '', v: '' };
    });
    fill(tiles, ...tileEls.map((t) => t.box));
    drawControls(hud.controls);
    drawOwn(r.sim.panel ?? null);
    hint.textContent = isTouch() ? r.game.how.touch : r.game.how.keys;
    root.dataset.game = r.game.id;
    root.dataset.how = r.how ?? '';
    roundWord.textContent = r.game.round;
    clock.hidden = hud.timeLeft === null;
    left.hidden = hud.timeLeft === null && hud.progress === undefined;
    shownFlash = null;
    flash.hidden = true;
    nearlyOut = false;
    clock.classList.remove('is-last');
    text.time = text.score = text.round = text.task = '';
    patch(r);
    // on foot the keys belong to the walk, and a dock with nothing on it is not drawn
    const foot = !!r.sim.foot;
    shell.hud.classList.toggle('is-on-foot', foot && !r.sim.foot?.carried);
    dock.hidden = foot && !hud.controls.length && !hud.readout.length;
    if (foot) document.getElementById('view')?.focus({ preventScroll: true });
    else dock.focus({ preventScroll: true });
  }

  /** Runs every frame while the game is played: only touches the page where something changed. */
  function patch(r: MiniRun): void {
    const hud = r.sim.hud();
    // a game may let the student practise first, without a clock
    if (clock.hidden !== (hud.timeLeft === null)) {
      clock.hidden = hud.timeLeft === null;
      left.hidden = hud.timeLeft === null && hud.progress === undefined;
      frameScene();
    }
    if (hud.timeLeft !== null) {
      const t = clockText(hud.timeLeft);
      if (t !== text.time) time.textContent = text.time = t;
      left.style.transform = `scaleX(${Math.max(0, Math.min(1, hud.timeLeft / (r.game.seconds ?? 1))).toFixed(3)})`;
      const out = hud.timeLeft <= LAST;
      if (out !== nearlyOut) {
        nearlyOut = out;
        clock.classList.toggle('is-last', out);
      }
    }
    if (hud.progress !== undefined) left.style.transform = `scaleX(${hud.progress.toFixed(3)})`;
    if (hud.controls.map((c) => c.id).join() !== ctlIds) {
      drawControls(hud.controls);
      frameScene();
    }
    if ((r.sim.panel ?? null) !== panel) drawOwn(r.sim.panel ?? null);
    const s = String(hud.score);
    if (s !== text.score) score.textContent = text.score = s;
    const n = r.game.rounds ? `${hud.round} of ${r.game.rounds}` : String(hud.round);
    if (n !== text.round) round.textContent = text.round = n;
    if (hud.task !== text.task) {
      text.task = hud.task;
      const tall = task.offsetHeight;
      task.textContent = units(hud.task);
      // a longer line pushes down what hangs under the top row
      if (task.offsetHeight !== tall) frameScene();
    }
    // a flight moves its picture by itself: smaller and lower once the parachute is open
    if (r.sim.foot?.middle) {
      const m = r.sim.foot.middle();
      if ((m ? `${Math.round(m.x)} ${Math.round(m.y)} ${m.zoom}` : '') !== framed) frameScene();
    }
    hud.readout.forEach((line, i) => {
      const el = tileEls[i];
      if (!el) return;
      if (el.l !== line.label) {
        el.l = line.label;
        el.label.textContent = line.label;
        el.box.classList.toggle('is-mine', line.label.startsWith('Your'));
      }
      if (el.v !== line.value) {
        el.v = line.value;
        el.value.textContent = units(line.value);
      }
    });
    for (const c of hud.controls) {
      const b = ctlEls.get(c.id);
      if (b && b.disabled !== !!c.disabled) b.disabled = !!c.disabled;
      if (b && c.on !== undefined && b.getAttribute('aria-pressed') !== String(c.on)) b.setAttribute('aria-pressed', String(c.on));
    }
    if (hud.flash !== shownFlash) {
      shownFlash = hud.flash;
      flash.hidden = !hud.flash;
      if (hud.flash) {
        const ok = hud.flash.tone === 'right';
        flash.className = `mg-flash is-${hud.flash.tone}`;
        fill(flash, icon(ok ? ICON.tick : ICON.cross, 20), h('span', { text: units(hud.flash.text) }));
        // restart the entrance animation
        flash.style.animation = 'none';
        void flash.offsetWidth;
        flash.style.animation = '';
        shell.sound(ok ? 'right' : 'wrong');
      }
    }
    placeTags(hud.labels);
  }

  function placeTags(list: SimLabel[]): void {
    const seen = new Set<string>();
    for (const l of list) {
      seen.add(l.id);
      let t = tagEls.get(l.id);
      if (!t) {
        const text = h('strong');
        const sub = h('span');
        const el = h('div', { class: `mg-tag is-${l.id}` }, text, sub);
        tags.append(el);
        tagEls.set(l.id, (t = { el, text, sub, x: 0, y: 0, w: 0, h: 0, on: false, stale: true }));
      }
      if (t.text.textContent !== l.text) {
        t.text.textContent = l.text;
        t.stale = true;
      }
      if (t.sub.textContent !== (l.sub ?? '')) {
        t.sub.textContent = l.sub ?? '';
        t.stale = true;
      }
      t.on = game.toScreen(l.position, at);
      t.el.hidden = !t.on;
      t.x = at.x;
      t.y = at.y - 10;
      if (t.on && t.stale) {
        t.w = t.el.offsetWidth;
        t.h = t.el.offsetHeight;
        t.stale = false;
      }
    }
    for (const [id, t] of tagEls)
      if (!seen.has(id)) {
        t.el.remove();
        tagEls.delete(id);
      }
    // on a narrow screen two crates near the pivot bring their tags together: each then moves aside just enough to stay clear
    if (tagEls.size) spread([...tagEls.values()].filter((t) => t.on), root.clientWidth);
    if (tagEls.size) clear([...tagEls.values()].filter((t) => t.on));
    for (const t of tagEls.values()) if (t.on) t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) translate(-50%, -100%)`;
  }

  /** What stands in front of the picture while a game with its own panel is played: measured now and then, for it seldom moves. */
  let cards: DOMRect[] = [];
  let measured = -1;
  function clear(list: { x: number; y: number; w: number; h: number; el: HTMLElement }[]): void {
    const own = root.querySelector('.mg-own');
    if (!own?.firstElementChild) return;
    if (performance.now() - measured > 300) {
      measured = performance.now();
      cards = [...own.firstElementChild.children, ...root.querySelectorAll('.mg-task, .mg-bar, .mg-quit, .mg-flash')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
    }
    const under = (t: { x: number; y: number; w: number; h: number }): DOMRect | undefined => cards.find((r) => t.x + t.w / 2 > r.left - 3 && t.x - t.w / 2 < r.right + 3 && t.y > r.top - 3 && t.y - t.h < r.bottom + 3);
    for (const t of list) {
      const r = under(t);
      if (!r) continue;
      // a tag that slips under a card moves aside if it is a short way, else it is left out until it is clear again
      const ways: [number, number][] = [[r.left - 4 - (t.x + t.w / 2), 0], [r.right + 4 - (t.x - t.w / 2), 0], [0, r.top - 4 - t.y], [0, r.bottom + 4 - (t.y - t.h)]];
      const free = ways.filter(([x, y]) => Math.abs(x + y) < 56 && t.x + x - t.w / 2 > 0 && t.x + x + t.w / 2 < innerWidth && !under({ ...t, x: t.x + x, y: t.y + y })).sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0];
      if (free) [t.x, t.y] = [t.x + free[0], t.y + free[1]];
      else t.el.hidden = true;
    }
  }

  /* ---------------- result card ---------------- */
  function gains(rewards: Reward[]): HTMLElement[] {
    const out: HTMLElement[] = [];
    for (const r of rewards) {
      if (r.kind === 'medal') out.push(h('li', { class: 'is-medal' }, medal(r.medal), h('b', { text: `${NAME[r.medal]} medal` }), h('span', { class: 'vsc-num', text: `+${MEDAL_XP[r.medal]} XP` })));
      else if (r.kind === 'level') out.push(h('li', { class: 'is-level' }, h('b', { text: 'New level' }), h('span', { text: r.title })));
      else if (r.kind === 'badge') out.push(h('li', { class: 'is-badge' }, h('b', { text: 'Badge' }), h('span', { text: `${r.badge.title}: ${r.badge.text}` })));
    }
    return out;
  }

  function drawResult(r: MiniRun): void {
    const g = r.game;
    const isBest = r.rewards.some((x) => x.kind === 'best');
    const best = Math.max(r.before, r.score);
    const next = MEDALS.find((m) => best < g.medals[m]);
    const list = gains(r.rewards);
    const again = button('Play again', 'mini-again', () => game.miniAgain(), 'vsc-btn is-primary mg-go', ICON.next);
    const boards = button('Leaderboard', 'mini-boards', () => {
      game.leaveMini();
      shell.open('boards');
    });
    fill(
      cover,
      h(
        'div',
        { class: 'mg-card vsc-card', attrs: { role: 'group', 'aria-label': 'Your score', 'data-test': 'mini-result' } },
        h(
          'div',
          { class: 'mg-card-body is-result' },
          h(
            'div',
            { class: 'mg-main' },
            h('span', { class: 'vsc-eyebrow mg-kicker' }, icon(STOPWATCH, 16), `${g.title} · ${g.ending}`),
            h('h2', { class: 'vsc-display mg-points vsc-num', attrs: { 'data-test': 'mini-result-score' }, text: points(r.score) }),
            isBest
              ? h('p', { class: 'mg-newbest', attrs: { 'data-test': 'mini-newbest' } }, icon(ICON.star, 18), 'New personal best')
              : h('p', { class: 'mg-best vsc-muted vsc-num', attrs: { 'data-test': 'mini-best' }, text: best > 0 ? `Your best: ${points(best)}` : g.noScore }),
          ),
          h(
            'div',
            { class: 'mg-aside' },
            r.points?.length ? h('ul', { class: 'mg-parts', attrs: { 'aria-label': 'Your points', 'data-test': 'mini-points' } }, ...r.points.map((p) => h('li', {}, h('span', { text: p.label }), h('b', { class: 'vsc-num', text: String(p.points) })))) : null,
            list.length ? h('ul', { class: 'mg-gains', attrs: { 'data-test': 'mini-gains' } }, ...list) : null,
            h('p', { class: 'mg-next vsc-num', text: next ? `${NAME[next]} medal at ${points(g.medals[next])}.` : 'You have all three medals.' }),
          ),
        ),
        h('footer', { class: 'mg-card-foot' }, button('Keep exploring', 'mini-leave', () => game.leaveMini(), 'vsc-btn is-quiet'), boards, again),
      ),
    );
    shell.sound(r.rewards.some((x) => x.kind === 'medal') ? 'badge' : isBest ? 'xp' : 'close');
    again.focus({ preventScroll: true });
  }

  /* ---------------- following the game ---------------- */
  function close(): void {
    root.hidden = true;
    phase = '';
    sim = null;
    fill(cover);
    fill(tiles);
    fill(ctls);
    fill(own);
    panel = null;
    root.classList.remove('has-own');
    fill(tags);
    tagEls = new Map();
    tileEls = [];
    ctlEls = new Map();
    shownFlash = null;
    flash.hidden = true;
    shell.hud.classList.remove('is-on-foot');
    shell.hush('none');
    game.setViewShift(0, 0);
  }

  game.events.on('minigame', (r) => {
    if (!r) {
      if (!root.hidden) close();
      return;
    }
    root.hidden = false;
    if (r.phase !== phase || r.sim !== sim) {
      phase = r.phase;
      sim = r.sim;
      root.dataset.phase = r.phase;
      shell.hush(r.phase === 'play' ? 'old' : 'all');
      if (r.phase !== 'play') {
        shell.hud.classList.remove('is-on-foot');
        drawOwn(null);
        placeTags([]);
        flash.hidden = true;
        shownFlash = null;
      }
      if (r.phase === 'intro') drawIntro(r);
      else if (r.phase === 'play') drawPlay(r);
      else drawResult(r);
      frameScene();
    }
    if (r.phase === 'play') patch(r);
  });
  // the tags follow the picture as drawn: placed again after every frame, so they keep up while the view slides
  game.events.on('frame', () => {
    const r = game.mini;
    if (!root.hidden && r?.phase === 'play') placeTags(r.sim.hud().labels);
  });
  addEventListener('resize', () => {
    for (const t of tagEls.values()) t.stale = true;
    if (!root.hidden) frameScene();
  });

  // each control names its own keys; Space or Enter works the big button (Esc leaves, through the game's own key handling)
  addEventListener('keydown', (e) => {
    if (root.hidden || phase !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
    const list = game.mini?.sim.hud().controls ?? [];
    const by = list.find((c) => c.keys?.includes(e.code));
    // (a key held down goes on stepping through values, but it is one press where the press itself is the answer)
    if (by) {
      if (!e.repeat || !by.atPress) run(by.id);
    } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      // a button reached with Tab keeps its own Enter and Space
      if ((e.target as HTMLElement | null)?.closest?.('button')) return;
      const main = list.find((c) => c.main);
      if (main && (!e.repeat || main.repeat)) run(main.id);
    } else return;
    e.preventDefault();
  });
}
