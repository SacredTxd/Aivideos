// One texture for every sign on the campus: the building's lettering, the gateway posters and name bands,
// the map on the totem and the finger signs. Each sign is a quad that points at its own patch.
import * as THREE from 'three';
import { place } from '../../../core/geo';
import { LAYOUT } from '../layout';
import type { Batch } from './kit';

export const FONT = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
export const BODY = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const W = 2048;
const H = 2048;

export interface Patch {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export const HALL_COLOURS: Record<string, { main: string; dark: string; light: string }> = {
  plane: { main: '#1c7f9c', dark: '#0f4c63', light: '#bfe6f0' },
  rocket: { main: '#c2512f', dark: '#7a2c18', light: '#ffd9c2' },
  ocean: { main: '#1d4f86', dark: '#0e2b52', light: '#bcd9f5' },
  body: { main: '#b02e55', dark: '#6b1630', light: '#f7cfdb' },
  chem: { main: '#5b49b5', dark: '#33287a', light: '#d9d3f5' },
  light: { main: '#96690a', dark: '#5c3f02', light: '#f5e3b3' },
  power: { main: '#4a5560', dark: '#252c33', light: '#d6dde3' },
  fair: { main: '#9b2fa5', dark: '#5c1763', light: '#f0cdf3' },
  mangrove: { main: '#636b1a', dark: '#3a400c', light: '#e3e8b8' },
  tcm: { main: '#7d4a2a', dark: '#472614', light: '#ecd9c4' },
  main: { main: '#3446a8', dark: '#1b2768', light: '#d3d9f7' },
  gate: { main: '#146b5a', dark: '#093f34', light: '#c4e9df' },
  aqua: { main: '#00687d', dark: '#003c49', light: '#bfe7ee' },
  hotel: { main: '#6f4b8b', dark: '#412858', light: '#e4d6ef' },
  camp: { main: '#2b2f6b', dark: '#14163c', light: '#cfd2ee' },
};

export class SignAtlas {
  readonly canvas = document.createElement('canvas');
  private c: CanvasRenderingContext2D;

  constructor() {
    this.canvas.width = W;
    this.canvas.height = H;
    this.c = this.canvas.getContext('2d')!;
  }

  /** Draw into a patch of the atlas (the context is moved and clipped to it) and get its UVs back. */
  patch(x: number, y: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): Patch {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw(c, w, h);
    c.restore();
    const e = 1.5; // stay clear of the neighbours when the texture is filtered
    return { u0: (x + e) / W, u1: (x + w - e) / W, v0: 1 - (y + h - e) / H, v1: 1 - (y + e) / H };
  }

  texture(): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(this.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
}

/** Add an upright sign quad to a batch. It faces +z before the turn about y. */
export function signQuad(batch: Batch, p: Patch, w: number, h: number, x: number, y: number, z: number, yaw: number): void {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) < 0.5 ? p.u0 : p.u1, uv.getY(i) < 0.5 ? p.v0 : p.v1);
  batch.add(place(g, x, y, z, 0, yaw, 0), 0xffffff, 'keep');
}

function fitText(c: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number, family = FONT): void {
  let s = size;
  do {
    c.font = `${weight} ${s}px ${family}`;
    s -= 2;
  } while (c.measureText(text).width > maxWidth && s > 10);
}

/** The building's name in pale letters on a see-through ground. */
export function drawLettering(c: CanvasRenderingContext2D, w: number, h: number): void {
  // an almost invisible white wash keeps the letter edges white where the texture is filtered
  c.fillStyle = 'rgba(255,255,255,0.004)';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#f6f1e4';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  fitText(c, 'SCIENCE CENTRE', 800, h * 0.92, w * 0.97);
  try {
    c.letterSpacing = '10px';
  } catch {}
  c.fillText('SCIENCE CENTRE', w / 2, h * 0.54);
}

function silhouette(c: CanvasRenderingContext2D, id: string, s: number): void {
  // simple generic shapes, drawn about the origin in a box roughly s wide
  c.beginPath();
  if (id === 'plane') {
    c.moveTo(-s * 0.5, s * 0.02);
    c.quadraticCurveTo(-s * 0.5, -s * 0.06, -s * 0.36, -s * 0.07);
    c.lineTo(s * 0.3, -s * 0.07);
    c.lineTo(s * 0.44, -s * 0.24);
    c.lineTo(s * 0.5, -s * 0.24);
    c.lineTo(s * 0.44, -s * 0.02);
    c.quadraticCurveTo(s * 0.5, s * 0.04, s * 0.3, s * 0.05);
    c.lineTo(-s * 0.36, s * 0.06);
    c.quadraticCurveTo(-s * 0.48, s * 0.06, -s * 0.5, s * 0.02);
    c.moveTo(-s * 0.12, s * 0.0);
    c.lineTo(s * 0.12, s * 0.22);
    c.lineTo(s * 0.2, s * 0.22);
    c.lineTo(s * 0.08, s * 0.0);
  } else if (id === 'rocket') {
    c.moveTo(0, -s * 0.5);
    c.quadraticCurveTo(s * 0.13, -s * 0.3, s * 0.1, -s * 0.05);
    c.lineTo(s * 0.1, s * 0.3);
    c.lineTo(s * 0.24, s * 0.46);
    c.lineTo(s * 0.1, s * 0.42);
    c.lineTo(-s * 0.1, s * 0.42);
    c.lineTo(-s * 0.24, s * 0.46);
    c.lineTo(-s * 0.1, s * 0.3);
    c.lineTo(-s * 0.1, -s * 0.05);
    c.quadraticCurveTo(-s * 0.13, -s * 0.3, 0, -s * 0.5);
  } else {
    c.ellipse(0, s * 0.06, s * 0.46, s * 0.15, 0, 0, Math.PI * 2);
    c.rect(-s * 0.1, -s * 0.2, s * 0.22, s * 0.16);
    c.rect(-s * 0.02, -s * 0.34, s * 0.03, s * 0.16);
    c.moveTo(s * 0.42, s * 0.06);
    c.lineTo(s * 0.54, -s * 0.06);
    c.lineTo(s * 0.54, s * 0.18);
  }
  c.fill();
}

/** A site hoarding poster: the hall's name, "Opening soon" and a plain silhouette. */
export function drawPoster(id: string, name: string) {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    const col = HALL_COLOURS[id];
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, col.main);
    g.addColorStop(1, col.dark);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // large faint silhouette on the right
    c.save();
    c.translate(w * 0.74, h * 0.44);
    c.fillStyle = 'rgba(255,255,255,0.2)';
    silhouette(c, id, h * 0.72);
    c.restore();
    c.fillStyle = col.light;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `700 ${h * 0.07}px ${BODY}`;
    c.fillText('SCIENCE CENTRE', w * 0.06, h * 0.2);
    c.fillStyle = '#ffffff';
    fitText(c, name, 800, h * 0.21, w * 0.6);
    c.fillText(name, w * 0.06, h * 0.47);
    c.fillStyle = '#ffd34d';
    fitText(c, 'Opening soon', 800, h * 0.13, w * 0.55);
    c.fillText('Opening soon', w * 0.06, h * 0.66);
    // hazard band along the foot
    c.fillStyle = '#f2c230';
    c.fillRect(0, h * 0.86, w, h * 0.14);
    c.fillStyle = '#1d2026';
    for (let x = -h * 0.14; x < w; x += h * 0.2) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x + h * 0.14, h * 0.86);
      c.lineTo(x + h * 0.24, h * 0.86);
      c.lineTo(x + h * 0.1, h);
      c.fill();
    }
  };
}

/** The name band over a gateway. */
export function drawBand(id: string, name: string) {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = HALL_COLOURS[id].main;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, name.toUpperCase(), 800, h * 0.62, w * 0.9);
    c.fillText(name.toUpperCase(), w / 2, h * 0.55);
  };
}

/** A finger sign's face. */
export function drawFinger(label: string) {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f4f0e4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fitText(c, label, 700, h * 0.62, w * 0.9);
    c.fillText(label, w / 2, h * 0.55);
  };
}

/** The plan of the whole museum for the totem. southUp turns it so that what lies ahead of the reader is at the top. */
export function drawMap(southUp: boolean) {
  return (c: CanvasRenderingContext2D, w: number, h: number): void => {
    const L = LAYOUT;
    c.fillStyle = '#f3efe2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h * 0.115);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.062}px ${FONT}`;
    c.fillText('You are here', w / 2, h * 0.062);

    // everything the museum stands on, with a margin
    const B = L.bounds;
    const all = [B, ...L.halls.map((g) => g.area)];
    const ext = { minX: Math.min(...all.map((a) => a.minX)) - 4, maxX: Math.max(...all.map((a) => a.maxX)) + 4, minZ: Math.min(...all.map((a) => a.minZ)) - 4, maxZ: Math.max(...all.map((a) => a.maxZ)) + 4 };
    const top = h * 0.13;
    const mh = h * 0.585;
    const k = Math.min((w * 0.94) / (ext.maxX - ext.minX), mh / (ext.maxZ - ext.minZ));
    const cx = w / 2;
    const cy = top + mh / 2;
    const midX = (ext.minX + ext.maxX) / 2;
    const midZ = (ext.minZ + ext.maxZ) / 2;
    const s = southUp ? -1 : 1;
    const px = (x: number) => cx + s * (x - midX) * k;
    const pz = (z: number) => cy + s * (z - midZ) * k;
    const rect = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, fill: string) => {
      c.fillStyle = fill;
      c.fillRect(Math.min(px(r.minX), px(r.maxX)), Math.min(pz(r.minZ), pz(r.maxZ)), Math.abs(px(r.maxX) - px(r.minX)), Math.abs(pz(r.maxZ) - pz(r.minZ)));
    };
    // land, and the sea west of the quay
    rect(ext, '#dfe6cf');
    rect({ ...ext, maxX: L.quayX }, '#bcd6e6');
    rect(B, '#b9d3a0');
    const paths = [L.promenade, L.mainPath, L.southWalk, ...L.north.paths, L.north.concourse, L.north.avenue];
    for (const r of paths) rect(r, '#e2cfae');
    rect(L.plaza, '#d9d3c5');
    rect(L.garden, '#7fae62');
    rect(L.playground, '#d98f6c');
    // every hall and outdoor part in its colour, with its number from the key
    c.font = `800 ${h * 0.036}px ${FONT}`;
    L.halls.forEach((g, i) => {
      rect(g.area, HALL_COLOURS[g.id].main);
      c.fillStyle = '#ffffff';
      c.fillText(String(i + 1), px((g.area.minX + g.area.maxX) / 2), pz((g.area.minZ + g.area.maxZ) / 2) + 1);
    });
    // you are here
    c.fillStyle = '#d6332a';
    c.beginPath();
    c.arc(px(L.totem.x), pz(L.totem.z), h * 0.013, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.5;
    c.stroke();

    // key: three columns, numbered like the plan
    const keyTop = top + mh + h * 0.04;
    const rows = Math.ceil(L.halls.length / 3);
    c.textAlign = 'left';
    L.halls.forEach((g, i) => {
      const x = w * (0.03 + 0.325 * Math.floor(i / rows));
      const y = keyTop + (i % rows) * h * 0.047;
      c.fillStyle = HALL_COLOURS[g.id].main;
      c.beginPath();
      c.arc(x + h * 0.017, y, h * 0.017, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = `800 ${h * 0.024}px ${FONT}`;
      c.fillText(String(i + 1), x + h * 0.017, y + 1);
      c.fillStyle = '#14213a';
      c.textAlign = 'left';
      fitText(c, g.short, 700, h * 0.027, w * 0.235, BODY);
      c.fillText(g.short, x + h * 0.045, y + 1);
    });
  };
}
