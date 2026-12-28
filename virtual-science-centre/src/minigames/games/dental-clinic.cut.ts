// The cut through the tooth on the patient's card, for the job of the deep cavity: enamel, dentine, soft decay and the
// pulp, with the bur in its place, and how much tooth is left above the pulp. A dentist does not have such a picture
// while drilling: an X-ray picture taken before gives an idea of it, and the rest is feeling.
import { h } from '../../ui/dom';
import { ENAMEL } from '../../world/body/dental/cavity';
import { type DeepMolar, THIN } from '../../world/body/dental/deep';
import { CUT } from './dental-clinic.text';

const [W, H] = [300, 190];
/** the part of the tooth that is shown: x from −EDGE to EDGE, and heights from LOW to HIGH */
const [EDGE, LOW, HIGH] = [1.22, -0.42, 1.5];
const INK = { air: '#3a1216', enamel: '#f4efe2', dentine: '#e8c98c', soft: '#6b3b17', firm: '#b98546', pulp: '#c9202c', steel: '#cdd5db', filling: '#ffffff', line: '#17223a' } as const;

export class CutPicture {
  readonly object: HTMLElement;
  private readonly canvas = document.createElement('canvas');
  private readonly c: CanvasRenderingContext2D | null;
  private readonly mm = h('b', { class: 'vsc-num' });
  private readonly unit = h('span');
  private readonly line = h('p', { class: 'dc-left', attrs: { 'data-test': 'dental-left' } }, this.mm, this.unit);
  private last = '';

  constructor() {
    this.canvas.width = W;
    this.canvas.height = H;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.c = this.canvas.getContext('2d');
    const key = (name: string, colour: string): HTMLElement => h('li', {}, h('i', { attrs: { style: `background:${colour}` } }), name);
    this.object = h('div', { class: 'dc-cut', attrs: { hidden: true, role: 'group', 'aria-label': CUT.title } }, this.canvas, this.line, h('ul', {}, key(CUT.enamel, INK.enamel), key(CUT.soft, INK.soft), key(CUT.pulp, INK.pulp)));
  }

  show(t: DeepMolar, x: number, z: number, bur: 'drill' | 'bur' | null): void {
    // once the pulp is open, the cut stays at that place
    if (t.hole) [x, z] = [t.hole.x, t.hole.z];
    const left = t.hole ? 'open' : (t.left * 5).toFixed(1);
    // drawn again only when something has moved
    const now = `${left} ${x.toFixed(2)} ${z.toFixed(2)} ${t.drilled.toFixed(4)} ${bur} ${t.covered.toFixed(2)} ${t.hole ? 1 : 0} ${t.filled.toFixed(2)}`;
    if (now === this.last) return;
    this.last = now;
    this.mm.textContent = t.hole ? '' : left;
    this.unit.textContent = t.hole ? CUT.open : ` ${CUT.left}`;
    this.line.classList.toggle('is-thin', !t.hole && t.left < THIN);
    this.line.classList.toggle('is-open', !!t.hole);
    if (this.c) this.draw(this.c, t, x, z, bur);
  }

  private draw(c: CanvasRenderingContext2D, t: DeepMolar, x: number, z: number, bur: 'drill' | 'bur' | null): void {
    const cut = t.cut(x, z);
    const n = cut.x.length;
    const X = (v: number): number => ((v + EDGE) / (2 * EDGE)) * W;
    const Y = (v: number): number => H - ((v - LOW) / (HIGH - LOW)) * H;
    /** fills between two lines of heights */
    const band = (upper: (i: number) => number, lower: (i: number) => number, colour: string): void => {
      c.beginPath();
      for (let i = 0; i < n; i++) c.lineTo(X(cut.x[i]), Y(upper(i)));
      for (let i = n - 1; i >= 0; i--) c.lineTo(X(cut.x[i]), Y(Math.min(upper(i), lower(i))));
      c.closePath();
      c.fillStyle = colour;
      c.fill();
    };
    c.fillStyle = INK.air;
    c.fillRect(0, 0, W, H);
    // the whole tooth in enamel, dentine inside it, then the decay, the stain and the pulp, and at last what is cut away
    band((i) => cut.top[i], () => LOW, INK.enamel);
    const inside = (i: number): boolean => Math.abs(cut.x[i]) < Math.abs(cut.x[0]) - 0.24;
    band((i) => (inside(i) ? cut.top[i] - ENAMEL : LOW), () => LOW, INK.dentine);
    band((i) => cut.soft[i], (i) => cut.firm[i], INK.firm);
    band((i) => cut.top[i], (i) => cut.soft[i], INK.soft);
    // a thin lid of enamel still lies over the decay
    band((i) => cut.top[i], (i) => cut.top[i] - 0.07, INK.enamel);
    band((i) => Math.max(LOW, cut.pulp[i]), () => LOW, INK.pulp);
    band((i) => cut.top[i], (i) => cut.now[i], INK.air);
    band((i) => cut.now[i], (i) => cut.now[i] - cut.paste[i], INK.filling);
    c.beginPath();
    for (let i = 0; i < n; i++) c.lineTo(X(cut.x[i]), Y(cut.now[i]));
    c.lineWidth = 3;
    c.strokeStyle = INK.line;
    c.stroke();
    if (!bur || Math.abs(x) > 1.15) return;
    let k = 0;
    for (let i = 0; i < n; i++) if (Math.abs(cut.x[i] - x) < Math.abs(cut.x[k] - x)) k = i;
    const [px, py] = [X(x), Y(cut.now[k])];
    c.strokeStyle = INK.line;
    c.fillStyle = INK.steel;
    c.lineWidth = 2.5;
    c.beginPath();
    c.rect(px - 4, 0, 8, Math.max(0, py - 10));
    c.fill();
    c.stroke();
    c.beginPath();
    if (bur === 'bur') c.arc(px, py - 10, 10, 0, Math.PI * 2);
    else c.rect(px - 7, py - 34, 14, 34);
    c.fill();
    c.stroke();
  }
}
