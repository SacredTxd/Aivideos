// The hall of honours on the west wall: the student's own medals, one on its hook for every badge they have earned
// (an outline marks each place that is still empty), and their stamps by part of the museum.
import * as THREE from 'three';
import { merge, place } from '../../core/geo';
import { TAU } from '../../core/math';
import type { Host } from '../../core/types';
import { BADGES } from '../../game/data';
import { loadStations } from '../../stations/registry';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import { LAYOUT } from '../campus/layout';
import type { Batches } from '../hall';
import { BRASS } from './front';
import { MEDALS, STAMPS } from './layout';
import { wrap } from './portraits';

type C = CanvasRenderingContext2D;

/** What the wall asks of the game: which stations are stamped and which badges are earned. */
export type Progress = Pick<Host, 'stamped' | 'badges'>;

/** the stations of each part of the museum, in passport order */
export const PARTS: { id: string; short: string; stations: string[] }[] = (() => {
  const all = loadStations();
  return [{ id: 'campus', short: 'Campus' }, ...LAYOUT.halls].map((p) => ({ id: p.id, short: p.short, stations: all.filter((s) => s.hall === p.id).map((s) => s.id) })).filter((p) => p.stations.length > 0);
})();
const EVERY = PARTS.flatMap((p) => p.stations);

/** Where each medal hangs, in metres from the middle of its board: across, and up to the hook. */
export function hooks(n: number): { x: number; y: number }[] {
  const top = MEDALS.height / 2 - 0.62;
  const cols = Math.max(6, Math.ceil(Math.sqrt((n * MEDALS.width) / (MEDALS.height - 0.62) / 0.82)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const dx = (MEDALS.width - 0.3) / cols;
  const dy = (MEDALS.height - 0.72) / Math.max(rows, 3);
  return Array.from({ length: n }, (_, i) => ({ x: (-(cols - 1) / 2 + (i % cols)) * dx, y: top - Math.floor(i / cols) * dy }));
}
const cell = (n: number): { w: number; h: number } => {
  const h = hooks(Math.max(n, 2));
  const next = h.find((p) => p.y < h[0].y - 0.01);
  return { w: h[1].x - h[0].x, h: next ? h[0].y - next.y : (MEDALS.height - 0.72) / 3 };
};

const RIBBON = 0.19;
const DISC = 0.122;

/** the wall's fixed parts: the two boards, their frames, the hooks and the outlines */
export function buildHonours(k: Batches): void {
  const n = BADGES.length;
  const at = hooks(n);
  const box = cell(n);
  const frame = (z: number, w: number, y: number, h: number): void => {
    const x = MEDALS.x + 0.05;
    k.paint.box(0.07, h, w, x, y, z, 0x18234f);
    for (const s of [-1, 1]) {
      k.timber.box(0.12, 0.09, w + 0.18, x + 0.01, y + s * (h / 2 + 0.045), z, 0x8a5a32);
      k.timber.box(0.12, h, 0.09, x + 0.01, y, z + s * (w / 2 + 0.045), 0x8a5a32, 0, 'turn');
    }
    k.steel.box(0.05, 0.05, w * 0.9, x + 0.32, y + h / 2 + 0.28, z, BRASS);
    k.lamp.box(0.035, 0.012, w * 0.88, x + 0.32, y + h / 2 + 0.25, z, 0xfff3d8);
    for (const s of [-1, 1]) k.steel.box(0.34, 0.03, 0.03, x + 0.16, y + h / 2 + 0.29, z + s * w * 0.4, BRASS);
  };
  frame(MEDALS.z, MEDALS.width, MEDALS.y, MEDALS.height);
  frame(STAMPS.z, STAMPS.width, STAMPS.y, STAMPS.height);

  // the board faces east, so its left edge is the south one: across the board, +x is north
  k.plates.add(
    MEDALS.width,
    MEDALS.height,
    [MEDALS.x + 0.09, MEDALS.y, MEDALS.z],
    (c, w, h) => {
      const px = w / MEDALS.width;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2a3b80');
      g.addColorStop(1, '#17214d');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0c75e';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${0.23 * px}px ${FONT}`;
      c.fillText('Hall of honours', w / 2, 0.24 * px);
      BADGES.forEach((b, i) => {
        const x = w / 2 + at[i].x * px;
        const y = h / 2 - at[i].y * px;
        // the empty place: a faint ribbon and disc
        c.strokeStyle = 'rgba(214,224,255,0.34)';
        c.lineWidth = Math.max(1.4, 0.008 * px);
        c.setLineDash([0.03 * px, 0.022 * px]);
        c.beginPath();
        c.moveTo(x - 0.055 * px, y);
        c.lineTo(x, y + RIBBON * px);
        c.lineTo(x + 0.055 * px, y);
        c.stroke();
        c.beginPath();
        c.arc(x, y + (RIBBON + DISC * 0.8) * px, DISC * px, 0, TAU);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = '#dfe6ff';
        let size = Math.min(0.074, box.h * 0.1) * px;
        let lines: string[];
        do {
          c.font = `700 ${size}px ${BODY}`;
          lines = wrap(c, b.title, box.w * px * 0.94);
          size -= 0.5;
        } while ((lines.length > 2 || lines.some((l) => c.measureText(l).width > box.w * px * 0.96)) && size > 8);
        lines.forEach((l, j) => c.fillText(l, x, y + (RIBBON + DISC * 1.8 + 0.075) * px + j * size * 1.12));
      });
    },
    { ry: Math.PI / 2, px: 250 },
  );
  for (const p of at) k.steel.box(0.06, 0.02, 0.02, MEDALS.x + 0.12, MEDALS.y + p.y, MEDALS.z - p.x, BRASS);
}

function star(points: number, outer: number, inner: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 ? inner : outer;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
}

export interface Honours {
  object: THREE.Group;
  /** Hang what the student has earned and paint their stamps. Cheap when nothing has changed. */
  show(p: Progress): void;
  /** how much there is on the wall: medals hung, and stamps of how many */
  readonly count: { medals: number; stamps: number; of: number };
  dispose(): void;
}

/** The parts that change: the medals and the stamp board. */
export function makeHonours(): Honours {
  const object = new THREE.Group();
  object.name = 'main-honours';
  const n = BADGES.length;
  const at = hooks(n);

  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b93b, metalness: 0.85, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.35 });
  const silk = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const drop = -(RIBBON + DISC * 0.8);
  const disc = place(new THREE.CylinderGeometry(DISC, DISC, 0.016, 28), 0, drop, 0.012, Math.PI / 2);
  const rim = place(new THREE.TorusGeometry(DISC, 0.009, 6, 28), 0, drop, 0.02);
  const raised = place(new THREE.ExtrudeGeometry(star(5, DISC * 0.72, DISC * 0.3), { depth: 0.012, bevelEnabled: false }), 0, drop, 0.02);
  const plain = [disc, rim, raised].map((g) => {
    const p = g.index ? g.toNonIndexed() : g;
    p.deleteAttribute('uv');
    return p;
  });
  const medal = new THREE.InstancedMesh(merge(plain), gold, Math.max(1, n));
  const bands = [-1, 1].map((s) => {
    const len = Math.hypot(RIBBON, 0.05);
    return place(new THREE.BoxGeometry(0.05, len, 0.006), s * 0.026, -RIBBON / 2, 0.012 + s * 0.002, 0, 0, s * -Math.atan2(0.05, RIBBON));
  });
  const ribbon = new THREE.InstancedMesh(merge(bands), silk, Math.max(1, n));
  medal.name = 'main-medals';
  ribbon.name = 'main-ribbons';
  medal.count = ribbon.count = 0;
  object.add(medal, ribbon);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * STAMPS.height) / STAMPS.width);
  const c = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paper = new THREE.MeshStandardMaterial({ map, color: 0xd8d8d8, roughness: 0.85 });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(STAMPS.width, STAMPS.height), paper);
  board.name = 'main-stamps';
  board.position.set(STAMPS.x + 0.09, STAMPS.y, STAMPS.z);
  board.rotation.y = Math.PI / 2;
  object.add(board);

  const count = { medals: 0, stamps: 0, of: EVERY.length };
  const colours = Object.values(HALL_COLOURS).map((h) => h.main);
  let last = '';
  const m = new THREE.Matrix4();
  const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  const colour = new THREE.Color();
  return {
    object,
    count,
    show(p) {
      const has = new Set(p.badges());
      const stamps = new Set(EVERY.filter((id) => p.stamped(id)));
      const key = `${[...has].sort().join()}|${[...stamps].join()}`;
      if (key === last) return;
      last = key;
      let i = 0;
      BADGES.forEach((b, j) => {
        if (!has.has(b.id)) return;
        m.copy(turn).setPosition(MEDALS.x + 0.12, MEDALS.y + at[j].y, MEDALS.z - at[j].x);
        medal.setMatrixAt(i, m);
        ribbon.setMatrixAt(i, m);
        ribbon.setColorAt(i, colour.set(colours[j % colours.length]).lerp(_white, 0.12));
        i += 1;
      });
      medal.count = ribbon.count = i;
      medal.instanceMatrix.needsUpdate = ribbon.instanceMatrix.needsUpdate = true;
      if (ribbon.instanceColor) ribbon.instanceColor.needsUpdate = true;
      medal.computeBoundingSphere();
      ribbon.computeBoundingSphere();
      count.medals = i;
      count.stamps = stamps.size;
      paintStamps(c, canvas.width, canvas.height, stamps);
      map.needsUpdate = true;
    },
    dispose() {
      medal.geometry.dispose();
      ribbon.geometry.dispose();
      medal.dispose();
      ribbon.dispose();
      board.geometry.dispose();
      for (const x of [gold, silk, paper]) x.dispose();
      map.dispose();
    },
  };
}
const _white = new THREE.Color(0xffffff);

/** The stamp board: a row for each part of the museum with a place for each of its stations. */
function paintStamps(c: C, w: number, h: number, stamps: Set<string>): void {
  c.fillStyle = '#e2d8c0';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#1b2768';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = `800 ${w * 0.06}px ${FONT}`;
  c.fillText('Your stamps', w * 0.04, h * 0.07);
  c.textAlign = 'right';
  c.font = `700 ${w * 0.04}px ${BODY}`;
  c.fillText(`${stamps.size} of ${EVERY.length}`, w * 0.96, h * 0.073);
  c.fillStyle = '#c79a45';
  c.fillRect(w * 0.04, h * 0.118, w * 0.92, h * 0.004);
  const rh = (h * 0.855) / PARTS.length;
  const most = Math.max(...PARTS.map((p) => p.stations.length));
  const x0 = w * 0.42;
  const step = Math.min(rh * 1.02, (w * 0.54) / most);
  const r = Math.min(rh, step) * 0.4;
  PARTS.forEach((p, i) => {
    const y = h * 0.13 + rh * (i + 0.5);
    const colour = HALL_COLOURS[p.id]?.dark ?? '#2f5a2c';
    c.fillStyle = colour;
    c.textAlign = 'left';
    let size = Math.min(rh * 0.6, w * 0.038);
    do {
      c.font = `800 ${size}px ${BODY}`;
      size -= 1;
    } while (c.measureText(p.short).width > w * 0.35 && size > 10);
    c.fillText(p.short, w * 0.04, y);
    p.stations.forEach((id, j) => {
      const x = x0 + step * (j + 0.5);
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      if (stamps.has(id)) {
        c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath();
        for (let a = 0; a < 10; a++) {
          const q = -Math.PI / 2 + (a * Math.PI) / 5;
          const s = a % 2 ? r * 0.3 : r * 0.68;
          c.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s);
        }
        c.closePath();
        c.fill();
        c.fillStyle = colour;
      } else {
        c.strokeStyle = '#5f594b';
        c.lineWidth = 4;
        c.setLineDash([5, 4]);
        c.stroke();
        c.setLineDash([]);
      }
    });
  });
}
