// The time of day in the interface: the clock beside the menu buttons, its panel, and the dark that falls over the
// screen when the student goes to bed.
import { BEDTIME, EVENING, clockText } from '../game/clock';
import { h, icon, fill } from './dom';
import { ICON } from './icons';
import './night.css';
import type { UiShell } from './shell';
import type { UiDeps } from './types';

export function mount(shell: UiShell, { game }: UiDeps): void {
  const c = game.clock;

  /* ---- the clock ---- */
  const face = h('span', { class: 'hud-clock-face' });
  const time = h('span', { class: 'vsc-num' });
  const chip = h('button', { class: 'hud-clock vsc-glass', attrs: { type: 'button', title: 'The time in the centre', 'data-test': 'hud-clock' }, on: { click: () => shell.toggle('clock') } }, face, time);
  shell.hud.querySelector('.hud-top')?.prepend(chip);
  let wasNight: boolean | null = null;
  const tell = (): void => {
    const now = clockText(Math.floor(c.minutes / 5) * 5);
    if (time.textContent !== now) {
      time.textContent = now;
      chip.setAttribute('aria-label', `The time is ${now}. Open the clock.`);
    }
    if (c.night !== wasNight) {
      wasNight = c.night;
      fill(face, icon(c.night ? ICON.moon : ICON.sun, 18));
      chip.classList.toggle('is-night', c.night);
    }
  };
  tell();
  game.events.on('clock', tell);

  /* ---- its panel ---- */
  shell.register('clock', {
    title: 'The time in the centre',
    render(body) {
      const line = (at: string, text: string, now: boolean) => h('li', { class: now ? 'is-now' : '' }, h('b', { class: 'vsc-num', text: at }), h('span', { text }));
      const m = c.minutes;
      body.append(
        h(
          'div',
          { class: 'vsc-clock' },
          h('p', { class: 'vsc-clock-now', attrs: { 'data-test': 'clock-now' } }, icon(c.night ? ICON.moon : ICON.sun, 30), h('strong', { class: 'vsc-display vsc-num', text: clockText(m) }), h('span', { class: 'vsc-muted', text: `Day ${c.day}` })),
          h(
            'ul',
            { class: 'vsc-clock-day' },
            line('Day', 'Every hall is open, all day and all night.', m < EVENING),
            line('7 pm', 'It gets dark. The night stations at the camp and the campfire on the beach open.', m >= EVENING && m < BEDTIME),
            line('8 pm', 'The beds at the hotel are ready.', m >= BEDTIME),
            line('12 am', 'Be in bed by now, or you will fall asleep where you stand.', false),
          ),
          h('p', { class: 'vsc-muted', text: 'The clock runs only while you walk about. It waits while you are at a station or in a game.' }),
          !c.night &&
            h('button', {
              class: 'vsc-btn is-primary',
              text: 'Let the afternoon pass',
              attrs: { type: 'button', 'data-test': 'clock-evening' },
              on: {
                click: () => {
                  game.waitForEvening();
                  shell.close();
                },
              },
            }),
        ),
      );
    },
  });

  /* ---- the dark ---- */
  const title = h('strong', { class: 'vsc-display' });
  const text = h('span');
  const dark = h('div', { class: 'vsc-dark', attrs: { 'aria-hidden': 'true', role: 'status', 'data-test': 'dark' } }, title, text);
  shell.hud.parentElement?.append(dark);
  game.events.on('dark', (d) => {
    if (d) {
      if (shell.current) shell.close();
      title.textContent = d.title;
      text.textContent = d.text;
    }
    dark.classList.toggle('is-on', !!d);
    dark.setAttribute('aria-hidden', String(!d));
  });
}
