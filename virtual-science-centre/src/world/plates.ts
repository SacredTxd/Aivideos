// Printed plates: the labels, scales, dial faces and boards of a hall.
import * as THREE from 'three';
import { pack, Painted, type Stroke } from '../core/painted';

/**
 * Printed plates: labels, scales and dial faces, all on one texture and drawn as one mesh.
 * Leave pixels clear to cut a plate to a shape (a round dial).
 */
export class Plates {
  /** When set, every plate added is moved by this first (an exhibit being built at its anchor). */
  xf: THREE.Matrix4 | null = null;
  private all: { w: number; h: number; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void; quad: THREE.BufferGeometry }[] = [];

  /** `size` is the most the sheet may be wide, in pixels; `fine` the pixels for each metre of a plate that does not say. */
  constructor(readonly name: string, private readonly size = 2048, private readonly fine = 420) {}

  /**
   * Add a plate `width` x `height` metres, centred at `at`, facing +z before the turns (rx tips it back, then ry
   * turns it). `draw` paints it on a canvas w x h pixels, at about `px` pixels per metre. It is called later, when the plate is about to be seen, and again whenever the student comes back after a long time: it
   * has to paint the same each time, so it must not use a variable that changes after this call.
   */
  add(width: number, height: number, at: [number, number, number], draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: { ry?: number; rx?: number; px?: number } = {}): void {
    const px = o.px ?? this.fine;
    const w = Math.min(this.size, Math.max(8, Math.ceil(width * px)));
    const h = Math.min(this.size, Math.max(8, Math.ceil(height * px)));
    const quad = new THREE.PlaneGeometry(width, height).toNonIndexed();
    if (o.rx) quad.rotateX(o.rx);
    if (o.ry) quad.rotateY(o.ry);
    quad.translate(...at);
    if (this.xf) quad.applyMatrix4(this.xf);
    this.all.push({ w, h, draw, quad });
  }

  build(): THREE.Mesh | null {
    if (!this.all.length) return null;
    const sheet = pack(this.all, this.size);
    const pos: number[] = [];
    const nor: number[] = [];
    const uvs: number[] = [];
    const strokes: Stroke[] = [];
    // stay clear of the neighbours when the texture is filtered
    const e = 1;
    this.all.forEach(({ w, h, draw, quad }, i) => {
      const place = sheet.at[i];
      if (!place) return console.warn(`The plate texture of ${this.name} is full; a plate was left blank`);
      const [x, y] = place;
      strokes.push((c) => {
        c.save();
        c.translate(x, y);
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        try {
          draw(c, w, h);
        } finally {
          c.restore();
        }
      });
      const [p, n, t] = [quad.attributes.position, quad.attributes.normal, quad.attributes.uv];
      for (let j = 0; j < p.count; j++) {
        pos.push(p.getX(j), p.getY(j), p.getZ(j));
        nor.push(n.getX(j), n.getY(j), n.getZ(j));
        uvs.push((x + e + t.getX(j) * (w - 2 * e)) / sheet.width, 1 - (y + h - e - t.getY(j) * (h - 2 * e)) / sheet.height);
      }
      quad.dispose();
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const picture = new Painted(this.name, sheet.width, sheet.height, strokes);
    const paint = new THREE.MeshStandardMaterial({ map: picture.texture, alphaTest: 0.5, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // words are read from the finer copy of the texture: on a small screen the usual choice leaves them soft
    paint.onBeforeCompile = (s) => void (s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.7 )')));
    paint.customProgramCacheKey = () => 'plates';
    const mesh = new THREE.Mesh(g, paint);
    mesh.name = this.name;
    mesh.receiveShadow = true;
    picture.on(mesh);
    this.all = [];
    return mesh;
  }
}
