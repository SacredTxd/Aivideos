// Parts the three exhibits of the life-support room share: runs of pipe, sample taps, levels and streams of water,
// dots and bubbles, and screens painted on one texture. (No exhibit: a file here is one only if it exports `build`.)
import * as THREE from 'three';
import { place } from '../../../core/geo';
import type { Batch } from '../../campus/base/kit';

/** the colours of the hall's own pipework: green to the filters and the tank, blue between the machines, yellow for air */
export const PIPE = { green: 0x3b9b62, blue: 0x2b86c5, yellow: 0xe6b32c, steel: 0xaebcc2, dark: 0x3a474d, brass: 0xc9a54a } as const;
type P3 = [number, number, number];

/** A run of pipe through points, with round joints and a flange at each end. */
export function pipe(b: Batch, points: P3[], r: number, colour: number, flanges = true): void {
  const up = new THREE.Vector3(0, 1, 0);
  const between = (p: P3, q: P3, radius: number, tone: number, from = 0, to = 1): void => {
    const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)];
    const d = c.clone().sub(a);
    const len = d.length();
    const mid = a.clone().addScaledVector(d, (from + to) / 2);
    b.add(new THREE.CylinderGeometry(radius, radius, len * (to - from), 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate(mid.x, mid.y, mid.z), tone);
  };
  for (let i = 1; i < points.length; i++) {
    between(points[i - 1], points[i], r, colour);
    if (i < points.length - 1) b.add(new THREE.SphereGeometry(r * 1.15, 12, 8).translate(...points[i]), colour);
  }
  if (!flanges) return;
  const last = points.length - 1;
  const len = (i: number, j: number): number => new THREE.Vector3(...points[i]).distanceTo(new THREE.Vector3(...points[j]));
  between(points[0], points[1], r * 1.5, PIPE.dark, 0, 0.03 / len(0, 1));
  between(points[last], points[last - 1], r * 1.5, PIPE.dark, 0, 0.03 / len(last, last - 1));
}

/** A brass sample tap that comes forward out of an upright pipe at (x, y, z); its spout ends at `reach` in front of the pipe. */
export function sampleTap(b: Batch, x: number, y: number, z: number, reach = 0.16): void {
  b.add(place(new THREE.CylinderGeometry(0.014, 0.014, reach, 8), x, y, z + reach / 2, Math.PI / 2), PIPE.brass);
  b.add(place(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10), x, y, z + reach * 0.62, Math.PI / 2), PIPE.brass);
  b.cyl(0.013, 0.011, 0.055, x, y - 0.05, z + reach, PIPE.brass, 8);
  b.cyl(0.008, 0.008, 0.045, x, y + 0.015, z + reach * 0.62, PIPE.brass, 6);
  b.box(0.075, 0.012, 0.016, x + 0.02, y + 0.062, z + reach * 0.62, 0xc0392b);
}

/** Levels and streams of water: upright cylinders in one instanced mesh, made for an experiment and freed after it. */
export class Water {
  private mesh: THREE.InstancedMesh | null = null;
  private readonly material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();
  private static readonly hide = new THREE.Matrix4().makeScale(0, 0, 0);

  /** `flat`: shown in exactly the colour it is given, whatever the light, to be compared with a colour on a screen */
  constructor(private readonly into: THREE.Object3D, private readonly count: number, opacity: number, private readonly order = 2, flat = false) {
    this.material = flat ? new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true }) : new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity, roughness: 0.12, metalness: 0, depthWrite: false });
  }

  live(on: boolean): void {
    if (on === !!this.mesh) return;
    if (!on) {
      this.mesh!.removeFromParent();
      this.mesh!.geometry.dispose();
      this.mesh!.dispose();
      this.mesh = null;
      return;
    }
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 22).translate(0, 0.5, 0), this.material, this.count);
    mesh.frustumCulled = false;
    mesh.renderOrder = this.order;
    for (let i = 0; i < this.count; i++) {
      mesh.setMatrixAt(i, Water.hide);
      mesh.setColorAt(i, this.c.set(0xffffff));
    }
    this.into.add(mesh);
    this.mesh = mesh;
  }

  /** Water i as an upright cylinder by the middle of its base; no height hides it. */
  set(i: number, x: number, y: number, z: number, r: number, h: number, colour: THREE.ColorRepresentation): void {
    const w = this.mesh;
    if (!w) return;
    if (h <= 0.0005 || r <= 0) w.setMatrixAt(i, Water.hide);
    else {
      w.setMatrixAt(i, this.m.compose(this.v.set(x, y, z), this.q.identity(), this.s.set(r, h, r)));
      w.setColorAt(i, this.c.set(colour));
      if (w.instanceColor) w.instanceColor.needsUpdate = true;
    }
    w.instanceMatrix.needsUpdate = true;
  }
  hide(i: number): void {
    this.set(i, 0, 0, 0, 0, 0, 0xffffff);
  }

  dispose(): void {
    this.live(false);
    this.material.dispose();
  }
}

/** Small balls in one instanced mesh: bubbles of air, or dots that stand for something dissolved. */
export class Dots {
  private mesh: THREE.InstancedMesh | null = null;
  private readonly material: THREE.MeshStandardMaterial;
  private readonly m = new THREE.Matrix4();

  constructor(private readonly into: THREE.Object3D, readonly count: number, colour: number, opacity = 1, private readonly order = 3) {
    this.material = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.25, metalness: 0, emissive: colour, emissiveIntensity: 0.25, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  }

  live(on: boolean): void {
    if (on === !!this.mesh) return;
    if (!on) {
      this.mesh!.removeFromParent();
      this.mesh!.geometry.dispose();
      this.mesh!.dispose();
      this.mesh = null;
      return;
    }
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), this.material, this.count);
    mesh.frustumCulled = false;
    mesh.renderOrder = this.order;
    this.into.add(mesh);
    this.mesh = mesh;
    for (let i = 0; i < this.count; i++) this.set(i, 0, 0, 0, 0);
  }

  set(i: number, x: number, y: number, z: number, r: number): void {
    if (!this.mesh) return;
    this.mesh.setMatrixAt(i, this.m.makeScale(r, r, r).setPosition(x, y, z));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.live(false);
    this.material.dispose();
  }
}

/** Where a screen hangs, and its part of the shared canvas in pixels. */
export interface PanelAt {
  at: P3;
  w: number;
  h: number;
  /** left, top, width and height on the canvas */
  px: [number, number, number, number];
  /** tipped back by this much, in radians */
  tip?: number;
}

/** Several small screens painted on one canvas and drawn as one mesh. */
export class Panels {
  readonly mesh: THREE.Mesh;
  readonly c: CanvasRenderingContext2D;
  private readonly map: THREE.CanvasTexture;
  private readonly material: THREE.MeshBasicMaterial;

  constructor(width: number, height: number, list: PanelAt[]) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    this.c = canvas.getContext('2d')!;
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.material = new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false });
    const pos: number[] = [];
    const uv: number[] = [];
    for (const p of list) {
      const g = place(new THREE.PlaneGeometry(p.w, p.h), ...p.at, -(p.tip ?? 0)).toNonIndexed();
      const [x, y, w, h] = p.px;
      for (let i = 0; i < g.attributes.position.count; i++) {
        pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
        uv.push((x + g.attributes.uv.getX(i) * w) / width, 1 - (y + (1 - g.attributes.uv.getY(i)) * h) / height);
      }
      g.dispose();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.mesh = new THREE.Mesh(geometry, this.material);
  }

  /** Paint one panel: `draw` works in its own w by h pixels. */
  paint(px: [number, number, number, number], draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): void {
    const c = this.c;
    c.save();
    c.beginPath();
    c.rect(...px);
    c.clip();
    c.translate(px[0], px[1]);
    draw(c, px[2], px[3]);
    c.restore();
    this.map.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.map.dispose();
  }
}
