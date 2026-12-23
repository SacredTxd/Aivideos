// Printed plates on a small texture that belongs to one exhibit.
// The power hall's shared plate texture was already nearly full with the hall's own signs and the first three
// exhibits, so the four stations along its walls each bring a texture of their own. It is used like the hall's
// plates: add each plate, then build() once and add the mesh to the exhibit's own object. It costs one draw
// call, and only while the exhibit is in view.
import * as THREE from 'three';

export class OwnPlates {
  private canvas = document.createElement('canvas');
  private c: CanvasRenderingContext2D;
  private x = 0;
  private y = 0;
  private row = 0;
  private pos: number[] = [];
  private nor: number[] = [];
  private uvs: number[] = [];
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;

  constructor(readonly name: string, private width = 1024, private height = 512) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.c = this.canvas.getContext('2d')!;
  }

  /**
   * Add a plate `width` x `height` metres, centred at `at` in the exhibit's own space, facing +z before the
   * turns (rx tips it back, then ry turns it). `draw` paints it on a canvas w x h pixels, at about `px` pixels
   * per metre (300 if left out).
   */
  add(width: number, height: number, at: [number, number, number], draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: { ry?: number; rx?: number; px?: number } = {}): void {
    const px = o.px ?? 300;
    const w = Math.min(this.width, Math.max(8, Math.ceil(width * px)));
    const h = Math.min(this.height, Math.max(8, Math.ceil(height * px)));
    if (this.x + w > this.width) {
      this.x = 0;
      this.y += this.row + 2;
      this.row = 0;
    }
    if (this.y + h > this.height) {
      console.warn(`The plate texture of ${this.name} is full; a plate was left blank`);
      return;
    }
    const c = this.c;
    c.save();
    c.translate(this.x, this.y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw(c, w, h);
    c.restore();
    const e = 1;
    const u0 = (this.x + e) / this.width;
    const u1 = (this.x + w - e) / this.width;
    const v0 = 1 - (this.y + h - e) / this.height;
    const v1 = 1 - (this.y + e) / this.height;
    this.x += w + 2;
    this.row = Math.max(this.row, h);

    const g = new THREE.PlaneGeometry(width, height).toNonIndexed();
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    g.translate(...at);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.uvs.push(u0 + t.getX(i) * (u1 - u0), v0 + t.getY(i) * (v1 - v0));
    }
    g.dispose();
  }

  /** The plates as one mesh, to be added to the exhibit. Null if there are none. */
  build(): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.mesh.name = this.name;
    this.pos = this.nor = this.uvs = [];
    return this.mesh;
  }

  dispose(): void {
    if (!this.mesh) return;
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
    this.mesh = null;
  }
}
