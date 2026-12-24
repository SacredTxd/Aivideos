// The faces of the patients, drawn as simple pictures, and the two pictures on the tray that are not of a tool.
import type { Face } from './dental-clinic.text';

export type Mood = 'smile' | 'open' | 'ow' | 'hand' | 'grin';

const NS = 'http://www.w3.org/2000/svg';
const dark = (hex: string, k: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

const HAIR: ((c: string) => string)[] = [
  // short
  (c) => `<path fill="${c}" d="M20 46C17 22 32 11 50 11s33 11 30 35c-3-9-7-14-12-17-12 4-27 4-36 0-5 3-9 8-12 17z"/>`,
  // a bun
  (c) => `<circle cx="50" cy="9" r="9" fill="${c}"/><path fill="${c}" d="M19 50C15 24 31 13 50 13s35 11 31 37c-3-12-10-20-31-21-21 1-28 9-31 21z"/>`,
  // bald with sides
  (c) => `<path fill="${c}" d="M20 56c-6-10-5-21 1-27 1 6 1 14 2 20zM80 56c6-10 5-21-1-27-1 6-1 14-2 20z"/>`,
  // a fringe
  (c) => `<path fill="${c}" d="M18 52C13 24 30 10 51 10s36 13 31 42c-2-6-4-10-7-14-15 1-34-1-48-3-4 4-7 9-9 17z"/>`,
  // a headscarf: drawn round the face, so it is made below
  () => '',
  // curls
  (c) => [[24, 34, 10], [31, 21, 11], [44, 14, 11], [57, 14, 11], [70, 21, 11], [77, 34, 10], [19, 48, 8], [81, 48, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''),
];

export function faceOf(f: Face, mood: Mood): SVGSVGElement {
  const line = '#3a2620';
  const shut = mood === 'ow';
  const eyes = [36, 64].map((x) => (shut ? `<path d="M${x - 6} 45l6 4 6-4" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : mood === 'grin' ? `<path d="M${x - 6} 48q6-7 12 0" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/>` : `<circle cx="${x}" cy="47" r="4.2" fill="${line}"/><circle cx="${x + 1.4}" cy="45.6" r="1.3" fill="#fff"/>`));
  const brows = [36, 64].map((x, i) => `<path d="M${x - 7} ${shut || mood === 'hand' ? 36 + (i ? 0 : 3) : 37}q7-4 14 ${shut || mood === 'hand' ? (i ? 3 : -3) : 0}" fill="none" stroke="${f.style === 4 ? line : dark(f.hair, 0.8)}" stroke-width="3" stroke-linecap="round"/>`);
  const mouth =
    mood === 'smile'
      ? `<path d="M38 65q12 10 24 0" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round"/>`
      : mood === 'grin'
        ? `<path d="M34 62h32q-2 17-16 17T34 62z" fill="#8c2733"/><path d="M35.5 62h29l-1 6h-27z" fill="#fff"/>`
        : `<ellipse cx="50" cy="69" rx="${mood === 'ow' ? 11 : 13}" ry="${mood === 'ow' ? 9 : 12}" fill="#7a1f2b"/><path d="M39 64q11-6 22 0l-1 3q-10-4-20 0z" fill="#fff"/><path d="M41 75q9-7 18 0-4 5-9 5t-9-5z" fill="#e2707c"/>`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = [
    f.style === 4 ? `<path fill="${f.hair}" d="M50 5C24 5 12 26 14 50c1 20-4 34-7 46h86c-3-12-8-26-7-46C88 26 76 5 50 5z"/>` : `<path fill="#4d8fb8" d="M12 100c2-14 16-19 38-19s36 5 38 19z"/><rect x="41" y="74" width="18" height="16" rx="7" fill="${dark(f.skin, 0.9)}"/><circle cx="19.5" cy="52" r="6" fill="${dark(f.skin, 0.94)}"/><circle cx="80.5" cy="52" r="6" fill="${dark(f.skin, 0.94)}"/>`,
    `<path fill="${f.skin}" d="M50 ${f.style === 4 ? 21 : 15}c21 0 31 14 31 34 0 22-14 37-31 37S19 71 19 49c0-20 10-34 31-34z"/>`,
    HAIR[f.style](f.hair),
    f.beard ? `<path fill="${dark(f.hair, 0.95)}" d="M21 58c2 20 14 30 29 30s27-10 29-30c-5 6-11 2-18 0-6-2-16-2-22 0-7 2-13 6-18 0z"/>` : '',
    ...brows,
    ...eyes,
    f.glasses ? `<g fill="none" stroke="#2b3550" stroke-width="2.6"><circle cx="36" cy="47" r="10"/><circle cx="64" cy="47" r="10"/><path d="M46 46q4-3 8 0"/></g>` : '',
    `<path d="M50 52q-4 6 1 7" fill="none" stroke="${dark(f.skin, 0.72)}" stroke-width="2.6" stroke-linecap="round"/>`,
    mouth,
    mood === 'hand' ? `<g transform="translate(70 52)"><path fill="${f.skin}" stroke="${dark(f.skin, 0.7)}" stroke-width="1.6" stroke-linejoin="round" d="M6 46V26l-4-9q0-4 4-2l3 5V5q0-4 3-4t3 4V2q0-4 3-4t3 4v3q0-3 3-3t3 4v18q0 6-3 9v13z"/></g>` : '',
  ].join('');
  return svg;
}

/** Pictures for the X-ray button and for “No decay”. */
export function trayPicture(kind: 'xray' | 'clear'): string {
  const tooth = 'M32 20c6-5 11-1 16-1s10-4 16 1c7 7 3 19 0 27-2 9-2 25-8 25-5 0-3-17-8-17s-3 17-8 17c-6 0-6-16-8-25-3-8-7-20 0-27z';
  const svg = `<svg xmlns="${NS}" viewBox="0 0 96 96"><rect x="8" y="6" width="80" height="76" rx="10" fill="#0d141d" stroke="#5b6b80" stroke-width="3"/><path d="${tooth}" fill="#cfdbe6"/><path d="M43 34q5-3 10 0l2 14q-1 6-3 10h-8q-3-5-3-10z" fill="#4d5b6b"/>${kind === 'clear' ? '<circle cx="72" cy="70" r="19" fill="#1c8a4e" stroke="#fff" stroke-width="4"/><path d="M63 70l7 7 12-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="72" cy="70" r="19" fill="#ffd23c" stroke="#1c2230" stroke-width="4"/><path d="M74 58l-9 13h7l-2 11 9-14h-7z" fill="#1c2230"/>'}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
