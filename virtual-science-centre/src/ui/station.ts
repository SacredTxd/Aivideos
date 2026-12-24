// The station interface, one view for each phase of a run:
// question (the why question over the scene) -> try (live figures and controls while the student works in the world)
// -> explain (a side panel with the explanation and diagram) -> check (one question at a time) -> stamp.
import type { StationRun } from '../app/game';
import type { Reward } from '../game/rules';
import type { SimControl, SimLabel } from '../stations/sims/types';
import { optionOrder } from '../stations/order';
import type { Check, Station } from '../stations/types';
import { spread, type Place } from './declutter';
import { fill, h, icon } from './dom';
import { ICON } from './icons';
import { partOf, tintOf } from './places';
import type { UiShell } from './shell';
import './station.css';
import type { UiDeps } from './types';

const DIAGRAMS = import.meta.glob('../stations/diagrams/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const diagram = (file?: string): string | null => (file ? (Object.entries(DIAGRAMS).find(([path]) => path.endsWith('/' + file))?.[1] ?? null) : null);

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** width over height of the picture that every exhibit fits in */
const WIDE = 1.55;

/** The stamp's ink drawing: a double ring with the centre's name round the edge and a tick in the middle. */
/** Keep each number on the same line as its unit, so a line never ends "300" with "N m" carried over. Only spaces change. */
const units = (text: string): string => text.replace(/(\d) (?=\p{L})/gu, '$1\u00a0').replace(/\bN m\b/g, 'N\u00a0m');

function stampArt(station: Station): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'st-ink-art');
  svg.setAttribute('aria-hidden', 'true');
  const subject = station.syllabus[0]?.subject.toUpperCase() ?? 'SCIENCE';
  svg.innerHTML = `
    <defs>
      <path id="st-arc-top" d="M 30 100 A 70 70 0 0 1 170 100"/>
      <path id="st-arc-bottom" d="M 22 100 A 78 78 0 0 0 178 100"/>
    </defs>
    <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="5"/>
    <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="52" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="2 5"/>
    <text font-size="17" font-weight="800" letter-spacing="3" fill="currentColor" text-anchor="middle"><textPath href="#st-arc-top" startOffset="50%">SCIENCE CENTRE</textPath></text>
    <text font-size="14" font-weight="700" letter-spacing="4" fill="currentColor" text-anchor="middle"><textPath href="#st-arc-bottom" startOffset="50%">${subject} · STATION</textPath></text>
    <path d="M72 102l20 20 38-44" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg;
}

export function mount(shell: UiShell, { game }: UiDeps): void {
  /* ---------------- the fixed pieces ---------------- */
  const eyebrow = h('span', { class: 'st-eyebrow' });
  const question = h('h2', { class: 'st-question vsc-display', attrs: { 'data-test': 'station-question' } });
  const caption = h('header', { class: 'st-cap' }, eyebrow, question);
  const leave = h('button', { class: 'st-leave vsc-glass', attrs: { type: 'button', 'data-test': 'station-leave', title: 'Leave the station (Esc)' }, on: { click: () => game.leaveStation() } }, icon(ICON.leave, 20), h('span', { text: 'Leave' }));
  const tags = h('div', { class: 'st-tags', attrs: { 'aria-hidden': 'true' } });
  const dock = h('div', { class: 'st-dock vsc-card', attrs: { tabindex: -1 } });
  const side = h('aside', { class: 'st-side vsc-card', attrs: { tabindex: -1 } });
  const stamp = h('div', { class: 'st-stamp' });
  const root = h('section', { class: 'st', attrs: { hidden: true, 'aria-label': 'Station', 'data-test': 'station' } }, tags, caption, leave, dock, side, stamp);
  shell.stage.append(root);

  root.addEventListener('keydown', (e) => {
    // Esc while typing an answer (the game's own key handling stands aside for text fields)
    if (e.key === 'Escape' && e.target instanceof HTMLInputElement) game.leaveStation();
  });

  /* ---------------- state for the run on screen ---------------- */
  let runId = '';
  let key = '';
  let wasSolved = false;
  /** wrong options already tried, for each check */
  let tried: Set<number>[] = [];
  let lastNote: { index: number; text: string } | null = null;
  let tagEls = new Map<string, { el: HTMLElement; text: HTMLElement; sub: HTMLElement; x: number; y: number; w: number; h: number }>();
  // pieces of the try view that change while the student works
  let tiles: { value: HTMLElement; label: HTMLElement; box: HTMLElement; text: string; name: string; tone: string }[] = [];
  let controls: { button: HTMLButtonElement; id: string; label: string }[] = [];
  let hint: HTMLElement | null = null;
  let hintText = '';
  let go: HTMLButtonElement | null = null;
  let ctls: HTMLElement | null = null;
  /** holds what a station shows of its own above the buttons (StationSim.panel) */
  let own: HTMLElement | null = null;
  const at = { x: 0, y: 0 };
  /** where the figures and buttons begin when they stand beside the exhibit (a phone on its side), 0 when they lie below it */
  let beside = 0;
  /** the width the tags over the exhibit have: a longer one goes on to a second line */
  let room = 0;

  const button = (label: string, test: string, fn: () => void, cls = 'vsc-btn', path?: string, before = false) =>
    h('button', { class: cls, attrs: { type: 'button', 'data-test': test }, on: { click: fn } }, before && path ? icon(path, 18) : null, h('span', { text: label }), !before && path ? icon(path, 18) : null);

  /** Slide the 3D view so the experiment stays in the part of the screen the panels leave free. */
  function frameScene(): void {
    const W = root.clientWidth;
    const H = root.clientHeight;
    let dx = 0;
    let dy = 0;
    let zoom = 1;
    beside = 0;
    const phase = root.dataset.phase;
    if (phase === 'explain' || phase === 'check') {
      const r = side.getBoundingClientRect();
      if (r.width < W * 0.7) dx = (W - r.left) / 2;
      else dy = (H - r.top) / 2;
    } else if (phase === 'question' || phase === 'try') {
      const r = dock.getBoundingClientRect();
      beside = (r.left + r.right) / 2 > W * 0.6 ? r.left - root.getBoundingClientRect().left : 0;
      if (beside) {
        dx = (W - beside) / 2;
        // the exhibit's view was made for a wide picture: step back until its sides fit beside the panel
        zoom = Math.min(1, beside / H / WIDE);
      } else dy = (H - r.top) / 2;
    }
    game.setViewShift(dx, Math.min(dy, H * 0.3), zoom);
  }

  /* ---------------- question ---------------- */
  function drawQuestion(run: StationRun): void {
    fill(
      dock,
      h('div', { class: 'st-try' }, h('span', { class: 'vsc-eyebrow', text: 'Try it' }), h('p', { class: 'st-tryit', text: units(run.station.tryIt) })),
      h('div', { class: 'st-actions' }, button('Start', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next)),
    );
    dock.querySelector<HTMLElement>('.st-go')?.focus({ preventScroll: true });
  }

  /* ---------------- try ---------------- */
  function drawTry(run: StationRun): void {
    const sim = run.sim;
    if (!sim) return;
    tiles = sim.readout().map((r) => {
      const value = h('strong', { class: 'st-tile-value vsc-num', text: units(r.value) });
      const label = h('span', { class: 'st-tile-label', text: r.label });
      const box = h('div', { class: r.label === 'Your task' ? 'st-tile is-task' : 'st-tile' }, label, value);
      return { value, label, box, text: r.value, name: r.label, tone: '' };
    });
    ctls = h('div', { class: 'st-ctls' });
    drawControls(sim.controls());
    own = h('div', { class: 'st-own' });
    fill(own, sim.panel);
    hintText = sim.hint();
    hint = h('p', { class: 'st-hint', attrs: { 'aria-live': 'polite', 'data-test': 'station-hint' }, text: hintText });
    go = button('Continue', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next);
    go.disabled = true;
    fill(
      dock,
      h('div', { class: 'st-tiles', attrs: { 'aria-live': 'polite', 'data-test': 'station-readout' } }, ...tiles.map((t) => t.box)),
      own,
      h('div', { class: 'st-actions' }, ctls, hint, h('div', { class: 'st-last' }, go)),
    );
    wasSolved = false;
    dock.focus({ preventScroll: true });
  }

  function drawControls(list: SimControl[]): void {
    controls = list.map((c, i) => {
      const arrow = c.icon ?? (c.main ? 'none' : i === 0 ? 'left' : 'right');
      const b = button(c.label, `sim-${c.id}`, () => {}, c.main ? 'vsc-btn is-primary st-ctl is-main' : 'vsc-btn st-ctl', arrow === 'none' ? undefined : ICON[arrow], arrow === 'left');
      hold(b, c.id);
      return { button: b, id: c.id, label: c.label };
    });
    if (ctls) fill(ctls, ...controls.map((c) => c.button));
  }

  /** A control steps once on a click and keeps stepping while it is held down. */
  function hold(b: HTMLButtonElement, id: string): void {
    let wait = 0;
    let repeat = 0;
    const step = () => game.run?.sim?.controls().find((c) => c.id === id && !c.disabled)?.run();
    const stop = () => {
      window.clearTimeout(wait);
      window.clearInterval(repeat);
    };
    b.addEventListener('click', step);
    b.addEventListener('pointerdown', () => {
      stop();
      wait = window.setTimeout(() => (repeat = window.setInterval(step, 140)), 420);
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur'] as const) b.addEventListener(ev, stop);
  }

  /** Runs every frame while the student works: only touches the page where something changed. */
  function patchTry(run: StationRun): void {
    const sim = run.sim;
    if (!sim) return;
    sim.readout().forEach((r, i) => {
      const t = tiles[i];
      if (!t) return;
      if (t.text !== r.value) {
        t.text = r.value;
        t.value.textContent = units(r.value);
      }
      if (t.name !== r.label) {
        t.name = r.label;
        t.label.textContent = r.label;
      }
      const tone = r.tone ?? '';
      if (t.tone !== tone) {
        t.tone = tone;
        t.box.classList.toggle('is-ok', tone === 'ok');
      }
    });
    const now = sim.controls();
    const mine = sim.panel ?? null;
    // an experiment with a piece of its own may change what there is to do, as when the student sits down on the seesaw
    if ('panel' in sim && ((own?.firstElementChild ?? null) !== mine || now.map((c) => c.id).join() !== controls.map((c) => c.id).join())) {
      const had = dock.contains(document.activeElement);
      drawControls(now);
      if (own) fill(own, mine);
      if (had) dock.focus({ preventScroll: true });
      frameScene();
    }
    for (const c of controls) {
      const live = now.find((n) => n.id === c.id);
      const off = !live || !!live.disabled;
      if (c.button.disabled !== off) c.button.disabled = off;
      // a control may change what it says as the experiment moves on, e.g. "Let go" after "Pull back"
      if (live && live.label !== c.label) {
        c.label = live.label;
        const text = c.button.querySelector('span');
        if (text) text.textContent = live.label;
      }
    }
    // the help line follows the student's progress
    const help = sim.hint();
    if (hint && help !== hintText) {
      hintText = help;
      hint.textContent = help;
    }
    const solved = sim.solved;
    if (go && go.disabled === solved) go.disabled = !solved;
    if (solved !== wasSolved) {
      wasSolved = solved;
      dock.classList.toggle('is-solved', solved);
      if (solved) shell.sound('right');
    }
    placeTags(sim.labels?.() ?? []);
  }

  function placeTags(list: SimLabel[]): void {
    const seen = new Set<string>();
    // where the question sits, so a tag that would slide under it stops just below it instead
    const frame = list.length ? root.getBoundingClientRect() : null;
    const cap = frame ? caption.getBoundingClientRect() : null;
    const wide = Math.round(beside || (frame?.width ?? 0));
    if (frame && wide !== room) {
      room = wide;
      tags.style.setProperty('--room', `${room}px`);
      for (const t of tagEls.values()) t.w = 0;
    }
    const shown: Place[] = [];
    for (const l of list) {
      seen.add(l.id);
      let t = tagEls.get(l.id);
      if (!t) {
        const text = h('strong');
        const sub = h('span');
        const el = h('div', { class: `st-tag is-${l.id}` }, text, sub);
        tags.append(el);
        tagEls.set(l.id, (t = { el, text, sub, x: 0, y: 0, w: 0, h: 0 }));
      }
      if (t.text.textContent !== l.text || t.sub.textContent !== (l.sub ?? '')) {
        t.text.textContent = l.text;
        t.sub.textContent = l.sub ?? '';
        t.w = 0;
      }
      const ok = game.toScreen(l.position, at);
      t.el.hidden = !ok;
      if (!ok) continue;
      if (!t.w) {
        t.w = t.el.offsetWidth;
        t.h = t.el.offsetHeight;
      }
      let y = at.y - 10;
      if (frame && cap && cap.width) {
        const floor = cap.bottom - frame.top + 4;
        const under = at.x + t.w / 2 > cap.left - frame.left && at.x - t.w / 2 < cap.right - frame.left;
        if (under && y - t.h < floor) y = floor + t.h;
      }
      t.x = at.x;
      t.y = y;
      shown.push(t);
    }
    if (frame) spread(shown, room);
    for (const t of tagEls.values()) if (!t.el.hidden) t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) translate(-50%, -100%)`;
    for (const [id, t] of tagEls)
      if (!seen.has(id)) {
        t.el.remove();
        tagEls.delete(id);
      }
  }

  /* ---------------- explain ---------------- */
  function drawExplain(run: StationRun): void {
    const s = run.station;
    const art = diagram(s.diagram);
    const figure = art ? h('figure', { class: 'st-figure' }) : null;
    if (figure && art) figure.innerHTML = art; // our own drawing, bundled with the app
    const syl = s.syllabus.map((x) => `${x.subject}${x.code ? ` ${x.code}, topic ${x.topic}` : ''}${x.note ? `: ${x.note}` : ''}`).join('; ');
    fill(
      side,
      h(
        'div',
        { class: 'st-scroll' },
        h('span', { class: 'vsc-eyebrow', text: 'Why it works' }),
        h('h3', { class: 'st-side-title vsc-display', text: s.title }),
        h('ol', { class: 'st-explain', attrs: { 'data-test': 'station-explain' } }, ...s.explain.map((p) => h('li', { text: units(p) }))),
        figure,
        h('p', { class: 'st-syllabus vsc-muted', text: `Syllabus: ${syl}` }),
      ),
      h('footer', { class: 'st-foot' }, button(run.right.every(Boolean) ? 'Back to the questions' : 'Check your understanding', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next)),
    );
    side.setAttribute('aria-label', 'Explanation');
    side.focus({ preventScroll: true });
  }

  /* ---------------- check ---------------- */
  function drawCheck(run: StationRun): void {
    const i = run.checkIndex;
    const check = run.station.checks[i];
    const total = run.station.checks.length;
    const lastOne = i + 1 >= total;
    const note = h('div', { class: 'st-note', attrs: { role: 'status', 'data-test': 'station-feedback' } });
    const next = button(lastOne ? 'Get your stamp' : 'Next question', 'station-check-next', () => game.checkNext(), 'vsc-btn is-primary st-go', ICON.next);
    const again = button('Read the explanation again', 'station-back', () => game.stationBack(), 'vsc-btn is-quiet is-small', ICON.back, true);

    // on a short screen the feedback can land below the fold: bring it into view inside the panel
    const reveal = () => {
      const box = note.parentElement;
      if (!box) return;
      const over = note.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 12;
      if (over > 0) box.scrollTop += over;
    };
    const showRight = () => {
      note.className = 'st-note is-ok';
      fill(note, h('strong', {}, icon(ICON.tick, 18), 'Correct'), h('p', { text: units(check.feedback) }));
      next.disabled = false;
      again.hidden = true;
      reveal();
    };
    const showWrong = (attempts: number) => {
      note.className = 'st-note is-warn';
      const text = attempts > 1 ? 'Not yet. The explanation has what you need.' : 'Not quite. Have another go.';
      fill(note, h('strong', { text }));
      lastNote = { index: i, text };
      // restart the nudge animation
      note.style.animation = 'none';
      void note.offsetWidth;
      note.style.animation = '';
      reveal();
    };
    const mark = (given: number | string): boolean | null => {
      const res = game.answerCheck(given);
      if (!res) return null;
      shell.sound(res.correct ? 'right' : 'wrong');
      if (res.correct) showRight();
      else showWrong(game.run?.attempts[i] ?? 1);
      return res.correct;
    };

    const body = check.kind === 'mcq' ? mcq(check, i, run, mark) : numeric(check, run, mark);
    next.disabled = !run.right[i];
    fill(
      side,
      h(
        'div',
        { class: 'st-scroll' },
        h('div', { class: 'st-check-head' }, h('span', { class: 'vsc-eyebrow', text: total > 1 ? `Check ${i + 1} of ${total}` : 'Check' }), h('span', { class: 'st-pips' }, ...run.station.checks.map((_, k) => h('i', { class: run.right[k] ? 'is-done' : k === i ? 'is-on' : '' })))),
        h('h3', { class: 'st-prompt', attrs: { 'data-test': 'station-check-prompt' }, text: units(check.prompt) }),
        body.el,
        note,
      ),
      h('footer', { class: 'st-foot' }, again, next),
    );
    side.setAttribute('aria-label', `Check ${i + 1} of ${total}`);
    if (run.right[i]) {
      showRight();
      next.focus({ preventScroll: true });
    } else {
      if (lastNote?.index === i) {
        note.className = 'st-note is-warn';
        fill(note, h('strong', { text: lastNote.text }));
      }
      body.focus();
    }
  }

  function mcq(check: Extract<Check, { kind: 'mcq' }>, index: number, run: StationRun, mark: (given: number) => boolean | null): { el: HTMLElement; focus(): void } {
    const done = run.right[index];
    // the options are shown in a fixed shuffled order (see stations/order.ts); each keeps its own number k
    const buttons = optionOrder(run.station.id, index, check.options.length).map((k, shown) => {
      const text = check.options[k];
      const b = h('button', { class: 'st-option', attrs: { type: 'button', 'data-test': `opt-${k}` } }, h('b', { text: LETTERS[shown] }), h('span', { text: units(text) }));
      if (done) {
        b.disabled = true;
        if (k === check.answer) b.classList.add('is-right');
      } else if (tried[index].has(k)) {
        b.disabled = true;
        b.classList.add('is-wrong');
      }
      b.addEventListener('click', () => {
        const ok = mark(k);
        if (ok === null) return;
        if (ok) {
          b.classList.add('is-right');
          for (const o of buttons) o.disabled = true;
          side.querySelector<HTMLElement>('.st-go')?.focus({ preventScroll: true });
        } else {
          tried[index].add(k);
          b.classList.add('is-wrong');
          b.disabled = true;
          buttons.find((o) => !o.disabled)?.focus({ preventScroll: true });
        }
      });
      return b;
    });
    return { el: h('div', { class: 'st-options', attrs: { role: 'group', 'aria-label': 'Answers' } }, ...buttons), focus: () => side.focus({ preventScroll: true }) };
  }

  function numeric(check: Extract<Check, { kind: 'number' }>, run: StationRun, mark: (given: string) => boolean | null): { el: HTMLElement; focus(): void } {
    const done = run.right[run.checkIndex];
    const input = h('input', { class: 'vsc-input st-answer', attrs: { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': check.unit ? `Your answer in ${check.unit}` : 'Your answer', 'data-test': 'answer', enterkeyhint: 'done' } });
    const submit = button('Check', 'mark', () => send(), 'vsc-btn');
    const warn = h('p', { class: 'st-answer-warn vsc-muted', attrs: { hidden: true }, text: 'Type your answer as a number.' });
    if (done) {
      input.value = String(check.answer);
      input.disabled = submit.disabled = true;
    }
    function send(): void {
      const v = input.value.trim().replace(',', '.');
      if (!v || !Number.isFinite(Number(v))) {
        warn.hidden = false;
        input.focus();
        return;
      }
      warn.hidden = true;
      const ok = mark(input.value);
      if (ok) {
        input.disabled = submit.disabled = true;
        side.querySelector<HTMLElement>('.st-go')?.focus({ preventScroll: true });
      } else if (ok === false) {
        input.focus();
        input.select();
      }
    }
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        send();
      }
    });
    return { el: h('div', { class: 'st-number' }, h('div', { class: 'st-number-row' }, input, h('span', { class: 'st-unit', text: check.unit }), submit), warn), focus: () => input.focus({ preventScroll: true }) };
  }

  /* ---------------- stamp ---------------- */
  function gains(rewards: Reward[]): HTMLElement[] {
    const out: HTMLElement[] = [];
    for (const r of rewards) {
      if (r.kind === 'xp') out.push(h('li', { class: 'is-xp' }, h('b', { class: 'vsc-num', text: `+${r.amount} XP` }), h('span', { text: r.reason })));
      else if (r.kind === 'badge') out.push(h('li', { class: 'is-badge' }, h('b', { text: 'Badge' }), h('span', { text: `${r.badge.title}: ${r.badge.text}` })));
      else if (r.kind === 'level') out.push(h('li', { class: 'is-level' }, h('b', { text: 'New level' }), h('span', { text: r.title })));
      else if (r.kind === 'quest-step') out.push(h('li', { class: 'is-quest' }, h('b', { text: 'Quest' }), h('span', { text: r.text })));
      else if (r.kind === 'quest-done') out.push(h('li', { class: 'is-quest' }, h('b', { text: 'Quest complete' }), h('span', { text: r.quest.title })));
    }
    return out;
  }

  function drawStamp(run: StationRun): void {
    const list = gains(run.rewards);
    const done = button('Keep exploring', 'station-next', () => game.stationNext(), 'vsc-btn is-primary st-go', ICON.next);
    fill(
      stamp,
      h(
        'div',
        { class: 'st-stamp-card vsc-card', attrs: { role: 'group', 'aria-label': 'Station complete', 'data-test': 'station-stamp' } },
        // the ink is the colour of the part of the museum, as the stamp is in the passport
        tintOf(h('div', { class: `st-ink${run.repeat ? ' is-repeat' : ''}` }, stampArt(run.station)), partOf(run.station.hall)),
        h('h3', { class: 'vsc-display', text: run.repeat ? 'Station done again' : 'Stamp added to your passport' }),
        h('p', { class: 'vsc-muted', text: run.repeat ? 'Your stamp for this station is already in your passport.' : run.station.title }),
        list.length ? h('ul', { class: 'st-gains', attrs: { 'data-test': 'station-gains' } }, ...list) : null,
        done,
      ),
    );
    shell.sound('stamp');
    done.focus({ preventScroll: true });
  }

  /* ---------------- following the run ---------------- */
  function close(): void {
    root.hidden = true;
    runId = key = '';
    fill(dock);
    fill(side);
    fill(stamp);
    fill(tags);
    tagEls = new Map();
    tiles = [];
    controls = [];
    ctls = own = go = null;
    lastNote = null;
    dock.classList.remove('is-solved');
    game.setViewShift(0, 0);
  }

  game.events.on('station', (run) => {
    if (!run) {
      if (!root.hidden) close();
      return;
    }
    if (run.station.id !== runId) {
      runId = run.station.id;
      key = '';
      tried = run.station.checks.map(() => new Set<number>());
      lastNote = null;
      const s = run.station;
      // which part of the museum, the station's number there (as in the passport and on the map) and its subject
      fill(eyebrow, `${partOf(s.hall).name} · Station ${s.number}`, h('span', { class: 'st-eyebrow-extra', text: ` · ${s.syllabus[0]?.subject ?? 'Science'}` }));
      question.textContent = s.title;
      root.hidden = false;
    }
    const k = `${run.phase}:${run.checkIndex}`;
    if (k !== key) {
      key = k;
      root.dataset.phase = run.phase;
      // only the current phase's pieces stay on the page
      if (run.phase !== 'try') {
        placeTags([]);
        dock.classList.remove('is-solved');
        tiles = [];
        controls = [];
        ctls = own = go = null;
      }
      if (run.phase !== 'question' && run.phase !== 'try') fill(dock);
      if (run.phase !== 'explain' && run.phase !== 'check') fill(side);
      if (run.phase !== 'stamp') fill(stamp);
      if (run.phase === 'question') drawQuestion(run);
      else if (run.phase === 'try') drawTry(run);
      else if (run.phase === 'explain') drawExplain(run);
      else if (run.phase === 'check') drawCheck(run);
      else drawStamp(run);
      frameScene();
    }
    if (run.phase === 'try') patchTry(run);
  });
  // the tags follow the picture as drawn: placed again after every frame, so they keep up while the view slides
  game.events.on('frame', () => {
    const run = game.run;
    if (!root.hidden && run?.phase === 'try' && run.sim) placeTags(run.sim.labels?.() ?? []);
  });
  // turning the device or opening a keyboard changes the room the panels leave: frame the experiment again
  const reframe = (): void => {
    if (!root.hidden) frameScene();
  };
  addEventListener('resize', reframe);
  if (typeof ResizeObserver === 'function') new ResizeObserver(reframe).observe(root);
}
