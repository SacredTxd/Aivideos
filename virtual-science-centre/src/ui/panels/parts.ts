// Small building blocks the panels share: icons, buttons, switches, segmented controls and an SVG helper.
import { h, icon } from '../dom';
import { play } from '../sound';

/** Icon paths on a 24 x 24 grid, drawn as outlines. */
export const ICON = {
  play: 'M8 5.5v13l11-6.5z',
  passport: 'M6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3zM12 8a2.6 2.6 0 1 0 0 5.2A2.6 2.6 0 0 0 12 8zM9 17h6',
  map: 'M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2.9-1.2 1.7v.3M12 17h.01',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
  lock: 'M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z',
  shuffle: 'M3 7h3.5c5 0 5.5 10 10.5 10H20M3 17h3.5c1.6 0 2.7-1 3.6-2.4M13.4 9.4C14.3 8 15.4 7 17 7h3M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  leaf: 'M5 19c0-8 5-13 14-14 0 9-5 14-13 14zM5 19c2-4 5-7 9-9',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  speech: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
} as const;

export interface ButtonOptions {
  icon?: string;
  kind?: 'primary' | 'quiet' | 'plain';
  small?: boolean;
  test?: string;
  autofocus?: boolean;
  /** shown at the right of a wide button, e.g. a key name */
  hint?: string;
  /** extra class names */
  class?: string;
  on(): void;
}

export function button(label: string, o: ButtonOptions): HTMLButtonElement {
  const cls = ['vsc-btn', o.kind === 'primary' && 'is-primary', o.kind === 'quiet' && 'is-quiet', o.small && 'is-small', o.class].filter(Boolean).join(' ');
  return h(
    'button',
    {
      class: cls,
      attrs: { type: 'button', 'data-test': o.test, autofocus: o.autofocus },
      on: {
        click: () => {
          play('click');
          o.on();
        },
      },
    },
    o.icon ? icon(o.icon) : null,
    h('span', { text: label }),
    o.hint ? h('span', { class: 'vsc-kbd vsc-btn-hint', text: o.hint }) : null,
  );
}

/** An on/off switch. The label is read out by screen readers; the visible label sits beside it in the row. */
export function toggle(checked: boolean, label: string, onChange: (value: boolean) => void, test?: string): HTMLButtonElement {
  const el = h('button', {
    class: 'vsc-switch',
    attrs: { type: 'button', role: 'switch', 'aria-checked': String(checked), 'aria-label': label, 'data-test': test },
    on: {
      click: () => {
        const next = el.getAttribute('aria-checked') !== 'true';
        el.setAttribute('aria-checked', String(next));
        play('click');
        onChange(next);
      },
    },
  });
  return el;
}

/** A segmented control: one of a few choices. */
export function segmented<T>(label: string, options: { value: T; label: string }[], current: T, onPick: (value: T) => void, test?: string): HTMLElement {
  const group = h('div', { class: 'vsc-seg', attrs: { role: 'group', 'aria-label': label, 'data-test': test } });
  for (const o of options) {
    const b = h('button', {
      text: o.label,
      attrs: { type: 'button', 'aria-pressed': String(o.value === current) },
      on: {
        click: () => {
          for (const x of group.children) x.setAttribute('aria-pressed', String(x === b));
          play('click');
          onPick(o.value);
        },
      },
    });
    group.append(b);
  }
  return group;
}

type SvgAttrs = Record<string, string | number | undefined>;

/** Create an SVG element. */
export function svg(tag: string, attrs: SvgAttrs = {}, ...children: (Node | string | null | false)[]): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const c of children) if (c) el.append(c);
  return el;
}

/** The letter a character is shown by on the map and in the quest log: the first of the name, past any title. */
export const initialOf = (name: string): string => name.replace(/^(Mr|Ms|Mrs|Mdm|Dr|Captain|Capt|Prof)\.? /, '').charAt(0);

/** A heading with an optional count on the right, for sections inside a panel. */
export function heading(text: string, count?: string): HTMLElement {
  return h('div', { class: 'vsc-sec-head' }, h('h3', { class: 'vsc-display', text }), count ? h('span', { class: 'vsc-chip vsc-num', text: count }) : null);
}
