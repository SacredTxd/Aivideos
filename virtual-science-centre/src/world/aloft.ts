// The museum as it looks from the air. From the ground the museum is drawn part by part, and most of it is left out
// because it is hidden or far off. From a helicopter all of it is in the picture at once, and small. So for a flight a
// model of the whole museum is made from its own surfaces: every wall, roof, path and tree is baked into one mesh, on a
// coarser net of points, and stands exactly where the real one does. The land round it comes from sky/land.ts.
//
// Nothing is made before a flight is about to start. Then the work is done a piece at each frame, while the student
// reads the start card. The model casts its own shadow, worked out once for where the Sun stands.
import * as THREE from 'three';
import type { Aloft, Ctx, Quality, ViewInfo } from '../core/types';
import { canvasTex } from '../core/textures';
import type { Materials } from './campus/base/materials';
import type { Sky } from './campus/base/sky';
import { coarse } from './coarse';
import { bake, meanOf, type Tone } from './far';
import { NIGHT } from './night';
import { HOME } from './sky/country';
import { buildLand, type Land } from './sky/land';
import { drawShade, SHADE_SIZE, takeShade, type Shade } from './sky/shade';
import { tiled } from './tiles';

/** the net of points the model is simplified on, in metres, at high and at low quality */
const CELL = { high: 0.3, low: 0.7 };
/** the most triangles the model may have: a museum that has grown is drawn on a wider net instead */
const MOST = { high: 270_000, low: 105_000 };
/** what is not part of the museum's own fabric, or too fine to be seen from above */
const NOT = /avatar|terrain|grass|flower|card|plates|butterfl|glow|marker|collision|lamps|shadow/i;
/** in the air the camera sees from here to here, and the sky stands this many times farther off than on the ground */
const SEES = { near: 0.6, far: 27000 };
const SKY_TIMES = 48;

interface Piece {
  mesh: THREE.Mesh;
  tone: Tone;
}

/** Every solid surface under `root` that can be drawn as a plain colour. */
function pieces(root: THREE.Object3D): Piece[] {
  const out: Piece[] = [];
  root.updateWorldMatrix(true, true);
  const visit = (o: THREE.Object3D, top: boolean): void => {
    // (a whole part may be hidden just now because the student is far off, but what is hidden inside it stays out)
    if ((!top && !o.visible) || NOT.test(o.name) || o.userData.farShell) return;
    const m = o as THREE.Mesh;
    const mat = m.material as THREE.MeshStandardMaterial | undefined;
    if (m.isMesh && mat && !Array.isArray(mat) && mat.isMeshStandardMaterial && !mat.transparent && m.geometry.attributes.normal && !(m as THREE.SkinnedMesh).isSkinnedMesh) {
      const frond = /frond/i.test(o.name);
      if (!mat.alphaTest || frond) {
        const tone = (!frond && mat.map && meanOf(mat.map)) || (frond ? { r: 0.09, g: 0.19, b: 0.04 } : { r: 1, g: 1, b: 1 });
        const many = m as unknown as THREE.InstancedMesh;
        if (many.isInstancedMesh) {
          const c = new THREE.Color();
          for (let i = 0; i < many.count; i++) {
            const one = new THREE.Mesh(many.geometry, mat);
            many.getMatrixAt(i, one.matrixWorld);
            one.matrixWorld.premultiply(many.matrixWorld);
            if (many.instanceColor) many.getColorAt(i, c);
            else c.set(1, 1, 1);
            out.push({ mesh: one, tone: { r: tone.r * c.r, g: tone.g * c.g, b: tone.b * c.b } });
          }
        } else out.push({ mesh: m, tone });
      }
    }
    for (const k of o.children) visit(k, false);
  };
  visit(root, true);
  return out;
}

/**
 * Flat things lie a centimetre or two above one another. From a kilometre up no depth buffer can tell them apart, so
 * the first few centimetres are stretched to half a metre. What is under water goes, and so does the water itself: the
 * land has its own.
 */
function settle(g: THREE.BufferGeometry): void {
  const p = g.attributes.position as THREE.BufferAttribute;
  const keep: number[] = [];
  const index = g.index!;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (Math.max(p.getY(a), p.getY(b), p.getY(c)) > -0.4) keep.push(a, b, c);
  }
  g.setIndex(keep);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setY(i, y < 0 ? Math.max(y * 0.4, -0.35) : y + 0.5 * Math.min(1, y / 0.05));
  }
}

export class FromTheAir {
  private readonly group = new THREE.Group();
  private land: Land | null = null;
  private model: THREE.BatchedMesh | null = null;
  private jobs: (() => boolean)[] | null = null;
  private baked: THREE.BufferGeometry[] = [];
  private quality: Quality;
  private on = false;
  private readonly material: THREE.MeshStandardMaterial;
  private readonly shade: Shade = { map: { value: null }, matrix: { value: new THREE.Matrix4() }, has: { value: 0 } };
  private shadow: THREE.WebGLRenderTarget | null = null;
  /** where the light came from when the shadows were last drawn */
  private readonly lit = new THREE.Vector3();
  private readonly points: THREE.Points;
  private readonly was = { near: 0.1, far: 700 };

  constructor(
    private ctx: Ctx,
    private mats: Materials,
    scene: THREE.Scene,
    private sky: Sky,
    private roots: () => THREE.Object3D[],
    posts: THREE.Vector3[],
  ) {
    this.group.name = 'from-the-air';
    this.group.visible = false;
    scene.add(this.group);
    this.quality = ctx.quality;
    const shade = this.shade;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      takeShade(shader, shade, 'position + normal * 0.25');
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 pbr; varying vec2 vPbr;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPbr;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vPbr.x;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vPbr.y;');
    };
    m.customProgramCacheKey = () => 'museum-from-the-air';
    this.material = m;

    // the lamp-posts at night: points of warm light, however small they get
    const g = new THREE.BufferGeometry().setFromPoints(posts);
    const dot = canvasTex(64, 64, (c, w) => {
      const r = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.16, 'rgba(255,226,170,0.85)');
      r.addColorStop(0.42, 'rgba(255,190,110,0.24)');
      r.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = r;
      c.fillRect(0, 0, w, w);
    });
    const pm = new THREE.PointsMaterial({ map: dot, size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    pm.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\ngl_PointSize = max(gl_PointSize, 5.0);');
    };
    this.points = new THREE.Points(g, pm);
    this.points.name = 'lamps-from-the-air';
    this.points.renderOrder = 3;
    this.group.add(this.points);
  }

  /** Once a frame. True while the museum is to be drawn from the air instead of part by part. */
  step(flight: Aloft, view: ViewInfo): boolean {
    if (flight === 'ground') {
      this.show(false, view.camera);
      return false;
    }
    if (!this.jobs) this.jobs = this.plan();
    if (this.jobs.length) {
      const done = this.jobs[0]();
      if (done) this.jobs.shift();
    }
    if (flight !== 'high') {
      this.show(false, view.camera);
      return false;
    }
    // (someone who takes off at once does not wait for it frame by frame)
    while (this.jobs.length) if (this.jobs[0]()) this.jobs.shift();
    this.show(true, view.camera);
    const eye = view.camera.position;
    this.sky.aloft(eye, SKY_TIMES);
    this.land!.update(eye);
    this.points.visible = NIGHT.value > 0.02;
    (this.points.material as THREE.PointsMaterial).opacity = NIGHT.value;
    if (this.lit.distanceToSquared(this.sky.light.lit) > 1e-5) this.drawShadow();
    return true;
  }

  setQuality(q: Quality): void {
    if (q.name === this.quality.name) return;
    this.quality = q;
    this.clear();
  }

  dispose(): void {
    this.clear();
    this.group.removeFromParent();
    this.material.dispose();
    this.points.geometry.dispose();
    (this.points.material as THREE.PointsMaterial).map?.dispose();
    (this.points.material as THREE.Material).dispose();
  }

  private clear(): void {
    this.jobs = null;
    this.land?.dispose();
    this.land = null;
    this.model?.removeFromParent();
    this.model?.dispose();
    this.model = null;
    for (const g of this.baked) g.dispose();
    this.baked = [];
    this.shadow?.dispose();
    this.shadow = null;
    this.shade.has.value = 0;
    this.lit.set(0, 0, 0);
  }

  private show(on: boolean, camera: THREE.PerspectiveCamera): void {
    if (on === this.on) return;
    this.on = on;
    this.group.visible = on;
    if (on) Object.assign(this.was, { near: camera.near, far: camera.far });
    camera.near = on ? SEES.near : this.was.near;
    camera.far = on ? SEES.far : this.was.far;
    camera.updateProjectionMatrix();
    if (!on) this.sky.aloft(null, 1);
  }

  /** What has to be done before the first flight, in pieces of a few dozen milliseconds. */
  private plan(): (() => boolean)[] {
    const cell = this.quality.name === 'low' ? CELL.low : CELL.high;
    let net: number = cell;
    const still = new THREE.Object3D();
    const land = (this.land = buildLand(this.ctx, this.mats, this.sky.light.sun, this.quality, this.shade));
    this.group.add(land.object);
    return [
      () => land.prepare(),
      ...this.roots().map((root) => () => {
        const list = pieces(root);
        if (list.length) {
          const whole = bake(list, still);
          settle(whole);
          this.baked.push(coarse(whole, cell));
          whole.dispose();
        }
        return true;
      }),
      () => {
        // one step wider at each frame until it is light enough
        const size = this.baked.reduce((n, g) => n + g.index!.count / 3, 0);
        if (size <= (this.quality.name === 'low' ? MOST.low : MOST.high)) return true;
        net *= 1.12;
        this.baked = this.baked.map((g) => {
          const wider = coarse(g, net);
          g.dispose();
          return wider;
        });
        return false;
      },
      () => {
        this.model = this.join(this.baked);
        this.group.add(this.model);
        this.baked = [];
        return true;
      },
      () => {
        this.drawShadow();
        return true;
      },
    ];
  }

  /** All parts as one mesh in tiles: one draw call, of which only the tiles in the picture are sent. */
  private join(list: THREE.BufferGeometry[]): THREE.BatchedMesh {
    const total = (of: (g: THREE.BufferGeometry) => number): number => list.reduce((n, g) => n + of(g), 0);
    const all = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['pbr', 2]] as const) {
      const array = new Float32Array(total((g) => g.attributes[name].count) * size);
      let at = 0;
      for (const g of list) {
        array.set(g.attributes[name].array, at);
        at += g.attributes[name].array.length;
      }
      all.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    const index = new Uint32Array(total((g) => g.index!.count));
    let at = 0;
    let first = 0;
    for (const g of list) {
      for (let i = 0; i < g.index!.count; i++) index[at++] = g.index!.getX(i) + first;
      first += g.attributes.position.count;
      g.dispose();
    }
    all.setIndex(new THREE.BufferAttribute(index, 1));
    const mesh = new THREE.Mesh(all, this.material);
    mesh.name = 'museum-from-the-air';
    const out = tiled(mesh, 40).mesh;
    all.dispose();
    return out;
  }

  /** The model's shadow on itself: its depth as the Sun sees it, drawn once. */
  private drawShadow(): void {
    const light = this.sky.light.lit;
    this.lit.copy(light);
    if (!this.model || !this.quality.shadows) return;
    this.shadow ??= new THREE.WebGLRenderTarget(SHADE_SIZE, SHADE_SIZE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    drawShade(this.ctx.renderer, this.model, light, new THREE.Vector3(HOME.x, 0, HOME.z), 215, this.shadow, this.shade);
  }
}
