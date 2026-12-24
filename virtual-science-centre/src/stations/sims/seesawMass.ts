// The one figure of the seesaw that nobody can handle: the student's own mass. This is the field for it, with a step
// button on each side and the working from mass to weight. What is typed goes to the experiment and nowhere else.
import { h } from '../../ui/dom';
import { SEESAW_RIDE as RIDE } from '../data/campus';
import { G, weight } from '../physics';

const RANGE = `${RIDE.minKg} to ${RIDE.maxKg} kg`;

/** Reads what was typed: a whole number of kilograms, or null if there is no number in it. Accepts "62.5", "62,5" and "62 kg". */
export function readMass(text: string): number | null {
  const v = text.trim().replace(/\s*kg$/i, '').replace(',', '.');
  if (!/^\d+(\.\d*)?$/.test(v)) return null;
  return Math.round(Number(v));
}

/** The step from mass to weight, as the station writes it out. */
export const weightWorking = (kg: number): string => `${kg} kg × ${G} N/kg = ${weight(kg)} N`;

export interface MassField {
  readonly element: HTMLElement;
  /** put the cursor in the field, with the number in it selected */
  focus(): void;
}

/**
 * @param get the mass the experiment is using
 * @param take gives it a new one; false if the seesaw does not take that mass
 */
export function createMassField(get: () => number, take: (kg: number) => boolean): MassField {
  const input = h('input', {
    class: 'vsc-input ss-kg vsc-num',
    // no name, no form and no autocomplete, so the browser does not offer to remember it either
    attrs: { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 6, enterkeyhint: 'done', 'aria-label': 'Your mass in kilograms', 'aria-describedby': 'ss-private', 'data-test': 'ride-mass' },
  });
  const working = h('strong', { class: 'vsc-num', attrs: { 'data-test': 'ride-weight' } });
  const sorry = h('p', { class: 'ss-sorry', attrs: { role: 'status', hidden: true, 'data-test': 'ride-mass-note' } });

  const show = (): void => {
    working.textContent = weightWorking(get()).replace(/(\d) (?=(?:kg|N)\b)/g, '$1\u00a0');
  };
  const say = (text: string): void => {
    sorry.textContent = text;
    sorry.hidden = !text;
  };
  /** the mass before this bout of typing, to go back to if what is typed is no use */
  let before = get();
  let typed = false;
  /** the typing is done: the number stands in the field as the experiment has it, or the field says why it cannot be used */
  const settle = (): void => {
    if (!typed) return;
    typed = false;
    const kg = readMass(input.value);
    if (kg !== null && take(kg)) say(Number(input.value.replace(',', '.')) % 1 ? 'Rounded to a whole number of kilograms.' : '');
    else {
      take(before);
      say(`This seesaw works with a number from ${RANGE}. It does not have to be your own.`);
    }
    before = get();
    input.value = String(before);
    show();
  };
  const step = (by: number): void => {
    // from the end of the range a step stays where it is
    if (take(get() + by)) say('');
    typed = false;
    before = get();
    input.value = String(before);
    show();
  };

  // a letter typed here (someone reaching for the A and D keys) does not push the number out
  input.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertText' && e.data && /[^\d.,]/.test(e.data)) e.preventDefault();
  });
  input.addEventListener('input', () => {
    // follow the typing as soon as it makes sense; a number that is not finished yet is left alone
    typed = true;
    const kg = readMass(input.value);
    if (kg !== null && take(kg)) say('');
    show();
  });
  input.addEventListener('change', settle);
  input.addEventListener('focus', () => input.select());
  input.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault();
      step(e.code === 'ArrowUp' ? 1 : -1);
    } else if (e.key === 'Enter' || e.key === 'Escape') {
      // done typing: the keys work the seesaw again
      e.preventDefault();
      settle();
      input.blur();
    }
    e.stopPropagation();
  });

  const stepper = (by: 1 | -1, text: string): HTMLButtonElement => {
    const b = h('button', { class: 'vsc-btn ss-step', text, attrs: { type: 'button', 'aria-label': by > 0 ? 'One kilogram more' : 'One kilogram less', 'data-test': by > 0 ? 'ride-mass-up' : 'ride-mass-down' } });
    let wait = 0;
    let repeat = 0;
    const stop = (): void => {
      window.clearTimeout(wait);
      window.clearInterval(repeat);
    };
    b.addEventListener('click', () => step(by));
    b.addEventListener('pointerdown', () => {
      stop();
      wait = window.setTimeout(() => (repeat = window.setInterval(() => (b.isConnected ? step(by) : stop()), 90)), 420);
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur'] as const) b.addEventListener(ev, stop);
    return b;
  };

  input.value = String(get());
  show();
  const element = h(
    'div',
    { class: 'ss-you', attrs: { role: 'group', 'aria-label': 'You on the seesaw' } },
    h('div', { class: 'ss-mass' }, h('span', { class: 'st-tile-label', text: 'Your mass' }), h('div', { class: 'ss-row' }, stepper(-1, '−'), input, h('b', { text: 'kg' }), stepper(1, '+'))),
    h('div', { class: 'ss-weight' }, h('span', { class: 'st-tile-label', text: 'Weight = mass × g' }), working),
    h('div', { class: 'ss-notes' }, sorry, h('p', { attrs: { id: 'ss-private' }, text: 'This number is never saved or sent. It is gone when you leave.' })),
  );
  return { element, focus: () => input.focus({ preventScroll: true }) };
}
