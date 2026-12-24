// What the two chromatography benches share: a sheet that is painted as the experiment goes on (the paper, or the
// coated side of a thin plate), the pencil, the pen, the fine glass tubes that spot the samples, the little bottles
// they stand in, a tall glass jar and a ruler.
//
// Sheets are measured in real centimetres. `unit` is how many metres of the scene one of them takes: these benches
// are drawn about four times life size, so that a spot a few millimetres across can be seen.
import * as THREE from 'three';
import { place, tint } from '../../core/geo';
import { type Profile, type Shape, type Vessel, glassy, ink, lathe, rod } from './glassware';

/** A flat sheet with a painted face. Its origin is the middle of its bottom edge. */
export class Sheet {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly g: CanvasRenderingContext2D;
  readonly map: THREE.CanvasTexture;
  private readonly canvas = document.createElement('canvas');

  /** width and height in real centimetres; `px` pixels to each */
  constructor(readonly w: number, readonly h: number, readonly unit: number, readonly px = 52) {
    this.canvas.width = Math.round(w * px);
    this.canvas.height = Math.round(h * px);
    this.g = this.canvas.getContext('2d')!;
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * unit, h * unit).translate(0, (h * unit) / 2, 0), new THREE.MeshBasicMaterial({ map: this.map, side: THREE.DoubleSide, toneMapped: false }));
  }

  /** the pixel column of a place `cm` right of the middle, and the pixel row of one `cm` above the bottom edge */
  X(cm: number): number {
    return (cm / this.w + 0.5) * this.canvas.width;
  }
  Y(cm: number): number {
    return (1 - cm / this.h) * this.canvas.height;
  }

  /** A soft round spot of dye, laid over what is there as one ink lies over another. Its radii are in cm. */
  spot(x: number, y: number, r: number, colour: string, strength = 1, tall = 1): void {
    const { g, px } = this;
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = strength;
    g.translate(this.X(x), this.Y(y));
    g.scale(1, tall);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r * px);
    f.addColorStop(0, colour);
    f.addColorStop(0.72, colour);
    f.addColorStop(1, '#ffffff');
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, r * px, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /** a line from (x0, y0) to (x1, y1), in cm */
  line(x0: number, y0: number, x1: number, y1: number, colour: string, width: number, dash: number[] = []): void {
    const g = this.g;
    g.save();
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.setLineDash(dash);
    g.beginPath();
    g.moveTo(this.X(x0), this.Y(y0));
    g.lineTo(this.X(x1), this.Y(y1));
    g.stroke();
    g.restore();
  }

  text(t: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = 'center'): void {
    const g = this.g;
    g.font = `700 ${size * this.px}px ${ink.text}`;
    g.fillStyle = colour;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, this.X(x), this.Y(y));
  }

  refresh(): void {
    this.map.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.map.dispose();
  }
}

/** The length of the pencil and the pen. Each has its origin at its point and stands up from it. */
export const TOOL = 0.34;
export const pencil = (): Shape => ({
  solid: [
    tint(rod([0, 0, 0], [0, 0.016, 0], 0.001, 8, 0.0035), 0x3a3d42),
    tint(rod([0, 0.015, 0], [0, 0.046, 0], 0.0035, 8, 0.0115), 0xe2bd8a),
    tint(rod([0, 0.046, 0], [0, TOOL - 0.03, 0], 0.0115, 6), 0xf0b323),
    tint(rod([0, TOOL - 0.03, 0], [0, TOOL - 0.018, 0], 0.012, 8), 0xb9c0c7),
    tint(rod([0, TOOL - 0.018, 0], [0, TOOL, 0], 0.0112, 8), 0xd9727c),
  ],
});
export const pen = (): Shape => ({
  solid: [
    tint(rod([0, 0, 0], [0, 0.03, 0], 0.002, 8, 0.008), 0xc3c9cf),
    tint(rod([0, 0.03, 0], [0, 0.2, 0], 0.0115, 12), 0x1f4fbf),
    tint(rod([0, 0.2, 0], [0, TOOL - 0.01, 0], 0.0125, 12), 0x18357f),
    tint(rod([0, TOOL - 0.01, 0], [0, TOOL, 0], 0.0125, 12, 0.008), 0x18357f),
    tint(place(new THREE.BoxGeometry(0.005, 0.09, 0.006), 0, 0.25, 0.015), 0xc3c9cf),
  ],
});

/** A capillary tube, with some of the sample in its lower end. Its origin is its lower tip. */
export const TUBE = 0.21;
export const capillary = (colour: number): Shape => ({
  clear: [glassy(rod([0, 0, 0], [0, TUBE, 0], 0.0062, 8), 0xa9c6d4, 0.42), glassy(rod([0, 0.002, 0], [0, 0.085, 0], 0.0035, 6), colour, 0.95)],
});

/** A squat sample bottle, opaque, so that it can stand in the hall's batches. A tube's tip stands `well` above its base. */
export const BOTTLE = { r: 0.044, h: 0.092, well: 0.02 } as const;
export const bottle = (colour: number): THREE.BufferGeometry =>
  tint(lathe([[0, 0], [BOTTLE.r - 0.004, 0], [BOTTLE.r, 0.006], [BOTTLE.r, 0.062], [0.024, 0.076], [0.024, BOTTLE.h], [0.012, BOTTLE.h], [0.012, 0.07]], 18), colour);

/** A tall glass jar: `r` and `h` are its outer radius and height. */
export function jar(r: number, h: number, seg = 30): Shape {
  const pts: Profile = [[0, 0.004], [r - 0.008, 0], [r, 0.01], [r, h - 0.014], [r + 0.008, h]];
  return { clear: [glassy(lathe(pts, seg))] };
}
export const jarInside = (r: number, h: number): Vessel => ({ floor: 0.008, rim: h - 0.02, radius: () => r - 0.006 });

/** Paint a ruler: a sheet `w` cm wide whose zero is `zero` cm above its bottom edge, marked in cm and mm. */
export function paintRuler(s: Sheet, zero: number, to: number): void {
  const g = s.g;
  g.fillStyle = '#fbeec2';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.strokeStyle = '#7a5a1c';
  g.lineWidth = 4;
  g.strokeRect(2, 2, g.canvas.width - 4, g.canvas.height - 4);
  const edge = s.w / 2;
  for (let i = 0; i <= to * 10; i++) {
    const long = i % 10 === 0 ? 0.62 : i % 5 === 0 ? 0.42 : 0.24;
    s.line(edge - long, zero + i / 10, edge, zero + i / 10, '#14213a', i % 10 === 0 ? 3.4 : 1.8);
  }
  for (let c = 0; c <= to; c++) s.text(String(c), edge - 0.98, zero + c, 0.56, '#14213a');
  s.text('cm', edge - 1.0, zero + to + 0.62, 0.42, '#7a5a1c');
  s.refresh();
}
