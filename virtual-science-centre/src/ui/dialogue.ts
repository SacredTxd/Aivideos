// The dialogue box: who is speaking, their line typed out, and a button to move on.
// Enter, Space or E moves on too; Esc leaves the chat (handled by the shell).
import type { DialogueState } from '../app/game';
import { fill, h, icon } from './dom';
import './dialogue.css';
import { ICON } from './icons';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

/** characters typed per second */
const SPEED = 55;

export function mount(shell: UiShell, { game }: UiDeps): void {
  const name = h('strong', { class: 'dlg-name vsc-display' });
  const role = h('span', { class: 'dlg-role' });
  const text = h('p', { class: 'dlg-text', attrs: { 'data-test': 'dialogue-text' } });
  // the whole line sits here for screen readers while the visible copy types out
  const spoken = h('p', { class: 'dlg-spoken', attrs: { 'aria-live': 'polite' } });
  const dots = h('span', { class: 'dlg-dots', attrs: { 'aria-hidden': 'true' } });
  const nextLabel = h('span');
  // the box itself also moves on when clicked, so the button must not count twice
  const onNext = (e: MouseEvent) => {
    e.stopPropagation();
    advance();
  };
  const next = h('button', { class: 'vsc-btn is-primary dlg-next', attrs: { type: 'button', 'data-test': 'dialogue-next' }, on: { click: onNext } }, nextLabel, icon(ICON.next, 18));
  const box = h(
    'section',
    { class: 'dlg', attrs: { hidden: true, tabindex: -1, role: 'group', 'aria-label': 'Conversation', 'data-test': 'dialogue' }, on: { click: () => advance() } },
    h('header', { class: 'dlg-plate' }, name, role),
    h('div', { class: 'dlg-body' }, text, spoken),
    h('footer', { class: 'dlg-foot' }, dots, h('span', { class: 'dlg-keys' }, h('span', { class: 'vsc-kbd', text: 'Enter' })), next),
  );
  shell.stage.append(box);

  let state: DialogueState | null = null;
  let line = '';
  let shown = 0;
  let timer = 0;
  let openedAt = 0;

  const typing = () => shown < line.length;

  function finishLine(): void {
    window.clearInterval(timer);
    timer = 0;
    shown = line.length;
    text.textContent = line;
    box.classList.remove('is-typing');
  }

  function startLine(d: DialogueState): void {
    window.clearInterval(timer);
    line = d.lines[d.index];
    spoken.textContent = line;
    const last = d.index + 1 >= d.lines.length;
    nextLabel.textContent = last ? 'Close' : 'Next';
    next.dataset.last = String(last);
    fill(dots, ...d.lines.map((_, i) => h('i', { class: i === d.index ? 'is-on' : i < d.index ? 'is-done' : '' })));
    dots.hidden = d.lines.length < 2;
    if (game.reducedMotion) {
      finishLine();
      return;
    }
    shown = 0;
    text.textContent = '';
    box.classList.add('is-typing');
    let t0 = performance.now();
    timer = window.setInterval(() => {
      const now = performance.now();
      shown = Math.min(line.length, shown + Math.max(1, Math.round(((now - t0) / 1000) * SPEED)));
      t0 = now;
      text.textContent = line.slice(0, shown);
      if (!typing()) finishLine();
    }, 30);
    shell.sound('talk');
  }

  /** First press shows the whole line; the next one moves on. */
  function advance(): void {
    if (!state) return;
    if (typing()) finishLine();
    else game.advanceDialogue();
  }

  function onKey(e: KeyboardEvent): void {
    if (!state || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'KeyE' && e.code !== 'NumpadEnter') return;
    // the key press that started the chat must not also skip its first line
    if (performance.now() - openedAt < 180) return;
    // a focused button handles Enter and Space itself
    if (e.code !== 'KeyE' && document.activeElement instanceof HTMLButtonElement) return;
    e.preventDefault();
    advance();
  }

  game.events.on('dialogue', (d) => {
    const was = state;
    state = d;
    if (!d) {
      window.clearInterval(timer);
      timer = 0;
      box.hidden = true;
      removeEventListener('keydown', onKey);
      return;
    }
    if (!was) {
      openedAt = performance.now();
      name.textContent = d.name;
      role.textContent = d.role;
      box.hidden = false;
      box.focus({ preventScroll: true });
      addEventListener('keydown', onKey);
    }
    startLine(d);
  });
}
