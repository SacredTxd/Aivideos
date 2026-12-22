// Settings: graphics, looking around, text size, motion, sound, and a reset behind a confirm step.
import { isQualityName } from '../../core/quality';
import type { QualityName } from '../../core/types';
import type { Settings } from '../../progress/store';
import { fill, h } from '../dom';
import type { UiShell } from '../shell';
import { play } from '../sound';
import type { UiDeps } from '../types';
import './panels.css';
import { button, heading, segmented, toggle } from './parts';

const QUALITY_LABEL: Record<QualityName, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export function register(shell: UiShell, { game, store, account }: UiDeps): void {
  shell.register('settings', {
    title: 'Settings',
    render(body) {
      const s = store.data.settings;
      /** change one setting, save it and tell the game */
      const set = <K extends keyof Settings>(key: K, value: Settings[K]): void => {
        store.data.settings[key] = value;
        store.save();
        game.applySettings();
      };
      let id = 0;
      /** a row: label and help on the left, the control on the right */
      const row = (label: string, help: string | null, control: HTMLElement, forId?: string): HTMLElement =>
        h('div', { class: 'vsc-row' }, h(forId ? 'label' : 'div', { class: 'vsc-row-label', attrs: { for: forId } }, label, help ? h('small', { text: help }) : null), control);
      const slider = (label: string, min: number, max: number, step: number, value: number, show: (v: number) => string, onInput: (v: number) => void, test: string): [HTMLElement, string] => {
        const fieldId = `vsc-set-${++id}`;
        const out = h('output', { class: 'vsc-num', attrs: { for: fieldId }, text: show(value) });
        const input = h('input', {
          attrs: { id: fieldId, type: 'range', min, max, step, value, 'aria-label': label, 'data-test': test },
          on: {
            input: () => {
              out.textContent = show(Number(input.value));
              onInput(Number(input.value));
            },
          },
        });
        return [h('div', { class: 'vsc-slider' }, input, out), fieldId];
      };

      // --- graphics
      const running = h('small', { attrs: { 'data-test': 'set-quality-note' } });
      const note = (): void => {
        running.textContent =
          store.data.settings.quality === 'auto'
            ? `Auto picks a level when the centre starts and steps down if it runs slowly. Running at ${QUALITY_LABEL[game.quality.name].toLowerCase()} now.`
            : 'Lower levels run more smoothly on older laptops and tablets.';
      };
      note();
      const stopQuality = game.events.on('quality', note);
      const quality = segmented<Settings['quality']>(
        'Graphics',
        [
          { value: 'auto', label: 'Auto' },
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
        ],
        s.quality,
        (value) => {
          set('quality', value);
          if (isQualityName(value)) game.setQuality(value);
          note();
        },
        'set-quality',
      );

      // --- looking around
      const [sensitivity, sensitivityId] = slider('Look sensitivity', 0.3, 3, 0.1, s.sensitivity, (v) => `${v.toFixed(1)}×`, (v) => set('sensitivity', v), 'set-sensitivity');

      // --- sound
      const [volume, volumeId] = slider(
        'Volume',
        0,
        100,
        5,
        Math.round(s.volume * 100),
        (v) => `${v}%`,
        (v) => {
          set('volume', v / 100);
          play('click');
        },
        'set-volume',
      );

      // --- reset
      const reset = h('div', { class: 'vsc-reset' });
      const askReset = (): void => {
        fill(
          reset,
          h('p', { class: 'vsc-reset-warn', attrs: { role: 'alert' }, text: 'This clears your stamps, quests, XP and badges on this device. Your character and settings stay. It cannot be undone.' }),
          h(
            'div',
            { class: 'vsc-reset-actions' },
            button('Keep my progress', { small: true, test: 'set-reset-cancel', on: idleReset }),
            button('Yes, reset', {
              small: true,
              class: 'is-danger',
              test: 'set-reset-confirm',
              on: () => {
                store.resetProgress();
                location.reload();
              },
            }),
          ),
        );
        reset.querySelector<HTMLElement>('button')?.focus();
      };
      function idleReset(): void {
        fill(reset, button('Reset progress', { small: true, test: 'set-reset', on: askReset }));
      }
      idleReset();

      body.append(
        h(
          'div',
          { class: 'vsc-set' },
          heading('Graphics'),
          h('div', { class: 'vsc-row is-stacked' }, h('div', { class: 'vsc-row-label' }, 'Quality', running), quality),
          heading('Looking around'),
          row('Look sensitivity', 'How fast the view turns when you drag.', sensitivity, sensitivityId),
          row('Invert look', 'Dragging up looks down.', toggle(s.invertLook, 'Invert look', (v) => set('invertLook', v), 'set-invert')),
          heading('Comfort'),
          row('Large text', 'Bigger words and buttons everywhere.', toggle(s.largeText, 'Large text', (v) => set('largeText', v), 'set-large')),
          h(
            'div',
            { class: 'vsc-row is-stacked' },
            h('div', { class: 'vsc-row-label' }, 'Reduced motion', h('small', { text: 'A calmer camera and fewer moving effects.' })),
            segmented<boolean | null>(
              'Reduced motion',
              [
                { value: null, label: 'Follow device' },
                { value: true, label: 'On' },
                { value: false, label: 'Off' },
              ],
              s.reducedMotion,
              (v) => set('reducedMotion', v),
              'set-motion',
            ),
          ),
          heading('Sound'),
          row('Volume', null, volume, volumeId),
          row('Mute sound', null, toggle(s.muted, 'Mute sound', (v) => set('muted', v), 'set-mute')),
          heading('Progress'),
          // a signed-in player's progress belongs to the class: the service puts back anything cleared here
          account.state.player
            ? h(
                'div',
                { class: 'vsc-row is-stacked', attrs: { 'data-test': 'set-class-progress' } },
                h('div', { class: 'vsc-row-label' }, `Signed in as ${account.state.player.nickname}`, h('small', { text: 'Your progress is kept with your class, so it cannot be cleared here. To start again, ask your teacher to remove your player, then join the class as a new one.' })),
              )
            : h('div', { class: 'vsc-row is-stacked' }, h('div', { class: 'vsc-row-label' }, 'Start again', h('small', { text: 'A guest’s progress is kept on this device only.' })), reset),
        ),
      );
      return stopQuality;
    },
  });
}
