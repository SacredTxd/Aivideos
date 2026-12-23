// The little mirror beside the class: the student as the camera sees them, turned round like a mirror, with the
// joints the tracker has found. It is drawn from the camera's own picture on this device; nothing is kept.
import { PER_JOINT } from '../pose/messages';
import { h } from '../ui/dom';

const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

export class ClassMirror {
  readonly element: HTMLElement;
  private canvas = h('canvas', { attrs: { width: 320, height: 240, 'aria-hidden': 'true' } });
  private says = h('p', { class: 'mg-mirror-says' });
  private form = h('i');

  constructor(video: HTMLVideoElement) {
    this.element = h(
      'figure',
      { class: 'mg-mirror', attrs: { 'data-test': 'class-mirror' } },
      h('div', { class: 'mg-mirror-glass' }, video, this.canvas, h('span', { class: 'mg-mirror-live' }, h('i'), 'Camera on')),
      h('div', { class: 'mg-mirror-form', attrs: { 'aria-hidden': 'true' } }, this.form),
      this.says,
      h('figcaption', { text: 'Only this device sees you. Nothing is recorded or sent.' }),
    );
  }

  /** `form` 0 to 1 is how well the last second matched; `says` is a line under the picture. */
  draw(joints: Float32Array | null, aspect: number, form: number, says: string): void {
    const w = this.canvas.width;
    const tall = Math.round(w / aspect);
    if (this.canvas.height !== tall) {
      this.canvas.height = tall;
      this.element.style.setProperty('--shape', aspect.toFixed(3));
    }
    const c = this.canvas.getContext('2d');
    if (c) {
      c.clearRect(0, 0, w, tall);
      if (joints) {
        const on = (i: number): boolean => joints[i * PER_JOINT + 5] > 0.5;
        const x = (i: number): number => joints[i * PER_JOINT + 3] * w;
        const y = (i: number): number => joints[i * PER_JOINT + 4] * tall;
        c.lineCap = 'round';
        for (const [width, colour] of [[9, 'rgba(20, 33, 58, 0.65)'], [4.5, form > 0.6 ? '#58d68d' : '#ffcf4a']] as const) {
          c.lineWidth = width;
          c.strokeStyle = colour;
          c.beginPath();
          for (const [a, b] of BONES)
            if (on(a) && on(b)) {
              c.moveTo(x(a), y(a));
              c.lineTo(x(b), y(b));
            }
          c.stroke();
        }
      }
    }
    this.form.style.transform = `scaleX(${Math.max(0.02, Math.min(1, form)).toFixed(2)})`;
    this.element.classList.toggle('is-good', form > 0.6);
    if (this.says.textContent !== says) this.says.textContent = says;
  }
}
