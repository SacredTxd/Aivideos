// The giant body: its two ways are wide enough, high enough and gently sloped, nobody can walk out through an organ,
// the skin comes off when the student is inside, and what the quests ask for is there.
import * as THREE from 'three';
import type { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { ringOf } from '../../src/core/anchor';
import { boxCollider } from '../../src/core/geo';
import { report, talk } from '../../src/game/rules';
import { Player } from '../../src/player/controller';
import { emptySave } from '../../src/progress/store';
import { buildCollision } from '../../src/world/collision';
import { BASE_PAIR, ANCHORS, AREA, CHALLENGE, COASTER, ENTRANCE, MIDDLE, NUCLEUS, NURSE } from '../../src/world/body/layout';
import { AORTA, joined, LINES, nearest, underSkin, type Knot, type Layer } from '../../src/world/body/rooms';
import { opened, within } from '../../src/world/body/open';
import { free, PATH, PATH_HALF, toPath } from '../../src/world/body/garden';
import { rampAt } from '../../src/world/body/nucleus';
import { Epiglottis, flapAt, Places, PLACES, RESTING, squeeze, SWALLOW, thump } from '../../src/world/body/play';
import { INSIDE, OUTSIDE } from '../../src/world/body/signs';
import type { InputFrame } from '../../src/core/input';
import type { ViewInfo } from '../../src/core/types';
import { carve } from '../../src/world/body/carve';
import { buildSkin } from '../../src/world/body/skin';
import { characters, quests, visits } from '../../src/game/halls/body';

type Point = [b: number, v: number, layer: Layer];
const line = (list: readonly Knot[], layer: Layer, from = -Infinity, to = Infinity): Point[] => list.filter((k) => k[1] >= from && k[1] <= to).map((k) => [k[0], k[1], layer] as Point);

/** the two ways through the body, as somebody would walk them */
const FOOD: Point[] = [
  [0, 43.5, 0], [0, 48, 0], [0, 51, 0], [0.6, 52.8, 0], [1.85, 54.4, 0], [1.85, 55.6, 0],
  [1.85, 55.6, 1],
  ...line(LINES.oesophagus, 1, 55.7),
  [3.6, 81.85, 1], [6.2, 82.8, 1], [7.6, 83.4, 1], [6.2, 84.1, 1], [4.4, 84.65, 1], [2, 84.75, 1], [-0.6, 84.65, 1], [-2.6, 84.6, 1],
  ...line(LINES.intestine, 1, 85.4), [5.6, 91.4, 1], [6.2, 92.4, 1], [5.6, 93.6, 1],
  ...line(LINES.intestine2, 1).filter((k) => k[0] > -6.2), [-6.6, 94.0, 0], [-8.4, 94.1, 0], [-9.7, 93.8, 0],
  ...line(LINES.colon, 0).slice(1), [1, 96.98, 0], [0.1, 97.3, 0], [0, 98.6, 0], [0, 101.6, 0],
];
const APPENDIX: Point[] = [[-9.7, 94.2, 0], [-8.9, 95.75, 0], [-7.8, 96.7, 0], [-5.6, 97, 0], [-4, 96.92, 0]];
const AIR: Point[] = [
  [0, 51, 0], [-0.6, 52.8, 0], [-1.85, 54.4, 0], [-1.85, 60, 0], [-1.85, 65.6, 0],
  [-3.6, 66.3, 0], [-5.6, 67.3, 0], [-7.6, 67.3, 0], [-7.8, 69.4, 0],
];
/** round the big bunch of alveoli */
const ROUND: Point[] = Array.from({ length: 25 }, (_, i) => [-7.85 + 2.28 * Math.sin((i / 24) * Math.PI * 2), 72.55 - 2.28 * Math.cos((i / 24) * Math.PI * 2), 0]);
const TO_HEART: Point[] = [
  [-1.85, 65.6, 0], [0.2, 66.15, 0], [2.6, 66.15, 0], [5, 65.9, 0], [7.2, 65.6, 0], [7.6, 67.2, 0], [7.6, 71.2, 0], [7.7, 72.3, 0],
];
const HEART: Point[] = [[14.6, 72.3, 0], [9.6, 72.3, 0], [7.6, 72.4, 0], [4, 72.4, 0], [3.1, 72.4, 0], [3.1, 74, 0], [3.1, 76.2, 0], [3.1, 77.6, 0]];
const PLATFORM: Point[] = [[7.7, 72.3, 0], [7.7, 74, 0], [7.7, 76, 0], [7.7, 77.6, 0]];
const WAYS: [string, Point[]][] = [['the food', FOOD], ['the appendix', APPENDIX], ['the air', AIR], ['round the alveoli', ROUND], ['from the lung to the heart', TO_HEART], ['through the heart', HEART], ['to the platform', PLATFORM]];

/** the points of a way, no further than 0.2 m apart */
function steps(way: Point[]): { b: number; v: number; layer: Layer; y: number; d: number }[] {
  const out: { b: number; v: number; layer: Layer; y: number; d: number }[] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const [p, q] = [way[i], way[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2));
    for (let k = 0; k < n; k++) {
      const [b, v] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      const f = nearest(b, v, p[2]);
      out.push({ b, v, layer: p[2], y: Math.max(0, f.y), d: f.d });
    }
  }
  return out;
}

/** the narrowest way across the room through a point, wall to wall in any direction */
function width(b: number, v: number, layer: Layer, y: number): number {
  const reach = (a: number): number => {
    let r = 0;
    while (r < 2.4) {
      const [pb, pv] = [b + r * Math.cos(a), v + r * Math.sin(a)];
      const { d } = nearest(pb, pv, layer);
      if (d >= 0 && !joined(pb, pv, layer, y)) break;
      // no wall is nearer than d
      r += Math.max(0.01, -d);
    }
    return r;
  };
  let least = Infinity;
  for (let a = 0; a < Math.PI; a += Math.PI / 16) least = Math.min(least, reach(a) + reach(a + Math.PI));
  return least;
}

describe('the ways through the giant body', () => {
  it.each(WAYS)('%s: at least 2.4 m wide everywhere', (_name, way) => {
    for (const s of steps(way)) {
      // outside the skin there are no walls
      if (!within({ x: MIDDLE + s.b, y: 0, z: -s.v }) || s.v < 46.5 || s.b > 12 || s.v > 99.8) continue;
      expect(width(s.b, s.v, s.layer, s.y), `at b ${s.b.toFixed(1)}, v ${s.v.toFixed(1)}`).toBeGreaterThanOrEqual(2.4 - 1e-6);
    }
  });

  it('slopes gently, with no step to climb', () => {
    for (const [name, way] of WAYS) {
      const s = steps(way);
      for (let i = 1; i < s.length; i++) {
        const run = Math.hypot(s[i].b - s[i - 1].b, s[i].v - s[i - 1].v);
        const rise = Math.abs(s[i].y - s[i - 1].y);
        // 20° at most, and a flat threshold where a raised way meets one on the ground
        expect(rise, `${name} at b ${s[i].b.toFixed(1)}, v ${s[i].v.toFixed(1)}`).toBeLessThanOrEqual(Math.tan((20 * Math.PI) / 180) * run + 0.06);
      }
    }
  });

  it('leaves 2.6 m of headroom where one way passes over another', () => {
    let crossings = 0;
    for (const [, way] of WAYS)
      for (const s of steps(way)) {
        if (s.layer !== 0) continue;
        const over = nearest(s.b, s.v, 1);
        if (over.d > 0 || joined(s.b, s.v, 0, s.y)) continue;
        crossings++;
        expect(over.y - 0.2 - s.y, `at b ${s.b.toFixed(1)}, v ${s.v.toFixed(1)}`).toBeGreaterThanOrEqual(2.59);
      }
    // the oesophagus over the left bronchus, and the duodenum over the transverse colon
    expect(crossings).toBeGreaterThan(10);
  });

  it('keeps the organs on the right sides of a body that lies face down with its head to the south', () => {
    const at = (v: number, b0: number, b1: number, organ: string, layer: Layer): boolean => {
      for (let b = b0; b <= b1; b += 0.2) {
        const f = nearest(b, v, layer);
        if (f.d < 0 && f.organ === organ) return true;
      }
      return false;
    };
    // the body's left is east (b > 0): stomach, left side of the heart, descending colon
    expect(at(83.2, 6, 11, 'stomach', 1)).toBe(true);
    expect(at(77.6, 6, 12, 'left', 0)).toBe(true);
    expect(at(77.6, 1, 5, 'right', 0)).toBe(true);
    expect(at(92, 9, 11, 'colon', 0)).toBe(true);
    // its right is west: ascending colon and appendix
    expect(at(91.5, -11, -8, 'colon', 0)).toBe(true);
    expect(at(97, -8, -4, 'appendix', 0)).toBe(true);
    // the right lung is the larger one
    const area = (sign: number): number => {
      let n = 0;
      for (let v = 57; v < 78; v += 0.25) for (let b = 2; b < 13; b += 0.25) if (nearest(sign * b, v, 0).d < 0 && nearest(sign * b, v, 0).organ === 'lung') n++;
      return n;
    };
    expect(area(-1)).toBeGreaterThan(area(1));
  });
});

describe('the walls', () => {
  const rooms = carve();
  const skin = buildSkin();
  const ground = boxCollider((AREA.minX + AREA.maxX) / 2, -0.5, (AREA.minZ + AREA.maxZ) / 2, AREA.maxX - AREA.minX, 1, AREA.maxZ - AREA.minZ);
  const collision = buildCollision([ground, ...rooms.colliders, ...skin.colliders]);
  const bvh = (collision.geometry as THREE.BufferGeometry & { boundsTree: MeshBVH }).boundsTree;
  const ray = new THREE.Ray();
  /** the floor under a point: the raised ways have their own, and the ground is at 0 */
  const floor = (b: number, v: number, y: number): number => {
    ray.origin.set(MIDDLE + b, y + 0.6, -v);
    ray.direction.set(0, -1, 0);
    const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
    return hit && hit.point.y > 0 ? hit.point.y : 0;
  };
  const clear = (b0: number, v0: number, b1: number, v1: number, y: number): boolean => {
    for (const h of [0.45, 1.0]) {
      ray.origin.set(MIDDLE + b0, y + h, -v0);
      ray.direction.set(b1 - b0, 0, -(v1 - v0));
      const len = ray.direction.length();
      ray.direction.normalize();
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
      if (hit && hit.distance < len) return false;
    }
    return true;
  };

  it('leave both ways free for the student', () => {
    for (const [name, way] of WAYS) {
      let y: number;
      for (const s of steps(way)) {
        y = floor(s.b, s.v, s.layer ? s.y : 0);
        // a circle of 0.75 m round the student
        for (let a = 0; a < 8; a++) expect(clear(s.b, s.v, s.b + 0.75 * Math.cos((a * Math.PI) / 4), s.v + 0.75 * Math.sin((a * Math.PI) / 4), y), `${name} at b ${s.b.toFixed(1)}, v ${s.v.toFixed(1)}`).toBe(true);
      }
    }
  });

  it('let a student walk every way in both directions', () => {
    const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, zoom: 0, tap: null, rise: 0 };
    for (const [name, way] of WAYS)
      for (const points of [way, [...way].reverse()]) {
        const player = new Player(collision, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
        const [b0, v0, layer] = points[0];
        player.teleport(MIDDLE + b0, -v0, 0, layer ? nearest(b0, v0, 1).y + 0.1 : 0);
        for (const [b, v, l] of points.slice(1)) {
          player.walkTo(new THREE.Vector3(MIDDLE + b, 0, -v));
          for (let i = 0; i < 600 && Math.hypot(player.position.x - MIDDLE - b, -player.position.z - v) > 0.25; i++) player.update(1 / 20, still);
          const at = `${name}, on the way to b ${b.toFixed(1)}, v ${v.toFixed(1)}`;
          expect(Math.hypot(player.position.x - MIDDLE - b, -player.position.z - v), at).toBeLessThan(0.3);
          expect(Math.abs(player.position.y - Math.max(0, nearest(b, v, l).y)), at).toBeLessThan(l && nearest(b, v, 1).y > 0.2 ? 0.3 : 0.35);
        }
      }
  }, 60000);

  it('hide no part of a station from its camera', () => {
    for (const [id, a] of Object.entries(ANCHORS)) {
      const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), a.yaw).add(new THREE.Vector3(a.x, a.y, a.z));
      const eye = at(0, 1.85, 2.6);
      for (const x of [-1.5, 0, 1.5])
        for (const y of [1.1, 2.6]) {
          ray.origin.copy(eye);
          ray.direction.copy(at(x, y, -0.6)).sub(eye);
          const len = ray.direction.length();
          ray.direction.normalize();
          expect(bvh.raycastFirst(ray, THREE.DoubleSide)?.distance ?? Infinity, `${id}: ${x}, ${y}`).toBeGreaterThan(len);
        }
    }
  });

  it('let nobody through an organ or the skin: the mouth, the round door and the far end are the only ways in and out', () => {
    const STEP = 0.3;
    const key = (i: number, j: number, y: number): string => `${i},${j},${Math.round(y / 0.7)}`;
    const seen = new Set<string>();
    const todo: [number, number, number][] = [[0, Math.round(43 / STEP), 0]];
    const wrong: string[] = [];
    const reached = new Set<string>();
    while (todo.length) {
      const [i, j, y] = todo.pop()!;
      const k = key(i, j, y);
      if (seen.has(k)) continue;
      seen.add(k);
      const [b, v] = [i * STEP, j * STEP];
      if (b < -17 || b > 21 || v < 40 || v > 105) continue;
      const [g, u] = [nearest(b, v, 0), nearest(b, v, 1)];
      // (the walls cut a sharp corner a little; what counts is that nobody gets through their thickness, 0.44 m)
      const room = Math.min(g.d, u.d) < 0.2;
      if (!room && underSkin(b, 0.6, v, -0.4)) {
        wrong.push(`b ${b.toFixed(1)}, v ${v.toFixed(1)}, y ${y.toFixed(1)}`);
        continue;
      }
      if (room) reached.add(g.d < 0 && y < g.y + 0.5 ? g.organ : u.organ);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nb, nv] = [(i + di) * STEP, (j + dj) * STEP];
        if (!clear(b, v, nb, nv, y)) continue;
        const ny = floor(nb, nv, y);
        if (Math.abs(ny - y) < 0.45) todo.push([i + di, j + dj, ny]);
      }
    }
    expect(wrong).toEqual([]);
    for (const organ of ['mouth', 'windpipe', 'oesophagus', 'stomach', 'duodenum', 'intestine', 'colon', 'appendix', 'rectum', 'lung', 'vein', 'left', 'right']) expect(reached.has(organ), organ).toBe(true);
  });
});

describe('the stations and the platform', () => {
  const local = (id: string, side: number, front: number): [number, number] => {
    const a = ANCHORS[id];
    return [a.x + side * Math.cos(a.yaw) + front * Math.sin(a.yaw) - MIDDLE, -(a.z - side * Math.sin(a.yaw) + front * Math.cos(a.yaw))];
  };
  it('stand with their backs and their visitors inside the room they belong to', () => {
    for (const [id, layer, organ] of [['body-heart', 0, 'right'], ['body-lungs', 0, 'lung'], ['body-enzymes', 1, 'duodenum'], ['body-villi', 1, 'intestine'], ['body-air-sacs', 0, 'lung']] as const) {
      const ring = ringOf(ANCHORS[id]);
      const [b, v] = [ring[0] - MIDDLE, -ring[2]];
      expect(nearest(b, v, layer).d, `the ring of ${id}`).toBeLessThan(-0.7);
      const [cb, cv] = local(id, 0, 0);
      expect(nearest(cb, cv, layer).organ, id).toBe(organ);
      expect(ANCHORS[id].y, id).toBeCloseTo(nearest(cb, cv, layer).y, 2);
    }
  });
  it('leave 3 m by 4.2 m free for the exhibits still to come', () => {
    for (const [id, layer] of [['body-villi', 1], ['body-air-sacs', 0]] as const)
      for (let s = -1.5; s <= 1.5; s += 0.25) for (let f = -1.2; f <= 3; f += 0.25) {
        const [b, v] = local(id, s, f);
        expect(nearest(b, v, layer).d, `${id} at ${s}, ${f}`).toBeLessThan(0.1);
      }
    for (let s = -1.5; s <= 1.5; s += 0.25) for (let f = -1.2; f <= 3; f += 0.25) {
      const [b, v] = local('body-eye', s, f);
      expect(underSkin(b, 1.3, v), `body-eye at ${s}, ${f}`).toBe(false);
    }
  });
  it('has the red blood cell on straight rails from the left ventricle into the aorta', () => {
    const { platform, car, tunnel } = COASTER;
    expect(nearest(platform.x - MIDDLE, -platform.z, 0)).toMatchObject({ organ: 'left' });
    expect(nearest(car.x - MIDDLE, -car.z, 0).d).toBeLessThan(-1.1);
    expect(tunnel.x).toBe(car.x);
    expect(car.yaw).toBeCloseTo(Math.PI);
    expect(-tunnel.z).toBeCloseTo(AORTA.v, 0);
    // the tunnel fits under the floor of the stomach
    expect(AORTA.y + AORTA.r).toBeLessThan(nearest(10, 83, 1).y - 0.2);
  });
});

describe('the skin of the back', () => {
  const at = (b: number, v: number, y = 0) => ({ x: MIDDLE + b, y, z: -v });
  it('is off all the way through the body', () => {
    for (const [, way] of WAYS) for (const s of steps(way)) if (s.v > 46.2 && s.v < 101 && s.b < 14) expect(within(at(s.b, s.v, s.y)), `b ${s.b.toFixed(1)}, v ${s.v.toFixed(1)}`).toBe(true);
  });
  it('is on while the student walks round outside, unless the camera gets under it', () => {
    const far = { x: ENTRANCE.x, y: 3, z: -38 };
    for (const [b, v] of PATH) expect(opened(at(b, v), far, false, false), `b ${b.toFixed(1)}, v ${v.toFixed(1)}`).toBe(false);
    expect(opened(at(-15.2, 80), at(-10.5, 80, 3), false, false)).toBe(true);
    expect(opened(at(15.8, 84.2), at(11.9, 84, 1.6), false, true)).toBe(false);
  });
  it('does not flicker at the edge', () => {
    const p = at(0, 45.7);
    expect(opened(p, at(0, 40, 3), false, false)).toBe(false);
    expect(opened(p, at(0, 40, 3), true, false)).toBe(true);
  });
});

describe('the ground round the body', () => {
  it('has a path at least 2.4 m wide right round the body', () => {
    expect(PATH_HALF * 2).toBeGreaterThanOrEqual(2.4);
    for (const [b, v] of PATH) {
      const [x, z] = [MIDDLE + b, -v];
      expect(underSkin(b, 0.8, v, 1.2), `b ${b.toFixed(1)}, v ${v.toFixed(1)}`).toBe(false);
      expect(x - 1.2).toBeGreaterThan(AREA.minX + 0.3);
      expect(x + 1.2).toBeLessThan(AREA.maxX - 0.3);
      expect(z - 1.2).toBeGreaterThan(AREA.minZ);
      expect(Math.hypot(x - NUCLEUS.x, z - NUCLEUS.z)).toBeGreaterThan(NUCLEUS.envelope + 1.0);
      for (const s of [-1, 1]) {
        // the knees, and the arms with their hands
        expect(Math.hypot(b - s * 5.6, v - 100.4)).toBeGreaterThan(2.35 + 0.8);
        expect(Math.abs(b - s * 12.3) < 1.45 + 0.9 && v > 42.4 && v < 57.6).toBe(false);
      }
    }
    expect(Math.hypot(PATH[0][0] - PATH[PATH.length - 1][0], PATH[0][1] - PATH[PATH.length - 1][1])).toBeLessThan(0.01);
  });
  it('keeps plants off the path and the stations', () => {
    expect(free(-15.3, 70, 0.3)).toBe(false);
    expect(toPath(-15.3, 70)).toBeLessThan(0.1);
    expect(free(ANCHORS['body-dna'].x - MIDDLE - 2, -ANCHORS['body-dna'].z, 0.3)).toBe(false);
  });
  it('has the nurse beside the mouth and the challenge post beside the reflex station', () => {
    expect(Math.hypot(NURSE.x - MIDDLE, -NURSE.z - 45)).toBeLessThan(6);
    const r = ANCHORS['body-reflex'];
    expect(Math.hypot(CHALLENGE.x - r.x, CHALLENGE.z - r.z)).toBeLessThan(4);
  });
});

describe('the cell nucleus', () => {
  it('has a ramp 2.4 m wide with headroom under its second turn', () => {
    const N = NUCLEUS;
    expect(N.outer - N.inner).toBeGreaterThanOrEqual(2.4 - 1e-9);
    for (let s = 0; s + 360 <= N.climb + N.level; s += 5) expect(rampAt(s + 360) - 0.12 - rampAt(s)).toBeGreaterThan(2.6);
    // about 11° in the middle of the ramp
    const middle = (((N.inner + N.outer) / 2) * N.climb * Math.PI) / 180;
    expect((Math.atan(N.rise / middle) * 180) / Math.PI).toBeLessThan(12);
  });
  it('has a helix shaped like DNA: 3.4 nm to a turn and 2 nm across, A with T and C with G', () => {
    expect(NUCLEUS.turn / (2 * NUCLEUS.strand)).toBeCloseTo(3.4 / 2, 1);
    expect(BASE_PAIR).toEqual({ A: 'T', T: 'A', C: 'G', G: 'C' });
  });
});

describe('what moves', () => {
  it('beats 70 times a minute, the ventricles squeezed between the two sounds', () => {
    expect(RESTING).toBe(70);
    expect(squeeze(0)).toBe(0);
    expect(squeeze(0.2)).toBeCloseTo(1, 1);
    expect(squeeze(0.6)).toBe(0);
    expect(thump(0.03)).toBeGreaterThan(0.6);
    expect(thump(0.25)).toBeLessThan(0.05);
    expect(thump(0.36)).toBeGreaterThan(0.4);
  });
  it('shuts the epiglottis over the windpipe before the mouthful passes, and opens it again', () => {
    expect(flapAt(0)).toBe(0);
    expect(flapAt(SWALLOW.end)).toBe(0);
    const e = new Epiglottis(new THREE.MeshBasicMaterial());
    const meal = e.object.getObjectByName('body-mouthful')!;
    e.swing();
    let passed = false;
    for (let t = 0.05; t < SWALLOW.end; t += 0.05) {
      e.update(0.05);
      const v = -meal.position.z;
      if (v > 52.6 && v < 56) {
        passed = true;
        expect(flapAt(t), `with the food at v ${v.toFixed(1)}`).toBeGreaterThan(0.98);
      }
    }
    expect(passed).toBe(true);
    // it goes up the oesophagus and not down the windpipe
    expect(meal.position.x - MIDDLE).toBeGreaterThan(1);
    e.update(0.5);
    expect(e.interactable.enabled!()).toBe(true);
  });
});

describe('quests and signs', () => {
  it('ask only for places that the hall reports', () => {
    const reported = [...PLACES.map((p) => p.id), 'body-epiglottis'];
    // the mini-games are reported by the game itself, as `mini-` and their id
    expect(visits.filter((v) => !v.startsWith('mini-')).sort()).toEqual([...reported].sort());
    for (const q of quests) for (const s of q.steps) if (s.kind === 'visit') for (const t of s.targets) expect(visits, q.id).toContain(t);
  });
  it('are done by a student who walks the two ways', () => {
    const save = emptySave();
    const places = new Places(MIDDLE);
    const walk = (way: Point[], did: (id: string) => void = (id) => report(save, { kind: 'visit', id })) => {
      for (const s of steps(way)) places.update({ player: new THREE.Vector3(MIDDLE + s.b, s.y, -s.v) } as ViewInfo, did);
    };
    talk(save, 'body-nurse');
    expect(save.quests['body-meal']?.status).toBe('active');
    report(save, { kind: 'visit', id: 'body-epiglottis' });
    // down to the start of the large intestine, a look into the appendix and back, and on to the way out
    const caecum = FOOD.findIndex(([b, , l]) => l === 0 && b === -9.7);
    walk(FOOD.slice(0, caecum + 1));
    walk(APPENDIX);
    walk([...APPENDIX].reverse());
    walk(FOOD.slice(caecum));
    talk(save, 'body-nurse');
    expect(save.quests['body-meal']?.status).toBe('done');
    talk(save, 'body-nurse');
    expect(save.quests['body-airway']?.status).toBe('active');
    walk(AIR);
    walk(ROUND);
    walk([...AIR.slice(4)].reverse());
    walk(TO_HEART);
    walk([...HEART].reverse());
    talk(save, 'body-nurse');
    expect(save.quests['body-airway']?.status).toBe('done');
    expect(save.badges).toContain('body-right-through');
  });
  it('finds every place on one of the ways', () => {
    const all = WAYS.flatMap(([, way]) => steps(way));
    for (const p of PLACES) expect(all.some((s) => Math.hypot(s.b - p.b, s.v - p.v) < p.r - 0.3 && s.y > p.low && s.y < p.high), p.id).toBe(true);
  });
  it('keep to plain sentences', () => {
    const texts = [...INSIDE, ...OUTSIDE].flatMap((s) => [s.title, s.text, s.back?.title, s.back?.text]).concat(characters.flatMap((c) => c.idle), quests.flatMap((q) => [q.title, q.summary, ...q.offer, ...q.reminder, ...q.thanks, ...q.steps.map((s) => s.text)]));
    for (const t of texts) if (t) expect(t).not.toMatch(/[;—]|sulph|(?<![oO])esophag|color\b|center\b/);
  });
  it('name every part of both ways', () => {
    const titles = [...INSIDE.map((s) => `${s.title} ${s.back?.title ?? ''}`)].join(' ');
    for (const name of ['Mouth', 'Salivary glands', 'Oesophagus', 'Stomach', 'Small intestine', 'Large intestine', 'Rectum', 'Anus', 'Liver', 'Gall bladder', 'Pancreas', 'Appendix', 'Epiglottis', 'trachea', 'Bronchi', 'Bronchioles', 'Alveoli', 'Pulmonary vein', 'Right atrium', 'Right ventricle', 'Left atrium', 'Left ventricle', 'Aorta']) expect(titles, name).toContain(name);
  });
});
