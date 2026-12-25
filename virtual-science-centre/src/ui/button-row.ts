// The buttons of a station. As a rule they wrap over as many lines as they need. On a small phone held upright they may
// stand in one row instead that slides sideways under the finger, so that the exhibit keeps the screen (`sliding`): an
// arrow at either end shows that the row goes on there, and brings on the rest for whoever taps and does not swipe.
import { h, icon } from './dom';
import { ICON } from './icons';

/** how much of the row's own width one press on an arrow brings on */
const ON = 0.7;
/** the width of an arrow, in pixels: a button under it does not count as in view */
const ARROW = 40;

export class ButtonRow {
  readonly buttons = h('div', { class: 'st-ctls' });
  readonly el: HTMLElement;
  private slides = false;

  constructor(private readonly calm: () => boolean) {
    const arrow = (way: -1 | 1): HTMLElement =>
      h('span', { class: `st-more is-${way < 0 ? 'back' : 'on'}`, attrs: { 'aria-hidden': 'true' }, on: { click: () => this.glide(this.buttons.scrollLeft + way * this.buttons.clientWidth * ON) } }, icon(way < 0 ? ICON.left : ICON.right, 20));
    this.el = h('div', { class: 'st-rail' }, this.buttons, arrow(-1), arrow(1));
    this.buttons.addEventListener('scroll', () => this.ends(), { passive: true });
  }

  set sliding(on: boolean) {
    this.slides = on;
    if (!on) this.buttons.scrollLeft = 0;
    this.ends();
  }

  /** When what there is to do has changed and none of it is in view, the row slides to the first of it. */
  follow(): void {
    if (!this.slides) return;
    this.ends();
    const box = this.buttons.getBoundingClientRect();
    const live = [...this.buttons.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].map((b) => b.getBoundingClientRect());
    if (!live.length || live.some((r) => inView(r, box))) return;
    this.glide(this.buttons.scrollLeft + live[0].left - box.left - ARROW);
  }

  private glide(left: number): void {
    this.buttons.scrollTo({ left, behavior: this.calm() ? 'auto' : 'smooth' });
  }

  /** The arrows stand only where the row goes on. */
  private ends(): void {
    const { scrollLeft, scrollWidth, clientWidth } = this.buttons;
    this.el.classList.toggle('has-back', this.slides && scrollLeft > 4);
    this.el.classList.toggle('has-on', this.slides && scrollLeft < scrollWidth - clientWidth - 4);
  }
}

/** Is enough of a button to be seen that it can be read and pressed? */
export const inView = (button: { left: number; right: number }, row: { left: number; right: number }): boolean => Math.min(button.right, row.right) - Math.max(button.left, row.left) >= 0.75 * (button.right - button.left);
