// What is written on the walls and rails of the oceanarium, painted on canvases.
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import { lines } from './posters';
import type { Species } from './species';

type C = CanvasRenderingContext2D;
const { main, dark, light } = HALL_COLOURS.aqua;

const fit = (c: C, text: string, weight: number, size: number, font: string, width: number): number => {
  c.font = `${weight} ${size}px ${font}`;
  const w = c.measureText(text).width;
  if (w > width) size *= width / w;
  c.font = `${weight} ${size}px ${font}`;
  return size;
};

/** The sign beside an animal: its name, its scientific name, its size. */
export function animalSign(s: Species) {
  return (c: C, w: number, h: number): void => {
    c.fillStyle = '#f4fbfc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = main;
    c.fillRect(0, 0, w, h * 0.07);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = dark;
    fit(c, s.name, 800, h * 0.235, FONT, w * 0.9);
    c.fillText(s.name, w * 0.05, h * 0.34);
    c.fillStyle = main;
    fit(c, s.latin, 500, h * 0.13, BODY, w * 0.9);
    c.font = `italic ${c.font}`;
    c.fillText(s.latin, w * 0.05, h * 0.53);
    c.fillStyle = dark;
    c.fillRect(w * 0.05, h * 0.68, w * 0.9, h * 0.2);
    c.fillStyle = '#ffffff';
    fit(c, 'Look closer', 700, h * 0.125, BODY, w * 0.8);
    c.textAlign = 'center';
    c.fillText('Look closer', w * 0.5, h * 0.822);
  };
}

/** A plain board: a heading and a few lines. */
export function board(head: string, text: string[], o: { paper?: string; ink?: string; accent?: string; size?: number } = {}) {
  return (c: C, w: number, h: number): void => {
    const m = Math.min(w, h) * 0.08;
    c.fillStyle = o.paper ?? '#083a4b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = o.accent ?? '#7fe0f2';
    c.fillRect(0, 0, w, Math.max(4, h * 0.02));
    c.textAlign = 'left';
    c.textBaseline = 'top';
    let k = o.size ?? 1;
    const run = (paint: boolean): number => {
      let y = m;
      let size = h * 0.13 * k;
      c.font = `800 ${size}px ${FONT}`;
      c.fillStyle = o.accent ?? '#7fe0f2';
      for (const l of lines(c, head, w - 2 * m)) {
        if (paint) c.fillText(l, m, y);
        y += size * 1.05;
      }
      y += size * 0.25;
      size = h * 0.083 * k;
      c.font = `500 ${size}px ${BODY}`;
      c.fillStyle = o.ink ?? '#eefaff';
      for (const t of text) {
        for (const l of lines(c, t, w - 2 * m)) {
          if (paint) c.fillText(l, m, y);
          y += size * 1.22;
        }
        y += size * 0.4;
      }
      return y;
    };
    while (k > 0.4 && run(false) > h - m * 0.6) k -= 0.04;
    run(true);
  };
}

/** A line of large letters on nothing: cut out of the wall. */
export function words(text: string, colour = '#eefaff', align: CanvasTextAlign = 'center') {
  return (c: C, w: number, h: number): void => {
    fit(c, text, 800, h * 0.78, FONT, w * 0.97);
    c.fillStyle = colour;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(text, align === 'left' ? w * 0.01 : w / 2, h * 0.54);
  };
}

/** An arrow sign over a way: "Tunnel and whale hall" with an arrow. */
export function way(text: string, arrow: 'up' | 'left' | 'right') {
  return (c: C, w: number, h: number): void => {
    c.fillStyle = dark;
    c.fillRect(0, 0, w, h);
    const s = h * 0.5;
    const [x, y] = [arrow === 'right' ? w - h * 0.55 : h * 0.55, h / 2];
    c.save();
    c.translate(x, y);
    c.rotate(arrow === 'up' ? 0 : arrow === 'left' ? -Math.PI / 2 : Math.PI / 2);
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(0, -s / 2);
    c.lineTo(s / 2, 0);
    c.lineTo(s * 0.16, 0);
    c.lineTo(s * 0.16, s / 2);
    c.lineTo(-s * 0.16, s / 2);
    c.lineTo(-s * 0.16, 0);
    c.lineTo(-s / 2, 0);
    c.fill();
    c.restore();
    fit(c, text, 700, h * 0.46, BODY, w - h * 1.5);
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.textAlign = arrow === 'right' ? 'right' : 'left';
    c.fillText(text, arrow === 'right' ? w - h * 1.1 : h * 1.1, h * 0.53);
  };
}

/** One metre mark of the scale line on the whale hall's floor. */
export function metre(n: number) {
  return (c: C, w: number, h: number): void => {
    c.font = `800 ${h * 0.9}px ${FONT}`;
    c.fillStyle = '#ffd98a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(n), w / 2, h * 0.54);
  };
}

/** set into the floor where the land ends: read on the way in, with the sea ahead */
export function edgeOfLand() {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = '#1d4a5a';
    c.fillRect(0, 0, w, h);
    c.save();
    // the lines run along the edge, so that they face somebody who walks from the land to the sea
    c.translate(w / 2, h / 2);
    c.rotate(-Math.PI / 2);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fit(c, 'The land ends here', 800, w * 0.27, FONT, h * 0.9);
    c.fillText('The land ends here', 0, -w * 0.15);
    fit(c, 'Now the sea is under your feet', 600, w * 0.2, BODY, h * 0.9);
    c.fillStyle = '#bdeaf4';
    c.fillText('Now the sea is under your feet', 0, w * 0.19);
    c.restore();
  };
}

/** keep a number and its unit on one line */
export const joined = (text: string): string => text.replace(/(\d) (?=(?:m|cm|%|million|tonnes)(?![a-z]))/g, '$1\u00a0');
