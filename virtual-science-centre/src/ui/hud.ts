// The always-on layer while exploring: quest tracker, level and XP, the passport, map and menu buttons,
// the interact prompt with the station's name over it, a first-time controls hint, the welcome to each part of the
// museum, and the banners and toasts that announce rewards.
import type { Arrival, Mode, Prompt } from '../app/game';
import { QUESTS } from '../game/data';
import { activeQuests, currentStep, questStatus } from '../game/quests';
import type { Reward } from '../game/rules';
import { levelFor } from '../game/xp';
import type { SaveData } from '../progress/store';
import { buildArrival } from './arrival';
import { fill, h, icon, isTouch } from './dom';
import './hud.css';
import './panels/account.css';
import { ICON } from './icons';
import { fitToScreen, watchPicture } from './screen';
import type { UiShell } from './shell';
import type { SoundName } from './sound';
import type { UiDeps } from './types';

/** the quests under way that the list has room for; the passport has them all */
const SHOWN = 3;

const PROMPT_ICON: Record<Prompt['kind'], string> = { talk: ICON.talk, station: ICON.station, find: ICON.find, visit: ICON.map, use: ICON.find, game: ICON.station };

export function mount(shell: UiShell, { game, store, input, account }: UiDeps): void {
  const root = shell.hud;
  const touch = isTouch();
  root.classList.toggle('is-touch', touch);
  // phones and tablets: stay on the visible part of the screen, and say so if the 3D picture is lost
  fitToScreen();
  watchPicture(root.parentElement ?? document.body, game, store);

  /* ---------------- quest tracker (top-left) ---------------- */
  // its heading is a button that folds the list away and opens it again, as the key L does. The device remembers which,
  // and while the list is folded a dot on the heading says that something in it has changed
  const questsName = h('span', { class: 'hud-quests-name' });
  const questsNews = h('span', { class: 'hud-said', text: 'changed' });
  const turnFold = (): void => {
    store.data.settings.foldQuests = !store.data.settings.foldQuests;
    store.save();
  };
  const questsCount = h('b', { class: 'hud-quests-count vsc-num' });
  const fold = h(
    'button',
    { class: 'hud-quests-head', attrs: { type: 'button', 'data-test': 'quests-fold', 'aria-controls': 'hud-quest-list', 'aria-keyshortcuts': 'L' }, on: { click: turnFold } },
    questsName,
    questsCount,
    questsNews,
    icon(ICON.up, 16),
  );
  input.on('quests', () => game.mode === 'explore' && turnFold());
  const list = h('div', { class: 'hud-quest-list', attrs: { id: 'hud-quest-list' } });
  const tracker = h('section', { class: 'hud-quests vsc-glass', attrs: { 'aria-label': 'Quests', 'data-test': 'hud-quests' } }, fold, list);
  /** what the list said when the student last saw it open */
  let read = '';

  function drawTracker(save: SaveData): void {
    const active = activeQuests(save);
    const folded = save.settings.foldQuests;
    const waiting = !active.length && QUESTS.some((q) => questStatus(save, q) === 'available');
    const steps = active.map((q) => ({ q, step: currentStep(save, q)! }));
    questsName.textContent = waiting ? 'Explore' : 'Quests';
    questsCount.hidden = !active.length;
    questsCount.textContent = String(active.length);
    if (active.length) {
      fill(
        list,
        ...steps.slice(0, SHOWN).map(({ q, step }) =>
          h(
            'div',
            { class: 'hud-quest', attrs: { 'data-quest': q.id } },
            h('strong', { class: 'hud-quest-title', text: q.title }),
            h('span', { class: 'hud-quest-step' }, h('i', { class: 'hud-box' }), h('span', { text: step.text }), step.need > 1 ? h('b', { class: 'vsc-num', text: `${step.got} of ${step.need}` }) : null),
          ),
        ),
        active.length > SHOWN ? h('span', { class: 'hud-quest-more vsc-num', text: `${active.length - SHOWN} more in your passport` }) : null,
      );
    } else if (waiting) {
      fill(list, h('div', { class: 'hud-quest' }, h('span', { class: 'hud-quest-step' }, h('i', { class: 'hud-bang', text: '!' }), h('span', { text: 'Find someone with a ! above their head.' }))));
    } else {
      fill(list, h('div', { class: 'hud-quest' }, h('span', { class: 'hud-quest-step' }, h('span', { text: 'All quests done. Every station is still open to try again.' }))));
    }
    const says = steps.map(({ q, step }) => `${q.id} ${step.index} ${step.got}`).join(' | ');
    if (!folded || !read) read = says || 'none';
    tracker.classList.toggle('is-folded', folded);
    const news = folded && read !== (says || 'none');
    tracker.classList.toggle('is-fresh', news);
    questsNews.hidden = !news;
    list.hidden = folded;
    fold.setAttribute('aria-expanded', String(!folded));
    fold.title = `${folded ? 'Open the quest list' : 'Fold the quest list away'}${touch ? '' : ' (L)'}`;
  }

  // a figure a hall keeps on screen while the student is inside it, e.g. the depth in the Deep sea dock.
  // It hangs under the level and the buttons at every size, so it never takes room from them or from the tracker.
  const gaugeLabel = h('span', { class: 'hud-gauge-label' });
  const gaugeValue = h('strong', { class: 'hud-gauge-value vsc-num' });
  const gauge = h('div', { class: 'hud-gauge vsc-glass', attrs: { hidden: true, role: 'status', 'data-test': 'hud-gauge' } }, gaugeLabel, gaugeValue);

  // the banner for the big moments (a new quest, a finished quest, a new level); see nextBanner below
  const banner = h('div', { class: 'hud-banner', attrs: { hidden: true, role: 'status', 'data-test': 'hud-banner' } });

  /**
   * Toasts hang from the top-right corner. Where the tracker reaches under that corner (a phone held upright),
   * they start below it instead of on top of it, and below the hall's gauge whenever that is showing. A banner wide
   * enough to reach the corner pushes them down too, so neither covers the other's words.
   */
  function placeToasts(): void {
    const frame = root.getBoundingClientRect();
    const r = tracker.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const toastLeft = frame.right - Math.min(20 * rem, frame.width * 0.8) - 0.9 * rem;
    const shown = (root.dataset.mode === 'explore' || root.dataset.mode === 'menu') && r.width > 0;
    // the small welcome of a place the student knows takes the tracker's corner, and the tracker moves down under it for as
    // long (hud.css): its box is on the way there, so where it ends is worked out here
    const card = up?.b.arrival && !up.b.arrival.first && !welcome.el.hidden ? welcome.el.offsetHeight + 0.4 * rem : 0;
    if (shown) root.style.setProperty('--arrive-top', `${tracker.offsetTop}px`);
    else root.style.removeProperty('--arrive-top');
    root.style.setProperty('--arrive-push', `${Math.round(card)}px`);
    root.classList.toggle('has-card', card > 0);
    let top = shown && r.right > toastLeft ? tracker.offsetTop + tracker.offsetHeight + card + 0.5 * rem : 0;
    if (shown && !gauge.hidden) top = Math.max(top, gauge.getBoundingClientRect().bottom - frame.top + 0.5 * rem);
    // measured without the entrance animation, which scales it
    if (!banner.hidden && frame.width / 2 + banner.offsetWidth / 2 > toastLeft - frame.left) top = Math.max(top, banner.offsetTop + banner.offsetHeight + 0.5 * rem);
    // the same for the welcome to a part of the museum: the band across the middle, or the small card
    if (up?.b.arrival && welcome.right(frame) > toastLeft) top = Math.max(top, welcome.el.offsetTop + welcome.el.offsetHeight + 0.5 * rem);
    document.documentElement.style.setProperty('--toast-top', `${Math.round(top)}px`);
  }

  /* ---------------- level, XP and buttons (top-right) ---------------- */
  const levelTitle = h('strong');
  const xpText = h('span', { class: 'vsc-num' });
  const bar = h('div', { class: 'vsc-bar' });
  // who is signed in (nothing is shown for a guest), with a quiet mark while a save has not reached the class
  const playerName = h('span', { class: 'hud-player-name' });
  const syncMark = h('span', { class: 'hud-sync', attrs: { hidden: true, title: 'Not saved to your class yet', 'data-test': 'hud-sync' } }, h('span', { class: 'hud-sync-text', text: 'Not saved to your class yet' }));
  const playerLine = h('span', { class: 'hud-player', attrs: { hidden: true, 'data-test': 'hud-player' } }, playerName, syncMark);
  const level = h('button', { class: 'hud-level vsc-glass', attrs: { type: 'button', title: 'Passport (Tab)', 'data-test': 'hud-level' }, on: { click: () => shell.toggle('passport') } }, playerLine, h('span', { class: 'hud-level-row' }, levelTitle, xpText), bar);
  const button = (id: string, label: string, key: string, path: string, fn: () => void) =>
    h('button', { class: 'hud-btn vsc-glass', attrs: { type: 'button', 'aria-label': label, title: `${label} (${key})`, 'data-test': `hud-${id}` }, on: { click: fn } }, icon(path, 22), h('span', { text: label }));
  const top = h(
    'div',
    { class: 'hud-top' },
    level,
    button('passport', 'Passport', 'Tab', ICON.passport, () => shell.toggle('passport')),
    button('map', 'Map', 'M', ICON.map, () => shell.toggle('map')),
    button('menu', 'Menu', 'Esc', ICON.menu, () => shell.toggle('menu')),
  );
  top.append(gauge);
  game.events.on('gauge', (g) => {
    const was = gauge.hidden;
    gauge.hidden = !g;
    if (g) {
      gaugeLabel.textContent = g.label;
      gaugeValue.textContent = g.value;
    }
    // the tracker gives the gauge room beside it on a narrow screen, and the toasts move clear of it
    if (was !== gauge.hidden) {
      root.classList.toggle('has-gauge', !!g);
      placeToasts();
    }
  });

  function drawLevel(save: SaveData): void {
    const l = levelFor(save.xp);
    levelTitle.textContent = l.title;
    xpText.textContent = `${save.xp} XP`;
    bar.style.setProperty('--value', String(l.progress));
    const who = account.state.player;
    const unsaved = !!who && account.state.sync === 'waiting';
    playerLine.hidden = !who;
    playerName.textContent = who?.nickname ?? '';
    syncMark.hidden = !unsaved;
    level.classList.toggle('is-signed', !!who);
    level.setAttribute('aria-label', `${who ? `Signed in as ${who.nickname}${unsaved ? ', not saved to your class yet' : ''}. ` : ''}Level ${l.level}, ${l.title}. ${save.xp} XP${l.next === null ? '' : `, ${l.next - save.xp} to the next level`}. Open your passport.`);
  }

  /* ---------------- interact prompt (bottom-centre) ---------------- */
  const promptIcon = h('span', { class: 'hud-prompt-icon' });
  const promptText = h('span', { class: 'hud-prompt-text' });
  const prompt = h('button', { class: 'hud-prompt', attrs: { type: 'button', hidden: true, 'data-test': 'prompt' }, on: { click: () => game.interact() } }, touch ? promptIcon : h('span', { class: 'vsc-kbd', text: 'E' }), promptText);

  // at a station its name stands over the button, as a caption and not as something to press
  const stationLine = h('span', { class: 'hud-station-line' });
  const stationName = h('strong', { class: 'hud-station-name' });
  const stationCard = h('div', { class: 'hud-station', attrs: { hidden: true, id: 'hud-station', 'data-test': 'hud-station' } }, stationLine, stationName);
  const action = h('div', { class: 'hud-action' }, stationCard, prompt);

  function drawPrompt(p: Prompt | null): void {
    prompt.hidden = !p;
    const s = p?.station;
    stationCard.hidden = !s;
    if (s) {
      fill(stationLine, s.done ? icon(ICON.tick, 15) : s.closed ? icon(ICON.moon, 15) : null, `Station ${s.number}${s.done ? ' complete' : ''}`);
      stationName.textContent = s.title;
      stationCard.classList.toggle('is-done', s.done);
      prompt.setAttribute('aria-describedby', 'hud-station');
    } else prompt.removeAttribute('aria-describedby');
    if (!p) return;
    promptText.textContent = p.text;
    prompt.dataset.kind = p.kind;
    prompt.classList.toggle('is-closed', !!s?.closed);
    if (touch) fill(promptIcon, icon(PROMPT_ICON[p.kind], 24));
  }

  /* ---------------- touch-only jump button ---------------- */
  const jump = touch ? h('button', { class: 'hud-jump vsc-glass', attrs: { type: 'button', 'aria-label': 'Jump', 'data-test': 'hud-jump' } }, icon(ICON.jump, 26)) : null;
  if (jump) {
    // the jump comes as the finger lands, also while the other thumb is on the stick; the click of the same press, however
    // long it lasts, is no second jump
    let landed = false;
    jump.addEventListener('pointerdown', () => {
      landed = true;
      input.emit('jump');
    });
    jump.addEventListener('pointercancel', () => (landed = false));
    jump.addEventListener('click', () => {
      if (!landed) input.emit('jump');
      landed = false;
    });
    jump.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ---------------- touch-only rise and sink buttons, shown in place of the jump button while swimming ---------------- */
  const swimKey = (dir: 1 | -1, label: string, path: string) => {
    const b = h('button', { class: `hud-swim vsc-glass ${dir > 0 ? 'hud-swim-up' : 'hud-swim-down'}`, attrs: { type: 'button', 'aria-label': label, 'data-test': dir > 0 ? 'hud-rise' : 'hud-sink' } }, icon(path, 26));
    const set = (on: boolean) => input.setRise(on ? dir : 0);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch {}
      set(true);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(type, () => set(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  };
  const swimKeys = touch ? [swimKey(1, 'Rise', ICON.jump), swimKey(-1, 'Sink', 'M12 5v13M6 13l6 6 6-6')] : [];
  game.events.on('swim', (on) => {
    root.classList.toggle('is-swimming', on);
    if (!on) input.setRise(0);
  });

  /* ---------------- first-time controls hint ---------------- */
  const key = (t: string) => h('span', { class: 'vsc-kbd', text: t });
  const hint = h(
    'div',
    { class: 'hud-hint vsc-glass', attrs: { 'data-test': 'hud-hint' } },
    ...(touch
      ? [h('span', { text: 'Left thumb to run, further to sprint' }), h('span', { text: 'Drag to look around' }), h('span', { text: 'Tap the ground to go there' })]
      : [h('span', {}, key('W'), key('A'), key('S'), key('D'), ' walk'), h('span', {}, key('Shift'), ' run'), h('span', {}, key('Space'), ' jump'), h('span', {}, 'Drag, or ', key('Q'), key('R'), ' to look around'), h('span', {}, key('E'), ' interact')]),
  );
  const fresh = store.data.xp === 0 && !Object.keys(store.data.quests).length;
  hint.hidden = !fresh;
  const startAt = game.player.position.clone();
  let hintGone = !fresh;
  let hintArmed = false;

  /* ---------------- banner for the big moments ---------------- */
  interface Banner { eyebrow: string; title: string; text?: string; tone: string; arrival?: Arrival }
  let bannerTimer = 0;
  const queue: Banner[] = [];
  /** the one on the screen, and since when */
  let up: { b: Banner; since: number } | null = null;
  const welcome = buildArrival();
  /** Behind a page and in a station, a game or a film a banner would run out unseen: it waits until the student is back. */
  const away = (): boolean => !!shell.current || !(game.mode === 'explore' || game.mode === 'dialogue');
  function nextBanner(): void {
    const b = away() ? undefined : queue.shift();
    up = b ? { b, since: performance.now() } : null;
    welcome.hide();
    if (!b || b.arrival) {
      banner.hidden = true;
      placeToasts();
    }
    if (!b) {
      bannerTimer = 0;
      shell.hud.classList.remove('has-banner');
      return;
    }
    // name tags step back while a banner has the middle of the screen: not for the small welcome in the corner
    shell.hud.classList.toggle('has-banner', !b.arrival || b.arrival.first);
    if (b.arrival) {
      const seconds = welcome.show(b.arrival, game.reducedMotion);
      placeToasts();
      shell.sound(b.arrival.first ? 'arrive' : 'find');
      bannerTimer = window.setTimeout(nextBanner, seconds * 1000);
      return;
    }
    banner.className = `hud-banner is-${b.tone}`;
    fill(banner, h('span', { class: 'hud-banner-eyebrow', text: b.eyebrow }), h('strong', { class: 'vsc-display', text: b.title }), b.text ? h('span', { class: 'hud-banner-text', text: b.text }) : null);
    banner.hidden = false;
    // restart the entrance animation
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';
    placeToasts();
    bannerTimer = window.setTimeout(nextBanner, 3200);
  }
  function showBanner(b: Banner): void {
    queue.push(b);
    if (!bannerTimer) nextBanner();
  }
  /** The student has gone away, or is back. */
  function mindBanner(): void {
    if (away() ? !up : bannerTimer || !queue.length) return;
    // one that has only just come up is shown again afterwards
    if (up && performance.now() - up.since < 1500) queue.unshift(up.b);
    window.clearTimeout(bannerTimer);
    nextBanner();
  }

  /* ---------------- rewards ---------------- */
  const LOUDNESS: SoundName[] = ['find', 'xp', 'quest', 'badge'];
  function announce(rewards: Reward[]): void {
    let sound: SoundName | null = null;
    const louder = (s: SoundName) => {
      if (!sound || LOUDNESS.indexOf(s) > LOUDNESS.indexOf(sound)) sound = s;
    };
    for (let i = 0; i < rewards.length; i++) {
      const r = rewards[i];
      if (r.kind === 'quest-started') {
        showBanner({ eyebrow: 'New quest', title: r.quest.title, tone: 'quest', text: r.quest.steps[0].text });
        louder('quest');
      } else if (r.kind === 'quest-done') {
        // fold the quest's own XP into its banner
        const next = rewards[i + 1];
        const xp = next?.kind === 'xp' && next.reason === r.quest.title ? next.amount : 0;
        if (xp) i++;
        showBanner({ eyebrow: 'Quest complete', title: r.quest.title, tone: 'done', text: xp ? `+${xp} XP` : undefined });
        louder('quest');
      } else if (r.kind === 'quest-step') {
        shell.toast({ tone: 'quest', title: r.quest.title, text: r.text });
        louder('quest');
      } else if (r.kind === 'quest-progress') {
        shell.toast({ tone: 'quest', title: r.quest.title, text: `${r.got} of ${r.need} found`, seconds: 2.5 });
        louder('find');
      } else if (r.kind === 'xp') {
        shell.toast({ tone: 'xp', title: `+${r.amount} XP`, text: r.reason, seconds: 3 });
        louder('xp');
      } else if (r.kind === 'level') {
        showBanner({ eyebrow: 'New level', title: r.title, tone: 'level' });
        louder('badge');
      } else if (r.kind === 'badge') {
        shell.toast({ tone: 'badge', title: `Badge: ${r.badge.title}`, text: r.badge.text, seconds: 5 });
        louder('badge');
      } else if (r.kind === 'stamp') {
        shell.toast({ tone: 'stamp', title: 'Passport stamp added' });
        louder('xp');
      }
    }
    if (sound) shell.sound(sound);
  }

  /* ---------------- wiring ---------------- */
  root.append(welcome.el, tracker, top, hint, banner, action);
  if (jump) root.append(jump);
  root.append(...swimKeys);

  const setMode = (m: Mode) => {
    root.dataset.mode = m;
    mindBanner();
    placeToasts();
  };
  setMode(game.mode);
  drawTracker(store.data);
  drawLevel(store.data);
  // the tracker changes size with its quests and with the screen
  if (typeof ResizeObserver === 'function') {
    const watch = new ResizeObserver(placeToasts);
    watch.observe(tracker);
    watch.observe(root);
  } else addEventListener('resize', placeToasts);

  game.events.on('mode', setMode);
  game.events.on('prompt', drawPrompt);
  // the store tells us after every save: stamps, quests, XP and resets
  account.subscribe(() => drawLevel(store.data));
  store.subscribe((s) => {
    drawTracker(s);
    drawLevel(s);
  });
  game.events.on('rewards', announce);
  game.events.on('arrive', (a) => showBanner({ eyebrow: '', title: a.name, tone: 'arrive', arrival: a }));
  const tell = (n: { title: string; text: string; seconds?: number }): void => {
    shell.toast({ tone: 'note', title: n.title, text: n.text, seconds: n.seconds ?? 3 });
    shell.sound('find');
  };
  // a note that comes as a game ends would lie over the points on its result card: it waits until the card is gone
  const later: { title: string; text: string; seconds?: number }[] = [];
  game.events.on('note', (n) => queueMicrotask(() => (game.mini?.phase === 'result' ? void later.push(n) : tell(n))));
  game.events.on('minigame', (r) => {
    if (!r) later.splice(0).forEach(tell);
    else if (r.phase === 'play') later.length = 0;
  });
  game.events.on('frame', () => {
    if (hintGone) return;
    const moved = game.player.position.distanceTo(startAt);
    // wait for the start screen to close and the player to settle before watching for movement
    if (!hintArmed) {
      if (game.mode === 'explore' && moved < 0.05) hintArmed = true;
      return;
    }
    if (moved > 2.5) {
      hintGone = true;
      hint.classList.add('is-gone');
      window.setTimeout(() => (hint.hidden = true), 700);
    }
  });
}
