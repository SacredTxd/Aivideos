// What flies about while a tool works: crumbs of tartar, decay or enamel, and the fine spray of the cooling water.
import * as THREE from 'three';
import type { Look } from './look';

const CRUMBS = 170;
const DROPS = 150;

export class Bits {
  readonly object = new THREE.Group();
  private readonly crumbs: THREE.InstancedMesh;
  private readonly drops: THREE.Points;
  private readonly c = Array.from({ length: CRUMBS }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), turn: 0, spin: 0, size: 0, t: 9, long: 1 }));
  private readonly d = Array.from({ length: DROPS }, () => ({ v: new THREE.Vector3(), t: 9, long: 1, bright: 0 }));
  private nextCrumb = 0;
  private nextDrop = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3();
  private readonly axis = new THREE.Vector3(0.5, 0.7, 0.5).normalize();
  private readonly colour = new THREE.Color();
  private readonly made: { dispose(): void }[] = [];

  constructor(look: Look, private readonly calm: boolean) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // the same corner is moved the same way in every face
      const k = 0.7 + 0.5 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.7 + p.getZ(i) * 3.3));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: 0.7, envMap: look.env, envMapIntensity: 0.5, flatShading: true });
    this.crumbs = new THREE.InstancedMesh(g, m, CRUMBS);
    this.crumbs.name = 'dental-crumbs';
    this.crumbs.frustumCulled = false;
    for (let i = 0; i < CRUMBS; i++) {
      this.crumbs.setMatrixAt(i, this.m.makeScale(0, 0, 0));
      this.crumbs.setColorAt(i, this.colour.set(0xffffff));
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3).fill(-999), 3));
    dg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3));
    const dm = new THREE.PointsMaterial({ size: 0.11, map: look.glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.drops = new THREE.Points(dg, dm);
    this.drops.name = 'dental-drops';
    this.drops.frustumCulled = false;
    this.object.add(this.crumbs, this.drops);
    this.made.push(g, m, dg, dm);
  }

  /** `n` crumbs off the surface at `at`, away along `out` */
  crumb(n: number, at: THREE.Vector3, out: THREE.Vector3, colour: number, size: number): void {
    if (this.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const c = this.c[this.nextCrumb];
      c.at.copy(at).addScaledVector(out, 0.04);
      c.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(2.2).addScaledVector(out, 0.8 + Math.random() * 1.5);
      c.v.y += 0.9 * Math.random();
      c.size = size * (0.5 + Math.random());
      c.turn = Math.random() * 6;
      c.spin = (Math.random() - 0.5) * 22;
      c.t = 0;
      c.long = 0.7 + Math.random() * 0.7;
      this.crumbs.setColorAt(this.nextCrumb, this.colour.set(colour).multiplyScalar(0.75 + Math.random() * 0.45));
      this.nextCrumb = (this.nextCrumb + 1) % CRUMBS;
    }
    this.crumbs.instanceColor!.needsUpdate = true;
  }

  /** water from the tip: `n` fine drops round `out` */
  spray(n: number, at: THREE.Vector3, out: THREE.Vector3, fast = 1.6, wide = 1): void {
    if (this.calm) n = Math.ceil(n / 3);
    const p = this.drops.geometry.attributes.position;
    for (let i = 0; i < n; i++) {
      const d = this.d[this.nextDrop];
      p.setXYZ(this.nextDrop, at.x, at.y, at.z);
      d.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2.6 * wide).addScaledVector(out, fast * (0.4 + Math.random()));
      d.t = 0;
      d.long = 0.22 + Math.random() * 0.4;
      d.bright = 0.25 + Math.random() * 0.6;
      this.nextDrop = (this.nextDrop + 1) % DROPS;
    }
  }

  update(dt: number): void {
    this.c.forEach((c, i) => {
      if (c.t > c.long) return;
      c.t += dt;
      c.v.y -= 7 * dt;
      c.at.addScaledVector(c.v, dt);
      c.turn += c.spin * dt;
      const k = c.t > c.long ? 0 : c.size * Math.min(1, (c.long - c.t) * 5);
      this.crumbs.setMatrixAt(i, this.m.compose(c.at, this.q.setFromAxisAngle(this.axis, c.turn), this.s.setScalar(k)));
    });
    this.crumbs.instanceMatrix.needsUpdate = true;
    const p = this.drops.geometry.attributes.position;
    const col = this.drops.geometry.attributes.color;
    this.d.forEach((d, i) => {
      if (d.t > d.long) return;
      d.t += dt;
      d.v.y -= 5 * dt;
      p.setXYZ(i, p.getX(i) + d.v.x * dt, p.getY(i) + d.v.y * dt, p.getZ(i) + d.v.z * dt);
      const k = d.t > d.long ? 0 : d.bright * (1 - d.t / d.long);
      col.setXYZ(i, k * 0.8, k * 0.92, k);
    });
    p.needsUpdate = col.needsUpdate = true;
  }

  dispose(): void {
    for (const m of this.made) m.dispose();
    this.crumbs.dispose();
    this.object.removeFromParent();
  }
}
