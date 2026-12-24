// Paints an X-ray picture of the back teeth: what lets the rays through is dark, what absorbs them is pale. Enamel is
// palest after metal, then dentine, then bone; the pulp, the gums and decay are dark.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import { FILM, FILM_TEETH, type Film, type FilmTooth } from '../../../minigames/games/dental-clinic.model';

const W = 1024;
const H = 636;
/** the picture's own measure to dots: x from −1 to 1, y up */
const X = (x: number): number => (x + 1) * 0.5 * W;
const Y = (y: number): number => H / 2 - (y / FILM.high) * (H / 2);

type C2 = CanvasRenderingContext2D;

function outline(c: C2, t: FilmTooth, grow: number): void {
  // a crown with a waist at the neck, and roots that run out of the picture
  const s = -t.up;
  const at = (x: number, y: number): [number, number] => [X(t.x + x), Y(s * y)];
  const a = t.a + grow;
  const top = FILM.bite - grow;
  c.beginPath();
  c.moveTo(...at(-a * 0.8, top + 0.02));
  if (t.molar) c.bezierCurveTo(...at(-a * 0.5, top - 0.02), ...at(-a * 0.25, top + 0.035), ...at(0, top + 0.035));
  else c.bezierCurveTo(...at(-a * 0.4, top - 0.035), ...at(-a * 0.2, top - 0.02), ...at(0, top - 0.005));
  if (t.molar) c.bezierCurveTo(...at(a * 0.25, top + 0.035), ...at(a * 0.5, top - 0.02), ...at(a * 0.8, top + 0.02));
  else c.bezierCurveTo(...at(a * 0.2, top - 0.02), ...at(a * 0.4, top - 0.035), ...at(a * 0.8, top + 0.02));
  c.bezierCurveTo(...at(a * 1.05, top + 0.06), ...at(a * 1.05, FILM.wide + 0.02), ...at(a * 0.98, FILM.wide + 0.05));
  c.bezierCurveTo(...at(a * 0.9, FILM.neck - 0.06), ...at(a * 0.84, FILM.neck), ...at(a * 0.8, FILM.neck + 0.02));
  if (t.molar) {
    c.lineTo(...at(a * 0.74, 0.75));
    c.lineTo(...at(a * 0.16, 0.75));
    c.quadraticCurveTo(...at(0, FILM.neck + 0.02), ...at(-a * 0.16, 0.75));
    c.lineTo(...at(-a * 0.74, 0.75));
  } else {
    c.lineTo(...at(a * 0.5, 0.75));
    c.lineTo(...at(-a * 0.5, 0.75));
  }
  c.lineTo(...at(-a * 0.8, FILM.neck + 0.02));
  c.bezierCurveTo(...at(-a * 0.84, FILM.neck), ...at(-a * 0.9, FILM.neck - 0.06), ...at(-a * 0.98, FILM.wide + 0.05));
  c.bezierCurveTo(...at(-a * 1.05, FILM.wide + 0.02), ...at(-a * 1.05, top + 0.06), ...at(-a * 0.8, top + 0.02));
  c.closePath();
}
const grey = (v: number, o = 1): string => `rgba(${Math.round(v * 246)},${Math.round(v * 250)},${Math.round(v * 255)},${o})`;

export function filmTexture(film: Film): THREE.CanvasTexture {
  return canvasTex(W, H, (c) => {
    const r = rng(film.seed + 3);
    c.fillStyle = '#05070a';
    c.fillRect(0, 0, W, H);
    // gums and cheek: they stop only a few of the rays
    for (const s of [1, -1]) {
      const g = c.createLinearGradient(0, Y(-s * 0.16), 0, Y(-s * 0.4));
      g.addColorStop(0, grey(0.02));
      g.addColorStop(1, grey(0.17));
      c.fillStyle = g;
      c.fillRect(0, s === 1 ? Y(-0.16) : 0, W, H / 2);
    }
    // the bone, with its little beams, up to just below the necks
    for (const s of [1, -1]) {
      c.save();
      c.beginPath();
      c.moveTo(0, Y(-s * 0.72));
      for (let i = 0; i <= 40; i++) c.lineTo((W * i) / 40, Y(-s * (FILM.neck + 0.055 + 0.012 * Math.sin(i * 1.1 + s))));
      c.lineTo(W, Y(-s * 0.72));
      c.closePath();
      c.fillStyle = grey(0.36);
      c.fill();
      c.clip();
      for (let i = 0; i < 1500; i++) {
        const [x, y, f] = [r() * W, r() * H, r() * 6.28];
        c.strokeStyle = grey(r() < 0.5 ? 0.62 : 0.14, 0.17);
        c.lineWidth = 1.5 + r() * 2.5;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(f) * 17, y + Math.sin(f) * 17);
        c.stroke();
      }
      c.restore();
    }
    FILM_TEETH.forEach((t, i) => {
      const s = -t.up;
      c.save();
      // the thin dark line round each root
      outline(c, t, 0.009);
      c.fillStyle = grey(0.1, 0.8);
      c.fill();
      outline(c, t, 0);
      c.clip();
      c.fillStyle = grey(0.55);
      c.fillRect(0, 0, W, H);
      // enamel: a pale cap that runs out at the neck
      c.filter = 'blur(2px)';
      c.strokeStyle = grey(0.93);
      for (const [thick, to] of [[0.17, FILM.neck - 0.02], [0.3, FILM.wide + 0.05], [0.42, FILM.bite + 0.09]]) {
        c.save();
        c.beginPath();
        c.rect(X(t.x - 0.4), Math.min(Y(0), Y(s * to)), X(0.8) - X(0), Math.abs(Y(to) - Y(0)));
        c.clip();
        outline(c, t, 0);
        c.lineWidth = X(t.a * thick) - X(0);
        c.stroke();
        c.restore();
      }
      // the pulp and its canals
      c.filter = 'blur(4px)';
      c.fillStyle = grey(0.17, 0.92);
      const [px, py] = [X(t.x), Y(s * (FILM.neck - 0.045))];
      c.beginPath();
      c.ellipse(px, py, X(t.a * 0.42) - X(0), 21, 0, 0, 7);
      if (t.molar) for (const k of [-1, 1]) c.ellipse(px + k * (X(t.a * 0.36) - X(0)), py - s * 12, 10, 26, 0, 0, 7);
      c.fill();
      c.strokeStyle = grey(0.2, 0.85);
      c.lineWidth = 10;
      for (const k of t.molar ? [-0.42, 0.42] : [0]) {
        c.beginPath();
        c.moveTo(X(t.x + k * t.a * 0.9), py);
        c.lineTo(X(t.x + k * t.a), Y(s * 0.75));
        c.stroke();
      }
      for (const m of film.marks) {
        if (m.tooth !== i || m.kind === 'pulp') continue;
        const [x, y, q] = [X(m.x), Y(m.y), X(m.r) - X(0)];
        c.beginPath();
        if (m.kind === 'metal') {
          c.filter = 'blur(1px)';
          c.fillStyle = '#ffffff';
          c.moveTo(x - q, y - q * 0.4);
          c.lineTo(x + q, y - q * 0.4);
          c.lineTo(x + q * 0.7, y + q * 0.42);
          c.lineTo(x - q * 0.7, y + q * 0.42);
          c.closePath();
          c.fill();
        } else {
          c.filter = 'blur(5px)';
          for (const [k, o] of [[1.05, 0.55], [0.72, 0.75], [0.4, 0.6]]) {
            c.fillStyle = grey(0.08, o);
            c.beginPath();
            for (let n = 0; n < 22; n++) {
              const f = (n / 22) * Math.PI * 2;
              const w = q * k * (0.86 + 0.24 * r());
              c.lineTo(x + Math.cos(f) * w, y + Math.sin(f) * w);
            }
            c.fill();
          }
        }
      }
      c.restore();
    });
    // the grain of the picture, and its rounded edge
    const im = c.getImageData(0, 0, W, H);
    for (let i = 0; i < im.data.length; i += 4) {
      const n = (r() - 0.5) * 17;
      for (let k = 0; k < 3; k++) im.data[i + k] = Math.max(0, Math.min(255, im.data[i + k] + n));
    }
    c.putImageData(im, 0, 0);
    c.strokeStyle = '#05070a';
    c.lineWidth = 60;
    c.beginPath();
    c.roundRect(-30, -30, W + 60, H + 60, 70);
    c.stroke();
  });
}
