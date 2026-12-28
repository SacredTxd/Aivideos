// The pictures of the tarot cards, drawn for this deck: one plain figure from the beach or the night sky on each, in five
// colours. A picture is 100 wide and 140 high; the parts that are the same on all (sky, frame) are added by `face`.
const [GOLD, CREAM, SEA, CORAL, NIGHT] = ['#f2c14e', '#fff3d6', '#3fa7b5', '#e8674a', '#1c2550'];

const star = (x: number, y: number, r: number, fill = GOLD, points = 5): string => {
  const p = Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const k = i % 2 ? r * 0.42 : r;
    return `${(x + Math.cos(a) * k).toFixed(1)},${(y + Math.sin(a) * k).toFixed(1)}`;
  });
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>`;
};
const line = (d: string, stroke = GOLD, w = 3): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill = GOLD): string => `<path d="${d}" fill="${fill}"/>`;
const dot = (x: number, y: number, r: number, fill = GOLD): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rays = (x: number, y: number, r0: number, r1: number, n: number, w = 3): string => line(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `M${(x + Math.cos(a) * r0).toFixed(1)} ${(y + Math.sin(a) * r0).toFixed(1)}L${(x + Math.cos(a) * r1).toFixed(1)} ${(y + Math.sin(a) * r1).toFixed(1)}`; }).join(''), GOLD, w);
const waves = (y: number, n = 3, colour = SEA): string => Array.from({ length: n }, (_, i) => line(`M12 ${y + i * 9}q9.5-7 19 0t19 0t19 0t19 0`, colour, 3.4)).join('');
const crescent = (x: number, y: number, r: number, fill = CREAM): string => shape(`M${x} ${y - r}a${r} ${r} 0 1 0 ${r} ${r * 1.25}a${r * 0.85} ${r * 0.85} 0 1 1 ${-r}-${r * 1.25}z`, fill);
const foot = (x: number, y: number, turn: number): string => `<g transform="translate(${x} ${y}) rotate(${turn})"><ellipse rx="4" ry="8" fill="${CREAM}"/>${[-3.6, -1.2, 1.2, 3.6].map((t, i) => dot(t, -10 + Math.abs(i - 1) * 0.8, 1.5, CREAM)).join('')}</g>`;

export const ART: Readonly<Record<string, string>> = {
  fool: `${shape('M10 100q30-14 80 2v28H10z', '#c9a26a')}${foot(28, 114, 20)}${foot(44, 104, 24)}${foot(58, 112, 20)}${star(74, 40, 13)}${star(30, 34, 5, CREAM)}${star(48, 56, 4, CREAM)}`,
  magician: `${line('M50 34c-8-12-24-10-24 0s16 12 24 0s24-10 24 0s-16 12-24 0', GOLD, 4)}${line('M50 58v50', CREAM, 6)}${star(50, 56, 9)}${rays(50, 56, 13, 19, 10, 2)}${dot(26, 104, 7, CORAL)}${dot(74, 104, 7, SEA)}`,
  priestess: `<rect x="20" y="34" width="12" height="78" rx="3" fill="${CREAM}"/><rect x="68" y="34" width="12" height="78" rx="3" fill="#5566a8"/>${crescent(48, 66, 15)}${waves(100, 2)}`,
  empress: `${[30, 50, 70].map((x) => `${line(`M${x} 112V66`, '#7fae5a', 3)}${[0, 1, 2, 3].map((i) => shape(`M${x} ${74 - i * 9}q9-2 9-10q-9 0-9 10q-9-2-9-10q9 0 9 10z`)).join('')}`).join('')}${shape('M50 122c-16-11-9-22 0-14c9-8 16 3 0 14z', CORAL)}`,
  emperor: `${shape('M14 112L40 64l12 20l10-14l26 42z', '#5566a8')}${shape('M40 64l-7 13l7-3l6 4z', CREAM)}${shape('M30 50V30l10 10l10-15l10 15l10-10v20z')}${dot(50, 21, 3.4, CORAL)}`,
  teacher: `${shape('M50 60q-16-10-34-4v44q18-6 34 4q16-10 34-4V56q-18-6-34 4z', CREAM)}${line('M50 60v44', NIGHT, 2)}${line('M24 68q10-2 18 3M24 80q10-2 18 3M58 71q8-5 18-3M58 83q8-5 18-3', '#8a90b0', 2)}${star(50, 34, 11)}`,
  crossroads: `${line('M50 122V90L22 56M50 90l28-34', '#c9a26a', 9)}${shape('M50 46c-18-12-10-26 0-16c10-10 18 4 0 16z', CORAL)}${star(20, 44, 6)}${star(80, 44, 6)}`,
  boat: `${shape('M18 92h64q-6 18-20 18H38q-14 0-20-18z', CORAL)}${line('M50 92V32', CREAM, 3.5)}${shape('M53 34q26 22 24 50H53z', CREAM)}${shape('M47 42q-20 18-20 42h20z')}${waves(116, 1)}`,
  strength: `${star(50, 68, 40, '#d98f35', 14)}${dot(50, 68, 21)}${dot(42, 64, 3, NIGHT)}${dot(58, 64, 3, NIGHT)}${shape('M45 72h10l-5 6z', CORAL)}${line('M50 78v4M50 82q-6 5-10 1M50 82q6 5 10 1', NIGHT, 2.2)}`,
  hermit: `${shape('M30 94a24 24 0 1 1 48-4q0 10-8 12H34q-4-2-4-8z', '#d98f35')}${line('M54 90a8 8 0 1 1 8-8a14 14 0 1 1-14-14', CREAM, 3)}${line('M34 100l-10 10M44 102l-4 12M32 92l-12-6', CORAL, 4)}${dot(30, 84, 2.6, CREAM)}${line('M18 86V60', '#c9a26a', 2.5)}<rect x="12" y="44" width="12" height="16" rx="3" fill="${GOLD}"/>${rays(18, 52, 10, 14, 8, 1.6)}`,
  wheel: `<circle cx="50" cy="70" r="33" fill="none" stroke="${GOLD}" stroke-width="5"/><circle cx="50" cy="70" r="7" fill="${CORAL}"/>${line(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M${(50 + Math.cos(a) * 9).toFixed(1)} ${(70 + Math.sin(a) * 9).toFixed(1)}L${(50 + Math.cos(a) * 31).toFixed(1)} ${(70 + Math.sin(a) * 31).toFixed(1)}`; }).join(''), CREAM, 3)}${star(50, 24, 6)}`,
  justice: `${line('M50 32v78M34 112h32M22 46h56', GOLD, 4)}${line('M22 46l-9 28M22 46l9 28M78 46l-9 28M78 46l9 28', CREAM, 1.8)}${shape('M9 74h26q-3 12-13 12T9 74z', SEA)}${shape('M65 74h26q-3 12-13 12T65 74z', SEA)}${dot(50, 30, 5, CORAL)}`,
  bat: `${line('M10 36q40 8 80 0', '#8a6a44', 6)}${shape('M50 46q-8 6-7 20q-14-10-27 4q10 0 10 12q9-8 16 0q2 16 8 20q6-4 8-20q7-8 16 0q0-12 10-12q-13-14-27-4q1-14-7-20z', '#7a6bb0')}${line('M46 40v8M54 40v8', '#7a6bb0', 3)}${shape('M43 96l-3 11l8-5zM57 96l3 11l-8-5z', '#7a6bb0')}${dot(47, 95, 2, GOLD)}${dot(53, 95, 2, GOLD)}`,
  tide: `${dot(50, 46, 17, CREAM)}${dot(44, 42, 3, '#d8caa4')}${dot(56, 51, 4, '#d8caa4')}${waves(84, 5)}${shape('M10 128q40-10 80 0v4H10z', '#c9a26a')}`,
  temperance: `${shape('M18 40h28l-4 26H22z')}${shape('M54 88h28l-4 26H58z', CORAL)}${line('M42 58q26 2 26 30', SEA, 5)}${star(76, 44, 8, CREAM)}`,
  net: `${line('M18 40q32 14 64 0M18 40q4 40 32 74q28-34 32-74M34 45q2 30 16 69M66 45q-2 30-16 69M20 60q30 14 60 0M27 80q23 12 46 0M37 98q13 7 26 0', CREAM, 2.2)}${shape('M36 72q12-12 24 0l8-7v14l-8-7q-12 12-24 0z', CORAL)}${dot(43, 71, 1.7, NIGHT)}`,
  sandcastle: `${shape('M22 112V72h8v6h7v-6h8v14h12V62l9 6l8-8l6 9v43z', '#d9b070')}${shape('M42 112V98a8 8 0 0 1 16 0v14z', NIGHT)}${shape('M66 40l8-10l3 12z', '#d9b070')}${dot(86, 58, 4, '#d9b070')}${dot(60, 48, 3, '#d9b070')}${waves(120, 1)}${line('M33 72V52l12 5l-12 5', CORAL, 3)}`,
  star: `${star(50, 56, 27, GOLD, 8)}${star(22, 32, 6, CREAM)}${star(80, 30, 5, CREAM)}${star(20, 84, 5, CREAM)}${star(82, 82, 6, CREAM)}${waves(108, 2)}`,
  moon: `${crescent(46, 52, 25)}${star(72, 40, 6)}${star(78, 66, 4)}${shape('M14 116l14-22l10 12l12-18l16 20l10-8l12 16z', '#5566a8')}`,
  sun: `${dot(50, 62, 22)}${rays(50, 62, 27, 37, 14, 4)}${dot(43, 58, 2.4, NIGHT)}${dot(57, 58, 2.4, NIGHT)}${line('M42 67q8 8 16 0', NIGHT, 2.6)}${shape('M10 116q40-12 80 0v14H10z', '#c9a26a')}`,
  conch: `${shape('M22 84q2-30 36-34q22-2 24 16q0 16-22 20q-14 4-20 16q-16-2-18-18z', '#f0b48c')}${line('M34 78q6-16 26-18M42 86q4-10 22-12', CORAL, 3)}${shape('M58 50l6-12l6 13zM70 52l12-6l-2 14z', '#f0b48c')}${line('M16 72q-6 8 0 18M9 66q-9 14 0 30', GOLD, 3)}`,
  world: `${dot(50, 68, 31, SEA)}${shape('M36 46q12-8 22-3q-2 10-12 11q-3 9-12 8q-6-9 2-16zM58 66q12-4 18 6q-3 16-14 18q-10-10-4-24zM30 74q8 0 10 9q-2 7-6 9q-7-7-4-18z', '#7fae5a')}<ellipse cx="50" cy="68" rx="42" ry="12" fill="none" stroke="${GOLD}" stroke-width="3" transform="rotate(-18 50 68)"/>${star(86, 34, 6)}`,
};

const SKY = '<rect width="100" height="140" rx="8" fill="#1c2550"/><rect x="4" y="4" width="92" height="132" rx="5" fill="none" stroke="#f2c14e" stroke-width="1.6"/>';
/** the front of a card, as the inside of an <svg viewBox="0 0 100 140"> */
export const face = (id: string): string => SKY + ART[id];
/** the back that all cards share: waves and a star */
export const BACK = `<rect width="100" height="140" rx="8" fill="#a83e2c"/><rect x="5" y="5" width="90" height="130" rx="5" fill="none" stroke="${CREAM}" stroke-width="1.6"/>${Array.from({ length: 7 }, (_, i) => line(`M12 ${24 + i * 16}q9.5-9 19 0t19 0t19 0t19 0`, '#d9705c', 2.4)).join('')}${dot(50, 70, 21, '#a83e2c')}${star(50, 70, 17, GOLD, 8)}`;
