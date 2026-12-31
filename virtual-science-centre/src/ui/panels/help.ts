// How to play: the controls for keyboard and mouse and for touch, and how a station works.
import { h, isTouch } from '../dom';
import type { Panel } from '../shell';
import './panels.css';
import { ICON, button, heading } from './parts';

const KEYBOARD: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Walk'],
  [['Shift'], 'Hold to run'],
  [['Space'], 'Jump'],
  [['Drag'], 'Look around with the mouse, all the way round and up at the sky'],
  [['←', '→', '↑', '↓'], 'Look around with the arrow keys: turn the view, and tilt it up or down'],
  [['Q', 'R'], 'Turn the view left or right'],
  [['Scroll'], 'Move the camera closer or further away'],
  [['Click'], 'Click the ground to walk there'],
  [['E'], 'Talk, start a station or look at something'],
  [['Tab'], 'Passport'],
  [['M'], 'Map'],
  [['L'], 'Fold the quest list away, or open it'],
  [['Esc'], 'Menu, or leave a chat or a station'],
];

const TOUCH: [string, string][] = [
  ['Left thumb', 'Drag on the lower left of the screen to run. Push further to sprint, or drag only a little to walk.'],
  ['Drag', 'Drag anywhere else to look around, all the way round and up at the sky.'],
  ['Pinch', 'Move the camera closer or further away.'],
  ['Tap', 'Tap the ground to go there. The student sprints if it is far.'],
  ['Buttons', 'Use the buttons on the screen to jump (also while you run), talk, start a station and open your passport, the map and the menu. Tap the word “Quests” to fold the quest list away or open it.'],
];

const STATION: [string, string][] = [
  ['Step into a glowing ring', 'Each ring on the ground is a station, or a stand with a game. A blue ring is new. A green ring with a tick is one you have done.'],
  ['Try it', 'A question appears. Work on the real thing in front of you until you find the answer. To look closer, pinch, turn the mouse wheel or press “Look closer”, then drag to look about.'],
  ['Come back after dark', 'The clock at the top of the screen runs while you walk about. The stations at the camp and the campfire on the beach open only at night, from 7 pm. Be in bed at the hotel before midnight.'],
  ['Read why', 'A short explanation shows the science behind what you saw.'],
  ['Answer the checks', 'One or two questions, like the ones in an exam. You can try again if you get one wrong.'],
  ['Earn a stamp', 'Your passport gets a stamp and you earn XP, with a bonus for each check you get right first time.'],
];

export function helpPanel(): Panel {
  return {
    title: 'How to play',
    wide: true,
    render(body, shell) {
      const keys = h(
        'section',
        { class: 'vsc-help-col' },
        heading('Keyboard and mouse'),
        h('dl', { class: 'vsc-help-keys' }, ...KEYBOARD.flatMap(([caps, text]) => [h('dt', {}, ...caps.map((c) => h('span', { class: 'vsc-kbd', text: c }))), h('dd', { text })])),
      );
      const touch = h('section', { class: 'vsc-help-col' }, heading('Touch'), h('dl', { class: 'vsc-help-keys is-touch' }, ...TOUCH.flatMap(([name, text]) => [h('dt', {}, h('span', { class: 'vsc-chip', text: name })), h('dd', { text })])));
      const station = h(
        'section',
        { class: 'vsc-help-station' },
        heading('How a station works'),
        h('ol', { class: 'vsc-help-steps' }, ...STATION.map(([title, text], i) => h('li', {}, h('span', { class: 'vsc-help-n vsc-num', text: String(i + 1) }), h('div', {}, h('strong', { text: title }), h('p', { text }))))),
      );
      // the controls for the device in hand come first; with only fingers to hand, the keyboard list folds away
      const fingers = isTouch();
      const fingersOnly = fingers && !matchMedia('(any-pointer: fine)').matches;
      const folded = fingersOnly ? h('details', { class: 'vsc-help-fold', attrs: { 'data-test': 'help-keys' } }, h('summary', { text: 'Using a keyboard and mouse?' }), keys) : keys;
      body.append(
        h('div', { class: 'vsc-help' }, h('div', { class: `vsc-help-controls${fingersOnly ? ' is-single' : ''}` }, ...(fingers ? [touch, folded] : [keys, touch])), station),
        h('div', { class: 'vsc-panel-foot' }, button('Back to exploring', { kind: 'primary', icon: ICON.play, test: 'help-done', on: () => shell.close() })),
      );
    },
  };
}
