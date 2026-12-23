// Many small solid things that move by themselves, drawn as one mesh. Each part is a list of tinted pieces built
// round its own origin; placing a part rewrites only its own corners, so a knob, a wheel, a card on a rail and a
// spare block cost one draw call between them. For parts of a few hundred corners that move now and then.
import * as THREE from 'three';
import { merge, place, tint } from '../../../../core/geo';

/** A tinted box, round bar and ball, for building parts from. */
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number, rx = 0, ry = 0, rz = 0): THREE.BufferGeometry =>
  tint(place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), colour);
export const rod = (r: number, h: number, x: number, y: number, z: number, colour: number, rx = 0, rz = 0, sides = 12): THREE.BufferGeometry =>
  tint(place(new THREE.CylinderGeometry(r, r, h, sides), x, y, z, rx, 0, rz), colour);
export const ball = (r: number, x: number, y: number, z: number, colour: number): THREE.BufferGeometry => tint(place(new THREE.SphereGeometry(r, 12, 8), x, y, z), colour);
/** a square bar from one point to another */
export const bar = (a: [number, number, number], b: [number, number, number], thick: number, colour: number): THREE.BufferGeometry => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.BoxGeometry(thick, d.length(), thick);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return tint(g, colour);
};

export interface Pose {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  /** 0 hides the part */
  scale?: number;
}

export class Movers {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly from: number[] = [];
  private readonly count: number[] = [];
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly last: string[] = [];

  /** `reach`: the middle and radius of a ball that holds every part wherever it goes, so that the mesh can be left out when it is off the screen. */
  constructor(parts: THREE.BufferGeometry[][], reach: { at: [number, number, number]; radius: number }, material: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    const flat = parts.map((list) =>
      merge(
        list.map((g) => {
          const bare = g.index ? g.toNonIndexed() : g;
          // plain colours only: cut-out shapes and boxes then have the same attributes
          bare.deleteAttribute('uv');
          return bare;
        }),
      ),
    );
    let at = 0;
    for (const g of flat) {
      this.from.push(at);
      this.count.push(g.attributes.position.count);
      at += g.attributes.position.count;
    }
    const all = merge(flat);
    this.pos = (all.attributes.position.array as Float32Array).slice();
    this.nor = (all.attributes.normal.array as Float32Array).slice();
    (all.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    (all.attributes.normal as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    all.boundingSphere = new THREE.Sphere(new THREE.Vector3(...reach.at), reach.radius);
    for (const g of flat) g.dispose();
    this.mesh = new THREE.Mesh(all, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15, ...material }));
  }

  /** Put a part somewhere: a place, a turn (x, then y, then z angles, as THREE.Euler) and a size. */
  set(part: number, pose: Pose): void {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1 } = pose;
    const key = `${x},${y},${z},${rx},${ry},${rz},${scale}`;
    if (this.last[part] === key) return;
    this.last[part] = key;
    this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.setScalar(scale));
    const e = this.m.elements;
    const P = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const N = this.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    const to = P.array as Float32Array;
    const tn = N.array as Float32Array;
    const a = this.from[part] * 3;
    const b = a + this.count[part] * 3;
    const k = scale || 1;
    for (let i = a; i < b; i += 3) {
      const px = this.pos[i];
      const py = this.pos[i + 1];
      const pz = this.pos[i + 2];
      to[i] = e[0] * px + e[4] * py + e[8] * pz + e[12];
      to[i + 1] = e[1] * px + e[5] * py + e[9] * pz + e[13];
      to[i + 2] = e[2] * px + e[6] * py + e[10] * pz + e[14];
      const nx = this.nor[i];
      const ny = this.nor[i + 1];
      const nz = this.nor[i + 2];
      tn[i] = (e[0] * nx + e[4] * ny + e[8] * nz) / k;
      tn[i + 1] = (e[1] * nx + e[5] * ny + e[9] * nz) / k;
      tn[i + 2] = (e[2] * nx + e[6] * ny + e[10] * nz) / k;
    }
    P.needsUpdate = true;
    N.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Unseen boxes for the hand to find, where the thing itself is part of a bigger mesh. Layer 1 is never drawn. */
export class Grips {
  private readonly geo = new THREE.BoxGeometry(1, 1, 1);
  private readonly mat = new THREE.MeshBasicMaterial();

  constructor(private readonly parent: THREE.Object3D) {}

  add(w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.Mesh {
    const mesh = new THREE.Mesh(this.geo, this.mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.layers.set(1);
    this.parent.add(mesh);
    return mesh;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}

/** A printed label in the hall's style: a dark plate with a title and a smaller line under it. */
export const label =
  (title: string, sub = '', o: { dark?: string; ink?: string; soft?: string; font?: string; body?: string } = {}) =>
  (c: CanvasRenderingContext2D, w: number, h: number): void => {
    const { dark = '#101116', ink = '#ffffff', soft = '#f5e3b3', font = 'sans-serif', body = 'sans-serif' } = o;
    c.fillStyle = dark;
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * (sub ? 0.4 : 0.56)}px ${font}`;
    c.fillText(title, w / 2, h * (sub ? 0.36 : 0.54), w * 0.94);
    if (sub) {
      c.font = `600 ${h * 0.22}px ${body}`;
      c.fillStyle = soft;
      c.fillText(sub, w / 2, h * 0.76, w * 0.94);
    }
  };
