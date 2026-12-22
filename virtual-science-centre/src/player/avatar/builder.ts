// Builds one skinned mesh out of simple shapes: lofted tubes, ellipsoids and thin tubes along a path.
// Every vertex carries a colour, a roughness and up to four bone weights, so a whole character is one draw call.
import * as THREE from 'three';

/** bone index and weight pairs */
export type W = [number, number][];
export type ColourAt = THREE.Color | ((angle: number) => THREE.Color);
export type WeightsAt = W | ((angle: number, p: THREE.Vector3) => W);

export interface Ring {
  /** centre */
  c: THREE.Vector3;
  /** the two half-axes of the cross-section, already scaled. Angle 0 points along u, a quarter turn along v. */
  u: THREE.Vector3;
  v: THREE.Vector3;
  colour: ColourAt;
  w: WeightsAt;
  rough?: number;
  /** superellipse power: 2 is an ellipse, more is boxier */
  n?: number;
  /** no faces between this ring and the next: put two rings in one place for a sharp colour edge or a hem */
  gap?: boolean;
  /** last adjustment of each point */
  warp?: (p: THREE.Vector3, angle: number) => void;
  /** the angles to put points at, for a sheet that does not go all the way round; every ring needs as many */
  angles?: number[];
}

export interface LoftOptions {
  seg?: number;
  /** close the first or last ring with a fan: true = at the ring centre, or give the tip */
  capStart?: THREE.Vector3 | boolean;
  capEnd?: THREE.Vector3 | boolean;
  /** join the last ring back to the first (rings, frames) */
  closed?: boolean;
  /** by default the faces are turned to point away from the shape's middle; set to force them */
  flip?: boolean;
  rough?: number;
}

const tmp = new THREE.Vector3();
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

export class MeshBuilder {
  private pos: number[] = [];
  private col: number[] = [];
  private rough: number[] = [];
  private skinI: number[] = [];
  private skinW: number[] = [];
  private idx: number[] = [];
  private group: number[] = [];
  private groups = 0;

  get triangles(): number {
    return this.idx.length / 3;
  }

  private vertex(p: THREE.Vector3, colour: THREE.Color, rough: number, w: W, group: number): number {
    const i = this.pos.length / 3;
    this.pos.push(p.x, p.y, p.z);
    this.col.push(colour.r, colour.g, colour.b);
    this.rough.push(rough);
    const top = [...w].filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((s, x) => s + x[1], 0) || 1;
    for (let k = 0; k < 4; k++) {
      this.skinI.push(top[k]?.[0] ?? 0);
      this.skinW.push(top[k] ? top[k][1] / sum : 0);
    }
    this.group.push(group);
    return i;
  }

  /** A tube through a list of rings. */
  loft(rings: Ring[], o: LoftOptions = {}): void {
    const open = !!rings[0].angles;
    const seg = rings[0].angles?.length ?? o.seg ?? 12;
    const group = this.groups++;
    const firstIndex = this.idx.length;
    const starts: number[] = [];
    const centre = new THREE.Vector3();
    for (const r of rings) {
      starts.push(this.pos.length / 3);
      const e = 2 / (r.n ?? 2);
      for (let j = 0; j < seg; j++) {
        const a = r.angles ? r.angles[j] : (j / seg) * Math.PI * 2;
        const cs = Math.cos(a);
        const sn = Math.sin(a);
        const ku = Math.sign(cs) * Math.abs(cs) ** e;
        const kv = Math.sign(sn) * Math.abs(sn) ** e;
        tmp.copy(r.c).addScaledVector(r.u, ku).addScaledVector(r.v, kv);
        r.warp?.(tmp, a);
        const colour = typeof r.colour === 'function' ? r.colour(a) : r.colour;
        const w = typeof r.w === 'function' ? r.w(a, tmp) : r.w;
        this.vertex(tmp, colour, r.rough ?? o.rough ?? 0.85, w, group);
      }
      centre.add(r.c);
    }
    centre.divideScalar(rings.length);
    const band = (a: number, b: number) => {
      for (let j = 0; j < (open ? seg - 1 : seg); j++) {
        const k = (j + 1) % seg;
        this.idx.push(a + j, a + k, b + j, a + k, b + k, b + j);
      }
    };
    for (let i = 0; i + 1 < rings.length; i++) if (!rings[i].gap) band(starts[i], starts[i + 1]);
    if (o.closed) band(starts[rings.length - 1], starts[0]);
    const cap = (ring: Ring, start: number, at: THREE.Vector3 | boolean, first: boolean) => {
      const p = at === true ? ring.c : (at as THREE.Vector3);
      const colour = typeof ring.colour === 'function' ? ring.colour(0) : ring.colour;
      const w = typeof ring.w === 'function' ? ring.w(0, p) : ring.w;
      const tip = this.vertex(p, colour, ring.rough ?? o.rough ?? 0.85, w, group);
      for (let j = 0; j < seg; j++) {
        const k = (j + 1) % seg;
        if (first) this.idx.push(tip, start + k, start + j);
        else this.idx.push(tip, start + j, start + k);
      }
    };
    if (o.capStart) cap(rings[0], starts[0], o.capStart, true);
    if (o.capEnd) cap(rings[rings.length - 1], starts[rings.length - 1], o.capEnd, false);

    // turn the faces outwards: the signed volume about the middle of the shape must be positive
    let flip = o.flip;
    if (flip === undefined) {
      let vol = 0;
      for (let i = firstIndex; i < this.idx.length; i += 3) {
        const a = this.idx[i] * 3;
        const b = this.idx[i + 1] * 3;
        const c = this.idx[i + 2] * 3;
        tmp.set(this.pos[a], this.pos[a + 1], this.pos[a + 2]).sub(centre);
        tmpA.set(this.pos[b], this.pos[b + 1], this.pos[b + 2]).sub(centre);
        tmpB.set(this.pos[c], this.pos[c + 1], this.pos[c + 2]).sub(centre);
        vol += tmp.dot(tmpA.cross(tmpB));
      }
      flip = vol < 0;
    }
    if (flip)
      for (let i = firstIndex; i < this.idx.length; i += 3) {
        const t = this.idx[i + 1];
        this.idx[i + 1] = this.idx[i + 2];
        this.idx[i + 2] = t;
      }
  }

  /** An ellipsoid. radii are along the local x, y and z axes; rot turns it. */
  ellipsoid(c: THREE.Vector3, radii: [number, number, number], colour: ColourAt, w: WeightsAt, o: { seg?: number; rings?: number; rot?: THREE.Euler; rough?: number } = {}): void {
    const q = new THREE.Quaternion().setFromEuler(o.rot ?? new THREE.Euler());
    const X = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const Y = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const Z = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const n = o.rings ?? 6;
    const rings: Ring[] = [];
    for (let i = 1; i < n; i++) {
      const phi = (i / n) * Math.PI;
      const s = Math.sin(phi);
      rings.push({ c: c.clone().addScaledVector(Y, -Math.cos(phi) * radii[1]), u: Z.clone().multiplyScalar(radii[2] * s), v: X.clone().multiplyScalar(radii[0] * s), colour, w });
    }
    this.loft(rings, { seg: o.seg ?? 10, capStart: c.clone().addScaledVector(Y, -radii[1]), capEnd: c.clone().addScaledVector(Y, radii[1]), rough: o.rough });
  }

  /** A thin tube along a path. flat squashes it across its second axis; up is the rough direction of that axis. */
  tube(points: THREE.Vector3[], radius: number | ((t: number) => number), colour: ColourAt, w: WeightsAt, o: { seg?: number; closed?: boolean; flat?: number; up?: THREE.Vector3; rough?: number } = {}): void {
    const n = points.length;
    const rings: Ring[] = [];
    const normal = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = points[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const b = points[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      tangent.subVectors(b, a).normalize();
      if (i === 0) {
        normal.copy(o.up ?? new THREE.Vector3(0, 1, 0));
        if (Math.abs(normal.dot(tangent)) > 0.95) normal.set(1, 0, 0);
      }
      normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
      const r = typeof radius === 'function' ? radius(n > 1 ? i / (n - 1) : 0) : radius;
      const side = new THREE.Vector3().crossVectors(tangent, normal);
      rings.push({ c: points[i].clone(), u: normal.clone().multiplyScalar(r * (o.flat ?? 1)), v: side.multiplyScalar(r), colour, w });
    }
    this.loft(rings, { seg: o.seg ?? 6, closed: o.closed, capStart: !o.closed, capEnd: !o.closed, rough: o.rough });
  }

  build(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('aRough', new THREE.Float32BufferAttribute(this.rough, 1));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinI, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinW, 4));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    // rings doubled for a colour edge share a place: give them one normal so the shading stays smooth
    const nrm = geo.getAttribute('normal') as THREE.BufferAttribute;
    const seen = new Map<string, number[]>();
    for (let i = 0; i < this.group.length; i++) {
      const key = `${this.group[i]}:${Math.round(this.pos[i * 3] * 2e4)}:${Math.round(this.pos[i * 3 + 1] * 2e4)}:${Math.round(this.pos[i * 3 + 2] * 2e4)}`;
      const list = seen.get(key);
      if (list) list.push(i);
      else seen.set(key, [i]);
    }
    for (const list of seen.values()) {
      if (list.length < 2) continue;
      tmp.set(0, 0, 0);
      for (const i of list) tmp.add(tmpA.fromBufferAttribute(nrm, i));
      tmp.normalize();
      for (const i of list) nrm.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }
}
