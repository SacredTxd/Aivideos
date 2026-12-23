// Flat strips of light and paint, redrawn as often as an experiment likes, in one draw call: beams on a bench, a
// band of colours on a card, a vibrating string and the shape it sweeps. Each corner has its own colour and its
// own cover: 0 adds its light to what is behind it, 1 paints over it.
import * as THREE from 'three';

type P3 = readonly [number, number, number];

export class Strips {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private n = 0;

  /** `reach`: the middle and radius of a ball that holds everything drawn, so that the mesh can be left out when it is off the screen */
  constructor(private readonly max: number, reach: { at: [number, number, number]; radius: number }, order = 4) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 4 * 3);
    this.col = new Float32Array(max * 4 * 4);
    const index = new Uint16Array(max * 6);
    for (let i = 0; i < max; i++) index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...reach.at), reach.radius);
    g.setDrawRange(0, 0);
    const m = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.renderOrder = order;
  }

  begin(): void {
    this.n = 0;
  }

  /** Four corners in order round the strip. The first two take colour `a`, the last two colour `b`; `level` dims them and `cover` hides what is behind. */
  quad(p0: P3, p1: P3, p2: P3, p3: P3, a: THREE.Color, b: THREE.Color = a, level = 1, cover = 0, levelB = level, coverB = cover): void {
    if (this.n >= this.max) return;
    const i = this.n * 12;
    this.pos.set(p0, i);
    this.pos.set(p1, i + 3);
    this.pos.set(p2, i + 6);
    this.pos.set(p3, i + 9);
    const c = this.n * 16;
    for (let k = 0; k < 4; k++) {
      const from = k < 2 ? a : b;
      const l = k < 2 ? level : levelB;
      this.col[c + k * 4] = from.r * l;
      this.col[c + k * 4 + 1] = from.g * l;
      this.col[c + k * 4 + 2] = from.b * l;
      this.col[c + k * 4 + 3] = k < 2 ? cover : coverB;
    }
    this.n++;
  }

  /** A flat strip lying on a level surface, from one point to another. */
  level(x0: number, z0: number, x1: number, z1: number, y: number, wide: number, a: THREE.Color, level = 1, cover = 0): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const l = Math.hypot(dx, dz);
    if (l < 1e-6) return;
    const nx = (-dz / l) * (wide / 2);
    const nz = (dx / l) * (wide / 2);
    this.quad([x0 + nx, y, z0 + nz], [x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz], a, a, level, cover);
  }

  end(): void {
    const g = this.mesh.geometry;
    g.setDrawRange(0, this.n * 6);
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
