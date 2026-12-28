// The giant body: its two ways are wide enough, high enough and gently sloped, nobody can walk out through an organ,
// the skin comes off when the student is inside, and what the quests ask for is there.
import * as THREE from 'three';
import { MeshBVH, OrientedBox, type ExtendedTriangle } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { ringOf } from '../../src/core/anchor';
import { boxCollider } from '../../src/core/geo';
import { report, talk } from '../../src/game/rules';
import { Player } from '../../src/player/controller';
import { emptySave } from '../../src/progress/store';
import { buildCollision } from '../../src/world/collision';
import { BASE_PAIR, ANCHORS, AREA, BENCHES, CHALLENGE, COASTER, ENTRANCE, MIDDLE, NUCLEUS, NURSE } from '../../src/world/body/layout';
import { AORTA, joined, LINES, nearest, underSkin, type Knot, type Layer } from '../../src/world/body/rooms';
import { opened, within } from '../../src/world/body/open';
import { outsideSkin } from '../../src/world/body/outside';
import { CLEAR, Lowering, SINK, TIP, tongueCollider, tongueTop, toTongue } from '../../src/world/body/tongue';
import { free, PATH, PATH_HALF, toPath } from '../../src/world/body/garden';
import { rampAt } from '../../src/world/body/nucleus';
import { Epiglottis, flapAt, Places, PLACES, RESTING, squeeze, SWALLOW, thump } from '../../src/world/body/play';
import { INSIDE, OUTSIDE } from '../../src/world/body/signs';
import type { InputFrame } from '../../src/core/input';
import type { ViewInfo } from '../../src/core/types';
import { carve } from '../../src/world/body/carve';
import { buildSkin } from '../../src/world/body/skin';
import { characters, quests, visits } from '../../src/game/halls/body';
import { JOB_IDS } from '../../src/minigames/games/dental-clinic.text';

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
    const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, tilt: 0, zoom: 0, tap: null, rise: 0 };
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
      // (the benches of the dental corner are narrower and lower, and seen from a little further back)
      const bench = (BENCHES as readonly string[]).includes(id);
      const eye = at(0, 1.85, bench ? 2.95 : 2.6);
      for (const x of bench ? [-0.8, 0, 0.8] : [-1.5, 0, 1.5])
        for (const y of [1.1, bench ? 2.36 : 2.6]) {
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
  it('leaves the camera of a student outside the skin outside too', () => {
    const limit = outsideSkin(buildSkin().mesh.build('skin', new THREE.MeshBasicMaterial(), 1).geometry, (head) => within(head));
    const [head, dir] = [new THREE.Vector3(), new THREE.Vector3()];
    let short = 0;
    // on the path west and east of the body, looking away from it
    for (let v = 60; v < 98; v += 1)
      for (const s of [-1, 1])
        for (const turn of [-0.9, -0.4, 0, 0.4, 0.9]) {
          // (the round door is open: the camera may hang in it)
          if (s > 0 && Math.abs(v - 72.3) < 5) continue;
          head.set(MIDDLE + s * 14.6, 1.45, -v);
          const yaw = (-s * Math.PI) / 2 + turn;
          dir.set(Math.sin(yaw) * Math.cos(0.3), Math.sin(0.3), Math.cos(yaw) * Math.cos(0.3));
          const far = limit(head, dir, 5.4);
          if (far < 5.4) short++;
          expect(far).toBeGreaterThan(0.6);
          expect(underSkin(head.x + dir.x * far - MIDDLE, head.y + dir.y * far, -(head.z + dir.z * far)), `v ${v}, side ${s}, turned ${turn}`).toBe(false);
        }
    expect(short).toBeGreaterThan(100);
    // inside, the camera is free
    expect(limit(head.set(MIDDLE - 8, 1.45, -68), dir.set(-1, 0, 0), 5.4)).toBe(5.4);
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
    // and the jobs of the dental clinic, which its close-up reports
    const reported = [...PLACES.map((p) => p.id), 'body-epiglottis', ...JOB_IDS.map((id) => `dental-${id}`)];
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

describe('the tongue', () => {
  const still: InputFrame = { moveX: 0, moveY: 0, run: false, lookX: 0, lookY: 0, turn: 0, tilt: 0, zoom: 0, tap: null, rise: 0 };
  const skin = buildSkin();
  const ground = buildCollision([boxCollider(-37, -0.5, -72, 60, 1, 80), ...carve().colliders, ...skin.colliders]);
  /** walks from one place towards another; what the feet did on the way */
  const walk = (from: [number, number], to: [number, number], run: boolean, jump = false) => {
    const p = new Player(ground, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
    p.teleport(MIDDLE + from[0], -from[1], 0, Math.max(0, tongueTop(from[0], from[1])));
    p.camYaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])) + Math.PI;
    const north = to[1] > from[1];
    const out = { time: 0, rise: 0, under: 0, stood: 0, high: 0, there: false };
    for (; out.time < 8 && !out.there; out.time += 1 / 30) {
      const y = p.position.y;
      if (jump && p.grounded) p.jump();
      p.update(1 / 30, { ...still, moveY: 1, run });
      const [b, v] = [p.position.x - MIDDLE, -p.position.z];
      const top = tongueTop(b, v);
      out.high = Math.max(out.high, y);
      out.under = Math.max(out.under, top - p.position.y);
      if (!jump) out.rise = Math.max(out.rise, p.position.y - y);
      if (top > 0.1 && Math.abs(p.position.y - top) < 0.03) out.stood++;
      out.there = north ? v >= to[1] : v <= to[1];
    }
    return out;
  };

  it('is right down before anybody reaches it, however fast they come and however slowly the pictures follow', () => {
    for (const speed of [1, 3.2, 5.6])
      for (const dt of [1 / 60, 1 / 30, 1 / 12])
        for (const [b, from, way] of [[0, 34, 1], [2.2, 36, 1], [0, 66, -1], [-1.85, 62, -1]] as const) {
          const m = new Lowering();
          let v: number = from;
          for (let t = 0; t < 40 && v > 30 && v < 70; t += dt) {
            const d = toTongue(MIDDLE + b, -v);
            m.step(dt, d, Infinity);
            if (d < CLEAR.student) expect(m.up, `${speed} m/s, ${dt.toFixed(3)} s, from ${from}, at v ${v.toFixed(2)}`).toBe(0);
            v += way * speed * dt;
          }
        }
  });

  it('sinks in about a second and a half in front of somebody who walks or runs up to it, not all at once', () => {
    for (const speed of [3.2, 5.6]) {
      const m = new Lowering();
      let [v, began, landed] = [30, 0, 0];
      let quickest = 0;
      for (let t = 0; !landed && t < 20; t += 1 / 60) {
        const was = m.up;
        m.step(1 / 60, toTongue(MIDDLE, -v), Infinity);
        quickest = Math.max(quickest, was - m.up);
        if (!began && m.up < 1) began = t;
        if (m.up === 0) landed = t;
        v += speed / 60;
      }
      expect(landed - began).toBeGreaterThan(SINK * 0.8);
      expect(landed - began).toBeLessThan(SINK * 1.2);
      expect(quickest).toBeLessThan(0.03);
    }
  });

  it('is down at once for a student who is put on it, or whose camera is there, and moves at once if movement is to be spared', () => {
    const m = new Lowering();
    m.step(1 / 60, 0, Infinity);
    expect(m.up).toBe(0);
    const c = new Lowering();
    c.step(1 / 60, 9, 0.2);
    expect(c.up).toBe(0);
    const calm = new Lowering();
    calm.step(1 / 60, 5, Infinity, true);
    expect(calm.up).toBe(0);
  });

  it('stays down while anybody is near, and rises when nobody has been there for a moment', () => {
    const m = new Lowering();
    for (let i = 0; i < 600; i++) m.step(1 / 60, i % 2 ? 0 : 3, Infinity);
    expect(m.up).toBe(0);
    for (let i = 0; i < 30; i++) m.step(1 / 60, 8, Infinity);
    expect(m.up).toBe(0);
    for (let i = 0; i < 240; i++) m.step(1 / 60, 8, Infinity);
    expect(m.up).toBe(1);
  });

  it('is as high as tongueTop says, and starts level with the path', () => {
    const mesh = new MeshBVH(tongueCollider());
    const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
    for (let v = TIP + 0.1; v < 52.3; v += 0.3)
      for (const b of [-1.5, -0.7, 0, 0.7, 1.5]) {
        ray.origin.set(MIDDLE + b, 3, -v);
        const hit = mesh.raycastFirst(ray, THREE.DoubleSide);
        const top = tongueTop(b, v);
        if (top > 0.02) expect(hit?.point.y, `b ${b}, v ${v.toFixed(1)}`).toBeCloseTo(top, 1);
      }
    expect(tongueTop(0, TIP + 0.05)).toBeLessThan(0.1);
  });

  it('carries the student over its top from the path to the throat and back, with no step to climb and nothing in the way', () => {
    for (const run of [false, true])
      for (const b of [-1.6, -0.8, 0, 1.2])
        for (const [from, to] of [[[b, 42], [0, 53.4]], [[b / 2, 54], [0, 42]]] as [[number, number], [number, number]][]) {
          const w = walk(from, to, run);
          const where = `${from} to ${to}${run ? ', running' : ''}`;
          expect(w.there, where).toBe(true);
          expect(w.time, where).toBeLessThan((12.5 / (run ? 5.6 : 3.2)) * 1.25);
          expect(w.rise, where).toBeLessThan(0.08);
          expect(w.under, where).toBeLessThan(0.03);
          expect(w.stood, where).toBeGreaterThan(run ? 20 : 40);
        }
  });

  it('lets the student jump about on it without getting stuck, or out over the cheeks', () => {
    expect(walk([0, 42], [0, 53.4], true, true).there).toBe(true);
    for (const run of [false, true])
      for (const v of [46.5, 48, 49.2, 50.5, 51.5])
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
          const p = new Player(ground, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100));
          p.teleport(MIDDLE, -v, 0, tongueTop(0, v));
          p.camYaw = a;
          for (let i = 0; i < 90; i++) {
            if (p.grounded) p.jump();
            p.update(1 / 30, { ...still, moveY: 1, run });
            const [pb, pv] = [p.position.x - MIDDLE, -p.position.z];
            if (pv > 47 && pv < 52) expect(Math.abs(pb), `from v ${v}, ${a.toFixed(2)}, at v ${pv.toFixed(1)}, y ${p.position.y.toFixed(1)}`).toBeLessThan(3.1);
          }
          // and back out again
          p.teleport(p.position.x, p.position.z, 0, p.position.y);
          const [pb, pv] = [p.position.x - MIDDLE, -p.position.z];
          if (pv < 45.5 || pv > 52) continue;
          p.camYaw = Math.atan2(-pb, 8) + Math.PI;
          for (let i = 0; i < 150 && -p.position.z > 44; i++) p.update(1 / 30, { ...still, moveY: 1, run: true });
          expect(-p.position.z, `out from b ${pb.toFixed(1)}, v ${pv.toFixed(1)}`).toBeLessThan(44.1);
        }
  });
});

describe('the boards', () => {
  const rooms = carve();
  const giant = buildSkin();
  const tree = (m: typeof giant.mesh, to = Infinity): MeshBVH => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute((m.build('part', new THREE.MeshBasicMaterial(), 1).geometry.getAttribute('position').array as Float32Array).slice(0, to * 3), 3));
    return new MeshBVH(g);
  };
  const organs = [rooms.still, rooms.flat, rooms.heart].map((m) => tree(m));
  // the boards among the organs are seen while the lid is off
  const [open, whole] = [tree(giant.mesh, giant.lidFrom), tree(giant.mesh)];

  it('stand clear of the walls, the filling and the skin', () => {
    for (const s of [...INSIDE, ...OUTSIDE]) {
      const [w, h] = [s.w ?? 2.3, s.h ?? 0.98];
      // the board with its rim, and a hand's breadth of air in front of each printed face
      const back = s.back === null ? -0.03 : -0.14;
      const box = new OrientedBox(
        new THREE.Vector3(-w / 2 - 0.05, -h / 2 - 0.05, back),
        new THREE.Vector3(w / 2 + 0.05, h / 2 + 0.05, 0.14),
        new THREE.Matrix4().makeRotationY(s.yaw).setPosition(MIDDLE + s.b, (s.y ?? 0) + (s.up ?? 2.2), -s.v),
      );
      box.needsUpdate = true;
      for (const part of [...organs, INSIDE.includes(s) ? open : whole]) {
        const hit = part.shapecast({ intersectsBounds: (b) => box.intersectsBox(b), intersectsTriangle: (t: ExtendedTriangle) => box.intersectsTriangle(t) });
        expect(hit, `${s.title} at b ${s.b}, v ${s.v}`).toBe(false);
      }
    }
  });

  it('keep clear of each other', () => {
    const all = [...INSIDE, ...OUTSIDE];
    all.forEach((p, i) =>
      all.slice(i + 1).forEach((q) => {
        const apart = Math.hypot(p.b - q.b, p.v - q.v, (p.y ?? 0) + (p.up ?? 2.2) - (q.y ?? 0) - (q.up ?? 2.2));
        expect(apart, `${p.title} and ${q.title}`).toBeGreaterThan(1);
      }),
    );
  });
});
