// The plan of the museum as it is painted on the directory in the main building and on the board in the arrival
// plaza: every part in its colour with its number, and a mark where the reader stands.
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import { LAYOUT } from '../campus/layout';

const L = LAYOUT;
type C = CanvasRenderingContext2D;
type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

/** everything the museum stands on, with a margin */
export const EXTENT: Rect = (() => {
  const all: Rect[] = [L.bounds, ...L.halls.map((g) => g.area)];
  return { minX: Math.min(...all.map((a) => a.minX)) - 4, maxX: Math.max(...all.map((a) => a.maxX)) + 4, minZ: Math.min(...all.map((a) => a.minZ)) - 4, maxZ: Math.max(...all.map((a) => a.maxZ)) + 4 };
})();

/** The plan, north at the top, fitted into a box. `here` marks the reader's place. */
export function drawPlan(c: C, x: number, y: number, w: number, h: number, here: { x: number; z: number } | null): void {
  const E = EXTENT;
  const k = Math.min(w / (E.maxX - E.minX), h / (E.maxZ - E.minZ));
  const ox = x + (w - (E.maxX - E.minX) * k) / 2;
  const oy = y + (h - (E.maxZ - E.minZ) * k) / 2;
  const px = (v: number) => ox + (v - E.minX) * k;
  const pz = (v: number) => oy + (v - E.minZ) * k;
  const rect = (r: Rect, fill: string, round = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(px(r.minX), pz(r.minZ), (r.maxX - r.minX) * k, (r.maxZ - r.minZ) * k, round * k);
    c.fill();
  };
  rect(E, '#dfe6cf', 4);
  rect({ ...E, maxX: L.quayX }, '#bcd6e6', 4);
  rect(L.bounds, '#b9d3a0');
  for (const r of [L.promenade, L.mainPath, L.southWalk, L.courtPath, ...L.north.paths, L.north.concourse, L.north.avenue]) rect(r, '#e2cfae');
  rect(L.plaza, '#d9d3c5');
  rect(L.garden, '#7fae62', 1);
  rect(L.playground, '#d98f6c', 1);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  L.halls.forEach((g, i) => {
    rect(g.area, HALL_COLOURS[g.id].main, 1.5);
    const size = Math.min(15 * k, (g.area.maxZ - g.area.minZ) * k * 0.92);
    c.font = `800 ${size}px ${FONT}`;
    c.fillStyle = '#ffffff';
    c.fillText(String(i + 1), px((g.area.minX + g.area.maxX) / 2), pz((g.area.minZ + g.area.maxZ) / 2) + size * 0.05);
  });
  if (here) {
    c.fillStyle = '#d6332a';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.6 * k;
    c.beginPath();
    c.arc(px(here.x), pz(here.z), 4.6 * k, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}

/** The key: the fifteen parts with their numbers, in columns. */
export function drawKey(c: C, x: number, y: number, w: number, h: number, columns: number, ink: string): void {
  const rows = Math.ceil(L.halls.length / columns);
  const rh = h / rows;
  const cw = w / columns;
  const r = rh * 0.34;
  c.textBaseline = 'middle';
  L.halls.forEach((g, i) => {
    const cx = x + cw * Math.floor(i / rows) + r;
    const cy = y + rh * ((i % rows) + 0.5);
    c.fillStyle = HALL_COLOURS[g.id].main;
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.lineWidth = Math.max(1, r * 0.1);
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.font = `800 ${r * 1.15}px ${FONT}`;
    c.fillText(String(i + 1), cx, cy + r * 0.07);
    c.fillStyle = ink;
    c.textAlign = 'left';
    let size = rh * 0.5;
    do {
      c.font = `700 ${size}px ${BODY}`;
      size -= 1;
    } while (c.measureText(g.short).width > cw - r * 3 && size > 8);
    c.fillText(g.short, cx + r * 1.5, cy + r * 0.05);
  });
}
