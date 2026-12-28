// What the oceanarium's pages share with its world: which animal or poster was pressed, which signs have been read in
// this visit, and a way to draw a turning portrait of an animal. (A page is opened by its name alone, so what it is to
// show is left here first.)
import * as THREE from 'three';
import { boxJelly } from './danger';
import { jellyMaterial, crystalJelly, moonJelly, type Jelly } from './jelly';
import type { PosterId } from './posters';
import { bySpecies, type SpeciesId } from './species';
import { Kind } from './swimmers';
import { makeWater, WATER_TIME } from './water';

export const look = {
  animal: 'clownfish' as SpeciesId,
  poster: 'fin' as PosterId,
  /** the animals whose signs have been read since the page was loaded */
  seen: new Set<SpeciesId>(),
  /** the museum's renderer, once the hall is built: the portraits are drawn with it */
  renderer: null as THREE.WebGLRenderer | null,
};

/** the clear animals, which are drawn as light */
const JELLIES: Partial<Record<SpeciesId, () => Jelly>> = { 'moon-jelly': moonJelly, 'crystal-jelly': crystalJelly, 'box-jelly': boxJelly };

export interface Portrait {
  /** draw the animal, turned by `yaw` and seen from `tilt` above, at time t */
  draw(canvas: HTMLCanvasElement, yaw: number, tilt: number, t: number): void;
  dispose(): void;
}

/** the light on a portrait's way to the screen: brightness and gamma, once for every level */
const LEVELS = ((): Uint8ClampedArray => {
  const out = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    out[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  }
  return out;
})();

/** Set up a portrait of one animal, in clear water of its own. It is made afresh and thrown away with the page. */
export function portrait(id: SpeciesId, w: number, h: number): Portrait | null {
  const renderer = look.renderer;
  if (!renderer) return null;
  const water = makeWater({ min: [-9, -9, -9], max: [9, 9, 9], deep: 0x0a4a66, shallow: 0x1d7fa0, density: 0.02, sun: 0xfff6e6, sunStrength: 1.25, ambient: 0xa9d6e6, ambientStrength: 0.62, ripple: 0.35, fade: 0 });
  let kind: Kind;
  const jelly = JELLIES[id]?.() ?? null;
  if (jelly) {
    const own = id === 'crystal-jelly' ? new THREE.Color(0.1, 1.4, 0.45) : new THREE.Color(0, 0, 0);
    kind = new Kind('portrait', { geometry: jelly.geometry, map: jelly.map, swim: 'jelly', size: [1, 0, 1] }, water, 1, jellyMaterial(jelly.map, { value: id === 'crystal-jelly' ? new THREE.Color(0.25, 0.4, 0.8) : new THREE.Color(0.55, 0.75, 1.15) }, { value: own }));
  } else kind = new Kind('portrait', bySpecies(id).make!(), water, 1);
  const g = kind.creature.geometry;
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new THREE.Vector3());
  const mid = g.boundingBox!.getCenter(new THREE.Vector3());
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(jelly ? 0x030d1c : 0x0d5874);
  scene.add(kind.mesh);
  const camera = new THREE.PerspectiveCamera(26, w / h, 0.05, 30);
  const target = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  const data = new Uint8Array(w * h * 4);
  const image = new ImageData(w, h);
  const [at, dir] = [new THREE.Vector3(), new THREE.Vector3(0, 0, 1)];
  kind.place(0, at, dir, 1);
  const beat = { fish: 5, whale: 1.5, wings: 1.7, flippers: 1.9, moray: 2.4, rooted: 1.4, jelly: 2, none: 0 }[kind.creature.swim];
  const strength = kind.creature.swim === 'rooted' ? 0.05 : kind.creature.swim === 'fish' ? 0.5 : 0.9;
  // far enough off for the whole animal, however it is turned
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const wide = Math.hypot(size.x, size.z) / 2;
  const away = Math.max((size.y / 2 + wide * 0.3) / half, wide / (half * camera.aspect)) * 1.05 + wide * 0.4;
  const clear = new THREE.Color();
  return {
    draw(canvas, yaw, tilt, t) {
      kind.beat(0, t * beat, strength, 0, 1);
      kind.sent();
      camera.position.set(mid.x + Math.sin(yaw) * Math.cos(tilt) * away, mid.y + Math.sin(tilt) * away, mid.z + Math.cos(yaw) * Math.cos(tilt) * away);
      camera.lookAt(mid);
      const [was, keep, alpha, auto] = [renderer.getRenderTarget(), WATER_TIME.value, renderer.getClearAlpha(), renderer.autoClear];
      renderer.getClearColor(clear);
      WATER_TIME.value = t;
      renderer.autoClear = true;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
      renderer.setRenderTarget(was);
      renderer.setClearColor(clear, alpha);
      renderer.autoClear = auto;
      WATER_TIME.value = keep;
      const out = image.data;
      // rows come bottom first, and the colours are linear
      for (let y = 0; y < h; y++) {
        let i = (h - 1 - y) * w * 4;
        let j = y * w * 4;
        for (let x = 0; x < w; x++, i += 4, j += 4) {
          out[j] = LEVELS[data[i]];
          out[j + 1] = LEVELS[data[i + 1]];
          out[j + 2] = LEVELS[data[i + 2]];
          out[j + 3] = 255;
        }
      }
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      canvas.getContext('2d')!.putImageData(image, 0, 0);
    },
    dispose() {
      kind.dispose();
      target.dispose();
    },
  };
}

/** which way each animal is looked at for its outline: from the side, from the front or from above, and what its size measures */
const VIEW: Partial<Record<SpeciesId, 'above' | 'front'>> = { manta: 'above', 'moon-jelly': 'front', 'crystal-jelly': 'front', 'box-jelly': 'front' };

export interface Outline {
  /** filled, it is the animal's shape; one unit is what its size measures */
  path: Path2D;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}
const outlines = new Map<SpeciesId, Outline>();

/** The outline of an animal's body, its nose to the left. */
export function outline(id: SpeciesId): Outline {
  const had = outlines.get(id);
  if (had) return had;
  const made = JELLIES[id]?.() ?? bySpecies(id).make!();
  const g = made.geometry;
  const p = g.attributes.position;
  const view = VIEW[id];
  const flat = (i: number): [number, number] => (view === 'above' ? [p.getX(i), p.getZ(i)] : view === 'front' ? [p.getX(i), -p.getY(i)] : [-p.getZ(i), -p.getY(i)]);
  const out: Outline = { path: new Path2D(), minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  const n = g.index ? g.index.count : p.count;
  const at = (k: number): [number, number] => flat(g.index ? g.index.getX(k) : k);
  for (let k = 0; k < n; k += 3) {
    const [a, b, c] = [at(k), at(k + 1), at(k + 2)];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    // every triangle runs the same way round, so that the front and the back of the body do not cancel out
    const run = area < 0 ? [a, c, b] : [a, b, c];
    out.path.moveTo(...run[0]);
    out.path.lineTo(...run[1]);
    out.path.lineTo(...run[2]);
    out.path.closePath();
    for (const [x, y] of run) {
      out.minX = Math.min(out.minX, x);
      out.maxX = Math.max(out.maxX, x);
      out.minY = Math.min(out.minY, y);
      out.maxY = Math.max(out.maxY, y);
    }
  }
  g.dispose();
  made.map?.dispose();
  outlines.set(id, out);
  return out;
}
